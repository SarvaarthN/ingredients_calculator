import Link from "next/link";
import type { Metadata } from "next";
import { ImportStarterButton } from "@/components/ImportStarterButton";
import { RecipeList } from "@/components/RecipeList";
import seedData from "@/data/seed-recipes.json";
import { requireUser } from "@/lib/guard";
import { listRecipes } from "@/lib/recipes";
import { toSummary } from "@/lib/summary";
import { isPersistent } from "@/lib/db";
import { getI18n } from "@/lib/i18n/server";
import { localizeRecipes, translateSome } from "@/lib/translate";
import { after } from "next/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.recipes.metaTitle };
}

export default async function RecipesPage() {
  const [user, { t, locale }] = await Promise.all([requireUser("/recipes"), getI18n()]);
  const recipes = await listRecipes(user.id);
  const r = t.recipes;

  const localized = await localizeRecipes(recipes, locale);
  const summaries = localized.map((l, i) => toSummary(l.recipe, { canEdit: true, written: recipes[i] }));
  // Older recipes without a translation yet get one a few at a time, after the page is sent.
  const untranslated = recipes.filter((_, i) => localized[i].state === "missing");
  if (untranslated.length > 0) after(() => translateSome(untranslated));

  const saved = new Set(recipes.map((recipe) => recipe.name.trim().toLowerCase()));
  const missingFromSheet = seedData.filter((s) => !saved.has(s.name.trim().toLowerCase())).length;

  return (
    <div className="shell py-12 md:py-16">
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-3">
            <span className="numeral">№</span> {r.eyebrow}
          </p>
          <h1 className="font-display text-[36px] leading-tight md:text-[44px]">{r.title}</h1>
          <p className="mt-2 text-[15px] text-muted">{recipes.length === 0 ? r.empty : r.count(recipes.length)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {missingFromSheet > 0 && recipes.length > 0 && (
            <ImportStarterButton
              count={missingFromSheet}
              className="btn btn-outline"
              label={r.importFromSheet(missingFromSheet)}
            />
          )}
          <Link href="/recipes/upload" className="btn btn-outline">
            {r.upload}
          </Link>
          <Link href="/recipes/new" className="btn btn-accent">
            {r.add}
          </Link>
        </div>
      </div>

      {!isPersistent() && (
        <p className="notice mb-8">
          <strong>{r.devStorageTitle}</strong> {r.devStorageBody}
        </p>
      )}

      {recipes.length === 0 ? (
        <div className="card card-pad text-center py-16">
          <h2 className="font-display text-[26px]">{r.startTitle}</h2>
          <p className="mx-auto mt-2 max-w-[420px] text-[15px] leading-relaxed text-muted">{r.startBody}</p>
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/recipes/new" className="btn btn-accent inline-flex">
                {r.addFirst}
              </Link>
              <Link href="/recipes/upload" className="btn btn-outline inline-flex">
                {r.uploadFile}
              </Link>
            </div>
            <span className="text-[12px] uppercase tracking-[0.14em] text-muted">{t.common.or}</span>
            <ImportStarterButton count={seedData.length} />
          </div>
        </div>
      ) : (
        <RecipeList recipes={summaries} />
      )}
    </div>
  );
}
