import { ArrowLeft, PackageSearch, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PermintaanStatusBadge } from "@/components/permintaan/status-badge";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import {
  isValidNomorPermintaanFormat,
  normalizeNomorPermintaan,
} from "@/lib/permintaan";
import type { SearchParamsPromise } from "@/lib/inventory";
import { getPermintaanTracking } from "@/lib/permintaan-repository";

export const metadata: Metadata = {
  title: "Lacak Permintaan — LACI KESRA",
  description:
    "Lacak status permintaan barang berdasarkan nomor permintaan.",
};

async function TrackingResult({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  const params = await searchParams;
  const rawNomor = params.nomor;
  const nomorInput = normalizeNomorPermintaan(
    Array.isArray(rawNomor) ? (rawNomor[0] ?? "") : (rawNomor ?? ""),
  );

  return (
    <div className="mt-5 space-y-4">
      <form
        method="get"
        action="/lacak"
        role="search"
        aria-label="Lacak permintaan"
        className="rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(24,34,30,0.04)] sm:p-5"
      >
        <label
          htmlFor="lacak-nomor"
          className="block text-sm font-semibold text-ink"
        >
          Nomor Permintaan
        </label>
        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="lacak-nomor"
              name="nomor"
              type="text"
              defaultValue={nomorInput}
              placeholder="Contoh: PRM-2026-12-0001"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={40}
              className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3.5 font-mono text-base font-medium text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:font-sans placeholder:font-normal placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 sm:text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            <PackageSearch className="size-4" aria-hidden="true" />
            Lacak
          </button>
        </div>
        <p className="mt-1.5 text-xs leading-5 text-muted">
          Masukkan nomor permintaan yang Anda terima saat mengirim permintaan.
        </p>
      </form>

      {nomorInput ? (
        <TrackingResultBody nomor={nomorInput} />
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-surface/60 px-5 py-10 text-center">
          <span className="mx-auto flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
            <PackageSearch className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3.5 text-sm font-bold tracking-[-0.01em] text-ink">
            Belum ada nomor permintaan
          </p>
          <p className="mx-auto mt-1 max-w-xs text-sm leading-6 text-muted">
            Masukkan nomor permintaan di atas untuk melihat statusnya.
          </p>
        </div>
      )}
    </div>
  );
}

async function TrackingResultBody({ nomor }: { nomor: string }) {
  if (!isValidNomorPermintaanFormat(nomor)) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-warn/25 bg-warn/5 px-4 py-4 text-sm leading-6"
      >
        <p className="font-semibold text-ink">Format nomor tidak dikenali</p>
        <p className="mt-0.5 text-muted">
          Nomor permintaan berformat{" "}
          <span className="font-mono font-semibold text-ink">
            PRM-YYYY-MM-NNNN
          </span>
          , misalnya{" "}
          <span className="font-mono font-semibold text-ink">
            PRM-2026-12-0001
          </span>
          .
        </p>
      </div>
    );
  }

  const tracking = await getPermintaanTracking(nomor);

  if (!tracking) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-line bg-surface px-5 py-8 text-center"
      >
        <p className="text-sm font-bold tracking-[-0.01em] text-ink">
          Permintaan tidak ditemukan
        </p>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted">
          Tidak ada permintaan dengan nomor{" "}
          <span className="font-mono font-semibold text-ink">{nomor}</span>.
          Periksa kembali penulisan nomor.
        </p>
      </div>
    );
  }

  return (
    <section
      aria-label="Status permintaan"
      className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(24,34,30,0.04)]"
    >
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Nomor Permintaan
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tracking-[-0.01em] text-ink">
              {tracking.nomor}
            </p>
          </div>
          <PermintaanStatusBadge status={tracking.status} />
        </div>
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold text-muted">Tanggal</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {formatDate(`${tracking.tanggal}T00:00:00+07:00`)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-muted">Status</dt>
            <dd className="mt-0.5 font-medium text-ink">
              {tracking.status === "MENUNGGU"
                ? "Menunggu diproses petugas."
                : tracking.status === "DISETUJUI"
                  ? "Disetujui dan stok sedang disiapkan."
                  : tracking.status === "DITOLAK"
                    ? "Permintaan ditolak."
                    : "Permintaan selesai diproses."}
            </dd>
          </div>
          {tracking.processedAt ? (
            <div>
              <dt className="text-xs font-semibold text-muted">
                Terakhir diproses
              </dt>
              <dd className="mt-0.5 font-medium text-ink">
                {formatDateTime(tracking.processedAt)}
              </dd>
            </div>
          ) : null}
        </dl>
        {tracking.status === "DITOLAK" && tracking.catatan ? (
          <div className="mt-3 rounded-xl border border-danger/20 bg-danger/5 px-3.5 py-3 text-sm leading-5">
            <p className="font-semibold text-danger">Alasan penolakan</p>
            <p className="mt-0.5 text-ink">{tracking.catatan}</p>
          </div>
        ) : null}
      </div>

      <div className="px-4 py-3 sm:px-5">
        <p className="text-sm font-bold text-ink">
          Barang yang diminta ({formatNumber(tracking.items.length)} jenis)
        </p>
        <ul className="mt-2 divide-y divide-line">
          {tracking.items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-snug text-ink">
                  {item.namaBarang}
                </p>
                <p className="mt-0.5 font-mono text-xs font-medium text-muted">
                  {item.kodeBarang}
                </p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                {formatNumber(item.jumlah)}{" "}
                <span className="text-xs font-medium text-muted">
                  {item.satuan}
                </span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function LoadingCard() {
  return (
    <div className="mt-4 h-52 animate-pulse rounded-2xl border border-line bg-surface motion-reduce:animate-none" />
  );
}

export default function LacakPage({
  searchParams,
}: {
  searchParams: SearchParamsPromise;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 pt-6 sm:px-6 sm:pt-9">
          <Link
            href="/"
            className="-mx-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke ketersediaan barang
          </Link>
          <h1 className="mt-2 text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
            Lacak Permintaan
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-muted">
            Lihat status permintaan barang menggunakan nomor permintaan Anda.
          </p>

          <Suspense fallback={<LoadingCard />}>
            <TrackingResult searchParams={searchParams} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
