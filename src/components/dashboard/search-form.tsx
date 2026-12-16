"use client";

import { LoaderCircle, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  buildDashboardHref,
  type CategoryFilter,
  type StockStatusFilter,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";

type SearchFormProps = {
  initialQuery: string;
  category: CategoryFilter;
  status: StockStatusFilter;
};

export function SearchForm({
  initialQuery,
  category,
  status,
}: SearchFormProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  function navigate(nextQuery: string) {
    startTransition(() => {
      router.push(
        buildDashboardHref({ query: nextQuery, category, status }),
        { scroll: false },
      );
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) {
      return;
    }

    const nextQuery = query.trim();

    if (nextQuery === initialQuery) {
      return;
    }

    navigate(nextQuery);
  }

  function handleClear() {
    setQuery("");
    inputRef.current?.focus();

    if (initialQuery && !isPending) {
      navigate("");
    }
  }

  return (
    <form
      method="get"
      action="/"
      role="search"
      aria-label="Cari barang"
      onSubmit={handleSubmit}
      className="mt-5 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_1px_2px_rgba(24,34,30,0.04)] transition-[border-color,box-shadow] duration-200 focus-within:border-primary/45 focus-within:shadow-[0_2px_8px_rgba(28,91,71,0.08)] focus-within:ring-2 focus-within:ring-primary/10 sm:mt-6"
    >
      {category !== "semua" ? (
        <input type="hidden" name="kategori" value={category} />
      ) : null}
      {status !== "semua" ? (
        <input type="hidden" name="status" value={status} />
      ) : null}

      <div className="flex items-center gap-1.5">
        <div className="relative flex min-w-0 flex-1 items-center">
          <Search
            className="pointer-events-none absolute left-3 size-[18px] text-muted"
            aria-hidden="true"
          />
          <label htmlFor="inventory-search" className="sr-only">
            Cari nama atau kode barang
          </label>
          <input
            ref={inputRef}
            id="inventory-search"
            name="q"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari barang"
            autoComplete="off"
            enterKeyHint="search"
            className={cn(
              "h-11 w-full min-w-0 rounded-xl bg-transparent pl-10 text-base font-medium text-ink outline-none placeholder:font-normal placeholder:text-muted",
              query.length > 0 ? "pr-11" : "pr-2",
            )}
          />
          {query.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Hapus kata pencarian"
              className="absolute right-0 inline-flex size-11 items-center justify-center rounded-xl text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <button
          type="submit"
          disabled={isPending}
          aria-label={isPending ? "Mencari barang" : "Cari barang"}
          className="inline-flex h-11 min-w-[68px] shrink-0 items-center justify-center rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75 motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          {isPending ? (
            <LoaderCircle
              className="size-[18px] animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          ) : (
            "Cari"
          )}
        </button>
      </div>
    </form>
  );
}
