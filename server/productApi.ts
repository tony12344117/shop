import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import type { IncomingMessage, ServerResponse } from 'node:http';

// ═══════════════════════════════════════════════════════════════
// /api/product?url=<상품 링크>
// 상품 페이지를 서버에서 가져와 JSON-LD/OpenGraph에서 상품명·가격·이미지를
// 추출한다. 브라우저의 CORS 제약을 우회하는 유일한 경로라 dev/preview 서버에
// 미들웨어로 붙고, 실배포에서는 동일 로직을 서버리스 함수로 옮기면 된다.
// ═══════════════════════════════════════════════════════════════

const FETCH_TIMEOUT_MS = 10_000;
const MAX_BODY_BYTES = 1_500_000;
const MAX_REDIRECTS = 3;
const UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

// 테스트 환경에서 로컬 mock 쇼핑몰을 허용할 때만 1로 설정한다
const ALLOW_LOCAL = process.env.PRICEMATE_ALLOW_LOCAL === '1';

export interface ExtractedProduct {
  name: string;
  price: number;
  image?: string;
}

// ─── SSRF 가드: 사설/루프백 대역으로의 요청을 거부한다 ───
function isPrivateIp(ip: string): boolean {
  if (ip === '::1' || ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80')) return true;
  const m = ip.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return (
    a === 127 || a === 10 || a === 0 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127)
  );
}

async function assertSafeUrl(url: URL): Promise<void> {
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('http(s) 링크만 지원해요');
  if (ALLOW_LOCAL) return;
  const host = url.hostname;
  if (host === 'localhost' || host.endsWith('.local')) throw new Error('허용되지 않는 주소예요');
  const ip = isIP(host) ? host : (await lookup(host)).address;
  if (isPrivateIp(ip)) throw new Error('허용되지 않는 주소예요');
}

// ─── 페이지 가져오기 (리다이렉트 hop마다 재검증) ───
async function fetchPage(rawUrl: string): Promise<string> {
  let url = new URL(rawUrl);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertSafeUrl(url);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        redirect: 'manual',
        signal: ctrl.signal,
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' }
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) throw new Error('리다이렉트 주소가 없어요');
        url = new URL(loc, url);
        continue;
      }
      if (!res.ok) throw new Error(`상품 페이지 응답 ${res.status}`);
      const reader = res.body?.getReader();
      if (!reader) return '';
      const chunks: Uint8Array[] = [];
      let size = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        size += value.byteLength;
        if (size >= MAX_BODY_BYTES) { void reader.cancel(); break; }
      }
      return Buffer.concat(chunks).toString('utf8');
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error('리다이렉트가 너무 많아요');
}

// ─── 상품 정보 추출: JSON-LD → OpenGraph → <title> 순서 ───
function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
    .trim();
}

function metaContent(html: string, property: string): string | undefined {
  const re = new RegExp(
    `<meta[^>]+(?:property|name)=["']${property}["'][^>]*content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${property}["']`,
    'i'
  );
  const m = html.match(re);
  const v = m?.[1] ?? m?.[2];
  return v ? decodeEntities(v) : undefined;
}

function parsePrice(v: unknown): number | undefined {
  if (typeof v === 'number' && v > 0) return Math.round(v);
  if (typeof v === 'string') {
    const n = Number(v.replace(/[^\d.]/g, ''));
    if (Number.isFinite(n) && n > 0) return Math.round(n);
  }
  return undefined;
}

interface JsonLdNode {
  '@type'?: string | string[];
  '@graph'?: JsonLdNode[];
  name?: unknown;
  image?: unknown;
  offers?: unknown;
  price?: unknown;
  lowPrice?: unknown;
}

function findProductNode(node: unknown): JsonLdNode | undefined {
  if (Array.isArray(node)) {
    for (const n of node) {
      const hit = findProductNode(n);
      if (hit) return hit;
    }
    return undefined;
  }
  if (typeof node !== 'object' || node === null) return undefined;
  const n = node as JsonLdNode;
  const type = n['@type'];
  const types = Array.isArray(type) ? type : type ? [type] : [];
  if (types.includes('Product')) return n;
  if (n['@graph']) return findProductNode(n['@graph']);
  return undefined;
}

function fromJsonLd(html: string): Partial<ExtractedProduct> {
  const out: Partial<ExtractedProduct> = {};
  const blocks = html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi);
  for (const block of blocks) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(block[1] ?? '');
    } catch {
      continue;
    }
    const product = findProductNode(parsed);
    if (!product) continue;
    if (typeof product.name === 'string') out.name = decodeEntities(product.name);
    const image = Array.isArray(product.image) ? product.image[0] : product.image;
    if (typeof image === 'string') out.image = image;
    const offers = Array.isArray(product.offers) ? product.offers[0] : product.offers;
    if (typeof offers === 'object' && offers !== null) {
      const o = offers as JsonLdNode;
      const offerPrice = parsePrice(o.price) ?? parsePrice(o.lowPrice);
      if (offerPrice !== undefined) out.price = offerPrice;
    }
    if (out.price === undefined) {
      const directPrice = parsePrice(product.price);
      if (directPrice !== undefined) out.price = directPrice;
    }
    if (out.name && out.price) break;
  }
  return out;
}

export function extractProduct(html: string): ExtractedProduct | null {
  const ld = fromJsonLd(html);
  const name =
    ld.name ??
    metaContent(html, 'og:title') ??
    (html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] && decodeEntities(html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? ''));
  const price =
    ld.price ??
    parsePrice(metaContent(html, 'og:price:amount')) ??
    parsePrice(metaContent(html, 'product:price:amount'));
  if (!name || !price) return null;
  const image = ld.image ?? metaContent(html, 'og:image');
  return image ? { name, price, image } : { name, price };
}

// ─── connect 스타일 미들웨어 (Vite dev/preview 서버에 장착) ───
export async function productApiHandler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const send = (status: number, body: object) => {
    res.statusCode = status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(body));
  };
  try {
    const raw = new URL(req.url ?? '', 'http://localhost').searchParams.get('url');
    if (!raw) { send(400, { error: 'url 파라미터가 필요해요' }); return; }
    let target: URL;
    try {
      target = new URL(raw);
    } catch {
      send(400, { error: '올바른 링크가 아니에요' });
      return;
    }
    const html = await fetchPage(target.toString());
    const product = extractProduct(html);
    if (!product) { send(422, { error: '상품 정보를 찾지 못했어요' }); return; }
    send(200, product);
  } catch (e) {
    send(502, { error: e instanceof Error ? e.message : '상품 페이지를 가져오지 못했어요' });
  }
}
