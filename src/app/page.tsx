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
import { getCategories } from "@/lib/category-repository";
import {
  parseDashboardFilters,
  type CategoryOption,
  type SearchParamsPromise,
} from "@/lib/inventory";
import { getInventoryItems } from "@/lib/inventory-repository";

async function SearchSection({
  searchParams,
  categories,
}: {
  searchParams: SearchParamsPromise;
  categories: readonly CategoryOption[];
}) {
  const filters = parseDashboardFilters(await searchParams, categories);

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
  const [items, categories] = await Promise.all([
    getInventoryItems(),
    getCategories(),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
            Ketersediaan Barang
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-muted">
            Cari barang untuk melihat sisa stok sebelum mengajukan permintaan.
          </p>

          <StockSummary items={items} />

          <Suspense fallback={<SearchSkeleton />}>
            <SearchSection searchParams={searchParams} categories={categories} />
          </Suspense>

          <Suspense fallback={<ListSkeleton />}>
            <DashboardContent
              searchParams={searchParams}
              items={items}
              categories={categories}
            />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
