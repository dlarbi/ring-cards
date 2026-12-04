# Search and shopping — setup

The shop publishes everything Google and Pinterest need. What is left is account
setup, which only Dean can do. Nothing below needs a code change or a secret in git.

## What the site publishes

| URL | What it is |
| --- | --- |
| `/sitemap.xml` | Home, the 7 poster pages and the returns page, with cover images |
| `/robots.txt` | Allows everything except `/api/`; points at the sitemap |
| `/feeds/google.xml` | Product feed for Google Merchant Center: 140 items (7 posters × 20 variants) |
| `/feeds/pinterest.xml` | The same feed for Pinterest catalogs |
| `/returns` | Returns & Refunds policy, linked from the footer |
| `/poster/<poster>/<size>-<finish>-<frame>` | One landing page per variant; feed items link here |

Every poster page also carries structured data (product group, 20 variants with
price, shipping cost and availability) and every page carries the shop's return
policy. Feeds, structured data and pages all read `src/data/posters.ts`, so a
price change there changes all three on the next deploy.

## 1. Google Search Console

1. Open [Search Console](https://search.google.com/search-console) → **Add property** → **Domain** → `muaythairingcards.com`.
2. Google shows a TXT record. Add it in the Lightsail DNS zone for the domain, then press **Verify**.
3. **Sitemaps** → submit `https://muaythairingcards.com/sitemap.xml`.
4. **URL inspection** → paste the home page and one poster page → **Request indexing**.

## 2. Google Merchant Center

1. Create an account at [Merchant Center](https://merchants.google.com/) with business name **Ring Cards**.
2. Add `https://muaythairingcards.com` as the online store and verify it (use the same Google account as Search Console; a domain verified there is normally accepted without a second record).
3. Add a product source: **Add products from a file** → scheduled fetch of
   `https://muaythairingcards.com/feeds/google.xml`, daily, country **United States**, language **English**. Turn on free listings.
4. **Shipping.** The feed already gives the shipping cost per item for the US, the same rate checkout charges.
   It also gives the delivery time: each piece is made by hand by a small operation, so
   **handling up to 5 days** and **transit up to 5 days**, 10 days in total. If Merchant Center
   asks for the same in its shipping settings, enter maximum handling time 5 and maximum
   transit time 5, and leave the minimums at the lowest value it accepts.
5. **Returns.** Enter the policy from `/returns`: 30 days from delivery, return by mail,
   customer pays return shipping, no restocking fee, refund within 5 business days of
   inspection; damaged or incorrect items are replaced or refunded at no cost.
   Policy URL: `https://muaythairingcards.com/returns`.
6. Wait for the first fetch and open **Products → Needs attention**. Fix anything it lists before going further.

## 3. Pinterest

1. Create or convert to a [Pinterest Business](https://business.pinterest.com/) account named **Ring Cards**.
2. **Settings → Claimed accounts → Websites** → claim `muaythairingcards.com` with the HTML tag option. The tag Pinterest issued (`p:domain_verify`) is already in the head of every page (`PINTEREST_DOMAIN_VERIFY` in `src/data/site.ts`), so press **Verify** once it is deployed.
3. **Catalogs → Data sources → Add** → URL `https://muaythairingcards.com/feeds/pinterest.xml`, format XML, country United States, currency USD, daily.

## 4. Link Search Console to GA4

In [Google Analytics](https://analytics.google.com/) → **Admin → Product links → Search Console links** → link the
property from step 1 to the existing web stream. Search queries then show up next to the funnel events.

## 5. Check it

```bash
node scripts/seo-smoke.mjs https://muaythairingcards.com
```

It checks robots, sitemap, titles, canonicals, share tags, structured data, both feeds,
the returns page, a sample of 5 variant pages and the `www` redirect, and exits 1 on any
failure. Run it once after a deploy, never twice in a row.

The live server is small, so against production the script plans ~34 requests, one at a
time, and stops itself at 35. A deploy's whole smoke pass, this script plus the Stripe and
GA checks, stays within **75 requests** (`.cursor/rules/smoke-request-limit.mdc`). All 140
variant pages are checked only against a local build:

```bash
node scripts/seo-smoke.mjs http://localhost:3000
```

For a second opinion on structured data, paste a poster URL into Google's
[Rich Results Test](https://search.google.com/test/rich-results).

## To confirm

These are the defaults built in. Each is one line to change.

| Default | Where | Change it if |
| --- | --- | --- |
| Every variant is **in stock** | `src/lib/feed.ts`, `src/lib/structured-data.ts` | A size or finish ever becomes unavailable |
| Feed titles read `<poster title> – Vintage-Inspired Muay Thai Poster, <size>, <finish>, <frame>` | `src/lib/feed.ts` | You want different wording |
| Delivery: **up to 5 days to make, up to 5 days in transit**, 10 days in total, on the poster page, in the feeds and in the structured data | `HANDLING_MAX_DAYS` and `TRANSIT_MAX_DAYS` in `src/data/policies.ts` | The promise changes |
| The structured data gives a minimum of **0 days** for handling and for transit | `upToDays` in `src/lib/structured-data.ts` | Google requires a minimum there; 0 is the lowest it accepts and only says "up to 5 days". Give real minimums and they replace it. The feeds state no minimum |
| Google counts feed handling and transit in **business days** (Monday to Saturday) | Merchant Center shipping settings | Its delivery estimate can then land a day or two after 10 calendar days. That errs on the late side; lower the numbers if you want its estimate to match 10 calendar days exactly |
| Feeds cover the **United States** in USD | `src/lib/feed.ts` | Canada needs its own feed; prices are USD only today, so that waits for a decision on CAD |
| The returns page shows the contact email under "How to Start a Return" | `src/app/returns/page.tsx` | You add a contact form; the policy says "through the website" |
