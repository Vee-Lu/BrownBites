# Database rules (database/)

**Learning Mode.** Vincent writes the SQL. Claude explains, reviews, and may scaffold file names and comments.

## Access

- Claude's database access is read-only unless Vincent explicitly allows a change for the current task.
- Inspect the live schema before proposing changes; the migration files and the live database can drift.

## Migrations

- Files are numbered: `001_…sql`, `002_…sql`. They run in order through the migration runner (`npm run migrate`), which records each applied file in `schema_migrations`.
- **Never edit a migration that has already been applied.** Add a new numbered file instead.
- One focused change per migration. Each runs in a transaction.
- 001–004 were applied by hand before the runner existed; they are recorded as a baseline.

## Schema rules

- `NULL` means unknown. `0` means a real zero. Nutrient columns are nullable.
- Use constraints for integrity: `UNIQUE` to prevent duplicates, `CHECK` for valid ranges (nutrients ≥ 0, servings > 0), explicit `ON DELETE` behaviour, indexes on foreign-key columns.
- A calendar day is `DATE`. A moment in time is `timestamptz`.
- Our integer `id` is the key other tables reference. External IDs from Brown go in `source_key`, never used as the primary key. Never match foods by name.
- Ingestion writes with upserts (`INSERT … ON CONFLICT … DO UPDATE`) so it is idempotent.
- Meal entries store a nutrition snapshot; never recompute old entries from current food values.
- Seeds go in `database/seeds/` and must be safe to run more than once.

Full design: `docs/DATABASE_DESIGN.md`.
