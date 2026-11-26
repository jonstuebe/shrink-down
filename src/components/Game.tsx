import { useMemo, useState, type CSSProperties } from 'react';
import type { Puzzle } from '../lib/types';
import { NOT_A_WORD, findHint, isDeadEnd, removeAt, routeCount } from '../lib/shrink';
import { currentWord, giveUp, slip, step, takeHint, undo, type PuzzleRecord } from '../lib/play';
import { isKnownWord, lookupWord } from '../lib/dictionary';
import { Result } from './Result';
import { Modal } from './Modal';
import { MiniRow } from './MiniRow';

interface GameProps {
  puzzle: Puzzle;
  puzzleNumber: number;
  /** Today's date as shown above the board. */
  date: string;
  record: PuzzleRecord;
  onRecord: (record: PuzzleRecord) => void;
  onToast: (message: string) => void;
  onExpire: () => void;
}

type Message = { text: string; tone?: 'good' | 'bad' };

export function Game({ puzzle, puzzleNumber, date, record, onRecord, onToast, onExpire }: GameProps) {
  const [message, setMessage] = useState<Message | null>(null);
  const [shake, setShake] = useState(0);
  /** Animate the newest row only when a step was just made, not on load. */
  const [dropped, setDropped] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** True while the big dictionary is being asked about a word. */
  const [checking, setChecking] = useState(false);
  /** True once the player finishes without a slip in this visit, not on a reload. */
  const [celebrate, setCelebrate] = useState(false);

  const total = useMemo(() => routeCount(puzzle.start), [puzzle.start]);
  const playing = record.status === 'playing';
  const word = currentWord(puzzle.start, record);
  const deadEnd = playing && record.steps.length > 0 && isDeadEnd(word);
  // The current word sits in the rack while playing; once finished, the whole chain is on the felt.
  const chain = [puzzle.start, ...record.steps];
  const history = playing ? chain.slice(0, -1) : chain;

  const reject = (text: string) => {
    setMessage({ text, tone: 'bad' });
    setShake((n) => n + 1);
  };

  const tap = async (index: number) => {
    if (!playing || checking) return;
    const next = removeAt(word, index);
    let known = next.length > 1 ? isKnownWord(next) : next === 'a' || next === 'i';
    if (!known && next.length > 1) {
      setChecking(true);
      const found = await lookupWord(next);
      setChecking(false);
      known = found === 'valid';
      if (found === 'offline') {
        onRecord(slip(record));
        return reject(`“${next}” ${NOT_A_WORD} (offline)`);
      }
    }
    if (!known) {
      onRecord(slip(record));
      return reject(`“${next}” ${NOT_A_WORD}.`);
    }
    const after = step(record, next);
    setDropped(true);
    onRecord(after);
    if (after.status === 'won') {
      setCelebrate(after.slips === 0);
      setMessage({ text: `Down to ${next.toUpperCase()}!`, tone: 'good' });
    } else if (isDeadEnd(next)) {
      setMessage({ text: 'Nothing smaller leads to one letter. Undo and try another way.', tone: 'bad' });
    } else {
      setMessage(null);
    }
  };

  const onUndo = () => {
    if (!record.steps.length) return;
    setDropped(false);
    onRecord(undo(record));
    setMessage({ text: 'Undone. That’s a slip.' });
  };

  const onHint = () => {
    if (record.hint?.word === word) return setMessage({ text: 'Take out the glowing tile.' });
    const hint = findHint(word);
    if (!hint) return setMessage({ text: 'No way down from here. Undo to go back.', tone: 'bad' });
    onRecord(takeHint(record, hint));
    setMessage({ text: 'Take out the glowing tile.' });
  };

  const onGiveUp = () => {
    setConfirming(false);
    onRecord(giveUp(record));
    setMessage(null);
  };

  const prompt = playing ? 'Tap a tile to take that letter out.' : '';
  const hintIndex = playing && record.hint?.word === word ? record.hint.index : -1;

  return (
    <>
      <p className="meta">
        <strong>No. {puzzleNumber}</strong> · {date}
      </p>
      <div className="dials">
        <div className="dial">
          <small>Steps</small>
          <b>{record.steps.length}</b>
        </div>
        <div className="dial">
          <small>Slips</small>
          <b>{record.slips}</b>
        </div>
        <div className="dial">
          <small>Routes</small>
          <b>{total}</b>
        </div>
      </div>

      <div className="frame">
        <div className="felt" role="list" aria-label="Your path">
          {history.length ? (
            history.map((w, i) => (
              <div role="listitem" key={i}>
                <MiniRow word={w} className={dropped && i === history.length - 1 ? 'drop' : ''} />
              </div>
            ))
          ) : (
            <p className="hint-empty">Each word you pass through stacks up here, narrowing as you go.</p>
          )}
          {deadEnd ? <div className="stamp">Dead end</div> : null}
        </div>
      </div>

      <div className={`slip ${message?.tone ?? ''}`} role="status" aria-live="polite">
        {checking ? 'Checking…' : (message?.text ?? prompt)}
      </div>

      {playing ? (
        <section className="controls" aria-label="Controls">
          <div className="rack">
            <div key={shake} className={`slots ${shake ? 'shake' : ''}`} style={{ '--n': word.length } as CSSProperties} role="group" aria-label={`Current word: ${word}`}>
              {[...word].map((c, i) => (
                <button
                  key={`${word}-${i}`}
                  type="button"
                  className={`key ${hintIndex === i ? 'hint' : ''}`}
                  disabled={checking}
                  onClick={() => void tap(i)}
                  aria-label={`Take out ${c.toUpperCase()}, letter ${i + 1}${hintIndex === i ? ' (hint)' : ''}`}
                >
                  {c.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="pushes">
            <button type="button" className="push" disabled={!record.steps.length || checking} onClick={onUndo}>
              Undo
            </button>
            <button type="button" className="push" disabled={checking} onClick={onHint}>
              Hint
            </button>
            <button type="button" className="push red" onClick={() => setConfirming(true)}>
              Give up
            </button>
          </div>
        </section>
      ) : (
        <Result puzzle={puzzle} puzzleNumber={puzzleNumber} record={record} onExpire={onExpire} onToast={onToast} celebrate={celebrate} />
      )}

      <Modal title="Give up?" open={confirming} onClose={() => setConfirming(false)}>
        <p>You’ll see a route down, and today won’t count as solved.</p>
        <div className="modal-actions">
          <button type="button" className="push" onClick={() => setConfirming(false)} data-autofocus>
            Keep going
          </button>
          <button type="button" className="push red" onClick={onGiveUp}>
            Give up
          </button>
        </div>
      </Modal>
    </>
  );
}
