// ============================================================
// 10_dm_knight.js — v37.1 차량 난투 말 「중세기사」 갑옷 (10_dm_modes.js knightOn 이 씌우고 벗김)
//  · 말(마갑): 머리 덮개(챈프론 — 눈 가리개 · 귀 덮개 · 이마 장식과 뿔) · 목 비늘판(크리넷 7장 + 목 아래 팀 색 천)
//        · 가슴판(페이트럴 — 가운데 능선 · 볼록 장식 둘) · 엉덩이판(크루퍼 — 등줄 · 꼬리 구멍 · 장식) · 꼬리 덮개
//        · 엉덩이 양옆 팀 색 마의(톱니 끝 · 금 십자) · 높은 전투 안장 · 기사창(팀 색 줄 · 손 가리개 · 삼각 깃발)
//    말 몸의 타원체들(05_models_veh.js buildHorse 와 같은 치수)에 안에서 밖으로 광선을 쏘아 겉면을 찾고, 그 위에 판을 펴므로 몸에 딱 붙는다
//  · 사람(판금 갑옷): 몸 뼈대(04_body.js)에 묶인 스킨드 메시 하나 — 말 타는 자세 그대로 팔다리를 따라 움직이고 그리기는 2번
//        투구(사냥개 얼굴 면갑 · 눈 틈 · 숨구멍 · 볏 · 팀 색 깃털) · 목가리개 · 흉갑(가운데 능선 · 겨드랑이 파임) · 허리 비늘판
//        · 넓적다리 앞판 · 어깨판(덮개 + 3장) · 위팔 · 팔꿈치(날개) · 아래팔 · 장갑 · 넓적다리 · 무릎(날개) · 정강이 · 발등 비늘판 · 왼팔 방패
//    치수는 몸 프로필(04_body.js TORSO · ARM · LEG · 머리 타원)에 옷 두께만큼 띄움 — 지오메트리 · 재질은 팀마다 한 번 만들어 모두 같이 씀 (지우지 않음)
// ============================================================
const Knight = (() => {
  const V3 = THREE.Vector3;
  const STEEL = 0xa7b0ba, STEEL2 = 0x8c959f, DARK = 0x1c1f23, GOLD = 0xd9b04a, LEATH = 0x40261a, LEATH2 = 0x2c190f, SLIT = 0x050607, WHITE = 0xf1ede2;
  let MAT = null;
  function mats() {
    if (MAT) return MAT;
    const env = Models.env || null;
    const metal = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.8, roughness: 0.32, envMap: env, envMapIntensity: 1.1, side: THREE.DoubleSide });
    const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.85, envMap: env, envMapIntensity: 0.3, side: THREE.DoubleSide });
    const sMetal = metal.clone(), sCloth = cloth.clone(); sMetal.skinning = sCloth.skinning = true;
    MAT = { metal, cloth, sMetal, sCloth }; return MAT;
  }
  // ---------- 정점 묶음 (위치 · 법선 · 색 · 뼈) ----------
  class GB {
    constructor() { this.p = []; this.n = []; this.c = []; this.b = []; }
    add(g, m, col, bone = -1, W = null) {
      g = g.index ? g.toNonIndexed() : g.clone();
      if (m) g.applyMatrix4(m); if (W) g.applyMatrix4(W);
      if (!g.attributes.normal) g.computeVertexNormals();
      const P = g.attributes.position.array, N = g.attributes.normal.array, C = new THREE.Color(col);
      for (let i = 0; i < P.length; i += 3) { this.p.push(P[i], P[i + 1], P[i + 2]); this.n.push(N[i], N[i + 1], N[i + 2]); this.c.push(C.r, C.g, C.b); if (bone >= 0) this.b.push(bone); }
      g.dispose(); return this;
    }
  }
  // 묶음 여럿 → 지오메트리 하나 (묶음마다 재질 그룹 0, 1, …) · skin: 뼈 번호를 skinIndex 로
  function build(list, skin) {
    const g = new THREE.BufferGeometry(), p = [], n = [], c = [], si = [], sw = []; let at = 0;
    list.forEach((gb, i) => {
      const cnt = gb.p.length / 3; if (!cnt) return;
      for (let k = 0; k < gb.p.length; k++) { p.push(gb.p[k]); n.push(gb.n[k]); c.push(gb.c[k]); }
      if (skin) for (let k = 0; k < cnt; k++) { si.push(gb.b[k], 0, 0, 0); sw.push(1, 0, 0, 0); }
      g.addGroup(at, cnt, i); at += cnt;
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); }
    g.computeBoundingSphere(); return g;
  }
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new V3(), _up = new V3(0, 1, 0);
  const mtx = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'XYZ')), _s.set(sx, sy, sz));
  // y 축을 dir 방향으로 돌려 pos 에 놓는 행렬 (원기둥 · 원뿔 · 고리를 어떤 방향으로든)
  const along = (pos, dir, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromUnitVectors(_up, dir.clone().normalize()), new V3(sx, sy, sz));
  // 격자 면 (f(i, j, out) — i: 0..nu, j: 0..nv) · keep(i, j): 칸을 남길지 (꼬리 구멍 등)
  function grid(nu, nv, f, keep) {
    const pos = [], idx = [], v = new V3();
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { f(i, j, v); pos.push(v.x, v.y, v.z); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (keep && !keep(i, j)) continue;
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 점들을 잇는 둥근 테 (판 가장자리를 말아 붙인 테 · 금 테)
  function roll(gb, pts, r, col, closed = false, bone = -1, W = null) {
    if (pts.length < 2) return;
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), Math.max(6, pts.length * 2), r, 5, closed);
    gb.add(g, null, col, bone, W); g.dispose();
  }
  const ball = (gb, pos, r, col, sx = 1, sy = 1, sz = 1, bone = -1, W = null) => { const g = new THREE.SphereGeometry(r, 8, 6); gb.add(g, mtx(pos.x, pos.y, pos.z, 0, 0, 0, sx, sy, sz), col, bone, W); g.dispose(); };
  const lerp1 = (a, b, t) => a + (b - a) * t, sst = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

  // ================= 말 =================
  // 말 몸 타원체 (05_models_veh.js buildHorse: 몸통 · 가슴 · 엉덩이 · 배) — [중심 x, y, z, 반지름 x, y, z]
  const HE = [[0, 1.28, -0.05, 0.36, 0.38, 0.78], [0, 1.31, 0.55, 0.34, 0.37, 0.4], [0, 1.34, -0.68, 0.36, 0.37, 0.44], [0, 1.12, -0.05, 0.3, 0.2, 0.6]];
  // o 에서 d(단위) 방향으로 몸 겉면까지 거리 (몸 안에서 쏨 — 타원체들 중 가장 먼 출구)
  function hit(o, d) {
    let best = 0;
    for (const [cx, cy, cz, rx, ry, rz] of HE) {
      const ox = (o.x - cx) / rx, oy = (o.y - cy) / ry, oz = (o.z - cz) / rz, dx = d.x / rx, dy = d.y / ry, dz = d.z / rz;
      const a = dx * dx + dy * dy + dz * dz, b = 2 * (ox * dx + oy * dy + oz * dz), c = ox * ox + oy * oy + oz * oz - 1, D = b * b - 4 * a * c;
      if (D < 0) continue; const t = (-b + Math.sqrt(D)) / (2 * a); if (t > best) best = t;
    }
    return best;
  }
  const _d = new V3();
  // 엉덩이판(크루퍼): 엉덩이 중심에서 뒤(-z)를 축으로 γ(축에서 벌어진 각) · β(축을 도는 각, 0 = 위) — 아래(뒷다리 사이)는 비움, 꼬리 자리는 구멍
  const C3 = new V3(0, 1.34, -0.68), CR = { g0: 0.16, g1: 2.12, b: 1.92, cl: 0.032 };
  function cruPt(g, b, cl, out) {
    _d.set(Math.sin(g) * Math.sin(b), Math.sin(g) * Math.cos(b), -Math.cos(g));
    return out.copy(C3).addScaledVector(_d, hit(C3, _d) + cl);
  }
  // 가슴판(페이트럴): 높이 y 의 가로 단면에서 (0, y, 0.45) 로부터 수평 방향 α — 위 끝은 목 아래로 낮고 옆으로 갈수록 높게
  const PY = { a: 1.75, cl: 0.036 };
  const peyTop = (a) => 1.28 + 0.24 * sst((Math.abs(a) - 0.3) / 0.9), peyBot = (a) => 1.0 + 0.08 * Math.pow(a / PY.a, 2);
  function peyPt(a, y, cl, out) {
    const o = new V3(0, y, 0.45); _d.set(Math.sin(a), 0, Math.cos(a));
    return out.copy(o).addScaledVector(_d, hit(o, _d) + cl + 0.012 * Math.exp(-((a / 0.16) ** 2)));   // 가운데 능선
  }
  // 목 (목 그룹 좌표 — 기준점 (0, 1.5, 0.72)): 축 A→B, 반지름 0.23 → 0.15 · n: 갈기 쪽(위 뒤) · x: 옆
  const NA = new V3(0, -0.05, -0.04), NB = new V3(0, 0.6, 0.42), ND = NB.clone().sub(NA), NL = ND.length(); ND.normalize();
  const NN = new V3(0, ND.z, -ND.y), NX = new V3(1, 0, 0);
  const neckPt = (t, f, r, out) => out.copy(NA).addScaledVector(ND, NL * t).addScaledVector(NN, r * Math.cos(f)).addScaledVector(NX, r * Math.sin(f));
  const neckR = (t) => lerp1(0.23, 0.15, t);
  // 머리 (목 그룹 좌표): 정수리 P0 → 코끝 P1, 반지름 0.15 → 0.095 · hn: 이마 쪽
  const H0 = new V3(0, 0.66, 0.4), H1 = new V3(0, 0.4, 0.86), HD = H1.clone().sub(H0), HL = HD.length(); HD.normalize();
  const HN = new V3(0, HD.z, -HD.y);   // 이마 쪽 (위 · 앞)
  const headPt = (t, f, r, out) => out.copy(H0).addScaledVector(HD, HL * t).addScaledVector(HN, r * Math.cos(f)).addScaledVector(NX, r * Math.sin(f));
  const headR = (t) => lerp1(0.15, 0.095, t) + 0.018 * sst((t - 0.8) / 0.2);   // 코 끝은 주둥이가 불룩

  const HORSE = {};
  function horseGeo(TC) {
    if (HORSE[TC]) return HORSE[TC];
    const v = new V3(), w = new V3();
    // ----- 몸 (P.body) -----
    const bm = new GB(), bc = new GB();
    // 엉덩이판
    const NU = 34, NV = 22, gOf = (j) => lerp1(CR.g0, CR.g1, j / NV), bOf = (i) => lerp1(-CR.b, CR.b, i / NU);
    const tailHole = (i, j) => !(Math.abs(bOf(i + 0.5)) < 0.34 && gOf(j + 0.5) < 0.52);
    bm.add(grid(NU, NV, (i, j, o) => cruPt(gOf(j), bOf(i), CR.cl, o), tailHole), null, STEEL);
    const edge = (fn, n) => { const a = []; for (let k = 0; k <= n; k++) a.push(fn(k / n, new V3())); return a; };
    roll(bm, edge((t, o) => cruPt(CR.g1, lerp1(-CR.b, CR.b, t), CR.cl + 0.004, o), 30), 0.014, GOLD);   // 앞 끝 (안장 뒤)
    for (const s of [-1, 1]) roll(bm, edge((t, o) => cruPt(lerp1(CR.g0 + 0.1, CR.g1, t), s * CR.b, CR.cl + 0.004, o), 22), 0.012, GOLD);   // 아래 끝
    roll(bm, edge((t, o) => cruPt(lerp1(0.54, CR.g1 - 0.04, t), 0, CR.cl + 0.01, o), 18), 0.011, STEEL2);   // 등줄
    roll(bm, [-0.34, -0.2, 0, 0.2, 0.34].map((b) => cruPt(0.54, b, CR.cl + 0.004, new V3())), 0.01, STEEL2);   // 꼬리 구멍 테
    for (const [g, b] of [[1.15, 1.15], [1.15, -1.15], [1.62, 0.62], [1.62, -0.62], [0.95, 0.4], [0.95, -0.4]]) {   // 금 장식 (둥근 판 + 가운데 못)
      cruPt(g, b, CR.cl, v); cruPt(g, b, CR.cl + 0.3, w); const n = w.sub(v).normalize();
      bm.add(new THREE.CylinderGeometry(0.06, 0.066, 0.014, 14), along(v.clone().addScaledVector(n, 0.006), n), GOLD);
      bm.add(new THREE.ConeGeometry(0.02, 0.05, 8), along(v.clone().addScaledVector(n, 0.035), n), STEEL);
    }
    // 엉덩이 양옆 팀 색 마의: 엉덩이판 아래 끝에서 늘어뜨림 · 끝은 톱니 · 금 테 · 금 십자
    for (const s of [-1, 1]) {
      const NT = 26, top = [], bot = [];
      for (let i = 0; i <= NT; i++) {
        const p = cruPt(lerp1(0.42, CR.g1 - 0.04, i / NT), s * (CR.b - 0.04), CR.cl - 0.006, new V3());
        top.push(p); bot.push(new V3(p.x + s * 0.05, (i % 2 ? 0.86 : 0.76) + 0.05 * (i / NT), p.z));
      }
      bc.add(grid(NT, 4, (i, j, o) => o.lerpVectors(top[i], bot[i], j / 4)), null, TC);
      roll(bc, bot.map((p) => p.clone().add(new V3(s * 0.002, 0, 0))), 0.008, GOLD);
      const m = top[NT >> 1].clone().lerp(bot[NT >> 1], 0.5); m.x += s * 0.03;   // 금 십자
      bc.add(new THREE.BoxGeometry(0.012, 0.2, 0.05), mtx(m.x, m.y, m.z), GOLD); bc.add(new THREE.BoxGeometry(0.012, 0.05, 0.16), mtx(m.x, m.y + 0.03, m.z), GOLD);
    }
    // 가슴판
    const PU = 36, PV = 10, aOf = (i) => lerp1(-PY.a, PY.a, i / PU);
    bm.add(grid(PU, PV, (i, j, o) => { const a = aOf(i); return peyPt(a, lerp1(peyBot(a), peyTop(a), j / PV), PY.cl, o); }), null, STEEL);
    roll(bm, edge((t, o) => { const a = lerp1(-PY.a, PY.a, t); return peyPt(a, peyTop(a), PY.cl + 0.004, o); }, 34), 0.014, GOLD);
    roll(bm, edge((t, o) => { const a = lerp1(-PY.a, PY.a, t); return peyPt(a, peyBot(a), PY.cl + 0.004, o); }, 34), 0.014, GOLD);
    for (const s of [-1, 1]) {
      roll(bm, edge((t, o) => peyPt(s * PY.a, lerp1(peyBot(s * PY.a), peyTop(s * PY.a), t), PY.cl + 0.004, o), 8), 0.011, STEEL2);
      const a = s * 0.56; peyPt(a, 1.16, PY.cl, v); const n = new V3(Math.sin(a), 0, Math.cos(a));   // 볼록 장식 (보스)
      bm.add(new THREE.SphereGeometry(0.095, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), along(v.clone(), n, 1, 0.5, 1), STEEL);
      bm.add(new THREE.TorusGeometry(0.095, 0.011, 6, 24), along(v.clone(), n).multiply(mtx(0, 0, 0, Math.PI / 2)), GOLD);
      bm.add(new THREE.ConeGeometry(0.018, 0.05, 8), along(v.clone().addScaledVector(n, 0.06), n), GOLD);
    }
    // 몸통 가운데 팀 색 마의 (안장 밑 — 가슴판과 엉덩이판 사이를 덮고 옆으로 늘어짐 · 금 테)
    const BC = new V3(0, 1.28, 0), blPt = (z, b, o) => { BC.z = z; _d.set(Math.sin(b), Math.cos(b), 0); return o.copy(BC).addScaledVector(_d, hit(BC, _d) + 0.022); }, BLB = 1.62;
    const BZ1 = 0.6;   // 앞쪽은 목 밑동 속으로 들어가 가려짐
    bc.add(grid(20, 12, (i, j, o) => blPt(lerp1(-0.5, BZ1, j / 12), lerp1(-BLB, BLB, i / 20), o)), null, TC);
    for (const s of [-1, 1]) roll(bc, edge((t, o) => blPt(lerp1(-0.5, BZ1, t), s * BLB, o).add(new V3(s * 0.004, 0, 0)), 12), 0.01, GOLD);
    bc.add(new THREE.BoxGeometry(0.72, 0.06, 0.79), mtx(0, 1.645, -0.055), new THREE.Color(TC).multiplyScalar(0.55).getHex());   // 안장 깔개 판 (말 스킨의 깔개를 덮음)
    for (const s of [-1, 1]) roll(bc, [new V3(s * 0.362, 1.676, -0.45), new V3(s * 0.362, 1.676, 0.34)], 0.008, GOLD);
    // 높은 전투 안장: 뒤 받침(칸틀)은 허리를 감싸고, 앞(포멀)은 좁고 낮게 · 가죽 + 금 테 + 팀 색 앞판
    const SC = new V3(0, 0, -0.06), sad = (r0, a0, a1, y0, y1, flare) => grid(14, 4, (i, j, o) => { const a = lerp1(a0, a1, i / 14), t = j / 4, r = r0 + flare * t * t; return o.set(Math.sin(a) * r, lerp1(y0, y1, t), SC.z + Math.cos(a) * r); });
    bc.add(sad(0.3, Math.PI - 1.05, Math.PI + 1.05, 1.68, 1.98, 0.06), null, LEATH);
    roll(bc, edge((t, o) => { const a = lerp1(Math.PI - 1.05, Math.PI + 1.05, t); return o.set(Math.sin(a) * 0.362, 1.98, SC.z + Math.cos(a) * 0.362); }, 14), 0.012, GOLD);
    bc.add(sad(0.3, -0.36, 0.36, 1.7, 1.88, 0.04), null, TC);
    roll(bc, edge((t, o) => { const a = lerp1(-0.36, 0.36, t); return o.set(Math.sin(a) * 0.342, 1.88, SC.z + Math.cos(a) * 0.342); }, 8), 0.011, GOLD);
    const body = build([bm, bc]);
    // ----- 목 · 머리 (P.neck) -----
    const nm = new GB(), nc = new GB();
    // 목 비늘판 7장: 갈기 위로 불룩 (갈기를 덮음) · 판마다 끝을 조금 들어 다음 판이 밑으로 들어가 보이게 · 금 못
    const off = (f) => 0.028 + 0.07 * Math.pow(Math.max(0, Math.cos(f)), 3), FM = 1.32;
    for (let k = 0; k < 7; k++) {
      const t0 = -0.08 + k * 0.149, t1 = t0 + 0.172;
      nm.add(grid(16, 2, (i, j, o) => { const t = lerp1(t0, t1, j / 2), f = lerp1(-FM, FM, i / 16); return neckPt(t, f, neckR(t) + off(f) + 0.012 * (j / 2), o); }), null, k % 2 ? STEEL : 0x9ea7b1);
      roll(nm, edge((u, o) => { const f = lerp1(-FM, FM, u); return neckPt(t1, f, neckR(t1) + off(f) + 0.014, o); }, 14), 0.006, STEEL2);
      for (const f of [-0.8, 0, 0.8]) ball(nm, neckPt((t0 + t1) / 2, f, neckR((t0 + t1) / 2) + off(f) + 0.012, v), 0.011, GOLD);
    }
    for (const s of [-1, 1]) roll(nm, edge((u, o) => neckPt(lerp1(-0.08, 0.97, u), s * FM, neckR(lerp1(-0.08, 0.97, u)) + off(FM) + 0.004, o), 12), 0.012, GOLD);
    // 목 아래 팀 색 천 (목을 감쌈)
    nc.add(grid(18, 8, (i, j, o) => { const t = lerp1(-0.15, 0.9, j / 8), f = lerp1(FM - 0.05, Math.PI * 2 - FM + 0.05, i / 18); return neckPt(t, f, neckR(t) + 0.02, o); }), null, TC);
    // 머리 덮개 (챈프론): 이마 · 코는 넓게, 눈 옆은 좁게 (눈 가리개 자리)
    const fM = (t) => 1.42 - 0.54 * Math.exp(-(((t - 0.28) / 0.12) ** 2)), HC = 0.02;
    nm.add(grid(16, 18, (i, j, o) => { const t = lerp1(-0.04, 0.9, j / 18), f = lerp1(-1, 1, i / 16) * fM(t); return headPt(t, f, headR(t) + HC, o); }), null, STEEL);
    for (const s of [-1, 1]) roll(nm, edge((u, o) => { const t = lerp1(-0.04, 0.9, u); return headPt(t, s * fM(t), headR(t) + HC + 0.003, o); }, 20), 0.009, GOLD);
    roll(nm, edge((u, o) => headPt(0.9, lerp1(-1, 1, u) * fM(0.9), headR(0.9) + HC + 0.003, o), 10), 0.009, GOLD);
    roll(nm, edge((u, o) => headPt(-0.04, lerp1(-1, 1, u) * fM(-0.04), headR(-0.04) + HC + 0.003, o), 10), 0.009, GOLD);
    roll(nm, edge((u, o) => headPt(lerp1(0.05, 0.86, u), 0, headR(lerp1(0.05, 0.86, u)) + HC + 0.008, o), 10), 0.008, STEEL2);   // 콧등 능선
    for (const s of [-1, 1]) {
      // 눈 가리개: 눈 둘레를 바깥으로 벌어진 깔때기 + 금 테
      const eye = new V3(s * 0.115, 0.63, 0.55), ax = H0.clone().addScaledVector(HD, eye.clone().sub(H0).dot(HD)), e = eye.clone().sub(ax).normalize();
      nm.add(new THREE.CylinderGeometry(0.056, 0.04, 0.05, 14, 1, true), along(eye.clone().addScaledVector(e, 0.012), e), STEEL);
      nm.add(new THREE.TorusGeometry(0.056, 0.007, 6, 20), along(eye.clone().addScaledVector(e, 0.037), e).multiply(mtx(0, 0, 0, Math.PI / 2)), GOLD);
      // 귀 덮개: 귀를 감싼 원뿔 통
      const eb = new V3(s * 0.06, 0.74, 0.38), ed = new V3(s * 0.02, 0.14, -0.02).normalize();
      nm.add(new THREE.CylinderGeometry(0.03, 0.05, 0.1, 10, 1, true), along(eb.clone().addScaledVector(ed, 0.04), ed), STEEL);
      nm.add(new THREE.TorusGeometry(0.05, 0.006, 5, 14), along(eb.clone().addScaledVector(ed, -0.01), ed).multiply(mtx(0, 0, 0, Math.PI / 2)), GOLD);
    }
    // 이마 장식 + 뿔 (앞으로)
    headPt(0.1, 0, headR(0.1) + HC + 0.004, v); const sp = HN.clone().add(new V3(0, 0, 0.35)).normalize();
    nm.add(new THREE.CylinderGeometry(0.052, 0.056, 0.014, 16), along(v.clone(), HN), GOLD);
    nm.add(new THREE.ConeGeometry(0.022, 0.17, 10), along(v.clone().addScaledVector(sp, 0.09), sp), STEEL);
    nm.add(new THREE.TorusGeometry(0.024, 0.006, 5, 12), along(v.clone().addScaledVector(sp, 0.012), sp).multiply(mtx(0, 0, 0, Math.PI / 2)), GOLD);
    const neck = build([nm, nc]);
    // ----- 꼬리 덮개 (P.tail — 기준점에서 꼬리 뿌리) -----
    const tm = new GB(), ta = new V3(0, 0.02, 0), tb = new V3(0, -0.3, -0.16), td = tb.clone().sub(ta);
    tm.add(new THREE.CylinderGeometry(0.082, 0.088, td.length() * 0.75, 12, 1, true), along(ta.clone().addScaledVector(td, 0.375), td.clone().multiplyScalar(-1)), STEEL);
    tm.add(new THREE.TorusGeometry(0.088, 0.008, 5, 16), along(ta.clone().addScaledVector(td, 0.75), td).multiply(mtx(0, 0, 0, Math.PI / 2)), GOLD);
    const tail = build([tm]);
    // ----- 기사창 (손에 쥔 자리 = 원점, +z 앞) -----
    const lm = new GB(), lc = new GB(), Z = (z) => new V3(0, 0, z), zAx = new V3(0, 0, 1);
    const seg = (gb, z0, z1, r0, r1, col, n = 10) => gb.add(new THREE.CylinderGeometry(r1, r0, z1 - z0, n), along(Z((z0 + z1) / 2), zAx), col);
    seg(lc, -0.6, -0.12, 0.036, 0.042, TC); seg(lc, -0.12, 0.12, 0.047, 0.047, LEATH2);   // 뒤 자루 · 손잡이 (가죽 감기)
    for (let k = 0; k < 5; k++) roll(lc, [Z(-0.1 + k * 0.05).add(new V3(0.048, 0, 0)), Z(-0.085 + k * 0.05).add(new V3(0, 0.048, 0)), Z(-0.07 + k * 0.05).add(new V3(-0.048, 0, 0))], 0.006, LEATH);
    lm.add(new THREE.CylinderGeometry(0.135, 0.05, 0.2, 18, 1, true), along(Z(0.24), Z(-1)), STEEL);   // 손 가리개 (뱀플레이트)
    lm.add(new THREE.TorusGeometry(0.135, 0.009, 6, 26), mtx(0, 0, 0.14), GOLD);
    const SZ = [0.3, 2.86], nS = 9;
    for (let k = 0; k < nS; k++) { const z0 = lerp1(SZ[0], SZ[1], k / nS), z1 = lerp1(SZ[0], SZ[1], (k + 1) / nS); seg(lc, z0, z1, lerp1(0.056, 0.03, k / nS), lerp1(0.056, 0.03, (k + 1) / nS), k % 2 ? WHITE : TC); }
    seg(lm, 2.84, 2.92, 0.036, 0.036, GOLD); lm.add(new THREE.ConeGeometry(0.04, 0.36, 4), along(Z(3.1), zAx), STEEL);   // 창날
    // 삼각 깃발 (제비꼬리): 창날 아래에서 뒤로 나부낌
    const fl = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.52, -0.02), new THREE.Vector2(-0.38, -0.11), new THREE.Vector2(-0.56, -0.2), new THREE.Vector2(0, -0.2)]);
    const flg = new THREE.ShapeGeometry(fl); flg.rotateY(-Math.PI / 2); lc.add(flg, mtx(0, 0.03, 2.78), TC); flg.dispose();
    roll(lc, [Z(2.78).add(new V3(0, 0.03, 0)), Z(2.26).add(new V3(0, 0.01, 0)), Z(2.4).add(new V3(0, -0.08, 0)), Z(2.22).add(new V3(0, -0.17, 0)), Z(2.78).add(new V3(0, -0.17, 0))], 0.006, GOLD);
    const lance = build([lm, lc]);
    return (HORSE[TC] = { body, neck, tail, lance });
  }
  // 말 하나에 씌울 그룹들 (지오메트리 · 재질은 같이 씀)
  function horse(TC) {
    const G0 = horseGeo(TC), M = mats(), mk = (g) => { const o = new THREE.Mesh(g, [M.metal, M.cloth]); o.castShadow = true; o.receiveShadow = false; const grp = new THREE.Group(); grp.add(o); return grp; };
    return { body: mk(G0.body), neck: mk(G0.neck), tail: mk(G0.tail), lance: mk(G0.lance) };
  }

  // ================= 사람 (몸 뼈대에 묶인 판금 갑옷) =================
  const RIDER = {};
  function riderGeo(TC) {
    if (RIDER[TC]) return RIDER[TC];
    const BP = Body.bindPose(), BI = Body.BI, gm = new GB(), gc = new GB();
    // 뼈 로컬에서 만든 지오메트리를 바인드 자세로 옮겨 그 뼈에 묶음
    const A = (gb, bone, geo, m, col) => { gb.add(geo, m, col, BI[bone], BP.M[bone]); geo.dispose(); };
    const R = (gb, bone, pts, r, col, closed) => roll(gb, pts, r, col, closed, BI[bone], BP.M[bone]);
    const B = (gb, bone, p, r, col, sx, sy, sz) => ball(gb, p, r, col, sx, sy, sz, BI[bone], BP.M[bone]);
    const ring = (n, f) => { const a = []; for (let k = 0; k < n; k++) a.push(f(k / n * Math.PI * 2, new V3())); return a; };
    // ----- 투구 (머리 뼈: 머리 중심 (0, 0.072, 0)) — 사냥개 얼굴 면갑(앞으로 뾰족) · 눈 틈 · 숨구멍 · 볏 · 금 테 · 팀 색 깃털 -----
    const HP = [[0.001, 0.222], [0.04, 0.217], [0.07, 0.203], [0.09, 0.182], [0.103, 0.155], [0.11, 0.122], [0.113, 0.088], [0.113, 0.05], [0.11, 0.012], [0.104, -0.025], [0.097, -0.055], [0.092, -0.078]];
    const HSX = 0.88, HSZ = 1.06, HZ = -0.004, hR = (y) => { for (let k = 1; k < HP.length; k++) if (y >= HP[k][1]) { const a = HP[k], b = HP[k - 1], t = (y - a[1]) / (b[1] - a[1]); return lerp1(a[0], b[0], t); } return HP[HP.length - 1][0]; };
    const hPt = (y, a, off, o) => { const r = hR(y) + off; return o.set(Math.sin(a) * r * HSX, y, HZ + Math.cos(a) * r * HSZ); };
    A(gm, 'head', new THREE.LatheGeometry(HP.map(([r, y]) => new THREE.Vector2(r, y)), 28), mtx(0, 0, HZ, 0, 0, 0, HSX, 1, HSZ), STEEL);
    A(gm, 'head', new THREE.CylinderGeometry(0.1145, 0.1145, 0.014, 18, 1, true, -0.85, 1.7), mtx(0, 0.097, HZ, 0, 0, 0, HSX, 1, HSZ), SLIT);   // 눈 틈
    A(gm, 'head', new THREE.CylinderGeometry(0.117, 0.117, 0.012, 18, 1, true, -0.95, 1.9), mtx(0, 0.112, HZ, 0, 0, 0, HSX, 1, HSZ), STEEL2);   // 눈썹 테
    A(gm, 'head', new THREE.BoxGeometry(0.012, 0.03, 0.012), mtx(0, 0.097, HZ + 0.113 * HSZ + 0.004), STEEL);
    A(gm, 'head', new THREE.ConeGeometry(0.064, 0.09, 16), mtx(0, 0.045, 0.104 + 0.045, Math.PI / 2, 0, 0, 1, 1, 0.75), STEEL);   // 면갑 (부리) — 꼭짓점 +z
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {   // 숨구멍
      const f = 0.18 + k * 0.17, rr = 0.064 * (1 - f) * 0.98, a = 0.95;
      B(gm, 'head', new V3(s * Math.sin(a) * rr, 0.045 + Math.cos(a) * rr * 0.75, 0.104 + 0.09 * f), 0.0065, SLIT);
    }
    R(gm, 'head', [[0.15, 1], [0.185, 1], [0.21, 1], [0.222, 0], [0.21, -1], [0.185, -1], [0.15, -1], [0.11, -1]].map(([y, s]) => { const r = hR(y); return new V3(0, y + (s === 0 ? 0.008 : 0), HZ + s * (r * HSZ + 0.008)); }), 0.008, STEEL2);   // 볏
    R(gm, 'head', ring(30, (a, o) => hPt(-0.04, a, 0.006, o)), 0.0065, GOLD, true);   // 금 테 + 못
    for (let k = 0; k < 10; k++) B(gm, 'head', hPt(-0.022, (k + 0.5) / 10 * Math.PI * 2, 0.005, new V3()), 0.006, GOLD);
    A(gm, 'head', new THREE.CylinderGeometry(0.014, 0.016, 0.05, 8), mtx(0, 0.228, -0.035, -0.45), GOLD);   // 깃털 꽂이
    for (let k = 0; k < 9; k++) {   // 팀 색 깃털 (위로 솟았다가 뒤로 늘어짐) — 끝은 흰색
      const t = k / 8, p0 = new V3(0, 0.25, -0.04), p1 = new V3(0, 0.36, -0.13), p2 = new V3(0, 0.25, -0.34);
      const p = new V3().addScaledVector(p0, (1 - t) ** 2).addScaledVector(p1, 2 * t * (1 - t)).addScaledVector(p2, t * t);
      const tg = new V3().addScaledVector(p1.clone().sub(p0), 2 * (1 - t)).addScaledVector(p2.clone().sub(p1), 2 * t).normalize();
      const sc = 0.7 + 0.6 * Math.sin(t * Math.PI);
      A(gc, 'head', new THREE.SphereGeometry(0.05, 8, 6), along(p, tg, 0.6 * sc, 1.25 * sc, 0.6 * sc * 1.25), k > 6 ? WHITE : TC);
    }
    // ----- 목가리개: 목 뼈(투구 아래 고리 3겹) + 가슴 뼈(어깨 위로 퍼짐) -----
    for (let k = 0; k < 3; k++) A(gm, 'neck', new THREE.CylinderGeometry(0.08 + k * 0.004, 0.084 + k * 0.004, 0.024, 18, 1, true), mtx(0, 0.012 - k * 0.019, -0.012, 0, 0, 0, 1, 1, 0.92), k ? STEEL2 : STEEL);
    const gor = new THREE.LatheGeometry([[0.215, 0.186], [0.19, 0.205], [0.155, 0.222], [0.12, 0.237], [0.098, 0.25]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
    { const P = gor.attributes.position; for (let k = 0; k < P.count; k++) { const y = P.getY(k), f = lerp1(0.58, 0.86, (y - 0.186) / 0.064); P.setZ(k, P.getZ(k) * f - 0.012); } gor.computeVertexNormals(); }
    A(gm, 'chest', gor, null, STEEL);
    R(gm, 'chest', ring(32, (a, o) => o.set(Math.sin(a) * 0.217, 0.185, Math.cos(a) * 0.217 * 0.58 - 0.012)), 0.007, GOLD, true);
    // ----- 흉갑 (가슴 뼈: 세계 y 1.25 · z -0.005) — 몸 프로필 + 옷 두께 · 앞은 불룩 · 가운데 능선 · 겨드랑이는 파임 -----
    const TOR = [[0.95, 0.170, 0.100, 0.126, 0], [1.00, 0.165, 0.100, 0.116, 0], [1.05, 0.156, 0.100, 0.100, 0], [1.12, 0.150, 0.106, 0.093, 0], [1.20, 0.157, 0.114, 0.095, 0], [1.27, 0.167, 0.124, 0.099, 0],
      [1.34, 0.175, 0.128, 0.103, 0], [1.40, 0.181, 0.118, 0.104, -0.004], [1.445, 0.184, 0.098, 0.096, -0.008], [1.48, 0.148, 0.076, 0.080, -0.012]];
    const tor = (y) => { for (let k = 1; k < TOR.length; k++) if (y <= TOR[k][0]) { const a = TOR[k - 1], b = TOR[k], t = (y - a[0]) / (b[0] - a[0]); return [1, 2, 3, 4].map((q) => lerp1(a[q], b[q], t)); } return TOR[TOR.length - 1].slice(1); };
    const cuiPt = (Y, a, extra, o) => {
      const [wd, f, b, dz] = tor(Y), ca = Math.cos(a), sa = Math.sin(a);
      const pit = 0.05 * sst((Y - 1.35) / 0.09) * Math.pow(sa, 4);   // 겨드랑이 파임
      const dS = 0.022 + extra, dF = 0.032 + extra, dB = 0.026 + extra, d = dS + (ca > 0 ? dF - dS : dB - dS) * ca * ca;
      const bul = ca > 0 ? ca * (0.016 * Math.exp(-((sa / 0.42) ** 2)) * sst((Y - 1.12) / 0.12) * (1 - sst((Y - 1.4) / 0.06)) + 0.006 * Math.exp(-((sa / 0.06) ** 2))) : 0;
      return o.set(sa * (wd + d - pit), Y - 1.25, dz + 0.005 + ca * ((ca > 0 ? f : b) + d) + bul * (ca > 0 ? 1 : 0));
    };
    const CY0 = 1.11, CY1 = 1.452;
    A(gm, 'chest', grid(44, 12, (i, j, o) => cuiPt(lerp1(CY0, CY1, j / 12), i / 44 * Math.PI * 2, 0, o)), null, STEEL);
    R(gm, 'chest', ring(44, (a, o) => cuiPt(CY1, a, 0.003, o)), 0.008, GOLD, true);
    R(gm, 'chest', ring(44, (a, o) => cuiPt(CY0, a, 0.003, o)), 0.008, STEEL2, true);
    R(gm, 'chest', [...Array(9)].map((_, k) => cuiPt(lerp1(1.16, 1.43, k / 8), 0, 0.004, new V3())), 0.005, STEEL2);   // 가운데 능선 테
    // 허리 비늘판 3장 (허리 뼈: 세계 y 1.07) — 아래로 갈수록 조금씩 벌어짐
    for (let k = 0; k < 3; k++) {
      const y0 = 1.125 - k * 0.04, y1 = y0 - 0.05, ex = 0.006 + k * 0.007;
      const fp = (Y, a, o) => { const q = cuiPt(Y, a, ex, o); q.y = Y - 1.07; q.z += 0; return q; };
      A(gm, 'spine', grid(40, 2, (i, j, o) => fp(lerp1(y0, y1, j / 2), i / 40 * Math.PI * 2, o)), null, k % 2 ? STEEL2 : STEEL);
      R(gm, 'spine', ring(40, (a, o) => fp(y1, a, o).multiplyScalar(1)), 0.005, k === 2 ? GOLD : STEEL2, true);
    }
    // ----- 팔 (위팔 뼈: 축 -y · 바깥 = +s x) -----
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
      const sh = 'sh' + k, el = 'el' + k, hd = 'hand' + k, hip = 'hip' + k, kn = 'knee' + k, ft = 'foot' + k;
      const oc = s > 0 ? Math.PI / 2 : -Math.PI / 2;   // 원기둥 각도에서 바깥쪽
      // 어깨 덮개 (바깥 220°) + 3장 + 금 테
      const capPhi = s > 0 ? Math.PI : 0;
      A(gm, sh, new THREE.SphereGeometry(0.09, 16, 8, capPhi - 1.95, 3.9, 0, 1.75), mtx(s * 0.014, 0.004, 0, 0, 0, 0, 1, 0.8, 1.1), STEEL);
      R(gm, sh, [...Array(13)].map((_, q) => { const p = capPhi - 1.95 + 3.9 * q / 12, r = 0.09 * Math.sin(1.75); return new V3(s * 0.014 - r * Math.cos(p), 0.004 + 0.09 * 0.8 * Math.cos(1.75), r * Math.sin(p) * 1.1); }), 0.007, GOLD);
      for (let q = 0; q < 3; q++) A(gm, sh, new THREE.CylinderGeometry(0.085 - q * 0.005, 0.081 - q * 0.005, 0.038, 14, 1, true, oc - 1.9, 3.8), mtx(s * 0.01, -0.03 - q * 0.033, 0, 0, 0, 0, 1, 1, 1.05), q % 2 ? STEEL2 : STEEL);
      A(gm, sh, new THREE.CylinderGeometry(0.065, 0.059, 0.135, 14, 1, true), mtx(0, -0.19, 0), STEEL);   // 위팔
      R(gm, sh, ring(16, (a, o) => o.set(Math.sin(a) * 0.06, -0.258, Math.cos(a) * 0.06)), 0.005, STEEL2, true);
      // 팔꿈치 (둥근 덮개 + 바깥 날개 + 금 못)
      A(gm, el, new THREE.SphereGeometry(0.06, 14, 10), mtx(0, 0.002, -0.006, 0, 0, 0, 0.95, 0.95, 1.02), STEEL);
      A(gm, el, new THREE.SphereGeometry(0.06, 12, 8), mtx(s * 0.05, 0, -0.012, 0, 0, 0, 0.2, 1.05, 0.9), STEEL2);
      B(gm, el, new V3(s * 0.064, 0, -0.012), 0.012, GOLD);
      A(gm, el, new THREE.CylinderGeometry(0.055, 0.045, 0.19, 14, 1, true), mtx(0, -0.135, 0), STEEL);   // 아래팔
      R(gm, el, ring(16, (a, o) => o.set(Math.sin(a) * 0.046, -0.228, Math.cos(a) * 0.046)), 0.005, GOLD, true);
      // 장갑: 손목에서 벌어진 토시 + 손등판 + 마디 판
      A(gm, hd, new THREE.CylinderGeometry(0.056, 0.042, 0.06, 14, 1, true), mtx(0, 0.008, 0.004), STEEL);
      A(gm, hd, new THREE.BoxGeometry(0.016, 0.07, 0.07), mtx(s * 0.021, -0.05, 0.008), STEEL);
      A(gm, hd, new THREE.BoxGeometry(0.02, 0.016, 0.074), mtx(s * 0.024, -0.088, 0.008), STEEL2);
      // ----- 다리 (넓적다리 뼈: 축 -y · 앞 +z) -----
      A(gm, hip, new THREE.CylinderGeometry(0.114, 0.09, 0.3, 16, 1, true, s > 0 ? -0.95 : -Math.PI / 2 - 0.95, 3.4), mtx(0, -0.175, 0.004), STEEL);   // 넓적다리 (안쪽 뒤는 안장에 닿아 비움)
      R(gm, hip, [...Array(11)].map((_, q) => { const a = (s > 0 ? -0.95 : -Math.PI / 2 - 0.95) + 3.4 * q / 10; return new V3(Math.sin(a) * 0.09, -0.324, 0.004 + Math.cos(a) * 0.09); }), 0.006, GOLD);
      for (let q = 0; q < 2; q++) A(gm, hip, new THREE.CylinderGeometry(0.126 + q * 0.006, 0.12 + q * 0.006, 0.07, 14, 1, true, -1.25 + s * 0.3, 2.5), mtx(0, 0.035 - q * 0.06, 0.008), q ? STEEL2 : STEEL);   // 넓적다리 앞판 (태싯)
      // 무릎 (앞 둥근 덮개 + 바깥 날개)
      A(gm, kn, new THREE.SphereGeometry(0.072, 14, 10, Math.PI / 2 - 1.35, 2.7, 0, Math.PI), mtx(0, 0.006, 0.012, 0, 0, 0, 1, 0.95, 0.9), STEEL);
      A(gm, kn, new THREE.SphereGeometry(0.06, 12, 8), mtx(s * 0.064, 0, 0.004, 0, 0, 0, 0.2, 1.05, 0.85), STEEL2);
      B(gm, kn, new V3(0, 0.006, 0.08), 0.013, GOLD);
      // 정강이 (원통 — 종아리 불룩)
      A(gm, kn, new THREE.LatheGeometry([[0.071, -0.045], [0.081, -0.1], [0.08, -0.17], [0.069, -0.27], [0.06, -0.35], [0.064, -0.395]].map(([r, y]) => new THREE.Vector2(r, y)), 18), mtx(0, 0, 0.002), STEEL);
      R(gm, kn, ring(18, (a, o) => o.set(Math.sin(a) * 0.073, -0.045, 0.002 + Math.cos(a) * 0.073)), 0.006, GOLD, true);
      // 발등 비늘판 4장 + 뾰족한 발끝
      for (let q = 0; q < 4; q++) A(gm, ft, new THREE.CylinderGeometry(0.064, 0.064, 0.044, 12, 1, true, Math.PI - 1.55, 3.1), mtx(0, -0.05 - q * 0.011, 0.02 + q * 0.038, Math.PI / 2, 0, 0, 0.92, 1, 1), q % 2 ? STEEL2 : STEEL);
      A(gm, ft, new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mtx(0, -0.085, 0.17, 0, 0, 0, 0.9, 0.62, 1.45), STEEL);
    }
    // ----- 왼팔 방패 (아래팔 바깥 — 팀 색 + 금 테 · 금 십자) -----
    {
      const W = 0.13, H = 0.33, sh = new THREE.Shape(); sh.moveTo(-W, 0); sh.lineTo(W, 0); sh.lineTo(W, -0.11); sh.quadraticCurveTo(W, -0.25, 0, -H); sh.quadraticCurveTo(-W, -0.25, -W, -0.11); sh.lineTo(-W, 0);
      const sg = new THREE.ShapeGeometry(sh, 8), P = sg.attributes.position;
      for (let q = 0; q < P.count; q++) P.setZ(q, -0.035 * (P.getX(q) / W) ** 2); sg.computeVertexNormals();
      const M = mtx(0.085, -0.04, 0.02, 0, Math.PI / 2, 0);   // 방패 면이 +x (왼팔 바깥)
      gc.add(sg, M, TC, BI.elL, BP.M.elL);
      const out = sh.getPoints(10).map((p) => new V3(p.x, p.y, -0.035 * (p.x / W) ** 2 + 0.004).applyMatrix4(M));
      R(gm, 'elL', out, 0.008, GOLD, true);
      const cx = new V3(0.09, -0.15, 0.02);
      A(gm, 'elL', new THREE.BoxGeometry(0.008, 0.2, 0.04), mtx(cx.x + 0.004, cx.y, cx.z), GOLD); A(gm, 'elL', new THREE.BoxGeometry(0.008, 0.04, 0.15), mtx(cx.x + 0.004, cx.y + 0.04, cx.z), GOLD);
    }
    const g = build([gm, gc], true);
    return (RIDER[TC] = g);
  }
  const IDENT = new THREE.Matrix4();
  // 탄 사람에게 갑옷을 입힘 → { mesh, hid } (riderOff 로 벗김). 모자 · 헬멧 · 조끼 · 가방은 잠시 숨김
  function rider(rig, TC) {
    const M = mats(), m = new THREE.SkinnedMesh(riderGeo(TC), [M.sMetal, M.sCloth]);
    m.bind(rig.skel, IDENT); m.castShadow = true; m.receiveShadow = false; m.frustumCulled = false; rig.root.add(m);
    const hid = [rig.hat, rig.helmet, rig.vest, rig.pack, rig.vestL, rig.vestR].map((o) => [o, o.visible]);
    for (const [o] of hid) o.visible = false;
    return { mesh: m, hid, rig };
  }
  function riderOff(K) {
    if (!K) return; if (K.mesh.parent) K.mesh.parent.remove(K.mesh);
    for (const [o, vis] of K.hid) o.visible = vis;
    if (K.rig && K.rig.far) K.rig.hat.visible = false;
  }
  // 경기 시작 때 미리 만들어 둠 (처음 쓸 때 멈칫하지 않게)
  function prewarm(cols) { for (const c of cols) { horseGeo(c); riderGeo(c); } }
  return { horse, rider, riderOff, prewarm };
})();
