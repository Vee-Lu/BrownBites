# BrownBites: Product Spec

BrownBites is a nutrition tracker for Brown University students, inspired by Lose It. Students browse Brown dining menus, log what they ate, and see calories and nutrients against their goals. Later versions add accounts, history views, and AI recommendations.

It is a portfolio and learning project. The core tracking experience comes before advanced features.

## MVP goal

One person can log what they ate from real Brown menus on any date and see their totals against their goals.

## MVP scope

In scope:

- Three main pages: **Dashboard**, **Meal Log**, **Dining**. Supporting pages: **Add Food**, **Food Details**, **Goals**.
- Meal entries: add, edit, delete. Fractional servings (e.g. 0.5, 1.25).
- A nutrition snapshot saved with each entry, so past logs stay accurate when menu data changes.
- Any past date can be viewed and logged; the selected date is shared by Dashboard, Meal Log, and Dining.
- Custom foods entered by hand.
- Food search across Brown dining foods and custom foods.
- Calories, protein, carbohydrates, fat, and fiber. Missing values show as "—", never 0.
- Goals for calories and those four nutrients, with history (each day is measured against the goal active that day).
- Allergen and dietary labels (including halal and kosher) **only where Brown Dining publishes them**. Brown's site supports vegetarian, vegan, halal, kosher, and fried in shared oil, plus allergens (`docs/DATA_INGESTION.md`).
- Brown menu ingestion, run daily (on the developer's Mac until deployment).
- A single built-in user. Every personal row still has a `user_id`, so accounts can be added later without a schema rewrite.

After the MVP:

- Deployment with a read-only **demo mode** (Phase 8).
- User accounts and authentication.
- Recently logged foods and favorites.
- Nutrition trends and analytics.
- Weight tracking.
- Personalized AI recommendations (the LLM never queries or writes the database directly, and is never the source of nutrition facts).
- Gram-based portions, extra nutrients beyond what Brown publishes.

## Pages

Mockups: `docs/design/`. (The "Ask ChatGPT" bar in `meal-log.png` is a screenshot artifact, not part of the design.)

### Navigation

- Mobile: bottom tabs for Dashboard, Meal Log, Dining. Desktop: the same tabs in a top bar.
- Add Food, Food Details, and Goals open without tabs and have a back arrow.
- Goals opens from the gear icon on the Dashboard.

### Shared date

- One selected date, stored in the URL (`?date=YYYY-MM-DD`), shared by Dashboard, Meal Log, and Dining. Refresh, back, and shared links keep the date.
- Previous/next arrows, a calendar picker, and a Today shortcut.
- The log cannot move to future dates. Dining can, to preview upcoming menus.
- "Today" is the user's local date, decided by the browser.

### Dashboard

Answers one question: how am I doing with my nutrition goals today?

- Date navigation.
- Summary card: calories consumed vs budget with a progress bar, consumed and remaining.
- Progress bars for protein, carbohydrates, fat, fiber.
- Quick Add Food button → Add Food, for the selected date, meal guessed from the time of day.
- No goals set: show totals without progress bars and link to Goals.
- If any entry that day has unknown values, show a small "some values unavailable" note.

### Meal Log

- Four fixed sections: Breakfast, Lunch, Dinner, Snacks.
- Minimized view: each section with its calorie total. Maximized view: each food with servings and calories.
- Each section can be expanded or collapsed.
- ⊕ on a section → Add Food for that meal and date.
- Tapping a logged food opens Food Details in edit mode (Save, Remove). No swipe gestures.
- Daily total at the bottom.

### Dining

- List of Brown dining locations, with search.
- Selecting a location shows its menus for the selected date, with meal-type pills taken from what Brown actually serves (Breakfast, Brunch, Lunch, Dinner, and others).
- Foods show name, serving size, and calories. ⊕ → Food Details with the menu's date and meal.
- Past dates stay browsable so forgotten meals can be logged.
- Clear message when no menu is posted.

### Add Food

- "Adding to <Meal> · <Date>" line.
- Search box (dining foods and custom foods).
- Browse dining halls → Dining.
- Custom food → a form for name, serving size, and nutrients (each optional).
- Recently logged and Favorites are post-MVP and are not shown in the MVP.

### Food Details

- Location, name, serving size, nutrition per the chosen servings.
- Servings stepper in steps of 0.5; tap the number to type any value (e.g. 1.25).
- Meal category select and the date being logged.
- "Add to <Meal>" in add mode; "Save" and "Remove" in edit mode.
- After saving, return to the page the flow started from with a short confirmation.

### Goals

- Optional fields: calories, protein, carbohydrates, fat, fiber. Blank means "not tracked", not zero.
- Saving creates the goal effective from today; saving again the same day replaces that day's goal.

## Ways to log a food

All three end at Food Details.

1. Dashboard → Quick Add → Add Food → Food Details.
2. Meal Log → ⊕ on a meal → Add Food (meal and date preset) → Food Details.
3. Dining → ⊕ on a food → Food Details (menu's date and meal type preset).

## Meal mapping

- A logged entry's meal (`meal_slot`) is chosen by the user and is one of breakfast, lunch, dinner, snack.
- Brown's menu meal types are separate. Logging from a Brunch menu defaults to Lunch; the user can change it. An All Day menu has no default; the user picks the meal.
- The same food can be logged in any meal, any number of times.

## Data rules

- Nutrition comes only from Brown Dining or from the user's custom foods. Never estimate or invent missing values.
- Allergen and dietary labels appear only when Brown publishes them; missing means "not labelled", never "safe". Say that Brown does not carry over manufacturers' "may contain" warnings.
- Warn when a food's nutrition is flagged incomplete: Brown's totals can be too low.
- Show a footer note that nutrition data comes from Brown Dining and is not medical advice.
