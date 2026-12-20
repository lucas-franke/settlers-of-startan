// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { BOXES, HARBOUR_TYPES, NUMBERS, PRESETS, TERRAINS, boxesInPlay, harbourTypes, presetFor } from './data';
import type { Players, PresetId } from './types';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** The player count and Seafarers setting under which each preset is used (spec 3.3). */
const USED: Record<PresetId, { players: Players; seafarers: boolean }> = {
  base34: { players: 3, seafarers: false },
  base56: { players: 5, seafarers: false },
  main34: { players: 3, seafarers: true },
  main56: { players: 5, seafarers: true },
  large56: { players: 5, seafarers: true },
  isles3: { players: 3, seafarers: true },
  isles4: { players: 4, seafarers: true },
  isles5: { players: 5, seafarers: true },
  isles6: { players: 6, seafarers: true },
  new3: { players: 3, seafarers: true },
  new4: { players: 4, seafarers: true },
  new5: { players: 5, seafarers: true },
  new6: { players: 6, seafarers: true },
};

describe.each(Object.values(PRESETS))('preset $id', (preset) => {
  const { players, seafarers } = USED[preset.id];
  const boxes = boxesInPlay(players, seafarers).map((id) => BOXES[id]);

  it('has one tile per cell', () => {
    expect(sum(Object.values(preset.terrain))).toBe(sum(preset.lines));
  });

  it('has one number token per producing tile', () => {
    expect(sum(Object.values(preset.numbers))).toBe(sum(preset.lines) - preset.terrain.sea - preset.terrain.desert);
  });

  it('has as many harbour types as harbours', () => {
    expect(harbourTypes(preset)).toHaveLength(preset.harbours);
  });

  it('finds every piece in the boxes in play', () => {
    for (const t of TERRAINS) {
      // The random map for 4 borrows sea tiles from the extensions.
      const stock = preset.id === 'new4' && t === 'sea' ? Object.values(BOXES) : boxes;
      expect(sum(stock.map((b) => b.terrain[t])), t).toBeGreaterThanOrEqual(preset.terrain[t]);
    }
    for (const n of NUMBERS) expect(sum(boxes.map((b) => b.numbers[n])), `token ${n}`).toBeGreaterThanOrEqual(preset.numbers[n]);
    const types = harbourTypes(preset);
    for (const h of HARBOUR_TYPES) {
      const stock = sum(boxes.map((b) => (seafarers ? b.harbours : b.harbourTiles)[h]));
      expect(stock, h).toBeGreaterThanOrEqual(types.filter((x) => x === h).length);
    }
  });
});

it('gives only the big base game a second wool harbour', () => {
  const wool = (id: PresetId) => harbourTypes(PRESETS[id]).filter((h) => h === 'wool').length;
  expect([wool('base34'), wool('base56'), wool('main56'), wool('isles6')]).toEqual([1, 2, 1, 1]);
});

it('picks presets as in spec 3.3', () => {
  const pick = (players: Players, seafarers: boolean, mapKind: 'mainland' | 'islands' | 'random', large = false) =>
    presetFor({ players, seafarers, mapKind, large }).id;
  expect([pick(3, false, 'mainland'), pick(4, false, 'mainland'), pick(6, false, 'mainland')]).toEqual(['base34', 'base34', 'base56']);
  expect([pick(3, true, 'mainland'), pick(4, true, 'mainland'), pick(5, true, 'mainland'), pick(6, true, 'mainland', true)]).toEqual(['main34', 'main34', 'main56', 'large56']);
  expect([3, 4, 5, 6].map((p) => pick(p as Players, true, 'islands'))).toEqual(['isles3', 'isles4', 'isles5', 'isles6']);
  expect([3, 4, 5, 6].map((p) => pick(p as Players, true, 'random'))).toEqual(['new3', 'new4', 'new5', 'new6']);
  expect(pick(5, true, 'islands', true)).toBe('large56');
});
