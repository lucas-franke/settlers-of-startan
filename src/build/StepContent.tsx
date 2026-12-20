import { HarbourIcon, TerrainIcon, TokenIcon } from '../board/pieces';
import { frameFor, getTopology, pieceList, type Board, type HarbourType, type PieceRow } from '../engine';
import { useT } from '../i18n';
import { useAppStore } from '../state/store';
import { boxesFor, isSeafarers } from './facts';
import { FetchList } from './FetchList';

export const STEPS = ['frame', 'tiles', 'numbers', 'harbours'] as const;
type Step = (typeof STEPS)[number];

interface Props {
  step: Step;
  board: Board;
  flat: boolean;
  ticks: ReadonlySet<string>;
  onToggle: (id: string) => void;
}

const note = 'rounded-control border-l-4 border-ink bg-white px-3 py-2';

export function StepContent({ step, board, flat, ticks, onToggle }: Props) {
  const t = useT();
  const useHarbourTiles = useAppStore((state) => state.harbourTiles);
  const pieces = pieceList(board, { useHarbourTiles });
  const seafarers = isSeafarers(board);
  const source = (from: PieceRow<string>['from']) => from.map((f) => `${f.count}×\u00a0${t(`common.box.${f.box}`)}`).join(', ');

  if (step === 'frame') {
    const frame = frameFor(board.presetId);
    // Seafarers: one row per piece, in laying order. Base game: the two kinds of sea tile.
    const parts =
      frame.kind === 'rect'
        ? frame.pieces.map((piece, i) => ({
            id: `frame:${i}`,
            name: piece.width ? t(piece.width === 1 ? 'build.xShort' : 'build.xLong') : piece.id.replace('-', '–'),
            source: piece.width ? t(piece.side === 'top' ? 'build.betweenF' : 'build.betweenB') : undefined,
          }))
        : (['seaWithHarbour', 'seaPlain'] as const).map((kind) => ({
            id: `frame:${kind}`,
            icon: <TerrainIcon terrain="sea" size={40} />,
            name: t(`build.${kind}`),
            count: pieces.frame.kind === 'ring' ? pieces.frame[kind] : 0,
          }));
    const lengths = new Map<number, number>();
    for (const { line } of getTopology(board.presetId).cells) lengths.set(line, (lengths.get(line) ?? 0) + 1);
    const text = t(flat ? 'build.columns' : 'build.rows', { count: lengths.size, lengths: [...lengths.values()].join(' · ') });
    return (
      <>
        <h3 className="text-lg">{t('build.boxes')}</h3>
        <FetchList rows={boxesFor(board).map((box) => ({ id: `box:${box}`, name: t(`common.box.${box}`) }))} ticks={ticks} onToggle={onToggle} twoColumns />
        <h3 className="text-lg">{t(frame.kind === 'rect' ? 'build.framePieces' : 'build.ringTiles')}</h3>
        <p className={note}>
          {t(frame.kind === 'rect' ? 'build.frameSea' : 'build.frameRing')}
          {frame.kind === 'rect' && frame.pieces.some((piece) => piece.width) && ` ${t('build.frameX')}`}
        </p>
        <FetchList rows={parts} ticks={ticks} onToggle={onToggle} twoColumns={frame.kind === 'rect'} />
        <h3 className="text-lg">{t(flat ? 'build.perColumn' : 'build.perRow')}</h3>
        <p className="tabular-nums">{text}</p>
      </>
    );
  }

  if (step === 'tiles') {
    const rows = pieces.terrain.map((row) => ({
      id: `tile:${row.kind}`,
      icon: <TerrainIcon terrain={row.kind} size={40} />,
      name: t(`common.${row.kind}`),
      count: row.total,
      source: source(row.from),
    }));
    if (pieces.harbourTiles.length > 0) {
      rows.push({
        id: 'tile:harbour',
        icon: <TerrainIcon terrain="sea" size={40} />,
        name: t('build.harbourTile'),
        count: pieces.harbourTiles.reduce((all, row) => all + row.total, 0),
        source: source(pieces.harbourTiles.flatMap((row) => row.from)
          .reduce<PieceRow<string>['from']>((all, f) => {
            const same = all.find((other) => other.box === f.box);
            return same ? all.map((other) => (other === same ? { ...other, count: other.count + f.count } : other)) : [...all, f];
          }, [])),
      });
    }
    return <FetchList rows={rows} ticks={ticks} onToggle={onToggle} total />;
  }

  if (step === 'numbers') {
    const rows = pieces.numbers.map((row) => ({
      id: `number:${row.kind}`,
      icon: <TokenIcon value={row.kind} size={48} />,
      name: String(row.kind),
      hideName: true,
      count: row.total,
      source: source(row.from),
    }));
    return (
      <>
        {board.presetId === 'base56' && <p className={note}>{t('build.extensionTokens')}</p>}
        <FetchList rows={rows} ticks={ticks} onToggle={onToggle} total />
      </>
    );
  }

  const name = (type: HarbourType) =>
    type === 'any' ? t('common.harbourAny') : t('build.harbourResource', { resource: t(`common.${type}`) });
  const harbourRows = (list: PieceRow<HarbourType>[], onTile: boolean) =>
    list.map((row) => ({
      id: `${onTile ? 'harbour-tile' : 'harbour'}:${row.kind}`,
      icon: <HarbourIcon type={row.kind} size={40} />,
      name: onTile ? `${name(row.kind)} (${t('build.asTile')})` : name(row.kind),
      count: row.total,
      source: source(row.from),
    }));
  const onTiles = pieces.harbourTiles.length > 0;
  return (
    <>
      <p className={note}>
        {t(!seafarers ? 'build.ringHarbours' : onTiles ? 'build.tileHarbours' : 'build.looseHarbours')}
      </p>
      <FetchList rows={[...harbourRows(pieces.harbourTiles, true), ...harbourRows(pieces.harbours, false)]} ticks={ticks} onToggle={onToggle} total />
      <p className={note}>
        {t(board.terrain.includes('desert') ? 'build.robberDesert' : 'build.robberBeside')}
        {seafarers && ` ${t('build.pirate')}`}
      </p>
    </>
  );
}
