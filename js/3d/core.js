// База 3D-сцен Asterlai: PS2-шейдер (дрожание вершин + дизеринг), гранёная
// геометрия, текстуры, общий цикл кадров. Тот же подход, что у такси-сайта,
// но палитра — закатный Вайс-сити: ночь #140a2b, розовый #ff3d81,
// бирюза #3ff0d8, янтарь #ffb703.
import * as THREE from '../vendor/three.module.min.js';

export { THREE };

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const small = window.matchMedia('(max-width: 760px)').matches;

export const C = {
  night: '#140a2b',
  sky: '#2a1245',
  horizon: '#ff3d81',
  pink: '#ff3d81',
  pinkDeep: '#c9266a',
  teal: '#3ff0d8',
  tealDeep: '#159a8c',
  amber: '#ffb703',
  orange: '#ff7a3d',
  cream: '#fff4e0',
  purple: '#3b1a63',
  purpleDeep: '#25103f',
  sea: '#0e3b4e',
  road: '#1c1235',
  dark: '#0d0720',
  white: '#fff7e8',
};

const snap = { value: new THREE.Vector2(0, 0) };

export function ps2(material, { wobble = true } = {}) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSnap = wobble ? snap : { value: new THREE.Vector2(0, 0) };
    shader.vertexShader = 'uniform vec2 uSnap;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      if (uSnap.x > 0.0 && gl_Position.w > 0.0) {
        vec2 ndc = gl_Position.xy / gl_Position.w;
        gl_Position.xy = floor(ndc * uSnap + 0.5) / uSnap * gl_Position.w;
      }`,
    );
    shader.fragmentShader = `
      float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
      float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
    ` + shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>
      gl_FragColor.rgb = floor(gl_FragColor.rgb * 40.0 + bayer4(gl_FragCoord.xy)) / 40.0;`,
    );
  };
  material.customProgramCacheKey = () => (wobble ? 'ps2w' : 'ps2');
  return material;
}

export const lambert = (color, opts = {}) => ps2(new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts }));
export const basic = (color, opts = {}) => ps2(new THREE.MeshBasicMaterial({ color, ...opts }));

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
}

export function canvasTexture(w, h, draw, { repeat = false } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

let glowTex;
export function glow(color, size, opacity = 0.8) {
  glowTex ||= canvasTexture(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  s.scale.setScalar(size);
  return s;
}

export function hasWebGL() {
  try {
    const cv = document.createElement('canvas');
    return !!(cv.getContext('webgl2') || cv.getContext('webgl'));
  } catch {
    return false;
  }
}

const views = new Set();
let running = false;
let last = 0;

function frame(now) {
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
  last = now;
  for (const v of views) {
    if (v.visible) v.tick(dt, now / 1000);
  }
  if (running) requestAnimationFrame(frame);
}

function start() {
  if (running || reducedMotion) return;
  running = true;
  last = 0;
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) running = false;
  else start();
});

export function createView(host, { fov = 40, onResize, lowRes = 900 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
  renderer.domElement.className = 'px-canvas';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 600);
  const view = { renderer, scene, camera, host, visible: true, tick: () => {}, width: 1, height: 1 };

  view.resize = () => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    const ratio = Math.min(1, Math.max(0.55, lowRes / Math.max(w, h)));
    view.width = w;
    view.height = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    snap.value.set((w * ratio) / 2.4, (h * ratio) / 2.4);
    onResize?.(view);
    if (reducedMotion || !running) view.tick(0, performance.now() / 1000);
  };

  view.render = () => renderer.render(scene, camera);
  view.run = (tick) => {
    view.tick = (dt, t) => {
      tick(dt, t);
      view.render();
    };
    new ResizeObserver(view.resize).observe(host);
    new IntersectionObserver(([e]) => { view.visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(host);
    view.resize();
    views.add(view);
    host.classList.add('is-live');
    start();
  };
  return view;
}

export function dragSpin(el, { speed = 0.008 } = {}) {
  const state = { angle: 0, velocity: 0, dragging: false };
  let lastX = 0;
  el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('a, button, input, select, textarea, label, summary, form')) return;
    state.dragging = true;
    lastX = e.clientX;
    state.velocity = 0;
    el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!state.dragging) return;
    const dx = (e.clientX - lastX) * speed;
    lastX = e.clientX;
    state.angle += dx;
    state.velocity = dx;
  });
  const end = () => { state.dragging = false; };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  state.update = () => {
    if (!state.dragging) {
      state.angle += state.velocity;
      state.velocity *= 0.94;
    }
    return state.angle;
  };
  return state;
}
