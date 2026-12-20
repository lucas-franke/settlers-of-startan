import { Check, Copy, Send, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useRef, useState } from 'react';
import { renderSVG } from 'uqr';
import type { Board } from '../engine';
import { useT } from '../i18n';
import { Button } from '../ui/Button';
import { shareUrl } from './link';

export function ShareDialog({ board, onClose }: { board: Board; onClose: () => void }) {
  const t = useT();
  const url = shareUrl(board);
  const field = useRef<HTMLInputElement>(null);
  const [opener] = useState(() => document.activeElement);
  const [status, setStatus] = useState<'linkCopied' | 'copyByHand' | null>(null);
  // Phones and tablets have a share sheet worth using; on a computer copying is what helps.
  const send = 'share' in navigator && window.matchMedia('(pointer: coarse)').matches;

  const share = async () => {
    if (send) {
      // Closing the share sheet rejects; there is nothing to report then.
      await navigator.share({ title: t('common.appName'), url }).catch(() => {});
      return;
    }
    try {
      // Missing on plain http, for example on a tablet in the home network.
      await navigator.clipboard.writeText(url);
      setStatus('linkCopied');
    } catch {
      field.current?.select();
      setStatus('copyByHand');
    }
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
        <Dialog.Content
          // There is no Dialog.Trigger, so Radix does not know where the focus came from.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener instanceof HTMLElement) opener.focus();
          }}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[95dvh] w-[min(24rem,calc(100vw-1.5rem))] -translate-1/2 flex-col gap-3 overflow-y-auto rounded-control bg-tray p-4 text-ink shadow-drawer"
        >
          <div className="flex items-center justify-between gap-3">
            <Dialog.Title className="font-display text-lg font-bold">{t('common.share')}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="icon" aria-label={t('common.close')}>
                <X aria-hidden />
              </Button>
            </Dialog.Close>
          </div>
          <img
            src={`data:image/svg+xml,${encodeURIComponent(renderSVG(url, { border: 2 }))}`}
            alt={t('common.qrCode')}
            className="mx-auto aspect-square w-full max-w-64 shrink-0 rounded-control bg-white"
          />
          <Dialog.Description className="text-sm">{t('common.shareHint')}</Dialog.Description>
          <input
            ref={field}
            readOnly
            value={url}
            aria-label={t('common.shareLink')}
            onFocus={(event) => event.currentTarget.select()}
            className="min-h-11 w-full rounded-control border border-line bg-white px-3 text-sm"
          />
          <Button onClick={share}>
            {send ? <Send aria-hidden size={20} /> : status === 'linkCopied' ? <Check aria-hidden size={20} /> : <Copy aria-hidden size={20} />}
            {t(send ? 'common.sendLink' : 'common.copyLink')}
          </Button>
          <p role="status" className="text-center text-sm font-semibold empty:hidden">
            {status && t(`common.${status}`)}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
