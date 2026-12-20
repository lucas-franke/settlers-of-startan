// @vitest-environment node
import { expect, it } from 'vitest';
import { generateBoard, rerollHarbours } from './generate';
import { frameFor } from './frame';
import { decodeBoard, encodeBoard } from './link';
import { CONFIG_FOR, PRESET_IDS } from './testing';
import { getTopology } from './topology';
import type { Board, NumberToken, Terrain } from './types';

// Generated once from docs/plan/reference/generator-reference.mjs: main56, default rules, 4 islands, seed 1.
const FIXTURE: Board = {
  presetId: 'main56',
  shape: 'mainland',
  terrain: [
    'grain', 'desert', 'grain', 'ore', 'sea', 'wood', 'sea', 'brick', 'wool',
    'wood', 'ore', 'wool', 'sea', 'wool', 'sea', 'sea', 'sea', 'brick',
    'grain', 'desert', 'wood', 'sea', 'ore', 'wood', 'grain', 'brick', 'sea',
    'sea', 'brick', 'ore', 'wood', 'grain', 'brick', 'sea', 'grain', 'ore',
    'sea', 'sea', 'wool', 'sea', 'wood', 'wool', 'wood', 'wool', 'gold',
    'brick', 'sea', 'sea', 'sea', 'sea', 'ore', 'gold', 'brick', 'ore',
    'sea', 'sea', 'gold', 'sea', 'wool', 'grain',
  ],
  numbers: [
    9, null, 11, 8, null, 4, null, 8, 11,
    5, 12, 10, null, 10, null, null, null, 2,
    4, null, 6, null, 11, 3, 2, 8, null,
    null, 12, 3, 4, 5, 9, null, 6, 10,
    null, null, 6, null, 12, 10, 3, 4, 2,
    9, null, null, null, null, 5, 11, 5, 6,
    null, null, 9, null, 3, 8,
  ],
  harbours: [
    { cell: 2, dir: 5, type: 'any' },
    { cell: 17, dir: 3, type: 'any' },
    { cell: 42, dir: 0, type: 'grain' },
    { cell: 50, dir: 3, type: 'any' },
    { cell: 38, dir: 1, type: 'any' },
    { cell: 5, dir: 0, type: 'wool' },
    { cell: 13, dir: 4, type: 'brick' },
    { cell: 20, dir: 5, type: 'ore' },
    { cell: 59, dir: 2, type: 'any' },
    { cell: 25, dir: 4, type: 'any' },
    { cell: 18, dir: 2, type: 'wood' },
  ],
};

it('round trips 100 boards', () => {
  for (const id of PRESET_IDS) {
    for (let seed = 1; seed <= 10; seed++) {
      const { board } = generateBoard(CONFIG_FOR[id], seed);
      expect(decodeBoard(encodeBoard(board))).toEqual(board);
    }
  }
}, 60_000);

it('rejects anything invalid', () => {
  const text = encodeBoard(FIXTURE);
  const [head, preset, shape, terrain, numbers, harbours] = text.split('.');
  const join = (...p: string[]) => [head, preset, shape, ...p].join('.');
  const first = harbours.slice(0, 4);
  const bad = [
    '', '#', 'nonsense', '#v2.a.b.c.d.e', text.slice(1), text.slice(0, -1), text.slice(0, 40), `${text}.`, `${text}a`,
    text.replace('#v2', '#v1'), text.replace('main56', 'main57'), text.replace('main56', 'toString'),
    text.replace('mainland', 'islands'),
    join(`q${terrain.slice(1)}`, numbers, harbours),
    join(terrain, `7${numbers.slice(1)}`, harbours),
    join(terrain, `0${numbers.slice(1)}`, harbours), // land without a number
    join(terrain, numbers[0] + numbers[0] + numbers.slice(2), harbours), // sea with a number
    join(terrain, numbers, `${harbours}${first}`), // more than the map has
    join(terrain, numbers, first + first), // shared corners
    join(terrain, numbers, `010${first[3]}`), // on a sea hex
    join(terrain, numbers, 'zz0a'),
    join(terrain, numbers, `${first.slice(0, 2)}9a`),
    join(terrain, numbers, `${first.slice(0, 3)}z`),
  ];
  for (const value of bad) expect(decodeBoard(value), value).toBeNull();
  expect(decodeBoard(text)).toEqual(FIXTURE);
});

it('rejects a link cut off between two harbours', () => {
  const text = encodeBoard(FIXTURE);
  for (let k = 0; k < FIXTURE.harbours.length; k++) {
    const cut = text.slice(0, text.length - 4 * (FIXTURE.harbours.length - k));
    expect(decodeBoard(cut), cut).toBeNull();
  }
  // Swapped types still have to be the map's own.
  expect(decodeBoard(text.replace(/a(?=[^.]*$)/, 's'))).toBeNull();
});

it('accepts a crowded map that could not take all its harbours', () => {
  // One small island: room for only a few of the eleven harbours.
  const t = getTopology('main56');
  const terrain = new Array<Terrain>(t.n).fill('sea');
  const numbers = new Array<NumberToken | null>(t.n).fill(null);
  const island = [20, t.neighbours[20][0], t.neighbours[20][1]];
  island.forEach((cell, i) => {
    terrain[cell] = (['wood', 'wool', 'grain'] as const)[i];
    numbers[cell] = ([4, 5, 9] as const)[i];
  });
  const empty: Board = { presetId: 'main56', shape: 'mainland', terrain, numbers, harbours: [] };
  const { board } = rerollHarbours(empty, CONFIG_FOR.main56, 1);
  expect(board.harbours.length).toBeGreaterThan(1);
  expect(board.harbours.length).toBeLessThan(11);
  const text = encodeBoard(board);
  expect(decodeBoard(text)).toEqual(board);
  expect(decodeBoard(text.slice(0, -4))).toBeNull();
});

it('rejects a base game link with a harbour missing', () => {
  const { board } = generateBoard(CONFIG_FOR.base34, 1);
  expect(decodeBoard(encodeBoard({ ...board, harbours: board.harbours.slice(1) }))).toBeNull();
});

it('rejects base game harbours off every second ring tile', () => {
  const { board } = generateBoard(CONFIG_FOR.base34, 1);
  const frame = frameFor('base34');
  if (frame.kind !== 'ring') throw new Error('no ring');
  // The same types on other tiles.
  const places = frame.hexes.map((hex) => hex.edges[0]);
  const fits = (start: number[]) => {
    const harbours = board.harbours.map((h, i) => ({ ...h, ...places[start[i]] }));
    return decodeBoard(encodeBoard({ ...board, harbours })) !== null;
  };
  const even = Array.from({ length: 9 }, (_, i) => 2 * i);
  expect(fits(even)).toBe(true);
  // The last one moves one tile on, away from the others' half of the ring.
  expect(fits([...even.slice(0, 8), 17])).toBe(false);
});
