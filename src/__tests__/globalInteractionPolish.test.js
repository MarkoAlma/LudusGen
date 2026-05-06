import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../index.css"), "utf8");

assert(
  source.includes("user-select: none") &&
    source.includes("-webkit-user-select: none") &&
    source.includes("caret-color: transparent"),
  "global UI chrome should prevent accidental text selection and stray text carets",
);

assert(
  source.includes("input,") &&
    source.includes("textarea,") &&
    source.includes("[contenteditable=\"true\"]") &&
    source.includes("user-select: text") &&
    source.includes("caret-color: auto"),
  "real text-entry surfaces should keep selection and the normal text caret",
);

assert(
  source.includes("-webkit-user-drag: none") &&
    source.includes("img,") &&
    source.includes("canvas,") &&
    source.includes("svg"),
  "media and visual UI elements should not be draggable by default",
);

assert(
  source.includes("button:not(:disabled)") &&
    source.includes("[role=\"button\"]") &&
    source.includes("cursor: pointer"),
  "enabled interactive controls should consistently use the pointer cursor",
);

console.log("global interaction polish assertions passed");
