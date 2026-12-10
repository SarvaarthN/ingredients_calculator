import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { getSessionUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.signup.metaTitle };
}

export default async function SignupPage() {
  if (await getSessionUser()) redirect("/recipes");
  const { t } = await getI18n();

  return (
    <div className="shell max-w-[960px] py-16 md:py-24">
      <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_420px] md:gap-14">
        <div>
          <p className="eyebrow mb-3">
            <span className="numeral">№</span> {t.signup.eyebrow}
          </p>
          <h1 className="font-display text-[38px] leading-[1.1] mb-3">{t.signup.title}</h1>
          <p className="text-[15.5px] leading-relaxed text-ink-2">{t.signup.body}</p>

          <p className="eyebrow mb-3 mt-8">{t.signup.perksTitle}</p>
          <ul className="flex flex-col gap-2.5">
            {t.signup.perks.map((perk) => (
              <li key={perk} className="flex gap-2.5 text-[14.5px] leading-relaxed text-ink-2">
                <span className="text-accent" aria-hidden="true">
                  ✓
                </span>
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <p className="mt-6 text-[13.5px] leading-relaxed text-muted">{t.signup.privacy}</p>
        </div>

        <div className="card card-pad self-start">
          <Suspense fallback={null}>
            <AuthForm mode="signup" />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
