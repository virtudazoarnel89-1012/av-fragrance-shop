import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import { getSettings, publicArea } from "@/lib/shop";

export const metadata: Metadata = {
  title: "About us and contact",
  description: "AV Fragrance was created for men and women who believe that confidence is more than appearance. Get in touch with us.",
  alternates: { canonical: "/about" },
};

export default async function About() {
  const s = await getSettings();
  const socials = [["Facebook", s.facebook_url], ["TikTok", s.tiktok_url], ["Instagram", s.instagram_url]].filter(([, u]) => u) as [string, string][];
  return (
    <>
      <section className="wrap pt-12 pb-16 flex flex-wrap gap-12 items-center">
        <div className="flex-[1_1_460px] min-w-0">
          <div className="eyebrow">Our story</div>
          <h1 className="serif mt-3 mb-6 font-semibold leading-none" style={{ fontSize: "clamp(44px, 6vw, 64px)" }}>{s.tagline}</h1>
          <div className="text-[17px] leading-[1.8] sub flex flex-col gap-4">
            <p>AV FRAGRANCE was created for men and women who believe that confidence is more than appearance. It is about presence, personality, and the impression you leave behind.</p>
            <p>We believe that experiencing sophisticated fragrances should be accessible to everyone.</p>
            <p>Our mission is to offer carefully selected fragrances that complement your lifestyle, from everyday moments to unforgettable occasions.</p>
          </div>
        </div>
        <div className="flex-[1_1_380px] min-w-0 rounded-3xl slot flex flex-col items-center justify-center gap-2" style={{ aspectRatio: "4 / 5", maxHeight: 520 }} aria-hidden="true">
          <span className="serif gold font-bold" style={{ fontSize: 110, lineHeight: 1 }}>AV</span>
          <span className="text-sm font-semibold tracking-[.42em]">FRAGRANCE</span>
        </div>
      </section>

      <section id="contact" className="scroll-mt-6" style={{ background: "var(--sf)", borderTop: "1px solid var(--line)" }}>
        <div className="wrap py-14 flex flex-wrap gap-10">
          <div className="flex-[1_1_320px] min-w-0">
            <h2 className="serif text-5xl font-semibold mb-3">Contact us</h2>
            <p className="sub mb-6">Questions about a fragrance or your order? Send us a message.</p>
            <div className="flex flex-col gap-3 text-[15px]">
              {s.contact_email && <div><span className="sub">Email:</span> <a href={`mailto:${s.contact_email}`}>{s.contact_email}</a></div>}
              {s.contact_mobile && <div><span className="sub">Mobile:</span> <a href={`tel:${s.contact_mobile.replace(/\s/g, "")}`}>{s.contact_mobile}</a></div>}
              {publicArea(s.location) && <div><span className="sub">Location:</span> {publicArea(s.location)}</div>}
              {socials.length > 0 && <div className="flex flex-wrap gap-2.5 mt-1.5">{socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className="btn-ghost !min-h-[44px]">{n}</a>)}</div>}
            </div>
          </div>
          <div className="flex-[1_1_460px] min-w-0"><ContactForm /></div>
        </div>
      </section>
    </>
  );
}
