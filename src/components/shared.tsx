import type { ReactNode } from 'react';

/** 이모지 썸네일 사각형 — 목록/카드 공용 */
export function Thumb({ emoji, size = 46 }: { emoji: string; size?: number }) {
  const fontSize = Math.round(size / 2);
  return (
    <span className="pm-thumb" aria-hidden style={{ width: size, height: size, fontSize }}>
      {emoji}
    </span>
  );
}

/** 빈 상태 카드 — 최근 분석/저장 목록 공용 */
export function EmptyState({ emoji, title, desc, large = false }: {
  emoji: string;
  title: string;
  desc: ReactNode;
  large?: boolean;
}) {
  return (
    <div className={`pm-empty ${large ? 'pm-empty--large' : ''}`}>
      <span className="pm-empty-emoji" aria-hidden>{emoji}</span>
      <span className="pm-empty-title">{title}</span>
      <span className="pm-empty-desc">{desc}</span>
    </div>
  );
}
