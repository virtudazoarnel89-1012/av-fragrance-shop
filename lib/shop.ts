// Data for the AV Fragrance shop. Reads only what the database lets the public read:
// Active products, their sizes and photos, and the shop settings. (AV-AR stage16 + stage17 SQL)
import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const supabase = () => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

// qty = bottles that can be bought now (stock minus bottles held for pre-order customers, AV-AR stage24)
export type Variant = { id: string; label: string; price: number; qty: number; sort: number; preorder: boolean; preorderLeft: number };
export type Photo = { path: string; sort: number };
export type Product = {
  id: string; sku: string; name: string; concentration: string | null; scent_family: string | null;
  notes_top: string | null; notes_middle: string | null; notes_base: string | null; best_for: string[];
  longevity: string | null; description: string | null; is_demo: boolean; created_at: string;
  variants: Variant[]; photos: Photo[];
  // AV-AR stage22: who it's for, and the same product on marketplaces (blank = no button)
  audience: string | null; tiktok_shop_url: string | null; shopee_url: string | null; lazada_url: string | null;
};
export type Settings = {
  shop_name: string; tagline: string; shipping_fee: number; free_shipping_min: number | null; delivery_note: string | null;
  gcash_number: string | null; gcash_name: string | null; bank_name: string | null; bank_account_name: string | null; bank_account_no: string | null;
  contact_email: string | null; contact_mobile: string | null; location: string | null;
  facebook_url: string | null; tiktok_url: string | null; instagram_url: string | null; fda_cpn: string | null; accepting_orders: boolean;
  tiktok_shop_url: string | null; shopee_shop_url: string | null; lazada_shop_url: string | null; show_marketplace_links: boolean;
  preorder_hold_days?: number | null;
  // AV-AR stage25: delivery fee and days for each region
  ship_fee_metro: number; ship_fee_luzon: number; ship_fee_visayas: number; ship_fee_mindanao: number;
  ship_days_metro: string; ship_days_luzon: string; ship_days_visayas: string; ship_days_mindanao: string;
};

export const DEFAULT_SETTINGS: Settings = {
  shop_name: "AV Fragrance", tagline: "Define Your Presence.", shipping_fee: 0, free_shipping_min: null, delivery_note: null,
  gcash_number: null, gcash_name: null, bank_name: null, bank_account_name: null, bank_account_no: null,
  contact_email: null, contact_mobile: null, location: null, facebook_url: null, tiktok_url: null, instagram_url: null, fda_cpn: null, accepting_orders: false,
  tiktok_shop_url: null, shopee_shop_url: null, lazada_shop_url: null, show_marketplace_links: true,
  ship_fee_metro: 0, ship_fee_luzon: 120, ship_fee_visayas: 150, ship_fee_mindanao: 170,
  ship_days_metro: "3 to 4 days", ship_days_luzon: "5 to 7 days", ship_days_visayas: "7 to 10 days", ship_days_mindanao: "7 to 10 days",
};

// The public may read these columns only (never your cost)
const BASE = "id, sku, name, concentration, scent_family, notes_top, notes_middle, notes_base, best_for, longevity, description, is_demo, created_at, ";
const REL = "shop_product_variants(id, label, price, qty, sort), shop_product_photos(path, sort)";
const SELECT = BASE + "audience, tiktok_shop_url, shopee_url, lazada_url, " + REL;
const SELECT_OLD = BASE + REL; // before AV-AR stage22 is run
const missingColumn = (e: { message: string } | null) => !!e && /audience|tiktok_shop_url|shopee_url|lazada_url|column/i.test(e.message);

type Stock = Map<string, { available: number; preorder_on: boolean; preorder_left: number }>;

/** Per size: bottles that can be bought now and pre-order slots left (AV-AR stage24). Empty before stage24 is run. */
export async function getStock(): Promise<Stock> {
  if (!SUPABASE_URL) return new Map();
  const { data, error } = await supabase().rpc("shop_stock_public");
  if (error || !Array.isArray(data)) return new Map();
  return new Map(data.map((r: any) => [r.variant_id, { available: Number(r.available), preorder_on: !!r.preorder_on, preorder_left: Number(r.preorder_left) }]));
}

function shape(r: any, stock: Stock = new Map()): Product {
  return {
    audience: null, tiktok_shop_url: null, shopee_url: null, lazada_url: null,
    ...r, best_for: r.best_for ?? [],
    variants: [...(r.shop_product_variants ?? [])].map((v: any) => {
      const st = stock.get(v.id);
      return { ...v, price: Number(v.price), qty: st ? st.available : v.qty, preorder: !!st?.preorder_on, preorderLeft: st?.preorder_left ?? 0 };
    }).sort((a, b) => a.sort - b.sort),
    photos: [...(r.shop_product_photos ?? [])].sort((a: Photo, b: Photo) => a.sort - b.sort),
  };
}

export async function getProducts(): Promise<Product[]> {
  if (!SUPABASE_URL) return [];
  const q = (sel: string) => supabase().from("shop_products").select(sel).eq("status", "Active").order("is_demo").order("created_at");
  const stockP = getStock();
  let { data, error } = await q(SELECT);
  if (missingColumn(error)) ({ data, error } = await q(SELECT_OLD));
  if (error) { console.error("getProducts", error.message); return []; }
  const stock = await stockP;
  return (data ?? []).map((r) => shape(r, stock)).filter((p) => p.variants.length > 0);
}

export async function getProduct(sku: string): Promise<Product | null> {
  if (!SUPABASE_URL) return null;
  const q = (sel: string) => supabase().from("shop_products").select(sel).eq("status", "Active").eq("sku", sku.toUpperCase()).maybeSingle();
  const stockP = getStock();
  let { data, error } = await q(SELECT);
  if (missingColumn(error)) ({ data } = await q(SELECT_OLD));
  return data ? shape(data, await stockP) : null;
}

export async function getSettings(): Promise<Settings> {
  if (!SUPABASE_URL) return DEFAULT_SETTINGS;
  const { data } = await supabase().from("shop_settings").select("*").eq("id", 1).maybeSingle();
  const merged = { ...DEFAULT_SETTINGS, ...(data ?? {}) };
  const n = (k: keyof Settings) => Number(merged[k] ?? DEFAULT_SETTINGS[k]);
  return {
    ...merged, facebook_url: fbUrl(merged.facebook_url), shipping_fee: Number(data?.shipping_fee ?? 0),
    free_shipping_min: data?.free_shipping_min === null || data?.free_shipping_min === undefined ? null : Number(data.free_shipping_min),
    ship_fee_metro: n("ship_fee_metro"), ship_fee_luzon: n("ship_fee_luzon"), ship_fee_visayas: n("ship_fee_visayas"), ship_fee_mindanao: n("ship_fee_mindanao"),
  };
}

// ---- Opening price (AV-AR stage26) ----
// e.g. ₱349 instead of ₱399 for the first 50 bottles until Jan 15, 2027 (Manila). Set in AV-AR › Shop settings.
// The database decides the real price when the order is placed (shop_place_order with promo_mode "opening").
export type Promo = { on: boolean; price: number; limit: number; left: number; ends: string; label: string; previewOnly: boolean };
export const NO_PROMO: Promo = { on: false, price: 0, limit: 0, left: 0, ends: "", label: "", previewOnly: false };
// Vercel preview builds show the opening price so it can be checked before it goes live (ordering is off there)
const PREVIEW_PROMO: Promo = { on: true, price: 349, limit: 50, left: 50, ends: "2027-01-15", label: "Opening price", previewOnly: true };
export async function getPromo(): Promise<Promo> {
  let p: Promo | null = null;
  if (SUPABASE_URL) {
    const { data, error } = await supabase().rpc("shop_promo_public");
    if (!error && data && typeof data === "object") {
      const d: any = data;
      p = { on: !!d.on, price: Number(d.price), limit: Number(d.limit), left: Number(d.left), ends: String(d.ends ?? ""), label: String(d.label || "Opening price"), previewOnly: false };
    }
  }
  if (process.env.VERCEL_ENV === "preview" && !p?.on) return p ? { ...p, on: true, left: p.left || p.limit, previewOnly: true } : PREVIEW_PROMO;
  return p ?? NO_PROMO;
}
/** The opening price for a bottle that normally costs `price`, or null when the offer doesn't apply */
export const promoFor = (pr: Promo, price: number) => (pr.on && pr.left > 0 && pr.price > 0 && pr.price < price ? pr.price : null);
/** e.g. "Jan 15, 2027" */
export const promoEnds = (pr: Promo) => (pr.ends ? new Date(`${pr.ends}T12:00:00+08:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" }) : "");
/** e.g. "Opening price for the first 50 bottles, until Jan 15, 2027" */
export const promoLine = (pr: Promo) => `${pr.label} for the first ${pr.limit} bottles${pr.ends ? `, until ${promoEnds(pr)}` : ""}`;
/** Splits cart lines into bottles at a kept pre-order price, at the opening price and at the regular price, in cart order (same order as the database) */
export type PricedLine<T> = T & { lockQty: number; lockPrice: number; promoQty: number; promoPrice: number; regQty: number; lineTotal: number };
export function priceLines<T extends { variantId: string; price: number; qty: number }>(lines: T[], pr: Promo, claim: { variant_id: string; qty: number; promo_price: number | null } | null): { lines: PricedLine<T>[]; subtotal: number } {
  let left = pr.on ? pr.left : 0;
  const out = lines.map((l) => {
    const lockPrice = claim && claim.variant_id === l.variantId && claim.promo_price !== null && claim.promo_price < l.price ? claim.promo_price : 0;
    const lockQty = lockPrice ? Math.min(claim!.qty, l.qty) : 0;
    const op = promoFor({ ...pr, left: Math.max(left, 0) }, l.price);
    const promoQty = op !== null ? Math.min(l.qty - lockQty, left) : 0;
    left -= promoQty;
    const regQty = l.qty - lockQty - promoQty;
    return { ...l, lockQty, lockPrice, promoQty, promoPrice: op ?? 0, regQty, lineTotal: lockQty * lockPrice + promoQty * (op ?? 0) + regQty * l.price };
  });
  return { lines: out, subtotal: out.reduce((s, l) => s + l.lineTotal, 0) };
}

// ---- Delivery fee by region (AV-AR stage25) ----
export const REGIONS = ["Metro Manila", "Luzon", "Visayas", "Mindanao"] as const;
export type Region = (typeof REGIONS)[number];
export type Province = { name: string; region: Region };
const KEY: Record<Region, "metro" | "luzon" | "visayas" | "mindanao"> = { "Metro Manila": "metro", Luzon: "luzon", Visayas: "visayas", Mindanao: "mindanao" };
/** Delivery fee for a region before any free-shipping minimum */
export const regionFee = (s: Settings, r: Region) => Number(s[`ship_fee_${KEY[r]}`]);
export const regionDays = (s: Settings, r: Region) => String(s[`ship_days_${KEY[r]}`] || "");
/** Fee for this region and order subtotal (the free-shipping minimum makes any region free) */
export const deliveryFee = (s: Settings, r: Region, subtotal: number) => (s.free_shipping_min !== null && subtotal >= s.free_shipping_min ? 0 : regionFee(s, r));
/** e.g. "free in Metro Manila, ₱120 in Luzon, ₱150 in Visayas and ₱170 in Mindanao" */
export const feeText = (s: Settings) => {
  const parts = REGIONS.map((r) => (regionFee(s, r) ? `${peso(regionFee(s, r))} in ${r}` : `free in ${r}`));
  return parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
};
/** Every province (and Metro Manila) with its region, for the checkout list */
export async function getProvinces(): Promise<Province[]> {
  if (!SUPABASE_URL) return [];
  const { data, error } = await supabase().from("shop_ship_provinces").select("name, region").order("name");
  if (error || !Array.isArray(data)) return [];
  return data.filter((p: any) => (REGIONS as readonly string[]).includes(p.region)) as Province[];
}

// Facebook links pasted from web.facebook.com or m.facebook.com are shown as the standard www.facebook.com address
const fbUrl = (u: string | null) => (u ? u.replace(/^https?:\/\/(web|m|mbasic)\.facebook\.com\//i, "https://www.facebook.com/") : null);

/** The public sees only the city or town of the shop's location, never the street address (e.g. "Taguig City") */
export const publicArea = (loc: string | null) => {
  if (!loc) return null;
  const city = loc.match(/\b([A-Z][A-Za-z\u00f1\u00d1.]*(?:\s[A-Z][A-Za-z\u00f1\u00d1.]*)?\sCity)\b/);
  if (city) return city[1].replace(/^(Pempo|Brgy\.?|Barangay)\s/i, "");
  const parts = loc.split(",").map((x) => x.trim()).filter(Boolean);
  return parts.length > 1 ? parts.slice(-2).join(", ") : null;
};

/** Payment methods that are set up in AV-AR (Shop settings): GCash and/or bank transfer */
export const payMethods = (s: Settings) => [s.gcash_number ? "GCash" : null, s.bank_account_no ? "Bank transfer" : null].filter(Boolean) as string[];
/** e.g. "GCash" or "GCash or bank transfer" (falls back to GCash before any method is set up) */
export const payText = (s: Settings) => { const m = payMethods(s); return m.length ? m.map((x, i) => (i ? x.toLowerCase() : x)).join(" or ") : "GCash"; };

export function photoUrl(path: string) {
  if (/^\/(labels|bottles)\/[a-z-]+\.jpg$/.test(path)) return path; // label artwork and sample bottle photos kept in this site's /public folder
  return `${SUPABASE_URL}/storage/v1/object/public/shop-photos/${path.split("/").map(encodeURIComponent).join("/")}`;
}
export const peso = (n: number) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const productUrl = (p: Pick<Product, "sku">) => `/p/${encodeURIComponent(p.sku.toLowerCase())}`;
export const fromPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price));
export const inStock = (p: Product) => !p.is_demo && p.variants.some((v) => v.qty > 0);
/** A sold-out size that takes pre-orders and still has slots */
export const canPreorder = (p: Product, v: Variant) => !p.is_demo && v.qty < 1 && v.preorder && v.preorderLeft > 0;
export const preorderOpen = (p: Product) => !inStock(p) && p.variants.some((v) => canPreorder(p, v));
export const preorderFull = (p: Product) => !inStock(p) && !p.is_demo && p.variants.some((v) => v.qty < 1 && v.preorder && v.preorderLeft < 1);

// Pre-order customers who were told it's back get a link with ?claim=…; it lets them buy the bottles held for them
export const CLAIM_KEY = "avf-claim";
export type Claim = { token: string; variant_id: string; qty: number; hold_until: string; first_name: string; promo_price: number | null };
export const notesLine = (p: Product) => [p.notes_top, p.notes_middle, p.notes_base].filter(Boolean).join(" · ");

// Shop filters: scent categories, then occasions
export const SCENT_CATEGORIES = ["Fresh & Aquatic", "Woody & Masculine", "Citrus & Aromatic", "Amber & Spicy"];
export const OCCASIONS = ["Everyday", "Special Occasion"];
export const AUDIENCES = ["For him", "For her"];
export const forAudience = (p: Product, a: string) => p.audience === a || p.audience === "Unisex";

// Label artwork shown until real bottle photos are uploaded in AV-AR (files in /public/labels)
const LABELS: Record<string, string> = { haribon: "/labels/haribon.jpg", theos: "/labels/theos.jpg", "velvet paw": "/labels/velvet-paw.jpg", "stardust bloom": "/labels/stardust-bloom.jpg" };
export const labelImage = (p: Pick<Product, "name">) => LABELS[p.name.trim().toLowerCase()] ?? null;

// The drawn bottle for each scent: glass tint, and the meaning of its name for the back of the bottle
export type ScentStory = { label: string; tint: string; quote: string; meaning: string };
const STORIES: Record<string, Omit<ScentStory, "label">> = {
  haribon: { tint: "linear-gradient(160deg,#2a2a2a,#0c0c0c)", quote: "Rise like the king of the sky: calm, proud and impossible to ignore.", meaning: "Haribon: the Philippine eagle, king of birds" },
  theos: { tint: "linear-gradient(160deg,#22304a,#0b1222)", quote: "Quiet strength needs no introduction. Walk in like it was written for you.", meaning: "Theos: Greek for the divine" },
  "velvet paw": { tint: "linear-gradient(160deg,#6a2338,#30101b)", quote: "Soft as velvet, sure as every step. Gentle, and never forgotten.", meaning: "Velvet Paw: grace with quiet confidence" },
  "stardust bloom": { tint: "linear-gradient(160deg,#3a2d5c,#17112a)", quote: "Made of starlight, blooming wherever you go.", meaning: "Stardust Bloom: light that grows" },
};
export function scentStory(p: Pick<Product, "name">): ScentStory | null {
  const k = p.name.trim().toLowerCase(), s = STORIES[k], label = LABELS[k];
  return s && label ? { ...s, label } : null;
}
// Sample pictures of the bottle with its sticker (files in /public/bottles). They come first, ahead of the photos
// uploaded in AV-AR (the sticker artwork, Dec 2026). They are reference pictures, so the shop always shows
// SAMPLE_PHOTO_NOTE with them. When real product photos are uploaded, take the scent out of BOTTLE_PHOTOS.
const BOTTLE_PHOTOS: Record<string, string> = { haribon: "/bottles/haribon.jpg", theos: "/bottles/theos.jpg", "velvet paw": "/bottles/velvet-paw.jpg", "stardust bloom": "/bottles/stardust-bloom.jpg" };
/** The whole sample picture (bottle, its label and the picture's own disclaimer line), for the product page */
export const bottlePhoto = (p: Pick<Product, "name">) => BOTTLE_PHOTOS[p.name.trim().toLowerCase()] ?? null;
/** The bottle alone, cropped from the sample picture, for product cards, the home page and the cart */
export const bottleOnly = (p: Pick<Product, "name">) => bottlePhoto(p)?.replace(/\.jpg$/, "-bottle.jpg") ?? null;
/** true when the product shows a sample bottle picture */
export const showsSamplePhoto = (p: Pick<Product, "name" | "photos">) => !!bottlePhoto(p);
export const SAMPLE_PHOTO_NOTE = "Sample photo for reference only. The actual bottle and label may differ.";
/** The picture saved with a cart line: the sample bottle, else the first uploaded photo, else the label artwork */
export const cartPhoto = (p: Pick<Product, "name" | "photos">) => bottleOnly(p) ?? p.photos[0]?.path ?? labelImage(p);
/** All pictures of a product (full URLs): its sample bottle picture first, then its uploaded photos (else its label artwork) */
export const productImages = (p: Product) => [bottlePhoto(p), ...(p.photos.length ? p.photos.map((x) => photoUrl(x.path)) : [labelImage(p)])].filter(Boolean) as string[];

// "Buy on …" buttons: only marketplaces whose link is filled
export const MARKETS = [{ key: "tiktok_shop_url", label: "TikTok Shop" }, { key: "shopee_url", label: "Shopee" }, { key: "lazada_url", label: "Lazada" }] as const;
const safeUrl = (u: string | null | undefined) => (u && /^https:\/\/[^\s<>"]+$/.test(u) ? u : null);
export const productMarkets = (p: Product) => MARKETS.map((m) => ({ label: m.label, url: safeUrl(p[m.key]) })).filter((m) => m.url) as { label: string; url: string }[];
export const shopMarkets = (s: Settings) => (s.show_marketplace_links === false ? [] :
  [["TikTok Shop", s.tiktok_shop_url], ["Shopee", s.shopee_shop_url], ["Lazada", s.lazada_shop_url]].map(([label, u]) => ({ label: label as string, url: safeUrl(u) })).filter((m) => m.url)) as { label: string; url: string }[];

export const CONCENTRATION_NAMES: Record<string, string> = { EDT: "Eau de Toilette", EDP: "Eau de Parfum", Parfum: "Parfum", "Body mist": "Body mist" };

// ---- Customer's order page (AV-AR stage27) ----
// Opened by the private link in the order's email or text: /order/<token>. Shows only what the customer needs.
export type OrderInfo = {
  order_no: number; created_at: string; status: "Awaiting payment check" | "Paid" | "Shipped" | "Completed" | "Cancelled" | "Payment rejected";
  first_name: string; payment_method: string; reference_no: string; subtotal: number; shipping_fee: number; total: number;
  reject_reason: string | null; courier: string | null; tracking_no: string | null;
  paid_at: string | null; shipped_at: string | null; completed_at: string | null; tries_left: number; resubmitted_at: string | null;
  items: { name: string; label: string; qty: number; price: number; line_total: number }[];
  demo?: boolean;
};
export const isToken = (t: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t);
// Vercel preview builds show a sample rejected order at /order/demo, so the page can be checked before stage27 is live
const DEMO_ORDER: OrderInfo = {
  order_no: 1004, created_at: "2026-12-26T04:07:48Z", status: "Payment rejected", first_name: "Rolan", payment_method: "GCash", reference_no: "61818182",
  subtotal: 349, shipping_fee: 0, total: 349, reject_reason: "the reference number doesn't match the receipt", courier: null, tracking_no: null,
  paid_at: null, shipped_at: null, completed_at: null, tries_left: 3, resubmitted_at: null,
  items: [{ name: "Theos", label: "50 ml", qty: 1, price: 349, line_total: 349 }], demo: true,
};
export async function getOrderInfo(token: string): Promise<OrderInfo | null> {
  if (token === "demo" && process.env.VERCEL_ENV !== "production") return DEMO_ORDER;
  if (!SUPABASE_URL || !isToken(token)) return null;
  const { data, error } = await supabase().rpc("shop_order_status", { p_token: token });
  if (error || !data) return null;
  const d: any = data;
  return { ...d, subtotal: Number(d.subtotal), shipping_fee: Number(d.shipping_fee), total: Number(d.total), tries_left: Number(d.tries_left),
    items: (d.items ?? []).map((i: any) => ({ ...i, qty: Number(i.qty), price: Number(i.price), line_total: Number(i.line_total) })) };
}
