import type { Feature, GeoJsonProperties, Geometry } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';

export type NotamSourceId = 'notam-shapes' | 'selected-shape';

/**
 * Configures NOTAM sources and layers on the MapLibre GL instance.
 * Safe to call repeatedly and guarded against unloaded styles.
 */
export function setupMapResources(map: MapLibreMap | null): void {
  if (!map || !map.getStyle()) return;

  if (!map.getSource('notam-shapes')) {
    map.addSource('notam-shapes', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.addSource('selected-shape', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    });

    map.addLayer({
      id: 'notam-fill',
      type: 'fill',
      source: 'notam-shapes',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'fill-color': '#00bef0',
        'fill-opacity': 0.3,
        'fill-outline-color': '#00bef0',
      },
    });

    map.addLayer({
      id: 'notam-line',
      type: 'line',
      source: 'notam-shapes',
      paint: {
        'line-color': '#00bef0',
        'line-width': 3.5,
        'line-opacity': 0.85,
      },
    });

    map.addLayer({
      id: 'selected-fill',
      type: 'fill',
      source: 'selected-shape',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'fill-color': '#ff9800',
        'fill-opacity': 0.45,
        'fill-outline-color': '#ff9800',
      },
    });

    map.addLayer({
      id: 'selected-line-highlight',
      type: 'line',
      source: 'selected-shape',
      paint: {
        'line-color': '#ff9800',
        'line-width': 5.5,
        'line-opacity': 1,
      },
    });
  }
}

/**
 * Updates the GeoJSON information of a specific source.
 */
export function updateMapSource(
  map: MapLibreMap | null,
  sourceId: NotamSourceId,
  data: Feature<Geometry, GeoJsonProperties>[] | Feature<Geometry, GeoJsonProperties> | null
): void {
  if (!map) return;
  const source = map.getSource(sourceId) as GeoJSONSource | undefined;
  if (!source) return;

  if (Array.isArray(data)) {
    source.setData({
      type: 'FeatureCollection',
      features: data,
    });
  } else {
    source.setData({
      type: 'FeatureCollection',
      features: data ? [data] : [],
    });
  }
}
