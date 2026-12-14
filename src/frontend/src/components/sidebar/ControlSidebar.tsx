import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { KmlLayerEntry } from '../../types/kml';
import type { KmlStatusState, NotamFilterState } from '../../hooks/useSkyjosMap';
import { NotamAnalyzerSection } from './NotamAnalyzerSection';
import { KmlLayersSection } from './KmlLayersSection';
import { FiltersSection } from './FiltersSection';
import { QuickMarkSection } from './QuickMarkSection';

interface ControlSidebarProps {
  filters: NotamFilterState;
  onFiltersChange: (next: NotamFilterState) => void;
  shownNotamCount: number;
  totalNotamCount: number;
  kmlLayers: KmlLayerEntry[];
  kmlStatus: KmlStatusState | null;
  isSatellite: boolean;
  onAnalyzeNotam: (rawText: string) => void;
  onClearNotams: () => void;
  onUploadKml: (files: File[]) => void;
  onRemoveKml: (id: string) => void;
  onClearKml: () => void;
  onFlyToQuickMark: (lat: string, lon: string) => void;
  onToggleMapStyle: () => void;
}

export function ControlSidebar({
  filters,
  onFiltersChange,
  shownNotamCount,
  totalNotamCount,
  kmlLayers,
  kmlStatus,
  isSatellite,
  onAnalyzeNotam,
  onClearNotams,
  onUploadKml,
  onRemoveKml,
  onClearKml,
  onFlyToQuickMark,
  onToggleMapStyle,
}: ControlSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openSections, setOpenSections] = useState({
    kml: true,
    filters: false,
    quickMark: false,
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setIsCollapsed((prev) => !prev)}
        aria-label="Toggle Sidebar"
        style={{ right: isCollapsed ? 0 : '380px' }}
        className="fixed bottom-0 top-0 z-30 my-auto flex h-[70px] w-10 cursor-pointer items-center justify-center rounded-l-xl border border-r-0 border-white/12 bg-cockpit-void/95 text-radar-cyan shadow-lg backdrop-blur-md transition-all duration-300 hover:border-radar-cyan hover:text-white"
      >
        {isCollapsed ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
      </button>

      <aside
        id="control-panel"
        className={`fixed bottom-5 right-5 top-5 z-20 flex w-[360px] flex-col rounded-2xl border border-white/12 bg-glass-panel/85 shadow-2xl backdrop-blur-md transition-transform duration-300 ${
          isCollapsed ? 'translate-x-[380px]' : 'translate-x-0'
        }`}
      >
        <div className="flex h-full flex-col gap-5 overflow-y-auto p-5">
          <header className="flex items-center gap-2.5">
            <img src="assets/logo-radar-wing.svg" alt="SKYJOS" className="h-7 w-7" />
            <h1 className="text-xl font-bold uppercase tracking-widest text-radar-cyan">SKYJOS</h1>
          </header>

          <NotamAnalyzerSection onAnalyze={onAnalyzeNotam} onClearAll={onClearNotams} />

          <KmlLayersSection
            isOpen={openSections.kml}
            onToggle={() => setOpenSections((s) => ({ ...s, kml: !s.kml }))}
            layers={kmlLayers}
            status={kmlStatus}
            onUpload={onUploadKml}
            onRemove={onRemoveKml}
            onClearAll={onClearKml}
          />

          <FiltersSection
            isOpen={openSections.filters}
            onToggle={() => setOpenSections((s) => ({ ...s, filters: !s.filters }))}
            filters={filters}
            onChange={onFiltersChange}
            shownCount={shownNotamCount}
            totalCount={totalNotamCount}
          />

          <QuickMarkSection
            isOpen={openSections.quickMark}
            onToggle={() => setOpenSections((s) => ({ ...s, quickMark: !s.quickMark }))}
            onFlyTo={onFlyToQuickMark}
          />

          <footer className="mt-auto pt-2">
            <button
              type="button"
              onClick={onToggleMapStyle}
              className="w-full cursor-pointer rounded-lg border border-white/12 bg-white/8 px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-primary transition hover:bg-white/15"
            >
              {isSatellite ? 'Switch to OSM (Basic)' : 'Switch to Satellite Hybrid'}
            </button>
          </footer>
        </div>
      </aside>
    </>
  );
}
