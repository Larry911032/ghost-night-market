// 鬼門夜市 — 遊戲邏輯（不碰畫面，可以單獨在 Node 裡跑）
(function (g) {
  const MAX = 14000, CELL = 16, GN = 100, HALF = GN * CELL / 2;

  // 鬼的種類：hp 倍率、速度、半徑、金紙、吃掉供桌多少
  const GHOST = [
    { name: '小餓鬼', hp: 1, spd: 1, r: 10, val: 1, bite: 1 },
    { name: '飄飄', hp: .6, spd: 1.85, r: 10, val: 1, bite: 1 },
    { name: '大肚鬼', hp: 9, spd: .62, r: 20, val: 7, bite: 5 },
    { name: '一家五口', hp: 4, spd: .85, r: 16, val: 2, bite: 4 },
    { name: '撐傘鬼', hp: 2.5, spd: .95, r: 12, val: 4, bite: 2, shield: 4 },
    { name: '鬼將', hp: 160, spd: .36, r: 50, val: 260, bite: 60 },
    { name: '水鬼', hp: 2.2, spd: 1.05, r: 12, val: 3, bite: 2 },
    { name: '魔神仔', hp: 1.7, spd: .8, r: 12, val: 3, bite: 2 },
    { name: '紙紮人', hp: 2.2, spd: 1, r: 12, val: 4, bite: 2 },
    { name: '牛頭', hp: 24, spd: .72, r: 25, val: 26, bite: 14 },
  ];
  // 每夜：數量、秒數、胃口倍率、鬼門數、[飄飄, 大肚, 一家, 撐傘] 比例、鬼王數
  const NIGHTS = [
    { n: 40, t: 20, hp: 1, gates: 1, mix: [0, 0, 0, 0], king: 0, tip: '把碗移到鬼身上，白飯會自動撒出去' },
    { n: 90, t: 26, hp: 1.25, gates: 2, mix: [.15, 0, 0, 0], king: 0, tip: '攤車會自己開到鬼多的那邊，你專心餵就好' },
    { n: 180, t: 30, hp: 1.6, gates: 2, mix: [.15, .04, 0, 0], king: 0, tip: '大肚鬼來了，一隻要吃九份' },
    { n: 350, t: 34, hp: 2.4, gates: 3, mix: [.18, .05, 0, 0], king: 0, tip: '三個鬼門一起開' },
    { n: 650, t: 38, hp: 3.2, gates: 3, mix: [.18, .05, .04, 0], king: 1, tip: '鬼將先來探路，鼻子很靈' },
    { n: 1100, t: 42, hp: 6.5, gates: 4, mix: [.2, .05, .04, .06], king: 0, tip: '紙傘會擋掉前四口' },
    { n: 1900, t: 44, hp: 13, gates: 4, mix: [.2, .06, .05, .07], king: 0, tip: '快兩千隻，先顧好最近的' },
    { n: 3300, t: 47, hp: 17, gates: 5, mix: [.2, .06, .05, .08], king: 2, tip: '兩位鬼將，自備碗筷' },
    { n: 5600, t: 50, hp: 33, gates: 6, mix: [.22, .06, .05, .08], king: 1, tip: '明天鬼門就要關了，今晚特別擠' },
    { n: 10000, t: 58, hp: 56, gates: 8, mix: [.22, .06, .05, .08], king: 4, tip: '最後一夜，一萬隻，全部餵飽' },
  ];
  // 五張地圖，每張從頭擺攤、各十夜；order 是攤子開張的順序，第一個是一開始就有的
  const MAPS = [
    { name: '廟埕夜市', short: '廟埕', boss: '鬼王', order: ['sausage', 'tea', 'stinky', 'cutlet', 'ice', 'squid'], sp: 0, desc: '從一台香腸攤開始。' },
    { name: '漁港夜市', short: '漁港', boss: '水鬼王', order: ['squid', 'sausage', 'tea', 'ice', 'cutlet', 'stinky'], sp: 6, rule: 'tide', desc: '會漲潮。半邊淹水時攤車會逃走，那一半要靠你守。' },
    { name: '山城老街', short: '老街', boss: '魔神王', order: ['stinky', 'tea', 'sausage', 'squid', 'cutlet', 'ice'], sp: 7, rule: 'fog', desc: '整條街起大霧。燈光和你手邊以外，什麼都看不到。' },
    { name: '廢棄遊樂園', short: '遊樂園', boss: '紙紮王', order: ['tea', 'ice', 'cutlet', 'sausage', 'squid', 'stinky'], sp: 8, rule: 'spin', desc: '鬼門裝在旋轉木馬上，一直在轉，鬼也跟著繞圈進來。' },
    { name: '地府大街', short: '地府', boss: '餓鬼大王', order: ['cutlet', 'stinky', 'squid', 'tea', 'sausage', 'ice'], sp: 9, rule: 'flip', desc: '有幾夜會反過來：鬼從供桌底下冒出來，拚命往外逃。' },
  ];
  // 每夜胃口：照第一版「離輸還差多少」的曲線，用模擬玩家一夜一夜校出來的
  const HPM = [
    [1.54, 2.87, 5.81, 13.7, 8.62, 78.2, 252.0, 101.0, 982.0, 884.0],
    [1.57, 3.17, 6.38, 21.4, 48.3, 82.6, 246.0, 184.0, 988.0, 889.0],
    [1.91, 4.08, 7.18, 20.0, 38.4, 86.3, 186.0, 99.9, 673.0, 606.0],
    [4.09, 4.18, 7.93, 25.8, 58.4, 104.0, 289.0, 253.0, 764.0, 688.0],
    [4.43, 4.31, 7.89, 12.2, 23.6, 33.8, 96.3, 137.0, 280.0, 260.0],
  ];
  // 這張地圖、今晚要注意什麼
  function brief(m, i, D) {
    const d = D || nightDef(m, i), o = [], a = (icon, t, x) => o.push([icon, t, x]);
    if (d.flip) a('r_flip', '今晚反過來', '鬼從供桌底下冒出來，往畫面外逃。每逃掉一隻，供桌就少一道菜。守住四周，別守中間。');
    else if (d.rule === 'flip' && !D) a('r_flip', '這張地圖有兩種夜晚', `今晚照舊，鬼從外面往供桌衝。${nightDef(m, i + 1).flip ? '明晚會反過來，鬼從中間往外逃。' : '有幾夜會反過來，開場會先告訴你。'}`);
    if (d.rule === 'tide') a('r_tide', '會漲潮', '每隔十幾秒，半邊畫面會淹水六秒左右。攤車會逃到乾的那邊，水裡的鬼還會游更快。看到漲潮就去守淹水的那一半。');
    if (d.rule === 'fog') a('r_fog', '起大霧', '只看得到供桌四周和你身邊的鬼。鬼照樣從鬼門出來，所以要輪流去鬼門那幾個方向巡，別只待在一邊。');
    if (d.rule === 'spin') a('r_spin', '鬼門會轉', '鬼門一直繞著場子轉，鬼也斜著繞進來。時間過一半會倒著轉，跟著鬼門移動最省力。');
    const S = { 6: ['g6', '水鬼', '頭上頂荷葉。變透明就是潛水了，那時餵不到，等牠浮上來。'], 7: ['g7', '魔神仔', '戴紅帽。每三秒往供桌瞬移一段，看到就先餵。'], 8: ['g8', '紙紮人', '要餵兩次。第一次倒下會馬上站起來。'], 9: ['g9', '牛頭', '又大又壯，炸不退也凍不住，一隻能吃掉十四道菜。'] }[MAPS[m].sp]; if (S && (D ? d.sp : i > 0)) a(...S);
    if (d.big) { o.length = 0; a('g5' + m, `${MAPS[m].boss}來了`, ['會用拳頭砸你站的地方，還會張大嘴，把整桌的菜吸過去。', '會掀起水牆，只有缺口過得去。還會用水草纏住供桌，拖進海裡。', '會照著你的位置直直衝過來。讓牠撞上石敢當，牠就昏了。', '會變出好幾個分身。紙做的分身沒有影子，有影子的才是本尊。', '前面四位的王。牠吃了幾千年，從來沒有飽過。'][m]); a('z_red', '紅圈快閃開', '紅圈填滿就會打下來，被打到會暈，手也會變冷。'); a('z_gold', '金圈衝進去', '那是牠的弱點。待在金圈裡把它填滿，牠就露出破綻，這時你親手餵的份量是兩倍半。'); }
    else if (d.king) a('g5' + m, `鬼將 ${d.king} 隻`, '走得很慢，但一口吃掉六十道菜。別讓牠碰到供桌。');
    if (!m && !D) { if (i === 1) a('g1', '飄飄', '長頭髮，跑得特別快。'); if (i === 2) a('z_grab', '有些鬼會撲你', '頭上冒驚嘆號就是要撲過來了，快閃開。閃過牠會頭昏，多餵兩口。被抓到你會暈一下。'); if (i === 2) a('g2', '大肚鬼', '一隻要吃九份，會吃掉五道菜。'); if (i === 5) a('g4', '撐傘鬼', '紙傘會擋掉前四口，多餵幾下。'); }
    if (!o.length) a('g0', `今晚 ${d.n.toLocaleString('en-US')} 隻`, `從 ${d.gates} 個鬼門出來。沒有特別的規矩，顧好供桌就好。`); return { n: d.n, gates: d.gates, flip: !!d.flip, rows: o.slice(0, 3) };
  }
  const defs = {};
  function nightDef(m, i) {
    const key = m * 1000 + i; if (defs[key]) return defs[key]; const M = MAPS[m], k = Math.min(i, 9), b = NIGHTS[k], x = i - 9, d = { ...b, m, i, hp: HPM[m][k], sp: 0, big: k === 9 ? 1 : 0, val: 1 + k * .02 };
    if (M.sp && i > 0) d.sp = M.sp === 9 ? [0, .01, .012, .014, .016, .018, .02, .02, .022, .022][k] : [0, .1, .14, .16, .18, .2, .2, .22, .22, .22][k];
    if (k === 9) d.king = 0; if (x > 0) { d.hp *= Math.pow(1.4, x); d.val *= Math.pow(1.15, x); d.king = x; d.tip = '通關後的加開夜，一晚比一晚餓'; }
    else if (m && i === 0) d.tip = M.desc; else if (m && k === 9) d.tip = `${M.boss}來了，這條街最後一夜`; else if (m && k === 1) d.tip = GHOST[M.sp].name + '混進來了';
    d.rule = M.rule || ''; d.flip = M.rule === 'flip' && [1, 3, 5, 8].includes(i) || (M.rule === 'flip' && x > 0 && x % 2 === 1); if (d.flip) { d.tip = '鬼從供桌底下冒出來，拚命往外逃。別讓他們跑掉！'; d.big = 0; } d.grab = i > 9 ? 1.4 : m ? Math.max(1.5, 3.9 - .22 * i - .15 * m) : i < 2 ? 0 : Math.max(1.8, 5 - .32 * i);
    return defs[key] = d;
  }

  // 升級：b 分支角度序、r 離中心、s 左右偏移
  const NODES = [
    { id: 'rice_d', b: 0, r: 1.5, s: 0, icon: 'rice', tag: '大', name: '料好實在', max: 12, cost: 8, m: 1.5, d: '你親手餵的份量 +35%' },
    { id: 'rice_s', p: 'rice_d', b: 0, r: 2.85, s: -.48, icon: 'rice', tag: '快', name: '手腳俐落', max: 6, cost: 20, m: 1.8, d: '你的動作快 18%' },
    { id: 'rice_r', p: 'rice_d', b: 0, r: 2.85, s: .48, icon: 'rice', tag: '廣', name: '大份量', max: 6, cost: 18, m: 1.8, d: '你餵的範圍 +13%' },
    { id: 'rice_c', p: 'rice_s', b: 0, r: 4, s: -.5, icon: 'rice', tag: '暴', name: '淋滷汁', max: 5, cost: 60, m: 2, d: '你餵的時候，8% 機率一份抵四份' },
    { id: 'granny', p: 'rice_r', b: 0, r: 4, s: .5, icon: 'granny', tag: '嬤', name: '阿嬤來幫忙', max: 3, cost: 160, m: 4.5, d: '多一位阿嬤自己到處撒飯' },

    { id: 'sa_u', b: 1, r: 1.5, s: 0, icon: 'sausage', tag: '開', name: '香腸攤', max: 1, m: 1, d: '開一台香腸攤：直直射出去，專餵最前面的' },
    { id: 'sa_d', p: 'sa_u', b: 1, r: 2.85, s: -.48, icon: 'sausage', tag: '大', name: '香腸加大', max: 12, m: 1.5, d: '香腸份量 +35%' },
    { id: 'sa_p', p: 'sa_u', b: 1, r: 2.85, s: .48, icon: 'sausage', tag: '穿', name: '大腸包小腸', max: 5, m: 1.9, d: '一條香腸多餵 1 隻' },
    { id: 'sa_s', p: 'sa_d', b: 1, r: 4, s: -.48, icon: 'sausage', tag: '快', name: '炭火全開', max: 6, m: 1.8, d: '烤香腸速度 +20%' },
    { id: 'sa_n', p: 'sa_p', b: 1, r: 4, s: .48, icon: 'cart', tag: '擴', name: '香腸大攤', max: 3, m: 4, d: '攤車變大台，出餐再快一倍' },

    { id: 'tea_u', b: 2, r: 1.5, s: 0, icon: 'tea', tag: '開', name: '珍奶攤', max: 1, cost: 55, m: 1, d: '開一台珍奶攤：近距離噴出一把珍珠' },
    { id: 'tea_d', p: 'tea_u', b: 2, r: 2.85, s: -.48, icon: 'tea', tag: '大', name: '黑糖熬煮', max: 10, cost: 35, m: 1.55, d: '珍珠份量 +32%' },
    { id: 'tea_c', p: 'tea_u', b: 2, r: 2.85, s: .48, icon: 'tea', tag: '多', name: '珍珠加量', max: 6, cost: 40, m: 1.8, d: '每次多噴 2 顆' },
    { id: 'tea_n', p: 'tea_c', b: 2, r: 4, s: 0, icon: 'cart', tag: '擴', name: '珍奶大攤', max: 2, cost: 260, m: 4.5, d: '攤車變大台，出餐再快一倍' },

    { id: 'cu_u', b: 3, r: 1.5, s: 0, icon: 'cutlet', tag: '開', name: '雞排攤', max: 1, cost: 320, m: 1, d: '開一台雞排攤：遠遠拋出去，砸一整群' },
    { id: 'cu_d', p: 'cu_u', b: 3, r: 2.85, s: -.48, icon: 'cutlet', tag: '大', name: '厚切', max: 10, cost: 150, m: 1.55, d: '雞排份量 +34%' },
    { id: 'cu_r', p: 'cu_u', b: 3, r: 2.85, s: .48, icon: 'cutlet', tag: '廣', name: '比臉還大', max: 5, cost: 180, m: 1.9, d: '雞排範圍 +14%' },
    { id: 'cu_n', p: 'cu_d', b: 3, r: 4, s: 0, icon: 'cart', tag: '擴', name: '雞排大攤', max: 2, cost: 900, m: 4, d: '攤車變大台，出餐再快一倍' },

    { id: 'tb_h', b: 4, r: 1.5, s: 0, icon: 'table', tag: '桌', name: '供桌加菜', max: 10, cost: 12, m: 1.6, d: '供桌多 12 道菜' },
    { id: 'tb_m', p: 'tb_h', b: 4, r: 2.85, s: -.48, icon: 'joss', tag: '財', name: '香油錢', max: 8, cost: 25, m: 1.9, d: '金紙收入 +15%' },
    { id: 'tb_g', p: 'tb_h', b: 4, r: 2.85, s: .48, icon: 'table', tag: '補', name: '廚房補菜', max: 5, cost: 45, m: 2.1, d: '每 2 秒補回 1 道菜' },
    { id: 'tb_a', p: 'tb_m', b: 4, r: 4, s: 0, icon: 'sign', tag: '全', name: '招牌擦亮', max: 8, cost: 140, m: 2, d: '所有食物份量 +12%' },

    { id: 'cr_u', b: 5, r: 1.5, s: 0, icon: 'cracker', tag: '技', name: '放鞭炮', max: 1, cost: 80, m: 1, d: '主動技：把供桌旁的鬼全部炸退' },
    { id: 'cr_d', p: 'cr_u', b: 5, r: 2.85, s: -.48, icon: 'cracker', tag: '猛', name: '一整串', max: 6, cost: 90, m: 1.9, d: '鞭炮威力 +60%，冷卻 -8%' },
    { id: 'bl_u', p: 'cr_u', b: 5, r: 2.85, s: .48, icon: 'bell', tag: '技', name: '搖鈴', max: 1, cost: 420, m: 1, d: '主動技：全場的鬼定住 2.5 秒' },
    { id: 'bl_t', p: 'bl_u', b: 5, r: 4, s: .3, icon: 'bell', tag: '久', name: '道長開嗓', max: 5, cost: 300, m: 2, d: '多定住 0.6 秒，冷卻 -6%' },

    { id: 'ic_u', b: 6, r: 1.5, s: 0, icon: 'ice', tag: '開', name: '剉冰攤', max: 1, cost: 650, m: 1, d: '開一台剉冰攤：一圈寒氣把鬼凍住' },
    { id: 'ic_t', p: 'ic_u', b: 6, r: 2.85, s: -.48, icon: 'ice', tag: '凍', name: '芒果加滿', max: 6, cost: 260, m: 1.8, d: '凍更久，份量 +40%' },
    { id: 'ic_r', p: 'ic_u', b: 6, r: 2.85, s: .48, icon: 'ice', tag: '廣', name: '寒氣外漏', max: 5, cost: 280, m: 1.8, d: '範圍 +10%，間隔縮短' },
    { id: 'ic_n', p: 'ic_t', b: 6, r: 4, s: 0, icon: 'cart', tag: '擴', name: '剉冰大攤', max: 2, cost: 1500, m: 3.5, d: '攤車變大台，寒氣更廣更密' },

    { id: 'sq_u', b: 7, r: 1.5, s: 0, icon: 'squid', tag: '開', name: '電烤魷魚', max: 1, cost: 1100, m: 1, d: '開一台魷魚攤：電到一隻，傳給旁邊五隻' },
    { id: 'sq_d', p: 'sq_u', b: 7, r: 2.85, s: -.48, icon: 'squid', tag: '大', name: '加辣加粉', max: 10, cost: 380, m: 1.55, d: '魷魚份量 +34%' },
    { id: 'sq_j', p: 'sq_u', b: 7, r: 2.85, s: .48, icon: 'squid', tag: '多', name: '延長線', max: 6, cost: 420, m: 1.75, d: '多傳 3 隻' },
    { id: 'sq_n', p: 'sq_d', b: 7, r: 4, s: 0, icon: 'cart', tag: '擴', name: '魷魚大攤', max: 2, cost: 2400, m: 3.5, d: '攤車變大台，出餐再快一倍' },

    { id: 'st_u', b: 8, r: 1.5, s: 0, icon: 'stinky', tag: '開', name: '臭豆腐攤', max: 1, cost: 130, m: 1, d: '開一台臭豆腐攤：臭味圈裡的鬼邊走邊吃' },
    { id: 'st_d', p: 'st_u', b: 8, r: 2.85, s: -.48, icon: 'stinky', tag: '臭', name: '發酵三年', max: 10, cost: 70, m: 1.55, d: '臭豆腐份量 +33%' },
    { id: 'st_r', p: 'st_u', b: 8, r: 2.85, s: .48, icon: 'stinky', tag: '廣', name: '順風', max: 6, cost: 80, m: 1.8, d: '臭味範圍 +11%' },
    { id: 'st_n', p: 'st_r', b: 8, r: 4, s: 0, icon: 'cart', tag: '擴', name: '臭豆腐大攤', max: 2, cost: 480, m: 4, d: '攤車變大台，更臭更遠' },

  ];
  const NODE = Object.fromEntries(NODES.map(n => [n.id, n]));
  // 攤子的價錢和份量，看它在這張地圖第幾個開張
  const PRE = { sa: 'sausage', tea: 'tea', cu: 'cutlet', st: 'stinky', ic: 'ice', sq: 'squid' }, PRICE = { u: [0, 55, 130, 320, 650, 1100], d: [10, 35, 70, 150, 260, 380], x: [22, 40, 80, 180, 280, 420], n: [70, 260, 480, 900, 1500, 2400] }, RK = [1, 2.7, 2.9, 6.9, 6.7, 12.5];
  const openN = (n, L) => !n.p || L[n.p] > 0;
  const costOf = (id, L, m) => { const [a, b] = id.split('_'), k = PRE[a], n = NODE[id]; const c = k ? PRICE[b === 'u' || b === 'n' ? b : b === 'd' || id === 'ic_t' ? 'd' : 'x'][MAPS[m].order.indexOf(k)] : n.cost; return Math.round(c * Math.pow(n.m, L)); };
  const homeL = m => ({ [Object.keys(PRE).find(p => PRE[p] === MAPS[m].order[0]) + '_u']: 1 });

  const KINDS = ['sausage', 'tea', 'cutlet', 'stinky', 'ice', 'squid'];
  function derive(L, m = 0, P = {}, flat = 0) {
    const v = id => L[id] || 0, p = Math.pow, all = 1 + .12 * v('tb_a'), w = k => 1.7 * all * (flat || RK[MAPS[m].order.indexOf(k)]), n = q => v(q + '_u') ? 1 + v(q + '_n') : 0;
    const st = {
      hp: 20 + 12 * v('tb_h') + (P.table ? 20 : 0), regen: .5 * v('tb_g'), money: (1 + .15 * v('tb_m')) * (P.money ? 1.12 : 1), all,
      rice: { dmg: 2 * p(1.35, v('rice_d')) * all * (P.rice ? 1.15 : 1), rate: 2.4 * (1 + .18 * v('rice_s')), r: 44 * (1 + .13 * v('rice_r')), crit: .08 * v('rice_c') }, granny: v('granny'),
      sausage: { n: n('sa'), dmg: 3 * p(1.35, v('sa_d')) * w('sausage'), rate: 1.5 * (1 + .2 * v('sa_s')), pierce: v('sa_p'), range: 235 },
      tea: { n: n('tea'), dmg: .75 * p(1.32, v('tea_d')) * w('tea'), rate: 1.1, count: 6 + 2 * v('tea_c'), range: 175 },
      cutlet: { n: n('cu'), dmg: 3.5 * p(1.34, v('cu_d')) * w('cutlet'), rate: .55, splash: 46 * (1 + .14 * v('cu_r')), range: 320 },
      stinky: { n: n('st'), dmg: .35 * p(1.33, v('st_d')) * w('stinky'), rate: 4, range: 88 * (1 + .11 * v('st_r')) },
      ice: { n: n('ic'), dmg: 1.2 * p(1.4, v('ic_t')) * w('ice'), rate: 1 / (3.4 - .22 * v('ic_r')), freeze: 1 + .22 * v('ic_t'), range: 122 * (1 + .1 * v('ic_r')) },
      squid: { n: n('sq'), dmg: 1.2 * p(1.34, v('sq_d')) * w('squid'), rate: 1.15, jumps: 5 + 3 * v('sq_j'), range: 215 },
      cracker: v('cr_u') ? { dmg: 40 * p(1.75, v('cr_d')) * all, cd: 16 * (1 - .08 * v('cr_d')) } : null,
      bell: v('bl_u') ? { t: 2.5 + .6 * v('bl_t'), cd: 30 * (1 - .06 * v('bl_t')) } : null,
    };
    st.base = Math.max(st.rice.dmg, st.sausage.n && st.sausage.dmg * .8, st.tea.n && st.tea.dmg * 1.2, st.cutlet.n && st.cutlet.dmg * .5, st.squid.n && st.squid.dmg, st.stinky.n && st.stinky.dmg * 2); return st;
  }

  // ───── 絕活：最多帶四種，再抽到同一種就升級，第五級變招
  const CARDS = {
    scooter: { icon: 'scooter', name: '外送員', evo: '外送車隊', lv: ['一台機車繞著夜市跑，撞到就餵', '份量 +60%', '變成兩台', '車更大，份量 +50%', '變成四台，撞到的鬼會暈'], n: [1, 1, 2, 2, 4], dmg: [1.3, 2.1, 2.1, 3.2, 3.2], r: [30, 30, 30, 38, 38] },
    parade: { icon: 'sedan', name: '神轎出巡', evo: '雙轎對衝', lv: ['每 13 秒一頂神轎衝過全場', '衝得更寬，份量 +30%', '縮短成每 9 秒', '份量 +75%', '兩頂神轎交叉衝，每 7 秒'], n: [1, 1, 1, 1, 2], cd: [13, 13, 9, 9, 7], r: [54, 72, 72, 72, 80], dmg: [3.2, 4.2, 4.2, 7.4, 7.4] },
    rain: { icon: 'cracker', name: '鞭炮雨', evo: '炮城', lv: ['每 6 秒掉 4 串鞭炮，專挑鬼多的地方', '變成 6 串', '爆得更大', '縮短成每 4 秒，變成 8 串', '每串爆兩次'], n: [4, 6, 6, 8, 8], cd: [6, 6, 6, 4, 4], r: [48, 48, 64, 64, 66], dmg: [2.6, 3, 3.4, 4.2, 4.2] },
    chain: { icon: 'burst', name: '連環飽', evo: '停不下來', lv: ['鬼吃飽時 10% 會爆，餵到旁邊', '機率變 16%', '爆得更大', '機率變 24%', '爆出來的還會再爆，最多連三次'], p: [.1, .16, .16, .24, .24], r: [50, 50, 66, 66, 70], dmg: [1.5, 1.7, 2, 2.4, 2.4], hop: [1, 1, 1, 1, 3] },
    burn: { icon: 'chili', name: '加辣', evo: '辣到爆', lv: ['吃到的鬼會辣 3 秒，邊走邊吃', '辣度加倍', '辣 5 秒', '辣度再 +50%', '辣飽的鬼會把辣傳給旁邊'], k: [.12, .24, .24, .36, .36], t: [3, 3, 5, 5, 5] },
    frz: { icon: 'ice', name: '腦凍', evo: '冰到碎', lv: ['每一口有 4% 機率凍住鬼', '機率變 7%', '凍久一點', '機率變 10%', '凍住的鬼吃飽會炸開'], p: [.04, .07, .07, .1, .1], t: [.8, .8, 1.3, 1.3, 1.5] },
    wave: { icon: 'rice', name: '滷肉飯海嘯', evo: '飯山飯海', lv: ['你出手一陣子，就倒下一碗超大碗', '來得更勤', '碗更大', '更勤，份量 +35%', '幾乎一碗接一碗'], every: [8, 6, 6, 5, 3], r: [2.1, 2.1, 2.6, 2.6, 2.8], dmg: [2.5, 3, 3, 4, 4] },
    pearl: { icon: 'tea', name: '珍珠彈幕', evo: '珍珠風暴', lv: ['供桌每 4 秒往四面噴一圈珍珠', '縮短成每 3 秒', '一圈多一半', '縮短成每 2 秒，份量 +50%', '幾乎不停地噴'], n: [14, 14, 22, 22, 26], cd: [4, 3, 3, 2.1, 1], dmg: [1.1, 1.2, 1.2, 1.8, 1.8] },
    lion: { icon: 'lion', name: '石獅子', evo: '石獅成雙', lv: ['每 7 秒滾出一顆石獅子，一路壓過去', '獅子更大，份量 +40%', '縮短成每 5 秒', '一次滾兩顆', '一次滾四顆，份量 +40%'], n: [1, 1, 1, 2, 4], cd: [7, 7, 5, 5, 5], r: [30, 40, 40, 40, 44], dmg: [1.5, 2.1, 2.1, 2.3, 3.2] },
  };
  // 兩種絕活（或攤主＋絕活）湊在一起會起反應
  const RX = [
    ['fireride', 'scooter', 'burn', '麻辣外送', '機車輪子著火，沿路燒出一圈火'], ['cartrain', 'scooter', 'rain', '鞭炮車隊', '機車邊跑邊丟鞭炮'], ['jam', 'scooter', 'parade', '交通大亂', '機車不繞圈了，滿場亂竄'],
    ['escort', 'parade', 'lion', '迎神陣頭', '神轎出門，兩頭石獅子跟著開路'], ['bombard', 'parade', 'rain', '炮轟神轎', '神轎一路炸過去'], ['coldboom', 'chain', 'frz', '冰爆', '連環飽炸到的鬼全部凍住'],
    ['hotpot', 'chain', 'burn', '麻辣鍋炸開', '連環飽炸到的鬼全部著火'], ['icewave', 'wave', 'frz', '剉冰海嘯', '海嘯淹到的鬼全部凍住'], ['bobarice', 'wave', 'pearl', '珍奶拌飯', '每碗海嘯噴出一圈珍珠'],
    ['icepearl', 'pearl', 'frz', '冰珠', '珍珠打到凍住的鬼，會碎成三顆'], ['bobapop', 'pearl', 'chain', '爆珠', '珍珠打中會爆'], ['firelion', 'lion', 'burn', '火獅', '石獅子滾過的地方會燒起來'],
    ['snowball', 'lion', 'chain', '獅子滾雪球', '石獅子每餵飽一隻就變大一點'], ['popcorn', 'rain', 'wave', '炸飯', '海嘯落下後，再炸一圈鞭炮'],
    ['h_seal', '@priest', 'frz', '寒冰結界', '圈起來的鬼凍兩秒半'], ['h_flame', '@rider', 'burn', '火燒車', '你灑的湯會燒起來'], ['h_twin', '@chef', 'chain', '分身鍋', '鐵鍋撞牆會分裂成兩個'], ['h_firerice', '@ama', 'rain', '阿嬤放炮', '每撒五次飯，就炸一次鞭炮'], ['h_zoom', '@cat', 'scooter', '貓騎機車', '貓群跑得飛快'], ['h_fire', '@xian', 'burn', '赤焰龍', '魂龍飛過的地方燒成一片'], ['h_ice', '@xian', 'frz', '玄冰龍', '魂龍碰到的鬼全部凍住'],
  ].map(([id, a, b, name, d]) => ({ id, a, b, name, d }));
  const reacts = (cards, hero) => RX.filter(x => (x.a[0] === '@' ? x.a === '@' + hero : cards[x.a]) && cards[x.b]);
  const SLOTN = 4, CK = Object.keys(CARDS);
  // 攤主：同一套升級，四種完全不同的手感
  const HEROES = {
    ama: { name: '阿嬤', icon: 'granny', lv: 1, d: '撒白飯。把碗移到鬼身上，飯會自動撒。', how: '把碗移到鬼身上', need: '一開始就在' },
    rider: { name: '外送小哥', icon: 'rider', lv: 2, d: '自己騎車。來回刷過鬼群，越快餵越多，後面還會灑湯。', how: '機車黏著游標，來回快刷鬼群，越快越有力', need: '在廟埕撐過第五夜' },
    priest: { name: '道士', icon: 'priest', lv: 3, d: '畫符。線畫到哪燒到哪，線一碰到自己就成圈，圈裡一次餵爆。', how: '按住畫線，圈一接上就爆，不用放開可以一直畫。墨水會自己回來', need: '通關 1 張地圖' },
    chef: { name: '總舖師', icon: 'chef', lv: 4, d: '甩大鍋。按住就一直甩，鐵鍋撞牆會反彈。', how: '按住就連續甩鍋，鍋子會飛過游標，再撞牆反彈', need: '通關 2 張地圖' },
    cat: { name: '夜市貓', icon: 'cat', lv: 4, d: '一群貓跟著你跑，自己會撲鬼。', how: '帶著貓群跑，靠近鬼他們會自己撲', need: '跟路過的貓交朋友三次' },
    xian: { name: '鬼仙', icon: 'xian', lv: 6, d: '收鬼集氣。魂集滿後按一下，化成魂龍，由你親手帶著牠橫掃全場。', how: '貼著鬼收魂，集滿後按一下放龍。龍頭就是你的游標', need: '通關 3 張地圖' },
  };
  // 四種手感的份量係數（用模擬玩家校到差不多強）
  const HM = { rider: .95, chef: 1.9, line: 1, loop: 5.5, cat: 3, xian: 3, dragon: 7, bolt: 2.4 };
  const HK = Object.keys(HEROES), BOSSHP = [68, 80, 80, 80, 90];
  // 永久的家傳本事：每通關一張地圖選一個，帶去之後每一張
  const PERKS = {
    cash: { icon: 'joss', name: '老主顧', d: '每張新地圖一開始就有 120 金紙' }, rice: { icon: 'spoon', name: '祖傳飯匙', d: '你撒的白飯，份量 +15%' }, table: { icon: 'table', name: '大供桌', d: '供桌多 20 道菜' },
    first: { icon: 'burst', name: '開門紅', d: '每張新地圖一開始就先抽一種絕活' }, money: { icon: 'burner', name: '會做生意', d: '金紙收入 +12%' },
  };

  // 交易：每張地圖三次機會，有好處也有代價，換了就跟到這張地圖打完
  const DEALS = {
    last: { icon: 'd_last', name: '最後三道菜', up: '所有食物份量 +70%', dn: '供桌只剩三分之一' },
    solo: { icon: 'd_solo', name: '一個人的夜市', up: '你親手餵的份量三倍，範圍 +30%', dn: '攤車全部收掉' },
    keeper: { icon: 'd_keeper', name: '甩手掌櫃', up: '你靠近哪台攤車，哪台就快三倍', dn: '你親手餵的份量只剩兩成' },
    crowd: { icon: 'd_crowd', name: '人山人海', up: '金紙兩倍，鬼的胃口 -25%', dn: '鬼多六成' },
    dark: { icon: 'd_dark', name: '摸黑做生意', up: '你有三成機率一份抵四份', dn: '夜夜起大霧' },
    one: { icon: 'd_one', name: '獨門絕活', up: '最強的那個絕活直接滿級，威力將近三倍', dn: '其他絕活全部丟掉，只剩一格' },
    glass: { icon: 'd_glass', name: '豁出去', up: '你的手永遠是熱的', dn: '每被打中一次，供桌少一成半' },
    bull: { icon: 'd_bull', name: '鬥牛', up: '閃過撲來的鬼，牠會炸開餵飽一大圈', dn: '會撲你的鬼多一倍半' },
    run: { icon: 'd_run', name: '停不下來', up: '跑得越快餵越多，最多兩倍半', dn: '停著不動幾乎餵不了' },
  }, DK = Object.keys(DEALS);
  const dealsOwed = night => (night >= 2) + (night >= 5) + (night >= 8);
  function dealOffer(have, cards) { const p = DK.filter(k => !have.includes(k) && !(k === 'one' && Object.keys(cards).length < 2) && !(k === 'keeper' && have.includes('solo')) && !(k === 'solo' && have.includes('keeper')) && !(k === 'keeper' && have.includes('run')) && !(k === 'run' && have.includes('keeper'))); for (let i = p.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [p[i], p[j]] = [p[j], p[i]]; } return p.slice(0, 3); }
  // 獨門絕活成交的當下就把牌換掉
  function dealTake(k, cards) { if (k !== 'one') return cards; const b = Object.keys(cards).sort((a, c) => cards[c] - cards[a])[0]; return b ? { [b]: 5 } : cards; }

  // 攤車預設停車位：內圈 8 個、外圈 12 個
  const SLOTS = [], SLOTS2 = [];
  for (let i = 0; i < 8; i++) { const a = [6, 2, 0, 4, 7, 3, 5, 1][i] * Math.PI / 4 + .39; SLOTS.push([Math.cos(a) * 104, Math.sin(a) * 100]); }
  for (let i = 0; i < 14; i++) { const a = i * 2.4 + .7; SLOTS2.push([Math.cos(a) * 143, Math.sin(a) * 138]); }
  for (let i = 0; i < 12; i++) { const a = [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11][i] * Math.PI / 6; SLOTS.push([Math.cos(a) * 182, Math.sin(a) * 176]); }

  function gateAt(a, view) { const hw = Math.min(view.hw - 40, 720), cx = Math.cos(a), sy = Math.sin(a), hh = sy < 0 ? Math.min(view.hh - (view.top || 60), 720) : Math.min(view.hh - (view.bot || 50), 720), k = Math.min(hw / Math.max(1e-6, Math.abs(cx)), hh / Math.max(1e-6, Math.abs(sy))), x = cx * k, y = sy * k; return { a, x, y, d: Math.hypot(x, y) }; }
  function gatesFor(map, night, view, d) {
    const c = (d || nightDef(map, night)).gates, out = [], off = [-.35, 2.6, .5, 1.1, -1.2, .2, .9, .39, .3, .39][Math.min(night, 9)];
    for (let i = 0; i < c; i++) out.push(gateAt(off + i * Math.PI * 2 / c, view));
    return out;
  }

  // 三選一：至少一張是手上絕活的下一級；四格滿了就只出升級
  function offer(cards, slots = SLOTN) {
    const shuf = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, own = shuf(CK.filter(k => cards[k] && cards[k] < 5)), nw = CK.filter(k => cards[k]).length < slots ? shuf(CK.filter(k => !cards[k])) : [], out = own.splice(0, nw.length ? (Math.random() < .5 ? 2 : 1) : 3);
    while (out.length < 3 && nw.length) out.push(nw.pop()); while (out.length < 3 && own.length) out.push(own.pop()); return shuf(out);
  }

  class Sim {
    constructor(levels, map, night, view, carts, cards, perks, hero = 'ama', opt = {}) {
      this.rx = {}; this.fires = []; this.cats = []; this.xi = { x: 0, y: -84, vx: 0, vy: 0, q: 0, cd: 0, f: 1 }; this.hold = false; this.stroke = null; this.ink = 780; this.dragon = null; this.bolts = []; this.cat = null; this.cop = null; this.wet = null; this.amaN = 0; this.special = opt.special || ''; this.specialAt = .28 + Math.random() * .3;
      this.D = {}; for (const k of opt.deals || []) this.D[k] = 1; this.K = opt.keep || {}; this.heat = this.D.glass ? 1 : 0; this.daze = 0; this.safe = 0; this.dz = null; this.zones = []; this.stones = []; this.B = null; this.calm = false; this.own = 1; this.bsp = 0; this.bpx = 0; this.bpy = 70; this.grabCd = 3; this.guard = this.K.head ? 1 : 0; this.spare = this.K.bowl ? 1 : 0; this.tabx = 0; this.taby = 0; this.guest = null; this.guestAt = opt.guest ? .3 : 9; this.burstW = null; this.demo = !!opt.demo; this.bossAt = opt.bossAt || (opt.met ? .3 : .66);
      this.hero = hero; this.act = 0; this.woks = []; this.lines = []; this.soup = []; this.bike = { x: 0, y: 70, vx: 0, vy: 0, cd: 0, drop: 0 }; this.gold = null; this.goldAt = night > 0 && night < 10 ? .25 + Math.random() * .45 : 9; this.bonus = 0;
      this.L = levels; this.map = map; this.cards = { ...cards }; this.st = derive(levels, map, perks, opt.def ? 6 : 0); this.night = night; this.def = { ...(opt.def || nightDef(map, night)) }; this.pro = !!opt.pro; this.tele = opt.tele || 1; this.hitk = opt.hitk || 1; this.ph2 = !!opt.ph2; this.run = !!opt.run; this.thin = !!opt.thin; this.view = view; this.bargain();
      const f = () => new Float32Array(MAX);
      Object.assign(this, { x: f(), y: f(), vx: f(), vy: f(), kx: f(), ky: f(), hp: f(), mhp: f(), spd: f(), stun: f(), lt: f(), lx: f(), ly: f(), lg: new Uint8Array(MAX), slow: f(), flash: f(), ph: f(), burn: f(), burnT: f(), big: new Uint8Array(MAX), type: new Uint8Array(MAX), shield: new Uint8Array(MAX), uid: new Int32Array(MAX) });
      this.n = 0; this.nid = 1;
      this.head = new Int32Array(GN * GN); this.next = new Int32Array(MAX); this.den = new Float32Array(GN * GN);
      this.shots = []; this.lobs = []; this.ev = [];
      this.gates = gatesFor(map, night, view, this.def);
      this.quota = this.def.n; this.t = -2.6; this.kings = this.def.king; this.kingDone = 0;
      this.tableMax = this.st.hp; this.table = this.st.hp; this.earned = 0; this.fed = 0; this.eaten = 0;
      this.ptr = { x: 0, y: 0, on: false }; this.riceCd = 0; this.cd = { cracker: 0, bell: 0 };
      this.hands = []; for (let i = 0; i < this.st.granny; i++) this.hands.push({ x: 60 * (i - 1), y: 60, cd: i * .2 });
      this.over = null; this.bySrc = {}; this.byType = new Array(10).fill(0); this.booms = []; this.later = []; this.spread = 0; this.scoot = []; this.sedans = []; this.lions = []; this.tick = { parade: 3, rain: 2, pearl: 1.5, lion: 2 }; this.ricen = 0; this.picks = 0; this.pickN = opt.picks != null ? opt.picks : night > 9 ? 0 : night < 1 ? 1 : 2; this.choice = null; this.syncScoot();
      this.setCarts(carts || {}); this.F = this.def.flip ? -1 : 1; this.EX = Math.min(740, view.hw - 14); this.EY0 = -Math.min(740, view.hh - (view.top || 60) * .75); this.EY1 = Math.min(740, view.hh - 24);
      if (!this.offer().length) this.pickN = 0; if (opt.table) this.table = Math.max(1, Math.round(this.tableMax * opt.table)); if (opt.bless) { this.tableMax = this.table = Math.round(this.table * 1.6); this.bless = true; }
      if (hero === 'cat') for (let i = 0; i < 7; i++) this.cats.push({ x: Math.cos(i) * 60, y: 70 + Math.sin(i) * 20, vx: 0, vy: 0, cd: i * .03, f: 1 }); this.mixup();
    }
    // 交易與信物，開場時一次算進去
    bargain() {
      const D = this.D, S = this.st, d = this.def, all = k => { for (const q of ['rice', ...KINDS]) S[q].dmg *= k; S.base *= k; };
      if (this.K.stick) S.rice.dmg *= 1.1; if (this.K.spoon) S.hp += 15; if (this.thin) S.hp = Math.round(S.hp * .8); if (D.last) { S.hp = Math.max(8, Math.round(S.hp / 3)); all(1.7); }
      if (D.solo) { for (const k of KINDS) S[k].n = 0; S.rice.dmg *= 3; S.rice.r *= 1.3; } if (D.crowd) { d.n = Math.round(d.n * 1.6); d.hp *= .75; S.money *= 2 / 1.2; }
      if (D.dark) S.rice.crit += .3; if (D.one) S.base *= 2.7; this.fog = d.rule === 'fog' || !!D.dark;
    }
    // 你人在哪：阿嬤的碗、機車、筆、鍋鏟、貓群、鬼仙。暈的時候停在原地
    who() { if (this.dz) return this.dz; if (this.hero === 'rider') return this.bike; if (this.hero === 'xian') return this.dragon || this.xi; return this.ptr.on ? this.ptr : { x: 0, y: 72 }; }
    // 被打到：暈一下，手變冷
    hurt(t, x, y) {
      if (this.daze > 0 || this.safe > 0 || this.over || this.dragon || this.calm || this.demo) return false; const b = this.who();
      if (this.guard > 0) { this.guard = 0; this.safe = 1.4; this.ev.push({ e: 'guard', x: b.x, y: b.y }); return false; }
      this.dz = { x: b.x, y: b.y }; this.daze = t; this.safe = t + 1.2; this.hits = (this.hits || 0) + 1; this.stroke = null; if (this.D.glass) { this.table -= this.tableMax * .15; } else this.heat = 0; if (this.B) this.nibble([.085, .095, .11, .1, .11][this.map] * this.hitk); this.ev.push({ e: 'hurt', x: b.x, y: b.y }); return true;
    }
    // 手熱：貼著鬼群越久越熱，閃過撲擊漲一大截
    warm(dt) {
      const b = this.who(), v = Math.hypot(b.x - this.bpx, b.y - this.bpy) / dt; this.bpx = b.x; this.bpy = b.y; this.bsp += (Math.min(1600, v) - this.bsp) * Math.min(1, dt * 9);
      if (this.daze > 0) { this.daze -= dt; if (this.daze <= 0) this.dz = null; } if (this.safe > 0) this.safe -= dt;
      if (this.t > 0 && !this.D.glass && this.daze <= 0 && !this.calm && !this.burstW) { let c = this.B && Math.hypot(this.B.x - b.x, this.B.y - b.y) < 150 ? 4 : 0; this.each(b.x, b.y, 95, () => ++c < 4); const h0 = this.heat; this.heat = Math.max(0, Math.min(1, this.heat + (c > 3 ? dt * .085 * (this.K.bento ? 1.4 : 1) : -dt * .05))); if (h0 < 1 && this.heat >= 1) this.ev.push({ e: 'hot', x: b.x, y: b.y }); }
      this.own = (1 + .8 * this.heat) * (this.D.run ? .2 + 2.3 * Math.min(1, this.bsp / 420) : 1) * (this.D.keeper ? .2 : 1);
    }
    // 搶食鬼：先停住冒驚嘆號，再直線撲過來；撲空就頭昏
    prowl(dt) {
      if (!this.def.grab || this.t < 1.5 || this.demo || this.calm || (this.grabCd -= dt) > 0) return; this.grabCd = this.def.grab * (this.D.bull ? .4 : 1) * (this.B ? 1.8 : 1) * (.75 + Math.random() * .5); if (this.daze > 0) return;
      const b = this.who(); let q = -1, c = 0; this.each(b.x, b.y, 200, i => { const t = this.type[i], d = Math.hypot(this.x[i] - b.x, this.y[i] - b.y); if (d < 75 || this.lg[i] || this.stun[i] > 0 || !(t < 2 || t === 6 || t === 7 || t === 8)) return; if (Math.random() * ++c < 1) q = i; }); if (q < 0) { this.grabCd = .5; return; } this.lg[q] = 1; this.lt[q] = .72; this.hp[q] = Math.max(this.hp[q], this.mhp[q] * .9); this.ev.push({ e: 'tele', x: this.x[q], y: this.y[q] });
    }
    lunge(i, dt) {
      const b = this.who(), { x, y, lg, lt, lx, ly } = this; if (this.stun[i] > 0 && lg[i] === 1) { lg[i] = 0; return false; } lt[i] -= dt; this.flash[i] = Math.max(0, this.flash[i] - dt * 7);
      if (lg[i] === 1) { if (lt[i] <= 0) { const dx = b.x - x[i], dy = b.y - y[i], d = Math.hypot(dx, dy) || 1; lg[i] = 2; lt[i] = .42; lx[i] = dx / d * 640; ly[i] = dy / d * 640; } return true; }
      if (lg[i] === 2) { x[i] += lx[i] * dt; y[i] += ly[i] * dt; const d = Math.hypot(b.x - x[i], b.y - y[i]); if (d < 27 && this.hurt(1, x[i], y[i])) { lg[i] = 3; lt[i] = .7; return true; } if (lt[i] <= 0) { lg[i] = 3; lt[i] = 1.5; if (d < 330 && this.daze <= 0) { if (!this.D.glass) this.heat = Math.min(1, this.heat + .22); this.dodges = (this.dodges || 0) + 1; this.ev.push({ e: 'dodge', x: x[i], y: y[i] }); if (this.D.bull) { this.booms.push([x[i], y[i], 135, this.st.base * 14, 'bull']); } } } return true; }
      if (lt[i] <= 0) lg[i] = 0; return true;
    }
    // 供桌被王咬走幾成
    nibble(f) { if (this.over) return; this.table -= this.tableMax * f; this.eaten++; this.ev.push({ e: 'bite', x: 0, y: 0, t: 5 }); }
    // 重新算一次現在有哪些反應
    mixup() { for (const x of reacts(this.cards, this.hero)) if (!this.rx[x.id]) { this.rx[x.id] = 1; this.ev.push({ e: 'react', x }); } }
    setCarts() {
      this.carts = []; let i = 0; const N = KINDS.filter(k => this.st[k].n > 0).length;
      for (const k of KINDS) { const n = this.st[k].n; if (n <= 0) continue; const a = -1.57 + i++ / N * 6.283; this.carts.push({ k, n, a, ta: a, r: 108, x: Math.cos(a) * 108, y: Math.sin(a) * 104, cd: Math.random() * .5, kick: 0 }); }
      const g = this.st, big = (o, a, b) => ({ ...o, range: o.range * (1 + a * (o.n - 1)), rate: o.rate * (1 + b * (o.n - 1)) }); g.stinky = big(g.stinky, .14, .8); g.ice = big(g.ice, .16, .3); for (const k of ['sausage', 'tea', 'cutlet', 'squid']) g[k] = big(g[k], .04, 1);
    }
    // 看十二個方位哪裡鬼多、哪裡快到桌邊，攤車自己分頭過去；潮水那邊不去
    drive(dt) {
      if ((this.think = (this.think || 0) - dt) <= 0 && this.carts.length) {
        this.think = .45; const H = new Float32Array(12), f = this.def.flip; for (let i = 0; i < this.n; i++) { if (this.hp[i] <= 0) continue; const d = Math.hypot(this.x[i], this.y[i]); if (d > 470) continue; H[((Math.atan2(this.y[i], this.x[i]) + 6.283) / 6.283 * 12 | 0) % 12] += (this.type[i] === 5 ? 14 : this.type[i] === 2 || this.type[i] === 9 ? 3 : 1) * (f ? .3 + d / 300 : 130 / (d + 50)); }
        const used = new Float32Array(12), W = this.tideNext || this.wet; for (const c of this.carts) { let b = -1, bs = -1e9; for (let q = 0; q < 12; q++) { const a = (q + .5) / 12 * 6.283; if (W && (W.ax ? Math.cos(a) : Math.sin(a)) * W.side > .12) continue; let da = Math.abs(a - ((c.a % 6.283) + 6.283) % 6.283); if (da > 3.142) da = 6.283 - da; const v = (H[q] + .5 * (H[(q + 11) % 12] + H[(q + 1) % 12]) + .6) / (1 + used[q] * 2.2) * (1 - da * .13); if (v > bs) { bs = v; b = q; } } if (b >= 0) { c.ta = (b + .5) / 12 * 6.283; used[b] += 1; used[(b + 1) % 12] += .55; used[(b + 11) % 12] += .55; } }
      }
      if (this.B) this.carts.forEach((c, i) => { c.ta = i / this.carts.length * 6.283 + .5 + this.t * .06; });
      for (const c of this.carts) {
        const R0 = this.def.flip ? 185 : c.k === 'stinky' || c.k === 'ice' || c.k === 'tea' ? 128 : 100; if (this.cop) { c.a += dt * 2.4; c.go = true; } else { let d = c.ta - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const m = Math.min(Math.abs(d), dt * 1.25); c.a += Math.sign(d) * m; c.go = Math.abs(d) > .06; }
        c.r += (R0 - c.r) * Math.min(1, dt * 3); for (const o of this.carts) if (o !== c) { const dx = c.x - o.x, dy = c.y - o.y, q = Math.hypot(dx, dy) || 1, w = 74 + 5 * (c.n + o.n); if (q < w) { let e = c.a - o.a; e = Math.atan2(Math.sin(e), Math.cos(e)) || .01; c.a += Math.sign(e) * dt * .9 * (1 - q / w) * 2; if (c.k > o.k) c.r += dt * 60 * (1 - q / w); } }
        const nx = Math.cos(c.a) * c.r, ny = Math.sin(c.a) * c.r * .96; c.f = nx - c.x; c.x = nx; c.y = ny;
      }
    }
    c(k) { const l = this.cards[k]; return l ? l - 1 : -1; }
    syncScoot() { const l = this.c('scooter'), n = l < 0 ? 0 : CARDS.scooter.n[l]; while (this.scoot.length < n) this.scoot.push({ a: 0, x: 0, y: 0, cd: 0 }); this.scoot.forEach((s, i) => { s.a = this.t * 1.5 + i * 6.283 / n; }); }
    pickAt(i) { if (this.def.big && this.bossAt < .5) return this.def.n * (i ? .13 : .05); return this.def.n * (this.pickN === 1 ? .5 : i ? .55 : .18); }
    offer() { return offer(this.cards, this.D.one ? 1 : SLOTN); }
    take(k) { this.cards[k] = (this.cards[k] || 0) + 1; this.syncScoot(); this.mixup(); this.choice = null; this.lucky = false; }
    left() { let c = this.quota; for (let i = 0; i < this.n; i++) c += this.type[i] === 3 ? 5 : 1; return c; }
    add(type, x, y, big = 0) {
      if (this.n >= MAX) return; const i = this.n++, G = GHOST[type];
      this.x[i] = x; this.y[i] = y; this.vx[i] = this.vy[i] = this.kx[i] = this.ky[i] = 0;
      this.hp[i] = this.mhp[i] = 3 * G.hp * this.def.hp * (type === 5 ? 1 + Math.min(9, this.night) * .1 : 1); if (big) this.hp[i] = this.mhp[i] = BOSSHP[this.map] * Math.sqrt(this.def.hp * this.st.rice.dmg * this.st.rice.rate); this.burn[i] = this.burnT[i] = 0; this.big[i] = big;
      this.type[i] = type; this.spd[i] = G.spd * (.88 + Math.random() * .24); this.stun[i] = this.slow[i] = this.flash[i] = this.lg[i] = this.lt[i] = 0;
      this.ph[i] = Math.random() * 6.28; this.shield[i] = G.shield || 0; this.uid[i] = this.nid++;
    }
    spawn(dt) {
      const D = this.def, f = Math.min(1, this.t / D.t); if (this.t <= 0 || this.calm || this.burstW) return;
      const cum = Math.pow(f, 1.35) + .025 * Math.sin(f * 25) * (1 - f) * f;
      let want = Math.min(this.quota, Math.round(D.n * cum) - (D.n - this.quota)); if (f >= 1) want = this.quota; if (this.B) { this.trk = this.n < 75 && this.B.t > 3 && !this.pro ? Math.min(20, (this.trk || 0) + dt * 20) : 0; want = Math.min(this.quota, this.trk | 0); this.trk -= Math.max(0, want); }
      while (want > 0) {
        const q0 = Math.random() * 6.283, G = D.flip ? { x: Math.cos(q0) * 64, y: Math.sin(q0) * 60 } : this.gates[(Math.random() * this.gates.length) | 0], a = Math.atan2(G.y, G.x), j = (Math.random() - .5) * 60, o = (Math.random() - .5) * 26;
        const x = G.x - Math.sin(a) * j + Math.cos(a) * o, y = G.y + Math.cos(a) * j + Math.sin(a) * o;
        let r = Math.random(), type = 0; const m = D.mix;
        if ((r -= D.sp) < 0) type = MAPS[this.map].sp; else if ((r -= m[0]) < 0) type = 1; else if ((r -= m[1]) < 0) type = 2; else if ((r -= m[2] * .5) < 0 && this.quota >= 5) type = 3; else if ((r -= m[3]) < 0) type = 4;
        let big = 0; if (this.def.big && !this.bigDone && f > this.bossAt && g.GAME.Boss) { type = 5; big = this.bigDone = 1; } else if (this.kingDone < this.kings && f > (this.kingDone + .8) / (this.kings + .4)) { type = 5; this.kingDone++; this.ev.push({ e: 'king', x, y }); }
        this.add(type, x, y, big); if (big) { this.B = new g.GAME.Boss(this, this.n - 1); want = 1; } const q = type === 3 ? 5 : 1; this.quota -= q; want -= q;
      }
    }
    grid() {
      const { head, next, den, x, y } = this; head.fill(-1); den.fill(0);
      for (let i = 0; i < this.n; i++) {
        let cx = (x[i] + HALF) / CELL | 0, cy = (y[i] + HALF) / CELL | 0; cx = cx < 1 ? 1 : cx > GN - 2 ? GN - 2 : cx; cy = cy < 1 ? 1 : cy > GN - 2 ? GN - 2 : cy;
        const c = cy * GN + cx; next[i] = head[c]; head[c] = i; den[c] += this.type[i] === 5 ? 6 : this.type[i] === 2 || this.type[i] === 9 ? 2 : 1;
      }
      for (const s of this.carts) { const c = ((s.y + HALF) / CELL | 0) * GN + ((s.x + HALF) / CELL | 0); den[c] += 5; den[c - 1] += 3; den[c + 1] += 3; den[c - GN] += 3; den[c + GN] += 3; }
    }
    hid(i) { if (this.big[i]) return !this.B || this.B.hid; return this.type[i] === 6 && (this.t + this.ph[i]) % 4 < 1.1 && this.x[i] * this.x[i] + this.y[i] * this.y[i] > 14400; }
    each(px, py, r, fn) {
      const R = r + 22, x0 = Math.max(0, (px - R + HALF) / CELL | 0), x1 = Math.min(GN - 1, (px + R + HALF) / CELL | 0), y0 = Math.max(0, (py - R + HALF) / CELL | 0), y1 = Math.min(GN - 1, (py + R + HALF) / CELL | 0);
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (let i = this.head[cy * GN + cx]; i >= 0; i = this.next[i]) {
        if (this.hp[i] <= 0 || ((this.type[i] === 6 || this.big[i]) && this.hid(i))) continue; const dx = this.x[i] - px, dy = this.y[i] - py, rr = r + GHOST[this.type[i]].r * .7, d2 = dx * dx + dy * dy;
        if (d2 < rr * rr && fn(i, d2) === false) return;
      }
    }
    feed(i, dmg, src) {
      if (this.hp[i] <= 0) return; const t = this.type[i], dot = src === 'burn', st = this.st, own = src === 'rice' || src === 'dragon' || src === 'wave';
      if (own) { if (this.daze > 0) return; dmg *= this.own; } if (this.lg[i] === 3) dmg *= 2.5; if (this.big[i]) { dmg = this.B ? this.B.take(i, dmg, own) : 0; if (dmg <= 0) return; }
      if (t === 4 && this.shield[i] > 0) { if (dot) return; this.shield[i]--; this.flash[i] = 1; if (this.shield[i] === 0) this.ev.push({ e: 'umb', x: this.x[i], y: this.y[i] }); return; }
      this.bySrc[src] = (this.bySrc[src] || 0) + Math.min(dmg, this.hp[i]); this.hp[i] -= dmg;
      if (!dot) { this.flash[i] = 1; const b = this.c('burn'), z = this.c('frz'); if (b >= 0) this.ignite(i, dmg * CARDS.burn.k[b], CARDS.burn.t[b]); if (z >= 0 && t !== 5 && t !== 9 && Math.random() < CARDS.frz.p[z]) this.stun[i] = Math.max(this.stun[i], CARDS.frz.t[z]); }
      if (this.hp[i] <= 0) {
        if (t === 8 && !this.shield[i]) { this.shield[i] = 1; this.hp[i] = this.mhp[i] * .6; this.stun[i] = .5; this.burnT[i] = 0; this.ev.push({ e: 'paper', x: this.x[i], y: this.y[i] }); return; }
        const v = GHOST[t].val * (this.big[i] ? 4 : 1) * st.money * this.def.val; this.earned += v; this.fed++; this.byType[t]++; this.soul();
        this.ev.push({ e: 'fed', x: this.x[i], y: this.y[i], t, v, big: this.big[i] }); if (this.big[i]) this.triumph(this.x[i], this.y[i]);
        if (t === 3) this.kids = (this.kids || []).concat([[this.x[i], this.y[i]]]);
        const c = this.c('chain'), z = this.c('frz'), b = this.c('burn'), hop = src[0] === '~' ? +src[1] : 0;
        if (this.booms.length < 40) {
          if (c >= 0 && hop < CARDS.chain.hop[c] && Math.random() < CARDS.chain.p[c] * (hop ? 2 : 1)) this.booms.push([this.x[i], this.y[i], CARDS.chain.r[c], st.base * CARDS.chain.dmg[c], '~' + (hop + 1)]);
          if (z === 4 && this.stun[i] > 0 && src !== 'shatter') this.booms.push([this.x[i], this.y[i], 50, st.base * 1.6, 'shatter']);
        }
        if (b === 4 && dot && this.spread < 12) { this.spread++; const B = this.burn[i]; this.each(this.x[i], this.y[i], 44, j => { this.ignite(j, B * .8, 3); }); this.ev.push({ e: 'spice', x: this.x[i], y: this.y[i] }); }
      }
    }
    // 王吃飽了：一圈暖光掃出去，剩下的鬼跟著全部飽
    triumph(x, y) { this.B = null; this.zones = []; this.stones = []; this.tabx = this.taby = 0; this.burstW = { x, y, r: 0 }; const q = this.quota; this.quota = 0; this.fed += q; this.earned += q * this.st.money * this.def.val; }
    ripple(dt) { const w = this.burstW; if (!w) return; w.r += dt * 620; for (let i = 0; i < this.n; i++) if (this.hp[i] > 0 && Math.hypot(this.x[i] - w.x, this.y[i] - w.y) < w.r) { this.fed++; this.earned += GHOST[this.type[i]].val * this.st.money * this.def.val; this.hp[i] = 0; this.ev.push({ e: 'fed', x: this.x[i], y: this.y[i], t: this.type[i], v: 0 }); } }
    // 路過的那個人：不搶菜，站在邊邊。待在他身邊一下，他會跟你說話
    visit(dt) {
      if (!this.guest) { if (this.t > 0 && this.t / this.def.t > this.guestAt) { this.guestAt = 9; const s = Math.random() < .5 ? -1 : 1, X = Math.min(250, this.EX - 45), y = Math.random() < .5 ? -120 : 110; this.guest = { x: s * (this.EX + 40), y, gx: s * X, s, t: 0, f: 0, st: 0 }; this.ev.push({ e: 'guest' }); } return; }
      const q = this.guest, b = this.who(); q.t += dt; if (q.st === 0) { q.x += Math.max(-1, Math.min(1, q.gx - q.x)) * dt * 95; const near = Math.hypot(b.x - q.x, b.y - q.y) < 66 && this.daze <= 0; q.f = Math.max(0, q.f + (near ? dt / .8 : -dt * .5)); if (q.f >= 1) { q.st = 1; this.ev.push({ e: 'talk' }); } else if (q.t > 20) q.st = 2; } else if (q.st === 1) { q.y -= dt * 26; q.a = (q.a == null ? 1 : q.a) - dt * .55; if (q.a <= 0) this.guest = null; } else { q.x += q.s * dt * 90; if (Math.abs(q.x) > this.EX + 60) { this.guest = null; this.ev.push({ e: 'guestgone' }); } }
    }
    ignite(i, d, t) { this.burn[i] = Math.max(this.burnT[i] > 0 ? this.burn[i] : 0, d); this.burnT[i] = Math.max(this.burnT[i], t); }
    // 離供桌最近、且在射程內的鬼
    target(x, y, range) {
      let b = -1, bd = 1e9; const r2 = range * range;
      for (let i = 0; i < this.n; i++) { if (this.hp[i] <= 0 || ((this.type[i] === 6 || this.big[i]) && this.hid(i))) continue; const dx = this.x[i] - x, dy = this.y[i] - y; if (dx * dx + dy * dy > r2) continue; const d = this.def.flip ? -Math.max(Math.abs(this.x[i]) / this.EX, this.y[i] < 0 ? this.y[i] / this.EY0 : this.y[i] / this.EY1) : this.x[i] * this.x[i] + this.y[i] * this.y[i]; if (d < bd) { bd = d; b = i; } }
      return b;
    }
    // 雞排專用：抽幾隻，挑最擠的那一團
  crowd(x, y, range) {
    let b = -1, bd = 0; if (!this.n) return b;
    for (let j = 0; j < 24; j++) { const i = Math.random() * this.n | 0; if (this.hp[i] <= 0 || Math.hypot(this.x[i] - x, this.y[i] - y) > range) continue; const cx = Math.min(GN - 2, Math.max(1, (this.x[i] + HALF) / CELL | 0)), cy = Math.min(GN - 2, Math.max(1, (this.y[i] + HALF) / CELL | 0)), c = cy * GN + cx, D = this.den, v = D[c] + D[c - 1] + D[c + 1] + D[c - GN] + D[c + GN]; if (v > bd) { bd = v; b = i; } }
    return b;
  }
  fire(s, dt) {
      s.kick = Math.max(0, s.kick - dt * 6); if ((s.cd -= dt) > 0) return;
      const S = this.st[s.k], E = this.ev, y0 = s.y - 18;
      if (s.k === 'stinky') { s.cd = 1 / S.rate; let hit = false; this.each(s.x, s.y, S.range, i => { this.slow[i] = .4; hit = true; this.feed(i, S.dmg, s.k); }); if (hit) s.kick = Math.max(s.kick, .4); return; }
      if (s.k === 'ice') {
        let any = false; this.each(s.x, s.y, S.range, () => { any = true; return false; }); if (!any) { s.cd = .1; return; }
        s.cd = 1 / S.rate; s.kick = 1; this.each(s.x, s.y, S.range, i => { this.stun[i] = Math.max(this.stun[i], this.type[i] === 9 ? 0 : this.type[i] === 5 ? S.freeze * .25 : S.freeze); this.feed(i, S.dmg, s.k); });
        E.push({ e: 'ice', x: s.x, y: s.y, r: S.range }); return;
      }
      const t = s.k === 'cutlet' ? this.crowd(s.x, s.y, S.range) : this.target(s.x, s.y, S.range); if (t < 0) { s.cd = .08; return; }
      s.cd = 1 / S.rate; s.kick = 1; const tx = this.x[t], ty = this.y[t], a = Math.atan2(ty - y0, tx - s.x);
      if (s.k === 'sausage') { this.shots.push({ k: 0, x: s.x, y: y0, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, life: .75, dmg: S.dmg, pierce: S.pierce, r: 8, last: 0, a }); E.push({ e: 'shoot', k: 0 }); }
      else if (s.k === 'tea') { for (let i = 0; i < S.count; i++) { const b = a + (i / (S.count - 1) - .5) * (.5 + S.count * .02) + (Math.random() - .5) * .08, v = 330 + Math.random() * 110; this.shots.push({ k: 1, x: s.x, y: y0, vx: Math.cos(b) * v, vy: Math.sin(b) * v, life: .52, dmg: S.dmg, pierce: 1, r: 5, last: 0, a: 0 }); } E.push({ e: 'shoot', k: 1 }); }
      else if (s.k === 'cutlet') { const T = .7; this.lobs.push({ x0: s.x, y0, x1: tx + this.vx[t] * T * .8, y1: ty + this.vy[t] * T * .8, t: 0, T, dmg: S.dmg, r: S.splash }); E.push({ e: 'shoot', k: 2 }); }
      else if (s.k === 'squid') {
        const pts = [s.x, y0]; let cur = t; const seen = new Set();
        for (let j = 0; j <= S.jumps && cur >= 0; j++) {
          seen.add(cur); pts.push(this.x[cur], this.y[cur]); const cx = this.x[cur], cy = this.y[cur]; this.feed(cur, S.dmg, s.k); let nb = -1, bd = 1e9;
          this.each(cx, cy, 62, (i, d2) => { if (!seen.has(i) && d2 < bd) { bd = d2; nb = i; } }); cur = nb;
        }
        E.push({ e: 'zap', pts });
      }
    }
    rice(x, y, r, dmg, src) { const crit = Math.random() < this.st.rice.crit, wave = src === 'wave'; let h = 0; this.each(x, y, r, i => { h++; this.feed(i, dmg * (crit ? 4 : 1), src); }); if (src !== 'granny') this.hitGold(x, y, r, dmg); this.ev.push({ e: 'rice', x, y, r, h, crit, wave, g: src === 'granny' }); }
    // 你每出手一次累積一點，滿了就來一碗「海嘯」
    count(n, x, y) { const l = this.c('wave'), W = CARDS.wave; if (l < 0 || (this.act += n) < W.every[l]) return; this.act = 0; const R = this.st.rice; const rr = R.r * W.r[l]; this.rice(x, y, rr, R.dmg * W.dmg[l], 'wave'); if (this.rx.icewave) this.each(x, y, rr, i => this.chill(i, 1.5)); if (this.rx.bobarice) this.ring(x, y, 16, 1.3); if (this.rx.popcorn) for (let j = 0; j < 6; j++) this.later.push([.12 + j * .06, [x + Math.cos(j * 1.05) * rr * .7, y + Math.sin(j * 1.05) * rr * .7, 46, this.st.base * 2.4, 'rain']]); }
    chill(i, t) { if (this.type[i] !== 9 && this.type[i] !== 5) this.stun[i] = Math.max(this.stun[i], t); }
    ring(x, y, N, k) { const o = Math.random(); for (let j = 0; j < N; j++) { const a = (j + o) / N * 6.283; this.shots.push({ k: 1, x, y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: .7, dmg: this.st.base * k, pierce: 2, r: 6, last: 0, a: 0, own: 1 }); } this.ev.push({ e: 'shoot', k: 1 }); }
    ama(dt, R) { if (this.riceCd > 0 || !this.ptr.on || this.daze > 0) return; this.riceCd = 1 / R.rate; this.rice(this.ptr.x, this.ptr.y, R.r, R.dmg, 'rice'); this.count(1, this.ptr.x, this.ptr.y); if (this.rx.h_firerice && ++this.amaN % 5 === 0) this.booms.push([this.ptr.x, this.ptr.y, R.r * 1.15, this.st.base * 2.4, 'rain']); }
    // 直接操控的角色都走這裡：幾乎貼著游標，不會衝過頭；速度另外算，給特效和份量用
    follow(o, dt, tau, hx, hy) {
      if (this.daze > 0) { o.vx = o.vy = 0; o.hx = null; return 0; } const P = this.ptr, tx = P.on ? P.x : hx, ty = P.on ? P.y : hy, k = 1 - Math.exp(-dt / tau), px = o.x, py = o.y; o.x += (tx - o.x) * k; o.y += (ty - o.y) * k; const q = 1 - Math.exp(-dt / .07); o.vx += ((o.x - px) / dt - o.vx) * q; o.vy += ((o.y - py) / dt - o.vy) * q; if (Math.abs(o.vx) > 40) o.f = o.vx < 0 ? -1 : 1; return Math.hypot(o.x - px, o.y - py);
    }
    // 從上次結算到現在掃過的整段路，每隻鬼算一次
    sweep(o, r, fn) { const ax = o.hx == null ? o.x : o.hx, ay = o.hy == null ? o.y : o.hy, L = Math.hypot(o.x - ax, o.y - ay), n = Math.min(24, Math.ceil(L / (r * .7))), seen = new Set(); for (let j = n ? 1 : 0; j <= n; j++) { const k = n ? j / n : 1, x = ax + (o.x - ax) * k, y = ay + (o.y - ay) * k; this.each(x, y, r, i => { const u = this.uid[i]; if (!seen.has(u)) { seen.add(u); fn(i); } }); this.gx = x; this.gy = y; if (this.gold && Math.hypot(this.gold.x - x, this.gold.y - y) < r + 18) seen.gold = 1; if (this.cat && j === n) this.pet(x, y, r * .5); } o.hx = o.x; o.hy = o.y; return seen; }
    rider(dt, R) {
      const b = this.bike, m = this.follow(b, dt, .035, 0, 72), sp = Math.hypot(b.vx, b.vy); b.heat = Math.max(0, Math.min(1, (b.heat || 0) + (sp > 260 ? dt * 3.5 : -dt * 2.2))); if (this.t < 0) return;
      if ((b.cd -= dt) <= 0 && this.daze <= 0) { b.cd = .08; const rr = this.bikeR(), q = R.dmg * R.rate * .08 * HM.rider * (.6 + .9 * b.heat), cr = Math.random() < R.crit ? 4 : 1; const h = this.sweep(b, rr, i => { this.feed(i, q * cr, 'rice'); if (this.type[i] !== 5 && this.type[i] !== 9) { const v = Math.max(1, sp); this.kx[i] += b.vx / v * 70 * b.heat; this.ky[i] += b.vy / v * 70 * b.heat; } }); if (h.gold) this.hitGold(this.gold.x, this.gold.y, 30, R.dmg * R.rate * .16); if (h.size) { this.ev.push({ e: 'bump', x: b.x, y: b.y, n: h.size, v: b.heat }); this.count(.2 * R.rate / 2.4, b.x, b.y); } }
      b.drop -= m; if (b.drop <= 0 && m > 0) { const n = Math.min(8, 1 + (-b.drop / 26 | 0)); for (let j = 0; j < n; j++) { const k = j * 26 / Math.max(1, m), x = b.x - (b.x - (b.lx ?? b.x)) * Math.min(1, k), y = b.y - (b.y - (b.ly ?? b.y)) * Math.min(1, k); if (this.soup.length < 70) this.soup.push({ x, y, t: 1.6, cd: Math.random() * .25, r: R.r * .5 }); if (this.rx.h_flame && j % 2 === 0) this.flame(x, y, R.r * .5, 1.5); } b.drop = 26; } b.lx = b.x; b.ly = b.y;
      for (const p of this.soup) { p.t -= dt; if ((p.cd -= dt) <= 0) { p.cd = .25; this.each(p.x, p.y, p.r, i => { this.feed(i, R.dmg * R.rate * .25 * .2 * HM.rider, 'rice'); this.slow[i] = .3; }); } } this.soup = this.soup.filter(p => p.t > 0);
    }
    bikeR() { return this.st.rice.r * (.9 + .35 * (this.bike.heat || 0)); }
    // 總舖師：丟出去的鍋碰到場邊會彈
    get wokCd() { return 3 / this.st.rice.rate; }
    fling(x, y) { if (this.hero !== 'chef' || this.riceCd > 0 || this.over || this.t < 0 || this.daze > 0) return false; this.riceCd = this.wokCd; const a = Math.atan2(y - 34, x + 64); this.woks.push({ x: -64 + Math.cos(a) * 24, y: 34 + Math.sin(a) * 24, vx: Math.cos(a) * 980, vy: Math.sin(a) * 980, b: 3, cd: 0, rot: 0 }); this.ev.push({ e: 'fling' }); return true; }
    chef(dt, R) { if (this.hold) this.fling(this.ptr.x, this.ptr.y);
      const V = this.view, X = Math.min(720, V.hw - 22), Y0 = -Math.min(720, V.hh - (V.top || 60) * .6), Y1 = Math.min(720, V.hh - 30);
      for (const w of this.woks) {
        { const v = Math.hypot(w.vx, w.vy), k = v > 660 ? Math.exp(-dt * 1.5) : 1; w.vx *= k; w.vy *= k; } w.x += w.vx * dt; w.y += w.vy * dt; w.rot += dt * 18; let hit = false; if (Math.abs(w.x) > X) { w.x = Math.sign(w.x) * X; w.vx *= -1; hit = true; } if (w.y < Y0 || w.y > Y1) { w.y = w.y < Y0 ? Y0 : Y1; w.vy *= -1; hit = true; }
        if (hit) { w.b--; const q = this.crowd(w.x, w.y, 500); if (q >= 0) { const a = Math.atan2(this.y[q] - w.y, this.x[q] - w.x), b = Math.atan2(w.vy, w.vx); let d = a - b; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = b + Math.max(-.5, Math.min(.5, d)); w.vx = Math.cos(n) * 860; w.vy = Math.sin(n) * 860; } this.ev.push({ e: 'clang', x: w.x, y: w.y }); this.count(1.2, w.x, w.y); if (this.rx.h_twin && !w.twin && this.woks.length < 9) { w.twin = 1; const a = Math.atan2(w.vy, w.vx) + .8; this.woks.push({ ...w, vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, cd: 0, hx: null, hy: null }); } }
        if ((w.cd -= dt) <= 0) { w.cd = .05; const rr = R.r * .85, cr = Math.random() < R.crit ? 4 : 1; let h = 0; this.sweep(w, rr, i => { h++; this.feed(i, R.dmg * HM.chef * cr, 'rice'); if (this.type[i] !== 5 && this.type[i] !== 9) { this.kx[i] += w.vx * .07; this.ky[i] += w.vy * .07; } }); this.hitGold(w.x, w.y, rr, R.dmg * 1.6); if (h) this.ev.push({ e: 'bump', x: w.x, y: w.y, n: h, v: .6 }); }
      } this.woks = this.woks.filter(w => w.b >= 0);
    }
    // 道士：畫到哪燒到哪，墨水用完會自己回；筆畫一碰到自己，圈起來的當場爆
    get inkMax() { return 780 * this.st.rice.r / 44; } get inkGain() { return 330 * this.st.rice.r / 44 * this.st.rice.rate / 2.4; }
    pen(x, y) {
      if (this.hero !== 'priest' || this.over || this.t < 0 || this.daze > 0) return; const R = this.st.rice; let l = this.stroke; if (!l) { if (this.ink < 40) return; l = this.stroke = { p: [x, y], t: 1.7, cd: 0, len: 0 }; this.lines.push(l); return; }
      const p = l.p; let ax = p[p.length - 2], ay = p[p.length - 1], d = Math.hypot(x - ax, y - ay); if (d < 9) return; d = Math.min(d, this.ink); if (d < 4) { this.lift(); return; } const q = Math.atan2(y - ay, x - ax), n = Math.max(1, Math.ceil(d / 16)), cr = Math.random() < R.crit ? 4 : 1; this.ink -= d; l.len += d; l.t = 1.7;
      for (let j = 0; j < n; j++) { const bx = ax + Math.cos(q) * d / n, by = ay + Math.sin(q) * d / n; this.each(bx, by, R.r * .5, i => { if (this.type[i] === 5 && Math.random() < .6) return; this.feed(i, R.dmg * .75 * HM.line * cr, 'rice'); this.slow[i] = .5; }); this.hitGold(bx, by, R.r * .5, R.dmg * .3); p.push(bx, by); const c = this.cross(p); if (c >= 0) { this.seal(p.slice(c)); l.p = p.slice(-2); l.len = 0; this.lines.push(this.stroke = { p: [bx, by], t: 1.7, cd: 0, len: 0 }); return this.pen(x, y); } ax = bx; ay = by; }
    }
    lift() { this.stroke = null; }
    // 新的一筆有沒有碰到之前的線（或回到起點附近）；回傳圈從哪個點開始
    cross(p) { const n = p.length / 2; if (n < 9) return -1; const x2 = p[n * 2 - 2], y2 = p[n * 2 - 1], x1 = p[n * 2 - 4], y1 = p[n * 2 - 3]; for (let i = 0; i < n - 8; i++) { const x3 = p[i * 2], y3 = p[i * 2 + 1], x4 = p[i * 2 + 2], y4 = p[i * 2 + 3], D = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3); if (Math.abs(D) < 1e-6) continue; const u = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / D, v = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / D; if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return i * 2; } return n > 11 && Math.hypot(x2 - p[0], y2 - p[1]) < 26 ? 0 : -1; }
    seal(p) {
      const n = p.length / 2, R = this.st.rice, cr = Math.random() < R.crit ? 4 : 1; let cx = 0, cy = 0, h = 0; for (let i = 0; i < n; i++) { cx += p[i * 2] / n; cy += p[i * 2 + 1] / n; }
      const inside = (x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const yi = p[i * 2 + 1], yj = p[j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (p[j * 2] - p[i * 2]) * (y - yi) / (yj - yi) + p[i * 2]) c = !c; } return c; };
      for (let i = 0; i < this.n; i++) if (this.hp[i] > 0 && !(this.type[i] === 6 && this.hid(i)) && inside(this.x[i], this.y[i])) { h++; this.feed(i, R.dmg * HM.loop * cr, 'rice'); this.chill(i, this.rx.h_seal ? 2.5 : .6); }
      const g = this.gold; if (g && inside(g.x, g.y)) this.hitGold(g.x, g.y, 30, R.dmg * 6); if (this.cat && inside(this.cat.x, this.cat.y)) this.cat.love += .9, this.pet(this.cat.x, this.cat.y, 30); this.ev.push({ e: 'loop', p, h, x: cx, y: cy }); this.count(2.6, cx, cy);
    }
    priest(dt, R) { this.ink = Math.min(this.inkMax, this.ink + this.inkGain * dt * (this.stroke ? .55 : 1.25)); if (this.hold) this.pen(this.ptr.x, this.ptr.y); else this.lift(); for (const l of this.lines) { if (l !== this.stroke) l.t -= dt; if ((l.cd -= dt) > 0) continue; l.cd = .2; const seen = new Set(); for (let i = 0; i < l.p.length; i += 4) this.each(l.p[i], l.p[i + 1], R.r * .4, j => { if (seen.has(j)) return; seen.add(j); this.slow[j] = .4; this.feed(j, R.dmg * R.rate * .2 * HM.line, 'rice'); }); } this.lines = this.lines.filter(l => l.t > 0); }
    // 財神鬼：不吃供桌，只繞場跑；攤車不理他，要你親手餵
    golden(dt) {
      if (!this.gold) { if (this.t > 0 && this.t / this.def.t > this.goldAt) { this.goldAt = 9; const a = Math.random() * 6.283; this.gold = { a, d: Math.random() < .5 ? 1 : -1, x: 0, y: 0, hp: 1, t: 11, flash: 0, r: 0 }; this.ev.push({ e: 'gold' }); } else return; }
      const g = this.gold; g.t -= dt; g.flash = Math.max(0, g.flash - dt * 6); g.a += g.d * dt * (.62 + .3 * Math.sin(g.t * 2.3)); const V = this.view, W = Math.min(330, V.hw - 60), H = Math.min(330, V.hh - Math.max(V.top || 0, V.bot || 0) - 20), k = Math.min(1, (11 - g.t) * 1.6, g.t * 1.6), w = .82 + .16 * Math.sin(g.t * 1.7), o = 1.6 - .6 * k; g.x = Math.cos(g.a) * W * w * o; g.y = Math.sin(g.a) * H * w * o; if (g.t <= 0) { this.gold = null; this.ev.push({ e: 'goldgone' }); }
    }
    hitGold(x, y, r, dmg) { this.pet(x, y, r); const g = this.gold; if (!g || Math.hypot(g.x - x, g.y - y) > r + 18) return; g.hp -= dmg / this.st.rice.dmg / 5.5; g.flash = 1; if (g.hp <= 0) { this.gold = null; this.ev.push({ e: 'goldwin', x: g.x, y: g.y }); const o = this.offer(); if (o.length) this.bonus = 1; else this.earned += this.def.n * .3 * this.st.money; } }
    skill(k) {
      const S = this.st[k]; if (!S || this.cd[k] > 0 || this.over || this.t < 0 || this.calm) return false; this.cd[k] = S.cd;
      if (k === 'cracker') { for (let i = 0; i < this.n; i++) { const d = Math.hypot(this.x[i], this.y[i]); if (this.def.flip ? d > 130 : d < 250) { const p = (this.type[i] === 9 ? 0 : this.type[i] === 5 ? 90 : 430) / (d + 1); this.kx[i] = this.x[i] * p * this.F; this.ky[i] = this.y[i] * p * this.F; this.feed(i, S.dmg, k); } } }
      else for (let i = 0; i < this.n; i++) this.stun[i] = Math.max(this.stun[i], this.type[i] === 9 || this.big[i] ? 0 : this.type[i] === 5 ? S.t * .5 : S.t);
      this.ev.push({ e: k }); return true;
    }
    step(dt) {
      if (this.over || this.choice) return; this.spread = 0; this.t += dt; this.spawn(dt); this.grid(); this.warm(dt); this.prowl(dt); this.visit(dt); if (this.B) this.B.step(dt); this.zone(dt); this.ripple(dt); if (this.calm) for (let i = 0; i < this.n; i++) this.stun[i] = .3;
      const { x, y, vx, vy, kx, ky, hp, stun, slow, flash, type, spd, den } = this, base = 1 / 13, flip = this.def.flip, spin = this.rules(dt);
      const fd = this.view.hw && this.gates.reduce((a, q) => a + q.d, 0) / this.gates.length;
      for (let i = 0; i < this.n; i++) {
        if (this.big[i]) { flash[i] = Math.max(0, flash[i] - dt * 7); stun[i] = 0; if (this.burnT[i] > 0) { this.burnT[i] -= dt; this.feed(i, this.burn[i] * dt, 'burn'); } continue; } if (this.lg[i] && this.lunge(i, dt)) { if (this.burnT[i] > 0) { this.burnT[i] -= dt; this.feed(i, this.burn[i] * dt, 'burn'); } continue; }
        const d = Math.hypot(x[i], y[i]) || 1; let ux = -x[i] / d, uy = -y[i] / d; if (flip) { ux = -ux; uy = -uy; } flash[i] = Math.max(0, flash[i] - dt * 7);
        let sp = spd[i] * base * Math.max(300, fd); if (slow[i] > 0) { slow[i] -= dt; sp *= .62; } if (this.wet && this.inWater(x[i], y[i])) sp *= 1.5; if (stun[i] > 0) { stun[i] -= dt; sp = 0; }
        const cx = Math.max(1, Math.min(GN - 2, (x[i] + HALF) / CELL | 0)), cy = Math.max(1, Math.min(GN - 2, (y[i] + HALF) / CELL | 0)), c = cy * GN + cx;
        let gx = den[c - 1] - den[c + 1], gy = den[c - GN] - den[c + GN]; const over = den[c] > 2 ? 1.4 : 1, heavy = type[i] === 5 ? .1 : type[i] === 2 || type[i] === 9 ? .4 : 1;
        gx = Math.max(-6, Math.min(6, gx)) * 6 * over * heavy; gy = Math.max(-6, Math.min(6, gy)) * 6 * over * heavy; if (stun[i] > 0) gx = gy = 0;
        if (this.burnT[i] > 0) { this.burnT[i] -= dt; this.feed(i, this.burn[i] * dt, 'burn'); }
        if (type[i] === 7 && d > 150 && stun[i] <= 0 && (this.t + this.ph[i]) % 3.2 < dt) { this.ev.push({ e: 'blink', x: x[i], y: y[i] }); x[i] += ux * 64; y[i] += uy * 64; }
        const w = Math.sin(this.t * 2 + this.ph[i]) * .28 + (spin ? spin * Math.min(1.1, d / 260) : 0), tx = (ux - uy * w) * sp + gx, ty = (uy + ux * w) * sp + gy, k = Math.min(1, dt * 7);
        vx[i] += (tx - vx[i]) * k; vy[i] += (ty - vy[i]) * k; x[i] += (vx[i] + kx[i]) * dt; y[i] += (vy[i] + ky[i]) * dt; const q = Math.exp(-dt * 4.5); kx[i] *= q; ky[i] *= q;
        if ((flip ? Math.abs(x[i]) > this.EX || y[i] < this.EY0 || y[i] > this.EY1 : d < 40 + GHOST[type[i]].r * .5) && hp[i] > 0) { hp[i] = -1e9; this.table -= type[i] === 5 ? Math.min(60, this.tableMax * .6) : GHOST[type[i]].bite; this.eaten++; this.ev.push({ e: 'bite', x: x[i], y: y[i], t: type[i] }); }
      }
      if (this.t > 0) this.table = Math.min(this.tableMax, this.table + this.st.regen * (this.B ? .12 : 1) * dt);
      // 你的碗
      const R = this.st.rice; this.riceCd -= dt; if (this.t > 0 || this.hero === 'rider' || this.hero === 'cat' || this.hero === 'xian') this[this.hero === 'cat' ? 'herd' : this.hero](dt, R); this.golden(dt); this.burnFires(dt);
      if (!this.calm) for (let j = 0; j < this.hands.length; j++) {
        const h = this.hands[j]; h.cd -= dt; if (h.t == null || (h.re = (h.re || 0) - dt) <= 0) { h.re = .5; const i = this.n ? this.target(Math.cos(j * 2.1 + this.t * .3) * 120, Math.sin(j * 2.1 + this.t * .3) * 120, 190) : -1; h.t = i < 0 ? [60 * (j - 1), 70] : [x[i], y[i]]; }
        const dx = h.t[0] - h.x, dy = h.t[1] - h.y, d = Math.hypot(dx, dy); if (d > 3) { const m = Math.min(d, 210 * dt); h.x += dx / d * m; h.y += dy / d * m; }
        if (h.cd <= 0 && d < 60) { h.cd = 1 / (R.rate * .8); this.rice(h.x, h.y, R.r * .8, R.dmg * .7, 'granny'); }
      }
      this.drive(dt); const bd = this.who(); if (!this.calm) for (const s of this.carts) { s.hot = this.D.keeper && Math.hypot(s.x - bd.x, s.y - bd.y) < 105; if (this.wet && !this.cop && this.inWater(s.x, s.y)) { s.wet = true; continue; } s.wet = false; this.fire(s, dt * (s.hot ? 3 : 1) * (s.cat ? 1.9 : 1) * (this.cop ? 1.8 : 1)); } if (!this.calm) this.extras(dt);
      const S = this.shots; this.shards = []; let w = 0;
      for (let j = 0; j < S.length; j++) {
        const p = S[j]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; let alive = p.life > 0;
        if (alive) this.each(p.x, p.y, p.r, i => { if (this.uid[i] === p.last) return; p.last = this.uid[i]; this.feed(i, p.dmg, p.k ? 'tea' : 'sausage'); this.ev.push({ e: 'hit', x: p.x, y: p.y, k: p.k }); if (p.own) { if (this.rx.icepearl && !p.cut && this.stun[i] > 0) { p.cut = 1; const a = Math.atan2(p.vy, p.vx); for (const o of [-.7, .7]) this.shards.push({ ...p, vx: Math.cos(a + o) * 340, vy: Math.sin(a + o) * 340, life: .4, pierce: 1 }); } if (this.rx.bobapop && Math.random() < .3 && this.booms.length < 40) this.booms.push([p.x, p.y, 38, this.st.base * 1.1, '~1']); } if (p.pierce-- <= 0) alive = false; return false; });
        if (alive) S[w++] = p;
      } S.length = w; S.push(...this.shards); w = 0;
      for (const l of this.lobs) { l.t += dt; if (l.t < l.T) this.lobs[w++] = l; else { this.each(l.x1, l.y1, l.r, i => this.feed(i, l.dmg, 'cutlet')); this.ev.push({ e: 'boom', x: l.x1, y: l.y1, r: l.r }); } } this.lobs.length = w;
      for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
      // 清掉吃飽的
      for (let i = this.n - 1; i >= 0; i--) if (hp[i] <= 0) { const l = --this.n; if (i !== l) for (const a of ['x', 'y', 'vx', 'vy', 'kx', 'ky', 'hp', 'mhp', 'spd', 'stun', 'slow', 'flash', 'ph', 'burn', 'burnT', 'lt', 'lx', 'ly', 'lg', 'big', 'type', 'shield', 'uid']) this[a][i] = this[a][l]; }
      if (this.kids) { for (const [a, b] of this.kids) for (let j = 0; j < 4; j++) this.add(0, a + Math.cos(j * 1.57) * 14, b + Math.sin(j * 1.57) * 14); this.kids = null; }
      if (this.table <= 0 && this.spare && !this.over) { this.spare = 0; this.table = this.tableMax * .3; this.ev.push({ e: 'spare' }); }
      if (this.table <= 0) { this.table = 0; this.over = 'lose'; } else if (this.quota <= 0 && this.n === 0 && !(this.guest && this.guest.st === 0 && this.guest.t < 20) && !(this.guestAt < 1)) this.over = 'win';
      if (!this.over && this.bonus) { this.bonus = 0; const o = this.offer(); if (o.length) { this.choice = o; this.lucky = true; } }
      if (!this.over && !this.choice && this.picks < this.pickN && this.def.n - this.left() >= this.pickAt(this.picks)) { this.picks++; const o = this.offer(); if (o.length) this.choice = o; }
    }
    // 各張地圖自己的規矩，還有路過的不速之客
    inWater(x, y) { const w = this.wet; return w && (w.ax ? x : y) * w.side > w.b; }
    rules(dt) {
      const R = this.def.rule, T = this.t; let spin = 0;
      if (this.B || this.burstW) { this.wet = this.tideNext = null; } else if (R === 'tide') { const c = T % 17, n = T / 17 | 0, side = n % 2 ? 1 : -1, ax = this.view.hw >= this.view.hh, E = ax ? this.EX + 20 : side < 0 ? -this.EY0 + 20 : this.EY1 + 20, k = T < 0 || c < 8.5 ? 0 : c < 10.5 ? (c - 8.5) / 2 : c < 15 ? 1 : (17 - c) / 2; if (T > 0 && c >= 6 && c - dt < 6) this.ev.push({ e: 'tide', side, ax }); this.tideNext = c >= 5.6 && c < 8.6 && T > 0 ? { side, ax } : null; this.wet = k > 0 ? { side, ax, k, b: E + (34 - E) * (1 - (1 - k) * (1 - k)) } : null; }
      if (R === 'spin') { const h = this.def.t * .5, dir = T < h ? 1 : -1; if (T > h && T - dt <= h) this.ev.push({ e: 'respin' }); spin = dir * .8; for (const g of this.gates) Object.assign(g, gateAt(g.a - dir * .13 * dt, this.view)); }
      if (this.special && T / this.def.t > this.specialAt) { const k = this.special; this.special = ''; if (k === 'cat') { const d = Math.random() < .5 ? 1 : -1; this.cat = { x: -d * (this.EX + 30), y: (Math.random() - .5) * 260, d, t: 0, love: 0 }; this.ev.push({ e: 'cat' }); } if (k === 'cop') { this.cop = { t: 7, a: 0 }; this.ev.push({ e: 'cop' }); } }
      if (this.cat) { const c = this.cat; c.t += dt; if (c.love <= 0) c.x += c.d * dt * 62; c.love = Math.max(0, c.love - dt * .5); c.y += Math.sin(c.t * 1.3) * dt * 14; if (Math.abs(c.x) > this.EX + 60) this.cat = null; }
      if (this.cop) { const p = this.cop; p.t -= dt; p.a += dt * 2.1; if (p.t <= 0) { this.cop = null; this.ev.push({ e: 'copgone' }); } }
      return spin;
    }
    pet(x, y, r) { const c = this.cat; if (!c || Math.hypot(c.x - x, c.y - y) > r + 20) return; c.love += .3; if (c.love < 1) return; let b = null, bd = 1e9; for (const s of this.carts) { const d = Math.hypot(s.x - c.x, s.y - c.y); if (d < bd && !s.cat) { bd = d; b = s; } } if (b) b.cat = true; this.cat = null; this.catGot = true; this.ev.push({ e: 'catgot', x: b ? b.x : x, y: b ? b.y : y }); }
    // 一片火：踩到就著火
    flame(x, y, r, t = 1.6) { if (this.fires.length < 90) this.fires.push({ x, y, r, t, cd: Math.random() * .2 }); }
    burnFires(dt) { const B = this.st.base; for (const f of this.fires) { f.t -= dt; if ((f.cd -= dt) <= 0) { f.cd = .3; this.each(f.x, f.y, f.r, i => { this.ignite(i, B * .55, 2.5); this.feed(i, B * .3, 'fire'); }); } } this.fires = this.fires.filter(f => f.t > 0); }
    // 鬼仙：貼近收魂，魂越多漩渦越大；集滿放龍，龍頭追著你的游標
    xian(dt, R) {
      const X = this.xi, P = this.ptr, D = this.dragon; for (const b of this.bolts) { b.t += dt; if (b.i < this.n && this.uid[b.i] === b.id) { b.tx = this.x[b.i]; b.ty = this.y[b.i]; } if (b.t >= b.T) { this.each(b.tx, b.ty, 38, i => this.feed(i, R.dmg * R.rate * .34 * HM.bolt, 'rice')); this.ev.push({ e: 'wisp', x: b.tx, y: b.ty }); } } this.bolts = this.bolts.filter(b => b.t < b.T);
      this.wisps(dt); if (D) { this.fly(dt, R); X.x = D.x; X.y = D.y; return; }
      this.follow(X, dt, .03, 0, -84);
      if ((X.cd -= dt) > 0 || this.t < 0 || this.daze > 0) return; X.cd = .12; const rr = this.soulR(), cr = Math.random() < R.crit ? 4 : 1; const S = this.sweep(X, rr, i => this.feed(i, R.dmg * R.rate * .12 * HM.xian * (.75 + .5 * X.q) * cr, 'rice')), h = S.size; if (S.gold) this.hitGold(this.gold.x, this.gold.y, 30, R.dmg * R.rate * .2); if (h) { this.ev.push({ e: 'bump', x: X.x, y: X.y, n: h, v: .4 }); this.count(.12 * R.rate, X.x, X.y); if (Math.random() < .3) this.ev.push({ e: 'soul', x: X.x, y: X.y }); }
    }
    wisps(dt) { const X = this.xi; if (this.t > 0 && (this.wisp = (this.wisp || 0) - dt) <= 0) { this.wisp = .34; const seen = []; for (let j = 0; j < 4; j++) { const a = j * 1.57 + this.t, i = this.target(Math.cos(a) * 110, Math.sin(a) * 110, 170); if (i >= 0 && !seen.includes(i)) { seen.push(i); this.bolts.push({ x: X.x, y: X.y, t: 0, T: .32, i, id: this.uid[i], tx: this.x[i], ty: this.y[i] }); } } } }
    soulR() { return this.st.rice.r * (1.25 + .6 * this.xi.q); }
    soul() { const X = this.xi; if (this.hero !== 'xian' || this.dragon || X.q >= 1) return; X.q = Math.min(1, X.q + 1 / Math.max(9, Math.min(230, this.def.n * .045))); if (X.q >= 1) this.ev.push({ e: 'ready' }); }
    summon() { const X = this.xi; if (this.hero !== 'xian' || this.dragon || X.q < 1 || this.over || this.t < 0 || this.daze > 0 || this.calm) return false; X.q = 0; const a = Math.atan2(this.ptr.y - X.y, this.ptr.x - X.x) || 0; this.dragon = { x: X.x, y: X.y, vx: 0, vy: 0, a, t: 6.5, T: 6.5, tr: Array.from({ length: 40 }, (_, i) => { const q = i * .32, d = 12 + i * 3.4; return [X.x - Math.cos(a + q) * d, X.y - Math.sin(a + q) * d]; }).flat(), cd: 0, w: 0 }; const R = this.st.rice; for (let i = 0; i < this.n; i++) { const dx = this.x[i] - X.x, dy = this.y[i] - X.y, d = Math.hypot(dx, dy) || 1; if (d > 270) continue; this.feed(i, R.dmg * 7, 'dragon'); this.chill(i, 1.1); if (this.type[i] !== 5 && this.type[i] !== 9) { this.kx[i] += dx / d * 330; this.ky[i] += dy / d * 330; } } this.ev.push({ e: 'dragon', x: X.x, y: X.y }); return true; }
    fly(dt, R) {
      const D = this.dragon; D.t -= dt; D.w += dt; const m = this.follow(D, dt, .045, Math.cos(D.w * 1.4) * 200, Math.sin(D.w * 1.4) * 180); if (m > .5) { let d = Math.atan2(D.vy, D.vx) - D.a; d = Math.atan2(Math.sin(d), Math.cos(d)); D.a += d * (1 - Math.exp(-dt / .05)); } if (m > 1.5 || !D.tr.length)
      D.tr.unshift(D.x, D.y); if (D.tr.length > 420) D.tr.length = 420; const L = this.body(); if ((D.cd -= dt) <= 0) {
        D.cd = .1; const q = R.dmg * R.rate * .1 * HM.dragon, cr = Math.random() < R.crit ? 4 : 1, bit = (x, y, r, m) => this.each(x, y, r, i => { this.feed(i, q * m * cr, 'dragon'); if (this.rx.h_ice) this.chill(i, 1.2); }); this.sweep(D, R.r * 1.2, i => { this.feed(i, q * 2.4 * cr, 'dragon'); if (this.rx.h_ice) this.chill(i, 1.2); }); this.hitGold(D.x, D.y, R.r, R.dmg * 2); for (let i = 2; i < L.length; i += 2) bit(L[i][0], L[i][1], R.r * .62, .7); if (this.rx.h_fire) for (let i = 1; i < L.length; i += 5) this.flame(L[i][0], L[i][1], 34, 1.4); this.count(.5, D.x, D.y); this.ev.push({ e: 'bump', x: D.x, y: D.y });
      } if (D.t <= 0) { this.xi.vx = this.xi.vy = 0; this.xi.hx = null; this.dragon = null; this.ev.push({ e: 'dragonend', x: D.x, y: D.y, L }); }
    }
    // 龍身：沿著龍頭走過的路，每 21 單位一節
    body() { const D = this.dragon, o = [], T = D.tr; let need = 24, x = D.x, y = D.y; const max = Math.min(26, 5 + D.w * 40); for (let i = 2; i < T.length && o.length < max; i += 2) { const dx = T[i] - x, dy = T[i + 1] - y, l = Math.hypot(dx, dy); if (l >= need) { const a = Math.atan2(-dy, -dx); x += dx * need / l; y += dy * need / l; { const w = Math.sin(D.w * 7 - o.length * .55) * Math.min(9, o.length * .8); o.push([x - Math.sin(a) * w, y + Math.cos(a) * w, a]); } need = 21; i -= 2; } } return o; }
    // 夜市貓：一群貓追游標，靠近鬼就撲
    herd(dt, R) {
      const P = this.dz ? { ...this.dz, on: true } : this.ptr, zoom = this.rx.h_zoom ? 1.5 : 1, tx = P.on ? P.x : 0, ty = P.on ? P.y : 80;
      for (let j = 0; j < this.cats.length; j++) {
        const c = this.cats[j]; let gx = tx + Math.cos(j * 2.4) * R.r * .62, gy = ty + Math.sin(j * 2.4) * R.r * .62; let q = -1, bd = 1e9; this.each(c.x, c.y, 64, (i, d2) => { if (d2 < bd) { bd = d2; q = i; } }); if (q >= 0 && Math.hypot(this.x[q] - tx, this.y[q] - ty) < R.r * 1.5) { gx = this.x[q]; gy = this.y[q]; }
        const dx = gx - c.x, dy = gy - c.y, d = Math.hypot(dx, dy) || 1, v = Math.min(1500, d * 17) * zoom, k = 1 - Math.exp(-dt / .025); c.vx += (dx / d * v - c.vx) * k; c.vy += (dy / d * v - c.vy) * k; c.x += c.vx * dt; c.y += c.vy * dt; if (Math.abs(c.vx) > 20) c.f = c.vx < 0 ? -1 : 1;
        if ((c.cd -= dt) <= 0 && this.t > 0 && this.daze <= 0) { c.cd = .2 / zoom; const rr = R.r * .5, cr = Math.random() < R.crit ? 4 : 1; let h = 0; this.each(c.x, c.y, rr, i => { h++; this.feed(i, R.dmg * R.rate * .2 * HM.cat * cr, 'rice'); }); this.hitGold(c.x, c.y, rr, R.dmg * R.rate * .09); if (h) { c.hop = 1; if (j === 0) this.ev.push({ e: 'bump', x: c.x, y: c.y, n: h, v: .3 }); this.count(.045 * R.rate, c.x, c.y); } } c.hop = Math.max(0, (c.hop || 0) - dt * 5);
      }
    }
    // 紅圈、金圈、水牆、紙錢；真正的規則寫在 boss.js
    zone() { }
    extras(dt) {
      const B = this.st.base, T = this.tick, C = CARDS, l1 = this.c('scooter'), l2 = this.c('parade'), l3 = this.c('rain'), l4 = this.c('pearl'), l5 = this.c('lion'), heavy = i => this.type[i] === 5 || this.type[i] === 9;
      const X = this.rx, shove = (i, f) => { if (heavy(i)) return; f *= this.F; const d = Math.hypot(this.x[i], this.y[i]) || 1; this.kx[i] += this.x[i] / d * f; this.ky[i] += this.y[i] / d * f; };
      for (const s of this.scoot) { s.a += dt * 1.5; { const j = X.jam ? .95 + .52 * Math.sin(s.a * 1.7 + this.scoot.indexOf(s) * 1.9) : 1; s.x = Math.cos(s.a) * 236 * j; s.y = Math.sin(s.a) * 230 * j; } if (this.t > 0) { if (X.fireride && (s.f = (s.f || 0) - dt) <= 0) { s.f = .2; this.flame(s.x, s.y, 26, 1.3); } if (X.cartrain && (s.b = (s.b || 0) - dt) <= 0) { s.b = 1; this.later.push([.3, [s.x, s.y, 52, B * 2.6, 'rain']]); } } if ((s.cd -= dt) <= 0) { s.cd = .1; let h = 0; this.each(s.x, s.y, C.scooter.r[l1], i => { h++; this.feed(i, B * C.scooter.dmg[l1], 'scooter'); shove(i, 90); if (l1 === 4 && !heavy(i)) this.stun[i] = Math.max(this.stun[i], .7); }); if (h) this.ev.push({ e: 'vroom', x: s.x, y: s.y }); } }
      if (l2 >= 0 && (T.parade -= dt) <= 0 && this.n) {
        T.parade = C.parade.cd[l2]; const q = this.crowd(0, 0, 330), a0 = q < 0 ? Math.random() * 6.28 : Math.atan2(this.y[q], this.x[q]) + 1.57, o = q < 0 ? 0 : Math.min(170, Math.hypot(this.x[q], this.y[q])), R = Math.hypot(Math.min(700, this.view.hw), Math.min(700, this.view.hh)) + 60;
        for (let j = 0; j < C.parade.n[l2]; j++) { const a = a0 + j * 1.57, c = Math.cos(a), n = Math.sin(a), sg = Math.random() < .5 ? 1 : -1; this.sedans.push({ x: n * o - c * R * sg, y: -c * o - n * R * sg, vx: c * 400 * sg, vy: n * 400 * sg, life: R * 2 / 400, cd: 0 }); if (X.escort) for (const o of [-85, 85]) this.lions.push({ x: n * o - c * R * sg + n * 0, y: -c * o - n * R * sg, vx: c * 430 * sg, vy: n * 430 * sg, life: R * 2 / 430, cd: 0, rot: 0, g: 1.2 }); } this.ev.push({ e: 'sedan' });
      }
      for (const s of this.sedans) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; if (X.bombard && (s.b = (s.b || 0) - dt) <= 0) { s.b = .15; this.booms.push([s.x + Math.random() * 120 - 60, s.y + Math.random() * 120 - 60, 50, B * 2.4, 'rain']); } if ((s.cd -= dt) <= 0) { s.cd = .08; this.each(s.x, s.y, C.parade.r[l2], i => { this.feed(i, B * C.parade.dmg[l2], 'parade'); shove(i, 130); }); } } this.sedans = this.sedans.filter(s => s.life > 0);
      if (l3 >= 0 && (T.rain -= dt) <= 0 && this.n) { T.rain = C.rain.cd[l3]; for (let j = 0; j < C.rain.n[l3]; j++) { const q = this.crowd(0, 0, 420); if (q >= 0) { const b = [this.x[q] + Math.random() * 30 - 15, this.y[q] + Math.random() * 30 - 15, C.rain.r[l3], B * C.rain.dmg[l3], 'rain']; this.booms.push(b); if (l3 === 4) this.later.push([.35, b]); } } }
      if (l4 >= 0 && (T.pearl -= dt) <= 0 && this.n) { T.pearl = C.pearl.cd[l4]; const N = C.pearl.n[l4], o = Math.random(); for (let j = 0; j < N; j++) { const a = (j + o) / N * 6.283; this.shots.push({ k: 1, x: 0, y: -14, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, life: .85, dmg: B * C.pearl.dmg[l4], pierce: 2, r: 6, last: 0, a: 0, own: 1 }); } this.ev.push({ e: 'shoot', k: 1 }); }
      if (l5 >= 0 && (T.lion -= dt) <= 0 && this.n) { T.lion = C.lion.cd[l5]; for (let j = 0; j < C.lion.n[l5]; j++) { const q = this.crowd(0, 0, 400), a = q < 0 ? Math.random() * 6.28 : Math.atan2(this.y[q], this.x[q]); this.lions.push({ x: Math.cos(a) * 40, y: Math.sin(a) * 40, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, life: 2.3, cd: 0, rot: 0 }); } this.ev.push({ e: 'lion' }); }
      for (const s of this.lions) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; s.rot += dt * 8 * Math.sign(s.vx || 1); s.g = s.g || 1; if (X.firelion && (s.f = (s.f || 0) - dt) <= 0) { s.f = .12; this.flame(s.x, s.y, 30 * s.g, 1.8); } if ((s.cd -= dt) <= 0) { s.cd = .1; const f0 = this.fed, l5 = Math.max(0, this.c('lion')); this.each(s.x, s.y, C.lion.r[l5] * s.g, i => { this.feed(i, B * C.lion.dmg[l5], 'lion'); shove(i, 60); }); if (X.snowball) s.g = Math.min(2.8, s.g + (this.fed - f0) * .05); } } this.lions = this.lions.filter(s => s.life > 0);
      for (const q of this.later) q[0] -= dt; for (const q of this.later) if (q[0] <= 0) this.booms.push(q[1]); this.later = this.later.filter(q => q[0] > 0);
      const b = this.booms; this.booms = []; for (const [x, y, r, d, src] of b) { this.each(x, y, r, i => { this.feed(i, d, src); if (src[0] === '~') { if (X.coldboom) this.chill(i, 1); if (X.hotpot) this.ignite(i, B * .6, 3); } }); this.ev.push({ e: src === 'shatter' ? 'shatter' : src === 'rain' ? 'pop' : 'chain', x, y, r }); }
    }
  }
  g.GAME = { DEALS, DK, dealsOwed, dealOffer, dealTake, BOSSHP, brief, RX, reacts, HEROES, HK, HM, MAPS, CARDS, SLOTN, PERKS, HPM, homeL, offer, openN, Sim, NODES, NODE, NIGHTS, GHOST, KINDS, derive, costOf, nightDef, gatesFor, CELL, GN, HALF };
})(typeof window === 'undefined' ? globalThis : window);
