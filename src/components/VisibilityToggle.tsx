"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Visibility } from "@/lib/types";
import { useI18n } from "./I18nProvider";

/** Owner-only switch between private and public, shown on the recipe page. */
export function VisibilityToggle({ id, initial }: { id: string; initial: Visibility }) {
  const { t } = useI18n();
  const router = useRouter();
  const [visibility, setVisibility] = useState<Visibility>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPublic = visibility === "public";

  async function toggle() {
    const next: Visibility = isPublic ? "private" : "public";
    if (
      next === "public" &&
      !window.confirm(t.visibility.confirmPublic)
    ) {
      return;
    }

    setBusy(true);
    setError(null);
    // Show the new state straight away; roll back if the server says no.
    setVisibility(next);
    try {
      const res = await fetch(`/api/recipes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibility: next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? t.visibility.failed);
      }
      router.refresh();
    } catch (err) {
      setVisibility(isPublic ? "public" : "private");
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : t.visibility.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`chip ${isPublic ? "chip-accent" : ""}`}>{isPublic ? t.common.public : t.common.private}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={toggle} disabled={busy}>
          {busy ? t.common.saving : isPublic ? t.visibility.makePrivate : t.visibility.makePublic}
        </button>
      </div>
      {error && <p className="text-[13px] text-accent">{error}</p>}
    </div>
  );
}
