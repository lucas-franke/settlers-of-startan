// Checks a finished board. Deliberately written apart from the generator's cost functions, so each tests the other.
import { components, isRed, largest, pips, seaGroups } from './common';
import { ISLES_ISLANDS, MAINLAND_ISLANDS, PRESETS, RESOURCES } from './data';
import { EDGE_CORNERS, getTopology } from './topology';
import type { Board, GameConfig, Harbour, RuleId, Violation } from './types';

export function evaluateBoard(board: Board, config: GameConfig): Violation[] {
  const { terrain, numbers, shape, harbours } = board;
  const { rules } = config;
  const t = getTopology(board.presetId);
  const found = new Map<RuleId, Set<number>>();
  const broken = (rule: RuleId, ...cells: number[]) => {
    const set = found.get(rule) ?? new Set<number>();
    for (const cell of cells) set.add(cell);
    found.set(rule, set);
  };

  const isLand = (i: number) => terrain[i] !== 'sea';
  const islands = components(t, isLand);
  const main = largest(islands.groups);
  const all = terrain.map((_, i) => i);

  t.neighbours.forEach((list, a) => {
    for (const b of list) {
      if (b <= a) continue;
      const x = numbers[a];
      const y = numbers[b];
      if (x === null || y === null) continue;
      if (rules.noAdjacentReds && isRed(x) && isRed(y)) broken('noAdjacentReds', a, b);
      if (rules.noAdjacentSameNumber && x === y) broken('noAdjacentSameNumber', a, b);
      if (rules.noAdjacent2And12 && ((x === 2 && y === 12) || (x === 12 && y === 2))) broken('noAdjacent2And12', a, b);
    }
  });

  // Desert and gold are limited to 1 even when resources are not limited.
  for (const type of [...RESOURCES, 'desert', 'gold'] as const) {
    const limit = type === 'desert' || type === 'gold' ? 1 : rules.maxSameTerrainGroup;
    if (limit === null) continue;
    for (const group of components(t, (i) => terrain[i] === type).groups) {
      if (group.length > limit) broken('maxSameTerrainGroup', ...group);
    }
  }

  if (rules.maxIntersectionPips !== null) {
    for (const cells of t.corners) {
      const dots = cells.reduce((total, i) => total + pips(numbers[i]), 0);
      if (cells.length === 3 && dots > rules.maxIntersectionPips) broken('maxIntersectionPips', ...cells);
    }
  }

  const tokens = numbers.filter((n) => n !== null);
  const mean = tokens.reduce<number>((total, n) => total + pips(n), 0) / tokens.length;
  const redShare = Math.ceil(tokens.filter(isRed).length / 5);
  for (const resource of RESOURCES) {
    const own = all.filter((i) => terrain[i] === resource);
    if (!own.length) continue;
    if (rules.balanceResources !== 'off') {
      const tolerance = rules.balanceResources === 'strict' ? 0.3 : 0.6;
      const average = own.reduce((total, i) => total + pips(numbers[i]), 0) / own.length;
      if (Math.abs(average - mean) > tolerance + 1e-9) broken('balanceResources', ...own);
    }
    const reds = own.filter((i) => isRed(numbers[i]));
    if (rules.spreadReds && reds.length > redShare) broken('spreadReds', ...reds);
    if (rules.noDuplicateNumberPerResource) {
      for (const i of own) {
        if (own.some((j) => j !== i && numbers[j] === numbers[i])) broken('noDuplicateNumberPerResource', i);
      }
    }
  }

  for (const i of all) {
    if (shape === 'none' && terrain[i] === 'desert' && rules.desert !== 'anywhere') {
      const coastal = t.neighbours[i].some((j) => j < 0 || !isLand(j));
      if (coastal !== (rules.desert === 'coast')) broken('desert', i);
    }
    if (terrain[i] === 'gold') {
      if (shape !== 'none' && rules.goldWithoutReds && isRed(numbers[i])) broken('goldWithoutReds', i);
      if (shape === 'mainland' && rules.goldOffMainIsland && islands.id[i] === main) broken('goldOffMainIsland', i);
    }
  }

  if (shape === 'mainland' || shape === 'islands') {
    const range = shape === 'mainland' ? MAINLAND_ISLANDS : ISLES_ISLANDS[board.presetId];
    const wanted = range ? Math.min(range.max, Math.max(range.min, config.islands)) : config.islands;
    if (islands.groups.length !== wanted) broken('islandCount', ...all.filter(isLand));
  }
  for (const lake of seaGroups(t, isLand).lakes) broken('noLakes', ...lake);
  if (harbours.length < PRESETS[board.presetId].harbours) broken('harbourCount');

  const cornersOf = (h: Harbour) => EDGE_CORNERS[h.dir].map((c) => t.cellCorners[h.cell][c]);
  if (shape !== 'none' && rules.spreadHarbours) {
    // Two free coast edges in between: no shared corner and no single coast edge linking two harbours.
    const coast = all.filter(isLand).flatMap((cell) =>
      t.neighbours[cell].flatMap((other, d) =>
        other < 0 || !isLand(other) ? [EDGE_CORNERS[d].map((c) => t.cellCorners[cell][c])] : []));
    harbours.forEach((a, i) => {
      for (const b of harbours.slice(i + 1)) {
        const x = cornersOf(a);
        const y = cornersOf(b);
        const close = x.some((c) => y.includes(c))
          || coast.some((edge) => edge.some((c) => x.includes(c)) && edge.some((c) => y.includes(c)));
        if (close) broken('spreadHarbours', a.cell, b.cell);
      }
    });
  }
  if (rules.harbourAwayFromOwnResource) {
    for (const h of harbours) {
      const own = cornersOf(h).flatMap((c) => t.corners[c]).filter((i) => terrain[i] === h.type);
      if (own.length) broken('harbourAwayFromOwnResource', h.cell, ...own);
    }
  }

  return [...found].map(([rule, cells]) => ({ rule, cells: [...cells].sort((a, b) => a - b) }));
}
