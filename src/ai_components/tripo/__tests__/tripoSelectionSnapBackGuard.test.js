import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");

assert(
  source.includes("historyRef.current = [...optimisticItems, ...history];"),
  "URL selection sync should search optimistic imported models as well as Firestore history",
);

assert(
  source.includes("const lastAppliedUrlSelectionRef = useRef(null);"),
  "URL selection sync should remember the last URL selection it already applied",
);

assert(
  source.includes("if (urlSelectionKey === lastAppliedUrlSelectionRef.current) return;"),
  "URL selection sync should not re-apply a stale URL just because local history selection state changed",
);

const loadStart = source.indexOf("const loadHistoryIntoViewer = useCallback");
const loadEnd = source.indexOf("const applyHistorySelection", loadStart);
assert.notEqual(loadStart, -1, "loadHistoryIntoViewer should exist");
assert.notEqual(loadEnd, -1, "applyHistorySelection should follow loadHistoryIntoViewer");
const loadBlock = source.slice(loadStart, loadEnd);

const eagerViewerSelectionIndex = loadBlock.indexOf("setViewerHistId(item.id);");
const modelReadyIndex = loadBlock.indexOf("setModelUrl(b);");

assert(
  eagerViewerSelectionIndex === -1 || eagerViewerSelectionIndex > modelReadyIndex,
  "History selection should not mark the viewer as switched before the replacement model blob is ready",
);

assert(
  loadBlock.includes("if (!item.model_url) {") &&
    loadBlock.includes("setViewerLoading(false);") &&
    loadBlock.includes("return;"),
  "History items without a model URL should stop loading without replacing the currently visible model",
);

console.log("tripoSelectionSnapBackGuard assertions passed");
