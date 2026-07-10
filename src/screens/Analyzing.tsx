import { useProgress } from '@/hooks/useProgress';
import { detectSeller } from '@/data/pricing';
import { fmt } from '@/lib/format';
import { Thumb } from '@/components/shared';
import type { ProductInfo } from '@/types';

const ANALYSIS_MS = 3400;
const DONE_DELAY_MS = 420;
const STEP_LABELS = ['상품 확인', '쿠폰 검색', '카드 할인 계산', '적립 혜택 계산'] as const;

// 분석 단계별 발견 내역 — 상품 데이터에서 생성 (조회 완료 전에는 비워둔다)
function stepDetail(p: ProductInfo | null, i: number): string {
  if (!p) return '';
  const coupon = p.rows.find(r => !r.isPoint && !r.label.includes('카드'));
  const card = p.rows.find(r => r.label.includes('카드'));
  const point = p.rows.find(r => r.isPoint);
  switch (i) {
    case 0: return `${p.name} 확인`;
    case 1: return coupon && coupon.amt !== 0 ? `${coupon.label} ${Math.abs(coupon.amt).toLocaleString('ko-KR')}원 발견` : '적용 가능 쿠폰 없음';
    case 2: return card && card.amt !== 0 ? `토스카드 ${Math.abs(card.amt).toLocaleString('ko-KR')}원 즉시할인` : '카드 할인 없음';
    case 3: return point ? `${point.amt.toLocaleString('ko-KR')}P 적립 예정` : '적립 대상 아님';
    default: return '';
  }
}

function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
}

interface AnalyzingProps {
  /** 실시간 조회 중이면 null — 응답이 오면 카드가 실제 상품으로 채워진다 */
  product: ProductInfo | null;
  link: string;
  onDone: () => void;
  onCancel: () => void;
}

export function Analyzing({ product, link, onDone, onCancel }: AnalyzingProps) {
  const pct = useProgress(ANALYSIS_MS, DONE_DELAY_MS, onDone);
  const stepIdx = pct >= 100 ? 4 : Math.floor(pct / 25);
  // 애니메이션은 끝났는데 조회가 아직이면 100%에서 대기
  const waiting = pct >= 100 && !product;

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
              <span className="pm-pct-sub">{waiting ? '가격 확인 중' : '분석 중'}</span>
            </div>
          </div>
        </div>

        <div className="pm-anlz-card">
          <Thumb emoji={product?.emoji ?? '🔍'} image={product?.image} size={50} />
          <span className="pm-anlz-info">
            <span className="pm-anlz-name">{product ? product.name : '상품 정보 확인 중…'}</span>
            <span className="pm-anlz-meta">
              {product ? `${product.seller} · ${fmt(product.orig)}` : `${detectSeller(link)} · ${hostOf(link)}`}
            </span>
          </span>
        </div>

        <div className="pm-steps">
          {STEP_LABELS.map((label, i) => {
            const done = i < stepIdx;
            const active = i === stepIdx || (waiting && i === STEP_LABELS.length - 1);
            const detail = done ? stepDetail(product, i) : '';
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
                  {detail && <span className="pm-step-detail">{detail}</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="pm-anlz-foot">{waiting ? '판매처 응답을 기다리고 있어요' : '숨은 할인 조합까지 찾고 있어요'}</p>
    </div>
  );
}
