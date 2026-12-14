import type { NotamItem } from '../types/notam';
import { getNotamFootprintAreaNm2 } from '../utils/geo-utils';

export interface ResolvedNotamSelection {
  stack: NotamItem[];
  index: number;
}

const GEOMETRY_PRIORITY: Record<NotamItem['geometryType'], number> = {
  POINT: 0,
  ROUTE: 1,
  'NAVAID/ROUTE': 1,
  RADIUS: 2,
  AREA: 2,
  UNKNOWN: 3,
};

/**
 * Comparator sorting NOTAMs from most specific (points, routes, smallest polygons)
 * to least specific (largest outer airspace polygons).
 */
export function compareNotamSpecificity(a: NotamItem, b: NotamItem): number {
  const priorityDiff = GEOMETRY_PRIORITY[a.geometryType] - GEOMETRY_PRIORITY[b.geometryType];
  if (priorityDiff !== 0) return priorityDiff;

  const areaDiff = getNotamFootprintAreaNm2(a) - getNotamFootprintAreaNm2(b);
  if (Math.abs(areaDiff) > 1e-6) return areaDiff;

  return 0;
}

/**
 * Returns hit NOTAMs sorted so nested/smaller shapes always precede larger outer shapes.
 */
export function sortNotamHitStack(notams: readonly NotamItem[]): NotamItem[] {
  return [...notams].sort(compareNotamSpecificity);
}

/**
 * Resolves which NOTAM stack and index should become active after a map click.
 * - Always prioritizes the innermost / smallest NOTAM at the clicked point (`index = 0`).
 * - If the user clicks the exact same overlapping stack again, cycles to the next NOTAM.
 */
export function resolveClickedNotamStack(
  hitNotams: readonly NotamItem[],
  previousStack: readonly NotamItem[],
  previousIndex: number
): ResolvedNotamSelection {
  const stack = sortNotamHitStack(hitNotams);
  if (stack.length <= 1) {
    return { stack, index: 0 };
  }

  const isSameStack =
    stack.length === previousStack.length &&
    stack.every((item, idx) => item === previousStack[idx]);

  if (isSameStack) {
    const nextIndex = (previousIndex + 1) % stack.length;
    return { stack, index: nextIndex };
  }

  return { stack, index: 0 };
}
