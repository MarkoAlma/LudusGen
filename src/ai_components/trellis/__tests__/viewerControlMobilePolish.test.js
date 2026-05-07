import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const wireSource = readFileSync(resolve(__dirname, "../WireframeControl.jsx"), "utf8");
const rigSource = readFileSync(resolve(__dirname, "../RigControl.jsx"), "utf8");
const bgSource = readFileSync(resolve(__dirname, "../BgColorPicker.jsx"), "utf8");
const lightingSource = readFileSync(resolve(__dirname, "../../meshy/viewer/LightingControls.jsx"), "utf8");
const appCssSource = readFileSync(resolve(__dirname, "../../../App.css"), "utf8");

assert(
  wireSource.includes('import { createPortal } from "react-dom";') &&
  wireSource.includes("viewer-wire-control") &&
    wireSource.includes("viewer-wire-popover") &&
    wireSource.includes("viewer-wire-sheet-header") &&
    wireSource.includes("viewer-wire-close") &&
    wireSource.includes("viewer-wire-slider-track") &&
    wireSource.includes("viewer-wire-toggle-row") &&
    wireSource.includes("viewer-wire-color-row") &&
    wireSource.includes("isCompactViewerControl") &&
    wireSource.includes("preferredWidth: isCompactViewerControl ? 168 : 200") &&
    wireSource.includes("panelRef.current?.contains(e.target)") &&
    wireSource.includes("createPortal(wireSettingsPanel, document.body)"),
  "WireframeControl should portal its mobile settings sheet above the viewer HUD and keep panel taps interactive",
);

assert(
  rigSource.includes("viewer-rig-control") &&
    rigSource.includes("viewer-rig-control-label") &&
    rigSource.includes("viewer-rig-control-note"),
  "RigControl should expose class hooks so phone layouts can collapse the disabled text label",
);

assert(
  bgSource.includes('import { createPortal } from "react-dom";') &&
  bgSource.includes("viewer-bg-control") &&
    bgSource.includes("viewer-bg-toggle") &&
    bgSource.includes("viewer-bg-popover") &&
    bgSource.includes("preferredWidth: isCompactViewerControl ? 128 : 140") &&
    bgSource.includes("panelRef.current?.contains(e.target)") &&
    bgSource.includes("createPortal(backgroundPanel, document.body)"),
  "BgColorPicker should portal its mobile settings sheet above the viewer HUD and keep panel taps interactive",
);

assert(
  lightingSource.includes('import { createPortal } from "react-dom";') &&
    lightingSource.includes("viewer-light-popover") &&
    lightingSource.includes("panelRef.current?.contains(e.target)") &&
    lightingSource.includes("createPortal(lightingPanel, document.body)"),
  "LightingControls should portal its mobile settings sheet above selected previews and bottom HUD controls",
);

assert(
  appCssSource.includes(".ludus-3d-mobile-viewport .trellis-mobile-viewport [data-trellis-top-hud]") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .viewer-rig-control-note") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .viewer-wire-color-row"),
  "Scoped 3D mobile CSS should compact Trellis/Tripo top HUD controls without changing the other studios",
);

assert(
  appCssSource.includes("bottom: max(12px, env(safe-area-inset-bottom, 0px)) !important") &&
    appCssSource.includes("max-height: min(420px, calc(100dvh - 96px)) !important") &&
    appCssSource.includes("border-radius: 18px !important") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .viewer-wire-color-row button") &&
    appCssSource.includes("min-width: 44px !important") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .viewer-wire-close"),
  "3D viewer settings popovers should become pleasant mobile bottom sheets with touch-sized color controls",
);

assert(
  appCssSource.includes("z-index: 10020 !important") &&
    appCssSource.includes("isolation: isolate !important"),
  "Mobile viewer settings sheets should sit above selected model previews and HUD controls without changing desktop popovers",
);
