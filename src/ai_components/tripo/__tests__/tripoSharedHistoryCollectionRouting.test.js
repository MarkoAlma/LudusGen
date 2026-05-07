import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");

assert(
  source.includes("firestoreCollectionsByTab={{"),
  "TripoPanel should provide per-tab Firestore collections to the shared 3D archive",
);

assert(
  source.includes("tripo: 'tripo_history'") || source.includes('tripo: "tripo_history"'),
  "TripoPanel should keep the Tripo archive tab on tripo_history",
);

assert(
  source.includes("trellis: 'trellis_history'") || source.includes('trellis: "trellis_history"'),
  "TripoPanel should route the Trellis archive tab to trellis_history",
);

assert(
  source.includes("upload: 'tripo_history'") || source.includes('upload: "tripo_history"'),
  "TripoPanel should keep uploaded 3D assets on tripo_history",
);

console.log("tripoSharedHistoryCollectionRouting assertions passed");
