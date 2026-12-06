import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/admin", "/api/revalidate"],
    },
    sitemap: "https://www.brook-haven.org/sitemap.xml",
  };
}
