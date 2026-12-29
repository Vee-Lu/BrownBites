# BrownBites: Architecture

## Overview

```
React SPA (client/)  ──HTTP/JSON──▶  Express API (server/)  ──pg──▶  PostgreSQL
                                          ▲
                     npm run ingest ──────┘  (CLI, same repositories)
```

## Frontend (client/)

React 19, TypeScript, Vite, Tailwind CSS v4.

| Concern | Choice |
| --- | --- |
| Routing | `react-router` (declarative mode) |
| Server data | TanStack Query; all query keys in `src/lib/queryKeys.ts` |
| HTTP | `src/services/apiClient.ts` (existing); add post/patch/delete |
| Selected date | `?date=YYYY-MM-DD` in the URL via `useSelectedDate()` |
| Dates | `"YYYY-MM-DD"` strings only; helpers in `src/lib/dates.ts` |
| Tests | Vitest for helpers |
| Theme | Brown palette tokens in `src/index.css` |

Routes:

```
/                 Dashboard              ?date=
/log              Meal Log               ?date=
/dining           Dining                 ?date=&location=&meal=
/add              Add Food               ?date=&meal=
/foods/new        Custom food form       ?date=&meal=
/foods/:foodId    Food Details (add)     ?date=&meal=&menu=
/entries/:id      Food Details (edit)
/goals            Goals
```

Dashboard, Meal Log, and Dining render inside `AppLayout` (header + nav). The others render without tabs.

Folder layout:

```
src/
  app/            router, AppLayout, nav
  pages/          one thin file per route
  features/
    dashboard/ meal-log/ dining/ foods/ goals/
                  each: components, hooks, API calls
  components/ui/  ProgressBar, DateNavigator, Card, StatusMessage…
  lib/            dates.ts, nutrition.ts, queryKeys.ts
  services/       apiClient.ts
  types/
```

Existing code to reuse: `apiClient`, `StatusMessage`, `lib/format.ts`, `LocationCard`, `MenuPicker` (becomes meal-type pills), `FoodList` (becomes dining food rows), and the abort/stale-response logic in `useDiningBrowser` (replaced by TanStack Query in the Dining feature).

## Backend (server/)

Express 5, TypeScript, `pg` with raw parameterized SQL. No ORM.

```
Route → Controller → Service → Repository → PostgreSQL
```

| Layer | Job |
| --- | --- |
| Route | URL and method |
| Controller | Validate input, call service, send response |
| Service | Business rules: snapshots, totals, goal lookup |
| Repository | SQL only; optional `pg` client argument for transactions |

Shared pieces (validation arrives in Phase 4):

- Central error middleware → `{ success: false, error }` with the right status.
- `AppError(status, message)` thrown by controllers and services.
- Current-user middleware setting `req.userId` (placeholder user 1 until auth).
- `pg` type parsers: `NUMERIC` → number, `DATE` → `"YYYY-MM-DD"` string.
- Validation: hand-written for the first one or two endpoints, then Zod.

Response shape: `{ success: true, data }` or `{ success: false, error }`.

Planned endpoints (contracts go in `docs/API_SPEC.md` in Phase 4):

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/days/:date` | Entries, totals, missing-value count, and active goal for a day |
| POST | `/api/v1/entries` | Log a food (saves a snapshot) |
| PATCH | `/api/v1/entries/:id` | Change servings, meal, or date |
| DELETE | `/api/v1/entries/:id` | Remove an entry |
| GET | `/api/v1/foods/search?q=&date=` | Search dining and custom foods |
| GET | `/api/v1/foods/:id` | Food details |
| POST | `/api/v1/foods` | Create a custom food |
| GET | `/api/v1/goals?date=` | Goal active on a date |
| PUT | `/api/v1/goals` | Save goals effective today |
| GET | `/api/v1/dining-locations` (+ `/:id`, `/:id/menus?date=`) | Existing; add date filter |
| GET | `/api/v1/menus/:id/foods` | Existing; add food `id` and fiber |

Ingestion: `server/src/ingestion/`, run as `npm run ingest -- --date YYYY-MM-DD`. Extract (fetch Brown), transform (normalize to our schema), load (idempotent upserts in a transaction). Runs daily via cron/launchd on the developer's Mac until deployment, then on a cloud scheduler.

Testing: Vitest + Supertest against a separate `brownbites_test` database. CI: GitHub Actions runs linting, format checks, type checks and tests on each push and pull request.

## Database

See `docs/DATABASE_DESIGN.md`.

## AI (post-MVP)

The backend gathers user goals, remaining nutrition, preferences, and the current menu from PostgreSQL, filters candidates with normal code, and only then asks the LLM to rank or explain. The LLM never queries or writes the database and is never the source of nutrition facts.

## Decisions log

Newest first. One line each: date, decision, reason.

| Date | Decision | Reason |
| --- | --- | --- |
| 2026-12-28 | Allergens and dietary labels are `text[]` columns, not tables | They are short codes copied from Brown; arrays need no joins and still filter easily |
| 2026-12-28 | Entry snapshots include sodium, sugars, saturated fat, and `nutrition_incomplete`; goals do not | Food rows are updated in place, so uncopied values are lost; goal columns are easy to add later |
| 2026-12-28 | Permission from Brown Dining or OIT before 7a | The menu API's `robots.txt` could not be read and no terms cover automated access |
| 2026-12-28 | Ingest with plain `fetch`; no HTML parser, Firecrawl, or browser automation | Menus and nutrition are both served as JSON |
| 2026-12-28 | Food `source_key` is one text key, type plus ID (`recipe:619`); no fallback key | Brown looks foods up by type and ID; keeps Brown's ID format out of the schema |
| 2026-12-28 | Store sodium, sugars, and saturated fat besides the five core nutrients | Brown publishes them, and they are commonly tracked |
| 2026-12-28 | Keep Brown's numbers when nutrition is incomplete, and set `nutrition_incomplete` | Brown counts some unknown ingredients as zero; the flag warns users without inventing or discarding data |
| 2026-12-28 | Brown ingredients are stored per 100 g | Brown gives no portion values for them, and their portion size is not a serving |
| 2026-12-28 | `station` column on `menu_items`, part of its primary key | A menu has about 80 items; the same food can be at two stations; station names vary by day |
| 2026-12-28 | Keep a raw JSON copy of every menu response, ignored by Git | Brown keeps no past menus, so a parsing bug could otherwise lose data for good |
| 2026-12-28 | Phase 2 order is 2b → 2c → 2a | The seed inserts the built-in user, and `users` only exists after 2c; seeding before 2c would be rewritten |
| 2026-12-27 | `react-hooks/refs` and `react-hooks/set-state-in-effect` are off for `useDiningBrowser.ts` only, until 3c | The hook writes refs during render and sets state in effects; TanStack Query replaces that logic in Phase 3, so rewriting it now is wasted risk |
| 2026-12-27 | Server ESLint: `recommended` plus the two promise rules, not the full type-checked preset | Catches a forgotten `await`; the full preset mostly reports untyped query rows |
| 2026-12-27 | ESLint and Prettier per package, one shared `.prettierrc.json` (no semicolons, single quotes, 100 columns) | There is no root package; the settings match how most of the code was already written |
| 2026-12-26 | Task 1d trimmed to five tests; tests for the other endpoints move to 2c | They cover one full request path and the main client-error responses; the menus and foods queries change in 2c anyway |
| 2026-12-26 | Tests stop unless PostgreSQL reports the database name `brownbites_test` | Tests empty tables; one wrong `DATABASE_URL` would wipe development data |
| 2026-12-22 | Every error response is built in `errorHandler`; anything that is not an `AppError` returns a generic 500 and is logged | One response shape; internal details (SQL, stack traces) never reach the client |
| 2026-12-18 | `pg` parsers: `NUMERIC` via `Number`, `DATE` kept as the raw `"YYYY-MM-DD"` string; `BIGINT` left as a string for now | `NUMERIC(8,2)` fits exactly in a JS number and `Number` rejects junk that `parseFloat` would half-read; a JS `Date` shifts the day across timezones |
| 2026-12-18 | Baseline 001–004 with an explicit one-time `--baseline` flag, not by detecting existing tables | Explicit and predictable; a fresh database runs 001–004 normally |
| 2026-12-18 | Migration runner keeps its SQL in `src/scripts/migrate.ts`, not a repository | It is a CLI tool outside the request path, like `testDatabase.ts` |
| 2026-12-14 | Allergen and dietary labels (incl. halal, kosher) only where Brown publishes them | Wrong safety labels can harm users; never infer |
| 2026-12-14 | Phase 8: deploy with a read-only demo mode | Portfolio needs a live link; no auth yet |
| 2026-12-14 | CI with GitHub Actions in task 1d | Tests only help if they run on every change |
| 2026-12-14 | Daily ingestion run is part of the MVP | Brown's site likely keeps only recent menus; history exists only if captured daily |
| 2026-12-14 | Investigate Brown's site (2b) before schema migrations (2c) | Brown's IDs and published nutrients shape the columns |
| 2026-12-14 | `CLAUDE.md` files are the source of truth; Cursor rules point to them | Avoid two rule sets drifting apart |
| 2026-12-14 | Write 5 docs now; UI_DESIGN, API_SPEC, DATA_INGESTION when their phase starts | Docs written ahead of the work go stale |
| 2026-12-14 | Add-forward migrations + hand-written migration runner; baseline 001–004 | Never edit applied migrations; real-world practice |
| 2026-12-14 | Update food nutrition in place; rely on entry snapshots | Food version history is too complex for the MVP |
| 2026-12-14 | One flat `meal_entries` table with `meal_slot` | A separate `meals` table holds no information of its own |
| 2026-12-14 | Start with 5 core nutrients; add more after seeing Brown's data | Avoid columns nobody fills |
| 2026-12-13 | Placeholder user (`req.userId = 1`) until auth | Accounts deferred; schema already has `user_id` |
| 2026-12-13 | Vitest + Supertest with a separate test database | Real HTTP tests without touching dev data |
| 2026-12-13 | Hand-written validation first, then Zod | Learn what Zod replaces before using it |
| 2026-12-13 | TanStack Query for server data | Dashboard and Meal Log share day data and must refresh after edits |
| 2026-12-13 | Brown University palette; no seal or logo | On-brand without implying an official Brown product |
| 2026-12-13 | Vitest on the frontend for helpers | Date and nutrition helpers are where subtle bugs live |
| 2026-12-11 | `react-router` for multi-page navigation | Three tabs plus supporting pages |
| 2026-12-11 | Goal history (`effective_from`) | Past days keep the goal that was active then |
| 2026-12-11 | Selected date in the URL; tap entry to edit; 4 fixed log meals | Refresh-safe; discoverable; simple totals |
| 2026-12-10 | Frontend in Implementation Mode; backend, SQL, scraping, AI in Learning Mode | Vincent's learning focus is backend and data |
| 2026-12-09 | MVP: single built-in user, accounts later | Core tracking first; `user_id` keeps auth cheap to add |
| earlier | Raw SQL with `pg`, no ORM | Strengthen SQL and relational database skills |
