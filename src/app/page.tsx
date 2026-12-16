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
