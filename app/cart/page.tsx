import type { Metadata } from "next";
import Checkout from "@/components/Checkout";
import { getProvinces, getSettings } from "@/lib/shop";

export const metadata: Metadata = { title: "Your cart and checkout", robots: { index: false } };
export const dynamic = "force-dynamic"; // always the latest shipping fee and payment details

export default async function CartPage() {
  const [s, provinces] = await Promise.all([getSettings(), getProvinces()]);
  return <Checkout s={s} provinces={provinces} />;
}
