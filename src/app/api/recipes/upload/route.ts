import { NextResponse, after } from "next/server";
import { getSessionUser } from "@/lib/session";
import { createRecipe } from "@/lib/recipes";
import { allow, tooMany } from "@/lib/ratelimit";
import { apiError } from "@/lib/api";
import { translateSome } from "@/lib/translate";
import type { Recipe } from "@/lib/types";
import { ExtractError, MAX_UPLOAD_BYTES, extractRecipes } from "@/lib/recipe-extract";

export const runtime = "nodejs";
// Reading a long PDF can take Gemini a while.
export const maxDuration = 60;

/**
 * Read an uploaded PDF / Word file and save the recipes in it.
 * The file is only held in memory for this request; it is never stored.
 */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return apiError("notSignedIn", 401);
  if (!(await allow("upload", user.id))) return tooMany("tooManyUploads");

  let file: File | null = null;
  try {
    const form = await req.formData();
    const value = form.get("file");
    file = value instanceof File ? value : null;
  } catch {
    return apiError("uploadBroken", 400);
  }

  if (!file || file.size === 0) {
    return apiError("uploadMissing", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return apiError("uploadTooBig", 413);
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const inputs = await extractRecipes(bytes, file.name);

    const saved = [];
    const created: Recipe[] = [];
    for (const input of inputs) {
      const recipe = await createRecipe(user.id, input);
      created.push(recipe);
      saved.push({ id: recipe.id, name: recipe.name, ingredients: recipe.ingredients.length });
    }
    after(() => translateSome(created));
    return NextResponse.json({ recipes: saved }, { status: 201 });
  } catch (err) {
    if (err instanceof ExtractError) {
      return apiError(err.code, err.status);
    }
    console.error("[upload] failed", err);
    return apiError("uploadFailed", 500);
  }
}
