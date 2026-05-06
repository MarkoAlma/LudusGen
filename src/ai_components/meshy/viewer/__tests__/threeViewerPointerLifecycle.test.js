import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../ThreeViewer.jsx"), "utf8");

assert(
  source.includes("releasePointerCapture"),
  "ThreeViewer should release pointer capture on pointer end so later rotations do not inherit stale drag state",
);

assert(
  source.includes("onPointerCancel={onPointerEnd}"),
  "ThreeViewer should handle pointer cancellation for mobile gestures and interrupted touches",
);

assert(
  source.includes("onLostPointerCapture={onPointerEnd}"),
  "ThreeViewer should reset drag state when the browser drops pointer capture",
);

assert(
  !source.includes("onPointerLeave={onPointerUp}"),
  "ThreeViewer should not stop orbiting on pointer leave while pointer capture is active",
);

console.log("threeViewer pointer lifecycle assertions passed");
