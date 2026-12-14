import type { Feature, FeatureCollection, GeoJsonProperties, Geometry } from 'geojson';
import type { NotamItem } from '../types/notam';
import { createCircleFeature } from '../utils/geo-utils';

function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

export function buildExportFileName(notam: NotamItem, extension: 'csv' | 'geojson'): string {
  const base = (notam.notamId || notam.geometryType || 'notam').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `notam_${base}.${extension}`;
}

/**
 * Formats a compact NOTAM timestamp (e.g. `2507211200` -> `25-07-21 12:00Z`) for telemetry display.
 */
export function formatNotamTimestamp(raw: string): string {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return 'N/A';
  if (trimmed === 'PERM' || trimmed === 'EST') return trimmed;

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 10) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 6)} ${digits.slice(6, 8)}:${digits.slice(8, 10)}Z`;
  }
  if (digits.length === 6) {
    return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4, 6)}`;
  }
  return trimmed;
}

export function buildNotamCsv(notam: NotamItem): string {
  const explicit = (notam.coordinates || []).filter((c) => !c.isGenerated);
  const rows = [
    ['Attribute', 'Value'],
    ['NotamID', notam.notamId || 'N/A'],
    ['Type', notam.geometryType],
    ['RadiusNM', notam.radius ?? 'N/A'],
    ['Coordinates', explicit.map((c) => `${c.lat},${c.lon}`).join(';')],
    ['Altitude', (notam.altitudes || []).join(';')],
    ['Dates', (notam.dates || []).join('-')],
    ['RawNOTAM', notam.fullRaw || notam.raw || ''],
  ];

  return rows.map((r) => r.map(csvEscape).join(',')).join('\n');
}

/**
 * Converts a single parsed NOTAM into a standards-compliant GeoJSON FeatureCollection
 * suitable for QGIS, ForeFlight, Google Earth, or MapLibre re-import.
 */
export function buildNotamGeoJson(
  notam: NotamItem
): FeatureCollection<Geometry, GeoJsonProperties> {
  const properties: GeoJsonProperties = {
    notamId: notam.notamId,
    geometryType: notam.geometryType,
    radiusNm: notam.radius,
    altitudes: notam.altitudes,
    dates: notam.dates,
    navaids: notam.navaids,
    raw: notam.fullRaw || notam.raw,
  };

  const features: Feature<Geometry, GeoJsonProperties>[] = [];
  const coords = notam.coordinates || [];

  if (notam.geometryType === 'RADIUS' && notam.radius && coords[0]) {
    const circle = createCircleFeature(coords[0].lon, coords[0].lat, notam.radius);
    features.push({
      type: 'Feature',
      properties,
      geometry: circle.geometry,
    });
  } else if (notam.geometryType === 'AREA' && coords.length >= 3) {
    const ring = coords.map((c) => [c.lon, c.lat]);
    ring.push(ring[0]);
    features.push({
      type: 'Feature',
      properties,
      geometry: { type: 'Polygon', coordinates: [ring] },
    });
  } else if (notam.geometryType === 'ROUTE' && coords.length >= 2) {
    features.push({
      type: 'Feature',
      properties,
      geometry: {
        type: 'LineString',
        coordinates: coords.map((c) => [c.lon, c.lat]),
      },
    });
  } else if (coords[0]) {
    features.push({
      type: 'Feature',
      properties,
      geometry: {
        type: 'Point',
        coordinates: [coords[0].lon, coords[0].lat],
      },
    });
  }

  return {
    type: 'FeatureCollection',
    features,
  };
}

function triggerFileDownload(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

export async function copyNotamRaw(notam: NotamItem): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(notam.fullRaw || notam.raw || '');
    return true;
  } catch {
    return false;
  }
}

export async function copyNotamJson(notam: NotamItem): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(JSON.stringify(notam, null, 2));
    return true;
  } catch {
    return false;
  }
}

export function downloadNotamCsv(notam: NotamItem): void {
  const csv = buildNotamCsv(notam);
  triggerFileDownload(csv, 'text/csv;charset=utf-8', buildExportFileName(notam, 'csv'));
}

export function downloadNotamGeoJson(notam: NotamItem): void {
  const geojson = JSON.stringify(buildNotamGeoJson(notam), null, 2);
  triggerFileDownload(
    geojson,
    'application/geo+json;charset=utf-8',
    buildExportFileName(notam, 'geojson')
  );
}
