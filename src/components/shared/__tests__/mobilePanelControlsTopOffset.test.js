import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const controlsSource = readFileSync(resolve(__dirname, "../MobilePanelControls.jsx"), "utf8");
const layoutSource = readFileSync(resolve(__dirname, "../StudioLayout.jsx"), "utf8");
const tripoSource = readFileSync(resolve(__dirname, "../../../ai_components/tripo/TripoPanel.jsx"), "utf8");

assert(
  controlsSource.includes("topOffset") &&
    controlsSource.includes("top: topOffset"),
  "MobilePanelControls should accept a topOffset so feature HUDs can reserve their own top row",
);

assert(
  layoutSource.includes("mobilePanelControlsTop") &&
    layoutSource.includes("topOffset={mobilePanelControlsTop}"),
  "StudioLayout should pass the mobile panel-control top offset through to the shared control",
);

assert(
  tripoSource.includes("mobilePanelControlsTop=\"calc(env(safe-area-inset-top, 0px) + 60px)\""),
  "TripoPanel should move the floating mobile panel switcher below its top HUD so view-mode options stay visible",
);

console.log("mobile panel controls top-offset assertions passed");
