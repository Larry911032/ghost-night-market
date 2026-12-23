// 畫面、操作、介面、存檔
{
  const { brief, RX, reacts, HEROES, HK, Sim, NODES, NODE, GHOST, MAPS, CARDS, SLOTN, PERKS, homeL, offer, openN, costOf, nightDef, GN, CELL, HALF, DEALS, dealsOwed, dealOffer, dealTake, Run } = GAME, { TALES, meets, FIN, FED } = STORY, $ = id => document.getElementById(id);
  const fmt = n => Math.floor(n).toLocaleString('en-US'), unit = (n, d, u) => { const v = n / d; return (v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)) + u; }, short = n => n < 1e4 ? fmt(n) : n < 1e8 ? unit(n, 1e4, '萬') : n < 1e12 ? unit(n, 1e8, '億') : unit(n, 1e12, '兆'), CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const nightName = (m, i) => `${MAPS[m].short}${i < 10 ? `第${CN[i]}夜` : `加開第 ${i - 9} 夜`}`, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ───── 存檔：每張地圖各自一份進度，家傳本事共用
  const KEY = 'ghost-market-v1', newMap = m => ({ L: homeL(m), money: S && S.perks.cash ? 120 : 0, night: 0, carts: {}, cards: {}, done: false }); let S = null, gift = null, inRun = false;
  const fresh = () => { S = null; return { v: 1, ver: 3, map: 0, maps: [newMap(0)], perks: {}, owed: 0, hero: 'ama', trial: null, tryn: {}, known: null, tried: {}, found: {}, cats: 0, tale: [0, 0, 0, 0, 0], seen: {}, fin: 0, lv: 1, best: {}, wins: 0, run: null, lost: 0, fed: 0, runs: 0, secs: 0, music: true, sfx: true }; };
  // 前兩版的存檔：過了幾張地圖照算，補發家傳本事；沒打完的那張從頭擺
  function load(q) {
    if (q.ver === 3) { const o = { ...fresh(), ...q }; for (const x of o.maps) if (x) x.carts = {}; return o; } const o = { ...fresh(), fed: q.fed || 0, runs: q.runs || 0, secs: q.secs || 0, music: q.music !== false, sfx: q.sfx !== false }, N = q.night || 0, done = Math.min(5, N / 10 | 0);
    if (!done) { const L = homeL(0); for (const k in q.L || {}) if (NODE[k]) L[k] = Math.min(NODE[k].max, q.L[k]); o.maps[0] = { ...o.maps[0], L, money: q.money || 0, night: N, carts: q.carts || {} }; return o; }
    o.maps = []; for (let i = 0; i <= Math.min(4, done); i++) o.maps.push({ L: homeL(i), money: 0, night: 0, carts: {}, cards: {}, done: i < done }); o.map = Math.min(4, done); o.owed = done; gift = done; return o;
  }
  S = fresh(); const M = () => S.maps[S.map], me = () => inRun && S.run ? S.run.hero : S.trial || S.hero;
  const keeps = () => Object.fromEntries(TALES.map((t, i) => [t.id, S.tale[i] > 2]));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
  try { const q = JSON.parse(localStorage.getItem(KEY)); if (q && q.v === 1) S = load(q); } catch { }
  SND.on.music = S.music; SND.on.sfx = S.sfx;

  // ───── 鏡頭
  const gl = $('gl').getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }), cam = { x: 0, y: 0, s: 1 }; let W = 0, H = 0, D = 1, mode = 'title', sim = null, view = {};
  if (!gl) { $('sub').textContent = '這個瀏覽器不支援 WebGL2，換 Chrome、Safari 或 Edge 試試'; $('start').hidden = true; }
  const measure = () => ({ hw: W / 2 / cam.s, hh: H / 2 / cam.s, top: (H < 520 && W > H ? 46 : W < 560 ? 150 : 96) / cam.s, bot: (H < 520 && W > H ? 14 : (inRun && S.run ? S.run.L : M().L).cr_u ? 120 : 50) / cam.s });
  function resize() {
    W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cam.s = Math.min(W, H) / 2 / 300; cam.x = W / 2; cam.y = H / 2 + (W < 560 ? 14 : H < 520 ? 10 : 18);
    if (mode === 'title') { if (W > H) cam.x = W * .7; else { cam.y = H * .57; } }
    const c = $('gl'); c.width = W * D; c.height = H * D; ART.ground($('bg'), W, H, D, cam, sim ? sim.map : 0); view = measure(); if (mode === 'shop') layout();
  }

  // ───── WebGL：一次畫幾萬張小圖
  let map, prog, U, buf; const F = 15, MAXI = 32000, data = new Float32Array(F * MAXI); let ni = 0;
  function glInit() {
    const at = ART.atlas(); map = at.map; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in float r;layout(location=3) in vec4 uv;layout(location=4) in vec4 c;layout(location=5) in vec2 m;
    uniform vec4 V;out vec2 t;out vec4 k;out vec2 n;void main(){vec2 p=q*a.zw;float s=sin(r),o=cos(r);p=vec2(p.x*o-p.y*s,p.x*s+p.y*o)+a.xy;gl_Position=vec4(p*V.xy+V.zw,0,1);t=mix(uv.xy,uv.zw,q+.5);k=c;n=m;}`));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, `#version 300 es
    precision mediump float;uniform sampler2D T;in vec2 t;in vec4 k;in vec2 n;out vec4 o;void main(){vec4 x=texture(T,t);x.rgb=mix(x.rgb*k.rgb,vec3(x.a),n.y);o=vec4(x.rgb*k.a,x.a*k.a*(1.-n.x));}`));
    gl.linkProgram(prog); gl.useProgram(prog); U = gl.getUniformLocation(prog, 'V');
    const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    let o = 0; [[1, 4], [2, 1], [3, 4], [4, 4], [5, 2]].forEach(([l, n]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(l, 1); o += n; });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, at.cv); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function put(k, x, y, sx = 1, sy = sx, rot = 0, r = 1, g = 1, b = 1, a = 1, add = 0, fl = 0) {
    if (ni >= MAXI) return; const m = map[k]; if (!m) return; const o = ni++ * F; data[o] = x; data[o + 1] = y; data[o + 2] = m.w * sx; data[o + 3] = m.h * sy; data[o + 4] = rot; data[o + 5] = m.u0; data[o + 6] = m.v0; data[o + 7] = m.u1; data[o + 8] = m.v1; data[o + 9] = r; data[o + 10] = g; data[o + 11] = b; data[o + 12] = a; data[o + 13] = add; data[o + 14] = fl;
  }
  function flush(sx, sy) {
    gl.viewport(0, 0, W * D, H * D); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(U, 2 * cam.s / W, -2 * cam.s / H, (cam.x + sx) / W * 2 - 1, 1 - (cam.y + sy) / H * 2);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, ni * F); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, ni); ni = 0;
  }

  // ───── 特效
  let fx = [], slowT = 0, shake = 0, combo = 0, comboT = 0, hurt = 0, T = 0; const add = o => { if (fx.length < 1500) { o.t = 0; fx.push(o); } }, rnd = (a, b) => a + Math.random() * (b - a);
  const bits = (k, x, y, n, v, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = v * rnd(.4, 1); add({ k, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * .5, g: 420, d: rnd(.35, .7), sc: o.sc || 1, rot: Math.random() * 6, vr: rnd(-9, 9), ...o }); } };
  function events() {
    const n = sim.ev.length, lite = n > 60 ? .35 : 1;
    for (const e of sim.ev) switch (e.e) {
      case 'fed': if (!e.v && !e.big && Math.random() < .75) break; combo++; if (e.big) { shake = 26; slowT = .22; bits('joss', e.x, e.y, 90, 620, { sc: .9 }); for (let i = 0; i < 4; i++) add({ k: 'ring', x: e.x, y: e.y, dl: i * .14, d: .9, r0: .2, r1: 5, col: [1, .85, .4], add: 1 }); } comboT = 1; add({ k: e.t === 5 ? 'h5' : e.t === 2 ? 'h2' : 'h0', x: e.x, y: e.y, vx: rnd(-12, 12), vy: -70, d: e.t === 5 ? 1.8 : .55, pop: 1, sc: e.t === 5 ? 1 : e.t === 2 ? .62 : .62, top: 1 });
        if (Math.random() < lite) bits('joss', e.x, e.y, e.t === 5 ? 40 : e.t === 2 ? 5 : 1, e.t === 5 ? 420 : 130, { sc: .7 });
        if (Math.random() < (e.t > 1 ? .5 : .05) * lite) add({ k: ['w_full', 'w_burp', 'w_good', 'w_more'][Math.random() * 4 | 0], x: e.x, y: e.y - 20, vx: 0, vy: -42, d: .9, sc: e.t === 5 ? 1.6 : .62, word: 1, top: 1 });
        SND.play('fed', combo); if (e.t === 5) { shake = Math.max(shake, 12); add({ k: 'ring', x: e.x, y: e.y, d: .6, r0: .2, r1: 2.6, col: [1, .85, .4], add: 1 }); SND.play('win'); } break;
      case 'rice': if (e.h) { bits('grain', e.x, e.y, Math.min(7, 2 + e.h) * (lite < 1 ? .6 : 1), 170, { d: .4, sc: 1.2 }); SND.play('rice'); } add({ k: 'ring', x: e.x, y: e.y, d: .22, r0: e.r / 124 * .55, r1: e.r / 124, col: e.crit ? [1, .55, .3] : [1, .96, .82], add: .6, al: (e.h ? .75 : .25) * (e.g ? .5 : 1) }); if (e.crit && e.h) add({ k: 'burst', x: e.x, y: e.y, d: .18, r0: .5, r1: e.r / 42, col: [1, .6, .25], add: 1, al: .5 }); if (e.wave) { shake = Math.max(shake, 5); add({ k: 'disc', x: e.x, y: e.y, d: .4, r0: .2, r1: e.r / 124, col: [1, .95, .8], al: .7 }); add({ k: 'w_wave', x: e.x, y: e.y - 40, vx: 0, vy: -50, d: .7, sc: .8, word: 1, top: 1 }); bits('grain', e.x, e.y, 26, 420, { sc: 1.6 }); SND.play('boom'); } if (!e.g) bowl = 1; break;
      case 'shoot': SND.play('shoot'); break;
      case 'hit': if (Math.random() < .5 * lite) add({ k: 'puff', x: e.x, y: e.y, vx: 0, vy: 0, d: .16, r0: .2, r1: .5, col: [1, .85, .6], al: .7 }); break;
      case 'boom': SND.play('boom'); shake = Math.max(shake, 3); add({ k: 'burst', x: e.x, y: e.y, d: .16, r0: .4, r1: e.r / 42, col: [1, .8, .4], add: 1, al: .8 }); add({ k: 'ring', x: e.x, y: e.y, d: .3, r0: .1, r1: e.r / 124, col: [1, .8, .45], add: 1 }); bits('puff', e.x, e.y, 5, 90, { g: 0, d: .4, sc: .5, col: [.95, .75, .5], al: .5 }); break;
      case 'ice': SND.play('ice'); add({ k: 'disc', x: e.x, y: e.y, d: .55, r0: .1, r1: e.r / 124, col: [.5, .9, 1], add: .6, al: .8 }); bits('shard', e.x, e.y, 12, 260, { sc: .8, g: 200 }); break;
      case 'zap': { SND.play('zap'); const p = e.pts; for (let i = 0; i + 3 < p.length; i += 2) { const dx = p[i + 2] - p[i], dy = p[i + 3] - p[i + 1], L = Math.hypot(dx, dy), nx = -dy / (L || 1), ny = dx / (L || 1); let ax = p[i], ay = p[i + 1]; const m = Math.max(2, Math.min(5, L / 28 | 0)); for (let j = 1; j <= m; j++) { const o = j === m ? 0 : rnd(-9, 9), bx = p[i] + dx * j / m + nx * o, by = p[i + 1] + dy * j / m + ny * o, l = Math.hypot(bx - ax, by - ay); add({ k: 'bar', x: (ax + bx) / 2, y: (ay + by) / 2, d: .16, fx: (l + 6) / 32, fy: .9, rot: Math.atan2(by - ay, bx - ax), col: [1, .75, .95], add: 1 }); ax = bx; ay = by; } add({ k: 'glow', x: p[i + 2], y: p[i + 3], d: .18, r0: .5, r1: .2, col: [1, .5, .8], add: 1 }); } break; }
      case 'bite': SND.play('bite'); shake = Math.max(shake, e.t === 5 ? 18 : 5); hurt = 1; if (Math.random() < .5) add({ k: 'w_ouch', x: e.x * .5 + rnd(-20, 20), y: -46, vx: 0, vy: -46, d: .8, sc: .7, word: 1, top: 1 }); bits('grain', 0, -10, 8, 210); break;
      case 'chain': if (Math.random() < .7) { add({ k: 'burst', x: e.x, y: e.y, d: .2, r0: .3, r1: e.r / 42, col: [1, .78, .35], add: .6, al: .8 }); bits('joss', e.x, e.y, 2, 170, { sc: .6 }); } SND.play('boom'); break;
      case 'shatter': if (Math.random() < .6) { add({ k: 'disc', x: e.x, y: e.y, d: .26, r0: .1, r1: e.r / 124, col: [.6, .93, 1], add: .7 }); bits('shard', e.x, e.y, 3, 210, { sc: .7 }); } SND.play('ice'); break;
      case 'pop': SND.play('boom'); shake = Math.max(shake, 4); for (let i = 0; i < 3; i++) add({ k: 'burst', x: e.x + rnd(-22, 22), y: e.y + rnd(-22, 22), dl: i * .05, d: .16, r0: .3, r1: 1.1, col: [1, .6, .3], add: 1 }); bits('joss', e.x, e.y, 3, 240, { col: [1, .3, .25], sc: .6 }); break;
      case 'vroom': SND.play('vroom'); if (Math.random() < .5) add({ k: 'puff', x: e.x, y: e.y + 10, vx: 0, vy: -14, d: .4, r0: .2, r1: .7, al: .5 }); break;
      case 'sedan': SND.play('sedan'); shake = Math.max(shake, 5); break;
      case 'bump': bits('grain', e.x, e.y, Math.min(5, 1 + (e.n || 1) * .4) * lite, 210, { d: .3 }); if (e.n > 2) { add({ k: 'burst', x: e.x + rnd(-14, 14), y: e.y + rnd(-14, 14), d: .1, r0: .25, r1: .55 + (e.v || 0) * .35, col: [1, .9, .55], add: 1, al: .7 }); shake = Math.max(shake, 1 + (e.v || 0) * 2); } SND.play(sim.hero === 'xian' || sim.hero === 'priest' ? 'slash' : e.v > .55 ? 'thump' : 'rice'); break;
      case 'fling': SND.play('fling'); break;
      case 'clang': SND.play('clang'); shake = Math.max(shake, 3); add({ k: 'ring', x: e.x, y: e.y, d: .25, r0: .05, r1: .4, col: [1, .85, .5], add: 1 }); bits('shard', e.x, e.y, 5, 200, { col: [1, .8, .4], sc: .6 }); break;
      case 'loop': { SND.play(e.h ? 'loop' : 'fling'); if (e.h > 6) slowT = .05; shake = Math.max(shake, Math.min(9, 2 + e.h * .3)); for (let i = 0; i < e.p.length; i += 4) add({ k: 'burst', x: e.p[i], y: e.p[i + 1], d: .22, r0: .2, r1: .7, col: [1, .8, .35], add: 1, al: .8 }); add({ k: 'glow', x: e.x, y: e.y, d: .35, r0: 1, r1: 3.2, col: [1, .75, .3], add: 1 }); if (e.h > 2) add({ k: 'w_loop', x: e.x, y: e.y - 20, vx: 0, vy: -44, d: .7, sc: .8, word: 1, top: 1 }); break; }
      case 'gold': SND.play('pick'); add({ k: 'w_gold', x: 0, y: -90, vx: 0, vy: -16, d: 1.5, sc: 1.1, word: 1, top: 1 }); break;
      case 'goldgone': add({ k: 'w_bye', x: 0, y: -90, vx: 0, vy: -16, d: 1, sc: .8, word: 1, top: 1 }); break;
      case 'goldwin': SND.play('win'); shake = 10; bits('joss', e.x, e.y, 60, 460, { sc: .9 }); add({ k: 'w_got', x: e.x, y: e.y - 30, vx: 0, vy: -40, d: 1.1, sc: 1, word: 1, top: 1 }); add({ k: 'ring', x: e.x, y: e.y, d: .6, r0: .1, r1: 2.4, col: [1, .85, .4], add: 1 }); break;
      case 'ready': SND.play('pick'); if ((S.tried.xian || 0) < 4) shout('魂集滿了', '按一下，放龍', 1.8); break;
      case 'dragon': SND.play('dragon'); shake = 22; slowT = .14; add({ k: 'w_dragon', x: e.x, y: e.y - 110, vx: 0, vy: -20, d: 1.3, sc: 2, word: 1, top: 1 }); for (let i = 0; i < 4; i++) add({ k: 'ring', x: e.x, y: e.y, dl: i * .09, d: .8, r0: .1, r1: 3 + i, col: [.4, 1, .7], add: 1 }); for (let i = 0; i < 40; i++) { const a = i * .157; add({ k: 'wisp', x: e.x + Math.cos(a) * 150, y: e.y + Math.sin(a) * 120, vx: -Math.cos(a) * 240, vy: -Math.sin(a) * 200, d: .55, sc: 1, rot: a, top: 1 }); } break;
      case 'dragonend': for (const [x, y] of e.L) { add({ k: 'burst', x, y, dl: Math.random() * .2, d: .22, r0: .3, r1: 1, col: [.45, 1, .7], add: 1 }); bits('grain', x, y, 2, 180); } SND.play('loop'); break;
      case 'soul': add({ k: 'wisp', x: e.x + rnd(-60, 60), y: e.y + rnd(-50, 50), vx: 0, vy: -50, d: .4, sc: .7, al: .8 }); break;
      case 'wisp': if (Math.random() < .6) add({ k: 'glow', x: e.x, y: e.y, d: .22, r0: .7, r1: .2, col: [.4, 1, .7], add: 1 }); break;
      case 'react': { if (sim.pro) break; const x = e.x, nw = !S.found[x.id]; if (nw) { S.found[x.id] = 1; save(); SND.play('win'); shake = Math.max(shake, 8); shout(x.name, `發現新反應：${x.d}`, 2.8); add({ k: 'ring', x: 0, y: 0, d: .8, r0: .1, r1: 5, col: [1, .8, .35], add: 1 }); } break; }
      case 'tide': SND.play('tide'); shoutT = 0; shout('要漲潮了', `${e.ax ? e.side > 0 ? '右' : '左' : e.side > 0 ? '下' : '上'}半邊會淹水，攤車會逃到另一邊，淹水那邊靠你了`, 2.4); break;
      case 'respin': SND.play('gate'); shout('木馬倒轉', '鬼門改往另一邊轉', 1.8); break;
      case 'cat': SND.play('meow'); break;
      case 'catgot': SND.play('meow'); S.cats++; save(); bits('joss', e.x, e.y, 14, 200, { sc: .6 }); shout('貓跳上攤車', S.cats === 3 ? '他好像認得你了' : '這台今晚手腳快一倍', 2.4); break;
      case 'cop': SND.play('siren'); shoutT = 0; shout('警察來了！', '攤車邊跑邊賣', 2); break;
      case 'copgone': shout('走了走了', '回來擺攤', 1.4); break;
      case 'lion': SND.play('boom'); shake = Math.max(shake, 5); break;
      case 'spice': add({ k: 'burst', x: e.x, y: e.y, d: .2, r0: .3, r1: 1, col: [1, .35, .15], add: .8, al: .8 }); break;
      case 'blink': for (let i = 0; i < 2; i++) add({ k: 'puff', x: e.x + rnd(-8, 8), y: e.y + rnd(-8, 8), vx: 0, vy: -20, d: .4, r0: .3, r1: .8, col: [1, .6, .5], al: .7 }); break;
      case 'paper': bits('joss', e.x, e.y, 3, 120, { col: [1, .97, .9], sc: .7 }); if (Math.random() < .25 * lite) add({ k: 'w_boo', x: e.x, y: e.y - 16, vx: 0, vy: -34, d: .7, sc: .55, word: 1, top: 1 }); break;
      case 'roar': SND.play('king'); shake = Math.max(shake, 9); add({ k: 'w_roar', x: e.x, y: e.y - 90, vx: 0, vy: -20, d: 1, sc: 1.2, word: 1, top: 1 }); add({ k: 'ring', x: e.x, y: e.y, d: .6, r0: .3, r1: 1.5, col: e.m === 3 ? [.5, 1, .7] : [1, .5, .4], add: 1 }); break;
      case 'umb': bits('shard', e.x, e.y - 14, 4, 150, { col: [.95, .25, .2], sc: .7 }); break;
      case 'tele': SND.play('tele'); break;
      case 'hurt': VOICE.say('ama_ouch', 14); SND.play('hurt'); shake = Math.max(shake, 15); hurt = .7; slowT = Math.max(slowT, .05); add({ k: 'w_caught', x: e.x, y: e.y - 34, vx: 0, vy: -46, d: 1, sc: .95, word: 1, top: 1 }); add({ k: 'burst', x: e.x, y: e.y, d: .25, r0: .4, r1: 1.9, col: [1, .4, .3], add: 1 }); bits('grain', e.x, e.y, 18, 320, { sc: 1.4 }); break;
      case 'guard': SND.play('clang'); shake = 8; add({ k: 'w_guard', x: e.x, y: e.y - 34, vx: 0, vy: -46, d: 1, sc: .9, word: 1, top: 1 }); add({ k: 'k_head', x: e.x, y: e.y - 10, vx: rnd(-60, 60), vy: -260, g: 600, d: .9, sc: .9, vr: 7, top: 1 }); break;
      case 'dodge': SND.play('dodge'); add({ k: 'w_dodge', x: e.x, y: e.y - 26, vx: 0, vy: -40, d: .7, sc: .8, word: 1, top: 1 }); add({ k: 'ring', x: e.x, y: e.y, d: .35, r0: .05, r1: .6, col: [.6, 1, .85], add: 1 }); break;
      case 'hot': SND.play('hot'); add({ k: 'w_hot', x: e.x, y: e.y - 40, vx: 0, vy: -36, d: 1.1, sc: 1, word: 1, top: 1 }); add({ k: 'ring', x: e.x, y: e.y, d: .4, r0: .1, r1: 1.2, col: [1, .55, .2], add: 1 }); if (!S.seen.hot) { S.seen.hot = 1; save(); shout('手熱了', '貼著鬼群越久餵越多，最多快兩倍。被抓到就會變冷', 3); } break;
      case 'spare': SND.play('bowl'); shake = 14; shout('阿公的碗', '供桌補回三成。他說慢慢來', 2.6); break;
      case 'wreck': SND.play('stone'); shake = 20; add({ k: 'c_' + e.k, x: e.x, y: e.y, vx: e.x * 3.2 + rnd(-60, 60), vy: -420 + rnd(-80, 40), g: 900, d: 1.6, sc: .9, vr: rnd(-9, 9), top: 1 }); bits('shard', e.x, e.y, 18, 420, { col: [1, .8, .4] }); bits('puff', e.x, e.y, 8, 200, { g: 0, d: .6, sc: .9, al: .6 }); break;
      case 'suckall': SND.play('suck'); shake = 14; break;
      case 'gulp': { const B = sim.B || { x: 0, y: -100 }, k = 1.5; add({ k: 'g' + e.t, x: e.x, y: e.y, vx: (B.x - e.x) * k, vy: (B.y - e.y) * k, d: 1 / k * 1.35, sc: .55, vr: rnd(-6, 6), top: 1 }); break; }
      case 'bossin': if (!inRun && !sim.pro) { M().met = 1; save(); } setTimeout(() => VOICE.say('ama_boss'), 900); SND.play('roar'); SND.play('suck'); shake = 14; SND.song(sim.map + 10); shoutT = 0; shoutQ = []; $('shout').hidden = true; $('cardn').textContent = MAPS[sim.map].boss; $('cardt').hidden = true; $('card').hidden = false; bossCard = 1.8; for (let i = 0; i < 3; i++) add({ k: 'ring', x: e.x, y: e.y, dl: i * .16, d: .9, r0: .2, r1: 4, col: [1, .4, .3], add: 1 }); break;
      case 'bossroar': SND.play('roar'); shake = Math.max(shake, 18); add({ k: 'w_roar', x: e.x, y: e.y - 105, vx: 0, vy: -20, d: 1.1, sc: 1.7, word: 1, top: 1 }); for (let i = 0; i < 3; i++) add({ k: 'ring', x: e.x, y: e.y, dl: i * .1, d: .7, r0: .3, r1: 2.6, col: [1, .5, .35], add: 1 }); break;
      case 'turn': SND.play('king'); shake = 20; slowT = .3; add({ k: 'glow', x: e.x, y: e.y, d: 1.4, r0: 2, r1: 9, col: [1, .3, .2], add: 1 }); shoutT = 0; shout('牠生氣了', '招式變快，紅圈變多', 2); break;
      case 'crack': VOICE.say('ama_crack', 9); SND.play('crack'); shake = 16; slowT = .12; add({ k: 'w_crack', x: e.x, y: e.y - 112, vx: 0, vy: -16, d: 1.5, sc: 1.8, word: 1, top: 1 }); for (let i = 0; i < 4; i++) add({ k: 'ring', x: e.x, y: e.y, dl: i * .07, d: .6, r0: .2, r1: 2.4, col: [1, .85, .35], add: 1 }); bits('shard', e.x, e.y, 26, 420, { col: [1, .85, .4], sc: 1.1 }); break;
      case 'up': SND.play('thump'); break;
      case 'slam': SND.play('slam'); shake = Math.max(shake, 11); add({ k: 'disc', x: e.x, y: e.y, d: .3, r0: e.r / 124 * .7, r1: e.r / 124 * 1.06, col: [1, .45, .3], al: .9 }); add({ k: 'ring', x: e.x, y: e.y, d: .4, r0: e.r / 124 * .6, r1: e.r / 124 * 1.4, col: [1, .7, .5], add: 1 }); bits('puff', e.x, e.y, 10, 190, { g: 0, d: .5, sc: .8, col: [.8, .7, .6], al: .6 }); break;
      case 'snap': { SND.play('slam'); shake = Math.max(shake, 7); const z = e.z; for (let i = 0; i < z.L; i += 46) { const x = z.x + Math.cos(z.a) * i, y = z.y + Math.sin(z.a) * i; if (Math.abs(x) < 640 && Math.abs(y) < 640) add({ k: 'burst', x, y, d: .24, r0: .3, r1: z.w / 44, col: [1, .4, .28], al: .55 }); } break; }
      case 'goldok': SND.play('goldok'); add({ k: 'ring', x: e.x, y: e.y, d: .4, r0: .3, r1: .9, col: [1, .85, .35], add: 1 }); bits('joss', e.x, e.y, 8, 220, { sc: .6 }); break;
      case 'inhale': SND.play('suck'); if (!S.seen.inhale) { S.seen.inhale = 1; save(); shout('牠在吸菜', '衝進金圈，把牠的嘴塞滿', 2.4); } break;
      case 'wall': SND.play('tide'); break; case 'chain': SND.play('chain'); shout('供桌被拖走了', '去扯斷水草上的每一個金圈', 2.2); break; case 'splash': SND.play('splash'); shake = Math.max(shake, 6); bits('shard', e.x, e.y, 16, 330, { col: [.6, .9, 1] }); add({ k: 'ring', x: e.x, y: e.y, d: .5, r0: .2, r1: 1.3, col: [.6, .9, 1], add: 1 }); break;
      case 'dash': SND.play('dash'); shake = Math.max(shake, 6); if (!S.seen.stone) { S.seen.stone = 1; save(); shout('讓牠撞石頭', '站到石敢當前面，線變金色就對了', 3); } break; case 'stone': SND.play('stone'); shake = 20; add({ k: 'w_bonk', x: e.x, y: e.y - 50, vx: 0, vy: -30, d: 1, sc: 1.1, word: 1, top: 1 }); bits('puff', e.x, e.y, 14, 260, { g: 200, d: .6, sc: .8, col: [.7, .78, .75] }); break;
      case 'vanish': SND.play('giggle'); for (let i = 0; i < 8; i++) add({ k: 'puff', x: e.x + rnd(-40, 40), y: e.y + rnd(-40, 40), vx: 0, vy: -30, d: .7, r0: .8, r1: 2, al: .8 }); shout('牠把燈偷走了', '聽笑聲，去暗的地方找牠', 2.4); break; case 'giggle': SND.play('giggle'); add({ k: 'eyes', x: e.x, y: e.y - 10, d: .7, r0: 1, r1: 1, top: 1 }); add({ k: 'w_hehe', x: e.x, y: e.y - 40, vx: 0, vy: -26, d: .9, sc: .7, word: 1, top: 1 }); break;
      case 'split': SND.play('paper'); shake = Math.max(shake, 5); bits('joss', e.x, e.y, 30, 380, { col: [1, .97, .9], sc: .8 }); shout('哪一個是真的？', '紙人沒有影子。貼住有影子的那個', 2.6); break; case 'fake': SND.play('paper'); add({ k: 'w_fake', x: e.x, y: e.y - 40, vx: 0, vy: -36, d: .9, sc: .8, word: 1, top: 1 }); bits('joss', e.x, e.y, 24, 330, { col: [1, .97, .9], sc: .8 }); break; case 'paperfly': SND.play('paper'); break;
      case 'calm': SND.song('calm'); $('bossbar').hidden = true; fx = []; break; case 'fin': say(FIN, ['s5', MAPS[4].boss], () => { shout('把五碗飯端給牠', '走過去拿，再走回來', 4); }); break;
      case 'bowlup': SND.play('goldok'); { const t = TALES[e.j]; if (S.tale[e.j] > 2) { shoutT = 0; shout(t.name, '「拿去，趁熱。」', 2); } } break; case 'bowlin': SND.play('bowl'); shake = 4; add({ k: 'glow', x: e.x, y: e.y, d: .9, r0: 1, r1: 5, col: [1, .8, .4], add: 1 }); break; case 'finfed': say(FED, ['h5', MAPS[4].boss]); break;
      case 'guest': SND.play('pick'); if (S.tale[S.map] < 1 || !S.seen.guest) { S.seen.guest = 1; shout('有個人沒有在搶菜', '他站在邊邊。過去陪他一下', 3.2); } else shout(`${TALES[S.map].name}來了`, '過去陪他一下', 2.4); break; case 'guestgone': shout(S.tale[S.map] ? `${TALES[S.map].name}走了` : '那個人走了', '明晚也許還會來', 2); break; case 'talk': meet(); break;
      case 'king': SND.play('king'); shake = Math.max(shake, 10); break;
      case 'cracker': SND.play('cracker'); shake = 16; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 235; add({ k: 'burst', x: Math.cos(a) * d, y: Math.sin(a) * d, dl: Math.random() * .6, d: .16, r0: .2, r1: rnd(.6, 1.2), col: [1, rnd(.55, .9), .3], add: 1 }); add({ k: 'puff', x: Math.cos(a) * d, y: Math.sin(a) * d, vx: 0, vy: -30, dl: Math.random() * .6, d: 1, r0: .6, r1: 1.6, col: [.9, .8, .75], al: .4 }); } bits('joss', 0, 0, 40, 480, { col: [1, .3, .25], sc: .6 }); break;
      case 'bell': SND.play('bell'); for (let i = 0; i < 3; i++) add({ k: 'ring', x: 0, y: 0, dl: i * .16, d: .9, r0: .2, r1: 6, col: [1, .85, .4], add: 1 }); break;
    } sim.ev.length = 0;
  }

  // ───── 一格畫面
  let bowl = 0; const LAN = Array.from({ length: 12 }, (_, i) => { const a = i / 12 * 6.283 + .26; return [Math.cos(a) * 246, Math.sin(a) * 240, i]; });
  function draw(dt) {
    const s = sim, inPlay = mode === 'play', rowsY = [];
    const fog = s.fog || s.lamp > 0, me0 = s.who(), see = (x, y) => { let v = s.lamp ? 0 : 1 - (Math.hypot(x, y) - 165) / 60; const near = (a, b, d) => { const q = 1 - (Math.hypot(x - a, y - b) - d) / 55; if (q > v) v = q; }; if (s.hero === 'rider') near(s.bike.x, s.bike.y, 105); else if (s.hero === 'xian') near(s.xi.x, s.xi.y, s.dragon ? 220 : 150); else near(me0.x, me0.y, 105); if (s.guest) near(s.guest.x, s.guest.y, 60); if (s.B && !s.B.hid) near(s.B.x, s.B.y, 130); for (const q of s.scoot) near(q.x, q.y, 60); for (const q of s.sedans) near(q.x, q.y, 130); if (s.gold) near(s.gold.x, s.gold.y, 50); return v > 1 ? 1 : v < .05 ? .05 : v; };
    for (const G of s.gates) { if (s.def.flip) break; const on = s.quota > 0, p = .5 + .5 * Math.sin(T * 3 + G.x); put('glow', G.x, G.y + 10, 2.4 + p * .3, 2.4 + p * .3, 0, .3, 1, .72, on ? .5 : .12, 1); put('gate', G.x, G.y, 1, 1, 0, on ? 1 : .55, on ? 1 : .6, on ? 1 : .6); }
    for (const c of s.carts) { put('glow', c.x, c.y + 8, 1.5, 1.1, 0, 1, .72, .35, .34, 1); if (c.k === 'stinky') put('disc', c.x, c.y, s.st.stinky.range / 124 * (1 + .02 * Math.sin(T * 5)), undefined, T * .2, .62, .85, .25, .2, 0); put('shadow', c.x, c.y + 26, 1.9, 1.5); }
    if (s.wet) { const w = s.wet, V = 760, len = V - w.b, mid = (w.b + V) / 2 * w.side; for (let i = 0; i < 9; i++) { const o = (i - 4) * 176 + Math.sin(T + i) * 4; if (w.ax) put('sea', mid, o, len / 96, 1.86, 0, 1, 1, 1, .55); else put('sea', o, mid, 1.86, len / 96, 0, 1, 1, 1, .55); } for (let i = 0; i < 40; i++) { const p = w.b + 30 + (i * 83.7) % len, o = ((i * 131.3 + T * 14) % 1500) - 750; put('bar', w.ax ? p * w.side : o, w.ax ? o : p * w.side, 1.3, .35, 0, .8, .97, 1, .3 + .2 * Math.sin(T * 2 + i)); } for (let i = 0; i < 60; i++) { const o = (i - 30) * 25, b = (w.b + Math.sin(T * 2.4 + i * .8) * 9) * w.side; put('puff', w.ax ? b : o, w.ax ? o : b, .62, .62, 0, .9, 1, 1, .85); } }
    if (s.tideNext) { const w = s.tideNext, q = .1 + .12 * (.5 + .5 * Math.sin(T * 9)); for (let i = 0; i < 9; i++) { const o = (i - 4) * 178; if (w.ax) put('sea', 397 * w.side, o, 7.6, 1.86, 0, 1, 1, 1, q); else put('sea', o, 397 * w.side, 1.86, 7.6, 0, 1, 1, 1, q); } }
    for (const f of s.fires) { put('disc', f.x, f.y, f.r / 124, f.r / 150, 0, 1, .4, .12, .4 * Math.min(1, f.t)); const k = Math.min(1, f.t * 1.6); put('flame', f.x + Math.sin(f.x) * 6, f.y - 8, .62 * k, (.62 + .14 * Math.sin(T * 14 + f.x)) * k); put('flame', f.x - 10, f.y + 2, .42 * k, (.42 + .1 * Math.sin(T * 17 + f.y)) * k); }
    if (s.def.flip) { const p = .5 + .5 * Math.sin(T * 4); put('glow', 0, 6, 2.6 + p * .4, 2.2, 0, .3, 1, .7, s.quota > 0 ? .9 : .2, 1); }
    for (const p of s.soup) put('disc', p.x, p.y, p.r / 124, p.r / 150, 0, 1, .62, .22, .5 * Math.min(1, p.t));
    floor(s);
    const line = (p, al, loop) => { for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dy = p[i + 1] - p[i - 1], l = Math.hypot(dx, dy); put('bar', (p[i] + p[i - 2]) / 2, (p[i + 1] + p[i - 1]) / 2, (l + 8) / 32, loop ? 2 : 1.4, Math.atan2(dy, dx), 1, .72, .25, al, 1); if (i % 6 === 2) put('fu', p[i], p[i + 1] - 4, .8, .8, Math.sin(T * 5 + i) * .25, 1, 1, 1, al); } };
    for (const l of s.lines) if (l.p.length > 3) line(l.p, Math.min(1, l.t * 1.4) * .95, l === s.stroke);
    if (!s.def.flip) for (const G of s.gates) put('shadow', G.x, G.y + 62, 3.4, 2);
    for (let i = 0; i < s.n; i++) { const q = s.type[i], r = GHOST[q].r; if (fog && see(s.x[i], s.y[i]) < .5) continue; put('shadow', s.x[i], s.y[i] + r * .9, r / 11, r / 12, 0, 1, 1, 1, .8); }
    if (s.dragon) put('sea', 0, 0, 20, 20, 0, .08, .1, .14, .5 * Math.min(1, s.dragon.w * 4, s.dragon.t * 2)); if (s.hero === 'xian' && !s.dragon) { const X = s.xi, R = s.soulR(); put('disc', X.x, X.y, R / 124, undefined, T, .35, 1, .72, .16 + .16 * X.q, .5); put('ring', X.x, X.y, R / 124, undefined, 0, .5, 1, .8, .5 + .4 * X.q, 1); }
    // 依高低排好，前面的蓋住後面的
    const things = s.carts.map(c => [c.y, c]); things.push([4, 'table']); things.sort((a, b) => a[0] - b[0]); let ti = 0;
    const thing = ([, c]) => { if (c === 'table') { const f = s.table / s.tableMax, lv = f > .66 ? 3 : f > .33 ? 2 : f > 0 ? 1 : 0, k = 1 + hurt * .08 * Math.sin(T * 60); put('glow', s.tabx, s.taby - 18, 2.1, 1.7, 0, 1, .75, .35, .5, 1); put('table' + lv, s.tabx, s.taby - 4, .8 * k, .8 / k, 0, 1, 1, 1, 1, 0, hurt * .4); } else { const k = c.kick * .13; if (c.hot) put('glow', c.x, c.y, 1.7, 1.5, 0, 1, .85, .3, .9, 1); { const w = c.wet ? .55 : 1, z = .86 * (1 + .15 * (c.n - 1)), g = c.go ? Math.sin(T * 22 + c.a) : 0; put('c_' + c.k, c.x, c.y - 6 - (z - .86) * 30 + (s.cop ? -Math.abs(Math.sin(T * 13 + c.a)) * 7 : -Math.abs(g) * 1.6), z * (1 + k), z * (1 - k), s.cop ? Math.sin(T * 14) * .06 : g * .025, w, w * 1.05, w * 1.25); for (let i = 1; i < c.n; i++) put('burst', c.x - (c.n - 2) * 6 + (i - 1) * 12, c.y + 32 + (z - .86) * 26, .13, undefined, 0, 1, .85, .3); if (c.cat) put('cat', c.x + 14, c.y - 44 + Math.sin(T * 5) * 1.5, .62); } } };
    const PAL = [[.86, 1, .95], [.8, .93, 1], [.93, 1, .86], [1, .93, .97], [.84, .96, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]], KK = 'q5' + s.map, G1 = ART.THEME[s.map].glow;
    s.grid();
    for (let cy = 0; cy < GN; cy++) {
      const yy = cy * CELL - HALF; while (ti < things.length && things[ti][0] < yy) thing(things[ti++]);
      for (let cx = 0, o = cy * GN; cx < GN; cx++) for (let i = s.head[o + cx]; i >= 0; i = s.next[i]) {
        if (s.big[i] || s.lg[i]) continue; const q = s.type[i], f = Math.max(0, Math.min(1, 1 - s.hp[i] / s.mhp[i])), fz = s.stun[i] > 0, b = Math.sin(T * (q === 5 ? 3 : 7) + s.ph[i]), p = PAL[q], big = s.big[i], k = big ? 1 : .62, dive = q === 6 && s.hid(i);
        const w = k * (1 + f * .42) * (1 + (fz ? 0 : b * .05)) * (s.x[i] > 0 ? 1 : -1), h = k * (1 + f * .1) * (1 - (fz ? 0 : b * .05));
        let r = p[0] + (1 - p[0]) * f, g = p[1] - .1 * f, bl = p[2] - .42 * f; if (fz) { r = .52; g = .84; bl = 1; } else if (s.burnT[i] > 0) { g *= .78; bl *= .66; } if (q === 8 && s.shield[i]) { r *= .78; g *= .7; bl *= .62; }
        put(q === 5 ? KK : 'g' + q, s.x[i], s.y[i] - (q === 5 ? big ? 46 : 20 : 4) + (fz ? 0 : b * 1.6), w, h, fz ? 0 : Math.sin(T * 5 + s.ph[i]) * .07, r, g, bl, (dive ? .28 : .97) * (fog ? see(s.x[i], s.y[i]) : 1), 0, Math.max(0, s.flash[i]) * (q === 5 ? .2 : .55));
      }
    }
    while (ti < things.length) thing(things[ti++]);
    actors(s, fog ? see : null);
    for (const p of s.shots) { if (p.k) put('pearl', p.x, p.y, .8); else { put('glow', p.x, p.y, .34, .34, 0, 1, .5, .2, .7, 1); put('sausage', p.x, p.y, .8, .8, p.a); } }
    for (const l of s.lobs) { const k = l.t / l.T, x = l.x0 + (l.x1 - l.x0) * k, y = l.y0 + (l.y1 - l.y0) * k; put('shadow', x, y, 1.1); put('cutlet', x, y - Math.sin(k * 3.14) * 95, .75 + Math.sin(k * 3.14) * .35, undefined, l.t * 13); }
    for (const top of [0, 1]) for (const f of fx) { if ((f.top || 0) !== top) continue; if (f.dl > 0) continue; const k = f.t / f.d, c = f.col || [1, 1, 1], q = f.r1 != null ? f.r0 + (f.r1 - f.r0) * (1 - (1 - k) * (1 - k)) : f.sc || 1; let al = (f.al || 1) * (k > .55 ? (1 - k) / .45 : 1), sx = q, sy = q; if (f.pop) { const e = 1 + .3 * Math.sin(Math.min(1, k * 2.2) * 3.14); sx = q * e; sy = q * e; } if (f.word) { const e = Math.min(1, k * 7) * (1 + .25 * Math.max(0, 1 - k * 5)); sx = sy = q * e; } if (f.fx) { sx = f.fx; sy = f.fy * (1 - k); } put(f.k, f.x, f.y, sx, sy, f.rot || 0, c[0], c[1], c[2], al, f.add || 0); }
    for (const q of s.scoot) { const dn = Math.cos(q.a + 1.57) > 0 ? 1 : -1; put('glow', q.x, q.y, .7, .5, 0, 1, .8, .4, .5, 1); put('shadow', q.x, q.y + 18, 1.6, 1.2); put('scooter', q.x, q.y - 6 + Math.sin(T * 40) * .8, .95 * dn, .95); }
    for (const q of s.sedans) { put('glow', q.x, q.y, 3, 2.4, 0, 1, .7, .3, .7, 1); put('shadow', q.x, q.y + 38, 4, 2.4); put('sedan', q.x, q.y - 14 + Math.sin(T * 22) * 5, 1.1, undefined, Math.sin(T * 11) * .1); if (Math.random() < .7) add({ k: 'joss', x: q.x, y: q.y, vx: rnd(-90, 90), vy: rnd(-160, -40), g: 420, d: .7, sc: .7, vr: 5 }); }
    for (const q of s.lions) { const k = CARDS.lion.r[s.c('lion')] / 30; put('shadow', q.x, q.y + 22 * k, 2 * k, 1.5 * k); put('lion', q.x, q.y - 4, .95 * k, undefined, q.rot); if (Math.random() < .5) add({ k: 'puff', x: q.x, y: q.y + 16, vx: 0, vy: -10, d: .4, r0: .3, r1: .8, col: [.85, .8, .7], al: .5 }); }
    if (s.bless) { put('glow', 74, 6, 1.4, 1.6, 0, 1, .8, .4, .6, 1); put('oldman', 74, 4 + Math.sin(T * 2) * 1.5, .9); }
    if (s.cat) { const c = s.cat; put('shadow', c.x, c.y + 20, 1.9, 1.4); put('catrun', c.x, c.y + Math.sin(T * 12) * 2, 1.05 * c.d, 1.05, Math.sin(T * 12) * .05); for (let i = 0; i < 4; i++) if (c.love > i * .25) put('glow', c.x - 15 + i * 10, c.y - 34, .16, .16, 0, 1, .4, .5, 1, 1); }
    if (s.cop) { const p = s.cop, x = Math.cos(p.a) * 190, y = Math.sin(p.a) * 185, on = Math.sin(T * 16) > 0; put('glow', x, y - 10, 2.6, 2.6, 0, on ? 1 : .25, .25, on ? .2 : 1, 1, 1); put('shadow', x, y + 26, 2, 1.6); put('cop', x, y - 6, 1.1 * (Math.sin(p.a) > 0 ? -1 : 1), 1.1); }
    for (const c of s.cats) { put('shadow', c.x, c.y + 14, 1.4, 1); put('catrun', c.x, c.y - (c.hop || 0) * 9 + Math.sin(T * 14 + c.x * .1) * 1.4, .74 * c.f, .74, -(c.hop || 0) * .2 * c.f); }
    if (fog) for (let i = 0; i < 34; i++) { const a = i * 2.4 + T * .03 * (i % 2 ? 1 : -1), d = 235 + (i * 47) % 330, x = Math.cos(a) * d * 1.1, y = Math.sin(a) * d; put('puff', x, y, 4.2, 3, a, .74, .78, .84, .2 * (1 - see(x, y))); }
    if (s.hero === 'xian') {
      const X = s.xi, D = s.dragon, tint = [1, 1, 1], dv = s.rx.h_fire ? '_f' : s.rx.h_ice ? '_i' : '', dv2 = s.rx.h_fire && s.rx.h_ice ? '_i' : dv, gl = s.rx.h_fire ? [1, .4, .15] : s.rx.h_ice ? [.3, .65, 1] : [.25, 1, .65];
      if (D) {
        const L = s.body(), al = Math.min(1, D.t * 2.5); for (let i = L.length - 1; i >= 0; i--) { const [x, y, a] = L[i], z = 1.1 * (1 - .62 * i / 26) * (1 + .05 * Math.sin(T * 12 - i)), f = Math.cos(a) < 0 ? -1 : 1; put('glow', x, y, 1.15 * z, undefined, 0, ...gl, .5 * al, 1); if (i === L.length - 1 && i > 6) put('dtail' + dv2, x, y, z * 1.5, z * 1.5 * f, a, ...tint, al); else put('dseg' + (i % 2 ? dv2 : dv), x, y, z, z * f, a, ...tint, al); }
        const f = Math.cos(D.a) < 0 ? -1 : 1, z = 1.22 * Math.min(1, .3 + D.w * 3); put('glow', D.x, D.y, 3.4, undefined, 0, ...gl, .85 * al, 1); put('dhead' + dv, D.x, D.y, z, z * f, D.a, ...tint, al); put('xianb', D.x - Math.cos(D.a) * 34, D.y - Math.sin(D.a) * 34 - 48 + Math.sin(T * 9) * 2, .74 * f, .74, 0, 1, 1, 1, al); for (let i = 0; i < 2; i++) add({ k: 'glow', x: D.x + rnd(-24, 24), y: D.y + rnd(-24, 24), vx: rnd(-70, 70), vy: rnd(-90, 20), d: .5, r0: .3, r1: .05, col: gl, add: 1 });
      } else {
        const R = s.soulR(), n = Math.round(X.q * 26); put('shadow', X.x, X.y + 44, 2.2, 1.6); for (let i = 0; i < n; i++) { const a = T * (2.6 + i % 3 * .5) + i * 2.4, q = R * (.42 + .56 * ((i * 7 % 10) / 10)); put('wisp', X.x + Math.cos(a) * q, X.y + Math.sin(a) * q * .8, .62 + .15 * Math.sin(T * 9 + i), undefined, a + 1.57, 1, 1, 1, .95, .6); }
        put('glow', X.x, X.y, 1.7 + X.q, undefined, 0, .3, 1, .7, .55 + .3 * X.q * (1 + Math.sin(T * 10)) / 2, 1); put('xianb', X.x, X.y - 12 + Math.sin(T * 3) * 4, .78 * X.f, .78, Math.max(-.25, Math.min(.25, X.vx / 1600))); if (X.q >= 1) { put('ring', X.x, X.y, .5 + .06 * Math.sin(T * 10), undefined, 0, 1, .85, .35, 1, 1); put('dhead' + dv, X.x + 4, X.y - 76 + Math.sin(T * 6) * 3, .42, undefined, 0, ...tint); }
      }
      for (const b of s.bolts) { const k = b.t / b.T, x = b.x + (b.tx - b.x) * k, y = b.y + (b.ty - b.y) * k - Math.sin(k * 3.14) * 46; put('glow', x, y, .5, undefined, 0, .3, 1, .7, .8, 1); put('wisp', x, y, .85, undefined, Math.atan2(b.ty - b.y, b.tx - b.x) + 1.57, 1, 1, 1, 1, .5); }
    }
    for (const h of s.hands) put('granny', h.x, h.y - 26 + Math.sin(T * 6 + h.x) * 3, .8);
    for (const [x, y, i] of LAN) { const w = Math.sin(T * 1.4 + i) * .09; put('glow', x, y, .9, .9, 0, ...G1, .5, 1); put('lantern', x + w * 20, y, .62, .62, w); }
    for (const w of s.woks) { const v = Math.hypot(w.vx, w.vy) || 1; for (let i = 1; i < 5; i++) put('glow', w.x - w.vx / v * i * 17, w.y - 6 - w.vy / v * i * 17, .8 - i * .13, undefined, 0, 1, .5, .15, .6 - i * .11, 1); put('shadow', w.x, w.y + 24, 2.4, 1.8); put('ringpan', w.x, w.y - 6, s.st.rice.r / 46, undefined, w.rot); }
    if (s.hero === 'rider') {
      const b = s.bike, f = b.f || 1, sp = Math.hypot(b.vx, b.vy), h = b.heat || 0, R = s.bikeR(); put('disc', b.x, b.y, R / 124, undefined, 0, 1, .75, .35, .12 + .14 * h); put('ring', b.x, b.y, R / 124, undefined, 0, 1, .95 - .3 * h, .8 - .5 * h, .75);
      if (sp > 200) for (let i = 1; i < 6; i++) { const k = i * Math.min(22, sp * .016), x = b.x - b.vx / sp * k, y = b.y - b.vy / sp * k; put('glow', x, y, .8 - i * .1, undefined, 0, 1, .55 - .25 * h, .15, (.55 - i * .08) * (.4 + h * .6), 1); if (h > .7 && i % 2) put('flame', x, y + 6, .6 - i * .06, undefined, Math.atan2(b.vy, b.vx) - 1.57); }
      put('shadow', b.x, b.y + 21, 2, 1.5); put('hbike', b.x, b.y - 6, 1.1 * f * (1 + Math.min(.18, sp / 6000)), 1.1 * (1 - Math.min(.12, sp / 9000)), Math.max(-.45, Math.min(.45, b.vy / 1500)) * f - .16 * h * f);
    }
    else if (s.hero === 'cat') { if (inPlay && s.ptr.on) { const R = s.st.rice.r * 1.1; put('disc', me0.x, me0.y, R / 124, undefined, 0, 1, .8, .5, .1); put('ring', me0.x, me0.y, R / 124, undefined, 0, 1, .8, .5, .7); } }
    else if (s.hero === 'xian') { }
    else if (s.hero !== 'ama') put(s.hero, -64, 34, .95, .95, Math.sin(T * 3) * .05);
    if (s.gold) { const g = s.gold; put('glow', g.x, g.y, 2.2 + .3 * Math.sin(T * 9), undefined, 0, 1, .8, .25, .9, 1); put('shadow', g.x, g.y + 28, 2, 1.5); put('g10', g.x, g.y + Math.sin(T * 12) * 5, .95 * (Math.cos(g.a) * g.d > 0 ? 1 : -1), .95, Math.sin(T * 9) * .1, 1, 1, 1, 1, 0, g.flash * .6); for (let i = 0; i < 6; i++) put('bar', g.x - 17 + i * 7, g.y - 46, .2, .7, 0, 1, i / 6 < g.hp ? .85 : .2, i / 6 < g.hp ? .3 : .2, i / 6 < g.hp ? 1 : .5); if (Math.random() < .3) add({ k: 'joss', x: g.x, y: g.y, vx: rnd(-40, 40), vy: -60, g: 300, d: .6, sc: .5, vr: 4 }); }
    if (inPlay && s.ptr.on) {
      const R = s.st.rice.r, P = s.dz || s.ptr, wait = Math.max(0, s.riceCd);
      if (s.hero === 'ama') { put('disc', P.x, P.y, R / 124, undefined, 0, 1, .93, .7, .13); put('ring', P.x, P.y, R / 124, undefined, 0, 1, .95, .8, .75); put('bowl', P.x, P.y - bowl * 7, .95, .95 - bowl * .1, Math.sin(T * 20) * .16 * bowl); }
      else if (s.hero === 'chef') {
        const f = 1 - wait / s.wokCd, ox = -64, oy = 34, a = Math.atan2(P.y - oy, P.x - ox); let x = ox + Math.cos(a) * 40, y = oy + Math.sin(a) * 40, vx = Math.cos(a), vy = Math.sin(a); const X = Math.min(720, view.hw - 22), Y0 = -Math.min(720, view.hh - (view.top || 60) * .6), Y1 = Math.min(720, view.hh - 30);
        for (let i = 0, b = 0; i < 46 && b < 2; i++) { x += vx * 24; y += vy * 24; if (Math.abs(x) > X) { x = Math.sign(x) * X; vx *= -1; b++; } if (y < Y0 || y > Y1) { y = y < Y0 ? Y0 : Y1; vy *= -1; b++; } put('grain', x, y, b ? 1 : 1.5, undefined, Math.atan2(vy, vx), 1, .85, .4, (b ? .35 : .85) * (1 - i / 60)); }
        put('ring', P.x, P.y, R * .85 / 124, undefined, 0, 1, .95, .8, .35 + .4 * f); put('ringpan', P.x, P.y, .3 + .14 * f, undefined, T * 2, 1, 1, 1, f >= 1 ? 1 : .45);
      }
      else if (s.hero === 'priest') { const q = s.ink / s.inkMax; put('ring', P.x, P.y, R * .5 / 124, undefined, 0, 1, .85, .4, .8); put('fu', P.x + 8, P.y - 20, 1.1, undefined, .3 + (s.stroke ? Math.sin(T * 30) * .1 : 0), 1, 1, 1, q > .06 ? 1 : .4); for (let i = 0; i < 8; i++) put('bar', P.x - 28 + i * 8, P.y + R * .5 + 12, .22, .7, 0, 1, i / 8 < q ? .8 : .25, i / 8 < q ? .25 : .2, i / 8 < q ? 1 : .4); }
    }
    if (inPlay) self(s, me0);
    const m = calm ? 0 : shake, ox = rnd(-m, m), oy = rnd(-m, m); flush(ox, oy); $('bg').style.transform = m > .5 ? `translate(${ox}px,${oy}px) scale(1.02)` : '';
    bowl = Math.max(0, bowl - dt * 9); shake = Math.max(0, shake - dt * 34); hurt = Math.max(0, hurt - dt * 3.5); if ((comboT -= dt) < 0) combo = 0;
    let w = 0; for (const f of fx) { if (f.dl > 0) { f.dl -= dt; fx[w++] = f; continue; } f.t += dt; if (f.t >= f.d) continue; if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy += f.g * dt; f.rot = (f.rot || 0) + (f.vr || 0) * dt; } fx[w++] = f; } fx.length = w;
  }

  // 地上的記號：紅的要躲、金的要進去
  function floor(s) {
    for (const q of s.stones) { put('glow', q.x, q.y + 6, 1.1, .9, 0, 1, .8, .4, .5, 1); put('stone', q.x, q.y - 12, .9); }
    for (const z of s.zones) {
      const k = Math.min(1, z.t / z.T), p = .5 + .5 * Math.sin(T * 14);
      if (z.k === 'r') { const R = z.r / 124; put('disc', z.x, z.y, R, undefined, 0, 1, .16, .1, .3 + .15 * k); put('disc', z.x, z.y, R * k, undefined, 0, 1, .22, .12, .6); put('ring', z.x, z.y, R, undefined, 0, 1, .3 + .5 * p * k, .22, 1); put('ring', z.x, z.y, R * k, undefined, 0, 1, .7, .55, .9); }
      else if (z.k === 'l') { const x = z.x + Math.cos(z.a) * z.L / 2, y = z.y + Math.sin(z.a) * z.L / 2, g = z.gold; put('sea', x, y, z.L / 96, z.w * 2 / 96, z.a, g ? 4 : 5, g ? 1.3 : .18, g ? .3 : .06, .24 + .16 * k); put('sea', x, y, z.L / 96, z.w * 2 * k / 96, z.a, g ? 4 : 5, g ? 1.4 : .3, g ? .35 : .12, .34); for (const q of [-1, 1]) put('bar', x - Math.sin(z.a) * z.w * q, y + Math.cos(z.a) * z.w * q, z.L / 32, .6, z.a, 1, g ? .85 : .35 + .4 * p, .25, 1); }
      else if (z.k === 'm') { const w = z.t < z.warm; for (let j = 0; j < z.n; j++) { const a = z.a + j / z.n * 6.2832, x = Math.cos(a) * 350, y = Math.sin(a) * 350, h = z.w * 2 / 96; put('sea', x, y, 700 / 96, h, a, 5, .2, .08, w ? .2 + .16 * p : .72); put('bar', x, y, 700 / 32, w ? .6 : 2.6, a, 1, w ? .4 : .8, .3, 1, w ? 0 : .6); } }
      else if (z.k === 'w') { const L = 760, o = z.gw + (L - z.gw) / 2, n = (L - z.gw) / 96, al = z.hold > 0 ? .4 + .3 * p : .92; for (const q of [-1, 1]) { const c = z.g + q * o; if (z.ax) put('sea', z.p, c, .46, n, 0, 1, 1, 1, al); else put('sea', c, z.p, n, .46, 0, 1, 1, 1, al); for (let i = 0; i < 24; i++) { const d = z.g + q * (z.gw + i * 30), f = z.p + z.d * (20 + 5 * Math.sin(T * 9 + i)); put('puff', z.ax ? f : d, z.ax ? d : f, .5, undefined, 0, .92, 1, 1, al); } } for (const q of [-1, 1]) put('glow', z.ax ? z.p : z.g + q * z.gw, z.ax ? z.g + q * z.gw : z.p, .7, undefined, 0, 1, .85, .35, 1, 1); if (z.hold > 0) put('bar', z.ax ? 0 : z.g, z.ax ? z.g : 0, z.ax ? 26 : z.gw * 2 / 32, z.ax ? z.gw * 2 / 12 : 70, 0, 1, .85, .35, .16); }
    }
    if (s.B && s.B.chain) { const B = s.B, L = [[B.x, B.y], ...[...B.chain].reverse().map(z => [z.x, z.y, z.ok]), [s.tabx, s.taby]]; for (let i = 0; i + 1 < L.length; i++) { const [a, b, x] = L[i], [c, d] = L[i + 1], l = Math.hypot(c - a, d - b), n = Math.ceil(l / 22), g = Math.atan2(d - b, c - a); if (x) continue; for (let j = 0; j < n; j++) put('link', a + (c - a) * (j + .5) / n, b + (d - b) * (j + .5) / n + Math.sin(T * 20 + j) * 1.5, .8, undefined, g); } }
  }
  const gold = (z, x = z.x, y = z.y) => { const R = z.r / 124, p = 1 + .04 * Math.sin(T * 10), f = z.f / z.need; put('disc', x, y, R, undefined, 0, 1, .8, .25, z.in ? .5 : .26); put('ring', x, y, R * p, undefined, 0, 1, .85, .3, 1); put('ring', x, y, R * p * .9, undefined, 0, 1, .95, .7, .8, .5); const n = 16; for (let i = 0; i < n; i++) if (i / n < f) { const a = -1.57 + (i + .5) / n * 6.2832; put('bar', x + Math.cos(a) * z.r * .8, y + Math.sin(a) * z.r * .8, z.r / 95, 1.3, a + 1.57, 1, .95, .5, 1, .4); } if (!z.in && !z.bowl && z.bowl !== 0) put('cres', x, y - z.r - 18 - 6 * Math.abs(Math.sin(T * 6)), .5); };
  const bossAt = (s, x, y, o = {}) => { const B = s.B, i = B.i, hp = o.fake ? 1 : s.hp[i] / s.mhp[i], op = B.open > 0, b = Math.sin(T * (op ? 9 : 3.4)), q = B.sq || 0, k = (o.k || 1) * .82, w = k * (1 + q * .16 + b * .025), h = k * (1 - q * .16 - b * .025), f = s.calm ? 0 : 1 - hp; put(s.calm ? 's5' : 'g5' + s.map, x, y - 34 + (B.gape ? 0 : b * 3), w * (1 + f * .16) * (B.gape ? 1.05 + .05 * Math.sin(T * 34) : 1), h, op ? Math.sin(T * 5) * .14 : 0, 1, B.ph === 2 && !op ? .82 + .12 * Math.sin(T * 9) : 1, B.ph === 2 && !op ? .78 : 1, o.al == null ? 1 : o.al, 0, o.fake ? 0 : Math.max(0, s.flash[i]) * (op ? .4 : .14)); };
  function actors(s, see) {
    const w0 = s.guest; if (w0) { const g = w0, a = g.a == null ? 1 : g.a, b = Math.sin(T * 2.4), end = S.tale[S.map] > 2; put('glow', g.x, g.y, 1.5, 1.7, 0, .75, 1, .9, .55 * a, 1); put('shadow', g.x, g.y + 36, 2, 1.4, 0, 1, 1, 1, a); put((end ? 'u' : 't') + s.map, g.x, g.y - 6 + b * 2, .95 * (g.s > 0 ? -1 : 1), .95, 0, 1, 1, 1, a); if (g.st === 0) { for (let i = 0; i < 3; i++) put('puff', g.x - 9 + i * 9, g.y - 60 + Math.sin(T * 4 - i) * 2, .13, undefined, 0, 1, 1, 1, 1); const n = 14; put('ring', g.x, g.y, 66 / 124, undefined, 0, .75, 1, .9, .45); for (let i = 0; i < n; i++) if (i / n < g.f) { const q = -1.57 + i / n * 6.2832; put('bar', g.x + Math.cos(q) * 62, g.y + Math.sin(q) * 62, .8, 1.2, q + 1.57, .75, 1, .9, 1, .5); } } else if (g.st === 1 && end && Math.random() < .5) add({ k: 'wisp', x: g.x + rnd(-24, 24), y: g.y + rnd(-20, 30), vx: 0, vy: -60, d: .9, sc: .6, al: .9 }); }
    if (s.fin) { for (const b of s.fin.bowls) { if (b.st > 1) continue; const has = S.tale[b.j] > 2; if (has) { put('shadow', b.x, b.y + 30, 2, 1.4); put('u' + b.j, b.x, b.y - 10 + Math.sin(T * 2.2 + b.j) * 2, .9 * (b.x > 0 ? -1 : 1), .9); } if (b.st === 0) { put('glow', b.x, b.y + (has ? 26 : 0), 1, undefined, 0, 1, .8, .4, .8, 1); put('bowlw', b.x, b.y + (has ? 26 : 0) + Math.sin(T * 3 + b.j) * 2, .85); } } if (s.fin.got >= 0) { const p = s.who(); put('glow', p.x, p.y - 38, 1, undefined, 0, 1, .8, .4, .9, 1); put('bowlw', p.x, p.y - 40, 1); } }
    const B = s.B; for (const z of s.zones) if (z.k === 'g') { if (z.dark) { const v = see ? see(z.x, z.y) : 1; if (v < .5) continue; } if (z.mouth) put('vort', z.x, z.y, z.r / 60 * (1 + .05 * Math.sin(T * 12)), undefined, -T * 3); gold(z); }
    if (B) {
      if (B.gape && s.map === 0) { const z = s.zones.find(q => q.k === 'g'), d = Math.hypot(B.x, B.y) || 1, mx = B.x * (1 - 66 / d), my = B.y * (1 - 66 / d); put('vort', mx, my, .95, undefined, -T * 4); if (z) gold(z); for (let i = 0; i < 2; i++) { const q = rnd(0, 1); add({ k: ['bowl', 'cutlet', 'joss', 'grain'][Math.random() * 4 | 0], x: rnd(-30, 30), y: rnd(-20, 10), vx: mx * 1.7, vy: my * 1.7, d: .55, sc: .5, vr: 9, rot: q * 6, top: 1 }); } }
      if (B.gape && s.map === 4) for (let i = 0; i < 2; i++) { const z = s.zones.filter(q => q.mouth)[Math.random() * 5 | 0]; if (z) add({ k: ['bowl', 'cutlet', 'joss'][Math.random() * 3 | 0], x: 0, y: -10, vx: z.x * 1.8, vy: z.y * 1.8, d: .52, sc: .45, vr: 9, top: 1 }); }
      if (B.fakes) for (const q of [...B.fakes].sort((a, b) => a.y - b.y)) { if (q.gone) continue; if (q.real) for (let j = 0; j < 3; j++) put('shadow', q.x, q.y + 44, 5.2, 4.2, 0, .3, .3, .3, 1); bossAt(s, q.x, q.y + (q.real ? 0 : Math.sin(T * 5 + q.a * 3) * 3), { k: .72, fake: !q.real }); if (q.f > 0) for (let i = 0; i < 12; i++) if (i / 12 < q.f) { const a = -1.57 + i / 12 * 6.2832; put('bar', q.x + Math.cos(a) * 50, q.y - 10 + Math.sin(a) * 50, .8, 1.2, a + 1.57, 1, .9, .5, 1, .4); } }
      else if (!B.hid) { put('glow', B.x, B.y, 3.6, 3.2, 0, 1, B.open > 0 ? .8 : .25, B.open > 0 ? .3 : .15, .6, 1); put('shadow', B.x, B.y + 46, 6, 4.4); bossAt(s, B.x, B.y); if (B.open > 0) for (let i = 0; i < 5; i++) { const a = T * 4 + i * 1.257; put('dizz', B.x + Math.cos(a) * 52, B.y - 116 + Math.sin(a) * 13, .95); } }
      else if (s.map === 1) { put('shadow', B.x, B.y, 6, 5.4); put('ring', B.x, B.y, .4 + .1 * Math.sin(T * 9), undefined, 0, .6, .9, 1, .8); }
    }
    for (const z of s.zones) if (z.k === 'r') put('ring', z.x, z.y, z.r / 124, undefined, 0, 1, .35, .25, .85);
    for (const z of s.zones) if (z.k === 'b') { put('glow', z.x, z.y, .55, undefined, 0, 1, .35, .3, .8, 1); put('pbul', z.x, z.y, 1.05, undefined, z.a); }
    // 要撲過來的鬼：畫在最上面，頭上有驚嘆號
    for (let i = 0; i < s.n; i++) { const L = s.lg[i]; if (!L || s.hp[i] <= 0) continue; const x = s.x[i], y = s.y[i], q = s.type[i], dx = s.lx[i], dy = s.ly[i], w = L === 1 ? 1 - s.lt[i] / .72 : 0, jx = L === 1 ? Math.sin(T * 60) * 2.4 * w : 0; put('shadow', x, y + 10, 1.2, 1); if (L < 3) put('glow', x, y, 1.1, undefined, 0, 1, .25, .15, .9, 1); if (L === 2) for (let j = 1; j < 5; j++) put('g' + q, x - dx * .018 * j, y - dy * .018 * j - 4, .7, .7, 0, 1, .4, .35, .4 - j * .08); put('g' + q, x + jx, y - 4, .72 * (L === 1 ? 1 + .3 * w : 1), .72 * (L === 1 ? 1 - .22 * w : 1), L === 3 ? Math.sin(T * 9) * .4 : 0, 1, L < 3 ? .55 : .95, L < 3 ? .5 : .8, 1, 0, Math.max(s.flash[i] * .5, 0)); if (L === 1) put('bang', x, y - 40 - 5 * Math.abs(Math.sin(T * 12)), .8); if (L === 3) for (let j = 0; j < 3; j++) { const a = T * 6 + j * 2.1; put('dizz', x + Math.cos(a) * 15, y - 28 + Math.sin(a) * 4, .5); } }
  }
  // 自己：手熱的火苗、暈的星星
  function self(s, b) {
    if (s.t < 0 || s.dragon) return; const h = s.heat, n = Math.round(h * 7); if (h > .15) put('glow', b.x, b.y, .8 + h, undefined, 0, 1, .5, .15, .55 * h, 1);
    for (let i = 0; i < n; i++) { const a = -T * 2.2 + i / n * 6.2832, k = (.42 + .2 * h) * (1 + .15 * Math.sin(T * 15 + i * 2)); put('flame', b.x + Math.cos(a) * 34, b.y + Math.sin(a) * 30 - 4, k, k * (1 + .2 * Math.sin(T * 19 + i)), 0, 1, 1, 1, .95); }
    if (s.daze > 0) for (let i = 0; i < 5; i++) { const a = T * 7 + i * 1.257; put('dizz', b.x + Math.cos(a) * 27, b.y - 40 + Math.sin(a) * 8, .85); } else if (s.safe > 0 && Math.sin(T * 30) > 0) put('ring', b.x, b.y, .26, undefined, 0, .7, 1, .9, .8);
  }

  // ───── 主迴圈
  let prev = 0, paused = false, endT = 0, bossCard = 0, talking = false;
  function frame(t) {
    requestAnimationFrame(frame); const dt = Math.min(.05, (t - prev) / 1000 || 0); prev = t; if (mode === 'shop') { T += dt; street(t); return; } if (!sim || mode === 'intro') return; if (paused || choosing) return; T += dt; if (reading || talking) { draw(dt); hud(); return; }
    let slow = 1; if (slowT > 0) { slowT -= dt; slow = .12; } if (mode === 'play' && sim.over) { slow = 0; endT -= dt; if (endT <= 0) { finish(); return; } }
    { const d = dt * slow, n = Math.max(1, Math.ceil(d * 60 - .2)); if (d > 0) for (let i = 0; i < n && !sim.choice; i++) { if (mode === 'title') attract(); sim.step(d / n); } }
    if (mode === 'play' && sim.choice) { choose(); }
    if (mode === 'play' && sim.over && sim.pro) { proEnd(); return; }
    if (mode === 'play' && sim.over && !endT) { VOICE.say(sim.over === 'win' ? 'ama_win' : 'ama_lose'); endT = 1.5; $('cardn').textContent = sim.over === 'win' ? '全部餵飽！' : '供桌被吃光了'; $('cardt').hidden = true; $('card').hidden = false; SND.play(sim.over); if (sim.over === 'win') for (let i = 0; i < 3; i++) add({ k: 'ring', x: 0, y: 0, dl: i * .12, d: .8, r0: .1, r1: 5, col: [1, .85, .4], add: 1 }); }
    events(); draw(dt); if (mode === 'play') { hud(); if (bossCard > 0 && (bossCard -= dt) <= 0) $('card').hidden = true; if (shoutT > 0 && (shoutT -= dt) <= 0) { $('shout').hidden = true; const q = shoutQ.shift(); if (q) shout(...q); } }
  }
  function attract() { // 標題畫面自己玩給你看
    sim.table = sim.tableMax; if (sim.over || sim.t > 30) demo(); sim.choice = null; sim.picks = 99; const i = sim.target(0, 0, 300); if (i >= 0) { sim.ptr.on = true; sim.ptr.x += (sim.x[i] - sim.ptr.x) * .1; sim.ptr.y += (sim.y[i] - sim.ptr.y) * .1; }
  }
  function demo() { sim = new Sim({ rice_d: 3, sa_d: 4, sa_n: 2, tea_u: 1, tea_d: 3, cu_u: 1, st_u: 1, sq_u: 1, sa_u: 1, tb_h: 5, rice_s: 2 }, 0, 5, view, null, { scooter: 3 }); sim.t = 9; sim.demo = true; fx = []; }

  const hc = {}, set = (id, v) => { if (hc[id] !== v) { hc[id] = v; $(id).textContent = v; } };
  function hud() {
    const s = sim, L = s.left(); set('left', fmt(L)); if (!inRun && !s.pro) set('monv', short(M().money + s.earned)); set('tbv', W < 560 ? fmt(Math.ceil(s.table)) : `${Math.ceil(s.table)} / ${s.tableMax}`); $('tbb').style.transform = `scaleX(${s.table / s.tableMax})`; $('prg').style.transform = `scaleX(${L / s.def.n})`; $('hurt').style.opacity = hurt * .7; if (!s.over && bossCard <= 0) $('card').hidden = true; SND.heat(Math.min(1, s.n / 260 + (s.def.king ? .2 : 0)));
    { const more = s.picks < s.pickN; $('xp').hidden = !more; if (more) { const fed = s.def.n - L, a = s.picks ? s.pickAt(0) : 0, b = s.pickAt(s.picks); $('xpb').style.transform = `scaleX(${Math.max(0, Math.min(1, (fed - a) / (b - a)))})`; set('xpt', `再餵 ${fmt(Math.max(1, Math.ceil(b - fed)))} 隻選絕活`); } }
    { const px = cam.x + s.ptr.x * cam.s, py = cam.y + s.ptr.y * cam.s; $('sk').classList.toggle('fade', s.ptr.on && (H < 520 && W > H ? px > W - 130 && py > H - 190 : py > H - 150 && Math.abs(px - W / 2) < 210)); }
{ let bi = -1; if (!s.B) for (let i = 0; i < s.n; i++) if (s.type[i] === 5) bi = i; $('boss').hidden = bi < 0; if (bi >= 0) { set('bosn', '鬼將'); $('bosb').style.transform = `scaleX(${Math.max(0, s.hp[bi] / s.mhp[bi])})`; } }
    document.body.classList.toggle('duel', !!s.B); document.body.classList.toggle('calm', s.calm); $('bossbar').hidden = !s.B || s.calm; if (s.B && !s.calm) { const B = s.B; set('bbn', B.open > 0 ? '破綻！靠近牠狂餵' : MAPS[s.map].boss); $('bbb').style.transform = `scaleX(${Math.max(0, B.hp)})`; $('bossbar').classList.toggle('open', B.open > 0); }
    { const b = $('sk_dragon'); if (b) { const q = s.dragon ? 0 : s.xi.q; b.lastChild.style.transform = `scaleY(${1 - q})`; b.classList.toggle('cool', q < 1); b.classList.toggle('hot', q >= 1); } }
    for (const k of ['cracker', 'bell']) { const b = $('sk_' + k); if (!b) continue; const r = s.cd[k] / s.st[k].cd; b.lastChild.style.transform = `scaleY(${r})`; b.classList.toggle('cool', r > 0); }
  }

  // ───── 三選一
  let choosing = false; const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const pips = n => { const p = el('div', 'pips'); for (let i = 0; i < 5; i++) p.append(el('i', i < n ? 'on' : '')); return p; };
  const chips = (box, list) => { box.textContent = ''; box.hidden = !list.length; for (const k of list) { const e = el('div', 'dl'); e.title = `${DEALS[k].name}：${DEALS[k].up}，但${DEALS[k].dn}`; e.append(ART.iconCanvas(DEALS[k].icon, 26)); box.append(e); } };
  function strip(box, cards) { box.textContent = ''; const h = Object.keys(cards); for (let i = 0; i < SLOTN; i++) { const k = h[i], b = el('div', 'hv' + (k ? cards[k] === 5 ? ' maxed' : '' : ' no')); if (k) { b.title = `${cards[k] === 5 ? CARDS[k].evo : CARDS[k].name}，第 ${cards[k]} 級`; b.append(ART.iconCanvas(CARDS[k].icon, 34), pips(cards[k])); } box.append(b); } }
  function deal(title, list, foot) { $('pickh2').hidden = true; const box = $('cards'); box.textContent = ''; $('pickh').textContent = title; for (const b of list) box.append(b); $('reroll').hidden = !foot; box.classList.remove('six', 'two'); $('pick').hidden = false; SND.play('pick'); }
  function cardOf(k, have, cb) {
    const c = CARDS[k], n = have[k] || 0, top = n === 4, b = el('button', 'cd' + (top ? ' t2' : n ? ' t1' : '')); b.append(ART.iconCanvas(c.icon, 64), el('b', '', top ? c.evo : c.name), pips(n + 1), el('span', '', c.lv[n]), el('i', '', top ? '第 5 級，變招！' : n ? `第 ${n} 級 → 第 ${n + 1} 級` : '新絕活'));
    if (!n) { const now = reacts(have, me()).length, x = reacts({ ...have, [k]: 1 }, me()).slice(0), old = new Set(reacts(have, me()).map(q => q.id)), nw = x.filter(q => !old.has(q.id)); void now; if (nw.length) { const q = nw[0], o = q.a === k ? q.b : q.a, who = o[0] === '@' ? HEROES[o.slice(1)].name : CARDS[o].name; b.append(el('u', '', S.found[q.id] ? `和${who} → ${q.name}` : `和${who}湊在一起，好像會怎樣…`)); } } b.onclick = cb; return b;
  }
  function choose() { choosing = true; drag = null; sim.hold = false; $('gl').style.cursor = ''; deal(sim.lucky ? '財神鬼送的絕活' : '選一個絕活', sim.choice.map(k => cardOf(k, sim.cards, () => take(k))), !sim.rolled); }
  function take(k) { if (!choosing) return; choosing = false; $('pick').hidden = true; const lv = (sim.cards[k] || 0) + 1; sim.take(k); resync(); strip($('have'), sim.cards); SND.play(lv === 5 ? 'win' : 'buy'); if (sim.ptr.on) $('gl').style.cursor = 'none'; add({ k: 'ring', x: 0, y: 0, d: .6, r0: .2, r1: lv === 5 ? 6 : 3, col: [1, .85, .4], add: 1 }); }
  $('reroll').onclick = () => { if (!choosing || !sim || sim.rolled) return; sim.rolled = true; sim.choice = sim.offer(); choose(); };

  // 橫幅：發現反應、漲潮、有人來了
  let reading = false, readT = 0; function showBrief(m, i, D, title) {
    const b = brief(m, i, D), nd = D || nightDef(m, i), box = $('brows'); if (nd.grab && !nd.big && !S.seen.grab) { S.seen.grab = 1; save(); if (!b.rows.some(q => q[0] === 'z_grab')) b.rows.splice(1, 9, ['z_grab', '有些鬼會撲你', '頭上冒驚嘆號就是要撲過來了，快閃開。閃過牠會頭昏，多餵兩口。被抓到你會暈一下。']); } $('btitle').textContent = title || nightName(m, i); $('bsub').textContent = `${fmt(sim ? sim.def.n : b.n)} 隻鬼，${b.flip ? '從供桌底下冒出來' : `${b.gates} 個鬼門`}`; box.textContent = ''; for (const [ic, t, x] of [...b.rows, [HEROES[me()].icon, `你是${HEROES[me()].name}`, HEROES[me()].how + '。']]) { const d = el('div'); d.append(ART.iconCanvas(ic, 60)); const q = el('div'); q.append(el('b', '', t), el('p', '', x)); d.append(q); box.append(d); } $('brief').hidden = false; reading = true; $('gl').style.cursor = '';
  }
  const startNight = () => { if (!reading) return; reading = false; $('brief').hidden = true; $('gl').style.cursor = 'none'; SND.play('gate'); VOICE.say('ama_start'); resync(); }; $('bgo').onclick = startNight; $('brief').onclick = startNight;
  // 對話：停下來，一句一句點
  let sayQ = null; function say(lines, [icon, name], then, tail) {
    talking = true; if (sim) { sim.hold = false; } drag = null; $('gl').style.cursor = ''; $('shout').hidden = true; shoutT = 0; const old = SND.now; if (old !== 'calm') SND.song('calm'); const p = $('scpic'); p.textContent = ''; p.append(ART.iconCanvas(icon, 132)); $('scname').textContent = name; let i = -1; $('scene').hidden = false; $('scopt').textContent = ''; $('scopt').hidden = true; $('scnext').hidden = false;
    const next = () => { i++; if (i >= lines.length) { sayQ = null; if (tail) { tail(end); return; } end(); return; } const q = lines[i], n = q[0] === '#', e = $('sctext'); e.textContent = n ? q.slice(1) : q; e.className = n ? 'nar' : ''; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; SND.play('page'); VOICE.line(q); }, end = () => { $('scene').hidden = true; talking = false; sayQ = null; if (mode === 'play') $('gl').style.cursor = 'none'; if (old !== 'calm' && !(sim && sim.calm)) SND.song(old); resync(); if (then) then(); }; sayQ = next; next();
  }
  $('scene').addEventListener('click', e => { if (sayQ && !e.target.closest('#scopt')) sayQ(); });
  function meet() {
    const i = S.map, t = TALES[i], st = S.tale[i]; if (st > 2) return; const pic = ['t' + i, st ? t.name : t.look];
    if (st < 2) { say(t.talk[st], pic, () => { S.tale[i]++; save(); }); return; }
    say(t.talk[2], pic, null, end => { $('sctext').textContent = '端什麼給他？'.replace('他', i === 2 ? '她' : '他'); $('sctext').className = 'nar'; $('scnext').hidden = true; const o = $('scopt'); o.hidden = false; o.textContent = ''; for (const c of t.opts) { const b = el('button'); b.append(ART.iconCanvas(c.icon, 56), el('span', '', c.t)); b.onclick = () => { end(); if (c.ok) { S.tale[i] = 3; save(); say(t.bye, ['u' + i, t.name], () => { SND.play('win'); shout(`收到：${t.item}`, t.eff, 3.6); }); } else say([c.no, `#${i === 2 ? '她' : '他'}搖搖頭，慢慢走遠了。明晚再試一次。`], pic); }; o.append(b); } });
  }
  let shoutT = 0, shoutQ = []; function shout(a, b, t) { if (mode !== 'play') return; if (shoutT > 0) { shoutQ.push([a, b, t]); return; } $('shb').textContent = a; $('shs').textContent = b; const e = $('shout'); e.hidden = true; void e.offsetWidth; e.hidden = false; shoutT = t; }

  // ───── 開市／收攤
  const show = id => { for (const k of ['title', 'hud', 'shop', 'pause', 'end', 'pick', 'map', 'brief', 'scene', 'intro', 'runs']) $(k).hidden = k !== id; talking = false; choosing = false; reading = false; };
  // 到了該談的那一夜，先談完再開市
  function bargain(then) {
    const m = M(), N = m.night; m.deals = m.deals || []; if (N > 9 || (m.dn || 0) >= dealsOwed(N)) { then(); return; } const list = dealOffer(m.deals, m.cards); if (!list.length) { m.dn = dealsOwed(N); then(); return; }
    const end = k => { m.dn = (m.dn || 0) + 1; if (k) { m.deals.push(k); m.cards = dealTake(k, m.cards); } if (m.dn < dealsOwed(N)) m.dn = dealsOwed(N); save(); $('pick').hidden = true; $('pickh2').hidden = true; SND.play(k ? 'win' : 'buy'); then(); };
    deal('有個鬼想跟你談筆交易', [...list.map(k => { const d = DEALS[k], b = el('button', 'cd dc'); b.append(ART.iconCanvas(d.icon, 64), el('b', '', d.name), el('span', 'up', d.up), el('span', 'dn', d.dn)); b.onclick = () => end(k); return b; })], false); const h = $('pickh2'); h.hidden = false; h.firstChild.textContent = '換了就跟到這張地圖打完，不能反悔。'; h.lastChild.textContent = '不換，照舊做生意'; h.lastChild.onclick = () => end(null);
  }
  function open() { bargain(open2); }
  function open2() {
    const m = M(), N = m.night; inRun = false; stage(() => new Sim(m.L, S.map, N, view, m.carts, m.cards, S.perks, me(), { met: m.met, deals: m.deals, keep: keeps(), guest: meets(S.tale[S.map], N), special: N > 0 && N !== 9 && N < 10 && !meets(S.tale[S.map], N) && Math.random() < .42 ? Math.random() < .5 || N < 2 ? 'cat' : 'cop' : '', bless: S.lost >= 2 }), nightName(S.map, N), m.deals || []);
    S.tried[me()] = (S.tried[me()] || 0) + 1; if (sim.bless) { S.lost = 0; shout('土地公看不下去了', '今晚多幫你備了菜', 3); } showBrief(S.map, N);
  }
  // 換到打鬼畫面：正式的夜、通宵場、序章都走這裡
  function stage(make, title, deals) {
    mode = 'play'; show('hud'); W = innerWidth; H = innerHeight; cam.s = Math.min(W, H) / 600; view = measure(); fx = []; endT = 0; drag = null; for (const k in hc) delete hc[k]; sim = make(); shoutT = 0; shoutQ = []; $('shout').hidden = true; resize(); sim.ptr.on = false; $('gl').style.cursor = 'none'; SND.song(sim.map); strip($('have'), sim.cards); chips($('deals'), deals); $('bossbar').hidden = true; bossCard = 0; talking = false;
    $('mon').hidden = inRun || sim.pro; $('pau').textContent = sim.pro ? '跳過' : '暫停'; $('ngt').textContent = title; $('cardn').textContent = title; $('cardt').hidden = false; $('cardt').textContent = sim.def.tip; $('card').hidden = true;
    const sk = $('sk'); sk.textContent = ''; for (const [k, n, key] of [['cracker', '鞭炮', 1], ['bell', '搖鈴', 2]]) if (sim.st[k]) { const b = el('button'); b.id = 'sk_' + k; b.title = `按 ${key}`; b.append(ART.iconCanvas(k, 38), n, el('i')); b.onpointerdown = e => { e.preventDefault(); if (live() && !reading) sim.skill(k) || SND.play('no'); }; sk.append(b); }
    if (sim.hero === 'xian') { const b = el('button'); b.id = 'sk_dragon'; b.title = '按空白鍵'; b.append(ART.iconCanvas('dragon', 38), '放龍', el('i')); b.onpointerdown = e => { e.preventDefault(); if (live() && !reading) sim.summon() || SND.play('no'); }; sk.append(b); }
  }

  // ───── 序章：生意最好的那一晚
  function prologue() {
    inRun = false; const L = { rice_d: 6, rice_s: 3, rice_r: 3, tb_h: 6, granny: 2 }; for (const p of ['sa', 'tea', 'cu', 'st', 'ic', 'sq']) { L[p + '_u'] = 1; L[p + '_n'] = 2; L[p + (p === 'ic' ? '_t' : '_d')] = 5; }
    const h = S.hero; S.hero = 'ama'; stage(() => new Sim(L, 0, 8, view, {}, { scooter: 5, rain: 4, lion: 4 }, {}, 'ama', { def: { m: 0, i: 8, n: 7000, t: 34, hp: 8, gates: 6, mix: [.16, .05, .05, 0], king: 0, sp: 0, big: 1, val: 1, rule: '', flip: false, tip: '', grab: 0 }, pro: true, picks: 0, bossAt: .47, run: true }), '廟埕夜市', []); S.hero = h; shout('生意最好的那一晚', W < 700 ? '手指按著移動，把飯撒到鬼身上' : '移動滑鼠，把飯撒到鬼身上', 4.5);
  }
  function proEnd() { if (mode !== 'play') return; S.seen.intro = 1; save(); mode = 'intro'; paused = false; $('gl').style.cursor = ''; document.body.classList.remove('duel', 'calm'); show('intro'); SND.song('calm'); }
  $('inbtn').onclick = () => { if (S.runs) shop(true); else open(); };

  // ───── 通宵場
  const runTitle = r => `第 ${r.r + 1} 關`, runOK = () => S.all || S.maps.some(m => m && m.done) || !!S.run;
  let pickLv = 0; function runHome() {
    inRun = false; if (mode !== 'shop') shop(true); $('map').hidden = true; $('runs').hidden = false; const ok = runOK(), R = S.run, top = S.all ? 10 : S.lv, box = $('lvs'); pickLv = R ? R.lv : Math.min(pickLv || top, top); box.textContent = '';
    for (let i = 1; i <= 10; i++) { const b = el('button', (i === pickLv ? 'sel' : '') + (i < S.lv ? ' done' : ''), String(i)); b.disabled = i > top || !!R || !ok; b.setAttribute('aria-label', `第 ${i} 炷香`); b.onclick = () => { pickLv = i; SND.play('buy'); runHome(); }; box.append(b); }
    const ul = $('lvd'); ul.textContent = ''; for (let i = 0; i < pickLv; i++) ul.append(el('li', '', Run.LEVELS[i])); $('runbest').textContent = !ok ? '打贏廟埕的鬼王，就能進通宵場。' : R ? `進行中：${HEROES[R.hero].name}，${runTitle(R)}，供桌剩 ${Math.round(R.hp * 100)}%。` : S.best[pickLv] ? `這炷香最遠到第 ${Math.min(12, S.best[pickLv])} 關${S.lv > pickLv ? '，已過關' : ''}。` : '這炷香還沒點過。';
    $('runhero').hidden = !!R || !ok; $('runhero').textContent = `上場：${HEROES[S.hero].name}（換人）`; $('rungo').hidden = !ok; $('rungo').textContent = R ? '繼續這一局' : '點香開始'; $('rundrop').hidden = !R; $('rundrop').textContent = '放棄這一局'; delete $('rundrop').dataset.ok;
  }
  $('runhero').onclick = () => { $('runs').hidden = true; deal('誰去通宵？', HK.filter(got).map(k => heroCard(k, () => { S.hero = k; S.trial = null; save(); $('pick').hidden = true; heroUI(); runHome(); })), false); $('cards').classList.add('six'); };
  $('runx').onclick = () => { $('runs').hidden = true; };
  $('rundrop').onclick = e => { const b = e.currentTarget; if (b.dataset.ok) { S.run = null; save(); runHome(); } else { b.dataset.ok = 1; b.textContent = '確定放棄？'; } };
  $('rungo').onclick = () => { SND.start(); if (S.run) { runNext(); return; } S.run = Run.start(pickLv, S.hero); S.run.owe = ['card']; save(); runNext(); };
  const runFoot = (t, f) => { const h = $('pickh2'); h.hidden = false; h.firstChild.textContent = t; h.lastChild.textContent = f ? f[0] : '先收攤，下次再繼續'; h.lastChild.onclick = f ? f[1] : () => { $('pick').hidden = true; h.hidden = true; inRun = false; shop(true); }; };
  // 先領完獎勵，再選下一站，然後開打
  function runNext() {
    const R = S.run; inRun = true; $('runs').hidden = true; const info = `${runTitle(R)}（共 12 關）　供桌剩 ${Math.round(R.hp * 100)}%`, close = () => { $('pick').hidden = true; $('pickh2').hidden = true; };
    if (R.owe.length) {
      const t = R.owe[0], done = () => { R.owe.shift(); R.offer = null; save(); close(); strip($('have2'), R.cards); chips($('deals2'), R.deals); runNext(); }; if (!R.offer) { R.offer = t === 'deal' ? Run.deals(R) : Run.rewards(R, t); save(); } if (!R.offer.length) { done(); return; }
      if (t === 'deal') { deal('鬼王走了，有個鬼想跟你談筆交易', R.offer.map(k => { const d = DEALS[k], b = el('button', 'cd dc'); b.append(ART.iconCanvas(d.icon, 64), el('b', '', d.name), el('span', 'up', d.up), el('span', 'dn', d.dn)); b.onclick = () => { Run.takeDeal(R, k); SND.play('win'); done(); }; return b; }), false); runFoot(info, ['不換，照舊做生意', () => { SND.play('buy'); done(); }]); return; }
      deal(R.r || R.fed ? `過關獎勵：${Run.TYPE[t].name}` : '先選一個絕活再出門', R.offer.map(o => o.card ? cardOf(o.card, R.cards, () => { Run.grant(R, o); SND.play('buy'); done(); }) : (() => { const b = el('button', 'cd t1'); b.append(ART.iconCanvas(o.icon, 64), el('b', '', o.name), el('span', '', o.d)); b.onclick = () => { Run.grant(R, o); SND.play('buy'); done(); }; return b; })()), false); runFoot(info); return;
    }
    if (!Run.isBoss(R.r) && !R.stop) {
      if (!R.stops) { R.stops = Run.stops(R); save(); }
      deal('下一站去哪？', R.stops.map(q => { const T0 = Run.TYPE[q.type], b = el('button', 'cd st' + (q.big ? ' big' : '')); b.style.background = `linear-gradient(170deg,rgb(${ART.THEME[q.m].near.map(v => v * .8 | 0)}),rgb(${ART.THEME[q.m].far}))`; b.append(ART.iconCanvas(q.m ? 'g' + [0, 6, 7, 8, 9][q.m] : 'g0', 64), el('b', '', MAPS[q.m].name), el('span', '', ['沒有特別的規矩', '會漲潮，半邊淹水', '起大霧，看不遠', '鬼門會轉', q.flip ? '反過來，鬼從中間往外逃' : '有牛頭，又大又壯'][q.m])); const g = el('div', 'rw'); g.append(ART.iconCanvas(T0.icon, 34), el('span', '', `過關拿：${T0.name}${q.big ? ' ×2' : ''}`)); b.append(g); if (q.big) b.append(el('i', '', '大場：鬼多四成半')); b.onclick = () => { R.stop = q; R.stops = null; save(); SND.play('gate'); close(); runNext(); }; return b; }), false); runFoot(info); return;
    }
    const D = Run.def(R), o = Run.opts(R); stage(() => new Sim(Run.levels(R), D.m, D.big ? 9 : Math.min(8, R.r), view, {}, R.cards, {}, R.hero, o), `${runTitle(R)}　${MAPS[D.m].short}`, R.deals); showBrief(D.m, R.r, D, `${runTitle(R)}　${MAPS[D.m].short}`);
  }
  function runFinish(quit) {
    const R = S.run, s = sim, win = s.over === 'win'; $('gl').style.cursor = ''; document.body.classList.remove('duel', 'calm'); S.fed += s.fed; S.runs++; S.secs += Math.max(0, s.t); if (quit) { inRun = false; save(); shop(true); return; }
    S.best[R.lv] = Math.max(S.best[R.lv] || 0, R.r + (win ? 2 : 1)); if (win && !Run.pass(R, s)) { save(); mode = 'shop'; show('shop'); shopRun(R); runNext(); return; } if (!win) { R.fed += s.fed; R.secs += s.t; }
    const up = win && R.lv === S.lv && S.lv < 10; if (win) { S.wins++; S.lv = Math.max(S.lv, Math.min(10, R.lv + 1)); if (R.lv === 10) S.lv = 11; } S.run = null; inRun = false; save(); shop(true); SND.song('calm'); runDone = true; $('end').hidden = false;
    $('endh').textContent = win ? '撐到天亮了' : `倒在第 ${R.r + 1} 關`; $('endn').textContent = short(R.fed) + ' 隻'; $('endt').textContent = `${HEROES[R.hero].name}，第 ${R.lv} 炷香，營業 ${Math.floor(R.secs / 60)} 分 ${Math.round(R.secs % 60)} 秒。這一局餵飽`; $('endp').textContent = win ? up ? `解鎖第 ${S.lv} 炷香：${Run.LEVELS[S.lv - 1]}。廟口多掛了一盞燈籠。` : '廟口的燈籠都亮著。' : R.deals.length ? `帶著${R.deals.map(k => DEALS[k].name).join('、')}上路。下一局會拿到完全不一樣的東西。` : '下一局會拿到完全不一樣的東西。'; $('more').textContent = win ? '看看夜市' : '再來一局';
  }
  let runDone = false; const shopRun = R => { strip($('have2'), R.cards); chips($('deals2'), R.deals); };
  let last = null;
  function finish(quit) {
    if (sim.pro) { proEnd(); return; } if (inRun) { runFinish(quit); return; }
    const s = sim, m = M(), win = s.over === 'win', earn = Math.floor(s.earned); m.money += earn; S.fed += s.fed; S.runs++; S.secs += Math.max(0, s.t); last = { win, earn, fed: s.fed, quit }; $('gl').style.cursor = '';
    S.lost = win ? 0 : quit ? S.lost : S.lost + 1; if (S.trial) { S.tryn[S.trial] = 1; S.trial = null; } let clear = false; if (S.cats >= 3) S.catin = true; if (win) { m.night++; m.cards = s.cards; if (m.night === 10 && !m.done) { m.done = clear = true; S.owed = Math.min(5, S.owed + 1); if (S.map < 4 && !S.maps[S.map + 1]) S.maps.push(null); } } save(); shop(clear); if (clear) mapEnd();
  }
  function mapEnd() {
    const n = MAPS[S.map + 1], miss = S.tale.filter(x => x < 3).length; SND.song('calm'); runDone = false; $('end').hidden = false; $('endh').textContent = n ? `${MAPS[S.map].name}打烊` : '天亮了'; $('endn').textContent = short(S.fed) + ' 隻'; $('endt').textContent = n ? '天亮了，滿地都是空碗。到今天為止，你一共餵飽' : miss ? '餓鬼大王吃完那五碗飯，幫你把凳子一張一張疊好才走。你一共餵飽' : '鬼門關上以前，有五個人回頭對你揮手。阿嬤在供桌旁邊，多擺了一副碗筷。你一共餵飽';
    $('endp').textContent = n ? `學一個家傳本事，帶著它去${n.name}重新擺攤。${n.desc}` : miss ? `還有 ${miss} 個人，沒吃到想吃的那一碗。回去每張地圖加開，他們還在等。` : `開市 ${S.runs} 次，營業 ${Math.round(S.secs / 60)} 分鐘。謝謝你把每個人都餵飽。`; $('more').textContent = '選家傳本事';
  }
  // 家傳本事：欠幾個就連續選幾個
  function perks(then) {
    const left = Object.keys(PERKS).filter(k => !S.perks[k]); if (S.owed <= 0 || !left.length) { S.owed = 0; $('pick').hidden = true; then(); return; }
    deal(S.owed > 1 ? `選一個家傳本事（還有 ${S.owed} 個）` : '選一個家傳本事', left.sort(() => Math.random() - .5).slice(0, 3).map(k => { const p = PERKS[k], b = el('button', 'cd t2'); b.append(ART.iconCanvas(p.icon, 64), el('b', '', p.name), el('span', '', p.d), el('i', '', '永久')); b.onclick = () => { S.perks[k] = 1; S.owed--; SND.play('buy'); save(); perks(then); }; return b; }), false);
  }
  function travel(i, again) { S.map = i; const o = S.maps[i]; if (!o || again || (!o.night && Object.keys(o.L).length === 1)) { const d = S.maps[i] && S.maps[i].done; S.maps[i] = { ...newMap(i), done: !!d }; } last = null; sel = null; save(); const m = M(); shop(S.perks.first && !m.night && !Object.keys(m.cards).length); if (S.perks.first && !m.night && !Object.keys(m.cards).length) deal('開門紅：先選一個絕活', offer({}).map(k => cardOf(k, {}, () => { m.cards[k] = 1; $('pick').hidden = true; SND.play('buy'); save(); shop(); })), false); }

  // ───── 角色
  const cleared = () => S.maps.filter(x => x && x.done).length, got = k => S.all || ({ ama: 1, rider: S.maps.some(x => x && (x.done || x.night >= 5)), priest: cleared() >= 1, chef: cleared() >= 2, cat: S.catin, xian: cleared() >= 3 })[k];
  const setHero = (k, trial) => { if (trial) S.trial = k; else { S.hero = k; S.trial = null; } save(); $('pick').hidden = true; SND.play('buy'); shop(true); };
  function heroCard(k, cb, foot) {
    const h = HEROES[k], ok = got(k), tr = !ok && !S.tryn[k], hide = !ok && k === 'cat', b = el('button', 'cd row' + (k === me() ? ' t2' : '') + (ok ? '' : ' off')), pw = el('div', 'pips'); for (let i = 0; i < 6; i++) pw.append(el('i', i < h.lv ? 'on' : '')); b.append(ART.iconCanvas(hide ? 'granny' : h.icon, 64), el('b', '', hide ? '？？？' : h.name), pw, el('span', '', ok || tr && !hide ? h.d : `解鎖：${hide ? '對路過的客人好一點' : h.need}`));
    b.append(el('i', '', foot || (ok ? k === me() ? '現在上場' : '換他上場' : k === S.trial ? '今晚試玩' : tr && !hide ? `試玩一夜（解鎖：${h.need}）` : '還沒解鎖'))); if (hide) b.querySelector('canvas').style.filter = 'brightness(0) opacity(.35)'; b.disabled = !ok && (!tr || hide); b.onclick = cb || (() => setHero(k, !ok)); return b;
  }
  function heroes() { deal('今晚誰顧攤？', HK.map(k => heroCard(k)), false); $('cards').classList.add('six'); }
  // 有新角色解鎖就介紹；舊存檔第一次進來先對一次帳
  function announce() {
    if (!S.known) { S.known = HK.filter(k => got(k) && k !== 'xian'); if (!got(S.hero)) S.hero = 'ama'; save(); if (S.runs > 3) { $('hih').textContent = '角色改成慢慢解鎖'; $('hip').textContent = `從阿嬤開始，一位比一位強，最後是鬼仙。你已經解鎖 ${S.known.length} 位，還沒解鎖的每位可以先試玩一夜。攤車也會自己開了，你專心玩角色就好。`; $('hi').hidden = false; } return; }
    const k = HK.find(q => got(q) && !S.known.includes(q)); if (!k) return; S.known.push(k); save(); const h = HEROES[k]; SND.play('win'); deal(`新角色解鎖：${h.name}`, [heroCard(k, () => setHero(k), '馬上換他'), heroCard(me(), () => { $('pick').hidden = true; }, `先用${HEROES[me()].name}`)], false); $('cards').classList.add('two');
  }
  $('tohero').onclick = () => heroes();
  const heroUI = () => { const h = HEROES[me()], b = $('tohero'); b.textContent = ''; b.append(ART.iconCanvas(h.icon, 34), el('span', '', h.name + (S.trial ? '（試玩）' : ''))); };

  // ───── 街：收攤後看到的夜市，點哪裡就升級哪裡
  let sel = null, spotsNow = [], stz = 1, stw = 0, sth = 0, stT = 0, popT = 0; const lv = n => M().L[n.id] || 0, can = n => M().money >= costOf(n.id, lv(n), S.map), isOpen = n => openN(n, M().L);
  const ready = q => q.nodes.some(k => { const n = NODE[k]; return isOpen(n) && lv(n) < n.max && can(n); });
  function layout() {
    const w = $('tree').clientWidth, h = $('tree').clientHeight; if (!w || !h) return; spotsNow = STREET.spots(S.map); stz = Math.max(h / STREET.H0, w / STREET.W0, W < 700 ? .58 : 0); stw = Math.round(STREET.W0 * stz); sth = h; const c = $('stcv'), d = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w * d); c.height = Math.round(h * d); c.style.width = w + 'px'; c.style.height = h + 'px'; $('pan').style.width = stw + 'px';
    const pan = $('pan'); pan.textContent = ''; for (const q of spotsNow) { const b = el('button', 'sp'); b.dataset.id = q.id; b.style.left = q.x * stz + 'px'; b.style.top = Math.min(sth - (STREET.H0 - STREET.G0 - 54) * stz, sth - 54) + 'px'; b.style.width = Math.max(76, 150 * stz) + 'px'; b.append(el('b', '', q.name), el('span')); b.onclick = () => { if (moved) return; choose1(q.id); }; pan.append(b); } marks();
  }
  function marks() { for (const b of $('pan').children) { const q = spotsNow.find(x => x.id === b.dataset.id), n = q.nodes.reduce((a, k) => a + (M().L[k] || 0), 0), shut = q.open && !M().L[q.open]; b.className = 'sp' + (sel === q.id ? ' sel' : '') + (ready(q) ? ' can' : '') + (shut ? ' shut' : ''); b.lastChild.textContent = shut ? `開張 ${short(costOf(q.open, 0, S.map))}` : n ? `${n} 級` : '還沒升級'; } }
  function choose1(id, quiet) { sel = id; if (!quiet) SND.play('page'); const q = spotsNow.find(x => x.id === id), t = $('tree'); if (q) t.scrollTo({ left: q.x * stz - t.clientWidth / 2, behavior: quiet ? 'auto' : 'smooth' }); paint(); }
  function paint() {
    $('cash').textContent = short(M().money); $('go').textContent = `開市：${nightName(S.map, M().night)}`; marks(); const q = spotsNow.find(x => x.id === sel), box = $('nodes'), old = box.dataset.id === sel ? box.scrollLeft : 0; box.dataset.id = sel; box.textContent = ''; if (!q) return;
    for (const k of q.nodes) { const n = NODE[k], L = lv(n), op = isOpen(n), full = L >= n.max, ok = op && !full && can(n), b = el('button', 'nc' + (!op ? ' lock' : full ? ' full' : ok ? ' can' : '')), t = el('div'); const ic = q.id === 'rice' && n.icon === 'rice' && me() !== 'ama' ? HEROES[me()].icon : n.icon; t.append(el('b', '', n.name), el('small', '', op ? n.max > 1 ? `${L} / ${n.max}` : full ? '有了' : '' : '')); b.append(ART.iconCanvas(ic, 38), t, el('span', '', op ? n.d : `先買${NODE[n.p].name}`), el('i', '', !op ? '' : full ? '滿級' : short(costOf(k, L, S.map)))); b.disabled = !op || full; b.onclick = () => buy(k); box.append(b); } box.scrollLeft = old;
  }
  function buy(id) { const n = NODE[id], L = lv(n); if (!isOpen(n) || L >= n.max) return; if (!can(n)) { SND.play('no'); return; } M().money -= costOf(id, L, S.map); M().L[id] = L + 1; SND.play(/_u$|_n$/.test(id) ? 'win' : 'buy'); popT = 1; save(); paint(); }
  function street(t) {
    if (!$('map').hidden || !$('runs').hidden && W < 700 || t - stT < 30 || document.hidden) return; stT = t; const c = $('stcv'), x = c.getContext('2d'), d = c.width / Math.max(1, $('tree').clientWidth), ox = -$('tree').scrollLeft * d; c.style.transform = `translateX(${$('tree').scrollLeft}px)`; const z = stz * d, oy = c.height - STREET.H0 * z; x.fillStyle = '#0d2a2d'; x.fillRect(0, 0, c.width, c.height); STREET.draw(x, c.width, c.height, z, Math.round(ox), Math.round(oy), { map: S.map, L: M().L, sel, hero: S.trial || S.hero, tale: S.tale, fed: S.fed, cats: S.cats, lit: Math.min(10, S.lv - 1), spots: spotsNow }, T);
  }

  // ───── 地圖
  function mapView() {
    $('map').hidden = false; const m = $('maps'); m.textContent = ''; const have = Object.keys(S.perks); $('perk').textContent = have.length ? `家傳本事：${have.map(k => PERKS[k].name).join('、')}` : '通關一張地圖，就能學一個帶著走的家傳本事。';
    { const f = $('found'); f.textContent = ''; const n = RX.filter(x => S.found[x.id]).length, pub = RX.filter(x => x.a !== '@cat' || got('cat')); $('foundh').textContent = `絕活反應：發現 ${n} / ${pub.length}`; for (const x of pub) f.append(el('span', S.found[x.id] ? 'on' : '', S.found[x.id] ? `${x.name}：${x.a[0] === '@' ? HEROES[x.a.slice(1)].name : CARDS[x.a].name}＋${CARDS[x.b].name}` : '？？？')); }
    { const f = $('folks'); f.textContent = ''; $('folksh').textContent = `路過的人：送走 ${S.tale.filter(x => x > 2).length} / 5`; TALES.forEach((t, i) => { const st = S.tale[i], d = el('div', st > 2 ? 'on' : ''), c = ART.iconCanvas(st > 2 ? 'k_' + t.id : 't' + i, 52); if (!st) c.style.filter = 'brightness(0) opacity(.35)'; const q = el('div'); q.append(el('b', '', st ? t.name : '還沒遇到'), el('span', '', st > 2 ? `${t.item}：${t.eff}` : st ? `還在${MAPS[i].short}等` : MAPS[i].short)); d.append(c, q); f.append(d); }); }
    MAPS.forEach((c, i) => {
      const o = S.maps[i], lock = o === undefined, H = ART.THEME[i], a = el('article', lock ? 'lock' : ''), t = el('div'), q = el('div', 'act'); a.style.background = `linear-gradient(100deg,rgb(${H.near.map(v => v * .72 | 0)}),rgb(${H.far}))`;
      t.append(el('h3', '', c.name), el('p', '', lock ? `先通關${MAPS[i - 1].name}` : c.desc), el('p', 'st', lock ? '' : (o && o.done ? '已通關　' : '') + (o ? o.night > 9 ? `加開第 ${o.night - 9} 夜` : `第${CN[o.night]}夜` : '還沒開始'))); a.append(ART.iconCanvas('g5' + i, 76), t, q);
      if (!lock) { const b = el('button', 'btn', i === S.map ? '繼續擺攤' : '去這裡'); b.onclick = () => { if (i === S.map) shop(); else travel(i); }; q.append(b); if (o && o.done && o.night) { const z = el('button', 'btn dim', '從頭再來'); z.onclick = () => { if (z.dataset.ok) travel(i, true); else { z.dataset.ok = 1; z.textContent = '確定重來？'; } }; q.append(z); } } m.append(a);
    });
  }
  if (window.ResizeObserver) { let h0 = 0; new ResizeObserver(() => { const t = $('tree'); if (mode !== 'shop' || !t.clientHeight || t.clientHeight === h0) return; h0 = t.clientHeight; const x = t.scrollLeft / Math.max(1, stw); layout(); t.scrollLeft = x * stw; }).observe($('tree')); }
  $('torun').onclick = runHome; $('tointro').onclick = () => { SND.start(); prologue(); }; $('tomap').onclick = mapView; $('mapx').onclick = () => { $('map').hidden = true; };

  function shop(quiet) {
    mode = 'shop'; show('shop'); document.body.classList.remove('duel', 'calm'); $('bossbar').hidden = true; SND.heat(0); if (typeof SND.now !== 'number' || SND.now !== S.map) SND.place(S.map); const r = $('res'), l = last, m = M(); strip($('have2'), m.cards); chips($('deals2'), m.deals || []); heroUI(); $('shopt').textContent = !l ? MAPS[S.map].name : l.quit ? '提早收攤' : l.win ? '全部餵飽' : '供桌被吃光';
    inRun = false; const far = m.night < 9 ? `離${MAPS[S.map].boss}來還有 ${9 - m.night} 夜。` : m.night === 9 ? `${MAPS[S.map].boss}今晚就來。` : ''; r.textContent = !l ? m.night ? `${nightName(S.map, m.night)}會來 ${fmt(nightDef(S.map, m.night).n)} 隻。${far}` : MAPS[S.map].desc : `餵飽 ${fmt(l.fed)} 隻，賺 ${short(l.earn)} 金紙。${l.win ? '' : '金紙照拿，今晚選的絕活要重選。'}${l.win ? far : ''}`;
    layout(); { const q = spotsNow.find(x => x.id === sel); if (!q || !ready(q)) { let b = null, bc = 1e18; for (const x of spotsNow) for (const k of x.nodes) { const n = NODE[k]; if (isOpen(n) && lv(n) < n.max && can(n)) { const c = costOf(k, lv(n), S.map); if (c < bc) { bc = c; b = x.id; } } } sel = b || (q ? sel : 'rice'); } } choose1(sel, true); $('torun').hidden = !runOK(); if (!quiet) announce();
  }
  function welcome() { if (!gift) { if (S.owed > 0) perks(shop); return; } const n = gift; gift = null; $('hih').textContent = '夜市整頓好了'; $('hip').textContent = `每張地圖現在都從頭擺攤。你通關過 ${n} 張地圖，都算數，先補你 ${n} 個家傳本事，再從${MAPS[S.map].name}第一夜開始。`; $('hi').hidden = false; }
  $('hib').onclick = () => { $('hi').hidden = true; save(); if (S.owed > 0) perks(() => travel(S.map, true)); };

  // ───── 操作
  // 阿嬤、小哥、貓、鬼仙跟著游標；道士、總舖師按住出手；鬼仙集滿按一下放龍
  let drag = null, moved = false; const cv = $('gl'), live = () => mode === 'play' && !paused && !choosing && !talking && sim;
  const aim = e => { const up = e.pointerType === 'mouse' || me() === 'priest' || me() === 'chef' ? 0 : 46; sim.ptr.x = (e.clientX - cam.x) / cam.s; sim.ptr.y = (e.clientY - cam.y - up) / cam.s; sim.ptr.on = true; };
  cv.addEventListener('pointerdown', e => { if (reading) { startNight(); return; } if (!live() || drag) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { } drag = { id: e.pointerId }; if (e.pointerType !== 'mouse') { const b = sim.hero === 'rider' ? sim.bike : sim.hero === 'xian' ? sim.dragon || sim.xi : null; aim(e); if (b && sim.hero === 'rider') b.hx = null; } else aim(e); sim.hold = true; if (sim.hero === 'xian') sim.summon(); });
  // 游標跟整個視窗，不只畫布：滑到按鈕上、滑出邊界都不算放手，角色停在最後的位置（出界就貼著邊）
  let lastM = null; const inside = e => ({ clientX: Math.max(4, Math.min(W - 4, e.clientX)), clientY: Math.max(4, Math.min(H - 4, e.clientY)), pointerType: e.pointerType || 'mouse' }), resync = () => { if (lastM && sim) aim(lastM); };
  const track = e => { const t = e.pointerType || 'mouse'; if (t === 'mouse') lastM = inside(e); if (!live() || (drag && e.pointerId != null && e.pointerId !== drag.id) || (t !== 'mouse' && !drag)) return; if (sim.hero === 'priest' && drag && e.getCoalescedEvents) for (const q of e.getCoalescedEvents()) { aim(inside(q)); sim.pen(sim.ptr.x, sim.ptr.y); } aim(inside(e)); if (t === 'mouse') cv.style.cursor = 'none'; };
  addEventListener('pointermove', track); document.documentElement.addEventListener('mouseleave', track);
  const up = e => { if (!drag || e.pointerId !== drag.id) return; drag = null; if (sim) { sim.hold = false; sim.lift(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  { const t = $('tree'); let g = null; t.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse') g = [e.clientX, t.scrollLeft]; }); addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g[0]; if (Math.abs(dx) > 8) moved = true; if (moved) t.scrollLeft = g[1] - dx; }); const off = () => { g = null; }; addEventListener('pointerup', off); addEventListener('pointercancel', off); t.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); t.scrollLeft += e.deltaY; } }, { passive: false }); }
  { let n = 0, t0 = 0; document.querySelector('.board').addEventListener('click', () => { const t = performance.now(); n = t - t0 < 700 ? n + 1 : 1; t0 = t; if (n === 7) { S.all = !S.all; save(); $('sub').textContent = S.all ? '測試模式：角色全部解鎖' : '餵飽一萬個餓鬼'; SND.start(); } }); }
  // 搬進度：整份存檔壓成一串文字，複製成連結或進度碼
  const pack = async o => { const b = new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let t = ''; for (const x of b) t += String.fromCharCode(x); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unpack = async t => { const q = t.trim().replace(/^[^]*#s=/, '').replace(/\s/g, ''), b = Uint8Array.from(atob(q.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), o = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()); if (!o || o.v !== 1 || !Array.isArray(o.maps)) throw 0; return o; };
  const where = o => { const m = o.maps[o.map] || {}; return `${MAPS[o.map].name}第 ${(m.night || 0) + 1} 夜，餵飽 ${short(o.fed || 0)} 隻`; };
  function xfer(o) {
    const h = $('xfh'), p = $('xfp'), t = $('xft'), a = $('xfa'), b = $('xfb'); $('xfer').hidden = false; $('xfx').hidden = false; t.value = ''; b.hidden = false;
    if (o) { h.textContent = '收到一份進度'; p.textContent = `這份進度在${where(o)}。${S.runs ? `這台現在在${where(S)}，放進來會蓋掉。` : ''}`; t.hidden = true; a.textContent = '放進這台'; b.hidden = true; a.onclick = () => { S = load(o); save(); history.replaceState(null, '', location.pathname); location.reload(); }; return; }
    h.textContent = '搬進度'; p.textContent = '在舊的那台按「複製進度碼」，傳給自己。在新的這台把整串貼進來，再按「放進這台」。'; t.hidden = false; a.textContent = '複製進度碼'; b.textContent = '放進這台';
    a.onclick = async () => { const c = `${/github\.io$/.test(location.hostname) ? location.origin + location.pathname : ''}#s=${await pack(S)}`; try { await navigator.clipboard.writeText(c); a.textContent = '複製好了，貼到 LINE 傳給自己'; } catch { t.value = c; t.select(); p.textContent = '沒辦法自動複製，請長按下面這串，全選後複製。'; } };
    b.onclick = async () => { try { xfer(await unpack(t.value)); } catch { p.textContent = '這串看起來不完整，請從頭到尾整串複製再貼一次。'; SND.play('no'); } };
  }
  $('toxfer').onclick = () => xfer(); $('xfx').onclick = () => { $('xfer').hidden = true; if (location.hash) history.replaceState(null, '', location.pathname); };
  if (/^#s=/.test(location.hash)) unpack(location.hash).then(xfer).catch(() => { });
  if ('serviceWorker' in navigator && /github\.io$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
  const pause = b => { if (mode !== 'play' || choosing || talking || reading || (b && sim.over)) return; paused = b; $('pause').hidden = !b; $('sure').hidden = true; SND.hush(b); if (!b) resync(); };
  const lab = () => { $('tmus').textContent = '音樂：' + (S.music ? '開' : '關'); $('tsfx').textContent = '音效：' + (S.sfx ? '開' : '關'); }; lab();
  const tog = (k, id) => $(id).onclick = () => { S[k] = !S[k]; SND.on[k] = S[k]; SND.apply(); lab(); save(); }; tog('music', 'tmus'); tog('sfx', 'tsfx');
  $('start').onclick = () => { SND.start(); if (S.runs) { last = null; shop(!!gift || S.owed > 0); welcome(); } else if (!S.seen.intro) prologue(); else open(); }; $('go').onclick = () => { SND.start(); open(); };
  $('pau').onclick = () => { if (sim && sim.pro) proEnd(); else pause(true); }; $('resume').onclick = () => pause(false); $('quit').onclick = () => { pause(false); finish(true); }; 
  $('wipe').onclick = () => { $('sure').hidden = false; }; $('wipe2').onclick = () => { const { music, sfx } = S; S = { ...fresh(), music, sfx }; inRun = false; sel = null; last = null; save(); pause(false); open(); };
  $('more').onclick = () => { $('end').hidden = true; SND.place(S.map); if (runDone) { runDone = false; if ($('more').textContent === '再來一局') runHome(); return; } perks(() => { if (S.map < 4) travel(S.map + 1); else { shop(); mapView(); } }); }; $('copy').onclick = async () => { const t = `我在《鬼門夜市》餵飽了 ${fmt(S.fed)} 個餓鬼，通關 ${S.maps.filter(m => m && m.done).length} 張地圖。換你來擺攤！`; try { await navigator.clipboard.writeText(t); $('copy').textContent = '複製好了'; } catch { $('endp').textContent = t; } };
  addEventListener('keydown', e => { if (talking) { if ((e.key === 'Enter' || e.key === ' ') && sayQ) { e.preventDefault(); if (!e.repeat) sayQ(); } return; } if (reading) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); startNight(); } return; } if (mode !== 'play' || e.repeat) return; if (choosing) { const c = sim.choice && sim.choice[+e.key - 1]; if (c) take(c); return; } if (e.key === 'Escape' || e.key === 'p') { if (sim.pro) proEnd(); else pause(!paused); } else if (!paused && e.key === '1') sim.skill('cracker'); else if (!paused && e.key === '2') sim.skill('bell'); else if (!paused && (e.key === ' ' || e.key === '3')) { e.preventDefault(); sim.summon(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play' && !talking && !choosing && !reading && !sim.pro) pause(true); else SND.hush(true); } else if (!paused) SND.hush(false); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 80); });

  // ───── 開機：等招牌字型，最多等兩秒半
  async function boot(d) {
    if (d && d.v === 1) S = load(d); if (!gl) return; const text = '鬼門普渡香腸珍奶'; try { await Promise.race([document.fonts.load("900 30px 'Chiron GoRound TC'", text), new Promise(r => setTimeout(r, 2500))]); } catch { }
    glInit(); resize(); demo(); if (S.runs) { $('start').textContent = `繼續：${nightName(S.map, M().night)}`; } requestAnimationFrame(frame);
  }
  window.__g = { say, meet, prologue, runHome, runNext, proEnd, get talking() { return talking; }, get sim() { return sim; }, get S() { return S; }, set S(v) { S = v; }, open, shop, finish, load, travel, step(n) { for (let i = 0; i < n; i++) { sim.step(1 / 60); } } };
  const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => S); if (hot && hot.ready) hot.ready(boot); else boot(hot && hot.data);
}
