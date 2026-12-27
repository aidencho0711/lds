// ============================================================
// 08_vehicle_phys.js — 차량 강체 물리 (v33 · 08_vehicle.js 의 Veh 가 부름)
//  예전: 바퀴 4점 높이를 그대로 따라가는 방식 — 내리막에서 조금만 떠도 '수직 속도 전체'를 추락 충격으로 쳐서 피해,
//        착지하면 수직 속도를 0 으로 만들어 비탈에서 다시 떨어짐(덜컹덜컹) → 가파른 내리막에서 차가 불타 폭발했다
//  지금: 차체 = 강체 하나 (질량 · 관성 · 무게중심) — 위치 · 속도 · 자세(사원수) · 각속도를 적분
//  · 바퀴마다 서스펜션(스프링 + 감쇠 + 스태빌라이저) → 수직항력 → 타이어 마찰(앞뒤 구동·제동 + 옆 접지, 마찰원 안에서)
//    → 급회전하면 바깥으로 기울고, 접지력보다 무게중심이 높으면 안쪽 바퀴가 들리며 뒤집힘
//  · 서스펜션이 끝까지 눌리면(범프 스톱) · 차체 꼭짓점이 땅에 닿으면(전복·지붕 착지) 충돌 — 충격 = 땅에 박히는 '법선 속도'만
//    (비탈을 따라 달리는 속도는 충격이 아님) → Veh 가 받아 피해로 (08_vehicle.js groundHit)
//  · 건물·나무·바위 = 수평 분리축(OBB) 충돌 + 회전까지 주는 충격량. 다른 모듈이 상자별로 끼어들 수 있음 (Veh.onBoxHit)
//  · 뒤집힘: 많이 기운 채 바퀴가 땅에서 떨어져 멈추면 v.flip → 운전석 R(모바일 「세우기」) 또는 걸어서 F 로 다시 세움 (right)
//  · 오토바이: 두 바퀴 + 균형(타는 사람이 기울여 버팀) — 크게 넘어지면 쓰러짐. 말은 예전 방식(다리로 땅을 따라감)
//  · 자전거(v42.71): 픽시는 브레이크 대신 뒷바퀴를 잠가 꼬리를 흘리는 스키딩 (fxK · fxL)
//  같이 하기: 자세는 예전처럼 yaw·pitch·roll(YXZ 오일러)로 보냄 — 받는 쪽은 사원수로 보간 (10_net.js)
// ============================================================
const VPH = {
  //  cg: 무게중심 높이(정지 때 땅에서, m) · hz: 서스펜션 고유 진동수 · zeta: 감쇠비 · droop/bump: 늘어나고 눌리는 한계(m)
  //  arb: 스태빌라이저(스프링 대비 — 좌우 기울기를 줄임) · mu: 포장도로 타이어 마찰계수 · rwd: 뒷바퀴만 구동 · belly: 차체 바닥 높이
  //  정적 안정 계수(반폭 tw / 무게중심 높이)가 마찰계수보다 작을수록 급회전에서 잘 뒤집힘: 세단 1.5 · 픽업 1.19 · UAZ 1.13 · BRDM 1.11
  moto:   { cg: 0.62, hz: 2.1, zeta: 0.6, droop: 0.14, bump: 0.19, arb: 0, mu: 1.25, rwd: true, wr: 0.33 },   // v33.2 서스펜션을 길게 (착지를 다리·포크가 받음)
  sedan:  { cg: 0.52, hz: 1.75, zeta: 0.5, droop: 0.16, bump: 0.13, arb: 0.6, mu: 1.1, wr: 0.33, belly: 0.24 },
  // v42 버기: 네 바퀴 굴림 · 길고 무른 서스펜션(점프 착지를 받아 냄) · 스태빌라이저 약하게(험지에서 바퀴가 따로 놂) · 넓은 바퀴 간격이라 잘 안 넘어짐 (0.82 / 0.5 = 1.64)
  buggy:  { cg: 0.5, hz: 1.45, zeta: 0.55, droop: 0.24, bump: 0.22, arb: 0.35, mu: 1.12, wr: 0.38, belly: 0.34 },
  // v42.1 2인승 세단: 낮은 무게 중심 · 단단하고 짧은 서스펜션 · 스태빌라이저 강하게(급회전에도 덜 기욺) · 접지 좋음 · 바닥이 낮음
  coupe:  { cg: 0.45, hz: 1.95, zeta: 0.55, droop: 0.12, bump: 0.1, arb: 0.75, mu: 1.18, wr: 0.34, belly: 0.16 },
  // 초대규모 2부 자전거: 서스펜션이 거의 없음(타이어만) · 무게중심을 낮게 잡아 급제동에 앞으로 넘어지지 않게 (앞바퀴까지 0.51m ÷ 0.75m → 6.7m/s² 까지 버팀 · 제동은 4.5m/s²)
  bike:   { cg: 0.75, hz: 2.6, zeta: 0.7, droop: 0.06, bump: 0.07, arb: 0, mu: 1.2, rwd: true, wr: 0.345 },
  pickup: { cg: 0.72, hz: 1.6, zeta: 0.5, droop: 0.2, bump: 0.16, arb: 0.5, mu: 1.05, wr: 0.42, belly: 0.36 },
  // 초대규모 2부: UAZ 가 좌우로 핸들을 번갈아 꺾으면 차체가 출렁이며 쉽게 넘어지던 것 (63km/h 슬라럼 50~110° 기울어 전복) —
  //  무게중심 0.78 → 0.71 · 스태빌라이저 0.4 → 0.6 · 감쇠 0.5 → 0.6: 같은 시험에서 8~12° (92km/h 큰 슬라럼은 두 바퀴가 들렸다 내려옴 — 넘어지진 않음)
  uaz:    { cg: 0.71, hz: 1.5, zeta: 0.6, droop: 0.22, bump: 0.17, arb: 0.6, mu: 1.0, wr: 0.44, belly: 0.38 },
  brdm:   { cg: 0.9, hz: 1.4, zeta: 0.55, droop: 0.2, bump: 0.18, arb: 0.6, mu: 1.0, wr: 0.55, belly: 0.42 },
};
const VehPhys = (() => {
  const SUBH = 1 / 90;               // 작은 걸음 (프레임을 나눠 계산)
  const _b = [], _gq = { y: 0, nx: 0, ny: 1, nz: 0, box: false }, _hp = [];
  // ---------- 차종별 상수 (처음 한 번) ----------
  function prep(T) {
    if (T.ph) return T.ph;
    const P = VPH[T.key], M = T.mass * 1000, cgz = T.zc, hy = T.H / 2, g = GRAVITY;
    const moto = !!T.two;   // 두 바퀴 (오토바이 · 초대규모 2부 자전거)
    // 바퀴: [x, z, 앞바퀴] — 모델(05_models_veh.js)의 바퀴 순서와 같게: 앞+x · 앞-x · 뒤+x · 뒤-x (오토바이는 앞 · 뒤)
    const wl = moto ? [[0, T.axF, 1], [0, T.axR, 0]] : [[T.tw, T.axF, 1], [-T.tw, T.axF, 1], [T.tw, T.axR, 0], [-T.tw, T.axR, 0]];
    const fs = clamp((cgz - T.axR) / (T.axF - T.axR), 0.2, 0.8);   // 앞 축이 받는 무게 비율
    const W = wl.map(([x, z, fr]) => {
      const share = (fr ? fs : 1 - fs) / (moto ? 1 : 2), m = M * share, k = m * (2 * Math.PI * P.hz) ** 2;
      return { x, z, fr: !!fr, F0: m * g, k, c: 2 * P.zeta * Math.sqrt(k * m), drive: !P.rwd || !fr };
    });
    // 차체 접촉점 (바닥 · 범퍼 모서리 · 지붕) — 뒤집히거나 바닥을 긁을 때 땅에 닿는 곳
    const w = T.hw, l = T.hl, H = T.H, b = P.belly || 0.3;
    const hull = T.hull ? T.hull.map((a) => a.slice(0, 3)) : moto
      ? [[0, 0.95, 0.95], [0, 0.85, -1.0], [0.4, 1.05, 0.45], [-0.4, 1.05, 0.45], [0.26, 0.7, -0.35], [-0.26, 0.7, -0.35], [0, 0.22, 0.05], [0.18, 1.5, -0.25], [-0.18, 1.5, -0.25]]
      : [[w * 0.92, b, cgz + l * 0.95], [-w * 0.92, b, cgz + l * 0.95], [w * 0.92, b, cgz - l * 0.95], [-w * 0.92, b, cgz - l * 0.95],
        [w, H * 0.55, cgz + l], [-w, H * 0.55, cgz + l], [w, H * 0.55, cgz - l], [-w, H * 0.55, cgz - l],
        [w * 0.84, H, cgz + l * 0.5], [-w * 0.84, H, cgz + l * 0.5], [w * 0.84, H, cgz - l * 0.55], [-w * 0.84, H, cgz - l * 0.55], [0, H, cgz]];
    // 관성 (상자 근사, 무게가 가운데·아래에 몰려 있어 0.85배)
    const ex = moto ? 0.32 : w, I = [M / 3 * (hy * hy + l * l) * 0.85, M / 3 * (ex * ex + l * l) * 0.85, M / 3 * (ex * ex + hy * hy) * 0.85];
    hull.forEach((a, i) => { a[3] = moto ? (i === 6 ? 0 : 1) : i < 4 ? 0 : i < 8 ? 1 : 2; });   // [3] 0 바닥 · 1 범퍼 모서리 · 2 지붕 — 지붕이 닿거나 옆으로 누우면 전복
    return (T.ph = { P, M, iM: 1 / M, cg: [0, P.cg, cgz], W, hull, iI: [1 / I[0], 1 / I[1], 1 / I[2]], moto, wr: P.wr, wb: Math.abs(wl[0][1] - wl[wl.length - 1][1]) || 1 });
  }
  // ---------- 상태 ----------
  function setup(v) {
    const S = prep(v.T);
    v.q = new THREE.Quaternion(); v.w = new THREE.Vector3(); v.ws = S.W.map(() => ({ s: 0, c: false, N: 0 }));
    v.flip = false; v.flipT = 0; v.rightT = 0; v.airT = 0; v.hitG = 0; v.hitGr = 0; v.hitGs = 0; v.scr = 0; v._e = null;
    fromEuler(v);
  }
  const _eu = new THREE.Euler(0, 0, 0, 'YXZ');
  function fromEuler(v) { _eu.set(-v.pitch, v.yaw, v.roll + (v.lean || 0), 'YXZ'); v.q.setFromEuler(_eu); v.lean = 0; v.roll = _eu.z; keep(v); }
  function keep(v) { const e = v._e || (v._e = [0, 0, 0]); e[0] = v.yaw; e[1] = v.pitch; e[2] = v.roll; }
  function toEuler(v) {
    _eu.setFromQuaternion(v.q, 'YXZ');
    v.yaw = _eu.y; v.pitch = -_eu.x; v.roll = _eu.z; v.lean = 0; keep(v);
  }
  // 바깥(같이 하기 보간·훈련장 배치)에서 자세를 바꿨으면 사원수를 다시 만든다 (각속도는 버림)
  function syncIn(v) {
    if (!v.q) setup(v);
    const e = v._e; if (!e || e[0] !== v.yaw || e[1] !== v.pitch || e[2] !== v.roll || v.lean) { fromEuler(v); v.w.set(0, 0, 0); }
  }
  // ---------- 회전 행렬 (사원수 → 열 벡터: 왼쪽 x · 위 y · 앞 z) ----------
  const R = new Float64Array(9);   // R[0..2] = 로컬 x 의 월드 방향, R[3..5] = 로컬 y, R[6..8] = 로컬 z
  function mat(q) {
    const x = q.x, y = q.y, z = q.z, w = q.w;
    R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w);
    R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w);
    R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y);
  }
  // 로컬 점 → 월드 (pos 기준)
  const lx = (a, b, c) => R[0] * a + R[3] * b + R[6] * c, ly = (a, b, c) => R[1] * a + R[4] * b + R[7] * c, lz = (a, b, c) => R[2] * a + R[5] * b + R[8] * c;
  // 월드 역관성 곱: out = R · diag(iI) · Rᵀ · u
  const _ii = [0, 0, 0];
  function iIw(S, ux, uy, uz) {
    const a0 = (R[0] * ux + R[1] * uy + R[2] * uz) * S.iI[0], a1 = (R[3] * ux + R[4] * uy + R[5] * uz) * S.iI[1], a2 = (R[6] * ux + R[7] * uy + R[8] * uz) * S.iI[2];
    _ii[0] = R[0] * a0 + R[3] * a1 + R[6] * a2; _ii[1] = R[1] * a0 + R[4] * a1 + R[7] * a2; _ii[2] = R[2] * a0 + R[5] * a1 + R[8] * a2;
    return _ii;
  }
  // 상태 묶음 (작은 걸음 안에서만): 무게중심 C · 속도 V · 각속도 Wv
  const C = [0, 0, 0], V = [0, 0, 0], Wv = [0, 0, 0];
  // 방향 d 로 점 r(무게중심 기준)에 충격량을 줄 때의 유효 질량 역수
  function kOf(S, rx, ry, rz, dx, dy, dz) {
    const cx = ry * dz - rz * dy, cy = rz * dx - rx * dz, cz = rx * dy - ry * dx, t = iIw(S, cx, cy, cz);
    return S.iM + cx * t[0] + cy * t[1] + cz * t[2];
  }
  function push(S, rx, ry, rz, jx, jy, jz) {
    V[0] += jx * S.iM; V[1] += jy * S.iM; V[2] += jz * S.iM;
    const t = iIw(S, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx); Wv[0] += t[0]; Wv[1] += t[1]; Wv[2] += t[2];
  }
  // 점 속도 (r = 점 - 무게중심)
  const pvx = (rx, ry, rz) => V[0] + Wv[1] * rz - Wv[2] * ry, pvy = (rx, ry, rz) => V[1] + Wv[2] * rx - Wv[0] * rz, pvz = (rx, ry, rz) => V[2] + Wv[0] * ry - Wv[1] * rx;
  // 땅 높이 + 법선 (지형은 높이맵 기울기, 상자 위·경사로는 위쪽)
  function gq(x, z, feet) {
    const g = groundAt(x, z, feet), th = heightAt(x, z); _gq.y = g;
    if (g > th + 0.02) {
      _gq.nx = 0; _gq.ny = 1; _gq.nz = 0; _gq.box = true;
      // v34 경사로(점프대 등) 윗면이면 그 기울기를 법선으로 — 평평하다고 치면 차가 오르막에서 위로 튕기기만 하고 진행 방향이 경사를 따라 꺾이지 않음
      const rl = W.rgrid[cellIndex(x, z)];
      for (let n = 0; n < rl.length; n++) {
        const r = rl[n]; if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1 || Math.abs(rampYAt(r, x, z) - g) > 0.01) continue;
        const s = (r.y1 - r.y0) / (r.ax === 'x' ? r.x1 - r.x0 : r.z1 - r.z0) * r.dir, L = Math.hypot(s, 1);
        _gq.nx = r.ax === 'x' ? -s / L : 0; _gq.nz = r.ax === 'x' ? 0 : -s / L; _gq.ny = 1 / L; break;
      }
      return _gq;
    }
    const e = 0.6, hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e), L = Math.hypot(hx, 2 * e, hz);
    _gq.nx = -hx / L; _gq.ny = 2 * e / L; _gq.nz = -hz / L; _gq.box = false; return _gq;
  }

  // ---------- 정지 상태로 땅에 놓기 (생성·이어하기) ----------
  function settle(v) {
    if (!v.q) setup(v);
    const T = v.T, S = prep(T), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    const feet = heightAt(v.pos.x, v.pos.z) + 0.3, hs = [];
    for (const w of S.W) hs.push(groundAt(v.pos.x + rx * w.x + fx * w.z, v.pos.z + rz * w.x + fz * w.z, feet));
    let front, rear, left = 0, right = 0;
    if (S.moto) { front = hs[0]; rear = hs[1]; } else { front = (hs[0] + hs[1]) / 2; rear = (hs[2] + hs[3]) / 2; left = hs[0] + hs[2]; right = hs[1] + hs[3]; }
    const k = -T.axR / (T.axF - T.axR);
    v.pos.y = rear + (front - rear) * k;
    v.pitch = clamp(Math.atan2(front - rear, T.axF - T.axR), -0.7, 0.7);
    v.roll = S.moto ? 0 : clamp(Math.atan2(left - right, 4 * T.tw), -0.5, 0.5); v.lean = 0;
    v.vx = v.vy = v.vz = 0; v.w.set(0, 0, 0); fromEuler(v);
    v.onGround = true; v.flip = false; v.flipT = 0; v.rightT = 0;
    for (const s of v.ws) { s.s = 0; s.c = true; s.N = 0; }
    derive(v);
  }

  // ---------- 한 프레임 ----------
  //  ctx.impact(v, 속도, 상자) — 벽·나무 충돌 · ctx.hooks — 상자별 콜백 (true = 이번엔 막지 않음)
  const _hit = { n: 0 };
  function step(v, dt, ctx) {
    syncIn(v);
    const S = prep(v.T);
    v.hitG = 0; v.hitGr = 0; v.hitGs = 0; v.scr = 0;
    if (v.rightT > 0) { righting(v, dt, S); return; }
    // 조향은 바로 꺾이지 않고 steerRate 로 따라간다 (steer > 0 = 오른쪽)
    const T = v.T; v.steer += clamp(v.ctrl.steer - v.steer, -T.steerRate * dt, T.steerRate * dt);
    const sp = Math.hypot(v.vx, v.vy, v.vz);
    const n = clamp(Math.max(Math.ceil(dt / SUBH - 0.01), Math.ceil(sp * dt / 0.4)), 1, 12), h = dt / n;
    pre(v, S);
    // v34 드리프트: 달리다가(9m/s 넘게) 꺾으면서 브레이크(Space · 모바일 브레이크) → 뒷바퀴가 잠기지 않고 옆으로 미끄러짐
    //  브레이크를 놓거나 느려지면 끝 (접지는 0.4초에 걸쳐 돌아옴) · 오토바이·말은 없음
    if (!S.moto) {
      const hb = !!(v.driver && v.ctrl.hand && !v.dead), fsp = v.f || 0, hsp = Math.hypot(v.vx, v.vz);
      if (hb && Math.abs(v.ctrl.steer) > 0.25 && fsp > 9) v.drift = true; else if (!hb || hsp < 4) v.drift = false;
      v.driftK = clamp((v.driftK || 0) + (v.drift ? dt * 6 : -dt * 2.5), 0, 1);
    }
    for (const s of v.ws) s.sk = 0;
    for (let i = 0; i < n; i++) sub(v, S, h, ctx);
    toEuler(v); derive(v);
    flipCheck(v, dt, S);
  }
  // 프레임마다 한 번: 노면 · 물 깊이 · 엔진 힘
  function pre(v, S) {
    const T = v.T, sfc = surfaceAt(v.pos.x, v.pos.z), hc = heightAt(v.pos.x, v.pos.z);
    v.onBox = v.pos.y > hc + 0.25 && groundAt(v.pos.x, v.pos.z, v.pos.y + 0.3) > hc + 0.05;
    v.depth = v.onBox ? 0 : WATER_Y - hc;
    const road = v.onBox || sfc === 4 || sfc === 5 || sfc === 11;   // 11: 정글 흙길(포장 도로와 같은 접지)
    v.road = road;
    v.sf = road ? 1 : sfc === 3 ? T.off * 0.82 : sfc === 2 ? T.off * 0.9 : T.off;   // 비포장 최고 속도 배율 (예전과 같음)
    if (v.depth > 0.2) v.sf *= clamp(1 - v.depth / (T.wade * 1.25), 0.2, 1);
    v.muK = (road ? 1 : sfc === 3 ? 0.72 : 0.86) * (v.depth > 0.3 ? 0.8 : 1) * (G.dm && G.dm.muK ? G.dm.muK(v) : 1);   // 노면 마찰 배율 (모래 · 흙 · 풀) · v37 빙판 호수 (10_dm_modes.js)
  }
  // 작은 걸음 하나
  const _cn = [];   // 충돌 접점 (차체 · 범프 스톱)
  function sub(v, S, h, ctx) {
    const T = v.T, P = S.P, Cc = v.ctrl, g = GRAVITY;
    mat(v.q);
    const cg = S.cg;
    C[0] = v.pos.x + lx(cg[0], cg[1], cg[2]); C[1] = v.pos.y + ly(cg[0], cg[1], cg[2]); C[2] = v.pos.z + lz(cg[0], cg[1], cg[2]);
    V[0] = v.vx; V[1] = v.vy; V[2] = v.vz; Wv[0] = v.w.x; Wv[1] = v.w.y; Wv[2] = v.w.z;
    const ux = R[3], uy = R[4], uz = R[5];   // 차 위쪽
    const ox = v.pos.x, oz = v.pos.z;
    // ----- 바퀴: 서스펜션 -----
    const WS = v.ws, Wd = S.W; let nC = 0;
    _cn.length = 0;
    for (let i = 0; i < Wd.length; i++) {
      const w = Wd[i], st = WS[i];
      const ax = v.pos.x + lx(w.x, S.wr, w.z), ay = v.pos.y + ly(w.x, S.wr, w.z), az = v.pos.z + lz(w.x, S.wr, w.z);   // 바퀴 축(정지 위치)
      st.c = false; st.N = 0;
      if (uy < 0.25) { st.s = P.droop; continue; }   // 크게 기울면 바퀴가 땅을 향하지 않음
      const qx = ax - ux * S.wr, qz = az - uz * S.wr, G = gq(qx, qz, ay - S.wr * uy - 0.05);
      const nx = G.nx, ny = G.ny, nz = G.nz, un = ux * nx + uy * ny + uz * nz;
      if (un < 0.3) { st.s = P.droop; continue; }
      const dA = (ax - qx) * nx + (ay - G.y) * ny + (az - qz) * nz, s = (dA - S.wr) / un;   // 늘어난 길이 (정지 위치 기준, + = 바퀴가 더 내려감)
      if (s > P.droop) { st.s = P.droop; continue; }
      st.c = true; nC++;
      const sc = Math.max(s, -P.bump); st.s = sc;
      // 접지점 · 점 속도
      const px = ax - ux * sc - nx * S.wr, py = ay - uy * sc - ny * S.wr, pz = az - uz * sc - nz * S.wr, rx = px - C[0], ry = py - C[1], rz = pz - C[2];
      const vn = pvx(rx, ry, rz) * nx + pvy(rx, ry, rz) * ny + pvz(rx, ry, rz) * nz;
      st.e = -sc; st.ed = -vn / un; st.px = px; st.py = py; st.pz = pz; st.nx = nx; st.ny = ny; st.nz = nz;
      if (s < -P.bump) _cn.push({ px, py, pz, nx, ny, nz, d: (-P.bump - s) * un, e: 0.05, mu: 0, wi: i, j: 0 });   // 범프 스톱: 서스펜션 끝까지 눌림
    }
    // 스프링 힘 (스태빌라이저: 같은 축 좌우 눌림 차이만큼 옮김)
    for (let i = 0; i < Wd.length; i++) {
      const w = Wd[i], st = WS[i]; if (!st.c) continue;
      let F = w.F0 + w.k * st.e + w.c * st.ed;
      if (P.arb && !S.moto) { const o = WS[i ^ 1]; if (o.c) F += P.arb * w.k * (st.e - o.e); else F += P.arb * w.k * st.e * 0.5; }
      F = clamp(F, 0, w.F0 * 9); st.N = F;
      const j = F * h; push(S, st.px - C[0], st.py - C[1], st.pz - C[2], st.nx * j, st.ny * j, st.nz * j);
    }
    V[1] -= g * h;   // 중력은 스프링 감쇠를 잰 뒤에 (먼저 더하면 감쇠기가 이번 걸음의 중력 속도까지 받아 차가 떠오름)
    // ----- 차체 꼭짓점 ↔ 땅 -----
    const hull = S.hull; let nH = 0;
    for (let i = 0; i < hull.length; i++) {
      const a = hull[i], px = v.pos.x + lx(a[0], a[1], a[2]), py = v.pos.y + ly(a[0], a[1], a[2]), pz = v.pos.z + lz(a[0], a[1], a[2]);
      const G = gq(px, pz, py - STEP_H + 0.15);   // 상자 윗면은 꼭짓점 바로 위(0.15m)까지만 — 옆에서 들이받은 담 위로 올라타지 않게
      if (py >= G.y) continue;
      nH++;
      _cn.push({ px, py, pz, nx: G.nx, ny: G.ny, nz: G.nz, d: (G.y - py) * G.ny, e: 0.12, mu: 0.55, wi: -1, up: a[3], j: 0 });
    }
    // 접점 충격량 (두 번 돌려 서로 맞춤) — 박히는 속도는 충격으로 기록
    for (let it = 0; it < 2; it++) for (const c of _cn) {
      const rx = c.px - C[0], ry = c.py - C[1], rz = c.pz - C[2];
      const vn = pvx(rx, ry, rz) * c.nx + pvy(rx, ry, rz) * c.ny + pvz(rx, ry, rz) * c.nz;
      if (it === 0 && vn < 0) { if (c.wi >= 0) v.hitG = Math.max(v.hitG, -vn); else if (c.up === 2 || R[4] < 0.6) v.hitGs = Math.max(v.hitGs, -vn); else v.hitGr = Math.max(v.hitGr, -vn); }
      const K = kOf(S, rx, ry, rz, c.nx, c.ny, c.nz), want = vn < -1.5 ? -(1 + c.e) * vn : -vn;
      let jn = want / K; const j0 = c.j; c.j = Math.max(0, j0 + jn); jn = c.j - j0;
      if (jn) push(S, rx, ry, rz, c.nx * jn, c.ny * jn, c.nz * jn);
      if (c.mu && it === 1 && c.j > 0) {   // 차체가 땅을 긁는 마찰
        const vx = pvx(rx, ry, rz), vy = pvy(rx, ry, rz), vz = pvz(rx, ry, rz), d = vx * c.nx + vy * c.ny + vz * c.nz;
        const tx = vx - c.nx * d, ty = vy - c.ny * d, tz = vz - c.nz * d, tl = Math.hypot(tx, ty, tz);
        if (tl > 1e-4) { const Kt = kOf(S, rx, ry, rz, tx / tl, ty / tl, tz / tl), jt = Math.min(tl / Kt, c.mu * c.j); push(S, rx, ry, rz, -tx / tl * jt, -ty / tl * jt, -tz / tl * jt); }
        if (c.up && R[4] < 0.6 && tl > 5) v.scr = Math.max(v.scr, tl - 5);   // 옆·지붕으로 누워 땅을 긁으며 미끄러지는 속도
      }
    }
    // ----- 타이어 마찰: 구동 · 제동 · 옆 접지 -----
    const alive = !v.dead && !(T.animal), drv = alive && v.driver, thr = drv ? Cc.throttle : 0, hb = drv && Cc.hand, hand = hb && !S.moto;   // 오토바이는 뒷바퀴를 잠그면 넘어지므로 그냥 세게 제동
    const fhx = R[6], fhz = R[8], fhl = Math.hypot(fhx, fhz) || 1, vf = (V[0] * fhx + V[2] * fhz) / fhl;   // 차 앞방향 속도 (수평)
    const vmax = T.vmax * v.sf * (v.burnT > 0 && !T.animal ? 0.85 : 1);
    // 엔진 힘(구동 바퀴 전체에 나눔) · 제동
    let Fd = 0, brake = 0;
    if (thr > 0.05) {
      if (vf < -0.3) brake = T.brake * 1.5 * thr;
      else Fd = T.acc * thr * Math.max(0, 1 - Math.pow(Math.max(0, vf) / (T.pedal ? vmax * 1.075 : vmax), 3)) * (vf < 3 ? 1.25 : 1);   // v42.71 자전거: 바람 저항과 비기는 속도가 적힌 최고 속도가 되게 (예전엔 40 이라 적고 38)
    } else if (thr < -0.05) {
      if (vf > 0.3) brake = T.brake * 1.5 * -thr;
      else { const rm = Math.max(2, vmax * T.rev); Fd = T.acc * 0.75 * thr * Math.max(0, 1 - (vf / rm) ** 2); }
    }
    let drag = 0;   // 엔진 브레이크 · 굴림 저항 · 최고 속도 넘김
    if (T.pedal && drv) drag = (0.18 + 0.0022 * vf * vf) * (v.road ? 1 : 1.8);   // 초대규모 2부 자전거: 엔진 브레이크가 없음 — 굴림 저항 + 바람만 (발을 떼면 멀리 굴러감)
    else if (Math.abs(thr) < 0.05) drag = (0.3 + (drv ? 1.1 : 3.2)) * (v.road ? 1 : 1.5);
    else drag = 0.3 * (v.road ? 1 : 1.5);
    if (v.depth > 0.2) drag += v.depth * 3;
    if (Math.abs(vf) > vmax) drag += (Math.abs(vf) - vmax) * 1.4 + 1.5;
    if (hb && S.moto) brake = Math.max(brake, T.brake * 1.1);
    // v44.12 얼음처럼 제동력이 접지 한도를 넘는 바닥: 두 바퀴는 버티는 만큼만 제동하고, 꺾는 동안은 30% 까지 풀어 돌 접지를 남김
    //  (예전엔 제동이 접지를 다 써 버려 아래 조향 한도가 0 — 빙판 호수에서 브레이크를 잡으면 핸들이 죽고 곧장 미끄러졌음 · 포장도로 · 흙 · 모래는 한도가 더 커서 그대로)
    if (S.moto && brake > 0) { const lim = P.mu * v.muK * g; if (brake > lim * 0.97) brake = lim * (1 - 0.3 * Math.min(1, Math.abs(v.steer))); }
    const hold = !drv || (Math.abs(thr) < 0.05 && Math.abs(vf) < 0.8 && !hand);   // 사람이 없거나 멈춰 서면 바퀴를 잡아 둠 (비탈에서 미끄러져 내려가지 않게)
    // 구동 바퀴 수직항력 합 (들린 바퀴에는 힘이 가지 않음)
    let Nd = 0; for (let i = 0; i < Wd.length; i++) if (WS[i].c && Wd[i].drive) Nd += WS[i].N;
    const fspd = Math.abs(vf); let ang = (drv ? v.steer : 0) * (T.steerMax || 0.5) / (1 + fspd / (T.steerFall || 10));
    // v33.2 오토바이: 빠를 때는 타이어가 버티는 만큼만 꺾임 (그 이상 꺾으면 미끄러져 넘어짐 — 실제 라이더는 그렇게 못 꺾음)
    //  v34 제동 중에는 그만큼 덜 꺾임 (마찰원: 제동에 쓴 접지는 돌 때 못 씀 — 안 그러면 꼬리가 돌아 옆으로 미끄러짐)
    if (S.moto && fspd > 4) { const aL = Math.sqrt(Math.max(0, (P.mu * v.muK * g) ** 2 - brake * brake * 1.1)), am = Math.atan(0.8 * aL * S.wb / (fspd * fspd)); ang = clamp(ang, -am, am); }
    // v34 드리프트 중 앞바퀴는 저절로 맞받아 꺾임(카운터스티어): 진행 방향을 보게 + 핸들 쪽으로 조금 → 앞바퀴는 구르며 차를 돌리고, 미끄러지는 건 뒷바퀴만 (안 그러면 네 바퀴가 다 끌려 금방 멈춤)
    if (!S.moto && v.driftK > 0) { const vfw0 = V[0] * R[6] + V[2] * R[8], vlf0 = V[0] * R[0] + V[2] * R[2]; if (vfw0 > 2) ang = lerp(ang, clamp(-Math.atan2(vlf0, vfw0) + (drv ? v.steer : 0) * 0.3, -0.9, 0.9), v.driftK); }
    // v42.71 픽시 스키딩 (08_vehicle_bike.js 의 bkSkid · skidK): 제동을 잠긴 뒷바퀴 하나가 끌리며 맡음 → 꼬리가 핸들 쪽으로 흘러 나감
    //  · 멈추는 거리는 다른 자전거와 같음 (끌리는 힘 = 같은 제동력, 미끄러지는 방향의 반대로) · 놓으면 0.2초에 걸쳐 접지가 돌아와 차 머리 쪽으로 나아감(스키드 턴)
    //  · 앞바퀴는 진행 방향을 보게 맞받아 꺾임(카운터스티어) · yrP = 핸들이 뜻하는 길의 회전 · bkB = 미끄럼 각(+ = 오른쪽으로 돌며 꼬리가 왼쪽으로)
    const fxK = S.moto && T.pedal && drv ? v.skidK || 0 : 0, fxL = fxK > 0 && v.bkSkid && brake > 0, yrP = vf * Math.tan(ang) / S.wb; let bkB = 0;
    if (fxK > 0) { const a0 = V[0] * R[6] + V[2] * R[8], b0 = V[0] * R[0] + V[2] * R[2]; if (a0 > 1) { bkB = Math.atan2(b0, a0); ang = lerp(ang, clamp(ang * 0.7 - bkB, -0.8, 0.8), fxK); } }
    let Nt = 0; for (let i = 0; i < Wd.length; i++) if (WS[i].c) Nt += WS[i].N;   // v34 제동은 바퀴가 받는 무게만큼 나눔 (앞으로 쏠리면 앞바퀴가 더 — 뒷바퀴가 잠겨 꼬리가 돌지 않게)
    const sa = Math.sin(-ang), ca = Math.cos(-ang);
    for (let i = 0; i < Wd.length; i++) {
      const w = Wd[i], st = WS[i]; if (!st.c) continue;
      let N = st.N; for (const c of _cn) if (c.wi === i) N += c.j / h;
      if (N <= 0) continue;
      N = Math.min(N, w.F0 * 3);   // 타이어가 버티는 힘은 무게가 쏠려도 끝없이 늘지 않음 (범프스톱 충격까지 마찰로 쓰면 연석처럼 걸려 넘어짐)
      // 바퀴 방향 (앞바퀴는 조향만큼 돌림) → 땅 평면에 투영
      const dl0 = w.fr ? sa : 0, dl2 = w.fr ? ca : 1;
      let tx = R[0] * dl0 + R[6] * dl2, ty = R[1] * dl0 + R[7] * dl2, tz = R[2] * dl0 + R[8] * dl2;
      const dn = tx * st.nx + ty * st.ny + tz * st.nz; tx -= st.nx * dn; ty -= st.ny * dn; tz -= st.nz * dn;
      const tl = Math.hypot(tx, ty, tz); if (tl < 1e-4) continue; tx /= tl; ty /= tl; tz /= tl;
      const sx = st.ny * tz - st.nz * ty, sy = st.nz * tx - st.nx * tz, sz = st.nx * ty - st.ny * tx;   // 옆 방향
      const rx = st.px - C[0], ry = st.py - C[1], rz = st.pz - C[2];
      const cvx = pvx(rx, ry, rz), cvy = pvy(rx, ry, rz), cvz = pvz(rx, ry, rz);
      const vl = cvx * sx + cvy * sy + cvz * sz, vfw = cvx * tx + cvy * ty + cvz * tz;
      // 옆으로 미끄러지기 시작하면 접지력이 떨어진다 (8m/s 이상 옆미끄럼이면 0.72배)
      const dk = w.fr ? 0 : v.driftK || 0, lock = hand && !w.fr && dk < 0.05;
      const avl = Math.abs(vl), mu = P.mu * v.muK * (lock ? 0.42 : 1 - dk * 0.3) * (fxK > 0 && !w.fr && !fxL ? 1 - fxK * 0.7 : 1) * (avl > 2 ? Math.max(0.72, 1 - (avl - 2) * 0.05) : 1), Bud = mu * N * h;
      // 옆: 미끄러지는 속도를 거의 다 없앰 (마찰 한도 안에서)
      const Kl = kOf(S, rx, ry, rz, sx, sy, sz); let jl = -vl / Kl * 0.85;
      // 앞뒤
      const Kf = kOf(S, rx, ry, rz, tx, ty, tz); let jf = 0;
      const share = st.N / Math.max(1, Nd), Mw = S.M;
      if (hold || lock) jf = -vfw / Kf;   // 바퀴 잠금 (주차 · 핸드브레이크 뒷바퀴)
      else if (fxL) {   // 픽시: 앞바퀴는 그냥 구르고, 잠긴 뒷바퀴는 미끄러지는 방향의 반대로만 끌림 (옆으로 버티지 못함)
        if (!w.fr) { const sv = Math.hypot(vfw, vl) || 1e-4, F = Math.min((brake + drag) * Mw * h, Bud, sv / Math.max(Kf, Kl)); jf = -F * vfw / sv; jl = -F * vl / sv; }
      }
      else {
        if (w.drive && Fd) jf += Fd * Mw * share * h;
        const stop = (brake * Mw * (Nt > 0 ? st.N / Nt : 1 / Wd.length) + drag * Mw * (w.drive ? share : 0)) * h;
        if (stop > 0) { const need = -vfw / Kf - jf; jf += clamp(need, -stop, stop); }
      }
      // 마찰원: 앞뒤 + 옆이 한도를 넘으면 함께 줄임 (미끄러짐)
      const tot = Math.hypot(jf, jl); if (tot > Bud) { const k = Bud / tot; jf *= k; jl *= k; }
      st.sl = Math.abs(vl) > 1.5 && tot > Bud * 0.98;   // 미끄러지는 중 (타이어 소리 · 먼지)
      // v34 바닥 자국 세기 (0~1): 옆미끄럼 · 잠긴 바퀴 끌림 · 급제동/급출발로 접지 한도를 넘음 · 드리프트 뒷바퀴
      const afw = Math.abs(vfw), sat = tot > Bud * 0.98;
      let sk = avl > 2.2 ? Math.min(1, (avl - 2.2) / 4) : 0;
      if ((hold || lock) && afw > 3) sk = Math.max(sk, Math.min(1, afw / 10 + 0.3));
      else if (sat && afw > 4 && (brake > 0 || (Fd && thr > 0.8))) sk = Math.max(sk, 0.55);
      else if (brake >= T.brake && afw > 7 && !fxL) sk = Math.max(sk, 0.3);   // 세게 밟은 제동: 옅은 자국
      if (dk > 0.3 && afw + avl > 6) sk = Math.max(sk, 0.75 * dk);
      if (fxK > 0 && w.fr) sk = 0;   // 픽시 스키딩: 굴러가는 앞바퀴는 자국을 남기지 않음
      if (sk > st.sk) st.sk = sk;
      push(S, rx, ry, rz, tx * jf + sx * jl, ty * jf + sy * jl, tz * jf + sz * jl);
    }
    // ----- v34 드리프트 돕기 (네 바퀴 차): 미끄럼 각(차 머리 ↔ 진행 방향)을 핸들만큼(25~37°) 유지 — 더 돌면 되돌리고 덜 돌면 더 돌림 · 끝날 때(브레이크를 놓음)는 0° 로 펴짐 -----
    if (!S.moto && v.driftK > 0 && nC >= 2) {
      const sp2 = Math.hypot(V[0], V[2]);
      if (sp2 > 2) {
        const vfw2 = V[0] * R[6] + V[2] * R[8], vlf = V[0] * R[0] + V[2] * R[2], beta = Math.atan2(vlf, Math.max(Math.abs(vfw2), 0.5));   // > 0: 진행 방향이 차 머리 왼쪽 (오른쪽으로 돌며 꼬리가 밖으로)
        const st0 = drv ? v.steer : 0, s = Math.abs(st0) > 0.1 ? Math.sign(st0) : Math.sign(beta) || 1;
        const bt = v.drift && Math.abs(st0) > 0.1 ? 0.35 + 0.3 * Math.abs(st0) : 0;   // 목표 미끄럼 각 (rad)
        const wd = clamp(7 / Math.max(sp2, 5) + 3 * (bt - beta * s), -1.6, 2.4);   // 돌고 싶은 빠르기 (꺾는 쪽 +) = 진행 방향이 도는 빠르기 + 각 맞춤
        Wv[1] += (-s * wd - Wv[1]) * (1 - Math.exp(-h * 8)) * v.driftK;
        // 미끄러지는 뒷바퀴가 미는 힘으로 진행 방향이 차 머리 쪽으로 감겨 들어감 (속도는 그대로 — 그립 주행보다 조금 더 날카롭게 돎)
        const dl = beta * (1 - Math.exp(-h * 1.2)) * v.driftK, cs = Math.cos(dl), sn = Math.sin(dl), vx0 = V[0];
        V[0] = vx0 * cs - V[2] * sn; V[2] = V[2] * cs + vx0 * sn;
      }
    } else if (!S.moto && hand && nC >= 2 && Math.abs(drv ? v.steer : 0) < 0.25) Wv[1] *= Math.exp(-h * 7);   // 곧게 핸드브레이크: 꼬리가 천천히만 돌게 (조금만 비뚤어도 팽이처럼 돌던 것)
    // ----- 오토바이 균형: 타는 사람이 기울여 버팀 (돌 때는 안쪽으로 기울임) -----
    //  v33.2 기울기 목표는 핸들이 뜻하는 회전(조향각)으로 — 착지 직후 흔들리는 실제 회전 속도를 쓰면 목표가 튀어 멀쩡한 바이크가 넘어졌다
    //  · 넘어짐 = 실제로 누웠을 때만 (69° 넘게, 또는 57° 넘게 누워 핸들·발판이 땅에 닿음)
    if (S.moto && !v.fallen && !v.dead) {
      const fwx = R[6], fwy = R[7], fwz = R[8], roll = Math.atan2(R[1], R[4]);   // 왼쪽(로컬 x)이 들린 만큼 +
      const yrK = fxK > 0 ? yrP * (fxL ? 0.6 : 1) : vf * Math.tan(ang) / S.wb, tgt = nC ? clamp(Math.atan(yrK * vf / g) + (fxL ? bkB * 0.35 * fxK : 0), -0.75, 0.75) : roll * 0.5;   // 스키딩: 꼬리가 흐르는 만큼 안쪽으로 더 눕힘
      const err = tgt - roll, wr = Wv[0] * fwx + Wv[1] * fwy + Wv[2] * fwz;
      if ((nC || nH) && (Math.abs(roll) > 1.2 || (nH && Math.abs(roll) > 1))) v.fallen = true;
      else {
        // 두 바퀴가 다 닿아 있으면 타는 사람이 차체 회전(땅에 수직인 축)을 핸들 방향에 맞춤 — 착지·턱 뒤에 팽이처럼 돌지 않게
        if (fxL && nC === 2 && fspd > 1) {   // 픽시 스키딩: 꼬리를 핸들만큼(최대 29°) 흘림 · 핸들이 가운데면 살짝 흘렀다가 좌우로 살랑임 (v.skT = 끌린 시간 · v.skS = 처음 흐르는 쪽)
          const st0 = v.steer, tk = v.skT || 0, bT = (st0 * 0.5 + (1 - Math.min(1, Math.abs(st0) * 2)) * (v.skS || 1) * (0.2 * Math.exp(-tk * 2) + 0.1 * Math.cos(tk * 7))) * clamp(fspd / 5, 0, 1);
          Wv[1] -= (yrP * 0.3 + clamp(9 * (bT - bkB), -3.4, 3.4) + Wv[1]) * (1 - Math.exp(-h * 16)) * fxK;
        } else if (nC === 2 && fspd > 2) { const dy = (yrK + Wv[1]) * (1 - Math.exp(-h * (brake > 0 ? 25 : 5))); Wv[1] -= dy; }   // v34 제동 중엔 세게 (앞으로 쏠려 가벼워진 뒷바퀴가 밀려 팽이처럼 돌지 않게)
        const kp = nC ? 160 : 40, kd = nC ? 26 : 8, acc = (kp * err - kd * wr) * h;
        Wv[0] += fwx * acc; Wv[1] += fwy * acc; Wv[2] += fwz * acc;   // 앞 축 둘레로 (각가속 그대로)
      }
    }
    // ----- 공중 자세 (사람 운전자만 조금): 가속 = 앞으로 숙임 · 후진 = 들기 · 조향 = 옆으로 굴림 -----
    //  v33.2 오토바이는 타는 사람이 몸으로 앞뒤 수평을 잡아 두 바퀴로 내림 (W/S 는 조금만 숙이고 듦)
    if (!nC && !nH) {
      if (S.moto && drv && !v.fallen && !v.dead) {
        const lxw = R[0], lyw = R[1], lzw = R[2], pitch = Math.asin(clamp(R[7], -1, 1));
        const tp = -thr * 0.12, wp = Wv[0] * lxw + Wv[1] * lyw + Wv[2] * lzw;
        const a = (-9 * (tp - pitch) - 4 * wp) * h; Wv[0] += lxw * a; Wv[1] += lyw * a; Wv[2] += lzw * a;
      } else if (v.airT > 0.08 && drv && !T.animal && R[4] > 0.4) {
        // v34 공중 (네 바퀴 차): 차 머리를 날아가는 길 쪽(절반만큼)으로 · 옆 기울기는 0 으로 천천히 맞춤 → 점프대에서 가속을 누른 채 뛰어도 앞코로 박지 않고 네 바퀴로 내림
        //  0.6초 넘게 뜨면 사람이 W/S(▲▼)로 앞뒤 · A/D(◀▶)로 옆을 기울일 수 있음 (예전처럼)
        const lxw = R[0], lyw = R[1], lzw = R[2], fwx = R[6], fwy = R[7], fwz = R[8];
        const wp = Wv[0] * lxw + Wv[1] * lyw + Wv[2] * lzw, wrl = Wv[0] * fwx + Wv[1] * fwy + Wv[2] * fwz, pitch = Math.asin(clamp(fwy, -1, 1)), roll = Math.asin(clamp(lyw, -1, 1));
        const ctl = v.airT > 0.6 && v.driver.isPlayer, tp = clamp(Math.atan2(V[1], Math.max(Math.hypot(V[0], V[2]), 1)) * 0.5, -0.45, 0.3) - (ctl ? thr * 0.45 : 0), tr = ctl ? -Cc.steer * 0.5 : 0;
        const a = (-6 * (tp - pitch) - 3 * wp) * h, b = (-5 * (tr - roll) - 2.5 * wrl) * h;
        Wv[0] += lxw * a + fwx * b; Wv[1] += lyw * a + fwy * b; Wv[2] += lzw * a + fwz * b;
      }
      const dmp = Math.exp(-0.15 * h); Wv[0] *= dmp; Wv[1] *= dmp; Wv[2] *= dmp;
    }
    // ----- 적분 -----
    const wl = Math.hypot(Wv[0], Wv[1], Wv[2]); if (wl > 14) { Wv[0] *= 14 / wl; Wv[1] *= 14 / wl; Wv[2] *= 14 / wl; }
    const vl2 = Math.hypot(V[0], V[1], V[2]); if (vl2 > 90) { V[0] *= 90 / vl2; V[1] *= 90 / vl2; V[2] *= 90 / vl2; }
    C[0] += V[0] * h; C[1] += V[1] * h; C[2] += V[2] * h;
    const q = v.q, hx = Wv[0] * h * 0.5, hy = Wv[1] * h * 0.5, hz = Wv[2] * h * 0.5;
    const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
    q.set(qx + hx * qw + hy * qz - hz * qy, qy + hy * qw + hz * qx - hx * qz, qz + hz * qw + hx * qy - hy * qx, qw - hx * qx - hy * qy - hz * qz).normalize();
    mat(q);
    // 박힌 만큼 위로 밀어냄 (가장 깊은 접점 기준)
    let pen = 0; for (const c of _cn) pen = Math.max(pen, c.d);
    if (pen > 0.004) C[1] += Math.min(pen, 0.5) * 0.8;
    v.pos.set(C[0] - lx(cg[0], cg[1], cg[2]), C[1] - ly(cg[0], cg[1], cg[2]), C[2] - lz(cg[0], cg[1], cg[2]));
    v.vx = V[0]; v.vy = V[1]; v.vz = V[2]; v.w.set(Wv[0], Wv[1], Wv[2]);
    v.nC = nC; v.nH = nH;
    // ----- 건물·나무·바위 -----
    collideWorld(v, S, ctx);
    // 깊은 물: 들어가지 못하고 멈춘다
    const hc = heightAt(v.pos.x, v.pos.z);
    if (hc < WATER_Y - T.wade && groundAt(v.pos.x, v.pos.z, v.pos.y) <= hc + 0.05) {
      v.pos.x = ox; v.pos.z = oz; v.waterBlock = (v.waterBlock || 0) + 1;
      const s2 = Math.hypot(v.vx, v.vz); if (s2 > 6 && ctx) ctx.impact(v, s2 * 0.5, null);
      v.vx = v.vz = 0;
    }
  }
  // ---------- 상자 충돌 (수평 분리축) — 회전까지 주는 충격량 ----------
  const _sat = { o: 0, nx: 0, nz: 0 };
  function sat(cx, cz, fx, fz, rx, rz, hl, hw, b) {
    const bx = (b.x0 + b.x1) / 2, bz = (b.z0 + b.z1) / 2, ex = (b.x1 - b.x0) / 2, ez = (b.z1 - b.z0) / 2, dx = cx - bx, dz = cz - bz;
    let best = 1e9, nx = 0, nz = 0;
    for (let k = 0; k < 4; k++) {
      const ax = k === 0 ? 1 : k === 1 ? 0 : k === 2 ? fx : rx, az = k === 0 ? 0 : k === 1 ? 1 : k === 2 ? fz : rz;
      const ro = Math.abs(fx * ax + fz * az) * hl + Math.abs(rx * ax + rz * az) * hw, rb = Math.abs(ax) * ex + Math.abs(az) * ez;
      const d = dx * ax + dz * az, o = ro + rb - Math.abs(d);
      if (o <= 0) return null;
      if (o < best) { best = o; const sg = d < 0 ? -1 : 1; nx = ax * sg; nz = az * sg; }
    }
    _sat.o = best; _sat.nx = nx; _sat.nz = nz; return _sat;
  }
  // 차 직사각형에서 방향 (dx, dz) 로 가장 먼 곳 (두 모서리가 비슷하면 그 가운데 — 정면 충돌에 엉뚱하게 돌지 않게)
  const _sp = [0, 0];
  function support(cx, cz, fx, fz, rx, rz, hl, hw, dx, dz) {
    const a = fx * dx + fz * dz, b = rx * dx + rz * dz;
    const ff = Math.abs(a) < 0.25 ? 0 : a > 0 ? 1 : -1, rr = Math.abs(b) < 0.25 ? 0 : b > 0 ? 1 : -1;
    _sp[0] = cx + fx * hl * ff + rx * hw * rr; _sp[1] = cz + fz * hl * ff + rz * hw * rr; return _sp;
  }
  function collideWorld(v, S, ctx) {
    const T = v.T, fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw), Rr = T.R + 0.5;
    queryBoxes(v.pos.x - Rr, v.pos.z - Rr, v.pos.x + Rr, v.pos.z + Rr, _b);
    if (!_b.length) return;
    mat(v.q);
    const cg = S.cg, cy = v.pos.y + ly(cg[0], cg[1], cg[2]);
    const tilt = R[4];   // 위쪽이 하늘을 보는 정도 (뒤집히면 차체 높이 대신 폭이 세로)
    const y0 = Math.min(v.pos.y + 0.5, cy - 0.3), y1 = Math.max(v.pos.y + T.H * Math.max(0.4, tilt), cy + 0.4);
    for (let it = 0; it < 3; it++) {
      let hit = false;
      for (const b of _b) {
        if (b.y1 <= y0 || b.y0 >= y1) continue;
        if (b.vramp && v.pos.y + 0.7 >= rampYAt(b.vramp, v.pos.x, v.pos.z)) continue;   // v34 점프대 받침: 경사로 위·앞(낮은 끝)에 있는 차는 막지 않음 — 옆·뒤에서 오면 벽
        const ccx = v.pos.x + fx * T.zc, ccz = v.pos.z + fz * T.zc;
        const s = sat(ccx, ccz, fx, fz, rx, rz, T.hl, T.hw, b);
        if (!s) continue;
        const nx = s.nx, nz = s.nz, o = s.o;
        // 접점 = 상자 쪽으로 가장 깊이 들어간 곳 (무게중심 높이)
        const sp = support(ccx, ccz, fx, fz, rx, rz, T.hl, T.hw, -nx, -nz);
        C[0] = v.pos.x + lx(cg[0], cg[1], cg[2]); C[1] = cy; C[2] = v.pos.z + lz(cg[0], cg[1], cg[2]);
        V[0] = v.vx; V[1] = v.vy; V[2] = v.vz; Wv[0] = v.w.x; Wv[1] = v.w.y; Wv[2] = v.w.z;
        const prx = sp[0] - C[0], pry = 0, prz = sp[1] - C[2];
        let vn = pvx(prx, pry, prz) * nx + pvz(prx, pry, prz) * nz;
        // 다른 모듈의 상자별 처리 (예: 울타리는 빠르면 부서짐) — true 면 이번엔 막지 않음
        if (ctx && ctx.hooks.length) {
          let pass = false; for (const f of ctx.hooks) if (f(v, b, Math.max(0, -vn), nx, nz, sp[0], cy, sp[1])) pass = true; if (pass) continue;
          // v36 처리 중에 속도를 바꾼 경우(크래시 볼 기둥 튕김) 그 속도로 다시 — 안 그러면 아래에서 처리 전 속도(V)로 되돌려 쓴다
          if (v.vx !== V[0] || v.vz !== V[2]) { V[0] = v.vx; V[1] = v.vy; V[2] = v.vz; Wv[0] = v.w.x; Wv[1] = v.w.y; Wv[2] = v.w.z; vn = pvx(prx, pry, prz) * nx + pvz(prx, pry, prz) * nz; }
        }
        hit = true; v.pos.x += nx * o; v.pos.z += nz * o; v.lastBox = b;
        if (vn < 0) {
          v.hitPt = [sp[0], cy, sp[1], G.time];   // v34 접점 (바닥 충돌 자국)
          if (ctx) ctx.impact(v, -vn, b);
          const K = kOf(S, prx, pry, prz, nx, 0, nz), jn = -(1.25 * vn) / K;
          push(S, prx, pry, prz, nx * jn, 0, nz * jn);
          // 벽을 긁는 마찰
          const tx = -nz, tz = nx, vt = pvx(prx, pry, prz) * tx + pvz(prx, pry, prz) * tz, Kt = kOf(S, prx, pry, prz, tx, 0, tz);
          const jt = clamp(-vt / Kt, -0.3 * jn, 0.3 * jn); push(S, prx, pry, prz, tx * jt, 0, tz * jt);
          v.vx = V[0]; v.vy = V[1]; v.vz = V[2]; v.w.set(Wv[0], Wv[1], Wv[2]);
        }
      }
      if (!hit) break;
    }
    const lim = HALF - 6; v.pos.x = clamp(v.pos.x, -lim, lim); v.pos.z = clamp(v.pos.z, -lim, lim);
  }
  // 바깥(차량끼리 충돌)에서 주는 충격량: 점 (px, py, pz) 에 (jx, jy, jz)
  function impulse(v, px, py, pz, jx, jy, jz) {
    syncIn(v);   // 다른 기기가 움직이는 차는 오일러 각만 바뀌므로 맞춰 둠
    const S = prep(v.T); mat(v.q);
    const cg = S.cg;
    C[0] = v.pos.x + lx(cg[0], cg[1], cg[2]); C[1] = v.pos.y + ly(cg[0], cg[1], cg[2]); C[2] = v.pos.z + lz(cg[0], cg[1], cg[2]);
    V[0] = v.vx; V[1] = v.vy; V[2] = v.vz; Wv[0] = v.w.x; Wv[1] = v.w.y; Wv[2] = v.w.z;
    push(S, px - C[0], py - C[1], pz - C[2], jx, jy, jz);
    v.vx = V[0]; v.vy = V[1]; v.vz = V[2]; v.w.set(Wv[0], Wv[1], Wv[2]);
  }
  // 두 차가 맞닿은 점에서 법선 방향 유효 질량 역수
  function kAt(v, px, py, pz, nx, ny, nz) {
    syncIn(v);
    const S = prep(v.T); mat(v.q); const cg = S.cg;
    return kOf(S, px - (v.pos.x + lx(cg[0], cg[1], cg[2])), py - (v.pos.y + ly(cg[0], cg[1], cg[2])), pz - (v.pos.z + lz(cg[0], cg[1], cg[2])), nx, ny, nz);
  }
  function cgY(v) { syncIn(v); const S = prep(v.T); mat(v.q); return v.pos.y + ly(S.cg[0], S.cg[1], S.cg[2]); }

  // ---------- 파생 값: 앞 속도 · 미끄러짐 · 접지 ----------
  function derive(v) {
    if (v.q) mat(v.q);
    const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), rx = Math.cos(v.yaw), rz = -Math.sin(v.yaw);
    v.f = v.vx * fx + v.vz * fz;
    v.slip = Math.abs(v.vx * rx + v.vz * rz);
    v.yawRate = v.w && v.q ? -(v.w.x * R[3] + v.w.y * R[4] + v.w.z * R[5]) : 0;   // 차 위쪽 축 둘레 (비탈에서 구르는 회전이 섞이지 않게)
    let c = 0; if (v.ws) for (const s of v.ws) if (s.c) c++;
    v.onGround = c > 0;
  }
  // ---------- 뒤집힘 ----------
  //  많이 기울고(위쪽이 하늘에서 66° 넘게) 바퀴가 하나도 닿지 않은 채 거의 멈추면 뒤집힘 — 오토바이는 쓰러지면
  function flipCheck(v, dt, S) {
    mat(v.q);
    const upY = R[4], slow = Math.hypot(v.vx, v.vy, v.vz) < 2.5 && v.w.length() < 1.6;
    if (v.nC) v.airT = 0; else v.airT += dt;
    const bad = S.moto ? (v.fallen || upY < 0.45) : (upY < 0.42 && !v.nC) || upY < 0;
    if (bad && slow) v.flipT += dt; else if (!bad) { v.flipT = 0; if (S.moto && upY > 0.9) v.fallen = false; }
    const was = v.flip; v.flip = v.flipT > 0.6;
    if (v.flip && !was && v.onFlip) v.onFlip(v);
  }
  // 다시 세우기: 1.2초 동안 들어 올리며 바로 세운 뒤 내려놓음 (예전 방향 그대로)
  const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
  function right(v) {
    if (!v.q || v.rightT > 0 || v.dead) return false;
    mat(v.q);
    const fx = R[6], fz = R[8], yaw = Math.hypot(fx, fz) > 0.3 ? Math.atan2(fx, fz) : v.yaw;
    v.rq0 = v.q.clone(); _eu.set(0, yaw, 0, 'YXZ'); v.rq1 = new THREE.Quaternion().setFromEuler(_eu);
    // 무게중심을 축으로 돌려 세움 (가로 위치 그대로, 높이 = 땅 + 무게중심 + 0.3m)
    const S = prep(v.T), cg = S.cg; v.rc = [v.pos.x + lx(cg[0], cg[1], cg[2]), v.pos.y + ly(cg[0], cg[1], cg[2]), v.pos.z + lz(cg[0], cg[1], cg[2])];
    v.ry1 = groundAt(v.rc[0], v.rc[2], v.rc[1]) + cg[1] + 0.3;
    v.rightT = 1.2; v.vx = v.vy = v.vz = 0; v.w.set(0, 0, 0); v.fallen = false; v.awake = true; v.sleepT = 0;
    return true;
  }
  function righting(v, dt, S) {
    v.rightT = Math.max(0, v.rightT - dt);
    const k = smoothstep01(1 - v.rightT / 1.2);
    v.q.copy(v.rq0).slerp(v.rq1, k); mat(v.q);
    const cg = S.cg, cy = lerp(v.rc[1], v.ry1, Math.min(1, k * 1.5)) + Math.sin(k * Math.PI) * 0.35;
    v.pos.set(v.rc[0] - lx(cg[0], cg[1], cg[2]), cy - ly(cg[0], cg[1], cg[2]), v.rc[2] - lz(cg[0], cg[1], cg[2]));
    v.vx = v.vy = v.vz = 0; v.w.set(0, 0, 0);
    toEuler(v); derive(v); v.flip = false; v.flipT = 0; v.airT = 0;
    for (const s of v.ws) { s.c = false; s.s = S.P.droop; }
    if (v.rightT <= 0) { v.onGround = false; }
  }

  // ---------- 바퀴 그림: 서스펜션만큼 오르내림 ----------
  //  앞바퀴는 조향 축(pivot)을, 뒷바퀴는 바퀴를 옮김 — 오토바이·말은 그대로
  function wheelVis(v) {
    const P = v.P, T = v.T; if (T.animal || T.two || !v.ws) return;
    let M = P.susp;
    if (!M) {
      M = P.susp = [];
      for (let i = 0; i < P.wheels.length && i < 4; i++) { const w = P.wheels[i], node = w.parent && w.parent !== P.body ? w.parent : w; M.push({ node, y0: node.position.y }); }
    }
    const S = prep(T);
    for (let i = 0; i < M.length && i < v.ws.length; i++) { const s = v.ws[i]; M[i].node.position.y = M[i].y0 - clamp(s.c ? s.s : S.P.droop, -S.P.bump, S.P.droop); }
  }
  // 다른 기기가 움직이는 차: 바퀴만 땅에 맞춰 보이게 (힘 계산 없음)
  function wheelsRemote(v) {
    if (v.T.animal || v.T.two) return;
    if (!v.q) setup(v);
    const S = prep(v.T); syncIn(v); mat(v.q);
    const ux = R[3], uy = R[4], uz = R[5];
    for (let i = 0; i < S.W.length; i++) {
      const w = S.W[i], st = v.ws[i];
      const ax = v.pos.x + lx(w.x, S.wr, w.z), ay = v.pos.y + ly(w.x, S.wr, w.z), az = v.pos.z + lz(w.x, S.wr, w.z);
      st.c = false; st.s = S.P.droop; if (uy < 0.25) continue;
      const G = gq(ax - ux * S.wr, az - uz * S.wr, ay - S.wr * uy - 0.05), un = ux * G.nx + uy * G.ny + uz * G.nz; if (un < 0.3) continue;
      const s = ((ax - (ax - ux * S.wr)) * G.nx + (ay - G.y) * G.ny + (az - (az - uz * S.wr)) * G.nz - S.wr) / un;
      if (s <= S.P.droop) { st.c = true; st.s = Math.max(s, -S.P.bump); }
    }
  }
  return { prep, setup, settle, step, right, impulse, kAt, cgY, wheelVis, wheelsRemote, syncIn, fromEuler, toEuler, derive, upY: (v) => { if (!v.q) return 1; mat(v.q); return R[4]; } };
})();
