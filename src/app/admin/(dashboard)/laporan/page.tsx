import { BarChart3, Download, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PermintaanStatusBadge } from "@/components/permintaan/status-badge";
import { requireAdminSession } from "@/lib/admin-auth";
import { getAdminEmployees } from "@/lib/employee-repository";
import { formatDate, formatNumber } from "@/lib/format";
import {
  isPermintaanStatus,
  normalizeTanggalParam,
  PERMINTAAN_STATUSES,
  PERMINTAAN_STATUS_LABEL,
  type PermintaanStatus,
} from "@/lib/permintaan";
import { getPermintaanReport } from "@/lib/permintaan-repository";

export const instant = false;

export const metadata: Metadata = {
  title: "Laporan Permintaan — LACI KESRA",
  robots: { index: false, follow: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function AdminLaporanPage({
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
  const from = normalizeTanggalParam(firstValue(params.dari));
  const to = normalizeTanggalParam(firstValue(params.sampai));
  const employeeId = firstValue(params.pegawai);

  const [employees, rows] = await Promise.all([
    getAdminEmployees(),
    getPermintaanReport({
      status,
      from: from || undefined,
      to: to || undefined,
      employeeId: employeeId || undefined,
    }),
  ]);

  const totalItems = rows.reduce(
    (sum, row) =>
      sum + row.items.reduce((itemSum, item) => itemSum + item.jumlah, 0),
    0,
  );
  const exportParams = new URLSearchParams();

  if (status) {
    exportParams.set("status", status);
  }

  if (from) {
    exportParams.set("dari", from);
  }

  if (to) {
    exportParams.set("sampai", to);
  }

  if (employeeId) {
    exportParams.set("pegawai", employeeId);
  }

  const exportHref = exportParams.toString()
    ? `/admin/laporan/export?${exportParams.toString()}`
    : "/admin/laporan/export";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            Laporan
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Rekap permintaan berdasarkan periode, status, dan pegawai.
          </p>
        </div>
        <Link
          href={exportHref}
          prefetch={false}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Download className="size-4" aria-hidden="true" />
          Ekspor CSV
        </Link>
      </div>

      <form
        method="get"
        action="/admin/laporan"
        className="mt-4 rounded-2xl border border-line bg-surface p-3.5 sm:p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label
              htmlFor="laporan-dari"
              className="block text-xs font-semibold text-muted"
            >
              Dari tanggal
            </label>
            <input
              id="laporan-dari"
              name="dari"
              type="date"
              defaultValue={from}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="laporan-sampai"
              className="block text-xs font-semibold text-muted"
            >
              Sampai tanggal
            </label>
            <input
              id="laporan-sampai"
              name="sampai"
              type="date"
              defaultValue={to}
              className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="laporan-status"
              className="block text-xs font-semibold text-muted"
            >
              Status
            </label>
            <select
              id="laporan-status"
              name="status"
              defaultValue={status ?? ""}
              className="h-11 w-full cursor-pointer rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            >
              <option value="">Semua status</option>
              {PERMINTAAN_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {PERMINTAAN_STATUS_LABEL[value]}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="laporan-pegawai"
              className="block text-xs font-semibold text-muted"
            >
              Pegawai
            </label>
            <select
              id="laporan-pegawai"
              name="pegawai"
              defaultValue={employeeId}
              className="h-11 w-full cursor-pointer rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            >
              <option value="">Semua pegawai</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name}
                  {employee.isActive ? "" : " (nonaktif)"}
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
          <Link
            href="/admin/laporan"
            className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-semibold text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Reset filter
          </Link>
        </div>
      </form>

      <section aria-label="Ringkasan laporan" className="mt-4">
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <li className="rounded-2xl border border-line bg-surface p-3.5">
            <p className="text-xs font-semibold text-muted">
              Jumlah permintaan
            </p>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {formatNumber(rows.length)}
            </p>
          </li>
          <li className="rounded-2xl border border-line bg-surface p-3.5">
            <p className="text-xs font-semibold text-muted">Total item</p>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {formatNumber(totalItems)}
            </p>
          </li>
          <li className="rounded-2xl border border-line bg-surface p-3.5">
            <p className="text-xs font-semibold text-muted">
              Jenis barang diminta
            </p>
            <p className="mt-1.5 text-[24px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
              {formatNumber(
                rows.reduce((sum, row) => sum + row.items.length, 0),
              )}
            </p>
          </li>
        </ul>
      </section>

      <section aria-label="Data laporan" className="mt-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {rows.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                <BarChart3 className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold text-ink">
                Tidak ada data
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                Belum ada permintaan yang cocok dengan filter laporan.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row) => (
                <li key={row.id} className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link
                        href={`/admin/permintaan/${row.id}`}
                        className="font-mono text-sm font-bold text-ink underline-offset-4 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        {row.nomor}
                      </Link>
                      <PermintaanStatusBadge status={row.status} />
                    </div>
                    <p className="text-xs text-muted">
                      {formatDate(`${row.tanggal}T00:00:00+07:00`)}
                    </p>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {row.employeeName}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-muted">
                    {row.items
                      .map(
                        (item) =>
                          `${item.namaBarang} (${formatNumber(item.jumlah)} ${item.satuan})`,
                      )
                      .join(" · ")}
                  </p>
                  {row.catatan ? (
                    <p className="mt-1 text-xs leading-5 text-muted">
                      Catatan: {row.catatan}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
