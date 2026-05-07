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

console.log("trellisGeneratorDesktopSidebarToggles assertions passed");
