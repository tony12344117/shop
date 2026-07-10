import { memo, useState, type FormEvent } from 'react';
import { SELLER_CHIPS } from '@/data/catalog';
import { CATALOG } from '@/data/catalog';
import { monthSaved } from '@/data/store';
import { useDB } from '@/hooks/useDB';
import { fmt } from '@/lib/format';
import { useToast } from '@/components/Toast';
import { EmptyState, Thumb } from '@/components/shared';
import type { Product } from '@/types';

const EXAMPLE_LINK = 'https://www.coupang.com/vp/products/7335587';

interface HomeProps {
  onAnalyze: (link: string) => void;
}

export function Home({ onAnalyze }: HomeProps) {
  const data = useDB();
  const toast = useToast();
  const [link, setLink] = useState('');

  const recents = data.analyses.slice(0, 4).map(a => CATALOG[a.id]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onAnalyze(link);
  };

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t && t.trim()) {
        setLink(t.trim());
        toast('클립보드 링크를 붙여넣었어요');
        return;
      }
    } catch {
      /* 권한 없음 → 예시 링크 */
    }
    setLink(EXAMPLE_LINK);
    toast('예시 링크를 넣었어요');
  };

  return (
    <div className="pm-screen">
      <header className="pm-home-head">
        <div className="pm-logo">
          <span className="pm-logo-mark" aria-hidden>₩</span>
          <span className="pm-logo-name">PriceMate</span>
        </div>
        <span className="pm-month-chip">이번 달 {fmt(monthSaved(data))} 절약</span>
      </header>

      <div className="pm-home-scroll">
        <h1 className="pm-headline">지금 사는 가격,<br />진짜 최저가일까요?</h1>

        <form className="pm-search-card" onSubmit={submit}>
          <div className="pm-input-row">
            <span className="pm-input-icon" aria-hidden>⧉</span>
            <input
              className="pm-input"
              type="url"
              inputMode="url"
              enterKeyHint="go"
              autoComplete="off"
              value={link}
              onChange={e => setLink(e.target.value)}
              placeholder="상품 링크를 붙여넣어 주세요"
              aria-label="상품 링크"
            />
            <button type="button" className="pm-paste-btn" onClick={paste}>붙여넣기</button>
          </div>
          <div className="pm-chip-row" role="group" aria-label="판매처 예시 링크">
            {SELLER_CHIPS.map(c => (
              <button
                key={c.name}
                type="button"
                className="pm-chip"
                onClick={() => { setLink(c.url); toast(`${c.name} 예시 링크를 넣었어요`); }}
              >
                {c.name}
              </button>
            ))}
          </div>
          <button type="submit" className="pm-analyze-btn">가격 분석하기</button>
          <p className="pm-hint">판매처 칩을 눌러 예시 링크로 바로 체험할 수 있어요</p>
        </form>

        <section className="pm-recent" aria-label="최근 분석 상품">
          <div className="pm-section-head">
            <h2 className="pm-section-title">최근 분석 상품</h2>
            <span className="pm-section-sub">탭하면 다시 분석해요</span>
          </div>
          {recents.length > 0 ? (
            recents.map(p => <RecentItem key={p.id} product={p} onOpen={onAnalyze} />)
          ) : (
            <EmptyState emoji="🔍" title="아직 분석한 상품이 없어요" desc="링크를 붙여넣고 첫 분석을 시작해 보세요" />
          )}
        </section>
      </div>
    </div>
  );
}

const RecentItem = memo(function RecentItem({ product: p, onOpen }: { product: Product; onOpen: (link: string) => void }) {
  return (
    <button type="button" className="pm-recent-item" onClick={() => onOpen(`${p.seller} ${p.id}`)}>
      <Thumb emoji={p.emoji} />
      <span className="pm-item-body">
        <span className="pm-item-name">{p.name}</span>
        <span className="pm-item-meta">{p.seller} · {fmt(p.final)}</span>
      </span>
      <span className="pm-save-badge">{fmt(p.orig - p.final)}↓</span>
    </button>
  );
});
