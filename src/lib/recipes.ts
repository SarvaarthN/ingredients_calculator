import { randomUUID } from "node:crypto";
import { cache } from "react";
import { z } from "zod";
import { db, keys, type WriteOp } from "./db";
import { COURSES, CUISINES } from "./labels";
import { isPublic, type Recipe, type User, type Visibility } from "./types";
import { normalizeUnit } from "./units";
import { translationKeys } from "./translate";

export const ingredientSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "ingredientName").max(120),
  quantity: z
    .union([z.number(), z.null()])
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), "quantityInvalid"),
  unit: z.string().max(20).default(""),
  note: z.string().trim().max(200).optional().default(""),
  isBase: z.boolean().optional().default(false),
});

export const recipeInputSchema = z.object({
  name: z.string().trim().min(1, "nameRequired").max(140),
  description: z.string().trim().max(500).optional().default(""),
  servings: z
    .number()
    .refine((v) => Number.isFinite(v) && v > 0, "servingsInvalid"),
  servingLabel: z.string().trim().min(1).max(30).default("people"),
  ingredients: z
    .array(ingredientSchema)
    .min(1, "ingredientsMin")
    .max(200, "ingredientsMax"),
  steps: z.array(z.string().trim().max(2000)).max(100, "stepsMax").default([]),
  /** Left out on update: keep what the recipe already has. New recipes default to private. */
  visibility: z.enum(["private", "public"]).optional(),
  /** Left out on update: keep the recipe's current labels. */
  cuisine: z.enum(CUISINES).optional(),
  course: z.enum(COURSES).optional(),
});

/**
 * Validation messages above are codes, so the API can answer in the reader's
 * language. Anything else zod reports (a too-long field) maps to "invalidRecipe".
 */
export const RECIPE_ERROR_CODES = [
  "nameRequired",
  "ingredientName",
  "quantityInvalid",
  "servingsInvalid",
  "ingredientsMin",
  "ingredientsMax",
  "stepsMax",
] as const;

export type RecipeErrorCode = (typeof RECIPE_ERROR_CODES)[number] | "invalidRecipe";

export function recipeErrorCode(message: string | undefined): RecipeErrorCode {
  return (RECIPE_ERROR_CODES as readonly string[]).includes(message ?? "")
    ? (message as RecipeErrorCode)
    : "invalidRecipe";
}

/** Who is asking. Admins may edit and delete every public recipe. */
export interface Actor {
  id: string;
  isAdmin?: boolean;
}

/** Members only: you must be signed in to see any recipe, and then see your own and every public one. */
export function canView(actor: Actor | null | undefined, recipe: Recipe): boolean {
  return Boolean(actor) && (recipe.userId === actor!.id || isPublic(recipe));
}

/** The owner always; an admin for any public recipe. */
export function canEdit(actor: Actor | null | undefined, recipe: Recipe): boolean {
  if (!actor) return false;
  return recipe.userId === actor.id || (Boolean(actor.isAdmin) && isPublic(recipe));
}

export type RecipeInput = z.input<typeof recipeInputSchema>;

type ParsedInput = z.output<typeof recipeInputSchema>;

/**
 * Normalise units, give every ingredient a stable id, and make sure exactly one
 * ingredient is flagged as the base.
 */
function buildIngredients(input: ParsedInput): Recipe["ingredients"] {
  const ingredients = input.ingredients.map((ing) => ({
    id: ing.id || randomUUID(),
    name: ing.name,
    quantity: ing.quantity,
    unit: normalizeUnit(ing.unit),
    note: ing.note || undefined,
    isBase: false,
  }));

  const requested = input.ingredients.findIndex((i) => i.isBase);
  const fallback = ingredients.findIndex((i) => i.quantity !== null && i.quantity > 0);
  const baseIndex = requested >= 0 ? requested : fallback;
  if (baseIndex >= 0) ingredients[baseIndex].isBase = true;

  return ingredients;
}

export async function listRecipes(userId: string): Promise<Recipe[]> {
  const ids = await db().zrangeDesc(keys.userRecipes(userId));
  if (ids.length === 0) return [];
  const rows = await db().mget<Recipe>(ids.map(keys.recipe));
  return rows.filter((r): r is Recipe => r !== null);
}

/** Cached per request, so a page and its metadata share one database read. */
export const getRecipe = cache(async (id: string): Promise<Recipe | null> => {
  if (!id || id.length > 64) return null;
  return db().get<Recipe>(keys.recipe(id));
});

/** Fetch a recipe only if it belongs to `userId`. */
export async function getOwnedRecipe(userId: string, id: string): Promise<Recipe | null> {
  const recipe = await getRecipe(id);
  return recipe && recipe.userId === userId ? recipe : null;
}

/** A recipe the viewer may see: their own, or any public one. Nothing when signed out. */
export async function getViewableRecipe(actor: Actor | null, id: string): Promise<Recipe | null> {
  if (!actor) return null;
  const recipe = await getRecipe(id);
  return recipe && canView(actor, recipe) ? recipe : null;
}

/** A recipe the actor may change: their own, or (for an admin) any public one. */
export async function getEditableRecipe(actor: Actor | null, id: string): Promise<Recipe | null> {
  if (!actor) return null;
  const recipe = await getRecipe(id);
  return recipe && canEdit(actor, recipe) ? recipe : null;
}

export const authorName = cache(async (userId: string): Promise<string> => {
  const user = await db().get<User>(keys.user(userId));
  return user?.name || "";
});

export interface PublicRecipe extends Recipe {
  authorName: string;
}

/** The most recently updated public recipes, from every account, with their authors' names. */
export async function listPublicRecipes(limit = 300): Promise<PublicRecipe[]> {
  const ids = await db().zrangeDesc(keys.publicRecipes(), limit);
  if (ids.length === 0) return [];
  const recipes = (await db().mget<Recipe>(ids.map(keys.recipe))).filter(
    (r): r is Recipe => r !== null && isPublic(r),
  );

  const authorIds = [...new Set(recipes.map((r) => r.userId))];
  const users = await db().mget<User>(authorIds.map(keys.user));
  const names = new Map(authorIds.map((id, i) => [id, users[i]?.name || ""]));

  return recipes.map((r) => ({ ...r, authorName: names.get(r.userId) ?? "" }));
}

/** The writes that store a recipe and keep the owner's list and the public list in step. */
function saveOps(recipe: Recipe): WriteOp[] {
  return [
    { op: "set", key: keys.recipe(recipe.id), value: recipe },
    { op: "zadd", key: keys.userRecipes(recipe.userId), score: recipe.updatedAt, member: recipe.id },
    isPublic(recipe)
      ? { op: "zadd", key: keys.publicRecipes(), score: recipe.updatedAt, member: recipe.id }
      : { op: "zrem", key: keys.publicRecipes(), member: recipe.id },
  ];
}

export async function createRecipe(userId: string, input: ParsedInput): Promise<Recipe> {
  const now = Date.now();
  const recipe: Recipe = {
    id: randomUUID(),
    userId,
    name: input.name,
    description: input.description || undefined,
    servings: input.servings,
    servingLabel: input.servingLabel,
    ingredients: buildIngredients(input),
    steps: input.steps.map((s) => s.trim()).filter(Boolean),
    visibility: input.visibility ?? "private",
    cuisine: input.cuisine,
    course: input.course,
    createdAt: now,
    updatedAt: now,
  };

  await db().write(saveOps(recipe));
  return recipe;
}

export async function updateRecipe(actor: Actor, id: string, input: ParsedInput): Promise<Recipe | null> {
  const existing = await getEditableRecipe(actor, id);
  if (!existing) return null;
  // Only the owner decides who can see a recipe; an admin's edit leaves that alone.
  const isOwner = existing.userId === actor.id;

  const updated: Recipe = {
    ...existing,
    name: input.name,
    description: input.description || undefined,
    servings: input.servings,
    servingLabel: input.servingLabel,
    ingredients: buildIngredients(input),
    steps: input.steps.map((s) => s.trim()).filter(Boolean),
    visibility: (isOwner ? input.visibility : undefined) ?? existing.visibility ?? "private",
    cuisine: input.cuisine ?? existing.cuisine,
    course: input.course ?? existing.course,
    updatedAt: Date.now(),
  };

  await db().write(saveOps(updated));
  return updated;
}

/** Make a recipe public or private without touching anything else. Owner only. */
export async function setVisibility(
  actor: Actor,
  id: string,
  visibility: Visibility,
): Promise<Recipe | null> {
  const existing = await getOwnedRecipe(actor.id, id);
  if (!existing) return null;
  // Keep updatedAt: changing who can see it is not an edit to the recipe.
  const updated: Recipe = { ...existing, visibility };
  await db().write([
    { op: "set", key: keys.recipe(id), value: updated },
    visibility === "public"
      ? { op: "zadd", key: keys.publicRecipes(), score: updated.updatedAt, member: id }
      : { op: "zrem", key: keys.publicRecipes(), member: id },
  ]);
  return updated;
}

/** The owner, or an admin for a public recipe. */
export async function deleteRecipe(actor: Actor, id: string): Promise<boolean> {
  const existing = await getEditableRecipe(actor, id);
  if (!existing) return false;
  await db().write([
    { op: "del", key: keys.recipe(id) },
    // The owner's list, which is not the admin's when an admin deletes it.
    { op: "zrem", key: keys.userRecipes(existing.userId), member: id },
    { op: "zrem", key: keys.publicRecipes(), member: id },
    ...translationKeys(id).map((key) => ({ op: "del" as const, key })),
  ]);
  return true;
}
