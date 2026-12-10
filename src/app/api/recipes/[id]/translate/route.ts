import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";
import { getViewableRecipe } from "@/lib/recipes";
import { allow, tooMany } from "@/lib/ratelimit";
import { apiError } from "@/lib/api";
import { translateRecipe } from "@/lib/translate";

export const runtime = "nodejs";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

/**
 * Translate a recipe the reader can see into both languages, if that has not
 * been done since it was last edited. The recipe page calls this when it has
 * no translation to show yet, then reloads to show it.
 */
export async function POST(_req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  if (!(await allow("translate", user.id))) return tooMany();

  const { id } = await params;
  const recipe = await getViewableRecipe(user, id);
  if (!recipe) return apiError("notFound", 404);

  return NextResponse.json({ status: await translateRecipe(recipe) });
}
