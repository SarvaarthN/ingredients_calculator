"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useI18n } from "@/components/I18nProvider";

/** Shown instead of a blank page when something fails while loading a page. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useI18n();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="shell max-w-[520px] py-24 text-center">
      <p className="eyebrow mb-3 justify-center">
        <span className="numeral">№</span> {t.error.eyebrow}
      </p>
      <h1 className="font-display text-[36px] leading-tight">{t.error.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{t.error.body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn btn-accent" onClick={reset}>
          {t.error.tryAgain}
        </button>
        <Link href="/recipes" className="btn btn-outline">
          {t.common.yourRecipes}
        </Link>
      </div>
    </div>
  );
}
