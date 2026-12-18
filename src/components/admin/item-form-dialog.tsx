"use client";

import { LoaderCircle, Pencil, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  tambahBarangAction,
  ubahBarangAction,
} from "@/app/admin/(dashboard)/barang/actions";
import type { CategoryRecord } from "@/lib/category-repository";
import type { AdminInventoryItem } from "@/lib/inventory-repository";
import { cn } from "@/lib/utils";

const fieldClassName =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm";

type ItemFormState = {
  code: string;
  name: string;
  categoryId: string;
  unit: string;
  minStock: string;
  description: string;
  isActive: boolean;
  initialStock: string;
};

function getInitialState(
  item: AdminInventoryItem | undefined,
  categories: readonly CategoryRecord[],
  nextItemCodes: Readonly<Record<string, string>>,
): ItemFormState {
  const categoryId = item?.categoryId ?? categories[0]?.id ?? "";

  return {
    code: item?.code ?? nextItemCodes[categoryId] ?? "",
    name: item?.name ?? "",
    categoryId,
    unit: item?.unit ?? "",
    minStock: item ? String(item.minStock) : "0",
    description: item?.description ?? "",
    isActive: item?.isActive ?? true,
    initialStock: "0",
  };
}

function ItemFormTrigger({
  categories,
  nextItemCodes = {},
  item,
}: {
  categories: readonly CategoryRecord[];
  nextItemCodes?: Readonly<Record<string, string>>;
  item?: AdminInventoryItem;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState<ItemFormState>(() =>
    getInitialState(item, categories, nextItemCodes),
  );
  const [isCodeAuto, setIsCodeAuto] = useState(!item);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEdit = Boolean(item);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    return () => dialog?.close();
  }, []);

  function openDialog() {
    setForm(getInitialState(item, categories, nextItemCodes));
    setIsCodeAuto(!item);
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function updateField<Key extends keyof ItemFormState>(
    key: Key,
    value: ItemFormState[Key],
  ) {
    setForm((current) => ({ ...current, [key]: value }));

    if (error) {
      setError(null);
    }
  }

  function updateCategory(categoryId: string) {
    setForm((current) => ({
      ...current,
      categoryId,
      code:
        !item && isCodeAuto
          ? (nextItemCodes[categoryId] ?? current.code)
          : current.code,
    }));

    if (error) {
      setError(null);
    }
  }

  function useAutomaticCode() {
    setIsCodeAuto(true);
    updateField("code", nextItemCodes[form.categoryId] ?? "");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload = {
      code: form.code,
      name: form.name,
      categoryId: form.categoryId,
      unit: form.unit,
      minStock: Number(form.minStock),
      description: form.description,
      isActive: form.isActive,
      initialStock: Number(form.initialStock),
    };

    if (!Number.isInteger(payload.minStock) || payload.minStock < 0) {
      setError("Stok minimum harus bilangan bulat minimal 0.");
      return;
    }

    if (!Number.isInteger(payload.initialStock) || payload.initialStock < 0) {
      setError("Stok awal harus bilangan bulat minimal 0.");
      return;
    }

    startTransition(async () => {
      const result = item
        ? await ubahBarangAction(item.id, payload)
        : await tambahBarangAction(payload);

      if (result.ok) {
        closeDialog();
        router.refresh();
        return;
      }

      setError(result.error ?? "Data barang gagal disimpan.");
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className={cn(
          isEdit
            ? "inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            : "inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        )}
      >
        {isEdit ? (
          <Pencil className="size-3.5" aria-hidden="true" />
        ) : (
          <Plus className="size-4" aria-hidden="true" />
        )}
        {isEdit ? "Ubah" : "Tambah Barang"}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="barang-dialog-title"
        onClose={() => setError(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget && !isPending) {
            closeDialog();
          }
        }}
        className="m-auto hidden max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:flex open:animate-fade-up motion-reduce:animate-none"
      >
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5">
            <h2
              id="barang-dialog-title"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              {isEdit ? "Ubah Barang" : "Tambah Barang"}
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

          <div className="min-h-0 space-y-3 overflow-y-auto px-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="barang-kode"
                  className="block text-sm font-semibold text-ink"
                >
                  Kode barang
                </label>
                <input
                  id="barang-kode"
                  value={form.code}
                  onChange={(event) => {
                    setIsCodeAuto(false);
                    updateField("code", event.target.value.toUpperCase());
                  }}
                  required={isEdit}
                  maxLength={30}
                  disabled={isPending}
                  autoComplete="off"
                  placeholder="ATK-007"
                  className={cn(fieldClassName, "font-mono uppercase")}
                />
                {isEdit ? (
                  <p className="text-xs leading-5 text-muted">
                    Kode barang dapat diubah bila perlu.
                  </p>
                ) : (
                  <p className="text-xs leading-5 text-muted">
                    Terisi otomatis dari kategori. Kode tetap bisa disesuaikan
                    {!isCodeAuto ? (
                      <>
                        {" "}
                        atau{" "}
                        <button
                          type="button"
                          onClick={useAutomaticCode}
                          disabled={isPending}
                          className="font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
                        >
                          pakai kode otomatis
                        </button>
                      </>
                    ) : null}
                    .
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="barang-satuan"
                  className="block text-sm font-semibold text-ink"
                >
                  Satuan
                </label>
                <input
                  id="barang-satuan"
                  value={form.unit}
                  onChange={(event) => updateField("unit", event.target.value)}
                  required
                  maxLength={30}
                  disabled={isPending}
                  autoComplete="off"
                  placeholder="pcs, rim, botol"
                  className={fieldClassName}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="barang-nama"
                className="block text-sm font-semibold text-ink"
              >
                Nama barang
              </label>
              <input
                id="barang-nama"
                value={form.name}
                onChange={(event) => updateField("name", event.target.value)}
                required
                maxLength={150}
                disabled={isPending}
                autoComplete="off"
                className={fieldClassName}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="barang-kategori"
                  className="block text-sm font-semibold text-ink"
                >
                  Kategori
                </label>
                <select
                  id="barang-kategori"
                  value={form.categoryId}
                  onChange={(event) => updateCategory(event.target.value)}
                  required
                  disabled={isPending}
                  className={cn(fieldClassName, "cursor-pointer")}
                >
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="barang-min-stok"
                  className="block text-sm font-semibold text-ink"
                >
                  Stok minimum
                </label>
                <input
                  id="barang-min-stok"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={form.minStock}
                  onChange={(event) =>
                    updateField("minStock", event.target.value)
                  }
                  disabled={isPending}
                  className={cn(fieldClassName, "tabular-nums")}
                />
              </div>
            </div>

            {isEdit ? (
              <p className="rounded-xl border border-line bg-canvas/70 px-3.5 py-2.5 text-xs leading-5 text-muted">
                Stok saat ini <span className="font-semibold text-ink">{item?.stock}</span>{" "}
                {item?.unit}. Gunakan tombol <strong>Atur Stok</strong> untuk
                mengubah stok agar tercatat di riwayat.
              </p>
            ) : (
              <div className="space-y-1.5">
                <label
                  htmlFor="barang-stok-awal"
                  className="block text-sm font-semibold text-ink"
                >
                  Stok awal
                </label>
                <input
                  id="barang-stok-awal"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1}
                  value={form.initialStock}
                  onChange={(event) =>
                    updateField("initialStock", event.target.value)
                  }
                  disabled={isPending}
                  className={cn(fieldClassName, "tabular-nums")}
                />
                <p className="text-xs leading-5 text-muted">
                  Stok awal akan dicatat sebagai pergerakan stok masuk.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="barang-deskripsi"
                className="block text-sm font-semibold text-ink"
              >
                Deskripsi <span className="font-normal text-muted">(opsional)</span>
              </label>
              <textarea
                id="barang-deskripsi"
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                rows={3}
                maxLength={500}
                disabled={isPending}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-line px-3.5 py-3">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  updateField("isActive", event.target.checked)
                }
                disabled={isPending}
                className="size-4 accent-primary"
              />
              <span className="text-sm">
                <span className="font-semibold text-ink">Barang aktif</span>
                <span className="block text-xs leading-5 text-muted">
                  Barang nonaktif tidak muncul di dashboard dan formulir
                  permintaan.
                </span>
              </span>
            </label>

            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm font-medium leading-5 text-danger"
              >
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-line px-4 py-3 sm:flex-row sm:justify-end">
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
      </dialog>
    </>
  );
}

export function AddItemButton({
  categories,
  nextItemCodes,
}: {
  categories: readonly CategoryRecord[];
  nextItemCodes: Readonly<Record<string, string>>;
}) {
  return (
    <ItemFormTrigger categories={categories} nextItemCodes={nextItemCodes} />
  );
}

export function EditItemButton({
  item,
  categories,
}: {
  item: AdminInventoryItem;
  categories: readonly CategoryRecord[];
}) {
  return <ItemFormTrigger categories={categories} item={item} />;
}
