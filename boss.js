// 五位鬼王。共用一套語言：紅圈閃開，金圈衝進去，填滿金圈牠就露出破綻
(function (g) {
  const { Sim } = g.GAME, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), TAU = 6.2832;
  // 點到線段的距離
  const seg = (px, py, x, y, a, L) => { const c = Math.cos(a), s = Math.sin(a), k = clamp((px - x) * c + (py - y) * s, 0, L); return Math.hypot(px - x - c * k, py - y - s * k); };

  class Boss {
    constructor(s, i) {
      const G = s.gates.reduce((a, b) => (b.y < a.y ? b : a), s.gates[0]); this.s = s; this.m = s.map; this.i = i; this.id = s.uid[i]; this.x = G.x; this.y = G.y; this.ph = 1; this.t = 0; this.wait = 0; this.open = 0; this.inv = 9; this.bud = 0; this.hid = false; this.sq = 0; this.gape = 0; this.dir = 1; this.k = 0; this.say = '';
      this.X = Math.min(s.EX - 62, 300); this.Y0 = Math.max(s.EY0 + 130, -235); this.Y1 = Math.min(s.EY1 - 96, 215); s.B = this; s.gold = null; s.goldAt = 9; s.cat = null; s.cop = null;
      // 登場先把場上的小鬼全吸進肚子裡，打贏了會一起吐出來
      for (let j = 0; j < s.n; j++) if (j !== i && s.hp[j] > 0) { s.hp[j] = 0; s.quota += s.type[j] === 3 ? 5 : 1; if (j % Math.ceil(s.n / 160) === 0) s.ev.push({ e: 'gulp', x: s.x[j], y: s.y[j], t: s.type[j] }); } s.grabCd = 4; this.co = s.pro ? this.prologue() : this.script(); s.ev.push({ e: 'bossin', x: G.x, y: G.y });
    }
    // 體力條一次掉多少有上限：平常慢慢磨，破綻時才大口大口掉
    take(i, dmg, own) {
      if (this.inv > 0 || this.hid || this.done) return 0; const s = this.s, M = s.mhp[i]; let d = Math.min(this.open > 0 ? dmg * (own ? 2.5 : 1) : dmg * (own ? 1 : .5), this.bud * M); if (d <= 0) return 0; this.bud -= d / M;
      if (this.ph === 1 && s.hp[i] - d <= M * .5) { d = s.hp[i] - M * .5; this.turn = true; } else if (this.m === 4 && !s.run && s.hp[i] - d <= 0) { d = s.hp[i] - 1; this.done = true; this.turn = true; } return d;
    }
    get hp() { return this.s.hp[this.i] / this.s.mhp[this.i]; }
    step(dt) {
      const s = this.s; if (s.uid[this.i] !== this.id || this.i >= s.n) { this.i = -1; for (let j = 0; j < s.n; j++) if (s.uid[j] === this.id) this.i = j; if (this.i < 0) { s.B = null; return; } }
      this.t += dt; this.dt = dt; if (this.inv > 0) this.inv -= dt; this.bud = Math.min(this.open > 0 ? .07 : .03, this.bud + dt * (this.open > 0 ? .042 : .013) * [1, .85, .9, .85, .7][this.m]); this.sq = Math.max(0, this.sq - dt * 3);
      if (this.open > 0 && (this.open -= dt) <= 0) { this.open = 0; s.ev.push({ e: 'up', x: this.x, y: this.y }); }
      if (this.turn) { this.turn = false; this.clear(); this.open = 0; this.ph = 2; this.inv = this.done ? 1e9 : 1.9; this.co = this.done ? this.finale() : this.second(); this.wait = 0; }
      if (this.t > 95 && !this.done && (this.rage = (this.rage || 0) - dt) <= 0) { this.rage = 4; s.nibble(.05); }
      this.wait -= dt; let n = 0; while (this.wait <= 0 && n++ < 4) { const r = this.co.next(); if (r.done) break; this.wait += r.value; if (r.value === 0) { this.wait = 0; break; } }
      if (this.i >= 0 && this.i < s.n) { s.x[this.i] = this.x; s.y[this.i] = this.y; s.vx[this.i] = s.vy[this.i] = 0; }
    }
    clear() { const s = this.s; s.zones = []; s.stones = []; s.tabx = s.taby = 0; this.hid = false; this.gape = 0; this.fakes = null; this.chain = null; this.aim = null; s.lamp = 0; }
    crack() { const s = this.s; this.clear(); this.open = 3.4; this.bud = .045; this.sq = 1; s.ev.push({ e: 'crack', x: this.x, y: this.y }); }
    // 走到某個位置，花幾秒
    *walk(x, y, T, stop) { const x0 = this.x, y0 = this.y; x = clamp(x, -this.X, this.X); y = clamp(y, this.Y0, this.Y1); for (let t = 0; t < T; t += this.dt) { if (stop && this.open > 0) return; const k = Math.min(1, t / T), e = k * k * (3 - 2 * k); this.x = x0 + (x - x0) * e; this.y = y0 + (y - y0) * e; yield 0; } }
    *rest(T) { for (let t = 0; t < T; t += this.dt) yield 0; }
    spot(R = 185) { const a = Math.atan2(this.y, this.x) + rnd(.9, 1.9) * (Math.random() < .5 ? 1 : -1); return [clamp(Math.cos(a) * R * 1.25, -this.X, this.X), clamp(Math.sin(a) * R, this.Y0, this.Y1)]; }
    // 弱點露出來一下子：衝得進去就是破綻
    *gap(x, y, r, need, T) { const z = this.gold(x, y, r, need, T); while (!z.end) { if (!this.gape) { z.x = this.x; z.y = this.y + 8; } yield 0; } if (z.ok) { this.crack(); } }
    gold(x, y, r, need, T) { const z = { k: 'g', x, y, r, need, T, t: 0, f: 0 }; this.s.zones.push(z); return z; }
    red(x, y, r, T, d = 1.2) { const z = { k: 'r', x, y, r, T: T * this.s.tele, t: 0, d }; this.s.zones.push(z); return z; }

    *script() {
      this.inv = 2.6; yield* this.walk(0, -150, 2, false); this.s.ev.push({ e: 'bossroar', x: this.x, y: this.y, n: 1 }); yield* this.rest(.7); this.inv = 0; if (this.s.ph2) { this.ph = 2; this.s.hp[this.i] *= .8; } yield* this.fight();
    }
    *second() { const s = this.s; s.ev.push({ e: 'turn', x: this.x, y: this.y }); const [x, y] = [this.x, this.y]; for (let t = 0; t < 1.5; t += this.dt) { this.x = x + Math.sin(t * 70) * 4 * (t > .4 ? 1 : 0); this.y = y; yield 0; } s.ev.push({ e: 'bossroar', x, y, n: 2 }); yield* this.rest(.4); this.inv = 0; yield* this.fight(); }
    *fight() {
      const L = [['slam', 'inhale'], ['walls', 'drag', 'dive'], ['charge', 'hide'], ['split', 'spiral', 'fold'], ['mouths', 'sweep', 'mix']][this.m];
      for (;;) { const k = L[this.k++ % L.length]; this.say = k; yield* this[k](); while (this.open > 0) yield 0; const [x, y] = this.spot(); yield* this.walk(x, y, this.ph === 1 ? 1.15 : .8); }
    }

    // ── 鬼王：砸地、吸菜
    *slam(n = this.ph === 1 ? 2 : 4, r = 88) {
      const s = this.s, T = this.ph === 1 ? 1 : .78; for (let j = 0; j < n; j++) { const b = s.who(); this.sq = .5; const last = j === n - 1; this.red(b.x, b.y, last ? r * 1.3 : r, last ? T * 1.15 : T); if (this.ph === 2 && !last) { const a = rnd(0, TAU); this.red(b.x + Math.cos(a) * 130, b.y + Math.sin(a) * 130, r * .8, T); } yield* this.rest(last ? T * 1.15 : T * .8); }
      yield* this.gap(this.x, this.y, 74, .45, 1.9);
    }
    *inhale() {
      const s = this.s, a0 = Math.atan2(this.y, this.x); yield* this.walk(Math.cos(a0) * 215, Math.sin(a0) * 165, .5); const a = Math.atan2(this.y, this.x); this.gape = 1; s.ev.push({ e: 'inhale', x: this.x, y: this.y }); yield* this.rest(.5);
      const z = this.gold(this.x - Math.cos(a) * 66, this.y - Math.sin(a) * 66, 54, 1.05, 4.4); let c = 1.2; while (!z.end) { s.table -= s.tableMax * .045 * this.dt; s.tabx = Math.cos(a) * 5 * Math.sin(this.t * 40); if (this.ph === 2 && (c -= this.dt) <= 0) { c = 1.35; const b = s.who(); this.red(b.x, b.y, 62, .85, 1); } yield 0; } this.gape = 0; s.tabx = 0; if (z.ok) this.crack();
    }

    // ── 水鬼王：水牆、拖桌、潛水
    *walls() {
      const s = this.s, n = this.ph === 1 ? 3 : 4, tall = s.view.hh > s.view.hw * 1.1; for (let j = 0; j < n; j++) { const ax = tall ? 0 : this.ph === 2 && j % 2 ? 0 : 1, E = ax ? Math.min(s.EX, 430) + 30 : Math.min(430, s.EY1) + 30, d = Math.random() < .5 ? 1 : -1, b = s.who(), G = ax ? clamp(b.y + rnd(80, 170) * (Math.random() < .5 ? 1 : -1), this.Y0 + 20, this.Y1 - 10) : clamp(b.x + rnd(80, 170) * (Math.random() < .5 ? 1 : -1), -this.X + 30, this.X - 30); s.zones.push({ k: 'w', ax, d, p: -d * E, E, v: this.ph === 1 ? 250 : 290, g: G, gw: this.ph === 1 ? 72 : 60, t: 0, T: 99, hold: .75 }); s.ev.push({ e: 'wall' }); yield* this.rest(this.ph === 1 ? 1.75 : 1.4); }
      while (s.zones.some(z => z.k === 'w')) yield 0; yield* this.gap(this.x, this.y, 74, .45, 2);
    }
    *drag() {
      const s = this.s, sx = this.x < 0 ? -1 : 1; yield* this.walk(sx * this.X, clamp(this.y, -60, 60), .7); const n = this.ph === 1 ? 3 : 4, T = this.ph === 1 ? 6.2 : 5.6, L = []; this.chain = L; s.ev.push({ e: 'chain', x: this.x, y: this.y });
      for (let j = 0; j < n; j++) { const k = (j + 1) / (n + 1); L.push(this.gold(this.x * k, this.y * k + (j % 2 ? 1 : -1) * (36 + 22 * (this.ph - 1)), 40, .28, T)); }
      let t = 0; while (t < T && L.some(z => !z.ok)) { t += this.dt; const k = Math.min(1, t / T); s.tabx = this.x * .34 * k + Math.sin(this.t * 30) * 2; s.taby = this.y * .34 * k; yield 0; }
      const ok = L.every(z => z.ok); s.zones = s.zones.filter(z => !L.includes(z)); this.chain = null; if (ok) this.crack(); else { s.nibble(.2); s.tabx = s.taby = 0; }
    }
    *dive() {
      const s = this.s, n = this.ph === 1 ? 2 : 4; for (let j = 0; j < n; j++) { this.hid = true; if (!j) s.ev.push({ e: 'splash', x: this.x, y: this.y }); for (let t = 0; t < (this.ph === 1 ? .8 : .5); t += this.dt) { const b = s.who(), k = 1 - Math.exp(-this.dt * 6); this.x += (clamp(b.x, -this.X, this.X) - this.x) * k; this.y += (clamp(b.y, this.Y0, this.Y1) - this.y) * k; yield 0; } const T = this.ph === 1 ? .85 : .68; this.red(this.x, this.y, 96, T); yield* this.rest(T); this.hid = false; this.sq = 1; s.ev.push({ e: 'splash', x: this.x, y: this.y }); yield* this.rest(.3); }
      yield* this.gap(this.x, this.y, 74, .45, 2);
    }

    // ── 魔神王：直線衝撞（引牠去撞石敢當）、偷燈
    *charge() {
      const s = this.s, X = Math.min(this.X, 215), n = this.ph === 1 ? 3 : 4; s.stones = [[-X * .82, -98], [X * .82, -98], [-X * .82, 104], [X * .82, 104]].map(([x, y]) => ({ x, y }));
      for (let j = 0; j < n; j++) {
        const T = this.ph === 1 ? 1.15 : .9; const z = { k: 'l', x: this.x, y: this.y, a: 0, w: 34, L: 900, T, t: 0, hold: true }; s.zones.push(z); let hitS = null;
        for (let t = 0; t < T; t += this.dt) { const b = s.who(); if (t < T * .68) { z.a = Math.atan2(b.y - this.y, b.x - this.x); hitS = null; let bd = 1e9; for (const q of s.stones) { const c = (q.x - this.x) * Math.cos(z.a) + (q.y - this.y) * Math.sin(z.a); if (c > 50 && c < bd && seg(q.x, q.y, this.x, this.y, z.a, 900) < 44) { bd = c; hitS = q; } } z.gold = !!hitS; } yield 0; }
        s.zones = s.zones.filter(q => q !== z); s.ev.push({ e: 'dash', x: this.x, y: this.y }); const c = Math.cos(z.a), q = Math.sin(z.a); let bit = false;
        for (;;) { const m = 1250 * this.dt; this.x += c * m; this.y += q * m; const b = s.who(); if (Math.hypot(b.x - this.x, b.y - this.y) < 52) s.hurt(1.2, this.x, this.y); if (!bit && Math.hypot(this.x, this.y) < 58) { bit = true; s.nibble(.11); } if (hitS && Math.hypot(hitS.x - this.x, hitS.y - this.y) < 46) { s.ev.push({ e: 'stone', x: hitS.x, y: hitS.y }); this.crack(); return; } if (Math.abs(this.x) > this.X || this.y < this.Y0 || this.y > this.Y1) { if ((this.x - 0) * c > 0 && Math.abs(this.x) > this.X || (this.y > this.Y1 && q > 0) || (this.y < this.Y0 && q < 0)) break; } yield 0; }
        this.x = clamp(this.x, -this.X, this.X); this.y = clamp(this.y, this.Y0, this.Y1); yield* this.rest(this.ph === 1 ? .45 : .25);
      } s.stones = [];
    }
    *hide() {
      const s = this.s; s.ev.push({ e: 'vanish', x: this.x, y: this.y }); this.hid = true; s.lamp = 1; let T = this.ph === 1 ? 7 : 6; const b = s.who(); let a = Math.atan2(b.y, b.x) + 3.14 + rnd(-.6, .6); const pos = () => { this.x = clamp(Math.cos(a) * 225, -this.X, this.X); this.y = clamp(Math.sin(a) * 175, this.Y0, this.Y1); }; pos(); const z = this.gold(this.x, this.y, 62, .6, T); z.dark = 1; let c = 1.6;
      while (!z.end) { if (this.ph === 2) { a += this.dt * .45; pos(); } z.x = this.x; z.y = this.y; if ((c -= this.dt) <= 0) { c = this.ph === 1 ? 1.5 : 1.8; s.ev.push({ e: 'giggle', x: this.x, y: this.y }); const q = s.who(); this.red(q.x, q.y, 58, .95, 1); } yield 0; } this.hid = false; s.lamp = 0; if (z.ok) this.crack(); else { s.nibble(.15); s.ev.push({ e: 'bossroar', x: this.x, y: this.y, n: 0 }); }
    }

    // ── 紙紮王：分身、紙錢、摺紙
    *split() {
      const s = this.s, n = this.ph === 1 ? 4 : 6, R = Math.min(200, this.X); s.ev.push({ e: 'split', x: this.x, y: this.y }); this.hid = true; const me = Math.random() * n | 0, F = Array.from({ length: n }, (_, j) => ({ a: j / n * TAU, f: 0, real: j === me, x: 0, y: 0 })); this.fakes = F; let t = 0, w = this.ph === 1 ? .55 : .85; const T = this.ph === 1 ? 9 : 8;
      for (; t < T; t += this.dt) { if (this.ph === 2 && t > T / 2) w = -.85; const k = Math.min(1, t * 1.6), b = s.who(); for (const q of F) { if (q.gone) continue; q.a += w * this.dt; q.x = Math.cos(q.a) * R * k; q.y = clamp(Math.sin(q.a) * 172 * k, this.Y0 - 10, this.Y1 + 10); if (k < 1 || s.daze > 0) continue; const near = Math.hypot(b.x - q.x, b.y - q.y) < 50; q.f = Math.max(0, q.f + (near ? this.dt / .5 : -this.dt)); if (q.f >= 1) { if (q.real) { this.x = q.x; this.y = q.y; this.fakes = null; this.crack(); return; } q.gone = true; s.ev.push({ e: 'fake', x: q.x, y: q.y }); s.hurt(1, q.x, q.y); } if (q.real) { this.x = q.x; this.y = q.y; } } yield 0; }
      this.hid = false; this.fakes = null; s.nibble(.045 * F.filter(q => !q.gone).length); yield* this.rest(.4);
    }
    *spiral() {
      const s = this.s; yield* this.walk(this.x * .55, this.y < 0 ? -128 : 128, .5); const arms = this.ph === 1 ? 3 : 4, N = this.ph === 1 ? 13 : 18, d = Math.random() < .5 ? 1 : -1, a0 = rnd(0, TAU); s.ev.push({ e: 'tele', x: this.x, y: this.y }); yield* this.rest(.45);
      for (let j = 0; j < N; j++) { this.sq = .3; for (let k = 0; k < arms; k++) { const a = a0 + k / arms * TAU + j * .27 * d; s.zones.push({ k: 'b', x: this.x, y: this.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, r: 13, t: 0, T: 3.4, a }); } s.ev.push({ e: 'paperfly' }); yield* this.rest(.19); }
      yield* this.gap(this.x, this.y, 74, .45, 2.6);
    }
    *fold() {
      const s = this.s, sets = this.ph === 1 ? 2 : 3; for (let j = 0; j < sets; j++) { const b = s.who(), T = this.ph === 1 ? 1.15 : .92, o = 74; for (const k of [0, -1, 1]) { s.zones.push({ k: 'l', x: b.x + k * o * 2, y: -460, a: Math.PI / 2, w: 40, L: 920, T, t: 0 }); if (j % 2 || this.ph === 2) s.zones.push({ k: 'l', x: -700, y: b.y + k * o * 2, a: 0, w: 40, L: 1400, T, t: 0 }); } yield* this.rest(T + .25); }
      yield* this.gap(this.x, this.y, 74, .45, 2);
    }

    // ── 餓鬼大王：一圈嘴巴、掃堂手，還會前面幾位的招式
    *mouths() {
      const s = this.s, n = this.ph === 1 ? 4 : 5, T = this.ph === 1 ? 7.5 : 7, a0 = rnd(0, TAU), L = []; yield* this.walk(0, -150, .6); this.gape = 1; s.ev.push({ e: 'inhale', x: 0, y: 0 }); const XX = Math.min(this.X, 235); for (let j = 0; j < n; j++) { const a = a0 + j / n * TAU, z = this.gold(Math.cos(a) * XX, clamp(Math.sin(a) * 178, this.Y0 + 20, this.Y1), 50, .5, T); z.mouth = 1; L.push(z); }
      let c = 1.5; while (L.some(z => !z.end)) { s.tabx = 4 * Math.sin(this.t * 38); if (this.ph === 2 && (c -= this.dt) <= 0) { c = 1.6; const b = s.who(); this.red(b.x, b.y, 58, .85, 1); } yield 0; } this.gape = 0; s.tabx = 0; const miss = L.filter(z => !z.ok).length; if (!miss) this.crack(); else s.nibble(.07 * miss);
    }
    *sweep() {
      const s = this.s, n = this.ph === 1 ? 2 : 3, b = s.who(), a0 = Math.atan2(b.y, b.x) + Math.PI / n; yield* this.walk(0, -150, .5); const v = (this.ph === 1 ? .72 : .88) * (Math.random() < .5 ? 1 : -1), T = this.ph === 1 ? 5.6 : 6.4, z = { k: 'm', n, a: a0, v, w: 17, t: 0, T: T + 1, warm: 1 }; s.zones.push(z); s.ev.push({ e: 'tele', x: 0, y: 0 }); let flip = false; while (s.zones.includes(z)) { if (this.ph === 2 && !flip && z.t > T * .55) { flip = true; z.v = 0; s.ev.push({ e: 'tele', x: 0, y: 0 }); yield* this.rest(.45); z.v = -v; } yield 0; } yield* this.gap(this.x, this.y, 74, .45, 2.2);
    }
    *mix() { const L = ['slam', 'spiral', 'walls', 'dive'], k = L[(this.mx = (this.mx || 0) + 1) % L.length]; yield* this[k](); }

    // ── 序章：你怎麼打都沒用。砸爛攤車，再把整張供桌吸光
    *prologue() {
      const s = this.s; this.inv = 1e9; yield* this.walk(0, -100, 1.7); s.ev.push({ e: 'bossroar', x: this.x, y: this.y, n: 1 }); yield* this.rest(1); s.quota = 0;
      while (s.carts.length) { const L = s.carts.slice(0, 2); this.sq = .6; for (const c of L) this.red(c.x, c.y, 70, .62); yield* this.rest(.66); for (const c of L) s.ev.push({ e: 'wreck', x: c.x, y: c.y, k: c.k }); s.carts = s.carts.filter(c => !L.includes(c)); yield* this.rest(.22); }
      s.hands = []; s.scoot = []; yield* this.rest(.4); this.gape = 1; s.ev.push({ e: 'suckall', x: this.x, y: this.y }); yield* this.rest(.5); const f = s.table / 2.6; while (s.table > 0) { s.table -= f * this.dt; s.tabx = Math.sin(this.t * 44) * 6; if (s.table <= 0) break; yield 0; } s.tabx = 0; yield 9;
    }

    // ── 終局：打不死的，只能餵。五碗飯，一碗一碗端給牠
    *finale() {
      const s = this.s; s.calm = true; s.zones = []; s.dragon = null; s.daze = 0; s.dz = null; s.gold = null; s.guest = null; s.fires = []; s.fin = { n: 0, got: -1, bowls: [] }; s.ev.push({ e: 'calm' }); const x0 = this.x, y0 = this.y; for (let t = 0; t < 1.4; t += this.dt) { const k = Math.min(1, t / 1.4); this.x = x0 * (1 - k); this.y = y0 + (-140 - y0) * k; yield 0; } s.ev.push({ e: 'fin' }); yield* this.rest(.3);
      const X = Math.min(this.X, 235), P = [[-X, 30], [X, 30], [-X * .72, 128], [X * .72, 128], [0, 140]].map(([x, y]) => [x, Math.min(y, this.Y1)]); s.fin.bowls = P.map(([x, y], j) => ({ x, y, j, st: 0 }));
      for (let j = 0; j < 5; j++) { const [x, y] = P[j], z = this.gold(x, y, 50, .12, 1e9); z.bowl = j; while (!z.ok) yield 0; s.fin.bowls[j].st = 1; s.fin.got = j; s.ev.push({ e: 'bowlup', j }); const q = this.gold(this.x, this.y + 62, 62, .3, 1e9); q.give = 1; while (!q.ok) yield 0; s.fin.bowls[j].st = 2; s.fin.got = -1; s.fin.n++; this.sq = 1; s.ev.push({ e: 'bowlin', x: this.x, y: this.y, j }); yield* this.rest(.7); }
      s.ev.push({ e: 'finfed' }); yield* this.rest(1.3); s.calm = false; const i = this.i; s.hp[i] = 0; s.fed++; s.ev.push({ e: 'fed', x: this.x, y: this.y, t: 5, v: 0, big: 1 }); s.triumph(this.x, this.y); yield 9;
    }
  }

  // 每一格檢查你站的地方
  Sim.prototype.zone = function (dt) {
    if (!this.zones.length) return; const b = this.who(), out = [], Z = this.zones, hurt = (z, x, y) => this.hurt(z.d || 1.1, x, y);
    for (const z of Z) {
      z.t += dt; let keep = true;
      if (z.k === 'r') { if (z.t >= z.T) { keep = false; this.ev.push({ e: 'slam', x: z.x, y: z.y, r: z.r }); if (Math.hypot(b.x - z.x, b.y - z.y) < z.r + 4) hurt(z, z.x, z.y); } }
      else if (z.k === 'l') { if (!z.hold && z.t >= z.T) { keep = false; this.ev.push({ e: 'snap', z }); if (seg(b.x, b.y, z.x, z.y, z.a, z.L) < z.w) hurt(z, b.x, b.y); } }
      else if (z.k === 'g') { if (this.daze <= 0 && Math.hypot(b.x - z.x, b.y - z.y) < z.r) { z.f += dt; z.in = true; } else { z.in = false; z.f = Math.max(0, z.f - dt * .35); } if (z.f >= z.need) { z.ok = z.end = true; keep = false; this.ev.push({ e: 'goldok', x: z.x, y: z.y }); } else if (z.t >= z.T) { z.end = true; keep = false; } }
      else if (z.k === 'b') { z.x += z.vx * dt; z.y += z.vy * dt; if (z.t >= z.T) keep = false; else if (Math.hypot(b.x - z.x, b.y - z.y) < z.r + 9) { keep = false; hurt({ d: .8 }, z.x, z.y); } }
      else if (z.k === 'w') { if (z.hold > 0) z.hold -= dt; else { z.p += z.d * z.v * dt; const q = z.ax ? b.x : b.y, o = z.ax ? b.y : b.x; if (Math.abs(q - z.p) < 20 && Math.abs(o - z.g) > z.gw) hurt(z, b.x, b.y); if (z.p * z.d > z.E) keep = false; } }
      else if (z.k === 'm') { if (z.t > z.warm) { z.a += z.v * dt; for (let j = 0; j < z.n; j++) if (seg(b.x, b.y, 0, 0, z.a + j / z.n * TAU, 700) < z.w) hurt(z, b.x, b.y); } if (z.t >= z.T) keep = false; }
      if (keep) out.push(z);
    }
    // 途中如果被清場（露出破綻），就不要把舊的放回去
    if (this.zones === Z) this.zones = out;
  };
  g.GAME.Boss = Boss;
})(typeof window === 'undefined' ? globalThis : window);
