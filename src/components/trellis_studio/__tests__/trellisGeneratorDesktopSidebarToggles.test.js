import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TrellisGenerator.jsx"), "utf8");

assert.equal(
  source.includes("hideLeftSecondaryToggle"),
  false,
  "Trellis desktop layout should not suppress the secondary left-sidebar toggle",
);

assert(
  source.includes("leftSecondaryOpen={leftSecondaryOpen}") &&
    source.includes("setLeftSecondaryOpen={setLeftSecondaryOpen}") &&
    source.includes("rightOpen={rightOpen}") &&
    source.includes("setRightOpen={setRightOpen}"),
  "Trellis should wire both desktop side panels through StudioLayout so the left tools panel and right history panel can be toggled independently",
);

assert.equal(
  source.includes("const [offsets, setOffsets]"),
  false,
  "Trellis should not mirror StudioLayout spring offsets into component state when the workspace does not consume them",
);

assert.equal(
  source.includes("onOffsetChange={setOffsets}"),
  false,
  "Trellis should avoid per-frame offset state updates during sidebar animation when they are not used by the workspace",
);

console.log("trellisGeneratorDesktopSidebarToggles assertions passed");
