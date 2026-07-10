/** 할인/적립 내역 한 줄 */
export interface DiscountRow {
  icon: string;
  iconBg: string;
  label: string;
  /** 할인은 음수, 적립은 양수 */
  amt: number;
  isPoint?: boolean;
}

export type ProductId =
  | 'airpods'
  | 'standbyme'
  | 'airwrap'
  | 'stanley'
  | 'nb'
  | 'nuptse'
  | 'serum'
  | 'mask';

export type SellerName = '쿠팡' | '네이버쇼핑' | '무신사' | '올리브영';

export interface Product {
  id: ProductId;
  emoji: string;
  name: string;
  seller: SellerName;
  /** 정가 */
  orig: number;
  /** 모든 할인 적용 후 최종 예상 결제가 */
  final: number;
  rows: DiscountRow[];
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
  id: ProductId;
  ts: number;
}

export interface SavedEntry {
  id: ProductId;
  ts: number;
  priceAtSave: number;
}

export interface DBData {
  analyses: AnalysisEntry[];
  saved: SavedEntry[];
  alerts: Partial<Record<ProductId, boolean>>;
}

export type Screen = 'home' | 'analyzing' | 'result' | 'saved';
