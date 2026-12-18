import { placeholderInventory } from "../src/data/inventory";
import { placeholderEmployees } from "../src/data/employees";
import { normalizeItemName } from "../src/lib/item-name";

const SEED_CATEGORIES = [
  { slug: "atk", name: "ATK", codePrefix: "ATK" },
  { slug: "kertas-arsip", name: "Kertas & Arsip", codePrefix: "ARS" },
  { slug: "tinta-printer", name: "Tinta & Printer", codePrefix: "TNT" },
  { slug: "konsumsi-rapat", name: "Konsumsi Rapat", codePrefix: "KNS" },
  { slug: "kebersihan", name: "Kebersihan", codePrefix: "KBR" },
  { slug: "peralatan-kantor", name: "Peralatan Kantor", codePrefix: "PRK" },
] as const;

/**
 * Mengisi database dengan data contoh awal (kategori, barang, pegawai).
 * PERINGATAN: menghapus seluruh data yang ada sebelum mengisi ulang.
 * Jalankan dengan `npm run db:seed`.
 */
async function main() {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  try {
    await prisma.$transaction([
      prisma.stockMovement.deleteMany(),
      prisma.permintaanItem.deleteMany(),
      prisma.permintaan.deleteMany(),
      prisma.requestCounter.deleteMany(),
      prisma.item.deleteMany(),
      prisma.employee.deleteMany(),
      prisma.category.deleteMany(),
    ]);

    const categoryBySlug = new Map<string, string>();

    for (const [index, category] of SEED_CATEGORIES.entries()) {
      const created = await prisma.category.create({
        data: {
          slug: category.slug,
          name: category.name,
          codePrefix: category.codePrefix,
          sortOrder: index + 1,
        },
      });
      categoryBySlug.set(category.slug, created.id);
    }

    for (const item of placeholderInventory) {
      const categoryId = categoryBySlug.get(item.category);

      if (!categoryId) {
        throw new Error(`Kategori tidak ditemukan untuk barang ${item.code}`);
      }

      await prisma.item.create({
        data: {
          id: item.id,
          code: item.code,
          name: item.name,
          nameKey: normalizeItemName(item.name),
          categoryId,
          unit: item.unit,
          stock: item.stock,
          minStock: item.minStock,
          description: item.description,
          isActive: item.isActive,
          updatedAt: new Date(item.updatedAt),
        },
      });
    }

    for (const employee of placeholderEmployees) {
      await prisma.employee.create({
        data: {
          id: employee.id,
          name: employee.name,
          isActive: employee.isActive,
        },
      });
    }

    console.log(
      `Seed selesai: ${SEED_CATEGORIES.length} kategori, ${placeholderInventory.length} barang, ${placeholderEmployees.length} pegawai.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Seed gagal:", error);
  process.exitCode = 1;
});
