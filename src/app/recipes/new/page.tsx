import Link from "next/link";
import type { Metadata } from "next";
import { RecipeForm } from "@/components/RecipeForm";
import { requireUser } from "@/lib/guard";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.newRecipe.metaTitle };
}

export default async function NewRecipePage() {
  const [, { t }] = await Promise.all([requireUser("/recipes/new"), getI18n()]);

  return (
    <div className="shell max-w-[860px] py-12 md:py-16">
      <Link href="/recipes" className="link-quiet text-[13.5px]">
        {t.common.backToRecipes}
      </Link>

      <div className="mb-10 mt-4">
        <p className="eyebrow mb-3">
          <span className="numeral">№</span> {t.newRecipe.eyebrow}
        </p>
        <h1 className="font-display text-[36px] leading-tight md:text-[44px]">{t.newRecipe.title}</h1>
        <p className="mt-2 max-w-[560px] text-[15px] leading-relaxed text-muted">
          {t.newRecipe.body}{" "}
          <Link href="/recipes/upload" className="link">
            {t.newRecipe.uploadInstead}
          </Link>
          .
        </p>
      </div>

      <RecipeForm />
    </div>
  );
}
