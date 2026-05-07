import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");
const generatorSource = readFileSync(resolve(__dirname, "../TrellisGenerator.jsx"), "utf8");
const appCssSource = readFileSync(resolve(__dirname, "../../../App.css"), "utf8");

assert(
  source.includes("data-viewer-popover-root") &&
  source.includes("data-trellis-top-hud") &&
    source.includes("trellis-view-controls") &&
    source.includes("trellis-view-mode-grid") &&
    source.includes("trellis-viewer-actions") &&
    source.includes("max-[380px]:flex-col") &&
    source.includes("max-[380px]:items-stretch") &&
    source.includes("max-[380px]:w-full") &&
    source.includes("md:overflow-visible") &&
    source.includes("max-[380px]:overflow-visible"),
  "Trellis top HUD should keep popovers visible on desktop while switching into a stacked compact layout at 320px",
);

const trellisTopHudCssStart = appCssSource.indexOf(".ludus-3d-mobile-viewport .trellis-mobile-viewport [data-trellis-top-hud]");
const trellisTopHudCssEnd = appCssSource.indexOf(".ludus-3d-mobile-viewport .trellis-bottom-hud", trellisTopHudCssStart);
assert.notEqual(trellisTopHudCssStart, -1, "Trellis top HUD mobile CSS was not found");
assert.notEqual(trellisTopHudCssEnd, -1, "Trellis top HUD mobile CSS block end was not found");
const trellisTopHudCss = appCssSource.slice(trellisTopHudCssStart, trellisTopHudCssEnd);

assert(
  trellisTopHudCss.includes("height: auto !important") &&
    trellisTopHudCss.includes("overflow-x: hidden !important") &&
    trellisTopHudCss.includes(".trellis-view-mode-grid") &&
    trellisTopHudCss.includes("grid-template-columns: repeat(2, minmax(0, 1fr))") &&
    trellisTopHudCss.includes(".trellis-viewer-actions") &&
    trellisTopHudCss.includes("flex-wrap: wrap !important") &&
    !trellisTopHudCss.includes("min-width: max-content"),
  "Trellis expanded mobile HUD should stay inside its panel with a 2-column mode grid and wrapped action controls",
);

assert(
  source.includes("max-[380px]:grid-cols-2") &&
    source.includes("max-[380px]:text-center"),
  "Trellis compact top HUD should present the view-mode pills as a tidy two-column grid on very narrow screens",
);

assert(
  source.includes("max-[650px]:hidden") &&
    source.includes("data-trellis-hud-toggle") &&
    source.includes("Viewer Controls") &&
    source.includes("setHudCollapsed"),
  "Trellis should expose a collapsible top HUD shell below 650px so the viewer header can tuck away like a compact navbar",
);

assert(
  source.includes("pt-8 pb-28") &&
    source.includes("max-[380px]:justify-start") &&
    source.includes("max-[380px]:tracking-[0.16em]"),
  "Trellis empty-state copy should sit above the mobile bottom HUD instead of hanging off the lower edge on very small screens",
);

assert(
  source.includes("Ready for preview") &&
    source.includes("Add a Trellis model to start orbiting here"),
  "Trellis empty-state copy should use cleaner, less gimmicky placeholder text",
);

assert(
  source.includes("inset-x-2") && source.includes("max-w-full"),
  "Trellis bottom HUD should stay inside the viewport on narrow mobile widths",
);

assert(
  source.includes("hidden sm:inline") && source.includes("px-2 sm:px-4"),
  "Trellis HUD controls should compact labels and spacing on mobile",
);

assert(
  source.includes("trellis-bottom-hud") &&
    source.includes("trellis-export-btn") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .trellis-bottom-hud") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .trellis-export-btn"),
  "Trellis mobile download controls should have scoped CSS hooks so the export button remains reachable inside the bottom HUD",
);

assert(
  generatorSource.includes("document.body.classList.add('ludus-3d-mobile-viewport')") &&
    appCssSource.includes(".ludus-3d-mobile-viewport .ludus-chat-shell") &&
    appCssSource.includes("height: 100dvh") &&
    appCssSource.includes("overscroll-behavior: none"),
  "Trellis should use the same scoped dynamic viewport lock as Tripo on real mobile Chrome",
);

assert(
  source.includes("trellis-mobile-viewport") &&
    source.includes("mobileGestureControls={true}"),
  "Trellis viewer should opt into mobile pinch zoom and multi-touch pan while keeping the change scoped to Trellis",
);
