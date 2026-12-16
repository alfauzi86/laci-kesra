import { LogIn } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-10 sm:mt-14">
      <div className="mx-auto max-w-3xl border-t border-line px-4 py-6 text-center text-[13px] leading-5 text-muted sm:px-6">
        <p className="font-semibold text-ink">LACI KESRA · Data contoh</p>
        <p className="mt-0.5">
          Pengajuan permintaan dilakukan melalui petugas administrasi Kesra.
        </p>
        <Link
          href="/admin/login"
          aria-label="Login Admin"
          className="mt-1 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <LogIn className="size-3.5" aria-hidden="true" />
          Login Admin
        </Link>
      </div>
    </footer>
  );
}
