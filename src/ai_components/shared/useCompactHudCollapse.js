import { useEffect, useState } from 'react';

const COMPACT_HUD_QUERY = '(max-width: 650px)';

function getIsCompactHud() {
  return typeof window !== 'undefined' && window.matchMedia(COMPACT_HUD_QUERY).matches;
}

export function useCompactHudCollapse() {
  const [isCompactHud, setIsCompactHud] = useState(getIsCompactHud);
  const [hudCollapsed, setHudCollapsed] = useState(getIsCompactHud);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const mediaQuery = window.matchMedia(COMPACT_HUD_QUERY);
    const syncState = (matches) => {
      setIsCompactHud(matches);
      setHudCollapsed((prev) => (matches ? prev || true : false));
    };

    syncState(mediaQuery.matches);

    const handleChange = (event) => {
      syncState(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return { isCompactHud, hudCollapsed, setHudCollapsed };
}
