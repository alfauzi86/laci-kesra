import { placeholderInventory } from "@/data/inventory";
import type { InventoryItem } from "@/lib/inventory";

/**
 * Satu-satunya pintu akses data untuk dashboard.
 * Saat beralih ke Prisma + PostgreSQL, ganti isi fungsi ini dengan query
 * `prisma.item.findMany({ where: { isActive: true } })` tanpa mengubah UI.
 */
export async function getInventoryItems(): Promise<InventoryItem[]> {
  return placeholderInventory.filter((item) => item.isActive);
}
