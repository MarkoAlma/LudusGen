import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");

assert(
  source.includes("data-viewer-popover-root") &&
  source.includes("data-trellis-top-hud") &&
    source.includes("max-[380px]:flex-col") &&
    source.includes("max-[380px]:items-stretch") &&
    source.includes("max-[380px]:w-full") &&
    source.includes("md:overflow-visible") &&
    source.includes("max-[380px]:overflow-visible"),
  "Trellis top HUD should keep popovers visible on desktop while switching into a stacked compact layout at 320px",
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

console.log("trellis workspace responsive assertions passed");
