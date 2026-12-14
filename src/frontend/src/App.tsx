import { useEffect, useState } from 'react';
import { useSkyjosMap } from './hooks/useSkyjosMap';
import { useHudState, type HudToolId } from './hooks/useHudState';
import { getInitialHudTool, useIsMobile } from './hooks/useIsMobile';
import { getActiveFilterChips, hasActiveNotamFilters } from './services/notam-filter';
import { MapViewport } from './components/map/MapViewport';
import { CommandRail } from './components/hud/CommandRail';
import { ContextualDrawer } from './components/hud/ContextualDrawer';
import { MobileBottomBar } from './components/hud/MobileBottomBar';
import { MobileTopStrip } from './components/hud/MobileTopStrip';
import { StatusPillBar } from './components/hud/StatusPillBar';
import { ZenRestorePill } from './components/hud/ZenRestorePill';
import { NotamDetailsCard } from './components/inspector/NotamDetailsCard';
import { NotamAnalyzerSection } from './components/sidebar/NotamAnalyzerSection';
import { KmlLayersSection } from './components/sidebar/KmlLayersSection';
import { FiltersSection } from './components/sidebar/FiltersSection';
import { QuickMarkSection } from './components/sidebar/QuickMarkSection';

const AUTO_COLLAPSE_DRAWER_BREAKPOINT_PX = 1280;

export function App() {
  const isMobile = useIsMobile();

  const {
    mapContainerRef,
    allNotams,
    filteredCount,
    selectedStack,
    currentStackIndex,
    selectedNotam,
    filters,
    setFilters,
    resetFilters,
    isSatellite,
    mapThemeMode,
    kmlLayers,
    kmlStatus,
    quickMarks,
    quickMarkError,
    analyzeAndPlot,
    clearAllNotams,
    clearNotamSelection,
    stepSelectedStack,
    uploadKmlFiles,
    toggleKmlVisibility,
    focusKml,
    removeKml,
    clearKml,
    toggleMapStyle,
    flyToQuickMark,
    focusQuickMark,
    removeQuickMark,
    clearQuickMarks,
    clearQuickMarkError,
  } = useSkyjosMap();

  const { activeTool, isZenMode, toggleTool, closeDrawer, toggleZenMode, exitZenMode } =
    useHudState({
      initialTool:
        typeof window !== 'undefined' ? getInitialHudTool(window.innerWidth) : 'notam',
      onEscapeWhenDrawerClosed: clearNotamSelection,
    });

  // Preserve form inputs across drawer switches and Zen Mode toggles
  const [notamInput, setNotamInput] = useState('');
  const [quickMarkLat, setQuickMarkLat] = useState('');
  const [quickMarkLon, setQuickMarkLon] = useState('');

  // Auto-collapse left drawer / mobile tool sheet on < 1280px when selecting a NOTAM
  useEffect(() => {
    if (selectedNotam && window.innerWidth < AUTO_COLLAPSE_DRAWER_BREAKPOINT_PX) {
      closeDrawer();
    }
  }, [selectedNotam, closeDrawer]);

  const activeFiltersPresent = hasActiveNotamFilters(filters);
  const activeFilterChips = getActiveFilterChips(filters);

  const drawerBadge =
    activeTool === 'kml' && kmlLayers.length > 0
      ? String(kmlLayers.length)
      : activeTool === 'notam' && allNotams.length > 0
        ? String(allNotams.length)
        : activeTool === 'mark' && quickMarks.length > 0
          ? String(quickMarks.length)
          : undefined;

  const handleSelectTool = (tool: HudToolId) => {
    // On mobile, opening a tool Bottom Sheet dismisses any open Inspector Bottom Sheet
    if (isMobile && selectedNotam) {
      clearNotamSelection();
    }
    toggleTool(tool);
  };

  const handleOpenToolFromStatus = (tool: HudToolId) => {
    if (isMobile && selectedNotam) {
      clearNotamSelection();
    }
    if (activeTool !== tool) {
      toggleTool(tool);
    }
  };

  return (
    <div
      data-map-theme={mapThemeMode}
      data-hud-mode={isZenMode ? 'zen' : 'active'}
      className="relative h-full w-full overflow-hidden bg-cockpit-void text-ink-primary"
    >
      <MapViewport containerRef={mapContainerRef} themeMode={mapThemeMode} />

      {isZenMode ? (
        <ZenRestorePill
          shownNotamCount={filteredCount}
          kmlCount={kmlLayers.length}
          isSatellite={isSatellite}
          onRestoreHud={exitZenMode}
        />
      ) : (
        <>
          {isMobile ? (
            <>
              <MobileTopStrip
                shownNotamCount={filteredCount}
                totalNotamCount={allNotams.length}
                filterChips={activeFilterChips}
                isSatellite={isSatellite}
                onOpenTool={handleOpenToolFromStatus}
                onRemoveChip={(chip) => setFilters((current) => chip.clear(current))}
                onToggleMapStyle={toggleMapStyle}
                onEnterZenMode={toggleZenMode}
              />

              <MobileBottomBar
                activeTool={activeTool}
                totalNotamCount={allNotams.length}
                kmlCount={kmlLayers.length}
                quickMarkCount={quickMarks.length}
                hasActiveFilters={activeFiltersPresent}
                onSelectTool={handleSelectTool}
              />
            </>
          ) : (
            <>
              <CommandRail
                activeTool={activeTool}
                totalNotamCount={allNotams.length}
                kmlCount={kmlLayers.length}
                quickMarkCount={quickMarks.length}
                hasActiveFilters={activeFiltersPresent}
                isSatellite={isSatellite}
                onSelectTool={handleSelectTool}
                onToggleMapStyle={toggleMapStyle}
                onEnterZenMode={toggleZenMode}
              />

              <StatusPillBar
                shownNotamCount={filteredCount}
                totalNotamCount={allNotams.length}
                kmlCount={kmlLayers.length}
                quickMarkCount={quickMarks.length}
                filterChips={activeFilterChips}
                onOpenTool={handleOpenToolFromStatus}
                onRemoveChip={(chip) => setFilters((current) => chip.clear(current))}
              />
            </>
          )}

          {activeTool && (
            <ContextualDrawer
              activeTool={activeTool}
              badgeText={drawerBadge}
              isMobile={isMobile}
              onClose={closeDrawer}
            >
              {activeTool === 'notam' && (
                <NotamAnalyzerSection
                  value={notamInput}
                  shownCount={filteredCount}
                  totalCount={allNotams.length}
                  onChange={setNotamInput}
                  onAnalyze={analyzeAndPlot}
                  onClearAll={clearAllNotams}
                />
              )}

              {activeTool === 'kml' && (
                <KmlLayersSection
                  layers={kmlLayers}
                  status={kmlStatus}
                  onUpload={uploadKmlFiles}
                  onToggleVisibility={toggleKmlVisibility}
                  onFocusLayer={focusKml}
                  onRemove={removeKml}
                  onClearAll={clearKml}
                />
              )}

              {activeTool === 'filters' && (
                <FiltersSection
                  filters={filters}
                  onChange={setFilters}
                  onReset={resetFilters}
                  shownCount={filteredCount}
                  totalCount={allNotams.length}
                />
              )}

              {activeTool === 'mark' && (
                <QuickMarkSection
                  lat={quickMarkLat}
                  lon={quickMarkLon}
                  marks={quickMarks}
                  error={quickMarkError}
                  onLatChange={(v) => {
                    setQuickMarkLat(v);
                    if (quickMarkError) clearQuickMarkError();
                  }}
                  onLonChange={(v) => {
                    setQuickMarkLon(v);
                    if (quickMarkError) clearQuickMarkError();
                  }}
                  onFlyTo={flyToQuickMark}
                  onFocusMark={focusQuickMark}
                  onRemoveMark={removeQuickMark}
                  onClearMarks={clearQuickMarks}
                />
              )}
            </ContextualDrawer>
          )}

          {selectedNotam && (
            <NotamDetailsCard
              notam={selectedNotam}
              currentIndex={currentStackIndex}
              stackTotal={selectedStack.length}
              isMobile={isMobile}
              onStep={stepSelectedStack}
              onClose={clearNotamSelection}
            />
          )}
        </>
      )}
    </div>
  );
}
