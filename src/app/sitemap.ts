import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/public-site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/help", "/privacy"].map((path) => ({ url: new URL(path, siteUrl).href }));
}
