# ADR 001 — Migrate Frontend to React + Vite + Tailwind + Incremental TypeScript

- **Status:** Accepted
- **Date:** 2026-12-13
- **Related Issue:** [#17](https://github.com/ChaosKingM/NOTAM/issues/17)

## Context
SKYJOS originally shipped as a lightweight Vanilla JS (ES Modules) + single `style.css` frontend. While ideal for the initial MVP, moving to the **Option B — Command Rail Pro GIS** architecture introduces rich, interconnected UI state:
- Active tool drawer switching & `Esc`/Zen (`H`) HUD visibility
- Per-layer KML/KMZ visibility & individual `Fit-to-Bounds` controls
- Live removable filter chips synchronized with altitude/date inputs
- Stacked NOTAM inspection with accessible Split-Button export dropdowns & tooltips
- Responsive Desktop (`>= 768px`) ↔ Mobile (`< 768px`) Bottom Sheet transitions

Managing these interactions imperatively via `document.getElementById` and `innerHTML` in `ui-controller.js` increases bug surface and slows down visual iteration.

## Decision
Adopt **React + Vite + Tailwind CSS + TypeScript (incremental with `allowJs: true`)**, paired with **Lucide Icons** (consistent outlined SVGs) and **Radix UI** primitives (accessible dropdowns & tooltips).

### Key Implementation Constraints
1. **Incremental TypeScript (`allowJs: true`):** Keep battle-tested pure JS modules (`notam-parser.js`, `geo-utils.js`, `sanitize.js`) and their existing `node --test` unit test suite intact from Day 1. Write new React HUD components and shared domain interfaces (`NotamItem`, `KmlLayerEntry`, `AirspaceFilter`, `ExportFormat`) in TypeScript (`.ts`/`.tsx`).
2. **Isolated MapLibre GL Canvas:** Mount MapLibre GL inside a dedicated `MapViewport` component so WebGL rendering never re-mounts during React HUD state updates.
3. **Static GitHub Pages Compatibility:** `vite build` produces static assets deployed via `.github/workflows/static.yml`, while `src/backend/server.js` continues providing local development and the `/api/kml/parse` endpoint.

## Alternatives Considered
- **Stay on Vanilla JS:** Lowest build complexity, but high maintenance cost for accessible dropdowns, tooltips, mobile Bottom Sheets, and synchronized state.
- **Full TypeScript rewrite upfront:** Higher upfront risk and unnecessary churn on already-tested parser and geospatial utilities.
- **Vue 3 / Svelte 5:** Strong lightweight alternatives, but React + Tailwind + Radix provides the broadest component ecosystem and fastest UI iteration for aviation HUD interfaces.

## Consequences
- **Positive:** Cleaner component boundaries, compile-time safety for HUD props/state, consistent design tokens via Tailwind, accessible keyboard/focus behavior out of the box, zero disruption to existing parser tests.
- **Trade-off:** Introduces a lightweight frontend build step (`vite build`) in local dev and CI/GitHub Pages workflows.
