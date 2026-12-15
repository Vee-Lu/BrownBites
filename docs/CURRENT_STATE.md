# BrownBites: Current State

Last updated: 2026-12-14 (Phase 0).

## Current phase

Phase 0 (docs and instructions) is in review. Next task: **1a, migration runner** (`docs/ROADMAP.md`).

## What works

A read-only dining browser.

- Backend (Express 5 + TypeScript, `server/`, port 3001), layered Route → Controller → Service → Repository with parameterized SQL.
- Frontend (React 19 + Vite + Tailwind v4, `client/`, port 5173): one page (`App.tsx` + `useDiningBrowser`) listing halls, their menus, and a menu's foods, with loading, error, empty, and stale-request handling. API base URL from `VITE_API_URL`.
- Project MCP server `brownbites-postgres` (DBHub, `.cursor/`) for read-only schema access from Cursor.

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

Verified read-only on 2026-12-10. The live schema **matches** migrations 001–004. Full details and the target design: `docs/DATABASE_DESIGN.md`.

| Table | Rows | Notes |
| --- | --- | --- |
| `dining_locations` | 3 | Sharpe Refectory, Verney-Woolley, Andrews Commons |
| `menus` | 3 | Sample, all 2026-10-11 |
| `food_items` | 1 | Grilled Chicken; identity primary key |
| `menu_items` | 1 | Column is `food_item_id`; owned by the `postgres` role |

Corrections to the previous version of this file: `food_items.id` is an identity primary key, and `004_create_menu_items.sql` already uses `food_item_id`.

## Not started

Meal logging, goals, users, routing, migration runner, seed data, tests, CI, linting, Brown ingestion, deployment, authentication, AI.

## Known issues

Tracked with their fix phase in `docs/ROADMAP.md` ("Known issues and when they are fixed").

## Verification log

| Date | Check | Result |
| --- | --- | --- |
| 2026-12-10 | Read-only live schema inspection (`psql`, read-only transaction) | Matches 001–004; issues listed in DATABASE_DESIGN |
| 2026-11-24 | Live API responses for existing endpoints | As described above |
