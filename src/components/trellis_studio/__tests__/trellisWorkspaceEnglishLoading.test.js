import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");

assert(
  source.includes("generationProgress") &&
    source.includes("Generating Trellis Model") &&
    source.includes('role="progressbar"'),
  "TrellisWorkspace should render an English progress overlay driven by generationProgress",
);

assert(
  source.includes("getTrellisErrorDisplayMessage"),
  "TrellisWorkspace should normalize legacy mojibake API errors before rendering them",
);

for (const staleText of [
  "Spatial Forge Active",
  "Initializing spatial lattice",
  "Assembling neural voxel mesh",
  "A Trellis API",
]) {
  assert.equal(
    source.includes(staleText),
    false,
    `TrellisWorkspace should not render stale loading/error copy: ${staleText}`,
  );
}

console.log("trellis workspace English loading assertions passed");
