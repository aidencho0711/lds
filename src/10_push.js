// ============================================================
// 10_push.js — 알림 받기 (웹 푸시 · v36.1)
//  · 휴대폰 · PC 알림: 새 업데이트(중간 · 대규모) · 새 공지 · 내 건의 글 답변 → 그때 / 가끔(3~4시간에 한 번 올까 말까 · 밤 22~10시 쉼) 보상 · 전투 알림
//    보내는 쪽: supabase/push.sql(구독 · 줄 세우기 · pg_cron) + Edge Function 'push'(supabase/functions/push) · 받는 쪽: public/sw.js 'push'
//  · 켜기: 설정 › 기타 › 「알림 받기」 또는 로비의 알림 안내 창 → 그 누름에서만 브라우저 허락 창(Notification.requestPermission) → 구독 → push_save
//    안내 창은 저절로 한 번만: 경기를 한 판 끝냈거나 두 번째로 연 날부터 · 허락을 아직 묻지 않은 브라우저 · 「나중에」 면 7일 뒤 한 번 더, 두 번째 「나중에」 면 그만
//  · 게임을 열 때마다(그리고 로그인 · 로그아웃 때) 구독을 다시 저장 — 마지막으로 연 때(방금 놀았으면 접속 알림을 건너뜀) · 계정(건의 답변) · 시간대
//  · 쓸 수 없는 곳: 서비스 워커가 없는 곳(last-drop.html · iframe · file: · 로컬 http 는 'lastdrop.sw' 시험 표시가 있을 때만) · 앱 안 브라우저
//    아이폰 · 아이패드: 홈 화면에 추가한 앱(iOS 16.4+)에서만 — 사파리 탭에서는 설치 안내(10_app.js)로
//  · 알림을 누르면: 열린 게임 창으로(서비스 워커가 postMessage) 또는 새 창 ?from=push&go=종류 → 건의 답변이면 게시판, 공지면 공지 창
//  · 저장: store 'push' = { on: 켜 두길 원함, nudge: 접속 알림, ask: 「나중에」 횟수, askT: 마지막으로 물은 때, boots: 연 횟수 }
// ============================================================
const Push = (() => {
  const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const S = Object.assign({ on: false, nudge: true, ask: 0, askT: 0, boots: 0 }, store.get('push', {}));
  const save = () => store.set('push', { on: S.on, nudge: S.nudge, ask: S.ask, askT: S.askT, boots: S.boots });
  let busy = false, msg = '', ep = null, asked = false, askT = null, goKind = '';
  const has = () => { try { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext; } catch (e) { return false; } };
  const app = () => { try { return App.state(); } catch (e) { return {}; } };
  const perm = () => { try { return Notification.permission; } catch (e) { return 'denied'; } };
  // 이 화면에서 켤 수 있나 — 'ok' · 'ios'(홈 화면 앱에서만) · 'inapp' · 'none'
  function where() {
    const a = app();
    if (a.ios && !a.app) return 'ios';
    if (a.inapp) return 'inapp';
    if (!has() || !document.querySelector('link[rel="manifest"]')) return 'none';
    if (location.protocol === 'http:') { let t = false; try { t = localStorage.getItem('lastdrop.sw') === '1'; } catch (e) { /* */ } if (!t) return 'none'; }
    return 'ok';
  }
  const live = () => S.on && perm() === 'granted' && where() === 'ok';

  async function rpc(fn, args) {
    if (!Cloud.enabled) throw new Error('온라인 기능이 꺼져 있습니다');
    const sb = Cloud.client() || await Cloud.sdk();
    const tmo = new Promise((_, rej) => setTimeout(() => rej(new Error('서버가 답하지 않습니다 — 잠시 뒤 다시')), 15000));
    const { data, error } = await Promise.race([sb.rpc(fn, args), tmo]);
    if (error) throw new Error(/push_|function|schema cache/i.test(error.message || '') ? '알림 서버가 아직 준비되지 않았어요' : (Cloud.msgOf ? Cloud.msgOf(error) : error.message));
    return data;
  }
  // 서비스 워커 (10_app.js 가 불러온 뒤 1.5초에 등록) — 10초까지 기다림
  async function reg() {
    const S2 = navigator.serviceWorker;
    const r = await S2.getRegistration().catch(() => null); if (r && r.active) return r;
    return Promise.race([S2.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('서비스 워커가 준비되지 않았어요 — 새로고침 뒤 다시')), 10000))]);
  }
  const u8 = (s) => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
  // 구독을 서버에 (있으면 고침) — 없으면 새로 구독 (허락은 이미 받은 상태에서만 부름)
  async function sync(fresh) {
    const r = await reg();
    let sub = await r.pushManager.getSubscription();
    if (sub && fresh) { /* 그대로 씀 — 서버 키가 바뀌었으면 아래에서 다시 */ }
    if (!sub) {
      const k = await rpc('push_vapid'); if (!k) throw new Error('알림 서버가 아직 준비되지 않았어요 — 잠시 뒤 다시');
      sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(k) });
    }
    const j = sub.toJSON(), res = await rpc('push_save', { p_ep: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_news: true, p_nudge: !!S.nudge, p_tzo: new Date().getTimezoneOffset() });
    if (res === 'key' || res === 'ep') { // 서버가 모르는 모양 — 한 번 새로 구독
      if (!fresh) { await sub.unsubscribe().catch(() => {}); return sync(true); }
      throw new Error('이 브라우저의 알림 서비스는 아직 지원하지 않아요');
    }
    ep = j.endpoint; return true;
  }
  // 켜기 — 누름(사용자 동작) 안에서 부를 것: 허락 창을 먼저 (기다린 뒤에 물으면 브라우저가 막을 수 있음)
  async function enable() {
    if (busy) return; const w = where();
    if (w !== 'ok') { msg = WHY[w]; render(); return false; }
    busy = true; msg = '허락을 기다리는 중…'; render();
    try {
      const p = perm() === 'granted' ? 'granted' : await Notification.requestPermission();
      if (p !== 'granted') { S.on = false; save(); msg = p === 'denied' ? WHY.denied : '알림을 허락하지 않았어요 — 언제든 다시 켤 수 있어요'; return false; }
      msg = '알림 서버에 등록하는 중…'; render();
      await sync(); S.on = true; save(); msg = '알림을 켰어요 — 「알림 보내 보기」로 확인해 보세요';
      return true;
    } catch (e) { msg = '알림을 켜지 못했어요 — ' + ((e && e.message) || e); return false; }
    finally { busy = false; render(); }
  }
  async function disable() {
    if (busy) return; busy = true; S.on = false; save(); render();
    try {
      const r = await navigator.serviceWorker.getRegistration(), sub = r && await r.pushManager.getSubscription();
      if (sub) { const e2 = sub.endpoint; await sub.unsubscribe().catch(() => {}); await rpc('push_drop', { p_ep: e2 }).catch(() => {}); }
      ep = null; msg = '알림을 껐어요';
    } catch (e) { msg = '알림을 껐어요'; }
    finally { busy = false; render(); }
  }
  async function setNudge(v) { S.nudge = !!v; save(); render(); if (live()) try { await sync(); } catch (e) { msg = (e && e.message) || String(e); render(); } }
  async function test() {
    if (busy || !live()) return; busy = true; msg = '보내는 중…'; render();
    try {
      if (!ep) await sync();
      const r = await rpc('push_test', { p_ep: ep });
      msg = r === 'ok' ? '보냈어요 — 몇 초 안에 알림이 와요 (게임 화면을 보고 있으면 휴대폰 알림 줄에)' : r === 'wait' ? '1분에 한 번 보낼 수 있어요' : '구독을 찾지 못했어요 — 알림을 껐다 다시 켜 주세요';
    } catch (e) { msg = (e && e.message) || String(e); }
    finally { busy = false; render(); }
  }
  const WHY = {
    ios: '아이폰 · 아이패드는 홈 화면에 추가한 앱에서만 알림을 받을 수 있어요 (iOS 16.4 이상) — 공유 › 홈 화면에 추가 뒤 그 아이콘으로 열어 켜 주세요',
    inapp: '카카오톡 · 네이버 같은 앱 안 브라우저에서는 알림을 받을 수 없어요 — Chrome · 삼성 인터넷 · 사파리로 열어 주세요',
    none: '이 화면에서는 알림을 쓸 수 없어요 — 게임 주소(https)를 Chrome · Edge · 삼성 인터넷 · 파이어폭스로 열거나 앱으로 설치해 주세요',
    denied: '브라우저에서 이 사이트의 알림을 막아 두었어요 — 주소창 왼쪽 자물쇠(사이트 설정) › 알림 › 허용으로 바꾼 뒤 다시 켜 주세요',
  };

  // ---------- 설정 › 기타 ----------
  let box = null;
  function row() {
    box = h('div', 'push-set'); fill(); return box;
  }
  function render() { if (box && box.isConnected) fill(); fillAsk(); }
  function sw(on, dis, fn) {
    const b = h('button', 'set-sw' + (on ? ' on' : '')); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!on)); b.disabled = !!dis;
    b.innerHTML = '<i></i>'; b.appendChild(h('span', '', on ? '켬' : '끔')); b.addEventListener('click', () => { Audio.ui(); fn(); }); return b;
  }
  function item(nm, d, ctl) {
    const r = h('div', 'set-item'), L = h('div', 'set-lbl'); L.appendChild(h('div', 'set-nm', nm)); if (d) L.appendChild(h('div', 'set-desc', d)); r.appendChild(L);
    const C = h('div', 'set-ctl'); C.appendChild(ctl); r.appendChild(C); return r;
  }
  function fill() {
    if (!box) return; box.innerHTML = '';
    const w = where(), on = live();
    box.appendChild(item('알림 받기', '새 업데이트 · 새 공지 · 내 건의 글의 답변을 휴대폰 · PC 알림으로 · 게임을 닫아 두어도 옵니다', sw(on, busy, () => (on ? disable() : enable()))));
    if (on) {
      box.appendChild(item('접속 알림', '가끔(3~4시간에 한 번 올까 말까 · 밤 10시~아침 10시는 쉼) 「보상 받기」 · 「전투에 참여하세요!」 같은 짧은 알림 · 방금 게임을 했으면 건너뜁니다', sw(S.nudge, busy, () => setNudge(!S.nudge))));
      const b = h('button', 'btn sm', '알림 보내 보기'); b.type = 'button'; b.disabled = busy; b.addEventListener('click', () => { Audio.ui(); test(); });
      box.appendChild(item('확인', '이 기기로 시험 알림을 하나 보냅니다 (1분에 한 번)', b));
    }
    const note = msg || (w !== 'ok' ? WHY[w] : S.on && perm() === 'denied' ? WHY.denied : '');
    if (note) box.appendChild(h('div', 'set-note' + (/못|막아|없어요|쓸 수|않았/.test(note) ? ' warn' : ''), note));
    if (w === 'ios') { const b = h('button', 'btn sm ghost', '홈 화면에 추가하는 법'); b.type = 'button'; b.addEventListener('click', () => { try { SetUI.close(); App.open(); } catch (e) { /* */ } }); box.appendChild(b); }
  }

  // ---------- 로비 안내 창 (저절로 한 번 · 허락 창은 「알림 켜기」를 누를 때만) ----------
  let pnl = null;
  function art(still) {
    const cards = [['🆕 새 업데이트', '새 모드가 나왔어요 — 확인해 보세요', '방금'], ['💬 건의에 답변이 달렸어요', '「랭크전 보상 늘려 주세요」 — 수락됐어요', '12분 전'], ['⚔️ 전투에 참여하세요!', '수송기가 이륙 준비 중이에요', '1시간 전']];
    let s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220" class="push-art" aria-hidden="true"><defs><linearGradient id="pshS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2a2c"/><stop offset="1" stop-color="#0b1112"/></linearGradient><radialGradient id="pshG" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="rgba(240,164,58,.28)"/><stop offset="1" stop-color="rgba(240,164,58,0)"/></radialGradient><clipPath id="pshC"><rect x="78" y="14" width="144" height="196" rx="18"/></clipPath></defs>';
    s += '<circle cx="150" cy="96" r="120" fill="url(#pshG)"/>';
    for (let i = 0; i < 4; i++) s += `<circle class="push-ring r${i}" cx="246" cy="40" r="${14 + i * 9}" fill="none" stroke="rgba(240,164,58,${0.5 - i * 0.1})" stroke-width="1.4"/>`;
    s += '<rect x="72" y="8" width="156" height="208" rx="24" fill="#05090a" stroke="#3d4a47" stroke-width="2"/><rect x="78" y="14" width="144" height="196" rx="18" fill="url(#pshS)"/>';
    s += '<g clip-path="url(#pshC)">';
    for (let i = 0; i < 7; i++) s += `<path d="M${70 + i * 6} ${150 + i * 12} q40 -${26 + i * 4} 80 -${8 + i} t80 ${12 + i * 3}" fill="none" stroke="rgba(120,170,150,.09)" stroke-width="1"/>`;
    s += '<text x="150" y="52" text-anchor="middle" font-size="30" font-weight="700" fill="#e9e2cf" opacity=".92" font-family="inherit">18:42</text><text x="150" y="66" text-anchor="middle" font-size="8" fill="#9aa59f" font-family="inherit">12월 13일 토요일</text>';
    cards.forEach((c, i) => {
      const y = 78 + i * 42;
      s += `<g class="push-card c${i}"><rect x="86" y="${y}" width="128" height="36" rx="9" fill="rgba(233,226,207,.12)" stroke="rgba(233,226,207,.16)"/>${still ? `<rect x="92" y="${y + 6}" width="13" height="13" rx="3" fill="#f0a43a"/>` : `<image href="icons/icon-192.png" x="92" y="${y + 6}" width="13" height="13"/>`}<text x="109" y="${y + 15}" font-size="7.4" font-weight="700" fill="#f1ead6" font-family="inherit">${c[0]}</text><text x="208" y="${y + 15}" text-anchor="end" font-size="5.6" fill="#8d9893" font-family="inherit">${c[2]}</text><text x="92" y="${y + 28}" font-size="6.4" fill="#c4cbc4" font-family="inherit">${c[1]}</text></g>`;
    });
    s += '</g><rect x="128" y="20" width="44" height="7" rx="3.5" fill="#05090a"/>';
    s += '<g class="push-bell" transform="translate(246 40)"><circle r="15" fill="#f0a43a"/><path d="M-6 4h12l-1.6-2.2V-2a4.4 4.4 0 0 0-8.8 0v3.8z" fill="#1a1206"/><circle cy="6.4" r="1.7" fill="#1a1206"/></g>';
    return s + '</svg>';
  }
  function build() {
    if (pnl) return pnl;
    pnl = h('section', 'overlay push-pnl'); pnl.id = 'pushPanel'; pnl.hidden = true; pnl.setAttribute('data-nofs', '');
    pnl.innerHTML = `<div class="menu app-box push-box" role="dialog" aria-modal="true" aria-labelledby="pushTitle"><div class="acct-head"><div class="eyebrow">알림</div><button class="map-x acct-x" type="button" id="pushClose" aria-label="닫기">✕</button></div>
      <div class="app-grid"><div class="app-art push-art-w">${art()}</div><div class="app-main"><h2 class="app-h" id="pushTitle">알림을 받아 볼까요?</h2>
      <ul class="app-perks push-perks">
        <li><svg viewBox="0 0 24 24"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="4.2"/></svg><b>새 업데이트 · 공지</b><span>새 모드 · 이벤트가 나오면 바로</span></li>
        <li><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg><b>건의 게시판 답변</b><span>내 건의 글이 수락되거나 답변이 달리면</span></li>
        <li><svg viewBox="0 0 24 24"><path d="M5 11h14v9H5zM3.5 7.5h17V11h-17zM12 7.5V20"/><path d="M12 7.5C10 4 6.5 4.6 7.6 7.5M12 7.5c2-3.5 5.5-2.9 4.4 0"/></svg><b>가끔 보상 · 전투 소식</b><span>3~4시간에 한 번 올까 말까 · 밤에는 쉬어요</span></li>
      </ul><p class="app-note" id="pushNote">「알림 켜기」를 누르면 브라우저가 허락을 물어요 · 설정 › 기타에서 언제든 끌 수 있어요</p>
      <div class="app-btns"><button class="btn amber" type="button" id="pushGo">🔔 알림 켜기</button><button class="btn ghost" type="button" id="pushLater">나중에</button></div></div></div></div>`;
    document.body.appendChild(pnl);
    const later = () => { if (!pnl.hidden) { S.ask++; S.askT = Date.now(); save(); } closeAsk(); };
    pnl.querySelector('#pushClose').addEventListener('click', () => { Audio.ui(); later(); });
    pnl.querySelector('#pushLater').addEventListener('click', () => { Audio.ui(); later(); });
    pnl.addEventListener('click', (e) => { if (e.target === pnl) later(); });
    pnl.querySelector('#pushGo').addEventListener('click', async () => {
      Audio.ui(); const ok = await enable();
      if (ok) { closeAsk(); try { HUD.lobbyNote('🔔 알림을 켰어요 — 설정 › 기타에서 바꿀 수 있어요', 6000); } catch (e) { /* */ } }
      else if (perm() !== 'default') { S.ask = 9; S.askT = Date.now(); save(); }
    });
    return pnl;
  }
  function fillAsk() {
    if (!pnl || pnl.hidden) return;
    const go = pnl.querySelector('#pushGo'), n = pnl.querySelector('#pushNote');
    go.disabled = busy; go.textContent = busy ? '잠시만요…' : '🔔 알림 켜기';
    if (msg && (busy || !live())) n.textContent = msg;
  }
  function openAsk() { build(); msg = ''; pnl.hidden = false; fillAsk(); }
  function closeAsk() { if (pnl) pnl.hidden = true; }
  // 저절로 물어도 되나
  function canAsk() {
    if (asked || S.on || where() !== 'ok' || perm() !== 'default' || S.ask >= 2) return false;
    if (S.ask === 1 && Date.now() - S.askT < 7 * 864e5) return false;
    if (!(S.boots >= 2 || (STATS.matches || 0) >= 1)) return false;
    if (!store.get('tutAsk', 0)) return false;   // 처음 온 기기는 「튜토리얼을 하시겠습니까?」가 먼저 (두 창이 겹치지 않게)
    return true;
  }
  // 로비에 왔을 때 (부팅 뒤 · 경기를 마치고) — 6초 뒤 다른 창이 없을 때만
  function lobby() {
    clearTimeout(askT); if (!canAsk()) return;
    askT = setTimeout(() => {
      if (!canAsk() || G.state !== 'lobby' || $('lobby').hidden) return;
      let busyUi = false; try { busyUi = HUD.modalOpen() || Tutorial.on || !!Resume.pending || !!document.querySelector('.overlay:not([hidden])'); } catch (e) { busyUi = true; }
      if (busyUi) return;
      asked = true; openAsk();
    }, 6000);
  }

  // ---------- 알림을 누르고 들어왔을 때 ----------
  function go(kind) {
    goKind = '';
    try {
      if (G.state !== 'lobby') return;
      if (kind === 'board') Board.open();
      else if (kind === 'notice') Notice.open();
      else if (kind === 'ver') { Ver.check(); ChangeLog.open(); }
    } catch (e) { console.warn('알림 열기:', e); }
  }
  function setup() {
    S.boots = (S.boots || 0) + 1; save();
    try {
      const q = new URLSearchParams(location.search);
      if (q.get('from') === 'push') { goKind = q.get('go') || ''; q.delete('from'); q.delete('go'); const s = q.toString(); history.replaceState(null, '', location.pathname + (s ? '?' + s : '') + location.hash); }
    } catch (e) { /* */ }
    try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', (e) => { const d = e.data || {}; if (d && typeof d.ldrPush === 'string') go(d.ldrPush); }); } catch (e) { /* */ }
    { const prev = G.onAuth; G.onAuth = (on) => { if (prev) try { prev(on); } catch (e) { console.warn(e); } if (live()) sync().catch((e) => console.warn('알림 구독 저장:', e)); }; }
    // 게임을 다 받은 뒤 구독 다시 저장 · 허락을 거둔 브라우저면 끔
    setTimeout(() => {
      if (S.on && perm() === 'denied') { S.on = false; save(); }
      if (live()) sync().catch((e) => console.warn('알림 구독 저장:', e));
      if (goKind) go(goKind);
      lobby();
    }, 4000);
  }
  // 소식 카드 그림 (10_hud.js NEWS) — 움직임 없는 그림 · 바탕을 채워 카드 그림 칸에 맞춤
  let bnr = null;
  const banner = () => bnr || (bnr = 'data:image/svg+xml,' + encodeURIComponent(art(true).replace('<defs>', '<rect width="300" height="220" fill="#121a1b"/><defs>')));
  return { setup, row, banner, enable, disable, test, lobby, openAsk, closeAsk, where, get state() { return { on: S.on, nudge: S.nudge, live: live(), perm: perm(), where: where(), ep, ask: S.ask, boots: S.boots, msg }; } };
})();
