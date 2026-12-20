import type { Board } from './types';

/** Swaps two different land tiles, each with its number. Harbours stay where they are. */
export function swapTiles(board: Board, a: number, b: number): Board {
  const { terrain, numbers } = board;
  if (a === b || !terrain[a] || !terrain[b] || terrain[a] === 'sea' || terrain[b] === 'sea') return board;
  const nextTerrain = [...terrain];
  const nextNumbers = [...numbers];
  [nextTerrain[a], nextTerrain[b]] = [terrain[b], terrain[a]];
  [nextNumbers[a], nextNumbers[b]] = [numbers[b], numbers[a]];
  return { ...board, terrain: nextTerrain, numbers: nextNumbers };
}
