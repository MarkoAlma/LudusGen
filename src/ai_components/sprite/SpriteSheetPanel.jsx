// SpriteSheetPanel — Production-ready Segmind 2D Sprite Sheet Generator
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Sparkles, Download, RotateCcw, Clock, ZoomIn, ZoomOut,
  Trash2, Image as ImageIcon, Maximize2, Minimize2,
  ChevronDown, ChevronUp, Film, Wand2, AlertCircle, Search, X,
  PanelRightClose, PanelRightOpen, Bone, Layers, Orbit, PackageCheck,
  Play, Grid3X3, Box, ShieldCheck, Cpu, BadgeCheck,
  Route, Palette, Rows3, CircleDot,
} from 'lucide-react';
import { API_BASE, ENDPOINTS, authHeaders, enhancePrompt } from '../../api/client';
import StudioLayout from '../../components/shared/StudioLayout';

const LS_KEY = 'sprite_sheet_history_v1';
const PROMPT_MAX = 500;
const EXPECTED_MS = 150_000;
const SPRITE_JOB_POLL_MS = 2000;
const SPRITE_JOB_TIMEOUT_MS = 10 * 60 * 1000;
const SPRITE_SERVICE_UNAVAILABLE = true;
const SPRITE_SERVICE_UNAVAILABLE_MESSAGE = 'service temporarily unavailable';

const ENHANCE_SYSTEM = `You are a creative AI prompt engineer specializing in 2D game character animation descriptions.
Expand the user's brief animation description into a vivid, detailed scene for a sprite sheet generator.
Keep it under 120 words. Return ONLY the improved prompt, no explanations.`;

// ── localStorage ───────────────────────────────────────────────────────────
const loadHistory = () => {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; }
};
const saveHistory = (h) => {
  try { localStorage.setItem(LS_KEY, JSON.stringify(h.slice(0, 30))); } catch { /* ignore localStorage failures */ }
};
const fmtDate = (ts) =>
  new Date(ts).toLocaleString('hu-HU', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

const waitForSpritePoll = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) {
    reject(Object.assign(new Error('Generation cancelled.'), { name: 'AbortError' }));
    return;
  }
  const timer = window.setTimeout(resolve, ms);
  signal?.addEventListener('abort', () => {
    window.clearTimeout(timer);
    reject(Object.assign(new Error('Generation cancelled.'), { name: 'AbortError' }));
  }, { once: true });
});

const SUGGESTIONS = [
  'a warrior swinging a sword',
  'a wizard casting a spell',
  'a ninja running and jumping',
  'a knight blocking with a shield',
  'a mage throwing fireballs',
  'a rogue sneaking and backstabbing',
  'a dragon flapping wings',
  'a hero performing a victory pose',
];

// ══════════════════════════════════════════════════════════════════════════
const PROVIDER_OPTIONS = [
  { id: 'auto', label: 'Auto Router', tag: 'Smart', description: 'Routes by capability', accent: '#ff007f', icon: Route },
  { id: 'pixellab', label: 'PixelLab', tag: 'Pixel', description: 'Pixel art, rotate, skeleton', accent: '#00e5ff', icon: Grid3X3 },
  { id: 'godmode', label: 'God Mode', tag: 'Rig', description: 'Spine, layered, retarget', accent: '#8a2be2', icon: Bone },
  { id: 'segmind', label: 'Segmind', tag: 'Art', description: 'FLUX, SDXL, batch', accent: '#ff007f', icon: Palette },
];

const STYLE_HINTS = [
  { id: '', label: 'Auto style' },
  { id: 'pixel art', label: 'Pixel art' },
  { id: 'modern smooth 2D spine animation', label: 'Modern Spine' },
  { id: 'anime illustrated fantasy', label: 'Anime/Fantasy' },
];

const SPRITE_OPERATIONS = [
  { output: 'sprite', operation: 'static_sprite', label: 'Sprite', icon: Box, providers: ['pixellab', 'segmind', 'godmode'], requiresReference: false },
  { output: 'sprite_sheet', operation: 'sprite_sheet', label: 'Sheet', icon: Rows3, providers: ['pixellab', 'godmode', 'segmind'], requiresReference: false },
  { output: 'animation_text', operation: 'text_animation', label: 'Text Anim', icon: Play, providers: ['pixellab', 'godmode'], requiresReference: true },
  { output: 'animation_skeleton', operation: 'skeleton_animation', label: 'Skeleton', icon: Bone, providers: ['pixellab'], requiresReference: true },
  { output: 'rotation', operation: 'rotation_8', label: '4/8 Rotate', icon: Orbit, providers: ['pixellab'], requiresReference: true },
  { output: 'spine', operation: 'spine_export', label: 'Spine', icon: ShieldCheck, providers: ['godmode'], requiresReference: true },
  { output: 'layered', operation: 'layered_export', label: 'Layers', icon: Layers, providers: ['godmode'], requiresReference: true },
  { output: 'retarget', operation: 'retarget_animation', label: 'Retarget', icon: BadgeCheck, providers: ['godmode'], requiresReference: true },
  { output: 'batch', operation: 'batch_generation', label: 'Batch', icon: PackageCheck, providers: ['segmind'], requiresReference: false },
];

const DIRECTIONS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'];
const CAMERA_VIEWS = ['side', 'low top-down', 'high top-down', 'isometric'];
const EXPORT_FORMATS = ['png', 'sprite_sheet', 'atlas_json', 'spine', 'layers'];
const SEGMIND_MODELS = ['flux-schnell', 'fast-flux-schnell', 'sdxl'];
const supportsOperation = (providerId, operation) =>
  providerId === 'auto' || operation.providers.includes(providerId);

export default function SpriteSheetPanel({
  getIdToken,
  isGlobalOpen,
  toggleGlobalSidebar,
  globalSidebar,
}) {
  const [prompt, setPrompt] = useState('');
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [images, setImages] = useState([]);          // array from backend
  const [activeIdx, setActiveIdx] = useState(0);     // which image is shown
  const [assetInfo, setAssetInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [history, setHistory] = useState(loadHistory);
  const [referenceImage, setReferenceImage] = useState(null);
  const [preferredProvider, setPreferredProvider] = useState('auto');
  const [styleHint, setStyleHint] = useState('');
  const [outputMode, setOutputMode] = useState('sprite_sheet');
  const [actionHint, setActionHint] = useState('idle');
  const [directionSet, setDirectionSet] = useState('none');
  const [routeInfo, setRouteInfo] = useState(null);
  const [jobStatus, setJobStatus] = useState('');
  const [capabilityStatus, setCapabilityStatus] = useState('fallback');
  const [frameCount, setFrameCount] = useState(4);
  const [cameraView, setCameraView] = useState('side');
  const [direction, setDirection] = useState('south');
  const [fromDirection, setFromDirection] = useState('south');
  const [toDirection, setToDirection] = useState('east');
  const [segmindModel, setSegmindModel] = useState('flux-schnell');
  const [batchCount, setBatchCount] = useState(1);
  const [steps, setSteps] = useState(4);
  const [detailLevel, setDetailLevel] = useState('medium detail');
  const [outlineMode, setOutlineMode] = useState('single color black outline');
  const [exportFormats, setExportFormats] = useState(['png']);
  const [animationPreset, setAnimationPreset] = useState('');
  const [retargetAnimationId, setRetargetAnimationId] = useState('');
  const [skeletonKeypoints] = useState([]);
  
  // Layout states
  const [leftSecondaryOpen, setLeftSecondaryOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(true);
  
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [elapsed, setElapsed] = useState(0);        // seconds elapsed
  const [progress, setProgress] = useState(0);      // 0-100 simulated
  const textareaRef = useRef(null);
  const abortRef = useRef(null);
  const timerRef = useRef(null);
  const activeOperation = SPRITE_OPERATIONS.find((operation) => operation.output === outputMode) || SPRITE_OPERATIONS[0];
  const routedProvider = routeInfo?.provider && supportsOperation(routeInfo.provider, activeOperation)
    ? routeInfo.provider
    : null;
  const activeProvider = preferredProvider === 'auto'
    ? (routedProvider || activeOperation.providers[0])
    : preferredProvider;
  const requiresReference = activeOperation.requiresReference;
  const selectedProviderInfo = PROVIDER_OPTIONS.find((provider) => provider.id === activeProvider) || PROVIDER_OPTIONS[0];

  const handleImageUpload = useCallback((e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Csak kép formátum megengedett (PNG, JPG).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 1024;
        let width = img.width;
        let height = img.height;
        if (width > height) {
          if (width > MAX_SIZE) { height *= MAX_SIZE / width; width = MAX_SIZE; }
        } else {
          if (height > MAX_SIZE) { width *= MAX_SIZE / height; height = MAX_SIZE; }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        // Convert to highly optimized JPEG base64 to save bandwidth
        setReferenceImage(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = ''; // reset
  }, []);

  const handleEnhance = useCallback(async () => {
    if (SPRITE_SERVICE_UNAVAILABLE) {
      toast.error(SPRITE_SERVICE_UNAVAILABLE_MESSAGE);
      return;
    }
    if (!prompt.trim() || isEnhancing || isGenerating) return;
    setIsEnhancing(true);
    try {
      const enhanced = await enhancePrompt({
        systemPrompt: ENHANCE_SYSTEM,
        userPrompt: prompt.trim(),
        max_tokens: 200,
        temperature: 0.75,
        getIdTokenOrToken: getIdToken,
      });
      setPrompt(enhanced.slice(0, PROMPT_MAX));
      toast.success('Prompt enhanced!');
    } catch (e) {
      toast.error('Enhance failed: ' + e.message);
    } finally {
      setIsEnhancing(false);
    }
  }, [prompt, isEnhancing, isGenerating, getIdToken]);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    toast('History cleared.');
  }, []);

  const filteredHistory = historySearch.trim()
    ? history.filter(i => i.prompt.toLowerCase().includes(historySearch.toLowerCase()))
    : history;

  useEffect(() => { saveHistory(history); }, [history]);

  // Restore last session image
  useEffect(() => {
    const last = loadHistory()[0];
    if (last?.images?.length) {
      setImages(last.images);
      setActiveIdx(0);
      setAssetInfo(last.assets || null);
      setRouteInfo(last.route || (last.provider ? { provider: last.provider, strategy: 'history' } : null));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}${ENDPOINTS.SPRITE_CAPABILITIES}`)
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (!cancelled && data?.success) setCapabilityStatus('live');
      })
      .catch(() => {
        if (!cancelled) setCapabilityStatus('fallback');
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (preferredProvider === 'auto' || supportsOperation(preferredProvider, activeOperation)) return;
    const next = SPRITE_OPERATIONS.find((operation) => supportsOperation(preferredProvider, operation));
    if (next) setOutputMode(next.output);
  }, [preferredProvider, activeOperation]);

  // Cleanup timer on unmount
  useEffect(() => () => clearInterval(timerRef.current), []);

  const startTimer = useCallback(() => {
    const t0 = Date.now();
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      const secs = (Date.now() - t0) / 1000;
      setElapsed(Math.floor(secs));
      // Logarithmic simulated progress: fast at start, asymptotes to 95%
      setProgress(Math.min(95, Math.round(95 * (1 - Math.exp(-secs / (EXPECTED_MS / 1000 / 3))))));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    clearInterval(timerRef.current);
    setProgress(100);
  }, []);

  const handleGenerate = useCallback(async () => {
    if (SPRITE_SERVICE_UNAVAILABLE) {
      toast.error(SPRITE_SERVICE_UNAVAILABLE_MESSAGE);
      return;
    }
    if (isGenerating) return;
    const scene = prompt.trim();
    if (!scene) { toast.error('Describe your animation scene first.'); textareaRef.current?.focus(); return; }
    if (requiresReference && !referenceImage) {
      toast.error(`${activeOperation.label} needs a reference character image.`);
      return;
    }

    setIsGenerating(true);
    setErrorMsg('');
    setRouteInfo(null);
    setJobStatus('');
    setAssetInfo(null);
    setElapsed(0);
    setProgress(0);
    startTimer();

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const headers = await authHeaders(getIdToken);
      const highResSegmind = preferredProvider === 'segmind' || outputMode === 'batch';
      const payload = {
        prompt: scene,
        style: styleHint,
        provider: preferredProvider,
        options: {
          output: outputMode,
          action: actionHint,
          directionSet,
          noBackground: true,
          imageSize: highResSegmind
            ? { width: 768, height: 768 }
            : outputMode.includes('animation') || outputMode === 'rotation'
              ? { width: 128, height: 128 }
              : { width: 128, height: 128 },
          frameCount,
          view: cameraView,
          direction,
          fromDirection,
          toDirection,
          fromView: cameraView,
          toView: cameraView,
          model: segmindModel,
          batchCount: outputMode === 'batch' ? batchCount : 1,
          steps,
          detail: detailLevel,
          outline: outlineMode,
          exportFormats,
          animationPreset,
          retargetAnimationId,
          skeletonKeypoints,
        },
      };
      if (referenceImage) {
        payload.referenceImage = referenceImage;
      }

      const parseSpriteJson = async (response) => {
        let parsed;
        try { parsed = await response.json(); } catch { throw new Error(`Server error (${response.status})`); }
        if (!response.ok || parsed.success === false) throw new Error(parsed.message || `HTTP ${response.status}`);
        return parsed;
      };
      const completedResponseFrom = (payloadData) => payloadData.response || payloadData.job?.response || null;
      const pollSpriteJob = async (jobId) => {
        const deadline = Date.now() + SPRITE_JOB_TIMEOUT_MS;
        while (Date.now() < deadline) {
          await waitForSpritePoll(SPRITE_JOB_POLL_MS, controller.signal);
          const jobRes = await fetch(`${API_BASE}${ENDPOINTS.SPRITE_JOB_STATUS(jobId)}`, {
            headers,
            signal: controller.signal,
          });
          const jobData = await parseSpriteJson(jobRes);
          const job = jobData.job;
          if (job?.route) setRouteInfo(job.route);
          if (job?.status) setJobStatus(job.status);
          if (job?.status === 'completed') return completedResponseFrom(jobData);
          if (job?.status === 'failed') {
            throw new Error(job.error?.message || 'Sprite generation failed.');
          }
        }
        throw new Error('Generation timed out. Please try again.');
      };

      const createRes = await fetch(`${API_BASE}${ENDPOINTS.SPRITE_JOB_CREATE}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const createData = await parseSpriteJson(createRes);
      if (createData.job?.route) setRouteInfo(createData.job.route);
      setJobStatus(createData.job?.status || createData.status || 'queued');

      let data = completedResponseFrom(createData);
      if (!data && createData.jobId) {
        data = await pollSpriteJob(createData.jobId);
      }
      if (!data) throw new Error('No sprite job response was returned.');
      if (!data.success) throw new Error(data.message || 'Sprite generation failed.');

      const imgs = Array.isArray(data.images) && data.images.length > 0
        ? data.images
        : [];

      if (imgs.length === 0) {
        console.warn('[SpriteSheet] No images in response. Raw output:', data.output);
        throw new Error('No image was returned by the API. Please try again.');
      }

      stopTimer();
      setImages(imgs);
      setActiveIdx(0);
      setZoom(1);
      setAssetInfo(data.assets || null);
      setRouteInfo(data.route || { provider: data.provider || 'unknown', strategy: 'unknown' });

      const entry = {
        id: `ss_${Date.now()}`,
        prompt: scene,
        images: imgs,
        provider: data.provider || data.route?.provider || 'unknown',
        route: data.route || null,
        assets: data.assets || null,
        elapsedSeconds: data.elapsedSeconds,
        ts: Date.now(),
      };
      setHistory((h) => [entry, ...h]);
      toast.success(`Sprite sheet ready! (${data.elapsedSeconds?.toFixed(0) ?? '?'}s)`);
    } catch (err) {
      stopTimer();
      if (err.name === 'AbortError') {
        toast('Generation cancelled.');
      } else {
        const msg = err.message || 'Generation failed';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } finally {
      setIsGenerating(false);
      setJobStatus('');
      abortRef.current = null;
    }
  }, [
    isGenerating, prompt, requiresReference, referenceImage, activeOperation.label,
    getIdToken, startTimer, stopTimer, preferredProvider, styleHint, outputMode,
    actionHint, directionSet, frameCount, cameraView, direction, fromDirection,
    toDirection, segmindModel, batchCount, steps, detailLevel, outlineMode,
    exportFormats, animationPreset, retargetAnimationId, skeletonKeypoints,
  ]);

  const handleCancel = useCallback(() => { abortRef.current?.abort(); }, []);

  const handleDownload = useCallback(async () => {
    const url = images[activeIdx];
    if (!url) return;
    try {
      const link = document.createElement('a');
      if (url.startsWith('data:')) {
        link.href = url;
      } else {
        const resp = await fetch(url);
        const blob = await resp.blob();
        link.href = URL.createObjectURL(blob);
      }
      link.download = `sprite_sheet_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Downloaded!');
    } catch { toast.error('Download failed — try right-click → Save image.'); }
  }, [images, activeIdx]);

  const handleHistorySelect = useCallback((item) => {
    if (item.images?.length) { setImages(item.images); setActiveIdx(0); }
    setPrompt(item.prompt);
    setAssetInfo(item.assets || null);
    setRouteInfo(item.route || (item.provider ? { provider: item.provider, strategy: 'history' } : null));
    setZoom(1);
  }, []);

  const handleHistoryDelete = useCallback((id, e) => {
    e.stopPropagation();
    setHistory((h) => h.filter((i) => i.id !== id));
  }, []);

  const handleSuggestion = useCallback((s) => {
    setPrompt(s);
    setSuggestionsOpen(false);
    textareaRef.current?.focus();
  }, []);

  const toggleExportFormat = useCallback((format) => {
    setExportFormats((current) => {
      if (current.includes(format)) {
        const next = current.filter((item) => item !== format);
        return next.length ? next : ['png'];
      }
      return [...current, format].slice(0, 5);
    });
  }, []);

  const currentImage = images[activeIdx] || null;
  const canGenerate = !SPRITE_SERVICE_UNAVAILABLE && Boolean(prompt.trim()) && !(requiresReference && !referenceImage);

  // ── LEFT SIDEBAR CONTENT ────────────────────────────────────────────────
  const controlsPanel = (
    <div className="h-full flex flex-col bg-[#06030e] overflow-y-auto">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-white/5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: 'linear-gradient(135deg,#ff007f,#8a2be2)' }}>
          <Film className="w-4 h-4 text-white" />
        </div>
        <div>
          <h2 className="text-sm font-black text-white italic tracking-tighter leading-none">Smart Sprite Router</h2>
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mt-0.5">2D Animation · Multi API</p>
        </div>
      </div>

      {SPRITE_SERVICE_UNAVAILABLE && (
        <div className="mx-4 mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3">
          <div className="flex items-start gap-2 text-left">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-400" />
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.3em] text-red-300">2D Status</p>
              <p className="mt-1 text-sm font-bold text-red-200">{SPRITE_SERVICE_UNAVAILABLE_MESSAGE}</p>
            </div>
          </div>
        </div>
      )}

      {/* Prompt */}
      <div className="px-4 py-4 border-b border-white/5">
        <div className="flex items-center justify-between mb-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Animation Scene</label>
          <div className="flex items-center gap-2">
            <Motion.button whileTap={{ scale: 0.95 }} onClick={handleEnhance}
              type="button"
              disabled={SPRITE_SERVICE_UNAVAILABLE || !prompt.trim() || isEnhancing || isGenerating}
              title="AI Prompt Enhancer"
              className="min-h-[44px] px-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-[#8a2be2] hover:bg-white/[0.04] transition-colors flex items-center gap-1 disabled:opacity-40">
              {isEnhancing
                ? <span className="animate-spin inline-block w-3 h-3 border border-[#8a2be2] border-t-transparent rounded-full" />
                : <Wand2 className="w-3 h-3" />}
              {isEnhancing ? 'Enhancing…' : 'Enhance'}
            </Motion.button>
            <Motion.button type="button" whileTap={{ scale: 0.97 }} onClick={() => setSuggestionsOpen((v) => !v)}
              className="min-h-[44px] px-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-[#ff007f] hover:bg-white/[0.04] transition-colors flex items-center gap-1">
              Ideas {suggestionsOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </Motion.button>
          </div>
        </div>

        <AnimatePresence>
          {suggestionsOpen && (
            <Motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="mb-2 rounded-xl border border-white/10 bg-[#0a0612] overflow-hidden">
              {SUGGESTIONS.map((s) => (
                <Motion.button key={s} type="button" whileTap={{ scale: 0.98 }} onClick={() => handleSuggestion(s)}
                  className="w-full min-h-[44px] text-left px-3 py-2 text-xs font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                  {s}
                </Motion.button>
              ))}
            </Motion.div>
          )}
        </AnimatePresence>

        <textarea ref={textareaRef} value={prompt}
          onChange={(e) => setPrompt(e.target.value.slice(0, PROMPT_MAX))}
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleGenerate(); }}
          placeholder="e.g. a warrior swinging a sword…"
          rows={4} disabled={isGenerating}
          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm font-bold text-white placeholder-gray-600 resize-none focus:outline-none focus:border-[#ff007f]/50 transition-colors disabled:opacity-50" />

        <div className="flex items-center justify-between mt-1">
          <span className={`text-[10px] font-black ${prompt.length >= PROMPT_MAX ? 'text-red-400' : 'text-gray-700'}`}>
            {prompt.length}/{PROMPT_MAX}
          </span>
          <span className="text-[10px] text-gray-700 font-bold">Ctrl+Enter to generate</span>
        </div>
      </div>

      {/* Router Controls */}
      <div className="px-3 min-[360px]:px-4 py-4 border-b border-white/5 space-y-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Provider Routing</label>
            <span className={`text-[9px] font-black uppercase tracking-widest ${capabilityStatus === 'live' ? 'text-emerald-400' : 'text-gray-700'}`}>
              {capabilityStatus}
            </span>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 mt-2">
            {PROVIDER_OPTIONS.map((provider) => {
              const ProviderIcon = provider.icon;
              const active = preferredProvider === provider.id;
              return (
                <Motion.button
                  key={provider.id}
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  onClick={() => setPreferredProvider(provider.id)}
                  disabled={isGenerating}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-all ${active
                    ? 'border-[#ff007f]/50 bg-[#ff007f]/15 text-white shadow-[0_0_18px_rgba(255,0,127,0.18)]'
                    : 'border-white/10 bg-white/[0.03] text-gray-500 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <ProviderIcon className="w-4 h-4 flex-shrink-0" style={{ color: active ? provider.accent : undefined }} />
                    <span className="min-w-0">
                      <span className="block text-[10px] font-black uppercase tracking-widest truncate">{provider.label}</span>
                      <span className="block text-[9px] font-black uppercase tracking-widest text-gray-600 truncate">{provider.tag}</span>
                    </span>
                  </span>
                </Motion.button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">2D Capability</label>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2 mt-2">
            {SPRITE_OPERATIONS.map((operation) => {
              const Icon = operation.icon;
              const selected = outputMode === operation.output;
              const disabled = isGenerating || !supportsOperation(preferredProvider, operation);
              return (
                <Motion.button
                  key={operation.output}
                  whileTap={{ scale: disabled ? 1 : 0.97 }}
                  type="button"
                  onClick={() => !disabled && setOutputMode(operation.output)}
                  disabled={disabled}
                  title={disabled ? `${operation.label} is ${operation.providers.join('/')} only` : operation.label}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-left transition-all ${selected
                    ? 'border-[#00e5ff]/50 bg-[#00e5ff]/10 text-white shadow-[0_0_18px_rgba(0,229,255,0.14)]'
                    : disabled
                      ? 'border-white/5 bg-white/[0.015] text-gray-700 cursor-not-allowed'
                      : 'border-white/10 bg-white/[0.03] text-gray-500 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="min-w-0">
                      <span className="block text-[10px] font-black uppercase tracking-widest truncate">{operation.label}</span>
                      <span className="block text-[9px] font-black uppercase tracking-widest text-gray-600 truncate">
                        {operation.providers.join(' / ')}
                      </span>
                    </span>
                  </span>
                </Motion.button>
              );
            })}
          </div>
          <div aria-live="polite" className="mt-2 flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.02] px-3 py-2 text-[10px] font-black uppercase tracking-widest text-gray-600">
            <CircleDot className="w-3 h-3" style={{ color: selectedProviderInfo.accent }} />
            {activeOperation.label} {'->'} {selectedProviderInfo.label}
          </div>
          {requiresReference && !referenceImage && (
            <div role="alert" className="mt-2 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-amber-300">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
              Reference image required for {activeOperation.label}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3">
          <label className="flex flex-col gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Style Hint</span>
            <select
              value={styleHint}
              onChange={(e) => setStyleHint(e.target.value)}
              disabled={isGenerating}
              className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50"
            >
              {STYLE_HINTS.map((style) => (
                <option key={style.id || 'auto'} value={style.id} className="bg-[#111111]">
                  {style.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Action</span>
              <input
                value={actionHint}
                onChange={(e) => setActionHint(e.target.value.slice(0, 40))}
                disabled={isGenerating}
                placeholder="idle"
                className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white placeholder-gray-700 focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50"
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Frames</span>
              <input
                type="number"
                min={4}
                max={16}
                step={2}
                value={frameCount}
                onChange={(e) => setFrameCount(Math.min(16, Math.max(4, Number(e.target.value) || 4)))}
                disabled={isGenerating}
                className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">View</span>
              <select value={cameraView} onChange={(e) => setCameraView(e.target.value)} disabled={isGenerating}
                className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50">
                {CAMERA_VIEWS.map((view) => <option key={view} value={view} className="bg-[#111111]">{view}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">Direction</span>
              <select value={direction} onChange={(e) => setDirection(e.target.value)} disabled={isGenerating}
                className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50">
                {DIRECTIONS.map((item) => <option key={item} value={item} className="bg-[#111111]">{item}</option>)}
              </select>
            </label>
          </div>

          {activeProvider === 'pixellab' && (
            <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3 space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#00e5ff]">
                <Grid3X3 className="w-3.5 h-3.5" /> PixelLab controls
              </div>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                <select value={directionSet} onChange={(e) => setDirectionSet(e.target.value)} disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#00e5ff]/50 disabled:opacity-50">
                  <option value="none" className="bg-[#111111]">single view</option>
                  <option value="4-way" className="bg-[#111111]">4-way rotation</option>
                  <option value="8-way" className="bg-[#111111]">8-way rotation</option>
                </select>
                <select value={toDirection} onChange={(e) => setToDirection(e.target.value)} disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#00e5ff]/50 disabled:opacity-50">
                  {DIRECTIONS.map((item) => <option key={item} value={item} className="bg-[#111111]">to {item}</option>)}
                </select>
                <select value={fromDirection} onChange={(e) => setFromDirection(e.target.value)} disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#00e5ff]/50 disabled:opacity-50">
                  {DIRECTIONS.map((item) => <option key={item} value={item} className="bg-[#111111]">from {item}</option>)}
                </select>
                <select value={outlineMode} onChange={(e) => setOutlineMode(e.target.value)} disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#00e5ff]/50 disabled:opacity-50">
                  <option value="single color black outline" className="bg-[#111111]">black outline</option>
                  <option value="selective outline" className="bg-[#111111]">selective outline</option>
                  <option value="lineless" className="bg-[#111111]">lineless</option>
                </select>
              </div>
            </div>
          )}

          {activeProvider === 'godmode' && (
            <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3 space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#8a2be2]">
                <Bone className="w-3.5 h-3.5" /> God Mode controls
              </div>
              <input value={animationPreset} onChange={(e) => setAnimationPreset(e.target.value.slice(0, 80))}
                disabled={isGenerating} placeholder="animation preset or library id"
                className="min-h-[44px] w-full rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white placeholder-gray-700 focus:outline-none focus:border-[#8a2be2]/50 disabled:opacity-50" />
              <input value={retargetAnimationId} onChange={(e) => setRetargetAnimationId(e.target.value.slice(0, 120))}
                disabled={isGenerating} placeholder="retarget animation id"
                className="min-h-[44px] w-full rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white placeholder-gray-700 focus:outline-none focus:border-[#8a2be2]/50 disabled:opacity-50" />
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                {EXPORT_FORMATS.map((format) => (
                  <Motion.button key={format} type="button" whileTap={{ scale: 0.97 }} onClick={() => toggleExportFormat(format)}
                    className={`min-h-[44px] rounded-xl border px-3 text-[10px] font-black uppercase tracking-widest transition-all ${exportFormats.includes(format)
                      ? 'border-[#8a2be2]/50 bg-[#8a2be2]/15 text-white'
                      : 'border-white/10 bg-white/[0.03] text-gray-600 hover:text-white'
                    }`}>
                    {format}
                  </Motion.button>
                ))}
              </div>
            </div>
          )}

          {activeProvider === 'segmind' && (
            <div className="rounded-xl border border-white/10 bg-white/[0.025] p-3 space-y-3">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-[#ff007f]">
                <Cpu className="w-3.5 h-3.5" /> Segmind controls
              </div>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2">
                <select value={segmindModel} onChange={(e) => setSegmindModel(e.target.value)} disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50">
                  {SEGMIND_MODELS.map((model) => <option key={model} value={model} className="bg-[#111111]">{model}</option>)}
                </select>
                <input type="number" min={1} max={8} value={batchCount}
                  onChange={(e) => setBatchCount(Math.min(8, Math.max(1, Number(e.target.value) || 1)))}
                  disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50" />
                <input type="number" min={1} max={50} value={steps}
                  onChange={(e) => setSteps(Math.min(50, Math.max(1, Number(e.target.value) || 4)))}
                  disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50" />
                <select value={detailLevel} onChange={(e) => setDetailLevel(e.target.value)} disabled={isGenerating}
                  className="min-h-[44px] rounded-xl bg-white/[0.04] border border-white/10 px-3 text-xs font-bold text-white focus:outline-none focus:border-[#ff007f]/50 disabled:opacity-50">
                  <option value="low detail" className="bg-[#111111]">low detail</option>
                  <option value="medium detail" className="bg-[#111111]">medium detail</option>
                  <option value="highly detailed" className="bg-[#111111]">high detail</option>
                </select>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reference Image */}
      <div className="px-4 py-4 border-b border-white/5">
        <div className="flex items-center justify-between mb-2">
          <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Reference Character</label>
        </div>
        {referenceImage ? (
          <div className="relative w-full h-32 rounded-xl overflow-hidden border border-white/10 group bg-white/[0.02]">
             <img src={referenceImage} alt="Reference" className="w-full h-full object-contain" />
             <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                <Motion.button type="button" aria-label="Remove reference image" title="Remove reference image" whileTap={{ scale: 0.97 }} onClick={() => setReferenceImage(null)} className="min-h-[44px] min-w-[44px] rounded-xl bg-red-500/80 text-white hover:bg-red-500 transition-colors shadow-lg flex items-center justify-center">
                  <Trash2 className="w-4 h-4" />
                </Motion.button>
             </div>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center w-full min-h-[96px] rounded-xl border-2 border-dashed border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-[#ff007f]/30 transition-all cursor-pointer group">
             <ImageIcon className="w-5 h-5 text-gray-600 group-hover:text-[#ff007f] transition-colors mb-2" />
             <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 group-hover:text-gray-300">Upload Character</span>
             <input type="file" accept="image/png, image/jpeg, image/webp" className="hidden" onChange={handleImageUpload} disabled={isGenerating} />
          </label>
        )}
      </div>

      {/* Generate / Cancel */}
      <div className="px-4 py-4">
        {isGenerating ? (
          <div className="space-y-3">
            <Motion.button whileTap={{ scale: 0.97 }} onClick={handleCancel}
              className="w-full min-h-[44px] rounded-xl text-xs font-black uppercase tracking-widest text-red-400 border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 transition-all flex items-center justify-center gap-2">
              <X className="w-4 h-4" /> Cancel
            </Motion.button>
            <div className="h-1 rounded-full bg-white/5 overflow-hidden" role="progressbar" aria-label="Sprite generation progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <Motion.div className="h-full rounded-full"
                style={{ background: 'linear-gradient(90deg,#ff007f,#8a2be2)' }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }} />
            </div>
            <p className="text-center text-[10px] font-black uppercase tracking-widest text-gray-600">
              {elapsed}s elapsed — {progress}% · up to ~3 min
            </p>
          </div>
        ) : (
          <Motion.button whileTap={{ scale: 0.97 }} onClick={handleGenerate} disabled={!canGenerate}
            className="w-full min-h-[48px] rounded-xl text-xs font-black uppercase tracking-widest text-white flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: canGenerate ? 'linear-gradient(135deg,#ff007f,#8a2be2)' : 'rgba(255,255,255,0.05)',
              boxShadow: canGenerate ? '0 0 24px rgba(255,0,127,0.25)' : 'none',
            }}>
            <Sparkles className="w-4 h-4" />
            {SPRITE_SERVICE_UNAVAILABLE ? 'Service Unavailable' : 'Generate Sprite Sheet'}
          </Motion.button>
        )}
      </div>
      
      {/* Multi-image selector (when >1 image returned) */}
      {images.length > 1 && (
        <div className="px-4 py-3 border-t border-white/5 mt-auto">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-600 mb-2">Frames ({images.length})</p>
          <div className="flex flex-wrap gap-1.5">
            {images.map((url, i) => (
              <Motion.button key={i} type="button" aria-label={`Show frame ${i + 1}`} title={`Frame ${i + 1}`} whileTap={{ scale: 0.97 }} onClick={() => setActiveIdx(i)}
                className={`min-h-[48px] min-w-[48px] w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${i === activeIdx ? 'border-[#ff007f]' : 'border-white/5 hover:border-white/20'}`}>
                <img src={url} alt={`Frame ${i + 1}`} className="w-full h-full object-cover" />
              </Motion.button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ── RIGHT SIDEBAR (HISTORY) ─────────────────────────────────────────────
  const historyPanel = (
    <div className="h-full flex flex-col bg-[#06030e] overflow-y-auto border-l border-white/5 relative">
      <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-500" />
          <h2 className="text-sm font-black text-white italic tracking-tighter leading-none">History</h2>
          <span className="text-[10px] font-black bg-white/10 px-2 py-0.5 rounded-full text-gray-400">{history.length}</span>
        </div>
        {history.length > 0 && (
          <Motion.button type="button" whileTap={{ scale: 0.97 }} onClick={handleClearHistory}
            className="min-h-[44px] px-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-gray-700 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            Clear all
          </Motion.button>
        )}
      </div>

      {history.length > 1 && (
        <div className="px-4 py-3 border-b border-white/5 relative">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-600" />
          <input value={historySearch} onChange={e => setHistorySearch(e.target.value)}
            placeholder="Search history…"
            className="w-full min-h-[44px] bg-white/[0.03] border border-white/8 rounded-lg pl-7 pr-12 py-2 text-xs font-bold text-white placeholder-gray-700 focus:outline-none focus:border-[#ff007f]/50 transition-colors" />
          {historySearch && (
            <Motion.button type="button" aria-label="Clear history search" title="Clear search" whileTap={{ scale: 0.97 }} onClick={() => setHistorySearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] rounded-lg flex items-center justify-center">
              <X className="w-3 h-3 text-gray-600 hover:text-white" />
            </Motion.button>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {filteredHistory.length === 0 && (
          <p className="text-center text-xs font-bold text-gray-700 py-6">
            {historySearch ? 'No results found' : 'No generations yet'}
          </p>
        )}
        {filteredHistory.map((item) => (
          <Motion.div key={item.id} whileHover={{ x: 2 }} onClick={() => handleHistorySelect(item)}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleHistorySelect(item);
              }
            }}
            className="w-full min-h-[76px] flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.05] transition-all text-left group cursor-pointer focus:outline-none focus:border-[#ff007f]/40">
            <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-white/5 border border-white/5">
              {item.images?.[0] ? (
                <img src={item.images[0]} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ImageIcon className="w-5 h-5 text-gray-700" />
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0 flex flex-col justify-center h-14">
              <p className="text-xs font-bold text-gray-300 leading-tight line-clamp-2 group-hover:text-white transition-colors">{item.prompt}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <p className="text-[9px] font-black uppercase tracking-widest text-gray-600">{fmtDate(item.ts)}</p>
                {item.elapsedSeconds && (
                  <p className="text-[9px] font-black uppercase tracking-widest text-[#ff007f]/70">{item.elapsedSeconds.toFixed(0)}s</p>
                )}
                {item.provider && (
                  <p className="text-[9px] font-black uppercase tracking-widest text-[#00e5ff]/70">{item.provider}</p>
                )}
              </div>
            </div>
            <Motion.button type="button" aria-label="Delete history item" title="Delete history item" whileTap={{ scale: 0.97 }} onClick={(e) => handleHistoryDelete(item.id, e)}
              className="min-h-[44px] min-w-[44px] opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity rounded-lg hover:bg-red-500/20 text-gray-600 hover:text-red-400 flex-shrink-0 self-center flex items-center justify-center">
              <Trash2 className="w-3.5 h-3.5" />
            </Motion.button>
          </Motion.div>
        ))}
      </div>
    </div>
  );

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <StudioLayout
      leftOpen={isGlobalOpen}
      setLeftOpen={toggleGlobalSidebar}
      leftSecondaryOpen={leftSecondaryOpen}
      setLeftSecondaryOpen={setLeftSecondaryOpen}
      rightOpen={historyOpen}
      setRightOpen={setHistoryOpen}
      leftWidth={320}
      leftSecondaryWidth={320}
      rightWidth={340}
      leftSidebar={globalSidebar}
      leftSecondarySidebar={controlsPanel}
      rightSidebar={historyPanel}
      accentColor="#ff007f"
    >
      <div className="flex-1 flex flex-col min-w-0 relative h-full">

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-2 px-2 min-[360px]:px-4 py-2 min-[360px]:py-3 border-b border-white/5 bg-[#06030e]/80 backdrop-blur-sm z-20">
          {/* Mobile global toggle button fallback - usually handled by StudioLayout, but good to have if needed */}
          <span aria-live="polite" className="text-[10px] font-black uppercase tracking-widest text-gray-600 flex-1 ml-2">
            {isGenerating
              ? (jobStatus || 'Generating…')
              : SPRITE_SERVICE_UNAVAILABLE
                ? SPRITE_SERVICE_UNAVAILABLE_MESSAGE
                : currentImage
                  ? 'Sprite Output'
                  : 'Ready to route'}
          </span>
          {routeInfo?.provider && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#ff007f]/25 bg-[#ff007f]/10 text-[10px] font-black uppercase tracking-widest text-[#ff7fbd]">
              {routeInfo.provider}
              <span className="text-gray-600">{routeInfo.strategy || 'router'}</span>
            </div>
          )}
          {assetInfo && (
            <div className="hidden lg:flex items-center gap-1.5">
              {assetInfo.atlas && <span className="px-2 py-1 rounded-lg border border-white/10 bg-white/[0.03] text-[9px] font-black uppercase tracking-widest text-gray-500">Atlas</span>}
              {assetInfo.spine && <span className="px-2 py-1 rounded-lg border border-[#8a2be2]/30 bg-[#8a2be2]/10 text-[9px] font-black uppercase tracking-widest text-[#c4a1ff]">Spine</span>}
              {assetInfo.metadata?.mode && <span className="px-2 py-1 rounded-lg border border-[#00e5ff]/25 bg-[#00e5ff]/10 text-[9px] font-black uppercase tracking-widest text-[#7df3ff]">{assetInfo.metadata.mode}</span>}
            </div>
          )}
          
          <div className="flex items-center gap-1.5">
            {currentImage && !isGenerating && (
              <>
                <Motion.button type="button" aria-label="Zoom out" whileTap={{ scale: 0.97 }} onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}
                  className="min-h-[44px] min-w-[44px] max-[360px]:hidden rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center" title="Zoom out">
                  <ZoomOut className="w-4 h-4" />
                </Motion.button>
                <span className="text-[10px] font-black text-gray-500 w-10 text-center max-[360px]:hidden">{Math.round(zoom * 100)}%</span>
                <Motion.button type="button" aria-label="Zoom in" whileTap={{ scale: 0.97 }} onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                  className="min-h-[44px] min-w-[44px] max-[360px]:hidden rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center" title="Zoom in">
                  <ZoomIn className="w-4 h-4" />
                </Motion.button>
                <Motion.button type="button" aria-label="Reset zoom" whileTap={{ scale: 0.97 }} onClick={() => setZoom(1)}
                  className="min-h-[44px] min-w-[44px] max-[360px]:hidden rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center" title="Reset zoom">
                  <RotateCcw className="w-4 h-4" />
                </Motion.button>
                <div className="w-px h-4 bg-white/10 mx-1" />
                <Motion.button type="button" aria-label={fullscreen ? 'Exit fullscreen' : 'Open fullscreen'} title={fullscreen ? 'Exit fullscreen' : 'Open fullscreen'} whileTap={{ scale: 0.97 }} onClick={() => setFullscreen((v) => !v)}
                  className="min-h-[44px] min-w-[44px] rounded-lg text-gray-500 hover:text-white hover:bg-white/5 transition-all flex items-center justify-center">
                  {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </Motion.button>
                <Motion.button type="button" aria-label="Download sprite output" whileTap={{ scale: 0.95 }} onClick={handleDownload}
                  className="min-h-[44px] flex items-center gap-1.5 px-3 ml-1 rounded-xl text-[10px] font-black uppercase tracking-widest text-white border border-[#ff007f]/30 bg-[#ff007f]/10 hover:bg-[#ff007f]/20 transition-all">
                  <Download className="w-3 h-3" /> <span className="max-[360px]:hidden">Download</span>
                </Motion.button>
              </>
            )}

            <div className="w-px h-4 bg-white/10 mx-1" />
            <Motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              aria-label={historyOpen ? 'Close history panel' : 'Open history panel'}
              onClick={() => setHistoryOpen(v => !v)}
              className={`min-h-[44px] rounded-lg transition-all flex items-center gap-1.5 px-3 border ${historyOpen ? 'bg-white/10 text-white border-white/20' : 'text-gray-500 hover:text-white hover:bg-white/5 border-transparent'}`}
            >
              {historyOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
              <span className="text-[10px] font-black uppercase tracking-widest hidden min-[360px]:inline">History</span>
            </Motion.button>
          </div>
        </div>

        {/* Canvas Area */}
        <div className="flex-1 overflow-hidden relative flex items-center justify-center bg-[#03000a]"
          style={{ background: 'radial-gradient(ellipse at center, rgba(138,43,226,0.04) 0%, transparent 70%)' }}>

          {/* Grid Pattern */}
          <div className="absolute inset-0 opacity-[0.025] pointer-events-none"
            style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg,rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

          <AnimatePresence mode="wait">
            {isGenerating ? (
              <Motion.div key="loading"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-6 relative z-10 pointer-events-none px-4 text-center">
                <div className="relative w-24 h-24">
                  <Motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-0 rounded-full border-2 border-transparent"
                    style={{ borderTopColor: '#ff007f', borderRightColor: '#8a2be2' }} />
                  <Motion.div animate={{ rotate: -360 }} transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                    className="absolute inset-3 rounded-full border-2 border-transparent"
                    style={{ borderTopColor: '#00e5ff', borderLeftColor: '#8a2be2' }} />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Film className="w-7 h-7 text-[#ff007f]" />
                  </div>
                </div>
                <div className="text-center">
                  <p aria-live="polite" className="text-sm font-black text-white italic tracking-tighter">Generating Sprite Sheet</p>
                  <p className="text-xs font-bold text-gray-500 mt-1">
                    {jobStatus ? `Job ${jobStatus}` : 'AI is animating your character…'}
                  </p>
                  <p className="text-[10px] font-black uppercase tracking-widest text-[#ff007f] mt-2">{elapsed}s elapsed</p>
                </div>
                <div className="flex gap-1.5">
                  {[0, 1, 2].map((i) => (
                    <Motion.div key={i}
                      animate={{ opacity: [0.2, 1, 0.2], scale: [0.8, 1.2, 0.8] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                      className="w-1.5 h-1.5 rounded-full bg-[#ff007f]" />
                  ))}
                </div>
              </Motion.div>
            ) : currentImage ? (
              <Motion.div key={`img-${activeIdx}`}
                initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="relative z-10 w-full h-full flex items-center justify-center overflow-auto p-3 min-[360px]:p-5 md:p-8"
              >
                <div 
                  className="rounded-2xl overflow-hidden shadow-[0_0_60px_rgba(255,0,127,0.12)] transition-transform ease-out duration-200"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                >
                  <img src={currentImage} alt="Generated sprite sheet"
                    className="max-w-none block"
                    style={{ imageRendering: zoom > 1.5 ? 'pixelated' : 'auto', border: '1px solid rgba(255,255,255,0.1)' }}
                    draggable={false} />
                </div>
              </Motion.div>
            ) : (
              <Motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="fixed left-1/2 top-1/2 flex w-[min(280px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 min-[360px]:gap-5 z-10 text-center pointer-events-none px-4">
                <div className="w-16 h-16 min-[360px]:w-20 min-[360px]:h-20 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-center shadow-2xl">
                  <Film className="w-8 h-8 text-gray-600" />
                </div>
                <div>
                  <p className="text-base min-[360px]:text-lg font-black text-white italic tracking-tighter leading-tight break-words">2D Smart Sprite Router</p>
                  <p className="text-xs min-[360px]:text-sm font-bold text-gray-500 mt-2 max-w-[26ch] min-[360px]:max-w-sm leading-relaxed mx-auto">
                    Describe a character, choose a style hint, and route the job to the best sprite provider.
                  </p>
                </div>
                {SPRITE_SERVICE_UNAVAILABLE && (
                  <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400 max-w-sm text-left">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    {SPRITE_SERVICE_UNAVAILABLE_MESSAGE}
                  </div>
                )}
                {errorMsg && (
                  <div role="alert" className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400 max-w-sm text-left mt-4">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                    {errorMsg}
                  </div>
                )}
              </Motion.div>
            )}
          </AnimatePresence>

          {/* Floating error over canvas */}
          {!isGenerating && currentImage && errorMsg && (
            <div role="alert" className="absolute bottom-6 left-1/2 -translate-x-1/2 max-w-[calc(100vw-32px)] flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-bold text-red-400 z-20 shadow-xl backdrop-blur-md">
              <AlertCircle className="w-3.5 h-3.5" />{errorMsg}
            </div>
          )}
        </div>

        {/* Fullscreen modal */}
        <AnimatePresence>
          {fullscreen && currentImage && (
            <Motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-xl flex items-center justify-center"
              onClick={() => setFullscreen(false)}>
              <img src={currentImage} alt="Sprite sheet fullscreen"
                className="max-w-[95vw] max-h-[95vh] object-contain rounded-xl shadow-2xl"
                style={{ imageRendering: 'pixelated' }}
                onClick={(e) => e.stopPropagation()} />
              <Motion.button type="button" aria-label="Close fullscreen preview" title="Close fullscreen preview" whileTap={{ scale: 0.97 }} onClick={() => setFullscreen(false)}
                className="absolute top-4 right-4 min-h-[44px] min-w-[44px] rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center">
                <Minimize2 className="w-6 h-6" />
              </Motion.button>
            </Motion.div>
          )}
        </AnimatePresence>

      </div>
    </StudioLayout>
  );
}
