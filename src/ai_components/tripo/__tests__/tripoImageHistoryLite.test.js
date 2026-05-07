import assert from "node:assert/strict";
import { getModelPreviewImageUrl } from "../tripoImageHistoryLite.js";

assert.equal(
  getModelPreviewImageUrl({
    model_url: "/api/marketplace/assets/asset_123/download?inline=1",
    previewImageUrl: "/api/marketplace/assets/asset_123/preview",
  }),
  "https://ludusgen-backend.onrender.com/api/marketplace/assets/asset_123/preview",
  "HistoryCard lite preview extraction should normalize relative marketplace preview URLs",
);

console.log("tripoImageHistoryLite assertions passed");
