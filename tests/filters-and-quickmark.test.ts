import { describe, expect, it } from 'vitest';
import {
  formatNotamDateInput,
  getActiveFilterChips,
  INITIAL_FILTER_STATE,
  normalizeNotamDateDigits,
  type NotamFilterState,
} from '../src/frontend/src/services/notam-filter';
import {
  formatQuickMarkCoord,
  parseCoordinateInput,
} from '../src/frontend/src/hooks/useQuickMarks';

describe('Active Filter Chips builder (Top Status Pill)', () => {
  it('returns no chips when filters are at default state', () => {
    expect(getActiveFilterChips(INITIAL_FILTER_STATE)).toEqual([]);
  });

  it('formats AGL, MSL, FL, and ALL altitude chips accurately', () => {
    const aglMin: NotamFilterState = { ...INITIAL_FILTER_STATE, datum: 'AGL', min: '500' };
    expect(getActiveFilterChips(aglMin).map((c) => c.label)).toEqual(['≥ 500 FT AGL']);

    const flRange: NotamFilterState = {
      ...INITIAL_FILTER_STATE,
      datum: 'FL',
      min: '180',
      max: '240',
    };
    expect(getActiveFilterChips(flRange).map((c) => c.label)).toEqual(['FL180–FL240']);

    const mslOnly: NotamFilterState = { ...INITIAL_FILTER_STATE, datum: 'MSL' };
    expect(getActiveFilterChips(mslOnly).map((c) => c.label)).toEqual(['MSL Only']);

    const maxAll: NotamFilterState = { ...INITIAL_FILTER_STATE, max: '10000' };
    expect(getActiveFilterChips(maxAll).map((c) => c.label)).toEqual(['≤ 10000 FT']);
  });

  it('builds date range chips and clears each chip independently', () => {
    const combined: NotamFilterState = {
      ...INITIAL_FILTER_STATE,
      datum: 'AGL',
      min: '500',
      max: '5000',
      dateStart: '260101',
      dateEnd: '260630',
    };

    const chips = getActiveFilterChips(combined);
    expect(chips.map((c) => c.label)).toEqual(['500–5000 FT AGL', '26-01-01 → 26-06-30']);

    // Removing altitude chip keeps date range intact
    const afterAltClear = chips[0].clear(combined);
    expect(afterAltClear.datum).toBe('ALL');
    expect(afterAltClear.min).toBe('');
    expect(afterAltClear.max).toBe('');
    expect(afterAltClear.dateStart).toBe('260101');
    expect(afterAltClear.dateEnd).toBe('260630');

    // Removing date chip keeps altitude intact
    const afterDateClear = chips[1].clear(combined);
    expect(afterDateClear.dateStart).toBe('');
    expect(afterDateClear.dateEnd).toBe('');
    expect(afterDateClear.datum).toBe('AGL');
    expect(afterDateClear.min).toBe('500');
  });

  it('auto-formats YY-MM-DD date inputs cleanly and normalizes digits for comparison', () => {
    expect(formatNotamDateInput('')).toBe('');
    expect(formatNotamDateInput('26')).toBe('26');
    expect(formatNotamDateInput('260')).toBe('26-0');
    expect(formatNotamDateInput('2601')).toBe('26-01');
    expect(formatNotamDateInput('260101')).toBe('26-01-01');
    expect(formatNotamDateInput('26-01-0199')).toBe('26-01-01');
    expect(normalizeNotamDateDigits('26-01-01')).toBe('260101');
  });
});

describe('Quick Mark GPS / DMS coordinate parser', () => {
  it('parses decimal coordinates and formats labels cleanly', () => {
    const res = parseCoordinateInput('44.2334', '-98.4821');
    expect(res).toEqual({ lat: 44.2334, lon: -98.4821 });
    expect(formatQuickMarkCoord(res!.lat, res!.lon)).toBe('44.2334, -98.4821');
  });

  it('parses aeronautical DMS strings', () => {
    const res = parseCoordinateInput('442334N', '0984821W');
    expect(res).not.toBeNull();
    expect(res!.lat).toBeCloseTo(44.39277, 4);
    expect(res!.lon).toBeCloseTo(-98.80583, 4);
  });

  it('supports pasting a combined coordinate pair into the Lat field', () => {
    expect(parseCoordinateInput('39.8561, -104.6737', '')).toEqual({
      lat: 39.8561,
      lon: -104.6737,
    });

    const dmsPair = parseCoordinateInput('442334N 0984821W', '');
    expect(dmsPair).not.toBeNull();
    expect(dmsPair!.lat).toBeCloseTo(44.39277, 4);
    expect(dmsPair!.lon).toBeCloseTo(-98.80583, 4);
  });

  it('rejects out-of-range, hemisphere-mismatched, or invalid inputs', () => {
    expect(parseCoordinateInput('95', '-100')).toBeNull();
    expect(parseCoordinateInput('40', '-190')).toBeNull();
    expect(parseCoordinateInput('442334W', '0984821N')).toBeNull();
    expect(parseCoordinateInput('abc', '-98.4')).toBeNull();
    expect(parseCoordinateInput('', '')).toBeNull();
  });
});
