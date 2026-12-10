import Link from "next/link";
import type { Metadata } from "next";
import { UnitConverter } from "@/components/UnitConverter";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.converter.metaTitle, description: t.converter.metaDescription };
}

export default async function ConvertPage() {
  const { t } = await getI18n();
  const c = t.converter;

  return (
    <div className="shell max-w-[820px] py-12 md:py-16">
      <p className="eyebrow mb-3">
        <span className="numeral">№</span> {c.eyebrow}
      </p>
      <h1 className="font-display text-[36px] leading-tight md:text-[46px]">{c.title}</h1>
      <p className="mt-3 mb-10 max-w-[560px] text-[15.5px] leading-relaxed text-ink-2">{c.body}</p>

      <UnitConverter />

      <p className="mt-8 text-[14px] text-muted">
        {c.lookingForTables}{" "}
        <Link href="/info" className="link">
          {c.tablesLink}
        </Link>
        .
      </p>
    </div>
  );
}
