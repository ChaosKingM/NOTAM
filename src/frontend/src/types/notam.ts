export type AltitudeDatum = 'AGL' | 'MSL' | 'FL' | 'SFC' | 'UNL';

export type AltitudeFilterDatum = 'ALL' | 'AGL' | 'MSL' | 'FL';

export type NotamGeometryType =
  | 'RADIUS'
  | 'AREA'
  | 'ROUTE'
  | 'POINT'
  | 'NAVAID/ROUTE'
  | 'UNKNOWN';

export interface Coordinate {
  lat: number;
  lon: number;
  isGenerated?: boolean;
}

export interface AltitudeEntry {
  raw: string;
  valueFt: number;
  flValue: number | null;
  datum: AltitudeDatum;
}

export interface AltitudeSummary {
  minFt: number | null;
  maxFt: number | null;
  datums: AltitudeDatum[];
  hasAgl: boolean;
  hasMsl: boolean;
  hasFl: boolean;
  hasSfc: boolean;
  hasUnl: boolean;
}

export interface ParsedAltitudesResult {
  labels: string[];
  entries: AltitudeEntry[];
  summary: AltitudeSummary;
}

export interface NotamItem {
  notamId: string | null;
  raw: string;
  fullRaw: string;
  coordinates: Coordinate[];
  altitudes: string[];
  altitudeEntries: AltitudeEntry[];
  altitudeSummary: AltitudeSummary;
  dates: string[];
  geometryType: NotamGeometryType;
  radius: number | null;
  navaids: string[];
  description: string;
}

export interface AltitudeFilter {
  datum?: AltitudeFilterDatum;
  minFt?: number | null;
  maxFt?: number | null;
  treatFlAsMsl?: boolean;
}

export type LngLatBoundsTuple = [[number, number], [number, number]];
