import { LogIn, PackageSearch } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-10 sm:mt-14">
      <div className="mx-auto max-w-3xl border-t border-line px-4 py-6 text-center text-[13px] leading-5 text-muted sm:px-6">
        <p className="font-semibold text-ink">LACI KESRA</p>
        <p className="mt-0.5">
          Layanan Administrasi dan Catatan Inventaris Bagian Kesejahteraan
          Rakyat Kabupaten Kediri.
        </p>
        <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2">
          <Link
            href="/lacak"
            aria-label="Lacak Permintaan"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <PackageSearch className="size-3.5" aria-hidden="true" />
            Lacak Permintaan
          </Link>
          <Link
            href="/admin/login"
            aria-label="Login Admin"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <LogIn className="size-3.5" aria-hidden="true" />
            Login Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
