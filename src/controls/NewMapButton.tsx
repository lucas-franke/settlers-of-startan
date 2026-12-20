import { createContext, useContext, useRef } from 'react';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';

/** Lets the drawer close itself once a new map is asked for, so the map can be seen. */
export const CloseTrayContext = createContext<() => void>(() => {});

function Die({ x, y, dots }: { x: number; y: number; dots: [number, number][] }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width="14" height="14" rx="3.5" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
      {dots.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.4" fill="currentColor" />
      ))}
    </g>
  );
}

export function NewMapButton({ className = '' }: { className?: string }) {
  const t = useT();
  const newMap = useAppStore((state) => state.newMap);
  const close = useContext(CloseTrayContext);
  const dice = useRef<SVGSVGElement>(null);

  const roll = () => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dice.current?.animate?.([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
        duration: 350,
        easing: 'ease-out',
      });
    }
    newMap();
    close();
  };

  return (
    <Button variant="primary" className={className} onClick={roll}>
      {t('common.newMap')}
      <svg ref={dice} aria-hidden viewBox="0 0 28 24" width="35" height="30" className="shrink-0">
        <Die x={1.5} y={1.5} dots={[[4, 4], [10, 10]]} />
        <Die x={12} y={8.5} dots={[[4, 4], [7, 7], [10, 10]]} />
      </svg>
    </Button>
  );
}
