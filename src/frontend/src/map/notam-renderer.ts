import type { Feature, GeoJsonProperties, Geometry } from 'geojson';
import type { LngLatLike, Map as MapLibreMap, Popup } from 'maplibre-gl';
import type { Coordinate, NotamItem } from '../types/notam';
import {
  createCircleFeature,
  getCombinedNotamBounds,
  getNotamAnchor,
  getNotamBounds,
} from '../utils/geo-utils';
import { DAY_MAP_THEME, type MapVisualTheme } from './map-theme';
import { setupMapResources, updateMapSource } from './map-layers';
import { addMarker, clearMarkers } from './map-markers';
import { showNotamMapPopup } from './notam-popup';
import { compareNotamSpecificity } from './notam-selection';

/**
 * Renders filtered NOTAM polygons/routes and interactive markers on the map
 * using Day/Night contrast-aware colors.
 */
export function renderNotamsOnMap(
  map: MapLibreMap,
  allNotams: readonly NotamItem[],
  filteredNotams: readonly NotamItem[],
  onSelectNotam: (notam: NotamItem, coord: Coordinate) => void,
  shouldFly: boolean,
  theme: MapVisualTheme = DAY_MAP_THEME
): void {
  setupMapResources(map, theme);
  clearMarkers('notam');
  clearMarkers('selection');

  const markerColor = theme.notamMarkerColor;
  const features: Feature<Geometry, GeoJsonProperties>[] = [];

  // Render largest outer polygons first so nested/smaller NOTAMs and routes draw cleanly on top
  const renderOrder = [...filteredNotams].sort((a, b) => compareNotamSpecificity(b, a));

  renderOrder.forEach((n) => {
    const first = n.coordinates[0];
    if (!first) return;
    const globalIdx = allNotams.indexOf(n);

    if (n.geometryType === 'RADIUS' && n.radius) {
      const feat = createCircleFeature(first.lon, first.lat, n.radius);
      feat.properties = { id: globalIdx };
      features.push(feat);
      addMarker(map, first.lat, first.lon, markerColor, () => onSelectNotam(n, first), 'notam');
    } else if (n.geometryType === 'AREA') {
      const coords = n.coordinates.map((c) => [c.lon, c.lat]);
      coords.push(coords[0]);
      features.push({
        type: 'Feature',
        properties: { id: globalIdx },
        geometry: { type: 'Polygon', coordinates: [coords] },
      });
      n.coordinates.forEach((coord) => {
        if (!coord.isGenerated) {
          addMarker(map, coord.lat, coord.lon, markerColor, () => onSelectNotam(n, coord), 'notam');
        }
      });
    } else if (n.geometryType === 'ROUTE') {
      const coords = n.coordinates.map((c) => [c.lon, c.lat]);
      features.push({
        type: 'Feature',
        properties: { id: globalIdx },
        geometry: { type: 'LineString', coordinates: coords },
      });
      const start = n.coordinates[0];
      addMarker(map, start.lat, start.lon, markerColor, () => onSelectNotam(n, start), 'notam');
      if (n.coordinates.length > 1) {
        const end = n.coordinates[n.coordinates.length - 1];
        addMarker(map, end.lat, end.lon, markerColor, () => onSelectNotam(n, end), 'notam');
      }
    } else {
      addMarker(map, first.lat, first.lon, markerColor, () => onSelectNotam(n, first), 'notam');
    }
  });

  updateMapSource(map, 'notam-shapes', features);
  updateMapSource(map, 'selected-shape', null);

  if (shouldFly && filteredNotams.length > 0) {
    const bounds = getCombinedNotamBounds(filteredNotams);
    if (bounds) {
      map.fitBounds(bounds, { padding: 80, maxZoom: 15, essential: true });
    }
  }
}

/**
 * Highlights the active NOTAM using the theme's selection amber, places selection markers,
 * fits bounds, and opens its popup.
 */
export function renderSelectedNotamOnMap(
  map: MapLibreMap,
  data: NotamItem,
  currentIndex: number,
  stackTotal: number,
  clickLngLat: LngLatLike | null,
  shouldFly: boolean,
  theme: MapVisualTheme = DAY_MAP_THEME
): Popup | null {
  let highlightFeat: Feature<Geometry, GeoJsonProperties> | null = null;

  if (data.geometryType === 'RADIUS' && data.radius && data.coordinates[0]) {
    highlightFeat = createCircleFeature(
      data.coordinates[0].lon,
      data.coordinates[0].lat,
      data.radius
    );
  } else if (data.geometryType === 'AREA' && data.coordinates.length > 0) {
    const pc = data.coordinates.map((c) => [c.lon, c.lat]);
    highlightFeat = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [[...pc, pc[0]]] },
    };
  } else if (data.geometryType === 'ROUTE' && data.coordinates.length > 0) {
    const rc = data.coordinates.map((c) => [c.lon, c.lat]);
    highlightFeat = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: rc },
    };
  }

  updateMapSource(map, 'selected-shape', highlightFeat);
  clearMarkers('selection');

  if (data.coordinates.length > 0) {
    data.coordinates.forEach((coord) => {
      if (!coord.isGenerated) {
        addMarker(map, coord.lat, coord.lon, theme.selectedMarkerColor, null, 'selection');
      }
    });

    if (shouldFly) {
      const bounds = getNotamBounds(data);
      if (bounds) {
        map.fitBounds(bounds, { padding: 100, maxZoom: 15, essential: true });
      }
    }
  }

  const popupCoord = clickLngLat || getNotamAnchor(data);
  return popupCoord ? showNotamMapPopup(map, data, popupCoord, currentIndex, stackTotal) : null;
}
