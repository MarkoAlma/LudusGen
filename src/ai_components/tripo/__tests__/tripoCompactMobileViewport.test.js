import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");
const studioLayoutSource = readFileSync(resolve(__dirname, "../../../components/shared/StudioLayout.jsx"), "utf8");

assert(
  tripoSource.includes("data-viewer-popover-root") &&
  tripoSource.includes("@media (max-width: 640px) and (max-height: 460px)") &&
    tripoSource.includes(".tp-rail-brand { display:none !important; }") &&
    tripoSource.includes("overflow-y:auto !important") &&
    tripoSource.includes("min-height:44px !important"),
  "Tripo mobile rail should remain touch-safe and usable inside a 320x400-style viewport",
);

assert(
  tripoSource.includes("height:52px !important") &&
    tripoSource.includes("height:56px !important") &&
    tripoSource.includes("100dvh - 108px"),
  "Tripo mobile HUDs should reserve predictable space for the 3D viewport on short screens",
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

console.log("tripo compact mobile viewport assertions passed");
