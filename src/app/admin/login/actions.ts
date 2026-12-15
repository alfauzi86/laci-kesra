"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_PASSWORD_MAX_LENGTH,
  ADMIN_USERNAME_MAX_LENGTH,
  createAdminSession,
  normalizeAdminUsername,
  verifyAdminCredentials,
} from "@/lib/admin-auth";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from "@/lib/login-rate-limit";

export type LoginState = {
  error?: string;
  username?: string;
};

const INVALID_CREDENTIALS_MESSAGE = "Username atau password salah.";
const RATE_LIMIT_MESSAGE =
  "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.";
const SERVER_ERROR_MESSAGE =
  "Login gagal diproses. Coba lagi beberapa saat lagi.";

async function getClientAttemptKey(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const clientIp =
    forwardedFor?.split(",")[0]?.trim() ||
    requestHeaders.get("x-real-ip")?.trim() ||
    "unknown";

  return clientIp.slice(0, 128);
}

export async function loginAdmin(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const rawUsername = formData.get("username");
  const rawPassword = formData.get("password");
  const username =
    typeof rawUsername === "string"
      ? normalizeAdminUsername(rawUsername)
      : "";
  const password = typeof rawPassword === "string" ? rawPassword : "";

  if (!username || !password) {
    return {
      error: "Username dan password wajib diisi.",
      username,
    };
  }

  if (
    username.length > ADMIN_USERNAME_MAX_LENGTH ||
    password.length > ADMIN_PASSWORD_MAX_LENGTH
  ) {
    return {
      error: INVALID_CREDENTIALS_MESSAGE,
      username: username.slice(0, ADMIN_USERNAME_MAX_LENGTH),
    };
  }

  const attemptKey = await getClientAttemptKey();

  if (!checkLoginRateLimit(attemptKey).allowed) {
    return { error: RATE_LIMIT_MESSAGE, username };
  }

  let isAuthenticated = false;

  try {
    isAuthenticated = await verifyAdminCredentials(username, password);
  } catch (error) {
    console.error("[admin-login] Gagal memverifikasi kredensial.", error);
    return { error: SERVER_ERROR_MESSAGE, username };
  }

  if (!isAuthenticated) {
    recordLoginFailure(attemptKey);
    return { error: INVALID_CREDENTIALS_MESSAGE, username };
  }

  try {
    await createAdminSession();
  } catch (error) {
    console.error("[admin-login] Gagal membuat sesi admin.", error);
    return { error: SERVER_ERROR_MESSAGE, username };
  }

  clearLoginFailures(attemptKey);
  redirect("/admin");
}
