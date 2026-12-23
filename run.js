// 通宵場：一局十二關，從零開始，邊走邊挑，死了重來
(function (g) {
  const { MAPS, NODE, CARDS, offer, DEALS, dealOffer, dealTake } = g.GAME, pickOf = a => a[Math.random() * a.length | 0], shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const N = [70, 130, 210, 500, 340, 500, 720, 700, 900, 1200, 1700, 900], T = [18, 22, 24, 16, 26, 28, 30, 16, 32, 34, 36, 16], GT = [1, 2, 2, 4, 3, 3, 4, 5, 4, 5, 6, 6], BOSS = [3, 7, 11], ROUNDS = 12;
  const HP = [2.6, 4.4, 7.6, 10, 15, 22, 29, 30, 33, 38, 43, 50];
  const LEVELS = ['基本規矩', '鬼多兩成', '撲你的鬼更常出現', '供桌少兩成', '王的動作快一成五', '鬼的胃口大兩成五', '過關後，供桌只補一半', '獎勵只剩兩個可以選', '被王打中，代價多一半', '王一出場就在生氣'];
  const TYPE = { stall: { name: '攤車', icon: 'cart', d: '開新攤，或升級攤車' }, hand: { name: '手藝', icon: 'rice', d: '你自己變強' }, table: { name: '家當', icon: 'table', d: '供桌、鞭炮、搖鈴' }, card: { name: '絕活', icon: 'burst', d: '多選一個絕活' } };
  const STALL = { sa: ['香腸攤', 'sausage', 'd', 'p'], tea: ['珍奶攤', 'tea', 'd', 'c'], cu: ['雞排攤', 'cutlet', 'd', 'r'], st: ['臭豆腐攤', 'stinky', 'd', 'r'], ic: ['剉冰攤', 'ice', 't', 'r'], sq: ['魷魚攤', 'squid', 'd', 'j'] };

  const isBoss = r => BOSS.includes(r), on = (run, n) => run.lv >= n;
  function start(lv, hero) { return { lv, hero, r: 0, L: { sa_u: 1, rice_d: 2 }, cards: {}, deals: [], hp: 1, fed: 0, secs: 0, bosses: [...shuf([0, 1, 2, 3]).slice(0, 2), 4], stop: { m: 0, type: 'stall', n: 1 }, stops: null, owe: [], log: [] }; }
  // 三條路：看得到地方，也看得到過關給什麼
  function stops(run) {
    const ty = shuf(Object.keys(TYPE)).slice(0, 3), ms = shuf([0, 1, 2, 3, 4]).slice(0, 3), big = run.r > 0 && Math.random() < .55 ? Math.random() * 3 | 0 : -1;
    return ty.map((type, i) => ({ type, m: ms[i], big: i === big ? 1 : 0, flip: ms[i] === 4 && Math.random() < .5 ? 1 : 0 }));
  }
  function def(run) {
    const r = run.r, b = isBoss(r), q = run.stop || {}, m = b ? run.bosses[BOSS.indexOf(r)] : q.m, M = MAPS[m], late = Math.min(1, r / 8);
    const d = { m, i: r, n: N[r], t: T[r], hp: HP[r], gates: Math.min(8, GT[r]), mix: [.1 + .12 * late, r > 1 ? .05 : 0, r > 3 ? .05 : 0, r > 4 ? .07 : 0], king: !b && r > 4 && r % 3 === 1 ? 1 : 0, sp: b || !M.sp || !r ? 0 : M.sp === 9 ? .012 + .01 * late : .1 + .1 * late, big: b ? 1 : 0, val: 1, rule: M.rule === 'flip' && !q.flip ? '' : M.rule || '', flip: !b && !!q.flip, tip: '', grab: r < 1 ? 0 : Math.max(1.6, 4.2 - .22 * r) };
    if (!b && q.big) { d.n = Math.round(d.n * 1.45); d.t *= 1.12; } if (on(run, 2)) d.n = Math.round(d.n * 1.2); if (on(run, 3)) d.grab *= .62; if (on(run, 6)) d.hp *= 1.25; d.hp *= Math.pow(1.11, run.lv - 1) * (run.hero === 'xian' ? 1.5 : 1); return d;
  }
  const opts = run => { const b = isBoss(run.r); return { def: def(run), deals: run.deals, table: run.hp, thin: on(run, 4), picks: b ? 0 : 2, bossAt: b ? .16 : 0, tele: on(run, 5) ? .85 : 1, hitk: on(run, 9) ? 1.15 : .75, ph2: on(run, 10), run: true }; };
  const levels = run => ({ ...run.L });
  // 過關獎勵，三選一
  function rewards(run, type) {
    const L = run.L, v = k => L[k] || 0, room = (k, n) => Math.min(n, NODE[k].max - v(k)), O = [], add = (icon, name, d, a) => { const o = {}; for (const k in a) { const n = room(k, a[k]); if (n > 0) o[k] = n; } if (Object.keys(o).length) O.push({ icon, name, d, add: o }); }, n = on(run, 8) ? 2 : 3;
    if (type === 'card') return offer(run.cards, run.deals.includes('one') ? 1 : 4).slice(0, n).map(k => ({ card: k }));
    if (type === 'stall') { if (run.deals.includes('solo')) type = 'hand'; else for (const p in STALL) { const [name, ic, a, b] = STALL[p]; if (!v(p + '_u')) add(ic, `開${name}`, NODE[p + '_u'].d.replace(/^開一台/, ''), { [p + '_u']: 1, [`${p}_${a}`]: 1 + (run.r >> 1) }); else { add(ic, `${name}加料`, `${name}份量 2.5 倍，${NODE[`${p}_${b}`].d}`, { [`${p}_${a}`]: 3, [`${p}_${b}`]: 1 }); if (room(p + '_n', 1) > 0) add('cart', `${name}擴大`, '攤車變大台，出餐快一倍，份量 +35%', { [p + '_n']: 1, [`${p}_${a}`]: 1 }); } } }
    if (type === 'hand') { add('rice', '料好實在', '你親手餵的份量 2.5 倍', { rice_d: 3 }); add('bowl', '手腳俐落', '你的動作快 36%，份量 +35%', { rice_s: 2, rice_d: 1 }); add('spoon', '大份量', '你餵的範圍 +26%，份量 +35%', { rice_r: 2, rice_d: 1 }); add('chili', '淋滷汁', '一份抵四份的機率 +16%，份量 +35%', { rice_c: 2, rice_d: 1 }); add('granny', '阿嬤來幫忙', '多一位阿嬤到處撒飯，份量 +35%', { granny: 1, rice_d: 1 }); }
    if (type === 'table') { add('table', '供桌加菜', '供桌多 36 道菜', { tb_h: 3 }); add('apron', '廚房補菜', '每秒多補 1 道菜，供桌多 12 道', { tb_g: 2, tb_h: 1 }); add('sign', '招牌擦亮', '所有食物份量 +36%', { tb_a: 3 }); add('cracker', v('cr_u') ? '一整串' : '放鞭炮', v('cr_u') ? '鞭炮威力 2.5 倍，冷卻更快' : NODE.cr_u.d, { cr_u: 1, cr_d: 2 }); add('bell', v('bl_u') ? '道長開嗓' : '搖鈴', v('bl_u') ? '多定住 1.2 秒，冷卻更快' : NODE.bl_u.d, { bl_u: 1, bl_t: 2 }); }
    return O.length ? shuf(O).slice(0, n) : [];
  }
  function grant(run, o) { if (o.card) run.cards[o.card] = Math.min(5, (run.cards[o.card] || 0) + 1); else for (const k in o.add) run.L[k] = Math.min(NODE[k].max, (run.L[k] || 0) + o.add[k]); }
  // 過一關：記下剩多少菜、欠幾個獎勵，走到下一關
  function pass(run, s) {
    const b = isBoss(run.r); run.fed += s.fed; run.secs += s.t; run.cards = { ...s.cards }; run.hp = Math.min(1, s.table / s.tableMax + (b ? 1 : .25) * (on(run, 7) ? .5 : 1)); run.log.push(run.stop && !b ? run.stop.m : 5);
    run.owe = b ? ['deal', 'card'] : run.stop.big ? [run.stop.type, run.stop.type] : [run.stop.type]; run.r++; run.stop = null; run.stops = null; return run.r >= ROUNDS;
  }
  const deals = run => dealOffer(run.deals, run.cards), takeDeal = (run, k) => { if (k) { run.deals.push(k); run.cards = dealTake(k, run.cards); } };
  g.GAME.Run = { ROUNDS, BOSS, LEVELS, TYPE, HP, isBoss, start, stops, def, opts, levels, rewards, grant, pass, deals, takeDeal, on, pickOf }; void DEALS; void CARDS;
})(typeof window === 'undefined' ? globalThis : window);
