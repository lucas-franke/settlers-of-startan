import { render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { PRESETS, generateBoard, DEFAULT_CONFIG, type GameConfig } from '../engine';
import { LangContext } from '../i18n';
import { useAppStore } from '../state/store';
import { PieceSummary } from './PieceSummary';

beforeEach(() => useAppStore.setState(useAppStore.getInitialState(), true));

function show(config: Partial<GameConfig>) {
  const { board } = generateBoard({ ...DEFAULT_CONFIG, ...config }, 1);
  useAppStore.setState({ board });
  render(
    <LangContext value="en">
      <PieceSummary />
    </LangContext>,
  );
  return board;
}
const row = (name: string) => screen.getByText(name).closest('li')!.textContent;
const totals = () => screen.getAllByTestId('need-total').map((el) => Number(el.textContent));

it('adds up to the board and names the frame pieces', () => {
  const board = show({ players: 6, seafarers: true, mapKind: 'mainland', large: false });
  expect(totals()).toEqual([PRESETS[board.presetId].lines.reduce((a, b) => a + b), board.numbers.filter(Boolean).length, board.harbours.length]);
  expect(row('Edge pieces')).toBe('Edge pieces8×');
  expect(row('Long X piece')).toBe('Long X piece4×');
});

it('counts the sea tiles of the ring without Seafarers', () => {
  show({ players: 4, seafarers: false });
  expect(row('Sea tile with harbour')).toBe('Sea tile with harbour9×');
  expect(row('Sea tile without harbour')).toBe('Sea tile without harbour9×');
});

it('names a box that is only needed for a few sea tiles', () => {
  useAppStore.setState({ harbourTiles: false });
  show({ players: 4, seafarers: true, mapKind: 'random' });
  expect(screen.getByText(/× of them from/)).toBeTruthy();
});

it('splits the harbours into sea tiles and loose pieces, with the same totals', () => {
  const board = show({ players: 6, seafarers: true, mapKind: 'islands' });
  expect(screen.getByText('As sea tiles with a harbour (dashed on the map)')).toBeTruthy();
  expect(totals()[0]).toBe(board.terrain.length);
  expect(totals()[2]).toBe(board.harbours.length);
});
