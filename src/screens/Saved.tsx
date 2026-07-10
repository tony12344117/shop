import { memo } from 'react';
import { CATALOG } from '@/data/catalog';
import { getVerdict } from '@/data/pricing';
import { db, savedTotal } from '@/data/store';
import { useDB } from '@/hooks/useDB';
import { fmt } from '@/lib/format';
import { useToast } from '@/components/Toast';
import { EmptyState, Thumb } from '@/components/shared';
import type { SavedEntry } from '@/types';

interface SavedProps {
  onAnalyze: (link: string) => void;
}

export function Saved({ onAnalyze }: SavedProps) {
  const data = useDB();
  const toast = useToast();

  const remove = (id: SavedEntry['id']) => {
    db.removeSaved(id);
    toast('저장 목록에서 삭제했어요');
  };

  return (
    <div className="pm-screen">
      <header className="pm-saved-head">
        <h1 className="pm-saved-title">저장한 상품</h1>
        <span className="pm-saved-sub">
          총 {data.saved.length}개 · 지금 다 사면 <b>{fmt(savedTotal(data))}</b> 아껴요
        </span>
      </header>
      <div className="pm-saved-scroll">
        {data.saved.length > 0 ? (
          data.saved.map(s => (
            <SavedItem
              key={s.id}
              entry={s}
              alertOn={!!data.alerts[s.id]}
              onOpen={onAnalyze}
              onRemove={remove}
            />
          ))
        ) : (
          <EmptyState
            large
            emoji="🤍"
            title="저장한 상품이 없어요"
            desc={<>분석 결과에서 저장하면<br />가격 변화를 계속 지켜봐 드려요</>}
          />
        )}
      </div>
    </div>
  );
}

interface SavedItemProps {
  entry: SavedEntry;
  alertOn: boolean;
  onOpen: (link: string) => void;
  onRemove: (id: SavedEntry['id']) => void;
}

const SavedItem = memo(function SavedItem({ entry: s, alertOn, onOpen, onRemove }: SavedItemProps) {
  const sp = CATALOG[s.id];
  const diff = sp.final - s.priceAtSave;
  const verdict = getVerdict(s.id);
  const deltaTxt = diff < 0 ? `▼ ${fmt(-diff)} 하락` : diff > 0 ? `▲ ${fmt(diff)} 상승` : '가격 변동 없음';
  const deltaColor = diff < 0 ? '#3182F6' : diff > 0 ? '#F04452' : '#4E5968';
  const deltaBg = diff < 0 ? '#E8F1FE' : diff > 0 ? '#FEECEE' : '#F2F4F6';

  return (
    <div
      className="pm-saved-item"
      role="button"
      tabIndex={0}
      onClick={() => onOpen(`${sp.seller} ${sp.id}`)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(`${sp.seller} ${sp.id}`); } }}
      aria-label={`${sp.name} 다시 분석`}
    >
      <span className="pm-saved-item-top">
        <Thumb emoji={sp.emoji} />
        <span className="pm-item-body">
          <span className="pm-item-name">{sp.name}</span>
          <span className="pm-item-meta">{sp.seller} · {alertOn ? '🔔 알림 켜짐' : '알림 꺼짐'}</span>
        </span>
        <span className="pm-saved-item-right">
          <span className="pm-saved-price">{fmt(sp.final)}</span>
          <button
            type="button"
            className="pm-remove-btn"
            aria-label={`${sp.name} 저장 삭제`}
            onClick={e => { e.stopPropagation(); onRemove(s.id); }}
          >
            ✕
          </button>
        </span>
      </span>
      <span className="pm-saved-item-tags">
        <span className="pm-tag" style={{ color: deltaColor, background: deltaBg }}>{deltaTxt}</span>
        <span className="pm-tag pm-tag--status">{verdict.type === 'buy' ? '지금이 살 때' : '할인 대기 중'}</span>
        <span className="pm-tag-spacer" />
        <span className="pm-saved-save">{fmt(sp.orig - sp.final)}↓</span>
      </span>
    </div>
  );
});
