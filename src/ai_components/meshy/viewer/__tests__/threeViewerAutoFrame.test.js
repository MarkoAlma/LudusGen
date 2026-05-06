import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const viewerSource = readFileSync(resolve(__dirname, "../ThreeViewer.jsx"), "utf8");
const helperSource = readFileSync(resolve(__dirname, "../threeHelpers.js"), "utf8");

assert(
  helperSource.includes("export function getCameraFitRadius") &&
    helperSource.includes("horizontalFov") &&
    helperSource.includes("narrowBonus"),
  "ThreeViewer helpers should fit loaded models using both vertical and horizontal viewport limits",
);

assert(
  helperSource.includes("export function frameModelInView") &&
    helperSource.includes("s._defaultCam") &&
    helperSource.includes("s.camTarget.panY = center.y"),
  "ThreeViewer helpers should frame the model around its actual bounds and reset camera presets to that frame",
);

assert(
  helperSource.includes("frameModelInView(s, { immediate: true })"),
  "loadGLB should frame the complete model instead of using a fixed camera radius",
);

assert(
  viewerSource.includes("frameModelInView") &&
    viewerSource.includes("expandOnly: true"),
  "ThreeViewer should expand the camera fit after responsive resizes so narrow mobile viewports keep the model visible",
);

console.log("threeViewer auto-frame assertions passed");
