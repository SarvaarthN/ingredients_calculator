"use client";

import { UNIT_GROUPS, unitName, type UnitKind } from "@/lib/units";
import { useI18n } from "./I18nProvider";

/** Group titles in the reader's language. */
export function useUnitGroupTitle() {
  const { t } = useI18n();
  return (kind: UnitKind) => (kind === "mass" ? t.units.weight : kind === "volume" ? t.units.volume : t.units.count);
}

export function UnitSelect({
  value,
  onChange,
  id,
  className = "select",
  ariaLabel,
}: {
  value: string;
  onChange: (unit: string) => void;
  id?: string;
  className?: string;
  ariaLabel?: string;
}) {
  const { locale } = useI18n();
  const groupTitle = useUnitGroupTitle();

  return (
    <select
      id={id}
      className={className}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value)}
    >
      {UNIT_GROUPS.map((group) => (
        <optgroup key={group.kind} label={groupTitle(group.kind)}>
          {group.units.map((unit) => (
            <option key={unit.id || "count"} value={unit.id}>
              {unitName(unit, locale)}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
