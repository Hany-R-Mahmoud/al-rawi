import type { Metadata } from "next";

const origin = process.env.SITE_URL ?? process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? "https://al-rawi-rss.vercel.app";
export const siteUrl = new URL(origin.includes("://") ? origin : `https://${origin}`);

export function pageMetadata(path: string, title: string, description: string, index = true): Metadata {
  const image = { url: "/social-card.png", width: 1200, height: 630, alt: "Al-Rawi | الراوي" };
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index, follow: true },
    openGraph: { title, description, url: path, type: "website", siteName: "Al-Rawi", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
