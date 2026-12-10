import Link from "next/link";
import type { Metadata } from "next";
import { convert } from "@/lib/units";
import { formatAmount } from "@/lib/format";
import { localizeNumbers } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.info.metaTitle, description: t.info.metaDescription };
}

/** The numeric columns; the words beside them come from the dictionary. */
const SPOON_METRIC: [string, string][] = [
  ["4.93 ml", "—"],
  ["14.79 ml", "½ fl oz"],
  ["59.1 ml", "2 fl oz"],
  ["78.9 ml", "2.7 fl oz"],
  ["118.3 ml", "4 fl oz"],
  ["157.7 ml", "5.3 fl oz"],
  ["177.4 ml", "6 fl oz"],
  ["236.6 ml", "8 fl oz"],
  ["473.2 ml", "16 fl oz"],
  ["946.4 ml", "32 fl oz"],
  ["3.785 L", "128 fl oz"],
];

const REGIONAL: [string, string, string][] = [
  ["4.93 ml", "5 ml", "5 ml"],
  ["14.79 ml", "15 ml", "20 ml"],
  ["236.6 ml", "250 ml", "250 ml"],
];

const WEIGHTS: [string, string][] = [
  ["1 oz", "28.35 g"],
  ["4 oz", "113.4 g"],
  ["8 oz", "226.8 g"],
  ["1 lb (16 oz)", "453.6 g"],
  ["100 g", "3.53 oz"],
  ["250 g", "8.82 oz"],
  ["500 g", "1 lb 1.6 oz"],
  ["1 kg", "2 lb 3.3 oz"],
];

const OVEN: [string, string, string][] = [
  ["¼", "110 °C", "225 °F"],
  ["½", "120 °C", "250 °F"],
  ["1", "140 °C", "275 °F"],
  ["2", "150 °C", "300 °F"],
  ["3", "160 °C", "325 °F"],
  ["4", "180 °C", "350 °F"],
  ["5", "190 °C", "375 °F"],
  ["6", "200 °C", "400 °F"],
  ["7", "220 °C", "425 °F"],
  ["8", "230 °C", "450 °F"],
  ["9", "240 °C", "475 °F"],
];

/** Names resolved against the density table in `src/lib/units.ts`. */
const CUP_WEIGHTS: (keyof Messages["info"]["cups"]["names"])[] = [
  "all-purpose flour",
  "bread flour",
  "whole wheat flour",
  "semolina",
  "cornstarch",
  "granulated sugar",
  "brown sugar",
  "icing sugar",
  "cocoa powder",
  "butter",
  "oil",
  "milk",
  "water",
  "honey",
  "rice",
  "oats",
  "chocolate chips",
  "salt",
];

function Section({
  n,
  title,
  blurb,
  children,
}: {
  n: string;
  title: string;
  blurb?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="py-10 md:py-14">
      <p className="eyebrow mb-3">
        <span className="numeral">№{n}</span>
      </p>
      <h2 className="font-display text-[28px] leading-tight md:text-[34px]">{title}</h2>
      {blurb && <p className="mt-2 max-w-[620px] text-[14.5px] leading-relaxed text-muted">{blurb}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default async function InfoPage() {
  const { t, locale } = await getI18n();
  const i = t.info;
  const n = (text: string) => localizeNumbers(text, locale);

  return (
    <div className="shell max-w-[900px] py-12 md:py-16">
      <p className="eyebrow mb-3">
        <span className="numeral">№</span> {i.eyebrow}
      </p>
      <h1 className="font-display text-[36px] leading-tight md:text-[50px]">{i.title}</h1>
      <p className="mt-3 max-w-[580px] text-[15.5px] leading-relaxed text-ink-2">
        {i.intro}
      </p>

      <hr className="rule mt-10" />

      <Section n="01" title={i.spoons.title} blurb={i.spoons.blurb}>
        <div className="card scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingTop: 14 }}>{i.spoons.measure}</th>
                <th style={{ paddingTop: 14 }}>{i.spoons.equals}</th>
                <th style={{ paddingTop: 14 }}>{i.spoons.metric}</th>
                <th style={{ paddingTop: 14 }}>{i.spoons.floz}</th>
              </tr>
            </thead>
            <tbody>
              {i.spoons.rows.map(([measure, equals], index) => (
                <tr key={measure}>
                  <td className="font-medium whitespace-nowrap">{measure}</td>
                  <td className="tnum text-ink-2 whitespace-nowrap">{equals}</td>
                  <td className="tnum text-ink-2 whitespace-nowrap">{n(SPOON_METRIC[index][0])}</td>
                  <td className="tnum text-muted whitespace-nowrap">{n(SPOON_METRIC[index][1])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <hr className="rule" />

      <Section n="02" title={i.regional.title} blurb={i.regional.blurb}>
        <div className="card scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingTop: 14 }}>{i.regional.measure}</th>
                <th style={{ paddingTop: 14 }}>{i.regional.us}</th>
                <th style={{ paddingTop: 14 }}>{i.regional.metricUk}</th>
                <th style={{ paddingTop: 14 }}>{i.regional.australia}</th>
              </tr>
            </thead>
            <tbody>
              {REGIONAL.map((row, index) => (
                <tr key={index}>
                  <td className="font-medium">{i.regional.rows[index]}</td>
                  <td className="tnum text-ink-2">{n(row[0])}</td>
                  <td className="tnum text-ink-2">{n(row[1])}</td>
                  <td className="tnum text-ink-2">{n(row[2])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-muted">
          {i.regional.note}
        </p>
      </Section>

      <hr className="rule" />

      <Section n="03" title={i.weights.title} blurb={i.weights.blurb}>
        <div className="card scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingTop: 14 }}>{i.weights.from}</th>
                <th style={{ paddingTop: 14 }}>{i.weights.to}</th>
              </tr>
            </thead>
            <tbody>
              {WEIGHTS.map((row) => (
                <tr key={row[0]}>
                  <td className="font-medium tnum">{n(row[0])}</td>
                  <td className="tnum text-ink-2">{n(row[1])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <hr className="rule" />

      <Section n="04" title={i.cups.title} blurb={i.cups.blurb}>
        <div className="card scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingTop: 14 }}>{i.cups.ingredient}</th>
                <th style={{ paddingTop: 14 }} className="text-right">
                  {i.cups.cup}
                </th>
                <th style={{ paddingTop: 14 }} className="text-right">
                  {i.cups.tbsp}
                </th>
                <th style={{ paddingTop: 14 }} className="text-right">
                  {i.cups.tsp}
                </th>
              </tr>
            </thead>
            <tbody>
              {CUP_WEIGHTS.map((name) => {
                const cup = convert(1, "cup", "g", { ingredient: name });
                const tbsp = convert(1, "tbsp", "g", { ingredient: name });
                const tsp = convert(1, "tsp", "g", { ingredient: name });
                return (
                  <tr key={name}>
                    <td className="font-medium">{i.cups.names[name]}</td>
                    <td className="text-right tnum text-ink-2">{n(formatAmount(cup, "g"))} g</td>
                    <td className="text-right tnum text-ink-2">{n(formatAmount(tbsp, "g"))} g</td>
                    <td className="text-right tnum text-muted">{n(formatAmount(tsp, "g"))} g</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          {i.cups.note}
        </p>
      </Section>

      <hr className="rule" />

      <Section n="05" title={i.oven.title} blurb={i.oven.blurb}>
        <div className="card scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingTop: 14 }}>{i.oven.gasMark}</th>
                <th style={{ paddingTop: 14 }}>{i.oven.conventional}</th>
                <th style={{ paddingTop: 14 }}>{i.oven.fahrenheit}</th>
                <th style={{ paddingTop: 14 }}>{i.oven.description}</th>
              </tr>
            </thead>
            <tbody>
              {OVEN.map((row, index) => (
                <tr key={row[2]}>
                  <td className="font-medium tnum">{row[0]}</td>
                  <td className="tnum text-ink-2">{row[1]}</td>
                  <td className="tnum text-ink-2">{row[2]}</td>
                  <td className="text-muted">{i.oven.words[index]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[13px] text-muted">
          °C = (°F − 32) × 5⁄9 &nbsp;·&nbsp; °F = °C × 9⁄5 + 32
        </p>
      </Section>

      <hr className="rule" />

      <Section n="06" title={i.odds.title} blurb={i.odds.blurb}>
        <div className="card scroll-x">
          <table className="table">
            <tbody>
              {i.odds.rows.map((row) => (
                <tr key={row[0]}>
                  <td className="font-medium">{row[0]}</td>
                  <td className="text-ink-2">{row[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <hr className="rule" />

      <Section n="07" title={i.bakers.title} blurb={i.bakers.blurb}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card card-pad">
            <p className="text-[14.5px] leading-[1.7] text-ink-2">
              {i.bakers.p1}
            </p>
            <p className="mt-3 text-[14.5px] leading-[1.7] text-ink-2">
              {i.bakers.p2a} <strong className="text-ink">{i.bakers.p2b}</strong>
              {locale === "de" ? "" : " "}
              {i.bakers.p2c}
            </p>
          </div>
          <div className="card card-pad">
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">
              {i.bakers.typical}
            </p>
            <table className="table mt-3">
              <tbody>
                {i.bakers.rows.map(([a, b]) => (
                  <tr key={a}>
                    <td className="font-medium">{a}</td>
                    <td className="text-right tnum text-ink-2">{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <div className="card card-pad mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[15px] text-ink-2">{i.oneOff}</p>
        <Link href="/convert" className="btn btn-accent">
          {i.openConverter}
        </Link>
      </div>
    </div>
  );
}
