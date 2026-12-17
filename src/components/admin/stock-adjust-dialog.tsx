"use client";

import { LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { sesuaikanStokAction } from "@/app/admin/(dashboard)/barang/actions";
import { formatNumber } from "@/lib/format";
import type { StockAdjustmentType } from "@/lib/inventory-repository";
import { cn } from "@/lib/utils";

const fieldClassName =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm";

const TYPE_LABEL: Record<StockAdjustmentType, string> = {
  MASUK: "Stok masuk",
  KELUAR: "Stok keluar",
  PENYESUAIAN: "Penyesuaian stok",
};

export function StockAdjustButton({
  item,
  label = "Atur Stok",
}: {
  item: { id: string; name: string; unit: string; stock: number };
  label?: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tipe, setTipe] = useState<StockAdjustmentType>("MASUK");
  const [amount, setAmount] = useState("1");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    return () => dialog?.close();
  }, []);

  function openDialog() {
    setTipe("MASUK");
    setAmount("1");
    setNote("");
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function handleTypeChange(nextType: StockAdjustmentType) {
    setTipe(nextType);

    if (nextType === "PENYESUAIAN") {
      setAmount(String(item.stock));
    } else {
      setAmount("1");
    }

    if (error) {
      setError(null);
    }
  }

  const parsedAmount = Number(amount);
  const validAmount = Number.isInteger(parsedAmount) && parsedAmount >= 0;
  const nextStock =
    tipe === "MASUK"
      ? item.stock + (validAmount ? parsedAmount : 0)
      : tipe === "KELUAR"
        ? item.stock - (validAmount ? parsedAmount : 0)
        : validAmount
          ? parsedAmount
          : item.stock;
  const amountLabel =
    tipe === "PENYESUAIAN"
      ? "Stok baru"
      : tipe === "MASUK"
        ? "Jumlah masuk"
        : "Jumlah keluar";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!Number.isInteger(parsedAmount)) {
      setError("Jumlah harus bilangan bulat.");
      return;
    }

    if (tipe === "PENYESUAIAN" ? parsedAmount < 0 : parsedAmount < 1) {
      setError(
        tipe === "PENYESUAIAN"
          ? "Stok baru tidak boleh negatif."
          : "Jumlah harus minimal 1.",
      );
      return;
    }

    startTransition(async () => {
      const result = await sesuaikanStokAction(
        item.id,
        tipe,
        parsedAmount,
        note,
      );

      if (result.ok) {
        closeDialog();
        router.refresh();
        return;
      }

      setError(result.error ?? "Stok gagal disesuaikan.");
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <SlidersHorizontal className="size-3.5" aria-hidden="true" />
        {label}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="stok-dialog-title"
        onClose={() => setError(null)}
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
              id="stok-dialog-title"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Atur Stok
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
            <div className="rounded-xl border border-line bg-canvas/70 px-3.5 py-3">
              <p className="text-sm font-semibold leading-snug text-ink">
                {item.name}
              </p>
              <p className="mt-1 text-sm text-muted">
                Stok saat ini{" "}
                <span className="font-semibold text-ink tabular-nums">
                  {formatNumber(item.stock)} {item.unit}
                </span>
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="stok-tipe"
                className="block text-sm font-semibold text-ink"
              >
                Jenis penyesuaian
              </label>
              <select
                id="stok-tipe"
                value={tipe}
                onChange={(event) =>
                  handleTypeChange(event.target.value as StockAdjustmentType)
                }
                disabled={isPending}
                className={cn(fieldClassName, "cursor-pointer font-medium")}
              >
                {(["MASUK", "KELUAR", "PENYESUAIAN"] as const).map((value) => (
                  <option key={value} value={value}>
                    {TYPE_LABEL[value]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="stok-jumlah"
                className="block text-sm font-semibold text-ink"
              >
                {amountLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="stok-jumlah"
                  type="number"
                  inputMode="numeric"
                  min={tipe === "PENYESUAIAN" ? 0 : 1}
                  step={1}
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);

                    if (error) {
                      setError(null);
                    }
                  }}
                  disabled={isPending}
                  className={cn(fieldClassName, "font-semibold tabular-nums")}
                />
                <span className="shrink-0 text-sm font-medium text-muted">
                  {item.unit}
                </span>
              </div>
              <p
                className={cn(
                  "text-xs leading-5",
                  nextStock < 0 ? "font-semibold text-danger" : "text-muted",
                )}
              >
                {nextStock < 0
                  ? "Stok tidak boleh negatif."
                  : `Stok setelah disimpan: ${formatNumber(nextStock)} ${item.unit}.`}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="stok-catatan"
                className="block text-sm font-semibold text-ink"
              >
                Catatan <span className="font-normal text-muted">(opsional)</span>
              </label>
              <textarea
                id="stok-catatan"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={2}
                maxLength={300}
                disabled={isPending}
                placeholder="Contoh: pengadaan bulan Desember"
                className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm"
              />
            </div>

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
            <button
              type="submit"
              disabled={isPending || nextStock < 0}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75"
            >
              {isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : null}
              {isPending ? "Menyimpan..." : "Simpan Stok"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
