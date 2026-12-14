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

export interface ActiveFilterChip {
  id: 'altitude' | 'date';
  label: string;
  clear: (filters: NotamFilterState) => NotamFilterState;
}

/**
 * Strips non-digit characters and caps to 6 digits (`YYMMDD`) for NOTAM date comparisons.
 */
export function normalizeNotamDateDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

/**
 * Formats a NOTAM date input live as `YY-MM-DD` while keeping backspace effortless.
 */
export function formatNotamDateInput(raw: string): string {
  const digits = normalizeNotamDateDigits(raw);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

/**
 * Returns true when any altitude or date filter deviates from the default state.
 */
export function hasActiveNotamFilters(filters: NotamFilterState): boolean {
  return (
    filters.datum !== INITIAL_FILTER_STATE.datum ||
    filters.min.trim() !== '' ||
    filters.max.trim() !== '' ||
    normalizeNotamDateDigits(filters.dateStart) !== '' ||
    normalizeNotamDateDigits(filters.dateEnd) !== ''
  );
}

/**
 * Builds removable chip descriptors for the top status pill bar.
 */
export function getActiveFilterChips(filters: NotamFilterState): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  const min = filters.min.trim();
  const max = filters.max.trim();
  const isFl = filters.datum === 'FL';
  const unit = isFl ? 'FL' : filters.datum === 'ALL' ? 'FT' : `FT ${filters.datum}`;

  const fmtVal = (v: string) => (isFl ? `FL${v}` : `${v} ${unit}`);

  if (min || max || filters.datum !== 'ALL') {
    let label = `${filters.datum} Only`;
    if (min && max) {
      label = isFl ? `FL${min}–FL${max}` : `${min}–${max} ${unit}`;
    } else if (min) {
      label = `≥ ${fmtVal(min)}`;
    } else if (max) {
      label = `≤ ${fmtVal(max)}`;
    }

    chips.push({
      id: 'altitude',
      label,
      clear: (current) => ({
        ...current,
        datum: 'ALL',
        min: '',
        max: '',
      }),
    });
  }

  const dStart = formatNotamDateInput(filters.dateStart);
  const dEnd = formatNotamDateInput(filters.dateEnd);
  if (dStart || dEnd) {
    let label = '';
    if (dStart && dEnd) {
      label = `${dStart} → ${dEnd}`;
    } else if (dStart) {
      label = `From ${dStart}`;
    } else {
      label = `Until ${dEnd}`;
    }

    chips.push({
      id: 'date',
      label,
      clear: (current) => ({
        ...current,
        dateStart: '',
        dateEnd: '',
      }),
    });
  }

  return chips;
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

  const dStart = normalizeNotamDateDigits(filters.dateStart);
  const dEnd = normalizeNotamDateDigits(filters.dateEnd);

  return sourceNotams.filter((n) => {
    if (!matchesAltitudeFilter(n, altFilter)) return false;
    if (dStart && n.dates[1] && n.dates[1] !== 'PERM' && n.dates[1].substring(0, 6) < dStart) {
      return false;
    }
    if (dEnd && n.dates[0] && n.dates[0].substring(0, 6) > dEnd) return false;
    return true;
  });
}
