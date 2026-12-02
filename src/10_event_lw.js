// ============================================================
// 10_event_lw.js — 로비 상단 '이벤트': LOW WATER 콜라보 이벤트 (v25 — 계정마다 1번)
//  ① 생존 이벤트: LOW WATER 에서 CHAPTER 01 — ENTRY 를 끝내면(v25.01~ 터빈 홀 북쪽 비상 출구로 탈출) → 골드 탄피 30,000 + 칭호 '수몰 구역 생존자'
//  · 계정 연동 (supabase/lowwater.sql): 로그인한 계정마다 연결 코드가 하나 있고(lw_links — 백룸 코드와 따로),
//    'LOW WATER 들어가기'가 그 코드를 주소 뒤(#ldr=코드)로 넘긴다
//    → LOW WATER(src/platform/LdrBridge.ts)는 그 기기에서 챕터를 끝낼 때마다 서버에 기록한다 (lw_progress — 로그인 없이 코드로)
//    → 이 창은 서버의 기록(lw_state)으로 진행을 보여 주고, 받기(lw_claim)는 서버가 계정마다 한 번만 허락한다
//  · 보상은 Eco.grant(보상 대기열)로 넣는다 — 계정을 불러오는 중이어도 사라지지 않음 (id 'lwx1:' + 계정)
//  · LOW WATER 탭이 열려 있으면 기록하자마자 postMessage('ldr-lw-event')로 알려 오고,
//    메뉴의 'Last Drop Royale 로 돌아가기'는 진행이 있으면 ?lwx=1 을 달고 돌아온다
//  · 이벤트 창 그리기·빨간 점은 10_event.js(EvBR)가 하고, 이 파일은 카드 한 장(card)과 상태만 맡는다
// ============================================================
const LW_EVENT = { url: 'https://low-water-game.vercel.app/', origin: 'https://low-water-game.vercel.app', gold: 30000, title: '수몰 구역 생존자' };
// LOW WATER 의 챕터 — 서버 lw_event_ok · LOW WATER src/core/types.ts ChapterId 와 같은 id [id, 이름]
const LW_CHAPTERS = [['entry', 'CHAPTER 01 — ENTRY']];
const EvLW = (() => {
  const K = 'evLW', el = (id) => document.getElementById(id);
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  // 기기 기록: goT = 'LOW WATER 들어가기'를 누른 때 · seen = 이벤트 창에서 이 카드를 봄
  const get = () => { const s = store.get(K, null); return s && typeof s === 'object' ? s : { goT: 0, seen: 0 }; };
  const put = (s) => store.set(K, s);
  const local = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const okOrigin = (o) => o === LW_EVENT.origin || (local() && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o));   // 로컬 개발 때는 로컬 LOW WATER 도
  let art = null, msgT = null;

  // ---------- 계정 상태 (서버 lw_state) ----------
  //  st: idle · guest(로그인 안 함) · wait(계정 불러오는 중) · load · ok · off(서버에 lowwater.sql 이 아직 없음) · err
  const A0 = (uid) => ({ st: 'idle', uid, code: null, ev: new Map(), claims: new Set(), t: 0, err: '' });
  let A = A0(null), syncP = null, busy = '';
  function sync(force) {
    const uid = (typeof Cloud !== 'undefined' && Cloud.uid) || null;
    if (A.uid !== uid) A = A0(uid);
    if (!uid) { A.st = typeof Cloud !== 'undefined' && Cloud.status === 'restoring' ? 'wait' : 'guest'; return Promise.resolve(A); }
    const sb = Cloud.client(); if (!sb) { A.st = 'wait'; return Promise.resolve(A); }
    if (syncP) return syncP;
    if (!force && A.st === 'ok' && Date.now() - A.t < 20000) return Promise.resolve(A);
    if (A.st !== 'ok') A.st = 'load';
    syncP = (async () => {
      try {
        const { data, error } = await sb.rpc('lw_state');
        if (Cloud.uid !== uid) return A;   // 그사이 계정이 바뀜
        if (error) throw error;
        A.code = (data && typeof data.code === 'string' && /^[0-9a-f]{40}$/.test(data.code)) ? data.code : null;
        A.ev = new Map(((data && data.ev) || []).filter((x) => x && typeof x.e === 'string').map((x) => [x.e, x.at]));
        A.claims = new Set(((data && data.claims) || []).filter((x) => typeof x === 'string'));
        A.st = 'ok'; A.t = Date.now(); A.err = '';
      } catch (e) {
        const m = String((e && e.message) || e).toLowerCase();
        A.st = e && (e.code === 'PGRST202' || m.includes('could not find') || m.includes('does not exist')) ? 'off' : 'err';
        A.err = Cloud.msgOf(e);
      } finally { syncP = null; }
      return A;
    })();
    return syncP;
  }
  const cleared = (ch) => A.ev.has('chapter_complete:' + ch);
  // 이벤트 상태: lock(로그인·서버 확인 전) · run(진행 중) · ready(받을 수 있음) · done(받음)
  function evSt() {
    if (A.st !== 'ok') return 'lock';
    if (A.claims.has('entry') || (STATS.eco && STATS.eco.lwx)) return 'done';
    return cleared('entry') ? 'ready' : 'run';
  }
  const ready = () => evSt() === 'ready';
  // 이벤트 창을 열어 보지 않은 새 이벤트 (상단 버튼 빨간 점)
  const fresh = () => !get().seen && evSt() !== 'done';

  // ---------- LOW WATER 배너 그림 (외부 이미지 없이 캔버스로: 한밤의 댐 · 낮은 수위 · 손전등 빛줄기 · 비) ----------
  function banner() {
    if (art) return art;
    const W = 720, H = 240, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#04080b'); sky.addColorStop(0.55, '#0b1a1f'); sky.addColorStop(1, '#03070a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // 먼 산 능선
    g.fillStyle = '#071114'; g.beginPath(); g.moveTo(0, 120); for (let x = 0; x <= W; x += 24) g.lineTo(x, 112 - Math.sin(x * 0.011) * 18 - Math.sin(x * 0.037) * 7); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    // 댐 벽 (사다리꼴 콘크리트 + 수문 칸)
    const dx = W * 0.56, top = 92, bot = 176;
    g.fillStyle = '#1d2a2d'; g.beginPath(); g.moveTo(dx - 210, top); g.lineTo(dx + 210, top); g.lineTo(dx + 250, bot); g.lineTo(dx - 250, bot); g.closePath(); g.fill();
    g.fillStyle = '#2a3a3e'; g.fillRect(dx - 214, top - 6, 428, 7);
    for (let i = -4; i <= 4; i++) { const x = dx + i * 46; g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 3, top + 4, 6, bot - top - 4); }
    for (let i = -3; i <= 3; i += 2) { const x = dx + i * 46 + 23; g.fillStyle = '#0d1517'; g.fillRect(x - 14, top + 30, 28, 34); g.strokeStyle = 'rgba(127,163,168,0.35)'; g.lineWidth = 1; g.strokeRect(x - 14, top + 30, 28, 34); }
    // 수위 표시 (EL. 312.5 m) — 붉은 경고 띠
    g.fillStyle = 'rgba(200,60,40,0.85)'; g.fillRect(dx - 238, 150, 16, 3); g.fillRect(dx - 238, 160, 10, 2); g.fillRect(dx - 238, 168, 16, 3);
    g.font = '600 10px "IBM Plex Sans KR", monospace'; g.fillStyle = 'rgba(220,120,100,0.9)'; g.fillText('EL. 312.5', dx - 218, 154);
    // 낮은 수면 + 반사
    const wy = 182, wv = g.createLinearGradient(0, wy, 0, H); wv.addColorStop(0, '#0d2328'); wv.addColorStop(1, '#020506'); g.fillStyle = wv; g.fillRect(0, wy, W, H - wy);
    g.strokeStyle = 'rgba(127,163,168,0.22)'; g.lineWidth = 1;
    for (let y = wy + 4; y < H; y += 7) { g.beginPath(); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 1.4); g.stroke(); }
    // 손전등 빛줄기 (왼쪽 아래에서 댐으로)
    const bx = 70, by = 210, bm = g.createRadialGradient(bx, by, 4, bx, by, 360);
    bm.addColorStop(0, 'rgba(255,244,214,0.55)'); bm.addColorStop(0.5, 'rgba(255,240,200,0.12)'); bm.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = bm; g.beginPath(); g.moveTo(bx, by); g.lineTo(dx - 30, top + 10); g.lineTo(dx + 60, top + 70); g.closePath(); g.fill();
    // 비
    g.strokeStyle = 'rgba(160,190,200,0.16)'; g.lineWidth = 1;
    for (let i = 0; i < 140; i++) { const x = (i * 97.3) % W, y = (i * 53.7) % H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 11); g.stroke(); }
    // 가장자리 어둡게
    const vg = g.createRadialGradient(W * 0.5, H * 0.5, 40, W * 0.5, H * 0.5, W * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    // 제목
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.font = '800 56px "Saira Condensed", "Arial Narrow", sans-serif';
    g.fillStyle = 'rgba(127,163,168,0.35)'; g.fillText('LOW WATER', 30, 70); g.fillStyle = '#d8e6e8'; g.fillText('LOW WATER', 28, 68);
    g.font = '600 16px "IBM Plex Sans KR", sans-serif'; g.fillStyle = 'rgba(216,230,232,0.88)'; g.fillText('청류댐 제2수력발전소 — 수위가 내려간 밤, 안으로 들어가라', 30, 94);
    return (art = c.toDataURL('image/jpeg', 0.86));
  }

  // ---------- 흐름 ----------
  // LOW WATER 열기: 계정 연결 코드(#ldr=) + 돌아올 주소(r) 를 달고 새 탭으로
  //  (window.open 은 누른 그 순간에 불러야 팝업이 막히지 않는다 → 연결 코드는 창을 열 때 미리 받아 둠)
  function go() {
    if (A.st !== 'ok' || !A.code) { sync(true).then(() => EvBR.refresh()); return; }
    const s = get(); s.goT = Date.now(); put(s);
    const u = new URL(LW_EVENT.url); u.searchParams.set('from', 'ldr'); u.searchParams.set('r', location.origin + location.pathname); u.hash = 'ldr=' + A.code;
    const w = window.open(u.toString(), '_blank');   // opener 를 남겨 둠 → 챕터를 끝내면 LOW WATER 탭이 이 창에 바로 알림
    if (!w) location.href = u.toString();             // 팝업이 막혔으면 이 탭에서 이동 (메뉴의 돌아가기 버튼으로 확인)
    EvBR.refresh();
  }
  // LOW WATER 가 기록했다는 알림 / 돌아옴 → 다시 불러와 보여 줌
  function recorded(key) {
    EvBR.open().then(() => {
      const ch = typeof key === 'string' && key.startsWith('chapter_complete:') ? key.slice(17) : '';
      const nm = (LW_CHAPTERS.find(([id]) => id === ch) || [])[1];
      if (A.st !== 'ok') return;
      if (ch && cleared(ch)) flash(`LOW WATER 진행이 계정에 기록됐습니다 — ${nm || ch} 완료`);
      else if (!ch) flash(cleared('entry') ? 'LOW WATER 에서 돌아왔습니다 — CHAPTER 01 완료가 계정에 기록돼 있습니다' : 'LOW WATER 에서 돌아왔습니다 — 아직 계정에 기록된 챕터가 없습니다');
    });
    try { Audio.init(); Audio.ui(); } catch (e) { /* 소리 없이도 */ }
  }
  // 보상 받기: 서버가 계정마다 한 번만 'ok' → 보상 대기열에 넣음
  async function claim() {
    if (busy || evSt() !== 'ready') return;
    busy = 'entry'; EvBR.refresh();
    try {
      const { data, error } = await Cloud.client().rpc('lw_claim', { p_ev: 'entry' });
      if (error) throw error;
      if (data === 'ok') {
        A.claims.add('entry');
        const r = Eco.grant({ id: 'lwx1:' + A.uid, gold: LW_EVENT.gold, lwx: 1 });
        busy = ''; const m = el('evMsg'); if (m) m.hidden = true;
        EvBR.refresh('lw');
        if (r === 'wait') flash('계정을 불러오는 중입니다 — 다 불러오면 보상이 계정에 들어갑니다');
        return;
      }
      if (data === 'already') { A.claims.add('entry'); flash('이 계정은 이미 이 이벤트 보상을 받았습니다'); }
      else if (data === 'not-yet') { A.t = 0; await sync(true); flash('아직 계정에 기록된 CHAPTER 01 완료가 없습니다'); }
      else flash('보상을 받지 못했습니다 (' + data + ')');
    } catch (e) { flash('보상을 받지 못했습니다 — ' + Cloud.msgOf(e)); }
    busy = ''; EvBR.refresh();
  }
  // 프로필 칭호 목록의 진행 표시 (10_ui_profile.js)
  function prog() {
    if (typeof Cloud === 'undefined' || !Cloud.user) return '로그인 후 로비 위 이벤트에서';
    const st = evSt();
    return st === 'done' ? '받음' : st === 'ready' ? '이벤트 창에서 보상 받기' : st === 'lock' ? '이벤트 창을 열어 확인' : 'LOW WATER CHAPTER 01 완료';
  }

  // ---------- 화면 (카드 한 장 — EvBR.render 가 이벤트 창에 넣음) ----------
  function flash(msg) { const m = el('evMsg'); if (!m) return; m.textContent = msg; m.hidden = false; clearTimeout(msgT); msgT = setTimeout(() => { m.hidden = true; }, 6000); }
  const GOLD_SVG = '<svg viewBox="0 0 24 24" class="evb-cur"><circle cx="12" cy="12" r="9" fill="url(#g-gold)" stroke="#5a3a08" stroke-width="1.2"/><path d="M9 8h6M9 12h6M9 16h6" stroke="#5a3a08" stroke-width="1.4" stroke-linecap="round"/></svg>';
  function btn(label, cls, fn) { const b = h('button', 'btn ' + cls, label); b.type = 'button'; if (fn) b.addEventListener('click', () => { try { Audio.init(); Audio.ui(); } catch (e) { /* 소리 없이도 */ } fn(); }); return b; }
  function card(just) {
    const st = evSt(), s = get();
    if (!s.seen) { s.seen = 1; put(s); }
    const c = h('div', 'evb evb-lw' + (st === 'ready' ? ' ready' : st === 'done' ? ' done' : ''));
    const top = h('div', 'evb-art'); top.style.backgroundImage = `url(${banner()})`;
    top.appendChild(h('span', 'evb-tag', 'NEW · 콜라보 이벤트 · 다른 게임'));
    c.appendChild(top);
    const txt = h('div', 'evb-txt');
    txt.appendChild(h('b', 'evb-title', 'LOW WATER 생존 이벤트'));
    txt.appendChild(h('p', 'evb-desc', '수위가 내려간 밤의 수력발전소, <b>LOW WATER</b> 에서 <b>CHAPTER 01 — ENTRY</b> 를 끝까지 (터빈 홀 북쪽 비상 출구까지) 살아서 빠져나가면 이 게임에서 보상을 드립니다. 어둠 속에 무언가가 있습니다 — 손전등 배터리를 아끼세요.'));
    const p = st === 'done' ? 4 : st === 'ready' ? 3 : s.goT ? 1 : 0, steps = h('ol', 'evb-steps');
    [['LOW WATER 들어가기', '아래 버튼으로 새 탭에서 — 이 계정과 연결됨 · 휴대폰도 가능'], ['CHAPTER 01 완료', '북쪽 비상 출구로 탈출'], ['계정에 기록', '완료하면 자동 · 이 창이 열려 있으면 바로'], ['보상 받기', '여기서 받기 — 계정마다 한 번']]
      .forEach(([a, b], i) => steps.appendChild(h('li', i < p ? 'on' : '', `<b>${a}</b><span>${b}</span>`)));
    txt.appendChild(steps);
    const rw = h('div', 'evb-rw'); rw.appendChild(h('span', 'evb-rw-k', '보상'));
    rw.appendChild(h('span', 'evb-chip', `${GOLD_SVG}<b>${LW_EVENT.gold.toLocaleString()}</b> 골드 탄피`));
    rw.appendChild(h('span', 'evb-chip', `<span class="ttl sm ttl-lw_entry">${LW_EVENT.title}</span> 칭호`));
    txt.appendChild(rw);
    const act = h('div', 'evb-act'), se = h('span', 'evb-st');
    const goBtn = (cls, label) => { const b = btn(label || 'LOW WATER 들어가기 ↗', cls, go); if (!A.code) b.disabled = true; return b; };
    if (A.st === 'guest') { se.textContent = '로그인한 계정마다 한 번 받을 수 있습니다'; act.appendChild(btn('로그인하고 참여', 'amber', () => { el('evPanel').hidden = true; Cloud.open(); })); }
    else if (A.st !== 'ok' && A.st !== 'off' && A.st !== 'err') se.innerHTML = '<i class="evb-wait"></i>계정의 이벤트 기록을 불러오는 중…';
    else if (A.st === 'off') { se.textContent = '이벤트 서버 준비 중입니다 — 잠시 뒤 다시 열어 주세요'; act.appendChild(btn('다시 확인', '', () => { sync(true).then(() => EvBR.refresh()); })); }
    else if (A.st === 'err') { se.textContent = '이벤트 기록을 불러오지 못했습니다 — ' + A.err; act.appendChild(btn('다시 시도', '', () => { sync(true).then(() => EvBR.refresh()); })); }
    else if (st === 'done') {
      se.textContent = just ? `받았습니다 — 골드 탄피 ${LW_EVENT.gold.toLocaleString()} · 칭호 ‘${LW_EVENT.title}’ (프로필에서 바꿀 수 있음)` : '이 계정은 받았습니다 — LOW WATER 에는 계정과 연결된 채 계속 들어갈 수 있어요';
      act.appendChild(goBtn('ghost', 'LOW WATER 다시 들어가기 ↗'));
      const b = btn('받음 ✓', '', null); b.disabled = true; act.appendChild(b);
    } else if (st === 'ready') { se.textContent = 'CHAPTER 01 완료 확인!'; act.appendChild(goBtn('ghost')); const b = btn(busy ? '받는 중…' : '보상 받기', 'amber pulse', claim); if (busy) b.disabled = true; act.appendChild(b); }
    else { if (s.goT) se.innerHTML = '<i class="evb-wait"></i>LOW WATER 에서 CHAPTER 01 완료를 기다리는 중…'; else se.textContent = '아직 참여하지 않았습니다'; act.appendChild(btn('↻', 'ghost', () => { A.t = 0; sync(true).then(() => EvBR.refresh()); })); act.appendChild(goBtn(s.goT ? '' : 'amber')); }
    act.prepend(se); txt.appendChild(act);
    if (just) { const pp = h('div', 'evb-pop', `+${LW_EVENT.gold.toLocaleString()}`); c.appendChild(pp); setTimeout(() => pp.remove(), 1600); }
    c.appendChild(txt);
    return c;
  }

  // ---------- 시작 (EvBR.init 이 로비 준비 때 한 번 부름) ----------
  let pending = null;   // 경기 중에 온 알림 · 돌아오기 링크 → 로비에 들어오면 처리 (진행 키, '' = 돌아옴)
  function init() {
    // LOW WATER 탭이 이 창에 바로 알림 (window.opener.postMessage) — 연결 코드는 들어 있지 않다 · 서버 기록을 다시 읽을 뿐
    window.addEventListener('message', (e) => {
      const d = e.data; if (!okOrigin(e.origin) || !d || d.type !== 'ldr-lw-event') return;
      const key = typeof d.key === 'string' ? d.key.slice(0, 80) : '';
      if (G.state === 'lobby') { A.t = 0; setTimeout(() => recorded(key), 1200); }   // LOW WATER 가 서버에 보내는 사이를 조금 기다림
      else pending = key;
    });
    // LOW WATER 메뉴의 돌아가기 버튼: ?lwx=1 → 로비에서 처리하고 주소에서 지움
    try { const q = new URLSearchParams(location.search); if (q.get('lwx')) { pending = ''; q.delete('lwx'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } } catch (e) { /* 주소 못 읽으면 건너뜀 */ }
  }
  // 로비에 들어올 때마다 (EvBR.lobby 가 부름): 경기 중에 온 알림 · 돌아오기 링크를 처리하고, 서버 기록을 (20초에 한 번까지) 새로
  function lobby() {
    if (pending !== null) { const k = pending; pending = null; A.t = 0; recorded(k); return; }
    sync().then(() => EvBR.refresh());
  }
  return { init, lobby, sync, card, banner, prog, ready, fresh, get acct() { return A; } };
})();
