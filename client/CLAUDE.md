# Frontend rules (client/)

**Implementation Mode.** When a task is authorized, Claude may fully implement components, pages, routing, hooks, state, API integration, styling, responsiveness, and accessibility. Explain important decisions. Preserve working functionality.

## Stack and conventions

- React 19 + TypeScript + Vite + Tailwind CSS v4 (theme tokens in `src/index.css` under `@theme`).
- Routing: `react-router` (declarative mode). Routes are listed in `docs/ARCHITECTURE.md`.
- Server data: TanStack Query. Every query key comes from one file (`src/lib/queryKeys.ts`). Rule: a query key contains every value its `queryFn` uses.
- After a mutation, invalidate the affected keys (for entries: that day's key) so Dashboard and Meal Log stay in sync.
- All HTTP goes through `src/services/apiClient.ts`. No `fetch` in components.
- The selected date lives in the URL as `?date=YYYY-MM-DD`, read and written through `useSelectedDate()`.
- Dates are `"YYYY-MM-DD"` strings end to end. Never parse them with `new Date("YYYY-MM-DD")` (that is UTC midnight and shifts the day). Date math lives in `src/lib/dates.ts`.
- Nutrition values may be `null` (unknown). Display "—", never 0. Formatting lives in `src/lib/nutrition.ts`.
- Folder layout: `app/` (router, layout, nav), `pages/` (thin route files), `features/<feature>/` (components, hooks, API calls), `components/ui/` (shared UI), `lib/`, `services/`, `types/`.

## Design

- Mockups: `docs/design/*.png`. Follow their layout.
- Theme: Brown University palette (Red `#C00404`, Brown `#4E3629`, white, warm gray; gold as a rare accent). Do not use the Brown seal or logo.
- Mobile first. Bottom tab bar on small screens, top nav on wide screens.
- Accessibility: WCAG AA contrast, full keyboard use, visible focus, labelled controls, respect reduced motion.
- Every data view handles loading, error, and empty states.

## Testing

- Vitest for logic helpers (dates, nutrition math, formatting). Component tests are deferred.
- Run `npm run build` (type check + build) before calling a task done.

## Boundaries

- Do not change backend code, SQL, or migrations during a frontend task.
- Do not implement backend TODOs left for Vincent.
- Ask before adding any dependency not listed above.
