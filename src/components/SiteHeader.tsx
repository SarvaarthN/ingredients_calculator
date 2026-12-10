import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n/server";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LogoutButton } from "./LogoutButton";
import { MobileNav } from "./MobileNav";

export async function SiteHeader() {
  const [user, { t, locale }] = await Promise.all([getSessionUser(), getI18n()]);

  const nav = [
    { href: "/recipes", label: t.nav.recipes },
    { href: "/explore", label: t.nav.explore },
    { href: "/convert", label: t.nav.converter },
    { href: "/info", label: t.nav.conversions },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md no-print">
      <div className="shell flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-baseline gap-2 shrink-0">
          {locale === "de" ? (
            <span className="font-display text-[22px] leading-none">
              Zutaten<span className="italic text-accent">rechner</span>
            </span>
          ) : (
            <>
              <span className="font-display text-[22px] leading-none">Ingredient</span>
              <span className="font-display text-[22px] leading-none italic text-accent">Calculator</span>
            </>
          )}
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="link-quiet rounded-[6px] px-3 py-2 text-[14px] hover:bg-surface-2"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />

          <div className="hidden lg:flex items-center gap-2">
            {user ? (
              <>
                <span className="flex items-center gap-1.5 text-[13px] text-muted max-w-[180px]" title={user.email}>
                  <span className="truncate">{user.name}</span>
                  {user.isAdmin && <span className="chip chip-accent shrink-0">{t.nav.admin}</span>}
                </span>
                <Link href="/recipes/new" className="btn btn-accent btn-sm">
                  {t.nav.newRecipe}
                </Link>
                <LogoutButton />
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm">
                  {t.nav.signIn}
                </Link>
                <Link href="/signup" className="btn btn-primary btn-sm">
                  {t.nav.createAccount}
                </Link>
              </>
            )}
          </div>

          <MobileNav items={nav} user={user} />
        </div>
      </div>
    </header>
  );
}
