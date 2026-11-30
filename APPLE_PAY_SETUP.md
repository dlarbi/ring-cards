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

Production (test-mode keys OK): **`muaythairingcards.com`** and **`www.muaythairingcards.com`**
are already registered as Stripe payment-method domains for this shop.

1. Test mode → [Payment method domains](https://dashboard.stripe.com/test/settings/payment_method_domains)
2. Host only — no `https://`. Dev tunnels still need their own row if you use them.
3. Hard-refresh Safari (clear cache if an old payment UI sticks).

## 3. Receipt email (live Stripe)

Checkout requires an email. PaymentIntents set `receipt_email` from that address.
Stripe emails receipts automatically in **live** mode only (not test).

Dashboard (one toggle): **Settings → Business → Customer emails → Successful payments → ON**.

## 4. Test

- Live pay URL: https://muaythairingcards.com/checkout
- Apple Pay: Safari + Wallet + registered domain.
- Card: card fields + **Pay** only (no Banque / Klarna / Link).

