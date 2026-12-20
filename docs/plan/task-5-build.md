# Task 5: Build-it mode

**Goal:** the part that replaces the rulebook at the table. One person reads, others fetch pieces and lay them.
**Owns:** `src/build/`, `src/i18n/build.ts`. Interface: `BuildView({ board, onClose })`.

## Steps

1. Full-screen view in four real steps: **Frame, Tiles, Numbers, Harbours**. Large Back and Next, step names always visible and tappable, close button. Arrow keys work, Escape closes.
2. Each step: the board with the matching `emphasis`, next to it (below it on phones) what to fetch.
   - **Frame**: which boxes are needed, the line lengths drawn as a small empty outline, and the note about the sea side from spec 3.5 (Seafarers) or about the printed harbours (base).
   - **Tiles**: one row per terrain: icon, name, large count, and where the pieces come from, for example "4 Das Spiel, 2 Ergänzung 5–6, 1 Seefahrer". Total at the end.
   - **Numbers**: one token per value with its count, total, sources. 5–6 players without Seafarers: say that only the extension's 28 tokens are used.
   - **Harbours**: types, counts and sources; for printed harbours say that nothing needs to be placed. End with where robber and pirate start (spec 3.5).
3. Every row can be ticked off ("fetched"), as a large checkbox over the whole row. Ticks are kept on the device per map (key: `encodeBoard(board)`, only the current map) so an accidental reload loses nothing.
4. In the Tiles and Numbers steps, tapping a line of the board highlights it and lists its pieces in order, with next and previous line. This is how people actually lay a board: line by line. Use `highlight`-style dimming of the other lines through a wrapper in your own folder; if `BoardView` lacks something, report it for Task 6.
5. Keep the screen on with the Screen Wake Lock API while this view is open. Do nothing if it is not available.
6. Readable from a metre away: counts at least 28 px, strong contrast.

The board is a placeholder until Task 3 is done; build against the props. Use `pieceList` for all counts, never calculate your own.

## Tests

- All ten presets: the counts shown add up to the board.
- Ticks survive closing and reopening, and reset for another map.
- Keyboard: steps, ticks, close. Focus returns to the button that opened the view.

## Done when

Tests pass, and screenshots of all four steps at 1180 × 820 (tablet) and 390 × 844 look calm and readable in both languages.
