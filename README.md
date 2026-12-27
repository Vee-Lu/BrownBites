# BrownBites

Nutrition tracking for Brown University dining: browse Brown menus, log meals, and track calories and nutrients against your goals.

- What it does and MVP scope: `docs/PROJECT_SPEC.md`
- How it is built: `docs/ARCHITECTURE.md`
- What works today: `docs/CURRENT_STATE.md`
- What comes next: `docs/ROADMAP.md`

## Stack

React + TypeScript + Vite + Tailwind CSS · Node.js + Express + TypeScript · PostgreSQL with `pg` and raw SQL

## Prerequisites

Node.js, npm, PostgreSQL (17 is used locally), Git.

## Local development

Backend:

```bash
cd server
cp .env.example .env    # then set DATABASE_URL
npm install
npm run dev             # http://localhost:3001
```

Frontend:

```bash
cd client
cp .env.example .env
npm install
npm run dev             # http://localhost:5173
```

## Database

Migrations live in `database/migrations/` and are applied from `server/` with:

```bash
npm run migrate
```

It runs every file not yet recorded in the `schema_migrations` table, in filename order, each in its own transaction. A failing migration is rolled back and stops the run. On a fresh database this creates the whole schema.

For a database where 001–004 were applied by hand before the runner existed, record them once without running them:

```bash
npm run migrate -- --baseline
```

On such a database, `menu_items` may also be owned by the `postgres` role while the other tables belong to your user. Fix it once as `postgres`, replacing `<your_role>`:

```sql
ALTER TABLE menu_items OWNER TO <your_role>;
```

Planned commands: `npm run seed`, `npm run ingest`.

## Tests

Server tests use a separate database named `brownbites_test`. Set it up once, from `server/`:

```bash
createdb brownbites_test
cp .env.test.example .env.test    # then set DATABASE_URL
npm run migrate:test
```

Then run them with `npm test`, or `npm run test:watch` to rerun on every save. After adding a migration, run `npm run migrate:test` again. The tests refuse to run against any other database.

## Linting and formatting

In `client/` or `server/`: `npm run lint` (ESLint), `npm run format` (Prettier, rewrites files) and `npm run format:check` (reports only). Prettier's settings are in `.prettierrc.json` at the repo root.

GitHub Actions runs linting, format checks, type checks and tests on every push and pull request (`.github/workflows/ci.yml`).

## Working with Claude and other agents

Start with `CLAUDE.md`. Folder rules live in `client/CLAUDE.md`, `server/CLAUDE.md`, and `database/CLAUDE.md`. Cursor rules in `.cursor/rules/` point to the same files. `docs/WORKFLOW.md` explains when to use a Project thread or a Code session.
