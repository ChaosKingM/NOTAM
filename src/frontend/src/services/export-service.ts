import type { NotamItem } from '../types/notam';

function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

export async function copyNotamRaw(notam: NotamItem): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(notam.fullRaw || notam.raw || '');
    return true;
  } catch {
    return false;
  }
}

export async function copyNotamJson(notam: NotamItem): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(JSON.stringify(notam, null, 2));
    return true;
  } catch {
    return false;
  }
}

export function downloadNotamCsv(notam: NotamItem): void {
  const explicit = (notam.coordinates || []).filter((c) => !c.isGenerated);
  const rows = [
    ['Attribute', 'Value'],
    ['NotamID', notam.notamId || 'N/A'],
    ['Type', notam.geometryType],
    ['Coordinates', explicit.map((c) => `${c.lat},${c.lon}`).join(';')],
    ['Altitude', (notam.altitudes || []).join(';')],
    ['Dates', (notam.dates || []).join('-')],
    ['RawNOTAM', notam.fullRaw || notam.raw || ''],
  ];

  const csv = rows.map((r) => r.map(csvEscape).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `notam_${(notam.notamId || notam.geometryType).replace(/[^a-zA-Z0-9_-]/g, '_')}.csv`;
  a.click();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}
