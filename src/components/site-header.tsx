import Link from "next/link";
import { Brand } from "@/components/brand";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link
          href="/"
          aria-label="LACI KESRA — kembali ke daftar barang"
          className="-mx-1 inline-flex min-h-11 items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Brand />
        </Link>

        <span className="inline-flex shrink-0 items-center rounded-full bg-note-soft px-2.5 py-1 text-xs font-semibold leading-4 text-note">
          Data contoh
        </span>
      </div>
    </header>
  );
}
