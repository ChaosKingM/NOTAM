import type { FeatureCollection, GeoJsonProperties, Geometry } from 'geojson';

export type BBox = [number, number, number, number];

export interface KmlParsedResult {
  fileName: string;
  geojson: FeatureCollection<Geometry, GeoJsonProperties>;
  featureCount: number;
  bbox: BBox | null;
  warnings: string[];
}

export interface KmlParseErrorItem {
  fileName: string;
  error: string;
  code?: string;
  statusCode?: number;
  warnings?: string[];
}

export interface KmlParseResponse {
  results: KmlParsedResult[];
  errors: KmlParseErrorItem[];
  mode: 'server' | 'client-fallback';
}

export interface KmlLayerEntry {
  id: string;
  fileName: string;
  sourceId: string;
  layerIds: [string, string, string, string];
  color: string;
  visible: boolean;
  bbox: BBox | null;
  warning: string | null;
  featureCount: number;
  geojson: FeatureCollection<Geometry, GeoJsonProperties>;
}
