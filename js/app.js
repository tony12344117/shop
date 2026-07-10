// ═══════════════════════════════════════════════════════════════
// PriceMate App v3 — 화면 로직
// 홈 → 분석 중 → 분석 결과 → 저장 목록 4개 화면을 상태 기반으로 렌더링한다.
// 연속 애니메이션(진행률·카운트업)은 전체 리렌더 없이 해당 노드만 갱신해
// CSS 등장 애니메이션이 끊기지 않게 한다.
// ═══════════════════════════════════════════════════════════════

(function () {
  'use strict';

  const { CATALOG, resolveProduct, getVerdict, PriceMateDB } = window.PriceMateData;

  const STEP_LABELS = ['상품 확인', '쿠폰 검색', '카드 할인 계산', '적립 혜택 계산'];
  const SELLER_CHIPS = [
    { name: '쿠팡', url: 'https://www.coupang.com/vp/products/7335587' },
    { name: '네이버쇼핑', url: 'https://smartstore.naver.com/main/products/512' },
    { name: '무신사', url: 'https://www.musinsa.com/products/3467221' },
    { name: '올리브영', url: 'https://www.oliveyoung.co.kr/goods/A000000178305' }
  ];
  const ANALYSIS_MS = 3400;   // 분석 진행 시간
  const COUNTUP_MS = 1100;    // 절약액 카운트업 시간
  const TOAST_MS = 1800;

  const db = new PriceMateDB();
  const app = document.getElementById('app');

  const state = {
    screen: 'home',       // home | analyzing | result | saved
    link: '',
    currentId: 'airpods',
    pct: 0,
    countSaved: 0,
    barOn: false
  };

  let rafId = 0, timerId = 0, toastTimerId = 0;

  // ─── 유틸 ───
  const fmt = n => n.toLocaleString('ko-KR') + '원';
  const easeOut = k => 1 - Math.pow(1 - k, 3);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function clearTimers() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (timerId) { clearTimeout(timerId); timerId = 0; }
  }

  function showToast(msg) {
    hideToast();
    const el = document.createElement('div');
    el.className = 'pm-toast';
    el.id = 'pm-toast';
    el.textContent = msg;
    document.getElementById('pm-frame').appendChild(el);
    toastTimerId = setTimeout(hideToast, TOAST_MS);
  }
  function hideToast() {
    if (toastTimerId) { clearTimeout(toastTimerId); toastTimerId = 0; }
    const el = document.getElementById('pm-toast');
    if (el) el.remove();
  }

  // ═══════════ 렌더링 ═══════════

  function render() {
    let screenHtml = '';
    if (state.screen === 'home') screenHtml = renderHome();
    else if (state.screen === 'analyzing') screenHtml = renderAnalyzing();
    else if (state.screen === 'result') screenHtml = renderResult();
    else if (state.screen === 'saved') screenHtml = renderSaved();

    const showNav = state.screen === 'home' || state.screen === 'saved';
    app.innerHTML = `<div class="pm-frame" id="pm-frame">${screenHtml}${showNav ? renderNav() : ''}</div>`;

    const input = document.getElementById('pm-link');
    if (input) {
      input.addEventListener('input', e => { state.link = e.target.value; });
      input.addEventListener('keydown', e => { if (e.key === 'Enter') startAnalysis(state.link); });
    }
  }

  // ─── 홈 ───
  function renderHome() {
    const recents = db.recents(4).map(a => CATALOG[a.id]).filter(Boolean);
    const recentsHtml = recents.length
      ? recents.map(p => `
        <button class="pm-recent-item" data-action="reanalyze" data-link="${esc(p.seller + ' ' + p.id)}">
          <span class="pm-item-emoji">${p.emoji}</span>
          <span class="pm-item-body">
            <span class="pm-item-name">${esc(p.name)}</span>
            <span class="pm-item-meta">${esc(p.seller)} · ${fmt(p.final)}</span>
          </span>
          <span class="pm-save-badge">${fmt(p.orig - p.final)}↓</span>
        </button>`).join('')
      : `
        <div class="pm-empty-recent">
          <span class="pm-empty-emoji">🔍</span>
          <span class="pm-empty-title">아직 분석한 상품이 없어요</span>
          <span class="pm-empty-desc">링크를 붙여넣고 첫 분석을 시작해 보세요</span>
        </div>`;

    return `
    <div class="pm-screen">
      <div class="pm-home-head">
        <div class="pm-logo"><span class="pm-logo-mark">₩</span><span class="pm-logo-name">PriceMate</span></div>
        <span class="pm-month-chip">이번 달 ${fmt(db.monthSaved())} 절약</span>
      </div>
      <div class="pm-home-scroll">
        <div class="pm-headline">지금 사는 가격,<br>진짜 최저가일까요?</div>
        <div class="pm-search-card">
          <div class="pm-input-row">
            <span class="pm-input-icon">⧉</span>
            <input id="pm-link" class="pm-input" value="${esc(state.link)}" placeholder="상품 링크를 붙여넣어 주세요">
            <button class="pm-paste-btn" data-action="paste">붙여넣기</button>
          </div>
          <div class="pm-chip-row">
            ${SELLER_CHIPS.map(c => `<button class="pm-chip" data-action="chip" data-name="${esc(c.name)}" data-url="${esc(c.url)}">${esc(c.name)}</button>`).join('')}
          </div>
          <button class="pm-analyze-btn" data-action="analyze">가격 분석하기</button>
          <div class="pm-hint">판매처 칩을 눌러 예시 링크로 바로 체험할 수 있어요</div>
        </div>
        <div class="pm-recent">
          <div class="pm-section-head"><span class="pm-section-title">최근 분석 상품</span><span class="pm-section-sub">탭하면 다시 분석해요</span></div>
          ${recentsHtml}
        </div>
      </div>
    </div>`;
  }

  // ─── 분석 중 ───
  function stepDetail(p, i) {
    const coupons = p.rows.filter(r => !r.isPoint && r.label.includes('쿠폰'));
    const card = p.rows.find(r => r.label.includes('카드'));
    const point = p.rows.find(r => r.isPoint);
    switch (i) {
      case 0: return p.name + ' 확인';
      case 1: return coupons.length ? '적용 가능 쿠폰 ' + coupons.length + '개 발견' : '적용 가능 쿠폰 없음';
      case 2: return card ? '토스카드 ' + Math.abs(card.amt).toLocaleString('ko-KR') + '원 즉시할인' : '카드 할인 없음';
      case 3: return point ? point.amt.toLocaleString('ko-KR') + 'P 적립 예정' : '적립 대상 아님';
      default: return '';
    }
  }

  function renderSteps() {
    const p = CATALOG[state.currentId];
    const stepIdx = state.pct >= 100 ? 4 : Math.floor(state.pct / 25);
    return STEP_LABELS.map((label, i) => {
      const done = i < stepIdx, active = i === stepIdx;
      const iconBg = done ? '#0BA55D' : active ? '#3182F6' : '#E5E8EB';
      const iconColor = done || active ? '#FFFFFF' : '#8B95A1';
      const labelColor = done || active ? '#191F28' : '#8B95A1';
      const detail = done ? stepDetail(p, i) : '';
      return `
      <div class="pm-step" style="opacity:${done || active ? '1' : '0.5'}">
        <span class="pm-step-icon" style="background:${iconBg};color:${iconColor};animation:${active ? 'pmPulse 1s ease infinite' : 'none'}">${done ? '✓' : i + 1}</span>
        <span class="pm-step-body">
          <span class="pm-step-label" style="color:${labelColor}">${esc(label)}</span>
          ${detail ? `<span class="pm-step-detail">${esc(detail)}</span>` : ''}
        </span>
      </div>`;
    }).join('');
  }

  function renderAnalyzing() {
    const p = CATALOG[state.currentId];
    return `
    <div class="pm-anlz">
      <div class="pm-anlz-top"><button class="pm-cancel-btn" data-action="home">취소</button></div>
      <div class="pm-anlz-body">
        <div class="pm-ring-wrap">
          <div class="pm-ring" id="pm-ring" style="background:conic-gradient(#3182F6 ${state.pct}%, #E5E8EB 0)">
            <div class="pm-ring-inner">
              <span class="pm-pct" id="pm-pct">${state.pct}%</span>
              <span class="pm-pct-sub">분석 중</span>
            </div>
          </div>
        </div>
        <div class="pm-anlz-card">
          <span class="pm-anlz-emoji">${p.emoji}</span>
          <span class="pm-anlz-info">
            <span class="pm-anlz-name">${esc(p.name)}</span>
            <span class="pm-anlz-meta">${esc(p.seller)} · ${fmt(p.orig)}</span>
          </span>
        </div>
        <div class="pm-steps" id="pm-steps">${renderSteps()}</div>
      </div>
      <div class="pm-anlz-foot">숨은 할인 조합까지 찾고 있어요</div>
    </div>`;
  }

  // ─── 분석 결과 ───
  function renderResult() {
    const p = CATALOG[state.currentId];
    const save = p.orig - p.final;
    const savePct = p.orig ? Math.round((save / p.orig) * 100) : 0;
    const finalBarW = state.barOn && p.orig ? Math.round((p.final / p.orig) * 100) : 0;
    const verdict = getVerdict(p.id);
    const isBuy = verdict && verdict.type === 'buy';

    const rowsHtml = p.rows.map(r => `
      <div class="pm-row">
        <span class="pm-row-l">
          <span class="pm-row-icon" style="background:${r.iconBg}">${r.icon}</span>
          <span class="pm-row-label">${esc(r.label)}</span>
        </span>
        <span class="pm-row-amt" style="color:${r.isPoint ? '#0BA55D' : '#F04452'}">${(r.amt > 0 ? '+' : '-') + Math.abs(r.amt).toLocaleString('ko-KR') + (r.isPoint ? 'P' : '원')}</span>
      </div>`).join('');

    return `
    <div class="pm-screen">
      <div class="pm-result-head">
        <button class="pm-back-btn" data-action="home">←</button>
        <span class="pm-result-title">분석 결과</span>
      </div>
      <div class="pm-result-scroll">
        <div class="pm-hero">
          <div class="pm-hero-prod">
            <span class="pm-hero-emoji">${p.emoji}</span>
            <span class="pm-hero-name">${esc(p.name)}</span>
          </div>
          <div class="pm-hero-sub">이만큼 아낄 수 있어요</div>
          <div class="pm-hero-amount" id="pm-count">${fmt(state.countSaved)}</div>
          <div class="pm-hero-pct">정가 대비 ${savePct}% 할인</div>
          <div class="pm-bars">
            <div class="pm-bar-row">
              <span class="pm-bar-label">정가</span>
              <span class="pm-bar-track"></span>
              <span class="pm-bar-val">${fmt(p.orig)}</span>
            </div>
            <div class="pm-bar-row">
              <span class="pm-bar-label pm-bar-label--final">최종가</span>
              <span class="pm-bar-track"><span class="pm-bar-fill" id="pm-bar-fill" style="width:${finalBarW}%"></span></span>
              <span class="pm-bar-val pm-bar-val--final">${fmt(p.final)}</span>
            </div>
          </div>
        </div>
        <div class="pm-rows-card">
          ${rowsHtml}
          <div class="pm-row">
            <span class="pm-row-total-label">최종 예상 결제가</span>
            <span class="pm-row-total-amt">${fmt(p.final)}</span>
          </div>
        </div>
        <div class="pm-verdict" style="background:${isBuy ? '#E9F8F0' : '#FFF4E0'}">
          <span class="pm-verdict-icon">${isBuy ? '👍' : '⏳'}</span>
          <span class="pm-verdict-body">
            <span class="pm-verdict-title" style="color:${isBuy ? '#0BA55D' : '#B25E00'}">${verdict ? esc(verdict.title) : ''}</span>
            <span class="pm-verdict-desc">${verdict ? esc(verdict.desc) : ''}</span>
          </span>
        </div>
        <div class="pm-result-actions">
          <button class="pm-action-btn" id="pm-save-btn" data-action="save"></button>
          <button class="pm-action-btn" id="pm-alert-btn" data-action="alert"></button>
        </div>
      </div>
    </div>`;
  }

  // 저장/알림 버튼은 토글 시 결과 화면 전체를 다시 그리지 않고 이 함수로만 갱신한다
  function updateResultButtons() {
    const id = state.currentId;
    const saveBtn = document.getElementById('pm-save-btn');
    const alertBtn = document.getElementById('pm-alert-btn');
    if (!saveBtn || !alertBtn) return;
    const savedNow = db.isSaved(id), alertOn = db.hasAlert(id);
    saveBtn.textContent = savedNow ? '저장됨 ✓' : '저장하기';
    saveBtn.style.background = savedNow ? '#E9F8F0' : '#3182F6';
    saveBtn.style.color = savedNow ? '#0BA55D' : '#FFFFFF';
    alertBtn.textContent = alertOn ? '알림 설정됨 🔔' : '가격 알림 설정';
    alertBtn.style.background = alertOn ? '#E8F1FE' : '#FFFFFF';
    alertBtn.style.color = alertOn ? '#3182F6' : '#4E5968';
  }

  // ─── 저장 목록 ───
  function renderSaved() {
    const entries = db.saved();
    const total = entries.reduce((sum, s) => {
      const sp = CATALOG[s.id];
      return sp ? sum + (sp.orig - sp.final) : sum;
    }, 0);

    const itemsHtml = entries.length
      ? entries.map(s => {
          const sp = CATALOG[s.id];
          if (!sp) return '';
          const diff = sp.final - s.priceAtSave;
          const v = getVerdict(s.id);
          const deltaTxt = diff < 0 ? '▼ ' + fmt(-diff) + ' 하락' : diff > 0 ? '▲ ' + fmt(diff) + ' 상승' : '가격 변동 없음';
          const deltaColor = diff < 0 ? '#3182F6' : diff > 0 ? '#F04452' : '#4E5968';
          const deltaBg = diff < 0 ? '#E8F1FE' : diff > 0 ? '#FEECEE' : '#F2F4F6';
          return `
          <div class="pm-saved-item" data-action="reanalyze" data-link="${esc(sp.seller + ' ' + sp.id)}">
            <span class="pm-saved-item-top">
              <span class="pm-item-emoji">${sp.emoji}</span>
              <span class="pm-item-body">
                <span class="pm-item-name">${esc(sp.name)}</span>
                <span class="pm-item-meta">${esc(sp.seller)} · ${db.hasAlert(s.id) ? '🔔 알림 켜짐' : '알림 꺼짐'}</span>
              </span>
              <span class="pm-saved-item-right">
                <span class="pm-saved-price">${fmt(sp.final)}</span>
                <button class="pm-remove-btn" data-action="remove" data-id="${esc(s.id)}">✕</button>
              </span>
            </span>
            <span class="pm-saved-item-tags">
              <span class="pm-tag" style="color:${deltaColor};background:${deltaBg}">${deltaTxt}</span>
              <span class="pm-tag pm-tag--status">${v && v.type === 'buy' ? '지금이 살 때' : '할인 대기 중'}</span>
              <span class="pm-tag-spacer"></span>
              <span class="pm-saved-save">${fmt(sp.orig - sp.final)}↓</span>
            </span>
          </div>`;
        }).join('')
      : `
      <div class="pm-empty-saved">
        <span class="pm-empty-emoji">🤍</span>
        <span class="pm-empty-title">저장한 상품이 없어요</span>
        <span class="pm-empty-desc">분석 결과에서 저장하면<br>가격 변화를 계속 지켜봐 드려요</span>
      </div>`;

    return `
    <div class="pm-screen">
      <div class="pm-saved-head">
        <span class="pm-saved-title">저장한 상품</span>
        <span class="pm-saved-sub">총 ${entries.length}개 · 지금 다 사면 <b>${fmt(total)}</b> 아껴요</span>
      </div>
      <div class="pm-saved-scroll">${itemsHtml}</div>
    </div>`;
  }

  // ─── 하단 내비게이션 ───
  function renderNav() {
    return `
    <div class="pm-nav">
      <button class="pm-nav-btn ${state.screen === 'home' ? 'is-active' : ''}" data-action="home">
        <span class="pm-nav-icon">⌂</span>
        <span class="pm-nav-label">홈</span>
      </button>
      <button class="pm-nav-btn ${state.screen === 'saved' ? 'is-active' : ''}" data-action="saved-screen">
        <span class="pm-nav-icon pm-nav-icon--saved">♡</span>
        <span class="pm-nav-label">저장 ${db.saved().length}</span>
      </button>
    </div>`;
  }

  // ═══════════ 분석 플로우 ═══════════

  function startAnalysis(link) {
    clearTimers();
    const p = resolveProduct(link);
    state.currentId = p.id;
    state.screen = 'analyzing';
    state.pct = 0;
    hideToast();
    render();

    const t0 = performance.now();
    let lastStepIdx = -1;
    const tick = t => {
      const k = Math.min(1, (t - t0) / ANALYSIS_MS);
      state.pct = Math.round(k * 100);
      const ring = document.getElementById('pm-ring');
      const pctEl = document.getElementById('pm-pct');
      if (ring) ring.style.background = `conic-gradient(#3182F6 ${state.pct}%, #E5E8EB 0)`;
      if (pctEl) pctEl.textContent = state.pct + '%';
      const stepIdx = state.pct >= 100 ? 4 : Math.floor(state.pct / 25);
      if (stepIdx !== lastStepIdx) {
        lastStepIdx = stepIdx;
        const steps = document.getElementById('pm-steps');
        if (steps) steps.innerHTML = renderSteps();
      }
      if (k < 1) rafId = requestAnimationFrame(tick);
      else timerId = setTimeout(goResult, 420);
    };
    rafId = requestAnimationFrame(tick);
  }

  function goResult() {
    const p = CATALOG[state.currentId];
    db.logAnalysis(p.id);
    const save = p.orig - p.final;
    state.screen = 'result';
    state.countSaved = 0;
    state.barOn = false;
    render();
    updateResultButtons();

    timerId = setTimeout(() => {
      state.barOn = true;
      const bar = document.getElementById('pm-bar-fill');
      if (bar && p.orig) bar.style.width = Math.round((p.final / p.orig) * 100) + '%';
    }, 350);

    const t0 = performance.now();
    const tick = t => {
      const k = Math.min(1, (t - t0) / COUNTUP_MS);
      state.countSaved = Math.round(save * easeOut(k));
      const el = document.getElementById('pm-count');
      if (el) el.textContent = fmt(state.countSaved);
      if (k < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function goHome() {
    clearTimers();
    hideToast();
    state.screen = 'home';
    render();
  }

  // ═══════════ 이벤트 (위임) ═══════════

  app.addEventListener('click', e => {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    switch (action) {
      case 'home':
        goHome();
        break;

      case 'saved-screen':
        state.screen = 'saved';
        render();
        break;

      case 'analyze':
        startAnalysis(state.link);
        break;

      case 'reanalyze':
        startAnalysis(target.dataset.link);
        break;

      case 'chip':
        state.link = target.dataset.url;
        {
          const input = document.getElementById('pm-link');
          if (input) input.value = state.link;
        }
        showToast(target.dataset.name + ' 예시 링크를 넣었어요');
        break;

      case 'paste':
        (async () => {
          try {
            const t = await navigator.clipboard.readText();
            if (t && t.trim()) {
              state.link = t.trim();
              const input = document.getElementById('pm-link');
              if (input) input.value = state.link;
              showToast('클립보드 링크를 붙여넣었어요');
              return;
            }
          } catch (err) { /* 권한 없음 → 예시 링크 */ }
          state.link = 'https://www.coupang.com/vp/products/7335587';
          const input = document.getElementById('pm-link');
          if (input) input.value = state.link;
          showToast('예시 링크를 넣었어요');
        })();
        break;

      case 'save':
        if (db.isSaved(state.currentId)) { showToast('이미 저장된 상품이에요'); break; }
        db.addSaved(state.currentId);
        updateResultButtons();
        showToast('저장 목록에 추가했어요');
        break;

      case 'alert': {
        const on = !db.hasAlert(state.currentId);
        db.setAlert(state.currentId, on);
        updateResultButtons();
        showToast(on ? '가격이 내려가면 알려드릴게요' : '가격 알림을 껐어요');
        break;
      }

      case 'remove':
        db.removeSaved(target.dataset.id);
        render();
        showToast('저장 목록에서 삭제했어요');
        break;
    }
  });

  render();
})();
