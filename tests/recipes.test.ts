import { strict as assert } from "node:assert";
import { describe, test } from "node:test";
import { db, keys } from "../src/lib/db";
import * as recipes from "../src/lib/recipes";
import { allow, LIMITS } from "../src/lib/ratelimit";
import { isAdminEmail } from "../src/lib/admin";
import { COURSES, CUISINES, cuisineGroup } from "../src/lib/labels";
import { MESSAGES, localizeNumbers, pickLocale } from "../src/lib/i18n";
import { normalizeUnit, unitLabel } from "../src/lib/units";

// The store is chosen on first use, so this keeps every test in memory,
// never on a real database.
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;

const input = (name: string, extra: Record<string, unknown> = {}) =>
  recipes.recipeInputSchema.parse({
    name,
    servings: 4,
    servingLabel: "people",
    ingredients: [{ name: "flour", quantity: 500, unit: "g" }],
    ...extra,
  });

const alice = { id: "alice" };
const bob = { id: "bob" };
const admin = { id: "renuka", isAdmin: true };

describe("visibility", () => {
  test("new recipes are private unless asked otherwise", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    assert.equal(r.visibility, "private");
    assert.equal(await recipes.getViewableRecipe(bob, r.id), null);
    assert.equal(await recipes.getViewableRecipe(null, r.id), null);
    assert.ok(await recipes.getViewableRecipe(alice, r.id));
    assert.ok(!(await recipes.listPublicRecipes()).some((p) => p.id === r.id));
  });

  test("recipes saved before visibility existed count as private", async () => {
    const legacy = await recipes.createRecipe("alice", input("Old soup"));
    const { visibility: _drop, ...withoutField } = legacy;
    await db().set(keys.recipe(legacy.id), withoutField);
    assert.equal(await recipes.getViewableRecipe(bob, legacy.id), null);
  });

  test("public recipes are for members only: signed-out visitors see nothing", async () => {
    const r = await recipes.createRecipe("alice", input("Cake", { visibility: "public" }));
    assert.ok(await recipes.getViewableRecipe(bob, r.id));
    assert.equal(await recipes.getViewableRecipe(null, r.id), null);
    assert.equal(recipes.canView(null, r), false);
  });

  test("other members cannot change a public recipe", async () => {
    const r = await recipes.createRecipe("alice", input("Scones", { visibility: "public" }));
    assert.equal(await recipes.updateRecipe(bob, r.id, input("Hacked")), null);
    assert.equal(await recipes.setVisibility(bob, r.id, "private"), null);
    assert.equal(await recipes.deleteRecipe(bob, r.id), false);
    assert.ok((await recipes.listPublicRecipes()).some((p) => p.id === r.id));
  });

  test("switching to private removes it from Explore at once", async () => {
    const r = await recipes.createRecipe("alice", input("Pie", { visibility: "public" }));
    await recipes.setVisibility(alice, r.id, "private");
    assert.equal(await recipes.getViewableRecipe(bob, r.id), null);
    assert.ok(!(await recipes.listPublicRecipes()).some((p) => p.id === r.id));
  });

  test("an edit that does not mention visibility keeps it", async () => {
    const r = await recipes.createRecipe("alice", input("Stew", { visibility: "public" }));
    const edited = await recipes.updateRecipe(alice, r.id, input("Better stew"));
    assert.equal(edited?.visibility, "public");
  });

  test("deleting a public recipe removes it from Explore", async () => {
    const r = await recipes.createRecipe("alice", input("Tart", { visibility: "public" }));
    await recipes.deleteRecipe(alice, r.id);
    assert.ok(!(await recipes.listPublicRecipes()).some((p) => p.id === r.id));
    assert.ok(!(await recipes.listRecipes("alice")).some((p) => p.id === r.id));
  });

  test("rejects oversized recipes", () => {
    const many = Array.from({ length: 201 }, (_, i) => ({ name: `x${i}`, quantity: 1, unit: "g" }));
    const result = recipes.recipeInputSchema.safeParse({ ...input("Big"), ingredients: many });
    assert.equal(result.success, false);
    assert.equal(recipes.recipeErrorCode(result.error?.issues[0]?.message), "ingredientsMax");
  });
});

describe("admin", () => {
  test("can edit someone else's public recipe, which stays theirs", async () => {
    const r = await recipes.createRecipe("alice", input("Dal", { visibility: "public" }));
    const edited = await recipes.updateRecipe(admin, r.id, input("Dal tadka"));
    assert.equal(edited?.name, "Dal tadka");
    assert.equal(edited?.userId, "alice");
    assert.ok((await recipes.listRecipes("alice")).some((p) => p.id === r.id));
    assert.ok(!(await recipes.listRecipes("renuka")).some((p) => p.id === r.id));
  });

  test("cannot change who can see someone else's recipe", async () => {
    const r = await recipes.createRecipe("alice", input("Kheer", { visibility: "public" }));
    const edited = await recipes.updateRecipe(admin, r.id, input("Kheer", { visibility: "private" }));
    assert.equal(edited?.visibility, "public");
    assert.equal(await recipes.setVisibility(admin, r.id, "private"), null);
  });

  test("can delete someone else's public recipe, from their book and Explore", async () => {
    const r = await recipes.createRecipe("alice", input("Halwa", { visibility: "public" }));
    assert.equal(await recipes.deleteRecipe(admin, r.id), true);
    assert.equal(await recipes.getRecipe(r.id), null);
    assert.ok(!(await recipes.listRecipes("alice")).some((p) => p.id === r.id));
    assert.ok(!(await recipes.listPublicRecipes()).some((p) => p.id === r.id));
  });

  test("cannot see, edit or delete private recipes", async () => {
    const r = await recipes.createRecipe("alice", input("Secret chutney"));
    assert.equal(await recipes.getViewableRecipe(admin, r.id), null);
    assert.equal(await recipes.updateRecipe(admin, r.id, input("Not so secret")), null);
    assert.equal(await recipes.deleteRecipe(admin, r.id), false);
  });

  test("is decided by email, case-insensitively", () => {
    assert.equal(isAdminEmail("renukanarang@gmail.com"), true);
    assert.equal(isAdminEmail("  RenukaNarang@Gmail.com "), true);
    assert.equal(isAdminEmail("someone@example.com"), false);
    assert.equal(isAdminEmail(""), false);
  });
});

describe("labels", () => {
  test("are saved, and kept by an edit that leaves them out", async () => {
    const r = await recipes.createRecipe("alice", input("Ramen", { cuisine: "japanese", course: "soup" }));
    assert.equal(r.cuisine, "japanese");
    assert.equal(r.course, "soup");
    const edited = await recipes.updateRecipe(alice, r.id, input("Tonkotsu ramen"));
    assert.equal(edited?.cuisine, "japanese");
    assert.equal(edited?.course, "soup");
  });

  test("reject anything outside the lists", () => {
    assert.equal(recipes.recipeInputSchema.safeParse({ ...input("X"), cuisine: "martian" }).success, false);
    assert.equal(recipes.recipeInputSchema.safeParse({ ...input("X"), course: "brunch" }).success, false);
  });

  test("group cuisines into Indian, Asian and Continental", () => {
    assert.equal(cuisineGroup("indian"), "indian");
    for (const c of ["chinese", "japanese", "korean", "thai", "vietnamese"] as const) {
      assert.equal(cuisineGroup(c), "asian", c);
    }
    for (const c of ["italian", "french", "spanish", "german", "mexican", "greek", "american", "british"] as const) {
      assert.equal(cuisineGroup(c), "continental", c);
    }
    assert.equal(cuisineGroup(undefined), null);
    // Every cuisine lands in exactly one family.
    assert.equal(CUISINES.filter((c) => cuisineGroup(c) === null).length, 0);
  });
});

describe("languages", () => {
  test("a saved choice wins, otherwise the browser decides", () => {
    assert.equal(pickLocale("de", "en-US"), "de");
    assert.equal(pickLocale("en", "de-DE,de;q=0.9"), "en");
    assert.equal(pickLocale(undefined, "de-DE,de;q=0.9"), "de");
    assert.equal(pickLocale(undefined, "en-IN,en;q=0.9"), "en");
    assert.equal(pickLocale("fr", undefined), "en");
  });

  test("German has a word for every label and every server message", () => {
    for (const c of CUISINES) assert.ok(MESSAGES.de.labels.cuisines[c], c);
    for (const c of COURSES) assert.ok(MESSAGES.de.labels.courses[c], c);
    for (const code of Object.keys(MESSAGES.en.errors) as (keyof typeof MESSAGES.en.errors)[]) {
      assert.ok(MESSAGES.de.errors[code], code);
      assert.notEqual(MESSAGES.de.errors[code], MESSAGES.en.errors[code], code);
    }
    for (const code of recipes.RECIPE_ERROR_CODES) assert.ok(MESSAGES.en.errors[code], code);
  });

  test("German decimals use a comma", () => {
    assert.equal(localizeNumbers("1.5 kg", "de"), "1,5 kg");
    assert.equal(localizeNumbers("1.5 kg", "en"), "1.5 kg");
    assert.equal(localizeNumbers("250 g", "de"), "250 g");
  });

  test("German unit names and abbreviations", () => {
    assert.equal(unitLabel("tbsp", "de"), "EL");
    assert.equal(unitLabel("tbsp", "en"), "tbsp");
    assert.equal(unitLabel("g", "de"), "g");
    assert.equal(normalizeUnit("EL"), "tbsp");
    assert.equal(normalizeUnit("TL"), "tsp");
    assert.equal(normalizeUnit("Prise"), "pinch");
  });
});

describe("rate limits", () => {
  test("allows up to the limit, then refuses", async () => {
    const { limit } = LIMITS.signupIp;
    for (let i = 0; i < limit; i++) assert.equal(await allow("signupIp", "1.2.3.4"), true);
    assert.equal(await allow("signupIp", "1.2.3.4"), false);
    // Someone else is unaffected.
    assert.equal(await allow("signupIp", "5.6.7.8"), true);
  });

  test("email limits ignore letter case", async () => {
    const { limit } = LIMITS.loginEmail;
    for (let i = 0; i < limit; i++) await allow("loginEmail", i % 2 ? "Cook@Example.com" : "cook@example.com");
    assert.equal(await allow("loginEmail", "COOK@example.com"), false);
  });
});
