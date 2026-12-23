import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import Gallery from "@/components/Gallery";
import { ProductCard } from "@/components/ProductGrid";
import MarketButtons from "@/components/MarketButtons";
import FlipBottle from "@/components/Bottle";
import { ReviewCard, Stars, SummaryLine } from "@/components/Reviews";
import { getReviews, summarize } from "@/lib/reviews";
import { CONCENTRATION_NAMES, SITE_URL, fromPrice, getProduct, getProducts, getSettings, inStock, preorderOpen, notesLine, peso, productImages, productMarkets, productUrl, scentStory } from "@/lib/shop";

type Props = { params: { sku: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(decodeURIComponent(params.sku));
  if (!p) return { title: "Fragrance not found" };
  const kind = p.audience === "For her" ? "women's fragrance" : p.audience === "For him" ? "men's fragrance" : "fragrance";
  const desc = p.description?.slice(0, 155) || `${p.name}${p.scent_family ? ` — ${p.scent_family}` : ""} ${kind} from AV Fragrance. From ${peso(fromPrice(p))}. Shop online in the Philippines.`;
  const img = productImages(p)[0];
  return {
    title: `${p.name}${p.scent_family ? ` · ${p.scent_family}` : ""} ${kind}`, description: desc,
    alternates: { canonical: productUrl(p) },
    openGraph: { title: `${p.name} — AV Fragrance`, description: desc, images: img ? [{ url: img }] : undefined },
    robots: p.is_demo ? { index: false } : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  const [p, all, s, allReviews] = await Promise.all([getProduct(decodeURIComponent(params.sku)), getProducts(), getSettings(), getReviews()]);
  if (!p) notFound();
  const reviews = allReviews.filter((r) => r.product_id === p.id);
  const summary = summarize(reviews);
  const related = all.filter((x) => x.id !== p.id).sort((a, b) => Number(b.scent_family === p.scent_family) - Number(a.scent_family === p.scent_family)).slice(0, 3);
  const details: [string, string | null][] = [
    ["Fragrance family", p.scent_family], ["Type", p.concentration ? (CONCENTRATION_NAMES[p.concentration] ?? p.concentration) : null],
    ["Top notes", p.notes_top], ["Middle notes", p.notes_middle], ["Base notes", p.notes_base],
    ["Suggested occasions", p.best_for.length ? p.best_for.join(", ") : null], ["Longevity", p.longevity],
  ];
  const shownDetails = details.filter(([, v]) => v);
  const images = productImages(p).map((u) => (u.startsWith("/") ? `${SITE_URL}${u}` : u));
  const markets = p.is_demo ? [] : productMarkets(p);
  const story = p.photos.length ? null : scentStory(p); // drawn bottle until real photos are uploaded
  // Product schema for Google (real products only; demo products are hidden from search)
  const jsonLd = !p.is_demo && {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, brand: { "@type": "Brand", name: "AV Fragrance" },
    ...(p.description ? { description: p.description } : {}), ...(images.length ? { image: images } : {}),
    offers: p.variants.map((v) => ({ "@type": "Offer", name: `${p.name} ${v.label}`, price: v.price.toFixed(2), priceCurrency: "PHP", url: `${SITE_URL}${productUrl(p)}`,
      availability: v.qty > 0 ? "https://schema.org/InStock" : v.preorder && v.preorderLeft > 0 ? "https://schema.org/PreOrder" : "https://schema.org/OutOfStock" })),
    // real reviews you approved in AV-AR (stage25), so Google can show the stars
    ...(summary ? {
      aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average.toFixed(1), reviewCount: summary.count, bestRating: 5, worstRating: 1 },
      review: reviews.slice(0, 10).map((r) => ({ "@type": "Review", author: { "@type": "Person", name: r.display_name }, datePublished: r.created_at.slice(0, 10),
        reviewBody: r.comment, reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 } })),
    } : {}),
  };

  return (
    <div className="wrap pt-6 pb-16">
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <nav aria-label="Breadcrumb" className="text-[13px] sub mb-5"><Link href="/">Shop</Link>{p.scent_family && <> / {p.scent_family}</>} / <span style={{ color: "var(--tx)" }}>{p.name}</span></nav>
      <div className="flex flex-wrap gap-12 items-start">
        <div className="flex-[1_1_460px] min-w-0">{story
          ? <div className="rounded-[20px] slot flex flex-col items-center justify-center gap-3 py-10"><FlipBottle name={p.name} story={story} width={260} /><p className="text-xs sub m-0">Point at the bottle, or tap it, to read the meaning of its name.</p></div>
          : <Gallery name={p.name} images={productImages(p)} demo={p.is_demo} />}</div>
        <div className="flex-[1_1_420px] min-w-0 flex flex-col gap-5">
          <div>
            {(p.audience || p.scent_family) && <div className="eyebrow">{[p.audience, p.scent_family].filter(Boolean).join(" · ")}</div>}
            <h1 className="serif font-bold leading-none mt-1.5" style={{ fontSize: "clamp(44px, 6vw, 64px)" }}>{p.name}</h1>
            {summary && <a href="#reviews" className="inline-flex items-center gap-2 mt-3 text-sm sub no-underline"><Stars n={summary.average} /> {summary.average.toFixed(1)} · {summary.count} {summary.count === 1 ? "review" : "reviews"}</a>}
          </div>
          <AddToCart p={p} acceptingOrders={s.accepting_orders} />
          {markets.length > 0 && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-3 text-[13px] sub"><span className="flex-1 h-px" style={{ background: "var(--line)" }} />or buy it on<span className="flex-1 h-px" style={{ background: "var(--line)" }} /></div>
              <MarketButtons markets={markets} name={p.name} />
              <p className="text-[13px] sub m-0">Opens our {markets.map((m) => m.label).join(" / ")} listing in a new tab.</p>
            </div>
          )}
          {shownDetails.length > 0 && (
            <dl className="rounded-2xl p-5 grid gap-y-3 gap-x-4 text-[15px] m-0" style={{ border: "1px solid var(--line)", gridTemplateColumns: "minmax(120px, auto) 1fr" }}>
              {shownDetails.map(([k, v]) => <div key={k} className="contents"><dt className="text-xs font-semibold tracking-[.1em] uppercase sub self-center">{k}</dt><dd className="m-0">{v}</dd></div>)}
            </dl>
          )}
          {p.description && <p className="text-[15px] leading-[1.75] m-0 whitespace-pre-line" style={{ color: "var(--tx)" }}>{p.description}</p>}
          <div className="text-sm sub pt-4" style={{ borderTop: "1px solid var(--line)" }}>
            Pay by GCash or bank transfer, then upload your receipt at checkout. Shipping: {s.shipping_fee ? peso(s.shipping_fee) : "free"}{s.free_shipping_min ? ` (free on orders of ${peso(s.free_shipping_min)} or more)` : ""}.{s.delivery_note ? ` ${s.delivery_note}` : ""}
          </div>
          {!inStock(p) && !p.is_demo && !preorderOpen(p) && <div className="text-sm" style={{ color: "var(--bad)" }}>Currently sold out.</div>}
        </div>
      </div>

      <section id="reviews" className="mt-14 scroll-mt-6">
        <h2 className="serif text-[40px] font-semibold mb-3.5">Reviews</h2>
        {summary ? (
          <div className="flex flex-col gap-5">
            <SummaryLine s={summary} />
            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
              {reviews.map((r) => <ReviewCard key={r.id} r={r} />)}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl p-7 text-center sub" style={{ border: "1px dashed var(--line)" }}>
            <div className="font-semibold" style={{ color: "var(--tx)" }}>No reviews yet for {p.name}</div>
            <p className="mt-1.5 text-sm">Only customers who bought this fragrance can leave a review.</p>
          </div>
        )}
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="serif text-[40px] font-semibold mb-4">You may also like</h2>
          <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
            {related.map((r) => <ProductCard key={r.id} p={r} acceptingOrders={s.accepting_orders} />)}
          </div>
        </section>
      )}
    </div>
  );
}
