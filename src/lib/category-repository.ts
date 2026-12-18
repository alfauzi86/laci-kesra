import { cacheTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { DomainError } from "@/lib/errors";
import {
  isValidCodePrefix,
  normalizeCodePrefix,
} from "@/lib/item-code";
import { prisma } from "@/lib/prisma";

export type CategoryRecord = {
  id: string;
  slug: string;
  name: string;
  codePrefix: string;
  sortOrder: number;
};

export type AdminCategoryRecord = CategoryRecord & {
  itemCount: number;
};

export async function getCategories(): Promise<CategoryRecord[]> {
  "use cache";
  cacheTag(CACHE_TAGS.categories);

  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      codePrefix: true,
      sortOrder: true,
    },
  });

  return categories;
}

export async function getAdminCategories(): Promise<AdminCategoryRecord[]> {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      slug: true,
      name: true,
      codePrefix: true,
      sortOrder: true,
      _count: { select: { items: true } },
    },
  });

  return categories.map((category) => ({
    id: category.id,
    slug: category.slug,
    name: category.name,
    codePrefix: category.codePrefix,
    sortOrder: category.sortOrder,
    itemCount: category._count.items,
  }));
}

function validateCategoryInput(
  name: string,
  slug: string,
  codePrefix: string,
  sortOrder: number,
) {
  const trimmedName = name.trim();
  const trimmedSlug = slug.trim().toLowerCase();
  const normalizedPrefix = normalizeCodePrefix(codePrefix);

  if (!trimmedName) {
    throw new DomainError("Nama kategori wajib diisi.");
  }

  if (trimmedName.length > 60) {
    throw new DomainError("Nama kategori maksimal 60 karakter.");
  }

  if (!trimmedSlug) {
    throw new DomainError("Slug kategori wajib diisi.");
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(trimmedSlug)) {
    throw new DomainError(
      "Slug hanya boleh huruf kecil, angka, dan tanda hubung.",
    );
  }

  if (trimmedSlug.length > 60) {
    throw new DomainError("Slug maksimal 60 karakter.");
  }

  if (!isValidCodePrefix(normalizedPrefix)) {
    throw new DomainError(
      "Prefix kode barang harus 2–5 karakter huruf kapital atau angka.",
    );
  }

  if (!Number.isInteger(sortOrder) || sortOrder < 0) {
    throw new DomainError("Urutan harus bilangan bulat minimal 0.");
  }

  return { name: trimmedName, slug: trimmedSlug, codePrefix: normalizedPrefix };
}

async function assertUniqueCategorySlug(slug: string, excludeId?: string) {
  const duplicate = await prisma.category.findFirst({
    where: { slug, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { id: true },
  });

  if (duplicate) {
    throw new DomainError(`Slug "${slug}" sudah digunakan kategori lain.`);
  }
}

async function assertUniqueCodePrefix(codePrefix: string, excludeId?: string) {
  const duplicate = await prisma.category.findFirst({
    where: { codePrefix, ...(excludeId ? { id: { not: excludeId } } : {}) },
    select: { id: true },
  });

  if (duplicate) {
    throw new DomainError(
      `Prefix kode barang "${codePrefix}" sudah digunakan kategori lain.`,
    );
  }
}

export async function createCategory(
  name: string,
  slug: string,
  codePrefix: string,
  sortOrder: number,
): Promise<CategoryRecord> {
  const input = validateCategoryInput(name, slug, codePrefix, sortOrder);
  await assertUniqueCategorySlug(input.slug);
  await assertUniqueCodePrefix(input.codePrefix);

  return prisma.category.create({
    data: input,
    select: {
      id: true,
      slug: true,
      name: true,
      codePrefix: true,
      sortOrder: true,
    },
  });
}

export async function updateCategory(
  id: string,
  name: string,
  slug: string,
  codePrefix: string,
  sortOrder: number,
): Promise<CategoryRecord> {
  const input = validateCategoryInput(name, slug, codePrefix, sortOrder);
  const existing = await prisma.category.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    throw new DomainError("Kategori tidak ditemukan.");
  }

  await assertUniqueCategorySlug(input.slug, id);
  await assertUniqueCodePrefix(input.codePrefix, id);

  return prisma.category.update({
    where: { id },
    data: input,
    select: {
      id: true,
      slug: true,
      name: true,
      codePrefix: true,
      sortOrder: true,
    },
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const category = await prisma.category.findUnique({
    where: { id },
    select: { id: true, name: true, _count: { select: { items: true } } },
  });

  if (!category) {
    throw new DomainError("Kategori tidak ditemukan.");
  }

  if (category._count.items > 0) {
    throw new DomainError(
      `Kategori "${category.name}" masih dipakai ${category._count.items} barang. Pindahkan barang ke kategori lain terlebih dahulu.`,
    );
  }

  await prisma.category.delete({ where: { id } });
}
