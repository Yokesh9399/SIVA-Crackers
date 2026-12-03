import { useSyncExternalStore } from 'react';

/** True while the CSS media query matches (e.g. '(min-width: 640px)'); false where matchMedia is unavailable. */
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (callback) => {
      const mql = window.matchMedia?.(query);
      mql?.addEventListener('change', callback);
      return () => mql?.removeEventListener('change', callback);
    },
    () => window.matchMedia?.(query).matches ?? false,
    () => false,
  );
}
