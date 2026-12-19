// ============================================================
// 05_models_vskin_bike.js — 초대규모 2부 새 탈것: 자전거 (기본 시티 바이크 + 스킨 10종 — 픽시 · 로드 · 산악)
//  · 실제 자전거의 기하(바퀴 축 · 크랭크 축(BB) · 헤드 각 · 시트 각 · 포크 길이 · 오프셋)로 프레임을 짓는다 → 종류마다 비율이 맞고,
//    탄 사람 자세(04_motion_bike.js)가 rig 점(안장 · 손잡이 · 크랭크 축 · 조향축)을 그대로 씀
//  · 좌표: +z 앞 · +x 왼쪽 · y 위 · 원점은 자전거 가운데 땅 · 바퀴 축 높이 0.345 (08_vehicle_phys.js VPH.bike.wr)
//  · 움직이는 부품: 앞 뭉치(포크 · 핸들 · 앞바퀴 — 헤드튜브 축으로 돎) · 크랭크(체인링 · 크랭크 팔 · 페달) · 킥스탠드 · 바퀴 둘
//  · 드로우콜: 몸체 3 + 앞 뭉치 3 + 바퀴 4 + 크랭크 1 + 킥스탠드 1 · 멀리서는 간략 모양(vb.lo — 작은 부품 숨김)
//  · 실제 회사 이름 · 로고는 쓰지 않는다 — 글자는 지어낸 이름(LDR · TRACK · AERO …)만, 블록 글꼴로 튜브 · 림에 붙임
// ============================================================
Object.assign(VSKINS, {
  bike_fx_mint: { veh: 'bike', cls: 'fixie', name: '픽시 · 민트 크롬', rar: 3, price: 15, perk: '브레이크 없음 · 스키딩 제동',
    desc: '크롬 러그를 두른 민트색 강철 트랙 프레임 — 브레이크가 없어 멈출 때는 뒷바퀴를 잠가 미끄러진다' },
  bike_rd_sunset: { veh: 'bike', cls: 'road', name: '로드 · 선셋 오렌지', rar: 3, price: 15, desc: '노을빛 오렌지에 남색 띠를 두른 클래식 로드 — 갈색 옆벽 타이어' },
  bike_mtb_lime: { veh: 'bike', cls: 'mtb', name: '하드테일 · 네온 라임', rar: 3, price: 15, desc: '형광 라임 하드테일 산악자전거 — 앞 서스펜션 · 넓은 라이저 바' },
  bike_fx_violet: { veh: 'bike', cls: 'fixie', name: '픽시 · 바이올렛 페이드', rar: 4, price: 30, perk: '브레이크 없음 · 스키딩 제동',
    desc: '앞에서 뒤로 보라 → 흰색으로 번지는 트랙 픽시 — 깊은 카본 림, 브레이크 없이 스키딩으로 멈춘다' },
  bike_fx_gold: { veh: 'bike', cls: 'fixie', name: '픽시 · 미드나잇 골드', rar: 4, price: 30, perk: '브레이크 없음 · 스키딩 제동',
    desc: '검은 광택 프레임에 금빛 체인 · 크랭크 · 림 — 밤거리용 트랙 픽시' },
  bike_rd_pearl: { veh: 'bike', cls: 'road', name: '에어로 로드 · 펄 화이트', rar: 4, price: 30, desc: '펄 화이트 에어로 프레임 · 일체형 핸들 · 디스크 브레이크 · 깊은 카본 림' },
  bike_rd_carbon: { veh: 'bike', cls: 'road', name: '에어로 로드 · 카본 블랙', rar: 4, price: 30, desc: '무광 카본 블랙에 흰 글자 — 흰 바 테이프와 흰 안장, 림 브레이크' },
  bike_mtb_xc: { veh: 'bike', cls: 'mtb', name: 'XC 풀서스 · 매트 블랙', rar: 4, price: 30, desc: '무광 검정 크로스컨트리 풀 서스펜션 — 갈색 옆벽 블록 타이어 · 붉은 포인트' },
  bike_fx_red: { veh: 'bike', cls: 'fixie', name: '에어로 픽시 · 레이싱 레드', rar: 5, price: 50, perk: '뒤 디스크 휠 · 앞 3스포크 · 스키딩 제동',
    desc: '경기장용 레드 에어로 트랙 바이크 — 뒤는 막힌 디스크 휠, 앞은 3스포크 휠, 불혼 바. 브레이크 없이 스키딩으로 멈춘다' },
  bike_mtb_enduro: { veh: 'bike', cls: 'mtb', name: '엔듀로 · 실버 블루', rar: 5, price: 50, perk: '롱트래블 서스펜션 · 금빛 포크',
    desc: '은색 합금 프레임에 코발트 링크 — 금빛 스탠션의 긴 포크와 코일 쇼크, 넓은 블록 타이어의 엔듀로 산악자전거' },
});
Object.assign(VCLS_NAME, { fixie: '픽시 (고정 기어)', road: '로드바이크', mtb: '산악자전거' });
VEH_SKIN_TYPES.bike = VEH_SKIN_TYPES.bike || '자전거';

const BikeKit = (() => {
  const { VB, mtx } = VehModels.kit, V3 = THREE.Vector3;
  const WR = 0.345, D2R = Math.PI / 180;
  const C3 = new THREE.Color(), C4 = new THREE.Color();
  const mixC = (a, b, t) => C3.set(a).lerp(C4.set(b), clamp(t, 0, 1)).getHex();
  const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  // ---------- 정점 넣기: 정점마다 색 (col = 색 또는 (x, y, z) → 색) ----------
  function put(vb, g, m, col) {
    g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position.array, N = g.attributes.normal.array, f = typeof col === 'function';
    if (!f) C3.set(col);
    for (let i = 0; i < P.length; i += 3) { if (f) C3.set(col(P[i], P[i + 1], P[i + 2])); vb.p.push(P[i], P[i + 1], P[i + 2]); vb.n.push(N[i], N[i + 1], N[i + 2]); vb.c.push(C3.r, C3.g, C3.b); }
    g.dispose(); return vb;
  }
  // 삼각형 두 개(사각형) — 바깥 법선 nrm 쪽으로 감기게
  const _a = new V3(), _b = new V3(), _n = new V3();
  function quad(vb, A, B, C, D, nrm, col) {
    _a.subVectors(B, A); _b.subVectors(C, A); _n.crossVectors(_a, _b); const fl = _n.dot(nrm) < 0;
    C3.set(col);
    for (const p of fl ? [A, C, B, A, D, C] : [A, B, C, A, C, D]) { vb.p.push(p.x, p.y, p.z); vb.n.push(nrm.x, nrm.y, nrm.z); vb.c.push(C3.r, C3.g, C3.b); }
  }
  // ---------- 관 ----------
  //  ft: 프레임 관 a → b ([x, y, z]) · 단면 타원(rw 옆 반폭 · rd 앞뒤 반두께, 끝 b 쪽은 ×k) — 관이 y-z 평면에 있으면 옆 폭이 늘 x 방향
  const _q = new THREE.Quaternion(), _Y = new V3(0, 1, 0);
  function ft(vb, a, b, rw, rd, col, seg = 12, k = 1, open = false) {
    const A = new V3(...a), B = new V3(...b), d = new V3().subVectors(B, A), L = d.length(); if (L < 1e-4) return;
    const g = new THREE.CylinderGeometry(k, 1, L, seg, 1, open); g.scale(rw, 1, rd);
    _q.setFromUnitVectors(_Y, d.normalize());
    put(vb, g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), _q, new V3(1, 1, 1)), col);
  }
  //  ct: 굽은 관 (점 [x, y, z] 들을 잇는 부드러운 곡선)
  function ct(vb, pts, r, col, seg = 14, rs = 8) {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)));
    put(vb, new THREE.TubeGeometry(cv, seg, r, rs, false), null, col);
  }
  const box = (vb, x, y, z, w, h, l, col, rx = 0, ry = 0, rz = 0) => put(vb, new THREE.BoxGeometry(w, h, l), mtx(x, y, z, rx, ry, rz), col);
  const cylX = (vb, x, y, z, r, w, col, seg = 14, open = false) => { const g = new THREE.CylinderGeometry(r, r, w, seg, 1, open); g.rotateZ(Math.PI / 2); put(vb, g, mtx(x, y, z), col); };
  const sph = (vb, x, y, z, sx, sy, sz, col, seg = 10) => put(vb, new THREE.SphereGeometry(1, seg, Math.max(5, seg * 0.6 | 0)), mtx(x, y, z, 0, 0, 0, sx, sy, sz), col);
  // 납작한 고리(x 축 둘레 · 두 면) — 디스크 로터 · 체인링
  function ring(vb, r0, r1, x, col, seg = 32) {
    for (const s of [1, -1]) { const g = new THREE.RingGeometry(r0, r1, seg); g.rotateY(s * Math.PI / 2); put(vb, g, mtx(x + s * 0.0009, 0, 0), col); }
    const e = new THREE.CylinderGeometry(r1, r1, 0.0018, seg, 1, true); e.rotateZ(Math.PI / 2); put(vb, e, mtx(x, 0, 0), col);
  }
  // 회전체(x 축 둘레): prof = [[반지름, x], ...] — 림 · 디스크 휠 · 허브
  function lathe(vb, prof, col, seg = 36) {
    const g = new THREE.LatheGeometry(prof.map(([r, x]) => new THREE.Vector2(r, x)), seg); g.rotateZ(-Math.PI / 2); put(vb, g, null, col);
  }
  // ---------- 블록 글꼴 (3 × 5 칸 획) — 지어낸 이름만 ----------
  const FONT = {
    A: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 2, 2, 2]], C: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 0, 2, 0]], D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [0, 0, 1.4, 0], [2, 0.6, 2, 3.4], [1.4, 4, 2, 3.4], [1.4, 0, 2, 0.6]],
    E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]], I: [[1, 0, 1, 4]], K: [[0, 0, 0, 4], [0, 1.8, 2, 4], [0.7, 2.4, 2, 0]], L: [[0, 0, 0, 4], [0, 0, 2, 0]],
    N: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 0]], O: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]],
    R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0.8, 2, 2, 0]], S: [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]], T: [[0, 4, 2, 4], [1, 0, 1, 4]],
    U: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 0, 2, 0]], V: [[0, 4, 1, 0], [1, 0, 2, 4]], X: [[0, 0, 2, 4], [0, 4, 2, 0]], Y: [[0, 4, 1, 2], [2, 4, 1, 2], [1, 0, 1, 2]],
    '-': [[0.3, 2, 1.7, 2]], '9': [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 4], [0, 0, 2, 0]],
  };
  //  map(u, w) → V3 (u: 읽는 방향 · w: 글자 위 · 단위 m) · nrm: 바깥 법선 · h: 글자 높이
  const _p = [new V3(), new V3(), new V3(), new V3()];
  function text(vb, str, len, h, map, nrm, col) {
    const g = h / 4, adv = 3.6 * g, th = 0.85 * g, n = str.length, u0 = -(n * adv - 1.6 * g) / 2;
    for (let i = 0; i < n; i++) {
      const S = FONT[str[i]]; if (!S) continue;
      for (const [x0, y0, x1, y1] of S) {
        const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1;
        const dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2, nx = -dy, ny = dx, sx = ax - dx, sy = ay - dy, ex = bx + dx - sx, ey = by + dy - sy;
        // 획을 짧은 조각으로 — 굽은 관 · 림 면을 따라가게 (한 장이면 가운데가 관 속에 묻힘)
        const k = Math.max(1, Math.ceil((L + th) / (g * 0.55)));
        for (let j = 0; j < k; j++) {
          const t0 = j / k, t1 = (j + 1) / k, px0 = sx + ex * t0, py0 = sy + ey * t0, px1 = sx + ex * t1, py1 = sy + ey * t1;
          map(_p[0], px0 + nx, py0 + ny); map(_p[1], px1 + nx, py1 + ny); map(_p[2], px1 - nx, py1 - ny); map(_p[3], px0 - nx, py0 - ny);
          quad(vb, _p[0], _p[1], _p[2], _p[3], nrm, col);
        }
      }
    }
  }
  //  관 옆면에 글자 — 어느 쪽에서 봐도 왼쪽 → 오른쪽으로 읽힘 (오른쪽(−x)에서 보면 앞(+z)이 화면 오른쪽) · 글자 위 = 관에 수직인 위쪽
  function tubeText(vb, a, b, rw, rd, str, h, col, f0 = 0.5) {
    const dz = b[2] - a[2], dy = b[1] - a[1], L = Math.hypot(dz, dy), tz = dz / L, ty = dy / L; let wz = -ty, wy = tz; if (wy < 0) { wz = -wz; wy = -wy; }
    const cz = a[2] + dz * f0, cy = a[1] + dy * f0;
    for (const s of [1, -1]) {
      const dir = (s > 0 ? -1 : 1) * (tz >= 0 ? 1 : -1), nrm = new V3(s, 0, 0);
      text(vb, str, L, h, (o, u, w) => { const xr = rw * Math.sqrt(Math.max(0, 1 - (w / rd) ** 2)) + 0.0016; return o.set(s * xr, cy + ty * u * dir + wy * w, cz + tz * u * dir + wz * w); }, nrm, col);
    }
  }
  //  바퀴 옆면 글자: 반지름 rc 둘레, 바퀴 중심 기준 · xOf(r) = 그 반지름의 옆면 x
  function wheelText(vb, str, rc, h, xOf, col, reps = 2) {
    for (const s of [1, -1]) for (let k = 0; k < reps; k++) {
      const th0 = k * Math.PI * 2 / reps, nrm = new V3(s, 0, 0);
      text(vb, str, 0, h, (o, u, w) => { const t = th0 + (s > 0 ? -1 : 1) * u / rc, r = rc + w; return o.set(s * (xOf(r) + 0.0015), Math.cos(t) * r, Math.sin(t) * r); }, nrm, col);
    }
  }

  // ---------- 종류별 기본 기하 · 부품 ----------
  //  axF/axR: 앞뒤 바퀴 축 z · bb: 크랭크 축 [z, y] · stA/htA: 시트 · 헤드 각(도) · htL: 헤드튜브 길이 · a2c: 바퀴 축 → 포크 크라운 · rake: 포크 오프셋
  //  stL: 시트튜브 길이(BB → 톱튜브 만나는 곳) · sH: BB → 안장 윗면 (시트튜브 방향) · ssJ: 시트스테이가 시트튜브에 붙는 곳(stL 비율) · ttDrop: 톱튜브 뒤쪽이 낮아지는 정도
  const CLS = {
    city: { axF: 0.53, axR: -0.52, bb: [-0.08, 0.275], stA: 72, htA: 70, htL: 0.17, a2c: 0.4, rake: 0.05, stL: 0.47, sH: 0.69, ssJ: 0.97, ttDrop: 0.1, tube: 'round',
      stemL: 0.07, stemA: 22, spacer: 0.035, bar: 'swept', barW: 0.29, R: 0.343, tireW: 0.038, rim: 'box', rimD: 0.022, spokes: 32, crank: 0.17, ring: 0.088, cogs: 7, brake: 'rim', gear: 2.4,
      fender: 1, rack: 1, lamp: 1, bell: 1, guard: 1, saddle: 'comfort' },
    fixie: { axF: 0.49, axR: -0.48, bb: [-0.09, 0.285], stA: 74.5, htA: 74, htL: 0.13, a2c: 0.365, rake: 0.035, stL: 0.52, sH: 0.67, ssJ: 0.96, ttDrop: 0, tube: 'round',
      stemL: 0.11, stemA: -10, spacer: 0.015, bar: 'drop', barW: 0.19, R: 0.336, tireW: 0.025, rim: 'deep', rimD: 0.045, spokes: 24, crank: 0.165, ring: 0.1, cogs: 1, brake: 'none', gear: 2.8, trackEnd: 1, saddle: 'race' },
    road: { axF: 0.5, axR: -0.5, bb: [-0.095, 0.275], stA: 73.5, htA: 73, htL: 0.15, a2c: 0.37, rake: 0.045, stL: 0.5, sH: 0.68, ssJ: 0.8, ttDrop: 0.06, tube: 'aero',
      stemL: 0.1, stemA: -8, spacer: 0.02, bar: 'drop', barW: 0.2, R: 0.336, tireW: 0.026, rim: 'deep', rimD: 0.05, spokes: 24, crank: 0.1725, ring: 0.105, ring2: 0.072, cogs: 11, brake: 'disc', rotor: 0.08, gear: 3.2, saddle: 'race' },
    mtb: { axF: 0.56, axR: -0.55, bb: [-0.115, 0.315], stA: 76, htA: 66, htL: 0.11, a2c: 0.54, rake: 0.044, stL: 0.43, sH: 0.68, ssJ: 0.86, ttDrop: 0.13, tube: 'mtb',
      stemL: 0.045, stemA: 0, spacer: 0.02, bar: 'riser', barW: 0.39, R: 0.353, tireW: 0.058, knob: 1, rim: 'box', rimD: 0.024, rimW: 0.032, spokes: 28, crank: 0.17, ring: 0.066, cogs: 12, bigCog: 0.105, brake: 'disc', rotor: 0.09, gear: 2.0, sus: 1, dropper: 1, saddle: 'race' },
  };
  //  관 굵기 [옆 반폭, 앞뒤 반두께]: 톱 · 다운 · 시트 · 헤드 · 체인스테이 · 시트스테이
  const TUBES = {
    round: { tt: [0.0145, 0.0145], dt: [0.0175, 0.0175], st: [0.0145, 0.0145], ht: [0.019, 0.019], cs: [0.0095, 0.0095], ss: [0.0085, 0.0085] },
    aero: { tt: [0.0155, 0.022], dt: [0.019, 0.034], st: [0.0155, 0.028], ht: [0.021, 0.034], cs: [0.011, 0.016], ss: [0.0085, 0.0135] },
    aero2: { tt: [0.014, 0.026], dt: [0.017, 0.043], st: [0.014, 0.036], ht: [0.02, 0.04], cs: [0.011, 0.02], ss: [0.008, 0.016] },
    mtb: { tt: [0.022, 0.026], dt: [0.029, 0.032], st: [0.0175, 0.0175], ht: [0.027, 0.027], cs: [0.012, 0.017], ss: [0.0105, 0.013] },
  };
  //  기본(스킨 없음): 시티 바이크 — 어두운 청록 프레임 · 은색 흙받이 · 뒤 짐받이 · 앞 등 · 종 · 갈색 안장과 손잡이
  const BASE = { cls: 'city', col: 0x2d5560, fin: 'paint', fork: null, text: 'LDR', textC: 0xe8e2d4, band: 0xc9a25a, tire: 0x1c1c1d, wall: null, rimC: 0xb9bec3, spokeC: 0x9aa0a6,
    saddleC: 0x5a3a22, gripC: 0x5a3a22, barC: 0x9aa0a6, stemC: 0x9aa0a6, metal: 0x9aa0a6, crankC: 0xa8adb2, chainC: 0x6a6d70, pedalC: 0x26272a, fenderC: 0xb8bcc0, rackC: 0x2a2b2d, kickC: 0x9aa0a6 };

  // ================= 짓기 =================
  function build(sk) {
    const o = Object.assign({}, BASE, sk || {}), c = Object.assign({}, CLS[o.cls], o.geo || {});
    const T = TUBES[o.tube || c.tube], fin = o.fin || 'paint';
    const body = { [fin]: new VB(), matte: new VB(), chrome: new VB() }, frm = body[fin];
    const st = { [fin]: new VB(), matte: new VB(), chrome: new VB() }, sfrm = st[fin];
    const lo = { frame: new VB(), matte: new VB(), sframe: new VB(), smatte: new VB() };
    const paint = typeof o.col === 'function' ? o.col : o.fade ? (x, y, z) => mixC(o.fade[0], o.fade[1], sm((o.fade[2] - z) / (o.fade[2] - o.fade[3]))) : o.col;
    const forkC = o.fork === null ? paint : o.fork;
    // --- 기하 ---
    const zy = (p) => [0, p[1], p[0]];   // [z, y] → [x, y, z]
    const uST = [-Math.cos(c.stA * D2R), Math.sin(c.stA * D2R)], uHT = [-Math.cos(c.htA * D2R), Math.sin(c.htA * D2R)], nHT = [uHT[1], -uHT[0]];
    const along = (p, u, t) => [p[0] + u[0] * t, p[1] + u[1] * t];
    const BB = c.bb, AF = [c.axF, WR], AR = [c.axR, WR];
    const A0 = [AF[0] - nHT[0] * c.rake, AF[1] - nHT[1] * c.rake], crown = along(A0, uHT, c.a2c), htB = along(crown, uHT, 0.012), htT = along(crown, uHT, 0.012 + c.htL);
    const SC = along(BB, uST, c.stL), SJ = along(BB, uST, c.stL * c.ssJ), SAD = along(BB, uST, c.sH);
    const ttF = along(htT, uHT, -0.022), ttR = [SC[0] + 0.004, SC[1]], dtF = along(htB, uHT, 0.03);
    const pivot = along(crown, uHT, 0.012 + c.htL / 2);
    // --- 프레임 (몸체) ---
    const tt = T.tt, dt = T.dt, stt = T.st, ht = T.ht, cs = T.cs, ss = T.ss;
    ft(frm, zy(htB), zy(htT), ht[0], ht[1], paint, 16); ft(lo.frame, zy(htB), zy(htT), ht[0], ht[1], paint, 6);
    if (o.cls === 'mtb' && o.fs) {
      // 풀 서스펜션: 앞 삼각형(톱 · 다운 · 시트) + 뒤 삼각형(메인 피벗 → 뒷바퀴 축 ← 로커) + 쇼크
      const mid = [ttF[0] * 0.5 + SC[0] * 0.5, ttF[1] * 0.5 + SC[1] * 0.5 - 0.018];
      ct(frm, [zy(ttF), zy(mid), zy(SC)], tt[1] * 0.95, paint, 12, 10); ct(lo.frame, [zy(ttF), zy(mid), zy(SC)], tt[1], paint, 4, 5);
    } else { ft(frm, zy(ttF), zy(ttR), tt[0], tt[1], paint, 14); ft(lo.frame, zy(ttF), zy(ttR), tt[0], tt[1], paint, 5); }
    ft(frm, zy(dtF), zy([BB[0] + 0.015, BB[1] + 0.012]), dt[0], dt[1], paint, 16, o.cls === 'mtb' ? 1 : 0.92); ft(lo.frame, zy(dtF), zy(BB), dt[0], dt[1], paint, 6);
    ft(frm, zy(BB), zy(along(SC, uST, 0.03)), stt[0], stt[1], paint, 14); ft(lo.frame, zy(BB), zy(SC), stt[0], stt[1], paint, 5);
    cylX(frm, 0, BB[1], BB[0], 0.022, 0.075, paint, 16);   // BB 쉘
    // 뒤 삼각형: 체인스테이 · 시트스테이 (좌우)
    const PV = o.fs ? [BB[0] + 0.035, BB[1] + 0.085] : null;   // 풀서스 메인 피벗
    for (const s of [1, -1]) {
      const x0 = s * 0.03, xa = s * 0.064, csA = PV || [BB[0] - 0.01, BB[1] + 0.005], rear = o.fs ? o.rearC || paint : paint;
      ft(frm, [x0, csA[1], csA[0]], [xa, AR[1] + 0.004, AR[0] + 0.02], cs[0], cs[1], rear, 10, 0.75); ft(lo.frame, [x0, csA[1], csA[0]], [xa, AR[1], AR[0]], cs[0], cs[1], rear, 4);
      const ssTop = o.fs ? [SJ[0] - 0.035, SJ[1] - 0.015] : SJ;
      ft(frm, [xa * 0.97, AR[1] + 0.02, AR[0] + 0.01], [s * (o.fs ? 0.035 : 0.022), ssTop[1], ssTop[0] - 0.012], ss[0], ss[1], rear, 10, 1.15); ft(lo.frame, [xa, AR[1], AR[0]], [s * 0.02, ssTop[1], ssTop[0]], ss[0], ss[1], rear, 4);
      // 뒤 드롭아웃 (트랙 엔드는 뒤로 열린 판)
      box(frm, xa, AR[1] + 0.005, AR[0] + (c.trackEnd ? -0.012 : 0.006), 0.006, 0.042, c.trackEnd ? 0.06 : 0.04, typeof rear === 'function' ? rear(xa, AR[1], AR[0]) : rear);
    }
    if (o.fs) {
      // 로커 링크(시트튜브 앞 피벗) + 쇼크(로커 → 다운튜브 위) — 은색 몸통 · 코일이면 색 스프링
      const RK = along(BB, uST, c.stL * 0.72), rkC = o.linkC || paint, shB = along(dtF, [BB[0] - dtF[0], BB[1] - dtF[1]], 0.45), sh0 = [shB[0] - 0.03, shB[1] + 0.04];
      for (const s of [1, -1]) ft(frm, [s * 0.024, RK[1] + 0.01, RK[0] - 0.005], [s * 0.026, SJ[1] - 0.01, SJ[0] - 0.05], 0.007, 0.016, rkC, 8);
      const tip = [RK[0] + 0.07, RK[1] + 0.035];
      ft(frm, zy([RK[0] - 0.005, RK[1] + 0.012]), zy(tip), 0.03, 0.014, rkC, 8);
      ft(body.chrome, zy(tip), zy(sh0), 0.0145, 0.0145, o.shockC || 0x2a2b2e, 12); ft(body.chrome, zy([tip[0] + (sh0[0] - tip[0]) * 0.55, tip[1] + (sh0[1] - tip[1]) * 0.55]), zy(sh0), 0.009, 0.009, 0xc9cdd1, 10);
      if (o.coil) { const n = 9; for (let i = 0; i < n; i++) { const t = 0.12 + i / n * 0.48, p = [tip[0] + (sh0[0] - tip[0]) * t, tip[1] + (sh0[1] - tip[1]) * t]; const g = new THREE.TorusGeometry(0.022, 0.0035, 5, 14); g.rotateY(Math.PI / 2); const a = Math.atan2(sh0[1] - tip[1], sh0[0] - tip[0]); put(body.matte, g, mtx(0, p[1], p[0], -a + Math.PI / 2, 0, 0), o.coil); } }
      sph(body.chrome, 0, PV[1], PV[0], 0.014, 0.014, 0.014, 0x3a3b3e, 8);
    }
    // 시트스테이 다리 (림 브레이크면 브레이크 다리 겸)
    // 러그(크롬 테두리): 클래식 강철 프레임
    if (o.lugs) for (const [p, u, r] of [[htT, uHT, ht[0] + 0.002], [along(htB, uHT, 0.004), uHT, ht[0] + 0.002], [SC, uST, stt[0] + 0.002]]) ft(body.chrome, zy(along(p, u, -0.012)), zy(along(p, u, 0.012)), r, r, o.lugs, 14);
    // 띠 장식 (시트튜브 위)
    if (o.band) for (const t of [0.66, 0.7]) ft(frm, zy(along(BB, uST, c.stL * t)), zy(along(BB, uST, c.stL * t + 0.012)), stt[0] + 0.0008, stt[1] + 0.0008, o.band, 14);
    // 글자 (다운튜브 양옆) — 지어낸 이름
    if (o.text) tubeText(frm, zy(dtF), zy(BB), dt[0], dt[1], o.text, Math.min(0.06, dt[1] * 1.15), o.textC, 0.5);
    if (o.text2) tubeText(frm, zy(ttF), zy(ttR), tt[0], tt[1], o.text2, tt[1] * 1.1, o.text2C || o.textC, 0.52);
    // --- 시트포스트 · 안장 ---
    const postTop = along(SAD, uST, -0.03), pr = o.postAero ? [0.011, 0.02] : [0.0136, 0.0136];
    if (c.dropper) { ft(body.matte, zy(along(SC, uST, 0.02)), zy(along(SC, uST, 0.1)), 0.0172, 0.0172, 0x1d1e20, 12); ft(body.chrome, zy(along(SC, uST, 0.1)), zy(postTop), 0.0152, 0.0152, 0x2a2b2e, 12); }
    else ft(o.postC ? body.chrome : frm, zy(SC), zy(postTop), pr[0], pr[1], o.postC || paint, 12);
    ft(lo.frame, zy(SC), zy(postTop), 0.014, 0.014, o.postC || paint, 4);
    saddle(body, lo, SAD, c.saddle === 'comfort', o);
    // --- 구동계 (몸체: 뒤 스프로킷 · 체인 · 변속기 / 크랭크 뭉치는 따로) ---
    const xr = -0.046, cog = c.cogs, Rc = c.ring, Rg = cog === 1 ? 0.036 : c.bigCog || 0.062;
    if (cog === 1) cylX(body.chrome, xr, AR[1], AR[0], Rg, 0.004, o.cogC || o.crankC, 22);
    else for (let i = 0; i < Math.min(cog, 8); i++) cylX(body.chrome, xr + 0.006 - i * 0.0042 * (11 / cog), AR[1], AR[0], Rg - i * (Rg - 0.024) / Math.min(cog, 8), 0.0022, i % 2 ? 0x8a8f94 : 0xa9aeb3, 22);
    const rgTop = cog === 1 ? Rg : Rg * 0.62;
    // 체인: 위 줄(링 위 → 스프로킷 위) · 아래 줄(링 아래 → 스프로킷 아래 또는 변속기 풀리)
    const chain = (a, b) => ft(body.chrome, [xr, a[1], a[0]], [xr, b[1], b[0]], 0.0035, 0.0045, o.chainC, 4);
    chain([BB[0], BB[1] + Rc], [AR[0], AR[1] + rgTop]);
    if (cog === 1) chain([BB[0], BB[1] - Rc], [AR[0], AR[1] - rgTop]);
    else {
      const P1 = [AR[0] + 0.012, AR[1] - 0.07], P2 = [AR[0] + 0.03, AR[1] - (o.cls === 'mtb' ? 0.15 : 0.12)];
      chain([BB[0], BB[1] - Rc], P2); chain([AR[0] - 0.01, AR[1] - rgTop], P1);
      for (const p of [P1, P2]) cylX(body.chrome, xr - 0.004, p[1], p[0], 0.017, 0.007, 0x2a2b2e, 12);
      ft(body.chrome, [xr - 0.012, P1[1] + 0.02, P1[0] - 0.01], [xr - 0.012, P2[1] - 0.012, P2[0] + 0.004], 0.004, 0.017, o.rdC || 0x2c2d30, 6);   // 변속기 케이지
      box(body.chrome, xr - 0.02, AR[1] - 0.035, AR[0] - 0.012, 0.022, 0.05, 0.03, o.rdC || 0x2c2d30, 0.5);   // 변속기 몸통
      if (c.ring2) box(body.chrome, -0.045, along(BB, uST, 0.15)[1], along(BB, uST, 0.15)[0] + 0.03, 0.012, 0.03, 0.055, 0x2c2d30, 0.25);   // 앞 변속기
    }
    // 체인 덮개 (시티)
    if (c.guard) { const g = new THREE.CylinderGeometry(Rc + 0.014, Rc + 0.014, 0.03, 18, 1, true, 0.15, 2.6); g.rotateZ(Math.PI / 2); put(body.matte, g, mtx(xr - 0.004, BB[1], BB[0]), o.fenderC); ft(body.matte, [xr - 0.01, BB[1] + Rc + 0.014, BB[0] - 0.02], [xr - 0.01, AR[1] + rgTop + 0.02, AR[0] + 0.12], 0.012, 0.004, o.fenderC, 4); }
    // 물병 (다운튜브 위)
    if (o.bottle) { const p = along(dtF, [BB[0] - dtF[0], BB[1] - dtF[1]], 0.55), a = Math.atan2(dtF[1] - BB[1], dtF[0] - BB[0]), up = [-Math.sin(a), Math.cos(a)]; const q = [p[0] + up[0] * (dt[1] + 0.04), p[1] + up[1] * (dt[1] + 0.04)];
      ft(body.matte, zy([q[0] - Math.cos(a) * 0.1, q[1] - Math.sin(a) * 0.1]), zy([q[0] + Math.cos(a) * 0.09, q[1] + Math.sin(a) * 0.09]), 0.036, 0.036, o.bottle, 14); ft(body.matte, zy([q[0] + Math.cos(a) * 0.09, q[1] + Math.sin(a) * 0.09]), zy([q[0] + Math.cos(a) * 0.12, q[1] + Math.sin(a) * 0.12]), 0.012, 0.012, 0x1d1e20, 8, 0.6); }
    // 뒤 브레이크
    if (c.brake === 'disc' && o.brake !== 'rim') { const B = AR, Rr = c.rotor || 0.08; box(body.chrome, 0.062, B[1] - Rr * 0.45, B[0] + Rr * 0.82, 0.022, 0.04, 0.06, o.calC || 0x2a2b2e, -0.5); }
    else if (c.brake === 'rim' || o.brake === 'rim') { const p = along(SJ, [AR[0] - SJ[0], AR[1] - SJ[1]], 0.38); box(body.chrome, 0, p[1] + 0.012, p[0] - 0.012, 0.05, 0.016, 0.02, o.calC || 0x9aa0a6); for (const s of [1, -1]) ft(body.chrome, [s * 0.022, p[1] + 0.012, p[0] - 0.01], [s * 0.022, p[1] - 0.045, p[0] - 0.035], 0.004, 0.007, o.calC || 0x9aa0a6, 6); }
    // 흙받이 · 짐받이 · 뒤 반사판 (시티)
    if (c.fender) { fender(body.matte, AR, c.R, 1.0, 3.15, o.fenderC); }
    if (c.rack) { const y = AR[1] + c.R + 0.085; for (const s of [1, -1]) { ft(body.matte, [s * 0.065, y, AR[0] - 0.16], [s * 0.065, y, AR[0] + 0.2], 0.005, 0.005, o.rackC, 6); ft(body.matte, [s * 0.065, y, AR[0] - 0.1], [s * 0.064, AR[1] + 0.01, AR[0] + 0.005], 0.0045, 0.0045, o.rackC, 6); ft(body.matte, [s * 0.065, y, AR[0] + 0.2], [s * 0.02, SJ[1] - 0.02, SJ[0] - 0.03], 0.004, 0.004, o.rackC, 6); }
      for (let i = 0; i < 4; i++) ft(body.matte, [0.065, y, AR[0] - 0.14 + i * 0.1], [-0.065, y, AR[0] - 0.14 + i * 0.1], 0.004, 0.004, o.rackC, 5); box(body.matte, 0, y - 0.02, AR[0] - 0.175, 0.06, 0.025, 0.008, 0xb0141c); }
    // --- 앞 뭉치 (헤드튜브 축으로 돎): 포크 · 스티어러 · 스템 · 핸들 · 레버 · 앞 브레이크 · 흙받이 · 등 ---
    const crW = c.sus ? 0.062 : 0.048;
    if (c.sus) {
      // 서스펜션 포크: 크라운 · 스탠션(금색/은색) · 아래 다리 · 아치
      const sC = o.stanchC || 0x2b2c2f, lowC = o.lowerC || 0x1d1e20, top = along(crown, uHT, 0.012), sLow = along(crown, uHT, -0.2);
      ft(sfrm, [0, top[1], top[0]], [0, crown[1] - 0.01, crown[0]], 0.075, 0.022, lowC, 12);
      for (const s of [1, -1]) {
        ft(st.chrome, [s * crW, crown[1], crown[0]], [s * crW, sLow[1], sLow[0]], 0.0175, 0.0175, sC, 14);
        const lw = along(crown, uHT, -0.15);
        ft(st.matte, [s * crW, lw[1], lw[0]], [s * crW * 0.98, AF[1] + 0.012, AF[0] - nHT[0] * 0.012], 0.0225, 0.0235, lowC, 14);
        ft(lo.sframe, [s * crW, crown[1], crown[0]], [s * crW, AF[1], AF[0]], 0.02, 0.02, lowC, 5);
        box(st.matte, s * crW, AF[1], AF[0], 0.018, 0.035, 0.035, lowC);
      }
      const L1 = along(crown, uHT, -0.17), ah = [L1[0] + nHT[0] * 0.04, L1[1] + nHT[1] * 0.04 + 0.012];
      ct(st.matte, [[crW, L1[1], L1[0] + 0.01], [crW * 0.6, ah[1] - 0.006, ah[0]], [0, ah[1], ah[0] + 0.006], [-crW * 0.6, ah[1] - 0.006, ah[0]], [-crW, L1[1], L1[0] + 0.01]], 0.011, lowC, 12, 6);
    } else {
      // 고정 포크: 크라운에서 바퀴 축까지 점점 가늘어지며 앞으로 살짝 굽음
      for (const s of [1, -1]) {
        const a = [s * crW * 0.8, crown[1] - 0.005, crown[0]], m = along(crown, uHT, -c.a2c * 0.55), b = [s * 0.052, AF[1] + 0.008, AF[0] - 0.004];
        ct(sfrm, [a, [s * 0.05, m[1], m[0] + 0.006], b], o.forkAero ? 0.013 : 0.011, forkC, 10, 8); ft(lo.sframe, a, b, 0.012, 0.012, forkC, 4);
        box(sfrm, s * 0.052, AF[1], AF[0], 0.006, 0.03, 0.03, typeof forkC === 'function' ? forkC(0, AF[1], AF[0]) : forkC);
      }
      ft(sfrm, [0, crown[1] + 0.012, crown[0]], [0, crown[1] - 0.02, crown[0] + 0.003], 0.06, 0.022, forkC, 12, 0.85);
    }
    // 스티어러 · 스페이서 · 스템
    const sTop = along(htT, uHT, c.spacer + 0.025), stemEnd = [sTop[0] + Math.cos(c.stemA * D2R) * c.stemL, sTop[1] + Math.sin(c.stemA * D2R) * c.stemL];
    ft(st.matte, zy(htT), zy(sTop), 0.0165, 0.0165, 0x1d1e20, 12); ft(st.matte, zy(sTop), zy(along(sTop, uHT, 0.006)), 0.015, 0.015, 0x2a2b2e, 10);
    ft(o.stemC === paint ? sfrm : st.chrome, zy(along(sTop, uHT, -0.02)), zy(stemEnd), 0.0175, 0.02, o.stemC, 12); ft(lo.sframe, zy(sTop), zy(stemEnd), 0.017, 0.017, 0x1d1e20, 4);
    cylX(st.chrome, 0, stemEnd[1], stemEnd[0] + 0.006, 0.021, 0.05, o.stemC === paint ? 0x1d1e20 : o.stemC, 12);
    const grip = handlebar(st, lo, [stemEnd[0] + 0.008, stemEnd[1]], c, o);
    // 앞 브레이크
    if (c.brake === 'disc' && o.brake !== 'rim') { const Rr = c.rotor || 0.08; box(st.chrome, 0.064, AF[1] - Rr * 0.5, AF[0] - Rr * 0.8, 0.022, 0.04, 0.06, o.calC || 0x2a2b2e, 0.6);
      ct(st.matte, [[grip[0] - 0.03, grip[1] - 0.04, grip[2] + 0.04], [0.09, crown[1] + 0.06, crown[0] + 0.08], [0.07, crown[1] - 0.05, crown[0] + 0.02], [0.066, AF[1] - Rr * 0.3, AF[0] - Rr * 0.75]], 0.0028, 0x161718, 16, 4); }
    else if (c.brake === 'rim' || o.brake === 'rim') { const p = [crown[0] + 0.03, crown[1] - 0.005]; box(st.chrome, 0, p[1], p[0], 0.05, 0.018, 0.022, o.calC || 0x9aa0a6); for (const s of [1, -1]) ft(st.chrome, [s * 0.022, p[1], p[0]], [s * 0.024, p[1] - 0.05, p[0] + 0.005], 0.004, 0.007, o.calC || 0x9aa0a6, 6);
      ct(st.matte, [[grip[0] - 0.02, grip[1], grip[2]], [0.03, sTop[1] + 0.07, sTop[0] + 0.05], [0, p[1] + 0.05, p[0]]], 0.0025, 0x161718, 12, 4); }
    if (c.fender) fender(st.matte, AF, c.R, 0.25, 2.1, o.fenderC);
    if (c.lamp) { const p = along(crown, nHT, 0.035); ft(st.matte, zy([p[0], p[1] + 0.01]), zy([p[0] + 0.05, p[1] + 0.015]), 0.022, 0.022, 0x2a2b2d, 12); cylX(st.matte, 0, p[1] + 0.015, p[0] + 0.052, 0.019, 0.004, 0xfff3c8, 14); box(st.matte, 0, p[1] + 0.015, p[0] + 0.053, 0.004, 0.032, 0.002, 0xfff3c8); }
    // 앞 바퀴 축 · 조향 축
    // --- 크랭크 뭉치 (BB 기준 · 회전 x): 오른쪽(−x) 팔이 아래 = 0 · 페달은 세운 각(3π/2)에서 수평 ---
    const crk = { pivot: zy(BB), chrome: new VB() }, cm = crk.chrome, Lc = c.crank, cc = o.crankC;
    ring(cm, Rc - 0.013, Rc, -0.046, o.ringC || cc, 36); if (c.ring2) ring(cm, c.ring2 - 0.011, c.ring2, -0.039, o.ringC || cc, 30);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; box(cm, -0.048, Math.cos(a) * (Rc - 0.03) / 2, Math.sin(a) * (Rc - 0.03) / 2, 0.006, Rc - 0.025, 0.012, cc, a); }
    cylX(cm, 0, 0, 0, 0.012, 0.15, 0x5a5d60, 10);
    for (const s of [-1, 1]) {
      const x = s * 0.075, dir = s < 0 ? -1 : 1;   // 오른쪽 팔은 아래(−y), 왼쪽은 위
      ft(cm, [x, 0, 0], [x + s * 0.008, dir * Lc, 0], 0.008, 0.013, cc, 10, 0.7); sph(cm, x, 0, 0, 0.014, 0.018, 0.018, cc, 8); sph(cm, x + s * 0.008, dir * Lc, 0, 0.011, 0.014, 0.014, cc, 8);
    }
    // 페달: 크랭크와 따로 — 실제처럼 늘 수평(탈 때는 발 각도) · 08_vehicle_bike.js 가 크랭크 끝을 따라 옮김. 지역 x = 바깥 · y = 두께 · z = 앞뒤
    const ped = {};
    for (const s of [-1, 1]) {
      const pv = { pivot: [s * 0.083, BB[1] + (s < 0 ? -1 : 1) * Lc, BB[0]], chrome: new VB() }, pm = pv.chrome, pc = o.pedalC, mtbP = o.cls === 'mtb';
      cylX(pm, s * 0.022, 0, 0, 0.006, 0.044, 0x5a5d60, 6); box(pm, s * 0.058, 0, 0, 0.085, 0.02, mtbP ? 0.1 : 0.075, pc);
      if (mtbP) for (const dz of [-0.045, 0.045]) box(pm, s * 0.058, 0, dz, 0.085, 0.026, 0.004, 0x9aa0a6);
      else box(pm, s * 0.058, -0.012, -0.03, 0.05, 0.006, 0.012, 0xb0141c);   // 반사판
      pm.lo = false; ped[s < 0 ? 'pedR' : 'pedL'] = pv;
    }
    // --- 킥스탠드 (왼쪽 뒤 · 세우면 아래로, 탈 때는 체인스테이를 따라 접힘 — 08_vehicle_bike.js) ---
    const kp = [BB[0] - 0.07, BB[1] - 0.005], kick = { pivot: [0.045, kp[1], kp[0]], chrome: new VB() };
    ft(kick.chrome, [0, 0, 0], [0.06, -kp[1] + 0.015, -0.05], 0.006, 0.008, o.kickC, 8); box(kick.chrome, 0.062, -kp[1] + 0.012, -0.052, 0.025, 0.008, 0.04, o.kickC);
    kick.chrome.lo = false; crk.chrome.lo = false;
    // --- 바퀴 ---
    const wheelR = wheel(o.wheelR || o.wheel || c.rim, c, o, false), wheelF = wheel(o.wheelF || o.wheel || c.rim, c, o, true);
    // 앞 뭉치 지역 좌표(조향 축 가운데 기준)로 옮김
    const piv = zy(pivot), steer = { pivot: piv };
    for (const k in st) { steer[k] = shift(st[k], piv); }
    body.chrome.lo = false;
    shift(lo.sframe, piv); shift(lo.smatte, piv);
    if (fin === 'matte') { join(lo.matte, lo.frame); join(lo.smatte, lo.sframe); }
    frm.lo = lo.frame; body.matte.lo = lo.matte; steer[fin].lo = lo.sframe; steer.matte.lo = lo.smatte; steer.chrome.lo = false;
    const B = Object.assign(body, { steer, mov: { crank: crk, kick, pedR: ped.pedR, pedL: ped.pedL }, wheels: [[0, WR, AF[0], 1], [0, WR, AR[0], 0]], wheel: wheelR.tire, rim: wheelR.rim, wheelF: wheelF.tire, rimF: wheelF.rim, rimMat: o.rimMat === undefined ? 'gloss' : o.rimMat, wr: WR });
    const gz = grip;
    B.rig = { bb: BB.slice(), crank: Lc, pedX: 0.135, saddle: SAD.slice(), grip: gz, gripK: o.bar || c.bar, pivot: piv, axis: [0, uHT[1], uHT[0]], gear: c.gear, cls: o.cls, kick: kp.slice() };
    return B;
  }
  const join = (a, b) => { a.p.push(...b.p); a.n.push(...b.n); a.c.push(...b.c); };
  // VB 정점을 p 만큼 옮김 (앞 뭉치를 조향 축 기준 좌표로)
  function shift(vb, p) { for (let i = 0; i < vb.p.length; i += 3) { vb.p[i] -= p[0]; vb.p[i + 1] -= p[1]; vb.p[i + 2] -= p[2]; } return vb; }
  // 흙받이: 바퀴 둘레 띠 (각도는 앞(+z)에서 위(+y)로 잼)
  function fender(vb, ax, R, a0, a1, col) {
    const g = new THREE.CylinderGeometry(R + 0.022, R + 0.022, 0.052, 22, 1, true, a0, a1 - a0); g.rotateZ(Math.PI / 2);
    put(vb, g, mtx(0, ax[1], ax[0]), col);
  }
  // 안장: 위에서 본 윤곽을 두께만큼 돌출(모서리 둥글게) + 레일
  function saddle(body, lo, S, comfort, o) {
    const w = comfort ? 0.095 : 0.068, L = comfort ? 0.25 : 0.27, sh = new THREE.Shape(), pts = [[0, L * 0.52], [0.017, L * 0.48], [0.022, L * 0.28], [w * 0.55, -L * 0.05], [w, -L * 0.3], [w * 0.95, -L * 0.45], [w * 0.5, -L * 0.5], [0, -L * 0.48]];
    sh.moveTo(0, pts[0][1]); for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]); for (let i = pts.length - 2; i > 0; i--) sh.lineTo(-pts[i][0], pts[i][1]); sh.lineTo(0, pts[0][1]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: comfort ? 0.03 : 0.008, bevelEnabled: true, bevelThickness: comfort ? 0.012 : 0.008, bevelSize: comfort ? 0.01 : 0.007, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(Math.PI / 2); g.translate(0, 0, 0);
    put(body.matte, g, mtx(0, S[1] - (comfort ? 0.006 : 0.004), S[0] + 0.015, -0.05), (x, y, z) => (o.saddle2 && Math.abs(x) > w * 0.55 ? o.saddle2 : o.saddleC));
    box(lo.matte, 0, S[1] - 0.02, S[0] + 0.015, w * 1.6, 0.03, L * 0.9, o.saddleC);
    for (const s of [1, -1]) ft(body.chrome, [s * 0.022, S[1] - 0.042, S[0] + 0.1], [s * 0.022, S[1] - 0.045, S[0] - 0.08], 0.0035, 0.0035, 0x6a6d70, 6);
    box(body.chrome, 0, S[1] - 0.05, S[0] + 0.01, 0.05, 0.016, 0.03, 0x2a2b2e);
  }
  // 핸들: 드롭 · 불혼 · 라이저(산악) · 스웹트(시티) — 레버 · 후드 · 그립 · 종. 돌려주는 값 = 왼손 잡는 점 [x, y, z]
  function handlebar(st, lo, C, c, o) {
    const [z0, y0] = C, W = c.barW, bc = o.barC, tc = o.tapeC || 0x161718, m = st.matte, bar = o.bar || c.bar;
    const half = (s, pts, r, col) => ct(m, pts.map(([x, y, z]) => [s * x, y0 + y, z0 + z]), r, col, 18, 8);
    let grip;
    if (bar === 'drop') {
      const deep = o.cls === 'fixie' ? 1.15 : 1;
      for (const s of [1, -1]) {
        half(s, [[0, 0, 0], [0.1, 0, 0], [W * 0.92, 0.002, 0.03], [W, -0.006, 0.075], [W + 0.004, -0.06 * deep, 0.095], [W + 0.005, -0.12 * deep, 0.06], [W + 0.005, -0.135 * deep, -0.02], [W + 0.005, -0.13 * deep, -0.07]], 0.0125, (x) => (Math.abs(x) > 0.11 ? tc : bc));
        if (c.brake !== 'none' && o.brake !== 'none') {
          sph(m, s * (W + 0.002), y0 + 0.018, z0 + 0.085, 0.017, 0.024, 0.042, o.hoodC || 0x1b1c1e, 10);   // 후드
          ct(st.chrome, [[s * (W + 0.002), y0 + 0.01, z0 + 0.115], [s * (W + 0.004), y0 - 0.04, z0 + 0.128], [s * (W + 0.006), y0 - 0.095, z0 + 0.11]], 0.0055, o.leverC || 0x2a2b2e, 8, 5);
        }
      }
      grip = c.brake === 'none' || o.brake === 'none' ? [W + 0.004, y0 - 0.115 * deep, z0 + 0.05] : [W + 0.002, y0 + 0.022, z0 + 0.08];
      box(lo.smatte, 0, y0 - 0.04, z0 + 0.04, W * 2, 0.03, 0.1, tc);
    } else if (bar === 'bull') {
      for (const s of [1, -1]) half(s, [[0, 0, 0], [0.12, 0, 0], [0.18, 0.004, 0.035], [0.19, 0.022, 0.11], [0.19, 0.04, 0.17]], 0.0125, (x, y, z) => (z > z0 + 0.06 ? tc : bc));
      grip = [0.19, y0 + 0.03, z0 + 0.135];
      box(lo.smatte, 0, y0 + 0.01, z0 + 0.07, 0.4, 0.03, 0.15, tc);
    } else {
      const sw = bar === 'swept', gc = o.gripC || 0x161718;
      for (const s of [1, -1]) {
        const pts = sw ? [[0, 0, 0], [0.07, 0.006, 0], [0.17, 0.04, -0.05], [W, 0.055, -0.12]] : [[0, 0, 0], [0.05, 0, 0], [0.1, 0.016, -0.004], [0.2, 0.022, -0.014], [W, 0.024, -0.024]];
        half(s, pts, 0.0112, bc);
        const e = pts[pts.length - 1], e2 = pts[pts.length - 2], dl = Math.hypot(e[0] - e2[0], e[2] - e2[2]), dx = (e[0] - e2[0]) / dl, dz = (e[2] - e2[2]) / dl;
        ft(m, [s * (e[0] - dx * 0.13), y0 + e[1], z0 + e[2] - dz * 0.13], [s * (e[0] + dx * 0.005), y0 + e[1], z0 + e[2] + dz * 0.005], 0.0165, 0.0165, gc, 12);   // 그립
        if (o.clampC) ft(st.chrome, [s * (e[0] - dx * 0.14), y0 + e[1], z0 + e[2] - dz * 0.14], [s * (e[0] - dx * 0.125), y0 + e[1], z0 + e[2] - dz * 0.125], 0.0175, 0.0175, o.clampC, 10);
        if (c.brake !== 'none') { const lx = e[0] - dx * 0.16, lz = e[2] - dz * 0.16; box(st.chrome, s * lx, y0 + e[1] + 0.006, z0 + lz + 0.012, 0.03, 0.022, 0.03, o.leverC || 0x2a2b2e); ft(st.chrome, [s * lx, y0 + e[1] + 0.008, z0 + lz + 0.025], [s * (lx + 0.07), y0 + e[1] - 0.005, z0 + lz + 0.05], 0.005, 0.009, o.leverC || 0x9aa0a6, 6); }
      }
      if (c.bell) sph(st.chrome, 0.06, y0 + 0.022, z0 - 0.002, 0.022, 0.014, 0.022, 0xc9cdd1, 10);
      grip = [W - 0.06 * (sw ? 0.6 : 1), y0 + (sw ? 0.05 : 0.024), z0 + (sw ? -0.1 : -0.02)];
      box(lo.smatte, 0, y0 + 0.02, z0 - 0.03, W * 2, 0.03, 0.04, gc);
    }
    return grip;
  }
  // 바퀴 하나: { tire: 타이어 · 바퀴살 · 허브 (무광), rim: 림 · 글자 · 로터 (rimMat) } — 각자 간략 모양(userData.lo)
  function wheel(kind, c, o, front) {
    const R = c.R, tw = c.tireW, Rt = R - tw / 2, Rr = R - tw * 0.92, rd = o.rimD || c.rimD, rimW = c.rimW || (kind === 'deep' ? 0.027 : 0.022);
    const tv = new VB(), rv = new VB(), tlo = new VB(), rlo = new VB();
    // 타이어: 단면 각으로 바닥면(검정) · 옆벽(갈색 · 흰색 등) 색을 나눔
    const tc = o.tire, wc = o.wall;
    const tg = new THREE.TorusGeometry(Rt, tw / 2, 10, c.knob ? 40 : 44); tg.rotateY(Math.PI / 2);
    put(tv, tg, null, (x, y, z) => { if (!wc) return tc; const dr = Math.hypot(y, z) - Rt, ph = Math.atan2(Math.abs(x), dr); return ph > 0.95 && dr > -tw * 0.32 ? wc : tc; });
    const tl = new THREE.TorusGeometry(Rt, tw / 2, 5, 20); tl.rotateY(Math.PI / 2); put(tlo, tl, null, tc);
    if (c.knob) for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, side = i % 2, r = R - 0.002; for (const s of side ? [1, -1] : [0]) box(tv, s * tw * 0.34, Math.cos(a) * r, Math.sin(a) * r, side ? 0.011 : 0.016, 0.008, 0.012, 0x161617, a, 0, 0); }
    // 허브 · 로터
    cylX(tv, 0, 0, 0, 0.017, 0.1, o.hubC || 0x2a2b2e, 12); for (const s of [1, -1]) cylX(tv, s * 0.033, 0, 0, front ? 0.024 : 0.028, 0.004, o.hubC || 0x2a2b2e, 14);
    const disc = (c.brake === 'disc' && o.brake !== 'rim'), Rro = c.rotor || 0.08;
    if (disc) { ring(rv, Rro - 0.014, Rro, 0.056, 0xb3b8bd, 32); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(rv, 0.055, Math.cos(a) * (Rro - 0.04) / 1.7, Math.sin(a) * (Rro - 0.04) / 1.7, 0.003, Rro - 0.03, 0.008, 0x3a3b3e, a); } }
    if (kind === 'disc') {
      // 막힌 디스크 휠 (렌즈 모양) — 글자 크게
      const prof = [[0.0, 0.042], [0.03, 0.04], [Rr * 0.6, 0.026], [Rr, 0.012], [Rr + 0.004, 0], [Rr, -0.012], [Rr * 0.6, -0.026], [0.03, -0.04], [0.0, -0.042]];
      lathe(rv, prof, o.rimC, 44); lathe(rlo, [[0, 0.04], [Rr, 0.012], [Rr, -0.012], [0, -0.04]], o.rimC, 16);
      const xOf = (r) => (r < Rr * 0.6 ? 0.026 + (0.04 - 0.026) * (Rr * 0.6 - r) / (Rr * 0.6 - 0.03) : 0.026 - 0.014 * (r - Rr * 0.6) / (Rr * 0.4));
      if (o.discText) wheelText(rv, o.discText, Rr * 0.55, 0.055, xOf, o.discTextC || 0xf2f2f2, 1);
      ring(rv, Rr * 0.86, Rr * 0.9, 0.019, o.discBand || o.rimTextC || 0xf2f2f2, 40);
      ring(rv, Rr * 0.86, Rr * 0.9, -0.019, o.discBand || o.rimTextC || 0xf2f2f2, 40);
    } else {
      // 림: 단면(바깥 비드 → 안쪽 바퀴살 자리)을 돌림 — 깊은 림은 V 모양
      const d = kind === 'tri' ? 0.055 : rd, hw = rimW / 2;
      const prof = [[Rr, -hw], [Rr - 0.004, -hw - 0.0012], [Rr - d * 0.55, -hw - 0.0008], [Rr - d, -0.005], [Rr - d - 0.003, 0], [Rr - d, 0.005], [Rr - d * 0.55, hw + 0.0008], [Rr - 0.004, hw + 0.0012], [Rr, hw], [Rr, -hw]];
      lathe(rv, prof, o.rimC, 44); lathe(rlo, [[Rr, -hw], [Rr - d, 0], [Rr, hw], [Rr, -hw]], o.rimC, 16);
      if (o.rimText && d > 0.03) wheelText(rv, o.rimText, Rr - d * 0.5, Math.min(0.03, d * 0.55), (r) => hw + 0.0008 - (Rr - r) / d * 0.003, o.rimTextC || 0xf2f2f2, 2);
      if (kind === 'tri') {
        // 3스포크: 허브에서 림까지 날개 모양 팔 셋
        for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, r0 = 0.03, r1 = Rr - d + 0.01, L = r1 - r0, m = (r0 + r1) / 2;
          put(rv, new THREE.BoxGeometry(0.018, L, 0.05), mtx(0, Math.cos(a) * m, Math.sin(a) * m, a, 0, 0), o.rimC);
          put(rlo, new THREE.BoxGeometry(0.018, L, 0.05), mtx(0, Math.cos(a) * m, Math.sin(a) * m, a, 0, 0), o.rimC); }
        cylX(rv, 0, 0, 0, 0.045, 0.05, o.rimC, 16);
      } else {
        // 바퀴살: 허브 플랜지 → 림 (좌우 번갈아 · 접선 엮음, 앞 깊은 림은 방사)
        const n = o.spokes || c.spokes, radial = front && kind === 'deep', sc = o.spokeC || 0x1d1e20;
        for (let k = 0; k < n; k++) {
          const s = k % 2 ? 1 : -1, ar = k / n * Math.PI * 2, ah = radial ? ar : ar + (((k >> 1) % 2) ? 1 : -1) * 0.55, rf = front ? 0.022 : 0.026, rr = Rr - d + 0.002;
          const A = new V3(s * 0.032, Math.cos(ah) * rf, Math.sin(ah) * rf), Bp = new V3(s * 0.004, Math.cos(ar) * rr, Math.sin(ar) * rr), dd = new V3().subVectors(Bp, A), L = dd.length();
          const g = new THREE.CylinderGeometry(0.0012, 0.0012, L, 3, 1, true); _q.setFromUnitVectors(_Y, dd.normalize());
          put(tv, g, new THREE.Matrix4().compose(A.add(Bp).multiplyScalar(0.5), _q, new V3(1, 1, 1)), sc);
        }
      }
    }
    const tire = tv.build(), rim = rv.build(); tire.userData.lo = tlo.build(); rim.userData.lo = rlo.build() || 0;
    return { tire, rim };
  }
  return { build, BASE, CLS, WR };
})();
VehModels.addType('bike', () => BikeKit.build({ rimMat: 'chrome' }));
// 스킨 모양 (색 · 부품 · 바퀴 · 글자) — 실제 회사 이름 대신 지어낸 글자만
(() => {
  const S = {
    // 픽시 · 민트 크롬: 클래식 러그 강철 · 크롬 포크 크라운 · 낮은 은색 림 · 크림 옆벽 · 갈색 가죽 안장 · 짧은 플랫 바
    bike_fx_mint: { cls: 'fixie', col: 0x8fd3c0, fin: 'paint', lugs: 0xd7dbde, fork: 0xd7dbde, text: 'LDR', textC: 0xffffff, band: 0xd7dbde, wheel: 'box', rimD: 0.02, rimC: 0xc9cdd1, rimMat: 'chrome', spokeC: 0xb9bec3, spokes: 32,
      wall: 0xd8c69c, bar: 'flat', geo: { bar: 'flat', barW: 0.25, stemL: 0.09, stemA: 5, spacer: 0.03 }, saddleC: 0x8a5a30, gripC: 0x8a5a30, barC: 0xc9cdd1, stemC: 0xc9cdd1, crankC: 0xc9cdd1, chainC: 0x9aa0a6, pedalC: 0x2a2b2d, kickC: 0x9aa0a6 },
    // 로드 · 선셋 오렌지: 둥근 카본 관 · 남색 띠 · 은색 림 브레이크 · 갈색 옆벽 · 남색 바 테이프
    bike_rd_sunset: { cls: 'road', tube: 'round', col: 0xe5672a, fin: 'gloss', fork: 0xe5672a, brake: 'rim', text: 'LDR', textC: 0x1c2a4a, text2: 'ROAD', text2C: 0xffffff, band: 0x1c2a4a, wheel: 'box', rimD: 0.03, rimC: 0x2a2c30, rimText: 'LDR', rimTextC: 0xe5672a,
      spokeC: 0x2a2c30, spokes: 28, wall: 0xb98a55, tapeC: 0x1c2a4a, barC: 0x2a2b2e, stemC: 0x2a2b2e, saddleC: 0x1c2a4a, crankC: 0xb3b8bd, ringC: 0xb3b8bd, chainC: 0x8a8f94, pedalC: 0x1a1a1c, calC: 0xb3b8bd, leverC: 0xb3b8bd, bottle: 0x1c2a4a, kickC: 0x2a2b2e },
    // 하드테일 · 네온 라임: 형광 라임 + 검정 · 검정 포크 · 라임 림 글자 · 라임 그립 고정링
    bike_mtb_lime: { cls: 'mtb', col: 0xb3e21a, fin: 'paint', text: 'TRAIL', textC: 0x161718, text2: 'LDR', text2C: 0x161718, rimC: 0x1b1c1e, rimText: 'LDR', rimTextC: 0xb3e21a, rimD: 0.024, spokeC: 0x1d1e20,
      stanchC: 0x2b2c2f, lowerC: 0x161718, barC: 0x1d1e20, stemC: 0x1d1e20, gripC: 0x161718, clampC: 0xb3e21a, saddleC: 0x161718, saddle2: 0xb3e21a, crankC: 0x2a2b2e, chainC: 0x6a6d70, pedalC: 0x1a1a1c, bottle: 0xb3e21a, kickC: 0x2a2b2e },
    // 픽시 · 바이올렛 페이드 (사진 1): 앞 보라 → 뒤 흰색 · 깊은 카본 림 흰 글자 · 검은 드롭 바
    bike_fx_violet: { cls: 'fixie', tube: 'aero', fade: [0x5a2a9e, 0xf3f1f6, 0.3, -0.32], fin: 'gloss', text: 'LDR', textC: 0x17171a, text2: 'TRACK', text2C: 0x17171a, rimC: 0x141416, rimText: 'LDR TRACK', rimTextC: 0xf4f4f4, rimD: 0.05,
      spokeC: 0x161718, tapeC: 0x161718, barC: 0x161718, stemC: 0x161718, saddleC: 0x161718, crankC: 0x1d1e20, ringC: 0x2a2b2e, chainC: 0x9aa0a6, pedalC: 0x161718, postC: 0x161718, kickC: 0x161718 },
    // 픽시 · 미드나잇 골드: 검은 광택 + 금빛 체인 · 크랭크 · 림 · 금 글자
    bike_fx_gold: { cls: 'fixie', tube: 'aero', col: 0x121214, fin: 'gloss', text: 'LDR', textC: 0xd4a640, text2: 'NOVA', text2C: 0xd4a640, band: 0xd4a640, rimC: 0xc99a35, rimMat: 'chrome', rimText: 'LDR', rimTextC: 0x121214, rimD: 0.04,
      spokeC: 0x161718, tapeC: 0x121214, barC: 0x121214, stemC: 0x121214, saddleC: 0x121214, saddle2: 0xd4a640, crankC: 0xc99a35, ringC: 0xc99a35, cogC: 0xc99a35, chainC: 0xc99a35, pedalC: 0x121214, hubC: 0xc99a35, kickC: 0x121214 },
    // 에어로 로드 · 펄 화이트 (사진 3): 펄 흰 에어로 · 디스크 브레이크 · 검은 깊은 림 흰 글자 · 검은 콕핏
    bike_rd_pearl: { cls: 'road', tube: 'aero2', col: 0xf2f0ea, fin: 'gloss', fork: 0xf2f0ea, postAero: 1, postC: 0xf2f0ea, text: 'LDR', textC: 0x17171a, text2: 'AERO', text2C: 0x8a8f94, rimC: 0x141416, rimText: 'LDR AERO', rimTextC: 0xf4f4f4, rimD: 0.055,
      spokeC: 0x161718, tapeC: 0x161718, barC: 0x161718, stemC: 0x161718, saddleC: 0x161718, crankC: 0x1d1e20, ringC: 0x2a2b2e, chainC: 0x8a8f94, pedalC: 0x161718, bottle: 0x161718, kickC: 0x161718 },
    // 에어로 로드 · 카본 블랙 (사진 4): 무광 카본 · 흰 글자 · 흰 바 테이프 · 흰 안장 · 림 브레이크
    bike_rd_carbon: { cls: 'road', tube: 'aero', col: 0x1a1b1d, fin: 'matte', brake: 'rim', postAero: 1, text: 'LDR', textC: 0xf4f4f4, text2: 'AERO', text2C: 0xf4f4f4, band: 0xf4f4f4, rimC: 0x141416, rimText: 'LDR', rimTextC: 0xf4f4f4, rimD: 0.05,
      spokeC: 0x161718, tapeC: 0xeeeeee, barC: 0x161718, stemC: 0x161718, saddleC: 0xeeeeee, saddle2: 0x161718, crankC: 0x1d1e20, ringC: 0x2a2b2e, chainC: 0x8a8f94, pedalC: 0xeeeeee, calC: 0x1d1e20, bottle: 0xeeeeee, kickC: 0x161718 },
    // XC 풀서스 · 매트 블랙 (사진 5): 무광 검정 풀 서스펜션 · 갈색 옆벽 블록 타이어 · 붉은 포인트
    bike_mtb_xc: { cls: 'mtb', fs: 1, fin: 'matte', col: 0x1b1c1e, text: 'LDR', textC: 0x8a8f94, text2: 'XC', text2C: 0xd2232a, rimC: 0x141416, rimText: 'LDR', rimTextC: 0x8a8f94, wall: 0xb08a5a, spokeC: 0x1d1e20,
      stanchC: 0x2b2c2f, lowerC: 0x1b1c1e, shockC: 0x2a2b2e, linkC: 0x1b1c1e, barC: 0x1d1e20, stemC: 0x1d1e20, gripC: 0x161718, clampC: 0xd2232a, saddleC: 0x161718, crankC: 0x2a2b2e, ringC: 0xd2232a, chainC: 0x6a6d70, pedalC: 0x1a1a1c, hubC: 0xd2232a, kickC: 0x161718 },
    // 에어로 픽시 · 레이싱 레드 (사진 2): 레드 에어로 트랙 · 뒤 디스크 휠 · 앞 3스포크 · 불혼 바
    bike_fx_red: { cls: 'fixie', tube: 'aero2', col: 0xc8141c, fin: 'gloss', fork: 0xc8141c, forkAero: 1, postAero: 1, text: 'LDR', textC: 0xf4f4f4, text2: 'SPRINT', text2C: 0xf4f4f4, band: 0x161718,
      wheelR: 'disc', wheelF: 'tri', rimC: 0x141416, discText: 'LDR', discTextC: 0xc8141c, discBand: 0xf4f4f4, rimText: 'LDR', rimTextC: 0xf4f4f4, bar: 'bull', tapeC: 0x161718, barC: 0x161718, stemC: 0x161718,
      saddleC: 0x161718, saddle2: 0xc8141c, crankC: 0x1d1e20, ringC: 0x2a2b2e, chainC: 0x9aa0a6, pedalC: 0x161718, kickC: 0x161718 },
    // 엔듀로 · 실버 블루 (사진 6): 은색 합금 · 코발트 링크와 뒤 삼각형 · 금빛 스탠션 · 코일 쇼크(주황 스프링) · 넓은 블록 타이어
    bike_mtb_enduro: { cls: 'mtb', fs: 1, coil: 0xe0661c, fin: 'metal', col: 0xb7bcc2, rearC: 0x1f4fb8, linkC: 0x1f4fb8, text: 'ENDURO', textC: 0x1f4fb8, text2: 'LDR', text2C: 0x1d1e20, rimC: 0x141416, rimText: 'LDR', rimTextC: 0x1f4fb8,
      geo: { htA: 64.5, a2c: 0.57, tireW: 0.062, rimW: 0.034 }, spokeC: 0x1d1e20, stanchC: 0xc9a24a, lowerC: 0x161718, shockC: 0x2a2b2e, barC: 0x1d1e20, stemC: 0x1d1e20, gripC: 0x1f4fb8, clampC: 0x1f4fb8,
      saddleC: 0x161718, crankC: 0x2a2b2e, ringC: 0x1f4fb8, chainC: 0x6a6d70, pedalC: 0x1f4fb8, hubC: 0x1f4fb8, kickC: 0x161718 },
  };
  for (const id in S) VehModels.register(id, () => BikeKit.build(S[id]));
})();
