"use client";

import { LoaderCircle, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import {
  hapusBarangAction,
  nonaktifkanBarangAction,
} from "@/app/admin/(dashboard)/barang/actions";
import { cn } from "@/lib/utils";

type DeletableItem = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
};

export function DeleteItemButton({
  item,
  redirectAfterDelete,
}: {
  item: DeletableItem;
  redirectAfterDelete?: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hasHistory, setHasHistory] = useState(false);
  const [historyCounts, setHistoryCounts] = useState<{
    stockMovements: number;
    permintaanItems: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    return () => dialog?.close();
  }, []);

  function openDialog() {
    setHasHistory(false);
    setHistoryCounts(null);
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function finishSuccess() {
    closeDialog();

    if (redirectAfterDelete) {
      router.push(redirectAfterDelete);
      return;
    }

    router.refresh();
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await hapusBarangAction(item.id);

      if (result.ok) {
        finishSuccess();
        return;
      }

      if (result.hasHistory) {
        setHasHistory(true);
        setHistoryCounts({
          stockMovements: result.stockMovements ?? 0,
          permintaanItems: result.permintaanItems ?? 0,
        });
        setError(null);
        return;
      }

      setError(result.error ?? "Barang gagal dihapus.");
    });
  }

  function handleDeactivate() {
    startTransition(async () => {
      const result = await nonaktifkanBarangAction(item.id);

      if (result.ok) {
        finishSuccess();
        return;
      }

      setError(result.error ?? "Barang gagal dinonaktifkan.");
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        Hapus
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="hapus-barang-title"
        onClose={() => setError(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget && !isPending) {
            closeDialog();
          }
        }}
        className="m-auto hidden w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:block open:animate-fade-up motion-reduce:animate-none"
      >
        <div>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <h2
              id="hapus-barang-title"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              {hasHistory ? "Barang Memiliki Riwayat" : "Hapus Barang"}
            </h2>
            <button
              type="button"
              onClick={closeDialog}
              disabled={isPending}
              aria-label="Tutup dialog"
              className="-mr-1.5 inline-flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
            >
              <X className="size-[18px]" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-3 px-4 py-4">
            {hasHistory ? (
              <>
                <p className="text-sm leading-6 text-muted">
                  Barang{" "}
                  <span className="font-semibold text-ink">{item.name}</span>{" "}
                  <span className="font-mono">({item.code})</span> sudah
                  memiliki{" "}
                  <span className="font-semibold text-ink">
                    {historyCounts?.stockMovements ?? 0} riwayat stok
                  </span>{" "}
                  dan{" "}
                  <span className="font-semibold text-ink">
                    {historyCounts?.permintaanItems ?? 0} item permintaan
                  </span>
                  . Menghapus permanen akan menghilangkan data historis
                  tersebut.
                </p>
                <p className="rounded-xl border border-warn/25 bg-warn/5 px-3.5 py-3 text-sm leading-5 text-muted">
                  {item.isActive
                    ? "Nonaktifkan barang ini agar tidak muncul di dashboard dan formulir permintaan. Riwayat tetap tersimpan."
                    : "Barang ini sudah nonaktif dan tidak muncul di dashboard maupun formulir permintaan."}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm leading-6 text-muted">
                  Hapus barang{" "}
                  <span className="font-semibold text-ink">{item.name}</span>{" "}
                  <span className="font-mono">({item.code})</span> secara
                  permanen? Tindakan ini tidak dapat dibatalkan.
                </p>
                <p className="rounded-xl border border-warn/25 bg-warn/5 px-3.5 py-3 text-sm leading-5 text-muted">
                  Barang yang sudah memiliki riwayat stok atau permintaan tidak
                  dapat dihapus permanen. Gunakan <strong>Nonaktifkan</strong>{" "}
                  untuk menyembunyikannya tanpa menghapus riwayat.
                </p>
              </>
            )}

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm font-medium leading-5 text-danger"
              >
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-line px-4 py-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeDialog}
              disabled={isPending}
              className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
            >
              Batal
            </button>
            {hasHistory ? (
              item.isActive ? (
                <button
                  type="button"
                  onClick={handleDeactivate}
                  disabled={isPending}
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75"
                >
                  {isPending ? (
                    <LoaderCircle
                      className="size-4 animate-spin motion-reduce:animate-none"
                      aria-hidden="true"
                    />
                  ) : null}
                  {isPending ? "Memproses..." : "Nonaktifkan Barang"}
                </button>
              ) : null
            ) : (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending}
                className={cn(
                  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white transition-colors hover:bg-danger/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-wait disabled:opacity-60",
                )}
              >
                {isPending ? (
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Trash2 className="size-4" aria-hidden="true" />
                )}
                {isPending ? "Menghapus..." : "Hapus Barang"}
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
