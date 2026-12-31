# Ring Cards control panel

Local growth board for the Ring Cards shop. It runs on this computer only. It is not part of the live Next.js shop and is not served on the production site.

The board turns measured signals and model-led review into a prioritized backlog of sales-growth actions. Every card can be handed off to a Cursor cloud agent for code work, or kept as a manual checklist for work a person does by hand. Nothing publishes, deploys, or spends on its own.

## The three engines

Each refresh runs up to three engines and merges their findings onto one board:

- **Measured (Engine A)** reads the repo alone (catalog, pages, feeds, offers). It states only what is genuinely true and marks missing analytics as `no-data` rather than guessing. Its feed-parity check mirrors `src/lib/feed.ts` exactly: `POSTERS x VARIANTS + LANDERS` (currently 17 x 20 + 4 = 344 items), counted from the real source arrays, not guessed.
- **Ecommerce expert (Engine B)** is a model-led review of the shop's pages and systems, grounded in the repo context pack. It proposes CRO and merchandising moves with facts, assumptions, a self-critique, and a testable outcome.
- **SEO / reach expert (Engine C)** is a model-led review that looks for qualified audiences, topical gaps, and internal-linking opportunities. It never invents search volume or rankings and checks for cannibalization before proposing a page.

Only true duplicates are merged: two emissions with the identical category, target, engine **and** action collapse into one card. Different actions are never merged just because they share a target, category or engine; the action is part of the card's identity. When two engines propose different things about the same page, both cards stay, and each links to the other as a related action so you can see them together without hiding one.

## Live read-only connectors

The connectors read **aggregate data only** (no per-user rows, no PII) over the standard library (native `fetch` + `node:crypto`) with no npm dependencies. They are all optional, and nothing is ever called on startup; a call happens only when you run a refresh or press a connection-test button.

- **GA4 Data API** and **Search Console** share one Google service account (JWT signed with `node:crypto`, exchanged for a short-lived token). GA4 reports the purchase funnel (sessions, add-to-cart, checkout, purchase) with step-to-step rates, plus channel and landing-page breakdowns. Search Console reports clicks, impressions, CTR and position, plus striking-distance query and page opportunities (ranking page 1-2 with real impressions but low CTR).
- **Stripe** uses a restricted read-only key to total succeeded charges, net of refunds, with bounded pagination: orders, gross, net revenue, average order value, and refund amount/count/rate (not gross alone).
- Each connector reports a **matched baseline**: the current window (default 28 days, `BASELINE_WINDOW_DAYS`) against the prior equal-length window, with period-over-period deltas.
- These become **specific action cards**, not status reports: the weakest funnel step, a channel or landing page converting below the site, a striking-distance query to win, an AOV lift, a refund-rate investigation. Each card names a task, a target and a metric and carries the measured facts. When a window is too thin to attribute a change, the board emits a short "not enough data yet" note instead of an action claim.
- **Rendered pages**: set `SHOP_BASE_URL` to a running shop and the board fetches a small sample of journey routes (home, products, a collection, a product page, checkout), strips them to visible text and headings, and feeds that to the model engines as grounded context. It fetches sequentially with a pause and a route cap, so pointing it at production stays well within the smoke request limit. Unset, the rendered layer is simply absent.
- **Live feed parity and page SEO** (also gated on `SHOP_BASE_URL`): the board reads the two product feeds (`/feeds/google.xml`, `/feeds/pinterest.xml`) exactly once each and compares the live item counts to the catalog expectation, and flags concrete on-page SEO issues (missing/short/long title, missing/thin meta description, missing/duplicate H1) from the already-fetched rendered sample. A feed mismatch becomes a republish task; a match verifies parity. This replaces the standing "needs a build" placeholder with a real check. Exactly two feed reads, no payment calls.
- **Connection tests**: each configured connector has a Test connection button that actually calls the API and reports whether the credential works. The result (OK or the error) is stored and shown on the source row; it never runs on its own.

## Auto post-completion outcomes

Outcomes are measured over a **post-completion window only**, so a card is never credited (or blamed) for a change that predates it. When a measurable card (one backed by a connector metric: GA4 sessions/conversions, Search Console clicks/position, Stripe net revenue/AOV/refund rate) is marked **done**, the collector records the completion moment, then waits a full window before comparing the window after completion against the equal window before it. Until that window has elapsed, and whenever at least `OUTCOME_MIN_SAMPLE` (default 100) sessions/clicks/orders do not back it, the outcome is `inconclusive`, never a lift; otherwise it is classified `worked`, `no-change`, or `worse` (direction-aware, so a lower refund rate or search position counts as the win), with the pre/post numbers in the note. Attribution is site-wide aggregate, so the note says so; it is directional, not proof. You can still set an outcome by hand to override.

## What leaves this computer

The board is honest about data flow, and the Config panel spells it out:

- **Stays local:** your API keys, the SQLite board, and all raw connector data (GA4, Search Console, Stripe, rendered pages) never leave this computer except to the API each one belongs to.
- **Sent to OpenAI** (only when you run the model engines): the grounded context pack (catalog counts, collection/route names, journal titles), any connected aggregate metrics, top search queries, and rendered page text/headings. No keys, no personal data.
- **Sent to Cursor** (only when you press Start in Cursor): the one chosen card's title, category, rationale, grounded facts/assumptions, and the repo URL, as the task prompt. No analytics data, no keys.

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
| `GA4_PROPERTY_ID` | Read-only GA4 property id. Missing until set; no sessions assumed |
| `SEARCH_CONSOLE_SITE` | Read-only Search Console site. Missing until set; no SEO figures assumed |
| `STRIPE_READONLY_KEY` | Restricted read-only Stripe key. Missing until set; no sales totals assumed |
| `GOOGLE_SERVICE_ACCOUNT_JSON` / `GOOGLE_APPLICATION_CREDENTIALS` | Google service account (inline JSON or a path) shared by GA4 + Search Console |
| `SHOP_BASE_URL` | A running shop for the rendered-pages context. Unset disables the rendered layer |
| `BASELINE_WINDOW_DAYS` | Matched-baseline window length (current vs prior equal window). Default `28` |
| `OUTCOME_MIN_SAMPLE` | Minimum sample before an auto before/after outcome is trusted. Default `100` |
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

A scheduled run and a UI refresh share a self-expiring lease lock, so two passes never run against the board at once; a second attempt while one is running is skipped (collector) or returns `409` (refresh). Every run is logged before it does any work, so a failed run still counts against the daily run cap and cannot be retried in a tight loop.

## Server routes

These routes exist only on the local control panel:

- `GET /api/status` reports key presence, source states (with the last connection-test result), the data-flow description, recommender config, the default handoff model, the unattended cadence (interval, last model run, whether experts are due), whether the rendered-pages layer is configured, today's spend, and the last run.
- `GET /api/recommendations` lists board cards. `POST /api/recommendations/refresh` runs the engines (send `{ "allowModel": false }` for a measured-only run). It gathers live connector baselines and rendered pages first, then computes auto outcomes. It holds the shared collection lock, so it returns `409` if a run is already in progress.
- `PATCH /api/recommendations/:id` records feedback (accept, dismiss with a reason, snooze). `POST /api/recommendations/:id/outcome` records or overrides the result.
- `POST /api/connectors/:id/test` runs a real connection test for `ga4`, `search-console`, or `stripe`, stores the result, and returns the refreshed source states.
- `POST /api/recommendations/:id/handoff` starts a Cursor agent with the chosen per-card model, sent as the documented `model: { id }` object. It guards against double launches: a card whose agent is not terminal (`ARCHIVED`/failed) returns `409`.
- `GET /api/recommendations/:id/agent` refreshes a launched agent's lifecycle status (`ACTIVE`/`IDLE`/`ARCHIVED`) and its latest run's state and PR link.
- `GET /api/models/cursor` and `GET /api/models/openai` return the cached model catalogs (`?refresh=1` re-fetches).
- `GET`/`POST`/`PATCH`/`DELETE /api/proposals[/:id]` keep the original manual proposal cards on the same board.

The earlier `POST /api/cursor/launch` and `/api/openai/ping` probe routes were removed; the handoff and model-catalog routes replace them.

`npm run build` type-checks every module with `node --check`. It does not start a Cursor agent or call a provider. `npm test` runs the suite with mocked providers and a temp database, so it never touches real data or starts a paid run.
