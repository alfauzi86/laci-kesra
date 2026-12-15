import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/admin-auth";
import { logoutAdmin } from "./actions";

export const instant = false;

export const metadata: Metadata = {
  title: "Halaman Admin — LACI KESRA",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  await requireAdminSession();

  return (
    <main className="min-h-screen bg-canvas">
      <div className="mx-auto flex w-full max-w-3xl items-start justify-between gap-4 px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.035em] text-ink sm:text-[32px]">
          Halaman Admin
        </h1>

        <form action={logoutAdmin}>
          <button
            type="submit"
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-primary/30 hover:bg-primary-soft hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Keluar
          </button>
        </form>
      </div>
    </main>
  );
}
