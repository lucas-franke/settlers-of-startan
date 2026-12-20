// What to fetch for the map on screen, always in view next to it.
import type { ReactNode } from 'react';
import { HarbourIcon, TerrainIcon, TokenIcon } from '../board/pieces';
import { boxesInPlay, isBigPreset, pieceList, type Terrain } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';

function Group({ title, total, children }: { title: string; total?: number; children: ReactNode }) {
  const t = useT();
  return (
    <div className="border-t border-line pt-1">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h3>{title}</h3>
        {total !== undefined && (
          <p className="text-sm tabular-nums">
            {t('controls.needTotal')} <span data-testid="need-total" className="text-base font-bold">{total}</span>
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

const sum = (rows: { total: number }[]) => rows.reduce((all, row) => all + row.total, 0);

/** One thing to fetch per line: picture, name and how many, the counts in one column. */
function Row({ icon, name, count, note }: { icon?: ReactNode; name: string; count: number; note?: ReactNode }) {
  return (
    <li className="flex min-h-11 items-center gap-3 border-t border-line/60 py-1 first:border-t-0">
      <span className="flex w-9 shrink-0 justify-center">{icon}</span>
      <span className="min-w-0 flex-1">
        {name}
        {note}
      </span>
      <span className="font-display text-lg font-bold tabular-nums">{count}×</span>
    </li>
  );
}

export function PieceSummary({ className = '' }: { className?: string }) {
  const t = useT();
  const board = useAppStore((state) => state.board);
  const useHarbourTiles = useAppStore((state) => state.harbourTiles);
  const { terrain, numbers, harbours, harbourTiles, frame } = pieceList(board, { useHarbourTiles });
  const onTiles = sum(harbourTiles);
  const inPlay = boxesInPlay(isBigPreset(board.presetId) ? 5 : 3, board.shape !== 'none');
  // Sea is what is left over, so it comes last.
  const tiles = [...terrain].sort((a, b) => Number(a.kind === 'sea') - Number(b.kind === 'sea'));
  const name = (kind: Terrain) => t(`common.${kind}`);

  const framePieces: [string, number][] =
    frame.kind === 'ring'
      ? [[t('controls.seaWithHarbour'), frame.seaWithHarbour], [t('controls.seaPlain'), frame.seaPlain]]
      : [[t('controls.edgePieces'), frame.lettered], [t('controls.xShort'), frame.xShort], [t('controls.xLong'), frame.xLong]];

  return (
    <section aria-labelledby="need-title" className={`flex flex-col gap-3 ${className}`}>
      <h2 id="need-title" className="text-lg">{t('controls.needTitle')}</h2>
      <Group title={t('controls.needTiles')} total={sum(terrain) + onTiles}>
        <ul>
          {tiles.map((row) => (
            <Row
              key={row.kind}
              icon={<TerrainIcon terrain={row.kind} size={32} />}
              name={name(row.kind)}
              count={row.total}
              // Only tiles from a box that would otherwise stay on the shelf are worth a word.
              note={row.from.filter((from) => !inPlay.includes(from.box)).map((from) => (
                <span key={from.box} className="block text-sm">
                  {t('controls.needFrom', { n: from.count, box: t(`common.box.${from.box}`) })}
                </span>
              ))}
            />
          ))}
          {onTiles > 0 && (
            <Row icon={<TerrainIcon terrain="sea" size={32} />} name={t('controls.seaWithHarbour')} count={onTiles} />
          )}
        </ul>
      </Group>
      <Group title={t('controls.needNumbers')} total={sum(numbers)}>
        <ul>
          {numbers.map((row) => (
            <Row key={row.kind} icon={<TokenIcon value={row.kind} size={36} />} name={t('controls.numberToken', { n: row.kind })} count={row.total} />
          ))}
        </ul>
      </Group>
      <Group title={t('controls.needHarbours')} total={sum(harbours) + onTiles}>
        {[
          { key: 'tiles', title: t('controls.asTiles'), rows: harbourTiles },
          { key: 'loose', title: onTiles > 0 ? t('controls.asPieces') : null, rows: harbours },
        ].filter(({ rows }) => rows.length > 0).map(({ key, title, rows }) => (
          <div key={key} className="pt-1">
            {title && <p className="text-sm font-semibold">{title}</p>}
            <ul>
              {rows.map((row) => (
                <Row
                  key={row.kind}
                  icon={<HarbourIcon type={row.kind} size={36} />}
                  name={row.kind === 'any' ? t('common.harbourAny') : name(row.kind)}
                  count={row.total}
                />
              ))}
            </ul>
          </div>
        ))}
      </Group>
      <Group title={t(frame.kind === 'ring' ? 'controls.needSeaRing' : 'controls.needFrame')}>
        <ul>
          {framePieces.filter(([, count]) => count > 0).map(([label, count]) => (
            <Row key={label} name={label} count={count} />
          ))}
        </ul>
      </Group>
    </section>
  );
}
