// Box contents, maps and limits from docs/plan/spec.md section 3. Verified against the rulebooks.
import type {
  BoxId, GameConfig, HarbourType, NumberCounts, NumberToken, Players, Preset, PresetId,
  Resource, Rules, Shape, Terrain, TerrainCounts,
} from './types';

export const RESOURCES: readonly Resource[] = ['wood', 'wool', 'grain', 'brick', 'ore'];
/** Display and piece-list order. */
export const TERRAINS: readonly Terrain[] = ['wood', 'wool', 'grain', 'brick', 'ore', 'gold', 'desert', 'sea'];
export const NUMBERS: readonly NumberToken[] = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
export const HARBOUR_TYPES: readonly HarbourType[] = ['wood', 'wool', 'grain', 'brick', 'ore', 'any'];

const terrain = (
  sea: number, desert: number, gold: number,
  wood: number, wool: number, grain: number, brick: number, ore: number,
): TerrainCounts => ({ sea, desert, gold, wood, wool, grain, brick, ore });

/** Counts for 2 3 4 5 6 8 9 10 11 12. */
const numbers = (...c: [number, number, number, number, number, number, number, number, number, number]): NumberCounts => ({
  2: c[0], 3: c[1], 4: c[2], 5: c[3], 6: c[4], 8: c[5], 9: c[6], 10: c[7], 11: c[8], 12: c[9],
});

const harbourCounts = (resources: number, wool: number, any: number): Record<HarbourType, number> => ({
  wood: resources, wool, grain: resources, brick: resources, ore: resources, any,
});
const NO_HARBOURS = harbourCounts(0, 0, 0);

export interface Box {
  /** `sea` counts the plain sea tiles only. */
  terrain: TerrainCounts;
  numbers: NumberCounts;
  /** Loose harbour pieces, used with Seafarers. */
  harbours: Record<HarbourType, number>;
  /** Sea tiles with a printed harbour, used without Seafarers. */
  harbourTiles: Record<HarbourType, number>;
}

// First edition.
export const BOXES: Record<BoxId, Box> = {
  base: {
    terrain: terrain(9, 1, 0, 4, 4, 4, 3, 3), numbers: numbers(1, 2, 2, 2, 2, 2, 2, 2, 2, 1),
    harbours: NO_HARBOURS, harbourTiles: harbourCounts(1, 1, 4),
  },
  ext56: {
    terrain: terrain(2, 1, 0, 2, 2, 2, 2, 2), numbers: numbers(2, 3, 3, 3, 3, 3, 3, 3, 3, 2),
    harbours: NO_HARBOURS, harbourTiles: { ...NO_HARBOURS, wool: 1, any: 1 },
  },
  sea: {
    terrain: terrain(12, 3, 2, 1, 1, 1, 2, 2), numbers: numbers(1, 1, 1, 1, 1, 1, 1, 1, 1, 1),
    harbours: harbourCounts(1, 1, 7), harbourTiles: NO_HARBOURS,
  },
  sea56: {
    terrain: terrain(8, 0, 1, 0, 0, 0, 0, 0), numbers: numbers(0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
    harbours: NO_HARBOURS, harbourTiles: NO_HARBOURS,
  },
};

export function boxesInPlay(players: Players, seafarers: boolean): BoxId[] {
  const boxes: BoxId[] = ['base'];
  if (players >= 5) boxes.push('ext56');
  if (seafarers) boxes.push('sea');
  if (seafarers && players >= 5) boxes.push('sea56');
  return boxes;
}

/** Order in which tiles and harbours are taken from the boxes. */
export const PIECE_BOX_ORDER: readonly BoxId[] = ['base', 'ext56', 'sea', 'sea56'];
/** Order in which number tokens are taken from the boxes. */
export const NUMBER_BOX_ORDER: { small: readonly BoxId[]; big: readonly BoxId[] } = {
  small: ['base', 'sea'],
  big: ['ext56', 'sea', 'base'],
};

/** Seafarers maps: 7 rows, alternately `length` and `length - 1` hexes, inside a rectangular frame. */
const rows = (length: number) => Array.from({ length: 7 }, (_, i) => length - (i % 2));

const preset = (id: PresetId, lines: number[], t: TerrainCounts, n: NumberCounts, harbours: number): Preset =>
  ({ id, lines, terrain: t, numbers: n, harbours });

export const PRESETS: Record<PresetId, Preset> = {
  base34: preset('base34', [3, 4, 5, 4, 3], terrain(0, 1, 0, 4, 4, 4, 3, 3), numbers(1, 2, 2, 2, 2, 2, 2, 2, 2, 1), 9),
  base56: preset('base56', [3, 4, 5, 6, 5, 4, 3], terrain(0, 2, 0, 6, 6, 6, 5, 5), numbers(2, 3, 3, 3, 3, 3, 3, 3, 3, 2), 11),
  main34: preset('main34', rows(7), terrain(19, 1, 2, 5, 5, 5, 4, 5), numbers(2, 3, 3, 3, 2, 3, 3, 3, 3, 1), 9),
  main56: preset('main56', rows(9), terrain(21, 2, 2, 7, 7, 7, 7, 7), numbers(3, 4, 4, 3, 4, 4, 4, 4, 4, 3), 11),
  large56: preset('large56', rows(10), terrain(28, 2, 2, 7, 7, 7, 7, 7), numbers(3, 4, 4, 3, 4, 4, 4, 4, 4, 3), 11),
  isles3: preset('isles3', rows(5), terrain(17, 0, 0, 3, 3, 3, 3, 3), numbers(1, 1, 2, 1, 2, 2, 2, 2, 1, 1), 8),
  isles4: preset('isles4', rows(6), terrain(18, 0, 0, 4, 5, 4, 4, 4), numbers(1, 2, 3, 2, 2, 2, 3, 3, 2, 1), 10),
  isles5: preset('isles5', rows(8), terrain(26, 0, 0, 6, 6, 5, 5, 5), numbers(2, 3, 3, 3, 3, 3, 3, 3, 2, 2), 10),
  isles6: preset('isles6', rows(9), terrain(28, 0, 0, 7, 7, 6, 6, 6), numbers(2, 3, 4, 4, 3, 3, 4, 4, 3, 2), 11),
  new3: preset('new3', rows(6), terrain(19, 0, 0, 4, 4, 4, 4, 4), numbers(1, 2, 2, 2, 2, 2, 3, 3, 2, 1), 9),
  new4: preset('new4', rows(7), terrain(23, 0, 0, 5, 5, 5, 4, 4), numbers(1, 3, 3, 3, 2, 2, 3, 3, 2, 1), 10),
  new5: preset('new5', rows(8), terrain(26, 0, 0, 6, 6, 5, 5, 5), numbers(2, 3, 3, 3, 3, 2, 4, 3, 3, 1), 10),
  new6: preset('new6', rows(9), terrain(28, 0, 0, 7, 7, 6, 6, 6), numbers(2, 3, 4, 4, 3, 3, 4, 4, 3, 2), 10),
};

const BIG_PRESETS: readonly PresetId[] = ['base56', 'main56', 'large56', 'isles5', 'isles6', 'new5', 'new6'];
/** True for the maps of 5–6 players, which need the extension boxes. */
export const isBigPreset = (id: PresetId): boolean => BIG_PRESETS.includes(id);

/** Which harbours a map uses: one of each resource, the rest 3:1. The big base game has a second wool harbour. */
export function harbourTypes({ id, harbours }: Pick<Preset, 'id' | 'harbours'>): HarbourType[] {
  const types: HarbourType[] = [...RESOURCES];
  if (id === 'base56') types.push('wool');
  while (types.length < harbours) types.push('any');
  return types;
}

/** Spec 3.3. `shape` is what the generator builds, independent of which preset supplies the pieces. */
export function presetFor(config: Pick<GameConfig, 'players' | 'seafarers' | 'mapKind' | 'large'>): { id: PresetId; shape: Shape } {
  const { players, seafarers, mapKind, large } = config;
  const big = players >= 5;
  if (!seafarers) return { id: big ? 'base56' : 'base34', shape: 'none' };
  if (mapKind === 'random') return { id: `new${players}`, shape: 'random' };
  if (big && large) return { id: 'large56', shape: mapKind };
  if (mapKind === 'mainland') return { id: big ? 'main56' : 'main34', shape: 'mainland' };
  return { id: `isles${players}`, shape: 'islands' };
}

export interface IslandRange { min: number; max: number; default: number }

const islands = (standard: number): IslandRange => ({ min: 2, max: 8, default: standard });

/** Total islands for shape 'mainland', main island included. */
export const MAINLAND_ISLANDS: IslandRange = islands(4);
/** Total islands for shape 'islands', by preset. */
export const ISLES_ISLANDS: Partial<Record<PresetId, IslandRange>> = {
  isles3: islands(4),
  isles4: islands(4),
  isles5: islands(5),
  isles6: islands(6),
  large56: islands(4),
};

export const DEFAULT_RULES: Rules = {
  noAdjacentReds: true,
  noAdjacentSameNumber: true,
  noAdjacent2And12: true,
  maxSameTerrainGroup: 1,
  maxIntersectionPips: 11,
  balanceResources: 'normal',
  spreadReds: true,
  noDuplicateNumberPerResource: false,
  desert: 'anywhere',
  goldWithoutReds: true,
  goldOffMainIsland: true,
  spreadHarbours: true,
  harbourAwayFromOwnResource: true,
};

export const DEFAULT_CONFIG: GameConfig = {
  players: 5,
  seafarers: true,
  mapKind: 'mainland',
  large: false,
  islands: 4,
  terrainOverride: null,
  withGold: true,
  withDesert: true,
  rules: DEFAULT_RULES,
};
