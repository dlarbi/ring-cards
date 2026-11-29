# Ring Cards — Muay Thai fight-card prints

Mobile-first poster shop for eight Thai fight-magazine covers and stadium cards: Next.js 16 (App Router, React 19) on Meta's Astryx design system with a custom `fightcard` theme (90s fight-magazine wall: yellow, red, pink, cyan, black rules).

## Run

```bash
npm install
npm run dev            # http://localhost:3000
npm run build && npm run start
```

## Routes

| Route | What it is |
| --- | --- |
| `/` | Cover wall hero and the catalog; "Choose size" opens a quick-add sheet |
| `/poster/[slug]` | Product page per cover (8, prerendered): zoomable image, size, quantity, add to bag |
| `/checkout` | Shipping form, delivery choice, order summary, Apple Pay button |
| `/checkout/confirmation` | Receipt for the last order |
| `POST /api/pay` | Payment stub: validates the bag and address, re-prices from the catalog, returns an order |

Checkout is a demo. The Apple Pay button opens a simulated wallet sheet and `/api/pay` approves every valid order without contacting Apple, Stripe or a card network; nothing is charged and nothing ships. The bag (`ring-cards.bag.v1`) and the last order (`ring-cards.last-order.v1`) live in `localStorage`. There is no tax calculation.

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run astryx -- <cmd>` | Project Astryx CLI (`component --list`, `docs`, `doctor --built .`) |
| `npm run posters` | Re-crops `public/posters/*` from the supplied cover screenshots in `assets/sources/uploads/` |
| `node scripts/screenshots.mjs http://localhost:3000 screenshots` | Mobile (390×844 @3x) shots of the home page, a product page and checkout; `SHOOT_FLOWS=1` adds the size sheet, bag, Apple Pay sheet and receipt |

## Where things live

- `src/app/` — routes (`page.tsx`, `poster/[slug]`, `checkout`, `api/pay`) and the shared layout with header, footer, size and bag sheets
- `src/components/shop/` — shop components, bag state (`ShopProvider`), the demo Apple Pay button and sheet, and `shop.module.css`
- `src/data/posters.ts` — catalog, A-series sizes and prices, image credits
- `src/data/checkout.ts` — shipping methods, address validation and order pricing shared by the checkout page and the payment stub
- `themes/fightcard/` — theme source; change it with `npm run astryx -- experimental theme editor set fightcard …`
- `assets/sources/SOURCES.md` — where the covers come from and what to clear before selling
