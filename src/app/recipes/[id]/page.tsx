import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { RecipeScaler } from "@/components/RecipeScaler";
import { DeleteRecipeButton } from "@/components/DeleteRecipeButton";
import { PrintButton } from "@/components/PrintButton";
import { RecipeLabels } from "@/components/RecipeLabels";
import { VisibilityToggle } from "@/components/VisibilityToggle";
import { AutoTranslate } from "@/components/AutoTranslate";
import { localizeRecipe } from "@/lib/translate";
import { isAiConfigured } from "@/lib/gemini";
import { getSessionUser } from "@/lib/session";
import { authorName, canEdit, canView, getRecipe } from "@/lib/recipes";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string; original?: string }>;
};

/**
 * Members only. Signed in, you see your own recipes and every public one;
 * the owner (and an admin, for public recipes) can also change it.
 */
async function load(id: string) {
  const [user, recipe] = await Promise.all([getSessionUser(), getRecipe(id)]);
  if (!user || !recipe || !canView(user, recipe)) return { user, recipe: null, isOwner: false, editable: false };
  return { user, recipe, isOwner: recipe.userId === user.id, editable: canEdit(user, recipe) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const [{ recipe }, { t }] = await Promise.all([load(id), getI18n()]);
  return { title: recipe?.name ?? t.nav.recipes };
}

export default async function RecipePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { print, original } = await searchParams;
  const [{ user, recipe: written, isOwner, editable }, { t, locale, formatDate }] = await Promise.all([
    load(id),
    getI18n(),
  ]);

  if (!user) redirect(`/login?next=${encodeURIComponent(`/recipes/${id}`)}`);
  if (!written) notFound();

  // In the reader's language, unless they asked for the original.
  const localized = await localizeRecipe(written, locale);
  const showOriginal = original === "1" && localized.state === "translated";
  const recipe = showOriginal ? written : localized.recipe;

  const author = isOwner ? null : (await authorName(recipe.userId)) || t.common.aCook;
  const backToExplore = !isOwner;

  return (
    <div className="shell py-12 md:py-16 print-page">
      <Link href={backToExplore ? "/explore" : "/recipes"} className="link-quiet text-[13.5px] no-print">
        {backToExplore ? t.common.exploreBack : t.common.allRecipes}
      </Link>

      <header className="mb-10 mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[620px]">
          <p className="eyebrow mb-3">
            <span className="numeral">№</span> {t.recipe.writtenFor(recipe.servings, recipe.servingLabel)}
          </p>
          <h1 className="font-display text-[38px] leading-[1.08] md:text-[50px]">{recipe.name}</h1>
          <RecipeLabels cuisine={recipe.cuisine} course={recipe.course} className="mt-3" />
          {recipe.description && (
            <p className="mt-3 text-[15.5px] leading-relaxed text-ink-2">{recipe.description}</p>
          )}
          {author && <p className="mt-3 text-[14px] text-muted">{t.recipe.sharedBy(author)}</p>}
          {editable && !isOwner && <p className="mt-1 text-[13px] text-muted no-print">{t.recipe.adminNote}</p>}
          <div className="mt-2">
            {localized.state === "translated" && !showOriginal && (
              <p className="text-[13px] text-muted no-print">
                {t.translation.translatedFrom[localized.from]}{" "}
                <Link href={`/recipes/${written.id}?original=1`} className="link" replace scroll={false}>
                  {t.translation.showOriginal}
                </Link>
              </p>
            )}
            {showOriginal && (
              <p className="text-[13px] text-muted no-print">
                <Link href={`/recipes/${written.id}`} className="link" replace scroll={false}>
                  {t.translation.showTranslation}
                </Link>
              </p>
            )}
            {localized.state === "missing" && isAiConfigured() && <AutoTranslate id={written.id} />}
          </div>
        </div>

        <div className="flex flex-col items-start gap-3 no-print lg:items-end">
          <div className="flex flex-wrap items-center gap-2">
            <PrintButton autoPrint={print === "1"} />
            {editable && (
              <>
                <Link href={`/recipes/${recipe.id}/edit`} className="btn btn-outline btn-sm">
                  {t.common.edit}
                </Link>
                <DeleteRecipeButton
                  id={recipe.id}
                  name={recipe.name}
                  redirectTo={isOwner ? "/recipes" : "/explore"}
                />
              </>
            )}
          </div>
          {isOwner && <VisibilityToggle id={recipe.id} initial={recipe.visibility ?? "private"} />}
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12 print-stack">
        <RecipeScaler recipe={recipe} />

        <aside className={recipe.steps.length === 0 ? "no-print" : undefined}>
          <p className="eyebrow mb-4">
            <span className="numeral">№</span> {t.recipe.procedure}
          </p>

          {recipe.steps.length === 0 ? (
            <div className="panel-quiet card-pad">
              <p className="text-[14px] leading-relaxed text-muted">{t.recipe.noSteps}</p>
              {editable && (
                <Link href={`/recipes/${recipe.id}/edit`} className="btn btn-outline btn-sm mt-4">
                  {t.recipe.addSteps}
                </Link>
              )}
            </div>
          ) : (
            <ol className="flex flex-col gap-5 print-steps">
              {recipe.steps.map((step, index) => (
                <li key={index} className="flex gap-3">
                  <span className="numeral shrink-0 tnum pt-0.5">{String(index + 1).padStart(2, "0")}</span>
                  <p className="text-[14.5px] leading-[1.65] text-ink-2">{step}</p>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>

      <p className="print-only mt-10 border-t border-line pt-3 text-[11px] text-muted">
        {t.recipe.printedOn(formatDate(Date.now()))}
      </p>
    </div>
  );
}
