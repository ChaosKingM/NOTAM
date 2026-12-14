import { Popup, type LngLatLike, type Map as MapLibreMap } from 'maplibre-gl';
import type { NotamItem } from '../types/notam';
import { escapeHtml } from '../utils/sanitize';

/**
 * Creates and attaches a styled MapLibre popup for the selected NOTAM.
 */
export function showNotamMapPopup(
  map: MapLibreMap,
  data: NotamItem,
  lngLat: LngLatLike,
  currentIdx: number,
  stackTotal: number
): Popup {
  const title = data.notamId || data.geometryType || 'NOTAM';
  const altText = (data.altitudes || []).join(' / ') || 'N/A';
  const dateText = (data.dates || []).join(' – ') || 'N/A';
  const rawText = data.fullRaw || data.raw || '';
  const preview = rawText.length > 260 ? `${rawText.slice(0, 260)}…` : rawText;

  const stackBadge =
    stackTotal > 1
      ? `<span class="notam-popup-stack">${currentIdx + 1} / ${stackTotal}</span>`
      : '';

  const html = `
    <div class="notam-popup">
      <div class="notam-popup-header">
        <strong>${escapeHtml(title)}</strong>
        <span>(${escapeHtml(data.geometryType)})</span>
        ${stackBadge}
      </div>
      <div class="notam-popup-meta">
        <div><strong>Alt:</strong> ${escapeHtml(altText)}</div>
        <div><strong>Dates:</strong> ${escapeHtml(dateText)}</div>
      </div>
      <pre class="notam-popup-raw">${escapeHtml(preview)}</pre>
    </div>
  `;

  return new Popup({
    closeButton: true,
    closeOnClick: false,
    maxWidth: '340px',
  })
    .setLngLat(lngLat)
    .setHTML(html)
    .addTo(map);
}
