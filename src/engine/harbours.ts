// Fourth generator stage: harbours.
import { components, largest, seaGroups } from './common';
import { frameFor } from './frame';
import { shuffle } from './rng';
import type { Random } from './rng';
import { EDGE_CORNERS, NEIGHBOUR_OFFSETS } from './topology';
import type { Direction, Harbour, HarbourType, PresetId, Rules, Shape, Terrain, Topology } from './types';

export interface PlacedHarbours {
  harbours: Harbour[];
  /** What counts against the attempt: missing harbours, own-resource clashes, lost spacing. */
  cost: number;
}

interface Spot { cell: number; dir: Direction; seaKey: string; corners: number[] }

const cornersOf = (t: Topology, cell: number, dir: Direction) => EDGE_CORNERS[dir].map((c) => t.cellCorners[cell][c]);

/** 2:1 harbours that touch a tile of their own resource. */
function ownResourceClashes(t: Topology, terrain: Terrain[], harbours: Harbour[]): number {
  return harbours.filter(({ cell, dir, type }) =>
    type !== 'any' && cornersOf(t, cell, dir).some((c) => t.corners[c].some((i) => terrain[i] === type))).length;
}

/** Shuffles the types over the spots `spotsFor` gives, keeping the try with the fewest clashes. */
function assignTypes(
  t: Topology, terrain: Terrain[], spotsFor: () => { cell: number; dir: Direction }[], types: HarbourType[], rules: Rules,
  random: Random,
): { harbours: Harbour[]; clashes: number } {
  const pool = types.slice();
  let best: Harbour[] = [];
  let bestClashes = Infinity;
  for (let a = 0; a < 300 && bestClashes > 0; a++) {
    const spots = spotsFor();
    shuffle(pool, random);
    const harbours = spots.map((s, i) => ({ cell: s.cell, dir: s.dir, type: pool[i] }));
    const n = rules.harbourAwayFromOwnResource ? ownResourceClashes(t, terrain, harbours) : 0;
    if (n < bestClashes) {
      bestClashes = n;
      best = harbours;
    }
  }
  return { harbours: best, clashes: bestClashes };
}

/** Every coast edge a loose harbour may lie on. On a mainland map, officially only the main island's. */
function coastSpots(t: Topology, terrain: Terrain[], shape: Shape): Spot[] {
  const isLand = (i: number) => terrain[i] !== 'sea';
  const sea = seaGroups(t, isLand);
  const islands = components(t, isLand);
  const main = largest(islands.groups);
  const spots: Spot[] = [];
  for (let cell = 0; cell < t.n; cell++) {
    if (!isLand(cell) || (shape === 'mainland' && islands.id[cell] !== main)) continue;
    t.neighbours[cell].forEach((other, d) => {
      if (other >= 0 && (isLand(other) || !sea.open.has(sea.id[other]))) return;
      const dir = d as Direction;
      const { line, pos } = t.cells[cell];
      const [dl, dp] = NEIGHBOUR_OFFSETS[dir];
      spots.push({ cell, dir, seaKey: `${line + dl},${pos + dp}`, corners: cornersOf(t, cell, dir) });
    });
  }
  return spots;
}

/** Adds every spot that still fits (one harbour per sea hex, no shared corner), up to `count`. */
function fill(spots: Spot[], taken: Spot[], count: number): Spot[] {
  const out = taken.slice();
  const blocked = new Set(out.flatMap((s) => s.corners));
  const seaUsed = new Set(out.map((s) => s.seaKey));
  for (const s of spots) {
    if (out.length >= count) break;
    if (seaUsed.has(s.seaKey) || s.corners.some((c) => blocked.has(c))) continue;
    out.push(s);
    seaUsed.add(s.seaKey);
    for (const c of s.corners) blocked.add(c);
  }
  return out;
}

/**
 * True if one more loose harbour would fit next to these. A board with fewer harbours than planned
 * never has room for another, so this tells a cut-off share link from a crowded map.
 */
export function roomForHarbour(t: Topology, terrain: Terrain[], shape: Shape, harbours: Harbour[]): boolean {
  const spots = coastSpots(t, terrain, shape);
  const taken = harbours.map((h) => spots.find((s) => s.cell === h.cell && s.dir === h.dir));
  if (taken.some((s) => !s)) return false;
  return fill(spots, taken as Spot[], harbours.length + 1).length > harbours.length;
}

/** Free placement, used for every map with sea. */
export function placeHarbours(
  t: Topology, terrain: Terrain[], types: HarbourType[], rules: Rules, shape: Shape, random: Random,
): PlacedHarbours {
  const count = types.length;
  if (!count) return { harbours: [], cost: 0 };
  const edges = coastSpots(t, terrain, shape);
  const tryPlace = (spread: boolean) => {
    let best: Spot[] = [];
    for (let a = 0; a < 400; a++) {
      const blocked = new Set<number>();
      const seaUsed = new Set<string>();
      const out: Spot[] = [];
      for (const e of shuffle(edges.slice(), random)) {
        // One harbour per sea hex, never a shared corner.
        if (seaUsed.has(e.seaKey) || e.corners.some((c) => blocked.has(c))) continue;
        out.push(e);
        seaUsed.add(e.seaKey);
        for (const c of e.corners) blocked.add(c);
        if (spread) { // two free edges in between
          for (const f of edges) if (f.corners.some((c) => e.corners.includes(c))) for (const c of f.corners) blocked.add(c);
        }
        if (out.length === count) return out;
      }
      if (out.length > best.length) best = out;
    }
    return best;
  };
  let spots = tryPlace(rules.spreadHarbours);
  let crowded = 0;
  if (rules.spreadHarbours && spots.length < count) {
    const loose = tryPlace(false);
    // Spaced harbours that leave some out are topped up closer together, if anything still fits.
    const topped = fill(edges, spots, count);
    const more = loose.length >= topped.length ? loose : topped;
    if (more.length > spots.length) {
      spots = more;
      crowded = 1;
    }
  }
  const placed = assignTypes(t, terrain, () => spots, types, rules, random);
  return { harbours: placed.harbours, cost: (count - spots.length) * 5 + placed.clashes + crowded };
}

/**
 * Base game: the harbours are printed on sea tiles of the ring, on every second one. Which of the two
 * halves of the ring, the order of the tiles and the way each is turned are all free.
 */
export function placeRingHarbours(
  presetId: PresetId, t: Topology, terrain: Terrain[], types: HarbourType[], rules: Rules, random: Random,
): PlacedHarbours {
  const frame = frameFor(presetId);
  if (frame.kind !== 'ring') return { harbours: [], cost: 0 };
  const spots = () => {
    const start = Math.floor(random() * 2);
    return frame.hexes
      .filter((_, i) => i % 2 === start)
      .map(({ edges }) => edges[Math.floor(random() * edges.length)]);
  };
  const placed = assignTypes(t, terrain, spots, types, rules, random);
  return { harbours: placed.harbours, cost: placed.clashes };
}
