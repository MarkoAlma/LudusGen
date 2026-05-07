import { useState, useRef, useCallback } from 'react';
import {
  defaultParams,
  fetchGlbAsBlob,
  saveHistoryToFirestore,
} from '../ai_components/trellis/utils';
import {
  TRELLIS_ENHANCE_PROMPT,
  TRELLIS_SIMPLIFY_PROMPT,
} from '../ai_components/trellis/trellisPromptInstructions';
import {
  TRELLIS_PROMPT_MAX_LENGTH,
  buildTrellisPrompt,
  clampTrellisParams,
  getTrellisPromptValidationMessage,
  normalizeTrellisPrompt,
  resolveTrellisSeed,
} from '../ai_components/trellis/trellisContract';
import { API_BASE } from '../api/client';
import { useJobs } from '../context/JobsContext';
import {
  TRELLIS_PROGRESS_START,
  clampTrellisProgress,
  startTrellisProgressTimer,
} from './trellisProgress.js';

export { getTrellisForcedProgress, startTrellisProgressTimer } from './trellisProgress.js';

function createTrellisJobId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `trellis_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeTrellisTaskId(data) {
  const raw = data?.taskId ?? data?.task_id ?? data?.trellisTaskId ?? data?.id ?? null;
  const taskId = String(raw || '').trim();
  return taskId || null;
}

// Strip AI response artifacts (Negative prompt:, Prompt:, labels, etc.)
function sanitizeTrellisPrompt(raw) {
  const cleaned = (raw || '').trim()
    .replace(/^```[a-z]*\s*/i, '').replace(/\s*```$/i, '').trim()
    .replace(/\bnegative[\s_-]?prompt\s*:.*$/is, '').trim()
    .replace(/^(?:(?:enhanced|simplified|optimized|final)\s+)?(?:prompt|output|result)\s*:\s*/i, '').trim()
    .replace(/\n\s*(?:note|notes|tip|warning|caution)\s*:.*$/is, '').trim();
  const normalized = normalizeTrellisPrompt(cleaned);
  if (normalized.length <= TRELLIS_PROMPT_MAX_LENGTH) return normalized;
  const clipped = normalized.slice(0, TRELLIS_PROMPT_MAX_LENGTH).replace(/\s+\S*$/, '').trim();
  return clipped || normalized.slice(0, TRELLIS_PROMPT_MAX_LENGTH).trim();
}
export function useTrellisLogic(userId, getIdToken) {
  const [prompt, setPrompt] = useState("");
  const [genStatus, setGenStatus] = useState("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [modelUrl, setModelUrl] = useState(null);
  const [trellisProgress, setTrellisProgress] = useState(0);
  const [params, setParams] = useState(defaultParams);
  const [selectedStyle, setSelectedStyle] = useState("nostyle");
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading] = useState(false);
  const [activeItem, setActiveItem] = useState(null);
  
  const abortRef = useRef(null);
  const activeJobIdRef = useRef(null);
  const {
    addJob,
    updateJob,
    markJobDoneAndSeen,
    markJobError,
    registerCancelHandler,
    unregisterCancelHandler,
  } = useJobs();
 
   // Custom Preset Persistence
   const [customPreset, setCustomPreset] = useState(() => {
     try {
       const saved = localStorage.getItem('trellis_custom_preset');
       return saved ? JSON.parse(saved) : null;
     } catch {
       return null;
     }
   });
 
   const handleSaveCustomPreset = useCallback((newParams) => {
     const preset = {
       slat_cfg_scale: newParams.slat_cfg_scale,
       ss_cfg_scale: newParams.ss_cfg_scale,
       slat_sampling_steps: newParams.slat_sampling_steps,
       ss_sampling_steps: newParams.ss_sampling_steps,
     };
     localStorage.setItem('trellis_custom_preset', JSON.stringify(preset));
     setCustomPreset(preset);
   }, []);

   const handleDeleteCustomPreset = useCallback(() => {
     localStorage.removeItem('trellis_custom_preset');
     setCustomPreset(null);
   }, []);

  const authHeaders = useCallback(async () => {
    const token = getIdToken ? await getIdToken() : "";
    return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
  }, [getIdToken]);

  const handleGenerate = async () => {
    if (genStatus === "pending" || !prompt.trim()) return;
    const promptValidationMessage = getTrellisPromptValidationMessage(prompt, selectedStyle);
    if (promptValidationMessage) {
      setErrorMsg(promptValidationMessage);
      setGenStatus("failed");
      setTrellisProgress(0);
      return;
    }
    setGenStatus("pending");
    setErrorMsg("");
    setTrellisProgress(TRELLIS_PROGRESS_START);
    
    const controller = new AbortController();
    abortRef.current = controller;
    const trellisJobId = createTrellisJobId();
    activeJobIdRef.current = trellisJobId;
    const now = Date.now();
    const jobTitle = prompt.trim().slice(0, 72) || "Trellis model";
    const publishProgress = (nextProgress) => {
      const progress = clampTrellisProgress(nextProgress);
      setTrellisProgress(progress);
      updateJob(trellisJobId, { progress, status: "running", updatedAt: Date.now() });
    };
    let stopProgress = () => {};

    addJob({
      id: trellisJobId,
      jobId: trellisJobId,
      kind: "trellis",
      panelType: "trellis",
      title: jobTitle,
      status: "running",
      progress: TRELLIS_PROGRESS_START,
      createdAt: now,
      updatedAt: now,
      errorMessage: null,
      completedAt: null,
      seenAt: null,
    });
    registerCancelHandler(trellisJobId, () => controller.abort());
    stopProgress = startTrellisProgressTimer(publishProgress);

    try {
      const headers = await authHeaders();
      const resolvedSeed = resolveTrellisSeed(params);
      const finalPrompt = buildTrellisPrompt(prompt, selectedStyle);
      const finalParams = clampTrellisParams({
        ...params,
        seed: resolvedSeed,
      });

      const res = await fetch(`${API_BASE}/api/trellis`, {
        method: "POST", 
        headers, 
        signal: controller.signal,
        body: JSON.stringify({
          prompt: finalPrompt,
          ...finalParams,
          jobId: trellisJobId,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.message || "Generation failed");
      if (!data.glb_url) throw new Error("Generation succeeded, but no model URL was returned");

      publishProgress(96);
      const blobUrl = await fetchGlbAsBlob(data.glb_url, getIdToken);
      setModelUrl(blobUrl);
      publishProgress(100);
      setGenStatus("succeeded");

      // Save to history
      const taskId = normalizeTrellisTaskId(data);
      const itemData = {
        prompt: prompt.trim(),
        status: "succeeded",
        model_url: data.glb_url,
        params: finalParams,
        style: selectedStyle,
        ts: Date.now()
      };
      if (taskId) itemData.taskId = taskId;
      
      let docId = taskId || `trellis_${itemData.ts}`;
      try {
        const saved = await saveHistoryToFirestore(userId, itemData);
        docId = saved?.docId || docId;
      } catch (historyError) {
        console.warn("[useTrellisLogic] History save failed after successful generation:", historyError);
      }

      const newItem = { id: docId, ...itemData, createdAt: { toDate: () => new Date() } };
      setHistory(prev => [newItem, ...prev]);
      setActiveItem(newItem);
      markJobDoneAndSeen(trellisJobId, {
        progress: 100,
        taskId: taskId || docId,
        modelUrl: data.glb_url,
        title: jobTitle,
      });

      // Acknowledge task to stop background recovery polling
      if (taskId && !taskId.startsWith("trellis_")) {
        fetch(`${API_BASE}/api/tripo/task/${taskId}/ack`, {
          method: "POST",
          headers
        }).catch(e => console.warn(`[useTrellisLogic] ACK failed for task ${taskId}:`, e.message));
      }

    } catch (err) {
      const message = err.name === "AbortError"
        ? "Generation cancelled."
        : (err.message || "Generation failed");
      setErrorMsg(message);
      setGenStatus("failed");
      markJobError(trellisJobId, message);
    } finally {
      stopProgress();
      unregisterCancelHandler(trellisJobId);
      abortRef.current = null;
      activeJobIdRef.current = null;
    }
  };

  const handleStop = () => abortRef.current?.abort();

  const handleEnhance = async () => {
    if (!prompt.trim() || enhancing) return;
    setEnhancing(true);
    setEnhanceError(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`${API_BASE}/api/enhance`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          provider: "groq",
          messages: [
            { role: "system", content: TRELLIS_ENHANCE_PROMPT },
            { role: "user", content: prompt.trim() }
          ],
          temperature: 0.4,
          top_p: 0.9,
          max_tokens: 1000
        }),
      });
      if (!res.ok) {
        let errMsg = `HTTP ${res.status}`;
        try { const j = await res.json(); errMsg = j.message || errMsg; } catch { /* keep fallback HTTP error */ }
        throw new Error(errMsg);
      }
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "API error");
      const raw = (json.content || "").trim();
      const cleaned = raw
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();
      try {
        const parsed = JSON.parse(cleaned);
        if (parsed?.prompt) setPrompt(sanitizeTrellisPrompt(parsed.prompt));
        else if (cleaned) setPrompt(sanitizeTrellisPrompt(cleaned));
      } catch {
        if (cleaned) setPrompt(sanitizeTrellisPrompt(cleaned));
      }
    } catch (err) {
      console.warn("Enhance failed:", err);
      setEnhanceError(err.message || "Prompt enhancement failed");
    } finally {
      setEnhancing(false);
    }
  };

  const handleDechant = async () => {
    if (!prompt.trim() || enhancing) return;
    setEnhancing(true);
    setEnhanceError(null);
    try {
      const headers = await authHeaders();
      const res = await fetch(`${API_BASE}/api/enhance`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          model: "openai/gpt-oss-120b",
          provider: "groq",
          messages: [
            { role: "system", content: TRELLIS_SIMPLIFY_PROMPT },
            { role: "user", content: prompt.trim() }
          ],
          temperature: 0.4,
          top_p: 0.9,
          max_tokens: 800
        }),
      });
      if (!res.ok) {
        let errMsg = `HTTP ${res.status}`;
        try { const j = await res.json(); errMsg = j.message || errMsg; } catch { /* keep fallback HTTP error */ }
        throw new Error(errMsg);
      }
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "API error");
      const raw = (json.content || "").trim();
      if (raw) setPrompt(sanitizeTrellisPrompt(raw));
    } catch (err) {
      console.warn("Dechant failed:", err);
      setEnhanceError(err.message || "Prompt simplification failed");
    } finally {
      setEnhancing(false);
    }
  };

  return {
    prompt, setPrompt,
    genStatus, setGenStatus,
    errorMsg, setErrorMsg,
    modelUrl, setModelUrl,
    trellisProgress,
    params, setParams,
    selectedStyle, setSelectedStyle,
    enhancing, setEnhancing,
    enhanceError,
    history, setHistory,
    historyLoading,
    activeItem, setActiveItem,
    handleGenerate,
    handleStop,
    handleEnhance,
    handleDechant,
    customPreset,
    handleSaveCustomPreset,
    handleDeleteCustomPreset,
  };
}
