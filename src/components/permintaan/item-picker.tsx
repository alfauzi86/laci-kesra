"use client";

import {
  ArrowLeft,
  ChevronDown,
  ListFilter,
  Plus,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { formatNumber } from "@/lib/format";
import {
  filterInventory,
  getStockStatus,
  type CategoryFilter,
  type CategoryOption,
  type InventoryItem,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";

const fieldClassName =
  "h-11 w-full rounded-xl border border-line bg-surface text-base text-ink outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm";

type ItemPickerProps = {
  items: InventoryItem[];
  categories: readonly CategoryOption[];
  addedItemIds: ReadonlySet<string>;
  onAdd: (item: InventoryItem, quantity: number) => void;
};

export function ItemPicker({
  items,
  categories,
  addedItemIds,
  onAdd,
}: ItemPickerProps) {
  const [category, setCategory] = useState<CategoryFilter>("semua");
  const [query, setQuery] = useState("");
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [quantityError, setQuantityError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredItems = filterInventory(items, {
    query,
    category,
    status: "semua",
  });

  function selectItem(item: InventoryItem) {
    setSelectedItem(item);
    setQuantity("1");
    setQuantityError(null);
  }

  function backToList() {
    setSelectedItem(null);
    setQuantityError(null);
  }

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedItem) {
      return;
    }

    const parsedQuantity = Number(quantity);

    if (
      quantity.trim() === "" ||
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < 1
    ) {
      setQuantityError("Jumlah harus bilangan bulat minimal 1.");
      return;
    }

    if (parsedQuantity > selectedItem.stock) {
      setQuantityError(
        `Jumlah melebihi sisa stok (${formatNumber(selectedItem.stock)} ${selectedItem.unit}).`,
      );
      return;
    }

    onAdd(selectedItem, parsedQuantity);
  }

  if (selectedItem) {
    const status = getStockStatus(selectedItem);

    return (
      <form
        onSubmit={handleAdd}
        noValidate
        aria-label="Jumlah barang"
        className="min-h-0 overflow-y-auto px-4 py-4"
      >
        <div className="rounded-xl border border-line bg-canvas/70 p-3.5">
          <p className="text-[15px] font-semibold leading-snug tracking-[-0.005em] text-ink">
            {selectedItem.name}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs leading-5 text-muted">
            <span className="font-mono font-medium">{selectedItem.code}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedItem.categoryName}</span>
          </p>

          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-ink tabular-nums">
              Sisa {formatNumber(selectedItem.stock)}{" "}
              <span className="text-xs font-medium text-muted">
                {selectedItem.unit}
              </span>
            </p>
            <StockStatusBadge status={status} />
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <label
            htmlFor="jumlah-barang-diminta"
            className="block text-sm font-semibold text-ink"
          >
            Jumlah
          </label>
          <div className="flex items-center gap-2">
            <input
              id="jumlah-barang-diminta"
              name="jumlah"
              type="number"
              inputMode="numeric"
              min={1}
              max={selectedItem.stock}
              step={1}
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);

                if (quantityError) {
                  setQuantityError(null);
                }
              }}
              aria-invalid={quantityError ? true : undefined}
              aria-describedby={
                quantityError
                  ? "jumlah-barang-error"
                  : "jumlah-barang-help"
              }
              className={cn(
                fieldClassName,
                "px-3.5 font-semibold tabular-nums",
                quantityError &&
                  "border-danger/60 focus:border-danger focus:ring-danger/10",
              )}
            />
            <span className="shrink-0 text-sm font-medium text-muted">
              {selectedItem.unit}
            </span>
          </div>
          {quantityError ? (
            <p
              id="jumlah-barang-error"
              role="alert"
              className="text-sm font-medium leading-5 text-danger"
            >
              {quantityError}
            </p>
          ) : (
            <p
              id="jumlah-barang-help"
              className="text-xs leading-5 text-muted"
            >
              Maksimal {formatNumber(selectedItem.stock)}{" "}
              {selectedItem.unit} sesuai sisa stok.
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={backToList}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali
          </button>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah ke Permintaan
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 space-y-3 px-4 pb-3 pt-4">
        <div className="space-y-1.5">
          <label
            htmlFor="kategori-barang-dialog"
            className="block text-sm font-semibold text-ink"
          >
            Kategori Barang
          </label>
          <div className="relative">
            <ListFilter
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <select
              id="kategori-barang-dialog"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as CategoryFilter)
              }
              className={cn(
                fieldClassName,
                "cursor-pointer appearance-none pl-9 pr-9 font-medium",
                category !== "semua" && "border-primary/35 bg-primary-soft",
              )}
            >
              <option value="semua">Semua kategori</option>
              {categories.map((option) => (
                <option key={option.slug} value={option.slug}>
                  {option.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cari-barang-dialog" className="sr-only">
            Cari nama atau kode barang
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="cari-barang-dialog"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama atau kode barang"
              autoComplete="off"
              enterKeyHint="search"
              className={cn(
                fieldClassName,
                "pl-10 font-medium placeholder:font-normal placeholder:text-muted",
                query.length > 0 ? "pr-11" : "pr-3.5",
              )}
            />
            {query.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Hapus kata pencarian"
                className="absolute right-0.5 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <p className="text-xs leading-5 text-muted">
          Menampilkan {formatNumber(filteredItems.length)} barang. Barang
          berstatus Habis tidak dapat dipilih.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-line">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
              <SearchX className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3.5 text-sm font-bold tracking-[-0.01em] text-ink">
              Barang tidak ditemukan
            </p>
            <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
              Coba kata kunci lain atau pilih kategori lain.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {filteredItems.map((item) => {
              const status = getStockStatus(item);
              const isOutOfStock = status === "habis";
              const alreadyAdded = addedItemIds.has(item.id);
              const disabled = isOutOfStock || alreadyAdded;

              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => selectItem(item)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary",
                      disabled
                        ? "cursor-not-allowed bg-canvas/50"
                        : "cursor-pointer hover:bg-primary-soft/60 active:bg-primary-soft",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span
                        className={cn(
                          "block text-sm font-semibold leading-snug tracking-[-0.005em]",
                          disabled ? "text-muted" : "text-ink",
                        )}
                      >
                        {item.name}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs leading-5 text-muted">
                        <span className="font-mono font-medium">
                          {item.code}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.categoryName}</span>
                        {alreadyAdded && !isOutOfStock ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-primary">
                              Sudah ditambahkan
                            </span>
                          </>
                        ) : null}
                      </span>
                    </span>

                    <span className="flex shrink-0 flex-col items-end gap-1.5">
                      <span
                        className={cn(
                          "text-sm font-bold tabular-nums",
                          disabled ? "text-muted" : "text-ink",
                        )}
                      >
                        {formatNumber(item.stock)}{" "}
                        <span className="text-xs font-medium text-muted">
                          {item.unit}
                        </span>
                      </span>
                      <StockStatusBadge status={status} />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
