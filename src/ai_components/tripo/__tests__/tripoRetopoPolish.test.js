import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const retopoSource = readFileSync(resolve(__dirname, "../Retopo.jsx"), "utf8");
const panelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");

assert(
  retopoSource.includes("tp-flat-segment-row") &&
    retopoSource.includes("tp-topo-btn"),
  "Retopo should reuse the Generate Model topology button row styling for the quad/triangle toggle",
);

assert(
  panelSource.includes("tp-asset-name-row") &&
    panelSource.includes("tp-asset-name-rule") &&
    panelSource.includes("tp-asset-name-label"),
  "Tripo generation dock should render the production-style asset-name header row above the input",
);

assert(
  panelSource.includes('className={`tp-gen-btn ${canGen ? "go" : "no"}'),
  "Tripo generation CTA should use the shared polished button styling hooks instead of the old purple inline button styles",
);

console.log("tripo retopo polish assertions passed");
