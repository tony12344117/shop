import { CATALOG } from '@/data/catalog';
import { useProgress } from '@/hooks/useProgress';
import { fmt } from '@/lib/format';
import type { Product, ProductId } from '@/types';

const ANALYSIS_MS = 3400;
const DONE_DELAY_MS = 420;
const STEP_LABELS = ['상품 확인', '쿠폰 검색', '카드 할인 계산', '적립 혜택 계산'] as const;

// 분석 단계별 발견 내역 — 상품 데이터에서 생성
function stepDetail(p: Product, i: number): string {
  const coupons = p.rows.filter(r => !r.isPoint && r.label.includes('쿠폰'));
  const card = p.rows.find(r => r.label.includes('카드'));
  const point = p.rows.find(r => r.isPoint);
  switch (i) {
    case 0: return `${p.name} 확인`;
    case 1: return coupons.length ? `적용 가능 쿠폰 ${coupons.length}개 발견` : '적용 가능 쿠폰 없음';
    case 2: return card ? `토스카드 ${Math.abs(card.amt).toLocaleString('ko-KR')}원 즉시할인` : '카드 할인 없음';
    case 3: return point ? `${point.amt.toLocaleString('ko-KR')}P 적립 예정` : '적립 대상 아님';
    default: return '';
  }
}

interface AnalyzingProps {
  productId: ProductId;
  onDone: () => void;
  onCancel: () => void;
}

export function Analyzing({ productId, onDone, onCancel }: AnalyzingProps) {
  const p = CATALOG[productId];
  const pct = useProgress(ANALYSIS_MS, DONE_DELAY_MS, onDone);
  const stepIdx = pct >= 100 ? 4 : Math.floor(pct / 25);

  return (
    <div className="pm-anlz">
      <div className="pm-anlz-top">
        <button type="button" className="pm-cancel-btn" onClick={onCancel}>취소</button>
      </div>
      <div className="pm-anlz-body">
        <div className="pm-ring-wrap">
          <div
            className="pm-ring"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="분석 진행률"
            style={{ background: `conic-gradient(#3182F6 ${pct}%, #E5E8EB 0)` }}
          >
            <div className="pm-ring-inner">
              <span className="pm-pct">{pct}%</span>
              <span className="pm-pct-sub">분석 중</span>
            </div>
          </div>
        </div>

        <div className="pm-anlz-card">
          <Thumb50 emoji={p.emoji} />
          <span className="pm-anlz-info">
            <span className="pm-anlz-name">{p.name}</span>
            <span className="pm-anlz-meta">{p.seller} · {fmt(p.orig)}</span>
          </span>
        </div>

        <div className="pm-steps">
          {STEP_LABELS.map((label, i) => {
            const done = i < stepIdx;
            const active = i === stepIdx;
            return (
              <div key={label} className="pm-step" style={{ opacity: done || active ? 1 : 0.5 }}>
                <span
                  className="pm-step-icon"
                  aria-hidden
                  style={{
                    background: done ? '#0BA55D' : active ? '#3182F6' : '#E5E8EB',
                    color: done || active ? '#FFFFFF' : '#8B95A1',
                    animation: active ? 'pmPulse 1s ease infinite' : 'none'
                  }}
                >
                  {done ? '✓' : i + 1}
                </span>
                <span className="pm-step-body">
                  <span className="pm-step-label" style={{ color: done || active ? '#191F28' : '#8B95A1' }}>{label}</span>
                  {done && <span className="pm-step-detail">{stepDetail(p, i)}</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="pm-anlz-foot">숨은 할인 조합까지 찾고 있어요</p>
    </div>
  );
}

function Thumb50({ emoji }: { emoji: string }) {
  return <span className="pm-thumb" aria-hidden style={{ width: 50, height: 50, fontSize: 25 }}>{emoji}</span>;
}
