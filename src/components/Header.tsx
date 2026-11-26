import { HelpIcon, SettingsIcon, StatsIcon } from './Icons';

interface HeaderProps {
  onHelp: () => void;
  onStats: () => void;
  onSettings: () => void;
}

/** The brass plaque, flanked by knobs. */
export function Header({ onHelp, onStats, onSettings }: HeaderProps) {
  return (
    <header className="top">
      <button type="button" className="knob" onClick={onHelp} aria-label="How to play">
        <HelpIcon />
      </button>
      <h1 className="plaque">
        <span>Shrink Down</span>
      </h1>
      <button type="button" className="knob" onClick={onStats} aria-label="Statistics">
        <StatsIcon />
      </button>
      <button type="button" className="knob" onClick={onSettings} aria-label="Settings">
        <SettingsIcon />
      </button>
    </header>
  );
}
