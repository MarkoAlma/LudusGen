import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const viewerSource = readFileSync(resolve(__dirname, "../ThreeViewer.jsx"), "utf8");
const tripoSource = readFileSync(resolve(__dirname, "../../../tripo/TripoPanel.jsx"), "utf8");
const trellisSource = readFileSync(resolve(__dirname, "../../../../components/trellis_studio/TrellisWorkspace.jsx"), "utf8");

assert(
  viewerSource.includes("mobileGestureControls = false") &&
    viewerSource.includes("touchPointersRef") &&
    viewerSource.includes("touchGestureRef"),
  "ThreeViewer mobile gestures should be opt-in so non-Tripo/Trellis viewers keep their existing touch behavior",
);

assert(
  viewerSource.includes("function getTouchGestureSnapshot") &&
    viewerSource.includes("mode === 'touch-pan'") &&
    viewerSource.includes("applyExponentialZoom(S.current.camTarget, pinchDelta") &&
    viewerSource.includes("applyScreenPanToCamera(S.current, dx, dy"),
  "ThreeViewer should translate two-finger pinch into zoom and three-finger movement into camera pan",
);

assert(
  tripoSource.includes("mobileGestureControls={true}") &&
    trellisSource.includes("mobileGestureControls={true}"),
  "Only Tripo and Trellis should opt into the mobile gesture controls in this pass",
);
