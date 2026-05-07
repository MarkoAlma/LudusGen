import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../DownloadModal.jsx"), "utf8");

assert(
  source.includes("padding: max(12px, env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px)) max(12px, env(safe-area-inset-bottom, 0px)) max(12px, env(safe-area-inset-left, 0px));") &&
    source.includes("overflow-y: auto;") &&
    source.includes("overscroll-behavior: contain;"),
  "Download modal backdrop should keep the dialog reachable inside mobile Chrome's viewport",
);

assert(
  source.includes("width: min(380px, calc(100vw - 24px));") &&
    source.includes("max-height: min(620px, calc(100dvh - 24px));") &&
    source.includes("overflow-y: auto;") &&
    source.includes("-webkit-overflow-scrolling: touch;"),
  "Download modal box should fit and scroll on narrow mobile screens",
);

assert(
  source.includes("@media (max-width: 650px)") &&
    source.includes(".dl-modal-backdrop") &&
    source.includes("align-items: flex-end;") &&
    source.includes(".dl-modal-box") &&
    source.includes("border-radius: 18px 18px 0 0;"),
  "Download modal should become a bottom sheet on phones instead of overflowing off-screen",
);

assert(
  source.includes('className="dl-modal-header"') &&
    source.includes('className="dl-modal-body"') &&
    source.includes('className="dl-modal-footer"') &&
    source.includes('className="dl-modal-file-name"'),
  "Download modal should expose mobile layout hooks for its header, scroll body, footer, and filename",
);

assert(
  source.includes("overflow-wrap: anywhere;") &&
    source.includes("word-break: break-word;") &&
    source.includes(".dl-modal-body") &&
    source.includes("overflow-y: auto;") &&
    source.includes("padding-bottom: max(16px, env(safe-area-inset-bottom, 0px));") &&
    source.includes(".dl-tag { display: none; }"),
  "Download modal mobile sheet should wrap long names, scroll the format list, preserve safe-area footer padding, and hide cramped tags",
);
