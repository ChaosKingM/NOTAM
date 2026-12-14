import type { Feature, GeoJsonProperties, Geometry } from 'geojson';
import type { BBox, KmlParseErrorItem, KmlParsedResult, KmlParseResponse } from '../types/kml';

export const MAX_KML_FILE_SIZE_BYTES = 50 * 1024 * 1024;
const MAX_UNCOMPRESSED_KML_BYTES = 75 * 1024 * 1024;
const MAX_FILE_SIZE_MB = Math.round(MAX_KML_FILE_SIZE_BYTES / (1024 * 1024));
const MAX_UNCOMPRESSED_MB = Math.round(MAX_UNCOMPRESSED_KML_BYTES / (1024 * 1024));
const UNSUPPORTED_TAGS = [
  { tag: 'Model', singular: '3D model', plural: '3D models' },
  { tag: 'GroundOverlay', singular: 'image overlay', plural: 'image overlays' },
  { tag: 'PhotoOverlay', singular: 'photo overlay', plural: 'photo overlays' },
  { tag: 'ScreenOverlay', singular: 'screen legend/watermark', plural: 'screen legends/watermarks' },
  { tag: 'NetworkLink', singular: 'external linked file', plural: 'external linked files' },
] as const;

function formatHumanList(items: readonly string[]): string {
  if (items.length <= 1) return items[0] || '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

/**
 * Uploads KML/KMZ files to the Node.js backend parser (`POST /api/kml/parse`).
 * If the backend endpoint is unavailable (e.g., static GitHub Pages hosting),
 * transparently falls back to in-browser parsing via lazy-loaded modules.
 */
export async function parseKmlFiles(files: FileList | readonly File[]): Promise<KmlParseResponse> {
  const fileList = Array.from(files || []);
  if (fileList.length === 0) {
    return { results: [], errors: [], mode: 'server' };
  }

  // Pre-validate size locally so oversized files (e.g. 400 MB nationwide datasets) fail immediately
  const validFiles: File[] = [];
  const preErrors: KmlParseErrorItem[] = [];

  for (const file of fileList) {
    if (file.size > MAX_KML_FILE_SIZE_BYTES) {
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      preErrors.push({
        fileName: file.name || 'unknown',
        error: `File "${file.name}" (${sizeMb} MB) exceeds the ${MAX_FILE_SIZE_MB} MB size limit.`,
        code: 'FILE_TOO_LARGE',
        statusCode: 413,
      });
    } else {
      validFiles.push(file);
    }
  }

  if (validFiles.length === 0) {
    return { results: [], errors: preErrors, mode: 'server' };
  }

  const formData = new FormData();
  validFiles.forEach((file) => formData.append('files', file, file.name));

  try {
    const response = await fetch('/api/kml/parse', {
      method: 'POST',
      body: formData,
    });

    const contentType = response.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');

    if ((response.status === 404 || response.status === 405) && !isJson) {
      const fb = await parseKmlFilesClientFallback(validFiles);
      return { ...fb, errors: [...preErrors, ...fb.errors] };
    }

    if (!isJson) {
      const fb = await parseKmlFilesClientFallback(validFiles);
      return { ...fb, errors: [...preErrors, ...fb.errors] };
    }

    const payload = (await response.json()) as {
      results?: KmlParsedResult[];
      errors?: KmlParseErrorItem[];
      error?: string;
    };
    const results = Array.isArray(payload.results) ? payload.results : [];
    const errors = [...preErrors, ...(Array.isArray(payload.errors) ? payload.errors : [])];

    if (!response.ok && errors.length === preErrors.length && payload.error) {
      errors.push({ fileName: validFiles[0]?.name || 'upload', error: payload.error });
    }

    return { results, errors, mode: 'server' };
  } catch {
    const fb = await parseKmlFilesClientFallback(validFiles);
    return { ...fb, errors: [...preErrors, ...fb.errors] };
  }
}

function collectValidPositions(coords: unknown, out: [number, number][]): void {
  if (!Array.isArray(coords)) return;
  if (coords.length >= 2 && typeof coords[0] === 'number' && typeof coords[1] === 'number') {
    const [lon, lat] = coords;
    if (
      Number.isFinite(lon) &&
      Number.isFinite(lat) &&
      lon >= -180 &&
      lon <= 180 &&
      lat >= -90 &&
      lat <= 90
    ) {
      out.push([lon, lat]);
    }
    return;
  }
  for (const child of coords) {
    collectValidPositions(child, out);
  }
}

function extractGeometryPositions(
  geometry: Geometry | null | undefined,
  out: [number, number][] = []
): [number, number][] {
  if (!geometry || typeof geometry !== 'object') return out;
  if (geometry.type === 'GeometryCollection' && Array.isArray(geometry.geometries)) {
    geometry.geometries.forEach((g) => extractGeometryPositions(g, out));
  } else if ('coordinates' in geometry) {
    collectValidPositions(geometry.coordinates, out);
  }
  return out;
}

function flattenGeometry(
  geometry: Geometry | null | undefined,
  out: Geometry[] = [],
  depth = 0
): Geometry[] {
  if (!geometry || typeof geometry !== 'object' || depth > 16) return out;
  if (geometry.type === 'GeometryCollection' && Array.isArray(geometry.geometries)) {
    for (const subGeom of geometry.geometries) {
      flattenGeometry(subGeom, out, depth + 1);
    }
    return out;
  }
  if (extractGeometryPositions(geometry).length > 0) {
    out.push(geometry);
  }
  return out;
}

function normalizeFeatures(
  features: readonly Feature<Geometry | null, GeoJsonProperties>[]
): Feature<Geometry, GeoJsonProperties>[] {
  const out: Feature<Geometry, GeoJsonProperties>[] = [];
  for (const feat of features) {
    if (!feat || !feat.geometry) continue;
    for (const geom of flattenGeometry(feat.geometry)) {
      out.push({
        type: 'Feature',
        properties: { ...(feat.properties || {}) },
        geometry: geom,
      });
    }
  }
  return out;
}

function computeBbox(features: readonly Feature<Geometry, GeoJsonProperties>[]): BBox | null {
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
 * Lazily imports bundled @tmcw/togeojson and jszip chunks only when no backend is reachable.
 */
async function parseKmlFilesClientFallback(fileList: File[]): Promise<KmlParseResponse> {
  const results: KmlParsedResult[] = [];
  const errors: KmlParseErrorItem[] = [];

  let kmlToGeoJson: (doc: Document) => { features?: Feature<Geometry | null, GeoJsonProperties>[] };
  let JSZipLoader: typeof import('jszip') | null = null;

  try {
    const mod = await import('@tmcw/togeojson');
    kmlToGeoJson = mod.kml;
  } catch {
    return {
      results: [],
      errors: [
        {
          fileName: 'KML Parser',
          error: 'KML backend is offline and browser fallback module could not be loaded.',
        },
      ],
      mode: 'client-fallback',
    };
  }

  for (const file of fileList) {
    const fileName = file.name || 'unknown';
    const lowerName = fileName.toLowerCase();

    if (!lowerName.endsWith('.kml') && !lowerName.endsWith('.kmz')) {
      errors.push({
        fileName,
        error: `Unsupported extension for "${fileName}". Only .kml and .kmz are allowed.`,
      });
      continue;
    }
    if (file.size === 0) {
      errors.push({ fileName, error: `File "${fileName}" is empty.` });
      continue;
    }
    if (file.size > MAX_KML_FILE_SIZE_BYTES) {
      errors.push({
        fileName,
        error: `File "${fileName}" exceeds the ${MAX_FILE_SIZE_MB} MB size limit.`,
      });
      continue;
    }

    try {
      let kmlText = '';
      if (lowerName.endsWith('.kmz')) {
        if (!JSZipLoader) {
          const mod = await import('jszip');
          JSZipLoader = mod.default || mod;
        }
        const zip = await JSZipLoader.loadAsync(await file.arrayBuffer());
        const kmlEntries = Object.values(zip.files).filter(
          (e) => !e.dir && e.name.toLowerCase().endsWith('.kml') && !e.name.startsWith('__MACOSX/')
        );
        if (kmlEntries.length === 0) {
          throw new Error(`KMZ archive "${fileName}" does not contain any .kml file.`);
        }
        const primary =
          kmlEntries.find((e) => e.name.toLowerCase() === 'doc.kml') ||
          kmlEntries.find((e) => (e.name.split('/').pop() || '').toLowerCase() === 'doc.kml') ||
          kmlEntries[0];

        // Fast pre-check on ZIP header uncompressed size + streaming byte guard against zip-bombs
        type StreamableZipEntry = typeof primary & {
          _data?: { uncompressedSize?: number };
          internalStream?: (type: 'uint8array') => {
            on: (event: 'data' | 'error' | 'end', cb: (...args: unknown[]) => void) => unknown;
            pause: () => unknown;
            resume: () => unknown;
          };
        };
        const streamable = primary as StreamableZipEntry;
        const declaredSize = streamable._data?.uncompressedSize;
        if (typeof declaredSize === 'number' && declaredSize > MAX_UNCOMPRESSED_KML_BYTES) {
          throw new Error(
            `Uncompressed KML inside "${fileName}" exceeds the ${MAX_UNCOMPRESSED_MB} MB safety limit.`
          );
        }

        let decompressedBytes: Uint8Array;
        if (typeof streamable.internalStream === 'function') {
          decompressedBytes = await new Promise<Uint8Array>((resolve, reject) => {
            const chunks: Uint8Array[] = [];
            let totalBytes = 0;
            let settled = false;

            const stream = streamable.internalStream!('uint8array');
            stream.on('data', (rawChunk: unknown) => {
              if (settled) return;
              const chunk = rawChunk as Uint8Array;
              totalBytes += chunk.byteLength;
              if (totalBytes > MAX_UNCOMPRESSED_KML_BYTES) {
                settled = true;
                stream.pause();
                reject(
                  new Error(
                    `Uncompressed KML inside "${fileName}" exceeds the ${MAX_UNCOMPRESSED_MB} MB safety limit.`
                  )
                );
                return;
              }
              chunks.push(chunk);
            });
            stream.on('error', () => {
              if (settled) return;
              settled = true;
              reject(new Error(`Failed to decompress "${primary.name}" from "${fileName}".`));
            });
            stream.on('end', () => {
              if (settled) return;
              settled = true;
              const merged = new Uint8Array(totalBytes);
              let offset = 0;
              for (const chunk of chunks) {
                merged.set(chunk, offset);
                offset += chunk.byteLength;
              }
              resolve(merged);
            });
            stream.resume();
          });
        } else {
          decompressedBytes = await primary.async('uint8array');
          if (decompressedBytes.byteLength > MAX_UNCOMPRESSED_KML_BYTES) {
            throw new Error(
              `Uncompressed KML inside "${fileName}" exceeds the ${MAX_UNCOMPRESSED_MB} MB safety limit.`
            );
          }
        }

        kmlText = new TextDecoder('utf-8').decode(decompressedBytes);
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

      const skippedParts: string[] = [];
      for (const { tag, singular, plural } of UNSUPPORTED_TAGS) {
        const nodes = doc.getElementsByTagName(tag);
        if (nodes.length > 0) {
          const count = nodes.length;
          skippedParts.push(`${count} ${count === 1 ? singular : plural}`);
          if (tag === 'Model') {
            Array.from(nodes).forEach((n) => n.parentNode && n.parentNode.removeChild(n));
          }
        }
      }
      const warnings =
        skippedParts.length > 0
          ? [
              `Skipped ${formatHumanList(skippedParts)} (2D map only displays shapes, routes, and points).`,
            ]
          : [];

      const rawGeoJson = kmlToGeoJson(doc);
      const features = normalizeFeatures(
        Array.isArray(rawGeoJson?.features) ? rawGeoJson.features : []
      );
      if (features.length === 0) {
        const hint = warnings.length > 0 ? ` (${warnings.join(' ')})` : '';
        throw new Error(`File "${fileName}" contains no valid 2D geometries to display.${hint}`);
      }

      results.push({
        fileName,
        geojson: { type: 'FeatureCollection', features },
        featureCount: features.length,
        bbox: computeBbox(features),
        warnings,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : `Failed to parse "${fileName}".`;
      errors.push({ fileName, error: msg });
    }
  }

  return { results, errors, mode: 'client-fallback' };
}
