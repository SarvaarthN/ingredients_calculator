"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "./I18nProvider";

export function ImportStarterButton({
  count,
  className = "btn btn-outline",
  label,
}: {
  count: number;
  className?: string;
  label?: string;
}) {
  const { t } = useI18n();
  const i = t.importer;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onImport() {
    setBusy(true);
    setMessage(null);

    const res = await fetch("/api/recipes/import", { method: "POST" });
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      setMessage(data.error ?? i.failed);
      setBusy(false);
      return;
    }

    const parts = [i.added(data.added)];
    if (data.skipped) parts.push(i.skipped(data.skipped));
    if (data.failed?.length) parts.push(i.unreadable(data.failed.length));
    setMessage(parts.join(", ") + ".");
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button type="button" className={className} onClick={onImport} disabled={busy}>
        {busy ? i.importing : (label ?? i.label(count))}
      </button>
      {message && <p className="text-[13px] text-muted">{message}</p>}
    </div>
  );
}
