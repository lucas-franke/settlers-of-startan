import { TerrainIcon } from '../board/pieces';
import { seaRange, switchedOff, terrainLimits, wantedTerrain } from '../engine';
import { useT } from '../i18n';
import { LAND } from '../state/config';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';
import { Stepper } from '../ui/Stepper';

export function TilesEditor() {
  const t = useT();
  const config = useAppStore((state) => state.config);
  const setConfig = useAppStore((state) => state.setConfig);
  const counts = wantedTerrain(config);

  if (!config.seafarers) {
    return (
      <ul>
        {LAND.filter((terrain) => counts[terrain] > 0).map((terrain) => (
          <li key={terrain} className="flex min-h-9 items-center gap-2">
            <TerrainIcon terrain={terrain} size={24} />
            <span className="flex-1">{t(`common.${terrain}`)}</span>
            <span className="text-lg font-bold tabular-nums">{counts[terrain]}</span>
          </li>
        ))}
      </ul>
    );
  }

  const limits = terrainLimits(config);
  const sea = seaRange(config);

  return (
    <div className="flex flex-col gap-1">
      {LAND.map((terrain) => {
        const value = counts[terrain];
        return (
          <Stepper
            key={terrain}
            label={t(`common.${terrain}`)}
            icon={<TerrainIcon terrain={terrain} size={24} />}
            value={value}
            // Sea takes up the difference, so its limits bound every other stepper.
            min={Math.max(0, value - (sea.max - counts.sea))}
            max={switchedOff(config, terrain) ? 0 : Math.min(limits[terrain], value + (counts.sea - sea.min))}
            onChange={(next) => setConfig({ terrainOverride: { ...config.terrainOverride, [terrain]: next } })}
          />
        );
      })}
      <div className="flex min-h-11 items-center gap-2 border-t border-line pt-1">
        <TerrainIcon terrain="sea" size={24} />
        <span className="flex-1">
          {t('common.sea')}
          <span className="block text-sm">{t('controls.seaRest')}</span>
        </span>
        {/* Lined up with the numbers of the steppers above. */}
        <span data-testid="sea-count" className="mr-12 w-10 text-center text-lg font-bold tabular-nums">
          {counts.sea}
        </span>
      </div>
      {config.terrainOverride && (
        <Button className="mt-2" onClick={() => setConfig({ terrainOverride: null })}>
          {t('controls.officialCounts')}
        </Button>
      )}
    </div>
  );
}
