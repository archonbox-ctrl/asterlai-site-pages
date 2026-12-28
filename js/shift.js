(function () {
  'use strict';

  const STORAGE_KEY = 'asterlai_shift_v1';
  const DISTRICTS = {
    formats: 'Бульвар форматов',
    warmup: 'Радиовышка',
    posting: 'Порт',
    how: 'Гараж Рокко',
    demo: 'Аллея клипов',
    community: 'Клуб',
    traffic: 'Берег',
  };

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // i18n-строки лежат в config-скрипте, если он есть (base.html вставляет).
  function cfg() {
    const node = document.getElementById('shift-config');
    if (node) { try { return JSON.parse(node.textContent || '{}'); } catch (e) { return {}; } }
    return {};
  }

  function t(key, vars) {
    const c = cfg();
    const s = (c.shift && c.shift[key]) || key;
    if (!vars) return s;
    return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? vars[k] : ''));
  }

  function districtNames() {
    const c = cfg();
    const out = {};
    if (Array.isArray(c.shift_districts)) {
      c.shift_districts.forEach((d) => { out[d.key] = d.name; });
    }
    return out;
  }

  function reachGoal(name, params) {
    try {
      if (typeof window.reachGoal === 'function') window.reachGoal(name, params);
    } catch (e) { /* ignore */ }
    try { document.dispatchEvent(new CustomEvent('shift:goal', { detail: { name, params } })); } catch (e) { /* ignore */ }
  }

  // --- состояние ---
  let state = { v: 1, started: false, visited: {}, cassettes: [], completed: false };
  let memoryOnly = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1) {
          state = {
            v: 1, started: !!parsed.started,
            visited: parsed.visited || {},
            cassettes: Array.isArray(parsed.cassettes) ? parsed.cassettes : [],
            completed: !!parsed.completed,
          };
        }
      }
    } catch (e) { memoryOnly = true; }
  }

  function saveState() {
    if (memoryOnly) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { memoryOnly = true; }
  }

  const names = (function () {
    const d = districtNames();
    return Object.assign({}, DISTRICTS, d);
  })();

  const hud = document.querySelector('[data-shift-hud]');
  const progressEl = document.querySelector('[data-shift-progress]');
  const barEl = document.querySelector('[data-shift-bar]');
  const closeBtn = document.querySelector('[data-shift-close]');
  const resetBtn = document.querySelector('[data-shift-reset]');
  const toasts = document.querySelector('[data-shift-toasts]');
  const modal = document.querySelector('[data-shift-modal]');
  const trophies = document.querySelector('[data-shift-trophies]');
  const modalClose = document.querySelector('[data-shift-modal-close]');

  function toast(text) {
    if (!toasts) return;
    const el = document.createElement('div');
    el.className = 'shift-toast';
    el.textContent = text;
    toasts.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 400);
    }, 3200);
  }

  function visitedCount() { return Object.keys(state.visited).length; }

  function renderHud() {
    if (!hud) return;
    const v = visitedCount();
    const c = state.cassettes.length;
    if (progressEl) progressEl.textContent = t('progress', { visited: v, cassette: c });
    if (barEl) barEl.style.width = (v / 7 * 100).toFixed(0) + '%';
    if (closeBtn) closeBtn.hidden = !(v >= 7);
    if (resetBtn) resetBtn.hidden = !(v > 0 || c > 0);
    // отметка посещённых районов на карте
    document.querySelectorAll('[data-district]').forEach((el) => {
      const key = el.getAttribute('data-district');
      if (!key || key === 'visited') return;
      if (state.visited[key]) {
        el.classList.add('visited');
        el.setAttribute('data-district', 'visited');
      }
    });
    // кассеты, уже найденные
    document.querySelectorAll('button[data-cassette]').forEach((btn) => {
      const id = btn.getAttribute('data-cassette');
      if (state.cassettes.indexOf(id) >= 0) btn.classList.add('found');
    });
    // реплики Рокко по прогрессу
    let lineIdx = 0;
    if (v >= 7) lineIdx = 2;
    else if (v >= 3) lineIdx = 1;
    const lines = cfg().rocco_lines || [];
    document.querySelectorAll('[data-type][data-rocco]').forEach((el) => {
      if (el.dataset.roccoRendered) return;
      const text = lines[lineIdx] || el.textContent.trim();
      el.textContent = text;
      el.dataset.roccoRendered = '1';
    });
  }

  function openModal() {
    if (!modal) return;
    if (trophies) {
      trophies.innerHTML = '';
      const items = [];
      Object.keys(state.visited).forEach((k) => items.push(names[k] || k));
      state.cassettes.forEach((c) => items.push(t('cassette_label', { cassette: state.cassettes.indexOf(c) + 1 })));
      if (visitedCount() >= 7) items.push(t('badge_close'));
      items.push(t('badge_first'));
      items.forEach((it) => {
        const li = document.createElement('li');
        li.textContent = it;
        trophies.appendChild(li);
      });
    }
    modal.classList.add('is-open');
    modal.hidden = false;
    const first = modal.querySelector('button, a');
    if (first) first.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.hidden = true;
  }

  function markVisited(key) {
    if (state.visited[key]) return;
    const badge = t('badge_first');
    state.visited[key] = true;
    // первый бейдж за район = название района
    const districtBadge = names[key] || key;
    const isFirst = Object.keys(state.visited).length === 1;
    if (isFirst) {
      toast(t('toast_visit', { name: districtBadge, badge: t('badge_first') }));
      reachGoal('badge_unlock', { badge: t('badge_first') });
    } else {
      toast(t('toast_visit', { name: districtBadge, badge: districtBadge }));
      reachGoal('badge_unlock', { badge: districtBadge });
    }
    reachGoal('district_visit', { district: key });
    saveState();
    renderHud();

    const v = visitedCount();
    if (v === 1) {
      reachGoal('shift_start', {});
    }
    if (v >= 7 && !state.completed) {
      state.completed = true;
      saveState();
      toast(t('toast_complete'));
      reachGoal('shift_complete', {});
      if (closeBtn) closeBtn.hidden = false;
    }
  }

  function findCassette(id) {
    if (state.cassettes.indexOf(id) >= 0) return;
    state.cassettes.push(id);
    saveState();
    toast(t('toast_cassette', { cassette: state.cassettes.length }));
    reachGoal('cassette_found', { id: id, total: state.cassettes.length });
    renderHud();
  }

  function resetShift() {
    state = { v: 1, started: false, visited: {}, cassettes: [], completed: false };
    saveState();
    toast(t('toast_reset'));
    renderHud();
    // перезагрузка страницы не нужна; просто снимаем метки
    document.querySelectorAll('.visited').forEach((el) => {
      el.classList.remove('visited');
      const k = el.getAttribute('data-district');
      // восстановить ключ района невозможно — не трогаем, пусть при следующей загрузке отработает
    });
    closeModal();
  }

  // --- инициализация ---
  loadState();

  // старт смены при первом заходе
  if (!state.started) {
    state.started = true;
    saveState();
    // не шумим тостом на каждом новом разделе — только первый раз
    if (visitedCount() === 0 && state.cassettes.length === 0) {
      // отложенный тост, чтобы не мешать первому рендеру
      setTimeout(() => toast(t('toast_start')), 1200);
    }
  }

  // посещение района текущей страницы
  const districtKey = (document.body.getAttribute('data-district') || '').trim();
  if (districtKey && districtKey !== 'visited' && !state.visited[districtKey]) {
    // отложенное, чтобы тост не перекрывал стартовый
    setTimeout(() => markVisited(districtKey), 400);
  }

  renderHud();

  // обработчики
  if (closeBtn) closeBtn.addEventListener('click', openModal);
  if (resetBtn) resetBtn.addEventListener('click', () => {
    if (window.confirm && !window.confirm(t('toast_reset') + '?')) return;
    resetShift();
  });
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) closeModal();
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cassette]');
    if (!btn) return;
    const id = btn.getAttribute('data-cassette');
    if (btn.classList.contains('found')) return;
    findCassette(id);
  });

  // обновить реплику Рокко при смене прогресса (на страницах с data-rocco)
  // уже сделано в renderHud при первом проходе; повторно не нужно.
})();
