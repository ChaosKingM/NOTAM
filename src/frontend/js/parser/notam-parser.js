import { dmsToDecimal, getBearing, generateArcPoints } from '../utils/geo-utils.js';

/**
 * Centralized regular expression patterns for the NOTAM parser.
 */
const PATTERNS = {
    SEGMENT: /(?=![A-Z0-9]{2,4}\s+\d+\/\d+)/g,
    NOTAM_ID: /!([A-Z0-9]{2,4})\s+(\d+\/\d+)/,
    COORDINATES: /(\d{6,8}(?:\.\d+)?[NS])\s*(\d{7,9}(?:\.\d+)?[EW])/g,
    NAV_AIDS: /([A-Z]{3,5})\s+(VORTAC|VOR|INT|FIX|DME|NDB)/g,
    RADIALS: /R-\d{3}/g,
    RADIUS: /(\d+(?:\.\d+)?)\s*NM\s*RADIUS/,
    DATES: /(\d{10})-(\d{10}|PERM)(\w{0,3})/,
    RADIUS_START: /(\d+(?:\.\d+)?)\s*NM\s*RADIUS\s+OF/,
    ARC: /(?:THEN\s+)?(CLOCKWISE|COUNTER[\s-]*CLOCKWISE|CCW|CW)\s+(?:ON|VIA|ALONG)\s+(?:A\s+)?(\d+(?:\.\d+)?)\s*NM\s+(?:RADIUS\s+)?ARC\s+CENTERED\s+(?:ON|AT)\s+(\d{6,8}(?:\.\d+)?[NS])\s*(\d{7,9}(?:\.\d+)?[EW])/
};

const UNL_FT = 99999;

/**
 * Main entry point to analyze a text string containing one or more NOTAMs.
 * @param {string} fullText - Full text containing one or more NOTAMs.
 * @returns {Array} Collection of processed NOTAM objects.
 */
export function analyzeNotam(fullText) {
    if (!fullText || typeof fullText !== 'string') return [];

    const segments = fullText.split(PATTERNS.SEGMENT);
    const groups = new Map();

    // Group multi-part NOTAMs by accountability + ID
    segments.forEach((seg, idx) => {
        const trimmed = seg.trim();
        if (!trimmed) return;
        const match = trimmed.match(PATTERNS.NOTAM_ID);
        const key = match ? `${match[1]} ${match[2]}` : `UNKNOWN_${idx}`;
        if (!groups.has(key)) {
            groups.set(key, {
                notamId: match ? `!${match[1]} ${match[2]}` : null,
                parts: []
            });
        }
        groups.get(key).parts.push(trimmed.toUpperCase());
    });

    const results = [];

    groups.forEach(({ notamId, parts }) => {
        const fullRawText = parts.join('\n');
        // Stitch multi-part NOTAM continuations cleanly for geometry/altitude parsing
        // while keeping fullRawText untouched for display & export.
        const parseText = parts
            .join(' ')
            .replace(
                /(?:\b\d{10}-(?:\d{10}|PERM)\w{0,3}\s+)?END\s+PART\s+\d+\s+OF\s+\d+\s+![A-Z0-9]{2,4}\s+\d+\/\d+(?:\s+[A-Z0-9]{2,4})?\s+PART\s+\d+\s+OF\s+\d+/g,
                ' '
            )
            .replace(/\s+/g, ' ')
            .trim();

        const baseResult = initializeNotamObject(fullRawText, notamId);
        const groupResults = [];

        // Extract global metadata
        const altData = parseAltitudes(parseText);
        baseResult.altitudes = altData.labels;
        baseResult.altitudeEntries = altData.entries;
        baseResult.altitudeSummary = altData.summary;
        baseResult.dates = extractDates(parseText, baseResult);
        baseResult.navaids = extractNavaids(parseText);

        // Split by geometry blocks
        const geometryBlocks = parseText.split(
            /(?=WI AN AREA DEFINED AS|WI\s+\d+(?:\.\d+)?\s*NM\s*RADIUS\s+OF|WI A LINE FROM)/
        );

        geometryBlocks.forEach((block) => {
            const trimmedBlock = block.trim();
            if (!trimmedBlock) return;

            const blockAltData = parseAltitudes(trimmedBlock);
            const effectiveAlt = blockAltData.entries.length > 0 ? blockAltData : altData;

            const cloneBase = () => ({
                ...baseResult,
                raw: trimmedBlock,
                fullRaw: fullRawText,
                altitudes: [...effectiveAlt.labels],
                altitudeEntries: effectiveAlt.entries.map((e) => ({ ...e })),
                altitudeSummary: {
                    ...effectiveAlt.summary,
                    datums: [...effectiveAlt.summary.datums]
                },
                dates: [...baseResult.dates],
                navaids: [...baseResult.navaids]
            });

            // Check for RADIUS first (it might appear inside "WI AN AREA DEFINED AS XNM RADIUS OF ...")
            const radMatch = trimmedBlock.match(PATTERNS.RADIUS_START);
            if (radMatch) {
                const radiusVal = parseFloat(radMatch[1]);
                const coords = extractCoordinates(trimmedBlock);
                if (coords.length > 0) {
                    groupResults.push({
                        ...cloneBase(),
                        radius: radiusVal,
                        coordinates: [coords[0]],
                        geometryType: 'RADIUS'
                    });
                }
            } else if (trimmedBlock.includes('WI A LINE FROM')) {
                const routeResult = cloneBase();
                routeResult.coordinates = parseAreaCoordinates(trimmedBlock);
                routeResult.geometryType = 'ROUTE';
                if (routeResult.coordinates.length > 0) groupResults.push(routeResult);
            } else if (trimmedBlock.includes('WI AN AREA DEFINED AS')) {
                const areaResult = cloneBase();
                areaResult.coordinates = parseAreaCoordinates(trimmedBlock);
                areaResult.geometryType = 'AREA';
                if (areaResult.coordinates.length > 0) groupResults.push(areaResult);
            }
        });

        // Fallback if no explicit geometry block keywords were found
        if (groupResults.length === 0) {
            const coords = extractCoordinates(parseText);
            if (coords.length > 0) {
                const fallback = {
                    ...baseResult,
                    raw: parseText,
                    fullRaw: fullRawText,
                    coordinates: coords
                };
                fallback.geometryType = determineGeometry(parseText, fallback);
                groupResults.push(fallback);
            }
        }

        results.push(...groupResults);
    });

    return results;
}

/**
 * Advanced parsing of AREA / ROUTE coordinates including Arcs and "Point of Origin".
 */
function parseAreaCoordinates(text) {
    const coords = [];
    const pointsText = text.split(/\s+TO\s+/);
    const origin = pointsText.length > 0 ? extractCoordinates(pointsText[0])[0] : null;

    pointsText.forEach((segment, index) => {
        const segmentCoords = extractCoordinates(segment);
        const arcMatch = segment.match(PATTERNS.ARC);

        if (arcMatch) {
            const dirToken = arcMatch[1].toUpperCase();
            const clockwise =
                (dirToken.includes('CLOCKWISE') && !dirToken.includes('COUNTER')) ||
                dirToken === 'CW';
            const radius = parseFloat(arcMatch[2]);
            const centerLat = dmsToDecimal(arcMatch[3]);
            const centerLon = dmsToDecimal(arcMatch[4]);
            const center =
                centerLat !== null && centerLon !== null ? { lat: centerLat, lon: centerLon } : null;

            const filteredSegmentCoords = center
                ? segmentCoords.filter(
                      (c) => Math.abs(c.lat - center.lat) > 0.0001 || Math.abs(c.lon - center.lon) > 0.0001
                  )
                : segmentCoords;
            coords.push(...filteredSegmentCoords);

            const startPoint = coords[coords.length - 1];

            let endPoint = null;
            if (index < pointsText.length - 1) {
                const nextCoords = extractCoordinates(pointsText[index + 1]);
                if (nextCoords.length > 0) endPoint = nextCoords[0];
            }
            if (
                !endPoint &&
                (segment.includes('POINT OF ORIGIN') ||
                    (pointsText[index + 1] && pointsText[index + 1].includes('POINT OF ORIGIN')))
            ) {
                endPoint = origin;
            }

            if (startPoint && center && endPoint) {
                const startBrng = getBearing(center, startPoint);
                const endBrng = getBearing(center, endPoint);
                const arcPoints = generateArcPoints(center, radius, startBrng, endBrng, clockwise);
                coords.push(...arcPoints.slice(1, -1));
                const closesToOrigin =
                    origin &&
                    Math.abs(endPoint.lat - origin.lat) < 1e-6 &&
                    Math.abs(endPoint.lon - origin.lon) < 1e-6;
                if (!closesToOrigin) {
                    coords.push(endPoint);
                }
            }
        } else {
            coords.push(...segmentCoords);
        }
    });

    const deduped = coords.filter((c, i, a) => i === 0 || c.lat !== a[i - 1].lat || c.lon !== a[i - 1].lon);
    // Avoid duplicating the origin vertex at the end (GeoJSON polygon closure handles it)
    if (
        deduped.length > 2 &&
        Math.abs(deduped[0].lat - deduped[deduped.length - 1].lat) < 1e-6 &&
        Math.abs(deduped[0].lon - deduped[deduped.length - 1].lon) < 1e-6
    ) {
        deduped.pop();
    }
    return deduped;
}

/**
 * Initializes the basic structure of a NOTAM object.
 */
function initializeNotamObject(raw, notamId = null) {
    return {
        notamId,
        raw,
        fullRaw: raw,
        coordinates: [],
        altitudes: [],
        altitudeEntries: [],
        altitudeSummary: {
            minFt: null,
            maxFt: null,
            datums: [],
            hasAgl: false,
            hasMsl: false,
            hasFl: false,
            hasSfc: false,
            hasUnl: false
        },
        dates: [],
        geometryType: 'UNKNOWN',
        radius: null,
        navaids: [],
        description: ''
    };
}

/**
 * Extracts and converts DMS coordinates to decimals.
 */
function extractCoordinates(text) {
    const coords = [];
    const matches = text.match(PATTERNS.COORDINATES);

    if (matches) {
        matches.forEach((match) => {
            const latPart = match.match(/\d{6,8}(?:\.\d+)?[NS]/)[0];
            const lonPart = match.match(/\d{7,9}(?:\.\d+)?[EW]/)[0];
            const lat = dmsToDecimal(latPart);
            const lon = dmsToDecimal(lonPart);
            if (lat !== null && lon !== null) {
                coords.push({ lat, lon });
            }
        });
    }
    return coords;
}

/**
 * Extracts radio aids (NAVAIDs) and intersections.
 */
function extractNavaids(text) {
    const matches = text.match(PATTERNS.NAV_AIDS);
    return matches ? [...new Set(matches.map((m) => m.trim()))] : [];
}

/**
 * Parses altitudes from NOTAM text with full AGL / MSL / FL / SFC / UNL datum awareness.
 *
 * Examples handled:
 * - "SFC-150FT AGL"          -> [0 FT (SFC/AGL), 150 FT (AGL)]
 * - "2381FT (590FT AGL)"     -> [2381 FT (MSL), 590 FT (AGL)]
 * - "1500-5000FT MSL"        -> [1500 FT (MSL), 5000 FT (MSL)]
 * - "FL180-FL240"            -> [18000 FT (FL180), 24000 FT (FL240)]
 * - "SFC-FL180"              -> [0 FT (SFC), 18000 FT (FL180)]
 * - "SFC-UNL"                -> [0 FT (SFC), 99999 FT (UNL)]
 *
 * @param {string} text
 * @returns {{ labels: string[], entries: Array, summary: Object }}
 */
export function parseAltitudes(text) {
    const entries = [];
    const upper = (text || '').toUpperCase();

    // Matches:
    // 1) Range with shared unit/datum: e.g. 1500-5000FT MSL, 100-400FT AGL
    // 2) Flight level: FL180, FL 240
    // 3) Single feet value with optional datum: 590FT AGL, 2381FT MSL, 2381FT, 500 AGL
    // 4) SFC or UNL keywords
    const tokenRegex =
        /\b(\d{1,5})\s*-\s*(\d{1,5})\s*FT(?:\s*(AGL|MSL))?\b|\bFL\s*(\d{2,3})\b|\b(\d{1,5})\s*FT(?:\s*(AGL|MSL))?\b|\b(\d{1,5})\s+(AGL|MSL)\b|\b(SFC|UNL)\b/g;

    let match;
    while ((match = tokenRegex.exec(upper)) !== null) {
        if (match[1] && match[2]) {
            const datum = match[3] || 'MSL';
            const low = parseInt(match[1], 10);
            const high = parseInt(match[2], 10);
            entries.push({
                raw: `${low}FT ${datum}`,
                valueFt: low,
                flValue: null,
                datum
            });
            entries.push({
                raw: `${high}FT ${datum}`,
                valueFt: high,
                flValue: null,
                datum
            });
        } else if (match[4]) {
            const flVal = parseInt(match[4], 10);
            entries.push({
                raw: `FL${String(flVal).padStart(3, '0')}`,
                valueFt: flVal * 100,
                flValue: flVal,
                datum: 'FL'
            });
        } else if (match[5]) {
            const ftVal = parseInt(match[5], 10);
            const datum = match[6] || 'MSL';
            entries.push({
                raw: `${ftVal}FT ${datum}`,
                valueFt: ftVal,
                flValue: null,
                datum
            });
        } else if (match[7] && match[8]) {
            const ftVal = parseInt(match[7], 10);
            const datum = match[8];
            entries.push({
                raw: `${ftVal}FT ${datum}`,
                valueFt: ftVal,
                flValue: null,
                datum
            });
        } else if (match[9]) {
            const kw = match[9];
            entries.push({
                raw: kw,
                valueFt: kw === 'SFC' ? 0 : UNL_FT,
                flValue: null,
                datum: kw
            });
        }
    }

    // Deduplicate identical raw tokens while preserving order
    const seen = new Set();
    const uniqueEntries = [];
    for (const entry of entries) {
        if (!seen.has(entry.raw)) {
            seen.add(entry.raw);
            uniqueEntries.push(entry);
        }
    }

    const datums = [...new Set(uniqueEntries.map((e) => e.datum))];
    const values = uniqueEntries.map((e) => e.valueFt);

    const summary = {
        minFt: values.length > 0 ? Math.min(...values) : null,
        maxFt: values.length > 0 ? Math.max(...values) : null,
        datums,
        hasAgl: datums.includes('AGL'),
        hasMsl: datums.includes('MSL'),
        hasFl: datums.includes('FL'),
        hasSfc: datums.includes('SFC'),
        hasUnl: datums.includes('UNL')
    };

    return {
        labels: uniqueEntries.map((e) => e.raw),
        entries: uniqueEntries,
        summary
    };
}

/**
 * Evaluates whether a parsed NOTAM satisfies an altitude filter configuration.
 *
 * @param {Object} notam - Parsed NOTAM object
 * @param {Object} filter
 * @param {'ALL'|'AGL'|'MSL'|'FL'} [filter.datum='ALL'] - Selected vertical reference datum
 * @param {number|null} [filter.minFt=null] - Minimum altitude in feet (inclusive)
 * @param {number|null} [filter.maxFt=null] - Maximum altitude in feet (inclusive)
 * @param {boolean} [filter.treatFlAsMsl=false] - Whether FL (x100 ft) and MSL can cross-match
 * @returns {boolean}
 */
export function matchesAltitudeFilter(notam, filter = {}) {
    const datum = (filter.datum || 'ALL').toUpperCase();
    const minFt = Number.isFinite(filter.minFt) ? filter.minFt : null;
    const maxFt = Number.isFinite(filter.maxFt) ? filter.maxFt : null;
    const treatFlAsMsl = Boolean(filter.treatFlAsMsl);

    const hasRange = (minFt !== null && minFt > 0) || maxFt !== null;
    if (datum === 'ALL' && !hasRange) {
        return true;
    }

    const entries = Array.isArray(notam?.altitudeEntries) ? notam.altitudeEntries : [];

    // If a NOTAM has no altitudes at all, keep only when no specific datum/max constraint is set
    if (entries.length === 0) {
        return datum === 'ALL' && !hasRange;
    }

    let relevant;
    if (datum === 'ALL') {
        relevant = entries;
    } else if (datum === 'AGL') {
        const aglEntries = entries.filter((e) => e.datum === 'AGL');
        if (aglEntries.length === 0) return false;
        // Include SFC (0 ft floor) when paired with AGL
        const sfcEntries = entries.filter((e) => e.datum === 'SFC');
        relevant = [...sfcEntries, ...aglEntries];
    } else if (datum === 'MSL') {
        const mslEntries = entries.filter(
            (e) => e.datum === 'MSL' || (treatFlAsMsl && e.datum === 'FL')
        );
        if (mslEntries.length === 0) return false;
        const boundsEntries = entries.filter((e) => e.datum === 'SFC' || e.datum === 'UNL');
        relevant = [...boundsEntries, ...mslEntries];
    } else if (datum === 'FL') {
        const flEntries = entries.filter(
            (e) => e.datum === 'FL' || (treatFlAsMsl && e.datum === 'MSL')
        );
        if (flEntries.length === 0) return false;
        const boundsEntries = entries.filter((e) => e.datum === 'SFC' || e.datum === 'UNL');
        relevant = [...boundsEntries, ...flEntries];
    } else {
        relevant = entries;
    }

    if (!hasRange) {
        return relevant.length > 0;
    }

    const vals = relevant.map((e) => e.valueFt);
    const notamMin = Math.min(...vals);
    const notamMax = Math.max(...vals);

    const effectiveMin = minFt !== null ? minFt : 0;
    const effectiveMax = maxFt !== null ? maxFt : Infinity;

    // Range overlap test: [notamMin, notamMax] intersects [effectiveMin, effectiveMax]
    return notamMax >= effectiveMin && notamMin <= effectiveMax;
}

/**
 * Extracts the date range and optional time zone / EST modifier.
 */
function extractDates(text, result) {
    const match = text.match(PATTERNS.DATES);
    if (match) {
        if (match[3]) result.description += ` [TZ: ${match[3]}]`;
        return [match[1], match[2]];
    }
    return [];
}

/**
 * Determines the geometry type based on extracted data.
 */
function determineGeometry(text, result) {
    const radiusMatch = text.match(PATTERNS.RADIUS);

    if (radiusMatch) {
        result.radius = parseFloat(radiusMatch[1]);
        return 'RADIUS';
    }

    if (result.coordinates.length === 1) return 'POINT';
    if (result.coordinates.length === 2) return 'ROUTE';
    if (result.coordinates.length > 2) return 'AREA';
    if (result.navaids.length > 0) return 'NAVAID/ROUTE';

    return 'UNKNOWN';
}
