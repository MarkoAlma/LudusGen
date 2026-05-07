import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../Shared3DHistory.jsx"), "utf8").replace(/\r\n/g, "\n");

assert(
  source.includes("async function waitForUploadedTripoModel"),
  "Shared3DHistory uploads should wait for the Tripo import task to expose a model URL",
);

assert(
  source.includes("const uploadedModel = await waitForUploadedTripoModel(d.taskId, t);"),
  "Uploaded models should be selected only after the imported model URL is available",
);

assert(
  source.includes("model_url: uploadedModel.modelUrl,") &&
    source.includes("source: d.source || 'upload',") &&
    source.includes("params: {") &&
    source.includes("type: 'import_model',"),
  "Uploaded model selection should include a real model URL and import metadata for Tripo history",
);

assert.equal(
  source.includes("model_url: d.modelUrl || null"),
  false,
  "Shared3DHistory should not select a just-uploaded model with a null model_url because that leaves the old viewer model visible",
);

console.log("shared3DHistoryUploadImport assertions passed");
