import type { Metadata } from "next";
import Link from "next/link";
import { Clock } from "lucide-react";
import { getSettings, isToken, peso } from "@/lib/shop";

export const metadata: Metadata = { title: "Order received", robots: { index: false } };

// Shown after checkout. It does NOT say "paid": you confirm every payment in AV-AR first.
export default async function OrderReceived({ searchParams }: { searchParams: { no?: string; total?: string; pay?: string; t?: string } }) {
  const s = await getSettings();
  const no = /^\d{1,9}$/.test(searchParams.no ?? "") ? searchParams.no : null;
  const total = Number(searchParams.total);
  const pay = searchParams.pay === "Bank transfer" ? "bank transfer" : "GCash";
  const token = isToken(searchParams.t ?? "") ? searchParams.t : null;
  return (
    <div className="wrap max-w-[680px] py-20 text-center">
      <div className="w-[72px] h-[72px] rounded-full mx-auto flex items-center justify-center" style={{ background: "var(--soft)", border: "1.5px solid var(--gold)" }}><Clock size={30} /></div>
      <h1 className="serif text-[48px] font-semibold mt-6 mb-2 leading-tight">{no ? `Order #${no} received` : "Order received"}</h1>
      <p className="text-base leading-[1.7] sub">
        Status: <b style={{ color: "var(--tx)" }}>Awaiting payment check.</b> We&apos;ll verify your {pay} payment{Number.isFinite(total) && total > 0 ? ` of ${peso(total)}` : ""} and the receipt you uploaded, then confirm by text or email before we ship.
        Your order is not paid until we confirm it.
      </p>
      {no && <p className="text-sm sub mt-4">Please keep your order number: <b style={{ color: "var(--tx)" }}>#{no}</b>.</p>}
      {token && <p className="text-sm sub mt-2">You can check your order any time on <Link href={`/order/${token}`} className="gold font-semibold">your order page</Link>. Save or bookmark it: the link is private to you.</p>}
      {(s.contact_mobile || s.contact_email) && <p className="text-sm sub mt-2">Questions? {[s.contact_mobile, s.contact_email].filter(Boolean).join(" · ")}</p>}
      <Link href="/" className="btn mt-8">Back to the shop</Link>
    </div>
  );
}
