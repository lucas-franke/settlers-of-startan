# Task 4: Controls and state

**Goal:** choosing the game and the house rules feels obvious to every family member.
**Owns:** `src/controls/`, `src/state/`, `src/i18n/controls.ts`. Store interface: spec section 8.

## Steps

1. `store.ts` (zustand):
   - Save `config`, `lang`, `orientation` and the current `board` on the device. Check stored data when loading; fall back to defaults if it does not fit.
   - `setConfig` keeps settings valid: `large` only where offered, `islands` inside `islandRange`, `terrainOverride` back to null when the preset changes. Switching the map kind sets the default island count.
   - Changing a setting or rule makes a new map at once. Rapid changes (stepper taps) are collected for 150 ms.
   - Every replaced map goes to `history` (20 at most). `previousMap` restores the map together with the settings it was made with, then checks the rules, so the tray always matches the board.
   - `pickForSwap`: first tap selects, second swaps and checks the rules again, same tile again cancels. Swaps go to `history` too.
   - `openSharedBoard`: shows the board, sets players, Seafarers, map kind, large and islands (the number actually on the map) to match it, keeps the house rules, does not generate.
2. `Tray.tsx`, top to bottom:
   - **Game**: players (segmented 3, 4, 5, 6), Seafarers switch, map kind (three choices, each with a tiny drawing of the island shape and its name), large map switch (only where offered), islands stepper (only where offered).
   - **House rules**: collapsible, open on wide screens. Rules grouped as Numbers, Resources, Harbours, plus Gold with Seafarers. Switches and segmented choices with the wording of spec section 7. Hide rules that do not apply to the map. One short help line only where a rule needs it (dots, balance). "Reset house rules" appears only when something was changed.
   - **Tiles**: collapsible, closed. With Seafarers: a stepper per terrain with its icon, limited by `terrainLimits`; sea is shown as the remainder and the steppers stop at `seaRange`. "Back to official counts" when changed. Without Seafarers: the same list, read-only. Harbours printed or shuffled (base maps only) also lives here.
   - **Balance**: collapsible, closed. Per resource: icon, tiles, total dots, and a plain horizontal bar in the resource colour. Short text alternative for screen readers.
3. `Violations.tsx`: shown when a map breaks rules. Names the rules in plain words and offers the likely fix as a button: turn that rule off, or use fewer islands. Also used by Task 6 above the board.
4. Actions: New map (pill with a dice drawing; one quick roll on tap, none with reduced motion), New numbers only, New harbours only (hidden for printed harbours). `BoardActions.tsx` holds Previous map, Swap tiles, Share and Turn board; Share gets an `onShare` prop, Task 6 fills it in.
5. The tray works in the wide side panel and inside a `vaul` drawer. The drawer and bottom bar belong to this task (`MobileBar.tsx`).

Look at the four design references in spec section 7 first.

## Tests

- Store: settings stay valid for every combination of players, Seafarers, map kind and large; history and swap behave as described; damaged stored data falls back to defaults.
- Tray: irrelevant options are hidden; changing players makes a new map; sea updates when a terrain count changes.

## Done when

Tests pass; checked by screenshot at 1280 × 800, 1024 × 768 and 390 × 844 in both languages (German labels are longer); everything usable by keyboard.
