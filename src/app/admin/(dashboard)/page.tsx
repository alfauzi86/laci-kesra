import {
  ArrowRight,
  CircleAlert,
  ClipboardCheck,
  ClipboardX,
  Clock3,
  PackageCheck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PermintaanStatusBadge } from "@/components/permintaan/status-badge";
import { requireAdminSession } from "@/lib/admin-auth";
import { formatDate, formatNumber } from "@/lib/format";
import { getStockStatus, STOCK_STATUS_LABEL } from "@/lib/inventory";
import { getAdminInventoryItems } from "@/lib/inventory-repository";
import {
  getPermintaanList,
  getPermintaanStatusCounts,
} from "@/lib/permintaan-repository";

export const instant = false;

export const metadata: Metadata = {
  title: "Ringkasan Admin — LACI KESRA",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardPage() {
  await requireAdminSession();

  const [counts, inventory, latest] = await Promise.all([
    getPermintaanStatusCounts(),
    getAdminInventoryItems(),
    getPermintaanList({ pageSize: 5 }),
  ]);
  const activeItems = inventory.filter((item) => item.isActive);
  const lowStockItems = activeItems.filter((item) => {
    const status = getStockStatus(item);
    return status === "menipis" || status === "habis";
  });

  const summaryCards = [
    {
      label: "Menunggu",
      value: counts.MENUNGGU,
      icon: Clock3,
      href: "/admin/permintaan?status=MENUNGGU",
      accent: "text-warn",
      badge: "bg-warn/10",
    },
    {
      label: "Disetujui",
      value: counts.DISETUJUI,
      icon: ClipboardCheck,
      href: "/admin/permintaan?status=DISETUJUI",
      accent: "text-primary",
      badge: "bg-primary-soft",
    },
    {
      label: "Ditolak",
      value: counts.DITOLAK,
      icon: ClipboardX,
      href: "/admin/permintaan?status=DITOLAK",
      accent: "text-danger",
      badge: "bg-danger/10",
    },
    {
      label: "Selesai",
      value: counts.SELESAI,
      icon: PackageCheck,
      href: "/admin/permintaan?status=SELESAI",
      accent: "text-ok",
      badge: "bg-ok/10",
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            Ringkasan
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Pantau permintaan masuk dan kondisi stok barang.
          </p>
        </div>
        <Link
          href="/admin/permintaan"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Kelola permintaan
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <section aria-label="Ringkasan permintaan" className="mt-5">
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <li key={card.label}>
                <Link
                  href={card.href}
                  className="block rounded-2xl border border-line bg-surface p-3.5 shadow-[0_1px_2px_rgba(24,34,30,0.04)] transition-colors hover:border-primary/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-4"
                >
                  <span
                    className={`flex size-9 items-center justify-center rounded-xl ${card.badge} ${card.accent}`}
                  >
                    <Icon className="size-[18px]" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-[26px] font-extrabold leading-none tracking-[-0.03em] text-ink tabular-nums">
                    {formatNumber(card.value)}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-muted">
                    {card.label}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="mt-5 grid gap-4 lg:grid-cols-5">
        <section
          aria-labelledby="permintaan-terbaru"
          className="lg:col-span-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="permintaan-terbaru"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Permintaan Terbaru
            </h2>
            <Link
              href="/admin/permintaan"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-1.5 text-[13px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Lihat semua
            </Link>
          </div>

          <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-surface">
            {latest.items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted">
                Belum ada permintaan masuk.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {latest.items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/admin/permintaan/${item.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-primary-soft/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                    >
                      <span className="min-w-0">
                        <span className="block font-mono text-sm font-semibold text-ink">
                          {item.nomor}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted">
                          {item.employeeName} · {formatDate(item.tanggal)} ·{" "}
                          {formatNumber(item.itemCount)} jenis
                        </span>
                      </span>
                      <PermintaanStatusBadge status={item.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="stok-perlu-perhatian" className="lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="stok-perlu-perhatian"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Stok Perlu Perhatian
            </h2>
            <Link
              href="/admin/barang"
              className="inline-flex min-h-9 items-center gap-1 rounded-lg px-1.5 text-[13px] font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Kelola
            </Link>
          </div>

          <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-surface">
            {lowStockItems.length === 0 ? (
              <div className="flex items-center gap-2 px-4 py-8 text-sm text-muted">
                <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
                Semua stok barang dalam kondisi aman.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {lowStockItems.slice(0, 6).map((item) => {
                  const status = getStockStatus(item);

                  return (
                    <li key={item.id}>
                      <Link
                        href={`/admin/barang/${item.id}`}
                        className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-primary-soft/40 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink">
                            {item.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {formatNumber(item.stock)} {item.unit} ·{" "}
                            {STOCK_STATUS_LABEL[status]}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`size-2 shrink-0 rounded-full ${
                            status === "habis" ? "bg-danger-dot" : "bg-warn-dot"
                          }`}
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
