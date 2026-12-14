import { X } from 'lucide-react';
import type { AltitudeFilterDatum } from '../../types/notam';
import {
  formatNotamDateInput,
  hasActiveNotamFilters,
  type NotamFilterState,
} from '../../services/notam-filter';

interface FiltersSectionProps {
  filters: NotamFilterState;
  onChange: (next: NotamFilterState) => void;
  onReset: () => void;
  shownCount: number;
  totalCount: number;
}

const DATUM_OPTIONS: readonly { value: AltitudeFilterDatum; label: string; title: string }[] = [
  { value: 'ALL', label: 'ALL', title: 'All altitude datums (AGL / MSL / FL)' },
  { value: 'AGL', label: 'AGL', title: 'Above Ground Level' },
  { value: 'MSL', label: 'MSL', title: 'Mean Sea Level' },
  { value: 'FL', label: 'FL', title: 'Flight Level' },
];

export function FiltersSection({
  filters,
  onChange,
  onReset,
  shownCount,
  totalCount,
}: FiltersSectionProps) {
  const isFl = filters.datum === 'FL';
  const minLabel = isFl ? 'Min FL' : `Min ${filters.datum === 'ALL' ? 'FT' : filters.datum}`;
  const maxLabel = isFl ? 'Max FL' : `Max ${filters.datum === 'ALL' ? 'FT' : filters.datum}`;
  const active = hasActiveNotamFilters(filters);

  return (
    <section className="space-y-3">
      {/* Segmented Altitude Datum Pills */}
      <div>
        <span className="mb-1.5 block text-[11px] font-medium text-ink-muted">
          Altitude Reference
        </span>
        <div
          role="radiogroup"
          aria-label="Altitude Reference"
          className="grid grid-cols-4 gap-1.5"
        >
          {DATUM_OPTIONS.map(({ value, label, title }) => {
            const isSelected = filters.datum === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                title={title}
                onClick={() => onChange({ ...filters, datum: value })}
                className={`cursor-pointer rounded-lg border py-1.5 font-mono text-[11px] font-semibold transition ${
                  isSelected
                    ? 'border-radar-cyan/55 bg-radar-cyan/18 text-radar-cyan shadow-[inset_0_0_10px_rgba(0,190,240,0.12)]'
                    : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-white/20 hover:text-ink-primary'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Min / Max Altitude Inputs */}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="filter-alt-min" className="mb-1 block text-[11px] text-ink-muted">
            {minLabel}
          </label>
          <input
            id="filter-alt-min"
            type="number"
            inputMode="numeric"
            min={0}
            value={filters.min}
            onChange={(e) => onChange({ ...filters, min: e.target.value })}
            placeholder={isFl ? '180' : '0'}
            className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted/50 outline-none transition focus:border-radar-cyan"
          />
        </div>
        <div>
          <label htmlFor="filter-alt-max" className="mb-1 block text-[11px] text-ink-muted">
            {maxLabel}
          </label>
          <input
            id="filter-alt-max"
            type="number"
            inputMode="numeric"
            min={0}
            value={filters.max}
            onChange={(e) => onChange({ ...filters, max: e.target.value })}
            placeholder={isFl ? '240' : 'Any'}
            className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted/50 outline-none transition focus:border-radar-cyan"
          />
        </div>
      </div>

      {/* FL ↔ MSL Equivalence Toggle */}
      <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-primary">
        <input
          type="checkbox"
          checked={filters.treatFlAsMsl}
          onChange={(e) => onChange({ ...filters, treatFlAsMsl: e.target.checked })}
          className="accent-radar-cyan"
        />
        <span>Compare FL with MSL (×100 ft)</span>
      </label>

      {/* Validity Date Range (YY-MM-DD) */}
      <div>
        <span className="mb-1 block text-[11px] text-ink-muted">Validity Range (YY-MM-DD)</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            inputMode="numeric"
            maxLength={8}
            value={filters.dateStart}
            onChange={(e) =>
              onChange({ ...filters, dateStart: formatNotamDateInput(e.target.value) })
            }
            placeholder="From (26-01-01)"
            aria-label="Start Date (YY-MM-DD)"
            className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted/50 outline-none transition focus:border-radar-cyan"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={8}
            value={filters.dateEnd}
            onChange={(e) =>
              onChange({ ...filters, dateEnd: formatNotamDateInput(e.target.value) })
            }
            placeholder="To (26-12-31)"
            aria-label="End Date (YY-MM-DD)"
            className="w-full rounded-xl border border-white/12 bg-raw-terminal/75 px-2.5 py-2 font-mono text-xs text-ink-primary placeholder:text-ink-muted/50 outline-none transition focus:border-radar-cyan"
          />
        </div>
      </div>

      {/* Live Counter & Clear Filters Action */}
      {(totalCount > 0 || active) && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          {totalCount > 0 ? (
            <span className="rounded-lg border border-radar-cyan/25 bg-radar-cyan/10 px-2.5 py-1.5 font-mono text-[11px] text-radar-cyan">
              Showing {shownCount} / {totalCount}
            </span>
          ) : (
            <span />
          )}

          {active && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-alert-coral/35 bg-alert-coral/10 px-2.5 py-1.5 text-[11px] font-semibold text-alert-coral transition hover:bg-alert-coral/20"
            >
              <X className="h-3 w-3 shrink-0" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
