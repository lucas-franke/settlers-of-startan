import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { Segmented } from './Segmented';

function Harness() {
  const [value, setValue] = useState(3);
  return <Segmented label="Personen" value={value} options={[3, 4, 5].map((n) => ({ value: n, label: n }))} onChange={setValue} />;
}

it('is a radio group that moves with the arrow keys', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  expect(screen.getByRole('radiogroup', { name: 'Personen' })).toBeTruthy();
  const radio = (name: string) => screen.getByRole('radio', { name });

  await user.tab();
  expect(document.activeElement).toBe(radio('3'));
  await user.keyboard('{ArrowRight>}');
  await user.keyboard('{/ArrowRight}');
  expect(document.activeElement).toBe(radio('4'));
  expect(radio('4').getAttribute('aria-checked')).toBe('true');
  await user.keyboard('{ArrowLeft>}');
  await user.keyboard('{/ArrowLeft}');
  expect(radio('3').getAttribute('aria-checked')).toBe('true');
});
