// ============================================================
// 10_lobbies.js — 로비 화면 (v30)
//  · LOBBIES: 로비 화면 목록 — 보급 기지·새해 해돋이 언덕(10_lobbies_ny.js)은 모두가 가짐 · 크리스마스 기지는 v46 전에 접속한 사람만(한정) · 나머지는 로비 상자(뽑기)·배틀패스에서 · 개발자 실험실은 개발자·부개발자만
//    (개발자·부개발자 계정은 모든 로비를 가진다 — 다른 꾸미기와 같게)
//  · 고르기: 설정 › 로비 화면 (SETTINGS.lobby — 서버 설정과 함께 저장). 고르지 않았으면 새해(12/31~1/31)엔 새해 해돋이 언덕, 겨울(11/15~2/15)엔 크리스마스(가진 사람), 그 밖엔 보급 기지
//  · 파티: 파티원은 방장이 고른 로비로 바뀐다 (방장 memberInfo.lb — 10_social.js) · 파티에서 나오면 내 로비로 · 방장 로비를 이 빌드가 모르면 내 로비
//  · 장면: LOBBY_FX[id](sc, ctx) → { root, update(dt, t), env, ground, hideBase, hidePad, pad, pale }
//      root: 이 로비에만 있는 것 (장면에 붙이지 않고 돌려줌 — 붙이고 떼는 것은 Lobby.syncTheme) · 처음 고를 때 한 번 만들고, 다시 고르면 그대로 다시 붙임
//      env: 하늘·안개·빛 (TIMES 칸을 덮어씀 — top·hor·fog·sun·sunI·hemiS·hemiG·hemiI·dir · near·far = 안개 거리 · tint: [색, 비율] = 안개를 그 색 쪽으로)
//      ground: 땅 색 · hideBase: 기본 소품(상자·컨테이너·차량·철조망·숲)을 숨김 · hidePad / pad: 가운데 받침 숨김 / 색 · pale: 밝은 땅(파티 연출이 더하기 빛 대신 보통 섞기)
//    ctx: { ground, base, pad, trees, posts, mesh(geo, mat, x, y, z, ry), glowTex() }
//  · 그림: LOBBY_PIC[id](c, w, h) — 설정 카드·상점 결과의 2D 그림 (캔버스에 한 번 그려 dataURL 로 둠)
// ============================================================
// rar: RARITY 등급 (색·이름) · free: 처음부터 · box: 그 상자에서 · pass: 배틀패스 시즌 · dev: 개발자 전용 · src: 얻는 곳 설명
const LOBBIES = {
  newyear: { name: '새해 해돋이 언덕', rar: 0, free: 1, src: '새해 기념 · 모두에게', desc: '바다 위 첫 해 · 종각 · 청사초롱 · 방패연 · 소원등 · 붉은 양' },
  xmas: { name: '크리스마스 기지', rar: 8, src: '2026 크리스마스 한정 · 새해 업데이트 전에 접속한 사람만', lim: '2026', desc: '성탄 저녁 하늘 · 빛나는 큰 트리 · 전구 줄 · 통나무집 · 눈사람 · 내리는 눈' },
  base: { name: '보급 기지', rar: 0, free: 1, src: '기본 로비', desc: '컨테이너·차량·철조망이 있는 처음 로비' },
  afterglow: { name: '잔광 언덕', rar: 4, pass: 2, src: '배틀패스 시즌 2 · 15단계 (무료)', desc: '' },
  sakura: { name: '꽃잎 정원', rar: 3, box: 'lobby', src: '로비 상자', desc: '' },
  neon: { name: '네온 옥상', rar: 4, box: 'lobby', src: '로비 상자', desc: '' },
  aurora: { name: '오로라 빙원', rar: 4, box: 'lobby', src: '로비 상자', desc: '' },
  volcano: { name: '용암 요새', rar: 5, box: 'lobby', src: '로비 상자', desc: '' },
  dev: { name: '개발자 실험실', rar: 7, dev: 1, src: '개발자 전용', desc: '' },
};
const BP_LOBBY = { lv: 15, id: 'afterglow' };   // 배틀패스 시즌 2 무료 15단계 (10_eco.js bpReward)
const LOBBY_FX = {}, LOBBY_PIC = {};

const LobbyTheme = (() => {
  const staff = () => typeof Dev !== 'undefined' && Dev.is();
  const owns = (id) => { const L = Object.prototype.hasOwnProperty.call(LOBBIES, id) ? LOBBIES[id] : null; if (!L) return false; if (L.free) return true; if (L.dev) return staff(); return staff() || (STATS.lobbies || []).includes(id); };
  const def = () => (NY.on() && own(LOBBY_FX, 'newyear') ? 'newyear' : WINTER.on() && owns('xmas') ? 'xmas' : 'base');   // v46 새해에는 새해 로비
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const ok = (v) => typeof v === 'string' && own(LOBBIES, v) && own(LOBBY_FX, v);   // 'constructor' 같은 이름을 받아들이지 않게
  const mine = () => { const v = SETTINGS.lobby; return ok(v) && owns(v) ? v : def(); };
  // 파티원: 방장이 알려 준 로비 (그 로비를 가지지 않았어도 — 방장의 로비를 함께 봄)
  function leaderLb() {
    if (typeof Party === 'undefined' || !Party.state || Party.isLeader()) return null;
    const P = Party.state, L = (P.members || []).find((m) => m && m.uid === P.leader);
    return L && ok(L.lb) ? L.lb : null;
  }
  const current = () => leaderLb() || mine();
  function set(id) { if (!ok(id) || !owns(id)) return false; SETTINGS.lobby = id; saveSettings(); if (Lobby.syncTheme) Lobby.syncTheme(); return true; }
  // 카드 그림 (없으면 등급 색 그라데이션)
  const ARTS = {};
  function art(id, w = 240, h = 135) {
    const key = id + ':' + w + 'x' + h; if (ARTS[key]) return ARTS[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    try { if (LOBBY_PIC[id]) LOBBY_PIC[id](g, w, h); else { const gr = g.createLinearGradient(0, 0, 0, h), rc = (RARITY[(LOBBIES[id] || {}).rar] || RARITY[0]).color; gr.addColorStop(0, '#1a1f2a'); gr.addColorStop(1, rc); g.fillStyle = gr; g.fillRect(0, 0, w, h); } } catch (e) { console.warn('로비 그림', id, e); }
    return (ARTS[key] = c.toDataURL('image/png'));
  }
  const sub = (id) => { const L = LOBBIES[id]; return L ? '로비 화면' + (L.desc ? ' · ' + L.desc : '') : ''; };
  return { owns, mine, current, leaderLb, set, art, sub, def, list: () => Object.keys(LOBBIES).filter((id) => LOBBY_FX[id]) };
})();

// 그림 도구: 하늘 그라데이션 · 별 · 언덕 (카드 그림 공통)
const LobbyArt = {
  sky(c, w, h, stops) { const g = c.createLinearGradient(0, 0, 0, h); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(0, 0, w, h); },
  stars(c, w, h, n, seed = 7, maxY = 0.6) { const R = mulberry32(seed); c.fillStyle = '#fff'; for (let i = 0; i < n; i++) { c.globalAlpha = 0.3 + R() * 0.7; const s = R() < 0.1 ? 1.6 : 0.9; c.fillRect(R() * w, R() * h * maxY, s, s); } c.globalAlpha = 1; },
  hill(c, w, h, y, amp, col, seed = 3) { const R = mulberry32(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += w / 12) c.lineTo(x, y + Math.sin(x / w * 6 + R() * 2) * amp - R() * amp); c.lineTo(w, h); c.fill(); },
  glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); },
  // 가운데 받침 + 서 있는 사람 실루엣 (어느 로비인지 한눈에 — 캐릭터 자리)
  // 3D 빛 번짐 텍스처 (흰 원 — 스프라이트·점 재질에 색을 곱해 씀, 하나를 같이 씀)
  glowTex() { if (this._gt) return this._gt; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return (this._gt = new THREE.CanvasTexture(c)); },
  figure(c, w, h, col = 'rgba(10,12,16,0.85)') { const x = w * 0.5, y = h * 0.86; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(x, y, w * 0.11, h * 0.035, 0, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(x, y - h * 0.36, h * 0.045, 0, TAU); c.fill(); c.fillRect(x - h * 0.05, y - h * 0.31, h * 0.1, h * 0.17); c.fillRect(x - h * 0.045, y - h * 0.15, h * 0.035, h * 0.15); c.fillRect(x + h * 0.01, y - h * 0.15, h * 0.035, h * 0.15); },
};

// ---------- 기본 로비 2종 ----------
// 보급 기지: 기본 소품만 (11_game.js Lobby.init 이 만든 그대로)
LOBBY_FX.base = () => ({ root: new THREE.Group() });
// 크리스마스 기지: 눈 덮인 기지 (10_winter.js) — 차갑고 뿌연 공기
LOBBY_FX.xmas = (sc, o) => { const W = WinterLobby.build(sc, o); sc.remove(W.root); return { root: W.root, bake: W.keep, update: W.update, ground: 0xe1e9ef, env: W.env || { tint: [WINTER.fog, 0.45] }, pad: 0x6e1820, pale: true }; };
LOBBY_PIC.base = (c, w, h) => {
  const A = LobbyArt; A.sky(c, w, h, ['#4f86c6', '#a9c3d6', '#cfdde4']); A.hill(c, w, h, h * 0.55, 6, '#3a5236', 5);
  c.fillStyle = '#a8452f'; c.fillRect(w * 0.7, h * 0.5, w * 0.22, h * 0.17); c.fillStyle = '#2f6a8a'; c.fillRect(w * 0.06, h * 0.52, w * 0.2, h * 0.16);
  c.fillStyle = '#5b5a48'; c.fillRect(0, h * 0.68, w, h); c.strokeStyle = '#777'; c.lineWidth = 1.5; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(i * w / 8, h * 0.56); c.lineTo(i * w / 8, h * 0.7); c.stroke(); }
  c.fillStyle = '#4d5a3a'; c.fillRect(w * 0.22, h * 0.7, w * 0.1, h * 0.07); c.fillStyle = '#a89670'; c.fillRect(w * 0.64, h * 0.72, w * 0.14, h * 0.05);
  A.figure(c, w, h);
};
LOBBY_PIC.xmas = (c, w, h) => {
  const A = LobbyArt; A.sky(c, w, h, ['#5a7fa8', '#b8c9d8', '#e6edf2']); A.hill(c, w, h, h * 0.6, 5, '#e1e9ef', 9);
  // 트리 + 별 + 전구
  const tx = w * 0.76, ty = h * 0.78; c.fillStyle = '#1d4a2e'; for (let i = 0; i < 4; i++) { const r = w * (0.1 - i * 0.02), y = ty - i * h * 0.12; c.beginPath(); c.moveTo(tx - r, y); c.lineTo(tx + r, y); c.lineTo(tx, y - h * 0.2); c.fill(); }
  A.glow(c, tx, ty - h * 0.56, h * 0.12, 'rgba(255,224,138,0.9)'); c.fillStyle = '#ffd65a'; c.beginPath(); c.arc(tx, ty - h * 0.56, 3, 0, TAU); c.fill();
  const B = ['#ff3a3a', '#ffc93a', '#3aff7a', '#3aa8ff']; for (let i = 0; i < 14; i++) { c.fillStyle = B[i % 4]; c.beginPath(); c.arc(tx + Math.sin(i * 1.7) * w * 0.07 * (1 - i / 16), ty - i * h * 0.035, 1.6, 0, TAU); c.fill(); }
  // 눈사람
  c.fillStyle = '#f2f6f9'; for (const [y, r] of [[0.8, 0.07], [0.69, 0.05], [0.61, 0.035]]) { c.beginPath(); c.arc(w * 0.2, h * y, h * r, 0, TAU); c.fill(); }
  c.fillStyle = '#c8202e'; c.fillRect(w * 0.2 - h * 0.05, h * 0.645, h * 0.1, h * 0.018);
  // 눈송이
  const R = mulberry32(11); c.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { c.globalAlpha = 0.5 + R() * 0.5; c.beginPath(); c.arc(R() * w, R() * h, R() * 1.4 + 0.4, 0, TAU); c.fill(); } c.globalAlpha = 1;
  A.figure(c, w, h);
};
