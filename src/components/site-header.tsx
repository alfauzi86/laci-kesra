import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-[var(--header-height)] max-w-3xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        <Link
          href="/"
          aria-label="LACI KESRA — kembali ke daftar barang"
          className="-mx-1 inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:hidden"
        >
          <BrandMark className="size-10 rounded-xl" />
          <span className="flex h-10 min-w-0 flex-col justify-between">
            <span className="text-[17px] font-extrabold leading-none tracking-[-0.025em] text-ink">
              LACI <span className="text-primary">KESRA</span>
            </span>
            <span className="max-w-[124px] text-balance text-[10px] font-medium leading-[11px] text-muted">
              Layanan Administrasi dan Catatan Inventaris Kesra
            </span>
          </span>
        </Link>

        <Link
          href="/"
          aria-label="LACI KESRA — kembali ke daftar barang"
          className="-mx-1 hidden min-h-11 items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex"
        >
          <span className="flex items-start gap-2.5">
            <BrandMark className="size-9 rounded-[11px]" />
            <span className="flex h-9 flex-col justify-between">
              <span className="text-[17px] font-extrabold leading-none tracking-[-0.025em] text-ink">
                LACI <span className="text-primary">KESRA</span>
              </span>
              <span className="text-[11px] font-medium leading-4 text-muted">
                Layanan Administrasi dan Catatan Inventaris Kesra
              </span>
            </span>
          </span>
        </Link>

        <Link
          href="/permintaan"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-2 text-[13px] font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100 sm:gap-2 sm:px-3.5 sm:text-sm"
        >
          <FilePlus2 className="size-4" aria-hidden="true" />
          <span className="sm:hidden">Permintaan</span>
          <span className="hidden sm:inline">Buat Permintaan</span>
        </Link>
      </div>
    </header>
  );
}
