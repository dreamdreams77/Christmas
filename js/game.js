// Main loop, game states (title, map, play, results...), rendering and saving.
'use strict';

const SAVE_KEY = 'sleighbyte96_save';
const ABILITIES = {
  2: { name: 'ROCKET BOOTS', lines: ['PRESS JUMP IN MID-AIR', 'TO JUMP A SECOND TIME.', 'HIGH TAPES ARE NOW IN REACH!'] },
  4: { name: 'TURBO CHIP', lines: ['PRESS B (OR X) TO DASH.', 'DASHING SMASHES ENEMIES', 'AND CROSSES WIDE GAPS.'] },
  6: { name: 'GRID KEY', lines: ['THE GATE TO THE CYBERGRID', 'IS OPEN. KRAMPUS.EXE', 'WAITS AT MIDNIGHT...'] }
};

const SOUND_TEST = [['title', 'TITLE'], ['map', 'STAGE SELECT'], ['w1', 'FROSTBYTE'], ['w2', 'NEON MALL'], ['w3', 'ROOFTOPS'],
  ['w4', 'CYBERGRID'], ['boss', 'KRAMPUS.EXE'], ['w5', 'POCKET ZONE'], ['power', 'WALKMAN'], ['end', 'ENDING']];

const CHARS = [
  { id: 'pip', name: 'PIP', desc: 'ALL-ROUNDER', speed: 2.05, jump: -5.9, grav: 0.32, unlock: () => true, how: '' },
  { id: 'bolt', name: 'BOLT', desc: 'FAST, LOWER JUMP', speed: 2.45, jump: -5.75, grav: 0.32, unlock: () => G.save.cleared >= 4, how: 'CLEAR WORLD 2' },
  { id: 'dot', name: 'DOT', desc: 'FLOATY, HIGH JUMP', speed: 1.85, jump: -6.0, grav: 0.27, unlock: () => tapeCount() >= 12, how: 'FIND 12 MIXTAPES' }
];
function hero() { const c = CHARS.find(c => c.id === (G.save && G.save.char)) || CHARS[0]; return Object.assign({ spr: Art.chars[c.id] }, c); }
function tapeCount() { return Object.entries(G.save.tapes).filter(([k]) => k[0] !== 'D').map(e => e[1]).reduce((a, t) => a + t.filter(Boolean).length, 0); }

const TROPHIES = [
  { id: 'first', name: 'FIRST STEPS', desc: 'CLEAR STAGE 1-1' },
  { id: 'boots', name: 'ROCKET BOOTS', desc: 'EARN THE DOUBLE JUMP' },
  { id: 'deck', name: 'TAPE DECK', desc: 'FIND 12 MIXTAPES' },
  { id: 'mix', name: 'COMPLETE MIX', desc: 'FIND ALL 30 MIXTAPES' },
  { id: 'flawless', name: 'FLAWLESS', desc: 'GET AN S RANK ON ANY STAGE' },
  { id: 'combo', name: 'COMBO KING', desc: 'STOMP 5 ENEMIES WITHOUT LANDING' },
  { id: 'gifts', name: 'GIFT WRAPPED', desc: 'OPEN 25 GIFT BLOCKS' },
  { id: 'spender', name: 'BIG SPENDER', desc: 'BUY EVERYTHING IN THE TOY SHOP' },
  { id: 'sleigh', name: 'SLEIGH PRO', desc: 'FINISH THE SLEIGH RIDE' },
  { id: 'guard', name: 'GUARDIAN BANE', desc: 'BEAT ALL THREE GUARDIANS' },
  { id: 'purge', name: 'SYSTEM PURGE', desc: 'DELETE KRAMPUS.EXE' },
  { id: 'midnight', name: 'MIDNIGHT RUNNER', desc: 'CLEAR A STAGE IN MIDNIGHT MODE' },
  { id: 'walkman', name: 'WALKMAN WARRIOR', desc: 'TAKE OUT 5 ENEMIES ON ONE WALKMAN' },
  { id: 'daily', name: 'DAILY DRIVER', desc: 'CLEAR A DAILY RUN' }
];

const PAGES = [
  ['PIP! THE LAST GIFT FELL INTO', 'THE GLITCH. FOLLOW IT! -HQ'],
  ['GIFT SIGNAL IS AT THE MALL.', 'MIND THE MOVING WALKWAYS. -HQ'],
  ['IT WENT UP TO THE ROOFTOPS.', 'RIDE THE FANS OVER WALLS. -HQ'],
  ['YOU ARE ONLINE. BLOCKS BLINK', 'ON AND OFF. IT IS 11:59! -HQ'],
  ['SECRET SIGNAL FOUND. ALL IS', 'GREEN AND LIGHT IN HERE. -HQ']
];

const SHOP = [
  { id: 'hp1', name: 'EXTRA HEART', price: 60, desc: ['START EVERY STAGE WITH', 'ONE MORE HEART.'] },
  { id: 'magnet', name: 'BIT MAGNET', price: 90, desc: ['NEARBY BITS FLY', 'STRAIGHT TO YOU.'] },
  { id: 'lucky', name: 'LUCKY RIBBON', price: 80, desc: ['GIFT BLOCKS DROP 10 BITS', 'AND HEARTS MORE OFTEN.'] },
  { id: 'turbo', name: 'TURBO SNEAKERS', price: 120, desc: ['RUN A LITTLE FASTER.', 'FEELS VERY 1996.'] },
  { id: 'hp2', name: 'MEGA HEART', price: 180, need: 'hp1', desc: ['ANOTHER HEART ON TOP.', 'NEEDS EXTRA HEART FIRST.'] }
];

const G = {
  state: 'title', frame: 0, sel: 0, menu: null, fade: null, shakeT: 0, flash: 0,
  level: null, player: null, enemies: [], pickups: [], props: [], bullets: [], parts: [], texts: [], bumps: [],
  cam: { x: 0, y: 0 }, run: null, weather: [], titleX: 0, result: null, eraseArm: false,

  // ------------------------------------------------------------ save data
  save: null,
  loadSave() {
    const def = { cleared: 0, tapes: {}, best: {}, ranks: {}, crt: true, music: true, sfx: true, story: false, wallet: 0, upg: {} };
    try { this.save = Object.assign(def, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }
    catch (e) { this.save = def; }
    this.save.upg = this.save.upg || {};
    Sound.setOpt('music', this.save.music); Sound.setOpt('sfx', this.save.sfx); applyTouchPrefs();
  },
  writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) { /* private mode */ } },

  // ------------------------------------------------------------ helpers used by entities
  sfx(n) { Sound.sfx(n); },
  toasts: [],
  award(id) {
    const s = this.save; s.trophies = s.trophies || {};
    if (s.trophies[id]) return;
    s.trophies[id] = true; this.writeSave();
    const t = TROPHIES.find(t => t.id === id);
    if (t) { this.toasts.push({ name: t.name, t: 0 }); Sound.sfx('tape'); }
  },
  checkTrophies() {
    const s = this.save, n = tapeCount();
    if (s.cleared >= 1) this.award('first');
    if (s.cleared >= 2) this.award('boots');
    if (n >= 12) this.award('deck');
    if (n >= TOTAL_TAPES) this.award('mix');
    if (Object.values(s.ranks).includes('S')) this.award('flawless');
    if ((s.stats && s.stats.gifts || 0) >= 25) this.award('gifts');
    if (SHOP.every(i => s.upg[i.id])) this.award('spender');
    if (s.cleared >= 6) this.award('guard');
    if (s.cleared >= 9) this.award('purge');
  },
  get spd() { return this.save.midnight ? 1.4 : 1; },
  shake(n) { this.shakeT = Math.max(this.shakeT, n); },
  part(x, y, vx, vy, c, life, g = 0.05, s = 1) { if (this.parts.length < 400) this.parts.push({ x, y, vx, vy, c, life, max: life, g, s }); },
  burst(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, sp = 0.5 + Math.random() * 2; this.part(x, y, Math.cos(a) * sp, Math.sin(a) * sp, c, 18 + Math.random() * 14, 0.04, Math.random() < 0.3 ? 2 : 1); } },
  popText(x, y, txt, c = '#fff') { this.texts.push({ x, y, txt, c, life: 50 }); },

  // ------------------------------------------------------------ stage lifecycle
  startStage(i) {
    const L = buildStage(i);
    this.guardian = null;
    this.level = L; this.enemies = []; this.pickups = []; this.props = []; this.bullets = []; this.parts = []; this.texts = []; this.bumps = [];
    const mh = 3 + (this.save.upg.hp1 ? 1 : 0) + (this.save.upg.hp2 ? 1 : 0);
    this.run = { index: i, bits: 0, tapes: [false, false, false], time: 0, deaths: 0, check: null, maxHp: mh, hp: mh, intro: 100 };
    this.rec = []; this.ghost = null;
    if (this.save.ghost !== false && !L.stage.boss) {
      try { const g = JSON.parse(localStorage.getItem(SAVE_KEY + '_ghost_' + L.stage.id) || 'null'); if (g && g.d) this.ghost = g; } catch (e) { /* no ghost */ }
    }
    this.crumbles = []; this.hitStop = 0; this.blinkT = 0; BLINK_PHASE = 0;
    for (const e of L.ents) {
      switch (e.t) {
        case 'start': this.player = new Player(e.x, e.y); this.run.check = { x: e.x, y: e.y }; break;
        case 'goal': this.props.push(new Goal(e.x, e.y, e.locked)); break;
        case 'guardian': { const g = new Guardian(e.x, e.y, L.theme); g.minX = (L.w - 31) * TILE; g.maxX = L.w * TILE - TILE; this.guardian = g; this.enemies.push(g); break; }
        case 'check': this.props.push(new Checkpoint(e.x, e.y)); break;
        case 'spring': this.props.push(new Spring(e.x, e.y)); break;
        case 'fan': this.props.push(new Fan(e.x, e.y)); break;
        case 'bit': case 'heart': case 'tape': this.pickups.push(new Pickup(e.t, e.x, e.y, e.n)); break;
        case 'walker': this.enemies.push(new Walker(e.x, e.y)); break;
        case 'flyer': this.enemies.push(new Flyer(e.x, e.y)); break;
        case 'turret': this.enemies.push(new Turret(e.x, e.y)); break;
        case 'hopper': this.enemies.push(new Hopper(e.x, e.y)); break;
      }
    }
    if (L.stage.boss) { this.boss = new Boss(); this.enemies.push(this.boss); } else this.boss = null;
    // tutorial and hint signposts (placed by column on solid floor)
    const T = Input.isTouch, sign = (col, lines) => { if (isSolid(tileAt(L, col, 10)) && !isSolid(tileAt(L, col, 9))) this.props.push(new Sign(col * TILE, 9 * TILE, lines)); };
    if (i === 0) {
      sign(5, [T ? 'USE THE D-PAD TO RUN' : 'ARROWS OR A/D TO RUN']);
      sign(17, [T ? 'TAP A TO JUMP' : 'Z OR SPACE TO JUMP', 'HOLD IT TO JUMP HIGHER']);
      sign(50, ['STOMP ENEMIES FROM ABOVE', 'CHAIN STOMPS FOR COMBOS']);
      sign(69, ['TREES ARE CHECKPOINTS', 'AND REFILL YOUR HEARTS']);
      sign(96, ['MIXTAPES HIDE OFF THE PATH', 'LOOK HIGH AND LOW!']);
      sign(132, ['REACH THE GIFT TO WIN']);
    } else if (i === 2) sign(5, ['ROCKET BOOTS ONLINE:', 'JUMP AGAIN IN MID-AIR']);
    else if (i === 4) sign(5, ['TURBO CHIP ONLINE:', (T ? 'B' : 'X') + ' TO DASH THROUGH FOES']);
    else if (i === 1) sign(5, [T ? 'DOWN + A' : 'DOWN + JUMP', 'DROPS THROUGH PLATFORMS']);
    this.cam.x = 0; this.cam.y = 12;
    this.initWeather(L.theme);
    this.pager = null;
    const firstOfWorld = { 0: 0, 2: 1, 4: 2, 6: 3, 9: 4 }[i];
    this.save.seen = this.save.seen || {};
    if (firstOfWorld !== undefined && !this.save.seen[i]) { this.save.seen[i] = true; this.writeSave(); this.pager = { lines: PAGES[firstOfWorld], t: -100 }; }
    const gifts = []; L.tiles.forEach((t, k) => { if (t === T_GIFT) gifts.push(k); });
    this.walkGift = gifts.length ? gifts[Math.floor(Math.random() * gifts.length)] : -1;
    this.power = 0; this.powerKills = 0;
    Sound.play(THEMES[L.theme].song);
    this.state = 'play';
  },
  respawn() {
    const c = this.run.check;
    const p = new Player(c.x, c.y);
    p.inv = 90; this.player = p; this.bullets = [];
    if (this.power > 0) { this.power = 0; Sound.play(THEMES[this.level.theme].song); }
    this.run.hp = this.run.maxHp;
  },
  hurt(spike) {
    const p = this.player;
    if (p.inv > 0 || (p.dashT > 0 && !spike) || (this.power > 0 && !spike) || this.state !== 'play') return;
    this.run.hp--; p.inv = 90; p.vx = -p.face * 2.5; p.vy = spike ? -5.5 : -3.5; p.dashT = 0;
    this.sfx('hurt'); this.shake(5); this.flash = 4; this.hitStop = 6;
    if (this.run.hp <= 0) this.die();
  },
  fell() {
    if (this.state !== 'play') return;
    this.run.hp--; this.sfx('hurt'); this.shake(4);
    if (this.run.hp <= 0) return this.die();
    const hp = this.run.hp; this.respawn(); this.run.hp = hp;
  },
  die() {
    this.run.deaths++;
    this.state = 'dead'; this.deadT = 70;
    this.burst(this.player.x + 4, this.player.y + 6, '#ff3d5a', 24); this.burst(this.player.x + 4, this.player.y + 6, '#c4cee4', 16);
  },
  bonk(tx, ty) {
    const L = this.level, t = tileAt(L, tx, ty);
    if (t !== T_GIFT) { this.sfx('bump'); return; }
    L.tiles[ty * L.w + tx] = T_USED;
    this.save.stats = this.save.stats || {}; this.save.stats.gifts = (this.save.stats.gifts || 0) + 1;
    this.bumps.push({ tx, ty, t: 8 });
    this.sfx('bump'); this.sfx('bit');
    const gain = this.save.upg.lucky ? 10 : 5;
    this.run.bits += gain;
    this.popText(tx * TILE + 8, ty * TILE - 4, '+' + gain, '#ffd84a');
    for (let i = 0; i < 5; i++) this.part(tx * TILE + 8, ty * TILE, (Math.random() - 0.5) * 2, -2 - Math.random() * 2, '#ffd84a', 30, 0.15, 2);
    if (ty * L.w + tx === this.walkGift || (!this.power && Math.random() < 0.04)) {
      this.walkGift = -1; this.pickups.push(new Pickup('walk', tx * TILE, (ty - 1) * TILE)); return;
    }
    if (this.run.hp < this.run.maxHp && Math.random() < (this.save.upg.lucky ? 0.75 : 0.4)) {
      const h = new Pickup('heart', tx * TILE, (ty - 1) * TILE); this.pickups.push(h);
    }
  },
  crumble(tx, ty) {
    if (this.crumbles.some(c => c.tx === tx && c.ty === ty)) return;
    this.crumbles.push({ tx, ty, t: 0, gone: false });
  },
  updateCrumbles() {
    const L = this.level, p = this.player;
    for (const c of this.crumbles) {
      c.t++;
      if (!c.gone && c.t >= 26) {
        c.gone = true; L.tiles[c.ty * L.w + c.tx] = T_EMPTY; this.sfx('bump');
        for (let i = 0; i < 8; i++) this.part(c.tx * TILE + Math.random() * 16, c.ty * TILE + Math.random() * 16, (Math.random() - 0.5) * 1.5, Math.random() * 2, THEMES[L.theme].hud, 30, 0.15, 2);
      } else if (c.gone && c.t >= 220) {
        const box = { x: c.tx * TILE, y: c.ty * TILE, w: 16, h: 16 };
        if (!overlap(p, box)) { L.tiles[c.ty * L.w + c.tx] = T_CRUMBLE; c.done = true; }
      }
    }
    this.crumbles = this.crumbles.filter(c => !c.done);
  },
  kill(e, how) {
    e.dead = true; this.sfx('stomp'); this.hitStop = 3; this.shake(2);
    this.burst(e.x + e.w / 2, e.y + e.h / 2, THEMES[this.level.theme].accent, 12);
    const p = this.player;
    p.combo++;
    if (p.combo >= 5) this.award('combo');
    const bonus = Math.min(p.combo, 5);
    this.run.bits += bonus;
    this.popText(e.x + e.w / 2, e.y - 4, p.combo > 1 ? 'COMBO x' + p.combo : '+' + bonus, p.combo > 1 ? '#5ef0ff' : '#ffd84a');
  },
  clearStage() {
    const r = this.run, st = this.level.stage, id = st.id;
    this.sfx('clear');
    const tapes = r.tapes.filter(Boolean).length;
    const par = this.level.w * 26;
    let rank = 'C';
    if (r.deaths <= 3) rank = 'B';
    if (r.deaths <= 1 && r.time <= par * 1.3) rank = 'A';
    if (r.deaths === 0 && r.time <= par && tapes === 3) rank = 'S';
    if (st.boss) rank = r.deaths === 0 ? 'S' : r.deaths <= 2 ? 'A' : 'B';
    const s = this.save, prevT = s.tapes[id] || [false, false, false];
    if (!st.daily) s.tapes[id] = prevT.map((v, i) => v || r.tapes[i]);
    const newBest = !s.best[id] || r.time < s.best[id];
    if (newBest) {
      s.best[id] = r.time;
      if (this.rec && this.rec.length) try { localStorage.setItem(SAVE_KEY + '_ghost_' + id, JSON.stringify({ c: s.char || 'pip', d: this.rec })); } catch (e) { /* storage full or blocked */ }
    }
    const order = 'CBAS';
    if (!s.ranks[id] || order.indexOf(rank) > order.indexOf(s.ranks[id])) s.ranks[id] = rank;
    const before = s.cleared;
    if (st.daily) { /* daily runs only keep a best time and rank */ }
    else if (r.index >= MAIN_STAGES) s.secret = Math.max(s.secret || 0, r.index - MAIN_STAGES + 1);
    else s.cleared = Math.max(s.cleared, r.index + 1);
    s.wallet = (s.wallet || 0) + r.bits;
    if (s.midnight) this.award('midnight');
    if (st.daily) this.award('daily');
    this.writeSave();
    this.result = { id, index: r.index, time: r.time, bits: r.bits, tapes, deaths: r.deaths, rank, newBest, unlock: before < s.cleared ? ABILITIES[s.cleared] : null, t: 0 };
    this.state = 'clear';
    this.checkTrophies();
  },
  guardianDefeated(g) {
    const goal = this.props.find(o => o.kind === 'goal');
    if (goal) { goal.locked = false; this.burst(goal.x + 12, goal.y + 172, '#ffd84a', 30); }
    this.sfx('clear'); this.popText(g.x + 10, g.y - 10, g.name + ' DOWN!', '#ffd84a');
    this.run.hp = this.run.maxHp;
  },
  bossDefeated() { this.clearStage(); this.result.boss = true; },

  // ------------------------------------------------------------ weather
  initWeather(ti) {
    const kind = THEMES[ti].weather, n = { snow: 70, rain: 60, sparkle: 26, code: 22 }[kind];
    this.weather = [];
    for (let i = 0; i < n; i++) this.weather.push({ x: Math.random() * VW, y: Math.random() * VH, s: Math.random(), k: kind, ch: '01'[i % 2] });
  },
  updateWeather() {
    for (const w of this.weather) {
      if (w.k === 'snow') { w.y += 0.3 + w.s * 0.6; w.x += Math.sin((this.frame + w.s * 300) / 40) * 0.3 - 0.2; }
      else if (w.k === 'rain') { w.y += 4 + w.s * 2; w.x -= 1.2; }
      else if (w.k === 'sparkle') { w.y -= 0.15 + w.s * 0.2; }
      else { w.y += 0.6 + w.s; if (Math.random() < 0.05) w.ch = String.fromCharCode(48 + Math.floor(Math.random() * 10)); }
      if (w.y > VH + 4) { w.y = -6; w.x = Math.random() * (VW + 40); }
      if (w.y < -8) { w.y = VH + 4; w.x = Math.random() * VW; }
      if (w.x < -10) w.x += VW + 20;
    }
  },
  drawWeather(ctx) {
    for (const w of this.weather) {
      if (w.k === 'snow') { ctx.fillStyle = w.s > 0.7 ? '#ffffff' : 'rgba(255,255,255,.55)'; const z = w.s > 0.85 ? 2 : 1; ctx.fillRect(w.x | 0, w.y | 0, z, z); }
      else if (w.k === 'rain') { ctx.fillStyle = 'rgba(170,190,255,.35)'; ctx.fillRect(w.x | 0, w.y | 0, 1, 5); }
      else if (w.k === 'sparkle') { if ((this.frame + w.s * 60) % 40 < 20) { ctx.fillStyle = w.s > 0.5 ? '#ff9be0' : '#46f0e0'; ctx.fillRect(w.x | 0, w.y | 0, 1, 1); } }
      else { ctx.globalAlpha = 0.25 + w.s * 0.3; Text.draw(ctx, w.ch, w.x, w.y, this.level && this.level.theme === 4 ? '#ff3d5a' : '#00ff9c', 1, 'l', null); ctx.globalAlpha = 1; }
    }
  }
};

// ---------------------------------------------------------------- display setup
const screenCanvas = document.getElementById('screen');
const sctx = screenCanvas.getContext('2d');
const [buf, ctx] = makeCanvas(VW, VH);
let overlay = null, dispW = VW, dispH = VH;

function resize() {
  const touchUI = Input.isTouch;
  const portrait = window.innerHeight > window.innerWidth;
  const availW = window.innerWidth - 8;
  const availH = window.innerHeight - (touchUI && portrait ? 230 : 8);
  let s = Math.min(availW / VW, availH / VH);
  if (s >= 2) { const fs = Math.floor(s); if (s - fs < 0.35) s = fs; }
  s = Math.max(1, s);
  const dpr = window.devicePixelRatio || 1;
  dispW = Math.round(VW * s); dispH = Math.round(VH * s);
  screenCanvas.style.width = dispW + 'px'; screenCanvas.style.height = dispH + 'px';
  screenCanvas.width = Math.round(dispW * dpr); screenCanvas.height = Math.round(dispH * dpr);
  document.getElementById('wrap').style.justifyContent = touchUI && portrait ? 'flex-start' : 'center';
  document.getElementById('wrap').style.paddingTop = touchUI && portrait ? '24px' : '0';
  // CRT overlay: scanlines + vignette, built once per size
  const W = screenCanvas.width, H = screenCanvas.height;
  const [o, ox] = makeCanvas(W, H);
  const rowH = H / VH;
  ox.fillStyle = 'rgba(0,0,0,0.28)';
  if (rowH >= 2) for (let y = 0; y < VH; y++) ox.fillRect(0, Math.floor(y * rowH + rowH * 0.62), W, Math.max(1, Math.round(rowH * 0.38)));
  const g = ox.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ox.fillStyle = g; ox.fillRect(0, 0, W, H);
  overlay = o;
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
Input.bindScreen(screenCanvas, (cx, cy) => {
  const r = screenCanvas.getBoundingClientRect();
  return { x: (cx - r.left) / r.width * VW, y: (cy - r.top) / r.height * VH };
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play') openPause();
});

// ---------------------------------------------------------------- menus
function Menu(items, y, opts = {}) {
  return { items, i: 0, y, rects: [], gap: opts.gap || 12, scale: opts.scale || 1, max: opts.max };
}
function menuUpdate(m, taps) {
  const P = Input.pressed;
  if (P.down) { m.i = (m.i + 1) % m.items.length; G.sfx('menu'); }
  if (P.up) { m.i = (m.i + m.items.length - 1) % m.items.length; G.sfx('menu'); }
  for (const t of taps) m.rects.forEach((r, i) => {
    if (t.x >= r.x && t.x <= r.x + r.w && t.y >= r.y && t.y <= r.y + r.h) { m.i = i; G.sfx('select'); m.items[i].act(); }
  });
  if (P.jump || P.start) { G.sfx('select'); m.items[m.i].act(); return true; }
  return false;
}
function menuDraw(m, cx) {
  m.rects = [];
  const n = m.items.length, max = m.max || n;
  const top = n > max ? clamp(m.i - Math.floor(max / 2), 0, n - max) : 0;
  if (top > 0) Text.draw(ctx, '^', cx, m.y - 9, '#5ef0ff', 1, 'c');
  if (top + max < n) Text.draw(ctx, 'v', cx, m.y + max * m.gap * m.scale - 3, '#5ef0ff', 1, 'c');
  m.items.forEach((it, i) => {
    if (i < top || i >= top + max) { m.rects.push({ x: -99, y: -99, w: 0, h: 0 }); return; }
    const label = typeof it.label === 'function' ? it.label() : it.label;
    const y = m.y + (i - top) * m.gap * m.scale, sel = i === m.i;
    const w = Text.width(label, m.scale);
    if (sel) {
      ctx.fillStyle = 'rgba(255,61,139,.35)'; ctx.fillRect(cx - w / 2 - 10, y - 3, w + 20, 5 * m.scale + 6);
      Text.draw(ctx, '>', cx - w / 2 - 8 + Math.sin(G.frame * 0.2) * 1.5, y, '#ffd84a', m.scale);
    }
    Text.draw(ctx, label, cx, y, sel ? '#ffffff' : '#b8b0e0', m.scale, 'c');
    m.rects.push({ x: cx - w / 2 - 16, y: y - 4, w: w + 32, h: 5 * m.scale + 8 });
  });
}

function optionsMenu(back) {
  const s = G.save;
  const onoff = v => (v ? 'ON' : 'OFF');
  return Menu([
    { label: () => 'CRT FILTER: ' + onoff(s.crt), act: () => { s.crt = !s.crt; G.writeSave(); } },
    { label: () => 'MUSIC: ' + onoff(s.music), act: () => { s.music = !s.music; Sound.setOpt('music', s.music); G.writeSave(); } },
    { label: () => 'SOUND FX: ' + onoff(s.sfx), act: () => { s.sfx = !s.sfx; Sound.setOpt('sfx', s.sfx); G.writeSave(); } },
    ...(s.cleared >= MAIN_STAGES ? [{ label: () => 'MIDNIGHT MODE: ' + onoff(s.midnight), act: () => { s.midnight = !s.midnight; G.writeSave(); } }] : []),
    { label: 'TROPHIES', act: () => { G.trophyBack = back; G.state = 'trophies'; G.trophySel = 0; } },
    { label: () => 'BEST-RUN GHOST: ' + onoff(s.ghost !== false), act: () => { s.ghost = s.ghost === false; G.writeSave(); } },
    { label: () => 'CITY LIGHTS: ' + onoff(s.glow !== false), act: () => { s.glow = s.glow === false; G.writeSave(); } },
    ...(Input.isTouch ? [
      { label: () => 'TOUCH SIZE: ' + ['SMALL', 'MEDIUM', 'LARGE'][s.tsize == null ? 1 : s.tsize], act: () => { s.tsize = ((s.tsize == null ? 1 : s.tsize) + 1) % 3; applyTouchPrefs(); G.writeSave(); } },
      { label: () => 'TOUCH LAYOUT: ' + (s.lefty ? 'LEFT HAND' : 'RIGHT HAND'), act: () => { s.lefty = !s.lefty; applyTouchPrefs(); G.writeSave(); } }
    ] : []),
    { label: () => 'SOUND TEST: ' + SOUND_TEST[G.stIdx || 0][1], act: () => { G.stIdx = ((G.stIdx || 0) + 1) % SOUND_TEST.length; Sound.play(SOUND_TEST[G.stIdx][0]); } },
    { label: () => (G.eraseArm ? 'SURE? PICK AGAIN' : 'ERASE SAVE'), act: () => {
      if (!G.eraseArm) { G.eraseArm = true; return; }
      try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage blocked */ } G.loadSave(); G.eraseArm = false; G.sel = 0; } },
    { label: 'BACK', act: () => { G.eraseArm = false; back(); } }
  ], 56, { gap: 11, max: 8 });
}

// on phones: bigger or smaller buttons, and buttons on the left for left-handed players
function applyTouchPrefs() {
  if (typeof document === 'undefined' || !document.documentElement || !document.documentElement.style) return;
  const s = G.save, root = document.documentElement;
  root.style.setProperty('--ts', String([0.8, 1, 1.25][s.tsize == null ? 1 : s.tsize]));
  root.classList.toggle('lefty', !!s.lefty);
}

function goTitle() {
  G.state = 'title'; G.titleT = 0; Sound.play('title');
  G.menu = Menu([
    { label: () => (G.save.cleared > 0 ? 'CONTINUE' : 'START'), act: () => transition(() => (G.save.story ? goMap() : goStory())) },
    { label: 'OPTIONS', act: () => { G.state = 'options'; G.menu = optionsMenu(goTitle); } }
  ], 128, { gap: 13 });
  G.initWeather(0);
}
function goStory() { G.state = 'story'; G.storyT = 0; Sound.play('map'); }
function goMap() {
  G.state = 'map'; Sound.play('map'); G.texts = []; G.checkTrophies();
  if (!stageOpen(G.sel)) G.sel = lastOpen();
  G.initWeather(0); G.mapPos = null;
}
function openPause() {
  G.state = 'pause'; G.sfx('pause'); if (G.level) Sound.play(THEMES[G.level.theme].song);
  G.menu = Menu([
    { label: 'RESUME', act: () => { G.state = 'play'; } },
    { label: 'RESTART STAGE', act: () => transition(() => G.startStage(G.run.index)) },
    { label: 'OPTIONS', act: () => { G.state = 'options'; G.menu = optionsMenu(openPause); } },
    { label: 'QUIT TO MAP', act: () => transition(goMap) }
  ], 74);
}
function openShop() {
  G.state = 'shop'; G.shopMsg = '';
  const items = SHOP.map(it => ({
    label: () => it.name + '  ' + (G.save.upg[it.id] ? 'OWNED' : it.price), it,
    act: () => {
      const s = G.save;
      if (s.upg[it.id]) { G.shopMsg = 'ALREADY OWNED'; G.sfx('bump'); }
      else if (it.need && !s.upg[it.need]) { G.shopMsg = 'BUY EXTRA HEART FIRST'; G.sfx('bump'); }
      else if ((s.wallet || 0) < it.price) { G.shopMsg = 'NOT ENOUGH BITS'; G.sfx('bump'); }
      else { s.wallet -= it.price; s.upg[it.id] = true; G.writeSave(); G.shopMsg = 'THANK YOU, COME AGAIN!'; G.sfx('tape'); G.flash = 3; G.checkTrophies(); }
    }
  }));
  items.push({ label: 'BACK', act: () => goMap() });
  G.menu = Menu(items, 40, { gap: 12 });
}
function drawShop() {
  drawBG(1, G.frame * 0.5, 12);
  ctx.fillStyle = 'rgba(8,4,20,.55)'; ctx.fillRect(0, 0, VW, VH);
  Text.chrome(ctx, 'TOY SHOP', 160, 10, 3, ['#ffe66b', '#ff9be0', '#ff3d8b'], '#2a0018');
  ctx.drawImage(Art.bit[0], 250, 14); Text.draw(ctx, String(G.save.wallet || 0), 262, 15, '#ffd84a');
  panel(50, 32, 220, 84, '#46f0e0');
  menuDraw(G.menu, 160);
  const it = G.menu.items[G.menu.i].it;
  panel(50, 122, 220, 40, '#ff6fae');
  if (it) it.desc.forEach((l, i) => Text.draw(ctx, l, 160, 129 + i * 9, '#ffffff', 1, 'c'));
  else Text.draw(ctx, 'BITS ARE BANKED WHEN YOU CLEAR A STAGE', 160, 133, '#b8b0e0', 1, 'c');
  if (G.shopMsg) Text.draw(ctx, G.shopMsg, 160, 150, '#ffd84a', 1, 'c');
  // shopkeeper: a friendly robot at the counter
  const y = 136 + Math.round(Math.sin(G.frame * 0.1));
  ctx.drawImage(Art.pip.idle.l, 286, y);
  ctx.drawImage(Art.gift, 14, 142);
}
function drawTrophies() {
  drawBG(3, G.frame * 0.4, 12);
  ctx.fillStyle = 'rgba(8,4,20,.75)'; ctx.fillRect(0, 0, VW, VH);
  const have = G.save.trophies || {}, got = TROPHIES.filter(t => have[t.id]).length;
  Text.draw(ctx, 'TROPHY ROOM  ' + got + '/' + TROPHIES.length, 160, 8, '#ffd84a', 1, 'c');
  TROPHIES.forEach((t, i) => {
    const x = 14 + (i % 2) * 150, y = 19 + Math.floor(i / 2) * 18, on = have[t.id], sel = i === G.trophySel;
    ctx.fillStyle = sel ? 'rgba(255,61,139,.3)' : 'rgba(255,255,255,.05)'; ctx.fillRect(x, y, 144, 16);
    // little cup
    ctx.fillStyle = on ? '#ffd84a' : '#3a2a5a'; ctx.fillRect(x + 4, y + 3, 9, 6); ctx.fillRect(x + 7, y + 9, 3, 3); ctx.fillRect(x + 5, y + 12, 7, 2);
    ctx.fillRect(x + 2, y + 4, 2, 3); ctx.fillRect(x + 13, y + 4, 2, 3);
    if (on) { ctx.fillStyle = '#fff3a0'; ctx.fillRect(x + 5, y + 4, 2, 3); }
    Text.draw(ctx, on ? t.name : '???', x + 20, y + 6, on ? '#ffffff' : '#6a6290');
  });
  const t = TROPHIES[G.trophySel];
  Text.draw(ctx, t.desc, 160, 151, '#9fe3ff', 1, 'c');
  Text.draw(ctx, 'PRESS A TO GO BACK', 160, 164, '#8a82b0', 1, 'c');
}
function drawToasts() {
  if (!G.toasts.length) return;
  const t = G.toasts[0];
  t.t++;
  const slide = Math.min(1, t.t / 12, (150 - t.t) / 12);
  const bar = (G.state === 'play' || G.state === 'pause') && (G.boss || (G.guardian && !G.guardian.dead && G.guardian.state !== 'sleep'));
  const w = Math.max(110, Text.width(t.name) + 30), x = (VW - w) / 2, y = G.state === 'clear' ? Math.round(VH - 24 + (1 - slide) * 30) : Math.round((bar ? 34 : 16) - (1 - slide) * 40);
  panel(Math.round(x), y, w, 22, '#ffd84a');
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(x) + 6, y + 6, 7, 5); ctx.fillRect(Math.round(x) + 8, y + 11, 3, 3); ctx.fillRect(Math.round(x) + 7, y + 14, 5, 2);
  Text.draw(ctx, 'TROPHY GET!', Math.round(x) + 20, y + 4, '#ffd84a');
  Text.draw(ctx, t.name, Math.round(x) + 20, y + 12, '#ffffff');
  if (t.t >= 150) G.toasts.shift();
}
function transition(cb) { if (!G.fade) G.fade = { t: 0, cb, done: false }; }

// ---------------------------------------------------------------- update
function update() {
  Input.update();
  const taps = Input.takeTaps();
  G.frame++;
  if (G.fade) {
    G.fade.t++;
    if (G.fade.t === 18 && !G.fade.done) { G.fade.done = true; G.fade.cb(); }
    if (G.fade.t >= 36) G.fade = null;
    return;
  }
  const P = Input.pressed;
  switch (G.state) {
    case 'title':
      G.titleX += 0.6; G.titleT = (G.titleT || 0) + 1; G.updateWeather();
      menuUpdate(G.menu, taps);
      break;
    case 'options':
      menuUpdate(G.menu, taps);
      break;
    case 'story':
      G.storyT++;
      if ((P.jump || P.start || taps.length) && G.storyT > 30) { G.save.story = true; G.writeSave(); transition(goMap); }
      break;
    case 'map': updateMap(taps); break;
    case 'play': updatePlay(); if (Input.pressed.start || taps.some(t => t.y < 14 && t.x > 280)) openPause(); break;
    case 'dead':
      G.updateWeather(); updateParticles();
      if (--G.deadT <= 0) {
        if (G.level.stage.boss) transition(() => { const d = G.run.deaths; G.startStage(G.run.index); G.run.deaths = d; });
        else transition(() => { G.respawn(); G.state = 'play'; });
        G.deadT = 9999;
      }
      break;
    case 'pause': menuUpdate(G.menu, taps); break;
    case 'bonus': updateBonus(taps); break;
    case 'trophies': {
      const n = TROPHIES.length;
      if (P.down) G.trophySel = (G.trophySel + 2) % n; if (P.up) G.trophySel = (G.trophySel + n - 2) % n;
      if (P.left || P.right) G.trophySel ^= 1;
      if (P.dash || P.start || P.jump || taps.length) { G.sfx('select'); const b = G.trophyBack; G.state = 'options'; G.menu = optionsMenu(b); }
      break;
    }
    case 'shop': G.titleX += 0.5; menuUpdate(G.menu, taps); if (Input.pressed.dash) goMap(); break;
    case 'clear':
      G.result.t++; updateParticles();
      if (G.result.t % 20 === 0 && G.result.t < 200) G.burst(Math.random() * VW + G.cam.x, Math.random() * 80 + G.cam.y, ['#ffd84a', '#ff5a6e', '#5ef0ff'][G.frame % 3], 16);
      if (G.result.t > 50 && (P.dash || taps.some(t => t.x > 160 && t.y > 140)) && !G.result.boss) { const i = G.result.index; transition(() => G.startStage(i)); break; }
      if (G.result.t > 50 && (P.jump || P.start || taps.some(t => !(t.x > 160 && t.y > 140)))) {
        const r = G.result;
        if (r.boss) transition(() => { G.state = 'ending'; G.endT = 0; Sound.play('end'); });
        else if (r.unlock) { G.state = 'unlock'; G.unlockT = 0; G.sfx('tape'); }
        else transition(() => { G.sel = r.index >= MAIN_STAGES ? r.index : Math.min(G.save.cleared, MAIN_STAGES - 1); goMap(); });
      }
      break;
    case 'unlock':
      G.unlockT++;
      if (G.unlockT > 40 && (P.jump || P.start || taps.length)) transition(() => { G.sel = Math.min(G.save.cleared, MAIN_STAGES - 1); goMap(); });
      break;
    case 'ending':
      G.endT++; G.updateWeather();
      if (G.endT > 400 && (P.jump || P.start || taps.length)) transition(goTitle);
      break;
  }
}

function updateMap(taps) {
  const P = Input.pressed;
  let moved = 0;
  if (P.right) moved = 1; if (P.left) moved = -1;
  let go = P.jump, opt = P.start, shop = P.dash, ride = P.up, swap = P.down;
  for (const t of taps) {
    if (t.y > 132 && t.x < 20) moved = -1;
    else if (t.y > 132 && t.x > 296) moved = 1;
    else if (t.y > 140 && t.x > 228 && t.x < 294) go = true;
    else if (t.y > 155 && t.x < 140) swap = true;
    else if (t.y < 18 && t.x > 250) opt = true;
    else if (t.y < 18 && t.x > 188) shop = true;
    else if (t.y < 18 && t.x > 140) ride = true;
    else if (t.y > 16 && t.y < 132) {
      let bi = -1, bd = 14;
      NODES.forEach(([nx, ny], i) => { const d = Math.hypot(t.x - nx, t.y - ny); if (d < bd && stageOpen(i)) { bd = d; bi = i; } });
      if (bi >= 0) { if (bi === G.sel) go = true; else { G.sel = bi; G.sfx('menu'); } }
    }
  }
  if (moved) {
    let n = G.sel + moved;
    while (n >= 0 && n < STAGES.length && !stageOpen(n)) n += moved;
    if (n < 0 || n >= STAGES.length) n = G.sel;
    if (n !== G.sel) { G.sel = n; G.sfx('menu'); }
    else G.sfx('bump');
  }
  G.titleX += 0.5; G.updateWeather();
  for (const t of G.texts) t.life--; G.texts = G.texts.filter(t => t.life > 0);
  if (go) { G.sfx('select'); const i = G.sel; transition(() => G.startStage(i)); }
  else if (opt) { G.state = 'options'; G.menu = optionsMenu(goMap); }
  else if (swap) {
    const cur = CHARS.findIndex(c => c.id === (G.save.char || 'pip'));
    for (let k = 1; k <= CHARS.length; k++) {
      const c = CHARS[(cur + k) % CHARS.length];
      if (c.unlock()) { if (c.id !== (G.save.char || 'pip')) { G.save.char = c.id; G.writeSave(); G.sfx('select'); } else G.sfx('bump'); break; }
    }
  }
  else if (shop) { G.sfx('select'); openShop(); }
  else if (ride) {
    if (bonusUnlocked()) { G.sfx('select'); transition(startBonus); }
    else { G.sfx('bump'); G.popText(160, 20, 'FIND ' + BONUS_TAPES + ' MIXTAPES TO UNLOCK', '#ff9be0'); }
  }
}

function updateParticles() {
  for (const p of G.parts) { p.x += p.vx; p.y += p.vy; p.vy += p.g; p.life--; }
  G.parts = G.parts.filter(p => p.life > 0);
  for (const t of G.texts) { t.y -= 0.5; t.life--; }
  G.texts = G.texts.filter(t => t.life > 0);
}

function updatePlay() {
  const r = G.run, L = G.level;
  if (G.hitStop > 0) { G.hitStop--; return; }
  if (r.intro > 0) r.intro--;
  r.time++;
  if (r.time % 2 === 0 && G.rec.length < 20000) {
    const pl = G.player, f = pl.frame(), code = { idle: 0, run0: 1, run1: 2, run2: 3, run3: 4, jump: 5, fall: 6 }[f] || 0;
    G.rec.push(Math.round(pl.x), Math.round(pl.y), code * 2 + (pl.face > 0 ? 1 : 0));
  }
  G.player.update(G);
  if (G.state !== 'play') return;
  const p = G.player;
  if (G.power > 0) {
    G.power--; Sound.play('power');
    if (G.frame % 2 === 0) G.part(p.x + p.w / 2, p.y + p.h - 3, -p.vx * 0.2, -0.3, ['#ff3d5a', '#ffd84a', '#7dff7a', '#5ef0ff', '#ff6fae'][Math.floor(G.frame / 2) % 5], 20, 0, 2);
    if (G.power < 120 && G.power % 20 === 0) G.sfx('menu');
    if (G.power === 0) Sound.play(THEMES[L.theme].song);
  }

  for (const e of G.enemies) {
    if (e.dead) continue;
    e.update(G);
    if (e.dead || !overlap(p, e)) continue;
    if (e.kind === 'boss' || e.kind === 'guardian') {
      if (e.state === 'dying') continue;
      if (p.vy > 0 && p.y + p.h - e.y < 12) { if (e.hit(G)) { p.vy = -6.2; p.jumpHeld = true; p.airJumps = G.save.cleared >= 2 ? 1 : 0; p.canDash = true; } else p.vy = -4; }
      else G.hurt();
      continue;
    }
    if (G.power > 0) { G.kill(e); if (++G.powerKills >= 5) G.award('walkman'); }
    else if (p.dashT > 0) G.kill(e);
    else if (p.vy > 0 && p.y + p.h - e.y < 9) {
      G.kill(e);
      p.vy = Input.cur.jump ? -6.4 : -4.3; p.jumpHeld = Input.cur.jump;
      p.airJumps = G.save.cleared >= 2 ? 1 : 0; p.canDash = true;
    } else G.hurt();
  }
  G.enemies = G.enemies.filter(e => !e.dead);

  for (const b of G.bullets) { b.update(G); if (!b.dead && !b.harmless && overlap(p, b)) { if (!(b instanceof Laser)) { b.dead = true; if (G.power > 0) G.burst(b.x, b.y, '#ffd84a', 6); } G.hurt(); } }
  G.bullets = G.bullets.filter(b => !b.dead);

  G.updateCrumbles();
  if (G.pager) { G.pager.t++; if (G.pager.t === 1) G.sfx('check'); if (G.pager.t > 420) G.pager = null; }
  G.blinkT++;
  const ph = Math.floor(G.blinkT / 150) % 2;
  if (ph !== BLINK_PHASE) {
    BLINK_PHASE = ph; G.sfx('menu');
    // if a block just appeared inside the player, lift them on top of it
    for (let k = 0; k < 2; k++) {
      const ty = Math.floor((p.y + p.h - 1) / TILE);
      let hit = false;
      for (let tx = Math.floor(p.x / TILE); tx <= Math.floor((p.x + p.w - 0.01) / TILE); tx++) if (isSolid(tileAt(L, tx, ty))) hit = true;
      if (hit) { p.y = ty * TILE - p.h; p.vy = 0; }
    }
  }
  const magnet = G.save.upg.magnet;
  for (const k of G.pickups) {
    k.update();
    if (magnet && k.kind === 'bit') {
      const dx = p.x + 4 - (k.x + 4), dy = p.y + 6 - (k.y + 4), d = Math.hypot(dx, dy);
      if (d < 52) { k.x += dx / d * 2.6; k.y += dy / d * 2.6; }
    }
    if (k.dead || !overlap(p, k)) continue;
    k.dead = true;
    if (k.kind === 'bit') { r.bits++; G.sfx('bit'); G.burst(k.x + 4, k.y + 4, '#ffd84a', 5); }
    else if (k.kind === 'walk') {
      G.power = 480; G.powerKills = 0; G.sfx('power'); Sound.play('power'); G.flash = 3;
      G.burst(k.x + 4, k.y + 4, '#5ef0ff', 18); G.popText(k.x + 4, k.y - 6, 'WALKMAN! TUNE IN', '#5ef0ff');
    }
    else if (k.kind === 'heart') { r.hp = Math.min(r.maxHp, r.hp + 1); G.sfx('heart'); G.popText(k.x + 4, k.y, '+1 HP', '#ff5a6e'); }
    else if (k.kind === 'tape') {
      r.tapes[k.n] = true; G.sfx('tape'); G.flash = 3;
      G.burst(k.x + 6, k.y + 4, '#ff3d8b', 20); G.popText(k.x + 6, k.y - 6, 'MIXTAPE ' + (r.tapes.filter(Boolean).length) + '/3', '#ff9be0');
    }
  }
  G.pickups = G.pickups.filter(k => !k.dead);

  for (const o of G.props) {
    o.update(G);
    if (!overlap(p, o)) continue;
    if (o.kind === 'spring' && p.vy >= 0 && p.y + p.h <= o.y + 13) {
      p.y = o.y - p.h; p.vy = -10.5; p.jumpHeld = false; p.airJumps = G.save.cleared >= 2 ? 1 : 0; p.canDash = true;
      o.sq = 10; G.sfx('spring');
    } else if (o.kind === 'check' && !o.on) {
      o.on = true; r.check = { x: o.x - 1, y: o.y + 6 }; G.sfx('check'); G.burst(o.x + 7, o.y + 4, '#ffd84a', 18);
      G.popText(o.x + 7, o.y - 6, 'CHECKPOINT', '#7dff7a');
      if (r.hp < r.maxHp) r.hp = r.maxHp;
    } else if (o.kind === 'goal' && !o.locked) {
      G.burst(o.x + 12, o.y + 20, '#ffd84a', 30);
      return G.clearStage();
    }
  }
  for (const b of G.bumps) b.t--;
  G.bumps = G.bumps.filter(b => b.t > 0);
  updateParticles();
  G.updateWeather();

  // camera
  const maxX = L.w * TILE - VW;
  const tx = clamp(p.x + 4 - VW / 2 + p.face * 26, 0, Math.max(0, maxX));
  G.cam.x = lerp(G.cam.x, tx, 0.1);
  if (Math.abs(G.cam.x - tx) < 0.1) G.cam.x = tx;
  const ty = clamp(p.y - 104, -40, L.h * TILE - VH);
  G.cam.y = lerp(G.cam.y, ty, 0.08);
  if (G.shakeT > 0) G.shakeT--;
}

// ---------------------------------------------------------------- drawing
function drawBG(ti, camX, camY) {
  const B = Art.bg(ti);
  ctx.drawImage(B.sky, 0, 0);
  if (ti === 0 || ti === 2) drawSkyLife(ti);
  for (const l of B.layers) {
    const ox = -((camX * l.f) % Art.BGW), oy = Math.round(-(camY - 12) * l.f * 0.5);
    let x = Math.floor(ox);
    if (x > 0) x -= Art.BGW;
    for (; x < VW; x += Art.BGW) {
      ctx.drawImage(l.c, x, oy);
      if (l.lights && G.save.glow !== false) drawLights(l.lights, x, oy);
    }
  }
}

// soft glows over lit windows, neon signs and rooftop beacons
function drawLights(lights, x, oy) {
  const f = G.frame;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const L of lights) {
    const lx = x + L[0], ly = oy + L[1], r = L[3];
    if (lx < -r || lx > VW + r) continue;
    let a;
    if (L[5] === 'neon') {
      a = 0.75 + Math.sin(f * 0.07 + L[4]) * 0.12;
      const t = (f + Math.floor(L[4] * 173)) % 420;
      if (t < 14 && (t & 2)) a = 0.15; // a tired tube stutters now and then
    } else if (L[5] === 'beacon') {
      a = (f + Math.floor(L[4] * 40)) % 90 < 45 ? 0.9 : 0.1;
    } else a = 0.55 + Math.sin(f * 0.03 + L[4]) * 0.15 + (((f + L[4] * 50) % 200) < 3 ? -0.3 : 0);
    ctx.globalAlpha = Math.max(0, a);
    ctx.drawImage(Art.glow(L[2], r), Math.round(lx - r), Math.round(ly - r));
  }
  ctx.restore();
}

function drawSkyLife(ti) {
  const f = G.frame;
  // shooting star every few seconds
  const ss = f % 260;
  if (ss < 24) {
    const sx = 40 + ((Math.floor(f / 260) * 97) % 220) + ss * 5, sy = 14 + ((Math.floor(f / 260) * 31) % 40) + ss * 2;
    for (let i = 0; i < 8; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - i / 8) * (1 - ss / 24) + ')'; ctx.fillRect(sx - i * 2.5, sy - i, 1, 1); }
  }
  // a sleigh and its reindeer cross the moon on Christmas Eve
  if (ti === 0) {
    const c = f % 1500;
    if (c < 420) {
      const x = 340 - c * 0.9, y = 30 + Math.sin(c / 30) * 5;
      ctx.fillStyle = '#0b0a26';
      for (let r = 0; r < 3; r++) {
        const rx = x + r * 11, ry = y + Math.sin((c + r * 8) / 6) * 1;
        ctx.fillRect(rx, ry, 7, 3); ctx.fillRect(rx - 1, ry - 2, 2, 2); ctx.fillRect(rx - 2, ry - 4, 1, 2); ctx.fillRect(rx, ry - 4, 1, 2);
        ctx.fillRect(rx + (c % 8 < 4 ? 0 : 1), ry + 3, 1, 2); ctx.fillRect(rx + 5 + (c % 8 < 4 ? 1 : 0), ry + 3, 1, 2);
        if (r === 0) { ctx.fillStyle = '#ff3d5a'; ctx.fillRect(rx - 2, ry - 1, 1, 1); ctx.fillStyle = '#0b0a26'; }
      }
      ctx.fillRect(x + 34, y, 1, 1); ctx.fillRect(x + 36, y - 2, 12, 5); ctx.fillRect(x + 35, y + 4, 15, 1); ctx.fillRect(x + 41, y - 5, 4, 3);
    }
  }
}
function drawLevel() {
  const L = G.level, th = L.theme, T = Art.tiles[th];
  const sx = G.shakeT > 0 ? (Math.random() - 0.5) * G.shakeT : 0, sy = G.shakeT > 0 ? (Math.random() - 0.5) * G.shakeT : 0;
  const cx = Math.round(G.cam.x + sx), cy = Math.round(G.cam.y + sy);
  drawBG(th, G.cam.x, G.cam.y);
  const x0 = Math.max(0, Math.floor(cx / TILE)), x1 = Math.min(L.w - 1, Math.floor((cx + VW) / TILE));
  for (let ty = 0; ty < L.h; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = L.tiles[ty * L.w + tx];
    if (!t) continue;
    let px = tx * TILE - cx, py = ty * TILE - cy;
    const v = (tx * 7 + ty * 13) & 3;
    if (t === T_SOLID) {
      const above = ty > 0 ? L.tiles[(ty - 1) * L.w + tx] : 0;
      ctx.drawImage(isSolid(above) ? T.mid[v] : T.top[v], px, py);
      if (tx > 0 && !isSolid(L.tiles[ty * L.w + tx - 1])) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(px, py, 1, 16); }
      if (tx < L.w - 1 && !isSolid(L.tiles[ty * L.w + tx + 1])) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(px + 15, py, 1, 16); }
    } else if (t === T_PLAT) ctx.drawImage(T.plat, px, py);
    else if (t === T_SPIKE) ctx.drawImage(T.spike, px, py);
    else if (t === T_CONV_L || t === T_CONV_R) {
      ctx.drawImage(T.mid[v], px, py);
      ctx.fillStyle = '#1a1030'; ctx.fillRect(px, py, 16, 6);
      ctx.fillStyle = '#3a2a5a'; ctx.fillRect(px, py + 1, 16, 4);
      const d = t === T_CONV_R ? 1 : -1, off = ((G.frame >> 1) * d) & 7;
      ctx.fillStyle = THEMES[th].accent;
      for (let k = -8; k < 24; k += 8) {
        const ax = px + k + off;
        if (ax < px - 1 || ax > px + 13) continue;
        ctx.fillRect(ax + (d > 0 ? 0 : 2), py + 2, 1, 1); ctx.fillRect(ax + 1, py + 3, 1, 1); ctx.fillRect(ax + (d > 0 ? 0 : 2), py + 4, 1, 1);
      }
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(px, py + 1, 16, 1);
    } else if (t === T_BLINK_A || t === T_BLINK_B) {
      const on = isSolid(t), warn = on && (G.blinkT % 150) > 115 && (G.frame >> 2) % 2;
      const col = t === T_BLINK_A ? '#ff3d8b' : '#39a0ff';
      if (on && !warn) {
        ctx.fillStyle = col; ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#1a1030'; ctx.fillRect(px + 2, py + 2, 12, 12);
        ctx.fillStyle = col; ctx.fillRect(px + 4, py + 4, 8, 8);
        ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(px, py, 16, 1);
      } else {
        ctx.strokeStyle = col; ctx.globalAlpha = warn ? 0.8 : 0.35;
        ctx.setLineDash && ctx.setLineDash([2, 2]); ctx.strokeRect(px + 0.5, py + 0.5, 15, 15); ctx.setLineDash && ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
    } else if (t === T_CRUMBLE) {
      const c = G.crumbles.find(c => c.tx === tx && c.ty === ty && !c.gone);
      ctx.drawImage(T.crumble, px + (c ? ((G.frame >> 1) % 2 ? 1 : -1) : 0), py);
    }
    else {
      const b = G.bumps.find(b => b.tx === tx && b.ty === ty);
      if (b) py -= Math.sin((b.t / 8) * Math.PI) * 5;
      ctx.drawImage(t === T_GIFT ? Art.gift : Art.giftUsed, px, py);
      if (t === T_GIFT && G.frame % 90 < 8) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(px + 2 + (G.frame % 90), py + 2, 2, 12); }
    }
  }
  const vis = o => o.x + 40 > cx && o.x - 40 < cx + VW;
  for (const o of G.props) if (vis(o)) o.draw(ctx, G, cx, cy);
  for (const k of G.pickups) if (vis(k)) k.draw(ctx, G, cx, cy);
  for (const e of G.enemies) if (vis(e)) e.draw(ctx, G, cx, cy);
  if (G.ghost) {
    const k = Math.floor(G.run.time / 2) * 3, d = G.ghost.d;
    if (k + 2 < d.length) {
      const names = ['idle', 'run0', 'run1', 'run2', 'run3', 'jump', 'fall'], code = d[k + 2];
      const spr = (Art.chars[G.ghost.c] || Art.pip)[names[code >> 1]] || Art.pip.idle;
      ctx.globalAlpha = 0.45;
      ctx.drawImage(code & 1 ? spr.w : spr.wl, Math.round(d[k] + 4 - 6 - cx), Math.round(d[k + 1] + 12 - 14 - cy));
      ctx.globalAlpha = 1;
    }
  }
  if (G.state !== 'dead' && G.power > 0) {
    const pl = G.player, gc = ['#ff3d5a', '#ffd84a', '#7dff7a', '#5ef0ff'][Math.floor(G.frame / 6) % 4];
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8;
    ctx.drawImage(Art.glow(gc, 16), Math.round(pl.x + pl.w / 2 - cx - 16), Math.round(pl.y + pl.h / 2 - cy - 16)); ctx.restore();
  }
  if (G.state !== 'dead') G.player.draw(ctx, G, cx, cy);
  for (const b of G.bullets) b.draw(ctx, G, cx, cy);
  for (const p of G.parts) { ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), p.s, p.s); }
  ctx.globalAlpha = 1;
  for (const t of G.texts) { ctx.globalAlpha = Math.min(1, t.life / 20); Text.draw(ctx, t.txt, t.x - cx, t.y - cy, t.c, 1, 'c'); }
  ctx.globalAlpha = 1;
  const fg = Art.bg(th).fg;
  if (fg) { let x = -Math.floor((G.cam.x * 1.25) % Art.BGW); for (; x < VW; x += Art.BGW) ctx.drawImage(fg, x, VH - 30 + Math.round((12 - G.cam.y) * 0.6)); }
  G.drawWeather(ctx);
}

function drawHUD() {
  const r = G.run, th = THEMES[G.level.theme];
  ctx.fillStyle = 'rgba(8,4,20,.6)'; ctx.fillRect(0, 0, VW, 13);
  ctx.fillStyle = th.hud; ctx.globalAlpha = 0.5; ctx.fillRect(0, 13, VW, 1); ctx.globalAlpha = 1;
  for (let i = 0; i < r.maxHp; i++) ctx.drawImage(i < r.hp ? Art.heart : Art.heartEmpty, 4 + i * 9, 3);
  const bx = 6 + r.maxHp * 9;
  ctx.drawImage(Art.bit[0], bx, 3);
  Text.draw(ctx, 'x' + pad(r.bits, 3), bx + 10, 4, '#ffd84a');
  for (let i = 0; i < 3; i++) ctx.drawImage(r.tapes[i] ? Art.tape : Art.tapeEmpty, bx + 32 + i * 14, 3);
  Text.draw(ctx, G.level.stage.id === 'XX' ? 'BOSS' : G.level.stage.daily ? 'DAILY' : G.level.stage.id, bx + 78, 4, th.hud);
  Text.draw(ctx, fmtTime(r.time), 272, 4, '#ffffff', 1, 'r');
  if (!Input.isTouch) Text.draw(ctx, 'P PAUSE', 316, 4, '#6a6290', 1, 'r');
  if (Input.isTouch) { ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(286, 2, 30, 9); Text.draw(ctx, 'II', 301, 4, '#fff', 1, 'c'); }
  if (G.power > 0 && !(G.power < 120 && G.frame % 10 < 5)) {
    ctx.drawImage(Art.walkman, 4, 17);
    ctx.fillStyle = 'rgba(8,4,20,.7)'; ctx.fillRect(16, 20, 52, 5);
    ctx.fillStyle = ['#ff3d5a', '#ffd84a', '#7dff7a', '#5ef0ff'][Math.floor(G.frame / 6) % 4]; ctx.fillRect(17, 21, Math.ceil(50 * G.power / 480), 3);
  }
  const gd = G.guardian;
  if (gd && !gd.dead && gd.state !== 'sleep') {
    Text.draw(ctx, gd.name, 160, 18, th.accent, 1, 'c');
    ctx.fillStyle = '#1a1030'; ctx.fillRect(110, 25, 100, 5);
    ctx.fillStyle = th.accent; ctx.fillRect(111, 26, 98 * Math.max(0, gd.hp) / gd.maxHp, 3);
  }
  if (G.boss) {
    const b = G.boss;
    Text.draw(ctx, 'KRAMPUS.EXE', 160, 18, '#ff3d5a', 1, 'c');
    ctx.fillStyle = '#1a1030'; ctx.fillRect(100, 25, 120, 5);
    ctx.fillStyle = '#ff3d5a'; ctx.fillRect(101, 26, 118 * Math.max(0, b.hp) / b.maxHp, 3);
  }
  if (G.pager) drawPager();
  if (G.boss && G.boss.state === 'intro') drawErrorWindow(G.boss.t);
  if (G.boss && !G.boss.dead && G.boss.state === 'dying' && G.boss.t > 120) drawBlueScreen(G.boss.t - 120);
  if (r.intro > 0) {
    const a = Math.min(1, r.intro / 20);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(8,4,20,.7)'; ctx.fillRect(0, 62, VW, 54);
    ctx.fillStyle = th.accent; ctx.fillRect(0, 62, VW, 1); ctx.fillRect(0, 115, VW, 1);
    const st = G.level.stage;
    Text.draw(ctx, st.boss ? 'FINAL STAGE' : st.daily ? 'DAILY RUN - ' + st.label : 'WORLD ' + st.id, 160, 68, th.hud, 1, 'c');
    Text.draw(ctx, th.name, 160, 78, '#ffffff', 2, 'c');
    Text.draw(ctx, th.tag, 160, 94, '#b8b0e0', 1, 'c');
    if (!st.boss) Text.draw(ctx, 'S RANK: UNDER ' + fmtTime(G.level.w * 26).split('.')[0] + ', NO RETRIES, ALL 3 TAPES', 160, 105, '#ffd84a', 1, 'c');
    ctx.globalAlpha = 1;
  }
}

function drawPager() {
  const p = G.pager;
  if (p.t < 0) return;
  const slide = Math.min(1, p.t / 15, (420 - p.t) / 15), x = 84, y = Math.round(VH - 44 * slide);
  ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 2, y - 2, 156, 44);
  ctx.fillStyle = '#3a3550'; ctx.fillRect(x, y, 152, 40);
  ctx.fillStyle = '#5a5570'; ctx.fillRect(x, y, 152, 2);
  ctx.fillStyle = '#9bbc6f'; ctx.fillRect(x + 6, y + 6, 140, 26);
  ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 26; i += 2) ctx.fillRect(x + 6, y + 6 + i, 140, 1);
  const shown = Math.floor(p.t / 1.5);
  let n = 0;
  p.lines.forEach((l, i) => { Text.draw(ctx, l.slice(0, Math.max(0, shown - n)), x + 10, y + 10 + i * 9, '#1e2a12', 1, 'l', null); n += l.length; });
  ctx.fillStyle = G.frame % 30 < 15 ? '#ff3d5a' : '#5a1a2a'; ctx.fillRect(x + 140, y + 35, 4, 2);
  Text.draw(ctx, 'PAGE', x + 6, y + 34, '#b8b0e0', 1, 'l', null);
}
function drawErrorWindow(t) {
  if (t < 20) return;
  const x = 70, y = 56, w = 180, h = 66;
  ctx.fillStyle = '#000'; ctx.fillRect(x + 3, y + 3, w, h);
  ctx.fillStyle = '#c0c0c0'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y, 1, h);
  ctx.fillStyle = '#404040'; ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x + w - 1, y, 1, h);
  const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#000080'); g.addColorStop(1, '#1084d0');
  ctx.fillStyle = g; ctx.fillRect(x + 3, y + 3, w - 6, 10);
  Text.draw(ctx, 'KRAMPUS.EXE', x + 6, y + 6, '#ffffff', 1, 'l', null);
  ctx.fillStyle = '#c0c0c0'; ctx.fillRect(x + w - 13, y + 4, 9, 8); Text.draw(ctx, 'X', x + w - 10, y + 5, '#000', 1, 'l', null);
  // warning icon
  ctx.fillStyle = '#ff0000'; ctx.beginPath(); ctx.arc(x + 18, y + 30, 8, 0, 7); ctx.fill();
  Text.draw(ctx, 'X', x + 17, y + 28, '#ffffff', 1, 'l', null);
  const lines = ['HO HO... NO.', 'THE LAST GIFT IS MINE NOW,', 'LITTLE TIN COURIER.'];
  const shown = Math.floor((t - 20) / 2);
  let n = 0;
  lines.forEach((l, i) => { Text.draw(ctx, l.slice(0, Math.max(0, shown - n)), x + 32, y + 20 + i * 9, '#000000', 1, 'l', null); n += l.length; });
  // OK button
  ctx.fillStyle = '#000'; ctx.fillRect(x + 74, y + 50, 34, 12); ctx.fillStyle = '#c0c0c0'; ctx.fillRect(x + 74, y + 50, 33, 11);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + 74, y + 50, 33, 1); ctx.fillRect(x + 74, y + 50, 1, 11);
  Text.draw(ctx, 'OK', x + 91, y + 53, '#000', 1, 'c', null);
}
function drawBlueScreen(t) {
  ctx.fillStyle = '#0000aa'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = '#aaaaaa'; ctx.fillRect(130, 38, 60, 9);
  Text.draw(ctx, 'KRAMPUS', 160, 40, '#0000aa', 1, 'c', null);
  const lines = ['A FATAL EXCEPTION HAS OCCURRED IN', 'KRAMPUS.EXE. THE PROGRAM HAS BEEN', 'DELETED BY A SMALL TIN ROBOT.', '',
    '* CHRISTMAS WILL NOW CONTINUE.', '* YOU WILL LOSE NO GIFTS.', '', 'RESTARTING CHRISTMAS ' + '.'.repeat(1 + Math.floor(t / 20) % 3) + (G.frame % 40 < 20 ? '_' : ' ')];
  lines.forEach((l, i) => Text.draw(ctx, l, 36, 60 + i * 10, '#ffffff', 1, 'l', null));
}
function panel(x, y, w, h, accent) {
  ctx.fillStyle = 'rgba(10,6,28,.88)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = accent; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); ctx.fillRect(x, y, 1, h); ctx.fillRect(x + w - 1, y, 1, h);
  ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 1, y + 1, w - 2, 1);
}

function drawLogo(y) {
  Text.chrome(ctx, 'SLEIGHBYTE', 150, y, 4, ['#ffffff', '#9fe3ff', '#5a7ad8', '#ffd0f0', '#ffffff']);
  const bob = Math.sin(G.frame * 0.08) * 1.5;
  Text.chrome(ctx, "'96", 264, y + 6 + bob, 3, ['#ffe66b', '#ff6fae', '#ff3d8b'], '#2a0018');
}

function drawTitle() {
  drawBG(0, G.titleX * 2, 12);
  // snowy ground strip with Pip running
  const T = Art.tiles[0];
  for (let x = -(Math.floor(G.titleX * 2) % 16); x < VW; x += 16) { ctx.drawImage(T.top[(x >> 4) & 3], x, 164); }
  const fr = 'run' + (Math.floor(G.frame / 6) % 4);
  ctx.drawImage(hero().spr[fr].r, 60, 150);
  ctx.drawImage(Art.enemySprites[0].walker[Math.floor(G.frame / 10) % 2].l, 250 - (G.frame % 400) * 0.2, 152);
  G.drawWeather(ctx);
  const drop = Math.max(0, 60 - G.titleT * 2.2), bounce = drop > 0 ? 0 : Math.abs(Math.sin(Math.min(G.titleT - 27, 30) / 30 * Math.PI)) * Math.max(0, 6 - (G.titleT - 27) * 0.2);
  drawLogo(30 - drop - bounce);
  if (G.titleT % 240 < 30) { // shine sweep across the logo
    const sx = 60 + (G.titleT % 240) * 7;
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(sx, 26); ctx.lineTo(sx + 8, 26); ctx.lineTo(sx - 4, 54); ctx.lineTo(sx - 12, 54); ctx.fill(); ctx.restore();
  }
  Text.draw(ctx, 'A CHRISTMAS CARTRIDGE', 160, 60, '#ffd84a', 1, 'c');
  Text.draw(ctx, '4 WORLDS - 9 STAGES - 24 MIXTAPES', 160, 70, '#b8b0e0', 1, 'c');
  panel(105, 118, 110, 38, '#ff3d8b');
  menuDraw(G.menu, 160);
  ctx.fillStyle = 'rgba(8,4,20,.6)'; ctx.fillRect(0, 168, VW, 12);
  Text.draw(ctx, Input.isTouch ? 'D-PAD MOVE - A JUMP - B DASH' : 'ARROWS MOVE - Z JUMP - X DASH - ENTER START', 160, 172, '#8a82b0', 1, 'c');
}

function drawStory() {
  ctx.fillStyle = '#05040d'; ctx.fillRect(0, 0, VW, VH);
  G.drawWeather(ctx);
  const lines = ["DECEMBER 24TH, 1996.", '', 'THE VERY LAST GIFT OF THE NIGHT', 'FELL THROUGH A CRACK IN THE WORLD', 'AND INTO THE GLITCH.', '',
    'PIP, THE TIN COURIER, MUST CHASE IT', 'THROUGH FOUR WORLDS BEFORE MIDNIGHT...', '', '...AND SOMETHING WITH HORNS IS', 'WAITING AT THE END OF THE LINE.'];
  const shown = Math.floor(G.storyT / 2);
  let n = 0;
  lines.forEach((l, i) => {
    const part = l.slice(0, Math.max(0, shown - n)); n += l.length + 4;
    Text.draw(ctx, part, 160, 30 + i * 10, i === 0 ? '#ffd84a' : '#d8d0ff', 1, 'c');
  });
  if (G.storyT > 30 && G.frame % 60 < 40) Text.draw(ctx, 'PRESS A', 160, 160, '#ff3d8b', 1, 'c');
}

// ---------------------------------------------------------------- overworld map
const NODES = [[30, 112], [64, 96], [98, 78], [132, 60], [168, 80], [202, 98], [238, 82], [264, 58], [292, 46], [36, 44], [70, 30], [286, 112]];
let worldMapCanvas = null;
function buildWorldMap() {
  const [c, x] = makeCanvas(VW, VH), R = RNG(4242);
  x.fillStyle = '#16245e'; x.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 120; i++) { x.fillStyle = 'rgba(120,160,255,.18)'; x.fillRect(R.int(0, VW), R.int(16, 132), R.int(3, 7), 1); }
  const blob = (cx, cy, rx, ry, fill, edge) => {
    x.fillStyle = edge; x.beginPath(); x.ellipse(cx, cy + 3, rx + 2, ry + 2, 0, 0, 7); x.fill();
    x.fillStyle = fill; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
  };
  // frost island
  blob(48, 104, 40, 22, '#e8f0ff', '#8aa8d8');
  for (let i = 0; i < 9; i++) { const px = 18 + i * 7 + R.int(0, 3), py = 100 + R.int(-6, 10); x.fillStyle = '#1f5a3a'; x.beginPath(); x.moveTo(px, py - 8); x.lineTo(px - 4, py); x.lineTo(px + 4, py); x.fill(); x.fillStyle = '#fff'; x.fillRect(px - 1, py - 8, 2, 2); }
  // mall island
  blob(114, 70, 32, 20, '#f7b6d2', '#a8508a');
  x.fillStyle = '#46f0e0'; x.fillRect(102, 58, 22, 10); x.fillStyle = '#7a4aa8'; x.fillRect(104, 61, 4, 7); x.fillRect(112, 61, 4, 7); x.fillRect(120, 61, 2, 7);
  x.fillStyle = '#ff6fae'; x.fillRect(100, 56, 26, 2);
  x.strokeStyle = '#2a1446'; x.lineWidth = 2; x.beginPath(); x.moveTo(138, 74); x.lineTo(139, 62); x.stroke(); x.lineWidth = 1;
  for (let a = 0; a < 5; a++) { x.beginPath(); x.moveTo(139, 62); x.lineTo(139 + Math.cos(a * 1.25 + 3.4) * 7, 62 + Math.sin(a * 1.25 + 3.4) * 4 + 2); x.stroke(); }
  // rooftop island
  blob(186, 92, 34, 20, '#3a2160', '#1a0830');
  for (let i = 0; i < 8; i++) { const bh = R.int(8, 18), bx = 160 + i * 7; x.fillStyle = '#1a0830'; x.fillRect(bx, 96 - bh, 6, bh); for (let w = 0; w < 4; w++) { x.fillStyle = R() < 0.5 ? '#ffd36b' : '#6bf0ff'; x.fillRect(bx + 1 + (w % 2) * 3, 98 - bh + Math.floor(w / 2) * 4, 1, 2); } }
  // cyber island
  blob(252, 70, 30, 20, '#02140e', '#00ff9c');
  x.strokeStyle = 'rgba(0,255,156,.5)';
  for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(252 + i * 7, 54); x.lineTo(252 + i * 7, 86); x.stroke(); }
  for (let j = 0; j < 4; j++) { x.beginPath(); x.moveTo(224, 58 + j * 8); x.lineTo(280, 58 + j * 8); x.stroke(); }
  // boss rock with a horned monitor
  blob(294, 40, 18, 14, '#3a0010', '#ff3d5a');
  x.fillStyle = '#d8cfb0'; x.fillRect(287, 24, 14, 11); x.fillStyle = '#10061a'; x.fillRect(289, 26, 10, 7);
  x.fillStyle = '#ff3d5a'; x.fillRect(290, 28, 2, 1); x.fillRect(296, 28, 2, 1);
  x.fillStyle = '#3a2018'; x.fillRect(285, 20, 2, 5); x.fillRect(301, 20, 2, 5);
  return c;
}
function stageName(i) { const st = STAGES[i]; return st.boss ? 'FINAL STAGE' : st.id; }
function drawMap() {
  if (!worldMapCanvas) worldMapCanvas = buildWorldMap();
  ctx.drawImage(worldMapCanvas, 0, 0);
  // animated wave glints
  for (let i = 0; i < 14; i++) { const wx = (i * 53 + G.frame * 0.3) % VW, wy = 22 + (i * 37) % 110; ctx.fillStyle = 'rgba(200,220,255,' + (0.2 + 0.2 * Math.sin(G.frame * 0.05 + i)) + ')'; ctx.fillRect(Math.round(wx), wy, 4, 1); }
  const secretOpen = stageOpen(MAIN_STAGES);
  // secret island appears once it can be reached
  if (secretOpen) {
    ctx.fillStyle = '#306230'; ctx.beginPath(); ctx.ellipse(54, 40, 30, 14, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#9bbc0f'; ctx.beginPath(); ctx.ellipse(54, 38, 28, 12, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#306230'; ctx.fillRect(50, 28, 2, 8); ctx.fillRect(46, 26, 10, 3);
  } else if (tapeCount() >= 6) {
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.ellipse(54, 38, 22, 9, 0, 0, 7); ctx.fill();
    Text.draw(ctx, '?', 54, 36, '#ffffff', 1, 'c');
  }
  // arcade island for the Daily Run
  if (stageOpen(MAIN_STAGES + 2)) {
    ctx.fillStyle = '#0a0620'; ctx.beginPath(); ctx.ellipse(290, 116, 22, 10, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a2a8a'; ctx.beginPath(); ctx.ellipse(290, 114, 20, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1a1030'; ctx.fillRect(296, 98, 10, 16); ctx.fillStyle = '#ff3d8b'; ctx.fillRect(297, 99, 8, 3);
    ctx.fillStyle = G.frame % 20 < 10 ? '#5ef0ff' : '#46f0e0'; ctx.fillRect(298, 103, 6, 4); ctx.fillStyle = '#ffd84a'; ctx.fillRect(298, 109, 2, 2);
    Text.draw(ctx, 'DAILY', 290, 124, '#ff9be0', 1, 'c');
  }
  // paths
  const dot = (ax, ay, bx, by, col) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 5); for (let k = 1; k < n; k++) { ctx.fillStyle = col; ctx.fillRect(Math.round(ax + (bx - ax) * k / n) - 1, Math.round(ay + (by - ay) * k / n) - 1, 2, 2); } };
  for (let i = 0; i < MAIN_STAGES - 1; i++) { const [ax, ay] = NODES[i], [bx, by] = NODES[i + 1]; dot(ax, ay, bx, by, stageDone(i) ? '#ffd84a' : 'rgba(255,255,255,.35)'); }
  if (secretOpen) { dot(64, 96, 36, 44, '#9bbc0f'); dot(36, 44, 70, 30, stageDone(MAIN_STAGES) ? '#ffd84a' : 'rgba(255,255,255,.35)'); }
  // nodes
  for (let i = 0; i < STAGES.length; i++) {
    if (STAGES[i].daily ? !stageOpen(i) : (i >= MAIN_STAGES && !secretOpen)) continue;
    const [x, y] = NODES[i], open = stageOpen(i), col = THEMES[STAGES[i].theme].accent;
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 6, y - 5, 12, 10);
    ctx.fillStyle = open ? col : '#3a2a5a'; ctx.fillRect(x - 5, y - 4, 10, 8);
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x - 5, y - 4, 10, 1);
    if (stageDone(i)) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff3a0'; ctx.fillRect(x - 2, y - 2, 2, 1); }
    else if (!open) { ctx.fillStyle = '#6a6290'; ctx.fillRect(x - 2, y - 1, 4, 3); ctx.fillRect(x - 1, y - 3, 2, 2); }
  }
  // Pip walks between nodes
  const [tx, ty] = NODES[G.sel];
  if (!G.mapPos) G.mapPos = { x: tx, y: ty };
  G.mapPos.x = lerp(G.mapPos.x, tx, 0.18); G.mapPos.y = lerp(G.mapPos.y, ty, 0.18);
  const walking = Math.abs(G.mapPos.x - tx) + Math.abs(G.mapPos.y - ty) > 1;
  const h = hero(), spr = walking ? h.spr['run' + (Math.floor(G.frame / 5) % 4)] : h.spr.idle;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(Math.round(G.mapPos.x) - 4, Math.round(G.mapPos.y) + 3, 8, 2);
  ctx.drawImage(tx < G.mapPos.x - 0.5 ? spr.l : spr.r, Math.round(G.mapPos.x) - 6, Math.round(G.mapPos.y) - 12 + (walking ? 0 : Math.round(Math.sin(G.frame * 0.15))));
  G.drawWeather(ctx);

  // top bar
  ctx.fillStyle = 'rgba(8,4,20,.75)'; ctx.fillRect(0, 0, VW, 16);
  Text.draw(ctx, 'WORLD MAP', 6, 5, '#ffffff');
  const total = tapeCount();
  ctx.drawImage(Art.tape, 52, 4); Text.draw(ctx, total + '/' + (tapeCount() >= SECRET_TAPES ? TOTAL_TAPES : 24), 68, 5, '#ff9be0');
  ctx.drawImage(Art.bit[0], 100, 4); Text.draw(ctx, String(G.save.wallet || 0), 110, 5, '#ffd84a');
  const ru = bonusUnlocked();
  ctx.fillStyle = ru ? 'rgba(94,240,255,.25)' : 'rgba(255,255,255,.06)'; ctx.fillRect(142, 3, 44, 10);
  Text.draw(ctx, ru ? 'SLEIGH' : 'LOCKED', 164, 5, ru ? '#9fe3ff' : '#6a6290', 1, 'c');
  for (const t of G.texts) { Text.draw(ctx, t.txt, t.x, t.y + 10, t.c, 1, 'c'); }
  ctx.fillStyle = 'rgba(255,216,74,.25)'; ctx.fillRect(190, 3, 60, 10); Text.draw(ctx, 'TOY SHOP', 220, 5, '#ffd84a', 1, 'c');
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(256, 3, 60, 10); Text.draw(ctx, 'OPTIONS', 286, 5, '#fff', 1, 'c');

  // bottom info panel
  const st = STAGES[G.sel].daily ? dailyStage() : STAGES[G.sel], th = THEMES[st.theme];
  ctx.fillStyle = 'rgba(8,4,20,.85)'; ctx.fillRect(0, 132, VW, 48);
  ctx.fillStyle = th.accent; ctx.fillRect(0, 132, VW, 1);
  Text.draw(ctx, '<', 10, 150, G.sel > 0 ? '#ffffff' : '#4a4270', 2, 'c');
  Text.draw(ctx, '>', 310, 150, G.sel < lastOpen() ? '#ffffff' : '#4a4270', 2, 'c');
  Text.draw(ctx, (st.boss ? 'FINAL STAGE' : st.daily ? 'DAILY RUN ' + st.label : 'WORLD ' + st.id) + ' - ' + th.name, 24, 137, th.hud);
  const tp = G.save.tapes[st.id] || [false, false, false];
  if (!st.boss && !st.daily) for (let i = 0; i < 3; i++) ctx.drawImage(tp[i] ? Art.tape : Art.tapeEmpty, 24 + i * 14, 147);
  const best = G.save.best[st.id], rank = G.save.ranks[st.id];
  Text.draw(ctx, (st.daily ? 'TODAY\'S BEST ' : 'BEST ') + (best ? fmtTime(best) : '--:--') + '   RANK ' + (rank || '-'), st.boss || st.daily ? 24 : 70, 149, '#ffffff');
  Text.draw(ctx, h.name + ' (DOWN TO SWAP)', 24, 161, '#8a82b0');
  if (st.daily) Text.draw(ctx, 'A NEW LAYOUT AND WORLD EVERY DAY', 24, 170, '#ff9be0');
  else if (tapeCount() < SECRET_TAPES && G.sel >= MAIN_STAGES - 1) Text.draw(ctx, 'FIND ' + SECRET_TAPES + ' MIXTAPES FOR A SECRET...', 24, 170, '#8bac0f');
  else Text.draw(ctx, (Input.isTouch ? 'B' : 'X') + ': SHOP   UP: SLEIGH RIDE', 24, 170, '#6a6290');
  ctx.fillStyle = th.accent; ctx.globalAlpha = 0.35 + Math.sin(G.frame * 0.1) * 0.15; ctx.fillRect(232, 146, 58, 22); ctx.globalAlpha = 1;
  Text.draw(ctx, 'PLAY', 261, 152, '#ffffff', 2, 'c');
}

function drawClear() {
  const r = G.result, t = r.t;
  ctx.fillStyle = 'rgba(8,4,20,' + Math.min(0.75, t / 40) + ')'; ctx.fillRect(0, 0, VW, VH);
  if (t < 10) return;
  panel(70, 22, 180, 136, '#ffd84a');
  Text.draw(ctx, r.boss ? 'KRAMPUS.EXE DELETED!' : 'STAGE ' + r.id + ' CLEAR!', 160, 32, '#ffd84a', r.boss ? 1 : 2, 'c');
  const rows = [['TIME', fmtTime(r.time) + (r.newBest ? ' NEW!' : '')], ['BITS BANKED', '+' + r.bits], ['MIXTAPES', r.boss ? '-' : r.tapes + '/3'], ['RETRIES', String(r.deaths)]];
  rows.forEach(([a, b], i) => {
    if (t < 25 + i * 12) return;
    Text.draw(ctx, a, 90, 56 + i * 14, '#b8b0e0');
    Text.draw(ctx, b, 230, 56 + i * 14, '#ffffff', 1, 'r');
  });
  if (t > 80) {
    const s = t < 90 ? 6 - (t - 80) * 0.2 : 4;
    Text.draw(ctx, 'RANK', 120, 122, '#b8b0e0', 1, 'c');
    Text.draw(ctx, r.rank, 160, 132 - s * 2.5 + 10, { S: '#ffd84a', A: '#5ef0ff', B: '#7dff7a', C: '#ff9be0' }[r.rank], Math.round(s), 'c');
  }
  if (t > 50) { Text.draw(ctx, 'A: CONTINUE', 112, 148, G.frame % 60 < 40 ? '#ff3d8b' : '#b8b0e0', 1, 'c'); if (!r.boss) Text.draw(ctx, 'B: RETRY', 208, 148, '#5ef0ff', 1, 'c'); }
}

function drawUnlock() {
  const ab = G.result.unlock, t = G.unlockT;
  ctx.fillStyle = '#05040d'; ctx.fillRect(0, 0, VW, VH);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + t * 0.01;
    ctx.fillStyle = i % 2 ? 'rgba(255,61,139,.12)' : 'rgba(94,240,255,.10)';
    ctx.beginPath(); ctx.moveTo(160, 70); ctx.lineTo(160 + Math.cos(a) * 300, 70 + Math.sin(a) * 300); ctx.lineTo(160 + Math.cos(a + 0.22) * 300, 70 + Math.sin(a + 0.22) * 300); ctx.fill();
  }
  Text.draw(ctx, 'NEW CHIP INSTALLED', 160, 24, '#ffd84a', 1, 'c');
  // chip icon
  const y = 46 + Math.sin(t * 0.08) * 2;
  ctx.fillStyle = '#1a1030'; ctx.fillRect(140, y, 40, 28);
  ctx.fillStyle = '#2fa050'; ctx.fillRect(141, y + 1, 38, 26);
  ctx.fillStyle = '#c4cee4'; for (let i = 0; i < 5; i++) { ctx.fillRect(144 + i * 7, y - 3, 3, 3); ctx.fillRect(144 + i * 7, y + 28, 3, 3); }
  ctx.fillStyle = '#1a1030'; ctx.fillRect(150, y + 7, 20, 14);
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(152, y + 9, 2, 2);
  Text.draw(ctx, ab.name, 160, 92, '#ffffff', 2, 'c');
  ab.lines.forEach((l, i) => Text.draw(ctx, l, 160, 112 + i * 10, '#b8b0e0', 1, 'c'));
  if (t > 40 && G.frame % 60 < 40) Text.draw(ctx, 'PRESS A', 160, 160, '#ff3d8b', 1, 'c');
}

function drawEnding() {
  drawBG(0, G.endT * 0.8, 12);
  G.drawWeather(ctx);
  const total = tapeCount();
  const lines = ['THE GLITCH FADES TO STATIC.', '', 'PIP CARRIES THE LAST GIFT HOME', 'JUST AS THE CLOCK STRIKES TWELVE.', '', 'MERRY CHRISTMAS!', '',
    'MIXTAPES FOUND: ' + total + '/' + TOTAL_TAPES, total < TOTAL_TAPES ? 'SOME TAPES ARE STILL OUT THERE...' : 'EVERY TAPE FOUND. TOTALLY RADICAL.'];
  ctx.fillStyle = 'rgba(8,4,20,.6)'; ctx.fillRect(30, 0, 260, VH);
  // story text, then the cast roll scrolls up underneath it
  const scroll = Math.max(0, G.endT - 300) * 0.45;
  const off = Math.max(0, 200 - G.endT * 0.6) - scroll;
  lines.forEach((l, i) => Text.draw(ctx, l, 160, 20 + off + i * 12, l === 'MERRY CHRISTMAS!' ? '#ffd84a' : '#ffffff', l === 'MERRY CHRISTMAS!' ? 2 : 1, 'c'));
  const E = Art.enemySprites, an = Math.floor(G.frame / 10) % 2;
  const cast = [
    ['THE COURIERS', null], ['PIP', Art.chars.pip.idle.r], ['BOLT', Art.chars.bolt.idle.r], ['DOT', Art.chars.dot.idle.r],
    ['THE TROUBLEMAKERS', null], ['CLACKER', E[0].walker[an].r], ['SNOW DRONE', E[0].flyer[an].r], ['CART BOT', E[1].walker[an].r],
    ['FLOPPY FLYER', E[1].flyer[an].r], ['PIGEON BOT', E[2].walker[an].r], ['BAT DRONE', E[2].flyer[an].r], ['GLITCH CUBE', E[3].walker[an].r],
    ['VIRUS ORB', E[3].flyer[an].r], ['HOPPER', E[1].hopper.r], ['TURRET', E[2].turret.r],
    ['THE GUARDIANS', null], ['TIN TITAN', E[0].walker[an].r, 2], ['CART KING', E[1].walker[an].r, 2], ['NEON GARGOYLE', E[2].walker[an].r, 2], ['PIXEL OGRE', E[5].walker[an].r, 2],
    ['AND INTRODUCING', null], ['KRAMPUS.EXE', 'boss'], ['', null], ['THANK YOU FOR PLAYING', null], ['SLEIGHBYTE ' + "'96", null]
  ];
  let y = 20 + off + lines.length * 12 + 40;
  for (const [name, spr, z] of cast) {
    if (y > -30 && y < VH + 10) {
      if (!spr) Text.draw(ctx, name, 160, y, name.startsWith('THANK') || name.startsWith('SLEIGH') ? '#ffd84a' : '#ff9be0', 1, 'c');
      else if (spr === 'boss') {
        const x = 110, yy = y - 8;
        ctx.fillStyle = '#d8cfb0'; ctx.fillRect(x, yy, 20, 15); ctx.fillStyle = '#10061a'; ctx.fillRect(x + 2, yy + 2, 16, 10);
        ctx.fillStyle = '#ff3d5a'; ctx.fillRect(x + 4, yy + 5, 3, 2); ctx.fillRect(x + 13, yy + 5, 3, 2);
        ctx.fillStyle = '#3a2018'; ctx.fillRect(x - 2, yy - 4, 2, 6); ctx.fillRect(x + 20, yy - 4, 2, 6);
        Text.draw(ctx, name, 140, y, '#ff3d5a', 1, 'l');
      } else {
        const sz = (z || 1) * 12;
        ctx.drawImage(spr, 124 - sz, y + 4 - sz, sz, Math.round(spr.height * sz / 12));
        Text.draw(ctx, name, 140, y, '#ffffff', 1, 'l');
      }
    }
    y += spr ? (z ? 28 : 18) : 16;
  }
  ctx.drawImage(hero().spr['run' + (Math.floor(G.frame / 6) % 4)].r, 10, 160);
  if (G.endT > 400 && G.frame % 60 < 40) Text.draw(ctx, 'PRESS A', 300, 172, '#ff3d8b', 1, 'r');
}

function drawFade() {
  if (!G.fade) return;
  const t = G.fade.t, k = t < 18 ? t / 18 : 1 - (t - 18) / 18;
  ctx.fillStyle = '#05040d';
  for (let i = 0; i < 12; i++) {
    const w = k * 40;
    for (let x = -40; x < VW + 40; x += 40) ctx.fillRect(x + 20 - w / 2, i * 15, w, 15);
  }
}

function render() {
  switch (G.state) {
    case 'title': drawTitle(); break;
    case 'story': drawStory(); break;
    case 'map': drawMap(); break;
    case 'options':
      if (G.level && G.lastBg === 'play') { drawLevel(); drawHUD(); }
      else drawBG(0, G.titleX * 2, 12);
      ctx.fillStyle = 'rgba(8,4,20,.7)'; ctx.fillRect(0, 0, VW, VH);
      panel(70, 40, 180, 116, '#5ef0ff');
      Text.draw(ctx, 'OPTIONS', 160, 46, '#5ef0ff', 1, 'c');
      menuDraw(G.menu, 160);
      break;
    case 'play': case 'dead': drawLevel(); drawHUD(); break;
    case 'pause':
      drawLevel(); drawHUD();
      ctx.fillStyle = 'rgba(8,4,20,.65)'; ctx.fillRect(0, 0, VW, VH);
      panel(90, 50, 140, 84, '#ff3d8b');
      Text.draw(ctx, 'PAUSED', 160, 58, '#ff3d8b', 1, 'c');
      menuDraw(G.menu, 160);
      break;
    case 'clear': drawLevel(); drawHUD(); drawClear(); break;
    case 'unlock': drawUnlock(); break;
    case 'shop': drawShop(); break;
    case 'bonus': drawBonus(); break;
    case 'trophies': drawTrophies(); break;
    case 'ending': drawEnding(); break;
  }
  if (G.state === 'pause' || G.state === 'play') G.lastBg = 'play';
  else if (G.state !== 'options') G.lastBg = G.state;
  if (G.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + G.flash * 0.12 + ')'; ctx.fillRect(0, 0, VW, VH); G.flash--; }
  drawToasts();
  drawFade();

  // to the screen, with optional CRT treatment
  sctx.imageSmoothingEnabled = false;
  const W = screenCanvas.width, H = screenCanvas.height;
  const glitch = G.save.crt && G.level && (G.state === 'play') && G.level.theme >= 3 && G.frame % 170 < 4;
  if (glitch) {
    sctx.drawImage(buf, 0, 0, W, H);
    const y = Math.random() * VH, h = 4 + Math.random() * 12;
    sctx.drawImage(buf, 0, y, VW, h, (Math.random() - 0.5) * 20 * W / VW, y * H / VH, W, h * H / VH);
  } else sctx.drawImage(buf, 0, 0, W, H);
  if (G.save.crt && overlay) {
    sctx.globalCompositeOperation = 'lighter'; sctx.globalAlpha = 0.08;
    sctx.drawImage(buf, 0, 0, W, H); // soft bloom
    sctx.globalCompositeOperation = 'source-over'; sctx.globalAlpha = 1;
    sctx.drawImage(overlay, 0, 0);
  }
}

// ---------------------------------------------------------------- main loop
let last = 0, acc = 0;
function loop(ts) {
  if (!last) last = ts;
  acc += Math.min(100, ts - last); last = ts;
  let n = 0;
  while (acc >= 1000 / 60 && n < 4) { update(); acc -= 1000 / 60; n++; }
  if (n) render();
  requestAnimationFrame(loop);
}

G.loadSave();
resize();
goTitle();
requestAnimationFrame(loop);
