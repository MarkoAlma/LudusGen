import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");

assert(
  source.includes("lazy(() => import('../../ai_components/meshy/viewer/ThreeViewer'))"),
  "TrellisWorkspace should lazy-load the WebGL viewer instead of blocking the panel shell",
);

assert.equal(
  source.includes("import ThreeViewer from '../../ai_components/meshy/viewer/ThreeViewer'"),
  false,
  "TrellisWorkspace should not statically import the WebGL viewer",
);

assert(
  source.includes("{modelUrl && (") && source.includes("<Suspense fallback={null}>"),
  "TrellisWorkspace should only mount the WebGL viewer after a model URL exists",
);

console.log("trellis workspace lazy viewer assertions passed");
