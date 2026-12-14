# SKYJOS — Visual Direction & Brand System

> **Figma Source of Truth:** [SKYJOS — Moodboard & Visual Direction (Page 1)](https://www.figma.com/design/H97ongtGHcBpdgq5gWamAa/NOTAM?node-id=5-2)

---

## 1. Brand Concept & Personality

**SKYJOS — NOTAM Analyzer & Visualizer** draws its visual language from modern **glass cockpit avionics** (Garmin G1000 / ForeFlight / EFIS): high-contrast dark cartography, translucent floating HUD panels, and tabular aeronautical telemetry designed for rapid situational awareness without visual fatigue.

### Four Visual Pillars
1. **Glass Cockpit:** Translucent floating HUD surfaces (`backdrop-filter: blur(14px)`) that preserve 100% of the interactive map viewport.
2. **Tactical Precision:** DMS coordinates, altitudes (`AGL` / `MSL` / `FL`), and UTC effective windows formatted in crisp tabular monospace.
3. **Semantic Hierarchy:** Bright accent colors strictly communicate operational state — never decorative noise.
4. **Modular Layering:** Clean stacking of overlapping NOTAM geometries and external KML/KMZ layers with independent controls.

### Official Brand Mark (Selected — Issue #16)
- **Selected Concept:** **Concept A — `Radar Wing`** (circular radar sweep arc intersected by an ascending delta wing in `#00BEF0` with a `#00FF88` signal apex dot).
- **Assets:**
  - Transparent brand mark: `src/frontend/public/assets/logo-radar-wing.svg`
  - Browser-tab optimized favicon: `src/frontend/public/assets/favicon.svg`
- **Figma Reference:** [Section 7 — Brand Exploration](https://www.figma.com/design/H97ongtGHcBpdgq5gWamAa/NOTAM?node-id=9-189)

---

## 2. Color System (`SKYJOS Tokens`)

### Core Palette (Figma Variable Collection: `SKYJOS Tokens`)

| Token | Name | HEX | Operational Role |
|---|---|---|---|
| `surface/cockpit-void` | Cockpit Void | `#0B0E14` | Primary dark canvas & anti-fatigue backdrop |
| `surface/glass-panel` | Glass Slate | `#141821` | Translucent floating HUD panels (`74%–88%` opacity + blur) |
| `surface/card-elevated` | Card Elevated | `#181E29` | Nested interactive items (KML rows, chips) |
| `surface/raw-terminal` | Raw Terminal | `#070A0F` | Raw NOTAM monospace preview container |
| `border/glass-hairline` | Glass Hairline | `rgba(255,255,255,0.12)` | Subtle panel & control boundaries |
| `brand/radar-cyan` | Radar Cyan | `#00BEF0` | Primary CTA, brand accent, default NOTAM geometry |
| `status/signal-green` | Signal Green | `#00FF88` | Active/success states & NAVAID routes (not primary buttons) |
| `status/active-amber` | Active Amber | `#FF9800` | Selected NOTAM polygon/route highlight & Inspector focus |
| `status/caution-gold` | Caution Gold | `#FFD54F` | Non-blocking warnings & obstruction symbology |
| `status/alert-coral` | Alert Coral | `#FF8A80` | Compact danger/reset actions & error states |
| `text/primary` | Primary Ink | `#E0E6ED` | High-contrast body & telemetry text |
| `text/muted` | Muted Ink | `#9BA6B5` | Secondary metadata, labels & inactive rail icons |
| `text/on-accent` | On Accent | `#05080D` | High-contrast ink on solid `Radar Cyan` buttons |

### Screen Proportion Rule (`65 / 20 / 10 / 5`)
- **65%** — Dark base surfaces & map canvas (`Cockpit Void`)
- **20%** — Translucent glass HUD panels, hairlines & typography (`Glass Slate` / inks)
- **10%** — Primary brand & active airspace geometry (`Radar Cyan`)
- **5%** — Critical operational signals only (`Signal Green`, `Active Amber`, `Alert Coral`)

### Secondary Palette — Stacked KML / KMZ Layers
Rotating high-contrast palette for stacked read-only KML/KMZ files:
- Purple `#A855F7` · Emerald `#22C55E` · Rose `#F43F5E` · Amber `#EAB308` · Pink `#EC4899` · Teal `#14B8A6` · Orange `#F97316` · Indigo `#6366F1`

---

## 3. Typography & Telemetry Rhythm

| Role | Typeface | Weight & Styling | Usage |
|---|---|---|---|
| **Brand / Display** | `Inter` | Bold, Uppercase, `+1.5px–2px` tracking | `SKYJOS` wordmark & headers |
| **UI Labels & Controls** | `Inter` | Regular / Medium / Semi Bold (`11px–14px`) | Drawer headings, buttons, pills, descriptions |
| **Aeronautical Telemetry** | `JetBrains Mono` | Regular / Medium / Bold (`10px–12px`) | Raw NOTAMs, DMS/decimal coordinates, altitudes, UTC dates, counters |

---

## 4. Cartographic Contrast & Symbology

### Day (OSM Light) vs. Night (Satellite Hybrid)
- **Night (Satellite):** Dark glass panels at `78%–84%` opacity with `blur(14px)`; luminous `#00BEF0` radii and `#FF9800` selected zones minimize night-briefing eye strain.
- **Day (OSM Light):** HUD remains dark glass at `88%` opacity with a soft drop shadow to anchor readability; map geometry strokes are reinforced (`#007EA3` cyan / `#D96800` amber) so airspace stays legible against light vector tiles.

### Aeronautical Symbols & Geometry States
- **Icons (vector SVGs, zero emojis):** `VOR / VORTAC` (hexagon + center dot), `FIX / INT` (triangle), `OBST / TOWER` (obstruction peak + beacon), `ARC CW / CCW` (directional arc), `QUICK MARK` (exclusive crosshair target), `KML / KMZ` (stacked layers).
- **Map States:** `Default` (`#00BEF0` 30% fill, 3.5px stroke) → `Hover / Inspect` (decimal GPS tooltip) → `Selected` (`#FF9800` 45% fill, 5.5px stroke) → `Stacked (1 / N)` (overlap pager).

---

## 5. Visual Guardrails (Do / Don't)

### Do
- Keep instrumental clarity inspired by Garmin G1000 / ForeFlight.
- Align DMS coordinates, altitudes (`AGL / MSL / FL`), and UTC dates in tabular monospace.
- Keep the map at 100% of the viewport with collapsible glass HUD panels.
- Reserve bright accents strictly for active geometries, primary CTA, and operational alerts.

### Don't
- Avoid heavy gamer/cyberpunk neon glow or saturated full-width `#00FF88` buttons.
- Avoid opaque full-height side walls or top bars that shrink usable airspace.
- Avoid decorative use of amber or coral on neutral elements.
- Avoid low-contrast micro-text floating directly over dense satellite terrain.
