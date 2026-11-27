"use client";

import { HStack } from "@astryxdesign/core/Layout";
import { Center } from "@astryxdesign/core/Center";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { MinusIcon, PlusIcon } from "@heroicons/react/20/solid";
import { MAX_QUANTITY } from "./ShopProvider";

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "md";
};

/** Thumb-sized − / + controls; NumberInput hides its steppers under a finger. */
export function QuantityStepper({ value, onChange, label, size = "md" }: QuantityStepperProps) {
  return (
    <HStack gap={1} vAlign="center" role="group" aria-label={label}>
      <IconButton
        label={`Fewer — ${label}`}
        size={size}
        icon={<Icon icon={MinusIcon} />}
        isDisabled={value <= 1}
        onClick={() => onChange(value - 1)}
      />
      <Center width={36}>
        <Text weight="bold" hasTabularNumbers aria-live="polite">
          {value}
        </Text>
      </Center>
      <IconButton
        label={`More — ${label}`}
        size={size}
        icon={<Icon icon={PlusIcon} />}
        isDisabled={value >= MAX_QUANTITY}
        onClick={() => onChange(value + 1)}
      />
    </HStack>
  );
}
