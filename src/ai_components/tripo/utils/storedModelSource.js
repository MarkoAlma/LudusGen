function normalizeApiBase(apiBase) {
  return String(apiBase || "").replace(/\/+$/g, "");
}

function isMarketplaceDownloadPath(pathname) {
  return /^\/api\/marketplace\/assets\/[^/]+\/download\/?$/.test(String(pathname || ""));
}

export function resolveLocalModelDownloadUrl(rawUrl, apiBase = "") {
  const value = String(rawUrl || "").trim();
  if (!value) return null;

  const base = normalizeApiBase(apiBase);
  if (value.startsWith("/api/") && isMarketplaceDownloadPath(value.split("?")[0])) {
    return `${base}${value}`;
  }

  try {
    const parsed = new URL(value);
    if (isMarketplaceDownloadPath(parsed.pathname)) return value;
  } catch {
    return null;
  }

  return null;
}

export function getTripoImportBridgeSourceKind(item, apiBase = "") {
  if (!item) return null;
  if (item.source === "trellis") return "trellis_bridge";
  if (
    item.mode === "marketplace" ||
    item.marketplaceAssetId ||
    item.params?.type === "marketplace_asset" ||
    item.params?.downloadOnly === true ||
    resolveLocalModelDownloadUrl(item.model_url || item.modelUrl || item.url, apiBase)
  ) {
    return "stored_model_bridge";
  }
  return null;
}

export function isMarketplaceHistoryModelSource(item, apiBase = "") {
  if (!item) return false;
  return Boolean(
    item.mode === "marketplace" ||
      item.marketplaceAssetId ||
      item.params?.mode === "marketplace" ||
      item.params?.type === "marketplace_asset" ||
      item.params?.downloadOnly === true ||
      resolveLocalModelDownloadUrl(item.model_url || item.modelUrl || item.url, apiBase),
  );
}

export function canAttemptStoredMarketplaceModelLoad(item, apiBase = "") {
  if (!isMarketplaceHistoryModelSource(item, apiBase)) return true;
  return Boolean(
    item.marketplaceLocked === true ||
      item.marketplacePurchaseId ||
      item.viewerCanAccessFile === true ||
      item.marketplaceOwned === true ||
      item.owned === true ||
      item.isOwner === true ||
      (Boolean(item.ownerId) && item.ownerId === item.userId),
  );
}
