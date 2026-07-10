import { useEffect, useMemo, useState } from 'react';
import { CATALOG } from '@/data/catalog';
import { getVerdict } from '@/data/pricing';
import { db } from '@/data/store';
import { useDB } from '@/hooks/useDB';
import { useCountUp } from '@/hooks/useCountUp';
import { fmt } from '@/lib/format';
import { useToast } from '@/components/Toast';
import type { ProductId } from '@/types';

interface ResultProps {
  productId: ProductId;
  onBack: () => void;
}

export function Result({ productId, onBack }: ResultProps) {
  const data = useDB();
  const toast = useToast();
  const p = CATALOG[productId];
  const save = p.orig - p.final;
  const savePct = p.orig ? Math.round((save / p.orig) * 100) : 0;

  const counted = useCountUp(save);
  const [barOn, setBarOn] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setBarOn(true), 350);
    return () => clearTimeout(t);
  }, []);

  const verdict = useMemo(() => getVerdict(productId), [productId]);
  const isBuy = verdict.type === 'buy';

  const savedNow = data.saved.some(s => s.id === productId);
  const alertOn = !!data.alerts[productId];

  const onSave = () => {
    if (savedNow) { toast('이미 저장된 상품이에요'); return; }
    db.addSaved(productId);
    toast('저장 목록에 추가했어요');
  };

  const onAlert = () => {
    const on = !alertOn;
    db.setAlert(productId, on);
    toast(on ? '가격이 내려가면 알려드릴게요' : '가격 알림을 껐어요');
  };

  return (
    <div className="pm-screen">
      <header className="pm-result-head">
        <button type="button" className="pm-back-btn" onClick={onBack} aria-label="홈으로 돌아가기">←</button>
        <h1 className="pm-result-title">분석 결과</h1>
      </header>

      <div className="pm-result-scroll">
        {/* 절약 금액이 가장 먼저 — 핵심 경험 */}
        <section className="pm-hero" aria-label="절약 금액">
          <div className="pm-hero-prod">
            <span className="pm-hero-emoji" aria-hidden>{p.emoji}</span>
            <span className="pm-hero-name">{p.name}</span>
          </div>
          <div className="pm-hero-sub">이만큼 아낄 수 있어요</div>
          <div className="pm-hero-amount">{fmt(counted)}</div>
          <div className="pm-hero-pct">정가 대비 {savePct}% 할인</div>
          <div className="pm-bars">
            <div className="pm-bar-row">
              <span className="pm-bar-label">정가</span>
              <span className="pm-bar-track" />
              <span className="pm-bar-val">{fmt(p.orig)}</span>
            </div>
            <div className="pm-bar-row">
              <span className="pm-bar-label pm-bar-label--final">최종가</span>
              <span className="pm-bar-track">
                <span
                  className="pm-bar-fill"
                  style={{ width: barOn && p.orig ? `${Math.round((p.final / p.orig) * 100)}%` : '0%' }}
                />
              </span>
              <span className="pm-bar-val pm-bar-val--final">{fmt(p.final)}</span>
            </div>
          </div>
        </section>

        {/* 구매 판단 — 5초 안에 살지 말지 */}
        <section
          className="pm-verdict"
          style={{ background: isBuy ? '#E9F8F0' : '#FFF4E0' }}
          aria-label="구매 판단"
        >
          <span className="pm-verdict-icon" aria-hidden>{isBuy ? '👍' : '⏳'}</span>
          <span className="pm-verdict-body">
            <span className="pm-verdict-title" style={{ color: isBuy ? '#0BA55D' : '#B25E00' }}>{verdict.title}</span>
            <span className="pm-verdict-desc">{verdict.desc}</span>
          </span>
        </section>

        {/* 할인 내역 */}
        <section className="pm-rows-card" aria-label="할인 내역">
          {p.rows.map(r => (
            <div key={r.label} className="pm-row">
              <span className="pm-row-l">
                <span className="pm-row-icon" aria-hidden style={{ background: r.iconBg }}>{r.icon}</span>
                <span className="pm-row-label">{r.label}</span>
              </span>
              <span className="pm-row-amt" style={{ color: r.isPoint ? '#0BA55D' : '#F04452' }}>
                {(r.amt > 0 ? '+' : '-') + Math.abs(r.amt).toLocaleString('ko-KR') + (r.isPoint ? 'P' : '원')}
              </span>
            </div>
          ))}
          <div className="pm-row">
            <span className="pm-row-total-label">최종 예상 결제가</span>
            <span className="pm-row-total-amt">{fmt(p.final)}</span>
          </div>
        </section>

        <div className="pm-result-actions">
          <button
            type="button"
            className="pm-action-btn"
            onClick={onSave}
            aria-pressed={savedNow}
            style={{
              background: savedNow ? '#E9F8F0' : '#3182F6',
              color: savedNow ? '#0BA55D' : '#FFFFFF'
            }}
          >
            {savedNow ? '저장됨 ✓' : '저장하기'}
          </button>
          <button
            type="button"
            className="pm-action-btn"
            onClick={onAlert}
            aria-pressed={alertOn}
            style={{
              background: alertOn ? '#E8F1FE' : '#FFFFFF',
              color: alertOn ? '#3182F6' : '#4E5968'
            }}
          >
            {alertOn ? '알림 설정됨 🔔' : '가격 알림 설정'}
          </button>
        </div>
      </div>
    </div>
  );
}
