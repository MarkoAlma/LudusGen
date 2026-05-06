import assert from "node:assert/strict";
import { resolveViewerModeForModelChange } from "../tripoViewerModeSelection.js";

assert.equal(
  resolveViewerModeForModelChange("segment", "generate"),
  "uv",
  "Model switching should reset segment view back to Base Color",
);

assert.equal(
  resolveViewerModeForModelChange("segment", "segment"),
  "uv",
  "Even segment outputs should reopen in Base Color after switching models",
);

assert.equal(
  resolveViewerModeForModelChange("clay", "segment"),
  "uv",
  "Segment outputs should not force Segment view during model changes",
);

assert.equal(
  resolveViewerModeForModelChange("clay", "generate"),
  "uv",
  "Regular outputs should open in Base Color during model changes",
);

console.log("tripo viewer mode selection assertions passed");
