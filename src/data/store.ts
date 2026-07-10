import { CATALOG } from '@/data/catalog';
import { getSaveAmount } from '@/data/pricing';
import type { DBData, ProductId } from '@/types';

// ═══════════════════════════════════════════════════════════════
// PriceMate Store — localStorage 기반 영속 데이터 계층
// 불변 업데이트 + subscribe 패턴이라 useSyncExternalStore로 바로 붙는다.
// ═══════════════════════════════════════════════════════════════

const STORE_KEY = 'pricemate.db.v1';
const MAX_ANALYSES = 10;

function seed(): DBData {
  const now = Date.now();
  const day = 86_400_000;
  return {
    analyses: [
      { id: 'nb', ts: now - day },
      { id: 'serum', ts: now - 2 * day }
    ],
    saved: [
      { id: 'nb', ts: now - day, priceAtSave: 243000 }, // 저장 후 가격 하락 시나리오
      { id: 'serum', ts: now - 2 * day, priceAtSave: 18900 }
    ],
    alerts: {}
  };
}

function isValid(raw: unknown): raw is DBData {
  if (typeof raw !== 'object' || raw === null) return false;
  const d = raw as Record<string, unknown>;
  return Array.isArray(d.analyses) && Array.isArray(d.saved) && typeof d.alerts === 'object' && d.alerts !== null;
}

function load(): DBData {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValid(parsed)) return parsed;
    }
  } catch {
    /* 손상된 데이터 → 초기화 */
  }
  const s = seed();
  persist(s);
  return s;
}

function persist(data: DBData): void {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
  } catch {
    /* 저장 불가 환경(시크릿 모드 등) 무시 */
  }
}

let state: DBData = load();
const listeners = new Set<() => void>();

function setState(next: DBData): void {
  state = next;
  persist(state);
  listeners.forEach(l => l());
}

export const db = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot(): DBData {
    return state;
  },

  // ── 분석 기록 ──
  logAnalysis(id: ProductId): void {
    setState({
      ...state,
      analyses: [{ id, ts: Date.now() }, ...state.analyses.filter(a => a.id !== id)].slice(0, MAX_ANALYSES)
    });
  },

  // ── 저장 목록 ──
  isSaved(id: ProductId): boolean {
    return state.saved.some(s => s.id === id);
  },
  addSaved(id: ProductId): void {
    if (db.isSaved(id)) return;
    setState({
      ...state,
      saved: [{ id, ts: Date.now(), priceAtSave: CATALOG[id].final }, ...state.saved]
    });
  },
  removeSaved(id: ProductId): void {
    setState({ ...state, saved: state.saved.filter(s => s.id !== id) });
  },

  // ── 가격 알림 ──
  hasAlert(id: ProductId): boolean {
    return !!state.alerts[id];
  },
  setAlert(id: ProductId, on: boolean): void {
    const alerts = { ...state.alerts };
    if (on) alerts[id] = true;
    else delete alerts[id];
    setState({ ...state, alerts });
  }
};

// ── 파생 값 (컴포넌트에서 스냅샷 기반으로 호출) ──

/** 이번 달 분석으로 아낀 금액 합계 */
export function monthSaved(data: DBData): number {
  const t0 = new Date();
  t0.setDate(1);
  t0.setHours(0, 0, 0, 0);
  return data.analyses.filter(a => a.ts >= t0.getTime()).reduce((sum, a) => sum + getSaveAmount(a.id), 0);
}

/** 저장 상품 전체의 절약 합계 */
export function savedTotal(data: DBData): number {
  return data.saved.reduce((sum, s) => sum + getSaveAmount(s.id), 0);
}
