// js/scenes.js — процедурные текстуры и 3D-сцены «Новогоднего семейного дома».
// Всё строится из примитивов и canvas-текстур: никаких внешних моделей,
// поэтому сайт быстро грузится на телефоне.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ----------------------------------------------------------------------------
// Процедурные текстуры (canvas)
// ----------------------------------------------------------------------------
export const TEX = {};

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

export function initCanvasTextures() {
  // снег
  {
    const [c, g] = mkCanvas(256, 256);
    g.fillStyle = '#e9eef8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 256, y = Math.random() * 256;
      g.fillStyle = Math.random() < .5 ? 'rgba(190,205,235,.35)' : 'rgba(255,255,255,.7)';
      g.fillRect(x, y, 1.5, 1.5);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX.snow = t;
  }
  // поленница (коридор)
  {
    const [c, g] = mkCanvas(256, 256);
    g.fillStyle = '#2a160c'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
      const x = k * 32 + (r % 2) * 16, y = r * 32;
      g.fillStyle = `hsl(${22 + Math.random() * 12}, 45%, ${28 + Math.random() * 14}%)`;
      g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
      g.fillStyle = 'rgba(255,220,170,.25)'; g.beginPath(); g.arc(x, y, 6 + Math.random() * 3, 0, 7); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX.logs = t;
  }
  // вода с бликами
  {
    const [c, g] = mkCanvas(256, 256);
    const gr = g.createLinearGradient(0, 0, 256, 256);
    gr.addColorStop(0, '#0b6e8f'); gr.addColorStop(.5, '#0e8aa8'); gr.addColorStop(1, '#0a5a7a');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(190,235,255,${.08 + Math.random() * .18})`;
      g.lineWidth = 1 + Math.random() * 3; g.beginPath();
      const y = Math.random() * 256; g.moveTo(0, y);
      g.bezierCurveTo(80, y + (Math.random() - .5) * 40, 170, y + (Math.random() - .5) * 40, 256, y);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX.water = t;
  }
  // кирпич камина
  {
    const [c, g] = mkCanvas(256, 256);
    g.fillStyle = '#3a1e14'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 16; r++) for (let k = 0; k < 5; k++) {
      const x = k * 56 + (r % 2) * 28, y = r * 16;
      g.fillStyle = `hsl(${8 + Math.random() * 10}, ${34 + Math.random() * 10}%, ${22 + Math.random() * 10}%)`;
      g.fillRect(x + 2, y + 2, 52, 12);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX.brick = t;
  }
  // ткань пледа
  {
    const [c, g] = mkCanvas(128, 128);
    g.fillStyle = '#8c3b2a'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 8) {
      g.fillStyle = i % 16 === 0 ? '#c9553a' : '#6f2c20'; g.fillRect(i, 0, 4, 128); g.fillRect(0, i, 128, 4);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX.plaid = t;
  }
  // морозный узор на окне
  {
    const [c, g] = mkCanvas(128, 128);
    g.fillStyle = 'rgba(210,230,255,.55)'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * 128, y = Math.random() * 128, a = Math.random() * Math.PI * 2, l = 6 + Math.random() * 16;
      g.strokeStyle = `rgba(255,255,255,${.25 + Math.random() * .5})`; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    TEX.frost = new THREE.CanvasTexture(c);
  }
  // «вода» на потолке комнаты «Море»
  {
    const [c, g] = mkCanvas(128, 128);
    g.fillStyle = '#062a3c'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 40; i++) {
      g.strokeStyle = `rgba(120,220,255,${.1 + Math.random() * .25})`; g.lineWidth = 1 + Math.random() * 2;
      const y = Math.random() * 128; g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + (Math.random() - .5) * 30); g.stroke();
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX.cave = t;
  }
}

// Канвас с надписью (таблички, адреса на конвертах)
export function makeLabel(sprite, texW, texH) {
  const c = document.createElement('canvas');
  c.width = texW; c.height = texH;
  const ctx = c.getContext('2d');
  return {
    canvas: c, ctx,
    texture: new THREE.CanvasTexture(c),
    draw(fn) { ctx.clearRect(0, 0, texW, texH); fn(ctx, texW, texH); this.texture.needsUpdate = true; },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

// ----------------------------------------------------------------------------
// Снег: снежинки-кристаллы (атлас из 4 форм, вращение, мерцание, перспективный размер)
// ----------------------------------------------------------------------------
let _snowAtlas = null;
function getSnowAtlas() {
  if (_snowAtlas) return _snowAtlas;
  const S = 128; // размер одной ячейки атласа 2×2
  const c = document.createElement('canvas'); c.width = S * 2; c.height = S * 2;
  const g = c.getContext('2d');
  const cx = S / 2, cy = S / 2;

  function dot(x, y, r) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.45, 'rgba(228,240,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  function seg(x1, y1, x2, y2, w) {
    g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  function arm(a, len, w, branches) {
    const ca = Math.cos(a), sa = Math.sin(a);
    seg(cx, cy, cx + ca * len, cy + sa * len, w);
    for (const [at, bl] of branches) {
      const bx = cx + ca * len * at, by = cy + sa * len * at;
      for (const side of [-1, 1]) {
        const a2 = a + side * 1.05;
        seg(bx, by, bx + Math.cos(a2) * bl, by + Math.sin(a2) * bl, w * 0.72);
      }
    }
  }

  // 0 — классический шестилучевой кристалл с веточками
  g.save();
  g.shadowColor = 'rgba(186,220,255,.95)'; g.shadowBlur = 8;
  g.strokeStyle = 'rgba(255,255,255,.96)';
  for (let i = 0; i < 6; i++) arm(i * Math.PI / 3, 50, 3.4, [[0.42, 13], [0.72, 8]]);
  g.restore();
  dot(cx, cy, 11);

  // 1 — звёздочка с кольцом
  g.save(); g.translate(S, 0);
  g.shadowColor = 'rgba(200,230,255,.95)'; g.shadowBlur = 9;
  g.strokeStyle = 'rgba(255,255,255,.97)';
  for (let i = 0; i < 6; i++) arm(i * Math.PI / 3 + Math.PI / 6, 48, 3.0, [[0.62, 10]]);
  g.beginPath(); g.arc(cx, cy, 13, 0, Math.PI * 2); g.lineWidth = 2.6; g.stroke();
  g.beginPath(); g.arc(cx, cy, 4.5, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  g.restore();
  dot(cx + S, cy, 9);

  // 2 — мягкая снежинка-пушинка (широкие размытые лучи)
  g.save(); g.translate(0, S);
  g.shadowColor = 'rgba(214,236,255,1)'; g.shadowBlur = 15;
  g.strokeStyle = 'rgba(255,255,255,.9)';
  for (let i = 0; i < 6; i++) arm(i * Math.PI / 3, 46, 5.2, [[0.55, 12], [0.8, 7]]);
  g.restore();
  dot(cx, cy + S, 17);

  // 3 — искорка-блик (боке): мягкое пятно с крестом
  g.save(); g.translate(S, S);
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 50);
  gr.addColorStop(0, 'rgba(255,255,255,.95)');
  gr.addColorStop(0.35, 'rgba(235,244,255,.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 50, 0, Math.PI * 2); g.fill();
  g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 6;
  g.strokeStyle = 'rgba(255,255,255,.85)';
  seg(cx - 38, cy, cx + 38, cy, 2.4);
  seg(cx, cy - 38, cx, cy + 38, 2.4);
  g.restore();
  dot(cx + S, cy + S, 10);

  const tex = new THREE.CanvasTexture(c);
  tex.flipY = false; // ячейки читаем сверху вниз, как рисовали
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  _snowAtlas = tex;
  return tex;
}

export function makeSnow(count = 90, area = { x: 26, y: 22, z: 46 }, size = 0.55) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const aSize = new Float32Array(count);
  const aKind = new Float32Array(count);
  const aPhase = new Float32Array(count);
  const aSpin = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - .5) * area.x;
    pos[i * 3 + 1] = (Math.random() - .5) * area.y;
    pos[i * 3 + 2] = -Math.random() * area.z;
    const s = Math.random();
    seeds[i] = s;
    // ~7 из 10 — кристаллики (виды 0–2), остальные — искорки-блики (вид 3)
    const kind = i % 10 < 7 ? (i % 3) : 3;
    aKind[i] = kind;
    aPhase[i] = Math.random() * Math.PI * 2;
    aSpin[i] = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.8);
    aSize[i] = size * (kind === 3 ? 0.6 : 1.25) * (0.55 + s * 0.85);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(aKind, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
  geo.setAttribute('aSpin', new THREE.BufferAttribute(aSpin, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: getSnowAtlas() },
      uTint: { value: new THREE.Color(0xeaf1ff) },
      uTime: { value: 0 },
      uHeight: { value: 900 },
      uFov: { value: 60 },
      uOpacity: { value: 0.95 },
    },
    vertexShader: [
      'attribute float aSize;',
      'attribute float aKind;',
      'attribute float aPhase;',
      'attribute float aSpin;',
      'uniform float uTime;',
      'uniform float uHeight;',
      'uniform float uFov;',
      'varying float vKind;',
      'varying float vRot;',
      'varying float vTwinkle;',
      'void main() {',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  float pxScale = (uHeight * 0.5) / tan(radians(uFov * 0.5));',
      '  gl_PointSize = clamp(aSize * pxScale / max(0.2, -mv.z), 2.0, 150.0);',
      '  vKind = aKind;',
      '  vRot = aPhase + uTime * aSpin;',
      '  vTwinkle = 0.70 + 0.30 * sin(uTime * (1.1 + aPhase * 0.37) + aPhase * 5.0);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D uMap;',
      'uniform vec3 uTint;',
      'uniform float uOpacity;',
      'varying float vKind;',
      'varying float vRot;',
      'varying float vTwinkle;',
      'void main() {',
      '  vec2 p = gl_PointCoord - 0.5;',
      '  float c = cos(vRot), s = sin(vRot);',
      '  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);',
      '  vec2 q = p + 0.5;',
      '  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) discard;',
      '  float k = floor(vKind + 0.5);',
      '  float col = mod(k, 2.0);',
      '  float row = floor(k * 0.5);',
      '  vec2 uv = vec2((col + q.x) * 0.5, (row + q.y) * 0.5);',
      '  vec4 t = texture2D(uMap, uv);',
      '  float edge = smoothstep(0.0, 0.05, min(min(q.x, 1.0 - q.x), min(q.y, 1.0 - q.y)));',
      '  gl_FragColor = vec4(t.rgb * uTint, t.a * edge * vTwinkle * uOpacity);',
      '}',
    ].join('\n'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData = { area, seeds, mat };
  const bufSize = new THREE.Vector2();
  pts.onBeforeRender = (renderer, scene, camera) => {
    renderer.getDrawingBufferSize(bufSize);
    mat.uniforms.uHeight.value = bufSize.y;
    if (camera && camera.isPerspectiveCamera) mat.uniforms.uFov.value = camera.fov;
  };
  return pts;
}

export function updateSnow(pts, dt, t, camZ, baseSpeed = 0.55, windX = 0, windY = 0) {
  const { area, seeds, mat } = pts.userData;
  if (mat) mat.uniforms.uTime.value = t;
  const pos = pts.geometry.attributes.position.array;
  for (let i = 0; i < pos.length / 3; i++) {
    const s = seeds[i];
    pos[i * 3] += (windX + Math.sin(t * 0.7 + s * 6.28) * 0.22) * dt;
    pos[i * 3 + 1] += (windY - baseSpeed * (0.5 + s)) * dt;
    pos[i * 3 + 2] += baseSpeed * 0.35 * dt * (0.5 + s);
    // оборачиваем по бокам
    if (pos[i * 3] > area.x / 2) pos[i * 3] -= area.x;
    if (pos[i * 3] < -area.x / 2) pos[i * 3] += area.x;
    if (pos[i * 3 + 1] < -area.y / 2) pos[i * 3 + 1] += area.y;
    if (pos[i * 3 + 1] > area.y / 2) pos[i * 3 + 1] -= area.y;
    if (pos[i * 3 + 2] > camZ + 4) pos[i * 3 + 2] -= area.z;
    if (pos[i * 3 + 2] < camZ - area.z + 4) pos[i * 3 + 2] += area.z;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

// ----------------------------------------------------------------------------
// Сцена 1 — вход в сказку
// ----------------------------------------------------------------------------
export function buildIntro() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a24);
  scene.fog = new THREE.FogExp2(0x0a0f33, 0.0125);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
  camera.position.set(0, 4.6, 1.5);
  camera.lookAt(0, 4.2, -20);

  // свет
  scene.add(new THREE.HemisphereLight(0x6d7bd6, 0x1b1a3a, 0.75));
  const moon = new THREE.DirectionalLight(0x9fb4ff, 0.55); moon.position.set(6, 12, 8); scene.add(moon);

  // земля
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0xcfd8ee }));
  gnd.rotation.x = -Math.PI / 2; scene.add(gnd);

  // ёлки из конусов
  const treeMat1 = new THREE.MeshLambertMaterial({ color: 0x16324a });
  const treeMat2 = new THREE.MeshLambertMaterial({ color: 0x1d4256 });
  const snowMat = new THREE.MeshLambertMaterial({ color: 0xe7edf8 });
  const trees = [];
  const treeGroup = new THREE.Group();
  function addTree(x, z, s, lights) {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2 - i * 0.55, 2.4, 7), i % 2 ? treeMat2 : treeMat1);
      cone.position.y = 1.2 + i * 1.5; g.add(cone);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.42, 1.1, 7), snowMat);
      cap.position.y = 2.15 + i * 1.5; g.add(cap);
    }
    if (lights) {
      const dotMat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.1 + Math.random() * 0.08, 1, 0.62) });
      for (let k = 0; k < 7; k++) {
        const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), dotMat);
        const a = Math.random() * 6.28, r = 1.1 + Math.random() * 0.7;
        d.position.set(Math.cos(a) * r, 1.2 + Math.random() * 3.4, Math.sin(a) * r);
        g.add(d);
      }
      g.userData.dotMat = dotMat;
    }
    g.position.set(x, 0, z); g.scale.setScalar(s);
    treeGroup.add(g); trees.push(g);
  }
  // ряд ёлок по бокам и сзади (сохранённый случай — сцена одинаковая каждый раз)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (9 + rnd() * 34);
    const z = -4 - rnd() * 62;
    addTree(x, z, 1.1 + rnd() * 1.1, rnd() < 0.32);
  }
  for (let i = 0; i < 10; i++) addTree(-30 + i * 6.6 + rnd() * 3, -66 - rnd() * 12, 1.4 + rnd() * 0.9, rnd() < 0.4);
  scene.add(treeGroup);

  // дом
  const house = new THREE.Group();
  house.position.set(0, 0, -20);
  house.scale.setScalar(1.5);
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x4a2f20 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 7), wallMat);
  body.position.y = 2.6; house.add(body);
  // брёвна-полосы для фактуры
  const stripMat = new THREE.MeshLambertMaterial({ color: 0x3a2416 });
  for (let i = 0; i < 6; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(10.1, 0.14, 7.1), stripMat);
    st.position.y = 0.5 + i * 0.9; house.add(st);
  }
  // крыша
  const roofMat = new THREE.MeshLambertMaterial({ color: 0xf2f6ff });
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 5.2, 4.6, 4, 1), roofMat);
  roof.rotation.y = Math.PI / 4; roof.position.y = 7.2; roof.scale.set(1.05, 1, 1.5); house.add(roof);
  const roofFront = new THREE.Mesh(new THREE.ConeGeometry(6.6, 4.2, 4), roofMat);
  roofFront.rotation.y = Math.PI / 4; roofFront.position.y = 7.0; roofFront.scale.set(1, 1, 1.45); house.add(roofFront);
  // труба
  const pipe = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 1.1), new THREE.MeshLambertMaterial({ color: 0x9a3a22 }));
  pipe.position.set(2.8, 9.4, -0.8); house.add(pipe);
  const snowCap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.3, 1.4), snowMat);
  snowCap.position.set(2.8, 10.7, -0.8); house.add(snowCap);

  // тёплое окно
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffc46b });
  const window1 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0), winMat);
  window1.position.set(0, 3.3, 3.52); house.add(window1);
  const frameMat = new THREE.MeshLambertMaterial({ color: 0x2a1810 });
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 0.12), frameMat); f1.position.set(0, 4.38, 3.56); house.add(f1);
  const f2 = f1.clone(); f2.position.y = 2.22; house.add(f2);
  const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.3, 0.12), frameMat); f3.position.set(0, 3.3, 3.56); house.add(f3);
  const f4 = f3.clone(); f4.position.x = -1.42; house.add(f4);
  const f5 = f3.clone(); f5.position.x = 1.42; house.add(f5);
  // морозный узор на стекле
  const frost = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.0),
    new THREE.MeshBasicMaterial({ map: TEX.frost, transparent: true, opacity: .75, depthWrite: false }));
  frost.position.set(0, 3.3, 3.545); house.add(frost);
  // свет от окна
  const winLight = new THREE.PointLight(0xffb45c, 60, 30, 1.6);
  winLight.position.set(0, 3.4, 5.5); house.add(winLight);
  // блик на снегу
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({
    map: makeRadialAlpha(), color: 0xffb866, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  spot.rotation.x = -Math.PI / 2; spot.position.set(0, 0.03, 7.2); spot.scale.set(4.5, 2.6, 1); house.add(spot);

  // дым
  const smokeMat = new THREE.MeshBasicMaterial({ color: 0xbfc8e6, transparent: true, opacity: .3, depthWrite: false });
  const puffs = [];
  for (let i = 0; i < 9; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 7), smokeMat.clone());
    p.userData = { off: i / 9 };
    puffs.push(p); house.add(p);
  }
  scene.add(house);

  // снег
  const snow = makeSnow(140, { x: 30, y: 24, z: 48 }, 0.6);
  snow.position.y = 5; scene.add(snow);

  let flying = false;
  function update(dt, t) {
    // пока смотрим на лес — лёгкое покачивание камеры
    if (!flying) {
      camera.position.x = Math.sin(t * 0.35) * 0.16;
      camera.position.y = 4.6 + Math.sin(t * 0.55) * 0.06;
      camera.lookAt(0, 4.2, -20);
    }
    // мерцание гирлянд и окна
    winLight.intensity = 55 + Math.sin(t * 2.1) * 8 + Math.sin(t * 5.3) * 4;
    for (const tr of trees) if (tr.userData.dotMat) {
      tr.userData.dotMat.color.setHSL(0.09 + (Math.sin(t * 1.3 + tr.position.x) * 0.5 + 0.5) * 0.06, 1, 0.58 + Math.sin(t * 3 + tr.position.z) * 0.06);
    }
    for (const p of puffs) {
      const k = (p.userData.off + t * 0.06) % 1;
      p.position.set(2.8 + k * 2.4 + Math.sin(k * 9 + t) * 0.3, 11 + k * 7.5, -0.8 + Math.cos(k * 7 + t) * 0.4);
      p.scale.setScalar(0.7 + k * 2.2);
      p.material.opacity = 0.36 * (1 - k);
    }
    updateSnow(snow, dt, t, camera.position.z, 0.35, 0.15, 0);
  }

  // пролёт в окно: камера летит к окну, узор тает
  function flyIn(onDone) {
    flying = true;
    if (!window.gsap) { onDone && onDone(); return; }
    window.gsap.to(frost.material, { opacity: 0, duration: 1.1, ease: 'power2.in' });
    window.gsap.to(camera.position, {
      x: 0, y: 4.95, z: -14.45, duration: 3.4, ease: 'power2.inOut',
      onUpdate() { winLight.intensity = 60 + Math.random() * 14; camera.lookAt(0, 4.8, -20); },
      onComplete() { winLight.intensity = 60; onDone && onDone(); },
    });
    window.gsap.to(winLight, { intensity: 100, duration: 2.6 });
  }

  return { scene, camera, update, flyIn };
}

function makeRadialAlpha() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// ----------------------------------------------------------------------------
// Сцена 2 — новогодняя прихожая-коридор с семью дверями и Гостиной в конце
// ----------------------------------------------------------------------------
function makeGlow() {
  if (TEX._glow) return TEX._glow;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,235,190,.55)');
  gr.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  TEX._glow = new THREE.CanvasTexture(c);
  return TEX._glow;
}

function makePlaqueTexture(title, icon, accent) {
  const W = 512, H = 150;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  roundRect(g, 6, 6, W - 12, H - 12, 22);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#7a5126'); gr.addColorStop(.5, '#4a2c13'); gr.addColorStop(1, '#2a170a');
  g.fillStyle = gr; g.fill();
  g.lineWidth = 5; g.strokeStyle = accent || '#e5b45a'; g.stroke();
  g.strokeStyle = 'rgba(255,220,150,.28)'; g.lineWidth = 1.5;
  roundRect(g, 14, 14, W - 28, H - 28, 16); g.stroke();
  const text = (icon ? icon + '  ' : '') + title;
  let fs = 64;
  do { g.font = `${fs}px "Marck Script", "Segoe Script", cursive`; fs -= 2; }
  while (g.measureText(text).width > W - 46 && fs > 22);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(text, W / 2 + 2, H / 2 + 4);
  g.fillStyle = '#ffe6b0'; g.fillText(text, W / 2, H / 2 + 1);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeDoorTexture(isFinal, icon) {
  const W = 256, H = 460;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  if (isFinal) { gr.addColorStop(0, '#7a5a22'); gr.addColorStop(.5, '#5a3d16'); gr.addColorStop(1, '#3a260c'); }
  else { gr.addColorStop(0, '#6a4524'); gr.addColorStop(.5, '#4a2c15'); gr.addColorStop(1, '#2c190b'); }
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // прожилки дерева
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(20,8,2,${.08 + Math.random() * .12})`; g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * H; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + 14, 170, y - 14, W, y + 6); g.stroke();
  }
  // филёнки
  g.strokeStyle = 'rgba(20,10,4,.65)'; g.lineWidth = 5;
  roundRect(g, 26, 26, W - 52, 150, 10); g.stroke();
  roundRect(g, 26, 200, W - 52, 220, 10); g.stroke();
  g.strokeStyle = 'rgba(255,210,140,.16)'; g.lineWidth = 2;
  roundRect(g, 31, 31, W - 62, 140, 8); g.stroke();
  roundRect(g, 31, 205, W - 62, 210, 8); g.stroke();
  // украшение в верхней филёнке
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (isFinal) {
    g.font = '76px "Segoe UI Emoji", "Apple Color Emoji", serif';
    g.fillText('❄', W / 2, 100);
    g.strokeStyle = '#ffd77a'; g.lineWidth = 4;
    roundRect(g, 12, 12, W - 24, H - 24, 14); g.stroke();
  } else if (icon) {
    g.font = '64px "Segoe UI Emoji", "Apple Color Emoji", serif';
    g.globalAlpha = .9; g.fillText(icon, W / 2, 100); g.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildCorridor(cfg) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x150d18);
  scene.fog = new THREE.FogExp2(0x150d18, 0.02);
  const camera = new THREE.PerspectiveCamera(64, 1, 0.05, 200);
  camera.position.set(0, 1.65, 8.6);

  const X = 3.0, H = 4.4, Z_START = 10.6, Z_END = -36.5;

  // свет
  scene.add(new THREE.AmbientLight(0xffd9b0, 0.5));
  for (const z of [5, -5, -15, -25, -34]) {
    const pl = new THREE.PointLight(0xffb877, 16, 16, 1.8);
    pl.position.set(0, 3.7, z); scene.add(pl);
  }
  const endLight = new THREE.PointLight(0xffd27a, 30, 14, 1.8);
  endLight.position.set(0, 3.2, -33.5); scene.add(endLight);

  // пол
  const floorTex = TEX.water.clone(); // заглушка, заменим ниже
  const woodC = document.createElement('canvas'); woodC.width = woodC.height = 256;
  {
    const g = woodC.getContext('2d');
    g.fillStyle = '#4a2e1b'; g.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) {
      for (let k = 0; k < 4; k++) {
        const x = k * 64 + (r % 2) * 32, y = r * 32;
        g.fillStyle = `hsl(${24 + Math.random() * 8}, 42%, ${22 + Math.random() * 10}%)`;
        g.fillRect(x, y, 62, 30);
      }
    }
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 2;
    for (let r = 0; r <= 8; r++) { g.beginPath(); g.moveTo(0, r * 32); g.lineTo(256, r * 32); g.stroke(); }
  }
  const floorTexReal = new THREE.CanvasTexture(woodC);
  floorTexReal.wrapS = floorTexReal.wrapT = THREE.RepeatWrapping; floorTexReal.repeat.set(2, 16);
  floorTexReal.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 48), new THREE.MeshLambertMaterial({ map: floorTexReal }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -13); scene.add(floor);
  floorTex.dispose();

  // стены (поленница)
  const wallTexL = TEX.logs.clone(); wallTexL.needsUpdate = true; wallTexL.repeat.set(9, 1.4);
  const wallTexR = wallTexL.clone(); wallTexR.needsUpdate = true;
  const wallMatL = new THREE.MeshLambertMaterial({ map: wallTexL, color: 0xb08a6a });
  const wallMatR = new THREE.MeshLambertMaterial({ map: wallTexR, color: 0xb08a6a });
  const left = new THREE.Mesh(new THREE.PlaneGeometry(48, H), wallMatL);
  left.rotation.y = Math.PI / 2; left.position.set(-X, H / 2, -13); scene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(48, H), wallMatR);
  right.rotation.y = -Math.PI / 2; right.position.set(X, H / 2, -13); scene.add(right);

  // потолок
  const ceilTex = TEX.logs.clone(); ceilTex.needsUpdate = true; ceilTex.repeat.set(3, 6);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(6, 48), new THREE.MeshLambertMaterial({ map: ceilTex, color: 0x5a4438 }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -13); scene.add(ceil);

  // торцы
  const endMat = new THREE.MeshLambertMaterial({ color: 0x3a2418 });
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(6, H), endMat);
  endWall.position.set(0, H / 2, Z_END); scene.add(endWall);
  const startWall = new THREE.Mesh(new THREE.PlaneGeometry(6, H), endMat);
  startWall.rotation.y = Math.PI; startWall.position.set(0, H / 2, Z_START); scene.add(startWall);

  // плинтусы
  const skMat = new THREE.MeshLambertMaterial({ color: 0x24150d });
  for (const sx of [-1, 1]) {
    const sk = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 47), skMat);
    sk.position.set(sx * (X - 0.04), 0.11, -13); scene.add(sk);
  }

  // гирлянды (точки-лампочки)
  {
    const pts = [];
    const colors = [0xffd27a, 0xffb347, 0xfff2cf, 0xff8f6b, 0x9fe0ff, 0xb6f5a0];
    let k = 0;
    for (let z = 10; z > -36; z -= 0.45) {
      const sag = Math.abs(Math.sin(z * 1.05)) * 0.16;
      for (const sx of [-1, 1]) {
        pts.push(new THREE.Vector3(sx * (X - 0.2), 3.92 - sag, z));
        colors.length; k++;
      }
    }
    for (let z = 9; z > -36; z -= 0.9) {
      pts.push(new THREE.Vector3(Math.sin(z * 0.7) * 0.7, H - 0.16 - Math.abs(Math.cos(z * 0.9)) * 0.1, z));
    }
    const pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3);
    const c = new THREE.Color();
    pts.forEach((p, i) => {
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      c.set(colors[i % colors.length]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    var garlandMat = new THREE.PointsMaterial({ size: 0.22, map: makeGlow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const garland = new THREE.Points(geo, garlandMat); garland.frustumCulled = false; scene.add(garland);
  }

  // венки
  function addWreath(x, y, z, rotY) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 8, 20), new THREE.MeshLambertMaterial({ color: 0x16512c })));
    const berryMat = new THREE.MeshLambertMaterial({ color: 0xc0392b });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), berryMat);
      b.position.set(Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.085); g.add(b);
    }
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.06), new THREE.MeshLambertMaterial({ color: 0xb02a2a }));
    bow.position.set(0, -0.33, 0.09); g.add(bow);
    g.position.set(x, y, z); g.rotation.y = rotY; scene.add(g);
  }
  for (const z of [-8.5, -17.5, -26.5]) addWreath(-X + 0.06, 2.45, z, Math.PI / 2);
  for (const z of [-4, -13, -22, -31]) addWreath(X - 0.06, 2.45, z, -Math.PI / 2);

  // ёлочные игрушки-шарики под потолком
  {
    const ballGeo = new THREE.SphereGeometry(0.075, 8, 8);
    const inst = new THREE.InstancedMesh(ballGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), 36);
    const dummy = new THREE.Object3D(); const col = new THREE.Color();
    const palette = [0xd62828, 0xf4a340, 0x2a9d8f, 0xe9c46a, 0x4d6cf6, 0xd6a2e8];
    for (let i = 0; i < 36; i++) {
      const sx = i % 2 ? 1 : -1;
      dummy.position.set(sx * (X - 0.38), 3.45 - (i % 3) * 0.22, 8 - (i >> 1) * 2.4);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      col.set(palette[i % palette.length]); inst.setColorAt(i, col);
    }
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);
  }

  // ---------------- двери ----------------
  const interactives = [];
  const doors = [];

  function buildDoor(roomCfg, z, side) {
    const isFinal = side === 'final';
    const s = isFinal ? 1.15 : 1;
    const g = new THREE.Group();
    if (side === 'left') { g.position.set(-X + 0.02, 0, z); g.rotation.y = Math.PI / 2; }
    else if (side === 'right') { g.position.set(X - 0.02, 0, z); g.rotation.y = -Math.PI / 2; }
    else g.position.set(0, 0, z);

    const frameW = 1.7 * s, frameH = 2.8 * s;
    const frameMat = new THREE.MeshLambertMaterial({ color: isFinal ? 0x7a5a22 : 0x3b2314 });
    const jambGeo = new THREE.BoxGeometry(0.16 * s, frameH, 0.24);
    const j1 = new THREE.Mesh(jambGeo, frameMat); j1.position.set(-frameW / 2 - 0.08 * s, frameH / 2, 0); g.add(j1);
    const j2 = new THREE.Mesh(jambGeo, frameMat); j2.position.set(frameW / 2 + 0.08 * s, frameH / 2, 0); g.add(j2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(frameW + 0.32 * s, 0.18 * s, 0.26), frameMat);
    top.position.set(0, frameH + 0.09 * s, 0); g.add(top);

    // полотно на петле
    const hinge = new THREE.Group(); hinge.position.set(-frameW / 2, 0, 0.03); g.add(hinge);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(frameW, frameH, 0.08),
      new THREE.MeshLambertMaterial({ map: makeDoorTexture(isFinal, roomCfg.icon) }));
    leaf.position.set(frameW / 2, frameH / 2, 0); hinge.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055 * s, 8, 8), new THREE.MeshLambertMaterial({ color: 0xd9b25f }));
    knob.position.set(frameW - 0.18 * s, frameH * 0.46, 0.075); hinge.add(knob);

    // табличка
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.52 * s, 0.45 * s),
      new THREE.MeshBasicMaterial({ map: makePlaqueTexture(roomCfg.title, roomCfg.icon, isFinal ? '#ffe08a' : '#e5b45a'), transparent: true }));
    plaque.position.set(0, frameH + 0.5 * s, 0.12); g.add(plaque);

    // лампочка на табличке
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07 * s, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
    lamp.position.set(frameW / 2 + 0.24 * s, frameH + 0.42 * s, 0.12); g.add(lamp);
    const glowMat = new THREE.SpriteMaterial({ map: makeGlow(), color: 0xffc070, transparent: true, opacity: isFinal ? .9 : .65, blending: THREE.AdditiveBlending, depthWrite: false });
    const glow = new THREE.Sprite(glowMat); glow.position.copy(lamp.position); glow.scale.setScalar(isFinal ? 1.5 : 0.85); g.add(glow);

    // сияние финальной двери
    let halo = null;
    if (isFinal) {
      const haloMat = new THREE.SpriteMaterial({ map: makeGlow(), color: 0xffcf7a, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false });
      halo = new THREE.Sprite(haloMat); halo.position.set(0, frameH * 0.52, 0.06); halo.scale.set(5.4, 5.8, 1); g.add(halo);
    }

    const door = { key: roomCfg.key, room: roomCfg, group: g, hinge, z, side, isFinal,
      stand: side === 'left' ? { x: -1.55, z, yaw: Math.PI / 2 } : side === 'right' ? { x: 1.55, z, yaw: -Math.PI / 2 } : { x: 0, z: -32.6, yaw: 0 } };

    for (const m of [j1, j2, top, leaf, plaque, knob]) {
      m.userData.clickable = { type: 'door', door };
      interactives.push(m);
    }
    scene.add(g);
    doors.push(door);
    return door;
  }

  const sideRooms = cfg.rooms.filter((r) => r.side === 'left' || r.side === 'right');
  sideRooms.forEach((r, i) => buildDoor(r, -4 - i * 4.5, r.side));
  const finalRoom = cfg.rooms.find((r) => r.side === 'final');
  if (finalRoom) buildDoor(finalRoom, -36.28, 'final');

  // ---------------- колокольчики ----------------
  const bells = [];
  function addBell(x, z, phase) {
    const g = new THREE.Group();
    g.position.set(x, H - 0.12, z);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.15, 4), new THREE.MeshBasicMaterial({ color: 0x9a8a6a }));
    str.position.y = -0.58; g.add(str);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.2, 0.3, 12, 1, true),
      new THREE.MeshLambertMaterial({ color: 0xe0b04a, side: THREE.DoubleSide, emissive: 0x3a2a08 }));
    bell.position.y = -1.28; g.add(bell);
    const clap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshLambertMaterial({ color: 0x8a6a2a }));
    clap.position.y = -1.42; g.add(clap);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlow(), color: 0xffd890, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false }));
    gl.position.y = -1.28; gl.scale.setScalar(0.9); g.add(gl);
    const rec = { group: g, phase, swing: 0 };
    for (const m of [str, bell, clap]) {
      m.userData.clickable = { type: 'bell', bell: rec };
      interactives.push(m);
    }
    scene.add(g); bells.push(rec);
    return rec;
  }
  addBell(-1.25, 5.4, 0); addBell(1.3, 1.2, 1.2); addBell(-1.3, -10.9, 2.2); addBell(1.3, -20.6, 3.1);

  // снег в коридоре
  const snow = makeSnow(110, { x: 5.6, y: 4.2, z: 42 }, 0.32);
  snow.position.y = 2.2; snow.position.z = -10; scene.add(snow);

  function update(dt, t) {
    if (garlandMat) garlandMat.opacity = 0.84 + 0.16 * Math.sin(t * 2.3);
    for (const b of bells) b.group.rotation.z = Math.sin(t * 1.05 + b.phase) * 0.045 + (b.swing || 0);
    for (const d of doors) if (d.isFinal && d.group.children) {
      const halo = d.group.children.find((c) => c.isSprite && c.scale.x > 3);
      if (halo) halo.material.opacity = 0.5 + 0.14 * Math.sin(t * 1.6);
    }
    updateSnow(snow, dt, t, camera.position.z, 0.28, 0.05, 0);
  }

  return { scene, camera, interactives, doors, bells, update };
}

// ----------------------------------------------------------------------------
// Фото-комнаты: пять разных атмосфер (Море, Праздники, Наши победы,
// Прогулки и поездки, Тёплые моменты)
// ----------------------------------------------------------------------------
const ROOM_W = 13, ROOM_H = 6.4, Z_BACK = -4.8, Z_FRONT = 6.0;
const CAM_Z = 5.2, CAM_Y = 2.05;

const texLoader = new THREE.TextureLoader();
const photoTexCache = new Map();

/** Загружает текстуру фото (миниатюру) и сообщает её пропорции. */
function getPhotoTex(url, cb) {
  let rec = photoTexCache.get(url);
  if (!rec) {
    rec = { tex: null, aspect: 4 / 3, ready: false, error: false, cbs: [] };
    rec.tex = texLoader.load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      const im = t.image;
      rec.aspect = ((im && (im.naturalWidth || im.width)) || 4) / ((im && (im.naturalHeight || im.height)) || 3) || 1;
      rec.ready = true;
      rec.cbs.forEach((f) => f(rec)); rec.cbs.length = 0;
    }, undefined, () => { rec.ready = true; rec.error = true; rec.cbs.forEach((f) => f(rec)); rec.cbs.length = 0; });
    rec.tex.colorSpace = THREE.SRGBColorSpace;
    photoTexCache.set(url, rec);
  }
  if (rec.ready) cb(rec); else rec.cbs.push(cb);
  return rec.tex;
}

/** Текстура-заглушка (например, для комнаты Снежки, пока нет фото). */
const placeholderCache = new Map();
function placeholderTex(text) {
  if (placeholderCache.has(text)) return placeholderCache.get(text);
  const c = document.createElement('canvas'); c.width = 512; c.height = 384;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 512, 384);
  gr.addColorStop(0, '#2c2350'); gr.addColorStop(1, '#5b3140');
  g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = 'rgba(255,215,150,.55)'; g.lineWidth = 8; g.strokeRect(18, 18, 476, 348);
  g.fillStyle = 'rgba(255,235,200,.9)';
  g.font = '64px "Marck Script", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 200);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  placeholderCache.set(text, t);
  return t;
}

/** Фотография, парящая в воздухе: рамка + свечение + картинка. */
function makePhotoCard(entry, opts = {}) {
  const size = opts.size || 1.55;
  const group = new THREE.Group();
  const glowMat = new THREE.MeshBasicMaterial({
    map: makeGlow(), color: opts.glowColor ?? 0xffd89a, transparent: true,
    opacity: opts.glowOpacity ?? 0.3, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat);
  glow.position.z = -0.02;
  const border = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: opts.frame ?? 0xd9b25f }));
  border.position.z = -0.012;
  let map;
  if (entry.thumb) map = getPhotoTex(entry.thumb, (rec) => applyAspect(rec));
  else map = placeholderTex(entry.caption || 'Снежка');
  const mat = new THREE.MeshBasicMaterial({ map });
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  group.add(glow, border, pic);
  const card = { group, pic, border, glow, glowMat, mat, size, entry };
  pic.scale.set(size * 0.8, size * 0.8, 1);
  border.scale.set(size * 0.88, size * 0.88, 1);
  glow.scale.set(size, size, 1);
  card.w = size * 0.8; card.h = size * 0.8;
  function applyAspect(rec) {
    if (rec.error) { mat.map = placeholderTex(entry.caption || 'Фото'); mat.needsUpdate = true; }
    const a = Math.max(0.5, Math.min(2.2, rec.aspect || 1.33));
    let w, h;
    if (a >= 1) { w = size; h = size / a; } else { h = size; w = size * a; }
    pic.scale.set(w, h, 1);
    border.scale.set(w + 0.12, h + 0.12, 1);
    glow.scale.set(w * 1.85, h * 1.85, 1);
    card.w = w; card.h = h;
  }
  if (entry.thumb) {
    const rec = photoTexCache.get(entry.thumb);
    if (rec && rec.ready) applyAspect(rec);
  }
  group.userData.clickable = { type: 'photo', card };
  return card;
}

function gradientTex(top, mid, bot) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(0.55, mid); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBeamTex() {
  if (TEX._beam) return TEX._beam;
  const c = document.createElement('canvas'); c.width = 16; c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(255,255,255,0)');
  gr.addColorStop(0.7, 'rgba(255,240,200,.55)');
  gr.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 64);
  TEX._beam = new THREE.CanvasTexture(c);
  return TEX._beam;
}

function makeFlameTex() {
  if (TEX._flame) return TEX._flame;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 98, 4, 32, 88, 62);
  gr.addColorStop(0, 'rgba(255,250,210,1)');
  gr.addColorStop(0.3, 'rgba(255,190,70,.9)');
  gr.addColorStop(0.65, 'rgba(255,90,20,.5)');
  gr.addColorStop(1, 'rgba(255,60,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  TEX._flame = new THREE.CanvasTexture(c);
  return TEX._flame;
}

function addSprite(scene, color, scale, opacity, x, y, z) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlow(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.position.set(x, y, z); s.scale.setScalar(scale);
  scene.add(s);
  return s;
}

/** Салют из частиц: вспышка → разлёт → затухание, и так по кругу. */
function makeFireworks(origin, opts = {}) {
  const count = opts.count || 44;
  const radius = opts.radius || 1.6;
  const colors = opts.colors || [0xffd27a, 0xff7a7a, 0x9fe0ff, 0xfff3c4, 0xc7a6ff];
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: opts.size || 0.14, map: makeGlow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat);
  pts.position.set(origin[0], origin[1], origin[2]);
  pts.frustumCulled = false;
  const dirs = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const b = Math.acos(2 * Math.random() - 1);
    dirs.push([Math.sin(b) * Math.cos(a) * radius * (0.45 + Math.random() * 0.55),
      Math.cos(b) * radius * (0.45 + Math.random() * 0.55),
      Math.sin(b) * Math.sin(a) * radius * 0.45]);
  }
  const c = new THREE.Color();
  let t = 0, colorIdx = 0;
  function burst() {
    t = 0; colorIdx++;
    c.set(colors[colorIdx % colors.length]);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    geo.attributes.color.needsUpdate = true;
  }
  burst();
  const period = opts.period || 2.2, life = opts.life || 1.7;
  return {
    points: pts,
    update(dt) {
      t += dt;
      if (t > period) burst();
      const k = Math.min(1, t / life);
      const e = 1 - Math.pow(1 - k, 2.4);
      const fade = k > 0.55 ? Math.max(0, 1 - (k - 0.55) / 0.45) : 1;
      for (let i = 0; i < count; i++) {
        pos[i * 3] = dirs[i][0] * e;
        pos[i * 3 + 1] = dirs[i][1] * e - 0.45 * k * k;
        pos[i * 3 + 2] = dirs[i][2] * e;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 0.95 * fade;
    },
  };
}

/** Снежная ёлка Праздников с гирляндой и звездой. */
function makeFirTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.7, 8), new THREE.MeshBasicMaterial({ color: 0x4a2c14 }));
  trunk.position.y = 0.35; g.add(trunk);
  const green = [0x0e3d24, 0x115a33, 0x0e3d24, 0x146b3e];
  for (let i = 0; i < 4; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.55 - i * 0.33, 1.25, 9), new THREE.MeshBasicMaterial({ color: green[i] }));
    cone.position.y = 1.15 + i * 0.85; g.add(cone);
  }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.26), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
  star.position.y = 4.55; g.add(star);
  const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlow(), color: 0xffd257, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
  sg.position.y = 4.55; sg.scale.setScalar(1.6); g.add(sg);
  const N = 90;
  const posA = new Float32Array(N * 3), colA = new Float32Array(N * 3);
  const cc = new THREE.Color();
  const pal = [0xffd27a, 0xff7b6b, 0x9fe0ff, 0xfff3c4, 0xb6f5a0];
  for (let i = 0; i < N; i++) {
    const k = i / N, a = k * Math.PI * 7, r = (1.5 - k * 1.25) * 1.02 + 0.05;
    posA[i * 3] = Math.cos(a) * r;
    posA[i * 3 + 1] = 1.0 + k * 3.2;
    posA[i * 3 + 2] = Math.sin(a) * r;
    cc.set(pal[i % pal.length]); colA[i * 3] = cc.r; colA[i * 3 + 1] = cc.g; colA[i * 3 + 2] = cc.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posA, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colA, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.17, map: makeGlow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  return g;
}

/** Подарочная коробка с лентой и бантом. */
function makeGiftBox(w, h, d, color, ribbon = 0xffe2a4) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
  box.position.y = h / 2; g.add(box);
  const rMat = new THREE.MeshBasicMaterial({ color: ribbon });
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16 + 0.015, h + 0.03, d + 0.03), rMat); r1.position.y = h / 2; g.add(r1);
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, h + 0.03, d * 0.16 + 0.015), rMat); r2.position.y = h / 2; g.add(r2);
  const bow = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.15, 8, 6), rMat);
  bow.position.y = h + 0.03; bow.scale.y = 0.65; g.add(bow);
  return g;
}

/** Кучка подарков: несколько коробок разного размера, часть друг на друге. */
function makeGiftPile(x, z, opts = {}) {
  const g = new THREE.Group();
  const palette = opts.palette || [0xb3232a, 0x1f6b45, 0x2b4f9e, 0xc8922e, 0x7c3aa0];
  const boxes = opts.boxes || [
    [1.2, 0.8, 0.95, 0, 0, 0, 0, 0],
    [0.85, 0.6, 0.8, 1.2, 0, 0.3, 0.4, 1],
    [0.7, 0.9, 0.7, -1.0, 0, 0.35, -0.3, 2],
    [0.9, 0.55, 0.85, 0.05, 0.8, 0.02, 0.2, 3],
    [0.6, 0.5, 0.6, -0.2, 0.12, -0.75, 0.6, 4],
  ];
  boxes.forEach(([w, h, d, dx, y, dz, ry, ci]) => {
    const b = makeGiftBox(w, h, d, palette[ci % palette.length], 0xffe2a4);
    b.position.set(dx, y, dz);
    b.rotation.y = ry;
    g.add(b);
  });
  g.position.set(x, 0, z);
  return g;
}

/** Люстра с рожками-свечами и тёплым сиянием (подвешивается к потолку). */
function makeChandelier(opts = {}) {
  const s = opts.scale || 1;
  const g = new THREE.Group();
  const gold = new THREE.MeshBasicMaterial({ color: 0xc99a3e });
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 2.2 * s, 6), gold);
  chain.position.y = -1.1 * s; g.add(chain);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 0.9 * s, 8), gold);
  stem.position.y = -2.1 * s; g.add(stem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05 * s, 0.055 * s, 8, 28), gold);
  ring.rotation.x = Math.PI / 2; ring.position.y = -2.45 * s; g.add(ring);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlow(), color: 0xffd08a, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.position.y = -2.35 * s; glow.scale.setScalar(4.2 * s); g.add(glow);
  const bulbs = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const bx = Math.cos(a) * 1.05 * s, bz = Math.sin(a) * 1.05 * s;
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * s, 0.05 * s, 0.24 * s, 6), new THREE.MeshBasicMaterial({ color: 0xfff1d0 }));
    candle.position.set(bx, -2.31 * s, bz); g.add(candle);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.055 * s, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    flame.position.set(bx, -2.15 * s, bz); g.add(flame);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlow(), color: 0xffdc96, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(bx, -2.15 * s, bz); halo.scale.setScalar(0.62 * s); g.add(halo);
    bulbs.push(halo);
  }
  return { group: g, bulbs, glow };
}

/** Тканевая текстура штор с вертикальными складками. */
function makeCurtainTex(a = '#6f2230', b = '#a63a3e') {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  for (let x = 0; x < 128; x++) {
    const k = 0.5 + 0.5 * Math.sin((x / 128) * Math.PI * 8);
    g.fillStyle = k > 0.5 ? b : a;
    g.globalAlpha = 0.72 + 0.28 * k;
    g.fillRect(x, 0, 1, 64);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const THEMES = {
  sea: { bg: 0x03111e, fog: 0x031422, top: '#031b2c', mid: '#0b5068', bot: '#02101c', floor: '#02121f', ceil: '#03121f', frame: 0xbfe9ff, glow: 0x6fe0ff, glowOp: 0.34 },
  holidays: { bg: 0x1a0b07, fog: 0x1d0d08, top: '#1d0c08', mid: '#54260f', bot: '#160a06', floor: '#2c150b', ceil: '#160a06', frame: 0xffd27a, glow: 0xffb454, glowOp: 0.34 },
  wins: { bg: 0x0a0d17, fog: 0x0b0e19, top: '#0b0e19', mid: '#272f47', bot: '#0a0c15', floor: '#1c1628', ceil: '#0a0c14', frame: 0xe2c477, glow: 0xffd894, glowOp: 0.28 },
  trips: { bg: 0x0a1a35, fog: 0x0d1f3e, top: '#0a1a36', mid: '#20406b', bot: '#0b1b38', floor: '#b9cdea', ceil: '#0b1630', frame: 0xd7c39a, glow: 0xcfe8ff, glowOp: 0.24 },
  warm: { bg: 0x1a0b07, fog: 0x1f0f09, top: '#1e0c08', mid: '#5d2a13', bot: '#170a07', floor: '#3b1e13', ceil: '#140a07', frame: 0xf0c27a, glow: 0xffa25a, glowOp: 0.3 },
};

function arcLayout(n) {
  const out = [];
  const R = 4.6;
  for (let i = 0; i < n; i++) {
    const a = n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.95;   // от -56° до +56°
    const rad = R + (i % 2 ? 0.65 : 0);
    out.push({ x: Math.sin(a) * rad, y: i % 2 ? 1.82 : 3.32, z: CAM_Z - Math.cos(a) * rad, ry: -a, size: 1.5, float: 0.07 });
  }
  return out;
}

function trailLayout(n) {
  // Диагональная галерея: пары фото уходят от входа в глубину и расходятся к краям,
  // каждое фото повёрнуто к зрителю — всё видно сразу от входа и недалеко.
  const out = [];
  for (let i = 0; i < n; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const x = side * (0.75 + row * 0.7);
    const z = 2.55 - row * 1.15;
    const y = row % 2 === 0 ? 2.95 : 1.85;
    out.push({ x, y, z, ry: Math.atan2(-x, CAM_Z - z) * 0.85, size: 1.32, float: 0.05, post: false, side });
  }
  return out;
}

export function buildPhotoRoom(room, cfg, entries) {
  const key = room.key;
  const conf = cfg.photoRooms[key] || {};
  const T = THEMES[key] || THEMES.warm;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(T.bg);
  scene.fog = new THREE.Fog(T.fog, 7.5, 26);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 120);
  camera.position.set(0, CAM_Y, CAM_Z);

  const W = ROOM_W, H = ROOM_H, D = Z_FRONT - Z_BACK, zc = (Z_FRONT + Z_BACK) / 2;

  // оболочка комнаты
  const wallMat = new THREE.MeshBasicMaterial({ map: gradientTex(T.top, T.mid, T.bot), fog: true });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: T.floor }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, zc); scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, H / 2, Z_BACK); scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat); left.rotation.y = Math.PI / 2; left.position.set(-W / 2, H / 2, zc); scene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat); right.rotation.y = -Math.PI / 2; right.position.set(W / 2, H / 2, zc); scene.add(right);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); front.rotation.y = Math.PI; front.position.set(0, H / 2, Z_FRONT); scene.add(front);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: T.ceil }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zc); scene.add(ceil);

  const photosGroup = new THREE.Group(); scene.add(photosGroup);
  const interactives = [];
  const cards = [];
  const updaters = [];

  const layout = key === 'trips' ? trailLayout(entries.length) : arcLayout(entries.length);
  entries.forEach((entry, i) => {
    const p = layout[i];
    const card = makePhotoCard(entry, {
      size: p.size, frame: T.frame, glowColor: T.glow, glowOpacity: T.glowOp,
      placeholder: entry.placeholder || null,
    });
    const g = card.group;
    g.position.set(p.x, p.y, p.z);
    g.rotation.y = p.ry;
    photosGroup.add(g);
    cards.push({ card, baseY: p.y, baseX: p.x, baseZ: p.z, phase: i * 1.7, float: p.float, baseRy: p.ry, post: !!p.post });
    interactives.push(card.pic);
  });

  // --- общее для всех: лёгкое парение и параллакс от наклона ---
  updaters.push((dt, t) => {
    for (const c of cards) {
      if (c.float > 0) {
        c.card.group.position.y = c.baseY + Math.sin(t * 0.8 + c.phase) * c.float;
        c.card.group.rotation.z = Math.sin(t * 0.5 + c.phase) * 0.018;
        c.card.group.rotation.x = Math.sin(t * 0.62 + c.phase * 1.3) * 0.012;
      }
    }
  });

  // ====================== атмосфера по ключу комнаты ======================
  let snow = null;
  if (key === 'sea') {
    // мерцающая вода и блики
    const waterTex = TEX.water.clone(); waterTex.needsUpdate = true; waterTex.repeat.set(3, 3);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(14, 12),
      new THREE.MeshBasicMaterial({ map: waterTex, color: 0x9fe8ff, transparent: true, opacity: 0.72 }));
    water.rotation.x = -Math.PI / 2; water.position.set(0, 0.35, 0.4); scene.add(water);
    const glintTex = waterTex.clone(); glintTex.needsUpdate = true; glintTex.repeat.set(4, 4);
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(14, 12),
      new THREE.MeshBasicMaterial({ map: glintTex, color: 0x7fe9ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
    glint.rotation.x = -Math.PI / 2; glint.position.set(0, 0.42, 0.4); scene.add(glint);
    addSprite(scene, 0x66dcff, 9, 0.26, 0, 4.7, -4.4);
    addSprite(scene, 0x66dcff, 6.5, 0.2, -3.2, 4.0, -1.0);
    addSprite(scene, 0x66dcff, 6.5, 0.2, 3.4, 4.0, -1.5);
    const bubbles = makeSnow(26, { x: 10, y: 4.2, z: 9 }, 0.2);
    bubbles.material.uniforms.uTint.value.set(0xbdf3ff);
    bubbles.position.set(0, 2.3, -0.5); scene.add(bubbles);
    updaters.push((dt, t) => {
      waterTex.offset.x = (t * 0.012) % 1; waterTex.offset.y = (t * 0.018) % 1;
      glintTex.offset.x = (-t * 0.022) % 1; glintTex.offset.y = (t * 0.03) % 1;
      updateSnow(bubbles, dt, t, CAM_Z, -0.3, 0.08, 0);
    });
  } else if (key === 'holidays') {
    const tree1 = makeFirTree(); tree1.position.set(-2.75, 0, -2.1); tree1.scale.setScalar(1.0); scene.add(tree1);
    const tree2 = makeFirTree(); tree2.position.set(3.05, 0, -3.4); tree2.scale.setScalar(0.68); scene.add(tree2);
    const fw1 = makeFireworks([3.4, 4.9, -4.2], { radius: 1.5 });
    const fw2 = makeFireworks([-3.9, 4.3, -4.3], { radius: 1.25, period: 2.6, life: 2.0 });
    scene.add(fw1.points, fw2.points);
    addSprite(scene, 0xffb454, 8.5, 0.34, 0, 4.6, -1.4);
    addSprite(scene, 0xffb454, 3, 0.4, 3.4, 5.3, -4.2);

    // ---- интерьер: окно с зимней ночью, гирлянды под потолком, подарки под ёлками ----
    const hWin = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.2), new THREE.MeshBasicMaterial({ map: makeNightWindowTex() }));
    hWin.rotation.y = Math.PI / 2; hWin.position.set(-ROOM_W / 2 + 0.05, 3.55, 0.6); scene.add(hWin);
    const hFr = new THREE.MeshBasicMaterial({ color: 0x3b2214 });
    for (const dz of [-1.25, 0, 1.25]) {
      const vb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.4, 0.1), hFr); vb.position.set(-ROOM_W / 2 + 0.08, 3.55, 0.6 + dz); scene.add(vb);
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 2.7), hFr); hb.position.set(-ROOM_W / 2 + 0.08, 3.55 + dz * 1.05, 0.6); scene.add(hb);
    }
    // гирлянды-дуги под потолком
    const hPal = [0xffd27a, 0xff7b6b, 0x9fe0ff, 0xfff3c4, 0xb6f5a0];
    const hPts = [];
    for (const [hz, hy] of [[-1.6, H - 0.45], [1.2, H - 0.5]]) {
      for (let i = 0; i <= 84; i++) {
        const t = i / 84;
        const hx = -ROOM_W / 2 + t * ROOM_W;
        const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.8;
        hPts.push([hx, hy - sag, hz]);
      }
    }
    const hPos = new Float32Array(hPts.length * 3), hCol = new Float32Array(hPts.length * 3);
    const hc = new THREE.Color();
    hPts.forEach((p, i) => {
      hPos[i * 3] = p[0]; hPos[i * 3 + 1] = p[1]; hPos[i * 3 + 2] = p[2];
      hc.set(hPal[i % hPal.length]); hCol[i * 3] = hc.r; hCol[i * 3 + 1] = hc.g; hCol[i * 3 + 2] = hc.b;
    });
    const hGeo = new THREE.BufferGeometry();
    hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
    hGeo.setAttribute('color', new THREE.BufferAttribute(hCol, 3));
    scene.add(new THREE.Points(hGeo, new THREE.PointsMaterial({ size: 0.18, map: makeGlow(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    // подарки под ёлками
    const gifts1 = makeGiftPile(-2.55, -1.05); scene.add(gifts1);
    const gifts2 = makeGiftPile(3.15, -2.55); gifts2.scale.setScalar(0.82); scene.add(gifts2);

    updaters.push((dt) => { fw1.update(dt); fw2.update(dt); });
  } else if (key === 'wins') {
    // музейный зал: колонны, прожекторы, тёплые блики
    const colMat = new THREE.MeshBasicMaterial({ color: 0x2c3247 });
    const capMat = new THREE.MeshBasicMaterial({ color: 0x8a7647 });
    for (const [cx, cz] of [[-5.6, -3.8], [5.6, -3.8], [-5.6, 2.6], [5.6, 2.6]]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, H, 10), colMat);
      col.position.set(cx, H / 2, cz); scene.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.86), capMat);
      cap.position.set(cx, H - 0.1, cz); scene.add(cap);
      const base = cap.clone(); base.position.y = 0.1; scene.add(base);
    }
    addSprite(scene, 0xffd894, 8, 0.26, 0, 5.2, -3);
    // прожектор над каждой фотографией
    cards.forEach((c) => {
      const h = c.card.h || c.card.size;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(c.card.w * 0.75 + 0.35, 2.5, 12, 1, true),
        new THREE.MeshBasicMaterial({ map: makeBeamTex(), color: 0xffe4ab, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      cone.position.set(0, h / 2 + 1.55, -0.12);
      c.card.group.add(cone);
      c.beam = cone;
    });
    updaters.push((dt, t) => {
      for (const c of cards) if (c.beam) c.beam.material.opacity = 0.26 + 0.05 * Math.sin(t * 1.4 + c.phase);
    });
  } else if (key === 'trips') {
    // снежная тропа и фонарики по бокам; фото стоят диагональной галереей лицом к зрителю
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 10.4), new THREE.MeshBasicMaterial({ color: 0xf2f7ff }));
    path.rotation.x = -Math.PI / 2; path.position.set(0, 0.02, 1.2); scene.add(path);
    const postMat = new THREE.MeshBasicMaterial({ color: 0x4a3524 });
    // фонарики вдоль тропы
    for (const [lx, lz] of [[-2.1, 3.6], [2.1, 3.6], [-2.6, 1.2], [2.6, 1.2], [-3.1, -1.2], [3.1, -1.2]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.7, 6), postMat);
      pole.position.set(lx, 0.85, lz); scene.add(pole);
      addSprite(scene, 0xffd58a, 1.5, 0.85, lx, 1.85, lz);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe4ae }));
      lamp.position.set(lx, 1.85, lz); scene.add(lamp);
    }
    snow = makeSnow(110, { x: 13, y: 6, z: 11 }, 0.26);
    snow.position.set(0, 2.6, -0.5); scene.add(snow);
    addSprite(scene, 0xcfe8ff, 9, 0.22, 0, 4.8, -4.4);
    updaters.push((dt, t) => updateSnow(snow, dt, t, CAM_Z, 0.4, 0.1, 0));
  } else if (key === 'warm') {
    // камин с живым огоньком, плед, кресло
    const rugTex = TEX.plaid.clone(); rugTex.needsUpdate = true; rugTex.repeat.set(5, 3.5);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 3.9), new THREE.MeshBasicMaterial({ map: rugTex }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0.4, 0.02, 0.7); scene.add(rug);

    const brickTex = TEX.brick.clone(); brickTex.needsUpdate = true; brickTex.repeat.set(2, 2);
    const fp = new THREE.Group(); fp.position.set(-2.75, 0, -4.3);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.5, 0.7), new THREE.MeshBasicMaterial({ map: brickTex }));
    body.position.y = 1.25; fp.add(body);
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.6), new THREE.MeshBasicMaterial({ color: 0x3a2414 }));
    mantel.position.set(0, 2.58, 0.05); fp.add(mantel);
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.25), new THREE.MeshBasicMaterial({ color: 0x0a0504 }));
    mouth.position.set(0, 0.72, 0.36); fp.add(mouth);
    const flameMat = new THREE.MeshBasicMaterial({ map: makeFlameTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.1), flameMat);
    flame.position.set(0, 0.85, 0.38); fp.add(flame);
    const flameMat2 = flameMat.clone();
    const flame2 = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), flameMat2);
    flame2.position.set(0.28, 0.78, 0.39); fp.add(flame2);
    const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeGlow(), color: 0xff9040, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    fglow.position.set(0, 0.95, 0.55); fglow.scale.setScalar(3.8); fp.add(fglow);
    scene.add(fp);
    const embers = makeSnow(16, { x: 0.8, y: 1.8, z: 0.2 }, 0.09);
    embers.material.uniforms.uTint.value.set(0xffb040);
    embers.position.set(-2.75, 1.0, -3.85); scene.add(embers);

    // кресло
    const ch = new THREE.Group(); ch.position.set(2.85, 0, -2.7); ch.rotation.y = -0.35;
    const fur = new THREE.MeshBasicMaterial({ color: 0x7a3b22 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.45, 1.25), fur); seat.position.y = 0.42; ch.add(seat);
    const backr = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.0, 0.28), fur); backr.position.set(0, 1.05, -0.55); ch.add(backr);
    for (const ax of [-0.58, 0.58]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.78, 1.25), fur); arm.position.set(ax, 0.8, 0); ch.add(arm);
    }
    const cush = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.12, 0.95), new THREE.MeshBasicMaterial({ color: 0xb3542e }));
    cush.position.set(0, 0.7, 0.05); ch.add(cush);
    scene.add(ch);

    addSprite(scene, 0xffa25a, 9, 0.26, 0.4, 4.8, -1.2);
    addSprite(scene, 0xffc27a, 4, 0.5, 0.3, 2.4, 1.2);

    // люстра под потолком
    const chand = makeChandelier({ scale: 0.8 });
    chand.group.position.set(0, H, 2.1); scene.add(chand.group);

    updaters.push((dt, t) => {
      const fl = 0.85 + Math.sin(t * 8.3) * 0.09 + Math.sin(t * 13.7) * 0.05;
      flame.scale.set(0.9 + Math.sin(t * 6.1) * 0.07, fl, 1);
      flame2.scale.set(0.85 + Math.sin(t * 7.7 + 1) * 0.1, 0.8 + Math.sin(t * 10.3) * 0.1, 1);
      flameMat.opacity = 0.85 + Math.sin(t * 11) * 0.1;
      flameMat2.opacity = 0.75 + Math.sin(t * 9 + 2) * 0.12;
      fglow.material.opacity = 0.48 + Math.sin(t * 8.6) * 0.08;
      fglow.scale.setScalar(3.6 + Math.sin(t * 7.2) * 0.25);
      updateSnow(embers, dt, t, CAM_Z, -0.55, 0.05, 0);
      chand.bulbs.forEach((b, i) => { b.material.opacity = 0.68 + 0.22 * Math.sin(t * 2.1 + i * 1.3); });
      chand.glow.material.opacity = 0.68 + 0.1 * Math.sin(t * 1.7);
    });
  }

  // общий параллакс фотографий от поворота камеры (плавнее, чем «плоская» стена)
  updaters.push((dt, t) => {
    // лёгкое покачивание всей группы добавляется в main через photosGroup-позицию
  });

  function update(dt, t) {
    for (const u of updaters) u(dt, t);
  }

  return { scene, camera, interactives, photosGroup, cards, update, key };
}

// ----------------------------------------------------------------------------
// Особые комнаты: Письма, Снежка, Гостиная (финал)
// ----------------------------------------------------------------------------
function buildShell(scene, W, H, ZF, ZB, T) {
  const D = ZF - ZB, zc = (ZF + ZB) / 2;
  const wallMat = new THREE.MeshBasicMaterial({ map: gradientTex(T.top, T.mid, T.bot), fog: true });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: T.floor }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, zc); scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, H / 2, ZB); scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat); left.rotation.y = Math.PI / 2; left.position.set(-W / 2, H / 2, zc); scene.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat); right.rotation.y = -Math.PI / 2; right.position.set(W / 2, H / 2, zc); scene.add(right);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); front.rotation.y = Math.PI; front.position.set(0, H / 2, ZF); scene.add(front);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ color: T.ceil }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zc); scene.add(ceil);
}

function updateSnowSimple(pts, dt, t, speed) {
  const { area, seeds, mat } = pts.userData;
  if (mat) mat.uniforms.uTime.value = t;
  const pos = pts.geometry.attributes.position.array;
  for (let i = 0; i < pos.length / 3; i++) {
    const s = seeds[i];
    pos[i * 3] += Math.sin(t * 0.8 + s * 6.28) * 0.12 * dt;
    pos[i * 3 + 1] -= speed * (0.5 + s) * dt;
    if (pos[i * 3 + 1] < -area.y / 2) pos[i * 3 + 1] += area.y;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

function makeEnvelopeTexture(name) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 448;
  const g = c.getContext('2d');
  roundRect(g, 10, 10, 620, 428, 28);
  const gr = g.createLinearGradient(0, 0, 0, 448);
  gr.addColorStop(0, '#fdf3dc'); gr.addColorStop(0.6, '#f3e0ba'); gr.addColorStop(1, '#e6cc9c');
  g.fillStyle = gr; g.fill();
  g.lineWidth = 8; g.strokeStyle = 'rgba(200,150,70,.85)'; g.stroke();
  // клапан
  g.strokeStyle = 'rgba(150,100,50,.6)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(18, 18); g.lineTo(320, 214); g.lineTo(622, 18); g.stroke();
  // печать
  g.fillStyle = '#a3271f'; g.beginPath(); g.arc(320, 222, 46, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,200,150,.6)'; g.lineWidth = 4; g.beginPath(); g.arc(320, 222, 33, 0, Math.PI * 2); g.stroke();
  // звёздочка на печати
  g.strokeStyle = '#ffe2b8'; g.lineWidth = 4; g.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2;
    g.beginPath(); g.moveTo(320, 222); g.lineTo(320 + Math.cos(a) * 22, 222 + Math.sin(a) * 22); g.stroke();
  }
  // имя
  g.fillStyle = '#43260f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 108;
  do { g.font = `${fs}px "Marck Script", "Segoe Script", cursive`; fs -= 3; } while (g.measureText(name).width > 520 && fs > 40);
  g.fillText(name, 320, 326);
  g.fillStyle = 'rgba(90,60,30,.78)'; g.font = '30px Rubik, sans-serif';
  g.fillText('лично в руки', 320, 402);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makePawTex() {
  if (TEX._paw) return TEX._paw;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  // подушечка
  g.beginPath(); g.ellipse(64, 82, 26, 21, 0, 0, Math.PI * 2); g.fill();
  // пальчики
  for (const [x, y, rx, ry] of [[30, 52, 11, 14], [52, 34, 11, 15], [78, 34, 11, 15], [100, 52, 11, 14]]) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
  }
  TEX._paw = new THREE.CanvasTexture(c);
  return TEX._paw;
}

function makeCaptionTexture(title, date, event) {
  const W = 512, H = 150;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  // полупрозрачная подложка
  roundRect(g, 8, 8, W - 16, H - 16, 22);
  g.fillStyle = 'rgba(8,10,30,.55)'; g.fill();
  g.strokeStyle = 'rgba(255,207,122,.45)'; g.lineWidth = 2; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffe9c2';
  let fs = 46;
  do { g.font = `${fs}px "Marck Script", cursive`; fs -= 2; } while (g.measureText(title).width > W - 50 && fs > 24);
  g.fillText(title, W / 2, 56);
  const line2 = [date, event].filter(Boolean).join(' · ');
  g.fillStyle = 'rgba(220,225,255,.85)';
  let fs2 = 26;
  do { g.font = `${fs2}px Rubik, sans-serif`; fs2 -= 2; } while (g.measureText(line2).width > W - 50 && fs2 > 14);
  g.fillText(line2, W / 2, 106);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeNightWindowTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 320;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 320);
  gr.addColorStop(0, '#081030'); gr.addColorStop(0.6, '#1b2a68'); gr.addColorStop(1, '#2a3a86');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`;
    g.fillRect(Math.random() * 256, Math.random() * 220, 1.6, 1.6);
  }
  // луна
  const mg = g.createRadialGradient(196, 60, 4, 196, 60, 42);
  mg.addColorStop(0, 'rgba(255,248,220,1)'); mg.addColorStop(0.35, 'rgba(255,240,190,.8)'); mg.addColorStop(1, 'rgba(255,240,190,0)');
  g.fillStyle = mg; g.beginPath(); g.arc(196, 60, 42, 0, Math.PI * 2); g.fill();
  // снежные валы внизу
  g.fillStyle = 'rgba(205,220,250,.35)';
  g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(70, 262, 130, 300); g.quadraticCurveTo(200, 270, 256, 300); g.lineTo(256, 320); g.lineTo(0, 320); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ------------------------------- Письма ------------------------------------
export function buildLetters(cfg) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x150e22);
  scene.fog = new THREE.Fog(0x150e22, 8, 25);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 120);
  camera.position.set(0, CAM_Y, CAM_Z);

  buildShell(scene, ROOM_W, ROOM_H, Z_FRONT, Z_BACK, {
    top: '#1a1128', mid: '#3c2857', bot: '#140d21', floor: '#1c1429', ceil: '#110c1b',
  });

  const letters = cfg.letters || [];
  const n = Math.max(1, letters.length);
  const layout = arcLayout(n);
  const items = [];
  const interactives = [];

  letters.forEach((L, i) => {
    const p = layout[i];
    const grp = new THREE.Group();
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
      map: makeGlow(), color: 0xffcf8a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    glow.scale.set(2.5, 2.15, 1); glow.position.z = -0.03; grp.add(glow);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.08), new THREE.MeshBasicMaterial({ map: makeEnvelopeTexture(L.name), transparent: true }));
    mesh.userData.clickable = { type: 'letter', index: i, group: grp };
    grp.add(mesh);
    grp.position.set(p.x, p.y + 0.15, p.z);
    grp.rotation.y = p.ry;
    scene.add(grp);
    items.push({ grp, baseY: p.y + 0.15, floatAmp: 0.075, phase: i * 1.9, mesh, glow });
    interactives.push(mesh);
  });

  // Раскладка конвертов: на широком экране — прежняя «дуга», а на узком
  // вертикальном (телефон) — компактная сетка в 2 колонки, чтобы все
  // конверты помещались в кадр сразу, без поворота.
  function applyLayout() {
    const a = camera.aspect || 1;
    if (a >= 0.85) {
      items.forEach((it, i) => {
        const p = layout[i];
        it.grp.position.set(p.x, p.y + 0.15, p.z);
        it.grp.rotation.set(0, p.ry, 0);
        it.grp.scale.setScalar(1);
        it.baseY = p.y + 0.15;
        it.floatAmp = 0.075;
      });
      return;
    }
    const cols = 2;
    const rows = Math.ceil(n / cols);
    const dz = 2.7, z = CAM_Z - dz;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * dz;
    const halfW = halfH * a;
    const padTop = halfH * 0.24, padBot = halfH * 0.14; // место под HUD сверху и кнопку «Назад» снизу
    const cellW = (2 * halfW * 0.94) / cols;
    const cellH = ((2 * halfH - padTop - padBot) * 0.94) / rows;
    const s = Math.min(cellW / 1.55, cellH / 1.08);
    const centerY = CAM_Y - (padTop - padBot) / 2;
    items.forEach((it, i) => {
      const row = Math.floor(i / cols);
      const col = i % cols;
      const inRow = Math.min(cols, n - row * cols);
      const x = inRow === 1 ? 0 : (col - (inRow - 1) / 2) * cellW;
      const y = centerY + ((rows - 1) / 2 - row) * cellH;
      it.grp.position.set(x, y, z);
      it.grp.rotation.set(0, 0, 0);
      it.grp.scale.setScalar(s);
      it.baseY = y;
      it.floatAmp = 0.075 * s;
    });
  }
  applyLayout();
  let lastAspect = -1;

  addSprite(scene, 0xc7a6ff, 9, 0.22, 0, 4.8, -4.4);
  addSprite(scene, 0xffcf8a, 6.5, 0.2, 0, 4.0, -1.4);
  const snow = makeSnow(46, { x: 11, y: 5.5, z: 10 }, 0.2);
  snow.material.uniforms.uTint.value.set(0xf2e6ff);
  snow.position.set(0, 2.6, -0.5); scene.add(snow);

  function update(dt, t) {
    const a = camera.aspect || 1;
    if (Math.abs(a - lastAspect) > 0.01) { lastAspect = a; applyLayout(); }
    items.forEach((it) => {
      it.grp.position.y = it.baseY + Math.sin(t * 0.8 + it.phase) * it.floatAmp;
      it.grp.rotation.z = Math.sin(t * 0.55 + it.phase) * 0.02;
      it.glow.material.opacity = 0.4 + Math.sin(t * 1.4 + it.phase) * 0.12;
    });
    updateSnow(snow, dt, t, CAM_Z, 0.22, 0.05, 0);
  }

  return { scene, camera, interactives, items, update };
}

// ------------------------------- Снежка ------------------------------------
export function buildCat(cfg, entries) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x241622);
  scene.fog = new THREE.Fog(0x241622, 8, 26);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 120);
  camera.position.set(0, CAM_Y, CAM_Z);

  buildShell(scene, ROOM_W, ROOM_H, Z_FRONT, Z_BACK, {
    top: '#2b1828', mid: '#6e3646', bot: '#22131f', floor: '#4b2c39', ceil: '#241522',
  });

  // когтеточка-комплекс — слева у входа, чтобы её было видно сразу, как повернёшься налево
  const post = new THREE.Group(); post.position.set(-2.9, 0, 2.35); post.rotation.y = 0.6; post.scale.setScalar(0.86);
  const postWood = new THREE.MeshBasicMaterial({ color: 0xdcc7a8 });
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.0), postWood); pBase.position.y = 0.07; post.add(pBase);
  // верёвка на столбе
  const rc = document.createElement('canvas'); rc.width = 64; rc.height = 64;
  {
    const g = rc.getContext('2d'); g.fillStyle = '#c9a46e'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = 'rgba(90,60,25,.75)'; g.lineWidth = 6;
    for (let k = -64; k < 64; k += 14) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 64, 64); g.stroke(); }
  }
  const ropeTex = new THREE.CanvasTexture(rc); ropeTex.wrapS = ropeTex.wrapT = THREE.RepeatWrapping; ropeTex.repeat.set(3, 9);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 2.5, 12), new THREE.MeshBasicMaterial({ map: ropeTex }));
  column.position.y = 1.39; post.add(column);
  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.86), postWood); platform.position.y = 2.68; post.add(platform);
  // мягкий лежак на верхней площадке
  const topPad = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8), new THREE.MeshBasicMaterial({ color: 0xe79aa8 }));
  topPad.scale.set(1.15, 0.34, 1.05); topPad.position.y = 2.79; post.add(topPad);
  const sidePl = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), postWood); sidePl.position.set(0.62, 1.72, 0.1); post.add(sidePl);
  // подвесной шарик
  const ballPivot = new THREE.Group(); ballPivot.position.set(0.7, 2.6, 0.2);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 4), new THREE.MeshBasicMaterial({ color: 0x9a8a6a }));
  line.position.y = -0.275; ballPivot.add(line);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  ball.position.y = -0.62; ballPivot.add(ball);
  post.add(ballPivot);
  scene.add(post);

  // лежанка-корзинка рядом с когтеточкой
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.5, 0.18, 18), new THREE.MeshBasicMaterial({ color: 0x7a4b6b }));
  bed.position.set(-1.65, 0.1, 1.15); scene.add(bed);
  const bedIn = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.43, 0.14, 18), new THREE.MeshBasicMaterial({ color: 0xf0c8a2 }));
  bedIn.position.set(-1.65, 0.17, 1.15); scene.add(bedIn);

  // подушки
  const pillowGeo = new THREE.SphereGeometry(0.5, 12, 10);
  for (const [x, y, z, color, s, rot] of [
    [-2.6, 0.24, -1.5, 0xe79aa8, 1.25, 0.4], [-1.6, 0.26, -2.6, 0xf0c8a2, 1.35, -0.5],
    [0.9, 0.22, -1.2, 0xc9a7e0, 1.15, 0.9], [2.2, 0.24, -0.7, 0x9fd4c7, 1.05, -0.2],
  ]) {
    const pil = new THREE.Mesh(pillowGeo, new THREE.MeshBasicMaterial({ color }));
    pil.scale.set(1.25 * s, 0.42 * s, 0.95 * s);
    pil.position.set(x, y, z); pil.rotation.y = rot; scene.add(pil);
  }

  // светящиеся следы лапок, ведущие к когтеточке у входа слева
  const pawPath = [[2.5, 3.2], [1.7, 3.0], [0.8, 2.85], [-0.2, 2.75], [-1.1, 2.7], [-2.1, 2.5]];
  const paws = [];
  pawPath.forEach(([px, pz], i) => {
    const mat = new THREE.MeshBasicMaterial({ map: makePawTex(), color: 0xffd9b0, transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), mat);
    const prev = i ? pawPath[i - 1] : [2.5, 3.1];
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(px - prev[0], pz - prev[1]) + Math.PI);
    m.position.set(px, 0.03, pz);
    scene.add(m); paws.push(m);
  });

  // фотографии Снежки
  const photosGroup = new THREE.Group(); scene.add(photosGroup);
  const cards = [];
  const interactives = [];
  const layout = arcLayout(Math.max(1, entries.length));
  entries.forEach((entry, i) => {
    const p = layout[i];
    const card = makePhotoCard(entry, { size: p.size, frame: 0xffd9c2, glowColor: 0xffc0a8, glowOpacity: 0.34 });
    card.group.position.set(p.x, p.y, p.z);
    card.group.rotation.y = p.ry;
    photosGroup.add(card.group);
    cards.push({ card, baseY: p.y, phase: i * 1.7 });
    interactives.push(card.pic);
  });

  addSprite(scene, 0xffc0a8, 9, 0.24, 0, 4.7, -2.6);
  addSprite(scene, 0xffd9e6, 6, 0.2, -3.2, 4.1, -1.4);
  addSprite(scene, 0xffd9e6, 6, 0.2, 3.2, 4.1, -1.6);

  function update(dt, t) {
    for (const c of cards) {
      c.card.group.position.y = c.baseY + Math.sin(t * 0.8 + c.phase) * 0.07;
      c.card.group.rotation.z = Math.sin(t * 0.5 + c.phase) * 0.02;
    }
    paws.forEach((m, i) => {
      const v = Math.max(0, Math.sin(t * 1.3 - i * 0.55));
      m.material.opacity = 0.1 + 0.85 * Math.pow(v, 4);
    });
    ballPivot.rotation.z = Math.sin(t * 1.5) * 0.32;
    ballPivot.rotation.x = Math.sin(t * 1.1 + 1) * 0.12;
  }

  return { scene, camera, interactives, photosGroup, cards, update, key: 'snowflake' };
}

// ------------------------------- Гостиная ----------------------------------
export function buildLiving(cfg, mainEntry, ringItems) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x170f24);
  scene.fog = new THREE.FogExp2(0x170f24, 0.008);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 160);
  camera.position.set(0, 2.7, 4.9); // камера ближе к стене с фото — их проще рассмотреть

  const W = 18, H = 8.4, ZF = 8.8, ZB = -8.8;
  buildShell(scene, W, H, ZF, ZB, {
    top: '#1c1026', mid: '#45283c', bot: '#180f20', floor: '#3a2231', ceil: '#170f22',
  });

  // окна с ночным небом, снегом и салютом за стеклом
  const winTex = makeNightWindowTex();
  const frameMat = new THREE.MeshBasicMaterial({ color: 0x241610 });
  const snowSystems = [];
  const fireworks = [];
  const curTex = makeCurtainTex(); curTex.repeat.set(2, 1);
  const curMat = new THREE.MeshBasicMaterial({ map: curTex, side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    for (const wz of [-2.8, -6.4]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.8), new THREE.MeshBasicMaterial({ map: winTex }));
      win.position.set(side * 8.95, 4.25, wz);
      win.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(win);
      // переплёт
      for (const off of [-0.9, 0, 0.9]) {
        const vb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.9, 0.09), frameMat);
        vb.position.set(side * 8.9, 4.25, wz + off); scene.add(vb);
        const hb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 3.3), frameMat);
        hb.position.set(side * 8.9, 4.25 + off * 1.35, wz); scene.add(hb);
      }
      // шторки по бокам окна и ламбрекен сверху
      for (const dz of [-2.1, 2.1]) {
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 5.4), curMat);
        panel.position.set(side * 8.86, 3.95, wz + dz);
        panel.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(panel);
      }
      const pelmet = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.85), curMat);
      pelmet.position.set(side * 8.84, 6.6, wz);
      pelmet.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(pelmet);
      const sn = makeSnow(24, { x: 0.2, y: 3.4, z: 2.9 }, 0.11);
      sn.position.set(side * 8.82, 4.25, wz);
      scene.add(sn); snowSystems.push(sn);
    }
    // салют за окнами
    const fw = makeFireworks([side * 8.8, 5.4, side === -1 ? -2.8 : -6.4], { radius: 1.35, count: 30, size: 0.11, period: 2.4 });
    scene.add(fw.points); fireworks.push(fw);
  }

  // ковёр
  const rugTex = TEX.plaid.clone(); rugTex.needsUpdate = true; rugTex.repeat.set(7, 4);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 5.6), new THREE.MeshBasicMaterial({ map: rugTex }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.02, 0.7); scene.add(rug);

  // диванчик ближе к зрителю (ниже подписи под главным фото, ничего не перекрывает)
  const sofa = new THREE.Group(); sofa.position.set(0, 0, -2.4);
  const sofaMat = new THREE.MeshBasicMaterial({ color: 0x6f2b3a });
  const cushMat = new THREE.MeshBasicMaterial({ color: 0xa64a58 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.75, 1.6), sofaMat); base.position.y = 0.55; sofa.add(base);
  const backr = new THREE.Mesh(new THREE.BoxGeometry(4.7, 1.0, 0.35), sofaMat); backr.position.set(0, 1.15, -0.72); sofa.add(backr);
  for (const ax of [-2.5, 2.5]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.05, 1.6), sofaMat); arm.position.set(ax, 1.0, 0); sofa.add(arm);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.3), new THREE.MeshBasicMaterial({ color: 0x2e1a12 })); leg.position.set(ax * 0.8, 0.09, 0.5); sofa.add(leg);
  }
  for (const cx of [-1.45, 0, 1.45]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.25), cushMat); c.position.set(cx, 0.99, 0.05); sofa.add(c);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.22), cushMat); b.position.set(cx, 1.32, -0.52); sofa.add(b);
  }
  scene.add(sofa);

  // главное фото над диваном
  const interactives = [];
  const mainCard = makePhotoCard(mainEntry, { size: 4.4, frame: 0xffd27a, glowColor: 0xffd89a, glowOpacity: 0.42 });
  mainCard.group.position.set(0, 4.85, -8.3);
  scene.add(mainCard.group);
  interactives.push(mainCard.pic);
  const capTex = (() => {
    const c = document.createElement('canvas'); c.width = 640; c.height = 96;
    const g = c.getContext('2d');
    const text = cfg.livingCaption || '';
    // подбираем кегль, чтобы подпись целиком поместилась в текстуру
    let fs = 58;
    g.font = fs + 'px "Marck Script", cursive';
    while (g.measureText(text).width > 600 && fs > 22) { fs -= 2; g.font = fs + 'px "Marck Script", cursive'; }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillText(text, 322, 51);
    g.fillStyle = '#ffe9c2'; g.fillText(text, 320, 48);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const mainCap = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.75), new THREE.MeshBasicMaterial({ map: capTex, transparent: true }));
  mainCap.position.set(0, 2.25, -8.25); scene.add(mainCap);

  // кольцо остальных семейных фото — крупнее и чуть ближе к зрителю
  const ring = [];
  const n = Math.max(1, ringItems.length);
  ringItems.forEach((item, i) => {
    const theta = -Math.PI / 2 + (i + 0.5) * (Math.PI * 2 / n);
    // кольцо шире главного фото, чтобы кадры не перекрывали друг друга
    const x = Math.cos(theta) * 7.3;
    const y = 5.05 + Math.sin(theta) * 2.15;
    const z = -7.0;
    const card = makePhotoCard(item.entry, { size: 2.1, frame: 0xffd27a, glowColor: 0xffd89a, glowOpacity: 0.3 });
    const grp = card.group;
    grp.position.set(x, y, z);
    // слегка поворачиваем к центру
    grp.rotation.y = -x * 0.02;
    scene.add(grp);
    const capt = makeCaptionTexture(item.title || '', item.date || '', item.event || '');
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.78), new THREE.MeshBasicMaterial({ map: capt, transparent: true, opacity: 0.9 }));
    cap.position.set(0, -(card.h || 1.2) / 2 - 0.55, 0.02);
    grp.add(cap);
    interactives.push(card.pic);
    ring.push({ card, grp, cap, baseY: y, baseX: x, phase: i * 1.4, x });
  });

  // ёлка слева, гора подарков справа, люстра под потолком
  const livingTree = makeFirTree();
  livingTree.position.set(-5.3, 0, -4.4); livingTree.scale.setScalar(1.12); scene.add(livingTree);
  const livingGifts1 = makeGiftPile(5.0, -3.7); livingGifts1.scale.setScalar(1.35); scene.add(livingGifts1);
  const livingGifts2 = makeGiftPile(6.5, -1.9); livingGifts2.scale.setScalar(1.0); livingGifts2.rotation.y = -0.5; scene.add(livingGifts2);
  const livingChand = makeChandelier({ scale: 1.2 });
  livingChand.group.position.set(0, H, -1.4); scene.add(livingChand.group);

  addSprite(scene, 0xffcf8a, 12, 0.25, 0, 7.7, 0);
  addSprite(scene, 0x9fb8ff, 6, 0.18, -8.2, 4.5, -4.6);
  addSprite(scene, 0x9fb8ff, 6, 0.18, 8.2, 4.5, -4.6);

  function update(dt, t) {
    mainCard.group.position.y = 4.85 + Math.sin(t * 0.6) * 0.04;
    ring.forEach((r) => {
      r.grp.position.y = r.baseY + Math.sin(t * 0.8 + r.phase) * 0.06;
      r.grp.rotation.z = Math.sin(t * 0.5 + r.phase) * 0.015;
      // высота карточки уточняется после загрузки миниатюры — подпись держим строго под кадром
      r.cap.position.y = -(r.card.h || 1.2) / 2 - 0.55;
    });
    for (const s of snowSystems) updateSnowSimple(s, dt, t, 0.5);
    for (const fw of fireworks) fw.update(dt);
    livingChand.bulbs.forEach((b, i) => { b.material.opacity = 0.68 + 0.22 * Math.sin(t * 2.1 + i * 1.3); });
    livingChand.glow.material.opacity = 0.68 + 0.1 * Math.sin(t * 1.7);
  }

  // «путешествие во времени»: фото подсвечиваются по порядку от старых к новым
  function startSequence(onPulse) {
    if (!window.gsap) return;
    ring.forEach((r, i) => {
      const d = 0.7 + i * 0.9;
      window.gsap.to(r.grp.scale, { x: 1.14, y: 1.14, z: 1.14, duration: 0.34, yoyo: true, repeat: 1, delay: d, ease: 'power2.out' });
      window.gsap.fromTo(r.card.glow.material, { opacity: 0.3 }, { opacity: 0.95, duration: 0.5, delay: d, yoyo: true, repeat: 1, ease: 'sine.inOut' });
      window.gsap.fromTo(r.card.glowMat ? r.card.glowMat : r.card.glow.material, { opacity: 0.3 }, { opacity: 0.95, duration: 0.5, delay: d, yoyo: true, repeat: 1, ease: 'sine.inOut' });
      window.gsap.fromTo(r.cap.material, { opacity: 0.55 }, { opacity: 1, duration: 0.5, delay: d, yoyo: true, repeat: 1 });
      if (onPulse) window.setTimeout(onPulse, (d * 1000) | 0);
    });
  }

  return { scene, camera, interactives, cards: ring.map((r) => ({ card: r.card })), photosGroup: null, basePos: { x: 0, y: 2.7, z: 4.9 }, update, startSequence, key: 'living' };
}
