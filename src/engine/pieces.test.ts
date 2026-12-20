// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { swapTiles } from './edit';
import { BOXES, boxesInPlay } from './data';
import { generateBoard } from './generate';
import { harbourTileCells, pieceList, resourceStats } from './pieces';
import { getTopology } from './topology';
import { CONFIG_FOR, PRESET_IDS } from './testing';
import type { BoxId, PieceRow, PresetId } from './types';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const taken = <K extends string | number>(rows: PieceRow<K>[], box: BoxId) =>
  sum(rows.flatMap((r) => r.from.filter((f) => f.box === box).map((f) => f.count)));

describe.each(PRESET_IDS)('%s', (id) => {
  const config = CONFIG_FOR[id];

  it('adds up and stays inside the boxes in play', () => {
    const { board } = generateBoard(config, 2);
    const list = pieceList(board);
    // The random map for 4 borrows sea tiles from the extensions.
    const boxes = id === 'new4' ? [...boxesInPlay(4, true), 'ext56', 'sea56'] : boxesInPlay(config.players, config.seafarers);
    const sections: PieceRow<string | number>[][] = [list.terrain, list.numbers, list.harbours];
    for (const row of sections.flat()) {
      expect(row.total).toBeGreaterThan(0);
      expect(sum(row.from.map((f) => f.count))).toBe(row.total);
      for (const f of row.from) expect(boxes).toContain(f.box);
    }
    for (const row of list.terrain) {
      for (const f of row.from) expect(f.count).toBeLessThanOrEqual(BOXES[f.box].terrain[row.kind]);
    }
    for (const row of list.harbours) {
      for (const f of row.from) {
        expect(f.count).toBeLessThanOrEqual(BOXES[f.box][config.seafarers ? 'harbours' : 'harbourTiles'][row.kind]);
      }
    }
    expect(sum(list.terrain.map((r) => r.total))).toBe(board.terrain.length);
    expect(sum(list.harbours.map((r) => r.total))).toBe(board.harbours.length);
    expect(list.frame.kind).toBe(config.seafarers ? 'rect' : 'ring');
  });
});

it('takes the number tokens from the right boxes', () => {
  const base = pieceList(generateBoard(CONFIG_FOR.base56, 1).board).numbers;
  expect([taken(base, 'ext56'), sum(base.map((r) => r.total))]).toEqual([28, 28]);
  const main = pieceList(generateBoard(CONFIG_FOR.main56, 1).board).numbers;
  expect([taken(main, 'ext56'), taken(main, 'sea'), taken(main, 'base')]).toEqual([28, 10, 0]);
});

it('takes the sea the own boxes lack from the extensions', () => {
  const sea = pieceList(generateBoard(CONFIG_FOR.new4, 1).board).terrain.find((r) => r.kind === 'sea');
  expect(sea?.from).toEqual([{ box: 'base', count: 9 }, { box: 'sea', count: 12 }, { box: 'ext56', count: 2 }]);
});

it('counts the frame', () => {
  const frame = (id: PresetId) => pieceList(generateBoard(CONFIG_FOR[id], 1).board).frame;
  expect(frame('base34')).toEqual({ kind: 'ring', seaWithHarbour: 9, seaPlain: 9 });
  expect(frame('base56')).toEqual({ kind: 'ring', seaWithHarbour: 11, seaPlain: 11 });
  expect(frame('isles3')).toEqual({ kind: 'rect', lettered: 8, xShort: 0, xLong: 0 });
  expect(frame('new4')).toEqual({ kind: 'rect', lettered: 8, xShort: 0, xLong: 2 });
  expect(frame('large56')).toEqual({ kind: 'rect', lettered: 8, xShort: 2, xLong: 4 });
});

it('counts resources', () => {
  const { board } = generateBoard(CONFIG_FOR.base34, 1);
  const stats = resourceStats(board);
  expect(stats.map((s) => s.tiles)).toEqual([4, 4, 4, 3, 3]);
  expect(sum(stats.map((s) => s.pips))).toBe(58);
});

it('swaps two land tiles with their numbers and nothing else', () => {
  const { board } = generateBoard(CONFIG_FOR.main56, 1);
  const [a, b] = board.terrain.flatMap((t, i) => (t !== 'sea' ? [i] : []));
  const sea = board.terrain.indexOf('sea');
  const next = swapTiles(board, a, b);
  expect([next.terrain[a], next.numbers[a], next.terrain[b], next.numbers[b]])
    .toEqual([board.terrain[b], board.numbers[b], board.terrain[a], board.numbers[a]]);
  expect(next.harbours).toBe(board.harbours);
  for (const [x, y] of [[a, a], [a, sea], [a, -1], [a, 99]]) expect(swapTiles(board, x, y)).toBe(board);
});

it.each(PRESET_IDS.filter((id) => CONFIG_FOR[id].seafarers))('%s: lays harbours as sea tiles where the map allows it', (id) => {
  for (let seed = 1; seed <= 20; seed++) {
    const { board } = generateBoard(CONFIG_FOR[id], seed);
    const cells = harbourTileCells(board);
    const { neighbours } = getTopology(board.presetId);
    expect(new Set(cells.values()).size).toBe(cells.size);
    for (const [i, sea] of cells) {
      expect(neighbours[board.harbours[i].cell][board.harbours[i].dir]).toBe(sea);
      expect(board.terrain[sea]).toBe('sea');
    }
    const list = pieceList(board, { useHarbourTiles: true });
    const onTiles = sum(list.harbourTiles.map((r) => r.total));
    expect(onTiles).toBe(cells.size);
    expect(onTiles + sum(list.harbours.map((r) => r.total))).toBe(board.harbours.length);
    expect(onTiles + sum(list.terrain.map((r) => r.total))).toBe(board.terrain.length);
    for (const row of list.harbourTiles) {
      for (const f of row.from) expect(f.count).toBeLessThanOrEqual(BOXES[f.box].harbourTiles[row.kind]);
    }
  }
});
