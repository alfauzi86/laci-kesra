import { Prisma } from "@prisma/client";
import { cacheTag } from "next/cache";
import { DomainError } from "@/lib/errors";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { InventoryItem } from "@/lib/inventory";
import { getNextItemCode, normalizeItemCode } from "@/lib/item-code";
import {
  findItemNameConflicts,
  normalizeItemName,
  type ItemNameCandidate,
} from "@/lib/item-name";
import { prisma } from "@/lib/prisma";

const itemWithCategory = {
  category: { select: { id: true, slug: true, name: true } },
} as const;

type PrismaItemWithCategory = {
  id: string;
  code: string;
  name: string;
  unit: string;
  stock: number;
  minStock: number;
  description: string | null;
  isActive: boolean;
  updatedAt: Date;
  category: { id: string; slug: string; name: string };
};

function mapItem(item: PrismaItemWithCategory): InventoryItem {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    category: item.category.slug,
    categoryName: item.category.name,
    unit: item.unit,
    stock: item.stock,
    minStock: item.minStock,
    description: item.description ?? "",
    isActive: item.isActive,
    updatedAt: item.updatedAt.toISOString(),
  };
}

/** Barang aktif untuk dashboard publik dan formulir permintaan (di-cache). */
export async function getInventoryItems(): Promise<InventoryItem[]> {
  "use cache";
  cacheTag(CACHE_TAGS.inventory);

  const items = await prisma.item.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
    include: itemWithCategory,
  });

  return items.map(mapItem);
}

export type AdminInventoryItem = InventoryItem & {
  categoryId: string;
};

const itemNameCandidateSelect = {
  id: true,
  code: true,
  name: true,
  categoryId: true,
  unit: true,
  stock: true,
  isActive: true,
  category: { select: { name: true } },
} as const;

type ItemNameCandidateRow = {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  unit: string;
  stock: number;
  isActive: boolean;
  category: { name: string };
};

function mapItemNameCandidate(row: ItemNameCandidateRow): ItemNameCandidate {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    unit: row.unit,
    stock: row.stock,
    isActive: row.isActive,
  };
}

/** Daftar ringan barang untuk deteksi nama ganda di formulir admin. */
export async function getItemNameCandidates(): Promise<ItemNameCandidate[]> {
  const items = await prisma.item.findMany({
    orderBy: [{ name: "asc" }, { code: "asc" }],
    select: itemNameCandidateSelect,
  });

  return items.map(mapItemNameCandidate);
}

/** Semua barang (aktif dan nonaktif) untuk halaman admin. */
export async function getAdminInventoryItems(): Promise<AdminInventoryItem[]> {
  const items = await prisma.item.findMany({
    orderBy: { code: "asc" },
    include: itemWithCategory,
  });

  return items.map((item) => ({
    ...mapItem(item),
    categoryId: item.category.id,
  }));
}

export type StockMovementRecord = {
  id: string;
  tipe: string;
  jumlah: number;
  catatan: string | null;
  createdAt: string;
  nomorPermintaan: string | null;
};

export type InventoryItemDetail = AdminInventoryItem & {
  movements: StockMovementRecord[];
};

export async function getInventoryItemDetail(
  id: string,
): Promise<InventoryItemDetail | null> {
  const item = await prisma.item.findUnique({
    where: { id },
    include: {
      ...itemWithCategory,
      stockMovements: {
        orderBy: { createdAt: "desc" },
        take: 100,
        include: { permintaan: { select: { nomor: true } } },
      },
    },
  });

  if (!item) {
    return null;
  }

  return {
    ...mapItem(item),
    categoryId: item.category.id,
    movements: item.stockMovements.map((movement) => ({
      id: movement.id,
      tipe: movement.tipe,
      jumlah: movement.jumlah,
      catatan: movement.catatan,
      createdAt: movement.createdAt.toISOString(),
      nomorPermintaan: movement.permintaan?.nomor ?? null,
    })),
  };
}

export type InventoryItemInput = {
  code: string;
  name: string;
  categoryId: string;
  unit: string;
  minStock: number;
  description: string;
  isActive: boolean;
  initialStock: number;
};

export type ItemMutationResult =
  | { status: "created"; id: string }
  | { status: "updated"; id: string }
  | { status: "duplicate"; existing: ItemNameCandidate }
  | { status: "needsConfirmation"; similar: ItemNameCandidate[] };

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

function mergeUniqueCandidates(
  first: readonly ItemNameCandidate[],
  second: readonly ItemNameCandidate[],
): ItemNameCandidate[] {
  const seen = new Set<string>();
  const merged: ItemNameCandidate[] = [];

  for (const item of [...first, ...second]) {
    if (seen.has(item.id)) {
      continue;
    }

    seen.add(item.id);
    merged.push(item);
  }

  return merged;
}

export async function createInventoryItem(
  input: InventoryItemInput,
  options: { confirmSimilar?: boolean } = {},
): Promise<ItemMutationResult> {
  const submittedCode = normalizeItemCode(input.code);
  const nameKey = normalizeItemName(input.name);
  const maxAttempts = 3;

  if (!nameKey) {
    throw new DomainError("Nama barang wajib diisi.");
  }

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx): Promise<ItemMutationResult> => {
          const category = await tx.category.findUnique({
            where: { id: input.categoryId },
            select: { id: true, codePrefix: true },
          });

          if (!category) {
            throw new DomainError("Kategori barang tidak ditemukan.");
          }

          const existingItems = await tx.item.findMany({
            orderBy: { code: "asc" },
            select: itemNameCandidateSelect,
          });
          const candidates = existingItems.map(mapItemNameCandidate);
          let code = submittedCode;

          if (code) {
            if (existingItems.some((item) => item.code === code)) {
              throw new DomainError(`Kode barang "${code}" sudah digunakan.`);
            }
          } else {
            code = getNextItemCode(
              category.codePrefix,
              existingItems.map((item) => item.code),
            );
          }

          const conflicts = findItemNameConflicts(candidates, {
            name: input.name,
            categoryId: input.categoryId,
          });

          if (conflicts.exact.length > 0) {
            return { status: "duplicate", existing: conflicts.exact[0] };
          }

          const similar = mergeUniqueCandidates(
            conflicts.sameNameOtherCategory,
            conflicts.similar,
          );

          if (similar.length > 0 && !options.confirmSimilar) {
            return { status: "needsConfirmation", similar };
          }

          const created = await tx.item.create({
            data: {
              code,
              name: input.name,
              nameKey,
              categoryId: input.categoryId,
              unit: input.unit,
              stock: input.initialStock,
              minStock: input.minStock,
              description: input.description || null,
              isActive: input.isActive,
              stockMovements:
                input.initialStock > 0
                  ? {
                      create: {
                        tipe: "MASUK",
                        jumlah: input.initialStock,
                        catatan: "Stok awal saat barang ditambahkan",
                      },
                    }
                  : undefined,
            },
            select: { id: true },
          });

          return { status: "created", id: created.id };
        },
      );
    } catch (error) {
      if (isUniqueConstraintError(error) && attempt < maxAttempts) {
        continue;
      }

      throw error;
    }
  }
}

export type UpdateInventoryItemInput = Omit<
  InventoryItemInput,
  "initialStock"
>;

export async function updateInventoryItem(
  id: string,
  input: UpdateInventoryItemInput,
  options: { confirmSimilar?: boolean } = {},
): Promise<ItemMutationResult> {
  const code = normalizeItemCode(input.code);
  const nameKey = normalizeItemName(input.name);
  const maxAttempts = 2;

  if (!nameKey) {
    throw new DomainError("Nama barang wajib diisi.");
  }

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx): Promise<ItemMutationResult> => {
          const existing = await tx.item.findUnique({
            where: { id },
            select: { id: true, nameKey: true, categoryId: true },
          });

          if (!existing) {
            throw new DomainError("Barang tidak ditemukan.");
          }

          const category = await tx.category.findUnique({
            where: { id: input.categoryId },
            select: { id: true },
          });

          if (!category) {
            throw new DomainError("Kategori barang tidak ditemukan.");
          }

          const existingItems = await tx.item.findMany({
            orderBy: { code: "asc" },
            select: itemNameCandidateSelect,
          });
          const candidates = existingItems.map(mapItemNameCandidate);

          if (
            existingItems.some(
              (item) => item.id !== id && item.code === code,
            )
          ) {
            throw new DomainError(`Kode barang "${code}" sudah digunakan.`);
          }

          const conflicts = findItemNameConflicts(candidates, {
            name: input.name,
            categoryId: input.categoryId,
            excludeId: id,
          });

          if (conflicts.exact.length > 0) {
            return { status: "duplicate", existing: conflicts.exact[0] };
          }

          const similar = mergeUniqueCandidates(
            conflicts.sameNameOtherCategory,
            conflicts.similar,
          );
          const identityUnchanged =
            existing.categoryId === input.categoryId &&
            existing.nameKey === nameKey;

          if (
            similar.length > 0 &&
            !identityUnchanged &&
            !options.confirmSimilar
          ) {
            return { status: "needsConfirmation", similar };
          }

          const updated = await tx.item.update({
            where: { id },
            data: {
              code,
              name: input.name,
              nameKey,
              categoryId: input.categoryId,
              unit: input.unit,
              minStock: input.minStock,
              description: input.description || null,
              isActive: input.isActive,
            },
            select: { id: true },
          });

          return { status: "updated", id: updated.id };
        },
      );
    } catch (error) {
      if (isUniqueConstraintError(error) && attempt < maxAttempts) {
        continue;
      }

      throw error;
    }
  }
}

export type DeleteInventoryItemResult =
  | { status: "deleted" }
  | {
      status: "hasHistory";
      stockMovements: number;
      permintaanItems: number;
    };

function isForeignKeyConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2003"
  );
}

/**
 * Hapus permanen hanya untuk barang yang belum punya riwayat. Barang dengan
 * riwayat stok/permintaan harus dinonaktifkan agar data historis tetap utuh.
 */
export async function deleteInventoryItem(
  id: string,
): Promise<DeleteInventoryItemResult> {
  return prisma.$transaction(async (tx) => {
    const item = await tx.item.findUnique({
      where: { id },
      select: {
        id: true,
        _count: {
          select: { stockMovements: true, permintaanItems: true },
        },
      },
    });

    if (!item) {
      throw new DomainError("Barang tidak ditemukan.");
    }

    if (
      item._count.stockMovements > 0 ||
      item._count.permintaanItems > 0
    ) {
      return {
        status: "hasHistory",
        stockMovements: item._count.stockMovements,
        permintaanItems: item._count.permintaanItems,
      };
    }

    try {
      await tx.item.delete({ where: { id } });
      return { status: "deleted" };
    } catch (error) {
      if (isForeignKeyConstraintError(error)) {
        return {
          status: "hasHistory",
          stockMovements: item._count.stockMovements,
          permintaanItems: item._count.permintaanItems,
        };
      }

      throw error;
    }
  });
}

export async function setInventoryItemActive(
  id: string,
  isActive: boolean,
): Promise<void> {
  const item = await prisma.item.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!item) {
    throw new DomainError("Barang tidak ditemukan.");
  }

  await prisma.item.update({
    where: { id },
    data: { isActive },
  });
}

export type StockAdjustmentType = "MASUK" | "KELUAR" | "PENYESUAIAN";

export async function adjustInventoryStock(
  id: string,
  tipe: StockAdjustmentType,
  amount: number,
  note: string,
) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.item.findUnique({
      where: { id },
      select: { id: true, name: true, stock: true },
    });

    if (!item) {
      throw new DomainError("Barang tidak ditemukan.");
    }

    let delta: number;

    if (tipe === "MASUK") {
      delta = amount;
    } else if (tipe === "KELUAR") {
      delta = -amount;
    } else {
      delta = amount - item.stock;
    }

    const nextStock = item.stock + delta;

    if (nextStock < 0) {
      throw new DomainError(
        `Stok tidak mencukupi. Sisa stok saat ini ${item.stock}, tidak dapat dikurangi ${amount}.`,
      );
    }

    if (delta === 0) {
      throw new DomainError("Stok tidak berubah, tidak ada penyesuaian yang dicatat.");
    }

    await tx.item.update({
      where: { id },
      data: { stock: nextStock },
    });

    await tx.stockMovement.create({
      data: {
        itemId: id,
        tipe,
        jumlah: delta,
        catatan: note || null,
      },
    });

    return { stock: nextStock };
  });
}
