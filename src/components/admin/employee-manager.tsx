"use client";

import { LoaderCircle, Pencil, Plus, UserRound, X } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import {
  tambahPegawaiAction,
  ubahPegawaiAction,
  ubahStatusPegawaiAction,
} from "@/app/admin/(dashboard)/pegawai/actions";
import type { Employee } from "@/lib/permintaan";
import { cn } from "@/lib/utils";

type DialogState = { mode: "tambah" } | { mode: "ubah"; employee: Employee };

export function EmployeeManager({ employees }: { employees: Employee[] }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const activeCount = employees.filter((employee) => employee.isActive).length;

  useLayoutEffect(() => {
    const element = dialogRef.current;

    return () => element?.close();
  }, []);

  function openAddDialog() {
    setDialog({ mode: "tambah" });
    setName("");
    setError(null);
    dialogRef.current?.showModal();
  }

  function openEditDialog(employee: Employee) {
    setDialog({ mode: "ubah", employee });
    setName(employee.name);
    setError(null);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!dialog) {
      return;
    }

    startTransition(async () => {
      const result =
        dialog.mode === "tambah"
          ? await tambahPegawaiAction(name)
          : await ubahPegawaiAction(dialog.employee.id, name);

      if (result.ok) {
        closeDialog();
        router.refresh();
        return;
      }

      setError(result.error ?? "Data pegawai gagal disimpan.");
    });
  }

  function handleToggleActive(employee: Employee) {
    setBusyId(employee.id);
    startTransition(async () => {
      const result = await ubahStatusPegawaiAction(
        employee.id,
        !employee.isActive,
      );

      setBusyId(null);

      if (!result.ok) {
        setError(result.error ?? "Status pegawai gagal diubah.");
        return;
      }

      router.refresh();
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[30px]">
            Pegawai
          </h1>
          <p className="mt-1 text-sm leading-6 text-muted">
            Data pegawai aktif akan muncul di dropdown nama pada formulir
            permintaan.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddDialog}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-sm font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Plus className="size-4" aria-hidden="true" />
          Tambah Pegawai
        </button>
      </div>

      <p className="mt-3 text-sm text-muted">
        <span className="font-semibold text-ink">{activeCount}</span> aktif dari{" "}
        <span className="font-semibold text-ink">{employees.length}</span>{" "}
        pegawai.
      </p>

      {error && !dialog ? (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm font-medium leading-5 text-danger"
        >
          {error}
        </p>
      ) : null}

      <section aria-label="Daftar pegawai" className="mt-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {employees.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-12 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-canvas text-muted">
                <UserRound className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold text-ink">
                Belum ada pegawai
              </p>
              <p className="mt-1 max-w-xs text-sm leading-6 text-muted">
                Tambahkan pegawai agar namanya dapat dipilih pada formulir
                permintaan.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {employees.map((employee) => (
                <li
                  key={employee.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold",
                        employee.isActive
                          ? "bg-primary-soft text-primary"
                          : "bg-canvas text-muted",
                      )}
                      aria-hidden="true"
                    >
                      {employee.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate text-sm font-semibold",
                          employee.isActive ? "text-ink" : "text-muted",
                        )}
                      >
                        {employee.name}
                      </p>
                      <span
                        className={cn(
                          "mt-0.5 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-bold leading-4",
                          employee.isActive
                            ? "bg-ok/10 text-ok"
                            : "bg-canvas text-muted",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-1.5 rounded-full",
                            employee.isActive ? "bg-ok-dot" : "bg-muted",
                          )}
                        />
                        {employee.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditDialog(employee)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Ubah
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(employee)}
                      disabled={busyId === employee.id}
                      className={cn(
                        "inline-flex h-10 items-center rounded-xl px-3 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60",
                        employee.isActive
                          ? "text-danger hover:bg-danger/5"
                          : "text-primary hover:bg-primary-soft",
                      )}
                    >
                      {busyId === employee.id ? (
                        <LoaderCircle
                          className="size-3.5 animate-spin motion-reduce:animate-none"
                          aria-hidden="true"
                        />
                      ) : employee.isActive ? (
                        "Nonaktifkan"
                      ) : (
                        "Aktifkan"
                      )}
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
        aria-labelledby="pegawai-dialog-title"
        onClose={() => setDialog(null)}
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
              id="pegawai-dialog-title"
              className="text-base font-bold tracking-[-0.01em] text-ink"
            >
              {dialog?.mode === "ubah" ? "Ubah Pegawai" : "Tambah Pegawai"}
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
                htmlFor="pegawai-nama"
                className="block text-sm font-semibold text-ink"
              >
                Nama pegawai
              </label>
              <input
                id="pegawai-nama"
                type="text"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);

                  if (error) {
                    setError(null);
                  }
                }}
                required
                maxLength={100}
                disabled={isPending}
                autoComplete="off"
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-base text-ink outline-none transition-[border-color,box-shadow] duration-150 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas sm:text-sm"
                placeholder="Nama lengkap pegawai"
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
              disabled={isPending || !name.trim()}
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
