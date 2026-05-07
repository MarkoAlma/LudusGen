const VIEWER_POPOVER_ROOT_SELECTOR = "[data-viewer-popover-root]";

function getFallbackBounds(preferredWidth) {
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth || preferredWidth + 24 : preferredWidth + 24;
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight || 640 : 640;

  return {
    top: 0,
    left: 0,
    right: viewportWidth,
    bottom: viewportHeight,
  };
}

function getBoundsRect(containerEl, preferredWidth) {
  const rootEl = containerEl?.closest?.(VIEWER_POPOVER_ROOT_SELECTOR);
  return rootEl?.getBoundingClientRect?.() ?? getFallbackBounds(preferredWidth);
}

export function getAnchoredPopoverStyle(
  containerEl,
  panelEl,
  {
    preferredWidth = 240,
    align = "end",
    margin = 12,
    gap = 8,
    minHeight = 120,
  } = {},
) {
  if (!containerEl || !panelEl || typeof window === "undefined") {
    return {
      top: `calc(100% + ${gap}px)`,
      bottom: "auto",
      left: "auto",
      right: 0,
      width: `min(${preferredWidth}px, calc(100vw - ${margin * 2}px))`,
      maxHeight: `calc(100vh - ${margin * 2}px)`,
    };
  }

  const boundsRect = getBoundsRect(containerEl, preferredWidth);
  const boundsWidth = Math.max(preferredWidth, boundsRect.right - boundsRect.left);
  const boundsHeight = Math.max(minHeight, boundsRect.bottom - boundsRect.top);
  const width = Math.min(preferredWidth, Math.max(0, boundsWidth - margin * 2));
  const containerRect = containerEl.getBoundingClientRect();
  const measuredWidth = Math.min(panelEl.offsetWidth || width, width);
  const maxAvailableHeight = Math.max(0, boundsHeight - margin * 2);
  const measuredHeight = Math.min(panelEl.offsetHeight || maxAvailableHeight || 320, maxAvailableHeight || Number.MAX_SAFE_INTEGER);

  let left = align === "start" ? containerRect.left : containerRect.right - measuredWidth;
  left = Math.min(left, boundsRect.right - measuredWidth - margin);
  left = Math.max(boundsRect.left + margin, left);

  const spaceBelow = Math.max(0, boundsRect.bottom - containerRect.bottom - margin - gap);
  const spaceAbove = Math.max(0, containerRect.top - boundsRect.top - margin - gap);
  const shouldOpenUp = measuredHeight > spaceBelow && spaceAbove >= spaceBelow;
  const targetSpace = shouldOpenUp ? spaceAbove : spaceBelow;
  const floorHeight = Math.min(maxAvailableHeight, minHeight);
  const resolvedHeight = Math.max(floorHeight, Math.min(maxAvailableHeight, targetSpace));

  return {
    top: shouldOpenUp ? "auto" : `calc(100% + ${gap}px)`,
    bottom: shouldOpenUp ? `calc(100% + ${gap}px)` : "auto",
    left: `${left - containerRect.left}px`,
    right: "auto",
    width: `${width}px`,
    maxHeight: `${resolvedHeight}px`,
  };
}
