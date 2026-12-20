// Keeps settings valid and rebuilds them from stored or shared data.
import {
  DEFAULT_CONFIG, DEFAULT_RULES, PRESETS, getTopology, isBigPreset, islandRange, presetFor, seaRange, terrainLimits,
} from '../engine';
import type { Board, GameConfig, Rules, Terrain } from '../engine';

export type LandTerrain = Exclude<Terrain, 'sea'>;
export const LAND: readonly LandTerrain[] = ['wood', 'wool', 'grain', 'brick', 'ore', 'gold', 'desert'];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Terrain counts the tray shows: the preset's, with the family's changes, sea as the remainder. */
export function terrainCounts(config: GameConfig): Record<Terrain, number> {
  const preset = PRESETS[presetFor(config).id];
  const counts = { ...preset.terrain, ...config.terrainOverride };
  const cells = preset.lines.reduce((a, b) => a + b, 0);
  counts.sea = cells - LAND.reduce((sum, terrain) => sum + counts[terrain], 0);
  return counts;
}

function cleanOverride(config: GameConfig): GameConfig['terrainOverride'] {
  if (!config.terrainOverride) return null;
  const official = PRESETS[presetFor(config).id].terrain;
  const limits = terrainLimits(config);
  const override: Partial<Record<LandTerrain, number>> = {};
  for (const terrain of LAND) {
    override[terrain] = clamp(config.terrainOverride[terrain] ?? official[terrain], 0, limits[terrain]);
  }
  const sea = terrainCounts({ ...config, terrainOverride: override }).sea;
  const range = seaRange(config);
  if (sea < range.min || sea > range.max) return null;
  return LAND.every((terrain) => override[terrain] === official[terrain]) ? null : override;
}

export function normalizeConfig(next: GameConfig, previous: GameConfig): GameConfig {
  const large = next.large && next.seafarers && next.players >= 5 && next.mapKind !== 'random';
  const config: GameConfig = { ...next, large };
  const samePreset = presetFor(config).id === presetFor(previous).id;
  config.terrainOverride = config.seafarers && samePreset ? cleanOverride(config) : null;
  const range = islandRange(config);
  if (range) {
    config.islands = next.mapKind !== previous.mapKind ? range.default : clamp(next.islands, range.min, range.max);
  }
  return config;
}

function countIslands(board: Board): number {
  const { neighbours } = getTopology(board.presetId);
  const seen = new Set<number>();
  let islands = 0;
  board.terrain.forEach((terrain, start) => {
    if (terrain === 'sea' || seen.has(start)) return;
    islands++;
    seen.add(start);
    const open = [start];
    for (let cell = open.pop(); cell !== undefined; cell = open.pop()) {
      for (const next of neighbours[cell]!) {
        if (next < 0 || board.terrain[next] === 'sea' || seen.has(next)) continue;
        seen.add(next);
        open.push(next);
      }
    }
  });
  return islands;
}

/** Settings that match a board someone shared; house rules stay as they are. */
export function configForBoard(board: Board, current: GameConfig): GameConfig {
  const { presetId, shape } = board;
  let players: GameConfig['players'] = isBigPreset(presetId)
    ? (current.players >= 5 ? current.players : 5)
    : current.players === 3 ? 3 : 4;
  // Maps for one player count name it.
  const named = /^(?:isles|new)([3-6])$/.exec(presetId);
  if (named) players = Number(named[1]) as GameConfig['players'];
  const seafarers = shape !== 'none';
  const config: GameConfig = {
    ...current,
    players,
    seafarers,
    mapKind: shape === 'none' ? current.mapKind : shape,
    large: presetId === 'large56',
    terrainOverride: null,
  };
  if (seafarers) {
    const counted = Object.fromEntries(LAND.map((type) => [type, board.terrain.filter((t) => t === type).length]));
    // Drops the override again when the counts are the official ones.
    config.terrainOverride = cleanOverride({ ...config, terrainOverride: counted });
  }
  const range = islandRange(config);
  if (range) config.islands = clamp(countIslands(board), range.min, range.max);
  return config;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const RULE_VALUES: Partial<Record<keyof Rules, readonly unknown[]>> = {
  maxSameTerrainGroup: [1, 2, 3, null],
  maxIntersectionPips: [10, 11, 12, null],
  balanceResources: ['off', 'normal', 'strict'],
  desert: ['anywhere', 'coast', 'inland'],
};

/** Stored settings, or null when anything does not fit. */
export function readConfig(value: unknown): GameConfig | null {
  if (!isRecord(value) || !isRecord(value.rules)) return null;
  const { players, seafarers, mapKind, large, islands, terrainOverride, rules } = value;
  const rulesFit = (Object.keys(DEFAULT_RULES) as (keyof Rules)[]).every((key) =>
    (RULE_VALUES[key] ?? [true, false]).includes(rules[key]),
  );
  const overrideFits =
    terrainOverride === null ||
    (isRecord(terrainOverride) && Object.values(terrainOverride).every((n) => Number.isInteger(n)));
  const fits =
    rulesFit &&
    overrideFits &&
    [3, 4, 5, 6].includes(players as number) &&
    typeof seafarers === 'boolean' &&
    ['mainland', 'islands', 'random'].includes(mapKind as string) &&
    typeof large === 'boolean' &&
    Number.isInteger(islands);
  if (!fits) return null;
  // Only today's settings are taken over, so that ones an older version stored are dropped.
  const config = Object.fromEntries(
    (Object.keys(DEFAULT_CONFIG) as (keyof GameConfig)[]).map((key) => [key, value[key]]),
  ) as unknown as GameConfig;
  return normalizeConfig(config, config);
}
