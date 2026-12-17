import type { Metadata } from "next";
import { PermintaanForm } from "@/components/permintaan/permintaan-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCategories } from "@/lib/category-repository";
import { getEmployees } from "@/lib/employee-repository";
import { getInventoryItems } from "@/lib/inventory-repository";

export const metadata: Metadata = {
  title: "Permintaan — LACI KESRA",
  description:
    "Halaman pengajuan permintaan barang habis pakai Bagian Kesejahteraan Rakyat Kabupaten Kediri.",
};

export default async function PermintaanPage() {
  const [employees, inventoryItems, categories] = await Promise.all([
    getEmployees(),
    getInventoryItems(),
    getCategories(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
            Permintaan Barang
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-muted">
            Isi data pegawai, lalu tambahkan barang habis pakai yang
            dibutuhkan.
          </p>

          <PermintaanForm
            employees={employees}
            inventoryItems={inventoryItems}
            categories={categories}
          />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
