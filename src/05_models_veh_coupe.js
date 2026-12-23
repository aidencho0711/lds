// ============================================================
// 05_models_veh_coupe.js — v42.1 새 차종 「2인승 세단」 기본 모델 · Coupe2Kit (자체 디자인 — 실제 회사 이름 · 배지 · 모양은 쓰지 않음)
//  · 앞 엔진 2인승 스포츠 쿠페: 앞바퀴 뒤까지 긴 보닛(가운데 파워 돔 · 양옆 배출구) · 뒷바퀴 앞으로 물러앉은 실내 · 길게 누운 앞유리
//    → 꼬리까지 한 번에 흘러내리는 패스트백 지붕과 짧게 치켜 올린 덕테일 · 뒷바퀴 위로 부푼 넓은 엉덩이 · 앞바퀴 뒤 옆 아가미(배출구 셋)
//  · 앞: 펜더 끝을 감싸는 가는 칼날 헤드램프(프로젝터 둘 · LED 눈썹 · 투명 덮개) · 가운데 넓은 타원 입(도장 가로 날) · 양옆 작은 흡입구 · 검은 스플리터
//  · 뒤: 덕테일 밑 전폭 빛 띠 + 양 끝 세로 후미등 · 번호판 · 검은 디퓨저(지느러미 넷) 속 가운데 배기 둘 · 짙은 청록 메탈릭 · 10 살 은색 휠
//  · 실내(유리 너머로 보임): CoupeKit.cockpit 을 낮추고 뒤로 물려 씀 — 코냑 가죽 버킷 둘 · 대시 · 콘솔 · 핸들 (뒷좌석 없음)
//  · 차체 · 그린하우스 · 바퀴 · 실내 도구는 CoupeKit(05_models_vskin_coupe.js) · 조형 도구는 VehModels.kit.vs — 둘 다 뒤 파일이라 지을 때(build) 찾음
//  · 좌석 [±0.4, 0.35, −0.6] · 핸들 고리(04_motion.js WHEEL.coupe) · 바퀴 [±0.8, 0.34, ±1.33] · wr 0.34 — 물리 · 충돌은 08_vehicle.js VEH_TYPES.coupe · 08_vehicle_phys.js VPH.coupe
//  · 재질 여섯(광택 · 무광 · 유리 · 전조등 · 후미등 · 크롬) + 바퀴 4 × (타이어 · 휠) · 거리 단계(LOD): 같은 로프트를 성기게 · 실내 생략 · 바퀴는 원기둥
// ============================================================
const Coupe2Kit = (() => {
  const DY = -0.11, DZ = -0.3;   // CoupeKit.cockpit(세단 자리: 엉덩이 y 0.46 · z −0.3 · 핸들 [0.4, 0.98, 0.42]) 을 옮기는 양 → 엉덩이 y 0.35 · z −0.6 · 핸들 [0.4, 0.87, 0.12]
  const WR = 0.34, WW = 0.27, WX = 0.8, ZF = 1.33, ZR = -1.33, ZW = 0.72;   // ZW: 앞유리 밑(카울) z
  const SEAT = [0.4, 0.35, -0.6], WHL = [0.4, 0.98 + DY, 0.42 + DZ, -0.45, 0.17];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  function build() {
    const CK = CoupeKit, K = VehModels.kit, { VB, mtx, tube } = K, { curve, aurShape, aurProj, aurN, aurPatch, aurRim, aurFin, aurStrip, mixHex } = K.vs;
    const P = 0x06282e, BK = 0x0d0e10, DK = 0x070708, TR = 0x16171a, CB = 0x141517, EB = 0x111214, GL = 0x7d909f;
    const gloss = new VB(), matte = new VB(), sglass = new VB(), lamp = new VB(), tail = new VB(), chrome = new VB();
    const lo = { gloss: new VB(), matte: new VB(), sglass: new VB(), lamp: new VB(), tail: new VB() };
    const wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    const arch = (z) => ({ z, y: WR, R: WR + 0.05, inx: WX - WW / 2 - 0.04, lip: 0.12, flare: 0.012 });
    const both = (fn) => { fn(1); fn(-1); };
    // ---------- 차체: 긴 보닛 · 낮은 허리 · 넓은 뒤 엉덩이 · 덕테일 ----------
    //  보닛 가운데 파워 돔 (윗면 높이에 더함 — 카울 앞에서 솟아 코 앞에서 잦아듦)
    const dome = (z, ax) => { const t = clamp(1 - ax / 0.3, 0, 1), s = clamp((z - 0.85) / 0.3, 0, 1) * clamp((2.08 - z) / 0.3, 0, 1); return 0.03 * s * s * (3 - 2 * s) * t * t * (3 - 2 * t); };
    const WB = [[-2.06, 0.56], [-1.75, 0.66], [-1.3, 0.72], [-0.9, 0.752], [-0.3, 0.765], [0.3, 0.763], [ZW, 0.74]];
    const B = CK.Body({ z0: -2.22, z1: 2.28, dome,
      hw: [[-2.22, 0.78], [-2.17, 0.86], [-2.05, 0.915], [-1.75, 0.948], [-1.33, 0.96], [-0.95, 0.935], [-0.5, 0.905], [0.2, 0.9], [0.8, 0.908], [1.33, 0.93], [1.75, 0.915], [2.0, 0.875], [2.17, 0.8], [2.28, 0.62]],
      y0: [[-2.22, 0.3], [-2.14, 0.22], [-1.95, 0.165], [-1.6, 0.145], [1.7, 0.14], [2.05, 0.15], [2.2, 0.18], [2.28, 0.23]],
      yr: [[-2.22, 0.36], [-2.1, 0.28], [-1.85, 0.24], [-1.5, 0.225], [1.6, 0.22], [2.0, 0.235], [2.2, 0.26], [2.28, 0.28]],
      ri: [[-2.22, 0.03], [-2.0, 0.05], [-1.6, 0.065], [1.6, 0.065], [2.1, 0.05], [2.28, 0.03]],
      yk: [[-2.22, 0.66], [-1.75, 0.67], [-1.33, 0.655], [-0.8, 0.6], [0, 0.575], [0.8, 0.585], [1.33, 0.605], [1.9, 0.59], [2.15, 0.54], [2.28, 0.48]],
      yS: [[-2.22, 0.915], [-2.15, 0.935], [-2.0, 0.93], [-1.7, 0.915], [-1.4, 0.895], [-1.05, 0.862], [-0.6, 0.842], [0, 0.832], [0.6, 0.83], [1.0, 0.826], [1.33, 0.82], [1.7, 0.795], [1.95, 0.755], [2.12, 0.69], [2.22, 0.62], [2.28, 0.55]],
      si: [[-2.22, 0.07], [-2.0, 0.11], [-1.6, 0.15], [-1.2, 0.14], [-0.7, 0.1], [0.4, 0.09], [1.0, 0.1], [1.33, 0.12], [1.9, 0.13], [2.28, 0.1]],
      yT: [[-2.22, 0.93], [-2.15, 0.948], [-2.0, 0.935], [-1.7, 0.9], [-1.35, 0.865], [-1.0, 0.84], [0.85, 0.81], [1.1, 0.8], [1.5, 0.778], [1.85, 0.742], [2.05, 0.7], [2.2, 0.64], [2.28, 0.57]],
      cr: [[-2.1, 0], [-1.7, 0.012], [-1.33, 0.016], [-0.95, 0], [0.9, 0], [1.33, 0.016], [1.85, 0.01], [2.2, 0]],
      wheels: [arch(ZF), arch(ZR)], tub: { z0: -1.3, z1: ZW, fl: 0.16, wb: WB } });
    const F = B.F, inSk = (z) => z < 0.7 && z > -0.86;
    // 차체 색: 바닥 · 우물 = 검정 · 문 아래 스커트 = 카본 · 욕조(문 윗턱 = 도장, 도어 트림 · 바닥 = 실내색) · 패스트백 유리 아래 짐칸 = 어둡게
    const bodyCol = (r0, r1, j, m) => {
      if (j < 4) return DK;
      if (r0.z === r1.z) return r0.tub !== r1.tub ? TR : DK;
      if (j === 4 && inSk(m[2])) return CB;
      if (j <= 5 && (m[2] > 2.12 || m[2] < -2.1)) return BK;
      if (r0.tub && r1.tub && j >= 14) return j >= 18 ? 0x2a1d15 : 0x3a2a20;
      if (j >= 13 && m[2] > -2.04 && m[2] < -1.3 && Math.abs(m[0]) < 0.6) return EB;
      return P;
    };
    const pick = (V) => (r0, r1, j, m) => { const c = bodyCol(r0, r1, j, m); return c === P ? c : [V, c]; };
    B.loft(gloss, 0.09, pick(matte), null, () => P);
    B.loft(lo.gloss, 0.2, pick(lo.matte), [0, 1, 4, 6, 7, 9, 11, 12, 13, 14, 15, 17, 18, 19, 20], () => P);
    // ---------- 그린하우스: 길게 누운 앞유리 → 헬멧 위 1~2 cm 지붕 → 꼬리까지 흘러내리는 패스트백 ----------
    //  칸: 0 덕테일 윗면(도장) · 1 패스트백 유리(옆은 도장 세일) · 2 C 필러(도장) · 3 쿼터 유리 · 4 B 필러(검정) · 5 문 유리 · 6 앞유리 + 옆 유리 · 7 앞유리 + 미러 삼각(검정)
    const Cb = CK.Cabin(B, { z0: -2.06, z1: ZW, ce: 0.05, bulge: 0.016, wb: WB,
      R: [[-2.06, 0.955], [-1.9, 1.02], [-1.65, 1.11], [-1.4, 1.19], [-1.15, 1.26], [-0.9, 1.31], [-0.65, 1.334], [-0.4, 1.338], [-0.15, 1.324], [0.04, 1.296], [0.2, 1.215], [0.38, 1.1], [0.55, 0.98], [ZW, 0.85]],
      xe: [[-2.06, 0.46], [-1.6, 0.54], [-1.1, 0.59], [-0.5, 0.61], [0.04, 0.6], [0.4, 0.63], [ZW, 0.69]],
      keys: [{ zb: -2.06, ze: -2.06 }, { zb: -1.9, ze: -1.9, n: 2 }, { zb: -1.42, ze: -1.28, n: 6 }, { zb: -1.2, ze: -1.02, n: 2 }, { zb: -1.0, ze: -0.86, n: 2 }, { zb: -0.97, ze: -0.82, n: 1 },
        { zb: 0.06, ze: 0.04, n: 8 }, { zb: 0.46, ze: 0.46, n: 5 }, { zb: ZW, ze: ZW, n: 3 }] });
    const cabZone = (V) => (seg, j) => {
      if (j < 6) { if (seg <= 2) return P; if (j === 0 || j === 5) return [V.matte, BK]; if (seg === 3 || seg === 5 || seg === 6) return [V.sglass, GL]; return [V.matte, BK]; }
      if (j === 6) return P;
      if (seg === 1 || seg >= 6) return [V.sglass, GL];
      return P;
    };
    const cab = Cb.build(gloss, 1, false, cabZone({ matte, sglass })), cabL = Cb.build(lo.gloss, 0.4, true, cabZone({ matte: lo.matte, sglass: lo.sglass }));
    // 패스트백 유리 아래 옆벽 (지붕 레일 안쪽 → 짐칸 바닥) · 덕테일 덮개 뒤 마개 (덮개 → 차체 윗면)
    for (const [c, g, m2, j7] of [[cab, gloss, matte, 7], [cabL, lo.gloss, lo.matte, 5]]) {
      const rows = c.RW.map((r, i) => [r, c.P[i]]).filter(([r], i) => r.seg === 1 || (c.RW[i + 1] && c.RW[i + 1].seg === 1));
      CK.surf(m2, rows.map(([r, p]) => { const q = p[j7], yb = B.topY(r.ze, q[0] - 0.012); return [q, [q[0] - 0.012, Math.min(q[1], yb - 0.01), r.ze]]; }), () => EB, [], [], true);
      const t = c.P[0]; CK.surf(g, t.map((q) => [q, [q[0], Math.min(q[1], B.topY(q[2], q[0]) - 0.004), q[2]]]), () => P, [], [], true);
    }
    // ---------- 표면 도구 · 투영면 ----------
    const TP = (X, Y) => [X, B.topY(Y, X), Y]; TP.ax = [0, 1, 0]; TP.ey = [0, 0, 1];
    const FR = aurProj(B, [0, 0, -1], [0, 1, 0], [0, 0, B.z1], 0.3, 0.9);
    const HL = aurProj(B, nrm([0, -0.3, -0.95]), [0, 0.95, -0.3], [0, 0.62, 2.2], 0.5, 1.3);
    const sideLine = (s, z0, z1, y0, y1, n) => Array.from({ length: n + 1 }, (_, k) => B.meshP(s, lerp(z0, z1, k / n), lerp(y0, y1, k / n), 0.0015));
    // ---------- 패널 틈: 문 앞뒤 · 문 아래 · 긴 보닛(클램셸) · 앞뒤 범퍼 ----------
    const ZD0 = 0.74, ZD1 = -0.88;
    both((s) => {
      CK.ribbon(matte, sideLine(s, ZD0, ZD0, F.yr(ZD0) + 0.02, F.yS(ZD0) - 0.012, 8), 0.004, DK);
      CK.ribbon(matte, sideLine(s, ZD1, ZD1, F.yr(ZD1) + 0.02, F.yS(ZD1) - 0.012, 10), 0.004, DK);
      CK.ribbon(matte, Array.from({ length: 13 }, (_, k) => { const z = lerp(ZD0, ZD1, k / 12); return B.meshP(s, z, F.yr(z) + 0.022, 0.0015); }), 0.004, DK);
      CK.ribbon(matte, sideLine(s, 2.16, 2.04, F.yS(2.16) - 0.03, F.yr(2.04) + 0.012, 9), 0.004, DK);
      CK.ribbon(matte, sideLine(s, -2.06, -1.97, F.yS(-2.06) - 0.06, F.yr(-1.97) + 0.012, 7), 0.004, DK);
      CK.ribbon(matte, Array.from({ length: 14 }, (_, k) => { const z = lerp(ZW + 0.06, 2.14, k / 13), x = s * lerp(0.66, 0.5, (k / 13) ** 1.6); return B.topP(z, x, 0.0015); }), 0.004, DK);   // 보닛 옆 (펜더 능선 안쪽)
    });
    CK.ribbon(matte, Array.from({ length: 11 }, (_, k) => { const x = lerp(-0.5, 0.5, k / 10); return B.topP(2.14 + 0.015 * (1 - (x / 0.5) ** 2), x, 0.0015); }), 0.004, DK);
    // ---------- 헤드램프: 펜더 끝을 감싸는 가는 칼날 — 어두운 하우징 · 프로젝터 둘 · LED 눈썹 · 투명 덮개 · 차체색 테 ----------
    const pl = (Q) => { const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); return (u) => { const t = u * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < t) i++; const k = (t - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(Q[i - 1][0], Q[i][0], k), lerp(Q[i - 1][1], Q[i][1], k)]; }; };
    const HI = [[0.36, -0.03], [0.48, -0.035], [0.6, -0.03], [0.7, -0.005], [0.77, 0.05]], HO = [[0.36, 0.0], [0.48, 0.012], [0.6, 0.03], [0.7, 0.06], [0.76, 0.1]];
    const HIe = pl(HI), HOe = pl(HO), HU = (u, v) => { const a = HIe(u), b = HOe(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    const lensU = (f, X, Y, r) => {
      const p = f(X, Y); if (!p) return; const n = aurN(f, X, Y), a = nrm([n[0] * 0.5, n[1] * 0.6, n[2] + 0.8]), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...a)), P0 = new THREE.Vector3(...p);
      const M = (dz) => new THREE.Matrix4().compose(P0.clone().add(new THREE.Vector3(0, 0, dz).applyQuaternion(q)), q, new THREE.Vector3(1, 1, 1));
      matte.add(CK.cylZ(r * 1.15, r * 1.15, 0.022, 14, true), M(0.002), 0x0b0c0e);
      chrome.add(new THREE.RingGeometry(r * 0.8, r * 1.15, 16, 1), M(0.0135), 0xc4cad1);
      lamp.add(new THREE.CircleGeometry(r * 0.8, 16), M(0.011), 0);
    };
    both((s) => {
      const Hs = (u, v) => { const [X, Y] = HU(u, v); return [s * X, Y]; }, M = (Q) => Q.map(([X, Y]) => [s * X, Y]);
      aurPatch(gloss, HL, Hs, 16, 5, 0.002, 0x0b0d10);
      aurPatch(matte, HL, (u, v) => Hs(u * 0.9 + 0.05, 0.15 + v * 0.45), 8, 2, 0.004, 0x1d2024);
      lensU(HL, ...Hs(0.22, 0.45), 0.016); lensU(HL, ...Hs(0.5, 0.5), 0.016);
      aurStrip(lamp, HL, [Hs(0.02, 0.86), Hs(0.35, 0.86), Hs(0.7, 0.84), Hs(0.98, 0.8)], 0.007, 0.012, 0);
      aurPatch(sglass, HL, Hs, 16, 4, 0.014, 0xe6eef4);
      aurRim(gloss, HL, M([...HO, ...HI.slice().reverse()]), [[-0.002, 0.014], [0.004, 0.012], [0.01, 0.005], [0.014, -0.004]], P, undefined, 0.03);
      aurPatch(lo.lamp, HL, Hs, 3, 1, 0.01, 0);
    });
    // ---------- 앞: 넓은 타원 입(검은 그물 · 도장 가로 날) · 양옆 작은 흡입구 · 카본 스플리터 · 보닛 배출구 ----------
    { const XW = 0.46, Y0 = 0.25, Y1 = 0.45, YM = (Y0 + Y1) / 2, dep = 0.02, ov = (u) => { const a = (u * 2 - 1) * Math.PI / 2; return [Math.sin(a) * XW, Math.cos(a)]; };
      const Q = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + i / 16 * Math.PI; Q.push([Math.sin(a) * XW, YM + Math.pow(Math.abs(Math.cos(a)), 0.45) * (Y1 - YM)]); }
      for (let i = 1; i < 16; i++) { const a = Math.PI / 2 - i / 16 * Math.PI; Q.push([Math.sin(a) * XW, YM - Math.pow(Math.abs(Math.cos(a)), 0.45) * (YM - Y0)]); }
      aurPatch(matte, FR, (u, v) => { const [x, c] = ov(u), h = Math.pow(c, 0.45); return [x * 0.995, lerp(YM - h * (YM - Y0), YM + h * (Y1 - YM), v)]; }, 16, 3, 0.002, 0x0a0a0b);
      aurRim(matte, FR, Q, [[-0.002, -0.004], [-0.002, dep], [0.006, dep + 0.004], [0.014, 0]], BK, undefined, 0.05);
      aurFin(gloss, FR, [-XW * 0.86, YM + 0.012], [XW * 0.86, YM + 0.012], dep - 0.002, 0.022, P, 12);   // 도장 가로 날
      for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) aurFin(matte, FR, [x, Y0 + 0.02], [x, Y1 - 0.02], dep - 0.008, 0.004, 0x1a1b1e, 4);
      both((s) => { const A = [[0.6, 0.36], [0.76, 0.38], [0.78, 0.27], [0.62, 0.255]].map(([x, y]) => [s * x, y]);
        aurPatch(matte, FR, (u, v) => [s * lerp(0.62, 0.77, u), lerp(lerp(0.258, 0.272, u), lerp(0.358, 0.378, u), v)], 6, 3, 0.002, 0x0a0a0b);
        aurRim(matte, FR, A, [[-0.002, -0.004], [-0.002, 0.014], [0.008, 0.016], [0.014, 0]], BK, undefined, 0.05); });
      const R = []; for (let i = 0; i <= 6; i++) { const z = 1.95 + (B.z1 - 1.95) * i / 6; R.push([B.sideX(z, 0.22) * 0.985 + 0.012, z]); }
      const xe = R[R.length - 1][0], Fr = []; for (let i = 1; i < 8; i++) { const x = xe - 2 * xe * i / 8; Fr.push([x, B.z1 + 0.03 - 0.022 * (x / xe) ** 2]); }
      matte.add(aurShape([...R, ...Fr, ...R.slice().reverse().map(([x, z]) => [-x, z])], 0.016, 'xz', 0), mtx(0, 0.18, 0), CB);
      lo.matte.add(new THREE.BoxGeometry(0.9, 0.17, 0.02), mtx(0, 0.35, B.endZ(1, 0, 0.35) + 0.005), 0x0a0a0b);
      // 보닛 배출구 둘: 파워 돔 양옆 · 앞유리 쪽으로 좁아지는 사다리꼴 (안쪽 가로 날 넷)
      both((s) => { const V = [[s * 0.33, 1.86], [s * 0.5, 1.82], [s * 0.47, 1.46], [s * 0.34, 1.5]], [va, vb2, vd, vc] = V;
        aurPatch(matte, TP, (u, v) => [lerp(lerp(va[0], vb2[0], u), lerp(vc[0], vd[0], u), v), lerp(lerp(va[1], vb2[1], u), lerp(vc[1], vd[1], u), v)], 6, 6, 0.0015, 0x0b0b0c);
        aurRim(gloss, TP, V, [[-0.003, -0.004], [-0.003, 0.006], [0.004, 0.009], [0.012, 0.004], [0.018, -0.004]], P, undefined, 0.05);
        for (const v of [0.2, 0.4, 0.6, 0.8]) aurFin(gloss, TP, [lerp(va[0], vc[0], v) + s * 0.004, lerp(va[1], vc[1], v)], [lerp(vb2[0], vd[0], v) - s * 0.004, lerp(vb2[1], vd[1], v)], 0.008, 0.012, P, 5); }); }
    // ---------- 옆: 앞바퀴 뒤 아가미 셋 · 문 손잡이 · 사이드미러 · 주유구 · 스커트 몰딩 ----------
    both((s) => {
      for (let k = 0; k < 3; k++) {
        const z = 0.8 + k * 0.05, y = 0.5 + k * 0.012, hp = B.sideP(s, z, y, 0.001), ry = s * Math.atan2(-hp.n[2], Math.abs(hp.n[0]));
        matte.add(new THREE.BoxGeometry(0.008, 0.11, 0.022), mtx(hp.p[0], hp.p[1], hp.p[2], -0.32, ry, 0), 0x0a0a0b);
        gloss.add(new THREE.BoxGeometry(0.012, 0.11, 0.012), mtx(hp.p[0] + s * 0.003, hp.p[1] + 0.003, hp.p[2] - 0.019, -0.32, ry, 0), P);
      }
      const hp = B.meshP(s, -0.62, F.yk(-0.62) + 0.06, 0.002), ry = s * Math.atan2(-hp.n[2], Math.abs(hp.n[0]));
      matte.add(new THREE.BoxGeometry(0.006, 0.028, 0.14), mtx(hp.p[0], hp.p[1], hp.p[2], 0, ry, 0), 0x0b0c0d);
      chrome.add(new THREE.BoxGeometry(0.01, 0.012, 0.12), mtx(hp.p[0] + s * 0.004, hp.p[1], hp.p[2], 0, ry, 0), 0xc9ced3);
      CK.mirrorGT(gloss, matte, chrome, B, s, 0.6, P);
      curve(matte, [0.66, 0.3, -0.2, -0.82].map((z) => B.sideP(s, z, F.yr(z) - 0.012, 0.012).p), 0.01, CB);
    });
    { const zf = -1.7, yf = F.yS(zf) - 0.06, xf = B.sideX(zf, yf); matte.add(new THREE.RingGeometry(0.044, 0.05, 16, 1).rotateY(-Math.PI / 2), mtx(-xf - 0.003, yf, zf), DK); }
    // ---------- 뒤: 덕테일 밑 전폭 빛 띠 · 양 끝 세로 후미등 · 번호판 · 검은 디퓨저와 지느러미 · 가운데 배기 둘 ----------
    const zt = B.z0;
    gloss.box(-0.72, 0.818, zt - 0.009, 0.72, 0.866, zt - 0.003, 0x0d0e11);
    for (const V of [tail, lo.tail]) V.box(-0.64, 0.836, zt - 0.014, 0.64, 0.846, zt - 0.007, 0);
    both((s) => {
      gloss.box(s * 0.64, 0.66, zt - 0.01, s * 0.755, 0.866, zt - 0.003, 0x0d0e11);
      for (const V of [tail, lo.tail]) V.box(s * 0.665, 0.69, zt - 0.015, s * 0.735, 0.85, zt - 0.007, 0);
      chrome.box(s * 0.52, 0.78, zt - 0.008, s * 0.6, 0.798, zt - 0.002, 0xdfe3e7);   // 후진등
    });
    matte.box(-0.26, 0.56, zt - 0.006, 0.26, 0.675, zt, 0x101113); gloss.box(-0.245, 0.57, zt - 0.009, 0.245, 0.665, zt - 0.005, 0xe2dfd2);
    matte.box(-0.78, F.y0(zt) - 0.005, zt - 0.012, 0.78, 0.5, zt - 0.004, 0x0d0e10);
    for (const x of [-0.58, -0.36, 0.36, 0.58]) { const top = [], bot = []; for (let i = 0; i <= 4; i++) { const z = lerp(-1.9, zt - 0.01, i / 4), y = F.y0(z) - 0.002; top.push([z, y]); bot.unshift([z, Math.max(y - 0.03, Math.min(y - 0.008, 0.16 + 0.08 * i / 4))]); } matte.add(aurShape([...top, ...bot], 0.012, 'zy', 0), mtx(x - 0.006, 0, 0), CB); }   // 디퓨저 지느러미 (꼬리에서 치켜 오른 바닥 밑 · 3 cm 까지)
    for (const x of [-0.13, 0.13]) {
      chrome.add(CK.cylZ(0.05, 0.05, 0.06, 14, true), mtx(x, 0.4, zt - 0.025), 0xc8ccd1);
      chrome.add(new THREE.RingGeometry(0.04, 0.05, 14, 1).rotateY(Math.PI), mtx(x, 0.4, zt - 0.055), 0xc8ccd1);
      matte.add(new THREE.CircleGeometry(0.041, 12).rotateY(Math.PI), mtx(x, 0.4, zt - 0.035), 0x050505);
    }
    lo.matte.box(-0.78, 0.3, zt - 0.012, 0.78, 0.5, zt - 0.004, 0x0d0e10);
    // ---------- 실내: CoupeKit.cockpit 을 낮추고 뒤로 물려 matte 에 (뒷좌석 없음 · 코냑 가죽) ----------
    { const t = new VB(); CK.cockpit(t, { dash: 0x18191c, trim: 0x1d1e22, seat: 0x5a3a26, ins: 0x2e2019, accent: 0xc9ced3, fl: 0.26, dw: 0.7, zr: null, seatH: 1.18 });
      for (let i = 0; i < t.p.length; i += 3) { matte.p.push(t.p[i], t.p[i + 1] + DY, t.p[i + 2] + DZ); matte.n.push(t.n[i], t.n[i + 1], t.n[i + 2]); matte.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); } }
    // ---------- 바퀴: 10 살 은색 휠 · 어두운 캘리퍼 ----------
    const ri = WR * 0.72, RIMC = 0xc3c7cc;
    const wheel = CK.tyre(WR, WW, ri), rim = CK.rimGeo(WR, WW, ri, { n: 10, c: RIMC, lip: 0xdfe3e7, hub: 0x8d9299, cap: 0x1a1b1d, dish: 0.035, wa: 0.024, wb: 0.016 });
    wheel.userData.lo = CK.tyreLo(WR, WW, ri, 0x8a8e94); rim.userData.lo = 0;
    CK.calipers(gloss, wheels, WW, WR, 0x3a3c40);
    gloss.lo = lo.gloss; matte.lo = lo.matte; sglass.lo = lo.sglass; lamp.lo = lo.lamp; tail.lo = lo.tail; chrome.lo = false;
    return { gloss, matte, sglass, lamp, tail, chrome, wheel, rim, rimMat: 'metal', wheels, wr: WR };
  }
  VehModels.addType('coupe', build);
  return { build, SEAT, WHL };
})();
