import Link from "next/link";
import { RotateCcw, SearchX } from "lucide-react";

export function EmptyState({
  hasActiveFilters,
}: {
  hasActiveFilters: boolean;
}) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-line bg-surface px-5 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
        <SearchX className="size-5" aria-hidden="true" />
      </span>

      <p className="mt-3.5 text-base font-bold tracking-[-0.01em] text-ink">
        {hasActiveFilters ? "Barang tidak ditemukan" : "Belum ada barang"}
      </p>
      <p className="mt-1.5 max-w-xs text-sm leading-6 text-muted">
        {hasActiveFilters
          ? "Coba kata kunci lain atau hapus filter yang sedang aktif."
          : "Data barang aktif belum tersedia untuk ditampilkan."}
      </p>

      {hasActiveFilters ? (
        <Link
          href="/"
          scroll={false}
          className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Hapus filter
        </Link>
      ) : null}
    </div>
  );
}
