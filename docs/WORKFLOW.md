# Where to work

Plan in a Project thread, build in a fresh Claude Code session per task, and let the repo carry the memory between them. No session remembers earlier ones; each reads `CLAUDE.md`, `docs/ROADMAP.md`, and `docs/CURRENT_STATE.md`.

| Where | Use it for | Example |
| --- | --- | --- |
| New thread in the BrownBites Project | Planning, design questions, reviewing finished work, deciding what comes next | "Plan the Brown site investigation (2b)" |
| New Claude Code session | One roadmap task of hands-on work | "Do task 1a: migration runner" |

Rules of thumb:

- One task per session. A whole phase is too big; long sessions get cluttered.
- One active implementation task at a time.
- If the answer changes code, use a Code session. If it changes the plan, use a Project thread.
- A decision counts only once it is written into the repo docs (usually the Decisions log in `docs/ARCHITECTURE.md`).

## Session loop

1. Read `CLAUDE.md`, then `docs/ROADMAP.md`, then `docs/CURRENT_STATE.md`.
2. Pick the next unchecked task; confirm scope and acceptance criteria.
3. Work on a feature branch, in the right mode (Learning Mode for backend and database, Implementation Mode for frontend).
4. Verify with tests and the acceptance criteria.
5. Update `docs/CURRENT_STATE.md` and tick the task in `docs/ROADMAP.md`.
6. Nothing is committed, pushed, or merged without Vincent's OK.

## Starter prompt

```
Read CLAUDE.md, docs/ROADMAP.md and docs/CURRENT_STATE.md.
Then start the next unchecked roadmap task: [task id, e.g. 1a].
Follow the mode for that area (Learning Mode for backend/database, Implementation Mode for frontend).
Confirm scope and acceptance criteria with me before writing code.
```
