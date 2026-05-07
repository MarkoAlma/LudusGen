import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoPanelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");
const assetControllerSource = readFileSync(
  resolve(__dirname, "../../../../../LudusGen_backend/src/controllers/assetController.js"),
  "utf8",
).replace(/\r\n/g, "\n");

const importBridgeStart = tripoPanelSource.indexOf("const ensureTripoImportForHistoryItem = useCallback");
const importBridgeEnd = tripoPanelSource.indexOf("const findActionSourceItemByTaskKey", importBridgeStart);
assert.notEqual(importBridgeStart, -1, "TripoPanel should define the Trellis/stored import bridge");
assert.notEqual(importBridgeEnd, -1, "The import bridge should end before action-source lookup");
const importBridgeBlock = tripoPanelSource.slice(importBridgeStart, importBridgeEnd);

assert(
  importBridgeBlock.includes("const sourceDisplayName = String("),
  "The import bridge should compute a sourceDisplayName from the same name/prompt fields shown in the Trellis panel",
);

assert(
  importBridgeBlock.includes("displayName: sourceDisplayName,"),
  "Auto-imported Trellis models should send the exact Trellis panel display name to the upload endpoint",
);

assert.equal(
  importBridgeBlock.includes("Trellis Import / ${"),
  false,
  "Trellis imports should not add a prefix that makes the Tripo history name differ from the Trellis panel",
);

assert(
  assetControllerSource.includes("const displayName = sanitizeUploadDisplayName(req.body?.displayName) || file.originalname;"),
  "The backend upload endpoint should still sanitize caller-provided display names",
);

const sanitizeStart = assetControllerSource.indexOf("function sanitizeUploadDisplayName");
const sanitizeEnd = assetControllerSource.indexOf("function sanitizeUploadSourceKind", sanitizeStart);
assert.notEqual(sanitizeStart, -1, "sanitizeUploadDisplayName should exist");
assert.notEqual(sanitizeEnd, -1, "sanitizeUploadSourceKind should follow sanitizeUploadDisplayName");
const sanitizeBlock = assetControllerSource.slice(sanitizeStart, sanitizeEnd);

assert.equal(
  sanitizeBlock.includes("replace(/\\.(glb|gltf|fbx|obj|stl)$/i"),
  false,
  "Display-name sanitization should preserve extensions like Cat.glb when the Trellis panel shows them",
);

const selectionStart = tripoPanelSource.indexOf("const applyHistorySelection = useCallback");
const selectionEnd = tripoPanelSource.indexOf("const handleUseOriginalModel", selectionStart);
assert.notEqual(selectionStart, -1, "applyHistorySelection should exist");
assert.notEqual(selectionEnd, -1, "handleUseOriginalModel should follow applyHistorySelection");
const selectionBlock = tripoPanelSource.slice(selectionStart, selectionEnd);

assert(
  selectionBlock.includes('n.set("tripoHistoryId", item.id);'),
  "Explicit model selection should write the exact history document id into the URL",
);

assert(
  tripoPanelSource.includes('const urlHistoryIdParam = searchParams.get("tripoHistoryId");'),
  "URL synchronization should read the exact history id before falling back to taskId",
);

assert(
  tripoPanelSource.includes("historyRef.current.find((h) => h.id === urlHistoryIdParam)") &&
    tripoPanelSource.includes("urlHistoryIdParam ?"),
  "URL synchronization should prefer exact history-id matches so switching does not snap back to an older task match",
);

console.log("tripoTrellisImportNamingAndSelection assertions passed");
