// A bottle's price: the regular price, or the regular price crossed out beside the opening price (AV-AR stage26)
import { peso, promoFor, promoLine, type Promo } from "@/lib/shop";

export function Price({ price, promo, big = false }: { price: number; promo: Promo; big?: boolean }) {
  const op = promoFor(promo, price);
  if (op === null) return <span className={big ? "text-[32px] font-bold" : "text-lg font-bold"}>{peso(price)}</span>;
  return (
    <span className="inline-flex items-baseline gap-2 flex-wrap">
      <s className={big ? "text-xl sub" : "text-sm sub"} aria-label={`Regular price ${peso(price)}`}>{peso(price)}</s>
      <span className={big ? "text-[32px] font-bold gold" : "text-lg font-bold gold"} aria-label={`${promo.label} ${peso(op)}`}>{peso(op)}</span>
    </span>
  );
}

/** "Opening price for the first 50 bottles, until Jan 15, 2027 · 48 left" */
export function PromoNote({ promo, price, className = "" }: { promo: Promo; price: number; className?: string }) {
  if (promoFor(promo, price) === null) return null;
  return <div className={`text-xs font-semibold gold ${className}`}>{promoLine(promo)}{promo.left < promo.limit ? ` · ${promo.left} left` : ""}</div>;
}
