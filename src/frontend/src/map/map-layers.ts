import type { Feature, GeoJsonProperties, Geometry } from 'geojson';
import type { GeoJSONSource, Map as MapLibreMap } from 'maplibre-gl';
import { DAY_MAP_THEME, type MapVisualTheme } from './map-theme';

export type NotamSourceId = 'notam-shapes' | 'selected-shape';

/**
 * Configures NOTAM sources and layers on the MapLibre GL instance using the active Day/Night theme.
 * Safe to call repeatedly and guarded against unloaded styles.
 */
export function setupMapResources(
  map: MapLibreMap | null,
  theme: MapVisualTheme = DAY_MAP_THEME
): void {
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
        'fill-color': theme.notamFillColor,
        'fill-opacity': theme.notamFillOpacity,
        'fill-outline-color': theme.notamLineColor,
      },
    });

    map.addLayer({
      id: 'notam-line',
      type: 'line',
      source: 'notam-shapes',
      paint: {
        'line-color': theme.notamLineColor,
        'line-width': theme.notamLineWidth,
        'line-opacity': theme.notamLineOpacity,
      },
    });

    map.addLayer({
      id: 'selected-fill',
      type: 'fill',
      source: 'selected-shape',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'fill-color': theme.selectedFillColor,
        'fill-opacity': theme.selectedFillOpacity,
        'fill-outline-color': theme.selectedLineColor,
      },
    });

    map.addLayer({
      id: 'selected-line-highlight',
      type: 'line',
      source: 'selected-shape',
      paint: {
        'line-color': theme.selectedLineColor,
        'line-width': theme.selectedLineWidth,
        'line-opacity': theme.selectedLineOpacity,
      },
    });
  } else {
    applyMapLayerTheme(map, theme);
  }
}

/**
 * Dynamically updates paint properties of existing NOTAM layers when switching Day/Night themes.
 */
export function applyMapLayerTheme(map: MapLibreMap | null, theme: MapVisualTheme): void {
  if (!map || !map.getStyle()) return;

  if (map.getLayer('notam-fill')) {
    map.setPaintProperty('notam-fill', 'fill-color', theme.notamFillColor);
    map.setPaintProperty('notam-fill', 'fill-opacity', theme.notamFillOpacity);
    map.setPaintProperty('notam-fill', 'fill-outline-color', theme.notamLineColor);
  }
  if (map.getLayer('notam-line')) {
    map.setPaintProperty('notam-line', 'line-color', theme.notamLineColor);
    map.setPaintProperty('notam-line', 'line-width', theme.notamLineWidth);
    map.setPaintProperty('notam-line', 'line-opacity', theme.notamLineOpacity);
  }
  if (map.getLayer('selected-fill')) {
    map.setPaintProperty('selected-fill', 'fill-color', theme.selectedFillColor);
    map.setPaintProperty('selected-fill', 'fill-opacity', theme.selectedFillOpacity);
    map.setPaintProperty('selected-fill', 'fill-outline-color', theme.selectedLineColor);
  }
  if (map.getLayer('selected-line-highlight')) {
    map.setPaintProperty('selected-line-highlight', 'line-color', theme.selectedLineColor);
    map.setPaintProperty('selected-line-highlight', 'line-width', theme.selectedLineWidth);
    map.setPaintProperty('selected-line-highlight', 'line-opacity', theme.selectedLineOpacity);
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
