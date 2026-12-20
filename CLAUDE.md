# Settlers of Startan

A small web app that replaces the map pages of the Catan rulebook: choose the game and house rules, get a fair random map, build it on the table. German and English, static site, no backend. Vite, React 19, TypeScript (strict), Tailwind CSS 4, zustand, Vitest, Playwright.

**Read `docs/plan/spec.md` first.** Its data tables and type signatures are verified: use them as they are, do not correct game numbers from memory. Task agents do not edit `PLAN.md` or `docs/`.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Dev server |
| `npm run check` | `tsc --noEmit` and all Vitest tests |
| `npm run build` | Type check and production build |
| `npm run preview` | Serve the build |
| `npm run e2e` | Playwright (set up in Task 6) |

## Ownership

| Path | Task |
|---|---|
| `src/engine/types.ts`, `index.ts`, `data.ts` | 1 |
| `src/engine/` (everything else) | 2 |
| `src/board/`, `src/i18n/board.ts` | 3 |
| `src/controls/`, `src/state/`, `src/i18n/controls.ts` | 4 |
| `src/build/`, `src/i18n/build.ts` | 5 |
| `src/ui/`, `src/i18n/index.ts`, `common.ts`, `styles.css`, project root | 1 |
| `App.tsx` (finishing), `e2e/` | 6 |

In the parallel phase touch only your own files and report changes needed elsewhere. Subagents do not commit and never run project-wide formatters.

## Conventions

- Import game logic and data from `src/engine` only.
- All visible text goes through `useT()`; add keys to your area's file in both languages. Shared names are in `common.ts`.
- Text sizes: only `text-sm` 14, `text-base` 16, `text-lg` 20, `text-xl` 28, `text-2xl` 40 (other sizes are removed). Colours and `rounded-control` are tokens in `src/styles.css`. Controls on the sea background sit inside `.on-sea`.
- Tests sit next to the code (`*.test.ts(x)`), run in jsdom without Vitest globals; add `// @vitest-environment node` for pure logic.
- "Build it" is opened by `App.tsx` (button below the tray, and `MobileBar`'s `onBuild`), not through the store.
