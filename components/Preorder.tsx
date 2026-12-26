"use client";
// Free pre-order for a sold-out scent (AV-AR stage24). No payment: the customer joins a list,
// and the shop emails and texts them when it's back. Their bottles are then held for a few days.
import { useEffect, useState } from "react";
import { CLAIM_KEY, NO_PROMO, peso, promoFor, supabase, type Claim, type Product, type Promo, type Variant } from "@/lib/shop";
import { Check, Loader2 } from "lucide-react";

const FORM_KEY = "avf-checkout-details"; // same saved details as checkout
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The bottles held for this visitor, if they came from the shop's "it's back" message (?claim=…). */
export function useClaim(): Claim | null {
  const [claim, setClaim] = useState<Claim | null>(null);
  useEffect(() => {
    let token: string | null = null;
    try {
      const fromUrl = new URLSearchParams(window.location.search).get("claim");
      if (fromUrl && UUID.test(fromUrl)) { token = fromUrl; localStorage.setItem(CLAIM_KEY, fromUrl); }
      else token = localStorage.getItem(CLAIM_KEY);
    } catch {}
    if (!token || !UUID.test(token)) return;
    supabase().rpc("shop_claim_info", { p_token: token }).then(({ data, error }) => {
      if (error || !data) { try { localStorage.removeItem(CLAIM_KEY); } catch {} return; }
      setClaim({ token: token!, variant_id: data.variant_id, qty: Number(data.qty), hold_until: data.hold_until, first_name: data.first_name ?? "", promo_price: data.promo_price === null || data.promo_price === undefined ? null : Number(data.promo_price) });
    });
  }, []);
  return claim;
}

export const holdDate = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" });

type Form = { full_name: string; mobile: string; email: string };

export function PreorderForm({ p, v, promo = NO_PROMO }: { p: Product; v: Variant; promo?: Promo }) {
  const most = Math.max(1, Math.min(3, v.preorderLeft));
  const [f, setF] = useState<Form>({ full_name: "", mobile: "", email: "" });
  const [qty, setQty] = useState(1);
  const [errs, setErrs] = useState<Partial<Record<keyof Form, string>>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [done, setDone] = useState<{ no: number; kept: number | null } | null>(null);
  // the opening price is kept for this pre-order when enough opening-price bottles are left (AV-AR stage26)
  const op = promoFor(promo, v.price);

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem(FORM_KEY) ?? "null"); if (s) setF({ full_name: s.full_name ?? "", mobile: s.mobile ?? "", email: s.email ?? "" }); } catch {} }, []);
  useEffect(() => { setQty((q) => Math.min(q, most)); }, [most]);

  function check() {
    const e: typeof errs = {};
    if (f.full_name.trim().length < 2) e.full_name = "Please enter your full name.";
    if (!/^(09\d{9}|\+639\d{9})$/.test(f.mobile.replace(/[\s\-()]/g, ""))) e.mobile = "Use 11 digits, e.g. 0917 123 4567.";
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.email.trim())) e.email = "Please enter a valid email address.";
    return e;
  }

  async function send() {
    setFail(null);
    if (promo.previewOnly) return setFail("This is a preview of the opening price. Pre-orders are turned off here.");
    const e = check(); setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const { data, error } = await supabase().rpc("shop_place_preorder", { p: { ...f, variant_id: v.id, qty, promo_mode: "opening" } });
    setBusy(false);
    if (error) return setFail(error.message);
    try { const s = JSON.parse(localStorage.getItem(FORM_KEY) ?? "{}"); localStorage.setItem(FORM_KEY, JSON.stringify({ ...s, ...f })); } catch {}
    try { fetch("/api/notify", { method: "POST", keepalive: true }).catch(() => {}); } catch {}
    setDone({ no: data.preorder_no, kept: data.promo_price === null || data.promo_price === undefined ? null : Number(data.promo_price) });
  }

  if (done) return (
    <div className="box flex flex-col gap-2" role="status" style={{ borderColor: "var(--gold)" }}>
      <div className="flex items-center gap-2 font-bold"><Check size={18} className="gold" /> You&apos;re on the list (pre-order #{done.no})</div>
      <p className="text-sm sub m-0">We&apos;ll email <b style={{ color: "var(--tx)" }}>{f.email.trim()}</b> and text <b style={{ color: "var(--tx)" }}>{f.mobile.trim()}</b> as soon as {p.name} is back. Then you can order and pay the usual way. Pre-ordering is free.</p>
      {done.kept !== null && <p className="text-sm m-0 gold font-semibold">You keep the opening price of {peso(done.kept)} a bottle when you order with the link we send you.</p>}
    </div>
  );

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div>
      <label className="lbl" htmlFor={`po-${k}`}>{label}</label>
      <input id={`po-${k}`} className="fld" value={f[k]} onChange={(e) => setF((x) => ({ ...x, [k]: e.target.value }))} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `poe-${k}` : undefined} {...props} />
      {errs[k] && <div id={`poe-${k}`} className="err mt-1">{errs[k]}</div>}
    </div>
  );

  return (
    <section className="box flex flex-col gap-3.5" aria-labelledby="h-preorder" style={{ borderColor: "var(--gold)" }}>
      <div>
        <h2 id="h-preorder" className="text-lg font-semibold m-0">Pre-order {p.name} for free</h2>
        <p className="text-sm sub m-0 mt-1">No payment now. We&apos;ll email and text you when it&apos;s back, and hold your bottles for you for a few days so you can order first.</p>
      </div>
      {field("full_name", "Full name", { autoComplete: "name", maxLength: 120 })}
      <div className="grid sm:grid-cols-2 gap-3.5">
        {field("mobile", "Mobile number", { autoComplete: "tel", inputMode: "tel", placeholder: "09XX XXX XXXX", maxLength: 16 })}
        {field("email", "Email (Gmail)", { autoComplete: "email", type: "email", placeholder: "yourname@gmail.com", maxLength: 120 })}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className="lbl !mb-0">Bottles</span>
        <div className="flex items-center rounded-full h-[46px]" style={{ border: "1px solid var(--line)" }}>
          <button aria-label="Fewer bottles" onClick={() => setQty(Math.max(1, qty - 1))} className="w-11 h-full text-xl">−</button>
          <span aria-live="polite" className="min-w-[26px] text-center font-bold">{qty}</span>
          <button aria-label="More bottles" onClick={() => setQty(Math.min(most, qty + 1))} className="w-11 h-full text-xl">+</button>
        </div>
        <span className="text-[13px] sub">{op !== null && promo.left >= qty
          ? <><s>{peso(v.price * qty)}</s> <b className="gold">{peso(op * qty)}</b> when you order: pre-order now and keep the opening price</>
          : <>{peso(v.price * qty)} when you order</>} · up to {most}</span>
      </div>
      {fail && <div className="err" role="alert">{fail}</div>}
      <button onClick={send} disabled={busy} className="btn !min-h-[54px] text-base">{busy ? <Loader2 size={17} className="animate-spin" /> : null} Pre-order for free</button>
    </section>
  );
}
