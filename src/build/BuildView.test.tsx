import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BoardViewProps } from '../board/BoardView';
import { NUMBERS, PRESETS, TERRAINS, getTopology, type Board, type NumberToken, type PresetId } from '../engine';
import { harbourTypes } from '../engine/data';
import { LangContext } from '../i18n';
import { useAppStore } from '../state/store';
import { BuildView } from './BuildView';

// The drawing has its own tests; here only the props matter.
vi.mock('../board/BoardView', () => ({
  BoardView: ({ onCellClick, dimmed }: BoardViewProps) => (
    <div>
      {onCellClick && <button onClick={() => onCellClick(0)}>cell 0</button>}
      {dimmed?.map((cell) => <span key={cell} data-dim={cell} />)}
    </div>
  ),
}));

/** A board with exactly the preset's pieces; where they lie does not matter here. */
function boardFor(id: PresetId): Board {
  const preset = PRESETS[id];
  const terrain = TERRAINS.flatMap((kind) => Array<typeof kind>(preset.terrain[kind]).fill(kind));
  const tokens: NumberToken[] = NUMBERS.flatMap((n) => Array<NumberToken>(preset.numbers[n]).fill(n));
  const numbers = terrain.map((kind) => (kind === 'sea' || kind === 'desert' ? null : tokens.shift()!));
  const harbours = harbourTypes(preset).map((type, cell) => ({ type, cell, dir: 0 as const }));
  const shape = id.startsWith('base') ? 'none' : id.startsWith('isles') ? 'islands' : id.startsWith('new') ? 'random' : 'mainland';
  return { presetId: id, shape, terrain, numbers, harbours };
}

function Harness({ board }: { board: Board }) {
  const [open, setOpen] = useState(false);
  return (
    <LangContext value="en">
      <button onClick={() => setOpen(true)}>open</button>
      {open && <BuildView board={board} onClose={() => setOpen(false)} />}
    </LangContext>
  );
}

async function open(board: Board) {
  const user = userEvent.setup();
  const view = render(<Harness board={board} />);
  await user.click(screen.getByRole('button', { name: 'open' }));
  return { user, ...view };
}

const step = (name: string) => within(screen.getByRole('navigation')).getByRole('button', { name });
const counts = () => screen.getAllByTestId('count').map((el) => Number(el.textContent));
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const nextTick = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));
const wood = () => screen.getByRole<HTMLInputElement>('checkbox', { name: /Wood/ });

beforeEach(() => localStorage.clear());

it.each(Object.keys(PRESETS) as PresetId[])('%s: the counts add up to the board', async (id) => {
  const board = boardFor(id);
  const { user } = await open(board);
  const totals = {
    Tiles: board.terrain.length,
    Numbers: board.numbers.filter(Boolean).length,
    Harbours: board.harbours.length,
  };
  for (const [name, total] of Object.entries(totals)) {
    await user.click(step(name));
    expect(sum(counts())).toBe(total);
    expect(screen.getByTestId('total').textContent).toBe(String(total));
  }
});

it('names the extension tokens for 5–6 players without Seafarers', async () => {
  const { user } = await open(boardFor('base56'));
  await user.click(step('Numbers'));
  expect(screen.queryByText(/extension’s 28 number tokens/)).not.toBeNull();
});

it.each(['base34', 'base56'] as const)('%s: the harbours are sea tiles to lay into the ring', async (id) => {
  const { user } = await open(boardFor(id));
  await user.click(step('Harbours'));
  expect(screen.queryByText(/printed on sea tiles/)).not.toBeNull();
  expect(screen.queryAllByRole('checkbox').length).toBeGreaterThan(0);
});

it.each([
  ['isles3', 8, 0],
  ['isles4', 10, 2],
  ['main56', 12, 4],
  ['large56', 14, 6],
] as const)('%s: ticks off the frame pieces in laying order', async (id, pieces, xPieces) => {
  await open(boardFor(id));
  const names = screen.getAllByRole('checkbox').map((box) => box.closest('label')!.textContent!);
  const frame = names.filter((name) => /^[A-H]–[A-H]$| X/.test(name));
  expect(frame).toHaveLength(pieces);
  expect(frame[0]).toBe('E–F');
  expect(frame.at(-1)).toBe('D–E');
  expect(frame.filter((name) => name.includes(' X'))).toHaveLength(xPieces);
});

it('lists one line of the board and moves to the next', async () => {
  const { user } = await open(boardFor('main56'));
  await user.click(step('Tiles'));
  await user.click(screen.getByRole('button', { name: 'cell 0' }));
  // Seafarers maps lie in rows, as in the book.
  expect(screen.queryByText('Row 1 of 7')).not.toBeNull();
  const { cells } = getTopology('main56');
  const lit = () => {
    const dimmed = new Set([...document.querySelectorAll('[data-dim]')].map((el) => Number(el.getAttribute('data-dim'))));
    return cells.flatMap((_, i) => (dimmed.has(i) ? [] : [i]));
  };
  expect(lit()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  await user.click(screen.getByRole('button', { name: 'Next row' }));
  expect(lit()).toEqual(cells.flatMap((c, i) => (c.line === 1 ? [i] : [])));
  await user.click(step('Frame'));
  expect(document.querySelector('[data-dim]')).toBeNull();
});

it('keeps ticks over closing and reopening, and resets them for another map', async () => {
  const { user, unmount } = await open(boardFor('base34'));
  await user.click(step('Tiles'));
  await user.click(wood());
  await user.click(screen.getByRole('button', { name: 'Close' }));
  await nextTick();
  await user.click(screen.getByRole('button', { name: 'open' }));
  await user.click(step('Tiles'));
  expect(wood().checked).toBe(true);
  unmount();

  const other = await open(boardFor('base56'));
  await other.user.click(step('Tiles'));
  expect(wood().checked).toBe(false);
});

describe('keyboard and screen', () => {
  const release = vi.fn(() => Promise.resolve());
  const request = vi.fn(() => Promise.resolve({ release }));
  beforeEach(() => Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } }));
  afterEach(() => Reflect.deleteProperty(navigator, 'wakeLock'));

  it('steps, ticks, closes and returns the focus', async () => {
    const { user } = await open(boardFor('base34'));
    const current = () => screen.getByRole('navigation').querySelector('[aria-current]')!.textContent;
    await user.keyboard('{ArrowLeft}');
    expect(current()).toBe('Frame');
    await user.keyboard('{ArrowRight}');
    expect(current()).toBe('Tiles');
    wood().focus();
    await user.keyboard(' ');
    expect(wood().checked).toBe(true);
    expect(request).toHaveBeenCalledWith('screen');
    await user.keyboard('{Escape}');
    await nextTick();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'open' }));
    expect(release).toHaveBeenCalled();
  });
});

describe('orientation', () => {
  afterEach(() => useAppStore.setState({ turns: 0 }));

  it.each([
    ['main56', 0, 'Hexes per row'],
    ['main56', 1, 'Hexes per column'],
    ['base56', 0, 'Hexes per column'],
    ['base56', 1, 'Hexes per row'],
  ] as const)('%s turned %s: %s', (id, turns, heading) => {
    useAppStore.setState({ turns });
    render(<LangContext value="en"><BuildView board={boardFor(id)} onClose={() => {}} /></LangContext>);
    expect(screen.getByRole('heading', { name: heading })).toBeTruthy();
  });
});
