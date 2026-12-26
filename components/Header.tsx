"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/components/Cart";
import { Moon, Sun, ShoppingBag, Menu, X } from "lucide-react";
import PromoBar from "@/components/PromoBar";
import { NO_PROMO, type Promo } from "@/lib/shop";

// The "AV Fragrance by Rolan & Shon" wordmark, as real text so it stays sharp and readable.
// Colour --goldtx: champagne gold on the dark theme, a deeper gold on the light theme (passes contrast on white).
export function Logo({ small }: { small?: boolean }) {
  const s = small ? { av: 36, line: 32, word: 16, by: 13, gap: 10 } : { av: 46, line: 40, word: 20, by: 15, gap: 13 };
  return (
    <span className="inline-flex items-center serif" style={{ gap: s.gap, color: "var(--goldtx)" }} aria-label="AV Fragrance by Rolan & Shon" role="img">
      <span aria-hidden="true" style={{ fontWeight: 700, fontSize: s.av, lineHeight: 1, letterSpacing: ".02em" }}>AV</span>
      <span aria-hidden="true" style={{ width: 2, height: s.line, background: "var(--goldtx)" }} />
      <span aria-hidden="true" className="flex flex-col" style={{ gap: 4 }}>
        <span style={{ fontWeight: 700, fontSize: s.word, lineHeight: 1, letterSpacing: ".3em" }}>FRAGRANCE</span>
        <span style={{ fontWeight: 600, fontStyle: "italic", fontSize: s.by, lineHeight: 1 }}>by Rolan &amp; Shon</span>
      </span>
    </span>
  );
}

export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => { setLight(document.documentElement.classList.contains("light")); }, []);
  function flip() {
    const next = !light;
    document.documentElement.classList.toggle("light", next);
    try { localStorage.setItem("avf-theme", next ? "light" : "dark"); } catch {}
    setLight(next);
  }
  return (
    <button className="icon-btn" onClick={flip} aria-label={light ? "Switch to dark theme" : "Switch to light theme"} title={light ? "Dark theme" : "Light theme"}>
      {light ? <Moon size={19} /> : <Sun size={19} />}
    </button>
  );
}

export default function Header({ notice, promo = NO_PROMO, regular = null }: { notice: string; promo?: Promo; regular?: number | null }) {
  const { count, ready } = useCart();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  // The banner + header stay fixed at the top while scrolling. Their height is shared as --hdr
  // so jump links (#shop, #contact) and the checkout summary stop just below the header, not under it.
  const bar = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const setH = () => document.documentElement.style.setProperty("--hdr", `${el.offsetHeight}px`);
    setH();
    const ro = new ResizeObserver(setH);
    ro.observe(el);
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { ro.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, []);
  const nav = [{ href: "/#shop", label: "Shop" }, { href: "/about", label: "About" }, { href: "/policies", label: "Shipping & returns" }, { href: "/about#contact", label: "Contact" }];
  return (
    <div ref={bar} className="sticky top-0 z-50" style={{ background: "var(--bg)", boxShadow: scrolled ? "0 6px 18px rgba(0,0,0,.28)" : undefined, transition: "box-shadow .2s" }}>
      <PromoBar promo={promo} regular={regular} />
      <div style={{ background: "var(--gold)", color: "#101010" }} className="text-center text-[13px] font-semibold px-4 py-2">{notice}</div>
      <header className="wrap flex items-center gap-4 py-3 md:py-4" style={{ borderBottom: path === "/" && !scrolled ? undefined : "1px solid var(--line)" }}>
        <button className="icon-btn md:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button>
        <Link href="/" aria-label="AV Fragrance home" className="no-underline mx-auto md:mx-0"><Logo /></Link>
        <nav aria-label="Main" className="hidden md:flex gap-7 ml-auto text-[15px]">
          {nav.map((n) => <Link key={n.href} href={n.href} className="no-underline hover:underline underline-offset-4">{n.label}</Link>)}
        </nav>
        <div className="flex gap-2 md:ml-2">
          <ThemeToggle />
          <Link href="/cart" className="icon-btn" aria-label={`Cart, ${ready ? count : 0} item${count === 1 ? "" : "s"}`}>
            <ShoppingBag size={20} />
            {ready && count > 0 && <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full text-[11px] font-bold flex items-center justify-center" style={{ background: "var(--gold)", color: "#101010" }}>{count}</span>}
          </Link>
        </div>
      </header>
      {open && (
        <nav aria-label="Mobile" className="md:hidden wrap pb-4 flex flex-col gap-1">
          {nav.map((n) => <Link key={n.href} href={n.href} className="py-3 text-lg no-underline" style={{ borderBottom: "1px solid var(--line)" }}>{n.label}</Link>)}
        </nav>
      )}
    </div>
  );
}
