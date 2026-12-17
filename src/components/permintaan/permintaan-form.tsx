"use client";

import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  Hash,
  LoaderCircle,
  LockKeyhole,
  PackageOpen,
  Plus,
  RotateCcw,
  Send,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
} from "react";
import { buatPermintaan } from "@/app/permintaan/actions";
import { ItemPicker } from "@/components/permintaan/item-picker";
import {
  getTodayServerSnapshot,
  getTodaySnapshot,
  subscribeToPermintaanValues,
  type Employee,
  type PermintaanItem,
} from "@/lib/permintaan";
import type { CategoryOption, InventoryItem } from "@/lib/inventory";
import { cn } from "@/lib/utils";

const fieldClassName =
  "h-11 w-full rounded-xl border border-line bg-surface text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 sm:text-sm";

const secondaryButtonClassName =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

type FormErrors = {
  tanggal?: string;
  nama?: string;
  items?: string;
  form?: string;
};

export function PermintaanForm({
  employees,
  inventoryItems,
  categories,
}: {
  employees: Employee[];
  inventoryItems: InventoryItem[];
  categories: readonly CategoryOption[];
}) {
  const router = useRouter();
  const today = useSyncExternalStore(
    subscribeToPermintaanValues,
    getTodaySnapshot,
    getTodayServerSnapshot,
  );

  const [tanggal, setTanggal] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [items, setItems] = useState<PermintaanItem[]>([]);
  const [pickerKey, setPickerKey] = useState(0);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [nomor, setNomor] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tanggalInputRef = useRef<HTMLInputElement>(null);
  const namaSelectRef = useRef<HTMLSelectElement>(null);
  const tambahBarangButtonRef = useRef<HTMLButtonElement>(null);

  const tanggalValue = tanggal ?? today ?? "";
  const addedItemIds = new Set(items.map((item) => item.itemId));

  // Saat halaman ditinggalkan (mis. pindah menu), tutup dialog agar tidak
  // terbuka kembali ketika state halaman dipulihkan oleh <Activity>.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    return () => dialog?.close();
  }, []);

  function clearFieldError(field: keyof FormErrors) {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FormErrors = {};

    if (!tanggalValue) {
      nextErrors.tanggal = "Tanggal permintaan wajib diisi.";
    }

    if (!nama) {
      nextErrors.nama = "Pilih nama pegawai terlebih dahulu.";
    }

    if (items.length === 0) {
      nextErrors.items = "Tambahkan minimal satu barang yang diminta.";
    }

    setErrors(nextErrors);

    if (nextErrors.tanggal || nextErrors.nama || nextErrors.items) {
      setIsSubmitted(false);
      setNomor(null);

      if (nextErrors.tanggal) {
        tanggalInputRef.current?.focus();
      } else if (nextErrors.nama) {
        namaSelectRef.current?.focus();
      } else {
        tambahBarangButtonRef.current?.focus();
      }

      return;
    }

    startTransition(async () => {
      const result = await buatPermintaan({
        tanggal: tanggalValue,
        employeeId: nama,
        items: items.map((item) => ({
          itemId: item.itemId,
          quantity: item.quantity,
        })),
      });

      if (result.ok && result.nomor) {
        setNomor(result.nomor);
        setIsSubmitted(true);
        setErrors({});
        setTanggal(null);
        setNama("");
        setItems([]);
        return;
      }

      setIsSubmitted(false);
      setNomor(null);
      const nextServerErrors = result.fieldErrors ?? {
        form: result.error ?? "Permintaan gagal dikirim.",
      };
      setErrors(nextServerErrors);

      if (nextServerErrors.tanggal) {
        tanggalInputRef.current?.focus();
      } else if (nextServerErrors.nama) {
        namaSelectRef.current?.focus();
      } else if (nextServerErrors.items) {
        tambahBarangButtonRef.current?.focus();
      }
    });
  }

  function handleReset() {
    setTanggal(null);
    setNama("");
    setItems([]);
    setErrors({});
    setIsSubmitted(false);
    setNomor(null);
  }

  function handleCancel() {
    handleReset();
    router.push("/");
  }

  function openDialog() {
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function handleAddItem(item: InventoryItem, quantity: number) {
    setItems((current) => [
      ...current,
      {
        id: item.id,
        itemId: item.id,
        name: item.name,
        unit: item.unit,
        quantity,
      },
    ]);
    clearFieldError("items");
    setIsSubmitted(false);
    setNomor(null);
    closeDialog();
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        aria-label="Formulir permintaan barang"
        className="mt-5 space-y-5"
      >
        <div className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <div className="space-y-1.5">
            <label
              htmlFor="nomor-permintaan"
              className="block text-sm font-semibold text-ink"
            >
              Nomor Permintaan
            </label>
            <div className="relative">
              <Hash
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="nomor-permintaan"
                name="nomor"
                type="text"
                value={nomor ?? ""}
                placeholder="Dibuat otomatis saat dikirim"
                readOnly
                aria-readonly="true"
                aria-describedby="nomor-permintaan-help"
                className={cn(
                  fieldClassName,
                  "cursor-default bg-canvas pl-9 pr-10 font-mono font-semibold tracking-[0.01em] text-ink focus-visible:border-line focus-visible:ring-0",
                )}
              />
              <LockKeyhole
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
            </div>
            <p
              id="nomor-permintaan-help"
              className="text-xs leading-5 text-muted"
            >
              {nomor
                ? "Nomor dibuat otomatis oleh sistem dan tidak dapat diubah. Gunakan nomor ini untuk melacak status permintaan."
                : "Nomor dibuat otomatis oleh sistem saat permintaan berhasil dikirim."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="tanggal-permintaan"
                className="block text-sm font-semibold text-ink"
              >
                Tanggal Permintaan
              </label>
              <div className="relative">
                <CalendarDays
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  ref={tanggalInputRef}
                  id="tanggal-permintaan"
                  name="tanggal"
                  type="date"
                  value={tanggalValue}
                  onChange={(event) => {
                    setTanggal(event.target.value);
                    clearFieldError("tanggal");
                    setIsSubmitted(false);
                    setNomor(null);
                  }}
                  disabled={isPending}
                  aria-invalid={errors.tanggal ? true : undefined}
                  aria-describedby={
                    errors.tanggal ? "tanggal-permintaan-error" : undefined
                  }
                  className={cn(
                    fieldClassName,
                    "pl-9 pr-3.5",
                    errors.tanggal &&
                      "border-danger/60 focus-visible:border-danger focus-visible:ring-danger/10",
                  )}
                />
              </div>
              {errors.tanggal ? (
                <p
                  id="tanggal-permintaan-error"
                  role="alert"
                  className="text-xs font-medium leading-5 text-danger"
                >
                  {errors.tanggal}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="nama-pegawai"
                className="block text-sm font-semibold text-ink"
              >
                Nama
              </label>
              <div className="relative">
                <UserRound
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <select
                  ref={namaSelectRef}
                  id="nama-pegawai"
                  name="nama"
                  value={nama}
                  onChange={(event) => {
                    setNama(event.target.value);
                    clearFieldError("nama");
                    setIsSubmitted(false);
                    setNomor(null);
                  }}
                  disabled={isPending}
                  aria-invalid={errors.nama ? true : undefined}
                  aria-describedby={
                    errors.nama ? "nama-pegawai-error" : undefined
                  }
                  className={cn(
                    fieldClassName,
                    "cursor-pointer appearance-none pl-9 pr-9 font-medium",
                    nama === "" && "text-muted",
                    errors.nama &&
                      "border-danger/60 focus-visible:border-danger focus-visible:ring-danger/10",
                  )}
                >
                  <option value="" disabled>
                    Pilih nama pegawai
                  </option>
                  {employees.map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
              </div>
              {errors.nama ? (
                <p
                  id="nama-pegawai-error"
                  role="alert"
                  className="text-xs font-medium leading-5 text-danger"
                >
                  {errors.nama}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <section aria-labelledby="barang-diminta-title">
          <div className="flex items-center justify-between gap-2">
            <h2
              id="barang-diminta-title"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              Barang Diminta
            </h2>
            <button
              ref={tambahBarangButtonRef}
              type="button"
              onClick={openDialog}
              disabled={isPending}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:active:scale-100"
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah Barang
            </button>
          </div>

          <div className="mt-2 rounded-2xl border border-line bg-surface">
            {items.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-10 text-center">
                <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                  <PackageOpen className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-3.5 text-sm font-bold tracking-[-0.01em] text-ink">
                  Belum ada barang diminta
                </p>
                <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                  Klik tombol Tambah Barang untuk memasukkan barang yang
                  dibutuhkan.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-ink">
                      {item.name}
                    </span>
                    <span className="shrink-0 text-sm text-muted">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {errors.items ? (
            <p
              id="barang-diminta-error"
              role="alert"
              className="mt-2 text-sm font-medium leading-5 text-danger"
            >
              {errors.items}
            </p>
          ) : null}
        </section>

        {isSubmitted && nomor ? (
          <div
            role="status"
            className="rounded-xl border border-ok/25 bg-ok/5 px-3.5 py-3 text-sm leading-5"
          >
            <p className="font-semibold text-ok">
              Permintaan berhasil dikirim.
            </p>
            <p className="mt-0.5 text-muted">
              Nomor permintaan{" "}
              <span className="font-mono font-semibold text-ink">{nomor}</span>
              . Simpan nomor ini untuk melacak status permintaan.
            </p>
            <Link
              href={`/lacak?nomor=${encodeURIComponent(nomor)}`}
              className="mt-1.5 inline-flex min-h-9 items-center font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Lacak status permintaan
            </Link>
          </div>
        ) : null}

        {errors.form ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm font-medium leading-5 text-danger"
          >
            {errors.form}
          </p>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="button"
              onClick={handleReset}
              disabled={isPending}
              className={cn(
                secondaryButtonClassName,
                "disabled:cursor-wait disabled:opacity-60",
              )}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={isPending}
              className={cn(
                secondaryButtonClassName,
                "disabled:cursor-wait disabled:opacity-60",
              )}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Batal
            </button>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-[background-color,transform] duration-150 hover:bg-primary-strong active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75 motion-reduce:transition-none motion-reduce:active:scale-100"
          >
            {isPending ? (
              <LoaderCircle
                className="size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Send className="size-4" aria-hidden="true" />
            )}
            {isPending ? "Mengirim..." : "Kirim Permintaan"}
          </button>
        </div>
      </form>

      <dialog
        ref={dialogRef}
        aria-labelledby="tambah-barang-title"
        onClose={() => setPickerKey((key) => key + 1)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
        className="m-auto hidden max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-ink/40 backdrop:backdrop-blur-sm open:flex open:animate-fade-up motion-reduce:animate-none"
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
          <h2
            id="tambah-barang-title"
            className="text-base font-bold tracking-[-0.01em] text-ink"
          >
            Tambah Barang
          </h2>
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Tutup dialog"
            className="-mr-1.5 inline-flex size-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X className="size-[18px]" aria-hidden="true" />
          </button>
        </div>

        <ItemPicker
          key={pickerKey}
          items={inventoryItems}
          categories={categories}
          addedItemIds={addedItemIds}
          onAdd={handleAddItem}
        />
      </dialog>
    </>
  );
}
