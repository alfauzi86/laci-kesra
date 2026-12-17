import { ArrowLeft, ArrowRight, ClipboardList, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PermintaanStatusBadge } from "@/components/permintaan/status-badge";
import { requireAdminSession } from "@/lib/admin-auth";
import { formatDate, formatNumber } from "@/lib/format";
import {
  isPermintaanStatus,
  normalizeTanggalParam,
  PERMINTAAN_STATUSES,
  PERMINTAAN_STATUS_LABEL,
  type PermintaanStatus,
} from "@/lib/permintaan";
import { getPermintaanList } from "@/lib/permintaan-repository";
import { cn } from "@/lib/utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelola Permintaan — LACI KESRA",
  robots: { index: false, follow: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

function buildHref(params: {
  status?: PermintaanStatus | "semua";
  q?: string;
  from?: string;
  to?: string;
  page?: number;
}): string {
  const search = new URLSearchParams();

  if (params.status && params.status !== "semua") {
    search.set("status", params.status);
  }

  if (params.q) {
    search.set("q", params.q);
  }

  if (params.from) {
    search.set("dari", params.from);
  }

  if (params.to) {
    search.set("sampai", params.to);
  }

  if (params.page && params.page > 1) {
    search.set("halaman", String(params.page));
  }

  const query = search.toString();
  return query ? `/admin/permintaan?${query}` : "/admin/permintaan";
}

export default async function AdminPermintaanPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdminSession();

  const params = await searchParams;
  const rawStatus = firstValue(params.status);
  const status: PermintaanStatus | undefined = isPermintaanStatus(rawStatus)
    ? rawStatus
    : undefined;
  const query = firstValue(params.q).slice(0, 80);
  const from = normalizeTanggalParam(firstValue(params.dari));
  const to = normalizeTanggalParam(firstValue(params.sampai));
  const pageParam = Number(firstValue(params.halaman));
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const result = await getPermintaanList({
    status,
    query,
    from: from || undefined,
    to: to || undefined,
    page,
    pageSize: 10,
  });

  const tabs: { value: PermintaanStatus | "semua"; label: string }[] = [
    { value: "semua", label: "Semua" },
    ...PERMINTAAN_STATUSES.map((value) => ({
      value,
      label: PERMINTAAN_STATUS_LABEL[value],
    })),
  ];
  const hasFilters = Boolean(query || from || to || status);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            Permintaan
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Kelola permintaan masuk, setujui, tolak, atau tandai selesai.
          </p>
        </div>
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">
            {formatNumber(result.total)}
          </span>{" "}
          permintaan
        </p>
      </div>

      <nav
        aria-label="Filter status permintaan"
        className="mt-4 overflow-x-auto"
      >
        <ul className="flex w-max min-w-full items-center gap-1 rounded-2xl bg-[#eceeea] p-1">
          {tabs.map((tab) => {
            const active = (status ?? "semua") === tab.value;

            return (
              <li key={tab.value} className="flex-1">
                <Link
                  href={buildHref({
                    status: tab.value,
                    q: query,
                    from,
                    to,
                  })}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-10 w-full min-w-[76px] items-center justify-center rounded-xl px-2 text-[13px] font-semibold leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    active
                      ? "bg-primary text-white shadow-sm"
                      : "text-muted hover:bg-white/70 hover:text-ink",
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <form
        method="get"
        action="/admin/permintaan"
        className="mt-3 rounded-2xl border border-line bg-surface p-3.5 sm:p-4"
      >
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 lg:col-span-2">
            <label
              htmlFor="cari-permintaan"
              className="block text-xs font-semibold text-muted"
            >
              Cari nomor atau nama pegawai
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="cari-permintaan"
                name="q"
                type="search"
                defaultValue={query}
                placeholder="PRM-2026-12-0001 atau nama"
                className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="tanggal-dari"
              className="block text-xs font-semibold text-muted"
            >
              Dari tanggal
            </label>
            <input
              id="tanggal-dari"
              name="dari"
              type="date"
              defaultValue={from}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="tanggal-sampai"
              className="block text-xs font-semibold text-muted"
            >
              Sampai tanggal
            </label>
            <input
              id="tanggal-sampai"
              name="sampai"
              type="date"
              defaultValue={to}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            />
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
              href="/admin/permintaan"
              className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Reset filter
            </Link>
          ) : null}
        </div>
      </form>

      <section aria-label="Daftar permintaan" className="mt-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {result.items.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                <ClipboardList className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold tracking-[-0.01em] text-ink">
                Tidak ada permintaan
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                {hasFilters
                  ? "Coba ubah kata kunci, status, atau rentang tanggal."
                  : "Permintaan yang dikirim pegawai akan muncul di sini."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {result.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/admin/permintaan/${item.id}`}
                    className="flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-primary-soft/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary sm:px-5"
                  >
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-mono text-sm font-bold text-ink">
                          {item.nomor}
                        </span>
                        <PermintaanStatusBadge status={item.status} />
                      </span>
                      <span className="mt-1 block text-sm text-muted">
                        {item.employeeName}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted">
                        {formatDate(`${item.tanggal}T00:00:00+07:00`)} ·{" "}
                        {formatNumber(item.itemCount)} jenis ·{" "}
                        {formatNumber(item.totalQuantity)} item
                      </span>
                    </span>
                    <ArrowRight
                      className="mt-1 size-4 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {result.pageCount > 1 ? (
          <div className="mt-3 flex items-center justify-between gap-3">
            <p className="text-sm text-muted">
              Halaman {formatNumber(result.page)} dari{" "}
              {formatNumber(result.pageCount)}
            </p>
            <div className="flex items-center gap-2">
              {result.page > 1 ? (
                <Link
                  href={buildHref({
                    status,
                    q: query,
                    from,
                    to,
                    page: result.page - 1,
                  })}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                  Sebelumnya
                </Link>
              ) : null}
              {result.page < result.pageCount ? (
                <Link
                  href={buildHref({
                    status,
                    q: query,
                    from,
                    to,
                    page: result.page + 1,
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
