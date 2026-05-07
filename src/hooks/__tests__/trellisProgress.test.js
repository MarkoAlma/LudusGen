import assert from "node:assert/strict";
import {
  TRELLIS_FORCED_PROGRESS_LIMIT,
  TRELLIS_PROGRESS_START,
  getTrellisForcedProgress,
} from "../trellisProgress.js";

assert.equal(
  getTrellisForcedProgress(0),
  TRELLIS_PROGRESS_START,
  "Trellis progress should begin at the configured start value",
);

assert(
  getTrellisForcedProgress(180_000) < 78,
  "Trellis forced progress should no longer imply a three-minute completion estimate",
);

assert.equal(
  getTrellisForcedProgress(1_800_000),
  TRELLIS_FORCED_PROGRESS_LIMIT,
  "Trellis forced progress should cap below provider-handoff progress for long-running jobs",
);

assert.equal(
  getTrellisForcedProgress(45_000, 70),
  70,
  "Trellis forced progress should never move backward from a previously published value",
);

const samples = [0, 15_000, 45_000, 120_000, 300_000, 900_000, 1_800_000];
let previous = 0;
for (const elapsedMs of samples) {
  const progress = getTrellisForcedProgress(elapsedMs, previous);
  assert(progress >= previous, `Trellis forced progress should be monotonic at ${elapsedMs}ms`);
  assert(progress <= TRELLIS_FORCED_PROGRESS_LIMIT, `Trellis forced progress should stay capped at ${elapsedMs}ms`);
  previous = progress;
}

console.log("trellis progress assertions passed");
