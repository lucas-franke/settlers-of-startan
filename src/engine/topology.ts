import { PRESETS } from './data';
import type { PresetId, Topology } from './types';

// Offsets as [line, pos]; directions 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE.
export const NEIGHBOUR_OFFSETS: readonly (readonly [number, number])[] = [[0, 2], [1, 1], [1, -1], [0, -2], [-1, -1], [-1, 1]];
// Corners N NE SE S SW NW as [u, v] from the cell centre (pos, 3 * line).
export const CORNER_OFFSETS: readonly (readonly [number, number])[] = [[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]];
/** Indices into CORNER_OFFSETS of the two corners of the edge in each direction. */
export const EDGE_CORNERS: readonly (readonly [number, number])[] = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 1]];

export function buildTopology(lines: readonly number[]): Topology {
  const cells: Topology['cells'] = [];
  const index = new Map<string, number>();
  lines.forEach((length, line) => {
    for (let j = 0; j < length; j++) {
      const pos = 2 * j - (length - 1);
      index.set(`${line},${pos}`, cells.length);
      cells.push({ line, pos });
    }
  });
  const neighbours = cells.map(({ line, pos }) =>
    NEIGHBOUR_OFFSETS.map(([dl, dp]) => index.get(`${line + dl},${pos + dp}`) ?? -1),
  );
  const ids = new Map<string, number>();
  const corners: number[][] = [];
  const cellCorners = cells.map(({ line, pos }, cell) =>
    CORNER_OFFSETS.map(([du, dv]) => {
      const key = `${pos + du},${3 * line + dv}`;
      let id = ids.get(key);
      if (id === undefined) {
        id = corners.push([]) - 1;
        ids.set(key, id);
      }
      corners[id].push(cell);
      return id;
    }),
  );
  return { n: cells.length, cells, neighbours, corners, cellCorners };
}

const cache = new Map<PresetId, Topology>();

export function getTopology(presetId: PresetId): Topology {
  let topology = cache.get(presetId);
  if (!topology) {
    topology = buildTopology(PRESETS[presetId].lines);
    cache.set(presetId, topology);
  }
  return topology;
}
