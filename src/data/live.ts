import { buildLiveProduct } from '@/data/pricing';
import type { LiveProductPayload, ProductInfo } from '@/types';

const FETCH_TIMEOUT_MS = 10_000;

/** 입력이 실시간 조회 가능한 상품 링크인지 */
export function parseProductUrl(link: string): string | null {
  const trimmed = (link || '').trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    return new URL(trimmed).toString();
  } catch {
    return null;
  }
}

function isPayload(raw: unknown): raw is LiveProductPayload {
  if (typeof raw !== 'object' || raw === null) return false;
  const d = raw as Record<string, unknown>;
  return typeof d.name === 'string' && d.name.length > 0 && typeof d.price === 'number' && d.price > 0;
}

/**
 * 서버 API(/api/product)로 실제 상품 페이지에서 상품명·가격을 조회한다.
 * 실패(네트워크·차단·미지원 페이지)하면 null — 호출부가 데모 데이터로 폴백한다.
 */
export async function fetchLiveProduct(url: string): Promise<ProductInfo | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`/api/product?url=${encodeURIComponent(url)}`, { signal: ctrl.signal });
    if (!res.ok) return null;
    const payload: unknown = await res.json();
    if (!isPayload(payload)) return null;
    return buildLiveProduct(url, payload);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
