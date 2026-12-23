// 配音：名單、播放、存在這台裝置裡的錄音。正式檔案放在 VOICE_FILES
(function (g) {
  // who：誰說的；t：意思（照家裡的講法講就好）；w：什麼時候會聽到；line：對到劇情裡哪一句
  const VO = [
    { id: 'ama_start', who: '阿嬤', t: '來，吃飽沒？坐。', w: '每一夜開市' },
    { id: 'ama_win', who: '阿嬤', t: '都吃飽了，好。', w: '全部餵飽的時候' },
    { id: 'ama_lose', who: '阿嬤', t: '沒關係，明天再煮。', w: '供桌被吃光的時候' },
    { id: 'ama_boss', who: '阿嬤', t: '哎唷，來了一個大的！', w: '鬼王出場' },
    { id: 'ama_crack', who: '阿嬤', t: '快！趁現在！', w: '鬼王露出破綻' },
    { id: 'ama_ouch', who: '阿嬤', t: '哎唷！', w: '被鬼抓到' },
    { id: 'zhou', who: '老周', t: '又是你啊。今天也很忙。', w: '第二次遇到老周', line: '又是你啊。今天也很忙。' },
    { id: 'didi', who: '阿弟（小孩）', t: '我沒有亂跑喔。', w: '第一次遇到阿弟', line: '我沒有亂跑喔。' },
    { id: 'chun', who: '春枝', t: '你吃飽沒？坐，我去添飯。', w: '第一次遇到春枝', line: '你吃飽沒？坐，我去添飯。' },
    { id: 'tuzi', who: '兔子裡的人', t: '下班了。', w: '送走兔子的時候', line: '下班了。' },
    { id: 'agong1', who: '阿公', t: '不要跟她說我來過。', w: '第二次遇到阿公', line: '……不要跟她說我來過。' },
    { id: 'agong2', who: '阿公', t: '軟了一點。她現在牙齒不好了吧。', w: '送走阿公的時候', line: '軟了一點。她現在牙齒不好了吧。' },
    { id: 'king', who: '餓鬼大王（聲音越低越好）', t: '還是餓。', w: '最後一隻王', line: '還是餓。' },
  ];
  const open = () => new Promise((ok, no) => { const q = indexedDB.open('ghost-voice', 1); q.onupgradeneeded = () => q.result.createObjectStore('v'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const run = (mode, fn) => open().then(d => new Promise((ok, no) => { const t = d.transaction('v', mode), r = fn(t.objectStore('v')); t.oncomplete = () => { ok(r && r.result); d.close(); }; t.onerror = () => no(t.error); }));
  const DB = { put: (k, b) => run('readwrite', s => s.put(b, k)), del: k => run('readwrite', s => s.delete(k)), get: k => run('readonly', s => s.get(k)) };
  const own = {}, LINE = Object.fromEntries(VO.filter(v => v.line).map(v => [v.line, v.id])), raw = {}, buf = {};
  // 先看這台裝置自己錄的，沒有才用正式檔
  async function load() { for (const v of VO) { try { const b = await DB.get(v.id); if (b) { raw[v.id] = await b.arrayBuffer(); own[v.id] = 1; continue; } } catch { } const f = (g.VOICE_FILES || {})[v.id]; if (f) try { raw[v.id] = await (await fetch(f)).arrayBuffer(); } catch { } } }
  // 錄音開頭常有一段空白，跳過去才不會慢半拍
  const lead = b => { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * 2); for (let i = Math.floor(b.sampleRate * .25); i < n; i++) if (Math.abs(d[i]) > .035) return Math.max(0, i / b.sampleRate - .07); return 0; };
  let cur = null; const last = {};
  function say(id, gap = 0) {
    const ac = g.SND && g.SND.ctx; if (!ac || ac.state !== 'running' || !g.SND.on.sfx || !raw[id] && !buf[id]) return false; const now = ac.currentTime; if (gap && now - (last[id] || -99) < gap) return false; last[id] = now;
    const go = b => { if (cur) try { cur.stop(); } catch { } const s = ac.createBufferSource(), q = ac.createGain(); s.buffer = b; q.gain.value = own[id] ? 1.6 : 1.15; s.connect(q); q.connect(ac.destination); const at = own[id] ? lead(b) : 0; s.start(0, at); cur = s; g.SND.duck(b.duration - at); s.onended = () => { if (cur === s) cur = null; }; };
    if (buf[id]) go(buf[id]); else ac.decodeAudioData(raw[id].slice(0)).then(b => { buf[id] = b; go(b); }).catch(() => { }); return true;
  }
  g.VOICE = { VO, DB, load, say, line: t => LINE[t] && say(LINE[t]) };
  if (g.SND) load();
})(window);
