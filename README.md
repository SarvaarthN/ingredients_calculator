# Ingredient Calculator

A recipe book that does the cooking maths. Save a recipe once — ingredients with
quantities, plus the adding procedure — then scale it three ways, convert between
units, and keep a standing conversion reference to hand.

Next.js (App Router) · Upstash Redis · deploys to Vercel.

---

## The three ways to scale

Every recipe page carries all three, as tabs:

| §   | Mode                | You enter                          | It works out                                    |
| --- | ------------------- | ---------------------------------- | ----------------------------------------------- |
| 01  | **By servings**     | How many people you are cooking for | `target ÷ the count the recipe was written for` |
| 02  | **By base ingredient** | How much of the base you have    | `what you have ÷ what the recipe asks for`      |
| 03  | **By output**       | How much finished food you need     | `target weight ÷ the recipe's total weight`     |

The **base ingredient** is chosen when the recipe is added (the radio button on
each ingredient row). It is the baker's-percentage anchor: mark flour as the base
and everything else follows from however much flour you actually have.

Ingredients left without a quantity are treated as *as per taste* and are never
scaled. Counted things (bay leaves, cloves) are excluded from weight totals rather
than being given a made-up weight.

## Unit conversions

Weights (mg/g/kg/oz/lb), volumes (ml/L/tsp/tbsp/cup/fl oz/pint/quart/gallon, in US
customary **and** metric spoon sizes), and counts. Any ingredient row on a recipe
can be flipped to a different unit on the spot.

Going between weight and volume needs a density, so `src/lib/units.ts` carries a
table for the usual suspects (flour 0.53, sugar 0.845, butter 0.911, honey 1.42 …)
matched on the longest substring of the ingredient name, falling back to water.
Pairs that cannot be related — grams to cloves — return `null` rather than a
plausible-looking wrong number.

`/info` holds the standing tables: spoons and cups, regional cup sizes, weights,
what a cup of each ingredient weighs, oven temperatures, and baker's percentages.
`/convert` is a one-off converter.

## Members only, private and public recipes

Recipes are for **members**: nothing about any recipe is shown to someone who is not
signed in (`src/middleware.ts` sends them to sign-in before the page loads; the pages
and API check again). The converter, conversion tables and home page stay open to all.

Every recipe is **private** unless its owner chooses otherwise, either in the recipe
form ("Who can see this recipe?") or with *Make public / Make private* on the recipe
page. Recipes saved before this existed have no `visibility` field and are treated as
private, so nothing needed migrating.

- **Private:** only the owner. Anyone else gets "not found".
- **Public:** every signed-in member can open it, scale it and print it, and it is
  listed on `/explore` with the owner's display name.
- Only the owner can change who can see a recipe.

### Admins

An admin can **edit and delete every public recipe**, from Explore or the recipe page.
The recipe stays its owner's (it remains in their book), and the admin cannot see,
edit or delete anyone's private recipes, or make someone else's recipe private.
Admins get an *Admin* badge next to their name in the header.

The admin list is `ADMIN_EMAILS` (comma-separated). Without it, the default is
`renukanarang@gmail.com` (`src/lib/admin.ts`).

## Labels: cuisine and course

Every recipe carries two labels, chosen from drop-downs in the recipe form (both
required there) and guessed by Gemini for uploaded files:

- **Cuisine:** Indian, Chinese, Japanese, Korean, Thai, Vietnamese, Italian, French,
  Spanish, German, Greek, Mexican, American, British.
- **Course:** Appetizer, Soup, Main course, Snack, Dessert, Beverage.

Each cuisine also belongs to a family, worked out from the cuisine rather than stored:
**Indian**; **Asian** for Chinese, Japanese, Korean, Thai and Vietnamese; and
**Continental** for every other cuisine. Cards and recipe pages show it ("Italian ·
Continental"), and the recipe lists can filter by a single cuisine, a whole family,
or a course. Search matches label words in both languages. Recipes saved before labels
existed simply have none until they are next edited. To add a cuisine or course, add
its id in `src/lib/labels.ts` and its words in both dictionaries.

## Languages: English and German

`DE | EN` in the header switches the whole site. The choice is remembered in a `lang`
cookie for a year; without one, a browser set to German gets German. Every word lives
in `src/lib/i18n/en.ts` and `de.ts`. TypeScript refuses to build if the German file
is missing anything the English one has. Server components use `getI18n()`; client
components use `useI18n()`. Server error messages come back in the reader's language
too, and German shows decimals with a comma and German unit abbreviations (EL, TL,
Tasse, Prise …).

### Recipes in both languages

Recipes are translated too: a recipe written in English reads in German for someone
who chose DE, and the other way round (`src/lib/translate.ts`). Gemini translates the
words only (name, note, serving word, ingredient names and notes, steps), never the
quantities, units or order, so scaling and printing work exactly as before.

- One Gemini call per recipe gives both languages. The result is stored in Redis as
  `tr:{recipeId}:{en|de}` with a fingerprint of the words it was made from, and reused
  until the recipe is edited. A few kilobytes per recipe.
- New and edited recipes are translated straight after saving (Next `after()`), so
  they are usually ready before anyone opens them. Older recipes are translated a few
  at a time when the recipe lists are opened, or immediately when one is opened (the
  page shows "Translating…" and reloads itself).
- The page says "Translated automatically from English" with a *Show original* link.
  Editing always works on the recipe as written, never on a translation.
- If Gemini is busy or over its free quota, the recipe is shown as written and the
  translation is retried later (after a 90-second pause for that recipe).

## Printing

*Print recipe* on the recipe page prints the quantities **as currently on screen**:
set the servings, base amount or units first, then print. The print stylesheet
(`@media print` in `globals.css`) drops navigation and controls and prints black on
white whatever the screen theme. It shows one quantity column when unscaled, and
"as written" next to "scaled" when not. *Print* on a recipe card opens the recipe and
the print dialog together.

## Uploading a recipe

`/recipes/upload` takes a PDF, DOCX or DOC (up to 4 MB) and saves the recipes in it
automatically. Any layout works: tables, lists, prose, scanned pages, or several
recipes in one file. PDFs go to Gemini as they are, so scans are read too. Word files
are turned into text first (`mammoth` for .docx, `word-extractor` for .doc). Gemini
returns structured JSON that is checked against the same schema as the recipe form.

The file is held in memory for the length of the request and then dropped. It is
never written to disk or to Redis; only the resulting recipes are saved. This uses
Gemini's free tier, so heavy use can hit its rate limit; the page then asks you to
retry shortly. Note that Google may use free-tier inputs to improve its products.

Code: `src/lib/recipe-extract.ts`, `src/app/api/recipes/upload/route.ts`.

## Speed and reliability

- **Region.** `vercel.json` runs the server functions in `bom1` (Mumbai), the same
  region as the Upstash database (`ap-south-1`). Every page makes a few database
  calls, so a server on another continent adds a noticeable delay to each click.
  If the database ever moves, change the region to match.
- **One read per request.** `getSessionUser()` and `getRecipe()` are wrapped in React
  `cache()`, so the header, page and metadata share one lookup.
- **Atomic writes.** Saving, publishing and deleting a recipe update several keys in
  one Redis `MULTI` (one round trip; all or nothing).
- **Instant feedback.** `loading.tsx` skeletons show the moment a link is clicked;
  `error.tsx` shows a retry page instead of a blank one.
- **Rate limits** (`src/lib/ratelimit.ts`, counted in Redis): sign-in 10 tries per email
  and 20 per IP per 15 minutes; sign-up 10 per IP per hour; uploads 15 per user per
  hour, to protect the shared free Gemini allowance; recipe saves 300 per user per hour.
- **Limits on size:** at most 200 ingredients and 100 steps per recipe.
- Basic security headers are set in `next.config.ts`.

---

## Running it

```bash
npm install
cp .env.example .env.local     # then fill it in
npm run dev
```

Without Upstash credentials the app falls back to an **in-process store** so `npm
run dev` works immediately — recipes vanish on restart, and the recipe list says so.

### Environment variables

| Variable                   | Needed for            | Notes                                                       |
| -------------------------- | --------------------- | ----------------------------------------------------------- |
| `UPSTASH_REDIS_REST_URL`   | persistence           | Upstash console → your database → REST API                  |
| `UPSTASH_REDIS_REST_TOKEN` | persistence           | Same place                                                   |
| `AUTH_SECRET`              | sessions (required in production) | 32+ random characters                            |
| `GEMINI_API_KEY`           | recipe upload         | Free key from [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL`             | recipe upload (optional) | Defaults to `gemini-flash-latest`                        |
| `SEED_EMAIL`               | `npm run seed` only   | Account that receives the imported recipes                   |
| `SEED_PASSWORD`            | `npm run seed` only   | At least 8 characters                                        |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Scripts

| Script               | Does                                                          |
| -------------------- | ------------------------------------------------------------- |
| `npm run dev`        | Development server                                            |
| `npm run build`      | Production build                                              |
| `npm test`           | Unit tests: conversion, scaling, formatting, visibility, rate limits |
| `npm run parse:xlsx` | Re-read `MyRecipes1.xlsx` → `src/data/seed-recipes.json`       |
| `npm run seed`       | Push that JSON straight into Upstash for `SEED_EMAIL`          |

---

## Your spreadsheet

`MyRecipes1.xlsx` has been parsed into `src/data/seed-recipes.json` — 13 recipes:

> Laadi Paav · Paav bhaji · Chocolate Cake · Malai Kofta · Chicken Stock ·
> Vegetable Stock · Ministrone · Japanese Cheesecake · English Muffins ·
> Hollandaise Sauce · Chocobrownie · Churros · Butter Eclairs

Two ways to load them:

1. **In the app** — sign in and press *Import … from spreadsheet* on the recipes
   page. Works against whatever store is configured, and skips recipes whose name
   you already have, so it is safe to press twice.
2. **From the command line** — `npm run seed`, which writes straight to Upstash and
   creates the `SEED_EMAIL` account if it does not exist.

`scripts/parse-xlsx.mjs` finds each recipe block by looking for the literal
`Ingredients` header cell, so the column offsets are derived rather than hard-coded
— re-run it after editing the workbook. Blocks marked `Base ingredient-->` become
base-anchored recipes (1 batch); blocks with a `Serving`/`Yield` row keep that count.

Two things the spreadsheet does not contain, and which were therefore **not**
invented:

- **No method steps.** Every imported recipe has an empty adding procedure; the
  recipe page links straight to the editor to fill it in.
- **The "Chocolate Tempering" block was skipped** — it is a temperature note rather
  than an ingredients table, and has no `Ingredients` header for the parser to find.

---

## Deploying to Vercel

1. Push the repository to GitHub.
2. In Vercel, **Add New → Project** and import it. The framework is detected; no
   build settings to change.
3. **Storage → Create Database → Upstash Redis**, and connect it to the project.
   That injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
   automatically. (Creating the database in the Upstash console and pasting the two
   values in by hand works just as well.)
4. Add `AUTH_SECRET` under **Settings → Environment Variables**, for all
   environments. The app refuses to start a session in production without it.
5. Deploy, then either sign up and press *Import*, or run `npm run seed` locally
   with the production Upstash credentials in `.env.local`.

---

## How it is put together

```
src/
  app/
    page.tsx                    landing
    login/ signup/              authentication
    recipes/                    list · new · [id] (the scaler) · [id]/edit
    convert/                    one-off unit converter
    info/                       conversion tables
    api/auth/                   signup · login · logout
    api/recipes/                CRUD + import
  components/
    RecipeForm.tsx              add / modify — ingredient rows and method steps
    RecipeScaler.tsx            the three scaling sections
    UnitConverter.tsx  UnitSelect.tsx  …
  lib/
    units.ts                    unit table, densities, convert()
    scale.ts                    the three factor calculations
    format.ts                   fraction parsing and cook-friendly rounding
    recipes.ts                  validation (zod) + persistence
    auth.ts  session.ts         scrypt hashing, JWT cookie sessions
    db.ts                       Upstash, with the in-memory dev fallback
scripts/
  xlsx.mjs                      minimal xlsx reader (no dependencies)
  parse-xlsx.mjs                workbook → seed JSON
  seed.mjs                      seed JSON → Upstash
tests/                          units · scale · format
```

### Authentication

Email and password. Passwords are hashed with `scrypt` (random 16-byte salt, 64-byte
key, compared with `timingSafeEqual`); sessions are HS256 JWTs in an `httpOnly`,
`sameSite=lax`, `secure`-in-production cookie lasting 30 days. Sign-in failures for
an unknown email still run a hash so the response time does not reveal which
accounts exist. Every recipe read, write and delete re-checks ownership server-side.

### Data layout in Redis

```
u:email:{email}    → userId                        (SET NX — the uniqueness guard)
u:{userId}         → { id, email, name, passwordHash, createdAt }
u:{userId}:recipes → sorted set of recipeId, scored by updatedAt
r:{recipeId}       → the recipe (visibility: "private" | "public"; missing = private;
                     cuisine and course ids, optional)
r:public           → sorted set of public recipeIds, scored by updatedAt
tr:{recipeId}:{en|de} → the recipe's words in that language + fingerprint of the original
rl:{rule}:{who}    → rate-limit counters, which expire on their own
```
