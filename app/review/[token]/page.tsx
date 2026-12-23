import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReviewForm from "@/components/ReviewForm";

// The buyer's private review page, opened from your "Ask for review" email or text (AV-AR stage25).
export const metadata: Metadata = { title: "Review your order", robots: { index: false, follow: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ReviewPage({ params }: { params: { token: string } }) {
  if (!UUID.test(params.token)) notFound();
  return <div className="wrap max-w-[720px] pt-8 pb-20"><ReviewForm token={params.token} /></div>;
}
