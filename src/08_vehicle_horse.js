// ---------- 말 걸음걸이 (초대규모 2부) ----------
// 08_vehicle.js animateHorse 가 부른다. 05_models_veh_horse.js 의 뼈를 움직임:
//  P.legs[i].hip/mid/knee/fet (0 왼앞 · 1 오른앞 · 2 왼뒤 · 3 오른뒤) · P.neck(nk) · P.bones(nk2 · hd · 갈기 mn1/mn2 · 앞머리 fl · 꼬리 tl0~3 · 고삐 rn · 등자 st0/st1) · P.body
//  · 평보(4박자) → 속보(대각 2박자) → 구보(3박자) → 습보(4박자): 속도로 고르고(되돌아올 때 여유) 다리 박자를 부드럽게 옮김
//  · 디딘 발굽은 땅에 붙임(IK — 앞다리: 어깨 · 팔꿈치 / 뒷다리: 엉덩이 + 뒷무릎 · 비절이 함께 접힘) · 든 다리는 앞무릎 · 비절 · 구절을 접어 호를 그리며 앞으로
//  · 몸 오르내림 · 앞뒤 흔들림 = 디딘 다리가 눌리는 만큼 · 목 끄덕임 · 갈기 · 꼬리 · 점프(접기 → 앞다리 뻗어 착지) · 쓰러짐
//  · 고급 스킨 부품(날개 · 불꽃)은 HorseKit.ANIM[종류] 로
const HorseAnim = (() => {
  const TAU = Math.PI * 2, cl = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t;
  const sst = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapA = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const fr = (x) => x - Math.floor(x);
  const ang = (y, z) => Math.atan2(z, y);   // (y, z) 평면 각 — rotation.x 를 더하면 그만큼 돈다 (+ = 아래로 뻗은 마디가 뒤로)
  const _r = [0, 0];
  const rot = (y, z, t) => { const c = Math.cos(t), s = Math.sin(t); _r[0] = y * c - z * s; _r[1] = y * s + z * c; return _r; };
  // ----- 다리 마디 (뼈 쉼 자리에서 · 몸 좌표 y z) -----
  let LEG = null;
  function legs() {
    if (LEG) return LEG;
    const at = {}; for (const b of HorseKit.BONES0) at[b[0]] = b[2];
    LEG = [0, 1, 2, 3].map((i) => {
      const a = at['L' + i + 'a'], b = at['L' + i + 'b'], c = at['L' + i + 'c'], d = at['L' + i + 'd'], F = i < 2;
      const L = { F, A: [a[1], a[2]], AB: [b[1] - a[1], b[2] - a[2]], BC: [c[1] - b[1], c[2] - b[2]], CD: [d[1] - c[1], d[2] - c[2]], D0: [d[1], d[2]] };
      L.l1 = Math.hypot(L.AB[0], L.AB[1]); L.phAB = ang(L.AB[0], L.AB[1]);
      const Ty = L.D0[0] - L.A[0], Tz = L.D0[1] - L.A[1]; L.bend = Math.sign(wrapA(L.phAB - ang(Ty, Tz))) || 1;
      L.rest = Math.hypot(Ty, Tz);
      return L;
    });
    return LEG;
  }
  // 앞다리: 앞무릎 굽힘 kc 를 주고 구절(F) 에 닿게 어깨 · 팔꿈치 (두 마디 IK) → o = [어깨, 팔꿈치, 앞무릎] (부모 기준 회전)
  function solveFront(L, Fy, Fz, kc, o) {
    const t = rot(L.CD[0], L.CD[1], kc), l2y = L.BC[0] + t[0], l2z = L.BC[1] + t[1], l1 = L.l1, l2 = Math.hypot(l2y, l2z);
    let Ty = Fy - L.A[0], Tz = Fz - L.A[1], d = Math.hypot(Ty, Tz) || 1e-4;
    const dMax = l1 + l2 - 1e-3, dMin = Math.abs(l1 - l2) + 1e-3;
    if (d > dMax || d < dMin) { const k = (d > dMax ? dMax : dMin) / d; Ty *= k; Tz *= k; d = d > dMax ? dMax : dMin; }
    const b = Math.acos(cl((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), ph1 = ang(Ty, Tz) + L.bend * b;
    const By = l1 * Math.cos(ph1), Bz = l1 * Math.sin(ph1), ph2 = ang(Ty - By, Tz - Bz);
    const Ta = wrapA(ph1 - L.phAB), Tb = wrapA(ph2 - ang(l2y, l2z));
    o[0] = Ta; o[1] = wrapA(Tb - Ta); o[2] = kc; return Ta + o[1] + kc;   // 정강이 누적 각
  }
  // 뒷다리: 뒷무릎(δ)과 비절이 함께 접힘(상호 장치) + 비절 더 굽힘 kh — 길이가 맞는 δ 를 이분법 · 엉덩이 각으로 방향 → o = [엉덩이, 뒷무릎, 비절]
  function solveHind(L, Fy, Fz, kh, o) {
    const Ty = Fy - L.A[0], Tz = Fz - L.A[1], d = Math.hypot(Ty, Tz) || 1e-4, c = rot(L.CD[0], L.CD[1], -kh), cy = c[0], cz = c[1];
    let lo = -0.25, hi = 1.95, Vy = 0, Vz = 0;
    for (let k = 0; k < 18; k++) {
      const m = (lo + hi) / 2, b = rot(L.BC[0], L.BC[1], m); Vy = L.AB[0] + b[0] + cy; Vz = L.AB[1] + b[1] + cz;
      if (Math.hypot(Vy, Vz) > d) lo = m; else hi = m;
    }
    const dl = (lo + hi) / 2, b = rot(L.BC[0], L.BC[1], dl); Vy = L.AB[0] + b[0] + cy; Vz = L.AB[1] + b[1] + cz;
    const Ta = wrapA(ang(Ty, Tz) - ang(Vy, Vz));
    o[0] = Ta; o[1] = dl; o[2] = -dl - kh; return Ta - kh;
  }
  // ----- 걸음새 표 -----
  //  off: 다리마다 딛는 때(한 주기 0~1 · [왼앞, 오른앞, 왼뒤, 오른뒤]) · D: 디딤 비율 · f: 걸음 수(Hz) · liftF/H: 든 다리 구절 높이 · flexF: 앞무릎 접힘 · fold: 구절 접힘
  //  bob/pitch: 눌림 → 몸 오르내림 · 앞뒤 흔들림 · neck/head: 목 · 머리 기본 각 · nod: 끄덕임 · fz: 앞다리 디딤 자리 앞으로
  const GAIT = [
    { off: [0.25, 0.75, 0, 0.5], D: 0.63, f: 0.92, liftF: 0.11, liftH: 0.085, flexF: 1.05, flexH: 0.25, foldF: 0.75, foldH: 0.6, bob: 0.016, pitch: 0.012, neck: 0.06, head: 0.02, nod: 0.06, fz: 0.0 },
    { off: [0, 0.5, 0.5, 0], D: 0.42, f: 1.38, liftF: 0.24, liftH: 0.17, flexF: 1.75, flexH: 0.45, foldF: 1.15, foldH: 0.9, bob: 0.036, pitch: 0.012, neck: -0.04, head: -0.04, nod: 0.02, fz: 0.03 },
    { off: [0.27, 0.52, 0, 0.27], D: 0.36, f: 1.72, liftF: 0.27, liftH: 0.2, flexF: 1.85, flexH: 0.5, foldF: 1.25, foldH: 1.0, bob: 0.04, pitch: 0.055, neck: 0.06, head: -0.06, nod: 0.09, fz: 0.05 },
    { off: [0.4, 0.53, 0, 0.11], D: 0.24, f: 2.2, liftF: 0.3, liftH: 0.24, flexF: 2.0, flexH: 0.6, foldF: 1.4, foldH: 1.15, bob: 0.05, pitch: 0.05, neck: 0.2, head: -0.2, nod: 0.11, fz: 0.07 },
  ];
  const KEYS = ['D', 'f', 'liftF', 'liftH', 'flexF', 'flexH', 'foldF', 'foldH', 'bob', 'pitch', 'neck', 'head', 'nod', 'fz'];
  const UP = [2.6, 6.2, 10.5], DOWN = [2.1, 5.4, 9.6];   // 걸음새 올림 · 내림 속도 (m/s)
  const RMAX = [0.72, 0.72, 0.66, 0.66];                 // 디딤 반 보폭 한계 (넘으면 걸음 수를 올림)
  const _o = [0, 0, 0], GP = {};
  // 점프 자세 [위 관절, 가운데, 앞무릎/비절, 구절] — 오를 때(0) · 내려올 때(1)
  const JF0 = [-0.55, -0.75, 2.15, 1.0], JF1 = [-0.5, -0.2, 0.15, -0.15], JH0 = [0.35, 0.15, -0.35, 0.7], JH1 = [-0.35, 0.75, -0.8, 0.9];
  function state(v) {
    if (v.hs) return v.hs;
    return (v.hs = { cyc: Math.random(), g: 0, w: [1, 0, 0, 0], off: GAIT[0].off.slice(), bob: 0, pitch: 0, nodV: 0, t: Math.random() * 10, idle: 0, snd: 0, ps: [0, 0, 0, 0], tdn: [0, 0, 0, 0], airK: 0, mane: 0, maneV: 0 });
  }
  // 한 프레임
  function animate(v, dt) {
    const P = v.P; if (!P.bones || !P.legs[0].fet) return;
    const S = state(v), Lg = legs(), B = P.bones, sp = Math.abs(v.f), dir = v.f < 0 ? -1 : 1;
    S.t += dt; dt = Math.min(dt, 0.05);
    if (v.dead) { dead(v, P, S, dt); return; }
    v.deadT = 0; P.body.rotation.z = 0;
    // 걸음새 고르기 (여유 있게) · 무게를 부드럽게
    const gsp = dir < 0 ? Math.min(sp, 2) : sp;   // 뒷걸음은 평보만
    while (S.g < 3 && gsp > UP[S.g]) S.g++;
    while (S.g > 0 && gsp < DOWN[S.g - 1]) S.g--;
    let wsum = 0; for (let g = 0; g < 4; g++) { S.w[g] += ((g === S.g ? 1 : 0) - S.w[g]) * Math.min(1, dt * 4); wsum += S.w[g]; }
    for (const k of KEYS) { let s = 0; for (let g = 0; g < 4; g++) s += GAIT[g][k] * S.w[g]; GP[k] = s / wsum; }
    for (let i = 0; i < 4; i++) { const d = fr(GAIT[S.g].off[i] - S.off[i] + 0.5) - 0.5; S.off[i] = fr(S.off[i] + d * Math.min(1, dt * 5)); }
    // 걸음 수 · 반 보폭: 몸이 sp 로 나아가면 디딘 발굽은 D/f 초 동안 2R 만큼 뒤로 (R = sp·D/2f) — 한계를 넘으면 걸음 수를 올림
    const go = sst(0.05, 0.7, sp), D = GP.D;
    let f = GP.f; const Rn = sp * D / (2 * f); if (Rn > RMAX[0]) f = sp * D / (2 * RMAX[0]);
    S.cyc = fr(S.cyc + f * dt * go * dir);
    v.phase = S.cyc * TAU;
    // 공중 (점프 · 낙하): 0 땅 → 1 공중
    S.airK = cl(S.airK + (v.onGround ? -dt * 7 : dt * 6), 0, 1); v.airK = S.airK;
    const air = sst(0, 1, S.airK), fall = sst(1.5, -2.5, v.vy || 0);
    // 다리마다: 디딤(눌림) · 듦
    let cF = 0, cH = 0;
    const tgt = S.tg || (S.tg = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]);
    for (let i = 0; i < 4; i++) {
      const L = Lg[i], ps = fr(S.cyc - S.off[i]), R = Math.min(RMAX[i], sp * D / (2 * f)) * go, zc = L.D0[1] + (L.F ? GP.fz * go : 0);
      let y, z, k1, fold, comp = 0;
      if (ps < D) {   // 디딤: 발굽이 땅에 붙어 뒤로 (끝에서 뒤꿈치가 들림)
        const s = ps / D; z = zc + R * (1 - 2 * s); comp = Math.sin(Math.PI * s);
        const bo = sst(0.78, 1.0, s) * go; y = L.D0[0] + 0.045 * bo; k1 = 0; fold = 0.55 * bo;
      } else {        // 듦: 접어 올려 앞으로 호를 그림 (앞다리는 앞무릎 · 뒷다리는 비절)
        const w = (ps - D) / (1 - D), lift = (L.F ? GP.liftF : GP.liftH) * go;
        z = zc - R + 2 * R * sst(L.F ? 0.08 : 0.04, L.F ? 0.9 : 0.92, w);
        y = L.D0[0] + 0.045 * (1 - sst(0, 0.15, w)) * go + lift * Math.pow(Math.sin(Math.PI * Math.min(1, w * (L.F ? 1.12 : 1.05))), 0.85);
        k1 = (L.F ? GP.flexF : GP.flexH) * go * Math.sin(Math.PI * Math.min(1, w / 0.86));
        fold = (L.F ? GP.foldF : GP.foldH) * go * Math.sin(Math.PI * Math.min(1, w / 0.84));
      }
      if (L.F) cF += comp; else cH += comp;
      // 발굽 닿는 소리 (디딤 시작)
      const tdn = ps < D ? 1 : 0; if (tdn && !S.tdn[i] && sp > 0.8 && S.t - S.snd > 0.07 && !v.airK) { S.snd = S.t; Audio.hoof && Audio.hoof(v.pos, v.driver === G.player, S.w[3] + S.w[2] * 0.6); }
      S.tdn[i] = tdn;
      const T = tgt[i]; T[0] = y; T[1] = z; T[2] = k1; T[3] = fold;
    }
    // 몸: 눌림 합 − 평균 → 오르내림 · 앞 − 뒤 → 앞뒤 흔들림 (부드럽게)
    const mean = 4 * D * 2 / Math.PI, bobT = -GP.bob * (cF + cH - mean) * go - 0.02 * go * (S.w[3] + S.w[2] * 0.5), pitT = GP.pitch * (cF - cH) * go;
    S.bob += (bobT - S.bob) * Math.min(1, dt * 14); S.pitch += (pitT - S.pitch) * Math.min(1, dt * 10);
    let bob = S.bob, pitch = S.pitch;
    if (air > 0) { bob = mix(bob, 0, air); pitch = mix(pitch, cl(-(v.vy || 0) * 0.035, -0.2, 0.2), air); }
    P.body.position.y = bob; P.body.rotation.x = pitch;
    // 다리 IK (땅 자리 → 몸 좌표: 오르내림 · 흔들림 되돌림)
    for (let i = 0; i < 4; i++) {
      const L = Lg[i], T = tgt[i], Lp = P.legs[i];
      const q = rot(T[0] - bob, T[1], -pitch), cum = L.F ? solveFront(L, q[0], q[1], T[2], _o) : solveHind(L, q[0], q[1], T[2], _o);
      let a = _o[0], b = _o[1], c = _o[2], d = -cum - pitch + T[3];
      if (air > 0) {   // 점프: 오를 때 앞다리를 접어 올리고 뒷다리는 차고 나감 → 내려올 때 앞다리를 내밀고 뒷다리는 몸 밑으로
        const J0 = L.F ? JF0 : JH0, J1 = L.F ? JF1 : JH1;
        a = mix(a, mix(J0[0], J1[0], fall), air); b = mix(b, mix(J0[1], J1[1], fall), air); c = mix(c, mix(J0[2], J1[2], fall), air); d = mix(d, mix(J0[3], J1[3], fall), air);
      }
      Lp.hip.rotation.x = a; Lp.mid.rotation.x = b; Lp.knee.rotation.x = c; Lp.fet.rotation.x = d;
      Lp.hip.rotation.z = 0;
    }
    // 목 · 머리: 걸음새 기본 각 + 앞다리 눌림 따라 끄덕임 · 공중에서는 목을 앞으로 뻗음
    const nod = GP.nod * (cF - mean / 2) * go;
    S.nodV += (nod - S.nodV) * Math.min(1, dt * 10);
    const idle = 1 - go;
    const look = idle * (0.16 * Math.sin(S.t * 0.37) * sst(0.3, 0.8, Math.sin(S.t * 0.13))), graze = idle * 0.1 * sst(0.6, 0.95, Math.sin(S.t * 0.21 + 1));
    let nx = GP.neck * go + S.nodV + graze + 0.03 * Math.sin(S.t * 0.9) * idle;
    nx = mix(nx, -0.12 + 0.3 * fall, air);
    P.neck.rotation.set(nx, look, 0);
    B.nk2.rotation.set(nx * 0.45, look * 0.6, 0);
    B.hd.rotation.set(GP.head * go - nx * 0.55 + 0.05 * idle + mix(0, 0.15 * fall - 0.1, air), look * 0.4, 0);
    // 기사 갑옷(10_dm_modes.js knightOn — 목 · 머리 덮개가 목 뼈 하나에 붙음): 목 윗마디 · 머리를 쉼 자세로 · 갈기 · 앞머리는 덮개 속으로 접음
    const kn = !!(v.knN && v.knN.visible), hs = kn ? 0.02 : 1;
    if (kn) { B.nk2.rotation.set(0, 0, 0); B.hd.rotation.set(0, 0, 0); }
    if (B.mn1.scale.x !== hs) { B.mn1.scale.setScalar(hs); B.mn2.scale.setScalar(hs); B.fl.scale.setScalar(hs); }
    // 갈기 · 앞머리: 몸이 오르내리는 속도에 늦게 따라 출렁 + 달리면 뒤로 날림
    const bv = (bob - (S.lb || 0)) / Math.max(dt, 1e-3); S.lb = bob;
    S.maneV += (-bv * 1.6 - S.mane * 60) * dt; S.maneV *= Math.exp(-dt * 6); S.mane += S.maneV * dt; S.mane = cl(S.mane, -0.5, 0.5);
    const run = sst(4, 14, sp), mz = -S.mane * 0.8 - 0.22 * run + 0.04 * Math.sin(S.t * 1.3), mx = 0.25 * run + 0.06 * Math.sin(S.t * 7 + 1) * run + 0.4 * air;
    B.mn1.rotation.set(mx, 0, mz); B.mn2.rotation.set(mx * 1.1, 0, mz * 1.1 + 0.03 * Math.sin(S.t * 2.1));
    B.fl.rotation.set(0.3 * run + 0.25 * air - S.mane * 0.3, 0, 0.05 * Math.sin(S.t * 1.7));
    // 꼬리: 쉴 때 파리 쫓듯 휘두름 · 달리면 들려 뒤로 흐름 (마디마다 늦게)
    const sw = idle * 0.22 * Math.max(0, Math.sin(S.t * 0.55)) ** 3, tl = 0.1 + 0.42 * run + 0.25 * air + 0.04 * go;
    for (let k = 0; k < 4; k++) {
      const bn = B['tl' + k]; bn.rotation.x = (k ? tl * 0.35 : tl) + (k ? 0.04 * Math.sin(S.t * 5 - k) * run : 0) - S.mane * 0.2 * (k > 0);
      bn.rotation.z = (0.07 + sw) * Math.sin(S.t * (1.3 + sw * 6) - k * 0.9) * (k ? 0.8 : 0.6) + 0.06 * run * Math.sin(S.t * 9 - k * 1.2);
    }
    // 고삐 · 등자: 탄 사람이 있으면 손 · 발 자리로 (손은 머리 끄덕임을 조금 따라감) · 없으면 목에 걸쳐 둠
    rider(v, P, S, sp);
    if (HorseKit.ANIM[P.hkind]) HorseKit.ANIM[P.hkind](P, v, { t: S.t, cyc: S.cyc, w: S.w, sp, go, air, fall, run, dt });
  }
  const _rn = new THREE.Vector3();
  function rider(v, P, S, sp) {
    const B = P.bones, rig = P.rig, R = rig && rig.rein, ST = rig && rig.stirrup, on = !!v.driver;
    const rest = P.hrest, bi = P.hbi;
    if (on && R) {
      const trot = S.w[1], gal = S.w[2] + S.w[3];
      // 탄 사람 몸 오르내림: 속보는 한 대각마다 일어섰다 앉음(경속보) · 구보 · 습보는 몸을 앞으로 숙이고 엉덩이를 띄움
      v.rBob = -S.bob * 0.4 + trot * 0.05 * Math.max(0, Math.sin(S.cyc * TAU)) * sst(2, 3, sp) + gal * 0.05 * sst(6, 10, sp);
      v.rLean = gal * 0.28 * sst(6, 12, sp) + trot * 0.08;
      const hy = R[1] + v.rBob * 0.6 - gal * 0.04, hz = R[2] + S.nodV * 0.5 + gal * 0.06;
      v.hRein = v.hRein || [0, 0, 0]; v.hRein[0] = R[0]; v.hRein[1] = hy; v.hRein[2] = hz;
      B.rn.position.set(0, hy, hz);
      const fy = ST[1] + v.rBob;
      B.st0.position.set(ST[0], fy, ST[2]); B.st1.position.set(-ST[0], fy, ST[2]);
    } else {
      v.rBob = 0; v.rLean = 0; v.hRein = null;
      const r = rest[bi.rn]; B.rn.position.set(r[0], r[1], r[2]);
      const a = rest[bi.st0], b = rest[bi.st1], sw = 0.03 * Math.sin(S.t * 3.1) * sst(1, 6, sp);
      B.st0.position.set(a[0], a[1], a[2] + sw); B.st1.position.set(b[0], b[1], b[2] - sw);
    }
  }
  // 쓰러짐: 옆으로 눕고 다리 · 목이 처짐
  function dead(v, P, S, dt) {
    v.deadT += dt; const k = sst(0, 1, cl(v.deadT / 0.7, 0, 1)), B = P.bones;
    P.body.rotation.set(0, 0, k * 1.45); P.body.position.y = -k * 0.55;
    P.legs.forEach((Lp, i) => { const F = i < 2, j = i % 2 ? 1.1 : 0.85; Lp.hip.rotation.x = (F ? 0.25 : -0.2) * k * j; Lp.mid.rotation.x = (F ? 0.1 : 0.45) * k * j; Lp.knee.rotation.x = (F ? 0.55 : -0.45) * k * j; Lp.fet.rotation.x = 0.4 * k; });
    P.neck.rotation.set(0.35 * k, 0, -0.25 * k); B.nk2.rotation.set(0.2 * k, 0, 0); B.hd.rotation.set(0.15 * k, 0, 0);
    for (let q = 0; q < 4; q++) B['tl' + q].rotation.set(0.1 * k, 0, 0);
    v.rBob = 0; v.hRein = null;
    if (HorseKit.ANIM[P.hkind]) HorseKit.ANIM[P.hkind](P, v, { t: S.t += dt, cyc: S.cyc, w: S.w, sp: 0, go: 0, air: 0, fall: 0, run: 0, dt, dead: k });
  }
  return { animate, solveFront, solveHind, legs, GAIT };
})();
