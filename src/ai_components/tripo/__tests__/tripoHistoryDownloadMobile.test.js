import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");

assert(
  source.includes("setPanelOpen,"),
  "Tripo should consume StudioPanelContext.setPanelOpen so it can close the real mobile right panel",
);

assert(
  source.includes("const closeMobileHistoryPanel = useCallback") &&
    source.includes("setRightOpen(false);") &&
    source.includes("setPanelOpen?.('R', false);"),
  "Tripo should provide a single helper for closing the local and context right history panel on mobile",
);

const onDownloadStart = source.indexOf("onDownload={async (i) => {");
assert.notEqual(onDownloadStart, -1, "Shared3DHistory download handler was not found");

const closeIndex = source.indexOf("closeMobileHistoryPanel();", onDownloadStart);
const modelLoadIndex = source.indexOf("const b = await loadHistoryModelBlob(i);", onDownloadStart);
assert(
  closeIndex !== -1 && modelLoadIndex !== -1 && closeIndex < modelLoadIndex,
  "History download should close the mobile history drawer before preparing/opening the download modal",
);
