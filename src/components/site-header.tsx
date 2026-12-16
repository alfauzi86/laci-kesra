import { FilePlus2 } from "lucide-react";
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
          href="/permintaan"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-2.5 text-[13px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100 sm:gap-2 sm:px-3.5 sm:text-sm"
        >
          <FilePlus2 className="size-4" aria-hidden="true" />
          <span className="sm:hidden">Permintaan</span>
          <span className="hidden sm:inline">Buat Permintaan</span>
        </Link>
      </div>
    </header>
  );
}
