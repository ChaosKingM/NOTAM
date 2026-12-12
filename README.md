# SKYJOS — NOTAM Analyzer & Visualizer

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
[![CI](https://github.com/ChaosKingM/NOTAM/actions/workflows/ci.yml/badge.svg)](https://github.com/ChaosKingM/NOTAM/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/ChaosKingM/NOTAM/actions/workflows/static.yml/badge.svg)](https://github.com/ChaosKingM/NOTAM/actions/workflows/static.yml)

**SKYJOS** is a lightweight, client-side aeronautical web tool that parses raw **NOTAM** (Notice to Air Missions) text into structured geospatial data and renders it on an interactive map. It helps pilots, dispatchers, and aviation enthusiasts quickly inspect restricted areas, radii, routes, altitudes, and effective dates without manually plotting DMS coordinates.

[**Launch Live Demo (GitHub Pages)**](https://chaoskingm.github.io/NOTAM/)

---

## Screenshots



<!--
![SKYJOS Map View](docs/assets/map-overview.png)
-->

---

## Features

- **NOTAM Text Parser**: Splits multi-NOTAM batches, groups multi-part NOTAMs by ID, and extracts DMS coordinates, altitudes (`FT`, `AGL`, `MSL`, `SFC`, `UNL`), effective date ranges (`YYMMDDHHMM`), and NAVAIDs (`VORTAC`, `VOR`, `INT`, `FIX`, `DME`, `NDB`).
- **Geometry Visualization**: Automatically plots **Radius** circles (in NM), **Areas** (including clockwise and counter-clockwise arcs and `POINT OF ORIGIN` closures), **Routes**, and **Points**.
- **Interactive Inspection**: Hover markers to view decimal GPS coordinates, click shapes to inspect metadata, and cycle through stacked/overlapping NOTAMs.
- **Real-Time Filtering**: Filter rendered NOTAMs by minimum altitude (`FT`) and date range (`YYMMDD`).
- **Map Utilities**: Toggle between basic street (OSM) and satellite hybrid views, jump to manual coordinates via **Quick Mark**, and export selected NOTAMs to **JSON** (clipboard) or **CSV**.

---

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES Modules)
- **Mapping**: [MapLibre GL JS](https://maplibre.org/) (`v5.13.0` via CDN) + [MapTiler](https://www.maptiler.com/) map styles
- **Local Dev Server**: Node.js, [Express](https://expressjs.com/) (`^5.1.0`), [Nodemon](https://nodemon.io/) (`^3.1.11`)
- **Hosting**: GitHub Pages (automated via `.github/workflows/static.yml`)

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended, e.g. Node.js 20+) and `npm`

### Local Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/ChaosKingM/NOTAM.git
   cd NOTAM
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file from the example template and set your MapTiler API key:

   ```bash
   cp .env.example .env
   ```

4. Start the local development server:

   ```bash
   npm run dev
   ```

5. Open your browser at `http://localhost:3000`.

### Environment Variables

See [`.env.example`](.env.example) for the full template.

| Variable           | Required | Description                                                                                                                   |
| ------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `MAPTILER_API_KEY` | Yes      | MapTiler API key for loading Basic (OSM) and Hybrid (Satellite) map styles. Restrict its Allowed HTTP referers in MapTiler. |

- **Local development:** `src/backend/server.js` loads `.env` and serves `/js/config.js` dynamically to the frontend.
- **GitHub Pages deployment:** Set `MAPTILER_API_KEY` as a repository secret in **Settings → Secrets and variables → Actions**; `.github/workflows/static.yml` generates `src/frontend/js/config.js` during deployment.

---

## Quick Usage Example

1. Open the app (live demo or `http://localhost:3000`).
2. Paste a raw NOTAM into the **NOTAM Analyzer** textarea, for example:

   ```text
   !PNM 07/580 ZMP OBST WIND TURBINE FARM WI AN AREA DEFINED AS 5NM RADIUS OF 442334N0984821W (10.9NM SE MKA) 2381FT (590FT AGL) NOT LGTD 2507211810-2607212359
   ```

3. Click **Analyze & Plot Area**. The map automatically zooms to the parsed 5 NM radius polygon.
4. Click the plotted area or center marker to inspect coordinates, altitude, and dates, or export the parsed data as **JSON** or **CSV**.

---

## Project Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/        # Bug report & feature request forms
│   ├── workflows/             # CI validation & GitHub Pages deployment
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── dependabot.yml
├── src/
│   ├── backend/
│   │   └── server.js          # Minimal Express server serving src/frontend
│   └── frontend/
│       ├── index.html         # Application shell
│       ├── css/
│       │   └── style.css      # UI theme & layout
│       └── js/
│           ├── map/           # MapLibre setup, GeoJSON layers & markers
│           ├── parser/        # NOTAM text parsing engine
│           ├── ui/            # DOM references & sidebar controller
│           └── utils/         # DMS conversion, circles, arcs & bounds
├── .env.example               # Environment variables template
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
└── package.json
```

---

## Contributing & Community

Contributions are welcome! Please read the project guidelines before opening an issue or pull request:

- [Contributing Guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)

---

## Disclaimer

This tool is intended for **informational and visualization purposes only**. Always consult official aeronautical sources (such as FAA, ICAO, or national AIS briefings) for flight planning and operational decisions.

---

## License

This project is licensed under the **GNU General Public License v3.0 (GPL-3.0-only)** — see the [LICENSE](LICENSE) file for details.
