import { describe, expect, it } from 'vitest';
import {
  analyzeNotam,
  matchesAltitudeFilter,
  parseAltitudes,
} from '../src/frontend/src/parser/notam-parser';
import {
  createCircleFeature,
  dmsToDecimal,
  getNotamBounds,
} from '../src/frontend/src/utils/geo-utils';

describe('NOTAM Parser & Geo Utilities (TypeScript)', () => {
  it('parses UAS radius NOTAM with decimal seconds, notamId, fullRaw, and SFC-AGL altitudes', () => {
    const raw =
      '!PNM 05/024 ZMP AIRSPACE UAS WI AN AREA DEFINED AS 12NM RADIUS OF 410526.50N0990439.70W (12.4NM SSW 0F4) SFC-150FT AGL 2605021300-2605040300';
    const results = analyzeNotam(raw);

    expect(results).toHaveLength(1);
    const n = results[0];
    expect(n.notamId).toBe('!PNM 05/024');
    expect(n.fullRaw).toBe(raw.toUpperCase());
    expect(n.geometryType).toBe('RADIUS');
    expect(n.radius).toBe(12);
    expect(n.coordinates).toHaveLength(1);
    expect(Math.abs(n.coordinates[0].lat - 41.090694)).toBeLessThan(0.0001);
    expect(Math.abs(n.coordinates[0].lon - -99.077694)).toBeLessThan(0.0001);
    expect(n.dates).toEqual(['2605021300', '2605040300']);

    expect(n.altitudeSummary.hasSfc).toBe(true);
    expect(n.altitudeSummary.hasAgl).toBe(true);
    expect(n.altitudeSummary.minFt).toBe(0);
    expect(n.altitudeSummary.maxFt).toBe(150);
  });

  it('parseAltitudes distinguishes AGL, MSL, FL, SFC, and UNL accurately', () => {
    const obst = parseAltitudes('2381FT (590FT AGL)');
    expect(obst.summary.hasMsl).toBe(true);
    expect(obst.summary.hasAgl).toBe(true);
    expect(obst.entries.map((e) => [e.valueFt, e.datum])).toEqual([
      [2381, 'MSL'],
      [590, 'AGL'],
    ]);

    const flRange = parseAltitudes('FL180-FL240');
    expect(flRange.summary.hasFl).toBe(true);
    expect(flRange.summary.minFt).toBe(18000);
    expect(flRange.summary.maxFt).toBe(24000);

    const sharedRange = parseAltitudes('1500-5000FT MSL');
    expect(sharedRange.entries.map((e) => [e.valueFt, e.datum])).toEqual([
      [1500, 'MSL'],
      [5000, 'MSL'],
    ]);

    const unl = parseAltitudes('SFC-UNL');
    expect(unl.summary.hasSfc).toBe(true);
    expect(unl.summary.hasUnl).toBe(true);
  });

  it('matchesAltitudeFilter respects AGL vs MSL vs FL and optional FL-MSL cross-matching', () => {
    const aglNotam = analyzeNotam(
      '!PNM 05/024 ZMP AIRSPACE UAS WI AN AREA DEFINED AS 5NM RADIUS OF 410526N0990439W SFC-400FT AGL 2605021300-2605040300'
    )[0];
    const mslNotam = analyzeNotam(
      '!PNM 05/025 ZMP AIRSPACE WI AN AREA DEFINED AS 5NM RADIUS OF 410526N0990439W 5000-12000FT MSL 2605021300-2605040300'
    )[0];
    const flNotam = analyzeNotam(
      '!PNM 05/026 ZMP AIRSPACE WI AN AREA DEFINED AS 5NM RADIUS OF 410526N0990439W FL180-FL240 2605021300-2605040300'
    )[0];

    expect(matchesAltitudeFilter(aglNotam, { datum: 'AGL', minFt: 0, maxFt: 500 })).toBe(true);
    expect(matchesAltitudeFilter(aglNotam, { datum: 'AGL', minFt: 500, maxFt: 1000 })).toBe(false);
    expect(matchesAltitudeFilter(mslNotam, { datum: 'AGL' })).toBe(false);
    expect(matchesAltitudeFilter(flNotam, { datum: 'AGL' })).toBe(false);

    expect(
      matchesAltitudeFilter(mslNotam, {
        datum: 'MSL',
        minFt: 10000,
        maxFt: 15000,
        treatFlAsMsl: false,
      })
    ).toBe(true);
    expect(
      matchesAltitudeFilter(flNotam, {
        datum: 'MSL',
        minFt: 15000,
        maxFt: 20000,
        treatFlAsMsl: false,
      })
    ).toBe(false);

    expect(
      matchesAltitudeFilter(flNotam, {
        datum: 'MSL',
        minFt: 15000,
        maxFt: 20000,
        treatFlAsMsl: true,
      })
    ).toBe(true);
    expect(
      matchesAltitudeFilter(flNotam, {
        datum: 'MSL',
        minFt: 5000,
        maxFt: 10000,
        treatFlAsMsl: true,
      })
    ).toBe(false);

    expect(
      matchesAltitudeFilter(flNotam, {
        datum: 'FL',
        minFt: 18000,
        maxFt: 22000,
        treatFlAsMsl: false,
      })
    ).toBe(true);
    expect(
      matchesAltitudeFilter(mslNotam, {
        datum: 'FL',
        minFt: 10000,
        maxFt: 15000,
        treatFlAsMsl: false,
      })
    ).toBe(false);
    expect(
      matchesAltitudeFilter(mslNotam, {
        datum: 'FL',
        minFt: 10000,
        maxFt: 15000,
        treatFlAsMsl: true,
      })
    ).toBe(true);
  });

  it('handles WI A LINE FROM as ROUTE, PERM dates, and COUNTER-CLOCKWISE arcs', () => {
    const lineNotam = analyzeNotam(
      '!ZMP 01/100 ZMP AIRSPACE WI A LINE FROM 480000N1010000W TO 481500N1013000W 2601010000-PERM'
    )[0];
    expect(lineNotam.geometryType).toBe('ROUTE');
    expect(lineNotam.dates).toEqual(['2601010000', 'PERM']);
    expect(lineNotam.coordinates).toHaveLength(2);

    const arcNotam = analyzeNotam(
      '!ZMP 02/200 ZMP AIRSPACE WI AN AREA DEFINED AS 482000N1012000W TO 482000N1010000W THEN COUNTER-CLOCKWISE ON A 10NM ARC CENTERED ON 481500N1011000W TO POINT OF ORIGIN SFC-5000FT MSL 2601010000-2601020000'
    )[0];
    expect(arcNotam.geometryType).toBe('AREA');
    expect(arcNotam.coordinates.length).toBeGreaterThan(10);
  });

  it('geodesic circle & dmsToDecimal validate bounds accurately at high latitude (~48N)', () => {
    expect(dmsToDecimal('950000N')).toBeNull();
    expect(dmsToDecimal('1900000W')).toBeNull();

    const circle = createCircleFeature(-101.358, 48.415, 25);
    expect(circle.geometry.type).toBe('Polygon');
    expect(circle.geometry.coordinates[0]).toHaveLength(65);

    const bounds = getNotamBounds({
      geometryType: 'RADIUS',
      radius: 25,
      coordinates: [{ lat: 48.415, lon: -101.358 }],
    });
    expect(bounds).not.toBeNull();
    expect(Math.abs(bounds![1][1] - bounds![0][1] - 50 / 60)).toBeLessThan(0.01);
  });

  it('parses real Grand Forks AFB, ND USAF 2-part TFR (!FDC 6/4116) accurately', () => {
    const gfkNotam = `!FDC 6/4116 ZMP PART 1 OF 2 AIRSPACE ND..AIRSPACE GRAND FORKS AFB, ND..TEMPORARY FLIGHT RESTRICTIONS. NOVEMBER 1, 2026-MARCH 14, 2027 LOCAL. PURSUANT TO 49 USC 40103(B)(3), THE FEDERAL AVIATION ADMINISTRATION (FAA) CLASSIFIES THE AIRSPACE DEFINED IN THIS NOTAM AS 'NTL DEFENSE AIRSPACE'. PURSUANT TO 14 CFR 99.7, SPECIAL SECURITY INSTRUCTIONS, ALL ACFT FLT OPS ARE PROHIBITED: WI AN AREA DEFINED AS 480100N0972331W (GFK285009.1) TO 475430N0972331W (GFK243008.8) TO 475430N0972701W (GFK246011) TO 480100N0972701W (GFK280011.3) TO 2611010700-2703140659 END PART 1 OF 2
!FDC 6/4116 ZMP PART 2 OF 2 POINT OF ORIGIN SFC-2400FT MSL EFFECTIVE 2611010700 UTC (0100 LOCAL 11/01/26) UNTIL 2703140659 UTC (0059 LOCAL 03/14/27). WI AN AREA DEFINED AS 480840N0972230W TO 474640N0972230W THEN CLOCKWISE ON A 11NM ARC CENTERED ON 475740N0972230W TO POINT OF ORIGIN 2400FT MSL-FL180 EFFECTIVE 2611010700 UTC (0100 LOCAL 11/01/26) UNTIL 2703140659 UTC (0059 LOCAL 03/14/27). 2611010700-2703140659 END PART 2 OF 2`;

    const results = analyzeNotam(gfkNotam);
    expect(results).toHaveLength(2);

    const inner = results[0];
    expect(inner.notamId).toBe('!FDC 6/4116');
    expect(inner.geometryType).toBe('AREA');
    expect(inner.coordinates).toHaveLength(4);
    expect(inner.altitudes).toEqual(['SFC', '2400FT MSL']);
    expect(inner.dates).toEqual(['2611010700', '2703140659']);
    expect(inner.fullRaw).toContain('PART 1 OF 2');
    expect(inner.fullRaw).toContain('PART 2 OF 2');

    const outer = results[1];
    expect(outer.notamId).toBe('!FDC 6/4116');
    expect(outer.geometryType).toBe('AREA');
    expect(outer.altitudes).toEqual(['2400FT MSL', 'FL180']);
    const explicitOuter = outer.coordinates.filter((c) => !c.isGenerated);
    expect(explicitOuter).toHaveLength(2);
    const lons = outer.coordinates.map((c) => c.lon);
    expect(Math.max(...lons)).toBeLessThanOrEqual(-97.3749);
    expect(Math.min(...lons)).toBeLessThan(-97.63);
    expect(Math.min(...lons)).toBeGreaterThan(-97.67);

    expect(
      matchesAltitudeFilter(inner, { datum: 'MSL', minFt: 0, maxFt: 2000, treatFlAsMsl: false })
    ).toBe(true);
    expect(
      matchesAltitudeFilter(outer, { datum: 'MSL', minFt: 0, maxFt: 2000, treatFlAsMsl: false })
    ).toBe(false);
    expect(
      matchesAltitudeFilter(inner, {
        datum: 'FL',
        minFt: 10000,
        maxFt: 18000,
        treatFlAsMsl: false,
      })
    ).toBe(false);
    expect(
      matchesAltitudeFilter(outer, {
        datum: 'FL',
        minFt: 10000,
        maxFt: 18000,
        treatFlAsMsl: false,
      })
    ).toBe(true);
    expect(matchesAltitudeFilter(inner, { datum: 'AGL' })).toBe(false);
    expect(matchesAltitudeFilter(outer, { datum: 'AGL' })).toBe(false);
  });
});
