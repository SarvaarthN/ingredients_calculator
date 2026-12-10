import Link from "next/link";
import { getSessionUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n/server";

export default async function HomePage() {
  const [user, { t }] = await Promise.all([getSessionUser(), getI18n()]);
  const h = t.home;

  return (
    <>
      {/* Hero */}
      <section className="shell pt-16 pb-14 md:pt-28 md:pb-20">
        <div className="max-w-[760px]">
          <p className="eyebrow mb-5">
            <span className="numeral">№</span> {h.eyebrow}
          </p>
          <h1 className="font-display text-[42px] leading-[1.06] sm:text-[58px] md:text-[68px]">
            {h.heroLine1}
            <br />
            {h.heroLine2} <span className="italic text-accent">{h.heroAccent}</span>
            {h.heroEnd}
          </h1>
          <p className="mt-6 max-w-[560px] text-[17px] leading-[1.65] text-ink-2">
            {h.heroBody}
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            {user ? (
              <>
                <Link href="/recipes" className="btn btn-accent">
                  {h.openRecipes}
                </Link>
                <Link href="/recipes/new" className="btn btn-outline">
                  {h.addRecipe}
                </Link>
              </>
            ) : (
              <>
                <Link href="/signup" className="btn btn-accent">
                  {h.startFree}
                </Link>
                <Link href="/login" className="btn btn-outline">
                  {h.signIn}
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <hr className="rule" />

      {/* Three scaling modes */}
      <section className="shell py-14 md:py-20">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow mb-3">
              <span className="numeral">№</span> {h.modesEyebrow}
            </p>
            <h2 className="font-display text-[30px] leading-tight md:text-[38px]">
              {h.modesTitle}
            </h2>
          </div>
          <p className="max-w-[340px] text-[14.5px] leading-relaxed text-muted">
            {h.modesBlurb}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {h.modes.map((m, i) => (
            <article key={i} className="card card-pad">
              <span className="numeral">№{String(i + 1).padStart(2, "0")}</span>
              <h3 className="font-display mt-3 text-[24px] leading-tight">{m.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed text-muted">{m.body}</p>
            </article>
          ))}
        </div>
      </section>

      <hr className="rule" />

      {/* Two halves of a recipe */}
      <section className="shell py-14 md:py-20">
        <div className="grid gap-10 md:grid-cols-2 md:gap-16">
          <div>
            <p className="eyebrow mb-3">
              <span className="numeral">№04</span> {h.ingredientsEyebrow}
            </p>
            <h2 className="font-display text-[28px] leading-tight md:text-[34px]">
              {h.ingredientsTitle}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {h.ingredientsBody1}
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {h.ingredientsBody2}
            </p>
          </div>

          <div>
            <p className="eyebrow mb-3">
              <span className="numeral">№05</span> {h.methodEyebrow}
            </p>
            <h2 className="font-display text-[28px] leading-tight md:text-[34px]">
              {h.methodTitle}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {h.methodBody1}
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {h.methodBody2}
            </p>
          </div>
        </div>
      </section>

      <hr className="rule" />

      {/* Conversions */}
      <section className="shell py-14 md:py-20">
        <div className="card card-pad flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-[520px]">
            <p className="eyebrow mb-3">
              <span className="numeral">№06</span> {h.referenceEyebrow}
            </p>
            <h2 className="font-display text-[28px] leading-tight md:text-[34px]">
              {h.referenceTitle}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-2">
              {h.referenceBody}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/info" className="btn btn-primary">
              {h.tables}
            </Link>
            <Link href="/convert" className="btn btn-outline">
              {h.converter}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
