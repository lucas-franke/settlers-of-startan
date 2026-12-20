import { TriangleAlert } from 'lucide-react';
import { islandRange } from '../engine';
import type { RuleId, Rules } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';

/** The value that switches each rule off. */
const OFF: Rules = {
  noAdjacentReds: false,
  noAdjacentSameNumber: false,
  noAdjacent2And12: false,
  maxSameTerrainGroup: null,
  maxIntersectionPips: null,
  balanceResources: 'off',
  spreadReds: false,
  noDuplicateNumberPerResource: false,
  desert: 'anywhere',
  goldWithoutReds: false,
  goldOffMainIsland: false,
  spreadHarbours: false,
  harbourAwayFromOwnResource: false,
};

const isRule = (id: RuleId): id is keyof Rules => id in OFF;

/**
 * The broken rules of the current map, each with the likely fix. Renders nothing when all hold.
 * `bar` is the slim form above the board. On narrow screens it only names the rules, so it does not
 * crowd the board: the fixes are at the top of the settings drawer.
 */
export function Violations({ className = '', bar = false }: { className?: string; bar?: boolean }) {
  const t = useT();
  const violations = useAppStore((state) => state.violations);
  const config = useAppStore((state) => state.config);
  const setRule = useAppStore((state) => state.setRule);
  const setConfig = useAppStore((state) => state.setConfig);
  if (!violations.length) return null;

  const rules = [...new Set(violations.map((v) => v.rule))];
  const range = islandRange(config);
  // Too many islands is also what leaves too little room for harbours or closes in a lake.
  const offerFewerIslands = rules.some((rule) => !isRule(rule)) && range !== null && config.islands > range.min;

  // Narrow screens show the full form in the settings drawer.
  const fix = bar ? 'shrink-0 max-lg:hidden' : 'shrink-0';
  const layout = bar ? 'on-light flex max-h-[30dvh] shrink-0 flex-wrap items-center gap-x-4 gap-y-1 overflow-y-auto py-1' : 'py-3';

  return (
    <div role="status" className={`rounded-control border-2 border-red bg-white px-3 text-ink ${layout} ${className}`}>
      <p className="flex gap-2 font-semibold">
        <TriangleAlert aria-hidden className="shrink-0 text-red" />
        {t('controls.brokenRules')}
      </p>
      <ul className={bar ? 'flex flex-wrap gap-x-4 gap-y-1 max-lg:block' : 'mt-1 flex flex-col gap-2'}>
        {rules.map((rule) => (
          <li key={rule} className={`flex gap-x-2 gap-y-1 ${bar ? "items-center max-lg:inline max-lg:not-last:after:content-[',_']" : 'flex-col items-start'}`}>
            <span>{t(`controls.${rule}`)}</span>
            {isRule(rule) && (
              <Button
                className={fix}
                aria-label={t('controls.turnOffNamed', { rule: t(`controls.${rule}`) })}
                onClick={() => setRule(rule, OFF[rule])}
              >
                {t('controls.turnOff')}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {offerFewerIslands && (
        <Button className={bar ? fix : 'mt-2 w-full'} onClick={() => setConfig({ islands: config.islands - 1 })}>
          {t('controls.fewerIslands')}
        </Button>
      )}
    </div>
  );
}
