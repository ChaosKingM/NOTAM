import { describe, expect, it } from 'vitest';
import type { NotamItem } from '../src/frontend/src/types/notam';
import { getNotamFootprintAreaNm2 } from '../src/frontend/src/utils/geo-utils';
import {
  resolveClickedNotamStack,
  sortNotamHitStack,
} from '../src/frontend/src/map/notam-selection';

function makeNotam(overrides: Partial<NotamItem>): NotamItem {
  return {
    notamId: 'TEST 01/001',
    raw: 'TEST',
    fullRaw: 'TEST',
    coordinates: [{ lat: 40, lon: -100 }],
    radius: null,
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
      hasUnl: false,
    },
    dates: [],
    navaids: [],
    geometryType: 'RADIUS',
    description: '',
    ...overrides,
  };
}

describe('Nested & overlapping NOTAM hit selection', () => {
  const outerCircle = makeNotam({
    notamId: 'OUTER 30NM',
    geometryType: 'RADIUS',
    radius: 30,
  });

  const innerCircle = makeNotam({
    notamId: 'INNER 3NM',
    geometryType: 'RADIUS',
    radius: 3,
  });

  const smallPolygon = makeNotam({
    notamId: 'SMALL POLY',
    geometryType: 'AREA',
    coordinates: [
      { lat: 40.0, lon: -100.0 },
      { lat: 40.0, lon: -99.9 },
      { lat: 40.1, lon: -99.9 },
      { lat: 40.1, lon: -100.0 },
    ],
  });

  const nestedRoute = makeNotam({
    notamId: 'ROUTE',
    geometryType: 'ROUTE',
    coordinates: [
      { lat: 40.0, lon: -100.1 },
      { lat: 40.1, lon: -99.9 },
    ],
  });

  it('estimates comparable NM² areas for RADIUS and AREA shapes', () => {
    expect(getNotamFootprintAreaNm2(nestedRoute)).toBe(0);
    expect(getNotamFootprintAreaNm2(innerCircle)).toBeCloseTo(Math.PI * 9, 2);
    expect(getNotamFootprintAreaNm2(outerCircle)).toBeCloseTo(Math.PI * 900, 1);
    expect(getNotamFootprintAreaNm2(smallPolygon)).toBeLessThan(
      getNotamFootprintAreaNm2(outerCircle)
    );
  });

  it('always selects the smaller nested NOTAM regardless of MapLibre hit order', () => {
    const sorted = sortNotamHitStack([outerCircle, innerCircle]);
    expect(sorted[0]).toBe(innerCircle);
    expect(sorted[1]).toBe(outerCircle);

    const resolved = resolveClickedNotamStack([outerCircle, smallPolygon], [], 0);
    expect(resolved.stack[0]).toBe(smallPolygon);
    expect(resolved.index).toBe(0);
  });

  it('prioritizes a ROUTE line clicked inside a larger surrounding polygon', () => {
    const resolved = resolveClickedNotamStack([outerCircle, innerCircle, nestedRoute], [], 0);
    expect(resolved.stack[0]).toBe(nestedRoute);
    expect(resolved.stack[1]).toBe(innerCircle);
    expect(resolved.stack[2]).toBe(outerCircle);
    expect(resolved.index).toBe(0);
  });

  it('switches immediately from outer NOTAM to nested inner NOTAM when clicked', () => {
    // User previously selected the outer NOTAM alone
    const resolved = resolveClickedNotamStack([outerCircle, innerCircle], [outerCircle], 0);
    expect(resolved.stack).toEqual([innerCircle, outerCircle]);
    expect(resolved.index).toBe(0);
  });

  it('cycles through overlapping NOTAMs when clicking the exact same overlap again', () => {
    const firstClick = resolveClickedNotamStack([outerCircle, innerCircle], [], 0);
    expect(firstClick.stack[firstClick.index]).toBe(innerCircle);

    const secondClick = resolveClickedNotamStack(
      [outerCircle, innerCircle],
      firstClick.stack,
      firstClick.index
    );
    expect(secondClick.stack[secondClick.index]).toBe(outerCircle);

    const thirdClick = resolveClickedNotamStack(
      [outerCircle, innerCircle],
      secondClick.stack,
      secondClick.index
    );
    expect(thirdClick.stack[thirdClick.index]).toBe(innerCircle);
  });
});
