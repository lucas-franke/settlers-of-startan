# Task 1: Foundation

**Goal:** a running, styled, empty app with the final contracts in place, so four agents can work in parallel afterwards.
**Owns:** everything in the project root, `src/engine/types.ts`, `src/engine/index.ts`, `src/engine/data.ts`, `src/ui/`, `src/i18n/index.ts`, `src/i18n/common.ts`, `src/App.tsx`, `src/main.tsx`, `src/styles.css`.

## Steps

1. Scaffold Vite + React + TypeScript in the existing project folder. Keep `PLAN.md` and `docs/`. npm package name: `settlers-of-startan`. Install the packages from spec section 2 and add the scripts.
2. `git init`, `.gitignore` (node_modules, dist, test output). Do not commit; the coordinator does.
3. `src/engine/types.ts`: spec section 5, exactly.
4. `src/engine/data.ts`: box inventories, presets, printed harbours, preset lookup table, island ranges and `DEFAULT_CONFIG` (5 players, Seafarers, `mainland`, not large, 4 islands, printed harbours, no override, default rules from section 6).
5. `src/engine/index.ts`: exports every function of section 5. For now each is a stub in its own file with the final signature: `topology.ts`, `config.ts` (resolvePreset, islandRange, terrainLimits, seaRange), `generate.ts`, `evaluate.ts`, `edit.ts` (swapTiles), `pieces.ts` (pieceList, resourceStats), `link.ts`. Implement `topology.ts` for real, as in `docs/plan/reference/generator-reference.mjs`. The `generate.ts` stub returns a valid fixed `main56` board: run the reference once with a fixed seed and save the result as `src/engine/fixture.ts`. Reroll stubs return the board unchanged; the others return plausible values derived from the fixture.
6. `src/styles.css`: Tailwind with the colour, font and radius tokens of section 7. Import the two bundled fonts. Page background `sea`.
7. `src/ui/`: `Button` (primary `sun` pill, secondary, icon-only), `Segmented` (radio group), `Switch`, `Stepper` (− value +, buttons vanish at the limits without shifting the number), `Disclosure` (collapsible section). Build on `radix-ui` where it has the primitive. Labels, focus rings and 44 px targets included.
8. `src/i18n/`: `useT()` returns `t(key, vars?)`, typed keys, dictionaries per area merged in `index.ts`. Create empty `controls.ts`, `build.ts` and `board.ts` in the final form so nobody has to touch `index.ts`. `common.ts` holds resource names, box names and shared buttons. The language is passed in through a small React context.
9. Placeholder files with the final props for `BoardView`, `pieces.tsx`, `Tray` and `BuildView`; `App.tsx` with the wide and narrow layout of section 7 using them.
10. Short `CLAUDE.md` for the project: what it is, commands, "read docs/plan/spec.md first", file ownership.

## Tests

- Data: for each preset, terrain counts add up to the number of cells, number tokens to the producing tiles, harbour types to the harbour count, and the boxes in play contain enough of every piece.
- Topology: `base34` has 19 cells, 54 corners, 30 outer edges; `base56` 30 cells, 80 corners, 38 outer edges; `new56` 63 cells. Neighbours are symmetric. Adjacent cells share exactly two corners.
- `Stepper` and `Segmented` work by keyboard.

## Done when

`npm run check` and `npm run build` pass, `npm run dev` shows the layout with placeholders at 1280 × 800 and 390 × 844, and every import path named in the spec exists.
