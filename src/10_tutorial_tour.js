// ============================================================
// 10_tutorial_tour.js — 튜토리얼 목록 · 화면 안내 튜토리얼 (v30.5)
//  · 설정 › 기타 › 「튜토리얼 배우기」 → 목록 창(#tutHub): 직접 해 보기(기본 조작 — 10_tutorial.js) + 화면 안내 9가지
//  · 화면 안내: 로비 화면 위에 어둡게 덮고 한 곳만 밝게(스포트라이트) · 한 줄 설명 · 「다음」 또는 「여기를 눌러 보세요」
//    누르는 단계는 밝은 곳만 눌리고(나머지는 막힘), 보는 단계는 다 막힘 — 사기·뽑기 같은 버튼은 누르게 하지 않음
//    대상이 없으면(로그인 안 함 · 휴대폰 전용 등) 그 단계는 건너뜀
//  · 처음 끝낼 때마다 골드 탄피 TOUR_GOLD (Eco.grant id 'tutx:<id>' — 계정마다 한 번) · 9가지 다 끝내면 칭호 「척척박사」
// ============================================================
const TOUR_GOLD = 1000;
const TOUR_TITLE = '척척박사';
const TutTour = (() => {
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
  const q = (s) => document.querySelector(s);
  const vis = (e) => !!(e && e.isConnected && !e.closest('[hidden]') && e.getClientRects().length);
  const tabBtn = (t) => q(`#lbTabs [data-tab="${t}"]`);
  const paneOn = (t) => { const p = q(`.pane[data-pane="${t}"]`); return !!(p && !p.hidden); };
  const setTabBtn = (n) => [...document.querySelectorAll('#setTabs .set-tab')].find((b) => b.textContent.trim().startsWith(n));
  const setRow = (n) => [...document.querySelectorAll('#setPane .set-item')].find((r) => r.textContent.includes(n)) || $('setPane');   // 설정 한 줄 (없으면 판 전체)
  const setOn = (n) => $('setTitle') && $('setTitle').textContent === n && !$('settingsPanel').hidden;
  const shopBtn = (k) => q(`#shopTabs [data-st="${k}"]`);
  const menuOpen = () => !$('lbMenu').hidden;
  const closeMenu = () => { if (menuOpen()) $('moreBtn').click(); };
  const home = () => { closeMenu(); HUD.goTab('play'); };
  const authed = () => { try { return !!Cloud.user; } catch (e) { return false; } };
  const ico = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

  // ---------- 경기 규칙 그림 (외부 그림 없이 SVG) ----------
  const SKY = '<defs><linearGradient id="ttSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20313a"/><stop offset="1" stop-color="#3b4a3c"/></linearGradient><radialGradient id="ttZone" cx=".5" cy=".5" r=".5"><stop offset=".82" stop-color="#5aa0ff" stop-opacity="0"/><stop offset="1" stop-color="#5aa0ff" stop-opacity=".55"/></radialGradient></defs>';
  const ART = {
    drop: `<svg viewBox="0 0 220 110">${SKY}<rect width="220" height="110" rx="8" fill="url(#ttSky)"/><path d="M0 92c30-8 52-2 80-8s60 4 90-6 40 4 50 2v30H0z" fill="#2c3a28"/><path d="M0 100c40-6 70 2 110-4s80 4 110 0v14H0z" fill="#22301f"/>`
      + '<g transform="translate(22 16)"><path d="M0 8h46l10-6h4l-6 8 6 8h-4l-10-6H0l-4-2z" fill="#c9cfd2"/><path d="M20 8l-8-8h6l12 8zM20 10l-8 8h6l12-8z" fill="#9aa3a8"/><circle cx="40" cy="9" r="1.6" fill="#4c6a7a"/><circle cx="34" cy="9" r="1.6" fill="#4c6a7a"/></g>'
      + '<path d="M70 30c10 10 30 18 50 22" fill="none" stroke="rgba(255,231,163,.5)" stroke-width="1.6" stroke-dasharray="3 4"/>'
      + '<g transform="translate(118 34)"><path d="M0 14C2 2 30 2 32 14z" fill="#f0a43a"/><path d="M6 14 C9 6 23 6 26 14" fill="none" stroke="#b5701c" stroke-width="1.2"/><path d="M2 14l12 18M30 14 18 32M16 14v18" stroke="#e9e2cf" stroke-width=".9"/><circle cx="16" cy="35" r="3.2" fill="#e8c9a0"/><path d="M13 38h6l1 8h-8z" fill="#4e5b3e"/></g>'
      + '<g transform="translate(160 76)"><path d="M0 0l7-12 7 12z" fill="#ffe7a3"/><text x="7" y="-15" text-anchor="middle" font-size="9" fill="#ffe7a3" font-weight="700">여기!</text></g></svg>',
    loot: `<svg viewBox="0 0 220 110">${SKY}<rect width="220" height="110" rx="8" fill="url(#ttSky)"/><path d="M0 96h220v14H0z" fill="#2c3a28"/>`
      + '<g transform="translate(34 30)"><path d="M0 26 34 4l34 22v40H0z" fill="#6b5844"/><path d="M-4 28 34 2l38 26" fill="none" stroke="#3d3025" stroke-width="5" stroke-linejoin="round"/><rect x="26" y="40" width="16" height="26" fill="#2a2119"/><rect x="8" y="34" width="12" height="10" fill="#ffd36b" opacity=".75"/><rect x="48" y="34" width="12" height="10" fill="#ffd36b" opacity=".75"/></g>'
      + '<g transform="translate(118 52)"><rect x="0" y="12" width="44" height="7" rx="2" fill="#3a4246"/><rect x="30" y="8" width="14" height="5" rx="1" fill="#3a4246"/><rect x="8" y="19" width="6" height="10" rx="1" fill="#2a3033"/><rect x="40" y="13" width="22" height="3" fill="#2a3033"/></g>'
      + '<g transform="translate(176 58)"><path d="M0 6 12 0l12 6v12c0 8-6 13-12 16C6 31 0 26 0 18z" fill="#5c7187" stroke="#a9c2d8" stroke-width="1.2"/></g>'
      + '<g transform="translate(150 80)"><rect x="0" y="0" width="16" height="12" rx="2" fill="#e9e2cf"/><path d="M8 2v8M4 6h8" stroke="#d14a3a" stroke-width="2.4"/></g>'
      + '<g fill="#ffe7a3"><path d="M128 44l2-6 2 6 6 2-6 2-2 6-2-6-6-2z"/><path d="M184 50l1.4-4 1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4z"/></g></svg>',
    zone: `<svg viewBox="0 0 220 110">${SKY}<rect width="220" height="110" rx="8" fill="#26352a"/><g opacity=".5" stroke="#3c4c37" stroke-width="1"><path d="M0 30h220M0 60h220M0 90h220M40 0v110M90 0v110M140 0v110M190 0v110"/></g>`
      + '<circle cx="110" cy="56" r="74" fill="#5aa0ff" opacity=".18"/><rect width="220" height="110" rx="8" fill="rgba(70,120,255,.16)"/>'
      + '<circle cx="110" cy="56" r="44" fill="#26352a" stroke="#f4f4f4" stroke-width="2.4"/><circle cx="124" cy="50" r="20" fill="none" stroke="#f4f4f4" stroke-width="1.4" stroke-dasharray="4 3"/>'
      + '<path d="M160 56h16M160 56l5-4M160 56l5 4" stroke="#ffe7a3" stroke-width="2" fill="none" stroke-linecap="round"/>'
      + '<g transform="translate(176 22)"><circle r="7" fill="#d14a3a"/><path d="M-3 0h6" stroke="#fff" stroke-width="2"/></g><text x="176" y="40" text-anchor="middle" font-size="9" fill="#ffb4a8" font-weight="700">체력 ↓</text>'
      + '<g transform="translate(118 54)"><circle r="4" fill="#ffe7a3"/><circle r="7.5" fill="none" stroke="#ffe7a3" stroke-width="1" opacity=".6"/></g></svg>',
    drop2: `<svg viewBox="0 0 220 110">${SKY}<rect width="220" height="110" rx="8" fill="url(#ttSky)"/><path d="M0 96h220v14H0z" fill="#2c3a28"/>`
      + '<g transform="translate(92 10)"><path d="M0 20C3 2 33 2 36 20z" fill="#d14a3a"/><path d="M9 20C11 10 25 10 27 20" fill="none" stroke="#8e2a1f" stroke-width="1.2"/><path d="M2 20l12 22M34 20 22 42M18 20v22" stroke="#e9e2cf" stroke-width=".9"/>'
      + '<rect x="8" y="42" width="20" height="16" rx="1.5" fill="#3f5a8a" stroke="#a9c2d8" stroke-width="1.2"/><path d="M8 48h20M18 42v16" stroke="#a9c2d8" stroke-width="1"/></g>'
      + '<path d="M110 74v14" stroke="rgba(255,90,70,.7)" stroke-width="3" stroke-dasharray="2 3"/><ellipse cx="110" cy="96" rx="22" ry="4" fill="rgba(255,90,70,.35)"/>'
      + '<g fill="#ffe7a3"><path d="M70 40l2-6 2 6 6 2-6 2-2 6-2-6-6-2z"/><path d="M150 34l1.4-4 1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4z"/></g></svg>',
    win: `<svg viewBox="0 0 220 110"><defs><linearGradient id="ttWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2a12"/><stop offset="1" stop-color="#14100a"/></linearGradient><linearGradient id="ttGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#c47a12"/></linearGradient></defs><rect width="220" height="110" rx="8" fill="url(#ttWin)"/>`
      + '<g stroke="rgba(255,215,130,.22)" stroke-width="6"><path d="M110 56 20 0M110 56l90-56M110 56 0 70M110 56l110 14"/></g>'
      + '<g transform="translate(86 20)"><path d="M6 0h36v10c0 13-8 22-18 22S6 23 6 10z" fill="url(#ttGold)"/><path d="M6 4H0c0 10 5 14 10 14M42 4h6c0 10-5 14-10 14" fill="none" stroke="url(#ttGold)" stroke-width="3"/><rect x="20" y="31" width="8" height="10" fill="#c47a12"/><rect x="12" y="41" width="24" height="7" rx="1.5" fill="url(#ttGold)"/><text x="24" y="17" text-anchor="middle" font-size="12" font-weight="800" fill="#7a4a0a">1</text></g>'
      + '<text x="110" y="98" text-anchor="middle" font-size="12" font-weight="800" fill="#ffe7a3" letter-spacing="1">최후의 1인</text></svg>',
  };

  // ---------- 튜토리얼 목록 ----------
  //  단계: el 밝힐 곳 · t 제목 · d 한 줄 (mo 휴대폰용이 따로면) · tap 그곳을 눌러야 다음(ok 가 참이 될 때) · pre 들어갈 때 · when 이 단계를 할지 · art 그림 카드(가운데)
  const TOURS = [
    { id: 'lobby', n: '로비 둘러보기', s: '버튼이 어디 있는지 한 번에', icon: ico('<path d="M3 19h18M5 19V9l7-4.5L19 9v10"/><path d="M9.5 19v-5h5v5"/>'), pre: home, steps: [
      { el: () => $('playBtn'), t: '출격', d: '누르면 경기가 시작돼요' },
      { el: () => $('mapCard'), t: '맵 · 모드', d: '어디서 어떤 경기를 할지 골라요' },
      { el: () => $('onlineBtn'), t: '온라인 매칭', d: '켜면 다른 사람과, 끄면 AI 와 바로 해요' },
      { el: () => $('trainBtn'), t: '훈련장', d: '모든 총과 차를 마음껏 연습해요' },
      { el: () => $('lbTabs'), t: '메뉴', d: '전적 · 창고 · 상점 · 미션 · 패스로 가요' },
      { el: () => $('segQueue'), t: '경기 종류', d: '일반 · 랭크 · 하드코어 — 랭크는 레벨 3부터' },
      { el: () => $('moreBtn'), t: '더 보기', d: '눌러 보세요', tap: true, ok: menuOpen },
      { el: () => $('lbMenu'), t: '설정 · 조작법', d: '설정 · 조작법 · 업데이트 로그가 여기 있어요', leave: closeMenu },
      { el: () => vis($('acctChip')) ? $('acctChip') : q('.lv-chip'), t: '계정', d: '로그인하면 기록이 저장되고 다른 기기에서도 이어져요' },
    ] },
    { id: 'match', n: '경기 고르기', s: '맵 · 모드 · 팀 · 난이도', icon: ico('<path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'), pre: home, steps: [
      { el: () => $('mapCard'), t: '맵 카드', d: '눌러 보세요', tap: true, ok: () => !$('mapPickPanel').hidden },
      { el: () => $('gameGrid'), t: '모드', d: '배틀로얄은 끝까지 살아남기, 데스매치는 처치 대결' },
      { el: () => $('mapGrid'), t: '맵', d: '싸울 섬을 골라요 · 큰 맵은 경기가 길어요' },
      { el: () => q('#mapPickPanel [data-ui="closeMapPick"]'), t: '완료', d: '눌러서 닫아요', tap: true, ok: () => $('mapPickPanel').hidden },
      { el: () => $('moreBtn'), t: '더 보기', d: '눌러 보세요', tap: true, ok: menuOpen },
      { el: () => q('#lbMenu [data-ui="matchCfg"]'), t: '경기 설정', d: '눌러 보세요', tap: true, ok: () => !$('matchCfgPanel').hidden },
      { el: () => $('segSquad'), t: '팀 구성', d: '혼자 할지, 2 · 3 · 4명 팀으로 할지 골라요' },
      { el: () => $('segView'), t: '시점', d: '3인칭은 내 캐릭터가 보이고, 1인칭은 눈높이로 봐요' },
      { el: () => $('segDiff'), t: '봇 난이도', d: '처음엔 「쉬움」부터 해 보세요' },
      { el: () => q('#matchCfgPanel [data-ui="closeMatchCfg"]'), t: '완료', d: '눌러서 닫아요', tap: true, ok: () => $('matchCfgPanel').hidden },
      { el: () => $('playBtn'), t: '준비 끝', d: '이제 출격을 누르면 시작이에요' },
    ] },
    { id: 'ware', n: '창고 꾸미기', s: '옷 · 총 · 차량 스킨 장착', icon: ico('<path d="M3 8l9-5 9 5v10l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v10"/>'), pre: home, steps: [
      { el: () => tabBtn('custom'), t: '창고', d: '눌러 보세요', tap: true, ok: () => paneOn('custom') },
      { el: () => $('whCats'), t: '종류', d: '옷 · 총 · 차량 등 종류별로 모아 봐요' },
      { el: () => $('whSub'), t: '작은 탭', d: '종류 안에서 더 자세히 나눠 봐요', when: () => !!$('whSub').textContent.trim() },
      { el: () => $('whGrid'), t: '장착', d: '마음에 드는 것을 누르면 바로 입어요 · 캐릭터에 바로 보여요' },
      { el: () => tabBtn('shop'), t: '더 갖고 싶다면', d: '스킨은 상점에서 얻어요' },
    ] },
    { id: 'shop', n: '상점', s: '오늘의 스킨 · 뽑기 · 교환소', icon: ico('<path d="M4 9h16l-1.2 11H5.2z"/><path d="M8.5 9V7a3.5 3.5 0 0 1 7 0v2"/>'), pre: home, steps: [
      { el: () => tabBtn('shop'), t: '상점', d: '눌러 보세요', tap: true, ok: () => paneOn('shop') },
      { el: () => shopBtn('daily'), t: '오늘의 스킨', d: '눌러 보세요', tap: true, ok: () => shopBtn('daily').classList.contains('on'), when: () => !shopBtn('daily').classList.contains('on') },
      { el: () => $('shopBody'), t: '오늘의 스킨', d: '1시간마다 새 스킨 3개 — 골드 탄피로 바로 사요' },
      { el: () => shopBtn('gacha'), t: '뽑기', d: '눌러 보세요', tap: true, ok: () => shopBtn('gacha').classList.contains('on') },
      { el: () => $('shopBody'), t: '상자', d: '상자를 열면 스킨 · 재화가 무작위로 나와요' },
      { el: () => shopBtn('exch'), t: '교환소', d: '눌러 보세요', tap: true, ok: () => shopBtn('exch').classList.contains('on') },
      { el: () => $('shopBody'), t: '교환소', d: '교환 코인으로 갖고 싶은 스킨을 골라 바꿔요' },
      { el: () => $('shopWallet'), t: '내 재화', d: '지금 가진 탄피와 코인이에요' },
      { el: () => shopBtn('event'), t: '골드 이벤트', d: '골드 탄피를 더 모으는 이벤트예요' },
    ] },
    { id: 'mission', n: '미션 · 패스', s: '매일 받는 보상', icon: ico('<path d="M5 4h14v16H5z"/><path d="M8.5 9l1.5 1.5L13 7.5M8.5 15l1.5 1.5 3-3"/>'), pre: home, steps: [
      { el: () => tabBtn('mission'), t: '미션', d: '눌러 보세요', tap: true, ok: () => paneOn('mission') },
      { el: () => $('attRow'), t: '출석 보상', d: '매일 들어오기만 해도 보상을 받아요' },
      { el: () => $('misDaily'), t: '일일 미션', d: '경기를 하며 채우면 보상 · 매일 새로' },
      { el: () => $('misWeekly'), t: '주간 미션', d: '한 주 동안 채우는 더 큰 미션' },
      { el: () => tabBtn('pass'), t: '패스', d: '눌러 보세요', tap: true, ok: () => paneOn('pass') },
      { el: () => $('bpTrack'), t: '배틀패스', d: '경기를 할수록 단계가 오르고 보상이 열려요' },
    ] },
    { id: 'rank', n: '랭크 · 랭킹', s: '티어 올리기 · 순위 보기', icon: ico('<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>'), pre: () => { home(); rkOn = vis($('rankCard')); }, steps: [
      { el: () => $('rankCard'), t: '내 랭크', d: '랭크 경기에서 좋은 순위를 내면 올라가요', when: () => rkOn },
      { el: () => $('segQueue'), t: '랭크 경기', d: '레벨 3이 되면 「랭크」가 열려요' },
      // 랭크 카드는 랭크가 열린 뒤에만 보임 — 그 전에는 전적 탭의 「랭크 티어표」로
      { el: () => tabBtn('record'), t: '전적', d: '눌러 보세요', tap: true, ok: () => paneOn('record'), when: () => !rkOn },
      { el: () => q('.pane[data-pane="record"] .stat-grid'), t: '내 기록', d: '경기 · 우승 · 처치 기록이 여기 쌓여요', when: () => !rkOn },
      { el: () => q('.pane[data-pane="record"] [data-ui="ranks"]'), t: '티어표', d: '눌러 보세요', tap: true, ok: () => !$('rankPanel').hidden, when: () => !rkOn },
      { el: () => $('rankCard'), t: '티어표', d: '눌러 보세요', tap: true, ok: () => !$('rankPanel').hidden, when: () => rkOn },
      { el: () => $('tierGrid'), t: '티어', d: '아래에서 위로 한 칸씩 올라가요' },
      { el: () => q('#rankPanel [data-ui="closeRanks"]'), t: '닫기', d: '눌러서 닫아요', tap: true, ok: () => $('rankPanel').hidden },
      { el: () => tabBtn('ladder'), t: '랭킹', d: '눌러 보세요', tap: true, ok: () => paneOn('ladder') },
      { el: () => $('ladTabs'), t: '순위표', d: '레벨 · 티어 · 하드코어 1~15위를 봐요' },
    ] },
    { id: 'friend', n: '친구 · 파티', s: '친구와 같은 팀으로', icon: ico('<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.9-3.1 3.2-4.7 6-4.7s5.1 1.6 6 4.7"/><circle cx="16.8" cy="9.6" r="2.5"/><path d="M15.7 14.9c2.4-.3 4.3 1.1 5.1 3.9"/>'), pre: home, steps: [
      { el: () => $('friendBtn'), t: '친구 · 파티', d: '친구와 같은 팀으로 출격해요', when: () => vis($('friendBtn')) },
      { el: () => $('acctChip'), t: '로그인 먼저', d: '친구는 로그인하면 쓸 수 있어요', when: () => !authed() && vis($('acctChip')) },
      { el: () => $('friendBtn'), t: '친구 창', d: '눌러 보세요', tap: true, ok: () => !$('friendPanel').hidden, when: authed },
      { el: () => $('friendForm'), t: '친구 추가', d: '친구 아이디를 넣고 「친구 요청」', when: authed },
      { el: () => $('friendList'), t: '친구 목록', d: '접속한 친구에게 「초대」를 보내요', when: authed },
      { el: () => $('friendClose'), t: '닫기', d: '눌러서 닫아요', tap: true, ok: () => $('friendPanel').hidden, when: authed },
      { art: 'party', t: '파티', d: '최대 4명 · 방장이 맵을 고르고 출격해요 · 빈자리는 봇이 채워요' },
    ] },
    { id: 'set', n: '설정', s: '화면 · 감도 · 버튼 배치', icon: ico('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8"/>'), pre: home, steps: [
      { el: () => $('moreBtn'), t: '더 보기', d: '눌러 보세요', tap: true, ok: menuOpen },
      { el: () => q('#lbMenu [data-ui="settings"]'), t: '설정', d: '눌러 보세요', tap: true, ok: () => !$('settingsPanel').hidden },
      { el: () => $('setTabs'), t: '분류', d: '그래픽 · 조작 · 소리 등으로 나뉘어 있어요' },
      { el: () => setTabBtn('그래픽'), t: '그래픽', d: '눌러 보세요', tap: true, ok: () => setOn('그래픽'), when: () => !setOn('그래픽') },
      { el: () => $('setPane').firstElementChild || $('setPane'), t: '화질', d: '게임이 느리면 「절전」, 더 선명하게는 「선명」' },
      { el: () => setTabBtn('조작'), t: '조작', d: '눌러 보세요', tap: true, ok: () => setOn('조작'), when: () => !setOn('조작') },
      { el: () => setRow('시야 감도'), t: '감도', d: '화면이 너무 빨리 돌면 감도를 낮춰요' },
      { el: () => setTabBtn('모바일'), t: '모바일', d: '눌러 보세요', tap: true, ok: () => setOn('모바일'), when: () => IS_TOUCH && !setOn('모바일') },
      { el: () => setRow('버튼 위치'), t: '버튼 배치', d: '버튼 위치와 크기를 손에 맞게 바꿔요', when: () => IS_TOUCH },
      { el: () => q('#settingsPanel .set-foot [data-ui="closeSettings"]'), t: '완료', d: '바꾸면 바로 적용돼요 · 눌러서 닫아요', tap: true, ok: () => $('settingsPanel').hidden },
    ] },
    { id: 'rules', n: '경기 규칙', s: '배틀로얄은 이렇게', icon: ico('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" stroke-dasharray="2 2"/>'), pre: home, steps: [
      { art: 'drop', t: '강하', d: '비행기에서 뛰어내려 원하는 곳에 내려요' },
      { art: 'loot', t: '줍기', d: '건물 안에서 총 · 방어구 · 회복약을 주워요' },
      { art: 'zone', t: '안전 구역', d: '흰 원 밖에 있으면 체력이 줄어요 · 원은 점점 좁아져요' },
      { art: 'drop2', t: '보급 상자', d: '하늘에서 떨어지는 상자엔 좋은 물건이 있어요' },
      { art: 'win', t: '우승', d: '마지막까지 살아남으면 우승!' },
    ] },
  ];
  ART.party = '<svg viewBox="0 0 220 110"><defs><linearGradient id="ttPty" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f2c33"/><stop offset="1" stop-color="#2e3a2c"/></linearGradient></defs><rect width="220" height="110" rx="8" fill="url(#ttPty)"/>'
    + '<ellipse cx="110" cy="96" rx="84" ry="8" fill="rgba(0,0,0,.3)"/>'
    + [[50, '#6f8a5a', 0], [88, '#5c7187', 1], [132, '#8a6a4a', 0], [170, '#7a5a7a', 0]].map(([x, c, lead]) => `<g transform="translate(${x} 40)"><circle cx="0" cy="8" r="9" fill="#e8c9a0"/><path d="M-9 6c0-8 18-8 18 0" fill="${c}"/><path d="M-13 50c0-18 6-26 13-26s13 8 13 26z" fill="${c}"/>${lead ? '<path d="M-7-6l3 4 4-6 4 6 3-4-1 7h-12z" fill="#ffd36b"/>' : ''}</g>`).join('')
    + '<g fill="none" stroke="#86c56c" stroke-width="1.6" stroke-dasharray="3 3"><path d="M60 34q14-10 28 0M100 34q16-12 32 0M142 34q14-10 28 0"/></g></svg>';
  const ID = (id) => 'tutx:' + id;
  const doneOf = (id) => { const g = STATS.eco && STATS.eco.gr; return Array.isArray(g) && g.includes(ID(id)); };
  const doneN = () => TOURS.filter((t) => doneOf(t.id)).length;
  const allDone = () => doneN() === TOURS.length;

  // ---------- 화면 안내 실행 ----------
  let T = null, raf = 0, L = null, rkOn = false;
  function build() {
    if (L) return;
    L = h('div', 'tt-layer'); L.id = 'tutTour'; L.hidden = true;
    L.innerHTML = '<div class="tt-blk"></div><div class="tt-blk"></div><div class="tt-blk"></div><div class="tt-blk"></div><div class="tt-blk tt-hole"></div><div class="tt-spot"><i class="tt-tap"></i></div>'
      + '<div class="tt-bub"><div class="tt-top"><span class="tt-name"></span><span class="tt-n"></span><button type="button" class="tt-x">그만하기</button></div><div class="tt-art"></div><b class="tt-t"></b><p class="tt-d"></p><div class="tt-foot"><span class="tt-hint">밝은 곳을 눌러 보세요</span><button type="button" class="btn amber sm tt-next">다음</button></div></div>';
    document.body.appendChild(L);
    L.querySelector('.tt-x').addEventListener('click', (e) => { e.stopPropagation(); Audio.ui(); stop(true); });
    L.querySelector('.tt-next').addEventListener('click', (e) => { e.stopPropagation(); Audio.ui(); next(); });
    document.addEventListener('click', () => { if (T) setTimeout(check, 40); }, true);   // 누르자마자 확인 (화면 갱신이 느려도 두 번 누르지 않게)
  }
  function start(id) {
    const tour = TOURS.find((t) => t.id === id); if (!tour || G.state !== 'lobby') return;
    hideHub(); build();
    try { tour.pre && tour.pre(); } catch (e) { console.warn(e); }
    T = { tour, i: -1, cur: null, wait: false, backs: 0, lost: 0, seen: new Set(), list: tour.steps };
    L.hidden = false; L.querySelector('.tt-name').textContent = tour.n;
    store.set('tutAsk', 1);   // 처음 묻는 창은 이제 띄우지 않음
    next();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function stop(quit) {
    cancelAnimationFrame(raf); raf = 0;
    if (T && T.cur && T.cur.leave) try { T.cur.leave(); } catch (e) { /* */ }
    T = null; if (L) L.hidden = true;
    if (quit) HUD.toast('설정 › 기타 › 「튜토리얼 배우기」에서 다시 할 수 있어요', 'info');
  }
  function next() {
    if (!T) return;
    if (T.cur && T.cur.leave) try { T.cur.leave(); } catch (e) { /* */ }
    T.wait = false;
    for (;;) {
      T.i++;
      const st = T.list[T.i]; if (!st) { T.cur = null; finish(); return; }
      if (st.when && !safe(st.when)) continue;   // 이 기기 · 이 계정에는 없는 단계
      if (!st.art) {
        const el = safe(st.el);
        if (!vis(el)) { if (back()) return; continue; }   // 볼 곳이 안 보임(메뉴가 닫힘 등) → 앞의 「눌러 보세요」로 되돌아감 · 그것도 없으면 건너뜀
        show(st, el); return;
      }
      T.cur = st; break;
    }
    paint();
  }
  function show(st, el) {
    st._el = el; T.cur = st; T.lost = 0;
    try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* */ }
    paint();
  }
  // 앞쪽에서 지금 누를 수 있는 「눌러 보세요」 단계로 (건너뛰며 끝나 보상만 받는 일이 없게)
  function back() {
    if (++T.backs > 40) return false;
    for (let j = T.i - 1; j >= 0; j--) {
      const s = T.list[j]; if (!s.tap || (s.when && !safe(s.when)) || safe(s.ok)) continue;   // 이미 해 둔 것은 다시 시키지 않음
      const el = safe(s.el); if (!vis(el)) continue;
      T.i = j; T.wait = false; L.classList.remove('done'); show(s, el); return true;
    }
    return false;
  }
  // 눌러야 하는 단계: 그곳을 눌러 화면이 바뀌었으면 잠깐 뒤 다음 (그사이 더 못 누름)
  function check() {
    const st = T && T.cur; if (!st || !st.tap || T.wait || !safe(st.ok)) return;
    T.wait = true; L.classList.add('done'); place(); Audio.ui();
    setTimeout(() => { if (T && T.cur === st) { L.classList.remove('done'); next(); } }, 280);
  }
  const safe = (f) => { try { return f(); } catch (e) { return null; } };
  function paint() {
    const st = T.cur, b = L.querySelector('.tt-bub');
    // 번호: 지나온 단계는 실제로 보여 준 것만, 남은 단계는 지금 할 수 있는 것만 센다
    T.seen.add(T.i);
    const idx = [...T.seen].filter((j) => j <= T.i).length, total = T.seen.size + T.list.filter((s, j) => j > T.i && !T.seen.has(j) && (!s.when || safe(s.when))).length;
    L.querySelector('.tt-n').textContent = `${idx} / ${total}`;
    L.querySelector('.tt-t').textContent = st.t;
    L.querySelector('.tt-d').textContent = IS_TOUCH && st.mo ? st.mo : st.d;
    const art = L.querySelector('.tt-art'); art.innerHTML = st.art ? ART[st.art] : ''; art.hidden = !st.art;
    L.classList.toggle('tap', !!st.tap); L.classList.toggle('art', !!st.art);
    L.querySelector('.tt-next').hidden = !!st.tap;
    L.querySelector('.tt-next').textContent = T.list.slice(T.i + 1).some((s) => !s.when || safe(s.when)) ? '다음' : '끝';
    L.querySelector('.tt-hint').hidden = !st.tap;
    b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
    place();
  }
  // 밝힐 곳 · 막는 판 · 말풍선 자리
  function place() {
    const st = T.cur, W = innerWidth, H = innerHeight, blk = L.querySelectorAll('.tt-blk'), spot = L.querySelector('.tt-spot'), bub = L.querySelector('.tt-bub');
    const set = (e, x, y, w, hh) => { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = Math.max(0, w) + 'px'; e.style.height = Math.max(0, hh) + 'px'; };
    if (st.art || !vis(st._el)) {   // 그림 카드: 가운데 · 전부 막기
      set(blk[0], 0, 0, W, H); for (let k = 1; k < 5; k++) set(blk[k], 0, 0, 0, 0);
      spot.hidden = true; bub.style.left = Math.round((W - bub.offsetWidth) / 2) + 'px'; bub.style.top = Math.round((H - bub.offsetHeight) / 2) + 'px';
      return;
    }
    const r = st._el.getBoundingClientRect(), pad = 6;
    const x0 = Math.max(2, r.left - pad), y0 = Math.max(2, r.top - pad), x1 = Math.min(W - 2, r.right + pad), y1 = Math.min(H - 2, r.bottom + pad);
    spot.hidden = false; set(spot, x0, y0, x1 - x0, y1 - y0);
    set(blk[0], 0, 0, W, y0); set(blk[1], 0, y1, W, H - y1); set(blk[2], 0, y0, x0, y1 - y0); set(blk[3], x1, y0, W - x1, y1 - y0);
    if (st.tap && !T.wait) set(blk[4], 0, 0, 0, 0); else set(blk[4], x0, y0, x1 - x0, y1 - y0);
    // 말풍선: 아래 → 위 → 오른쪽 → 왼쪽 (화면 안으로)
    const bw = bub.offsetWidth, bh = bub.offsetHeight, m = 10;
    let bx, by;
    if (H - y1 >= bh + m * 2) { by = y1 + m; bx = (x0 + x1) / 2 - bw / 2; }
    else if (y0 >= bh + m * 2) { by = y0 - m - bh; bx = (x0 + x1) / 2 - bw / 2; }
    else if (W - x1 >= bw + m * 2) { bx = x1 + m; by = (y0 + y1) / 2 - bh / 2; }
    else if (x0 >= bw + m * 2) { bx = x0 - m - bw; by = (y0 + y1) / 2 - bh / 2; }
    else { bx = (W - bw) / 2; by = H - bh - m; }
    bub.style.left = Math.round(clamp(bx, m, W - bw - m)) + 'px'; bub.style.top = Math.round(clamp(by, m, H - bh - m)) + 'px';
  }
  function loop() {
    raf = 0; if (!T) return;
    if (G.state !== 'lobby') { stop(false); return; }
    raf = requestAnimationFrame(loop);
    const st = T.cur; if (!st) return;
    if (!st.art && !vis(st._el)) {   // 다시 그린 목록 · 탭은 새로 찾고, 그래도 없으면 잠시 뒤 되돌아감
      const el = safe(st.el);
      if (vis(el)) { st._el = el; T.lost = 0; }
      else if (!T.wait) { const now = performance.now(); if (!T.lost) T.lost = now; else if (now - T.lost > 400) { T.lost = 0; T.i++; if (!back()) T.i--; return; } }
    }
    place();
    check();
  }

  // ---------- 끝: 보상 ----------
  function finish() {
    const tour = T.tour; stop(false);
    const first = !doneOf(tour.id);
    if (first) Eco.grant({ id: ID(tour.id), gold: TOUR_GOLD });
    const n = doneN() + (first && !doneOf(tour.id) ? 1 : 0), all = n >= TOURS.length;
    try { Prof.renderChip(); } catch (e) { /* */ }
    openHub(`<div class="tut-emb tt-emb">${tour.icon}</div><h2>「${tour.n}」 완료!</h2>
      ${first ? `<div class="tut-rw"><span class="tut-rw-l">보상</span><span class="tut-gold"><i></i>골드 탄피 ${TOUR_GOLD.toLocaleString()}</span>${all ? `<span class="ttl ttl-tutx">${TOUR_TITLE}</span>` : ''}</div>` : '<p class="tut-note">보상은 이미 받았어요</p>'}
      <p class="tut-note">${all ? `화면 안내를 모두 끝냈어요! 칭호 「${TOUR_TITLE}」는 계정 정보 › 칭호에서 달 수 있어요` : `화면 안내 ${n} / ${TOURS.length} · 다 끝내면 칭호 「${TOUR_TITLE}」`}</p>
      <div class="tut-btns"><button type="button" class="btn" data-k="list">다른 튜토리얼</button><button type="button" class="btn amber" data-k="close">닫기</button></div>`);
    if (first) Audio.win && Audio.win();
  }

  // ---------- 목록 창 ----------
  function hubHTML() {
    const basicDone = Tutorial.done(), n = doneN();
    const row = (k, icon, name, sub, rw, ok) => `<button type="button" class="tt-row${ok ? ' ok' : ''}" data-k="${k}"><span class="tt-ico">${icon}</span><span class="tt-txt"><b>${name}</b><small>${sub}</small></span>${ok ? '<span class="tt-ok">✓ 완료</span>' : `<span class="tt-rwc">${rw}</span>`}</button>`;
    return `<button type="button" class="map-x tt-close" data-k="close" aria-label="닫기">✕</button><h2>튜토리얼</h2><p class="tut-sub">하나씩 골라 배워 보세요</p>
      <div class="tt-sec">직접 해 보기</div>
      ${row('basic', ico('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>'), '기본 조작', '걷기부터 사격까지 · 3분', `+${TUT.gold.toLocaleString()} · 칭호`, basicDone)}
      <div class="tt-sec">화면 안내 <small>${n} / ${TOURS.length} · 다 끝내면 칭호 <span class="ttl ttl-tutx">${TOUR_TITLE}</span></small></div>
      <div class="tt-list">${TOURS.map((t) => row('t:' + t.id, t.icon, t.n, t.s, `+${TOUR_GOLD.toLocaleString()}`, doneOf(t.id))).join('')}</div>`;
  }
  function openHub(html, quiet) {
    build(); let P = $('tutHub');
    if (!P) {
      P = h('div', 'tut-ask tt-hub'); P.id = 'tutHub'; P.hidden = true; document.body.appendChild(P);
      P.addEventListener('click', (e) => {
        const b = e.target.closest('[data-k]'); if (!b) { if (e.target === P) hideHub(); return; }
        Audio.init(); Audio.ui(); const k = b.dataset.k;
        if (k === 'close') hideHub();
        else if (k === 'list') openHub();
        else if (k === 'basic') { hideHub(); Tutorial.start(); }
        else if (k.startsWith('t:')) start(k.slice(2));
      });
    }
    if (quiet || G.state !== 'lobby') return;
    P.innerHTML = `<div class="tut-box${html ? '' : ' tt-hubbox'}">${html || hubHTML()}</div>`;
    P.hidden = false;
  }
  function hideHub() { const P = $('tutHub'); if (P) P.hidden = true; }
  // 안내 판 · 목록 창은 처음부터 만들어 숨겨 둔다 (HUD.modalOpen 이 둘을 본다 — 열려 있는 동안 처음 묻는 창이 뜨지 않게)
  function setup() { build(); openHub(null, true); }
  return { setup, start, stop, open: () => openHub(), hide: hideHub, TOURS, doneN, allDone, get on() { return !!T; } };
})();
