---
name: verify
description: Build/launch/drive recipe for verifying the PriceMate React app end-to-end.
---

# Verifying PriceMate

Vite + React + TypeScript app. `npm run build` runs `tsc --noEmit` first — a green build IS the typecheck.

## Launch

```bash
npm install                     # once per container
npm run build                   # typecheck + production build → dist/
npx vite preview --port 4173 &  # serve the real build (dev server: npm run dev, port 5173)
curl -s -o /dev/null -w '%{http_code}' http://localhost:4173/   # expect 200
```

## Drive (Playwright)

Use the globally installed playwright with the pre-installed Chromium:

```js
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, locale: 'ko-KR',
  permissions: ['clipboard-read', 'clipboard-write']   // 공유(클립보드 폴백) 검증에 필요
});
```

Note: `/opt/pw-browsers/chromium` may not exist — glob for `/opt/pw-browsers/chromium-*/chrome-linux/chrome`.

## Flows worth driving

- Home: seeded state shows 2 recents + `저장 2` in nav; month chip from `monthSaved()`.
- Seller chip → fills `.pm-input` + toast; `가격 분석하기` → analyzing (`.pm-pct` counts to 100% over ~3.4s, `role=progressbar` mirrors it) → result auto-appears.
- Result order: hero(`.pm-hero-amount` count-up) → verdict → 30-day chart (`.pm-chart`, pointer-move shows `.pm-chart-tip` crosshair tooltip) → rows → actions.
- Actions: `.pm-action-btn` nth(0)=save nth(1)=alert toggle with `aria-pressed`; `.pm-share-btn` copies summary to clipboard (headless has no `navigator.share`) + toast.
- Saved tab (2nd `.pm-nav-btn`): delta chips, ✕ removes, keyboard Enter on item re-analyzes.
- Persistence: reload keeps state (localStorage `pricemate.db.v1`); corrupted JSON in that key must recover to seed. For empty states set `{"analyses":[],"saved":[],"alerts":{}}` and reload — `localStorage.clear()` alone re-seeds demo data.
- Reduced motion: context `reducedMotion: 'reduce'` — analysis completes ~4x faster, count-up lands instantly on the final amount.

## Live product lookup (/api/product)

- The dev/preview server hosts `/api/product?url=` (see `server/productApi.ts`). This sandbox's
  network policy blocks real malls (CONNECT 403), so verify with a local mock shop serving
  JSON-LD/OG pages and launch preview with `PRICEMATE_ALLOW_LOCAL=1` (lifts the SSRF localhost guard).
  A mock-shop recipe lives in the session scratchpad as `mock-shop.mjs` — recreate: JSON-LD page,
  OG-only page, 302 redirect page, and an empty page for the 422 path.
- Result screen shows a `.pm-source-badge` — `실시간` for live data, `예시 데이터` for demo fallback.
- Live products persist in localStorage (`products` map) and re-fetch on tap from lists.

## Gotchas

- The home form has `noValidate` — `input[type=url]` would otherwise silently block submit
  for non-URL demo inputs (regression to watch).

- Pretendard font CDN is blocked by the sandbox proxy → `ERR_TUNNEL_CONNECTION_FAILED` console errors are expected noise; filter them out when asserting "no JS errors".
- The month chip (`.pm-month-chip`) exists only on the home screen — navigate home before reading it.
- Result/Saved screens are React.lazy chunks — `waitForSelector` after navigation, don't assume synchronous render.
