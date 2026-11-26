import { useMemo, useState } from 'react';
import type { Puzzle } from '../lib/types';
import type { PuzzleRecord } from '../lib/play';
import { STAR_NAMES, routeCount, routes, starsFor } from '../lib/shrink';
import { buildShareText, shareResults } from '../lib/share';
import { Confetti } from './Confetti';
import { Countdown } from './Countdown';
import { ShareIcon } from './Icons';
import { Modal } from './Modal';
import { MiniRow } from './MiniRow';

interface ResultProps {
  puzzle: Puzzle;
  puzzleNumber: number;
  record: PuzzleRecord;
  onExpire: () => void;
  onToast: (message: string) => void;
  /** Throw confetti: the player just finished without a slip. */
  celebrate?: boolean;
}

function subtitle(puzzle: Puzzle, record: PuzzleRecord): string {
  if (record.status !== 'won') return 'Here’s one way down. Tomorrow’s a fresh word.';
  const end = record.steps.at(-1)!.toUpperCase();
  const slips = record.slips === 0 ? 'No slips at all.' : `${record.slips} slip${record.slips === 1 ? '' : 's'} along the way.`;
  return `${puzzle.start.toUpperCase()} down to ${end} in ${record.steps.length} steps. ${slips}`;
}

function PathList({ words, label }: { words: string[]; label: string }) {
  return (
    <ol className="steps" aria-label={label}>
      {words.map((w, i) => (
        <li key={i}>
          <span className="n">{i + 1}</span>
          <MiniRow word={w} />
        </li>
      ))}
    </ol>
  );
}

export function Result({ puzzle, puzzleNumber, record, onExpire, onToast, celebrate }: ResultProps) {
  const [manual, setManual] = useState<string | null>(null);
  const [showRoutes, setShowRoutes] = useState(false);
  const won = record.status === 'won';
  const stars = starsFor(record.slips);
  const mine = [puzzle.start, ...record.steps];

  // Another route than the player's, if there is one; the stored route after a give-up.
  const other = useMemo(() => {
    if (!won) return puzzle.route;
    const path = [puzzle.start, ...record.steps].join();
    return routes(puzzle.start, 40).find((r) => r.join() !== path) ?? null;
  }, [won, puzzle, record.steps]);

  const share = async () => {
    const text = buildShareText(puzzleNumber, puzzle, record);
    const outcome = await shareResults(text);
    if (outcome === 'copied') onToast('Copied results to clipboard');
    if (outcome === 'failed') {
      setManual(text);
      onToast('Copy your result below');
    }
  };

  return (
    <section className="result" aria-label="Result">
      {celebrate ? <Confetti /> : null}
      {won ? (
        <div className="stars" role="img" aria-label={`${stars} of 3 stars`}>
          {'★'.repeat(stars)}
          <span className="off">{'★'.repeat(3 - stars)}</span>
        </div>
      ) : null}
      <h2 className="result-title">{won ? STAR_NAMES[stars] : 'Gave up'}</h2>
      <p className="result-sub">{subtitle(puzzle, record)}</p>
      <div className="result-actions">
        <button className="push red" type="button" onClick={share}>
          Share <ShareIcon />
        </button>
        <button className="push" type="button" onClick={() => setShowRoutes(true)}>
          Routes
        </button>
      </div>
      {manual ? <textarea className="manual" readOnly aria-label="Your result to copy" value={manual} onFocus={(e) => e.target.select()} /> : null}
      <Countdown onExpire={onExpire} />

      <Modal title="Routes" open={showRoutes} onClose={() => setShowRoutes(false)}>
        <p className="muted">
          There {routeCount(puzzle.start) === 1 ? 'is 1 way' : `are ${routeCount(puzzle.start)} different ways`} to shrink {puzzle.start.toUpperCase()}.
        </p>
        <h3 className="big">{won ? 'Your path' : 'How far you got'}</h3>
        <PathList words={mine} label={won ? 'Your path' : 'How far you got'} />
        {other ? (
          <>
            <h3 className="big">{won ? 'Another route' : 'One way down'}</h3>
            <PathList words={other} label={won ? 'Another route' : 'One way down'} />
          </>
        ) : (
          <p className="muted">That was the only route.</p>
        )}
      </Modal>
    </section>
  );
}
