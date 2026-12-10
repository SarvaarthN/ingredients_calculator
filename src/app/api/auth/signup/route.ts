import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser } from "@/lib/auth";
import { createSession } from "@/lib/session";
import { allow, clientIp, tooMany } from "@/lib/ratelimit";
import { apiError, readJson } from "@/lib/api";
import type { ErrorCode } from "@/lib/i18n";

export const runtime = "nodejs";

const schema = z.object({
  name: z.string().trim().max(80).optional().default(""),
  email: z.string().trim().email("invalidEmail"),
  password: z.string().min(8, "passwordShort").max(200),
});

export async function POST(req: Request) {
  const body = await readJson(req);
  if (body === undefined) return apiError("invalidBody", 400);

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const code = parsed.error.issues[0]?.message;
    return apiError(code === "invalidEmail" || code === "passwordShort" ? (code as ErrorCode) : "invalidInput", 400);
  }

  if (!(await allow("signupIp", clientIp(req)))) return tooMany("tooManySignups");

  const { name, email, password } = parsed.data;
  const result = await createUser(email, password, name);
  if (!result.ok) return apiError("emailTaken", 409);

  await createSession(result.user.id);
  return NextResponse.json({ ok: true });
}
