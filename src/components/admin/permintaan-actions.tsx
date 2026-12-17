"use client";

import { Check, LoaderCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  selesaikanPermintaanAction,
  setujuiPermintaanAction,
  tolakPermintaanAction,
} from "@/app/admin/(dashboard)/permintaan/actions";
import type { PermintaanStatus } from "@/lib/permintaan";
import { cn } from "@/lib/utils";

type DialogMode = "setujui" | "tolak" | "selesaikan";

const secondaryButtonClassName =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60";

const primaryButtonClassName =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75";

const dangerButtonClassName =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white transition-colors hover:bg-danger/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-wait disabled:opacity-75";

export function PermintaanActions({
  id,
  status,
}: {
  id: string;
  status: PermintaanStatus;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<DialogMode | null>(null);
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    return () => dialog?.close();
  }, []);

  function openDialog(nextMode: DialogMode) {
    setMode(nextMode);
    setCatatan("");
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!mode) {
      return;
    }

    startTransition(async () => {
      const result =
        mode === "tolak"
          ? await tolakPermintaanAction(id, catatan)
          : mode === "setujui"
            ? await setujuiPermintaanAction(id)
            : await selesaikanPermintaanAction(id);

      if (result.ok) {
        closeDialog();
        router.refresh();
        return;
      }

      setError(result.error ?? "Aksi gagal diproses.");
    });
  }

  const dialogTitle =
    mode === "tolak"
      ? "Tolak Permintaan"
      : mode === "selesaikan"
        ? "Selesaikan Permintaan"
        : "Setujui Permintaan";

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row">
        {status === "MENUNGGU" ? (
          <>
            <button
              type="button"
              onClick={() => openDialog("setujui")}
              className={primaryButtonClassName}
            >
              <Check className="size-4" aria-hidden="true" />
              Setujui Permintaan
            </button>
            <button
              type="button"
              onClick={() => openDialog("tolak")}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-surface px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            >
              <X className="size-4" aria-hidden="true" />
              Tolak
            </button>
          </>
        ) : null}

        {status === "DISETUJUI" ? (
          <button
            type="button"
            onClick={() => openDialog("selesaikan")}
            className={primaryButtonClassName}
          >
            <Check className="size-4" aria-hidden="true" />
            Tandai Selesai
          </button>
        ) : null}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="permintaan-action-title"
        onClose={() => setMode(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget && !isPending) {
            closeDialog();
          }
        }}
        className="m-auto hidden w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:block open:animate-fade-up motion-reduce:animate-none"
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <h2
              id="permintaan-action-title"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              {dialogTitle}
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
            <p className="text-sm leading-6 text-muted">
              {mode === "tolak"
                ? "Permintaan akan ditolak dan tidak mengurangi stok. Tuliskan alasan agar pemohon mengetahuinya."
                : mode === "selesaikan"
                  ? "Tandai permintaan ini selesai setelah barang diserahkan kepada pemohon."
                  : "Stok barang akan otomatis dikurangi sesuai jumlah yang diminta. Pastikan stok mencukupi."}
            </p>

            {mode === "tolak" ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="alasan-penolakan"
                  className="block text-sm font-semibold text-ink"
                >
                  Alasan penolakan
                </label>
                <textarea
                  id="alasan-penolakan"
                  value={catatan}
                  onChange={(event) => {
                    setCatatan(event.target.value);

                    if (error) {
                      setError(null);
                    }
                  }}
                  rows={3}
                  maxLength={500}
                  required
                  disabled={isPending}
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm"
                  placeholder="Contoh: stok sedang kosong dan menunggu pengadaan."
                />
              </div>
            ) : null}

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
              className={secondaryButtonClassName}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isPending || (mode === "tolak" && !catatan.trim())}
              className={cn(
                mode === "tolak" ? dangerButtonClassName : primaryButtonClassName,
              )}
            >
              {isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Check className="size-4" aria-hidden="true" />
              )}
              {isPending
                ? "Memproses..."
                : mode === "tolak"
                  ? "Tolak Permintaan"
                  : mode === "selesaikan"
                    ? "Tandai Selesai"
                    : "Setujui"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
