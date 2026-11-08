import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Floor Plans",
  description: "Builder floor plans for the Fulton, Pinewood and Princeton townhome models in Brook Haven.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
