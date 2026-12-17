import { cacheTag } from "next/cache";
import { DomainError } from "@/lib/errors";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { InventoryItem } from "@/lib/inventory";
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

function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

export async function createInventoryItem(input: InventoryItemInput) {
  const code = normalizeCode(input.code);

  return prisma.$transaction(async (tx) => {
    const [existingCode, category] = await Promise.all([
      tx.item.findUnique({ where: { code }, select: { id: true } }),
      tx.category.findUnique({
        where: { id: input.categoryId },
        select: { id: true },
      }),
    ]);

    if (existingCode) {
      throw new DomainError(`Kode barang "${code}" sudah digunakan.`);
    }

    if (!category) {
      throw new DomainError("Kategori barang tidak ditemukan.");
    }

    return tx.item.create({
      data: {
        code,
        name: input.name,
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
  });
}

export type UpdateInventoryItemInput = Omit<
  InventoryItemInput,
  "initialStock"
>;

export async function updateInventoryItem(
  id: string,
  input: UpdateInventoryItemInput,
) {
  const code = normalizeCode(input.code);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.item.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new DomainError("Barang tidak ditemukan.");
    }

    const [duplicateCode, category] = await Promise.all([
      tx.item.findFirst({
        where: { code, id: { not: id } },
        select: { id: true },
      }),
      tx.category.findUnique({
        where: { id: input.categoryId },
        select: { id: true },
      }),
    ]);

    if (duplicateCode) {
      throw new DomainError(`Kode barang "${code}" sudah digunakan.`);
    }

    if (!category) {
      throw new DomainError("Kategori barang tidak ditemukan.");
    }

    return tx.item.update({
      where: { id },
      data: {
        code,
        name: input.name,
        categoryId: input.categoryId,
        unit: input.unit,
        minStock: input.minStock,
        description: input.description || null,
        isActive: input.isActive,
      },
      select: { id: true },
    });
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
