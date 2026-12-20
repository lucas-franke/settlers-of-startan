import { useContext } from 'react';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';
import { CloseTrayContext } from './NewMapButton';

export function RerollButtons() {
  const t = useT();
  const newNumbers = useAppStore((state) => state.newNumbers);
  const newHarbours = useAppStore((state) => state.newHarbours);
  const close = useContext(CloseTrayContext);
  const run = (action: () => void) => () => {
    action();
    close();
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Button className="flex-1" onClick={run(newNumbers)}>
        {t('common.newNumbers')}
      </Button>
      <Button className="flex-1" onClick={run(newHarbours)}>
        {t('common.newHarbours')}
      </Button>
    </div>
  );
}
