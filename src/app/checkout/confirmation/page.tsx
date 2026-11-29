import type { Metadata } from "next";
import { OrderConfirmation } from "@/components/shop/OrderConfirmation";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
};

export default function ConfirmationPage() {
  return <OrderConfirmation />;
}
