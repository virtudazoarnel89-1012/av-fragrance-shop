"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/components/Cart";
import { AUDIENCES, OCCASIONS, SCENT_CATEGORIES, forAudience, fromPrice, inStock, preorderOpen, cartPhoto, peso, productImages, scentStory, showsSamplePhoto, bottleOnly, productMarkets, productUrl, NO_PROMO, type Product, type Promo } from "@/lib/shop";
import { Price, PromoNote } from "@/components/Price";
import MarketButtons from "@/components/MarketButtons";
import { BottleFront } from "@/components/Bottle";
import { Check } from "lucide-react";

export function ProductCard({ p, acceptingOrders, promo = NO_PROMO }: { p: Product; acceptingOrders: boolean; promo?: Promo }) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const sample = showsSamplePhoto(p); // sample bottle photo until product photos are uploaded
  const story = p.photos.length || sample ? null : scentStory(p); // drawn bottle when there is no photo at all
  const photo = (sample ? bottleOnly(p) : productImages(p)[0]) ?? null;
  const markets = productMarkets(p);
  const one = p.variants.length === 1 ? p.variants[0] : null;
  const sizes = p.variants.map((v) => v.label).join(" · ");
  const available = inStock(p);
  const pre = preorderOpen(p); // sold out, but taking free pre-orders
  const lowest = fromPrice(p);
  function quickAdd() {
    if (!one) return;
    add({ variantId: one.id, sku: p.sku, name: p.name, label: one.label, price: one.price, photo: cartPhoto(p) }, 1);
    setAdded(true); setTimeout(() => setAdded(false), 1600);
  }
  return (
    <article className="card flex flex-col rise">
      <Link href={productUrl(p)} className="relative block slot" style={{ aspectRatio: "4 / 5" }} aria-label={p.name}>
        {story ? <span className="absolute inset-0 flex items-center justify-center p-5"><BottleFront name={p.name} story={story} /></span>
          : photo ? <img src={photo} alt={sample ? `${p.name} sample bottle photo` : p.name} loading="lazy" className="w-full h-full object-cover" />
          : <span className="absolute inset-0 flex items-center justify-center text-sm sub">Photo coming soon</span>}
        {p.is_demo && <span className="demo">DEMO</span>}
        {sample && <span className="absolute left-2 bottom-2 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: "rgba(0,0,0,.65)", color: "#E8CF98" }}>Sample photo</span>}
      </Link>
      <div className="p-[18px] flex flex-col gap-1.5 flex-1">
        {p.scent_family && <div className="text-xs font-semibold gold uppercase tracking-[.08em]">{p.scent_family}</div>}
        <Link href={productUrl(p)} className="serif text-[28px] font-bold no-underline leading-tight">{p.name}</Link>
        {p.description && <p className="text-[13px] sub line-clamp-2 m-0">{p.description}</p>}
        <div className="flex justify-between items-baseline mt-1.5">
          {one ? <Price price={one.price} promo={promo} /> : <span className="text-lg font-bold">from {peso(lowest)}</span>}
          <span className="text-[13px] sub">{sizes}</span>
        </div>
        {!p.is_demo && <PromoNote promo={promo} price={one ? one.price : lowest} />}
        <div className="text-xs" style={{ color: p.is_demo ? "var(--sub)" : available ? "var(--ok)" : pre ? "var(--gold)" : "var(--bad)" }}>
          {p.is_demo ? "Demo product — not for sale" : available ? "In stock" : pre ? "Sold out · pre-order open" : "Sold out"}
        </div>
        <div className="mt-auto pt-2">
          {pre
            ? <Link href={productUrl(p)} className="btn w-full !min-h-[44px]">Pre-order for free</Link>
            : p.is_demo || !available || !acceptingOrders
            ? <Link href={productUrl(p)} className="btn-ghost w-full !min-h-[44px]">View details</Link>
            : one
              ? <button onClick={quickAdd} disabled={one.qty < 1} className="btn w-full !min-h-[44px]">{added ? <><Check size={16} /> Added</> : "Add to Cart"}</button>
              : <Link href={productUrl(p)} className="btn w-full !min-h-[44px]">Choose size</Link>}
          {!p.is_demo && markets.length > 0 && <div className="mt-2"><MarketButtons markets={markets} name={p.name} compact /></div>}
        </div>
      </div>
    </article>
  );
}

export default function ProductGrid({ products, acceptingOrders, promo = NO_PROMO }: { products: Product[]; acceptingOrders: boolean; promo?: Promo }) {
  const [f, setF] = useState("All");
  const filters = useMemo(() => {
    const fams = new Set(products.map((p) => p.scent_family).filter(Boolean) as string[]);
    const extra = [...fams].filter((x) => !SCENT_CATEGORIES.includes(x)).sort();
    const occ = OCCASIONS.filter((o) => products.some((p) => p.best_for.includes(o)));
    const who = AUDIENCES.filter((a) => products.some((p) => forAudience(p, a)));
    return ["All", ...who, ...SCENT_CATEGORIES, ...extra, ...occ];
  }, [products]);
  const shown = products.filter((p) => f === "All" || (AUDIENCES.includes(f) ? forAudience(p, f) : p.scent_family === f || p.best_for.includes(f)));
  return (
    <>
      <div role="group" aria-label="Filter fragrances" className="flex flex-wrap gap-2 mb-6">
        {filters.map((x) => <button key={x} className="chip" aria-pressed={f === x} onClick={() => setF(x)}>{x}</button>)}
      </div>
      {shown.length === 0
        ? <div className="box text-center sub">{products.length ? "No fragrances in this category yet." : "Our fragrances are coming soon."}</div>
        : <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))" }}>
            {shown.map((p) => <ProductCard key={p.id} p={p} acceptingOrders={acceptingOrders} promo={promo} />)}
          </div>}
      {products.some((p) => p.is_demo) && <p className="mt-4 text-[13px] sub">Products marked DEMO are proposed fragrances shown for preview only. They cannot be ordered yet.</p>}
    </>
  );
}
