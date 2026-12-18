"use server";

import { updateTag } from "next/cache";
import { requireAdminSession } from "@/lib/admin-auth";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  createCategory,
  deleteCategory,
  updateCategory,
} from "@/lib/category-repository";
import { DomainError } from "@/lib/errors";

export type CategoryActionState = {
  ok: boolean;
  error?: string;
};

function toActionError(error: unknown, fallback: string): CategoryActionState {
  if (error instanceof DomainError) {
    return { ok: false, error: error.message };
  }

  console.error("[admin-kategori] Aksi gagal.", error);

  return { ok: false, error: fallback };
}

function refreshCategoryTags() {
  updateTag(CACHE_TAGS.categories);
  updateTag(CACHE_TAGS.inventory);
}

export async function tambahKategoriAction(
  name: string,
  slug: string,
  codePrefix: string,
  sortOrder: number,
): Promise<CategoryActionState> {
  await requireAdminSession();

  try {
    await createCategory(name, slug, codePrefix, sortOrder);
    refreshCategoryTags();
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Kategori gagal ditambahkan. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function ubahKategoriAction(
  id: string,
  name: string,
  slug: string,
  codePrefix: string,
  sortOrder: number,
): Promise<CategoryActionState> {
  await requireAdminSession();

  try {
    await updateCategory(id, name, slug, codePrefix, sortOrder);
    refreshCategoryTags();
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Kategori gagal diubah. Coba lagi beberapa saat lagi.",
    );
  }
}

export async function hapusKategoriAction(
  id: string,
): Promise<CategoryActionState> {
  await requireAdminSession();

  try {
    await deleteCategory(id);
    refreshCategoryTags();
    return { ok: true };
  } catch (error) {
    return toActionError(
      error,
      "Kategori gagal dihapus. Coba lagi beberapa saat lagi.",
    );
  }
}
