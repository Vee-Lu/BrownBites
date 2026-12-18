# BrownBites: Current State

Last updated: 2026-12-18 (task 1a).

## Current phase

Phase 1 (backend foundation). Task 1a (migration runner) is done and merged into `main` (PR #2). Follow-ups (baseline guard, migration rules) are on `feature/1a-followups`. Next task: **1b, pg type parsing** (`docs/ROADMAP.md`).

## What works

A read-only dining browser.

- Backend (Express 5 + TypeScript, `server/`, port 3001), layered Route → Controller → Service → Repository with parameterized SQL.
- Frontend (React 19 + Vite + Tailwind v4, `client/`, port 5173): one page (`App.tsx` + `useDiningBrowser`) listing halls, their menus, and a menu's foods, with loading, error, empty, and stale-request handling. API base URL from `VITE_API_URL`.
- Project MCP server `brownbites-postgres` (DBHub, `.cursor/`) for read-only schema access from Cursor.
- Migration runner (`server/src/scripts/migrate.ts`), run from `server/`:
  - `npm run migrate` applies every file in `database/migrations/` not yet in `schema_migrations`, in filename order. Each file runs in its own transaction together with its `schema_migrations` row. The first failure rolls back that file, stops the run and exits with code 1.
  - `npm run migrate -- --baseline` records 001–004 as applied without running them. Use it only on a database where they were applied by hand (already done on the local dev database). A fresh database uses plain `npm run migrate`.

## API endpoints

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/v1/health` | `{ "status": "ok" }`. No database. |
| GET | `/api/v1/dining-locations` | `{ success, data: [{ id, name }] }`, ordered by name |
| GET | `/api/v1/dining-locations/:id` | 200, 400 (id not a positive integer), 404 |
| GET | `/api/v1/dining-locations/:id/menus` | 200 or 400; unknown location returns `[]` |
| GET | `/api/v1/menus/:id/foods` | 200 or 400; rows have no `id` |

Behaviour to know:

- `NUMERIC` columns arrive as strings (`"180.00"`).
- `menu_date` arrives as a timestamp (`"2026-10-11T05:00:00.000Z"`); the client takes the first 10 characters, which only works west of UTC.
- No central error handling; Express 5 forwards async errors to its default handler.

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

Meal logging, goals, users, routing, seed data, tests, CI, linting, Brown ingestion, deployment, authentication, AI.

## Known issues

Tracked with their fix phase in `docs/ROADMAP.md` ("Known issues and when they are fixed").

## Verification log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-18 | Migration runner on the local dev database | `--baseline` recorded 001–004 (a repeat printed "Already recorded"); `npm run migrate` twice printed "Nothing to migrate."; a deliberately broken `005` exited 1, its table was rolled back and it was not recorded (test file then deleted); `menu_items` owner confirmed as the developer's role; `tsc --noEmit` passes |
| 2026-12-10 | Read-only live schema inspection (`psql`, read-only transaction) | Matches 001–004; issues listed in DATABASE_DESIGN |
| 2026-11-24 | Live API responses for existing endpoints | As described above |
