import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();

  return (
    <div className="shell max-w-[520px] py-24 text-center">
      <p className="eyebrow mb-3 justify-center">
        <span className="numeral">№404</span>
      </p>
      <h1 className="font-display text-[40px] leading-tight">{t.notFound.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{t.notFound.body}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/recipes" className="btn btn-accent">
          {t.common.yourRecipes}
        </Link>
        <Link href="/" className="btn btn-outline">
          {t.common.home}
        </Link>
      </div>
    </div>
  );
}
