// REFERENCE ONLY. Verified planning prototype, not app code. Task 2 ports this to typed, tested
// TypeScript in src/engine/. Run the proof: node docs/plan/reference/check.mjs
//
// Coordinates: a board is a list of parallel lines of hexes ("lines": [3,4,5,4,3]), each centred.
// Cell = [line, pos]; pos steps by 2 inside a line, so neighbours are the six offsets in DIR.

export const DIR = [[0, 2], [1, 1], [1, -1], [0, -2], [-1, -1], [-1, 1]]; // 0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE
const CORNER = [[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]]; // N NE SE S SW NW as [dPos, dV]
const EDGE_CORNERS = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 1]]; // the two corners of the edge facing DIR[d]
export const RESOURCES = ['wood', 'wool', 'grain', 'brick', 'ore'];
export const NUMBERS = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
export const pips = (n) => (n ? 6 - Math.abs(7 - n) : 0);
const isRed = (n) => n === 6 || n === 8;

// ---------- official data ----------
const T = (sea, desert, gold, wood, wool, grain, brick, ore) => ({ sea, desert, gold, wood, wool, grain, brick, ore });
const N = (...counts) => Object.fromEntries(NUMBERS.map((v, i) => [v, counts[i]]));
// First edition. Seafarers maps: 7 rows, alternately L and L-1 hexes, in a rectangular frame.
const S = (L) => Array.from({ length: 7 }, (_, i) => L - (i % 2));
const P = (lines, terrain, numbers, harbours, shape) => ({ lines, terrain, numbers, harbours, shape });
export const PRESETS = {
  base34:  P([3, 4, 5, 4, 3],       T(0, 1, 0, 4, 4, 4, 3, 3), N(1, 2, 2, 2, 2, 2, 2, 2, 2, 1), 9, 'none'),
  base56:  { ...P([3, 4, 5, 6, 5, 4, 3], T(0, 2, 0, 6, 6, 6, 5, 5), N(2, 3, 3, 3, 3, 3, 3, 3, 3, 2), 11, 'none'), extraWool: true },
  main34:  P(S(7),  T(19, 1, 2, 5, 5, 5, 4, 5), N(2, 3, 3, 3, 2, 3, 3, 3, 3, 1), 9, 'mainland'),
  main56:  P(S(9),  T(20, 2, 3, 7, 7, 7, 7, 7), N(3, 4, 4, 4, 4, 4, 4, 4, 4, 3), 11, 'mainland'),
  large56: P(S(10), T(27, 2, 3, 7, 7, 7, 7, 7), N(3, 4, 4, 4, 4, 4, 4, 4, 4, 3), 11, 'mainland'),
  isles3:  P(S(5),  T(17, 0, 0, 3, 3, 3, 3, 3), N(1, 1, 2, 1, 2, 2, 2, 2, 1, 1), 8, 'islands'),
  isles4:  P(S(6),  T(18, 0, 0, 4, 5, 4, 4, 4), N(1, 2, 3, 2, 2, 2, 3, 3, 2, 1), 10, 'islands'),
  isles5:  P(S(8),  T(26, 0, 0, 6, 6, 5, 5, 5), N(2, 3, 3, 3, 3, 3, 3, 3, 2, 2), 10, 'islands'),
  isles6:  P(S(9),  T(28, 0, 0, 7, 7, 6, 6, 6), N(2, 3, 4, 4, 3, 3, 4, 4, 3, 2), 11, 'islands'),
  new3:    P(S(6),  T(19, 0, 0, 4, 4, 4, 4, 4), N(1, 2, 2, 2, 2, 2, 3, 3, 2, 1), 9, 'random'),
  new4:    P(S(7),  T(23, 0, 0, 5, 5, 5, 4, 4), N(1, 3, 3, 3, 2, 2, 3, 3, 2, 1), 10, 'random'),
  new5:    P(S(8),  T(26, 0, 0, 6, 6, 5, 5, 5), N(2, 3, 3, 3, 3, 2, 4, 3, 3, 1), 10, 'random'),
  new6:    P(S(9),  T(28, 0, 0, 7, 7, 6, 6, 6), N(2, 3, 4, 4, 3, 3, 4, 4, 3, 2), 10, 'random'),
};

// ---------- helpers ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const expand = (counts) => Object.entries(counts).flatMap(([k, c]) => Array(c).fill(k));

export function buildTopology(lines) {
  const cells = [], index = new Map();
  lines.forEach((len, l) => { for (let j = 0; j < len; j++) { const p = 2 * j - (len - 1); index.set(`${l},${p}`, cells.length); cells.push([l, p]); } });
  const neighbours = cells.map(([l, p]) => DIR.map(([dl, dp]) => index.get(`${l + dl},${p + dp}`) ?? -1)); // -1 = frame (always sea)
  const ids = new Map(), corners = []; // corners[id] = cell indices touching that intersection (1..3)
  const cellCorners = cells.map(([l, p], i) => CORNER.map(([dp, dv]) => {
    const key = `${p + dp},${3 * l + dv}`;
    if (!ids.has(key)) { ids.set(key, corners.length); corners.push([]); }
    corners[ids.get(key)].push(i);
    return ids.get(key);
  }));
  return { cells, neighbours, corners, cellCorners, n: cells.length };
}

/** Connected groups of cells for which pred is true. */
export function components(t, pred) {
  const id = Array(t.n).fill(-1), sizes = [];
  for (let i = 0; i < t.n; i++) {
    if (id[i] >= 0 || !pred(i)) continue;
    const stack = [i]; id[i] = sizes.length; let size = 0;
    while (stack.length) { const x = stack.pop(); size++; for (const y of t.neighbours[x]) if (y >= 0 && id[y] < 0 && pred(y)) { id[y] = sizes.length; stack.push(y); } }
    sizes.push(size);
  }
  return { id, sizes };
}
/** Sea groups that reach the frame. Sea that does not is a lake. */
function openSea(t, land) {
  const c = components(t, (i) => !land[i]), open = new Set();
  for (let i = 0; i < t.n; i++) if (!land[i] && t.neighbours[i].includes(-1)) open.add(c.id[i]);
  return { ...c, open, lakes: c.sizes.length - open.size };
}

/** Simulated annealing by swapping two positions. Counts never change, so the piece list always stays exact. */
function anneal(state, positions, cost, rnd, iterations, t0) {
  let cur = cost(state), best = cur, bestState = state.slice();
  for (let k = 0; k < iterations && best > 1e-9; k++) {
    const temp = t0 * (1 - k / iterations) + 0.02;
    const i = positions[Math.floor(rnd() * positions.length)], j = positions[Math.floor(rnd() * positions.length)];
    if (state[i] === state[j]) continue;
    [state[i], state[j]] = [state[j], state[i]];
    const c = cost(state);
    if (c <= cur || rnd() < Math.exp((cur - c) / temp)) { cur = c; if (c < best) { best = c; bestState = state.slice(); } }
    else [state[i], state[j]] = [state[j], state[i]];
  }
  return { state: bestState, cost: best };
}

// ---------- stage 1: land and sea ----------
export function placeLand(t, seaCount, shape, islandCount, rnd) {
  const land = shuffle(Array.from({ length: t.n }, (_, i) => i >= seaCount), rnd);
  if (!seaCount) return { state: land, cost: 0 };
  const landCount = t.n - seaCount;
  const cost = (s) => {
    let k = openSea(t, s).lakes * 3;
    if (shape === 'random') return k;
    const sizes = components(t, (i) => s[i]).sizes.sort((a, b) => b - a);
    k += Math.abs(sizes.length - islandCount) * 4;
    if (shape === 'mainland') k += Math.max(0, Math.abs(sizes[0] - landCount * 0.7) - 1.5) * 0.6;
    else { const avg = landCount / islandCount; for (const z of sizes) k += (Math.max(0, avg * 0.6 - z) + Math.max(0, z - avg * 1.5)) * 0.8; }
    return k;
  };
  return anneal(land, land.map((_, i) => i), cost, rnd, 6000, 2);
}

// ---------- stage 2: terrain ----------
export function placeTerrain(t, land, terrain, rules, shape, rnd) {
  const pos = land.flatMap((x, i) => (x ? [i] : []));
  const { sea: _sea, ...onLand } = terrain;
  const pool = shuffle(expand(onLand), rnd), s = Array(t.n).fill('sea');
  pos.forEach((p, i) => { s[p] = pool[i]; });
  const isl = components(t, (i) => land[i]), main = isl.sizes.indexOf(Math.max(...isl.sizes));
  const coastal = (i) => t.neighbours[i].some((j) => j < 0 || !land[j]);
  const cost = (st) => {
    let k = 0; const seen = new Uint8Array(t.n);
    for (const i of pos) {
      const type = st[i];
      if (!seen[i]) {
        const stack = [i]; seen[i] = 1; let size = 0;
        while (stack.length) { const x = stack.pop(); size++; for (const y of t.neighbours[x]) if (y >= 0 && !seen[y] && st[y] === type) { seen[y] = 1; stack.push(y); } }
        const limit = type === 'desert' || type === 'gold' ? 1 : rules.maxSameTerrainGroup ?? Infinity;
        k += Math.max(0, size - limit);
      }
      if (rules.goldOffMainIsland && shape === 'mainland' && type === 'gold' && isl.id[i] === main) k++;
      if (shape === 'none' && type === 'desert' && ((rules.desert === 'coast' && !coastal(i)) || (rules.desert === 'inland' && coastal(i)))) k++;
    }
    return k;
  };
  return anneal(s, pos, cost, rnd, 6000, 0.8);
}

// ---------- stage 3: number tokens ----------
export function placeNumbers(t, terrain, numbers, rules, rnd) {
  const pos = terrain.flatMap((x, i) => (x !== 'sea' && x !== 'desert' ? [i] : []));
  const tokens = shuffle(expand(numbers).map(Number), rnd), s = Array(t.n).fill(0);
  if (tokens.length !== pos.length) throw new Error(`token count ${tokens.length} != producing hexes ${pos.length}`);
  pos.forEach((p, i) => { s[p] = tokens[i]; });
  const maxReds = Math.ceil(tokens.filter(isRed).length / 5);
  const mean = tokens.reduce((a, n) => a + pips(n), 0) / tokens.length;
  const tolerance = { off: Infinity, normal: 0.6, strict: 0.3 }[rules.balanceResources];
  const edge = (n) => n === 2 || n === 12;
  const cost = (n) => {
    let k = 0;
    for (const i of pos) {
      for (let d = 0; d < 3; d++) { // three directions cover every pair once
        const j = t.neighbours[i][d];
        if (j < 0 || !n[j]) continue;
        if (rules.noAdjacentReds && isRed(n[i]) && isRed(n[j])) k += 3;
        if (rules.noAdjacentSameNumber && n[i] === n[j]) k++;
        if (rules.noAdjacent2And12 && edge(n[i]) && edge(n[j]) && n[i] !== n[j]) k++;
      }
      if (rules.goldWithoutReds && terrain[i] === 'gold' && isRed(n[i])) k++;
    }
    if (rules.maxIntersectionPips) for (const c of t.corners) if (c.length === 3) k += Math.max(0, pips(n[c[0]]) + pips(n[c[1]]) + pips(n[c[2]]) - rules.maxIntersectionPips);
    for (const r of RESOURCES) {
      const own = pos.filter((i) => terrain[i] === r).map((i) => n[i]);
      if (!own.length) continue;
      if (rules.spreadReds) k += Math.max(0, own.filter(isRed).length - maxReds);
      if (rules.noDuplicateNumberPerResource) k += own.length - new Set(own).size;
      k += Math.max(0, Math.abs(own.reduce((a, x) => a + pips(x), 0) / own.length - mean) - tolerance) * 3;
    }
    return k;
  };
  return anneal(s, pos, cost, rnd, 6000, 0.8);
}

// ---------- stage 4: harbours (free placement, used for every map with sea) ----------
export function placeHarbours(t, terrain, types, rules, shape, rnd) {
  const count = types.length;
  const land = terrain.map((x) => x !== 'sea'), sea = openSea(t, land);
  const isl = components(t, (i) => land[i]), main = isl.sizes.indexOf(Math.max(...isl.sizes));
  const edges = [];
  for (let i = 0; i < t.n; i++) {
    if (!land[i] || (shape === 'mainland' && isl.id[i] !== main)) continue; // official: harbours only on the main island
    t.neighbours[i].forEach((j, d) => {
      if (j >= 0 && (land[j] || !sea.open.has(sea.id[j]))) return;
      const [l, p] = t.cells[i];
      edges.push({ cell: i, dir: d, seaKey: `${l + DIR[d][0]},${p + DIR[d][1]}`, corners: EDGE_CORNERS[d].map((c) => t.cellCorners[i][c]) });
    });
  }
  const tryPlace = (spread) => {
    let best = [];
    for (let a = 0; a < 400; a++) {
      const blocked = new Set(), seaUsed = new Set(), out = [];
      for (const e of shuffle(edges.slice(), rnd)) {
        if (seaUsed.has(e.seaKey) || e.corners.some((c) => blocked.has(c))) continue; // one harbour per sea hex, never a shared corner
        out.push(e); seaUsed.add(e.seaKey); e.corners.forEach((c) => blocked.add(c));
        if (spread) for (const f of edges) if (f.corners.some((c) => e.corners.includes(c))) f.corners.forEach((c) => blocked.add(c)); // two free edges in between
        if (out.length === count) return out;
      }
      if (out.length > best.length) best = out;
    }
    return best;
  };
  let spots = tryPlace(rules.spreadHarbours);
  if (spots.length < count) { const loose = tryPlace(false); if (loose.length > spots.length) spots = loose; }
  const pool = types.slice();
  const clash = (e, type) => type !== 'any' && e.corners.some((c) => t.corners[c].some((i) => terrain[i] === type));
  let bestTypes = null, bestClash = Infinity;
  for (let a = 0; a < 300 && bestClash > 0; a++) {
    shuffle(pool, rnd);
    const n = rules.harbourAwayFromOwnResource ? spots.filter((e, i) => clash(e, pool[i])).length : 0;
    if (n < bestClash) { bestClash = n; bestTypes = pool.slice(); }
  }
  return { harbours: spots.map((e, i) => ({ cell: e.cell, dir: e.dir, type: bestTypes[i] })), missing: count - spots.length, clash: bestClash };
}

/** One of each resource, the rest 3:1; the big base game has a second wool harbour. */
export function harbourTypes({ harbours, extraWool }) {
  const types = [...RESOURCES];
  if (extraWool) types.push('wool');
  while (types.length < harbours) types.push('any');
  return types;
}

/** The ring of sea tiles around a base game island, clockwise from the left end of the line above it. */
export function ringOf(t, lines) {
  const hex = (l, p) => ({
    edges: DIR.flatMap(([dl, dp], d) => {
      const cell = t.cells.findIndex((c) => c[0] === l + dl && c[1] === p + dp);
      return cell < 0 ? [] : [{ cell, dir: (d + 3) % 6 }];
    }),
  });
  const cap = (l, n) => Array.from({ length: n + 1 }, (_, j) => hex(l, 2 * j - n));
  return [
    ...cap(-1, lines[0]), ...lines.map((n, l) => hex(l, n + 1)),
    ...cap(lines.length, lines.at(-1)).reverse(), ...lines.map((n, l) => hex(l, -(n + 1))).reverse(),
  ];
}

/** Base game: harbours are printed on every second tile of the ring. */
export function placeRingHarbours(t, lines, terrain, types, rules, rnd) {
  const ring = ringOf(t, lines), pool = types.slice();
  let best = null, bestClash = Infinity;
  for (let a = 0; a < 300 && bestClash > 0; a++) {
    const start = Math.floor(rnd() * 2);
    const spots = ring.filter((_, i) => i % 2 === start).map(({ edges }) => edges[Math.floor(rnd() * edges.length)]);
    shuffle(pool, rnd);
    const harbours = spots.map((s, i) => ({ ...s, type: pool[i] }));
    const n = !rules.harbourAwayFromOwnResource ? 0 : harbours.filter(({ cell, dir, type }) => type !== 'any'
      && EDGE_CORNERS[dir].some((c) => t.corners[t.cellCorners[cell][c]].some((i) => terrain[i] === type))).length;
    if (n < bestClash) { bestClash = n; best = harbours; }
  }
  return { harbours: best, missing: 0, clash: bestClash };
}

/** Adjusts a preset's tokens when the family changed the terrain counts. Stays inside the box inventory. */
export function deriveNumbers(preset, total, inventory) {
  const n = { ...preset }, sum = () => Object.values(n).reduce((a, b) => a + b, 0);
  const order = [5, 9, 4, 10, 3, 11, 6, 8, 2, 12]; // tie-break: middling numbers first, extremes last
  while (sum() < total) { const c = order.filter((v) => n[v] < inventory[v]); if (!c.length) throw new Error('not enough number tokens'); const v = c.reduce((a, b) => ((n[b] + 1) / preset[b] < (n[a] + 1) / preset[a] ? b : a)); n[v]++; }
  while (sum() > total) { const c = order.filter((v) => n[v] > 1); const v = (c.length ? c : order.filter((v) => n[v] > 0)).reduce((a, b) => (n[b] / preset[b] > n[a] / preset[a] ? b : a)); n[v]--; }
  return n;
}

/** Full pipeline. Retries with fresh randomness and keeps the attempt that breaks the fewest rules. */
export function generate({ preset, shape = preset.shape, islands = 4, rules }, seed) {
  const rnd = mulberry32(seed), t = buildTopology(preset.lines);
  let best = null;
  for (let attempt = 1; attempt <= 8; attempt++) {
    const land = placeLand(t, preset.terrain.sea, shape, islands, rnd);
    const terrain = placeTerrain(t, land.state, preset.terrain, rules, shape, rnd);
    const numbers = placeNumbers(t, terrain.state, preset.numbers, rules, rnd);
    const types = harbourTypes(preset);
    const h = shape === 'none'
      ? placeRingHarbours(t, preset.lines, terrain.state, types, rules, rnd)
      : placeHarbours(t, terrain.state, types, rules, shape, rnd);
    const cost = (land.cost > 1.5 ? land.cost : 0) + terrain.cost + numbers.cost + h.missing * 5 + h.clash;
    if (!best || cost < best.cost) best = { topology: t, terrain: terrain.state, numbers: numbers.state, harbours: h.harbours, cost, attempt };
    if (cost < 1e-9) break;
  }
  return best;
}
