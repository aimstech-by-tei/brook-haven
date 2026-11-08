import Link from "next/link";
import { Compass, FileText, Home, Search } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
        <Compass className="h-8 w-8" />
      </div>
      <p className="text-sm font-semibold text-emerald-700">404 · Page not found</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-slate-600">
        The page may have moved when the site was redesigned. Try searching, or head to one of these instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/">
          <Home className="h-4 w-4" /> Home
        </ButtonLink>
        <ButtonLink href="/search" variant="outline">
          <Search className="h-4 w-4" /> Search the site
        </ButtonLink>
        <ButtonLink href="/documents" variant="outline">
          <FileText className="h-4 w-4" /> Documents
        </ButtonLink>
      </div>
      <p className="mt-10 text-sm text-slate-500">
        Still stuck?{" "}
        <Link href="/contact" className="font-semibold text-emerald-700 hover:underline">
          Contact the board
        </Link>
      </p>
    </div>
  );
}
