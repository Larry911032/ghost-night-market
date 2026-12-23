// 音效與音樂：全部即時合成
(function (g) {
  let ac, master, mus, sfx, noise, next = 0, step = 0, heat = 0, key = 0, bpm = 112; const last = {}, SC = [0, 3, 5, 7, 10], mnote = i => note(i) * Math.pow(2, key / 12);
  const hz = n => 146.83 * Math.pow(2, n / 12), note = i => hz(SC[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5));
  const S = g.SND = {
    on: { music: true, sfx: true },
    start() { if (ac) { ac.resume(); return; } const A = g.AudioContext || g.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; } const cp = ac.createDynamicsCompressor(); master = ac.createGain(); master.gain.value = .55; master.connect(cp); cp.connect(ac.destination); mus = ac.createGain(); sfx = ac.createGain(); mus.connect(master); sfx.connect(master); S.apply(); const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noise = b; next = ac.currentTime + .1; setInterval(S.tick, 60); },
    apply() { if (ac) { mus.gain.value = S.on.music ? .5 : 0; sfx.gain.value = S.on.sfx ? .9 : 0; } },
    hush(b) { if (ac) b ? ac.suspend() : ac.resume(); }, heat(v) { heat = v; }, place(ch) { key = [0, 2, -3, 4, -5][ch] || 0; bpm = [112, 108, 104, 126, 120][ch] || 112; },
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
      else if (k === 'gate') { for (const m of [1, 1.48, 2.31, 3.1]) tone(98 * m, t, 2.4, .13 / m, 'sine'); hiss(t, .9, .12, 700, 'bandpass', sfx, 180); } else if (k === 'pick') [8, 10, 12].forEach((n, i) => tone(note(n), t + i * .06, .3, .15)); else if (k === 'sedan') { for (let i = 0; i < 6; i++) { tone(98, t + i * .16, .15, .3, 'sine', sfx, 60); tone(392 * (i % 2 ? 1.12 : 1), t + i * .16, .14, .06, 'sawtooth'); } } else if (k === 'meow') { tone(620, t, .16, .16, 'triangle', sfx, 980); tone(980, t + .15, .3, .16, 'triangle', sfx, 520); } else if (k === 'siren') for (let i = 0; i < 5; i++) { tone(660, t + i * .5, .25, .1, 'square'); tone(880, t + i * .5 + .25, .25, .1, 'square'); } else if (k === 'tide') { hiss(t, 1.6, .22, 400, 'bandpass', sfx, 1600); tone(196, t, 1, .12, 'sine', sfx, 140); } else if (k === 'dragon') { tone(58, t, 1.9, .5, 'sawtooth', sfx, 130); tone(87, t, 1.7, .35, 'sawtooth', sfx, 190); hiss(t, 1.4, .3, 250, 'bandpass', sfx, 1500); [5, 8, 10, 13, 15].forEach((n, i) => tone(note(n), t + .3 + i * .09, .9, .14)); } else if (k === 'slash') hiss(t, .09, .1, 3200, 'bandpass', sfx, 900); else if (k === 'thump') { tone(120, t, .09, .16, 'sine', sfx, 55); hiss(t, .05, .07, 2200); } else if (k === 'fling') hiss(t, .18, .16, 700, 'bandpass', sfx, 2400); else if (k === 'clang') { for (const m of [1, 2.4, 3.9]) tone(520 * m, t, .3, .12 / m, 'triangle'); } else if (k === 'loop') { [8, 11, 15].forEach((n, i) => tone(note(n), t + i * .03, .3, .12)); hiss(t, .25, .2, 1200); } else if (k === 'vroom') tone(90, t, .12, .06, 'sawtooth', sfx, 150); else if (k === 'win') [5, 7, 8, 10, 12].forEach((n, i) => { tone(note(n), t + i * .11, .5, .17); tone(note(n - 5), t + i * .11, .5, .09, 'sine'); }); else if (k === 'lose') [8, 7, 5, 3].forEach((n, i) => tone(note(n), t + i * .2, .5, .16, 'triangle'));
    },
    // 五聲音階小旋律＋木魚＋低音，鬼越多打得越滿
    tick() {
      if (!ac || ac.state !== 'running') return; const spb = 60 / bpm / 2; if (next < ac.currentTime - .5) next = ac.currentTime + .05;
      while (next < ac.currentTime + .2) {
        const s = step++ % 64, bar = s >> 3, b = s & 7, root = [0, 0, -2, -2, 1, 1, -1, 0][bar], { tone, hiss } = S;
        if (b === 0 || b === 3 || (b === 6 && heat > .3)) tone(mnote(root - 5), next, .28, .22, 'triangle', mus);
        const mel = [[7, , 8, , 10, , 8, 7], [5, , , 7, , , 5, ,], [6, , 7, , 8, , 7, 6], [5, , 3, , 5, , , ,], [8, , 10, , 11, , 10, 8], [7, , , 8, , , 10, ,], [8, 7, , 5, , 6, , 7], [5, , , , , 3, 4, ,]][bar][b];
        if (mel != null) { tone(mnote(mel), next, .32, .085, 'square', mus); tone(mnote(mel + 5), next, .18, .035, 'triangle', mus); }
        if (b % 2 === 0) tone(b % 4 ? 900 : 700, next, .05, .1, 'sine', mus); if (heat > .25 && b % 4 === 0) tone(110, next, .16, .32, 'sine', mus, 45); if (heat > .5) hiss(next, .04, .06, 7000, 'highpass', mus); if (heat > .75 && b % 4 === 2) hiss(next, .1, .16, 2200, 'bandpass', mus); if (s === 0) for (const m of [1, 1.5, 2.4]) tone(196 * m, next, 1.6, .05 / m, 'sine', mus);
        next += spb;
      }
    },
  };
})(window);
