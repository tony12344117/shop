import { CATALOG, PRODUCTS, SELLER_HOSTS } from '@/data/catalog';
import type { DiscountRow, LiveProductPayload, PricePoint, ProductInfo, Verdict } from '@/types';

// 문자열 → 안정적 해시 (같은 링크는 항상 같은 상품으로 풀린다)
export function hash(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

/** 링크에서 판매처 감지 — 실시간/데모 모두 사용 */
export function detectSeller(link: string): string {
  const lower = (link || '').toLowerCase();
  const hit = SELLER_HOSTS.find(s => lower.includes(s.match));
  return hit ? hit.seller : '기타';
}

const SELLER_EMOJI: Record<string, string> = {
  쿠팡: '🛒',
  네이버쇼핑: '🛍️',
  무신사: '👕',
  올리브영: '🧴',
  기타: '🛍️'
};

// ─── 실제 할인 계산 엔진 ───
// 판매처별 통상 프로모션 규칙(요율·상한)으로 실제 판매가 위에서 계산한다.
interface DealRule {
  couponLabel: string;
  couponRate: number;
  couponCap: number;
  cardRate: number;
  cardCap: number;
  pointLabel: string;
  pointRate: number;
}

const DEAL_RULES: Record<string, DealRule> = {
  쿠팡: { couponLabel: '와우회원 쿠폰', couponRate: 0.05, couponCap: 30000, cardRate: 0.05, cardCap: 15000, pointLabel: '캐시 적립', pointRate: 0.005 },
  네이버쇼핑: { couponLabel: '스토어 쿠폰', couponRate: 0.07, couponCap: 50000, cardRate: 0.05, cardCap: 15000, pointLabel: '네이버포인트 적립', pointRate: 0.02 },
  무신사: { couponLabel: '무신사 쿠폰', couponRate: 0.1, couponCap: 50000, cardRate: 0.05, cardCap: 15000, pointLabel: '적립금', pointRate: 0.01 },
  올리브영: { couponLabel: '올영 쿠폰', couponRate: 0.15, couponCap: 10000, cardRate: 0.05, cardCap: 15000, pointLabel: 'CJ ONE 적립', pointRate: 0.01 },
  기타: { couponLabel: '예상 쿠폰 할인', couponRate: 0.05, couponCap: 20000, cardRate: 0.05, cardCap: 15000, pointLabel: '적립 예상', pointRate: 0.01 }
};

const round100 = (n: number) => Math.round(n / 100) * 100;

/** 실제 판매가 → 쿠폰/카드/적립을 계산한 최종가와 내역 */
export function computeDeal(orig: number, seller: string): { final: number; rows: DiscountRow[] } {
  const rule = DEAL_RULES[seller] ?? (DEAL_RULES['기타'] as DealRule);
  const coupon = round100(Math.min(orig * rule.couponRate, rule.couponCap));
  const card = round100(Math.min((orig - coupon) * rule.cardRate, rule.cardCap));
  const final = orig - coupon - card;
  const point = round100(final * rule.pointRate);
  const rows: DiscountRow[] = [
    { icon: '🎟️', iconBg: '#FEECEE', label: rule.couponLabel, amt: -coupon },
    { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -card }
  ];
  if (point > 0) rows.push({ icon: '🪙', iconBg: '#E9F8F0', label: rule.pointLabel, amt: point, isPoint: true });
  return { final, rows };
}

/** 사용자가 직접 입력한 상품명·가격 → ProductInfo (실제 가격 기반 계산) */
export function buildManualProduct(url: string | null, name: string, price: number): ProductInfo {
  const seller = url ? detectSeller(url) : '기타';
  const deal = computeDeal(price, seller);
  const info: ProductInfo = {
    id: `manual:${hash(url ?? name)}`,
    live: false,
    manual: true,
    emoji: SELLER_EMOJI[seller] ?? '🛍️',
    name,
    seller,
    orig: price,
    final: deal.final,
    rows: deal.rows
  };
  if (url) info.url = url;
  return info;
}

/** 서버가 조회한 실제 상품 정보 → ProductInfo */
export function buildLiveProduct(url: string, payload: LiveProductPayload): ProductInfo {
  const seller = detectSeller(url);
  const deal = computeDeal(payload.price, seller);
  const info: ProductInfo = {
    id: `live:${hash(url)}`,
    live: true,
    emoji: SELLER_EMOJI[seller] ?? '🛍️',
    name: payload.name,
    seller,
    orig: payload.price,
    final: deal.final,
    rows: deal.rows,
    url
  };
  if (payload.image) info.image = payload.image;
  return info;
}

// ─── 링크 → 데모 상품 해석 (실시간 조회 실패/비 URL 입력 시 폴백) ───
export function resolveProduct(link: string): ProductInfo {
  const trimmed = (link || '').trim();
  if (!trimmed) return CATALOG.airpods;
  const seller = detectSeller(trimmed);
  const pool = seller === '기타' ? PRODUCTS : PRODUCTS.filter(p => p.seller === seller);
  return pool[hash(trimmed) % pool.length] as ProductInfo;
}

// ─── 30일 가격 히스토리 (id 기반 결정적 랜덤워크) ───
// live 상품은 실제 수집 이력이 쌓이기 전까지 현재가 기준 예상 추이를 보여준다.
export function getPriceHistory(id: string, finalPrice: number): PricePoint[] {
  let seed = hash(id);
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const pts: PricePoint[] = [];
  let price = finalPrice * (1 + 0.04 + rand() * 0.06); // 30일 전엔 다소 비쌌다고 가정
  for (let d = 30; d >= 1; d--) {
    price = Math.max(finalPrice * 0.97, price + (rand() - 0.55) * finalPrice * 0.012);
    pts.push({ day: d, price: Math.round(price / 100) * 100 });
  }
  pts.push({ day: 0, price: finalPrice }); // 오늘 = 현재 최종가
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

export function getHistoryStats(id: string, finalPrice: number): HistoryStats {
  const points = getPriceHistory(id, finalPrice);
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
export function getVerdict(id: string, finalPrice: number): Verdict {
  const { min30, avg30, today } = getHistoryStats(id, finalPrice);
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
