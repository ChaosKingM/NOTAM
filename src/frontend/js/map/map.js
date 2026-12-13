import { MAPTILER_API_KEY } from '../config.js';
import { analyzeNotam, matchesAltitudeFilter } from '../parser/notam-parser.js';
import {
    ui,
    initUIEventListeners,
    updateSidebarInfo,
    showCopyFeedback,
    updateAltitudeFilterLabels,
    updateFilterMatchCount,
    renderKmlLayerList,
    setKmlStatus
} from '../ui/ui-controller.js';
import { setupMapResources, updateMapSource } from './map-layers.js';
import { addMarker, clearMarkers } from './map-markers.js';
import {
    initKmlMapInteractions,
    handleKmlMapClick,
    addKmlLayers,
    removeKmlLayer,
    clearAllKmlLayers,
    rehydrateKmlLayers,
    getKmlLayers,
    closeKmlPopup,
    getActiveKmlLayerIds
} from './kml-layers.js';
import { parseKmlFiles } from '../utils/kml-client.js';
import { escapeHtml } from '../utils/sanitize.js';
import {
    createCircleFeature,
    getNotamBounds,
    getCombinedNotamBounds,
    getNotamAnchor
} from '../utils/geo-utils.js';

/**
 * Encapsulated module state (no window globals)
 */
let allNotams = [];
let selectedNotamStack = [];
let currentStackIndex = 0;
let activeNotamPopup = null;
let isSatellite = false;
let isStyleReady = false;

const getMapStyleUrl = (styleName) =>
    `https://api.maptiler.com/maps/${styleName}/style.json?key=${encodeURIComponent((MAPTILER_API_KEY || '').trim())}`;

function closeNotamPopup() {
    if (activeNotamPopup) {
        activeNotamPopup.remove();
        activeNotamPopup = null;
    }
}

function showNotamPopup(map, data, lngLat, currentIdx, stackTotal) {
    closeNotamPopup();
    if (!data || !lngLat) return;

    const title = data.notamId || data.geometryType || 'NOTAM';
    const altText = (data.altitudes || []).join(' / ') || 'N/A';
    const dateText = (data.dates || []).join(' – ') || 'N/A';
    const rawText = data.fullRaw || data.raw || '';
    const preview = rawText.length > 260 ? `${rawText.slice(0, 260)}…` : rawText;

    const stackBadge =
        stackTotal > 1 ? `<span class="notam-popup-stack">${currentIdx + 1} / ${stackTotal}</span>` : '';

    const html = `
        <div class="notam-popup">
            <div class="notam-popup-header">
                <strong>${escapeHtml(title)}</strong>
                <span>(${escapeHtml(data.geometryType)})</span>
                ${stackBadge}
            </div>
            <div class="notam-popup-meta">
                <div><strong>Alt:</strong> ${escapeHtml(altText)}</div>
                <div><strong>Dates:</strong> ${escapeHtml(dateText)}</div>
            </div>
            <pre class="notam-popup-raw">${escapeHtml(preview)}</pre>
        </div>
    `;

    activeNotamPopup = new maplibregl.Popup({
        closeButton: true,
        closeOnClick: false,
        maxWidth: '340px'
    })
        .setLngLat(lngLat)
        .setHTML(html)
        .addTo(map);
}

/**
 * Main initialization
 */
document.addEventListener('DOMContentLoaded', function () {
    if (!MAPTILER_API_KEY) {
        console.warn(
            'MAPTILER_API_KEY is not configured. Create a .env file locally or set the MAPTILER_API_KEY GitHub Actions secret.'
        );
    }

    initUIEventListeners();

    const map = new maplibregl.Map({
        container: 'map',
        zoom: 3,
        center: [-98, 39],
        style: getMapStyleUrl('basic')
    });

    map.addControl(new maplibregl.NavigationControl());

    if (map.isStyleLoaded()) {
        isStyleReady = true;
        setupMapResources(map);
    }

    map.on('style.load', () => {
        isStyleReady = true;
        setupMapResources(map);
        initKmlMapInteractions(map);
        if (allNotams.length > 0) {
            applyFiltersAndRender(map, false);
        }
        rehydrateKmlLayers(map);
        if (selectedNotamStack.length > 0) {
            showCurrentFromStack(map, null, false);
        }
    });

    bindUIEvents(map);

    function refreshKmlUI() {
        renderKmlLayerList(getKmlLayers(), {
            onRemove: (id) => {
                removeKmlLayer(map, id);
                refreshKmlUI();
                if (getKmlLayers().length === 0) {
                    setKmlStatus(null);
                }
            }
        });
    }

    function clearNotamSelection() {
        selectedNotamStack = [];
        currentStackIndex = 0;
        closeNotamPopup();
        updateSidebarInfo(null);
        clearMarkers('selection');
        updateMapSource(map, 'selected-shape', null);
    }

    /**
     * Binds UI events to map logic.
     */
    function bindUIEvents(map) {
        // NOTAM Analyzer
        ui.analyzerBtn.onclick = () => {
            if (!ui.notamInput.value.trim()) return;
            allNotams = analyzeNotam(ui.notamInput.value);
            clearNotamSelection();
            applyFiltersAndRender(map, true);
        };

        // Altitude & Date Filters
        const triggerFilter = () => {
            updateAltitudeFilterLabels(ui.filterAltDatum.value);
            applyFiltersAndRender(map, false);
        };

        [ui.filterAltMin, ui.filterAltMax, ui.filterDateStart, ui.filterDateEnd].forEach((el) => {
            if (el) el.oninput = triggerFilter;
        });

        if (ui.filterAltDatum) ui.filterAltDatum.onchange = triggerFilter;
        if (ui.filterAltCrossFl) ui.filterAltCrossFl.onchange = triggerFilter;

        // KML / KMZ Stacked File Upload
        if (ui.kmlFileInput) {
            ui.kmlFileInput.addEventListener('change', async (event) => {
                const input = event.target;
                const selectedFiles = Array.from(input.files || []);
                // Immediately reset input.value so user can re-upload a deleted file later
                input.value = '';

                if (selectedFiles.length === 0) return;

                setKmlStatus(
                    `Loading ${selectedFiles.length} file${selectedFiles.length > 1 ? 's' : ''}…`,
                    'info'
                );

                const { results, errors } = await parseKmlFiles(selectedFiles);

                if (results.length > 0) {
                    const addNow = () => {
                        addKmlLayers(map, results);
                        refreshKmlUI();
                    };
                    if (isStyleReady) {
                        addNow();
                    } else {
                        map.once('style.load', addNow);
                    }
                }

                const warningMessages = results
                    .filter((r) => Array.isArray(r.warnings) && r.warnings.length > 0)
                    .map((r) => `${r.fileName}: ${r.warnings.join(' ')}`);
                const errorMessages = errors.map((e) => `${e.fileName}: ${e.error}`);

                if (errorMessages.length > 0) {
                    setKmlStatus(errorMessages.join(' | '), 'error');
                } else if (warningMessages.length > 0) {
                    setKmlStatus(warningMessages.join(' | '), 'warning');
                } else {
                    setKmlStatus(null);
                }
            });
        }

        // KML Global Clear All
        if (ui.btnKmlClearAll) {
            ui.btnKmlClearAll.onclick = () => {
                clearAllKmlLayers(map);
                refreshKmlUI();
                setKmlStatus(null);
            };
        }

        // View Change (Satellite/OSM)
        ui.btnToggleView.onclick = () => {
            isSatellite = !isSatellite;
            isStyleReady = false;
            map.setStyle(getMapStyleUrl(isSatellite ? 'hybrid' : 'basic'));
        };

        // Cursor pointer feedback over NOTAM shapes
        map.on('mousemove', (e) => {
            const notamLayerIds = ['notam-fill', 'notam-line', 'selected-fill', 'selected-line-highlight'].filter(
                (id) => Boolean(map.getLayer(id))
            );
            const kmlIds = getActiveKmlLayerIds(map);
            const queryLayers = [...notamLayerIds, ...kmlIds];
            if (queryLayers.length === 0) return;

            const hits = map.queryRenderedFeatures(e.point, { layers: queryLayers });
            map.getCanvas().style.cursor = hits.length > 0 ? 'pointer' : '';
        });

        // Coordinated Click on the map (NOTAM shapes + stacked KML layers)
        map.on('click', (e) => {
            const notamLayerIds = ['notam-fill', 'notam-line'].filter((id) => Boolean(map.getLayer(id)));
            const notamFeatures =
                notamLayerIds.length > 0
                    ? map.queryRenderedFeatures(e.point, { layers: notamLayerIds })
                    : [];

            if (notamFeatures.length > 0) {
                closeKmlPopup();
                const ids = [...new Set(notamFeatures.map((f) => f.properties.id))];
                selectedNotamStack = ids.map((id) => allNotams[id]).filter(Boolean);
                currentStackIndex = 0;
                showCurrentFromStack(map, e.lngLat, true);
                return;
            }

            // Otherwise check KML/KMZ stacked layers
            const hitKml = handleKmlMapClick(map, e);
            if (hitKml) {
                clearNotamSelection();
                return;
            }

            // Clicked empty map space
            clearNotamSelection();
            closeKmlPopup();
        });

        // NOTAM stack navigation
        ui.btnPrev.onclick = () => {
            if (currentStackIndex > 0) {
                currentStackIndex--;
                showCurrentFromStack(map, null, true);
            }
        };
        ui.btnNext.onclick = () => {
            if (currentStackIndex < selectedNotamStack.length - 1) {
                currentStackIndex++;
                showCurrentFromStack(map, null, true);
            }
        };

        // Export buttons
        if (ui.btnCopyRaw) ui.btnCopyRaw.onclick = () => exportRawToClipboard();
        ui.btnCopy.onclick = () => exportToClipboard();
        ui.btnDownload.onclick = () => exportToCSV();

        ui.btnCloseDetails.onclick = () => {
            clearNotamSelection();
        };

        ui.btnClearAll.onclick = () => {
            ui.notamInput.value = '';
            allNotams = [];
            clearNotamSelection();
            updateMapSource(map, 'notam-shapes', []);
            clearMarkers('all');
            updateFilterMatchCount(0, 0);
        };

        // Manual coordinate marking
        ui.btnMapMark.onclick = () => {
            const lat = parseFloat(ui.latField.value);
            const lon = parseFloat(ui.lonField.value);
            if (!Number.isNaN(lat) && !Number.isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                map.flyTo({ center: [lon, lat], zoom: 12 });
                addMarker(map, lat, lon, '#ff5722', null, 'manual');
            }
        };
    }

    /**
     * Reads current filter UI controls and converts FL bounds to feet when FL datum is selected.
     */
    function readAltitudeFilter() {
        const datum = ui.filterAltDatum ? ui.filterAltDatum.value : 'ALL';
        const rawMin = ui.filterAltMin && ui.filterAltMin.value !== '' ? Number(ui.filterAltMin.value) : null;
        const rawMax = ui.filterAltMax && ui.filterAltMax.value !== '' ? Number(ui.filterAltMax.value) : null;
        const multiplier = datum === 'FL' ? 100 : 1;

        return {
            datum,
            minFt: rawMin !== null && Number.isFinite(rawMin) ? rawMin * multiplier : null,
            maxFt: rawMax !== null && Number.isFinite(rawMax) ? rawMax * multiplier : null,
            treatFlAsMsl: ui.filterAltCrossFl ? ui.filterAltCrossFl.checked : true
        };
    }

    /**
     * Filters current NOTAMs and renders them on the map.
     */
    function applyFiltersAndRender(map, shouldFly = true) {
        if (!isStyleReady) {
            map.once('style.load', () => applyFiltersAndRender(map, shouldFly));
            return;
        }
        setupMapResources(map);

        const altFilter = readAltitudeFilter();
        const dStart = (ui.filterDateStart?.value || '').trim();
        const dEnd = (ui.filterDateEnd?.value || '').trim();

        const filtered = allNotams.filter((n) => {
            if (!matchesAltitudeFilter(n, altFilter)) return false;
            if (dStart && n.dates[1] && n.dates[1] !== 'PERM' && n.dates[1].substring(0, 6) < dStart) {
                return false;
            }
            if (dEnd && n.dates[0] && n.dates[0].substring(0, 6) > dEnd) return false;
            return true;
        });

        updateFilterMatchCount(filtered.length, allNotams.length);
        renderData(map, filtered, shouldFly);
    }

    /**
     * Draws filtered NOTAMs in GeoJSON layers and vertex/center markers.
     */
    function renderData(map, data, shouldFly = true) {
        clearMarkers('notam');
        clearMarkers('selection');
        const features = [];

        data.forEach((n) => {
            const first = n.coordinates[0];
            if (!first) return;
            const globalIdx = allNotams.indexOf(n);

            const selectThisNotam = (coord) => {
                closeKmlPopup();
                selectedNotamStack = [n];
                currentStackIndex = 0;
                showCurrentFromStack(map, [coord.lon, coord.lat], true);
            };

            if (n.geometryType === 'RADIUS' && n.radius) {
                const feat = createCircleFeature(first.lon, first.lat, n.radius);
                feat.properties = { id: globalIdx };
                features.push(feat);

                addMarker(map, first.lat, first.lon, '#00bef0', () => selectThisNotam(first), 'notam');
            } else if (n.geometryType === 'AREA') {
                const coords = n.coordinates.map((c) => [c.lon, c.lat]);
                coords.push(coords[0]);
                features.push({
                    type: 'Feature',
                    properties: { id: globalIdx },
                    geometry: { type: 'Polygon', coordinates: [coords] }
                });

                n.coordinates.forEach((coord) => {
                    if (!coord.isGenerated) {
                        addMarker(map, coord.lat, coord.lon, '#00bef0', () => selectThisNotam(coord), 'notam');
                    }
                });
            } else if (n.geometryType === 'ROUTE') {
                const coords = n.coordinates.map((c) => [c.lon, c.lat]);
                features.push({
                    type: 'Feature',
                    properties: { id: globalIdx },
                    geometry: { type: 'LineString', coordinates: coords }
                });

                if (n.coordinates.length > 0) {
                    const start = n.coordinates[0];
                    addMarker(map, start.lat, start.lon, '#00bef0', () => selectThisNotam(start), 'notam');

                    if (n.coordinates.length > 1) {
                        const end = n.coordinates[n.coordinates.length - 1];
                        addMarker(map, end.lat, end.lon, '#00bef0', () => selectThisNotam(end), 'notam');
                    }
                }
            } else {
                addMarker(map, first.lat, first.lon, '#00bef0', () => selectThisNotam(first), 'notam');
            }
        });

        updateMapSource(map, 'notam-shapes', features);
        updateMapSource(map, 'selected-shape', null);

        if (shouldFly && data.length > 0) {
            const bounds = getCombinedNotamBounds(data);
            if (bounds) {
                map.fitBounds(bounds, { padding: 80, maxZoom: 15, essential: true });
            }
        }
    }

    /**
     * Shows the detail card + MapLibre popup for the selected NOTAM and highlights it.
     */
    function showCurrentFromStack(map, clickLngLat = null, shouldFly = true) {
        if (selectedNotamStack.length === 0) return;
        const data = selectedNotamStack[currentStackIndex];

        updateSidebarInfo(data, currentStackIndex, selectedNotamStack.length);

        let highlightFeat = null;
        if (data.geometryType === 'RADIUS' && data.radius && data.coordinates[0]) {
            highlightFeat = createCircleFeature(data.coordinates[0].lon, data.coordinates[0].lat, data.radius);
        } else if (data.geometryType === 'AREA' && data.coordinates.length > 0) {
            const pc = data.coordinates.map((c) => [c.lon, c.lat]);
            highlightFeat = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[...pc, pc[0]]] } };
        } else if (data.geometryType === 'ROUTE' && data.coordinates.length > 0) {
            const rc = data.coordinates.map((c) => [c.lon, c.lat]);
            highlightFeat = { type: 'Feature', geometry: { type: 'LineString', coordinates: rc } };
        }
        updateMapSource(map, 'selected-shape', highlightFeat);

        clearMarkers('selection');
        if (data.coordinates.length > 0) {
            data.coordinates.forEach((coord) => {
                if (!coord.isGenerated) {
                    addMarker(map, coord.lat, coord.lon, '#ff9800', null, 'selection');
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
        showNotamPopup(map, data, popupCoord, currentStackIndex, selectedNotamStack.length);
    }

    function getCurrentSelectedNotam() {
        if (selectedNotamStack.length === 0) return null;
        return selectedNotamStack[currentStackIndex] || null;
    }

    async function exportRawToClipboard() {
        const current = getCurrentSelectedNotam();
        if (!current) return;
        try {
            await navigator.clipboard.writeText(current.fullRaw || current.raw || '');
            showCopyFeedback('Raw NOTAM copied to clipboard!');
        } catch {
            showCopyFeedback('Clipboard permission denied.');
        }
    }

    async function exportToClipboard() {
        const current = getCurrentSelectedNotam();
        if (!current) return;
        try {
            await navigator.clipboard.writeText(JSON.stringify(current, null, 2));
            showCopyFeedback('JSON copied to clipboard!');
        } catch {
            showCopyFeedback('Clipboard permission denied.');
        }
    }

    function csvEscape(value) {
        const str = String(value ?? '');
        return `"${str.replace(/"/g, '""')}"`;
    }

    function exportToCSV() {
        const n = getCurrentSelectedNotam();
        if (!n) return;
        const explicit = (n.coordinates || []).filter((c) => !c.isGenerated);
        const rows = [
            ['Attribute', 'Value'],
            ['NotamID', n.notamId || 'N/A'],
            ['Type', n.geometryType],
            ['Coordinates', explicit.map((c) => `${c.lat},${c.lon}`).join(';')],
            ['Altitude', (n.altitudes || []).join(';')],
            ['Dates', (n.dates || []).join('-')],
            ['RawNOTAM', n.fullRaw || n.raw || '']
        ];
        const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `notam_${(n.notamId || n.geometryType).replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
        a.click();
        setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    }
});
