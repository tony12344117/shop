import { CATALOG } from '@/data/catalog';
import type { DBData, DemoProductId, ProductInfo } from '@/types';

// ═══════════════════════════════════════════════════════════════
// PriceMate Store — localStorage 기반 영속 데이터 계층
// 불변 업데이트 + subscribe 패턴이라 useSyncExternalStore로 바로 붙는다.
// 분석된 상품(실시간 포함)은 products 맵에 스냅샷으로 저장돼
// 새로고침 후에도 최근 분석/저장 목록이 유지된다.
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
    alerts: {},
    products: {}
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
      if (isValid(parsed)) {
        // 구버전(products 없던 스키마) 마이그레이션
        if (typeof parsed.products !== 'object' || parsed.products === null) parsed.products = {};
        return parsed;
      }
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

/** id → 상품 스냅샷 (데모 상품은 카탈로그에서 폴백) */
export function productOf(data: DBData, id: string): ProductInfo | undefined {
  return data.products[id] ?? CATALOG[id as DemoProductId];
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
  logAnalysis(p: ProductInfo): void {
    setState({
      ...state,
      products: { ...state.products, [p.id]: p },
      analyses: [{ id: p.id, ts: Date.now() }, ...state.analyses.filter(a => a.id !== p.id)].slice(0, MAX_ANALYSES)
    });
  },

  // ── 저장 목록 ──
  isSaved(id: string): boolean {
    return state.saved.some(s => s.id === id);
  },
  addSaved(p: ProductInfo): void {
    if (db.isSaved(p.id)) return;
    setState({
      ...state,
      products: { ...state.products, [p.id]: p },
      saved: [{ id: p.id, ts: Date.now(), priceAtSave: p.final }, ...state.saved]
    });
  },
  removeSaved(id: string): void {
    setState({ ...state, saved: state.saved.filter(s => s.id !== id) });
  },

  // ── 가격 알림 ──
  hasAlert(id: string): boolean {
    return !!state.alerts[id];
  },
  setAlert(id: string, on: boolean): void {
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
  return data.analyses
    .filter(a => a.ts >= t0.getTime())
    .reduce((sum, a) => {
      const p = productOf(data, a.id);
      return p ? sum + (p.orig - p.final) : sum;
    }, 0);
}

/** 저장 상품 전체의 절약 합계 */
export function savedTotal(data: DBData): number {
  return data.saved.reduce((sum, s) => {
    const p = productOf(data, s.id);
    return p ? sum + (p.orig - p.final) : sum;
  }, 0);
}
