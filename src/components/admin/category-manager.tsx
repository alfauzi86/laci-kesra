"use client";

import { LoaderCircle, Pencil, Plus, Tags, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  hapusKategoriAction,
  tambahKategoriAction,
  ubahKategoriAction,
} from "@/app/admin/(dashboard)/kategori/actions";
import type { AdminCategoryRecord } from "@/lib/category-repository";
import { suggestCodePrefix } from "@/lib/item-code";
import { cn } from "@/lib/utils";

const fieldClassName =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm";

type FormState = {
  name: string;
  slug: string;
  codePrefix: string;
  sortOrder: string;
};
type DialogState =
  | { mode: "tambah" }
  | { mode: "ubah"; category: AdminCategoryRecord }
  | { mode: "hapus"; category: AdminCategoryRecord };

function getFormState(category?: AdminCategoryRecord): FormState {
  return {
    name: category?.name ?? "",
    slug: category?.slug ?? "",
    codePrefix: category?.codePrefix ?? "",
    sortOrder: category ? String(category.sortOrder) : "0",
  };
}

export function CategoryManager({
  categories,
}: {
  categories: AdminCategoryRecord[];
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [form, setForm] = useState<FormState>(() => getFormState());
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    const dialogElement = dialogRef.current;

    return () => dialogElement?.close();
  }, []);

  function openDialog(nextDialog: DialogState) {
    setDialog(nextDialog);
    setForm(
      getFormState(
        nextDialog.mode === "tambah" ? undefined : nextDialog.category,
      ),
    );
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function updateField<Key extends keyof FormState>(
    key: Key,
    value: FormState[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }));

    if (error) {
      setError(null);
    }
  }

  function updateName(value: string) {
    setForm((current) => {
      const previousSuggestion = suggestCodePrefix(current.name);
      const followsSuggestion =
        current.codePrefix === "" || current.codePrefix === previousSuggestion;

      return {
        ...current,
        name: value,
        codePrefix: followsSuggestion
          ? suggestCodePrefix(value)
          : current.codePrefix,
      };
    });

    if (error) {
      setError(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!dialog || dialog.mode === "hapus") {
      return;
    }

    const sortOrder = Number(form.sortOrder);
    const codePrefix = form.codePrefix.trim().toUpperCase();

    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setError("Urutan harus bilangan bulat minimal 0.");
      return;
    }

    if (!/^[A-Z0-9]{2,5}$/.test(codePrefix)) {
      setError("Prefix kode barang harus 2–5 karakter huruf kapital atau angka.");
      return;
    }

    startTransition(async () => {
      const result =
        dialog.mode === "tambah"
          ? await tambahKategoriAction(
              form.name,
              form.slug,
              codePrefix,
              sortOrder,
            )
          : await ubahKategoriAction(
              dialog.category.id,
              form.name,
              form.slug,
              codePrefix,
              sortOrder,
            );

      if (result.ok) {
        closeDialog();
        router.refresh();
        return;
      }

      setError(result.error ?? "Kategori gagal disimpan.");
    });
  }

  function handleDelete() {
    if (!dialog || dialog.mode !== "hapus") {
      return;
    }

    startTransition(async () => {
      const result = await hapusKategoriAction(dialog.category.id);

      if (result.ok) {
        closeDialog();
        router.refresh();
        return;
      }

      setError(result.error ?? "Kategori gagal dihapus.");
    });
  }

  const isDelete = dialog?.mode === "hapus";
  const isEdit = dialog?.mode === "ubah";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            Kategori
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Kategori dipakai untuk filter di dashboard dan formulir permintaan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openDialog({ mode: "tambah" })}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Plus className="size-4" aria-hidden="true" />
          Tambah Kategori
        </button>
      </div>

      <section aria-label="Daftar kategori" className="mt-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {categories.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                <Tags className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold text-ink">
                Belum ada kategori
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                Tambahkan kategori sebelum menambahkan barang.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {categories.map((category) => (
                <li
                  key={category.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {category.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Prefix{" "}
                      <span className="font-mono font-medium">
                        {category.codePrefix}
                      </span>{" "}
                      · slug{" "}
                      <span className="font-mono font-medium">
                        {category.slug}
                      </span>{" "}
                      · urutan {category.sortOrder} ·{" "}
                      {category.itemCount} barang
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        openDialog({ mode: "ubah", category })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openDialog({ mode: "hapus", category })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-danger transition-colors hover:bg-danger/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Hapus
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby="kategori-dialog-title"
        onClose={() => setDialog(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget && !isPending) {
            closeDialog();
          }
        }}
        className="m-auto hidden w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:block open:animate-fade-up motion-reduce:animate-none"
      >
        {isDelete && dialog?.mode === "hapus" ? (
          <div>
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
              <h2
                id="kategori-dialog-title"
                className="text-base font-bold tracking-[-0.01em] text-ink"
              >
                Hapus Kategori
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
                Hapus kategori{" "}
                <span className="font-semibold text-ink">
                  {dialog.category.name}
                </span>
                ? Tindakan ini tidak dapat dibatalkan.
              </p>
              {dialog.category.itemCount > 0 ? (
                <p className="rounded-xl border border-warn/25 bg-warn/5 px-3.5 py-3 text-sm leading-5 text-muted">
                  Kategori ini masih dipakai {dialog.category.itemCount} barang.
                  Pindahkan barang ke kategori lain sebelum menghapus.
                </p>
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
                className="inline-flex h-11 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isPending || dialog.category.itemCount > 0}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-danger px-4 text-sm font-semibold text-white transition-colors hover:bg-danger/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger disabled:cursor-wait disabled:opacity-60"
              >
                {isPending ? (
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : (
                  <Trash2 className="size-4" aria-hidden="true" />
                )}
                {isPending ? "Menghapus..." : "Hapus Kategori"}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
              <h2
                id="kategori-dialog-title"
                className="text-base font-bold tracking-[-0.01em] text-ink"
              >
                {isEdit ? "Ubah Kategori" : "Tambah Kategori"}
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
              <div className="space-y-1.5">
                <label
                  htmlFor="kategori-nama"
                  className="block text-sm font-semibold text-ink"
                >
                  Nama kategori
                </label>
                <input
                  id="kategori-nama"
                  value={form.name}
                  onChange={(event) => updateName(event.target.value)}
                  required
                  maxLength={60}
                  disabled={isPending}
                  autoComplete="off"
                  placeholder="Contoh: Alat Tulis"
                  className={fieldClassName}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="kategori-slug"
                  className="block text-sm font-semibold text-ink"
                >
                  Slug
                </label>
                <input
                  id="kategori-slug"
                  value={form.slug}
                  onChange={(event) => updateField("slug", event.target.value)}
                  required
                  maxLength={60}
                  disabled={isPending}
                  autoComplete="off"
                  placeholder="alat-tulis"
                  className={cn(fieldClassName, "font-mono")}
                />
                <p className="text-xs leading-5 text-muted">
                  Dipakai pada URL filter. Huruf kecil, angka, dan tanda
                  hubung.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="kategori-prefix"
                  className="block text-sm font-semibold text-ink"
                >
                  Prefix kode barang
                </label>
                <input
                  id="kategori-prefix"
                  value={form.codePrefix}
                  onChange={(event) =>
                    updateField(
                      "codePrefix",
                      event.target.value.toUpperCase(),
                    )
                  }
                  required
                  maxLength={5}
                  disabled={isPending}
                  autoComplete="off"
                  placeholder="ATK"
                  className={cn(fieldClassName, "font-mono uppercase")}
                />
                <p className="text-xs leading-5 text-muted">
                  Awal kode barang, mis. <span className="font-mono">ATK</span>{" "}
                  menjadi <span className="font-mono">ATK-007</span>. 2–5
                  huruf kapital atau angka dan harus unik.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="kategori-urutan"
                  className="block text-sm font-semibold text-ink"
                >
                  Urutan tampil
                </label>
                <input
                  id="kategori-urutan"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={form.sortOrder}
                  onChange={(event) =>
                    updateField("sortOrder", event.target.value)
                  }
                  disabled={isPending}
                  className={cn(fieldClassName, "tabular-nums")}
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
                disabled={isPending}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75"
              >
                {isPending ? (
                  <LoaderCircle
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                ) : null}
                {isPending ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
