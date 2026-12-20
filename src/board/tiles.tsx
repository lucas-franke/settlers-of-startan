// One upright drawing per terrain. A motif is centred on (0, 0) in a box of about 40 × 40;
// a tile places several of them in a ring and leaves the middle (radius 45 of 100) for the number token.
import type { ReactNode } from 'react';
import type { Terrain } from '../engine';

export const TILE_FILL: Record<Terrain, string> = {
  wood: 'var(--color-wood)',
  wool: 'var(--color-wool)',
  grain: 'var(--color-grain)',
  brick: 'var(--color-brick)',
  ore: 'var(--color-ore)',
  desert: 'var(--color-desert)',
  gold: 'var(--color-gold)',
  sea: 'var(--color-sea-tile)',
};

function At({ x, y, s = 1, children }: { x: number; y: number; s?: number; children: ReactNode }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>;
}

const Conifer = () => (
  <g>
    <rect x={-3} y={10} width={6} height={10} fill="#5b3a1f" />
    <path d="M0-21 11-4H5L15 13H-15L-5-4H-11Z" fill="#16401f" />
    <path d="M0-21 11-4H5L15 13H0Z" fill="#6aa76f" />
  </g>
);

const Sheep = () => (
  <g>
    <path d="M-9 8V17M-2 9V18M7 9V18M13 7V16" stroke="#2b2b2b" strokeWidth={3} strokeLinecap="round" />
    <g fill="#fbf9f0">
      <circle cx={-8} cy={1} r={9} />
      <circle cx={1} cy={-4} r={10} />
      <circle cx={10} cy={1} r={9} />
      <circle cx={2} cy={4} r={10} />
    </g>
    <ellipse cx={-15} cy={-4} rx={6.5} ry={7.5} fill="#2b2b2b" />
    <path d="M-20-9-24-12M-11-10-7-13" stroke="#2b2b2b" strokeWidth={3} strokeLinecap="round" />
  </g>
);

const Ear = () => (
  <g>
    <path d="M0 20V-6" stroke="#6e4d0c" strokeWidth={2.5} strokeLinecap="round" />
    <g fill="#fdeaa8" stroke="#7d570f" strokeWidth={1.2}>
      <ellipse cx={0} cy={-15} rx={3.2} ry={6.5} />
      {[-8, 0, 8].map((y) => (
        <g key={y}>
          <ellipse cx={-4.5} cy={y} rx={3.2} ry={6.5} transform={`rotate(-32 -4.5 ${y})`} />
          <ellipse cx={4.5} cy={y} rx={3.2} ry={6.5} transform={`rotate(32 4.5 ${y})`} />
        </g>
      ))}
    </g>
  </g>
);

const Sheaf = () => (
  <g>
    <At x={-11} y={3} s={0.85}>
      <Ear />
    </At>
    <At x={11} y={3} s={0.85}>
      <Ear />
    </At>
    <At x={0} y={-2}>
      <Ear />
    </At>
  </g>
);

const Bricks = () => (
  <g fill="#f0a27a" stroke="#5e1f0d" strokeWidth={2.2} strokeLinejoin="round">
    <path d="M-20 4H-1V15H-20ZM1 4H20V15H1ZM-10-7H9V4H-10Z" />
    <path d="M-6-17H13V-7H-6Z" />
  </g>
);

const Peak = () => (
  <g strokeLinejoin="round">
    <path d="M-22 16-2-18 8-3 13-9 24 16Z" fill="#c3cad6" />
    <path d="M-2-18 8-3 13-9 24 16H3L6 4Z" fill="#4c5567" />
    <path d="M-9-6-2-18 5-7 1-9-2-4-5-9Z" fill="#ffffff" />
  </g>
);

const Cactus = () => (
  <g fill="none" stroke="#4f7a3a" strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 18V-13" strokeWidth={8} />
    <path d="M0 4H-10V-6M0-1H10V-10" strokeWidth={6} />
    <path d="M-12 19H12" stroke="#a88b52" strokeWidth={3} />
  </g>
);

const Rock = () => (
  <g>
    <path d="M-15 10-9-4 2-9 13-2 16 10Z" fill="#fbf4df" stroke="#8d7343" strokeWidth={2} strokeLinejoin="round" />
    <path d="M2-9 5 1 16 10H6Z" fill="#cdb67f" />
  </g>
);

const Nuggets = () => (
  <g fill="#f7c948" stroke="#3b2108" strokeWidth={2} strokeLinejoin="round">
    <path d="M-18 8-13-3-3-4 2 6-5 13-14 13Z" />
    <path d="M1 3 5-9 15-10 19 1 12 8Z" />
    <path d="M-7-7-4-15 4-15 6-7 0-3Z" />
    <path d="M-12 2-8 0M8-4 12-5" stroke="#fff3bd" strokeLinecap="round" />
  </g>
);

const Wave = ({ colour = '#9fd5e6' }: { colour?: string } = {}) => (
  <path d="M-21 3q7-9 14 0t14 0 14 0" fill="none" stroke={colour} strokeWidth={4.5} strokeLinecap="round" />
);

/** The single large drawing used by icons and harbour signs. */
export function Motif({ terrain }: { terrain: Terrain }) {
  switch (terrain) {
    case 'wood':
      return <Conifer />;
    case 'wool':
      return <Sheep />;
    case 'grain':
      return <Sheaf />;
    case 'brick':
      return <Bricks />;
    case 'ore':
      return <Peak />;
    case 'desert':
      return <Cactus />;
    case 'gold':
      return <Nuggets />;
    case 'sea':
      return (
        <g>
          <At x={0} y={-7} s={0.9}>
            <Wave colour="#ffffff" />
          </At>
          <At x={0} y={7} s={0.9}>
            <Wave colour="#ffffff" />
          </At>
        </g>
      );
  }
}

const many = (Shape: () => ReactNode, places: [number, number, number?][]) =>
  places.map(([x, y, s]) => (
    <At key={`${x},${y}`} x={x} y={y} s={s}>
      <Shape />
    </At>
  ));

/** Everything drawn on top of the plain tile colour. Clip it to the hexagon. */
export function TileArt({ terrain }: { terrain: Terrain }) {
  switch (terrain) {
    case 'wood':
      return <>{many(Conifer, [[-27, -57, 0.95], [27, -57, 0.95], [0, -65, 1.05], [-64, -16, 0.9], [64, -16, 0.9], [-52, 28, 1], [52, 28, 1], [-21, 61, 1.05], [21, 61, 1.05]])}</>;
    case 'wool':
      return (
        <>
          <path d="M-100-22Q-55-55-5-42T100-40V100H-100Z" fill="#aed96c" />
          <path d="M-100 40Q-40 12 10 36T100 28V100H-100Z" fill="#83b545" />
          <path d="M-58 22l3-7 3 7M46-46l3-7 3 7M-10 74l3-7 3 7M60 8l3-7 3 7" fill="none" stroke="#4f7d26" strokeWidth={2.5} />
          <At x={-28} y={-57} s={1.1}>
            <Sheep />
          </At>
          <At x={30} y={58} s={1.1}>
            <g transform="scale(-1 1)">
              <Sheep />
            </g>
          </At>
        </>
      );
    case 'grain':
      return (
        <>
          <path d="M-100-46H100M-100 46H100" stroke="#d9a326" strokeWidth={22} />
          {many(Ear, [[-32, -54, 0.95], [-11, -64], [11, -64], [32, -54, 0.95], [-68, -4, 0.95], [-52, 10, 0.95], [52, 10, 0.95], [68, -4, 0.95], [-32, 56, 0.95], [-11, 63], [11, 63], [32, 56, 0.95]])}
        </>
      );
    case 'brick':
      return (
        <>
          <path d="M-100-38Q0-66 100-38V-100H-100Z" fill="#a2401f" />
          <path d="M-100-62Q0-84 100-62V-100H-100Z" fill="#873217" />
          <path d="M-100 34Q0 62 100 34V100H-100Z" fill="#d46d44" />
          <path d="M-100 62Q0 84 100 62V100H-100Z" fill="#a2401f" />
          <At x={0} y={-62} s={0.85}>
            <Bricks />
          </At>
          <At x={-22} y={60} s={0.95}>
            <Bricks />
          </At>
          <At x={28} y={62} s={0.8}>
            <Bricks />
          </At>
          <path d="M-72-8h20M-66 6h18M50-8h22M48 6h16" stroke="#8c3418" strokeWidth={5} strokeLinecap="round" />
        </>
      );
    case 'ore':
      return <>{many(Peak, [[-30, -54, 1], [28, -54, 1.05], [2, -63, 1.2], [-62, 4, 0.8], [62, 4, 0.8], [-24, 60, 1.1], [27, 62, 0.95]])}</>;
    case 'desert':
      return (
        <>
          <path d="M-100-42Q-45-70 0-48T100-52V-100H-100Z" fill="#f2e5bd" />
          <path d="M-100 34Q-45 8 5 40T100 30V100H-100Z" fill="#d3bb80" />
          <path d="M-70 62Q-35 46 5 62T75 56" fill="none" stroke="#b89b5e" strokeWidth={4} strokeLinecap="round" />
          <At x={-44} y={-30} s={1.35}>
            <Cactus />
          </At>
          <At x={36} y={52} s={1.1}>
            <Rock />
          </At>
        </>
      );
    case 'gold':
      return (
        <>
          <path d="M-58-100C-20-62-74-28-62 6S-12 44 4 68 8 92 30 100" fill="none" stroke="#4f2e0f" strokeWidth={48} />
          <path d="M-58-100C-20-62-74-28-62 6S-12 44 4 68 8 92 30 100" fill="none" stroke="#c9ebf2" strokeWidth={28} />
          <path d="M-50-70q-8 14-12 22M-58 16q10 14 22 22M-4 60l10 14" fill="none" stroke="#6fb8cc" strokeWidth={4} strokeLinecap="round" />
          <At x={28} y={-58} s={1.15}>
            <Nuggets />
          </At>
          <At x={62} y={10} s={0.85}>
            <Nuggets />
          </At>
          <At x={-36} y={52} s={0.95}>
            <Nuggets />
          </At>
          <At x={36} y={55}>
            <Nuggets />
          </At>
        </>
      );
    case 'sea':
      return <>{many(Wave, [[-18, -50], [30, 8, 0.9], [-24, 46]])}</>;
  }
}
