"use client";

import { Eye, EyeOff, LoaderCircle, LogIn } from "lucide-react";
import { useActionState, useState } from "react";
import { cn } from "@/lib/utils";
import { loginAdmin, type LoginState } from "./actions";

const initialState: LoginState = {};

const inputClassName =
  "h-12 w-full rounded-xl border border-line bg-surface text-base text-ink outline-none transition-colors placeholder:font-normal placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:cursor-wait disabled:bg-canvas disabled:text-muted";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(
    loginAdmin,
    initialState,
  );
  const [showPassword, setShowPassword] = useState(false);
  const hasError = Boolean(state.error);
  const inputErrorClassName =
    "border-danger/60 focus:border-danger focus:ring-danger/10";

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div className="space-y-1.5">
        <label
          htmlFor="admin-username"
          className="block text-sm font-semibold text-ink"
        >
          Username
        </label>
        <input
          id="admin-username"
          name="username"
          type="text"
          defaultValue={state.username}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={254}
          disabled={isPending}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? "admin-login-error" : undefined}
          className={cn(
            inputClassName,
            "px-3.5",
            hasError && inputErrorClassName,
          )}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="admin-password"
          className="block text-sm font-semibold text-ink"
        >
          Password
        </label>
        <div className="relative">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            maxLength={256}
            disabled={isPending}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? "admin-login-error" : undefined}
            className={cn(
              inputClassName,
              "pl-3.5 pr-12",
              hasError && inputErrorClassName,
            )}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            disabled={isPending}
            aria-label={
              showPassword ? "Sembunyikan password" : "Tampilkan password"
            }
            aria-pressed={showPassword}
            aria-controls="admin-password"
            title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
            className="absolute inset-y-0.5 right-0.5 inline-flex w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-60"
          >
            {showPassword ? (
              <EyeOff className="size-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="size-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {state.error ? (
        <p
          id="admin-login-error"
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/5 px-3.5 py-3 text-sm font-medium leading-5 text-danger"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-base font-semibold text-white transition-colors hover:bg-primary-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait disabled:opacity-75"
      >
        {isPending ? (
          <LoaderCircle
            className="size-[18px] animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : (
          <LogIn className="size-[18px]" aria-hidden="true" />
        )}
        {isPending ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}
