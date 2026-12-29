# BrownBites: Roadmap

Plan globally, build one task at a time. Each task ends with verification, a `CURRENT_STATE.md` update, and Vincent's approval before the next one.

**Who:** *You* = Vincent writes the logic (Learning Mode; Claude gives skeletons, hints, reviews). *Claude* = Claude implements (Implementation Mode). *Together* = research and decisions.

## Phase 0: Docs and instructions (Claude)

- [x] 0. Blueprint written into the repo: CLAUDE.md files, PROJECT_SPEC, ARCHITECTURE (with Decisions log), DATABASE_DESIGN, ROADMAP, corrected CURRENT_STATE, WORKFLOW, Cursor pointer rules, mockups in `docs/design/`.
  - Fixes: out-of-date CURRENT_STATE; conflicting Cursor vs Claude rules.

## Phase 1: Backend foundation

- [x] **1a. Migration runner** (You)
  - `npm run migrate`; `schema_migrations` table; applies unapplied files in order, each in a transaction; 001–004 recorded as a baseline; one-time `menu_items` ownership fix (README).
  - Done when: running it twice applies nothing the second time; a failing migration rolls back and stops.
  - Fixes: no migration workflow; `menu_items` ownership.
- [x] **1b. pg type parsing** (You)
  - `NUMERIC` → number, `DATE` → `"YYYY-MM-DD"` string, configured once in `config/database.ts`.
  - Done when: `/menus/:id/foods` returns numbers and `/dining-locations/:id/menus` returns plain dates.
  - Fixes: numeric strings; date/timezone shift.
- [x] **1c. Errors and current user** (You, Claude scaffolds)
  - Central error middleware, `AppError`, 404 handler, current-user middleware (`req.userId = 1`).
  - Done when: an unknown route and a thrown `AppError` both return `{ success: false, error }` with the right status.
  - Fixes: no central error handling.
- [x] **1d. Tests and CI** (You write tests, Claude scaffolds config)
  - Trimmed scope: Vitest + Supertest on the server against `brownbites_test`; five tests (dining-locations list, non-numeric id, out-of-range id, unknown route, malformed JSON); GitHub Actions running type checks and tests on push and PR. Tests for the other endpoints move to 2c.
  - Done when: `npm test` passes locally and in CI.
  - Fixes: no tests; no CI.
- [x] **1e. Linting and formatting** (Claude, fully, in a separate session right after 1d)
  - ESLint + Prettier for client and server, wired into CI.
  - Done when: `npm run lint` and `npm run format:check` pass in both folders, locally and in CI.
  - Fixes: no linting or formatting.

## Phase 2: Data model

Order: 2b → 2c → 2a. The seed needs the `users` table and the final schema from 2c.

- [x] **2b. Brown dining site investigation** (Together, no code)
  - How https://menus.dining.brown.edu/ loads menus and nutrition (HTML, embedded JSON, API, JS rendering); terms and `robots.txt`; stable IDs; which nutrients, allergens, and dietary labels (incl. halal, kosher) are published; how far back history goes; how café-style locations like Andrews Commons structure meals; tool choice (fetch, HTML parser, Firecrawl, browser automation).
  - Output: `docs/DATA_INGESTION.md`, decisions on extra nutrients, labels, and the fallback food key.
- [ ] **2c. Schema migrations 005+** (You)
  - Per `docs/DATABASE_DESIGN.md`: nullable nutrients + fiber, sodium, sugars, saturated fat; `nutrition_incomplete`; allergens and dietary labels; `station` in the `menu_items` key; source keys, unique/check constraints, delete rules and indexes, `users`, `meal_entries`, `user_goals`. Foods API returns `id` and fiber.
  - Tests (You), moved from 1d: `/dining-locations/:id` (200, 404), `/dining-locations/:id/menus`, `/menus/:id/foods`.
  - Fixes: duplicates; stable food IDs; missing vs zero; fiber; schema drift.
- [ ] **2a. Seed script** (You)
  - Built-in user plus realistic sample dining data, written against the final 2c schema; safe to run repeatedly.
  - Fixes: no seed data.

## Phase 3: Frontend restructure (Claude)

- [ ] **3a.** Write `docs/UI_DESIGN.md` (screens, theme tokens, states). Open question: dark surfaces as in the mockups, or light, using the Brown palette.
- [ ] **3b.** `react-router`, `AppLayout`, nav, Brown theme, `useSelectedDate`, date and nutrition helpers with Vitest, TanStack Query setup.
- [ ] **3c.** Dining page on the existing APIs (replaces the single-page browser), nutrition disclaimer footer, WCAG AA check.
  - Remove the ESLint exemption for `useDiningBrowser.ts` from `client/eslint.config.js` (added in 1e) when that hook is replaced.

## Phase 4: Meal logging, end to end

- [ ] **4a.** Write `docs/API_SPEC.md` for entries and days (Together).
- [ ] **4b.** Entries endpoints (POST/PATCH/DELETE) with snapshots, and the first hand-written validator (You).
- [ ] **4c.** `GET /days/:date`: entries, totals (exact values, missing-value count) (You).
- [ ] **4d.** Food Details (add/edit), Meal Log, Dashboard totals (Claude).

## Phase 5: Goals

- [ ] **5a.** Goals endpoints with history ("latest on or before date") (You).
- [ ] **5b.** Goals page and Dashboard progress bars (Claude).

## Phase 6: Search and custom foods

- [ ] **6a.** Search SQL, `POST /foods` for custom foods, switch validation to Zod (You).
- [ ] **6b.** Add Food page and custom food form (Claude).

## Phase 7: Brown ingestion (You)

- [ ] **7a.** Extract → transform → load script (`npm run ingest -- --date`), idempotent upserts in a transaction, run summary, values checked against the source, never invents missing values.
  - Before starting: Vincent asks Brown Dining or OIT for permission to request the menu API (`esb-level1.brown.edu`) once a day. Its `robots.txt` could not be read (2b).
  - Also before starting: confirm every **Recheck** item in `docs/DATA_INGESTION.md` in term time, especially Andrews Commons and the other cafés.
- [ ] **7b.** Daily run on the developer's Mac (cron or launchd), ingesting every date in the feed (7 days when checked).
  - Fixes: no real data; historical menus only exist if captured daily.

**→ MVP complete.**

## Phase 8: Deployment

- [ ] **8a.** Choose a host and managed PostgreSQL.
- [ ] **8b.** Read-only demo mode with sample data.
- [ ] **8c.** Move the daily ingestion to a cloud scheduler.

## After the MVP

Accounts and authentication · recently logged and favorites · trends and analytics · weight tracking · AI recommendations · gram-based portions.

## Known issues and when they are fixed

| Issue | Task |
| --- | --- |
| CURRENT_STATE out of date | 0 |
| Cursor and Claude rules conflict | 0 |
| No migration runner; `menu_items` owned by `postgres` | 1a |
| Numeric columns returned as strings | 1b |
| `DATE` returned as timestamp; client slices it (timezone bug) | 1b |
| No central error handling | 1c |
| No tests, no CI | 1d |
| No linting or formatting | 1e |
| Two React lint rules are off for `useDiningBrowser.ts` | 3c |
| No seed data | 2a |
| No duplicate prevention (no UNIQUE constraints) | 2c |
| No stable Brown identifiers | 2b, 2c |
| Missing nutrients indistinguishable from zero | 2c |
| No fiber | 2c |
| Foods API does not return food `id` | 2c |
| No CHECK constraints, delete rules, or FK indexes | 2c |
| Only sample data | 7a |
| Historical menus require daily capture | 7b, 8c |
