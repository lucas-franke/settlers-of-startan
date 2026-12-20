import { islandRange, resolvePreset } from './config';
import { NUMBERS, PRESETS, harbourTypes } from './data';
import { evaluateBoard } from './evaluate';
import { placeHarbours, placeRingHarbours } from './harbours';
import { mulberry32 } from './rng';
import { placeLand, placeNumbers, placeTerrain } from './stages';
import { getTopology } from './topology';
import type { Board, GameConfig, GenerateResult, NumberToken, Preset, Shape } from './types';

const ATTEMPTS = 8;

/** Retries with fresh randomness and keeps the attempt that breaks the fewest rules. */
function bestOf<T>(attempt: () => { value: T; cost: number }): T {
  let best = attempt();
  for (let k = 1; k < ATTEMPTS && best.cost >= 1e-9; k++) {
    const next = attempt();
    if (next.cost < best.cost) best = next;
  }
  return best.value;
}

/** The full pipeline for a given set of pieces. Takes `islands` as it is, even if it cannot be met. */
export function buildMap(
  config: GameConfig, preset: Preset, shape: Shape, islands: number, seed: number,
): GenerateResult {
  const random = mulberry32(seed);
  const t = getTopology(preset.id);
  const { rules } = config;
  const tokens = NUMBERS.flatMap((n) => new Array<NumberToken>(preset.numbers[n]).fill(n));
  const board = bestOf<Board>(() => {
    const land = placeLand(t, preset.terrain.sea, shape, islands, random);
    const terrain = placeTerrain(t, land.state, preset.terrain, rules, shape, random);
    const numbers = placeNumbers(t, terrain.state, tokens, rules, random);
    const types = harbourTypes(preset);
    const harbours = shape === 'none'
      ? placeRingHarbours(preset.id, t, terrain.state, types, rules, random)
      : placeHarbours(t, terrain.state, types, rules, shape, random);
    return {
      value: { presetId: preset.id, shape, terrain: terrain.state, numbers: numbers.state, harbours: harbours.harbours },
      // Small size deviations of the islands are fine.
      cost: (land.cost > 1.5 ? land.cost : 0) + terrain.cost + numbers.cost + harbours.cost,
    };
  });
  return { board, violations: evaluateBoard(board, { ...config, islands }) };
}

export function generateBoard(config: GameConfig, seed: number): GenerateResult {
  const { preset, shape } = resolvePreset(config);
  const range = islandRange(config);
  const islands = range ? Math.min(range.max, Math.max(range.min, config.islands)) : config.islands;
  return buildMap(config, preset, shape, islands, seed);
}

export function rerollNumbers(board: Board, config: GameConfig, seed: number): GenerateResult {
  const random = mulberry32(seed);
  const t = getTopology(board.presetId);
  const tokens = board.numbers.filter((n): n is NumberToken => n !== null).sort((a, b) => a - b);
  const numbers = bestOf(() => {
    const placed = placeNumbers(t, board.terrain, tokens, config.rules, random);
    return { value: placed.state, cost: placed.cost };
  });
  const next = { ...board, numbers };
  return { board: next, violations: evaluateBoard(next, config) };
}

export function rerollHarbours(board: Board, config: GameConfig, seed: number): GenerateResult {
  const random = mulberry32(seed);
  const t = getTopology(board.presetId);
  // All of the map's harbours, also those that did not fit last time.
  const types = harbourTypes(PRESETS[board.presetId]);
  const harbours = bestOf(() => {
    const placed = board.shape === 'none'
      ? placeRingHarbours(board.presetId, t, board.terrain, types, config.rules, random)
      : placeHarbours(t, board.terrain, types, config.rules, board.shape, random);
    return { value: placed.harbours, cost: placed.cost };
  });
  const next = { ...board, harbours };
  return { board: next, violations: evaluateBoard(next, config) };
}
