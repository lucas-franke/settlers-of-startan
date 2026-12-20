import { ArrowLeftRight, RotateCw, Share2, Undo2 } from 'lucide-react';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';

// Icon over text on phones, so all four fit in one row with German names.
const style = 'flex-col gap-1! px-1! text-sm leading-tight sm:flex-row sm:gap-1.5! sm:px-3! sm:text-base';

export function BoardActions({ onShare, onTurn }: { onShare: () => void; onTurn: () => void }) {
  const t = useT();
  const canGoBack = useAppStore((state) => state.history.length > 0);
  const swapping = useAppStore((state) => state.swap.active);
  const previousMap = useAppStore((state) => state.previousMap);
  const toggleSwap = useAppStore((state) => state.toggleSwap);

  return (
    <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
        <Button className={style} disabled={!canGoBack} onClick={previousMap}>
          <Undo2 aria-hidden size={20} />
          {t('common.previousMap')}
        </Button>
        <Button
          className={`${style} aria-pressed:border-sun aria-pressed:bg-sun aria-pressed:hover:bg-sun`}
          aria-pressed={swapping}
          onClick={toggleSwap}
        >
          <ArrowLeftRight aria-hidden size={20} />
          {t('common.swapTiles')}
        </Button>
        <Button className={style} onClick={onShare}>
          <Share2 aria-hidden size={20} />
          {t('common.share')}
        </Button>
        <Button className={style} onClick={onTurn}>
          <RotateCw aria-hidden size={20} />
          {t('common.turnBoard')}
        </Button>
    </div>
  );
}
