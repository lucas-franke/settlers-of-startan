import type { ReactNode } from 'react';
import { useT } from '../i18n';

export interface FetchRow {
  id: string;
  icon?: ReactNode;
  name: string;
  /** When the drawing already shows the name, it is only read out. */
  hideName?: boolean;
  count?: number;
  source?: string;
}

interface Props {
  rows: FetchRow[];
  /** Without ticks the rows are only for reading. */
  ticks?: ReadonlySet<string>;
  onToggle?: (id: string) => void;
  total?: boolean;
  /** Short rows fit side by side, which saves height. */
  twoColumns?: boolean;
}

export function FetchList({ rows, ticks, onToggle, total, twoColumns }: Props) {
  const t = useT();
  return (
    <div>
      {ticks && (
        <p className="mb-2 text-sm tabular-nums" aria-live="polite">
          {t('build.fetched', { done: rows.filter((row) => ticks.has(row.id)).length, all: rows.length })}
        </p>
      )}
      <ul className={twoColumns ? 'grid grid-cols-2 gap-2' : 'flex flex-col gap-2'}>
        {rows.map((row) => {
          const done = ticks?.has(row.id) ?? false;
          const Row = ticks ? 'label' : 'div';
          return (
            <li key={row.id} className={twoColumns ? 'flex flex-col' : undefined}>
              <Row
                className={`flex min-h-16 grow items-center gap-3 rounded-control border px-3 py-2 ${
                  done ? 'border-ink bg-line' : 'border-line bg-white'
                } ${ticks ? 'cursor-pointer' : ''}`}
              >
                {ticks && (
                  <input type="checkbox" className="size-7 shrink-0 cursor-pointer accent-ink" checked={done} onChange={() => onToggle?.(row.id)} />
                )}
                {row.icon}
                <span className="min-w-0 flex-1">
                  <span className={row.hideName ? 'sr-only' : 'block text-lg font-semibold'}>{row.name}</span>
                  {row.source && <span className={`block ${row.hideName ? 'text-base' : 'text-sm'}`}>{row.source}</span>}
                </span>
                {row.count !== undefined && (
                  <span data-testid="count" className="min-w-10 text-right font-display text-xl font-bold tabular-nums">
                    {row.count}
                  </span>
                )}
              </Row>
            </li>
          );
        })}
      </ul>
      {total && (
        <p className="mt-2 flex items-baseline justify-between border-t-2 border-ink px-3 pt-2 text-lg font-bold">
          {t('build.total')}
          <span data-testid="total" className="font-display text-xl tabular-nums">
            {rows.reduce((sum, row) => sum + (row.count ?? 0), 0)}
          </span>
        </p>
      )}
    </div>
  );
}
