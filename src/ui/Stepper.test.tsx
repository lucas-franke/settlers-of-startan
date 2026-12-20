import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { Stepper } from './Stepper';

function Harness() {
  const [value, setValue] = useState(3);
  return <Stepper label="Inseln" value={value} min={2} max={4} onChange={setValue} />;
}

it('works by keyboard and keeps the focus when a button vanishes at its limit', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const minus = screen.getByRole('button', { name: 'Inseln: weniger' });
  const plus = screen.getByRole('button', { name: 'Inseln: mehr' });
  const value = screen.getByRole('status');

  await user.tab();
  expect(document.activeElement).toBe(minus);
  await user.tab();
  await user.keyboard('{Enter}');
  expect(value.textContent).toBe('4');
  expect(plus.className).toContain('invisible');
  expect(document.activeElement).toBe(minus);

  await user.keyboard(' ');
  await user.keyboard('{ArrowDown}');
  expect(value.textContent).toBe('2');
  expect(minus.className).toContain('invisible');
  expect(document.activeElement).toBe(plus);

  await user.keyboard('{ArrowDown}');
  expect(value.textContent).toBe('2');
  await user.keyboard('{ArrowUp}');
  expect(value.textContent).toBe('3');
});
