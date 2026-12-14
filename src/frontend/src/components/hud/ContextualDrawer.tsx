import type { ComponentType, ReactNode } from 'react';
import { Crosshair, FileText, Layers, SlidersHorizontal, X } from 'lucide-react';
import type { HudToolId } from '../../hooks/useHudState';

interface ContextualDrawerProps {
  activeTool: HudToolId;
  badgeText?: string;
  onClose: () => void;
  children: ReactNode;
}

interface DrawerMeta {
  title: string;
  Icon: ComponentType<{ className?: string }>;
}

const DRAWER_META: Record<HudToolId, DrawerMeta> = {
  notam: { title: 'NOTAM Analyzer', Icon: FileText },
  kml: { title: 'KML / KMZ Layers', Icon: Layers },
  filters: { title: 'Filters', Icon: SlidersHorizontal },
  mark: { title: 'Quick Mark', Icon: Crosshair },
};

export function ContextualDrawer({
  activeTool,
  badgeText,
  onClose,
  children,
}: ContextualDrawerProps) {
  const { title, Icon } = DRAWER_META[activeTool];

  return (
    <aside
      id="contextual-drawer"
      aria-label={title}
      className="hud-glass fixed left-[86px] top-4 z-20 flex max-h-[calc(100vh-32px)] w-[min(326px,calc(100vw-104px))] flex-col overflow-hidden rounded-2xl"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-radar-cyan" />
          <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-ink-primary">
            {title}
          </h2>
          {badgeText && (
            <span className="rounded-md border border-radar-cyan/35 bg-radar-cyan/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-radar-cyan">
              {badgeText}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Close panel (Esc) — keeps all plotted data"
          aria-label={`Close ${title}`}
          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-ink-muted transition hover:bg-white/10 hover:text-ink-primary"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  );
}
