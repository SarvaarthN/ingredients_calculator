import { NextResponse, after } from "next/server";
import { getSessionUser } from "@/lib/session";
import { createRecipe, listRecipes, recipeErrorCode, recipeInputSchema } from "@/lib/recipes";
import { allow, tooMany } from "@/lib/ratelimit";
import { apiError, readJson } from "@/lib/api";
import { translateRecipe } from "@/lib/translate";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);

  const recipes = await listRecipes(user.id);
  return NextResponse.json({ recipes });
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  if (!(await allow("write", user.id))) return tooMany();

  const body = await readJson(req);
  if (body === undefined) return apiError("invalidBody", 400);

  const parsed = recipeInputSchema.safeParse(body);
  if (!parsed.success) return apiError(recipeErrorCode(parsed.error.issues[0]?.message), 400);

  const recipe = await createRecipe(user.id, parsed.data);
  // Translate after answering, so saving stays fast and the other language is ready soon after.
  after(() => translateRecipe(recipe));
  return NextResponse.json({ recipe }, { status: 201 });
}
