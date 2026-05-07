import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const panelSource = readFileSync(resolve(__dirname, "../sprite/SpriteSheetPanel.jsx"), "utf8");
const imagePanelSource = readFileSync(resolve(__dirname, "../ImagePanel.jsx"), "utf8");
const clientSource = readFileSync(resolve(__dirname, "../../api/client.js"), "utf8");
const modelsSource = readFileSync(resolve(__dirname, "../models.js"), "utf8");

assert(
  clientSource.includes("SPRITE_GENERATE: '/api/sprite/generate'"),
  "API client should expose the multi-provider sprite generation endpoint",
);

assert(
  clientSource.includes("SPRITE_JOB_CREATE: '/api/sprite/jobs'") &&
    clientSource.includes("SPRITE_JOB_STATUS: (jobId)"),
  "API client should expose async sprite job endpoints",
);

assert(
  clientSource.includes("SPRITE_CAPABILITIES: '/api/sprite/capabilities'"),
  "API client should expose sprite capability discovery",
);

assert(
  panelSource.includes("ENDPOINTS.SPRITE_JOB_CREATE") &&
    panelSource.includes("ENDPOINTS.SPRITE_JOB_STATUS"),
  "Sprite panel should create and poll async sprite jobs",
);

assert(
  panelSource.includes("SPRITE_OPERATIONS") &&
    panelSource.includes("supportsOperation") &&
    panelSource.includes("requiresReference"),
  "Sprite panel should render provider-aware operation controls",
);

assert(
  panelSource.includes("frameCount") &&
    panelSource.includes("exportFormats") &&
    panelSource.includes("retargetAnimationId") &&
    panelSource.includes("batchCount") &&
    panelSource.includes("skeletonKeypoints"),
  "Sprite panel payload should cover animation, rigging, retarget, batch, and skeleton options",
);

assert(
  panelSource.includes("min-h-[44px]") &&
    panelSource.includes("max-[360px]") &&
    panelSource.includes("grid-cols-1 min-[360px]:grid-cols-2"),
  "Sprite panel should include 320px mobile and touch-target responsive classes",
);

assert.equal(
  panelSource.includes("ENDPOINTS.SPRITE_SHEET"),
  false,
  "Sprite panel should not call the legacy Segmind-only endpoint directly",
);

assert(
  panelSource.includes("preferredProvider") &&
    panelSource.includes("styleHint") &&
    panelSource.includes("routeInfo"),
  "Sprite panel should track provider override, style hint, and route info",
);

assert(
  panelSource.includes("const routedProvider") &&
    panelSource.includes("supportsOperation(routeInfo.provider, activeOperation)"),
  "Sprite panel should only reuse a previous route provider when it supports the active operation",
);

assert(
  panelSource.includes('role="progressbar"') &&
    panelSource.includes('aria-label="Download sprite output"') &&
    panelSource.includes('aria-label="Remove reference image"'),
  "Sprite panel should expose production accessibility labels and progress semantics",
);

assert(
  panelSource.includes("provider: preferredProvider") &&
    panelSource.includes("style: styleHint") &&
    panelSource.includes("options:"),
  "Sprite panel payload should send provider, style, and normalized options",
);

assert(
  modelsSource.includes('id: "sprite_router"') &&
    modelsSource.includes('provider: "multi"') &&
    modelsSource.includes('badge: "Router"'),
  "2D model metadata should describe the Smart Sprite Router instead of a Segmind-only model",
);

assert(
  panelSource.includes("service temporarily unavailable"),
  "2D sprite panel should show a service temporarily unavailable notice when the 2D API is unavailable",
);

assert.equal(
  imagePanelSource.includes("service temporarily unavailable"),
  false,
  "Image panel should not inherit the 2D service unavailable notice",
);

console.log("spriteRouterContract assertions passed");
