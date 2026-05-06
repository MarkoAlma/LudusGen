import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../ThreeViewer.jsx"), "utf8");

assert.equal(
  source.includes("buildPlaceholder"),
  false,
  "ThreeViewer should never create the purple torus-knot placeholder mesh",
);

assert.equal(
  source.includes("S.current.placeholder"),
  false,
  "ThreeViewer interactions should not fall back to rotating a placeholder mesh",
);

console.log("threeViewer no-placeholder assertions passed");
