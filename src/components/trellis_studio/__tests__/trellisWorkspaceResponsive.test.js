import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");

assert(
  source.includes("min-h-14") && source.includes("overflow-x-auto"),
  "Trellis top HUD should be horizontally scroll-safe instead of overflowing at 320px",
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
