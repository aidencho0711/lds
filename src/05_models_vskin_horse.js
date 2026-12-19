// ============================================================
// 05_models_vskin_horse.js — 초대규모 2부: 말 고급 스킨 (울트라레어 · 겉모습만 — 속도 · 체력 · 좌석은 그대로)
//  · 모양은 새 말(05_models_veh_horse.js HorseKit.build)에 털 색 묶음 + o.extra(ctx) 로 뼈 · 부품을 더함
//  · 페가수스: 진주빛 흰 말 · 큰 깃털 날개(뼈 셋 — 안 탔을 때는 몸에 접고 · 타면 등 뒤로 들어 접고 · 빨리 달리면 펼치고 · 점프 때 날갯짓)
//        금빛 갈기 끝 · 금 발굽 · 이마 별 · 별 수 놓은 하늘색 깔개 · 날개 끝과 발굽의 은은한 금빛
//  · 나이트메어: 흑요석 말 · 불꽃 갈기 · 불꽃 꼬리 · 불붙은 발굽 · 이글거리는 눈과 콧구멍 · 검은 쇠 마구 (불꽃 뼈가 일렁이고 달리면 뒤로 날림)
//  · 오로라: 라벤더 진주빛 유니콘 · 나선 뿔(금 끝 · 빛 띠) · 극광 갈기와 꼬리(청록 → 보라 → 분홍, 빛이 천천히 흐름) · 수정 발굽 · 별빛 깔개
//  · 움직임(날개 · 불꽃 · 빛)은 HorseKit.ANIM[종류] — 08_vehicle_horse.js 가 걸음마다 부름 · 진열 자세는 HorseKit.SHOW[종류]
//  · 기존 백마 · 흑마도 새 말 모양에 맞춘 색 묶음으로 다시 등록 (은빛 갈기 · 얼룩 조금 / 윤기 나는 검정)
// ============================================================
Object.assign(VSKINS, {
  horse_pegasus: { veh: 'horse', cls: 'pegasus', name: '페가수스 · 천상의 날개', rar: 5, price: 50, perk: '달리면 펼쳐지는 날개 · 점프 날갯짓',
    desc: '진주빛 털에 금빛 갈기를 늘어뜨린 천마. 쉴 때는 날개를 접고, 빨리 달리면 활짝 펼치며, 뛰어오를 때 크게 날갯짓한다' },
  horse_nightmare: { veh: 'horse', cls: 'nightmare', name: '나이트메어 · 지옥불 군마', rar: 5, price: 50, perk: '일렁이는 불꽃 갈기 · 불붙은 발굽',
    desc: '흑요석처럼 검은 군마. 갈기와 꼬리가 불꽃으로 타오르고, 눈과 콧구멍이 이글거리며, 발굽마다 불이 붙어 있다' },
  horse_aurora: { veh: 'horse', cls: 'aurora', name: '오로라 · 극광 유니콘', rar: 5, price: 50, perk: '흐르는 극광 갈기 · 나선 뿔',
    desc: '라벤더 진주빛 유니콘. 금 끝 나선 뿔에 빛 띠가 감기고, 갈기와 꼬리에 청록 · 보라 · 분홍 극광이 천천히 흐른다' },
});
Object.assign(VCLS_NAME, { pegasus: '천마', nightmare: '불꽃 군마', aurora: '유니콘' });
(() => {
  const K = HorseKit, V3 = THREE.Vector3;
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x), mix = (a, b, t) => a + (b - a) * t;
  const sst = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const cmix = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], cmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  // 한 면 띠 (더하기 재질은 양면으로 그려짐) — wid: 수 또는 배열 · cols/Ws: 점마다
  function band(sb, pts, side, wid, cols, Ws) {
    const A = [], B = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], s = side[i], w = (typeof wid === 'number' ? wid : wid[i]) / 2;
      A.push(sb.v([p[0] - s[0] * w, p[1] - s[1] * w, p[2] - s[2] * w], cols[i], Ws[i])); B.push(sb.v([p[0] + s[0] * w, p[1] + s[1] * w, p[2] + s[2] * w], cols[i], Ws[i]));
    }
    for (let i = 0; i < pts.length - 1; i++) sb.ix.push(A[i], A[i + 1], B[i], B[i], A[i + 1], B[i + 1]);
  }
  // 납작한 별 (n 뾰족 · 바깥 r · 안 ri) — 가운데 p · 법선 n
  function star(sb, p, n, r, ri, k, c, W) {
    const N = nrm(n), t0 = nrm(Math.abs(N[1]) > 0.9 ? cross(N, [1, 0, 0]) : cross(N, [0, 1, 0])), t1 = cross(N, t0), c0 = sb.v(add3(p, N, 0.002), c, W), ring = [];
    for (let i = 0; i < k * 2; i++) { const a = i / (k * 2) * Math.PI * 2, rr = i % 2 ? ri : r; ring.push(sb.v(add3(add3(p, t0, Math.cos(a) * rr), t1, Math.sin(a) * rr), c, W)); }
    for (let i = 0; i < ring.length; i++) sb.ix.push(c0, ring[i], ring[(i + 1) % ring.length]);
  }
  // 불꽃 혀 하나 (더하기): 밑 p 에서 up 방향 높이 H · 폭 w · 옆으로 굽이 — 엇갈린 두 장 · 색 밑(뜨거움) → 끝(검정 = 안 보임)
  function flame(sb, p, up, H, w, hot, mid, W0, W1, seed, n = 5) {
    const U = nrm(up), s0 = nrm(cross(U, Math.abs(U[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), s1 = cross(U, s0);
    for (const sd of [s0, s1]) {
      const pts = [], sides = [], wid = [], cols = [], Ws = [];
      for (let k = 0; k <= n; k++) {
        const u = k / n, wig = Math.sin(u * 5.2 + seed * 6.3) * 0.18 * H * u;
        pts.push(add3(add3(p, U, H * u), sd === s0 ? s1 : s0, wig)); sides.push(sd);
        wid.push(w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.95)), 0.7) * (1 - u * 0.55));
        cols.push(u < 0.45 ? cmix(hot, mid, u / 0.45) : cmix(mid, [0, 0, 0], (u - 0.45) / 0.55)); Ws.push(typeof W1 === 'function' ? W1(u) : u < 0.25 ? W0 : W1);
      }
      band(sb, pts, sides, wid, cols, Ws);
    }
  }
  // 발굽 둘레 고리 (발굽 뼈) — 빛 · 불꽃 자리
  const hoofAt = (ctx, i) => { const L = ctx.bones[ctx.bi['L' + i + 'd']][2], H = K.HOOF[i < 2 ? 0 : 1]; return [L[0], 0.07, H[0] + 0.02]; };

  // ================= 페가수스 =================
  const PEG = { coat: 0xbcb8c8, top: 0xa7a1b8, belly: 0xc8c4d2, dark: 0xb5a77e, mane: 0xc08a28, muzzle: 0x86737f, hoof: 0xc0912f, points: 0, blaze: null,
    leath: 0x9a7d52, bridle: 0x8a6e46, cloth: 0x14266a, trim: 0xe2bd58, metal: 0xe8c565, eye: 0x152a5c, kind: 'pegasus', bsR: 3.2 };
  // 날개: 어깨(wa) → 팔꿈치(wb) → 손목(wc) → 끝 — 펼친 자세로 짓고(뼈 쉼 자세 = 펼침) 접기 · 들기 · 날갯짓은 뼈 회전 (ANIM)
  const WING = (sd) => ({ A: [sd * 0.15, 1.57, 0.42], B: [sd * 0.62, 1.73, 0.4], Cc: [sd * 1.15, 1.81, 0.42], T: [sd * 1.64, 1.84, 0.35] });
  PEG.extra = (x) => {
    const { S, lo, bone, PAL, WH } = x;
    const GOLD = C(0xe2b548), PEARL = [0.66, 0.65, 0.72], LAV = [0.5, 0.48, 0.64];
    for (const sd of [1, -1]) {
      const k = sd > 0 ? 0 : 1, J = WING(sd), ia = bone('wa' + k, 'body', J.A), ib = bone('wb' + k, 'wa' + k, J.B), ic = bone('wc' + k, 'wb' + k, J.Cc);
      const seg = [[J.A, J.B, ia], [J.B, J.Cc, ib], [J.Cc, J.T, ic]];
      const at = (s, t) => { const [a, b] = seg[s]; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
      // 앞 가장자리 (뼈 · 살) — 뿌리는 몸 속에서 나옴
      const lead = [[sd * 0.08, 1.5, 0.43], J.A, at(0, 0.5), J.B, at(1, 0.5), J.Cc, at(2, 0.5), J.T];
      const lw = [[ia, 1], [ia, 1], [ia, 1], [ia, 0.5, ib, 0.5], [ib, 1], [ib, 0.5, ic, 0.5], [ic, 1], [ic, 1]];
      S.coat.sweep(lead, [0.05, 0.05, 0.044, 0.04, 0.034, 0.03, 0.022, 0.01], lo ? 4 : 7, (i) => cmix(PEARL, LAV, i / 8 * 0.4), (i) => lw[i], true);
      const UP = [0, 1, 0];
      if (lo) {   // 멀리서: 넓은 판 두 장 (안쪽 · 손)
        const pan = (a, b, len, a0, a1, W) => { const r = [], d0 = nrm([sd * Math.sin(a0), -0.06, -Math.cos(a0)]), d1 = nrm([sd * Math.sin(a1), -0.06, -Math.cos(a1)]);
          const q = [a, b, add3(b, d1, len[1]), add3(a, d0, len[0])].map((p, i) => S.coat.v(p, i < 2 ? PEARL : cmix(PEARL, GOLD, 0.35), W));
          S.coat.ix.push(q[0], q[1], q[2], q[0], q[2], q[3], q[0], q[2], q[1], q[0], q[3], q[2]); return r; };
        pan(J.A, J.Cc, [0.3, 0.6], 0.0, 0.25, [ib, 1]); pan(J.Cc, J.T, [0.62, 0.85], 0.35, 1.25, [ic, 1]);
        continue;
      }
      const feather = (sb, r, dir, L, w, c0, c1, W, camber, lift) => {
        const D = nrm(dir), sv = nrm(cross(D, UP)), pts = [], sides = [], wid = [], cols = [], Ws = [];
        for (let q = 0; q <= 4; q++) {
          const u = q / 4, p = add3(add3(r, D, L * u), UP, -camber * L * u * u + lift);
          pts.push(p); sides.push(sv); wid.push(w * Math.min(1, 0.28 + u * 4) * (u > 0.7 ? Math.max(0.2, 1 - ((u - 0.7) / 0.3) ** 2) : 1));
          cols.push(cmix(c0, c1, Math.pow(u, 1.6))); Ws.push(W);
        }
        sb.ribbon(pts, sides, wid, cols, Ws);
        return pts;
      };
      const glowF = (pts, w, W) => {   // 날개 끝 금빛 번짐 (더하기 · 깃털보다 조금 넓게)
        const D = nrm([pts[4][0] - pts[0][0], pts[4][1] - pts[0][1], pts[4][2] - pts[0][2]]), sv = nrm(cross(D, UP)), P2 = pts.map((p, q) => add3(add3(p, UP, -0.006), D, 0.04 * q / 4));
        band(S.add, P2, P2.map(() => sv), P2.map((_, q) => w * (0.6 + q * 0.25)), P2.map((_, q) => cmul([0.26, 0.19, 0.06], Math.pow(q / 4, 2))), P2.map(() => W));
      };
      // 첫째 날개깃 (손 · 바깥으로 부챗살)
      const NP = 9;
      for (let j = 0; j < NP; j++) {
        const t = (j + 0.5) / NP, a = mix(0.32, 1.28, t), L = mix(0.8, 0.96, Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1))) * (t > 0.85 ? 0.92 : 1);
        const r = add3(at(2, t * 0.96), [0, 0, -0.01], 1), dir = [sd * Math.sin(a), -0.07, -Math.cos(a)];
        const pts = feather(S.coat, r, dir, L, 0.13, PEARL, cmix(PEARL, GOLD, 0.75), [ic, 1], 0.06, -0.006 * j);
        glowF(pts, 0.13, [ic, 1]);
      }
      // 둘째 날개깃 (아래팔)
      const NS = 11;
      for (let j = 0; j < NS; j++) { const t = (j + 0.5) / NS, a = mix(0.06, 0.3, t), r = add3(at(1, t), [0, 0, -0.012], 1); feather(S.coat, r, [sd * Math.sin(a), -0.05, -Math.cos(a)], mix(0.6, 0.7, t), 0.12, PEARL, cmix(PEARL, LAV, 0.5), [ib, 1], 0.05, -0.004 * (j % 2)); }
      // 셋째 날개깃 (위팔 · 뿌리 쪽은 짧게 — 탄 사람 무릎에 닿지 않게)
      const NT = 6;
      for (let j = 0; j < NT; j++) { const t = (j + 0.5) / NT, r = add3(at(0, t), [0, 0, -0.012], 1); feather(S.coat, r, [sd * 0.02, -0.04, -1], mix(0.2, 0.56, t * t), 0.12, PEARL, LAV, [t > 0.8 ? ib : ia, 1], 0.04, -0.003 * (j % 2)); }
      // 덮깃 두 줄 (위로 겹쳐 깃 뿌리를 덮음)
      for (let row = 0; row < 2; row++) {
        const n = row ? 12 : 18;
        for (let j = 0; j < n; j++) {
          const u = (j + 0.5) / n * 3, s = Math.min(2, Math.floor(u)), t = u - s, a = s === 2 ? mix(0.32, 1.1, t) : s === 1 ? mix(0.06, 0.3, t) : 0.02;
          const r = add3(at(s, t), [0, 0.0, 0.004], 1), L = (row ? 0.15 : 0.3) * (s === 0 ? mix(0.6, 1, t) : s === 2 ? 1.15 - 0.4 * t : 1);
          feather(S.coat, r, [sd * Math.sin(a), -0.04, -Math.cos(a)], L, row ? 0.085 : 0.1, PEARL, row ? PEARL : cmix(PEARL, LAV, 0.25), [seg[s][2], 1], 0.03, 0.012 + row * 0.012);
        }
      }
    }
    // 이마 별 (빛) · 깔개의 금 별
    const hp = x.headPt(0.2, 0, 0.004); star(S.glow, [hp[0], hp[1], hp[2]], [hp[3], hp[4], hp[5]], 0.035, 0.015, 5, [1.0, 0.85, 0.45], WH);
    if (!lo) for (const sd of [1, -1]) for (const [z, y, r] of [[-0.3, 1.27, 0.035], [-0.4, 1.42, 0.026], [-0.22, 1.43, 0.022], [-0.41, 1.25, 0.018]]) {
      const p = x.bodyPt(z, sd * x.bodyTh(z, y), 0.021); star(S.metal, [p[0], p[1], p[2]], [p[3], p[4], 0], r, r * 0.42, 5, PAL.trim, x.WB);
    }
    // 발굽 금빛 번짐 (더하기 고리)
    if (!lo) for (let i = 0; i < 4; i++) {
      const c = hoofAt(x, i), W = [x.bi['L' + i + 'd'], 1], pts = [], sides = [], N = 12;
      for (let q = 0; q <= N; q++) { const a = q / N * Math.PI * 2; pts.push([c[0] + Math.sin(a) * 0.075, c[1] + 0.01, c[2] + Math.cos(a) * 0.082]); sides.push([0, 1, 0]); }
      band(S.add, pts, sides, 0.07, pts.map(() => [0.34, 0.25, 0.08]), pts.map(() => W));
    }
  };
  // 날개 자세 (뼈 쿼터니언): q = 들기(x) · 뒤로 젖힘(y) · 위아래(z, 날갯짓) · 날개 면 돌림(x) — 팔꿈치 · 손목은 날개 면 안에서 접고(y) 끝이 따라 휨(z)
  const _q = new THREE.Quaternion(), AX = new V3(1, 0, 0), AY = new V3(0, 1, 0), AZ = new V3(0, 0, 1);
  const WP = {
    fold:   { pron: -1.42, flap: -0.12, sweep: 1.4, raise: 0.1, elbow: -0.25, wrist: 0.35, lag: 0 },    // 안 탔을 때: 몸 옆에 붙여 접음
    rest:   { pron: -1.1, flap: 0.35, sweep: 1.12, raise: 0.55, elbow: -0.1, wrist: 0.25, lag: 0 },    // 탔을 때: 탄 사람 다리를 피해 등 뒤로 들어 접음
    half:   { pron: -0.55, flap: 0.3, sweep: 0.75, raise: 0.3, elbow: 0, wrist: 0.2, lag: 0 },          // 속보 · 구보: 반쯤 폄
    spread: { pron: 0.04, flap: 0.12, sweep: 0.28, raise: 0.02, elbow: 0.04, wrist: 0.08, lag: 0 },     // 습보: 활짝
    show:   { pron: -0.95, flap: 0.45, sweep: 1.0, raise: 0.42, elbow: -0.05, wrist: 0.25, lag: 0 },   // 진열: 등 위로 비스듬히 들어 올림 (썸네일 틀에 맞게)
  };
  const KEYS = ['pron', 'flap', 'sweep', 'raise', 'elbow', 'wrist', 'lag'];
  function wingSet(P, p) {
    for (const [k, sd] of [[0, 1], [1, -1]]) {
      const a = P.bones['wa' + k], b = P.bones['wb' + k], c = P.bones['wc' + k]; if (!a) return;
      a.quaternion.setFromAxisAngle(AX, p.raise).multiply(_q.setFromAxisAngle(AY, sd * p.sweep)).multiply(_q.setFromAxisAngle(AZ, sd * p.flap)).multiply(_q.setFromAxisAngle(AX, p.pron));
      b.quaternion.setFromAxisAngle(AY, sd * p.elbow).multiply(_q.setFromAxisAngle(AZ, sd * p.lag * 0.5));
      c.quaternion.setFromAxisAngle(AY, sd * p.wrist).multiply(_q.setFromAxisAngle(AZ, sd * p.lag));
    }
  }
  // 진열 자세 상자: 뼈 쉼 자세(= 날개 활짝)의 상자로 상점 · 로비 썸네일 틀을 잡으면 말이 작게 나옴 → 진열 자세로 살을 한 번 옮겨 본 상자를 모양에 넣어 둠 (모양마다 한 번)
  const _p = new V3();
  function poseBox(P) {
    let r = P.body; while (r.parent) r = r.parent; r.updateMatrixWorld(true);
    for (const m of P.meshes) {
      const g = m.geometry; if (!m.isSkinnedMesh || g.userData.poseBox) continue;
      const bb = new THREE.Box3(), n = g.attributes.position.count;
      for (let i = 0; i < n; i++) bb.expandByPoint(m.boneTransform(i, _p));
      g.boundingBox = bb; g.userData.poseBox = true;
    }
  }
  K.SHOW.pegasus = (P) => { wingSet(P, WP.show); poseBox(P); };
  K.ANIM.pegasus = (P, v, st) => {
    const H = v.hs, W = H.peg || (H.peg = Object.assign({}, WP.fold)), ride = !!v.driver;
    const base = ride ? WP.rest : WP.fold, o = sst(2.5, 6.5, st.sp), g = sst(9, 13.5, st.sp), T = {};
    for (const k of KEYS) T[k] = mix(mix(base[k], WP.half[k], o * (1 - g)), WP.spread[k], g);
    T.flap += g * (0.1 * Math.sin(st.t * 2.4) + 0.04 * Math.sin(st.t * 5.1));   // 미끄러지듯 너울
    if (st.air > 0.05) {   // 점프: 크게 날갯짓 (내려칠 때 빠르게 · 손목이 늦게 따라옴)
      const ph = st.t * 8.5, f = st.air;
      for (const k of KEYS) T[k] = mix(T[k], WP.spread[k], f);
      T.flap += f * (0.2 + 0.62 * Math.sin(ph) * (Math.sin(ph) < 0 ? 1.15 : 0.9)); T.lag = f * -0.45 * Math.cos(ph); T.raise -= f * 0.1;
    }
    if (st.dead !== undefined) for (const k of KEYS) T[k] = mix(WP.fold[k], WP.fold[k] + (k === 'flap' ? -0.4 : 0), st.dead);
    const r = Math.min(1, st.dt * (st.air > 0.05 ? 14 : 4));
    for (const k of KEYS) W[k] += (T[k] - W[k]) * r;
    wingSet(P, W);
    // 날개 끝 · 발굽 금빛이 은은히 숨 쉼
    for (const m of P.hfx) m.material.color.setScalar(0.8 + 0.2 * Math.sin(st.t * 1.6) + 0.25 * g);
  };

  // ================= 나이트메어 =================
  const NIG = { coat: 0x120e10, top: 0x080607, belly: 0x1a1316, dark: 0x1d0703, mane: 0x4a1006, muzzle: 0x1d1416, hoof: 0x0d0907, points: 0, blaze: null,
    leath: 0x140d0c, bridle: 0x0d0909, cloth: 0x2c0606, trim: 0x8a3a18, metal: 0x3c3836, eye: 0x1a0402, kind: 'nightmare' };
  const HOT = [1.0, 0.72, 0.25], MID = [0.95, 0.26, 0.04];
  NIG.extra = (x) => {
    const { S, lo, bone, bi, WH, neckPt, headPt, wNeck } = x;
    // 불꽃 뼈 (목 · 머리 · 꼬리) — 일렁임 · 뒤로 날림
    const f0 = neckPt(0.3, 0, 0.05), f1 = neckPt(0.68, 0, 0.05), f2 = headPt(0.02, 0, 0.03);
    const b0 = bone('fm0', 'nk', [0, f0[1], f0[2]]), b1 = bone('fm1', 'nk2', [0, f1[1], f1[2]]), b2 = bone('fm2', 'hd', [0, f2[1], f2[2]]);
    const T2 = x.bones[bi.tl2][2], bt = bone('ft0', 'tl1', [0, T2[1] + 0.12, T2[2]]);
    // 갈기 불꽃: 목덜미를 따라 위로 (뒤로 조금)
    const NF = lo ? 5 : 15;
    for (let j = 0; j < NF; j++) {
      const t = 0.12 + 0.85 * (j + 0.5) / NF, p = neckPt(t, (hsh(j, 1, 1) - 0.5) * 0.4, 0.02), Wb = wNeck(t), fb = t < 0.5 ? b0 : t < 0.9 ? b1 : b2;
      const H = (lo ? 0.42 : 0.3 + 0.18 * Math.sin(Math.PI * Math.min(1, t * 1.1))) * (0.85 + 0.3 * hsh(j, 4, 2)), W1 = (u) => { const k = 0.9 * sst(0.1, 0.8, u), W = []; for (let q = 0; q < Wb.length; q += 2) W.push(Wb[q], Wb[q + 1] * (1 - k)); W.push(fb, k); return W; };
      flame(S.add, [p[0], p[1], p[2]], [p[3] * 0.4, 1, -0.35 + p[5] * 0.3], H, lo ? 0.2 : 0.13, HOT, MID, Wb, W1, j, lo ? 3 : 5);
      if (!lo && j % 2 === 0) flame(S.add, [p[0], p[1] + 0.01, p[2]], [0, 1, -0.2], H * 0.55, 0.08, [1, 0.95, 0.7], [1.0, 0.5, 0.1], Wb, W1, j + 0.5, 4);   // 안쪽 뜨거운 심
    }
    // 앞머리 불꽃
    for (let j = 0; j < (lo ? 1 : 3); j++) { const p = headPt(0.02 + j * 0.05, (j - 1) * 0.3, 0.02); flame(S.add, [p[0], p[1], p[2]], [0, 1, 0.25], 0.2, 0.1, HOT, MID, WH, (u) => [bi.hd, 1 - 0.8 * u, b2, 0.8 * u], j * 3.1, lo ? 3 : 4); }
    // 꼬리 불꽃: 꼬리를 따라 위 · 뒤로 타오름
    const tb = x.bones, TT = [0, 1, 2, 3].map((k) => tb[bi['tl' + k]][2]), NTF = lo ? 3 : 10;
    for (let j = 0; j < NTF; j++) {
      const u = (j + 0.5) / NTF, s = Math.min(2, Math.floor(u * 3)), f = u * 3 - s, a = TT[s], b = TT[s + 1], ang = hsh(j, 7, 3) * Math.PI * 2;
      const p = [Math.sin(ang) * 0.05, mix(a[1], b[1], f), mix(a[2], b[2], f) + Math.cos(ang) * 0.04 - 0.03], Wt = [bi['tl' + s], 1 - f, bi['tl' + (s + 1)], f];
      flame(S.add, p, [Math.sin(ang) * 0.3, 0.75, -0.6], lo ? 0.4 : 0.32 + 0.1 * hsh(j, 2, 5), lo ? 0.2 : 0.13, HOT, MID, Wt, (q) => [Wt[0], Wt[1] * (1 - 0.7 * q), Wt[2], Wt[3] * (1 - 0.7 * q), bt, 0.7 * q], j * 1.7, lo ? 3 : 5);
    }
    // 불붙은 발굽: 발굽 둘레에서 위로
    if (!lo) for (let i = 0; i < 4; i++) {
      const c = hoofAt(x, i), W = [bi['L' + i + 'd'], 1];
      for (let q = 0; q < 6; q++) { const a = q / 6 * Math.PI * 2 + i; flame(S.add, [c[0] + Math.sin(a) * 0.06, 0.06, c[2] + Math.cos(a) * 0.065], [Math.sin(a) * 0.25, 1, Math.cos(a) * 0.25], 0.16 + 0.06 * hsh(i, q, 1), 0.07, HOT, MID, W, W, q + i * 2, 3); }
    }
    // 이글거리는 눈 · 콧구멍 (빛) + 둘레 번짐 (더하기)
    for (const sd of [1, -1]) {
      const e = x.eyeAt(sd), n = new V3(e[3], e[4], e[5]).normalize(), p = new V3(e[0], e[1], e[2]).addScaledVector(n, 0.012);
      S.glow.geo(new THREE.SphereGeometry(0.021, lo ? 5 : 10, lo ? 4 : 7), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z), [1.0, 0.45, 0.08], WH);
      if (!lo) S.add.geo(new THREE.SphereGeometry(0.055, 10, 7), new THREE.Matrix4().makeTranslation(p.x, p.y, p.z), [0.4, 0.1, 0.0], WH);
      const ns = headPt(0.9, sd * 1.22, -0.004);
      if (!lo) S.glow.geo(new THREE.SphereGeometry(0.013, 8, 5), new THREE.Matrix4().makeTranslation(ns[0], ns[1], ns[2]), [0.95, 0.3, 0.03], WH);
    }
  };
  // 불꽃: 뼈를 늘였다 줄였다 · 흔들고 · 달리면 뒤로 눕힘 · 빛 세기 일렁임
  const nz = (t, s) => 0.5 * Math.sin(t * 7.3 + s) + 0.3 * Math.sin(t * 13.1 + s * 2.1) + 0.2 * Math.sin(t * 21.7 + s * 3.7);
  K.ANIM.nightmare = (P, v, st) => {
    const B = P.bones, t = st.t, dn = st.dead !== undefined ? st.dead : 0, lay = st.run * 0.75 + st.air * 0.4;
    ['fm0', 'fm1', 'fm2', 'ft0'].forEach((n, i) => { const b = B[n]; if (!b) return; const s = (0.9 + 0.22 * nz(t, i * 1.9)) * (1 - 0.6 * dn); b.scale.set(1, s, 1); b.rotation.set(-lay * (i === 3 ? 0.3 : 1) + 0.08 * nz(t * 0.7, i), 0, 0.1 * nz(t * 0.9, i + 4)); });
    for (const m of P.hfx) m.material.color.setScalar((0.82 + 0.18 * nz(t * 1.3, 2)) * (1 - 0.7 * dn));
  };

  // ================= 오로라 유니콘 =================
  const AUR = { coat: 0xb6aac8, top: 0x9e90b8, belly: 0xc3b9d2, dark: 0x3fb5b0, mane: 0x8a55d8, muzzle: 0x8f7590, hoof: 0x6cc0dc, points: 0, blaze: null,
    leath: 0x8a80a6, bridle: 0x7a6f9a, cloth: 0x2c1f66, trim: 0x8fe6f5, metal: 0xd6f1ff, eye: 0x2c1458, kind: 'aurora' };
  // 극광 색: 청록 → 보라 → 분홍 (u: 0 뿌리 → 1 끝) · 끝은 검정(안 보임)
  const auro = (u, k) => { const a = [0.06, 0.95, 0.72], b = [0.55, 0.16, 1.0], c = [0.85, 0.12, 0.5], s = (u + k * 0.13) % 1; const col = s < 0.5 ? cmix(a, b, s / 0.5) : cmix(b, c, (s - 0.5) / 0.5); return cmul(col, Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u)), 0.8) * (1 - u * 0.6)); };
  AUR.extra = (x) => {
    const { S, lo, bi, WH, neckPt, headPt, HU, HD, wNeck, NC } = x;
    // 나선 뿔 (이마에서 앞 · 위로) — 진주 → 금 끝 · 나선 홈
    const hb = headPt(0.1, 0, -0.012), base = new V3(hb[0], hb[1], hb[2]), dir = HU.clone().multiplyScalar(1).addScaledVector(HD, 0.85).normalize();
    const s0 = new V3(1, 0, 0), s1 = new V3().crossVectors(dir, s0).normalize(), NR = lo ? 4 : 16, NA = lo ? 5 : 12, L = 0.46, rows = [], hs = lo ? S.coat : S.metal;
    for (let i = 0; i <= NR; i++) {
      const u = i / NR, r = 0.04 * Math.pow(1 - u, 0.85) + 0.002, row = [];
      for (let j = 0; j < NA; j++) {
        const a = j / NA * Math.PI * 2, gr = lo ? 1 : 1 + 0.16 * Math.cos(2 * (a - u * Math.PI * 7)), p = base.clone().addScaledVector(dir, L * u).addScaledVector(s0, Math.cos(a) * r * gr).addScaledVector(s1, Math.sin(a) * r * gr);
        row.push(hs.v([p.x, p.y, p.z], cmix([0.95, 0.92, 0.9], [0.95, 0.75, 0.32], Math.pow(u, 1.6)), WH));
      }
      rows.push(row);
    }
    hs.rings(rows, true); const tip = base.clone().addScaledVector(dir, L + 0.004); hs.cap(rows[NR], [tip.x, tip.y, tip.z], [0.95, 0.75, 0.32], WH, [dir.x, dir.y, dir.z]);
    if (!lo) {   // 뿔에 감긴 빛 띠
      const pts = [], sides = [], N = 40;
      for (let i = 0; i <= N; i++) { const u = i / N * 0.92, a = u * Math.PI * 7, r = 0.04 * Math.pow(1 - u, 0.85) + 0.008, p = base.clone().addScaledVector(dir, L * u).addScaledVector(s0, Math.cos(a) * r).addScaledVector(s1, Math.sin(a) * r); pts.push([p.x, p.y, p.z]); sides.push([dir.x, dir.y, dir.z]); }
      band(S.add, pts, sides, 0.018, pts.map((_, i) => auro(i / N * 0.8, 1)), pts.map(() => WH));
      S.add.geo(new THREE.SphereGeometry(0.03, 8, 6), new THREE.Matrix4().makeTranslation(tip.x, tip.y, tip.z), [0.5, 0.42, 0.25], WH);
    }
    // 극광 갈기: 갈기 가닥을 따라 바깥에 빛 띠 (갈기 뼈를 따라 흐름)
    const NM = lo ? 4 : 14, _t = new V3();
    for (let j = 0; j < NM; j++) {
      const t = 0.15 + 0.8 * (j + 0.5) / NM, pts = [], sides = [], cols = [], Ws = [], wid = [], NS = lo ? 3 : 6, len = 0.36 + 0.1 * hsh(j, 3, 3);
      for (let k = 0; k <= NS; k++) {
        const u = k / NS, ph = -mix(0.25, 1.55, Math.min(1, u * 1.3)), drop = Math.max(0, u - 0.55) * len * 1.2, p = neckPt(Math.max(0.1, t - u * 0.05), ph, 0.05 + 0.03 * u);
        p[1] -= drop; p[2] -= drop * 0.3; p[0] -= 0.03 * u; pts.push([p[0], p[1], p[2]]); NC.getTangent(t, _t); sides.push([0, _t.y, _t.z]);
        wid.push(mix(0.1, 0.05, u) * (lo ? 1.8 : 1)); cols.push(auro(u, j)); const n = wNeck(t), m = t < 0.6 ? bi.mn1 : bi.mn2, kk = 0.85 * sst(0, 0.7, u), W = []; for (let q = 0; q < n.length; q += 2) W.push(n[q], n[q + 1] * (1 - kk)); W.push(m, kk); Ws.push(W);
      }
      band(S.add, pts, sides, wid, cols, Ws);
    }
    // 극광 꼬리: 꼬리 둘레에 흐르는 빛 띠
    const TT = [0, 1, 2, 3].map((k) => x.bones[bi['tl' + k]][2]), NTB = lo ? 2 : 7;
    for (let j = 0; j < NTB; j++) {
      const ang = j / NTB * Math.PI * 2, pts = [], sides = [], cols = [], Ws = [], wid = [], N = lo ? 3 : 8;
      for (let k = 0; k <= N; k++) {
        const u = k / N, s = Math.min(2, Math.floor(u * 3)), f = u * 3 - s, a = TT[s], b = TT[s + 1], r = 0.07 + 0.05 * Math.sin(Math.PI * Math.min(1, u * 1.2)) + 0.02;
        pts.push([Math.sin(ang) * r, mix(a[1], b[1], f) - 0.04, mix(a[2], b[2], f) + Math.cos(ang) * r * 0.8 - 0.02]); sides.push([Math.cos(ang), 0, -Math.sin(ang)]);
        wid.push(0.07 * (lo ? 2 : 1)); cols.push(auro(u, j + 3)); Ws.push([bi['tl' + s], 1 - f, bi['tl' + (s + 1)], f]);
      }
      band(S.add, pts, sides, wid, cols, Ws);
    }
    // 수정 발굽 빛 · 깔개 별빛
    if (!lo) {
      for (let i = 0; i < 4; i++) {
        const c = hoofAt(x, i), W = [bi['L' + i + 'd'], 1], pts = [], sides = [], N = 12;
        for (let q = 0; q <= N; q++) { const a = q / N * Math.PI * 2; pts.push([c[0] + Math.sin(a) * 0.075, c[1] + 0.01, c[2] + Math.cos(a) * 0.082]); sides.push([0, 1, 0]); }
        band(S.add, pts, sides, 0.07, pts.map((_, q) => auro(0.35 + 0.3 * Math.sin(q), i)), pts.map(() => W));
      }
      for (const sd of [1, -1]) for (const [z, y, r] of [[-0.3, 1.28, 0.03], [-0.4, 1.42, 0.022], [-0.2, 1.42, 0.02], [-0.42, 1.25, 0.016]]) {
        const p = x.bodyPt(z, sd * x.bodyTh(z, y), 0.021); star(S.glow, [p[0], p[1], p[2]], [p[3], p[4], 0], r, r * 0.3, 4, [0.75, 0.95, 1.0], x.WB);
      }
    }
  };
  // 극광: 빛 세기가 천천히 물결 · 뿔 빛 띠가 숨 쉼
  K.ANIM.aurora = (P, v, st) => {
    const t = st.t, dn = st.dead !== undefined ? st.dead : 0;
    for (const m of P.hfx) { const c = m.material.color; c.setRGB(0.85 + 0.25 * Math.sin(t * 0.9), 0.85 + 0.25 * Math.sin(t * 0.9 + 2.1), 0.9 + 0.2 * Math.sin(t * 0.9 + 4.2)).multiplyScalar(1 - 0.6 * dn); }
  };

  // ================= 등록 =================
  VehModels.register('horse_pegasus', () => K.build(PEG));
  VehModels.register('horse_nightmare', () => K.build(NIG));
  VehModels.register('horse_aurora', () => K.build(AUR));
  // 기존 백마 · 흑마: 새 말 모양에 맞춘 색 (05_models_vskin.js HORSE 색 묶음을 이어받아 갈기 · 얼룩만 다듬음)
  VehModels.register('horse_white', () => K.build({ coat: 0xbdb9b0, top: 0xa9a59c, belly: 0xc9c6bf, dark: 0xb3b0a9, mane: 0xd2d0cc, muzzle: 0x5c5450, hoof: 0x5a554e, points: 0, fetlock: 0xcac4b8, dapple: 0.06,
    cloth: 0x274a7a, leath: 0x2a2018, metal: 0xd6dadd, bridle: 0x2a2018, trim: 0xd6dadd }));
  VehModels.register('horse_black', () => K.build({ coat: 0x16120f, top: 0x0d0a09, belly: 0x1d1815, dark: 0x060505, mane: 0x241e1b, muzzle: 0x241d1a, hoof: 0x14110f, points: 0, fetlock: 0x151312,
    cloth: 0x5a1012, leath: 0x1a1210, metal: 0xd8b04a, bridle: 0x120d0b, trim: 0xd8b04a }));
})();
