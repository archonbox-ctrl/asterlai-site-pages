// Сцены Asterlai: закатный бульвар на первом экране и маршрут «от исходника
// до публикации» по скроллу. Всё в духе PS2: низкополигональные пальмы,
// неоновая вывеска «ASTERLAI VIDEO», плавающие кадры клипов.
import { THREE, C, createView, dragSpin, reducedMotion, small, box, lambert, basic, ps2, canvasTexture, glow, rng } from './core.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function baseLights(scene) {
  scene.add(new THREE.AmbientLight('#6a4b9a', 1.5));
  const sun = new THREE.DirectionalLight('#ffb26a', 2.2);
  sun.position.set(30, 18, -60);
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#3ff0d8', 0.9);
  rim.position.set(-20, 10, 20);
  scene.add(rim);
}

function skyTexture() {
  return canvasTexture(32, 256, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#140a2b');
    grad.addColorStop(0.35, '#3b1460');
    grad.addColorStop(0.55, '#b3246b');
    grad.addColorStop(0.66, '#ff7a3d');
    grad.addColorStop(0.76, '#ffb703');
    grad.addColorStop(0.82, '#ff3d81');
    grad.addColorStop(0.9, '#2b1450');
    grad.addColorStop(1, '#140a2b');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
}

function seaTexture() {
  return canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#1a2a5a';
    g.fillRect(0, 0, w, h);
    const rand = rng(9);
    for (let y = 0; y < h; y += 6) {
      const t = y / h;
      for (let x = 0; x < w; x += 14) {
        const v = rand();
        if (v > 0.62) {
          g.fillStyle = t > 0.45 ? '#ff3d81' : '#ffb703';
          g.globalAlpha = 0.35 + v * 0.35;
          g.fillRect(x + (rand() * 6), y, 10, 3);
        } else if (v > 0.5) {
          g.fillStyle = '#3ff0d8';
          g.globalAlpha = 0.25;
          g.fillRect(x, y, 12, 2);
        }
      }
    }
    g.globalAlpha = 1;
  }, { repeat: true });
}

function neonSign(text, color, w = 10, h = 2.4) {
  const tex = canvasTexture(512, 128, (g, cw, ch) => {
    g.fillStyle = '#0d0720';
    g.fillRect(0, 0, cw, ch);
    g.strokeStyle = color;
    g.lineWidth = 6;
    g.strokeRect(4, 4, cw - 8, ch - 8);
    g.fillStyle = color;
    g.font = '800 72px Unbounded, Arial Black, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = color;
    g.shadowBlur = 24;
    g.fillText(text, cw / 2, ch / 2 + 4);
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

function palm(scale = 1, seed = 1) {
  const g = new THREE.Group();
  const rand = rng(seed);
  const trunkMat = lambert('#3a2350');
  let y = 0;
  for (let i = 0; i < 5; i++) {
    const seg = box(0.34 - i * 0.03, 1.2, 0.34 - i * 0.03, trunkMat, (rand() - 0.5) * 0.2, y + 0.6, (rand() - 0.5) * 0.2);
    g.add(seg);
    y += 1.1;
  }
  const leafMat = lambert('#1f7a6e');
  const leafMat2 = lambert('#2bb5a2');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leaf = box(2.6, 0.12, 0.5, i % 2 ? leafMat : leafMat2, Math.cos(a) * 1.1, y + 0.25, Math.sin(a) * 1.1);
    leaf.rotation.y = -a;
    leaf.rotation.z = -0.42;
    g.add(leaf);
  }
  const top = box(0.6, 0.55, 0.6, lambert('#ffb703'), 0, y, 0);
  g.add(top);
  g.scale.setScalar(scale);
  return g;
}

function building(w, h, d, seed = 1, colorA = '#2a1550', colorB = '#3b1a63') {
  const g = new THREE.Group();
  const rand = rng(seed);
  const tex = canvasTexture(128, 128, (ctx, cw, ch) => {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, cw, ch);
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const v = rand();
        if (v > 0.45) {
          ctx.fillStyle = v > 0.8 ? '#3ff0d8' : (v > 0.6 ? '#ff3d81' : '#ffb703');
          ctx.globalAlpha = 0.75;
          ctx.fillRect(c * 16 + 4, r * 16 + 4, 8, 8);
        }
      }
    }
    ctx.globalAlpha = 1;
  });
  const bodyMat = ps2(new THREE.MeshLambertMaterial({ map: tex, flatShading: true }));
  const body = box(w, h, d, bodyMat, 0, h / 2, 0);
  g.add(body);
  // Парадная крыша-ступенька в духе ар-деко.
  g.add(box(w * 0.6, 0.6, d * 0.6, lambert(colorB), 0, h + 0.3, 0));
  return g;
}

function camcorder() {
  const g = new THREE.Group();
  const bodyMat = lambert('#221436');
  const body = box(2.6, 1.5, 1.6, bodyMat, 0, 0, 0);
  g.add(body);
  // объектив
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 1.3, 10), lambert('#3ff0d8'));
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0.6, 0.05, 1.2);
  g.add(lens);
  // видоискатель
  const vf = box(1.1, 0.6, 0.5, lambert('#2f1c4f'), -0.7, 1.05, -0.4);
  vf.rotation.x = -0.25;
  g.add(vf);
  // кассета сверху
  const tape = box(1.3, 0.2, 0.9, lambert('#ff3d81'), 0.2, 0.95, -0.2);
  g.add(tape);
  // красный огонёк записи
  const rec = glow('#ff3d81', 2.2, 0.9);
  rec.position.set(1.0, 0.85, 0.4);
  g.add(rec);
  return g;
}

function clipFrame(seed = 1, color = '#ff3d81') {
  const g = new THREE.Group();
  const tex = canvasTexture(128, 172, (ctx, cw, ch) => {
    ctx.fillStyle = '#140a2b';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, cw - 10, ch - 10);
    // «кадр» клипа — пара полос-картинок
    ctx.fillStyle = '#3ff0d8';
    ctx.globalAlpha = 0.7;
    ctx.fillRect(18, 30, cw - 36, 42);
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(18, 88, cw - 60, 16);
    ctx.fillStyle = '#fff4e0';
    ctx.fillRect(18, 118, cw - 44, 10);
    ctx.globalAlpha = 1;
    // треугольник play
    ctx.fillStyle = '#ff3d81';
    ctx.beginPath();
    ctx.moveTo(52, 132);
    ctx.lineTo(76, 146);
    ctx.lineTo(52, 160);
    ctx.closePath();
    ctx.fill();
  });
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3.0), mat));
  return g;
}

function hero(host) {
  const view = createView(host, {
    fov: 40,
    lowRes: small ? 720 : 980,
    onResize(v) {
      const wide = v.width > 900;
      v.camera.fov = wide ? 36 : 48;
      if (wide) v.camera.setViewOffset(v.width, v.height, -v.width * 0.2, -v.height * 0.02, v.width, v.height);
      else v.camera.setViewOffset(v.width, v.height, 0, -v.height * 0.14, v.width, v.height);
      v.camera.updateProjectionMatrix();
    },
  });
  const { scene, camera } = view;
  scene.fog = new THREE.FogExp2('#3a1450', 0.011);
  baseLights(scene);

  // Небо: огромная плоскость с градиентом заката.
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(360, 180), new THREE.MeshBasicMaterial({ map: skyTexture() }));
  sky.position.set(0, 40, -150);
  scene.add(sky);

  // Солнце.
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(15, 32), new THREE.MeshBasicMaterial({ color: '#ffd166' }));
  sunDisc.position.set(36, 14, -140);
  scene.add(sunDisc);
  const sunGlow = glow('#ff7a3d', 70, 0.55);
  sunGlow.position.copy(sunDisc.position);
  scene.add(sunGlow);

  // Море.
  const seaTex = seaTexture();
  seaTex.repeat.set(4, 3);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(500, 220), ps2(new THREE.MeshLambertMaterial({ map: seaTex }), { wobble: false }));
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.2, -110);
  scene.add(sea);

  // Бульвар-променад.
  const road = new THREE.Mesh(new THREE.PlaneGeometry(260, 26), lambert('#1c1235'));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -20);
  scene.add(road);
  const curbs = box(260, 0.25, 0.5, basic('#ffb703'), 0, 0.15, -8);
  scene.add(curbs);
  const curbs2 = box(260, 0.25, 0.5, basic('#3ff0d8'), 0, 0.15, 8);
  scene.add(curbs2);

  // Пальмы вдоль бульвара.
  const palms = [];
  for (let i = 0; i < 10; i++) {
    const p = palm(1.2 + (i % 3) * 0.15, 3 + i);
    p.position.set(-40 + i * 9, 0, -6 - (i % 2) * 1.5);
    scene.add(p);
    palms.push(p);
  }

  // Отель с неоновой вывеской.
  const hotel = building(18, 14, 10, 5, '#2a1550', '#3b1a63');
  hotel.position.set(26, 0, -28);
  scene.add(hotel);
  const sign = neonSign('ASTERLAI VIDEO', '#ff3d81', 13, 3.2);
  sign.position.set(26, 9, -22.8);
  scene.add(sign);
  const sign2 = neonSign('OPEN 24/7', '#3ff0d8', 6, 1.5);
  sign2.position.set(26, 5.4, -22.8);
  scene.add(sign2);

  // Здание слева поодаль, чтобы силуэт города был с двух сторон.
  const far1 = building(12, 22, 12, 8, '#221142', '#33195c');
  far1.position.set(-40, 0, -45);
  scene.add(far1);
  const far2 = building(8, 30, 8, 11, '#221142', '#33195c');
  far2.position.set(58, 0, -60);
  scene.add(far2);

  // Камкордер на переднем плане справа.
  const cam = camcorder();
  cam.position.set(9.5, 2.6, 12);
  cam.rotation.y = -0.55;
  cam.scale.setScalar(1.35);
  scene.add(cam);

  // Плавающие «кадры клипов» — живая анимация: поднимаются и покачиваются.
  const clips = [];
  for (let i = 0; i < 6; i++) {
    const c = clipFrame(i, ['#ff3d81', '#3ff0d8', '#ffb703', '#ff7a3d'][i % 4]);
    c.position.set(-18 + i * 6.2, 7 + (i % 3) * 2.6, -6 - (i % 2) * 8);
    c.userData.phase = i * 1.3;
    c.userData.base = c.position.y;
    c.scale.setScalar(small ? 0.85 : 1.05);
    scene.add(c);
    clips.push(c);
  }

  // Звёзды.
  const starGeo = new THREE.BufferGeometry();
  const starPos = [];
  const rand = rng(17);
  for (let i = 0; i < 260; i++) {
    starPos.push((rand() - 0.5) * 300, 20 + rand() * 70, -120 - rand() * 30);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff4e0', size: 0.7, sizeAttenuation: true })));

  const spin = dragSpin(host.closest('[data-drag]') || host);
  const pointer = { x: 0, y: 0 };
  const eased = { x: 0, y: 0 };
  window.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  view.run((dt, t) => {
    eased.x += (pointer.x - eased.x) * 0.04;
    eased.y += (pointer.y - eased.y) * 0.04;
    const sway = Math.sin(t * 0.25) * 0.6;
    camera.position.set(-2 + eased.x * 3.2 + sway, 5.4 - eased.y * 2.2, 22);
    camera.lookAt(0 + eased.x * 1.2, 6.2, -30);
    camera.rotation.z = 0.02 + spin.update() * 0.02;

    clips.forEach((c) => {
      c.position.y = c.userData.base + Math.sin(t * 0.9 + c.userData.phase) * 0.7;
      c.rotation.y = Math.sin(t * 0.4 + c.userData.phase) * 0.35;
      c.rotation.z = Math.sin(t * 0.5 + c.userData.phase) * 0.06;
    });
    palms.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.1 + i) * 0.02; });
  });
}

function stepSign(num, label, color = '#ff3d81') {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#140a2b';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = color;
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = color;
    g.font = '800 120px Unbounded, Arial Black, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(num, w / 2, h / 2 - 24);
    g.fillStyle = '#fff4e0';
    g.font = '700 30px Golos Text, Arial, sans-serif';
    g.fillText(String(label || '').toUpperCase().slice(0, 14), w / 2, h / 2 + 74);
  });
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), mat));
  g.add(box(0.28, 2.6, 0.28, lambert('#2f1c4f'), 0, -3.4, 0));
  return g;
}

function route(host) {
  const section = host.closest('[data-route]');
  const panels = [...section.querySelectorAll('[data-step]')];
  const meter = section.querySelector('[data-route-meter]');
  const view = createView(host, { fov: 48, lowRes: small ? 720 : 960 });
  const { scene, camera, renderer } = view;
  const night = new THREE.Color('#140a2b');
  const dusk = new THREE.Color('#5a1b58');
  scene.fog = new THREE.Fog(night.clone(), 20, 110);
  baseLights(scene);

  // Прямая дорога с лёгким изгибом; по ней едем от шага к шагу.
  const path = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const z = 10 - t * 200;
    const x = Math.sin(t * Math.PI * 2.2) * 6;
    path.push(new THREE.Vector3(x, 0, z));
  }
  const curve = new THREE.CatmullRomCurve3(path, false, 'catmullrom', 0.5);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), lambert('#1b1038'));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.05, -90);
  scene.add(ground);

  // Дорожное полотно.
  const roadTex = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#24134a';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb703';
    g.fillRect(0, 120, 120, 8);
    g.fillStyle = '#3ff0d8';
    g.fillRect(0, 6, 256, 4);
    g.fillRect(0, 246, 256, 4);
  }, { repeat: true });
  roadTex.repeat.set(1, 30);
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(9, 220, 1, 40),
    ps2(new THREE.MeshLambertMaterial({ map: roadTex }), { wobble: false }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, -90);
  scene.add(road);

  // Декорации вдоль трассы: пальмы и здания.
  const rand = rng(44);
  const deco = [];
  for (let i = 0; i < 70; i++) {
    const z = 6 - rand() * 190;
    const side = rand() > 0.5 ? 1 : -1;
    const x = side * (7 + rand() * 14) + Math.sin(z * 0.03) * 6;
    if (rand() > 0.45) {
      const p = palm(1 + rand() * 0.9, i + 3);
      p.position.set(x, 0, z);
      scene.add(p);
      deco.push(p);
    } else {
      const b = building(3 + rand() * 3, 4 + rand() * 8, 3 + rand() * 3, i + 7, '#221142', '#33195c');
      b.position.set(x, 0, z);
      scene.add(b);
      deco.push(b);
    }
  }

  // Ворота контрольных точек вдоль кривой.
  const marks = panels.map((panel, i) => {
    const u = 0.06 + (i / Math.max(1, panels.length - 1)) * 0.84;
    const p = curve.getPointAt(u);
    const sign = stepSign(String(i + 1).padStart(2, '0'), panel.dataset.short || '', ['#ff3d81', '#3ff0d8', '#ffb703', '#ff7a3d', '#ff3d81'][i % 5]);
    sign.position.set(p.x, 3.6, p.z - 1.2);
    sign.rotation.y = 0;
    const mats = [];
    sign.traverse((o) => { if (o.material) { o.material.transparent = true; mats.push(o.material); } });
    scene.add(sign);
    return { u, sign, mats };
  });

  // Невидимый «путник» — точка камеры по кривой.
  let smooth = 0;
  let active = -1;
  const pos3 = new THREE.Vector3();
  const look = new THREE.Vector3();
  const color = new THREE.Color();

  view.run((dt, t) => {
    const rect = section.getBoundingClientRect();
    const progress = clamp(-rect.top / Math.max(1, rect.height - window.innerHeight));
    smooth = reducedMotion ? progress : smooth + (progress - smooth) * Math.min(1, dt * 5);
    const u = clamp(0.02 + smooth * 0.92);
    const p = curve.getPointAt(u);
    const tan = curve.getTangentAt(u);
    const wide = view.width > 900;
    const back = wide ? 10 : 12;
    const swing = Math.sin(smooth * Math.PI * 3) * (wide ? 4 : 0.7);
    pos3.set(p.x - tan.x * back - tan.z * swing, (wide ? 4.4 : 5.8) + Math.sin(smooth * Math.PI * 2) * 0.6, p.z - tan.z * back + tan.x * swing);
    camera.position.lerp(pos3, reducedMotion ? 1 : Math.min(1, dt * 6));
    look.set(p.x + tan.x * 6, 2.6, p.z + tan.z * 6);
    camera.lookAt(look);

    color.copy(night).lerp(dusk, clamp((smooth - 0.3) / 0.7));
    scene.fog.color.copy(color);
    renderer.setClearColor(color, 1);

    let now = 0;
    marks.forEach(({ u: m, sign, mats }, i) => {
      if (u >= m - 0.08) now = i;
      const ahead = (m - u) * 200;
      sign.visible = ahead > -14 && ahead < 60;
    });
    if (now !== active) {
      active = now;
      panels.forEach((el, i) => el.classList.toggle('is-active', i === active));
    }
    if (meter) meter.style.transform = `scaleX(${smooth})`;
  });
  section.classList.add('has-scene');
}

const SCENES = { hero, route };

function init() {
  const hosts = [...document.querySelectorAll('[data-scene]')];
  for (const host of hosts) {
    const make = SCENES[host.dataset.scene];
    if (!make) continue;
    try {
      make(host);
    } catch (error) {
      console.warn('3D scene disabled', error);
      document.documentElement.classList.add('no-webgl');
    }
  }
  window.dispatchEvent(new CustomEvent('scenes:ready'));
}

init();
