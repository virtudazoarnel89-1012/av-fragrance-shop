"use client";
// Opening promo bar at the very top of the shop (AV-AR stage26). Shown only while the opening price is on:
// it disappears by itself after the end date or once the opening-price bottles are used up.
// The visitor can close it for this visit. Messages take turns every few seconds (one still line with reduced motion).
import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { peso, promoEnds, type Promo } from "@/lib/shop";

const HIDE_KEY = "avf-promo-bar-closed";

export default function PromoBar({ promo, regular }: { promo: Promo; regular: number | null }) {
  const [closed, setClosed] = useState(false);
  const [i, setI] = useState(0);
  useEffect(() => { try { setClosed(sessionStorage.getItem(HIDE_KEY) === "1"); } catch {} }, []);
  const save = regular && regular > promo.price ? regular - promo.price : 0;
  const msgs = [
    { icon: "🎉", text: <>Congratulations! You qualify for our opening promo: <b>{peso(promo.price)}</b> for all scents{regular ? <> <s className="opacity-70">{peso(regular)}</s></> : null}</> },
    { icon: "⏳", text: <>Valid until <b>{promoEnds(promo)}</b>, while the first {promo.limit} bottles last · <b>{promo.left} left</b></> },
    { icon: "🎁", text: <>{save ? <>Save <b>{peso(save)}</b> a bottle. </> : null}Sold out? Pre-order for free and keep the opening price</> },
  ];
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % msgs.length), 4500);
    return () => clearInterval(t);
  }, [msgs.length]);
  if (!promo.on || promo.left < 1 || closed) return null;
  const m = msgs[i];
  return (
    <div className="promo-bar relative text-center text-[13px] sm:text-sm px-10 py-2" role="region" aria-label="Opening promo">
      <Link href="/#shop" className="no-underline inline-flex items-center justify-center gap-2 min-h-[24px]" style={{ color: "inherit" }}>
        <span key={`i${i}`} className="promo-pop text-base sm:text-lg" aria-hidden="true">{m.icon}</span>
        <span key={`t${i}`} className="promo-fade" aria-live="polite">{m.text}</span>
        <span className="promo-pop hidden sm:inline text-base" aria-hidden="true">✨</span>
      </Link>
      <button onClick={() => { setClosed(true); try { sessionStorage.setItem(HIDE_KEY, "1"); } catch {} }}
        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded-full opacity-80 hover:opacity-100"
        aria-label="Close the promo message"><X size={15} /></button>
    </div>
  );
}
