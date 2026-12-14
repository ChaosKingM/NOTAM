import {
  Popup,
  type ExpressionSpecification,
  type Map as MapLibreMap,
  type MapMouseEvent,
} from 'maplibre-gl';
import type { BBox, KmlLayerEntry, KmlParsedResult } from '../types/kml';
import { escapeHtml, sanitizeHtml } from '../utils/sanitize';
import { DAY_MAP_THEME, type MapVisualTheme } from './map-theme';

const KML_COLOR_PALETTE = [
  '#a855f7', // Purple
  '#22c55e', // Emerald
  '#f43f5e', // Rose
  '#eab308', // Amber
  '#ec4899', // Pink
  '#14b8a6', // Teal
  '#f97316', // Orange
  '#6366f1', // Indigo
] as const;

let kmlLayersState: KmlLayerEntry[] = [];
let nextIdCounter = 1;
let colorCursor = 0;
let activeKmlPopup: Popup | null = null;

export function getKmlLayers(): KmlLayerEntry[] {
  return [...kmlLayersState];
}

export function getActiveKmlLayerIds(map?: MapLibreMap | null): string[] {
  const ids: string[] = [];
  for (const entry of kmlLayersState) {
    if (!entry.visible) continue;
    for (const layerId of entry.layerIds) {
      if (!map || map.getLayer(layerId)) {
        ids.push(layerId);
      }
    }
  }
  return ids;
}

export function closeKmlPopup(): void {
  if (activeKmlPopup) {
    activeKmlPopup.remove();
    activeKmlPopup = null;
  }
}

export function initKmlMapInteractions(): void {
  // Coordinated cleanly from map controller
}

export function handleKmlMapClick(map: MapLibreMap, e: MapMouseEvent): boolean {
  const activeIds = getActiveKmlLayerIds(map);
  if (activeIds.length === 0) {
    closeKmlPopup();
    return false;
  }

  const hits = map.queryRenderedFeatures(e.point, { layers: activeIds });
  if (hits.length === 0) {
    closeKmlPopup();
    return false;
  }

  const topFeature = hits[0];
  const props = (topFeature.properties || {}) as Record<string, unknown>;
  const layerEntry = kmlLayersState.find((item) =>
    item.layerIds.includes(topFeature.layer?.id || '')
  );

  const title =
    (typeof props.name === 'string' && props.name) || layerEntry?.fileName || 'KML Feature';
  const fileLabel = layerEntry?.fileName || '';
  const safeTitle = escapeHtml(title);
  const safeFile = escapeHtml(fileLabel);
  const safeDesc = props.description ? sanitizeHtml(props.description) : '';

  const html = `
    <div class="kml-popup">
      <div class="kml-popup-header">
        <span class="kml-popup-dot" style="background:${escapeHtml(layerEntry?.color || '#a855f7')}"></span>
        <strong>${safeTitle}</strong>
      </div>
      ${safeFile && safeFile !== safeTitle ? `<div class="kml-popup-source">${safeFile}</div>` : ''}
      ${safeDesc ? `<div class="kml-popup-desc">${safeDesc}</div>` : '<div class="kml-popup-empty">No description</div>'}
    </div>
  `;

  closeKmlPopup();
  activeKmlPopup = new Popup({
    closeButton: true,
    closeOnClick: true,
    maxWidth: '320px',
  })
    .setLngLat(e.lngLat)
    .setHTML(html)
    .addTo(map);

  return true;
}

function attachEntryToMap(
  map: MapLibreMap,
  entry: KmlLayerEntry,
  theme: MapVisualTheme = DAY_MAP_THEME
): void {
  if (!map || !map.getStyle()) return;

  for (const layerId of entry.layerIds) {
    if (map.getLayer(layerId)) map.removeLayer(layerId);
  }
  if (map.getSource(entry.sourceId)) {
    map.removeSource(entry.sourceId);
  }

  map.addSource(entry.sourceId, {
    type: 'geojson',
    data: entry.geojson,
  });

  const [fillLayerId, outlineLayerId, lineLayerId, pointLayerId] = entry.layerIds;
  const visibility = entry.visible ? 'visible' : 'none';

  const fillColorExpr: ExpressionSpecification = [
    'case',
    ['all', ['has', 'fill'], ['!=', ['get', 'fill'], '']],
    ['get', 'fill'],
    entry.color,
  ];
  const fillOpacityExpr: ExpressionSpecification = [
    'case',
    ['has', 'fill-opacity'],
    ['to-number', ['get', 'fill-opacity'], 0.3],
    0.3,
  ];
  const strokeColorExpr: ExpressionSpecification = [
    'case',
    ['all', ['has', 'stroke'], ['!=', ['get', 'stroke'], '']],
    ['get', 'stroke'],
    entry.color,
  ];
  const strokeOpacityExpr: ExpressionSpecification = [
    'case',
    ['has', 'stroke-opacity'],
    ['to-number', ['get', 'stroke-opacity'], 0.9],
    0.9,
  ];
  const polyOutlineWidthExpr: ExpressionSpecification = [
    'case',
    ['has', 'stroke-width'],
    ['to-number', ['get', 'stroke-width'], theme.kmlPolygonOutlineWidth],
    theme.kmlPolygonOutlineWidth,
  ];
  const lineWidthExpr: ExpressionSpecification = [
    'case',
    ['has', 'stroke-width'],
    ['to-number', ['get', 'stroke-width'], 3],
    3,
  ];
  const pointColorExpr: ExpressionSpecification = [
    'case',
    ['all', ['has', 'marker-color'], ['!=', ['get', 'marker-color'], '']],
    ['get', 'marker-color'],
    ['all', ['has', 'stroke'], ['!=', ['get', 'stroke'], '']],
    ['get', 'stroke'],
    entry.color,
  ];

  map.addLayer({
    id: fillLayerId,
    type: 'fill',
    source: entry.sourceId,
    filter: ['==', ['geometry-type'], 'Polygon'],
    layout: { visibility },
    paint: {
      'fill-color': fillColorExpr,
      'fill-opacity': fillOpacityExpr,
    },
  });

  map.addLayer({
    id: outlineLayerId,
    type: 'line',
    source: entry.sourceId,
    filter: ['==', ['geometry-type'], 'Polygon'],
    layout: { visibility },
    paint: {
      'line-color': strokeColorExpr,
      'line-width': polyOutlineWidthExpr,
      'line-opacity': strokeOpacityExpr,
    },
  });

  map.addLayer({
    id: lineLayerId,
    type: 'line',
    source: entry.sourceId,
    filter: ['==', ['geometry-type'], 'LineString'],
    layout: { visibility },
    paint: {
      'line-color': strokeColorExpr,
      'line-width': lineWidthExpr,
      'line-opacity': strokeOpacityExpr,
    },
  });

  map.addLayer({
    id: pointLayerId,
    type: 'circle',
    source: entry.sourceId,
    filter: ['==', ['geometry-type'], 'Point'],
    layout: { visibility },
    paint: {
      'circle-color': pointColorExpr,
      'circle-radius': 6,
      'circle-stroke-width': 1.5,
      'circle-stroke-color': theme.kmlPointStrokeColor,
      'circle-opacity': 0.95,
    },
  });
}

export function addKmlLayers(
  map: MapLibreMap,
  parsedResults: readonly KmlParsedResult[],
  theme: MapVisualTheme = DAY_MAP_THEME
): KmlLayerEntry[] {
  const added: KmlLayerEntry[] = [];

  for (const item of parsedResults) {
    const id = `kml-${nextIdCounter++}`;
    const sourceId = `kml-source-${id}`;
    const layerIds: [string, string, string, string] = [
      `${id}-poly-fill`,
      `${id}-poly-outline`,
      `${id}-line`,
      `${id}-point`,
    ];
    const color = KML_COLOR_PALETTE[colorCursor % KML_COLOR_PALETTE.length];
    colorCursor += 1;

    const entry: KmlLayerEntry = {
      id,
      fileName: item.fileName,
      sourceId,
      layerIds,
      color,
      visible: true,
      bbox: item.bbox || null,
      warning:
        Array.isArray(item.warnings) && item.warnings.length > 0 ? item.warnings.join(' ') : null,
      featureCount: item.featureCount || item.geojson?.features?.length || 0,
      geojson: item.geojson,
    };

    kmlLayersState.push(entry);
    attachEntryToMap(map, entry, theme);
    added.push(entry);
  }

  fitMapToBboxes(
    map,
    added.map((a) => a.bbox).filter((b): b is BBox => b !== null)
  );
  return added;
}

export function rehydrateKmlLayers(
  map: MapLibreMap,
  theme: MapVisualTheme = DAY_MAP_THEME
): void {
  for (const entry of kmlLayersState) {
    attachEntryToMap(map, entry, theme);
  }
}

export function toggleKmlLayerVisibility(map: MapLibreMap, id: string): boolean | null {
  const index = kmlLayersState.findIndex((item) => item.id === id);
  if (index === -1) return null;

  const current = kmlLayersState[index];
  const nextVisible = !current.visible;
  const updated: KmlLayerEntry = { ...current, visible: nextVisible };
  kmlLayersState[index] = updated;

  const visibility = nextVisible ? 'visible' : 'none';
  for (const layerId of updated.layerIds) {
    if (map.getLayer(layerId)) {
      map.setLayoutProperty(layerId, 'visibility', visibility);
    }
  }

  if (!nextVisible) {
    closeKmlPopup();
  }

  return nextVisible;
}

export function focusKmlLayer(map: MapLibreMap, id: string): boolean {
  const entry = kmlLayersState.find((item) => item.id === id);
  if (!entry || !entry.bbox) return false;

  fitMapToBboxes(map, [entry.bbox]);
  return true;
}

export function removeKmlLayer(map: MapLibreMap, id: string): boolean {
  const index = kmlLayersState.findIndex((item) => item.id === id);
  if (index === -1) return false;

  const entry = kmlLayersState[index];
  closeKmlPopup();

  for (const layerId of entry.layerIds) {
    if (map.getLayer(layerId)) {
      map.removeLayer(layerId);
    }
  }

  if (map.getSource(entry.sourceId)) {
    map.removeSource(entry.sourceId);
  }

  kmlLayersState.splice(index, 1);
  return true;
}

export function clearAllKmlLayers(map: MapLibreMap): void {
  closeKmlPopup();

  for (const entry of kmlLayersState) {
    for (const layerId of entry.layerIds) {
      if (map.getLayer(layerId)) {
        map.removeLayer(layerId);
      }
    }
    if (map.getSource(entry.sourceId)) {
      map.removeSource(entry.sourceId);
    }
  }

  kmlLayersState = [];
  colorCursor = 0;
}

export function fitMapToBboxes(map: MapLibreMap, bboxes: readonly BBox[]): void {
  if (!bboxes || bboxes.length === 0) return;

  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  for (const [bMinLon, bMinLat, bMaxLon, bMaxLat] of bboxes) {
    if (bMinLon < minLon) minLon = bMinLon;
    if (bMinLat < minLat) minLat = bMinLat;
    if (bMaxLon > maxLon) maxLon = bMaxLon;
    if (bMaxLat > maxLat) maxLat = bMaxLat;
  }

  if (!Number.isFinite(minLon)) return;

  if (minLon === maxLon && minLat === maxLat) {
    const pad = 0.01;
    minLon -= pad;
    maxLon += pad;
    minLat -= pad;
    maxLat += pad;
  }

  map.fitBounds(
    [
      [minLon, minLat],
      [maxLon, maxLat],
    ],
    { padding: 80, maxZoom: 15, essential: true }
  );
}
