import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");

assert(
  source.includes(".tp-workflow-page { --tp-mode-a:#8a2be2; --tp-mode-b:#00e5ff;"),
  "Tripo generate workflow should default to the Trellis purple/cyan palette",
);

assert(
  source.includes('placeholder="Optional asset name"'),
  "The Tripo asset-name field should be compact and clear instead of the tall generic Name input",
);

assert(
  source.includes("Spatial Directive Stream v2.0"),
  "The Tripo CTA footer should use the same Trellis-style technical sublabel",
);

assert.equal(
  source.includes("Tripo Forge Matrix"),
  false,
  "The old Tripo Forge Matrix footer label should be removed",
);

console.log("tripo Trellis-style CTA assertions passed");
