import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../AudioPanel.jsx"), "utf8");

assert(
  source.includes("same language as the original user music idea"),
  "auto-lyrics prompt should keep the user's original prompt language by default",
);

assert(
  source.includes("Do not default to English just because the generation caption is English"),
  "auto-lyrics prompt should not treat enhanced English captions as the lyrics language source",
);

assert(
  source.includes("original_user_music_idea: lyricsLanguageSource || null"),
  "auto-lyrics payload should send the preserved original user idea",
);

assert(
  source.includes("setDeapiLyricsLanguageSource(lyricsLanguageSource);") &&
    source.includes("setDeapiCaptionState(nextPrompt);"),
  "prompt enhancement should preserve the pre-enhancement language source before replacing the caption",
);

assert(
  source.includes("setDeapiCaption={handleDeapiCaptionChange}"),
  "manual caption edits should refresh the lyrics language source",
);
