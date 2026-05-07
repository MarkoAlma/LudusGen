import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");
const studioLayoutSource = readFileSync(resolve(__dirname, "../../../components/shared/StudioLayout.jsx"), "utf8");
const appCssSource = readFileSync(resolve(__dirname, "../../../App.css"), "utf8");

assert(
  tripoSource.includes("data-viewer-popover-root") &&
  tripoSource.includes("@media (max-width: 640px) and (max-height: 460px)") &&
    tripoSource.includes("overflow-y:auto !important") &&
    tripoSource.includes("min-height:44px !important"),
  "Tripo mobile rail should remain touch-safe and usable inside a 320x400-style viewport",
);

assert(
  !tripoSource.includes('className="tp-rail-brand">3D</div>') &&
    !tripoSource.includes(".tp-rail-brand { display:none !important; }"),
  "Tripo should remove the decorative 3D rail brand instead of reserving top-left mobile rail space for it",
);

assert(
  tripoSource.includes("height:52px !important") &&
    tripoSource.includes("height:56px !important") &&
    tripoSource.includes(".tp-viewport {") &&
    tripoSource.includes("min-height:0 !important") &&
    !tripoSource.includes("100dvh - 108px"),
  "Tripo mobile HUDs should let the flex viewport absorb real Chrome UI height changes instead of forcing a stale dvh minimum",
);

assert(
  tripoSource.includes("@media (max-width: 380px)") &&
    tripoSource.includes(".tp-mobile-top-hud {") &&
    tripoSource.includes("flex-direction:column !important") &&
    tripoSource.includes("overflow:visible !important") &&
    tripoSource.includes("md:overflow-visible") &&
    tripoSource.includes(".tp-mobile-top-hud-views") &&
    tripoSource.includes(".tp-mobile-top-hud-actions") &&
    tripoSource.includes(".tp-mobile-view-grid") &&
    tripoSource.includes(".tp-mobile-view-toggles"),
  "Tripo top HUD should stack into a compact two-row layout instead of crowding controls together at 320px widths",
);

assert(
  tripoSource.includes("@media (max-width: 650px)") &&
    tripoSource.includes("tp-mobile-topbar") &&
    tripoSource.includes("tp-mobile-top-hud-shell") &&
    tripoSource.includes("setHudCollapsed"),
  "Tripo should support collapsing the viewer top HUD into a compact navbar below 650px widths",
);

assert(
  studioLayoutSource.includes("onRightToggle") &&
    studioLayoutSource.includes("onRightToggle(() => effSetR?.(!effR), { isOpen: effR })"),
  "StudioLayout should let Tripo intercept the right-panel toggle while preserving centralized panel state",
);

assert(
  tripoSource.includes("document.body.classList.add('ludus-3d-mobile-viewport')") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .ludus-chat-shell") &&
    appCssSource.includes("height: 100dvh") &&
    appCssSource.includes("overscroll-behavior: none"),
  "Tripo should scope the dynamic mobile viewport lock to 3D panels so real phone Chrome does not reveal a bottom gap",
);

assert(
  tripoSource.includes("tp-selected-history-preview") &&
    tripoSource.includes(".tp-selected-history-preview") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .tp-selected-history-preview") &&
    appCssSource.includes("width: 72px !important") &&
    appCssSource.includes("bottom: max(72px, env(safe-area-inset-bottom, 0px)) !important"),
  "Tripo selected model preview should stay above the mobile bottom rail and remain compact on real phone widths",
);

assert(
  tripoSource.includes("mobileGestureControls={true}"),
  "Tripo should opt into mobile pinch zoom and multi-touch pan for the shared 3D viewer",
);

assert(
  appCssSource.includes(".ludus-3d-mobile-viewport .tp-mobile-topbar p:nth-child(2)") &&
    appCssSource.includes("display: none !important"),
  "Tripo mobile topbar should hide the subtitle on phone Chrome",
);

const tripoHudCssStart = appCssSource.indexOf(".ludus-3d-mobile-viewport .tp-mobile-top-hud-shell[data-collapsed=\"false\"] .tp-mobile-top-hud");
const tripoHudCssEnd = appCssSource.indexOf(".ludus-3d-mobile-viewport .trellis-mobile-viewport [data-trellis-top-hud]", tripoHudCssStart);
assert.notEqual(tripoHudCssStart, -1, "Tripo mobile HUD CSS block was not found");
assert.notEqual(tripoHudCssEnd, -1, "Tripo mobile HUD CSS block end was not found");
const tripoHudCss = appCssSource.slice(tripoHudCssStart, tripoHudCssEnd);

assert(
  tripoHudCss.includes("height: auto !important") &&
    tripoHudCss.includes("max-height: min(320px, calc(100dvh - 112px)) !important") &&
    tripoHudCss.includes("overflow-x: hidden !important") &&
    tripoHudCss.includes("overflow-y: auto !important") &&
    tripoHudCss.includes(".tp-top-hud-stage") &&
    tripoHudCss.includes(".tp-mobile-view-grid") &&
    tripoHudCss.includes("grid-template-columns: repeat(2, minmax(0, 1fr))") &&
    tripoHudCss.includes(".tp-mobile-view-toggles") &&
    tripoHudCss.includes("order: 2") &&
    tripoHudCss.includes(".tp-mobile-top-hud-actions") &&
    tripoHudCss.includes("flex-wrap: wrap !important") &&
    !tripoHudCss.includes("min-width: max-content"),
  "Tripo expanded mobile HUD should use a contained vertical layout instead of cutting off Wire/settings controls in a one-line rail",
);

assert(
  appCssSource.includes(".ludus-3d-mobile-viewport .viewer-wire-popover") &&
    appCssSource.includes("position: fixed !important") &&
    appCssSource.includes("left: max(12px, env(safe-area-inset-left, 0px)) !important") &&
    appCssSource.includes("right: max(12px, env(safe-area-inset-right, 0px)) !important") &&
    appCssSource.includes("bottom: max(12px, env(safe-area-inset-bottom, 0px)) !important") &&
    appCssSource.includes("width: auto !important") &&
    appCssSource.includes("max-height: min(420px, calc(100dvh - 96px)) !important"),
  "3D viewer popovers should render as touch-friendly mobile bottom sheets instead of clipping inside the top HUD",
);
