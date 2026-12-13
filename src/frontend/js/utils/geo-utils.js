const EARTH_RADIUS_NM = 3440.065;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Computes a geodesic destination point on a sphere given start lat/lon,
 * initial bearing in degrees, and distance in Nautical Miles (NM).
 * Accurate at high latitudes (e.g. 48°N) and large radii.
 *
 * @param {number} lat - Starting latitude in decimal degrees
 * @param {number} lon - Starting longitude in decimal degrees
 * @param {number} bearingDeg - Initial bearing in degrees (0 = North, 90 = East)
 * @param {number} distanceNM - Distance in Nautical Miles
 * @returns {{ lat: number, lon: number }}
 */
export function destinationPoint(lat, lon, bearingDeg, distanceNM) {
    const phi1 = lat * DEG_TO_RAD;
    const lambda1 = lon * DEG_TO_RAD;
    const theta = bearingDeg * DEG_TO_RAD;
    const delta = distanceNM / EARTH_RADIUS_NM;

    const sinPhi1 = Math.sin(phi1);
    const cosPhi1 = Math.cos(phi1);
    const sinDelta = Math.sin(delta);
    const cosDelta = Math.cos(delta);

    const sinPhi2 = sinPhi1 * cosDelta + cosPhi1 * sinDelta * Math.cos(theta);
    const phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));

    const y = Math.sin(theta) * sinDelta * cosPhi1;
    const x = cosDelta - sinPhi1 * Math.sin(phi2);
    const lambda2 = lambda1 + Math.atan2(y, x);

    let destLon = lambda2 * RAD_TO_DEG;
    destLon = ((destLon + 540) % 360) - 180;

    return {
        lat: phi2 * RAD_TO_DEG,
        lon: destLon
    };
}

/**
 * Creates a Polygon (Circle) GeoJSON Feature based on a center point and a radius in NM.
 * @param {number} lon - Center longitude
 * @param {number} lat - Center latitude
 * @param {number} radiusNM - Radius in Nautical Miles (NM)
 * @returns {Object} GeoJSON Feature (Polygon)
 */
export function createCircleFeature(lon, lat, radiusNM) {
    const points = 64;
    const coords = [];

    for (let i = 0; i < points; i++) {
        const bearing = (i / points) * 360;
        const pt = destinationPoint(lat, lon, bearing, radiusNM);
        coords.push([pt.lon, pt.lat]);
    }

    // Close the polygon ring
    coords.push(coords[0]);

    return {
        type: 'Feature',
        properties: {},
        geometry: {
            type: 'Polygon',
            coordinates: [coords]
        }
    };
}

/**
 * Calculates the initial great-circle bearing between two points in degrees (0-360).
 * @param {Object} from - {lat, lon}
 * @param {Object} to - {lat, lon}
 * @returns {number} Bearing in degrees
 */
export function getBearing(from, to) {
    const lat1 = from.lat * DEG_TO_RAD;
    const lon1 = from.lon * DEG_TO_RAD;
    const lat2 = to.lat * DEG_TO_RAD;
    const lon2 = to.lon * DEG_TO_RAD;

    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x =
        Math.cos(lat1) * Math.sin(lat2) -
        Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    const brng = Math.atan2(y, x) * RAD_TO_DEG;
    return (brng + 360) % 360;
}

/**
 * Generates an array of geodesic points forming an arc around a center.
 * @param {Object} center - {lat, lon}
 * @param {number} radiusNM - Radius in Nautical Miles
 * @param {number} startBrng - Starting bearing in degrees
 * @param {number} endBrng - Ending bearing in degrees
 * @param {boolean} clockwise - Direction of the arc
 * @returns {Array} Array of {lat, lon, isGenerated: true} points
 */
export function generateArcPoints(center, radiusNM, startBrng, endBrng, clockwise) {
    const points = [];
    const steps = 32;

    let totalDiff = clockwise
        ? (endBrng - startBrng + 360) % 360
        : (startBrng - endBrng + 360) % 360;
    if (totalDiff === 0 && startBrng !== endBrng) totalDiff = 360;

    for (let i = 0; i <= steps; i++) {
        const currentBrng = clockwise
            ? (startBrng + (totalDiff * i) / steps) % 360
            : (startBrng - (totalDiff * i) / steps + 360) % 360;

        const pt = destinationPoint(center.lat, center.lon, currentBrng, radiusNM);
        points.push({
            lat: pt.lat,
            lon: pt.lon,
            isGenerated: true
        });
    }

    return points;
}

/**
 * Converts coordinates in DMS (Degrees, Minutes, Seconds) format to Decimal.
 * Supports 4-to-8 digit lat / 5-to-9 digit lon formats with optional decimal seconds.
 * @param {string} dms - Coordinate in DMS format (e.g., "435561N", "410526.50N")
 * @returns {number|null} Decimal coordinate or null if invalid
 */
export function dmsToDecimal(dms) {
    if (!dms || typeof dms !== 'string') return null;
    const directionMatch = dms.match(/[NSWE]/i);
    if (!directionMatch) return null;
    const direction = directionMatch[0].toUpperCase();

    const isLat = direction === 'N' || direction === 'S';
    const degDigits = isLat ? 2 : 3;

    const digits = dms.replace(/[NSWE]/i, '');
    if (digits.length < degDigits + 2) return null;

    const degrees = parseInt(digits.substring(0, degDigits), 10);
    const minutes = parseInt(digits.substring(degDigits, degDigits + 2), 10);
    const secondsTxt = digits.substring(degDigits + 2);

    if (Number.isNaN(degrees) || Number.isNaN(minutes)) return null;

    let seconds = 0;
    if (secondsTxt) {
        if (secondsTxt.includes('.')) {
            seconds = parseFloat(secondsTxt);
        } else if (secondsTxt.length > 2) {
            seconds = parseFloat(`${secondsTxt.substring(0, 2)}.${secondsTxt.substring(2)}`);
        } else {
            seconds = parseInt(secondsTxt, 10);
        }
    }

    if (Number.isNaN(seconds)) return null;

    let decimal = degrees + minutes / 60 + seconds / 3600;
    if (direction === 'S' || direction === 'W') {
        decimal = -decimal;
    }

    const maxAbs = isLat ? 90 : 180;
    if (!Number.isFinite(decimal) || Math.abs(decimal) > maxAbs) {
        return null;
    }

    return decimal;
}

/**
 * Calculates the bounding box (Bounds) for a single NOTAM based on its geometry.
 * @param {Object} notam - NOTAM object from parser
 * @returns {Array|null} Bounds as [[minLon, minLat], [maxLon, maxLat]] or null
 */
export function getNotamBounds(notam) {
    if (!notam || !notam.coordinates || notam.coordinates.length === 0) return null;

    let minLat = Infinity;
    let maxLat = -Infinity;
    let minLon = Infinity;
    let maxLon = -Infinity;

    if (notam.geometryType === 'RADIUS' && notam.radius && notam.coordinates[0]) {
        const center = notam.coordinates[0];
        const north = destinationPoint(center.lat, center.lon, 0, notam.radius);
        const east = destinationPoint(center.lat, center.lon, 90, notam.radius);
        const south = destinationPoint(center.lat, center.lon, 180, notam.radius);
        const west = destinationPoint(center.lat, center.lon, 270, notam.radius);

        minLat = south.lat;
        maxLat = north.lat;
        minLon = west.lon;
        maxLon = east.lon;
    } else {
        notam.coordinates.forEach((c) => {
            if (c.lat < minLat) minLat = c.lat;
            if (c.lat > maxLat) maxLat = c.lat;
            if (c.lon < minLon) minLon = c.lon;
            if (c.lon > maxLon) maxLon = c.lon;
        });
    }

    if (!Number.isFinite(minLat) || !Number.isFinite(minLon)) return null;

    if (minLat === maxLat && minLon === maxLon) {
        const padding = 0.005;
        return [
            [minLon - padding, minLat - padding],
            [maxLon + padding, maxLat + padding]
        ];
    }

    return [
        [minLon, minLat],
        [maxLon, maxLat]
    ];
}

/**
 * Calculates the combined bounding box across an array of NOTAMs.
 * @param {Array} notams
 * @returns {Array|null} [[minLon, minLat], [maxLon, maxLat]]
 */
export function getCombinedNotamBounds(notams) {
    if (!Array.isArray(notams) || notams.length === 0) return null;

    let minLon = Infinity;
    let minLat = Infinity;
    let maxLon = -Infinity;
    let maxLat = -Infinity;

    for (const notam of notams) {
        const b = getNotamBounds(notam);
        if (!b) continue;
        if (b[0][0] < minLon) minLon = b[0][0];
        if (b[0][1] < minLat) minLat = b[0][1];
        if (b[1][0] > maxLon) maxLon = b[1][0];
        if (b[1][1] > maxLat) maxLat = b[1][1];
    }

    if (!Number.isFinite(minLon)) return null;
    return [
        [minLon, minLat],
        [maxLon, maxLat]
    ];
}

/**
 * Computes a representative [lon, lat] anchor point for a NOTAM (used for popups).
 * @param {Object} notam
 * @returns {[number, number]|null}
 */
export function getNotamAnchor(notam) {
    if (!notam || !notam.coordinates || notam.coordinates.length === 0) return null;
    if (notam.geometryType === 'RADIUS' || notam.coordinates.length === 1) {
        return [notam.coordinates[0].lon, notam.coordinates[0].lat];
    }

    let sumLat = 0;
    let sumLon = 0;
    for (const c of notam.coordinates) {
        sumLat += c.lat;
        sumLon += c.lon;
    }
    return [sumLon / notam.coordinates.length, sumLat / notam.coordinates.length];
}
