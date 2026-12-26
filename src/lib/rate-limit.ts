interface AttemptEntry {
  count: number;
  resetAt: number;
}

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const globalForRateLimit = globalThis as unknown as {
  loginAttempts: Map<string, AttemptEntry> | undefined;
};

const store =
  globalForRateLimit.loginAttempts ?? new Map<string, AttemptEntry>();
if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.loginAttempts = store;
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry) return { allowed: true, retryAfterSeconds: 0 };

  if (now >= entry.resetAt) {
    store.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(key: string): void {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || now >= entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
    store.set(key, entry);
  }
}

export function resetLoginRateLimit(key: string): void {
  store.delete(key);
}
