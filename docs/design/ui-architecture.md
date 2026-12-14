# SKYJOS — UI Architecture & Component Specification (Option B)

> **Figma Source of Truth:**
> - [Wireframe Opción B — Desktop, Drawers, Mobile & Zen](https://www.figma.com/design/H97ongtGHcBpdgq5gWamAa/NOTAM?node-id=17-82)
> - [UI Kit v2 — Reusable Components](https://www.figma.com/design/H97ongtGHcBpdgq5gWamAa/NOTAM?node-id=15-82)

---

## 1. Core Layout Architecture (Desktop `>= 768px`)

SKYJOS adopts **Option B — Command Rail Pro GIS**: a zero-scroll floating HUD over a 100% full-bleed **MapLibre GL JS** canvas, cleanly separating **input tools (left)** from **NOTAM inspection (right)**.

### Primary Regions
1. **100% Map Viewport (`MapViewport`)**
   - Mounted once and isolated from React HUD re-renders.
   - Closing any panel **never removes** plotted NOTAMs, KML layers, or active filters.
2. **Left Command Rail (`58px` wide)**
   - Floating dark glass rail (`backdrop-filter: blur(14px)`) with Lucide vector icons and Radix tooltips:
     - **Brand mark:** `Radar Wing` / `SJ`
     - **Tools:** `NOTAM` (Analyzer), `KML` (Layers + count badge), `Filtros` (Airspace filters), `Mark` (Quick Mark — **designated flexible/temporary slot** for future higher-priority modules like weather or flight routes)
     - **Footer utilities:** `SAT / OSM` map style toggle + **Zen Clean-Map Mode (`H`)** collapse button
3. **Contextual Drawer (`310px–326px` wide, left next to rail)**
   - Renders **only the currently active tool** — eliminating vertical accordion scrolling completely.
   - Collapses via clicking the active rail icon again, clicking `✕`, or pressing `Esc`.
4. **Top-Center Floating Status Pill**
   - Displays live plotted NOTAM count (`● 12 NOTAMs`) and removable active filter chips (`≥ 500FT AGL ✕`) even when all drawers are closed.
5. **Floating Right NOTAM Inspector (`~320px` wide)**
   - **Hidden by default**; slides in only when selecting a NOTAM shape or marker.
   - Closes via `✕`, clicking empty map canvas, or pressing `Esc` (without clearing plotted geometries).
   - **Medium-screen auto-exclusivity (`< 1280px`):** Opening the Right Inspector automatically collapses the Left Contextual Drawer so the center map never feels squeezed.

---

## 2. Zen Clean-Map Mode (`H`)

- Triggered by the bottom rail collapse icon or keyboard shortcut **`H`**.
- Collapses the entire HUD (Command Rail, active drawer, status pill, inspector) into a single floating pill in the top-left corner: **`SJ › Mostrar HUD (H)`**.
- Leaves **~99% of the airspace unobstructed** for presentations, briefings, or screenshots while keeping all plotted geometries and KML layers visible.

---

## 3. Mobile Responsive Adaptation (`< 768px`)

| Desktop Element | Mobile Adaptation (`< 768px`) |
|---|---|
| Left Command Rail (`58px`) | **Bottom Command Bar** in the thumb zone (`>= 48px` tap targets: `NOTAM`, `KML`, `Filtros`, `Mark`) |
| Top Status Pill + `SAT/OSM` | Compact floating **Top Strip** (`SJ`, active count, filter chip) + top-right `SAT` pill |
| Left Contextual Drawer | Frosted **Bottom Sheet** anchored **`8px` above** the Bottom Command Bar (map remains visible above) |
| Right NOTAM Inspector | Frosted **Inspector Bottom Sheet** anchored **`8px` above** the Bottom Command Bar with touch pager `◀ 1 / N ▶` |
| Export CSV Dropdown | Opens **upward (`6px` above** the Split-Button) so options never clip off the bottom edge |

---

## 4. UI Kit v2 — Refined Component Rules

### Button Hierarchy
- **Primary (`Radar Cyan #00BEF0`, dark text `#05080D`):** Single main action per context (`ANALYZE & PLOT`, `Exportar CSV`). Replaces the legacy neon `#00FF88` full-width buttons.
- **Soft Accent (Cyan tint 15% + hairline border):** Secondary aviation actions (`+ Add KML / KMZ`, `Fly to Coordinate`).
- **Ghost Utility (White 6% + hairline border):** Neutral controls (`Texto crudo ▾`, secondary actions).
- **Compact Danger (Coral tint 10% + subtle border):** Discreet `✕ Reset` paired inline next to Primary CTA so it never visually competes.

### KML / KMZ Layer Row v2 (Zero Emojis)
Each stacked layer row exposes three crisp vector icon actions:
1. **Visibility Toggle (Eye):**
   - **Visible:** Crisp **outlined eye** SVG (`#E0E6ED`).
   - **Hidden:** **Filled eye with diagonal slash** SVG (`#9BA6B5`) + dimmed row & color swatch (`layout.visibility = 'none'` on MapLibre sublayers).
2. **Fit-to-Bounds (`[ ⬚ ]`):** Four corner brackets framing an inner box (`#00BEF0`) — triggers `fitBounds` to that single layer's `bbox`. Visually distinct from Quick Mark's crosshair (`⌖`).
3. **Remove (`✕`):** Coral close vector icon cleanly removing the isolated source and sublayers.

### NOTAM Inspector v2 & Split-Button Export
- **Header:** NOTAM ID pill + stacked overlap pager (`◀ 1 / N ▶`) + close icon.
- **Telemetry Grid:** Structured tabular cells (`COORDENADAS`, `ALTITUD`, `VIGENCIA UTC`) in `JetBrains Mono`.
- **Footer Bar:**
  - Left: Collapsible **`Texto crudo ▾`** toggle to inspect raw NOTAM text on demand.
  - Right: Accessible Radix **Split-Button** defaulting to 1-click **`Descargar CSV`**, with chevron `▾` opening a frosted dropdown menu anchored **`6px`** from the button (flush right):
    - `Descargar CSV` *(Default)*
    - `Copiar texto NOTAM` (`⌘C` / `Ctrl+C`)
    - `Copiar como JSON`
    - `Exportar GeoJSON` *(future/GIS bonus)*
