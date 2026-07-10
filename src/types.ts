/** 할인/적립 내역 한 줄 */
export interface DiscountRow {
  icon: string;
  iconBg: string;
  label: string;
  /** 할인은 음수, 적립은 양수 */
  amt: number;
  isPoint?: boolean;
}

/** 데모 카탈로그의 고정 상품 id */
export type DemoProductId =
  | 'airpods'
  | 'standbyme'
  | 'airwrap'
  | 'stanley'
  | 'nb'
  | 'nuptse'
  | 'serum'
  | 'mask';

export type SellerName = '쿠팡' | '네이버쇼핑' | '무신사' | '올리브영';

/**
 * 분석된 상품 — 실시간 조회(live)와 데모 카탈로그 모두 이 형태로 흐른다.
 * live 상품의 id는 `live:<url hash>` 형태의 문자열.
 */
export interface ProductInfo {
  id: string;
  emoji: string;
  name: string;
  seller: string;
  /** 정가(판매가) */
  orig: number;
  /** 모든 할인 적용 후 최종 예상 결제가 */
  final: number;
  rows: DiscountRow[];
  /** 상품 이미지 (실시간 조회 시 og:image) */
  image?: string;
  /** 원본 상품 링크 — 재분석에 사용 */
  url?: string;
  /** true면 실제 상품 페이지에서 조회한 데이터 */
  live: boolean;
  /** true면 사용자가 직접 입력한 상품명·가격 */
  manual?: boolean;
}

/** /api/product 응답 — 서버가 상품 페이지에서 추출한 원시 정보 */
export interface LiveProductPayload {
  name: string;
  price: number;
  image?: string;
}

export interface PricePoint {
  /** 오늘로부터 며칠 전인지 (0 = 오늘) */
  day: number;
  price: number;
}

export interface Verdict {
  type: 'buy' | 'wait';
  title: string;
  desc: string;
}

export interface AnalysisEntry {
  id: string;
  ts: number;
}

export interface SavedEntry {
  id: string;
  ts: number;
  priceAtSave: number;
}

export interface DBData {
  analyses: AnalysisEntry[];
  saved: SavedEntry[];
  alerts: Record<string, boolean>;
  /** 분석된 상품 스냅샷 — live 상품도 새로고침 후 목록에 남는다 */
  products: Record<string, ProductInfo>;
}

export type Screen = 'home' | 'analyzing' | 'failed' | 'result' | 'saved';
