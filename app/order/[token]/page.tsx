import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Package, Truck, XCircle, Ban } from "lucide-react";
import { getOrderInfo, getSettings, peso, type OrderInfo } from "@/lib/shop";
import NewReceipt from "@/components/NewReceipt";

// The customer's own order page, opened by the private link in our email or text (AV-AR stage27).
// It shows only what they need: no address, mobile or email, and only their first name.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

const when = (iso: string) => new Date(iso).toLocaleString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

function Steps({ o }: { o: OrderInfo }) {
  const steps: { label: string; at: string | null; done: boolean }[] = [
    { label: "Order placed", at: o.created_at, done: true },
    { label: "Payment confirmed", at: o.paid_at, done: !!o.paid_at },
    { label: "Shipped", at: o.shipped_at, done: !!o.shipped_at },
    { label: "Received", at: o.completed_at, done: !!o.completed_at },
  ];
  return (
    <ol className="flex flex-col gap-3 m-0 p-0 list-none">
      {steps.map((s) => (
        <li key={s.label} className="flex items-center gap-3">
          <span className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ background: s.done ? "var(--gold)" : "transparent", border: "1.5px solid var(--gold)" }}>
            {s.done && <CheckCircle2 size={14} color="#111" />}
          </span>
          <span className={s.done ? "font-semibold" : "sub"}>{s.label}</span>
          {s.at && s.done && <span className="text-sm sub ml-auto">{when(s.at)}</span>}
        </li>
      ))}
    </ol>
  );
}

export default async function OrderPage({ params }: { params: { token: string } }) {
  const [o, s] = await Promise.all([getOrderInfo(params.token), getSettings()]);
  if (!o) notFound();
  const contact = [s.contact_mobile, s.contact_email].filter(Boolean).join(" · ");
  const head = {
    "Awaiting payment check": { Icon: Clock, title: "We're checking your payment", text: o.resubmitted_at ? "Thank you for the new receipt. We'll check it and confirm by text or email." : "We'll check your payment and the receipt you uploaded, then confirm by text or email before we ship." },
    "Payment rejected": { Icon: XCircle, title: "We couldn't confirm your payment", text: "Your order is on hold until we can confirm the payment." },
    Paid: { Icon: Package, title: "Payment confirmed", text: "Thank you! We're packing your order." },
    Shipped: { Icon: Truck, title: "Your order is on its way", text: o.courier ? `Sent with ${o.courier}${o.tracking_no ? `, tracking no. ${o.tracking_no}` : ""}.` : "Your order has been sent." },
    Completed: { Icon: CheckCircle2, title: "Order received", text: "Thank you for choosing AV Fragrance!" },
    Cancelled: { Icon: Ban, title: "This order was cancelled", text: "If you have questions about it, please message us." },
  }[o.status];

  return (
    <div className="wrap max-w-[720px] pt-10 pb-16">
      {o.demo && <div className="box mb-5 text-sm" role="status" style={{ borderColor: "var(--gold)" }}>Sample page for checking the design. Sending a receipt is turned off here.</div>}
      <div className="eyebrow">Order #{o.order_no}</div>
      <div className="flex items-start gap-4 mt-3">
        <div className="w-[56px] h-[56px] rounded-full flex items-center justify-center shrink-0" style={{ background: "var(--soft)", border: "1.5px solid var(--gold)" }}><head.Icon size={26} /></div>
        <div>
          <h1 className="serif font-semibold leading-tight m-0" style={{ fontSize: "clamp(32px, 5vw, 44px)" }}>{head.title}</h1>
          <p className="sub mt-2 mb-0 leading-[1.7]">Hi {o.first_name}. {head.text}</p>
        </div>
      </div>

      {o.status === "Payment rejected" && (
        <section className="box mt-6" style={{ borderColor: "var(--bad)" }}>
          <h2 className="serif text-[28px] font-semibold m-0">What went wrong</h2>
          <p className="mt-2 mb-0 leading-[1.7]">
            {o.reject_reason ? <>We couldn&apos;t confirm your {o.payment_method} payment of <b>{peso(o.total)}</b>: <b>{o.reject_reason}</b>.</>
              : <>We couldn&apos;t confirm your {o.payment_method} payment of <b>{peso(o.total)}</b>.</>}
            {" "}The reference number you gave was <b>{o.reference_no}</b>.
          </p>
          <h3 className="text-base font-semibold mt-5 mb-2">How to fix it</h3>
          <ol className="sub leading-[1.7] pl-5 m-0 list-decimal">
            <li>Open your {o.payment_method === "GCash" ? "GCash app" : "bank app"} and find the payment for this order.</li>
            <li>Take a clear screenshot that shows the amount, reference number, date and who it was sent to.</li>
            <li>Send it below with the reference number exactly as it shows on the receipt.</li>
          </ol>
          <p className="text-sm sub mt-3 mb-0">Haven&apos;t paid yet? Send exactly <b style={{ color: "var(--tx)" }}>{peso(o.total)}</b>
            {o.payment_method === "GCash" && s.gcash_number ? <> by GCash to <b style={{ color: "var(--tx)" }}>{s.gcash_number}</b>{s.gcash_name ? ` (${s.gcash_name})` : ""}</> : null}, then send the receipt below.</p>
          <div className="mt-5">
            {o.tries_left > 0
              ? <NewReceipt token={o.demo ? null : params.token} triesLeft={o.tries_left} />
              : <p className="err m-0">You have sent 3 new receipts already. Please message us{contact ? ` at ${contact}` : ""} and we&apos;ll sort it out.</p>}
          </div>
        </section>
      )}

      {o.status !== "Payment rejected" && o.status !== "Cancelled" && <section className="box mt-6"><Steps o={o} /></section>}

      <section className="box mt-6" aria-label="Your order">
        {o.items.map((i) => (
          <div key={`${i.name}-${i.label}-${i.price}`} className="flex justify-between gap-3 py-2" style={{ borderBottom: "1px solid var(--line)" }}>
            <span>{i.name} <span className="sub">{i.label} × {i.qty}</span></span><b>{peso(i.line_total)}</b>
          </div>
        ))}
        <div className="flex justify-between py-1.5 mt-1 sub"><span>Subtotal</span><span>{peso(o.subtotal)}</span></div>
        <div className="flex justify-between py-1.5 sub"><span>Delivery</span><span>{o.shipping_fee ? peso(o.shipping_fee) : "Free"}</span></div>
        <div className="flex justify-between pt-2 text-lg font-bold"><span>Total</span><span>{peso(o.total)}</span></div>
        <div className="text-sm sub mt-3">Ordered {when(o.created_at)} · Paid by {o.payment_method}</div>
      </section>

      {contact && <p className="text-sm sub mt-6">Questions? {contact}</p>}
      <Link href="/" className="btn-ghost mt-4">Back to the shop</Link>
    </div>
  );
}
