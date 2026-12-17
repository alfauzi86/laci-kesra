"use client";

import { ChevronDown, ListFilter } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition, type ChangeEvent } from "react";
import {
  buildDashboardHref,
  type CategoryFilter,
  type CategoryOption,
  type DashboardFilters,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";

export function CategorySelect({
  filters,
  categories,
}: {
  filters: DashboardFilters;
  categories: readonly CategoryOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const category = event.target.value as CategoryFilter;

    startTransition(() => {
      router.push(buildDashboardHref({ ...filters, category }), {
        scroll: false,
      });
    });
  }

  return (
    <div className="relative sm:w-44">
      <ListFilter
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
      <label htmlFor="filter-kategori" className="sr-only">
        Filter kategori
      </label>
      <select
        key={`${filters.query}|${filters.category}|${filters.status}`}
        id="filter-kategori"
        name="kategori"
        defaultValue={filters.category}
        onChange={handleChange}
        aria-busy={isPending}
        className={cn(
          "h-11 w-full cursor-pointer appearance-none rounded-xl border border-line bg-surface pl-9 pr-9 text-base font-semibold text-ink outline-none transition-[border-color,background-color,box-shadow,opacity] duration-150 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 motion-reduce:transition-none sm:text-sm",
          filters.category !== "semua" &&
            "border-primary/35 bg-primary-soft",
          isPending && "opacity-70",
        )}
      >
        <option value="semua">Semua kategori</option>
        {categories.map((category) => (
          <option key={category.slug} value={category.slug}>
            {category.name}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </div>
  );
}
