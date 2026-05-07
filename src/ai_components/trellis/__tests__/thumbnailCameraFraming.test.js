import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../Glbthumbnail.js"), "utf8");

assert(
  source.includes("const THUMBNAIL_FRAME_PADDING = 1.3;"),
  "Generated 3D thumbnails should leave enough frame padding for the whole model to stay visible",
);

assert(
  source.includes("getThumbnailCameraDistance(centeredBox, camera, width / height)") &&
    source.includes("const cameraDirection = THUMBNAIL_CAMERA_DIRECTION.clone();"),
  "Generated 3D thumbnails should frame the model from its projected bounds instead of using a tight fixed zoom",
);

console.log("thumbnailCameraFraming assertions passed");
