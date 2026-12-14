import { useCallback, useRef, useState, type RefObject } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { dmsToDecimal } from '../utils/geo-utils';
import { getMapTheme } from '../map/map-theme';
import { addMarker, clearMarkers, removeMarkerById } from '../map/map-markers';

export interface QuickMarkEntry {
  id: string;
  lat: number;
  lon: number;
  label: string;
}

function parseSingleAxis(raw: string, axis: 'lat' | 'lon'): number | null {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return null;

  const maxAbs = axis === 'lat' ? 90 : 180;
  const validDir = axis === 'lat' ? /[NS]$/i : /[WE]$/i;

  if (/[NSWE]/i.test(trimmed)) {
    if (!validDir.test(trimmed)) return null;
    const compact = trimmed.replace(/[\s°'"′″]+/g, '');
    const dec = dmsToDecimal(compact);
    return dec !== null && Math.abs(dec) <= maxAbs ? dec : null;
  }

  if (!/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && Math.abs(num) <= maxAbs ? num : null;
}

/**
 * Parses decimal degrees (e.g. `44.2334`, `-98.4821`), aeronautical DMS
 * (e.g. `442334N`, `0984821W`), or a combined pair pasted into the Lat input.
 */
export function parseCoordinateInput(
  latRaw: string,
  lonRaw: string
): { lat: number; lon: number } | null {
  let latStr = latRaw.trim();
  let lonStr = lonRaw.trim();

  // Convenience: allow pasting "44.2334, -98.4821" or "442334N 0984821W" directly into Lat
  if (!lonStr && latStr) {
    const parts = latStr.split(/[\s,]+/).filter(Boolean);
    if (parts.length === 2) {
      [latStr, lonStr] = parts;
    }
  }

  const lat = parseSingleAxis(latStr, 'lat');
  const lon = parseSingleAxis(lonStr, 'lon');
  if (lat === null || lon === null) return null;

  return { lat, lon };
}

export function formatQuickMarkCoord(lat: number, lon: number): string {
  return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
}

export function useQuickMarks(
  mapRef: RefObject<MapLibreMap | null>,
  isSatelliteRef: RefObject<boolean>
) {
  const [quickMarks, setQuickMarks] = useState<QuickMarkEntry[]>([]);
  const [quickMarkError, setQuickMarkError] = useState<string | null>(null);
  const quickMarksRef = useRef<QuickMarkEntry[]>([]);
  const nextIdRef = useRef(1);

  const flyToQuickMark = useCallback(
    (latStr: string, lonStr: string): boolean => {
      const map = mapRef.current;
      if (!map) return false;

      const parsed = parseCoordinateInput(latStr, lonStr);
      if (!parsed) {
        setQuickMarkError(
          'Invalid coordinates. Use decimal (44.2334, -98.4821) or DMS (442334N, 0984821W).'
        );
        return false;
      }

      setQuickMarkError(null);
      const { lat, lon } = parsed;
      const label = formatQuickMarkCoord(lat, lon);

      map.flyTo({ center: [lon, lat], zoom: 12 });

      // Keep side effects (addMarker) outside React state updaters so StrictMode never creates ghost pins
      const duplicate = quickMarksRef.current.find(
        (m) => Math.abs(m.lat - lat) < 1e-5 && Math.abs(m.lon - lon) < 1e-5
      );
      if (duplicate) return true;

      const id = `qmark-${nextIdRef.current++}`;
      const theme = getMapTheme(isSatelliteRef.current);
      addMarker(map, lat, lon, theme.quickMarkColor, null, 'manual', id);

      const next = [{ id, lat, lon, label }, ...quickMarksRef.current];
      quickMarksRef.current = next;
      setQuickMarks(next);

      return true;
    },
    [isSatelliteRef, mapRef]
  );

  const focusQuickMark = useCallback(
    (id: string) => {
      const map = mapRef.current;
      if (!map) return;
      const target = quickMarksRef.current.find((m) => m.id === id);
      if (!target) return;
      map.flyTo({ center: [target.lon, target.lat], zoom: 12 });
    },
    [mapRef]
  );

  const removeQuickMark = useCallback((id: string) => {
    removeMarkerById(id);
    const next = quickMarksRef.current.filter((m) => m.id !== id);
    quickMarksRef.current = next;
    setQuickMarks(next);
  }, []);

  const clearQuickMarks = useCallback(() => {
    clearMarkers('manual');
    quickMarksRef.current = [];
    setQuickMarks([]);
    setQuickMarkError(null);
  }, []);

  const clearQuickMarkError = useCallback(() => {
    setQuickMarkError(null);
  }, []);

  return {
    quickMarks,
    quickMarkError,
    flyToQuickMark,
    focusQuickMark,
    removeQuickMark,
    clearQuickMarks,
    clearQuickMarkError,
  };
}
