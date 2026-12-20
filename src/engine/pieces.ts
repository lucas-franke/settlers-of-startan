// What to take out of which box, counted from the board itself.
import { pips } from './common';
import {
  BOXES, HARBOUR_TYPES, NUMBERS, NUMBER_BOX_ORDER, PIECE_BOX_ORDER, RESOURCES, TERRAINS, boxesInPlay, isBigPreset,
} from './data';
import { frameFor } from './frame';
import { getTopology } from './topology';
import type { BoxId, Board, FrameList, HarbourType, PieceList, PieceRow, ResourceStats } from './types';

function rows<K extends string | number>(
  kinds: readonly K[],
  items: readonly (K | null)[],
  order: readonly BoxId[],
  stock: (box: BoxId, kind: K) => number,
): PieceRow<K>[] {
  return kinds.flatMap((kind) => {
    const total = items.filter((item) => item === kind).length;
    if (!total) return [];
    let left = total;
    const from = order.flatMap((box) => {
      const count = Math.min(left, stock(box, kind));
      left -= count;
      return count ? [{ box, count }] : [];
    });
    return [{ kind, total, from }];
  });
}

function frameList(board: Board): FrameList {
  const frame = frameFor(board.presetId);
  if (frame.kind === 'ring') {
    return { kind: 'ring', seaWithHarbour: board.harbours.length, seaPlain: frame.hexes.length - board.harbours.length };
  }
  const xShort = frame.pieces.filter((p) => p.id === 'X-short').length;
  const xLong = frame.pieces.filter((p) => p.id === 'X-long').length;
  return { kind: 'rect', lettered: frame.pieces.length - xShort - xLong, xShort, xLong };
}

/**
 * Seafarers house rule: which harbours can be laid as sea tiles with a printed harbour from the base game.
 * Such a tile needs a sea cell of its own, so a harbour facing the frame stays a loose piece.
 * Maps the index of the harbour to its sea cell.
 */
export function harbourTileCells(board: Board): Map<number, number> {
  const result = new Map<number, number>();
  if (board.shape === 'none') return result;
  const boxes = boxesInPlay(isBigPreset(board.presetId) ? 5 : 3, true);
  const left = Object.fromEntries(
    HARBOUR_TYPES.map((type) => [type, boxes.reduce((sum, box) => sum + BOXES[box].harbourTiles[type], 0)]),
  ) as Record<HarbourType, number>;
  const { neighbours } = getTopology(board.presetId);
  const taken = new Set<number>();
  board.harbours.forEach(({ cell, dir, type }, i) => {
    const sea = neighbours[cell][dir];
    if (sea < 0 || board.terrain[sea] !== 'sea' || taken.has(sea) || !left[type]) return;
    left[type]--;
    taken.add(sea);
    result.set(i, sea);
  });
  return result;
}

export function pieceList(board: Board, { useHarbourTiles = false } = {}): PieceList {
  const onTiles = useHarbourTiles ? harbourTileCells(board) : new Map<number, number>();
  const tileCells = new Set(onTiles.values());
  const big = isBigPreset(board.presetId);
  const seafarers = board.shape !== 'none';
  const inPlay = boxesInPlay(big ? 5 : 3, seafarers);
  const used = (order: readonly BoxId[]) => order.filter((box) => inPlay.includes(box));
  // A map may need more sea than its own boxes hold; the other boxes come last.
  const tiles = [...used(PIECE_BOX_ORDER), ...PIECE_BOX_ORDER.filter((box) => !inPlay.includes(box))];
  return {
    // Sea cells that get a harbour tile are not plain sea.
    terrain: rows(TERRAINS, board.terrain.filter((_, cell) => !tileCells.has(cell)), tiles, (box, kind) => BOXES[box].terrain[kind]),
    numbers: rows(NUMBERS, board.numbers, used(NUMBER_BOX_ORDER[big ? 'big' : 'small']), (box, kind) => BOXES[box].numbers[kind]),
    harbours: rows(HARBOUR_TYPES, board.harbours.filter((_, i) => !onTiles.has(i)).map((h) => h.type), used(PIECE_BOX_ORDER),
      (box, kind) => (seafarers ? BOXES[box].harbours : BOXES[box].harbourTiles)[kind]),
    harbourTiles: rows(HARBOUR_TYPES, board.harbours.filter((_, i) => onTiles.has(i)).map((h) => h.type), used(PIECE_BOX_ORDER),
      (box, kind) => BOXES[box].harbourTiles[kind]),
    frame: frameList(board),
  };
}

export function resourceStats(board: Board): ResourceStats[] {
  return RESOURCES.map((resource) => {
    const cells = board.terrain.flatMap((terrain, cell) => (terrain === resource ? [cell] : []));
    return { resource, tiles: cells.length, pips: cells.reduce((sum, cell) => sum + pips(board.numbers[cell]), 0) };
  });
}
