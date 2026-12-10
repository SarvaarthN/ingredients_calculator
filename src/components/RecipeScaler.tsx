"use client";

import { useMemo, useState } from "react";
import { UnitSelect } from "./UnitSelect";
import {
  formatAmount as baseFormatAmount,
  formatFactor as baseFormatFactor,
  formatGrams as baseFormatGrams,
  parseAmount,
  quantityToInput,
} from "@/lib/format";
import { localizeNumbers } from "@/lib/i18n";
import {
  applyFactor,
  baseIngredient,
  bulkDisplayUnits,
  factorByBaseIngredient,
  factorByServings,
  factorByYield,
  recipeTotalGrams,
} from "@/lib/scale";
import { BULK_UNIT_GROUPS, convert, unitLabel as baseUnitLabel, unitName, type UnitKind } from "@/lib/units";
import type { Recipe, ScaleMode } from "@/lib/types";
import type { ScaleErrorCode } from "@/lib/scale";
import { useI18n } from "./I18nProvider";

const MODES: ScaleMode[] = ["servings", "base", "yield"];

export function RecipeScaler({ recipe }: { recipe: Recipe }) {
  const { t, locale } = useI18n();
  const s = t.scaler;
  const unitLabel = (id: string) => baseUnitLabel(id, locale);
  // Numbers in the reader's style: 1.5 in English, 1,5 in German.
  const formatAmount = (...args: Parameters<typeof baseFormatAmount>) =>
    localizeNumbers(baseFormatAmount(...args), locale);
  const formatGrams = (grams: number | null) => localizeNumbers(baseFormatGrams(grams), locale);
  const formatFactor = (factor: number) => localizeNumbers(baseFormatFactor(factor), locale);
  const groupTitle = (kind: UnitKind) =>
    kind === "mass" ? t.units.weight : kind === "volume" ? t.units.volume : t.units.count;

  const base = baseIngredient(recipe);
  const originalTotal = useMemo(() => recipeTotalGrams(recipe), [recipe]);

  const [mode, setMode] = useState<ScaleMode>("servings");

  // §01
  const [targetServings, setTargetServings] = useState(String(recipe.servings));

  // §02
  const [baseId, setBaseId] = useState(base?.id ?? recipe.ingredients[0]?.id ?? "");
  const selectedBase = recipe.ingredients.find((i) => i.id === baseId) ?? base;
  const [baseQty, setBaseQty] = useState(quantityToInput(selectedBase?.quantity ?? null));
  const [baseUnit, setBaseUnit] = useState(selectedBase?.unit ?? "g");

  // §03
  const [yieldQty, setYieldQty] = useState(
    originalTotal.grams === null ? "" : quantityToInput(Math.round(originalTotal.grams)),
  );
  const [yieldUnit, setYieldUnit] = useState("g");

  // Per-row unit overrides in the results table, and the whole-column control
  // above it. "custom" means individual rows have been changed since the last
  // bulk choice, so no single unit describes the column any more.
  const [displayUnits, setDisplayUnits] = useState<Record<string, string>>({});
  const [bulkUnit, setBulkUnit] = useState("");

  /** Re-display every ingredient in `target` at once. */
  function applyBulkUnit(target: string) {
    setBulkUnit(target);
    setDisplayUnits(bulkDisplayUnits(recipe, target).units);
  }

  /** A single row overridden by hand — no one unit describes the column now. */
  function setRowUnit(id: string, unit: string) {
    setDisplayUnits((prev) => ({ ...prev, [id]: unit }));
    setBulkUnit("custom");
  }

  const bulkKeptOriginal = useMemo(
    () => (bulkUnit === "custom" ? [] : bulkDisplayUnits(recipe, bulkUnit).keptOriginal),
    [bulkUnit, recipe],
  );

  const { factor, code } = useMemo((): { factor: number | null; code?: ScaleErrorCode | "noServings" } => {
    if (mode === "servings") {
      const target = parseAmount(targetServings);
      if (target === null || target <= 0) return { factor: null };
      const f = factorByServings(recipe, target);
      return f === null ? { factor: null, code: "noServings" } : { factor: f };
    }

    if (mode === "base") {
      const qty = parseAmount(baseQty);
      if (qty === null) return { factor: null };
      const res = factorByBaseIngredient(recipe, baseId, qty, baseUnit);
      return { factor: res.factor, code: res.code };
    }

    const qty = parseAmount(yieldQty);
    if (qty === null) return { factor: null };
    const res = factorByYield(recipe, qty, yieldUnit);
    return { factor: res.factor, code: res.code };
  }, [mode, targetServings, baseQty, baseUnit, baseId, yieldQty, yieldUnit, recipe]);

  const baseName = recipe.ingredients.find((i) => i.id === baseId)?.name ?? "";
  const error = !code
    ? null
    : code === "noFixedQty"
      ? s.errors.noFixedQty(baseName)
      : code === "cannotConvert"
        ? s.errors.cannotConvert(baseName)
        : s.errors[code];

  const result = useMemo(
    () => applyFactor(recipe, factor ?? 1, displayUnits),
    [recipe, factor, displayUnits],
  );

  const showing = factor !== null;
  const scaledServings = factor === null ? null : recipe.servings * factor;
  // On paper, an unscaled recipe needs one quantity column, not two identical ones.
  const unscaled = factor === null || Math.abs(factor - 1) < 1e-9;
  const printHideOriginal = unscaled ? "print-hide" : "";

  function switchBaseIngredient(id: string) {
    setBaseId(id);
    const ing = recipe.ingredients.find((i) => i.id === id);
    setBaseUnit(ing?.unit ?? "g");
    setBaseQty(quantityToInput(ing?.quantity ?? null));
  }

  function reset() {
    setTargetServings(String(recipe.servings));
    switchBaseIngredient(base?.id ?? recipe.ingredients[0]?.id ?? "");
    setYieldQty(originalTotal.grams === null ? "" : quantityToInput(Math.round(originalTotal.grams)));
    setYieldUnit("g");
    setDisplayUnits({});
    setBulkUnit("");
  }

  return (
    <div className="flex flex-col gap-8">
      {/* ── Mode picker ───────────────────────────────────────────────────── */}
      <section className="no-print">
        <p className="eyebrow mb-4">
          <span className="numeral">№</span> {s.scaleIt}
        </p>
        <div className="tabs" role="tablist" aria-label={s.modeLabel}>
          {MODES.map((tab, i) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={mode === tab}
              className="tab"
              onClick={() => setMode(tab)}
            >
              <span className="numeral">№{String(i + 1).padStart(2, "0")}</span>
              <span className="tab-title">{s.tabs[tab].title}</span>
              <span className="tab-sub">{s.tabs[tab].sub}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ── Controls for the active mode ──────────────────────────────────── */}
      <section className="card card-pad no-print">
        {mode === "servings" && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <label className="label" htmlFor="target-servings">
                  {s.cookingFor(recipe.servingLabel)}
                </label>
                <input
                  id="target-servings"
                  className="input tnum max-w-[220px]"
                  inputMode="decimal"
                  value={targetServings}
                  onChange={(e) => setTargetServings(e.target.value)}
                  placeholder={String(recipe.servings)}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[0.5, 2, 3].map((mult) => (
                  <button
                    key={mult}
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setTargetServings(quantityToInput(recipe.servings * mult))}
                  >
                    ×{mult}
                  </button>
                ))}
                <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
                  {s.reset}
                </button>
              </div>
            </div>
            <p className="text-[13.5px] text-muted">
              {s.writtenFor}{" "}
              <strong className="text-ink-2 tnum">
                {recipe.servings} {recipe.servingLabel}
              </strong>
              {s.movesInProportion}
            </p>
          </div>
        )}

        {mode === "base" && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-[1.4fr_100px_1fr]">
              <div>
                <label className="label" htmlFor="base-ingredient">
                  {s.baseIngredient}
                </label>
                <select
                  id="base-ingredient"
                  className="select"
                  value={baseId}
                  onChange={(e) => switchBaseIngredient(e.target.value)}
                >
                  {recipe.ingredients.map((ing) => (
                    <option key={ing.id} value={ing.id} disabled={ing.quantity === null}>
                      {ing.name}
                      {ing.isBase ? s.markedBase : ""}
                      {ing.quantity === null ? s.noFixedQty : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="base-qty">
                  {s.youHave}
                </label>
                <input
                  id="base-qty"
                  className="input tnum"
                  inputMode="decimal"
                  value={baseQty}
                  onChange={(e) => setBaseQty(e.target.value)}
                  placeholder="500"
                />
              </div>
              <div>
                <label className="label" htmlFor="base-unit">
                  {s.unit}
                </label>
                <UnitSelect id="base-unit" value={baseUnit} onChange={setBaseUnit} />
              </div>
            </div>
            <p className="text-[13.5px] text-muted">
              {selectedBase && selectedBase.quantity !== null ? (
                <>
                  {s.recipeAsks}{" "}
                  <strong className="text-ink-2 tnum">
                    {formatAmount(selectedBase.quantity, selectedBase.unit)}{" "}
                    {unitLabel(selectedBase.unit)}
                  </strong>{" "}
                  {s.of(selectedBase.name)}
                </>
              ) : (
                s.pickFixed
              )}
            </p>
          </div>
        )}

        {mode === "yield" && (
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-[140px_1fr_auto] sm:items-end">
              <div>
                <label className="label" htmlFor="yield-qty">
                  {s.outputNeeded}
                </label>
                <input
                  id="yield-qty"
                  className="input tnum"
                  inputMode="decimal"
                  value={yieldQty}
                  onChange={(e) => setYieldQty(e.target.value)}
                  placeholder="1000"
                />
              </div>
              <div>
                <label className="label" htmlFor="yield-unit">
                  {s.unit}
                </label>
                <UnitSelect id="yield-unit" value={yieldUnit} onChange={setYieldUnit} />
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
                {s.reset}
              </button>
            </div>
            <p className="text-[13.5px] leading-relaxed text-muted">
              {originalTotal.grams !== null ? (
                <>
                  {s.addsUpTo}{" "}
                  <strong className="text-ink-2 tnum">{formatGrams(originalTotal.grams)}</strong>{" "}
                  {s.beforeCooking}{" "}
                  {originalTotal.unweighable.length > 0 && (
                    <>{s.leftOut(originalTotal.unweighable.join(", "), originalTotal.unweighable.length)} </>
                  )}
                  {s.losses}
                </>
              ) : (
                s.noWeighable
              )}
            </p>
          </div>
        )}

        {error && <p className="notice notice-error mt-4">{error}</p>}
      </section>

      {/* ── Result ────────────────────────────────────────────────────────── */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="eyebrow">
            <span className="numeral">№</span> <span className="no-print">{s.yourQuantities}</span>
            <span className="print-only">{s.ingredients}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {showing && (
              <span className={`chip chip-accent tnum ${printHideOriginal}`}>{s.scaleChip(formatFactor(result.factor))}</span>
            )}
            {showing && scaledServings !== null && (
              <span className="chip tnum">
                {formatAmount(scaledServings, "")} {recipe.servingLabel}
              </span>
            )}
            {showing && result.totalGrams !== null && (
              <span className="chip tnum">{s.total(formatGrams(result.totalGrams))}</span>
            )}
            <label className="flex items-center gap-2 no-print">
              <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted whitespace-nowrap">
                {s.showAllIn}
              </span>
              <select
                className="select text-[13px] py-1.5 w-[150px]"
                value={bulkUnit}
                onChange={(e) => applyBulkUnit(e.target.value)}
              >
                <option value="">{s.originalUnits}</option>
                {bulkUnit === "custom" && (
                  <option value="custom" disabled>
                    {s.mixed}
                  </option>
                )}
                {BULK_UNIT_GROUPS.map((group) => (
                  <optgroup key={group.kind} label={groupTitle(group.kind)}>
                    {group.units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unitName(unit, locale)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          </div>
        </div>

        {bulkKeptOriginal.length > 0 && (
          <p className="mb-3 text-[13px] text-muted no-print">
            {s.keptOriginal(bulkKeptOriginal.join(", "), bulkKeptOriginal.length)}
          </p>
        )}

        <div className="card scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th style={{ paddingTop: 14 }}>{s.colIngredient}</th>
                <th style={{ paddingTop: 14 }} className={`text-right whitespace-nowrap ${printHideOriginal}`}>
                  {s.colAsWritten}
                </th>
                <th style={{ paddingTop: 14 }} className="text-right whitespace-nowrap">
                  {unscaled ? (
                    <>
                      <span className="no-print">{s.colScaled}</span>
                      <span className="print-only">{s.colQuantity}</span>
                    </>
                  ) : (
                    s.colScaled
                  )}
                </th>
                <th style={{ paddingTop: 14 }} className="no-print w-[150px]">
                  {s.colShowIn}
                </th>
              </tr>
            </thead>
            <tbody>
              {result.ingredients.map((ing) => {
                const toTaste = ing.quantity === null;
                const unconvertible = !toTaste && ing.displayValue === null;

                return (
                  <tr key={ing.id}>
                    <td>
                      <span className="font-medium">{ing.name}</span>
                      {ing.isBase && <span className="chip chip-accent ml-2 align-middle">{s.base}</span>}
                      {ing.note && (
                        <span className="block text-[13px] leading-snug text-muted">{ing.note}</span>
                      )}
                    </td>

                    <td className={`text-right tnum whitespace-nowrap text-muted ${printHideOriginal}`}>
                      {toTaste ? "—" : `${formatAmount(ing.quantity, ing.unit)} ${unitLabel(ing.unit)}`}
                    </td>

                    <td className="text-right tnum whitespace-nowrap">
                      {toTaste ? (
                        <span className="text-muted italic">{s.asPerTaste}</span>
                      ) : !showing ? (
                        <span className="text-muted">—</span>
                      ) : unconvertible ? (
                        <span className="text-muted" title={s.noRelation}>
                          n/a
                        </span>
                      ) : (
                        <strong className="text-[15.5px]">
                          {formatAmount(ing.displayValue, ing.displayUnit)}{" "}
                          <span className="font-normal text-ink-2">{unitLabel(ing.displayUnit)}</span>
                        </strong>
                      )}
                    </td>

                    <td className="no-print">
                      {!toTaste && (
                        <UnitSelect
                          value={ing.displayUnit}
                          ariaLabel={s.displayUnitFor(ing.name)}
                          className="select text-[13px] py-1.5"
                          onChange={(unit) => setRowUnit(ing.id, unit)}
                        />
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {showing && result.unweighable.length > 0 && (
          <p className="mt-3 text-[13px] text-muted">
            {s.excludes(result.unweighable.join(", "))}
          </p>
        )}

        {mode === "yield" && showing && originalTotal.grams !== null && (
          <p className="mt-3 text-[13px] text-muted">
            {s.asWrittenArrow(formatGrams(originalTotal.grams))}{" "}
            {(() => {
              const target = parseAmount(yieldQty);
              const grams = target === null ? null : convert(target, yieldUnit, "g", { ingredient: recipe.name });
              return formatGrams(grams);
            })()}{" "}
            {s.requested}
          </p>
        )}
      </section>
    </div>
  );
}
