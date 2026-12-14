import { Globe, Map as MapIcon, PanelBottomClose, X } from 'lucide-react';
import type { HudToolId } from '../../hooks/useHudState';
import type { ActiveFilterChip } from '../../services/notam-filter';

interface MobileTopStripProps {
  shownNotamCount: number;
  totalNotamCount: number;
  filterChips: readonly ActiveFilterChip[];
  isSatellite: boolean;
  onOpenTool: (tool: HudToolId) => void;
  onRemoveChip: (chip: ActiveFilterChip) => void;
  onToggleMapStyle: () => void;
  onEnterZenMode: () => void;
}

export function MobileTopStrip({
  shownNotamCount,
  totalNotamCount,
  filterChips,
  isSatellite,
  onOpenTool,
  onRemoveChip,
  onToggleMapStyle,
  onEnterZenMode,
}: MobileTopStripProps) {
  return (
    <header
      aria-label="SKYJOS Mobile Status Strip"
      style={{ top: 'var(--mobile-top-offset)' }}
      className="pointer-events-none fixed inset-x-3 z-20 flex items-center justify-between gap-2 select-none"
    >
      {/* Left Floating Telemetry & Filter Chip Pill */}
      <div className="hud-glass pointer-events-auto flex min-h-10 min-w-0 max-w-[calc(100%-128px)] items-center gap-2 overflow-x-auto rounded-full px-3 py-1.5">
        <div className="flex shrink-0 items-center gap-1.5">
          <img src="assets/logo-radar-wing.svg" alt="SKYJOS" className="h-[18px] w-[18px]" />
          <span className="font-mono text-xs font-bold tracking-wider text-radar-cyan">SJ</span>
        </div>

        {totalNotamCount > 0 && (
          <button
            type="button"
            onClick={() => onOpenTool('notam')}
            aria-label="Open NOTAM Analyzer"
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold text-ink-primary"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-signal-green shadow-[0_0_6px_rgba(0,255,136,0.75)]"
            />
            <span>
              {shownNotamCount === totalNotamCount
                ? totalNotamCount
                : `${shownNotamCount}/${totalNotamCount}`}
            </span>
          </button>
        )}

        {filterChips.map((chip) => (
          <span
            key={chip.id}
            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-radar-cyan/40 bg-radar-cyan/15 py-0.5 pl-2 pr-1 font-mono text-[10px] font-semibold text-radar-cyan"
          >
            <button
              type="button"
              onClick={() => onOpenTool('filters')}
              className="cursor-pointer whitespace-nowrap"
            >
              {chip.label}
            </button>
            <button
              type="button"
              onClick={() => onRemoveChip(chip)}
              aria-label={`Remove ${chip.label} filter`}
              className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-radar-cyan/85 active:bg-radar-cyan/25"
            >
              <X className="h-2.5 w-2.5" />
            </button>
          </span>
        ))}
      </div>

      {/* Right Utility Pills: SAT/OSM + Zen Mode */}
      <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleMapStyle}
          aria-label={isSatellite ? 'Switch to OSM Day map' : 'Switch to Satellite Hybrid map'}
          aria-pressed={isSatellite}
          className={`hud-glass inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-semibold transition ${
            isSatellite ? '!border-radar-cyan/55 text-radar-cyan' : 'text-ink-primary'
          }`}
        >
          {isSatellite ? <Globe className="h-3.5 w-3.5" /> : <MapIcon className="h-3.5 w-3.5" />}
          <span>{isSatellite ? 'SAT' : 'OSM'}</span>
        </button>

        <button
          type="button"
          onClick={onEnterZenMode}
          aria-label="Enable Clean Map / Zen Mode"
          title="Clean Map / Zen Mode"
          className="hud-glass flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink-muted transition active:text-ink-primary"
        >
          <PanelBottomClose className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
