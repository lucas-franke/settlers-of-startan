// The frame of the first edition around a map (spec 4). All points are (u, v) as in topology.ts.
import { PRESETS } from './data';
import { NEIGHBOUR_OFFSETS, getTopology } from './topology';
import type {
  Direction, Frame, FrameJoint, FramePiece, FramePieceId, FrameSide, HexPosition, JointLetter, Point, PresetId,
  RectFrame, RingFrame, RingHex, Topology,
} from './types';

/** X pieces of the top side from left to right, in hex widths; the bottom side is the same. By longest row. */
const X_WIDTHS: Record<number, (1 | 2)[]> = { 5: [], 6: [1], 7: [2], 8: [1, 2], 9: [2, 2], 10: [2, 1, 2] };
/** A corner piece covers 3 hex widths (6 units of u) of the top or bottom side. */
const CORNER_WIDTH = 6;
const TOP = -4;
const BOTTOM = 22;

const point = (u: number, v: number): Point => ({ u, v });
const joint = (side: FrameSide, a: JointLetter, b: JointLetter, at: Point, inner: Point): FrameJoint =>
  ({ side, letters: [a, b], colour: 'BFX'.includes(a) ? 'red' : 'yellow', at, inner });
const piece = (id: FramePieceId, side: FrameSide, ...path: Point[]): FramePiece => ({ id, side, path });

/**
 * The rectangle is `length + 1` hexes wide. Its border cuts through the sea hexes around the map:
 * long rows end in half a hex, short rows in a whole one, and the lines above and below are cut in height.
 */
function seaHexes(lines: number[]): HexPosition[] {
  const length = lines[0];
  const hexes: HexPosition[] = [];
  for (let line = -1; line <= lines.length; line++) {
    const count = length - Math.abs(line % 2);
    // Every other u is a hex centre in a line; a hex shows while its centre is less than length + 2 from the middle.
    for (let pos = -(length + 1); pos <= length + 1; pos++) {
      const onGrid = Math.abs(pos - (count - 1)) % 2 === 0;
      const isLand = line >= 0 && line < lines.length && Math.abs(pos) <= count - 1;
      if (onGrid && !isLand) hexes.push({ line, pos });
    }
  }
  return hexes;
}

function rectFrame(lines: number[]): RectFrame {
  const length = lines[0];
  const right = length + 1;
  const left = -right;
  const widths = X_WIDTHS[length];
  // Seams of the top and bottom side, from left to right.
  const seams = widths.reduce((list, width) => [...list, list[list.length - 1] + 2 * width], [left + CORNER_WIDTH]);
  const last = seams[seams.length - 1];
  const across = (side: 'top' | 'bottom', corner: 'F' | 'B') => seams.map((u, i) => joint(
    side, i === 0 ? corner : 'X', i === seams.length - 1 ? corner : 'X',
    point(u, side === 'top' ? TOP : BOTTOM), point(u, side === 'top' ? TOP + 2 : BOTTOM - 2),
  ));
  const onSide = (side: 'left' | 'right', letter: JointLetter, v: number, innerV: number) => {
    const u = side === 'left' ? left : right;
    return joint(side, letter, letter, point(u, v), point(u + (side === 'left' ? 1 : -1), innerV));
  };
  /** From left to right. */
  const xPieces = (side: 'top' | 'bottom'): FramePiece[] => widths.map((width, i) => {
    const ends = [seams[i], seams[i + 1]].map((u) => point(u, side === 'top' ? TOP : BOTTOM));
    return { id: width === 1 ? 'X-short' : 'X-long', side, width, path: side === 'top' ? ends : ends.reverse() };
  });

  return {
    kind: 'rect',
    bounds: { minU: left, maxU: right, minV: TOP, maxV: BOTTOM },
    seaHexes: seaHexes(lines),
    joints: [
      ...across('top', 'F'),
      onSide('right', 'G', -2, -1),
      onSide('right', 'H', 10, 11),
      onSide('right', 'A', 20, 19),
      ...across('bottom', 'B').reverse(),
      onSide('left', 'C', 20, 19),
      onSide('left', 'D', 8, 7),
      onSide('left', 'E', -2, -1),
    ],
    pieces: [
      piece('E-F', 'top', point(left, -2), point(left, TOP), point(seams[0], TOP)),
      ...xPieces('top'),
      piece('F-G', 'top', point(last, TOP), point(right, TOP), point(right, -2)),
      piece('G-H', 'right', point(right, -2), point(right, 10)),
      piece('H-A', 'right', point(right, 10), point(right, 20)),
      piece('A-B', 'bottom', point(right, 20), point(right, BOTTOM), point(last, BOTTOM)),
      ...xPieces('bottom').reverse(),
      piece('B-C', 'bottom', point(seams[0], BOTTOM), point(left, BOTTOM), point(left, 20)),
      piece('C-D', 'left', point(left, 20), point(left, 8)),
      piece('D-E', 'left', point(left, 8), point(left, -2)),
    ],
  };
}

function ringFrame(t: Topology, lines: number[]): RingFrame {
  const hex = (line: number, pos: number): RingHex => ({
    line,
    pos,
    edges: NEIGHBOUR_OFFSETS.flatMap(([dl, dp], d) => {
      const cell = t.cells.findIndex((c) => c.line === line + dl && c.pos === pos + dp);
      return cell < 0 ? [] : [{ cell, dir: ((d + 3) % 6) as Direction }];
    }),
  });
  // The line above or below a line of n cells has n + 1 neighbours.
  const cap = (line: number, n: number) => Array.from({ length: n + 1 }, (_, j) => hex(line, 2 * j - n));
  return {
    kind: 'ring',
    hexes: [
      ...cap(-1, lines[0]),
      ...lines.map((n, line) => hex(line, n + 1)),
      ...cap(lines.length, lines[lines.length - 1]).reverse(),
      ...lines.map((n, line) => hex(line, -(n + 1))).reverse(),
    ],
  };
}

const cache = new Map<PresetId, Frame>();

export function frameFor(presetId: PresetId): Frame {
  let frame = cache.get(presetId);
  if (!frame) {
    const { lines } = PRESETS[presetId];
    frame = presetId === 'base34' || presetId === 'base56' ? ringFrame(getTopology(presetId), lines) : rectFrame(lines);
    cache.set(presetId, frame);
  }
  return frame;
}
