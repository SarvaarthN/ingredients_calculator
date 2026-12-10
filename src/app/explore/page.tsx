import Link from "next/link";
import type { Metadata } from "next";
import { RecipeList } from "@/components/RecipeList";
import { canEdit, listPublicRecipes } from "@/lib/recipes";
import { requireUser } from "@/lib/guard";
import { toSummary } from "@/lib/summary";
import { getI18n } from "@/lib/i18n/server";
import { localizeRecipes, translateSome } from "@/lib/translate";
import { after } from "next/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.explore.metaTitle };
}

/** Members only: every public recipe, from every account. */
export default async function ExplorePage() {
  const [user, recipes, { t, locale }] = await Promise.all([
    requireUser("/explore"),
    listPublicRecipes(),
    getI18n(),
  ]);
  const localized = await localizeRecipes(recipes, locale);
  const summaries = recipes.map((r, i) =>
    toSummary(localized[i].recipe, {
      authorName: r.userId === user.id ? t.common.you : r.authorName || t.common.aCook,
      canEdit: canEdit(user, r),
      written: r,
    }),
  );
  const untranslated = recipes.filter((_, i) => localized[i].state === "missing");
  if (untranslated.length > 0) after(() => translateSome(untranslated));

  return (
    <div className="shell py-12 md:py-16">
      <div className="mb-10">
        <p className="eyebrow mb-3">
          <span className="numeral">№</span> {t.explore.eyebrow}
        </p>
        <h1 className="font-display text-[36px] leading-tight md:text-[44px]">{t.explore.title}</h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-relaxed text-muted">
          {t.explore.body}
          {user.isAdmin ? t.explore.adminHint : t.explore.shareHint}
        </p>
      </div>

      {summaries.length === 0 ? (
        <div className="card card-pad py-16 text-center">
          <h2 className="font-display text-[26px]">{t.explore.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-[420px] text-[15px] leading-relaxed text-muted">{t.explore.emptyBody}</p>
          <Link href="/recipes" className="btn btn-accent mt-6 inline-flex">
            {t.explore.goToRecipes}
          </Link>
        </div>
      ) : (
        <RecipeList recipes={summaries} variant="public" />
      )}
    </div>
  );
}
