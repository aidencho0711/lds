// ============================================================
// 10_touch.js — 모바일 터치 조작
//  · 버튼 정의를 한곳에서 관리 → 게임 HUD와 배치 편집기가 같은 정의를 쓴다
//  · 위치는 '가까운 화면 모서리 + 거리(px)'로 저장 → 화면 비율이 달라도 모서리 기준으로 유지
//  · 버튼별 크기(50~200%), 전체 크기, 조이스틱 고정/유동 설정
//  · 화면 밖으로 나가지 않도록 항상 안전 영역 안으로 잘라 넣음
//  · 전체 화면: 휴대폰·태블릿에서 화면을 누르면(버튼이든 빈 곳이든) 전체 화면으로 — 브라우저는 누르는 동작 안에서만 허락하므로
//    누를 때마다 '전체 화면이 아니면' 다시 요청한다 (iPhone Safari 처럼 지원하지 않는 곳은 그대로)
// ============================================================
(() => {
  if (!IS_TOUCH || typeof document === 'undefined') return;
  const go = (e) => {
    const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) return;
    // v23 설치한 앱(manifest display: fullscreen)으로 실행 중이면 이미 전체 화면 — 다시 요청하지 않음 (Android '전체 화면 종료' 안내가 누를 때마다 뜨지 않게)
    if (typeof matchMedia === 'function' && matchMedia('(display-mode: fullscreen)').matches) return;
    // v23 data-nofs 안(앱 설치 창 #appPanel)을 누를 때도 요청하지 않음 — 전체 화면 요청이 그 누름의 사용자 활성화를 써 버려 그 단추의 설치 창(prompt())·주소 복사가 거절되므로
    const t = e && e.target; if (t && t.closest && t.closest('[data-nofs]')) return;
    const rq = el.requestFullscreen || el.webkitRequestFullscreen; if (!rq) return;
    try { const p = rq.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => { /* 거절되면 다음 터치에서 다시 */ }); } catch (e) { /* 지원 안 함 */ }
  };
  for (const ev of ['pointerup', 'touchend', 'click']) document.addEventListener(ev, go, { capture: true, passive: true });
})();
// v22 모바일 버튼: 글자 대신 그림 (icon = 아래 TOUCH_ICONS 이름 · label 은 길게 누름 안내·읽어 주기·배치 편집기에만)
const TOUCH_BTNS = [
  { id: 'fire', label: '사격', icon: 'fire', hold: 'fire', size: 84, cls: 'fire', def: { ax: 'r', ay: 'b', x: 66, y: 122 } },
  { id: 'aim', label: '조준', icon: 'aim', hold: 'aim', size: 54, def: { ax: 'r', ay: 'b', x: 147, y: 169 } },
  { id: 'jump', label: '점프', icon: 'jump', tap: 'jump', size: 54, def: { ax: 'r', ay: 'b', x: 43, y: 43 } },
  { id: 'crouch', label: '앉기', icon: 'crouch', tap: 'crouch', size: 54, def: { ax: 'r', ay: 'b', x: 107, y: 43 } },
  { id: 'prone', label: '엎드리기', icon: 'prone', tap: 'prone', size: 54, def: { ax: 'r', ay: 'b', x: 171, y: 43 } },
  { id: 'reload', label: '장전', icon: 'reload', tap: 'reload', size: 54, def: { ax: 'r', ay: 'b', x: 147, y: 107 } },
  // (v21) '무기' 교체 버튼은 없앰 — HP 바 위 무기 실루엣을 눌러 바꾼다 (10_hud.js touchWeapons)
  { id: 'interact', label: '줍기', icon: 'pickup', tap: 'interact', size: 54, cls: 'interact', grp: 'both', def: { ax: 'r', ay: 'b', x: 213, y: 143 } },
  { id: 'mode', label: '사격 모드', icon: 'mode_auto', tap: 'fireMode', size: 44, def: { ax: 'r', ay: 'b', x: 213, y: 205 } },
  { id: 'sprint', label: '달리기', icon: 'sprint', hold: 'sprint', size: 54, def: { ax: 'l', ay: 't', x: 39, y: 73 } },
  { id: 'heal', label: '회복', icon: 'heal', menu: 'heal', size: 54, grp: 'both', def: { ax: 'l', ay: 't', x: 39, y: 133 } },
  { id: 'throw', label: '투척', icon: 'throw', menu: 'throw', size: 54, def: { ax: 'l', ay: 't', x: 39, y: 193 } },
  { id: 'fire2', label: '사격', icon: 'fire', hold: 'fire', size: 54, cls: 'fire', def: { ax: 'l', ay: 't', x: 39, y: 253 } },
  { id: 'ping', label: '핑', icon: 'ping', tap: 'ping', size: 44, cls: 'ping', grp: 'both', def: { ax: 'l', ay: 't', x: 39, y: 312 } },
  { id: 'seat', label: '좌석', icon: 'seat', tap: 'seat', size: 48, cls: 'seat', grp: 'both', def: { ax: 'r', ay: 'b', x: 275, y: 143 } },
  // 기울이기: 누르면 그쪽으로 기울고 다시 누르면 바로 섬 (반대쪽을 누르면 바꿔 기울임)
  { id: 'leanL', label: '왼쪽 기울이기', icon: 'leanL', hold: 'leanL', size: 46, cls: 'lean', def: { ax: 'l', ay: 'b', x: 62, y: 214 } },
  { id: 'leanR', label: '오른쪽 기울이기', icon: 'leanR', hold: 'leanR', size: 46, cls: 'lean', def: { ax: 'l', ay: 'b', x: 238, y: 214 } },
  // v45.01 숨 참기 (PC 의 Shift): 흔들리는 배율 조준경으로 보는 동안에만 나타나고 누르고 있는 동안 흔들림이 줄어듦 · 테두리 = 남은 숨 (10_hud.js 가 #tbtns 의 scoped · --br 을 바꿈)
  //  free: 직접 옮기지 않았으면 다른 버튼 · 창과 겹치지 않는 가까운 빈자리로 비켜남 (예전에 바꿔 둔 배치 위에 겹쳐 나오지 않게)
  { id: 'breath', label: '숨 참기', icon: 'breath', hold: 'breath', size: 54, cls: 'breath', free: 1, def: { ax: 'l', ay: 'b', x: 250, y: 160 } },
  { id: 'stick', label: '이동', kind: 'stick', size: 112, def: { ax: 'l', ay: 'b', x: 150, y: 120 } },
  // v34 운전 버튼 (운전석에 앉았을 때만 — 조이스틱 대신): 왼쪽 ◀ ▶ 조향 · 오른쪽 ▲ 가속 · ▼ 감속·후진 · 브레이크(핸드브레이크 — 달리며 꺾으면 드리프트 · 말은 점프)
  //  key: 누르고 있는 동안 그 키를 누른 것과 같음 (09_player.js updateDriving 이 PC 방향키·Space 와 같이 읽음) · pair: 손가락을 떼지 않고 옆 버튼으로 밀면 바뀜
  { id: 'dLeft', label: '왼쪽', icon: 'dleft', key: 'ArrowLeft', pair: 'dRight', size: 76, cls: 'drive', grp: 'drive', def: { ax: 'l', ay: 'b', x: 120, y: 84 } },
  { id: 'dRight', label: '오른쪽', icon: 'dright', key: 'ArrowRight', pair: 'dLeft', size: 76, cls: 'drive', grp: 'drive', def: { ax: 'l', ay: 'b', x: 212, y: 84 } },
  { id: 'dGas', label: '가속', icon: 'dup', key: 'ArrowUp', pair: 'dBack', size: 80, cls: 'drive', grp: 'drive', def: { ax: 'r', ay: 'b', x: 70, y: 154 } },
  { id: 'dBack', label: '감속·후진', icon: 'ddown', key: 'ArrowDown', pair: 'dGas', size: 72, cls: 'drive', grp: 'drive', def: { ax: 'r', ay: 'b', x: 70, y: 60 } },
  { id: 'dBrake', label: '브레이크', icon: 'dbrake', key: 'Space', size: 70, cls: 'drive brake', grp: 'drive', def: { ax: 'r', ay: 'b', x: 164, y: 64 } },
];
// 버튼 그림 (24×24, 선 = 글자색) — 모두 자체 디자인
const _bul = (x, y = 5, s = 1) => `<path d="M${x} ${y}c${1.3 * s} ${1.1 * s} ${1.9 * s} ${2.6 * s} ${1.9 * s} ${4.3 * s}V${y + 12 * s}h${-3.8 * s}V${y + 4.3 * s}c0-${1.7 * s} ${0.6 * s}-${3.2 * s} ${1.9 * s}-${4.3 * s}z" fill="currentColor" stroke="none"/><path d="M${x - 1.9 * s} ${y + 13 * s}h${3.8 * s}v${1.6 * s}h${-3.8 * s}z" fill="currentColor" stroke="none"/>`;
const _car = '<path d="M2.5 16.5v-3.2l2.4-4.8h9.7l2.4 4.8v3.2z"/><circle cx="6.3" cy="17.3" r="1.7" fill="currentColor" stroke="none"/><circle cx="13.2" cy="17.3" r="1.7" fill="currentColor" stroke="none"/>';
const _lean = '<circle cx="8.6" cy="5" r="2.3" fill="currentColor" stroke="none"/><path d="M9.6 8.4l3.2 6.6M12.8 15l-2.4 6M12.8 15l3.8 5.6M10.9 10.9l4.6 1.1"/><path d="M5.6 3.2L2.4 6l3.2 2.8"/>';
const _mtr = '<path d="M2.5 21h13"/><path d="M4.6 19.2h6.8"/><path d="M7.6 18.4L13.8 6.6" stroke-width="3.6"/><path d="M12.6 5.9l2.6 1.4"/><path d="M10.8 13.2l-2.6 5.6"/>';   // v31.1 박격포(받침판·관·다리)
const TOUCH_ICONS = {
  mset: _mtr + '<path d="M19.4 3.2v8.2M16.6 8.6l2.8 2.8 2.8-2.8"/>',    // 박격포 설치
  mpack: _mtr + '<path d="M19.4 11.4V3.2M16.6 6l2.8-2.8L22.2 6"/>',     // 박격포 해체
  fire: `<g transform="rotate(35 12 12)">${_bul(12, 2.5, 1.25)}</g>`,
  aim: '<circle cx="12" cy="12" r="7.5"/><path d="M12 1.8v5.4M12 16.8v5.4M1.8 12h5.4M16.8 12h5.4"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  jump: '<path d="M12 2.8l6.2 6.6h-3.9v5.8H9.7V9.4H5.8z" fill="currentColor" stroke="none"/><path d="M4 20h16"/>',
  vault: '<rect x="8.8" y="14.2" width="6.4" height="6.2" rx=".6" fill="currentColor" stroke="none"/><path d="M2.8 17.5C3.8 9.5 8.6 5.2 12.6 5.2c3.7 0 6.4 2.4 7.6 6"/><path d="M22 7.6l-1.6 4.2-4.1-1.7"/>',
  climb: '<path d="M3 20.5h8.5v-8.2H21"/><path d="M16 9.5V2.8M12.8 6l3.2-3.2L19.2 6"/>',
  crouch: '<circle cx="13.2" cy="4.6" r="2.3" fill="currentColor" stroke="none"/><path d="M12.6 8.2L10 13.4l5.4 1.2V21M10 13.4L7.8 21M11.8 9.8l4.4 1.8"/>',
  prone: '<circle cx="4.8" cy="12.6" r="2.3" fill="currentColor" stroke="none"/><path d="M8 14.2l12.4 1.6M10.6 14.6l2.2-3.4 4.2.4M2.5 19.2h19"/>',
  reload: '<path d="M20 11.5a8 8 0 1 0-2.4 5.9"/><path d="M20.4 4.2v7.2h-7.2"/><rect x="10.1" y="8.6" width="3.8" height="7" rx=".7" fill="currentColor" stroke="none"/>',
  pickup: '<path d="M12 2.8v10.4M7.4 8.8l4.6 4.6 4.6-4.6"/><path d="M4 13.8v6h16v-6"/>',
  board: _car + '<path d="M22 2.6l-4.6 4.6M17.2 3.2v4.2h4.2"/>',
  vright: '<g transform="translate(0 25) scale(1 -1)">' + _car + '</g><path d="M19.4 4.4a7.6 7.6 0 0 1 1.4 10.4"/><path d="M17.4 13.4l3.4 1.5.9-3.5"/>',   // v33 뒤집힌 차 세우기
  exit: _car + '<path d="M17.4 7.2L22 2.6M18 2.6h4v4"/>',
  revive: '<path d="M12 20.4s-7.4-4.6-7.4-10.4a4.2 4.2 0 0 1 7.4-2.7A4.2 4.2 0 0 1 19.4 10c0 5.8-7.4 10.4-7.4 10.4z"/><path d="M12 9.2v6.4M8.8 12.4h6.4"/>',
  recall: '<rect x="2.8" y="9.2" width="12.4" height="10" rx="1.6"/><path d="M6 13.2h6M6 16h4"/><path d="M17.6 8.2a4.2 4.2 0 0 1 0 6.2M20.2 5.6a8 8 0 0 1 0 11.4"/>',
  cancel: '<circle cx="12" cy="12" r="9"/><path d="M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2"/>',
  // v34 운전 버튼: 화살표 · 브레이크(주차 브레이크 표시 (P) — 괄호 두 개 안 P)
  dleft: '<path d="M15.6 4.2L6.4 12l9.2 7.8z" fill="currentColor" stroke="none"/>',
  dright: '<path d="M8.4 4.2l9.2 7.8-9.2 7.8z" fill="currentColor" stroke="none"/>',
  dup: '<path d="M4.2 15.6L12 6.4l7.8 9.2z" fill="currentColor" stroke="none"/>',
  ddown: '<path d="M4.2 8.4L12 17.6l7.8-9.2z" fill="currentColor" stroke="none"/>',
  dbrake: '<circle cx="12" cy="12" r="6.4"/><path d="M10.2 15.4V8.6h2.4a1.9 1.9 0 0 1 0 3.8h-2.4" stroke-width="2"/><path d="M4.6 6.2a9.4 9.4 0 0 0 0 11.6M19.4 6.2a9.4 9.4 0 0 1 0 11.6" stroke-width="2"/>',
  door: '<path d="M5.6 21V3.2h10.2V21"/><path d="M3 21h18"/><path d="M15.8 4.6l4 1.8v13l-4 1.6z" fill="currentColor" stroke="none" opacity=".55"/><circle cx="13.2" cy="12.6" r="1.15" fill="currentColor" stroke="none"/>',   // v32 문 여닫기
  mode_single: _bul(12, 3.5),
  mode_burst: _bul(6.5, 3.5) + _bul(12, 3.5) + _bul(17.5, 3.5),
  mode_auto: _bul(7, 1.5, 0.8) + _bul(12, 1.5, 0.8) + _bul(17, 1.5, 0.8) + '<path d="M4 18.2h16M6.5 21.2h11"/>',
  mode_slow: _bul(8.5, 3.5) + _bul(15.5, 3.5),
  sprint: '<circle cx="14.6" cy="3.9" r="2.3" fill="currentColor" stroke="none"/><path d="M13.4 7.6L10.9 13l4.1 2.6-1.6 5.2M10.9 13l-3.6 6.6M13 8.6l3.6 3 3.2-1M13.2 8L8.9 9.6l-1.6 3.1"/>',
  heal: '<path d="M9.4 3.2h5.2v6.2h6.2v5.2h-6.2v6.2H9.4v-6.2H3.2V9.4h6.2z" fill="currentColor" stroke="none"/>',
  throw: '<ellipse cx="10.6" cy="14.6" rx="5.6" ry="6.6" fill="currentColor" stroke="none"/><path d="M8.2 7.4h5l1.1-2.2H7.2z" fill="currentColor" stroke="none"/><path d="M13.6 6.2c2.6-.6 4.6.4 5.2 3.1"/><circle cx="17.8" cy="4.2" r="2.1"/>',
  pin: '<circle cx="8.6" cy="15" r="5.2"/><path d="M12.4 11.2L20 3.6M15.6 3.6H20V8"/>',
  toss: '<path d="M3.5 20C5.5 11 12.4 6.6 19.6 7.4" stroke-dasharray="2.6 2.4"/><circle cx="19.2" cy="7.2" r="2.8" fill="currentColor" stroke="none"/>',
  slash: '<path d="M4.6 19.4L15.8 8.2l3-.8-.8 3L6.8 21.6z" fill="currentColor" stroke="none"/><path d="M5.4 7.2a9.6 9.6 0 0 1 7.6-4.6M3.2 11.4a9.6 9.6 0 0 1 .8-2.2" stroke-dasharray="2 2"/>',
  fist: '<path d="M7.2 11.2V8.6a1.6 1.6 0 0 1 3.2 0v2.2M10.4 10.6V7.6a1.6 1.6 0 0 1 3.2 0v3M13.6 10.6V8.2a1.6 1.6 0 0 1 3.2 0v3.2M16.8 11a1.6 1.6 0 0 1 3.2 0v3.2c0 4-3 7-7 7h-1.4c-3 0-5.4-2.4-5.4-5.4v-3.6a1.6 1.6 0 0 1 3.2 0"/>',
  ping: '<path d="M12 21.2s-6.6-6.4-6.6-11.4a6.6 6.6 0 0 1 13.2 0c0 5-6.6 11.4-6.6 11.4z"/><circle cx="12" cy="9.8" r="2.5" fill="currentColor" stroke="none"/>',
  seat: '<path d="M7.6 3.2h3.2l1.2 9.4h6.6l1.4 5.8h-3.1l-1-3.2H9.6z" fill="currentColor" stroke="none"/><path d="M4.6 21h14.8"/>',
  leanL: _lean,
  leanR: `<g transform="translate(24 0) scale(-1 1)">${_lean}</g>`,
  breath: '<path d="M12 2.6v7.6M12 10.2L9.4 12.4M12 10.2l2.6 2.2" stroke-width="1.8"/><path d="M9 6.4C5.8 6.9 2.8 12.3 2.8 17.4c0 2.6 1.3 3.6 3.2 3.2 2.5-.5 4-1.4 4-3.9V7.4c0-.7-.4-1.1-1-1zM15 6.4c3.2.5 6.2 5.9 6.2 11 0 2.6-1.3 3.6-3.2 3.2-2.5-.5-4-1.4-4-3.9V7.4c0-.7.4-1.1 1-1z" fill="currentColor" stroke="none"/>',   // v45.01 숨 참기(허파)
  bag: '<path d="M8 6.2V4.6A1.6 1.6 0 0 1 9.6 3h4.8A1.6 1.6 0 0 1 16 4.6v1.6"/><rect x="4.8" y="6.2" width="14.4" height="15" rx="3.2"/><path d="M8.6 13h6.8v4.4H8.6zM4.8 11h14.4"/>',
  chute: '<path d="M2.6 11.2a9.4 7.2 0 0 1 18.8 0z" fill="currentColor" stroke="none"/><path d="M3.6 11.2l8.4 9 8.4-9M8.8 11.2l3.2 9 3.2-9"/>',
  skydive: '<path d="M3 4.6h18l-3.2 2.2H6.2z" fill="currentColor" stroke="none"/><path d="M12 9v11M7.6 15.6L12 20l4.4-4.4"/>',
  // 빈 무기 칸: 총 윤곽선
  rifle: '<path d="M1.6 10.2h4.2l1.2-1.2h9.4l.8-1.4h2.4V9h2.8v1.6h-2.8l-.6 1.4h-3.2l-1.2 4.6h-2.6l.8-4.6H8.4l-1.2 2.4H4.4l.6-2.4H1.6z" stroke-width="1.4"/>',
  pistol: '<path d="M4.6 7.4h14v3.2h-2.2l-1 1.6h-3.2l-1.4 5.4H7.4l1.2-5.4H4.6z" stroke-width="1.5"/>',
  // v45 무기 칸을 길게 눌러 여는 메뉴: 땅에 내려놓기 · 1번 ↔ 2번
  discard: '<path d="M12 2.8v10.6M7.4 8.8l4.6 4.6 4.6-4.6"/><path d="M3.4 17.4c2.8-1.4 5.2 1.2 8.6 0s5.8 1.4 8.6 0M6.4 21h11.2"/>',
  swapgun: '<path d="M8 4.4v14.4M4.6 15.4L8 18.8l3.4-3.4M16 19.6V5.2M12.6 8.6L16 5.2l3.4 3.4"/>',
  // 배치 편집기: 삭제(휴지통) · 복사(겹친 두 칸) · 추가(+)
  trash: '<path d="M4 6.4h16M9.4 6.4V4h5.2v2.4"/><path d="M6.2 6.4l1 14h9.6l1-14"/><path d="M10.2 10.4v6.6M13.8 10.4v6.6"/>',
  copy: '<rect x="8.4" y="8.4" width="12" height="12" rx="2.2"/><path d="M15.6 5.4V4.8a1.8 1.8 0 0 0-1.8-1.8H5a1.8 1.8 0 0 0-1.8 1.8v8.8A1.8 1.8 0 0 0 5 15.4h.6"/>',
  plus: '<path d="M12 4.6v14.8M4.6 12h14.8" stroke-width="2.6"/>',
};
const touchIcon = (name) => `<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TOUCH_ICONS[name] || ''}</svg>`;
// 모바일에서 위치·크기를 바꿀 수 있는 HUD 창·버튼 (사각형). 저장 방식은 원형 버튼과 같다(가까운 모서리 + 중심까지 거리)
const TOUCH_PANELS = [
  { id: 'bag', label: '가방', el: 'hbBag', w: 50, h: 28, btn: true, def: { ax: 'l', ay: 't', x: 35, y: 22 } },
  { id: 'menu', label: '메뉴', el: 'hbMenu', w: 50, h: 28, btn: true, def: { ax: 'l', ay: 't', x: 91, y: 22 } },
  { id: 'killfeed', label: '킬 로그', el: 'killfeed', w: 210, h: 48, def: { ax: 'l', ay: 't', x: 191, y: 64 } },
  { id: 'team', label: '팀 목록', el: 'teamPanel', w: 132, h: 102, def: { ax: 'l', ay: 't', x: 152, y: 143 } },
  // 미니맵: 기본은 오른쪽 위, 화면이 낮으면 자동으로 작아짐(오른쪽 버튼과 겹치지 않게). 크기는 확대 대신 실제 픽셀로
  { id: 'minimap', label: '미니맵', el: 'mini', w: 120, h: 120, wh: true, fit: true, def: { ax: 'r', ay: 't', x: 70, y: 68 } },
  { id: 'counters', label: '생존·처치', el: 'counters', w: 176, h: 30, def: { ax: 'l', ay: 't', x: 210, y: 22 } },
  { id: 'toasts', label: '알림 메시지', el: 'toasts', w: 300, h: 50, keepW: true, def: { ax: 'c', ay: 't', x: 0, y: 84 } },
];
const Touch = (() => {
  const SAFE = { l: 0, r: 0, t: 0, b: 0 };
  let probe = null, stickId = null, sx = 0, sy = 0, lookId = null;
  // 시점 회전은 손가락(pointerId)마다 마지막 위치를 따로 기억한다.
  // (예전엔 시점 손가락과 사격 버튼 손가락이 위치 변수를 공유해서, 사격 버튼을 누르는 순간
  //  두 손가락 사이 거리만큼 시점이 한 번에 튀었다)
  const lastPt = new Map();
  const lookStart = (e) => lastPt.set(e.pointerId, [e.clientX, e.clientY]);
  const lookEnd = (e) => lastPt.delete(e.pointerId);
  const lookMove = (e) => {
    const q = lastPt.get(e.pointerId); lastPt.set(e.pointerId, [e.clientX, e.clientY]);
    if (!q) return;
    const dx = e.clientX - q[0], dy = e.clientY - q[1];
    // 이벤트 한 번에 200px 넘게 움직였다면 손가락 식별이 꼬인 것 → 버린다(정상 플릭은 프레임당 수십 px)
    if (Math.abs(dx) > 200 || Math.abs(dy) > 200) return;
    const k = 1.6 * SETTINGS.touchSens; Input.lookX += dx * k; Input.lookY += dy * k * (SETTINGS.invertY ? -1 : 1);
  };
  function measureSafe() {
    if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;inset:0;pointer-events:none;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(probe); }
    const cs = getComputedStyle(probe);
    SAFE.t = parseFloat(cs.paddingTop) || 0; SAFE.r = parseFloat(cs.paddingRight) || 0; SAFE.b = parseFloat(cs.paddingBottom) || 0; SAFE.l = parseFloat(cs.paddingLeft) || 0;
  }
  const layoutOf = (def, layout) => Object.assign({ s: 1 }, def.def, (layout || SETTINGS.touchLayout || {})[def.id] || {});
  // ---------- v41.9 버튼 삭제 · 복사 (배치 touchLayout 에 함께 저장 → 배치 칸 1·2·3 · 계정 동기화도 그대로) ----------
  //  · 지운 버튼: touchLayout[id].off = 1 — 편집기 「추가」에서 다시 꺼냄 (옛 빌드는 모르는 칸이라 그냥 보여 줌)
  //  · 복사본: touchLayout['fire_c1'] = { ax, ay, x, y, s } — 이름 = 원래 버튼 id + _c + 번호. 원래 버튼과 같은 정의로 똑같이 동작 (옛 빌드는 모르는 이름이라 무시)
  //  · 조이스틱은 복사하지 않음 (한 손가락으로만 움직이고, 위치 고정을 끄면 왼쪽 화면 어디서나 나타남)
  const CP_MAX = 3, cpDefs = new Map();
  const cpSrc = (k) => { const m = /^(.+)_c(\d+)$/.exec(k); return m && TOUCH_BTNS.some((b) => b.id === m[1] && b.kind !== 'stick') ? m[1] : null; };
  function cpDef(k) {
    let d = cpDefs.get(k); if (d) return d;
    const src = cpSrc(k); if (!src) return null;
    d = Object.assign({}, TOUCH_BTNS.find((b) => b.id === src), { id: k, src, cp: true }); cpDefs.set(k, d); return d;
  }
  const lay = (layout) => layout || SETTINGS.touchLayout || {};
  const cpKeys = (layout) => Object.keys(lay(layout)).filter(cpSrc).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const NODEL = ['menu', 'toasts'];   // 지울 수 없는 것 — 잘못된 저장값에 off 가 있어도 보여 줌 (메뉴가 없으면 설정 · 이 편집 화면으로 돌아올 길이 없음)
  const isOff = (id, layout) => { const o = lay(layout)[id]; return !!(o && o.off) && !NODEL.includes(id); };
  const btnDefs = (layout) => TOUCH_BTNS.concat(cpKeys(layout).map(cpDef));   // 원형 버튼 전부 (원래 + 복사본)
  // 저장 값 → 화면 좌표(중심, 지름)
  function place(def, layout, W = window.innerWidth, H = window.innerHeight) {
    const o = layoutOf(def, layout), size = def.size * (o.s || 1) * SETTINGS.btnScale;
    let cx = o.ax === 'l' ? SAFE.l + o.x : o.ax === 'c' ? W / 2 + o.x : W - SAFE.r - o.x, cy = o.ay === 't' ? SAFE.t + o.y : H - SAFE.b - o.y;
    cx = clamp(cx, SAFE.l + size / 2 + 4, W - SAFE.r - size / 2 - 4); cy = clamp(cy, SAFE.t + size / 2 + 4, H - SAFE.b - size / 2 - 4);
    const p = { cx, cy, size }, mv = lay(layout)[def.id];
    if (!def.free || (mv && mv.x != null)) return p;
    // v45.01 free: 옮긴 적이 없으면 다른 버튼 · 창 · 조준경 렌즈 · 아래 체력 칸을 피해 가장 가까운 빈자리로
    const ob = btnDefs(layout).concat(TOUCH_PANELS).filter((d) => d !== def && d.grp !== 'drive' && !isOff(d.id, layout)).map((d) => d.w ? placeRect(d, layout, W, H) : place(d, layout, W, H));
    ob.push({ cx: W / 2, cy: H / 2, size: H * 0.66 }, { cx: W / 2, cy: H - SAFE.b - 40, w: Math.min(300, W * 0.4), h: 80, rect: true });
    if (!ob.some((o) => hits({ cx, cy, size: size * 1.1 }, o))) return p;
    ob.push({ cx: W * (o.ax === 'l' ? 0.75 : 0.25), cy: H / 2, w: W / 2, h: H, rect: true });   // 같은 손이 닿는 쪽 반에서만
    for (const k of [1.2, 1.1, 1]) { const q = nearFree(size * k, ob, cx, cy, W, H); if (q) return { cx: q.cx, cy: q.cy, size }; }   // 여유 있는 자리부터
    return p;
  }
  // 화면을 촘촘히 훑어 (x, y)에서 가장 가까운 빈자리 — others(원 · 사각형)와 겹치지 않는 곳, 없으면 null
  function nearFree(size, others, x, y, W = window.innerWidth, H = window.innerHeight) {
    const step = Math.max(12, size / 3), m = size / 2 + 4; let best = null, bd = 1e9;
    for (let cy = SAFE.t + m; cy <= H - SAFE.b - m; cy += step) for (let cx = SAFE.l + m; cx <= W - SAFE.r - m; cx += step) {
      const d = Math.hypot(cx - x, cy - y), q = { cx, cy, size }; if (d < bd && !others.some((o) => hits(q, o))) { bd = d; best = q; }
    }
    return best;
  }
  // 사각형 창: 저장 값 → 화면 중심·크기 (크기 배율 s만 따로, 원형 버튼 전체 크기와는 무관)
  function placeRect(def, layout, W = window.innerWidth, H = window.innerHeight) {
    const custom = (layout || SETTINGS.touchLayout || {})[def.id];
    const o = layoutOf(def, layout);
    // 자동 맞춤(미니맵): 직접 옮기지 않았으면 화면 높이의 29%(84~120px), 오른쪽 위 모서리에 붙임
    const s = def.fit && !custom ? clamp(H * 0.29, 84, def.h) / def.h : (o.s || 1), w = def.w * s, h = def.h * s;
    let cx = o.ax === 'l' ? SAFE.l + o.x : o.ax === 'c' ? W / 2 + o.x : W - SAFE.r - o.x, cy = o.ay === 't' ? SAFE.t + o.y : H - SAFE.b - o.y;
    if (def.fit && !custom) { cx = W - SAFE.r - 10 - w / 2; cy = SAFE.t + 8 + h / 2; }
    cx = clamp(cx, SAFE.l + w / 2 + 2, W - SAFE.r - w / 2 - 2); cy = clamp(cy, SAFE.t + h / 2 + 2, H - SAFE.b - h / 2 - 2);
    return { cx, cy, w, h, s, rect: true };
  }
  const defOf = (id) => TOUCH_BTNS.find((b) => b.id === id) || TOUCH_PANELS.find((b) => b.id === id) || (id ? cpDef(id) : null);
  const placeAny = (def, layout) => def.w ? placeRect(def, layout) : place(def, layout);
  // 실제 HUD 요소에 적용 (모바일만 — PC는 기본 배치)
  function applyPanel(def, p) {
    const el = $(def.el); if (!el) return;
    const st = el.style;
    st.position = 'fixed'; st.left = (p.cx - p.w / 2) + 'px'; st.top = (p.cy - p.h / 2) + 'px'; st.right = 'auto'; st.bottom = 'auto';
    if (def.wh) { st.width = p.w + 'px'; st.height = p.h + 'px'; st.transform = 'none'; return; }
    st.transformOrigin = '0 0'; st.transform = `scale(${p.s})`;
    if (def.btn || def.keepW) st.width = def.w + 'px';
    if (def.btn) { st.height = def.h + 'px'; st.padding = '0'; }
  }
  function stylePanelEd(el, def, p) {
    el.style.left = (p.cx - p.w / 2) + 'px'; el.style.top = (p.cy - p.h / 2) + 'px'; el.style.width = p.w + 'px'; el.style.height = p.h + 'px';
    el.style.fontSize = Math.max(10, Math.min(p.h * 0.42, 15)) + 'px';
  }
  const styleAny = (el, def, p) => def.w ? stylePanelEd(el, def, p) : styleBtn(el, def, p);
  // 화면 좌표 → 저장 값 (가까운 모서리 기준)
  function toLayout(cx, cy, s, W = window.innerWidth, H = window.innerHeight) {
    // 화면 가운데 근처(±12%)면 가운데 기준 → 화면 폭이 달라도 가운데에 유지
    const ax = Math.abs(cx - W / 2) < W * 0.12 ? 'c' : cx < W / 2 ? 'l' : 'r', ay = cy < H / 2 ? 't' : 'b';
    return { ax, ay, x: Math.round(ax === 'l' ? cx - SAFE.l : ax === 'c' ? cx - W / 2 : W - SAFE.r - cx), y: Math.round(ay === 't' ? cy - SAFE.t : H - SAFE.b - cy), s };
  }
  function styleBtn(el, def, p) {
    el.style.left = (p.cx - p.size / 2) + 'px'; el.style.top = (p.cy - p.size / 2) + 'px';
    el.style.width = el.style.height = p.size + 'px';
    el.style.fontSize = Math.max(10, p.size * (def.id === 'fire' ? 0.2 : 0.23)) + 'px';
  }
  function apply() {
    measureSafe(); syncCopies();
    for (const def of btnDefs()) {
      const p = place(def), off = isOff(def.id);
      if (def.kind === 'stick') { const st = $('stick'); st.style.width = st.style.height = p.size + 'px'; st.style.margin = `${-p.size / 2}px 0 0 ${-p.size / 2}px`; st.dataset.cx = p.cx; st.dataset.cy = p.cy; if (stickId === null) { st.style.left = p.cx + 'px'; st.style.top = p.cy + 'px'; } st.classList.toggle('fixed', !!SETTINGS.stickFixed); st.classList.toggle('tb-off', off); continue; }
      const el = $('tb_' + def.id); if (el) { styleBtn(el, def, p); el.classList.toggle('tb-off', off); }
    }
    if (IS_TOUCH) for (const def of TOUCH_PANELS) { applyPanel(def, placeRect(def)); const el = $(def.el); if (el) el.classList.toggle('tb-off', isOff(def.id)); }
  }
  function stickR() { const d = TOUCH_BTNS.find((b) => b.id === 'stick'); return place(d).size / 2; }
  // 경기 화면의 복사본 버튼: 배치에 있는 만큼 만들고 없어진 것은 뺀다. 그림 · 상태(켜짐 · 넘기 표시 등)는 원래 버튼을 그대로 따라감 (10_hud.js 가 원래 버튼만 고치므로)
  const cps = new Map(), obs = new Map(), KEEP = ['down', 'tb-off', 'cp'];
  function mirror(src) {
    const o = $('tb_' + src), list = cps.get(src); if (!o || !list) return;
    for (const c of list) {
      if (c.dataset.ic !== o.dataset.ic) { c.dataset.ic = o.dataset.ic; c.innerHTML = o.innerHTML; }
      const lb = o.getAttribute('aria-label'); if (lb && c._lbl !== lb) { c._lbl = lb; c.setAttribute('aria-label', lb); c.title = lb; }
      const cl = [...o.classList].filter((x) => !KEEP.includes(x)).concat([...c.classList].filter((x) => KEEP.includes(x))).join(' ');
      if (c.className !== cl) c.className = cl;
    }
  }
  function syncCopies() {
    const box = $('tbtns'); if (!box) return;
    const want = new Set(cpKeys());
    box.querySelectorAll('.tbtn.cp').forEach((b) => {
      if (want.has(b.dataset.k)) return;
      const pid = b._lp != null ? b._lp : b._kp; if (pid != null) b.dispatchEvent(new PointerEvent('pointercancel', { pointerId: pid }));   // 누르던 중이면 놓은 것으로 (사격이 계속되지 않게)
      b.remove();
    });
    for (const k of want) if (!$('tb_' + k)) { const b = mkBtn(cpDef(k)); b.classList.add('cp'); b.dataset.k = k; box.appendChild(b); }
    cps.clear(); box.querySelectorAll('.tbtn.cp').forEach((b) => { const s = b.dataset.b; if (!cps.has(s)) cps.set(s, []); cps.get(s).push(b); });
    for (const s of cps.keys()) {
      if (!obs.has(s) && typeof MutationObserver !== 'undefined') { const o = $('tb_' + s); if (o) { const m = new MutationObserver(() => mirror(s)); m.observe(o, { attributes: true, attributeFilter: ['class', 'data-ic', 'aria-label'] }); obs.set(s, m); } }
      mirror(s);
    }
  }
  // 같은 버튼(원래 + 복사본)의 켜짐 표시 — 원래 버튼에 달면 복사본이 따라감
  const act = (def, on) => { const o = $('tb_' + (def.src || def.id)); if (o) o.classList.toggle('active', on); };

  // v22 그림 버튼: 그림이 바뀔 때만 다시 그린다 (매 프레임 부름)
  function setIcon(el, name, label) {
    if (!el) return;
    if (el.dataset.ic !== name) { el.dataset.ic = name; el.innerHTML = touchIcon(name); }
    if (label && el._lbl !== label) { el._lbl = label; el.setAttribute('aria-label', label); el.title = label; }
  }
  // v22: 버튼(무기 칸 등)을 누른 채 끌어도 화면이 돈다 — 손가락(pointerId)마다 따로
  function dragLook(el) {
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; el._lp = e.pointerId; lookStart(e); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === el._lp) lookMove(e); });
    const end = (e) => { if (e.pointerId === el._lp) { el._lp = null; lookEnd(e); } };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  }
  // 버튼 하나 만들기 (원래 버튼 · 복사본 같이) — data-b = 원래 버튼 id: 상황별로 숨기는 CSS(운전 중 · 기절 등)가 복사본에도 똑같이 걸리게
  function mkBtn(def) {
    const b = document.createElement('button'); b.className = 'tbtn' + (def.cls ? ' ' + def.cls : ''); b.id = 'tb_' + def.id; b.dataset.b = def.src || def.id; setIcon(b, def.icon || def.id, def.label);
    if (def.hold) b.dataset.hold = def.hold; if (def.tap) b.dataset.tap = def.tap;
    if (def.key) bindKeyBtn(b, def); else bindBtn(b, def);
    return b;
  }
  function setup() {
    const box = $('tbtns');
    for (const def of TOUCH_BTNS) if (def.kind !== 'stick') box.appendChild(mkBtn(def));
    // 가방·강하·낙하산 버튼도 그림으로 (메뉴는 글자 그대로)
    const bag = $('hbBag'); if (bag) bag.insertAdjacentHTML('afterbegin', touchIcon('bag'));
    for (const [id, ic] of [['jumpBtn', 'skydive'], ['chuteBtn', 'chute']]) { const e = $(id); if (e) e.insertAdjacentHTML('afterbegin', touchIcon(ic)); }
    const stick = $('stick'), knob = $('stickKnob'), zone = $('touchLayer');
    zone.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      Audio.init(); HUD.closeQuick();
      if (G.state !== 'play' || G.paused) return;
      e.preventDefault();
      const W = window.innerWidth, R = stickR();
      const fcx = +stick.dataset.cx, fcy = +stick.dataset.cy;
      const nearFixed = Math.hypot(e.clientX - fcx, e.clientY - fcy) < R * 1.6;
      if (stickId === null && !isOff('stick') && !document.body.classList.contains('driving') && (SETTINGS.stickFixed ? nearFixed : e.clientX < W * 0.42)) {   // 조이스틱을 지웠으면 왼쪽도 시점 돌리기
        stickId = e.pointerId;
        if (SETTINGS.stickFixed) { sx = fcx; sy = fcy; } else { sx = e.clientX; sy = e.clientY; }
        stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; stick.classList.add('on');
        moveStick(e.clientX, e.clientY);
      } else if (lookId === null) { lookId = e.pointerId; lookStart(e); }
      try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    });
    const moveStick = (x, y) => {
      let dx = x - sx, dy = y - sy; const L = Math.hypot(dx, dy), r = stickR();
      Input.touchSprint = L > r * 1.35 && dy < -r * 0.6; // 위로 길게 밀면 달리기 (사격 중엔 자동 해제)
      if (L > r) { dx = dx / L * r; dy = dy / L * r; }
      Input.move.x = dx / r; Input.move.z = -dy / r;
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    };
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === stickId) moveStick(e.clientX, e.clientY);
      else if (e.pointerId === lookId) lookMove(e);
    });
    const end = (e) => {
      if (e.pointerId === stickId) {
        stickId = null; Input.move.x = Input.move.z = 0; Input.touchSprint = false; stick.classList.remove('on');
        knob.style.transform = 'translate(-50%,-50%)'; stick.style.left = stick.dataset.cx + 'px'; stick.style.top = stick.dataset.cy + 'px';
      }
      if (e.pointerId === lookId) { lookId = null; lookEnd(e); }
    };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end); zone.addEventListener('lostpointercapture', end);
    apply();
    window.addEventListener('resize', apply);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', apply);
  }
  // 버튼: 누르고 있는 동안 유지되는 입력(사격) + 토글(조준·달리기) + 단발
  //  v22: 모든 버튼 — 누른 채 끌면 화면(조준점)이 따라간다 (예전엔 사격 버튼만). 손가락마다 따로 기억하므로 여러 손가락이 함께 돌려도 튀지 않음
  //  복사본(def.src)도 같은 정의로 묶어 원래 버튼과 똑같이 동작
  //  v41.9 같은 기능 버튼 여럿(사격 · 사격2 · 복사본)을 함께 누르고 있으면 마지막 손가락을 뗄 때까지 유지 (손가락 pointerId 를 모아 둠)
  const firePids = new Set(), pingPids = new Set(), brPids = new Set();
  let keyN = {};   // 운전 키마다 누르고 있는 버튼 수
  function bindBtn(b, def) {
    const hold = def.hold, tap = def.tap, fid = def.src || def.id;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); Audio.init(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b.classList.add('down');
      b._lp = e.pointerId; lookStart(e);
      if (hold === 'fire') { Input.fire = true; firePids.add(e.pointerId); }
      else if (hold === 'sprint') { Input.touchSprintBtn = !Input.touchSprintBtn; act(def, Input.touchSprintBtn); }
      else if (hold === 'aim') { Input.aimToggle = !Input.aimToggle; act(def, Input.aimToggle); }
      else if (hold === 'leanL' || hold === 'leanR') { const s = hold === 'leanR' ? 1 : -1; Input.touchLean = Input.touchLean === s ? 0 : s; syncLean(); }
      else if (hold === 'breath') { Input.breath = true; brPids.add(e.pointerId); }
      if (tap) Input.press(tap);
      if (def.menu) HUD.quick(def.menu, b); // 회복·투척: 버튼 위에 아이템 선택 (진행 중이면 취소)
      if (fid === 'ping') { Input.pingDown = true; pingPids.add(e.pointerId); } // 길게 누르기 = 모여
    });
    b.addEventListener('pointermove', (e) => { if (e.pointerId === b._lp) lookMove(e); });
    const up = (e) => {
      b.classList.remove('down');
      if (fid === 'ping' && pingPids.delete(e.pointerId)) Input.pingDown = pingPids.size > 0;
      if (e.pointerId === b._lp) { b._lp = null; lookEnd(e); }
      if (hold === 'fire' && firePids.delete(e.pointerId)) Input.fire = firePids.size > 0;
      if (hold === 'breath' && brPids.delete(e.pointerId)) Input.breath = brPids.size > 0;
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  }
  // v34 운전 버튼: 누르는 동안 key 를 누른 것으로. 같은 쌍(◀▶ · ▲▼) 안에서는 손가락을 밀어 바꿀 수 있음 (시점은 돌지 않음)
  //  v41.9 쌍은 화면에 보이는 짝 버튼(원래 · 복사본) 중 손가락 아래 것 · 같은 키 버튼을 둘 누르면 둘 다 뗄 때까지 유지
  const keyHold = (k, on) => { keyN[k] = Math.max(0, (keyN[k] || 0) + (on ? 1 : -1)); Input.keys[k] = keyN[k] > 0; };
  function bindKeyBtn(b, def) {
    b._kdef = def;
    const set = (el, on) => { keyHold(el._kdef.key, on); el.classList.toggle('down', on); };
    const inside = (el, x, y) => { if (!el || !el.offsetParent) return false; const r = el.getBoundingClientRect(), m = r.width * 0.25; return x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m; };
    const mates = () => def.pair ? [...document.querySelectorAll(`#tbtns [data-b=${def.pair}]`)] : [];
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Audio.init(); try { b.setPointerCapture(e.pointerId); } catch (_) {} b._kp = e.pointerId; b._cur = b; set(b, true); });
    b.addEventListener('pointermove', (e) => {
      if (e.pointerId !== b._kp || !def.pair || !b._cur || inside(b._cur, e.clientX, e.clientY)) return;
      const to = mates().find((o) => inside(o, e.clientX, e.clientY)) || (inside(b, e.clientX, e.clientY) ? b : b._cur);
      if (to !== b._cur) { set(b._cur, false); b._cur = to; set(to, true); }
    });
    const up = (e) => { if (e.pointerId !== b._kp) return; b._kp = null; if (b._cur) set(b._cur, false); b._cur = null; };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  }
  function syncLean() { for (const [id, s] of [['tb_leanL', -1], ['tb_leanR', 1]]) { const e = document.getElementById(id); if (e) e.classList.toggle('active', Input.touchLean === s); } }
  function resetToggles() { for (const d of TOUCH_BTNS) if (d.key) Input.keys[d.key] = false; keyN = {}; firePids.clear(); pingPids.clear(); brPids.clear(); Input.breath = false; Input.aimToggle = false; Input.touchSprintBtn = false; Input.touchLean = 0; document.querySelectorAll('#tbtns .tbtn').forEach((b) => b.classList.remove('active', 'down')); }

  // ---------- v33.3 배치 칸 1·2·3 (계정 설정 tslots — 로그인하면 다른 기기에서도 그대로) ----------
  const cloneL = (o) => JSON.parse(JSON.stringify(o || {}));
  function slotsOf() { let s = SETTINGS.tslots; if (!Array.isArray(s) || s.length !== 3) s = SETTINGS.tslots = [0, 1, 2].map((i) => (Array.isArray(s) && s[i]) || null); return s; }
  const slotHas = (i) => { const o = slotsOf()[i]; return !!(o && o.l && typeof o.l === 'object'); };
  function saveSlot(i, layout, scale, fixed) { const s = slotsOf().slice(); s[i] = { l: cloneL(layout), s: +scale || 1, f: !!fixed }; SETTINGS.tslots = s; SETTINGS.tslot = i; }
  // 설정 '버튼 배치 칸': 저장된 칸 → 그 배치로 · 빈 칸 → 지금 배치를 그 칸에 저장
  function useSlot(i) {
    if (!slotHas(i)) { saveSlot(i, SETTINGS.touchLayout, SETTINGS.btnScale, SETTINGS.stickFixed); saveSettings(); HUD.toast(`지금 버튼 배치를 ${i + 1}번 칸에 저장했습니다`, 'ok'); return; }
    const o = slotsOf()[i]; SETTINGS.tslot = i; SETTINGS.touchLayout = cloneL(o.l); SETTINGS.btnScale = clamp(+o.s || 1, 0.7, 1.5); SETTINGS.stickFixed = !!o.f;
    saveSettings(); apply(); if (G.applySettings) G.applySettings('btnScale'); HUD.toast(`버튼 배치 ${i + 1}번으로 바꿨습니다`, 'ok');
  }
  // ---------- 배치 편집기 ----------
  let draft = null, sel = null, drag = null, prevPaused = false, edSlot = 0, edGrp = 'foot';   // v34 edGrp: 'foot' 걷기 버튼 · 'drive' 운전 버튼 (둘 다 보이는 버튼 grp 'both' 는 양쪽에)
  let menuFor = null, armed = false;   // v41.9 끌지 않고 눌렀다 떼면 그 버튼 옆에 「삭제 · 복사」 (menuFor = 메뉴를 띄운 버튼 · armed = 꼭 필요한 버튼 삭제를 한 번 더 확인하는 중)
  const TAP_PX = 8;   // 누른 뒤 이만큼 넘게 움직이면 끌기, 아니면 누르기(메뉴)
  const NONE = '끌어서 옮기기 · 눌러서 삭제 · 복사';
  // 편집기의 '저장할 칸': 저장된 칸을 고르면 그 배치를 불러와 고침 · 빈 칸이면 지금 고치던 배치를 그대로 (저장하면 그 칸에)
  function renderSlots() {
    const w = $('edSlots'); if (!w) return; w.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const b = document.createElement('button'); b.type = 'button'; b.className = (i === edSlot ? 'on' : '') + (slotHas(i) ? '' : ' empty'); b.textContent = String(i + 1); b.title = slotHas(i) ? `${i + 1}번 칸 (저장됨)` : `${i + 1}번 칸 (비어 있음)`;
      b.addEventListener('click', () => {
        if (edSlot === i) return; edSlot = i;
        if (slotHas(i)) { const o = slotsOf()[i]; draft = cloneL(o.l); SETTINGS.btnScale = clamp(+o.s || 1, 0.7, 1.5); $('edGlobal').value = SETTINGS.btnScale; $('edGlobalVal').textContent = Math.round(SETTINGS.btnScale * 100) + '%'; $('edStickFixed').checked = !!o.f; renderEditor(); select(null); }
        renderSlots();
      });
      w.appendChild(b);
    }
  }
  const inGrp = (d) => !d.grp || d.grp === 'both' ? (d.grp === 'both' || edGrp === 'foot') : d.grp === edGrp;
  const inGrpAny = (d) => d.w ? true : d.kind === 'stick' ? edGrp === 'foot' : inGrp(d);
  const allDefs = () => btnDefs(draft).concat(TOUCH_PANELS);
  const shown = () => allDefs().filter((d) => inGrpAny(d) && !isOff(d.id, draft));   // 지금 편집 화면에 보이는 것 (걷기/운전 · 지운 것 빼고)
  const nameOf = (def) => def.label + (def.kind === 'stick' ? ' 조이스틱' : def.w && !def.btn ? ' 창' : ' 버튼');
  function openEditor() {
    measureSafe();
    draft = JSON.parse(JSON.stringify(SETTINGS.touchLayout || {}));
    prevPaused = G.paused; if (G.state === 'play') G.paused = true;
    releaseLock();
    $('layoutEditor').hidden = false; $('tbtns').style.visibility = 'hidden'; $('stick').style.visibility = 'hidden'; document.body.classList.add('editing');
    $('edGlobal').value = SETTINGS.btnScale; $('edGlobalVal').textContent = Math.round(SETTINGS.btnScale * 100) + '%';
    $('edStickFixed').checked = !!SETTINGS.stickFixed;
    edSlot = clamp(SETTINGS.tslot | 0, 0, 2); renderSlots(); hideAdd();
    renderEditor(); select(null);
  }
  // 편집 화면의 버튼·창 하나: 끌면 옮기고, 끌지 않고 떼면 「삭제 · 복사」 메뉴 (다시 누르면 닫힘)
  function edItem(def) {
    const rect = !!def.w, el = document.createElement('div');
    if (rect) { el.className = 'edpanel' + (def.btn ? ' hb' : ''); el.textContent = def.label; }
    else {
      el.className = 'tbtn ed' + (def.cls ? ' ' + def.cls : '') + (def.kind === 'stick' ? ' stick' : '') + (def.cp ? ' cp' : '');
      if (def.icon) el.innerHTML = touchIcon(def.icon) + `<small class="ed-lbl">${def.label}${def.cp ? ' · 복사' : ''}</small>`; else el.textContent = def.label;   // 편집기: 그림 + 작은 이름
    }
    el.id = 'ed_' + def.id; el.dataset.id = def.id;
    styleAny(el, def, placeAny(def, draft));
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const again = menuFor === def.id; select(def.id);
      const p = placeAny(def, draft); drag = { id: def.id, dx: e.clientX - p.cx, dy: e.clientY - p.cy, pid: e.pointerId, x0: e.clientX, y0: e.clientY, mv: false, again };
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || drag.pid !== e.pointerId) return;
      if (!drag.mv) { if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < TAP_PX) return; drag.mv = true; hideMenu(); $('layoutEditor').classList.add('dragging'); }
      const W = window.innerWidth, H = window.innerHeight;
      if (rect) { const s = placeRect(def, draft).s, w = def.w * s, h = def.h * s; draft[def.id] = toLayout(clamp(e.clientX - drag.dx, SAFE.l + w / 2 + 2, W - SAFE.r - w / 2 - 2), clamp(e.clientY - drag.dy, SAFE.t + h / 2 + 2, H - SAFE.b - h / 2 - 2), s); }
      else { const cur = layoutOf(def, draft), size = def.size * (cur.s || 1) * SETTINGS.btnScale; draft[def.id] = toLayout(clamp(e.clientX - drag.dx, SAFE.l + size / 2 + 4, W - SAFE.r - size / 2 - 4), clamp(e.clientY - drag.dy, SAFE.t + size / 2 + 4, H - SAFE.b - size / 2 - 4), cur.s || 1); }
      styleAny(el, def, placeAny(def, draft)); checkOverlap();
    });
    const end = (e) => {
      const d = drag; if (!d || d.pid !== e.pointerId) return;
      drag = null; $('layoutEditor').classList.remove('dragging');
      if (e.type === 'pointerup' && !d.mv) { if (d.again) hideMenu(); else showMenu(def.id); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    return el;
  }
  function renderEditor() {
    const st = $('edStage'); st.innerHTML = ''; hideMenu();
    const gb = $('edGrp'); if (gb) gb.textContent = edGrp === 'drive' ? '걷기 버튼 배치로' : '운전 버튼 배치로';
    for (const def of shown()) st.appendChild(edItem(def));
    checkOverlap(); renderAddBtn();
  }
  function select(id) {
    sel = id;
    document.querySelectorAll('#edStage .tbtn, #edStage .edpanel').forEach((e) => e.classList.toggle('sel', e.dataset.id === id));
    const def = defOf(id);
    $('edName').textContent = def ? nameOf(def) + (def.cp ? ' (복사본)' : '') : NONE;
    $('edSize').disabled = !def; $('edResetOne').disabled = !def;
    const s = def ? (def.w ? placeRect(def, draft).s : (layoutOf(def, draft).s || 1)) : 1;
    $('edSize').min = def && def.w && !def.btn ? 0.6 : 0.5; $('edSize').max = def && def.w && !def.btn ? 1.6 : 2;
    $('edSize').value = s; $('edSizeVal').textContent = Math.round(s * 100) + '%';
  }
  // 겹침 검사: 원-원(지름 기준), 사각형-사각형, 원-사각형
  function hits(a, b) {
    if (!a.rect && !b.rect) return Math.hypot(a.cx - b.cx, a.cy - b.cy) < (a.size + b.size) / 2 * 0.92;
    if (a.rect && b.rect) return Math.abs(a.cx - b.cx) < (a.w + b.w) / 2 - 2 && Math.abs(a.cy - b.cy) < (a.h + b.h) / 2 - 2;
    const r = a.rect ? a : b, c = a.rect ? b : a, px = clamp(c.cx, r.cx - r.w / 2, r.cx + r.w / 2), py = clamp(c.cy, r.cy - r.h / 2, r.cy + r.h / 2);
    return Math.hypot(c.cx - px, c.cy - py) < c.size / 2 * 0.92;
  }
  function checkOverlap() {
    const ps = shown().map((d) => ({ d, p: placeAny(d, draft) }));
    for (const { d, p } of ps) if (d.free) { const e = $('ed_' + d.id); if (e) styleBtn(e, d, p); }   // 비켜나는 버튼: 다른 것을 끌어다 놓으면 따라 비킴
    const bad = new Set();
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (hits(ps[i].p, ps[j].p)) { bad.add(ps[i].d.id); bad.add(ps[j].d.id); }
    document.querySelectorAll('#edStage .tbtn, #edStage .edpanel').forEach((e) => e.classList.toggle('overlap', bad.has(e.dataset.id)));
    $('edWarn').textContent = bad.size ? `겹치는 항목 ${bad.size}개 — 빨간 테두리를 떼어 놓으세요` : '';
  }
  // ---------- v41.9 삭제 · 복사 · 다시 추가 ----------
  //  지울 수 없는 것: 메뉴 버튼(이 편집 화면 · 설정 · 경기 포기가 그 안에) · 알림 창
  //  꼭 필요한 기능(움직이기 · 사격 · 줍기 · 가방 · 운전)은 그 기능의 마지막 버튼을 지울 때만 한 번 더 확인
  const fnOf = (d) => d.kind || d.hold || d.tap || d.key || d.menu || d.src || d.id;
  const CORE = { stick: '조이스틱이 없으면 움직일 수 없습니다', fire: '사격 버튼이 하나도 없으면 쏠 수 없습니다', interact: '줍기 버튼이 없으면 줍기 · 타기 · 문 열기 · 부활을 못 합니다', bag: '가방 버튼이 없으면 경기 중에 가방을 못 엽니다',
    minimap: '미니맵이 없으면 경기 중에 큰 지도를 열 수 없습니다 (미니맵을 눌러 엶)',
    ArrowUp: '가속 버튼이 없으면 차가 앞으로 가지 않습니다', ArrowLeft: '왼쪽 버튼이 없으면 왼쪽으로 꺾지 못합니다', ArrowRight: '오른쪽 버튼이 없으면 오른쪽으로 꺾지 못합니다' };
  function canDel(def) {
    if (def.id === 'menu') return { why: '메뉴 버튼은 지울 수 없습니다 — 이 편집 화면 · 설정 · 경기 포기가 그 안에 있습니다' };
    if (def.id === 'toasts') return { why: '알림 메시지 창은 지울 수 없습니다 — 중요한 안내가 여기 뜹니다' };
    const fn = fnOf(def), more = allDefs().some((d) => d.id !== def.id && !isOff(d.id, draft) && fnOf(d) === fn);
    return { ok: true, warn: !more && CORE[fn] };
  }
  function canCopy(def) {
    if (def.kind === 'stick') return { why: '조이스틱은 복사할 수 없습니다 — 한 손가락으로만 움직이고, 「위치 고정」을 끄면 왼쪽 화면 어디를 눌러도 나타납니다' };
    if (def.w) return { why: def.btn ? '가방 · 메뉴 버튼은 하나만 둘 수 있습니다' : '창은 복사할 수 없습니다' };
    const src = def.src || def.id;
    if (cpKeys(draft).filter((k) => cpSrc(k) === src).length >= CP_MAX) return { why: `복사본은 버튼마다 ${CP_MAX}개까지 만들 수 있습니다` };
    return { ok: true };
  }
  // 메뉴 자리: 버튼 위 → 아래 → 오른쪽 → 왼쪽 중 화면 안에 들어가는 첫 자리 (화면 밖으로 나가지 않게 잘라 넣음)
  function placePop(m, r) {
    const W = window.innerWidth, H = window.innerHeight, mw = m.offsetWidth, mh = m.offsetHeight, cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, g = 10;
    const spots = [[cx - mw / 2, r.top - mh - g], [cx - mw / 2, r.bottom + g], [r.right + g, cy - mh / 2], [r.left - mw - g, cy - mh / 2]];
    const fits = ([x, y]) => x >= SAFE.l + 4 && y >= SAFE.t + 4 && x + mw <= W - SAFE.r - 4 && y + mh <= H - SAFE.b - 4;
    const ok = spots.find(([x, y]) => fits([clamp(x, SAFE.l + 4, W - SAFE.r - mw - 4), y])) || spots[0];
    m.style.left = clamp(ok[0], SAFE.l + 4, Math.max(SAFE.l + 4, W - SAFE.r - mw - 4)) + 'px'; m.style.top = clamp(ok[1], SAFE.t + 4, Math.max(SAFE.t + 4, H - SAFE.b - mh - 4)) + 'px';
  }
  function showMenu(id) {
    const def = defOf(id), m = $('edMenu'), el = $('ed_' + id); if (!def || !m || !el) return;
    hideAdd(); menuFor = id; armed = false;
    const d = canDel(def), c = canCopy(def), del = $('edDel');
    del.disabled = !d.ok; $('edCopy').disabled = !c.ok; del.classList.remove('armed'); del.querySelector('span').textContent = '삭제';
    $('edMenuWhy').textContent = [!d.ok && d.why, !c.ok && c.why].filter(Boolean).join(' · ');
    m.hidden = false; placePop(m, el.getBoundingClientRect());
  }
  function hideMenu() { menuFor = null; armed = false; const m = $('edMenu'); if (m) m.hidden = true; }
  function doDel() {
    const id = menuFor, def = defOf(id); if (!def) return;
    const d = canDel(def); if (!d.ok) return;
    if (d.warn && !armed) {   // 꼭 필요한 기능의 마지막 버튼: 한 번 더 눌러야 지움
      armed = true; const b = $('edDel'); b.classList.add('armed'); b.querySelector('span').textContent = '정말 삭제';
      $('edMenuWhy').textContent = d.warn + ' · 한 번 더 누르면 지웁니다'; const el = $('ed_' + id); if (el) placePop($('edMenu'), el.getBoundingClientRect()); return;
    }
    // 자동 맞춤 미니맵을 옮기지 않은 채 지우면 지금 자리 · 크기를 함께 적어 둠(af) — 옛 빌드가 이 칸을 '옮긴 자리'로 읽어도 같은 곳에 그리게 · 되살리면 다시 자동 맞춤
    if (def.cp) delete draft[id]; else if (def.fit && !draft[id]) { const p = placeRect(def, draft); draft[id] = Object.assign(toLayout(p.cx, p.cy, p.s), { off: 1, af: 1 }); } else draft[id] = Object.assign({}, draft[id], { off: 1 });
    renderEditor(); select(null);
    $('edName').textContent = def.cp ? `${def.label} 복사본을 지웠습니다` : `${nameOf(def)}을 지웠습니다 · 「추가」로 되살림`;
  }
  function doCopy() {
    const def = defOf(menuFor); if (!def || !canCopy(def).ok) return;
    const src = def.src || def.id; let n = 1; while (draft[src + '_c' + n]) n++;
    const k = src + '_c' + n, s = layoutOf(def, draft).s || 1, p = place(def, draft), W = window.innerWidth, H = window.innerHeight, g = p.size * 1.15;
    const others = shown().map((d) => placeAny(d, draft));
    const at = (x, y) => ({ cx: clamp(x, SAFE.l + p.size / 2 + 4, W - SAFE.r - p.size / 2 - 4), cy: clamp(y, SAFE.t + p.size / 2 + 4, H - SAFE.b - p.size / 2 - 4), size: p.size });
    // 놓을 자리: 화면 반대쪽(좌우 대칭 — 예: 왼쪽에도 사격) → 그 위아래·옆 → 원래 버튼 옆 → 다 차 있으면 화면을 촘촘히 훑어 반대쪽 자리에서 가장 가까운 빈자리
    //  (그래도 없으면 반대쪽에 — 빨간 테두리로 알려 줌)
    const free = (q) => !others.some((o) => hits(q, o)), mx = W - p.cx;
    const spots = [[mx, p.cy], [mx, p.cy - g], [mx, p.cy + g], [mx + (mx < W / 2 ? g : -g), p.cy], [p.cx - g, p.cy], [p.cx, p.cy - g], [p.cx + g, p.cy], [p.cx, p.cy + g]];
    let q = spots.map(([x, y]) => at(x, y)).find(free);
    if (!q) q = nearFree(p.size, others, mx, p.cy) || at(mx, p.cy);
    draft[k] = toLayout(q.cx, q.cy, s);
    renderEditor(); select(k);
    $('edName').textContent = `${def.label} 복사본 — 끌어서 옮기세요`;
  }
  // 「추가」: 지운 버튼·창 목록 (지금 편집 중인 걷기/운전 쪽) — 누르면 지우기 전 자리로 돌아옴
  const offList = () => allDefs().filter((d) => inGrpAny(d) && isOff(d.id, draft));
  function renderAddBtn() { const b = $('edAdd'); if (!b) return; const n = offList().length; b.querySelector('span').textContent = n ? `추가 (${n})` : '추가'; b.classList.toggle('has', !!n); }
  function showAdd() {
    const pop = $('edAddPop'), list = offList(); hideMenu(); pop.innerHTML = '';
    if (!list.length) pop.insertAdjacentHTML('beforeend', '<p class="ed-none">지운 버튼이 없습니다 · 버튼을 눌러 「복사」하면 같은 버튼이 하나 더 생깁니다</p>');
    for (const def of list) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ed-chip'; b.dataset.id = def.id; const ic = def.icon || (def.id === 'bag' ? 'bag' : '');
      b.innerHTML = (ic ? touchIcon(ic) : '') + `<span>${def.label}</span>`;
      b.addEventListener('click', () => restore(def.id));
      pop.appendChild(b);
    }
    pop.hidden = false; placePop(pop, $('edAdd').getBoundingClientRect());
  }
  function hideAdd() { const p = $('edAddPop'); if (p) p.hidden = true; }
  function restore(id) {
    const o = Object.assign({}, draft[id]); delete o.off;
    if (Object.keys(o).length && !o.af) draft[id] = o; else delete draft[id];
    hideAdd(); renderEditor(); select(id);
    const def = defOf(id); if (def) $('edName').textContent = `${nameOf(def)}을 다시 놓았습니다`;
  }
  function setupEditor() {
    $('edSize').addEventListener('input', (e) => {
      if (!sel) return; hideMenu(); const def = defOf(sel), v = parseFloat(e.target.value);
      const p = placeAny(def, draft); draft[sel] = toLayout(p.cx, p.cy, v);
      $('edSizeVal').textContent = Math.round(v * 100) + '%';
      styleAny($('ed_' + sel), def, placeAny(def, draft)); checkOverlap();
    });
    $('edGlobal').addEventListener('input', (e) => { SETTINGS.btnScale = parseFloat(e.target.value); $('edGlobalVal').textContent = Math.round(SETTINGS.btnScale * 100) + '%'; renderEditor(); select(sel); });
    // 선택 초기화: 원래 버튼은 처음 자리·크기로 · 복사본은 크기만 (자리를 비워 두면 복사본이 사라지므로)
    $('edResetOne').addEventListener('click', () => { if (!sel) return; const def = defOf(sel); if (def && def.cp) { const p = place(def, draft); draft[sel] = toLayout(p.cx, p.cy, 1); } else delete draft[sel]; renderEditor(); select(sel); });
    $('edResetAll').addEventListener('click', () => { draft = {}; SETTINGS.btnScale = 1; $('edGlobal').value = 1; $('edGlobalVal').textContent = '100%'; renderEditor(); select(null); $('edName').textContent = '처음 배치로 — 지운 버튼은 다시 나오고 복사본은 없어집니다'; });
    $('edCancel').addEventListener('click', () => closeEditor(false));
    const gb = $('edGrp'); if (gb) gb.addEventListener('click', () => { edGrp = edGrp === 'drive' ? 'foot' : 'drive'; renderEditor(); select(null); });
    $('edSave').addEventListener('click', () => closeEditor(true));
    $('edStage').addEventListener('pointerdown', (e) => { if (e.target.id === 'edStage') select(null); });
    // v41.9 삭제 · 복사 메뉴 · 추가 목록
    $('edDel').insertAdjacentHTML('afterbegin', touchIcon('trash')); $('edCopy').insertAdjacentHTML('afterbegin', touchIcon('copy')); $('edAdd').insertAdjacentHTML('afterbegin', touchIcon('plus'));
    $('edDel').addEventListener('click', doDel); $('edCopy').addEventListener('click', doCopy);
    $('edAdd').addEventListener('click', () => { if ($('edAddPop').hidden) showAdd(); else hideAdd(); });
    // 다른 곳을 누르면 메뉴 · 목록을 닫음 (메뉴를 띄운 그 버튼을 다시 누르는 것은 그 버튼이 닫음)
    $('layoutEditor').addEventListener('pointerdown', (e) => {
      const t = e.target, it = t.closest && t.closest('#edStage [data-id]');
      if (!t.closest('#edMenu') && !(it && it.dataset.id === menuFor)) hideMenu();
      if (!t.closest('#edAddPop') && !t.closest('#edAdd')) hideAdd();
    }, true);
  }
  function closeEditor(save) {
    hideMenu(); hideAdd();
    if (save) { SETTINGS.touchLayout = draft; SETTINGS.stickFixed = $('edStickFixed').checked; saveSlot(edSlot, draft, SETTINGS.btnScale, SETTINGS.stickFixed); saveSettings(); HUD.toast(`버튼 배치를 ${edSlot + 1}번 칸에 저장했습니다 · 로그인하면 다른 기기에서도 그대로`, 'ok'); }
    else { const st = store.get('settings', {}); SETTINGS.btnScale = st.btnScale !== undefined ? st.btnScale : 1; }
    $('layoutEditor').hidden = true; $('tbtns').style.visibility = ''; $('stick').style.visibility = ''; document.body.classList.remove('editing'); G.paused = prevPaused && G.state === 'play' && !$('pausePanel').hidden;
    apply(); if (G.applySettings) G.applySettings('btnScale');
    if (!$('settingsPanel').hidden) SetUI.render();   // v29.2 설정 창에서 열었으면 스틱 고정·버튼 크기를 다시
  }
  return { setup, apply, openEditor, setupEditor, resetToggles, place, placeRect, setIcon, dragLook, icon: touchIcon, slotHas, useSlot };
})();
function setupTouch() { Touch.setup(); Touch.setupEditor(); }
