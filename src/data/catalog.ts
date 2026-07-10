import type { DemoProductId, ProductInfo, SellerName } from '@/types';

// ─── 상품 카탈로그 (판매처별 mock 상품) ───
export const CATALOG: Record<DemoProductId, ProductInfo> = {
  airpods: {
    id: 'airpods', live: false, emoji: '🎧', name: 'Apple 에어팟 프로 2세대', seller: '쿠팡', orig: 329000, final: 289000,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '쿠폰 할인', amt: -20000 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -15000 },
      { icon: '🪙', iconBg: '#E9F8F0', label: '적립 혜택', amt: 5000, isPoint: true }
    ]
  },
  standbyme: {
    id: 'standbyme', live: false, emoji: '📺', name: 'LG 스탠바이미 27형', seller: '쿠팡', orig: 1099000, final: 899000,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '와우회원 쿠폰', amt: -150000 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -50000 },
      { icon: '🪙', iconBg: '#E9F8F0', label: '적립 혜택', amt: 9000, isPoint: true }
    ]
  },
  airwrap: {
    id: 'airwrap', live: false, emoji: '💨', name: '다이슨 에어랩 멀티 스타일러', seller: '네이버쇼핑', orig: 649000, final: 559000,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '브랜드데이 쿠폰', amt: -60000 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -30000 },
      { icon: '🪙', iconBg: '#E9F8F0', label: '네이버포인트 적립', amt: 11000, isPoint: true }
    ]
  },
  stanley: {
    id: 'stanley', live: false, emoji: '🥤', name: '스탠리 퀜처 텀블러 887ml', seller: '네이버쇼핑', orig: 62000, final: 49600,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '스토어 쿠폰', amt: -9400 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -3000 },
      { icon: '🪙', iconBg: '#E9F8F0', label: '네이버포인트 적립', amt: 990, isPoint: true }
    ]
  },
  nb: {
    id: 'nb', live: false, emoji: '👟', name: '뉴발란스 993 그레이', seller: '무신사', orig: 259000, final: 231000,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '무신사 쿠폰', amt: -18000 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -13000 },
      { icon: '🪙', iconBg: '#E9F8F0', label: '적립금', amt: 3000, isPoint: true }
    ]
  },
  nuptse: {
    id: 'nuptse', live: false, emoji: '🧥', name: '노스페이스 1996 눕시', seller: '무신사', orig: 339000, final: 305100,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '시즌오프 쿠폰', amt: -27000 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -10000 },
      { icon: '🪙', iconBg: '#E9F8F0', label: '적립금', amt: 3100, isPoint: true }
    ]
  },
  serum: {
    id: 'serum', live: false, emoji: '🧴', name: '토리든 다이브인 세럼 50ml', seller: '올리브영', orig: 25000, final: 18900,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '올영세일 쿠폰', amt: -4100 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -2000 }
    ]
  },
  mask: {
    id: 'mask', live: false, emoji: '🎭', name: '메디힐 티트리 마스크팩 30매', seller: '올리브영', orig: 24900, final: 17900,
    rows: [
      { icon: '🎟️', iconBg: '#FEECEE', label: '올영픽 쿠폰', amt: -5000 },
      { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -2000 }
    ]
  }
};

export const PRODUCTS: ProductInfo[] = Object.values(CATALOG);

export const SELLER_HOSTS: ReadonlyArray<{ match: string; seller: SellerName }> = [
  { match: 'coupang', seller: '쿠팡' },
  { match: 'naver', seller: '네이버쇼핑' },
  { match: 'musinsa', seller: '무신사' },
  { match: 'oliveyoung', seller: '올리브영' }
];

/** 홈 화면 예시 링크 칩 */
export const SELLER_CHIPS: ReadonlyArray<{ name: SellerName; url: string }> = [
  { name: '쿠팡', url: 'https://www.coupang.com/vp/products/7335587' },
  { name: '네이버쇼핑', url: 'https://smartstore.naver.com/main/products/512' },
  { name: '무신사', url: 'https://www.musinsa.com/products/3467221' },
  { name: '올리브영', url: 'https://www.oliveyoung.co.kr/goods/A000000178305' }
];
