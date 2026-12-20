// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { components, largest, seaGroups } from './common';
import { PRESETS, harbourTypes } from './data';
import { frameFor } from './frame';
import { generateBoard, rerollHarbours, rerollNumbers } from './generate';
import { CONFIG_FOR, PRESET_IDS } from './testing';
import { EDGE_CORNERS, NEIGHBOUR_OFFSETS, getTopology } from './topology';
import type { Board } from './types';

function checkHarbours(board: Board) {
  const t = getTopology(board.presetId);
  const isLand = (i: number) => board.terrain[i] !== 'sea';
  const sea = seaGroups(t, isLand);
  const islands = components(t, isLand);
  const corners = new Set<number>();
  const seaHexes = new Set<string>();
  for (const h of board.harbours) {
    expect(isLand(h.cell)).toBe(true);
    const other = t.neighbours[h.cell][h.dir];
    if (other >= 0) {
      expect(isLand(other)).toBe(false);
      expect(sea.open.has(sea.id[other])).toBe(true);
    }
    for (const c of EDGE_CORNERS[h.dir]) {
      expect(corners.has(t.cellCorners[h.cell][c])).toBe(false);
      corners.add(t.cellCorners[h.cell][c]);
    }
    const [dl, dp] = NEIGHBOUR_OFFSETS[h.dir];
    seaHexes.add(`${t.cells[h.cell].line + dl},${t.cells[h.cell].pos + dp}`);
    if (board.shape === 'mainland') expect(islands.id[h.cell]).toBe(largest(islands.groups));
  }
  if (board.shape !== 'none') expect(seaHexes.size).toBe(board.harbours.length);
}

it.each(PRESET_IDS)('places harbours correctly on %s', (id) => {
  for (let seed = 1; seed <= 20; seed++) checkHarbours(generateBoard(CONFIG_FOR[id], seed).board);
}, 60_000);

/** Ring positions of the base game harbours, in clockwise order. */
function ringPositions(board: Board): number[] {
  const frame = frameFor(board.presetId);
  if (frame.kind !== 'ring') throw new Error('no ring');
  return board.harbours
    .map((h) => frame.hexes.findIndex((hex) => hex.edges.some((e) => e.cell === h.cell && e.dir === h.dir)))
    .sort((a, b) => a - b);
}

it.each(['base34', 'base56'] as const)('puts the harbours of %s on every second ring tile', (id) => {
  const config = CONFIG_FOR[id];
  const starts = new Set<number>();
  for (let seed = 1; seed <= 30; seed++) {
    const first = generateBoard(config, seed);
    for (const { board, violations } of [first, rerollHarbours(first.board, config, seed + 100)]) {
      expect(violations).toEqual([]);
      const positions = ringPositions(board);
      starts.add(positions[0]);
      expect(positions).toEqual(Array.from({ length: PRESETS[id].harbours }, (_, i) => positions[0] + 2 * i));
      expect(board.harbours.map((h) => h.type).sort()).toEqual(harbourTypes(PRESETS[id]).sort());
    }
  }
  // Both halves of the ring are used.
  expect([...starts].sort()).toEqual([0, 1]);
}, 60_000);

describe.each(PRESET_IDS)('rerolls on %s', (id) => {
  const config = CONFIG_FOR[id];

  it('changes only the numbers, keeping the tokens', () => {
    const { board } = generateBoard(config, 5);
    const next = rerollNumbers(board, config, 99);
    expect(next.violations).toEqual([]);
    expect(next.board.terrain).toEqual(board.terrain);
    expect(next.board.harbours).toEqual(board.harbours);
    expect([...next.board.numbers].sort()).toEqual([...board.numbers].sort());
    expect(next.board.numbers).not.toEqual(board.numbers);
  });

  it('changes only the harbours, keeping the pieces', () => {
    const { board } = generateBoard(config, 5);
    const next = rerollHarbours(board, config, 99);
    expect(next.violations).toEqual([]);
    expect(next.board.terrain).toEqual(board.terrain);
    expect(next.board.numbers).toEqual(board.numbers);
    expect(next.board.harbours.map((h) => h.type).sort()).toEqual(board.harbours.map((h) => h.type).sort());
    expect(next.board.harbours).not.toEqual(board.harbours);
    checkHarbours(next.board);
  });
});
