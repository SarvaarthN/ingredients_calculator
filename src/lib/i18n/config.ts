export const LOCALES = ["en", "de"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the reader's choice for a year. Readable by the browser, so the switcher can set it. */
export const LOCALE_COOKIE = "lang";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const isLocale = (value: unknown): value is Locale =>
  typeof value === "string" && (LOCALES as readonly string[]).includes(value);

/**
 * The saved choice wins. Without one, a browser set to German gets German and
 * everyone else English.
 */
export function pickLocale(saved: string | undefined | null, acceptLanguage: string | undefined | null): Locale {
  if (isLocale(saved)) return saved;
  const first = (acceptLanguage ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("de") ? "de" : DEFAULT_LOCALE;
}

/** For dates and anything else formatted with Intl. */
export const INTL_LOCALE: Record<Locale, string> = { en: "en-IN", de: "de-DE" };

/** German writes decimals with a comma: "1.5 kg" → "1,5 kg". Leaves English untouched. */
export function localizeNumbers(text: string, locale: Locale): string {
  return locale === "de" ? text.replace(/(\d)\.(\d)/g, "$1,$2") : text;
}
