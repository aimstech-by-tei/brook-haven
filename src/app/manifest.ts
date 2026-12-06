import type { MetadataRoute } from "next";

/** Lets residents install the portal as an app on phones and desktops. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Brook Haven HOA Community Portal",
    short_name: "Brook Haven",
    description:
      "Bylaws, trash schedules, board meetings, announcements and management contacts for Brook Haven residents.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#f8fafc",
    theme_color: "#022c22",
    categories: ["lifestyle", "utilities"],
    icons: [
      { src: "/favicon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
    shortcuts: [
      { name: "Documents", short_name: "Docs", url: "/documents" },
      { name: "Trash schedule", short_name: "Trash", url: "/services" },
      { name: "Calendar", url: "/calendar" },
      { name: "Search", url: "/search" },
    ],
  };
}
