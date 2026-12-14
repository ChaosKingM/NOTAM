import type { ComponentType } from 'react';
import { Crosshair, FileText, Layers, SlidersHorizontal } from 'lucide-react';
import type { HudToolId } from '../../hooks/useHudState';

interface MobileBottomBarProps {
  activeTool: HudToolId | null;
  totalNotamCount: number;
  kmlCount: number;
  quickMarkCount: number;
  hasActiveFilters: boolean;
  onSelectTool: (tool: HudToolId) => void;
}

interface MobileTabConfig {
  id: HudToolId;
  label: string;
  Icon: ComponentType<{ className?: string }>;
}

const MOBILE_TABS: readonly MobileTabConfig[] = [
  { id: 'notam', label: 'NOTAM', Icon: FileText },
  { id: 'kml', label: 'KML', Icon: Layers },
  { id: 'filters', label: 'Filter', Icon: SlidersHorizontal },
  { id: 'mark', label: 'Mark', Icon: Crosshair },
];

export function MobileBottomBar({
  activeTool,
  totalNotamCount,
  kmlCount,
  quickMarkCount,
  hasActiveFilters,
  onSelectTool,
}: MobileBottomBarProps) {
  return (
    <nav
      aria-label="SKYJOS Mobile Navigation"
      style={{ bottom: 'var(--mobile-bottom-offset)' }}
      className="hud-glass fixed inset-x-3 z-20 grid h-16 grid-cols-4 gap-1.5 rounded-2xl p-1.5 select-none"
    >
      {MOBILE_TABS.map(({ id, label, Icon }) => {
        const isActive = activeTool === id;
        const displayLabel = id === 'kml' && kmlCount > 0 ? `KML (${kmlCount})` : label;

        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelectTool(id)}
            aria-label={displayLabel}
            aria-pressed={isActive}
            className={`relative flex min-h-[48px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border transition ${
              isActive
                ? 'border-radar-cyan/55 bg-radar-cyan/18 text-radar-cyan shadow-[inset_0_0_12px_rgba(0,190,240,0.14)]'
                : 'border-transparent text-ink-muted active:bg-white/10 active:text-ink-primary'
            }`}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate text-[10px] font-semibold leading-none tracking-wide">
              {displayLabel}
            </span>

            {id === 'notam' && totalNotamCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-2.5 top-1.5 h-2 w-2 rounded-full bg-signal-green shadow-[0_0_6px_rgba(0,255,136,0.8)]"
              />
            )}

            {id === 'filters' && hasActiveFilters && (
              <span
                aria-hidden="true"
                className="absolute right-2.5 top-1.5 h-2 w-2 rounded-full bg-radar-cyan shadow-[0_0_6px_rgba(0,190,240,0.85)]"
              />
            )}

            {id === 'mark' && quickMarkCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-2 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff5722] px-1 font-mono text-[9px] font-bold leading-none text-white"
              >
                {quickMarkCount}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
