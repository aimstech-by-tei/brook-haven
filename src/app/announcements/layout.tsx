import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Announcements",
  description: "Official Brook Haven HOA announcements, election notices, meeting updates and community letters.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
