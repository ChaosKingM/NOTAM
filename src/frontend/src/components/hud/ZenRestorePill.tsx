import { ChevronRight } from 'lucide-react';

interface ZenRestorePillProps {
  shownNotamCount: number;
  kmlCount: number;
  isSatellite: boolean;
  onRestoreHud: () => void;
}

export function ZenRestorePill({
  shownNotamCount,
  kmlCount,
  isSatellite,
  onRestoreHud,
}: ZenRestorePillProps) {
  return (
    <>
      <button
        type="button"
        onClick={onRestoreHud}
        title="Restore HUD toolbar (H or Esc)"
        aria-label="Show HUD (press H)"
        style={{ top: 'var(--mobile-top-offset)' }}
        className="hud-glass fixed left-3 z-30 flex cursor-pointer items-center gap-2 rounded-xl !border-radar-cyan/55 px-3 py-2 text-xs font-semibold text-ink-primary transition hover:!border-radar-cyan hover:bg-cockpit-void/95 md:left-4 md:!top-4"
      >
        <img src="assets/logo-radar-wing.svg" alt="" className="h-[18px] w-[18px]" />
        <span className="font-bold tracking-wider text-radar-cyan">SJ</span>
        <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
        <span>Show HUD</span>
        <kbd className="hidden rounded border border-white/15 bg-white/8 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-radar-cyan md:inline-block">
          H
        </kbd>
      </button>

      <div
        aria-live="polite"
        style={{ bottom: 'var(--mobile-bottom-offset)' }}
        className="hud-glass pointer-events-none fixed left-3 z-20 flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[11px] text-ink-muted md:!bottom-4 md:left-4"
      >
        <span
          className={`h-2 w-2 rounded-full ${
            shownNotamCount > 0
              ? 'bg-signal-green shadow-[0_0_6px_rgba(0,255,136,0.75)]'
              : 'bg-ink-muted/50'
          }`}
        />
        <span className="text-ink-primary">
          {shownNotamCount} NOTAM{shownNotamCount === 1 ? '' : 's'}
        </span>
        {kmlCount > 0 && (
          <>
            <span className="text-white/25">·</span>
            <span>{kmlCount} KML</span>
          </>
        )}
        <span className="text-white/25">·</span>
        <span className="text-radar-cyan">{isSatellite ? 'SAT' : 'OSM'}</span>
      </div>
    </>
  );
}
