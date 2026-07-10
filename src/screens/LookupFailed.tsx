import { useState, type FormEvent } from 'react';
import { detectSeller } from '@/data/pricing';

function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '');
  } catch {
    return link;
  }
}

interface LookupFailedProps {
  link: string;
  onManual: (name: string, price: number) => void;
  onDemo: () => void;
  onRetry: () => void;
  onCancel: () => void;
}

/**
 * 실시간 조회 실패 화면 — 엉뚱한 상품을 대신 보여주지 않고 정직하게 알린 뒤,
 * 상품명·가격을 직접 입력받아 실제 가격 기반으로 분석을 이어간다.
 */
export function LookupFailed({ link, onManual, onDemo, onRetry, onCancel }: LookupFailedProps) {
  const [name, setName] = useState('');
  const [priceTxt, setPriceTxt] = useState('');
  const price = Number(priceTxt.replace(/[^\d]/g, ''));
  const canSubmit = name.trim().length > 0 && price > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (canSubmit) onManual(name.trim(), price);
  };

  const onPrice = (v: string) => {
    const digits = v.replace(/[^\d]/g, '').slice(0, 9);
    setPriceTxt(digits ? Number(digits).toLocaleString('ko-KR') : '');
  };

  return (
    <div className="pm-screen">
      <header className="pm-result-head">
        <button type="button" className="pm-back-btn" onClick={onCancel} aria-label="홈으로 돌아가기">←</button>
        <h1 className="pm-result-title">가격 분석</h1>
      </header>

      <div className="pm-result-scroll">
        <section className="pm-fail-card" aria-label="조회 실패 안내">
          <span className="pm-fail-emoji" aria-hidden>🔌</span>
          <span className="pm-fail-title">실제 가격을 가져오지 못했어요</span>
          <span className="pm-fail-desc">
            <b>{hostOf(link)}</b>{detectSeller(link) !== '기타' ? ` (${detectSeller(link)})` : ''} 페이지 조회가 막혀 있어요.
            판매처가 자동 접근을 차단했거나, 지금 환경에서 외부 조회가 제한된 상태예요.
          </span>
          <button type="button" className="pm-fail-retry" onClick={onRetry}>다시 시도</button>
        </section>

        <form className="pm-manual-card" onSubmit={submit} noValidate>
          <div className="pm-manual-head">
            <h2 className="pm-manual-title">가격을 직접 입력해 주세요</h2>
            <span className="pm-manual-sub">상품 페이지에 보이는 판매가를 그대로 넣으면 혜택을 계산해 드려요</span>
          </div>
          <label className="pm-manual-label" htmlFor="pm-manual-name">상품명</label>
          <div className="pm-input-row">
            <input
              id="pm-manual-name"
              className="pm-input"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="예) 나이키 에어포스 1 '07"
              autoComplete="off"
            />
          </div>
          <label className="pm-manual-label" htmlFor="pm-manual-price">판매가</label>
          <div className="pm-input-row">
            <input
              id="pm-manual-price"
              className="pm-input"
              inputMode="numeric"
              value={priceTxt}
              onChange={e => onPrice(e.target.value)}
              placeholder="예) 139,000"
              autoComplete="off"
            />
            <span className="pm-manual-won">원</span>
          </div>
          <button type="submit" className="pm-analyze-btn" disabled={!canSubmit}>
            이 가격으로 분석하기
          </button>
          <button type="button" className="pm-demo-btn" onClick={onDemo}>
            예시 상품으로 둘러보기
          </button>
        </form>
      </div>
    </div>
  );
}
