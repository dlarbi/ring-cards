# Ring Cards — Muay Thai fight-card prints

Mobile-first poster shop for five Thai fight-magazine covers: Next.js 16 (App Router, React 19) on Meta's Astryx design system with a custom `fightcard` theme (90s fight-magazine wall: yellow, red, pink, cyan, black rules).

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
| `/poster/[slug]` | Product page per cover (5, prerendered): zoomable image, size, quantity, add to bag |
| `/checkout` | Shipping form, delivery choice, order summary, Apple Pay button |
| `/checkout/confirmation` | Receipt for the last order |
| `POST /api/pay` | Payment stub: validates the bag and address, re-prices from the catalog, returns an order |

Payments are mocked under the hood, though the storefront copy doesn't say so. The Apple Pay button opens a wallet-style sheet and `/api/pay` approves every valid order without contacting Apple, Stripe or a card network; nothing is charged and nothing ships, so don't open the site to real buyers until a payment provider and fulfilment are wired in. The bag (`ring-cards.bag.v1`) and the last order (`ring-cards.last-order.v1`) live in `localStorage`. There is no tax calculation.

## Analytics

GA4 funnel tracking is scaffolded (`page_view`, `view_item`, `add_to_cart`,
`begin_checkout`, `purchase`). It stays off until
`NEXT_PUBLIC_GA_MEASUREMENT_ID=G-…` is set in `.env.local` / Lightsail `.env`.
See [GA4_SETUP.md](./GA4_SETUP.md).

## Search and shopping

The shop publishes a sitemap, structured data, a returns page and product feeds for
Google Merchant Center and Pinterest (`/feeds/google.xml`, `/feeds/pinterest.xml`), all
read from the catalog. Account setup is in [SEO_SETUP.md](./SEO_SETUP.md).

## Useful scripts

| Command | What it does |
| --- | --- |
| `npm run astryx -- <cmd>` | Project Astryx CLI (`component --list`, `docs`, `doctor --built .`) |
| `node scripts/seo-smoke.mjs http://localhost:3000` | SEO checks against a running shop: robots.txt, sitemap.xml, titles, canonicals, share tags, structured data, variant pages, product feeds, image URLs, 404s; exits 1 on a failure. Against localhost it checks everything; against any other host, production included, it checks a sample, one request at a time, and stops itself at 40 requests (a whole production smoke pass is limited to 75, see `.cursor/rules/smoke-request-limit.mdc`) |
| `node scripts/stripe-ga-smoke.mjs http://localhost:3000 --skip-intent` | Stripe/GA checks against a running shop: GA on the home page, a live Stripe publishable key and no test or secret key in the checkout scripts, and (without `--skip-intent`) one priced payment intent. Against production it sends one request at a time and stops itself at 35 |
| `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\deploy.ps1` | Deploys `origin/main` to the Lightsail instance: builds in the kept checkout beside this repo (`..\ring-cards-deploy`) with the server's public values, checks the bake, smokes the build locally, swaps it in, smokes production and rolls back by itself if Stripe, GA or the payment intent fails. `-DryRun` does everything up to the upload and changes nothing on the server. Rules: `.cursor/rules/deploy-from-main.mdc` |
| `node scripts/screenshots.mjs http://localhost:3000 screenshots` | Mobile (390×844 @3x) shots of the home page, a product page and checkout; `SHOOT_FLOWS=1` adds the size sheet, bag, Apple Pay sheet and receipt |

## Where things live

- `src/app/` — routes (`page.tsx`, `poster/[slug]`, `checkout`, `api/pay`) and the shared layout with header, footer, size and bag sheets
- `src/components/shop/` — shop components, bag state (`ShopProvider`), the mocked Apple Pay button and sheet, and `shop.module.css`
- `src/data/posters.ts` — catalog and A-series sizes and prices; cover files live in `public/posters/`
- `src/data/checkout.ts` — shipping methods, address validation and order pricing shared by the checkout page and the payment stub
- `themes/fightcard/` — theme source; change it with `npm run astryx -- experimental theme editor set fightcard …`
- `assets/sources/SOURCES.md` — where the covers come from and what to clear before selling
