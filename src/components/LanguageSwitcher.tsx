"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "@/lib/i18n";
import { useI18n } from "./I18nProvider";

/** Drawn rather than emoji: Windows shows flag emoji as two plain letters. */
function GermanFlag() {
  return (
    <svg width="18" height="12" viewBox="0 0 5 3" aria-hidden="true" className="flag">
      <rect width="5" height="1" y="0" fill="#000" />
      <rect width="5" height="1" y="1" fill="#DD0000" />
      <rect width="5" height="1" y="2" fill="#FFCE00" />
    </svg>
  );
}

function IndianFlag() {
  return (
    <svg width="18" height="12" viewBox="0 0 30 20" aria-hidden="true" className="flag">
      <rect width="30" height="20" fill="#fff" />
      <rect width="30" height="6.67" fill="#FF9933" />
      <rect width="30" height="6.67" y="13.33" fill="#138808" />
      <circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" strokeWidth="0.7" />
      <circle cx="15" cy="10" r="0.5" fill="#000080" />
    </svg>
  );
}

const OPTIONS: { locale: Locale; code: string; Flag: () => React.ReactElement }[] = [
  { locale: "de", code: "DE", Flag: GermanFlag },
  { locale: "en", code: "EN", Flag: IndianFlag },
];

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    // Re-render the current page on the server in the new language.
    startTransition(() => router.refresh());
  }

  return (
    <div
      role="group"
      aria-label={t.lang.label}
      className={`lang-switch ${pending ? "opacity-60" : ""} ${className}`}
    >
      {OPTIONS.map(({ locale: option, code, Flag }, i) => (
        <span key={option} className="flex items-center">
          {i > 0 && (
            <span className="lang-sep" aria-hidden="true">
              |
            </span>
          )}
          <button
            type="button"
            lang={option}
            className="lang-option"
            aria-pressed={locale === option}
            title={t.lang[option]}
            onClick={() => choose(option)}
            disabled={pending}
          >
            <Flag />
            <span>{code}</span>
          </button>
        </span>
      ))}
    </div>
  );
}
