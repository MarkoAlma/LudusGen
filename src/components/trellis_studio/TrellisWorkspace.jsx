import React, { lazy, Suspense, useState, useRef, useCallback, forwardRef, useImperativeHandle } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import {
  Box, Download, Camera, RotateCcw, Sparkles,
  Grid3x3, Move3d, Layers, Play, Square, AlertCircle, ChevronDown, ChevronUp, SlidersHorizontal,
} from 'lucide-react';

import { setCameraPreset } from '../../ai_components/meshy/viewer/threeHelpers';
import { IconBtn, Tooltip } from '../../ai_components/meshy/ui/Primitives';
import LightingControls from '../../ai_components/meshy/viewer/LightingControls';
import { useCompactHudCollapse } from '../../ai_components/shared/useCompactHudCollapse';
import {
  VIEW_MODES, WireframeControl, BgColorPicker
} from '../../ai_components/trellis';

const ThreeViewer = lazy(() => import('../../ai_components/meshy/viewer/ThreeViewer'));

const PBar = ({ value }) => (
  <div
    className="w-full h-[3px] rounded-full bg-white/10 overflow-hidden mt-4"
    role="progressbar"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value)}
  >
    <Motion.div
      initial={{ width: 0 }}
      animate={{ width: `${value}%` }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className="h-full bg-gradient-to-r from-primary to-cyan-400"
    />
  </div>
);

function getTrellisProgressLabel(progress) {
  if (progress >= 96) return 'Preparing Preview';
  if (progress >= 72) return 'Refining Mesh';
  if (progress >= 42) return 'Building Geometry';
  if (progress >= 16) return 'Sampling Structure';
  return 'Submitting Request';
}

const TRELLIS_LEGACY_MODEL_ERROR = /Trellis API[\s\S]*(?:3D|model|modellt)|Pr(?:Ă|Ä)|r(?:ö|Ă|Ä).*prompt/i;
const MOJIBAKE_MARKERS = /[ĂÄÅ]/;

function getTrellisErrorDisplayMessage(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  if (TRELLIS_LEGACY_MODEL_ERROR.test(text)) {
    return 'The Trellis API response did not include a 3D model. Try a shorter prompt or another style.';
  }
  if (MOJIBAKE_MARKERS.test(text)) {
    return 'Generation failed. Please adjust parameters and try again.';
  }
  return text;
}

const TrellisWorkspace = forwardRef(function TrellisWorkspace({
  modelUrl,
  genStatus,
  generationProgress = 0,
  errorMsg,
  activeItem,
  onDownload,
}, ref) {

  const [viewMode, setViewMode] = useState("uv");
  const [showGrid, setShowGrid] = useState(true);
  const [bgColor, setBgColor] = useState("grayish");

  // HUD States
  const [lightMode, setLightMode] = useState("studio");
  const [lStr, setLStr] = useState(1.4);
  const [lRot, setLRot] = useState(0);
  const [lElev, setLElev] = useState(45);
  const [lAutoR, setLAutoR] = useState(false);
  const [lAutoS, setLAutoS] = useState(0.5);
  const [dramC, setDramC] = useState("#ffffff");
  const [gc1, setGc1] = useState("#1e1e3a");
  const [gc2, setGc2] = useState("#111128");
  const [autoSpin, setAutoSpin] = useState(true);
  const [wireOv, setWireOv] = useState(false);
  const [wireOp, setWireOp] = useState(0.22);
  const [wireHex, setWireHex] = useState(0xffffff);

  const sceneRef = useRef(null);
  const isPending = genStatus === "pending" || genStatus === "running";
  const color = "#a78bfa";
  const { isCompactHud, hudCollapsed, setHudCollapsed } = useCompactHudCollapse();
  const topHudExpanded = !isCompactHud || !hudCollapsed;

  const progressValue = Math.max(0, Math.min(100, Math.round(Number(generationProgress) || 0)));
  const progressLabel = getTrellisProgressLabel(progressValue);
  const displayErrorMsg = getTrellisErrorDisplayMessage(errorMsg);

  const camP = useCallback((p) => {
    if (sceneRef.current) {
      setCameraPreset(sceneRef.current, p);
      setAutoSpin(p === "reset");
      sceneRef.current.autoSpin = p === "reset";
    }
  }, []);

  // Expose resetCamera() to parent via ref
  useImperativeHandle(ref, () => ({
    resetCamera: () => camP("reset"),
  }), [camP]);

  return (
    <div data-viewer-popover-root className="trellis-mobile-viewport relative h-full flex flex-col bg-[#0a0a0f] overflow-hidden">

      {/* ── TOP HUD ── */}
      <div className="border-b border-white/5 bg-[#0a0a0f]/80 backdrop-blur-2xl z-40 relative">
        <div
          data-trellis-hud-toggle
          className="hidden max-[650px]:flex items-center justify-between gap-3 px-3 py-2.5"
        >
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-[0.26em] text-white/75 italic">Viewer Controls</p>
            <p className="text-[9px] font-bold text-white/30 tracking-[0.12em] uppercase mt-1 max-[650px]:hidden">Orbit, light, grid, background</p>
          </div>
          <Motion.button
            whileTap={{ scale: 0.97 }}
            type="button"
            onClick={() => setHudCollapsed((value) => !value)}
            className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-white/70 shadow-[0_0_20px_rgba(139,92,246,0.12)]"
          >
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            {hudCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </Motion.button>
        </div>

        {topHudExpanded && (
          <div
            data-trellis-top-hud
            className="h-auto min-h-14 flex items-center justify-between px-2 sm:px-6 overflow-x-auto overflow-y-hidden md:overflow-visible md:overflow-x-visible md:overflow-y-visible gap-2 max-[650px]:px-3 max-[650px]:pb-3 max-[650px]:pt-1 max-[650px]:flex-col max-[650px]:items-stretch max-[650px]:justify-start max-[650px]:overflow-visible max-[380px]:overflow-visible max-[380px]:px-2 max-[380px]:py-2"
          >
            <div className="trellis-view-controls flex min-w-max flex-shrink-0 items-center gap-1 sm:gap-2 py-2 max-[650px]:min-w-0 max-[650px]:w-full max-[650px]:flex-col max-[650px]:items-stretch max-[650px]:gap-2 max-[650px]:py-0 max-[380px]:min-w-0 max-[380px]:w-full max-[380px]:flex-col max-[380px]:items-stretch max-[380px]:gap-2">
              <span className="hidden sm:inline text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mr-2 lg:mr-4 italic">View Orbit</span>
              <div className="trellis-view-mode-grid flex items-center gap-1 sm:gap-2 max-[650px]:grid max-[650px]:grid-cols-2 max-[650px]:gap-2 max-[380px]:grid max-[380px]:grid-cols-2 max-[380px]:gap-2">
                {VIEW_MODES.map(v => (
                  <Tooltip key={v.id} text={v.tip} side="bottom">
                    <button
                      onClick={() => setViewMode(v.id)}
                      className={`px-2 sm:px-4 py-1.5 rounded-xl text-[9px] sm:text-[10px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap max-[650px]:w-full max-[650px]:min-w-0 max-[650px]:text-center max-[380px]:w-full max-[380px]:min-w-0 max-[380px]:text-center ${viewMode === v.id ? 'bg-primary/20 text-white shadow-[0_0_20px_rgba(139,92,246,0.3)] border border-primary/30' : 'text-zinc-600 hover:text-zinc-400'
                        }`}
                    >
                      {v.label}
                    </button>
                  </Tooltip>
                ))}
              </div>
              {modelUrl && (
                <div className="trellis-wire-control-row flex justify-center max-[650px]:pt-0.5 max-[380px]:pt-0.5">
                  <WireframeControl
                    active={wireOv}
                    onToggle={() => setWireOv(!wireOv)}
                    opacity={wireOp}
                    onOpacityChange={setWireOp}
                    color={wireHex}
                    onColorChange={setWireHex}
                    accentColor={color}
                  />
                </div>
              )}
            </div>

            <div className="trellis-viewer-actions flex min-w-max flex-shrink-0 items-center gap-2 sm:gap-4 py-2 max-[650px]:min-w-0 max-[650px]:w-full max-[650px]:justify-center max-[650px]:border-t max-[650px]:border-white/5 max-[650px]:pt-2 max-[650px]:pb-0 max-[380px]:min-w-0 max-[380px]:w-full max-[380px]:justify-center max-[380px]:border-t max-[380px]:border-white/5 max-[380px]:pt-2 max-[380px]:pb-0">
              <BgColorPicker value={bgColor} onChange={setBgColor} />
              <div className="w-px h-5 bg-white/5 max-[380px]:hidden" />
              <LightingControls
                viewMode={viewMode}
                lightMode={lightMode} setLightMode={setLightMode}
                lightStrength={lStr} setLightStrength={setLStr}
                lightRotation={lRot} setLightRotation={setLRot}
                lightElevation={lElev} setLightElevation={setLElev}
                lightAutoRotate={lAutoR} setLightAutoRotate={setLAutoR}
                lightAutoRotateSpeed={lAutoS} setLightAutoRotateSpeed={setLAutoS}
                dramaticColor={dramC} setDramaticColor={setDramC}
                gridColor1={gc1} setGridColor1={setGc1}
                gridColor2={gc2} setGridColor2={setGc2}
                color={color}
              />
              <div className="w-px h-5 bg-white/5 max-[380px]:hidden" />
              <IconBtn
                icon={<Grid3x3 className="w-4 h-4" />}
                tip="Toggle Grid"
                active={showGrid}
                color={color}
                onClick={() => setShowGrid(!showGrid)}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Main Viewport ── */}
      <div className="flex-1 relative overflow-hidden bg-[#050508]">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] opacity-20"
            style={{ background: 'radial-gradient(circle, #3b82f630 0%, transparent 70%)' }} />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(15,15,35,1)_0%,rgba(5,5,10,1)_100%)]" />
        </div>

        <AnimatePresence>
          {isPending && (
            <Motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-[#050508]/72 backdrop-blur-xl flex items-center justify-center px-5 py-8 sm:p-10"
            >
              <div className="w-full max-w-[22rem] rounded-2xl border border-white/10 bg-[#0a0a10]/78 p-5 text-left shadow-[0_18px_60px_rgba(0,0,0,0.34),0_0_36px_rgba(138,43,226,0.10)]">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 shadow-[0_0_24px_rgba(138,43,226,0.14)]">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[15px] font-black italic uppercase tracking-[0.18em] text-white">
                      Generating Trellis Model
                    </h2>
                    <p className="mt-1 text-[9px] font-black uppercase tracking-[0.24em] text-primary/60">
                      Geometry pass in progress
                    </p>
                  </div>
                </div>
                <PBar value={progressValue} />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-[9px] font-black uppercase tracking-[0.22em] text-zinc-500">
                    {progressLabel}
                  </p>
                  <p className="text-[10px] font-black tabular-nums text-primary">
                    {progressValue}%
                  </p>
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>

        {/* ── Failed State ── */}
        <AnimatePresence>
          {genStatus === 'failed' && !isPending && (
            <Motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              className="absolute inset-0 z-50 bg-[#0a0a0f]/92 backdrop-blur-3xl flex flex-col items-center justify-center text-center px-5 py-8 sm:p-10"
            >
              {/* Error icon */}
              <Motion.div
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20, delay: 0.05 }}
                className="w-24 h-24 rounded-[2rem] bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-8"
                style={{ boxShadow: '0 0 40px rgba(239,68,68,0.15), inset 0 1px 0 rgba(255,255,255,0.04)' }}
              >
                <AlertCircle className="w-10 h-10 text-red-400" />
              </Motion.div>

              {/* Title */}
              <h2 className="text-2xl font-black text-white italic tracking-[0.2em] uppercase mb-4">
                Generation Failed
              </h2>

              {/* Error message card */}
              {displayErrorMsg && (
                <Motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1, duration: 0.25 }}
                  className="max-w-sm w-full mb-6"
                  style={{
                    background: 'rgba(239,68,68,0.06)',
                    border: '1px solid rgba(239,68,68,0.18)',
                    borderRadius: '0.875rem',
                    padding: '12px 16px',
                  }}
                >
                  <p className="text-red-300/90 font-bold text-xs leading-relaxed break-words">
                    {displayErrorMsg}
                  </p>
                </Motion.div>
              )}

              {/* Hint */}
              <p className="text-zinc-700 text-[9px] font-black uppercase tracking-[0.4em] italic">
                Adjust parameters and try again
              </p>

              {/* Subtle animated ring */}
              <Motion.div
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 12, ease: 'linear' }}
                className="absolute w-48 h-48 rounded-full"
                style={{ border: '1px dashed rgba(239,68,68,0.06)', pointerEvents: 'none' }}
              />
            </Motion.div>
          )}
        </AnimatePresence>

        {!modelUrl && !isPending && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 pt-8 pb-28 sm:p-10 pointer-events-none max-[380px]:justify-start max-[380px]:pt-12 max-[380px]:pb-24">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[2.5rem] bg-white/[0.01] border border-white/5 flex items-center justify-center mb-8 sm:mb-10 max-[380px]:mb-6">
              <Box className="w-8 h-8 sm:w-10 sm:h-10 text-zinc-900" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-zinc-800 italic tracking-[0.22em] sm:tracking-[0.4em] uppercase mb-4 opacity-50 max-[380px]:text-lg max-[380px]:tracking-[0.16em]">Ready for preview</h2>
            <p className="text-zinc-900/40 max-w-sm font-black text-[9px] uppercase tracking-[0.28em] sm:tracking-[0.5em] italic max-[380px]:max-w-[14rem] max-[380px]:tracking-[0.16em]">Add a Trellis model to start orbiting here</p>
          </div>
        )}

        {modelUrl && (
          <div className="absolute inset-0">
            <Suspense fallback={null}>
              <ThreeViewer
                modelUrl={modelUrl}
                mobileGestureControls={true}
                viewMode={viewMode}
                lightMode={lightMode}
                showGrid={showGrid}
                bgColor={bgColor}
                lightStrength={lStr}
                lightRotation={lRot}
                lightElevation={lElev}
                lightAutoRotate={lAutoR}
                lightAutoRotateSpeed={lAutoS}
                dramaticColor={dramC}
                wireframeOverlay={wireOv}
                wireOpacity={wireOp}
                wireHexColor={wireHex}
                autoSpin={autoSpin}
                gridColor1={gc1}
                gridColor2={gc2}
                onSpinStop={() => setAutoSpin(false)}
                onReady={(s) => { sceneRef.current = s; }}
                color={color}
              />
            </Suspense>
          </div>
        )}

        {/* ── BOTTOM HUD ── */}
        <div className="trellis-bottom-hud absolute inset-x-2 bottom-[calc(env(safe-area-inset-bottom,0px)+0.5rem)] sm:bottom-8 flex items-center justify-center gap-3 z-40">
          <div className="max-w-full overflow-x-auto bg-[#0a0a0f]/60 backdrop-blur-3xl px-2 sm:px-4 py-2.5 rounded-2xl border border-white/5 flex items-center gap-2 sm:gap-5 shadow-2xl">
            <div className="flex items-center gap-2 pr-4 border-r border-white/5">
              <IconBtn icon={<RotateCcw className="w-4 h-4" />} tip="Reset Camera" onClick={() => camP("reset")} />
              <IconBtn icon={<Camera className="w-4 h-4" />} tip="Front View" onClick={() => camP("front")} />
              <IconBtn icon={<Move3d className="w-4 h-4" />} tip="Side View" onClick={() => camP("side")} />
              <IconBtn icon={<Layers className="w-4 h-4" />} tip="Top View" onClick={() => camP("top")} />
            </div>

            <Motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setAutoSpin(!autoSpin)}
              className={`flex items-center gap-2.5 px-3 sm:px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap ${autoSpin ? 'bg-primary text-white shadow-primary-glow' : 'bg-white/5 text-zinc-600 border border-white/5 hover:text-white'
                }`}
            >
              {autoSpin ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span className="hidden sm:inline">{autoSpin ? "Stop Spinner" : "Start Spinner"}</span>
            </Motion.button>

            <div className="w-px h-5 bg-white/5 mx-1" />

              <Motion.button
                whileHover={{ scale: 1.05, backgroundColor: 'rgba(255,255,255,0.1)' }}
                whileTap={{ scale: 0.95 }}
                onClick={onDownload}
                disabled={!modelUrl}
                className="trellis-export-btn flex items-center gap-2.5 px-3 sm:px-5 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-[10px] font-black uppercase tracking-widest shadow-xl disabled:opacity-30 disabled:cursor-not-allowed whitespace-nowrap"
              >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Production Export</span>
            </Motion.button>
          </div>
        </div>

        {activeItem && !isPending && (
          <div className="absolute top-4 left-4 right-4 sm:top-20 sm:left-10 sm:right-auto flex items-center gap-3">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-emerald-glow" />
            <p className="truncate text-[10px] font-black text-white/30 uppercase tracking-[0.2em] sm:tracking-[0.3em] italic">Active Node: {activeItem.name || 'Nexus Alpha'}</p>
          </div>
        )}
      </div>

      {activeItem && !isPending && (
        <div className="h-10 bg-[#0a0a0f] border-t border-white/5 px-3 sm:px-6 flex items-center justify-between relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-transparent to-transparent opacity-50" />
          <div className="relative z-10 text-[8px] font-black uppercase tracking-[0.4em] text-zinc-600 italic flex items-center gap-2">
            <div className="w-2 h-0.5 bg-primary/30" />
            Spatial Logic Stream v2.4.0
          </div>
          <div className="flex items-center gap-3 sm:gap-8 relative z-10">
            <span className="hidden sm:flex text-[8px] font-black text-zinc-700 uppercase tracking-widest items-center gap-2">
              Neural Precision: <span className="text-emerald-500/60">Optimized</span>
            </span>
            <div className="hidden sm:block w-[1px] h-3 bg-white/5" />
            <span className="text-[8px] font-black text-zinc-700 uppercase tracking-widest">
              Latency: <span className="text-zinc-500">14ms</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
});

export default TrellisWorkspace;
