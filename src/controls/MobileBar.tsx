import { Hammer, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Drawer } from 'vaul';
import { useT } from '../i18n';
import { Button } from '../ui/Button';
import { CloseTrayContext, NewMapButton } from './NewMapButton';
import { Tray } from './Tray';

export function MobileBar({ onBuild }: { onBuild: () => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);

  // The bar is hidden on wide screens, but the drawer lives outside it: close it when a tablet is turned.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1024px)');
    const close = () => wide.matches && setOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  return (
    <div className="flex items-center gap-2 bg-tray p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <NewMapButton className="flex-1" />
      <Drawer.Root open={open} onOpenChange={setOpen}>
        <Drawer.Trigger asChild>
          <Button variant="icon" aria-label={t('common.settings')}>
            <SlidersHorizontal aria-hidden />
          </Button>
        </Drawer.Trigger>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 bg-ink/40" />
          <Drawer.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 mx-auto flex h-[88dvh] max-w-xl flex-col rounded-t-control bg-tray pb-[max(0.75rem,env(safe-area-inset-bottom))] text-ink shadow-drawer"
          >
            <Drawer.Handle className="mt-2" />
            <div className="flex items-center justify-between gap-3 px-4 py-1">
              <Drawer.Title className="font-display text-lg font-bold">{t('common.settings')}</Drawer.Title>
              <Drawer.Close asChild>
                <Button variant="icon" aria-label={t('common.close')}>
                  <X aria-hidden />
                </Button>
              </Drawer.Close>
            </div>
            <CloseTrayContext value={() => setOpen(false)}>
              <Tray />
            </CloseTrayContext>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
      <Button variant="icon" aria-label={t('common.buildIt')} onClick={onBuild}>
        <Hammer aria-hidden />
      </Button>
    </div>
  );
}
