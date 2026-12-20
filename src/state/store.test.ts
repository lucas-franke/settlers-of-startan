import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_CONFIG, islandRange, presetFor } from '../engine';
import type { GameConfig } from '../engine';
import { fakeBoard } from './fakeEngine';
import { SETTINGS_DELAY, STORAGE_KEY, useAppStore } from './store';

vi.mock('../engine', async (original) => ({ ...(await original<object>()), ...(await import('./fakeEngine')).fakeEngine }));

const state = () => useAppStore.getState();
const settle = () => vi.advanceTimersByTime(SETTINGS_DELAY);

beforeEach(() => {
  vi.useFakeTimers();
  useAppStore.setState(useAppStore.getInitialState(), true);
  localStorage.clear();
});
afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('settings', () => {
  it('stay valid for every combination of players, Seafarers, map kind and large', () => {
    for (const players of [3, 4, 5, 6] as const)
      for (const seafarers of [true, false])
        for (const mapKind of ['mainland', 'islands', 'random'] as const)
          for (const large of [true, false]) {
            state().setConfig({ players, seafarers, mapKind, large });
            settle();
            const { config, board } = state();
            expect(config.large).toBe(large && seafarers && players >= 5 && mapKind !== 'random');
            const range = islandRange(config);
            if (range) {
              expect(config.islands).toBeGreaterThanOrEqual(range.min);
              expect(config.islands).toBeLessThanOrEqual(range.max);
            }
            expect(board.presetId).toBe(presetFor(config).id);
          }
  });

  it('take the default island count when the map kind changes', () => {
    state().setConfig({ islands: 2 });
    state().setConfig({ mapKind: 'islands' });
    expect(state().config.islands).toBe(5);
    state().setConfig({ players: 4, mapKind: 'mainland' });
    expect(state().config.islands).toBe(4);
  });

  it('forget changed tile counts when the preset changes', () => {
    state().setConfig({ terrainOverride: { wood: 6 } });
    expect(state().config.terrainOverride?.wood).toBe(6);
    state().setConfig({ players: 4 });
    expect(state().config.terrainOverride).toBeNull();
  });

  it('collect rapid changes into one new map', () => {
    const before = state().mapId;
    state().setConfig({ islands: 5 });
    vi.advanceTimersByTime(SETTINGS_DELAY - 1);
    state().setConfig({ islands: 6 });
    expect(state().mapId).toBe(before);
    settle();
    expect(state().mapId).toBe(before + 1);
    expect(state().history).toHaveLength(1);
    expect(state().history[0]!.config.islands).toBe(4);
  });
});

describe('history', () => {
  it('restores a map with the settings it was made with', () => {
    const first = state().board;
    state().setConfig({ players: 3 });
    settle();
    state().previousMap();
    expect(state().board).toBe(first);
    expect(state().config).toEqual(DEFAULT_CONFIG);
    expect(state().history).toHaveLength(0);
  });

  it('goes back past a change that was still waiting', () => {
    const first = state().board;
    state().setRule('spreadReds', false);
    state().previousMap();
    settle();
    expect(state().board).toBe(first);
    expect(state().config.rules.spreadReds).toBe(true);
  });

  it('keeps 20 maps', () => {
    for (let i = 0; i < 25; i++) state().newMap();
    expect(state().history).toHaveLength(20);
  });
});

describe('swap', () => {
  it('selects, cancels, swaps and can be undone', () => {
    const before = state().board;
    const a = before.terrain.indexOf('wood');
    const b = before.terrain.indexOf('ore');
    state().toggleSwap();
    state().pickForSwap(a);
    expect(state().swap.first).toBe(a);
    state().pickForSwap(a);
    expect(state().swap.first).toBeNull();
    state().pickForSwap(before.terrain.indexOf('sea'));
    expect(state().swap.first).toBeNull();
    const mapId = state().mapId;
    state().pickForSwap(a);
    state().pickForSwap(b);
    expect(state().board.terrain[a]).toBe('ore');
    expect(state().board.terrain[b]).toBe('wood');
    expect(state().mapId).toBe(mapId);
    state().previousMap();
    expect(state().board).toBe(before);
  });
});

describe('shared board', () => {
  it('sets the settings to match and keeps the house rules', () => {
    state().setRule('spreadReds', false);
    const config: GameConfig = { ...DEFAULT_CONFIG, players: 3, mapKind: 'islands' };
    const board = fakeBoard(config, 1);
    state().openSharedBoard(board);
    settle();
    expect(state().board).toBe(board);
    expect(state().config).toMatchObject({ players: 3, seafarers: true, mapKind: 'islands', large: false });
    expect(state().config.rules.spreadReds).toBe(false);
    // The fake lays all sea at the end, so the land is one island: the range starts at 2.
    expect(state().config.islands).toBe(2);
  });

  it('is not measured against the house rules until the family changes it', async () => {
    const board = fakeBoard({ ...DEFAULT_CONFIG, players: 3, mapKind: 'islands' }, 1);
    state().openSharedBoard(board);
    expect(state().shared).toBe(true);
    await useAppStore.persist.rehydrate();
    expect(state()).toMatchObject({ shared: true, board });
    state().newNumbers();
    expect(state().shared).toBe(false);
    state().previousMap();
    expect(state()).toMatchObject({ shared: true, board });
  });
});

describe('stored data', () => {
  const load = async (saved: string) => {
    localStorage.setItem(STORAGE_KEY, saved);
    await useAppStore.persist.rehydrate();
  };

  it('comes back after a reload', async () => {
    const config: GameConfig = { ...DEFAULT_CONFIG, players: 3 };
    const board = fakeBoard(config, 1);
    await load(JSON.stringify({ state: { config, lang: 'en', turns: 3, board: JSON.stringify(board) }, version: 0 }));
    expect(state()).toMatchObject({ config, lang: 'en', turns: 3, board });
  });

  it.each([
    'not json',
    '{"state":null,"version":0}',
    '{"state":{"config":{"players":9},"lang":"xx","turns":7,"board":5},"version":0}',
    JSON.stringify({ state: { config: { ...DEFAULT_CONFIG, rules: { desert: 'moon' } } }, version: 0 }),
  ])('falls back to defaults when damaged: %s', async (saved) => {
    await load(saved);
    expect(state().config).toEqual(DEFAULT_CONFIG);
    expect(state().board.presetId).toBe('main56');
  });

  it('makes a new map when the stored one does not fit', async () => {
    const config: GameConfig = { ...DEFAULT_CONFIG, players: 3 };
    await load(JSON.stringify({ state: { config, board: 'damaged' }, version: 0 }));
    expect(state().board.presetId).toBe('main34');
  });

  it('keeps settings stored before the gold and desert switches', async () => {
    const { withGold: _gold, withDesert: _desert, ...old } = { ...DEFAULT_CONFIG, players: 3 as const };
    await load(JSON.stringify({ state: { config: old, board: 'damaged' }, version: 0 }));
    expect(state().config).toEqual({ ...DEFAULT_CONFIG, players: 3 });
  });

  it('loads what an older version stored: its settings without the harbour mode, and a new map', async () => {
    const old = { ...DEFAULT_CONFIG, players: 4, mapKind: 'islands', harbourMode: 'shuffled' };
    const board = fakeBoard({ ...DEFAULT_CONFIG, players: 4, mapKind: 'islands' }, 1);
    await load(JSON.stringify({ state: { config: old, board: JSON.stringify({ ...board, presetId: 'new34' }) }, version: 0 }));
    expect(state().config).toEqual({ ...DEFAULT_CONFIG, players: 4, mapKind: 'islands' });
    expect(state().board.presetId).toBe('isles4');
  });
});

describe('shared board settings', () => {
  it.each([
    [{ players: 3, mapKind: 'islands' }],
    [{ players: 6, mapKind: 'islands' }],
    [{ players: 5, mapKind: 'random' }],
    [{ players: 6, mapKind: 'mainland', large: true }],
    [{ players: 6, seafarers: false }],
  ] as const)('matches %o', (patch) => {
    const config: GameConfig = { ...DEFAULT_CONFIG, ...patch };
    state().openSharedBoard(fakeBoard(config, 1));
    const { players, seafarers, large } = state().config;
    // Maps for 5–6 that serve both counts keep the family's own; here the default 5.
    const shared = !config.seafarers || config.large;
    expect([players, seafarers, large]).toEqual([shared ? 5 : config.players, config.seafarers, config.large]);
  });
});
