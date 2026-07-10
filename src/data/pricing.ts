import { CATALOG, PRODUCTS, SELLER_HOSTS } from '@/data/catalog';
import type { PricePoint, Product, ProductId, Verdict } from '@/types';

// 문자열 → 안정적 해시 (같은 링크는 항상 같은 상품으로 풀린다)
function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

// ─── 링크 → 상품 해석 ───
export function resolveProduct(link: string): Product {
  const trimmed = (link || '').trim();
  if (!trimmed) return CATALOG.airpods;
  const lower = trimmed.toLowerCase();
  const hit = SELLER_HOSTS.find(s => lower.includes(s.match));
  const pool = hit ? PRODUCTS.filter(p => p.seller === hit.seller) : PRODUCTS;
  return pool[hash(trimmed) % pool.length] as Product;
}

// ─── 30일 가격 히스토리 (id 기반 결정적 랜덤워크) ───
export function getPriceHistory(id: ProductId): PricePoint[] {
  const p = CATALOG[id];
  let seed = hash(id);
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const pts: PricePoint[] = [];
  let price = p.final * (1 + 0.04 + rand() * 0.06); // 30일 전엔 다소 비쌌다고 가정
  for (let d = 30; d >= 1; d--) {
    price = Math.max(p.final * 0.97, price + (rand() - 0.55) * p.final * 0.012);
    pts.push({ day: d, price: Math.round(price / 100) * 100 });
  }
  pts.push({ day: 0, price: p.final }); // 오늘 = 현재 최종가
  return pts;
}

/** 히스토리 요약 — 결과 화면 그래프와 판단 카드가 함께 쓴다 */
export interface HistoryStats {
  points: PricePoint[];
  min30: number;
  max30: number;
  avg30: number;
  today: number;
}

export function getHistoryStats(id: ProductId): HistoryStats {
  const points = getPriceHistory(id);
  const prices = points.map(h => h.price);
  return {
    points,
    min30: Math.min(...prices),
    max30: Math.max(...prices),
    avg30: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
    today: prices[prices.length - 1] as number
  };
}

// ─── 구매 판단 (가격 히스토리 기반 계산) ───
export function getVerdict(id: ProductId): Verdict {
  const { min30, avg30, today } = getHistoryStats(id);
  const nearLow = today <= min30 * 1.02;
  const diffPct = Math.round(((today - min30) / min30) * 100);
  return nearLow
    ? {
        type: 'buy', title: '지금 구매 추천',
        desc: `최근 30일 최저가(${min30.toLocaleString('ko-KR')}원) 대비 ${diffPct <= 0 ? '역대 최저' : `${diffPct}% 이내`}예요. 쿠폰이 곧 만료돼 지금 사는 게 유리해요.`
      }
    : {
        type: 'wait', title: '조금 기다리면 더 저렴해질 수 있어요',
        desc: `최근 30일 평균가 ${avg30.toLocaleString('ko-KR')}원보다 높은 구간이에요. 다음 카드사 프로모션을 기다려 보세요.`
      };
}

/** 절약액 (정가 − 최종가) */
export function getSaveAmount(id: ProductId): number {
  const p = CATALOG[id];
  return p.orig - p.final;
}
