import type { ComponentType, ReactNode } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Crosshair,
  FileText,
  Globe,
  Layers,
  Map as MapIcon,
  PanelLeftClose,
  SlidersHorizontal,
} from 'lucide-react';
import type { HudToolId } from '../../hooks/useHudState';

interface CommandRailProps {
  activeTool: HudToolId | null;
  totalNotamCount: number;
  kmlCount: number;
  quickMarkCount: number;
  hasActiveFilters: boolean;
  isSatellite: boolean;
  onSelectTool: (tool: HudToolId) => void;
  onToggleMapStyle: () => void;
  onEnterZenMode: () => void;
}

interface RailToolConfig {
  id: HudToolId;
  label: string;
  tooltip: string;
  Icon: ComponentType<{ className?: string }>;
}

const RAIL_TOOLS: readonly RailToolConfig[] = [
  {
    id: 'notam',
    label: 'NOTAM',
    tooltip: 'NOTAM Analyzer — paste and plot',
    Icon: FileText,
  },
  {
    id: 'kml',
    label: 'KML',
    tooltip: 'KML / KMZ Layers',
    Icon: Layers,
  },
  {
    id: 'filters',
    label: 'Filter',
    tooltip: 'Altitude & date filters',
    Icon: SlidersHorizontal,
  },
  {
    id: 'mark',
    label: 'Mark',
    tooltip: 'Quick Mark — jump to coordinates',
    Icon: Crosshair,
  },
];

function RailTooltip({ content, children }: { content: string; children: ReactNode }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="right"
          sideOffset={10}
          className="z-50 rounded-lg border border-white/14 bg-cockpit-void/95 px-2.5 py-1.5 text-xs font-medium text-ink-primary shadow-xl backdrop-blur-md select-none"
        >
          {content}
          <Tooltip.Arrow className="fill-cockpit-void/95" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function CommandRail({
  activeTool,
  totalNotamCount,
  kmlCount,
  quickMarkCount,
  hasActiveFilters,
  isSatellite,
  onSelectTool,
  onToggleMapStyle,
  onEnterZenMode,
}: CommandRailProps) {
  return (
    <Tooltip.Provider delayDuration={180}>
      <nav
        aria-label="SKYJOS Command Rail"
        className="hud-glass fixed bottom-4 left-4 top-4 z-20 flex w-[58px] flex-col items-center rounded-2xl py-3 select-none"
      >
        {/* Brand Mark */}
        <RailTooltip content="SKYJOS — NOTAM Visualizer">
          <div className="mb-2 flex flex-col items-center gap-0.5">
            <img
              src="assets/logo-radar-wing.svg"
              alt="SKYJOS"
              className="h-7 w-7 drop-shadow-[0_0_8px_rgba(0,190,240,0.35)]"
            />
            <span className="text-[9px] font-bold tracking-[0.16em] text-radar-cyan">SJ</span>
          </div>
        </RailTooltip>

        <div className="mb-2.5 h-px w-8 bg-white/12" />

        {/* Primary Tool Slots */}
        <div className="flex w-full flex-col items-center gap-1.5 px-1.5">
          {RAIL_TOOLS.map(({ id, label, tooltip, Icon }) => {
            const isActive = activeTool === id;
            return (
              <RailTooltip key={id} content={tooltip}>
                <button
                  type="button"
                  onClick={() => onSelectTool(id)}
                  aria-label={tooltip}
                  aria-pressed={isActive}
                  className={`relative flex h-12 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border transition-all ${
                    isActive
                      ? 'border-radar-cyan/55 bg-radar-cyan/18 text-radar-cyan shadow-[inset_0_0_12px_rgba(0,190,240,0.14)]'
                      : 'border-transparent text-ink-muted hover:bg-white/8 hover:text-ink-primary'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="text-[9px] font-semibold leading-none tracking-wide">
                    {label}
                  </span>

                  {/* Subtle Status Badges */}
                  {id === 'notam' && totalNotamCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-signal-green shadow-[0_0_6px_rgba(0,255,136,0.8)]"
                    />
                  )}

                  {id === 'kml' && kmlCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-radar-cyan px-1 font-mono text-[9px] font-bold leading-none text-ink-on-accent"
                    >
                      {kmlCount}
                    </span>
                  )}

                  {id === 'filters' && hasActiveFilters && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-radar-cyan shadow-[0_0_6px_rgba(0,190,240,0.85)]"
                    />
                  )}

                  {id === 'mark' && quickMarkCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff5722] px-1 font-mono text-[9px] font-bold leading-none text-white"
                    >
                      {quickMarkCount}
                    </span>
                  )}
                </button>
              </RailTooltip>
            );
          })}
        </div>

        {/* Bottom Utility Controls */}
        <div className="mt-auto flex w-full flex-col items-center gap-1.5 border-t border-white/10 px-1.5 pt-2.5">
          <RailTooltip
            content={
              isSatellite
                ? 'Base map: Satellite Hybrid (click for OSM Day)'
                : 'Base map: OSM Day (click for Satellite Hybrid)'
            }
          >
            <button
              type="button"
              onClick={onToggleMapStyle}
              aria-label={isSatellite ? 'Switch to OSM Day map' : 'Switch to Satellite Hybrid map'}
              aria-pressed={isSatellite}
              className={`flex h-11 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border transition-all ${
                isSatellite
                  ? 'border-radar-cyan/50 bg-radar-cyan/15 text-radar-cyan'
                  : 'border-transparent text-ink-muted hover:bg-white/8 hover:text-ink-primary'
              }`}
            >
              {isSatellite ? (
                <Globe className="h-[17px] w-[17px]" />
              ) : (
                <MapIcon className="h-[17px] w-[17px]" />
              )}
              <span className="font-mono text-[9px] font-semibold leading-none">
                {isSatellite ? 'SAT' : 'OSM'}
              </span>
            </button>
          </RailTooltip>

          <RailTooltip content="Clean Map / Zen Mode (press H)">
            <button
              type="button"
              onClick={onEnterZenMode}
              aria-label="Enable Clean Map / Zen Mode (H)"
              className="flex h-11 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-transparent text-ink-muted transition-all hover:bg-white/8 hover:text-ink-primary"
            >
              <PanelLeftClose className="h-[17px] w-[17px]" />
              <span className="font-mono text-[9px] font-semibold leading-none">H</span>
            </button>
          </RailTooltip>
        </div>
      </nav>
    </Tooltip.Provider>
  );
}
