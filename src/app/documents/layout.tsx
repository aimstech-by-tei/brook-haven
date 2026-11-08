import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Document Hub",
  description: "Download Brook Haven HOA bylaws, covenants, policy resolutions, architectural standards, floor plans and meeting minutes.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
