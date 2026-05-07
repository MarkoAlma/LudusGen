import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const source = readFileSync(resolve(__dirname, "../useTrellisLogic.js"), "utf8");

assert.doesNotMatch(
  source,
  /taskId:\s*data\.taskId\s*,/,
  "Trellis history payload must not write taskId: undefined when the API omits a task id",
);

assert.match(
  source,
  /normalizeTrellisTaskId/,
  "Trellis generation should normalize optional task ids before adding them to history",
);

assert.match(
  source,
  /saveHistoryToFirestore[\s\S]*catch/,
  "A history save failure should be handled separately from the successful model generation",
);

console.log("useTrellisLogic history payload assertions passed");
