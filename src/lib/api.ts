import { NextResponse } from "next/server";
import type { ErrorCode } from "./i18n";
import { getI18n } from "./i18n/server";

/** A JSON error in the reader's language: `{ error: "…" }`. */
export async function apiError(code: ErrorCode, status: number) {
  const { t } = await getI18n();
  return NextResponse.json({ error: t.errors[code], code }, { status });
}

/** Parse a JSON body, or `undefined` if it is not valid JSON. */
export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}
