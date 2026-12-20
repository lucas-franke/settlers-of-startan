// Share links hold the whole map behind `#`, so they work on any static host and in any subfolder.
import { decodeBoard, encodeBoard, type Board } from '../engine';
import { useAppStore } from '../state/store';

export function shareUrl(board: Board): string {
  const { origin, pathname } = window.location;
  return origin + pathname + encodeBoard(board);
}

/** Shows the map the address holds, if any, and tidies the address. False for a link that shows none. */
export function openLinkFromAddress(): boolean {
  const { hash, pathname, search } = window.location;
  if (!hash) return true;
  window.history.replaceState(window.history.state, '', pathname + search);
  const board = decodeBoard(hash);
  if (board) useAppStore.getState().openSharedBoard(board);
  return board !== null;
}
