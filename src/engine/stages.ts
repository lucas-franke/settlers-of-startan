// The first three generator stages: land and sea, terrain, number tokens.
// Ported from docs/plan/reference; the weights and iteration counts are tuned and measured.
import { anneal } from './anneal';
import type { Annealed } from './anneal';
import { components, isRed, largest, pips, seaGroups } from './common';
import { RESOURCES } from './data';
import { shuffle } from './rng';
import type { Random } from './rng';
import type { NumberToken, Rules, Shape, Terrain, TerrainCounts, Topology } from './types';

export function placeLand(
  t: Topology, seaCount: number, shape: Shape, islandCount: number, random: Random,
): Annealed<boolean> {
  const land = shuffle(Array.from({ length: t.n }, (_, i) => i >= seaCount), random);
  if (!seaCount) return { state: land, cost: 0 };
  const landCount = t.n - seaCount;
  const cost = (s: boolean[]) => {
    let k = seaGroups(t, (i) => s[i]).lakes.length * 3;
    if (shape === 'random') return k;
    const sizes = components(t, (i) => s[i]).groups.map((g) => g.length).sort((a, b) => b - a);
    k += Math.abs(sizes.length - islandCount) * 4;
    if (shape === 'mainland') k += Math.max(0, Math.abs(sizes[0] - landCount * 0.7) - 1.5) * 0.6;
    else {
      const average = landCount / islandCount;
      for (const size of sizes) k += (Math.max(0, average * 0.6 - size) + Math.max(0, size - average * 1.5)) * 0.8;
    }
    return k;
  };
  return anneal(land, land.map((_, i) => i), cost, random, 6000, 2);
}

export function placeTerrain(
  t: Topology, land: boolean[], counts: TerrainCounts, rules: Rules, shape: Shape, random: Random,
): Annealed<Terrain> {
  const positions = land.flatMap((isLand, i) => (isLand ? [i] : []));
  const pool = shuffle(
    (Object.keys(counts) as Terrain[]).flatMap((k) => (k === 'sea' ? [] : new Array<Terrain>(counts[k]).fill(k))),
    random,
  );
  const state = new Array<Terrain>(t.n).fill('sea');
  positions.forEach((p, i) => { state[p] = pool[i]; });
  const islands = components(t, (i) => land[i]);
  const main = largest(islands.groups);
  const coastal = (i: number) => t.neighbours[i].some((j) => j < 0 || !land[j]);
  const cost = (s: Terrain[]) => {
    let k = 0;
    const seen = new Uint8Array(t.n);
    for (const i of positions) {
      const type = s[i];
      if (!seen[i]) {
        const stack = [i];
        seen[i] = 1;
        let size = 0;
        while (stack.length) {
          const x = stack.pop() as number;
          size++;
          for (const y of t.neighbours[x]) {
            if (y >= 0 && !seen[y] && s[y] === type) {
              seen[y] = 1;
              stack.push(y);
            }
          }
        }
        const limit = type === 'desert' || type === 'gold' ? 1 : rules.maxSameTerrainGroup ?? Infinity;
        k += Math.max(0, size - limit);
      }
      if (rules.goldOffMainIsland && shape === 'mainland' && type === 'gold' && islands.id[i] === main) k++;
      if (shape === 'none' && type === 'desert'
        && ((rules.desert === 'coast' && !coastal(i)) || (rules.desert === 'inland' && coastal(i)))) k++;
    }
    return k;
  };
  return anneal(state, positions, cost, random, 6000, 0.8);
}

export function placeNumbers(
  t: Topology, terrain: Terrain[], tokens: NumberToken[], rules: Rules, random: Random,
): Annealed<NumberToken | null> {
  const positions = terrain.flatMap((x, i) => (x !== 'sea' && x !== 'desert' ? [i] : []));
  const pool = shuffle(tokens.slice(), random);
  const state = new Array<NumberToken | null>(t.n).fill(null);
  positions.forEach((p, i) => { state[p] = pool[i]; });
  const maxReds = Math.ceil(tokens.filter(isRed).length / 5);
  const mean = tokens.reduce((sum, n) => sum + pips(n), 0) / tokens.length;
  const tolerance = { off: Infinity, normal: 0.6, strict: 0.3 }[rules.balanceResources];
  const isEdge = (n: NumberToken | null) => n === 2 || n === 12;
  const owned = RESOURCES.map((r) => positions.filter((i) => terrain[i] === r)).filter((own) => own.length);
  const cost = (n: (NumberToken | null)[]) => {
    let k = 0;
    for (const i of positions) {
      for (let d = 0; d < 3; d++) { // three directions cover every pair once
        const j = t.neighbours[i][d];
        if (j < 0 || !n[j]) continue;
        if (rules.noAdjacentReds && isRed(n[i]) && isRed(n[j])) k += 3;
        if (rules.noAdjacentSameNumber && n[i] === n[j]) k++;
        if (rules.noAdjacent2And12 && isEdge(n[i]) && isEdge(n[j]) && n[i] !== n[j]) k++;
      }
      if (rules.goldWithoutReds && terrain[i] === 'gold' && isRed(n[i])) k++;
    }
    if (rules.maxIntersectionPips) {
      for (const c of t.corners) {
        if (c.length === 3) k += Math.max(0, pips(n[c[0]]) + pips(n[c[1]]) + pips(n[c[2]]) - rules.maxIntersectionPips);
      }
    }
    for (const own of owned) {
      let reds = 0;
      let dots = 0;
      for (const i of own) {
        if (isRed(n[i])) reds++;
        dots += pips(n[i]);
      }
      if (rules.spreadReds) k += Math.max(0, reds - maxReds);
      if (rules.noDuplicateNumberPerResource) k += own.length - new Set(own.map((i) => n[i])).size;
      k += Math.max(0, Math.abs(dots / own.length - mean) - tolerance) * 3;
    }
    return k;
  };
  return anneal(state, positions, cost, random, 6000, 0.8);
}
