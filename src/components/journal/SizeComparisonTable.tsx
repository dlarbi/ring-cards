"use client";

import { Table } from "@astryxdesign/core/Table";
import { sizeComparisonRows, type SizeComparisonRow } from "@/data/collections";
import { formatPrice } from "@/data/posters";

const columns = [
  {
    key: "label",
    header: "Size",
    renderCell: (row: SizeComparisonRow) => row.label,
  },
  {
    key: "metric",
    header: "cm",
    renderCell: (row: SizeComparisonRow) => row.metric,
  },
  {
    key: "imperial",
    header: "inches",
    renderCell: (row: SizeComparisonRow) => row.imperial,
  },
  {
    key: "unframedFrom",
    header: "Unframed from",
    align: "end" as const,
    renderCell: (row: SizeComparisonRow) => formatPrice(row.unframedFrom),
  },
  {
    key: "framedFrom",
    header: "Framed from",
    align: "end" as const,
    renderCell: (row: SizeComparisonRow) => formatPrice(row.framedFrom),
  },
  {
    key: "shipping",
    header: "Shipping",
    align: "end" as const,
    renderCell: (row: SizeComparisonRow) => formatPrice(row.shipping),
  },
];

export function SizeComparisonTable() {
  return <Table data={[...sizeComparisonRows()]} columns={columns} idKey="id" density="compact" dividers="rows" />;
}
