"use client";

import { useEffect, useRef, useState } from "react";
import { HStack, Layout, LayoutContent, VStack } from "@astryxdesign/core/Layout";
import { Center } from "@astryxdesign/core/Center";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Spinner } from "@astryxdesign/core/Spinner";
import { CheckBadgeIcon } from "@heroicons/react/24/solid";
import { ReceiptPercentIcon } from "@heroicons/react/24/outline";
import { trackPurchase } from "@/lib/analytics";
import { countryLabel, shippingMethodFor, type Order } from "@/data/checkout";
import { formatPrice } from "@/data/posters";
import { OrderSummary } from "./OrderSummary";
import { useShop } from "./ShopProvider";
import { clearPendingCheckout, finalizeOrder, readPendingCheckout } from "./pay";
import { saveLastOrder, useLastOrder } from "./lastOrder";
import { Thai } from "./Thai";
import styles from "./shop.module.css";

export function OrderConfirmation() {
  const stored = useLastOrder();
  const { clearBag } = useShop();
  const [recovered, setRecovered] = useState<Order | null>(null);
  const [isRecovering, setRecovering] = useState(false);
  const hasStarted = useRef(false);

  // If the wallet sent the shopper back via redirect, there's no stored receipt
  // yet: verify the PaymentIntent from the URL and build the order from it.
  useEffect(() => {
    if (stored || recovered || hasStarted.current) return;
    const params = new URLSearchParams(window.location.search);
    const paymentIntentId = params.get("payment_intent");
    const pending = readPendingCheckout();
    if (!paymentIntentId || params.get("redirect_status") !== "succeeded" || !pending) return;
    hasStarted.current = true;

    const recover = async () => {
      setRecovering(true);
      try {
        const order = await finalizeOrder(paymentIntentId, pending);
        trackPurchase(order);
        saveLastOrder(order);
        clearPendingCheckout();
        clearBag();
        setRecovered(order);
      } catch {
        // Verification failed; fall through to the empty state.
      } finally {
        setRecovering(false);
      }
    };

    void recover();
  }, [stored, recovered, clearBag]);

  const order = recovered ?? stored;

  if (order === undefined || isRecovering) {
    return (
      <Center axis="both" minHeight="60vh">
        <Spinner size="lg" label="Loading your receipt…" />
      </Center>
    );
  }

  if (order === null) {
    return (
      <Center axis="both" minHeight="60vh">
        <EmptyState
          icon={<Icon icon={ReceiptPercentIcon} size="lg" />}
          title="No recent order"
          description="Orders placed on this device show up here after checkout."
          actions={<Button label="Browse the cards" variant="primary" href="/#cards" />}
        />
      </Center>
    );
  }

  const method = shippingMethodFor(order.shippingMethod);
  const { address } = order;
  const firstName = address.name.split(/\s+/)[0];

  return (
    <Layout
      height="auto"
      contentWidth={720}
      content={
        <LayoutContent role="main" padding={4}>
          <VStack gap={6} paddingBlockEnd={6}>
            <VStack gap={3}>
              <HStack gap={2} vAlign="center">
                <Icon icon={CheckBadgeIcon} size="lg" color="success" />
                <Text type="label" weight="semibold" className={styles.kicker}>
                  <Thai>ขอบคุณ</Thai> · <Text as="span" type="inherit" className={styles.tracked}>Paid</Text>
                </Text>
              </HStack>
              <Heading level={1} type="display-2">
                Order {order.id}
              </Heading>
              <Text type="large" textWrap="pretty">
                Thanks, {firstName}. {order.payment.wallet} approved {formatPrice(order.total)}.
              </Text>
            </VStack>

            <Card padding={5}>
              <VStack gap={4}>
                <Heading level={2}>Your prints</Heading>
                <OrderSummary totals={order} shippingLabel={method.label} />
              </VStack>
            </Card>

            <Card padding={5} variant="muted">
              <MetadataList title={<Heading level={2}>Details</Heading>}>
                <MetadataListItem label="Ship to">
                  {address.name}, {address.line1}
                  {address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.region} {address.postalCode},{" "}
                  {countryLabel(address.country)}
                </MetadataListItem>
                <MetadataListItem label="Delivery">
                  {method.label} · {method.description}
                </MetadataListItem>
                <MetadataListItem label="Receipt">{address.email}</MetadataListItem>
                <MetadataListItem label="Paid with">
                  {order.payment.wallet}
                  {order.payment.last4 ? ` · ${order.payment.brand} •••• ${order.payment.last4}` : ""}
                </MetadataListItem>
              </MetadataList>
            </Card>

            <HStack gap={3} wrap="wrap">
              <Button label="Back to the cards" variant="primary" size="lg" href="/#cards" />
            </HStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
