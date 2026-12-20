import { BOXES, ISLES_ISLANDS, MAINLAND_ISLANDS, NUMBERS, PRESETS, TERRAINS, boxesInPlay, presetFor } from './data';
import type { IslandRange } from './data';
import type { GameConfig, NumberCounts, Preset, Shape, Terrain, TerrainCounts } from './types';

type LandTerrain = Exclude<Terrain, 'sea'>;

const LAND = TERRAINS.filter((t): t is LandTerrain => t !== 'sea');
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
/** Tie-break when tokens are added or removed: middling numbers first, extremes last. */
const TOKEN_ORDER = [5, 9, 4, 10, 3, 11, 6, 8, 2, 12] as const;

/** Adjusts a preset's tokens to `total`, keeping the proportions and staying inside the boxes. */
function deriveNumbers(preset: NumberCounts, total: number, stock: NumberCounts): NumberCounts {
  const n = { ...preset };
  const count = () => sum(NUMBERS.map((v) => n[v]));
  while (count() < total) {
    const v = TOKEN_ORDER.filter((x) => n[x] < stock[x])
      .reduce((a, b) => ((n[b] + 1) / preset[b] < (n[a] + 1) / preset[a] ? b : a));
    n[v]++;
  }
  while (count() > total) {
    const spare = TOKEN_ORDER.filter((x) => n[x] > 1);
    const v = (spare.length ? spare : TOKEN_ORDER.filter((x) => n[x] > 0))
      .reduce((a, b) => (n[b] / preset[b] > n[a] / preset[a] ? b : a));
    n[v]--;
  }
  return n;
}

const SWITCHES = { gold: 'withGold', desert: 'withDesert' } as const;

/** Gold and desert can be switched off on the Seafarers maps that officially have them. */
export function hasSwitch(config: GameConfig, type: keyof typeof SWITCHES): boolean {
  return config.seafarers && PRESETS[presetFor(config).id].terrain[type] > 0;
}

export function switchedOff(config: GameConfig, type: Terrain): boolean {
  return (type === 'gold' || type === 'desert') && !config[SWITCHES[type]] && hasSwitch(config, type);
}

/** The preset's tiles with the family's changes and switches, sea as the remainder. May not be buildable. */
export function wantedTerrain(config: GameConfig): TerrainCounts {
  const official = PRESETS[presetFor(config).id];
  const terrain = { ...official.terrain };
  if (!config.seafarers) return terrain;
  const limits = terrainLimits(config);
  for (const type of LAND) {
    const wanted = switchedOff(config, type) ? 0 : config.terrainOverride?.[type];
    if (wanted !== undefined) terrain[type] = Math.min(limits[type], Math.max(0, Math.floor(wanted)));
  }
  terrain.sea = sum(official.lines) - sum(LAND.map((type) => terrain[type]));
  // `large56` without gold and desert needs one more sea tile than all boxes hold: a desert stays.
  const short = terrain.sea - SEA_STOCK.all;
  if (short > 0 && switchedOff(config, 'desert')) {
    terrain.desert += short;
    terrain.sea -= short;
  }
  return terrain;
}

/** null if the changes change nothing or cannot be built with the boxes in play. */
function changedPreset(official: Preset, config: GameConfig): Preset | null {
  const terrain = wantedTerrain(config);
  if (LAND.every((type) => terrain[type] === official.terrain[type])) return null;
  const { min, max } = seaRange(config);
  if (terrain.sea < min || terrain.sea > max) return null;

  const boxes = boxesInPlay(config.players, config.seafarers);
  const stock = { ...official.numbers };
  for (const v of NUMBERS) stock[v] = sum(boxes.map((box) => BOXES[box].numbers[v]));
  // The terrain limits never allow more producing tiles than there are tokens.
  const producing = sum(official.lines) - terrain.sea - terrain.desert;
  return { ...official, terrain, numbers: deriveNumbers(official.numbers, producing, stock) };
}

export function resolvePreset(config: GameConfig): { preset: Preset; shape: Shape } {
  const { id, shape } = presetFor(config);
  const official = PRESETS[id];
  // Changes that cannot be built are dropped, the switches stay.
  const changed = changedPreset(official, config) ?? changedPreset(official, { ...config, terrainOverride: null });
  return { preset: changed ?? official, shape };
}

export function islandRange(config: GameConfig): IslandRange | null {
  const { id, shape } = presetFor(config);
  if (shape === 'mainland') return MAINLAND_ISLANDS;
  if (shape === 'islands') return ISLES_ISLANDS[id] ?? null;
  return null;
}

export function terrainLimits(config: GameConfig): Record<LandTerrain, number> {
  const boxes = boxesInPlay(config.players, config.seafarers);
  const limits = { wood: 0, wool: 0, grain: 0, brick: 0, ore: 0, gold: 0, desert: 0 };
  for (const type of LAND) limits[type] = sum(boxes.map((box) => BOXES[box].terrain[type]));
  return limits;
}

/** Plain sea tiles of the two boxes of a 3–4 player game, and of all four. */
const SEA_STOCK = { small: BOXES.base.terrain.sea + BOXES.sea.terrain.sea, all: sum(Object.values(BOXES).map((b) => b.terrain.sea)) };

export function seaRange(config: GameConfig): { min: number; max: number } {
  const preset = PRESETS[presetFor(config).id];
  const cells = sum(preset.lines);
  // The random map for 4, and `main34` without gold and desert, need more sea than their two boxes
  // hold; the rest comes from the extensions.
  const { sea, gold, desert } = preset.terrain;
  const max = config.players >= 5 ? SEA_STOCK.all : Math.max(SEA_STOCK.small, sea + (config.seafarers ? gold + desert : 0));
  return { min: Math.ceil(cells * 0.2), max };
}
