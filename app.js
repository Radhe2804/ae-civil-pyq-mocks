/* ============================================================================
   AE Civil PYQ Mock Suite — Offline-First Portrait & Landscape Test Engine
   Works directly via file:// AND http:// using <script> mock loading.
   Preserves each mock's original localStorage KEY format for compatibility.
   ============================================================================ */
(function () {
  'use strict';

  const CATALOG = Array.isArray(window.__MOCK_CATALOG) ? window.__MOCK_CATALOG : [];
  const PREFS_KEY = 'pyq-suite-prefs-v1';
  const BOOKMARKS_KEY = 'pyq-suite-bookmarks-v1';
  const RECENT_KEY = 'pyq-suite-recent-v1';
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

  // In-memory mock cache + JSONP-style registration hook for file:// compatibility
  const mockCache = new Map();
  const mockWaiters = new Map();
  window.__registerMock = function (key, payload) {
    mockCache.set(key, payload);
    const waiters = mockWaiters.get(key);
    if (waiters) {
      mockWaiters.delete(key);
      waiters.forEach((fn) => fn.resolve(payload));
    }
  };

  function loadMockData(key) {
    if (mockCache.has(key)) return Promise.resolve(mockCache.get(key));
    return new Promise((resolve, reject) => {
      if (!mockWaiters.has(key)) mockWaiters.set(key, []);
      mockWaiters.get(key).push({ resolve, reject });
      // Avoid injecting duplicate script tags for the same key
      if (document.querySelector(`script[data-mock-key="${key}"]`)) return;
      const sc = document.createElement('script');
      sc.src = `data/mocks/${encodeURIComponent(key)}.js`;
      sc.async = true;
      sc.dataset.mockKey = key;
      sc.onerror = () => {
        const ws = mockWaiters.get(key) || [];
        mockWaiters.delete(key);
        ws.forEach((fn) => fn.reject(new Error(`Failed to load mock bundle: ${key}`)));
        sc.remove();
      };
      document.body.appendChild(sc);
    });
  }

  // ---------- Preferences & Persistence ----------
  const defaultPrefs = {
    theme: 'dark',          // dark | light | sepia
    layout: 'auto',         // auto | split | focus | paper
    fontSize: 16,           // 14..21
    palSide: 'right',       // left | right
    showSourceInExam: true,
    autoAdvance: false,
  };

  const CLOUD = window.__CLOUD || null;
  function sk(key) {
    return CLOUD ? CLOUD.scopedKey(key) : key;
  }
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(sk(key));
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }
  function writeJSON(key, value) {
    try {
      localStorage.setItem(sk(key), JSON.stringify(value));
    } catch {
      // Storage full or disabled
    }
  }
  function removeKey(key) {
    try {
      localStorage.removeItem(sk(key));
    } catch {}
  }

  let prefs = { ...defaultPrefs, ...readJSON(PREFS_KEY, {}) };
  let bookmarksMap = readJSON(BOOKMARKS_KEY, {}); // { [mockKey]: { [qIdx]: { qNumber, stem, subject, topicTag } } }
  let recentMeta = readJSON(RECENT_KEY, {});      // { lastKey, opened: { [key]: ts } }

  function reloadScopedCaches() {
    prefs = { ...defaultPrefs, ...readJSON(PREFS_KEY, {}) };
    bookmarksMap = readJSON(BOOKMARKS_KEY, {});
    recentMeta = readJSON(RECENT_KEY, {});
  }

  function savePrefs() {
    writeJSON(PREFS_KEY, prefs);
    if (CLOUD) CLOUD.schedulePrefsPush(prefs);
  }
  function saveBookmarks() { writeJSON(BOOKMARKS_KEY, bookmarksMap); }
  function saveRecent(key) {
    recentMeta.lastKey = key;
    recentMeta.opened = recentMeta.opened || {};
    recentMeta.opened[key] = Date.now();
    writeJSON(RECENT_KEY, recentMeta);
  }

  function loadMockState(entry) {
    const raw = readJSON(entry.key, null) || {};
    return {
      a: raw.a && typeof raw.a === 'object' ? { ...raw.a } : {},
      m: Array.isArray(raw.m) ? raw.m : [],
      remaining: typeof raw.remaining === 'number' ? raw.remaining : entry.durationSeconds,
      mode: raw.mode === 'practice' ? 'practice' : 'exam',
      neg: !!raw.neg,
      locked: !!raw.locked,
      paused: !!raw.paused,
      idx: typeof raw.idx === 'number' ? raw.idx : 0,
      submittedAt: raw.submittedAt || null,
    };
  }

  function saveMockState(key, st, immediateSync = false) {
    const payload = {
      a: st.a,
      m: [...st.marked],
      remaining: st.remaining,
      mode: st.mode,
      neg: st.neg,
      locked: st.locked,
      paused: st.paused,
      idx: st.idx,
      submittedAt: st.submittedAt || null,
      updatedAt: Date.now(),
    };
    writeJSON(key, payload);
    if (CLOUD) {
      const sum = readJSON(`${key}__summary`, null);
      const entry = CATALOG.find((c) => c.key === key);
      const immediate = immediateSync || st.locked || st.paused;
      CLOUD.scheduleAttemptPush(key, payload, sum, entry ? entry.totalQuestions : 0, immediate);
    }
  }

  function getBookmarksForMock(key) {
    return bookmarksMap[key] || {};
  }
  function isBookmarked(key, qIdx) {
    return !!(bookmarksMap[key] && bookmarksMap[key][qIdx]);
  }
  function toggleBookmark(entry, q, qIdx) {
    if (!bookmarksMap[entry.key]) bookmarksMap[entry.key] = {};
    if (bookmarksMap[entry.key][qIdx]) {
      delete bookmarksMap[entry.key][qIdx];
      if (!Object.keys(bookmarksMap[entry.key]).length) delete bookmarksMap[entry.key];
      saveBookmarks();
      if (CLOUD) CLOUD.syncBookmark(entry.key, qIdx, null);
      return false;
    }
    const info = {
      qNumber: q.qNumber,
      stem: String(q.stem || '').slice(0, 180),
      subject: q.subject || entry.subjectCode || 'AE',
      topicTag: q.topicTag || entry.subjectName || '',
    };
    bookmarksMap[entry.key][qIdx] = info;
    saveBookmarks();
    if (CLOUD) CLOUD.syncBookmark(entry.key, qIdx, info);
    return true;
  }
  function totalBookmarkCount() {
    let n = 0;
    for (const k of Object.keys(bookmarksMap)) n += Object.keys(bookmarksMap[k] || {}).length;
    return n;
  }

  // ---------- Helpers ----------
  const $ = (id) => document.getElementById(id);
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function fmtNum(n) {
    return (Math.round(n * 100) / 100).toString();
  }
  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    return `${m}:${String(r).padStart(2, '0')}`;
  }
  function fmtDurShort(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    if (m >= 60) return `${Math.floor(m / 60)}h ${m % 60}m`;
    if (m === 0) return `${r}s`;
    return `${m}m ${r}s`;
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
    } catch {
      // Ignore malformed LaTeX
    }
  }
  function formatExplanationHTML(text) {
    const safe = esc(text || '');
    return safe
      .split(/\n{2,}/)
      .map((para) => `<p>${para.replace(/\n/g, '<br>')}</p>`)
      .join('');
  }
  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  function applyThemeAndFont() {
    document.documentElement.setAttribute('data-theme', prefs.theme);
    document.documentElement.style.setProperty('--q-font-size', `${prefs.fontSize}px`);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.content = prefs.theme === 'light' ? '#f3f5f9' : prefs.theme === 'sepia' ? '#efe6d5' : '#0b0f17';
    }
    const iconUse = $('libThemeBtn')?.querySelector('use');
    if (iconUse) {
      iconUse.setAttribute('href', prefs.theme === 'light' ? '#i-moon' : '#i-sun');
    }
    if ($('fontSizeVal')) $('fontSizeVal').textContent = `${prefs.fontSize}px`;
    if ($('fontRange')) $('fontRange').value = prefs.fontSize;
    syncSeg('setThemeSeg', prefs.theme);
    syncSeg('setLayoutSeg', prefs.layout);
    syncSeg('setPalSideSeg', prefs.palSide);
    if ($('setSourceToggle')) $('setSourceToggle').checked = prefs.showSourceInExam;
    if ($('setAutoAdvToggle')) $('setAutoAdvToggle').checked = prefs.autoAdvance;
    applyExamLayout();
  }

  function cycleTheme() {
    const order = ['dark', 'light', 'sepia'];
    prefs.theme = order[(order.indexOf(prefs.theme) + 1) % order.length];
    savePrefs();
    applyThemeAndFont();
    toast(`Theme: ${prefs.theme === 'light' ? 'Paper Light' : prefs.theme === 'sepia' ? 'Sepia' : 'Dark'}`);
  }

  function resolveLayout() {
    if (prefs.layout !== 'auto') return prefs.layout;
    // Smart auto-detection: landscape & wide enough => split, otherwise focus portrait
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (w >= 900 || (w >= 760 && w > h)) return 'split';
    return 'focus';
  }

  function applyExamLayout() {
    const view = $('examView');
    if (!view) return;
    const effective = resolveLayout();
    view.setAttribute('data-layout', effective);
    view.setAttribute('data-pal-side', prefs.palSide || 'right');

    // Update quick layout icon tooltip
    const qlb = $('quickLayoutBtn');
    if (qlb) {
      const iconMap = { auto: '#i-auto', split: '#i-landscape', focus: '#i-portrait', paper: '#i-paper' };
      const labelMap = { auto: 'Auto', split: 'Landscape Split', focus: 'Portrait Focus', paper: 'Scroll Paper' };
      qlb.querySelector('use')?.setAttribute('href', iconMap[prefs.layout] || '#i-auto');
      qlb.title = `Layout: ${labelMap[prefs.layout]} (click to cycle)`;
    }

    // Re-render stage if switching to/from paper mode during an active exam
    if (active && active.data) {
      if (effective === 'paper') {
        renderPaperView();
      } else {
        $('paperQuestionsList').hidden = true;
        $('singleQuestionCard').hidden = false;
        renderSingleQuestion(false);
      }
      updateFilterBarVisibility();
      updatePalette();
    }
  }

  function syncSeg(id, val) {
    const el = $(id);
    if (!el) return;
    el.querySelectorAll('button[data-val]').forEach((b) => {
      b.classList.toggle('active', b.dataset.val === val);
    });
  }

  // ---------- Library View ----------
  let libTab = 'all';
  let libSearch = '';
  let libSubject = '';
  let libSort = 'num-asc';

  function initLibraryFilters() {
    const sel = $('libSubjectFilter');
    if (!sel || sel.options.length > 1) return;
    const subjMap = new Map();
    for (const c of CATALOG) {
      if (c.type === 'subject' && c.subjectCode) {
        subjMap.set(c.subjectCode, c.subjectName);
      }
    }
    const sorted = [...subjMap.entries()].sort((a, b) => {
      const na = parseInt(a[0].replace(/\D/g, ''), 10) || 0;
      const nb = parseInt(b[0].replace(/\D/g, ''), 10) || 0;
      return na - nb;
    });
    for (const [code, name] of sorted) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = `${code} — ${name}`;
      sel.appendChild(opt);
    }
  }

  function summarizeCatalog() {
    let completed = 0;
    let inProgress = 0;
    let attemptedTotal = 0;
    let fullCount = 0;
    let subjCount = 0;
    let totalQuestionsAll = 0;
    let gradedCorrect = 0;
    let gradedAttempted = 0;
    let continueCandidate = null;

    const enriched = CATALOG.map((entry) => {
      if (entry.type === 'full') fullCount++;
      else subjCount++;
      totalQuestionsAll += entry.totalQuestions;

      const st = loadMockState(entry);
      const attempted = Object.keys(st.a).length;
      const pct = entry.totalQuestions ? Math.round((attempted / entry.totalQuestions) * 100) : 0;
      const hasProgress = attempted > 0 && !st.locked;
      if (st.locked) completed++;
      else if (hasProgress) inProgress++;
      attemptedTotal += attempted;

      // Accuracy from submitted mocks (we only load exact correctIdx if cached)
      const scoreSummary = readJSON(`${entry.key}__summary`, null);
      if (scoreSummary && (st.locked || st.mode === 'practice')) {
        gradedCorrect += scoreSummary.correct || 0;
        gradedAttempted += scoreSummary.attempted || 0;
      }

      const openedAt = (recentMeta.opened && recentMeta.opened[entry.key]) || 0;
      const item = { entry, st, attempted, pct, hasProgress, openedAt, scoreSummary };
      if (hasProgress && (!continueCandidate || openedAt > continueCandidate.openedAt)) {
        continueCandidate = item;
      }
      return item;
    });

    const bmTotal = totalBookmarkCount();
    const bmMocksCount = Object.keys(bookmarksMap).length;

    $('libSubtitle').textContent = `${CATALOG.length} Mocks · ${totalQuestionsAll.toLocaleString()} Qs · Offline`;
    $('statCompleted').textContent = `${completed} / ${CATALOG.length}`;
    $('statCompletedBar').style.width = `${CATALOG.length ? Math.round((completed / CATALOG.length) * 100) : 0}%`;
    $('statAttempted').textContent = attemptedTotal.toLocaleString();
    $('statAttemptedSub').textContent = `of ${totalQuestionsAll.toLocaleString()} total`;
    $('statAccuracy').textContent = gradedAttempted > 0 ? `${Math.round((gradedCorrect / gradedAttempted) * 100)}%` : '—';
    $('statAccuracySub').textContent = gradedAttempted > 0 ? `${gradedCorrect}/${gradedAttempted} graded Qs` : 'submit a mock to track';
    $('statBookmarked').textContent = String(bmTotal);
    $('statInProgressSub').textContent = `${inProgress} mock${inProgress === 1 ? '' : 's'} in progress`;

    $('cntAll').textContent = CATALOG.length;
    $('cntFull').textContent = fullCount;
    $('cntSubject').textContent = subjCount;
    $('cntProgress').textContent = inProgress;
    $('cntCompleted').textContent = completed;
    $('cntBookmarked').textContent = bmMocksCount;

    // Continue Banner
    const cont = $('continueCard');
    if (continueCandidate) {
      const { entry, st, attempted, pct } = continueCandidate;
      cont.hidden = false;
      cont.innerHTML = `
        <div class="continue-info">
          <span class="continue-kicker">Continue Where You Left Off</span>
          <div class="continue-title">${esc(entry.shortTitle)}</div>
          <div class="continue-meta">${attempted}/${entry.totalQuestions} attempted (${pct}%) · ${fmtTime(st.remaining)} left · ${st.mode === 'practice' ? 'Practice Mode' : 'Exam Mode'}</div>
        </div>
        <button class="btn btn-primary" id="continueResumeBtn">Resume Mock <svg class="ic"><use href="#i-next"/></svg></button>
      `;
      $('continueResumeBtn').onclick = () => launchMock(entry.key);
    } else {
      cont.hidden = true;
    }

    return enriched;
  }

  function renderLibrary() {
    initLibraryFilters();
    const items = summarizeCatalog();
    const q = libSearch.trim().toLowerCase();

    let filtered = items.filter(({ entry, st, hasProgress }) => {
      if (libTab === 'full' && entry.type !== 'full') return false;
      if (libTab === 'subject' && entry.type !== 'subject') return false;
      if (libTab === 'progress' && !hasProgress) return false;
      if (libTab === 'completed' && !st.locked) return false;
      if (libTab === 'bookmarked' && !Object.keys(getBookmarksForMock(entry.key)).length) return false;

      if (libSubject && entry.subjectCode !== libSubject) return false;
      if (q) {
        const hay = `${entry.mockNumber} ${entry.title} ${entry.shortTitle} ${entry.subjectCode || ''} ${entry.subjectName} ${entry.dateLabel} ${(entry.topics || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      switch (libSort) {
        case 'num-desc': return b.entry.mockNumber - a.entry.mockNumber;
        case 'q-desc': return b.entry.totalQuestions - a.entry.totalQuestions;
        case 'q-asc': return a.entry.totalQuestions - b.entry.totalQuestions;
        case 'recent': return (b.openedAt || 0) - (a.openedAt || 0) || a.entry.mockNumber - b.entry.mockNumber;
        case 'score-asc': {
          const sa = a.scoreSummary ? a.scoreSummary.score / a.entry.totalQuestions : 99;
          const sb = b.scoreSummary ? b.scoreSummary.score / b.entry.totalQuestions : 99;
          return sa - sb || a.entry.mockNumber - b.entry.mockNumber;
        }
        default: return a.entry.mockNumber - b.entry.mockNumber;
      }
    });

    const grid = $('mockGrid');
    const empty = $('mockEmpty');
    if (!filtered.length) {
      grid.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    grid.innerHTML = filtered.map(({ entry, st, attempted, pct, hasProgress, scoreSummary }) => {
      const e = entry.difficulty?.easy || 0;
      const m = entry.difficulty?.medium || 0;
      const h = entry.difficulty?.hard || 0;
      const tot = entry.totalQuestions || 1;
      const bmCount = Object.keys(getBookmarksForMock(entry.key)).length;

      const statusBadge = st.locked
        ? `<span class="badge badge-status-done">✓ Completed</span>`
        : hasProgress
          ? `<span class="badge badge-status-prog">${pct}% Done</span>`
          : '';
      const figBadge = entry.figureCount > 0
        ? `<span class="badge badge-fig" title="${entry.figureCount} diagram(s)"><svg class="ic-sm" style="width:12px;height:12px"><use href="#i-image"/></svg>${entry.figureCount}</span>`
        : '';
      const bmBadge = bmCount > 0
        ? `<span class="badge" style="background:var(--purple-soft);color:var(--purple)">★ ${bmCount}</span>`
        : '';

      const footLeft = st.locked && scoreSummary
        ? `<span class="mock-score-pill">Score: ${fmtNum(scoreSummary.score)}/${entry.totalQuestions} (${Math.round((scoreSummary.correct / Math.max(1, entry.totalQuestions)) * 100)}%)</span>`
        : `<div class="mock-prog-wrap">
             <div class="mock-prog-track"><div class="mock-prog-fill ${st.locked ? 'done' : ''}" style="width:${st.locked ? 100 : pct}%"></div></div>
             <span class="tabular" style="color:var(--text-muted)">${attempted}/${entry.totalQuestions}</span>
           </div>`;

      const cta = st.locked ? 'Review →' : hasProgress ? 'Resume →' : 'Start →';

      return `
        <button type="button" class="mock-card" data-key="${esc(entry.key)}">
          <div class="mock-card-top">
            <div class="mock-badges">
              <span class="badge ${entry.type === 'full' ? 'badge-full' : 'badge-subj'}">${entry.type === 'full' ? 'FULL AE' : esc(entry.subjectCode || 'SUBJECT')}</span>
              ${statusBadge}
              ${figBadge}
              ${bmBadge}
            </div>
            <span class="mock-num">#${entry.mockNumber}</span>
          </div>
          <div class="mock-card-title">${esc(entry.shortTitle)}</div>
          <div class="mock-card-meta">
            <span>${entry.totalQuestions} Qs</span>
            <span>·</span>
            <span>${entry.durationMinutes} min</span>
            ${entry.type === 'full' ? `<span>·</span><span>20 Topics</span>` : ''}
            ${entry.dateLabel ? `<span>·</span><span>${esc(entry.dateLabel)}</span>` : ''}
          </div>
          <div class="diff-bar" title="Easy: ${e}, Medium: ${m}, Hard: ${h}">
            ${e ? `<span class="seg-e" style="width:${(e / tot) * 100}%"></span>` : ''}
            ${m ? `<span class="seg-m" style="width:${(m / tot) * 100}%"></span>` : ''}
            ${h ? `<span class="seg-h" style="width:${(h / tot) * 100}%"></span>` : ''}
          </div>
          <div class="mock-card-foot">
            ${footLeft}
            <span class="mock-cta">${cta}</span>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.mock-card').forEach((btn) => {
      btn.onclick = () => openStartModal(btn.dataset.key);
    });
  }

  // ---------- Start / Resume Modal ----------
  let pendingEntry = null;
  let pendingMode = 'exam';

  function openStartModal(key) {
    const entry = CATALOG.find((c) => c.key === key);
    if (!entry) return;
    pendingEntry = entry;
    const st = loadMockState(entry);
    const attempted = Object.keys(st.a).length;
    pendingMode = st.mode;

    $('startModalBadge').textContent = entry.type === 'full' ? `FULL MOCK #${entry.mockNumber}` : `SUBJECT MOCK #${entry.mockNumber} · ${entry.subjectCode || ''}`;
    $('startModalTitle').textContent = entry.shortTitle;
    $('startModalDesc').textContent = entry.description || `${entry.totalQuestions} previous-year questions in ${entry.durationMinutes} minutes.`;

    const e = entry.difficulty?.easy || 0;
    const m = entry.difficulty?.medium || 0;
    const h = entry.difficulty?.hard || 0;
    $('startModalSpecs').innerHTML = `
      <div class="spec-box"><strong>${entry.totalQuestions}</strong><span>Questions</span></div>
      <div class="spec-box"><strong>${entry.durationMinutes} min</strong><span>Duration</span></div>
      <div class="spec-box"><strong>${e}/${m}/${h}</strong><span>Easy / Med / Hard</span></div>
    `;

    syncSeg('startModeSeg', pendingMode);
    $('startModeHint').textContent = pendingMode === 'practice'
      ? 'Instant answer & detailed solution right after you tap an option.'
      : 'Answers stay hidden until you submit. Change or clear anytime.';

    const disableModeSwitch = attempted > 0 || st.locked;
    $('startModeSeg').querySelectorAll('button').forEach((b) => { b.disabled = disableModeSwitch; });

    $('startNegToggle').checked = st.neg;
    $('startNegToggle').disabled = st.locked;

    syncSeg('startLayoutSeg', prefs.layout);
    $('startOrigLink').href = encodeURI(entry.filename);

    $('startResetBtn').hidden = !(attempted > 0 || st.locked);
    $('startConfirmBtn').textContent = st.locked ? 'Open Review' : attempted > 0 ? `Resume (${attempted}/${entry.totalQuestions})` : 'Start Mock';

    openModal('startModal');
  }

  // ---------- Active Exam State ----------
  let active = null; // { entry, data, a, marked, remaining, mode, neg, locked, paused, idx, submittedAt, timerId, palFilter, stageFilter, topicFilter, retryMode, retryOriginalIndices }

  async function launchMock(key, overrides = null) {
    const entry = CATALOG.find((c) => c.key === key);
    if (!entry) return;
    closeModal('startModal');

    // Show quick loading toast for bigger mocks with diagrams
    if (!mockCache.has(key)) toast('Loading mock...');

    let data;
    try {
      data = await loadMockData(key);
    } catch (err) {
      toast('Could not load mock data. Run node build-data.js.');
      return;
    }

    stopTimer();
    saveRecent(key);
    const saved = loadMockState(entry);

    active = {
      entry,
      data,
      a: saved.a,
      marked: new Set(saved.m),
      remaining: saved.remaining,
      mode: (overrides && overrides.mode && !Object.keys(saved.a).length && !saved.locked) ? overrides.mode : saved.mode,
      neg: (overrides && typeof overrides.neg === 'boolean' && !saved.locked) ? overrides.neg : saved.neg,
      locked: saved.locked,
      paused: saved.paused,
      idx: Math.min(Math.max(0, saved.idx || 0), data.questions.length - 1),
      submittedAt: saved.submittedAt,
      palFilter: 'all',
      stageFilter: 'all',
      topicFilter: '',
      retryMode: false,
      retryList: null,
      timerId: null,
    };

    if (active.remaining <= 0 && !active.locked) {
      active.remaining = 0;
      active.locked = true;
    }
    saveMockState(entry.key, active);
    if (active.locked) persistScoreSummary();

    $('libraryView').hidden = true;
    $('examView').hidden = false;
    $('examView').classList.remove('palette-open', 'palette-collapsed');
    window.scrollTo(0, 0);

    $('examBadge').textContent = entry.type === 'full' ? `MOCK ${entry.mockNumber}` : (entry.subjectCode || `MOCK ${entry.mockNumber}`);
    $('examTitle').textContent = (window.innerWidth <= 480 && entry.type === 'full')
      ? `Mock ${entry.mockNumber}${entry.version && /v2/i.test(entry.version) ? ' v2' : ''}`
      : entry.shortTitle;

    // Reset palette filter UI
    $('paletteFilters').querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c.dataset.pf === 'all'));

    applyExamLayout();
    updateHeaderAndBanner();
    buildPalette();

    if (active.locked) {
      renderResultSummary();
    } else {
      $('resultSummary').hidden = true;
    }

    if (resolveLayout() === 'paper') {
      renderPaperView();
    } else {
      $('paperQuestionsList').hidden = true;
      $('singleQuestionCard').hidden = false;
      renderSingleQuestion(false);
    }

    updateFilterBarVisibility();
    startTimer();

    // Update URL hash for convenient refresh
    try { history.replaceState(null, '', `#mock=${encodeURIComponent(key)}`); } catch {}
  }

  function returnToLibrary() {
    if (active) {
      saveMockState(active.entry.key, active);
      stopTimer();
    }
    active = null;
    $('examView').hidden = true;
    $('libraryView').hidden = false;
    $('paletteBackdrop').hidden = true;
    try { history.replaceState(null, '', '#'); } catch {}
    renderLibrary();
    window.scrollTo(0, 0);
  }

  // ---------- Timer ----------
  function startTimer() {
    stopTimer();
    if (!active || active.locked || active.retryMode) return;
    active.timerId = setInterval(() => {
      if (!active || active.locked || active.paused || active.retryMode) return;
      active.remaining = Math.max(0, active.remaining - 1);
      updateTimerDisplay();
      if (active.remaining % 5 === 0 || active.remaining < 10) {
        saveMockState(active.entry.key, active);
      }
      if (active.remaining <= 0) {
        submitMock(true);
      }
    }, 1000);
  }
  function stopTimer() {
    if (active && active.timerId) {
      clearInterval(active.timerId);
      active.timerId = null;
    }
  }
  function togglePause() {
    if (!active || active.locked || active.retryMode) return;
    active.paused = !active.paused;
    saveMockState(active.entry.key, active);
    updateHeaderAndBanner();
    toast(active.paused ? 'Timer paused' : 'Timer resumed');
  }
  function updateTimerDisplay() {
    if (!active) return;
    const pill = $('timerPill');
    const txt = $('timerText');
    const pauseBtn = $('timerPauseBtn');
    if (active.locked || active.retryMode) {
      txt.textContent = active.retryMode ? 'RETRY' : 'DONE';
      pill.className = 'timer-pill paused';
      pauseBtn.hidden = true;
      return;
    }
    pauseBtn.hidden = false;
    txt.textContent = fmtTime(active.remaining);
    pauseBtn.querySelector('use')?.setAttribute('href', active.paused ? '#i-play' : '#i-pause');
    pauseBtn.setAttribute('aria-label', active.paused ? 'Resume timer' : 'Pause timer');
    pill.className = 'timer-pill' + (active.paused ? ' paused' : active.remaining <= 120 ? ' danger' : active.remaining <= 600 ? ' warn' : '');
  }

  // ---------- Scoring ----------
  function computeStats(state = active) {
    const Q = state.data.questions;
    let correct = 0, wrong = 0;
    Q.forEach((qq, i) => {
      if (state.a[i] === undefined) return;
      if (state.a[i] === qq.correctIdx) correct++;
      else wrong++;
    });
    const attempted = correct + wrong;
    const skipped = Q.length - attempted;
    const negDeduction = state.neg ? Math.abs(state.entry.neg || -0.25) * wrong : 0;
    const score = correct - negDeduction;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { total: Q.length, correct, wrong, attempted, skipped, negDeduction, score, accuracy };
  }

  function persistScoreSummary() {
    if (!active) return;
    const s = computeStats(active);
    const sum = {
      correct: s.correct,
      wrong: s.wrong,
      attempted: s.attempted,
      score: s.score,
      total: s.total,
      neg: active.neg,
    };
    writeJSON(`${active.entry.key}__summary`, sum);
    saveMockState(active.entry.key, active, true);
  }

  // ---------- Header & Banner ----------
  function updateHeaderAndBanner() {
    if (!active) return;
    const s = computeStats(active);
    const modeEl = $('examModeLabel');
    const isNarrow = window.innerWidth <= 480;
    $('examTitle').textContent = (isNarrow && active.entry.type === 'full')
      ? `Mock ${active.entry.mockNumber}${active.entry.version && /v2/i.test(active.entry.version) ? ' v2' : ''}`
      : active.entry.shortTitle;
    if (active.retryMode) {
      modeEl.textContent = isNarrow ? 'Retry' : 'Retry Wrong';
      modeEl.className = 'mode-pill practice';
    } else if (active.locked) {
      modeEl.textContent = isNarrow ? 'Review' : 'Review Mode';
      modeEl.className = 'mode-pill review';
    } else if (active.mode === 'practice') {
      modeEl.textContent = isNarrow ? 'Practice' : 'Practice Mode';
      modeEl.className = 'mode-pill practice';
    } else {
      modeEl.textContent = active.neg ? 'Exam (−0.25)' : (isNarrow ? 'Exam' : 'Exam Mode');
      modeEl.className = 'mode-pill';
    }

    $('examAttemptMeta').textContent = `${s.attempted}/${s.total}`;
    const showScore = active.locked || active.mode === 'practice';
    $('examScoreMetaWrap').hidden = !showScore;
    if (showScore) $('examScoreMeta').textContent = fmtNum(s.score);

    $('examProgressFill').style.width = `${s.total ? Math.round((s.attempted / s.total) * 100) : 0}%`;
    $('submitExamBtn').textContent = active.locked ? 'Result' : 'Submit';
    $('paletteSubmitBtn').textContent = active.locked ? 'View Result' : 'Submit Mock';
    $('pfWrongChip').hidden = !(active.locked || active.mode === 'practice');

    updateTimerDisplay();

    const banner = $('examBanner');
    if (active.retryMode) {
      banner.hidden = false;
      banner.className = 'exam-banner review-banner';
      banner.innerHTML = `<span>Practicing ${active.retryList.length} wrong/skipped question${active.retryList.length === 1 ? '' : 's'} — original score is safe.</span> <button class="btn btn-secondary btn-sm" id="exitRetryBtn">Exit Retry</button>`;
      $('exitRetryBtn').onclick = exitRetryMode;
    } else if (active.paused && !active.locked) {
      banner.hidden = false;
      banner.className = 'exam-banner';
      banner.innerHTML = `<span>Mock paused · ${fmtTime(active.remaining)} remaining</span> <button class="btn btn-primary btn-sm" id="resumeBannerBtn">Resume Timer</button>`;
      $('resumeBannerBtn').onclick = togglePause;
    } else {
      banner.hidden = true;
    }
  }

  // ---------- Stage Filters (Review & Paper) ----------
  function getVisibleIndices() {
    if (!active) return [];
    if (active.retryMode) return active.retryList || [];
    const Q = active.data.questions;
    const f = active.stageFilter;
    const topic = active.topicFilter;
    const res = [];
    for (let i = 0; i < Q.length; i++) {
      const qq = Q[i];
      if (topic && qq.topicTag !== topic && qq.subject !== topic) continue;
      if (f === 'wrong' && !(active.a[i] !== undefined && active.a[i] !== qq.correctIdx)) continue;
      if (f === 'skipped' && active.a[i] !== undefined) continue;
      if (f === 'correct' && active.a[i] !== qq.correctIdx) continue;
      if (f === 'marked' && !active.marked.has(i)) continue;
      if (f === 'bookmarked' && !isBookmarked(active.entry.key, i)) continue;
      res.push(i);
    }
    return res;
  }

  function updateFilterBarVisibility() {
    if (!active) return;
    const bar = $('stageFilterBar');
    const show = (active.locked || resolveLayout() === 'paper') && !active.retryMode;
    bar.hidden = !show;
    if (!show) return;

    const s = computeStats(active);
    const chips = [
      { id: 'all', label: `All (${s.total})` },
      ...(active.locked || active.mode === 'practice'
        ? [
            { id: 'wrong', label: `Wrong (${s.wrong})` },
            { id: 'skipped', label: `Skipped (${s.skipped})` },
            { id: 'correct', label: `Correct (${s.correct})` },
          ]
        : [{ id: 'skipped', label: `Unanswered (${s.skipped})` }]),
      { id: 'marked', label: `Marked (${active.marked.size})` },
      { id: 'bookmarked', label: `Saved (${Object.keys(getBookmarksForMock(active.entry.key)).length})` },
    ];
    if (active.topicFilter) {
      chips.push({ id: '__clear_topic', label: `Topic: ${active.topicFilter} ✕` });
    }

    $('stageFilterChips').innerHTML = chips
      .map((c) => `<button type="button" class="chip ${active.stageFilter === c.id ? 'active' : ''}" data-sf="${esc(c.id)}">${esc(c.label)}</button>`)
      .join('');

    $('stageFilterChips').querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => {
        const sf = btn.dataset.sf;
        if (sf === '__clear_topic') {
          active.topicFilter = '';
        } else {
          active.stageFilter = sf;
        }
        const vis = getVisibleIndices();
        if (vis.length && !vis.includes(active.idx)) active.idx = vis[0];
        updateFilterBarVisibility();
        if (resolveLayout() === 'paper') renderPaperView();
        else renderSingleQuestion(true);
        updatePalette();
      };
    });

    const vis = getVisibleIndices();
    $('stageFilterCount').textContent = `Showing ${vis.length} of ${s.total}`;
  }

  // ---------- Question Card Builder ----------
  function buildReviewHTML(qq, chosenIdx) {
    let statusHead = '';
    if (chosenIdx === undefined) statusHead = `<div class="review-head skip">Not Answered · Correct option is ${LETTERS[qq.correctIdx]}</div>`;
    else if (chosenIdx === qq.correctIdx) statusHead = `<div class="review-head ok">✓ Correct Answer (${LETTERS[qq.correctIdx]})</div>`;
    else statusHead = `<div class="review-head bad">✕ Wrong — You picked ${LETTERS[chosenIdx]}, Correct is ${LETTERS[qq.correctIdx]}</div>`;

    const src = qq.source || {};
    const keyLabel = src.keyType === 'publisher' ? 'Publisher' : 'Official';

    let h = `<div class="review-box">${statusHead}`;
    if (qq.explanation) {
      h += `<div class="exp-body">${formatExplanationHTML(qq.explanation)}</div>`;
    }
    if (qq.stemNote) {
      h += `<div class="hl-card hl-note"><svg class="ic-sm"><use href="#i-info"/></svg><div><span class="hl-label">Note</span>${esc(qq.stemNote)}</div></div>`;
    }
    if (qq.keyFormula) {
      h += `<div class="hl-card hl-formula"><svg class="ic-sm"><use href="#i-formula"/></svg><div><span class="hl-label">Key Formula</span>${esc(qq.keyFormula)}</div></div>`;
    }
    if (qq.finalValue) {
      h += `<div class="hl-card hl-value"><svg class="ic-sm"><use href="#i-check"/></svg><div><span class="hl-label">Final Value</span>${esc(qq.finalValue)}</div></div>`;
    }
    if (qq.trap) {
      h += `<div class="hl-card hl-trap"><svg class="ic-sm"><use href="#i-alert"/></svg><div><span class="hl-label">Common Trap</span>${esc(qq.trap)}</div></div>`;
    }
    if (src.paper) {
      h += `<div class="src-strip" style="margin:2px 0 0"><strong>Source:</strong> <span>${esc(src.paper)}</span> · <span>${esc(src.date || '')}</span> · <span>Q${esc(src.qNumber)}</span> · <span>${keyLabel} Key</span></div>`;
    }
    h += `</div>`;
    return h;
  }

  function populateQuestionCard(container, i, options = {}) {
    const qq = active.data.questions[i];
    const inRetry = active.retryMode;
    const chosen = inRetry ? active.retryAns[i] : active.a[i];
    const reveal = inRetry
      ? chosen !== undefined
      : active.locked || (active.mode === 'practice' && chosen !== undefined);
    const marked = active.marked.has(i);
    const bookmarked = isBookmarked(active.entry.key, i);

    const diff = qq.difficulty || 'easy';
    const diffLabel = diff === 'hard' ? 'Hard' : diff === 'medium' ? 'Medium' : 'Easy';
    const showSrc = prefs.showSourceInExam || active.locked || reveal;
    const src = qq.source || {};

    let head = `
      <div class="q-top-bar">
        <div class="q-meta-tags">
          <span class="q-num-pill">Q${i + 1}</span>
          <span class="q-subject-tag">${esc(qq.subject || active.entry.subjectCode || 'AE')}${qq.topicTag ? ` · ${esc(qq.topicTag)}` : ''}</span>
          <span class="tag-diff d-${esc(diff)}">${diffLabel}</span>
          ${qq.isNumerical ? `<span class="tag-diff d-num">Numerical</span>` : ''}
        </div>
        <div class="q-card-actions-top">
          <button type="button" class="q-pill-btn ${marked ? 'marked' : ''}" data-act="mark" title="Mark for review (M)">
            <svg class="ic-sm" style="width:14px;height:14px"><use href="${marked ? '#i-star-fill' : '#i-star'}"/></svg>
            <span class="hide-narrow">${marked ? 'Marked' : 'Mark'}</span>
          </button>
          <button type="button" class="q-pill-btn ${bookmarked ? 'bookmarked' : ''}" data-act="bookmark" title="Bookmark question (B)">
            <svg class="ic-sm" style="width:14px;height:14px"><use href="${bookmarked ? '#i-bookmark-fill' : '#i-bookmark'}"/></svg>
            <span class="hide-narrow">${bookmarked ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>
    `;

    if (showSrc && src.paper) {
      const keyLabel = src.keyType === 'publisher' ? 'Publisher' : 'Official';
      head += `<div class="src-strip"><strong>PYQ:</strong> <span>${esc(src.paper)}</span> <span>·</span> <span>${esc(src.date || '')}</span> <span>·</span> <span>Q${esc(src.qNumber)}</span> <span>·</span> <span>${keyLabel} Key</span></div>`;
    }

    head += `<div class="q-stem">${esc(qq.stem)}</div>`;
    if (qq.stemEn) head += `<div class="q-stem-en">${esc(qq.stemEn)}</div>`;

    if (qq.figureImg) {
      head += `
        <button type="button" class="fig-wrap" data-act="zoom" aria-label="Zoom question figure">
          <img src="${qq.figureImg}" alt="Figure for question ${i + 1}">
          <span class="fig-zoom-hint"><svg class="ic-sm" style="width:13px;height:13px"><use href="#i-zoom"/></svg> Zoom</span>
        </button>
      `;
    }

    const optsHTML = (qq.options || []).map((op, j) => {
      let cls = 'opt-btn';
      let icon = '#i-check';
      if (reveal) {
        if (j === qq.correctIdx) { cls += ' correct'; icon = '#i-check'; }
        else if (j === chosen) { cls += ' wrong'; icon = '#i-x'; }
      } else if (j === chosen) {
        cls += ' selected';
      }
      const disabled = (!inRetry && (active.locked || (active.mode === 'practice' && chosen !== undefined))) || (inRetry && chosen !== undefined);
      return `
        <button type="button" class="${cls}" data-opt="${j}" ${disabled ? 'disabled' : ''}>
          <span class="opt-key">${LETTERS[j] || j + 1}</span>
          <span class="opt-text">${esc(op)}</span>
          <svg class="opt-status-icon"><use href="${icon}"/></svg>
        </button>
      `;
    }).join('');

    let footHTML = '';
    if (options.isPaper && !active.locked && active.mode === 'exam' && chosen !== undefined) {
      footHTML = `<div class="paper-card-foot"><button type="button" class="btn btn-secondary btn-sm" data-act="clear"><svg class="ic-sm"><use href="#i-clear"/></svg> Clear Answer</button></div>`;
    }

    const reviewHTML = reveal ? buildReviewHTML(qq, chosen) : '';
    container.innerHTML = `${head}<div class="options-list">${optsHTML}</div>${footHTML}${reviewHTML}`;

    // Render KaTeX across entire card (stem, options, explanations, keyFormula, trap!)
    renderMath(container);

    // Wire events
    container.querySelectorAll('.opt-btn').forEach((btn) => {
      btn.onclick = () => selectOption(i, Number(btn.dataset.opt), options.isPaper ? container : null);
    });
    const markBtn = container.querySelector('[data-act="mark"]');
    if (markBtn) markBtn.onclick = () => toggleMark(i, options.isPaper ? container : null);
    const bmBtn = container.querySelector('[data-act="bookmark"]');
    if (bmBtn) bmBtn.onclick = () => onToggleBookmark(i, options.isPaper ? container : null);
    const clearBtn = container.querySelector('[data-act="clear"]');
    if (clearBtn) clearBtn.onclick = () => clearAnswer(i, options.isPaper ? container : null);
    const zoomBtn = container.querySelector('[data-act="zoom"]');
    if (zoomBtn) zoomBtn.onclick = () => openLightbox(qq.figureImg);
  }

  function renderSingleQuestion(animate = true) {
    if (!active) return;
    const card = $('singleQuestionCard');
    const vis = getVisibleIndices();
    if (!vis.length) {
      card.innerHTML = `<div class="empty-state" style="border:none;background:transparent"><p>No questions match this filter.</p><button class="btn btn-secondary btn-sm" id="resetStageFilterBtn">Show All Questions</button></div>`;
      $('resetStageFilterBtn').onclick = () => {
        active.stageFilter = 'all';
        active.topicFilter = '';
        updateFilterBarVisibility();
        renderSingleQuestion(false);
        updatePalette();
      };
      updateNavButtons();
      return;
    }

    if (!vis.includes(active.idx)) active.idx = vis[0];
    populateQuestionCard(card, active.idx, { isPaper: false });
    if (animate) {
      card.classList.remove('anim-in');
      void card.offsetWidth;
      card.classList.add('anim-in');
    }
    updateNavButtons();
  }

  function renderPaperView() {
    if (!active) return;
    $('singleQuestionCard').hidden = true;
    const list = $('paperQuestionsList');
    list.hidden = false;
    const vis = getVisibleIndices();
    if (!vis.length) {
      list.innerHTML = `<div class="empty-state"><p>No questions match this filter.</p><button class="btn btn-secondary btn-sm" id="resetPaperFilterBtn">Show All</button></div>`;
      $('resetPaperFilterBtn').onclick = () => {
        active.stageFilter = 'all';
        active.topicFilter = '';
        updateFilterBarVisibility();
        renderPaperView();
        updatePalette();
      };
      return;
    }
    list.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (const idx of vis) {
      const card = document.createElement('article');
      card.className = 'q-card';
      card.id = `paper-q-${idx}`;
      populateQuestionCard(card, idx, { isPaper: true });
      frag.appendChild(card);
    }
    list.appendChild(frag);
  }

  // ---------- Interactions ----------
  function selectOption(qIdx, optIdx, paperCard = null) {
    if (!active) return;
    if (active.retryMode) {
      if (active.retryAns[qIdx] !== undefined) return;
      active.retryAns[qIdx] = optIdx;
      populateQuestionCard(paperCard || $('singleQuestionCard'), qIdx, { isPaper: !!paperCard });
      updatePalette();
      return;
    }
    if (active.locked) return;
    if (active.mode === 'practice') {
      if (active.a[qIdx] !== undefined) return;
      active.a[qIdx] = optIdx;
      saveMockState(active.entry.key, active);
      persistScoreSummary();
      populateQuestionCard(paperCard || $('singleQuestionCard'), qIdx, { isPaper: !!paperCard });
      updateHeaderAndBanner();
      updatePalette();
      updateFilterBarVisibility();
      return;
    }

    // Exam mode: allow changing anytime before submit
    active.a[qIdx] = optIdx;
    saveMockState(active.entry.key, active);
    updateHeaderAndBanner();
    updatePalette();

    if (paperCard) {
      populateQuestionCard(paperCard, qIdx, { isPaper: true });
    } else {
      populateQuestionCard($('singleQuestionCard'), qIdx, { isPaper: false });
      updateNavButtons();
      if (prefs.autoAdvance && resolveLayout() === 'focus') {
        const vis = getVisibleIndices();
        const pos = vis.indexOf(qIdx);
        if (pos >= 0 && pos < vis.length - 1) {
          setTimeout(() => {
            if (active && active.idx === qIdx && !active.locked && active.mode === 'exam') {
              goToQuestion(vis[pos + 1]);
            }
          }, 260);
        }
      }
    }
  }

  function clearAnswer(qIdx = active?.idx, paperCard = null) {
    if (!active || active.locked || active.retryMode || active.mode !== 'exam') return;
    if (active.a[qIdx] === undefined) return;
    delete active.a[qIdx];
    saveMockState(active.entry.key, active);
    populateQuestionCard(paperCard || $('singleQuestionCard'), qIdx, { isPaper: !!paperCard });
    updateHeaderAndBanner();
    updatePalette();
    if (!paperCard) updateNavButtons();
  }

  function toggleMark(qIdx = active?.idx, paperCard = null) {
    if (!active) return;
    if (active.marked.has(qIdx)) active.marked.delete(qIdx);
    else active.marked.add(qIdx);
    saveMockState(active.entry.key, active);
    populateQuestionCard(paperCard || $('singleQuestionCard'), qIdx, { isPaper: !!paperCard });
    updatePalette();
    updateFilterBarVisibility();
    if (!paperCard) updateNavButtons();
  }

  function onToggleBookmark(qIdx = active?.idx, paperCard = null) {
    if (!active) return;
    const added = toggleBookmark(active.entry, active.data.questions[qIdx], qIdx);
    populateQuestionCard(paperCard || $('singleQuestionCard'), qIdx, { isPaper: !!paperCard });
    updatePalette();
    updateFilterBarVisibility();
    toast(added ? 'Question bookmarked' : 'Bookmark removed');
  }

  function goToQuestion(idx, closeDrawer = true) {
    if (!active) return;
    const total = active.data.questions.length;
    idx = Math.min(Math.max(0, idx), total - 1);
    active.idx = idx;
    saveMockState(active.entry.key, active);

    if (resolveLayout() === 'paper') {
      const target = $(`paper-q-${idx}`);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      renderSingleQuestion(true);
      // Scroll top of stage gently on mobile
      if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    updatePalette();
    // Only auto-close when palette is acting as a mobile/overlay drawer; keep Desktop Split sidebar open!
    if (closeDrawer && isPaletteDrawerMode()) closePaletteDrawer();
  }

  function moveStep(delta) {
    if (!active) return;
    const vis = getVisibleIndices();
    if (!vis.length) return;
    const pos = vis.indexOf(active.idx);
    if (pos === -1) { goToQuestion(vis[0]); return; }
    const nextPos = pos + delta;
    if (nextPos >= 0 && nextPos < vis.length) {
      goToQuestion(vis[nextPos]);
    } else if (delta > 0 && !active.locked && !active.retryMode && pos === vis.length - 1) {
      openSubmitModal();
    }
  }

  function updateNavButtons() {
    if (!active) return;
    const vis = getVisibleIndices();
    const pos = vis.indexOf(active.idx);
    const isFirst = pos <= 0;
    const isLast = pos === vis.length - 1 || vis.length === 0;
    const canClear = !active.locked && !active.retryMode && active.mode === 'exam' && active.a[active.idx] !== undefined;
    const isMarked = active.marked.has(active.idx);
    const isSaved = isBookmarked(active.entry.key, active.idx);

    $('prevInlineBtn').disabled = isFirst;
    $('mPrevBtn').disabled = isFirst;

    const nextText = isLast && !active.locked && !active.retryMode ? 'Submit' : 'Next';
    $('nextInlineBtn').querySelector('span').textContent = nextText;
    $('nextInlineBtn').disabled = isLast && (active.locked || active.retryMode);
    $('mNextBtn').querySelector('span').textContent = nextText;
    $('mNextBtn').disabled = isLast && (active.locked || active.retryMode);

    $('clearInlineBtn').disabled = !canClear;
    $('mClearBtn').disabled = !canClear;

    $('markInlineBtn').querySelector('span').textContent = isMarked ? 'Marked' : 'Mark';
    $('markInlineBtn').querySelector('use')?.setAttribute('href', isMarked ? '#i-star-fill' : '#i-star');
    $('mMarkBtn').classList.toggle('active', isMarked);
    $('mMarkBtn').querySelector('use')?.setAttribute('href', isMarked ? '#i-star-fill' : '#i-star');

    $('bookmarkInlineBtn').querySelector('span').textContent = isSaved ? 'Saved' : 'Save';
    $('bookmarkInlineBtn').querySelector('use')?.setAttribute('href', isSaved ? '#i-bookmark-fill' : '#i-bookmark');

    $('mCounter').textContent = `${active.idx + 1} / ${active.data.questions.length}`;
  }

  // ---------- Question Palette ----------
  function buildPalette() {
    updatePalette();
  }

  function updatePalette() {
    if (!active) return;
    const Q = active.data.questions;
    const s = computeStats(active);
    const revealColors = active.locked || active.mode === 'practice';

    let answeredMarked = 0, onlyMarked = 0;
    Q.forEach((_, i) => {
      if (active.marked.has(i)) {
        if (active.a[i] !== undefined) answeredMarked++;
        else onlyMarked++;
      }
    });

    $('paletteSub').textContent = active.retryMode
      ? `${Object.keys(active.retryAns).length} of ${active.retryList.length} retried`
      : revealColors
        ? `${s.correct} correct · ${s.wrong} wrong · ${s.skipped} left`
        : `${s.attempted} of ${s.total} answered`;

    $('paletteLegend').innerHTML = revealColors
      ? `
        <div class="leg-item"><span class="leg-dot ok"></span>Correct (${s.correct})</div>
        <div class="leg-item"><span class="leg-dot bad"></span>Wrong (${s.wrong})</div>
        <div class="leg-item"><span class="leg-dot unans"></span>Skipped (${s.skipped})</div>
        <div class="leg-item"><span class="leg-dot mark"></span>Marked (${active.marked.size})</div>
      `
      : `
        <div class="leg-item"><span class="leg-dot ans"></span>Answered (${s.attempted - answeredMarked})</div>
        <div class="leg-item"><span class="leg-dot unans"></span>Unanswered (${s.skipped - onlyMarked})</div>
        <div class="leg-item"><span class="leg-dot mark"></span>Marked (${onlyMarked})</div>
        <div class="leg-item"><span class="leg-dot ans-mark"></span>Ans &amp; Marked (${answeredMarked})</div>
      `;

    const pf = active.palFilter;
    const list = active.retryMode ? active.retryList : Q.map((_, i) => i);
    const filtered = list.filter((i) => {
      const qq = Q[i];
      if (active.retryMode) return true;
      if (pf === 'unanswered') return active.a[i] === undefined;
      if (pf === 'marked') return active.marked.has(i);
      if (pf === 'bookmarked') return isBookmarked(active.entry.key, i);
      if (pf === 'wrong') return active.a[i] !== undefined && active.a[i] !== qq.correctIdx;
      return true;
    });

    const grid = $('paletteGrid');
    if (!filtered.length) {
      grid.innerHTML = `<div class="pal-empty">No questions in this filter.</div>`;
      return;
    }

    grid.innerHTML = filtered.map((i) => {
      const qq = Q[i];
      const chosen = active.retryMode ? active.retryAns[i] : active.a[i];
      const showColor = active.retryMode ? chosen !== undefined : revealColors;
      let cls = 'pal-btn';
      if (chosen !== undefined) {
        if (showColor) cls += chosen === qq.correctIdx ? ' pal-correct' : ' pal-wrong';
        else cls += ' pal-answered';
      }
      if (active.marked.has(i)) cls += ' pal-marked';
      if (isBookmarked(active.entry.key, i)) cls += ' pal-bookmarked';
      if (i === active.idx) cls += ' pal-current';
      return `<button type="button" class="${cls}" data-idx="${i}">${i + 1}</button>`;
    }).join('');

    grid.querySelectorAll('.pal-btn').forEach((b) => {
      b.onclick = () => goToQuestion(Number(b.dataset.idx), true);
    });
  }

  function isPaletteDrawerMode() {
    const lay = resolveLayout();
    return lay !== 'split' || window.innerWidth <= 760;
  }
  function openPaletteDrawer() {
    const view = $('examView');
    if (isPaletteDrawerMode()) {
      view.classList.add('palette-open');
      $('paletteBackdrop').hidden = false;
    } else {
      view.classList.toggle('palette-collapsed');
    }
  }
  function closePaletteDrawer() {
    const view = $('examView');
    if (isPaletteDrawerMode()) {
      view.classList.remove('palette-open');
      $('paletteBackdrop').hidden = true;
    } else {
      view.classList.add('palette-collapsed');
    }
  }

  // ---------- Submit & Results Analytics ----------
  function openSubmitModal() {
    if (!active) return;
    if (active.locked) {
      $('resultSummary').scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const s = computeStats(active);
    $('submitModalBody').innerHTML = `
      <div class="submit-stats">
        <div class="submit-stat"><span>Answered</span><strong style="color:var(--accent-text)">${s.attempted}</strong></div>
        <div class="submit-stat"><span>Unanswered</span><strong style="color:var(--amber-text)">${s.skipped}</strong></div>
        <div class="submit-stat"><span>Marked for Review</span><strong>${active.marked.size}</strong></div>
        <div class="submit-stat"><span>Time Left</span><strong>${fmtTime(active.remaining)}</strong></div>
      </div>
      <p class="modal-desc" style="margin-top:4px">
        Marking: <strong>+1</strong> correct / <strong>${active.neg ? '−0.25' : '0'}</strong> wrong / <strong>0</strong> skipped.
        Once submitted, answers lock and detailed solutions unlock for all questions.
      </p>
    `;
    openModal('submitModal');
  }

  function submitMock(auto = false) {
    if (!active || active.locked) return;
    closeModal('submitModal');
    active.locked = true;
    active.paused = false;
    active.submittedAt = Date.now();
    stopTimer();
    saveMockState(active.entry.key, active);
    persistScoreSummary();

    updateHeaderAndBanner();
    renderResultSummary();
    updateFilterBarVisibility();
    if (resolveLayout() === 'paper') renderPaperView();
    else renderSingleQuestion(false);
    updatePalette();

    $('resultSummary').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast(auto ? 'Time up! Mock auto-submitted.' : 'Mock submitted! Review unlocked.');
  }

  function renderResultSummary() {
    if (!active || !active.locked) {
      $('resultSummary').hidden = true;
      return;
    }
    const s = computeStats(active);
    const Q = active.data.questions;
    const pct = s.total ? Math.max(0, Math.round((Math.max(0, s.score) / s.total) * 100)) : 0;
    const circ = 2 * Math.PI * 50;
    const offset = circ - (pct / 100) * circ;
    const timeUsed = Math.max(0, active.entry.durationSeconds - active.remaining);

    // Difficulty breakdown
    const diffStat = { easy: { c: 0, t: 0 }, medium: { c: 0, t: 0 }, hard: { c: 0, t: 0 } };
    const topicMap = {};
    Q.forEach((qq, i) => {
      const d = qq.difficulty || 'easy';
      diffStat[d] = diffStat[d] || { c: 0, t: 0 };
      diffStat[d].t++;
      const tkey = qq.topicTag || qq.subject || 'General';
      if (!topicMap[tkey]) topicMap[tkey] = { subject: qq.subject || '', topic: tkey, c: 0, w: 0, t: 0 };
      topicMap[tkey].t++;
      if (active.a[i] === qq.correctIdx) { diffStat[d].c++; topicMap[tkey].c++; }
      else if (active.a[i] !== undefined) topicMap[tkey].w++;
    });

    const topicsSorted = Object.values(topicMap).sort((a, b) => {
      const aa = a.c / a.t, bb = b.c / b.t;
      return aa - bb || b.w - a.w;
    });

    const ringColor = pct >= 70 ? 'var(--green)' : pct >= 45 ? 'var(--amber)' : 'var(--red)';
    const box = $('resultSummary');
    box.hidden = false;
    box.innerHTML = `
      <div class="result-top">
        <div class="score-ring-wrap">
          <svg viewBox="0 0 118 118">
            <circle cx="59" cy="59" r="50" fill="none" stroke="var(--surface-3)" stroke-width="10"/>
            <circle cx="59" cy="59" r="50" fill="none" stroke="${ringColor}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"/>
          </svg>
          <div class="score-ring-center">
            <span class="score-ring-val">${fmtNum(s.score)}</span>
            <span class="score-ring-max">of ${s.total}</span>
          </div>
        </div>
        <div class="result-head-info">
          <h3>Result — ${esc(active.entry.shortTitle)}</h3>
          <p>Accuracy: <strong>${s.accuracy}%</strong> (${s.correct}/${s.attempted} attempted) · Time used: <strong>${fmtDurShort(timeUsed)}</strong><br>
          Marking: +1 correct / ${active.neg ? '−0.25 wrong' : '0 wrong'} / 0 skipped ${active.neg ? `(−${fmtNum(s.negDeduction)} deducted)` : '(negative marking OFF)'}</p>
        </div>
      </div>

      <div class="result-kpis">
        <div class="kpi-box kpi-ok"><span>Correct</span><strong>${s.correct}</strong></div>
        <div class="kpi-box kpi-bad"><span>Wrong</span><strong>${s.wrong}</strong></div>
        <div class="kpi-box kpi-skip"><span>Skipped</span><strong>${s.skipped}</strong></div>
        <div class="kpi-box"><span>Accuracy</span><strong>${s.accuracy}%</strong></div>
      </div>

      <div class="result-diff-grid">
        ${['easy', 'medium', 'hard'].map((d) => {
          const ds = diffStat[d];
          const dp = ds.t ? Math.round((ds.c / ds.t) * 100) : 0;
          const color = d === 'easy' ? 'var(--green)' : d === 'medium' ? 'var(--amber)' : 'var(--red)';
          return `<div class="diff-stat">
            <div class="diff-stat-row"><span>${d[0].toUpperCase() + d.slice(1)}</span><span>${ds.c}/${ds.t} (${dp}%)</span></div>
            <div class="diff-stat-bar"><span style="width:${dp}%;background:${color}"></span></div>
          </div>`;
        }).join('')}
      </div>

      ${topicsSorted.length > 1 ? `
        <div class="topic-table-wrap">
          <table class="topic-table">
            <thead><tr><th>Topic (tap to filter)</th><th>Correct / Total</th><th>Wrong</th><th>Marks</th></tr></thead>
            <tbody>
              ${topicsSorted.map((t) => {
                const mk = t.c - (active.neg ? Math.abs(active.entry.neg || -0.25) * t.w : 0);
                return `<tr class="clickable" data-topic="${esc(t.topic)}">
                  <td><strong>${esc(t.subject)}</strong> ${esc(t.topic)}</td>
                  <td class="tabular">${t.c} / ${t.t}</td>
                  <td class="tabular">${t.w}</td>
                  <td class="tabular"><strong>${fmtNum(mk)}</strong></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <div class="result-actions">
        ${s.wrong > 0 ? `<button class="btn btn-primary btn-sm" id="resFilterWrongBtn">Review Wrong (${s.wrong})</button>` : ''}
        ${(s.wrong + s.skipped) > 0 ? `<button class="btn btn-secondary btn-sm" id="resRetryWrongBtn">Retry Wrong &amp; Skipped (${s.wrong + s.skipped})</button>` : ''}
        <button class="btn btn-ghost btn-sm" id="resRetakeBtn"><svg class="ic-sm"><use href="#i-refresh"/></svg> Retake Mock</button>
      </div>
    `;

    box.querySelectorAll('tr.clickable').forEach((tr) => {
      tr.onclick = () => {
        active.topicFilter = tr.dataset.topic;
        active.stageFilter = 'all';
        const vis = getVisibleIndices();
        if (vis.length) active.idx = vis[0];
        updateFilterBarVisibility();
        if (resolveLayout() === 'paper') renderPaperView();
        else renderSingleQuestion(true);
        updatePalette();
        $('singleQuestionCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });

    if ($('resFilterWrongBtn')) {
      $('resFilterWrongBtn').onclick = () => {
        active.stageFilter = 'wrong';
        active.topicFilter = '';
        const vis = getVisibleIndices();
        if (vis.length) active.idx = vis[0];
        updateFilterBarVisibility();
        if (resolveLayout() === 'paper') renderPaperView();
        else renderSingleQuestion(true);
        updatePalette();
      };
    }
    if ($('resRetryWrongBtn')) {
      $('resRetryWrongBtn').onclick = enterRetryMode;
    }
    $('resRetakeBtn').onclick = () => confirmResetMock(active.entry.key);
  }

  function enterRetryMode() {
    if (!active) return;
    const list = [];
    active.data.questions.forEach((qq, i) => {
      if (active.a[i] !== qq.correctIdx) list.push(i);
    });
    if (!list.length) { toast('Nothing to retry — perfect score!'); return; }
    active.retryMode = true;
    active.retryList = list;
    active.retryAns = {};
    active.idx = list[0];
    $('resultSummary').hidden = true;
    updateHeaderAndBanner();
    updateFilterBarVisibility();
    if (resolveLayout() === 'paper') renderPaperView();
    else renderSingleQuestion(true);
    updatePalette();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function exitRetryMode() {
    if (!active) return;
    active.retryMode = false;
    active.retryList = null;
    active.retryAns = {};
    if (active.locked) renderResultSummary();
    updateHeaderAndBanner();
    updateFilterBarVisibility();
    if (resolveLayout() === 'paper') renderPaperView();
    else renderSingleQuestion(false);
    updatePalette();
  }

  function confirmResetMock(key) {
    const entry = CATALOG.find((c) => c.key === key);
    if (!entry) return;
    openConfirm(
      'Reset Mock Progress?',
      `This will clear all saved answers, marked flags, and timer for "${entry.shortTitle}". Bookmarks are kept.`,
      () => {
        removeKey(key);
        removeKey(`${key}__summary`);
        if (CLOUD) CLOUD.deleteAttempt(key);
        closeModal('settingsModal');
        closeModal('startModal');
        if (active && active.entry.key === key) {
          launchMock(key);
        } else {
          renderLibrary();
        }
        toast('Mock progress reset');
      }
    );
  }

  // ---------- Modals ----------
  let confirmCallback = null;
  function openModal(id) {
    $(id).hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeModal(id) {
    $(id).hidden = true;
    if (![...document.querySelectorAll('.modal-overlay')].some((m) => !m.hidden) && $('lightbox').hidden) {
      document.body.style.overflow = '';
    }
  }
  function openConfirm(title, msg, onOk) {
    $('confirmTitle').textContent = title;
    $('confirmMessage').textContent = msg;
    confirmCallback = onOk;
    openModal('confirmModal');
  }

  function openSettingsModal() {
    if (!active) return;
    applyThemeAndFont();
    const attempted = Object.keys(active.a).length;
    const lockMode = attempted > 0 || active.locked;
    syncSeg('setModeSeg', active.mode);
    $('setModeSeg').querySelectorAll('button').forEach((b) => { b.disabled = lockMode; });
    $('setModeLockHint').textContent = lockMode ? '(locked after first answer)' : '';
    $('setNegToggle').checked = active.neg;
    $('setNegToggle').disabled = active.locked;
    openModal('settingsModal');
  }

  function openBookmarksModal() {
    const list = $('bookmarksList');
    const rows = [];
    for (const entry of CATALOG) {
      const bm = getBookmarksForMock(entry.key);
      for (const [idxStr, info] of Object.entries(bm)) {
        rows.push({ entry, qIdx: Number(idxStr), info });
      }
    }
    if (!rows.length) {
      list.innerHTML = `<p class="modal-desc" style="text-align:center;padding:24px 0">No bookmarked questions yet. Tap <strong>Save</strong> (or press <kbd>B</kbd>) on any question during a mock to collect tricky ones here.</p>`;
    } else {
      list.innerHTML = rows.map(({ entry, qIdx, info }) => `
        <div class="bm-item">
          <div class="bm-head">
            <span><strong>${esc(entry.shortTitle)}</strong> · Q${qIdx + 1}</span>
            <span>${esc(info.subject || '')}${info.topicTag ? ` · ${esc(info.topicTag)}` : ''}</span>
          </div>
          <div class="bm-stem">${esc(info.stem || '')}</div>
          <div class="bm-foot">
            <button type="button" class="btn btn-danger-ghost btn-sm" data-bm-rm="${esc(entry.key)}|${qIdx}">Remove</button>
            <button type="button" class="btn btn-primary btn-sm" data-bm-go="${esc(entry.key)}|${qIdx}">Open Question →</button>
          </div>
        </div>
      `).join('');
      renderMath(list);
      list.querySelectorAll('[data-bm-rm]').forEach((b) => {
        b.onclick = () => {
          const [k, iStr] = b.dataset.bmRm.split('|');
          if (bookmarksMap[k]) {
            delete bookmarksMap[k][iStr];
            if (!Object.keys(bookmarksMap[k]).length) delete bookmarksMap[k];
            saveBookmarks();
            if (CLOUD) CLOUD.syncBookmark(k, Number(iStr), null);
          }
          renderLibrary();
          openBookmarksModal();
        };
      });
      list.querySelectorAll('[data-bm-go]').forEach((b) => {
        b.onclick = async () => {
          const [k, iStr] = b.dataset.bmGo.split('|');
          closeModal('bookmarksModal');
          await launchMock(k);
          goToQuestion(Number(iStr), false);
        };
      });
    }
    openModal('bookmarksModal');
  }

  // ---------- Lightbox ----------
  function openLightbox(src) {
    $('lbImg').src = src;
    $('lbScroll').classList.remove('zoomed');
    $('lightbox').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    $('lightbox').hidden = true;
    $('lbImg').src = '';
    if (![...document.querySelectorAll('.modal-overlay')].some((m) => !m.hidden)) {
      document.body.style.overflow = '';
    }
  }

  // ---------- Backup / Restore ----------
  function exportProgress() {
    const dump = {
      version: 1,
      exportedAt: new Date().toISOString(),
      prefs,
      bookmarks: bookmarksMap,
      recent: recentMeta,
      mocks: {},
    };
    for (const c of CATALOG) {
      const raw = readJSON(c.key, null);
      if (raw) dump.mocks[c.key] = raw;
      const sum = readJSON(`${c.key}__summary`, null);
      if (sum) dump.mocks[`${c.key}__summary`] = sum;
    }
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ae-civil-pyq-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('Backup JSON downloaded');
  }

  function importProgress(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const dump = JSON.parse(String(reader.result || '{}'));
        if (!dump || typeof dump.mocks !== 'object') throw new Error('Invalid backup');
        if (dump.prefs) { prefs = { ...defaultPrefs, ...dump.prefs }; savePrefs(); applyThemeAndFont(); }
        if (dump.bookmarks) { bookmarksMap = dump.bookmarks; saveBookmarks(); }
        if (dump.recent) { recentMeta = dump.recent; writeJSON(RECENT_KEY, recentMeta); }
        let count = 0;
        for (const [k, v] of Object.entries(dump.mocks)) {
          if (/^pyq-mock-/i.test(k)) { writeJSON(k, v); count++; }
        }
        closeModal('backupModal');
        renderLibrary();
        toast(`Imported progress (${count} records)`);
      } catch {
        toast('Invalid backup JSON file');
      }
    };
    reader.readAsText(file);
  }

  // ---------- Touch Swipe (Portrait Focus Navigation) ----------
  let touchStart = null;
  function attachSwipe() {
    const stage = $('examStage');
    stage.addEventListener('touchstart', (e) => {
      if (!active || resolveLayout() !== 'focus' || e.touches.length !== 1) return;
      // Ignore swipes starting inside scrollable math blocks or tables
      if (e.target.closest('.katex-display, .topic-table-wrap, .fig-wrap, .tabs-scroll, .filter-chips')) {
        touchStart = null;
        return;
      }
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY, time: Date.now() };
    }, { passive: true });

    stage.addEventListener('touchend', (e) => {
      if (!touchStart || !active || resolveLayout() !== 'focus') return;
      const t = e.changedTouches[0];
      const dx = t.clientX - touchStart.x;
      const dy = t.clientY - touchStart.y;
      const dt = Date.now() - touchStart.time;
      touchStart = null;
      if (dt < 450 && Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.8) {
        if (dx < 0) moveStep(1);
        else moveStep(-1);
      }
    }, { passive: true });
  }

  // ---------- Keyboard Shortcuts ----------
  function attachKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!$('lightbox').hidden) { closeLightbox(); return; }
        const openM = [...document.querySelectorAll('.modal-overlay')].find((m) => !m.hidden);
        if (openM) { closeModal(openM.id); return; }
        if ($('examView').classList.contains('palette-open')) { closePaletteDrawer(); return; }
        return;
      }
      if (!active || $('examView').hidden) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if ([...document.querySelectorAll('.modal-overlay')].some((m) => !m.hidden) || !$('lightbox').hidden) return;

      const k = e.key.toLowerCase();
      if (['1', '2', '3', '4'].includes(k)) {
        e.preventDefault();
        selectOption(active.idx, Number(k) - 1);
      } else if (k === 'b' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault(); onToggleBookmark(active.idx);
      } else if (k === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault(); clearAnswer(active.idx);
      } else if (e.key === 'ArrowRight' || k === 'j') {
        e.preventDefault(); moveStep(1);
      } else if (e.key === 'ArrowLeft' || k === 'k') {
        e.preventDefault(); moveStep(-1);
      } else if (k === 'm') {
        e.preventDefault(); toggleMark(active.idx);
      } else if (k === 'p') {
        e.preventDefault(); openPaletteDrawer();
      } else if (e.key === ' ') {
        e.preventDefault(); togglePause();
      }
    });
  }

  // ---------- Wire UI Events ----------
  function bindEvents() {
    // Library
    $('libThemeBtn').onclick = cycleTheme;
    $('libBackupBtn').onclick = () => openModal('backupModal');
    const bmCard = $('statBookmarked')?.closest('.stat-card');
    if (bmCard) {
      bmCard.style.cursor = 'pointer';
      bmCard.title = 'View all bookmarked questions';
      bmCard.onclick = openBookmarksModal;
    }
    $('libRandomBtn').onclick = () => {
      const unattempted = CATALOG.filter((c) => {
        const st = loadMockState(c);
        return !st.locked && Object.keys(st.a).length === 0;
      });
      const pool = unattempted.length ? unattempted : CATALOG;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) openStartModal(pick.key);
    };

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.onclick = () => {
        libTab = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', String(b === btn));
        });
        renderLibrary();
      };
    });
    $('libSearch').oninput = (e) => { libSearch = e.target.value; renderLibrary(); };
    $('libSubjectFilter').onchange = (e) => { libSubject = e.target.value; renderLibrary(); };
    $('libSort').onchange = (e) => { libSort = e.target.value; renderLibrary(); };
    $('clearFiltersBtn').onclick = () => {
      libTab = 'all'; libSearch = ''; libSubject = ''; libSort = 'num-asc';
      $('libSearch').value = ''; $('libSubjectFilter').value = ''; $('libSort').value = 'num-asc';
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'all'));
      renderLibrary();
    };

    // Start Modal
    $('startModeSeg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        if (b.disabled) return;
        pendingMode = b.dataset.val;
        syncSeg('startModeSeg', pendingMode);
        $('startModeHint').textContent = pendingMode === 'practice'
          ? 'Instant answer & detailed solution right after you tap an option.'
          : 'Answers stay hidden until you submit. Change or clear anytime.';
      };
    });
    $('startLayoutSeg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        prefs.layout = b.dataset.val;
        savePrefs();
        syncSeg('startLayoutSeg', prefs.layout);
        applyExamLayout();
      };
    });
    $('startConfirmBtn').onclick = () => {
      if (!pendingEntry) return;
      launchMock(pendingEntry.key, { mode: pendingMode, neg: $('startNegToggle').checked });
    };
    $('startResetBtn').onclick = () => {
      if (pendingEntry) confirmResetMock(pendingEntry.key);
    };

    // Exam Header
    $('backToLibBtn').onclick = returnToLibrary;
    $('timerPauseBtn').onclick = togglePause;
    $('submitExamBtn').onclick = openSubmitModal;
    $('paletteSubmitBtn').onclick = openSubmitModal;
    $('paletteResetBtn').onclick = () => active && confirmResetMock(active.entry.key);
    $('paletteToggleBtn').onclick = openPaletteDrawer;
    $('paletteCloseBtn').onclick = closePaletteDrawer;
    $('paletteBackdrop').onclick = closePaletteDrawer;
    $('paletteSwapBtn').onclick = () => {
      prefs.palSide = prefs.palSide === 'right' ? 'left' : 'right';
      savePrefs();
      applyExamLayout();
      toast(`Palette moved to ${prefs.palSide}`);
    };
    $('examSettingsBtn').onclick = openSettingsModal;
    $('quickLayoutBtn').onclick = () => {
      const order = ['auto', 'split', 'focus', 'paper'];
      prefs.layout = order[(order.indexOf(prefs.layout) + 1) % order.length];
      savePrefs();
      applyExamLayout();
      const names = { auto: 'Auto (Portrait / Landscape)', split: 'Landscape Split', focus: 'Portrait Focus', paper: 'Scroll Paper' };
      toast(`Layout: ${names[prefs.layout]}`);
    };

    // Inline Nav (Desktop Split) & Mobile Bottom Bar (Portrait Focus)
    $('prevInlineBtn').onclick = () => moveStep(-1);
    $('nextInlineBtn').onclick = () => moveStep(1);
    $('markInlineBtn').onclick = () => active && toggleMark(active.idx);
    $('clearInlineBtn').onclick = () => active && clearAnswer(active.idx);
    $('bookmarkInlineBtn').onclick = () => active && onToggleBookmark(active.idx);

    $('mPrevBtn').onclick = () => moveStep(-1);
    $('mNextBtn').onclick = () => moveStep(1);
    $('mMarkBtn').onclick = () => active && toggleMark(active.idx);
    $('mClearBtn').onclick = () => active && clearAnswer(active.idx);
    $('mPaletteBtn').onclick = openPaletteDrawer;

    // Palette Filter Chips
    $('paletteFilters').querySelectorAll('.chip').forEach((chip) => {
      chip.onclick = () => {
        if (!active) return;
        active.palFilter = chip.dataset.pf;
        $('paletteFilters').querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
        updatePalette();
      };
    });

    // Settings Modal
    $('setLayoutSeg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        prefs.layout = b.dataset.val;
        savePrefs();
        applyThemeAndFont();
      };
    });
    $('setThemeSeg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        prefs.theme = b.dataset.val;
        savePrefs();
        applyThemeAndFont();
      };
    });
    $('setPalSideSeg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        prefs.palSide = b.dataset.val;
        savePrefs();
        applyThemeAndFont();
      };
    });
    $('fontRange').oninput = (e) => {
      prefs.fontSize = Number(e.target.value);
      savePrefs();
      applyThemeAndFont();
    };
    $('fontDecBtn').onclick = () => {
      prefs.fontSize = Math.max(14, prefs.fontSize - 1);
      savePrefs();
      applyThemeAndFont();
    };
    $('fontIncBtn').onclick = () => {
      prefs.fontSize = Math.min(21, prefs.fontSize + 1);
      savePrefs();
      applyThemeAndFont();
    };
    $('setModeSeg').querySelectorAll('button').forEach((b) => {
      b.onclick = () => {
        if (!active || b.disabled) return;
        if (Object.keys(active.a).length > 0 || active.locked) return;
        active.mode = b.dataset.val;
        saveMockState(active.entry.key, active);
        syncSeg('setModeSeg', active.mode);
        updateHeaderAndBanner();
        updatePalette();
        if (resolveLayout() === 'paper') renderPaperView();
        else renderSingleQuestion(false);
        toast(`Switched to ${active.mode === 'practice' ? 'Practice' : 'Exam'} Mode`);
      };
    });
    $('setNegToggle').onchange = (e) => {
      if (!active || active.locked) return;
      active.neg = e.target.checked;
      saveMockState(active.entry.key, active);
      updateHeaderAndBanner();
    };
    $('setSourceToggle').onchange = (e) => {
      prefs.showSourceInExam = e.target.checked;
      savePrefs();
      if (active) {
        if (resolveLayout() === 'paper') renderPaperView();
        else renderSingleQuestion(false);
      }
    };
    $('setAutoAdvToggle').onchange = (e) => {
      prefs.autoAdvance = e.target.checked;
      savePrefs();
    };
    $('setResetMockBtn').onclick = () => active && confirmResetMock(active.entry.key);

    // Modals close buttons & backdrop click
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.onclick = () => closeModal(btn.dataset.close);
    });
    document.querySelectorAll('.modal-overlay').forEach((ov) => {
      ov.addEventListener('click', (e) => {
        if (e.target === ov) closeModal(ov.id);
      });
    });

    $('confirmSubmitBtn').onclick = () => submitMock(false);
    $('confirmOkBtn').onclick = () => {
      const fn = confirmCallback;
      confirmCallback = null;
      closeModal('confirmModal');
      if (fn) fn();
    };

    // Backup / Restore
    $('exportProgressBtn').onclick = exportProgress;
    $('importProgressInput').onchange = (e) => {
      if (e.target.files && e.target.files[0]) importProgress(e.target.files[0]);
      e.target.value = '';
    };
    $('clearAllProgressBtn').onclick = () => {
      openConfirm(
        'Clear ALL Saved Progress?',
        'This permanently removes saved attempts, scores, and bookmarks for all 39 mocks in this browser.',
        () => {
          for (const c of CATALOG) {
            removeKey(c.key);
            removeKey(`${c.key}__summary`);
          }
          bookmarksMap = {};
          recentMeta = {};
          saveBookmarks();
          writeJSON(RECENT_KEY, recentMeta);
          if (CLOUD) CLOUD.clearAllCloud();
          closeModal('backupModal');
          renderLibrary();
          toast('All progress cleared');
        }
      );
    };

    // Lightbox
    $('lbCloseBtn').onclick = closeLightbox;
    $('lbZoomBtn').onclick = () => $('lbScroll').classList.toggle('zoomed');
    $('lbImg').onclick = () => $('lbScroll').classList.toggle('zoomed');
    $('lightbox').onclick = (e) => {
      if (e.target === $('lightbox') || e.target === $('lbScroll')) closeLightbox();
    };

    // Live Portrait / Landscape resize & orientation response
    let resizeRaf = null;
    const onResize = () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (!active) return;
        if (prefs.layout === 'auto') applyExamLayout();
        if (!isPaletteDrawerMode()) {
          $('examView').classList.remove('palette-open');
          $('paletteBackdrop').hidden = true;
        }
        updateHeaderAndBanner();
      });
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    attachSwipe();
    attachKeyboard();
  }

  // ---------- Auth & Account UI Wiring ----------
  let authMode = 'signin'; // signin | signup
  function showAuthAlert(msg, isOk = false) {
    const el = $('authAlert');
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || '';
    el.classList.toggle('ok', isOk);
  }
  function updateSyncUI(status, note) {
    const dot = $('libSyncDot');
    if (dot) dot.className = `sync-dot ${status || ''}`;
    const badge = $('accSyncStatus');
    if (badge) {
      const label = note || (status === 'synced' ? 'Synced' : status === 'syncing' ? 'Syncing...' : status === 'offline' ? 'Offline' : status === 'error' ? 'Sync error' : 'Ready');
      badge.textContent = `● ${label}`;
      badge.className = `sync-badge ${status || ''}`;
    }
  }
  function updateAccountHeader() {
    if (!CLOUD) return;
    const d = CLOUD.getUserDisplay();
    if (!d) return;
    $('libAccountAvatar').textContent = d.initial;
    $('accAvatarLg').textContent = d.initial;
    $('accName').textContent = d.name;
    $('accEmail').textContent = d.email;
    $('accCloudActions').hidden = d.offline;
    $('accSignOutBtn').textContent = d.offline ? 'Sign In / Create Account' : 'Sign Out';
  }
  function bindAuthEvents() {
    if (!CLOUD) return;
    $('authModeSeg').querySelectorAll('button').forEach((btn) => {
      btn.onclick = () => {
        authMode = btn.dataset.authMode;
        $('authModeSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b === btn));
        $('authNameField').hidden = authMode !== 'signup';
        $('authSubmitBtn').textContent = authMode === 'signup' ? 'Create Account' : 'Sign In';
        $('authPass').autocomplete = authMode === 'signup' ? 'new-password' : 'current-password';
        showAuthAlert('');
      };
    });

    $('authForm').onsubmit = async (e) => {
      e.preventDefault();
      const email = $('authEmail').value.trim();
      const pass = $('authPass').value;
      const name = $('authName').value.trim();
      const btn = $('authSubmitBtn');
      btn.disabled = true;
      showAuthAlert('');
      try {
        if (authMode === 'signup') {
          const data = await CLOUD.signUp(email, pass, name);
          if (data?.session) {
            toast('Account created! Welcome.');
          } else {
            showAuthAlert('Account created! Check your email to confirm, then sign in.', true);
          }
        } else {
          await CLOUD.signIn(email, pass);
          toast('Signed in!');
        }
      } catch (err) {
        showAuthAlert(err?.message || 'Authentication failed. Check your email and password.');
      } finally {
        btn.disabled = false;
      }
    };

    $('authForgotBtn').onclick = async () => {
      const email = $('authEmail').value.trim();
      if (!email) {
        showAuthAlert('Enter your email above first, then click Forgot password.');
        $('authEmail').focus();
        return;
      }
      try {
        await CLOUD.sendPasswordReset(email);
        showAuthAlert('Password reset link sent! Check your email inbox.', true);
      } catch (err) {
        showAuthAlert(err?.message || 'Could not send reset email.');
      }
    };

    $('authOfflineBtn').onclick = () => CLOUD.enterOfflineMode();

    $('libAccountBtn').onclick = () => {
      updateAccountHeader();
      updateSyncUI(CLOUD.getSyncState());
      openModal('accountModal');
    };
    $('accSyncNowBtn').onclick = async () => {
      toast('Syncing with cloud...');
      const ok = await CLOUD.pullAllForUser();
      toast(ok ? 'Cloud sync complete!' : 'Offline or sync unavailable');
    };
    $('accChangePassBtn').onclick = () => {
      closeModal('accountModal');
      $('passAlert').hidden = true;
      $('newPassInput').value = '';
      openModal('passwordModal');
    };
    $('accSignOutBtn').onclick = async () => {
      closeModal('accountModal');
      if (active) {
        saveMockState(active.entry.key, active, true);
        stopTimer();
        active = null;
      }
      await CLOUD.signOut();
      toast('Signed out');
    };

    $('passForm').onsubmit = async (e) => {
      e.preventDefault();
      const np = $('newPassInput').value;
      const alertEl = $('passAlert');
      $('savePassBtn').disabled = true;
      alertEl.hidden = true;
      try {
        await CLOUD.updatePassword(np);
        closeModal('passwordModal');
        toast('Password updated successfully!');
      } catch (err) {
        alertEl.textContent = err?.message || 'Could not update password.';
        alertEl.classList.remove('ok');
        alertEl.hidden = false;
      } finally {
        $('savePassBtn').disabled = false;
      }
    };
  }

  function showAppAfterAuth() {
    reloadScopedCaches();
    applyThemeAndFont();
    updateAccountHeader();
    $('authView').hidden = true;
    $('examView').hidden = true;
    $('libraryView').hidden = false;
    renderLibrary();

    // Restore mock if URL has #mock=<key>
    const m = location.hash.match(/^#mock=([^&]+)/);
    if (m) {
      const key = decodeURIComponent(m[1]);
      if (CATALOG.some((c) => c.key === key)) {
        launchMock(key);
      }
    }
  }

  // ---------- Boot ----------
  function init() {
    applyThemeAndFont();
    bindEvents();
    bindAuthEvents();

    // Register Service Worker on http/https for Android PWA offline install
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Update keyboard legend in settings to match exact bindings
    const sg = document.querySelector('.shortcut-grid');
    if (sg) {
      sg.innerHTML = `
        <span><kbd>1</kbd>–<kbd>4</kbd></span><span>Select option A–D</span>
        <span><kbd>&larr;</kbd> <kbd>&rarr;</kbd> / <kbd>J</kbd> <kbd>K</kbd></span><span>Prev / Next</span>
        <span><kbd>M</kbd></span><span>Mark for review</span>
        <span><kbd>B</kbd></span><span>Bookmark question</span>
        <span><kbd>C</kbd></span><span>Clear answer</span>
        <span><kbd>P</kbd></span><span>Toggle palette</span>
        <span><kbd>Space</kbd></span><span>Pause / Resume timer</span>
        <span><kbd>Esc</kbd></span><span>Close overlay</span>
      `;
    }

    if (CLOUD && CLOUD.isConfigured()) {
      CLOUD.boot({
        onReady: ({ user, offline }) => {
          if (user || offline) {
            showAppAfterAuth();
          } else {
            if (active) { stopTimer(); active = null; }
            $('libraryView').hidden = true;
            $('examView').hidden = true;
            $('authView').hidden = false;
          }
        },
        onSyncStatus: (status, note) => updateSyncUI(status, note),
        onDataChanged: () => {
          reloadScopedCaches();
          applyThemeAndFont();
          if (!active) renderLibrary();
        },
        onRecovery: () => {
          $('authView').hidden = true;
          $('libraryView').hidden = false;
          $('passAlert').hidden = true;
          $('newPassInput').value = '';
          openModal('passwordModal');
        },
        toast,
      });
    } else {
      // Unconfigured / pure offline fallback
      showAppAfterAuth();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
