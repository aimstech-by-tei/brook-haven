import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Search",
  description: "Search Brook Haven HOA documents, announcements, services and board information.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
