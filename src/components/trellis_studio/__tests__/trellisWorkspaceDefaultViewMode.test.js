import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisWorkspace.jsx"), "utf8");

assert(
  source.includes('const [viewMode, setViewMode] = useState("uv")'),
  "Trellis should open in Base Color view mode by default",
);

assert.equal(
  source.includes('const [viewMode, setViewMode] = useState("clay")'),
  false,
  "Trellis should not open in Clay view mode by default",
);

console.log("trellis workspace default view mode assertions passed");
