import { FilePlus2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import {
  ListSkeleton,
  SearchSkeleton,
} from "@/components/dashboard/loading-skeletons";
import { SearchForm } from "@/components/dashboard/search-form";
import { StockSummary } from "@/components/dashboard/stock-summary";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  parseDashboardFilters,
  type SearchParamsPromise,
} from "@/lib/inventory";
import { getInventoryItems } from "@/lib/inventory-repository";

async function SearchSection({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const filters = parseDashboardFilters(await searchParams);

  return (
    <SearchForm
      key={`${filters.query}|${filters.category}|${filters.status}`}
      initialQuery={filters.query}
      category={filters.category}
      status={filters.status}
    />
  );
}

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const items = await getInventoryItems();

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
          <span className="inline-flex items-center rounded-full bg-note-soft px-2.5 py-1 text-xs font-semibold leading-4 text-note">
            Data contoh
          </span>
          <h1 className="mt-2.5 text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
            Ketersediaan Barang
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-muted">
            Cari barang untuk melihat sisa stok sebelum mengajukan permintaan.
          </p>

          <StockSummary items={items} />

          <Link
            href="/permintaan"
            className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-[15px] font-semibold text-white shadow-[0_2px_8px_rgba(28,91,71,0.16)] transition-[background-color,box-shadow,transform] duration-150 hover:bg-primary-strong hover:shadow-[0_3px_12px_rgba(28,91,71,0.2)] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100 sm:mt-4 sm:w-auto sm:px-5"
          >
            <FilePlus2 className="size-[18px]" aria-hidden="true" />
            Buat Permintaan
          </Link>

          <Suspense fallback={<SearchSkeleton />}>
            <SearchSection searchParams={searchParams} />
          </Suspense>

          <Suspense fallback={<ListSkeleton />}>
            <DashboardContent searchParams={searchParams} items={items} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
