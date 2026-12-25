import type { Metadata } from "next";
import Link from "next/link";
import { REGIONS, getSettings, payMethods, payText, peso, regionDays, regionFee } from "@/lib/shop";

export const metadata: Metadata = {
  title: "Shipping, returns and payment",
  description: "How payment, shipping, pre-orders, cancellations and returns work at AV Fragrance.",
  alternates: { canonical: "/policies" },
};

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 pt-8" style={{ borderTop: "1px solid var(--line)" }}>
      <h2 className="serif text-[34px] font-semibold mb-3">{title}</h2>
      <ul className="flex flex-col gap-2.5 text-[16px] leading-[1.7] sub list-disc pl-5 m-0">{children}</ul>
    </section>
  );
}

// Text approved by Shon (Dec 2026). Payment methods, delivery fees and days per region, and pre-order hold days come from AV-AR Shop settings.
export default async function Policies() {
  const s = await getSettings();
  const methods = payMethods(s);
  const hold = Number(s.preorder_hold_days) > 0 ? Number(s.preorder_hold_days) : 7;
  const refundTo = methods.length === 2 ? "your GCash or bank account" : methods[0] === "Bank transfer" ? "your bank account" : "your GCash";
  const nav = [["payment", "Payment"], ["shipping", "Shipping"], ["preorders", "Pre-orders"], ["cancellations", "Cancellations"], ["returns", "Returns and refunds"], ["contact", "Questions"]];
  return (
    <div className="wrap max-w-[820px] pt-10 pb-16">
      <div className="eyebrow">Shop policies</div>
      <h1 className="serif mt-3 mb-4 font-semibold leading-none" style={{ fontSize: "clamp(40px, 6vw, 58px)" }}>Shipping, returns and payment</h1>
      <p className="sub text-[16px] mb-6">Everything you need to know before you order from AV Fragrance.</p>
      <nav aria-label="On this page" className="flex flex-wrap gap-2 mb-8">
        {nav.map(([id, label]) => <a key={id} href={`#${id}`} className="btn-ghost !min-h-[40px] !px-4 text-sm no-underline">{label}</a>)}
      </nav>

      <div className="flex flex-col gap-8">
        <Part id="payment" title="Payment">
          <li>We accept {payText(s)}. Pay the full amount at checkout, then enter the reference number and upload a screenshot of your payment.</li>
          <li>Your order shows &ldquo;Awaiting payment check&rdquo; until we verify the payment. We&apos;ll confirm by text or email before we ship.</li>
          <li>We will never ask for your GCash MPIN or OTP.</li>
        </Part>

        <Part id="shipping" title="Shipping">
          <li>We ship nationwide. The delivery fee depends on your region and is added at checkout when you pick your province:</li>
          <li className="list-none -ml-5">
            <table className="w-full text-[15px] border-collapse">
              <thead><tr className="text-left"><th className="py-1.5 font-semibold">Region</th><th className="py-1.5 font-semibold">Delivery fee</th><th className="py-1.5 font-semibold">Arrives after we confirm your payment</th></tr></thead>
              <tbody>
                {REGIONS.map((r) => (
                  <tr key={r} style={{ borderTop: "1px solid var(--line)" }}>
                    <td className="py-1.5">{r}</td><td className="py-1.5">{regionFee(s, r) ? peso(regionFee(s, r)) : "Free"}</td><td className="py-1.5">{regionDays(s, r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </li>
          {s.free_shipping_min ? <li>Delivery is free anywhere on orders of {peso(s.free_shipping_min)} or more.</li> : null}
          <li>We&apos;ll text or email you when your order ships.</li>
        </Part>

        <Part id="preorders" title="Pre-orders">
          <li>Pre-ordering a sold-out scent is free. We&apos;ll email and text you when it&apos;s back, then hold your bottles for {hold} days. After that, they go back on sale.</li>
        </Part>

        <Part id="cancellations" title="Cancellations">
          <li>You can cancel any time before we ship and get a full refund.</li>
          <li>Once an order has shipped, it can&apos;t be cancelled.</li>
        </Part>

        <Part id="returns" title="Returns and refunds">
          <li>Perfume is a personal care item, so we can&apos;t take back opened bottles or change-of-mind returns.</li>
          <li>If your bottle arrives broken, leaking or wrong, message us within 48 hours of delivery with a photo or an unboxing video. We&apos;ll replace it or refund you in full, and we&apos;ll pay the shipping.</li>
          <li>Refunds go back to {refundTo} within 3 working days after we approve them.</li>
        </Part>

        <section id="contact" className="scroll-mt-6 pt-8" style={{ borderTop: "1px solid var(--line)" }}>
          <h2 className="serif text-[34px] font-semibold mb-3">Questions?</h2>
          <p className="sub text-[16px] mb-4">We&apos;re happy to help with your order or a scent.</p>
          <div className="flex flex-col gap-2.5 text-[16px]">
            {s.contact_email && <div><span className="sub">Email:</span> <a href={`mailto:${s.contact_email}`}>{s.contact_email}</a></div>}
            {s.contact_mobile && <div><span className="sub">Mobile:</span> <a href={`tel:${s.contact_mobile.replace(/\s/g, "")}`}>{s.contact_mobile}</a></div>}
            <div className="flex flex-wrap gap-2.5 mt-2">
              {s.facebook_url && <a href={s.facebook_url} target="_blank" rel="noopener noreferrer" className="btn !min-h-[46px]">Message us on Facebook</a>}
              <Link href="/about#contact" className="btn-ghost !min-h-[46px]">Send us a message</Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
