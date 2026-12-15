export function SearchSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mt-5 h-[58px] animate-pulse rounded-2xl border border-line bg-surface p-1.5 shadow-[0_1px_2px_rgba(24,34,30,0.04)] motion-reduce:animate-none sm:mt-6"
    >
      <div className="flex h-11 items-center gap-2.5">
        <span className="ml-2 size-[18px] rounded-full bg-[#eef1ee]" />
        <span className="h-4 w-36 max-w-[45%] rounded-full bg-[#eef1ee]" />
        <span className="ml-auto h-11 w-[68px] rounded-xl bg-[#eef1ee]" />
      </div>
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Memuat data ketersediaan barang...</span>

      <div
        aria-hidden="true"
        className="animate-pulse motion-reduce:animate-none"
      >
        <div className="mt-5 flex flex-col gap-3 sm:mt-6 sm:flex-row sm:items-center">
          <div className="h-[52px] flex-1 rounded-2xl bg-[#eceeea]" />
          <div className="h-11 rounded-xl border border-line bg-surface sm:w-44" />
        </div>

        <div className="mt-4 flex h-11 items-center px-1">
          <span className="h-4 w-20 rounded-full bg-[#e6e9e6]" />
        </div>

        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4"
            >
              <div className="flex-1 space-y-2">
                <span className="block h-4 w-44 max-w-[85%] rounded-full bg-[#eef1ee]" />
                <span className="block h-3 w-28 max-w-[65%] rounded-full bg-[#f1f3f1]" />
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="block h-4 w-14 rounded-full bg-[#eef1ee]" />
                <span className="block h-3 w-16 rounded-full bg-[#f1f3f1]" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 px-1">
          <span className="block h-3 w-64 max-w-full rounded-full bg-[#eef1ee]" />
        </div>
      </div>
    </div>
  );
}
