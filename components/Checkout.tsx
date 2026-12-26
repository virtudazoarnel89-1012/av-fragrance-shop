"use client";
// Cart + checkout. Prices and stock are refreshed from the database when the page opens, and the
// database recalculates everything again when the order is placed (shop_place_order).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart, MAX_QTY, type CartLine } from "@/components/Cart";
import { CLAIM_KEY, NO_PROMO, REGIONS, deliveryFee, peso, photoUrl, priceLines, promoLine, regionDays, supabase, type Promo, type Province, type Settings } from "@/lib/shop";
import { Upload, X, Loader2, ShieldCheck } from "lucide-react";

type Form = { full_name: string; mobile: string; email: string; address: string; city: string; province: string; postal_code: string; notes: string; reference_no: string };
const EMPTY: Form = { full_name: "", mobile: "", email: "", address: "", city: "", province: "", postal_code: "", notes: "", reference_no: "" };
const FORM_KEY = "avf-checkout-details";
// The delivery fee depends on the region of the province the buyer picks (AV-AR stage25).
// The database works out the same fee again when the order is placed (shop_place_order).
const claimToken = () => { try { const t = localStorage.getItem(CLAIM_KEY); return t && /^[0-9a-f-]{36}$/i.test(t) ? t : null; } catch { return null; } };

function check(f: Form, pay: string, file: File | null, provinces: Province[]) {
  const e: Partial<Record<keyof Form | "receipt" | "pay", string>> = {};
  const mobile = f.mobile.replace(/[\s\-()]/g, "");
  if (f.full_name.trim().length < 2) e.full_name = "Please enter your full name.";
  if (!/^(09\d{9}|\+639\d{9})$/.test(mobile)) e.mobile = "Use 11 digits, e.g. 0917 123 4567.";
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(f.email.trim())) e.email = "Please enter a valid email address.";
  if (f.address.trim().length < 5) e.address = "Please enter your house no., street and barangay.";
  if (f.city.trim().length < 2) e.city = "Please enter your city or municipality.";
  if (!provinces.some((p) => p.name === f.province)) e.province = "Please pick your province from the list.";
  if (!/^\d{4}$/.test(f.postal_code.trim())) e.postal_code = "4 digits, e.g. 1630.";
  if (!pay) e.pay = "Please choose GCash or bank transfer.";
  if (f.reference_no.trim().length < 4) e.reference_no = "Enter the reference number from your receipt.";
  if (!file) e.receipt = "Please upload the screenshot of your payment.";
  return e;
}

export default function Checkout({ s, provinces, promo = NO_PROMO }: { s: Settings; provinces: Province[]; promo?: Promo }) {
  const cart = useCart();
  const router = useRouter();
  const [issues, setIssues] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [f, setF] = useState<Form>(EMPTY);
  const [pay, setPay] = useState<"GCash" | "Bank transfer" | "">(s.gcash_number ? "GCash" : s.bank_account_no ? "Bank transfer" : "");
  const [file, setFile] = useState<File | null>(null);
  const [errs, setErrs] = useState<ReturnType<typeof check>>({});
  const [busy, setBusy] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const uploaded = useRef<{ file: File; path: string } | null>(null);
  // bottles held for this customer from a pre-order, and the opening price they kept (AV-AR stage26)
  const [kept, setKept] = useState<{ variant_id: string; qty: number; promo_price: number | null } | null>(null);

  // remember the customer's details on this device (not the payment proof)
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(FORM_KEY) ?? "null"); if (v) setF({ ...EMPTY, ...v, reference_no: "", notes: "", province: provinces.some((p) => p.name === v.province) ? v.province : "" }); } catch {} }, [provinces]);

  // refresh prices and stock from the database
  useEffect(() => {
    if (!cart.ready || checked) return;
    if (!cart.lines.length) { setChecked(true); return; }
    (async () => {
      const db = supabase();
      const [{ data }, stock, held] = await Promise.all([
        db.from("shop_product_variants").select("id, label, price, qty, shop_products!inner(name, sku, status, is_demo)").in("id", cart.lines.map((l) => l.variantId)),
        // stock minus bottles held for pre-order customers (AV-AR stage24); empty before stage24
        db.rpc("shop_stock_public"),
        // bottles held for this customer, if they came from the pre-order "it's back" link
        claimToken() ? db.rpc("shop_claim_info", { p_token: claimToken() }) : Promise.resolve({ data: null }),
      ]);
      const avail = new Map<string, number>(Array.isArray(stock.data) ? stock.data.map((r: any) => [r.variant_id, Number(r.available)]) : []);
      const mine: any = held.data;
      if (mine && mine.variant_id) setKept({ variant_id: mine.variant_id, qty: Number(mine.qty), promo_price: mine.promo_price === null || mine.promo_price === undefined ? null : Number(mine.promo_price) });
      const byId = new Map((data ?? []).map((v: any) => {
        const a = avail.has(v.id) ? avail.get(v.id)! : v.qty;
        return [v.id, { ...v, qty: a + (mine && mine.variant_id === v.id ? Number(mine.qty) : 0) }];
      }));
      const msgs: string[] = [], next: CartLine[] = [];
      for (const l of cart.lines) {
        const v: any = byId.get(l.variantId);
        if (!v || v.shop_products.is_demo) { msgs.push(`${l.name} (${l.label}) is no longer available and was removed.`); continue; }
        if (v.qty < 1) { msgs.push(`${l.name} (${l.label}) is sold out and was removed.`); continue; }
        const price = Number(v.price), qty = Math.min(l.qty, v.qty, MAX_QTY);
        if (price !== l.price) msgs.push(`The price of ${l.name} (${l.label}) is now ${peso(price)}.`);
        if (qty < l.qty) msgs.push(`Only ${v.qty} left of ${l.name} (${l.label}); your quantity was lowered.`);
        next.push({ ...l, price, qty, name: v.shop_products.name, label: v.label });
      }
      cart.replace(next); setIssues(msgs); setChecked(true);
    })();
  }, [cart, checked]);

  // what the bottles cost: a kept pre-order price, the opening price while it lasts, then the regular price (the database does the same)
  const priced = priceLines(cart.lines, promo, kept);
  const subtotal = priced.subtotal;
  const regular = cart.lines.reduce((t, l) => t + l.price * l.qty, 0);
  const saved = regular - subtotal;
  const freeShip = s.free_shipping_min !== null && subtotal >= s.free_shipping_min;
  // the fee appears as soon as the buyer picks a province
  const region = provinces.find((p) => p.name === f.province)?.region ?? null;
  const ship = cart.lines.length && region ? deliveryFee(s, region, subtotal) : 0;
  const total = subtotal + ship;
  const set = (k: keyof Form, v: string) => setF((x) => ({ ...x, [k]: v }));

  function pickFile(x: File | null) {
    setFail(null);
    if (x && !/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(x.type)) return setErrs((e) => ({ ...e, receipt: "Please upload a JPG, PNG, WEBP or PDF file." }));
    if (x && x.size > 5 * 1024 * 1024) return setErrs((e) => ({ ...e, receipt: "The file is over 5 MB. Please upload a smaller screenshot." }));
    setFile(x); setErrs((e) => ({ ...e, receipt: undefined }));
  }

  async function placeOrder() {
    setFail(null);
    if (promo.previewOnly) return setFail("This is a preview of the opening price. Ordering is turned off here.");
    const e = check(f, pay, file, provinces);
    setErrs(e);
    if (Object.keys(e).length) { document.querySelector("[aria-invalid='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    setBusy(true);
    try {
      const db = supabase();
      // 1) upload the receipt (once; reused if the order needs a second try)
      let path = uploaded.current?.file === file ? uploaded.current.path : null;
      if (!path) {
        const ext = file!.type === "application/pdf" ? "pdf" : file!.type === "image/png" ? "png" : file!.type === "image/webp" ? "webp" : "jpg";
        path = `receipts/${crypto.randomUUID()}.${ext}`;
        const up = await db.storage.from("shop-receipts").upload(path, file!, { contentType: file!.type, upsert: false });
        if (up.error) throw new Error("We couldn't upload your receipt. Please check your connection and try again.");
        uploaded.current = { file: file!, path };
      }
      // 2) place the order (the database checks prices, stock and details)
      const { data, error } = await db.rpc("shop_place_order", { p: {
        ...f, payment_method: pay, receipt_path: path, fee_mode: "region", expected_shipping: ship, promo_mode: "opening", expected_subtotal: subtotal, ...(claimToken() ? { claim: claimToken() } : {}), items: cart.lines.map((l) => ({ variant_id: l.variantId, qty: l.qty })),
      } });
      if (error) throw new Error(error.message);
      try { localStorage.setItem(FORM_KEY, JSON.stringify({ ...f, reference_no: "", notes: "" })); } catch {}
      // 3) ask the server to email the shop owner (never blocks the customer)
      try { fetch("/api/notify", { method: "POST", keepalive: true }).catch(() => {}); } catch {}
      cart.clear();
      try { localStorage.removeItem(CLAIM_KEY); } catch {}
      router.push(`/order-received?no=${data.order_no}&total=${data.total}&pay=${encodeURIComponent(pay)}${data.status_token ? `&t=${data.status_token}` : ""}`);
    } catch (err: any) {
      setFail(err?.message ?? "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  const field = (k: keyof Form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, span = false) => (
    <div className={span ? "sm:col-span-2" : ""}>
      <label className="lbl" htmlFor={`f-${k}`}>{label}</label>
      <input id={`f-${k}`} className="fld" value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? `e-${k}` : undefined} {...props} />
      {errs[k] && <div id={`e-${k}`} className="err mt-1">{errs[k]}</div>}
    </div>
  );

  if (!cart.ready || !checked) return <div className="wrap py-16 sub">Loading your cart…</div>;

  return (
    <div className="wrap pt-6 pb-16">
      <h1 className="serif text-[52px] font-semibold mb-5">Your cart</h1>
      {issues.length > 0 && <div className="box mb-5 text-sm" role="status" style={{ borderColor: "var(--warn)" }}>{issues.map((m) => <div key={m}>{m}</div>)}</div>}
      {cart.lines.length === 0 ? (
        <div className="box text-center py-12"><p className="sub mb-5">Your cart is empty.</p><Link href="/#shop" className="btn">Shop fragrances</Link></div>
      ) : (
        <div className="flex flex-wrap gap-7 items-start">
          <div className="flex-[999_1_560px] min-w-0 flex flex-col gap-5">
            <section className="box flex flex-col gap-4" aria-label="Cart items">
              {priced.lines.map((l) => (
                <div key={l.variantId} className="flex items-center gap-4 flex-wrap pb-4" style={{ borderBottom: "1px solid var(--line)" }}>
                  <div className="w-[72px] h-[72px] rounded-xl overflow-hidden slot shrink-0">{l.photo && <img src={photoUrl(l.photo)} alt="" className="w-full h-full object-cover" />}</div>
                  <div className="flex-[1_1_160px]"><Link href={`/p/${l.sku.toLowerCase()}`} className="serif text-2xl font-bold no-underline">{l.name}</Link><div className="text-sm sub">{l.label} · {l.lockQty + l.promoQty === 0 ? <>{peso(l.price)} each</> : l.regQty === 0 && (l.lockQty === 0 || l.promoQty === 0)
                    ? <><s>{peso(l.price)}</s> <b className="gold">{peso(l.lockQty ? l.lockPrice : l.promoPrice)}</b> each</>
                    : <>{[l.lockQty ? `${l.lockQty} at ${peso(l.lockPrice)}` : "", l.promoQty ? `${l.promoQty} at ${peso(l.promoPrice)}` : "", l.regQty ? `${l.regQty} at ${peso(l.price)}` : ""].filter(Boolean).join(", ")}</>}</div></div>
                  <div className="flex items-center rounded-full" style={{ border: "1px solid var(--line)" }}>
                    <button className="w-10 h-10 text-lg" aria-label={`Less ${l.name}`} onClick={() => cart.setQty(l.variantId, l.qty - 1)}>−</button>
                    <span className="min-w-[22px] text-center font-bold">{l.qty}</span>
                    <button className="w-10 h-10 text-lg" aria-label={`More ${l.name}`} onClick={() => cart.setQty(l.variantId, l.qty + 1)}>+</button>
                  </div>
                  <div className="w-[92px] text-right font-bold">{peso(l.lineTotal)}</div>
                  <button className="icon-btn !w-10 !h-10" aria-label={`Remove ${l.name} ${l.label}`} onClick={() => cart.remove(l.variantId)}><X size={16} /></button>
                </div>
              ))}
            </section>

            {!s.accepting_orders ? (
              <div className="box" style={{ borderColor: "var(--gold)" }}><b>We&apos;re not taking orders yet.</b><p className="sub text-sm mt-1">Your cart is saved on this device. Please check back soon.</p></div>
            ) : (<>
              <section className="box" aria-labelledby="h-details">
                <h2 id="h-details" className="text-lg font-semibold">Delivery details</h2>
                <p className="sub text-sm mb-4">Guest checkout — no account needed. We deliver nationwide. The delivery fee is added when you pick your province.</p>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  {field("full_name", "Full name", { autoComplete: "name", maxLength: 120 }, true)}
                  {field("mobile", "Mobile number", { autoComplete: "tel", inputMode: "tel", placeholder: "09XX XXX XXXX", maxLength: 16 })}
                  {field("email", "Email (Gmail)", { autoComplete: "email", type: "email", placeholder: "yourname@gmail.com", maxLength: 120 })}
                  {field("address", "Complete address", { autoComplete: "address-line1", placeholder: "House no., street, barangay", maxLength: 250 }, true)}
                  {field("city", "City / Municipality", { autoComplete: "address-level2", maxLength: 80 })}
                  <div>
                    <label className="lbl" htmlFor="f-province">Province</label>
                    <select id="f-province" className="fld" value={f.province} onChange={(e) => set("province", e.target.value)} autoComplete="address-level1"
                      aria-invalid={!!errs.province} aria-describedby={errs.province ? "e-province" : undefined}>
                      <option value="">Choose your province</option>
                      {REGIONS.map((r) => (
                        <optgroup key={r} label={r}>
                          {provinces.filter((p) => p.region === r).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                        </optgroup>
                      ))}
                    </select>
                    {errs.province && <div id="e-province" className="err mt-1">{errs.province}</div>}
                  </div>
                  {field("postal_code", "Postal code", { autoComplete: "postal-code", inputMode: "numeric", maxLength: 4 })}
                  {region && (
                    <div className="sm:col-span-2 text-sm sub" role="status">
                      Delivery to {region === "Metro Manila" ? "Metro Manila" : `${f.province} (${region})`}: <b style={{ color: "var(--tx)" }}>{ship ? peso(ship) : "free"}</b>{regionDays(s, region) ? `, arrives ${regionDays(s, region)} after we confirm your payment` : ""}.
                    </div>
                  )}
                  <div className="sm:col-span-2"><label className="lbl" htmlFor="f-notes">Notes for us <span className="sub font-normal">(optional)</span></label>
                    <textarea id="f-notes" className="fld" rows={2} maxLength={500} value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="e.g. landmark, best time to deliver" /></div>
                </div>
              </section>

              <section className="box" aria-labelledby="h-pay">
                <h2 id="h-pay" className="text-lg font-semibold mb-4">Payment</h2>
                <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-2 gap-3">
                  {(["GCash", "Bank transfer"] as const).map((m) => {
                    const ok = m === "GCash" ? !!s.gcash_number : !!s.bank_account_no;
                    return <button key={m} role="radio" aria-checked={pay === m} disabled={!ok} onClick={() => setPay(m)} className="h-14 rounded-2xl font-semibold disabled:opacity-40"
                      style={{ border: `1.5px solid ${pay === m ? "var(--gold)" : "var(--line)"}`, background: pay === m ? "var(--soft)" : "transparent" }}>{m}</button>;
                  })}
                </div>
                {errs.pay && <div className="err mt-1">{errs.pay}</div>}
                {pay && !region && (
                  <div className="mt-4 rounded-2xl p-4 text-[15px]" style={{ background: "var(--soft)", border: "1px solid var(--line)" }} role="status">
                    Pick your province above first, so we can add the delivery fee and show the exact amount to send.
                  </div>
                )}
                {pay && region && (
                  <div className="mt-4 rounded-2xl p-4 text-[15px] flex flex-col gap-1.5" style={{ background: "var(--soft)", border: "1px solid var(--gold)" }}>
                    <div className="font-bold">Send exactly {peso(total)} to:</div>
                    {pay === "GCash"
                      ? <div>GCash number: <b>{s.gcash_number}</b>{s.gcash_name && <> · Name: <b>{s.gcash_name}</b></>}</div>
                      : <div>Bank: <b>{s.bank_name}</b>{s.bank_account_name && <> · Account name: <b>{s.bank_account_name}</b></>} · Account no.: <b>{s.bank_account_no}</b></div>}
                    <div className="text-[13px] sub">Then enter the reference number and upload a screenshot of your payment below.</div>
                  </div>
                )}
                <div className="grid sm:grid-cols-2 gap-3.5 mt-4">
                  {field("reference_no", "Reference number", { maxLength: 40, placeholder: "From your receipt" })}
                  <div>
                    <span className="lbl" id="l-receipt">Payment screenshot</span>
                    <label className="flex items-center justify-center gap-2 h-12 rounded-xl cursor-pointer text-sm font-semibold px-3 text-center"
                      style={{ border: `1.5px dashed ${errs.receipt ? "var(--bad)" : "var(--fbd)"}` }} aria-invalid={!!errs.receipt}>
                      <Upload size={17} className="gold shrink-0" /><span className="truncate">{file ? file.name : "Upload receipt"}</span>
                      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" aria-labelledby="l-receipt" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
                    </label>
                    {errs.receipt && <div className="err mt-1">{errs.receipt}</div>}
                  </div>
                </div>
              </section>
            </>)}
          </div>

          <aside className="box flex-[1_1_300px] min-w-0 flex flex-col gap-3.5 md:sticky md:top-[calc(var(--hdr,0px)+16px)]" aria-label="Order summary">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <div className="flex justify-between sub text-[15px]"><span>Subtotal ({cart.count} item{cart.count === 1 ? "" : "s"})</span><span>{peso(subtotal)}</span></div>
            {saved > 0 && <div className="flex justify-between text-[13px] gold font-semibold"><span>{promo.label || "Opening price"} saves you</span><span>{peso(saved)}</span></div>}
            <div className="flex justify-between sub text-[15px]"><span>Delivery{region ? ` (${region})` : ""}</span><span>{!region ? "Pick your province" : ship ? peso(ship) : "Free"}</span></div>
            {s.free_shipping_min !== null && !freeShip && <div className="text-xs sub">Add {peso(s.free_shipping_min - subtotal)} more for free shipping.</div>}
            <div className="flex justify-between text-xl font-bold pt-3.5" style={{ borderTop: "1px solid var(--line)" }}><span>Total</span><span>{peso(total)}{!region && <span className="block text-xs font-normal sub text-right">plus delivery</span>}</span></div>
            {promo.on && promo.left > 0 && <div className="text-xs sub">{promoLine(promo)}. {promo.left} left.</div>}
            {promo.previewOnly && <div className="text-xs" style={{ color: "var(--warn)" }}>Preview of the opening price. Ordering is turned off on this preview.</div>}
            {s.accepting_orders && <button onClick={placeOrder} disabled={busy || promo.previewOnly} className="btn !min-h-[56px] text-base">{busy ? <><Loader2 size={18} className="animate-spin" /> Placing order…</> : "Place order"}</button>}
            {fail && <div className="err" role="alert">{fail}</div>}
            <p className="text-[13px] leading-relaxed sub flex gap-2 m-0"><ShieldCheck size={16} className="shrink-0 mt-0.5" /><span>Your order is saved as “Awaiting payment check”. It is confirmed only after we verify your payment. <Link href="/policies" className="gold font-semibold">Shipping, returns and payment</Link></span></p>
          </aside>
        </div>
      )}
    </div>
  );
}
