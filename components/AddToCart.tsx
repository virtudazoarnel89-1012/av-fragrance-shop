"use client";
import Link from "next/link";
import { useState } from "react";
import { useCart, MAX_QTY } from "@/components/Cart";
import { labelImage, peso, type Product } from "@/lib/shop";
import { Check } from "lucide-react";

export default function AddToCart({ p, acceptingOrders }: { p: Product; acceptingOrders: boolean }) {
  const { add } = useCart();
  const firstAvailable = p.variants.find((v) => v.qty > 0) ?? p.variants[0];
  const [vid, setVid] = useState(firstAvailable.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = p.variants.find((x) => x.id === vid) ?? firstAvailable;
  const max = Math.min(MAX_QTY, v.qty);
  const can = !p.is_demo && acceptingOrders && v.qty > 0;

  function addNow() {
    add({ variantId: v.id, sku: p.sku, name: p.name, label: v.label, price: v.price, photo: p.photos[0]?.path ?? labelImage(p) }, Math.min(qty, max));
    setAdded(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline gap-3"><span className="text-[32px] font-bold">{peso(v.price)}</span><span className="sub">{v.label}</span></div>
      <div>
        <div className="text-xs font-semibold tracking-[.1em] uppercase sub mb-2.5">{p.variants.length > 1 ? "Choose a size" : "Bottle size"}</div>
        <div role="radiogroup" aria-label="Bottle size" className="flex flex-wrap gap-2.5">
          {p.variants.map((x) => {
            const on = x.id === v.id, out = x.qty < 1;
            return (
              <button key={x.id} role="radio" aria-checked={on} disabled={out && !p.is_demo} onClick={() => { setVid(x.id); setQty(1); setAdded(false); }}
                className="min-w-[104px] min-h-[60px] px-4 rounded-2xl flex flex-col items-center justify-center gap-0.5 disabled:cursor-not-allowed"
                style={{ border: `1.5px solid ${on ? "var(--gold)" : "var(--line)"}`, background: on ? "var(--soft)" : "transparent", color: out && !p.is_demo ? "var(--sub)" : "var(--tx)" }}>
                <span className="font-bold" style={{ textDecoration: out && !p.is_demo ? "line-through" : undefined }}>{x.label}</span>
                <span className="text-xs opacity-85">{out && !p.is_demo ? "Sold out" : peso(x.price)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-2.5 text-sm" style={{ color: p.is_demo ? "var(--sub)" : v.qty < 1 ? "var(--bad)" : v.qty <= 5 ? "var(--warn)" : "var(--ok)" }}>
          {p.is_demo ? "Demo product — not for sale yet" : v.qty < 1 ? "Sold out in this size" : v.qty <= 5 ? `Only ${v.qty} left` : "In stock"}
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
            : <button onClick={addNow} className="btn flex-[1_1_220px] !min-h-[54px] text-base">Add to Cart · {peso(v.price * qty)}</button>}
        </div>
      ) : (
        <div className="box text-sm sub" style={{ padding: 16 }}>
          {p.is_demo ? "This is a proposed fragrance shown for preview. It will be available once it's ready."
            : !acceptingOrders ? "We're not taking orders yet — opening soon." : "This size is sold out. Please choose another size or check back soon."}
        </div>
      )}
    </div>
  );
}
