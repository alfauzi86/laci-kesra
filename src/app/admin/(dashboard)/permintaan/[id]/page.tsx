import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  Hash,
  UserRound,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PermintaanActions } from "@/components/admin/permintaan-actions";
import { PermintaanStatusBadge } from "@/components/permintaan/status-badge";
import { requireAdminSession } from "@/lib/admin-auth";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { getPermintaanDetail } from "@/lib/permintaan-repository";

export const instant = false;

export const metadata: Metadata = {
  title: "Detail Permintaan — LACI KESRA",
  robots: { index: false, follow: false },
};

export default async function AdminPermintaanDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();

  const { id } = await params;
  const detail = await getPermintaanDetail(id);

  if (!detail) {
    notFound();
  }

  const insufficientItems = detail.items.filter(
    (item) =>
      item.currentStock === null ||
      !item.itemIsActive ||
      item.currentStock < item.jumlah,
  );
  const canStillProcess = detail.status === "MENUNGGU";

  return (
    <>
      <Link
        href="/admin/permintaan"
        className="-mx-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar permintaan
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-mono text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[28px]">
              {detail.nomor}
            </h1>
            <PermintaanStatusBadge status={detail.status} />
          </div>
          <p className="mt-1 text-sm leading-6 text-muted">
            Diajukan {formatDate(`${detail.tanggal}T00:00:00+07:00`)} oleh{" "}
            <span className="font-semibold text-ink">
              {detail.employee.name}
            </span>
            .
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <section
            aria-labelledby="detail-barang"
            className="overflow-hidden rounded-2xl border border-line bg-surface"
          >
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
              <h2
                id="detail-barang"
                className="text-base font-bold tracking-[-0.01em] text-ink"
              >
                Barang Diminta
              </h2>
              <p className="text-xs font-semibold text-muted">
                {formatNumber(detail.items.length)} jenis
              </p>
            </div>

            <ul className="divide-y divide-line">
              {detail.items.map((item) => {
                const insufficient =
                  item.currentStock === null ||
                  !item.itemIsActive ||
                  item.currentStock < item.jumlah;

                return (
                  <li key={item.id} className="px-4 py-3 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold leading-snug text-ink">
                          {item.namaBarang}
                        </p>
                        <p className="mt-0.5 font-mono text-xs font-medium text-muted">
                          {item.kodeBarang}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-bold text-ink tabular-nums">
                        {formatNumber(item.jumlah)}{" "}
                        <span className="text-xs font-medium text-muted">
                          {item.satuan}
                        </span>
                      </p>
                    </div>
                    <p
                      className={`mt-1.5 text-xs leading-5 ${
                        insufficient && canStillProcess
                          ? "font-semibold text-danger"
                          : "text-muted"
                      }`}
                    >
                      {item.currentStock === null
                        ? "Barang sudah tidak ditemukan di inventaris."
                        : !item.itemIsActive
                          ? `Barang nonaktif · sisa stok ${formatNumber(item.currentStock)} ${item.satuan}`
                          : `Sisa stok saat ini ${formatNumber(item.currentStock)} ${item.satuan}`}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>

          {canStillProcess && insufficientItems.length > 0 ? (
            <div
              role="alert"
              className="rounded-2xl border border-danger/25 bg-danger/5 px-4 py-3.5 text-sm leading-6"
            >
              <p className="flex items-center gap-1.5 font-semibold text-danger">
                <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                Stok belum mencukupi
              </p>
              <p className="mt-1 text-muted">
                Permintaan tidak dapat disetujui sampai stok barang di atas
                mencukupi. Sesuaikan stok terlebih dahulu atau tolak permintaan
                ini dengan alasan yang jelas.
              </p>
            </div>
          ) : null}

          {detail.catatan ? (
            <div className="rounded-2xl border border-line bg-surface px-4 py-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Catatan
              </p>
              <p className="mt-1 text-sm leading-6 text-ink">
                {detail.catatan}
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-4 lg:col-span-2">
          <section
            aria-labelledby="detail-info"
            className="rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5"
          >
            <h2
              id="detail-info"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Informasi
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Hash
                  className="mt-0.5 size-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold text-muted">Nomor</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-ink">
                    {detail.nomor}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CalendarDays
                  className="mt-0.5 size-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold text-muted">
                    Tanggal permintaan
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {formatDate(`${detail.tanggal}T00:00:00+07:00`)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <UserRound
                  className="mt-0.5 size-4 shrink-0 text-muted"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs font-semibold text-muted">Pegawai</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {detail.employee.name}
                    {!detail.employee.isActive ? (
                      <span className="ml-1.5 text-xs font-semibold text-danger">
                        (nonaktif)
                      </span>
                    ) : null}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">Dibuat</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {formatDateTime(detail.createdAt)}
                </dd>
              </div>
              {detail.processedAt ? (
                <div>
                  <dt className="text-xs font-semibold text-muted">
                    Terakhir diproses
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {formatDateTime(detail.processedAt)}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section
            aria-labelledby="detail-aksi"
            className="rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5"
          >
            <h2
              id="detail-aksi"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Tindakan
            </h2>
            {detail.status === "MENUNGGU" || detail.status === "DISETUJUI" ? (
              <div className="mt-3">
                <PermintaanActions id={detail.id} status={detail.status} />
              </div>
            ) : (
              <p className="mt-2 text-sm leading-6 text-muted">
                Permintaan ini sudah{" "}
                {detail.status === "DITOLAK" ? "ditolak" : "selesai"} dan tidak
                memiliki tindakan lanjutan.
              </p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
