import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const lightingSource = readFileSync(resolve(__dirname, "../../../ai_components/meshy/viewer/LightingControls.jsx"), "utf8");
const bgPickerSource = readFileSync(resolve(__dirname, "../../../ai_components/trellis/BgColorPicker.jsx"), "utf8");
const wireSource = readFileSync(resolve(__dirname, "../../../ai_components/trellis/WireframeControl.jsx"), "utf8");
const helperSource = readFileSync(resolve(__dirname, "../../../ai_components/shared/getAnchoredPopoverStyle.js"), "utf8");
const appCssSource = readFileSync(resolve(__dirname, "../../../App.css"), "utf8");

assert(
  lightingSource.includes("getAnchoredPopoverStyle") &&
    lightingSource.includes("useLayoutEffect") &&
    lightingSource.includes("align: 'end'"),
  "LightingControls should clamp its popover inside the viewport instead of letting it spill off-screen",
);

assert(
  lightingSource.includes('className="viewer-light-control"') &&
    lightingSource.includes('className="viewer-light-toggle"') &&
    lightingSource.includes('className="viewer-light-popover"') &&
    appCssSource.includes(".ludus-3d-mobile-viewport .viewer-light-popover") &&
    appCssSource.includes("position: fixed !important"),
  "LightingControls should have scoped mobile hooks so its settings panel opens above the Trellis/Tripo HUD instead of being clipped",
);

assert(
  bgPickerSource.includes("useLayoutEffect") &&
    bgPickerSource.includes("getAnchoredPopoverStyle") &&
    bgPickerSource.includes("align: 'start'"),
  "Trellis background picker should reposition and scroll within the viewport on very small screens",
);

assert(
  wireSource.includes("useLayoutEffect") &&
    wireSource.includes("getAnchoredPopoverStyle") &&
    wireSource.includes("align: 'start'"),
  "Trellis wireframe settings should stay inside the viewport and remain scrollable on very small screens",
);

assert(
  helperSource.includes("data-viewer-popover-root") &&
    helperSource.includes("window.innerHeight") &&
    helperSource.includes("spaceBelow") &&
    helperSource.includes("spaceAbove") &&
    helperSource.includes("bottom: shouldOpenUp"),
  "Viewer HUD popovers should clamp against the viewer bounds and flip vertically on short screens",
);
