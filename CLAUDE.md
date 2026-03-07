# CLAUDE.md — Painel Comercial

## Project Overview

**Painel Comercial** is a single-page commercial dashboard for tracking weekly sales metrics (leads, scheduling, attendance, revenue) for aesthetic/medical clinics. All data is persisted in Google Sheets via a Google Apps Script web app.

The UI is written in **React 18 with JSX compiled in-browser by Babel Standalone** — there is no build step, no npm, and no bundler.

**Live URL:** Deployed to GitHub Pages on every push to `main`.

---

## Repository Structure

```
painel-comercial/
├── index.html          # Entire frontend application (~55 KB, single file)
├── apps-script.js      # Google Apps Script backend (deployed to Google Sheets)
├── README.md           # Minimal readme
└── .github/
    └── workflows/
        └── deploy.yml  # GitHub Actions: deploy root dir to GitHub Pages on push to main
```

There is **no `package.json`, no `node_modules`, no build output directory**.

---

## Architecture

### Frontend (`index.html`)

- **Framework:** React 18 (UMD build via CDN)
- **Charts:** Recharts 2.8.0 (UMD via CDN)
- **Styling:** Tailwind CSS (CDN) + inline styles (inline styles are dominant)
- **JSX:** Compiled at runtime by Babel Standalone 7.23.2 — `<script type="text/babel">`
- **No TypeScript, no ESLint, no Prettier configs**

All React components live inline in `index.html` inside a single `<script type="text/babel">` block.

#### Key Components

| Component | Description |
|-----------|-------------|
| `SetupScreen` | Onboarding wizard: guides user to create Google Sheet + deploy Apps Script, then enter the web app URL |
| `App` | Root component — owns all state, fetches data, renders tabs |
| `ProgressBar` | Metric progress bar with min/ideal/super-meta markers |
| `CustomTip` | Custom Recharts tooltip (dark theme) |

#### App State (inside `App`)

| State | Purpose |
|-------|---------|
| `scriptUrl` | Apps Script web app URL (persisted in `localStorage` as `gs_url`) |
| `dados` | Array of weekly records fetched from Google Sheets |
| `loading` / `syncing` | Full-page loading vs. background sync indicator |
| `tab` | Active tab: `overview`, `financeiro`, `metas`, `equipe`, `historico`, `lancar` |
| `view` | Chart granularity: `semanas`, `meses`, `anos` |
| `anoSel` / `mesSel` | Active filter values |
| `form` / `editId` | Form state for create/edit of a weekly record |
| `membro` | Temporary state for adding a team member to the form |
| `notifs` / `showNotifs` | Alert list and panel visibility |
| `toast` | Ephemeral toast message (auto-clears after 2800 ms) |
| `showConfig` | Controls the "change spreadsheet URL" modal |

#### Navigation Tabs

```
📊 Visão Geral | 💰 Financeiro | 🎯 Metas | 👥 Equipe | 📋 Histórico | ➕ Lançar
```

### Backend (`apps-script.js`)

Deployed as a **Google Apps Script Web App** (public access, no auth). Receives HTTP GET requests with an `action` query parameter.

| Action | Description |
|--------|-------------|
| `getData` | Returns all rows from the `Dados` sheet as JSON |
| `save` | Upserts a row by `id` (updates if exists, appends if new) |
| `delete` | Deletes a row by `id` |

The sheet is auto-created with headers if it doesn't exist. The `equipe` column is stored as a JSON string and parsed on read.

---

## Data Model

Each weekly record contains:

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | `Date.now()` timestamp used as unique key |
| `ano` | number | Year |
| `mes` | string | Month name in Portuguese (e.g., `"Janeiro"`) |
| `semana` | number | Week number within the month (1–5) |
| `leads` | number | Number of leads generated |
| `agend` | number | Number of appointments scheduled |
| `atend` | number | Number of appointments attended/sales closed |
| `receita` | number | Revenue (BRL) |
| `investTrafego` | number | Traffic/ads investment (BRL) |
| `custoAtend` | number | Attendance cost (BRL) |
| `metas.leads/agend/atend/receita` | number | Weekly targets per metric |
| `equipe` | array | `[{nome, leads, agend, atend}]` — per-person breakdown |

### Derived Metrics (computed client-side)

```
lucro       = receita - investTrafego - custoAtend
margem      = lucro / receita * 100
ticket      = receita / atend
cpl         = investTrafego / leads       (Custo por Lead)
roas        = receita / investTrafego
roi         = lucro / custoTotal * 100
taxaAg      = agend / leads * 100         (Lead → Scheduling conversion)
taxaV       = atend / agend * 100         (Scheduling → Sale conversion)
```

### Alert Thresholds (`calcAlerta`)

| Status | Condition |
|--------|-----------|
| `ok` | taxaAg ≥ 15% AND taxaV ≥ 40% |
| `critico` | taxaAg < 5% OR taxaV < 10% |
| `atencao` | Everything else |

Low margin alert fires when `margem < 10%` and `receita > 0`.

---

## Formatting Conventions

- **Currency:** `fmtBR(v)` → `R$ 1.234` (pt-BR locale, 0 decimal places)
- **Currency (compact):** `fmtK(v)` → `R$1.2k` for values ≥ 1000
- **Month order:** `mesesOrdem` array — months sorted Janeiro → Dezembro
- **Language:** All UI text is in **Portuguese (pt-BR)**; keep this convention for any new UI strings
- **Styling:** Inline styles are the primary styling mechanism. Tailwind classes exist on `<body>` and a few elements but inline styles dominate. Match the existing pattern when adding UI.
- **Colors (semantic):**
  - Blue `#2563eb` — primary/brand
  - Green `#10b981` — positive/above target
  - Amber `#f59e0b` — warning/minimum threshold
  - Red `#ef4444` — critical/below minimum
  - Purple `#8b5cf6` — leads metric
  - Orange `#f97316` — ticket/months filter active

---

## Development Workflow

### Local Development

Open `index.html` directly in a browser — no server needed for local testing. There is no hot-reload or dev server. After making changes, simply refresh the browser.

> **Note:** The `api()` function calls a live Google Apps Script URL stored in `localStorage`. To test with real data, connect to a deployed Apps Script instance via the Setup screen.

### Making Changes

1. Edit `index.html` (all frontend logic) or `apps-script.js` (backend logic)
2. Test in browser
3. Commit and push to the feature branch
4. Merge to `main` to trigger deployment

### Deployment

Deployment is fully automated via GitHub Actions (`.github/workflows/deploy.yml`):
- **Trigger:** Push to `main` branch or manual `workflow_dispatch`
- **Action:** Uploads the repository root as a GitHub Pages artifact and deploys it
- **Concurrency:** Only one deployment at a time (`group: pages`, `cancel-in-progress: true`)

### Branch Strategy

- **`main`** — production branch, triggers GitHub Pages deployment
- **`claude/<description>-<id>`** — AI-generated feature branches

---

## Google Apps Script Setup Instructions

To connect a fresh instance:

1. Open Google Sheets → create a new spreadsheet
2. Go to **Extensions → Apps Script**
3. Delete existing code, paste the contents of `apps-script.js`, save
4. Click **Deploy → New deployment** → Type: **Web App** → Access: **Anyone** → Deploy
5. Copy the generated `/exec` URL
6. Paste it into the Setup screen in the Painel Comercial app

The Apps Script will auto-create a sheet named `Dados` with the correct headers on first use.

---

## Key Conventions for AI Assistants

1. **No build system** — never introduce npm, webpack, vite, or any bundler. All dependencies must be added as CDN `<script>` tags in `index.html`.
2. **Single-file frontend** — all React components stay in `index.html`. Do not split into separate files.
3. **Inline styles** — use inline `style={{}}` objects, not CSS classes, when adding new UI elements.
4. **Portuguese UI** — all user-facing text must be in pt-BR. Variable names and code comments may be in English.
5. **No TypeScript** — the project uses plain JavaScript/JSX.
6. **Data flow** — all writes go through the `api('save', data)` function which calls the Apps Script. Never manipulate `dados` state directly without a server round-trip.
7. **ID generation** — new records use `String(Date.now())` as the `id`.
8. **Form wizard** — the "Lançar" tab uses a 4-step wizard (`step` state): Período → Resultados → Metas → Equipe. Maintain this pattern for new form fields.
9. **Toast notifications** — use `showToast(msg)` for user feedback. It auto-clears after 2800 ms.
10. **Apps Script changes** — after editing `apps-script.js`, remind the user to redeploy it in Google Apps Script (new deployment version required for changes to take effect).
