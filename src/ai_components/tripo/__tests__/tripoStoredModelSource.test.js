import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  canAttemptStoredMarketplaceModelLoad,
  getTripoImportBridgeSourceKind,
  isMarketplaceHistoryModelSource,
  resolveLocalModelDownloadUrl,
} from "../utils/storedModelSource.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoPanelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");

assert.equal(
  resolveLocalModelDownloadUrl(
    "/api/marketplace/assets/asset_123/download?inline=1",
    "http://localhost:3001",
  ),
  "http://localhost:3001/api/marketplace/assets/asset_123/download?inline=1",
  "Marketplace history model URLs should resolve to the local backend download endpoint",
);

assert.equal(
  resolveLocalModelDownloadUrl(
    "http://localhost:3001/api/marketplace/assets/asset_123/download?inline=1",
    "http://localhost:3001",
  ),
  "http://localhost:3001/api/marketplace/assets/asset_123/download?inline=1",
  "Absolute backend marketplace downloads should stay direct",
);

assert.equal(
  resolveLocalModelDownloadUrl("https://cdn.tripo3d.com/model.glb", "http://localhost:3001"),
  null,
  "Tripo CDN URLs should continue through the Tripo model proxy",
);

assert.equal(
  getTripoImportBridgeSourceKind({
    source: "trellis",
    model_url: "https://example.test/model.glb",
  }),
  "trellis_bridge",
  "Trellis models should still use the Trellis import bridge",
);

assert.equal(
  getTripoImportBridgeSourceKind({
    source: "tripo",
    mode: "marketplace",
    marketplaceAssetId: "asset_123",
    model_url: "/api/marketplace/assets/asset_123/download?inline=1",
  }),
  "stored_model_bridge",
  "Marketplace/stored models should be imported to Tripo only when a Tripo operation needs them",
);

assert.equal(
  isMarketplaceHistoryModelSource({
    model_url: "/api/marketplace/assets/asset_123/download?inline=1",
  }),
  true,
  "Marketplace history model sources should be detectable from their local download URL",
);

assert.equal(
  canAttemptStoredMarketplaceModelLoad({
    mode: "marketplace",
    model_url: "/api/marketplace/assets/asset_123/download?inline=1",
  }),
  false,
  "Marketplace model downloads should not be attempted unless the history item carries owner/purchase access hints",
);

assert.equal(
  canAttemptStoredMarketplaceModelLoad({
    mode: "marketplace",
    marketplacePurchaseId: "purchase_123",
    model_url: "/api/marketplace/assets/asset_123/download?inline=1",
  }),
  true,
  "Purchased marketplace history items should still be loadable for edit workflows",
);

assert(
  tripoPanelSource.includes("resolveLocalModelDownloadUrl(item.model_url, BASE_URL)") &&
    tripoPanelSource.includes("canAttemptStoredMarketplaceModelLoad(item, BASE_URL)") &&
    tripoPanelSource.includes("return fetchStoredModelDownload(localModelUrl);"),
  "History viewer loading should use direct local backend downloads only when marketplace access hints allow it",
);

assert(
  tripoPanelSource.includes("MARKETPLACE_MODEL_ACCESS_REQUIRED") &&
    tripoPanelSource.includes("Marketplace model access is locked"),
  "Marketplace model 403s should show a specific access message instead of treating the item as an expired Tripo link",
);

assert(
  tripoPanelSource.includes("getTripoImportBridgeSourceKind(item, BASE_URL)") &&
    tripoPanelSource.includes('sourceKind: bridgeSourceKind'),
  "The Tripo import bridge should cover stored models, not only Trellis models",
);

assert(
  tripoPanelSource.includes("archivedHistoryFallback") &&
    tripoPanelSource.includes("checking failed; re-uploading from stored model"),
  "A stale Tripo task that only exists in our archive should be re-uploaded before a Tripo action",
);

assert(
  tripoPanelSource.includes("findActionSourceItemByTaskKey(body.original_model_task_id)") &&
    tripoPanelSource.includes("body = { ...body, original_model_task_id: importedBridgeTaskId };"),
  "Tripo actions that use original_model_task_id should import stored sources before submitting the action",
);

assert(
  tripoPanelSource.includes("const selectedModelTaskKey = item?.taskId || (!isImageSet ? item?.id : null);") &&
    tripoPanelSource.includes("setRetopoId(selectedModelTaskKey);") &&
    tripoPanelSource.includes("setStylizeId(selectedModelTaskKey);"),
  "Selecting a stored model without a Tripo taskId should replace stale action IDs with the selected history id",
);

console.log("tripoStoredModelSource assertions passed");
