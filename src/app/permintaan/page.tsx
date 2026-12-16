import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Permintaan — LACI KESRA",
  description:
    "Halaman pengajuan permintaan barang habis pakai Bagian Kesejahteraan Rakyat Kabupaten Kediri.",
};

export default function PermintaanPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
            Halaman Permintaan
          </h1>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
