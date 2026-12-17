"use server";

import { updateTag } from "next/cache";
import { requireAdminSession } from "@/lib/admin-auth";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  createEmployee,
  setEmployeeActive,
  updateEmployee,
} from "@/lib/employee-repository";
import { DomainError } from "@/lib/errors";

export type EmployeeActionState = {
  ok: boolean;
  error?: string;
};

function toActionError(error: unknown, fallback: string): EmployeeActionState {
  if (error instanceof DomainError) {
    return { ok: false, error: error.message };
  }

  console.error("[admin-pegawai] Aksi gagal.", error);

  return { ok: false, error: fallback };
}

export async function tambahPegawaiAction(
  name: string,
): Promise<EmployeeActionState> {
  await requireAdminSession();

  try {
    await createEmployee(name);
    updateTag(CACHE_TAGS.employees);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Pegawai gagal ditambahkan. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function ubahPegawaiAction(
  id: string,
  name: string,
): Promise<EmployeeActionState> {
  await requireAdminSession();

  try {
    await updateEmployee(id, name);
    updateTag(CACHE_TAGS.employees);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Data pegawai gagal diubah. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function ubahStatusPegawaiAction(
  id: string,
  isActive: boolean,
): Promise<EmployeeActionState> {
  await requireAdminSession();

  try {
    await setEmployeeActive(id, isActive);
    updateTag(CACHE_TAGS.employees);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Status pegawai gagal diubah. Coba lagi beberapa saat lagi.",
    );
  }
}
