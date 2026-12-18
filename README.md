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

Planned commands (added during Phase 1 and 2): `npm run seed`, `npm test` (uses a separate `brownbites_test` database), `npm run ingest`.

## Working with Claude and other agents

Start with `CLAUDE.md`. Folder rules live in `client/CLAUDE.md`, `server/CLAUDE.md`, and `database/CLAUDE.md`. Cursor rules in `.cursor/rules/` point to the same files. `docs/WORKFLOW.md` explains when to use a Project thread or a Code session.
