"use client";

import { useMemo, useState } from "react";
import { UnitSelect } from "./UnitSelect";
import { formatAmount as baseFormatAmount, parseAmount } from "@/lib/format";
import { localizeNumbers } from "@/lib/i18n";
import { convert, densityFor, getUnit, unitLabel as baseUnitLabel } from "@/lib/units";
import { useI18n } from "./I18nProvider";

const QUICK: { from: string; to: string }[] = [
  { from: "tsp", to: "ml" },
  { from: "tbsp", to: "ml" },
  { from: "cup", to: "ml" },
  { from: "oz", to: "g" },
  { from: "lb", to: "g" },
  { from: "cup", to: "g" },
];

export function UnitConverter() {
  const { t, locale } = useI18n();
  const c = t.converter;
  const unitLabel = (id: string) => baseUnitLabel(id, locale);
  const formatAmount = (...args: Parameters<typeof baseFormatAmount>) =>
    localizeNumbers(baseFormatAmount(...args), locale);
  const [amount, setAmount] = useState("1");
  const [from, setFrom] = useState("cup");
  const [to, setTo] = useState("g");
  const [ingredient, setIngredient] = useState("");

  const parsed = parseAmount(amount);
  const density = densityFor(ingredient);

  const crossesKinds = useMemo(() => {
    const a = getUnit(from)?.kind;
    const b = getUnit(to)?.kind;
    return a && b && a !== b && a !== "count" && b !== "count";
  }, [from, to]);

  const result = parsed === null ? null : convert(parsed, from, to, { ingredient });

  function swap() {
    setFrom(to);
    setTo(from);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="card card-pad">
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto_1fr] sm:items-end">
          <div>
            <label className="label" htmlFor="conv-amount">
              {c.amount}
            </label>
            <input
              id="conv-amount"
              className="input tnum"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1 1/2"
            />
          </div>

          <div>
            <label className="label" htmlFor="conv-from">
              {c.from}
            </label>
            <UnitSelect id="conv-from" value={from} onChange={setFrom} />
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm mb-0.5"
            onClick={swap}
            aria-label={c.swap}
            title={c.swap}
          >
            ⇄
          </button>

          <div>
            <label className="label" htmlFor="conv-to">
              {c.to}
            </label>
            <UnitSelect id="conv-to" value={to} onChange={setTo} />
          </div>
        </div>

        {crossesKinds && (
          <div className="mt-4">
            <label className="label" htmlFor="conv-ingredient">
              {c.ingredient}{" "}
              <span className="normal-case font-normal tracking-normal">{c.densityNote}</span>
            </label>
            <input
              id="conv-ingredient"
              className="input"
              value={ingredient}
              onChange={(e) => setIngredient(e.target.value)}
              placeholder={c.ingredientPlaceholder}
              list="density-ingredients"
            />
            <datalist id="density-ingredients">
              {c.suggestions.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            <p className="mt-2 text-[13px] text-muted">
              {density.matched ? c.using(density.matched, density.value) : c.noMatch}
            </p>
          </div>
        )}

        <div className="mt-6 border-t border-line pt-6">
          {result === null ? (
            <p className="text-[15px] text-muted">
              {parsed === null
                ? c.enterAmount
                : c.cannot(unitLabel(from) || c.counts, unitLabel(to) || c.counts)}
            </p>
          ) : (
            <p className="font-display text-[30px] leading-tight tnum md:text-[38px]">
              {formatAmount(parsed, from)} {unitLabel(from)}{" "}
              <span className="text-muted">=</span>{" "}
              <span className="text-accent">
                {formatAmount(result, to)} {unitLabel(to)}
              </span>
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button
            key={`${q.from}-${q.to}`}
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setFrom(q.from);
              setTo(q.to);
            }}
          >
            {unitLabel(q.from)} → {unitLabel(q.to)}
          </button>
        ))}
      </div>
    </div>
  );
}
