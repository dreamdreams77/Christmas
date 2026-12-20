// Keyboard, gamepad and on-screen touch controls, merged into one button state.
'use strict';

const Input = (() => {
  const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'dash', 'start'];
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyZ: 'jump', KeyK: 'jump', KeyC: 'jump',
    KeyX: 'dash', KeyJ: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash',
    Enter: 'start', Escape: 'start', KeyP: 'start'
  };
  const keys = {}, touch = {}, cur = {}, prev = {}, pressed = {};
  ACTIONS.forEach(a => { keys[a] = touch[a] = cur[a] = prev[a] = pressed[a] = false; });
  let tapQueue = [];

  window.addEventListener('keydown', e => {
    const a = KEYMAP[e.code];
    if (a) { keys[a] = true; e.preventDefault(); }
    Sound.unlock();
  });
  window.addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) { keys[a] = false; e.preventDefault(); } });
  window.addEventListener('blur', () => ACTIONS.forEach(a => (keys[a] = touch[a] = false)));

  // ---------------- touch
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (isTouch) document.documentElement.classList.add('touch');

  function bindButton(id, action) {
    const el = document.getElementById(id);
    if (!el) return;
    const on = e => { e.preventDefault(); Sound.unlock(); touch[action] = true; el.classList.add('down'); };
    const off = e => { e.preventDefault(); touch[action] = false; el.classList.remove('down'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  }
  bindButton('bA', 'jump');
  bindButton('bB', 'dash');
  bindButton('bS', 'start');
  const bF = document.getElementById('bF');
  if (bF) bF.addEventListener('pointerdown', e => {
    e.preventDefault();
    const d = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (d.requestFullscreen) d.requestFullscreen().then(() => {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    }).catch(() => {});
  });

  // D-pad: direction from thumb position relative to pad center; supports sliding.
  const pad = document.getElementById('pad'), nub = document.getElementById('nub');
  let padId = null;
  function padSet(e) {
    const r = pad.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const dead = r.width * 0.14;
    touch.left = dx < -dead; touch.right = dx > dead;
    touch.up = dy < -dead * 1.6; touch.down = dy > dead * 1.6;
    const m = Math.min(1, Math.hypot(dx, dy) / (r.width / 2));
    const ang = Math.atan2(dy, dx);
    nub.style.transform = `translate(${Math.cos(ang) * m * 34}px, ${Math.sin(ang) * m * 34}px)`;
  }
  function padOff() { padId = null; touch.left = touch.right = touch.up = touch.down = false; nub.style.transform = ''; }
  if (pad) {
    pad.addEventListener('pointerdown', e => { e.preventDefault(); Sound.unlock(); padId = e.pointerId; pad.setPointerCapture(e.pointerId); padSet(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padSet(e); });
    pad.addEventListener('pointerup', e => { if (e.pointerId === padId) padOff(); });
    pad.addEventListener('pointercancel', padOff);
  }

  // Taps on the game screen itself (for menus).
  function bindScreen(canvas, toGame) {
    canvas.addEventListener('pointerdown', e => {
      e.preventDefault(); Sound.unlock();
      const p = toGame(e.clientX, e.clientY);
      if (p) tapQueue.push(p);
    });
  }

  function update() {
    let gp = {};
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const g of pads) {
      if (!g) continue;
      const b = i => g.buttons[i] && g.buttons[i].pressed;
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      gp = { left: ax < -0.4 || b(14), right: ax > 0.4 || b(15), up: ay < -0.5 || b(12), down: ay > 0.5 || b(13),
        jump: b(0) || b(3), dash: b(2) || b(1) || b(5) || b(7), start: b(9) };
      break;
    }
    for (const a of ACTIONS) {
      prev[a] = cur[a];
      cur[a] = !!(keys[a] || touch[a] || gp[a]);
      pressed[a] = cur[a] && !prev[a];
    }
  }
  function takeTaps() { const t = tapQueue; tapQueue = []; return t; }

  return { cur, pressed, update, bindScreen, takeTaps, isTouch };
})();
