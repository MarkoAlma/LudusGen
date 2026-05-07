import React, { lazy, Suspense, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTrellisLogic } from '../../hooks/useTrellisLogic';
import { fetchGlbAsBlob } from '../../ai_components/trellis/utils';
import TrellisControls from './TrellisControls';
import TrellisWorkspace from './TrellisWorkspace';
import StudioLayout from '../shared/StudioLayout';
import { useStudioPanels } from '../../context/StudioPanelContext';
import { API_BASE } from '../../api/client';
import {
  TRELLIS_PROMPT_MAX_LENGTH,
  getTrellisPromptLength,
  getTrellisPromptValidationMessage,
} from '../../ai_components/trellis/trellisContract';

const Shared3DHistory = lazy(() => import('../shared/Shared3DHistory'));
const TRELLIS_AVAILABILITY_ENDPOINT = '/api/trellis/availability';
const TRELLIS_UNAVAILABLE_MESSAGE = 'Service temporarily unavailable';

export default function TrellisGenerator({ getIdToken, userId, isGlobalOpen, toggleGlobalSidebar, globalSidebar }) {
  const { registerPanel, unregisterPanel } = useStudioPanels();
  const [searchParams, setSearchParams] = useSearchParams();
  const tripoTaskIdParam = searchParams.get("tripoTaskId");
  const workspaceRef = useRef(null);

  // Register panels with centralized manager
  useEffect(() => {
    registerPanel('L1');
    registerPanel('L2');
    registerPanel('R');
    return () => {
      unregisterPanel('L1');
      unregisterPanel('L2');
      unregisterPanel('R');
    };
  }, [registerPanel, unregisterPanel]);

  const {
    prompt, setPrompt,
    genStatus, setGenStatus,
    modelUrl, setModelUrl,
    trellisProgress,
    errorMsg, setErrorMsg,
    params, setParams,
    selectedStyle, setSelectedStyle,
    activeItem, setActiveItem,
    handleGenerate,
    enhancing,
    enhanceError,
    handleEnhance,
    handleDechant,
    customPreset,
    handleSaveCustomPreset,
    handleDeleteCustomPreset,
  } = useTrellisLogic(userId, getIdToken);

  const [leftOpen, setLeftOpen] = useState(true);
  useEffect(() => { setLeftOpen(isGlobalOpen); }, [isGlobalOpen]);

  useEffect(() => {
    document.documentElement.classList.add('ludus-3d-mobile-viewport');
    document.body.classList.add('ludus-3d-mobile-viewport');
    return () => {
      document.documentElement.classList.remove('ludus-3d-mobile-viewport');
      document.body.classList.remove('ludus-3d-mobile-viewport');
    };
  }, []);

  const [leftSecondaryOpen, setLeftSecondaryOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [historyItems, setHistoryItems] = useState([]);
  const [trellisAvailability, setTrellisAvailability] = useState({
    loading: true,
    available: false,
    message: TRELLIS_UNAVAILABLE_MESSAGE,
    code: 'TRELLIS_API_UNAVAILABLE',
  });
  const selectedHistoryBlobRef = useRef(null);

  const defaultHistoryTab = useMemo(() => tripoTaskIdParam ? 'tripo' : 'trellis', [tripoTaskIdParam]);
  const promptValidationMessage = useMemo(
    () => getTrellisPromptValidationMessage(prompt, selectedStyle),
    [prompt, selectedStyle],
  );
  const promptLength = useMemo(
    () => getTrellisPromptLength(prompt, selectedStyle),
    [prompt, selectedStyle],
  );

  const revokeSelectedHistoryBlob = useCallback(() => {
    if (!selectedHistoryBlobRef.current) return;
    URL.revokeObjectURL(selectedHistoryBlobRef.current);
    selectedHistoryBlobRef.current = null;
  }, []);

  useEffect(() => () => {
    revokeSelectedHistoryBlob();
  }, [revokeSelectedHistoryBlob]);

  const syncHistoryTaskInUrl = useCallback((item) => {
    setSearchParams(prev => {
      const n = new URLSearchParams(prev);
      if (item?.source === 'tripo' && item?.taskId) {
        n.set("tripoTaskId", item.taskId);
      } else {
        n.delete("tripoTaskId");
      }
      return n;
    }, { replace: true });
  }, [setSearchParams]);

  const handleHistorySelect = useCallback(async (item) => {
    setActiveItem(item);
    setGenStatus(item?.status || 'succeeded');
    setErrorMsg("");
    syncHistoryTaskInUrl(item);

    if (!item?.model_url) {
      revokeSelectedHistoryBlob();
      setModelUrl(null);
      return;
    }

    try {
      const nextModelUrl = await fetchGlbAsBlob(item.model_url, getIdToken, item.taskId);
      revokeSelectedHistoryBlob();
      selectedHistoryBlobRef.current = nextModelUrl?.startsWith?.('blob:') ? nextModelUrl : null;
      setModelUrl(nextModelUrl);
    } catch (error) {
      revokeSelectedHistoryBlob();
      setModelUrl(null);
      setGenStatus('failed');
      setErrorMsg(error?.message || "Model loading failed");
    }
  }, [
    getIdToken,
    revokeSelectedHistoryBlob,
    setActiveItem,
    setErrorMsg,
    setGenStatus,
    setModelUrl,
    syncHistoryTaskInUrl,
  ]);

  useEffect(() => {
    if (!tripoTaskIdParam) return;
    if (activeItem?.taskId === tripoTaskIdParam) return;
    const item = historyItems.find((entry) => entry.taskId === tripoTaskIdParam || entry.id === tripoTaskIdParam);
    if (!item) return;
    void handleHistorySelect(item);
  }, [activeItem?.taskId, handleHistorySelect, historyItems, tripoTaskIdParam]);

  const refreshTrellisAvailability = useCallback(async () => {
    if (!getIdToken) {
      setTrellisAvailability({
        loading: false,
        available: false,
        message: TRELLIS_UNAVAILABLE_MESSAGE,
        code: 'TRELLIS_API_UNAVAILABLE',
      });
      return;
    }

    try {
      const token = await getIdToken();
      const res = await fetch(`${API_BASE}${TRELLIS_AVAILABILITY_ENDPOINT}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      const available = res.ok && data.available === true;
      setTrellisAvailability({
        loading: false,
        available,
        message: available ? '' : (data.message || TRELLIS_UNAVAILABLE_MESSAGE),
        code: data.code || (available ? null : 'TRELLIS_API_UNAVAILABLE'),
        used: data.used,
        limit: data.limit,
        remaining: data.remaining,
        resetsAt: data.resetsAt,
      });
    } catch (err) {
      console.warn('Trellis availability check failed:', err);
      setTrellisAvailability({
        loading: false,
        available: false,
        message: TRELLIS_UNAVAILABLE_MESSAGE,
        code: 'TRELLIS_API_UNAVAILABLE',
      });
    }
  }, [getIdToken]);

  useEffect(() => {
    refreshTrellisAvailability();
    const id = window.setInterval(refreshTrellisAvailability, 60_000);
    return () => window.clearInterval(id);
  }, [refreshTrellisAvailability]);

  const handleGenerateWrap = async () => {
    if (promptValidationMessage) {
      setErrorMsg(promptValidationMessage);
      setGenStatus('failed');
      return;
    }
    if (!trellisAvailability.available) {
      setErrorMsg(trellisAvailability.message || TRELLIS_UNAVAILABLE_MESSAGE);
      return;
    }
    revokeSelectedHistoryBlob();
    await handleGenerate();
    await refreshTrellisAvailability();
    setRefreshTrigger(p => p + 1);
  };

  // Download the currently loaded model as a .glb file
  const handleDownload = useCallback(() => {
    const url = modelUrl;
    if (!url) return;

    const rawPrompt = activeItem?.prompt || 'trellis_model';
    const safeName = String(rawPrompt)
      .slice(0, 60)
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'trellis_model';
    const filename = `${safeName}.glb`;

    // The modelUrl is already a blob:// URL — trigger a browser download directly
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }, [modelUrl, activeItem?.prompt]);

  // Camera reset — forwarded to TrellisWorkspace via imperative ref
  const handleCameraReset = useCallback(() => {
    workspaceRef.current?.resetCamera?.();
  }, []);

  return (
    <StudioLayout
      leftOpen={leftOpen}
      setLeftOpen={toggleGlobalSidebar}
      leftSecondaryOpen={leftSecondaryOpen}
      setLeftSecondaryOpen={setLeftSecondaryOpen}
      rightOpen={rightOpen}
      setRightOpen={setRightOpen}
      leftWidth={320}
      leftSecondaryWidth={392}
      leftSecondaryClosedWidth={0}
      rightWidth={280}
      leftSidebar={globalSidebar}
      leftSecondarySidebar={
        <div className="h-full overflow-hidden bg-[#060410]/60 backdrop-blur-3xl border-r border-white/5">
          <div className="h-full overflow-hidden">
            <TrellisControls
              prompt={prompt}
              setPrompt={setPrompt}
              selectedStyle={selectedStyle}
              setSelectedStyle={setSelectedStyle}
              params={params}
              setParams={setParams}
              onGenerate={handleGenerateWrap}
              isRunning={genStatus === 'pending'}
              disabledReason={promptValidationMessage || (trellisAvailability.available ? '' : trellisAvailability.message)}
              promptLength={promptLength}
              promptMaxLength={TRELLIS_PROMPT_MAX_LENGTH}
              enhancing={enhancing}
              enhanceError={enhanceError}
              onEnhance={handleEnhance}
              onDechant={handleDechant}
              customPreset={customPreset}
              handleSaveCustomPreset={handleSaveCustomPreset}
              onDeleteCustomPreset={handleDeleteCustomPreset}
            />
          </div>
        </div>
      }
      rightSidebar={
        <Suspense fallback={null}>
          <Shared3DHistory
            key={defaultHistoryTab}
            userId={userId}
            getIdToken={getIdToken}
            color="#60a5fa"
            defaultTab={defaultHistoryTab}
            firestoreCollectionsByTab={{
              tripo: 'tripo_history',
              trellis: 'trellis_history',
              upload: 'tripo_history',
            }}
            activeItemId={activeItem?.id}
            refreshTrigger={refreshTrigger}
            onSelect={handleHistorySelect}
            onHistoryLoad={setHistoryItems}
            onReuse={(item) => {
              setPrompt(item.prompt);
            }}
            onDownload={handleDownload}
          />
        </Suspense>
      }
    >
      <TrellisWorkspace
        ref={workspaceRef}
        modelUrl={modelUrl}
        genStatus={genStatus}
        generationProgress={trellisProgress}
        errorMsg={errorMsg}
        activeItem={activeItem}
        onDownload={handleDownload}
        onCameraReset={handleCameraReset}
        leftWidth={320}
        rightWidth={280}
      />
    </StudioLayout>
  );
}
