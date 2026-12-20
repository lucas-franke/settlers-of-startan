import { describe, expect, it } from 'vitest';
import { getTopology } from '../engine';
import { bookTurn, boundingBox, cellCentre, toPixel, type Point, type Turn } from './geometry';

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
/** Sign tells the turning direction of three points; a mirror image flips it. */
const turn = (a: Point, b: Point, c: Point) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));

describe('geometry', () => {
  it.each<Turn>([0, 1, 2, 3])('puts adjacent cells √3·R apart (turn %s)', (quarter) => {
    const topology = getTopology('large56');
    topology.neighbours.forEach((row, cell) => {
      for (const next of row) {
        if (next < 0) continue;
        const a = cellCentre(topology.cells[cell], 10, quarter);
        const b = cellCentre(topology.cells[next], 10, quarter);
        expect(distance(a, b)).toBeCloseTo(Math.sqrt(3) * 10, 9);
      }
    });
  });

  it.each<Turn>([1, 2, 3])('turns without mirroring (turn %s)', (quarter) => {
    const corners: [number, number][] = [[0, 0], [4, 0], [1, 3]];
    const [a, b, c] = corners.map(([u, v]) => toPixel(u, v, 10, 0));
    const [d, e, f] = corners.map(([u, v]) => toPixel(u, v, 10, quarter));
    expect(turn(d, e, f)).toBe(turn(a, b, c));
  });

  it('turns clockwise: what was on the right is at the bottom', () => {
    const right = toPixel(4, 0, 10, 1);
    expect(right.x).toBeCloseTo(0, 9);
    expect(right.y).toBeGreaterThan(0);
  });

  it('shows only the large base island in columns', () => {
    expect([bookTurn('base34'), bookTurn('base56'), bookTurn('new6')]).toEqual([0, 1, 0]);
  });

  it('bounds points with a margin', () => {
    expect(boundingBox([{ x: 0, y: 1 }, { x: 4, y: -1 }], 2)).toEqual({ x: -2, y: -3, width: 8, height: 6 });
  });
});
