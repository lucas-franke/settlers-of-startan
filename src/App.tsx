// Layout of spec section 7.
import { Maximize2, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { BoardView } from './board/BoardView';
import { BoardActions } from './controls/BoardActions';
import { FullMap } from './controls/FullMap';
import { MobileBar } from './controls/MobileBar';
import { PieceSummary } from './controls/PieceSummary';
import { Tray } from './controls/Tray';
import { Violations } from './controls/Violations';
import { LangContext, translate, type Lang } from './i18n';
import { openLinkFromAddress } from './share/link';
import { useAppStore } from './state/store';
import { Button } from './ui/Button';
import { Segmented } from './ui/Segmented';

// Loaded when first opened, so the map appears sooner.
const BuildView = lazy(() => import('./build/BuildView').then((module) => ({ default: module.BuildView })));
const ShareDialog = lazy(() => import('./share/ShareDialog').then((module) => ({ default: module.ShareDialog })));

const LANGUAGES: { value: Lang; label: string; ariaLabel: string }[] = [
  { value: 'de', label: 'DE', ariaLabel: 'Deutsch' },
  { value: 'en', label: 'EN', ariaLabel: 'English' },
];

export function App({ invalidLink = false }: { invalidLink?: boolean }) {
  const board = useAppStore((state) => state.board);
  const violations = useAppStore((state) => state.violations);
  const mapId = useAppStore((state) => state.mapId);
  const turns = useAppStore((state) => state.turns);
  const harbourTiles = useAppStore((state) => state.harbourTiles);
  const swap = useAppStore((state) => state.swap);
  const pickForSwap = useAppStore((state) => state.pickForSwap);
  const toggleSwap = useAppStore((state) => state.toggleSwap);
  const turnBoard = useAppStore((state) => state.turnBoard);
  const lang = useAppStore((state) => state.lang);
  const setLang = useAppStore((state) => state.setLang);
  const [building, setBuilding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [full, setFull] = useState(false);
  // The map that was on screen when a broken link arrived; the message goes with it.
  const [badLink, setBadLink] = useState(invalidLink ? mapId : null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // On phones the page may be scrolled down to the piece list; show the new map.
  useEffect(() => {
    if (window.scrollY > 0) window.scrollTo(0, 0);
  }, [mapId]);

  // A link pasted into the open app only changes the hash.
  useEffect(() => {
    const open = () => {
      const valid = openLinkFromAddress();
      setBadLink(valid ? null : useAppStore.getState().mapId);
    };
    window.addEventListener('hashchange', open);
    return () => window.removeEventListener('hashchange', open);
  }, []);

  useEffect(() => {
    if (!swap.active || building || sharing || full) return;
    const end = (event: KeyboardEvent) => {
      // A drawer or dialog that closes on Escape has already claimed it.
      if (event.key === 'Escape' && !event.defaultPrevented) toggleSwap();
    };
    window.addEventListener('keydown', end);
    return () => window.removeEventListener('keydown', end);
  }, [swap.active, building, sharing, full, toggleSwap]);

  const build = () => setBuilding(true);

  return (
    <LangContext value={lang}>
      {/* Narrow screens scroll the page: board, then the piece list, over a fixed button bar. */}
      <div className="flex min-h-dvh flex-col lg:h-dvh lg:flex-row">
        <main className="on-sea flex min-w-0 flex-col gap-3 p-3 lg:min-h-0 lg:flex-1 lg:p-4">
          <header className="flex min-h-13 items-center justify-between gap-3">
            <h1 className={swap.active ? 'sr-only' : 'text-lg text-tray lg:text-xl'}>{translate(lang, 'common.appName')}</h1>
            {/* The hint takes the title's place, so the board does not move when swapping starts. */}
            <p role="status" className="min-w-0 flex-1 font-semibold text-tray empty:hidden">
              {swap.active && translate(lang, 'controls.swapHint')}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="icon" aria-label={translate(lang, 'common.fullMap')} onClick={() => setFull(true)}>
                <Maximize2 aria-hidden />
              </Button>
              <Segmented label={translate(lang, 'common.language')} hideLabel value={lang} options={LANGUAGES} onChange={setLang} />
            </div>
          </header>
          {badLink === mapId && (
            <div role="alert" className="on-light flex items-center gap-3 rounded-control bg-white py-1 pr-1 pl-3 text-ink">
              <p className="flex-1">{translate(lang, 'common.badLink')}</p>
              <Button variant="icon" aria-label={translate(lang, 'common.close')} onClick={() => setBadLink(null)}>
                <X aria-hidden />
              </Button>
            </div>
          )}
          <Violations bar />
          <div className="h-[min(88vw,56dvh)] lg:h-auto lg:min-h-0 lg:flex-1">
            <BoardView
              board={board}
              turns={turns}
              harbourTiles={harbourTiles}
              animateKey={mapId}
              highlight={[...new Set(violations.flatMap((violation) => violation.cells))]}
              selected={swap.active ? swap.first : undefined}
              onCellClick={swap.active ? pickForSwap : undefined}
            />
          </div>
          <BoardActions onShare={() => setSharing(true)} onTurn={turnBoard} />
        </main>

        <aside className="hidden w-96 shrink-0 flex-col bg-tray lg:flex">
          <Tray />
          <div className="px-4 pt-2 pb-4">
            <Button className="w-full" onClick={build}>
              {translate(lang, 'common.buildIt')}
            </Button>
          </div>
        </aside>

        <div className="flex-1 bg-tray px-4 py-3 lg:hidden">
          <PieceSummary className="mx-auto max-w-xl" />
        </div>

        <div className="sticky bottom-0 z-10 border-t border-line lg:hidden">
          <MobileBar onBuild={build} />
        </div>
      </div>

      {full && <FullMap onClose={() => setFull(false)} />}

      <Suspense>
        {building && <BuildView board={board} onClose={() => setBuilding(false)} />}
        {sharing && <ShareDialog board={board} onClose={() => setSharing(false)} />}
      </Suspense>
    </LangContext>
  );
}
