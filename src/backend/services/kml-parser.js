const path = require('path');
const JSZip = require('jszip');
const { DOMParser } = require('@xmldom/xmldom');

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB upload limit
const MAX_UNCOMPRESSED_KML_BYTES = 25 * 1024 * 1024; // 25 MB zip-bomb guard

const ALLOWED_EXTENSIONS = new Set(['.kml', '.kmz']);

// Browsers and OSes report varied MIME types for KML/KMZ files (sometimes empty or octet-stream)
const ALLOWED_MIME_TYPES = new Set([
  '',
  'application/octet-stream',
  'application/vnd.google-earth.kml+xml',
  'application/vnd.google-earth.kmz',
  'application/xml',
  'text/xml',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
  'multipart/x-zip'
]);

const UNSUPPORTED_TAGS = [
  { tag: 'Model', label: '3D <Model>' },
  { tag: 'GroundOverlay', label: '<GroundOverlay>' },
  { tag: 'PhotoOverlay', label: '<PhotoOverlay>' },
  { tag: 'ScreenOverlay', label: '<ScreenOverlay>' },
  { tag: 'NetworkLink', label: '<NetworkLink>' }
];

class KmlParseError extends Error {
  constructor(message, statusCode = 400, code = 'KML_PARSE_ERROR', warnings = []) {
    super(message);
    this.name = 'KmlParseError';
    this.statusCode = statusCode;
    this.code = code;
    this.warnings = warnings;
  }
}

let cachedToGeoJson = null;
async function getToGeoJson() {
  if (!cachedToGeoJson) {
    cachedToGeoJson = await import('@tmcw/togeojson');
  }
  return cachedToGeoJson;
}

/**
 * Validates file extension, MIME type, size, and non-empty buffer.
 */
function validateUpload({ originalname, mimetype, buffer, size }) {
  if (!originalname || typeof originalname !== 'string') {
    throw new KmlParseError('Missing file name.', 400, 'MISSING_FILENAME');
  }

  const ext = path.extname(originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new KmlParseError(
      `Unsupported file extension "${ext || 'none'}". Only .kml and .kmz files are accepted.`,
      400,
      'INVALID_EXTENSION'
    );
  }

  const normalizedMime = (mimetype || '').toLowerCase().split(';')[0].trim();
  if (normalizedMime && !ALLOWED_MIME_TYPES.has(normalizedMime)) {
    throw new KmlParseError(
      `Unsupported MIME type "${normalizedMime}" for ${originalname}.`,
      400,
      'INVALID_MIME_TYPE'
    );
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new KmlParseError(
      `File "${originalname}" is empty.`,
      400,
      'EMPTY_FILE'
    );
  }

  const byteSize = typeof size === 'number' ? size : buffer.length;
  if (byteSize > MAX_FILE_SIZE_BYTES || buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new KmlParseError(
      `File "${originalname}" exceeds the maximum allowed size of ${Math.round(MAX_FILE_SIZE_BYTES / (1024 * 1024))} MB.`,
      413,
      'FILE_TOO_LARGE'
    );
  }

  return ext;
}

/**
 * Extracts the primary KML text from a KMZ archive in memory.
 * Prefers root doc.kml, then any doc.kml, then the first .kml entry found.
 */
async function extractKmlFromKmz(buffer, fileName) {
  let zip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch (err) {
    throw new KmlParseError(
      `File "${fileName}" is not a valid or readable KMZ archive.`,
      422,
      'CORRUPT_KMZ'
    );
  }

  const kmlEntries = Object.values(zip.files).filter(
    (entry) => !entry.dir && entry.name.toLowerCase().endsWith('.kml') && !entry.name.startsWith('__MACOSX/')
  );

  if (kmlEntries.length === 0) {
    throw new KmlParseError(
      `KMZ archive "${fileName}" does not contain any .kml file.`,
      422,
      'NO_KML_IN_KMZ'
    );
  }

  const primaryEntry =
    kmlEntries.find((e) => e.name.toLowerCase() === 'doc.kml') ||
    kmlEntries.find((e) => path.posix.basename(e.name).toLowerCase() === 'doc.kml') ||
    kmlEntries[0];

  let kmlBuffer;
  try {
    kmlBuffer = await primaryEntry.async('nodebuffer');
  } catch (err) {
    throw new KmlParseError(
      `Failed to decompress "${primaryEntry.name}" from KMZ archive "${fileName}".`,
      422,
      'KMZ_EXTRACT_ERROR'
    );
  }

  if (!kmlBuffer || kmlBuffer.length === 0) {
    throw new KmlParseError(
      `Extracted KML "${primaryEntry.name}" inside "${fileName}" is empty.`,
      422,
      'EMPTY_KML'
    );
  }

  if (kmlBuffer.length > MAX_UNCOMPRESSED_KML_BYTES) {
    throw new KmlParseError(
      `Uncompressed KML inside "${fileName}" exceeds the ${Math.round(MAX_UNCOMPRESSED_KML_BYTES / (1024 * 1024))} MB safety limit.`,
      413,
      'KML_TOO_LARGE'
    );
  }

  return kmlBuffer.toString('utf8');
}

/**
 * Guards against XXE/entity expansion before XML DOM parsing.
 */
function assertSafeXml(xmlText, fileName) {
  if (/<!DOCTYPE\b|<!ENTITY\b/i.test(xmlText)) {
    throw new KmlParseError(
      `File "${fileName}" contains disallowed XML DOCTYPE/ENTITY declarations.`,
      400,
      'UNSAFE_XML'
    );
  }
}

/**
 * Recursively checks whether coordinates in a GeoJSON geometry contain valid finite numbers.
 */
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
    for (const g of geometry.geometries) {
      extractGeometryPositions(g, out);
    }
  } else if (geometry.coordinates) {
    collectValidPositions(geometry.coordinates, out);
  }
  return out;
}

/**
 * Flattens GeometryCollections into individual simple features so MapLibre
 * ['geometry-type'] filters work predictably across Polygons, Lines, and Points.
 */
function normalizeFeatures(features) {
  const normalized = [];

  for (const feat of features) {
    if (!feat || !feat.geometry) continue;

    if (feat.geometry.type === 'GeometryCollection' && Array.isArray(feat.geometry.geometries)) {
      for (const subGeom of feat.geometry.geometries) {
        const positions = extractGeometryPositions(subGeom);
        if (positions.length > 0) {
          normalized.push({
            type: 'Feature',
            properties: { ...(feat.properties || {}) },
            geometry: subGeom
          });
        }
      }
      continue;
    }

    const positions = extractGeometryPositions(feat.geometry);
    if (positions.length > 0) {
      normalized.push({
        type: 'Feature',
        properties: { ...(feat.properties || {}) },
        geometry: feat.geometry
      });
    }
  }

  return normalized;
}

function computeBbox(features) {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;

  for (const feat of features) {
    const positions = extractGeometryPositions(feat.geometry);
    for (const [lon, lat] of positions) {
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  }

  if (!Number.isFinite(minLon)) return null;
  return [minLon, minLat, maxLon, maxLat];
}

/**
 * Detects unsupported 2D elements like <Model> (3D) and returns non-blocking warnings.
 * Also removes <Model> nodes from the DOM prior to conversion so togeojson never chokes on them.
 */
function inspectAndStripUnsupportedNodes(doc) {
  const warnings = [];

  for (const { tag, label } of UNSUPPORTED_TAGS) {
    const nodes = doc.getElementsByTagName(tag);
    if (nodes && nodes.length > 0) {
      const count = nodes.length;
      warnings.push(
        `Ignored ${count} unsupported ${label} element${count > 1 ? 's' : ''} (2D map viewer).`
      );
      if (tag === 'Model') {
        const snapshot = Array.from(nodes);
        for (const node of snapshot) {
          if (node.parentNode) {
            node.parentNode.removeChild(node);
          }
        }
      }
    }
  }

  return warnings;
}

/**
 * Parses an uploaded .kml or .kmz file buffer into a validated GeoJSON FeatureCollection.
 * Performs all work in memory with no disk or database persistence.
 */
async function parseKmlOrKmzFile(file) {
  const ext = validateUpload(file);
  const fileName = path.basename(file.originalname);

  const kmlText =
    ext === '.kmz'
      ? await extractKmlFromKmz(file.buffer, fileName)
      : file.buffer.toString('utf8');

  if (!kmlText.trim()) {
    throw new KmlParseError(`File "${fileName}" contains no KML content.`, 422, 'EMPTY_KML');
  }

  assertSafeXml(kmlText, fileName);

  const xmlErrors = [];
  const parser = new DOMParser({
    onError: (level, msg) => {
      if (level === 'fatalError' || level === 'error') {
        xmlErrors.push(String(msg));
      }
    }
  });

  let doc;
  try {
    doc = parser.parseFromString(kmlText, 'text/xml');
  } catch (err) {
    throw new KmlParseError(
      `File "${fileName}" contains invalid XML and could not be parsed.`,
      422,
      'MALFORMED_XML'
    );
  }

  if (!doc || !doc.documentElement || xmlErrors.length > 0) {
    throw new KmlParseError(
      `File "${fileName}" is malformed XML or corrupted KML.`,
      422,
      'MALFORMED_XML'
    );
  }

  const rootTag = (doc.documentElement.localName || doc.documentElement.tagName || '').toLowerCase();
  if (rootTag !== 'kml') {
    throw new KmlParseError(
      `File "${fileName}" is not a valid KML document (expected <kml> root element, got <${rootTag || 'unknown'}>).`,
      422,
      'INVALID_KML_ROOT'
    );
  }

  const warnings = inspectAndStripUnsupportedNodes(doc);
  const { kml } = await getToGeoJson();

  let rawGeoJson;
  try {
    rawGeoJson = kml(doc);
  } catch (err) {
    throw new KmlParseError(
      `Failed to convert "${fileName}" to GeoJSON: ${err.message}`,
      422,
      'GEOJSON_CONVERSION_FAILED',
      warnings
    );
  }

  const features = normalizeFeatures(Array.isArray(rawGeoJson?.features) ? rawGeoJson.features : []);
  if (features.length === 0) {
    const extraHint = warnings.length > 0 ? ` (${warnings.join(' ')})` : '';
    throw new KmlParseError(
      `File "${fileName}" contains no valid 2D geometries to display.${extraHint}`,
      422,
      'NO_VALID_GEOMETRIES',
      warnings
    );
  }

  const bbox = computeBbox(features);

  return {
    fileName,
    geojson: {
      type: 'FeatureCollection',
      features
    },
    featureCount: features.length,
    bbox,
    warnings
  };
}

module.exports = {
  MAX_FILE_SIZE_BYTES,
  KmlParseError,
  parseKmlOrKmzFile
};
