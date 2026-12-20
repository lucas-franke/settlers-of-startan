import { ChevronLeft, ChevronRight, ListOrdered, X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { useRef, useState, type KeyboardEvent } from 'react';
import { BoardView } from '../board/BoardView';
import { bookTurn } from '../board/geometry';
import { encodeBoard, getTopology, type Board } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { Button } from '../ui/Button';
import { LinePanel } from './LinePanel';
import { StepContent, STEPS } from './StepContent';
import { useTicks } from './useTicks';
import { useWakeLock } from './useWakeLock';

export interface BuildViewProps {
  board: Board;
  onClose: () => void;
}

const bigButton = 'min-h-14 flex-1 text-lg aria-disabled:opacity-40 lg:w-52 lg:flex-none';

export function BuildView({ board, onClose }: BuildViewProps) {
  const t = useT();
  const [opener] = useState(() => document.activeElement);
  const [stepIndex, setStepIndex] = useState(0);
  const [line, setLine] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const [ticks, toggle] = useTicks(encodeBoard(board));
  const turns = useAppStore((state) => state.turns);
  const harbourTiles = useAppStore((state) => state.harbourTiles);
  useWakeLock();

  const step = STEPS[stepIndex];
  // The same way up as on the main screen. A quarter turn makes columns of the lines.
  const turn = (bookTurn(board.presetId) + turns) % 4;
  const flat = turn % 2 === 1;

  const { cells } = getTopology(board.presetId);
  const lineCount = cells[cells.length - 1].line + 1;
  // Lines are counted and listed as they are seen: from the top or the left.
  const seen = (topologyLine: number) => (turn === 1 || turn === 2 ? lineCount - 1 - topologyLine : topologyLine);
  const byLine = step === 'tiles' || step === 'numbers' ? step : null;
  const lineCells = byLine && line !== null ? cells.flatMap((c, i) => (seen(c.line) === line ? [i] : [])) : undefined;
  if (turn >= 2) lineCells?.reverse();

  const go = (next: number) => {
    setStepIndex(Math.min(STEPS.length - 1, Math.max(0, next)));
    if (scroller.current) scroller.current.scrollTop = 0;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(stepIndex + (event.key === 'ArrowRight' ? 1 : -1));
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onKeyDown={onKeyDown}
          // Start on the view itself, so no control is ringed before anyone uses the keyboard.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
          }}
          // There is no Dialog.Trigger, so Radix does not know where the focus came from.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (opener instanceof HTMLElement) opener.focus();
          }}
          className="fixed inset-0 z-50 flex flex-col bg-tray text-ink outline-none"
        >
          <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-3 py-2 lg:px-4">
            <Dialog.Title className="flex-1 font-display text-xl font-bold lg:flex-none">{t('common.buildIt')}</Dialog.Title>
            <nav aria-label={t('build.steps')} className="order-last w-full lg:order-none lg:w-auto lg:flex-1">
              <ol className="mx-auto grid max-w-2xl grid-cols-4 gap-1 rounded-control border border-line bg-white p-1">
                {STEPS.map((name, i) => (
                  <li key={name}>
                    <button
                      type="button"
                      aria-current={i === stepIndex ? 'step' : undefined}
                      onClick={() => go(i)}
                      className="min-h-11 w-full rounded-[8px] px-1 aria-[current=step]:bg-sun aria-[current=step]:font-bold"
                    >
                      {t(`build.${name}`)}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
            <Dialog.Close asChild>
              <Button variant="icon" aria-label={t('common.close')}>
                <X aria-hidden />
              </Button>
            </Dialog.Close>
          </header>

          {/* One scrolling column on narrow screens, two independent ones on wide screens. */}
          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto lg:flex lg:overflow-hidden">
            <div className="on-sea flex flex-col gap-2 bg-sea p-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              <div className="relative h-[42dvh] shrink-0 lg:h-auto lg:min-h-64 lg:flex-1 lg:shrink">
                <BoardView
                  board={board}
                  turns={turns}
                  harbourTiles={harbourTiles}
                  emphasis={step === 'tiles' ? 'terrain' : step}
                  dimmed={lineCells && cells.flatMap((_, i) => (lineCells.includes(i) ? [] : [i]))}
                  onCellClick={byLine ? (cell) => setLine(seen(cells[cell].line)) : undefined}
                />
              </div>
              {byLine &&
                (lineCells && line !== null ? (
                  <LinePanel board={board} harbourTiles={harbourTiles} kind={byLine === 'tiles' ? 'terrain' : 'numbers'} cells={lineCells} index={line} count={lineCount} flat={flat} onChange={setLine} />
                ) : (
                  <Button className="self-center" onClick={() => setLine(0)}>
                    <ListOrdered aria-hidden />
                    {t(flat ? 'build.columnByColumn' : 'build.lineByLine')}
                  </Button>
                ))}
            </div>
            {/* Keyed so that each step starts at the top. */}
            <div key={step} className="flex flex-col gap-3 p-3 lg:min-h-0 lg:w-[28rem] lg:shrink-0 lg:overflow-y-auto lg:p-4">
              <h2 className="sr-only">{t(`build.${step}`)}</h2>
              <StepContent step={step} board={board} flat={flat} ticks={ticks} onToggle={toggle} />
            </div>
          </div>

          <footer className="flex gap-2 border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:justify-end">
            <Button className={bigButton} aria-disabled={stepIndex === 0} onClick={() => go(stepIndex - 1)}>
              <ChevronLeft aria-hidden />
              {t('common.back')}
            </Button>
            <Button className={bigButton} aria-disabled={stepIndex === STEPS.length - 1} onClick={() => go(stepIndex + 1)}>
              {t('common.next')}
              <ChevronRight aria-hidden />
            </Button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
