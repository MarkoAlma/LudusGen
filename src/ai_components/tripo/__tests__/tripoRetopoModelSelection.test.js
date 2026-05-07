import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveTripoModelUrl } from "../utils/modelUrl.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const panelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");

assert.equal(
  resolveTripoModelUrl({
    type: "smart_low_poly",
    rawOutput: {
      pbr_model: "https://cdn.example.test/source-pbr.glb",
      low_poly_model: "https://cdn.example.test/retopo-low.glb",
    },
  }),
  "https://cdn.example.test/retopo-low.glb",
  "Frontend retopo fallback resolution should prefer low_poly_model over inherited/source PBR outputs",
);

assert.equal(
  resolveTripoModelUrl(
    {
      rawOutput: {
        pbr_model: "https://cdn.example.test/source-pbr.glb",
        converted_model: "https://cdn.example.test/converted.glb",
      },
    },
    { type: "convert_model" },
  ),
  "https://cdn.example.test/converted.glb",
  "Frontend convert-model fallback resolution should prefer converted_model over inherited/source PBR outputs",
);

assert(
  panelSource.includes("resolveTripoModelUrl(d, { type: inst.snapshot?.type })"),
  "TripoPanel should pass the original task type into model URL resolution for retopo-specific output priority",
);

console.log("tripoRetopoModelSelection assertions passed");
