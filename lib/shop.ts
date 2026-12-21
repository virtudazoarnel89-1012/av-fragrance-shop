// Data for the AV Fragrance shop. Reads only what the database lets the public read:
// Active products, their sizes and photos, and the shop settings. (AV-AR stage16 + stage17 SQL)
import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const supabase = () => createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

export type Variant = { id: string; label: string; price: number; qty: number; sort: number };
export type Photo = { path: string; sort: number };
export type Product = {
  id: string; sku: string; name: string; concentration: string | null; scent_family: string | null;
  notes_top: string | null; notes_middle: string | null; notes_base: string | null; best_for: string[];
  longevity: string | null; description: string | null; is_demo: boolean; created_at: string;
  variants: Variant[]; photos: Photo[];
};
export type Settings = {
  shop_name: string; tagline: string; shipping_fee: number; free_shipping_min: number | null; delivery_note: string | null;
  gcash_number: string | null; gcash_name: string | null; bank_name: string | null; bank_account_name: string | null; bank_account_no: string | null;
  contact_email: string | null; contact_mobile: string | null; location: string | null;
  facebook_url: string | null; tiktok_url: string | null; instagram_url: string | null; fda_cpn: string | null; accepting_orders: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  shop_name: "AV Fragrance", tagline: "Define Your Presence.", shipping_fee: 0, free_shipping_min: null, delivery_note: null,
  gcash_number: null, gcash_name: null, bank_name: null, bank_account_name: null, bank_account_no: null,
  contact_email: null, contact_mobile: null, location: null, facebook_url: null, tiktok_url: null, instagram_url: null, fda_cpn: null, accepting_orders: false,
};

// The public may read these columns only (never your cost)
const SELECT = "id, sku, name, concentration, scent_family, notes_top, notes_middle, notes_base, best_for, longevity, description, is_demo, created_at, " +
  "shop_product_variants(id, label, price, qty, sort), shop_product_photos(path, sort)";

function shape(r: any): Product {
  return {
    ...r, best_for: r.best_for ?? [],
    variants: [...(r.shop_product_variants ?? [])].map((v: any) => ({ ...v, price: Number(v.price) })).sort((a, b) => a.sort - b.sort),
    photos: [...(r.shop_product_photos ?? [])].sort((a: Photo, b: Photo) => a.sort - b.sort),
  };
}

export async function getProducts(): Promise<Product[]> {
  if (!SUPABASE_URL) return [];
  const { data, error } = await supabase().from("shop_products").select(SELECT).eq("status", "Active").order("is_demo").order("created_at");
  if (error) { console.error("getProducts", error.message); return []; }
  return (data ?? []).map(shape).filter((p) => p.variants.length > 0);
}

export async function getProduct(sku: string): Promise<Product | null> {
  if (!SUPABASE_URL) return null;
  const { data } = await supabase().from("shop_products").select(SELECT).eq("status", "Active").eq("sku", sku.toUpperCase()).maybeSingle();
  return data ? shape(data) : null;
}

export async function getSettings(): Promise<Settings> {
  if (!SUPABASE_URL) return DEFAULT_SETTINGS;
  const { data } = await supabase().from("shop_settings").select("*").eq("id", 1).maybeSingle();
  return { ...DEFAULT_SETTINGS, ...(data ?? {}), shipping_fee: Number(data?.shipping_fee ?? 0), free_shipping_min: data?.free_shipping_min === null || data?.free_shipping_min === undefined ? null : Number(data.free_shipping_min) };
}

export function photoUrl(path: string) {
  return `${SUPABASE_URL}/storage/v1/object/public/shop-photos/${path.split("/").map(encodeURIComponent).join("/")}`;
}
export const peso = (n: number) => "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const productUrl = (p: Pick<Product, "sku">) => `/p/${encodeURIComponent(p.sku.toLowerCase())}`;
export const fromPrice = (p: Product) => Math.min(...p.variants.map((v) => v.price));
export const inStock = (p: Product) => !p.is_demo && p.variants.some((v) => v.qty > 0);
export const notesLine = (p: Product) => [p.notes_top, p.notes_middle, p.notes_base].filter(Boolean).join(" · ");

// Shop filters: scent categories, then occasions
export const SCENT_CATEGORIES = ["Fresh & Aquatic", "Woody & Masculine", "Citrus & Aromatic", "Amber & Spicy"];
export const OCCASIONS = ["Everyday", "Special Occasion"];
export const CONCENTRATION_NAMES: Record<string, string> = { EDT: "Eau de Toilette", EDP: "Eau de Parfum", Parfum: "Parfum", "Body mist": "Body mist" };
