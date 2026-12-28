(function () {
  'use strict';

  const STORAGE_KEY = 'asterlai_shift_v1';

  // i18n-строки передаются из base.html в <script id="shift-config">,
  // чтобы RU и EN страницы не тянули русские подписи.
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
    } catch (e) { /* аналитика не должна ломать интерфейс */ }
    try { document.dispatchEvent(new CustomEvent('shift:goal', { detail: { name: name, params: params } })); } catch (e) { /* ignore */ }
  }

  // --- состояние ---
  // localStorage может быть недоступен (приватный режим, блокировка cookie) —
  // тогда прогресс живёт только в памяти вкладки.
  let state = { v: 1, started: false, visited: {}, cassettes: [], completed: false };
  let memoryOnly = false;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1) {
          state = {
            v: 1,
            started: !!parsed.started,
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

  const names = districtNames();
  const TOTAL = 7;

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
    if (barEl) barEl.style.width = ((v / TOTAL) * 100).toFixed(1) + '%';
    if (closeBtn) closeBtn.hidden = v < TOTAL;
    if (resetBtn) resetBtn.hidden = !(v > 0 || c > 0);

    // отметка посещённых районов на карте: ключ data-district не меняем,
    // только класс visited, иначе ссылка потеряет свой район.
    document.querySelectorAll('[data-district]').forEach((el) => {
      const key = el.getAttribute('data-district');
      el.classList.toggle('visited', !!state.visited[key]);
    });

    // уже найденные кассеты
    document.querySelectorAll('button[data-cassette]').forEach((btn) => {
      const id = btn.getAttribute('data-cassette');
      btn.classList.toggle('found', state.cassettes.indexOf(id) >= 0);
    });

    // реплики Рокко по прогрессу: 0–2, 3–6, 7
    let lineIdx = 0;
    if (v >= TOTAL) lineIdx = 2;
    else if (v >= 3) lineIdx = 1;
    const lines = cfg().rocco_lines || [];
    const text = lines[lineIdx];
    if (text) {
      document.querySelectorAll('[data-type][data-rocco-text]').forEach((el) => {
        if (el.textContent.trim() !== text) {
          el.textContent = text;
          el.dataset.roccoRendered = '1';
        }
      });
    }
  }

  function openModal() {
    if (!modal) return;
    if (trophies) {
      trophies.innerHTML = '';
      const items = [];
      Object.keys(state.visited).forEach((k) => items.push(names[k] || k));
      state.cassettes.forEach((c, i) => items.push(t('cassette_label', { cassette: i + 1 })));
      items.push(t('badge_first'));
      if (visitedCount() >= TOTAL) items.push(t('badge_close'));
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
    state.visited[key] = true;
    const districtBadge = names[key] || key;
    const isFirst = Object.keys(state.visited).length === 1;
    // Первый визит даёт общий бейдж «Первый кадр», остальные районы —
    // бейдж с названием района.
    const badge = isFirst ? t('badge_first') : districtBadge;
    toast(t('toast_visit', { name: districtBadge, badge: badge }));
    reachGoal('badge_unlock', { badge: badge });
    reachGoal('district_visit', { district: key });
    saveState();
    renderHud();

    if (visitedCount() >= TOTAL && !state.completed) {
      state.completed = true;
      saveState();
      toast(t('toast_complete'));
      reachGoal('shift_complete', {});
    }
    renderHud();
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
    document.querySelectorAll('.visited').forEach((el) => el.classList.remove('visited'));
    document.querySelectorAll('button[data-cassette].found').forEach((el) => el.classList.remove('found'));
    closeModal();
    toast(t('toast_reset'));
    renderHud();
  }

  // --- инициализация ---
  loadState();

  // старт смены при самом первом заходе: один раз на браузер
  if (!state.started) {
    state.started = true;
    saveState();
    if (visitedCount() === 0 && state.cassettes.length === 0) {
      // небольшая задержка, чтобы не мешать первому рендеру
      setTimeout(() => toast(t('toast_start')), 1200);
      reachGoal('shift_start', {});
    }
  }

  // посещение района текущей страницы
  const districtKey = (document.body.getAttribute('data-district') || '').trim();
  if (districtKey && !state.visited[districtKey]) {
    setTimeout(() => markVisited(districtKey), 400);
  }

  renderHud();

  // обработчики
  if (closeBtn) closeBtn.addEventListener('click', openModal);
  if (resetBtn) resetBtn.addEventListener('click', resetShift);
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) closeModal();
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-cassette]');
    if (!btn) return;
    if (btn.classList.contains('found')) return;
    findCassette(btn.getAttribute('data-cassette'));
  });
})();
