// ═══════════════════════════════════════════════════════════════
// PriceMate DB — localStorage 기반 영속 데이터 계층
// 분석 기록 · 저장 상품 · 가격 알림을 브라우저에 영구 저장한다.
// (일반 <script>로 로드되며 window.PriceMateData 로 노출된다)
// ═══════════════════════════════════════════════════════════════

(function (global) {
  'use strict';

  const STORE_KEY = 'pricemate.db.v1';

  // ─── 상품 카탈로그 (판매처별 mock 상품) ───
  const CATALOG = {
    airpods: { id: 'airpods', emoji: '🎧', name: 'Apple 에어팟 프로 2세대', seller: '쿠팡', orig: 329000, final: 289000,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '쿠폰 할인', amt: -20000 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -15000 },
        { icon: '🪙', iconBg: '#E9F8F0', label: '적립 혜택', amt: 5000, isPoint: true }
      ]},
    standbyme: { id: 'standbyme', emoji: '📺', name: 'LG 스탠바이미 27형', seller: '쿠팡', orig: 1099000, final: 899000,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '와우회원 쿠폰', amt: -150000 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -50000 },
        { icon: '🪙', iconBg: '#E9F8F0', label: '적립 혜택', amt: 9000, isPoint: true }
      ]},
    airwrap: { id: 'airwrap', emoji: '💨', name: '다이슨 에어랩 멀티 스타일러', seller: '네이버쇼핑', orig: 649000, final: 559000,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '브랜드데이 쿠폰', amt: -60000 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -30000 },
        { icon: '🪙', iconBg: '#E9F8F0', label: '네이버포인트 적립', amt: 11000, isPoint: true }
      ]},
    stanley: { id: 'stanley', emoji: '🥤', name: '스탠리 퀜처 텀블러 887ml', seller: '네이버쇼핑', orig: 62000, final: 49600,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '스토어 쿠폰', amt: -9400 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -3000 },
        { icon: '🪙', iconBg: '#E9F8F0', label: '네이버포인트 적립', amt: 990, isPoint: true }
      ]},
    nb: { id: 'nb', emoji: '👟', name: '뉴발란스 993 그레이', seller: '무신사', orig: 259000, final: 231000,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '무신사 쿠폰', amt: -18000 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -13000 },
        { icon: '🪙', iconBg: '#E9F8F0', label: '적립금', amt: 3000, isPoint: true }
      ]},
    nuptse: { id: 'nuptse', emoji: '🧥', name: '노스페이스 1996 눕시', seller: '무신사', orig: 339000, final: 305100,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '시즌오프 쿠폰', amt: -27000 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -10000 },
        { icon: '🪙', iconBg: '#E9F8F0', label: '적립금', amt: 3100, isPoint: true }
      ]},
    serum: { id: 'serum', emoji: '🧴', name: '토리든 다이브인 세럼 50ml', seller: '올리브영', orig: 25000, final: 18900,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '올영세일 쿠폰', amt: -4100 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -2000 }
      ]},
    mask: { id: 'mask', emoji: '🎭', name: '메디힐 티트리 마스크팩 30매', seller: '올리브영', orig: 24900, final: 17900,
      rows: [
        { icon: '🎟️', iconBg: '#FEECEE', label: '올영픽 쿠폰', amt: -5000 },
        { icon: '💳', iconBg: '#E8F1FE', label: '카드 즉시할인 (토스)', amt: -2000 }
      ]}
  };

  const SELLER_HOSTS = [
    { match: 'coupang', seller: '쿠팡' },
    { match: 'naver', seller: '네이버쇼핑' },
    { match: 'musinsa', seller: '무신사' },
    { match: 'oliveyoung', seller: '올리브영' }
  ];

  // 문자열 → 안정적 해시 (같은 링크는 항상 같은 상품으로 풀린다)
  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) { h = ((h << 5) - h + str.charCodeAt(i)) | 0; }
    return Math.abs(h);
  }

  // ─── 링크 → 상품 해석 ───
  function resolveProduct(link) {
    const all = Object.values(CATALOG);
    const trimmed = (link || '').trim();
    if (!trimmed) return CATALOG.airpods;
    const lower = trimmed.toLowerCase();
    const hit = SELLER_HOSTS.find(s => lower.includes(s.match));
    const pool = hit ? all.filter(p => p.seller === hit.seller) : all;
    return pool[hash(trimmed) % pool.length];
  }

  // ─── 30일 가격 히스토리 (id 기반 결정적 랜덤워크) ───
  function getPriceHistory(id) {
    const p = CATALOG[id];
    if (!p) return [];
    let seed = hash(id);
    const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    const pts = [];
    let price = p.final * (1 + 0.04 + rand() * 0.06); // 30일 전엔 다소 비쌌다고 가정
    for (let d = 30; d >= 1; d--) {
      price = Math.max(p.final * 0.97, price + (rand() - 0.55) * p.final * 0.012);
      pts.push({ day: d, price: Math.round(price / 100) * 100 });
    }
    pts.push({ day: 0, price: p.final }); // 오늘 = 현재 최종가
    return pts;
  }

  // ─── 구매 판단 (가격 히스토리 기반 계산) ───
  function getVerdict(id) {
    const hist = getPriceHistory(id);
    if (!hist.length) return null;
    const prices = hist.map(h => h.price);
    const min30 = Math.min(...prices);
    const avg30 = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
    const today = prices[prices.length - 1];
    const nearLow = today <= min30 * 1.02;
    const diffPct = Math.round(((today - min30) / min30) * 100);
    return nearLow
      ? { type: 'buy', title: '지금 구매 추천',
          desc: `최근 30일 최저가(${min30.toLocaleString('ko-KR')}원) 대비 ${diffPct <= 0 ? '역대 최저' : diffPct + '% 이내'}예요. 쿠폰이 곧 만료돼 지금 사는 게 유리해요.` }
      : { type: 'wait', title: '조금 기다리면 더 저렴해질 수 있어요',
          desc: `최근 30일 평균가 ${avg30.toLocaleString('ko-KR')}원보다 높은 구간이에요. 다음 카드사 프로모션을 기다려 보세요.` };
  }

  // 절약액 (할인 합계)
  function getSaveAmount(id) {
    const p = CATALOG[id];
    return p ? p.orig - p.final : 0;
  }

  // ─── 영속 스토어 ───
  class PriceMateDB {
    constructor() { this.data = this._load(); }

    _seed() {
      const now = Date.now(), day = 86400000;
      return {
        analyses: [
          { id: 'nb', ts: now - day },
          { id: 'serum', ts: now - 2 * day }
        ],
        saved: [
          { id: 'nb', ts: now - day, priceAtSave: 243000 },   // 저장 후 가격 하락 시나리오
          { id: 'serum', ts: now - 2 * day, priceAtSave: 18900 }
        ],
        alerts: {}
      };
    }

    _load() {
      try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) { /* 손상된 데이터 → 초기화 */ }
      const seed = this._seed();
      this._persist(seed);
      return seed;
    }

    _persist(data) {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(data || this.data)); } catch (e) { /* 저장 불가 환경 무시 */ }
    }

    // ── 분석 기록 ──
    logAnalysis(id) {
      this.data.analyses = [{ id, ts: Date.now() }, ...this.data.analyses.filter(a => a.id !== id)].slice(0, 10);
      this._persist();
    }
    recents(limit = 4) { return this.data.analyses.slice(0, limit); }
    monthSaved() {
      const t0 = new Date(); t0.setDate(1); t0.setHours(0, 0, 0, 0);
      return this.data.analyses.filter(a => a.ts >= t0.getTime())
        .reduce((sum, a) => sum + getSaveAmount(a.id), 0);
    }

    // ── 저장 목록 ──
    saved() { return this.data.saved; }
    isSaved(id) { return this.data.saved.some(s => s.id === id); }
    addSaved(id) {
      if (this.isSaved(id)) return;
      this.data.saved = [{ id, ts: Date.now(), priceAtSave: CATALOG[id].final }, ...this.data.saved];
      this._persist();
    }
    removeSaved(id) {
      this.data.saved = this.data.saved.filter(s => s.id !== id);
      this._persist();
    }

    // ── 가격 알림 ──
    hasAlert(id) { return !!this.data.alerts[id]; }
    setAlert(id, on) {
      if (on) this.data.alerts[id] = true; else delete this.data.alerts[id];
      this._persist();
    }
  }

  global.PriceMateData = { CATALOG, resolveProduct, getPriceHistory, getVerdict, getSaveAmount, PriceMateDB };
})(window);
