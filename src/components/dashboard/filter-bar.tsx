import Link from "next/link";
import {
  STOCK_STATUSES,
  STOCK_STATUS_LABEL,
  buildDashboardHref,
  type CategoryOption,
  type DashboardFilters,
  type StockStatusFilter,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";
import { CategorySelect } from "./category-select";

const STATUS_TABS: ReadonlyArray<{
  value: StockStatusFilter;
  label: string;
}> = [
  { value: "semua", label: "Semua" },
  ...STOCK_STATUSES.map((status) => ({
    value: status,
    label: STOCK_STATUS_LABEL[status],
  })),
];

export function FilterBar({
  filters,
  categories,
}: {
  filters: DashboardFilters;
  categories: readonly CategoryOption[];
}) {
  return (
    <section
      aria-label="Filter barang"
      className="sticky top-[var(--header-height)] z-30 -mx-4 mt-2 flex flex-col gap-2.5 border-b border-line/70 bg-canvas/95 px-4 pb-3 pt-3 backdrop-blur-md sm:-mx-6 sm:mt-3 sm:flex-row sm:items-center sm:gap-3 sm:px-6"
    >
      <nav
        aria-label="Filter status stok"
        className="grid flex-1 grid-cols-4 gap-1 rounded-2xl bg-[#eceeea] p-1"
      >
        {STATUS_TABS.map((tab) => {
          const active = filters.status === tab.value;

          return (
            <Link
              key={tab.value}
              href={buildDashboardHref({ ...filters, status: tab.value })}
              scroll={false}
              aria-current={active ? "true" : undefined}
              className={cn(
                "inline-flex h-11 items-center justify-center rounded-xl px-1.5 text-[13px] font-semibold leading-none transition-[background-color,color,box-shadow,transform] duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100 sm:text-sm",
                active
                  ? "bg-primary text-white shadow-sm"
                  : "text-muted hover:bg-white/70 hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <CategorySelect filters={filters} categories={categories} />
    </section>
  );
}
