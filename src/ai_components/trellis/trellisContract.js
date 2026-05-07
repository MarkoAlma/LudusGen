export const TRELLIS_PROMPT_MAX_LENGTH = 77;
export const TRELLIS_SEED_MAX = 2147483647;
export const TRELLIS_CFG_SCALE_MIN = 1;
export const TRELLIS_CFG_SCALE_MAX = 10;
export const TRELLIS_SAMPLING_STEPS_MIN = 10;
export const TRELLIS_SAMPLING_STEPS_MAX = 50;
export const TRELLIS_STYLE_PREFIXES = {
  nostyle: "",
  realistic: "realistic, ",
  semi_realistic: "semi-realistic, ",
  stylized: "stylized, ",
  cartoon: "cartoon, ",
  voxel: "voxel, ",
  hard_surface: "hard-surface, ",
  clay: "clay sculpt, ",
};

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function clampInteger(value, min, max, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

function clampTrellisSeed(value, fallback = 0) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(TRELLIS_SEED_MAX, Math.max(0, Math.floor(parsed)));
}

export function createTrellisRandomSeed(random = Math.random) {
  const raw = Number(random());
  const normalized = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 0;
  return clampTrellisSeed(Math.floor((TRELLIS_SEED_MAX + 1) * normalized));
}

export function resolveTrellisSeed(params = {}, random = Math.random) {
  if (params.randomSeed === false) {
    return clampTrellisSeed(params.seed, 0);
  }
  return createTrellisRandomSeed(random);
}

export function normalizeTrellisPrompt(rawPrompt) {
  return String(rawPrompt || "").replace(/\s+/g, " ").trim();
}

export function buildTrellisPrompt(rawPrompt, styleId) {
  const prompt = normalizeTrellisPrompt(rawPrompt);
  const prefix = TRELLIS_STYLE_PREFIXES[styleId] || "";
  return normalizeTrellisPrompt(`${prefix}${prompt}`);
}

export function getTrellisPromptLength(rawPrompt, styleId) {
  return buildTrellisPrompt(rawPrompt, styleId).length;
}

export function getTrellisPromptValidationMessage(rawPrompt, styleId) {
  const finalPrompt = buildTrellisPrompt(rawPrompt, styleId);
  if (!finalPrompt) return "";
  if (finalPrompt.length <= TRELLIS_PROMPT_MAX_LENGTH) return "";
  return `A Trellis prompt legfeljebb ${TRELLIS_PROMPT_MAX_LENGTH} karakter lehet a stilussal egyutt (${finalPrompt.length}/${TRELLIS_PROMPT_MAX_LENGTH})`;
}

export function clampTrellisParams(params = {}) {
  return {
    ...params,
    slat_cfg_scale: clampNumber(params.slat_cfg_scale, TRELLIS_CFG_SCALE_MIN, TRELLIS_CFG_SCALE_MAX, 3),
    ss_cfg_scale: clampNumber(params.ss_cfg_scale, TRELLIS_CFG_SCALE_MIN, TRELLIS_CFG_SCALE_MAX, 7.5),
    slat_sampling_steps: clampInteger(params.slat_sampling_steps, TRELLIS_SAMPLING_STEPS_MIN, TRELLIS_SAMPLING_STEPS_MAX, 25),
    ss_sampling_steps: clampInteger(params.ss_sampling_steps, TRELLIS_SAMPLING_STEPS_MIN, TRELLIS_SAMPLING_STEPS_MAX, 25),
  };
}
