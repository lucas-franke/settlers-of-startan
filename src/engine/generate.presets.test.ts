// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { resolvePreset } from './config';
import { NUMBERS, TERRAINS } from './data';
import { evaluateBoard } from './evaluate';
import { generateBoard } from './generate';
import { CONFIG_FOR, PRESET_IDS } from './testing';

describe.each(PRESET_IDS)('%s with default rules', (id) => {
  it('keeps the counts and all rules on 200 seeds, reproducibly', () => {
    const config = CONFIG_FOR[id];
    const { preset } = resolvePreset(config);
    expect(preset.id).toBe(id);
    for (let seed = 1; seed <= 200; seed++) {
      const { board, violations } = generateBoard(config, seed);
      for (const t of TERRAINS) expect(board.terrain.filter((x) => x === t).length).toBe(preset.terrain[t]);
      for (const n of NUMBERS) expect(board.numbers.filter((x) => x === n).length).toBe(preset.numbers[n]);
      expect(board.harbours).toHaveLength(preset.harbours);
      expect(violations, `seed ${seed}`).toEqual([]);
      expect(evaluateBoard(board, config)).toEqual([]);
      if (seed % 20 === 0) expect(generateBoard(config, seed).board).toEqual(board);
    }
  }, 60_000);
});
