import type { MetadataRoute } from "next";
import { getAnnouncements } from "@/lib/cms";

const BASE = "https://www.brook-haven.org";

const ROUTES = [
  { path: "", priority: 1 },
  { path: "/documents", priority: 0.9 },
  { path: "/services", priority: 0.8 },
  { path: "/announcements", priority: 0.8 },
  { path: "/calendar", priority: 0.7 },
  { path: "/contact", priority: 0.7 },
  { path: "/management", priority: 0.7 },
  { path: "/directory", priority: 0.6 },
  { path: "/floor-plans", priority: 0.5 },
  { path: "/search", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const announcements = await getAnnouncements();

  return [
    ...ROUTES.map((r) => ({ url: `${BASE}${r.path}`, priority: r.priority })),
    ...announcements.map((a) => ({
      url: `${BASE}/announcements/${a.slug}`,
      ...(a.isoDate ? { lastModified: a.isoDate } : {}),
      priority: 0.4,
    })),
  ];
}
