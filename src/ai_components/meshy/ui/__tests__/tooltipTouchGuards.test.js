import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const primitivesSource = readFileSync(resolve(__dirname, "../Primitives.jsx"), "utf8");

assert(
  primitivesSource.includes("function supportsHoverTooltips()") &&
    primitivesSource.includes("(hover: hover) and (pointer: fine)") &&
    primitivesSource.includes("if (!supportsHoverTooltips()) return;"),
  "Tooltip should avoid showing hover overlays on coarse touch devices",
);
