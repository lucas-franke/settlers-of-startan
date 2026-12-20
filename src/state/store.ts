import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  DEFAULT_CONFIG, DEFAULT_RULES, decodeBoard, encodeBoard, evaluateBoard, generateBoard,
  presetFor, rerollHarbours, rerollNumbers, swapTiles,
} from '../engine';
import type { Board, GameConfig, GenerateResult, Rules, Violation } from '../engine';
import { detectLang } from '../i18n';
import { configForBoard, normalizeConfig, readConfig } from './config';

export interface AppState {
  config: GameConfig;
  board: Board;
  violations: Violation[];
  history: { board: Board; config: GameConfig; shared?: boolean }[];
  mapId: number;
  swap: { active: boolean; first: number | null };
  lang: 'de' | 'en';
  /** Quarter turns of the board away from the way the rulebook shows it. */
  turns: 0 | 1 | 2 | 3;
  /** House rule with Seafarers: also use the base game's sea tiles with a printed harbour. */
  harbourTiles: boolean;
  setHarbourTiles(on: boolean): void;
  setConfig(patch: Partial<GameConfig>): void;
  setRule<K extends keyof Rules>(key: K, value: Rules[K]): void;
  resetRules(): void;
  newMap(): void;
  newNumbers(): void;
  newHarbours(): void;
  previousMap(): void;
  toggleSwap(): void;
  pickForSwap(cell: number): void;
  openSharedBoard(board: Board): void;
  setLang(lang: 'de' | 'en'): void;
  turnBoard(): void;
}

interface StoreState extends AppState {
  /** Settings the current board was made with; differs from `config` while a new map is pending. */
  boardConfig: GameConfig;
  /**
   * The board came from a share link and is unchanged. Links do not carry house rules, so it is not
   * measured against this device's: warnings and their fixes would only throw away the map that was sent.
   */
  shared: boolean;
}

export const STORAGE_KEY = 'startan';
export const SETTINGS_DELAY = 150;
const HISTORY_LENGTH = 20;

const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!;

let pending: ReturnType<typeof setTimeout> | undefined;
function cancelPending() {
  clearTimeout(pending);
  pending = undefined;
}

/** A new board takes the place of the current one, which moves to the history. */
function replaced(state: StoreState, { board, violations }: GenerateResult, config: GameConfig): Partial<StoreState> {
  return {
    board,
    violations,
    config,
    boardConfig: config,
    history: [...state.history, { board: state.board, config: state.boardConfig, shared: state.shared }].slice(-HISTORY_LENGTH),
    swap: { active: state.swap.active, first: null },
    shared: false,
  };
}

/** Lays what was saved over the defaults; anything that does not fit is left out. */
function restore(saved: unknown, current: StoreState): StoreState {
  if (typeof saved !== 'object' || saved === null) return current;
  const data = saved as Record<string, unknown>;
  const lang = data.lang === 'de' || data.lang === 'en' ? data.lang : current.lang;
  const turns = data.turns === 0 || data.turns === 1 || data.turns === 2 || data.turns === 3 ? data.turns : current.turns;
  const harbourTiles = typeof data.harbourTiles === 'boolean' ? data.harbourTiles : current.harbourTiles;
  const config = readConfig(data.config);
  if (!config) return { ...current, lang, turns, harbourTiles };

  const board = typeof data.board === 'string' ? decodeBoard(data.board) : null;
  const expected = presetFor(config);
  const fits = board !== null && board.presetId === expected.id && board.shape === expected.shape;
  const shared = fits && data.shared === true;
  const result = fits
    ? { board, violations: shared ? [] : evaluateBoard(board, config) }
    : generateBoard(config, randomSeed());
  return { ...current, ...result, lang, turns, harbourTiles, config, boardConfig: config, shared };
}

export const useAppStore = create<StoreState>()(
  persist(
    (set, get) => {
      /** Puts a new map in place, which the board lays anew. */
      const show = (result: GenerateResult, config: GameConfig) =>
        set((state) => ({ ...replaced(state, result, config), mapId: state.mapId + 1 }));
      const generate = () => {
        cancelPending();
        const { config } = get();
        show(generateBoard(config, randomSeed()), config);
      };
      /** Makes a waiting map first, so that an action applies to what the settings say. */
      const flush = () => {
        if (pending !== undefined) generate();
      };
      const change = (config: GameConfig) => {
        if (JSON.stringify(config) === JSON.stringify(get().config)) return;
        set({ config });
        cancelPending();
        pending = setTimeout(generate, SETTINGS_DELAY);
      };
      const reroll = (roll: typeof rerollNumbers) => {
        flush();
        const { board, config } = get();
        show(roll(board, config, randomSeed()), config);
      };

      return {
        config: DEFAULT_CONFIG,
        boardConfig: DEFAULT_CONFIG,
        shared: false,
        ...generateBoard(DEFAULT_CONFIG, randomSeed()),
        history: [],
        mapId: 0,
        swap: { active: false, first: null },
        lang: detectLang(),
        turns: 0,
        harbourTiles: true,
        setHarbourTiles: (harbourTiles) => set({ harbourTiles }),

        setConfig: (patch) => change(normalizeConfig({ ...get().config, ...patch }, get().config)),
        setRule: (key, value) => change({ ...get().config, rules: { ...get().config.rules, [key]: value } }),
        resetRules: () => change({ ...get().config, rules: DEFAULT_RULES }),
        newMap: generate,
        newNumbers: () => reroll(rerollNumbers),
        newHarbours: () => reroll(rerollHarbours),
        previousMap: () => {
          flush();
          const last = get().history.at(-1);
          if (!last) return;
          set((state) => ({
            board: last.board,
            config: last.config,
            boardConfig: last.config,
            violations: last.shared ? [] : evaluateBoard(last.board, last.config),
            shared: last.shared ?? false,
            history: state.history.slice(0, -1),
            swap: { active: state.swap.active, first: null },
            mapId: state.mapId + 1,
          }));
        },
        toggleSwap: () => set((state) => ({ swap: { active: !state.swap.active, first: null } })),
        pickForSwap: (cell) => {
          flush();
          const { swap, board, config } = get();
          if (!swap.active || !board.terrain[cell] || board.terrain[cell] === 'sea') return;
          if (swap.first === null) return set({ swap: { active: true, first: cell } });
          if (swap.first === cell) return set({ swap: { active: true, first: null } });
          const next = swapTiles(board, swap.first, cell);
          set((state) => replaced(state, { board: next, violations: evaluateBoard(next, config) }, config));
        },
        openSharedBoard: (board) => {
          cancelPending();
          const config = configForBoard(board, get().config);
          set((state) => ({ ...replaced(state, { board, violations: [] }, config), mapId: state.mapId + 1, shared: true }));
        },
        setLang: (lang) => set({ lang }),
        turnBoard: () => set(({ turns }) => ({ turns: ((turns + 1) % 4) as AppState['turns'] })),
      };
    },
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ config, lang, turns, harbourTiles, board, shared }) => ({ config, lang, turns, harbourTiles, board: encodeBoard(board), shared }),
      merge: restore,
    },
  ),
);
