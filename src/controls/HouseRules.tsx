import type { ReactNode } from 'react';
import { DEFAULT_RULES, hasSwitch, wantedTerrain } from '../engine';
import type { Rules } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';
import { Segmented, type SegmentedOption } from '../ui/Segmented';
import { Switch } from '../ui/Switch';

type Toggle = { [K in keyof Rules]: Rules[K] extends boolean ? K : never }[keyof Rules];

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-3 first:mt-0">
      <h3 className="mb-1">{title}</h3>
      <div className="flex flex-col gap-1">{children}</div>
    </div>
  );
}

function Choice<V extends string | number>({ label, value, options, onChange, help }: {
  label: string;
  value: V;
  options: SegmentedOption<V>[];
  onChange: (value: V) => void;
  help?: string;
}) {
  return (
    <div className="py-1">
      <Segmented label={label} value={value} options={options} onChange={onChange} />
      {help && <p className="mt-1 text-sm">{help}</p>}
    </div>
  );
}

export function HouseRules() {
  const t = useT();
  const config = useAppStore((state) => state.config);
  const setConfig = useAppStore((state) => state.setConfig);
  const setRule = useAppStore((state) => state.setRule);
  const resetRules = useAppStore((state) => state.resetRules);
  const { rules, seafarers } = config;

  const toggle = (rule: Toggle) => (
    <Switch label={t(`controls.${rule}`)} checked={rules[rule]} onChange={(on) => setRule(rule, on)} />
  );

  const hasGold = seafarers && wantedTerrain(config).gold > 0;
  const goldSwitch = hasSwitch(config, 'gold');
  const desertStays = !config.withDesert && wantedTerrain(config).desert > 0;
  const changed = (Object.keys(DEFAULT_RULES) as (keyof Rules)[]).some((key) => rules[key] !== DEFAULT_RULES[key]);

  return (
    <div>
      <Group title={t('controls.numbersGroup')}>
        {toggle('noAdjacentReds')}
        {toggle('noAdjacentSameNumber')}
        {toggle('noAdjacent2And12')}
        {/* 0 stands for "no limit", which radio buttons cannot express as null. */}
        <Choice
          label={t('controls.maxIntersectionPips')}
          help={t('controls.pipsHelp')}
          value={rules.maxIntersectionPips ?? 0}
          options={[10, 11, 12, 0].map((value) => ({ value, label: value || t('controls.any') }))}
          onChange={(value) => setRule('maxIntersectionPips', (value || null) as Rules['maxIntersectionPips'])}
        />
      </Group>
      <Group title={t('controls.resourcesGroup')}>
        <Choice
          label={t('controls.maxSameTerrainGroup')}
          value={rules.maxSameTerrainGroup ?? 0}
          options={[1, 2, 3, 0].map((value) => ({
            value,
            label: value === 1 ? t('controls.never') : value || t('controls.any'),
          }))}
          onChange={(value) => setRule('maxSameTerrainGroup', (value || null) as Rules['maxSameTerrainGroup'])}
        />
        <Choice<Rules['balanceResources']>
          label={t('controls.balanceResources')}
          help={t('controls.balanceHelp')}
          value={rules.balanceResources}
          options={(['off', 'normal', 'strict'] as const).map((value) => ({ value, label: t(`controls.${value}`) }))}
          onChange={(value) => setRule('balanceResources', value)}
        />
        {toggle('spreadReds')}
        {toggle('noDuplicateNumberPerResource')}
        {hasSwitch(config, 'desert') && (
          <div>
            <Switch label={t('controls.withDesert')} checked={config.withDesert} onChange={(withDesert) => setConfig({ withDesert })} />
            {desertStays && <p className="text-sm">{t('controls.desertStays')}</p>}
          </div>
        )}
        {!seafarers && (
          <Choice<Rules['desert']>
            label={t('controls.desert')}
            value={rules.desert}
            options={(['anywhere', 'coast', 'inland'] as const).map((value) => ({ value, label: t(`controls.${value}`) }))}
            onChange={(value) => setRule('desert', value)}
          />
        )}
      </Group>
      <Group title={t('controls.harboursGroup')}>
        {seafarers && toggle('spreadHarbours')}
        {toggle('harbourAwayFromOwnResource')}
      </Group>
      {(goldSwitch || hasGold) && (
        <Group title={t('controls.goldGroup')}>
          {goldSwitch && (
            <Switch label={t('controls.withGold')} checked={config.withGold} onChange={(withGold) => setConfig({ withGold })} />
          )}
          {hasGold && toggle('goldWithoutReds')}
          {hasGold && config.mapKind === 'mainland' && toggle('goldOffMainIsland')}
        </Group>
      )}
      {changed && (
        <Button className="mt-3 w-full" onClick={resetRules}>
          {t('controls.resetRules')}
        </Button>
      )}
    </div>
  );
}
