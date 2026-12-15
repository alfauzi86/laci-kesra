import { LogIn } from "lucide-react";
import Link from "next/link";
import { Brand } from "@/components/brand";

const badgeClassName =
  "inline-flex shrink-0 items-center rounded-full bg-note-soft px-2.5 py-1 text-xs font-semibold leading-4 text-note";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-2.5 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-0">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            aria-label="LACI KESRA — kembali ke daftar barang"
            className="-mx-1 inline-flex min-h-11 items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Brand />
          </Link>

          <span className={`${badgeClassName} sm:hidden`}>Data contoh</span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className={`${badgeClassName} hidden sm:inline-flex`}>
            Data contoh
          </span>

          <Link
            href="/admin/login"
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-none"
          >
            <LogIn className="size-4" aria-hidden="true" />
            Login Admin
          </Link>
        </div>
      </div>
    </header>
  );
}
