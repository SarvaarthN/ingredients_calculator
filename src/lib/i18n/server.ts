import { cache } from "react";
import { cookies, headers } from "next/headers";
import { INTL_LOCALE, LOCALE_COOKIE, MESSAGES, pickLocale, type Locale, type Messages } from "./index";

export interface I18n {
  locale: Locale;
  t: Messages;
  /** "9 December 2026" / "9. Dezember 2026". */
  formatDate: (time: number | Date) => string;
}

/** The reader's language, from their saved choice or their browser. Cached per request. */
export const getI18n = cache(async (): Promise<I18n> => {
  const [jar, head] = await Promise.all([cookies(), headers()]);
  const locale = pickLocale(jar.get(LOCALE_COOKIE)?.value, head.get("accept-language"));
  return {
    locale,
    t: MESSAGES[locale],
    formatDate: (time) =>
      new Date(time).toLocaleDateString(INTL_LOCALE[locale], { day: "numeric", month: "long", year: "numeric" }),
  };
});
