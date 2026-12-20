# Task 2: Map engine

**Goal:** replace the engine stubs with the real generator, rule checks, piece lists and links.
**Owns:** `src/engine/` except `types.ts`, `index.ts`, `data.ts`. Pure TypeScript, no React, no DOM.

## Start here

Read and run `docs/plan/reference/generator-reference.mjs` and `check.mjs`. The algorithm, cost weights, iteration counts and retry limit are tuned and measured. **Port them, do not redesign them.** Rename and type freely.

How it works: four stages (land and sea, terrain, numbers, harbours). Each stage starts from a random arrangement of exactly the right pieces and only ever swaps two of them, accepting worse steps less and less often, until no rule is broken. Up to 8 full attempts; the one that breaks the fewest rules wins.

## Steps

1. `rng.ts`: mulberry32 and shuffle.
2. `config.ts`:
   - `resolvePreset`: table in spec 3.3. With `terrainOverride`, replace those counts, let `sea` fill the rest and adjust the number tokens with `deriveNumbers` from the reference. Without changes, return the official numbers untouched.
   - `terrainLimits`: sum of the boxes in play. `seaRange`: from 20 % of the cells (rounded up) to the sea tiles available (19, or 26 for 5–6 players).
   - Single counts above `terrainLimits` are lowered to the limit. If the sea then falls outside `seaRange`, ignore the override and use the official counts. Never throw.
3. `generate.ts`: the pipeline. Base maps use the harbour positions of spec 3.4; with `shuffled`, shuffle the types and respect `harbourAwayFromOwnResource`.
   - `rerollNumbers` and `rerollHarbours` run only their stage on the given board. The board may have been swapped or opened from a link, so take the piece counts from the board, not from the config.
4. `evaluate.ts`: checks a finished board against the rules, written separately from the generator's cost functions, so the two verify each other. Returns the cells involved for each broken rule, merged into one violation per rule.
   - `islandCount` for shapes `mainland` and `islands`, `harbourCount` if fewer harbours fit than planned, `noLakes` always.
   - Skip rules that do not apply (comments in `Rules`). Skip harbour rules for printed harbours.
5. `edit.ts`: `swapTiles` for two different land cells; returns the same board for anything else. Harbours stay in place.
6. `pieces.ts`: counts from the board itself, split over the boxes in the order of spec 3.1. Only rows with a total above 0. Terrain order: wood, wool, grain, brick, ore, gold, desert, sea.
7. `link.ts`: spec section 5, "Link format".

## Tests

- **All presets, 200 seeds each, default rules:** piece counts exact, `evaluateBoard` returns `[]`, same seed gives the same board.
- Strictest rules on all presets, 50 seeds: no violations.
- Island counts over the whole range of spec 3.3, 30 seeds each: correct number, at least 95 % without violation (90 % for `new56` with 6 islands).
- Each rule alone: a small hand-made board that breaks it is reported with the right cells; with the rule off it is not.
- Impossible setup (for example 7 islands on `main56` with shape `islands`, passed directly to the internal pipeline): returns a board plus violations in under 1 second.
- Harbours: none share a corner, none on a lake, one per sea hex, only on the main island for `mainland`.
- Links: round trip for 100 boards; `decodeBoard` returns `null` for empty, cut-off, changed and nonsense text.
- `pieceList`: `base56` takes all 28 number tokens from `ext56`; `main56` takes 28 from `ext56` and 10 from `sea`; box counts add up for every preset.

## Done when

All tests pass, the engine suite runs in under 30 seconds, and a test logs the median and maximum time for `new56`.
