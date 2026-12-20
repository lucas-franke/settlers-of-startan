// What the view needs to know about a board beyond its piece list.
import { boxesInPlay, isBigPreset, pieceList, type Board, type BoxId } from '../engine';

export function isSeafarers(board: Board) {
  return board.shape !== 'none';
}

export function boxesFor(board: Board): BoxId[] {
  const inPlay = boxesInPlay(isBigPreset(board.presetId) ? 5 : 3, isSeafarers(board));
  // A map may borrow sea tiles from a box that is otherwise not needed.
  const borrowed = pieceList(board).terrain.flatMap((row) => row.from.map((f) => f.box));
  return [...new Set([...inPlay, ...borrowed])];
}
