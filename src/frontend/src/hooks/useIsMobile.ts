import { useEffect, useState } from 'react';
import type { HudToolId } from './useHudState';

export const MOBILE_BREAKPOINT_PX = 768;

/**
 * Pure predicate matching the `< 768px` mobile layout breakpoint.
 */
export function isMobileViewportWidth(width: number): boolean {
  return width < MOBILE_BREAKPOINT_PX;
}

/**
 * Mobile opens directly onto an unobstructed map (`null`), while desktop opens
 * with the NOTAM Analyzer drawer ready.
 */
export function getInitialHudTool(viewportWidth: number): HudToolId | null {
  return isMobileViewportWidth(viewportWidth) ? null : 'notam';
}

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isMobileViewportWidth(window.innerWidth);
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;

    const mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`);
    const update = () => setIsMobile(mediaQuery.matches);
    update();

    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, []);

  return isMobile;
}
