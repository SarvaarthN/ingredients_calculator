"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DeleteRecipeButton } from "./DeleteRecipeButton";
import { RecipeLabels } from "./RecipeLabels";
import { useI18n } from "./I18nProvider";
import { MESSAGES, localizeNumbers } from "@/lib/i18n";
import {
  COURSES,
  CUISINES_BY_GROUP,
  cuisineGroup,
  isCourse,
  type Course,
  type Cuisine,
  type CuisineGroup,
} from "@/lib/labels";

export interface RecipeSummary {
  id: string;
  name: string;
  description?: string;
  servings: number;
  servingLabel: string;
  ingredientCount: number;
  /** Already formatted, e.g. "1.2 kg"; null when the recipe cannot be weighed. */
  totalWeight: string | null;
  baseName?: string;
  /** Lower-cased ingredient names, for search. */
  ingredientNames: string[];
  createdAt: number;
  updatedAt: number;
  isPublic: boolean;
  /** Set on Explore, where recipes come from other people. */
  authorName?: string;
  cuisine?: Cuisine;
  course?: Course;
  /** The viewer may edit and delete it: their own, or any public one for an admin. */
  canEdit: boolean;
}

type SortKey = "newest" | "oldest" | "az" | "za" | "edited";
const SORT_KEYS: SortKey[] = ["newest", "oldest", "az", "za", "edited"];

const STORAGE_KEY = "recipes.sort";
const collator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

function compare(sort: SortKey) {
  return (a: RecipeSummary, b: RecipeSummary) => {
    switch (sort) {
      case "newest":
        return b.createdAt - a.createdAt;
      case "oldest":
        return a.createdAt - b.createdAt;
      case "az":
        return collator.compare(a.name, b.name);
      case "za":
        return collator.compare(b.name, a.name);
      case "edited":
        return b.updatedAt - a.updatedAt;
    }
  };
}

/** Label words in both languages, so "Italian" and "italienisch" both find an Italian recipe. */
function labelWords(r: RecipeSummary): string[] {
  const group = cuisineGroup(r.cuisine);
  return Object.values(MESSAGES).flatMap((m) => [
    r.cuisine ? m.labels.cuisines[r.cuisine] : "",
    group ? m.labels.groups[group] : "",
    r.course ? m.labels.courses[r.course] : "",
  ]);
}

/** "" for all, "group:asian" for a whole family, or "cuisine:italian" for one cuisine. */
type CuisineFilter = "" | `group:${CuisineGroup}` | `cuisine:${Cuisine}`;

function matchesCuisine(r: RecipeSummary, filter: CuisineFilter): boolean {
  if (!filter) return true;
  const [kind, value] = filter.split(":");
  return kind === "group" ? cuisineGroup(r.cuisine) === value : r.cuisine === value;
}

export function RecipeList({
  recipes,
  variant = "own",
}: {
  recipes: RecipeSummary[];
  /** "own": your recipe book. "public": Explore. Each card's `canEdit` decides edit and delete. */
  variant?: "own" | "public";
}) {
  const { t, locale } = useI18n();
  const l = t.list;
  const own = variant === "own";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [cuisineFilter, setCuisineFilter] = useState<CuisineFilter>("");
  const [courseFilter, setCourseFilter] = useState<Course | "">("");

  // Remember the chosen order for this browser.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as SortKey | null;
      if (saved && SORT_KEYS.includes(saved)) setSort(saved);
    } catch {
      // Storage unavailable; keep the default.
    }
  }, []);

  function changeSort(value: SortKey) {
    setSort(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Ignore.
    }
  }

  function clearFilters() {
    setQuery("");
    setCuisineFilter("");
    setCourseFilter("");
  }

  const filtering = Boolean(query.trim() || cuisineFilter || courseFilter);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = recipes.filter((r) => {
      if (!matchesCuisine(r, cuisineFilter)) return false;
      if (courseFilter && r.course !== courseFilter) return false;
      if (words.length === 0) return true;
      const haystack = [r.name, r.description ?? "", r.authorName ?? "", ...r.ingredientNames, ...labelWords(r)]
        .join(" ")
        .toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
    return [...matches].sort(compare(sort));
  }, [recipes, query, sort, cuisineFilter, courseFilter]);

  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_190px_160px_260px] lg:items-end">
        <div className="sm:col-span-2 lg:col-span-1">
          <label className="label" htmlFor="recipe-search">
            {l.search}
          </label>
          <input
            id="recipe-search"
            type="search"
            className="input"
            placeholder={own ? l.searchOwn : l.searchPublic}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </div>
        <div>
          <label className="label" htmlFor="recipe-cuisine-filter">
            {t.labels.cuisine}
          </label>
          <select
            id="recipe-cuisine-filter"
            className="select w-full"
            value={cuisineFilter}
            onChange={(e) => setCuisineFilter(e.target.value as CuisineFilter)}
          >
            <option value="">{t.labels.allCuisines}</option>
            {CUISINES_BY_GROUP.map(({ group, cuisines }) => (
              <optgroup key={group} label={t.labels.groups[group]}>
                {group !== "indian" && (
                  <option value={`group:${group}`}>{t.labels.allOf(t.labels.groups[group])}</option>
                )}
                {cuisines.map((c) => (
                  <option key={c} value={`cuisine:${c}`}>
                    {t.labels.cuisines[c]}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="recipe-course-filter">
            {t.labels.course}
          </label>
          <select
            id="recipe-course-filter"
            className="select w-full"
            value={courseFilter}
            onChange={(e) => setCourseFilter(isCourse(e.target.value) ? e.target.value : "")}
          >
            <option value="">{t.labels.allCourses}</option>
            {COURSES.map((c) => (
              <option key={c} value={c}>
                {t.labels.courses[c]}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 lg:col-span-1">
          <label className="label" htmlFor="recipe-sort">
            {l.sortBy}
          </label>
          <select
            id="recipe-sort"
            className="select w-full"
            value={sort}
            onChange={(e) => changeSort(e.target.value as SortKey)}
          >
            {SORT_KEYS.map((key) => (
              <option key={key} value={key}>
                {l.sorts[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filtering && (
        <p className="mb-4 text-[13.5px] text-muted" aria-live="polite">
          {shown.length === 0 ? l.noMatch : l.matches(shown.length, recipes.length)}{" "}
          <button type="button" className="link" onClick={clearFilters}>
            {l.clear}
          </button>
        </p>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((recipe) => (
          <li key={recipe.id} className="card card-link flex flex-col">
            <Link href={`/recipes/${recipe.id}`} className="card-pad flex-1">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-[24px] leading-tight">{recipe.name}</h2>
                {own && recipe.isPublic && <span className="chip chip-accent mt-1 shrink-0">{t.common.public}</span>}
              </div>
              {recipe.authorName && <p className="mt-1 text-[13px] text-muted">{l.by(recipe.authorName)}</p>}
              <RecipeLabels cuisine={recipe.cuisine} course={recipe.course} className="mt-2" />
              {recipe.description && (
                <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-muted">{recipe.description}</p>
              )}

              <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-muted">
                <div className="flex gap-1.5">
                  <dt className="sr-only">{l.writtenFor}</dt>
                  <dd className="tnum">
                    {recipe.servings} {recipe.servingLabel}
                  </dd>
                </div>
                <div className="flex gap-1.5">
                  <dt className="sr-only">{l.ingredients}</dt>
                  <dd className="tnum">{l.ingredientCount(recipe.ingredientCount)}</dd>
                </div>
                {recipe.totalWeight !== null && (
                  <div className="flex gap-1.5">
                    <dt className="sr-only">{l.totalWeight}</dt>
                    <dd className="tnum">{l.total(localizeNumbers(recipe.totalWeight, locale))}</dd>
                  </div>
                )}
              </dl>

              {recipe.baseName && (
                <p className="mt-4">
                  <span className="chip chip-accent">{l.base(recipe.baseName)}</span>
                </p>
              )}
            </Link>

            <div className="flex flex-wrap items-center gap-x-0.5 gap-y-1 border-t border-line px-3 py-3">
              <Link href={`/recipes/${recipe.id}`} className="btn btn-ghost btn-sm">
                {t.common.scale}
              </Link>
              {recipe.canEdit && (
                <Link href={`/recipes/${recipe.id}/edit`} className="btn btn-ghost btn-sm">
                  {t.common.edit}
                </Link>
              )}
              <Link href={`/recipes/${recipe.id}?print=1`} className="btn btn-ghost btn-sm" prefetch={false}>
                {t.common.print}
              </Link>
              <span className="flex-1" />
              {recipe.canEdit && <DeleteRecipeButton id={recipe.id} name={recipe.name} />}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
