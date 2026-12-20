// Number tokens, harbour signs and the small icons built from the same drawings.
import { useId } from 'react';
import type { HarbourType, NumberToken, Terrain } from '../engine';
import { hexCorners, points } from './geometry';
import { Motif, TILE_FILL, TileArt } from './tiles';

export const TOKEN_RADIUS = 44;
export const HARBOUR_RADIUS = 40;

/** A token centred on (0, 0), for hexes of radius 100. */
export function Token({ value }: { value: NumberToken }) {
  const dots = 6 - Math.abs(7 - value);
  const colour = value === 6 || value === 8 ? 'var(--color-red)' : 'var(--color-ink)';
  return (
    <g fill={colour}>
      <circle r={TOKEN_RADIUS} fill="#fbf7ea" stroke="#12303b" strokeOpacity={0.45} strokeWidth={2.5} />
      <text y={11} textAnchor="middle" fontSize={52} fontWeight={700} style={{ fontFamily: 'var(--font-display)' }}>
        {value}
      </text>
      {Array.from({ length: dots }, (_, i) => (
        <circle key={i} cx={(i - (dots - 1) / 2) * 10} cy={26} r={4} />
      ))}
    </g>
  );
}

const Ship = () => (
  <g fill="var(--color-ink)">
    <path d="M-17 5H17L11 14H-11Z" />
    <path d="M-1-17V2H-14ZM2-13 13 2H2Z" />
  </g>
);

/** A harbour sign centred on (0, 0), for hexes of radius 100. */
export function HarbourSign({ type }: { type: HarbourType }) {
  return (
    <g>
      <circle r={HARBOUR_RADIUS} fill="#fbf7ea" stroke="var(--color-ink)" strokeWidth={3} />
      {type === 'any' ? (
        <g transform="translate(0 -15) scale(0.95)">
          <Ship />
        </g>
      ) : (
        <g transform="translate(0 -13)">
          <circle r={23} fill={TILE_FILL[type]} />
          <g transform="scale(0.82)">
            <Motif terrain={type} />
          </g>
        </g>
      )}
      <text
        y={32}
        textAnchor="middle"
        fontSize={type === 'any' ? 32 : 28}
        fontWeight={800}
        fill="var(--color-ink)"
        style={{ fontFamily: 'var(--font-sans)' }}
      >
        {type === 'any' ? '3:1' : '2:1'}
      </text>
    </g>
  );
}

const ICON_HEX = points({ x: 0, y: 0 }, hexCorners(48, 0));
const ART_HEX = points({ x: 0, y: 0 }, hexCorners(100, 0));

export function TerrainIcon({ terrain, size }: { terrain: Terrain; size: number }) {
  const clip = useId().replace(/[^\w-]/g, '');
  return (
    <svg aria-hidden width={size} height={size} viewBox="-50 -50 100 100" className="shrink-0">
      <polygon points={ICON_HEX} fill={TILE_FILL[terrain]} stroke="var(--color-ink)" strokeOpacity={0.6} strokeWidth={3} />
      {/* Small icons show one large motif; the full tile would turn to noise. */}
      {size >= 96 ? (
        <g transform="scale(0.48)">
          <clipPath id={clip}>
            <polygon points={ART_HEX} />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <TileArt terrain={terrain} />
          </g>
        </g>
      ) : (
        <g transform="scale(1.45)">
          <Motif terrain={terrain} />
        </g>
      )}
    </svg>
  );
}

export function TokenIcon({ value, size }: { value: NumberToken; size: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="-46 -46 92 92" className="shrink-0">
      <Token value={value} />
    </svg>
  );
}

export function HarbourIcon({ type, size }: { type: HarbourType; size: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="-44 -44 88 88" className="shrink-0">
      <HarbourSign type={type} />
    </svg>
  );
}
