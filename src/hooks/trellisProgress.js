export const TRELLIS_PROGRESS_START = 4;
export const TRELLIS_FORCED_PROGRESS_LIMIT = 88;

const TRELLIS_PROGRESS_PHASES = [
  { elapsedMs: 0, progress: TRELLIS_PROGRESS_START },
  { elapsedMs: 15_000, progress: 18 },
  { elapsedMs: 45_000, progress: 34 },
  { elapsedMs: 120_000, progress: 54 },
  { elapsedMs: 300_000, progress: 72 },
  { elapsedMs: 900_000, progress: 84 },
  { elapsedMs: 1_800_000, progress: TRELLIS_FORCED_PROGRESS_LIMIT },
];

export function clampTrellisProgress(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function easeOutCubic(value) {
  const t = Math.max(0, Math.min(1, value));
  return 1 - Math.pow(1 - t, 3);
}

function getPhaseTargetProgress(elapsedMs) {
  const elapsed = Math.max(0, Number(elapsedMs) || 0);

  for (let i = 1; i < TRELLIS_PROGRESS_PHASES.length; i += 1) {
    const previous = TRELLIS_PROGRESS_PHASES[i - 1];
    const next = TRELLIS_PROGRESS_PHASES[i];
    if (elapsed > next.elapsedMs) continue;

    const span = next.elapsedMs - previous.elapsedMs || 1;
    const ratio = (elapsed - previous.elapsedMs) / span;
    return previous.progress + ((next.progress - previous.progress) * easeOutCubic(ratio));
  }

  return TRELLIS_FORCED_PROGRESS_LIMIT;
}

export function getTrellisForcedProgress(elapsedMs, previousProgress = TRELLIS_PROGRESS_START) {
  const target = clampTrellisProgress(getPhaseTargetProgress(elapsedMs));
  return Math.min(
    TRELLIS_FORCED_PROGRESS_LIMIT,
    Math.max(previousProgress, target),
  );
}

export function startTrellisProgressTimer(onProgress) {
  const startedAt = Date.now();
  let progress = TRELLIS_PROGRESS_START;
  onProgress(progress);

  const timerId = globalThis.setInterval(() => {
    progress = getTrellisForcedProgress(Date.now() - startedAt, progress);
    onProgress(progress);
  }, 900);

  return () => globalThis.clearInterval(timerId);
}
