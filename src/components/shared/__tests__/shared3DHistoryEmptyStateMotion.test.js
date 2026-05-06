import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const sharedHistorySource = readFileSync(resolve(__dirname, "../Shared3DHistory.jsx"), "utf8");

assert(
  sharedHistorySource.includes("function EmptyState({ accent, message, isLoading = false"),
  "Shared3DHistory empty state should distinguish between loading and empty modes",
);

assert(
  sharedHistorySource.includes("animation: isLoading ? `arch-pulse-dot"),
  "Shared3DHistory should animate the archive dots only while history is loading",
);

assert(
  sharedHistorySource.includes("<EmptyState accent={accent} message=\"Loading archive\" isLoading />"),
  "Shared3DHistory should reuse the animated archive motif during loading",
);

assert(
  sharedHistorySource.includes("activeTab === 'upload' ? '#fb7185' : histQ ? '#f59e0b' : '#ef4444'"),
  "Shared3DHistory empty state should use stronger non-loading accents so an empty archive does not look like a spinner",
);

console.log("shared3DHistoryEmptyStateMotion assertions passed");
