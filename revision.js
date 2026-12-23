/* ============================================================================
   AE Civil — Formula Charts & Complete Revision Hub Logic
   Covers ALL 20 Subjects (Master Charts + all 2,682 unique PYQ points).
   Works offline & on Vercel; shares theme/font prefs with main Mock Suite.
   ============================================================================ */
(function () {
  'use strict';

  const DATA = window.__REVISION_DATA || { subjects: [], items: [] };
  const CHARTS = window.__FORMULA_CHARTS || {};
  const REV_STATE_KEY = 'pyq-revision-state-v1';
  const PREFS_KEY = 'pyq-suite-prefs-v1';
  const PAGE_SIZE = 80;

  const $ = (id) => document.getElementById(id);
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function renderMath(el) {
    if (!el || !window.renderMathInElement) return;
    try {
      window.renderMathInElement(el, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\[', right: '\\]', display: true },
          { left: '\\(', right: '\\)', display: false },
        ],
        throwOnError: false,
      });
    } catch {}
  }

  // Try matching theme/font from active mock suite prefs (local or signed-in user)
  function loadThemePrefs() {
    const keys = Object.keys(localStorage).filter((k) => k.endsWith(PREFS_KEY));
    let p = { theme: 'dark', fontSize: 15 };
    if (keys.length) {
      try {
        const raw = JSON.parse(localStorage.getItem(keys[keys.length - 1]) || '{}');
        if (raw.theme) p.theme = raw.theme;
        if (raw.fontSize) p.fontSize = Math.min(20, Math.max(13, raw.fontSize));
      } catch {}
    }
    try {
      const own = JSON.parse(localStorage.getItem('pyq-rev-prefs') || 'null');
      if (own) p = { ...p, ...own };
    } catch {}
    return p;
  }

  let prefs = loadThemePrefs();
  function applyPrefs() {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    document.documentElement.style.setProperty('--q-font-size', `${prefs.fontSize}px`);
    try { localStorage.setItem('pyq-rev-prefs', JSON.stringify(prefs)); } catch {}
  }

  let revState = { revised: {}, pinned: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(REV_STATE_KEY) || 'null');
    if (raw) {
      revState.revised = raw.revised || {};
      revState.pinned = raw.pinned || {};
    }
  } catch {}
  function saveRevState() {
    try { localStorage.setItem(REV_STATE_KEY, JSON.stringify(revState)); } catch {}
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('revToast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2000);
  }

  // UI state
  let activeSubj = 'CHARTS'; // 'CHARTS' (all 20 quick charts) | 'ALL' | 'AE-1'..'AE-20'
  let activeFilter = 'all';  // all | formula | numerical | hard | unrevised | pinned
  let searchQuery = '';
  let viewMode = 'cards';    // cards | table | flash
  let visibleLimit = PAGE_SIZE;
  let flashIdx = 0;
  let flashRevealed = false;

  function getFilteredItems() {
    const q = searchQuery.trim().toLowerCase();
    return DATA.items.filter((it) => {
      if (activeSubj !== 'ALL' && activeSubj !== 'CHARTS' && it.s !== activeSubj) return false;
      if (activeFilter === 'formula' && !it.m) return false;
      if (activeFilter === 'numerical' && !it.num) return false;
      if (activeFilter === 'hard' && it.d !== 2) return false;
      if (activeFilter === 'unrevised' && revState.revised[it.id]) return false;
      if (activeFilter === 'pinned' && !revState.pinned[it.id]) return false;
      if (q) {
        const hay = `${it.s} ${it.f} ${it.v} ${it.t} ${it.n || ''} ${it.q} ${it.a} ${it.src}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderSidebarAndPills() {
    const totalAll = DATA.items.length;
    const revisedAll = Object.keys(revState.revised).length;
    const pctAll = totalAll ? Math.round((revisedAll / totalAll) * 100) : 0;
    $('revGlobalBar').style.width = `${pctAll}%`;
    $('revGlobalPct').textContent = `${pctAll}%`;
    $('revSubtitle').textContent = `20 Subjects · ${totalAll.toLocaleString()} PYQ Points · ${revisedAll} Revised`;

    const subjRevised = {};
    for (const it of DATA.items) {
      if (revState.revised[it.id]) subjRevised[it.s] = (subjRevised[it.s] || 0) + 1;
    }

    const navItems = [
      `<button type="button" class="rev-nav-item pinned-item ${activeSubj === 'CHARTS' ? 'active' : ''}" data-subj="CHARTS">
        <div class="rev-nav-row"><span class="rev-nav-code">★ CHEAT SHEET</span><span class="rev-nav-cnt">20</span></div>
        <span class="rev-nav-name">All Master Formula Charts</span>
      </button>`,
      `<button type="button" class="rev-nav-item ${activeSubj === 'ALL' ? 'active' : ''}" data-subj="ALL">
        <div class="rev-nav-row"><span class="rev-nav-code">ALL PYQs</span><span class="rev-nav-cnt">${totalAll}</span></div>
        <span class="rev-nav-name">Every Subject Combined</span>
        <div class="rev-nav-bar"><span style="width:${pctAll}%"></span></div>
      </button>`,
      ...DATA.subjects.map((s) => {
        const r = subjRevised[s.code] || 0;
        const p = s.total ? Math.round((r / s.total) * 100) : 0;
        return `<button type="button" class="rev-nav-item ${activeSubj === s.code ? 'active' : ''}" data-subj="${esc(s.code)}">
          <div class="rev-nav-row"><span class="rev-nav-code">${esc(s.code)}</span><span class="rev-nav-cnt">${r}/${s.total}</span></div>
          <span class="rev-nav-name">${esc(s.name)}</span>
          <div class="rev-nav-bar"><span style="width:${p}%"></span></div>
        </button>`;
      }),
    ];
    $('revSubjectNav').innerHTML = navItems.join('');
    $('revSubjectNav').querySelectorAll('[data-subj]').forEach((b) => {
      b.onclick = () => selectSubject(b.dataset.subj);
    });

    // Mobile pills
    const pills = [
      `<button type="button" class="chip ${activeSubj === 'CHARTS' ? 'active' : ''}" data-subj="CHARTS">★ All Charts</button>`,
      `<button type="button" class="chip ${activeSubj === 'ALL' ? 'active' : ''}" data-subj="ALL">All (${totalAll})</button>`,
      ...DATA.subjects.map((s) => `<button type="button" class="chip ${activeSubj === s.code ? 'active' : ''}" data-subj="${esc(s.code)}">${esc(s.code)} · ${esc(s.name.split(' ')[0])} (${s.total})</button>`),
    ];
    $('revMobilePills').innerHTML = pills.join('');
    $('revMobilePills').querySelectorAll('[data-subj]').forEach((b) => {
      b.onclick = () => selectSubject(b.dataset.subj);
    });
  }

  function selectSubject(code) {
    activeSubj = code;
    visibleLimit = PAGE_SIZE;
    flashIdx = 0;
    flashRevealed = false;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderChartCard(code) {
    const ch = CHARTS[code];
    if (!ch) return '';
    return `
      <article class="chart-card" id="chart-${esc(code)}">
        <div class="chart-card-head">
          <h3>${esc(ch.title)}</h3>
          <span class="chart-card-code">${esc(code)}</span>
        </div>
        ${ch.sections.map((sec) => `
          <div class="chart-sub-head">${esc(sec.heading)}</div>
          <div class="chart-table-wrap">
            <table class="chart-table">
              <thead><tr><th>Concept / Topic</th><th>Formula / Standard Rule</th><th>Key Note / Limit</th></tr></thead>
              <tbody>
                ${sec.rows.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        `).join('')}
      </article>
    `;
  }

  function renderHeroAndCharts() {
    const hero = $('revHero');
    const chartsSec = $('revChartsSection');
    const q = searchQuery.trim().toLowerCase();

    if (activeSubj === 'CHARTS' && !q) {
      hero.innerHTML = `
        <div>
          <h2>Master Formula Charts &amp; Code Cheat Sheets</h2>
          <p>All 20 AE Civil syllabus subjects on one rapid-revision page. Click any subject on the side (or pills above) to dive into every single PYQ point &amp; trap.</p>
        </div>
        <div class="rev-hero-stats">
          <div class="rev-hero-stat"><strong>20</strong><span>Subjects</span></div>
          <div class="rev-hero-stat"><strong>${DATA.items.length}</strong><span>Unique PYQs</span></div>
          <div class="rev-hero-stat"><strong>${Object.keys(revState.revised).length}</strong><span>Revised</span></div>
        </div>
      `;
      chartsSec.hidden = false;
      chartsSec.innerHTML = DATA.subjects.map((s) => renderChartCard(s.code)).join('');
      renderMath(chartsSec);
      return;
    }

    if (activeSubj === 'ALL' || (activeSubj === 'CHARTS' && q)) {
      hero.innerHTML = `
        <div>
          <h2>${q ? `Search Results for “${esc(searchQuery)}”` : 'All 20 Subjects — Complete PYQ Bank'}</h2>
          <p>Every formula, final value, standard limit, and exam trap across all 39 mocks.</p>
        </div>
      `;
      if (q) {
        // Show matching curated formula chart cards too
        const matchingCodes = Object.keys(CHARTS).filter((c) => JSON.stringify(CHARTS[c]).toLowerCase().includes(q));
        chartsSec.hidden = matchingCodes.length === 0;
        chartsSec.innerHTML = matchingCodes.map((c) => renderChartCard(c)).join('');
        renderMath(chartsSec);
      } else {
        chartsSec.hidden = true;
        chartsSec.innerHTML = '';
      }
      return;
    }

    const subj = DATA.subjects.find((s) => s.code === activeSubj);
    if (subj) {
      hero.innerHTML = `
        <div>
          <h2>${esc(subj.code)} — ${esc(subj.name)}</h2>
          <p>Master formula cheat sheet followed by all ${subj.total} unique PYQ points, values &amp; traps.</p>
        </div>
        <div class="rev-hero-stats">
          <div class="rev-hero-stat"><strong>${subj.total}</strong><span>Total Points</span></div>
          <div class="rev-hero-stat"><strong>${subj.numerical}</strong><span>Numerical</span></div>
          <div class="rev-hero-stat"><strong>${subj.hard}</strong><span>Hard</span></div>
        </div>
      `;
      chartsSec.hidden = !CHARTS[activeSubj];
      chartsSec.innerHTML = CHARTS[activeSubj] ? renderChartCard(activeSubj) : '';
      renderMath(chartsSec);
    }
  }

  function renderPoints() {
    const pointsSec = $('revPointsSection');
    const q = searchQuery.trim();
    if (activeSubj === 'CHARTS' && !q) {
      pointsSec.hidden = true;
      return;
    }
    pointsSec.hidden = false;

    const filtered = getFilteredItems();
    $('revCount').textContent = `${filtered.length} point${filtered.length === 1 ? '' : 's'}`;

    const cardsEl = $('revCardsContainer');
    const tableEl = $('revTableContainer');
    const flashEl = $('revFlashContainer');
    const moreWrap = $('revLoadMoreWrap');

    cardsEl.hidden = viewMode !== 'cards';
    tableEl.hidden = viewMode !== 'table';
    flashEl.hidden = viewMode !== 'flash';
    $('revMarkAllBtn').hidden = viewMode === 'flash' || !filtered.length;

    if (!filtered.length) {
      moreWrap.hidden = true;
      const empty = `<div class="empty-state" style="grid-column:1/-1"><p>No revision points match your filter.</p></div>`;
      if (viewMode === 'cards') cardsEl.innerHTML = empty;
      else if (viewMode === 'table') tableEl.innerHTML = empty;
      else flashEl.innerHTML = empty;
      return;
    }

    if (viewMode === 'cards') {
      const slice = filtered.slice(0, visibleLimit);
      cardsEl.innerHTML = slice.map((it) => {
        const isRev = !!revState.revised[it.id];
        const isPin = !!revState.pinned[it.id];
        return `
          <article class="rev-card ${isRev ? 'revised' : ''}" data-id="${esc(it.id)}">
            <div class="rev-card-top">
              <div class="rev-card-tags">
                <span class="rev-tag">${esc(it.s)}</span>
                ${it.num ? `<span class="rev-tag num">NUM</span>` : ''}
                ${it.d === 2 ? `<span class="rev-tag hard">HARD</span>` : ''}
              </div>
              <div class="rev-card-btns">
                <button type="button" class="rev-mini-btn ${isPin ? 'on-pin' : ''}" data-pin="${esc(it.id)}" title="Pin important point">
                  <svg class="ic-sm" style="width:14px;height:14px"><use href="${isPin ? '#r-star-fill' : '#r-star'}"/></svg>
                </button>
                <button type="button" class="rev-mini-btn ${isRev ? 'on-rev' : ''}" data-rev="${esc(it.id)}" title="Mark revised">
                  <svg class="ic-sm" style="width:14px;height:14px"><use href="#r-check"/></svg>
                </button>
              </div>
            </div>
            <div class="rev-formula-box">${esc(it.f)}</div>
            ${it.v ? `<div class="rev-val-row">✓ Value: ${esc(it.v)}</div>` : ''}
            ${it.t ? `<div class="rev-trap-box"><strong>Trap:</strong> ${esc(it.t)}</div>` : ''}
            ${it.n ? `<div class="rev-note-box"><strong>Note:</strong> ${esc(it.n)}</div>` : ''}
            <details class="rev-q-details">
              <summary><span>Show question &amp; source</span><span style="color:var(--text-dim)">▾</span></summary>
              <div class="rev-q-body">${esc(it.q)}</div>
              ${it.a ? `<div class="rev-q-ans">Answer: ${esc(it.a)}</div>` : ''}
              <div class="rev-q-src">${esc(it.src)}</div>
            </details>
          </article>
        `;
      }).join('');
      renderMath(cardsEl);
      wireCardActions(cardsEl);
      moreWrap.hidden = slice.length >= filtered.length;
      if (!moreWrap.hidden) {
        $('revLoadMoreBtn').textContent = `Load More (${filtered.length - slice.length} remaining)`;
      }
      return;
    }

    if (viewMode === 'table') {
      const slice = filtered.slice(0, visibleLimit);
      tableEl.innerHTML = `
        <table class="rev-data-table">
          <thead><tr><th style="width:68px">✓</th><th style="width:68px">Subj</th><th>Formula / Important Point</th><th style="width:14%">Value</th><th style="width:30%">Exam Trap</th></tr></thead>
          <tbody>
            ${slice.map((it) => {
              const isRev = !!revState.revised[it.id];
              return `<tr class="${isRev ? 'revised' : ''}">
                <td><button type="button" class="rev-mini-btn ${isRev ? 'on-rev' : ''}" data-rev="${esc(it.id)}" title="Mark revised"><svg class="ic-sm" style="width:14px;height:14px"><use href="#r-check"/></svg></button></td>
                <td><strong>${esc(it.s)}</strong></td>
                <td>${esc(it.f)}</td>
                <td>${it.v ? `<strong>${esc(it.v)}</strong>` : '—'}</td>
                <td>${esc(it.t || '—')}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      `;
      renderMath(tableEl);
      wireCardActions(tableEl);
      moreWrap.hidden = slice.length >= filtered.length;
      if (!moreWrap.hidden) {
        $('revLoadMoreBtn').textContent = `Load More (${filtered.length - slice.length} remaining)`;
      }
      return;
    }

    // Flashcards Active Recall
    moreWrap.hidden = true;
    if (flashIdx >= filtered.length) flashIdx = 0;
    const it = filtered[flashIdx];
    const isRev = !!revState.revised[it.id];
    const isPin = !!revState.pinned[it.id];
    flashEl.innerHTML = `
      <div class="flash-meta">
        <span>${esc(it.s)} · Card ${flashIdx + 1} of ${filtered.length}</span>
        <span>${isRev ? '✓ Revised' : 'Tap card to reveal'}</span>
      </div>
      <div class="flash-card" id="flashCardBox">
        <div>
          <div class="rev-card-top" style="margin-bottom:10px">
            <div class="rev-card-tags">
              <span class="rev-tag">${esc(it.s)}</span>
              ${it.num ? `<span class="rev-tag num">NUM</span>` : ''}
              ${it.d === 2 ? `<span class="rev-tag hard">HARD</span>` : ''}
            </div>
            <button type="button" class="rev-mini-btn ${isPin ? 'on-pin' : ''}" data-pin="${esc(it.id)}" title="Pin"><svg class="ic-sm" style="width:14px;height:14px"><use href="${isPin ? '#r-star-fill' : '#r-star'}"/></svg></button>
          </div>
          <div class="flash-q">${esc(it.q)}</div>
        </div>
        ${flashRevealed ? `
          <div class="flash-back">
            <div class="rev-formula-box">${esc(it.f)}</div>
            ${it.a ? `<div class="rev-val-row">✓ Answer: ${esc(it.a)}</div>` : ''}
            ${it.t ? `<div class="rev-trap-box"><strong>Trap:</strong> ${esc(it.t)}</div>` : ''}
            <div class="rev-q-src">${esc(it.src)}</div>
          </div>
        ` : `<button type="button" class="btn btn-primary" id="flashRevealBtn" style="width:100%">Reveal Formula, Answer &amp; Trap</button>`}
      </div>
      <div class="flash-controls">
        <button type="button" class="btn btn-secondary" id="flashPrevBtn" ${flashIdx === 0 ? 'disabled' : ''}>← Prev</button>
        <button type="button" class="btn ${isRev ? 'btn-secondary' : 'btn-primary'} flash-rev-btn" id="flashMarkRevBtn">${isRev ? '✓ Revised' : 'Mark Revised & Next'}</button>
        <button type="button" class="btn btn-secondary" id="flashNextBtn" ${flashIdx >= filtered.length - 1 ? 'disabled' : ''}>Next →</button>
      </div>
    `;
    renderMath(flashEl);
    wireCardActions(flashEl);
    if ($('flashRevealBtn')) {
      $('flashRevealBtn').onclick = () => { flashRevealed = true; renderPoints(); };
    }
    $('flashPrevBtn').onclick = () => { flashIdx = Math.max(0, flashIdx - 1); flashRevealed = false; renderPoints(); };
    $('flashNextBtn').onclick = () => { flashIdx = Math.min(filtered.length - 1, flashIdx + 1); flashRevealed = false; renderPoints(); };
    $('flashMarkRevBtn').onclick = () => {
      revState.revised[it.id] = 1;
      saveRevState();
      if (flashIdx < filtered.length - 1) { flashIdx++; flashRevealed = false; }
      renderSidebarAndPills();
      renderPoints();
    };
  }

  function wireCardActions(container) {
    container.querySelectorAll('[data-rev]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.rev;
        if (revState.revised[id]) delete revState.revised[id];
        else revState.revised[id] = 1;
        saveRevState();
        renderSidebarAndPills();
        renderPoints();
      };
    });
    container.querySelectorAll('[data-pin]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.pin;
        if (revState.pinned[id]) delete revState.pinned[id];
        else revState.pinned[id] = 1;
        saveRevState();
        toast(revState.pinned[id] ? 'Point pinned ★' : 'Unpinned');
        renderPoints();
      };
    });
  }

  function renderAll() {
    renderSidebarAndPills();
    renderHeroAndCharts();
    renderPoints();
  }

  // Events
  let searchTimer = null;
  $('revSearch').oninput = (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      searchQuery = e.target.value;
      visibleLimit = PAGE_SIZE;
      flashIdx = 0;
      flashRevealed = false;
      renderAll();
    }, 150);
  };

  $('revViewSeg').querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      viewMode = b.dataset.view;
      $('revViewSeg').querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      if (activeSubj === 'CHARTS' && !searchQuery.trim()) {
        activeSubj = 'AE-1';
        renderAll();
      } else {
        renderPoints();
      }
    };
  });

  $('revFilters').querySelectorAll('[data-rf]').forEach((b) => {
    b.onclick = () => {
      activeFilter = b.dataset.rf;
      visibleLimit = PAGE_SIZE;
      flashIdx = 0;
      flashRevealed = false;
      $('revFilters').querySelectorAll('[data-rf]').forEach((x) => x.classList.toggle('active', x === b));
      if (activeSubj === 'CHARTS' && !searchQuery.trim()) activeSubj = 'ALL';
      renderAll();
    };
  });

  $('revLoadMoreBtn').onclick = () => { visibleLimit += PAGE_SIZE; renderPoints(); };
  $('revShowAllBtn').onclick = () => { visibleLimit = 99999; renderPoints(); };
  $('revMarkAllBtn').onclick = () => {
    const filtered = getFilteredItems().slice(0, visibleLimit);
    filtered.forEach((it) => { revState.revised[it.id] = 1; });
    saveRevState();
    renderSidebarAndPills();
    renderPoints();
    toast(`Marked ${filtered.length} points revised ✓`);
  };

  $('revThemeBtn').onclick = () => {
    const order = ['dark', 'light', 'sepia'];
    prefs.theme = order[(order.indexOf(prefs.theme) + 1) % order.length];
    applyPrefs();
    toast(`Theme: ${prefs.theme}`);
  };
  $('revFontDec').onclick = () => { prefs.fontSize = Math.max(13, prefs.fontSize - 1); applyPrefs(); };
  $('revFontInc').onclick = () => { prefs.fontSize = Math.min(20, prefs.fontSize + 1); applyPrefs(); };
  $('revPrintBtn').onclick = () => {
    if (visibleLimit < 99999 && activeSubj !== 'CHARTS' && activeSubj !== 'ALL') {
      visibleLimit = 99999;
      renderPoints();
    }
    setTimeout(() => window.print(), 200);
  };

  // Boot
  applyPrefs();
  renderAll();
})();
