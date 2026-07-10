import { memo } from 'react';
import type { Screen } from '@/types';

interface NavBarProps {
  screen: Screen;
  savedCount: number;
  onHome: () => void;
  onSaved: () => void;
}

export const NavBar = memo(function NavBar({ screen, savedCount, onHome, onSaved }: NavBarProps) {
  return (
    <nav className="pm-nav" aria-label="주 메뉴">
      <button
        type="button"
        className={`pm-nav-btn ${screen === 'home' ? 'is-active' : ''}`}
        onClick={onHome}
        aria-current={screen === 'home' ? 'page' : undefined}
      >
        <span className="pm-nav-icon" aria-hidden>⌂</span>
        <span className="pm-nav-label">홈</span>
      </button>
      <button
        type="button"
        className={`pm-nav-btn ${screen === 'saved' ? 'is-active' : ''}`}
        onClick={onSaved}
        aria-current={screen === 'saved' ? 'page' : undefined}
      >
        <span className="pm-nav-icon pm-nav-icon--saved" aria-hidden>♡</span>
        <span className="pm-nav-label">저장 {savedCount}</span>
      </button>
    </nav>
  );
});
