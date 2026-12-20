import { useId } from 'react';
import type { Frame as FrameData, FrameJoint, RectFrame } from '../engine';
import { boundingBox, hexCorners, points, rotate, toPixel, type Point, type Turn } from './geometry';
import { TILE_FILL } from './tiles';

/** The corners that the frame reaches to, for fitting it into the view. */
export function frameOutline(frame: FrameData, radius: number, turn: Turn): Point[] {
  if (frame.kind === 'rect') {
    const { minU, maxU, minV, maxV } = frame.bounds;
    return [toPixel(minU, minV, radius, turn), toPixel(maxU, maxV, radius, turn)];
  }
  const corners = hexCorners(radius, turn);
  return frame.hexes.flatMap(({ line, pos }) => {
    const centre = toPixel(pos, 3 * line, radius, turn);
    return corners.map((c) => ({ x: centre.x + c.x, y: centre.y + c.y }));
  });
}

/** Which way is out of the rectangle, and which way the side runs, before turning. */
const SIDES: Record<FrameJoint['side'], { out: Point; along: Point }> = {
  top: { out: { x: 0, y: -1 }, along: { x: 1, y: 0 } },
  bottom: { out: { x: 0, y: 1 }, along: { x: 1, y: 0 } },
  left: { out: { x: -1, y: 0 }, along: { x: 0, y: 1 } },
  right: { out: { x: 1, y: 0 }, along: { x: 0, y: 1 } },
};

const LETTER_FILL = { yellow: 'var(--color-sun)', red: 'var(--color-red)' };

/** The two letters of a joint, just outside the frame, one on each side of the seam. */
function Letters({ joint, radius, turn, size }: { joint: FrameJoint; radius: number; turn: Turn; size: number }) {
  const at = toPixel(joint.at.u, joint.at.v, radius, turn);
  const out = rotate(SIDES[joint.side].out, turn);
  const along = rotate(SIDES[joint.side].along, turn);
  return joint.letters.map((letter, i) => {
    const shift = (i === 0 ? -1 : 1) * (size + 3);
    const x = at.x + out.x * (size + 8) + along.x * shift;
    const y = at.y + out.y * (size + 8) + along.y * shift;
    return (
      <g key={i} data-letter={letter} transform={`translate(${x} ${y})`}>
        <circle r={size} fill={LETTER_FILL[joint.colour]} />
        <text
          y={size * 0.52}
          textAnchor="middle"
          fontSize={size * 1.5}
          fontWeight={800}
          fill={joint.colour === 'red' ? '#ffffff' : 'var(--color-ink)'}
          style={{ fontFamily: 'var(--font-sans)' }}
        >
          {letter}
        </text>
      </g>
    );
  });
}

/** The first edition's rectangle: printed sea around the map, seams between the pieces and their letters. */
function Rectangle({ frame, radius, turn, letterRadius }: { frame: RectFrame; radius: number; turn: Turn; letterRadius: number }) {
  const edge = boundingBox(frameOutline(frame, radius, turn));
  const corners = hexCorners(radius, turn);

  const clip = useId().replace(/[^\w-]/g, '');
  return (
    <>
      <clipPath id={clip}>
        <rect {...edge} />
      </clipPath>
      <rect {...edge} fill="#185a73" />
      <g clipPath={`url(#${clip})`} fill="none" stroke="#3d87a3" strokeWidth={3}>
        {frame.seaHexes.map(({ line, pos }) => (
          <polygon key={`${line},${pos}`} points={points(toPixel(pos, 3 * line, radius, turn), corners)} />
        ))}
      </g>
      <rect {...edge} fill="none" stroke="#e6c88f" strokeWidth={10} />
      {frame.joints.map((joint) => {
        const from = toPixel(joint.at.u, joint.at.v, radius, turn);
        const to = toPixel(joint.inner.u, joint.inner.v, radius, turn);
        const key = `${joint.side}-${joint.at.u},${joint.at.v}`;
        return (
          <g key={key} data-joint={joint.letters.join('|')}>
            <path d={`M${from.x} ${from.y}L${to.x} ${to.y}`} stroke="#e6c88f" strokeWidth={9} strokeLinecap="round" />
            <Letters joint={joint} radius={radius} turn={turn} size={letterRadius} />
          </g>
        );
      })}
    </>
  );
}

export function Frame({ frame, radius, turn, letterRadius }: { frame: FrameData; radius: number; turn: Turn; letterRadius: number }) {
  if (frame.kind === 'rect') return <Rectangle frame={frame} radius={radius} turn={turn} letterRadius={letterRadius} />;
  // The base game has no frame: loose sea tiles lie around the island.
  const corners = hexCorners(radius, turn);
  return frame.hexes.map(({ line, pos }) => (
    <polygon
      key={`${line},${pos}`}
      data-ring
      points={points(toPixel(pos, 3 * line, radius, turn), corners)}
      fill={TILE_FILL.sea}
      stroke="#7cc3d9"
      strokeWidth={2.5}
    />
  ));
}
