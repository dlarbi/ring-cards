"use client";

import type { CSSProperties, SVGProps } from "react";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Center } from "@astryxdesign/core/Center";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { CheckCircleIcon } from "@heroicons/react/24/solid";
import { countryLabel, shippingMethodFor, type ShippingAddress, type ShippingMethodId } from "@/data/checkout";
import { formatPrice } from "@/data/posters";

export const DEMO_CARD = "Demo card •••• 4242";

export function AppleLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

// Apple Pay's brand button is black with a white mark in sentence case, whatever the theme's buttons do.
const applePayStyle: CSSProperties = {
  backgroundColor: "var(--color-background-inverted)",
  borderColor: "var(--color-background-inverted)",
  color: "var(--color-on-dark)",
  textTransform: "none",
  letterSpacing: "normal",
};

type ApplePayButtonProps = {
  label: string;
  text?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  isLoading?: boolean;
};

export function ApplePayButton({ label, text = "Pay", type = "button", onClick, isLoading }: ApplePayButtonProps) {
  return (
    <Button
      label={label}
      type={type}
      variant="primary"
      size="lg"
      width="100%"
      icon={<Icon icon={AppleLogo} color="inherit" />}
      isLoading={isLoading}
      onClick={onClick}
      style={applePayStyle}>
      {text}
    </Button>
  );
}

export type PaymentState = "idle" | "processing" | "succeeded" | "failed";

type ApplePaySheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  address: ShippingAddress;
  shippingMethod: ShippingMethodId;
  total: number;
  state: PaymentState;
  error: string | null;
  onPay: () => void;
};

/** Stands in for the Apple Pay payment sheet: same facts, a simulated authorisation. */
export function ApplePaySheet({ isOpen, onOpenChange, address, shippingMethod, total, state, error, onPay }: ApplePaySheetProps) {
  const method = shippingMethodFor(shippingMethod);
  const isBusy = state === "processing" || state === "succeeded";

  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={next => {
        if (!isBusy) onOpenChange(next);
      }}
      label="Apple Pay (demo)"
      padding={5}>
      {state === "succeeded" ? (
        <Center axis="both" minHeight={280}>
          <VStack gap={3} hAlign="center">
            <Icon icon={CheckCircleIcon} size="lg" color="success" />
            <Text type="large" weight="bold">
              Done
            </Text>
            <Text color="secondary">Opening your receipt…</Text>
          </VStack>
        </Center>
      ) : (
        <VStack gap={5}>
          <HStack justify="between" vAlign="center">
            <HStack gap={1} vAlign="center">
              <Icon icon={AppleLogo} size="lg" />
              <Text type="large" weight="bold">
                Pay
              </Text>
              <Text type="supporting" color="secondary">
                · demo wallet
              </Text>
            </HStack>
            <IconButton
              label="Cancel Apple Pay"
              icon={<Icon icon="close" />}
              variant="ghost"
              isDisabled={isBusy}
              onClick={() => onOpenChange(false)}
            />
          </HStack>

          <MetadataList>
            <MetadataListItem label="Card">{DEMO_CARD}</MetadataListItem>
            <MetadataListItem label="Ship to">
              {address.name}, {address.line1}
              {address.line2 ? `, ${address.line2}` : ""}, {address.city} {address.postalCode}, {countryLabel(address.country)}
            </MetadataListItem>
            <MetadataListItem label="Delivery">
              {method.label} · {formatPrice(method.price)}
            </MetadataListItem>
            <MetadataListItem label="Contact">{address.email}</MetadataListItem>
          </MetadataList>

          <Divider />

          <HStack justify="between" vAlign="center">
            <Text weight="bold">Pay Ring Cards</Text>
            <Text type="large" weight="bold" hasTabularNumbers>
              {formatPrice(total)}
            </Text>
          </HStack>

          {state === "failed" && error ? (
            <Banner status="error" title="Payment didn't go through" description={error} />
          ) : null}

          <VStack gap={2}>
            <ApplePayButton
              label={`Confirm ${formatPrice(total)} with Apple Pay (simulated)`}
              text={`Pay ${formatPrice(total)}`}
              isLoading={state === "processing"}
              onClick={onPay}
            />
            <Text type="supporting" color="secondary">
              Simulated — no card is charged and nothing ships.
            </Text>
          </VStack>
        </VStack>
      )}
    </BottomSheet>
  );
}
