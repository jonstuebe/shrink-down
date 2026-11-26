/** A word as a row of small tiles, as it sits on the felt. */
export function MiniRow({ word, className }: { word: string; className?: string }) {
  return (
    <div className={`hrow ${className ?? ''}`}>
      <span className="sr-only">{word}</span>
      {[...word].map((c, i) => (
        <span key={i} className="mini" aria-hidden="true">
          {c}
        </span>
      ))}
    </div>
  );
}
