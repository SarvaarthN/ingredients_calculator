/**
 * The two labels every recipe carries: its cuisine and its course.
 * Stored as these ids; the words shown on screen come from the dictionaries.
 */

export const CUISINES = [
  "indian",
  "chinese",
  "japanese",
  "korean",
  "thai",
  "vietnamese",
  "italian",
  "french",
  "spanish",
  "german",
  "greek",
  "mexican",
  "american",
  "british",
] as const;

export type Cuisine = (typeof CUISINES)[number];

export const COURSES = ["appetizer", "soup", "main", "snack", "dessert", "beverage"] as const;

export type Course = (typeof COURSES)[number];

/**
 * The wider family a cuisine belongs to. Never stored: worked out from the
 * cuisine, so it is always right, including for recipes saved earlier.
 * Indian is its own family; the East and South-East Asian cuisines are Asian;
 * everything else counts as Continental.
 */
export type CuisineGroup = "indian" | "asian" | "continental";

export const CUISINE_GROUPS: CuisineGroup[] = ["indian", "asian", "continental"];

const ASIAN: ReadonlySet<Cuisine> = new Set(["chinese", "japanese", "korean", "thai", "vietnamese"]);

export function cuisineGroup(cuisine: Cuisine | null | undefined): CuisineGroup | null {
  if (!cuisine) return null;
  if (cuisine === "indian") return "indian";
  return ASIAN.has(cuisine) ? "asian" : "continental";
}

export const isCuisine = (value: unknown): value is Cuisine =>
  typeof value === "string" && (CUISINES as readonly string[]).includes(value);

export const isCourse = (value: unknown): value is Course =>
  typeof value === "string" && (COURSES as readonly string[]).includes(value);

/** Cuisines in the order the picker shows them: grouped by family. */
export const CUISINES_BY_GROUP: { group: CuisineGroup; cuisines: Cuisine[] }[] = CUISINE_GROUPS.map((group) => ({
  group,
  cuisines: CUISINES.filter((c) => cuisineGroup(c) === group),
}));
