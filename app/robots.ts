import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/shop";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/cart", "/order-received", "/order/"] }], sitemap: `${SITE_URL}/sitemap.xml` };
}
