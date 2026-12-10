import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { RecipeForm } from "@/components/RecipeForm";
import { DeleteRecipeButton } from "@/components/DeleteRecipeButton";
import { requireUser } from "@/lib/guard";
import { authorName, getEditableRecipe } from "@/lib/recipes";
import { getI18n } from "@/lib/i18n/server";
import { localizeRecipe } from "@/lib/translate";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [user, { t }] = await Promise.all([requireUser(`/recipes/${id}/edit`), getI18n()]);
  const recipe = await getEditableRecipe(user, id);
  return { title: recipe ? t.editRecipe.metaTitle(recipe.name) : t.editRecipe.metaFallback };
}

/** The owner, or an admin editing someone's public recipe. */
export default async function EditRecipePage({ params }: Props) {
  const { id } = await params;
  const [user, { t, locale }] = await Promise.all([requireUser(`/recipes/${id}/edit`), getI18n()]);
  const recipe = await getEditableRecipe(user, id);
  if (!recipe) notFound();
  // The form always edits the recipe as written, never a translation of it.
  const readsTranslated = (await localizeRecipe(recipe, locale)).state === "translated";

  const isOwner = recipe.userId === user.id;
  const ownerName = isOwner ? undefined : (await authorName(recipe.userId)) || t.common.aCook;

  return (
    <div className="shell max-w-[860px] py-12 md:py-16">
      <Link href={`/recipes/${recipe.id}`} className="link-quiet text-[13.5px]">
        {t.editRecipe.back(recipe.name)}
      </Link>

      <div className="mb-10 mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">
            <span className="numeral">№</span> {t.editRecipe.eyebrow}
          </p>
          <h1 className="font-display text-[36px] leading-tight md:text-[44px]">{recipe.name}</h1>
        </div>
        <DeleteRecipeButton
          id={recipe.id}
          name={recipe.name}
          className="btn btn-danger"
          label={t.recipe.deleteRecipe}
          redirectTo={isOwner ? "/recipes" : "/explore"}
        />
      </div>

      {readsTranslated && <p className="notice mb-6">{t.translation.editNote}</p>}

      <RecipeForm recipe={recipe} adminEditingFor={ownerName} />
    </div>
  );
}
