import { normalizeItemName } from "../src/lib/item-name";

/**
 * Mendata barang dengan nama yang sama (setelah normalisasi) dalam satu
 * kategori. Jalankan sebelum migrasi unik nama barang:
 * `npm run db:check-duplicates`.
 */
async function main() {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();

  try {
    const items = await prisma.item.findMany({
      orderBy: [{ categoryId: "asc" }, { code: "asc" }],
      select: {
        id: true,
        code: true,
        name: true,
        stock: true,
        isActive: true,
        categoryId: true,
        category: { select: { name: true } },
      },
    });

    const groups = new Map<
      string,
      {
        categoryId: string;
        categoryName: string;
        nameKey: string;
        items: typeof items;
      }
    >();

    for (const item of items) {
      const nameKey = normalizeItemName(item.name);
      const groupKey = `${item.categoryId}\u0000${nameKey}`;
      const existing = groups.get(groupKey);

      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(groupKey, {
          categoryId: item.categoryId,
          categoryName: item.category.name,
          nameKey,
          items: [item],
        });
      }
    }

    const duplicates = [...groups.values()].filter(
      (group) => group.items.length > 1,
    );

    if (duplicates.length === 0) {
      console.log(
        `Aman: ${items.length} barang diperiksa, tidak ada nama ganda dalam satu kategori.`,
      );
      return;
    }

    console.log(`Ditemukan ${duplicates.length} kelompok nama ganda:`);
    console.log("");

    for (const group of duplicates) {
      console.log(
        `Kategori: ${group.categoryName} | kunci: "${group.nameKey}"`,
      );

      for (const item of group.items) {
        console.log(
          `  - ${item.code} | ${item.name} | stok ${item.stock} | ${item.isActive ? "aktif" : "nonaktif"} | id ${item.id}`,
        );
      }

      console.log("");
    }

    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Pemeriksaan duplikat gagal:", error);
  process.exitCode = 1;
});
