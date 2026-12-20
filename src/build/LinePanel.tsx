import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { HarbourIcon, TerrainIcon, TokenIcon } from '../board/pieces';
import { harbourTileCells, type Board } from '../engine';
import { useT } from '../i18n';
import { Button } from '../ui/Button';

interface Props {
  board: Board;
  harbourTiles: boolean;
  kind: 'terrain' | 'numbers';
  /** Cells of the line in laying order. */
  cells: number[];
  index: number;
  count: number;
  /** Lines are columns when the board is seen `flat`. */
  flat: boolean;
  onChange: (index: number | null) => void;
}

export function LinePanel({ board, harbourTiles, kind, cells, index, count, flat, onChange }: Props) {
  const t = useT();
  // Sea cells that take a harbour tile instead of plain sea.
  const tileAt = new Map(harbourTiles ? [...harbourTileCells(board)].map(([i, cell]) => [cell, board.harbours[i].type]) : []);
  const step = (by: number) => onChange(Math.min(count - 1, Math.max(0, index + by)));
  return (
    <section className="rounded-control bg-white p-2 text-ink">
      <div className="flex items-center gap-2">
        <Button variant="icon" className="aria-disabled:opacity-40" aria-disabled={index === 0} aria-label={t(flat ? 'build.previousColumn' : 'build.previousRow')} onClick={() => step(-1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <p className="min-w-0 flex-1 text-center" aria-live="polite">
          <span className="block text-lg font-bold tabular-nums">{t(flat ? 'build.column' : 'build.row', { n: index + 1, count })}</span>
          <span className="block text-sm">{t(flat ? 'build.topToBottom' : 'build.leftToRight')}</span>
        </p>
        <Button variant="icon" className="aria-disabled:opacity-40" aria-disabled={index === count - 1} aria-label={t(flat ? 'build.nextColumn' : 'build.nextRow')} onClick={() => step(1)}>
          <ChevronRight aria-hidden />
        </Button>
        <Button variant="icon" aria-label={t('build.wholeBoard')} onClick={() => onChange(null)}>
          <X aria-hidden />
        </Button>
      </div>
      <ol className="mt-2 flex flex-wrap justify-center gap-1">
        {cells.map((cell) => {
          const terrain = board.terrain[cell];
          const value = board.numbers[cell];
          const harbour = tileAt.get(cell);
          return (
            <li key={cell} className="flex min-w-16 flex-col items-center justify-center gap-1 rounded-control border border-line p-1 text-sm">
              {kind === 'terrain' && harbour ? (
                <>
                  <HarbourIcon type={harbour} size={32} />
                  {t('build.harbourTile')}
                </>
              ) : kind === 'terrain' ? (
                <>
                  <TerrainIcon terrain={terrain} size={32} />
                  {t(`common.${terrain}`)}
                </>
              ) : value ? (
                <>
                  <TokenIcon value={value} size={40} />
                  <span className="sr-only">{value}</span>
                </>
              ) : (
                <>
                  <span aria-hidden className="grid size-10 place-items-center text-lg">–</span>
                  <span className="sr-only">{t('build.noNumber')}</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
