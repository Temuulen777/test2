import type { Metadata } from "next";
import { OrderStatus } from "@/components/order-status";

export const metadata: Metadata = { title: "Coffee Namu", robots: { index: false } };

export default function OrderPage() {
  return <OrderStatus />;
}
