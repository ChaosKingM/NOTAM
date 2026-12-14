import { matchesAltitudeFilter } from '../parser/notam-parser';
import type { AltitudeFilter, AltitudeFilterDatum, NotamItem } from '../types/notam';

export interface NotamFilterState {
  datum: AltitudeFilterDatum;
  min: string;
  max: string;
  treatFlAsMsl: boolean;
  dateStart: string;
  dateEnd: string;
}

export const INITIAL_FILTER_STATE: NotamFilterState = {
  datum: 'ALL',
  min: '',
  max: '',
  treatFlAsMsl: true,
  dateStart: '',
  dateEnd: '',
};

/**
 * Returns true when any altitude or date filter deviates from the default state.
 */
export function hasActiveNotamFilters(filters: NotamFilterState): boolean {
  return (
    filters.datum !== INITIAL_FILTER_STATE.datum ||
    filters.min.trim() !== '' ||
    filters.max.trim() !== '' ||
    filters.dateStart.trim() !== '' ||
    filters.dateEnd.trim() !== ''
  );
}

/**
 * Pure filter pipeline combining altitude datum/bounds and YYMMDD date ranges.
 */
export function filterNotams(
  sourceNotams: readonly NotamItem[],
  filters: NotamFilterState
): NotamItem[] {
  const multiplier = filters.datum === 'FL' ? 100 : 1;
  const rawMin = filters.min !== '' ? Number(filters.min) : null;
  const rawMax = filters.max !== '' ? Number(filters.max) : null;

  const altFilter: AltitudeFilter = {
    datum: filters.datum,
    minFt: rawMin !== null && Number.isFinite(rawMin) ? rawMin * multiplier : null,
    maxFt: rawMax !== null && Number.isFinite(rawMax) ? rawMax * multiplier : null,
    treatFlAsMsl: filters.treatFlAsMsl,
  };

  const dStart = filters.dateStart.trim();
  const dEnd = filters.dateEnd.trim();

  return sourceNotams.filter((n) => {
    if (!matchesAltitudeFilter(n, altFilter)) return false;
    if (dStart && n.dates[1] && n.dates[1] !== 'PERM' && n.dates[1].substring(0, 6) < dStart) {
      return false;
    }
    if (dEnd && n.dates[0] && n.dates[0].substring(0, 6) > dEnd) return false;
    return true;
  });
}
