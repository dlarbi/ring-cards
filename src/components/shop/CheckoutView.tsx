"use client";

import { useEffect, useRef, useState, type CSSProperties, type Dispatch, type FormEvent, type ReactNode, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { HStack, Layout, LayoutContent, VStack } from "@astryxdesign/core/Layout";
import { Stack, StackItem } from "@astryxdesign/core/Stack";
import { Section } from "@astryxdesign/core/Section";
import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { FormLayout } from "@astryxdesign/core/FormLayout";
import { Icon } from "@astryxdesign/core/Icon";
import { Selector } from "@astryxdesign/core/Selector";
import { Spinner } from "@astryxdesign/core/Spinner";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { ShoppingBagIcon } from "@heroicons/react/24/outline";
import { Link } from "@astryxdesign/core/Link";
import {
  CONTACT_EMAIL,
  COUNTRIES,
  EMPTY_ADDRESS,
  addressProblems,
  priceOrder,
  shippingMethodFor,
  type CountryCode,
  type Order,
  type OrderTotals,
  type ShippingAddress,
  type ShippingField,
  type ShippingMethodId,
} from "@/data/checkout";
import { DELIVERY_MAX_DAYS } from "@/data/policies";
import {
  trackAddPaymentInfo,
  trackAddShippingInfo,
  trackBeginCheckout,
  trackCheckoutError,
  trackCheckoutFormStart,
  trackPurchase,
} from "@/lib/analytics";
import { formatPrice } from "@/data/posters";
import { ApplePayCheckout } from "./ApplePay";
import { OrderSummary } from "./OrderSummary";
import { saveLastOrder } from "./lastOrder";
import { markBeganCheckout, markOfferRedeemed } from "./offersClient";
import { useShop } from "./ShopProvider";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

/** Lets the wallet sheet show its "Done" state before the receipt opens. */
const RECEIPT_DELAY_MS = 700;
// Form and summary share the row on desktop; the summary keeps its place while the form scrolls.
const formColumn: CSSProperties = { flexBasis: 0, minWidth: "min(100%, 360px)" };
const summaryColumn: CSSProperties = {
  flexBasis: 0,
  minWidth: "min(100%, 320px)",
  position: "sticky",
  top: "calc(var(--spacing-8) * 2 + var(--spacing-4))",
  alignSelf: "flex-start",
};

type CheckoutFormProps = {
  address: ShippingAddress;
  setAddress: Dispatch<SetStateAction<ShippingAddress>>;
  errors: Partial<Record<ShippingField, string>>;
  shippingMethod: ShippingMethodId;
  totals: OrderTotals;
  onSubmit: (event: FormEvent) => void;
  onFormStart: () => void;
  payment: ReactNode;
  paymentError: string | null;
};

function CheckoutForm({
  address,
  setAddress,
  errors,
  shippingMethod,
  totals,
  onSubmit,
  onFormStart,
  payment,
  paymentError,
}: CheckoutFormProps) {
  const isMobile = useMediaQuery("(max-width: 767px)");

  const updateAddress = (patch: Partial<ShippingAddress>) => {
    onFormStart();
    setAddress(current => ({ ...current, ...patch }));
  };

  const field = (name: ShippingField) => ({
    value: address[name],
    onChange: (value: string) => updateAddress({ [name]: value }),
    status: errors[name] ? { type: "error" as const, message: errors[name] } : undefined,
  });

  const summary = (
    <Card padding={5}>
      <VStack gap={4}>
        <Heading level={2}>Order summary</Heading>
        <OrderSummary totals={totals} shippingLabel={shippingMethodFor(shippingMethod).label} />
      </VStack>
    </Card>
  );

  return (
    <Layout
      height="auto"
      content={
        <LayoutContent role="main" padding={0}>
          <Center axis="horizontal">
            <Section variant="transparent" maxWidth={1100} width="100%" padding={4}>
              <VStack gap={6} paddingBlockEnd={6}>
                <VStack gap={2}>
                  <Text type="label" weight="semibold" className={styles.kicker}>
                    <Thai>ชำระเงิน</Thai> · <Text as="span" type="inherit" className={styles.tracked}>Checkout</Text>
                  </Text>
                  <Heading level={1} type="display-2">
                    Checkout
                  </Heading>
                  <Text color="secondary">
                    We ship to the United States and Canada only. Orders arrive within {DELIVERY_MAX_DAYS} days of
                    ordering. Your receipt goes to the email below.
                  </Text>
                  <Text type="supporting" color="secondary">
                    Questions?{" "}
                    <Link href={`mailto:${CONTACT_EMAIL}`} hasUnderline color="secondary" type="supporting">
                      {CONTACT_EMAIL}
                    </Link>
                  </Text>
                </VStack>

                <Stack direction={isMobile ? "vertical" : "horizontal"} gap={8} vAlign="start">
                  {isMobile ? summary : null}
                  <StackItem size="fill" style={isMobile ? undefined : formColumn}>
                    <form id="shipping-form" noValidate onSubmit={onSubmit}>
                      <VStack gap={8}>
                        <VStack gap={4}>
                          <Heading level={2}>Contact</Heading>
                          <FormLayout defaultOptionality="required">
                            <TextInput
                              label="Email"
                              type="email"
                              autoComplete="email"
                              inputMode="email"
                              placeholder="you@example.com"
                              {...field("email")}
                            />
                          </FormLayout>
                        </VStack>

                        <VStack gap={4}>
                          <Heading level={2}>Shipping address</Heading>
                          <Text type="supporting" color="secondary">
                            United States and Canada only.
                          </Text>
                          <FormLayout defaultOptionality="required">
                            <TextInput label="Full name" autoComplete="name" {...field("name")} />
                            <TextInput label="Address" autoComplete="address-line1" {...field("line1")} />
                            <TextInput label="Apartment, suite" autoComplete="address-line2" isOptional {...field("line2")} />
                            <TextInput label="City" autoComplete="address-level2" {...field("city")} />
                            <Grid columns={2} gap={3}>
                              <TextInput label="State / region" autoComplete="address-level1" {...field("region")} />
                              <TextInput label="Postal code" autoComplete="postal-code" {...field("postalCode")} />
                            </Grid>
                            <Selector
                              label="Country"
                              options={COUNTRIES.map(country => ({ value: country.value, label: country.label }))}
                              value={address.country}
                              onChange={value => {
                                if (value) updateAddress({ country: value as CountryCode });
                              }}
                              status={errors.country ? { type: "error", message: errors.country } : undefined}
                            />
                          </FormLayout>
                        </VStack>

                        <VStack gap={4}>
                          <Heading level={2}>Delivery</Heading>
                          <HStack justify="between" vAlign="center" gap={3}>
                            <VStack gap={1}>
                              <Text weight="semibold">{shippingMethodFor(shippingMethod).label}</Text>
                              <Text type="supporting" color="secondary">
                                {shippingMethodFor(shippingMethod).description} · sized to your prints
                              </Text>
                            </VStack>
                            <Text weight="semibold" hasTabularNumbers>
                              {formatPrice(totals.shipping)}
                            </Text>
                          </HStack>
                        </VStack>

                        <VStack gap={4}>
                          <Heading level={2}>Payment</Heading>
                          <Divider />
                          <HStack justify="between" vAlign="center">
                            <Text type="large" weight="bold">
                              Total
                            </Text>
                            <Text type="large" weight="bold" hasTabularNumbers>
                              {formatPrice(totals.total)}
                            </Text>
                          </HStack>
                          {paymentError ? (
                            <Banner status="error" title="Payment didn't go through" description={paymentError} />
                          ) : null}
                          {payment}
                        </VStack>
                      </VStack>
                    </form>
                  </StackItem>
                  {isMobile ? null : (
                    <StackItem size="fill" style={summaryColumn}>
                      {summary}
                    </StackItem>
                  )}
                </Stack>
              </VStack>
            </Section>
          </Center>
        </LayoutContent>
      }
    />
  );
}

type PaymentState = "idle" | "processing" | "succeeded" | "failed";

export function CheckoutView() {
  const router = useRouter();
  const showToast = useToast();
  const { isReady, lines, clearBag, offerClaim, setOfferClaim } = useShop();
  const [address, setAddress] = useState<ShippingAddress>(EMPTY_ADDRESS);
  const shippingMethod: ShippingMethodId = "standard";
  const [attempts, setAttempts] = useState(0);
  const [paymentState, setPaymentState] = useState<PaymentState>("idle");
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const beganCheckout = useRef(false);
  const formStarted = useRef(false);
  const shippedInfo = useRef(false);
  const paymentInfo = useRef(false);

  const activeOffer = address.country === "US" ? offerClaim : null;
  const totals = priceOrder(lines, shippingMethod, { country: address.country, offer: activeOffer });
  const problems = addressProblems(address);
  const offerId =
    activeOffer?.campaignId === "lander_collection"
      ? activeOffer.landerSlug
      : activeOffer?.campaignId;

  useEffect(() => {
    if (!isReady || lines.length === 0 || beganCheckout.current) return;
    beganCheckout.current = true;
    markBeganCheckout();
    trackBeginCheckout(totals, { offerId });
  }, [isReady, lines, totals, offerId]);

  const handleFormStart = () => {
    if (formStarted.current || lines.length === 0) return;
    formStarted.current = true;
    trackCheckoutFormStart(totals, { offerId });
  };

  useEffect(() => {
    if (shippedInfo.current || Object.keys(problems).length > 0 || lines.length === 0) return;
    shippedInfo.current = true;
    trackAddShippingInfo(totals, { offerId });
  }, [problems, totals, lines.length, offerId]);

  useEffect(() => {
    if (attempts === 0) return;
    document.querySelector<HTMLElement>('#shipping-form [aria-invalid="true"]')?.focus();
  }, [attempts]);

  // The wallet sheet only opens once the shipping form is complete.
  const canPay = () => {
    setAttempts(count => count + 1);
    if (Object.keys(problems).length > 0) {
      showToast({ body: "Add the missing shipping details first.", uniqueID: "checkout-missing" });
      return false;
    }
    setPaymentError(null);
    if (!paymentInfo.current) {
      paymentInfo.current = true;
      trackAddPaymentInfo(totals, { offerId });
    }
    return true;
  };

  const revealErrors = (event: FormEvent) => {
    event.preventDefault();
    setAttempts(count => count + 1);
  };

  const handlePaid = (order: Order) => {
    trackPurchase(order, { offerId });
    saveLastOrder(order);
    if (order.offerCampaignId) markOfferRedeemed(order.offerCampaignId);
    setOfferClaim(null);
    setPaymentState("succeeded");
    window.setTimeout(() => {
      clearBag();
      router.push("/checkout/confirmation");
    }, RECEIPT_DELAY_MS);
  };

  const handleError = (message: string) => {
    setPaymentState("failed");
    setPaymentError(message);
    trackCheckoutError(message, { offerId });
  };

  const payment = (
    <ApplePayCheckout
      payload={{ lines, shippingMethod, address, offer: activeOffer }}
      totals={totals}
      canPay={canPay}
      onPaid={handlePaid}
      onError={handleError}
      onProcessingChange={isProcessing => setPaymentState(isProcessing ? "processing" : "idle")}
    />
  );

  let body;
  if (!isReady || paymentState === "succeeded") {
    body = (
      <Center axis="both" minHeight="60vh">
        <Spinner size="lg" label={paymentState === "succeeded" ? "Opening your receipt…" : "Loading your bag…"} />
      </Center>
    );
  } else if (lines.length === 0) {
    body = (
      <Center axis="both" minHeight="60vh">
        <EmptyState
          icon={<Icon icon={ShoppingBagIcon} size="lg" />}
          title="Your bag is empty"
          description="Add a card or two, then come back to check out."
          actions={<Button label="Browse the cards" variant="primary" href="/#cards" />}
        />
      </Center>
    );
  } else {
    body = (
      <CheckoutForm
        address={address}
        setAddress={setAddress}
        errors={attempts > 0 ? problems : {}}
        shippingMethod={shippingMethod}
        totals={totals}
        onSubmit={revealErrors}
        onFormStart={handleFormStart}
        payment={payment}
        paymentError={paymentError}
      />
    );
  }

  return body;
}
