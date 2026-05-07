import assert from "node:assert/strict";
import {
  TRELLIS_ENHANCE_PROMPT,
  TRELLIS_SIMPLIFY_PROMPT,
} from "../trellisPromptInstructions.js";

assert.match(
  TRELLIS_ENHANCE_PROMPT,
  /material separation/i,
  "Enhance instructions should guide material separation, not only shortening",
);

assert.match(
  TRELLIS_ENHANCE_PROMPT,
  /surface finish/i,
  "Enhance instructions should add surface finish detail for better Trellis output",
);

assert.match(
  TRELLIS_ENHANCE_PROMPT,
  /silhouette hierarchy/i,
  "Enhance instructions should prioritize readable 3D silhouette hierarchy",
);

assert.match(
  TRELLIS_ENHANCE_PROMPT,
  /raw JSON/i,
  "Enhance instructions should keep the existing JSON response contract",
);

assert.match(
  TRELLIS_SIMPLIFY_PROMPT,
  /plain text only/i,
  "Simplify instructions should remain plain-text output",
);

assert.ok(
  TRELLIS_ENHANCE_PROMPT.length > TRELLIS_SIMPLIFY_PROMPT.length,
  "Enhance instructions should be more specific than simplify instructions",
);

console.log("trellisPromptInstructions assertions passed");
