import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoPanelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");

const importBridgeStart = tripoPanelSource.indexOf("const ensureTripoImportForHistoryItem = useCallback");
const importBridgeEnd = tripoPanelSource.indexOf("const findActionSourceItemByTaskKey", importBridgeStart);
assert.notEqual(importBridgeStart, -1, "TripoPanel should define the import bridge");
assert.notEqual(importBridgeEnd, -1, "The import bridge should end before action-source lookup");
const importBridgeBlock = tripoPanelSource.slice(importBridgeStart, importBridgeEnd);

assert(
  importBridgeBlock.includes("const importResult = await waitForTripoImportTask(upload.taskId);"),
  "Trellis/stored imports should keep the successful import result instead of discarding it",
);

assert(
  importBridgeBlock.includes('resolveTripoModelUrl(importResult, { type: "import_model" })'),
  "The import bridge should extract the imported Tripo model URL from the success response",
);

assert(
  importBridgeBlock.includes("const importedHistoryItem = {") &&
    importBridgeBlock.includes('source: "tripo",') &&
    importBridgeBlock.includes("model_url: importedModelUrl,") &&
    importBridgeBlock.includes("taskId: upload.taskId,"),
  "Successful bridge imports should create an immediate Tripo history item that can be selected",
);

assert(
  importBridgeBlock.includes("setOptimisticItems((prev) => [") &&
    importBridgeBlock.includes("importedHistoryItem,") &&
    importBridgeBlock.includes("...prev.filter((entry) => entry.id !== importedHistoryItem.id),"),
  "The imported model should appear in history immediately so model switching does not wait on Firestore refresh timing",
);

assert(
  importBridgeBlock.includes("setRefreshTrigger((value) => value + 1);") &&
    importBridgeBlock.includes("return uploadTaskId;"),
  "Bridge import should still refresh Firestore history and return the Tripo import task id for follow-up actions",
);

console.log("tripoBridgeImportOptimisticHistory assertions passed");
