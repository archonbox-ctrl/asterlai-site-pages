/* Asterlai motion: reveal, ticker, parallax, counters, magnetic buttons, sticky header. */
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* Появление блоков */
function initReveal() {
  const nodes = [...document.querySelectorAll('[data-reveal]')];
  if (!nodes.length) return;
  if (reduced || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('revealed'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('revealed'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.06 });
  nodes.forEach((n, i) => {
    if (n.dataset.delay) n.style.transitionDelay = n.dataset.delay + 'ms';
    io.observe(n);
  });
}

/* Бегущая строка: бесшовный цикл */
function initTicker() {
  const track = document.querySelector('[data-ticker] .ticker-track');
  if (!track || reduced) return;
  const clone = track.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  track.parentElement.appendChild(clone);
  let x = 0;
  let raf = 0;
  const speed = 0.55;
  const step = () => {
    x -= speed;
    const half = track.scrollWidth;
    if (Math.abs(x) >= half) x = 0;
    track.style.transform = 'translate3d(' + x + 'px,0,0)';
    clone.style.transform = 'translate3d(' + (x + half) + 'px,0,0)';
    raf = requestAnimationFrame(step);
  };
  clone.style.position = 'absolute';
  clone.style.top = '0';
  clone.style.left = '0';
  track.parentElement.style.position = 'relative';
  raf = requestAnimationFrame(step);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(step);
  });
}

/* Параллакс арта в первом экране */
function initParallax() {
  const items = [...document.querySelectorAll('[data-parallax]')];
  if (!items.length || reduced) return;
  let raf = 0;
  const render = () => {
    items.forEach((el) => {
      const k = parseFloat(el.dataset.parallax || '0.2');
      el.style.transform = 'translate3d(0,' + (window.scrollY * k * 0.3) + 'px,0)';
    });
    raf = 0;
  };
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(render); }, { passive: true });
  render();
}

/* Магнитные кнопки */
function initMagnetic() {
  if (reduced) return;
  document.querySelectorAll('.btn-magnetic').forEach((btn) => {
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const mx = ((e.clientX - r.left) / r.width - 0.5) * 8;
      const my = ((e.clientY - r.top) / r.height - 0.5) * 5;
      btn.style.setProperty('--mx', mx + 'px');
      btn.style.setProperty('--my', my + 'px');
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mx', '0px');
      btn.style.setProperty('--my', '0px');
    });
  });
}

/* Счётчики метрик */
function initCounters() {
  const nodes = [...document.querySelectorAll('[data-count]')];
  if (!nodes.length || reduced) {
    nodes.forEach((n) => { n.textContent = n.dataset.count; });
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = Number(el.dataset.count || 0);
      const dur = 620;
      const t0 = performance.now();
      const tick = (t) => {
        const p = clamp((t - t0) / dur);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      io.unobserve(el);
    });
  }, { threshold: 0.35 });
  nodes.forEach((n) => { n.textContent = '0'; io.observe(n); });
}

/* Шапка: свернуть при скролле вниз */
function initHeader() {
  const head = document.querySelector('[data-header]');
  if (!head) return;
  let last = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    head.classList.toggle('is-scrolled', y > 12);
    head.classList.toggle('is-hidden', y > last && y > 140);
    last = y;
  }, { passive: true });
}

/* Подсветка активного шага маршрута при скролле */
function initRoute() {
    const steps = [...document.querySelectorAll('.route-steps li')];
    if (!steps.length || reduced) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-active', e.isIntersecting));
    }, { rootMargin: '-30% 0px -45% 0px' });
    steps.forEach((s) => io.observe(s));
}

/* Плавный скролл по якорям */
function initAnchors() {
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const t = document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });
}

/* Тикер-текст маскота (если задан) */
function initTyping() {
  document.querySelectorAll('[data-type]').forEach((el) => {
    const text = el.textContent.trim();
    if (!text || reduced) return;
    el.textContent = '';
    let i = 0;
    const go = () => {
      if (i <= text.length) {
        el.textContent = text.slice(0, i);
        i += 1;
        setTimeout(go, 18);
      }
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { io.disconnect(); go(); } });
    }, { threshold: 0.4 });
    io.observe(el);
  });
}

/* Lenis — плавный скролл, если библиотека подключена */
function initLenis() {
  if (reduced || typeof Lenis === 'undefined') return;
  const lenis = new Lenis({ duration: 1.05, smoothWheel: true });
  const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

initReveal();
initTicker();
initParallax();
initMagnetic();
initCounters();
initHeader();
initRoute();
initAnchors();
initTyping();
initLenis();
