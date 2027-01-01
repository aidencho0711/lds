// ============================================================
// 00_core.js — 공통 유틸, 난수/노이즈, 설정·통계 저장, 상수
// ============================================================
'use strict';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
const rndi = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const now = () => performance.now() / 1000;

function mulberry32(a) {
  const f = function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.fork = () => mulberry32(a);   // 지금 상태에서 갈라진 복제본: 같은 수열을 이어 내지만 원래 난수는 소비하지 않는다 (02_world.js 풀)
  return f;
}

function angleDiff(a, b) { // b - a 를 [-PI, PI]로
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function dist2D(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }
function fmtTime(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function weightedPick(table, r = Math.random) { // [[value, weight], ...]
  let tot = 0; for (const e of table) tot += e[1];
  let x = r() * tot;
  for (const e of table) { x -= e[1]; if (x <= 0) return e[0]; }
  return table[table.length - 1][0];
}

// 2D value noise (seeded)
function makeNoise(rng) {
  const perm = new Uint16Array(512), val = new Float32Array(256);
  const p = []; for (let i = 0; i < 256; i++) { p.push(i); val[i] = rng() * 2 - 1; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const X = xi & 255, Y = yi & 255;
    const a = val[perm[X + perm[Y]]], b = val[perm[X + 1 + perm[Y]]];
    const c = val[perm[X + perm[Y + 1]]], d = val[perm[X + 1 + perm[Y + 1]]];
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  };
}
function fbm(n, x, y, oct = 4, lac = 2, gain = 0.5) {
  let s = 0, a = 1, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { s += n(x * f, y * f) * a; norm += a; a *= gain; f *= lac; }
  return s / norm;
}

// ---------- 맵 상수 ----------
// 맵 반경/크기는 경기마다 setMapSize()로 바뀐다 (기본 700m 섬, 대형 8km)
let HALF = 350;
let SIZE = HALF * 2;
// 공간 격자의 빈 칸은 하나의 공유 배열을 가리킨다 → 대형 맵에서 수백만 개의 빈 배열 생성을 피함
const EMPTY_LIST = Object.freeze([]);
function gridPush(arr, k, v) { let l = arr[k]; if (l === EMPTY_LIST) l = arr[k] = []; l.push(v); }
const WATER_Y = 0;
const GRAVITY = 20;
const STEP_H = 0.6;          // 올라설 수 있는 턱 높이
const CHAR_R = 0.34;         // 캐릭터 충돌 반경

// ---------- 저장소 (실패해도 게임은 동작) ----------
// 주소 끝에 ?slot=2 를 붙이면 같은 브라우저에서 저장소·로그인을 따로 쓴다 (한 컴퓨터에서 계정 두 개로 파티 시험용)
const STORE_SLOT = (() => { try { return (new URLSearchParams(location.search).get('slot') || '').replace(/[^0-9]/g, '').slice(0, 2); } catch (e) { return ''; } })();
// 데모 빌드(00_channel.js LD_DEMO)는 'lastdrop-demo.' — 같은 사이트(/demo/)의 운영 판 저장소 · 로그인과 섞이지 않게
const STORE_PREFIX = 'lastdrop' + (LD_DEMO ? '-demo' : '') + STORE_SLOT + '.';
const store = {
  get(k, d) { try { const v = localStorage.getItem(STORE_PREFIX + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(STORE_PREFIX + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};

const IS_TOUCH = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;

const DEFAULT_SETTINGS = {
  quality: IS_TOUCH ? 'low' : 'medium',
  shadows: IS_TOUCH ? 'off' : 'low',
  lookSens: 1.0, aimSens: 0.65, touchSens: 1.0,
  sfx: 0.8, music: 0.35,
  view: 'tpp', difficulty: 'normal', bots: 24,
  btnScale: 1.0, hudOpacity: 0.95, hudScale: 1.0,
  mode: 'classic', map: 'kalden', time: 'day', look: null, lobby: null, body: null, vlook: null, vrand: null, vpaint: null, dcar: 'sedan', plook: null, glook: null, gshow: null, lveh: null,
  sens_iron: 1, sens_reddot: 1, sens_holo: 1, sens_x2: 1, sens_x3: 1, sens_x4: 1, sens_x6: 1, sens_x8: 1,
  touchLayout: {}, stickFixed: false, tslot: 0, tslots: [null, null, null], queue: 'normal', squad: 'solo', game: 'br',
  fps: 0, showFps: false,   // v20: 프레임 제한(30·60·120, 0 = 제한 없음 — 화면 주사율까지) · FPS 표시
  online: true,             // v21: 온라인 매칭 (출격 옆 버튼, 기본 켬) — 끄면 AI 와 바로 시작 (10_mm.js)
  darena: 'random',         // v37 차량 난투 경기장 (무작위 · 크래시 볼 · 용암 채석장 · 빙판 호수)
  arena: 'random',          // v22: 데스매치·대결 아레나 (무작위 · 컨테이너 야드 · 녹슨 공장 · 모래 사원 · 골목 마을)
  watchOk: true,            // v22: 친구가 내 경기를 관전할 수 있음 (10_watch.js · 설정 '친구 · 관전')
  autoPick: true,           // v22: 자동 줍기 (09_player.js autoPickup)
  invSort: 'kind',          // v45 배낭 목록 순서: kind 종류 · new 최근에 주운 것 먼저
  autoAtt: true,            // v45: 부착물 자동 장착 (05_items.js autoFit — 주운 것 중 더 좋은 것을 바로 단다)
  autoDoor: true,           // v33.3: 문 자동 열기 (08_doors.js — 가까이 가면 열림)
  autoPerf: true,           // v34.1: 자동 성능 조절 (10_perf.js — 경기 중 프레임이 모자라면 해상도·먼 경치를 낮춤 · 이 기기에만)
  healChain: true,          // v33.3: 붕대 이어 쓰기 (09_player.js — 2개 이상 · 체력 75% 이하면 계속)
  // v29.2 설정 개편 (10_settings.js): 렌더링 해상도 배율 · 시야각(3인칭 기준, 1인칭 +6°) · 상하 반전 · 전체 음량 · 조준점 색·크기 · 매칭 진동
  resScale: 1, fov: 72, invertY: false, vol: 1, chColor: '#ffffff', chScale: 1, vibrate: true,
  // v36.2 조준점 꾸미기 (10_hud_xhair.js): 모양 · 가운데 점 색 · 두께 · 간격 · 테두리 · 불투명도 · 벌어짐
  chShape: 'crossdot', chDotCol: 'auto', chThick: 2, chGap: 4, chOutline: 'shadow', chAlpha: 0.92, chDyn: true,
};
let SETTINGS = Object.assign({}, DEFAULT_SETTINGS, store.get('settings', {}));
delete SETTINGS.outfit;   // v14: 옛 복장 번호는 창고 장착 정보(look)로 대체
// 로그인 상태면 저장할 때마다 서버 동기화 예약 (10_cloud.js가 연결)
let onDataSaved = null;
const dataSaved = (what) => { if (onDataSaved) try { onDataSaved(what); } catch (e) { console.warn(e); } };
function saveSettings() { store.set('settings', SETTINGS); dataSaved('settings'); }
// 기기마다 다른 설정(화면 품질·버튼 배치 등)은 서버에 올리지 않는다
// v33.3 터치 버튼 배치(touchLayout · btnScale · stickFixed)와 배치 칸 1·2·3(tslots · tslot)은 계정에 저장 — 기기를 바꿔도 그대로 (10_touch.js)
const DEVICE_SETTINGS = ['quality', 'shadows', 'hudScale', 'hudOpacity', 'touchSens', 'fps', 'showFps', 'resScale', 'fov', 'autoPerf'];
// 렌더링 해상도 = 품질 단계의 배율 × 설정의 렌더링 해상도 (화면 화소 밀도를 넘지 않게)
//  v34.1 경기 중에는 자동 성능 조절(10_perf.js)의 배율 PERF.rs 도 곱한다 (rs 해상도 · vf 안개 끝 · on 경기 화면에 적용 중)
//  v44.1 로비에서는 lrs (로비 배율) · half = 로비 3D 를 한 프레임 걸러 그림
const PERF = { on: false, lv: 0, rs: 1, vf: 1, lrs: 1, half: false };
const renderPR = () => clamp(QUALITY[SETTINGS.quality].pr * (SETTINGS.resScale || 1) * (PERF.on ? PERF.rs : PERF.lrs), 0.3, Math.max(1, window.devicePixelRatio || 1));

let STATS = Object.assign({ matches: 0, wins: 0, kills: 0, xp: 0, best: 99, recent: [] }, store.get('stats', {}));
// v46 새해 업데이트 전에 이 기기로 접속한 적이 있는가 (크리스마스 로비 — 10_lobbies_ny.js NYGate) · 아무것도 저장하기 전에 한 번 보고 적어 둠
const DEV_OLD = (() => { let m = store.get('ny27', null); if (!m) { m = ['stats', 'settings', 'account', 'guestBackup'].some((k) => store.get(k, null)) ? 'old' : 'new'; store.set('ny27', m); } return m === 'old'; })();
// 데스매치 전적은 배틀로얄 전적(경기·우승·처치)과 따로 센다 — 경험치만 공유
const DM_STATS0 = { matches: 0, wins: 0, kills: 0, deaths: 0 };
if (!STATS.dm) STATS.dm = Object.assign({}, DM_STATS0);
function saveStats() { const ok = store.set('stats', STATS); dataSaved('stats'); return ok; }
function levelFromXp(xp) {
  let lv = 1, need = 250, x = xp;
  while (x >= need) { x -= need; lv++; need = Math.round(need * 1.15); }
  return { lv, cur: x, need };
}

// 그래픽 품질은 기기마다 다른 설정이라 맵에 손대지 않는다 — 나무·덤불 수는 여기 없음: 나무는 충돌 상자이고, 수가 바뀌면 생성 난수 순서가 밀려 바위·리콜 타워
//  자리까지 달라졌다 (같이 하기에서 폰(낮음)과 PC(중간)의 엄폐물이 달랐음). 맵은 모든 품질에서 예전 '중간'과 같고, 품질은 풀(충돌 없음·갈라진 난수)·시야·해상도만 바꾼다 (02_world.js)
// botDraw: 캐릭터를 그리는 거리 — v23 모든 품질에서 봇이 보고 쏘는 거리(익스트림 200m) + 10% 이상 (낮음 160 → 220m · 11_game.js charView 가 BOT_SEE 로 한 번 더 지킴, 배율 조준경으로 볼 때는 더 멀리)
const QUALITY = {
  low:    { pr: 0.8, grass: 0,    far: 260, near: 60,  botDraw: 220, fine: 85 },
  medium: { pr: 1.0, grass: 1600, far: 380, near: 90,  botDraw: 230, fine: 125 },
  high:   { pr: Math.min(window.devicePixelRatio || 1, 1.75), grass: 4000, far: 520, near: 120, botDraw: 320, fine: 190 },
  // v20 엑스트라: '높음'보다 선명(해상도 배율 최대 2)·멀리(시야 640m, 봇 420m)·풀 많이, 정밀 캐릭터·캐릭터 그림자를 더 멀리(lod·shadow)
  extra:  { pr: Math.min(window.devicePixelRatio || 1, 2), grass: 6500, far: 640, near: 150, botDraw: 420, fine: 260, lod: 70, shadow: 90 },
};
// 그림자 지도 해상도 · 'ultra'(최고 4096)는 그림자 범위도 넓힌다(SHADOW_HALF)
const SHADOW_SIZE = { off: 0, low: 1024, high: 2048, ultra: 4096 };
const SHADOW_HALF = (size) => (size >= 4096 ? 80 : 55);

const MAPS = {
  // v32 칼덴 섬 개편: 1×1km (빠른 경기용) · 아이언리지와 합침 (02_world_kd.js) · 문(총으로 부숨)·마당 울타리(차로 부숨)
  kalden: { name: '칼덴 섬', seed: 3201, desc: '1×1km · 눈 덮인 이글피크 산맥 · 거울 호수에서 바다로 흐르는 강 · 고원 위 군사기지 · 해안 절벽과 모래사장', mountain: 32, lakes: 1, v2: 'kalden', half: 500, hfRes: 2.5,
    veh: 22, horses: 3, gold: 12, doors: true, fences: true,
    plane: { L: 680, speed: 46, alt: 320, off: 160 }, zone0: 470, zoneOff: 120,
    zone: [{ wait: 100, shrink: 60, r: 290, dps: 0.8 }, { wait: 70, shrink: 45, r: 170, dps: 1.6 }, { wait: 55, shrink: 38, r: 95, dps: 3 }, { wait: 45, shrink: 32, r: 48, dps: 5 },
      { wait: 32, shrink: 26, r: 20, dps: 8 }, { wait: 22, shrink: 25, r: 8, dps: 12 }] },
  // 대형 맵: 8km x 8km. 높이맵 4m 간격, 지형 스트리밍, 최대 봇 99
  //  v2: 새 생성기(02_world_v2.js) — 꺾은선 산맥·A* 도로·길가 마을·특수 지역. veh/horses/gold: 차량·말·골드 주머니 수
  norden: { name: '노르덴 (8km)', seed: 40417, desc: '8×8km 대륙형 섬 · 산맥 3줄 · 도시 3 · 특수 지역 9 · 길가 마을 46 · 주유소 8', mountain: 70, big: true, v2: 'norden', half: 4000, hfRes: 4, maxBots: 99, wait0Min: 230,
    veh: 170, horses: 34, gold: 48,
    plane: { L: 5200, speed: 120, alt: 460, off: 1600 }, zone0: 3900, zoneOff: 500,
    zone: [{ wait: 270, shrink: 270, r: 2300, dps: 0.4 }, { wait: 150, shrink: 150, r: 1300, dps: 1.0 }, { wait: 120, shrink: 110, r: 700, dps: 2 }, { wait: 90, shrink: 80, r: 350, dps: 3.5 },
      { wait: 70, shrink: 60, r: 170, dps: 6 }, { wait: 50, shrink: 45, r: 80, dps: 9 }, { wait: 35, shrink: 35, r: 30, dps: 13 }, { wait: 25, shrink: 30, r: 10, dps: 16 }] },
  // 4km 열대 정글 섬: 두 갈래 강으로 땅이 셋으로 나뉨. 빽빽한 숲 · 자기장이 8km 맵보다 빨리 줄어든다
  kinaru: { name: '키나루 (4km)', seed: 72091, desc: '4×4km 열대 정글 섬 · 중앙 훈련기지 · 두 갈래 강 · 사원 유적 · 계단논 · 수상 마을', big: true, v2: 'jungle', half: 2000, hfRes: 2.5, maxBots: 74, wait0Min: 150,
    veh: 64, horses: 8, gold: 24, fog: { color: 0x9db8b4, near: 0.12, far: 0.8 },
    plane: { L: 2700, speed: 95, alt: 400, off: 800 }, zone0: 1950, zoneOff: 260,
    zone: [{ wait: 200, shrink: 200, r: 1150, dps: 0.5 }, { wait: 120, shrink: 110, r: 650, dps: 1.2 }, { wait: 100, shrink: 85, r: 350, dps: 2.5 }, { wait: 75, shrink: 60, r: 180, dps: 4 },
      { wait: 55, shrink: 45, r: 90, dps: 7 }, { wait: 40, shrink: 35, r: 40, dps: 10 }, { wait: 30, shrink: 30, r: 15, dps: 14 }, { wait: 20, shrink: 25, r: 5, dps: 16 }] },
  // v22 크리스마스 섬: 1.5×1.5km 눈 덮인 섬 (02_world_xmas.js). 높이맵 3m · 지형 스트리밍(지형 300m · 물체 250m 구역) · 경기 중 눈이 내림
  xmas: { name: '크리스마스 섬', seed: 122524, desc: '1.5×1.5km 눈 덮인 섬 · 북극성 광장 큰 트리 · 산타 공방 · 얼어붙은 호수 · 스키 산장 · 크리스마스 마을', big: true, v2: 'xmas', half: 750, hfRes: 3, tch: 5, ch: 6, snow: true,
    veh: 30, horses: 6, gold: 16, wait0Min: 100, fog: { color: 0xdfe8f2, near: 0.2, far: 0.95 },
    plane: { L: 1000, speed: 62, alt: 330, off: 300 }, zone0: 700, zoneOff: 120,
    zone: [{ wait: 130, shrink: 120, r: 420, dps: 0.5 }, { wait: 90, shrink: 80, r: 240, dps: 1.2 }, { wait: 75, shrink: 60, r: 130, dps: 2.4 }, { wait: 60, shrink: 45, r: 65, dps: 4 },
      { wait: 45, shrink: 35, r: 30, dps: 7 }, { wait: 35, shrink: 30, r: 12, dps: 10 }, { wait: 25, shrink: 25, r: 4, dps: 14 }] },
  // 훈련장: 봇·자기장 없는 평지. 로비의 '훈련장' 버튼으로만 들어간다 (맵 선택 목록에는 없음)
  training: { name: '훈련장', seed: 2468, desc: '사격장·더미·차량·장애물 코스', training: true, half: 320, mountain: 0 },
  // 데스매치 전용: 72×72m 컨테이너 야드 (팀 데스매치·웨폰 데스매치 공용, 맵 선택 목록에는 없음)
  arena: { name: '컨테이너 야드', seed: 7123, desc: '72×72m · 2층 전망대 · 컨테이너 · 창고', arena: true, half: 100, mountain: 0 },
  // v22 데스매치·대결 아레나 3곳 추가 (02_world_arena.js) — 모두 72×72m · 가운데 기준 180° 회전 대칭 · layout = 짓는 함수
  factory: { name: '녹슨 공장', seed: 7351, desc: '72×72m · 지붕 덮인 작업장 · 2층 사무동 · 저장 탱크 · 지게차', arena: true, half: 100, mountain: 0, layout: 'factory' },
  ruins:   { name: '모래 사원', seed: 7489, desc: '72×72m · 2단 제단(계단 4곳) · 기둥 회랑 · 폐허 집 · 야자나무', arena: true, half: 100, mountain: 0, layout: 'ruins' },
  town:    { name: '골목 마을', seed: 7607, desc: '72×72m · 분수 광장 · 발코니 2층집 · 시장 가판대 · 골목', arena: true, half: 100, mountain: 0, layout: 'town' },
  // v35 차량 난투 전용 경기장 (02_world_arena.js bowl) — 타이어 담 · 가운데 기둥 · 관중석 (ARENAS 에는 넣지 않음: 다른 모드의 무작위·맵 선택에 안 나옴)
  //  v37 128×128m 로 넓힘 + 새 경기장 2곳 (모두 차량 난투 전용 — 경기장마다 효과: 관중 선물 · 용암 분화 · 빙판과 눈보라)
  bowl:    { name: '크래시 볼', seed: 7741, desc: '208×208m 흙바닥 경기장 · 관중으로 가득 찬 관중석 · 발사대 6 · 폐차 더미 · 효과: 관중이 선물 상자를 던짐', arena: true, half: 200, mountain: 0, layout: 'bowl', wall: 104, derby: true },   // v44 128 → 208m
  quarry:  { name: '용암 채석장', seed: 7853, desc: '200×200m 노천 광산 · 용암 웅덩이 5곳(밀어 넣으면 불타 터짐) · 굴착기 · 광석 운반 띠 · 발사대 6 · 효과: 용암 분화 — 불덩이가 떨어짐', arena: true, half: 200, mountain: 0, layout: 'quarry', wall: 100, derby: true },
  icelake: { name: '빙판 호수', seed: 7919, desc: '200×200m 얼어붙은 호수(미끄러움) · 얼음 구멍 5곳(빠지면 물기둥에 튕겨 나와 꽁꽁) · 등대 · 갇힌 배 · 발사대 6 · 효과: 눈보라', arena: true, half: 200, mountain: 0, layout: 'icelake', wall: 100, derby: true },
};
// v45.5 초대 방: 인원에 맞춰 경기장을 넓히는 폭 (담이 바깥으로 나가는 m · 한쪽) — 넓이가 인원에 비례하게: 아레나 8명 72m → 20명 120m → 30명 144m · 차량 난투 16명 208m → 20명 232m → 30명 280m
//  기본 인원 이하는 0 = 기존 맵 그대로 (12m 칸 단위 — 02_world_arena_ext.js)
const arenaExtOf = (id, an) => { const M = MAPS[id]; return !M || !M.arena || !(an > 0) ? 0 : M.derby ? (an <= 16 ? 0 : an <= 20 ? 12 : an <= 25 ? 24 : 36) : an <= 8 ? 0 : an <= 14 ? 12 : an <= 22 ? 24 : 36; };
const arenaSide = (id, an) => (((MAPS[id] || {}).wall || 36) + arenaExtOf(id, an)) * 2;
// 게임 종류: 배틀로얄 / 팀 데스매치 / 웨폰 데스매치
const GAME_TYPES = {
  br:  { name: '배틀로얄', short: '배틀로얄', desc: '자기장 · 파밍 · 최후의 1인(팀)' },
  tdm: { name: '팀 데스매치', short: '팀 데스매치', desc: '4 대 4 · 전원 같은 무작위 총과 스코프 · 40킬 먼저', dm: true },
  wdm: { name: '웨폰 데스매치', short: '웨폰 데스매치', desc: '4 대 4 · 처치할 때마다 총·스코프가 바뀜 · 40킬 먼저', dm: true },
  // v20 대결: 친구와 라운드제 (파티원은 번갈아 양 팀으로, 빈자리는 봇) — 10_dm.js가 데스매치 규칙 대신 라운드 규칙으로 진행
  duel1: { name: '1대1 대결', short: '1:1 대결', desc: '친구와 1 대 1 · 먼저 4라운드 · 라운드 90초 · 매 라운드 같은 무작위 총', dm: true, duel: 1 },
  duel2: { name: '2대2 대결', short: '2:2 대결', desc: '친구와 2 대 2 · 먼저 4라운드 · 라운드 90초 · 빈자리는 봇', dm: true, duel: 2 },
  // v35 새 모드 (10_dm_modes.js DMX): 난투전 = 총 없이 근접 무기 + 투척 무기 · 차량 난투 = 모두 차를 타고 들이받기 (혼자만 — 같이 하기는 차량을 아직 맞추지 않음)
  brawl: { name: '난투전', short: '난투전', desc: '4 대 4 · 총 없음! 근접 무기와 투척 무기만 · 돌진 · 광폭화 · 강화 아이템 · 35킬 먼저 · 같이 하기', dm: true, brawl: true, nw: true, rules: { killTarget: 35, timeLimit: 480 } },
  derby: { name: '차량 난투', short: '차량 난투', desc: '8 대 8 · 세단 · 버기 · 2인승 세단 · 자전거 · 말 등 8종 중 골라 들이받기 · 능력 두 가지 · 발사대 · 넓은 경기장 3곳(용암 · 빙판) · 30킬 먼저 · 같이 하기', dm: true, derby: true, nw: true, arenas: ['bowl', 'quarry', 'icelake'], team: 8, rules: { killTarget: 30, timeLimit: 600, respawn: 4 } },
};
const DM_RULES = { killTarget: 40, timeLimit: 600, respawn: 3, protect: 2, teamSize: 4, regenDelay: 4, regenRate: 22 };
// 모드별 규칙 (GAME_TYPES[g].rules 가 덮어씀): 난투전 30킬 · 차량 난투 20킬 등
const dmRules = (g) => Object.assign({}, DM_RULES, (GAME_TYPES[g] && GAME_TYPES[g].rules) || null);
const isSoloGame = (g) => !!(GAME_TYPES[g] && GAME_TYPES[g].solo);   // 같이 하기·온라인 매칭 없이 봇과만
// 대결: 먼저 이길 라운드 수 · 라운드 시간 · 시작 전 준비(움직일 수 없음) · 라운드 사이 쉬는 시간(초)
const DUEL_RULES = { win: 4, round: 90, prep: 3, gap: 3.5 };
const dmTeamSize = (g) => (GAME_TYPES[g] && (GAME_TYPES[g].duel || GAME_TYPES[g].team)) || DM_RULES.teamSize;   // v44 차량 난투는 8 대 8
const isDuel = (g) => !!(GAME_TYPES[g] && GAME_TYPES[g].duel);
const isDmGame = (g) => !!(GAME_TYPES[g] && GAME_TYPES[g].dm);
// 데스매치·대결 아레나 (맵 선택 창 순서) · SETTINGS.arena = 'random'(무작위) 또는 아레나 id
const ARENAS = ['arena', 'factory', 'ruins', 'town'];
//  v37: 전용 경기장 목록이 있는 모드(GAME_TYPES[g].arenas — 차량 난투 = 크래시 볼 · 용암 채석장 · 빙판 호수)는 그 안에서 고름 (SETTINGS.darena)
const modeArenas = (g) => (GAME_TYPES[g] && GAME_TYPES[g].arenas) || ARENAS;
const ALL_ARENAS = ARENAS.concat(...Object.values(GAME_TYPES).map((t) => t.arenas || []));
const arenaKey = (g) => (GAME_TYPES[g] && GAME_TYPES[g].arenas ? 'darena' : 'arena');
const arenaPick = (g = SETTINGS.game) => { const v = SETTINGS[arenaKey(g)]; return modeArenas(g).includes(v) ? v : 'random'; };
const arenaLabel = (id) => (MAPS[id] && MAPS[id].arena ? MAPS[id].name : '무작위 아레나');
// 무작위면 하나 뽑는다 (같이 하기·온라인 매칭은 방장이 경기 시드로 뽑아 cfg.arena 로 보냄)
const arenaResolve = (pick, rand, g = SETTINGS.game) => { const L = modeArenas(g); return L.includes(pick) ? pick : L[Math.floor((rand || Math.random)() * L.length) % L.length]; };
// 한 판 최대 인원: 기본 75명(봇 74 + 나) · 노르덴 100명
const MATCH_BOTS = 74;
const mapMaxBots = (id) => (MAPS[id] && MAPS[id].maxBots) || MATCH_BOTS;
// v32: 없어진 맵 id → 대신 쓰는 맵 (아이언리지는 칼덴 섬과 합쳐짐). 예전 저장값·예전 기기의 같이 하기 설정·전적 표시에 씀
const MAP_ALIAS = { ironridge: 'kalden' };
const mapIdOf = (id) => (MAPS[id] ? id : MAP_ALIAS[id] || (id ? 'kalden' : id));
SETTINGS.map = mapIdOf(SETTINGS.map) || 'kalden';   // 저장해 둔 설정이 아이언리지면 칼덴 섬으로
// 맵 한 변 길이(km) 표기: 8×8km, 4×4km, 0.7×0.7km
const mapKm = (id) => { const M = MAPS[id] || {}, k = (M.half || 350) * 2 / 1000; return `${k >= 2 ? k : k.toFixed(1)}×${k >= 2 ? k : k.toFixed(1)}km`; };
const MODES = {
  classic: { name: '클래식', zoneScale: 1.0, desc: '자기장 6단계 · 약 12분' },
  rapid:   { name: '쾌속전', zoneScale: 0.55, desc: '자기장 6단계 · 약 7분' },
};
// 팀 구성: 솔로는 기절 없이 바로 탈락, 듀오·스쿼드는 기절 → 팀원이 부활
const TEAM_MODES = {
  solo:  { name: '솔로', size: 1 },
  duo:   { name: '듀오', size: 2 },
  trio:  { name: '트리오', size: 3 },
  squad: { name: '스쿼드', size: 4 },
};
const TEAM_COLORS = ['#f2c94c', '#f2994a', '#5ab8f0', '#6fcf97'];   // 팀 안 번호(1~4)별 색
const REVIVE_T = 10;                 // 부활에 걸리는 시간(초)
const REVIVE_HP = 15;                // 부활 직후 체력
const BLEED_T = [40, 25, 15];        // 기절 후 출혈로 쓰러질 때까지(초): 첫 기절 / 두 번째 / 세 번째부터
const CRAWL_SPEED = 0.95;
const LEAN_EYE = 0.42;   // 기울이기: 눈·머리가 옆으로 옮겨 가는 거리(m)
const DIFFICULTY_NAMES ={ easy: '쉬움', normal: '보통', hard: '어려움', extreme: '익스트림', mixed: '혼합' };
// v38.04 받은 설정 고치기: 지금 게임에 없는 맵·모드 id(없어진 맵 등)가 설정에 있으면 기본값으로 바꾼다
//  예전엔 처음 켤 때 이 기기에 저장된 맵만 고쳤다 (위 mapIdOf). 로그인하며 받은 계정 설정(10_cloud.js useSettings) · 파티 · 이어하기로 온 값은 그대로라
//  그런 계정은 출격하면 MAPS[map].name 에서 멈추고(로비로 돌아와 오류 안내 — v38.01), 로비 요약도 반쯤 그리다 멈췄다. 그 설정을 다시 올리므로 계정을 바꿔야만 나았다
//  부르는 곳: 로비 그리기(10_hud.js — 고친 것이 있으면 저장 · 안내) · 계정 설정 받기(10_cloud.js) · 경기 만들기 시작(배틀로얄 · 데스매치 · 훈련장)
//  돌려주는 값: 고친 칸 ['map="ironridge"', …] — SET_FIXED 에도 쌓아 로비가 한 번 알려 준다 · TIMES 는 11_game.js 에 있어 그 전에 부르면 시간대는 건너뜀
const hasId = (T, v) => typeof v === 'string' && Object.prototype.hasOwnProperty.call(T, v);
const SET_FIXED = [];
function fixSettings(S = SETTINGS) {
  const out = [], put = (k, v) => { out.push(k + '=' + String(JSON.stringify(S[k])).slice(0, 40)); S[k] = v; };
  const chk = (k, ok) => { if (!ok(S[k])) put(k, DEFAULT_SETTINGS[k]); };
  { const m = hasId(MAPS, S.map) ? S.map : hasId(MAP_ALIAS, S.map) ? MAP_ALIAS[S.map] : 'kalden', M = MAPS[m], v = M.training || M.arena ? 'kalden' : m; if (v !== S.map) put('map', v); }   // 배틀로얄 맵만 (훈련장 · 아레나는 따로 정함)
  chk('mode', (v) => hasId(MODES, v)); chk('squad', (v) => hasId(TEAM_MODES, v)); chk('game', (v) => hasId(GAME_TYPES, v));
  chk('queue', (v) => v === 'normal' || v === 'ranked' || v === 'hardcore'); chk('difficulty', (v) => hasId(DIFFICULTY_NAMES, v));
  chk('view', (v) => v === 'tpp' || v === 'fpp'); chk('quality', (v) => hasId(QUALITY, v)); chk('shadows', (v) => hasId(SHADOW_SIZE, v));
  try { chk('time', (v) => hasId(TIMES, v)); } catch (e) { /* 11_game.js 를 읽기 전 */ }
  if (out.length) { console.warn('설정 고침', out.join(' · ')); SET_FIXED.push(...out); }
  return out;
}
// 내 외형: 장착 스킨(SETTINGS.look) + 몸(SETTINGS.body) — 파티·같이 하기에서 이 묶음을 주고받는다
// veh: 장착한 차량 스킨(차종별) — 경기에서 운전석에 탈 때 그 차량을 내 스킨으로 바꾼다
// 파티원에게 보내는 외형 묶음: 옷·몸 · 차량 스킨(veh) · 총기 스킨(gun) · 로비에서 들고 있는 총(sg — 파티원 화면의 로비에도 그 총·스킨으로)
const myLook = () => ({ eq: SETTINGS.look || null, body: SETTINGS.body || null, veh: typeof Eco !== 'undefined' ? Eco.vlook() : null, vp: typeof Eco !== 'undefined' ? Eco.vpLook() : null, gun: typeof Eco !== 'undefined' ? Eco.glook() : null, sg: typeof Eco !== 'undefined' ? Eco.showGun() : null, pf: typeof Prof !== 'undefined' ? Prof.my() : null, ev: typeof Evo !== 'undefined' ? Evo.lookLv() : null, pl: typeof Eco !== 'undefined' && Eco.plook ? Eco.plook() : null, ent: typeof PartyFx !== 'undefined' ? PartyFx.mineList() : null, dc: SETTINGS.dcar || null, dv: IS_TOUCH ? 'm' : 'p', lvh: SETTINGS.lveh || null });   // dv: v36.32 기기(모바일 m · PC p) — 경기 중 이름 옆 기기 표시 (10_hud.js devOf)   // ev: v27 장착한 업그레이드 스킨의 레벨 { 스킨: 레벨 } (10_evo.js) — 파티원 화면에도 그 레벨 외형   // pf: 프로필 사진·테두리·칭호 (10_ui_profile.js)
