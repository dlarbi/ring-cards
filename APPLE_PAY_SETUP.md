# Apple Pay (via Stripe) — setup

Checkout shows **Apple Pay / Google Pay** (Express Checkout Element) plus **card**
fields (Payment Element). Bank / ACH / Klarna / Link tabs are disabled in code.

## 1. Keys in `.env.local`

```
STRIPE_SECRET_KEY=sk_test_…
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_…
```

Restart `npm run dev` after editing. Never commit real keys.

## 2. Register the **exact** HTTPS host (or Apple Pay stays empty)

1. Test mode → [Payment method domains](https://dashboard.stripe.com/test/settings/payment_method_domains)
2. **Add a new domain** → host only, e.g. `equity-soma-struct-wilderness.trycloudflare.com`
3. Each new Cloudflare quick-tunnel name needs its **own** row. Register what is in the Safari address bar.
4. Hard-refresh Safari (clear cache if the old Carte/Banque/Klarna UI sticks).

## 3. Test

- Apple Pay: Safari + Wallet + registered domain.
- Card: card fields + **Pay** only (no Banque / Klarna / Link).
