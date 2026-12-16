import { LogIn } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link
          href="/"
          aria-label="LACI KESRA — kembali ke daftar barang"
          className="-mx-1 inline-flex min-h-11 items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Brand />
        </Link>

        <Link
          href="/admin/login"
          aria-label="Login Admin"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink transition-[border-color,background-color,color,transform] duration-150 hover:border-primary/30 hover:bg-primary-soft hover:text-primary active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-3.5"
        >
          <LogIn className="size-4" aria-hidden="true" />
          <span className="sm:hidden">Admin</span>
          <span className="hidden sm:inline">Login Admin</span>
        </Link>
      </div>
    </header>
  );
}
