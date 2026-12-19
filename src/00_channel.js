// ============================================================
// 00_channel.js — 출시 채널: 운영(main → lds-training.vercel.app/) · 개발자 데모(같은 사이트 /demo/)
//  · LD_DEMO: 데모 빌드면 { sha: 소스 커밋 7자리, base: 바탕 버전(.bs-ver), at: 빌드 시각, dirty: 커밋 안 된 고침이 섞였나 }
//    `node build.js --demo` 가 아래 LD_DEMO 의 null 자리(주석 표시 뒤)를 바꾼다 — 운영 빌드(node build.js)는 늘 null 이라 이 파일의 다른 것은 모두 꺼져 있다
//  · 데모 = 아주 큰 작업을 운영에 올리기 전에 개발자 · 부개발자만 해 보는 판 (올리는 법 · 메인으로 옮기는 법은 CLAUDE.md 「데모 채널」 · node demo.js)
//    들어가기: 데모 부팅 화면의 출입 확인(src/demo/boot.html → window.LDGate)이 서버 is_admin 으로 개발자 · 부개발자만 통과시킨다
//     (게임 안에서 다른 계정으로 로그인 · 로그아웃 · 권한 회수 → 다시 출입 확인으로 — 10_cloud.js) · 코드 파일 자체는 주소를 알면 누구나 받을 수 있다
//    운영 데이터 지키기 (DemoBox): 운영과 같은 Supabase 를 쓰지만 계정 기록은 읽기만 한다
//     - 표(player_data · profiles …)에 쓰기(insert · update · upsert · delete) 막음 · 서버 함수는 READ 목록(읽기 · 매칭)만 — 나머지는 오류로 돌려준다
//     - 실시간 채널 이름 'ld-…' → 'ld-demo-…' (로비 접속 · 파티 · 경기 신호가 운영 화면과 섞이지 않게) · 매칭 대기열 키는 NET_VER + 1000 (10_net.js)
//     - 가입 · 비밀번호 · 아이디 바꾸기 막음 · 로그아웃은 이 기기만(local)
//     - 이 기기 저장소도 따로 'lastdrop-demo.' (00_core.js STORE_PREFIX) — 같은 사이트의 운영 판 설정 · 로그인 · 기록과 섞이지 않게
//    데모에서 얻은 기록 · 재화 · 설정은 이 기기의 데모 저장소에만 남는다 (10_cloud.js pushNow · pull 이 서버와 주고받지 않음)
// ============================================================
const LD_DEMO = /*LD_DEMO*/null;
const DemoBox = (() => {
  // 데모에서도 부르는 서버 함수: 읽기만 하는 것 + 매칭(대기열 키에 데모 버전이 들어가 운영 플레이어와 묶이지 않음)
  //  br_state · lw_state 는 처음 부를 때 그 계정의 연결 코드 한 줄만 만든다 (운영 판에서 부를 때와 같은 일 · 다시 불러도 그대로)
  //  spec_ask(관전 요청 — 운영 화면의 친구가 받음) · 상점 · 보상 · 친구 · 관리 · 게시판 쓰기 · 알림 구독은 막는다
  const READ = new Set(['is_admin', 'admin_role', 'staff_roles', 'ban_info', 'admin_list', 'admin_accounts', 'admin_get', 'staff_titles', 'friend_list', 'rank_boards', 'br_state', 'lw_state',
    'notice_get', 'notice_list', 'notice_peek', 'board_list', 'push_vapid', 'spec_check', 'mm_join', 'mm_poll', 'mm_leave', 'mm_cfg']);
  const WRITE = new Set(['insert', 'update', 'upsert', 'delete']);
  const MSG = '데모 버전은 서버 기록을 바꾸지 않습니다';
  const log = [];   // 막은 요청 (시험 · 개발자 콘솔에서 보기: __LD.DemoBox.log)
  // 막은 요청: 무엇을 이어 불러도(.eq · .select · .single …) 같은 것을 돌려주고, 기다리면 { data: null, error }
  function dead(what) {
    log.push({ what, t: Date.now() }); if (log.length > 50) log.shift();
    console.warn('[데모] 막음 — ' + what);
    const p = Promise.resolve({ data: null, error: { message: MSG + ' (' + what + ')', code: 'LD_DEMO' } });
    const px = new Proxy(function () {}, { get: (_, k) => (k === 'then' || k === 'catch' || k === 'finally' ? p[k].bind(p) : () => px), apply: () => px });
    return px;
  }
  const bound = (o, k) => { const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; };
  // 실시간 채널 이름: 데모끼리만 만나게
  const topic = (n) => { n = String(n); return n.indexOf('ld-') === 0 ? 'ld-demo-' + n.slice(3) : 'ld-demo-' + n; };
  function authBox(a) {
    return new Proxy(a, { get: (t, k) => {
      if (k === 'updateUser' || k === 'signUp' || k === 'resetPasswordForEmail' || k === 'reauthenticate') return () => dead('auth.' + String(k));
      if (k === 'admin') return undefined;
      if (k === 'signOut') return (o) => t.signOut(Object.assign({}, o, { scope: 'local' }));   // 운영 판 · 다른 기기의 로그인은 그대로
      return bound(t, k);
    } });
  }
  // Supabase 연결(createClient 가 돌려준 것)을 데모 상자로 — 운영 빌드에서는 그대로 돌려준다
  function client(sb) {
    if (!LD_DEMO || !sb || sb.__ldDemo) return sb;
    const A = authBox(sb.auth);
    return new Proxy(sb, { get: (t, k) => {
      if (k === '__ldDemo') return true;
      if (k === 'auth') return A;
      if (k === 'from') return (n) => { const b = t.from(n); return new Proxy(b, { get: (q, m) => (WRITE.has(m) ? () => dead(String(n) + '.' + m) : bound(q, m)) }); };
      if (k === 'rpc') return (fn, args, o) => (READ.has(fn) ? t.rpc(fn, args, o) : dead('rpc ' + fn));
      if (k === 'channel') return (n, o) => t.channel(topic(n), o);
      if (k === 'functions' || k === 'storage') return dead(String(k));
      return bound(t, k);
    } });
  }
  // SDK 를 받은 뒤 한 번 (10_cloud.js loadSdk): 이 페이지에서 새로 만드는 연결도 모두 데모 상자로 — 읽기 전용 속성이면 그대로 두고 부르는 곳(client)에서 감싼다
  function wrapSdk() {
    const L = window.supabase; if (!LD_DEMO || !L || L.__ldDemo || typeof L.createClient !== 'function') return;
    const mk = L.createClient.bind(L);
    try { window.supabase = Object.assign({}, L, { createClient: function () { return client(mk.apply(null, arguments)); }, __ldDemo: true }); } catch (e) { console.warn('[데모] SDK 감싸기 실패', e); }
  }
  // 데모 출입 확인으로 돌아감 (로그아웃 · 개발자가 아닌 계정 · 권한 회수) — msg 는 그 화면에 · 10초 안에 또면 새로고침하지 않고 알림만 (되풀이 막기)
  function back(msg) {
    if (!LD_DEMO) return;
    let t = 0; try { t = +sessionStorage.getItem('ldDemoBack') || 0; } catch (e) { /* 없음 */ }
    if (Date.now() - t < 10000) {   // 방금 돌아갔는데 또 → 새로고침을 되풀이하지 않고 게임을 덮는 안내 (게스트로 계속 놀 수 없게)
      try { const f = document.getElementById('fatal'); f.hidden = false; f.innerHTML = '<div><p class="eyebrow">개발자 데모</p><p></p><button class="btn" type="button">출입 확인으로</button></div>'; f.getElementsByTagName('p')[1].textContent = (msg || '') + ' — 데모는 개발자 · 부개발자만 쓸 수 있습니다'; f.getElementsByTagName('button')[0].onclick = () => location.reload(); } catch (e) { /* 없음 */ }
      return;
    }
    try { sessionStorage.setItem('ldDemoBack', String(Date.now())); sessionStorage.setItem('ldDemoMsg', msg || ''); } catch (e) { /* 없음 */ }
    location.reload();
  }
  // 화면 맨 아래 가운데에 붙은 작은 표시 (로비 · 경기 · 스크린숏에 늘 — 위쪽은 로비 탭 · 경기 나침반이 차지 · 누름은 통과)
  if (LD_DEMO) {
    try {
      document.title = 'DEMO · ' + document.title.replace(/^DEMO · /, '');
      const st = document.createElement('style');
      st.textContent = '#demoBadge{position:fixed;left:50%;bottom:env(safe-area-inset-bottom,0px);transform:translateX(-50%);z-index:9998;pointer-events:none;display:flex;align-items:stretch;'
        + 'height:14px;border-radius:4px 4px 0 0;overflow:hidden;font:700 9px/14px "Saira Condensed","IBM Plex Sans KR",sans-serif;letter-spacing:.12em;box-shadow:0 -1px 6px rgba(0,0,0,.5);opacity:.88;white-space:nowrap}'
        + '#demoBadge b{padding:0 6px 0 7px;color:#111;background:repeating-linear-gradient(-45deg,#f3b13c 0 7px,#e39a1e 7px 14px);text-shadow:0 1px 0 rgba(255,255,255,.35)}'
        + '#demoBadge span{padding:0 7px;color:#f6e7c6;background:rgba(14,22,32,.86);letter-spacing:.06em;font-weight:600}';
      document.head.appendChild(st);
      const b = document.createElement('div'); b.id = 'demoBadge'; b.setAttribute('aria-hidden', 'true');
      const s = document.createElement('span'); s.textContent = (LD_DEMO.base || '') + '+' + (LD_DEMO.sha || '?') + (LD_DEMO.dirty ? '*' : '');
      const h = document.createElement('b'); h.textContent = 'DEMO';
      b.appendChild(h); b.appendChild(s); document.body.appendChild(b);
    } catch (e) { console.warn('[데모] 표시 실패', e); }
  }
  return { client, wrapSdk, back, topic, log, READ };
})();
