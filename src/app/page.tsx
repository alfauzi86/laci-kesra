import { Suspense } from "react";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import {
  ListSkeleton,
  SearchSkeleton,
} from "@/components/dashboard/loading-skeletons";
import { SearchForm } from "@/components/dashboard/search-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import {
  parseDashboardFilters,
  type SearchParamsPromise,
} from "@/lib/inventory";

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

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
            Ketersediaan Barang
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-muted">
            Cari barang untuk melihat sisa stok sebelum mengajukan permintaan.
          </p>

          <Suspense fallback={<SearchSkeleton />}>
            <SearchSection searchParams={searchParams} />
          </Suspense>

          <Suspense fallback={<ListSkeleton />}>
            <DashboardContent searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
