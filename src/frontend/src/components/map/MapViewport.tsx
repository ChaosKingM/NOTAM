import { memo, type RefObject } from 'react';
import type { MapThemeMode } from '../../map/map-theme';

interface MapViewportProps {
  containerRef: RefObject<HTMLDivElement | null>;
  themeMode: MapThemeMode;
}

/**
 * Isolated full-viewport MapLibre GL container.
 * Memoized so HUD state transitions never re-render the WebGL mount node.
 */
export const MapViewport = memo(function MapViewport({
  containerRef,
  themeMode,
}: MapViewportProps) {
  return (
    <main
      id="map-viewport"
      data-map-theme={themeMode}
      className="absolute inset-0 h-full w-full overflow-hidden"
    >
      <div ref={containerRef} id="map" className="h-full w-full" />
    </main>
  );
});
