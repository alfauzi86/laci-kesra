"use server";

import { updateTag } from "next/cache";
import { requireAdminSession } from "@/lib/admin-auth";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { DomainError } from "@/lib/errors";
import {
  approvePermintaan,
  completePermintaan,
  rejectPermintaan,
} from "@/lib/permintaan-repository";

export type PermintaanActionState = {
  ok: boolean;
  error?: string;
};

function toActionError(error: unknown, fallback: string): PermintaanActionState {
  if (error instanceof DomainError) {
    return { ok: false, error: error.message };
  }

  console.error("[admin-permintaan] Aksi gagal.", error);

  return { ok: false, error: fallback };
}

export async function setujuiPermintaanAction(
  id: string,
): Promise<PermintaanActionState> {
  await requireAdminSession();

  try {
    await approvePermintaan(id);
    updateTag(CACHE_TAGS.inventory);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Permintaan gagal disetujui. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function tolakPermintaanAction(
  id: string,
  catatan: string,
): Promise<PermintaanActionState> {
  await requireAdminSession();

  try {
    await rejectPermintaan(id, catatan);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Permintaan gagal ditolak. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function selesaikanPermintaanAction(
  id: string,
): Promise<PermintaanActionState> {
  await requireAdminSession();

  try {
    await completePermintaan(id);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Permintaan gagal diselesaikan. Coba lagi beberapa saat lagi.",
    );
  }
}
