import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const marketplaceSource = readFileSync(resolve(__dirname, "../Marketplace.jsx"), "utf8");

assert(
  marketplaceSource.includes("function MarketplaceModelPreview"),
  "Marketplace should have a dedicated 3D image preview component",
);

assert(
  marketplaceSource.includes("function resolveMarketplaceMediaUrl"),
  "Marketplace should normalize relative backend media URLs before rendering them directly",
);

assert(
  marketplaceSource.includes("const cardPreviewUrl = resolveMarketplaceMediaUrl(asset.previewUrl) || null;"),
  "Marketplace asset previews should render backend-relative preview images through API_BASE",
);

assert(
  marketplaceSource.includes("import ThreeViewer from '../ai_components/meshy/viewer/ThreeViewer'") &&
    marketplaceSource.includes("function MarketplaceOwnedModelViewer"),
  "Marketplace 3D detail previews should mount the real ThreeViewer for owned or purchased models",
);

assert(
  marketplaceSource.match(/function MarketplaceModelPreview[\s\S]*?asset\.viewerCanAccessFile && asset\.modelUrl/),
  "Marketplace 3D detail previews should only load the protected model when the viewer owns or purchased it",
);

assert(
  marketplaceSource.includes("fetchModelData(asset.modelUrl, getToken, asset.source?.taskId || asset.tripo?.importTaskId || null)") &&
    marketplaceSource.includes("<ThreeViewer") &&
    marketplaceSource.includes("modelUrl={viewerUrl}"),
  "Owned marketplace model previews should fetch the protected model with auth and hand a blob URL to ThreeViewer",
);

assert(
  marketplaceSource.match(/function MarketplaceModelPreview[\s\S]*?previewUrl=\{resolveMarketplaceMediaUrl\(asset\.previewUrl\) \|\| null\}/),
  "Marketplace 3D detail previews should still fall back to the normalized stored preview image for public viewers",
);

assert(
  marketplaceSource.includes("fetchMarketplacePublicJson"),
  "Marketplace public list/detail requests should retry without optional auth when a stale token returns 401/403",
);

assert(
  !marketplaceSource.includes("getDoc(firestoreDoc(db, 'marketplace_assets'") &&
    marketplaceSource.includes("fetch(`${API_BASE}/api/marketplace/assets/${item.marketplaceAssetId}`"),
  "History publishing lock reconciliation should use the backend marketplace API instead of direct Firestore reads that can fail rules",
);

assert(
  marketplaceSource.includes("function MarketplaceHistoryThumb"),
  "Marketplace history publishing should use the same generated thumbnail pipeline as the 3D history panel",
);

assert(
  marketplaceSource.includes("async function load3dHistoryItems") &&
    marketplaceSource.includes("collection(db, 'trellis_history')"),
  "Marketplace history publishing should list Trellis 3D models as publishable sources",
);

assert(
  marketplaceSource.includes("...doc.data(), id: doc.id, collection: 'trellis_history', sourceCollection: 'trellis_history'") &&
    marketplaceSource.includes("...doc.data(), id: doc.id, collection: 'tripo_history', sourceCollection: 'tripo_history'"),
  "Marketplace history publishing should preserve the real Firestore collection even if the history document has its own collection/source field",
);

assert(
  marketplaceSource.includes("function normalizeMarketplaceHistorySourceCollection") &&
    marketplaceSource.includes('trellis: "trellis_history"') &&
    marketplaceSource.includes("sourceCollection: getPublishSourceCollection(selectedHistory, assetType)"),
  "Marketplace publish requests should normalize Trellis history aliases before sending sourceCollection to the backend",
);

assert(
  marketplaceSource.includes("function isPublishable3dHistoryItem") &&
    marketplaceSource.includes("item?.params?.type !== 'import_model'") &&
    marketplaceSource.includes("item?.mode !== 'upload'"),
  "Marketplace history publishing should filter out Tripo import_model/upload bridge items",
);

assert(
  marketplaceSource.includes("modelUrl={historyItem?.model_url || null}"),
  "Marketplace history publishing thumbnails should generate an image from the user's own model when no preview image exists",
);

assert(
  marketplaceSource.includes("if (asset.type === '3d' && !large && (cardPreviewUrl || asset.modelPreviewUrl || asset.modelUrl))"),
  "Marketplace cards should try a 3D preview thumbnail whenever a preview image or protected model URL is available",
);

assert(
  marketplaceSource.includes("<AssetCard key={asset.id} asset={hydrateOwned(asset)} onOpen={openDetail} user={user} />"),
  "Marketplace asset cards should receive the current user context so 3D preview fallbacks stay consistent",
);

assert(
  marketplaceSource.includes("function ResolvedModelThumb"),
  "Marketplace should centralize resilient 3D thumbnail loading for both history rows and marketplace cards",
);

assert(
  marketplaceSource.includes("const viewerCanAccessFile = Boolean(") &&
    marketplaceSource.includes("modelPreviewUrl: asset.modelPreviewUrl || inlineModelUrl,"),
  "Marketplace local hydration should restore protected 3D model preview URLs for owned or purchased assets",
);

assert(
  marketplaceSource.includes("fetchModelData(modelUrl, getToken, taskId)"),
  "Marketplace 3D history thumbnails should fall back to generating an image from the user's own model when preview URLs fail",
);

assert(
  marketplaceSource.includes("modelUrl={asset.viewerCanAccessFile ? (asset.modelPreviewUrl || asset.modelUrl || null) : null}"),
  "Marketplace 3D cards should generate still preview images from protected models only when the viewer has access",
);

assert(
  marketplaceSource.includes("setImageFailed(true);")
    && marketplaceSource.includes("setThumb(null);"),
  "Marketplace 3D previews should recover from broken preview images instead of leaving a broken image tag on screen",
);

console.log("marketplace3dPreview assertions passed");
