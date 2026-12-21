// All graphics are generated in code: themes, tiles, parallax backdrops and pixel sprites.
'use strict';

const THEMES = [
  { key: 'frost', name: 'FROSTBYTE WORKSHOP', tag: "DEC 24 '96 - 9:00 PM", song: 'w1', weather: 'snow', friction: 0.2,
    hud: '#9fe3ff', accent: '#ff5a6e', plat: ['#c8323e', '#7a1426', '#ff8a8a'], spike: ['#dff4ff', '#7fb6e0'],
    walker: { b: '#d8344a', B: '#8e1c33', w: '#fff4e0', e: '#1a1030', y: '#ffd84a', k: '#1a1030' },
    flyer: { b: '#bfe8ff', B: '#5c8fd6', w: '#ffffff', e: '#1a1030', k: '#14204a' },
    turret: { b: '#4fa060', B: '#2a5a3a', w: '#d9ffd0', k: '#10201a' } },
  { key: 'mall', name: "NEON MALL '93", tag: 'LEVEL 2 - FOOD COURT', song: 'w2', weather: 'sparkle', friction: 0.3,
    hud: '#ff9be0', accent: '#46f0e0', plat: ['#46f0e0', '#1a7d86', '#c8fffa'], spike: ['#ff6fae', '#8a1f5e'],
    walker: { b: '#46d6c2', B: '#1f7f86', w: '#ffffff', e: '#1a1030', y: '#ff6fae', k: '#1a1030' },
    flyer: { b: '#ff6fae', B: '#a8306e', w: '#ffe36b', e: '#1a1030', k: '#2a0a2a' },
    turret: { b: '#ffcf5a', B: '#b07a20', w: '#fff6c8', k: '#2a1a08' } },
  { key: 'roof', name: 'MIDNIGHT ROOFTOPS', tag: 'DOWNTOWN - 11:30 PM', song: 'w3', weather: 'rain', friction: 0.3,
    hud: '#ffb36b', accent: '#b07aff', plat: ['#9b6bff', '#4a2a8a', '#e0ccff'], spike: ['#cfd3e0', '#5a5f78'],
    walker: { b: '#ffb020', B: '#a0600a', w: '#fff2c8', e: '#1a1030', y: '#6bf0ff', k: '#1a1030' },
    flyer: { b: '#9b6bff', B: '#4a2a8a', w: '#ffd36b', e: '#1a1030', k: '#14082a' },
    turret: { b: '#ff5a5a', B: '#8a1f2a', w: '#ffd0d0', k: '#200810' } },
  { key: 'cyber', name: 'THE CYBERGRID', tag: 'ONLINE - 11:59 PM', song: 'w4', weather: 'code', friction: 0.3,
    hud: '#00ff9c', accent: '#ff3d8b', plat: ['#00ff9c', '#00704a', '#c8ffe8'], spike: ['#ff3d8b', '#7a0a3a'],
    walker: { b: '#00ff9c', B: '#008a55', w: '#d0ffe8', e: '#000000', y: '#ff3d8b', k: '#001a10' },
    flyer: { b: '#ff3d8b', B: '#8a0a40', w: '#ffd0e6', e: '#000000', k: '#1a0010' },
    turret: { b: '#39a0ff', B: '#1a4a8a', w: '#d0e8ff', k: '#000a1a' } },
  { key: 'boss', name: 'KRAMPUS.EXE', tag: 'MIDNIGHT', song: 'boss', weather: 'code', friction: 0.3,
    hud: '#ff3d5a', accent: '#ffd84a', plat: ['#ff3d5a', '#7a0a20', '#ffd0d8'], spike: ['#ff3d5a', '#7a0a20'],
    walker: null, flyer: { b: '#ff3d5a', B: '#7a0a20', w: '#ffd84a', e: '#000', k: '#1a0008' }, turret: null },
  { key: 'pocket', name: 'POCKET ZONE', tag: 'SECRET WORLD - 4 SHADES OF GREEN', song: 'w5', weather: 'none', friction: 0.3, lowGrav: true,
    hud: '#9bbc0f', accent: '#8bac0f', plat: ['#306230', '#0f380f', '#8bac0f'], spike: ['#306230', '#0f380f'],
    walker: { b: '#306230', B: '#0f380f', w: '#9bbc0f', e: '#0f380f', y: '#8bac0f', k: '#0f380f' },
    flyer: { b: '#306230', B: '#0f380f', w: '#8bac0f', e: '#0f380f', k: '#0f380f' },
    turret: { b: '#306230', B: '#0f380f', w: '#9bbc0f', k: '#0f380f' } }
];

const Art = (() => {
  const K = '#1a1030';
  // ---------------------------------------------------------------- player "PIP"
  const PIP_TOP = [
    '......yy....', '.......k....', '...kkkkkkk..', '..kswsssssk.', '..kskkkkkkk.', '..kskcccwck.',
    '..kskCCCCCk.', '..kssssssk..', '..krrrrrrrk.', '.Rrrkssssk..', '..kssSSssk..', '..kkssssskk.'];
  const PIP_LEGS = {
    idle: ['...kb..kb...', '..kbb..kbb..'],
    run0: ['..kb....kb..', '.kbb.....kbb'], run1: ['...kb.kb....', '...kbbkbb...'],
    run2: ['....kbkb....', '....kbbbb...'], run3: ['...kb.kb....', '..kbb.kbb...'],
    jump: ['...kbbkbb...', '............'], fall: ['..kb....kb..', '..b......b..']
  };
  const PIP_PAL = { k: K, r: '#e8304a', R: '#a01838', w: '#ffffff', s: '#c4cee4', S: '#7a86a8', c: '#5ef0ff', C: '#2a90c0', y: '#ffd84a', b: '#3a2a5a' };
  const pip = {};
  for (const k in PIP_LEGS) pip[k] = spriteSet([...PIP_TOP, ...PIP_LEGS[k]], PIP_PAL);
  // blink frame
  const blinkTop = PIP_TOP.slice(); blinkTop[5] = '..kskCCCCCk.';
  pip.blink = spriteSet([...blinkTop, ...PIP_LEGS.idle], PIP_PAL);
  // the other tin couriers are palette swaps with their own handling (see CHARS in game.js)
  function courier(pal) { const o = {}; for (const k in PIP_LEGS) o[k] = spriteSet([...PIP_TOP, ...PIP_LEGS[k]], pal);
    o.blink = spriteSet([...blinkTop, ...PIP_LEGS.idle], pal); return o; }
  const chars = {
    pip,
    bolt: courier(Object.assign({}, PIP_PAL, { r: '#2f7bff', R: '#1a3a9a', c: '#ffb020', C: '#c06010', y: '#ff3d5a', s: '#d8dde8' })),
    dot: courier(Object.assign({}, PIP_PAL, { r: '#2fd07a', R: '#1a7a44', c: '#ff7ad0', C: '#b03a8a', y: '#7dff7a', s: '#e8e0f0', S: '#9a86b8' }))
  };

  // ---------------------------------------------------------------- enemies
  const WALK_BODY = ['....yyy.....', '.....y......', '...kkkkkk...', '..kbbbbbbk..', '.kbwwbbwwbk.', '.kbwebbwebk.',
    '.kbbbbbbbbk.', '.kBwwwwwwBk.', '.kBBBBBBBBk.', '..kBBBBBBk..'];
  const WALK_LEGS = [['..kbk..kbk..', '.kkk....kkk.'], ['...kbkkbk...', '...kkkkkk...']];
  const FLY = [
    ['k..........k', 'kk........kk', 'kwk.kkkk.kwk', '.kwkbbbbkwk.', '..kbweewbk..', '..kbbbbbbk..', '...kBBBBk...', '....kkkk....'],
    ['....kkkk....', '...kbbbbk...', '..kbweewbk..', '.kwkbbbbkwk.', 'kwk.kBBk.kwk', 'kk...kk...kk', 'k..........k', '............']];
  const TURRET = ['....kkkk....', '...kbbbbk...', '..kbwbbbbk..', '..kbbbbbbkkk', '..kbbbbbbbbk', '..kbbbbbbkkk',
    '..kkkkkkkk..', '...kBBBBk...', '..kBBBBBBk..', '.kBBBBBBBBk.', 'kkkkkkkkkkkk', 'kBBBBBBBBBBk'];
  const HOP = ['...kkkkkk...', '..kbbbbbbk..', '.kbwwbbwwbk.', '.kbwebbwebk.', 'kbbbbbbbbbbk', 'kbBBBBBBBBbk',
    '.kBBwwwwBBk.', '..kkkkkkkk..', '...kb..bk...', '..kkk..kkk..'];

  // per-world walker and flyer designs (12 wide); r = right-facing
  const WALKERS = {
    mall: [ // shopping-cart bot
      ['k...........', '.k..........', '..kkkkkkkkkk', '..kwbwbwbwbk', '..kbwbwbwbwk', '...kwbweewk.', '...kbwbwbek.', '....kkkkkk..', '....kBBBBk..', '....k....k..', '...kyk..kyk.', '....k....k..'],
      ['k...........', '.k..........', '..kkkkkkkkkk', '..kwbwbwbwbk', '..kbwbwbwbwk', '...kwbweewk.', '...kbwbwbek.', '....kkkkkk..', '....kBBBBk..', '....k....k..', '...yky..yky.', '....k....k..']],
    roof: [ // pigeon bot
      ['............', '......kkk...', '.....kbbbk..', '.....kbwekyy', '....kbbbbk..', '..kkbbbbbk..', '.kBBBbbbbk..', 'kBBBBbbbbk..', '.kkBBbbbk...', '...kkkkk....', '....y..y....', '...yy.yy....'],
      ['............', '......kkk...', '.....kbbbk..', '.....kbwekyy', '....kbbbbk..', '..kkbbbbbk..', '.kBBBbbbbk..', 'kBBBBbbbbk..', '.kkBBbbbk...', '...kkkkk....', '.....yy.....', '....yy.yy...']],
    cyber: [ // glitch cube
      ['..kkkkkkkk..', '.kbbbbbbbbk.', 'kbwbbbbbbwbk', 'kbbweebweebk', 'kbbbbbbbbbbk', 'kbbbyyyybbbk', 'kbbbbbbbbbbk', 'kBbBbBbBbBbk', '.kBBBBBBBBk.', '..kkkkkkkk..', '..k..kk..k..', '.kk......kk.'],
      ['..kkkkkkkk..', '.kbbbbbbbbk.', 'kbwbbbbbbwbk', 'kbbweebweebk', '.kbbbbbbbbbbk'.slice(0, 12), 'kbbbyyyybbbk', 'kbbbbbbbbbbk', 'kBbBbBbBbBbk', '.kBBBBBBBBk.', '..kkkkkkkk..', '...k.kk.k...', '...kk..kk...']]
  };
  const FLYERS = {
    mall: [ // winged floppy disk
      ['w..........w', 'ww.kkkkkk.ww', '.wwkbbbbkww.', '...kbwwbk...', '...kbeebk...', '...kbbbbk...', '...kByyBk...', '...kkkkkk...'],
      ['...kkkkkk...', '...kbbbbk...', '.wwkbwwbkww.', 'ww.kbeebk.ww', 'w..kbbbbk..w', '...kByyBk...', '...kkkkkk...', '............']],
    cyber: [ // virus orb
      ['..w.kkkk.w..', '...kbbbbk...', 'w.kbweewbk.w', '.kbbbbbbbbk.', 'w.kbbBBbbk.w', '...kbbbbk...', '..w.kkkk.w..', '............'],
      ['.w..kkkk..w.', 'w..kbbbbk..w', '..kbweewbk..', '.kbbbbbbbbk.', '..kbbBBbbk..', 'w..kbbbbk..w', '.w..kkkk..w.', '............']]
  };
  FLYERS.boss = FLYERS.cyber;
  const enemySprites = THEMES.map(t => ({
    walker: t.walker ? (WALKERS[t.key] ? WALKERS[t.key].map(f => spriteSet(f, t.walker)) : WALK_LEGS.map(l => spriteSet([...WALK_BODY, ...l], t.walker))) : null,
    flyer: t.flyer ? (FLYERS[t.key] || FLY).map(f => spriteSet(f, t.flyer)) : null,
    turret: t.turret ? spriteSet(TURRET, t.turret) : null,
    hopper: t.turret ? spriteSet(HOP, Object.assign({ e: '#1a1030' }, t.turret)) : null
  }));

  // ---------------------------------------------------------------- pickups
  const BIT_PAL = { k: '#3a1a08', y: '#ffd84a', Y: '#e08a1a', w: '#fffbe0' };
  const bit = [
    ['...kk...', '..kyyk..', '.kywyyk.', 'kywyyyyk', 'kyyyyyYk', '.kyyyYk.', '..kYYk..', '...kk...'],
    ['...kk...', '..kywk..', '..kwyk..', '..kyyk..', '..kyYk..', '..kyYk..', '..kYYk..', '...kk...'],
    ['...kk...', '...kk...', '...yk...', '...yk...', '...Yk...', '...Yk...', '...kk...', '...kk...']
  ].map(r => buildSprite(r, BIT_PAL));
  bit.push(flipSprite(bit[1]));
  const tape = buildSprite(['kkkkkkkkkkkk', 'kwwwwwwwwwwk', 'kwrrrrrrrrwk', 'kwkkwwwwkkwk', 'kwkkwwwwkkwk', 'kwwwwwwwwwwk', 'kwwkkkkkkwwk', 'kkkkkkkkkkkk'],
    { k: K, w: '#f4ecd8', r: '#ff3d8b' });
  const tapeEmpty = buildSprite(['kkkkkkkkkkkk', 'k..........k', 'k..........k', 'k..........k', 'k..........k', 'k..........k', 'k..........k', 'kkkkkkkkkkkk'], { k: '#6a6290' });
  const walkman = buildSprite(['..kkkkkk..', '.k......k.', 'kok....kok', 'kok....kok', '.kkkkkkkk.', '.kbbbbbbk.', '.kbwwwwbk.', '.kbwkkwbk.', '.kbbbbbbk.', '.kkkkkkkk.'],
    { k: K, o: '#ffb03a', b: '#3a7bff', w: '#9fd0ff' });
  const HEART = ['.kk.kk..', 'kwrkrrk.', 'krrrrrk.', 'krrrrrk.', '.krrrk..', '..krk...', '...k....'];
  const heart = buildSprite(HEART, { k: K, r: '#ff3d5a', w: '#ffd0d8' });
  const heartEmpty = buildSprite(HEART, { k: K, r: '#3a2a5a', w: '#5a4a7a' });

  // ---------------------------------------------------------------- tiles
  function tileSet(ti) {
    const th = THEMES[ti], R = RNG(1000 + ti);
    const mk = () => makeCanvas(TILE, TILE);
    const mid = [], top = [];
    for (let v = 0; v < 4; v++) {
      const [c, x] = mk(); paintMid(th.key, x, R, v); mid.push(c);
      const [c2, x2] = mk(); paintMid(th.key, x2, R, v); paintTop(th.key, x2, R, v); top.push(c2);
    }
    // one-way platform
    const [pc, px] = mk();
    px.fillStyle = th.plat[1]; px.fillRect(0, 0, 16, 6);
    px.fillStyle = th.plat[0]; px.fillRect(0, 0, 16, 4);
    px.fillStyle = th.plat[2]; px.fillRect(0, 0, 16, 1);
    px.fillStyle = th.plat[1]; px.fillRect(3, 6, 2, 3); px.fillRect(11, 6, 2, 3);
    if (th.key === 'frost') { px.fillStyle = '#ffffff'; px.fillRect(0, 0, 16, 2); px.fillRect(2, 2, 1, 2); px.fillRect(9, 2, 2, 1); }
    // spikes
    const [sc, sx] = mk();
    for (let i = 0; i < 4; i++) {
      const bx = i * 4;
      sx.fillStyle = th.spike[1];
      sx.beginPath(); sx.moveTo(bx, 16); sx.lineTo(bx + 2, 6 + (i % 2) * 2); sx.lineTo(bx + 4, 16); sx.fill();
      sx.fillStyle = th.spike[0];
      sx.beginPath(); sx.moveTo(bx, 16); sx.lineTo(bx + 2, 6 + (i % 2) * 2); sx.lineTo(bx + 2, 16); sx.fill();
    }
    const [cc, cx2] = mk();
    paintMid(th.key, cx2, R, 1);
    cx2.fillStyle = 'rgba(0,0,0,.45)'; cx2.fillRect(0, 0, 16, 1); cx2.fillRect(0, 15, 16, 1); cx2.fillRect(0, 0, 1, 16); cx2.fillRect(15, 0, 1, 16);
    cx2.fillStyle = 'rgba(0,0,0,.6)';
    [[3, 1], [4, 2], [4, 3], [5, 4], [6, 5], [6, 6], [9, 6], [10, 7], [11, 8], [7, 7], [7, 8], [6, 9], [6, 10], [5, 11], [10, 11], [11, 12], [12, 13]].forEach(([a, b]) => cx2.fillRect(a, b, 1, 1));
    cx2.fillStyle = 'rgba(255,255,255,.35)'; cx2.fillRect(1, 1, 14, 1);
    return { mid, top, plat: pc, spike: sc, crumble: cc };
  }
  function paintMid(k, x, R, v) {
    if (k === 'frost') {
      x.fillStyle = '#5a2f22'; x.fillRect(0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4) {
        x.fillStyle = y % 8 ? '#6e3b2a' : '#7a4430'; x.fillRect(0, y, 16, 3);
        x.fillStyle = '#3e1d14'; x.fillRect(0, y + 3, 16, 1);
        const j = (v * 5 + y * 3) % 16; x.fillRect(j, y, 1, 3);
      }
      x.fillStyle = '#c49060'; x.fillRect(2 + v, 1, 1, 1); x.fillRect(11, 9 - (v % 2) * 4, 1, 1);
    } else if (k === 'mall') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        x.fillStyle = (i + j) % 2 ? '#f7a8d2' : '#a8e4f7'; x.fillRect(i * 8, j * 8, 8, 8);
        x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(i * 8, j * 8, 8, 1); x.fillRect(i * 8, j * 8, 1, 8);
      }
      x.fillStyle = '#7a4a9a'; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
    } else if (k === 'roof') {
      x.fillStyle = '#2b2540'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#231e36';
      for (let y = 0; y < 16; y += 5) x.fillRect(0, y, 16, 1);
      x.fillRect(((v * 7) % 12) + 2, 0, 1, 5); x.fillRect(((v * 3) % 12) + 2, 5, 1, 5);
      for (let i = 0; i < 6; i++) { x.fillStyle = R() < 0.5 ? '#3a3356' : '#1b1730'; x.fillRect(R.int(0, 15), R.int(0, 15), 1, 1); }
    } else if (k === 'pocket') {
      x.fillStyle = '#306230'; x.fillRect(0, 0, 16, 16);
      x.fillStyle = '#0f380f';
      for (let y = 0; y < 16; y += 4) { x.fillRect(0, y + 3, 16, 1); x.fillRect(((y / 4) % 2) * 8 + 3, y, 1, 3); x.fillRect(((y / 4) % 2) * 8 + 11, y, 1, 3); }
      x.fillStyle = '#8bac0f'; x.fillRect(1 + v * 3, 1, 1, 1);
    } else {
      const g = k === 'boss' ? ['#12000a', '#ff3d5a'] : ['#020a08', '#00ff9c'];
      x.fillStyle = g[0]; x.fillRect(0, 0, 16, 16);
      x.globalAlpha = 0.35; x.strokeStyle = g[1]; x.strokeRect(0.5, 0.5, 15, 15); x.globalAlpha = 0.15;
      x.beginPath(); x.moveTo(0, 8.5); x.lineTo(16, 8.5); x.moveTo(8.5, 0); x.lineTo(8.5, 16); x.stroke();
      x.globalAlpha = 1;
      if (v === 2) { x.fillStyle = g[1]; x.fillRect(8, 8, 1, 1); }
    }
  }
  function paintTop(k, x, R, v) {
    if (k === 'frost') {
      x.fillStyle = '#a8c8e8'; x.fillRect(0, 0, 16, 6);
      x.fillStyle = '#eef6ff'; x.fillRect(0, 0, 16, 4);
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 16, 1);
      x.fillStyle = '#a8c8e8';
      const d = [3, 9, 13];
      x.fillRect(d[v % 3], 6, 1, 2 + (v % 2)); x.fillRect((d[(v + 1) % 3] + 2) % 16, 6, 1, 1);
    } else if (k === 'mall') {
      x.fillStyle = '#1a7d86'; x.fillRect(0, 0, 16, 5);
      x.fillStyle = '#46f0e0'; x.fillRect(0, 0, 16, 3);
      x.fillStyle = '#e8fffd'; x.fillRect(0, 1, 16, 1);
    } else if (k === 'roof') {
      x.fillStyle = '#4a2a8a'; x.fillRect(0, 0, 16, 5);
      x.fillStyle = '#7a4cc2'; x.fillRect(0, 0, 16, 3);
      x.fillStyle = '#c8a8ff'; x.fillRect(0, 0, 16, 1);
      x.fillStyle = '#2a1a50'; x.fillRect(4, 2, 1, 1); x.fillRect(12, 2, 1, 1);
    } else if (k === 'pocket') {
      x.fillStyle = '#0f380f'; x.fillRect(0, 0, 16, 4);
      x.fillStyle = '#8bac0f'; x.fillRect(0, 0, 16, 2);
      x.fillStyle = '#9bbc0f'; x.fillRect(0, 0, 16, 1);
    } else {
      const c = k === 'boss' ? '#ff3d5a' : '#00ff9c';
      x.fillStyle = c; x.globalAlpha = 0.25; x.fillRect(0, 0, 16, 4); x.globalAlpha = 1;
      x.fillRect(0, 0, 16, 1);
    }
  }
  const tiles = THEMES.map((_, i) => tileSet(i));

  // ---------------------------------------------------------------- props
  function giftBlock(used) {
    const [c, x] = makeCanvas(16, 16);
    x.fillStyle = K; x.fillRect(0, 0, 16, 16);
    x.fillStyle = used ? '#6a6290' : '#d8344a'; x.fillRect(1, 1, 14, 14);
    x.fillStyle = used ? '#4a4270' : '#9e1c36'; x.fillRect(1, 12, 14, 3); x.fillRect(12, 1, 3, 14);
    x.fillStyle = used ? '#8a82b0' : '#ff7a8a'; x.fillRect(1, 1, 14, 1); x.fillRect(1, 1, 1, 14);
    if (!used) {
      x.fillStyle = '#ffd84a'; x.fillRect(7, 1, 2, 14); x.fillRect(1, 7, 14, 2);
      x.fillStyle = '#fff3a0'; x.fillRect(7, 1, 1, 14); x.fillRect(1, 7, 14, 1);
      x.fillStyle = '#e09a1a'; x.fillRect(5, 5, 2, 2); x.fillRect(9, 5, 2, 2);
    } else {
      x.fillStyle = '#4a4270'; x.fillRect(4, 4, 2, 2); x.fillRect(10, 4, 2, 2); x.fillRect(4, 10, 2, 2); x.fillRect(10, 10, 2, 2);
    }
    return c;
  }
  const gift = giftBlock(false), giftUsed = giftBlock(true);

  function springSprite(squash) {
    const [c, x] = makeCanvas(16, 16);
    const top = squash ? 10 : 4;
    x.fillStyle = K; x.fillRect(1, 12, 14, 4); x.fillRect(2, top, 12, 3);
    x.fillStyle = '#8a92b0'; x.fillRect(2, 13, 12, 2);
    x.fillStyle = '#ffd84a'; x.fillRect(3, top, 10, 2);
    x.fillStyle = '#fff3a0'; x.fillRect(3, top, 10, 1);
    x.fillStyle = '#c4cee4';
    for (let y = top + 3; y < 12; y += 2) x.fillRect(4 + ((y >> 1) % 2) * 1, y, 7, 1);
    return c;
  }
  const spring = [springSprite(false), springSprite(true)];

  function treeSprite(lit, phase) {
    const [c, x] = makeCanvas(14, 22);
    x.fillStyle = '#4a2a1a'; x.fillRect(6, 18, 2, 4);
    const layers = [[7, 3, 3], [7, 7, 5], [7, 11, 6], [7, 15, 7]];
    for (const [cx, y, w] of layers) {
      x.fillStyle = lit ? '#1f7a3a' : '#264a36';
      x.beginPath(); x.moveTo(cx, y - 3); x.lineTo(cx - w, y + 4); x.lineTo(cx + w, y + 4); x.closePath(); x.fill();
      x.fillStyle = lit ? '#2fa050' : '#2e5a42'; x.fillRect(cx - w + 2, y + 3, w * 2 - 4, 1);
    }
    x.fillStyle = lit ? '#ffd84a' : '#5a5a6a'; x.fillRect(6, 0, 2, 2); x.fillRect(5, 1, 4, 1);
    if (lit) {
      const cols = ['#ff3d5a', '#5ef0ff', '#ffd84a', '#b07aff'];
      [[5, 6], [9, 8], [4, 11], [8, 13], [11, 15], [3, 16], [7, 17]].forEach(([px, py], i) => {
        x.fillStyle = cols[(i + phase) % 4]; x.fillRect(px, py, 1, 1);
      });
    }
    return c;
  }
  const tree = { off: treeSprite(false, 0), on: [0, 1, 2, 3].map(p => treeSprite(true, p)) };

  // ---------------------------------------------------------------- backgrounds
  const BGW = 640;
  function sunStriped(x, cx, cy, r, c1, c2) {
    const [sc, s] = makeCanvas(r * 2, r * 2);
    const g = s.createLinearGradient(0, 0, 0, r * 2); g.addColorStop(0, c1); g.addColorStop(1, c2);
    s.fillStyle = g; s.beginPath(); s.arc(r, r, r, 0, Math.PI * 2); s.fill();
    s.globalCompositeOperation = 'destination-out';
    for (let i = 0, y = r; y < r * 2; i++) { const h = 1 + Math.floor(i / 2); s.fillRect(0, y, r * 2, h); y += h + 5 - Math.min(3, i >> 1); }
    x.drawImage(sc, cx - r, cy - r);
  }
  function stars(x, R, n, maxY) {
    for (let i = 0; i < n; i++) {
      x.fillStyle = R() < 0.2 ? '#ffffff' : 'rgba(255,255,255,' + R.range(0.25, 0.7) + ')';
      x.fillRect(R.int(0, VW), R.int(0, maxY), 1, 1);
    }
  }
  function layerCanvas() { return makeCanvas(BGW, VH); }
  const glowCache = {};
  function glow(col, r) {
    const key = col + r;
    if (glowCache[key]) return glowCache[key];
    const [g, gx] = makeCanvas(r * 2, r * 2);
    const gr = gx.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, col + 'aa'); gr.addColorStop(0.35, col + '44'); gr.addColorStop(1, col + '00');
    gx.fillStyle = gr; gx.fillRect(0, 0, r * 2, r * 2);
    return (glowCache[key] = g);
  }
  function wrapDraw(fn) { fn(0); fn(-BGW); } // draw at both ends for clean tiling

  function buildBG(ti) {
    const k = THEMES[ti].key, R = RNG(77 + ti * 31);
    const [sky, s] = makeCanvas(VW, VH);
    const layers = [];
    const grad = (stops) => { const g = s.createLinearGradient(0, 0, 0, VH); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); s.fillStyle = g; s.fillRect(0, 0, VW, VH); };

    if (k === 'frost') {
      grad(['#060a24', '#1a1450', '#3e2a74', '#5a3a86']);
      stars(s, R, 90, 110);
      for (let b = 0; b < 3; b++) { // aurora: soft curtains of light
        for (let i = 0; i < 14; i++) {
          s.globalAlpha = 0.05 * (1 - i / 14);
          s.fillStyle = b === 1 ? '#8affc8' : '#5ef0d0';
          for (let xx = 0; xx <= VW; xx += 2) {
            const y = 26 + b * 16 + Math.sin(xx / 40 + b * 2) * 10;
            s.fillRect(xx, y - i * 1.5, 2, 3 + i * 1.5);
          }
        }
      }
      s.globalAlpha = 1;
      s.fillStyle = '#f6f2d8'; s.beginPath(); s.arc(254, 36, 15, 0, 7); s.fill();
      s.fillStyle = '#d8d2b0'; s.beginPath(); s.arc(249, 32, 3, 0, 7); s.arc(259, 41, 4, 0, 7); s.arc(258, 29, 2, 0, 7); s.fill();
      // mountains
      const [m, mx] = layerCanvas();
      wrapDraw(o => { const r = RNG(5); for (let px = 0; px < BGW; px += r.int(50, 80)) {
        const h = r.int(45, 80), w = r.int(40, 70), bx = px + o;
        mx.fillStyle = '#29286a'; mx.beginPath(); mx.moveTo(bx - w, 150); mx.lineTo(bx, 150 - h); mx.lineTo(bx + w, 150); mx.fill();
        mx.fillStyle = '#3c3a86'; mx.beginPath(); mx.moveTo(bx, 150 - h); mx.lineTo(bx + w, 150); mx.lineTo(bx + w * 0.3, 150); mx.fill();
        mx.fillStyle = '#e8f0ff'; mx.beginPath(); mx.moveTo(bx - w * 0.22, 150 - h * 0.78); mx.lineTo(bx, 150 - h); mx.lineTo(bx + w * 0.22, 150 - h * 0.78);
        mx.lineTo(bx + w * 0.08, 150 - h * 0.72); mx.lineTo(bx - w * 0.06, 150 - h * 0.8); mx.fill();
      } });
      mx.fillStyle = '#29286a'; mx.fillRect(0, 150, BGW, 30);
      layers.push({ c: m, f: 0.08 });
      // pines
      const [p, px] = layerCanvas();
      wrapDraw(o => { const r = RNG(9); for (let t = 0; t < 46; t++) {
        const bx = r.int(0, BGW) + o, h = r.int(22, 44), by = 160 - r.int(0, 8);
        px.fillStyle = '#16164a';
        for (let l = 0; l < 3; l++) { const w = h * (0.25 + l * 0.12), y = by - h + l * h * 0.28;
          px.beginPath(); px.moveTo(bx, y); px.lineTo(bx - w, y + h * 0.45); px.lineTo(bx + w, y + h * 0.45); px.fill(); }
        px.fillStyle = '#d8e4ff'; px.fillRect(bx - 1, by - h, 2, 2);
      } });
      px.fillStyle = '#16164a'; px.fillRect(0, 158, BGW, 22);
      layers.push({ c: p, f: 0.22 });
      // workshops
      const [w, wx] = layerCanvas(), wl = [];
      for (let bx = 0; bx < BGW; bx += R.int(70, 110)) {
        const bw = R.int(44, 70), bh = R.int(40, 64), by = 180 - bh;
        wx.fillStyle = '#24112c'; wx.fillRect(bx, by, bw, bh);
        wx.beginPath(); wx.moveTo(bx - 4, by); wx.lineTo(bx + bw / 2, by - 18); wx.lineTo(bx + bw + 4, by); wx.fill();
        wx.fillStyle = '#e8f0ff'; wx.beginPath(); wx.moveTo(bx - 4, by); wx.lineTo(bx + bw / 2, by - 18); wx.lineTo(bx + bw + 4, by); wx.lineTo(bx + bw / 2, by - 14); wx.fill();
        wx.fillStyle = '#24112c'; wx.fillRect(bx + bw - 14, by - 22, 6, 14);
        for (let yy = by + 8; yy < 172; yy += 12) for (let xx = bx + 6; xx < bx + bw - 8; xx += 12)
          if (R() < 0.7) { const wc = R() < 0.5 ? '#ffcf6b' : '#ff9f43'; wx.fillStyle = wc; wx.fillRect(xx, yy, 6, 7); if (R() < 0.45) wl.push([xx + 3, yy + 3, wc, 7, R() * 6, 'warm']); wx.fillStyle = '#24112c'; wx.fillRect(xx + 2, yy, 1, 7); wx.fillRect(xx, yy + 3, 6, 1); }
        const lc = ['#ff3d5a', '#5ef0ff', '#ffd84a', '#7dff7a'];
        for (let i = 0; i <= 10; i++) { const t = i / 10, lx = bx - 4 + t * (bw + 8), ly = by + 2 + Math.sin(t * Math.PI) * 4; wx.fillStyle = lc[i % 4]; wx.fillRect(lx, ly, 2, 2); }
      }
      layers.push({ c: w, f: 0.45, lights: wl });
    } else if (k === 'mall' || k === 'roof') {
      if (k === 'mall') grad(['#1d0b3d', '#5a1f80', '#d84fa0', '#ffa86b']);
      else grad(['#0c0420', '#2e0e50', '#8a2a6a', '#ff7a5a']);
      stars(s, R, k === 'roof' ? 70 : 30, 70);
      if (k === 'mall') sunStriped(s, 160, 96, 46, '#ffe66b', '#ff4f9a');
      else sunStriped(s, 92, 128, 40, '#ffd36b', '#ff3d7a');
      if (k === 'mall') {
        const [a, ax] = layerCanvas();
        for (let bx = 0; bx < BGW; bx += R.int(30, 60)) {
          const bw = R.int(18, 34), bh = R.int(40, 90);
          ax.fillStyle = '#4a1f6e'; ax.fillRect(bx, 180 - bh, bw, bh);
          ax.fillStyle = '#6a2f90'; ax.fillRect(bx, 180 - bh, 2, bh);
          if (R() < 0.3) { ax.fillStyle = '#4a1f6e'; ax.beginPath(); ax.arc(bx + bw / 2, 180 - bh, bw / 2, Math.PI, 0); ax.fill(); }
          for (let yy = 184 - bh; yy < 176; yy += 6) { ax.fillStyle = R() < 0.4 ? '#ffb0e0' : '#5a2a80'; ax.fillRect(bx + 4, yy, bw - 8, 2); }
        }
        layers.push({ c: a, f: 0.1 });
        const [f, fx] = layerCanvas();
        fx.fillStyle = '#b77fc0'; fx.fillRect(0, 96, BGW, 84);
        fx.fillStyle = '#e0a8e0'; fx.fillRect(0, 96, BGW, 3);
        fx.fillStyle = '#c48ad8'; fx.fillRect(0, 99, BGW, 2);
        for (let bx = 0; bx < BGW; bx += 64) {
          fx.fillStyle = '#5e3590'; fx.fillRect(bx + 10, 116, 44, 64);
          fx.beginPath(); fx.arc(bx + 32, 116, 22, Math.PI, 0); fx.fill();
          fx.fillStyle = '#3a1a5e'; fx.fillRect(bx + 14, 120, 36, 60);
          fx.fillStyle = '#d8b4e8'; fx.fillRect(bx, 104, 6, 76); fx.fillStyle = '#a880c0'; fx.fillRect(bx + 4, 104, 2, 76);
        }
        const ml = [];
        const words = ['SALE', 'VIDEO', 'ARCADE', 'PIZZA', 'MUSIC', 'TOYS', 'TAPES', 'PAGERS', 'SODA', 'GAMES'];
        for (let i = 0; i < 10; i++) {
          const bx = i * 64 + 32, col = i % 2 ? '#46f0e0' : '#ff6fae', word = words[i], ww = Text.width(word);
          fx.fillStyle = 'rgba(20,0,40,.8)'; fx.fillRect(bx - ww / 2 - 4, 126, ww + 8, 11);
          fx.strokeStyle = col; fx.strokeRect(bx - ww / 2 - 3.5, 126.5, ww + 7, 10);
          Text.draw(fx, word, bx, 129, col, 1, 'c', null);
          ml.push([bx, 131, col, 16, i * 1.7, 'neon']);
        }
        layers.push({ c: f, f: 0.3, lights: ml });
        const [pl, plx] = layerCanvas();
        for (let bx = 20; bx < BGW; bx += R.int(80, 130)) {
          plx.fillStyle = '#2a1446';
          plx.fillRect(bx - 8, 168, 16, 12);
          let tx = bx, ty = 170;
          for (let i = 0; i < 14; i++) { tx += Math.sin(i / 4) * 0.8; ty -= 5; plx.fillRect(tx - 2, ty, 4, 5); }
          plx.strokeStyle = '#2a1446'; plx.lineWidth = 3;
          for (let a = 0; a < 7; a++) { const ang = -Math.PI / 2 + (a - 3) * 0.5; plx.beginPath(); plx.moveTo(tx, ty);
            plx.quadraticCurveTo(tx + Math.cos(ang) * 16, ty + Math.sin(ang) * 16 - 6, tx + Math.cos(ang) * 26, ty + Math.sin(ang) * 26 + 10); plx.stroke(); }
          plx.lineWidth = 1;
        }
        layers.push({ c: pl, f: 0.5 });
      } else {
        const [a, ax] = layerCanvas();
        for (let bx = 0; bx < BGW; bx += R.int(14, 26)) {
          const bw = R.int(14, 28), bh = R.int(30, 70);
          ax.fillStyle = '#2a0f45'; ax.fillRect(bx, 180 - bh - 20, bw, bh + 20);
          for (let yy = 184 - bh - 20; yy < 176; yy += 4) for (let xx = bx + 2; xx < bx + bw - 2; xx += 3)
            if (R() < 0.18) { ax.fillStyle = '#ff9bd2'; ax.fillRect(xx, yy, 1, 1); }
        }
        layers.push({ c: a, f: 0.08 });
        const [b, bxx] = layerCanvas(), bl = [];
        for (let bx = 0; bx < BGW; bx += R.int(26, 44)) {
          const bw = R.int(22, 40), bh = R.int(60, 110);
          bxx.fillStyle = '#1a0830'; bxx.fillRect(bx, 180 - bh, bw, bh);
          if (R() < 0.5) { bxx.fillRect(bx + bw / 2, 180 - bh - 14, 1, 14); bxx.fillStyle = '#ff3d5a'; bxx.fillRect(bx + bw / 2 - 1, 180 - bh - 15, 3, 2); bl.push([bx + bw / 2 + 0.5, 180 - bh - 14, '#ff3d5a', 6, R() * 6, 'beacon']); }
          for (let yy = 186 - bh; yy < 176; yy += 6) for (let xx = bx + 3; xx < bx + bw - 3; xx += 5)
            if (R() < 0.35) { bxx.fillStyle = R() < 0.6 ? '#ffd36b' : '#6bf0ff'; bxx.fillRect(xx, yy, 2, 3); }
        }
        layers.push({ c: b, f: 0.2, lights: bl });
        const [c, cx] = layerCanvas(), cl = [];
        for (let bx = 10; bx < BGW; bx += R.int(90, 140)) {
          cx.fillStyle = '#0f0420';
          const kind = R.int(0, 2);
          if (kind === 0) { // water tower
            cx.fillRect(bx, 130, 30, 24); cx.beginPath(); cx.moveTo(bx - 2, 130); cx.lineTo(bx + 15, 118); cx.lineTo(bx + 32, 130); cx.fill();
            cx.fillRect(bx + 3, 154, 2, 26); cx.fillRect(bx + 25, 154, 2, 26); cx.fillRect(bx + 3, 166, 24, 2);
          } else if (kind === 1) { // billboard
            cx.fillRect(bx + 6, 150, 3, 30); cx.fillRect(bx + 47, 150, 3, 30);
            cx.fillStyle = '#ff3d8b'; cx.fillRect(bx, 120, 56, 30); cx.fillStyle = '#0f0420'; cx.fillRect(bx + 2, 122, 52, 26);
            Text.draw(cx, R() < 0.5 ? 'RAD FM' : '1-800-PIZZA', bx + 28, 132, '#6bf0ff', 1, 'c', null);
            cl.push([bx + 28, 135, '#ff3d8b', 24, R() * 6, 'neon']);
          } else { cx.fillRect(bx, 156, 40, 24); cx.fillRect(bx + 8, 148, 10, 8); cx.fillRect(bx + 26, 150, 8, 6); }
        }
        layers.push({ c: c, f: 0.4, lights: cl });
      }
    } else if (k === 'pocket') {
      s.fillStyle = '#9bbc0f'; s.fillRect(0, 0, VW, VH);
      s.fillStyle = '#8bac0f'; for (let y = 0; y < VH; y += 4) s.fillRect(0, y, VW, 1);
      s.fillStyle = '#8bac0f'; s.beginPath(); s.arc(250, 40, 16, 0, 7); s.fill();
      s.fillStyle = '#9bbc0f'; s.beginPath(); s.arc(244, 36, 13, 0, 7); s.fill();
      const [h, hx] = layerCanvas();
      hx.fillStyle = '#8bac0f';
      for (let x = 0; x < BGW; x += 2) { const y = 120 + Math.sin(x / 50) * 14 + Math.sin(x / 17) * 4; hx.fillRect(x, y, 2, VH - y); }
      for (let i = 0; i < 6; i++) { const cx = R.int(0, BGW), cy = R.int(14, 60); hx.fillStyle = '#9bbc0f'; hx.fillRect(cx, cy, 30, 6); hx.fillRect(cx + 6, cy - 4, 14, 4);
        hx.fillStyle = '#306230'; hx.fillRect(cx, cy + 6, 30, 1); hx.fillRect(cx - 1, cy, 1, 6); hx.fillRect(cx + 30, cy, 1, 6); hx.fillRect(cx + 6, cy - 5, 14, 1); }
      layers.push({ c: h, f: 0.12 });
      const [t, tx] = layerCanvas();
      for (let x = 10; x < BGW; x += R.int(30, 60)) {
        const hh = R.int(20, 46), by = 168;
        tx.fillStyle = '#306230'; tx.fillRect(x + 6, by - 8, 4, 12);
        tx.beginPath(); tx.moveTo(x + 8, by - hh); tx.lineTo(x - 2, by - 6); tx.lineTo(x + 18, by - 6); tx.fill();
        tx.fillStyle = '#8bac0f'; tx.fillRect(x + 7, by - hh + 6, 1, hh - 14);
      }
      tx.fillStyle = '#306230'; tx.fillRect(0, 166, BGW, 14);
      layers.push({ c: t, f: 0.32 });
    } else { // cyber / boss
      const red = k === 'boss', line = red ? '#ff3d5a' : '#00ff9c';
      grad(red ? ['#000000', '#1a0008', '#3a0010'] : ['#000000', '#00120c', '#002a1c']);
      stars(s, R, 40, 100);
      s.strokeStyle = line; s.globalAlpha = 0.35;
      for (let i = 0; i < 12; i++) { const y = 120 + Math.pow(i / 12, 2) * 60; s.beginPath(); s.moveTo(0, y + 0.5); s.lineTo(VW, y + 0.5); s.stroke(); }
      for (let i = -12; i <= 12; i++) { s.beginPath(); s.moveTo(160 + i * 6, 120); s.lineTo(160 + i * 40, 180); s.stroke(); }
      s.globalAlpha = 1;
      const [m, mx] = layerCanvas();
      mx.strokeStyle = line; mx.globalAlpha = 0.5;
      const pts = []; for (let px = 0; px <= BGW; px += 20) pts.push([px, 120 - (px % BGW === 0 ? 10 : R.int(5, 50))]);
      mx.beginPath(); pts.forEach(([a, b]) => mx.lineTo(a, b)); mx.stroke();
      pts.forEach(([a, b], i) => { mx.beginPath(); mx.moveTo(a, b); mx.lineTo(a + 10, 120); mx.lineTo(a - 10, 120); mx.stroke(); });
      mx.globalAlpha = 1;
      layers.push({ c: m, f: 0.08 });
      const [cb, cbx] = layerCanvas();
      cbx.strokeStyle = red ? '#ffd84a' : '#39a0ff'; cbx.globalAlpha = 0.45;
      for (let i = 0; i < 9; i++) {
        const cx0 = R.int(20, BGW - 40), cy0 = R.int(20, 90), z = R.int(8, 16);
        cbx.strokeRect(cx0 + 0.5, cy0 + 0.5, z, z); cbx.strokeRect(cx0 + z / 2 + 0.5, cy0 - z / 2 + 0.5, z, z);
        cbx.beginPath(); [[0, 0], [z, 0], [0, z], [z, z]].forEach(([a, b]) => { cbx.moveTo(cx0 + a + 0.5, cy0 + b + 0.5); cbx.lineTo(cx0 + a + z / 2 + 0.5, cy0 + b - z / 2 + 0.5); }); cbx.stroke();
      }
      cbx.globalAlpha = 1;
      layers.push({ c: cb, f: 0.2 });
    }
    // foreground silhouettes (drawn in front of the action, scroll faster)
    const [fg, fx] = makeCanvas(BGW, 30);
    const FR = RNG(500 + ti);
    if (k === 'frost') {
      for (let x = 0; x < BGW; x += FR.int(30, 60)) {
        const r = FR.int(8, 16);
        fx.fillStyle = '#0b0a26'; fx.beginPath(); fx.arc(x, 30, r, Math.PI, 0); fx.fill();
        fx.fillStyle = '#c8d8f8'; fx.fillRect(x - r + 3, 30 - r, r * 2 - 6, 1);
        if (FR() < 0.4) { const h = FR.int(16, 26); fx.fillStyle = '#0b0a26'; fx.beginPath(); fx.moveTo(x + 18, 30 - h); fx.lineTo(x + 10, 30); fx.lineTo(x + 26, 30); fx.fill(); }
      }
    } else if (k === 'mall') {
      for (let x = 10; x < BGW; x += FR.int(70, 110)) {
        fx.fillStyle = '#1a0a2a'; fx.fillRect(x, 20, 30, 10); fx.fillStyle = '#46f0e0'; fx.fillRect(x, 20, 30, 1);
        fx.strokeStyle = '#1a0a2a'; fx.lineWidth = 2;
        for (let i = 0; i < 6; i++) { fx.beginPath(); fx.moveTo(x + 15, 21); fx.quadraticCurveTo(x + 15 + (i - 2.5) * 6, 4, x + 15 + (i - 2.5) * 9, 12 + (i % 2) * 4); fx.stroke(); }
        fx.lineWidth = 1;
      }
    } else if (k === 'roof') {
      fx.fillStyle = '#07020e'; fx.fillRect(0, 14, BGW, 2); fx.fillRect(0, 24, BGW, 6);
      for (let x = 0; x < BGW; x += 20) fx.fillRect(x, 14, 2, 16);
      for (let x = 40; x < BGW; x += FR.int(120, 180)) { fx.fillRect(x, 2, 3, 28); fx.fillStyle = '#ff3d5a'; fx.fillRect(x - 1, 1, 5, 2); fx.fillStyle = '#07020e'; }
    } else if (k === 'pocket') {
      for (let x = 0; x < BGW; x += FR.int(24, 50)) { const r = FR.int(6, 12); fx.fillStyle = '#0f380f'; fx.beginPath(); fx.arc(x, 30, r, Math.PI, 0); fx.fill(); }
    } else {
      const c = k === 'boss' ? '#ff3d5a' : '#00ff9c';
      for (let x = 0; x < BGW; x += FR.int(40, 80)) {
        const h = FR.int(10, 28), w = FR.int(8, 16);
        fx.fillStyle = '#000'; fx.fillRect(x, 30 - h, w, h);
        fx.fillStyle = c; fx.globalAlpha = 0.7; fx.fillRect(x, 30 - h, w, 1); fx.globalAlpha = 0.25; fx.fillRect(x + 2, 32 - h, 1, h); fx.globalAlpha = 1;
      }
    }
    return { sky, layers, fg };
  }
  const bgCache = {};
  const bg = ti => bgCache[ti] || (bgCache[ti] = buildBG(ti));

  return { pip, chars, enemySprites, bit, tape, tapeEmpty, heart, heartEmpty, tiles, gift, giftUsed, spring, tree, bg, glow, walkman, BGW };
})();
