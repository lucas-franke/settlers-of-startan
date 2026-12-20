// Test double for the engine, so these tests do not depend on how maps are generated.
import { PRESETS, TERRAINS, presetFor } from '../engine/data';
import type { Board, GameConfig } from '../engine/types';

export function fakeBoard(config: GameConfig, seed: number): Board {
  const { id, shape } = presetFor(config);
  const preset = PRESETS[id];
  const terrain = TERRAINS.flatMap((kind) => Array.from({ length: preset.terrain[kind] }, () => kind));
  const numbers = terrain.map((kind) => (kind === 'sea' || kind === 'desert' ? null : seed % 2 ? 5 : 9));
  return { presetId: id, shape, terrain, numbers, harbours: [] };
}

export const fakeEngine = {
  generateBoard: (config: GameConfig, seed: number) => ({ board: fakeBoard(config, seed), violations: [] }),
  rerollNumbers: (board: Board) => ({ board: { ...board, numbers: [...board.numbers] }, violations: [] }),
  rerollHarbours: (board: Board) => ({ board: { ...board, harbours: [] }, violations: [] }),
  evaluateBoard: () => [],
  encodeBoard: (board: Board) => JSON.stringify(board),
  decodeBoard: (text: string): Board | null => {
    try {
      return JSON.parse(text) as Board;
    } catch {
      return null;
    }
  },
};
