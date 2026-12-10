import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export async function SiteFooter() {
  const { t } = await getI18n();

  return (
    <footer className="border-t border-line mt-24 no-print">
      <div className="shell flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[13px] text-muted">
          <span className="font-display text-[15px] text-ink">{t.footer.brand}</span> {t.footer.tagline}
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
          <Link href="/recipes" className="link-quiet">
            {t.footer.recipes}
          </Link>
          <Link href="/explore" className="link-quiet">
            {t.footer.explore}
          </Link>
          <Link href="/convert" className="link-quiet">
            {t.footer.converter}
          </Link>
          <Link href="/info" className="link-quiet">
            {t.footer.tables}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
