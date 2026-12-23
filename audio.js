// 音效與音樂：全部即時合成
(function (g) {
  let ac, master, mus, sfx, noise, next = 0, step = 0, heat = 0, cur = 0; const last = {}, SC = [0, 3, 5, 7, 10];
  const hz = n => 146.83 * Math.pow(2, n / 12), note = i => hz(SC[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5));
  const S = g.SND = {
    on: { music: true, sfx: true },
    start() { if (ac) { ac.resume(); return; } const A = g.AudioContext || g.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } const cp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = .55; master.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master); S.apply(); const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; next = ac.currentTime + .1; setInterval(S.tick, 60); },
    apply() { if (ac) { mus.gain.value = S.on.music ? .5 : 0; sfx.gain.value = S.on.sfx ? .9 : 0; } },
    hush(b) { if (ac) b ? ac.suspend() : ac.resume(); }, heat(v) { heat = v; }, place(ch) { S.song(ch); }, song(k) { if (cur === k) return; cur = k; step = 0; if (ac) next = ac.currentTime + .12; }, get now() { return cur; }, get ctx() { return ac; }, duck(d) { if (!ac || !S.on.music) return; const q = mus.gain, t = ac.currentTime; q.cancelScheduledValues(t); q.setTargetAtTime(.16, t, .05); q.setTargetAtTime(.5, t + d + .1, .25); },
    tone(f, t, d, v, type = 'triangle', out = sfx, f2) { const o = ac.createOscillator(), q = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); q.gain.setValueAtTime(0.0001, t); q.gain.linearRampToValueAtTime(v, t + .006); q.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(q); q.connect(out); o.start(t); o.stop(t + d + .03); },
    hiss(t, d, v, f, type = 'bandpass', out = sfx, f2) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), q = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); q.gain.setValueAtTime(v, t); q.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(q); q.connect(out); s.start(t, Math.random() * .5, d + .05); },
    play(k, a = 0) {
      if (!ac || ac.state !== 'running' || !S.on.sfx) return; const t = ac.currentTime, gap = { fed: .045, rice: .07, shoot: .08, hit: .06, zap: .1, boom: .09, vroom: .16, slash: .09, thump: .08 }[k] || 0; if (t - (last[k] || 0) < gap) return; last[k] = t; const { tone, hiss } = S;
      if (k === 'fed') { const f = note(8 + (a % 10)); tone(f, t, .11, .1, 'triangle', sfx, f * 1.35); }
      else if (k === 'rice') hiss(t, .06, .05, 5200, 'highpass'); else if (k === 'shoot') tone(210 + Math.random() * 40, t, .07, .05, 'square', sfx, 120);
      else if (k === 'boom') { tone(150, t, .22, .3, 'sine', sfx, 45); hiss(t, .15, .13, 900); } else if (k === 'zap') tone(1500, t, .1, .035, 'sawtooth', sfx, 260);
      else if (k === 'ice') { for (let i = 0; i < 4; i++) tone(note(18 + i * 2), t + i * .035, .3, .05, 'sine'); } else if (k === 'bite') { tone(190, t, .16, .22, 'square', sfx, 80); hiss(t, .09, .16, 1300); }
      else if (k === 'cracker') for (let i = 0; i < 16; i++) { const q = t + i * .045 + Math.random() * .03; hiss(q, .07, .4, 1500 + Math.random() * 1800); tone(120, q, .06, .2, 'square', sfx, 50); }
      else if (k === 'bell') for (let i = 0; i < 5; i++) for (const m of [1, 2.76, 5.4]) tone(620 * m, t + i * .14, .6, .07 / m, 'sine');
      else if (k === 'king') { tone(73, t, 1.6, .4, 'sawtooth', sfx, 55); tone(110, t, 1.4, .25, 'sine', sfx, 70); hiss(t, 1.2, .1, 300); } else if (k === 'buy') { tone(note(10), t, .1, .16); tone(note(13), t + .07, .2, .16); } else if (k === 'no') tone(130, t, .12, .14, 'square');
      else if (k === 'gate') { for (const m of [1, 1.48, 2.31, 3.1]) tone(98 * m, t, 2.4, .13 / m, 'sine'); hiss(t, .9, .12, 700, 'bandpass', sfx, 180); } else if (k === 'pick') [8, 10, 12].forEach((n, i) => tone(note(n), t + i * .06, .3, .15)); else if (k === 'sedan') { for (let i = 0; i < 6; i++) { tone(98, t + i * .16, .15, .3, 'sine', sfx, 60); tone(392 * (i % 2 ? 1.12 : 1), t + i * .16, .14, .06, 'sawtooth'); } } else if (k === 'meow') { tone(620, t, .16, .16, 'triangle', sfx, 980); tone(980, t + .15, .3, .16, 'triangle', sfx, 520); } else if (k === 'siren') for (let i = 0; i < 5; i++) { tone(660, t + i * .5, .25, .1, 'square'); tone(880, t + i * .5 + .25, .25, .1, 'square'); } else if (k === 'tide') { hiss(t, 1.6, .22, 400, 'bandpass', sfx, 1600); tone(196, t, 1, .12, 'sine', sfx, 140); } else if (k === 'dragon') { tone(58, t, 1.9, .5, 'sawtooth', sfx, 130); tone(87, t, 1.7, .35, 'sawtooth', sfx, 190); hiss(t, 1.4, .3, 250, 'bandpass', sfx, 1500); [5, 8, 10, 13, 15].forEach((n, i) => tone(note(n), t + .3 + i * .09, .9, .14)); } else if (k === 'slash') hiss(t, .09, .1, 3200, 'bandpass', sfx, 900); else if (k === 'thump') { tone(120, t, .09, .16, 'sine', sfx, 55); hiss(t, .05, .07, 2200); } else if (k === 'fling') hiss(t, .18, .16, 700, 'bandpass', sfx, 2400); else if (k === 'clang') { for (const m of [1, 2.4, 3.9]) tone(520 * m, t, .3, .12 / m, 'triangle'); } else if (k === 'loop') { [8, 11, 15].forEach((n, i) => tone(note(n), t + i * .03, .3, .12)); hiss(t, .25, .2, 1200); } else if (k === 'vroom') tone(90, t, .12, .06, 'sawtooth', sfx, 150); else if (k === 'win') [5, 7, 8, 10, 12].forEach((n, i) => { tone(note(n), t + i * .11, .5, .17); tone(note(n - 5), t + i * .11, .5, .09, 'sine'); }); else if (k === 'tele') { tone(1180, t, .07, .13, 'square'); tone(1180, t + .1, .07, .13, 'square'); }
      else if (k === 'hurt') { tone(420, t, .35, .26, 'sawtooth', sfx, 90); hiss(t, .18, .3, 800); [0, .09, .18].forEach((q, i) => tone(1500 - i * 260, t + .14 + q, .12, .06, 'sine')); }
      else if (k === 'dodge') { hiss(t, .2, .2, 900, 'bandpass', sfx, 5200); tone(note(15), t + .03, .12, .12); tone(note(18), t + .1, .3, .14); }
      else if (k === 'slam') { tone(95, t, .45, .55, 'sine', sfx, 32); hiss(t, .3, .35, 420); hiss(t, .08, .2, 2600); }
      else if (k === 'crack') { [0, 1, 2].forEach(i => tone([1650, 2210, 2960][i], t + i * .03, .5, .09, 'triangle')); hiss(t, .4, .22, 5200, 'highpass'); [8, 10, 12, 15].forEach((n, i) => tone(note(n), t + .1 + i * .07, .4, .16)); tone(70, t, .5, .4, 'sine', sfx, 38); }
      else if (k === 'roar') { tone(62, t, 1.5, .5, 'sawtooth', sfx, 41); tone(93, t, 1.3, .3, 'square', sfx, 52); hiss(t, 1.3, .36, 240, 'bandpass', sfx, 700); }
      else if (k === 'suck') { hiss(t, 2.6, .24, 300, 'bandpass', sfx, 1400); tone(110, t, 2.4, .13, 'sawtooth', sfx, 220); }
      else if (k === 'dash') { hiss(t, .4, .4, 500, 'bandpass', sfx, 3400); tone(120, t, .35, .25, 'sawtooth', sfx, 340); }
      else if (k === 'stone') { hiss(t, .5, .5, 700); tone(130, t, .5, .5, 'triangle', sfx, 44); for (let i = 0; i < 6; i++) hiss(t + .08 + i * .05, .06, .2, 1200 + Math.random() * 1500); }
      else if (k === 'splash') { hiss(t, .7, .34, 1500, 'bandpass', sfx, 350); tone(240, t, .3, .14, 'sine', sfx, 90); }
      else if (k === 'chain') for (let i = 0; i < 5; i++) tone(880 + (i % 2) * 330, t + i * .07, .1, .08, 'triangle');
      else if (k === 'giggle') [18, 20, 18, 21, 18].forEach((n, i) => tone(note(n), t + i * .08, .09, .08, 'triangle'));
      else if (k === 'paper') { hiss(t, .12, .16, 3800, 'bandpass', sfx, 1400); }
      else if (k === 'goldok') { tone(note(13), t, .14, .16); tone(note(17), t + .07, .32, .16); }
      else if (k === 'bowl') { for (const m of [1, 2.01, 3.02]) tone(660 * m, t, 1.1, .13 / m, 'sine'); }
      else if (k === 'page') tone(note(13), t, .07, .06, 'sine');
      else if (k === 'hot') { hiss(t, .5, .24, 600, 'bandpass', sfx, 2600); [10, 12, 15].forEach((n, i) => tone(note(n), t + i * .06, .28, .14)); }
      else if (k === 'lose') [8, 7, 5, 3].forEach((n, i) => tone(note(n), t + i * .2, .5, .16, 'triangle'));
    },
    // 每張地圖一首自己的歌。音高是離主音幾個半音，點是休止或延長
    tick() {
      if (!ac || ac.state !== 'running') return; const bossy = typeof cur === 'number' && cur >= 10, G = SONGS[cur === 'calm' ? 5 : bossy ? cur - 10 : cur], spb = 60 / (G.bpm * (bossy ? G.fast : 1)) / 2; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
      while (next < ac.currentTime + .22) {
        const n = G.n || 8, st = step++, bar = Math.floor(st / n) % G.mel.length, b = st % n, sw = G.swing && b % 2 ? spb * G.swing : 0, t = next + sw; G.play(t, bar, b, spb, bossy ? 1 : heat, bossy, st); if (bossy) fight(G, t, bar, b, spb, st); next += spb;
      }
    },
  };
  // ── 樂器
  const env = (q, t, a, v, d, rel) => { q.gain.setValueAtTime(.0001, t); q.gain.linearRampToValueAtTime(v, t + a); q.gain.setValueAtTime(v, t + Math.max(a, d - rel)); q.gain.linearRampToValueAtTime(.0001, t + d); };
  const osc = (type, f, t, d, out, det = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(out); o.start(t); o.stop(t + d + .05); return o; };
  const vib = (o, t, d, rate, depth) => { const l = ac.createOscillator(), g2 = ac.createGain(); l.frequency.value = rate; g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(depth, t + Math.min(.35, d * .6)); l.connect(g2); g2.connect(o.detune); l.start(t); l.stop(t + d + .05); };
  const filt = (type, f, q = 1) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const I = {
    // 嗩吶：亮、有抖音
    suona(f, t, d, v) { const q = ac.createGain(), b = filt('peaking', 1900, 1.2), l = filt('lowpass', 4200); b.gain.value = 9; env(q, t, .025, v * .32, d, .05); q.connect(b); b.connect(l); l.connect(mus); for (const x of [-5, 6]) { const o = osc('sawtooth', f, t, d, q, x); o.frequency.setValueAtTime(f * .955, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); vib(o, t, d, 6.2, 22); } },
    // 手風琴：兩片簧微微走音
    reed(f, t, d, v) { const q = ac.createGain(), l = filt('lowpass', 2300); env(q, t, .05, v * .3, d, .09); q.connect(l); l.connect(mus); for (const x of [-9, 9]) vib(osc('square', f, t, d, q, x), t, d, 5, 9); osc('sawtooth', f * 2, t, d, q, 3); },
    // 月琴、琵琶：撥一下就散
    pluck(f, t, d, v) { const q = ac.createGain(), l = filt('lowpass', 5200); l.frequency.setValueAtTime(5200, t); l.frequency.exponentialRampToValueAtTime(700, t + .5); q.gain.setValueAtTime(v * .75, t); q.gain.exponentialRampToValueAtTime(.0001, t + Math.max(.5, d)); q.connect(l); l.connect(mus); const D = Math.max(.5, d); osc('sawtooth', f, t, D, q); osc('triangle', f * 2.003, t, D, q); },
    // 笛子
    flute(f, t, d, v) { const q = ac.createGain(); env(q, t, .07, v * .75, d, .12); q.connect(mus); const o = osc('sine', f, t, d, q); vib(o, t, d, 5, 26); const q2 = ac.createGain(); q2.gain.value = .25; q2.connect(q); osc('triangle', f * 2, t, d, q2); S.hiss(t, .09, v * .3, f * 3, 'bandpass', mus); },
    // 音樂盒
    box(f, t, d, v) { for (const [m, k, x] of [[1, .8, 1.5], [3.01, .22, .7], [5.4, .1, .3]]) { const q = ac.createGain(); q.gain.setValueAtTime(v * k, t); q.gain.exponentialRampToValueAtTime(.0001, t + x); q.connect(mus); osc('sine', f * m, t, x, q); } },
    bass(f, t, d, v) { const q = ac.createGain(), l = filt('lowpass', 620); env(q, t, .008, v, d, .06); q.connect(l); l.connect(mus); osc('triangle', f, t, d, q); osc('sawtooth', f, t, d, q); },
    drum(t, v, f = 95) { v *= .7; S.tone(f, t, .24, v, 'sine', mus, f * .42); S.hiss(t, .05, v * .35, 900, 'bandpass', mus); },
    wood(t, v, f = 850) { S.tone(f, t, .05, v, 'sine', mus); }, hat(t, v) { S.hiss(t, .045, v, 7600, 'highpass', mus); }, snare(t, v) { S.hiss(t, .13, v, 1900, 'bandpass', mus); S.tone(210, t, .08, v * .5, 'triangle', mus, 140); },
    gong(t, v, f = 150) { for (const m of [1, 1.48, 2.1, 2.74, 3.9]) S.tone(f * m, t, 1.9, v / m, 'sine', mus); }, clap(t, v) { S.hiss(t, .5, v, 4600, 'highpass', mus); S.hiss(t, .1, v * .8, 2600, 'bandpass', mus); },
  };
  const P = q => q.trim().split('|').map(b => b.trim().split(/\s+/).map(x => x === '.' ? null : +x));
  // 一個音拖到下一個音為止
  const long = (M, bar, b, n) => { let k = 1; for (let i = b + 1; i < n && M[bar][i] == null; i++) k++; if (b + k === n && M[bar].slice(b).every((x, i) => !i || x == null)) { const nx = M[(bar + 1) % M.length]; if (nx[0] == null) for (let i = 0; i < n && nx[i] == null; i++) k++; } return k; };
  const lead = (G, ins, t, bar, b, spb, v, up = 0) => { const m = G.mel[bar][b]; if (m != null) I[ins](G.root * Math.pow(2, (m + up) / 12), t, Math.min(8, long(G.mel, bar, b, G.n || 8)) * spb * .94, v * 1.9); };
  const low = (G, t, bar, k, d, v) => I.bass(G.root / 2 * Math.pow(2, (G.bas[bar % G.bas.length] + k) / 12), t, d, v * .55);
  const SONGS = [
    { // 廟埕：廟會、嗩吶加鑼鼓
      root: 293.66, bpm: 116, fast: 1.24, mel: P(`7 . 9 7 4 . 2 . | 4 . 7 4 2 . 0 . | 2 . 4 2 0 . -3 . | 0 . . . . . . . | 7 . 9 7 12 . 9 . | 7 . 9 7 4 . 2 . | 4 4 2 4 7 . 2 . | 0 . . . -5 . -3 . |
        12 . 12 9 7 . 9 . | 12 . 14 12 9 . 7 . | 9 . 9 7 4 . 7 . | 9 . . . . . 7 9 | 7 . 7 4 2 . 4 . | 7 . 9 7 4 . 2 . | 4 . 2 . 0 . -3 . | 0 . . . . . . .`), bas: [0, 0, -3, 0, 0, 0, -5, 0, 0, 5, -3, -3, -5, 0, -5, 0],
      play(t, bar, b, spb, h, bs) { if (!bs) lead(this, bar % 16 < 8 ? 'pluck' : 'suona', t, bar, b, spb, bar % 16 < 8 ? .2 : .17); if (bar > 7 && !bs) lead(this, 'pluck', t, bar, b, spb, .08, -12); if (b % 4 === 0) low(this, t, bar, b ? 7 : 0, spb * 1.6, .2); if ([0, 3, 6].includes(b)) I.wood(t, .1, b ? 1050 : 780); if (bar % 4 === 3 && b === 4) I.clap(t, .07); if (bar % 8 === 0 && !b) I.gong(t, .1); if (h > .25 && (b === 0 || b === 3 || b === 4)) I.drum(t, .26); if (h > .5 && b % 2) I.hat(t, .05); if (h > .75 && b === 6) I.snare(t, .14); } },
    { // 漁港：那卡西，手風琴晃啊晃
      root: 220, bpm: 92, fast: 1.5, swing: .3, mel: P(`0 . 2 3 7 . . . | 8 . 7 3 2 . . . | 3 . 2 0 -4 . -5 . | 0 . . . . . . . | 7 . 8 7 12 . . . | 8 . 7 3 7 . . . | 3 . 2 3 2 . -5 . | 0 . . . . . . . |
        12 . 12 14 15 . 14 . | 12 . 8 . 7 . . . | 8 . 7 3 2 . 3 . | 7 . . . . . . . | 12 . 8 7 3 . 2 . | 3 . 7 . 8 . 7 . | 3 . 2 . -5 . 2 . | 0 . . . . . . .`), bas: [0, -5, -4, 0, 0, 3, -5, 0, 0, -4, -5, -5, -4, 3, -5, 0],
      play(t, bar, b, spb, h, bs) { if (!bs) lead(this, 'reed', t, bar, b, spb, .2); if (b % 4 === 0) low(this, t, bar, b ? 7 : 0, spb * 1.7, .24); if (b === 2 || b === 6) for (const k of [12, 15, 19]) I.pluck(this.root / 2 * Math.pow(2, (this.bas[bar] + k) / 12), t, .3, .05); if (b === 2 || b === 6) I.snare(t, .06 + h * .07); if (h > .3 && b === 0) I.drum(t, .28); if (h > .5) I.hat(t, .035); if (h > .7 && b === 4) I.drum(t, .2); if (!b && bar % 4 === 0) S.hiss(t, 2.8, .035, 500, 'bandpass', mus, 1300); } },
    { // 老街：空、冷，琵琶一聲一聲
      root: 196, bpm: 78, fast: 1.8, mel: P(`0 . . 1 . . 5 . | . . 7 . 5 . 1 . | 0 . . . . . . . | . . . . -4 . -5 . | 7 . . 8 . . 12 . | . . 8 . 7 . 5 . | 1 . . 0 . . -4 . | -5 . . . . . . . |
        12 . . 13 . 12 . 8 | 7 . . . . . 8 . | 7 . 5 . 1 . 0 . | 1 . . . . . . . | 0 . 1 . 5 . 7 . | 8 . . 7 . . 5 . | 1 . . . 0 . -4 . | 0 . . . . . . .`), bas: [0, 0, 0, -4, 0, 1, -4, -5, 0, 0, 1, 1, 0, 1, -4, 0],
      play(t, bar, b, spb, h, bs) { if (!bs) lead(this, bar < 8 ? 'pluck' : 'flute', t, bar, b, spb, bar < 8 ? .26 : .15, 0); if (!bs && bar > 7 && b % 4 === 2) I.pluck(this.root * Math.pow(2, (this.bas[bar] + [0, 7][b >> 2]) / 12), t, .9, .1); if (!b) low(this, t, bar, 0, spb * 7, .15); if (!b && bar % 4 === 2) I.gong(t, .07, 98); if (b === 5 && bar % 2) I.wood(t, .08, 620); if (h > .3 && (b === 0 || b === 3)) I.drum(t, .22, 72); if (h > .55 && b % 2) I.wood(t, .05, 1300); if (h > .7 && b === 6) I.drum(t, .2, 110); } },
    { // 遊樂園：走音的旋轉木馬，三拍子
      root: 261.63, bpm: 150, fast: 1.22, n: 6, mel: P(`12 . 11 . 9 . | 7 . . . 4 . | 5 . 7 . 9 . | 7 . . . . . | 9 . 8 . 9 . | 12 . . . 9 . | 7 . 6 . 7 . | 4 . . . . . |
        5 . 9 . 12 . | 11 . . . 9 . | 7 . 4 . 7 . | 12 . . . . . | 14 . 12 . 11 . | 9 . 7 . 5 . | 4 . 2 . -1 . | 0 . . . . .`), bas: [0, 0, 5, 0, 5, 5, 0, 0, 5, 5, 0, 0, -5, 5, -5, 0],
      play(t, bar, b, spb, h, bs) { if (!bs) { lead(this, 'box', t, bar, b, spb, .22, 12); if (h > .35) lead(this, 'reed', t, bar, b, spb, .09); } if (!b) low(this, t, bar, 0, spb * 1.8, .22); if (b === 2 || b === 4) { const q = this.bas[bar] === -5 ? [7, 11, 14] : this.bas[bar] === 5 ? [5, 9, 12] : [4, 7, 12]; for (const k of q) I.box(this.root * Math.pow(2, k / 12), t, .3, .05); I.hat(t, .03 + h * .04); } if (h > .3 && !b) I.drum(t, .24); if (h > .6 && b === 4) I.snare(t, .11); } },
    { // 地府：低、重，一直往前壓
      root: 146.83, bpm: 126, fast: 1.2, mel: P(`0 . 0 1 0 . -2 . | 0 . 3 . 1 . 0 . | 0 . 0 1 3 . 5 . | 3 . 1 . 0 . . . | 7 . 7 8 7 . 5 . | 7 . 5 3 1 . . . | 3 . 1 . 0 . -2 . | 0 . . . . . . . |
        12 . 12 13 12 . 10 . | 12 . 10 8 7 . . . | 8 . 7 5 3 . 5 . | 7 . . . . . . . | 8 . 8 10 8 . 7 . | 5 . 3 . 1 . 3 . | 1 . 0 . -2 . 1 . | 0 . . . . . . .`), bas: [0, 0, 0, 1, 0, 1, -2, 0, 0, -2, 1, 0, 1, 1, -2, 0],
      play(t, bar, b, spb, h, bs) { if (!bs) lead(this, bar < 8 ? 'suona' : 'suona', t, bar, b, spb, .15, 12); if (b % 2 === 0) low(this, t, bar, b === 6 ? 12 : 0, spb * .9, .2); if ([0, 3, 4, 7].includes(b)) I.drum(t, .2 + h * .12, b === 4 ? 120 : 78); if (!b && bar % 4 === 0) I.gong(t, .12, 82); if (h > .3 && b % 2) I.wood(t, .06, 540); if (h > .55 && (b === 2 || b === 6)) I.snare(t, .13); if (h > .75) I.hat(t, .04); } },
    { // 說話、送行：廟埕那首慢慢彈
      root: 293.66, bpm: 62, fast: 1, mel: P(`7 . 9 7 4 . . . | 2 . 4 . 0 . . . | 2 . 4 2 0 . -3 . | 0 . . . . . . . | 7 . 9 . 12 . . . | 9 . 7 . 4 . . . | 4 . 2 . -3 . 2 . | 0 . . . . . . .`), bas: [0, -3, 5, 0, -3, 5, -5, 0],
      play(t, bar, b, spb) { lead(this, 'box', t, bar, b, spb, .3); if (b % 2 === 0) { const c = { 0: [0, 7, 12, 16], '-3': [-3, 4, 9, 12], 5: [5, 9, 12, 17], '-5': [-5, 2, 7, 11] }[this.bas[bar]]; I.pluck(this.root / 2 * Math.pow(2, c[b >> 1] / 12), t, 1.1, .13); } } },
  ];
  // 王戰：同一首歌加快，嗩吶高八度，太鼓不停
  function fight(G, t, bar, b, spb, st) { const n = G.n || 8; lead(G, 'suona', t, bar, b, spb, .15, G.root < 200 ? 12 : 0); lead(G, 'suona', t, bar, b, spb, .07, G.root < 200 ? 24 : 12); if (b % 2 === 0) low(G, t, bar, 0, spb * .85, .15); const acc = n === 6 ? [0, 2, 3, 5] : [0, 1, 3, 4, 6]; if (acc.includes(b)) I.drum(t, b ? .2 : .36, b % 4 ? 105 : 66); if (b === n - 1 && bar % 2) for (const k of [0, .5]) I.drum(t + k * spb, .2, 130); if (b === (n === 6 ? 3 : 4)) I.snare(t, .16); I.hat(t, .035); if (st % (n * 8) === 0) { I.clap(t, .16); I.gong(t, .12, 88); } }
})(window);
