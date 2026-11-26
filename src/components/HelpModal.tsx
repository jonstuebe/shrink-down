import { Modal } from './Modal';
import { MiniRow } from './MiniRow';

export function HelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal
      title="How to play"
      open={open}
      onClose={onClose}
      footer={
        <button className="push red wide" type="button" onClick={onClose} data-autofocus>
          Start playing
        </button>
      }
    >
      <p>Tap a tile to take that letter out. What’s left has to be a real word, and the order of the letters never changes.</p>
      <p>
        Keep going until you’re down to a single <b>A</b> or <b>I</b>. For example:
      </p>
      <ol className="steps example" aria-label="Example: planets, planet, plane, plan, pan, an, a">
        {['planets', 'planet', 'plane', 'plan', 'pan', 'an', 'a'].map((w) => (
          <li key={w}>
            <MiniRow word={w} />
          </li>
        ))}
      </ol>
      <p className="muted">
        Slips are wrong taps, undos and hints. Up to 2 slips earns three stars, up to 5 earns two. Some branches look fine but dead-end, so plan ahead.
      </p>
      <p className="muted">
        Everyone gets the same word each day: shorter early in the week, longest on Sunday. Word list based on SCOWL by Kevin Atkinson.
      </p>
    </Modal>
  );
}
