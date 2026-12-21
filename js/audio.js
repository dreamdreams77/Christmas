// Chiptune music + sound effects, all synthesized with WebAudio (no audio files).
'use strict';

const Sound = (() => {
  let ctx = null, master, musicBus, sfxBus, noiseBuf, pulse25, pulse12;
  let timer = null, song = null, songName = null, step = 0, nextTime = 0, pending = null;
  const opts = { music: true, sfx: true };

  function pulseWave(duty) {
    const n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      re[i] = Math.sin(2 * Math.PI * i * duty) / (i * Math.PI);
      im[i] = (1 - Math.cos(2 * Math.PI * i * duty)) / (i * Math.PI);
    }
    return ctx.createPeriodicWave(re, im);
  }

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.55; master.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = opts.music ? 0.32 : 0; musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = opts.sfx ? 0.55 : 0; sfxBus.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      pulse25 = pulseWave(0.25); pulse12 = pulseWave(0.125);
      if (pending) { const p = pending; pending = null; play(p); }
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const parseNote = s => { const m = /^([A-G][#b]?)(\d)$/.exec(s); return m ? NOTE[m[1]] + 12 * (+m[2] + 1) : null; };

  function osc(type, freq, t, dur, vol, bus, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (type === 'p25') o.setPeriodicWave(pulse25);
    else if (type === 'p12') o.setPeriodicWave(pulse12);
    else o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.setValueAtTime(vol, t + Math.max(0.01, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.03);
  }
  function noise(t, dur, vol, bus, hp) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  // ------------------------------------------------------------ songs
  // chords: one per bar ("A:m"), lead: 16 tokens per bar ('.' rest, '-' hold)
  const QUAL = { M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], dim: [0, 3, 6] };
  const SONGS_SRC = {
    title: { bpm: 112, chords: ['C:M', 'A:m', 'F:M', 'G:M', 'F:M', 'G:M', 'E:m', 'A:m'], arp: 'up', bass: 'oct', drums: 'k...s...k.k.s...',
      lead: 'E5 - - G5 - - C6 - B5 - G5 - E5 - - - C5 - - E5 - - A5 - G5 - E5 - C5 - D5 - F5 - - A5 - - C6 - A5 - F5 - A5 - G5 - G5 - - - B5 - D6 - - - B5 - G5 - - - A5 - - C6 - - F6 - E6 - C6 - A5 - - - B5 - - D6 - - G6 - F6 - D6 - B5 - - - G5 - - B5 - - E6 - D6 - B5 - G5 - - - A5 - - - C6 - - - E6 - - - - - - -' },
    map: { bpm: 100, chords: ['C:M7', 'F:M7', 'D:m7', 'G:7'], arp: 'updown', bass: 'root', drums: 'k.......s.......', lead: null },
    w1: { bpm: 132, chords: ['F:M', 'C:M', 'D:m', 'Bb:M', 'G:m', 'C:M', 'A:m', 'D:m'], arp: 'up', bass: 'oct', drums: 'k...s..kk...s...', bell: true,
      lead: 'C6 - A5 - F5 - A5 - C6 - D6 - C6 - A5 - G5 - E5 - C5 - E5 - G5 - - - E5 - - - F5 - A5 - D6 - A5 - F5 - E5 - D5 - F5 - D6 - - - C6 - Bb5 - A5 - - - G5 - - - G5 - Bb5 - D6 - Bb5 - G5 - A5 - Bb5 - - - C6 - - - E6 - D6 - C6 - G5 - E5 - - - A5 - C6 - E6 - - - D6 - C6 - A5 - - - D6 - - - C6 - A5 - F5 - - - - - - -' },
    w2: { bpm: 96, chords: ['F:M7', 'E:m7', 'D:m7', 'C:M7', 'Bb:M7', 'A:m7', 'G:m7', 'C:7'], arp: 'updown', bass: 'walk', drums: 'k..k..s.k.k...s.',
      lead: 'A5 - - - G5 - E5 - - - C5 - E5 - - - D5 - - - E5 - G5 - - - B5 - - - - - A5 - - - F5 - - - C6 - - - A5 - G5 - E5 - - - - - - - G5 - B4 - C5 - - - D6 - - - C6 - Bb5 - - - A5 - F5 - - - C6 - - - B5 - G5 - - - E5 - - - - - Bb5 - - - A5 - F5 - - - D5 - F5 - - - E5 - G5 - Bb5 - - - C6 - - - - - - -' },
    w3: { bpm: 120, chords: ['A:m', 'F:M', 'C:M', 'G:M', 'F:M', 'G:M', 'E:m', 'A:m'], arp: 'up', bass: 'pump', drums: 'k...s...k...s.s.',
      lead: 'A4 - C5 - E5 - A5 - - - G5 - E5 - - - F5 - - - E5 - C5 - - - A4 - C5 - - - E5 - - - G5 - C6 - - - B5 - G5 - - - D5 - - - G5 - B5 - - - A5 - G5 - D5 - C6 - - - A5 - F5 - - - A5 - C6 - - - D6 - - - B5 - G5 - - - B5 - D6 - - - E6 - - - D6 - B5 - - - G5 - E5 - - - A5 - - - - - - - E5 - G5 - A5 - - -' },
    w4: { bpm: 144, chords: ['E:m', 'C:M', 'D:M', 'B:M', 'C:M', 'D:M', 'E:m', 'B:M'], arp: 'up', bass: 'pump', drums: 'k.k.s.k.k.k.s..s',
      lead: 'E5 . E5 . G5 . B5 . E6 - D6 - B5 - G5 - E5 . E5 . G5 . C6 . E6 - D6 - C6 - G5 - F#5 . F#5 . A5 . D6 . F#6 - E6 - D6 - A5 - D#5 - F#5 - B5 - D#6 - - - B5 - F#5 - D#5 - G5 . G5 . C6 . E6 . G6 - E6 - C6 - G5 - A5 . A5 . D6 . F#6 . A6 - F#6 - D6 - A5 - B5 - E6 - G6 - E6 - B5 - G5 - E5 - - - D#6 - - - B5 - F#5 - D#5 - F#5 - B5 - - -' },
    boss: { bpm: 156, chords: ['E:m', 'F:M', 'E:m', 'D#:dim'], arp: 'up', bass: 'pump', drums: 'kk..s.k.k.k.s.ss',
      lead: 'E5 . G5 . E5 . A#5 . B5 - - - A#5 . G5 . F5 . A5 . F5 . C6 . B5 - - - A5 . F5 . E5 . G5 . E5 . A#5 . B5 - - - A#5 . G5 . D#5 . F#5 . A5 . F#5 . D#5 . B4 . D#5 - - -' },
    w5: { bpm: 140, chords: ['A:m', 'F:M', 'G:M', 'E:m'], arp: 'up', bass: 'oct', drums: 'k...s.k.k...s...',
      lead: 'A5 . C6 . E6 . C6 . A5 - G5 - E5 - - - F5 . A5 . C6 . A5 . F5 - E5 - C5 - - - G5 . B5 . D6 . B5 . G5 - A5 - B5 - - - E5 - G5 - B5 - E6 - D6 - B5 - G5 - E5 -' },
    power: { bpm: 168, chords: ['C:M', 'A:m', 'F:M', 'G:M'], arp: 'up', bass: 'oct', drums: 'k.s.k.s.k.s.kss.', bell: true,
      lead: 'C6 . E6 . G6 . E6 . C6 . E6 . G6 - - - A5 . C6 . E6 . C6 . A5 . C6 . E6 - - - F5 . A5 . C6 . A5 . F5 . A5 . C6 - - - G5 . B5 . D6 . G6 . F6 . D6 . B5 - - -' },
    end: { bpm: 100, chords: ['C:M', 'G:M', 'A:m', 'F:M'], arp: 'updown', bass: 'root', drums: 'k.......s.......', bell: true,
      lead: 'G5 - - - E5 - - - C5 - D5 - E5 - - - D5 - - - B4 - - - G4 - - - - - - - C5 - - - E5 - - - A5 - G5 - E5 - - - F5 - - - E5 - D5 - C5 - - - - - - -' }
  };
  function compile(src) {
    const bars = src.chords.length, len = bars * 16;
    const lead = new Array(len).fill(null), bass = new Array(len).fill(null), arp = new Array(len).fill(null);
    const chordNotes = src.chords.map(c => { const [r, q] = c.split(':'); return QUAL[q].map(i => NOTE[r] + 48 + i); });
    if (src.lead) {
      const tk = src.lead.trim().split(/\s+/);
      for (let i = 0; i < len; i++) {
        const t = tk[i % tk.length], m = parseNote(t);
        if (m !== null) { let d = 1; while (tk[(i + d) % tk.length] === '-' && d < 16) d++; lead[i] = [m, d]; }
      }
    }
    for (let b = 0; b < bars; b++) {
      const ch = chordNotes[b], root = ch[0] - 12;
      for (let s = 0; s < 16; s++) {
        const i = b * 16 + s;
        if (src.bass === 'oct') { if (s % 2 === 0) bass[i] = [s % 4 === 0 ? root : root + 12, 1]; }
        else if (src.bass === 'root') { if (s % 4 === 0) bass[i] = [root, 3]; }
        else if (src.bass === 'pump') { if (s % 2 === 0) bass[i] = [root, 1]; }
        else if (src.bass === 'walk') { if (s % 4 === 0) bass[i] = [[root, root + 7, root + 12, root + 7][s / 4], 3]; }
        const ext = [...ch, ch[0] + 12, ch[1] + 12];
        if (src.arp === 'up') arp[i] = [ext[s % ext.length] + 12, 1];
        else if (src.arp === 'updown') { const k = [0, 1, 2, 3, 2, 1][s % 6]; arp[i] = [ext[k] + 12, 1]; }
      }
    }
    return { bpm: src.bpm, len, lead, bass, arp, drums: src.drums, bell: !!src.bell };
  }
  const SONGS = {};
  for (const k in SONGS_SRC) SONGS[k] = compile(SONGS_SRC[k]);

  function playStep(i, t, sp) {
    const L = song.lead[i], B = song.bass[i], A = song.arp[i];
    if (L) {
      osc('p25', mtof(L[0]), t, L[1] * sp * 0.95, 0.16, musicBus);
      if (song.bell) osc('sine', mtof(L[0] + 12), t, Math.min(0.5, L[1] * sp), 0.06, musicBus);
    }
    if (B) osc('triangle', mtof(B[0]), t, B[1] * sp * 0.9, 0.42, musicBus);
    if (A) osc('p12', mtof(A[0]), t, sp * 0.8, 0.045, musicBus);
    const d = song.drums[i % 16];
    if (d === 'k') osc('sine', 150, t, 0.14, 0.7, musicBus, 40);
    else if (d === 's') { noise(t, 0.12, 0.35, musicBus, 1500); osc('triangle', 220, t, 0.06, 0.2, musicBus, 120); }
    if (i % 2 === 0) noise(t, 0.03, 0.12, musicBus, 7000);
  }
  function schedule() {
    if (!song || !ctx) return;
    const sp = 60 / song.bpm / 4;
    while (nextTime < ctx.currentTime + 0.15) {
      playStep(step, nextTime, sp);
      step = (step + 1) % song.len; nextTime += sp;
    }
  }
  function play(name) {
    if (!ctx) { pending = name; return; }
    if (songName === name) return;
    stop(); songName = name; song = SONGS[name]; step = 0;
    nextTime = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 25); schedule();
  }
  function stop() { if (timer) clearInterval(timer); timer = null; song = null; songName = null; }

  // ------------------------------------------------------------ sfx
  const SFX = {
    jump: t => osc('p25', 300, t, 0.12, 0.25, sfxBus, 700),
    djump: t => { osc('p25', 500, t, 0.1, 0.22, sfxBus, 1100); osc('p12', 1000, t + 0.04, 0.08, 0.1, sfxBus, 1600); },
    bit: t => { osc('p25', 1318, t, 0.05, 0.16, sfxBus); osc('p25', 1975, t + 0.05, 0.09, 0.16, sfxBus); },
    tape: t => [0, 4, 7, 12, 16].forEach((n, k) => osc('p25', mtof(72 + n), t + k * 0.06, 0.12, 0.2, sfxBus)),
    stomp: t => { osc('square', 400, t, 0.12, 0.25, sfxBus, 80); noise(t, 0.08, 0.2, sfxBus, 2000); },
    hurt: t => { osc('square', 600, t, 0.3, 0.3, sfxBus, 90); noise(t, 0.2, 0.3, sfxBus, 800); },
    dash: t => noise(t, 0.2, 0.35, sfxBus, 3000),
    spring: t => osc('triangle', 200, t, 0.3, 0.5, sfxBus, 900),
    bump: t => { osc('square', 160, t, 0.08, 0.3, sfxBus, 90); },
    check: t => [0, 7, 12].forEach((n, k) => osc('p25', mtof(76 + n), t + k * 0.08, 0.15, 0.2, sfxBus)),
    shoot: t => osc('p12', 900, t, 0.1, 0.15, sfxBus, 300),
    power: t => [0, 4, 7, 12, 16, 19, 24].forEach((n, k) => osc('p25', mtof(67 + n), t + k * 0.045, 0.1, 0.2, sfxBus)),
    heart: t => [0, 5, 9].forEach((n, k) => osc('triangle', mtof(79 + n), t + k * 0.07, 0.14, 0.35, sfxBus)),
    menu: t => osc('p25', 880, t, 0.05, 0.15, sfxBus),
    select: t => { osc('p25', 660, t, 0.06, 0.2, sfxBus); osc('p25', 1320, t + 0.06, 0.1, 0.2, sfxBus); },
    boom: t => { noise(t, 0.6, 0.5, sfxBus, 200); osc('sine', 120, t, 0.5, 0.6, sfxBus, 30); },
    bosshit: t => { osc('square', 220, t, 0.25, 0.3, sfxBus, 60); noise(t, 0.15, 0.3, sfxBus, 1200); },
    clear: t => [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((n, k) => osc('p25', mtof(67 + n), t + k * 0.08, 0.14, 0.2, sfxBus)),
    pause: t => { osc('p25', 988, t, 0.06, 0.15, sfxBus); osc('p25', 740, t + 0.08, 0.08, 0.15, sfxBus); }
  };
  function sfx(name) { if (!ctx || !opts.sfx || !SFX[name]) return; SFX[name](ctx.currentTime + 0.005); }

  function setOpt(k, v) {
    opts[k] = v;
    if (!ctx) return;
    if (k === 'music') musicBus.gain.value = v ? 0.32 : 0;
    if (k === 'sfx') sfxBus.gain.value = v ? 0.55 : 0;
  }
  function suspend(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); }

  return { unlock, play, stop, sfx, setOpt, opts, suspend, get ready() { return !!ctx; } };
})();
