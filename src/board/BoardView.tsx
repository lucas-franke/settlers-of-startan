import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PRESETS, frameFor, getTopology, harbourTileCells } from '../engine';
import type { Board, Terrain, Topology } from '../engine';
import { useT, type Translate } from '../i18n';
import { Frame, frameOutline } from './Frame';
import { bookTurn, boundingBox, cellCentre, harbourPlace, hexCorners, points, type Turn } from './geometry';
import { HarbourSign, Token } from './pieces';
import { TILE_FILL, TileArt } from './tiles';

export interface BoardViewProps {
  board: Board;
  /** Quarter turns away from the way the rulebook shows the map. */
  turns?: number;
  /** Marks the harbours that are laid as sea tiles. */
  harbourTiles?: boolean;
  emphasis?: 'all' | 'frame' | 'terrain' | 'numbers' | 'harbours';
  highlight?: number[];
  selected?: number | null;
  dimmed?: number[];                                // cells veiled, to draw the eye to the others
  onCellClick?: (cell: number) => void;
  animateKey?: string | number;
}

const R = 100;
/** Radius of the letter badges at the joints, in board units, and the pixels it should at least have. */
const LETTER_RADIUS = 34;
/** Two badges still fit between the seams of the narrow X piece. */
const MAX_LETTER_RADIUS = 41;
const MIN_LETTER_RADIUS_PX = 9;
/** Pixel height wanted for the text on harbour signs. */
const MIN_SIGN_TEXT = 11;
const TERRAIN_IDS: Terrain[] = ['wood', 'wool', 'grain', 'brick', 'ore', 'desert', 'gold', 'sea'];

// Laying animation, in seconds: tiles line by line, then all numbers, then the harbours.
const TILE_TIME = 0.16;
const LAY_TIME = 0.6;
const FADE_TIME = 0.15;
const TOTAL_TIME = LAY_TIME + 2 * FADE_TIME;

function useElementSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  // Measured before the first paint, so signs and letters do not change size right after it.
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    setSize({ width: element.clientWidth, height: element.clientHeight });
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** Plays once per change of `animateKey`. A change during the animation shows the new board at once. */
function useLaying(animateKey: BoardViewProps['animateKey']) {
  const [state, setState] = useState({ key: animateKey, run: 0, playing: false });
  if (state.key !== animateKey) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setState({ key: animateKey, run: state.run + 1, playing: !state.playing && !reduced });
  }
  useEffect(() => {
    if (!state.playing) return;
    const timer = setTimeout(() => setState((s) => ({ ...s, playing: false })), TOTAL_TIME * 1000);
    return () => clearTimeout(timer);
  }, [state.playing, state.run]);
  return state;
}

interface AppearProps { playing: boolean; delay: number; duration: number; scale?: boolean; children: ReactNode }

/**
 * CSS animations (keyframes in styles.css): they run off the main thread's React work, so the
 * largest map still lays smoothly on slow tablets. Scaling happens around the local origin, the tile centre.
 */
function Appear({ playing, delay, duration, scale, children }: AppearProps) {
  const style = playing ? { animation: `${scale ? 'lay-tile' : 'lay-fade'} ${duration}s ease-out ${delay}s both` } : undefined;
  return <g style={style}>{children}</g>;
}

function countIslands(topology: Topology, terrain: Terrain[]): number {
  const seen = new Set<number>();
  let islands = 0;
  terrain.forEach((kind, start) => {
    if (kind === 'sea' || seen.has(start)) return;
    islands++;
    const open = [start];
    seen.add(start);
    for (let cell = open.pop(); cell !== undefined; cell = open.pop()) {
      for (const next of topology.neighbours[cell]) {
        if (next >= 0 && terrain[next] !== 'sea' && !seen.has(next)) {
          seen.add(next);
          open.push(next);
        }
      }
    }
  });
  return islands;
}

function cellLabel(t: Translate, board: Board, topology: Topology, cell: number): string {
  const number = board.numbers[cell];
  const vars = { terrain: t(`common.${board.terrain[cell]}`), line: topology.cells[cell].line + 1 };
  return number === null ? t('board.cellPlain', vars) : t('board.cell', { ...vars, number });
}

export function BoardView({ board, turns = 0, harbourTiles = false, emphasis = 'all', highlight = [], selected, dimmed = [], onCellClick, animateKey }: BoardViewProps) {
  const t = useT();
  const id = useId().replace(/[^\w-]/g, '');
  const [ref, size] = useElementSize();
  const { run, playing } = useLaying(animateKey);

  const topology = getTopology(board.presetId);
  const frame = frameFor(board.presetId);
  const turn = ((bookTurn(board.presetId) + turns) % 4) as Turn;

  // Small boards (large maps on a phone) get larger harbour signs and letters, so they stay legible.
  const outline = frameOutline(frame, R, turn);
  // Room for the letters outside the rectangle; the ring of the base game has none.
  const margin = (radius: number) => (frame.kind === 'rect' ? 2 * radius + 14 : 8);
  const fitted = boundingBox(outline, margin(LETTER_RADIUS));
  const pixelsPerUnit = Math.min(size.width / fitted.width, size.height / fitted.height);
  const signScale = pixelsPerUnit > 0 ? Math.min(1.4, Math.max(1, MIN_SIGN_TEXT / (28 * pixelsPerUnit))) : 1;
  const letterRadius = pixelsPerUnit > 0 ? Math.min(MAX_LETTER_RADIUS, Math.max(LETTER_RADIUS, MIN_LETTER_RADIUS_PX / pixelsPerUnit)) : LETTER_RADIUS;
  const box = boundingBox(outline, margin(letterRadius));
  const corners = hexCorners(R, turn);
  const centres = topology.cells.map((cell) => cellCentre(cell, R, turn));
  const hex = (cell: number, scale = 1) => points(centres[cell], scale === 1 ? corners : corners.map((c) => ({ x: c.x * scale, y: c.y * scale })));
  const flatHex = points({ x: 0, y: 0 }, corners);
  const land = board.terrain.flatMap((kind, cell) => (kind === 'sea' ? [] : [cell]));
  // The selected tile is drawn last so that it can lie on top of its neighbours.
  const order = topology.cells.map((_, cell) => cell).sort((a, b) => Number(a === selected) - Number(b === selected));
  const raised = (cell: number) => (cell === selected ? 'translate(0 -7) scale(1.05)' : undefined);
  const lineStep = (LAY_TIME - TILE_TIME) / Math.max(1, PRESETS[board.presetId].lines.length - 1);
  const faded = (layer: BoardViewProps['emphasis']) => (emphasis === 'all' || emphasis === layer ? 1 : 0.25);
  // In the base game the harbours are printed on the sea tiles around the island, so they show with the frame.
  const harboursOnFrame = emphasis === 'frame' && board.shape === 'none';

  const islands = countIslands(topology, board.terrain);
  const summary = t(islands === 1 ? 'board.summaryOne' : 'board.summary', { islands, harbours: board.harbours.length });

  const onKey = (event: KeyboardEvent, cell: number) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onCellClick?.(cell);
  };

  return (
    <div ref={ref} className="relative size-full">
      <svg
        className="absolute inset-0 size-full select-none"
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
        data-turn={turn * 90}
        role={onCellClick ? 'group' : 'img'}
        aria-label={summary}
      >
        <defs>
          <clipPath id={`${id}-clip`}>
            <polygon points={flatHex} />
          </clipPath>
          {TERRAIN_IDS.map((terrain) => (
            <symbol key={terrain} id={`${id}-${terrain}`} viewBox="-100 -100 200 200" overflow="visible">
              <TileArt terrain={terrain} />
            </symbol>
          ))}
          <filter id={`${id}-shadow`} filterUnits="userSpaceOnUse" x={box.x} y={box.y} width={box.width} height={box.height}>
            <feGaussianBlur stdDeviation={7} />
          </filter>
        </defs>

        <g data-layer="frame" opacity={faded('frame')}>
          <Frame frame={frame} radius={R} turn={turn} letterRadius={letterRadius} />
        </g>

        <g data-layer="terrain" opacity={faded('terrain')}>
          {/* Sea tiles first and flat, then one shared shadow, then the land. */}
          {(['sea', 'land'] as const).map((pass) => (
            <g key={pass}>
              {/* The shadow comes late, so that it does not show before the tiles that cast it. */}
              {pass === 'land' && (
                <Appear key={run} playing={playing} delay={LAY_TIME - TILE_TIME} duration={TILE_TIME}>
                  <g filter={`url(#${id}-shadow)`} fill="#06222e" opacity={0.5} transform="translate(3 11)">
                    {land.map((cell) => (
                      <polygon key={cell} points={hex(cell)} />
                    ))}
                  </g>
                </Appear>
              )}
              {order.map((cell) => {
                const terrain = board.terrain[cell];
                if ((terrain === 'sea') !== (pass === 'sea')) return null;
                const { x, y } = centres[cell];
                return (
                  <g key={cell} data-tile={terrain} transform={`translate(${x} ${y}) ${raised(cell) ?? ''}`}>
                    <Appear key={run} playing={playing} delay={topology.cells[cell].line * lineStep} duration={TILE_TIME} scale>
                      <g clipPath={`url(#${id}-clip)`}>
                        <polygon points={flatHex} fill={TILE_FILL[terrain]} />
                        <use href={`#${id}-${terrain}`} x={-100} y={-100} width={200} height={200} />
                      </g>
                      {terrain === 'sea' ? (
                        <polygon points={flatHex} fill="none" stroke="#7cc3d9" strokeWidth={2.5} />
                      ) : (
                        <polygon points={points({ x: 0, y: 0 }, corners.map((c) => ({ x: c.x * 0.97, y: c.y * 0.97 })))} fill="none" stroke="#f6efd9" strokeWidth={5} strokeLinejoin="round" />
                      )}
                    </Appear>
                  </g>
                );
              })}
            </g>
          ))}
        </g>

        <g data-layer="harbours" opacity={harboursOnFrame ? 1 : faded('harbours')}>
          <Appear key={run} playing={playing} delay={LAY_TIME + FADE_TIME} duration={FADE_TIME}>
            {harbourTiles &&
              [...harbourTileCells(board).values()].map((cell) => (
                <polygon key={cell} data-harbour-tile={cell} points={hex(cell, 0.9)} fill="none" stroke="#f6efd9" strokeWidth={7} strokeDasharray="18 12" />
              ))}
            {board.harbours.map((harbour) => {
              const { sign, ends } = harbourPlace(topology, harbour.cell, harbour.dir, R, turn);
              const jetties = ends.map((end) => `M${sign.x} ${sign.y}L${end.x} ${end.y}`).join('');
              return (
                <g key={`${harbour.cell}-${harbour.dir}`} data-harbour={harbour.type}>
                  <path d={jetties} stroke="#5b3a1f" strokeWidth={14} strokeLinecap="round" />
                  <path d={jetties} stroke="#e6c88f" strokeWidth={8} strokeLinecap="round" />
                  <g transform={`translate(${sign.x} ${sign.y}) scale(${signScale})`}>
                    <HarbourSign type={harbour.type} />
                  </g>
                </g>
              );
            })}
          </Appear>
        </g>

        <g data-layer="numbers" opacity={faded('numbers')}>
          <Appear key={run} playing={playing} delay={LAY_TIME} duration={FADE_TIME}>
            {order.map((cell) => {
              const value = board.numbers[cell];
              if (value === null) return null;
              return (
                <g key={cell} data-token={value} transform={`translate(${centres[cell].x} ${centres[cell].y}) ${raised(cell) ?? ''}`}>
                  <Token value={value} />
                </g>
              );
            })}
          </Appear>
        </g>

        {dimmed.map((cell) => (
          <polygon key={cell} data-dim={cell} points={hex(cell)} fill="var(--color-sea)" opacity={0.75} pointerEvents="none" />
        ))}

        <g fill="none" strokeLinejoin="round" pointerEvents="none">
          {highlight.map((cell) => (
            <g key={cell} data-highlight={cell}>
              <polygon points={hex(cell, 0.9)} stroke="#ffffff" strokeWidth={16} />
              <polygon points={hex(cell, 0.9)} stroke="var(--color-red)" strokeWidth={10} />
            </g>
          ))}
          {selected != null && (
            <g data-selected={selected} transform="translate(0 -7)">
              <polygon points={hex(selected, 1.02)} stroke="var(--color-ink)" strokeWidth={18} />
              <polygon points={hex(selected, 1.02)} stroke="var(--color-sun)" strokeWidth={11} />
            </g>
          )}
        </g>

        {onCellClick &&
          land.map((cell) => (
            <g
              key={cell}
              role="button"
              tabIndex={0}
              aria-label={cellLabel(t, board, topology, cell)}
              aria-pressed={selected === undefined ? undefined : selected === cell}
              className="group cursor-pointer outline-none"
              onClick={() => onCellClick(cell)}
              onKeyDown={(event) => onKey(event, cell)}
            >
              <polygon points={hex(cell)} fill="transparent" />
              <g className="opacity-0 group-focus-visible:opacity-100" fill="none" strokeLinejoin="round">
                <polygon points={hex(cell, 0.88)} stroke="#ffffff" strokeWidth={16} />
                <polygon points={hex(cell, 0.88)} stroke="var(--color-ink)" strokeWidth={8} />
              </g>
            </g>
          ))}
      </svg>
    </div>
  );
}
