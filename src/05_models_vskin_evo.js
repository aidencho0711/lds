// ============================================================
// 05_models_vskin_evo.js — EPSILON EVOLUTION 차량 외형 모듈: AURELION GT 레벨 파츠 (LEVEL 1~5)
//  · 원래 모델(05_models_vskin_aurelion.js — v40.3 새 모델, surf 는 v20 과 같음)은 그대로 두고, 레벨마다 필요한 파츠만 더하거나 바꾼다
//    파츠 지오메트리는 레벨 묶음마다 한 번만 짓고 모든 차량이 공유 (VehModels.evo → instance(type, skin, lv))
//  · 같은 차체 표면(surf: 해석적 차체 B · 투영면 FR/HL)에 붙여 떠 보이거나 박스처럼 얹히지 않게 · 좌우는 |x| 로 지어 정확히 대칭
//  · L1 ENHANCED DESIGN   : 멀티 스포크 휠(가운데 EPSILON 엠블럼) · 옆 샴페인 블레이드 · 펜더 아가미 · 어깨 라인 · 카본 보닛 블레이드·도어 실·미러 캡
//  · L2 AWAKENED LIGHT    : 독립 3D 하우징(실버 베젤 벽 · 스모크 안판) 화살촉 헤드라이트 — 프로젝터 3개 · Y자 주간등 · 화살 셰브론 LED
//                           감싸는 화살 테일 LED(가운데 → 바깥 순차 점등) · 엠블럼 빛 고리 · 휠 엠블럼 발광
//  · L3 AERODYNAMIC FORM  : 카본 프런트 스플리터 연장·엔드플레이트 · 다이브 플레인 · 사이드 스커트 블레이드(윙렛) · 흡기 스트레이크
//                           확장 디퓨저 핀 · 덕테일 립 · 샤크 핀 · 엔진 덮개 루버 · 액티브 윙 2단(플랩·큰 엔드플레이트·거니)
//  · L4 ENERGY AWAKENING  : 하부 앰비언트 LED · 배기구 발광 · 차체 에너지 라인(앞 → 뒤로 흐름) — 연출은 anim (시동·주행 잔상·정차 호흡·윙 인사)
//  · L5 ABSOLUTE FORM     : 앱솔루트 플래티넘 도장 · 카본 센터 밴드(보닛·엔진 덮개)와 금 핀스트라이프 · 엔진 덮개 크레스트 · 노즈 라이트 바
//                           하단 테일 블레이드 · 샴페인 인테이크 프레임·스플리터 날 · 앱솔루트 휠 · 윙 LED·리딩 엣지 / 시동 때 바닥 빛 고리
//  · 물리·좌석·충돌은 차종(세단) 그대로 — 여기서는 보이는 것만
// ============================================================
const VehEvo = (() => {
  const K = VehModels.kit, { VB, mtx, tube, ball } = K;
  const KEYS = ['metal', 'matte', 'chrome', 'gloss'];
  const CACHE = {};
  // VB 묶음 → 지오메트리 (fx: 원래 키를 바꿔 끼움 hl0~4 · efx: 이 모듈이 밝기를 정함)
  function bake(o) {
    const out = {};
    for (const k of KEYS) if (o[k]) { const g = o[k].build(); if (g) out[k] = g; }
    for (const f of ['fx', 'efx']) if (o[f]) { out[f] = {}; for (const k in o[f]) { const g = o[f][k].build(); if (g) out[f][k] = g; } }
    if (o.wing) out.wing = bake(o.wing);
    if (o.rim) out.rim = o.rim; if (o.embW) out.embW = o.embW;
    return out;
  }
  const vbs = (fx = [], efx = []) => { const o = { metal: new VB(), matte: new VB(), chrome: new VB(), gloss: new VB(), fx: {}, efx: {} }; for (const k of fx) o.fx[k] = new VB(); for (const k of efx) o.efx[k] = new VB(); return o; };
  // 투영면 경로를 길이로 고르게 (u → [X, Y])
  const pl = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (u) => { const s = u * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]; }; };
  // 윗면을 따라 깔리는 판 (x0~x1 · z0~z1, 높이 off)
  function topPanel(vb, B, x0, x1, z0, z1, off, color, nx = 8, nz = 20) {
    const P = [], C = [];
    for (let i = 0; i <= nz; i++) { const z = lerp(z0, z1, i / nz), row = [], cr = []; for (let j = 0; j <= nx; j++) { const x = lerp(x0, x1, j / nx); row.push([x, B.topR(z, x) + off, z]); cr.push(color); } P.push(row); C.push(cr); }
    K.vs.grid(P, C, false, () => vb, () => [0, 1, 0]);
  }
  // 옆면을 따라 깔리는 띠 (z0~z1 · y0~y1, 바깥으로 off)
  function sidePanel(vb, B, s, z0, z1, y0, y1, off, color, nz = 16) {
    const P = [], C = [];
    for (let i = 0; i <= nz; i++) { const z = lerp(z0, z1, i / nz); P.push([y0, y1].map((y) => [s * (B.sideX(z, y) + off), y, z])); C.push([color, color]); }
    K.vs.grid(P, C, false, () => vb, () => [s, 0, 0]);
  }
  // 앞 엠블럼 자리 (원래 모델과 같은 계산): 위치와 기저 행렬
  function embAt(S) {
    const { HL } = S, V = K.vs; let Y = -0.42, p = null; for (; Y < 0; Y += 0.004) { p = HL(0, Y); if (p && p[1] > 0.385) break; }
    const n = V.aurN(HL, 0, Y), nz = new THREE.Vector3(n[0], n[1], n[2]), ex = new THREE.Vector3(1, 0, 0), ey = new THREE.Vector3().crossVectors(nz, ex);
    return new THREE.Matrix4().makeBasis(ex, ey, nz).setPosition(p[0] + n[0] * 0.0015, p[1] + n[1] * 0.0015, p[2] + n[2] * 0.0015);
  }
  // ---------- 휠 ----------
  //  L1 멀티 스포크: 쌍살 10조(실버 + 금 상감) · 접시처럼 오목 · 샴페인 테 · 가운데 육각 캡 위 EPSILON 다이아 엠블럼
  function rimMulti(r, w, CH) {
    const vb = new VB(), ri = r * 0.74, rh = r * 0.19, SP = 0xd2d6dc, HB = 0x24262a;
    for (const sd of [1, -1]) {
      const x0 = sd * w * 0.42;
      const lip = new THREE.TorusGeometry(ri * 0.985, 0.013, 6, 30); lip.rotateY(Math.PI / 2); vb.add(lip, mtx(x0, 0, 0), CH);
      const lip2 = new THREE.TorusGeometry(ri * 0.9, 0.004, 4, 30); lip2.rotateY(Math.PI / 2); vb.add(lip2, mtx(x0 - sd * 0.006, 0, 0), SP);
      const back = new THREE.CircleGeometry(ri * 0.97, 28); back.rotateY(sd * Math.PI / 2); vb.add(back, mtx(sd * w * 0.18, 0, 0), 0x0b0b0c);
      const hub = new THREE.CylinderGeometry(rh, rh * 1.12, 0.034, 6); hub.rotateZ(Math.PI / 2); vb.add(hub, mtx(x0, 0, 0), HB);
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU;
        for (const off of [-0.075, 0.075]) {
          const g = new THREE.BoxGeometry(0.018, ri - rh * 1.05, 0.02); g.rotateZ(sd * 0.1); g.translate(x0 - sd * 0.006, (ri + rh) / 2, 0); g.rotateX(a + off); vb.add(g, null, SP);
        }
        const gi = new THREE.BoxGeometry(0.004, (ri - rh) * 0.6, 0.006); gi.translate(x0 + sd * 0.004, rh + (ri - rh) * 0.5, 0); gi.rotateX(a); vb.add(gi, null, CH);   // 쌍살 사이 금 상감
      }
      const cap = new THREE.CylinderGeometry(rh * 0.72, rh * 0.72, 0.012, 6); cap.rotateZ(Math.PI / 2); vb.add(cap, mtx(x0 + sd * 0.02, 0, 0), SP);
      const dia = new THREE.CylinderGeometry(rh * 0.46, rh * 0.46, 0.008, 4); dia.rotateZ(Math.PI / 2); vb.add(dia, mtx(x0 + sd * 0.027, 0, 0), CH);
      const din = new THREE.CylinderGeometry(rh * 0.26, rh * 0.26, 0.008, 4); din.rotateZ(Math.PI / 2); vb.add(din, mtx(x0 + sd * 0.03, 0, 0), 0x16130d);
    }
    return vb.build();
  }
  //  L5 앱솔루트: 비틀린 날 7장(안쪽 실버 · 바깥 금) · 카본 에어로 링 · 이중 테 · 큰 크레스트 캡
  function rimAbsolute(r, w, CH) {
    const vb = new VB(), ri = r * 0.75, rh = r * 0.2, SP = 0xdfe3e8, CB = 0x15161a;
    for (const sd of [1, -1]) {
      const x0 = sd * w * 0.42;
      const lip = new THREE.TorusGeometry(ri * 0.99, 0.015, 6, 32); lip.rotateY(Math.PI / 2); vb.add(lip, mtx(x0, 0, 0), CH);
      const ring = new THREE.TorusGeometry(ri * 0.8, 0.022, 6, 32); ring.rotateY(Math.PI / 2); ring.scale(0.55, 1, 1); vb.add(ring, mtx(x0 - sd * 0.008, 0, 0), CB);
      const back = new THREE.CircleGeometry(ri * 0.97, 28); back.rotateY(sd * Math.PI / 2); vb.add(back, mtx(sd * w * 0.18, 0, 0), 0x09090a);
      const hub = new THREE.CylinderGeometry(rh, rh * 1.1, 0.036, 7); hub.rotateZ(Math.PI / 2); vb.add(hub, mtx(x0, 0, 0), 0x1d1e22);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU, Lr = ri - rh, L1 = Lr * 0.58, L2 = Lr - L1;
        const g = new THREE.BoxGeometry(0.02, L1, 0.06); g.rotateY(sd * 0.55); g.translate(x0 - sd * 0.006, rh + L1 / 2, 0); g.rotateX(a); vb.add(g, null, SP);
        const g2 = new THREE.BoxGeometry(0.018, L2, 0.048); g2.rotateY(sd * 0.7); g2.translate(x0 - sd * 0.008, rh + L1 + L2 / 2, 0); g2.rotateX(a + 0.06); vb.add(g2, null, CH);
      }
      const cap = new THREE.CylinderGeometry(rh * 0.78, rh * 0.82, 0.016, 7); cap.rotateZ(Math.PI / 2); vb.add(cap, mtx(x0 + sd * 0.021, 0, 0), CB);
      const crest = new THREE.CylinderGeometry(rh * 0.6, rh * 0.6, 0.008, 4); crest.rotateZ(Math.PI / 2); vb.add(crest, mtx(x0 + sd * 0.03, 0, 0), CH);
      const ci = new THREE.TorusGeometry(rh * 0.7, 0.0035, 4, 24); ci.rotateY(Math.PI / 2); vb.add(ci, mtx(x0 + sd * 0.03, 0, 0), CH);
    }
    return vb.build();
  }
  // 휠 엠블럼 빛 (L2~): 바퀴와 함께 도는 다이아
  function embWheel(r, w) { const vb = new VB(), rh = r * 0.19; for (const sd of [1, -1]) { const d = new THREE.CylinderGeometry(rh * 0.3, rh * 0.3, 0.004, 4); d.rotateZ(Math.PI / 2); vb.add(d, mtx(sd * (w * 0.42 + 0.036), 0, 0), 0xffe2a8); } return vb.build(); }

  // ---------- 레벨 묶음 ----------
  const BUILD = {
    // L1 ENHANCED DESIGN
    1(S) {
      const { B, Cb, side, CH, CB, SV, WR, WW } = S, o = vbs(), V = K.vs;
      for (const s of [1, -1]) {
        // 옆 샴페인 블레이드: 앞바퀴 뒤에서 흡입구 앞까지 낮게 솟는 금속 장식 (위 굵은 날 + 아래 가는 선)
        V.curve(o.chrome, [0.84, 0.62, 0.38, 0.14, -0.1, -0.2].map((z, i) => { const y = 0.4 + i * 0.016; return [s * side(z, y, 0.006), y, z]; }), 0.0065, CH);
        V.curve(o.chrome, [0.8, 0.5, 0.2, -0.12].map((z, i) => { const y = 0.372 + i * 0.008; return [s * side(z, y, 0.005), y, z]; }), 0.003, CH);
        // 펜더 아가미: 앞바퀴 아치 뒤 비스듬한 샴페인 날 3장 + 어두운 홈
        for (let k = 0; k < 3; k++) { const z0 = 0.95 - k * 0.055; V.curve(o.matte, [[s * side(z0 + 0.006, 0.63, 0.002), 0.63, z0 + 0.006], [s * side(z0 - 0.064, 0.49, 0.002), 0.49, z0 - 0.064]], 0.009, 0x0c0d0f); V.curve(o.chrome, [[s * side(z0, 0.63, 0.008), 0.63, z0], [s * side(z0 - 0.07, 0.49, 0.008), 0.49, z0 - 0.07]], 0.0045, CH); }
        // 어깨 라인: 노즈 옆에서 뒤 헌치까지 차체를 따라 흐르는 가는 샴페인 선
        const sh = []; for (let z = 2.0; z >= -2.1; z -= 0.2) { const y = Math.min(0.66, B.y1(z) - 0.09); if (y > B.y0(z) + 0.08) sh.push([s * side(z, y, 0.004), y, z]); }
        V.curve(o.chrome, sh, 0.0035, CH);
        // 카본 도어 실 패널 (앞바퀴 뒤 → 뒷바퀴 앞, 옆면을 따라)
        sidePanel(o.matte, B, s, 0.94, -0.88, 0.268, 0.315, 0.003, CB);
        // 카본 미러 캡 (원래 미러 몸통 위쪽을 덮음)
        { const x = Cb.wc(0.6) - 0.02, y = Cb.base(0.6) + 0.08; ball(o.matte, s * (x + 0.112), y + 0.062, 0.6 - 0.03, 0.068, 0.032, 0.053, CB, 12); }
        // 카본 보닛 블레이드: 가운데 능선 양옆 (윗면을 따라)
        topPanel(o.matte, B, s * 0.085, s * 0.2, 1.36, 2.18, 0.0035, CB, 3, 16);
      }
      o.rim = rimMulti(WR, WW, CH);
      return o;
    },
    // L2 AWAKENED LIGHT
    2(S) {
      const { B, HL, LENS, DRLa, DRLb, SV, CH, DK, HLC, EMB, RED, WR, WW } = S, V = K.vs, o = vbs(['hl0', 'hl1', 'hl2', 'hl3', 'hl4'], ['tl0', 'tl1', 'tl2', 'tl3', 'embR']);
      // 하우징 윤곽 (원래 램프보다 조금 크게 — 원래 자리를 덮고 차체에서 솟은 독립 하우징)
      const HI2 = [[0.586, -0.13], [0.49, -0.074], [0.452, 0.055], [0.437, 0.2], [0.425, 0.348]], HO2 = [[0.798, -0.044], [0.746, 0.034], [0.643, 0.118], [0.54, 0.234], [0.43, 0.374]];
      const HIe = pl([...HI2, [0.43, 0.374]]), HOe = pl(HO2), HU = (u, v) => { const a = HIe(u), b = HOe(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
      for (const s of [1, -1]) {
        const Hs = (u, v) => { const [X, Y] = HU(u, v); return [s * X, Y]; }, M = (P) => P.map(([X, Y]) => [s * X, Y]);
        // 벽 + 실버 베젤(안으로 말린 테) → 스모크 안판(차체에서 1.6cm 위) → 프로젝터 통 3개(안판 위로 솟음) → Y자 주간등 · 화살 셰브론
        V.aurRim(o.metal, HL, M([...HO2, ...HI2.slice().reverse()]), [[0.003, -0.006], [0.003, 0.021], [0.0, 0.027], [-0.006, 0.028], [-0.011, 0.024]], SV);
        V.aurPatch(o.gloss, HL, Hs, 28, 8, 0.016, 0x08090c);
        V.aurRim(o.chrome, HL, M([...HO2, ...HI2.slice().reverse()]), [[-0.012, 0.0215], [-0.014, 0.0235]], CH);   // 안쪽 샴페인 실선
        LENS.forEach(([u, v, r], i) => { const [X, Y] = Hs(u, v), p = HL(X, Y), n = V.aurN(HL, X, Y); V.aurLens(o.matte, o.fx['hl' + (2 + i)], o.chrome, [p[0] + n[0] * 0.012, p[1] + n[1] * 0.012, p[2] + n[2] * 0.012], [n[0], n[1], n[2] + 0.7], r * 1.12, 0.022, HLC); });
        V.aurStrip(o.fx.hl0, HL, DRLa.map(([u, v]) => Hs(u, v)), s * 0.014, 0.025, HLC);
        V.aurStrip(o.fx.hl1, HL, DRLb.map(([u, v]) => Hs(u, v)), s * 0.012, 0.025, HLC, 24);
        for (const u of [0.18, 0.28, 0.38]) { const c = Hs(u + 0.05, 0.6), a = Hs(u, 0.42), b = Hs(u, 0.78); V.aurStrip(o.fx.hl1, HL, [a, c, b], s * 0.007, 0.025, HLC, 8); }   // 화살 셰브론 3개 (끝을 향해)
      }
      // 화살 테일 LED: 꼬리 끝을 감싸며 가운데 → 바깥으로 네 마디 (tl0 가운데 · tl1~3 옆으로) + 옆 모서리로 내려가는 송곳니
      const z0 = B.z0, TL = S.TY - 0.085;
      const wrap = (y, n0, n1) => { const P = []; for (let i = n0; i <= n1; i++) { const z = z0 + 0.012 + i * 0.02; if (y > B.y1(z) - 0.006 || y < B.y0(z) + 0.01) continue; P.push([B.sideX(z, y) + 0.008, y, z]); } return P; };
      { const R = wrap(TL, 0, 26); if (R.length > 8) {
        V.curve(o.efx.tl0, [[-R[0][0], R[0][1], R[0][2]], R[0]], 0.011, RED);
        const ch = [R.slice(0, 7), R.slice(6, 15), R.slice(14)];
        ch.forEach((P, k) => { if (P.length > 1) for (const s of [1, -1]) V.curve(o.efx['tl' + (k + 1)], P.map(([x, y, z]) => [s * x, y, z]), 0.011, RED); });
        for (const s of [1, -1]) { const zf = R[Math.min(R.length - 1, 12)][2], F = []; for (let k = 0; k <= 5; k++) { const y = lerp(TL - 0.005, TL - 0.13, k / 5), z = zf + k * 0.012; if (y > B.y0(z) + 0.02) F.push([s * (B.sideX(z, y) + 0.008), y, z]); } if (F.length > 1) V.curve(o.efx.tl2, F, 0.008, RED); }
        // 크롬 테 (빛 띠 위·아래)
        for (const dy of [0.018, -0.018]) { const R2 = wrap(TL + dy, 0, 26); if (R2.length > 1) V.curve(o.chrome, [...R2.slice().reverse().map(([x, y, z]) => [-x, y, z]), ...R2], 0.0028, CH); }
      } }
      // 앞 엠블럼 빛 고리
      { const Me = embAt(S), ring = new THREE.TorusGeometry(0.05, 0.0034, 6, 28); o.efx.embR.add(ring, Me.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.012, 0.004)), EMB); }
      o.embW = embWheel(WR, WW);
      return o;
    },
    // L3 AERODYNAMIC FORM (카본 — 차체 곡선을 따르는 독립 파츠)
    3(S) {
      const { B, Cb, side, CB, CH, INT, wy } = S, V = K.vs, o = vbs();
      // 프런트 스플리터 연장: 원래 스플리터 아래에서 노즈 곡선을 따라 4.5cm 더 앞으로 · 양 끝 엔드플레이트
      { const R = []; for (let i = 0; i <= 14; i++) { const z = 1.85 + (B.z1 - 1.85) * i / 14; R.push([B.hw(z) * 0.97 + 0.045, z]); }
        const xe = R[R.length - 1][0], F = []; for (let i = 1; i < 10; i++) { const x = xe - 2 * xe * i / 10; F.push([x, B.z1 + 0.075 - 0.03 * (x / xe) ** 2]); }
        o.matte.add(V.aurShape([...R, ...F, ...R.slice().reverse().map(([x, z]) => [-x, z])], 0.01, 'xz', 0.005), mtx(0, 0.156, 0), CB);
        S.splF = F.map(([x, z]) => [x, 0.172, z + 0.002]);
        for (const s of [1, -1]) { const x = B.hw(2.2) * 0.97 + 0.045; o.matte.add(V.aurShape([[1.94, 0.15], [2.44, 0.15], [2.42, 0.2], [2.3, 0.262], [2.02, 0.238]], 0.01, 'zy', 0.004), mtx(s > 0 ? x : -x - 0.01, 0, 0), CB); }
        // 다이브 플레인(범퍼 모서리 위쪽, 원래 카나드보다 크게)
        for (const s of [1, -1]) { const y = 0.365, sx = side(2.04, y, -0.014); o.matte.add(V.aurShape([[0, 1.96], [s * 0.1, 2.05], [s * 0.106, 2.09], [0, 2.16]], 0.007, 'xz', 0.003), mtx(s * sx, y, 0), CB); } }
      for (const s of [1, -1]) {
        // 사이드 스커트 블레이드: 앞바퀴 뒤 → 뒷바퀴 앞, 뒤 끝이 위로 꺾인 윙렛
        { let x0 = 0; for (let z = -0.9; z <= 0.95; z += 0.05) x0 = Math.max(x0, side(z, 0.24, 0)); x0 += 0.03;
          o.matte.add(V.aurShape([[0.95, 0.186], [0.95, 0.228], [0.6, 0.238], [-0.55, 0.238], [-0.8, 0.252], [-0.9, 0.3], [-0.92, 0.29], [-0.9, 0.186]], 0.012, 'zy', 0.004), mtx(s > 0 ? x0 : -x0 - 0.012, 0, 0), CB); }
        // 흡기 스트레이크: 옆 흡입구 앞 가장자리에서 바깥으로 솟은 카본 날 (안쪽 가장자리는 차체 옆면을 따라)
        { const z = INT.z + INT.rz + 0.025, In = [], Out = []; for (let k = 0; k <= 10; k++) { const y = lerp(0.43, 0.72, k / 10), xi = B.sideX(z, y) - 0.008, t = k / 10; In.push([s * xi, y]); Out.push([s * (xi + 0.014 + 0.042 * Math.pow(Math.sin(Math.PI * t), 0.7)), y]); }
          o.matte.add(V.aurShape([...In, ...Out.reverse()], 0.012, 'xy', 0.003), mtx(0, 0, z), CB); }
        // 엔진 덮개 루버 (윙 받침 바깥)
        for (const z of [-1.92, -1.99, -2.06, -2.13, -2.2]) V.curve(o.matte, [0.4, 0.47, 0.54, 0.6].map((x) => [s * x, B.topR(z, x) + 0.006, z]), 0.0062, CB);
      }
      // 확장 디퓨저: 원래 핀 사이 키 큰 핀 4장(꼬리 뒤로 16cm) + 끝을 잇는 카본 립
      for (const x of [-0.33, -0.18, 0.18, 0.33]) {
        const z0 = B.z0, zEnd = z0 - 0.16, top = []; for (let i = 0; i <= 10; i++) { const z = lerp(-1.85, z0 - 0.02, i / 10); top.push([z, B.y0(z) - 0.002]); }
        o.matte.add(V.aurShape([...top, [zEnd, B.y0(z0) - 0.02], [zEnd, 0.2], [-1.85, 0.164]], 0.012, 'zy', 0.004), mtx(x - 0.006, 0, 0), CB);
      }
      V.curve(o.matte, [[-0.345, 0.205, B.z0 - 0.152], [0, 0.205, B.z0 - 0.152], [0.345, 0.205, B.z0 - 0.152]], 0.011, CB);
      // 덕테일 립: 엔진 덮개 평평한 끝에서 뒤로 12cm 수평으로 치켜 나온 카본 날 (두께 있는 닫힌 단면 · 양 끝 마개 · 루버 안쪽)
      { const sec = (x) => { const ty = B.topR(-2.12, x); return [[-2.1, ty + 0.002], [-2.24, ty + 0.028], [-2.246, ty + 0.016], [-2.14, ty - 0.004]]; }, P = [];
        for (let j = 0; j <= 12; j++) { const x = lerp(-0.36, 0.36, j / 12); P.push(sec(x).map(([z, y]) => [x, y, z])); }
        V.grid(P, null, true, () => [o.matte, CB], () => [0, 1, 0.3]);
        for (const x of [-0.36, 0.36]) o.matte.add(V.aurShape(sec(x), 0.004, 'zy', 0.001), mtx(x > 0 ? x - 0.002 : x - 0.002, 0, 0), CB); }
      // 샤크 핀: 패스트백 가운데 (지붕 곡선을 따라)
      { const base = [], tp = []; for (let i = 0; i <= 10; i++) { const z = lerp(-1.18, -1.84, i / 10), r = Cb.roof(z); base.push([z, r - 0.006]); tp.push([z, r + (i < 8 ? 0.012 + 0.075 * (i / 8) : 0.087 - 0.05 * ((i - 8) / 2))]); }
        o.matte.add(V.aurShape([...base, ...tp.reverse()], 0.01, 'zy', 0.003), mtx(-0.005, 0, 0), CB); }
      // 액티브 윙 업그레이드 (피벗 기준 좌표): 위 플랩 · 큰 카본 엔드플레이트 · 금 거니 · 플랩 받침
      const w = { metal: new VB(), matte: new VB(), chrome: new VB(), gloss: new VB() };
      w.matte.add(V.aurShape(V.aurAirfoil(0.15, 0.1, 0.06).map(([z, y]) => [z - 0.13, y + 0.12 + Math.max(0, -z) * 0.6]), 1.76, 'zy', 0.003), mtx(-0.88, 0, 0), CB);
      V.curve(w.chrome, [[-0.86, 0.17, -0.207], [0.86, 0.17, -0.207]], 0.0042, CH);
      const EP = [[0.172, -0.032], [0.182, 0.06], [0.122, 0.1], [-0.05, 0.128], [-0.24, 0.205], [-0.272, 0.165], [-0.255, 0.0], [-0.12, -0.05], [0.1, -0.05]];
      for (const s of [1, -1]) w.matte.add(V.aurShape(EP, 0.012, 'zy', 0.004), mtx(s > 0 ? 0.914 : -0.926, 0, 0), CB);
      for (const x of [-0.5, 0.5]) w.matte.add(V.aurShape([[0.0, 0.06], [-0.05, 0.072], [-0.19, 0.16], [-0.2, 0.125], [-0.06, 0.042]], 0.008, 'zy', 0.002), mtx(x - 0.004, 0, 0), CB);
      o.wing = w;
      return o;
    },
    // L4 ENERGY AWAKENING (빛 부품 — 밝기는 anim)
    4(S) {
      const { B, side, LN, INT } = S, V = K.vs, o = vbs([], ['ug', 'exh', 'v0', 'v1', 'v2', 'v3', 'v4', 'v5']);
      const UG = 0xffdcae;
      for (const s of [1, -1]) {
        V.curve(o.efx.ug, [0.95, 0.5, 0, -0.5, -0.9].map((z) => [s * side(z, 0.2, -0.05), 0.168, z]), 0.007, UG);
        // 에너지 라인: 어깨 라인을 따라 여섯 마디 (앞 → 뒤)
        const sh = []; for (let z = 2.0; z >= -2.1; z -= 0.1) { const y = Math.min(0.66, B.y1(z) - 0.09); if (y > B.y0(z) + 0.08) sh.push([s * side(z, y, 0.0075), y, z]); }
        for (let j = 0; j < 6; j++) { const a = Math.floor(j * (sh.length - 1) / 6), b = Math.floor((j + 1) * (sh.length - 1) / 6); if (b > a) V.curve(o.efx['v' + j], sh.slice(a, b + 1), 0.0045, LN); }
        // 흡입구 윤곽을 따라 흐르는 선 (v3 마디와 함께)
        const ca = Math.cos(INT.a), sa = Math.sin(INT.a), at = (ph) => { const dz = INT.rz * Math.cos(ph) * ca - INT.ry * Math.sin(ph) * sa, dy = INT.rz * Math.cos(ph) * sa + INT.ry * Math.sin(ph) * ca; return [INT.z + dz, INT.y + dy]; };
        V.curve(o.efx.v3, Array.from({ length: 11 }, (_, k) => { const [z, y] = at(Math.PI * (0.06 + k / 10 * 0.88)); return [s * side(z, y, 0.012), y + 0.012, z]; }), 0.004, LN);
      }
      V.curve(o.efx.ug, [-0.6, 0, 0.6].map((x) => [x, 0.168, 2.02]), 0.007, UG); V.curve(o.efx.ug, [-0.55, 0, 0.55].map((x) => [x, 0.17, -1.86]), 0.007, UG);
      for (const x of [-0.29, -0.17, 0.17, 0.29]) {
        const d = new THREE.CircleGeometry(0.027, 18); d.rotateY(Math.PI); o.efx.exh.add(d, mtx(x, 0.44, B.z0 - 0.0456), 0xffb050);
        o.efx.exh.add(new THREE.TorusGeometry(0.031, 0.0036, 5, 20), mtx(x, 0.44, B.z0 - 0.05), 0xffd090);
      }
      return o;
    },
    // L5 ABSOLUTE FORM
    5(S) {
      const { B, FR, CI, side, CB, CH, LN, RED, EMB, WR, WW, TY } = S, V = K.vs, o = vbs([], ['nose', 'rear5', 'crest']);
      // 카본 센터 밴드: 보닛 · 엔진 덮개 + 금 핀스트라이프
      topPanel(o.matte, B, -0.26, 0.26, 1.05, 2.28, 0.0036, CB, 10, 24);
      topPanel(o.matte, B, -0.2, 0.2, -1.88, -2.3, 0.0036, CB, 8, 10);
      for (const s of [1, -1]) {
        V.curve(o.chrome, [1.05, 1.35, 1.65, 1.95, 2.28].map((z) => [s * 0.272, B.topR(z, 0.272) + 0.005, z]), 0.0032, CH);
        V.curve(o.chrome, [-1.88, -2.02, -2.16, -2.3].map((z) => [s * 0.212, B.topR(z, 0.212) + 0.005, z]), 0.0032, CH);
        // 옆: 어깨 라인 아래 두 번째 금 선 (차체 라인 강조)
        const sh = []; for (let z = 1.7; z >= -1.8; z -= 0.25) { const y = Math.min(0.6, B.y1(z) - 0.15); if (y > B.y0(z) + 0.08) sh.push([s * side(z, y, 0.004), y, z]); }
        V.curve(o.chrome, sh, 0.0028, CH);
      }
      // 엔진 덮개 크레스트: 날개 달린 셰브론(금) + 빛나는 다이아
      { const z = -2.13, y = B.topR(z, 0) + 0.0042, W = [[0, 0.07], [0.03, 0.02], [0.12, 0.0], [0.09, -0.016], [0.026, -0.006], [0, 0.028]];
        o.chrome.add(V.aurShape([...W, ...W.slice(1, -1).reverse().map(([x, q]) => [-x, q])].map(([x, q]) => [x, -q + z]), 0.004, 'xz', 0.0012), mtx(0, y, 0), CH);
        o.efx.crest.add(V.aurShape([[0, 0.05], [0.016, 0.03], [0, 0.036], [-0.016, 0.03]].map(([x, q]) => [x, -q + z]), 0.002, 'xz', 0), mtx(0, y + 0.005, 0), EMB); }
      // 노즈 라이트 바: 두 헤드라이트를 잇는 가는 빛 (가운데 흡입구 위)
      V.aurStrip(o.efx.nose, FR, Array.from({ length: 9 }, (_, k) => [lerp(-0.42, 0.42, k / 8), 0.356]), 0.008, 0.006, 0xf2f6ff, 30);
      // 샴페인 인테이크 프레임 · 스플리터 금 날
      V.aurRim(o.chrome, FR, CI, [[0.034, -0.002], [0.036, 0.006], [0.043, 0.004]], CH);
      if (S.splF) V.curve(o.chrome, S.splF, 0.0035, CH);
      // 하단 테일 블레이드 (뒤 범퍼를 가로지름)
      { const z0 = B.z0, y = 0.555, R = []; for (let i = 0; i <= 12; i++) { const z = z0 + 0.012 + i * 0.02; if (y > B.y1(z) - 0.006 || y < B.y0(z) + 0.01) continue; R.push([B.sideX(z, y) + 0.007, y, z]); }
        if (R.length > 1) V.curve(o.efx.rear5, [...R.slice().reverse().map(([x, q, z]) => [-x, q, z]), ...R], 0.0075, RED); }
      // 윙 마감: 샴페인 리딩 엣지 · 엔드플레이트 LED
      const w = { metal: new VB(), matte: new VB(), chrome: new VB(), gloss: new VB(), efx: { wled: new VB() } };
      V.curve(w.chrome, [[-0.89, 0.05, 0.152], [0.89, 0.05, 0.152]], 0.005, CH);
      for (const s of [1, -1]) V.curve(w.efx.wled, [[0.12, 0.102], [-0.05, 0.13], [-0.24, 0.207]].map(([z, y]) => [s * (s > 0 ? 0.927 : 0.927), y, z]), 0.0042, LN);
      o.wing = w;
      o.rim = rimAbsolute(WR, WW, CH);
      return o;
    },
  };
  function group(id, S, L) { const k = id + '|' + L; return CACHE[k] || (CACHE[k] = bake(BUILD[L](S))); }
  // L5 앱솔루트 플래티넘 도장: 메탈릭 재질의 따뜻하고 밝은 짝 (정점 색 × 재질 색)
  let PAINT5 = null;
  const paint5 = () => PAINT5 || (PAINT5 = (() => { const m = VehModels.mats().metal.clone(); m.color.setHex(0xfff1dc); m.roughness = 0.3; m.metalness = 0.8; m.envMapIntensity = 1.0; return m; })());

  // ---------- 인스턴스에 붙이기 (VehModels.instance → evo) ----------
  function apply(P, G, lv) {
    const S = G.raw.surf; if (!S) return;
    const M = VehModels.mats(), ev = P.evo = { lv, groups: {}, fx: {}, kind: 'aurelion', snd: lv >= 5 ? 'aurelion5' : lv >= 4 ? 'aurelion4' : null, anim };
    const reg = (L, m) => { (ev.groups[L] = ev.groups[L] || []).push(m); P.meshes.push(m); };
    const add = (parent, geo, mat, shadow, L) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!shadow; parent.add(m); reg(L, m); return m; };
    const glow = (parent, geo, L) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.fx = true; parent.add(m); reg(L, m); return m; };
    for (let L = 1; L <= Math.min(5, lv); L++) {
      const g = group(P.skin, S, L);
      for (const k of KEYS) if (g[k]) add(P.body, g[k], M[k], k !== 'gloss' || true, L);
      if (g.fx) for (const k in g.fx) { const old = P.fx && P.fx[k]; if (old) { old.visible = false; old.userData.evoOff = true; } const m = glow(P.body, g.fx[k], L); P.fx[k] = m; }
      if (g.efx) for (const k in g.efx) { const m = glow(P.body, g.efx[k], L); m.material.color.setScalar(0.12); ev.fx[k] = m; }
      if (g.wing && P.mov && P.mov.wing) { for (const k of KEYS) if (g.wing[k]) add(P.mov.wing, g.wing[k], M[k], true, L); if (g.wing.efx) for (const k in g.wing.efx) { const m = glow(P.mov.wing, g.wing.efx[k], L); m.material.color.setScalar(0.12); ev.fx[k] = m; } }
    }
    // 휠: L1~4 멀티 스포크 · L5 앱솔루트 (지오메트리만 바꿈 — 바퀴 회전·조향은 그대로) · L2~ 엠블럼 빛
    const rim = (lv >= 5 ? group(P.skin, S, 5) : group(P.skin, S, 1)).rim;
    const ew = lv >= 2 ? group(P.skin, S, 2).embW : null;
    P.wheels.forEach((w, i) => {
      const r = w.children.find((c) => c.isMesh && c.material === M.chrome); if (r && rim) r.geometry = rim;
      if (ew) { const m = new THREE.Mesh(ew, new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.fx = true; w.add(m); P.meshes.push(m); ev.fx['embW' + i] = m; (ev.groups[2] = ev.groups[2] || []).push(m); }
    });
    // L5 도장
    if (lv >= 5) { const pm = paint5(); for (const m of P.meshes) if (m.material === M.metal) { m.material = pm; m.userData.evoPaint = true; } }
  }
  VehModels.evo('sedan_aurelion', apply);

  // ---------- 연출 (08_vehicle_eps.js 가 원래 연출을 그린 뒤 부름) ----------
  //  c: VehFx 상태 { st, L, t(시동 뒤), drv, moving, stillT, ratio, dt, night } · v: 경기 차량(없으면 진열·LAB)
  const _p = new THREE.Vector3();
  function anim(P, c, v) {
    const ev = P.evo, F = ev.fx, L = c.L, lv = ev.lv, t = c.t, drv = !!c.drv, st = c.st;
    const set = (k, b) => { const m = F[k]; if (m) m.material.color.setScalar(0.1 + 0.9 * clamp(b, 0, 1)); };
    const save = !drv && (st.parkT || 0) > 20;
    if (lv >= 2) {
      for (let k = 0; k < 4; k++) { const seq = drv ? clamp((t - 0.42 - k * 0.08) / 0.07, 0, 1) : 0; set('tl' + k, Math.max(drv ? seq * 0.85 : L.tail * 1.2, L.brake)); }
      set('embR', L.emb); for (let i = 0; i < 4; i++) set('embW' + i, 0.15 + 0.85 * L.emb);
    }
    if (lv >= 4) {
      const pulse = drv && t < 0.75 ? Math.max(0, Math.sin(t / 0.75 * TAU)) : 0, still = c.stillT || 0;
      set('ug', drv ? Math.max(pulse, c.moving ? 0.38 + 0.3 * c.ratio : t > 0.75 ? 0.7 + 0.15 * Math.sin(still * 1.8) : 0) : save ? 0 : 0.18 + 0.1 * Math.sin((st.parkT || 0) * 1.4));
      for (let j = 0; j < 6; j++) { const flow = drv ? clamp((t - 0.3 - j * 0.08) / 0.1, 0, 1) : 0, wave = c.moving ? 0.55 + 0.45 * c.ratio : 0.3 + 0.45 * Math.max(0, Math.sin(still * 2.4 - j * 0.7)); set('v' + j, drv ? flow * (t < 1.2 ? 1 : wave) : save ? 0 : 0.08); }
      set('exh', drv ? (t > 0.75 && t < 1.35 ? 1 - (t - 0.75) / 0.9 : c.moving ? 0.3 + 0.6 * c.ratio : 0.32) : 0);
      // 시동 때 윙 인사: 한 번 솟았다 돌아옴 (원래 윙 움직임보다 높을 때만)
      const W = P.mov && P.mov.wing; if (W && drv && t > 1.0 && t < 2.6) { const s = Math.sin(Math.PI * (t - 1.0) / 1.6) * 0.75; if (s > L.wing) { const p0 = W.userData.p0; W.position.y = p0[1] + 0.2 * s; W.position.z = p0[2] - 0.04 * s; } }
      const A = P.efxA; if (A && A.under) { A.under.material.opacity = Math.min(1, 0.6 * L.under * (lv >= 5 ? 1.9 : 1.6)); A.under.visible = L.under > 0.01; }
      // 주행 에너지 잔상: 뒤 모서리와 어깨 라인에서 은은한 샴페인 빛 (과하지 않게 · 경기 차량만)
      if (v && drv && c.moving && c.ratio > 0.22 && P.root.visible && P.root.parent && typeof GunSkin !== 'undefined' && G.camera && G.camera.position.distanceTo(v.pos) < 70) {
        const r = clamp((c.ratio - 0.22) / 0.78, 0, 1), pool = GunSkin.fx.pool(P.root.parent), cols = lv >= 5 ? [0xffd98a, 0xfff1c8, 0xffe2a8, 0xffffff] : [0xf2dcae, 0xffe9c4];
        st.evoTr = (st.evoTr || 0) + c.dt * (lv >= 5 ? 12 + 30 * r : 6 + 18 * r);
        for (; st.evoTr >= 1; st.evoTr--) {
          const s = Math.random() < 0.5 ? 1 : -1, rear = Math.random() < 0.6;
          _p.set(rear ? s * (0.6 + Math.random() * 0.3) : s * 1.0, rear ? 0.45 + Math.random() * 0.25 : 0.62, rear ? -2.15 - Math.random() * 0.15 : lerp(-1.8, 1.6, Math.random()));
          P.body.localToWorld(_p);
          GunSkin.fx.emit(pool, _p, st.vx * 0.86, 0.04, st.vz * 0.86, cols[(Math.random() * cols.length) | 0], 0.05 + Math.random() * 0.05, 0.22 + Math.random() * 0.2, { so: 0.45, grow: -0.5, drag: 1.2 });
        }
      }
    }
    if (lv >= 5) {
      const still = c.stillT || 0;
      set('crest', drv ? Math.max(t < 0.6 ? Math.sin(t / 0.6 * Math.PI) : 0, 0.45 + 0.35 * Math.max(0, Math.sin(still * 1.6))) : L.emb);
      set('nose', drv ? clamp((t - 0.25) / 0.25, 0, 1) * (c.moving ? 1 : 0.75 + 0.25 * Math.sin(still * 1.8)) : save ? 0 : 0.1);
      set('rear5', Math.max(drv ? clamp((t - 0.55) / 0.2, 0, 1) * 0.8 : L.tail, L.brake));
      set('wled', drv ? clamp((t - 0.9) / 0.3, 0, 1) * (0.7 + 0.3 * L.wing) : 0.1);
      // 시동 바닥 빛 고리 (안에서 밖으로 퍼짐)
      if (!ev.halo) { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 72), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 2; m.visible = false; m.userData.fx = true; P.body.add(m); P.meshes.push(m); ev.halo = m; }
      const h = drv && t < 1.8 ? t / 1.8 : 1, e = 1 - Math.pow(1 - h, 3); ev.halo.visible = h < 1; ev.halo.scale.setScalar(0.6 + 3.4 * e); ev.halo.material.opacity = (1 - h) * 0.75;
    }
  }
  return { apply, anim, group };
})();
