import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HARBOUR_TYPES, NUMBERS, PRESETS, TERRAINS, getTopology } from '../engine';
import type { Board, Direction, PresetId } from '../engine';
import { BoardView } from './BoardView';

/** Counts are right, placement is arbitrary. */
function sample(presetId: PresetId): Board {
  const preset = PRESETS[presetId];
  const terrain = TERRAINS.flatMap((kind) => Array(preset.terrain[kind]).fill(kind)) as Board['terrain'];
  const tokens = NUMBERS.flatMap((n) => Array(preset.numbers[n]).fill(n)) as (typeof NUMBERS)[number][];
  const numbers = terrain.map((kind) => (kind === 'sea' || kind === 'desert' ? null : (tokens.shift() ?? null)));
  const topology = getTopology(presetId);
  const coast = terrain.flatMap((kind, cell) => {
    const dir = topology.neighbours[cell].findIndex((next) => next < 0 || terrain[next] === 'sea');
    return kind === 'sea' || dir < 0 ? [] : [{ cell, dir: dir as Direction }];
  });
  const harbours = coast.slice(0, preset.harbours).map((spot, i) => ({ ...spot, type: HARBOUR_TYPES[i % 6] }));
  return { presetId, shape: preset.id === 'base34' ? 'none' : 'random', terrain, numbers, harbours };
}

describe('BoardView', () => {
  it.each([0, 1, 2, 3])('draws large56 with 67 tiles, 11 harbours and upright numbers (turned %s)', (turns) => {
    const { container } = render(<BoardView board={sample('large56')} turns={turns} />);
    expect(container.querySelectorAll('[data-tile]')).toHaveLength(67);
    expect(container.querySelectorAll('[data-harbour]')).toHaveLength(11);
    for (const text of container.querySelectorAll('text')) {
      for (let node: Element | null = text; node; node = node.parentElement) {
        expect(node.getAttribute('transform') ?? '').not.toContain('rotate');
      }
    }
    expect(screen.getByRole('img').getAttribute('aria-label')).toContain('11 Häfen');
  });

  it('turns land cells into buttons that work by mouse and keyboard', async () => {
    const user = userEvent.setup();
    const onCellClick = vi.fn();
    render(<BoardView board={sample('base34')} onCellClick={onCellClick} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(19);
    expect(buttons[0].getAttribute('aria-label')).toBe('Holz, 2, Reihe 1');

    await user.click(buttons[3]);
    expect(onCellClick).toHaveBeenLastCalledWith(3);
    await user.tab();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onCellClick).toHaveBeenCalledTimes(3);
  });

  it('fades every layer but the emphasised one', () => {
    const { container } = render(<BoardView board={sample('base34')} emphasis="numbers" />);
    const opacity = (layer: string) => container.querySelector(`[data-layer="${layer}"]`)?.getAttribute('opacity');
    expect([opacity('frame'), opacity('terrain'), opacity('harbours'), opacity('numbers')]).toEqual(['0.25', '0.25', '0.25', '1']);
  });
});

describe('frame', () => {
  const letters = (node: Element) => [...node.querySelectorAll('[data-joint]')].map((joint) => joint.getAttribute('data-joint'));

  it('draws the lettered rectangle with E top left and G top right', () => {
    const { container } = render(<BoardView board={sample('new4')} />);
    expect(letters(container)).toEqual(['F|X', 'X|F', 'G|G', 'H|H', 'A|A', 'X|B', 'B|X', 'C|C', 'D|D', 'E|E']);
    const at = (letter: string) => {
      const [x, y] = container.querySelector(`[data-letter="${letter}"]`)!.getAttribute('transform')!.match(/-?[\d.]+/g)!.map(Number);
      return { x, y };
    };
    expect(at('E').x).toBeLessThan(at('G').x);
    expect(at('E').y).toBeLessThan(at('C').y);
    expect(at('A').x).toBeGreaterThan(at('C').x);
  });

  it('lays a ring of sea tiles around the base island instead', () => {
    const { container } = render(<BoardView board={sample('base34')} />);
    expect(container.querySelectorAll('[data-ring]')).toHaveLength(18);
    expect(letters(container)).toEqual([]);
  });
});
