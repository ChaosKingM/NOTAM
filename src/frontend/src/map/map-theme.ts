import type { MapStyleName } from '../config/env';

export type MapThemeMode = 'day' | 'night';

export interface MapVisualTheme {
  mode: MapThemeMode;
  styleName: MapStyleName;
  notamFillColor: string;
  notamFillOpacity: number;
  notamLineColor: string;
  notamLineWidth: number;
  notamLineOpacity: number;
  selectedFillColor: string;
  selectedFillOpacity: number;
  selectedLineColor: string;
  selectedLineWidth: number;
  selectedLineOpacity: number;
  notamMarkerColor: string;
  selectedMarkerColor: string;
  quickMarkColor: string;
  kmlPointStrokeColor: string;
  kmlPolygonOutlineWidth: number;
}

/**
 * High-contrast visual theme for light OSM daylight vector maps.
 * Reinforces stroke colors and saturation so geometries stay crisp over bright tiles.
 */
export const DAY_MAP_THEME: MapVisualTheme = {
  mode: 'day',
  styleName: 'basic',
  notamFillColor: '#0099c6',
  notamFillOpacity: 0.22,
  notamLineColor: '#007ea3',
  notamLineWidth: 3.8,
  notamLineOpacity: 0.95,
  selectedFillColor: '#f57c00',
  selectedFillOpacity: 0.34,
  selectedLineColor: '#d96800',
  selectedLineWidth: 5.5,
  selectedLineOpacity: 1,
  notamMarkerColor: '#007ea3',
  selectedMarkerColor: '#d96800',
  quickMarkColor: '#d84315',
  kmlPointStrokeColor: '#0b0e14',
  kmlPolygonOutlineWidth: 2.5,
};

/**
 * Luminous glass-cockpit visual theme for dark Satellite Hybrid imagery.
 */
export const NIGHT_MAP_THEME: MapVisualTheme = {
  mode: 'night',
  styleName: 'hybrid',
  notamFillColor: '#00bef0',
  notamFillOpacity: 0.28,
  notamLineColor: '#00bef0',
  notamLineWidth: 3.5,
  notamLineOpacity: 0.9,
  selectedFillColor: '#ff9800',
  selectedFillOpacity: 0.42,
  selectedLineColor: '#ff9800',
  selectedLineWidth: 5.5,
  selectedLineOpacity: 1,
  notamMarkerColor: '#00bef0',
  selectedMarkerColor: '#ff9800',
  quickMarkColor: '#ff5722',
  kmlPointStrokeColor: '#ffffff',
  kmlPolygonOutlineWidth: 2,
};

export function getMapTheme(isSatellite: boolean): MapVisualTheme {
  return isSatellite ? NIGHT_MAP_THEME : DAY_MAP_THEME;
}
