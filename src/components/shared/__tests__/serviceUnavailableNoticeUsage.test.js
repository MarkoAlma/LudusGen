import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../../../..");
const read = (path) => readFileSync(resolve(root, path), "utf8");

const notice = read("src/components/shared/ServiceUnavailableNotice.jsx");
assert.match(notice, /AlertTriangle/);
assert.match(notice, /Service temporarily unavailable/);
assert.match(notice, /Currently no balance on API/);

const tripoPanel = read("src/ai_components/tripo/TripoPanel.jsx");
assert.match(tripoPanel, /ServiceUnavailableNotice/);
assert.match(tripoPanel, /TRIPO_API_NO_BALANCE/);
assert.match(tripoPanel, /\/api\/tripo\/balance/);

const trellisGenerator = read("src/components/trellis_studio/TrellisGenerator.jsx");
assert.match(trellisGenerator, /ServiceUnavailableNotice|disabledReason/);
assert.match(trellisGenerator, /\/api\/trellis\/availability/);

const imageGenerator = read("src/components/image_studio/ImageGenerator.jsx");
assert.match(imageGenerator, /IMAGE_STUDIO_SUBSCRIPTION_REQUIRED/);
assert.match(imageGenerator, /IMAGE_STUDIO_GENERATION_DISABLED/);

console.log("service unavailable notice usage tests passed");
