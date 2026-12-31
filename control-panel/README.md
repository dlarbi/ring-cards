# Ring Cards control panel

Local dashboard for Ring Cards shop management. It runs on this computer only. It is not part of the live Next.js shop and is not served on the production site.

Proposal cards live in a local SQLite file. The file is created on startup at `control-panel/data/proposals.sqlite`. SQLite may also write `proposals.sqlite-wal` and `proposals.sqlite-shm` next to it. Those files stay on this machine. Do not commit them.

## Run locally

From this folder:

```bash
cp .env.example .env
```

Edit `.env` and fill in the keys you have. Leave a value empty to keep that key missing.

Needs Node 22.13 or later, with the built-in `node:sqlite` module.

```bash
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847).

The server binds to `127.0.0.1` only.

Use the dashboard to create, edit, and delete proposal cards. Each card has a title, a description, and labels. Starter labels are copy, catalog, and shipping. You can add other labels as free text.

Stop the server with Ctrl+C when you are done.

## Keys

Keep secrets in `control-panel/.env`. That file stays on this machine. Do not commit it. Do not put keys in client code.

| Name | Purpose |
| --- | --- |
| `CURSOR_API_KEY` | Cursor API key used by the server to start a cloud agent on the shop repo |
| `OPENAI_API_KEY` | OpenAI API key used by the server for model tasks |
| `SHOP_REPO_URL` | Shop repository URL. Default in the example file: `https://github.com/dlarbi/ring-cards` |

The dashboard shows each key as configured or missing. It never prints the key values.

## Server routes

These routes exist only on the local control panel:

- `GET /api/status` reports whether the Cursor and OpenAI keys are present
- `POST /api/cursor/launch` starts a Cursor cloud agent on the shop repo when `CURSOR_API_KEY` is set, and returns a clear error when it is missing
- `GET` or `POST /api/openai/ping` calls OpenAI when `OPENAI_API_KEY` is set, and returns a clear error when it is missing
- `GET /api/proposals` lists proposal cards
- `POST /api/proposals` creates a proposal card
- `PATCH /api/proposals/:id` edits a proposal card
- `DELETE /api/proposals/:id` deletes a proposal card

`npm run build` checks the server files. It does not start a Cursor agent.

Cards do not start agent actions yet.
