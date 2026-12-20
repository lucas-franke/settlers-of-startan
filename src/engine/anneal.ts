import type { Random } from './rng';

export interface Annealed<T> { state: T[]; cost: number }

/** Simulated annealing by swapping two positions. Counts never change, so the piece list always stays exact. */
export function anneal<T>(
  state: T[], positions: number[], cost: (s: T[]) => number, random: Random, iterations: number, t0: number,
): Annealed<T> {
  let current = cost(state);
  let best = current;
  let bestState = state.slice();
  const swap = (i: number, j: number) => { [state[i], state[j]] = [state[j], state[i]]; };
  for (let k = 0; k < iterations && best > 1e-9; k++) {
    const temperature = t0 * (1 - k / iterations) + 0.02;
    const i = positions[Math.floor(random() * positions.length)];
    const j = positions[Math.floor(random() * positions.length)];
    if (state[i] === state[j]) continue;
    swap(i, j);
    const next = cost(state);
    if (next <= current || random() < Math.exp((current - next) / temperature)) {
      current = next;
      if (next < best) {
        best = next;
        bestState = state.slice();
      }
    } else swap(i, j);
  }
  return { state: bestState, cost: best };
}
