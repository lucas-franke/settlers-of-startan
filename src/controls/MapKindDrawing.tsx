import type { GameConfig } from '../engine';

// Tiny island shapes on a hex grid: [column, row], odd rows shifted by half a hex.
const SHAPES: Record<GameConfig['mapKind'], [number, number][]> = {
  mainland: [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2], [5, 0], [5, 2]],
  islands: [[0, 0], [1, 0], [4, 0], [5, 0], [0, 2], [1, 2], [4, 2], [5, 2]],
  random: [[0, 0], [3, 0], [4, 0], [1, 1], [5, 1], [3, 2], [0, 2]],
};

export function MapKindDrawing({ kind }: { kind: GameConfig['mapKind'] }) {
  return (
    <svg aria-hidden viewBox="-5 -6 67 30" width="56" height="25" fill="currentColor">
      {SHAPES[kind].map(([column, row]) => {
        const x = column * 10 + (row % 2) * 5;
        const y = row * 8.7;
        return <path key={`${column}-${row}`} d={`M${x} ${y - 5.2}l4.5 2.6v5.2l-4.5 2.6l-4.5-2.6v-5.2z`} />;
      })}
    </svg>
  );
}
