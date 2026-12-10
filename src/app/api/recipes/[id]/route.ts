import { NextResponse, after } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/session";
import {
  deleteRecipe,
  getViewableRecipe,
  recipeErrorCode,
  recipeInputSchema,
  setVisibility,
  updateRecipe,
} from "@/lib/recipes";
import { allow, tooMany } from "@/lib/ratelimit";
import { apiError, readJson } from "@/lib/api";
import { translateRecipe } from "@/lib/translate";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

/** Members only: your own recipe, or any public one. */
export async function GET(_req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  const { id } = await params;
  const recipe = await getViewableRecipe(user, id);
  if (!recipe) return apiError("notFound", 404);

  return NextResponse.json({ recipe });
}

/** The owner, or an admin for a public recipe. */
export async function PUT(req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  if (!(await allow("write", user.id))) return tooMany();

  const body = await readJson(req);
  if (body === undefined) return apiError("invalidBody", 400);

  const parsed = recipeInputSchema.safeParse(body);
  if (!parsed.success) return apiError(recipeErrorCode(parsed.error.issues[0]?.message), 400);

  const { id } = await params;
  const recipe = await updateRecipe(user, id, parsed.data);
  if (!recipe) return apiError("notFound", 404);
  // The words changed, so the old translation no longer matches: make a new one in the background.
  after(() => translateRecipe(recipe));

  return NextResponse.json({ recipe });
}

const patchSchema = z.object({ visibility: z.enum(["private", "public"]) });

/** Switch a recipe between private and public. Owner only. */
export async function PATCH(req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  if (!(await allow("write", user.id))) return tooMany();

  const body = await readJson(req);
  if (body === undefined) return apiError("invalidBody", 400);

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return apiError("badVisibility", 400);

  const { id } = await params;
  const recipe = await setVisibility(user, id, parsed.data.visibility);
  if (!recipe) return apiError("notFound", 404);

  return NextResponse.json({ visibility: recipe.visibility });
}

/** The owner, or an admin for a public recipe. */
export async function DELETE(_req: Request, { params }: Ctx) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  if (!(await allow("write", user.id))) return tooMany();

  const { id } = await params;
  const removed = await deleteRecipe(user, id);
  if (!removed) return apiError("notFound", 404);

  return NextResponse.json({ ok: true });
}
