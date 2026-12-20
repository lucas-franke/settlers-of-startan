export type Resource = 'wood' | 'wool' | 'grain' | 'brick' | 'ore';
export type Terrain = Resource | 'desert' | 'gold' | 'sea';
export type NumberToken = 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12;
export type HarbourType = Resource | 'any';
export type Direction = 0 | 1 | 2 | 3 | 4 | 5;
export type Players = 3 | 4 | 5 | 6;
export type Shape = 'none' | 'mainland' | 'islands' | 'random';
export type BoxId = 'base' | 'ext56' | 'sea' | 'sea56';
export type PresetId =
  | 'base34' | 'base56'
  | 'main34' | 'main56' | 'large56'
  | 'isles3' | 'isles4' | 'isles5' | 'isles6'
  | 'new3' | 'new4' | 'new5' | 'new6';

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
/** Seafarers: the frame pieces to fetch. Base game: the sea tiles of the ring around the island. */
export type FrameList =
  | { kind: 'rect'; lettered: number; xShort: number; xLong: number }
  | { kind: 'ring'; seaWithHarbour: number; seaPlain: number };
export interface PieceList {
  terrain: PieceRow<Terrain>[];
  numbers: PieceRow<NumberToken>[];
  /** Base game: the sea tiles with a printed harbour. Seafarers: the loose harbour pieces. */
  harbours: PieceRow<HarbourType>[]; harbourTiles: PieceRow<HarbourType>[];
  frame: FrameList;
}
export interface ResourceStats { resource: Resource; tiles: number; pips: number } // pips = sum of dots

// The frame around a map (frame.ts). Points use the (u, v) coordinates of topology.ts:
// a cell centre is (pos, 3 * line), a hex is 2 units of u wide, v grows downwards.
export interface Point { u: number; v: number }
export interface HexPosition { line: number; pos: number }
export type FrameSide = 'top' | 'right' | 'bottom' | 'left';
export type JointLetter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'X';
export type FramePieceId = 'E-F' | 'F-G' | 'G-H' | 'H-A' | 'A-B' | 'B-C' | 'C-D' | 'D-E' | 'X-short' | 'X-long';

export interface FrameJoint {
  side: FrameSide;
  /** One letter on each side of the seam: first the one at smaller u (top, bottom) or smaller v (left, right). */
  letters: [JointLetter, JointLetter];
  /** Yellow for A C D E G H, red for B F X, as on the printed pieces. */
  colour: 'yellow' | 'red';
  /** The seam on the outer edge of the rectangle. */
  at: Point;
  /** The other end of the seam, at the map. The straight line between is a hex edge. */
  inner: Point;
}

export interface FramePiece {
  id: FramePieceId;
  /** Corner pieces count to the top or bottom side. */
  side: FrameSide;
  /** Hex widths of an X piece; only X pieces have it. */
  width?: 1 | 2;
  /** Its stretch of the outer edge, running clockwise; corner pieces have the corner in the middle. */
  path: Point[];
}

/** Seafarers: the rectangular frame with letters. */
export interface RectFrame {
  kind: 'rect';
  bounds: { minU: number; maxU: number; minV: number; maxV: number };
  /** Sea hexes of the frame itself; clip them to `bounds`. */
  seaHexes: HexPosition[];
  /** Clockwise, starting at the first seam of the top side. */
  joints: FrameJoint[];
  /** In laying order: clockwise, starting with E-F. */
  pieces: FramePiece[];
}

/** A sea hex around a base game island. */
export interface RingHex extends HexPosition {
  /** The land edges it touches, as a harbour names them: the land cell and the direction from it to this hex. */
  edges: { cell: number; dir: Direction }[];
}

/** Base game without Seafarers: a ring of sea tiles, every second one with a harbour. */
export interface RingFrame {
  kind: 'ring';
  /** Clockwise, starting at the left end of the line above the island. */
  hexes: RingHex[];
}

export type Frame = RectFrame | RingFrame;
