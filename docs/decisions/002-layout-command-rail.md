# ADR 002 — Adopt Option B (Left Command Rail + Right Inspector) Layout

- **Status:** Accepted
- **Date:** 2026-12-13
- **Related Issues:** [#19](https://github.com/ChaosKingM/NOTAM/issues/19), [#22](https://github.com/ChaosKingM/NOTAM/issues/22), [#23](https://github.com/ChaosKingM/NOTAM/issues/23)

## Context
The production sidebar stacks five sections vertically (`NOTAM Analyzer`, `KML/KMZ Layers`, `Filters`, `Quick Mark`, and `Switch Satellite/OSM`) inside a single `360px` column with a protruding `70px` collapse tab. Expanding filters or adding multiple KML layers triggers constant vertical scrolling, obscures a large slice of the map, and mixes unrelated controls (text ingestion, map styling, coordinate jump).

Three zero-scroll wireframe alternatives were designed and reviewed in Figma:
- **Option A — Cockpit Tabs:** Compact right floating panel with segmented tabs (`NOTAMs | KML | Filtros`), floating Quick Mark search bar, and bottom-right map dock.
- **Option B — Left Command Rail (Pro GIS / ForeFlight style):** Slim `58px` vertical icon rail on the left opening one contextual drawer at a time, top-center live status & filter chips, and a dedicated Right Inspector appearing only on NOTAM selection.
- **Option C — Map-First Top Bar:** No sidebar; unified top command bar with popovers and a bottom horizontal NOTAM carousel.

## Decision
Select **Option B — Left Command Rail + Right Inspector** and discard Options A and C.

### Supporting UX Decisions
1. **Zero-scroll contextual drawers:** Only one left tool drawer opens at a time; closing it (`toggle` / `✕` / `Esc`) preserves all plotted geometries and KML layers.
2. **Separation of concerns:** Input/configuration stays on the left; NOTAM inspection & export stays on the right (auto-collapsing the left drawer on `< 1280px` viewports).
3. **Flexible `Mark` slot:** `Quick Mark` occupies the fourth rail slot temporarily and can be relocated if a higher-priority aviation module (e.g., METAR/TAF weather or flight routes) is added later.
4. **Zen Clean-Map Mode (`H`):** One click or hotkey `H` collapses the entire HUD into a top-left `SJ › Mostrar HUD (H)` pill for ~99% unobstructed airspace.
5. **Mobile scalability (`< 768px`):** The `58px` left rail cleanly maps 1:1 to a thumb-zone **Bottom Command Bar**, with drawers and inspector opening as **Bottom Sheets** anchored `8px` above the bar.

## Consequences
- **Positive:** Eliminates vertical sidebar scrolling, frees ~95% of the map when collapsed (~99% in Zen Mode), scales naturally as new aviation modules are added, and translates cleanly to mobile touch ergonomics.
- **Trade-off:** Requires clean icon tooltips on desktop so new users immediately recognize each tool in the `58px` rail.
