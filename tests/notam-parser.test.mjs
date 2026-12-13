import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeNotam, parseAltitudes, matchesAltitudeFilter } from '../src/frontend/js/parser/notam-parser.js';
import { dmsToDecimal, createCircleFeature, getNotamBounds } from '../src/frontend/js/utils/geo-utils.js';

test('parses UAS radius NOTAM with decimal seconds, notamId, fullRaw, and SFC-AGL altitudes', () => {
    const raw =
        '!PNM 05/024 ZMP AIRSPACE UAS WI AN AREA DEFINED AS 12NM RADIUS OF 410526.50N0990439.70W (12.4NM SSW 0F4) SFC-150FT AGL 2605021300-2605040300';
    const results = analyzeNotam(raw);

    assert.equal(results.length, 1);
    const n = results[0];
    assert.equal(n.notamId, '!PNM 05/024');
    assert.equal(n.fullRaw, raw.toUpperCase());
    assert.equal(n.geometryType, 'RADIUS');
    assert.equal(n.radius, 12);
    assert.equal(n.coordinates.length, 1);
    assert.ok(Math.abs(n.coordinates[0].lat - 41.090694) < 0.0001);
    assert.ok(Math.abs(n.coordinates[0].lon - -99.077694) < 0.0001);
    assert.deepEqual(n.dates, ['2605021300', '2605040300']);

    assert.equal(n.altitudeSummary.hasSfc, true);
    assert.equal(n.altitudeSummary.hasAgl, true);
    assert.equal(n.altitudeSummary.minFt, 0);
    assert.equal(n.altitudeSummary.maxFt, 150);
});

test('parseAltitudes distinguishes AGL, MSL, FL, SFC, and UNL accurately', () => {
    const obst = parseAltitudes('2381FT (590FT AGL)');
    assert.equal(obst.summary.hasMsl, true);
    assert.equal(obst.summary.hasAgl, true);
    assert.deepEqual(
        obst.entries.map((e) => [e.valueFt, e.datum]),
        [
            [2381, 'MSL'],
            [590, 'AGL']
        ]
    );

    const flRange = parseAltitudes('FL180-FL240');
    assert.equal(flRange.summary.hasFl, true);
    assert.equal(flRange.summary.minFt, 18000);
    assert.equal(flRange.summary.maxFt, 24000);

    const sharedRange = parseAltitudes('1500-5000FT MSL');
    assert.deepEqual(
        sharedRange.entries.map((e) => [e.valueFt, e.datum]),
        [
            [1500, 'MSL'],
            [5000, 'MSL']
        ]
    );

    const unl = parseAltitudes('SFC-UNL');
    assert.equal(unl.summary.hasSfc, true);
    assert.equal(unl.summary.hasUnl, true);
});

test('matchesAltitudeFilter respects AGL vs MSL vs FL and optional FL-MSL cross-matching', () => {
    const aglNotam = analyzeNotam(
        '!PNM 05/024 ZMP AIRSPACE UAS WI AN AREA DEFINED AS 5NM RADIUS OF 410526N0990439W SFC-400FT AGL 2605021300-2605040300'
    )[0];
    const mslNotam = analyzeNotam(
        '!PNM 05/025 ZMP AIRSPACE WI AN AREA DEFINED AS 5NM RADIUS OF 410526N0990439W 5000-12000FT MSL 2605021300-2605040300'
    )[0];
    const flNotam = analyzeNotam(
        '!PNM 05/026 ZMP AIRSPACE WI AN AREA DEFINED AS 5NM RADIUS OF 410526N0990439W FL180-FL240 2605021300-2605040300'
    )[0];

    // AGL datum strictly matches AGL only
    assert.equal(matchesAltitudeFilter(aglNotam, { datum: 'AGL', minFt: 0, maxFt: 500 }), true);
    assert.equal(matchesAltitudeFilter(aglNotam, { datum: 'AGL', minFt: 500, maxFt: 1000 }), false);
    assert.equal(matchesAltitudeFilter(mslNotam, { datum: 'AGL' }), false);
    assert.equal(matchesAltitudeFilter(flNotam, { datum: 'AGL' }), false);

    // MSL datum without FL cross-match
    assert.equal(matchesAltitudeFilter(mslNotam, { datum: 'MSL', minFt: 10000, maxFt: 15000, treatFlAsMsl: false }), true);
    assert.equal(matchesAltitudeFilter(flNotam, { datum: 'MSL', minFt: 15000, maxFt: 20000, treatFlAsMsl: false }), false);

    // MSL datum WITH FL cross-match (FL180 = 18000 ft overlaps 15000..20000)
    assert.equal(matchesAltitudeFilter(flNotam, { datum: 'MSL', minFt: 15000, maxFt: 20000, treatFlAsMsl: true }), true);
    assert.equal(matchesAltitudeFilter(flNotam, { datum: 'MSL', minFt: 5000, maxFt: 10000, treatFlAsMsl: true }), false);

    // FL datum WITH and WITHOUT MSL cross-match
    assert.equal(matchesAltitudeFilter(flNotam, { datum: 'FL', minFt: 18000, maxFt: 22000, treatFlAsMsl: false }), true);
    assert.equal(matchesAltitudeFilter(mslNotam, { datum: 'FL', minFt: 10000, maxFt: 15000, treatFlAsMsl: false }), false);
    assert.equal(matchesAltitudeFilter(mslNotam, { datum: 'FL', minFt: 10000, maxFt: 15000, treatFlAsMsl: true }), true);
});

test('handles WI A LINE FROM as ROUTE, PERM dates, and COUNTER-CLOCKWISE arcs', () => {
    const lineNotam = analyzeNotam(
        '!ZMP 01/100 ZMP AIRSPACE WI A LINE FROM 480000N1010000W TO 481500N1013000W 2601010000-PERM'
    )[0];
    assert.equal(lineNotam.geometryType, 'ROUTE');
    assert.deepEqual(lineNotam.dates, ['2601010000', 'PERM']);
    assert.equal(lineNotam.coordinates.length, 2);

    const arcNotam = analyzeNotam(
        '!ZMP 02/200 ZMP AIRSPACE WI AN AREA DEFINED AS 482000N1012000W TO 482000N1010000W THEN COUNTER-CLOCKWISE ON A 10NM ARC CENTERED ON 481500N1011000W TO POINT OF ORIGIN SFC-5000FT MSL 2601010000-2601020000'
    )[0];
    assert.equal(arcNotam.geometryType, 'AREA');
    assert.ok(arcNotam.coordinates.length > 10, 'Arc should generate intermediate geodesic points');
});

test('geodesic circle & dmsToDecimal validate bounds accurately at high latitude (~48N)', () => {
    assert.equal(dmsToDecimal('950000N'), null); // invalid latitude > 90
    assert.equal(dmsToDecimal('1900000W'), null); // invalid longitude > 180

    const circle = createCircleFeature(-101.358, 48.415, 25); // Minot AFB, ND (~48.4N, 25 NM)
    assert.equal(circle.geometry.type, 'Polygon');
    assert.equal(circle.geometry.coordinates[0].length, 65);

    const bounds = getNotamBounds({
        geometryType: 'RADIUS',
        radius: 25,
        coordinates: [{ lat: 48.415, lon: -101.358 }]
    });
    // 25 NM = 25/60 deg latitude (~0.4167 deg)
    assert.ok(Math.abs((bounds[1][1] - bounds[0][1]) - 50 / 60) < 0.01);
});

test('parses real Grand Forks AFB, ND USAF 2-part TFR (!FDC 6/4116) accurately', () => {
    const gfkNotam = `!FDC 6/4116 ZMP PART 1 OF 2 AIRSPACE ND..AIRSPACE GRAND FORKS AFB, ND..TEMPORARY FLIGHT RESTRICTIONS. NOVEMBER 1, 2026-MARCH 14, 2027 LOCAL. PURSUANT TO 49 USC 40103(B)(3), THE FEDERAL AVIATION ADMINISTRATION (FAA) CLASSIFIES THE AIRSPACE DEFINED IN THIS NOTAM AS 'NTL DEFENSE AIRSPACE'. PURSUANT TO 14 CFR 99.7, SPECIAL SECURITY INSTRUCTIONS, ALL ACFT FLT OPS ARE PROHIBITED: WI AN AREA DEFINED AS 480100N0972331W (GFK285009.1) TO 475430N0972331W (GFK243008.8) TO 475430N0972701W (GFK246011) TO 480100N0972701W (GFK280011.3) TO 2611010700-2703140659 END PART 1 OF 2
!FDC 6/4116 ZMP PART 2 OF 2 POINT OF ORIGIN SFC-2400FT MSL EFFECTIVE 2611010700 UTC (0100 LOCAL 11/01/26) UNTIL 2703140659 UTC (0059 LOCAL 03/14/27). WI AN AREA DEFINED AS 480840N0972230W TO 474640N0972230W THEN CLOCKWISE ON A 11NM ARC CENTERED ON 475740N0972230W TO POINT OF ORIGIN 2400FT MSL-FL180 EFFECTIVE 2611010700 UTC (0100 LOCAL 11/01/26) UNTIL 2703140659 UTC (0059 LOCAL 03/14/27). 2611010700-2703140659 END PART 2 OF 2`;

    const results = analyzeNotam(gfkNotam);
    assert.equal(results.length, 2);

    // Area 1: Inner rectangular box (SFC-2400FT MSL)
    const inner = results[0];
    assert.equal(inner.notamId, '!FDC 6/4116');
    assert.equal(inner.geometryType, 'AREA');
    assert.equal(inner.coordinates.length, 4); // 4 unique corners, no duplicate origin
    assert.deepEqual(inner.altitudes, ['SFC', '2400FT MSL']);
    assert.deepEqual(inner.dates, ['2611010700', '2703140659']);
    assert.ok(inner.fullRaw.includes('PART 1 OF 2') && inner.fullRaw.includes('PART 2 OF 2'));

    // Area 2: Outer 11NM clockwise western D-shape semicircle (2400FT MSL-FL180)
    const outer = results[1];
    assert.equal(outer.notamId, '!FDC 6/4116');
    assert.equal(outer.geometryType, 'AREA');
    assert.deepEqual(outer.altitudes, ['2400FT MSL', 'FL180']);
    const explicitOuter = outer.coordinates.filter((c) => !c.isGenerated);
    assert.equal(explicitOuter.length, 2); // North & South endpoints of straight meridian edge
    const lons = outer.coordinates.map((c) => c.lon);
    // Must bulge WEST (more negative than -97.375) to approx -97.6486, never east of -97.375
    assert.ok(Math.max(...lons) <= -97.3749);
    assert.ok(Math.min(...lons) < -97.63 && Math.min(...lons) > -97.67);

    // Verify altitude filter separation between inner and outer TFR layers
    assert.equal(matchesAltitudeFilter(inner, { datum: 'MSL', minFt: 0, maxFt: 2000, treatFlAsMsl: false }), true);
    assert.equal(matchesAltitudeFilter(outer, { datum: 'MSL', minFt: 0, maxFt: 2000, treatFlAsMsl: false }), false);
    assert.equal(matchesAltitudeFilter(inner, { datum: 'FL', minFt: 10000, maxFt: 18000, treatFlAsMsl: false }), false);
    assert.equal(matchesAltitudeFilter(outer, { datum: 'FL', minFt: 10000, maxFt: 18000, treatFlAsMsl: false }), true);
    assert.equal(matchesAltitudeFilter(inner, { datum: 'AGL' }), false);
    assert.equal(matchesAltitudeFilter(outer, { datum: 'AGL' }), false);
});
