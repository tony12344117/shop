---
name: verify
description: Build/launch/drive recipe for verifying the PriceMate static web app end-to-end.
---

# Verifying PriceMate

Static site, no build step. Serve the repo root and drive it in Chromium.

## Launch

```bash
python3 -m http.server 8410 &   # serve repo root
curl -s -o /dev/null -w '%{http_code}' http://localhost:8410/index.html   # expect 200
```

## Drive (Playwright)

Use the globally installed playwright with the pre-installed Chromium:

```js
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'ko-KR' });
```

Note: `/opt/pw-browsers/chromium` may not exist — glob for `/opt/pw-browsers/chromium-*/chrome-linux/chrome`.

## Flows worth driving

- Home: seeded state shows 2 recents + `저장 2` in nav; month chip totals from `db.monthSaved()`.
- Seller chip → fills `#pm-link` + toast; `가격 분석하기` → analyzing screen (ring `#pm-pct` counts to 100% over ~3.4s, 4 steps in `#pm-steps`) → result screen auto-appears (~420ms later).
- Result: `#pm-count` counts up, `#pm-bar-fill` widens after 350ms, save/alert buttons (`#pm-save-btn`/`#pm-alert-btn`) toggle in place.
- Saved tab (2nd `.pm-nav-btn`): delta chips, ✕ removes item and updates nav count.
- Persistence: reload keeps state (localStorage key `pricemate.db.v1`). For empty states, set that key to `{"analyses":[],"saved":[],"alerts":{}}` and reload — `localStorage.clear()` alone re-seeds demo data.

## Gotchas

- Pretendard font CDN is blocked by the sandbox proxy → 4 `ERR_TUNNEL_CONNECTION_FAILED` console errors are expected noise; the app falls back to system fonts.
- The month chip (`.pm-month-chip`) exists only on the home screen — navigate home before reading it.
