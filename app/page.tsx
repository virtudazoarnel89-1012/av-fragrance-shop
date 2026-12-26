import Link from "next/link";
import ProductGrid from "@/components/ProductGrid";
import FlipBottle from "@/components/Bottle";
import { SITE_URL, getProducts, getSettings, labelImage, payText, photoUrl, productUrl, scentStory, shopMarkets, bottlePhoto, bottleOnly, SAMPLE_PHOTO_NOTE } from "@/lib/shop";

export default async function Home() {
  const [products, s] = await Promise.all([getProducts(), getSettings()]);
  const hero = products.find((p) => !p.is_demo && p.photos[0]) ?? products.find((p) => p.photos[0]);
  // until bottle photos are uploaded, the hero shows the scents' label artwork
  const labels = hero ? [] : products.map((p) => ({ name: p.name, src: labelImage(p) })).filter((x) => x.src).slice(0, 4) as { name: string; src: string }[];
  const tiktok = shopMarkets(s).find((m) => m.label === "TikTok Shop");
  // your scents as drawn bottles that turn around (shown instead of a single picture)
  const bottles = products.filter((p) => !p.is_demo).map((p) => ({ p, story: scentStory(p) })).filter((x) => x.story).slice(0, 4) as { p: (typeof products)[number]; story: NonNullable<ReturnType<typeof scentStory>> }[];
  const jsonLd = { "@context": "https://schema.org", "@type": "Store", name: "AV Fragrance", slogan: s.tagline, url: SITE_URL, currenciesAccepted: "PHP",
    ...(s.contact_email ? { email: s.contact_email } : {}), ...(s.contact_mobile ? { telephone: s.contact_mobile } : {}),
    sameAs: [s.facebook_url, s.tiktok_url, s.instagram_url, s.tiktok_shop_url].filter(Boolean) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* Hero */}
      <section className="wrap pt-6 pb-16 flex flex-wrap items-center gap-12">
        <div className="flex-[1_1_440px] min-w-0 rise">
          <div className="eyebrow">Fragrances for him and for her · Philippines</div>
          <h1 className="serif mt-3 font-semibold leading-[0.95]" style={{ fontSize: "clamp(52px, 8vw, 88px)" }}>{s.tagline}</h1>
          <p className="mt-6 text-lg leading-relaxed sub max-w-[520px]">Affordable luxury, for him and for her. Choose your scent, pay by {payText(s)}, and we deliver to your door.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <Link href="#shop" className="btn !min-h-[54px] !px-8">Shop Now</Link>
            <Link href="/about" className="btn-ghost !min-h-[54px]">Our story</Link>
            {tiktok && <a href={tiktok.url} target="_blank" rel="noopener noreferrer nofollow" className="btn-ghost !min-h-[54px]">Also on TikTok Shop</a>}
          </div>
        </div>
        {bottles.length > 0 ? (
          <div className="flex-[1_1_520px] min-w-0 grid gap-x-4 gap-y-6 justify-items-center grid-cols-2 lg:grid-cols-4">
            {bottles.map(({ p, story }, i) => (
              <div key={p.id} className="flex flex-col items-center gap-2" style={{ marginTop: i % 2 === 0 ? 0 : 28 }}>
                {bottlePhoto(p) && !p.photos.length
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <Link href={productUrl(p)} aria-label={p.name} className="block rounded-2xl overflow-hidden" style={{ width: 150, height: 264, background: "#fff" }}><img src={bottleOnly(p)!} alt={`${p.name} sample bottle photo`} className="w-full h-full object-contain" /></Link>
                  : <FlipBottle name={p.name} story={story} width={150} />}
                <Link href={productUrl(p)} className="serif text-xl font-semibold no-underline">{p.name}</Link>
              </div>
            ))}
            <p className="col-span-full text-xs sub text-center m-0">{bottles.every(({ p }) => bottlePhoto(p) && !p.photos.length) ? SAMPLE_PHOTO_NOTE
              : bottles.some(({ p }) => bottlePhoto(p) && !p.photos.length)
              ? <>Point at a drawn bottle, or tap it, to read the meaning of its name. {SAMPLE_PHOTO_NOTE}</>
              : "Point at a bottle, or tap it, to read the meaning of its name."}</p>
          </div>
        ) : labels.length > 0 ? (
          <div className="flex-[1_1_400px] min-w-0 grid gap-3" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
            {labels.map((l, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={l.name} src={l.src} alt={`${l.name} label`} className="w-full rounded-xl object-cover" style={{ aspectRatio: "3 / 4", marginTop: i % 2 === 0 ? 36 : 0 }} />
            ))}
          </div>
        ) : (
        <div className="flex-[1_1_400px] min-w-0 rounded-3xl overflow-hidden slot relative" style={{ aspectRatio: "5 / 4" }}>
          {hero ? <img src={photoUrl(hero.photos[0].path)} alt={hero.name} className="w-full h-full object-cover" />
            : <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-6">
                <span className="serif gold font-bold" style={{ fontSize: 96, lineHeight: 1 }}>AV</span>
                <span className="text-sm font-semibold tracking-[.42em]">FRAGRANCE</span>
              </div>}
        </div>
        )}
      </section>

      {/* Shop */}
      <section id="shop" className="wrap pb-16 scroll-mt-6">
        <h2 className="serif text-5xl font-semibold">Featured fragrances</h2>
        <p className="sub mt-1.5 mb-5">Filter by who it&apos;s for, by scent or by occasion.</p>
        {!s.accepting_orders && <div className="box mb-6 text-sm" style={{ borderColor: "var(--gold)" }}>We&apos;re not taking orders yet — opening soon. You can browse our fragrances in the meantime.</div>}
        <ProductGrid products={products} acceptingOrders={s.accepting_orders} />
      </section>

      {/* Brand */}
      <section style={{ background: "var(--sf2)", borderTop: "1px solid var(--line)", borderBottom: "1px solid var(--line)" }}>
        <div className="wrap py-16 flex flex-wrap gap-12 items-center">
          <div className="flex-[1_1_400px]"><div className="eyebrow">About AV Fragrance</div>
            <h2 className="serif mt-2.5 text-[46px] leading-[1.05] font-semibold">Confidence is more than appearance.</h2></div>
          <div className="flex-[1_1_440px] text-base leading-[1.75] sub">
            <p>AV FRAGRANCE was created for men and women who believe that confidence is more than appearance. It is about presence, personality, and the impression you leave behind.</p>
            <Link href="/about" className="inline-block mt-3.5 font-semibold gold">Read our story →</Link>
          </div>
        </div>
      </section>

      {/* How to order */}
      <section className="wrap pt-16 pb-6">
        <h2 className="serif text-[46px] font-semibold mb-6">How to order</h2>
        <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
          {[["Add to cart", "Choose your fragrance, size and quantity."],
            ["Check out as a guest", "Your name, mobile number, email and delivery address. No account needed."],
            ["Pay and upload your receipt", `Send by ${payText(s)}. We check your payment, then confirm and ship.`]].map(([t, d], i) => (
            <div key={t} className="rounded-2xl p-6" style={{ border: "1px solid var(--line)" }}>
              <div className="serif text-[40px] font-bold gold leading-none">{i + 1}</div>
              <div className="text-lg font-semibold mt-2">{t}</div><p className="mt-2 text-sm leading-relaxed sub">{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-sm sub">Shipping, cancellations and returns: <Link href="/policies" className="gold font-semibold">read our shop policies</Link>.</p>
      </section>

      {/* Reviews: only genuine reviews from buyers will be shown here (coming in a later step) */}
      <section className="wrap pt-12 pb-16">
        <h2 className="serif text-[46px] font-semibold mb-4">Customer reviews</h2>
        <div className="rounded-2xl p-8 text-center sub" style={{ border: "1px dashed var(--line)" }}>
          <div className="text-[17px] font-semibold" style={{ color: "var(--tx)" }}>No reviews yet</div>
          <p className="mt-1.5 text-sm">Reviews from verified buyers will appear here.</p>
        </div>
      </section>
    </>
  );
}
