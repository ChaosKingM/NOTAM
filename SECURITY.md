# Security Policy

## Supported Versions

Only the latest version on the `main` branch (and the live GitHub Pages deployment built from it) is actively supported with security updates.

| Version / Branch | Supported          |
| ---------------- | ------------------ |
| `main` (latest)  | :white_check_mark: |
| Older commits    | :x:                |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, pull requests, or discussions.**

Instead, please use one of the following private channels:

1. **Preferred — GitHub Private Vulnerability Reporting:**
   Submit a private report directly through GitHub Security Advisories:
   [https://github.com/ChaosKingM/NOTAM/security/advisories/new](https://github.com/ChaosKingM/NOTAM/security/advisories/new)
2. **Fallback — Private Email:**
   If you are unable to use GitHub Advisories, send a report to **skyjos.notam.staging412@simplelogin.com**.

### What to Include

To help triage and resolve the issue quickly, please include:

- A clear description of the vulnerability and its potential impact.
- Step-by-step instructions or a minimal proof of concept (for example, a crafted NOTAM input or request payload) to reproduce the issue.
- Affected files, browser/Node.js versions, or deployment context (GitHub Pages vs. local Express server).
- Any suggested remediation, if known.

---

## Response Timeline

- **Acknowledgment:** Within **72 hours** of receiving your report.
- **Triage & Assessment:** Within **7 days**, we will confirm whether the vulnerability is accepted and share an estimated plan for remediation.
- **Coordinated Disclosure:** We ask that you allow reasonable time to fix and release a patch before any public disclosure. Credit will be given to reporters who wish to be acknowledged.

---

## Scope Notes

- **In scope:** Client-side vulnerabilities in the web application (`src/frontend/`, e.g. DOM XSS via crafted NOTAM text, ReDoS in parser regular expressions), local Express server issues (`src/backend/server.js`), and GitHub Actions workflow security issues (`.github/workflows/`).
- **Out of scope:** Third-party infrastructure availability (GitHub Pages, `unpkg.com`, MapTiler tile servers) and operational aviation accuracy (this project is a visualization aid, not an official aeronautical source).
