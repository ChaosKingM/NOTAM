import { ChevronDown } from 'lucide-react';
import type { AltitudeFilterDatum } from '../../types/notam';
import type { NotamFilterState } from '../../hooks/useSkyjosMap';

interface FiltersSectionProps {
  isOpen: boolean;
  onToggle: () => void;
  filters: NotamFilterState;
  onChange: (next: NotamFilterState) => void;
  shownCount: number;
  totalCount: number;
}

export function FiltersSection({
  isOpen,
  onToggle,
  filters,
  onChange,
  shownCount,
  totalCount,
}: FiltersSectionProps) {
  const minLabel =
    filters.datum === 'FL'
      ? 'Min (FL)'
      : `Min Alt (${filters.datum === 'ALL' ? 'FT' : `${filters.datum} FT`})`;
  const maxLabel =
    filters.datum === 'FL'
      ? 'Max (FL)'
      : `Max Alt (${filters.datum === 'ALL' ? 'FT' : `${filters.datum} FT`})`;

  return (
    <section className="space-y-2.5">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-1 py-1 text-left transition hover:text-white"
      >
        <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Filters</h2>
        <ChevronDown
          className={`h-4 w-4 text-ink-muted transition-transform ${
            isOpen ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>

      {isOpen && (
        <div className="space-y-2.5">
          <div>
            <label htmlFor="filter-alt-datum" className="mb-1 block text-xs text-ink-muted">
              Altitude Reference
            </label>
            <select
              id="filter-alt-datum"
              value={filters.datum}
              onChange={(e) =>
                onChange({ ...filters, datum: e.target.value as AltitudeFilterDatum })
              }
              className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 text-xs text-ink-primary outline-none focus:border-radar-cyan"
            >
              <option value="ALL">All (AGL / MSL / FL)</option>
              <option value="AGL">AGL (Above Ground Level)</option>
              <option value="MSL">MSL (Mean Sea Level)</option>
              <option value="FL">FL (Flight Level)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="filter-alt-min" className="mb-1 block text-xs text-ink-muted">
                {minLabel}
              </label>
              <input
                id="filter-alt-min"
                type="number"
                min={0}
                value={filters.min}
                onChange={(e) => onChange({ ...filters, min: e.target.value })}
                placeholder={filters.datum === 'FL' ? 'e.g. 180' : '0'}
                className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
              />
            </div>
            <div>
              <label htmlFor="filter-alt-max" className="mb-1 block text-xs text-ink-muted">
                {maxLabel}
              </label>
              <input
                id="filter-alt-max"
                type="number"
                min={0}
                value={filters.max}
                onChange={(e) => onChange({ ...filters, max: e.target.value })}
                placeholder={filters.datum === 'FL' ? 'e.g. 240' : 'Any'}
                className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-primary">
            <input
              type="checkbox"
              checked={filters.treatFlAsMsl}
              onChange={(e) => onChange({ ...filters, treatFlAsMsl: e.target.checked })}
              className="accent-radar-cyan"
            />
            <span>Compare FL with MSL (×100 ft)</span>
          </label>

          <div>
            <span className="mb-1 block text-xs text-ink-muted">Date Range (YYMMDD)</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={filters.dateStart}
                onChange={(e) => onChange({ ...filters, dateStart: e.target.value })}
                placeholder="Start"
                aria-label="Start Date"
                className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
              />
              <input
                type="text"
                value={filters.dateEnd}
                onChange={(e) => onChange({ ...filters, dateEnd: e.target.value })}
                placeholder="End"
                aria-label="End Date"
                className="w-full rounded-lg border border-white/12 bg-raw-terminal/70 px-2.5 py-2 font-mono text-xs text-ink-primary outline-none focus:border-radar-cyan"
              />
            </div>
          </div>

          {totalCount > 0 && (
            <div className="rounded-lg border border-radar-cyan/25 bg-radar-cyan/10 px-2.5 py-1.5 font-mono text-xs text-radar-cyan">
              Showing {shownCount} of {totalCount} NOTAM{totalCount === 1 ? '' : 's'}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
