// ============================================================
// 05_models_vskin_evo.js — EPSILON EVOLUTION 차량 외형 모듈: AURELION GT 레벨 파츠 (LEVEL 1~5)
//  · 원래 모델(05_models_vskin_aurelion.js — v41 오픈톱 스파이더, surf 는 그 차체의 표면 함수)은 그대로 두고, 레벨마다 필요한 파츠만 더하거나 바꾼다
//    파츠 지오메트리는 레벨 묶음마다 한 번만 짓고 모든 차량이 공유 (VehModels.evo → instance(type, skin, lv))
//  · 같은 차체 표면(surf: 해석적 차체 B · 투영면 FR/HL)에 붙여 떠 보이거나 박스처럼 얹히지 않게 · 좌우는 |x| 로 지어 정확히 대칭
//  · L1 ENHANCED DESIGN   : 멀티 스포크 휠(가운데 EPSILON 엠블럼) · 옆 샴페인 블레이드 · 펜더 아가미 · 어깨 라인 · 카본 보닛 블레이드·도어 실·미러 캡
//  · L2 AWAKENED LIGHT    : 독립 3D 하우징(실버 베젤 벽 · 스모크 안판) 화살촉 헤드라이트 — 프로젝터 3개 · Y자 주간등 · 화살 셰브론 LED
//                           블레이드 아래 감싸는 화살 테일 LED(가운데 → 바깥 순차 점등) · 엠블럼 빛 고리 · 휠 엠블럼 발광
//  · L3 AERODYNAMIC FORM  : 카본 프런트 스플리터 연장·엔드플레이트 · 다이브 플레인 · 사이드 스커트 블레이드(윙렛) · 흡기 스트레이크
//                           확장 디퓨저 핀 · 덕테일 립 · 샤크 핀(오픈톱이라 엔진 유리 뒤 갑판 등뼈) · 갑판 루버 · 액티브 윙 2단(플랩·큰 엔드플레이트·거니)
//  · L4 ENERGY AWAKENING  : 하부 앰비언트 LED · 배기구 발광 · 차체 에너지 라인(앞 → 뒤로 흐름) — 연출은 anim (시동·주행 잔상·정차 호흡·윙 인사)
//  · L5 ABSOLUTE FORM     : 앱솔루트 플래티넘 도장(P.plat → VehPaint) · 카본 센터 밴드(보닛·뒤 갑판)와 금 핀스트라이프 · 엔진 덮개 크레스트 · 노즈 라이트 바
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
  //  S = 새 스파이더 차체의 surf (05_models_vskin_aurelion.js): B(해석 차체) · FR/HL/TP/RR/SD 투영면 · side/sideP/topP · rearLoop/both(꼬리 둘레 길)
  //      · 램프(LOW/UPP/HU/LENS/STEM) · 흡입구(CIp · INTP/INTO/INLO) · 스쿱(SC_T/SC_B) · 아가미 GQ · 미러 mir · 윙 wing(PV 기준 국소 좌표)
  const C = (S) => ({ CH: S.GOLD, SV: S.CHR, CB: S.CB });
  //  어깨 선: 앞 → 뒤 헌치 (v41.x 낮아진 꼬리 — Y 자 테일 윗갈래 끝 바로 앞 z −2.17 에서 끝남)
  const shoulder = (S, s, dy, off, step = 0.1, zE = -2.17) => { const P = []; for (let z = 2.0; z > zE + step * 0.4; z -= step) P.push(S.sideP(s, z, S.B.y1(z) - dy, off).p); P.push(S.sideP(s, zE, S.B.y1(zE) - dy, off).p); return P; };
  const BUILD = {
    // L1 ENHANCED DESIGN
    1(S) {
      const { B, side, sideP, SC_B, GQ, mir, WR, WW } = S, { CH, CB } = C(S), o = vbs(), V = K.vs;
      for (const s of [1, -1]) {
        // 옆 샴페인 블레이드: 스쿱 아래 가장자리를 따라 앞바퀴 뒤 → 물방울 흡입구 끝으로 솟는 금속 날 (위 굵은 날 + 아래 가는 선)
        V.curve(o.chrome, [0.84, 0.6, 0.35, 0.1, -0.15, -0.4, -0.62, -0.8].map((z) => { const y = SC_B(z) + 0.035; return [s * side(z, y, 0.006), y, z]; }), 0.0055, CH, 5);
        V.curve(o.chrome, [0.8, 0.45, 0.1, -0.25, -0.6].map((z) => { const y = SC_B(z) + 0.012; return [s * side(z, y, 0.004), y, z]; }), 0.0026, CH, 4);
        // 펜더 아가미: 원래 날 셋 바깥 끝에 샴페인 캡
        for (const v of [0.25, 0.5, 0.75]) V.curve(o.chrome, [0.03, 0.5, 0.97].map((u) => { const [z, y] = GQ(u, v); return [s * (B.sideX(z, y) + 0.0135), y, z]; }), 0.0028, CH, 4);
        // 어깨 라인: 앞 펜더 → 실내 테 아래 → 뒤 헌치까지 능선 바로 밑을 흐르는 가는 샴페인 선
        V.curve(o.chrome, shoulder(S, s, 0.025, 0.0035, 0.15), 0.0032, CH, 4);
        // 카본 도어 실 패널 (앞바퀴 뒤 → 뒷바퀴 앞 · 원래 카본 스커트의 금 선 위)
        sidePanel(o.matte, B, s, 0.9, -0.89, 0.262, 0.31, 0.003, CB, 12);
        // 카본 미러 캡: 미러 몸통 윗반을 감싸는 껍데기 (몸통 단면을 6 % 키움)
        { const { x0, x1, MIR } = mir, w = x1 - x0, cz = MIR.reduce((a, p) => a + p[0], 0) / MIR.length, cy = MIR.reduce((a, p) => a + p[1], 0) / MIR.length;
          const top = MIR.filter(([, y]) => y > cy - 0.004).sort((a, b) => b[0] - a[0]), KM = [[0.1, 0.93], [0.3, 1.02], [0.55, 1.02], [0.8, 0.95], [0.93, 0.74], [0.985, 0.4]];
          const P = KM.map(([t, k]) => top.map(([z, y]) => [s * (x0 + t * w), cy + (y - cy) * k * 1.06 + 0.001, cz + (z - cz) * k * 1.06]));
          V.grid(P, null, false, () => [o.matte, CB], (p) => [0, p[1] - cy, p[2] - cz]); }
        // 카본 보닛 블레이드: 금 가운데 선 양옆 (앞유리 앞 → 루버 배출구 뒤 · NACA 덕트 안쪽)
        topPanel(o.matte, B, s * 0.07, s * 0.19, 1.05, 1.62, 0.0035, CB, 3, 10);
      }
      //  v41.3: 쌍살 10조(20 갈래) 단조 휠 — 머신드 실버 면 · 어두운 옆벽 · 샴페인 립 · 티타늄 볼트 10 (예전 상자 살 rimMulti 대신 · 새 차체가 forgedRim 을 줄 때)
      o.rim = S.forgedRim ? S.forgedRim({ twin: 10, face: 0xd9dde2, side: 0x5d6168, lip: CH, hub: 0x24262a, nut: 0xc7ccd2, cap: CH, bolts: 10 }) : rimMulti(WR, WW, CH);
      return o;
    },
    // L2 AWAKENED LIGHT
    2(S) {
      const { HL, FR, LOW, UPP, LENS, STEM, rearLoop, both, sweep, B, HLC, EMB, RED, AMB, WR, WW } = S, { CH, SV } = C(S), V = K.vs, o = vbs(['hl0', 'hl1', 'hl2', 'hl3', 'hl4'], ['tl0', 'tl1', 'tl2', 'tl3', 'embR']);
      // 하우징 윤곽: 원래 램프 윤곽을 가운데 기준으로 조금 키움 (차체에서 솟은 독립 하우징이 원래 자리를 덮음)
      const OUT = [...LOW, ...UPP.slice(1, -1).reverse()], cx = OUT.reduce((a, p) => a + p[0], 0) / OUT.length, cyy = OUT.reduce((a, p) => a + p[1], 0) / OUT.length;
      const grow = (P) => P.map(([X, Y]) => [Math.min(0.966, cx + (X - cx) * 1.05), cyy + (Y - cyy) * 1.16]), LO2 = grow(LOW), UP2 = grow(UPP);
      const Le = pl(LO2), Ue = pl(UP2), HU2 = (u, v) => { const a = Le(u), b = Ue(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; }, ring = [...LO2, ...UP2.slice(1, -1).reverse()];
      for (const s of [1, -1]) {
        const Hs = (u, v) => { const [X, Y] = HU2(u, v); return [s * X, Y]; }, M = (P) => P.map(([X, Y]) => [s * X, Y]);
        // 실버 벽 + 안으로 말린 베젤 → 스모크 안판(차체에서 1.6 cm 위) → 프로젝터 셋(안판 위로 솟음) → Y자 주간등 · 화살 셰브론 · 호박색 지시등
        V.aurRim(o.metal, HL, M(ring), [[0.003, -0.006], [0.003, 0.021], [0.0, 0.027], [-0.006, 0.028], [-0.011, 0.024]], SV);
        V.aurPatch(o.gloss, HL, Hs, 12, 4, 0.016, 0x08090c);
        V.aurRim(o.chrome, HL, M(ring), [[-0.012, 0.0215], [-0.014, 0.0235]], CH);
        LENS.forEach(([u, v], i) => { const [X, Y] = Hs(u, v), p = HL(X, Y), n = V.aurN(HL, X, Y); V.aurLens(o.matte, o.fx['hl' + (2 + i)], o.chrome, [p[0] + n[0] * 0.012, p[1] + n[1] * 0.012, p[2] + n[2] * 0.012], [n[0], n[1] * 0.6, n[2] + 0.9], 0.021, 0.022, HLC); });
        V.aurStrip(o.fx.hl0, HL, STEM.map(([u, v]) => Hs(u, v)), 0.011, 0.0175, HLC, 14);
        V.aurStrip(o.fx.hl1, HL, [[0.66, 0.18], [0.8, 0.5], [0.9, 0.78]].map(([u, v]) => Hs(u, v)), 0.009, 0.0175, HLC, 10);
        V.aurStrip(o.fx.hl1, HL, [[0.66, 0.18], [0.84, 0.24], [0.97, 0.36]].map(([u, v]) => Hs(u, v)), 0.009, 0.0175, HLC, 10);
        for (const u of [0.8, 0.855, 0.91]) V.aurStrip(o.fx.hl1, HL, [Hs(u, 0.32), Hs(u + 0.03, 0.39), Hs(u, 0.46)], 0.006, 0.0175, HLC, 6);   // 화살 셰브론 셋 (바깥을 향해)
        for (let k = 0; k < 9; k++) { const u0 = 0.1 + k * 0.068; V.aurStrip(o.gloss, HL, [Hs(u0, 0.88), Hs(u0 + 0.05, 0.88)], 0.009, 0.0172, AMB, 1); }
      }
      // 화살 테일 LED: 원래 블레이드 하우징 바로 아래 밑줄 (오목한 뒤판 입구 위 테) → 뒷면 모서리 Y 아래 갈래와 나란히 아래 바깥으로 — 가운데 → 바깥 네 마디 (tl0 가운데 · tl1 · tl2 · tl3 갈래) + 끝 화살촉
      { const Y = 0.7885, zf = S.z0 - 0.0045, R = [[0, Y], [0.3, Y], [0.6, Y], [0.642, Y - 0.002], [0.668, 0.776], [0.71, 0.748], [0.764, 0.712]].map(([x, y]) => [x, y, zf]), D = [0]; for (let i = 1; i < R.length; i++) D.push(D[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
        const T = D[D.length - 1], at = (d) => { d *= T; let i = 1; while (i < D.length - 1 && D[i] < d) i++; const t = clamp((d - D[i - 1]) / ((D[i] - D[i - 1]) || 1), 0, 1); return [0, 1, 2].map((k) => lerp(R[i - 1][k], R[i][k], t)); }, cut = (a, b) => Array.from({ length: 9 }, (_, k) => at(lerp(a, b, k / 8))), sw = (vb, P) => { if (P.length > 1) sweep(vb, P, [0.0042, 0.0022], RED, 4, { up: [0, 1, 0] }); };
        sw(o.efx.tl0, [...cut(0, 0.19).slice(1).reverse().map(([x, y, z]) => [-x, y, z]), ...cut(0, 0.19)]);
        for (const s of [1, -1]) { const m = (P) => P.map(([x, y, z]) => [s * x, y, z]); sw(o.efx.tl1, m(cut(0.2, 0.45))); sw(o.efx.tl2, m(cut(0.46, 0.71))); sw(o.efx.tl3, m(cut(0.72, 1)));
          const e = R[R.length - 1], f = R[R.length - 2], l = Math.hypot(e[0] - f[0], e[1] - f[1]), tx = (e[0] - f[0]) / l, ty = (e[1] - f[1]) / l;
          for (const sg of [1, -1]) V.curve(o.efx.tl3, [e, [e[0] - tx * 0.018 - sg * ty * 0.011, e[1] - ty * 0.018 + sg * tx * 0.011, e[2]]].map(([x, y, z]) => [s * x, y, z]), 0.0032, RED, 4); } }
      // 앞 엠블럼 빛 고리 (노즈 크레스트 둘레)
      { const p = FR(0, 0.468), n = V.aurN(FR, 0, 0.468), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n)); o.efx.embR.add(new THREE.TorusGeometry(0.033, 0.0032, 5, 24), new THREE.Matrix4().compose(new THREE.Vector3(p[0] + n[0] * 0.006, p[1] + n[1] * 0.006, p[2] + n[2] * 0.006), q, new THREE.Vector3(1, 1, 1)), EMB); }
      o.embW = embWheel(WR, WW);
      return o;
    },
    // L3 AERODYNAMIC FORM (카본 — 차체 곡선을 따르는 독립 파츠)
    3(S) {
      const { B, side, SD, z0, wing } = S, { CH, CB } = C(S), V = K.vs, o = vbs();
      // 프런트 스플리터 연장: 원래 스플리터 바로 아래에서 노즈 곡선을 따라 4.5 cm 더 앞 · 옆으로 · 양 끝 엔드플레이트
      { const R = []; for (let i = 0; i <= 9; i++) { const z = 1.88 + (B.z1 - 1.88) * Math.sqrt(i / 9); R.push([Math.min(1.035, B.hw(z) + 0.04), z]); }
        const xe = R[R.length - 1][0], F = []; for (let i = 1; i < 8; i++) { const x = xe - 2 * xe * i / 8; F.push([x, B.z1 + 0.075 - 0.03 * (x / xe) ** 2]); }
        o.matte.add(V.aurShape([...R, ...F, ...R.slice().reverse().map(([x, z]) => [-x, z])], 0.01, 'xz', 0.004), mtx(0, 0.112, 0), CB);
        S.splF = [[xe, B.z1 + 0.04], ...F, [-xe, B.z1 + 0.04]].map(([x, z]) => [x, 0.123, z + 0.002]);
        for (const s of [1, -1]) { const x = Math.min(1.035, B.hw(2.2) + 0.04); o.matte.add(V.aurShape([[1.94, 0.112], [2.46, 0.112], [2.44, 0.16], [2.3, 0.235], [2.02, 0.215]], 0.01, 'zy', 0.003), mtx(s > 0 ? x : -x - 0.01, 0, 0), CB); }
        // 다이브 플레인: 범퍼 모서리 (원래 카나드 위 · 에어 커튼 앞)
        for (const s of [1, -1]) { const y = 0.405, sx = (z) => side(z, y, -0.012);
          o.matte.add(V.aurShape([[sx(2.26), 2.26], [sx(2.2), 2.2], [sx(2.13), 2.13], [sx(2.06), 2.06], [sx(2.08) + 0.1, 2.09], [sx(2.12) + 0.105, 2.125], [sx(2.2) + 0.04, 2.24]].map(([x, z]) => [s * x, z]), 0.007, 'xz', 0.002), mtx(0, y, 0), CB); } }
      for (const s of [1, -1]) {
        // 사이드 스커트 블레이드: 원래 카본 스커트 바깥 · 뒤 끝이 위로 꺾인 윙렛
        { let x0 = 0; for (let z = -0.9; z <= 0.9; z += 0.05) x0 = Math.max(x0, B.sideX(z, 0.24) + 0.026); x0 += 0.006;
          o.matte.add(V.aurShape([[0.9, 0.17], [0.9, 0.21], [0.6, 0.222], [-0.55, 0.222], [-0.8, 0.238], [-0.88, 0.29], [-0.9, 0.282], [-0.88, 0.17]], 0.012, 'zy', 0.004), mtx(s > 0 ? x0 : -x0 - 0.012, 0, 0), CB); }
        // 흡기 스트레이크: 물방울 흡입구 안 흐름 방향 카본 날 둘 (움푹한 안쪽에서 차체 면까지 솟음)
        const sd = S.INF ? S.INF(s) : SD(s); for (const [a, b] of [[[-0.42, 0.858], [-0.80, 0.712]], [[-0.50, 0.708], [-0.84, 0.552]]]) V.aurFin(o.matte, sd, a, b, 0.05, 0.008, CB, 8);
        // 뒤 갑판 루버 연장 (원래 여섯 줄 뒤로 셋 · 카본)
        for (const z of [-2.15, -2.225, -2.30]) V.curve(o.matte, [0.64, 0.71, 0.78, 0.84].map((x) => [s * x, B.topR(z, x) + 0.006, z]), 0.0062, CB, 4);
      }
      // 확장 디퓨저 (v41.3 공력 개편 디퓨저에 맞춤): 원래 핀 사이 핀 여섯 — 천장 끝에서 꼬리 뒤로 6 cm · 아래 끝은 원래 핀처럼 뒤로 솟음 (가운데 배기 통로는 비움) ·
      //  바깥 통로 천장 끝을 6 cm 늘이는 카본 립 둘 (S.dif 경사 · 아래 끝 bot · 통로 폭 xc)
      { const D = S.dif, zEnd = z0 - 0.06, bot = D.bot || (() => 0.166), xs = D.ext || [-0.46, -0.155, 0.155, 0.46];
        for (const x of xs) {
          const top = []; for (let i = 0; i <= 5; i++) { const z = lerp(-2.0, D.zB, i / 5); top.push([z, D.ramp(z) + 0.002]); }
          o.matte.add(V.aurShape([...top, [zEnd, D.yB + 0.01], [zEnd + 0.045, bot(D.zB) + 0.008], [D.zB + 0.05, bot(D.zB + 0.05)], [-2.0, bot(-2.0)]], 0.012, 'zy', 0.003), mtx(x - 0.006, 0, 0), CB);
        }
        if (D.xc) for (const sx of [1, -1]) o.matte.add(V.aurShape([[D.xc + 0.012, D.zB + 0.004], [D.xw - 0.004, D.zB + 0.004], [D.xw - 0.03, zEnd], [D.xc + 0.03, zEnd]].map(([x, z]) => [sx * x, z]), 0.006, 'xz', 0.002), mtx(0, D.yB - 0.004, 0), CB); }
      // 덕테일 립: 갑판 끝(날카로운 꼬리 끝 위 · 꼬리 z0)에서 2.4 cm 치켜 오르는 얇은 카본 쐐기 (블레이드 하우징 위 · 닫힌 단면 · 양 끝 마개)
      { const sec = (x) => { const b = B.topR(z0, x), q = z0 + 0.085; return [[q, b + 0.0015], [q - 0.045, b + 0.009], [q - 0.08, b + 0.024], [q - 0.087, b + 0.022], [q - 0.082, b - 0.012], [q - 0.045, b - 0.004], [q, b - 0.003]]; }, P = [];
        for (let j = 0; j <= 8; j++) { const x = lerp(-0.3, 0.3, j / 8); P.push(sec(x).map(([z, y]) => [x, y, z])); }
        V.grid(P, null, true, () => [o.matte, CB], () => [0, 1, 0]);   // 기준점(단면 1번)이 윗면
        for (const x of [-0.3, 0.3]) o.matte.add(V.aurShape(sec(x), 0.004, 'zy', 0.001), mtx(x - 0.002, 0, 0), CB); }
      // 샤크 핀: 엔진 유리 뒤 등뼈 (갑판 가운데 · 덕테일로 이어짐 · 쉬는 날개 아래 약 7 cm · 브레이크로 기운 날개 아래도 여유)
      { const base = [], tp = []; for (let i = 0; i <= 8; i++) { const z = lerp(-2.16, z0 + 0.07, i / 8), r = B.topR(z, 0); base.push([z, r - 0.006]); tp.push([z, r + (i < 6 ? 0.006 + 0.044 * Math.pow(i / 6, 0.8) : 0.05 - 0.036 * ((i - 6) / 2))]); }
        o.matte.add(V.aurShape([...base, ...tp.reverse()], 0.01, 'zy', 0.003), mtx(-0.005, 0, 0), CB); }
      // 액티브 윙 2단 (피벗 국소 좌표): 위 플랩 · 큰 카본 엔드플레이트 · 플랩 금 거니 · 받침 둘
      //  (v41.x 후면 개편: 날개 시위 0.44 → 0.42 · 뒷전 국소 z −0.55 → −0.50 — 플랩 · 엔드플레이트 · 받침을 뒷전 따라 dz 만큼 옮김)
      const w = { metal: new VB(), matte: new VB(), chrome: new VB(), gloss: new VB() }, F0 = wing.FOIL, yTE = wing.yTE, yHi = Math.max(...F0.map((p) => p[1])), yLo = Math.min(...F0.map((p) => p[1])), dz = (wing.zTE ?? -0.55) + 0.55;
      const FL = V.aurAirfoil(0.15, 0.1, 0.06).map(([z, y]) => [z - 0.58 + dz, y + yTE + 0.035 + (0.075 - z) * 0.45]), fTE = FL[18], SP = wing.span || 0.68, X3 = (wing.epX || 0.708) + 0.008;
      //  날개 끝 휨 (v41.3 새 날개: 끝으로 갈수록 3.5 cm 뒤 · 1.2 cm 아래 — 예전 곧은 날개는 0)
      const bz = wing.wSec ? -0.035 : 0, by = wing.wSec ? -0.012 : 0, bend = (x) => (x / SP) ** 2, xs = Array.from({ length: 13 }, (_, i) => lerp(-SP, SP, i / 12));
      V.grid(xs.map((x) => FL.map(([z, y]) => [x, y + by * bend(x), z + bz * bend(x)])), null, true, () => [w.matte, CB], () => [0, 1, 0]);
      for (const sx of [1, -1]) w.matte.add(V.aurShape(FL.map(([z, y]) => [z + bz, y + by]), 0.004, 'zy', 0.001), mtx(sx > 0 ? SP - 0.004 : -SP, 0, 0), CB);
      S.sweep(w.chrome, xs.map((x) => [x, fTE[1] + 0.007 + by * bend(x), fTE[0] - 0.001 + bz * bend(x)]), [0.0085, 0.005], CH, 4, { up: [0, 1, 0] });
      const EP3 = [[-0.06, yLo - 0.05], [-0.06, yHi + 0.025], [-0.3, yHi + 0.05], [-0.62, fTE[1] + 0.05], [-0.69, fTE[1] + 0.035], [-0.7, fTE[1] - 0.03], [-0.6, yLo - 0.07], [-0.3, yLo - 0.075]].map(([z, y], i) => [(i < 2 ? z + dz * 0.4 : z + dz) + bz, y + by]);
      for (const s of [1, -1]) w.matte.add(V.aurShape(EP3, 0.012, 'zy', 0.004), mtx(s > 0 ? X3 : -X3 - 0.012, 0, 0), CB);
      for (const x of [-0.4, 0.4]) w.matte.add(V.aurShape([[-0.48 + dz, yTE + 0.01], [-0.56 + dz, yTE - 0.012], [-0.62 + dz, FL[9][1] - 0.012], [-0.55 + dz, FL[0][1] + 0.01]], 0.008, 'zy', 0.002), mtx(x - 0.004, 0, 0), CB);
      S.EP3 = EP3; S.EP3X = X3; o.wing = w;
      return o;
    },
    // L4 ENERGY AWAKENING (빛 부품 — 밝기는 anim)
    4(S) {
      const { B, sideP, INTO, z0, LN } = S, V = K.vs, o = vbs([], ['ug', 'exh', 'v0', 'v1', 'v2', 'v3', 'v4', 'v5']);
      const UG = 0xffdcae;
      for (const s of [1, -1]) {
        V.curve(o.efx.ug, [0.88, 0.45, 0, -0.45, -0.88].map((z) => [s * (B.sideX(z, 0.24) - 0.01), 0.116, z]), 0.007, UG, 5);
        // 에너지 라인: 어깨 라인(L1 금 선) 바로 밑을 여섯 마디 (앞 → 뒤)
        const sh = shoulder(S, s, 0.042, 0.006);
        for (let j = 0; j < 6; j++) { const a = Math.floor(j * (sh.length - 1) / 6), b = Math.floor((j + 1) * (sh.length - 1) / 6); if (b > a) V.curve(o.efx['v' + j], sh.slice(a, b + 1), 0.0034, LN, 4); }
        // 물방울 흡입구 바깥 가장자리를 따라 흐르는 선 (v3 마디와 함께 · 금 테 바깥)
        const P = []; for (let i = 0; i < INTO.length; i += 2) { const a = INTO[Math.max(0, i - 1)], b = INTO[Math.min(INTO.length - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, z = INTO[i][0] + dy / l * 0.02, y = INTO[i][1] - dz / l * 0.02; P.push(sideP(s, z, y, 0.006).p); }
        V.curve(o.efx.v3, P, 0.0038, LN, 4);
      }
      V.curve(o.efx.ug, [-0.6, 0, 0.6].map((x) => [x, 0.112, 2.0]), 0.007, UG, 5); V.curve(o.efx.ug, [-0.55, 0, 0.55].map((x) => [x, 0.158, -1.86]), 0.007, UG, 5);
      // 배기구 발광: 타원 배기 둘 안쪽 (금 베젤 안 어두운 판 바로 앞 · 안쪽 관 벽 안) + 빛 테
      { const E = S.exh || { xs: [-0.122, 0.122], y: 0.695, z: z0 - 0.012 };   // v41.x: 배기 둘이 오목한 뒤판 금 베젤 안 (S.exh 중심 · 축 −z)
        for (const x of E.xs) {
          const d = new THREE.CircleGeometry(1, 20); d.rotateY(Math.PI); o.efx.exh.add(d, mtx(x, E.y, E.z - 0.023, 0, 0, 0, 0.057, 0.0345, 1), 0xffb050);
          const t = new THREE.TorusGeometry(0.057, 0.0032, 4, 22); t.scale(1, 0.6, 1); o.efx.exh.add(t, mtx(x, E.y, E.z - 0.032), 0xffd090);
        } }
      return o;
    },
    // L5 ABSOLUTE FORM
    5(S) {
      const { B, HL, FR, CIp, rearLoop, wing, EMB, RED, LN, WR, WW } = S, { CH, CB } = C(S), V = K.vs, o = vbs([], ['nose', 'rear5', 'crest']);
      // 카본 센터 밴드: 보닛(루버 배출구 앞 · 뒤 — 배출구는 그대로) · 엔진 유리 뒤 갑판 + 금 핀스트라이프 · 가운데 금 선
      topPanel(o.matte, B, -0.12, 0.12, 1.0, 1.62, 0.0036, CB, 4, 10); topPanel(o.matte, B, -0.12, 0.12, 2.15, 2.38, 0.0036, CB, 4, 6);
      topPanel(o.matte, B, -0.11, 0.11, -2.075, S.z0 + 0.085, 0.0036, CB, 4, 6);
      for (const s of [1, -1]) {
        V.curve(o.chrome, [1.0, 1.2, 1.42, 1.62].map((z) => [s * 0.128, B.topR(z, 0.128) + 0.005, z]), 0.0032, CH, 4);
        V.curve(o.chrome, [2.15, 2.27, 2.38].map((z) => [s * 0.128, B.topR(z, 0.128) + 0.005, z]), 0.0032, CH, 4);
        V.curve(o.chrome, [-2.075, -2.195, S.z0 + 0.085].map((z) => [s * 0.118, B.topR(z, 0.118) + 0.005, z]), 0.0032, CH, 4);
        // 옆: 카본 실 위 두 번째 금 선
        V.curve(o.chrome, [0.88, 0.5, 0.1, -0.3, -0.7, -0.88].map((z) => S.sideP(s, z, 0.322, 0.004).p), 0.0028, CH, 4);
      }
      // 엔진 덮개 크레스트: 날개 달린 셰브론(금) + 빛나는 다이아 (유리 배출 틈 뒤 · 샤크 핀 앞)
      { const z = -2.085, y = B.topR(z, 0) + 0.0042, W = [[0, 0.052], [0.022, 0.015], [0.09, 0.0], [0.068, -0.012], [0.02, -0.004], [0, 0.021]];
        o.chrome.add(V.aurShape([...W, ...W.slice(1, -1).reverse().map(([x, q]) => [-x, q])].map(([x, q]) => [x, -q + z]), 0.004, 'xz', 0.0012), mtx(0, y, 0), CH);
        o.efx.crest.add(V.aurShape([[0, 0.038], [0.012, 0.023], [0, 0.027], [-0.012, 0.023]].map(([x, q]) => [x, -q + z]), 0.002, 'xz', 0), mtx(0, y + 0.005, 0), EMB); }
      // 노즈 라이트 바: 두 헤드라이트 안쪽 끝을 잇는 가는 빛 (노즈 크레스트 위)
      { const NB = Array.from({ length: 9 }, (_, k) => [lerp(-0.43, 0.43, k / 8), -0.098]); V.aurStrip(o.gloss, HL, NB, 0.019, 0.0035, 0x0b0c0f, 24); V.aurStrip(o.efx.nose, HL, NB, 0.0085, 0.0055, 0xffe6b8, 24); }   // 어두운 받침 위 샴페인 빛
      // 샴페인 인테이크 프레임 (가운데 흡입구 금 테 바깥) · 스플리터 금 날 (L3 연장 앞 끝)
      V.aurRim(o.chrome, FR, CIp, [[0.024, -0.002], [0.026, 0.006], [0.033, 0.004]], CH);
      if (S.splF) V.curve(o.chrome, S.splF, 0.0035, CH, 4);
      // 하단 테일 블레이드: 오목한 뒤판 바깥 헌치 끝(U 테 · 입구 금 비드 바로 바깥)에서 모서리를 돌아 옆으로
      { const x0 = (S.XO || 0.29) + 0.02, R = [[x0, 0.566, S.z0 - 0.004], ...rearLoop(0.566, S.z0 + 0.07, 0.004, 11, x0 + 0.01).map((q) => q.p)]; if (R.length > 1) for (const s of [1, -1]) V.curve(o.efx.rear5, R.map(([x, y, z]) => [s * x, y, z]), 0.0065, RED, 4); }
      // 윙 마감: 샴페인 리딩 엣지 · L3 엔드플레이트 윗 가장자리 LED
      const w = { metal: new VB(), matte: new VB(), chrome: new VB(), gloss: new VB(), efx: { wled: new VB() } }, LE = wing.FOIL[0];
      if (wing.wSec) S.sweep(w.chrome, Array.from({ length: 13 }, (_, i) => { const p = wing.wSec(lerp(-wing.span, wing.span, i / 12), 0); return [p[0], p[1], p[2] + 0.002]; }), 0.0048, CH, 5); else V.curve(w.chrome, [[-0.68, LE[1], LE[0] + 0.002], [0.68, LE[1], LE[0] + 0.002]], 0.0048, CH, 5);
      const E = S.EP3 || [[-0.06, 0.13], [-0.3, 0.155], [-0.62, 0.15]], XE = (S.EP3X || 0.716) + 0.0145;
      for (const s of [1, -1]) V.curve(w.efx.wled, [E[1], E[2], E[3]].map(([z, y]) => [s * XE, y - 0.006, z]), 0.0042, LN, 4);
      o.wing = w;
      //  v41.3: Y 살 5 + 쌍살 5 를 엇갈린 금 단조 휠 · 카본 옆벽 · 카본 허브 (예전 비틀린 날 rimAbsolute 대신)
      o.rim = S.forgedRim ? S.forgedRim({ Y: 5, twin: 5, face: CH, side: 0x15161a, lip: CH, hub: 0x15161a, nut: CH, cap: 0x15161a, bolts: 5 }) : rimAbsolute(WR, WW, CH);
      return o;
    },
  };
  // 거리 단계(LOD): 실루엣을 바꾸는 L3 카본 에어로 · L3 윙 · 테일 LED(tl) · 바꾼 헤드램프(fx)만 멀리서도 그림 — 나머지 잔 장식 · 빛 · 휠은 멀리서 숨김
  //  (원래 휠처럼 rim lo = 0: 멀리선 타이어 간략 원판만 · instance 가 evo 뒤에 lo 목록을 모음)
  function lodTag(L, g) {
    for (const k of KEYS) if (g[k] && !(L === 3 && k === 'matte')) g[k].userData.lo = 0;
    if (g.efx) for (const k in g.efx) if (!/^tl/.test(k)) g.efx[k].userData.lo = 0;
    if (g.wing) { if (L !== 3) for (const k of KEYS) if (g.wing[k]) g.wing[k].userData.lo = 0; if (g.wing.efx) for (const k in g.wing.efx) g.wing.efx[k].userData.lo = 0; }
    if (g.rim) g.rim.userData.lo = 0; if (g.embW) g.embW.userData.lo = 0;
    return g;
  }
  function group(id, S, L) { const k = id + '|' + L; return CACHE[k] || (CACHE[k] = lodTag(L, bake(BUILD[L](S)))); }

  // ---------- 인스턴스에 붙이기 (VehModels.instance → evo) ----------
  function apply(P, G, lv) {
    const S = G.raw.surf; if (!S) return;
    const M = VehModels.mats(), ev = P.evo = { lv, groups: {}, fx: {}, kind: 'aurelion', snd: lv >= 5 ? 'aurelion5' : lv >= 4 ? 'aurelion4' : null, anim };
    const reg = (L, m) => { (ev.groups[L] = ev.groups[L] || []).push(m); P.meshes.push(m); };
    const add = (parent, geo, mat, shadow, L) => { const m = new THREE.Mesh(geo, mat); m.castShadow = !!shadow; parent.add(m); reg(L, m); return m; };
    const glow = (parent, geo, L) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.fx = true; parent.add(m); reg(L, m); return m; };
    for (let L = 1; L <= Math.min(5, lv); L++) {
      const g = group(P.skin, S, L);
      for (const k of KEYS) if (g[k]) add(P.body, g[k], M[k], true, L);
      if (g.fx) for (const k in g.fx) { const old = P.fx && P.fx[k]; if (old) { old.visible = false; old.userData.evoOff = true; } const m = glow(P.body, g.fx[k], L); P.fx[k] = m; }
      if (g.efx) for (const k in g.efx) { const m = glow(P.body, g.efx[k], L); m.material.color.setScalar(0.12); ev.fx[k] = m; }
      if (g.wing && P.mov && P.mov.wing) { for (const k of KEYS) if (g.wing[k]) add(P.mov.wing, g.wing[k], M[k], true, L); if (g.wing.efx) for (const k in g.wing.efx) { const m = glow(P.mov.wing, g.wing.efx[k], L); m.material.color.setScalar(0.12); ev.fx[k] = m; } }
    }
    // 휠: L1~4 멀티 스포크 · L5 앱솔루트 (지오메트리만 바꿈 — 바퀴 회전·조향은 그대로 · 원래처럼 먼 거리에선 숨김) · L2~ 엠블럼 빛
    const rim = (lv >= 5 ? group(P.skin, S, 5) : group(P.skin, S, 1)).rim;
    const ew = lv >= 2 ? group(P.skin, S, 2).embW : null;
    P.wheels.forEach((w, i) => {
      const r = w.children.find((c) => c.isMesh && c.material === M.chrome); if (r && rim) r.geometry = rim;
      if (ew) { const m = new THREE.Mesh(ew, new THREE.MeshBasicMaterial({ vertexColors: true })); m.userData.fx = true; w.add(m); P.meshes.push(m); ev.fx['embW' + i] = m; (ev.groups[2] = ev.groups[2] || []).push(m); }
    });
    // L5 앱솔루트 플래티넘: 차체(body 키)를 VehPaint 가 플래티넘으로 (기본 색을 고른 경우)
    if (lv >= 5) P.plat = true;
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
          _p.set(rear ? s * (0.5 + Math.random() * 0.4) : s * 1.0, rear ? 0.6 + Math.random() * 0.24 : 0.66, rear ? -2.30 - Math.random() * 0.12 : lerp(-1.8, 1.6, Math.random()));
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
