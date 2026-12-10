import { strict as assert } from "node:assert";
import { beforeEach, describe, test } from "node:test";
import { db, keys } from "../src/lib/db";
import * as recipes from "../src/lib/recipes";
import { localizeRecipe, localizeRecipes, translateRecipe } from "../src/lib/translate";

// In memory, and a fake Gemini: no network, no real quota used.
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
process.env.GEMINI_API_KEY = "test-key";

let geminiCalls = 0;
let nextAnswer: unknown;

globalThis.fetch = (async () => {
  geminiCalls++;
  if (nextAnswer === "error") return new Response("overloaded", { status: 503 });
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(nextAnswer) }] } }] }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}) as typeof fetch;

const input = (name: string) =>
  recipes.recipeInputSchema.parse({
    name,
    servings: 4,
    servingLabel: "people",
    ingredients: [
      { name: "flour", quantity: 500, unit: "g", note: "sifted" },
      { name: "salt", quantity: 1, unit: "tsp" },
    ],
    steps: ["Mix everything.", "Bake for 30 minutes."],
  });

const englishAndGerman = (name: string) => ({
  sourceLanguage: "en",
  en: {
    name,
    description: "",
    servingLabel: "people",
    ingredients: [
      { name: "flour", note: "sifted" },
      { name: "salt", note: "" },
    ],
    steps: ["Mix everything.", "Bake for 30 minutes."],
  },
  de: {
    name: "Brot",
    description: "",
    servingLabel: "Personen",
    ingredients: [
      { name: "Mehl", note: "gesiebt" },
      { name: "Salz", note: "" },
    ],
    steps: ["Alles verrühren.", "30 Minuten backen."],
  },
});

beforeEach(() => {
  geminiCalls = 0;
});

describe("translation", () => {
  test("an English recipe reads in German, and stays as written in English", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    nextAnswer = englishAndGerman("Bread");
    assert.equal(await translateRecipe(r), "done");

    const de = await localizeRecipe(r, "de");
    assert.equal(de.state, "translated");
    assert.equal(de.recipe.name, "Brot");
    assert.equal(de.recipe.servingLabel, "Personen");
    assert.deepEqual(
      de.recipe.ingredients.map((i) => [i.name, i.note]),
      [
        ["Mehl", "gesiebt"],
        ["Salz", undefined],
      ],
    );
    assert.deepEqual(de.recipe.steps, ["Alles verrühren.", "30 Minuten backen."]);
    // Numbers, units and ids are the recipe's own, so scaling is unchanged.
    assert.deepEqual(
      de.recipe.ingredients.map((i) => [i.id, i.quantity, i.unit, i.isBase]),
      r.ingredients.map((i) => [i.id, i.quantity, i.unit, i.isBase]),
    );

    const en = await localizeRecipe(r, "en");
    assert.equal(en.state, "original");
    assert.equal(en.recipe.name, "Bread");
  });

  test("is made once and then reused", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    nextAnswer = englishAndGerman("Bread");
    await translateRecipe(r);
    await translateRecipe(r);
    await localizeRecipes([r, r], "de");
    assert.equal(geminiCalls, 1);
  });

  test("an edit makes the old translation stale until it is translated again", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    nextAnswer = englishAndGerman("Bread");
    await translateRecipe(r);

    const edited = await recipes.updateRecipe({ id: "alice" }, r.id, input("Better bread"));
    assert.ok(edited);
    assert.equal((await localizeRecipe(edited, "de")).state, "missing");
    assert.equal((await localizeRecipe(edited, "de")).recipe.name, "Better bread");
  });

  test("an answer that does not line up with the recipe is thrown away", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    const bad = englishAndGerman("Bread");
    bad.de.ingredients.pop();
    nextAnswer = bad;
    assert.equal(await translateRecipe(r), "failed");
    assert.equal((await localizeRecipe(r, "de")).state, "missing");
  });

  test("when Gemini is down, the recipe is shown as written and not retried at once", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    nextAnswer = "error";
    assert.equal(await translateRecipe(r), "failed");
    const calls = geminiCalls;
    assert.equal(await translateRecipe(r), "busy");
    assert.equal(geminiCalls, calls);
    assert.equal((await localizeRecipe(r, "de")).recipe.name, "Bread");
  });

  test("a German recipe reads in English", async () => {
    const r = await recipes.createRecipe("alice", input("Brot"));
    nextAnswer = {
      ...englishAndGerman("Bread"),
      sourceLanguage: "de",
      de: { ...englishAndGerman("Brot").de, name: "Brot" },
    };
    await translateRecipe(r);
    assert.equal((await localizeRecipe(r, "en")).recipe.name, "Bread");
    assert.equal((await localizeRecipe(r, "de")).state, "original");
  });

  test("deleting a recipe deletes its translations", async () => {
    const r = await recipes.createRecipe("alice", input("Bread"));
    nextAnswer = englishAndGerman("Bread");
    await translateRecipe(r);
    await recipes.deleteRecipe({ id: "alice" }, r.id);
    assert.equal(await db().get(keys.translation(r.id, "de")), null);
    assert.equal(await db().get(keys.translation(r.id, "en")), null);
  });
});
