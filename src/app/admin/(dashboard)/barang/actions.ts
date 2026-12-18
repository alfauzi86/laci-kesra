"use server";

import { updateTag } from "next/cache";
import { requireAdminSession } from "@/lib/admin-auth";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { DomainError } from "@/lib/errors";
import {
  adjustInventoryStock,
  createInventoryItem,
  deleteInventoryItem,
  setInventoryItemActive,
  updateInventoryItem,
  type ItemMutationResult,
  type StockAdjustmentType,
} from "@/lib/inventory-repository";
import type { ItemNameCandidate } from "@/lib/item-name";

export type BarangActionState = {
  ok: boolean;
  error?: string;
  duplicate?: ItemNameCandidate;
  needsConfirmation?: boolean;
  similarItems?: ItemNameCandidate[];
};

export type BarangDeleteActionState = {
  ok: boolean;
  error?: string;
  hasHistory?: boolean;
  stockMovements?: number;
  permintaanItems?: number;
};

function toActionError(error: unknown, fallback: string): BarangActionState {
  if (error instanceof DomainError) {
    return { ok: false, error: error.message };
  }

  console.error("[admin-barang] Aksi gagal.", error);

  return { ok: false, error: fallback };
}

export type BarangInputPayload = {
  code: string;
  name: string;
  categoryId: string;
  unit: string;
  minStock: number;
  description: string;
  isActive: boolean;
  initialStock: number;
  confirmSimilar?: boolean;
};

function toMutationActionState(result: ItemMutationResult): BarangActionState {
  if (result.status === "duplicate") {
    return {
      ok: false,
      error: `Nama barang "${result.existing.name}" sudah terdaftar di kategori ${result.existing.categoryName} dengan kode ${result.existing.code}.`,
      duplicate: result.existing,
    };
  }

  if (result.status === "needsConfirmation") {
    return {
      ok: false,
      needsConfirmation: true,
      similarItems: result.similar,
    };
  }

  return { ok: true };
}

function validateItemPayload(
  input: BarangInputPayload,
  options: { requireCode: boolean },
): string | null {
  if (!input || typeof input !== "object") {
    return "Data barang tidak valid.";
  }

  const code = input.code?.trim() ?? "";

  if (options.requireCode && !code) {
    return "Kode barang wajib diisi.";
  }

  if (code.length > 30) {
    return "Kode barang maksimal 30 karakter.";
  }

  if (!input.name?.trim()) {
    return "Nama barang wajib diisi.";
  }

  if (input.name.trim().length > 150) {
    return "Nama barang maksimal 150 karakter.";
  }

  if (!input.unit?.trim()) {
    return "Satuan wajib diisi.";
  }

  if (input.unit.trim().length > 30) {
    return "Satuan maksimal 30 karakter.";
  }

  if (!input.categoryId) {
    return "Pilih kategori barang.";
  }

  if (!Number.isInteger(input.minStock) || input.minStock < 0) {
    return "Stok minimum harus bilangan bulat minimal 0.";
  }

  if (!Number.isInteger(input.initialStock) || input.initialStock < 0) {
    return "Stok awal harus bilangan bulat minimal 0.";
  }

  if (input.description.trim().length > 500) {
    return "Deskripsi maksimal 500 karakter.";
  }

  return null;
}

export async function tambahBarangAction(
  input: BarangInputPayload,
): Promise<BarangActionState> {
  await requireAdminSession();

  const validationError = validateItemPayload(input, { requireCode: false });

  if (validationError) {
    return { ok: false, error: validationError };
  }

  try {
    const result = await createInventoryItem(
      {
        code: (input.code ?? "").trim(),
        name: input.name.trim(),
        categoryId: input.categoryId,
        unit: input.unit.trim(),
        minStock: input.minStock,
        description: input.description.trim(),
        isActive: input.isActive,
        initialStock: input.initialStock,
      },
      { confirmSimilar: Boolean(input.confirmSimilar) },
    );

    if (!result || result.status !== "created") {
      return toMutationActionState(result);
    }

    updateTag(CACHE_TAGS.inventory);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Barang gagal ditambahkan. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function ubahBarangAction(
  id: string,
  input: BarangInputPayload,
): Promise<BarangActionState> {
  await requireAdminSession();

  const validationError = validateItemPayload(input, { requireCode: true });

  if (validationError) {
    return { ok: false, error: validationError };
  }

  try {
    const result = await updateInventoryItem(
      id,
      {
        code: input.code,
        name: input.name.trim(),
        categoryId: input.categoryId,
        unit: input.unit.trim(),
        minStock: input.minStock,
        description: input.description.trim(),
        isActive: input.isActive,
      },
      { confirmSimilar: Boolean(input.confirmSimilar) },
    );

    if (!result || result.status !== "updated") {
      return toMutationActionState(result);
    }

    updateTag(CACHE_TAGS.inventory);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Data barang gagal diubah. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function hapusBarangAction(
  id: string,
): Promise<BarangDeleteActionState> {
  await requireAdminSession();

  try {
    const result = await deleteInventoryItem(id);

    if (result.status === "hasHistory") {
      return {
        ok: false,
        hasHistory: true,
        stockMovements: result.stockMovements,
        permintaanItems: result.permintaanItems,
        error:
          "Barang tidak dapat dihapus permanen karena sudah memiliki riwayat. Nonaktifkan barang ini agar tidak muncul lagi.",
      };
    }

    updateTag(CACHE_TAGS.inventory);
    return { ok: true };
  } catch (error) {
    if (error instanceof DomainError) {
      return { ok: false, error: error.message };
    }

    console.error("[admin-barang] Hapus barang gagal.", error);

    return {
      ok: false,
      error: "Barang gagal dihapus. Coba lagi beberapa saat lagi.",
    };
  }
}

export async function nonaktifkanBarangAction(
  id: string,
): Promise<BarangActionState> {
  await requireAdminSession();

  try {
    await setInventoryItemActive(id, false);
    updateTag(CACHE_TAGS.inventory);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Barang gagal dinonaktifkan. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function sesuaikanStokAction(
  id: string,
  tipe: StockAdjustmentType,
  jumlah: number,
  catatan: string,
): Promise<BarangActionState> {
  await requireAdminSession();

  if (!["MASUK", "KELUAR", "PENYESUAIAN"].includes(tipe)) {
    return { ok: false, error: "Jenis penyesuaian stok tidak valid." };
  }

  if (!Number.isInteger(jumlah)) {
    return { ok: false, error: "Jumlah harus bilangan bulat." };
  }

  if (tipe === "PENYESUAIAN" ? jumlah < 0 : jumlah < 1) {
    return {
      ok: false,
      error:
        tipe === "PENYESUAIAN"
          ? "Stok baru tidak boleh negatif."
          : "Jumlah harus minimal 1.",
    };
  }

  if (jumlah > 1_000_000) {
    return { ok: false, error: "Jumlah terlalu besar." };
  }

  if (catatan.trim().length > 300) {
    return { ok: false, error: "Catatan maksimal 300 karakter." };
  }

  try {
    await adjustInventoryStock(id, tipe, jumlah, catatan.trim());
    updateTag(CACHE_TAGS.inventory);
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Stok gagal disesuaikan. Coba lagi beberapa saat lagi.",
    );
  }
}
