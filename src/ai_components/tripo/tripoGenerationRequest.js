import {
  filterTripoReferenceImagesForPolicy,
  getTripoGenerateImageInputPolicy,
} from "./tripoImageGenerationConfig.js";

export const MAX_IMAGE_TO_MODEL_BATCH = 10;
export const TRIPO_SEED_MAX = 2_147_483_647;

export const TRIPO_MODEL_CAPABILITIES = Object.freeze({
  "P1-20260311": {
    ultraMesh: true, texture: true, pbr: true, tex4K: false,
    multiview: true, batch: true, tPose: false, inParts: false,
    negPrompt: true, smartLowPoly: false, quad: false,
    autoSize: true, exportUv: true, makeBetter: true,
    modelSeed: true, imageSeed: true, textureSeed: true,
  },
  "v3.1-20260211": {
    ultraMesh: true, texture: true, pbr: true, tex4K: true,
    multiview: true, batch: true, tPose: true, inParts: true,
    negPrompt: true, smartLowPoly: true, quad: true,
    autoSize: true, exportUv: true, makeBetter: true,
    modelSeed: true, imageSeed: true, textureSeed: true,
  },
  "v3.0-20250812": {
    ultraMesh: true, texture: true, pbr: true, tex4K: true,
    multiview: true, batch: true, tPose: true, inParts: true,
    negPrompt: true, smartLowPoly: true, quad: true,
    autoSize: true, exportUv: true, makeBetter: true,
    modelSeed: true, imageSeed: true, textureSeed: true,
  },
  "v2.5-20250123": {
    ultraMesh: false, texture: true, pbr: true, tex4K: true,
    multiview: true, batch: true, tPose: false, inParts: true,
    negPrompt: true, smartLowPoly: false, quad: true,
    autoSize: true, exportUv: true, makeBetter: true,
    modelSeed: true, imageSeed: true, textureSeed: true,
  },
  "Turbo-v1.0-20250506": {
    ultraMesh: false, texture: false, pbr: false, tex4K: false,
    multiview: false, batch: true, tPose: false, inParts: false,
    negPrompt: false, smartLowPoly: false, quad: false,
    autoSize: false, exportUv: true, makeBetter: true,
    modelSeed: true, imageSeed: false, textureSeed: false,
  },
  "v2.0-20240919": {
    ultraMesh: false, texture: true, pbr: true, tex4K: true,
    multiview: true, batch: true, tPose: false, inParts: true,
    negPrompt: true, smartLowPoly: false, quad: true,
    autoSize: true, exportUv: true, makeBetter: true,
    modelSeed: true, imageSeed: true, textureSeed: true,
  },
  "v1.4-20240625": {
    ultraMesh: false, texture: true, pbr: false, tex4K: false,
    multiview: false, batch: false, tPose: false, inParts: false,
    negPrompt: false, smartLowPoly: false, quad: false,
    autoSize: false, exportUv: true, makeBetter: true,
    modelSeed: false, imageSeed: false, textureSeed: false,
  },
});

export const DEFAULT_TRIPO_MODEL_CAPABILITIES = TRIPO_MODEL_CAPABILITIES["v2.5-20250123"];

export function getTripoModelCaps(modelVersion = "") {
  return TRIPO_MODEL_CAPABILITIES[String(modelVersion || "").trim()] ?? DEFAULT_TRIPO_MODEL_CAPABILITIES;
}

export function createTripoRandomSeed(random = Math.random) {
  const sample = Number(random());
  const boundedSample = Number.isFinite(sample)
    ? Math.min(Math.max(sample, 0), 0.9999999999999999)
    : 0;
  return Math.floor(boundedSample * (TRIPO_SEED_MAX + 1));
}

function normalizeExplicitSeed(value) {
  if (value == null) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.min(TRIPO_SEED_MAX, Math.floor(parsed)));
}

function resolveSeedValue(value, supported, random) {
  if (!supported) return undefined;
  return normalizeExplicitSeed(value) ?? createTripoRandomSeed(random);
}

export function buildTripoSeedParams({
  modelVersion = "",
  textureEnabled = false,
  modelSeed = null,
  imageSeed = null,
  textureSeed = null,
  random = Math.random,
} = {}) {
  const caps = getTripoModelCaps(modelVersion);
  const params = {};
  const resolvedModelSeed = resolveSeedValue(modelSeed, caps.modelSeed, random);
  const resolvedImageSeed = resolveSeedValue(imageSeed, caps.imageSeed, random);
  const resolvedTextureSeed = resolveSeedValue(textureSeed, textureEnabled && caps.textureSeed, random);

  if (resolvedModelSeed !== undefined) params.model_seed = resolvedModelSeed;
  if (resolvedImageSeed !== undefined) params.image_seed = resolvedImageSeed;
  if (resolvedTextureSeed !== undefined) params.texture_seed = resolvedTextureSeed;

  return params;
}

export function buildGenerateImageSubmission({
  prompt,
  modelVersion = "",
  referenceImages = [],
} = {}) {
  const cleanPrompt = String(prompt ?? "").trim();
  const inputPolicy = getTripoGenerateImageInputPolicy(modelVersion);
  if (inputPolicy.requiresPrompt && !cleanPrompt) {
    throw new Error("Describe the image before generating it.");
  }

  const effectiveImageRefs = filterTripoReferenceImagesForPolicy(referenceImages, inputPolicy);

  if (inputPolicy.requiresImage && effectiveImageRefs.length === 0) {
    throw new Error("Upload a reference image before generating it.");
  }

  const body = {
    type: "generate_image",
  };

  const cleanModelVersion = String(modelVersion ?? "").trim();

  if (inputPolicy.prompt && cleanPrompt) body.prompt = cleanPrompt;
  if (cleanModelVersion) body.model_version = cleanModelVersion;

  if (effectiveImageRefs.length === 1) {
    body.file = effectiveImageRefs[0];
  } else if (effectiveImageRefs.length > 1) {
    body.files = effectiveImageRefs;
  }

  return {
    requestPath: "/api/tripo/task",
    body,
    taskCount: 1,
  };
}

export function buildImageToModelSubmission(baseBody, inputImages, { maxBatch = MAX_IMAGE_TO_MODEL_BATCH } = {}) {
  const imageRefs = Array.isArray(inputImages) ? inputImages.filter(Boolean) : [];

  if (imageRefs.length === 0) {
    throw new Error("Upload at least one image before generating a model.");
  }

  if (imageRefs.length > maxBatch) {
    throw new Error(`Maximum ${maxBatch} images can be generated in one batch.`);
  }

  const body = { ...baseBody };
  delete body.file;
  delete body.images;
  delete body.batch_images;

  if (imageRefs.length === 1) {
    body.file = imageRefs[0];
  } else {
    body.batch_images = imageRefs;
  }

  return {
    requestPath: "/api/tripo/task",
    body,
    taskCount: imageRefs.length,
  };
}
