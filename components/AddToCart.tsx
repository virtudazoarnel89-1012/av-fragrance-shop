"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart, MAX_QTY } from "@/components/Cart";
import { PreorderForm, holdDate, useClaim } from "@/components/Preorder";
import { NO_PROMO, canPreorder, cartPhoto, peso, priceLines, type Product, type Promo, type Variant } from "@/lib/shop";
import { Price, PromoNote } from "@/components/Price";
import { Check } from "lucide-react";

export default function AddToCart({ p, acceptingOrders, promo = NO_PROMO }: { p: Product; acceptingOrders: boolean; promo?: Promo }) {
  const { add } = useCart();
  // Bottles held for this visitor (pre-order "it's back" link) count as available to them
  const claim = useClaim();
  const avail = (x: Variant) => x.qty + (claim && claim.variant_id === x.id ? claim.qty : 0);
  const firstAvailable = p.variants.find((x) => x.qty > 0) ?? p.variants.find((x) => canPreorder(p, x)) ?? p.variants[0];
  const [vid, setVid] = useState(firstAvailable.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  // when the held bottles load, pick that size
  useEffect(() => { if (claim && p.variants.some((x) => x.id === claim.variant_id)) { setVid(claim.variant_id); setQty(claim.qty); } }, [claim, p.variants]);
  const v = p.variants.find((x) => x.id === vid) ?? firstAvailable;
  const left = avail(v);
  const max = Math.min(MAX_QTY, left);
  const can = !p.is_demo && acceptingOrders && left > 0;
  const pre = left < 1 && canPreorder(p, v);
  const full = !p.is_demo && left < 1 && v.preorder && v.preorderLeft < 1;
  const held = claim && claim.variant_id === v.id ? claim : null;
  // what these bottles cost now: a kept pre-order price, the opening price while it lasts, then the regular price
  const cost = priceLines([{ variantId: v.id, price: v.price, qty }], promo, claim).subtotal;
  const keptPrice = held && held.promo_price !== null && held.promo_price < v.price ? held.promo_price : null;

  function addNow() {
    add({ variantId: v.id, sku: p.sku, name: p.name, label: v.label, price: v.price, photo: cartPhoto(p) }, Math.min(qty, max));
    setAdded(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-3">{keptPrice !== null ? <span className="inline-flex items-baseline gap-2"><s className="text-xl sub">{peso(v.price)}</s><span className="text-[32px] font-bold gold">{peso(keptPrice)}</span></span> : <Price price={v.price} promo={promo} big />}<span className="sub">{v.label}</span></div>
        {keptPrice !== null ? <div className="text-xs font-semibold gold">You keep the opening price from your pre-order</div> : !p.is_demo && <PromoNote promo={promo} price={v.price} />}
      </div>
      {held && (
        <div className="box text-sm" role="status" style={{ borderColor: "var(--gold)", padding: 14 }}>
          <b>{held.first_name ? `Hi ${held.first_name}, w` : "W"}e&apos;re holding {held.qty} {held.qty === 1 ? "bottle" : "bottles"} of {p.name} for you</b> until {holdDate(held.hold_until)}. Add {held.qty === 1 ? "it" : "them"} to your cart and check out with the same mobile number or Gmail.
        </div>
      )}
      <div>
        <div className="text-xs font-semibold tracking-[.1em] uppercase sub mb-2.5">{p.variants.length > 1 ? "Choose a size" : "Bottle size"}</div>
        <div role="radiogroup" aria-label="Bottle size" className="flex flex-wrap gap-2.5">
          {p.variants.map((x) => {
            const on = x.id === v.id, out = avail(x) < 1, po = out && canPreorder(p, x);
            return (
              <button key={x.id} role="radio" aria-checked={on} disabled={out && !po && !p.is_demo} onClick={() => { setVid(x.id); setQty(1); setAdded(false); }}
                className="min-w-[104px] min-h-[60px] px-4 rounded-2xl flex flex-col items-center justify-center gap-0.5 disabled:cursor-not-allowed"
                style={{ border: `1.5px solid ${on ? "var(--gold)" : "var(--line)"}`, background: on ? "var(--soft)" : "transparent", color: out && !po && !p.is_demo ? "var(--sub)" : "var(--tx)" }}>
                <span className="font-bold" style={{ textDecoration: out && !po && !p.is_demo ? "line-through" : undefined }}>{x.label}</span>
                <span className="text-xs opacity-85">{po ? "Pre-order" : out && !p.is_demo ? "Sold out" : peso(priceLines([{ variantId: x.id, price: x.price, qty: 1 }], promo, claim).subtotal)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 text-sm" style={{ color: p.is_demo ? "var(--sub)" : pre ? "var(--gold)" : left < 1 ? "var(--bad)" : left <= 5 && !held ? "var(--warn)" : "var(--ok)" }}>
          {p.is_demo ? "Demo product — not for sale yet"
            : pre ? `Sold out · pre-order open, ${v.preorderLeft} ${v.preorderLeft === 1 ? "slot" : "slots"} left`
            : left < 1 ? "Sold out in this size"
            : held ? "Held for you"
            : left <= 5 ? `Only ${left} left` : "In stock"}
        </div>
      </div>

      {can ? (
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center rounded-full h-[54px]" style={{ border: "1px solid var(--line)" }}>
            <button aria-label="Less" onClick={() => { setQty(Math.max(1, qty - 1)); setAdded(false); }} className="w-12 h-full text-xl">−</button>
            <span aria-live="polite" className="min-w-[28px] text-center font-bold">{qty}</span>
            <button aria-label="More" onClick={() => { setQty(Math.min(max, qty + 1)); setAdded(false); }} className="w-12 h-full text-xl">+</button>
          </div>
          {added
            ? <Link href="/cart" className="btn flex-[1_1_220px] !min-h-[54px]"><Check size={17} /> Added — view cart</Link>
            : <button onClick={addNow} className="btn flex-[1_1_220px] !min-h-[54px] text-base">Add to Cart · {peso(cost)}</button>}
        </div>
      ) : pre ? (
        <PreorderForm p={p} v={v} promo={promo} />
      ) : (
        <div className="box text-sm sub" style={{ padding: 16 }}>
          {p.is_demo ? "This is a proposed fragrance shown for preview. It will be available once it's ready."
            : !acceptingOrders && left > 0 ? "We're not taking orders yet — opening soon."
            : full ? "Pre-orders for this size are full right now. Please check back soon."
            : "This size is sold out. Please choose another size or check back soon."}
        </div>
      )}
    </div>
  );
}
