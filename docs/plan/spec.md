# Shared spec

Read this completely before your task. Data was taken from the official rulebooks and cross-checked by script; do not change it from memory.

1. Product, 2. Tech, 3. Game data, 4. Geometry, 5. Types and functions, 6. House rules, 7. Look and wording, 8. Files and ownership, 9. Working rules

## 1. Product

Three things a family does, in this order:

1. **Set the game**: players, Seafarers yes or no, kind of map, house rules.
2. **Get a map**: one big button. Not happy? Roll again, re-roll only numbers or harbours, swap two tiles, or go back to the previous map.
3. **Build it**: a step-by-step view with exact piece counts to tick off, readable from across the table.

Main device: tablet in landscape on the game table. Also: phone in portrait, laptop.

## 2. Tech

Vite, React 19, TypeScript (strict), Tailwind CSS 4 (`@tailwindcss/vite`), `zustand` (with `persist`), `radix-ui` (accessible primitives), `vaul` (mobile drawer), `lucide-react` (UI icons), `vite-plugin-pwa`, `@fontsource-variable/kreon`, `@fontsource-variable/figtree`, `vitest`, `@testing-library/react`, `jsdom`, `@playwright/test`.

- Current versions. If two packages conflict, pin the older compatible one and report it.
- No hex-grid library, no component kit, no router, no backend, no analytics, no external requests at runtime (fonts are bundled).
- The board is SVG drawn by React.
- The generator runs synchronously. Measured: typically 1 to 15 ms, worst case with impossible rules about 260 ms. No web worker.
- Scripts: `dev`, `build`, `preview`, `test` (vitest run), `check` (`tsc --noEmit` and `vitest run`), `e2e` (playwright).

## 3. Game data

Everything follows the **first edition** (wooden pieces) with its rectangular, lettered Seafarers frame. The newer edition is not supported.

Terrain ids: `wood` (forest), `wool` (pasture), `grain` (fields), `brick` (hills), `ore` (mountains), `desert`, `gold` (gold river), `sea`.

### 3.1 What is in each box

`sea` counts plain sea tiles only; sea tiles with a printed harbour are listed under harbours.

| Box | sea | desert | gold | wood | wool | grain | brick | ore | Number tokens | Harbours |
|---|---|---|---|---|---|---|---|---|---|---|
| `base` Das Spiel | 9 | 1 | 0 | 4 | 4 | 4 | 3 | 3 | 18 | 9 sea tiles with harbour: one per resource, 4 × 3:1 |
| `ext56` Ergänzung 5–6 | 2 | 1 | 0 | 2 | 2 | 2 | 2 | 2 | 28 | 2 sea tiles with harbour: 1 wool, 1 × 3:1 |
| `sea` Seefahrer | 12 | 3 | 2 | 1 | 1 | 1 | 2 | 2 | 10 | 12 loose: one per resource, 7 × 3:1 |
| `sea56` Seefahrer 5–6 | 8 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 | none |

With Seafarers the sea tiles with a printed harbour stay in the box; only the loose harbour pieces are used.

Number tokens per box (values 2 3 4 5 6 8 9 10 11 12):

| Box | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12 | Sum |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `base` | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 18 |
| `ext56` | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 28 |
| `sea` | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 10 |

Boxes in play: 3–4 players use `base` (plus `sea`). 5–6 players use `base` + `ext56` (plus `sea` + `sea56`).

Where to take pieces from, filled in this order until the count is reached:
- Tiles and harbours: `base`, `ext56`, `sea`, `sea56`. `new4` needs 23 sea tiles, 2 more than `base` + `sea` hold: they come from `ext56`.
- Number tokens, 3–4 players: `base`, `sea`.
- Number tokens, 5–6 players: `ext56`, `sea`, `base`. (Official rule: the normal 5–6 game uses only the 28 extension tokens. The large Seafarers map needs some base tokens as well.)

### 3.2 Maps (presets)

`lines` = number of hexes in each parallel line of the board. Seafarers maps always have 7 lines, alternately L and L−1 (7L−3 cells).

| Preset | Based on | lines | Cells | sea | desert | gold | wood | wool | grain | brick | ore | Harbours |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `base34` | Base game | 3 4 5 4 3 | 19 | 0 | 1 | 0 | 4 | 4 | 4 | 3 | 3 | 9 |
| `base56` | Base + 5–6 | 3 4 5 6 5 4 3 | 30 | 0 | 2 | 0 | 6 | 6 | 6 | 5 | 5 | 11 |
| `main34` | Zu neuen Ufern | L = 7 | 46 | 19 | 1 | 2 | 5 | 5 | 5 | 4 | 5 | 9 |
| `main56` | own mix (*) | L = 9 | 60 | 21 | 2 | 2 | 7 | 7 | 7 | 7 | 7 | 11 |
| `large56` | own mix (*) | L = 10 | 67 | 28 | 2 | 2 | 7 | 7 | 7 | 7 | 7 | 11 |
| `isles3` | Vier Inseln, 3 pl. | L = 5 | 32 | 17 | 0 | 0 | 3 | 3 | 3 | 3 | 3 | 8 |
| `isles4` | Vier Inseln, 4 pl. | L = 6 | 39 | 18 | 0 | 0 | 4 | 5 | 4 | 4 | 4 | 10 |
| `isles5` | Fünf Inseln | L = 8 | 53 | 26 | 0 | 0 | 6 | 6 | 5 | 5 | 5 | 10 |
| `isles6` | Sechs Inseln | L = 9 | 60 | 28 | 0 | 0 | 7 | 7 | 6 | 6 | 6 | 11 |
| `new3` | Neue Welt, 3 pl. | L = 6 | 39 | 19 | 0 | 0 | 4 | 4 | 4 | 4 | 4 | 9 |
| `new4` | Neue Welt, 4 pl. | L = 7 | 46 | 23 | 0 | 0 | 5 | 5 | 5 | 4 | 4 | 10 |
| `new5` | Neue Welt, 5 pl. | L = 8 | 53 | 26 | 0 | 0 | 6 | 6 | 5 | 5 | 5 | 10 |
| `new6` | Neue Welt, 6 pl. | L = 9 | 60 | 28 | 0 | 0 | 7 | 7 | 6 | 6 | 6 | 10 |

(*) The old 5–6 book has no "Zu neuen Ufern". The mix uses exactly the pieces at hand and a frame the book also uses.

Number tokens per preset:

| Preset | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12 | Sum |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `base34` | 1 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 1 | 18 |
| `base56` | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 28 |
| `main34` | 2 | 3 | 3 | 3 | 2 | 3 | 3 | 3 | 3 | 1 | 26 |
| `main56`, `large56` | 3 | 4 | 4 | 3 | 4 | 4 | 4 | 4 | 4 | 3 | 37 |
| `isles3` | 1 | 1 | 2 | 1 | 2 | 2 | 2 | 2 | 1 | 1 | 15 |
| `isles4` | 1 | 2 | 3 | 2 | 2 | 2 | 3 | 3 | 2 | 1 | 21 |
| `isles5` | 2 | 3 | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 2 | 27 |
| `isles6` | 2 | 3 | 4 | 4 | 3 | 3 | 4 | 4 | 3 | 2 | 32 |
| `new3` | 1 | 2 | 2 | 2 | 2 | 2 | 3 | 3 | 2 | 1 | 20 |
| `new4` | 1 | 3 | 3 | 3 | 2 | 2 | 3 | 3 | 2 | 1 | 23 |
| `new5` | 2 | 3 | 3 | 3 | 3 | 2 | 4 | 3 | 3 | 1 | 27 |
| `new6` | 2 | 3 | 4 | 4 | 3 | 3 | 4 | 4 | 3 | 2 | 32 |

Harbour types: one of each resource, the rest 3:1 (`any`). Only `base56` has a second `wool` harbour.

### 3.3 Which preset is used

| Seafarers | Map kind | 3 players | 4 players | 5 players | 6 players | 5–6 players, large |
|---|---|---|---|---|---|---|
| off | – | `base34` | `base34` | `base56` | `base56` | – |
| on | `mainland` | `main34` | `main34` | `main56` | `main56` | `large56` |
| on | `islands` | `isles3` | `isles4` | `isles5` | `isles6` | `large56` |
| on | `random` | `new3` | `new4` | `new5` | `new6` | – |

The map kind is the **shape** given to the generator, independent of which preset supplies the pieces. "Large" is offered only for 5–6 players with `mainland` or `islands`.

Total islands the user can choose: 2–8 for `mainland` (main island included) and `islands`; not adjustable for `random`. Default 4, except `isles5` 5 and `isles6` 6. (Measured: all default rules hold on 300 of 300 boards for every preset and island count.)

With an overridden terrain count, sea fills the rest. Its range is from a fifth of the cells up to 31 (5–6 players) or 21 (3–4 players; 23 on `new4`).

### 3.4 Harbours without Seafarers

The first edition has no frame here. Around the island lies a ring of 18 (`base34`) or 22 (`base56`) sea tiles, **alternately with and without a harbour**. The generator picks which half of the ring gets the harbours, the order of the types, and which land edge each harbour tile is turned to.

With Seafarers the harbours are loose pieces and are placed freely by the generator.

### 3.5 Facts for the build view

- Seafarers frame: the lettered pieces go together with equal letters meeting; X pieces only fit between F–F and B–B.
- The robber starts on a desert (any one of them). Without a desert it starts next to the board.
- The pirate (Seafarers) starts on the frame or a sea hex.
- `mainland`: harbours lie only on the main island.

## 4. Geometry

Cells are numbered line by line, 0 to n−1. Within a line of length L, index j has `pos = 2*j - (L - 1)`. Neighbours as [line offset, pos offset]:

| Direction | 0 E | 1 SE | 2 SW | 3 W | 4 NW | 5 NE |
|---|---|---|---|---|---|---|
| Offset | [0,2] | [1,1] | [1,−1] | [0,−2] | [−1,−1] | [−1,1] |

Corners in integer coordinates `(u, v)`, cell centre = `(pos, 3*line)`. Corner offsets: N (0,−2), NE (1,−1), SE (1,1), S (0,2), SW (−1,1), NW (−1,−1). Corners with equal `(u, v)` are the same intersection. The edge in direction d joins corners: 0 → NE,SE; 1 → SE,S; 2 → S,SW; 3 → SW,NW; 4 → NW,N; 5 → N,NE.

To pixels, hex radius R:
- `pointy`: `x = u * √3/2 * R`, `y = v * R/2`
- `flat`: the same board turned by 90°: `(x, y) → (−y, x)`. Never mirror.

Everything outside the board is the frame or the sea ring and counts as open sea. As in the rulebooks, Seafarers maps are seen `pointy` (E at the top left), `base56` `flat` (columns 3-4-5-6-5-4-3).

Sea that does not reach the frame is a lake. Maps never contain lakes.

### 4.1 The Seafarers frame (`frameFor`)

L = longest line. The rectangle runs from `u = −(L+1)` to `L+1` (L+1 hex widths) and from `v = −4` to `22`. Its border consists of cut sea hexes: every hex position of lines −1 to 7 that is not land and has `|pos| < L+2`, clipped to the rectangle (half hexes at the ends of long lines, whole ones at the ends of short lines, cut in height above and below).

Top and bottom are split alike: a corner piece (3 hex widths), the X pieces, a corner piece (3 hex widths). X widths from left to right by L: 5 none, 6 `1`, 7 `2`, 8 `1 2`, 9 `2 2`, 10 `2 1 2`.

Seams carry one letter on each side:

| Side | Seams |
|---|---|
| top, left to right | `E-F` ends in F, X pieces have X at both ends, `F-G` starts with F (without X: F\|F) |
| bottom, left to right | the same with B: `B-C` ends in B, `A-B` starts with B |
| left | E\|E at v = −2, D\|D at v = 8, C\|C at v = 20 |
| right | G\|G at v = −2, H\|H at v = 10, A\|A at v = 20 |

Letters B, F and X are red, the others yellow. Every seam runs along a hex edge from the rectangle's edge to the map.

Pieces in laying order, clockwise: E–F, X pieces, F–G, G–H, H–A, A–B, X pieces, B–C, C–D, D–E.

### 4.2 The base game ring

`frameFor('base34' | 'base56')` returns the hex positions around the land, clockwise from the left end of the line above it, each with the land edges it touches.

## 5. Types and functions

Task 1 creates this file exactly; other tasks import from `src/engine`.

```ts
export type Resource = 'wood' | 'wool' | 'grain' | 'brick' | 'ore';
export type Terrain = Resource | 'desert' | 'gold' | 'sea';
export type NumberToken = 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12;
export type HarbourType = Resource | 'any';
export type Direction = 0 | 1 | 2 | 3 | 4 | 5;
export type Players = 3 | 4 | 5 | 6;
export type Shape = 'none' | 'mainland' | 'islands' | 'random';
export type BoxId = 'base' | 'ext56' | 'sea' | 'sea56';
export type PresetId =
  | 'base34' | 'base56' | 'main34' | 'main56' | 'large56'
  | 'isles3' | 'isles4' | 'isles5' | 'isles6' | 'new3' | 'new4' | 'new5' | 'new6';

export type TerrainCounts = Record<Terrain, number>;
export type NumberCounts = Record<NumberToken, number>;

export interface Rules {
  noAdjacentReds: boolean;
  noAdjacentSameNumber: boolean;
  noAdjacent2And12: boolean;
  maxSameTerrainGroup: 1 | 2 | 3 | null;      // null = no limit
  maxIntersectionPips: 10 | 11 | 12 | null;
  balanceResources: 'off' | 'normal' | 'strict';
  spreadReds: boolean;
  noDuplicateNumberPerResource: boolean;
  desert: 'anywhere' | 'coast' | 'inland';    // base maps only
  goldWithoutReds: boolean;                   // Seafarers only
  goldOffMainIsland: boolean;                 // shape 'mainland' only
  spreadHarbours: boolean;                    // Seafarers only
  harbourAwayFromOwnResource: boolean;
}

export interface GameConfig {
  players: Players;
  seafarers: boolean;
  mapKind: 'mainland' | 'islands' | 'random'; // ignored without Seafarers
  large: boolean;                             // only 5–6 players, mainland or islands
  islands: number;
  terrainOverride: Partial<Record<Exclude<Terrain, 'sea'>, number>> | null; // Seafarers only; sea fills the rest
  withGold: boolean;                          // Seafarers only; off turns its tiles into sea
  withDesert: boolean;                        // Seafarers only; off turns its tiles into sea
  rules: Rules;
}

export interface Harbour { cell: number; dir: Direction; type: HarbourType }
export interface Board {
  presetId: PresetId;
  shape: Shape;
  terrain: Terrain[];                 // by cell index
  numbers: (NumberToken | null)[];    // by cell index
  harbours: Harbour[];
}

export interface Preset { id: PresetId; lines: number[]; terrain: TerrainCounts; numbers: NumberCounts; harbours: number }
export interface Topology {
  n: number;
  cells: { line: number; pos: number }[];
  neighbours: number[][];             // [cell][dir] → cell or −1 for the frame
  corners: number[][];                // [corner] → touching cells
  cellCorners: number[][];            // [cell][N, NE, SE, S, SW, NW] → corner
}

export type RuleId = keyof Rules | 'islandCount' | 'harbourCount' | 'noLakes';
export interface Violation { rule: RuleId; cells: number[] }
export interface GenerateResult { board: Board; violations: Violation[] }

export interface PieceRow<K extends string | number> { kind: K; total: number; from: { box: BoxId; count: number }[] }
export type FrameList =
  | { kind: 'rect'; lettered: number; xShort: number; xLong: number }
  | { kind: 'ring'; seaWithHarbour: number; seaPlain: number };
export interface PieceList { terrain: PieceRow<Terrain>[]; numbers: PieceRow<NumberToken>[]; harbours: PieceRow<HarbourType>[]; frame: FrameList }
export interface ResourceStats { resource: Resource; tiles: number; pips: number } // pips = sum of dots

// functions, all pure
resolvePreset(config): { preset: Preset; shape: Shape }            // applies terrainOverride and the switches, adjusts numbers
islandRange(config): { min: number; max: number; default: number } | null
terrainLimits(config): Record<Exclude<Terrain, 'sea'>, number>     // most the boxes in play contain
seaRange(config): { min: number; max: number }
getTopology(presetId): Topology                                    // cached
frameFor(presetId): Frame                                          // cached; RectFrame or RingFrame, see types.ts and 4.1
isBigPreset(presetId): boolean                                     // a map for 5–6 players
generateBoard(config, seed): GenerateResult
rerollNumbers(board, config, seed): GenerateResult                 // keeps terrain and harbours
rerollHarbours(board, config, seed): GenerateResult                // keeps terrain and numbers
swapTiles(board, a, b): Board                                      // two land cells; number moves with its tile
evaluateBoard(board, config): Violation[]
pieceList(board): PieceList
resourceStats(board): ResourceStats[]
encodeBoard(board): string
decodeBoard(text): Board | null                                    // null for anything invalid
```

### Link format

`#v2.<presetId>.<shape>.<terrain>.<numbers>.<harbours>`

- terrain: one letter per cell: `w` wood, `s` wool, `g` grain, `b` brick, `o` ore, `d` desert, `u` gold, `x` sea
- numbers: one character per cell: `2`–`9`, `a` = 10, `b` = 11, `c` = 12, `0` = none
- harbours: four characters each: cell index in base 36 padded to two, direction, type (`w s g b o`, `a` = any)

Links of version 1 are invalid. `decodeBoard` checks lengths, characters, that desert and sea have no number and every other tile has one, and that each harbour lies on a land cell facing sea or frame, with no two harbours sharing a corner; on base maps the harbours also lie on every second ring tile.

## 6. House rules

Dots ("pips") on a token = how often it is rolled: `6 − |7 − n|`, so 2 and 12 have 1, 6 and 8 have 5.

| Rule | Meaning | Default |
|---|---|---|
| `noAdjacentReds` | No 6 or 8 next to another 6 or 8 | on |
| `noAdjacentSameNumber` | No equal numbers next to each other | on |
| `noAdjacent2And12` | 2 and 12 not next to each other | on |
| `maxSameTerrainGroup` | Largest connected group of one resource. 1 = never two alike side by side. Desert and gold are always limited to 1 | 1 |
| `maxIntersectionPips` | Most dots at a corner of three tiles | 11 |
| `balanceResources` | Average dots per tile of each resource may differ from the board average by 0.6 (`normal`) or 0.3 (`strict`) | normal |
| `spreadReds` | No resource gets more than its share of 6 and 8: `ceil(red tokens / 5)` | on |
| `noDuplicateNumberPerResource` | Each resource gets a number at most once | off |
| `desert` | Desert anywhere, on the coast, or inland | anywhere |
| `goldWithoutReds` | Gold never gets 6 or 8 | on |
| `goldOffMainIsland` | Gold only on the small islands | on |
| `spreadHarbours` | At least two free coast edges between harbours (Seafarers) | on |
| `harbourAwayFromOwnResource` | A 2:1 harbour does not touch a tile of its own resource | on |

Always true, not adjustable: piece counts are exact, no lakes, one harbour per sea hex, harbours never share a corner, harbours only on open sea.

The strictest combination (10 dots, strict balance, no duplicate numbers) was measured on every preset and works. Do not offer 9 dots: it fails on most base maps.

`evaluateBoard` ignores rules that do not apply to the map (see comments in `Rules`).

## 7. Look and wording

### Idea

The whole page is the sea, and the board lies in it. The board is the one bold thing; everything around it is calm, light and flat. Controls sit in one tray, like the insert of the game box. No parchment, no medieval kitsch, no wooden textures, no gradient decoration.

### Colours (Tailwind theme tokens)

| Token | Hex | Use |
|---|---|---|
| `sea` | `#1F6F8B` | Page background |
| `sea-tile` | `#4FA9C6` | Sea hexes |
| `tray` | `#F3F8F9` | Control tray, drawers |
| `line` | `#CFE0E4` | Dividers, control outlines |
| `ink` | `#12303B` | Text, icons |
| `sun` | `#F2BE3A` | The main button and active choices only, with `ink` text |
| `red` | `#B3261E` | 6 and 8, broken rules |

Tiles: wood `#2F6B3C`, wool `#9CCB5A`, grain `#F0BE3A`, brick `#C4552D`, ore `#8A93A3`, desert `#E6D5A8`, gold `#7B4A1E` with yellow nuggets and a light river. Light theme only. Every terrain also has its own drawing, so nobody has to rely on colour.

### Type

**Kreon** (variable, bundled) for number tokens, the app name and headings. **Figtree** (variable, bundled) for everything else. Sizes 14, 16, 20, 28, 40 px; body 16 px; never below 14 px. Tabular numerals for counts. Sentence case everywhere.

### Layout

Wide (≥ 1024 px):

```
┌──────────────────────────────────────────┬───────────────────┐
│ Settlers of Startan             DE  EN   │ Players  3 4 5 6  │
│                                          │ Seafarers    (on) │
│                                          │ Map kind          │
│                 board                    │ Islands    −  4 + │
│            (fills the space)             │ ───────────────── │
│                                          │ House rules       │
│                                          │ Tiles             │
│                                          │ Balance           │
│ ↶ Previous   Swap   Share   Turn         ├───────────────────┤
│                                          │ [   New map     ] │
│                                          │ [ Build it      ] │
└──────────────────────────────────────────┴───────────────────┘
```

Narrow: board on top filling the width, a fixed bottom bar with "New map" (wide, `sun`) and icon buttons for settings and build view. Settings open as a drawer from below.

- Tray 384 px wide, left-aligned text, `tray` background, scrolls on its own; the two buttons stay visible.
- Corner radius 12 px for the tray's inner controls, full for the main button. Shadow only on tiles and the drawer.
- Touch targets at least 44 px.

### Motion

One moment: when a new map appears, the tiles are laid line by line (each scales from 0.9 and fades in, 160 ms, all done within 600 ms), then the number tokens appear together (150 ms), then the harbours. Tapping "New map" again during this finishes it at once. `prefers-reduced-motion`: no movement, only the new board. Nothing else animates on its own.

### Words

Speak like the family at the table. A button keeps its name everywhere. No exclamation marks, no "Oops".

| Key idea | Deutsch | English |
|---|---|---|
| New map | Neue Karte | New map |
| Build it | Aufbauen | Build it |
| Previous map | Vorherige Karte | Previous map |
| Re-roll numbers | Nur Zahlen neu | New numbers only |
| Re-roll harbours | Nur Häfen neu | New harbours only |
| Swap tiles | Felder tauschen | Swap tiles |
| Share | Teilen | Share |
| Turn board | Karte drehen | Turn board |
| Players | Personen | Players |
| Seafarers | Seefahrer | Seafarers |
| Main island | Hauptinsel mit kleinen Inseln | Main island and islets |
| Islands | Mehrere Inseln | Several islands |
| Random | Ganz zufällig | Completely random |
| Large map | Große Karte | Large map |
| House rules | Hausregeln | House rules |
| Tiles | Landschaftsfelder | Tiles |
| Balance | Ausgewogenheit | Balance |
| noAdjacentReds | Rote Zahlen nie nebeneinander | Red numbers never side by side |
| noAdjacentSameNumber | Gleiche Zahlen nie nebeneinander | Equal numbers never side by side |
| noAdjacent2And12 | 2 und 12 nie nebeneinander | 2 and 12 never side by side |
| maxSameTerrainGroup | Gleiche Rohstoffe nebeneinander: nie, 2, 3, egal | Same resource side by side: never, 2, 3, any |
| maxIntersectionPips | Stärkste Kreuzung, in Punkten: 10, 11, 12, egal | Strongest corner, in dots: 10, 11, 12, any |
| balanceResources | Rohstoffe gleich gut: egal, normal, streng | Resources equally good: any, normal, strict |
| spreadReds | 6 und 8 auf alle Rohstoffe verteilen | Spread 6 and 8 across resources |
| noDuplicateNumberPerResource | Keine Zahl doppelt je Rohstoff | No number twice on one resource |
| desert | Wüste: überall, Küste, innen | Desert: anywhere, coast, inland |
| withGold | Mit Goldfluss | With gold river |
| withDesert | Mit Wüste | With desert |
| desertStays | Eine Wüste bleibt: Für diese große Karte reichen die Meerfelder sonst nicht. | One desert stays: otherwise there are not enough sea tiles for this large map. |
| goldWithoutReds | Gold nie mit 6 oder 8 | Gold never with 6 or 8 |
| goldOffMainIsland | Gold nur auf kleinen Inseln | Gold only on small islands |
| spreadHarbours | Abstand zwischen Häfen | Space between harbours |
| harbourAwayFromOwnResource | 2:1-Hafen nicht am eigenen Rohstoff | 2:1 harbour not at its own resource |
| Broken rule | Diese Karte hält nicht alle Regeln ein: … | This map breaks a rule: … |

Resources: Holz/Wood, Wolle/Wool, Getreide/Grain, Lehm/Brick, Erz/Ore, Wüste/Desert, Goldfluss/Gold river, Meer/Sea. Boxes: Das Spiel/Base game, Ergänzung 5–6/5–6 extension, Seefahrer/Seafarers, Seefahrer 5–6/Seafarers 5–6.

### Design references (ideas only, never copy)

From the local design catalogue (location in the user's global instructions); look at the still image, not the video.

| ID | Title | Creator | Use for |
|---|---|---|---|
| `01M4X7YDFV2SBS3WYXPAGD4WHM` | Randomize Button Dice Animation | Roshan | One big yellow pill with a dice drawing as the main action |
| `01M4X65PWR1QJPG6MMQN5K70N4` | Conditional Quantity Stepper Interaction | Nitish Khagwal | Steppers: − and + disappear at their limits |
| `01M4Y9V5K39PY4QG0SKVE9A1KN` | Minimal Segmented Controls and Tab Navigation | Sahil Vhora | Segmented choices (players, map kind) |
| `01M4WVH7THY4Y2YH31MPPP04Y5` | SVG Pattern Generator UI | Nucleo Icons | Calm tool layout, light tiles with previews |

## 8. Files and ownership

```
src/
  engine/     types.ts index.ts (T1)  everything else (T2)
  board/      T3   BoardView and drawings
  controls/   T4   tray, rules, tiles editor, balance
  state/      T4   store.ts
  build/      T5   build view, piece lists
  i18n/       index.ts common.ts (T1)  controls.ts (T4)  build.ts (T5)  board.ts (T3)
  ui/         T1   Button, Segmented, Switch, Stepper, Disclosure
  App.tsx     T1 creates, T6 finishes
  styles.css  T1
e2e/          T6
```

In phase 2, only touch your own files. Need a change elsewhere? Report it; Task 6 does it.

### Component interfaces between tasks

```ts
// T3, src/board/BoardView.tsx
interface BoardViewProps {
  board: Board;
  turns?: number;                                   // quarter turns away from the book view
  emphasis?: 'all' | 'frame' | 'terrain' | 'numbers' | 'harbours'; // other layers are faded
  highlight?: number[];                             // cells outlined in red (broken rules)
  selected?: number | null;                         // first tile chosen for a swap
  onCellClick?: (cell: number) => void;             // makes cells focusable buttons
  animateKey?: string | number;                     // a change plays the laying animation
}
// also T3: src/board/pieces.tsx
TerrainIcon({ terrain, size }), TokenIcon({ value, size }), HarbourIcon({ type, size })

// T5, src/build/BuildView.tsx
interface BuildViewProps { board: Board; onClose: () => void }

// T4, src/controls/Tray.tsx reads the store itself, no props. src/state/store.ts:
interface AppState {
  config: GameConfig;
  board: Board; violations: Violation[];
  history: { board: Board; config: GameConfig }[];  // up to 20 older maps with their settings
  mapId: number;                                    // rises with each new map, feeds animateKey
  swap: { active: boolean; first: number | null };
  lang: 'de' | 'en'; turns: 0 | 1 | 2 | 3;
  setConfig(patch: Partial<GameConfig>): void;      // keeps values valid, then makes a new map
  setRule<K extends keyof Rules>(key: K, value: Rules[K]): void;
  resetRules(): void;
  newMap(): void; newNumbers(): void; newHarbours(): void; previousMap(): void;
  toggleSwap(): void; pickForSwap(cell: number): void;
  openSharedBoard(board: Board): void;
  setLang(lang: 'de' | 'en'): void; turnBoard(): void;
}
```

## 9. Working rules

- Strict TypeScript: no `any`, no `@ts-ignore`. Comments only where the reason is not obvious.
- All visible text goes through `t()`, in both languages.
- Seeds come from `crypto.getRandomValues`, only in the store. The engine never calls `Math.random`, so every map can be reproduced in tests.
- Accessibility: full keyboard use, visible focus ring, labels on icon buttons, text contrast at least 4.5:1. The board has a text alternative.
- Small files, plain solutions, no abstractions for imagined futures.
- Subagents do not commit. Temporary files go to the session scratchpad, not the project.
- Other agents may be working in the same folder: never run formatters or fixes across the whole project, and stop only dev servers you started.

## Sources

[Catan base rules](https://www.catan.com/sites/default/files/2021-06/catan_base_rules_2020_200707.pdf), [Seafarers rules](https://www.catan.com/sites/default/files/2021-06/catan-seafarers_2021_rule_book_201201.pdf), [Kosmos Ergänzung 5–6](https://cms.kosmos.de/game-instructions/4002051682699_Cat_Basis56_Manual_220125_web.pdf), [Kosmos Seefahrer 5–6](https://cms.kosmos.de/game-instructions/4002051682729_Cat_See56_Manual_DE_web.pdf), [Seafarers 5–6 (English)](https://world-of-board-games.com.sg/docs/Catan-Seafarers-56-Players.pdf). The values of the 10 Seafarers tokens and the split of its 10 harbours are not listed there; they follow from the scenario tables.

## House rule: harbour tiles with Seafarers

On by default, switchable in the settings (`harbourTiles` in the store; it does not change the map or the link). The base game's sea tiles with a printed harbour are used for every harbour that lies on a sea cell of its own (`harbourTileCells`); harbours facing the frame stay loose pieces. The rulebook itself leaves those tiles in the box.
