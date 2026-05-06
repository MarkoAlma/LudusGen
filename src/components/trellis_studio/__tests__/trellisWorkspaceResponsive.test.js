import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");

assert(
  source.includes("data-trellis-top-hud") &&
    source.includes("max-[380px]:flex-col") &&
    source.includes("max-[380px]:items-stretch") &&
    source.includes("max-[380px]:w-full") &&
    source.includes("max-[380px]:overflow-visible"),
  "Trellis top HUD should switch into a stacked compact layout instead of collapsing into a single crowded row at 320px",
);

assert(
  source.includes("max-[380px]:grid-cols-2") &&
    source.includes("max-[380px]:text-center"),
  "Trellis compact top HUD should present the view-mode pills as a tidy two-column grid on very narrow screens",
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
