/**
 * Configures NOTAM sources and layers on the MapLibre GL instance.
 * Safe to call repeatedly and guarded against unloaded styles.
 * @param {Object} map - MapLibre GL Instance
 */
export function setupMapResources(map) {
    if (!map || !map.isStyleLoaded()) return;

    if (!map.getSource('notam-shapes')) {
        map.addSource('notam-shapes', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] }
        });

        map.addSource('selected-shape', {
            type: 'geojson',
            data: { type: 'FeatureCollection', features: [] }
        });

        // Fill Layer for general NOTAMs (Polygons only)
        map.addLayer({
            id: 'notam-fill',
            type: 'fill',
            source: 'notam-shapes',
            filter: ['==', ['geometry-type'], 'Polygon'],
            paint: {
                'fill-color': '#00bef0',
                'fill-opacity': 0.3,
                'fill-outline-color': '#00bef0'
            }
        });

        // Line Layer for general NOTAMs (Polygons border + Routes)
        map.addLayer({
            id: 'notam-line',
            type: 'line',
            source: 'notam-shapes',
            paint: {
                'line-color': '#00bef0',
                'line-width': 3.5,
                'line-opacity': 0.85
            }
        });

        // Fill Layer for Selection (Polygons only)
        map.addLayer({
            id: 'selected-fill',
            type: 'fill',
            source: 'selected-shape',
            filter: ['==', ['geometry-type'], 'Polygon'],
            paint: {
                'fill-color': '#ff9800',
                'fill-opacity': 0.45,
                'fill-outline-color': '#ff9800'
            }
        });

        // Line Layer for Selection (Highlight)
        map.addLayer({
            id: 'selected-line-highlight',
            type: 'line',
            source: 'selected-shape',
            paint: {
                'line-color': '#ff9800',
                'line-width': 5.5,
                'line-opacity': 1
            }
        });
    }
}

/**
 * Updates the GeoJSON information of a specific source.
 * @param {Object} map - MapLibre GL Instance
 * @param {string} sourceId - Source ID ('notam-shapes' or 'selected-shape')
 * @param {Array|Object|null} data - Features to set
 */
export function updateMapSource(map, sourceId, data) {
    if (!map || !map.isStyleLoaded()) return;
    const source = map.getSource(sourceId);
    if (!source) return;

    if (Array.isArray(data)) {
        source.setData({
            type: 'FeatureCollection',
            features: data
        });
    } else {
        source.setData({
            type: 'FeatureCollection',
            features: data ? [data] : []
        });
    }
}
