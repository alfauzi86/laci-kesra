import { formatNumber } from "@/lib/format";
import {
  STOCK_STATUS_LABEL,
  getCategoryName,
  getStockStatus,
  type InventoryItem,
  type StockStatus,
} from "@/lib/inventory";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<
  StockStatus,
  { text: string; dot: string; badge: string }
> = {
  tersedia: {
    text: "text-ok",
    dot: "bg-ok-dot",
    badge: "bg-ok/10",
  },
  menipis: {
    text: "text-warn",
    dot: "bg-warn-dot",
    badge: "bg-warn/10",
  },
  habis: {
    text: "text-danger",
    dot: "bg-danger-dot",
    badge: "bg-danger/10",
  },
};

export function InventoryList({ items }: { items: InventoryItem[] }) {
  return (
    <ul className="animate-list-in divide-y divide-line/80 overflow-hidden rounded-3xl border border-line/80 bg-surface shadow-[0_1px_3px_rgba(24,34,30,0.05)] motion-reduce:animate-none">
      {items.map((item) => {
        const status = getStockStatus(item);
        const style = STATUS_STYLE[status];

        return (
          <li
            key={item.id}
            className="flex items-start justify-between gap-3 px-4 py-4 sm:gap-6 sm:px-5"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold leading-snug tracking-[-0.005em] text-ink sm:text-base">
                {item.name}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[13px] leading-5 text-muted">
                <span className="font-mono font-medium">{item.code}</span>
                <span aria-hidden="true">·</span>
                <span>{getCategoryName(item.category)}</span>
              </p>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[18px] font-bold leading-snug tracking-[-0.02em] text-ink tabular-nums sm:text-lg">
                {formatNumber(item.stock)}{" "}
                <span className="text-[13px] font-medium tracking-normal text-muted">
                  {item.unit}
                </span>
              </p>
              <p
                className={cn(
                  "mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold leading-4",
                  style.badge,
                  style.text,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn("size-1.5 shrink-0 rounded-full", style.dot)}
                />
                {STOCK_STATUS_LABEL[status]}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
