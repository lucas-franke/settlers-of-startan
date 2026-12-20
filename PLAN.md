# Settlers of Startan: build plan

A small web app that replaces the map pages of the rulebook. Pick players and expansion, choose your house rules, get a fair random map, then build it on the table with an exact list of tiles, number tokens and harbours.

Made for one family, mostly 5 to 6 players with Seafarers, used on a tablet or phone next to the table.

## How this plan is organised

| File | Who reads it |
|---|---|
| `PLAN.md` (this file) | The coordinating session |
| `docs/plan/spec.md` | **Every** agent, in full, before starting |
| `docs/plan/task-1-foundation.md` to `task-7-review.md` | The agent doing that task |
| `docs/plan/reference/generator-reference.mjs` | Task 2. A working, measured prototype of the map generator |
| `docs/plan/reference/check.mjs` | Proof script: `node docs/plan/reference/check.mjs` |

## Order of work

```
Phase 1            Phase 2 (four agents in parallel)      Phase 3           Phase 4
                   ┌─ Task 2  Map engine ────────┐
Task 1 Foundation ─┼─ Task 3  Board drawing ─────┼─ Task 6 Integration ─ Task 7 Review
                   ├─ Task 4  Controls and state ┤
                   └─ Task 5  Build-it mode ─────┘
```

- Phase 2 agents share one working folder. They never edit the same files; ownership is in the spec, section 8.
- Task 1 ships stubs with the final function signatures, so phase 2 agents never wait for each other.
- Start a phase only when every task of the previous phase meets its "Done when" list.

## Instructions for the coordinating session

1. Run every task with the Agent tool: `subagent_type: "general-purpose"`, `model: "sonnet"`, except Task 7 (review): `model: "opus"`, `effort: "medium"` (user's choice). Send the four phase 2 agents in one message so they run in parallel.
2. Use this prompt, with the task file filled in:

   > You are building part of a web app in this project folder. First read `docs/plan/spec.md` completely, then `docs/plan/task-N-….md`, and do exactly that task. The spec's data tables and type signatures are verified: use them as they are and do not look up or "correct" Catan numbers from memory. Only touch the files your task owns. If something in the spec blocks you, choose the smallest sensible solution and report it. Finish by running `npm run check` and report: what you built, the command output, any deviation from the spec, anything left open.

3. After each phase, run `npm run check` yourself. If it fails, send the error back to the agent that owns the file (SendMessage), instead of fixing it across boundaries.
4. Commit after each phase (Task 1 runs `git init`; local only, never push).
5. Do not add features that are not in the task files. Ideas go to "Later" below.

## Decisions already made

| Topic | Decision | Why |
|---|---|---|
| Players | 3, 4, 5, 6 | 5 and 6 share the same maps, as in the official books |
| Start setting | 5 players, Seafarers on, "Main island" | The family's usual game |
| Rules that cannot be met | Show the best map and name the broken rule | Never fail silently, never hang |
| Sharing | The map itself is stored in the link | Others at the table open the same map; old links survive generator changes |
| Language | German and English, following the browser, with a switch | Family game, German edition |
| Backend | None. Static site, settings stay on the device | Nothing to run or maintain |
| Hosting | GitHub Pages (chosen by the user). Creating the repository and pushing happen only after they confirm | Free, https, so the app installs and works offline |
| Artwork | Own simple drawings. No Catan logo, scans or tile art | Not our property |

## Later (not in this build)

Print view, locking single tiles, saved favourites, 2-player variant, Cities & Knights, fog island and other scenario rules.
