// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { PRESETS } from './data';
import { getTopology } from './topology';

/** Edges with the frame on their other side. */
const outerEdges = (neighbours: number[][]) => neighbours.flat().filter((n) => n < 0).length;

it.each([
  ['base34', 19, 54, 30],
  ['base56', 30, 80, 38],
] as const)('%s has the known counts', (id, cells, corners, edges) => {
  const t = getTopology(id);
  expect(t.n).toBe(cells);
  expect(t.corners).toHaveLength(corners);
  expect(outerEdges(t.neighbours)).toBe(edges);
});

it('has 7L - 3 cells in a Seafarers map with rows of L', () => {
  expect((['isles3', 'isles4', 'main34', 'isles5', 'main56', 'large56'] as const).map((id) => getTopology(id).n)).toEqual([32, 39, 46, 53, 60, 67]);
});

it('caches', () => {
  expect(getTopology('main56')).toBe(getTopology('main56'));
});

describe.each(Object.values(PRESETS))('$id', ({ id }) => {
  const t = getTopology(id);

  it('has symmetric neighbours', () => {
    t.neighbours.forEach((list, cell) =>
      list.forEach((other, dir) => {
        if (other >= 0) expect(t.neighbours[other][(dir + 3) % 6]).toBe(cell);
      }),
    );
  });

  it('lets adjacent cells share exactly two corners', () => {
    t.neighbours.forEach((list, cell) => {
      for (const other of list.filter((n) => n >= 0)) {
        expect(t.cellCorners[cell].filter((c) => t.cellCorners[other].includes(c))).toHaveLength(2);
      }
    });
  });
});
