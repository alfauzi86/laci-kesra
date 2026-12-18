import { ArrowLeft, Boxes } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteItemButton } from "@/components/admin/delete-item-dialog";
import { EditItemButton } from "@/components/admin/item-form-dialog";
import { StockAdjustButton } from "@/components/admin/stock-adjust-dialog";
import { StockStatusBadge } from "@/components/stock-status-badge";
import { requireAdminSession } from "@/lib/admin-auth";
import { getCategories } from "@/lib/category-repository";
import { formatDateTime, formatNumber } from "@/lib/format";
import { getStockStatus } from "@/lib/inventory";
import {
  getInventoryItemDetail,
  getItemNameCandidates,
} from "@/lib/inventory-repository";
import { cn } from "@/lib/utils";

export const instant = false;

export const metadata: Metadata = {
  title: "Detail Barang — LACI KESRA",
  robots: { index: false, follow: false },
};

const MOVEMENT_LABEL: Record<string, string> = {
  MASUK: "Stok masuk",
  KELUAR: "Stok keluar",
  PENYESUAIAN: "Penyesuaian",
  PERMINTAAN: "Permintaan",
};

export default async function AdminBarangDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminSession();

  const { id } = await params;
  const [item, categories, itemCandidates] = await Promise.all([
    getInventoryItemDetail(id),
    getCategories(),
    getItemNameCandidates(),
  ]);

  if (!item) {
    notFound();
  }

  const status = getStockStatus(item);

  return (
    <>
      <Link
        href="/admin/barang"
        className="-mx-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke daftar barang
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[28px]">
              {item.name}
            </h1>
            <StockStatusBadge status={status} />
            {!item.isActive ? (
              <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-bold leading-4 text-muted">
                Nonaktif
              </span>
            ) : null}
          </div>
          <p className="mt-1 font-mono text-sm font-medium text-muted">
            {item.code} · {item.categoryName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <StockAdjustButton
            item={{
              id: item.id,
              name: item.name,
              unit: item.unit,
              stock: item.stock,
            }}
          />
          <EditItemButton
            item={item}
            categories={categories}
            itemCandidates={itemCandidates}
          />
          <DeleteItemButton item={item} redirectAfterDelete="/admin/barang" />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          <section
            aria-labelledby="barang-info"
            className="rounded-2xl border border-line bg-surface px-4 py-4 sm:px-5"
          >
            <h2
              id="barang-info"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Informasi Barang
            </h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Sisa stok</dt>
                <dd className="text-right font-bold text-ink tabular-nums">
                  {formatNumber(item.stock)}{" "}
                  <span className="text-xs font-medium text-muted">
                    {item.unit}
                  </span>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Stok minimum</dt>
                <dd className="text-right font-semibold text-ink tabular-nums">
                  {formatNumber(item.minStock)} {item.unit}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Kategori</dt>
                <dd className="text-right font-medium text-ink">
                  {item.categoryName}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Satuan</dt>
                <dd className="text-right font-medium text-ink">{item.unit}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Status</dt>
                <dd className="text-right font-medium text-ink">
                  {item.isActive ? "Aktif" : "Nonaktif"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-muted">Diperbarui</dt>
                <dd className="text-right font-medium text-ink">
                  {formatDateTime(item.updatedAt)}
                </dd>
              </div>
            </dl>
            {item.description ? (
              <p className="mt-3 border-t border-line pt-3 text-sm leading-6 text-muted">
                {item.description}
              </p>
            ) : null}
          </section>
        </div>

        <section
          aria-labelledby="riwayat-stok"
          className="overflow-hidden rounded-2xl border border-line bg-surface lg:col-span-3"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <h2
              id="riwayat-stok"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Riwayat Stok
            </h2>
            <p className="text-xs font-semibold text-muted">
              {formatNumber(item.movements.length)} catatan terakhir
            </p>
          </div>

          {item.movements.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-10 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                <Boxes className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold text-ink">
                Belum ada pergerakan stok
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                Perubahan stok akan tercatat di sini.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {item.movements.map((movement) => (
                <li key={movement.id} className="px-4 py-3 sm:px-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">
                        {MOVEMENT_LABEL[movement.tipe] ?? movement.tipe}
                        {movement.nomorPermintaan ? (
                          <span className="ml-1.5 font-mono text-xs font-medium text-muted">
                            {movement.nomorPermintaan}
                          </span>
                        ) : null}
                      </p>
                      {movement.catatan ? (
                        <p className="mt-0.5 text-xs leading-5 text-muted">
                          {movement.catatan}
                        </p>
                      ) : null}
                      <p className="mt-0.5 text-xs text-muted">
                        {formatDateTime(movement.createdAt)}
                      </p>
                    </div>
                    <p
                      className={cn(
                        "shrink-0 text-sm font-bold tabular-nums",
                        movement.jumlah > 0 ? "text-ok" : "text-danger",
                      )}
                    >
                      {movement.jumlah > 0 ? "+" : ""}
                      {formatNumber(movement.jumlah)}{" "}
                      <span className="text-xs font-medium text-muted">
                        {item.unit}
                      </span>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
