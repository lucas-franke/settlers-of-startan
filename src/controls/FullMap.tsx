// Only the map, as large as the screen allows: to look it over and to lay it out from.
import { RotateCw, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useEffect, useState } from 'react';
import { BoardView } from '../board/BoardView';
import { useWakeLock } from '../build/useWakeLock';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';

export function FullMap({ onClose }: { onClose: () => void }) {
  const t = useT();
  const board = useAppStore((state) => state.board);
  const turns = useAppStore((state) => state.turns);
  const harbourTiles = useAppStore((state) => state.harbourTiles);
  const turnBoard = useAppStore((state) => state.turnBoard);
  const [opener] = useState(() => document.activeElement);
  useWakeLock();

  // Hides the browser's bars where that is possible; iPhones cannot, and show the view as it is.
  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, []);

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener instanceof HTMLElement) opener.focus();
          }}
          className="on-sea fixed inset-0 z-50 flex flex-col gap-1 bg-sea p-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]"
        >
          <Dialog.Title className="sr-only">{t('common.fullMap')}</Dialog.Title>
          <div className="flex justify-end gap-2 pt-[env(safe-area-inset-top)]">
            <Button variant="icon" aria-label={t('common.turnBoard')} onClick={turnBoard}>
              <RotateCw aria-hidden />
            </Button>
            <Dialog.Close asChild>
              <Button variant="icon" aria-label={t('common.close')}>
                <X aria-hidden />
              </Button>
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1">
            <BoardView board={board} turns={turns} harbourTiles={harbourTiles} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
