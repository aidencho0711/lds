// ============================================================
// 08_vehicle.js — 차량: 말·오토바이·UAZ·세단·픽업트럭·BRDM
//  · 물리(v33): 차체 강체 + 바퀴별 서스펜션·타이어 마찰 → 기울기·바퀴 들림·전복·공중 자세 (08_vehicle_phys.js VehPhys)
//    말만 예전 방식: 다리 4점으로 땅을 따라감 (점프/착지 충격은 비탈에 수직인 속도만)
//  · 충돌: 차체 = 회전 직사각형(OBB) ↔ 건물·나무·바위 상자(분리축), 차량끼리(운동량 교환 + 회전), 사람(들이받기)
//    다른 모듈이 상자별로 끼어들기: Veh.onBoxHit(fn) — fn(v, 상자, 박히는 속도, nx, nz, 접점 x, y, z) 가 true 면 그 상자는 이번에 막지 않음
//  · 피해: 총탄·수류탄·충돌·추락 → 연기 → 불 → 폭발(주변 피해·연쇄), 말은 쓰러짐
//    충돌 피해는 진짜 충격만 — 벽·차에 박히는 속도, 서스펜션이 끝까지 눌리는 착지, 지붕·옆구리가 땅에 박힘(전복). 비탈을 달리는 속도는 충격이 아님
//  · 뒤집힘: v.flip — 운전석 R(모바일 「세우기」) · 걸어서 F 로 다시 세움 (Veh.right)
//  · 주차 중인 차량은 잠들어 계산하지 않는다 (8km 맵 170대)
//  · 탑승자: mode는 'ground' 그대로, c.veh로 표시. 위치는 좌석에서 0.9m 아래 가상 발 위치
//    → 히트박스·시야·자기장 피해가 그대로 맞는다 (머리 = 좌석 + 0.76m)
// ============================================================
const VEH_TYPES = {
  //        표시 이름  최고속(km/h) 가속 제동 후진비 비포장 접지 조향각 감쇠 조향속도 축거  반길이 반폭  중심z 높이 내구도 질량 충돌계수 들이받기 도하깊이
  horse:  { name: '말', kmh: 62, acc: 5.6, brake: 9, rev: 0.22, off: 1.0, grip: 9, turn: 1.9, steerRate: 4, wb: 1.3, hl: 1.2, hw: 0.36, zc: 0.2, H: 2.1, hp: 260, mass: 0.5, crash: 0.55, hit: 5, wade: 1.25,
    seat: [0, 1.74, -0.08], pose: 'horse', camDist: 5.2, camUp: 2.3, axF: 0.6, axR: -0.7, tw: 0.17, animal: true, noise: 55,
    hitBoxes: [[-0.38, 0.85, -1.05, 0.38, 1.7, 0.95], [-0.2, 1.4, 0.75, 0.2, 2.25, 1.62]] },
  moto:   { name: '오토바이', kmh: 150, acc: 8.6, brake: 11, rev: 0.15, off: 0.62, grip: 7.5, steerMax: 0.55, steerFall: 9, steerRate: 3.5, wb: 1.44, hl: 1.08, hw: 0.3, zc: 0, H: 1.25, hp: 450, mass: 0.6, crash: 0.8, hit: 6, wade: 0.6,
    seat: [0, 1.02, -0.3], pose: 'moto', camDist: 4.8, camUp: 1.9, axF: 0.74, axR: -0.7, tw: 0.08, noise: 170, two: true, hitBoxes: [[-0.2, 0.28, -0.75, 0.2, 1.0, 0.78]] },
  // 초대규모 2부 자전거: 엔진 없이 페달 — 아주 조용함(봇이 듣는 거리 35m) · 가볍고 약함 · 1인승. two: 두 바퀴 물리(08_vehicle_phys.js 오토바이와 같은 균형 잡기)
  //  pedal: 페달·크랭크·발 딛기 연출 (08_vehicle_bike.js) · frail: 부서지면 불·폭발 없이 쓰러짐 · 픽시(스킨 fixie)는 브레이크 대신 뒷바퀴를 잠가 미끄러지는 스키딩
  //  v42.71 최고 40 → 55 km/h (예전엔 바람 때문에 실제로 38 까지만 나왔음 — 이제 적힌 속도까지 나감 · 08_vehicle_phys.js)
  //  hull: 넘어질 때 땅에 닿는 점 (앞뒤 바퀴 · 핸들 끝 · 무릎 · 크랭크 축(6번 = 바닥) · 어깨)
  bike:   { name: '자전거', kmh: 55, acc: 3.4, brake: 3.0, rev: 0.12, off: 0.7, grip: 7.5, steerMax: 0.6, steerFall: 7, steerRate: 4, wb: 1.02, hl: 0.88, hw: 0.28, zc: 0, H: 1.15, hp: 170, mass: 0.12, crash: 1.0, hit: 2.5, wade: 0.5,
    seat: [0, 0.95, -0.3], pose: 'bike', camDist: 4.3, camUp: 1.8, axF: 0.51, axR: -0.51, tw: 0.06, noise: 35, two: true, pedal: true, frail: true,
    hull: [[0, 0.55, 0.86], [0, 0.55, -0.86], [0.3, 0.98, 0.42], [-0.3, 0.98, 0.42], [0.2, 0.72, -0.15], [-0.2, 0.72, -0.15], [0, 0.2, -0.1], [0.17, 1.42, -0.05], [-0.17, 1.42, -0.05]],
    hitBoxes: [[-0.2, 0.25, -0.86, 0.2, 1.05, 0.86]] },
  sedan:  { name: '세단', kmh: 135, acc: 6.2, brake: 10, rev: 0.3, off: 0.6, grip: 6.2, steerMax: 0.6, steerFall: 11, steerRate: 2.6, wb: 2.66, hl: 2.3, hw: 0.9, zc: 0, H: 1.45, hp: 1100, mass: 1.3, crash: 1.6, hit: 9, wade: 0.7,
    seat: [0.4, 0.46, -0.3], pose: 'car', camDist: 7.2, camUp: 2.4, axF: 1.33, axR: -1.33, tw: 0.79, noise: 180, hitBoxes: [[-0.9, 0.3, -2.3, 0.9, 1.0, 2.3]] },
  // v42 버기: 2인승 오픈 사막 버기 (모델 05_models_veh_buggy.js) — 가볍고 가속이 빠르며 험지에 강함(비포장 0.95) · 내구도는 세단보다 약함
  //  탄 사람은 케이지 사이로 드러남 (충돌 상자가 낮아 상체가 맞음) · 바퀴 축은 세단과 같은 ±1.33
  //  hull: 바닥 넷 · 펜더 · 범퍼 모서리 넷 · 지붕 판 다섯 (기본 계산은 지붕이 앞뒤로 길어 코 위 허공에 닿음)
  buggy:  { name: '버기', kmh: 140, acc: 7.6, brake: 10.5, rev: 0.3, off: 0.95, grip: 6.6, steerMax: 0.64, steerFall: 11, steerRate: 3.0, wb: 2.66, hl: 2.12, hw: 0.95, zc: 0, H: 1.68, hp: 800, mass: 0.9, crash: 1.5, hit: 8, wade: 0.8,
    seat: [0.38, 0.55, -0.15], pose: 'car', camDist: 6.8, camUp: 2.4, axF: 1.33, axR: -1.33, tw: 0.82, noise: 175,
    hull: [[0.6, 0.34, 1.9], [-0.6, 0.34, 1.9], [0.6, 0.36, -1.85], [-0.6, 0.36, -1.85], [0.96, 0.86, 1.85], [-0.96, 0.86, 1.85], [0.96, 0.86, -1.85], [-0.96, 0.86, -1.85],
      [0.6, 1.66, 0.3], [-0.6, 1.66, 0.3], [0.6, 1.66, -0.6], [-0.6, 1.66, -0.6], [0, 1.68, -0.15]],
    hitBoxes: [[-0.95, 0.3, -2.1, 0.95, 0.85, 2.1]] },
  // v42.1 2인승 세단: 앞 엔진 2인승 스포츠 쿠페 (모델 05_models_veh_coupe.js) — 길에서 가장 빠르고(152 km/h) 가속 · 제동 · 접지가 좋음 · 바닥이 낮아 험지에 약함(비포장 0.45) · 내구도는 세단보다 약함
  //  실제 2인승 슈퍼카 스킨(765LT · CHIRON · P1 GTR · SESTO ELEMENTO · CC850 · REVUELTO)이 이 차종 · 바퀴 축 ±1.33 은 세단과 같음 (구운 스킨 바퀴가 그대로 맞음)
  //  hull: 바닥 넷 · 범퍼 모서리 넷 · 지붕 다섯 (기본 계산은 지붕이 앞뒤로 길어 낮은 보닛 위 허공에 닿음 — 지붕은 실내 위로만)
  coupe:  { name: '2인승 세단', kmh: 152, acc: 7.0, brake: 11, rev: 0.3, off: 0.45, grip: 6.8, steerMax: 0.58, steerFall: 11, steerRate: 2.8, wb: 2.66, hl: 2.25, hw: 0.93, zc: 0, H: 1.34, hp: 900, mass: 1.15, crash: 1.6, hit: 8, wade: 0.55,
    seat: [0.4, 0.35, -0.6], pose: 'car', camDist: 7.0, camUp: 2.3, axF: 1.33, axR: -1.33, tw: 0.8, noise: 185,
    hull: [[0.72, 0.2, 2.1], [-0.72, 0.2, 2.1], [0.72, 0.22, -2.05], [-0.72, 0.22, -2.05], [0.9, 0.62, 2.2], [-0.9, 0.62, 2.2], [0.92, 0.85, -2.15], [-0.92, 0.85, -2.15],
      [0.58, 1.3, -0.2], [-0.58, 1.3, -0.2], [0.55, 1.26, -1.05], [-0.55, 1.26, -1.05], [0, 1.34, -0.55]],
    hitBoxes: [[-0.93, 0.18, -2.22, 0.93, 0.86, 2.28]] },
  pickup: { name: '픽업트럭', kmh: 122, acc: 5.5, brake: 10, rev: 0.3, off: 0.74, grip: 6.2, steerMax: 0.58, steerFall: 11, steerRate: 2.5, wb: 3.22, hl: 2.7, hw: 0.98, zc: 0, H: 1.8, hp: 1400, mass: 1.6, crash: 1.5, hit: 10, wade: 0.9,
    seat: [0.42, 0.78, 0.22], pose: 'car', camDist: 8, camUp: 2.7, axF: 1.62, axR: -1.6, tw: 0.86, noise: 190, hitBoxes: [[-0.98, 0.42, -2.62, 0.98, 1.24, 2.64]] },
  uaz:    { name: 'UAZ', kmh: 110, acc: 5.0, brake: 10, rev: 0.3, off: 0.92, grip: 6.8, steerMax: 0.62, steerFall: 12, steerRate: 2.5, wb: 2.4, hl: 2.15, hw: 0.97, zc: 0, H: 1.97, hp: 1800, mass: 1.8, crash: 1.3, hit: 10, wade: 1.0,
    seat: [0.42, 0.95, -0.05], pose: 'car', camDist: 7.6, camUp: 2.8, axF: 1.22, axR: -1.18, tw: 0.8, noise: 200, hitBoxes: [[-0.95, 0.5, -2.1, 0.95, 1.27, 2.1]] },
  // v31 BRDM: 플레어건 보급으로만 떨어지는 4륜 장갑 정찰차 — 가장 크고 튼튼함 (08_flaredrop.js · 모델 05_models_veh_brdm.js)
  //  closed: 닫힌 장갑 차체 — 안에 탄 사람은 총알·폭발이 닿지 않고(차가 터질 때만) 밖으로 쏠 수 없음 · armor: 총탄·폭발 피해 배율
  //  rideK: 충돌·착지 때 탑승자가 받는 피해 배율 · pzfK: 판처파우스트 직격 = 최대 내구도의 이만큼 (다른 차는 한 번에 폭발)
  brdm:   { name: 'BRDM', kmh: 100, acc: 4.6, brake: 9, rev: 0.32, off: 0.96, grip: 7.0, steerMax: 0.56, steerFall: 12, steerRate: 2.2, wb: 3.1, hl: 2.9, hw: 1.22, zc: 0, H: 2.4, hp: 5200, mass: 4.2, crash: 0.22, hit: 12, wade: 1.6,
    closed: true, armor: 0.3, rideK: 0.12, pzfK: 0.45,
    seat: [0.45, 0.95, 0.5], pose: 'car', camDist: 9.6, camUp: 3.5, axF: 1.55, axR: -1.55, tw: 1.0, noise: 230, hitBoxes: [[-1.2, 0.45, -2.9, 1.2, 1.97, 2.9], [-0.6, 1.97, -0.92, 0.6, 2.4, 0.28]] },   // 차체 + 포탑 (모델 05_models_veh_brdm.js 에 맞춤)
};
// 좌석: [0] 운전석 + 동승석 (차량 로컬 좌표, 엉덩이 높이). 말 1, 오토바이 2(뒷자리), 버기 2, 2인승 세단 2, 차 4(픽업은 뒤 2자리가 적재함)
VEH_TYPES.horse.seats = [VEH_TYPES.horse.seat];
VEH_TYPES.moto.seats = [VEH_TYPES.moto.seat, [0, 1.1, -0.8]];
VEH_TYPES.bike.seats = [VEH_TYPES.bike.seat];
VEH_TYPES.sedan.seats = [VEH_TYPES.sedan.seat, [-0.4, 0.46, -0.3], [0.4, 0.46, -1.22], [-0.4, 0.46, -1.22]];
VEH_TYPES.buggy.seats = [VEH_TYPES.buggy.seat, [-0.38, 0.55, -0.15]];
VEH_TYPES.coupe.seats = [VEH_TYPES.coupe.seat, [-0.4, 0.35, -0.6]];   // v42.1
VEH_TYPES.pickup.seats = [VEH_TYPES.pickup.seat, [-0.42, 0.78, 0.22], [0.48, 1.0, -1.45], [-0.48, 1.0, -1.45]];
VEH_TYPES.uaz.seats = [VEH_TYPES.uaz.seat, [-0.42, 0.95, -0.05], [0.42, 0.95, -1.0], [-0.42, 0.95, -1.0]];
VEH_TYPES.brdm.seats = [VEH_TYPES.brdm.seat, [-0.45, 0.95, 0.5], [0.45, 0.95, -0.75], [-0.45, 0.95, -0.75]];
for (const k in VEH_TYPES) { const T = VEH_TYPES[k]; T.key = k; T.vmax = T.kmh / 3.6; T.R = Math.hypot(T.hl + Math.abs(T.zc), T.hw); }

const Veh = (() => {
  let scene = null, list = [], nextId = 1, cullT = 0;
  const VG = 32; let VGN = 1; const grid = new Map();
  const _b = [], _v = new THREE.Vector3(), _w = new THREE.Vector3();
  // 상자 충돌 콜백 (Veh.onBoxHit) — v32 마당 울타리(08_doors.js): 빠르면 부수고 지나감, 느리면 막힘 (울타리는 차 피해 없음 — physCtx)
  const boxHooks = [(v, b) => { if (b.fence && Doors.smash(b, v)) { v.vx *= 0.9; v.vz *= 0.9; return true; } return false; }];

  // ---------- 공간 색인 ----------
  const cellOf = (x, z) => clamp(Math.floor((z + HALF) / VG), 0, VGN - 1) * VGN + clamp(Math.floor((x + HALF) / VG), 0, VGN - 1);
  function regrid(v) {
    const k = cellOf(v.pos.x, v.pos.z); if (k === v.cell) return;
    if (v.cell >= 0) { const a = grid.get(v.cell); if (a) { const i = a.indexOf(v); if (i >= 0) a.splice(i, 1); } }
    let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(v); v.cell = k;
  }
  const _near = [];
  function near(x, z, r, out = _near) {
    out.length = 0;
    const i0 = clamp(Math.floor((x - r + HALF) / VG), 0, VGN - 1), i1 = clamp(Math.floor((x + r + HALF) / VG), 0, VGN - 1);
    const j0 = clamp(Math.floor((z - r + HALF) / VG), 0, VGN - 1), j1 = clamp(Math.floor((z + r + HALF) / VG), 0, VGN - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const a = grid.get(j * VGN + i); if (a) for (const v of a) out.push(v); }
    return out;
  }

  // 탑승자 전원 (운전자 포함)
  const riders = (v) => v.seats.filter(Boolean);
  const freeSeats = (v) => v.seats.reduce((n, s) => n + (s ? 0 : 1), 0);
  // ---------- 생성 ----------
  function init(sc) { dispose(); scene = sc; list = []; grid.clear(); VGN = Math.ceil(SIZE / VG); cullT = 0; Skid.init(sc); }
  function dispose() {
    if (scene) for (const v of list) scene.remove(v.P.root);
    for (const v of list) if (v.smoke) v.smoke = null;
    list = []; grid.clear(); scene = null; Audio.engineStopAll && Audio.engineStopAll(); Skid.dispose();
  }
  // ---------- v34 바닥 타이어 자국 (08_skid.js) ----------
  const TIRE_W = { bike: 0.05, moto: 0.13, sedan: 0.22, buggy: 0.3, coupe: 0.27, pickup: 0.26, uaz: 0.27, brdm: 0.33 };
  //  이 기기가 움직이는 차: 바퀴마다 VehPhys 가 잰 미끄럼 세기(st.sk)만큼 · 물속은 없음 · 흙·풀은 조금 옅게
  function tireMarks(v) {
    const ws = v.ws; if (!ws || v.T.animal) return;
    const wd = TIRE_W[v.T.key] || 0.24, sf = v.depth > 0.12 || v.rightT > 0 ? 0 : v.road ? 1 : 0.75; let any = false;
    for (let i = 0; i < ws.length; i++) { const st = ws[i], s = st.c && !v.dead ? (st.sk || 0) * sf : 0; if (s > 0.3) any = true; Skid.wheel(v.id * 8 + i, st.px, st.py, st.pz, st.nx, st.ny, st.nz, v.vx, v.vz, wd, s); }
    v.skidAny = any;
    if (v.scr > 0 && G.time - (v.scrMk || -9) > 0.12) { v.scrMk = G.time; Skid.scuff(v.pos.x, v.pos.y, v.pos.z, clamp(v.scr / 8, 0.35, 0.9), 0.9); }   // 누워서 긁히는 자리
  }
  //  다른 기기가 움직이는 차: 받은 '미끄러짐' 표시(Net 플래그 16)면 바퀴 자리에 · 갑자기 크게 느려지면(부딪힘) 그 자리에 충돌 자국
  function tireMarksRemote(v) {
    if (v.T.animal) return;
    const S = VehPhys.prep(v.T), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), wd = TIRE_W[v.T.key] || 0.24;
    for (let i = 0; i < S.W.length; i++) {
      const w = S.W[i], x = v.pos.x + rx * w.x + fx * w.z, z = v.pos.z + rz * w.x + fz * w.z;
      Skid.wheel(v.id * 8 + i, x, v.skidNet ? groundAt(x, z, v.pos.y + 0.5) : 0, z, 0, 1, 0, v.vx, v.vz, wd, v.skidNet && v.onGround && !v.dead ? 0.7 : 0);
    }
    const sp = Math.hypot(v.vx, v.vz); if (v._rsp !== undefined && v._rsp - sp > 8) Skid.scuff(v.pos.x + fx * v.T.hl * 0.7, v.pos.y, v.pos.z + fz * v.T.hl * 0.7, clamp((v._rsp - sp - 6) / 14, 0.3, 1), 1.4); v._rsp = sp;
  }
  function make(type, x, z, yaw) {
    const T = VEH_TYPES[type], P = VehModels.instance(type);
    const v = { id: nextId++, type, T, P, pos: new THREE.Vector3(x, heightAt(x, z), z), yaw, vx: 0, vz: 0, vy: 0, f: 0, steer: 0, yawRate: 0, pitch: 0, roll: 0, lean: 0,
      hp: T.hp, dead: false, burnT: 0, driver: null, seats: T.seats.map(() => null), lastDriver: null, lastHitBy: null, ctrl: { throttle: 0, steer: 0, hand: false },
      awake: true, sleepT: 0, onGround: true, onBox: false, wheelRot: 0, phase: 0, fxT: 0, noiseT: 0, stepAcc: 0, cell: -1, slip: 0, deadT: 0, flip: false };
    if (!T.animal) VehPhys.setup(v);
    scene.add(P.root); list.push(v); regrid(v);
    settle(v); v.awake = false;
    return v;
  }
  // 차량 없애기 (훈련장 재배치용). 탑승자가 있으면 거부
  function remove(v) {
    if (v.seats.some(Boolean)) return false;
    if (scene) scene.remove(v.P.root);
    const i = list.indexOf(v); if (i >= 0) list.splice(i, 1);
    if (v.cell >= 0) { const a = grid.get(v.cell); if (a) { const k = a.indexOf(v); if (k >= 0) a.splice(k, 1); } }
    return true;
  }
  // 놓을 수 있는 자리인가: 마른 평지, 구조물·나무와 겹치지 않음, 다른 차량과 떨어짐
  function spotOk(type, x, z, yaw) {
    const T = VEH_TYPES[type], h = heightAt(x, z);
    if (h < 1.0 || !overIslandV(x, z)) return false;
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let mn = 1e9, mx = -1e9;
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]]) { const px = x + rx * T.hw * a + fx * (T.zc + T.hl * b), pz = z + rz * T.hw * a + fz * (T.zc + T.hl * b), hh = heightAt(px, pz); mn = Math.min(mn, hh); mx = Math.max(mx, hh); if (hh < 0.8) return false; }
    if (mx - mn > 0.75) return false;
    if (groundAt(x, z, h + 0.3) > h + 0.3) return false;
    if (obbHitsBoxes(x, z, yaw, T, h, 0.5)) return false;
    for (const o of near(x, z, 12)) if (Math.hypot(o.pos.x - x, o.pos.z - z) < 7) return false;
    return true;
  }
  function overIslandV(x, z) { return W.big ? Math.max(Math.abs(x), Math.abs(z)) * 0.65 + Math.hypot(x, z) * 0.35 < HALF * 0.82 : Math.abs(x) < HALF - 30 && Math.abs(z) < HALF - 30; }
  function obbHitsBoxes(x, z, yaw, T, y, pad) {
    const R = T.R + pad + 1; queryBoxes(x - R, z - R, x + R, z + R, _b);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), cx = x + fx * T.zc, cz = z + fz * T.zc;
    for (const b of _b) { if (b.y1 <= y + 0.45 || b.y0 >= y + T.H) continue; if (sat(cx, cz, fx, fz, rx, rz, T.hl + pad, T.hw + pad, b)) return true; }
    return false;
  }
  const BIKE_POI = { city: 1, town: 1, village: 1, hamlet: 1, school: 1, campus: 1, resort: 1, suburb: 1 };
  const BUGGY_POI = { quarry: 1, farm: 1, paddy: 1, radar: 1, resort: 1, hamlet: 1 };
  function spawnAll() {
    const big = !!W.big, MP = MAPS[W.mapId] || {}, total = MP.veh || (big ? 170 : 14);
    const rnd01 = Math.random;
    const roadT = () => weightedPick([['sedan', 30], ['pickup', 25], ['uaz', 12], ['moto', 20], ['buggy', 10], ['coupe', 9]]);   // v42 버기 · v42.1 2인승 세단
    let placed = 0, tries = 0;
    // 차도 위에는 세우지 않음: 앞 · 가운데 · 뒤가 모두 가장 가까운 도로 가운데 선에서 m 넘게 떨어져야 함 (도로변 차는 옆 도로 · 교차로 위에 걸치는 것만 거름)
    const offRoad = (type, x, z, yaw, m) => { if (!W.roadDist) return true; const T = VEH_TYPES[type], fx = Math.sin(yaw), fz = Math.cos(yaw); for (let k = -1; k <= 1; k++) { const l = T.zc + T.hl * k; if (W.roadDist(x + fx * l, z + fz * l) < m) return false; } return true; };
    const tryPut = (type, x, z, yaw, m = 4.8) => { if (offRoad(type, x, z, yaw, m) && spotOk(type, x, z, yaw)) { make(type, x, z, yaw); placed++; return true; } return false; };
    // 1) 군사기지: UAZ
    for (const p of W.pois.filter((p) => p.type === 'military' || p.type === 'base')) for (let k = 0, n = 0; k < 30 && n < (big ? 4 : 2); k++) { const a = rnd01() * TAU, d = rnd01() * p.r * 0.8; if (tryPut('uaz', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, rnd01() * TAU)) n++; }
    // 2) 농장·마을: 말
    const rural = W.pois.filter((p) => p.type === 'farm' || p.type === 'village' || p.type === 'hamlet');
    const horses = MP.horses || (big ? 34 : 3);
    for (let k = 0, n = 0; k < horses * 25 && n < horses && rural.length; k++) { const p = pick(rural), a = rnd01() * TAU, d = p.r * (0.6 + rnd01() * 0.8); if (tryPut('horse', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, rnd01() * TAU)) n++; }
    // 2-2) 초대규모 2부 자전거: 도시·마을 건물 사이 (차 대수와 따로 — 큰 맵 36대)
    const towns = W.pois.filter((p) => BIKE_POI[p.type]), bikes = MP.bikes !== undefined ? MP.bikes : big ? 36 : 3;
    for (let k = 0, n = 0; k < bikes * 25 && n < bikes && towns.length; k++) { const p = pick(towns), a = rnd01() * TAU, d = p.r * (0.2 + rnd01() * 0.75); if (tryPut('bike', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, rnd01() * TAU)) { n++; placed--; } }
    // 2-3) v42 버기: 채석장 · 농장 · 논 · 레이더 · 휴양지 · 작은 마을 둘레 (험지 — 차 대수에 셈)
    const rough = W.pois.filter((p) => BUGGY_POI[p.type]), buggies = MP.buggies !== undefined ? MP.buggies : big ? 8 : 2;
    for (let k = 0, n = 0; k < buggies * 25 && n < buggies && rough.length; k++) { const p = pick(rough), a = rnd01() * TAU, d = p.r * (0.5 + rnd01() * 0.6); if (tryPut('buggy', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, rnd01() * TAU)) n++; }
    // 3) 도시 주차장
    let r; for (const pk of W.parking) { if (rnd01() < 0.6) tryPut((r = rnd01()) < 0.5 ? 'sedan' : r < 0.62 ? 'coupe' : 'pickup', pk[0] + rnd01() * 4 - 2, pk[1] + rnd01() * 4 - 2, rnd01() < 0.5 ? 0 : Math.PI / 2); }
    // 4) 나머지: 도로변 (길이 비례)
    const roads = (W.roadSegs || W.roads).map((r) => [r, r.len]);   // v42.6: 다듬은 도로 곡선의 6m 조각 (02_world_road.js)
    while (placed < total && tries++ < total * 40) {
      const r = weightedPick(roads), t = rnd01() * r.len, s = rnd01() < 0.5 ? -1 : 1, off = r.width / 2 + 1.4 + rnd01() * 1.6;
      const x = r.ax + r.dx * t - r.dz * off * s, z = r.az + r.dz * t + r.dx * off * s;
      const yaw = Math.atan2(r.dx, r.dz) + (rnd01() < 0.5 ? 0 : Math.PI) + (rnd01() - 0.5) * 0.2;
      tryPut(roadT(), x, z, yaw, r.width / 2 + 0.6);
    }
    return placed;
  }

  // ---------- 분리축(SAT): 차량 직사각형 ↔ 축정렬 상자. 겹치면 {o, nx, nz} (차량을 밀어낼 방향) ----------
  const _sat = { o: 0, nx: 0, nz: 0 };
  function sat(cx, cz, fx, fz, rx, rz, hl, hw, b) {
    const bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2, ex = (b.x1 - b.x0) / 2, ez = (b.z1 - b.z0) / 2, dx = cx - bx, dz = cz - bz;
    let best = 1e9, nx = 0, nz = 0;
    const axes = [[1, 0], [0, 1], [fx, fz], [rx, rz]];
    for (const [ax, az] of axes) {
      const ro = Math.abs(fx * ax + fz * az) * hl + Math.abs(rx * ax + rz * az) * hw, rb = Math.abs(ax) * ex + Math.abs(az) * ez;
      const d = dx * ax + dz * az, o = ro + rb - Math.abs(d);
      if (o <= 0) return null;
      if (o < best) { best = o; const sg = d < 0 ? -1 : 1; nx = ax * sg; nz = az * sg; }
    }
    _sat.o = best; _sat.nx = nx; _sat.nz = nz; return _sat;
  }

  // ---------- 물리 ----------
  function settle(v) {
    if (!v.T.animal) { VehPhys.settle(v); syncMesh(v); return; }
    ground(v, 0.016, true);
    v.pos.y = v.gy; v.vy = 0; v.pitch = v.pitchT; v.roll = v.rollT; v.onGround = true;
    syncMesh(v);
  }
  // ----- 말: 다리 4점으로 땅을 따라감 (차는 08_vehicle_phys.js) -----
  const wheelGround = (x, z, feet) => groundAt(x, z, feet);
  function ground(v, dt, init) {
    const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const feet = init ? heightAt(v.pos.x, v.pos.z) + 0.3 : v.pos.y - 0.1;
    const s = (lx, lz) => wheelGround(v.pos.x + rx * lx + fx * lz, v.pos.z + rz * lx + fz * lz, feet);
    const fl = s(T.tw, T.axF), fr = s(-T.tw, T.axF), rl = s(T.tw, T.axR), rr = s(-T.tw, T.axR);
    const front = (fl + fr) / 2, rear = (rl + rr) / 2;
    const k = -T.axR / (T.axF - T.axR);
    v.gy = rear + (front - rear) * k;
    v.pitchT = clamp(Math.atan2(front - rear, T.axF - T.axR), -0.7, 0.7);
    v.rollT = T.tw > 0.3 ? clamp(Math.atan2((fl + rl) - (fr + rr), 4 * T.tw), -0.5, 0.5) : 0;
    const hc = heightAt(v.pos.x, v.pos.z);
    v.onBox = v.gy > hc + 0.05;
    v.depth = v.onBox ? 0 : WATER_Y - hc;
  }
  function stepOnce(v, dt) {
    const T = v.T, C = v.ctrl;
    let fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    let f = v.vx * fx + v.vz * fz, l = v.vx * rx + v.vz * rz;
    const sfc = surfaceAt(v.pos.x, v.pos.z), road = v.onBox || sfc === 4 || sfc === 5 || sfc === 11;   // 11: 정글 흙길(포장 도로와 같은 접지)
    let sf = road ? 1 : sfc === 3 ? T.off * 0.82 : sfc === 2 ? T.off * 0.9 : T.off;
    if (v.depth > 0.2) sf *= clamp(1 - v.depth / (T.wade * 1.25), 0.2, 1);
    const burning = v.burnT > 0 && !T.animal;
    const spk = v.spdK || 1, vmax = T.vmax * sf * (burning ? 0.85 : 1) * spk;   // v37 spdK: 차량 난투 말 「중세기사」 · 「최후의 돌격」 (10_dm_modes.js)
    const thr = v.onGround ? C.throttle : 0;
    if (thr > 0.05) {
      if (f < -0.3) f = Math.min(0, f + T.brake * thr * dt);
      else f += T.acc * spk * thr * Math.max(0, 1 - Math.pow(Math.max(0, f) / vmax, 3)) * dt * (f < 3 ? 1.25 : 1);
    } else if (thr < -0.05) {
      if (f > 0.3) f = Math.max(0, f + T.brake * thr * dt);
      else { const rm = Math.max(2, vmax * T.rev); f += T.acc * 0.75 * thr * Math.max(0, 1 - (f / rm) ** 2) * dt; }
    }
    if (v.onGround) {
      const coast = Math.abs(thr) < 0.05 ? (v.driver ? 1.1 : 3.2) : 0;
      const drag = (0.3 + coast) * (road ? 1 : 1.5) + (v.depth > 0.2 ? v.depth * 3 : 0);
      f -= Math.sign(f) * Math.min(Math.abs(f), drag * dt);
      if (Math.abs(f) > vmax) f -= Math.sign(f) * Math.min(Math.abs(f) - vmax, ((Math.abs(f) - vmax) * 1.4 + 1.5) * dt);
      if (C.hand && !T.animal) f -= Math.sign(f) * Math.min(Math.abs(f), 6.5 * dt);   // v34 말은 Space = 점프
      f -= GRAVITY * Math.sin(v.pitch) * 0.82 * dt; // 오르막 감속 / 내리막 가속
    }
    // 조향 (steer > 0 = 오른쪽 = yaw 감소)
    v.steer += clamp(C.steer - v.steer, -T.steerRate * dt, T.steerRate * dt);
    let yr;
    if (T.animal) yr = v.steer * T.turn * (Math.abs(f) < 0.6 ? 0.55 : 1) * (f < -0.3 ? -1 : 1);
    else { const ang = v.steer * T.steerMax / (1 + Math.abs(f) / T.steerFall); yr = f * Math.tan(ang) / T.wb; }
    if (!v.onGround) yr *= 0.15;
    v.yawRate = yr; v.yaw -= yr * dt;
    // 옆미끄러짐: 접지력만큼 빠르게 사라진다 (핸드브레이크면 약해짐 → 드리프트)
    const grip = T.grip * (C.hand ? 0.2 : 1) * (v.onGround ? 1 : 0.03) * (road ? 1 : 0.8) * (sfc === 3 && !road ? 0.7 : 1) * (G.dm && G.dm.muK ? G.dm.muK(v) : 1);   // v37 빙판 호수
    l *= Math.exp(-grip * dt);
    v.slip = Math.abs(l);
    fx = Math.sin(v.yaw); fz = Math.cos(v.yaw); rx = Math.cos(v.yaw); rz = -Math.sin(v.yaw);
    v.vx = f * fx + l * rx; v.vz = f * fz + l * rz; v.f = f;
    const ox = v.pos.x, oz = v.pos.z;
    v.pos.x += v.vx * dt; v.pos.z += v.vz * dt;
    collideWorld(v);
    // 깊은 물: 들어가지 못하고 멈춘다
    const hc = heightAt(v.pos.x, v.pos.z);
    if (hc < WATER_Y - T.wade && groundAt(v.pos.x, v.pos.z, v.pos.y) <= hc + 0.05) {
      v.pos.x = ox; v.pos.z = oz; v.waterBlock = (v.waterBlock || 0) + 1; const sp = Math.hypot(v.vx, v.vz); if (sp > 6) impact(v, sp * 0.5, null);
      v.vx = v.vz = 0; v.f = 0;
    }
  }
  function collideWorld(v) {
    const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), R = T.R + 0.5;
    queryBoxes(v.pos.x - R, v.pos.z - R, v.pos.x + R, v.pos.z + R, _b);
    const y0 = v.pos.y + 0.5, y1 = v.pos.y + T.H;
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const b of _b) {
        if (b.y1 <= y0 || b.y0 >= y1) continue;
        if (b.vramp && v.pos.y + 0.7 >= rampYAt(b.vramp, v.pos.x, v.pos.z)) continue;   // v34 점프대 받침 (08_vehicle_phys.js 와 같음)
        const s = sat(v.pos.x + fx * T.zc, v.pos.z + fz * T.zc, fx, fz, rx, rz, T.hl, T.hw, b);
        if (!s) continue;
        if (boxHooks.length) { const vn0 = -(v.vx * s.nx + v.vz * s.nz); let pass = false; for (const f of boxHooks) if (f(v, b, Math.max(0, vn0), s.nx, s.nz, v.pos.x, v.pos.y + 1, v.pos.z)) pass = true; if (pass) continue; }
        hit = true; v.pos.x += s.nx * s.o; v.pos.z += s.nz * s.o; v.lastBox = b;
        const vn = v.vx * s.nx + v.vz * s.nz;
        if (vn < 0) { if (!b.fence) impact(v, -vn, b); v.vx -= vn * s.nx * 1.25; v.vz -= vn * s.nz * 1.25; v.vx *= 0.96; v.vz *= 0.96; }
      }
      if (!hit) break;
    }
    const lim = HALF - 6; v.pos.x = clamp(v.pos.x, -lim, lim); v.pos.z = clamp(v.pos.z, -lim, lim);
  }
  // 충돌 충격: 차량 피해 + 탑승자 피해 + 소리
  function impact(v, sp, what) {
    if (sp < 3 || (what && v.fly)) return;
    if (G.time - (v.impT || -9) < 0.25 && sp < (v.impS || 0) + 3) return;
    v.impT = G.time; v.impS = sp;
    const dmg = Math.max(0, sp - 4) ** 2 * v.T.crash * (what && G.dm && G.dm.wallK ? G.dm.wallK : 1);   // v35 차량 난투: 담·장애물에 박힌 피해는 줄임 (차끼리는 그대로)
    if (v.dbg) v.dbg.push([+G.time.toFixed(2), what ? 'box' : 'veh/water', +sp.toFixed(1), +dmg.toFixed(1), what ? [what.x0, what.z0, what.x1, what.z1, what.y0, what.y1].map((x) => +(+x).toFixed(1)).join(',') : '']);   // 시험용 기록 (v.dbg 를 배열로 두면)
    if (dmg > 0) damage(v, dmg, v.lastHitBy, 'crash');
    if (sp > 8 && !v.T.animal) {   // v34 세게 부딪친 자리에 타이어 · 차체가 끌린 검은 자국
      const k = clamp((sp - 6) / 16, 0.3, 1), hp = v.hitPt && G.time - v.hitPt[3] < 0.05 ? v.hitPt : null, sl = Math.hypot(v.vx, v.vz) || 1;
      Skid.scuff(hp ? hp[0] : v.pos.x + v.vx / sl * v.T.hl, v.pos.y, hp ? hp[2] : v.pos.z + v.vz / sl * v.T.hl, k, 1 + k);
      if (v.ws) for (const st of v.ws) if (st.c && st.px !== undefined) Skid.scuff(st.px, st.py, st.pz, k * 0.7, 0.6 + k * 0.5);   // v34.13 세워 둔 채 한 번도 안 움직인 차는 바퀴 접지점이 없음 (받히면 오류)
    }
    if (sp > 9) for (const r of riders(v)) applyDamage(r, (sp - 9) * 2.6 * (v.T.rideK || 1), 'impact', null, 'crash');   // v31 BRDM: 탑승자는 거의 안 다침
    Audio.crash && Audio.crash(v.pos, clamp(sp / 25, 0.15, 1), v.T.animal);
    if (G.player && G.player.veh === v) G.shake = Math.max(G.shake, clamp(sp / 30, 0.1, 0.9));
  }
  // v44 차량 난투 발사대로 날아가는 동안(내려앉을 때까지): 떨어지거나 부딪쳐도 다치지 않음 (v.fly — 10_dm_modes.js 가 켜고 끔)
  const flying = (v) => !!v.fly;
  // 땅에 박힌 충격 (VehPhys 가 잰 법선 속도): 서스펜션이 끝까지 눌린 착지 hitG · 차체(지붕·옆구리·범퍼)가 박힘 hitGr
  //  정상 주행(요철·내리막)은 서스펜션이 받아 여기까지 오지 않음. 떨어지면 3m 0% · 6m 6% · 10m 26% 쯤 (세단, 중력 20 기준)
  function groundHit(v, dt) {
    if (flying(v)) return;
    // 옆·지붕으로 누워 미끄러지면 긁히는 속도만큼 조금씩 (시속 90km 전복 뒤 수십 m 긁으면 내구도의 15~25%)
    if (v.scr > 0) {
      damage(v, v.scr * 9 * v.T.crash * dt, v.lastHitBy, 'crash');
      v.rScr = (v.rScr || 0) + v.scr * 0.9 * (v.T.rideK || 1) * dt;
      if (v.rScr >= 4) { for (const r of riders(v)) applyDamage(r, v.rScr, 'impact', null, 'fall'); v.rScr = 0; }
    }
    // 바퀴 범프스톱 > 6m/s · 바닥 > 5m/s · 지붕/옆면 > 3m/s 로 박힌 만큼만 (울퉁불퉁한 길은 바퀴·서스펜션이 받아낸다)
    //  바퀴가 끝까지 눌린 착지는 서스펜션이 이미 받아낸 뒤의 속도라 2.5배 · 차체가 땅에 박힌 건 벽에 박힌 것과 비슷하게 1.2배
    const a = v.hitG > 6 ? v.hitG - 6 : 0, b = v.hitGr > 5 ? v.hitGr - 5 : 0, c = v.hitGs > 3 ? v.hitGs - 3 : 0, k = Math.max(a, b, c); if (k <= 0) return;
    const sp = k + 6, hk = Math.max(b, c), dmg = Math.max(a * a * 2.5, hk * hk * 1.2) * v.T.crash;
    if (G.time - (v.impT || -9) < 0.25 && sp < (v.impS || 0) + 3) return;
    v.impT = G.time; v.impS = sp;
    if (v.dbg) v.dbg.push([+G.time.toFixed(2), 'ground', +v.hitG.toFixed(1), +v.hitGr.toFixed(1), +v.hitGs.toFixed(1), +dmg.toFixed(1)]);
    damage(v, dmg, v.lastHitBy, 'crash');
    if (k > 3) Skid.scuff(v.pos.x, v.pos.y, v.pos.z, clamp(k / 10, 0.3, 1), v.T.hl * 0.9);   // v34 세게 떨어지거나 구른 자리
    if (k > 2) for (const r of riders(v)) applyDamage(r, (k - 2) * 3.5 * (v.T.rideK || 1), 'impact', null, 'fall');   // 탄 사람도 같은 충격 기준 (BRDM 은 거의 안 다침)
    Audio.crash && Audio.crash(v.pos, clamp(sp / 22, 0.15, 1), false);
    if (G.player && G.player.veh === v) G.shake = Math.max(G.shake, clamp(sp / 26, 0.1, 0.9));
  }
  const physCtx = { impact: (v, sp, b) => { if (!(b && b.fence)) impact(v, sp, b); }, hooks: null };
  // v44 차량 난투: 꽁꽁 언 차(v.frzT)는 조종이 안 되고 미끄러지기만 · 따르릉 충격음(v.rvT)에 맞으면 핸들이 거꾸로 — 조종 값은 이 프레임에만 바꿨다 되돌림
  function physics(v, dt) {
    const fz = v.frzT > G.time, rv = v.rvT > G.time; if (!fz && !rv) return physics0(v, dt);
    const C = v.ctrl, s0 = C.steer, t0 = C.throttle, h0 = C.hand;
    if (fz) { C.steer = 0; C.throttle = 0; C.hand = false; C.jump = false; } else C.steer = -s0;
    physics0(v, dt); C.steer = s0; C.throttle = t0; C.hand = h0;
  }
  function physics0(v, dt) {
    if (!v.T.animal) {
      physCtx.hooks = boxHooks;
      VehPhys.step(v, dt, physCtx);
      groundHit(v, dt);
      regrid(v);
      return;
    }
    const sp = Math.hypot(v.vx, v.vz);
    const n = Math.max(1, Math.ceil(sp * dt / 0.45));
    for (let i = 0; i < n; i++) stepOnce(v, dt / n);
    // v34 말 점프: 땅을 딛고 있을 때 한 번 누르면 뛰어오름 (꼭대기 약 1.4m — 앞뒤로 다리를 접어 1.8m 담까지 넘음)
    v.jumpCd = Math.max(0, (v.jumpCd || 0) - dt);
    if (v.T.animal && v.ctrl.jump && v.onGround && v.driver && !v.dead && !v.jumpCd && v.depth < 0.5) { v.vy = Math.max(v.vy, 0) + 7.5; v.pos.y += 0.05; v.onGround = false; v.jumpCd = 0.45; v.jumpT = 0; Audio.hoof && Audio.hoof(v.pos, v.driver === G.player, 1); }
    v.ctrl.jump = false;
    // 수직: 지면을 따라가되, 둔덕을 빠르게 넘으면 뜬다
    const prevY = v.pos.y, wasGround = v.onGround, vyBefore = v.vy;
    ground(v, dt);
    v.vy -= GRAVITY * dt;
    v.pos.y += v.vy * dt;
    if (v.pos.y <= v.gy) {
      // 착지 충격 = 비탈에 수직인 속도만 (내리막을 달리던 속도는 빼고) · 착지 뒤 수직 속도는 비탈을 따라 (0 으로 만들면 비탈에서 다시 떨어져 덜컹거림)
      const slopeVy = (v.gy - (v.gyPrev !== undefined ? v.gyPrev : v.gy)) / Math.max(dt, 1e-3), rel = vyBefore - clamp(slopeVy, -25, 12);
      if (!wasGround && rel < -8 && !flying(v)) { const s = -rel; damage(v, (s - 8) ** 2 * 6 * v.T.crash, v.lastHitBy, 'crash'); if (s > 12) for (const r of riders(v)) applyDamage(r, (s - 12) * 6 * (v.T.rideK || 1), 'impact', null, 'fall'); Audio.crash && Audio.crash(v.pos, clamp(s / 20, 0.2, 1), v.T.animal); }
      v.pos.y = v.gy;
      v.vy = wasGround ? clamp((v.gy - prevY) / Math.max(dt, 1e-3), -25, 12) : clamp(slopeVy, -25, 0);
      v.onGround = true;
    } else v.onGround = false;
    v.gyPrev = v.gy;
    const k = clamp(dt * (v.onGround ? 10 : 2), 0, 1);
    v.pitch += (v.pitchT - v.pitch) * k; v.roll += (v.rollT - v.roll) * k;
    regrid(v);
  }

  // ---------- 차량끼리 ----------
  const _nn = [];
  const LEV = [1, 0.12];   // 차끼리 충돌 지렛대: 무게중심 높이 차이 × 1, 12cm 까지 (BRDM·UAZ 가 세게 옆구리를 받으면 세단이 넘어감)
  function vehVeh(a) {
    const Ta = a.T;
    for (const b of near(a.pos.x, a.pos.z, Ta.R + 6, _nn)) {
      // 같이 하기: 다른 기기가 움직이는 차(b)는 그쪽에서 vehVeh 를 돌리지 않으므로 번호 순서와 상관없이 여기서 맞부딪힘을 본다 (예전엔 기기마다 번호가 달라 양쪽 다 건너뛰기도)
      const bR = G.net && Net.vehRemote(b);
      if (b === a || (b.awake && b.id < a.id && !bR) || (b.dead && b.T.animal)) continue;
      if (G.dm && G.dm.pass && G.dm.pass(a, b)) continue;   // v44 차량 난투 유령 페달: 서로 그대로 통과
      const Tb = b.T, dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z;
      if (dx * dx + dz * dz > (Ta.R + Tb.R) ** 2 || Math.abs(a.pos.y - b.pos.y) > 2.2) continue;
      const fa = [Math.sin(a.yaw), Math.cos(a.yaw)], ra = [Math.cos(a.yaw), -Math.sin(a.yaw)], fb = [Math.sin(b.yaw), Math.cos(b.yaw)], rb = [Math.cos(b.yaw), -Math.sin(b.yaw)];
      const ca = [a.pos.x + fa[0] * Ta.zc, a.pos.z + fa[1] * Ta.zc], cb = [b.pos.x + fb[0] * Tb.zc, b.pos.z + fb[1] * Tb.zc], d = [ca[0] - cb[0], ca[1] - cb[1]];
      let best = 1e9, nx = 0, nz = 0, sep = false;
      for (const ax of [fa, ra, fb, rb]) {
        const pa = Math.abs(fa[0] * ax[0] + fa[1] * ax[1]) * Ta.hl + Math.abs(ra[0] * ax[0] + ra[1] * ax[1]) * Ta.hw;
        const pb = Math.abs(fb[0] * ax[0] + fb[1] * ax[1]) * Tb.hl + Math.abs(rb[0] * ax[0] + rb[1] * ax[1]) * Tb.hw;
        const dd = d[0] * ax[0] + d[1] * ax[1], o = pa + pb - Math.abs(dd);
        if (o <= 0) { sep = true; break; }
        if (o < best) { best = o; const sg = dd < 0 ? -1 : 1; nx = ax[0] * sg; nz = ax[1] * sg; }
      }
      if (sep) continue;
      const ma = Ta.mass, mb = b.dead ? 1e6 : Tb.mass, ka = mb / (ma + mb), kb = ma / (ma + mb);
      a.pos.x += nx * best * ka; a.pos.z += nz * best * ka; b.pos.x -= nx * best * kb; b.pos.z -= nz * best * kb;
      // v33 접점(두 차 사이)에서 충격량 — 모서리를 받히면 돈다. 높이는 각자 무게중심 가까이 (LEV):
      // 범퍼·문짝이 찌그러지며 힘을 넓게 받으므로, 높이 차이만큼 다 지렛대를 주면 옆구리만 받혀도 통째로 굴러 버린다.
      // 아주 세게 옆구리를 받히면 밀려 미끄러지는 타이어가 걸려 넘어간다
      const rig = !Ta.animal && !Tb.animal && a.q && b.q;
      const cy = rig ? (VehPhys.cgY(a) + VehPhys.cgY(b)) / 2 : a.pos.y + 0.8;
      const ya = rig ? VehPhys.cgY(a) + clamp((cy - VehPhys.cgY(a)) * LEV[0], -LEV[1], LEV[1]) : cy, yb = rig ? VehPhys.cgY(b) + clamp((cy - VehPhys.cgY(b)) * LEV[0], -LEV[1], LEV[1]) : cy;
      // 접점: a 가 b 쪽(-n)으로 가장 나간 모서리 (면이 거의 맞닿으면 그 면 가운데) + 겹친 깊이의 반
      const an = fa[0] * nx + fa[1] * nz, rn = ra[0] * nx + ra[1] * nz, sf = Math.abs(an) < 0.25 ? 0 : an > 0 ? -1 : 1, sr = Math.abs(rn) < 0.25 ? 0 : rn > 0 ? -1 : 1;
      const px = ca[0] + fa[0] * Ta.hl * sf + ra[0] * Ta.hw * sr + nx * best * 0.5, pz = ca[1] + fa[1] * Ta.hl * sf + ra[1] * Ta.hw * sr + nz * best * 0.5;
      let vr;
      if (rig) {
        const va = [a.vx + a.w.y * (pz - a.pos.z) - a.w.z * (ya - VehPhys.cgY(a)), a.vz + a.w.x * (ya - VehPhys.cgY(a)) - a.w.y * (px - a.pos.x)];
        const vb = [b.vx + b.w.y * (pz - b.pos.z) - b.w.z * (yb - VehPhys.cgY(b)), b.vz + b.w.x * (yb - VehPhys.cgY(b)) - b.w.y * (px - b.pos.x)];
        vr = (va[0] - vb[0]) * nx + (va[1] - vb[1]) * nz;
      } else vr = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
      if (vr < 0) {
        if (rig) {
          const K = VehPhys.kAt(a, px, ya, pz, nx, 0, nz) + (b.dead ? 0 : VehPhys.kAt(b, px, yb, pz, nx, 0, nz)), j = -(1.2 * vr) / K;
          VehPhys.impulse(a, px, ya, pz, nx * j, 0, nz * j); if (!b.dead) VehPhys.impulse(b, px, yb, pz, -nx * j, 0, -nz * j);
        } else {
          const j = -(1.2 * vr) / (1 / ma + 1 / mb);
          a.vx += j / ma * nx; a.vz += j / ma * nz; if (!b.dead) { b.vx -= j / mb * nx; b.vz -= j / mb * nz; }
        }
        // v35 차량 난투: 들이받은 상대 운전자가 이 차를 부순 것으로 (다른 팀만 — 같은 팀이면 폭발 때 운전자가 다치지 않게 되므로)
        if (G.dm && G.dm.vehLock && !b.dead) { const da = a.driver || a.lastDriver, db = b.driver || b.lastDriver; if (da && db && da.team !== db.team) { b.lastHitBy = da; a.lastHitBy = db; } }
        // 속도가 바뀌는 만큼 다친다: 가벼운 쪽이 많이 (예전엔 거꾸로라 BRDM 이 세단을 받으면 BRDM 이 더 세게 받은 걸로 쳤음)
        //  같이 하기: 운전자가 있는 다른 기기 차는 그 기기가 같은 맞부딪힘을 보고 스스로 다친다 (여기서도 주면 두 번)
        impact(a, -vr * ka * 1.6, null); if (!b.dead && !(bR && b.driver)) impact(b, -vr * kb * 1.6, null);
        if (G.dm && G.dm.ramDmg && !b.dead) G.dm.ramDmg(a, b, -vr, ka, kb, nx, nz, fa, fb);   // v35 차량 난투: 들이받기 피해 (옆구리 > 뒤 > 앞 — 10_dm_modes.js)
      }
      if (!b.dead) { b.awake = true; b.sleepT = 0; regrid(b); }
    }
  }
  // ---------- 사람과 충돌 ----------
  // 움직이는 차량이 사람을 치면 피해 + 튕겨냄
  function runOver(v) {
    const T = v.T, sp = Math.hypot(v.vx, v.vz); if (sp < 0.5) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const cx = v.pos.x + fx * T.zc, cz = v.pos.z + fz * T.zc;
    for (const c of CHARS) {
      if (!c.alive || c.veh || c.mode !== 'ground') continue;
      const dx = c.pos.x - cx, dz = c.pos.z - cz; if (dx * dx + dz * dz > (T.R + 1) ** 2) continue;
      if (c.pos.y > v.pos.y + T.H || c.pos.y + 1.6 < v.pos.y + 0.2) continue;
      const lz = dx * fx + dz * fz, lx = dx * rx + dz * rz, pz = T.hl + CHAR_R - Math.abs(lz), px = T.hw + CHAR_R - Math.abs(lx);
      if (pz <= 0 || px <= 0) continue;
      // 상대 속도(차가 사람 쪽으로)
      const nx = px < pz ? rx * Math.sign(lx) : fx * Math.sign(lz), nz = px < pz ? rz * Math.sign(lx) : fz * Math.sign(lz);
      const rel = -((c.vel.x - v.vx) * nx + (c.vel.z - v.vz) * nz);
      if (rel > 3 && G.time - (c.runT || -9) > 0.7) {
        c.runT = G.time;
        applyDamage(c, (rel - 2.5) * T.hit, 'impact', v.driver || v.lastDriver, 'veh');
        c.vel.x = v.vx * 0.9 + nx * 3; c.vel.z = v.vz * 0.9 + nz * 3; c.vel.y = Math.min(7, 2 + rel * 0.25); c.onGround = false;
        v.vx *= 0.93; v.vz *= 0.93;
        Audio.impact(c.pos, true);
      }
      const push = Math.min(px, pz) + 0.02;
      c.pos.x += nx * push; c.pos.z += nz * push;
    }
  }
  // 걷는 사람이 서 있는 차량에 막힘 (collideChar에서 호출)
  function pushChar(c) {
    if (!list.length || c.veh) return;
    for (const v of near(c.pos.x, c.pos.z, 6)) {
      if (v.dead && v.T.animal) continue;
      const T = v.T; if (c.pos.y > v.pos.y + T.H - 0.2 || c.pos.y + c.height < v.pos.y + 0.3) continue;
      const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
      const dx = c.pos.x - (v.pos.x + fx * T.zc), dz = c.pos.z - (v.pos.z + fz * T.zc);
      const lz = dx * fx + dz * fz, lx = dx * rx + dz * rz, pz = T.hl + CHAR_R - Math.abs(lz), px = T.hw + CHAR_R - Math.abs(lx);
      if (pz <= 0 || px <= 0) continue;
      if (px < pz) { const s = Math.sign(lx) || 1; c.pos.x += rx * s * px; c.pos.z += rz * s * px; const vn = c.vel.x * rx * s + c.vel.z * rz * s; if (vn < 0) { c.vel.x -= vn * rx * s; c.vel.z -= vn * rz * s; } }
      else { const s = Math.sign(lz) || 1; c.pos.x += fx * s * pz; c.pos.z += fz * s * pz; const vn = c.vel.x * fx * s + c.vel.z * fz * s; if (vn < 0) { c.vel.x -= vn * fx * s; c.vel.z -= vn * fz * s; } }
    }
  }

  // ---------- 총탄·시야 ----------
  const _ray = { t: Infinity, v: null }, lo = new Float64Array(3), ld = new Float64Array(3);
  // 차체 회전 행렬 (열 = 로컬 x·y·z 의 월드 방향) — 화면에 그린 자세(yaw·pitch·roll)와 같게
  const _rm = new Float64Array(9), _re = new THREE.Euler(0, 0, 0, 'YXZ'), _rq = new THREE.Quaternion();
  function rmat(v) {
    _re.set(-v.pitch, v.yaw, v.roll + (v.lean || 0), 'YXZ'); _rq.setFromEuler(_re);
    const x = _rq.x, y = _rq.y, z = _rq.z, w = _rq.w;
    _rm[0] = 1 - 2 * (y * y + z * z); _rm[1] = 2 * (x * y + z * w); _rm[2] = 2 * (x * z - y * w);
    _rm[3] = 2 * (x * y - z * w); _rm[4] = 1 - 2 * (x * x + z * z); _rm[5] = 2 * (y * z + x * w);
    _rm[6] = 2 * (x * z + y * w); _rm[7] = 2 * (y * z - x * w); _rm[8] = 1 - 2 * (x * x + y * y);
    return _rm;
  }
  function ray(ox, oy, oz, dx, dy, dz, maxD, except) {
    _ray.t = Infinity; _ray.v = null;
    for (const v of list) {
      if (v === except || (v.dead && v.T.animal && v.deadT > 1)) continue;
      const T = v.T, cx = v.pos.x - ox, cy = v.pos.y + 1 - oy, cz = v.pos.z - oz, along = cx * dx + cy * dy + cz * dz;
      if (along < -T.R - 1 || along > maxD + T.R + 1) continue;
      const px = cx - dx * along, py = cy - dy * along, pz = cz - dz * along;
      if (px * px + py * py + pz * pz > (T.R + 1.2) ** 2) continue;
      // 차량 로컬 좌표 (v33 기울기·뒤집힘까지 — 차체 회전의 역)
      const m = rmat(v), qx = ox - v.pos.x, qy = oy - v.pos.y, qz = oz - v.pos.z;
      lo[0] = qx * m[0] + qy * m[1] + qz * m[2]; lo[1] = qx * m[3] + qy * m[4] + qz * m[5]; lo[2] = qx * m[6] + qy * m[7] + qz * m[8];
      ld[0] = dx * m[0] + dy * m[1] + dz * m[2]; ld[1] = dx * m[3] + dy * m[4] + dz * m[5]; ld[2] = dx * m[6] + dy * m[7] + dz * m[8];
      for (const hb of (vRide(v, 'hb') || T.hitBoxes)) {
        let t0 = 0, t1 = Math.min(maxD, _ray.t), ok = true;
        for (let a = 0; a < 3 && ok; a++) {
          const lo0 = hb[a], hi0 = hb[a + 3];
          if (Math.abs(ld[a]) < 1e-9) { if (lo[a] < lo0 || lo[a] > hi0) ok = false; continue; }
          let ta = (lo0 - lo[a]) / ld[a], tb = (hi0 - lo[a]) / ld[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
          if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) ok = false;
        }
        if (ok && t0 < _ray.t && t0 > 0.05) { _ray.t = t0; _ray.v = v; }
      }
    }
    return _ray;
  }

  // ---------- 피해·파괴 ----------
  function damage(v, dmg, attacker, cause) {
    if (v.dead || dmg <= 0) return;
    if (v.prot && v.prot > G.time) return;   // v35 차량 난투: 막 받은 차는 잠깐 보호
    if (G.net && Net.vehRemote(v)) { Net.vehHit(v, dmg, attacker, cause); return; } // 다른 기기가 움직이는 차량: 그 기기가 판정
    const rk = cause === 'pzf' || (cause === 'mortar' && dmg >= 1e5);   // v31.1 박격포탄 직격(1e6)도 판처파우스트 직격처럼
    if (v.T.pzfK && rk) dmg = v.T.hp * v.T.pzfK;   // v31 BRDM: 판처파우스트 직격도 한 번에 터지지 않음
    else if (v.T.armor && cause !== 'crash') dmg *= v.T.armor;  // 장갑: 총탄·폭발 피해를 줄임 (충돌은 crash 계수로 따로)
    if (G.dm && G.dm.vehDmgK) dmg *= G.dm.vehDmgK(v, attacker, cause);   // v36 차량 난투: 차종 특징 · 능력(강철 범퍼)
    // v36 차량 난투: 같은 팀이 낸 피해(같은 편 차의 폭발 등)는 '마지막으로 친 사람'이 되지 않음 — 터지면 그 팀 점수가 되거나, 같은 편 피해라 운전자가 살아남아 차 밖에 서 있던 것
    v.hp -= dmg; if (attacker && !(G.dm && G.dm.vehLock && v.derbyTeam !== undefined && attacker.team === v.derbyTeam)) v.lastHitBy = attacker;
    v.awake = true; v.sleepT = 0; if (dmg > 0) v.dmgT = G.time;   // v44 마지막으로 다친 때 (차량 난투 자전거 저절로 회복)
    if (attacker) for (const r of riders(v)) if (r.brain && attacker !== r && !sameTeam(attacker, r)) r.brain.onDamaged(attacker, cause);
    if (v.hp <= 0) {
      v.hp = 0;
      if (v.T.animal) { if (G.dm && G.dm.animalDown && G.dm.animalDown(v)) return; kill(v); return; }   // v37 차량 난투: 말은 쓰러지기 전에 「최후의 돌격」
      if (v.T.frail) { smash(v); return; }   // 초대규모 2부 자전거: 불·폭발 없이 부서져 쓰러짐
      if (rk && !v.T.pzfK) { explode(v); return; }   // 판처파우스트 직격: 불붙는 시간 없이 바로 폭발
      if (v.burnT <= 0) { v.burnT = 3.6; if (G.player && G.player.veh === v) HUD.toast(G.dm && G.dm.vehLock ? '차에 불이 붙었습니다! 곧 폭발합니다 — 적에게 돌진해 함께 날려 버리세요' : '차량에 불이 붙었습니다! 곧 폭발합니다 — 내리세요 (F)', 'warn'); }
    }
  }
  function kill(v) { // 말: 쓰러짐
    v.dead = true; v.deadT = 0; v.awake = true; v.ctrl.throttle = 0;
    // v37 차량 난투: 말이 곧 목숨 — 탄 사람도 탈락 (말을 쓰러뜨린 사람의 킬 · 같은 편이면 누구의 킬도 아님)
    const dk = G.dm && G.dm.vehLock && v.derbyTeam !== undefined, by = v.lastHitBy;
    for (const d of riders(v)) { exit(d, false, true); if (dk) applyDamage(d, 1e4, 'impact', by && by.team === d.team ? null : by, 'horse'); else applyDamage(d, 8, 'impact', null, 'fall'); }
    Audio.death(v.pos);
  }
  // 초대규모 2부 자전거: 부서지면 넘어짐 (균형을 잃고 물리로 쓰러짐 · 바퀴 살·부품이 튐) — 탄 사람은 떨어지며 조금 다침. 다른 기기에는 'vboom' 으로 (netBoom 이 여기로)
  function smash(v, remote) {
    if (G.net && !remote) Net.ev({ k: 'vboom', n: v.nid });
    const own = !!(G.player && G.player.veh === v);
    v.dead = true; v.burnT = 0; v.awake = true; v.sleepT = 0; v.deadT = 0; v.ctrl.throttle = 0; v.smashT = G.time;
    // v44 차량 난투: 자전거가 곧 목숨 — 탄 사람도 탈락 (부순 사람의 킬 · 같은 편이면 누구의 킬도 아님)
    const dk = G.dm && G.dm.vehLock && v.derbyTeam !== undefined, by = v.lastHitBy;
    for (const d of riders(v)) { if (remote && d.net && !d.net.mine) continue; exit(d, false, true); if (!remote) { if (dk) applyDamage(d, 1e4, 'impact', by && by.team === d.team ? null : by, 'bikex'); else applyDamage(d, 6, 'impact', null, 'fall'); } }
    Audio.bike && Audio.bike('smash', v.pos, own);
    for (let i = 0; i < 4; i++) FX.puff(v.pos.x + rnd(-0.4, 0.4), v.pos.y + 0.5, v.pos.z + rnd(-0.6, 0.6), 0x6c6862, 0.35, 0.5, 1.2, 0.5);
  }
  function explode(v) {
    if (G.net) Net.ev({ k: 'vboom', n: v.nid });
    v.dead = true; v.burnT = 0; v.awake = !v.T.animal; v.sleepT = 0; v.vx *= 0.3; v.vz *= 0.3;   // v33 부서진 차도 땅에 떨어져 멈출 때까지 (공중에서 터져도 떠 있지 않게)
    const x = v.pos.x, y = v.pos.y + 0.8, z = v.pos.z, by = v.lastHitBy;
    FX.blast(x, y, z, null, 1.15, true); Audio.explosion({ x, y, z }, 1.25);   // v21: 큰 폭발(불붙은 조각·잔불 많이)
    G.noises.push({ x, y, z, t: G.time, r: 300, by, kind: 'blast' });
    // v36 차량 난투: 차가 곧 목숨 — 친 사람이 같은 팀(같은 편 피해는 0)이거나 없어도 탄 사람은 반드시 탈락 (그땐 누구의 킬도 아님)
    const dk = G.dm && G.dm.vehLock;
    for (const d of riders(v)) { const k = dk && by && by.team === d.team ? null : by; applyDamage(d, dk ? 1e4 : BLAST_DMG.veh, 'impact', k, 'vexp'); if (d.veh) exit(d, false, true); }
    for (const c of CHARS) {
      if (!c.alive || c.mode !== 'ground' || sealed(c)) continue;   // v31 다른 BRDM 안은 안전 (이 차에 탄 사람은 위 riders 에서 이미)
      c.chest(_v); const d = Math.hypot(_v.x - x, _v.y - y, _v.z - z); if (d > 8) continue;
      const cover = losClear(x, y + 0.4, z, _v.x, _v.y, _v.z) ? 1 : 0.2;
      applyDamage(c, BLAST_DMG.vehNear * Math.pow(1 - d / 8, 1.2) * cover, 'blast', by, 'vexp');
    }
    blast(x, y, z, 7, 500, by, v);
    VehModels.wreck(v.P); v.P.root.position.y -= 0.12;
    v.smokeT = 30;
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (d < 60) G.shake = Math.max(G.shake, (1 - d / 60) * 1.4); }
  }
  // 폭발(수류탄·차량)이 주변 차량에 주는 피해
  function blast(x, y, z, r, dmg, owner, except) {
    for (const v of near(x, z, r + 3)) {
      if (v === except || v.dead) continue;
      const d = Math.hypot(v.pos.x - x, v.pos.y + 0.8 - y, v.pos.z - z); if (d > r + 1.5) continue;
      damage(v, dmg * clamp(1 - (d - 1.5) / r, 0, 1), owner, 'blast');
    }
  }

  // 다른 기기에서 폭발한 차량: 보이기만 (피해는 그쪽이 판정)
  function netBoom(v) {
    if (v.T.frail) { smash(v, true); return; }
    v.dead = true; v.burnT = 0; v.awake = false; v.vx = v.vz = 0;
    const x = v.pos.x, y = v.pos.y + 0.8, z = v.pos.z;
    FX.blast(x, y, z, null, 1.15, true); Audio.explosion({ x, y, z }, 1.25);
    G.noises.push({ x, y, z, t: G.time, r: 300, by: v.lastHitBy, kind: 'blast' });
    for (const d of riders(v)) if (!d.net || d.net.mine) exit(d, false, true);
    VehModels.wreck(v.P); v.P.root.position.y -= 0.12; v.smokeT = 30;
    if (G.player && G.player.alive) { const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z); if (d < 60) G.shake = Math.max(G.shake, (1 - d / 60) * 1.4); }
  }
  // ---------- 탑승 ----------
  function nearestEnterable(c, r = 2.2) {
    let best = null, bd = r;
    for (const v of near(c.pos.x, c.pos.z, 8)) {
      if (v.dead || !freeSeats(v) || v.burnT > 0 || v.flip || v.rightT > 0) continue;   // 뒤집힌 차는 먼저 세워야 탐
      const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
      const dx = c.pos.x - (v.pos.x + fx * T.zc), dz = c.pos.z - (v.pos.z + fz * T.zc), lz = dx * fx + dz * fz, lx = dx * rx + dz * rz;
      const ex = Math.max(0, Math.abs(lx) - T.hw), ez = Math.max(0, Math.abs(lz) - T.hl), d = Math.hypot(ex, ez);
      if (Math.abs(c.pos.y - v.pos.y) > 1.6) continue;
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  // ---------- 사람 팀원 우선 (v20) ----------
  //  봇 팀원이 동승석을 모두 차지해 같이 하는 친구가 못 타던 문제: 꽉 찬 차라도 같은 팀 봇이 앉은 자리는 사람에게 비켜 준다
  const isBotChar = (o) => !!o && (!o.human || !!o.botized);
  function botSeatFor(v, c) { for (let i = v.seats.length - 1; i > 0; i--) { const o = v.seats[i]; if (o && o !== c && o.alive && isBotChar(o) && o.team === c.team) return i; } return -1; }
  // 봇 하나를 내리게 해 자리를 비운다 (그 봇이 이 기기에서 움직일 때만 — 파티원 기기는 방장에게 'vseat' 로 요청)
  function yieldSeat(v, c) {
    const i = botSeatFor(v, c); if (i < 0) return false;
    const b = v.seats[i]; if (G.net && !Net.mine(b)) return false;
    exit(b, true, true);
    if (b.brain) { b.brain.vehTarget = null; b.brain.boardBlockT = G.time + 10; b.brain.setState('EXPLORE'); }
    return true;
  }
  // 탈 수 있는 차: 빈자리가 있거나, 같은 팀 봇이 앉아 있어 비켜 받을 수 있는 차
  function nearestBoardable(c, r = 2.2) {
    const v = nearestEnterable(c, r); if (v) return v;
    let best = null, bd = r;
    for (const o of near(c.pos.x, c.pos.z, 8)) {
      if (o.dead || o.burnT > 0 || o.flip || o.rightT > 0 || botSeatFor(o, c) < 0 || Math.abs(c.pos.y - o.pos.y) > 1.6) continue;
      const T = o.T, fx = Math.sin(o.yaw), fz = Math.cos(o.yaw), rx = Math.cos(o.yaw), rz = -Math.sin(o.yaw);
      const dx = c.pos.x - (o.pos.x + fx * T.zc), dz = c.pos.z - (o.pos.z + fz * T.zc), lz = dx * fx + dz * fz, lx = dx * rx + dz * rz;
      const d = Math.hypot(Math.max(0, Math.abs(lx) - T.hw), Math.max(0, Math.abs(lz) - T.hl)); if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  // 사람이 타기: 빈자리면 바로, 아니면 봇에게 자리를 받아서 (파티원 기기는 방장에게 요청하고 잠시 기다림)
  function board(c, v) {
    if (freeSeats(v)) return enter(c, v) ? 'in' : false;
    if (yieldSeat(v, c)) return enter(c, v) ? 'in' : false;
    if (G.net && botSeatFor(v, c) >= 0) { Net.ev({ k: 'vseat', n: v.nid, c: c.id }, Net.state.cfg.host); c.pendingBoard = { v, until: G.time + 2.5 }; return 'wait'; }
    return false;
  }
  // seat: 원하는 좌석(없으면 운전석이 비면 운전석, 아니면 첫 빈 동승석). passengerOnly: 봇 팀원은 동승석만
  function enter(c, v, seat, passengerOnly) {
    if (!v || v.dead || c.veh || c.knocked || !c.alive || v.burnT > 0) return false;
    let i = seat !== undefined ? seat : (!v.seats[0] && !passengerOnly ? 0 : v.seats.findIndex((s, k) => !s && k > 0));
    if (i < 0 || i >= v.seats.length || v.seats[i]) return false;
    if (c.revive) cancelRevive(c, true);
    v.seats[i] = c; c.seat = i; c.veh = v; v.awake = true; v.sleepT = 0;
    if (i === 0) { v.driver = c; v.lastDriver = c; applyDriverSkin(v, c); }
    c.cycle = null; c.heal = null; c.throwMode = null; c.vault = null; c.rollT = 0; c.aiming = false; c.sprint = false; c.stance = 'stand'; c.vel.set(0, 0, 0); c.burstQ = 0;
    if (i === 0) { c.rl = null; v.ctrl.throttle = 0; v.ctrl.steer = 0; v.ctrl.hand = false; }
    c.setVisibleGear(); syncRider(v);
    if (c.isPlayer) {
      HUD.toast(i === 0 ? `${v.T.name} 운전 · 최고 속도 ${v.T.kmh}km/h` + (v.T.closed ? ' · 장갑 차체: 총알이 안에 닿지 않음' : '') : v.T.closed ? `${v.T.name} ${i + 1}번 좌석 — 닫힌 장갑 차체 (총알이 닿지 않지만 사격할 수 없음)` : `${v.T.name} ${i + 1}번 좌석 — 조준하면 창밖으로 몸을 내밀어 사격`, 'ok');
      c.yaw = v.yaw; c.pitch = -0.12; Cam.vLookT = -9; Audio.vehDoor && Audio.vehDoor(v.T.animal);
      // v42.3 로비 캐릭터 뒤에 세울 「마지막으로 건드린 차량」 (10_lobbies_garage.js)
      if (SETTINGS.lveh !== v.type && VEH_SKIN_TYPES[v.type]) { SETTINGS.lveh = v.type; saveSettings(); }
    }
    return true;
  }
  // 차량 스킨: 스킨을 가진 사람이 운전석에 앉으면 그 차량이 스킨 모양으로 바뀌고, 내린 뒤에도 유지된다
  //  (모양만 바뀜 — 좌석·물리·내구도는 그대로). 같이 하기는 파티원 외형 묶음(look.veh)으로 모든 기기에서 같게
  //  v27 업그레이드 스킨: 운전자의 레벨(c.evo — 파티원은 외형 묶음 look.ev)로 그 단계 외형. 같은 스킨이라도 레벨이 다르면 다시 입힘
  function applyDriverSkin(v, c) {
    const id = c.vlook && c.vlook[v.type];
    const lv = id && c.evo && c.evo[id] ? c.evo[id] | 0 : 0;
    if (id && VehModels.has(id) && (v.skin !== id || (v.evoLv | 0) !== lv)) setSkin(v, id, lv);
    if (id && v.skin === id) paint(v, c.vpaint && c.vpaint[id]);   // v41 도색: 운전자가 고른 색 · 고급 도색 · 무늬 (외형 묶음 look.vp — 모든 기기에서 같게)
  }
  // v44.11 경기 중에 실제 차 모델을 다 받으면: 그 스킨을 낀 사람이 몰고 있는(기본 모양으로 달리던) 차를 받은 모양으로
  //  (데스매치 모드는 차에 표시등 · 장비를 붙여 두므로 바꾸지 않음 — 다음에 탈 때)
  function skinReady(id) { if (!scene || G.dm) return; for (const v of list) if (v.driver && !v.dead && v.skin !== id && v.driver.vlook && v.driver.vlook[v.type] === id) applyDriverSkin(v, v.driver); }
  function paint(v, ch) { VehPaint.set(v.P, ch); v.vp = VehPaint.pack(VehPaint.norm(v.skin, ch)); }
  function setSkin(v, id, lv = 0) {
    const old = v.P, P = VehModels.instance(v.type, id || null, lv);
    P.root.position.copy(old.root.position); P.root.rotation.copy(old.root.rotation); P.root.visible = old.root.visible;
    if (scene) { scene.remove(old.root); scene.add(P.root); }
    v.P = P; v.skin = id || null; v.evoLv = id ? lv | 0 : 0; v.vp = null;
    if (v.dead) { VehModels.wreck(P); P.root.position.y -= 0.12; }
    VehModels.setShadows(P, !!old.shadowOn);
    syncMesh(v);
    if (v.seats.some(Boolean)) syncRider(v);
    if (G.player && v.driver === G.player) HUD.toast(`${VSKINS[id] ? VSKINS[id].name : v.T.name} 스킨` + (lv ? ` · LEVEL ${lv}` : ''), 'ok');
  }
  // 다음 빈 좌석으로 옮기기 (운전석 포함 순환) · quiet: 알림·문 소리 없이 (같이 하기 좌석 겹침 정리 — 10_net.js seatYield)
  function switchSeat(c, quiet) {
    const v = c.veh; if (!v) return false;
    const n = v.seats.length;
    for (let k = 1; k < n; k++) {
      const i = (c.seat + k) % n; if (v.seats[i]) continue;
      v.seats[c.seat] = null; if (c.seat === 0) { v.driver = null; v.ctrl.throttle = 0; v.ctrl.steer = 0; v.ctrl.hand = false; }
      v.seats[i] = c; c.seat = i; if (i === 0) { v.driver = c; v.lastDriver = c; c.rl = null; applyDriverSkin(v, c); }
      c.aiming = false; c.setVisibleGear(); syncRider(v);
      if (c.isPlayer && !quiet) { HUD.toast(i === 0 ? '운전석' : `${i + 1}번 좌석 — 조준하면 창밖으로 몸을 내밀어 사격`, 'info'); Audio.vehDoor && Audio.vehDoor(v.T.animal); }
      return true;
    }
    if (c.isPlayer && !quiet) HUD.toast('빈 좌석이 없습니다', 'warn');
    return false;
  }
  // 내리기: 운전석 쪽 → 반대쪽 → 앞 → 뒤 순으로 빈자리
  function exit(c, quiet, forced) {
    const v = c.veh; if (!v) return false;
    if (!forced && c.alive && G.dm && G.dm.vehLock) { if (c.isPlayer && !quiet) HUD.toast('차량 난투에서는 내릴 수 없습니다 — 뒤집히면 ' + (IS_TOUCH ? '「세우기」' : 'R 키') + '로 다시 세우세요', 'warn'); return false; }   // v35 차량 난투: 차가 곧 목숨
    const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const st = vSeats(v)[c.seat || 0] || T.seat, side = st[0] < 0 ? -1 : 1; // 내 좌석 쪽 문으로 먼저
    const cand = [[side * (T.hw + 0.7), st[2]], [-side * (T.hw + 0.7), st[2]], [0, T.zc + T.hl + 0.7], [0, T.zc - T.hl - 0.7], [T.hw + 1.4, 0], [-(T.hw + 1.4), 0]];
    let spot = null;
    const vy = T.animal || !v.q ? v.pos.y : Math.min(v.pos.y, VehPhys.cgY(v) - 0.3);   // v33 뒤집히면 차체 원점이 지붕 쪽(땅 위 2m)이라 무게중심으로 잼
    for (const [lx, lz] of cand) {
      const x = v.pos.x + rx * lx + fx * lz, z = v.pos.z + rz * lx + fz * lz, g = groundAt(x, z, vy + 0.6);
      if (Math.abs(g - vy) > 1.5 || g < WATER_Y - 1.2) continue;
      queryBoxes(x - 0.6, z - 0.6, x + 0.6, z + 0.6, _b);
      let ok = true; for (const b of _b) if (b.y1 > g + STEP_H && b.y0 < g + 1.7 && x > b.x0 - CHAR_R && x < b.x1 + CHAR_R && z > b.z0 - CHAR_R && z < b.z1 + CHAR_R) { ok = false; break; }
      if (ok) { spot = [x, g, z]; break; }
    }
    if (!spot && !forced) { if (c.isPlayer && !quiet) HUD.toast('내릴 자리가 없습니다', 'warn'); return false; }
    if (!spot) spot = [v.pos.x, Math.max(v.pos.y, vy) + T.H, v.pos.z];
    const sp = Math.hypot(v.vx, v.vz);
    const si = c.seat || 0; if (v.seats[si] === c) v.seats[si] = null; c.veh = null; c.seat = 0;
    if (v.driver === c) { v.driver = null; v.ctrl.throttle = 0; v.ctrl.steer = 0; v.ctrl.hand = false; }
    c.pos.set(spot[0], spot[1], spot[2]); c.vel.set(v.vx * 0.5, 0, v.vz * 0.5); c.onGround = true;
    c.bodyYaw = v.yaw; c.root.rotation.set(0, v.yaw, 0); c.root.rotation.order = 'XYZ'; c.rig.neck.rotation.y = 0;
    c.setVisibleGear();
    if (sp > 7 && c.alive) applyDamage(c, (sp - 7) * 6, 'impact', null, 'fall');
    if (c.isPlayer && !quiet) Audio.vehDoor && Audio.vehDoor(T.animal);
    return true;
  }
  const _seat = new THREE.Vector3();
  function syncRider(v) {
    const T = v.T; let done = false;
    for (let i = 0; i < v.seats.length; i++) {
      const c = v.seats[i]; if (!c) continue;
      if (!done) { v.P.root.updateMatrixWorld(true); done = true; }
      // 창밖으로 몸 내밀기(동승석 사격): 창 쪽으로 0.45m · 창틀 쪽으로 0.22m (04_motion.js poseRider 의 leanK)
      const st = vSeats(v)[i], lk = i > 0 && c.leanK ? smoothstep01(c.leanK) * (v.type === 'pickup' && i >= 2 ? 0.4 : 1) : 0, ls = st[0] < 0 ? -1 : 1;
      _seat.set(st[0] + ls * 0.45 * lk, st[1] - 0.9 + 0.22 * lk, st[2]); v.P.body.localToWorld(_seat);
      c.pos.copy(_seat); c.vel.set(v.vx, v.vy, v.vz); c.bodyYaw = v.yaw; c.onGround = true; c.inWater = false;
      if (!c.isPlayer && i === 0) c.yaw = v.yaw;
    }
  }
  // 탑승 자세 (animateChar 대신)
  function animateRider(c, dt) { poseRider(c, c.veh, dt); }

  // ---------- 매 프레임 ----------
  function syncMesh(v) {
    const P = v.P;
    P.root.position.copy(v.pos); P.root.rotation.order = 'YXZ'; P.root.rotation.set(-v.pitch, v.yaw, v.roll + v.lean);
    if (v.T.animal) return;
    if (v.dead && !v.T.frail) P.root.position.y -= 0.12;   // 부서진 차: 바퀴가 터져 주저앉음
    VehPhys.wheelVis(v);   // 서스펜션만큼 바퀴가 오르내림
    for (const w of P.wheels) w.rotation.x = v.wheelRot;
    const ang = v.steer * (v.T.steerMax || 0.5);
    for (const s of P.steerPivots) s.rotation.y = -ang;
    if (v.T.pedal) BikeRide.sync(v, ang);
  }
  function animateHorse(v, dt) {
    const P = v.P, sp = Math.abs(v.f);
    if (P.skel) { HorseAnim.animate(v, dt); return; }   // 초대규모 2부: 뼈대 말 — 평보 · 속보 · 구보 · 습보 · 점프 · 쓰러짐 (08_vehicle_horse.js)
    if (v.dead) { // 쓰러짐
      v.deadT += dt; const k = clamp(v.deadT / 0.7, 0, 1);
      P.body.rotation.z = smoothstep01(k) * 1.45; P.body.position.y = -smoothstep01(k) * 0.55;
      for (const L of P.legs) { L.hip.rotation.x = (L.front ? -0.3 : 0.3) * k; L.knee.rotation.x = 0.4 * k; }
      return;
    }
    // 걸음 → 속보 → 구보: 속도에 따라 다리 위상·진폭
    v.phase += sp * dt * (sp > 9 ? 1.05 : 1.55) * (v.f < 0 ? -1 : 1);
    const gal = clamp((sp - 6) / 5, 0, 1), amp = clamp(sp / 4, 0, 1) * (0.45 + gal * 0.25);
    const offs = [0, Math.PI, Math.PI * 0.5 + gal * 0.3, Math.PI * 1.5 + gal * 0.3];
    P.legs.forEach((L, i) => {
      const ph = v.phase + (gal > 0.5 ? [0, 0.35, 2.4, 2.75][i] : offs[i]);
      const sw = Math.sin(ph) * amp;
      L.hip.rotation.x = sw * (L.front ? 1 : 0.9);
      L.knee.rotation.x = (L.front ? 1 : -0.6) * Math.max(0, -Math.cos(ph)) * amp * 1.3;
    });
    P.body.position.y = Math.abs(Math.sin(v.phase)) * 0.06 * amp;
    P.body.rotation.x = Math.sin(v.phase) * 0.04 * gal;
    // v34 점프 중: 앞다리를 접어 올리고 뒷다리를 뒤로 뻗었다가, 내려올 때 앞다리를 내밀어 착지
    v.airK = clamp((v.airK || 0) + (v.onGround ? -dt * 7 : dt * 6), 0, 1);
    if (v.airK > 0) {
      const up = v.vy > 0 ? 1 : 0, a = smoothstep01(v.airK);
      P.legs.forEach((L) => { const hp = L.front ? (up ? -0.95 : -0.35) : (up ? 0.75 : 0.45), kn = L.front ? (up ? 1.5 : 0.5) : -0.35; L.hip.rotation.x = lerp(L.hip.rotation.x, hp, a); L.knee.rotation.x = lerp(L.knee.rotation.x, kn, a); });
      P.body.rotation.x = lerp(P.body.rotation.x, clamp(-v.vy * 0.035, -0.22, 0.22), a); P.neck.rotation.x = lerp(P.neck.rotation.x, -0.35, a);
    }
    P.neck.rotation.x = Math.sin(v.phase + 0.6) * 0.12 * amp - gal * 0.15;
    v.tailT = (v.tailT || 0) + dt;
    P.tail.rotation.x = -0.25 - gal * 0.5 + Math.sin(v.tailT * 1.7) * 0.06; P.tail.rotation.z = Math.sin(v.tailT * 1.1) * 0.15;
    // 발굽 소리
    if (sp > 0.8) { v.stepAcc += sp * dt; const stride = gal > 0.5 ? 0.9 : 0.75; if (v.stepAcc > stride) { v.stepAcc = 0; Audio.hoof && Audio.hoof(v.pos, v.driver === G.player, gal); } }
  }
  function effects(v, dt) {
    const T = v.T; v.fxT -= dt;
    if (v.fxT > 0) return;
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), ex = v.pos.x + fx * (T.zc + T.hl * 0.75), ez = v.pos.z + fz * (T.zc + T.hl * 0.75), ey = v.pos.y + T.H * 0.7;
    if (G.player && Math.hypot(v.pos.x - G.player.pos.x, v.pos.z - G.player.pos.z) > 220) { v.fxT = 0.5; return; }
    if (v.burnT > 0) { FX.puff(ex + rnd(-0.4, 0.4), ey, ez + rnd(-0.4, 0.4), 0xff7a22, 0.9, 0.35, 1.5, 1.5); FX.puff(ex, ey + 0.4, ez, 0x1d1a18, 1.3, 1.6, 2.4, 2.2); v.fxT = 0.06; return; }
    if (v.dead && v.smokeT > 0) { v.smokeT -= 0.25; FX.puff(v.pos.x + rnd(-0.8, 0.8), v.pos.y + 1.2, v.pos.z + rnd(-0.8, 0.8), 0x2a2725, 1.8, 2.5, 2.5, 1.6); v.fxT = 0.25; return; }
    const r = v.hp / T.hp;
    if (!v.dead && !T.animal && !T.pedal && r < 0.35) { FX.puff(ex, ey, ez, r < 0.15 ? 0x2a2622 : 0x9a9894, 0.7, 1.2, 2, 1.3); v.fxT = r < 0.15 ? 0.12 : 0.28; return; }
    // 흙먼지 (비포장 고속·드리프트)
    const sp = Math.hypot(v.vx, v.vz), sfc = surfaceAt(v.pos.x, v.pos.z);
    if (v.onGround && (sp > 9 && sfc !== 4 && sfc !== 5 || v.slip > 4) && !v.bkSkid) { FX.puff(v.pos.x - fx * T.hl, v.pos.y + 0.3, v.pos.z - fz * T.hl, G.dm && G.dm.dust || (sfc === 3 ? 0xc8b58a : 0x9a8a68), 0.8, 0.9, 2.2, 0.5); v.fxT = 0.09; return; }
    v.fxT = 0.2;
  }
  function update(dt) {
    if (!scene) return;
    for (const v of list) {
      for (let i = 0; i < v.seats.length; i++) { const s0 = v.seats[i]; if (s0 && (!s0.alive || s0.veh !== v)) v.seats[i] = null; }
      v.driver = v.seats[0];
      if (v.P.fx) VehFx.update(v, dt);   // 엡실론 차량: 시동·주행·정차 연출 (08_vehicle_eps.js)
      if (v.P.vpMat && !v.P.efx) VehPaint.speed(v.P, v.driver && v.driver.alive ? Math.hypot(v.vx, v.vz) / v.T.vmax : 0);   // v41.1 고급 도색: 엡실론이 아닌 차(연출 없음)도 속도만큼 밝게 (엡실론은 VehFx 가)
      if (G.net && Net.vehRemote(v)) { // 다른 기기가 움직이는 차량: 받은 상태 보간
        Net.vehInterp(v, dt);
        regrid(v);   // 받은 위치로 옮긴 차도 칸을 다시 — 안 하면 다른 사람이 몰고 간 차가 처음 칸에 남아 탑승(nearestEnterable)·밀림·폭발·차끼리 충돌에서 못 찾는다
        if (!v.T.animal && v.awake && v.P.root.visible) VehPhys.wheelsRemote(v);   // 바퀴만 땅에 맞춤
        if (v.T.pedal) BikeRide.remote(v, dt);   // 초대규모 2부: 받은 속도로 페달·스키딩 연출
        if (!v.T.animal && v.awake) tireMarksRemote(v);
        if (v.T.animal && (v.P.root.visible || v.driver)) animateHorse(v, dt);
        syncMesh(v);
        if (v.seats.some(Boolean)) syncRider(v);
        if (v.burnT > 0 || v.smokeT > 0 || v.awake || v.hp < v.T.hp * 0.35) effects(v, dt);
        continue;
      }
      if (v.burnT > 0) { v.burnT -= dt; if (v.burnT <= 0) explode(v); }
      if (v.T.animal && (v.P.root.visible || v.driver)) animateHorse(v, dt);
      if (v.awake) {   // v33 부서진 차도 멈출 때까지 (말은 쓰러지는 연출만)
        if (v.dead) { v.ctrl.throttle = 0; v.ctrl.steer = 0; }
        if (v.T.animal && v.dead) { v.vx *= Math.exp(-4 * dt); v.vz *= Math.exp(-4 * dt); v.f = 0; }
        physics(v, dt);
        if (v.T.pedal) BikeRide.step(v, dt);   // 초대규모 2부 자전거: 크랭크 · 픽시 스키딩(뒷바퀴 자국) · 발 딛기
        if (!v.T.animal) tireMarks(v);
        if (!v.dead || !v.T.animal) v.wheelRot += v.f * dt / v.P.wr;
        const still = Math.hypot(v.vx, v.vz) < 0.05 && Math.abs(v.vy) < 0.3 && (!v.w || v.w.lengthSq() < 0.003) && (v.onGround || v.nH) && !v.rightT;
        if (!v.driver && still && v.burnT <= 0) { v.sleepT += dt; if (v.sleepT > 1.5) { v.awake = false; v.vx = v.vy = v.vz = 0; if (v.w) v.w.set(0, 0, 0); } } else v.sleepT = 0;
      }
      if (v.awake || (v.dead && v.T.animal && v.deadT < 1.5)) syncMesh(v);
      // v33.2 넘어진 오토바이는 타고 있던 사람이 잠깐 뒤 스스로 일으켜 세움 (버튼 필요 없음 · 불붙으면 안 됨)
      if (v.flip && v.T.two && v.driver && v.driver.alive && !v.dead && !(v.burnT > 0)) { v.pickT = (v.pickT || 0) + dt; if (v.pickT > 0.8) { v.pickT = 0; VehPhys.right(v); } } else v.pickT = 0;
      if (v.flip && v.driver && v.driver.isPlayer && !v.T.two) flipNote(v);
      if (v.seats.some(Boolean)) syncRider(v);
      if (v.burnT > 0 || v.smokeT > 0 || v.awake || v.hp < v.T.hp * 0.35) effects(v, dt);
      // 엔진 소리(봇 청각)
      if (v.driver && !v.dead && Math.hypot(v.vx, v.vz) > 1.5) { v.noiseT -= dt; if (v.noiseT <= 0) { v.noiseT = 0.6; G.noises.push({ x: v.pos.x, y: v.pos.y, z: v.pos.z, t: G.time, r: v.T.noise, by: v.driver, kind: 'engine' }); } }
    }
    for (const v of list) if (v.awake && !v.dead && !(G.net && Net.vehRemote(v))) { vehVeh(v); runOver(v); }
    Skid.update();
    for (const v of list) PaintFx.car(v, dt);   // v42.8 고급 도색 주행 효과 (08_vehicle_paintfx.js) — 차가 제자리에 놓인 뒤에
    PaintFx.frame(scene, dt, G.camera);
    engineAudio();
    // 거리 컬링·그림자 (v23 배율 조준경으로 캐릭터를 그리는 거리 + 10m 까지는 그림 — '낮음' 300 → 330m: 그 안의 적이 숨은 차가 엄폐물로 보이게.
    //  탄 사람을 그리면 그 차는 이 거리와 상관없이 11_game.js 가 같은 프레임에 다시 켬)
    cullT -= dt;
    if (cullT <= 0 && G.camera) {
      cullT = 0.3; const Q = QUALITY[SETTINGS.quality], cam = G.camera.position, far = Math.max(Q.far + 40, Math.min(Q.far + 200, BOT_SCOPE) + 10);
      const lodD = (Q.lod || (SETTINGS.quality === 'low' ? 18 : SETTINGS.quality === 'high' ? 45 : 30)) * 1.4;   // 초대규모 2부: 차량 간략 모양 거리 (사람 거리 단계의 1.4배 — 낮음 25m · 보통 42m · 높음 63m)
      for (const v of list) { const d = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z); v.P.root.visible = d < far; if (d < far) { VehModels.setShadows(v.P, d < 55); VehModels.setLod(v.P, d > lodD ? 1 : 0); } }
    }
  }
  // 엔진음: 플레이어 차량 + 가까운 봇 차량 3대
  const _eng = [];
  function engineAudio() {
    if (!Audio.engine) return;
    _eng.length = 0;
    const L = G.camera ? G.camera.position : null; if (!L) return;
    for (const v of list) if (v.driver && !v.dead && !v.T.animal && !v.T.pedal) { const d = Math.hypot(v.pos.x - L.x, v.pos.z - L.z); if (d < 180 || v.driver.isPlayer) _eng.push([v.driver.isPlayer ? -1 : d, v]); }
    _eng.sort((a, b) => a[0] - b[0]);
    const keep = new Set();
    for (let i = 0; i < Math.min(4, _eng.length); i++) {
      const v = _eng[i][1], T = v.T, ratio = clamp(Math.abs(v.f) / T.vmax, 0, 1.1);
      const S = v.skin && VSKINS[v.skin], gears = v.type === 'moto' ? 5 : S && S.ev ? 1 : S && S.fire ? 6 : v.type === 'coupe' ? 5 : 4, gf = ratio * gears, g = Math.min(gears - 1, Math.floor(gf));   // v41.7 배기 불꽃 슈퍼카는 6단 (변속 불꽃 08_vehicle_eps.js fire) · v42.5 전기차(VSKINS ev — CYBERTRUCK)는 1단
      const rpm = Math.abs(v.f) < 0.5 ? 0.12 : clamp(0.3 + (gf - g) * 0.62 + g * 0.03, 0.2, 1);
      Audio.engine(v.id, v.pos, (S && S.eng) || v.type, rpm, Math.abs(v.ctrl.throttle), v.driver.isPlayer, clamp((v.slip - 2.5) / 6, 0, 1) * (v.onGround ? 1 : 0));
      keep.add(v.id);
    }
    Audio.engineSweep(keep);
  }
  // ---------- 뒤집힘 (v33) ----------
  //  다시 세우기: 이 기기가 움직이는 차면 바로, 아니면 그 차를 움직이는 기기(운전자 · 빈 차는 방장)에게 부탁 ('vright')
  function right(v, by) {
    if (!v || v.dead || v.T.animal || !v.flip || v.rightT > 0) return false;
    if (G.net && Net.vehRemote(v)) { Net.ev({ k: 'vright', n: v.nid, c: by ? by.id : -1 }, Net.vehOwnerOf(v)); if (by && by.isPlayer) HUD.toast(v.T.name + '을(를) 다시 세웁니다', 'ok'); return 'wait'; }   // 다른 기기가 움직이는 차: 그 기기에 부탁
    const ok = VehPhys.right(v);
    if (ok) { Audio.vehDoor && Audio.vehDoor(false); if (by && by.isPlayer) HUD.toast(v.T.name + '을(를) 다시 세웁니다', 'ok'); }
    return ok;
  }
  // 걸어서 세울 수 있는 뒤집힌 차 (가까운 것)
  function nearestFlipped(c, r = 2.6) {
    let best = null, bd = r;
    for (const v of near(c.pos.x, c.pos.z, 8)) {
      if (!v.flip || v.dead || v.rightT > 0 || v.T.animal || Math.abs(c.pos.y - v.pos.y) > 2.2) continue;
      const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
      const dx = c.pos.x - (v.pos.x + fx * T.zc), dz = c.pos.z - (v.pos.z + fz * T.zc);
      const d = Math.hypot(Math.max(0, Math.abs(dx * rx + dz * rz) - Math.max(T.hw, T.H * 0.6)), Math.max(0, Math.abs(dx * fx + dz * fz) - T.hl)); if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  // 운전자에게 한 번 알림 (HUD 가 버튼·글자를 보여 줌)
  function flipNote(v) {
    if (v.flipToldT && G.time - v.flipToldT < 8) return; v.flipToldT = G.time;
    HUD.toast(v.T.name + '이(가) 뒤집혔습니다 — ' + (IS_TOUCH ? '「세우기」 버튼으로 다시 세우세요' : (G.dm && G.dm.vehLock ? 'R 키로 다시 세우세요' : 'R 키로 다시 세우거나 F 로 내리세요')), 'warn');
  }
  // 봇용: 가까운 탈 수 있는 차량
  function nearestFree(x, z, r, pred) {
    let best = null, bd = r;
    for (const v of near(x, z, r)) { if (v.dead || v.seats.some(Boolean) || v.burnT > 0 || v.flip || v.hp < v.T.hp * 0.3) continue; if (pred && !pred(v)) continue; const d = Math.hypot(v.pos.x - x, v.pos.z - z); if (d < bd) { bd = d; best = v; } }
    return best;
  }
  // 상자 충돌 콜백 붙이기: fn(v, 상자, 박히는 속도 m/s, nx, nz, 접점 x, y, z) → true = 이번엔 막지 않음 (예: 빠르게 들이받은 울타리가 부서짐)
  function onBoxHit(fn) { if (typeof fn === 'function' && !boxHooks.includes(fn)) boxHooks.push(fn); }
  return { paint, right, nearestFlipped, onBoxHit, init, dispose, spawnAll, make, remove, update, ray, damage, blast, netBoom, pushChar, nearestEnterable, nearestBoardable, board, yieldSeat, botSeatFor, enter, exit, switchSeat, riders, freeSeats, animateRider, syncRider, nearestFree, near, setSkin, skinReady, spotOk,
    get list() { return list; }, get active() { return list.length > 0; } };
})();
