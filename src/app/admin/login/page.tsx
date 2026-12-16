import { ArrowLeft, LockKeyhole } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Brand } from "@/components/brand";
import { getAdminSession } from "@/lib/admin-auth";
import { LoginForm } from "./login-form";

export const instant = false;

export const metadata: Metadata = {
  title: "Login Admin — LACI KESRA",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();

  if (session) {
    redirect("/admin");
  }

  return (
    <main className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-6 sm:px-6 sm:py-10">
        <Link
          href="/"
          aria-label="LACI KESRA — kembali ke daftar barang"
          className="-mx-1 inline-flex min-h-11 items-center self-start rounded-lg px-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Brand />
        </Link>

        <section className="mt-8 rounded-2xl border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(24,34,30,0.04)] sm:mt-10 sm:p-7">
          <div className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <LockKeyhole className="size-5" aria-hidden="true" />
          </div>

          <h1 className="mt-4 text-[24px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[28px]">
            Login Admin
          </h1>
          <p className="mt-1.5 text-[15px] leading-6 text-muted">
            Masuk dengan akun admin untuk mengelola LACI KESRA.
          </p>

          <LoginForm />
        </section>

        <Link
          href="/"
          className="mt-5 inline-flex min-h-11 items-center gap-2 self-start rounded-lg px-1 text-sm font-semibold text-muted transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke daftar barang
        </Link>
      </div>
    </main>
  );
}
