import { dmsToDecimal, getBearing, generateArcPoints } from '../utils/geo-utils';
import type {
  AltitudeDatum,
  AltitudeEntry,
  AltitudeFilter,
  AltitudeSummary,
  Coordinate,
  NotamGeometryType,
  NotamItem,
  ParsedAltitudesResult,
} from '../types/notam';

const PATTERNS = {
  SEGMENT: /(?=![A-Z0-9]{2,4}\s+\d+\/\d+)/g,
  NOTAM_ID: /!([A-Z0-9]{2,4})\s+(\d+\/\d+)/,
  COORDINATES: /(\d{6,8}(?:\.\d+)?[NS])\s*(\d{7,9}(?:\.\d+)?[EW])/g,
  NAV_AIDS: /([A-Z]{3,5})\s+(VORTAC|VOR|INT|FIX|DME|NDB)/g,
  RADIALS: /R-\d{3}/g,
  RADIUS: /(\d+(?:\.\d+)?)\s*NM\s*RADIUS/,
  DATES: /(\d{10})-(\d{10}|PERM)(\w{0,3})/,
  RADIUS_START: /(\d+(?:\.\d+)?)\s*NM\s*RADIUS\s+OF/,
  ARC: /(?:THEN\s+)?(CLOCKWISE|COUNTER[\s-]*CLOCKWISE|CCW|CW)\s+(?:ON|VIA|ALONG)\s+(?:A\s+)?(\d+(?:\.\d+)?)\s*NM\s+(?:RADIUS\s+)?ARC\s+CENTERED\s+(?:ON|AT)\s+(\d{6,8}(?:\.\d+)?[NS])\s*(\d{7,9}(?:\.\d+)?[EW])/,
} as const;

const UNL_FT = 99999;

interface NotamGroup {
  notamId: string | null;
  parts: string[];
}

/**
 * Main entry point to analyze a text string containing one or more NOTAMs.
 */
export function analyzeNotam(fullText: string): NotamItem[] {
  if (!fullText || typeof fullText !== 'string') return [];

  const segments = fullText.split(PATTERNS.SEGMENT);
  const groups = new Map<string, NotamGroup>();

  segments.forEach((seg, idx) => {
    const trimmed = seg.trim();
    if (!trimmed) return;
    const match = trimmed.match(PATTERNS.NOTAM_ID);
    const key = match ? `${match[1]} ${match[2]}` : `UNKNOWN_${idx}`;
    let group = groups.get(key);
    if (!group) {
      group = {
        notamId: match ? `!${match[1]} ${match[2]}` : null,
        parts: [],
      };
      groups.set(key, group);
    }
    group.parts.push(trimmed.toUpperCase());
  });

  const results: NotamItem[] = [];

  groups.forEach(({ notamId, parts }) => {
    const fullRawText = parts.join('\n');
    const parseText = parts
      .join(' ')
      .replace(
        /(?:\b\d{10}-(?:\d{10}|PERM)\w{0,3}\s+)?END\s+PART\s+\d+\s+OF\s+\d+\s+![A-Z0-9]{2,4}\s+\d+\/\d+(?:\s+[A-Z0-9]{2,4})?\s+PART\s+\d+\s+OF\s+\d+/g,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();

    const baseResult = initializeNotamObject(fullRawText, notamId);
    const groupResults: NotamItem[] = [];

    const altData = parseAltitudes(parseText);
    baseResult.altitudes = altData.labels;
    baseResult.altitudeEntries = altData.entries;
    baseResult.altitudeSummary = altData.summary;
    baseResult.dates = extractDates(parseText, baseResult);
    baseResult.navaids = extractNavaids(parseText);

    const geometryBlocks = parseText.split(
      /(?=WI AN AREA DEFINED AS|WI\s+\d+(?:\.\d+)?\s*NM\s*RADIUS\s+OF|WI A LINE FROM)/
    );

    geometryBlocks.forEach((block) => {
      const trimmedBlock = block.trim();
      if (!trimmedBlock) return;

      const blockAltData = parseAltitudes(trimmedBlock);
      const effectiveAlt = blockAltData.entries.length > 0 ? blockAltData : altData;

      const cloneBase = (): NotamItem => ({
        ...baseResult,
        raw: trimmedBlock,
        fullRaw: fullRawText,
        altitudes: [...effectiveAlt.labels],
        altitudeEntries: effectiveAlt.entries.map((e) => ({ ...e })),
        altitudeSummary: {
          ...effectiveAlt.summary,
          datums: [...effectiveAlt.summary.datums],
        },
        dates: [...baseResult.dates],
        navaids: [...baseResult.navaids],
      });

      const radMatch = trimmedBlock.match(PATTERNS.RADIUS_START);
      if (radMatch) {
        const radiusVal = parseFloat(radMatch[1]);
        const coords = extractCoordinates(trimmedBlock);
        if (coords.length > 0) {
          groupResults.push({
            ...cloneBase(),
            radius: radiusVal,
            coordinates: [coords[0]],
            geometryType: 'RADIUS',
          });
        }
      } else if (trimmedBlock.includes('WI A LINE FROM')) {
        const routeResult = cloneBase();
        routeResult.coordinates = parseAreaCoordinates(trimmedBlock);
        routeResult.geometryType = 'ROUTE';
        if (routeResult.coordinates.length > 0) groupResults.push(routeResult);
      } else if (trimmedBlock.includes('WI AN AREA DEFINED AS')) {
        const areaResult = cloneBase();
        areaResult.coordinates = parseAreaCoordinates(trimmedBlock);
        areaResult.geometryType = 'AREA';
        if (areaResult.coordinates.length > 0) groupResults.push(areaResult);
      }
    });

    if (groupResults.length === 0) {
      const coords = extractCoordinates(parseText);
      if (coords.length > 0) {
        const fallback: NotamItem = {
          ...baseResult,
          raw: parseText,
          fullRaw: fullRawText,
          coordinates: coords,
        };
        fallback.geometryType = determineGeometry(parseText, fallback);
        groupResults.push(fallback);
      }
    }

    results.push(...groupResults);
  });

  return results;
}

function parseAreaCoordinates(text: string): Coordinate[] {
  const coords: Coordinate[] = [];
  const pointsText = text.split(/\s+TO\s+/);
  const origin: Coordinate | null =
    pointsText.length > 0 ? extractCoordinates(pointsText[0])[0] ?? null : null;

  pointsText.forEach((segment, index) => {
    const segmentCoords = extractCoordinates(segment);
    const arcMatch = segment.match(PATTERNS.ARC);

    if (arcMatch) {
      const dirToken = arcMatch[1].toUpperCase();
      const clockwise =
        (dirToken.includes('CLOCKWISE') && !dirToken.includes('COUNTER')) ||
        dirToken === 'CW';
      const radius = parseFloat(arcMatch[2]);
      const centerLat = dmsToDecimal(arcMatch[3]);
      const centerLon = dmsToDecimal(arcMatch[4]);
      const center: Coordinate | null =
        centerLat !== null && centerLon !== null ? { lat: centerLat, lon: centerLon } : null;

      const filteredSegmentCoords = center
        ? segmentCoords.filter(
            (c) => Math.abs(c.lat - center.lat) > 0.0001 || Math.abs(c.lon - center.lon) > 0.0001
          )
        : segmentCoords;
      coords.push(...filteredSegmentCoords);

      const startPoint = coords[coords.length - 1];

      let endPoint: Coordinate | null = null;
      if (index < pointsText.length - 1) {
        const nextCoords = extractCoordinates(pointsText[index + 1]);
        if (nextCoords.length > 0) endPoint = nextCoords[0];
      }
      if (
        !endPoint &&
        (segment.includes('POINT OF ORIGIN') ||
          (pointsText[index + 1] && pointsText[index + 1].includes('POINT OF ORIGIN')))
      ) {
        endPoint = origin;
      }

      if (startPoint && center && endPoint) {
        const startBrng = getBearing(center, startPoint);
        const endBrng = getBearing(center, endPoint);
        const arcPoints = generateArcPoints(center, radius, startBrng, endBrng, clockwise);
        coords.push(...arcPoints.slice(1, -1));
        const closesToOrigin =
          origin !== null &&
          Math.abs(endPoint.lat - origin.lat) < 1e-6 &&
          Math.abs(endPoint.lon - origin.lon) < 1e-6;
        if (!closesToOrigin) {
          coords.push(endPoint);
        }
      }
    } else {
      coords.push(...segmentCoords);
    }
  });

  const deduped = coords.filter(
    (c, i, a) => i === 0 || c.lat !== a[i - 1].lat || c.lon !== a[i - 1].lon
  );
  if (
    deduped.length > 2 &&
    Math.abs(deduped[0].lat - deduped[deduped.length - 1].lat) < 1e-6 &&
    Math.abs(deduped[0].lon - deduped[deduped.length - 1].lon) < 1e-6
  ) {
    deduped.pop();
  }
  return deduped;
}

function initializeNotamObject(raw: string, notamId: string | null = null): NotamItem {
  return {
    notamId,
    raw,
    fullRaw: raw,
    coordinates: [],
    altitudes: [],
    altitudeEntries: [],
    altitudeSummary: {
      minFt: null,
      maxFt: null,
      datums: [],
      hasAgl: false,
      hasMsl: false,
      hasFl: false,
      hasSfc: false,
      hasUnl: false,
    },
    dates: [],
    geometryType: 'UNKNOWN',
    radius: null,
    navaids: [],
    description: '',
  };
}

function extractCoordinates(text: string): Coordinate[] {
  const coords: Coordinate[] = [];
  const matches = text.match(PATTERNS.COORDINATES);

  if (matches) {
    matches.forEach((match) => {
      const latMatch = match.match(/\d{6,8}(?:\.\d+)?[NS]/);
      const lonMatch = match.match(/\d{7,9}(?:\.\d+)?[EW]/);
      if (!latMatch || !lonMatch) return;
      const lat = dmsToDecimal(latMatch[0]);
      const lon = dmsToDecimal(lonMatch[0]);
      if (lat !== null && lon !== null) {
        coords.push({ lat, lon });
      }
    });
  }
  return coords;
}

function extractNavaids(text: string): string[] {
  const matches = text.match(PATTERNS.NAV_AIDS);
  return matches ? [...new Set(matches.map((m) => m.trim()))] : [];
}

/**
 * Parses altitudes from NOTAM text with full AGL / MSL / FL / SFC / UNL datum awareness.
 */
export function parseAltitudes(text: string): ParsedAltitudesResult {
  const entries: AltitudeEntry[] = [];
  const upper = (text || '').toUpperCase();

  const tokenRegex =
    /\b(\d{1,5})\s*-\s*(\d{1,5})\s*FT(?:\s*(AGL|MSL))?\b|\bFL\s*(\d{2,3})\b|\b(\d{1,5})\s*FT(?:\s*(AGL|MSL))?\b|\b(\d{1,5})\s+(AGL|MSL)\b|\b(SFC|UNL)\b/g;

  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(upper)) !== null) {
    if (match[1] && match[2]) {
      const datum = (match[3] as 'AGL' | 'MSL' | undefined) || 'MSL';
      const low = parseInt(match[1], 10);
      const high = parseInt(match[2], 10);
      entries.push({ raw: `${low}FT ${datum}`, valueFt: low, flValue: null, datum });
      entries.push({ raw: `${high}FT ${datum}`, valueFt: high, flValue: null, datum });
    } else if (match[4]) {
      const flVal = parseInt(match[4], 10);
      entries.push({
        raw: `FL${String(flVal).padStart(3, '0')}`,
        valueFt: flVal * 100,
        flValue: flVal,
        datum: 'FL',
      });
    } else if (match[5]) {
      const ftVal = parseInt(match[5], 10);
      const datum = (match[6] as 'AGL' | 'MSL' | undefined) || 'MSL';
      entries.push({ raw: `${ftVal}FT ${datum}`, valueFt: ftVal, flValue: null, datum });
    } else if (match[7] && match[8]) {
      const ftVal = parseInt(match[7], 10);
      const datum = match[8] as 'AGL' | 'MSL';
      entries.push({ raw: `${ftVal}FT ${datum}`, valueFt: ftVal, flValue: null, datum });
    } else if (match[9]) {
      const kw = match[9] as 'SFC' | 'UNL';
      entries.push({
        raw: kw,
        valueFt: kw === 'SFC' ? 0 : UNL_FT,
        flValue: null,
        datum: kw,
      });
    }
  }

  const seen = new Set<string>();
  const uniqueEntries: AltitudeEntry[] = [];
  for (const entry of entries) {
    if (!seen.has(entry.raw)) {
      seen.add(entry.raw);
      uniqueEntries.push(entry);
    }
  }

  const datums: AltitudeDatum[] = [...new Set(uniqueEntries.map((e) => e.datum))];
  const values = uniqueEntries.map((e) => e.valueFt);

  const summary: AltitudeSummary = {
    minFt: values.length > 0 ? Math.min(...values) : null,
    maxFt: values.length > 0 ? Math.max(...values) : null,
    datums,
    hasAgl: datums.includes('AGL'),
    hasMsl: datums.includes('MSL'),
    hasFl: datums.includes('FL'),
    hasSfc: datums.includes('SFC'),
    hasUnl: datums.includes('UNL'),
  };

  return {
    labels: uniqueEntries.map((e) => e.raw),
    entries: uniqueEntries,
    summary,
  };
}

/**
 * Evaluates whether a parsed NOTAM satisfies an altitude filter configuration.
 */
export function matchesAltitudeFilter(
  notam: Pick<NotamItem, 'altitudeEntries'> | null | undefined,
  filter: AltitudeFilter = {}
): boolean {
  const datum = (filter.datum || 'ALL').toUpperCase();
  const minFt = typeof filter.minFt === 'number' && Number.isFinite(filter.minFt) ? filter.minFt : null;
  const maxFt = typeof filter.maxFt === 'number' && Number.isFinite(filter.maxFt) ? filter.maxFt : null;
  const treatFlAsMsl = Boolean(filter.treatFlAsMsl);

  const hasRange = (minFt !== null && minFt > 0) || maxFt !== null;
  if (datum === 'ALL' && !hasRange) {
    return true;
  }

  const entries = Array.isArray(notam?.altitudeEntries) ? notam.altitudeEntries : [];
  if (entries.length === 0) {
    return datum === 'ALL' && !hasRange;
  }

  let relevant: AltitudeEntry[];
  if (datum === 'ALL') {
    relevant = entries;
  } else if (datum === 'AGL') {
    const aglEntries = entries.filter((e) => e.datum === 'AGL');
    if (aglEntries.length === 0) return false;
    const sfcEntries = entries.filter((e) => e.datum === 'SFC');
    relevant = [...sfcEntries, ...aglEntries];
  } else if (datum === 'MSL') {
    const mslEntries = entries.filter(
      (e) => e.datum === 'MSL' || (treatFlAsMsl && e.datum === 'FL')
    );
    if (mslEntries.length === 0) return false;
    const boundsEntries = entries.filter((e) => e.datum === 'SFC' || e.datum === 'UNL');
    relevant = [...boundsEntries, ...mslEntries];
  } else if (datum === 'FL') {
    const flEntries = entries.filter(
      (e) => e.datum === 'FL' || (treatFlAsMsl && e.datum === 'MSL')
    );
    if (flEntries.length === 0) return false;
    const boundsEntries = entries.filter((e) => e.datum === 'SFC' || e.datum === 'UNL');
    relevant = [...boundsEntries, ...flEntries];
  } else {
    relevant = entries;
  }

  if (!hasRange) {
    return relevant.length > 0;
  }

  const vals = relevant.map((e) => e.valueFt);
  const notamMin = Math.min(...vals);
  const notamMax = Math.max(...vals);

  const effectiveMin = minFt !== null ? minFt : 0;
  const effectiveMax = maxFt !== null ? maxFt : Infinity;

  return notamMax >= effectiveMin && notamMin <= effectiveMax;
}

function extractDates(text: string, result: NotamItem): string[] {
  const match = text.match(PATTERNS.DATES);
  if (match) {
    if (match[3]) result.description += ` [TZ: ${match[3]}]`;
    return [match[1], match[2]];
  }
  return [];
}

function determineGeometry(text: string, result: NotamItem): NotamGeometryType {
  const radiusMatch = text.match(PATTERNS.RADIUS);

  if (radiusMatch) {
    result.radius = parseFloat(radiusMatch[1]);
    return 'RADIUS';
  }

  if (result.coordinates.length === 1) return 'POINT';
  if (result.coordinates.length === 2) return 'ROUTE';
  if (result.coordinates.length > 2) return 'AREA';
  if (result.navaids.length > 0) return 'NAVAID/ROUTE';

  return 'UNKNOWN';
}
