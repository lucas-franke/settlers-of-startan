import type { NumberToken, Topology } from './types';

/** Dots on a token: how often it is rolled. */
export const pips = (n: NumberToken | null): number => (n ? 6 - Math.abs(7 - n) : 0);
export const isRed = (n: NumberToken | null): boolean => n === 6 || n === 8;

/** Connected groups of the cells for which `member` is true. */
export function components(t: Topology, member: (cell: number) => boolean): { id: number[]; groups: number[][] } {
  const id = new Array<number>(t.n).fill(-1);
  const groups: number[][] = [];
  for (let start = 0; start < t.n; start++) {
    if (id[start] >= 0 || !member(start)) continue;
    const group = [start];
    id[start] = groups.length;
    for (let k = 0; k < group.length; k++) {
      for (const next of t.neighbours[group[k]]) {
        if (next >= 0 && id[next] < 0 && member(next)) {
          id[next] = groups.length;
          group.push(next);
        }
      }
    }
    groups.push(group);
  }
  return { id, groups };
}

/** Index of the first largest group, -1 without groups. */
export function largest(groups: number[][]): number {
  return groups.reduce((best, group, i) => (best < 0 || group.length > groups[best].length ? i : best), -1);
}

/** Sea groups split into those reaching the frame and lakes. */
export function seaGroups(t: Topology, isLand: (cell: number) => boolean) {
  const { id, groups } = components(t, (cell) => !isLand(cell));
  const atFrame = (group: number[]) => group.some((cell) => t.neighbours[cell].includes(-1));
  const open = new Set(groups.flatMap((group, i) => (atFrame(group) ? [i] : [])));
  return { id, open, lakes: groups.filter((group) => !atFrame(group)) };
}
