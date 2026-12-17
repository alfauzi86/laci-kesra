import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { formatDate, formatNumber } from "@/lib/format";
import {
  filterInventory,
  getLatestUpdatedAt,
  hasActiveFilters,
  parseDashboardFilters,
  type CategoryOption,
  type InventoryItem,
  type SearchParamsPromise,
} from "@/lib/inventory";
import { EmptyState } from "./empty-state";
import { FilterBar } from "./filter-bar";
import { InventoryList } from "./inventory-list";

export async function DashboardContent({
  searchParams,
  items,
  categories,
}: {
  searchParams: SearchParamsPromise;
  items: InventoryItem[];
  categories: readonly CategoryOption[];
}) {
  const filters = parseDashboardFilters(await searchParams, categories);
  const visibleItems = filterInventory(items, filters);
  const filtersActive = hasActiveFilters(filters);
  const latestUpdatedAt = getLatestUpdatedAt(items);

  return (
    <>
      <FilterBar filters={filters} categories={categories} />

      <section aria-label="Daftar ketersediaan barang" className="mt-4">
        <div className="flex min-h-11 items-center justify-between gap-3 px-1">
          <p className="text-sm text-muted" aria-live="polite">
            {filtersActive ? (
              <>
                <span className="font-semibold text-ink">
                  {formatNumber(visibleItems.length)}
                </span>{" "}
                dari {formatNumber(items.length)} barang
              </>
            ) : (
              <>
                <span className="font-semibold text-ink">
                  {formatNumber(items.length)}
                </span>{" "}
                barang
              </>
            )}
          </p>

          {filtersActive && visibleItems.length > 0 ? (
            <Link
              href="/"
              scroll={false}
              className="-mr-2 inline-flex h-11 items-center gap-1.5 rounded-lg px-2 text-[13px] font-semibold text-primary transition-colors hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Reset
            </Link>
          ) : null}
        </div>

        {visibleItems.length === 0 ? (
          <EmptyState hasActiveFilters={filtersActive} />
        ) : (
          <InventoryList
            key={`${filters.query}|${filters.category}|${filters.status}`}
            items={visibleItems}
          />
        )}

        <p className="mt-3 px-1 text-[13px] leading-5 text-muted">
          Data diperbarui{" "}
          {latestUpdatedAt ? formatDate(latestUpdatedAt) : "-"}. Menipis berarti
          stok mencapai batas minimum.
        </p>
      </section>
    </>
  );
}
