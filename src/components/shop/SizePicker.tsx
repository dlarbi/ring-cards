"use client";

import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { deliveredPrice } from "@/data/checkout";
import {
  FINISHES,
  FRAMES,
  SIZES,
  formatPrice,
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

/** US delivered total for one unit: print + shipping from checkout. */
function usDelivered(sizeId: SizeId, finishId: FinishId, frameId: FrameId) {
  return deliveredPrice(sizeId, finishId, frameId, 1, "US");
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
        Prices below are US delivered totals (print + shipping). A4 and 13 × 19″ include free standard US shipping.
      </Text>

      <RadioList label="Size" value={sizeId} onChange={value => onSizeChange(value as SizeId)}>
        {SIZES.map(option => {
          const delivered = usDelivered(option.id, finishId, frameId);
          return (
            <RadioListItem
              key={option.id}
              value={option.id}
              label={option.label}
              description={
                delivered.shipping === 0
                  ? `${option.metric} · ${option.imperial} · free US ship`
                  : `${option.metric} · ${option.imperial} · print ${formatPrice(delivered.print)} · ship ${formatPrice(delivered.shipping)}`
              }
              endContent={priceText(delivered.total)}
            />
          );
        })}
      </RadioList>

      <RadioList label="Finish" value={finishId} onChange={value => onFinishChange(value as FinishId)}>
        {FINISHES.map(option => {
          const delivered = usDelivered(sizeId, option.id, frameId);
          return (
            <RadioListItem
              key={option.id}
              value={option.id}
              label={option.label}
              description={
                delivered.shipping === 0
                  ? option.description
                  : `${option.description} · print ${formatPrice(delivered.print)}`
              }
              endContent={priceText(delivered.total)}
            />
          );
        })}
      </RadioList>

      <RadioList label="Framing" value={frameId} onChange={value => onFrameChange(value as FrameId)}>
        {FRAMES.map(option => {
          const delivered = usDelivered(sizeId, finishId, option.id);
          return (
            <RadioListItem
              key={option.id}
              value={option.id}
              label={option.label}
              description={
                delivered.shipping === 0
                  ? option.description
                  : `${option.description} · print ${formatPrice(delivered.print)}`
              }
              endContent={priceText(delivered.total)}
            />
          );
        })}
      </RadioList>

      <HStack justify="between" vAlign="center">
        <Text weight="semibold">Quantity</Text>
        <QuantityStepper value={quantity} onChange={onQuantityChange} label={`Quantity of ${posterTitle}`} />
      </HStack>
    </VStack>
  );
}
