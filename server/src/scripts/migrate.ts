/**
 * Migration runner — roadmap task 1a.
 *
 * Usage (from server/):
 *   npm run migrate                 apply every migration not yet recorded
 *   npm run migrate -- --baseline   record 001–004 as applied WITHOUT running them
 *                                   (only for a database where they were applied by hand)
 *
 * Every applied migration is recorded as one row in the `schema_migrations` table.
 */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PoolClient } from "pg";
import pool from "../config/database";

// src/scripts → src → server → repo root, then database/migrations.
// The same depth holds for the compiled dist/scripts/migrate.js.
const MIGRATIONS_DIR = path.resolve(__dirname, "../../../database/migrations");

// Applied by hand before this runner existed. `--baseline` records exactly these.
const BASELINE_FILES = [
    "001_create_dining_locations.sql",
    "002_create_menus.sql",
    "003_create_food_items.sql",
    "004_create_menu_items.sql",
];

/**
 * TODO 1: Create the `schema_migrations` table if it does not exist yet.
 *
 * Requirements:
 * - Columns: `filename` (text, primary key) and `applied_at` (timestamptz, defaults to now()).
 * - Safe to call on every run: it must not fail when the table already exists.
 */
async function ensureMigrationsTable(): Promise<void> {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
            filename TEXT PRIMARY KEY,
            applied_at TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

    `);
}

/**
 * TODO 2: Return the filenames already recorded in `schema_migrations`.
 *
 * Requirements:
 * - Returns a Set so "has this file been applied?" is a quick `applied.has(filename)`.
 */
async function getAppliedMigrations(): Promise<Set<string>> {
    const result = await pool.query<{filename: string}>(`
        SELECT filename FROM schema_migrations
    `);

    const files = new Set(result.rows.map(row => row.filename));
    
    return files;
}

/**
 * TODO 3: Return the migration filenames in MIGRATIONS_DIR, in the order they must run.
 *
 * Requirements:
 * - Only `.sql` files (ignore `.gitkeep`, editor files, etc.).
 * - Sorted so 001 runs before 002 before 010.
 * - Filenames only, not full paths.
 */
async function getMigrationFiles(): Promise<string[]> {
    const files = await readdir(MIGRATIONS_DIR);
    const sqlFiles = files.filter((file) => file.endsWith('.sql'));
    sqlFiles.sort();
    return sqlFiles;
}

/**
 * TODO 4: Apply ONE migration file inside a transaction.
 *
 * Requirements:
 * - Read the file's SQL from MIGRATIONS_DIR.
 * - Use ONE client from the pool for the whole transaction (pool.connect()), not pool.query().
 * - BEGIN → run the file's SQL → INSERT its filename into schema_migrations (parameterized) → COMMIT.
 * - If anything throws: ROLLBACK, then rethrow the error so the run stops.
 * - Always release the client, success or failure.
 */
async function applyMigration(filename: string): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const queryText = 'INSERT INTO schema_migrations(filename) VALUES($1)';
        const sqlQuery = await readFile(path.join(MIGRATIONS_DIR, filename), "utf8");
        
        await client.query(sqlQuery);
        await client.query(queryText, [filename]);

        await client.query("COMMIT");
        console.log(`Recorded ${filename}`);
    }
    catch (error) {
        await client.query("ROLLBACK");
        throw error;
    }
    finally {
        client.release();
    }
}

/**
 * TODO 5: Record BASELINE_FILES in schema_migrations WITHOUT running their SQL.
 *
 * Requirements:
 * - All rows are inserted in one transaction (all recorded, or none).
 * - Running --baseline twice must not fail (hint: ON CONFLICT).
 * - Print which files were recorded.
 */
async function recordBaseline(): Promise<void> {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const queryText = 'INSERT INTO schema_migrations(filename) VALUES($1) ON CONFLICT DO NOTHING';

        for (const file of BASELINE_FILES) {
            const res = await client.query(queryText, [file]);
            if (res.rowCount === 1) {
                console.log(`Recorded ${file}`);
            }
            else {
                console.log(`Already recorded ${file}`);
            }
        }
        await client.query("COMMIT");
    }
    catch (error){
        await client.query("ROLLBACK");
        throw error;
    }
    finally {
        client.release();
    }
    
}

/**
 * TODO 6: Tie it together.
 *
 * Requirements:
 * - Always ensure the migrations table exists first.
 * - With `--baseline` in process.argv: record the baseline and stop.
 * - Otherwise: apply every migration file that is not already applied, in order,
 *   printing each file applied. If none were pending, print that there was nothing to do.
 * - The first failure stops the run: later files are not attempted.
 * - On failure, print the error and set process.exitCode = 1.
 * - Always close the pool at the end (see testDatabase.ts), or the process will hang.
 */
async function main(): Promise<void> {
    try {
        await ensureMigrationsTable();

        if (process.argv.includes("--baseline")) {
            await recordBaseline();
            return; // the finally block below still runs and closes the pool
        }

        const applied = await getAppliedMigrations();
        const files = await getMigrationFiles();
        const pending = files.filter((file) => !applied.has(file));

        if (pending.length === 0) {
            console.log("Nothing to migrate.");
        }

        // A throw inside applyMigration leaves this loop at once, so later files are not attempted.
        for (const file of pending) {
            await applyMigration(file);
        }
    }
    catch (error) {
        console.error("Migration failed:", error);
        process.exitCode = 1;
    }
    finally {
        await pool.end();
    }
}

main();
