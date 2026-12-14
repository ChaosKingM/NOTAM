import { Marker, Popup, type Map as MapLibreMap } from 'maplibre-gl';

export type MarkerGroup = 'notam' | 'selection' | 'manual';

interface TrackedMarker {
  id?: string;
  marker: Marker;
  popup: Popup;
}

const markerGroups: Record<MarkerGroup, TrackedMarker[]> = {
  notam: [],
  selection: [],
  manual: [],
};

/**
 * Clears markers belonging to a specific group (default 'notam') or all groups ('all').
 */
export function clearMarkers(group: MarkerGroup | 'all' = 'notam'): void {
  const groupsToClear: MarkerGroup[] =
    group === 'all' ? (['notam', 'selection', 'manual'] as const).slice() : [group];

  for (const g of groupsToClear) {
    markerGroups[g].forEach(({ marker, popup }) => {
      popup.remove();
      marker.remove();
    });
    markerGroups[g] = [];
  }
}

/**
 * Removes every tracked marker matching a given ID across marker groups.
 */
export function removeMarkerById(id: string): boolean {
  let removedAny = false;
  for (const group of ['manual', 'notam', 'selection'] as const) {
    const remaining: TrackedMarker[] = [];
    for (const item of markerGroups[group]) {
      if (item.id === id) {
        item.popup.remove();
        item.marker.remove();
        removedAny = true;
      } else {
        remaining.push(item);
      }
    }
    markerGroups[group] = remaining;
  }
  return removedAny;
}

/**
 * Creates a new marker and adds it to the map with a hover coordinate tooltip.
 */
export function addMarker(
  map: MapLibreMap,
  lat: number,
  lon: number,
  color = '#00bef0',
  onClick: ((e: MouseEvent) => void) | null = null,
  group: MarkerGroup = 'notam',
  id?: string
): Marker {
  const marker = new Marker({ color }).setLngLat([lon, lat]).addTo(map);

  const popup = new Popup({
    closeButton: false,
    closeOnClick: false,
    offset: 25,
    className: 'marker-popup',
  }).setHTML(`<strong>Coord:</strong> ${lat.toFixed(4)}, ${lon.toFixed(4)}`);

  const el = marker.getElement();
  el.style.cursor = 'pointer';

  el.addEventListener('mouseenter', () => popup.setLngLat([lon, lat]).addTo(map));
  el.addEventListener('mouseleave', () => popup.remove());
  el.addEventListener('click', () => popup.remove());

  if (onClick) {
    el.addEventListener('click', (e: MouseEvent) => {
      e.stopPropagation();
      onClick(e);
    });
  }

  markerGroups[group].push({ id, marker, popup });
  return marker;
}
