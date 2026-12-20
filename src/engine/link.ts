// Share links: #v2.<presetId>.<shape>.<terrain>.<numbers>.<harbours> (spec section 5).
import { PRESETS, harbourTypes } from './data';
import { frameFor } from './frame';
import { roomForHarbour } from './harbours';
import { EDGE_CORNERS, NEIGHBOUR_OFFSETS, getTopology } from './topology';
import type { Board, Direction, Harbour, HarbourType, NumberToken, PresetId, Shape, Terrain } from './types';

const TERRAIN_LETTER: Record<Terrain, string> = {
  wood: 'w', wool: 's', grain: 'g', brick: 'b', ore: 'o', desert: 'd', gold: 'u', sea: 'x',
};
const TERRAIN_BY_LETTER = new Map(Object.entries(TERRAIN_LETTER).map(([t, letter]) => [letter, t as Terrain]));
const HARBOUR_BY_LETTER = new Map<string, HarbourType>(
  [['w', 'wood'], ['s', 'wool'], ['g', 'grain'], ['b', 'brick'], ['o', 'ore'], ['a', 'any']],
);
const NUMBER_BY_CHAR = new Map<string, NumberToken | null>(
  ([0, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12] as const).map((n) => [n.toString(36), n || null]),
);

/** The shapes each preset is generated with (spec 3.3). */
const SHAPES: Record<PresetId, readonly Shape[]> = {
  base34: ['none'], base56: ['none'],
  main34: ['mainland'], main56: ['mainland'], large56: ['mainland', 'islands'],
  isles3: ['islands'], isles4: ['islands'], isles5: ['islands'], isles6: ['islands'],
  new3: ['random'], new4: ['random'], new5: ['random'], new6: ['random'],
};

/** Base game harbours lie on every second tile of the ring around the island. */
function onEverySecondHex(presetId: PresetId, harbours: Harbour[]): boolean {
  const frame = frameFor(presetId);
  if (frame.kind !== 'ring') return false;
  const { cells } = getTopology(presetId);
  const used = harbours.map(({ cell, dir }) => {
    const [dl, dp] = NEIGHBOUR_OFFSETS[dir];
    return frame.hexes.findIndex((h) => h.line === cells[cell].line + dl && h.pos === cells[cell].pos + dp);
  });
  return new Set(used).size === used.length && used.every((i) => i >= 0 && i % 2 === used[0] % 2);
}

export function encodeBoard(board: Board): string {
  const terrain = board.terrain.map((t) => TERRAIN_LETTER[t]).join('');
  const numbers = board.numbers.map((n) => (n ?? 0).toString(36)).join('');
  const harbours = board.harbours
    .map((h) => h.cell.toString(36).padStart(2, '0') + h.dir + (h.type === 'any' ? 'a' : TERRAIN_LETTER[h.type]))
    .join('');
  return `#v2.${board.presetId}.${board.shape}.${terrain}.${numbers}.${harbours}`;
}

export function decodeBoard(text: string): Board | null {
  const parts = text.split('.');
  if (parts.length !== 6 || parts[0] !== '#v2') return null;
  const [, id, shapeText, terrainText, numberText, harbourText] = parts;
  if (!Object.hasOwn(PRESETS, id)) return null;
  const presetId = id as PresetId;
  const shape = SHAPES[presetId].find((s) => s === shapeText);
  if (!shape) return null;
  const t = getTopology(presetId);
  if (terrainText.length !== t.n || numberText.length !== t.n || harbourText.length % 4) return null;

  const terrain: Terrain[] = [];
  const numbers: (NumberToken | null)[] = [];
  for (let i = 0; i < t.n; i++) {
    const type = TERRAIN_BY_LETTER.get(terrainText[i]);
    const value = NUMBER_BY_CHAR.get(numberText[i]);
    if (!type || value === undefined || (value === null) !== (type === 'sea' || type === 'desert')) return null;
    terrain.push(type);
    numbers.push(value);
  }

  // Fewer harbours than planned is possible (they did not all fit); the base game's ring always takes all of them.
  const count = harbourText.length / 4;
  const planned = PRESETS[presetId].harbours;
  if (count > planned || (shape === 'none' && count !== planned)) return null;
  const harbours: Harbour[] = [];
  const taken = new Set<number>();
  for (let k = 0; k < harbourText.length; k += 4) {
    const chunk = harbourText.slice(k, k + 4);
    const type = HARBOUR_BY_LETTER.get(chunk[3]);
    if (!/^[0-9a-z]{2}[0-5]/.test(chunk) || !type) return null;
    const cell = parseInt(chunk.slice(0, 2), 36);
    const dir = Number(chunk[2]) as Direction;
    if (cell >= t.n || terrain[cell] === 'sea') return null;
    const other = t.neighbours[cell][dir];
    if (other >= 0 && terrain[other] !== 'sea') return null;
    for (const c of EDGE_CORNERS[dir]) {
      const corner = t.cellCorners[cell][c];
      if (taken.has(corner)) return null;
      taken.add(corner);
    }
    harbours.push({ cell, dir, type });
  }
  const left = harbourTypes(PRESETS[presetId]);
  for (const { type } of harbours) {
    const k = left.indexOf(type);
    if (k < 0) return null;
    left.splice(k, 1);
  }
  if (shape === 'none' && !onEverySecondHex(presetId, harbours)) return null;
  // A link cut off between two harbours would still read well; the generator never leaves room for one.
  if (count < planned && roomForHarbour(t, terrain, shape, harbours)) return null;
  return { presetId, shape, terrain, numbers, harbours };
}
