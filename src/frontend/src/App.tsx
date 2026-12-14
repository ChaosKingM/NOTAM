import { useEffect, useState } from 'react';
import { useSkyjosMap } from './hooks/useSkyjosMap';
import { useHudState } from './hooks/useHudState';
import { hasActiveNotamFilters } from './services/notam-filter';
import { MapViewport } from './components/map/MapViewport';
import { CommandRail } from './components/hud/CommandRail';
import { ContextualDrawer } from './components/hud/ContextualDrawer';
import { ZenRestorePill } from './components/hud/ZenRestorePill';
import { NotamDetailsCard } from './components/inspector/NotamDetailsCard';
import { NotamAnalyzerSection } from './components/sidebar/NotamAnalyzerSection';
import { KmlLayersSection } from './components/sidebar/KmlLayersSection';
import { FiltersSection } from './components/sidebar/FiltersSection';
import { QuickMarkSection } from './components/sidebar/QuickMarkSection';

const AUTO_COLLAPSE_DRAWER_BREAKPOINT_PX = 1280;

export function App() {
  const {
    mapContainerRef,
    allNotams,
    filteredCount,
    selectedStack,
    currentStackIndex,
    selectedNotam,
    filters,
    setFilters,
    isSatellite,
    mapThemeMode,
    kmlLayers,
    kmlStatus,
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
  } = useSkyjosMap();

  const { activeTool, isZenMode, toggleTool, closeDrawer, toggleZenMode, exitZenMode } =
    useHudState({
      initialTool: 'notam',
      onEscapeWhenDrawerClosed: clearNotamSelection,
    });

  // Preserve form inputs across drawer switches and Zen Mode toggles
  const [notamInput, setNotamInput] = useState('');
  const [quickMarkLat, setQuickMarkLat] = useState('');
  const [quickMarkLon, setQuickMarkLon] = useState('');

  // Auto-collapse left drawer on medium screens (< 1280px) when opening the right inspector
  useEffect(() => {
    if (selectedNotam && window.innerWidth < AUTO_COLLAPSE_DRAWER_BREAKPOINT_PX) {
      closeDrawer();
    }
  }, [selectedNotam, closeDrawer]);

  const activeFiltersPresent = hasActiveNotamFilters(filters);

  const drawerBadge =
    activeTool === 'kml' && kmlLayers.length > 0
      ? String(kmlLayers.length)
      : activeTool === 'notam' && allNotams.length > 0
        ? String(allNotams.length)
        : undefined;

  return (
    <div
      data-map-theme={mapThemeMode}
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
          <CommandRail
            activeTool={activeTool}
            totalNotamCount={allNotams.length}
            kmlCount={kmlLayers.length}
            hasActiveFilters={activeFiltersPresent}
            isSatellite={isSatellite}
            onSelectTool={toggleTool}
            onToggleMapStyle={toggleMapStyle}
            onEnterZenMode={toggleZenMode}
          />

          {activeTool && (
            <ContextualDrawer
              activeTool={activeTool}
              badgeText={drawerBadge}
              onClose={closeDrawer}
            >
              {activeTool === 'notam' && (
                <NotamAnalyzerSection
                  value={notamInput}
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
                  shownCount={filteredCount}
                  totalCount={allNotams.length}
                />
              )}

              {activeTool === 'mark' && (
                <QuickMarkSection
                  lat={quickMarkLat}
                  lon={quickMarkLon}
                  onLatChange={setQuickMarkLat}
                  onLonChange={setQuickMarkLon}
                  onFlyTo={flyToQuickMark}
                />
              )}
            </ContextualDrawer>
          )}

          {selectedNotam && (
            <NotamDetailsCard
              notam={selectedNotam}
              currentIndex={currentStackIndex}
              stackTotal={selectedStack.length}
              onStep={stepSelectedStack}
              onClose={clearNotamSelection}
            />
          )}
        </>
      )}
    </div>
  );
}
