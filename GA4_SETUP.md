# Google Analytics 4 — setup

Ring Cards ships free funnel tracking via GA4. The app **no-ops** until
`NEXT_PUBLIC_GA_MEASUREMENT_ID` is set, so local and Lightsail stay quiet until
Dean pastes a Measurement ID.

## Events wired

| Event | When |
| --- | --- |
| `page_view` | App Router navigations (GA4 Enhanced Measurement + `@next/third-parties` gtag) |
| `offer_view` | `/offers/[slug]` lander mounts |
| `view_item` | Product page (`/poster/[slug]`) mounts |
| `select_item` | Size / finish / frame / cover change (does **not** fire `add_to_cart`) |
| `add_to_cart` | Add to bag (PDP, size sheet, or offer lander) |
| `begin_checkout` | Checkout page loads with items in the bag |
| `checkout_form_start` | First edit of the checkout contact / shipping fields on this checkout visit (custom; not GA4 automatic `form_start`) |
| `add_shipping_info` | Shipping address becomes complete |
| `add_payment_info` | Shopper starts payment |
| `purchase` | Payment succeeds (inline wallet/card or redirect recover) — once per order id |
| `checkout_error` | Payment or finalize failure |
| `checkout_abandon_survey` | Optional leave-checkout survey |
| `giveaway_view` / `giveaway_submit` | Giveaway page (`traffic_type: giveaway`) |

Commercial events include `traffic_type: commercial`. Offer landers also send `offer_id`.

### Form events: giveaway vs checkout

- **Do not use automatic `form_start` / `form_submit` as the giveaway signal.** The giveaway email entry on `/giveaway` is **not** a `<form>`, so Enhanced Measurement should not count it. Use `giveaway_view` (page mount) and `giveaway_submit` (successful entry) instead.
- **Checkout form engagement:** use custom `checkout_form_start` (fires once per checkout page visit, on the first change to email / address / country). Automatic Enhanced Measurement `form_start` may still fire on the real checkout `<form>`; prefer the custom event in reports and funnels so giveaway noise stays out of the metric you care about.
- Optional Admin tweak: stream → **Enhanced measurement** → turn **Form interactions** off if you want zero automatic form events sitewide. Custom events above still work.

## Microsoft Clarity (optional)

Set `NEXT_PUBLIC_CLARITY_PROJECT_ID` in `.env.local` / Lightsail `.env` and rebuild.
Email, address, and payment fields are marked for masking.

## 1. Create the GA4 property

1. Open [Google Analytics](https://analytics.google.com/) → **Admin**.
2. **Create property** → name it **Ring Cards** (or similar).
3. Create a **Web** data stream:
   - URL: `https://muaythairingcards.com`
   - Stream name: `muaythairingcards.com`
4. Copy the **Measurement ID** (`G-XXXXXXXX`).
5. Under the stream → **Enhanced measurement** → keep **Page views** on, including
   **Page changes based on browser history events** (needed for App Router).

## 2. Paste the ID (never in chat)

**Local** — add to `.env.local` (not committed):

```
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXX
```

Restart `npm run dev`.

**Lightsail** — add the same line to the app’s `.env` on the instance, then rebuild /
restart the Next process so the public env var is baked into the client bundle.

```
# example after SSH
# edit /path/to/ring-cards/.env  →  NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXX
# then rebuild + restart (same flow used for Stripe keys)
```

`NEXT_PUBLIC_*` values are embedded at **build** time — editing `.env` alone without
a rebuild will not enable tracking in production.

## 3. Where to see the funnel

1. **Realtime** (immediate): Analytics → **Reports → Realtime** → Event count by
   Event name. Walk home → PDP → bag → checkout → pay and confirm each event.
2. **DebugView** (optional): install [Google Analytics Debugger](https://chrome.google.com/webstore/detail/google-analytics-debugger)
   or append `?debug_mode` tooling; Admin → DebugView.
3. **Funnel exploration** (after ~24h of data):
   - **Explore → Funnel exploration**
   - Steps (in order):
     1. `page_view` (or session start / home)
     2. `view_item`
     3. `add_to_cart`
     4. `begin_checkout`
     5. `checkout_form_start` (optional engagement step)
     6. `purchase`
   - Or **Reports → Monetization → Ecommerce purchases** once ecommerce
     reporting has data.

Monetization reports need the recommended ecommerce event names above (already
used in code). No paid analytics tools required.
