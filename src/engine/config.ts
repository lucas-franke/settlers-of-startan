import { BOXES, ISLES_ISLANDS, MAINLAND_ISLANDS, NUMBERS, PRESETS, TERRAINS, boxesInPlay, presetFor } from './data';
import type { IslandRange } from './data';
import type { GameConfig, NumberCounts, Preset, Shape, Terrain } from './types';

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

/** null if the override changes nothing or cannot be built with the boxes in play. */
function withOverride(official: Preset, config: GameConfig): Preset | null {
  const limits = terrainLimits(config);
  const terrain = { ...official.terrain };
  for (const type of LAND) {
    const wanted = config.terrainOverride?.[type];
    if (wanted !== undefined) terrain[type] = Math.min(limits[type], Math.max(0, Math.floor(wanted)));
  }
  if (LAND.every((type) => terrain[type] === official.terrain[type])) return null;
  const cells = sum(official.lines);
  terrain.sea = cells - sum(LAND.map((type) => terrain[type]));
  const { min, max } = seaRange(config);
  if (terrain.sea < min || terrain.sea > max) return null;

  const boxes = boxesInPlay(config.players, config.seafarers);
  const stock = { ...official.numbers };
  for (const v of NUMBERS) stock[v] = sum(boxes.map((box) => BOXES[box].numbers[v]));
  // The terrain limits never allow more producing tiles than there are tokens.
  const producing = cells - terrain.sea - terrain.desert;
  return { ...official, terrain, numbers: deriveNumbers(official.numbers, producing, stock) };
}

export function resolvePreset(config: GameConfig): { preset: Preset; shape: Shape } {
  const { id, shape } = presetFor(config);
  const official = PRESETS[id];
  const changed = config.seafarers && config.terrainOverride ? withOverride(official, config) : null;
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
  // The random map for 4 needs more sea than its two boxes hold; the rest comes from the extensions.
  const max = config.players >= 5 ? SEA_STOCK.all : Math.max(SEA_STOCK.small, preset.terrain.sea);
  return { min: Math.ceil(cells * 0.2), max };
}
