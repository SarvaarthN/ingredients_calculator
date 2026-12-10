"use client";

import { cuisineGroup, type Course, type Cuisine } from "@/lib/labels";
import { useI18n } from "./I18nProvider";

/**
 * Cuisine and course chips. A cuisine also shows its family when that adds
 * something: "Italian · Continental", "Korean · Asian", but just "Indian".
 */
export function RecipeLabels({
  cuisine,
  course,
  className = "",
}: {
  cuisine?: Cuisine;
  course?: Course;
  className?: string;
}) {
  const { t } = useI18n();
  if (!cuisine && !course) return null;
  const group = cuisineGroup(cuisine);

  return (
    <span className={`flex flex-wrap gap-1.5 ${className}`}>
      {cuisine && (
        <span className="chip chip-label">
          {t.labels.cuisines[cuisine]}
          {group && group !== "indian" && <span className="text-muted">· {t.labels.groups[group]}</span>}
        </span>
      )}
      {course && <span className="chip chip-label">{t.labels.courses[course]}</span>}
    </span>
  );
}
