"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMemo, useState } from "react";
import { UnitSelect } from "./UnitSelect";
import { parseAmount, quantityToInput } from "@/lib/format";
import type { Recipe, Visibility } from "@/lib/types";
import { COURSES, CUISINES_BY_GROUP, isCourse, isCuisine, type Course, type Cuisine } from "@/lib/labels";
import { useI18n } from "./I18nProvider";

interface Row {
  key: string;
  id?: string;
  name: string;
  quantity: string;
  unit: string;
  note: string;
}

let counter = 0;
const nextKey = () => `row-${counter++}`;

function emptyRow(): Row {
  return { key: nextKey(), name: "", quantity: "", unit: "g", note: "" };
}

function rowsFrom(recipe: Recipe): Row[] {
  return recipe.ingredients.map((ing) => ({
    key: nextKey(),
    id: ing.id,
    name: ing.name,
    quantity: quantityToInput(ing.quantity),
    unit: ing.unit,
    note: ing.note ?? "",
  }));
}

export function RecipeForm({
  recipe,
  adminEditingFor,
}: {
  recipe?: Recipe;
  /** Set when an admin edits someone else's public recipe: the owner's name. Visibility stays theirs. */
  adminEditingFor?: string;
}) {
  const { t } = useI18n();
  const f = t.form;
  const router = useRouter();
  const editing = Boolean(recipe);
  const canChangeVisibility = adminEditingFor === undefined;

  const [name, setName] = useState(recipe?.name ?? "");
  const [description, setDescription] = useState(recipe?.description ?? "");
  const [servings, setServings] = useState(recipe ? String(recipe.servings) : "4");
  const [servingLabel, setServingLabel] = useState(recipe?.servingLabel ?? f.defaultServingLabel);
  const [rows, setRows] = useState<Row[]>(() =>
    recipe ? rowsFrom(recipe) : [emptyRow(), emptyRow(), emptyRow()],
  );
  const [baseKey, setBaseKey] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>(() =>
    recipe && recipe.steps.length > 0 ? [...recipe.steps] : [""],
  );
  const [visibility, setVisibility] = useState<Visibility>(recipe?.visibility ?? "private");
  const [cuisine, setCuisine] = useState<Cuisine | "">(recipe?.cuisine ?? "");
  const [course, setCourse] = useState<Course | "">(recipe?.course ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Resolve the base row once, from the recipe if we have not been told otherwise.
  const resolvedBaseKey = useMemo(() => {
    if (baseKey && rows.some((r) => r.key === baseKey)) return baseKey;
    if (recipe) {
      const baseId = recipe.ingredients.find((i) => i.isBase)?.id;
      const match = rows.find((r) => r.id && r.id === baseId);
      if (match) return match.key;
    }
    return rows.find((r) => r.name.trim() && parseAmount(r.quantity) !== null)?.key ?? null;
  }, [baseKey, rows, recipe]);

  function updateRow(key: string, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function addRow() {
    setRows((prev) => [...prev, emptyRow()]);
  }

  function removeRow(key: string) {
    setRows((prev) => (prev.length === 1 ? prev : prev.filter((r) => r.key !== key)));
  }

  function moveRow(index: number, delta: number) {
    setRows((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  function updateStep(index: number, value: string) {
    setSteps((prev) => prev.map((s, i) => (i === index ? value : s)));
  }

  function moveStep(index: number, delta: number) {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const filled = rows.filter((r) => r.name.trim());
    if (filled.length === 0) {
      setError(f.errNoIngredient);
      return;
    }

    const servingsValue = parseAmount(servings);
    if (servingsValue === null || servingsValue <= 0) {
      setError(f.errServings);
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      servings: servingsValue,
      servingLabel: servingLabel.trim() || f.defaultServingLabel,
      ingredients: filled.map((r) => ({
        id: r.id,
        name: r.name.trim(),
        quantity: parseAmount(r.quantity),
        unit: r.unit,
        note: r.note.trim(),
        isBase: r.key === resolvedBaseKey,
      })),
      steps: steps.map((s) => s.trim()).filter(Boolean),
      ...(canChangeVisibility ? { visibility } : {}),
      cuisine: isCuisine(cuisine) ? cuisine : undefined,
      course: isCourse(course) ? course : undefined,
    };

    if (!payload.name) {
      setError(f.errName);
      return;
    }

    if (!payload.cuisine || !payload.course) {
      setError(f.errLabels);
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(editing ? `/api/recipes/${recipe!.id}` : "/api/recipes", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? f.errSave);
        setBusy(false);
        return;
      }

      router.push(`/recipes/${data.recipe.id}`);
      router.refresh();
    } catch {
      setError(t.common.networkError);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-8">
      {/* ── The recipe itself ─────────────────────────────────────────────── */}
      <section className="card card-pad">
        <p className="eyebrow mb-4">
          <span className="numeral">№01</span> {f.sectionRecipe}
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="recipe-name">
              {f.name}
            </label>
            <input
              id="recipe-name"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={f.namePlaceholder}
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="recipe-description">
              {f.note} <span className="normal-case font-normal tracking-normal">{f.optional}</span>
            </label>
            <input
              id="recipe-description"
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={f.notePlaceholder}
            />
          </div>

          <div>
            <label className="label" htmlFor="recipe-servings">
              {f.feeds}
            </label>
            <input
              id="recipe-servings"
              className="input tnum"
              inputMode="decimal"
              value={servings}
              onChange={(e) => setServings(e.target.value)}
              placeholder="4"
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="recipe-serving-label">
              {f.countedIn}
            </label>
            <input
              id="recipe-serving-label"
              className="input"
              value={servingLabel}
              onChange={(e) => setServingLabel(e.target.value)}
              placeholder={f.defaultServingLabel}
              list="serving-labels"
            />
            <datalist id="serving-labels">
              {f.servingLabels.map((label) => (
                <option key={label} value={label} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="label" htmlFor="recipe-cuisine">
              {t.labels.cuisine}
            </label>
            <select
              id="recipe-cuisine"
              className="select w-full"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value as Cuisine | "")}
              required
            >
              <option value="" disabled>
                {t.labels.chooseCuisine}
              </option>
              {CUISINES_BY_GROUP.map(({ group, cuisines }) => (
                <optgroup key={group} label={t.labels.groups[group]}>
                  {cuisines.map((c) => (
                    <option key={c} value={c}>
                      {t.labels.cuisines[c]}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="recipe-course">
              {t.labels.course}
            </label>
            <select
              id="recipe-course"
              className="select w-full"
              value={course}
              onChange={(e) => setCourse(e.target.value as Course | "")}
              required
            >
              <option value="" disabled>
                {t.labels.chooseCourse}
              </option>
              {COURSES.map((c) => (
                <option key={c} value={c}>
                  {t.labels.courses[c]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-3 text-[13px] leading-relaxed text-muted">
          {f.anchorHint(servings || "…", servingLabel || f.defaultServingLabel)}
        </p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{t.labels.groupHint}</p>

        {!canChangeVisibility ? (
          <p className="notice mt-6">{f.adminEditing(adminEditingFor || t.common.aCook)}</p>
        ) : (
        <fieldset className="mt-6">
          <legend className="label">{f.whoCanSee}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                { value: "private", title: f.privateTitle, sub: f.privateSub },
                { value: "public", title: f.publicTitle, sub: f.publicSub },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className={`panel-quiet flex cursor-pointer items-start gap-3 px-4 py-3 ${
                  visibility === option.value ? "ring-2 ring-[var(--accent)]" : ""
                }`}
              >
                <input
                  type="radio"
                  name="visibility"
                  value={option.value}
                  checked={visibility === option.value}
                  onChange={() => setVisibility(option.value)}
                  className="mt-1 accent-[var(--accent)]"
                />
                <span>
                  <span className="block text-[14.5px] font-medium">{option.title}</span>
                  <span className="block text-[13px] text-muted">{option.sub}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        )}
      </section>

      {/* ── Ingredients ───────────────────────────────────────────────────── */}
      <section className="card card-pad">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <p className="eyebrow">
            <span className="numeral">№02</span> {f.sectionIngredients}
          </p>
          <button type="button" className="btn btn-outline btn-sm" onClick={addRow}>
            {f.addIngredient}
          </button>
        </div>

        <p className="mb-5 text-[13.5px] leading-relaxed text-muted">
          {f.ingredientsHint1} <strong className="text-ink-2">{f.baseIngredient}</strong>
          {f.ingredientsHint2}
        </p>

        <div className="flex flex-col gap-3">
          {rows.map((row, index) => (
            <div
              key={row.key}
              className="panel-quiet grid gap-3 p-3 sm:grid-cols-[auto_1fr_92px_150px_auto] sm:items-center"
            >
              <label
                className="flex items-center gap-2 text-[12px] text-muted sm:flex-col sm:gap-1 sm:text-[10px]"
                title={f.baseTitle}
              >
                <input
                  type="radio"
                  name="base-ingredient"
                  className="accent-[var(--accent)]"
                  checked={resolvedBaseKey === row.key}
                  onChange={() => setBaseKey(row.key)}
                />
                <span className="uppercase tracking-[0.08em] font-semibold">{f.base}</span>
              </label>

              <div>
                <input
                  className="input"
                  value={row.name}
                  onChange={(e) => updateRow(row.key, { name: e.target.value })}
                  placeholder={index === 0 ? f.flour : f.ingredient}
                  aria-label={f.ingredientName}
                />
              </div>

              <input
                className="input tnum"
                inputMode="decimal"
                value={row.quantity}
                onChange={(e) => updateRow(row.key, { quantity: e.target.value })}
                placeholder="250"
                aria-label={f.quantity}
              />

              <UnitSelect
                value={row.unit}
                onChange={(unit) => updateRow(row.key, { unit })}
                ariaLabel={f.unit}
              />

              <div className="flex items-center gap-1 justify-end">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => moveRow(index, -1)}
                  disabled={index === 0}
                  aria-label={f.moveUp}
                  title={f.moveUp}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => moveRow(index, 1)}
                  disabled={index === rows.length - 1}
                  aria-label={f.moveDown}
                  title={f.moveDown}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => removeRow(row.key)}
                  disabled={rows.length === 1}
                  aria-label={f.removeIngredient}
                  title={f.remove}
                >
                  ✕
                </button>
              </div>

              <input
                className="input sm:col-start-2 sm:col-span-4"
                value={row.note}
                onChange={(e) => updateRow(row.key, { note: e.target.value })}
                placeholder={f.ingredientNotePlaceholder}
                aria-label={f.ingredientNote}
              />
            </div>
          ))}
        </div>
      </section>

      {/* ── Method ────────────────────────────────────────────────────────── */}
      <section className="card card-pad">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <p className="eyebrow">
            <span className="numeral">№03</span> {f.sectionMethod}
          </p>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setSteps((prev) => [...prev, ""])}
          >
            {f.addStep}
          </button>
        </div>

        <p className="mb-5 text-[13.5px] leading-relaxed text-muted">
          {f.methodHint}
        </p>

        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={index} className="flex items-start gap-3">
              <span className="numeral mt-3 w-7 shrink-0 tnum">
                {String(index + 1).padStart(2, "0")}
              </span>
              <textarea
                className="textarea"
                value={step}
                onChange={(e) => updateStep(index, e.target.value)}
                placeholder={
                  index === 0 ? f.firstStep : f.nextStep
                }
                aria-label={f.step(index + 1)}
              />
              <div className="flex shrink-0 flex-col gap-1">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => moveStep(index, -1)}
                  disabled={index === 0}
                  aria-label={f.moveStepUp}
                  title={f.moveUp}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => moveStep(index, 1)}
                  disabled={index === steps.length - 1}
                  aria-label={f.moveStepDown}
                  title={f.moveDown}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-icon"
                  onClick={() => setSteps((prev) => (prev.length === 1 ? [""] : prev.filter((_, i) => i !== index)))}
                  aria-label={f.removeStep}
                  title={f.remove}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {error && <p className="notice notice-error">{error}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-accent" disabled={busy}>
          {busy ? t.common.saving : editing ? f.saveChanges : f.saveRecipe}
        </button>
        <Link href={editing ? `/recipes/${recipe!.id}` : "/recipes"} className="btn btn-outline">
          {t.common.cancel}
        </Link>
      </div>
    </form>
  );
}
