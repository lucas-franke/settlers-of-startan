import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LangContext } from '../i18n';
import { SETTINGS_DELAY, useAppStore } from '../state/store';
import { Tray } from './Tray';

vi.mock('../engine', async (original) => ({
  ...(await original<object>()),
  ...(await import('../state/fakeEngine')).fakeEngine,
}));

const wait = () => act(() => new Promise<void>((done) => setTimeout(done, SETTINGS_DELAY + 20)));

beforeEach(() => {
  useAppStore.setState(useAppStore.getInitialState(), true);
  localStorage.clear();
});
afterEach(wait);

const open = () => {
  const user = userEvent.setup();
  render(
    <LangContext value="en">
      <Tray />
    </LangContext>,
  );
  return user;
};
// Only click a section that is closed.
const expand = async (user: ReturnType<typeof open>, name: string) => {
  const trigger = screen.getByRole('button', { name });
  if (trigger.getAttribute('aria-expanded') === 'false') await user.click(trigger);
};

it('hides what does not apply', async () => {
  const user = open();
  await expand(user, 'House rules');
  expect(screen.queryByRole('switch', { name: 'Large map' })).toBeTruthy();
  expect(screen.queryByRole('radiogroup', { name: 'Desert' })).toBeNull();
  expect(screen.queryByRole('switch', { name: 'Gold only on small islands' })).toBeTruthy();

  await user.click(screen.getByRole('radio', { name: /Completely random/ }));
  expect(screen.queryByRole('switch', { name: 'Large map' })).toBeNull();
  expect(screen.queryByRole('switch', { name: 'Gold only on small islands' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Islands: more' })).toBeNull();

  await user.click(screen.getByRole('switch', { name: 'Seafarers' }));
  expect(screen.queryByRole('radiogroup', { name: 'Kind of map' })).toBeNull();
  expect(screen.queryByRole('radiogroup', { name: 'Desert' })).toBeTruthy();
  expect(screen.queryByRole('switch', { name: 'Space between harbours' })).toBeNull();
  expect(screen.queryByRole('switch', { name: '2:1 harbour not at its own resource' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'New harbours only' })).toBeTruthy();
});

it('offers to reset the house rules only when one was changed', async () => {
  const user = open();
  await expand(user, 'House rules');
  expect(screen.queryByRole('button', { name: 'Reset house rules' })).toBeNull();
  await user.click(screen.getByRole('switch', { name: 'Red numbers never side by side' }));
  await user.click(screen.getByRole('button', { name: 'Reset house rules' }));
  expect(useAppStore.getState().config.rules.noAdjacentReds).toBe(true);
});

it('makes a new map when the number of players changes', async () => {
  const user = open();
  await user.click(within(screen.getByRole('radiogroup', { name: 'Players' })).getByRole('radio', { name: '3' }));
  await wait();
  expect(useAppStore.getState().board.presetId).toBe('main34');
});

it('updates the sea when a terrain count changes', async () => {
  const user = open();
  await expand(user, 'Tiles');
  const sea = () => Number(screen.getByTestId('sea-count').textContent);
  const before = sea();
  await user.click(screen.getByRole('button', { name: 'Desert: more' }));
  expect(sea()).toBe(before - 1);
  await user.click(screen.getByRole('button', { name: 'Back to official counts' }));
  expect(sea()).toBe(before);
});

it('names a broken rule and turns it off', async () => {
  useAppStore.setState({ violations: [{ rule: 'spreadReds', cells: [] }] });
  const user = open();
  expect(screen.getByText('This map breaks a rule:')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: 'Turn rule off: Spread 6 and 8 across resources' }));
  expect(useAppStore.getState().config.rules.spreadReds).toBe(false);
});
