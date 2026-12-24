import Link from "next/link";
import { Logo } from "@/components/Header";
import { payMethods, publicArea, shopMarkets, type Settings } from "@/lib/shop";

export default function Footer({ s }: { s: Settings }) {
  const socials = [["Facebook", s.facebook_url], ["TikTok", s.tiktok_url], ["Instagram", s.instagram_url]].filter(([, u]) => u) as [string, string][];
  const markets = shopMarkets(s);
  return (
    <footer style={{ borderTop: "1px solid var(--line)" }}>
      <div className="wrap py-12 flex flex-wrap gap-10 text-sm sub">
        <div className="flex-[2_1_260px]">
          <Logo small />
          <p className="mt-2">{s.tagline}</p>
          {s.fda_cpn && <p className="mt-2">FDA notification no.: {s.fda_cpn}</p>}
        </div>
        <div className="flex-[1_1_200px]">
          <div className="font-semibold mb-2" style={{ color: "var(--tx)" }}>Contact</div>
          {s.contact_email && <div><a href={`mailto:${s.contact_email}`}>{s.contact_email}</a></div>}
          {s.contact_mobile && <div><a href={`tel:${s.contact_mobile.replace(/\s/g, "")}`}>{s.contact_mobile}</a></div>}
          {publicArea(s.location) && <div>{publicArea(s.location)}</div>}
          <div><Link href="/about#contact">Send us a message</Link></div>
          <div className="mt-3"><Link href="/policies">Shipping, returns and payment</Link></div>
        </div>
        <div className="flex-[1_1_200px]">
          {(socials.length > 0 || !markets.length) && <div className="font-semibold mb-2" style={{ color: "var(--tx)" }}>{socials.length ? "Follow us" : "We accept"}</div>}
          {socials.map(([n, u]) => <div key={n}><a href={u} target="_blank" rel="noopener noreferrer">{n}</a></div>)}
          {markets.length > 0 && <>
            <div className="font-semibold mb-2 mt-4 first:mt-0" style={{ color: "var(--tx)" }}>Also on</div>
            {markets.map((m) => <div key={m.label}><a href={m.url} target="_blank" rel="noopener noreferrer nofollow" className="gold font-semibold">{m.label}</a></div>)}
          </>}
          {(socials.length > 0 || markets.length > 0) && <div className="font-semibold mt-4 mb-2" style={{ color: "var(--tx)" }}>We accept</div>}
          <div>{(payMethods(s).length ? payMethods(s) : ["GCash"]).join(" · ")}</div>
        </div>
      </div>
      <div className="wrap pb-8 text-xs sub">© {new Date().getFullYear()} AV Fragrance. All rights reserved.</div>
    </footer>
  );
}
