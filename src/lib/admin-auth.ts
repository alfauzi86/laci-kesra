import { createHmac, timingSafeEqual } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSecretHash, verifySecret } from "./scrypt-hash.mjs";

export const ADMIN_SESSION_COOKIE = "laci_admin_session";
export const ADMIN_USERNAME_MAX_LENGTH = 254;
export const ADMIN_PASSWORD_MAX_LENGTH = 256;

const SESSION_VERSION = "v1";
const SESSION_DURATION_SECONDS = 8 * 60 * 60;
const SESSION_SECRET_MIN_BYTES = 32;
const BASE64URL_PATTERN = /^[A-Za-z0-9_-]+$/;

type AdminAuthConfig = {
  usernameHash: string;
  passwordHash: string;
  sessionSecret: Buffer;
};

export type AdminSession = {
  issuedAt: number;
  expiresAt: number;
};

export class AdminAuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminAuthConfigError";
  }
}

export function normalizeAdminUsername(username: string): string {
  return username.trim().toLowerCase();
}

function getSessionSecret(): Buffer {
  const rawSecret = process.env.ADMIN_SESSION_SECRET?.trim();

  if (!rawSecret || !BASE64URL_PATTERN.test(rawSecret)) {
    throw new AdminAuthConfigError("ADMIN_SESSION_SECRET belum diatur.");
  }

  const secret = Buffer.from(rawSecret, "base64url");

  if (secret.length < SESSION_SECRET_MIN_BYTES) {
    throw new AdminAuthConfigError(
      "ADMIN_SESSION_SECRET minimal harus 32 byte.",
    );
  }

  return secret;
}

function getAdminAuthConfig(): AdminAuthConfig {
  const usernameHash = process.env.ADMIN_USERNAME_HASH?.trim();
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();

  if (!usernameHash || !isSecretHash(usernameHash)) {
    throw new AdminAuthConfigError("ADMIN_USERNAME_HASH tidak valid.");
  }

  if (!passwordHash || !isSecretHash(passwordHash)) {
    throw new AdminAuthConfigError("ADMIN_PASSWORD_HASH tidak valid.");
  }

  return {
    usernameHash,
    passwordHash,
    sessionSecret: getSessionSecret(),
  };
}

export async function verifyAdminCredentials(
  username: string,
  password: string,
): Promise<boolean> {
  if (
    !username ||
    !password ||
    username.length > ADMIN_USERNAME_MAX_LENGTH ||
    password.length > ADMIN_PASSWORD_MAX_LENGTH
  ) {
    return false;
  }

  const config = getAdminAuthConfig();

  const [usernameMatches, passwordMatches] = await Promise.all([
    verifySecret(username, config.usernameHash),
    verifySecret(password, config.passwordHash),
  ]);

  return usernameMatches && passwordMatches;
}

function signSessionPayload(payload: string, secret: Buffer): string {
  return createHmac("sha256", secret)
    .update(`${SESSION_VERSION}.${payload}`)
    .digest("base64url");
}

function issueSessionToken(secret: Buffer): {
  token: string;
  expiresAt: Date;
} {
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + SESSION_DURATION_SECONDS;
  const payload = Buffer.from(
    JSON.stringify({ sub: "admin", iat: now, exp: expiresAt }),
  ).toString("base64url");
  const signature = signSessionPayload(payload, secret);

  return {
    token: `${SESSION_VERSION}.${payload}.${signature}`,
    expiresAt: new Date(expiresAt * 1000),
  };
}

function verifySessionToken(
  token: string,
  secret: Buffer,
): AdminSession | null {
  const parts = token.split(".");

  if (parts.length !== 3 || parts[0] !== SESSION_VERSION) {
    return null;
  }

  const [, payload, signature] = parts;

  if (!BASE64URL_PATTERN.test(payload) || !BASE64URL_PATTERN.test(signature)) {
    return null;
  }

  const expectedSignature = Buffer.from(
    signSessionPayload(payload, secret),
    "base64url",
  );
  const actualSignature = Buffer.from(signature, "base64url");

  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );

    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }

    const { sub, iat, exp } = parsed as Record<string, unknown>;
    const now = Math.floor(Date.now() / 1000);

    if (
      sub !== "admin" ||
      typeof iat !== "number" ||
      typeof exp !== "number" ||
      !Number.isFinite(iat) ||
      !Number.isFinite(exp) ||
      exp <= now ||
      iat > now + 60
    ) {
      return null;
    }

    return { issuedAt: iat, expiresAt: exp };
  } catch {
    return null;
  }
}

function getCookieOptions(expiresAt: Date) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: expiresAt,
  };
}

export async function createAdminSession(): Promise<void> {
  const { sessionSecret } = getAdminAuthConfig();
  const { token, expiresAt } = issueSessionToken(sessionSecret);
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE, token, getCookieOptions(expiresAt));
}

export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ADMIN_SESSION_COOKIE, "", getCookieOptions(new Date(0)));
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  try {
    return verifySessionToken(token, getSessionSecret());
  } catch (error) {
    if (error instanceof AdminAuthConfigError) {
      console.error(`[admin-auth] ${error.message}`);
      return null;
    }

    throw error;
  }
}

export async function requireAdminSession(): Promise<AdminSession> {
  // Sesi diverifikasi dengan jam saat ini; pastikan berjalan pada request time.
  await io();

  const session = await getAdminSession();

  if (!session) {
    redirect("/admin/login");
  }

  return session;
}
