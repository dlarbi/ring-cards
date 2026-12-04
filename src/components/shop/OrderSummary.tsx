import Image from "next/image";
import { HStack, VStack } from "@astryxdesign/core/Layout";
import { Text } from "@astryxdesign/core/Text";
import { Divider } from "@astryxdesign/core/Divider";
import { List, ListItem } from "@astryxdesign/core/List";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import type { OrderTotals } from "@/data/checkout";
import { formatPrice, posterFor, posterRatio } from "@/data/posters";

function TotalRow({ label, amount }: { label: string; amount: number }) {
  return (
    <HStack justify="between" vAlign="center" gap={3}>
      <Text color="secondary">{label}</Text>
      <Text hasTabularNumbers>{formatPrice(amount)}</Text>
    </HStack>
  );
}

export function OrderSummary({ totals, shippingLabel }: { totals: OrderTotals; shippingLabel: string }) {
  return (
    <VStack gap={4}>
      <List hasDividers edge="flush">
        {totals.lines.map(line => {
          const poster = posterFor(line.posterId);
          const rowKey = `${line.posterId}-${line.sizeId}-${line.finishId}-${line.frameId}`;
          return (
            <ListItem
              key={rowKey}
              itemKey={rowKey}
              align="start"
              startContent={
                poster ? (
                  <VStack width={48}>
                    <AspectRatio ratio={posterRatio(poster)} fit="cover">
                      <Image src={poster.image} alt="" fill sizes="48px" />
                    </AspectRatio>
                  </VStack>
                ) : undefined
              }
              label={line.title}
              description={
                <Text type="supporting" color="secondary">
                  {line.sizeLabel} · {line.finishLabel} · {line.frameLabel} · {line.quantity} ×{" "}
                  {formatPrice(line.unitPrice)}
                </Text>
              }
              endContent={
                <Text weight="semibold" hasTabularNumbers>
                  {formatPrice(line.unitPrice * line.quantity)}
                </Text>
              }
            />
          );
        })}
      </List>
      <Divider />
      <VStack gap={2}>
        <TotalRow
          label={`Subtotal · ${totals.itemCount} ${totals.itemCount === 1 ? "print" : "prints"}`}
          amount={totals.subtotal}
        />
        {totals.discount > 0 ? (
          <HStack justify="between" vAlign="center" gap={3}>
            <Text color="secondary">Offer</Text>
            <Text hasTabularNumbers>−{formatPrice(totals.discount)}</Text>
          </HStack>
        ) : null}
        <TotalRow label={`Shipping · ${shippingLabel}`} amount={totals.shipping} />
        {totals.handling > 0 ? <TotalRow label="Framing & handling" amount={totals.handling} /> : null}
      </VStack>
      <Divider />
      <HStack justify="between" vAlign="center">
        <Text type="large" weight="bold">
          Total
        </Text>
        <Text type="large" weight="bold" hasTabularNumbers>
          {formatPrice(totals.total)}
        </Text>
      </HStack>
    </VStack>
  );
}
