# Ring Cards control panel

Local growth board for the Ring Cards shop. It runs on this computer only. It is not part of the live Next.js shop and is not served on the production site.

The board turns measured signals and model-led review into a prioritized backlog of sales-growth actions. Every card can be handed off to a Cursor cloud agent for code work, or kept as a manual checklist for work a person does by hand. Nothing publishes, deploys, or spends on its own.

## The three engines

Each refresh runs up to three engines and merges their findings onto one board:

- **Measured (Engine A)** reads the repo alone (catalog, pages, feeds, offers). It states only what is genuinely true and marks missing analytics as `no-data` rather than guessing. Its feed-parity check mirrors `src/lib/feed.ts` exactly: `POSTERS x VARIANTS + LANDERS` (currently 17 x 20 + 4 = 344 items), counted from the real source arrays, not guessed.
- **Ecommerce expert (Engine B)** is a model-led review of the shop's pages and systems, grounded in the repo context pack. It proposes CRO and merchandising moves with facts, assumptions, a self-critique, and a testable outcome.
- **SEO / reach expert (Engine C)** is a model-led review that looks for qualified audiences, topical gaps, and internal-linking opportunities. It never invents search volume or rankings and checks for cannibalization before proposing a page.

Cards with the same category and target are reconciled into one combined-origin card so the two model engines never duplicate each other.

## Data lives locally

Board cards live in a local SQLite file, created on first run at `control-panel/data/proposals.sqlite` (override with `CONTROL_PANEL_DB_PATH`). SQLite may also write `proposals.sqlite-wal` and `proposals.sqlite-shm` next to it. Those files stay on this machine. Do not commit them.

The schema migrates additively from the original proposals table, so an existing board keeps all of its cards.

## Run locally

From this folder:

```bash
cp .env.example .env
```

Edit `.env` and fill in the keys you have. Leave a value empty to keep that source missing; the board says so honestly instead of assuming data.

Needs Node 22.13 or later, with the built-in `node:sqlite` module. No npm dependencies.

```bash
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847). The server binds to `127.0.0.1` only.

Stop the server with Ctrl+C when you are done.

## Models

Card recommenders default to the highest-capability model, `gpt-6.3-astra`, with high reasoning where the model supports it. The recommender model is separate from the model used when you hand a card off to Cursor:

- **Recommender model** is set in the env (`RECOMMENDER_MODEL`, `RECOMMENDER_REASONING`) and used by Engines B and C.
- **Handoff model** is chosen per card in the board's dropdown, which preselects `gpt-6.3-astra` and is editable independently for each launch.

The board fetches the live model catalogs from Cursor and OpenAI, caches them locally, and exposes a verify button. It never invents a model id and never silently downgrades: if a configured model is not in the live catalog, the board surfaces a clear error.

## Keys and sources

Keep secrets in `control-panel/.env`. That file stays on this machine. Do not commit it. Do not put keys in client code. The dashboard shows each key as configured or missing and never prints the values.

| Name | Purpose |
| --- | --- |
| `CURSOR_API_KEY` | Used by the server to start a Cursor cloud agent on the shop repo |
| `OPENAI_API_KEY` | Used by the server for the model-led engines |
| `SHOP_REPO_URL` | Shop repository URL. Default: `https://github.com/dlarbi/ring-cards` |
| `RECOMMENDER_MODEL` | Model for Engines B and C. Default `gpt-6.3-astra` |
| `RECOMMENDER_REASONING` | Reasoning effort where supported. Default `high` |
| `CURSOR_HANDOFF_MODEL` | Default model preselected for Cursor handoffs. Default `gpt-6.3-astra` |
| `RECOMMENDER_ENABLED` | Turn the model engines on or off. Default `true` |
| `RECOMMENDER_EXPERT_INTERVAL_DAYS` | Days between unattended expert runs. Default `7` |
| `GA4_PROPERTY_ID` | Read-only GA4 property. Missing until set; no sessions assumed |
| `SEARCH_CONSOLE_SITE` | Read-only Search Console site. Missing until set; no SEO figures assumed |
| `STRIPE_READONLY_KEY` | Restricted read-only Stripe key. Missing until set; no sales totals assumed |
| `CONTROL_PANEL_DB_PATH` | Override the SQLite file path (tests use a temp file) |
| `RECOMMENDER_MAX_TOKENS_PER_RUN`, `RECOMMENDER_MAX_RUNS_PER_DAY` | Bounded-spend caps for model runs |
| `RECOMMENDER_PRICE_PER_MTOK_USD` | Optional price per 1M tokens for an on-screen estimate; `0` shows none |

## Cadence and cost

Nothing bills unless you ask for it:

- **Measured engines** run every scheduled day and on every Refresh. They read the repo only and cost nothing.
- **Model (expert) engines** are billed. On the unattended path they run at most weekly (`RECOMMENDER_EXPERT_INTERVAL_DAYS`, default 7), or sooner only when the shop context changes (a fingerprint over catalog, collections, offers, journal, and routes). They never run every scheduled day.
- A scheduled model job is never enabled silently. The daily task is measured-only unless you register it with `-WithExperts`, and even then the cadence gate applies.
- **Refresh in the UI** is user-triggered: when "run model engines now" is ticked and an OpenAI key is set, the button makes a billed call and the UI says so in a highlighted note (model, reasoning, and the per-day / per-run caps). Untick it to run the free measured engine only. With no OpenAI key, the checkbox is disabled and Refresh is always free.

## Scheduling with the UI closed (Windows)

`collect.mjs` is a headless entrypoint that runs the engines once and writes to the same local SQLite file. Register a daily Windows Task Scheduler job:

```powershell
# Measured-only (default, free, never bills):
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup-scheduler.ps1

# Allow the billed experts (still gated to weekly / on shop change):
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup-scheduler.ps1 -WithExperts

# Change the expert interval (days) and remove the job:
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup-scheduler.ps1 -WithExperts -IntervalDays 14
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup-scheduler.ps1 -Remove
```

The job uses `-StartWhenAvailable` so a missed run (machine asleep) catches up on next wake. Run `node collect.mjs` by hand with `--with-experts` to allow experts once, or `--no-model` for measured-only.

## Server routes

These routes exist only on the local control panel:

- `GET /api/status` reports key presence, source states, recommender config, the default handoff model, the unattended cadence (interval, last model run, whether experts are due), today's spend, and the last run.
- `GET /api/recommendations` lists board cards. `POST /api/recommendations/refresh` runs the engines (send `{ "allowModel": false }` for a measured-only run).
- `PATCH /api/recommendations/:id` records feedback (accept, dismiss with a reason, snooze). `POST /api/recommendations/:id/outcome` records the result.
- `POST /api/recommendations/:id/handoff` starts a Cursor agent with the chosen per-card model. It guards against double launches: a card that already has a running agent returns `409`.
- `GET /api/recommendations/:id/agent` refreshes a launched agent's status.
- `GET /api/models/cursor` and `GET /api/models/openai` return the cached model catalogs (`?refresh=1` re-fetches).
- `GET`/`POST`/`PATCH`/`DELETE /api/proposals[/:id]` keep the original manual proposal cards on the same board.

The earlier `POST /api/cursor/launch` and `/api/openai/ping` probe routes were removed; the handoff and model-catalog routes replace them.

`npm run build` type-checks every module with `node --check`. It does not start a Cursor agent or call a provider. `npm test` runs the suite with mocked providers and a temp database, so it never touches real data or starts a paid run.
