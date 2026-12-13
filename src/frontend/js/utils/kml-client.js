const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const UNSUPPORTED_TAGS = [
    { tag: 'Model', label: '3D <Model>' },
    { tag: 'GroundOverlay', label: '<GroundOverlay>' },
    { tag: 'PhotoOverlay', label: '<PhotoOverlay>' },
    { tag: 'ScreenOverlay', label: '<ScreenOverlay>' },
    { tag: 'NetworkLink', label: '<NetworkLink>' }
];

/**
 * Uploads KML/KMZ files to the Node.js backend parser (`POST /api/kml/parse`).
 * If the backend endpoint is unavailable (e.g., static GitHub Pages hosting),
 * transparently falls back to in-browser parsing so the live demo remains functional.
 *
 * @param {File[]} files
 * @returns {Promise<{ results: Array, errors: Array, mode: 'server' | 'client-fallback' }>}
 */
export async function parseKmlFiles(files) {
    const fileList = Array.from(files || []);
    if (fileList.length === 0) {
        return { results: [], errors: [], mode: 'server' };
    }

    const formData = new FormData();
    fileList.forEach((file) => formData.append('files', file, file.name));

    try {
        const response = await fetch('/api/kml/parse', {
            method: 'POST',
            body: formData
        });

        const contentType = response.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');

        // Static hosts (like GitHub Pages) return 404/405 HTML for POST /api/...
        if ((response.status === 404 || response.status === 405) && !isJson) {
            return await parseKmlFilesClientFallback(fileList);
        }

        if (!isJson) {
            return await parseKmlFilesClientFallback(fileList);
        }

        const payload = await response.json();
        const results = Array.isArray(payload.results) ? payload.results : [];
        const errors = Array.isArray(payload.errors) ? payload.errors : [];

        if (!response.ok && errors.length === 0 && payload.error) {
            errors.push({ fileName: fileList[0]?.name || 'upload', error: payload.error });
        }

        return { results, errors, mode: 'server' };
    } catch (networkErr) {
        // Network failure or static environment without backend
        return await parseKmlFilesClientFallback(fileList);
    }
}

function collectValidPositions(coords, out) {
    if (!Array.isArray(coords)) return;
    if (coords.length >= 2 && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
        const [lon, lat] = coords;
        if (Number.isFinite(lon) && Number.isFinite(lat) && lon >= -180 && lon <= 180 && lat >= -90 && lat <= 90) {
            out.push([lon, lat]);
        }
        return;
    }
    for (const child of coords) {
        collectValidPositions(child, out);
    }
}

function extractGeometryPositions(geometry, out = []) {
    if (!geometry || typeof geometry !== 'object') return out;
    if (geometry.type === 'GeometryCollection' && Array.isArray(geometry.geometries)) {
        geometry.geometries.forEach((g) => extractGeometryPositions(g, out));
    } else if (geometry.coordinates) {
        collectValidPositions(geometry.coordinates, out);
    }
    return out;
}

function normalizeFeatures(features) {
    const out = [];
    for (const feat of features) {
        if (!feat || !feat.geometry) continue;
        if (feat.geometry.type === 'GeometryCollection' && Array.isArray(feat.geometry.geometries)) {
            for (const subGeom of feat.geometry.geometries) {
                if (extractGeometryPositions(subGeom).length > 0) {
                    out.push({
                        type: 'Feature',
                        properties: { ...(feat.properties || {}) },
                        geometry: subGeom
                    });
                }
            }
            continue;
        }
        if (extractGeometryPositions(feat.geometry).length > 0) {
            out.push({
                type: 'Feature',
                properties: { ...(feat.properties || {}) },
                geometry: feat.geometry
            });
        }
    }
    return out;
}

function computeBbox(features) {
    let minLon = Infinity;
    let minLat = Infinity;
    let maxLon = -Infinity;
    let maxLat = -Infinity;

    for (const feat of features) {
        for (const [lon, lat] of extractGeometryPositions(feat.geometry)) {
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
        }
    }

    return Number.isFinite(minLon) ? [minLon, minLat, maxLon, maxLat] : null;
}

/**
 * Static-host client-side fallback (e.g. GitHub Pages).
 * Lazily imports @tmcw/togeojson and jszip from CDN only when no Node.js backend is reachable.
 */
async function parseKmlFilesClientFallback(fileList) {
    const results = [];
    const errors = [];

    let toGeoJsonModule;
    let JSZipClass = null;

    try {
        toGeoJsonModule = await import('https://esm.sh/@tmcw/togeojson@7.1.4');
    } catch {
        return {
            results: [],
            errors: [{ fileName: 'KML Parser', error: 'KML backend is offline and browser fallback module could not be loaded.' }],
            mode: 'client-fallback'
        };
    }

    for (const file of fileList) {
        const fileName = file.name || 'unknown';
        const lowerName = fileName.toLowerCase();

        if (!lowerName.endsWith('.kml') && !lowerName.endsWith('.kmz')) {
            errors.push({ fileName, error: `Unsupported extension for "${fileName}". Only .kml and .kmz are allowed.` });
            continue;
        }
        if (file.size === 0) {
            errors.push({ fileName, error: `File "${fileName}" is empty.` });
            continue;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
            errors.push({ fileName, error: `File "${fileName}" exceeds the 10 MB size limit.` });
            continue;
        }

        try {
            let kmlText = '';
            if (lowerName.endsWith('.kmz')) {
                if (!JSZipClass) {
                    const mod = await import('https://esm.sh/jszip@3.10.2');
                    JSZipClass = mod.default || mod;
                }
                const zip = await JSZipClass.loadAsync(await file.arrayBuffer());
                const kmlEntries = Object.values(zip.files).filter(
                    (e) => !e.dir && e.name.toLowerCase().endsWith('.kml') && !e.name.startsWith('__MACOSX/')
                );
                if (kmlEntries.length === 0) {
                    throw new Error(`KMZ archive "${fileName}" does not contain any .kml file.`);
                }
                const primary =
                    kmlEntries.find((e) => e.name.toLowerCase() === 'doc.kml') ||
                    kmlEntries.find((e) => e.name.split('/').pop().toLowerCase() === 'doc.kml') ||
                    kmlEntries[0];
                kmlText = await primary.async('string');
            } else {
                kmlText = await file.text();
            }

            if (!kmlText.trim()) {
                throw new Error(`File "${fileName}" contains no KML content.`);
            }
            if (/<!DOCTYPE\b|<!ENTITY\b/i.test(kmlText)) {
                throw new Error(`File "${fileName}" contains disallowed XML declarations.`);
            }

            const doc = new DOMParser().parseFromString(kmlText, 'text/xml');
            if (!doc || !doc.documentElement || doc.getElementsByTagName('parsererror').length > 0) {
                throw new Error(`File "${fileName}" is malformed XML or corrupted KML.`);
            }
            if ((doc.documentElement.localName || doc.documentElement.tagName || '').toLowerCase() !== 'kml') {
                throw new Error(`File "${fileName}" is not a valid KML document.`);
            }

            const warnings = [];
            for (const { tag, label } of UNSUPPORTED_TAGS) {
                const nodes = doc.getElementsByTagName(tag);
                if (nodes.length > 0) {
                    warnings.push(`Ignored ${nodes.length} unsupported ${label} element${nodes.length > 1 ? 's' : ''} (2D map viewer).`);
                    if (tag === 'Model') {
                        Array.from(nodes).forEach((n) => n.parentNode && n.parentNode.removeChild(n));
                    }
                }
            }

            const rawGeoJson = toGeoJsonModule.kml(doc);
            const features = normalizeFeatures(Array.isArray(rawGeoJson?.features) ? rawGeoJson.features : []);
            if (features.length === 0) {
                const hint = warnings.length > 0 ? ` (${warnings.join(' ')})` : '';
                throw new Error(`File "${fileName}" contains no valid 2D geometries to display.${hint}`);
            }

            results.push({
                fileName,
                geojson: { type: 'FeatureCollection', features },
                featureCount: features.length,
                bbox: computeBbox(features),
                warnings
            });
        } catch (err) {
            errors.push({ fileName, error: err.message || `Failed to parse "${fileName}".` });
        }
    }

    return { results, errors, mode: 'client-fallback' };
}
