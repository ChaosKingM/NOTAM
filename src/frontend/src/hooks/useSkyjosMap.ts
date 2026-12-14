import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Map as MapLibreMap,
  NavigationControl,
  type LngLatLike,
  type MapMouseEvent,
  type Popup,
} from 'maplibre-gl';
import { getMapStyleUrl, MAPTILER_API_KEY } from '../config/env';
import { analyzeNotam } from '../parser/notam-parser';
import {
  filterNotams,
  INITIAL_FILTER_STATE,
  type NotamFilterState,
} from '../services/notam-filter';
import { getMapTheme } from '../map/map-theme';
import { setupMapResources, updateMapSource } from '../map/map-layers';
import { addMarker, clearMarkers } from '../map/map-markers';
import { renderNotamsOnMap, renderSelectedNotamOnMap } from '../map/notam-renderer';
import { resolveClickedNotamStack } from '../map/notam-selection';
import {
  closeKmlPopup,
  getActiveKmlLayerIds,
  handleKmlMapClick,
  initKmlMapInteractions,
  rehydrateKmlLayers,
} from '../map/kml-layers';
import { useKmlLayers } from './useKmlLayers';
import type { Coordinate, NotamItem } from '../types/notam';

export type { KmlStatusState, KmlStatusTone } from './useKmlLayers';
export type { NotamFilterState } from '../services/notam-filter';

const NOTAM_INTERACTIVE_LAYERS = [
  'notam-fill',
  'notam-line',
  'selected-fill',
  'selected-line-highlight',
] as const;

export function useSkyjosMap() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const isStyleReadyRef = useRef(false);
  const isSatelliteRef = useRef(false);
  const activeNotamPopupRef = useRef<Popup | null>(null);
  const allNotamsRef = useRef<NotamItem[]>([]);
  const selectedStackRef = useRef<NotamItem[]>([]);
  const currentStackIndexRef = useRef(0);

  const [allNotams, setAllNotams] = useState<NotamItem[]>([]);
  const [filteredCount, setFilteredCount] = useState(0);
  const [selectedStack, setSelectedStack] = useState<NotamItem[]>([]);
  const [currentStackIndex, setCurrentStackIndex] = useState(0);
  const [filters, setFilters] = useState<NotamFilterState>(INITIAL_FILTER_STATE);
  const [isSatellite, setIsSatellite] = useState(false);

  const kml = useKmlLayers(mapRef, isStyleReadyRef, isSatelliteRef);

  const closeNotamPopup = useCallback(() => {
    activeNotamPopupRef.current?.remove();
    activeNotamPopupRef.current = null;
  }, []);

  const showCurrentFromStack = useCallback(
    (
      map: MapLibreMap,
      stack: NotamItem[],
      index: number,
      clickLngLat: LngLatLike | null = null,
      shouldFly = true
    ) => {
      const data = stack[index];
      if (!data) return;
      closeNotamPopup();
      const theme = getMapTheme(isSatelliteRef.current);
      activeNotamPopupRef.current = renderSelectedNotamOnMap(
        map,
        data,
        index,
        stack.length,
        clickLngLat,
        shouldFly,
        theme
      );
    },
    [closeNotamPopup]
  );

  const clearNotamSelection = useCallback(() => {
    selectedStackRef.current = [];
    currentStackIndexRef.current = 0;
    setSelectedStack([]);
    setCurrentStackIndex(0);
    closeNotamPopup();
    clearMarkers('selection');
    updateMapSource(mapRef.current, 'selected-shape', null);
  }, [closeNotamPopup]);

  const applyFiltersAndRender = useCallback(
    (map: MapLibreMap, sourceNotams: NotamItem[], shouldFly: boolean) => {
      if (!isStyleReadyRef.current) {
        map.once('style.load', () => applyFiltersAndRender(map, sourceNotams, shouldFly));
        return;
      }

      const filtered = filterNotams(sourceNotams, filters);
      setFilteredCount(filtered.length);

      const handleMarkerSelect = (notam: NotamItem, coord: Coordinate) => {
        closeKmlPopup();
        selectedStackRef.current = [notam];
        currentStackIndexRef.current = 0;
        setSelectedStack([notam]);
        setCurrentStackIndex(0);
        showCurrentFromStack(map, [notam], 0, [coord.lon, coord.lat], true);
      };

      renderNotamsOnMap(
        map,
        sourceNotams,
        filtered,
        handleMarkerSelect,
        shouldFly,
        getMapTheme(isSatelliteRef.current)
      );
    },
    [filters, showCurrentFromStack]
  );

  const applyFiltersRef = useRef(applyFiltersAndRender);
  applyFiltersRef.current = applyFiltersAndRender;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!MAPTILER_API_KEY) {
      console.warn(
        'MAPTILER_API_KEY is not configured. Create a .env file locally or set the MAPTILER_API_KEY GitHub Actions secret.'
      );
    }

    const map = new MapLibreMap({
      container: mapContainerRef.current,
      zoom: 3,
      center: [-98, 39],
      style: getMapStyleUrl('basic'),
    });

    mapRef.current = map;
    map.addControl(new NavigationControl(), 'bottom-right');

    if (map.isStyleLoaded()) {
      isStyleReadyRef.current = true;
      setupMapResources(map, getMapTheme(isSatelliteRef.current));
    }

    map.on('style.load', () => {
      const theme = getMapTheme(isSatelliteRef.current);
      isStyleReadyRef.current = true;
      setupMapResources(map, theme);
      initKmlMapInteractions();
      if (allNotamsRef.current.length > 0) {
        applyFiltersRef.current(map, allNotamsRef.current, false);
      }
      rehydrateKmlLayers(map, theme);
      if (selectedStackRef.current.length > 0) {
        showCurrentFromStack(
          map,
          selectedStackRef.current,
          currentStackIndexRef.current,
          null,
          false
        );
      }
    });

    map.on('mousemove', (e: MapMouseEvent) => {
      const notamIds = NOTAM_INTERACTIVE_LAYERS.filter((id) => Boolean(map.getLayer(id)));
      const queryLayers = [...notamIds, ...getActiveKmlLayerIds(map)];
      if (queryLayers.length === 0) return;
      const hits = map.queryRenderedFeatures(e.point, { layers: queryLayers });
      map.getCanvas().style.cursor = hits.length > 0 ? 'pointer' : '';
    });

    map.on('click', (e: MapMouseEvent) => {
      const clickableNotamLayers = ['notam-fill', 'notam-line'].filter((id) =>
        Boolean(map.getLayer(id))
      );
      const exactHits =
        clickableNotamLayers.length > 0
          ? map.queryRenderedFeatures(e.point, { layers: clickableNotamLayers })
          : [];

      // Add a small hit buffer strictly for thin ROUTE LineStrings so routes nested inside polygons are easy to click
      const routeBufferHits = map.getLayer('notam-line')
        ? map
            .queryRenderedFeatures(
              [
                [e.point.x - 5, e.point.y - 5],
                [e.point.x + 5, e.point.y + 5],
              ],
              { layers: ['notam-line'] }
            )
            .filter((f) => f.geometry.type === 'LineString')
        : [];

      const notamHits = [...routeBufferHits, ...exactHits];

      if (notamHits.length > 0) {
        closeKmlPopup();
        const ids = [
          ...new Set(
            notamHits
              .map((f) => Number((f.properties as Record<string, unknown> | undefined)?.id))
              .filter((id) => Number.isInteger(id))
          ),
        ];
        const matched = ids.map((id) => allNotamsRef.current[id]).filter(Boolean);
        if (matched.length > 0) {
          const { stack, index } = resolveClickedNotamStack(
            matched,
            selectedStackRef.current,
            currentStackIndexRef.current
          );
          selectedStackRef.current = stack;
          currentStackIndexRef.current = index;
          setSelectedStack(stack);
          setCurrentStackIndex(index);
          showCurrentFromStack(map, stack, index, e.lngLat, true);
          return;
        }
      }

      if (handleKmlMapClick(map, e)) {
        clearNotamSelection();
        return;
      }

      clearNotamSelection();
      closeKmlPopup();
    });

    return () => {
      closeNotamPopup();
      closeKmlPopup();
      clearMarkers('all');
      map.remove();
      mapRef.current = null;
      isStyleReadyRef.current = false;
    };
  }, [clearNotamSelection, closeNotamPopup, showCurrentFromStack]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || allNotams.length === 0) return;
    applyFiltersAndRender(map, allNotams, false);
  }, [allNotams, filters, applyFiltersAndRender]);

  const analyzeAndPlot = useCallback(
    (rawText: string) => {
      const map = mapRef.current;
      if (!map || !rawText.trim()) return;
      const parsed = analyzeNotam(rawText);
      allNotamsRef.current = parsed;
      setAllNotams(parsed);
      clearNotamSelection();
      applyFiltersAndRender(map, parsed, true);
    },
    [applyFiltersAndRender, clearNotamSelection]
  );

  const clearAllNotams = useCallback(() => {
    allNotamsRef.current = [];
    setAllNotams([]);
    setFilteredCount(0);
    clearNotamSelection();
    updateMapSource(mapRef.current, 'notam-shapes', []);
    clearMarkers('all');
  }, [clearNotamSelection]);

  const toggleMapStyle = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    setIsSatellite((prev) => {
      const next = !prev;
      isSatelliteRef.current = next;
      isStyleReadyRef.current = false;
      const theme = getMapTheme(next);
      map.setStyle(getMapStyleUrl(theme.styleName));
      return next;
    });
  }, []);

  const flyToQuickMark = useCallback((latStr: string, lonStr: string) => {
    const map = mapRef.current;
    if (!map) return;
    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);
    if (!Number.isNaN(lat) && !Number.isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      const theme = getMapTheme(isSatelliteRef.current);
      map.flyTo({ center: [lon, lat], zoom: 12 });
      addMarker(map, lat, lon, theme.quickMarkColor, null, 'manual');
    }
  }, []);

  const stepSelectedStack = useCallback(
    (delta: number) => {
      const map = mapRef.current;
      if (!map) return;
      const nextIdx = currentStackIndex + delta;
      if (nextIdx < 0 || nextIdx >= selectedStack.length) return;
      currentStackIndexRef.current = nextIdx;
      setCurrentStackIndex(nextIdx);
      showCurrentFromStack(map, selectedStack, nextIdx, null, true);
    },
    [currentStackIndex, selectedStack, showCurrentFromStack]
  );

  return {
    mapContainerRef,
    allNotams,
    filteredCount,
    selectedStack,
    currentStackIndex,
    selectedNotam: selectedStack[currentStackIndex] ?? null,
    filters,
    setFilters,
    isSatellite,
    mapThemeMode: getMapTheme(isSatellite).mode,
    ...kml,
    analyzeAndPlot,
    clearAllNotams,
    clearNotamSelection,
    stepSelectedStack,
    toggleMapStyle,
    flyToQuickMark,
  };
}
