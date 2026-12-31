// js/audio.js — звуковая атмосфера «Новогоднего семейного дома»
// Все звуки — бесплатная библиотека Mixkit (ссылки и подписи — в config.js).
// Бой курантов синтезируется через Web Audio API, чтобы не грузить тяжёлый файл.

export class SoundManager {
  constructor(sounds) {
    this.sounds = sounds || {};
    this.enabled = true;
    this.started = false;
    this.loops = {};          // зацикленные звуки: { audio, target }
    this.pool = {};           // короткие звуки-одиночки
    this.ambience = null;
    this.bellTimer = 10;      // через сколько секунд случайно звякнуть колокольчиками
    this._lastStep = 0;
    this._steps = [];         // хруст шагов, которые звучат прямо сейчас
    this.ctx = null;
    this.song = null;         // новогодняя песня для финала
    this.songWanted = false;  // песня должна звучать (для возврата после «Без звука»)
    this._onSongEnd = null;
  }

  init() {
    if (this.started) return;
    this.started = true;
    for (const n of ['music', 'wind', 'sea', 'fire', 'purr']) {
      const url = this.sounds[n];
      if (!url) continue;
      const a = new Audio(url);
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      this.loops[n] = { audio: a, target: 0 };
    }
    for (const n of ['snowStep', 'doorOpen', 'bells', 'chime', 'magic']) {
      const url = this.sounds[n];
      if (!url) continue;
      const a = new Audio(url);
      a.preload = 'auto';
      this.pool[n] = a;
    }
    if (this.sounds.song) {
      const s = new Audio(this.sounds.song);
      s.preload = 'auto';
      s.volume = 0.85;
      s.addEventListener('ended', () => {
        this.songWanted = false;
        if (this._onSongEnd) this._onSongEnd();
      });
      this.song = s;
    }
  }

  /** Запустить новогоднюю песню с начала. onEnd — что сделать, когда она доиграет. */
  playSong(onEnd) {
    if (!this.started) this.init();
    this._onSongEnd = onEnd || null;
    if (!this.song) { if (this._onSongEnd) this._onSongEnd(); return; }
    this.songWanted = true;
    try {
      this.song.currentTime = 0;
      this.song.volume = 0.85;
      if (this.enabled) this._safePlay(this.song);
    } catch (e) { /* не дали запустить — просто молчим */ }
  }

  /** Остановить песню (и больше не возобновлять при включении звука). */
  stopSong() {
    this.songWanted = false;
    this._onSongEnd = null;
    if (!this.song) return;
    try { this.song.pause(); this.song.currentTime = 0; } catch (e) { /* ignore */ }
  }

  /** Текущее время песни в секундах (для подсветки слов) или null, если не играет. */
  songTime() {
    if (!this.song || !this.songWanted) return null;
    return this.song.currentTime;
  }

  _safePlay(a) {
    try {
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* браузер не дал автоплей — не страшно */ }
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.stopSteps(0.05);
    if (this.song) {
      if (!on && !this.song.paused) { try { this.song.pause(); } catch (e) { /* ignore */ } }
      if (on && this.songWanted && this.song.paused) this._safePlay(this.song);
    }
    if (!this.started) return;
    for (const n in this.loops) {
      const l = this.loops[n];
      if (on && l.target > 0) this._safePlay(l.audio);
      if (!on) l.audio.volume = 0;
    }
  }

  /** Какой набор петель должен звучать в текущей сцене. */
  setAmbience(scope) {
    this.ambience = scope;
    if (!this.started) return;
    const set = { music: 0, wind: 0, sea: 0, fire: 0, purr: 0 };
    if (scope === 'intro') { set.wind = 0.14; set.music = 0.08; }
    else if (scope === 'corridor') { set.music = 0.18; set.wind = 0.04; }
    else if (scope === 'sea') { set.sea = 0.34; set.music = 0.1; }
    else if (scope === 'warm') { set.fire = 0.32; set.music = 0.14; }
    else if (scope === 'snowflake') { set.purr = 0.38; set.music = 0.12; }
    else if (scope === 'living') { set.music = 0.18; }
    else if (scope === 'song') { set.music = 0.05; } // во время песни фоновая музыка почти замолкает
    else { set.music = 0.16; } // остальные комнаты
    for (const n in this.loops) {
      const l = this.loops[n];
      l.target = set[n] || 0;
      if (l.target > 0) this._safePlay(l.audio);
    }
  }

  update(dt) {
    if (!this.started) return;
    for (const n in this.loops) {
      const l = this.loops[n];
      const goal = this.enabled ? l.target : 0;
      l.audio.volume += (goal - l.audio.volume) * Math.min(1, dt * 1.3);
      if (goal === 0 && l.audio.volume < 0.012 && !l.audio.paused) l.audio.pause();
    }
    // «звон колокольчиков, иногда сам собой, для атмосферы»
    this.bellTimer -= dt;
    if (this.bellTimer <= 0) {
      this.bellTimer = 18 + Math.random() * 24;
      if (this.enabled && (this.ambience === 'corridor' || this.ambience === 'living' || this.ambience === 'intro')) {
        this.play('bells', 0.14);
      }
    }
  }

  play(name, vol = 0.5, rate = 1) {
    if (!this.enabled || !this.started) return;
    const src = this.pool[name];
    if (!src) return;
    try {
      const a = src.cloneNode(true);
      a.volume = Math.min(1, Math.max(0, vol));
      a.playbackRate = rate;
      this._safePlay(a);
    } catch (e) { /* ignore */ }
  }

  /** Хруст снега при шаге — не чаще ~3 раз в секунду. Предыдущий шаг обрывается, чтобы не было хвоста. */
  step() {
    if (!this.enabled || !this.started) return;
    const now = performance.now();
    if (now - this._lastStep < 320) return;
    this._lastStep = now;
    this.stopSteps(0.04);
    const src = this.pool['snowStep'];
    if (!src) return;
    try {
      const a = src.cloneNode(true);
      a.volume = Math.min(1, 0.2 + Math.random() * 0.08);
      a.playbackRate = 0.94 + Math.random() * 0.16;
      this._steps.push(a);
      a.addEventListener('ended', () => {
        const i = this._steps.indexOf(a);
        if (i >= 0) this._steps.splice(i, 1);
      });
      this._safePlay(a);
    } catch (e) { /* ignore */ }
  }

  /** Быстро гасим хруст шагов, когда перестали идти (за fade секунд, по умолчанию ~0.1 с). */
  stopSteps(fade = 0.1) {
    if (!this._steps.length) return;
    const list = this._steps;
    this._steps = [];
    const t0 = performance.now();
    const ms = Math.max(16, fade * 1000);
    list.forEach((s) => { s._fadeFrom = s.volume; s._fadeT0 = t0; s._fadeMs = ms; });
    const tick = () => {
      let alive = false;
      const now2 = performance.now();
      for (const s of list) {
        const k = Math.min(1, (now2 - s._fadeT0) / s._fadeMs);
        try { s.volume = Math.max(0, s._fadeFrom * (1 - k)); } catch (e) { /* ignore */ }
        if (k < 1) alive = true;
        else { try { s.pause(); s.currentTime = 0; } catch (e) { /* ignore */ } }
      }
      if (alive) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /** Бой курантов: синтез колоколов через Web Audio (без файла). */
  playChimes() {
    if (!this.enabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = this.ctx || new AC();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      const ctx = this.ctx;
      const now = ctx.currentTime + 0.06;
      const melody = [196, 0, 164.81, 0, 174.61, 0, 130.81, 0, 196, 0, 196];
      melody.forEach((f, i) => { if (f) this._bellNote(ctx, f, now + i * 0.6, 0.5, 2.8); });
      const fin = now + melody.length * 0.6;
      [196, 246.94, 293.66].forEach((f) => this._bellNote(ctx, f, fin, 0.36, 3.4));
    } catch (e) { /* нет Web Audio — молчим */ }
  }

  /** Один колокольный тон: основной тон + негармонические обертоны. */
  _bellNote(ctx, freq, t, gain, dur) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(ctx.destination);
    const partials = [1, 2.0, 2.76, 4.07, 5.4];
    const amps = [1, 0.5, 0.34, 0.2, 0.1];
    partials.forEach((p, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq * p;
      const og = ctx.createGain();
      og.gain.value = amps[i];
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
  }
}
