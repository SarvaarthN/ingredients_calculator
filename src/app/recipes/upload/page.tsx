import Link from "next/link";
import type { Metadata } from "next";
import { RecipeUpload } from "@/components/RecipeUpload";
import { requireUser } from "@/lib/guard";
import { isAiConfigured } from "@/lib/recipe-extract";
import { getI18n } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.upload.metaTitle };
}

export default async function UploadRecipePage() {
  const [, { t }] = await Promise.all([requireUser("/recipes/upload"), getI18n()]);
  const u = t.upload;

  return (
    <div className="shell max-w-[860px] py-12 md:py-16">
      <Link href="/recipes" className="link-quiet text-[13.5px]">
        {t.common.backToRecipes}
      </Link>

      <div className="mb-10 mt-4">
        <p className="eyebrow mb-3">
          <span className="numeral">№</span> {u.eyebrow}
        </p>
        <h1 className="font-display text-[36px] leading-tight md:text-[44px]">{u.title}</h1>
        <p className="mt-2 max-w-[560px] text-[15px] leading-relaxed text-muted">{u.body}</p>
      </div>

      {isAiConfigured() ? (
        <RecipeUpload />
      ) : (
        <p className="notice">
          <strong>{u.notSetUpTitle}</strong> {u.notSetUpBody}
        </p>
      )}

      <p className="mt-8 text-[13px] leading-relaxed text-muted">
        {u.discarded}{" "}
        <Link href="/recipes/new" className="link">
          {u.byHand}
        </Link>
        .
      </p>
    </div>
  );
}
