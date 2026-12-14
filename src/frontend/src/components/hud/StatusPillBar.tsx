import { Layers, X } from 'lucide-react';
import type { HudToolId } from '../../hooks/useHudState';
import type { ActiveFilterChip } from '../../services/notam-filter';

interface StatusPillBarProps {
  shownNotamCount: number;
  totalNotamCount: number;
  kmlCount: number;
  quickMarkCount: number;
  filterChips: readonly ActiveFilterChip[];
  onOpenTool: (tool: HudToolId) => void;
  onRemoveChip: (chip: ActiveFilterChip) => void;
}

export function StatusPillBar({
  shownNotamCount,
  totalNotamCount,
  kmlCount,
  quickMarkCount,
  filterChips,
  onOpenTool,
  onRemoveChip,
}: StatusPillBarProps) {
  const hasAnything =
    totalNotamCount > 0 || kmlCount > 0 || quickMarkCount > 0 || filterChips.length > 0;

  if (!hasAnything) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Active airspace telemetry and filters"
      className="hud-glass fixed left-1/2 top-4 z-20 flex max-w-[calc(100vw-164px)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full px-3.5 py-1.5 text-xs select-none"
    >
      {/* Plotted NOTAMs Counter */}
      {totalNotamCount > 0 && (
        <button
          type="button"
          onClick={() => onOpenTool('notam')}
          title="Open NOTAM Analyzer"
          className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-semibold text-ink-primary transition hover:text-radar-cyan"
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-signal-green shadow-[0_0_6px_rgba(0,255,136,0.75)]"
          />
          <span>
            {shownNotamCount === totalNotamCount
              ? `${totalNotamCount} NOTAM${totalNotamCount === 1 ? '' : 's'}`
              : `${shownNotamCount} / ${totalNotamCount} NOTAMs`}
          </span>
        </button>
      )}

      {/* Loaded KML Layers Counter */}
      {kmlCount > 0 && (
        <>
          {totalNotamCount > 0 && <span className="h-3 w-px bg-white/15" aria-hidden="true" />}
          <button
            type="button"
            onClick={() => onOpenTool('kml')}
            title="Open KML / KMZ Layers"
            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-medium text-ink-primary transition hover:text-radar-cyan"
          >
            <Layers className="h-3 w-3 text-radar-cyan" />
            <span>{kmlCount} KML</span>
          </button>
        </>
      )}

      {/* Active Quick Marks Counter */}
      {quickMarkCount > 0 && (
        <>
          {(totalNotamCount > 0 || kmlCount > 0) && (
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => onOpenTool('mark')}
            title="Open Quick Mark"
            className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[11px] font-medium text-ink-primary transition hover:text-radar-cyan"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#ff5722]"
            />
            <span>
              {quickMarkCount} Mark{quickMarkCount === 1 ? '' : 's'}
            </span>
          </button>
        </>
      )}

      {/* Removable Active Filter Chips */}
      {filterChips.length > 0 && (
        <>
          {(totalNotamCount > 0 || kmlCount > 0 || quickMarkCount > 0) && (
            <span className="h-3 w-px bg-white/15" aria-hidden="true" />
          )}
          <div className="flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => (
              <span
                key={chip.id}
                className="inline-flex items-center gap-1 rounded-full border border-radar-cyan/40 bg-radar-cyan/15 py-0.5 pl-2 pr-1 font-mono text-[10px] font-semibold text-radar-cyan"
              >
                <button
                  type="button"
                  onClick={() => onOpenTool('filters')}
                  title="Edit filter"
                  className="cursor-pointer transition hover:text-white"
                >
                  {chip.label}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveChip(chip)}
                  title={`Remove ${chip.label} filter`}
                  aria-label={`Remove ${chip.label} filter`}
                  className="flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-radar-cyan/80 transition hover:bg-radar-cyan/25 hover:text-white"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
