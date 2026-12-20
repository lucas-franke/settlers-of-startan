// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { generateBoard } from './generate';
import { CONFIG_FOR, PRESET_IDS, STRICTEST } from './testing';

describe.each(PRESET_IDS)('%s with the strictest rules', (id) => {
  it('breaks none on 50 seeds', () => {
    const config = { ...CONFIG_FOR[id], rules: STRICTEST };
    for (let seed = 1; seed <= 50; seed++) expect(generateBoard(config, seed).violations, `seed ${seed}`).toEqual([]);
  }, 60_000);
});

it('logs the time for new6', () => {
  const times = Array.from({ length: 50 }, (_, k) => {
    const start = performance.now();
    generateBoard(CONFIG_FOR.new6, k + 1);
    return performance.now() - start;
  }).sort((a, b) => a - b);
  console.log(`new6: median ${times[25].toFixed(0)} ms, max ${times[49].toFixed(0)} ms`);
}, 60_000);
