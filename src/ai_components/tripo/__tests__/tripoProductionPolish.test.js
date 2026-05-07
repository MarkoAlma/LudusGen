import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");

assert(
  source.includes('const [bgColor, setBgColor] = useState("grayish")'),
  "Tripo viewer should use the same lighter default background as Trellis",
);

assert(
  source.includes("const [lStr, setLStr] = useState(1.4)"),
  "Tripo viewer should use the Trellis studio light strength by default",
);

assert(
  source.includes("handleViewModeChange") && source.includes('setSegmentHighlight(false)'),
  "Changing away from Segment view should clear the explicit segment overlay toggle",
);

assert(
  source.includes("tp-mobile-top-hud") && source.includes("tp-compact-bottom-hud"),
  "Tripo HUD should use compact scroll-safe classes for 320px mobile widths",
);

assert(
  source.includes("tp-asset-name-label") &&
    source.includes("tp-generation-footer-shell") &&
    source.includes("tp-generation-footer-meta") &&
    source.includes("tp-generation-card .tp-gen-btn.go"),
  "Generation controls should expose the Trellis-inspired footer CTA styling hooks",
);

console.log("tripo production polish assertions passed");
