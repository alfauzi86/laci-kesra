import { ArrowLeft, ArrowRight, Boxes, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  AddItemButton,
  EditItemButton,
} from "@/components/admin/item-form-dialog";
import { DeleteItemButton } from "@/components/admin/delete-item-dialog";
import { StockAdjustButton } from "@/components/admin/stock-adjust-dialog";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { requireAdminSession } from "@/lib/admin-auth";
import { getCategories } from "@/lib/category-repository";
import { formatNumber } from "@/lib/format";
import {
  filterInventory,
  getStockStatus,
  parseDashboardFilters,
  STOCK_STATUSES,
  STOCK_STATUS_LABEL,
} from "@/lib/inventory";
import { getAdminInventoryItems } from "@/lib/inventory-repository";
import { buildNextItemCodeMap } from "@/lib/item-code";
import type { ItemNameCandidate } from "@/lib/item-name";
import { cn } from "@/lib/utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelola Barang — LACI KESRA",
  robots: { index: false, follow: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function buildHref(params: {
  q?: string;
  kategori?: string;
  status?: string;
  halaman?: number;
}): string {
  const search = new URLSearchParams();

  if (params.q) {
    search.set("q", params.q);
  }

  if (params.kategori && params.kategori !== "semua") {
    search.set("kategori", params.kategori);
  }

  if (params.status && params.status !== "semua") {
    search.set("status", params.status);
  }

  if (params.halaman && params.halaman > 1) {
    search.set("halaman", String(params.halaman));
  }

  const query = search.toString();
  return query ? `/admin/barang?${query}` : "/admin/barang";
}

export default async function AdminBarangPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdminSession();

  const [params, categories, items] = await Promise.all([
    searchParams,
    getCategories(),
    getAdminInventoryItems(),
  ]);
  const filters = parseDashboardFilters(params, categories);
  const nextItemCodes = buildNextItemCodeMap(categories, items);
  const itemCandidates: ItemNameCandidate[] = items.map((item) => ({
    id: item.id,
    code: item.code,
    name: item.name,
    categoryId: item.categoryId,
    categoryName: item.categoryName,
    unit: item.unit,
    stock: item.stock,
    isActive: item.isActive,
  }));
  const filtered = filterInventory(items, filters);
  const pageParam = Number(firstValue(params.halaman));
  const pageSize = 10;
  const pageCount = Math.max(Math.ceil(filtered.length / pageSize), 1);
  const page = Math.min(
    Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1,
    pageCount,
  );
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const hasFilters =
    filters.query.length > 0 ||
    filters.category !== "semua" ||
    filters.status !== "semua";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            Barang
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Kelola data barang, kategori, dan pergerakan stok.
          </p>
        </div>
        <AddItemButton
          categories={categories}
          nextItemCodes={nextItemCodes}
          itemCandidates={itemCandidates}
        />
      </div>

      <form
        method="get"
        action="/admin/barang"
        className="mt-4 rounded-2xl border border-line bg-surface p-3.5 sm:p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="cari-barang-admin"
              className="block text-xs font-semibold text-muted"
            >
              Cari nama, kode, atau deskripsi
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="cari-barang-admin"
                name="q"
                type="search"
                defaultValue={filters.query}
                placeholder="Cari barang"
                className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-kategori-admin"
              className="block text-xs font-semibold text-muted"
            >
              Kategori
            </label>
            <select
              id="filter-kategori-admin"
              name="kategori"
              defaultValue={filters.category}
              className="h-11 w-full cursor-pointer rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            >
              <option value="semua">Semua kategori</option>
              {categories.map((category) => (
                <option key={category.slug} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="filter-status-admin"
              className="block text-xs font-semibold text-muted"
            >
              Status stok
            </label>
            <select
              id="filter-status-admin"
              name="status"
              defaultValue={filters.status}
              className="h-11 w-full cursor-pointer rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            >
              <option value="semua">Semua status</option>
              {STOCK_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STOCK_STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Search className="size-4" aria-hidden="true" />
            Terapkan
          </button>
          {hasFilters ? (
            <Link
              href="/admin/barang"
              className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Reset filter
            </Link>
          ) : null}
          <p className="ml-auto text-sm text-muted">
            <span className="font-semibold text-ink">
              {formatNumber(filtered.length)}
            </span>{" "}
            dari {formatNumber(items.length)} barang
          </p>
        </div>
      </form>

      <section aria-label="Daftar barang" className="mt-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {visible.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                <Boxes className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold text-ink">
                Barang tidak ditemukan
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                Coba ubah kata kunci, kategori, atau status stok.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {visible.map((item) => {
                const status = getStockStatus(item);

                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <Link
                      href={`/admin/barang/${item.id}`}
                      className="min-w-0 flex-1 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p
                          className={cn(
                            "text-sm font-semibold leading-snug",
                            item.isActive ? "text-ink" : "text-muted",
                          )}
                        >
                          {item.name}
                        </p>
                        <StockStatusBadge status={status} />
                        {!item.isActive ? (
                          <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-bold leading-4 text-muted">
                            Nonaktif
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs leading-5 text-muted">
                        <span className="font-mono font-medium">
                          {item.code}
                        </span>{" "}
                        · {item.categoryName} · {formatNumber(item.stock)}{" "}
                        {item.unit} · min. {formatNumber(item.minStock)}
                      </p>
                    </Link>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <StockAdjustButton
                        item={{
                          id: item.id,
                          name: item.name,
                          unit: item.unit,
                          stock: item.stock,
                        }}
                      />
                      <EditItemButton
                        item={item}
                        categories={categories}
                        itemCandidates={itemCandidates}
                      />
                      <DeleteItemButton item={item} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {pageCount > 1 ? (
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Halaman {formatNumber(page)} dari {formatNumber(pageCount)}
            </p>
            <div className="flex items-center gap-2">
              {page > 1 ? (
                <Link
                  href={buildHref({
                    q: filters.query,
                    kategori: filters.category,
                    status: filters.status,
                    halaman: page - 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Sebelumnya
                </Link>
              ) : null}
              {page < pageCount ? (
                <Link
                  href={buildHref({
                    q: filters.query,
                    kategori: filters.category,
                    status: filters.status,
                    halaman: page + 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Berikutnya
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </div>
        ) : null}
      </section>
    </>
  );
}
