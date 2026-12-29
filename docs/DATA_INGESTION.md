# BrownBites: Data Ingestion

How Brown publishes its menus and nutrition, and the rules our ingestion (Phase 7) follows. Written in task 2b.

**Evidence:** observed on 2026-12-28, during winter break, when only Verney-Woolley had menus: 609 menu rows, 164 distinct foods, and nutrition for 5 foods (3 recipes, 2 ingredients). Anything marked **Recheck** must be confirmed in term time, before 7a.

## Sources

| Data | Request | Returns |
| --- | --- | --- |
| Menus | `GET https://esb-level1.brown.edu/services/oit/sys/brown-dining/v1/menus` | JSON: every location, date, meal, station and item (about 80 KB) |
| Nutrition | `GET https://menus.dining.brown.edu/api/get_nutrition?id=619&type=recipe` | JSON: one food |

`https://menus.dining.brown.edu/` is a Next.js page that loads both in the browser. Its HTML contains no menu data. Both endpoints are undocumented and can change without notice.

**Tool: plain `fetch`.** No HTML parser, Firecrawl, or browser automation. Plain requests are confirmed for nutrition only; the menu API has not been tested outside a browser.

## Access rules

| Host | `robots.txt` |
| --- | --- |
| `dining.brown.edu` | Public pages allowed; admin, search and similar paths blocked |
| `menus.dining.brown.edu` | None (404) |
| `esb-level1.brown.edu` | Unreadable: the connection was reset on both attempts |

No terms covering automated access to the dining data were found. That is not permission.

- **Before 7a:** Vincent asks Brown Dining or OIT for permission to request the menu API once a day.
- One menu request per run. Nutrition requests go one at a time, with a pause between them.
- Never disguise the client as a browser to get around a block.

## Menu feed

```
location → date → meal → station → item
```

| Field | Example | Use |
| --- | --- | --- |
| `locationId`, `name` | `VW`, `Verney-Woolley` | `dining_locations.source_key`, `name` |
| key in `meals` | `2026-12-28` | `menus.menu_date` |
| `meal` | `All Day` | `menus.meal_type` |
| `menu.hours`, `menu.banner` | start and end times, `null` | Not stored |
| `stations[].name` | `Salad Bar` | `menu_items.station` |
| `stations[].stationId` | `26` | Not stored |
| `itemId`, `itemType` | `619`, `recipe` | `food_items.source_key` |
| `item` | `Rotisserie Style Chicken` | `food_items.name` |
| `allergens`, `icons` | `["SOY"]`, `["HL", "VGN"]` | Allergens and dietary labels |

Locations seen: `AC` Andrews Commons, `BR` Blue Room, `IVY` Ivy Room, `JOS` Josiah's, `SOE` School of Engineering, `SHRP` Sharpe Refectory, `VW` Verney-Woolley. Campus Market was not in the feed, so ingestion must accept new locations.

## Identifiers

- **Food key:** `itemType:itemId` as one text `source_key`, e.g. `recipe:619`. Brown looks foods up by type plus ID, so the ID alone is not enough. Build the key in one function.
- **No fallback key.** Every row had an ID. If one is missing, skip the item and report it. Never match by name.
- Names are display text. They can change, and some have trailing spaces or symbols (`*Spinach, Baby`).
- **Recheck:** IDs stay the same across semesters and match between locations.

## Nutrition

15 values are published: calories, fat, saturated fat, trans fat, cholesterol, sodium, carbohydrates, fiber, sugars, added sugars, protein, vitamin D, calcium, iron, potassium.

**Stored:** calories, protein, carbs, fat, fiber, sodium, sugars, saturated fat.

- Calories are a number. The other amounts are text with units (`"46.37g"`, `"815.89mg"`): check the unit when parsing.
- An absent or unparseable value is `NULL`, never `0`.

| | Recipe | Ingredient |
| --- | --- | --- |
| `baseValues` (per 100 g) | Yes | Yes |
| `portionValues` | Yes | `null` |
| Portion size | `8.17 oz` | `1.5 oz/pcs`, `7.6 oz/cup` |
| **We store** | Portion values, serving size `8.17 oz` | Per-100 g values, serving size `100 g` |

An ingredient's portion size is not a serving (7.6 oz of olive oil is a whole cup), so it is not used.

### Incomplete values

Some totals are too low. Brown Butter Banana Bread (`recipe:3525`) lists flour second, but shows 17.06 g carbs, of which 16.96 g is sugar. Its ingredient text says the flour's nutritive value is "not available at this time", so the flour appears to be counted as zero.

- Store Brown's numbers unchanged.
- Set `nutrition_incomplete` when the ingredient text contains "not available at this time" (ignore case). Match only that phrase, because the words before it vary and include typos.
- The flag does not catch every case, so the general nutrition disclaimer is still needed.

## Allergens and dietary labels

| Kind | Seen | Not seen |
| --- | --- | --- |
| Dietary | `VGTN` vegetarian, `VGN` vegan, `HL` halal, `SO` fried in shared oil | `KSHR` kosher (supported by Brown's site) |
| Allergens | Alcohol, coconut, dairy, egg, fish, sesame, soy, tree nuts, wheat/gluten | Peanuts, shellfish |

- Store them exactly as published, including new values.
- An empty list means "not labelled", never "safe" or "does not contain". Ground cinnamon, for example, has no vegan label.
- Brown says it does not carry over manufacturers' "may contain" warnings. The app should say so too.
- Vegan foods are not also tagged vegetarian. A vegetarian filter must include both.

## History

The feed covered 7 days: today and the next 6. The app requests it without a date, and no past menus were found. **Our history starts with the first run.**

- Save every date in the response. `--date` can only filter those days.
- Each date gets about seven chances to be captured, so a day or two without a run loses late changes, not whole days.
- Nutrition is current values only. Entry snapshots protect past logs.
- Keep each raw menu response as a dated JSON file in a Git-ignored folder, so it can be reprocessed.
- **Recheck:** the window is still 7 days in term time.

## Meals, stations and cafés

- `meal_type` is free text. Only `All Day` was seen, so do not restrict it to a fixed list.
- `All Day` does not map to a `meal_slot`. No default; the user picks (`docs/PROJECT_SPEC.md`).
- **Station:** a `station` column on `menu_items`, included in the primary key, because the same food can be at two stations on one menu (17 times that week). Station names change from day to day (`Salad Bar`, `Salad Bar 12pm-6pm`), so they are display text, not an identity.
- Some items are whole stations. `VW - From The Garden` (`recipe:3029`) is 27.41 oz and 1,391 calories, and appears to be the entire salad bar. Nothing marks these, so store them as published and always show the serving size.
- **Recheck: Andrews Commons and the other cafés.** They were closed, so their structure in the feed is unknown. Brown's site describes Andrews as à la carte, with lunch (11 AM–4 PM), dinner (4–8 PM) and pizza (8–9 PM).

## Rules for a run

1. Fetch the menu feed once. If the request fails or the shape is unexpected, stop without changing the database.
2. Save the raw response.
3. Fetch nutrition for foods we do not have yet. Check the body, not just the status: errors return HTTP 200 with `"success": false`.
4. In a transaction, upsert locations, foods and menus. For each menu in the feed, make `menu_items` match it exactly, removing foods Brown removed.
5. Never delete a menu because its date is missing from the feed. Past days always drop out.
6. A location with no dates may be closed or may be a fault: leave its saved menus alone and report it.
7. Use Brown's dates as written (America/New_York). Do not convert them.
8. Print a summary: rows added, updated and removed; skipped items; incomplete foods; empty locations.

## Changes for 2c

Additions to the target schema in `docs/DATABASE_DESIGN.md`:

- `food_items`: `sodium_mg`, `sugars_g`, `saturated_fat_g` (nullable), `nutrition_incomplete`, `allergens` and `dietary_labels` (`text[]`, nullable).
- `meal_entries`: the snapshot also copies the three extra nutrients and `nutrition_incomplete`. `user_goals` does not change.
- `food_items`: `CHECK` that Brown foods have a `source_key` and custom foods do not. `UNIQUE` alone allows repeated `NULL` keys.
- `menu_items`: `station` (not null), primary key (`menu_id`, `station`, `food_item_id`).

## Open questions

| Question | Decide by |
| --- | --- |
| How often is nutrition refreshed for foods we already have? | 7a |
| Does Brown give permission, and does plain `fetch` work on the menu API? | 7a |
| All items marked **Recheck** | 7a |
