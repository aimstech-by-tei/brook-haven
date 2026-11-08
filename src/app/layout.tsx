import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BackToTop } from "@/components/layout/BackToTop";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.brook-haven.org"),
  title: {
    default: "Brook Haven HOA | Official Community Portal (Manassas, VA)",
    template: "%s | Brook Haven HOA",
  },
  description:
    "Official website for Brook Haven Homeowners Association in Manassas, VA. Access bylaws, architectural standards, trash schedules, meeting minutes, and board contacts.",
  applicationName: "Brook Haven HOA",
  keywords: ["Brook Haven HOA", "Manassas", "homeowners association", "bylaws", "ARC request", "trash schedule"],
  openGraph: {
    type: "website",
    siteName: "Brook Haven HOA",
    title: "Brook Haven HOA | Official Community Portal",
    description: "Bylaws, architectural standards, trash schedules, meeting minutes and board contacts for Brook Haven residents.",
    locale: "en_US",
  },
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#022c22",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 font-sans text-slate-900">
        <a
          href="#main-content"
          className="sr-only z-[60] rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" className="flex-1" tabIndex={-1}>
          {children}
        </main>
        <Footer />
        <BackToTop />
      </body>
    </html>
  );
}
