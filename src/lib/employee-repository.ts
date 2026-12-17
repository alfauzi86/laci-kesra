import { cacheTag } from "next/cache";
import { DomainError } from "@/lib/errors";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { Employee } from "@/lib/permintaan";
import { prisma } from "@/lib/prisma";

/** Data pegawai aktif untuk formulir permintaan (di-cache). */
export async function getEmployees(): Promise<Employee[]> {
  "use cache";
  cacheTag(CACHE_TAGS.employees);

  const employees = await prisma.employee.findMany({
    where: { isActive: true },
    select: { id: true, name: true, isActive: true },
  });

  return employees.sort((a, b) => a.name.localeCompare(b.name, "id"));
}

/** Semua pegawai (aktif dan nonaktif) untuk halaman admin. */
export async function getAdminEmployees(): Promise<Employee[]> {
  const employees = await prisma.employee.findMany({
    select: { id: true, name: true, isActive: true },
  });

  return employees.sort((a, b) => a.name.localeCompare(b.name, "id"));
}

async function assertUniqueEmployeeName(name: string, excludeId?: string) {
  const employees = await prisma.employee.findMany({
    select: { id: true, name: true },
  });
  const normalized = name.toLocaleLowerCase("id");
  const duplicate = employees.find(
    (employee) =>
      employee.id !== excludeId &&
      employee.name.trim().toLocaleLowerCase("id") === normalized,
  );

  if (duplicate) {
    throw new DomainError(`Pegawai dengan nama "${name}" sudah ada.`);
  }
}

export async function createEmployee(name: string): Promise<Employee> {
  const trimmed = name.trim();

  if (!trimmed) {
    throw new DomainError("Nama pegawai wajib diisi.");
  }

  if (trimmed.length > 100) {
    throw new DomainError("Nama pegawai maksimal 100 karakter.");
  }

  await assertUniqueEmployeeName(trimmed);

  const employee = await prisma.employee.create({
    data: { name: trimmed },
    select: { id: true, name: true, isActive: true },
  });

  return employee;
}

export async function updateEmployee(
  id: string,
  name: string,
): Promise<Employee> {
  const trimmed = name.trim();

  if (!trimmed) {
    throw new DomainError("Nama pegawai wajib diisi.");
  }

  if (trimmed.length > 100) {
    throw new DomainError("Nama pegawai maksimal 100 karakter.");
  }

  const existing = await prisma.employee.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new DomainError("Pegawai tidak ditemukan.");
  }

  await assertUniqueEmployeeName(trimmed, id);

  return prisma.employee.update({
    where: { id },
    data: { name: trimmed },
    select: { id: true, name: true, isActive: true },
  });
}

export async function setEmployeeActive(
  id: string,
  isActive: boolean,
): Promise<Employee> {
  const existing = await prisma.employee.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new DomainError("Pegawai tidak ditemukan.");
  }

  return prisma.employee.update({
    where: { id },
    data: { isActive },
    select: { id: true, name: true, isActive: true },
  });
}
