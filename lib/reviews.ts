// Customer reviews (AV-AR stage25). Only reviews you pressed "Show on website" for in AV-AR,
// from buyers who allowed it, ever reach this site. Nothing here is made up.
import { SUPABASE_URL, supabase } from "@/lib/shop";

export const LONGEVITY = ["Under 4 hours", "4 to 6 hours", "6 to 8 hours", "Over 8 hours"] as const;

export type Review = {
  id: string; product_id: string; product_name: string; sku: string | null; rating: number; comment: string;
  display_name: string; longevity: string | null; photo: string | null; created_at: string;
};
export type Summary = { count: number; average: number; lasting: { answer: string; votes: number; answered: number } | null };

/** Every shown review, newest first, with a link to its photo (photos are private until shown). */
export async function getReviews(): Promise<Review[]> {
  if (!SUPABASE_URL) return [];
  const db = supabase();
  const { data, error } = await db.rpc("shop_reviews_public");
  if (error || !Array.isArray(data)) return [];
  const paths = data.map((r: any) => r.photo_path).filter(Boolean) as string[];
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await db.storage.from("shop-review-photos").createSignedUrls(paths, 60 * 60 * 24 * 7);
    (signed ?? []).forEach((x) => { if (x.path && x.signedUrl) urls.set(x.path, x.signedUrl); });
  }
  return data.map((r: any) => ({
    id: r.id, product_id: r.product_id, product_name: r.product_name, sku: r.sku, rating: Number(r.rating), comment: r.comment,
    display_name: r.display_name, longevity: r.longevity ?? null, photo: r.photo_path ? urls.get(r.photo_path) ?? null : null, created_at: r.created_at,
  }));
}

/** Average stars, and the answer most buyers gave to "How long did it last on you?" */
export function summarize(list: Review[]): Summary | null {
  if (!list.length) return null;
  const average = list.reduce((s, r) => s + r.rating, 0) / list.length;
  const answered = list.filter((r) => r.longevity);
  let lasting: Summary["lasting"] = null;
  if (answered.length) {
    const votes = LONGEVITY.map((a) => ({ answer: a as string, votes: answered.filter((r) => r.longevity === a).length }))
      .sort((a, b) => b.votes - a.votes || LONGEVITY.indexOf(b.answer as any) - LONGEVITY.indexOf(a.answer as any));
    lasting = { ...votes[0], answered: answered.length };
  }
  return { count: list.length, average, lasting };
}

export const reviewDate = (iso: string) => new Date(iso).toLocaleDateString("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", year: "numeric" });
