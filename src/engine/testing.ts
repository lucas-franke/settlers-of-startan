// Shared by the engine tests.
import { DEFAULT_CONFIG, DEFAULT_RULES, PRESETS } from './data';
import type { GameConfig, Players, PresetId, Rules } from './types';

const make = (players: Players, seafarers: boolean, mapKind: GameConfig['mapKind'], large = false): GameConfig =>
  ({ ...DEFAULT_CONFIG, players, seafarers, mapKind, large });

/** A game setup that uses each preset. */
export const CONFIG_FOR: Record<PresetId, GameConfig> = {
  base34: make(4, false, 'mainland'),
  base56: make(5, false, 'mainland'),
  main34: make(4, true, 'mainland'),
  main56: make(5, true, 'mainland'),
  large56: make(5, true, 'mainland', true),
  isles3: make(3, true, 'islands'),
  isles4: make(4, true, 'islands'),
  isles5: { ...make(5, true, 'islands'), islands: 5 },
  isles6: { ...make(6, true, 'islands'), islands: 6 },
  new3: make(3, true, 'random'),
  new4: make(4, true, 'random'),
  new5: make(5, true, 'random'),
  new6: make(6, true, 'random'),
};

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

export const STRICTEST: Rules = {
  ...DEFAULT_RULES, maxIntersectionPips: 10, balanceResources: 'strict', noDuplicateNumberPerResource: true,
};
