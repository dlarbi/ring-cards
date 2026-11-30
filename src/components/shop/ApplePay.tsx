"use client";

import { useEffect, useState, type SVGProps } from "react";
import {
  Elements,
  ExpressCheckoutElement,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { VStack } from "@astryxdesign/core/Layout";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import {
  CURRENCY,
  shippingMethodFor,
  toMinorUnits,
  type CheckoutPayload,
  type CreateIntentResponse,
  type Order,
  type OrderTotals,
} from "@/data/checkout";
import { getStripePromise, hasStripePublishableKey } from "@/lib/stripeClient";
import { clearPendingCheckout, finalizeOrder, savePendingCheckout } from "./pay";
import styles from "./shop.module.css";

export function AppleLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

const stripePromise = getStripePromise();

function hasWalletButtons(methods: unknown): boolean {
  if (!methods || typeof methods !== "object") return false;
  return Object.values(methods as Record<string, unknown>).some(Boolean);
}

type ApplePayCheckoutProps = {
  payload: CheckoutPayload;
  totals: OrderTotals;
  canPay: () => boolean;
  onPaid: (order: Order) => void;
  onError: (message: string) => void;
  onProcessingChange?: (isProcessing: boolean) => void;
  onWalletUnavailable?: () => void;
};

async function createAndConfirm(
  stripe: NonNullable<ReturnType<typeof useStripe>>,
  elements: NonNullable<ReturnType<typeof useElements>>,
  payload: CheckoutPayload,
): Promise<Order> {
  const { error: submitError } = await elements.submit();
  if (submitError) throw new Error(submitError.message ?? "Check your payment details and try again.");

  const response = await fetch("/api/pay/intent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const intent = (await response.json()) as CreateIntentResponse;
  if (intent.status !== "ready") throw new Error(intent.message);

  savePendingCheckout(payload);

  const { error } = await stripe.confirmPayment({
    elements,
    clientSecret: intent.clientSecret,
    confirmParams: {
      return_url: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/checkout/confirmation`,
    },
    redirect: "if_required",
  });
  if (error) throw new Error(error.message ?? "Payment didn't go through.");

  const order = await finalizeOrder(intent.paymentIntentId, payload);
  clearPendingCheckout();
  return order;
}

function CheckoutPayments({ payload, totals, canPay, onPaid, onError, onProcessingChange, onWalletUnavailable }: ApplePayCheckoutProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [walletsReady, setWalletsReady] = useState(false);
  const [cardReady, setCardReady] = useState(false);
  const [mountError, setMountError] = useState<string | null>(null);
  const [cardBusy, setCardBusy] = useState(false);

  const method = shippingMethodFor(payload.shippingMethod);
  const lineItems = [
    { name: `Prints · ${totals.itemCount} ${totals.itemCount === 1 ? "item" : "items"}`, amount: toMinorUnits(totals.subtotal) },
    { name: `Shipping · ${method.label}`, amount: toMinorUnits(totals.shipping) },
    ...(totals.handling > 0 ? [{ name: "Framing & handling", amount: toMinorUnits(totals.handling) }] : []),
  ];

  const host = typeof window !== "undefined" ? window.location.hostname : "your HTTPS host";
  const showPay = cardReady && Boolean(stripe && elements) && !mountError;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!cardReady && !mountError) {
        setMountError("Card fields are taking too long to load. Hard-refresh this page.");
      }
    }, 15000);
    return () => window.clearTimeout(timer);
  }, [cardReady, mountError]);

  const payWithCard = async () => {
    if (!canPay() || !stripe || !elements || cardBusy || !cardReady) return;
    setCardBusy(true);
    onProcessingChange?.(true);
    try {
      const order = await createAndConfirm(stripe, elements, payload);
      onPaid(order);
    } catch (error) {
      onError(error instanceof Error && error.message ? error.message : "Try again in a moment.");
      onProcessingChange?.(false);
      setCardBusy(false);
    }
  };

  return (
    <VStack gap={4}>
      <VStack gap={2} className={styles.expressCheckout}>
        <ExpressCheckoutElement
          options={{
            buttonType: { applePay: "buy", googlePay: "buy" },
            buttonTheme: { applePay: "black", googlePay: "black" },
            buttonHeight: 48,
            layout: { maxColumns: 1, maxRows: 2, overflow: "auto" },
            paymentMethods: {
              applePay: "always",
              googlePay: "always",
              link: "never",
              paypal: "never",
              amazonPay: "never",
            },
          }}
          onReady={({ availablePaymentMethods }) => {
            const ready = hasWalletButtons(availablePaymentMethods);
            setWalletsReady(ready);
            if (!ready) onWalletUnavailable?.();
          }}
          onAvailablePaymentMethodsChange={({ paymentMethods }) => {
            const ready = hasWalletButtons(paymentMethods);
            setWalletsReady(ready);
            if (!ready) onWalletUnavailable?.();
          }}
          onLoadError={({ error }) => {
            setWalletsReady(false);
            onWalletUnavailable?.();
            console.warn("[Ring Cards] Express Checkout load error:", error.message);
          }}
          onClick={event => {
            if (canPay()) event.resolve({ lineItems });
            else event.reject();
          }}
          onCancel={() => onProcessingChange?.(false)}
          onConfirm={async () => {
            if (!stripe || !elements) return;
            onProcessingChange?.(true);
            try {
              const order = await createAndConfirm(stripe, elements, payload);
              onPaid(order);
            } catch (error) {
              onError(error instanceof Error && error.message ? error.message : "Try again in a moment.");
              onProcessingChange?.(false);
            }
          }}
        />
      </VStack>

      {!walletsReady ? (
        <Banner
          status="info"
          title="Apple Pay"
          description={`Shows in Safari with a Wallet card once “${host}” is registered under Stripe → Payment method domains. Card payment is below.`}
        />
      ) : (
        <Text type="supporting" color="secondary">
          Or pay by card
        </Text>
      )}

      <VStack gap={3} className={styles.cardPayment}>
        <PaymentElement
          options={{
            layout: "tabs",
            wallets: { applePay: "never", googlePay: "never", link: "never" },
            paymentMethodOrder: ["card"],
          }}
          onReady={() => {
            setCardReady(true);
            setMountError(null);
          }}
          onLoadError={({ error }) => {
            setCardReady(false);
            setMountError(error.message ?? "Card fields couldn't load. Hard-refresh and try again.");
          }}
        />
      </VStack>

      {mountError ? <Banner status="error" title="Payment form didn't load" description={mountError} /> : null}

      {!cardReady && !mountError ? <Spinner size="md" label="Loading card fields…" /> : null}

      {showPay ? (
        <Button
          label={cardBusy ? "Paying…" : `Pay ${totals.total.toLocaleString("en-US", { style: "currency", currency: "USD" })}`}
          variant="primary"
          size="lg"
          width="100%"
          isDisabled={cardBusy || !stripe}
          onClick={() => {
            void payWithCard();
          }}
        />
      ) : null}
    </VStack>
  );
}

/** Express Checkout (Apple Pay) + card-only Payment Element. Never shows a lone Pay button. */
export function ApplePayCheckout(props: ApplePayCheckoutProps) {
  const [stripeLoadError, setStripeLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    stripePromise
      .then(stripe => {
        if (!cancelled && !stripe) setStripeLoadError("Stripe.js returned no client. Check the publishable key.");
      })
      .catch(error => {
        if (!cancelled) setStripeLoadError(error instanceof Error ? error.message : "Stripe.js failed to load.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!hasStripePublishableKey) {
    return (
      <Banner
        status="warning"
        title="Payments aren't connected yet"
        description="Add your Stripe publishable key to .env.local to turn on checkout (see APPLE_PAY_SETUP.md)."
      />
    );
  }

  if (stripeLoadError) {
    return <Banner status="error" title="Stripe didn't load" description={stripeLoadError} />;
  }

  const amount = Math.max(toMinorUnits(props.totals.total), 50);

  return (
    <Elements
      stripe={stripePromise}
      options={{
        mode: "payment",
        amount,
        currency: CURRENCY,
        // Card only. Keep options minimal — a long exclude list previously blanked the whole Payment section.
        allowedPaymentMethodTypes: ["card"],
      }}>
      <CheckoutPayments {...props} />
    </Elements>
  );
}
