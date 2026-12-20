// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { components } from './common';
import { islandRange } from './config';
import { PRESETS } from './data';
import { buildMap, generateBoard } from './generate';
import { CONFIG_FOR } from './testing';
import { getTopology } from './topology';
import type { GameConfig } from './types';

const large = (mapKind: 'mainland' | 'islands'): GameConfig => ({ ...CONFIG_FOR.large56, mapKind });
const CASES: [string, GameConfig][] = [
  ['main34', CONFIG_FOR.main34], ['main56', CONFIG_FOR.main56], ['large56 mainland', large('mainland')],
  ['isles3', CONFIG_FOR.isles3], ['isles4', CONFIG_FOR.isles4], ['isles5', CONFIG_FOR.isles5], ['isles6', CONFIG_FOR.isles6],
  ['large56 islands', large('islands')],
];

describe.each(CASES)('islands on %s', (_name, base) => {
  const { min, max } = islandRange(base)!;
  const counts = Array.from({ length: max - min + 1 }, (_, k) => min + k);
  it.each(counts)('%i islands', (islands) => {
    const config = { ...base, islands };
    let clean = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const { board, violations } = generateBoard(config, seed);
      const t = getTopology(board.presetId);
      expect(components(t, (i) => board.terrain[i] !== 'sea').groups, `seed ${seed}`).toHaveLength(islands);
      if (!violations.length) clean++;
    }
    expect(clean / 30).toBeGreaterThanOrEqual(0.95);
  }, 60_000);
});

it('returns a board and violations for an impossible setup, quickly', () => {
  const start = performance.now();
  const { board, violations } = buildMap(CONFIG_FOR.isles6, PRESETS.main56, 'islands', 12, 1);
  expect(performance.now() - start).toBeLessThan(1000);
  expect(board.terrain).toHaveLength(60);
  expect(violations.length).toBeGreaterThan(0);
});
