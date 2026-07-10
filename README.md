# PriceMate

지금 사는 가격, 진짜 최저가일까요? — 상품 링크를 붙여넣으면 쿠폰·카드 즉시할인·멤버십·적립 혜택까지 조합해 **실제 예상 결제 금액**을 계산해 주는 한국형 쇼핑 할인 최적화 서비스입니다.

핵심 경험: **"5초 안에 지금 사는 것이 이득인지 판단할 수 있다."**

## 실시간 조회 동작 방식

실제 상품 링크(`https://…`)를 입력하면 dev/preview 서버에 내장된 `/api/product`가
상품 페이지를 서버 사이드로 가져와 **JSON-LD → OpenGraph → `<title>`** 순서로
실제 상품명·가격·이미지를 추출하고, 그 가격 위에 판매처별 쿠폰/카드/적립 규칙
(`src/data/pricing.ts`의 `computeDeal`)을 계산합니다. 조회에 실패하면 데모
카탈로그로 폴백하며, 결과 화면 배지로 **실시간 / 예시 데이터**를 구분해 보여줍니다.

- API 서버 로직: `server/productApi.ts` — SSRF 가드(사설망 차단), 리다이렉트 hop별 재검증, 10초 타임아웃, 1.5MB 응답 상한
- 실배포 시 같은 핸들러를 서버리스 함수(Vercel/Cloudflare)로 옮기면 됩니다
- 일부 대형 몰(쿠팡 등)은 봇 차단이 있어 조회가 실패할 수 있고, 그 경우에도 앱은 데모 데이터로 자연스럽게 동작합니다

## 실행

```bash
npm install
npm run dev        # 개발 서버 (http://localhost:5173)
npm run build      # 타입체크(tsc --noEmit) + 프로덕션 빌드
npm run preview    # 빌드 결과 미리보기 (http://localhost:4173)
```

## 기술 스택

- **React 19 + TypeScript(strict)** — Vite 8 빌드
- 상태: `useSyncExternalStore` 기반 경량 스토어 (`src/data/store.ts`) + localStorage 영속화
- 스타일: 순수 CSS (토스 스타일 팔레트), 별도 UI 라이브러리 없음
- 차트: 의존성 없는 SVG 라인 차트 (`src/components/PriceChart.tsx`)

## 화면 구성

- **홈** — 상품 링크 입력(붙여넣기·판매처 예시 칩), 이번 달 절약액, 최근 분석 상품
- **분석 중** — 진행률 링과 4단계 분석 애니메이션 (상품 확인 → 쿠폰 → 카드 할인 → 적립)
- **분석 결과** — 절약 금액 카운트업(최우선 노출) → 구매 판단 → 30일 가격 추이 차트 → 할인 내역 → 저장/알림/공유
- **저장 목록** — 저장 시점 대비 가격 변동, 구매 타이밍 상태, 알림 여부

## 구조

```
src/
├── types.ts            도메인 모델 (Product, DiscountRow, Verdict, DBData …)
├── data/
│   ├── catalog.ts      데모 카탈로그 · 판매처 매핑
│   ├── pricing.ts      할인 계산 엔진(computeDeal) · 가격 히스토리 · 구매 판단
│   ├── live.ts         /api/product 클라이언트 (실패 시 데모 폴백)
│   └── store.ts        localStorage 영속 스토어 (상품 스냅샷 포함)
├── hooks/              useDB · useCountUp · useProgress
├── components/         Toast · NavBar · PriceChart · 공용(Thumb/EmptyState)
├── screens/            Home · Analyzing · Result(lazy) · Saved(lazy)
└── styles/global.css   전역 스타일
```

## 품질 기준

- `npm run build`가 타입 에러·경고 0으로 통과해야 합니다.
- 접근성: 시맨틱 마크업, `role=progressbar`/`aria-pressed`/`aria-live` 토스트, focus-visible 링, `prefers-reduced-motion` 대응
- 모바일: iPhone 기준 최적화 — `viewport-fit=cover` + safe-area 패딩, URL 키보드(`inputMode`/`enterKeyHint`)
- 분석 기록·저장 상품·가격 알림은 localStorage(`pricemate.db.v1`)에 저장되어 새로고침 후에도 유지되고, 손상된 데이터는 자동 복구됩니다.
