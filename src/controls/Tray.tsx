import { useT } from '../i18n';
import { Disclosure } from '../ui/Disclosure';
import { Balance } from './Balance';
import { GameSettings } from './GameSettings';
import { HouseRules } from './HouseRules';
import { NewMapButton } from './NewMapButton';
import { PieceSummary } from './PieceSummary';
import { TilesEditor } from './TilesEditor';
import { Violations } from './Violations';

export function Tray() {
  const t = useT();
  return (
    <div className="flex min-h-0 flex-1 flex-col text-left">
      {/* relative: screen-reader-only text is positioned absolutely and would otherwise stretch the page. */}
      <div className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-2">
        {/* Wide screens show them above the board instead. */}
        <Violations className="mt-4 lg:hidden" />
        {/* Narrow screens show it under the board instead. */}
        <PieceSummary className="hidden pt-3 lg:flex" />
        <GameSettings />
        <Disclosure title={t('controls.houseRules')}>
          <HouseRules />
        </Disclosure>
        <Disclosure title={t('controls.tiles')}>
          <TilesEditor />
        </Disclosure>
        <Disclosure title={t('controls.balance')}>
          <Balance />
        </Disclosure>
      </div>
      <div className="border-t border-line px-4 pt-2">
        <NewMapButton className="w-full" />
      </div>
    </div>
  );
}
