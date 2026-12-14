import { useCallback, useState, type RefObject } from 'react';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { KmlLayerEntry } from '../types/kml';
import { parseKmlFiles } from '../utils/kml-client';
import { getMapTheme } from '../map/map-theme';
import {
  addKmlLayers,
  clearAllKmlLayers,
  focusKmlLayer,
  getKmlLayers,
  removeKmlLayer,
  toggleKmlLayerVisibility,
} from '../map/kml-layers';

export type KmlStatusTone = 'info' | 'warning' | 'error';

export interface KmlStatusState {
  message: string;
  tone: KmlStatusTone;
}

const LARGE_FILE_NOTICE_BYTES = 15 * 1024 * 1024;

export function useKmlLayers(
  mapRef: RefObject<MapLibreMap | null>,
  isStyleReadyRef: RefObject<boolean>,
  isSatelliteRef: RefObject<boolean>
) {
  const [kmlLayers, setKmlLayers] = useState<KmlLayerEntry[]>([]);
  const [kmlStatus, setKmlStatus] = useState<KmlStatusState | null>(null);

  const uploadKmlFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
      const isLargeUpload = totalBytes >= LARGE_FILE_NOTICE_BYTES;
      const sizeMb = (totalBytes / (1024 * 1024)).toFixed(1);

      setKmlStatus({
        message: isLargeUpload
          ? `Loading large file${files.length > 1 ? 's' : ''} (${sizeMb} MB) — parsing may take a few seconds…`
          : `Loading ${files.length} file${files.length > 1 ? 's' : ''}…`,
        tone: 'info',
      });

      const { results, errors } = await parseKmlFiles(files);
      const map = mapRef.current;

      if (results.length > 0 && map) {
        const addNow = () => {
          addKmlLayers(map, results, getMapTheme(isSatelliteRef.current));
          setKmlLayers(getKmlLayers());
        };
        if (isStyleReadyRef.current) {
          addNow();
        } else {
          map.once('style.load', addNow);
        }
      }

      const errorMessages = errors.map((e) => `${e.fileName}: ${e.error}`);

      if (errorMessages.length > 0) {
        setKmlStatus({ message: errorMessages.join(' | '), tone: 'error' });
      } else {
        setKmlStatus(null);
      }
    },
    [isSatelliteRef, isStyleReadyRef, mapRef]
  );

  const toggleKmlVisibility = useCallback(
    (id: string) => {
      const map = mapRef.current;
      if (!map) return;
      toggleKmlLayerVisibility(map, id);
      setKmlLayers(getKmlLayers());
    },
    [mapRef]
  );

  const focusKml = useCallback(
    (id: string) => {
      const map = mapRef.current;
      if (!map) return;
      focusKmlLayer(map, id);
    },
    [mapRef]
  );

  const removeKml = useCallback(
    (id: string) => {
      const map = mapRef.current;
      if (!map) return;
      removeKmlLayer(map, id);
      const remaining = getKmlLayers();
      setKmlLayers(remaining);
      if (remaining.length === 0) setKmlStatus(null);
    },
    [mapRef]
  );

  const clearKml = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    clearAllKmlLayers(map);
    setKmlLayers([]);
    setKmlStatus(null);
  }, [mapRef]);

  return {
    kmlLayers,
    kmlStatus,
    uploadKmlFiles,
    toggleKmlVisibility,
    focusKml,
    removeKml,
    clearKml,
  };
}
