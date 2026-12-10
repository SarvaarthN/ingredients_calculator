"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useI18n } from "./I18nProvider";

export function LogoutButton({ className = "btn btn-outline btn-sm" }: { className?: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    startTransition(() => {
      router.replace("/");
      router.refresh();
    });
  }

  return (
    <button type="button" className={className} onClick={logout} disabled={pending}>
      {pending ? t.nav.signingOut : t.nav.signOut}
    </button>
  );
}
