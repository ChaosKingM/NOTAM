# ADR 001 — Migrate Frontend to React + Vite + Tailwind + Full TypeScript

- **Status:** Accepted (Updated to Full TypeScript)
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
Perform a **full frontend migration to React + Vite + Tailwind CSS v4 + strict TypeScript (`strict: true`)**, paired with **Lucide Icons** (consistent outlined SVGs), **Radix UI** primitives (accessible dropdowns & tooltips), and **Vitest** for TypeScript unit tests.

### Key Implementation Constraints & Decisions Made
1. **End-to-End Frontend Type Safety:** Migrate all frontend modules (`notam-parser.ts`, `geo-utils.ts`, `sanitize.ts`, `kml-client.ts`, `map-layers.ts`, `map-markers.ts`, `kml-layers.ts`) to strict TypeScript with explicit domain interfaces (`types/notam.ts`, `types/kml.ts`). Keep the Express backend (`src/backend/`) CommonJS service & its `node --test` integration tests intact.
2. **Modular Frontend Architecture (`src/frontend/src/`):** Split responsibilities strictly across `components/` (presentational UI), `hooks/` (`useSkyjosMap`, `useKmlLayers`), `services/` (`notam-filter`, `export-service`), `map/` (`map-layers`, `map-markers`, `kml-layers`, `notam-renderer`, `notam-popup`), `parser/`, `utils/`, `config/`, and `types/` — keeping `App.tsx` as a thin orchestrator.
3. **MapLibre GL v6 Explicit Web Worker Registration:** MapLibre GL v6 spawns `maplibre-gl-worker.mjs` dynamically, which Vite/Rolldown cannot auto-detect. Register `maplibre-gl/dist/maplibre-gl-worker.mjs?url` explicitly via `setWorkerUrl(...)` in `src/frontend/src/main.tsx` before mounting React so vector tiles decode reliably in both Vite dev (`:5173`) and GitHub Pages builds.
4. **Local Lazy Chunks for KML Fallback:** Replace external `esm.sh` CDN imports in `kml-client.ts` with Vite dynamic imports of bundled `@tmcw/togeojson` and `jszip` chunks so the static GitHub Pages fallback works without third-party CDN dependencies.
5. **ESM Config Files (`.mts`) + Static GitHub Pages Compatibility:** Use `vite.config.mts` and `vitest.config.mts` so Vite 8 loads ESM configs cleanly while root `package.json` stays `"type": "commonjs"` for Express. `vite build` outputs `dist/` for `.github/workflows/static.yml`, while `src/backend/server.js` serves `dist/` in production and pairs with Vite's dev proxy for `/api/kml/parse`.

## Alternatives Considered
- **Stay on Vanilla JS:** Lowest build complexity, but high maintenance cost for accessible dropdowns, tooltips, mobile Bottom Sheets, and synchronized state.
- **Incremental TypeScript (`allowJs: true`):** Faster first step, but leaves untyped boundaries between the NOTAM parser, geospatial utilities, MapLibre layers, and React UI. Full migration upfront keeps the entire frontend uniformly typed while the codebase is still compact.
- **Vue 3 / Svelte 5:** Strong lightweight alternatives, but React + Tailwind + Radix provides the broadest component ecosystem and fastest UI iteration for aviation HUD interfaces.

## Consequences
- **Positive:** Uniform end-to-end type safety across parser, geospatial utilities, map layers, and React UI; consistent design tokens via Tailwind v4; accessible keyboard/focus behavior out of the box; all unit & backend integration tests verified via `npm test`.
- **Trade-off:** Introduces a lightweight frontend build step (`vite build`) and TypeScript check (`tsc --noEmit`) in local dev and CI/GitHub Pages workflows.
