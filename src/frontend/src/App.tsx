import { useSkyjosMap } from './hooks/useSkyjosMap';
import { MapCanvas } from './components/map/MapCanvas';
import { NotamDetailsCard } from './components/inspector/NotamDetailsCard';
import { ControlSidebar } from './components/sidebar/ControlSidebar';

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
    kmlLayers,
    kmlStatus,
    analyzeAndPlot,
    clearAllNotams,
    clearNotamSelection,
    stepSelectedStack,
    uploadKmlFiles,
    removeKml,
    clearKml,
    toggleMapStyle,
    flyToQuickMark,
  } = useSkyjosMap();

  return (
    <div className="relative h-full w-full overflow-hidden bg-cockpit-void text-ink-primary">
      <MapCanvas containerRef={mapContainerRef} />

      {selectedNotam && (
        <NotamDetailsCard
          notam={selectedNotam}
          currentIndex={currentStackIndex}
          stackTotal={selectedStack.length}
          onStep={stepSelectedStack}
          onClose={clearNotamSelection}
        />
      )}

      <ControlSidebar
        filters={filters}
        onFiltersChange={setFilters}
        shownNotamCount={filteredCount}
        totalNotamCount={allNotams.length}
        kmlLayers={kmlLayers}
        kmlStatus={kmlStatus}
        isSatellite={isSatellite}
        onAnalyzeNotam={analyzeAndPlot}
        onClearNotams={clearAllNotams}
        onUploadKml={uploadKmlFiles}
        onRemoveKml={removeKml}
        onClearKml={clearKml}
        onFlyToQuickMark={flyToQuickMark}
        onToggleMapStyle={toggleMapStyle}
      />
    </div>
  );
}
