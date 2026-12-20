import { TerrainIcon } from '../board/pieces';
import { islandRange } from '../engine';
import type { GameConfig, Players } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Segmented } from '../ui/Segmented';
import { Stepper } from '../ui/Stepper';
import { Switch } from '../ui/Switch';
import { MapKindDrawing } from './MapKindDrawing';
import { RerollButtons } from './RerollButtons';

const PLAYERS: Players[] = [3, 4, 5, 6];
const MAP_KINDS = [
  { value: 'mainland', key: 'mainland' },
  { value: 'islands', key: 'severalIslands' },
  { value: 'random', key: 'random' },
] as const satisfies readonly { value: GameConfig['mapKind']; key: string }[];

export function GameSettings() {
  const t = useT();
  const config = useAppStore((state) => state.config);
  const setConfig = useAppStore((state) => state.setConfig);
  const harbourTiles = useAppStore((state) => state.harbourTiles);
  const setHarbourTiles = useAppStore((state) => state.setHarbourTiles);
  const range = islandRange(config);
  const offersLarge = config.seafarers && config.players >= 5 && config.mapKind !== 'random';

  return (
    <section className="flex flex-col gap-3 py-4">
      <h2 className="sr-only">{t('controls.game')}</h2>
      <Segmented
        label={t('controls.players')}
        value={config.players}
        options={PLAYERS.map((n) => ({ value: n, label: n }))}
        onChange={(players) => setConfig({ players })}
      />
      <Switch
        label={t('controls.seafarers')}
        checked={config.seafarers}
        onChange={(seafarers) => setConfig({ seafarers })}
      />
      {config.seafarers && (
        <Segmented<GameConfig['mapKind']>
          label={t('controls.mapKind')}
          value={config.mapKind}
          options={MAP_KINDS.map(({ value, key }) => ({
            value,
            label: (
              <span className="flex h-full flex-col items-center gap-1 py-2 text-sm leading-tight">
                <MapKindDrawing kind={value} />
                {t(`controls.${key}`)}
              </span>
            ),
          }))}
          onChange={(mapKind) => setConfig({ mapKind })}
        />
      )}
      {offersLarge && (
        <Switch label={t('controls.large')} checked={config.large} onChange={(large) => setConfig({ large })} />
      )}
      {range && (
        <Stepper
          label={t('controls.islands')}
          icon={<TerrainIcon terrain="sea" size={24} />}
          value={config.islands}
          min={range.min}
          max={range.max}
          onChange={(islands) => setConfig({ islands })}
        />
      )}
      {config.seafarers && <Switch label={t('controls.harbourTiles')} checked={harbourTiles} onChange={setHarbourTiles} />}
      <RerollButtons />
    </section>
  );
}
