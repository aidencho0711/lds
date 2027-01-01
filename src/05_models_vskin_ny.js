// ============================================================
// 05_models_vskin_ny.js — 새해 모음 「첫 해」 차량 스킨 3종 (box 'ny27' · 표는 05_models_vskin.js)
//  · 크루저 · 색동(moto_cruiser_ny · 희귀): 크루저(MotoKit.cruiser) 위에 색동 띠 탱크 · 흙받이, 복주머니 짐 가방 둘, 조각보 보따리, 등받이에 꽂은 방패연, 손잡이 끝 오색 술
//  · 엠버서더 L · 단청(sedan_lux_ny · 슈퍼레어): 엠버서더(VehModels.buildLux) 차체에 연꽃 · 오색 휘 · 금 띠, 뇌록 지붕과 서까래 끝, 수막새 휠 — 도색을 바꿔도 단청은 남음
//  · RED RAM(uaz_redram · EXCLUSIVE N4): 새로 지은 가마 지프 — 붉은 옻칠 차체 · 말린 금뿔의 붉은 양 머리 · 기와지붕과 단청 서까래 · 흔들리는 청사초롱 넷 · 뒤에 삼태극 북 · 안은 색동 방석과 양털
//    좌석 · 핸들 · 물리 · 충돌은 UAZ 그대로 · 빛 연출은 08_vehicle_eps.js 'ram' (fx: hl0 전조등 · hl1~4 청사초롱 · emb 양의 눈과 이마 구슬 · amb 대청 등 · tail · brake)
//  · 거리 단계: 작은 장식은 멀리서 그리지 않음 (vb.lo)
// ============================================================
(() => {
  const { VB, mtx, tube } = VehModels.kit, { aurStrip, aurN } = VehModels.kit.vs, MK = MotoKit, CK = CoupeKit, { sweep, surf, smooth, loftZ, fan, rod } = MK, { sub, add, mul, dot, cross, nrm } = MK.V, PI = Math.PI;
  const GOLD = 0xd8a840, GOLDL = 0xf0c868, GOLDD = 0x9a7020, CREAM = 0xd8ccb0;
  // 작은 장식이 많아 공은 성기게 (kit.ball 은 세로를 적어도 6칸 나눔)
  const ball = (vb, x, y, z, sx, sy, sz, col, seg = 10) => vb.add(new THREE.SphereGeometry(1, seg, Math.max(3, seg * 0.55 | 0)), mtx(x, y, z, 0, 0, 0, sx, sy, sz), col);
  // 따로 지은 조각을 행렬로 옮겨 넣기
  const xf = (vb, m, fn) => { const t = new VB(); fn(t); const v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m); for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); vb.p.push(v.x, v.y, v.z); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm).normalize(); vb.n.push(v.x, v.y, v.z); vb.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); } };
  // 단청 오색 (선형 화면에서 하얗게 뜨지 않게 조금 어둡게): 주홍 · 군청 · 황 · 뇌록 · 분홍 · 흰
  const DC = { r: 0xb02c20, b: 0x1f4690, y: 0xd49a2a, g: 0x2a7a5c, p: 0xc46a78, w: 0xd8d0b8, k: 0x1a1612 };
  const SAEK = [0xb82030, 0xd8a028, 0x2a7a50, 0x2450a0, 0xc85c80, 0xd8ccb0, 0x6a3a90];
  // 짜인 차체(정점 묶음들)에 옆 · 위에서 본 겉면 좌표: ax 'x' → f(z, y) · ax 'y' → f(x, z) — 그 자리에서 가장 바깥 삼각형의 높이 (없으면 가까운 옛 값)
  function project(vbs, ax) {
    const A = ax === 'x' ? 2 : 0, Bq = ax === 'x' ? 1 : 2, H = ax === 'x' ? 0 : 1, CELL = 0.1, M = new Map();
    for (const vb of vbs) { const p = vb.p; for (let i = 0; i < p.length; i += 9) { if (ax === 'x' && p[i] + p[i + 3] + p[i + 6] < 0) continue; const t = [0, 3, 6].map((k) => [p[i + k + A], p[i + k + Bq], p[i + k + H]]); const a0 = Math.min(t[0][0], t[1][0], t[2][0]), a1 = Math.max(t[0][0], t[1][0], t[2][0]); for (let c = Math.floor(a0 / CELL); c <= Math.floor(a1 / CELL); c++) { if (!M.has(c)) M.set(c, []); M.get(c).push(t); } } }
    let last = 0;
    return (u, v) => { let best = -9; for (const [a, b, c] of M.get(Math.floor(u / CELL)) || []) { const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-10) continue; const l = ((b[1] - c[1]) * (u - c[0]) + (c[0] - b[0]) * (v - c[1])) / d, m = ((c[1] - a[1]) * (u - c[0]) + (a[0] - c[0]) * (v - c[1])) / d, n = 1 - l - m; if (l < -1e-4 || m < -1e-4 || n < -1e-4) continue; const h = l * a[2] + m * b[2] + n * c[2]; if (h > best) best = h; } if (best > -8) last = best; return best > -8 ? best : last; };
  }
  const sideF = (q, s) => { const f = (X, Y) => [s * q(X, Y), Y, X]; f.ax = [s, 0, 0]; f.ey = [0, 1, 0]; return f; }, topF = (q) => { const f = (X, Y) => [X, q(X, Y), Y]; f.ax = [0, 1, 0]; f.ey = [0, 0, 1]; return f; };
  function fill(vb, f, poly, col, off = 0.003, sb = 1) {
    const at = ([X, Y]) => { const p = f(X, Y), n = aurN(f, X, Y, 0.012); return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off]; }, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const emit = (a, b, c, k) => { if (k > 0) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); emit(a, ab, ca, k - 1); emit(ab, b, bc, k - 1); emit(ca, bc, c, k - 1); emit(ab, bc, ca, k - 1); return; } CK.tri3(vb, at(a), at(b), at(c), col, f.ax); };
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map(([x, y]) => new THREE.Vector2(x, y)), [])) emit(poly[a], poly[b], poly[c], sb);
  }
  const disc2 = (cx, cy, r, n = 14, a0 = 0) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  // 연화(겹연꽃): 바깥 여덟 잎(흰 테 → 색) · 안 여덟 잎 · 씨방 — 투영면 가운데 (cx, cy) · 반지름 R
  function lotus(vb, f, cx, cy, R, c1, c2, off = 0.003, n = 8) {
    const pet = (a, r0, r1, w) => { const o = [], A = (t, s) => { const r = r0 + (r1 - r0) * t, q = a + s * w * Math.sin(PI * Math.min(1, 0.22 + t * 0.78)); return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; }; for (const t of [0, 0.35, 0.7, 0.92]) o.push(A(t, 1)); o.push([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1]); for (const t of [0.92, 0.7, 0.35, 0]) o.push(A(t, -1)); return o; };
    fill(vb, f, disc2(cx, cy, R * 1.03, 20), DC.k, off, 0); const w = PI / n;
    for (let i = 0; i < n; i++) { const a = i / n * TAU; fill(vb, f, pet(a, R * 0.42, R, w * 1.08), DC.w, off + 0.001, 0); fill(vb, f, pet(a, R * 0.42, R * 0.9, w * 0.84), c1, off + 0.002, 0); fill(vb, f, pet(a, R * 0.42, R * 0.72, w * 0.5), DC.y, off + 0.003, 0); }
    fill(vb, f, disc2(cx, cy, R * 0.47, 14), DC.w, off + 0.0036, 0); for (let i = 0; i < n; i++) fill(vb, f, pet((i + 0.5) / n * TAU, R * 0.1, R * 0.43, w * 0.9), i % 2 ? c2 : DC.r, off + 0.0044, 0);
    fill(vb, f, disc2(cx, cy, R * 0.15, 10), GOLDL, off + 0.0052, 0);
  }
  // 휘: 연꽃에서 dir 로 뻗는 오색 물결 띠 (반원 비늘이 겹겹이) · h 반높이
  function hwi(vb, f, x0, cy, h, dir, cols, step, off = 0.0025) {
    for (let k = cols.length - 1; k >= 0; k--) { const x = x0 + dir * step * k, o = [[x0, cy - h]], m = 3; for (let j = 0; j < m; j++) for (let i = 0; i <= 5; i++) { const a = -PI / 2 + PI * i / 5; o.push([x + dir * (step * 0.35 + Math.cos(a) * h / m * 0.95), cy - h + (2 * j + 1) * h / m + Math.sin(a) * h / m]); } o.push([x0, cy + h]); fill(vb, f, o, cols[k], off + (cols.length - k) * 0.0005, 0); }
  }

  // ============================================================
  // 크루저 · 색동
  // ============================================================
  // 복주머니: 둥근 자루 + 조인 목 + 주름진 입 + 금끈 매듭 · 앞면 금 꽃
  function pouch(vb, ch, x, y, z, s, col, col2, side, lite) {
    const T = (px, py, pz) => [x + px * s * 0.62, y + py * s, z + pz * s], rows = [], N = lite ? 10 : 14;
    for (const [r, h, w] of [[0.02, -1, 0], [0.5, -0.96, 0], [0.86, -0.7, 0], [1, -0.3, 0], [0.9, 0.08, 0], [0.5, 0.36, 0.05], [0.34, 0.44, 0.06], [0.46, 0.56, 0.16], [0.66, 0.74, 0.22]]) rows.push(Array.from({ length: N }, (_, j) => { const a = j / N * TAU, k = r * (1 + (j % 2 ? w : -w)); return T(Math.cos(a) * k, h * 0.9, Math.sin(a) * k); }));
    surf(vb, rows, (p, i) => (i >= 7 ? col2 : col)); fan(vb, rows[8], mixHex(col, 0x000000, 0.5), [0, 1, 0]);
    sweep(ch, Array.from({ length: 11 }, (_, j) => { const a = j / 10 * TAU; return T(Math.cos(a) * 0.4, 0.36, Math.sin(a) * 0.4); }), s * 0.055, GOLDL, 5);
    for (const d of [-1, 1]) { sweep(ch, smooth([T(0.62 * side, 0.34, 0), T(0.72 * side, 0.52, d * 0.24), T(0.74 * side, 0.36, d * 0.42), T(0.72 * side, 0.3, 0)], 2), s * 0.035, GOLDL, 3); sweep(ch, [T(0.66 * side, 0.32, 0), T(1.02 * side, 0.0, d * 0.1), T(1.1 * side, -0.34, d * 0.16)], s * 0.035, GOLDL, 4); ball(ch, ...T(1.1 * side, -0.42, d * 0.17), s * 0.07, s * 0.1, s * 0.07, GOLD, 6); }
    if (!lite) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ball(ch, ...T(1.0 * side, -0.38 + Math.sin(a) * 0.27, Math.cos(a) * 0.27), s * 0.05, s * 0.13, s * 0.13, GOLD, 6); } ball(ch, ...T(1.04 * side, -0.38, 0), s * 0.06, s * 0.1, s * 0.1, DC.r, 6);
  }
  const mixHex = MK.mixC;
  function cruiserNy(R) {
    const b = R, st = R.steer, CR = 0xd8dcdf, S = MK.steerSetup(0.55, 0.05, 0.9);
    // 탱크: 원래 탱크(05_models_vskin_moto.js cruiser)보다 3 mm 큰 껍질을 띠마다 따로 — 색동 열한 띠 + 사이마다 금 실
    const TS = [[0.31, 0.865, 0.05, 0.035, 0.04], [0.26, 0.885, 0.12, 0.065, 0.06], [0.12, 0.905, 0.155, 0.08, 0.08], [-0.02, 0.89, 0.145, 0.075, 0.075], [-0.12, 0.862, 0.1, 0.05, 0.05], [-0.17, 0.845, 0.05, 0.025, 0.025]];
    const sec = (z, g) => { let i = 0; while (i < TS.length - 2 && z < TS[i + 1][0]) i++; const a = TS[i], c = TS[i + 1], t = clamp((z - a[0]) / (c[0] - a[0]), 0, 1), v = a.map((q, k) => q + (c[k] - q) * t); return MK.sring(z, v[1], v[2] + g, v[3] + g, v[4] + g, 2.2, 18); };
    const NB = 11, z0 = 0.3, z1 = -0.16;
    for (let k = 0; k < NB; k++) { const a = z0 + (z1 - z0) * k / NB, c = z0 + (z1 - z0) * (k + 1) / NB; surf(b.gloss, [a, (a + c) / 2, c].map((z) => sec(z, 0.003)), SAEK[k % 7], true, () => [1, 0.4, 0]); if (k) { const r = sec(a, 0.0038); r.push(r[0]); sweep(b.gloss, r, 0.0016, GOLDL, 3); } }
    const tx = MK.loftX(TS, 2.2), f0 = (z, y) => tx(z, y) + 0.005;
    for (const s of [1, -1]) for (const k of [2, 4, 6, 8]) { const z = z0 + (z1 - z0) * (k + 0.5) / NB, y = 0.9 - (k > 6 ? 0.014 : 0); for (let i = 0; i < 5; i++) { const a = PI / 2 + i / 5 * TAU; MK.decal(b.gloss, disc2(z + Math.cos(a) * 0.0105, y + Math.sin(a) * 0.0105, 0.0078, 7), f0, k % 4 ? 0xd8ccb0 : 0xe0b040, 'x', s, 0); } MK.decal(b.gloss, disc2(z, y, 0.005, 6), (u, v) => f0(u, v) + 0.001, DC.r, 'x', s, 0); }
    // 앞 · 뒤 흙받이: 색동 띠 (원래 껍데기 위 2 mm)
    const arcB = (vb, path, hw, h, n0, n1, cols) => { for (let k = 0; k < cols.length; k++) { const t0 = n0 + (n1 - n0) * k / cols.length, t1 = n0 + (n1 - n0) * (k + 1) / cols.length, seg = [0, 0.5, 1].map((u) => path(t0 + (t1 - t0) * u)); MK.shell(vb, seg, (u) => hw(t0 + (t1 - t0) * u), h, 0.003, cols[k], [0, 1, 0], 6); } };
    arcB(b.gloss, (u) => { const r = (-20 + 125 * u) * PI / 180; return [0, 0.32 + 0.3775 * Math.cos(r), -0.7 - 0.3775 * Math.sin(r)]; }, (u) => 0.132 - u * 0.012, 0.0765, 0.3, 1.0, [0, 1, 2, 3, 4, 5, 6].map((k) => SAEK[k]));
    S.into(st.gloss, (t) => arcB(t, (u) => { const a = (128 - 118 * u) * PI / 180; return [0, 0.33 + 0.3725 * Math.sin(a), 0.74 + 0.3725 * Math.cos(a)]; }, () => 0.09, 0.0665, 0.16, 0.86, [3, 2, 1, 0, 4, 5, 6].map((k) => SAEK[k])));
    // 누빔 방석: 동승석 위 붉은 비단 + 금 테 · 단추
    loftZ(b.matte, [[-0.56, 0.905, 0.07, 0.016, 0.02, 3], [-0.6, 0.915, 0.118, 0.022, 0.03, 3.4], [-0.78, 0.928, 0.118, 0.022, 0.03, 3.4], [-0.83, 0.922, 0.08, 0.016, 0.02, 3]], 0x8e1420, 14); { const P = []; for (const [x, z] of [[-0.116, -0.6], [-0.116, -0.78], [-0.07, -0.832], [0.07, -0.832], [0.116, -0.78], [0.116, -0.6], [0.07, -0.56], [-0.07, -0.56], [-0.116, -0.6]]) P.push([x, 0.918, z]); sweep(b.chrome, P, 0.006, GOLD, 4); } for (const x of [-0.05, 0.05]) for (const z of [-0.65, -0.74]) ball(b.chrome, x, 0.95, z, 0.008, 0.005, 0.008, GOLDL, 6);
    // 뒤 짐받이 + 조각보 보따리 (네모 천 조각이 이어진 둥근 꾸러미 · 위에 매듭 귀 넷)
    for (const s of [1, -1]) { rod(b.chrome, [s * 0.1, 0.815, -0.88], [s * 0.1, 0.815, -1.12], 0.007, CR, 5); rod(b.chrome, [s * 0.1, 0.815, -1.06], [s * 0.12, 0.6, -0.96], 0.007, CR, 5); } for (const z of [-0.9, -1.1]) rod(b.chrome, [-0.1, 0.815, z], [0.1, 0.815, z], 0.007, CR, 5);
    { const cx = 0, cy = 0.905, cz = -1.0, PC = [0xb82030, 0xd8ccb0, 0x2450a0, 0xd8a028, 0x2a7a50, 0xc85c80, 0x6a3a90, 0xc8742a], pt = (i, j) => { const ph = -PI / 2 + PI * i / 7, a = j / 12 * TAU, e = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.72); return [cx + e(Math.cos(a)) * Math.cos(ph) * 0.135, cy + e(Math.sin(ph)) * 0.085 + (i > 5 ? 0.008 : 0), cz + e(Math.sin(a)) * Math.cos(ph) * 0.12]; };
      for (let i = 0; i < 7; i++) for (let j = 0; j < 12; j++) { const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)], c = mul(add(add(q[0], q[1]), add(q[2], q[3])), 0.25); CK.quad3(b.matte, ...q, PC[(i * 5 + j * 3 + (i % 2)) % 8], sub(c, [cx, cy, cz])); }
      for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2, c = Math.cos(a), s = Math.sin(a); sweep(b.matte, smooth([[cx, cy + 0.088, cz], [cx + c * 0.035, cy + 0.13, cz + s * 0.035], [cx + c * 0.085, cy + 0.135, cz + s * 0.085], [cx + c * 0.11, cy + 0.1, cz + s * 0.1]], 2), (t) => 0.02 * Math.sin(PI * (0.2 + t * 0.75)) + 0.002, k % 2 ? 0xb82030 : 0xd8a028, 5, { ell: [0.5, 1.5] }); } ball(b.matte, cx, cy + 0.098, cz, 0.026, 0.02, 0.026, 0xb82030, 8); }
    // 복주머니 짐 가방 (뒷바퀴 양옆 · 빨강 · 남색)
    for (const s of [1, -1]) { rod(b.chrome, [s * 0.13, 0.7, -0.64], [s * 0.21, 0.69, -0.66], 0.008, CR, 5); pouch(b.matte, b.chrome, s * 0.225, 0.55, -0.68, 0.14, s > 0 ? 0xb01c2c : 0x21428c, s > 0 ? 0xd8a028 : 0xc85c80, s); }
    // 등받이에 꽂은 방패연: 한지 · 대나무 살 · 가운데 방구멍 · 붉은 이마와 오색 · 꼬리 셋
    { const O = [0, 1.19, -1.16], tl = 0.16, W = 0.17, H = 0.225, at = (u, v, d = 0) => { const bow = 0.03 * (1 - u * u); return [O[0] + u * W, O[1] + v * H * Math.cos(tl) - (d + bow) * -Math.sin(tl) * 0, O[2] - v * H * Math.sin(tl) - d - bow * 0.0 + 0.0]; };
      const patch = (p, col, d) => { for (const sd of [1, -1]) { const q = p.map(([u, v]) => at(u, v, sd * d)); for (const t of THREE.ShapeUtils.triangulateShape(p.map(([u, v]) => new THREE.Vector2(u * W, v * H)), [])) CK.tri3(b.matte, q[t[0]], q[t[1]], q[t[2]], col, [0, 0, -sd]); } };
      const ring = (r, n = 18) => { const o = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; o.push([Math.cos(a) * r / W, Math.sin(a) * r / H - 0.05]); } return o; };
      // 종이: 구멍을 비워 둔 네 조각
      const RH = 0.052, arc = (a0, a1) => { const o = []; for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; o.push([Math.cos(a) * RH / W, Math.sin(a) * RH / H - 0.05]); } return o; };
      for (const [c0, c1, a] of [[[-1, 1], [1, 1], PI / 2], [[1, 1], [1, -1], 0], [[1, -1], [-1, -1], -PI / 2], [[-1, -1], [-1, 1], PI]]) patch([c0, c1, ...arc(a - PI / 4, a + PI / 4)], CREAM, 0.0008);
      patch([[-1, 1], [1, 1], [1, 0.72], [0.5, 0.56], [0, 0.72], [-0.5, 0.56], [-1, 0.72]], DC.r, 0.0018); patch(disc2(0, 0.84, 0.13, 12).map(([u, v]) => [u, 0.84 + (v - 0.84) * W / H]), 0xe0b040, 0.0026);
      for (const s of [1, -1]) { patch([[s, -1], [s * 0.3, -1], [s, -0.35]], DC.b, 0.0018); patch([[s, 0.3], [s * 0.72, 0.1], [s, -0.1]], DC.g, 0.0018); }
      for (const sd of [1, -1]) { sweep(b.matte, ring(RH + 0.006).map(([u, v]) => at(u, v, sd * 0.002)), 0.005, DC.b, 4); }
      for (const [p, q] of [[[-1, 1], [1, 1]], [[-1, -1], [1, -1]], [[-1, 1], [1, -1]], [[1, 1], [-1, -1]], [[0, 1], [0, -1]], [[-1, 0], [1, 0]]]) rod(b.matte, at(...p, -0.004), at(...q, -0.004), 0.003, 0xa8823c, 4);
      for (const s of [1, -1]) rod(b.chrome, [s * 0.085, 0.82, -1.02], at(s * 0.5, -0.9, -0.008), 0.007, CR, 5);
      for (const [u, c] of [[-0.8, DC.r], [0, 0xd8a028], [0.8, DC.b]]) { const p = at(u, -1, 0), o = []; for (let i = 0; i <= 8; i++) { const t = i / 8; o.push([p[0] + Math.sin(t * 7 + u * 2) * 0.012, p[1] - t * 0.1 - t * t * 0.05, p[2] - t * 0.28]); } sweep(b.matte, o, 0.011, c, 4, { ell: [0.12, 1] }); } }
    // 손잡이 끝 오색 술 (핸들과 함께 돎)
    { const g = R.rig.grip; if (g) for (const s of [1, -1]) { const x = s * (Math.abs(g[0]) + 0.075); ball(st.chrome, x, g[1], g[2], 0.014, 0.014, 0.014, GOLDL, 6); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.16; sweep(st.matte, [[x, g[1], g[2]], [x + s * 0.03, g[1] - 0.03, g[2] - 0.06 + a * 0.1], [x + s * 0.035, g[1] - 0.09 + a * 0.05, g[2] - 0.15 + a * 0.2]], 0.005, [DC.r, 0xd8a028, DC.g, DC.b, 0xd8ccb0][i], 3); } } }
    return R;
  }

  // ============================================================
  // 엠버서더 L · 단청
  // ============================================================
  function luxNy(R) {
    const g = new VB(), ch = new VB(), SRC = [R.gloss, R.chrome, R.matte].filter((v) => v && v.p), qx = project(SRC, 'x'), qy = project([R.gloss], 'y'), TP = topF(qy);
    const FIVE = [DC.r, DC.y, DC.g, DC.b, DC.w];
    for (const s of [1, -1]) {
      const f = sideF(qx, s), lineY = (y, a, b, n) => { const o = []; for (let i = 0; i <= n; i++) o.push([a + (b - a) * i / n, y]); return o; };
      // 문 둘에 연꽃 · 사이를 오색 휘로 이은 머리초
      for (const [z, R0, c1, c2, nf, nr] of [[0.24, 0.165, DC.g, DC.b, 5, 5], [-0.6, 0.165, DC.b, DC.g, 5, 4]]) { hwi(g, f, z + R0 * 0.7, 0.665, 0.118, 1, FIVE.slice(0, nf), 0.05); hwi(g, f, z - R0 * 0.7, 0.665, 0.118, -1, FIVE.slice(0, nr), nr < 5 ? 0.042 : 0.05); lotus(g, f, z, 0.665, R0, c1, c2, 0.0062); }
      for (const y of [0.53, 0.8]) aurStrip(g, f, lineY(y, 0.66, -0.93, 10), 0.008, 0.0035, GOLDL, 22);
      // 앞 펜더: 반쪽 휘가 뒤로 흘러감
      hwi(g, f, 2.06, 0.72, 0.06, 1, [DC.b, DC.g, DC.y], 0.034); lotus(g, f, 2.04, 0.72, 0.075, DC.r, DC.g, 0.005);
      lotus(g, f, -2.02, 0.74, 0.075, DC.r, DC.b, 0.005); hwi(g, f, -2.05, 0.74, 0.055, -1, [DC.g, DC.y], 0.03);
      // 어깨 금 띠 두 줄 사이 오색 구슬 · 문 아래 띠
      for (const y of [0.862, 0.9]) aurStrip(g, f, lineY(y, 2.18, -2.2, 24), 0.006, 0.003, GOLDL, 48);
      for (let i = 0; i < 46; i++) { const z = 2.1 - i * 0.0935; fill(g, f, disc2(z, 0.881, 0.0125, 8), FIVE[i % 5], 0.003, 0); }
      for (const y of [0.47, 0.505]) aurStrip(g, f, lineY(y, 0.95, -0.94, 10), 0.005, 0.003, GOLDL, 22);
      for (let i = 0; i < 20; i++) { const z = 0.9 - i * 0.094; fill(g, f, [[z + 0.04, 0.4745], [z, 0.5], [z - 0.04, 0.4745]], i % 2 ? DC.g : DC.b, 0.003, 0); }
      // 지붕 옆 서까래 끝: 뇌록 원 + 흰 테 + 붉은 점 (지붕 둘레를 따라)
      for (let i = 0; i < 17; i++) { const z = 0.2 - i * 0.092; let y = 1.44; const x = qx(z, y); if (x < 0.3) continue; fill(g, f, disc2(z, y, 0.026, 9), DC.w, 0.004, 0); fill(g, f, disc2(z, y, 0.0205, 9), DC.g, 0.0048, 0); fill(g, f, disc2(z, y, 0.009, 6), i % 2 ? DC.r : DC.y, 0.0056, 0); }
    }
    // 보닛 · 트렁크: 큰 연꽃 + 양쪽으로 뻗는 오색 휘 + 금 테두리 (3인칭에서 가장 잘 보이는 자리)
    lotus(g, TP, 0, 1.5, 0.27, DC.g, DC.b, 0.0065, 10); for (const s of [1, -1]) { hwi(g, TP, s * 0.2, 1.5, 0.2, s, FIVE, 0.075, 0.003); const o = [[s * 0.05, 1.86], [s * 0.3, 1.84], [s * 0.62, 1.78], [s * 0.7, 1.68], [s * 0.72, 1.5], [s * 0.72, 1.24], [s * 0.66, 1.16], [s * 0.3, 1.13], [s * 0.05, 1.13]]; aurStrip(g, TP, o, 0.012, 0.0035, GOLDL, 30); aurStrip(g, TP, o.map(([x, z]) => [x * 0.955, 1.5 + (z - 1.5) * 0.9]), 0.006, 0.0035, DC.y, 30); }
    lotus(g, TP, 0, -2.06, 0.13, DC.b, DC.g, 0.006); for (const s of [1, -1]) hwi(g, TP, s * 0.09, -2.06, 0.085, s, FIVE, 0.06, 0.003);
    // 지붕: 청기와 — 가운데 용마루(양끝 말린 금 취두)에서 옆 처마로 흐르는 수키와 줄 · 끝마다 금 막새
    { const YT = (x, z) => qy(x, z), zs = []; for (let z = 0.02; z > -1.14; z -= 0.096) zs.push(z);
      for (const z of zs) for (const s of [1, -1]) { let xe = 0.3; while (xe < 0.72 && YT(s * (xe + 0.02), z) > 1.455) xe += 0.02; const L = []; for (let i = 0; i <= 5; i++) { const x = s * lerp(0.03, xe, i / 5); L.push([x, YT(x, z) + 0.006, z]); } sweep(g, L, 0.0165, 0x1a564c, 4, { up: [0, 1, 0] }); const e = L[5]; ball(ch, e[0], e[1] - 0.001, e[2], 0.02, 0.02, 0.022, GOLDL, 6); }
      const R0 = []; for (let i = 0; i <= 8; i++) { const z = lerp(0.08, -1.18, i / 8); R0.push([0, YT(0, z) + 0.016, z]); } sweep(g, R0, 0.03, 0x12302c, 6, { ell: [1, 1.25], cap: true }); sweep(ch, R0.map((p) => [p[0], p[1] + 0.03, p[2]]), 0.008, GOLDL, 4);
      for (const [p, d] of [[R0[0], 1], [R0[8], -1]]) { const o = []; for (let k = 0; k <= 11; k++) { const t = k / 11, a = -0.7 + t * 4.9, q = 0.055 * (1 - t * 0.68); o.push([0, p[1] + 0.045 + Math.sin(a) * q, p[2] + d * (Math.cos(a) * q - 0.02)]); } sweep(ch, o, (t) => 0.019 * (1 - t * 0.5), GOLD, 6, { cap: true, ell: [1, 1.3] }); }
      // 잡상: 용마루 앞쪽에 쪼그려 앉은 작은 금빛 짐승 셋
      for (let k = 0; k < 3; k++) { const z = -0.1 - k * 0.1, y = YT(0, z) + 0.05; ball(ch, 0, y + 0.012, z - 0.006, 0.016, 0.018, 0.024, GOLD, 6); ball(ch, 0, y + 0.036, z + 0.01, 0.013, 0.014, 0.015, GOLDL, 6); for (const s of [1, -1]) ball(ch, s * 0.009, y + 0.05, z + 0.004, 0.004, 0.009, 0.004, GOLDL, 4); } }
    // 보닛 코 장식: 금 연봉(연꽃 봉오리)
    { const y = qy(0, 2.2); ball(ch, 0, y + 0.012, 2.2, 0.03, 0.012, 0.03, GOLD, 10); ball(ch, 0, y + 0.05, 2.2, 0.02, 0.034, 0.02, GOLDL, 10); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ch.add(new THREE.ConeGeometry(0.011, 0.045, 4), mtx(Math.cos(a) * 0.022, y + 0.032, 2.2 + Math.sin(a) * 0.022, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45), GOLD); } }
    // 장식 묶음은 본체 묶음에 더하되 멀리서는 생략: 본체의 간략 모양(lo)은 그대로
    for (const [to, v] of [[R.gloss, g], [R.chrome, ch]]) { if (to.lo === undefined) to.lo = Object.assign(new VB(), { p: to.p.slice(), n: to.n.slice(), c: to.c.slice() }); for (const k of ['p', 'n', 'c']) for (let i = 0; i < v[k].length; i++) to[k].push(v[k][i]); }
    // 수막새 휠: 원래 휠 바깥에 금 연꽃잎 여덟 · 붉은 씨방 · 구슬 테
    { const v = new VB(), r = 0.245; R.rim.computeBoundingBox(); const X = Math.max(R.rim.boundingBox.max.x, 0.1) + 0.002, RM = R.rim.boundingBox.max.y; for (const s of [1, -1]) MK.latheX(v, [[s * 0.02, RM], [s * (X - 0.012), RM], [s * (X - 0.002), RM - 0.008], [s * (X - 0.004), r - 0.01]], 24, 0xc8a050, () => [s, 0, 0]);
      for (const s of [1, -1]) { v.add(new THREE.CircleGeometry(r, 22).rotateY(s * PI / 2), mtx(s * X, 0, 0), 0x5a1812); v.add(new THREE.TorusGeometry(r, 0.012, 3, 20).rotateY(PI / 2), mtx(s * X, 0, 0), GOLDL);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; v.add(new THREE.SphereGeometry(1, 7, 4), mtx(s * (X + 0.002), Math.cos(a) * 0.145, Math.sin(a) * 0.145, a, 0, 0, 0.014, 0.072, 0.042), GOLD); v.add(new THREE.SphereGeometry(1, 4, 2), mtx(s * (X + 0.003), Math.cos(a + PI / 8) * 0.212, Math.sin(a + PI / 8) * 0.212, 0, 0, 0, 0.01, 0.014, 0.014), GOLDL); }
        v.add(new THREE.SphereGeometry(1, 10, 4), mtx(s * (X + 0.002), 0, 0, 0, 0, 0, 0.022, 0.06, 0.06), DC.r); v.add(new THREE.SphereGeometry(1, 8, 5), mtx(s * (X + 0.018), 0, 0, 0, 0, 0, 0.012, 0.026, 0.026), GOLDL); }
      const o = v.build(); o.userData.lo = R.rim.userData.lo; R.rim = o; }
    return R;
  }

  // ============================================================
  // RED RAM — 붉은 양의 가마 지프
  // ============================================================
  const Ram = (() => {
    const RD = 0x7c0c16, RDD = 0x42070d, RDL = 0x96141e, INK = 0x14161e, TILE = 0x232a38, TILE2 = 0x303a4c, WOOL = 0x84141e, WOOL2 = 0x620d16, STEEL = 0x30343c, SILK = 0x1f3c80;
    const ZF = 1.22, ZR = -1.18, WX = 0.8, WR = 0.46, WW = 0.3;
    // 옆모습 판: 윤곽 [[z, y] …] 을 x0 → x1 두께로 · 모서리 둥글게(베벨)
    const plate = (vb, pts, x, th, col, s, bev = 0.012) => { const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ExtrudeGeometry(sh, { depth: th - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, bev); g.rotateY(-PI / 2); vb.add(g, mtx(s > 0 ? x : -x + th, 0, 0), col); };
    const arcPts = (zc, yc, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([zc + Math.cos(a) * r, yc + Math.sin(a) * r]); } return o; };
    // 바퀴 위 흙받이: 안 → 밖 둥근 단면을 아치를 따라
    const fender = (vb, zc, s, a0, a1, col) => { const P = []; for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12, row = []; for (const [x, r] of [[0.6, 0.56], [0.62, 0.6], [0.78, 0.625], [0.92, 0.61], [0.985, 0.575], [0.99, 0.545], [0.96, 0.54], [0.78, 0.585], [0.62, 0.565]]) row.push([s * x, 0.46 + Math.sin(a) * r, zc + Math.cos(a) * r]); P.push(row); } surf(vb, P, col); fan(vb, P[0], col, sub(P[0][0], P[1][0])); fan(vb, P[12], col, sub(P[12][0], P[11][0])); };
    const curl = (vb, c, r, turns, dir, rad, col, xs, n = 12, a0 = 0) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + dir * turns * TAU * t, q = r * (1 - 0.8 * t); o.push([c[0] + xs * t, c[1] + Math.sin(a) * q, c[2] + Math.cos(a) * q]); } sweep(vb, o, (t) => rad * (1 - 0.45 * t), col, 4, { cap: true }); };
    // 기와지붕: 용마루(z 로 긴 선)에서 처마로 — 오목하게 흘러내려 네 귀가 들림
    const EX = 1.03, EZ0 = 1.06, EZ1 = -2.2, YE = 1.93, YR = 2.33, RZ0 = 0.28, RZ1 = -1.42;
    const roofAt = (side, u, v) => {   // side 0 +x · 1 앞 · 2 −x · 3 뒤, u 0..1 처마를 따라, v 0 용마루 → 1 처마
      const cor = Math.pow(Math.abs(u * 2 - 1), 3) * 0.11, E = side === 0 ? [EX, 0, lerp(EZ0, EZ1, u)] : side === 2 ? [-EX, 0, lerp(EZ1, EZ0, u)] : side === 1 ? [lerp(-EX, EX, u), 0, EZ0] : [lerp(EX, -EX, u), 0, EZ1];
      const T = side === 0 ? [0.02, 0, lerp(RZ0, RZ1, u)] : side === 2 ? [-0.02, 0, lerp(RZ1, RZ0, u)] : [lerp(-0.02, 0.02, side === 1 ? u : 1 - u), 0, side === 1 ? RZ0 : RZ1];
      const k = 1 - v, y = YE + cor * v * v + (YR - YE) * Math.pow(k, 1.45); return [lerp(T[0], E[0], v), y, lerp(T[2], E[2], v)]; };
    function roof(gl, ch, mt, lo) {
      for (let sd = 0; sd < 4; sd++) {
        const nu = sd % 2 ? 8 : 12, P = [], Q = []; for (let i = 0; i <= nu; i++) { const r = [], q = []; for (let j = 0; j <= 5; j++) { const p = roofAt(sd, i / nu, j / 5); r.push(p); q.push([p[0] * 0.985, p[1] - 0.045 - 0.02 * (1 - j / 5), p[2]]); } P.push(r); Q.push(q); }
        surf(gl, P, TILE, false, () => [0, 1, 0]); surf(mt, Q, DC.g, false, () => [0, -1, 0]);
        const Pl = [0, 0.25, 0.5, 0.75, 1].map((u) => [0, 0.5, 1].map((v) => roofAt(sd, u, v))); surf(lo, Pl, TILE, false, () => [0, 1, 0]);
        // 수키와 줄 + 처마 끝 금 막새 · 처마 밑 단청 서까래
        const nt = sd % 2 ? 11 : 17; for (let i = 0; i <= nt; i++) { const u = (i + 0.0) / nt, L = []; for (let j = 0; j <= 3; j++) { const p = roofAt(sd, u, j / 3); L.push([p[0] + (j === 3 ? [0.018, 0, -0.018, 0][sd] : 0), p[1] + 0.008, p[2] + (j === 3 ? [0, 0.018, 0, -0.018][sd] : 0)]); } if (i && i < nt) sweep(gl, L, 0.023, TILE2, 4); const e = roofAt(sd, u, 1); e[1] += 0.008; const out = sd === 0 ? [1, 0, 0] : sd === 2 ? [-1, 0, 0] : [0, 0, sd === 1 ? 1 : -1];
          const g = new THREE.CircleGeometry(0.028, 9); g.rotateY([PI / 2, 0, -PI / 2, PI][sd]); gl.add(g, mtx(e[0] + out[0] * 0.02, e[1] - 0.002, e[2] + out[2] * 0.02), i % 2 ? GOLD : GOLDL); }
        const nr = sd % 2 ? 9 : 14; for (let i = 0; i < nr; i++) { const u = (i + 0.5) / nr, a = roofAt(sd, u, 0.99), b = roofAt(sd, u, 0.72), dy = -0.075, c = [DC.r, DC.b, DC.y, DC.g][i % 4]; rod(mt, [a[0], a[1] + dy, a[2]], [b[0], b[1] + dy, b[2]], 0.02, DC.g, 4); const w = [[PI / 2, 1, 0], [0, 0, 1], [-PI / 2, -1, 0], [PI, 0, -1]][sd]; for (const [rr, c2, o] of [[0.024, DC.w, 0.002], [0.016, c, 0.004]]) mt.add(new THREE.CircleGeometry(rr, 8).rotateY(w[0]), mtx(a[0] + w[1] * o, a[1] + dy, a[2] + w[2] * o), c2); }
        // 처마 널: 붉은 띠 + 금 선
        const rim = [], rim2 = []; for (let i = 0; i <= nu; i++) { const p = roofAt(sd, i / nu, 1); rim.push([p[0], p[1] - 0.03, p[2]]); rim2.push([p[0], p[1] - 0.052, p[2]]); } sweep(gl, rim, 0.022, RD, 4); sweep(ch, rim2, 0.006, GOLDL, 4);
      }
      // 추녀마루 넷 + 용마루 · 끝은 말린 금 (양뿔)
      for (const [sd, u] of [[0, 0], [0, 1], [2, 0], [2, 1]]) { const L = []; for (let j = 0; j <= 6; j++) { const p = roofAt(sd, u, j / 6); L.push([p[0], p[1] + 0.018, p[2]]); } sweep(gl, L, 0.036, INK, 6, { cap: true }); const e = L[6], d = nrm([e[0], 0, e[2] - (u === (sd ? 1 : 0) ? 0 : 0) - (e[2] > 0 ? 0.3 : -1.4)]); const o = [[e[0] - d[0] * 0.02, e[1], e[2] - d[2] * 0.02]]; for (let k = 0; k <= 10; k++) { const t = k / 10, a = -0.9 + t * 4.6, q = 0.06 * (1 - t * 0.65); o.push([e[0] + d[0] * (0.03 + Math.cos(a) * q), e[1] + 0.055 + Math.sin(a) * q, e[2] + d[2] * (0.03 + Math.cos(a) * q)]); } sweep(ch, o, (t) => 0.019 * (1 - t * 0.5), GOLDL, 5, { cap: true }); }
      sweep(gl, [[0, YR + 0.03, RZ0 + 0.04], [0, YR + 0.02, (RZ0 + RZ1) / 2], [0, YR + 0.03, RZ1 - 0.04]], 0.05, INK, 6, { cap: true, ell: [1.35, 0.8] }); sweep(ch, [[0, YR + 0.1, RZ0 + 0.02], [0, YR + 0.088, (RZ0 + RZ1) / 2], [0, YR + 0.1, RZ1 - 0.02]], 0.013, GOLDL, 5);
      for (const [z, s] of [[RZ0 + 0.04, 1], [RZ1 - 0.04, -1]]) { const o = []; for (let k = 0; k <= 12; k++) { const t = k / 12, a = -0.6 + t * 5, q = 0.1 * (1 - t * 0.7); o.push([0, YR + 0.1 + Math.sin(a) * q, z + s * (0.02 + Math.cos(a) * q)]); } sweep(ch, o, (t) => 0.032 * (1 - t * 0.55), GOLD, 6, { cap: true, ell: [1, 1.2] }); }
      // 용마루 가운데 금 연봉 + 붉은 구슬
      const zc = (RZ0 + RZ1) / 2; ball(ch, 0, YR + 0.11, zc, 0.075, 0.025, 0.075, GOLD, 10); ball(gl, 0, YR + 0.165, zc, 0.048, 0.055, 0.048, RDL, 10); ball(ch, 0, YR + 0.225, zc, 0.016, 0.03, 0.016, GOLDL, 8);
    }
    // 양 머리: 붉은 옻칠 얼굴(둥근 콧등 · 도톰한 주둥이) + 금 마면갑 · 보글보글 양털 · 귀 · 크게 말린 금뿔 — 보닛 앞
    //  얼굴은 콧등 방향이 z 인 지역 좌표로 짓고 54° 숙여 붙인다 (원점 = 이마 뒤 (0, 1.36, 1.86))
    function ram(gl, ch, mt, fx, lo) {
      const M = mtx(0, 1.36, 1.86, 0.94, 0, 0), ml = (x, y, z, rx = 0, ry = 0, rz = 0, a = 1, b = 1, c = 1) => M.clone().multiply(mtx(x, y, z, rx, ry, rz, a, b, c));
      const FS = [[-0.1, -0.01, 0.1, 0.09, 0.12, 2.3], [-0.04, 0, 0.145, 0.12, 0.15, 2.5], [0.06, 0.004, 0.158, 0.132, 0.16, 2.6], [0.16, 0.006, 0.138, 0.136, 0.14, 2.5], [0.26, 0.002, 0.104, 0.13, 0.115, 2.4], [0.34, -0.012, 0.092, 0.108, 0.098, 2.5], [0.41, -0.026, 0.096, 0.084, 0.088, 2.7], [0.455, -0.034, 0.078, 0.06, 0.066, 2.6], [0.472, -0.036, 0.045, 0.034, 0.038, 2.4]];
      xf(gl, M, (t) => loftZ(t, FS, (q) => (q[2] > 0.37 ? RDD : RDL), 18)); xf(lo.gl, M, (t) => loftZ(t, [FS[0], FS[2], FS[5], FS[7]], RDL, 8));
      const topY = (z) => { let i = 0; while (i < FS.length - 2 && z > FS[i + 1][0]) i++; const a = FS[i], c = FS[i + 1], k = clamp((z - a[0]) / (c[0] - a[0]), 0, 1); return lerp(a[1] + a[3], c[1] + c[3], k); }, hw = MK.loftX(FS, 2.5);
      // 금 마면갑: 아래로 갈수록 좁아지는 겹 비늘 다섯 + 양옆 구슬 줄 + 가운데 등줄기
      for (let k = 4; k >= 0; k--) { const z = 0.035 + k * 0.068, w = 0.078 - k * 0.0075; ch.add(new THREE.SphereGeometry(1, 10, 4), ml(0, topY(z) - 0.004, z, 0.13, 0, 0, w, 0.019, 0.058), k % 2 ? GOLD : GOLDL); }
      xf(ch, M, (t) => { const L = []; for (let i = 0; i <= 8; i++) { const z = 0.0 + i * 0.043; L.push([0, topY(z) + 0.015, z]); } sweep(t, L, (q) => 0.011 - 0.005 * q, GOLDD, 5, { cap: true }); for (const s of [1, -1]) { const E = []; for (let i = 0; i <= 8; i++) { const z = -0.01 + i * 0.045, x = 0.098 - i * 0.0055, u = x / (hw(z, 0) || 1); E.push([s * x, lerp(topY(z), 0, Math.pow(u, 2.6) * 0.55) + 0.004, z]); } sweep(t, E, 0.0075, GOLDL, 4, { cap: true });
        // 콧구멍 · 입가 금선 · 수염 밑 말린 금
        ball(t, s * 0.04, 0.012, 0.455, 0.015, 0.011, 0.014, 0x120304, 6); sweep(t, smooth([[s * 0.012, -0.066, 0.46], [s * 0.07, -0.058, 0.43], [s * 0.1, -0.03, 0.36], [s * 0.112, 0.0, 0.3]], 2), 0.0065, GOLDL, 4, { cap: true });
        // 눈두덩: 금 눈썹 두 겹
        const ey = (z, y) => [s * (hw(z, y) + 0.004), y, z]; sweep(t, smooth([ey(0.0, 0.058), ey(0.05, 0.082), ey(0.11, 0.07), ey(0.17, 0.028)], 2), 0.0125, GOLDL, 5, { cap: true }); sweep(t, smooth([ey(0.02, 0.012), ey(0.07, -0.004), ey(0.13, 0.008)], 2), 0.006, GOLD, 4, { cap: true }); } });
      for (const s of [1, -1]) { const q = new THREE.Vector3(s * (hw(0.085, 0.036) - 0.006), 0.036, 0.085).applyMatrix4(M); fx.emb.add(new THREE.SphereGeometry(1, 10, 6), ml(s * (hw(0.085, 0.036) - 0.004), 0.036, 0.085, 0, 0, 0, 0.014, 0.024, 0.042), 0xffa62c); mt.add(new THREE.SphereGeometry(1, 6, 4), ml(s * (hw(0.085, 0.036) + 0.007), 0.036, 0.088, 0, 0, 0, 0.005, 0.02, 0.009), 0x120304);
        // 귀: 뿔 밑에서 옆으로 처짐 · 안쪽은 분홍
        for (const [c, k, dz] of [[RD, 1, 0], [0xa04a50, 0.55, 0.014]]) sweep(gl, smooth([[s * 0.125, 1.2, 1.95 + dz], [s * 0.2, 1.1, 2.03 + dz], [s * 0.255, 0.96, 2.045 + dz]], 3), (t) => (0.056 * Math.pow(Math.sin(PI * (0.12 + t * 0.84)), 0.8) + 0.003) * k, c, 7, { ell: [1.15, 0.45], cap: true, up: [0, 1, 0] }); }
      // 이마: 금 연꽃 받침에 붉은 구슬(빛) · 말린 구름 둘
      { const q = new THREE.Vector3(0, topY(-0.03) + 0.01, -0.045).applyMatrix4(M); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ch.add(new THREE.SphereGeometry(1, 6, 4), ml(Math.cos(a) * 0.048, topY(-0.03) + 0.006, -0.045 + Math.sin(a) * 0.048, 0, -a, 0.35, 0.03, 0.011, 0.018), i % 2 ? GOLD : GOLDL); } fx.emb.add(new THREE.SphereGeometry(1, 12, 8), ml(0, topY(-0.03) + 0.026, -0.045, 0, 0, 0, 0.034, 0.03, 0.034), 0xffb050); }
      // 양털: 머리 뒤 · 목둘레 · 턱 밑을 크기 다른 뭉치로 겹치고 겉에 말린 털 한 가닥씩
      const W = []; for (let ring = 0; ring < 3; ring++) { const n = [11, 12, 10][ring], R1 = [0.17, 0.235, 0.2][ring], z = [1.9, 1.8, 1.69][ring], yc = [1.27, 1.26, 1.27][ring]; for (let i = 0; i < n; i++) { const a = (i + ring * 0.5) / n * TAU, x = Math.cos(a) * R1 * 1.02, y = yc + Math.sin(a) * R1 * 0.98; if (y < (ring === 2 ? 1.25 : 1.02)) continue; W.push([x, y, z - Math.abs(Math.sin(a)) * 0.0, 0.066 + 0.012 * ((i * 7 + ring) % 3), a]); } }
      W.forEach(([x, y, z, r, a], i) => { mt.add(new THREE.SphereGeometry(1, 7, 5), mtx(x, y, z, i, i * 2, 0, r, r, r), i % 3 ? WOOL : WOOL2); const o = [], c = Math.cos(a), sn = Math.sin(a), n = nrm([c, sn, 0.55]), u = [-sn, c, 0], w = cross(n, u); for (let k = 0; k <= 7; k++) { const t = k / 7, b = t * 7.4 + i, q = r * 0.66 * (1 - t * 0.82), h = r * (0.76 + 0.26 * t); o.push([0, 1, 2].map((j) => [x, y, z][j] + n[j] * h + u[j] * Math.cos(b) * q + w[j] * Math.sin(b) * q)); } sweep(mt, o, 0.014, i % 2 ? 0xc03a44 : 0xa42c36, 3); });
      // 금뿔: 정수리에서 솟아 바깥 · 아래 · 안으로 한 바퀴 반 말림 (앞에서 보면 양자리 모양 · 바깥쪽은 뒤로, 끝은 앞으로 나옴) · 굵은 마디
      for (const s of [1, -1]) {
        const o = [[s * 0.05, 1.36, 1.9], [s * 0.095, 1.45, 1.925]], N = 32, tw = 0.5; for (let i = 0; i <= N; i++) { const t = i / N, a = 2.25 - t * 1.34 * TAU, q = 0.205 * (1 - 0.72 * t) + 0.018, pz = Math.cos(a) * q; o.push([s * (0.3 + 0.05 * t + pz * Math.cos(tw)), 1.3 + Math.sin(a) * q, 1.975 + 0.11 * t - pz * Math.sin(tw)]); }
        const L = o.length - 1; sweep(ch, o, (t) => 0.064 * (1 - 0.8 * Math.pow(t, 1.2)) * (1 + 0.11 * Math.cos(t * L * PI)), (t) => (Math.round(t * L) % 2 ? GOLDD : GOLDL), 8, { cap: true }); sweep(lo.ch, o.filter((_, i) => i % 5 === 0), (t) => 0.07 * (1 - 0.78 * t), GOLD, 4);
        // 뿔에 건 붉은 매듭 · 금방울 · 술
        const k = o[12]; rod(mt, [k[0], k[1] - 0.02, k[2]], [k[0] + s * 0.01, k[1] - 0.12, k[2] + 0.01], 0.008, DC.r, 4); ball(ch, k[0] + s * 0.01, k[1] - 0.145, k[2] + 0.01, 0.028, 0.028, 0.028, GOLDL, 8); sweep(mt, [[k[0] + s * 0.01, k[1] - 0.17, k[2] + 0.01], [k[0] + s * 0.012, k[1] - 0.26, k[2]]], (t) => 0.01 + 0.01 * t, DC.r, 6, { cap: true });
      }
    }
    // 삼태극 북: 축 z · 가운데 (0, y, z) · 반지름 r · 길이 L
    function drum(gl, ch, mt, lo, y, z, r, L) {
      const P = [-1, -0.6, 0, 0.6, 1].map((t) => { const q = r * (0.9 + 0.1 * (1 - t * t)); return Array.from({ length: 20 }, (_, j) => { const a = j / 20 * TAU; return [Math.cos(a) * q, y + Math.sin(a) * q, z + t * L / 2]; }); }); surf(gl, P, RD); lo.add(new THREE.CylinderGeometry(r * 0.96, r * 0.96, L, 10).rotateX(PI / 2), mtx(0, y, z), RD);
      // 옆면 단청 구름 · 금 고리 둘
      for (const t of [-0.33, 0.33]) sweep(ch, Array.from({ length: 25 }, (_, j) => { const a = j / 24 * TAU; return [Math.cos(a) * r * 1.0, y + Math.sin(a) * r * 1.0, z + t * L]; }), 0.011, GOLDL, 4);
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU; ball(ch, Math.cos(a) * r * 1.005, y + Math.sin(a) * r * 1.005, z, Math.abs(Math.cos(a)) > 0.7 ? 0.012 : 0.05, Math.abs(Math.cos(a)) > 0.7 ? 0.05 : 0.012, 0.035, i % 2 ? GOLDL : GOLD, 7); }
      const R0 = r * 0.9, zb = z - L / 2 - 0.004; mt.add(new THREE.CircleGeometry(R0, 28).rotateY(PI), mtx(0, y, zb), CREAM); lo.add(new THREE.CircleGeometry(R0, 10).rotateY(PI), mtx(0, y, zb - 0.002), CREAM);
      mt.add(new THREE.CircleGeometry(R0, 20), mtx(0, y, z + L / 2 + 0.004), CREAM);
      // 삼태극 (세 물방울이 도는 소용돌이): 겉 원을 세 갈래로 — 각 갈래 = 반원으로 휘는 경계
      const TR = R0 * 0.66, cols = [0xb02430, 0x1f4690, 0xd49a2a];
      for (let k = 0; k < 3; k++) { for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const P2 = (ii, jj) => { const q = TR * ii / 9, t = jj / 5, a = (ii ? k * TAU / 3 + ii / 9 * 1.9 - 0.95 : 0) + t * TAU / 3; return [-Math.cos(a) * q, y + Math.sin(a) * q, zb - 0.003]; }; CK.quad3(mt, P2(i, j), P2(i + 1, j), P2(i + 1, j + 1), P2(i, j + 1), cols[k], [0, 0, -1]); } }
      sweep(ch, Array.from({ length: 29 }, (_, j) => { const a = j / 28 * TAU; return [Math.cos(a) * TR, y + Math.sin(a) * TR, zb - 0.002]; }), 0.008, GOLDL, 4);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; for (const sg of [-1]) ball(ch, Math.cos(a) * r * 0.915, y + Math.sin(a) * r * 0.915, z + sg * (L / 2 - 0.012), 0.014, 0.014, 0.014, GOLDL, 5); }
    }
    // 청사초롱 (원점 = 거는 고리 · 아래로 늘어짐): 위 붉은 비단 · 아래 푸른 비단 · 금 테 · 술 — 모두 빛 재질 (밝기는 hl1~4)
    function lantern(v) {
      const lat = (pts, col) => v.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 9), null, col);
      v.add(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 4), mtx(0, -0.035, 0), 0x6a4a18); lat([[0.0, -0.07], [0.045, -0.075], [0.052, -0.09], [0.05, -0.1]].reverse(), 0xb07a28);
      lat([[0.06, -0.19], [0.074, -0.165], [0.072, -0.125], [0.05, -0.1]], 0xff3a2c); lat([[0.05, -0.28], [0.072, -0.255], [0.074, -0.215], [0.06, -0.19]], 0x2f6aff);
      for (const y of [-0.1, -0.19, -0.28]) v.add(new THREE.TorusGeometry(y === -0.19 ? 0.0635 : 0.052, 0.006, 3, 9).rotateX(PI / 2), mtx(0, y, 0), 0xe0a840); lat([[0, -0.3], [0.04, -0.296], [0.05, -0.28]], 0xb07a28);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; v.add(new THREE.BoxGeometry(0.003, 0.17, 0.003), mtx(Math.cos(a) * 0.072, -0.19, Math.sin(a) * 0.072), 0xffd890); } ball(v, 0, -0.315, 0, 0.014, 0.014, 0.014, 0xffc860, 6); v.add(new THREE.ConeGeometry(0.02, 0.1, 6), mtx(0, -0.37, 0), 0xc02028);
    }
    function wheel() {
      const t = new VB(), m = new VB(), RL = 0.3, prof = [[-0.13, 0.3], [-0.155, 0.355], [-0.145, 0.43], [-0.09, 0.46], [0.09, 0.46], [0.145, 0.43], [0.155, 0.355], [0.13, 0.3]];
      MK.latheX(t, prof, 24, 0x141416, (p) => [0, p[1], p[2]]); for (let i = 0; i < 16; i++) for (const s of [1, -1]) { const a = (i + (s > 0 ? 0 : 0.5)) / 16 * TAU; t.box(s > 0 ? 0.01 : -0.14, WR - 0.006, -0.026, s > 0 ? 0.14 : -0.01, WR + 0.004, 0.026, 0x1c1c1f, 0, 0, 0); const q = t.p, n = t.n, e = q.length, c = Math.cos(a), sn = Math.sin(a); for (let k = e - 108; k < e; k += 3) for (const A of [q, n]) { const yy = A[k + 1], zz = A[k + 2]; A[k + 1] = yy * c - zz * sn; A[k + 2] = yy * sn + zz * c; } }
      for (const s of [1, -1]) {
        MK.latheX(m, [[s * 0.1, RL + 0.004], [s * 0.146, RL + 0.004], [s * 0.152, RL - 0.012], [s * 0.13, RL - 0.03], [s * 0.085, 0.24], [s * 0.1, 0.001]], 20, (p, i) => (i <= 3 ? GOLD : RD), () => [s, 0, 0]);
        // 마차 바퀴살 여덟 (금 · 끝 구슬) + 연꽃 허브
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), sn = Math.sin(a); sweep(m, [[s * 0.135, c * 0.06, sn * 0.06], [s * 0.112, c * 0.17, sn * 0.17], [s * 0.128, c * 0.275, sn * 0.275]], (q) => 0.021 - 0.008 * Math.sin(q * PI), GOLDL, 4); m.add(new THREE.SphereGeometry(1, 5, 3), mtx(s * 0.138, c * 0.088, sn * 0.088, a, 0, 0, 0.014, 0.036, 0.022), GOLD); m.add(new THREE.SphereGeometry(1, 4, 2), mtx(s * 0.112, Math.cos(a + PI / 8) * 0.215, Math.sin(a + PI / 8) * 0.215, 0, 0, 0, 0.014, 0.018, 0.018), GOLDL); }
        ball(m, s * 0.14, 0, 0, 0.03, 0.062, 0.062, RDL, 8); ball(m, s * 0.166, 0, 0, 0.014, 0.026, 0.026, GOLDL, 6);
      }
      const tire = t.build(), rim = m.build(), a = new VB(), b = new VB(); a.add(new THREE.CylinderGeometry(WR, WR, 0.3, 12).rotateZ(PI / 2), null, 0x161618); for (const s of [1, -1]) b.add(new THREE.CircleGeometry(RL, 10).rotateY(s * PI / 2), mtx(s * 0.153, 0, 0), GOLD); tire.userData.lo = a.build(); rim.userData.lo = b.build(); return { tire, rim };
    }
    function build() {
      const gl = new VB(), mt = new VB(), ch = new VB(), sg = new VB(), lo = { gl: new VB(), mt: new VB(), ch: new VB() }, fx = {}; for (const k of ['hl0', 'emb', 'tail', 'brake', 'amb']) fx[k] = new VB();
      // ---- 차대 · 바닥 · 범퍼 ----
      for (const s of [1, -1]) mt.box(s * 0.36, 0.4, -2.08, s * 0.5, 0.52, 2.0, STEEL); mt.box(-0.84, 0.52, -2.02, 0.84, 0.56, 0.72, INK); for (const z of [ZF, ZR]) { tube(mt, [-0.66, 0.46, z], [0.66, 0.46, z], 0.045, STEEL, 8); ball(mt, 0, 0.45, z, 0.13, 0.12, 0.13, STEEL, 8); }
      for (const s of [1, -1]) for (const z of [0.5, -0.1, -0.5]) mt.box(s * 0.5, 0.42, z - 0.02, s * 0.88, 0.46, z + 0.02, STEEL);
      // ---- 옆판: 가마의 난간처럼 굽이치는 윗선 · 바퀴 자리는 둥글게 비움 ----
      const top = smooth([[0, 1.24, -2.06], [0, 1.27, -1.8], [0, 1.2, -1.5], [0, 1.16, -1.15], [0, 1.22, -0.72], [0, 1.24, -0.5], [0, 1.08, -0.3], [0, 1.03, 0.05], [0, 1.1, 0.38], [0, 1.26, 0.6], [0, 1.27, 0.72]], 2).map((p) => [p[2], p[1]]);
      const prof = [[0.72, 0.56], [0.58, 0.56], [-0.52, 0.56], ...arcPts(ZR, 0.46, 0.57, 0.18, PI - 0.18, 12), [-2.06, 0.56], ...top];
      for (const s of [1, -1]) {
        plate(gl, prof, 0.9, 0.05, RD, s); sweep(ch, top.map(([z, y]) => [s * 0.877, y + 0.006, z]), 0.017, GOLDL, 5, { cap: true });
        // 옆판 안칸: 금 테를 두른 짙은 판 + 연꽃 문양 (앞문 · 뒤칸)
        const X = s * 0.903, pan = (z0, z1, y0, y1, f) => { gl.box(Math.min(X, X + s * 0.006), y0, z0, Math.max(X, X + s * 0.006), y1, z1, f || RDD); for (const y of [y0, y1]) rod(ch, [X + s * 0.007, y, z0], [X + s * 0.007, y, z1], 0.007, GOLD, 4); for (const z of [z0, z1]) rod(ch, [X + s * 0.007, y0, z], [X + s * 0.007, y1, z], 0.007, GOLD, 4); };
        pan(-0.42, 0.52, 0.63, 0.98); pan(-2.0, -1.78, 0.68, 1.14, INK);
        const F = (X2, Y2) => [s * 0.9095, Y2, X2]; F.ax = [s, 0, 0]; F.ey = [0, 1, 0];
        hwi(gl, F, 0.15, 0.805, 0.1, 1, [DC.r, DC.y, DC.g, DC.b, DC.w], 0.05, 0.001); hwi(gl, F, -0.05, 0.805, 0.1, -1, [DC.r, DC.y, DC.g, DC.b, DC.w], 0.05, 0.001); lotus(gl, F, 0.05, 0.805, 0.145, DC.g, DC.b, 0.0045);
        for (const y of [0.78, 0.91, 1.04]) for (let k = 0; k < 2; k++) ball(ch, s * 0.912, y, -1.94 + k * 0.1, 0.008, 0.026, 0.026, k ? GOLD : GOLDL, 8);
        // 문 손잡이: 금 고리 · 발판: 나무 + 금 테 · 밑에 늘어진 금 장식
        sweep(ch, Array.from({ length: 11 }, (_, i) => { const a = i / 10 * TAU; return [s * 0.925, 0.985 + Math.sin(a) * 0.035, -0.34 + Math.cos(a) * 0.035]; }), 0.008, GOLDL, 4); ball(ch, s * 0.918, 1.02, -0.34, 0.014, 0.02, 0.02, GOLD, 8);
        mt.box(Math.min(s * 0.86, s * 1.0), 0.44, -0.5, Math.max(s * 0.86, s * 1.0), 0.475, 0.56, 0x3a1a10); rod(ch, [s * 1.0, 0.458, -0.52], [s * 1.0, 0.458, 0.58], 0.016, GOLD, 6);
        fender(gl, ZF, s, -0.05, PI + 0.02, RDL); fender(gl, ZR, s, 0.1, PI - 0.1, RDL);
        for (const [zc, a0, a1] of [[ZF, -0.05, PI + 0.02], [ZR, 0.1, PI - 0.1]]) { sweep(ch, arcPts(zc, 0.46, 0.562, a0, a1, 14).map(([z, y]) => [s * 0.99, y, z]), 0.014, GOLDL, 4, { cap: true }); for (const a of [a0, a1]) { const c = [s * 0.99, 0.46 + Math.sin(a) * 0.62 + 0.0, zc + Math.cos(a) * 0.6]; curl(ch, c, 0.05, 1.2, a < 1 ? 1 : -1, 0.014, GOLDL, s * 0.012, 9, a < 1 ? PI : 0); } for (let i = 1; i < 8; i++) { const a = a0 + (a1 - a0) * i / 8; ball(ch, s * 0.93, 0.46 + Math.sin(a) * 0.612, zc + Math.cos(a) * 0.612, 0.018, 0.018, 0.018, i % 2 ? GOLDL : GOLD, 6); } }
        lo.gl.box(Math.min(s * 0.84, s * 0.9), 0.56, -2.06, Math.max(s * 0.84, s * 0.9), 1.2, 0.72, RD); for (const zc of [ZF, ZR]) lo.gl.box(Math.min(s * 0.6, s * 0.98), 0.9, zc - 0.5, Math.max(s * 0.6, s * 0.98), 1.06, zc + 0.5, RDL);
        // 바퀴 집 안벽
        mt.box(Math.min(s * 0.628, s * 0.642), 0.56, ZR - 0.5, Math.max(s * 0.628, s * 0.642), 1.04, ZR + 0.5, INK);
        mt.box(Math.min(s * 0.52, s * 0.6), 0.5, 0.66, Math.max(s * 0.52, s * 0.6), 1.05, 1.8, INK);
      }
      // ---- 뒤판 · 앞판(방화벽) ----
      gl.box(-0.9, 0.56, -2.07, 0.9, 1.22, -2.02, RD); rod(ch, [-0.9, 1.235, -2.045], [0.9, 1.235, -2.045], 0.017, GOLDL, 6); gl.box(-0.88, 0.56, 0.62, 0.88, 1.27, 0.68, RDD);
      // ---- 보닛: 네모난 둥근 통 + 가운데 금 능선 · 옆 구름 모양 숨구멍 ----
      loftZ(gl, [[0.68, 0.94, 0.72, 0.33, 0.34, 7], [0.74, 0.945, 0.73, 0.335, 0.34, 7], [1.3, 0.935, 0.66, 0.315, 0.33, 6], [1.8, 0.91, 0.58, 0.28, 0.31, 6], [1.9, 0.9, 0.55, 0.255, 0.3, 6]], RD, 26); loftZ(lo.gl, [[0.68, 0.94, 0.7, 0.33, 0.34, 5], [1.9, 0.9, 0.55, 0.26, 0.3, 5]], RD, 8);
      for (const x of [-0.3, 0, 0.3]) rod(ch, [x, 1.286 - Math.abs(x) * 0.01, 0.74], [x * 0.8, 1.195, 1.76], x ? 0.008 : 0.014, x ? GOLD : GOLDL, 5);
      for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const z = 0.84 + k * 0.19, x = s * (0.735 - (z - 0.74) * 0.125); curl(ch, [x, 1.15, z], 0.056, 1.15, 1, 0.012, k % 2 ? GOLD : GOLDL, s * 0.008, 11, PI); curl(ch, [x - s * 0.012, 1.12, z + 0.078], 0.036, 1.0, -1, 0.01, GOLD, s * 0.006, 9, 0); }
      // ---- 앞 그릴: 문살(卍 아닌 아자살) 금 격자 · 둥근 전조등(금 해 테) · 범퍼 ----
      gl.box(-0.5, 0.64, 1.86, 0.5, 1.1, 1.93, INK); { const Z = 1.945, X0 = 0.46, Y0 = 0.67, Y1 = 1.07; for (const x of [-X0, X0]) rod(ch, [x, Y0, Z], [x, Y1, Z], 0.016, GOLDL, 6); for (const y of [Y0, Y1]) rod(ch, [-X0, y, Z], [X0, y, Z], 0.016, GOLDL, 6);
        for (let i = -5; i <= 5; i++) { const x = i * 0.078; rod(ch, [x, Y0, Z], [x, i % 2 ? 0.94 : Y1, Z], 0.006, GOLD, 4); } for (const y of [0.76, 0.85, 0.94]) rod(ch, [-X0, y, Z + 0.004], [X0, y, Z + 0.004], 0.006, GOLD, 4); }
      for (const s of [1, -1]) { const c = [s * 0.74, 0.98, 1.84]; ball(gl, c[0], c[1], c[2] - 0.04, 0.125, 0.125, 0.14, RDL, 14); fx.hl0.add(new THREE.SphereGeometry(1, 16, 8), mtx(c[0], c[1], c[2] + 0.075, 0, 0, 0, 0.088, 0.088, 0.034), 0xfff0c8); ch.add(new THREE.TorusGeometry(0.1, 0.016, 5, 18), mtx(c[0], c[1], c[2] + 0.07), GOLDL); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ch.add(new THREE.ConeGeometry(0.013, i % 2 ? 0.03 : 0.045, 4), mtx(c[0] + Math.cos(a) * (i % 2 ? 0.125 : 0.132), c[1] + Math.sin(a) * (i % 2 ? 0.125 : 0.132), c[2] + 0.062, 0, 0, a - PI / 2), GOLD); } lo.ch.add(new THREE.CircleGeometry(0.1, 8), mtx(c[0], c[1], c[2] + 0.11), 0xd8c89a);
        // 안개등 자리 금 꽃 · 견인 고리
        ball(ch, s * 0.62, 0.555, 2.095, 0.045, 0.045, 0.025, GOLD, 8); sweep(ch, Array.from({ length: 9 }, (_, i) => { const a = -0.3 + i / 8 * 3.7; return [s * 0.3, 0.53 + Math.cos(a) * 0.045, 2.15 + Math.sin(a) * 0.05]; }), 0.013, GOLDL, 4); }
      { const P = []; for (let i = 0; i <= 12; i++) { const u = i / 6 - 1; P.push([u * 0.98, 0.54 + 0.05 * Math.pow(Math.abs(u), 3), 2.12 - 0.2 * u * u]); } sweep(gl, P, 0.062, INK, 8, { cap: true, ell: [1.25, 0.8] }); sweep(ch, P.map((p) => [p[0], p[1] + 0.07, p[2] + 0.01]), 0.011, GOLDL, 5); sweep(ch, P.map((p) => [p[0], p[1] - 0.07, p[2] + 0.01]), 0.011, GOLDL, 5); for (const e of [P[0], P[12]]) ball(ch, e[0], e[1], e[2], 0.05, 0.07, 0.05, GOLD, 8); lo.gl.box(-0.96, 0.48, 1.94, 0.96, 0.6, 2.1, INK); }
      ram(gl, ch, mt, fx, lo);
      // ---- 기둥 넷(붉은 둥근 기둥 · 단청 머리 · 금 주춧돌) + 기와지붕 · 앞 유리 ----
      for (const s of [1, -1]) for (const [z, y0] of [[0.66, 1.24], [-1.98, 1.22]]) { tube(gl, [s * 0.85, y0, z], [s * 0.85, 1.9, z], 0.034, RDL, 10); for (const [y, r, h, c] of [[y0 + 0.02, 0.05, 0.05, GOLD], [1.72, 0.04, 0.035, GOLDL], [1.76, 0.042, 0.04, DC.b], [1.8, 0.043, 0.04, DC.w], [1.84, 0.045, 0.04, DC.g], [1.885, 0.055, 0.05, DC.y]]) gl.add(new THREE.CylinderGeometry(r, r, h, 9, 1, r < 0.05), mtx(s * 0.85, y, z), c); for (const d of [1, -1]) { curl(gl, [s * 0.85, 1.845, z + d * 0.09], 0.05, 1.1, d, 0.017, DC.g, 0, 11, d > 0 ? PI : 0); } lo.gl.box(s * 0.85 - 0.03, 1.2, z - 0.03, s * 0.85 + 0.03, 1.95, z + 0.03, RD); }
      // 창방(기둥을 잇는 단청 보): 오색 마디
      for (const s of [1, -1]) { const N2 = 15; for (let i = 0; i < N2; i++) { const a = lerp(0.62, -1.94, i / N2), b = lerp(0.62, -1.94, (i + 1) / N2); mt.box(s * 0.85 - 0.022, 1.855, b + 0.002, s * 0.85 + 0.022, 1.905, a - 0.002, [DC.g, DC.r, DC.y, DC.b, DC.w][i % 5 === 4 ? 4 : i % 4]); } }
      for (const z of [0.66, -1.98]) for (let i = 0; i < 11; i++) { const a = lerp(-0.82, 0.82, i / 11), b = lerp(-0.82, 0.82, (i + 1) / 11); mt.box(a + 0.002, 1.855, z - 0.022, b - 0.002, 1.905, z + 0.022, [DC.g, DC.r, DC.y, DC.b][i % 4]); }
      roof(gl, ch, mt, lo.gl);
      sg.add(new THREE.PlaneGeometry(1.62, 0.56), mtx(0, 1.56, 0.668), 0x8fa4ae); sg.add(new THREE.PlaneGeometry(1.62, 0.56).rotateY(PI), mtx(0, 1.56, 0.664), 0x8fa4ae); rod(ch, [-0.82, 1.285, 0.668], [0.82, 1.285, 0.668], 0.014, GOLDL, 5); for (const s of [1, -1]) { curl(ch, [s * 0.74, 1.34, 0.672], 0.05, 1.2, s, 0.009, GOLD, 0, 12); rod(mt, [s * 0.5, 1.3, 0.685], [s * 0.1, 1.335, 0.685], 0.007, INK, 4); }
      // ---- 대시: 나전 칠기 판(자개 꽃) · 금 계기 둘 · 핸들 ----
      gl.box(-0.84, 1.02, 0.42, 0.84, 1.25, 0.62, 0x0e0b10); rod(ch, [-0.84, 1.25, 0.42], [0.84, 1.25, 0.42], 0.012, GOLDL, 5); for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.13; if (x > 0.2 && x < 0.64) continue; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; mt.add(new THREE.CircleGeometry(0.014, 6).rotateY(PI), mtx(x + Math.cos(a) * 0.018, 1.13 + Math.sin(a) * 0.018, 0.418), [0x9ab4b0, 0xb49ab0, 0xa8b49a][k % 3]); } }
      for (const dx of [-0.085, 0.085]) { mt.add(new THREE.CircleGeometry(0.06, 16).rotateY(PI), mtx(0.42 + dx, 1.2, 0.4165), 0x1a1a20); ch.add(new THREE.TorusGeometry(0.062, 0.008, 5, 18), mtx(0.42 + dx, 1.2, 0.416), GOLDL); fx.amb.add(new THREE.BoxGeometry(0.004, 0.045, 0.002), mtx(0.42 + dx, 1.212, 0.4145, 0, 0, dx > 0 ? 0.6 : -0.6), 0xffb850); }
      { const [cx, cy, cz, th, rr] = WHEEL.uaz, m = mtx(cx, cy, cz, th, 0, 0); gl.add(new THREE.TorusGeometry(rr, 0.016, 7, 26), m, 0x3a1410); for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2; ch.add(new THREE.BoxGeometry(rr * 0.95, 0.018, 0.012), m.clone().multiply(mtx(Math.cos(a) * rr * 0.5, Math.sin(a) * rr * 0.5, 0, 0, 0, a)), GOLD); } ch.add(new THREE.SphereGeometry(1, 12, 6), m.clone().multiply(mtx(0, 0, -0.01, 0, 0, 0, 0.05, 0.05, 0.02)), GOLDL); gl.add(new THREE.SphereGeometry(1, 8, 5), m.clone().multiply(mtx(0, 0, -0.03, 0, 0, 0, 0.026, 0.026, 0.01)), RDL); tube(mt, [cx, cy - 0.01, cz + 0.03], [cx, cy - 0.16, cz + 0.2], 0.022, INK, 7); }
      // ---- 좌석 넷: 붉은 비단 누빔 + 색동 방석 + 양털 등받이 덮개 ----
      for (const s of [1, -1]) for (const [z, tl] of [[-0.05, 0.2], [-1.0, 0.24]]) {
        const cx = s * 0.42, z1 = z + 0.33, z2 = z - 0.22; loftZ(mt, [[z1, 0.82, 0.19, 0.03, 0.06, 3, cx], [z1 - 0.04, 0.85, 0.215, 0.05, 0.08, 3.6, cx], [(z1 + z2) / 2, 0.85, 0.225, 0.045, 0.08, 4, cx], [z2, 0.84, 0.2, 0.04, 0.07, 3, cx]], 0x6e0e18, 10); mt.box(cx - 0.18, 0.56, z - 0.18, cx + 0.18, 0.8, z + 0.26, 0x2a1410);
        for (let k = 0; k < 7; k++) { const a = z2 + 0.03 + k * 0.066; mt.box(cx - 0.175, 0.885, a, cx + 0.175, 0.903, a + 0.066, SAEK[k]); }
        xf(mt, mtx(cx, 0.86, z - 0.24, -PI / 2 - tl, 0, 0), (t) => loftZ(t, [[0, 0, 0.2, 0.05, 0.04, 3], [0.05, 0, 0.225, 0.06, 0.05, 4], [0.4, 0, 0.23, 0.065, 0.045, 4], [0.6, 0, 0.2, 0.06, 0.04, 4], [0.66, 0, 0.15, 0.035, 0.03, 3]], 0x6e0e18, 10));
        for (let k = 0; k < 11; k++) { const u = (k % 4) / 3 - 0.5 + (k > 7 ? 0.16 : 0), h = 0.4 + Math.floor(k / 4) * 0.1, zz = z - 0.24 - Math.sin(tl) * h; mt.add(new THREE.SphereGeometry(1, 6, 4), mtx(cx + u * 0.34, 0.86 + Math.cos(tl) * h + 0.02, zz - 0.045, k, k, 0, 0.075, 0.07, 0.05), k % 2 ? WOOL : WOOL2); } sweep(ch, [[cx - 0.19, 1.48, z - 0.24 - Math.sin(tl) * 0.64], [cx, 1.53, z - 0.24 - Math.sin(tl) * 0.68], [cx + 0.19, 1.48, z - 0.24 - Math.sin(tl) * 0.64]], 0.014, GOLDL, 6, { cap: true });
      }
      // 대청 등: 지붕 안쪽 가운데 은은한 빛
      fx.amb.add(new THREE.SphereGeometry(1, 10, 6), mtx(0, 2.02, -0.55, 0, 0, 0, 0.09, 0.05, 0.09), 0xffc070); ch.add(new THREE.TorusGeometry(0.095, 0.01, 4, 16).rotateX(PI / 2), mtx(0, 2.03, -0.55), GOLD);
      // ---- 뒤: 북(스페어타이어 자리) · 받침 · 미등(홍등) · 번호판 · 복주머니 ----
      for (const s of [1, -1]) { for (const y of [0.64, 1.16]) rod(ch, [s * 0.46, y, -2.078], [s * 0.86, y, -2.078], 0.008, GOLD, 4); for (const x of [0.46, 0.86]) rod(ch, [s * x, 0.64, -2.078], [s * x, 1.16, -2.078], 0.008, GOLD, 4); for (const [x, y, r, d] of [[0.56, 1.09, 0.04, 1], [0.55, 0.71, 0.04, -1]]) { const o = []; for (let i = 0; i <= 11; i++) { const t = i / 11, a = d * (t * 7 - 1.4), q = r * (1 - 0.8 * t); o.push([s * (x + Math.cos(a) * q), y + Math.sin(a) * q, -2.08]); } sweep(ch, o, (t) => 0.009 * (1 - 0.5 * t), GOLDL, 4); } }
      drum(gl, ch, mt, lo.mt, 1.02, -2.29, 0.4, 0.32); for (const s of [1, -1]) { rod(mt, [s * 0.26, 0.58, -2.06], [s * 0.26, 0.64, -2.32], 0.022, STEEL, 6); rod(mt, [s * 0.3, 0.9, -2.06], [s * 0.39, 1.0, -2.2], 0.018, GOLDD, 5);
        fx.tail.add(new THREE.SphereGeometry(1, 10, 6), mtx(s * 0.74, 1.0, -2.085, 0, 0, 0, 0.055, 0.075, 0.03), 0xd81818); fx.brake.add(new THREE.SphereGeometry(1, 10, 6), mtx(s * 0.74, 1.0, -2.088, 0, 0, 0, 0.056, 0.076, 0.031), 0xff3a2a); for (const y of [0.92, 1.08]) ch.add(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10), mtx(s * 0.74, y, -2.085), GOLDL); pouch(mt, ch, s * 0.74, 0.74, -2.13, 0.085, s > 0 ? 0xb01c2c : 0x21428c, s > 0 ? 0xd8a028 : 0xc85c80, s, true); }
      gl.box(-0.94, 0.46, -2.14, 0.94, 0.56, -2.06, INK); rod(ch, [-0.94, 0.565, -2.13], [0.94, 0.565, -2.13], 0.011, GOLDL, 5);
      // ---- 묶음 · 거리 단계 · 등롱(흔들림) ----
      gl.lo = lo.gl; mt.lo = lo.mt; ch.lo = lo.ch; fx.amb.lo = false; fx.emb.lo = false; const W = wheel(), mov = {};
      [[1, 0], [-1, 0], [1, 1], [-1, 1]].forEach(([s, rear], i) => { const p = roofAt(s > 0 ? 0 : 2, s > 0 ? rear : 1 - rear, 0.965), v = new VB(); lantern(v); v.lo = new VB(); v.lo.add(new THREE.BoxGeometry(0.11, 0.09, 0.11), mtx(0, -0.145, 0), 0xff3a2c); v.lo.add(new THREE.BoxGeometry(0.11, 0.09, 0.11), mtx(0, -0.235, 0), 0x2f6aff); mov['lan' + i] = { pivot: [p[0], p[1] - 0.045, p[2]], fx: { ['hl' + (i + 1)]: v } }; });
      // 흔들림: 달리는 속도 · 가속 · 바람에 따라 — 등마다 박자가 조금 다름
      const anim = (P, C) => { const M = P.mov, st = C && C.st; if (!M || !M.lan0 || !st) return; const r = clamp((C.sp || 0) / 22, 0, 1), dt = C.dt || 0; st.lt = (st.lt || 0) + dt * (2.2 + 4.5 * r); const back = r * 0.5; st.lb = (st.lb || 0) + (back - (st.lb || 0)) * Math.min(1, dt * 3); for (let i = 0; i < 4; i++) { const g = M['lan' + i]; g.rotation.x = st.lb + Math.sin(st.lt + i * 1.7) * (0.04 + 0.09 * r); g.rotation.z = Math.sin(st.lt * 0.83 + i * 2.3) * (0.05 + 0.07 * r); } };
      return { gloss: gl, matte: mt, chrome: ch, sglass: sg, fx, mov, wheel: W.tire, rim: W.rim, wheels: [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]], wr: WR, efx: { kind: 'ram', screens: [], under: { w: 2.1, l: 4.3, z: -0.1 }, beams: [[0.74, 0.98, 1.95], [-0.74, 0.98, 1.95]], trail: { y: 0.35, z0: -2.0, z1: 1.6, x: 0.98 }, anim } };
    }
    return { build };
  })();

  const reg = (id, fn) => { if (VSKINS[id]) VehModels.register(id, fn); };
  reg('moto_cruiser_ny', () => cruiserNy(MK.cruiser(VSKINS.moto_cruiser_ny)));
  reg('sedan_lux_ny', () => luxNy(VehModels.buildLux(VSKINS.sedan_lux_ny)));
  reg('uaz_redram', () => Ram.build());
})();
