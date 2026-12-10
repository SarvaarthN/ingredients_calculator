import type { RecipeSummary } from "@/components/RecipeList";
import { formatGrams } from "./format";
import { baseIngredient, recipeTotalGrams } from "./scale";
import { isPublic, type Recipe } from "./types";

/** The small slice of a recipe a list card needs; keeps the page payload light. */
export function toSummary(
  recipe: Recipe,
  {
    authorName,
    canEdit,
    written,
  }: {
    authorName?: string;
    canEdit: boolean;
    /** The recipe as written, when `recipe` is a translation: its words stay searchable too. */
    written?: Recipe;
  },
): RecipeSummary {
  const { grams } = recipeTotalGrams(recipe);
  return {
    id: recipe.id,
    name: recipe.name,
    description: recipe.description,
    servings: recipe.servings,
    servingLabel: recipe.servingLabel,
    ingredientCount: recipe.ingredients.length,
    totalWeight: grams === null ? null : formatGrams(grams),
    baseName: baseIngredient(recipe)?.name,
    ingredientNames: [
      ...recipe.ingredients.map((i) => i.name.toLowerCase()),
      ...(written && written !== recipe
        ? [written.name, ...written.ingredients.map((i) => i.name)].map((w) => w.toLowerCase())
        : []),
    ],
    // Recipes saved before createdAt existed fall back to their edit time.
    createdAt: recipe.createdAt ?? recipe.updatedAt,
    updatedAt: recipe.updatedAt,
    isPublic: isPublic(recipe),
    authorName,
    cuisine: recipe.cuisine,
    course: recipe.course,
    canEdit,
  };
}
