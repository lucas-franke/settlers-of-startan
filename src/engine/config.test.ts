// @vitest-environment node
import { expect, it } from 'vitest';
import { resolvePreset, seaRange, terrainLimits } from './config';
import { NUMBERS, PRESETS } from './data';
import { generateBoard } from './generate';
import { CONFIG_FOR, PRESET_IDS } from './testing';
import type { GameConfig, Preset } from './types';

const tokens = (preset: Preset) => NUMBERS.reduce((sum, n) => sum + preset.numbers[n], 0);

it('knows the limits', () => {
  expect(terrainLimits(CONFIG_FOR.main34)).toEqual({ wood: 5, wool: 5, grain: 5, brick: 5, ore: 5, gold: 2, desert: 4 });
  expect(seaRange(CONFIG_FOR.main34)).toEqual({ min: 10, max: 22 });
  expect(seaRange(CONFIG_FOR.main56)).toEqual({ min: 12, max: 31 });
  // The random map for 4 needs more sea than its own two boxes hold.
  expect(seaRange(CONFIG_FOR.new4)).toEqual({ min: 10, max: 23 });
});

it('returns the official preset without real changes', () => {
  for (const id of PRESET_IDS) {
    const config = { ...CONFIG_FOR[id], terrainOverride: { wood: PRESETS[id].terrain.wood } };
    expect(resolvePreset(config).preset).toBe(PRESETS[id]);
  }
});

it('applies an override, lets sea fill the rest and adjusts the tokens', () => {
  const config: GameConfig = { ...CONFIG_FOR.main56, terrainOverride: { gold: 0, desert: 0, wood: 99 } };
  const { preset } = resolvePreset(config);
  // Wood is lowered to the 7 in the boxes, which is what the map already has.
  expect(preset.terrain).toMatchObject({ gold: 0, desert: 0, wood: 7, sea: 25 });
  expect(tokens(preset)).toBe(35);
  const { board } = generateBoard(config, 1);
  expect(board.terrain.filter((t) => t === 'sea')).toHaveLength(25);
  expect(board.numbers.filter((n) => n !== null)).toHaveLength(35);
});

it('ignores an override whose sea is out of range', () => {
  const tooMuchSea = { wood: 0, wool: 0, grain: 0 };
  const tooLittleSea = { wood: 5, wool: 5, grain: 5, brick: 5, ore: 5, gold: 2, desert: 4 };
  expect(resolvePreset({ ...CONFIG_FOR.main34, terrainOverride: tooMuchSea }).preset).toBe(PRESETS.main34);
  // 32 cells and 31 land tiles leave 1 sea hex, below the minimum of 7.
  expect(resolvePreset({ ...CONFIG_FOR.isles3, terrainOverride: tooLittleSea }).preset).toBe(PRESETS.isles3);
});

it('puts at most 2 gold rivers on an official map', () => {
  for (const id of PRESET_IDS) expect(PRESETS[id].terrain.gold).toBeLessThanOrEqual(2);
});

it.each(['main34', 'main56'] as const)('turns switched off gold and desert of %s into sea', (id) => {
  const config: GameConfig = { ...CONFIG_FOR[id], withGold: false, withDesert: false };
  const { preset } = resolvePreset(config);
  const { sea, gold, desert } = PRESETS[id].terrain;
  expect(preset.terrain).toMatchObject({ gold: 0, desert: 0, sea: sea + gold + desert });
  const { board } = generateBoard(config, 1);
  expect(board.terrain.filter((t) => t === 'gold' || t === 'desert')).toHaveLength(0);
  expect(board.numbers.filter((n) => n !== null)).toHaveLength(tokens(preset));
});

it('keeps one desert on the large map, for which the boxes lack a sea tile', () => {
  const config: GameConfig = { ...CONFIG_FOR.large56, withGold: false, withDesert: false };
  expect(resolvePreset(config).preset.terrain).toMatchObject({ gold: 0, desert: 1, sea: 31 });
});

it('has no switches without Seafarers', () => {
  const config: GameConfig = { ...CONFIG_FOR.base34, withGold: false, withDesert: false };
  expect(resolvePreset(config).preset).toBe(PRESETS.base34);
});

it('has tokens for the fullest map', () => {
  for (const id of ['main34', 'main56'] as const) {
    const config = { ...CONFIG_FOR[id], terrainOverride: { ...terrainLimits(CONFIG_FOR[id]), desert: 0 } };
    const { preset } = resolvePreset(config);
    expect(preset).not.toBe(PRESETS[id]);
    expect(tokens(preset)).toBe(preset.lines.reduce((a, b) => a + b, 0) - preset.terrain.sea);
  }
});
