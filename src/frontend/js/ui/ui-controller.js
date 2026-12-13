/**
 * Collects and exports references to DOM elements.
 * Populated safely on DOMContentLoaded via initUIEventListeners().
 */
export const ui = {};

function collectUiRefs() {
    if (typeof document === 'undefined') return;
    Object.assign(ui, {
        notamInput: document.getElementById('notam-input'),
        analyzerBtn: document.getElementById('btn-analyzer'),
        filterAltDatum: document.getElementById('filter-alt-datum'),
        filterAltMin: document.getElementById('filter-alt-min'),
        filterAltMax: document.getElementById('filter-alt-max'),
        filterAltCrossFl: document.getElementById('filter-alt-cross-fl'),
        labelAltMin: document.getElementById('label-alt-min'),
        labelAltMax: document.getElementById('label-alt-max'),
        filterDateStart: document.getElementById('filter-date-start'),
        filterDateEnd: document.getElementById('filter-date-end'),
        filterMatchCount: document.getElementById('filter-match-count'),
        infoPanel: document.getElementById('selection-details'),
        infoNotamId: document.getElementById('info-notam-id'),
        infoType: document.getElementById('info-type'),
        infoCoords: document.getElementById('info-coords'),
        infoAlt: document.getElementById('info-alt'),
        infoDate: document.getElementById('info-date'),
        infoRawNotam: document.getElementById('info-raw-notam'),
        copyFeedback: document.getElementById('copy-feedback'),
        navContainer: document.getElementById('notam-navigation'),
        counterText: document.getElementById('notam-counter'),
        btnPrev: document.getElementById('btn-prev-notam'),
        btnNext: document.getElementById('btn-next-notam'),
        btnCopyRaw: document.getElementById('btn-copy-raw'),
        btnCopy: document.getElementById('btn-copy'),
        btnDownload: document.getElementById('btn-download'),
        btnToggleView: document.getElementById('btn-toggle-view'),
        btnMapMark: document.getElementById('btn-map-mark'),
        btnToggleSidebar: document.getElementById('btn-toggle-sidebar'),
        btnCloseDetails: document.getElementById('btn-close-details'),
        btnClearAll: document.getElementById('btn-clear-all'),
        latField: document.getElementById('lat-field'),
        lonField: document.getElementById('lon-field')
    });
}

let feedbackTimer = null;

/**
 * Initializes DOM references and non-intrusive UI event listeners.
 */
export function initUIEventListeners() {
    collectUiRefs();

    const headers = document.querySelectorAll('.collapsible-header');
    headers.forEach((header) => {
        header.onclick = () => {
            const contentId = header.getAttribute('data-target');
            if (contentId) toggleSection(contentId);
        };
    });

    const btnToggle = ui.btnToggleSidebar;
    if (btnToggle) {
        btnToggle.onclick = () => {
            const panel = document.getElementById('control-panel');
            if (!panel) return;

            panel.classList.toggle('collapsed-sidebar');
            btnToggle.classList.toggle('collapsed-tab');

            const arrow = btnToggle.querySelector('.toggle-arrow');
            if (arrow) {
                const isCollapsed = panel.classList.contains('collapsed-sidebar');
                arrow.innerText = isCollapsed ? '◀' : '▶';
            }
        };
    }
}

/**
 * Shows a temporary non-blocking status feedback message inside the selection card.
 */
export function showCopyFeedback(message) {
    if (!ui.copyFeedback) return;
    ui.copyFeedback.textContent = message;
    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
        if (ui.copyFeedback) ui.copyFeedback.textContent = '';
    }, 2200);
}

/**
 * Updates the floating selection card with full details + raw NOTAM text.
 */
export function updateSidebarInfo(data, currentIdx = 0, stackTotal = 1) {
    if (!ui.infoPanel) return;

    if (!data) {
        ui.infoPanel.style.display = 'none';
        if (ui.copyFeedback) ui.copyFeedback.textContent = '';
        return;
    }

    ui.infoPanel.style.display = 'block';

    if (stackTotal > 1) {
        ui.navContainer.style.display = 'flex';
        ui.counterText.textContent = `${currentIdx + 1} of ${stackTotal}`;
        ui.btnPrev.disabled = currentIdx === 0;
        ui.btnNext.disabled = currentIdx === stackTotal - 1;
    } else {
        ui.navContainer.style.display = 'none';
    }

    if (ui.infoNotamId) {
        if (data.notamId) {
            ui.infoNotamId.textContent = data.notamId;
            ui.infoNotamId.style.display = 'inline-block';
        } else {
            ui.infoNotamId.style.display = 'none';
        }
    }

    let typeStr = `TYPE: ${data.geometryType}${data.radius ? ` (${data.radius}NM RADIUS)` : ''}`;
    if (data.navaids && data.navaids.length > 0) {
        typeStr += ` | Navaids: ${data.navaids.join(', ')}`;
    }
    ui.infoType.textContent = typeStr;

    const explicitCoords = (data.coordinates || []).filter((c) => !c.isGenerated);
    ui.infoCoords.textContent =
        explicitCoords.length > 0
            ? `Coordinates: ${explicitCoords.map((c) => `${c.lat.toFixed(4)}, ${c.lon.toFixed(4)}`).join(' | ')}`
            : 'Coordinates: NOT DEFINED (Route/Navaid)';

    ui.infoAlt.textContent = `Altitude: ${(data.altitudes || []).join(' / ') || 'N/A'}`;
    ui.infoDate.textContent = `Dates: ${(data.dates || []).join(' TO ') || 'N/A'}${data.description || ''}`;

    if (ui.infoRawNotam) {
        ui.infoRawNotam.textContent = data.fullRaw || data.raw || 'N/A';
    }
}

/**
 * Updates altitude input labels dynamically when switching between FT and FL.
 */
export function updateAltitudeFilterLabels(datum) {
    if (!ui.labelAltMin || !ui.labelAltMax) return;
    if (datum === 'FL') {
        ui.labelAltMin.textContent = 'Min (FL)';
        ui.labelAltMax.textContent = 'Max (FL)';
        if (ui.filterAltMin) ui.filterAltMin.placeholder = 'e.g. 180';
        if (ui.filterAltMax) ui.filterAltMax.placeholder = 'e.g. 240';
    } else {
        ui.labelAltMin.textContent = `Min Alt (${datum === 'ALL' ? 'FT' : datum + ' FT'})`;
        ui.labelAltMax.textContent = `Max Alt (${datum === 'ALL' ? 'FT' : datum + ' FT'})`;
        if (ui.filterAltMin) ui.filterAltMin.placeholder = '0';
        if (ui.filterAltMax) ui.filterAltMax.placeholder = 'Any';
    }
}

/**
 * Updates the filter match counter badge.
 */
export function updateFilterMatchCount(shown, total) {
    if (!ui.filterMatchCount) return;
    if (total === 0) {
        ui.filterMatchCount.style.display = 'none';
        return;
    }
    ui.filterMatchCount.style.display = 'block';
    ui.filterMatchCount.textContent = `Showing ${shown} of ${total} NOTAM${total === 1 ? '' : 's'}`;
}

/**
 * Shows/Hides collapsible sections.
 */
export function toggleSection(id) {
    const content = document.getElementById(id);
    if (!content) return;
    const header = content.previousElementSibling;
    content.classList.toggle('collapsed');
    if (header) header.classList.toggle('collapsed');
}
