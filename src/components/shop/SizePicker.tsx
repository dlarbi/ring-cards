"use client";

import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { isFreeUsShipping } from "@/data/checkout";
import {
  CATALOG_FRAMES,
  FINISHES,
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

function shippingNote(sizeId: SizeId, frameId: FrameId): string {
  return isFreeUsShipping(sizeId, frameId) ? "free US shipping" : "plus shipping";
}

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
      <Text type="supporting" color="secondary" textWrap="pretty">
        Prices below are print only. Shipping is added in the bag and at checkout. A4 unframed includes free
        standard US shipping; framed prints and larger sizes add shipping at checkout.
      </Text>

      <RadioList label="Size" value={sizeId} onChange={value => onSizeChange(value as SizeId)}>
        {SIZES.map(option => (
          <RadioListItem
            key={option.id}
            value={option.id}
            label={option.label}
            description={`${option.metric} · ${option.imperial} · ${shippingNote(option.id, frameId)}`}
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
            description={`${option.description} · ${shippingNote(sizeId, frameId)}`}
            endContent={priceText(priceFor(sizeId, option.id, frameId))}
          />
        ))}
      </RadioList>

      <RadioList label="Framing" value={frameId} onChange={value => onFrameChange(value as FrameId)}>
        {CATALOG_FRAMES.map(option => (
          <RadioListItem
            key={option.id}
            value={option.id}
            label={option.label}
            description={`${option.description} · ${shippingNote(sizeId, option.id)}`}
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
