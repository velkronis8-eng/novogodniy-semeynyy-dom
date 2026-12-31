// js/main.js — «Новогодний семейный дом»: точка входа, управление, интерфейс.
// Сцены и текстуры — в scenes.js, звук — в audio.js, весь контент — в config.js.

import * as THREE from 'three';
import { SoundManager } from './audio.js';
import * as World from './scenes.js';

const cfg = window.HOUSE_CONFIG;
const $ = (sel) => document.querySelector(sel);
const canvas = $('#scene');
const sound = new SoundManager(cfg.sounds);

const ALL_ROOMS = (cfg.rooms || []).filter((r) => r.side !== 'final').map((r) => r.key);
const EXPLORE_ROOMS = ALL_ROOMS.slice(); // 7 комнат, которые надо пройти до курантов

const state = {
  stageName: 'intro',
  stage: null,
  roomCfg: null,
  roomKey: null,
  visited: new Set(),
  yaw: 0, pitch: 0, targetYaw: 0, targetPitch: 0,
  posZ: 8.6, velZ: 0, walking: 0, lastWheel: 0,
  bobPhase: 0, bobAmp: 0,
  busy: false,
  soundOn: true,
  flying: null,
  introFlight: null,
  chimesPlayed: false,
  songPlayed: false,   // песня уже звучала хотя бы раз
  songOn: false,       // песня звучит прямо сейчас (идут слова на экране)
  songFallbackStart: 0,
  finalTimers: [],     // таймеры финального показа (куранты → песня)
  pointer: { down: false, id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0, moved: 0, axis: null, swiped: false },
  stepLeft: 0, // сколько метров ещё догулять после свайпа вверх/вниз (минимум один шаг)
  swipeWalk: false, // шаг начат свайпом (а не клавиатурой)
  lastT: performance.now(),
};

let renderer = null;
const stages = { intro: null, corridor: null, rooms: {} };

// ---------------------------------------------------------------------------
// Контент: фото из config.js
// ---------------------------------------------------------------------------
function photosFor(dir) {
  const list = (cfg.photos && cfg.photos[dir]) || [];
  return list.map((p) => ({
    num: p.num,
    file: p.file,
    caption: p.caption,
    full: encodeURI(dir + '/' + p.file),
    thumb: encodeURI('thumbs/' + dir + '/' + p.file),
  }));
}

function heroEntries(room) {
  const all = photosFor(room.dir);
  const byNum = new Map(all.map((p) => [p.num, p]));
  const conf = (cfg.photoRooms && cfg.photoRooms[room.key]) || {};
  const picked = (conf.hero || []).map((n) => byNum.get(n)).filter(Boolean);
  return picked.length ? picked : all.slice(0, 8);
}

function catEntries() {
  const all = photosFor('Снежка');
  const byNum = new Map(all.map((p) => [p.num, p]));
  const hero = (cfg.catHero || []).map((n) => byNum.get(n)).filter(Boolean);
  if (hero.length) return hero;
  // запасной вариант: если фото кошки ещё не загружены — красивые заглушки
  return Array.from({ length: 6 }, (_, i) => ({ num: -(i + 1), caption: 'Снежка', thumb: null, full: null }));
}

function livingData() {
  const all = photosFor('Гостиная');
  const byNum = new Map(all.map((p) => [p.num, p]));
  const mainNum = cfg.livingMain || (all[0] && all[0].num) || 1;
  const mainEntry = byNum.get(mainNum) || all[0] || { num: 0, caption: 'Гостиная', thumb: null, full: null };
  let ring = (cfg.livingRing || []).filter((r) => r.num !== mainNum).map((r) => {
    const e = byNum.get(r.num);
    return e ? { entry: e, title: r.title || e.caption, date: r.date || '', event: r.event || '' } : null;
  }).filter(Boolean);
  if (!ring.length) {
    all.filter((e) => e !== mainEntry).forEach((e) => ring.push({ entry: e, title: e.caption, date: '', event: '' }));
  }
  return { mainEntry, ring };
}

// ---------------------------------------------------------------------------
// Построение сцен (ленивое, с кэшем)
// ---------------------------------------------------------------------------
function buildStageFor(room) {
  if (room.kind === 'photo') return World.buildPhotoRoom(room, cfg, heroEntries(room));
  if (room.kind === 'letters') return World.buildLetters(cfg);
  if (room.kind === 'cat') return World.buildCat(cfg, catEntries());
  if (room.kind === 'final') {
    const { mainEntry, ring } = livingData();
    return World.buildLiving(cfg, mainEntry, ring);
  }
  throw new Error('Неизвестный тип комнаты: ' + room.kind);
}

function getCorridor() {
  if (!stages.corridor) {
    const c = World.buildCorridor(cfg);
    c.bounds = { minZ: -33.2, maxZ: 9.4 };
    c.camera.rotation.order = 'YXZ';
    stages.corridor = c;
  }
  return stages.corridor;
}

function getRoomStage(room) {
  let st = stages.rooms[room.key];
  if (!st) {
    st = buildStageFor(room);
    if (st.camera) {
      st.camera.rotation.order = 'YXZ';
      st.basePos = st.camera.position.clone();
    }
    stages.rooms[room.key] = st;
  }
  return st;
}

// ---------------------------------------------------------------------------
// Служебное: вспышка, тост, модалки, посещённые комнаты
// ---------------------------------------------------------------------------
let flashTween = null;
function flashTo(opacity, duration, onComplete) {
  const el = $('#flash');
  if (!window.gsap) { el.style.opacity = String(opacity); if (onComplete) onComplete(); return; }
  if (flashTween) flashTween.kill();
  flashTween = window.gsap.to(el, { opacity, duration, ease: opacity > 0 ? 'power1.in' : 'power1.out', onComplete });
}

let toastTimer = 0;
function showToast(text, ms = 2800) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function hideToast() {
  clearTimeout(toastTimer);
  const el = $('#toast');
  if (el) el.classList.remove('show');
}

// ---------------------------------------------------------------------------
// Песня в финале: слова на экране + подсветка текущей строки
// ---------------------------------------------------------------------------
function inLiving() { return state.roomKey === 'living' && state.stageName === 'final'; }

function clearFinalTimers() {
  (state.finalTimers || []).forEach((id) => clearTimeout(id));
  state.finalTimers = [];
}
function later(fn, ms) {
  const id = setTimeout(fn, ms);
  state.finalTimers.push(id);
  return id;
}

function buildSongOverlay() {
  const s = cfg.song || {};
  const title = $('#song-title');
  if (title) title.textContent = s.title || '';
  const box = $('#song-lines');
  if (box) {
    box.innerHTML = '';
    (s.lines || []).forEach((ln) => {
      const p = document.createElement('p');
      p.textContent = ln;
      box.appendChild(p);
    });
  }
  // если для записи не заданы тайминги строк — показываем слова целиком, без подсветки
  const overlay = $('#song-overlay');
  if (overlay) overlay.classList.toggle('no-sync', !(s.timings && s.timings.length));
  const again = $('#song-again');
  if (again) again.textContent = '↻ ' + (cfg.ui.songAgain || 'Спеть ещё раз');
  const stop = $('#song-stop');
  if (stop) stop.setAttribute('aria-label', cfg.ui.songStop || 'Выключить песню');
}

function highlightSongLine(tSec) {
  const s = cfg.song || {};
  const box = $('#song-lines');
  if (!box) return;
  const timings = s.timings || [];
  const lines = box.children;
  if (!timings.length) {
    // статичный режим: все строки равноправны, ничего не подсвечиваем
    for (let i = 0; i < lines.length; i++) lines[i].classList.remove('active');
    return;
  }
  let cur = -1;
  for (let i = 0; i < timings.length; i++) {
    if (tSec + 0.12 >= timings[i]) cur = i;
  }
  for (let i = 0; i < lines.length; i++) lines[i].classList.toggle('active', i === cur);
}

/** Запустить песню со словами в гостиной. */
function startSong() {
  if (!inLiving()) return;
  const s = cfg.song || {};
  if (!s.lines || !s.lines.length) return;
  buildSongOverlay();
  state.songOn = true;
  state.songPlayed = true;
  state.songFallbackStart = performance.now();
  const overlay = $('#song-overlay');
  const again = $('#song-again');
  if (again) again.classList.add('hidden');
  if (overlay) {
    overlay.classList.remove('hidden');
    requestAnimationFrame(() => overlay.classList.add('show'));
  }
  sound.setAmbience('song');
  highlightSongLine(0);
  sound.playSong(() => {
    // песня доиграла: оставляем слова на экране и показываем «Спеть ещё раз»
    state.songOn = false;
    sound.setAmbience(inLiving() ? 'living' : 'corridor');
    const box = $('#song-lines');
    if (box) [...box.children].forEach((el) => el.classList.remove('active'));
    const btn = $('#song-again');
    if (btn) btn.classList.remove('hidden');
  });
}

function songOverlayVisible() {
  const o = $('#song-overlay');
  return !!o && !o.classList.contains('hidden');
}

/** Остановить песню и убрать слова с экрана. */
function stopSong() {
  state.songOn = false;
  sound.stopSong();
  sound.setAmbience(state.stageName === 'corridor' ? 'corridor' : inLiving() ? 'living' : 'room');
  const overlay = $('#song-overlay');
  if (overlay) {
    overlay.classList.remove('show');
    overlay.classList.add('hidden');
  }
  const box = $('#song-lines');
  if (box) [...box.children].forEach((el) => el.classList.remove('active'));
}

/** Финальный показ: куранты → «Ура!» → песня (только когда пройдены все комнаты). */
function playFinalShow() {
  clearFinalTimers();
  if (!inLiving()) return;
  if (!allExplored()) {
    showToast(cfg.ui.finalHint || 'Пройдите все комнаты — и в гостиной зазвенят куранты.', 3000);
    return;
  }
  if (!state.chimesPlayed) {
    later(() => {
      if (!inLiving()) return;
      state.chimesPlayed = true;
      sound.playChimes();
      showToast(cfg.ui.finalToast || 'Ура! С Новым годом!', 4200);
      // куранты звучат около 7 секунд — затем начинается песня
      later(() => { if (inLiving()) startSong(); }, 6700);
    }, 1400);
  } else if (!state.songPlayed) {
    later(() => { if (inLiving()) startSong(); }, 900);
  }
}

function loadVisited() {
  try {
    const raw = localStorage.getItem(cfg.storageKey || 'ny-house-v1');
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) arr.forEach((k) => { if (ALL_ROOMS.includes(k)) state.visited.add(k); });
    }
  } catch (e) { /* приватный режим — просто без сохранения */ }
}
function saveVisited() {
  try { localStorage.setItem(cfg.storageKey || 'ny-house-v1', JSON.stringify([...state.visited])); } catch (e) {}
}
function visitedCount() { return EXPLORE_ROOMS.filter((k) => state.visited.has(k)).length; }
function allExplored() { return EXPLORE_ROOMS.every((k) => state.visited.has(k)); }

// ---------------------------------------------------------------------------
// Интерфейс
// ---------------------------------------------------------------------------
function updateSoundBtn() {
  const b = $('#btn-sound');
  if (!b) return;
  b.textContent = state.soundOn ? '🔊 Звук' : '🔇 Без звука';
  b.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
}

function updateHud() {
  const hud = $('#hud');
  const sn = state.stageName;
  hud.classList.toggle('hidden', sn === 'intro');
  const titleEl = $('#hud-room');
  const prog = $('#hud-progress');
  const btnBack = $('#btn-back');
  const btnAll = $('#btn-all');
  const hint = $('#corridor-hint');

  if (sn === 'corridor') {
    titleEl.textContent = 'Коридор';
    prog.textContent = 'Пройдено комнат: ' + visitedCount() + '/' + EXPLORE_ROOMS.length;
    btnBack.classList.add('hidden');
    btnAll.classList.add('hidden');
    hint.classList.remove('hidden');
  } else if (sn === 'room') {
    const room = state.roomCfg;
    titleEl.textContent = room ? room.title : '';
    prog.textContent = 'Пройдено комнат: ' + visitedCount() + '/' + EXPLORE_ROOMS.length;
    btnBack.classList.remove('hidden');
    btnAll.classList.remove('hidden');
    hint.classList.add('hidden');
  } else if (sn === 'letters' || sn === 'cat' || sn === 'final') {
    const room = state.roomCfg;
    titleEl.textContent = room ? room.title : '';
    prog.textContent = 'Пройдено комнат: ' + visitedCount() + '/' + EXPLORE_ROOMS.length;
    btnBack.classList.remove('hidden');
    btnAll.classList.add('hidden');
    hint.classList.add('hidden');
  }
}

function openPhoto(entry) {
  if (!entry) return;
  hideToast();
  const m = $('#photo-modal');
  const img = $('#photo-big');
  img.src = entry.full || entry.thumb || '';
  img.alt = '';
  // Под фото — только сама фотография, без подписей
  const cap = $('#photo-caption');
  if (cap) { cap.textContent = ''; cap.classList.add('empty'); }
  m.classList.remove('hidden');
  if (window.gsap) window.gsap.fromTo(m, { opacity: 0 }, { opacity: 1, duration: 0.22 });
}

function openGallery() {
  const room = state.roomCfg;
  if (!room || !room.dir) return;
  hideToast();
  const all = photosFor(room.dir);
  const grid = $('#gallery-grid');
  grid.innerHTML = '';
  $('#gallery-title').textContent = (cfg.ui.allPhotosTitle || 'Все фото') + ' — ' + room.title;
  all.forEach((p) => {
    // в сетке «Все фото» — только сами фотографии, без подписей под ними
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'gallery-item';
    b.setAttribute('aria-label', 'Открыть фото');
    const img = document.createElement('img');
    img.loading = 'lazy'; img.src = p.thumb; img.alt = '';
    b.append(img);
    b.addEventListener('click', () => openPhoto(p));
    grid.appendChild(b);
  });
  const m = $('#gallery-modal');
  m.classList.remove('hidden');
  if (window.gsap) window.gsap.fromTo(m, { opacity: 0 }, { opacity: 1, duration: 0.22 });
}

function openLetter(index) {
  const L = (cfg.letters || [])[index];
  if (!L) return;
  hideToast();
  const m = $('#letter-modal');
  $('#letter-to').textContent = L.name;
  const lines = $('#letter-lines');
  lines.innerHTML = '';
  (L.lines || []).forEach((ln) => {
    const p = document.createElement('p');
    p.textContent = ln;
    lines.appendChild(p);
  });
  m.classList.remove('hidden');
  sound.play('magic', 0.45);
  if (window.gsap) {
    window.gsap.fromTo('.letter-paper', { scale: 0.85, opacity: 0, rotation: -1.5 }, { scale: 1, opacity: 1, rotation: 0, duration: 0.45, ease: 'back.out(1.4)' });
    window.gsap.fromTo('#letter-lines p', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.55, stagger: 0.36, delay: 0.3, ease: 'power1.out' });
  } else {
    lines.querySelectorAll('p').forEach((p) => { p.style.opacity = 1; });
  }
}

function closeModal(id) {
  const m = $('#' + id);
  if (!m || m.classList.contains('hidden')) return;
  m.classList.add('hidden');
  if (id === 'photo-modal') { $('#photo-big').removeAttribute('src'); }
}

function closeTopModal() {
  if (!$('#photo-modal').classList.contains('hidden')) return closeModal('photo-modal');
  if (!$('#letter-modal').classList.contains('hidden')) return closeModal('letter-modal');
  if (!$('#gallery-modal').classList.contains('hidden')) return closeModal('gallery-modal');
}

function closeAllModals() { ['photo-modal', 'gallery-modal', 'letter-modal'].forEach(closeModal); }

// ---------------------------------------------------------------------------
// Переходы между сценами
// ---------------------------------------------------------------------------
function resetLook() {
  state.yaw = state.targetYaw = 0;
  state.pitch = state.targetPitch = 0;
}

function ambienceFor(room) {
  if (!room) return 'corridor';
  if (room.key === 'sea') return 'sea';
  if (room.key === 'warm') return 'warm';
  if (room.key === 'snowflake') return 'snowflake';
  if (room.key === 'living') return 'living';
  return 'room';
}

function enterCorridor(opts = {}) {
  clearFinalTimers();
  if (state.songOn || songOverlayVisible()) stopSong();
  const corridor = getCorridor();
  fitStage(corridor);
  state.stage = corridor;
  state.stageName = 'corridor';
  state.roomCfg = null;
  state.roomKey = null;
  corridor.doors.forEach((d) => { d.hinge.rotation.y = 0; });
  if (typeof opts.z === 'number') state.posZ = opts.z;
  state.posZ = THREE.MathUtils.clamp(state.posZ, corridor.bounds.minZ, corridor.bounds.maxZ);
  state.velZ = 0; state.walking = 0; state.stepLeft = 0; state.swipeWalk = false; state.flying = null;
  sound.stopSteps(0.06);
  resetLook();
  sound.setAmbience('corridor');
  updateHud();
}

function enterRoom(room) {
  clearFinalTimers();
  if (state.songOn || songOverlayVisible()) stopSong();
  const stage = getRoomStage(room);
  fitStage(stage);
  state.stage = stage;
  state.roomCfg = room;
  state.roomKey = room.key;
  state.stageName = room.kind === 'photo' ? 'room' : room.kind;
  state.flying = null;
  state.walking = 0; state.stepLeft = 0; state.swipeWalk = false;
  resetLook();

  if (!state.visited.has(room.key)) { state.visited.add(room.key); saveVisited(); }
  sound.setAmbience(ambienceFor(room));
  updateHud();

  if (room.kind === 'final') {
    // «путешествие во времени»: фото подсвечиваются по порядку от старых к новым
    setTimeout(() => {
      if (stage.startSequence) stage.startSequence(() => sound.play('chime', 0.12));
    }, 900);
    playFinalShow();
    setTimeout(() => { state.busy = false; }, 300);
  } else {
    setTimeout(() => { state.busy = false; }, 350);
  }
}

function leaveRoom() {
  if (state.busy || state.stageName === 'corridor' || state.stageName === 'intro') return;
  state.busy = true;
  const fromKey = state.roomKey;
  clearFinalTimers();
  if (state.songOn || songOverlayVisible()) stopSong();
  closeAllModals();
  sound.setAmbience('corridor');
  flashTo(1, 0.45, () => {
    const door = fromKey ? (stages.corridor ? stages.corridor.doors.find((d) => d.key === fromKey) : null) : null;
    enterCorridor({ z: door ? (door.isFinal ? -32.6 : door.z + 1.6) : 8.6 });
    flashTo(0, 0.6, () => { state.busy = false; });
  });
}

function tapDoor(door) {
  if (state.busy || state.stageName !== 'corridor' || !door) return;
  state.busy = true;
  sound.play('doorOpen', 0.55, 0.94 + Math.random() * 0.12);
  state.walking = 0;
  sound.stopSteps(0.06);
  const stand = door.stand;
  const cam = state.stage.camera;
  const fly = { x: cam.position.x, y: cam.position.y, z: state.posZ, yaw: state.yaw, pitch: state.pitch };
  state.flying = fly;

  if (!window.gsap) {
    door.hinge.rotation.y = 1.15;
    state.flying = null;
    enterRoom(door.room);
    return;
  }
  const tl = window.gsap.timeline();
  tl.to(fly, { x: stand.x, y: 1.65, z: stand.z, duration: 0.95, ease: 'power2.inOut' }, 0);
  tl.to(fly, { yaw: stand.yaw, pitch: 0, duration: 0.8, ease: 'power2.inOut' }, 0);
  tl.to(door.hinge.rotation, { y: 1.15, duration: 0.9, ease: 'power2.out' }, 0.2);
  tl.to('#flash', { opacity: 1, duration: 0.5, ease: 'power1.in' }, 0.9);
  tl.add(() => { enterRoom(door.room); }, 1.36);
  tl.to('#flash', { opacity: 0, duration: 0.7, ease: 'power1.out' }, 1.56);
}

function tapBell(b) {
  if (!b) return;
  sound.play('chime', 0.5, 0.9 + Math.random() * 0.25);
  if (window.gsap) {
    window.gsap.fromTo(b, { swing: 0.55 }, { swing: 0, duration: 1.8, ease: 'elastic.out(1, 0.26)' });
  }
}

function tapPhoto(card) {
  if (!card || !card.entry) return;
  if (window.gsap && card.group) {
    window.gsap.to(card.group.scale, { x: 1.12, y: 1.12, z: 1.12, duration: 0.2, yoyo: true, repeat: 1, ease: 'power2.out' });
  }
  sound.play('chime', 0.16, 1.25);
  openPhoto(card.entry);
}

function tapLetter(click) {
  const item = state.stage && state.stage.items ? state.stage.items[click.index] : null;
  if (item && window.gsap) {
    window.gsap.to(item.grp.rotation, { y: item.grp.rotation.y + 0.4, duration: 0.22, yoyo: true, repeat: 1, ease: 'power1.out' });
  }
  openLetter(click.index);
}

// ---------------------------------------------------------------------------
// Старт: кнопка «Войти»
// ---------------------------------------------------------------------------
function onEnter() {
  if (state.busy || state.stageName !== 'intro') return;
  state.busy = true;
  sound.init();
  sound.setEnabled(state.soundOn);
  sound.setAmbience('intro');
  updateSoundBtn();

  const screen = $('#screen-intro');
  if (window.gsap) window.gsap.to(screen, { opacity: 0, duration: 0.5, delay: 0.1, onComplete() { screen.classList.add('hidden'); } });
  else screen.classList.add('hidden');

  const finish = () => {
    flashTo(1, 0.5, () => {
      enterCorridor({ z: 8.6 });
      flashTo(0, 0.75, () => { state.busy = false; });
      warmUpRooms(); // в фоне готовим комнаты, чтобы переходы были мгновенными
    });
  };

  if (stages.intro && stages.intro.flyIn) stages.intro.flyIn(finish);
  else finish();
}

// ---------------------------------------------------------------------------
// Фоновая подготовка комнат
// ---------------------------------------------------------------------------
function scheduleIdle(fn) {
  if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: 2000 });
  else setTimeout(fn, 260);
}

function warmUpRooms() {
  const order = ['letters', 'snowflake', 'sea', 'holidays', 'wins', 'trips', 'warm', 'living'];
  let i = 0;
  const next = () => {
    if (i >= order.length) return;
    const key = order[i++];
    const room = cfg.rooms.find((r) => r.key === key);
    if (room && !stages.rooms[key]) {
      try { getRoomStage(room); } catch (err) { console.warn('Комната не подготовлена:', key, err); }
    }
    scheduleIdle(next);
  };
  scheduleIdle(next);
}

// ---------------------------------------------------------------------------
// Управление: касания/указатель (один и два пальца), колесо, клавиатура
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();

function handleTap(clientX, clientY) {
  if (state.busy || state.flying || state.stageName === 'intro') return;
  const stage = state.stage;
  if (!stage || !stage.interactives || !stage.interactives.length) return;
  const r = canvas.getBoundingClientRect();
  ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(ndc, stage.camera);
  const hits = raycaster.intersectObjects(stage.interactives, false);
  if (!hits.length) return;
  let obj = hits[0].object;
  let click = null;
  while (obj) {
    if (obj.userData && obj.userData.clickable) { click = obj.userData.clickable; break; }
    obj = obj.parent;
  }
  if (!click) return;
  if (click.type === 'door') tapDoor(click.door);
  else if (click.type === 'bell') tapBell(click.bell);
  else if (click.type === 'photo') tapPhoto(click.card);
  else if (click.type === 'letter') tapLetter(click);
}

function bindControls() {
  // Все активные касания (id -> {x, y}).
  // Один палец: в коридоре — свайп вверх/вниз (идти вперёд/назад), в комнатах — обзор.
  // Два пальца: поворот обзора влево-вправо и вверх-вниз (вместо гироскопа).
  const touches = new Map();
  let twoFinger = null; // прошлая середина между двумя пальцами

  const centroid = () => {
    let x = 0, y = 0;
    touches.forEach((t) => { x += t.x; y += t.y; });
    return { x: x / touches.size, y: y / touches.size };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (state.busy) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
    if (touches.size === 1) {
      const p = state.pointer;
      p.down = true; p.id = e.pointerId;
      p.x = p.sx = e.clientX; p.y = p.sy = e.clientY;
      p.t = performance.now(); p.moved = 0; p.axis = null; p.swiped = false;
    } else if (touches.size === 2) {
      // коснулись вторым пальцем — переходим в режим поворота; шаг и тап отменяются
      const p = state.pointer;
      p.down = false;
      state.walking = 0;
      state.stepLeft = 0;
      twoFinger = centroid();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.stageName === 'intro' || state.flying) return;

    if (touches.size >= 2) {
      // два пальца — поворот: влево-вправо (yaw) и вверх-вниз (pitch)
      if (!twoFinger) { twoFinger = centroid(); return; }
      const c = centroid();
      const dx = c.x - twoFinger.x, dy = c.y - twoFinger.y;
      twoFinger = c;
      state.targetYaw += dx * 0.0052;
      state.targetPitch = THREE.MathUtils.clamp(state.targetPitch + dy * 0.0040, -1.05, 1.05);
      return;
    }

    const p = state.pointer;
    if (!p.down || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    const totalX = e.clientX - p.sx, totalY = e.clientY - p.sy;
    p.moved = Math.max(p.moved, Math.hypot(totalX, totalY));

    // Ось жеста фиксируем один раз — движение не «перескакивает» между шагом и поворотом.
    if (!p.axis) {
      if (p.moved < 9) return;
      p.axis = Math.abs(totalY) >= Math.abs(totalX) ? 'v' : 'h';
    }

    if (state.stageName === 'corridor') {
      if (p.axis === 'v') {
        // свайп вверх — шаг вперёд, вниз — назад: срабатывает сразу и гарантирует хотя бы один шаг
        const dir = totalY < 0 ? 1 : -1;
        if (!p.swiped || state.walking !== dir) {
          state.walking = dir;
          state.stepLeft = 1.5;
          state.swipeWalk = true;
          p.swiped = true;
        }
        state.velZ = -dir * 4.4;
      } else {
        // один палец влево-вправо — поворот обзора
        if (state.walking !== 0) { state.walking = 0; state.stepLeft = 0; }
        state.targetYaw += dx * 0.0045;
      }
    } else if (p.axis === 'v') {
      state.targetPitch = THREE.MathUtils.clamp(state.targetPitch + dy * 0.0035, -1.05, 1.05);
    } else {
      state.targetYaw += dx * 0.0045;
    }
  });

  const release = (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.delete(e.pointerId);
    if (touches.size < 2) twoFinger = null;
    if (touches.size === 0) {
      const p = state.pointer;
      if (p.down && e.pointerId === p.id) {
        p.down = false;
        const dur = performance.now() - p.t;
        if (p.moved < 12 && dur < 650) {
          state.walking = 0; state.stepLeft = 0;
          state.tapAt = performance.now(); handleTap(e.clientX, e.clientY);
        } else if (state.stageName === 'corridor' && p.axis !== 'v') {
          state.walking = 0; state.stepLeft = 0;
        }
        // при свайпе вверх/вниз шаг догуливается сам (state.stepLeft), затем walking сбросится в кадре
      }
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  canvas.addEventListener('wheel', (e) => {
    if (state.stageName !== 'corridor' || state.flying || state.busy) return;
    e.preventDefault();
    state.lastWheel = performance.now();
    state.velZ = THREE.MathUtils.clamp(state.velZ - Math.sign(e.deltaY) * 2.2, -4.5, 4.5);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeTopModal();
    if (state.stageName === 'corridor' && !state.flying && !state.busy) {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'ц') { state.walking = 1; state.swipeWalk = false; state.stepLeft = 0; }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'ы') { state.walking = -1; state.swipeWalk = false; state.stepLeft = 0; }
    }
    if (state.stageName !== 'intro' && !state.flying) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'ф') state.targetYaw += 0.16;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'в') state.targetYaw -= 0.16;
    }
  });
  window.addEventListener('keyup', (e) => {
    if (['ArrowUp', 'ArrowDown', 'w', 's', 'ц', 'ы'].includes(e.key)) state.walking = 0;
  });
}

function bindUI() {
  $('#btn-enter').addEventListener('click', onEnter);
  $('#btn-back').addEventListener('click', leaveRoom);
  $('#btn-all').addEventListener('click', openGallery);
  $('#btn-sound').addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    if (state.soundOn) sound.init();
    sound.setEnabled(state.soundOn);
    if (!state.soundOn && (state.songOn || songOverlayVisible())) stopSong();
    updateSoundBtn();
  });
  const songStop = $('#song-stop');
  if (songStop) songStop.addEventListener('click', (e) => { e.stopPropagation(); stopSong(); });
  const songAgain = $('#song-again');
  if (songAgain) songAgain.addEventListener('click', (e) => { e.stopPropagation(); startSong(); });
  for (const id of ['photo-modal', 'gallery-modal', 'letter-modal']) {
    const m = $('#' + id);
    m.addEventListener('click', (e) => {
      // На телефоне после тапа по 3D-объекту браузер шлёт «хвостовой» click в ту же
      // точку — он попадает уже в открытую модалку. Не даём ему тут же её закрыть.
      if (performance.now() - (state.tapAt || 0) < 400) return;
      if (e.target === m || (e.target.closest && e.target.closest('.modal-close'))) closeModal(id);
    });
  }
}

// ---------------------------------------------------------------------------
// Кадр
// ---------------------------------------------------------------------------
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - state.lastT) / 1000));
  state.lastT = now;
  const t = now / 1000;
  sound.update(dt);
  const stage = state.stage;
  if (!stage || !renderer) return;
  const cam = stage.camera;

  if (state.stageName === 'intro') {
    stage.update(dt, t);
  } else if (state.flying) {
    cam.position.set(state.flying.x, state.flying.y, state.flying.z);
    cam.rotation.set(state.flying.pitch, state.flying.yaw, 0);
    stage.update(dt, t);
  } else {
    const k = 1 - Math.exp(-dt * 9);
    state.yaw += (state.targetYaw - state.yaw) * k;
    state.pitch += (state.targetPitch - state.pitch) * k;

    if (state.stageName === 'corridor') {
      const targetVel = state.walking !== 0 ? -state.walking * 4.4 : 0;
      if (state.walking !== 0) state.velZ += (targetVel - state.velZ) * Math.min(1, dt * 12);
      else {
        // отпустили палец/клавишу — тормозим быстро; плавное скольжение остаётся только после колеса мыши
        const byWheel = now - state.lastWheel < 450;
        state.velZ *= Math.max(0, 1 - dt * (byWheel ? 3.2 : 11));
      }
      state.posZ += state.velZ * dt;
      const b = stage.bounds || { minZ: -33, maxZ: 9.4 };
      if (state.posZ < b.minZ) { state.posZ = b.minZ; state.velZ = 0; state.stepLeft = 0; }
      if (state.posZ > b.maxZ) { state.posZ = b.maxZ; state.velZ = 0; state.stepLeft = 0; }
      // догуливаем минимальный шаг после свайпа, даже если палец уже отпущен
      if (state.walking !== 0 && state.stepLeft > 0) {
        state.stepLeft = Math.max(0, state.stepLeft - Math.abs(state.velZ) * dt);
      }
      if (state.walking !== 0 && state.stepLeft <= 0 && state.swipeWalk && !state.pointer.down) state.walking = 0;
      const speed = Math.abs(state.velZ);
      // шаги звучат, только пока реально идём; при остановке хруст сразу гаснет
      const stepping = state.walking !== 0 || speed > 0.6;
      if (stepping) {
        state.bobPhase += dt * (5.5 + speed * 1.6);
        state.bobAmp += (0.035 - state.bobAmp) * Math.min(1, dt * 4);
        sound.step();
      } else {
        state.bobAmp += (0 - state.bobAmp) * Math.min(1, dt * 4);
        sound.stopSteps();
      }
      const bob = Math.sin(state.bobPhase) * state.bobAmp;
      cam.position.set(0, 1.65 + bob, state.posZ);
      cam.rotation.set(state.pitch, state.yaw, 0);
    } else {
      const bp = stage.basePos || { x: 0, y: 2.05, z: 5.2 };
      cam.position.set(bp.x + Math.sin(t * 0.5) * 0.03, bp.y + Math.sin(t * 0.7) * 0.02, bp.z);
      cam.rotation.set(state.pitch + Math.sin(t * 0.4) * 0.004, state.yaw, 0);
      if (stage.photosGroup) {
        stage.photosGroup.position.x = THREE.MathUtils.clamp(state.yaw * 0.55, -0.45, 0.45);
        stage.photosGroup.position.y = THREE.MathUtils.clamp(state.pitch * 0.4, -0.3, 0.3);
      }
    }
    stage.update(dt, t);
  }
  // подсветка текущей строки песни: по времени аудио, а если оно ещё не пошло — по часам
  if (state.songOn) {
    if (sound.song && !sound.song.paused && sound.songWanted) highlightSongLine(sound.song.currentTime);
    else highlightSongLine((now - state.songFallbackStart) / 1000);
  }
  renderer.render(stage.scene, cam);
}

// ---------------------------------------------------------------------------
// Размер окна и запуск
// ---------------------------------------------------------------------------
// Подгонка камеры и парящих фото под пропорции окна (важно для вертикального телефона).
function fitStage(st) {
  if (!st || !st.camera) return;
  const w = window.innerWidth, h = window.innerHeight;
  const aspect = w / h;
  const portrait = aspect < 0.85;
  if (st.baseFov === undefined) st.baseFov = st.camera.fov;
  st.camera.aspect = aspect;
  st.camera.fov = st.baseFov * (portrait ? 1.22 : 1);
  st.camera.updateProjectionMatrix();
  if (st.photosGroup) {
    const s = portrait ? Math.min(1, 0.56 + aspect * 0.5) : 1;
    st.photosGroup.scale.setScalar(s);
  }
}

function resize() {
  if (!renderer) return;
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(w, h, false);
  const all = [stages.intro, stages.corridor, ...Object.values(stages.rooms)];
  for (const st of all) fitStage(st);
}

function hideLoading() {
  const l = $('#loading');
  l.classList.add('fade');
  setTimeout(() => { l.remove(); }, 650);
}

function showNoWebGL() {
  const l = $('#loading');
  if (!l) return;
  l.innerHTML = '<div class="loading-box"><p style="font-family:Rubik,sans-serif;font-size:15px;line-height:1.5;max-width:340px;color:#e8e2ff">Не удалось включить 3D-графику (WebGL). Откройте сайт в Chrome на телефоне или современном браузере на компьютере.</p></div>';
}

async function init() {
  // ждём шрифты для канвас-табличек, но не дольше 1.5 с
  try {
    await Promise.race([
      Promise.all([document.fonts.load('40px "Marck Script"'), document.fonts.load('400 16px Rubik')]).then(() => document.fonts.ready),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
  } catch (e) { /* без шрифтов тоже работаем */ }

  World.initCanvasTextures();

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  } catch (e) {
    showNoWebGL();
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  stages.intro = World.buildIntro();
  state.stage = stages.intro;
  state.stageName = 'intro';

  loadVisited();
  bindUI();
  bindControls();
  window.addEventListener('resize', resize);
  resize();
  updateSoundBtn();

  // заголовок и подсказка из конфига
  $('#intro-sub').textContent = cfg.subtitle || '';
  $('#intro-hint').textContent = cfg.hint || '';
  $('#btn-enter').textContent = cfg.enterLabel || 'Войти';
  document.title = cfg.title || document.title;

  hideLoading();
  const screen = $('#screen-intro');
  screen.classList.remove('hidden');
  if (window.gsap) window.gsap.fromTo(screen, { opacity: 0 }, { opacity: 1, duration: 0.9, ease: 'power1.out' });

  // коридор готовим в фоне, пока зритель смотрит на лес
  scheduleIdle(() => { try { getCorridor(); } catch (e) { console.warn(e); } });

  state.lastT = performance.now();
  renderer.setAnimationLoop(frame);
  window.__houseReady = true;

  // Отладочный доступ (только при ?debug=1 в адресе) — удобно проверять сцены вручную.
  if (location.search.indexOf('debug') !== -1) {
    window.__house = {
      state, stages, cfg, sound, enterRoom, enterCorridor, leaveRoom, openPhoto, openGallery, openLetter, closeAllModals,
      startSong, stopSong, playFinalShow,
      enter: (key) => { const room = cfg.rooms.find((r) => r.key === key); if (room) enterRoom(room); },
      doorScreen: (key) => {
        const c = stages.corridor; if (!c) return null;
        const d = c.doors.find((dd) => dd.key === key); if (!d) return null;
        const p = d.group.localToWorld(new THREE.Vector3(0, 1.4, 0.1)).project(c.camera);
        return { x: (p.x * 0.5 + 0.5) * window.innerWidth, y: (-p.y * 0.5 + 0.5) * window.innerHeight, z: p.z };
      },
      bellScreen: (i) => {
        const c = stages.corridor; if (!c) return null;
        const b = c.bells[i]; if (!b) return null;
        const p = b.group.localToWorld(new THREE.Vector3(0, -1.28, 0)).project(c.camera);
        return { x: (p.x * 0.5 + 0.5) * window.innerWidth, y: (-p.y * 0.5 + 0.5) * window.innerHeight, z: p.z };
      },
    };
  }
}

init().catch((e) => {
  console.error(e);
  const l = $('#loading');
  if (l) l.innerHTML = '<div class="loading-box"><p style="font-family:Rubik,sans-serif;font-size:15px;color:#e8e2ff">Что-то пошло не так при запуске. Обновите страницу.</p></div>';
});
