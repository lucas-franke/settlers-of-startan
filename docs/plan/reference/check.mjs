// Proof for the numbers quoted in the plan. Usage: node docs/plan/reference/check.mjs [boards per case]
import { PRESETS, generate, components, deriveNumbers, NUMBERS } from './generator-reference.mjs';
const runs = Number(process.argv[2] ?? 50);
const DEFAULT_RULES = { noAdjacentReds: true, maxSameTerrainGroup: 1, noAdjacentSameNumber: true, noAdjacent2And12: true, maxIntersectionPips: 11, balanceResources: 'normal', spreadReds: true, noDuplicateNumberPerResource: false, goldWithoutReds: true, goldOffMainIsland: true, desert: 'anywhere', spreadHarbours: true, harbourAwayFromOwnResource: true };
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
for (const [id, p] of Object.entries(PRESETS)) {
  const cells = total(p.lines), producing = cells - p.terrain.sea - p.terrain.desert;
  console.assert(total(p.terrain) === cells && total(p.numbers) === producing, `count mismatch in ${id}`);
}
function measure(label, cfg, rules) {
  const ms = []; let ok = 0, tries = 0, isl = 0;
  for (let s = 1; s <= runs; s++) {
    const a = performance.now(), b = generate({ ...cfg, rules: { ...DEFAULT_RULES, ...rules } }, s * 7919); ms.push(performance.now() - a);
    if (b.cost < 1e-9) ok++; tries += b.attempt;
    if (!cfg.islands || components(b.topology, (i) => b.terrain[i] !== 'sea').sizes.length === cfg.islands) isl++;
  }
  ms.sort((x, y) => x - y);
  console.log(`${label.padEnd(40)} all rules met ${ok}/${runs}  island count right ${isl}/${runs}  ms median ${ms[runs >> 1].toFixed(0)} max ${ms.at(-1).toFixed(0)}  attempts ${(tries / runs).toFixed(1)}`);
}
const strict = { maxIntersectionPips: 10, balanceResources: 'strict', noDuplicateNumberPerResource: true };
const seeded = (id) => (PRESETS[id].shape === 'islands' && { isles5: 5, isles6: 6 }[id]) || 4;
for (const [id, preset] of Object.entries(PRESETS)) {
  const islands = preset.shape === 'none' || preset.shape === 'random' ? undefined : seeded(id);
  measure(id, { preset, islands }); measure(id + ' strictest', { preset, islands }, strict);
}
for (const d of ['coast', 'inland']) for (const id of ['base34', 'base56']) measure(`${id} desert ${d}`, { preset: PRESETS[id] }, { desert: d });
for (const [id, shape] of [['main34', 'mainland'], ['main56', 'mainland'], ['large56', 'mainland'], ['large56', 'islands'], ['isles3', 'islands'], ['isles4', 'islands'], ['isles5', 'islands'], ['isles6', 'islands']])
  for (let n = 2; n <= 8; n++) measure(`${id} as ${shape}, ${n} islands`, { preset: PRESETS[id], shape, islands: n });
const inv = Object.fromEntries(NUMBERS.map((v, i) => [v, [4, 6, 6, 6, 6, 6, 6, 6, 6, 4][i]]));
for (const n of [30, 38, 44]) console.log('deriveNumbers main56 ->', n, JSON.stringify(deriveNumbers(PRESETS.main56.numbers, n, inv)));
