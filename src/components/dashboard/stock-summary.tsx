import { formatNumber } from "@/lib/format";
import {
  STOCK_STATUSES,
  STOCK_STATUS_LABEL,
  getStockStatus,
  type InventoryItem,
  type StockStatus,
} from "@/lib/inventory";

const STATUS_DOT: Record<StockStatus, string> = {
  tersedia: "bg-ok-dot",
  menipis: "bg-warn-dot",
  habis: "bg-danger-dot",
};

export function StockSummary({ items }: { items: InventoryItem[] }) {
  const counts: Record<StockStatus, number> = {
    tersedia: 0,
    menipis: 0,
    habis: 0,
  };

  for (const item of items) {
    counts[getStockStatus(item)] += 1;
  }

  return (
    <section
      aria-label="Ringkasan ketersediaan barang"
      className="animate-fade-up motion-reduce:animate-none"
    >
      <ul className="mt-5 grid grid-cols-3 gap-2 sm:mt-6 sm:gap-3">
        {STOCK_STATUSES.map((status) => (
          <li
            key={status}
            className="rounded-2xl border border-line bg-surface p-3 shadow-[0_1px_2px_rgba(24,34,30,0.04)] sm:p-4"
          >
            <div className="flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[status]}`}
              />
              <p className="min-w-0 text-xs font-semibold leading-4 text-muted">
                {STOCK_STATUS_LABEL[status]}
              </p>
            </div>
            <p className="mt-2 text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums sm:text-[28px]">
              {formatNumber(counts[status])}
            </p>
            <p className="mt-1 text-xs leading-4 text-muted">barang</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
