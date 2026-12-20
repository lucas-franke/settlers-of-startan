// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PRESETS } from './data';
import { frameFor } from './frame';
import { PRESET_IDS } from './testing';
import { NEIGHBOUR_OFFSETS, getTopology } from './topology';
import type { Point, PresetId, RectFrame } from './types';

const rect = (id: PresetId): RectFrame => {
  const frame = frameFor(id);
  if (frame.kind !== 'rect') throw new Error(`${id} has no rectangle`);
  return frame;
};
const SEAFARERS = PRESET_IDS.filter((id) => !id.startsWith('base'));
const key = (p: Point) => `${p.u},${p.v}`;
/** Letters along a side, left to right, as "a|b" per seam. */
const seams = (id: PresetId, side: string) => rect(id).joints
  .filter((j) => j.side === side)
  .sort((a, b) => a.at.u - b.at.u || a.at.v - b.at.v)
  .map((j) => j.letters.join('|'));

describe.each(SEAFARERS)('%s', (id) => {
  const frame = rect(id);
  const { bounds, pieces, joints } = frame;
  const length = PRESETS[id].lines[0];

  it('is one hex wider than the longest row', () => {
    expect(bounds).toEqual({ minU: -(length + 1), maxU: length + 1, minV: -4, maxV: 22 });
    const top = pieces.filter((p) => p.side === 'top');
    // Corner pieces cover 3 hex widths each, the X pieces the rest: together length + 1.
    expect(3 + 3 + top.reduce((sum, p) => sum + (p.width ?? 0), 0)).toBe(length + 1);
    expect(pieces.length).toBeLessThanOrEqual(14);
  });

  it('closes the rectangle with its pieces, clockwise from E-F, a seam between each two', () => {
    expect(pieces[0].id).toBe('E-F');
    pieces.forEach((piece, i) => {
      const next = pieces[(i + 1) % pieces.length];
      expect(key(piece.path[piece.path.length - 1])).toBe(key(next.path[0]));
    });
    expect(joints.map((j) => key(j.at))).toEqual(pieces.map((p) => key(p.path[p.path.length - 1])));
  });

  it('frames every land cell with sea hexes and keeps them inside the rectangle', () => {
    const { cells } = getTopology(id);
    const land = new Set(cells.map((c) => `${c.line},${c.pos}`));
    const sea = new Set(frame.seaHexes.map((h) => `${h.line},${h.pos}`));
    for (const { line, pos } of cells) {
      for (const [dl, dp] of NEIGHBOUR_OFFSETS) {
        const at = `${line + dl},${pos + dp}`;
        expect(land.has(at) || sea.has(at), at).toBe(true);
      }
    }
    for (const { line, pos } of frame.seaHexes) {
      expect(land.has(`${line},${pos}`)).toBe(false);
      expect(Math.abs(pos)).toBeLessThan(length + 2);
      expect([3 * line + 2 > -4, 3 * line - 2 < 22]).toEqual([true, true]);
    }
    expect(sea.size).toBe(2 * (length + 1) + 14);
  });
});

it.each([
  ['isles3', ['F|F']],
  ['new3', ['F|X', 'X|F']],
  ['main34', ['F|X', 'X|F']],
  ['isles5', ['F|X', 'X|X', 'X|F']],
  ['main56', ['F|X', 'X|X', 'X|F']],
  ['large56', ['F|X', 'X|X', 'X|X', 'X|F']],
] as const)('has the letters of %s along top and bottom', (id, top) => {
  expect(seams(id, 'top')).toEqual(top);
  expect(seams(id, 'bottom')).toEqual(top.map((s) => s.replaceAll('F', 'B')));
});

it('has the same letters on the sides of every map', () => {
  for (const id of SEAFARERS) {
    expect(seams(id, 'left')).toEqual(['E|E', 'D|D', 'C|C']);
    expect(seams(id, 'right')).toEqual(['G|G', 'H|H', 'A|A']);
    expect(rect(id).joints.map((j) => [j.letters[0], j.colour])).toSatisfy((list: [string, string][]) =>
      list.every(([letter, colour]) => colour === ('BFX'.includes(letter) ? 'red' : 'yellow')));
  }
});

it.each([
  ['isles3', []], ['isles4', [1]], ['main34', [2]], ['new4', [2]], ['isles5', [1, 2]], ['main56', [2, 2]], ['large56', [2, 1, 2]],
] as const)('splits the X pieces of %s', (id, widths) => {
  const top = rect(id).pieces.filter((p) => p.side === 'top' && p.width);
  expect(top.map((p) => p.width)).toEqual(widths);
});

it.each([['base34', 18], ['base56', 22]] as const)('rings %s with %i sea tiles, each next to the one before', (id, count) => {
  const frame = frameFor(id);
  if (frame.kind !== 'ring') throw new Error('no ring');
  expect(frame.hexes).toHaveLength(count);
  frame.hexes.forEach((hex, i) => {
    const next = frame.hexes[(i + 1) % count];
    expect(NEIGHBOUR_OFFSETS.some(([dl, dp]) => hex.line + dl === next.line && hex.pos + dp === next.pos)).toBe(true);
    expect(hex.edges.length).toBeGreaterThan(0);
  });
  const coast = getTopology(id).neighbours.flat().filter((n) => n < 0).length;
  expect(frame.hexes.flatMap((h) => h.edges)).toHaveLength(coast);
});
