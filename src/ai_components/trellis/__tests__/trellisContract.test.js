import assert from "node:assert/strict";
import {
  TRELLIS_SEED_MAX,
  TRELLIS_PROMPT_MAX_LENGTH,
  buildTrellisPrompt,
  clampTrellisParams,
  getTrellisPromptValidationMessage,
  resolveTrellisSeed,
} from "../trellisContract.js";

assert.equal(
  buildTrellisPrompt("  futuristic helmet  ", "realistic"),
  "realistic, futuristic helmet",
  "should prepend the selected style anchor and trim whitespace",
);

assert.equal(
  getTrellisPromptValidationMessage("short sword", "nostyle"),
  "",
  "short prompts should remain valid",
);

const longPrompt = "ornate fantasy knight with glowing crystal pauldrons, cape, layered armor, and engraved boots";
const longPromptMessage = getTrellisPromptValidationMessage(longPrompt, "hard_surface");

assert.match(
  longPromptMessage,
  new RegExp(`${TRELLIS_PROMPT_MAX_LENGTH}`),
  "over-budget prompts should mention the Trellis character limit",
);

assert.deepEqual(
  clampTrellisParams({
    slat_cfg_scale: 42,
    ss_cfg_scale: 0,
    slat_sampling_steps: 5,
    ss_sampling_steps: 100,
    seed: 7,
    randomSeed: true,
  }),
  {
    slat_cfg_scale: 10,
    ss_cfg_scale: 1,
    slat_sampling_steps: 10,
    ss_sampling_steps: 50,
    seed: 7,
    randomSeed: true,
  },
  "generation params should be clamped to the documented Trellis API range",
);

assert.equal(
  resolveTrellisSeed({ randomSeed: true, seed: 7 }, () => 0.5),
  Math.floor((TRELLIS_SEED_MAX + 1) * 0.5),
  "random seed mode should generate a fresh Trellis seed",
);

assert.equal(
  resolveTrellisSeed({ randomSeed: false, seed: 0 }, () => {
    throw new Error("random should not be called for explicit Trellis seed");
  }),
  0,
  "fixed seed mode should preserve explicit zero",
);

console.log("trellisContract assertions passed");
