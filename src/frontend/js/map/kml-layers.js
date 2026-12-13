import { escapeHtml, sanitizeHtml } from '../utils/sanitize.js';

const KML_COLOR_PALETTE = [
    '#a855f7', // Purple
    '#22c55e', // Emerald
    '#f43f5e', // Rose
    '#eab308', // Amber
    '#ec4899', // Pink
    '#14b8a6', // Teal
    '#f97316', // Orange
    '#6366f1'  // Indigo
];

let kmlLayersState = [];
let nextIdCounter = 1;
let colorCursor = 0;
let activeKmlPopup = null;

/**
 * Returns a shallow copy of currently stacked KML/KMZ layers.
 */
export function getKmlLayers() {
    return [...kmlLayersState];
}

/**
 * Returns all currently active MapLibre layer IDs belonging to stacked KML/KMZ files.
 */
export function getActiveKmlLayerIds(map) {
    const ids = [];
    for (const entry of kmlLayersState) {
        for (const layerId of entry.layerIds) {
            if (!map || map.getLayer(layerId)) {
                ids.push(layerId);
            }
        }
    }
    return ids;
}

/**
 * Closes any currently open KML feature popup.
 */
export function closeKmlPopup() {
    if (activeKmlPopup) {
        activeKmlPopup.remove();
        activeKmlPopup = null;
    }
}

/**
 * Placeholder hook for standalone KML interaction initialization.
 * Pointer cursor and clicks are coordinated via single shared map listeners in map.js
 * to avoid duplicate queryRenderedFeatures calls or listener leaks.
 */
export function initKmlMapInteractions() {
    // Coordinated cleanly from map.js
}

/**
 * Queries stacked KML layers at a map click point.
 * Returns true if a KML feature was clicked and handled (popup shown), false otherwise.
 */
export function handleKmlMapClick(map, e) {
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
    const props = topFeature.properties || {};
    const layerEntry = kmlLayersState.find((item) => item.layerIds.includes(topFeature.layer?.id));

    const title = props.name || layerEntry?.fileName || 'KML Feature';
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
    activeKmlPopup = new maplibregl.Popup({
        closeButton: true,
        closeOnClick: true,
        maxWidth: '320px'
    })
        .setLngLat(e.lngLat)
        .setHTML(html)
        .addTo(map);

    return true;
}

/**
 * Adds a single layer entry's isolated source and geometry-typed sublayers to MapLibre.
 */
function attachEntryToMap(map, entry) {
    if (!map || !map.getStyle()) return;

    // Ensure clean state before re-adding (safe during style switches)
    for (const layerId of entry.layerIds) {
        if (map.getLayer(layerId)) map.removeLayer(layerId);
    }
    if (map.getSource(entry.sourceId)) {
        map.removeSource(entry.sourceId);
    }

    map.addSource(entry.sourceId, {
        type: 'geojson',
        data: entry.geojson
    });

    const [fillLayerId, outlineLayerId, lineLayerId, pointLayerId] = entry.layerIds;

    const fillColorExpr = [
        'case',
        ['all', ['has', 'fill'], ['!=', ['get', 'fill'], '']],
        ['get', 'fill'],
        entry.color
    ];
    const fillOpacityExpr = [
        'case',
        ['has', 'fill-opacity'],
        ['to-number', ['get', 'fill-opacity'], 0.3],
        0.3
    ];
    const strokeColorExpr = [
        'case',
        ['all', ['has', 'stroke'], ['!=', ['get', 'stroke'], '']],
        ['get', 'stroke'],
        entry.color
    ];
    const strokeOpacityExpr = [
        'case',
        ['has', 'stroke-opacity'],
        ['to-number', ['get', 'stroke-opacity'], 0.9],
        0.9
    ];
    const polyOutlineWidthExpr = [
        'case',
        ['has', 'stroke-width'],
        ['to-number', ['get', 'stroke-width'], 2],
        2
    ];
    const lineWidthExpr = [
        'case',
        ['has', 'stroke-width'],
        ['to-number', ['get', 'stroke-width'], 3],
        3
    ];
    const pointColorExpr = [
        'case',
        ['all', ['has', 'marker-color'], ['!=', ['get', 'marker-color'], '']],
        ['get', 'marker-color'],
        ['all', ['has', 'stroke'], ['!=', ['get', 'stroke'], '']],
        ['get', 'stroke'],
        entry.color
    ];

    // Polygons: semi-transparent fill
    map.addLayer({
        id: fillLayerId,
        type: 'fill',
        source: entry.sourceId,
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
            'fill-color': fillColorExpr,
            'fill-opacity': fillOpacityExpr
        }
    });

    // Polygons: border outline
    map.addLayer({
        id: outlineLayerId,
        type: 'line',
        source: entry.sourceId,
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
            'line-color': strokeColorExpr,
            'line-width': polyOutlineWidthExpr,
            'line-opacity': strokeOpacityExpr
        }
    });

    // Lines: LineString / MultiLineString
    map.addLayer({
        id: lineLayerId,
        type: 'line',
        source: entry.sourceId,
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: {
            'line-color': strokeColorExpr,
            'line-width': lineWidthExpr,
            'line-opacity': strokeOpacityExpr
        }
    });

    // Points: Point / MultiPoint
    map.addLayer({
        id: pointLayerId,
        type: 'circle',
        source: entry.sourceId,
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
            'circle-color': pointColorExpr,
            'circle-radius': 6,
            'circle-stroke-width': 1.5,
            'circle-stroke-color': '#ffffff',
            'circle-opacity': 0.95
        }
    });
}

/**
 * Adds one or more parsed KML/KMZ layer payloads onto the map without removing existing ones,
 * and fits the map viewport to the combined bounding box of the newly imported files.
 *
 * @param {Object} map - MapLibre GL instance
 * @param {Array} parsedResults - Parsed KML results from server or client fallback
 * @returns {Array} Newly created layer records
 */
export function addKmlLayers(map, parsedResults) {
    const added = [];

    for (const item of parsedResults) {
        const id = `kml-${nextIdCounter++}`;
        const sourceId = `kml-source-${id}`;
        const layerIds = [
            `${id}-poly-fill`,
            `${id}-poly-outline`,
            `${id}-line`,
            `${id}-point`
        ];
        const color = KML_COLOR_PALETTE[colorCursor % KML_COLOR_PALETTE.length];
        colorCursor += 1;

        const entry = {
            id,
            fileName: item.fileName,
            sourceId,
            layerIds,
            color,
            bbox: item.bbox || null,
            warning: Array.isArray(item.warnings) && item.warnings.length > 0 ? item.warnings.join(' ') : null,
            featureCount: item.featureCount || item.geojson?.features?.length || 0,
            geojson: item.geojson
        };

        kmlLayersState.push(entry);
        attachEntryToMap(map, entry);
        added.push(entry);
    }

    fitMapToBboxes(map, added.map((a) => a.bbox).filter(Boolean));
    return added;
}

/**
 * Re-attaches all active stacked KML/KMZ layers after a MapLibre style switch (OSM <-> Satellite).
 */
export function rehydrateKmlLayers(map) {
    for (const entry of kmlLayersState) {
        attachEntryToMap(map, entry);
    }
}

/**
 * Removes a single stacked KML/KMZ layer cleanly:
 * 1. Closes any open popup.
 * 2. Removes all sublayers first, then its isolated source.
 * 3. Removes the record from state without affecting other stacked layers.
 */
export function removeKmlLayer(map, id) {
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

/**
 * Removes all stacked KML/KMZ layers and sources cleanly and closes any open popup.
 */
export function clearAllKmlLayers(map) {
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

/**
 * Fits the MapLibre viewport to the combined bounding box of one or more [minLon, minLat, maxLon, maxLat] arrays.
 */
function fitMapToBboxes(map, bboxes) {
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
            [maxLon, maxLat]
        ],
        { padding: 80, maxZoom: 15, essential: true }
    );
}
