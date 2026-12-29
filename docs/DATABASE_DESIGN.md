# BrownBites: Database Design

PostgreSQL 17, accessed with `pg` and raw parameterized SQL. This file describes the **target MVP schema** and how it differs from today's live schema. Vincent writes the migrations (Learning Mode); nothing here has been applied yet.

## Current live schema (verified read-only, 2026-12-10)

| Table | Columns | Keys and constraints | Rows |
| --- | --- | --- | --- |
| `dining_locations` | `id` int identity, `name` text not null | PK `id` | 3 |
| `menus` | `id` int identity, `menu_date` date, `meal_type` text, `dining_location_id` int (all not null) | PK `id`; FK → `dining_locations` | 3 |
| `food_items` | `id` int identity, `name` text not null, `serving_size` text null, `calories`, `protein_g`, `carbs_g`, `fat_g` numeric(8,2) not null | PK `id` | 1 |
| `menu_items` | `menu_id` int, `food_item_id` int (not null) | PK (`menu_id`, `food_item_id`); FKs → `menus`, `food_items` | 1 |

All data is sample data. The live schema matches migrations 001–004.

Confirmed issues:

- `menu_items` is owned by the `postgres` role; the other tables are owned by the developer's role. Later `ALTER`s on it would fail. One-time ownership fix in task 1a.
- No `UNIQUE` constraints besides primary keys, no `CHECK` constraints, no `ON DELETE` rules, no indexes on foreign-key columns.
- Nutrients are `NOT NULL`, so unknown cannot be told apart from zero. No fiber column. No external (Brown) identifiers.
- Database and developer machine are on `America/Chicago`; Brown publishes menus in `America/New_York`. `pg` currently returns `DATE` values as JavaScript `Date` objects at local midnight, which hides a date-shift bug.

## Target MVP schema

★ = new table. Column names are a guide; the migrations are the final word.

```
★ users            id, display_name, created_at
  dining_locations + source_key (Brown's id) UNIQUE
  menus            + UNIQUE (dining_location_id, menu_date, meal_type)
  food_items       + source ('brown' | 'custom'), source_key, created_by_user_id,
                   + fiber_g; all nutrients nullable
                   + sodium_mg, sugars_g, saturated_fat_g (nullable), nutrition_incomplete,
                   + allergens text[], dietary_labels text[] (nullable)
  menu_items       + station (not null), PRIMARY KEY (menu_id, station, food_item_id),
                   + ON DELETE rules, index on food_item_id
★ meal_entries     id, user_id, entry_date, meal_slot, servings,
                   food_item_id, menu_id,
                   snapshot: food_name, serving_size, calories, protein_g, carbs_g, fat_g, fiber_g,
                   sodium_mg, sugars_g, saturated_fat_g (per serving), nutrition_incomplete,
                   created_at, updated_at
★ user_goals       id, user_id, effective_from, calories, protein_g, carbs_g, fat_g, fiber_g, created_at
```

Relationships:

```
dining_locations 1─* menus 1─* menu_items *─1 food_items
users 1─* meal_entries *─0..1 food_items        (entry keeps a snapshot)
users 1─* meal_entries *─0..1 menus             (where it was served, if any)
users 1─* user_goals
users 1─* food_items (custom foods only)
```

Extra nutrients and labels follow what Brown publishes (`docs/DATA_INGESTION.md`). Snapshots copy the extra nutrients and `nutrition_incomplete`; `user_goals` keeps calories and the four core nutrients.

`allergens` and `dietary_labels` hold Brown's values as published. `NULL` means unknown (custom foods); an empty array means Brown listed none. Neither means "safe".

## Design rules

### Stable identifiers

Our integer `id` is the key every table references. Brown's identifier is stored as `source_key` and used only to recognise a food or location on later ingestion runs. Never match foods by name (many foods share names like "Rice"). A Brown food's `source_key` is its type plus ID, e.g. `recipe:619`; a location's is Brown's `locationId`, e.g. `SHRP`. There is no fallback key: an item without an ID is skipped and reported.

### Duplicate prevention and idempotent ingestion

- `UNIQUE (dining_location_id, menu_date, meal_type)` on `menus`.
- `UNIQUE (source, source_key)` on `food_items` for Brown foods, plus a `CHECK` that Brown foods have a `source_key` and custom foods do not (`UNIQUE` allows repeated `NULL`s).
- `PRIMARY KEY (menu_id, station, food_item_id)` on `menu_items`, replacing (`menu_id`, `food_item_id`): the same food can be at two stations on one menu.
- `source_key` unique on `dining_locations`.
- Ingestion uses `INSERT … ON CONFLICT … DO UPDATE` inside a transaction, so running it twice gives the same result as once.

### Missing values vs zero

`NULL` means unknown, `0` means a real zero. Nutrient columns are nullable everywhere (foods, snapshots, goals). `SUM` skips `NULL`; the day summary also counts entries with unknown values so the UI can warn. In goals, `NULL` means "not tracked".

Brown sometimes counts an ingredient with unknown nutrition as zero, so a total can be too low. Those foods keep Brown's numbers and get `nutrition_incomplete = true`, so the UI can warn.

### Nutrition snapshots

Logging copies the food's name, serving size, per-serving nutrients, and `nutrition_incomplete` into the entry. Totals are `servings × snapshot`. When Brown corrects a food, the food row is updated in place; past entries keep their snapshot. Old menus show the food's current values (accepted trade-off; no food version history in the MVP).

### Servings

`servings NUMERIC(6,2)` with `CHECK (servings > 0)`. Serving sizes stay as Brown's text (e.g. "4 oz"), except Brown ingredients, which have only per-100 g values and are stored as "100 g". Gram-based portions are post-MVP. Store exact values; round only for display.

### Meals

- `menus.meal_type`: Brown's label (Breakfast, Brunch, Lunch, Dinner, All Day, …): when Brown served it. Free text, no `CHECK` list.
- `meal_entries.meal_slot`: when the user ate it; `CHECK (meal_slot IN ('breakfast','lunch','dinner','snack'))`.
- They are independent. The same food can be on many menus and logged in any slot any number of times. There is no separate `meals` table.

### Goals with history

Saving goals inserts a row effective from today; `UNIQUE (user_id, effective_from)` makes a second save on the same day replace that row. The goal for a date is the latest row with `effective_from <= date`. Days before any goal have none.

### Dates and timezones

- A calendar day is `DATE`: `menu_date`, `entry_date`, `effective_from`.
- A moment is `timestamptz`: `created_at`, `updated_at`.
- `menu_date` is Brown's local date (America/New_York).
- "Today" for logging is the user's local date, sent by the browser. The server never guesses it.
- `pg` returns `DATE` as a `"YYYY-MM-DD"` string and `NUMERIC` as a number (type parsers, task 1b).

### Integrity

- `CHECK` nutrients ≥ 0, servings > 0, valid `meal_slot` and `source`.
- Explicit `ON DELETE`: deleting a menu removes its `menu_items`; deleting a food sets `meal_entries.food_item_id` to `NULL` (the snapshot remains).
- Index every foreign-key column used in joins or filters, plus `meal_entries (user_id, entry_date)`.

### Ownership

Every personal row (`meal_entries`, `user_goals`, custom `food_items`) has a `user_id`. Until auth exists, the app uses user 1. Adding accounts later needs no schema change for these tables.

## Migrations

- Numbered files in `database/migrations/`, applied in order by `npm run migrate` (task 1a), recorded in `schema_migrations`.
- 001–004 are recorded as a baseline (already applied by hand).
- Never edit an applied migration; add the next number.
- Planned (task 2c, exact split decided then): nullable nutrients + fiber, sodium, sugars, saturated fat; `nutrition_incomplete`; allergens and dietary labels; `station` and the new `menu_items` key; source keys; unique and check constraints; delete rules and indexes; `users`; `meal_entries`; `user_goals`.
