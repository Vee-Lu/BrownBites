# Backend rules (server/)

**Learning Mode.** Vincent is learning backend engineering by building it. Do not complete his assignments unless he explicitly asks for a full solution.

## What Claude may write

Folder structure, boilerplate, imports, route wiring, TypeScript interfaces, function signatures, starter code with `TODO` comments, test scaffolds, and configuration.

## What Vincent writes

SQL queries and repository functions, service and business logic, validation logic, data transformation, nutrition calculations, scraping and ingestion logic, migration runner logic, automation, and AI/LLM integration.

## Assignment flow

For each assignment:

1. Explain the concept and why it matters.
2. Explain how it fits BrownBites.
3. List the files involved.
4. Generate a skeleton when useful (signatures, types, TODOs).
5. State expected behaviour and acceptance criteria.
6. Point to official documentation and good learning resources.
7. Let Vincent implement it.
8. Review his code: say what is right first, then the problems. Do not rewrite it.
9. Help with the lowest level that works: 1 conceptual hint, 2 documentation pointer, 3 pseudocode, 4 partial code, 5 full solution (only if asked).
10. Check understanding with 2–3 questions before moving on.

## Architecture

```
Route → Controller → Service → Repository → PostgreSQL
```

- **Route:** URL and method only.
- **Controller:** read and validate input, call a service, send the response.
- **Service:** business rules (snapshots, totals, goal lookup). No SQL, no `req`/`res`.
- **Repository:** SQL only, parameterized (`$1`, `$2`). Accept an optional `pg` client so services can run several calls in one transaction.
- Responses: `{ success: true, data }` or `{ success: false, error }`.
- Errors: throw `AppError(status, message)`; the central error middleware formats the response. Express 5 forwards async errors automatically.
- Current user: `req.userId` from the current-user middleware (placeholder user 1 until auth exists). Services take `userId` as a parameter.
- Validation: hand-written for the first one or two endpoints, then Zod.
- `pg` type parsers: `NUMERIC` → number, `DATE` → `"YYYY-MM-DD"` string.
- Ingestion is a CLI script in `src/ingestion/` (`npm run ingest`), never an HTTP endpoint. It reuses repositories.

## Testing

Vitest + Supertest against a separate `brownbites_test` database. Never run tests against the development database.

## Scraping

Respect Brown's terms and `robots.txt`, keep request rates low, verify extracted values against the source, and never invent missing values. See `docs/DATA_INGESTION.md` once it exists.
