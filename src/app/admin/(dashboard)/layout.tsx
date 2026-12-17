import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { logoutAdmin } from "@/app/admin/actions";
import { AdminNav } from "@/components/admin/admin-nav";
import { Brand } from "@/components/brand";
import { requireAdminSession } from "@/lib/admin-auth";

export const instant = false;

export const metadata: Metadata = {
  title: "Admin — LACI KESRA",
  robots: { index: false, follow: false },
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminSession();

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-5xl px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/admin"
              aria-label="LACI KESRA — ringkasan admin"
              className="-mx-1 inline-flex min-h-11 items-center rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <Brand />
            </Link>
            <form action={logoutAdmin}>
              <button
                type="submit"
                className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-[13px] font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <LogOut className="size-4" aria-hidden="true" />
                Keluar
              </button>
            </form>
          </div>

          <div className="mt-2.5">
            <AdminNav />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 sm:py-7">
        {children}
      </main>
    </div>
  );
}
