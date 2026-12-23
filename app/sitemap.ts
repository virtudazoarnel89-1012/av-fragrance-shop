import type { MetadataRoute } from "next";
import { SITE_URL, getProducts, productUrl } from "@/lib/shop";

export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = (await getProducts()).filter((p) => !p.is_demo);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/policies`, changeFrequency: "monthly", priority: 0.4 },
    ...products.map((p) => ({ url: `${SITE_URL}${productUrl(p)}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
