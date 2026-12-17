import {
  STOCK_STATUS_LABEL,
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

export function StockStatusBadge({
  status,
  className,
}: {
  status: StockStatus;
  className?: string;
}) {
  const style = STATUS_STYLE[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold leading-4",
        style.badge,
        style.text,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 shrink-0 rounded-full", style.dot)}
      />
      {STOCK_STATUS_LABEL[status]}
    </span>
  );
}
