import { apiError } from "./api";
import { db, keys } from "./db";
import type { ErrorCode } from "./i18n";

/**
 * Fixed-window rate limits, counted in Redis so they hold across every server
 * instance. Each rule allows `limit` hits per `windowSeconds`.
 */
export const LIMITS = {
  /** Per IP: stops password guessing from one machine. */
  loginIp: { limit: 20, windowSeconds: 15 * 60 },
  /** Per email: stops password guessing against one account from many machines. */
  loginEmail: { limit: 10, windowSeconds: 15 * 60 },
  signupIp: { limit: 10, windowSeconds: 60 * 60 },
  /** Per user: keeps the shared free Gemini allowance for everyone. */
  upload: { limit: 15, windowSeconds: 60 * 60 },
  /** Per user: asking for recipes to be translated (each needs a Gemini call unless cached). */
  translate: { limit: 120, windowSeconds: 60 * 60 },
  /** Per user: creating, editing, deleting and importing recipes. */
  write: { limit: 300, windowSeconds: 60 * 60 },
} as const;

export type LimitName = keyof typeof LIMITS;

/** True when the caller is still within the limit. Fails open if Redis is unreachable. */
export async function allow(name: LimitName, id: string): Promise<boolean> {
  const { limit, windowSeconds } = LIMITS[name];
  try {
    const count = await db().hit(keys.rateLimit(name, id.toLowerCase().slice(0, 200)), windowSeconds);
    return count <= limit;
  } catch (err) {
    console.error(`[ratelimit] ${name} check failed`, err);
    return true;
  }
}

/** The caller's IP as Vercel reports it; "unknown" locally. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || req.headers.get("x-real-ip") || "unknown";
}

export function tooMany(code: ErrorCode = "tooMany") {
  return apiError(code, 429);
}
