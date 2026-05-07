import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../HistoryCard.jsx"), "utf8");

assert(
  source.includes("@media (hover: none), (pointer: coarse), (max-width: 767px)"),
  "History cards need a touch/coarse-pointer override because phones do not have reliable hover",
);

assert(
  /\.hcard-actions\s*\{\s*opacity:\s*1;\s*transform:\s*translateY\(0\);/s.test(source),
  "History card actions should be visible by default on phones",
);

assert(
  source.includes('className="hcard-action-btn"') &&
    source.includes("min-height: 44px;") &&
    source.includes("touch-action: manipulation;"),
  "History card action buttons should have touch-safe sizing and tap behavior on mobile",
);
