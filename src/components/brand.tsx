import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-primary text-white",
        className,
      )}
    >
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="h-2/3 w-2/3"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="8"
          y="6.5"
          width="24"
          height="27"
          rx="3.5"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M8 15.5h24M8 24.5h24"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path
          d="M16.5 11h7M16.5 20h7M16.5 29h7"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <BrandMark className="size-9 rounded-[11px]" />
      <span className="text-[17px] font-extrabold leading-none tracking-[-0.025em] text-ink">
        LACI <span className="text-primary">KESRA</span>
      </span>
    </div>
  );
}
