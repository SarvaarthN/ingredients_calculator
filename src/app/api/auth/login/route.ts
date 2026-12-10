import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { allow, clientIp, tooMany } from "@/lib/ratelimit";
import { apiError, readJson } from "@/lib/api";
import type { ErrorCode } from "@/lib/i18n";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().email("invalidEmail"),
  password: z.string().min(1, "passwordRequired"),
});

export async function POST(req: Request) {
  const body = await readJson(req);
  if (body === undefined) return apiError("invalidBody", 400);

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const code = parsed.error.issues[0]?.message;
    return apiError(code === "invalidEmail" || code === "passwordRequired" ? (code as ErrorCode) : "invalidInput", 400);
  }

  const [ipOk, emailOk] = await Promise.all([
    allow("loginIp", clientIp(req)),
    allow("loginEmail", parsed.data.email),
  ]);
  if (!ipOk || !emailOk) return tooMany("tooManyLogins");

  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) return apiError("wrongLogin", 401);

  await createSession(user.id);
  return NextResponse.json({ ok: true });
}
