/**
 * Manages markers on the map grouped by category ('notam', 'selection', 'manual')
 * so clearing one group never leaks popups or accidentally wipes another group.
 */
const markerGroups = {
    notam: [],
    selection: [],
    manual: []
};

/**
 * Clears markers belonging to a specific group (default 'notam') or all groups ('all').
 * Also removes any active hover popups to prevent orphaned tooltips.
 * @param {'notam'|'selection'|'manual'|'all'} group
 */
export function clearMarkers(group = 'notam') {
    const groupsToClear = group === 'all' ? Object.keys(markerGroups) : [group];
    for (const g of groupsToClear) {
        if (!markerGroups[g]) continue;
        markerGroups[g].forEach(({ marker, popup }) => {
            popup.remove();
            marker.remove();
        });
        markerGroups[g] = [];
    }
}

/**
 * Creates a new marker and adds it to the map with a hover coordinate tooltip.
 * @param {Object} map - MapLibre GL Instance
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} color - Hexadecimal marker color
 * @param {Function|null} onClick - Callback for click event
 * @param {'notam'|'selection'|'manual'} group - Marker tracking group
 * @returns {Object} Created marker
 */
export function addMarker(map, lat, lon, color = '#00bef0', onClick = null, group = 'notam') {
    const marker = new maplibregl.Marker({ color })
        .setLngLat([lon, lat])
        .addTo(map);

    const popup = new maplibregl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 25,
        className: 'marker-popup'
    }).setHTML(`<strong>Coord:</strong> ${lat.toFixed(4)}, ${lon.toFixed(4)}`);

    const el = marker.getElement();
    el.style.cursor = 'pointer';

    el.addEventListener('mouseenter', () => popup.setLngLat([lon, lat]).addTo(map));
    el.addEventListener('mouseleave', () => popup.remove());
    el.addEventListener('click', () => popup.remove());

    if (onClick) {
        el.addEventListener('click', (e) => {
            e.stopPropagation();
            onClick(e);
        });
    }

    if (!markerGroups[group]) markerGroups[group] = [];
    markerGroups[group].push({ marker, popup });

    return marker;
}
