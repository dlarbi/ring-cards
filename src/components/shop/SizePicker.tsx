"use client";

import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { SIZES, formatPrice, type SizeId } from "@/data/posters";
import { QuantityStepper } from "./QuantityStepper";

type SizePickerProps = {
  posterTitle: string;
  sizeId: SizeId;
  onSizeChange: (sizeId: SizeId) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
};

export function SizePicker({ posterTitle, sizeId, onSizeChange, quantity, onQuantityChange }: SizePickerProps) {
  return (
    <VStack gap={5}>
      <RadioList label="Size" value={sizeId} onChange={value => onSizeChange(value as SizeId)}>
        {SIZES.map(option => (
          <RadioListItem
            key={option.id}
            value={option.id}
            label={option.label}
            description={`${option.metric} · ${option.imperial}`}
            endContent={
              <Text weight="semibold" hasTabularNumbers>
                {formatPrice(option.price)}
              </Text>
            }
          />
        ))}
      </RadioList>
      <HStack justify="between" vAlign="center">
        <Text weight="semibold">Quantity</Text>
        <QuantityStepper value={quantity} onChange={onQuantityChange} label={`Quantity of ${posterTitle}`} />
      </HStack>
    </VStack>
  );
}
