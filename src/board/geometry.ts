// Pixel positions of spec section 4.
import { CORNER_OFFSETS, EDGE_CORNERS, NEIGHBOUR_OFFSETS } from '../engine/topology';
import type { Direction, PresetId, Topology } from '../engine';

/** Quarter turns clockwise, seen from pointy-top rows. */
export type Turn = 0 | 1 | 2 | 3;
export interface Point { x: number; y: number }
export interface Box { x: number; y: number; width: number; height: number }

/** How far a harbour sits from its coast edge towards the neighbouring cell. */
export const HARBOUR_REACH = 0.55;

/** A direction turned by quarter turns, never mirrored. */
export function rotate({ x, y }: Point, turn: Turn): Point {
  return [{ x, y }, { x: -y, y: x }, { x: -x, y: -y }, { x: y, y: -x }][turn];
}

/** Integer (u, v) coordinates of the topology to pixels. */
export function toPixel(u: number, v: number, radius: number, turn: Turn): Point {
  return rotate({ x: ((u * Math.sqrt(3)) / 2) * radius, y: (v * radius) / 2 }, turn);
}

/** How the rulebook shows a map: rows, only the large base island in columns. */
export function bookTurn(presetId: PresetId): Turn {
  return presetId === 'base56' ? 1 : 0;
}

export function cellCentre(cell: Topology['cells'][number], radius: number, turn: Turn): Point {
  return toPixel(cell.pos, 3 * cell.line, radius, turn);
}

/** Corners N NE SE S SW NW (names as in `pointy`), relative to the cell centre. */
export function hexCorners(radius: number, turn: Turn): Point[] {
  return CORNER_OFFSETS.map(([u, v]) => toPixel(u, v, radius, turn));
}

export function points(centre: Point, corners: Point[]): string {
  return corners.map((c) => `${round(centre.x + c.x)},${round(centre.y + c.y)}`).join(' ');
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Sign position and the two coast corners of a harbour. */
export function harbourPlace(
  topology: Topology,
  cell: number,
  dir: Direction,
  radius: number,
  turn: Turn,
): { sign: Point; ends: [Point, Point] } {
  const { line, pos } = topology.cells[cell];
  const [dLine, dPos] = NEIGHBOUR_OFFSETS[dir];
  const from = cellCentre({ line, pos }, radius, turn);
  const to = cellCentre({ line: line + dLine, pos: pos + dPos }, radius, turn);
  // The edge middle lies halfway between the two centres.
  const share = 0.5 + 0.5 * HARBOUR_REACH;
  const corners = hexCorners(radius, turn);
  const [a, b] = EDGE_CORNERS[dir];
  return {
    sign: { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share },
    ends: [
      { x: from.x + corners[a].x, y: from.y + corners[a].y },
      { x: from.x + corners[b].x, y: from.y + corners[b].y },
    ],
  };
}

export function boundingBox(points: Point[], margin = 0): Box {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  return { x: minX - margin, y: minY - margin, width: Math.max(...xs) - minX + 2 * margin, height: Math.max(...ys) - minY + 2 * margin };
}
