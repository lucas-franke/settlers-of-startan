import { TerrainIcon } from '../board/pieces';
import { resourceStats } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';

export function Balance() {
  const t = useT();
  const board = useAppStore((state) => state.board);
  const stats = resourceStats(board);
  const most = Math.max(1, ...stats.map((s) => s.pips));

  return (
    <div>
      <p className="mb-2 text-sm">{t('controls.balanceIntro')}</p>
      <div aria-hidden className="mb-1 flex justify-end gap-3 text-sm">
        <span className="w-12 text-right">{t('controls.tilesCount')}</span>
        <span className="w-14 text-right">{t('controls.dotsCount')}</span>
      </div>
      <ul className="flex flex-col gap-2">
        {stats.map(({ resource, tiles, pips }) => (
          <li key={resource}>
            <span className="sr-only">
              {t('controls.balanceRow', { resource: t(`common.${resource}`), tiles, pips })}
            </span>
            <div aria-hidden>
              <div className="flex items-center gap-3">
                <span className="flex flex-1 items-center gap-2">
                  <TerrainIcon terrain={resource} size={24} />
                  {t(`common.${resource}`)}
                </span>
                <span className="w-12 text-right tabular-nums">{tiles}</span>
                <span className="w-14 text-right font-bold tabular-nums">{pips}</span>
              </div>
              <div className="mt-1 h-2">
                <div
                  className="h-full rounded-full border border-ink/40"
                  style={{ width: `${(pips / most) * 100}%`, background: `var(--color-${resource})` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
