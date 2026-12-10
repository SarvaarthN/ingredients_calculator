"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useI18n } from "./I18nProvider";

/**
 * Shown on a recipe that has no translation into the reader's language yet.
 * Asks the server to make one, then reloads the page to show it. If someone
 * else is already translating it, waits a few seconds and asks again.
 */
export function AutoTranslate({ id }: { id: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    let timer: number | undefined;

    async function run() {
      try {
        const res = await fetch(`/api/recipes/${id}/translate`, { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (data.status === "done") {
          router.refresh();
          return;
        }
        if (data.status === "busy" && attempts++ < 8) {
          timer = window.setTimeout(run, 3000);
          return;
        }
        setFailed(true);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }

    run();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [id, router]);

  return (
    <p className="text-[13px] text-muted no-print" aria-live="polite">
      {failed ? (
        t.translation.failed
      ) : (
        <span className="inline-flex items-center gap-2">
          <span className="spinner" aria-hidden="true" />
          {t.translation.translating}
        </span>
      )}
    </p>
  );
}
