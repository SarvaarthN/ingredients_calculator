"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "./I18nProvider";

export function DeleteRecipeButton({
  id,
  name,
  className = "btn btn-danger btn-sm",
  label,
  redirectTo,
}: {
  id: string;
  name: string;
  className?: string;
  label?: string;
  /** Where to go after a successful delete. Defaults to refreshing in place. */
  redirectTo?: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDelete() {
    if (!window.confirm(t.recipe.deleteConfirm(name))) return;

    setBusy(true);
    setError(null);
    let res: Response;
    try {
      res = await fetch(`/api/recipes/${id}`, { method: "DELETE" });
    } catch {
      setError(t.common.networkError);
      setBusy(false);
      return;
    }

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? t.recipe.deleteFailed);
      setBusy(false);
      return;
    }

    if (redirectTo) router.replace(redirectTo);
    router.refresh();
  }

  return (
    <>
      <button type="button" className={className} onClick={onDelete} disabled={busy}>
        {busy ? t.common.deleting : (label ?? t.common.delete)}
      </button>
      {error && <span className="text-[13px] text-accent">{error}</span>}
    </>
  );
}
