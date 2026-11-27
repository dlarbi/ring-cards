# Dean Larbi — Muay Thai fight-card posters

One-page, mobile-first poster shop: Next.js 16 (App Router, React 19) on Meta's Astryx design system with a custom `fightcard` theme.

## Run

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm run start
```

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run astryx -- <cmd>` | Project Astryx CLI (`component --list`, `docs`, `doctor --built .`) |
| `npm run posters` | Re-renders `public/posters/*`, the hero and heritage images from `assets/sources/` (needs Chrome; set `CHROME_PATH` if not on PATH) |
| `node scripts/screenshots.mjs http://localhost:3000 screenshots` | Mobile (390×844 @3x) hero + catalog screenshots of a running server |

## Where things live

- `src/app/page.tsx` — the page: header, hero, catalog, heritage, footer, size and bag sheets
- `src/components/shop/` — shop components, bag state (`ShopProvider`), and `shop.module.css` (motion and full-bleed media only)
- `src/data/posters.ts` — catalog, A-series sizes and prices, image credits
- `themes/fightcard/` — theme source; change it with `npm run astryx -- experimental theme editor set fightcard …`
- `assets/sources/SOURCES.md` — source photographs, licences and what to clear before selling

Checkout is UI-only: the bag persists in `localStorage` and the checkout button opens a "coming soon" dialog.
