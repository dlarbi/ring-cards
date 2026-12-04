"use client";

import { VStack } from "@astryxdesign/core/Layout";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Table } from "@astryxdesign/core/Table";
import { budgetOptionsUnder, type BudgetOption } from "@/data/collections";
import { formatPrice } from "@/data/posters";

const columns = [
  {
    key: "label",
    header: "Option",
    renderCell: (row: BudgetOption) => row.label,
  },
  {
    key: "print",
    header: "Print",
    align: "end" as const,
    renderCell: (row: BudgetOption) => formatPrice(row.print),
  },
  {
    key: "shipping",
    header: "Shipping",
    align: "end" as const,
    renderCell: (row: BudgetOption) => formatPrice(row.shipping),
  },
  {
    key: "total",
    header: "Total",
    align: "end" as const,
    renderCell: (row: BudgetOption) => formatPrice(row.total),
  },
];

export function BudgetPriceTables({ caps }: { caps: readonly number[] }) {
  return (
    <VStack gap={8}>
      {caps.map(cap => {
        const rows = budgetOptionsUnder(cap);
        return (
          <VStack key={cap} as="section" gap={3} aria-labelledby={`budget-under-${cap}`}>
            <Heading level={2} id={`budget-under-${cap}`} textWrap="balance">
              Under ${cap}
            </Heading>
            <Text color="secondary" textWrap="pretty">
              {rows.length === 1
                ? "One option stays under this total once shipping is added."
                : `${rows.length} options stay under this total once shipping is added.`}
            </Text>
            <Table data={[...rows]} columns={columns} idKey="id" density="compact" dividers="rows" />
          </VStack>
        );
      })}
    </VStack>
  );
}
