// SLEIGH RIDE: a 60-second bonus round. Fly Pip's rocket sleigh over the rooftops,
// grab bits and dodge chimneys and icicles. Unlocked by finding 6 mixtapes.
'use strict';

const BONUS_TAPES = 6, BONUS_TIME = 60 * 60;

function bonusUnlocked() {
  return Object.values(G.save.tapes).reduce((a, t) => a + t.filter(Boolean).length, 0) >= BONUS_TAPES;
}

function startBonus() {
  G.bonus = { t: 0, x: 0, py: 80, vy: 0, hp: 3, inv: 0, bits: 0, obs: [], items: [], nextObs: 90, nextItem: 30, over: 0, speed: 2.4 };
  G.parts = []; G.texts = [];
  G.initWeather(0);
  G.state = 'bonus';
  Sound.play('w1');
}

function updateBonus(taps) {
  const B = G.bonus, I = Input.cur;
  if (B.over) {
    B.over++;
    if (B.over > 60 && (Input.pressed.jump || Input.pressed.start || taps.length)) {
      transition(goMap);
    }
    updateParticles();
    return;
  }
  B.t++;
  B.speed = 2.4 + B.t / BONUS_TIME * 1.6;
  B.x += B.speed;
  // controls: hold up or jump to climb, down to dive
  const up = I.up || I.jump, down = I.down;
  B.vy += up ? -0.38 : down ? 0.38 : 0.16;
  B.vy = clamp(B.vy, -3.2, 3.4);
  B.py += B.vy;
  if (B.py < 18) { B.py = 18; B.vy = 0; }
  if (B.py > VH - 22) { B.py = VH - 22; B.vy = 0; }
  if (B.inv > 0) B.inv--;
  if (G.frame % 2 === 0) G.part(46 + G.cam.x, B.py + 6, -1.5 - Math.random(), (Math.random() - 0.5) * 0.6, Math.random() < 0.5 ? '#ffd84a' : '#ff5a6e', 18, 0);

  // spawn obstacles: chimneys from below, icicles from above, with a safe gap between
  if (--B.nextObs <= 0) {
    const gap = Math.max(62, 90 - B.t / 60);
    const gy = 30 + Math.random() * (VH - 60 - gap);
    const roll = Math.random();
    if (roll < 0.45) B.obs.push({ kind: 'chimney', x: VW + 10, top: gy + gap, w: 22 });
    else if (roll < 0.8) B.obs.push({ kind: 'icicle', x: VW + 10, bottom: gy, w: 22 });
    else { B.obs.push({ kind: 'chimney', x: VW + 10, top: gy + gap, w: 22 }, { kind: 'icicle', x: VW + 10, bottom: gy, w: 22 }); }
    B.nextObs = Math.max(48, 95 - B.t / 50);
  }
  if (--B.nextItem <= 0) {
    const y0 = 30 + Math.random() * (VH - 70), wave = Math.random() < 0.5;
    for (let i = 0; i < 5; i++) B.items.push({ kind: 'bit', x: VW + 10 + i * 14, y: y0 + (wave ? Math.sin(i * 0.9) * 14 : 0) });
    if (Math.random() < 0.3) B.items.push({ kind: 'gift', x: VW + 90, y: 30 + Math.random() * (VH - 70) });
    B.nextItem = 70 + Math.random() * 40;
  }
  const px = 40, pw = 22, ph = 12, py = B.py;
  for (const o of B.obs) {
    o.x -= B.speed;
    const hitY = o.kind === 'chimney' ? py + ph > o.top + 2 : py < o.bottom - 6;
    if (!o.hit && B.inv === 0 && px + pw > o.x + 3 && px < o.x + o.w - 3 && hitY) {
      o.hit = true; B.hp--; B.inv = 70; G.sfx('hurt'); G.shake(5); G.flash = 3;
      if (B.hp <= 0) endBonus();
    }
  }
  B.obs = B.obs.filter(o => o.x > -40);
  for (const it of B.items) {
    it.x -= B.speed;
    if (!it.got && px + pw > it.x && px < it.x + 10 && py + ph > it.y - 2 && py < it.y + 10) {
      it.got = true;
      if (it.kind === 'bit') { B.bits++; G.sfx('bit'); }
      else { B.bits += 10; G.sfx('tape'); G.texts.push({ x: it.x + 8 + G.cam.x, y: it.y, txt: '+10', c: '#ffd84a', life: 40 }); }
      G.burst(it.x + 4 + G.cam.x, it.y + 4, '#ffd84a', 6);
    }
  }
  B.items = B.items.filter(it => it.x > -20 && !it.got);
  G.cam.x = B.x; G.cam.y = 0;
  updateParticles();
  G.updateWeather();
  if (G.shakeT > 0) G.shakeT--;
  if (B.t >= BONUS_TIME) endBonus(true);
}

function endBonus(finished) {
  const B = G.bonus;
  if (finished) { B.bits += 25; G.award('sleigh'); } // finishing bonus
  B.over = 1; B.finished = !!finished;
  const s = G.save;
  s.wallet = (s.wallet || 0) + B.bits;
  B.best = !s.bonusBest || B.bits > s.bonusBest;
  if (B.best) s.bonusBest = B.bits;
  G.writeSave();
  G.sfx(finished ? 'clear' : 'boom');
}

function drawBonus() {
  const B = G.bonus;
  drawBG(0, B.x * 1.6, 12);
  const sx = G.shakeT > 0 ? (Math.random() - 0.5) * G.shakeT : 0;
  ctx.save(); ctx.translate(Math.round(sx), 0);
  // obstacles
  for (const o of B.obs) {
    const x = Math.round(o.x);
    if (o.kind === 'chimney') {
      const top = Math.round(o.top);
      ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 1, top - 1, o.w + 2, VH - top + 1);
      ctx.fillStyle = '#8a3a2a'; ctx.fillRect(x, top, o.w, VH - top);
      ctx.fillStyle = '#5a2218';
      for (let y = top + 6; y < VH; y += 6) { ctx.fillRect(x, y, o.w, 1); ctx.fillRect(x + ((y / 6) % 2 ? 5 : 13), y - 5, 1, 5); }
      ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 3, top - 4, o.w + 6, 6);
      ctx.fillStyle = '#eef6ff'; ctx.fillRect(x - 2, top - 5, o.w + 4, 3);
      if (G.frame % 6 === 0) G.part(x + o.w / 2 + G.cam.x, top - 6, -0.3, -0.6, 'rgba(200,200,220,.5)', 50, -0.005, 2);
    } else {
      const b = Math.round(o.bottom);
      ctx.fillStyle = '#a8c8e8'; ctx.fillRect(x - 2, 0, o.w + 4, Math.max(0, b - 18));
      ctx.fillStyle = '#eef6ff'; ctx.fillRect(x - 2, Math.max(0, b - 22), o.w + 4, 4);
      for (let i = 0; i < 4; i++) {
        const ix = x + i * 6, len = 12 + ((i * 7) % 9);
        ctx.fillStyle = '#7fb6e0'; ctx.beginPath(); ctx.moveTo(ix, b - 18); ctx.lineTo(ix + 3, b - 18 + len); ctx.lineTo(ix + 6, b - 18); ctx.fill();
        ctx.fillStyle = '#dff4ff'; ctx.beginPath(); ctx.moveTo(ix, b - 18); ctx.lineTo(ix + 3, b - 18 + len); ctx.lineTo(ix + 3, b - 18); ctx.fill();
      }
    }
  }
  for (const it of B.items) {
    if (it.kind === 'bit') ctx.drawImage(Art.bit[Math.floor(G.frame / 7) % 4], Math.round(it.x), Math.round(it.y));
    else ctx.drawImage(Art.gift, Math.round(it.x) - 4, Math.round(it.y) - 4);
  }
  // particles (world space)
  for (const p of G.parts) { ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - G.cam.x), Math.round(p.y), p.s, p.s); }
  ctx.globalAlpha = 1;
  for (const t of G.texts) Text.draw(ctx, t.txt, t.x - G.cam.x, t.y, t.c, 1, 'c');
  // the sleigh
  if (!(B.inv > 0 && Math.floor(B.inv / 3) % 2) && !(B.over && !B.finished)) {
    const x = 40, y = Math.round(B.py), tilt = clamp(B.vy, -2, 2);
    ctx.drawImage(hero().spr.idle.r, x + 6, y - 10 + Math.round(tilt * 0.5));
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 1, y - 1, 24, 10);
    ctx.fillStyle = '#d8344a'; ctx.fillRect(x, y, 22, 8);
    ctx.fillStyle = '#9e1c36'; ctx.fillRect(x, y + 5, 22, 3);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 2, y + 2, 18, 1);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x - 2, y + 10, 26, 2); ctx.fillRect(x + 22, y + 8, 2, 3);
    ctx.fillStyle = '#ffcf6b'; ctx.fillRect(x - 6 - (G.frame % 4), y + 2, 6 + (G.frame % 4), 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3, y + 3, 3, 2);
  }
  ctx.restore();
  G.drawWeather(ctx);
  // HUD
  ctx.fillStyle = 'rgba(8,4,20,.6)'; ctx.fillRect(0, 0, VW, 13);
  for (let i = 0; i < 3; i++) ctx.drawImage(i < B.hp ? Art.heart : Art.heartEmpty, 4 + i * 9, 3);
  ctx.drawImage(Art.bit[0], 36, 3); Text.draw(ctx, 'x' + pad(B.bits, 3), 46, 4, '#ffd84a');
  Text.draw(ctx, 'SLEIGH RIDE', 160, 4, '#9fe3ff', 1, 'c');
  Text.draw(ctx, Math.max(0, Math.ceil((BONUS_TIME - B.t) / 60)) + 's', 316, 4, '#ffffff', 1, 'r');
  if (B.t < 150 && !B.over) {
    ctx.fillStyle = 'rgba(8,4,20,.6)'; ctx.fillRect(60, 70, 200, 30);
    Text.draw(ctx, Input.isTouch ? 'HOLD A OR UP TO CLIMB' : 'HOLD UP OR Z TO CLIMB', 160, 76, '#ffffff', 1, 'c');
    Text.draw(ctx, 'DODGE CHIMNEYS AND ICICLES!', 160, 88, '#ff9be0', 1, 'c');
  }
  if (B.over) {
    ctx.fillStyle = 'rgba(8,4,20,' + Math.min(0.7, B.over / 40) + ')'; ctx.fillRect(0, 0, VW, VH);
    panel(80, 50, 160, 80, '#ffd84a');
    Text.draw(ctx, B.finished ? 'RIDE COMPLETE!' : 'CRASH LANDING!', 160, 60, '#ffd84a', 1, 'c');
    Text.draw(ctx, 'BITS BANKED  +' + B.bits, 160, 80, '#ffffff', 1, 'c');
    Text.draw(ctx, 'BEST  ' + (G.save.bonusBest || 0) + (B.best ? '  NEW!' : ''), 160, 94, '#5ef0ff', 1, 'c');
    if (B.over > 60 && G.frame % 60 < 40) Text.draw(ctx, 'PRESS A', 160, 114, '#ff3d8b', 1, 'c');
  }
}
