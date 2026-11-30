"use client";

import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import {
  FINISHES,
  FRAMES,
  SIZES,
  formatPrice,
  priceFor,
  type FinishId,
  type FrameId,
  type SizeId,
} from "@/data/posters";
import { QuantityStepper } from "./QuantityStepper";

type SizePickerProps = {
  posterTitle: string;
  sizeId: SizeId;
  onSizeChange: (sizeId: SizeId) => void;
  finishId: FinishId;
  onFinishChange: (finishId: FinishId) => void;
  frameId: FrameId;
  onFrameChange: (frameId: FrameId) => void;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
};

export function SizePicker({
  posterTitle,
  sizeId,
  onSizeChange,
  finishId,
  onFinishChange,
  frameId,
  onFrameChange,
  quantity,
  onQuantityChange,
}: SizePickerProps) {
  const priceText = (amount: number) => (
    <Text weight="semibold" hasTabularNumbers>
      {formatPrice(amount)}
    </Text>
  );

  return (
    <VStack gap={5}>
      <RadioList label="Size" value={sizeId} onChange={value => onSizeChange(value as SizeId)}>
        {SIZES.map(option => (
          <RadioListItem
            key={option.id}
            value={option.id}
            label={option.label}
            description={`${option.metric} · ${option.imperial}`}
            endContent={priceText(priceFor(option.id, finishId, frameId))}
          />
        ))}
      </RadioList>

      <RadioList label="Finish" value={finishId} onChange={value => onFinishChange(value as FinishId)}>
        {FINISHES.map(option => (
          <RadioListItem
            key={option.id}
            value={option.id}
            label={option.label}
            description={option.description}
            endContent={priceText(priceFor(sizeId, option.id, frameId))}
          />
        ))}
      </RadioList>

      <RadioList label="Framing" value={frameId} onChange={value => onFrameChange(value as FrameId)}>
        {FRAMES.map(option => (
          <RadioListItem
            key={option.id}
            value={option.id}
            label={option.label}
            description={option.description}
            endContent={priceText(priceFor(sizeId, finishId, option.id))}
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
