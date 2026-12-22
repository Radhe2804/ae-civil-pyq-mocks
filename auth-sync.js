/* ============================================================================
   AE Civil PYQ Mock Suite — Supabase Auth & Cloud Sync Engine
   - Email + Password Sign In, Sign Up, Forgot Password & Password Recovery
   - Per-user isolated local cache (different users on same device stay separate)
   - Instant local writes + debounced/immediate cloud sync to Postgres (RLS)
   - Graceful offline / file:// fallback ("Continue Offline")
   ============================================================================ */
(function () {
  'use strict';

  const cfg = window.__SUPABASE_CONFIG || {};
  const hasLib = typeof window.supabase !== 'undefined' && typeof window.supabase.createClient === 'function';
  const configured = hasLib && /^https?:\/\//.test(cfg.url || '') && (cfg.publishableKey || '').length > 10;

  const client = configured
    ? window.supabase.createClient(cfg.url, cfg.publishableKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;

  let currentUser = null;
  let offlineGuest = false;
  let syncState = 'idle'; // idle | syncing | synced | offline | error
  const attemptTimers = new Map();
  let prefsTimer = null;
  let callbacks = {
    onReady: () => {},
    onSyncStatus: () => {},
    onDataChanged: () => {},
    toast: () => {},
  };

  function setSync(status, note = '') {
    syncState = status;
    callbacks.onSyncStatus(status, note);
  }

  function scopePrefix() {
    if (currentUser && currentUser.id) return `u:${currentUser.id}:`;
    return 'local:';
  }

  function scopedKey(baseKey) {
    return `${scopePrefix()}${baseKey}`;
  }

  // ---------- Cloud Sync Pull ----------
  async function pullAllForUser() {
    if (!client || !currentUser) return false;
    if (!navigator.onLine) {
      setSync('offline', 'Offline — using saved data');
      return false;
    }
    setSync('syncing', 'Syncing...');
    try {
      const [attRes, bmRes, prefRes] = await Promise.all([
        client.from('mock_attempts').select('*').eq('user_id', currentUser.id),
        client.from('mock_bookmarks').select('*').eq('user_id', currentUser.id),
        client.from('mock_user_prefs').select('*').eq('user_id', currentUser.id).maybeSingle(),
      ]);

      if (attRes.error) throw attRes.error;
      if (bmRes.error) throw bmRes.error;
      if (prefRes.error) throw prefRes.error;

      // Merge attempts (cloud wins if newer than local timestamp)
      const prefix = scopePrefix();
      const recentKey = `${prefix}pyq-suite-recent-v1`;
      let recent = {};
      try { recent = JSON.parse(localStorage.getItem(recentKey) || '{}'); } catch {}
      recent.opened = recent.opened || {};

      for (const row of attRes.data || []) {
        const localRawKey = `${prefix}${row.mock_key}`;
        let local = null;
        try { local = JSON.parse(localStorage.getItem(localRawKey) || 'null'); } catch {}
        const cloudTs = row.updated_at ? Date.parse(row.updated_at) : 0;
        const localTs = local && local.updatedAt ? Number(local.updatedAt) : 0;

        if (!local || cloudTs >= localTs) {
          const merged = {
            a: row.answers || {},
            m: Array.isArray(row.marked) ? row.marked : [],
            remaining: typeof row.remaining === 'number' ? row.remaining : 0,
            mode: row.mode === 'practice' ? 'practice' : 'exam',
            neg: !!row.neg,
            locked: !!row.locked,
            paused: !!row.paused,
            idx: typeof row.current_idx === 'number' ? row.current_idx : 0,
            submittedAt: row.submitted_at ? Date.parse(row.submitted_at) : null,
            updatedAt: cloudTs || Date.now(),
          };
          try { localStorage.setItem(localRawKey, JSON.stringify(merged)); } catch {}
          if (row.locked || row.mode === 'practice') {
            try {
              localStorage.setItem(
                `${prefix}${row.mock_key}__summary`,
                JSON.stringify({
                  correct: row.correct || 0,
                  wrong: row.wrong || 0,
                  attempted: row.attempted || 0,
                  score: Number(row.score || 0),
                  total: row.total_questions || 0,
                  neg: !!row.neg,
                })
              );
            } catch {}
          }
          const openedTs = row.opened_at ? Date.parse(row.opened_at) : cloudTs;
          if (openedTs && (!recent.opened[row.mock_key] || openedTs > recent.opened[row.mock_key])) {
            recent.opened[row.mock_key] = openedTs;
          }
        }
      }
      try { localStorage.setItem(recentKey, JSON.stringify(recent)); } catch {}

      // Replace local bookmarks mirror for this user with authoritative cloud set
      const bmMap = {};
      for (const b of bmRes.data || []) {
        if (!bmMap[b.mock_key]) bmMap[b.mock_key] = {};
        bmMap[b.mock_key][b.q_idx] = {
          qNumber: b.q_number,
          stem: b.stem || '',
          subject: b.subject || '',
          topicTag: b.topic_tag || '',
        };
      }
      try { localStorage.setItem(`${prefix}pyq-suite-bookmarks-v1`, JSON.stringify(bmMap)); } catch {}

      // Apply cloud preferences if present
      if (prefRes.data) {
        const p = prefRes.data;
        const prefsObj = {
          theme: p.theme || 'dark',
          layout: p.layout || 'auto',
          fontSize: typeof p.font_size === 'number' ? p.font_size : 16,
          palSide: p.pal_side === 'left' ? 'left' : 'right',
          showSourceInExam: p.show_source_in_exam !== false,
          autoAdvance: !!p.auto_advance,
        };
        try { localStorage.setItem(`${prefix}pyq-suite-prefs-v1`, JSON.stringify(prefsObj)); } catch {}
      }

      setSync('synced', 'Synced');
      callbacks.onDataChanged();
      return true;
    } catch (err) {
      setSync('error', err?.message || 'Sync error');
      return false;
    }
  }

  // ---------- Cloud Sync Push ----------
  async function pushAttemptNow(mockKey, stateObj, summaryObj, totalQuestions) {
    if (!client || !currentUser || !navigator.onLine) {
      if (currentUser && !navigator.onLine) setSync('offline', 'Offline — saved locally');
      return;
    }
    setSync('syncing', 'Saving...');
    try {
      const payload = {
        user_id: currentUser.id,
        mock_key: mockKey,
        answers: stateObj.a || {},
        marked: Array.isArray(stateObj.m) ? stateObj.m : [],
        remaining: Math.max(0, Math.floor(Number(stateObj.remaining) || 0)),
        mode: stateObj.mode === 'practice' ? 'practice' : 'exam',
        neg: !!stateObj.neg,
        locked: !!stateObj.locked,
        paused: !!stateObj.paused,
        current_idx: Math.max(0, Math.floor(Number(stateObj.idx) || 0)),
        correct: summaryObj ? summaryObj.correct || 0 : 0,
        wrong: summaryObj ? summaryObj.wrong || 0 : 0,
        attempted: summaryObj ? summaryObj.attempted || 0 : Object.keys(stateObj.a || {}).length,
        score: summaryObj ? Number(summaryObj.score || 0) : 0,
        total_questions: totalQuestions || (summaryObj ? summaryObj.total || 0 : 0),
        submitted_at: stateObj.submittedAt ? new Date(stateObj.submittedAt).toISOString() : null,
        opened_at: new Date().toISOString(),
      };
      const { error } = await client
        .from('mock_attempts')
        .upsert(payload, { onConflict: 'user_id,mock_key' });
      if (error) throw error;
      setSync('synced', 'Synced');
    } catch (err) {
      setSync('error', err?.message || 'Sync failed');
    }
  }

  function scheduleAttemptPush(mockKey, stateObj, summaryObj, totalQuestions, immediate = false) {
    if (!client || !currentUser) return;
    if (attemptTimers.has(mockKey)) {
      clearTimeout(attemptTimers.get(mockKey));
      attemptTimers.delete(mockKey);
    }
    if (immediate) {
      pushAttemptNow(mockKey, stateObj, summaryObj, totalQuestions);
      return;
    }
    const tid = setTimeout(() => {
      attemptTimers.delete(mockKey);
      pushAttemptNow(mockKey, stateObj, summaryObj, totalQuestions);
    }, 1200);
    attemptTimers.set(mockKey, tid);
  }

  async function deleteAttempt(mockKey) {
    if (!client || !currentUser || !navigator.onLine) return;
    if (attemptTimers.has(mockKey)) {
      clearTimeout(attemptTimers.get(mockKey));
      attemptTimers.delete(mockKey);
    }
    try {
      setSync('syncing', 'Updating...');
      const { error } = await client
        .from('mock_attempts')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('mock_key', mockKey);
      if (error) throw error;
      setSync('synced', 'Synced');
    } catch (err) {
      setSync('error', err?.message || 'Sync failed');
    }
  }

  async function syncBookmark(mockKey, qIdx, infoOrNull) {
    if (!client || !currentUser || !navigator.onLine) return;
    try {
      setSync('syncing', 'Saving...');
      if (!infoOrNull) {
        const { error } = await client
          .from('mock_bookmarks')
          .delete()
          .eq('user_id', currentUser.id)
          .eq('mock_key', mockKey)
          .eq('q_idx', qIdx);
        if (error) throw error;
      } else {
        const { error } = await client.from('mock_bookmarks').upsert(
          {
            user_id: currentUser.id,
            mock_key: mockKey,
            q_idx: qIdx,
            q_number: infoOrNull.qNumber || null,
            stem: String(infoOrNull.stem || '').slice(0, 180),
            subject: String(infoOrNull.subject || ''),
            topic_tag: String(infoOrNull.topicTag || ''),
          },
          { onConflict: 'user_id,mock_key,q_idx' }
        );
        if (error) throw error;
      }
      setSync('synced', 'Synced');
    } catch (err) {
      setSync('error', err?.message || 'Sync failed');
    }
  }

  function schedulePrefsPush(prefs) {
    if (!client || !currentUser || !navigator.onLine) return;
    clearTimeout(prefsTimer);
    prefsTimer = setTimeout(async () => {
      try {
        const { error } = await client.from('mock_user_prefs').upsert(
          {
            user_id: currentUser.id,
            theme: prefs.theme || 'dark',
            layout: prefs.layout || 'auto',
            font_size: Number(prefs.fontSize) || 16,
            pal_side: prefs.palSide === 'left' ? 'left' : 'right',
            show_source_in_exam: prefs.showSourceInExam !== false,
            auto_advance: !!prefs.autoAdvance,
          },
          { onConflict: 'user_id' }
        );
        if (error) throw error;
        setSync('synced', 'Synced');
      } catch (err) {
        setSync('error', err?.message || 'Sync failed');
      }
    }, 600);
  }

  async function clearAllCloud() {
    if (!client || !currentUser) return;
    try {
      setSync('syncing', 'Clearing...');
      await Promise.all([
        client.from('mock_attempts').delete().eq('user_id', currentUser.id),
        client.from('mock_bookmarks').delete().eq('user_id', currentUser.id),
      ]);
      setSync('synced', 'Synced');
    } catch (err) {
      setSync('error', err?.message || 'Sync failed');
    }
  }

  // ---------- Auth Actions ----------
  function redirectUrl() {
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      return `${location.origin}${location.pathname}`;
    }
    return undefined;
  }

  async function signIn(email, password) {
    if (!client) throw new Error('Supabase client not available.');
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signUp(email, password, fullName) {
    if (!client) throw new Error('Supabase client not available.');
    const opts = {
      data: { full_name: String(fullName || '').trim() },
    };
    const rUrl = redirectUrl();
    if (rUrl) opts.emailRedirectTo = rUrl;
    const { data, error } = await client.auth.signUp({ email, password, options: opts });
    if (error) throw error;
    return data;
  }

  async function sendPasswordReset(email) {
    if (!client) throw new Error('Supabase client not available.');
    const rUrl = redirectUrl();
    const { error } = await client.auth.resetPasswordForEmail(email, rUrl ? { redirectTo: rUrl } : undefined);
    if (error) throw error;
  }

  async function updatePassword(newPassword) {
    if (!client) throw new Error('Supabase client not available.');
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }

  async function signOut() {
    attemptTimers.forEach((t) => clearTimeout(t));
    attemptTimers.clear();
    clearTimeout(prefsTimer);
    offlineGuest = false;
    if (client && currentUser) {
      try { await client.auth.signOut(); } catch {}
    }
    currentUser = null;
    setSync('idle', '');
    callbacks.onReady({ user: null, offline: false });
  }

  function enterOfflineMode() {
    offlineGuest = true;
    currentUser = null;
    setSync('offline', 'Offline Local Mode');
    callbacks.onReady({ user: null, offline: true });
  }

  function getUserDisplay() {
    if (offlineGuest) return { name: 'Offline Mode', email: 'Stored on this device only', initial: 'L', offline: true };
    if (!currentUser) return null;
    const meta = currentUser.user_metadata || {};
    const name = meta.full_name || (currentUser.email || '').split('@')[0] || 'Student';
    const initial = name.trim().charAt(0).toUpperCase() || 'U';
    return { name, email: currentUser.email || '', initial, offline: false };
  }

  async function boot(cbs) {
    callbacks = { ...callbacks, ...(cbs || {}) };

    window.addEventListener('online', () => {
      if (currentUser) pullAllForUser();
    });
    window.addEventListener('offline', () => {
      if (currentUser) setSync('offline', 'Offline — saved locally');
    });

    if (!client) {
      callbacks.onReady({ user: null, offline: false, unconfigured: true });
      return;
    }

    client.auth.onAuthStateChange(async (event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        callbacks.onRecovery && callbacks.onRecovery();
        return;
      }
      if (event === 'SIGNED_IN' && session?.user) {
        const changed = !currentUser || currentUser.id !== session.user.id;
        currentUser = session.user;
        offlineGuest = false;
        if (changed) {
          callbacks.onReady({ user: currentUser, offline: false });
          await pullAllForUser();
        }
      } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        if (!offlineGuest) {
          callbacks.onReady({ user: null, offline: false });
        }
      }
    });

    try {
      const { data } = await client.auth.getSession();
      if (data?.session?.user) {
        currentUser = data.session.user;
        offlineGuest = false;
        callbacks.onReady({ user: currentUser, offline: false });
        await pullAllForUser();
      } else {
        callbacks.onReady({ user: null, offline: false });
      }
    } catch {
      callbacks.onReady({ user: null, offline: false });
    }
  }

  window.__CLOUD = {
    isConfigured: () => !!client,
    getUser: () => currentUser,
    isOfflineGuest: () => offlineGuest,
    getUserDisplay,
    getSyncState: () => syncState,
    scopePrefix,
    scopedKey,
    boot,
    pullAllForUser,
    scheduleAttemptPush,
    deleteAttempt,
    syncBookmark,
    schedulePrefsPush,
    clearAllCloud,
    signIn,
    signUp,
    sendPasswordReset,
    updatePassword,
    signOut,
    enterOfflineMode,
  };
})();
