import { API_BASE } from "../../config.js";

const IMAGE_THUMB_CACHE_VERSION = "tripo-image-thumb-v1";

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function isImageHistoryItem(item) {
  const hasOnlyImagePreview =
    !item?.model_url &&
    (
      Array.isArray(item?.previewImageUrls) ||
      Array.isArray(item?.preview_image_urls) ||
      Boolean(item?.previewImageUrl) ||
      Boolean(item?.preview_image_url)
    );

  return Boolean(
    item?.kind === "images" ||
    item?.params?.assetKind === "images" ||
    item?.params?.type === "generate_multiview_image" ||
    item?.params?.type === "edit_multiview_image" ||
    item?.type === "generate_multiview_image" ||
    item?.type === "edit_multiview_image" ||
    Array.isArray(item?.image_urls) ||
    hasOnlyImagePreview
  );
}

export function getHistoryImageUrls(item) {
  if (!item) return [];
  const candidates = Array.isArray(item.image_urls) && item.image_urls.length > 0
    ? item.image_urls
    : Array.isArray(item.previewImageUrls) && item.previewImageUrls.length > 0
      ? item.previewImageUrls
      : Array.isArray(item.preview_image_urls) && item.preview_image_urls.length > 0
        ? item.preview_image_urls
        : item.previewImageUrl
          ? [item.previewImageUrl]
          : item.preview_image_url
            ? [item.preview_image_url]
            : [];
  return candidates.filter(Boolean);
}

function extractUrlFromNode(node) {
  if (!node) return null;
  if (typeof node === "string") return node;
  if (Array.isArray(node)) {
    for (const item of node) {
      const url = extractUrlFromNode(item);
      if (url) return url;
    }
    return null;
  }
  if (typeof node !== "object") return null;

  return (
    node.url ??
    node.image_url ??
    node.rendered_image_url ??
    node.preview_url ??
    node.file_url ??
    node.href ??
    null
  );
}

function normalizePreviewUrl(url) {
  if (!url) return null;
  const value = String(url);
  return value.startsWith("/api/") ? `${String(API_BASE).replace(/\/$/, "")}${value}` : value;
}

export function extractTripoPreviewImageUrls(payload) {
  if (!payload) return [];

  const directUrls = [
    ...(Array.isArray(payload.image_urls) ? payload.image_urls : []),
    ...(Array.isArray(payload.previewImageUrls) ? payload.previewImageUrls : []),
    ...(Array.isArray(payload.preview_image_urls) ? payload.preview_image_urls : []),
    ...(payload.previewImageUrl ? [payload.previewImageUrl] : []),
    ...(payload.preview_image_url ? [payload.preview_image_url] : []),
    ...(payload.rendered_image ? [extractUrlFromNode(payload.rendered_image)].filter(Boolean) : []),
    ...(payload.rendered_images ? [extractUrlFromNode(payload.rendered_images)].filter(Boolean) : []),
    ...(payload.preview_image ? [extractUrlFromNode(payload.preview_image)].filter(Boolean) : []),
    ...(payload.preview_images ? [extractUrlFromNode(payload.preview_images)].filter(Boolean) : []),
  ].filter(Boolean);

  const out = payload.output ?? payload.rawOutput ?? {};
  const candidates = [
    out.rendered_image,
    out.rendered_images,
    out.preview_image,
    out.preview_images,
    out.image,
    out.images,
    out.generated_image,
    out.generated_images,
    out.multiview_images,
    out.views,
  ];

  const derivedUrls = [];
  for (const candidate of candidates) {
    if (!candidate) continue;
    if (Array.isArray(candidate)) {
      candidate.forEach((item) => {
        const url = extractUrlFromNode(item);
        if (url) derivedUrls.push(url);
      });
      continue;
    }
    const url = extractUrlFromNode(candidate);
    if (url) derivedUrls.push(url);
  }

  return [...new Set([...directUrls, ...derivedUrls].map(normalizePreviewUrl).filter(Boolean))];
}

export function getModelPreviewImageUrl(item) {
  if (!item) return null;
  const urls = extractTripoPreviewImageUrls(item);
  return urls[0] ?? null;
}

export function getImageHistoryThumbCacheKey(item) {
  const taskKey = item?.taskId || item?.id || getHistoryImageUrls(item).join("|");
  return taskKey ? `${taskKey}#${IMAGE_THUMB_CACHE_VERSION}` : null;
}

export function getCachedImageHistoryThumb(item) {
  const key = getImageHistoryThumbCacheKey(item);
  return key ? safeStorageGet(key) : null;
}
