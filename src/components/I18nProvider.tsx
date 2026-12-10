"use client";

import { createContext, useContext, useMemo } from "react";
import { INTL_LOCALE, MESSAGES, type Locale, type Messages } from "@/lib/i18n";

interface ClientI18n {
  locale: Locale;
  t: Messages;
  formatDate: (time: number | Date) => string;
}

const I18nContext = createContext<ClientI18n | null>(null);

/**
 * Gives client components the same words the server used. Only the locale
 * crosses from server to browser; the dictionaries are bundled here.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const value = useMemo<ClientI18n>(
    () => ({
      locale,
      t: MESSAGES[locale],
      formatDate: (time) =>
        new Date(time).toLocaleDateString(INTL_LOCALE[locale], { day: "numeric", month: "long", year: "numeric" }),
    }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): ClientI18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>.");
  return value;
}
