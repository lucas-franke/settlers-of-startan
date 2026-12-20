// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, DEFAULT_RULES } from './data';
import { evaluateBoard } from './evaluate';
import type { Board, GameConfig, Harbour, NumberToken, PresetId, RuleId, Rules, Shape, Terrain } from './types';

const OFF: Rules = {
  ...DEFAULT_RULES, noAdjacentReds: false, noAdjacentSameNumber: false, noAdjacent2And12: false,
  maxSameTerrainGroup: null, maxIntersectionPips: null, balanceResources: 'off', spreadReds: false,
  goldWithoutReds: false, goldOffMainIsland: false, spreadHarbours: false, harbourAwayFromOwnResource: false,
};

type Tiles = Record<number, [Terrain, NumberToken | null]>;

/** A small board: everything sea except the given cells. base34 lines are 3 4 5 4 3, the middle cell is 9. */
function make(tiles: Tiles, shape: Shape = 'random', harbours: Harbour[] = [], presetId: PresetId = 'base34'): Board {
  const terrain = new Array<Terrain>(19).fill('sea');
  const numbers = new Array<NumberToken | null>(19).fill(null);
  for (const [cell, [type, value]] of Object.entries(tiles)) {
    terrain[Number(cell)] = type;
    numbers[Number(cell)] = value;
  }
  return { presetId, shape, terrain, numbers, harbours };
}

const cellsFor = (board: Board, rule: RuleId, rules: Partial<Rules>, extra: Partial<GameConfig> = {}) =>
  evaluateBoard(board, { ...DEFAULT_CONFIG, ...extra, rules: { ...OFF, ...rules } }).find((v) => v.rule === rule)?.cells;

/** The board is reported with these cells when the rule is on, and not when it is off. */
function breaks(board: Board, rule: keyof Rules, on: Partial<Rules>, cells: number[]) {
  expect(cellsFor(board, rule, on)).toEqual(cells);
  expect(cellsFor(board, rule, {})).toBeUndefined();
}

describe('each rule alone', () => {
  it('red numbers', () => breaks(make({ 8: ['wood', 6], 9: ['wool', 8] }), 'noAdjacentReds', { noAdjacentReds: true }, [8, 9]));
  it('same number', () => breaks(make({ 8: ['wood', 5], 9: ['wool', 5] }), 'noAdjacentSameNumber', { noAdjacentSameNumber: true }, [8, 9]));
  it('2 and 12', () => breaks(make({ 8: ['wood', 2], 9: ['wool', 12] }), 'noAdjacent2And12', { noAdjacent2And12: true }, [8, 9]));

  it('terrain groups', () => {
    const board = make({ 8: ['wood', 3], 9: ['wood', 4], 10: ['wood', 5] });
    breaks(board, 'maxSameTerrainGroup', { maxSameTerrainGroup: 2 }, [8, 9, 10]);
    expect(cellsFor(board, 'maxSameTerrainGroup', { maxSameTerrainGroup: 3 })).toBeUndefined();
  });

  it('desert and gold never touch their own kind', () => {
    expect(cellsFor(make({ 8: ['desert', null], 9: ['desert', null] }), 'maxSameTerrainGroup', {})).toEqual([8, 9]);
    expect(cellsFor(make({ 8: ['gold', 3], 9: ['gold', 4] }), 'maxSameTerrainGroup', {})).toEqual([8, 9]);
  });

  it('strong corner', () => {
    const board = make({ 4: ['wood', 6], 5: ['wool', 5], 9: ['ore', 9] });
    breaks(board, 'maxIntersectionPips', { maxIntersectionPips: 12 }, [4, 5, 9]);
  });

  it('balance', () => {
    const board = make({ 0: ['wood', 6], 2: ['wool', 2] });
    expect(cellsFor(board, 'balanceResources', { balanceResources: 'normal' })).toEqual([0, 2]);
    expect(cellsFor(board, 'balanceResources', {})).toBeUndefined();
  });

  it('spread reds', () => breaks(make({ 0: ['wood', 6], 2: ['wood', 8] }), 'spreadReds', { spreadReds: true }, [0, 2]));

  it('duplicate number', () => breaks(
    make({ 0: ['wood', 4], 2: ['wood', 4], 9: ['wood', 5] }),
    'noDuplicateNumberPerResource', { noDuplicateNumberPerResource: true }, [0, 2]));

  it('desert on the coast or inland', () => {
    const all: Tiles = {};
    for (let i = 0; i < 19; i++) all[i] = i === 9 ? ['desert', null] : ['wood', 3];
    breaks(make(all, 'none'), 'desert', { desert: 'coast' }, [9]);
    breaks(make({ 0: ['desert', null] }, 'none'), 'desert', { desert: 'inland' }, [0]);
  });

  it('gold with red', () => breaks(make({ 9: ['gold', 8] }), 'goldWithoutReds', { goldWithoutReds: true }, [9]));

  it('gold on the main island', () => breaks(
    make({ 8: ['gold', 3], 9: ['wood', 4], 2: ['gold', 5] }, 'mainland'),
    'goldOffMainIsland', { goldOffMainIsland: true }, [8]));

  it('harbours close together', () => {
    const at = (a: number, b: number) => make({ 9: ['wood', 3] }, 'random', [
      { cell: 9, dir: a as Harbour['dir'], type: 'any' }, { cell: 9, dir: b as Harbour['dir'], type: 'any' },
    ]);
    breaks(at(0, 2), 'spreadHarbours', { spreadHarbours: true }, [9]); // one coast edge in between
    expect(cellsFor(at(0, 3), 'spreadHarbours', { spreadHarbours: true })).toBeUndefined(); // two
  });

  it('harbour at its own resource', () => breaks(
    make({ 9: ['wood', 3] }, 'random', [{ cell: 9, dir: 0, type: 'wood' }]),
    'harbourAwayFromOwnResource', { harbourAwayFromOwnResource: true }, [9]));

  it('knows no spacing rule in the base game', () => {
    const board = make({ 9: ['wood', 3] }, 'none', [{ cell: 9, dir: 0, type: 'any' }, { cell: 9, dir: 2, type: 'any' }]);
    expect(cellsFor(board, 'spreadHarbours', { spreadHarbours: true })).toBeUndefined();
  });
});

describe('always checked', () => {
  it('island count', () => {
    const board = make({ 0: ['wood', 3], 2: ['wood', 4], 9: ['wool', 5] }, 'mainland');
    expect(cellsFor(board, 'islandCount', {}, { islands: 2 })).toEqual([0, 2, 9]);
    expect(cellsFor(board, 'islandCount', {}, { islands: 3 })).toBeUndefined();
    expect(cellsFor({ ...board, shape: 'random' }, 'islandCount', {}, { islands: 2 })).toBeUndefined();
  });

  it('harbour count', () => expect(cellsFor(make({ 9: ['wood', 3] }), 'harbourCount', {})).toEqual([]));

  it('lakes', () => {
    const all: Tiles = {};
    for (let i = 0; i < 19; i++) if (i !== 9) all[i] = ['wood', 3];
    expect(cellsFor(make(all), 'noLakes', {})).toEqual([9]);
  });
});
