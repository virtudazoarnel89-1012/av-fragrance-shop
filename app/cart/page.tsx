import type { Metadata } from "next";
import Checkout from "@/components/Checkout";
import { getSettings } from "@/lib/shop";

export const metadata: Metadata = { title: "Your cart and checkout", robots: { index: false } };
export const dynamic = "force-dynamic"; // always the latest shipping fee and payment details

export default async function CartPage() {
  return <Checkout s={await getSettings()} />;
}
