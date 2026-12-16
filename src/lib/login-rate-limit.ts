const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;
const MAX_TRACKED_CLIENTS = 2000;

type LoginAttempt = {
  failures: number;
  resetAt: number;
};

type RateLimitGlobal = typeof globalThis & {
  __laciAdminLoginAttempts?: Map<string, LoginAttempt>;
};

const globalStore = globalThis as RateLimitGlobal;
const attempts =
  globalStore.__laciAdminLoginAttempts ??
  (globalStore.__laciAdminLoginAttempts = new Map<string, LoginAttempt>());

function pruneExpired(now: number): void {
  for (const [key, attempt] of attempts) {
    if (attempt.resetAt <= now) {
      attempts.delete(key);
    }
  }

  if (attempts.size > MAX_TRACKED_CLIENTS) {
    const oldestKey = attempts.keys().next().value;
    if (oldestKey !== undefined) {
      attempts.delete(oldestKey);
    }
  }
}

export function checkLoginRateLimit(
  clientKey: string,
  now = Date.now(),
): { allowed: boolean } {
  const attempt = attempts.get(clientKey);

  if (!attempt) {
    return { allowed: true };
  }

  if (attempt.resetAt <= now) {
    attempts.delete(clientKey);
    return { allowed: true };
  }

  return { allowed: attempt.failures < MAX_FAILURES };
}

export function recordLoginFailure(
  clientKey: string,
  now = Date.now(),
): void {
  pruneExpired(now);

  const attempt = attempts.get(clientKey);

  if (!attempt || attempt.resetAt <= now) {
    attempts.set(clientKey, {
      failures: 1,
      resetAt: now + WINDOW_MS,
    });
    return;
  }

  attempt.failures += 1;
}

export function clearLoginFailures(clientKey: string): void {
  attempts.delete(clientKey);
}
