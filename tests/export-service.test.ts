import { describe, expect, it } from 'vitest';
import type { NotamItem } from '../src/frontend/src/types/notam';
import {
  buildExportFileName,
  buildNotamCsv,
  buildNotamGeoJson,
  formatNotamTimestamp,
} from '../src/frontend/src/services/export-service';

function makeSampleNotam(overrides: Partial<NotamItem> = {}): NotamItem {
  return {
    notamId: '!PNM 07/580',
    raw: '!PNM 07/580 ZMP OBST WIND TURBINE 5NM RADIUS OF 442334N0984821W 2381FT (590FT AGL)',
    fullRaw:
      '!PNM 07/580 ZMP OBST WIND TURBINE 5NM RADIUS OF 442334N0984821W 2381FT (590FT AGL) 2507211200-2507282359',
    coordinates: [{ lat: 44.3928, lon: -98.8058 }],
    altitudes: ['2381FT MSL', '590FT AGL'],
    altitudeEntries: [],
    altitudeSummary: {
      minFt: 590,
      maxFt: 2381,
      datums: ['MSL', 'AGL'],
      hasAgl: true,
      hasMsl: true,
      hasFl: false,
      hasSfc: false,
      hasUnl: false,
    },
    dates: ['2507211200', '2507282359'],
    geometryType: 'RADIUS',
    radius: 5,
    navaids: [],
    description: '',
    ...overrides,
  };
}

describe('NOTAM Export Service (CSV, GeoJSON & Telemetry Formatting)', () => {
  it('builds sanitized export filenames for CSV and GeoJSON', () => {
    const notam = makeSampleNotam();
    expect(buildExportFileName(notam, 'csv')).toBe('notam__PNM_07_580.csv');
    expect(buildExportFileName(notam, 'geojson')).toBe('notam__PNM_07_580.geojson');
  });

  it('formats 10-digit UTC timestamps, 6-digit dates, and PERM cleanly', () => {
    expect(formatNotamTimestamp('2507211200')).toBe('25-07-21 12:00Z');
    expect(formatNotamTimestamp('260101')).toBe('26-01-01');
    expect(formatNotamTimestamp('PERM')).toBe('PERM');
    expect(formatNotamTimestamp('')).toBe('N/A');
  });

  it('generates properly quoted RFC 4180 CSV rows', () => {
    const csv = buildNotamCsv(makeSampleNotam({ fullRaw: 'TEST "QUOTED" NOTAM' }));
    expect(csv).toContain('"Attribute","Value"');
    expect(csv).toContain('"NotamID","!PNM 07/580"');
    expect(csv).toContain('"RadiusNM","5"');
    expect(csv).toContain('"RawNOTAM","TEST ""QUOTED"" NOTAM"');
  });

  it('builds valid GeoJSON FeatureCollections for RADIUS, AREA, ROUTE, and POINT NOTAMs', () => {
    const radiusGeo = buildNotamGeoJson(makeSampleNotam());
    expect(radiusGeo.type).toBe('FeatureCollection');
    expect(radiusGeo.features).toHaveLength(1);
    expect(radiusGeo.features[0].geometry.type).toBe('Polygon');
    expect(radiusGeo.features[0].properties?.notamId).toBe('!PNM 07/580');

    const areaGeo = buildNotamGeoJson(
      makeSampleNotam({
        geometryType: 'AREA',
        radius: null,
        coordinates: [
          { lat: 40, lon: -100 },
          { lat: 40, lon: -99 },
          { lat: 41, lon: -99 },
        ],
      })
    );
    expect(areaGeo.features[0].geometry.type).toBe('Polygon');

    const routeGeo = buildNotamGeoJson(
      makeSampleNotam({
        geometryType: 'ROUTE',
        radius: null,
        coordinates: [
          { lat: 40, lon: -100 },
          { lat: 41, lon: -99 },
        ],
      })
    );
    expect(routeGeo.features[0].geometry.type).toBe('LineString');

    const pointGeo = buildNotamGeoJson(
      makeSampleNotam({
        geometryType: 'POINT',
        radius: null,
        coordinates: [{ lat: 40, lon: -100 }],
      })
    );
    expect(pointGeo.features[0].geometry.type).toBe('Point');
  });
});
