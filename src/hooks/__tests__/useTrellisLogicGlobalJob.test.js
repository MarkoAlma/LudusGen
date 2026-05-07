import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const source = readFileSync(resolve(__dirname, "../useTrellisLogic.js"), "utf8");

for (const expected of [
  "useJobs",
  "addJob",
  "updateJob",
  "markJobDoneAndSeen",
  "markJobError",
  "registerCancelHandler",
  "unregisterCancelHandler",
  "startTrellisProgressTimer",
  'panelType: "trellis"',
  'kind: "trellis"',
  "jobId: trellisJobId",
]) {
  assert(
    source.includes(expected),
    `Trellis generation should wire global job lifecycle support: missing ${expected}`,
  );
}

assert.match(
  source,
  /registerCancelHandler\(trellisJobId,\s*\(\)\s*=>\s*controller\.abort\(\)\)/,
  "Trellis jobs should register a cancel handler for the active fetch",
);

assert.match(
  source,
  /updateJob\(trellisJobId,\s*\{[\s\S]*progress/,
  "Trellis jobs should publish smooth progress updates to the global queue",
);

console.log("useTrellisLogic global job assertions passed");
