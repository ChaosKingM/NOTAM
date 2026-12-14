import type { RefObject } from 'react';

interface MapCanvasProps {
  containerRef: RefObject<HTMLDivElement | null>;
}

export function MapCanvas({ containerRef }: MapCanvasProps) {
  return (
    <main id="map-viewport" className="absolute inset-0">
      <div ref={containerRef} id="map" className="h-full w-full" />
    </main>
  );
}
