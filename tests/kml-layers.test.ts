import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Map as MapLibreMap } from 'maplibre-gl';
import type { KmlParsedResult } from '../src/frontend/src/types/kml';
import {
  addKmlLayers,
  clearAllKmlLayers,
  focusKmlLayer,
  getActiveKmlLayerIds,
  getKmlLayers,
  rehydrateKmlLayers,
  toggleKmlLayerVisibility,
} from '../src/frontend/src/map/kml-layers';

function createMockMap() {
  const sources = new Map<string, unknown>();
  const layers = new Map<string, { layout?: Record<string, unknown> }>();
  const fitBounds = vi.fn();
  const setLayoutProperty = vi.fn((layerId: string, prop: string, value: unknown) => {
    const existing = layers.get(layerId);
    if (existing) {
      existing.layout = { ...(existing.layout ?? {}), [prop]: value };
    }
  });

  const mockMap = {
    getStyle: () => ({}),
    getSource: (id: string) => sources.get(id),
    addSource: (id: string, spec: unknown) => {
      sources.set(id, spec);
    },
    removeSource: (id: string) => {
      sources.delete(id);
    },
    getLayer: (id: string) => layers.get(id),
    addLayer: (spec: { id: string; layout?: Record<string, unknown> }) => {
      layers.set(spec.id, { layout: { ...(spec.layout ?? {}) } });
    },
    removeLayer: (id: string) => {
      layers.delete(id);
    },
    setLayoutProperty,
    fitBounds,
  };

  return {
    map: mockMap as unknown as MapLibreMap,
    layers,
    fitBounds,
    setLayoutProperty,
  };
}

function makeParsedKml(fileName: string, bbox: [number, number, number, number] | null): KmlParsedResult {
  return {
    fileName,
    featureCount: 1,
    bbox,
    warnings: [],
    geojson: {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: { name: fileName },
          geometry: {
            type: 'Point',
            coordinates: bbox ? [bbox[0], bbox[1]] : [-98, 39],
          },
        },
      ],
    },
  };
}

describe('KML/KMZ per-layer visibility toggle & Fit-to-Bounds', () => {
  afterEach(() => {
    const { map } = createMockMap();
    clearAllKmlLayers(map);
  });

  it('toggles visibility on all 4 sublayers and excludes hidden layers from active hit queries', () => {
    const { map, setLayoutProperty } = createMockMap();
    const [layerA, layerB] = addKmlLayers(map, [
      makeParsedKml('corridor.kmz', [-100, 38, -99, 39]),
      makeParsedKml('approach.kml', [-98, 40, -97, 41]),
    ]);

    expect(getActiveKmlLayerIds(map)).toHaveLength(8);

    const afterHide = toggleKmlLayerVisibility(map, layerA.id);
    expect(afterHide).toBe(false);
    expect(getKmlLayers().find((l) => l.id === layerA.id)?.visible).toBe(false);
    expect(getKmlLayers().find((l) => l.id === layerB.id)?.visible).toBe(true);

    for (const subId of layerA.layerIds) {
      expect(setLayoutProperty).toHaveBeenCalledWith(subId, 'visibility', 'none');
    }
    expect(getActiveKmlLayerIds(map)).toEqual([...layerB.layerIds]);

    const afterShow = toggleKmlLayerVisibility(map, layerA.id);
    expect(afterShow).toBe(true);
    for (const subId of layerA.layerIds) {
      expect(setLayoutProperty).toHaveBeenCalledWith(subId, 'visibility', 'visible');
    }
    expect(getActiveKmlLayerIds(map)).toHaveLength(8);
  });

  it('preserves hidden visibility state across map style rehydration (OSM <-> Satellite)', () => {
    const { map, layers } = createMockMap();
    const [layer] = addKmlLayers(map, [makeParsedKml('hidden_zone.kml', [-105, 39, -104, 40])]);

    toggleKmlLayerVisibility(map, layer.id);
    rehydrateKmlLayers(map);

    for (const subId of layer.layerIds) {
      expect(layers.get(subId)?.layout?.visibility).toBe('none');
    }
  });

  it('focuses the map camera on a single KML layer bounding box and handles missing bounds safely', () => {
    const { map, fitBounds } = createMockMap();
    const [withBounds, withoutBounds] = addKmlLayers(map, [
      makeParsedKml('airspace.kmz', [-104.9, 39.6, -104.5, 39.9]),
      makeParsedKml('no_bbox.kml', null),
    ]);

    fitBounds.mockClear();

    expect(focusKmlLayer(map, withBounds.id)).toBe(true);
    expect(fitBounds).toHaveBeenCalledTimes(1);
    expect(fitBounds).toHaveBeenCalledWith(
      [
        [-104.9, 39.6],
        [-104.5, 39.9],
      ],
      expect.objectContaining({ padding: 80, maxZoom: 15, essential: true })
    );

    fitBounds.mockClear();
    expect(focusKmlLayer(map, withoutBounds.id)).toBe(false);
    expect(focusKmlLayer(map, 'kml-missing')).toBe(false);
    expect(toggleKmlLayerVisibility(map, 'kml-missing')).toBeNull();
    expect(fitBounds).not.toHaveBeenCalled();
  });
});
