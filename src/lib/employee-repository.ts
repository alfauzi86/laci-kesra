import { placeholderEmployees } from "@/data/employees";
import type { Employee } from "@/lib/permintaan";

/**
 * Satu-satunya pintu akses data pegawai untuk formulir permintaan.
 * Saat beralih ke Prisma + PostgreSQL, ganti isi fungsi ini dengan query
 * `prisma.employee.findMany({ where: { isActive: true } })` tanpa mengubah UI.
 */
export async function getEmployees(): Promise<Employee[]> {
  return placeholderEmployees
    .filter((employee) => employee.isActive)
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
}
