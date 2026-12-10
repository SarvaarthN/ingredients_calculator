# Changes

## Waiting for client review (not pushed yet)

### Recipes are for members only
- Nobody can see any recipe without signing in. Signed-out visitors who open a recipe link or the Explore page are sent to the sign-in page.
- The home page, unit converter and conversion tables stay open to everyone.

### Private and public recipes
- Every recipe is private by default. All existing recipes are private automatically.
- An owner can switch a recipe with **Make public / Make private** on the recipe page, or with the "Who can see this recipe?" choice in the recipe form. Making a recipe public asks for confirmation first.
- A public recipe:
  - can be opened, scaled and printed by every signed-in member
  - is listed on the new **Explore** page
  - shows "Shared by" and the owner's name
- Only the owner can make a recipe private again.
- A private recipe is visible only to its owner. Everyone else gets "not found".

### Admin access for renukanarang@gmail.com
- Renuka can edit and delete every public recipe, from Explore or the recipe page. An **Admin** badge shows next to her name.
- An edited recipe stays in its owner's book. Only the owner can change who can see it.
- Admins cannot see, edit or delete anyone's private recipes.
- More admins can be added later through the `ADMIN_EMAILS` setting.

### Cuisine and course labels
- Every recipe has two drop-down labels in the recipe form, and both must be chosen:
  - **Cuisine:** Indian, Chinese, Japanese, Korean, Thai, Vietnamese, Italian, French, Spanish, German, Greek, Mexican, American, British
  - **Course:** Appetizer, Soup, Main course, Snack, Dessert, Beverage
- Each cuisine is also given its family automatically:
  - **Indian**
  - **Asian**: Chinese, Japanese, Korean, Thai, Vietnamese
  - **Continental**: every other cuisine
- Recipe cards and pages show the labels, for example "Italian · Continental".
- The recipe lists can be filtered by a cuisine, a whole family ("All Asian", "All Continental") or a course.
- Uploaded PDF or Word recipes get both labels filled in automatically.
- Existing recipes have no labels until they are next edited.

### English and German
- **DE | EN** with flags at the top switches the whole website between German and English. The choice is remembered.
- Browsers set to German open in German automatically.
- Covered: every page, button, error message and the conversion tables. German pages use commas for decimals and German unit abbreviations (EL, TL, Tasse, Prise).
- Recipes are translated too. A recipe written in English reads in German for German readers, and the other way round, including its name, ingredients, notes and method. Quantities and units never change.
- The translation is done automatically by Gemini and saved, so it happens once per recipe. It is redone after the recipe is edited.
- New and edited recipes are translated straight after saving. Older recipes are translated the first time they are opened (a short "Translating…" note shows for a few seconds) or gradually in the background as the recipe lists are viewed.
- Translated recipes say "Translated automatically from English" with a **Show original** link.

### Clearer sign-up page
- The sign-up page now asks "Want to contribute recipes?" and explains in a few lines what members can do and that recipes stay private until shared.

### Printing
- There is a **Print recipe** button on each recipe and a **Print** link on each recipe card.
- It prints the quantities as currently scaled (for example ×2 or other units).
- The printout is clean: title, ingredients, method and date, black on white, with no menus or buttons.

### Speed and reliability
- The site now runs in Mumbai (Vercel region `bom1`), next to the database. It used to run in the US, which was the main cause of the lag.
- Each page makes fewer database calls.
- A loading outline appears as soon as you click a link. A "Try again" page replaces blank error screens.
- Each save writes in a single step, so a recipe can't end up half-saved.
- Limits against abuse:
  - sign-in locks for 15 minutes after 10 wrong passwords on one email
  - uploads are capped at 15 per person per hour
  - sign-ups and saves have generous caps
  - a recipe can have at most 200 ingredients and 100 steps
- Basic security headers were added.
- The recipe form shows an error if the connection drops while saving, instead of hanging.
- Checks: 9 new automated tests (71 in total, all passing), plus hand testing on a local copy.

## Already live

### Upload a recipe from a PDF or Word file
- Accepts PDF, .docx and .doc files up to 4 MB.
- Gemini's free tier reads the file and fills in the recipe, which you check and edit before saving.
- The file itself is never stored; only the saved recipe is.

### Search and sort
- A search box filters recipes by name or ingredient.
- Sort options: A–Z, Z–A, newest first and oldest first.

### Login fix
- The client's sign-ins failed because the Upstash database had been archived. It was restored, and the new connection details are in `.env.local`.

## To do before / after pushing
1. Set the Vercel environment variables (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` for the restored database, `AUTH_SECRET`, `GEMINI_API_KEY`) and redeploy.
2. After deploying, check that Vercel shows the Mumbai region (`bom1`).
3. Users who didn't give a name at sign-up appear on public recipes under the first part of their email address.
