"use client";

import { useEffect } from "react";
import { useI18n } from "./I18nProvider";

/**
 * Prints the recipe at whatever scale and units are on screen: set the
 * servings or units first, then print. `autoPrint` opens the print dialog on
 * arrival, for the "Print" links on recipe cards.
 */
export function PrintButton({ autoPrint = false }: { autoPrint?: boolean }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!autoPrint) return;
    // Let fonts and layout settle so the first page is not printed half-styled.
    const timer = window.setTimeout(() => window.print(), 400);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  return (
    <button
      type="button"
      className="btn btn-outline btn-sm gap-1.5"
      onClick={() => window.print()}
      title={t.recipe.printTitle}
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
        <rect x="6" y="14" width="12" height="7" />
      </svg>
      {t.recipe.printRecipe}
    </button>
  );
}
