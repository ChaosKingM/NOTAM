# Contributing to SKYJOS (NOTAM Analyzer & Visualizer)

Thank you for your interest in contributing to **SKYJOS**! Every bug report, parser improvement, documentation update, and pull request helps make this tool more reliable for the aviation and developer community.

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

---

## Ways to Contribute

- **Report bugs** using the [Bug Report template](https://github.com/ChaosKingM/NOTAM/issues/new?template=bug_report.yml) (including sample NOTAM strings when possible).
- **Suggest enhancements** using the [Feature Request template](https://github.com/ChaosKingM/NOTAM/issues/new?template=feature_request.yml).
- **Ask questions or share ideas** in [GitHub Discussions](https://github.com/ChaosKingM/NOTAM/discussions).
- **Submit Pull Requests** for bug fixes, parser edge cases, UI improvements, or documentation.

---

## Local Development Setup

### Prerequisites

- [Node.js](https://nodejs.org/) (LTS recommended, e.g. Node.js 20+) and `npm`
- Git

### Setup Steps

1. Fork the repository on GitHub and clone your fork:

   ```bash
   git clone https://github.com/<your-username>/NOTAM.git
   cd NOTAM
   ```

2. Add the upstream repository to keep your fork up to date:

   ```bash
   git remote add upstream https://github.com/ChaosKingM/NOTAM.git
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a local `.env` file from the example template and add your MapTiler API key:

   ```bash
   cp .env.example .env
   ```

5. Start the local Express development server (with `nodemon` auto-reload):

   ```bash
   npm run dev
   ```

6. Open `http://localhost:3000` in your browser.

---

## Running Checks

This repository does not currently define a linter, formatter, or automated test suite in `package.json`. Before opening a Pull Request, please run the same syntax checks executed by our CI workflow:

- **Backend (CommonJS):**

  ```bash
  node --check src/backend/server.js
  ```

- **Frontend (ES Modules — macOS / Linux / Git Bash):**

  ```bash
  for f in $(find src/frontend/js -name "*.js"); do
    node --input-type=module --check < "$f"
  done
  ```

- **Frontend (ES Modules — Windows PowerShell):**

  ```powershell
  Get-ChildItem -Path src/frontend/js -Filter "*.js" -Recurse | ForEach-Object {
    Get-Content -Raw $_.FullName | node --input-type=module --check
  }
  ```

In addition, please test your changes manually in the browser (`http://localhost:3000`) with representative NOTAM inputs (e.g., `RADIUS`, `AREA`, `ROUTE`, and `POINT` geometries).

---

## Branching Workflow (GitHub Flow)

This repository follows **GitHub Flow**:

- `main` is the single permanent, protected branch and is always kept in a deployable state (merges to `main` automatically deploy `src/frontend` to GitHub Pages).
- Create a short-lived, descriptive branch from the latest `main` for every change:

  ```bash
  git checkout main
  git pull upstream main
  git checkout -b feat/short-description
  ```

- Suggested branch prefixes:
  - `feat/<name>` — New features or parser capabilities
  - `fix/<name>` — Bug fixes
  - `docs/<name>` — Documentation updates
  - `refactor/<name>` — Code restructuring without behavior changes
  - `chore/<name>` — Maintenance, CI, or dependency updates

---

## Commit Convention

We follow **[Conventional Commits](https://www.conventionalcommits.org/)** to keep git history readable and structured:

```text
<type>(<optional scope>): <short imperative summary>
```

Common types:

- `feat`: A new feature (e.g., `feat(parser): support clockwise arc segments`)
- `fix`: A bug fix (e.g., `fix(map): clear selection markers on reset`)
- `docs`: Documentation only changes (e.g., `docs: update local setup instructions`)
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `style`: Formatting or CSS styling changes that do not affect logic
- `ci`: Changes to GitHub Actions workflows or CI configuration
- `chore`: Maintenance tasks and dependency updates

---

## Pull Request Process

1. Ensure your branch is up to date with `main`.
2. Keep pull requests focused on a single logical change.
3. Run the syntax checks above and verify the application in the browser.
4. Fill out the Pull Request template completely, linking any related issue (e.g., `Closes #12`).
5. Ensure all CI checks pass before requesting a review.

---

## License

By contributing to this repository, you agree that your contributions will be licensed under the **GNU General Public License v3.0 (`GPL-3.0-only`)** — see [LICENSE](LICENSE).
