import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoPanelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");
const sharedHistorySource = readFileSync(
  resolve(__dirname, "../../../components/shared/Shared3DHistory.jsx"),
  "utf8",
);

assert(
  sharedHistorySource.includes("source: item.source || activeTab"),
  "Shared3DHistory should tag selected Firestore items with the active archive tab source",
);

assert(
  tripoPanelSource.includes("fetchGlbAsBlob"),
  "TripoPanel should import the Trellis GLB loader for Trellis archive selections",
);

assert(
  tripoPanelSource.includes('item?.source === "trellis"'),
  "TripoPanel should detect Trellis history items before loading model blobs",
);

assert(
  tripoPanelSource.includes("fetchGlbAsBlob(item.model_url, getIdToken, item.taskId)"),
  "Trellis history items should be loaded through fetchGlbAsBlob instead of the Tripo model proxy",
);

assert(
  tripoPanelSource.includes("loadHistoryModelBlob(i)"),
  "History-card downloads should use the same source-aware model loader as viewer selection",
);

console.log("tripoSharedHistoryTrellisSelectionLoading assertions passed");
