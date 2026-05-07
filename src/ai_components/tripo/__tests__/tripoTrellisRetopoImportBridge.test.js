import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");

assert(
  source.includes("const importedTrellisTaskCacheRef = useRef(new Map());"),
  "TripoPanel should cache Tripo import task IDs created for Trellis models",
);

assert(
  source.includes("const ensureTripoImportForHistoryItem = useCallback("),
  "TripoPanel should have a helper that imports stored history models into Tripo",
);

assert(
  source.includes("getTripoImportBridgeSourceKind(item, BASE_URL)"),
  "The import bridge should use the source-kind resolver so Trellis and stored models can be imported",
);

assert(
  source.includes("await loadHistoryModelBlob(item)"),
  "The import bridge should reuse the source-aware Trellis model loader",
);

assert(
  source.includes('new File([blob], filename, { type: "model/gltf-binary" })'),
  "The import bridge should wrap the Trellis GLB blob as a Tripo-uploadable File",
);

assert(
  source.includes("await uploadTripoAsset(file, getIdToken, {"),
  "The import bridge should upload the Trellis model through the existing Tripo asset upload endpoint",
);

assert(
  source.includes("await waitForTripoImportTask(upload.taskId)"),
  "The import bridge should wait until the Tripo import_model task is ready before retopo",
);

const retopoStart = source.indexOf('case "retopo": {');
const textureStart = source.indexOf('case "texture": {', retopoStart);

assert.notEqual(retopoStart, -1, "retopo body builder block should exist");
assert.notEqual(textureStart, -1, "texture block should follow retopo block");

const retopoBlock = source.slice(retopoStart, textureStart);

assert(
  retopoBlock.includes("let retopoSourceTaskId = retopoId.trim() || srcId;"),
  "Retopo should allow the source task id to be replaced before request body creation",
);

assert(
  retopoBlock.includes("const importedTripoTaskId = await ensureTripoImportForHistoryItem(_retopoSrc);"),
  "Retopo should import a Trellis source item into Tripo before creating the retopo request",
);

assert(
  retopoBlock.includes("retopoSourceTaskId = importedTripoTaskId;"),
  "Retopo should submit the imported Tripo task id, not the original Trellis task id",
);

console.log("tripoTrellisRetopoImportBridge assertions passed");
