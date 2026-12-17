import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/category-manager";
import { requireAdminSession } from "@/lib/admin-auth";
import { getAdminCategories } from "@/lib/category-repository";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelola Kategori — LACI KESRA",
  robots: { index: false, follow: false },
};

export default async function AdminKategoriPage() {
  await requireAdminSession();

  const categories = await getAdminCategories();

  return <CategoryManager categories={categories} />;
}
