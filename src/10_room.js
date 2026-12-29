// ============================================================
// 10_room.js — 초대 방 (v45.5): 6자리 숫자 코드로 모이는 최대 30명(전원 사람) 방 — 랭크 · 경험치 · 기록과 상관없는 재미용
//  · 만들기는 레벨 15 이상, 들어가기는 제한 없음. 방을 만든 사람(owner = 방장)이 모드를 고르고 시작한다. 방장이 나가면 먼저 들어온 사람이 방장
//  · 연결: 별 모양 — 서버 역할 기기(hub) 하나에 모두가 직접 연결(WebRTC) 하나씩. 명단 · 모드 · 시작 알림 · 경기 상태가 모두 이 연결 위로 다닌다
//     경기마다 새로 신호를 주고받지 않고 같은 연결에 경기 채널(r|경기 · u|경기)만 새로 연다 (10_net.js roomDc) — 30명이 동시에 신호를 주고받으면 서버 실시간 메시지 한도를 넘기 때문
//     hub 는 방장과 다를 수 있다: 가장 좋은 기기(10_netpow.js)가 1.3배 넘게 좋으면 로비에서 미리 옮긴다 (모두가 새 기기에 이어진 것을 확인한 뒤에만 — 하나라도 안 되면 그대로)
//     경기 방장(Net.cfg.host)은 늘 hub 와 같다 — 바뀌면 여기서 Net.roomHost 로 알린다
//  · 첫 연결 신호: 사람마다 무작위 이름의 우편함(실시간 채널 ld-room-<32자>)만 듣고, 보낼 때는 REST 로 그 우편함에만 (한 통 = 보냄 1 + 받음 1)
//     ICE 후보를 다 모은 뒤 한 통에 담는다 — 한 사람이 들어오는 데 두 통(제안 kn · 답 an). hub 를 옮길 때의 신호는 지금 연결을 거쳐(rt) 서버를 쓰지 않는다
//  · hub 가 끊기면: 한 번 다시 걸어 보고 → 서버(supabase/room.sql room_take)가 한 사람에게만 이어받기를 허락 → 나머지는 room_who 로 새 문(door)을 알아 다시 건다
//  · 직접 연결이 안 되는 사람: 우편함 중계로 RELAY_MAX 명까지 (실시간 메시지 한도) — 넘으면 까닭을 알리고 들이지 않는다
// ============================================================
const Room = (() => {
  const MAX = 30, MIN_LV = 15, RELAY_MAX = 2, STUN_WAIT = 1600, INST = Math.random().toString(36).slice(2, 10);   // INST: 이 화면(페이지) — 새로고침하면 달라진다
  const SHELF = 'ldRoom';   // 새로고침해도 방으로 돌아오게 (sessionStorage — 탭을 닫으면 사라짐)
  let R = null, boxEnd = null, clN = 0, cl = 0, memSent = '', memT = 0, holdT = 0, orphT = 0, opQ = null;   // cl: 서버에 '내가 이어받음' 을 알리는 중(번호) — 그동안 살아 있음(beat)을 보내지 않는다 · memSent: 서버에 올린 명단
  // R: { id, code, owner, hub, ep, set, mid, members: [{ uid, name, lv, pw, st, ib, in(INST), dv, rl(중계), aw(끊김) }] }
  let busy = null;     // 만드는 · 들어가는 중: { what: 'open' | 'join' | 'back', t, code }
  let ib = null, ibCh = null, ibOk = false;
  const links = new Map(), looks = new Map(), banned = new Set(), gate = new Map();   // links: uid → 연결 · looks: uid → 외형 · gate: 경기 번호 → 채널을 기다리는 곳(10_net.js)
  let dirty = false, beatT = 0, beatKey = '', downT = 0, whoT = 0, takeT = 0, lastTick = 0, mineKey = '', cand = null, badHub = new Set(), wait = new Map(), quietT = 0, startT = -99, lastCfg = null, down = false;
  const now = () => performance.now() / 1000, me = () => Cloud.uid, sb = () => Cloud.client();
  const hex = (n) => { const b = new Uint8Array(n); crypto.getRandomValues(b); return [...b].map((x) => x.toString(16).padStart(2, '0')).join(''); };
  const isHub = () => !!R && R.hub === me(), isOwner = () => !!R && R.owner === me(), mem = (uid) => (R ? R.members.find((m) => m.uid === uid) || null : null);
  const up = (L) => !!L && L.up, note = (t, k) => { if (G.state === 'play') HUD.toast(t, k || 'info'); else if (!RoomUI.say(t, k === 'warn' ? 'bad' : k)) HUD.lobbyNote(t); };
  const paint = () => { try { RoomUI.render(); } catch (e) { console.warn('방 화면', e); } };
  const rpc = async (fn, a) => { const c = sb(); if (!c) throw new Error('서버에 연결되어 있지 않습니다'); const { data, error } = await c.rpc(fn, a); if (error) { const e = new Error(error.message || fn); e.code = error.code; throw e; } return data; };
  const srvMsg = (e) => (e && (e.code === 'PGRST202' || /could not find the function/i.test(e.message || '')) ? '초대 방 서버가 아직 준비되지 않았습니다 — 잠시 뒤 다시 해 주세요' : LD_DEMO ? '데모에서는 초대 방을 쓸 수 없습니다' : '서버에 연결하지 못했습니다 — 인터넷을 확인하고 다시 해 주세요');

  // ---------- 모드 (방장이 고름) ----------
  const DEF = { game: 'brawl', arena: 'random', map: 'kalden', squad: 'solo', mode: 'classic', time: 'day' };
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  function cleanSet(s) {
    const o = Object.assign({}, DEF, s && typeof s === 'object' ? s : {}); if (!has(GAME_TYPES, o.game) || isSoloGame(o.game)) o.game = DEF.game;
    if (o.arena !== 'random' && !(isDmGame(o.game) && modeArenas(o.game).includes(o.arena))) o.arena = 'random';
    if (!has(MAPS, o.map) || MAPS[o.map].arena) o.map = Object.keys(MAPS).find((k) => !MAPS[k].arena); if (!has(TEAM_MODES, o.squad)) o.squad = 'solo'; if (!has(MODES, o.mode)) o.mode = Object.keys(MODES)[0]; if (!has(TIMES, o.time)) o.time = 'day';
    return { game: o.game, arena: o.arena, map: o.map, squad: o.squad, mode: o.mode, time: o.time };
  }
  // 이 인원으로 시작할 수 있나 → 안 되는 까닭 (되면 '')
  function why(set, n) {
    if (n < 2) return '두 명부터 시작할 수 있습니다';
    if (isDuel(set.game)) { const k = dmTeamSize(set.game) * 2; return n === k ? '' : `${GAME_TYPES[set.game].name}은 ${k}명일 때만 할 수 있습니다 (지금 ${n}명)`; }
    if (!isDmGame(set.game) && n <= TEAM_MODES[set.squad].size) return `${TEAM_MODES[set.squad].name}는 팀이 둘 이상 나오게 ${TEAM_MODES[set.squad].size + 1}명부터 할 수 있습니다`;
    return '';
  }
  const split = (n) => [Math.ceil(n / 2), Math.floor(n / 2)];

  // ---------- 우편함 · 신호 ----------
  const tp = (k) => (LD_DEMO ? DemoBox.topic('ld-room-' + k) : 'ld-room-' + k);
  function openBox() {
    if (ibCh && ibOk) return Promise.resolve(true);
    closeBox(); ib = hex(16);
    return new Promise((ok) => {
      const c = sb(); if (!c) { ok(false); return; } let done = false; const end = (v) => { if (!done) { done = true; if (boxEnd === end) boxEnd = null; ok(v); } }; boxEnd = end;
      const ch = ibCh = c.channel('ld-room-' + ib, { config: { broadcast: { self: false } } });
      ch.on('broadcast', { event: 'm' }, (m) => { if (ibCh === ch) onPost(m && m.payload); });
      ch.subscribe((st) => { if (ibCh !== ch) return; ibOk = st === 'SUBSCRIBED'; if (ibOk) end(true); });
      setTimeout(() => end(false), 9000);
    });
  }
  function closeBox() { if (ibCh && sb()) try { sb().removeChannel(ibCh); } catch (e) { /* */ } ibCh = null; ibOk = false; ib = null; const e = boxEnd; boxEnd = null; if (e) e(false); }   // 기다리던 열기(openBox)도 바로 끝낸다 (취소한 뒤 늦게 끝나 다음 시도를 망치지 않게)
  // 조금 뒤 끊기: 그때도 같은 방이고 내가 서버 역할이 아니며 지금 서버 역할 기기가 아닌 연결만 (그사이 다시 내가 맡았으면 모두 쓰는 연결이다)
  function later(Ls, ms) { const id = R && R.id, A = [...Ls]; setTimeout(() => { if (!R || R.id !== id || isHub()) return; for (const L of A) if (!L.dead && L.uid !== R.hub && !(cand && L.uid === cand.uid)) kill(L); }, ms); }
  async function post(to, m) {
    if (!to || !/^[0-9a-f]{32}$/.test(to)) return false;
    const body = JSON.stringify({ messages: [{ topic: tp(to), event: 'm', payload: Object.assign({}, m, { from: me() }), private: false }] });
    let tok = CLOUD_CFG.key; try { const s = await sb().auth.getSession(); if (s.data.session) tok = s.data.session.access_token; } catch (e) { /* */ }
    for (let i = 0; i < 2; i++) {
      try { const r = await fetch(CLOUD_CFG.url + '/realtime/v1/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CLOUD_CFG.key, Authorization: 'Bearer ' + tok }, body }); if (r.ok) return true; if (r.status !== 429 && r.status < 500) { console.warn('초대 방 신호', r.status); return false; } } catch (e) { /* 다시 */ }
      await new Promise((r) => setTimeout(r, 500 + Math.random() * 700));
    }
    return false;
  }
  // 신호 한 통: 그 사람과 이미 이어져 있으면 그 연결로 · 지금 hub 를 거칠 수 있으면 거쳐서(rt) · 아니면 우편함으로
  function signal(uid, box, m) {
    const d = links.get(uid); if (up(d) && !d.relay) { ctl(d, { k: 'rt', m }); return true; }
    if (!isHub()) for (const L of links.values()) if (up(L) && !L.relay && L.uid !== uid && L.hub) { ctl(L, { k: 'rt', to: uid, m }); return true; }
    post(box, m); return false;
  }

  // ---------- 연결 ----------
  function newLink(uid, box) { const old = links.get(uid); if (old) kill(old); const L = { uid, ib: box, pc: null, c: null, up: false, relay: false, t0: now(), rx: now(), sid: 0, dcs: new Map(), try: 0, hub: false }; links.set(uid, L); return L; }
  function kill(L) { L.dead = true; L.up = false; try { if (L.c) L.c.onclose = L.c.onmessage = null; if (L.pc) { L.pc.ondatachannel = L.pc.onconnectionstatechange = null; L.pc.close(); } } catch (e) { /* */ } if (links.get(L.uid) === L) links.delete(L.uid); }
  function mkPc(L) {
    const pc = L.pc = new RTCPeerConnection({ iceServers: NET_ICE });
    pc.ondatachannel = (e) => { if (e.channel.label === 'c') setC(L, e.channel); else onDc(L, e.channel); };
    pc.onconnectionstatechange = () => { if (L.pc === pc && !L.dead && pc.connectionState === 'failed') lost(L, 'failed'); };
    return pc;
  }
  function gathered(pc) { return new Promise((ok) => { if (pc.iceGatheringState === 'complete') { ok(); return; } const t = setTimeout(ok, STUN_WAIT); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); }); }
  function setC(L, c) {
    L.c = c; c.onopen = () => { if (!L.dead) linkUp(L); }; c.onclose = () => { if (!L.dead) lost(L, 'closed'); };
    c.onmessage = (e) => { L.rx = now(); if (L.dead) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m && typeof m === 'object') onCtl(L, m); };
    if (c.readyState === 'open') linkUp(L);
  }
  // 경기 채널: 받는 쪽이 아직 경기를 열기 전일 수 있으므로 온 것을 모아 두었다가 넘긴다 (take)
  function onDc(L, ch) {
    ch.binaryType = 'arraybuffer'; const mid = ch.label.slice(2), o = { ch, buf: [] }; ch.onmessage = (e) => { if (o.buf.length < 400) o.buf.push(e.data); };
    const g = gate.get(mid); if (g && g.uid === L.uid) { g.cb(ch, []); return; } L.dcs.set(ch.label, o); if (L.dcs.size > 6) L.dcs.delete(L.dcs.keys().next().value);
  }
  function take(uid, mid, cb) { gate.clear(); gate.set(mid, { uid, cb }); const L = links.get(uid); if (L) for (const k of ['r|' + mid, 'u|' + mid]) { const o = L.dcs.get(k); if (o) { L.dcs.delete(k); cb(o.ch, o.buf); } } }
  const link = (uid) => { const L = links.get(uid); return up(L) ? L : null; };
  function ctl(L, o) { if (!L) return; if (L.relay) { post(L.ib, { k: 'ct', o }); return; } if (L.c && L.c.readyState === 'open') try { L.c.send(JSON.stringify(o)); } catch (e) { console.warn('방 연결', e); } }
  const all = (o, but) => { const s = JSON.stringify(o); for (const L of links.values()) if (up(L) && L.uid !== but) { if (L.relay) post(L.ib, { k: 'ct', o }); else if (L.c && L.c.readyState === 'open') try { L.c.send(s); } catch (e) { /* */ } } };

  // 걸기 (들어가는 사람 → hub)
  async function dial(uid, box, relay) {
    const L0 = links.get(uid), n = L0 ? L0.try + 1 : 1, L = newLink(uid, box); L.try = n; L.saw = !!L0 && (L0.saw || !!L0.got); L.hub = true; L.sid = hex(6); const sid = L.sid;
    const kn = { k: 'kn', sid, ib, in: INST, v: NET_VER, id: R ? R.id : undefined, ep: R ? R.ep : undefined, m: mini(), sdp: undefined, rl: relay ? 1 : undefined };
    if (relay) { L.ask = true; post(box, kn); return; }
    try {
      const pc = mkPc(L); setC(L, pc.createDataChannel('c', { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (L.dead) return;
      kn.sdp = pc.localDescription.sdp; L.t0 = now(); if (signal(uid, box, kn)) setTimeout(() => { if (!L.dead && !L.up && !L.got) post(box, kn); }, 1800);   // 거쳐 보낸 것은 가다가 없어질 수 있다 → 답이 없으면 우편함으로도
    } catch (e) { console.warn('방 연결 걸기', e); if (!L.dead) { L.t0 = -99; L.err = true; } }
  }
  // 받기 (hub · 다음 hub 로 정해진 기기)
  async function onKnock(m) {
    const uid = m.from; if (!R || typeof uid !== 'string' || uid === me() || typeof m.sid !== 'string') return;
    if (!isHub() && !(cand && cand.uid === me())) {
      if ((m.ep | 0) < R.ep) { const o = { k: 'no', sid: m.sid, why: 'mv', h: R.hub, e: R.ep, d: (mem(R.hub) || {}).ib }; if (m.via) ctl(m.via, { k: 'rt', to: uid, m: o }); else post(m.ib, o); }
      else if (mem(uid)) { m.at = now(); wait.set(uid, m); }   // 곧 hub 가 된다는 말을 나보다 먼저 들은 사람 → 내가 되면 받는다
      return;
    }
    const no = (y) => { const o = { k: 'no', sid: m.sid, why: y }; if (m.via) ctl(m.via, { k: 'rt', to: uid, m: o }); else post(m.ib, o); };
    const M = mem(uid), old = links.get(uid);
    if (m.v !== NET_VER) { no('ver'); return; }
    if (banned.has(uid)) { no('kick'); return; }
    if (M && old && up(old) && M.in !== m.in && now() - old.rx < 5) { no('dup'); return; }   // 같은 계정이 다른 화면에서 이미 들어와 있음
    if (!M) {
      if (R.members.length + [...links.values()].filter((L) => !mem(L.uid) && !L.dead).length >= MAX) { no('full'); return; }
      if (inGame()) { no('game'); return; }
    }
    if (old && old.sid === m.sid) { if (old.ans && !old.up) post(m.ib, old.ans); return; }   // 같은 신호가 두 번 → 답이 가다가 없어졌을 수 있으니 우편함으로 한 번 더
    if (m.rl) {
      if (![...links.values()].some((L) => L.uid === uid && L.relay) && [...links.values()].filter((L) => L.relay && up(L)).length >= RELAY_MAX) { no('net'); return; }
      const L = newLink(uid, m.ib); L.sid = m.sid; L.relay = true; L.in = m.in; await post(m.ib, { k: 'an', sid: m.sid, rl: 1 }); if (!L.dead) linkUp(L); return;
    }
    if (typeof m.sdp !== 'string' || m.sdp.length > 20000) return;
    const L = newLink(uid, m.ib); L.sid = m.sid; L.in = m.in;
    try {
      const pc = mkPc(L); await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (L.dead) return;
      const o = L.ans = { k: 'an', sid: m.sid, sdp: pc.localDescription.sdp }; if (m.via) ctl(m.via, { k: 'rt', to: uid, m: o }); else post(m.ib, o);
    } catch (e) { console.warn('방 연결 받기', e); kill(L); }
  }
  async function onAnswer(m) {
    const L = links.get(m.from); if (!L || L.sid !== m.sid || L.up) return;
    if (m.k === 'no') { if (m.why === 'mv') { if (R && L.uid === R.hub) { kill(L); moved({ uid: R.hub }, m); if (!links.has(R.hub)) hubDown(); } return; } kill(L); refused(m.why); return; }
    if (m.rl) { if (L.ask) { L.relay = true; linkUp(L); } return; }
    try { L.got = true; await L.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); } catch (e) { console.warn('방 연결 답', e); }
  }
  // 우편함으로 온 것
  function onPost(m) {
    if (!m || typeof m !== 'object' || typeof m.from !== 'string' || m.from === me()) return;
    if (m.k === 'kn') { m.via = null; onKnock(m); } else if (m.k === 'an' || m.k === 'no') onAnswer(m);
    else if (m.k === 'ct') { const L = links.get(m.from); if (up(L) && L.relay && m.o && typeof m.o === 'object') { L.rx = now(); onCtl(L, m.o); } }
    else if (m.k === 'g' && R) { const L = links.get(m.from); if (up(L) && L.relay) { L.rx = now(); Net.onParty(m); } }
  }
  // 경기 중계 (10_net.js bus)
  function bus(k, d) { const L = d && links.get(d.to); if (k !== 'g' || !up(L) || !L.relay) return false; post(L.ib, Object.assign({}, d, { k: 'g' })); return true; }

  // ---------- 연결이 열림 · 끊김 ----------
  const mini = () => ({ name: Cloud.name, lv: levelFromXp(STATS.xp).lv });
  const myInfo = () => ({ uid: me(), name: Cloud.name, lv: levelFromXp(STATS.xp).lv, pw: NetPow.mine(), st: stNow(), ib, in: INST, dv: IS_TOUCH ? 'm' : 'p' });
  const stNow = () => (G.net && G.net.room ? (G.state === 'play' || G.state === 'loading' ? 'game' : 'end') : G.state === 'loading' ? 'busy' : G.state === 'play' ? 'trn' : 'lobby');   // game: 이 방 경기 중 · end: 결과 화면 · trn: 기다리는 동안 훈련장 (시작하면 불러온다)
  function linkUp(L) {
    if (L.up) return; L.up = true; L.rx = now(); L.try = 0;
    if (L.hub) {   // 내가 건 연결: 내 정보 (외형까지)
      ctl(L, { k: 'me', m: myInfo(), look: myLook() });
      if (R && L.uid === R.hub) { down = false; downT = 0; if (opQ) opFlush(L); later([...links.values()].filter((o) => o !== L && o.hub && !(cand && o.uid === cand.uid)), 1500); }
      if (cand && L.uid === cand.uid) { const h = links.get(R.hub); if (h) ctl(h, { k: 'prok', uid: cand.uid }); }
    }
    if (Net.active()) Net.roomLink(L.uid);
    paint();
  }
  function lost(L, w) {
    if (L.dead) return; const was = L.up; kill(L); if (!R) return;
    if (was) console.warn('방 연결 끊김', L.uid, w);
    if (isHub()) { const M = mem(L.uid); if (M && !M.aw) { M.aw = now(); dirty = true; } }
    else if (L.uid === R.hub) hubDown();
    paint();
  }
  function hubDown() { if (down || !R || isHub()) return; down = true; downT = now(); whoT = now() + 4.1; takeT = 0; const h = mem(R.hub); if (h && h.ib) dial(R.hub, h.ib); paint(); }

  // hub 가 연달아 바뀌면 옛 hub 에게 걸거나 붙어 있을 수 있다 → 말 걸 때마다 지금 hub 를 알려 주고, 틀리게 알던 쪽이 옮겨 간다
  const piMsg = () => ({ k: 'pi', g: G.state === 'play' ? 1 : 0, h: R ? R.hub : undefined, e: R ? R.ep : undefined });
  function moved(L, m) {
    if (!R || isHub() || L.uid !== R.hub || typeof m.h !== 'string' || m.h === L.uid || !((m.e | 0) > R.ep)) return;
    if (m.h === me()) setHub(me(), m.e, true); else follow({ hub: m.h, ep: m.e | 0, door: m.d || (mem(m.h) || {}).ib });
  }
  // ---------- 방 안 메시지 ----------
  function onCtl(L, m) {
    if (m.k === 'pi') { L.play = m.g || 0; moved(L, m); return; }
    if (m.k === 'rt') {
      if (!m.m || typeof m.m !== 'object') return;
      if (m.to && m.to !== me()) { if (isHub() || links.size > 1) { const T = links.get(m.to); if (up(T)) ctl(T, { k: 'rt', fr: L.uid, m: m.m }); } return; }
      const x = m.m; x.from = (L.hub || now() - (L.wh || -99) < 20) && typeof m.fr === 'string' ? m.fr : L.uid;   // 거쳐 온 것(fr)은 hub · 방금까지 hub 였던 기기 것만 믿는다
      x.via = L; if (x.k === 'kn') onKnock(x); else if (x.k === 'an' || x.k === 'no') onAnswer(x); return;
    }
    if (!R && !(busy && L.hub)) return;
    if (R && isHub()) { fromMember(L, m); return; }
    if (m.k === 'me') { L.meta = m; if (!(cand && cand.uid === me())) setTimeout(() => { if (R && !isHub() && up(L)) ctl(L, piMsg()); }, 700); return; }   // 다음 hub: 넘겨받은 뒤에 쓴다 · 끝내 아니면 지금 hub 를 알려 준다
    if (R && L.uid !== R.hub) { if (m.k === 'room' && m.r && m.r.ep > R.ep && m.r.hub === L.uid) { /* 새 hub 가 먼저 알림 */ } else return; }
    switch (m.k) {
      case 'room': onRoom(m.r); break;
      case 'lk': if (m.l && typeof m.l === 'object') for (const u in m.l) looks.set(u, m.l[u]); paint(); break;
      case 'start': if (m.cfg && typeof m.cfg === 'object') begin(m.cfg, m.rj); break;
      case 'kick': gone('방장이 방에서 내보냈습니다'); break;
      case 'close': gone('방장이 방을 닫았습니다'); break;
      case 'mx': if (mine() && G.net.cfg.mid === m.mid && !G.over && G.state === 'play') { note('경기를 이어 줄 기기가 남지 않아 경기를 끝냅니다', 'warn'); toLobby(); } break;
      case 'say': note(String(m.t || '').slice(0, 120), 'info'); break;
      case 'prep': if (m.uid === me()) { cand = { uid: me(), t: now() }; } else { const M = mem(m.uid); cand = { uid: m.uid, t: now() }; if (M) dial(m.uid, M.ib); } break;
      case 'prno': if (cand) { const c = cand; cand = null; for (const x of [...links.values()]) if (x.uid !== R.hub && (c.uid === me() || x.uid === c.uid)) kill(x); } break;
      case 'sw': setHub(m.uid, m.ep, true); break;
      case 'bye': { const was = R.hub, W0 = mem(was); if (Array.isArray(m.ban)) for (const u of m.ban) banned.add(u); if (m.pg && W0) W0.aw = now(); else { R.members = R.members.filter((x) => x.uid !== was); looks.delete(was); if (R.owner === was && m.owner) R.owner = m.owner; }   // pg: 화면을 닫음(새로고침일 수 있음) — 잠깐 자리를 남겨 둔다
        if (m.next) setHub(m.next, m.ep, true); else gone('방이 닫혔습니다'); break; }
    }
  }
  function onRoom(r) {
    if (!r || typeof r !== 'object' || !Array.isArray(r.members) || !r.members.some((m) => m && m.uid === me())) return;
    const first = !R, was = R; R = { id: r.id, code: r.code, owner: r.owner, hub: r.hub, ep: r.ep, mid: r.mid || null, set: cleanSet(r.set), members: r.members.slice(0, MAX) };
    banned.clear(); if (Array.isArray(r.ban)) for (const u of r.ban) banned.add(u);   // 내보낸 사람 (서버 역할이 바뀌어도 이어지게)
    if (first) { const b = busy; busy = null; if (b && b.done) b.done({ ok: true }); shelf(true); note(b && b.what === 'back' ? '초대 방으로 돌아왔습니다' : `${(mem(R.owner) || {}).name || '방장'}님의 초대 방에 들어왔습니다 (${R.members.length}명)`, 'ok'); Audio.ui(); try { RoomUI.open(); } catch (e) { console.warn(e); } }
    else if (was.hub !== R.hub) { down = false; if (Net.active()) Net.roomHost(R.hub); }
    if (!first && was.owner !== R.owner && R.owner === me()) note('내가 방장이 되었습니다 — 모드를 고르고 시작할 수 있습니다', 'ok');
    paint(); if (G.state === 'lobby') HUD.renderLobby();
  }
  // hub: 방 사람이 보낸 것
  function fromMember(L, m) {
    const M = mem(L.uid);
    if (m.k === 'me') { admit(L, m); return; }
    if (!M) return;
    if (m.k === 'st') { if (M.st !== m.st || M.pw !== m.pw) { M.st = String(m.st).slice(0, 8); if (Number.isFinite(m.pw)) M.pw = m.pw; dirty = true; } }
    else if (m.k === 'look') { looks.set(L.uid, m.look || null); all({ k: 'lk', l: { [L.uid]: m.look || null } }, L.uid); paint(); }
    else if (m.k === 'op') { if (L.uid === R.owner) op(m); }
    else if (m.k === 'rj') { if (mine() && Net.isHost()) Net.roomRj(L.uid); }
    else if (m.k === 'prok') { if (cand && m.uid === cand.uid) cand.ok.add(L.uid); }
    else if (m.k === 'bye') { drop(L.uid, `${M.name}님이 방에서 나갔습니다`); }
    else if (m.k === 'aw') { M.aw = now(); dirty = true; kill(L); }
  }
  // hub: 새 사람 · 돌아온 사람 · 정보가 바뀐 사람
  function admit(L, m) {
    const i = m.m; if (!i || typeof i !== 'object') return; let M = mem(L.uid); const back = !!M, fresh = !M || M.in !== i.in;
    if (!M) { if (R.members.length >= MAX || banned.has(L.uid)) { ctl(L, { k: 'kick' }); setTimeout(() => kill(L), 300); return; } M = { uid: L.uid, j: Date.now() }; R.members.push(M); }
    Object.assign(M, { name: String(i.name || '?').slice(0, 16), lv: Math.max(1, i.lv | 0), pw: Number.isFinite(i.pw) ? i.pw : 0, st: String(i.st || 'lobby').slice(0, 8), ib: L.ib || i.ib, in: String(i.in || ''), dv: i.dv === 'm' ? 'm' : 'p', rl: L.relay ? 1 : 0 }); delete M.aw;
    if (m.look !== undefined || !looks.has(L.uid)) looks.set(L.uid, m.look || null);
    const lk = {}; for (const x of R.members) if (x.uid !== L.uid && looks.get(x.uid)) lk[x.uid] = looks.get(x.uid);
    ctl(L, { k: 'lk', l: lk }); all({ k: 'lk', l: { [L.uid]: looks.get(L.uid) } }, L.uid); pushRoom(L);
    if (back && fresh && R.mid && lastCfg && lastCfg.mid === R.mid && lastCfg.humans.some((h) => h.uid === L.uid) && Net.active() && Net.isHost() && G.state === 'play') { Net.roomLink(L.uid, true); ctl(L, { k: 'start', cfg: slim(lastCfg), rj: { ep: Net.state.epoch, isl: !!G.island } }); }   // 경기 중에 새로고침한 사람 → 하던 경기로
    dirty = true; quietT = now(); if (!back) { note(`${M.name}님이 초대 방에 들어왔습니다 (${R.members.length}명)`, 'ok'); if (G.state === 'lobby') Audio.ui(); } paint();
  }
  function drop(uid, t) {
    const M = mem(uid); if (!M) return; R.members = R.members.filter((x) => x.uid !== uid); looks.delete(uid); const L = links.get(uid); if (L) setTimeout(() => { if (!mem(uid)) kill(L); }, 300);
    if (Net.active()) Net.roomGone(uid, true);
    if (R.owner === uid) { const o = R.members.filter((x) => !x.aw).sort((a, b) => (a.j || 0) - (b.j || 0))[0] || R.members[0]; R.owner = o.uid; if (o.uid === me()) t += ' — 내가 방장이 되었습니다'; }
    note(t, 'warn'); dirty = true; quietT = now(); paint();
  }
  const pub = () => ({ id: R.id, code: R.code, owner: R.owner, hub: R.hub, ep: R.ep, mid: R.mid, set: R.set, ban: banned.size ? [...banned] : undefined, members: R.members.map((m) => (m.aw ? Object.assign({}, m, { aw: 1 }) : m)) });
  function pushRoom(L) { ctl(L, { k: 'room', r: pub() }); }

  // ---------- 방장이 하는 일 (hub 가 아니면 hub 에게 부탁) ----------
  function ask(o) { if (!isOwner()) { note('방장만 할 수 있습니다', 'warn'); return; } if (isHub()) op(o); else { const L = links.get(R.hub); if (up(L)) ctl(L, Object.assign({ k: 'op' }, o)); else { if (!opQ || opQ.id !== R.id) opQ = { id: R.id, l: [] }; opQ.t = now(); opQ.l.push(o); note('방 연결을 다시 잇는 중입니다 — 이어지는 대로 바로 합니다', 'info'); } } }
  // 잇는 동안(1 ~ 2초) 방장이 누른 것: 이어지면 바로 · 내가 서버 역할이 되면 직접
  function opFlush(L) { const q = opQ; opQ = null; if (!q || !isOwner() || q.id !== R.id || now() - q.t > 15) return; for (const o of q.l) { if (!R) return; if (L) ctl(L, Object.assign({ k: 'op' }, o)); else op(o); } }
  function op(m) {
    if (m.o === 'set') { if (inGame()) return; R.set = cleanSet(Object.assign({}, R.set, m.s)); dirty = true; beatT = 0; paint(); }
    else if (m.o === 'kick') { const M = mem(m.uid); if (!M || m.uid === R.owner) return; banned.add(m.uid); if (m.uid === me()) { leave(false, '방장이 방에서 내보냈습니다'); return; }   // 서버 역할 기기를 내보냄: 다음 기기로 넘기고 나간다
       const L = links.get(m.uid); if (L) ctl(L, { k: 'kick' }); drop(m.uid, `${M.name}님을 방에서 내보냈습니다`); }
    else if (m.o === 'close') { all({ k: 'close' }); const id = R.id; gone('방을 닫았습니다', true); rpc('room_close', { p_id: id }).catch(() => {}); }
    else if (m.o === 'start') startAll();
  }
  const ownerSay = (t) => { if (isOwner()) note(t, 'warn'); else { const L = links.get(R.owner); if (up(L)) ctl(L, { k: 'say', t }); } };
  const inGame = () => !!R && (now() - startT < 12 || R.members.some((m) => m.st === 'game'));
  const ready = () => (R ? R.members.filter((m) => !m.aw && m.st !== 'game' && m.st !== 'busy') : []);
  function startAll() {
    if (!R) return; if (inGame()) { ownerSay('아직 경기 중인 사람이 있습니다 — 끝나면 시작할 수 있습니다'); return; }
    if (cand) { cand = null; quietT = now(); all({ k: 'prno' }); }   // 서버 역할을 옮기던 중 → 그만두고 지금 기기로 바로 시작
    const re = R.members.filter((m) => m.aw && now() - m.aw < 8); if (re.length) { ownerSay(`${re.length === 1 ? re[0].name + '님' : re.length + '명'}의 연결을 다시 잇는 중입니다 — 잠깐 뒤에 다시 눌러 주세요`); return; }   // 막 끊긴 사람을 빼고 시작하지 않게 (8초까지만 기다림)
    const P = R.members.filter((m) => m.uid === me() || (!m.aw && up(links.get(m.uid)))), bz = P.filter((m) => m.st === 'busy');
    if (bz.length) { ownerSay(`${bz.map((m) => m.name).slice(0, 3).join(', ')}님이 화면을 불러오는 중입니다 — 잠깐 뒤에 다시 눌러 주세요`); return; }
    const w = why(R.set, P.length); if (w) { ownerSay(w); return; }
    const cfg = makeCfg(P); R.mid = cfg.mid; startT = now(); for (const m of P) m.st = 'game'; lastCfg = cfg; dirty = true; beatT = 0;
    all({ k: 'start', cfg: slim(cfg) }); begin(slim(cfg));
  }
  // 경기 설정: 사람 순서를 섞어 번갈아 두 팀으로 (홀수면 한 명 차이 — 어느 팀이 많은지도 무작위)
  function makeCfg(P) {
    const set = R.set, game = set.game, dm = isDmGame(game), seed = (Math.random() * 2147483647) | 0, rnd0 = mulberry32(seed ^ 0x3c6ef372), n = P.length;
    const L = P.slice(); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd0() * (i + 1)); const t = L[i]; L[i] = L[j]; L[j] = t; }
    const humans = L.map((m) => ({ uid: m.uid, name: m.name, lv: m.lv }));
    const cfg = { v: NET_VER, mid: hex(6), host: me(), room: 1, game, dm, seed, humans, an: n, s: { map: set.map, mode: set.mode, squad: set.squad, queue: 'normal', time: set.time, difficulty: 'normal', bots: 1 } };
    if (dm) {
      const base = dmTeamSize(game) * 2; if (!isDuel(game)) cfg.kt = Math.round(dmRules(game).killTarget * Math.max(1, n / base) / 5) * 5;   // 목표 킬: 기본 인원(8 · 차량 난투 16명)보다 많은 만큼
      const f = rnd0() < 0.5 ? 0 : 1; cfg.arena = arenaResolve(set.arena, mulberry32(seed ^ 0x2545f491), game);
      cfg.loadout = game === 'tdm' || isDuel(game) ? DM.loadout(mulberry32(seed), DM.TDM_GUNS, null) : null;
      cfg.roster = humans.map((h, i) => ({ id: i, team: (i + f) % 2, human: true, name: h.name, uid: h.uid }));
    } else Object.assign(cfg, { hc: false, ranked: false, teamSize: TEAM_MODES[set.squad].size, nBots: n - 1, bd: '', plane: { a: Math.random() * TAU, off: Math.random() * 2 - 1 } });
    return cfg;
  }
  const slim = (c) => JSON.parse(JSON.stringify(c, (k, v) => (k === 'look' ? undefined : v)));
  function begin(cfg, rj) {
    if (!R || !Array.isArray(cfg.humans) || !cfg.humans.some((h) => h && h.uid === me()) || G.state === 'loading') return;
    if (G.state === 'play' && !(G.net && G.net.room)) toLobby();   // 훈련장 등 → 방 경기로
    for (const h of cfg.humans) h.look = looks.get(h.uid) || (h.uid === me() ? myLook() : undefined);
    if (cfg.roster) for (const r of cfg.roster) r.look = (cfg.humans.find((h) => h.uid === r.uid) || {}).look;
    R.mid = cfg.mid; startT = now(); lastCfg = cfg; RoomUI.close(); MM.partyGone();
    Net.join(cfg, rj ? { ep: rj.ep | 0, isl: !!rj.isl, mine: null } : undefined); mineKey = '';
  }

  // ---------- 서버 역할 기기(hub) 옮기기 ----------
  function setHub(uid, ep, given) {
    if (!R || uid === R.hub) return; const old = R.hub; R.hub = uid; R.ep = Math.max(R.ep + 1, ep | 0); cand = null; down = false;
    if (uid === me()) becomeHub(old, given);
    else { const M = mem(uid), L = links.get(uid); if (L) L.hub = true; if (!up(L) && M) { down = true; downT = now(); whoT = now() + 6; if (!L) dial(uid, M.ib); } else if (up(L)) later([...links.values()].filter((x) => x !== L), old === me() ? 8000 : 1500); }   // 내가 hub 였으면 다른 사람들의 새 연결 신호를 거쳐 주도록 조금 더 둔다
    if (Net.active()) Net.roomHost(uid);
    paint();
  }
  function becomeHub(old, given) {
    for (const L of links.values()) { if (L.hub) L.wh = now(); L.hub = false; if (L.meta) { const m = L.meta; L.meta = null; admit(L, m); } }
    for (const M of R.members) if (M.uid === me() || up(links.get(M.uid))) delete M.aw; else M.aw = now();   // 옛 hub 의 시계로 적힌 값은 쓰지 않는다 (모두 새로 25초)
    const M = mem(me()); if (M) Object.assign(M, myInfo()); dirty = true; beatT = now() + 0.2; quietT = now();
    for (const m of wait.values()) if (now() - m.at < 8) onKnock(m); wait.clear();
    memSent = ''; if (given) claim(R.ep - 1, 0, ++clN); else cl = 0;
    if (opQ) opFlush(null);
  }
  // 서버 기록도 새 hub 로 (ep 가 맞는 한 사람만)
  async function claim(ep, tries, k) {
    const r0 = R, off = () => R !== r0 || !isHub() || k !== clN; cl = k;
    try { const d = await rpc('room_take', { p_id: r0.id, p_ep: ep, p_door: ib, p_given: true }); if (off()) return; if (d.closed) { gone('방이 닫혔습니다'); return; } if (d.hub === me()) { R.ep = d.ep; cl = 0; } else if (d.ep >= R.ep) follow(d); else if (tries < 4) claim(d.ep, tries + 1, k); else cl = 0; }
    catch (e) { if (off()) return; if (tries < 4) setTimeout(() => { if (!off()) claim(ep, tries + 1, k); }, 1500); else cl = 0; }
  }
  function follow(d) {   // 서버가 알려 준 hub 로
    if (!R || !d || !d.hub) return; if (d.hub === me()) return; cl = 0; const M = mem(d.hub); if (M) M.ib = d.door;
    if (R.hub !== d.hub) { const o = R.hub; R.hub = d.hub; R.ep = d.ep; for (const L of [...links.values()]) kill(L); if (Net.active()) Net.roomHost(d.hub); console.warn('방 연결: 새 기기로', o, d.hub); } else R.ep = d.ep;
    down = true; downT = downT || now(); whoT = now() + 6; dial(d.hub, d.door);
  }
  // hub: 더 좋은 기기로 미리 옮기기 — 모두가 새 기기에 이어진 것을 확인한 뒤에만
  function moveTo(uid) { const M = mem(uid); if (!M || cand || !up(links.get(uid)) || links.get(uid).relay) return; cand = { uid, t: now(), ok: new Set() }; all({ k: 'prep', uid }); }
  function moveTick(t) {
    if (!cand || !cand.ok) return; const need = R.members.filter((m) => m.uid !== me() && m.uid !== cand.uid && !m.aw), ok = need.every((m) => cand.ok.has(m.uid));
    if (ok) { const u = cand.uid; all({ k: 'sw', uid: u, ep: R.ep + 1 }); later(links.values(), 2500); setHub(u, R.ep + 1, true); }
    else if (t - cand.t > 10) { badHub.add(cand.uid); cand = null; all({ k: 'prno' }); }
  }
  function pickHub() {
    if (inGame() || cand || R.members.length < 3 || now() - quietT < 6 || R.members.some((m) => m.aw || m.rl)) return;
    const base = mem(me()), H = R.members.filter((m) => m.uid === me() || !badHub.has(m.uid)).map((m) => ({ uid: m.uid, pw: m.pw })); if (!base || !(base.pw > 0)) return;
    const u = NetPow.pick(H, me()); if (u !== me()) moveTo(u);
  }

  // ---------- 1/4초마다 ----------
  function tick() {
    if (!R && mine() && G.state === 'play' && !G.over) { if (!orphT) orphT = now(); else if (now() - orphT > 1.5) { orphT = 0; toLobby(); } } else orphT = 0;   // 맵을 만드는 동안 방이 닫혔거나 내보내짐 → 이을 기기가 없는 경기
    if (!R) { if (busy && busy.what !== 'open' && now() - busy.t > 34) fail('방에 연결하지 못했습니다 — 잠시 뒤 다시 해 주세요'); else if (busy) linkTick(now()); return; }
    if (!Cloud.uid) { gone('로그아웃해서 초대 방에서 나왔습니다'); return; }
    const t = now(); if (t - lastTick > 3) for (const L of links.values()) L.rx = t; lastTick = t;   // 이 기기가 멈춰 있던 동안(맵 만들기 · 화면 꺼짐)의 침묵은 세지 않는다
    linkTick(t); if (cand && !cand.ok && t - cand.t > 15) cand = null;
    if (isHub()) hubTick(t); else guestTick(t);
    if (!R) return;
    if (!isHub() && mine() && G.net.hold && G.net.ready && !down) { if (!holdT) holdT = t + 5; else if (t > holdT) { holdT = t + 5; ctl(links.get(R.hub), { k: 'rj' }); } } else holdT = 0;   // 새로고침해 돌아오는 사이 서버 역할이 바뀌어 지금 상태를 못 받음 → 다시 달라고
    const i = myInfo(), key = i.st + '|' + i.pw + '|' + i.name + '|' + i.lv, lk = G.state === 'lobby' ? JSON.stringify(myLook()) : null;
    if (key !== mineKey) { mineKey = key; const M = mem(me()); if (M) { M.st = i.st; M.pw = i.pw; M.lv = i.lv; } if (isHub()) dirty = true; else ctl(links.get(R.hub), { k: 'st', st: i.st, pw: i.pw }); paint(); }
    if (lk && lk !== tick.lk) { const f = tick.lk; tick.lk = lk; looks.set(me(), myLook()); if (f) { if (isHub()) all({ k: 'lk', l: { [me()]: myLook() } }); else ctl(links.get(R.hub), { k: 'look', look: myLook() }); } }
  }
  const loading = (t, L) => G.state === 'loading' || (t - startT < 60 && !L.play);   // L.play: 저쪽도 맵을 다 만들고 경기 중 (맵을 만드는 동안은 몇십 초 말이 없을 수 있다)
  function linkTick(t) {
    for (const L of [...links.values()]) {
      if (L.dead) continue;
      if (L.up) { const g = L.relay ? 5 : 2; if (!(t - (L.px || 0) < g)) { L.px = t; ctl(L, piMsg()); } if (t - L.rx > (L.relay ? 25 : loading(t, L) ? 45 : 8)) lost(L, 'quiet'); continue; }
      if (t - L.t0 < (L.got ? 9 : 7)) continue;
      if (!L.hub) { kill(L); continue; }   // 받은 쪽: 열리지 않은 연결은 버림
      const n = L.try, u = L.uid, b = L.ib;
      if (cand && u === cand.uid) { kill(L); continue; }   // 옮기기 연습: 안 되면 그대로 (hub 가 그만둔다)
      if (n < 2) dial(u, b); else if (n < 4) dial(u, b, true); else { kill(L); if (!R) refused(L.saw || L.got ? 'net' : 'mute'); }
    }
  }
  function hubTick(t) {
    if (dirty && t - (hubTick.t || 0) > 0.2) { hubTick.t = t; dirty = false; all({ k: 'room', r: pub() }); paint(); }
    for (const m of R.members.slice()) if (m.aw && t - m.aw > (inGame() ? 40 : 25)) drop(m.uid, `${m.name}님의 연결이 끊겨 방에서 뺐습니다`);
    if (R.mid && !inGame() && !Net.active()) { R.mid = null; dirty = true; }
    if (R.mid && !mine() && G.state !== 'loading' && t - startT > 4 && t - quietT > 3 && t - (hubTick.g || 0) > 3) { hubTick.g = t; handGame(); if (!isHub()) return; }
    moveTick(t); if (t - (hubTick.p || 0) > 2) { hubTick.p = t; pickHub(); }
    const key = R.members.length + '|' + (inGame() ? 'game' : 'lobby') + '|' + R.set.game + '|' + R.owner;
    if (!cl) memBeat(t);
    if (!cl && (t - beatT > 4 || (key !== beatKey && t - beatT > 0.8))) {
      beatT = t; beatKey = key; const r0 = R, ep = R.ep;
      rpc('room_beat', { p_id: R.id, p_ep: R.ep, p_n: R.members.length, p_st: inGame() ? 'game' : 'lobby', p_game: R.set.game, p_owner: R.owner }).then((d) => { if (R !== r0 || !isHub() || R.ep !== ep || !d || d.ok) return; superseded(); }).catch(() => {});
    }
  }
  // 서버에 지금 방에 있는 사람들 — 이어받기는 이 명단의 사람만 (내보낸 사람이 방 번호를 알아도 못 하게)
  function memBeat(t) {
    const k = R.members.map((m) => m.uid).sort().join(); if (k === memSent || t - memT < 0.6) return; memT = t; const r0 = R;
    rpc('room_mem', { p_id: R.id, p_ep: R.ep, p_in: R.members.map((m) => m.uid) }).then((d) => { if (R === r0 && d && d.ok) memSent = k; }).catch(() => { memT = now() + 8; });
  }
  // 이 방 경기가 진행 중인데 서버 역할인 이 기기는 경기에 없음 (먼저 나옴 · 로비에 있다가 이어받음) → 경기 안의 기기로 · 모두 중계로만 이어져 있으면 경기를 끝낸다 (맡을 기기가 없음)
  const mine = () => Net.active() && !!G.net.room;
  function handGame() {
    const o = R.members.filter((m) => m.uid !== me() && m.st === 'game' && !m.aw); if (!o.length) return;
    const n = o.filter((m) => !m.rl && up(links.get(m.uid)) && !links.get(m.uid).relay).sort((a, b) => (b.pw || 0) - (a.pw || 0))[0];
    if (!n) { if (o.every((m) => up(links.get(m.uid)))) all({ k: 'mx', mid: R.mid }); return; }
    const M = mem(me()); if (M) M.st = stNow(); all({ k: 'sw', uid: n.uid, ep: R.ep + 1 }); later(links.values(), 15000); setHub(n.uid, R.ep + 1, true);
  }
  // 다른 기기가 이어받았음 (이 기기 연결이 끊긴 사이) → 그쪽으로 · 방이 닫혔으면 나감
  async function superseded() { const r0 = R; try { const d = await rpc('room_who', { p_id: R.id }); if (R !== r0 || !isHub()) return; if (d.closed) gone('방이 닫혔습니다'); else if (d.hub === me()) R.ep = d.ep; else if (d.ep < R.ep) { if (!cl) claim(d.ep, 0, ++clN); } else follow(d); } catch (e) { /* 다음에 */ } }   // ep 가 나보다 옛것: 이어받음이 아직 서버에 닿지 않았다 → 다시 알린다
  // hub 가 끊긴 동안: 한 번 다시 걸어 본 뒤(5초) 서버에 물어 새 hub 를 따르거나, 내 차례면 이어받는다
  async function guestTick(t) {
    if (!down) { const L = links.get(R.hub); if (!L) hubDown(); return; }
    if (t < whoT || guestTick.on) return; whoT = t + 2; guestTick.on = true; const r0 = R;
    try {
      const d = await rpc('room_who', { p_id: R.id }); if (R !== r0 || !down || isHub()) return;
      if (d.closed) { gone('방이 닫혔습니다'); return; }
      if (d.hub !== R.hub || d.ep > R.ep) { if (d.hub === me()) { R.hub = me(); R.ep = d.ep; down = false; becomeHub(null); if (Net.active()) Net.roomHost(me()); } else follow(d); return; }
      const g = inGame(), Q = R.members.filter((m) => m.uid !== R.hub && !m.aw && !m.rl).sort((a, b) => (g ? (b.st === 'game') - (a.st === 'game') : 0) || (b.pw || 0) - (a.pw || 0) || (a.uid < b.uid ? -1 : 1)), i = Q.findIndex((m) => m.uid === me()), k = i < 0 ? Math.min(Q.length, 6) + 3 : Math.min(i, 6);
      if (d.age > 9 && now() - downT > 4 + k * 3) {
        const e = await rpc('room_take', { p_id: R.id, p_ep: d.ep, p_door: ib, p_given: false }); if (R !== r0) return;
        if (e.ok) { const old = R.hub; for (const L of [...links.values()]) kill(L); R.members = R.members.filter((m) => m.uid !== old); if (R.owner === old) R.owner = (R.members.slice().sort((a, b) => (a.j || 0) - (b.j || 0))[0] || {}).uid || me(); R.hub = me(); R.ep = e.ep; down = false; becomeHub(old); if (Net.active()) Net.roomHost(me()); note('방 연결을 맡던 기기가 끊겨 이 기기가 이어받았습니다', 'ok'); }
        else if (e.hub !== R.hub) follow(e);
      } else if (!links.has(R.hub)) { const M = mem(R.hub); if (M) dial(R.hub, d.door || M.ib); }
      if (now() - downT > 75) gone('방과의 연결이 끊겼습니다');
    } catch (e) { if (now() - downT > 75) gone('방과의 연결이 끊겼습니다'); } finally { guestTick.on = false; paint(); }
  }
  setInterval(() => { try { tick(); } catch (e) { console.error('초대 방', e); } }, 250);

  // ---------- 만들기 · 들어가기 · 나가기 ----------
  function pre() {
    if (!Cloud.user) { Cloud.open(); return '초대 방은 로그인하면 쓸 수 있습니다'; }
    if (busy) return '잠시만 기다려 주세요'; if (G.state !== 'lobby') return '로비에서만 할 수 있습니다'; if (R) return '이미 초대 방에 있습니다';
    if (typeof RTCPeerConnection === 'undefined') return '이 브라우저는 기기끼리 직접 연결을 지원하지 않습니다';
    return '';
  }
  function party() { if (MM.searching()) MM.cancel(); if (Party.state) { Party.leave(true); note('파티에서 나와 초대 방으로 갑니다'); } }
  async function create() {
    const w = pre(); if (w) return { err: w };
    const lv = levelFromXp(STATS.xp).lv; if (lv < MIN_LV) return { err: `초대 방은 레벨 ${MIN_LV}부터 만들 수 있습니다 (지금 레벨 ${lv}) — 코드로 들어가기는 누구나 됩니다` };
    const b = busy = { what: 'open', t: now() }, off = () => busy !== b, no = { err: '취소했습니다' }; paint();   // off: 그사이 취소함 (✕) — 그 뒤에 온 답은 버리고, 열린 방은 닫는다
    try {
      const box = await openBox(); if (off()) return no; if (!box) throw new Error('box');
      const door = ib, set = cleanSet(store.get('roomSet', null)); let d = await rpc('room_open', { p_ver: NET_VER, p_door: door, p_game: set.game });
      if (!off() && d && d.err === 'lv') { try { await Cloud.pushNow(); } catch (e) { /* */ } if (off()) return no; d = await rpc('room_open', { p_ver: NET_VER, p_door: door, p_game: set.game }); }   // 방금 오른 레벨이 아직 서버에 안 올라감 → 저장하고 한 번 더
      if (off()) { if (d && d.id) rpc('room_close', { p_id: d.id }).catch(() => {}); return no; }
      if (!d || d.err) { busy = null; closeBox(); paint(); return { err: d && d.err === 'lv' ? `서버에 저장된 레벨이 ${MIN_LV}보다 낮습니다 — 잠시 뒤 다시 해 주세요` : '지금은 방을 만들 수 없습니다 — 잠시 뒤 다시 해 주세요' }; }
      party(); reset(); R = { id: d.id, code: d.code, owner: me(), hub: me(), ep: d.ep | 0, mid: null, set, members: [Object.assign(myInfo(), { j: Date.now() })] }; looks.set(me(), myLook()); beatT = now(); quietT = now(); busy = null; shelf(true); paint(); HUD.renderLobby();
      return { ok: true };
    } catch (e) { if (off()) return no; console.warn('방 만들기', e); busy = null; closeBox(); paint(); return { err: srvMsg(e) }; }
  }
  const WHY = { none: '없는 코드입니다 — 숫자 6자리를 다시 확인해 주세요', closed: '이미 닫힌 방입니다', full: `방이 가득 찼습니다 (${MAX}명)`, game: '이미 경기 중인 방입니다 — 경기가 끝나면 들어갈 수 있습니다', slow: '코드를 너무 자주 넣었습니다 — 1분 뒤에 다시 해 주세요',
    mute: '방에서 답이 없습니다 — 방이 방금 닫혔을 수 있습니다. 잠시 뒤 다시 해 주세요', kick: '이 방에서 내보내져 다시 들어갈 수 없습니다', dup: '같은 계정이 다른 화면에서 이미 이 방에 들어가 있습니다', net: '이 네트워크에서는 방의 연결 기기와 직접 이어지지 않습니다 — 와이파이나 모바일 데이터로 바꿔서 다시 해 보세요' };
  async function join(code) {
    code = String(code || '').replace(/\D/g, ''); if (code.length !== 6) return { err: '숫자 6자리를 넣어 주세요' };
    const w = pre(); if (w) return { err: w };
    const b = busy = { what: 'join', t: now(), code }, off = () => busy !== b, no = { err: '취소했습니다' }; paint();
    try {
      const d = await rpc('room_find', { p_code: code, p_ver: NET_VER }); if (off()) return no;
      if (!d || d.st !== 'ok') { busy = null; paint(); if (d && d.st === 'ver') { Ver.tell(d.ver, '방장'); return { err: '게임 버전이 다릅니다 — 새로고침해서 최신 버전으로 맞춰 주세요' }; } return { err: WHY[d && d.st] || WHY.none }; }
      const box = await openBox(); if (off()) return no; if (!box) throw new Error('box');
      party(); reset(); busy.t = now(); if (d.hub === me()) { const x = await back({ code }); return x; }
      dial(d.hub, d.door); return await new Promise((ok) => { busy.done = ok; });
    } catch (e) { if (off()) return no; console.warn('방 들어가기', e); busy = null; closeBox(); paint(); return { err: srvMsg(e) }; }
  }
  async function back() { busy = null; closeBox(); paint(); return { err: WHY.closed }; }   // 내가 연 방인데 이 화면에는 없음 (다른 탭 · 새로고침) → 닫힌 것으로
  function refused(y) {   // hub 가 들이지 않음 · 직접 연결이 안 됨
    if (R) { if (y === 'kick' || y === 'full' || y === 'ver') gone(WHY[y] || '방에서 나왔습니다'); else if (y === 'game') gone('연결이 오래 끊겨 방에서 빠졌습니다 — 경기가 끝나면 코드로 다시 들어올 수 있습니다'); return; }
    if (y === 'ver') Ver.tell(0, '방장'); fail(y === 'ver' ? '게임 버전이 다릅니다 — 새로고침해서 최신 버전으로 맞춰 주세요' : WHY[y] || '방에 들어가지 못했습니다');
  }
  function fail(t) { const b = busy; busy = null; for (const L of [...links.values()]) kill(L); closeBox(); shelf(false); if (b && b.done) b.done({ err: t }); else if (b) note(t, 'warn'); paint(); }
  function reset() { for (const L of [...links.values()]) kill(L); looks.clear(); banned.clear(); gate.clear(); badHub.clear(); wait.clear(); cand = null; down = false; downT = 0; dirty = false; beatKey = ''; mineKey = ''; startT = -99; lastCfg = null; tick.lk = null; cl = 0; clN++; memSent = ''; memT = 0; holdT = 0; opQ = null; }
  function gone(t, quiet) { if (!R) return; const g = Net.active() && G.net.room; R = null; reset(); closeBox(); shelf(false); if (g && !G.over) { HUD.toast(t, 'warn'); if (G.state === 'play') setTimeout(() => { if (!R && G.net && G.net.room) toLobby(); }, 1200); } else note(t, quiet ? 'info' : 'warn'); paint(); if (G.state === 'lobby') HUD.renderLobby(); }
  // 다음 hub: 경기 중이면 경기 안의 사람 먼저 · 기기 힘 순
  function nextHub() { const g = inGame(), Q = R.members.filter((m) => m.uid !== me() && !m.aw && !m.rl && up(links.get(m.uid))); return Q.sort((a, b) => (g ? (b.st === 'game') - (a.st === 'game') : 0) || (b.pw || 0) - (a.pw || 0))[0] || null; }
  function leave(page, t) {
    if (!R) { if (busy) fail('취소했습니다'); return; }
    if (isHub()) {
      const n = nextHub(), o = R.owner === me() ? (R.members.filter((m) => m.uid !== me() && !m.aw).sort((a, b) => (a.j || 0) - (b.j || 0))[0] || {}).uid : R.owner;
      if (n) all({ k: 'bye', next: n.uid, ep: R.ep + 1, owner: o, pg: page ? 1 : 0, ban: banned.size ? [...banned] : undefined }); else if (!page) rpc('room_close', { p_id: R.id }).catch(() => {});
    } else ctl(links.get(R.hub), { k: page ? 'aw' : 'bye' });
    if (page) return;
    const L0 = [...links.values()], g = Net.active() && G.net.room; links.clear(); setTimeout(() => { for (const L of L0) kill(L); }, 500);
    R = null; reset(); closeBox(); shelf(false); if (g && (G.state === 'play' || G.state === 'result')) toLobby(); note(t || '초대 방에서 나왔습니다', t ? 'warn' : 'info'); paint(); if (G.state === 'lobby') HUD.renderLobby();
  }
  // 경기에서 로비로 나감 (11_game.js toLobby — Net.leave 바로 뒤): 내가 hub 이고 아직 경기 중인 사람이 있으면 그 가운데 한 기기로 옮긴다 (신호는 내 연결을 거쳐)
  function quitMatch() {
    if (R && isHub()) handGame();
  }
  // 새로고침해도 방으로: 방 번호를 이 탭에 적어 둔다
  function shelf(on) { try { if (on && R) sessionStorage.setItem(SHELF, JSON.stringify({ id: R.id, u: me(), t: Date.now(), code: R.code, set: R.set, own: isOwner() ? 1 : 0 })); else sessionStorage.removeItem(SHELF); } catch (e) { /* */ } }
  async function resume() {
    let s = null; try { s = JSON.parse(sessionStorage.getItem(SHELF) || 'null'); } catch (e) { /* */ }
    if (!s || s.u !== me() || R || busy) return; if (Date.now() - s.t > 6 * 3600e3) { shelf(false); return; }
    const b = busy = { what: 'back', t: now() }, off = () => busy !== b, t0 = now(); paint();
    try {
      let d = null; for (let i = 0; i < 4; i++) { if (i) await new Promise((r) => setTimeout(r, 2000)); if (off()) return; d = await rpc('room_who', { p_id: s.id }); if (off()) return; if (!d || d.closed || d.hub !== me()) break; }   // 서버 역할이던 내가 새로고침: 다음 기기가 이어받을 때까지 잠깐
      if (d && !d.closed && d.hub === me() && d.age < now() - t0 - 0.7) { busy = null; shelf(false); paint(); return; }   // 기다리는 동안에도 살아 있음 알림이 왔다 = 다른 탭(복제한 탭)이 그 방을 열고 있다 → 이 탭은 건드리지 않는다
      if (!d || d.closed || d.age > 75) { busy = null; shelf(false); paint(); return; }
      const box = await openBox(); if (off()) return; if (!box) throw new Error('box'); reset(); busy.t = now();
      if (d.hub !== me()) { dial(d.hub, d.door); return; }
      const e = await rpc('room_take', { p_id: s.id, p_ep: d.ep, p_door: ib, p_given: true }); if (off()) return; busy = null; if (!e || !e.ok) { closeBox(); shelf(false); paint(); return; }   // 혼자 있던 방 → 그대로 다시 연다
      R = { id: s.id, code: s.code, owner: me(), hub: me(), ep: e.ep, mid: null, set: cleanSet(s.set), members: [Object.assign(myInfo(), { j: Date.now() })] }; looks.set(me(), myLook()); beatT = 0; quietT = now(); note('초대 방으로 돌아왔습니다', 'ok'); paint(); HUD.renderLobby();
    } catch (e) { if (off()) return; busy = null; closeBox(); paint(); }
  }
  window.addEventListener('pagehide', () => { try { if (R) { shelf(true); leave(true); } } catch (e) { /* */ } });
  setTimeout(function wait() { if (Cloud.uid && G.state === 'lobby') resume(); else if (now() < 120) setTimeout(wait, 700); }, 2500);

  const active = () => !!R || !!busy;
  return { MAX, MIN_LV, create, join, leave, ask, why, split, quitMatch, link, take, bus, moveTo, cleanSet, ready, inGame, isOwner, isHub, active, mem, look: (u) => looks.get(u), links,
    set: (s) => { store.set('roomSet', cleanSet(Object.assign({}, R && R.set, s))); ask({ o: 'set', s }); }, start: () => ask({ o: 'start' }), kick: (uid) => ask({ o: 'kick', uid }), shut: () => ask({ o: 'close' }),
    get state() { return R; }, get busy() { return busy; }, get down() { return down; }, get cand() { return cand; }, get ib() { return ib; } };
})();
