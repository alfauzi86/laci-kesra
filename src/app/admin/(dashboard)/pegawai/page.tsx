import type { Metadata } from "next";
import { EmployeeManager } from "@/components/admin/employee-manager";
import { requireAdminSession } from "@/lib/admin-auth";
import { getAdminEmployees } from "@/lib/employee-repository";

export const instant = false;

export const metadata: Metadata = {
  title: "Kelola Pegawai — LACI KESRA",
  robots: { index: false, follow: false },
};

export default async function AdminPegawaiPage() {
  await requireAdminSession();

  const employees = await getAdminEmployees();

  return <EmployeeManager employees={employees} />;
}
