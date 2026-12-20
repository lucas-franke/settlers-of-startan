# Task 3: Board drawing

**Goal:** the board as crisp SVG, the one thing people remember about this app.
**Owns:** `src/board/`, `src/i18n/board.ts`. Interface: `BoardView` and the three icons in spec section 8.

## Steps

1. `geometry.ts`: pixel positions from spec section 4, for both orientations. Also the bounding box, and the choice for `auto`: the orientation that allows the larger hex radius in the container (ResizeObserver).
2. `tiles.tsx`: one drawing per terrain in SVG `<symbol>`s, reused with `<use>`. Simple flat shapes in two or three tones of the tile colour, readable at 40 px and at 200 px:
   - wood: a few conifers. wool: rolling meadow with one or two sheep. grain: rows of ears. brick: terraced clay pit with stacked bricks. ore: angular peaks. desert: dunes and one cactus or sun-bleached rock. gold: dark banks, light river, yellow nuggets. sea: two or three quiet wave lines.
   - Leave the middle free for the number token. Draw them yourself; copy nothing from the real game.
3. Tiles look like cardboard lying on the sea: a thin light edge, and one soft shared shadow beneath the land (not one filter per tile, that is slow on tablets). Sea tiles are flat, so islands stand out at a glance.
4. Frame: a slightly darker band around the board with the same outline, so people recognise the shape of the real frame.
5. Number tokens: off-white disc, Kreon bold, dots below. 6 and 8 in `red`. **Always upright**, whatever the orientation. The dots also tell 6 from 9.
6. Harbours: a small ship or sign out on the sea with two jetties to its two corners. Shows the resource drawing and 2:1, or 3:1. Text always upright. Position: from the middle of the coast edge, 55 % of the way to the centre of the neighbouring cell. Board margins must leave room for harbours on the frame.
7. `emphasis`: the named layer is fully visible, the others drop to about 25 % opacity. `highlight`: red outline. `selected`: `sun` outline, tile slightly raised.
8. With `onCellClick`, every land cell is a button: focusable, Enter and Space work, label such as "Wood, 8, line 3". Without it, the SVG is an image with a short summary ("Map with 4 islands, 11 harbours").
9. Laying animation as in spec section 7, with CSS keyframes. Only transform and opacity. Interruptible; off for reduced motion.
10. `pieces.tsx`: `TerrainIcon`, `TokenIcon`, `HarbourIcon` from the same drawings.

## How to check your work

Until Task 2 is finished the engine returns one fixed board. For more boards use `docs/plan/reference/generator-reference.mjs` in a temporary page. Take screenshots of `base34`, `base56`, `main56` and `new56` in both orientations at 1280 × 800 and 390 × 844, look at them and improve. Compare the printed harbours on `base34` with the list in spec 3.4.

## Tests

- Positions: adjacent cells are exactly `√3 · R` apart in both orientations. `flat` is a rotation, not a mirror image (check the orientation of three points).
- Rendering `new56` gives 63 tiles and 11 harbours; number texts carry no rotation.
- `onCellClick` fires by mouse and keyboard.

## Done when

Tests pass, the screenshots look right, every terrain is recognisable without colour (check in greyscale), and numbers on `new56` are readable on a 390 px wide phone.
