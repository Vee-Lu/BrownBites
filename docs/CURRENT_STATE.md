# BrownBites: Current State

Last updated: 2026-12-28 (2b).

## Current phase

Phase 2 (data model) is in progress; Phase 1 (backend foundation) is complete. Task 1a (migration runner): done (PRs #2, #3). Task 1b (pg type parsing): done (PR #4). Task 1c (errors and current user): done (PRs #5, #6). Task 1d (tests and CI): done (PR #7). Task 1e (linting and formatting): done (PR #9). Task 2b (Brown dining site investigation): done (PR #TBD); findings in `docs/DATA_INGESTION.md`. Next task: **2c, schema migrations 005+**, then 2a (`docs/ROADMAP.md`).

## What works

A read-only dining browser.

- Backend (Express 5 + TypeScript, `server/`, port 3001), layered Route → Controller → Service → Repository with parameterized SQL.
- Frontend (React 19 + Vite + Tailwind v4, `client/`, port 5173): one page (`App.tsx` + `useDiningBrowser`) listing halls, their menus, and a menu's foods, with loading, error, empty, and stale-request handling. API base URL from `VITE_API_URL`.
- Project MCP server `brownbites-postgres` (DBHub, `.cursor/`) for read-only schema access from Cursor.
- Migration runner (`server/src/scripts/migrate.ts`), run from `server/`:
  - `npm run migrate` applies every file in `database/migrations/` not yet in `schema_migrations`, in filename order. Each file runs in its own transaction together with its `schema_migrations` row. The first failure rolls back that file, stops the run and exits with code 1.
  - `npm run migrate -- --baseline` records 001–004 as applied without running them. Use it only on a database where they were applied by hand (already done on the local dev database). A fresh database uses plain `npm run migrate`.
- `pg` type parsers, registered globally in `server/src/config/database.ts` before the pool is created: `NUMERIC` → JS number (`Number`), `DATE` → the raw `"YYYY-MM-DD"` string. `pg` does not call parsers for `NULL`, so nulls stay `null`.
- Central error handling: throw `AppError(status, message)` (`server/src/utils/AppError.ts`) and `errorHandler` sends `{ success: false, error }`. Unexpected errors are logged on the server and return a generic 500. Unknown routes return a JSON 404 (`notFound`).
- Current user: `currentUser` middleware sets `req.userId = 1` on every request. No endpoint uses it yet.
- Server tests (Vitest + Supertest, `server/tests/`), run from `server/` with `npm test` or `npm run test:watch`. They use the `brownbites_test` database from `server/.env.test` (`npm run migrate:test` applies migrations to it). `tests/globalSetup.ts` stops the run if the connected database has any other name. Test files run one at a time because they share the database.
- `npm run typecheck` in `server/` covers `src` and `tests` (`tsconfig.test.json`); `npm run build` compiles only `src`.
- CI (`.github/workflows/ci.yml`), on every push and pull request: server lint, format check, type check, migrations on an empty PostgreSQL 17, and tests; client lint, format check, type check and build.
- Linting and formatting, run from `client/` or `server/`: `npm run lint`, `npm run format` (rewrites files), `npm run format:check`. Two React rules are off for `useDiningBrowser.ts` only, until 3c.

## API endpoints

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/v1/health` | `{ "status": "ok" }`. No database. |
| GET | `/api/v1/dining-locations` | `{ success, data: [{ id, name }] }`, ordered by name |
| GET | `/api/v1/dining-locations/:id` | 200, 400 (id not a positive integer), 404 |
| GET | `/api/v1/dining-locations/:id/menus` | 200 or 400; unknown location returns `[]` |
| GET | `/api/v1/menus/:id/foods` | 200 or 400; rows have no `id` |

Behaviour to know:

- `NUMERIC` columns arrive as numbers (`180`).
- `menu_date` arrives as a plain date (`"2026-10-11"`). The client's `menuDateKey()` and `nutritionNumber()` still accept the old shapes; clean-up is left to Phase 3.
- `BIGINT` (e.g. `COUNT(*)`) still arrives as a string; to handle when totals arrive (4c).
- Bad input returns 400, including a malformed JSON body (`errorHandler`) and an id that is not a whole number from 1 to 2147483647, the PostgreSQL `INTEGER` maximum (`parseId` in `server/src/utils/parseId.ts`; use it for every `:id`).

## Database

Verified read-only on 2026-12-10. The live schema **matches** migrations 001–004. Full details and the target design: `docs/DATABASE_DESIGN.md`. All tables are owned by the developer's role (`menu_items` ownership fixed 2026-12-18).

| Table | Rows | Notes |
| --- | --- | --- |
| `dining_locations` | 3 | Sharpe Refectory, Verney-Woolley, Andrews Commons |
| `menus` | 3 | Sample, all 2026-10-11 |
| `food_items` | 1 | Grilled Chicken; identity primary key |
| `menu_items` | 1 | Column is `food_item_id` |
| `schema_migrations` | 4 | `filename` text PK, `applied_at` timestamptz; created by the runner; 001–004 recorded as the baseline |

Corrections to the previous version of this file: `food_items.id` is an identity primary key, and `004_create_menu_items.sql` already uses `food_item_id`.

## Not started

Meal logging, goals, users, routing, seed data, Brown ingestion, deployment, authentication, AI.

## Known issues

Tracked with their fix phase in `docs/ROADMAP.md` ("Known issues and when they are fixed").

## Verification log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-28 | Brown site investigation (2b, research only) | Winter break: only Verney-Woolley had menus. Read 7 days of menus (609 rows, 164 foods) from Brown's own page in a browser, and nutrition for 5 foods. Not verified: plain `fetch` on the menu API, café menus, and ID stability across semesters |
| 2026-12-27 | Linting and formatting (1e) | `npm run lint` and `npm run format:check` pass in both folders, also after `npm ci` in a clean copy; server type check and 5 tests pass; client build passes; `npm run migrate:test` prints "Nothing to migrate."; a deliberate lint error and a deliberate formatting error each made the matching check exit 1 in both folders. CI passed on GitHub for PR #9 and the merge to `main` |
| 2026-12-26 | Tests and CI (1d) | `npm test`: 5 passed; `npm run typecheck` passes; breaking the app five ways (no `ORDER BY`, no upper id limit, no integer check, no `notFound`, no JSON branch) made exactly the matching test fail each time; pointing the tests at `brownbites` stops the run; the CI commands pass in a clean copy without `.env` files. CI passed on GitHub for the push, PR #7 and the merge to `main` |
| 2026-12-22 | 1c follow-ups | `tsc --noEmit` passes; over HTTP: malformed JSON body 400, out-of-range id 400 on all three `:id` endpoints, 2147483647 is accepted (404, no such location), valid ids still 200; an unexpected error still returns the generic 500 |
| 2026-12-22 | Errors and current user (1c) | `tsc --noEmit` passes; over HTTP: unknown route 404, `/dining-locations/abc` 400, `/dining-locations/999` 404, out-of-range id 500 with a generic message and the full error only in the server log, all as `{ success: false, error }`; all five existing endpoints still return 200 with data; `req.userId` is 1 in a temporary route on the real app |
| 2026-12-18 | pg type parsing (1b) | `tsc --noEmit` passes; `GET /menus/1/foods` returns `"calories":180,"protein_g":35,"carbs_g":0,"fat_g":4`; `GET /dining-locations/1/menus` returns `"menu_date":"2026-10-11"`; client page in the browser shows Sharpe's menus on Sunday, October 11 and Grilled Chicken at 180 cal, 35/0/4 g, no console errors. `NULL` handling not testable yet (all nutrient columns are `NOT NULL` until 2c) |
| 2026-12-18 | Migration runner on the local dev database | `--baseline` recorded 001–004 (a repeat printed "Already recorded"); `npm run migrate` twice printed "Nothing to migrate."; a deliberately broken `005` exited 1, its table was rolled back and it was not recorded (test file then deleted); `menu_items` owner confirmed as the developer's role; `tsc --noEmit` passes |
| 2026-12-10 | Read-only live schema inspection (`psql`, read-only transaction) | Matches 001–004; issues listed in DATABASE_DESIGN |
| 2026-11-24 | Live API responses for existing endpoints | As described above |
