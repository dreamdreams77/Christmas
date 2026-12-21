// The player, enemies, pickups and the final boss.
'use strict';

// ---------------------------------------------------------------- tile physics helpers
function tileAt(L, tx, ty) {
  if (tx < 0 || tx >= L.w) return T_SOLID;      // side walls of the map
  if (ty < 0 || ty >= L.h) return T_EMPTY;
  return L.tiles[ty * L.w + tx];
}
let BLINK_PHASE = 0; // which set of on/off blocks is solid right now
const isSolid = t => t === T_SOLID || t === T_GIFT || t === T_USED || t === T_CRUMBLE || t === T_CONV_L || t === T_CONV_R ||
  (t === T_BLINK_A && BLINK_PHASE === 0) || (t === T_BLINK_B && BLINK_PHASE === 1);

function moveX(L, e, dx) {
  e.x += dx; e.hitWall = 0;
  const top = Math.floor(e.y / TILE), bot = Math.floor((e.y + e.h - 0.01) / TILE);
  if (dx > 0) {
    const tx = Math.floor((e.x + e.w - 0.01) / TILE);
    for (let ty = top; ty <= bot; ty++) if (isSolid(tileAt(L, tx, ty))) { e.x = tx * TILE - e.w; e.vx = 0; e.hitWall = 1; return; }
  } else if (dx < 0) {
    const tx = Math.floor(e.x / TILE);
    for (let ty = top; ty <= bot; ty++) if (isSolid(tileAt(L, tx, ty))) { e.x = (tx + 1) * TILE; e.vx = 0; e.hitWall = -1; return; }
  }
}
function moveY(L, e, dy) {
  const prevBottom = e.y + e.h;
  e.y += dy; e.onGround = false; e.bonk = null;
  const l = Math.floor(e.x / TILE), r = Math.floor((e.x + e.w - 0.01) / TILE);
  if (dy > 0) {
    const ty = Math.floor((e.y + e.h - 0.01) / TILE);
    for (let tx = l; tx <= r; tx++) {
      const t = tileAt(L, tx, ty);
      if (isSolid(t) || (t === T_PLAT && prevBottom <= ty * TILE + 0.5 && !e.dropT)) {
        e.y = ty * TILE - e.h; e.vy = 0; e.onGround = true; return;
      }
    }
  } else if (dy < 0) {
    const ty = Math.floor(e.y / TILE);
    let best = null;
    for (let tx = l; tx <= r; tx++) if (isSolid(tileAt(L, tx, ty))) {
      const d = Math.abs(tx * TILE + 8 - (e.x + e.w / 2));
      if (!best || d < best.d) best = { tx, ty, d };
    }
    if (best) { e.y = (ty + 1) * TILE; e.vy = 0; e.bonk = best; }
  }
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// ---------------------------------------------------------------- player
class Player {
  constructor(x, y) {
    this.x = x + 4; this.y = y + 4; this.w = 8; this.h = 12;
    this.vx = 0; this.vy = 0; this.face = 1;
    this.onGround = false; this.coyote = 0; this.jbuf = 0; this.jumpHeld = false;
    this.airJumps = 0; this.dashT = 0; this.canDash = true; this.dashCD = 0;
    this.inv = 0; this.anim = 0; this.dropT = 0; this.sx = 1; this.sy = 1; this.trail = [];
    this.combo = 0;
  }
  update(G) {
    const L = G.level, I = Input.cur, P = Input.pressed, th = THEMES[L.theme];
    const hasDJ = G.save.cleared >= 2, hasDash = G.save.cleared >= 4;
    if (this.inv > 0) this.inv--;
    if (this.dropT > 0) this.dropT--;
    if (this.dashCD > 0) this.dashCD--;
    if (P.jump) this.jbuf = 7; else if (this.jbuf > 0) this.jbuf--;

    const dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    if (this.dashT > 0) {
      this.dashT--;
      this.vy = 0;
      if (G.frame % 2 === 0) this.trail.push({ x: this.x, y: this.y, f: this.face, life: 12 });
      if (this.dashT === 0) this.vx *= 0.5;
    } else {
      const max = hero().speed * (G.save.upg.turbo ? 1.12 : 1) * (G.power > 0 ? 1.15 : 1), acc = this.onGround ? 0.3 : 0.2;
      if (dir) {
        this.face = dir;
        if (Math.abs(this.vx) < max || sign(this.vx) !== dir) this.vx += dir * acc;
        if (Math.abs(this.vx) > max && sign(this.vx) === dir) this.vx = lerp(this.vx, dir * max, 0.2);
      } else {
        const fr = this.onGround ? th.friction : 0.08;
        this.vx = Math.abs(this.vx) <= fr ? 0 : this.vx - sign(this.vx) * fr;
      }
      this.vy = Math.min(this.vy + hero().grav * (th.lowGrav ? 0.78 : 1), th.lowGrav ? 4.4 : 5.6);
    }

    // jumping
    if (this.onGround) { this.coyote = 6; this.airJumps = hasDJ ? 1 : 0; this.canDash = true; this.combo = 0; }
    else if (this.coyote > 0) this.coyote--;
    if (this.jbuf > 0) {
      const onPlat = this.onGround && this.standingOnPlat(L);
      if (I.down && onPlat) { this.dropT = 12; this.jbuf = 0; this.y += 1; }
      else if (this.coyote > 0) { this.jump(hero().jump); G.sfx('jump'); this.coyote = 0; }
      else if (this.airJumps > 0 && this.dashT === 0) {
        this.airJumps--; this.jump(-5.3); G.sfx('djump');
        for (let i = 0; i < 10; i++) G.part(this.x + 4, this.y + 12, (Math.random() - 0.5) * 2, Math.random() * 1.5, '#ffd84a', 20);
      }
    }
    if (!I.jump && this.jumpHeld && this.vy < 0) { this.vy *= 0.45; this.jumpHeld = false; }
    if (!I.jump) this.jumpHeld = false;

    // dash
    if (P.dash && hasDash && this.canDash && this.dashCD === 0 && this.dashT === 0) {
      this.dashT = 11; this.dashCD = 24; this.canDash = false; this.vx = 4.6 * (dir || this.face); this.vy = 0;
      G.sfx('dash'); G.shake(2);
    }

    const wasGround = this.onGround, fallV = this.vy;
    moveX(L, this, this.vx);
    moveY(L, this, this.vy);
    if (this.bonk) G.bonk(this.bonk.tx, this.bonk.ty);
    if (this.onGround) { // start crumbling blocks underfoot
      const ty = Math.floor((this.y + this.h + 1) / TILE);
      for (let tx = Math.floor(this.x / TILE); tx <= Math.floor((this.x + this.w - 0.01) / TILE); tx++)
        if (tileAt(L, tx, ty) === T_CRUMBLE) G.crumble(tx, ty);
      const under = tileAt(L, Math.floor((this.x + 4) / TILE), ty);
      if (under === T_CONV_L) moveX(L, this, -0.75); else if (under === T_CONV_R) moveX(L, this, 0.75);
    }
    if (!wasGround && this.onGround) {
      this.sx = 1.25; this.sy = 0.8;
      if (fallV > 3) for (let i = 0; i < 6; i++) G.part(this.x + 4, this.y + 12, (Math.random() - 0.5) * 2.5, -Math.random(), '#ffffff', 14);
    }
    this.sx = lerp(this.sx, 1, 0.2); this.sy = lerp(this.sy, 1, 0.2);

    // spikes
    if (this.touchSpike(L)) { G.hurt(true); }
    // fell out of the world
    if (this.y > L.h * TILE + 24) G.fell();

    // dust when running
    if (this.onGround && Math.abs(this.vx) > 1.6 && G.frame % 8 === 0)
      G.part(this.x + 4 - this.face * 4, this.y + 12, -this.face * 0.4, -0.3, 'rgba(255,255,255,.6)', 12);

    this.anim += this.onGround ? Math.abs(this.vx) * 0.12 : 0;
    this.trail.forEach(t => t.life--); this.trail = this.trail.filter(t => t.life > 0);
  }
  jump(v) { this.vy = v; this.jumpHeld = true; this.jbuf = 0; this.sx = 0.75; this.sy = 1.3; }
  standingOnPlat(L) {
    const ty = Math.floor((this.y + this.h + 1) / TILE);
    const l = Math.floor(this.x / TILE), r = Math.floor((this.x + this.w - 0.01) / TILE);
    let plat = false;
    for (let tx = l; tx <= r; tx++) { const t = tileAt(L, tx, ty); if (isSolid(t)) return false; if (t === T_PLAT) plat = true; }
    return plat;
  }
  touchSpike(L) {
    const l = Math.floor((this.x + 1) / TILE), r = Math.floor((this.x + this.w - 1) / TILE);
    const t0 = Math.floor((this.y + 2) / TILE), t1 = Math.floor((this.y + this.h - 0.01) / TILE);
    for (let ty = t0; ty <= t1; ty++) for (let tx = l; tx <= r; tx++)
      if (tileAt(L, tx, ty) === T_SPIKE && this.y + this.h > ty * TILE + 7) return true;
    return false;
  }
  frame() {
    if (!this.onGround) return this.vy < 0 ? 'jump' : 'fall';
    if (Math.abs(this.vx) > 0.3) return 'run' + (Math.floor(this.anim) % 4);
    return 'idle';
  }
  draw(ctx, G, cx, cy) {
    for (const t of this.trail) {
      ctx.globalAlpha = t.life / 24;
      ctx.drawImage(hero().spr.fall.w, Math.round(t.x - 2 - cx), Math.round(t.y - 2 - cy));
    }
    ctx.globalAlpha = 1;
    if (this.inv > 0 && Math.floor(this.inv / 3) % 2) return;
    let f = this.frame();
    if (f === 'idle' && G.frame % 180 < 6) f = 'blink';
    const set = hero().spr[f], img = this.dashT > 0 ? (this.face > 0 ? set.w : set.wl) : (this.face > 0 ? set.r : set.l);
    const w = 12 * this.sx, h = 14 * this.sy;
    ctx.drawImage(img, Math.round(this.x + 4 - w / 2 - cx), Math.round(this.y + 12 - h - cy), Math.round(w), Math.round(h));
  }
}

// ---------------------------------------------------------------- enemies
class Walker {
  constructor(x, y) { this.x = x + 3; this.y = y + 6; this.w = 10; this.h = 10; this.vx = -0.5; this.vy = 0; this.t = 0; this.kind = 'walker'; }
  update(G) {
    const L = G.level;
    this.t++;
    this.vy = Math.min(this.vy + 0.3, 5);
    moveX(L, this, this.vx * G.spd);
    if (this.hitWall) this.vx = -this.hitWall * 0.5;
    moveY(L, this, this.vy);
    if (this.onGround) { // turn at ledges
      const fx = this.vx > 0 ? this.x + this.w + 1 : this.x - 1;
      const t = tileAt(L, Math.floor(fx / TILE), Math.floor((this.y + this.h + 2) / TILE));
      if (!isSolid(t) && t !== T_PLAT) this.vx = -this.vx;
    }
    if (this.y > L.h * TILE + 40) this.dead = true;
  }
  draw(ctx, G, cx, cy) {
    const s = Art.enemySprites[G.level.theme].walker[Math.floor(this.t / 10) % 2];
    ctx.drawImage(this.vx > 0 ? s.r : s.l, Math.round(this.x - 1 - cx), Math.round(this.y - 2 - cy));
  }
}
class Flyer {
  constructor(x, y) { this.x = x + 2; this.y = y + 4; this.by = this.y; this.w = 12; this.h = 8; this.t = Math.random() * 100; this.vx = 0; this.kind = 'flyer'; }
  update(G) {
    this.t++;
    const p = G.player, dx = p.x - this.x;
    if (Math.abs(dx) < 130) this.vx = lerp(this.vx, sign(dx) * 0.55 * G.spd, 0.03); else this.vx *= 0.95;
    this.x += this.vx;
    this.y = this.by + Math.sin(this.t * 0.05) * 14;
  }
  draw(ctx, G, cx, cy) {
    const s = Art.enemySprites[G.level.theme].flyer[Math.floor(this.t / 8) % 2];
    ctx.drawImage(this.vx > 0 ? s.r : s.l, Math.round(this.x - cx), Math.round(this.y - cy));
  }
}
class Turret {
  constructor(x, y) { this.x = x + 2; this.y = y + 4; this.w = 12; this.h = 12; this.t = 40; this.face = -1; this.kind = 'turret'; }
  update(G) {
    const p = G.player, dx = p.x - this.x;
    this.face = dx > 0 ? 1 : -1;
    if (Math.abs(dx) < 170 && Math.abs(p.y - this.y) < 70 && --this.t <= 0) {
      this.t = G.save.midnight ? 70 : 110;
      G.bullets.push(new Bullet(this.x + 6 + this.face * 8, this.y + 4, this.face * 1.7, 0));
      G.sfx('shoot');
    }
  }
  draw(ctx, G, cx, cy) {
    const s = Art.enemySprites[G.level.theme].turret;
    const flash = this.t < 14 && this.t % 4 < 2;
    ctx.drawImage(flash ? (this.face > 0 ? s.w : s.wl) : (this.face > 0 ? s.r : s.l), Math.round(this.x - cx), Math.round(this.y - cy));
  }
}
class Hopper {
  constructor(x, y) { this.x = x + 2; this.y = y + 6; this.w = 12; this.h = 10; this.vx = 0; this.vy = 0; this.t = 40 + Math.random() * 40; this.face = -1; this.kind = 'hopper'; }
  update(G) {
    const L = G.level, p = G.player;
    this.vy = Math.min(this.vy + 0.3, 5);
    if (this.onGround) {
      this.vx = 0;
      if (--this.t <= 0 && Math.abs(p.x - this.x) < 160) {
        this.face = p.x > this.x ? 1 : -1;
        this.vy = -5.2; this.vx = this.face * 1.3; this.t = 70;
      }
    }
    moveX(L, this, this.vx);
    if (this.hitWall) this.vx = -this.vx;
    moveY(L, this, this.vy);
    if (this.y > L.h * TILE + 40) this.dead = true;
  }
  draw(ctx, G, cx, cy) {
    const s = Art.enemySprites[G.level.theme].hopper;
    if (!s) return;
    const crouch = this.onGround && this.t < 14, stretch = !this.onGround && this.vy < 0;
    const w = crouch ? 14 : stretch ? 10 : 12, h = crouch ? 8 : stretch ? 12 : 10;
    ctx.drawImage(this.face > 0 ? s.r : s.l, Math.round(this.x + 6 - w / 2 - cx), Math.round(this.y + 10 - h - cy), w, h);
  }
}
// falling "error" pop-up window (final boss, phase 2)
class Popup {
  constructor(x, y) { this.x = x - 14; this.y = y; this.w = 28; this.h = 16; this.vy = 0.8; this.t = 0; }
  update(G) {
    this.t++; this.vy = Math.min(this.vy + 0.05, 2.6); this.y += this.vy;
    if (this.y + this.h >= 160) { this.dead = true; G.burst(this.x + 14, 156, '#c0c0c0', 12); G.sfx('bump'); G.shake(2); }
  }
  draw(ctx, G, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = '#000'; ctx.fillRect(x + 2, y + 2, 28, 16);
    ctx.fillStyle = '#c0c0c0'; ctx.fillRect(x, y, 28, 16);
    ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 28, 1); ctx.fillRect(x, y, 1, 16);
    ctx.fillStyle = '#000080'; ctx.fillRect(x + 2, y + 2, 24, 4);
    ctx.fillStyle = '#c0c0c0'; ctx.fillRect(x + 22, y + 2, 3, 3);
    ctx.fillStyle = '#ff0000'; ctx.fillRect(x + 3, y + 8, 5, 5);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y + 9, 1, 1); ctx.fillRect(x + 6, y + 11, 1, 1); ctx.fillRect(x + 5, y + 10, 1, 1);
    ctx.fillStyle = '#000'; ctx.fillRect(x + 10, y + 9, 14, 1); ctx.fillRect(x + 10, y + 12, 10, 1);
  }
}
// floor-level laser sweep (final boss, phase 3): a warning line, then a beam you must jump over
class Laser {
  constructor() { this.x = 16; this.y = 151; this.w = 480; this.h = 7; this.t = 0; this.harmless = true; }
  update(G) {
    this.t++;
    this.harmless = this.t < 50;
    if (this.t === 50) { G.sfx('boom'); G.shake(4); }
    if (this.t > 80) this.dead = true;
  }
  draw(ctx, G, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    if (this.harmless) {
      if ((this.t >> 2) % 2) { ctx.fillStyle = 'rgba(255,61,90,.6)'; ctx.fillRect(x, y + 3, this.w, 1); }
      if (this.t % 20 < 10) Text.draw(ctx, 'JUMP!', 160, y - 30, '#ffd84a', 2, 'c');
    } else {
      ctx.fillStyle = 'rgba(255,61,90,.35)'; ctx.fillRect(x, y - 2, this.w, this.h + 4);
      ctx.fillStyle = '#ff3d5a'; ctx.fillRect(x, y, this.w, this.h);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y + 3, this.w, 2);
    }
  }
}
class Bullet {
  constructor(x, y, vx, vy) { this.x = x - 2; this.y = y - 2; this.w = 4; this.h = 4; this.vx = vx; this.vy = vy; this.life = 260; }
  update(G) {
    this.x += this.vx; this.y += this.vy;
    if (--this.life <= 0) this.dead = true;
    const t = tileAt(G.level, Math.floor((this.x + 2) / TILE), Math.floor((this.y + 2) / TILE));
    if (isSolid(t)) { this.dead = true; G.burst(this.x + 2, this.y + 2, '#ffffff', 4); }
  }
  draw(ctx, G, cx, cy) {
    const c = THEMES[G.level.theme].accent;
    ctx.fillStyle = c; ctx.fillRect(Math.round(this.x - cx) - 1, Math.round(this.y - cy), 6, 4);
    ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(this.x - cx), Math.round(this.y - cy) + 1, 4, 2);
  }
}

// ---------------------------------------------------------------- pickups & props
class Pickup {
  constructor(kind, x, y, n) { this.kind = kind; this.x = x + 4; this.y = y + 4; this.w = 8; this.h = 8; this.t = Math.random() * 60; this.n = n;
    if (kind === 'tape') { this.x = x + 2; this.w = 12; } }
  update() { this.t++; }
  draw(ctx, G, cx, cy) {
    const bob = Math.round(Math.sin(this.t * 0.08) * 2);
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + bob;
    if (this.kind === 'bit') ctx.drawImage(Art.bit[Math.floor(this.t / 7) % 4], x, y);
    else if (this.kind === 'heart') ctx.drawImage(Art.heart, x, y);
    else if (this.kind === 'walk') {
      ctx.globalAlpha = 0.3 + Math.sin(this.t * 0.15) * 0.15; ctx.fillStyle = ['#ff3d5a', '#ffd84a', '#5ef0ff', '#7dff7a'][Math.floor(this.t / 8) % 4];
      ctx.fillRect(x - 3, y - 3, 14, 14); ctx.globalAlpha = 1; ctx.drawImage(Art.walkman, x - 1, y - 1);
    }
    else if (this.kind === 'tape') {
      ctx.globalAlpha = 0.35 + Math.sin(this.t * 0.1) * 0.15; ctx.fillStyle = '#ff3d8b';
      ctx.fillRect(x - 2, y - 2, 16, 12); ctx.globalAlpha = 1;
      ctx.drawImage(Art.tape, x, y);
    }
  }
}
// ---------------------------------------------------------------- world guardians (mini-bosses)
const GUARDIANS = { 0: 'TIN TITAN', 1: 'CART KING', 2: 'NEON GARGOYLE', 5: 'PIXEL OGRE' };
class Guardian {
  constructor(x, y, theme) {
    this.w = 20; this.h = 20; this.x = x - 2; this.y = y - 4; this.vx = 0; this.vy = 0; this.t = 0; this.face = -1;
    this.hp = this.maxHp = theme >= 2 ? 4 : 3; this.speed = 0.7 + Math.min(theme, 3) * 0.2; this.inv = 0;
    this.state = 'sleep'; this.kind = 'guardian'; this.name = GUARDIANS[theme] || 'GUARDIAN'; this.minX = 0; this.maxX = 99999;
  }
  set(s) { this.state = s; this.t = 0; }
  update(G) {
    const L = G.level, p = G.player, angry = this.hp < this.maxHp;
    this.t++; if (this.inv > 0) this.inv--;
    this.vy = Math.min(this.vy + 0.32, 6);
    switch (this.state) {
      case 'sleep':
        if (Math.abs(p.x - this.x) < 170) { this.set('roar'); G.sfx('bosshit'); G.shake(4); }
        break;
      case 'roar': this.vx = 0; if (this.t > 50) this.set('walk'); break;
      case 'walk':
        if (this.t % 40 === 1) this.face = p.x > this.x ? 1 : -1;
        this.vx = this.face * this.speed * (angry ? 1.4 : 1) * G.spd;
        if (this.t > (angry ? 110 : 150)) this.set('crouch');
        break;
      case 'crouch': this.vx = 0; if (this.t > 28) { this.face = p.x > this.x ? 1 : -1; this.vy = -7; this.vx = this.face * 1.6; this.set('air'); } break;
      case 'air':
        if (this.onGround && this.t > 4) {
          G.shake(5); G.sfx('boom');
          const fy = this.y + this.h - 6;
          G.bullets.push(new Bullet(this.x, fy, -2.3, 0), new Bullet(this.x + this.w, fy, 2.3, 0));
          for (let i = 0; i < 10; i++) G.part(this.x + Math.random() * this.w, this.y + this.h, (Math.random() - 0.5) * 3, -Math.random() * 2, '#ffffff', 20);
          this.set('walk');
        }
        break;
      case 'dying':
        this.vx = 0;
        if (this.t % 6 === 0) { G.burst(this.x + Math.random() * this.w, this.y + Math.random() * this.h, ['#ffd84a', '#fff', THEMES[L.theme].accent][this.t % 3], 8); G.sfx('stomp'); }
        if (this.t > 70) { this.dead = true; G.guardianDefeated(this); }
        break;
    }
    moveX(L, this, this.vx);
    if (this.x < this.minX) { this.x = this.minX; this.face = 1; }
    if (this.x + this.w > this.maxX) { this.x = this.maxX - this.w; this.face = -1; }
    moveY(L, this, this.vy);
  }
  hit(G) {
    if (this.inv > 0 || this.state === 'dying' || this.state === 'sleep') return false;
    this.hp--; this.inv = 50; G.sfx('bosshit'); G.shake(4); G.hitStop = 5;
    G.burst(this.x + this.w / 2, this.y, '#ffd84a', 12);
    if (this.hp <= 0) this.set('dying'); else this.set('walk');
    return true;
  }
  draw(ctx, G, cx, cy) {
    const set = Art.enemySprites[G.level.theme].walker;
    if (!set) return;
    const s = set[Math.floor(this.t / (this.state === 'walk' ? 8 : 20)) % 2];
    const flash = this.inv > 0 && this.inv % 6 < 3;
    const img = flash ? (this.face > 0 ? s.w : s.wl) : (this.face > 0 ? s.r : s.l);
    const sq = this.state === 'crouch' ? 4 : 0, sh = this.state === 'roar' || this.state === 'crouch' ? (this.t % 4 < 2 ? 1 : -1) : 0;
    ctx.drawImage(img, Math.round(this.x - 2 - cx + sh), Math.round(this.y - 4 + sq - cy), 24, 24 - sq);
    // crown so it reads as a boss
    const x = Math.round(this.x + 4 - cx + sh), y = Math.round(this.y - 10 + sq - cy);
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 1, y - 1, 14, 6);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x, y + 2, 12, 3); ctx.fillRect(x, y, 2, 2); ctx.fillRect(x + 5, y - 1, 2, 3); ctx.fillRect(x + 10, y, 2, 2);
    ctx.fillStyle = '#ff3d5a'; ctx.fillRect(x + 5, y + 3, 2, 1);
    if (this.state === 'sleep' && G.frame % 60 < 40) Text.draw(ctx, 'Z', x + 14, y - 6 - (G.frame % 60) / 10, '#ffffff', 1, 'l');
  }
}

// wooden signpost with a tip that pops up when you walk past
class Sign {
  constructor(x, y, lines) { this.x = x + 2; this.y = y + 2; this.w = 12; this.h = 14; this.lines = lines; this.kind = 'sign'; this.near = 0; }
  update(G) {
    const p = G.player, close = Math.abs(p.x + 4 - (this.x + 6)) < 40 && Math.abs(p.y - this.y) < 48;
    this.near = clamp(this.near + (close ? 0.15 : -0.15), 0, 1);
  }
  draw(ctx, G, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x + 5, y + 6, 3, 8); ctx.fillRect(x - 1, y - 1, 15, 9);
    ctx.fillStyle = '#a0683a'; ctx.fillRect(x, y, 13, 7); ctx.fillStyle = '#7a4a24'; ctx.fillRect(x + 6, y + 7, 1, 7); ctx.fillRect(x, y + 5, 13, 2);
    ctx.fillStyle = '#e8c08a'; ctx.fillRect(x + 2, y + 2, 9, 1); ctx.fillRect(x + 2, y + 4, 6, 1);
    if (this.near <= 0) return;
    const w = Math.max(...this.lines.map(l => Text.width(l))) + 10, h = this.lines.length * 9 + 7;
    const bx = clamp(x + 6 - w / 2, 2, VW - w - 2), by = y - h - 8 - Math.round((1 - this.near) * 6);
    ctx.globalAlpha = this.near;
    ctx.fillStyle = '#1a1030'; ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
    ctx.fillStyle = '#fff4e0'; ctx.fillRect(bx, by, w, h);
    ctx.fillStyle = '#fff4e0'; ctx.fillRect(x + 4, by + h, 5, 3); ctx.fillStyle = '#1a1030'; ctx.fillRect(x + 3, by + h, 1, 3); ctx.fillRect(x + 9, by + h, 1, 3);
    this.lines.forEach((l, i) => Text.draw(ctx, l, bx + 5, by + 4 + i * 9, '#1a1030', 1, 'l', null));
    ctx.globalAlpha = 1;
  }
}
class Fan {
  constructor(x, y) { this.x = x; this.y = y; this.w = 16; this.h = 16; this.kind = 'fan'; this.t = 0; this.reach = 120; }
  update(G) {
    this.t++;
    const p = G.player, cx = p.x + 4;
    if (cx > this.x - 2 && cx < this.x + 18 && p.y + p.h > this.y - this.reach && p.y < this.y + 4) {
      p.vy = Math.max(p.vy - 0.62, -3.4);
      if (p.vy < 0) { p.airJumps = Math.max(p.airJumps, G.save.cleared >= 2 ? 1 : 0); p.canDash = true; }
    }
    if (this.t % 4 === 0) G.part(this.x + 2 + Math.random() * 12, this.y, (Math.random() - 0.5) * 0.3, -2 - Math.random() * 1.5, 'rgba(220,220,255,.5)', 40, 0);
  }
  draw(ctx, G, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy);
    ctx.globalAlpha = 0.08; ctx.fillStyle = '#e0ccff'; ctx.fillRect(x + 1, y - this.reach, 14, this.reach); ctx.globalAlpha = 1;
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x, y + 6, 16, 10);
    ctx.fillStyle = '#5a5f78'; ctx.fillRect(x + 1, y + 7, 14, 8);
    ctx.fillStyle = '#cfd3e0'; ctx.fillRect(x + 1, y + 7, 14, 1);
    const f = Math.floor(this.t / 2) % 3;
    ctx.fillStyle = '#1a1030';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 2 + ((i * 4 + f) % 12), y + 9, 2, 5);
    ctx.fillStyle = '#ffb36b'; ctx.fillRect(x + 7, y + 10, 2, 2);
  }
}
class Spring {
  constructor(x, y) { this.x = x; this.y = y + 4; this.w = 16; this.h = 12; this.sq = 0; this.kind = 'spring'; }
  update() { if (this.sq > 0) this.sq--; }
  draw(ctx, G, cx, cy) { ctx.drawImage(Art.spring[this.sq > 0 ? 1 : 0], Math.round(this.x - cx), Math.round(this.y - 4 - cy)); }
}
class Checkpoint {
  constructor(x, y) { this.x = x + 1; this.y = y - 6; this.w = 14; this.h = 22; this.on = false; this.kind = 'check'; }
  update() {}
  draw(ctx, G, cx, cy) {
    const img = this.on ? Art.tree.on[Math.floor(G.frame / 15) % 4] : Art.tree.off;
    if (this.on) { ctx.globalAlpha = 0.25 + Math.sin(G.frame * 0.1) * 0.1; ctx.fillStyle = '#ffd84a';
      ctx.beginPath(); ctx.arc(this.x + 7 - cx, this.y + 4 - cy, 9, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.drawImage(img, Math.round(this.x - cx), Math.round(this.y - cy));
  }
}
class Goal {
  constructor(x, y, locked) { this.x = x - 4; this.y = y - 178; this.w = 24; this.h = 194; this.kind = 'goal'; this.locked = !!locked; } // tall hitbox: can't be jumped over
  update() {}
  draw(ctx, G, cx, cy) {
    if (this.locked) return;
    const x = Math.round(this.x - cx), y = Math.round(this.y + 160 - cy), t = G.frame;
    // light beam
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.12 + 0.06 * Math.sin(t * 0.08 + i);
      ctx.fillStyle = ['#ffd84a', '#ff5a6e', '#5ef0ff'][i];
      ctx.fillRect(x + 4 + i * 3, y - 200, 16 - i * 6, 220);
    }
    ctx.globalAlpha = 1;
    // giant gift
    const by = y + 12 + Math.round(Math.sin(t * 0.06) * 2);
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x, by, 24, 22);
    ctx.fillStyle = '#2fa050'; ctx.fillRect(x + 1, by + 1, 22, 20);
    ctx.fillStyle = '#1f7a3a'; ctx.fillRect(x + 1, by + 16, 22, 5);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 10, by + 1, 4, 20); ctx.fillRect(x + 1, by + 8, 22, 4);
    ctx.fillStyle = '#fff3a0'; ctx.fillRect(x + 10, by + 1, 1, 20);
    ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 5, by - 5, 6, 5); ctx.fillRect(x + 13, by - 5, 6, 5);
    ctx.fillStyle = '#e09a1a'; ctx.fillRect(x + 7, by - 3, 2, 2); ctx.fillRect(x + 15, by - 3, 2, 2);
    for (let i = 0; i < 4; i++) {
      const a = t * 0.05 + i * Math.PI / 2;
      ctx.fillStyle = '#fff'; ctx.fillRect(x + 12 + Math.cos(a) * 18, by + 10 + Math.sin(a) * 10, 1, 1);
    }
  }
}

// ---------------------------------------------------------------- KRAMPUS.EXE
class Boss {
  constructor(x, y) {
    this.w = 40; this.h = 34; this.x = 240; this.y = 30; this.hp = 8; this.maxHp = 8;
    this.state = 'intro'; this.t = 0; this.inv = 0; this.home = 30; this.kind = 'boss'; this.shot = 60;
  }
  update(G) {
    const p = G.player, fast = this.hp <= 4;
    this.t++; if (this.inv > 0) this.inv--;
    const cxA = 256; // arena center
    switch (this.state) {
      case 'intro':
        this.y = lerp(this.y, this.home, 0.05);
        if (this.t > 200) this.set('float'); // the error-window intro plays meanwhile
        break;
      case 'float': {
        const sp = (fast ? 0.03 : 0.022) * (G.save.midnight ? 1.25 : 1);
        this.x = cxA - this.w / 2 + Math.sin(this.t * sp) * 150;
        this.y = this.home + Math.sin(this.t * sp * 2) * 8;
        if (--this.shot <= 0) {
          this.shot = fast ? 60 : 85;
          const ox = this.x + this.w / 2, oy = this.y + this.h - 4;
          const a = Math.atan2(p.y - oy, p.x - ox), n = fast ? 5 : 3;
          for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.28; G.bullets.push(new Bullet(ox, oy, Math.cos(b) * 1.8, Math.sin(b) * 1.8)); }
          G.sfx('shoot');
        }
        if (this.hp <= 5 && this.t % 75 === 30) { // phase 2: error windows rain down
          const px = clamp(p.x + (Math.random() - 0.5) * 120, 24, 460);
          G.bullets.push(new Popup(px, -20)); G.sfx('menu');
        }
        if (this.t > (fast ? 200 : 260)) this.set(this.hp <= 2 && this.lasers < 2 ? 'charge' : 'aim');
        break;
      }
      case 'charge': // phase 3: floor laser sweep
        this.x = lerp(this.x, 236, 0.05); this.y = lerp(this.y, this.home - 6, 0.05);
        if (this.t === 1) { G.bullets.push(new Laser()); this.lasers = (this.lasers || 0) + 1; }
        if (this.t > 110) this.set('float');
        break;
      case 'aim':
        this.x = lerp(this.x, clamp(p.x - this.w / 2, 20, 452), 0.06);
        if (this.t > 45) this.set('dive');
        break;
      case 'dive':
        this.y += 5;
        if (this.y + this.h >= 160) {
          this.y = 160 - this.h; this.set('stuck'); G.shake(6); G.sfx('boom');
          for (let i = 0; i < 20; i++) G.part(this.x + Math.random() * this.w, 158, (Math.random() - 0.5) * 4, -Math.random() * 4, '#ff3d5a', 30, 0.15);
          if (fast) G.enemies.push(new Flyer(this.x + 10, 40));
        }
        break;
      case 'stuck':
        if (this.t > (fast ? 80 : 110)) this.set('rise');
        break;
      case 'rise':
        this.y = lerp(this.y, this.home, 0.06);
        if (Math.abs(this.y - this.home) < 1) { this.lasers = 0; this.set('float'); }
        break;
      case 'dying':
        if (this.t % 6 === 0) { G.burst(this.x + Math.random() * this.w, this.y + Math.random() * this.h, ['#ff3d5a', '#ffd84a', '#fff'][this.t % 3], 10); G.sfx('boom'); G.shake(3); }
        this.y += 0.3;
        if (this.t > 230) { this.dead = true; G.bossDefeated(); }
        break;
    }
  }
  set(s) { this.state = s; this.t = 0; }
  hit(G) {
    if (this.inv > 0 || this.state === 'dying' || this.state === 'intro') return false;
    this.hp--; this.inv = 50; G.sfx('bosshit'); G.shake(4);
    G.burst(this.x + this.w / 2, this.y + 6, '#ffd84a', 14);
    if (this.hp <= 0) { this.set('dying'); G.bullets.length = 0; }
    else if (this.state === 'stuck') this.set('rise');
    return true;
  }
  draw(ctx, G, cx, cy) {
    const x = Math.round(this.x - cx), y = Math.round(this.y - cy) + (this.state === 'aim' ? (this.t % 4 < 2 ? 1 : -1) : 0);
    const flash = this.inv > 0 && this.inv % 6 < 3;
    // horns
    ctx.fillStyle = '#3a2018';
    ctx.beginPath(); ctx.moveTo(x + 4, y + 4); ctx.quadraticCurveTo(x - 8, y - 6, x - 2, y - 16); ctx.quadraticCurveTo(x + 2, y - 4, x + 12, y + 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 36, y + 4); ctx.quadraticCurveTo(x + 48, y - 6, x + 42, y - 16); ctx.quadraticCurveTo(x + 38, y - 4, x + 28, y + 2); ctx.fill();
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(x - 2, y - 14, 2, 3); ctx.fillRect(x + 42, y - 14, 2, 3);
    // monitor case
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x - 1, y - 1, 42, 32);
    ctx.fillStyle = flash ? '#ffffff' : '#d8cfb0'; ctx.fillRect(x, y, 40, 30);
    ctx.fillStyle = flash ? '#ffffff' : '#a89e80'; ctx.fillRect(x, y + 26, 40, 4); ctx.fillRect(x + 36, y, 4, 30);
    ctx.fillStyle = '#f4ecd0'; ctx.fillRect(x, y, 40, 1);
    ctx.fillStyle = '#1a1030'; ctx.fillRect(x + 12, y + 30, 16, 4); ctx.fillStyle = '#a89e80'; ctx.fillRect(x + 8, y + 33, 24, 2);
    ctx.fillStyle = '#3aff6a'; ctx.fillRect(x + 31, y + 27, 2, 1);
    // screen
    const sx = x + 4, sy = y + 3;
    ctx.fillStyle = '#10061a'; ctx.fillRect(sx, sy, 30, 21);
    if (this.state === 'stuck' || this.state === 'dying') {
      for (let i = 0; i < 40; i++) { ctx.fillStyle = Math.random() < 0.5 ? '#5a4a7a' : '#2a1a40'; ctx.fillRect(sx + Math.random() * 30, sy + Math.random() * 21, 2, 1); }
      Text.draw(ctx, 'X  X', sx + 15, sy + 6, '#ffd84a', 1, 'c', null);
      Text.draw(ctx, '~~~', sx + 15, sy + 14, '#ffd84a', 1, 'c', null);
    } else {
      const eye = this.hp <= 4 ? '#ffd84a' : '#ff3d5a';
      ctx.fillStyle = eye;
      ctx.fillRect(sx + 5, sy + 6, 6, 3); ctx.fillRect(sx + 19, sy + 6, 6, 3);
      ctx.fillRect(sx + 4, sy + 4, 2, 2); ctx.fillRect(sx + 24, sy + 4, 2, 2);
      ctx.fillStyle = '#ff3d5a';
      for (let i = 0; i < 6; i++) ctx.fillRect(sx + 6 + i * 3, sy + 14 + (i % 2) * 2, 2, 2);
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      for (let i = 0; i < 21; i += 2) ctx.fillRect(sx, sy + i, 30, 1);
    }
    ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(sx + 1, sy + 1, 8, 2);
  }
}
