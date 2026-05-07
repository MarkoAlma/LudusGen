import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");

const effectStart = source.indexOf(
  "useEffect(() => {\n    const pending = _pendingModel;",
);
const effectEnd = source.indexOf("  useEffect(() => {\n    if (!modelUrl) return;", effectStart);

assert.notEqual(effectStart, -1, "pending model restore effect should exist");
assert.notEqual(effectEnd, -1, "modelUrl cleanup effect should follow pending restore effect");

const block = source.slice(effectStart, effectEnd);

assert.equal(
  block.includes("setModelUrl(pending.url);"),
  false,
  "pending restore should not push the raw protected URL straight into the viewer",
);
assert(
  block.includes("loadHistoryIntoViewer(") ||
    block.includes("fetchProxy(pending.url, pending.taskId"),
  "pending restore should reload the model through the proxied history path",
);

console.log("tripoPendingModelRestoreProxy assertions passed");
