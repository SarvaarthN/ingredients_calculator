import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";
import { getSessionUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.login.metaTitle };
}

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/recipes");
  const { t } = await getI18n();

  return (
    <div className="shell max-w-[420px] py-16 md:py-24">
      <p className="eyebrow mb-3">
        <span className="numeral">№</span> {t.login.eyebrow}
      </p>
      <h1 className="font-display text-[38px] leading-[1.1] mb-2">{t.login.title}</h1>
      <p className="text-[15px] text-muted mb-8">{t.login.body}</p>

      <div className="card card-pad">
        <Suspense fallback={null}>
          <AuthForm mode="login" />
        </Suspense>
      </div>
    </div>
  );
}
