import {
  PERMINTAAN_STATUS_LABEL,
  type PermintaanStatus,
} from "@/lib/permintaan";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<
  PermintaanStatus,
  { text: string; dot: string; badge: string }
> = {
  MENUNGGU: {
    text: "text-warn",
    dot: "bg-warn-dot",
    badge: "bg-warn/10",
  },
  DISETUJUI: {
    text: "text-primary",
    dot: "bg-primary",
    badge: "bg-primary-soft",
  },
  DITOLAK: {
    text: "text-danger",
    dot: "bg-danger-dot",
    badge: "bg-danger/10",
  },
  SELESAI: {
    text: "text-ok",
    dot: "bg-ok-dot",
    badge: "bg-ok/10",
  },
};

export function PermintaanStatusBadge({
  status,
  className,
}: {
  status: PermintaanStatus;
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
      {PERMINTAAN_STATUS_LABEL[status]}
    </span>
  );
}
