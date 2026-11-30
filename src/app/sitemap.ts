import type { MetadataRoute } from "next";

// Oeffentliche Seiten fuer Suchmaschinen. Event-Seiten sind private
// Einladungen (siehe robots.ts) und gehoeren nicht hierher.
const PAGES = ["", "/vorlagen", "/erstellen", "/preise/vergleich", "/preise/basic", "/preise/premium", "/preise/premium-plus", "/preise/vip", "/kontakt"];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return PAGES.map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: "monthly",
    priority: path === "" ? 1 : 0.6,
  }));
}
