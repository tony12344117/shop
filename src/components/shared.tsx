import { useState, type ReactNode } from 'react';

/** 이모지/이미지 썸네일 사각형 — 목록/카드 공용. 이미지 로드 실패 시 이모지 폴백 */
export function Thumb({ emoji, image, size = 46 }: { emoji: string; image?: string | undefined; size?: number }) {
  const [broken, setBroken] = useState(false);
  const fontSize = Math.round(size / 2);
  return (
    <span className="pm-thumb" aria-hidden style={{ width: size, height: size, fontSize }}>
      {image && !broken ? (
        <img className="pm-thumb-img" src={image} alt="" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        emoji
      )}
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

/** 데이터 출처 배지: 실시간 조회 / 직접 입력 / 예시 데이터 */
export function SourceBadge({ product }: { product: { live: boolean; manual?: boolean | undefined } }) {
  const kind = product.live ? 'live' : product.manual ? 'manual' : 'demo';
  return (
    <span className={`pm-source-badge pm-source-badge--${kind}`}>
      {kind === 'live' ? '실시간' : kind === 'manual' ? '직접 입력' : '예시 데이터'}
    </span>
  );
}
