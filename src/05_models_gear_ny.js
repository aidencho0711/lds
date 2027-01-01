// ============================================================
// 05_models_gear_ny.js — v46 새해 모음 「첫 해」 헬멧 · 가방 입체 장식 · 방패연 낙하산 꼬리 (스킨 표는 04_skins_ny.js 의 deco)
//  · 헬멧: kkachi 까치 깃 · ramhorn 상아빛 말린 뿔 + 양털 테 · dawn 부채 햇살 + 떠오른 해 · ram 금뿔 · 양 머리 판 · 상모 · eve 꼭대기 청동 종(용뉴) · 단청 띠
//  · 가방: knot 국화매듭 · kite 방패연과 얼레 · bok 주름 잡은 복주머니 · dawn 돋을새김 해와 봉우리 · ram 금빛 양 머리 · eve 처마 아래 청동 종
//  · 멀리(P.lo)는 실루엣을 만드는 큰 모양만 · 좌표는 05_models_gear.js 와 같음 (헬멧 = 머리 뼈 · 가방 = 가슴 뼈)
// ============================================================
(() => {
  const { BX, CY, SPH, TOR, M } = Models.kit, { put, smooth, pillow, ribbon, cord, taper, star, fluff, sp, bendS, orient, rimPts, ringPts, nS, onRear, rearZ } = Gear.kit, H = Gear.EXT.helm, K = Gear.EXT.pack;
  const V3 = THREE.Vector3, GOLD = 0xf2c14e, RG = 0xe6ad44, BZ = 0xd09a4a, CONE = (r, h, n) => new THREE.ConeGeometry(r, h, n);
  const grp = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  // 납작한 판 (윤곽 점 → 모서리를 살짝 깎은 두께 판)
  const slab = (pts, t, bv = 0.25) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: t * (1 - bv), bevelEnabled: bv > 0, bevelThickness: t * bv * 0.5, bevelSize: t * bv * 0.6, bevelSegments: 1 }); g.translate(0, 0, -t * (1 - bv) / 2); return g; };
  const starP = (R, r, n, a0 = Math.PI / 2) => Array.from({ length: n * 2 }, (_, i) => { const a = a0 + i * Math.PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
  // 말린 양뿔 (04_body_ny.js 투구와 같은 소용돌이) — 마디 주름은 굵기 물결
  function horn(g, m, s, o, lo) {
    const N = lo ? 12 : 30, pts = [], turn = o.turn, a0 = o.a0;
    for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + t * TAU * turn, R = o.R * Math.pow(1 - t, 0.72) * 0.86 + o.R * 0.14; pts.push([s * (o.c[0] + o.out * Math.pow(t, 1.15) - (o.inset || 0) * Math.pow(Math.max(0, 1 - t / 0.2), 1.6)), o.c[1] + Math.sin(a) * R, o.c[2] + Math.cos(a) * R]); }
    const nr = o.ridge || 22; put(g, taper(pts, (t) => o.r * (0.15 + 0.85 * Math.pow(1 - t, 0.75)) * (1 + (lo ? 0 : 0.085 * Math.sin(t * nr * TAU))), lo ? 6 : 11, lo ? 20 : nr * 5), m);
    const e = pts[N]; put(g, SPH(o.r * 0.2, 7, 5), m, e[0], e[1], e[2]);
    if (!lo) { const b = pts[0]; put(g, TOR(o.r * 1.02, o.r * 0.16, 6, 16), M('brass', o.ring || GOLD), b[0], b[1], b[2], Math.PI / 2 - a0 + 0.1, 0, 0); }
  }
  // 종: 몸 + 테 · 고리 · 연꽃 당좌 — 로컬 원점이 매단 자리
  function bell(g, h, lo, cell) {
    const R = h * 0.43, L = [[0, 0.3], [0.05, 0.62], [0.16, 0.78], [0.4, 0.86], [0.72, 0.95], [0.92, 1.06], [1, 1.04], [1, 0.9]].map(([y, r]) => new THREE.Vector2(r * R, -h * 0.12 - y * h * 0.88));
    const geo = new THREE.LatheGeometry(L, lo ? 10 : 24); put(g, smooth(geo), cell ? { cell, color: 0xffffff } : M('brass', BZ)); put(g, TOR(h * 0.12, h * 0.045, lo ? 4 : 7, lo ? 8 : 14), M('brass', BZ), 0, -h * 0.04, 0);
    if (lo) return; for (const [y, r] of [[0.2, 0.8], [0.34, 0.86], [0.93, 1.06]]) put(g, TOR(R * r, h * 0.016, 5, 28), M('brass', 0xe8bc70), 0, -h * 0.12 - y * h * 0.88, 0, Math.PI / 2, 0, 0);
    put(g, SPH(h * 0.075, 8, 6), M('gunmetal', 0x3a2410), 0, -h * 0.99, 0);
  }
  const tassel = (g, x, y, z, L, c, cap = GOLD, lo = false) => { put(g, SPH(L * 0.13, lo ? 6 : 9, lo ? 4 : 6), M('brass', cap), x, y, z); put(g, CY(L * 0.1, L * 0.17, L * 0.86, lo ? 6 : 10, 'y'), M('cloth', c), x, y - L * 0.5, z); if (!lo) { put(g, TOR(L * 0.125, L * 0.024, 4, 12), M('brass', cap), x, y - L * 0.22, z, Math.PI / 2, 0, 0); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; put(g, BX(L * 0.03, L * 0.7, L * 0.03), M('cloth', new THREE.Color(c).multiplyScalar(k % 2 ? 0.7 : 1.18).getHex()), x + Math.cos(a) * L * 0.15, y - L * 0.6, z + Math.sin(a) * L * 0.15, Math.sin(a) * 0.07, 0, -Math.cos(a) * 0.07); } } };
  const knot = (g, R, c, n = 6) => { const P = []; for (let i = 0; i < n * 10; i++) { const a = i / (n * 10) * TAU, r = R * (0.62 + 0.38 * Math.cos(a * n)); P.push([Math.sin(a) * r, Math.cos(a) * r, 0.0016 * Math.sin(a * n * 0.5)]); } put(g, cord(P, R * 0.1, 6, true, n * 22), M('cloth', c)); for (let k = 0; k < 4; k++) { const d = (k - 1.5) * R * 0.18; put(g, cord([[-R * 0.3, d, R * 0.1], [0, d, R * 0.18], [R * 0.3, d, R * 0.1]], R * 0.085, 6), M('cloth', new THREE.Color(c).multiplyScalar(k % 2 ? 0.78 : 1.15).getHex())); } put(g, SPH(R * 0.12, 9, 6), M('brass', GOLD), 0, 0, R * 0.27); };
  const disc = (g, R, cell, t, rim = GOLD, lo = false) => { put(g, new THREE.CircleGeometry(R, lo ? 14 : 30), { cell, color: 0xffffff }, 0, 0, t); put(g, CY(R, R, t, lo ? 14 : 30, 'z'), M('brass', rim), 0, 0, t / 2 - 0.0004); put(g, TOR(R, R * 0.075, lo ? 4 : 7, lo ? 14 : 32), M('brass', rim), 0, 0, t); };
  const plume = (g, x, y, z, L, cs, lo) => { for (let k = 0; k < (lo ? 4 : 9); k++) { const a = k / (lo ? 4 : 9) * TAU, c = cs[k % cs.length]; put(g, taper([[x, y, z], [x + Math.cos(a) * L * 0.22, y + L * 0.1, z + Math.sin(a) * L * 0.22], [x + Math.cos(a) * L * 0.42, y - L * 0.22, z + Math.sin(a) * L * 0.42], [x + Math.cos(a) * L * 0.44, y - L * 0.72, z + Math.sin(a) * L * 0.44]], (t) => L * (0.055 + 0.09 * t) * (t > 0.96 ? 0.5 : 1), lo ? 5 : 7, lo ? 6 : 12), M('cloth', c)); } };
  const woolRim = (g, P, c, r, rim, hex, w = 0.014) => { const G = cord(rimPts(c, r, rim, 0.007, P.lo ? 20 : 44), w, P.lo ? 5 : 8, true, P.lo ? 20 : 72); put(g, P.lo ? G : fluff(G, 0.006), { cell: 'nycurl', color: hex }); };
  const ridge = (g, c, r, a0, a1, off, w, m, lo) => { const pts = []; for (let k = 0; k <= 10; k++) { const th = lerp(a0, a1, k / 10), q = [c[0], c[1] + Math.sin(th) * (r[1] + off), c[2] + Math.cos(th) * (r[2] + off)]; pts.push(q); } put(g, cord(pts, w, lo ? 4 : 7, false, lo ? 8 : 26), m); return pts; };
  // ───────── 헬멧 ─────────
  H.kkachi = (g, P, c, r, rim) => {
    const wh = M('cloth', 0xf6f3ea), bl = M('cloth', 0x2f5fa0), dk = M('cloth', 0x151a2a);
    for (const s of [1, -1]) for (let k = 0; k < (P.lo ? 2 : 5); k++) put(g, bendS(pillow(0.03 - k * 0.002, 0.078 - k * 0.006, 0.008, [0.75, 0.55, 0.6], [0, 0, 0.1], P.lo ? [2, 3, 1] : [3, 6, 1]).rotateZ(-s * (0.5 + k * 0.17)), c, r, s * (1.0 + k * 0.17), 0.56 - k * 0.03, 0.003 + k * 0.0022), k % 2 ? M('cloth', 0xdcdde4) : wh);
    for (let k = 0; k < (P.lo ? 1 : 3); k++) { const x = (k - (P.lo ? 0 : 1)) * 0.028, pts = [[x * 0.6, c[1] + r[1] * 0.42, c[2] - r[2] * 0.92], [x, c[1] + r[1] * 0.44, c[2] - r[2] - 0.045], [x * 1.5, c[1] + r[1] * 0.56, c[2] - r[2] - 0.11 + Math.abs(x) * 0.6]]; put(g, ribbon(pts, () => [0, 1, 0.3], 0.03, 0.005, P.lo ? 5 : 12), k === 1 ? bl : dk); if (!P.lo) put(g, ribbon(pts.map((p) => [p[0], p[1] + 0.003, p[2]]), () => [0, 1, 0.3], 0.006, 0.003, 12), M('metal', 0x6aa0e0)); }
    if (P.lo) return; const q = sp(c, r, 0, 0.66, 0.004), o = grp(g, q[0], q[1], q[2]); orient(o, [q[3], q[4], q[5]]); knot(o, 0.017, 0xc2242c, 5);
  };
  H.ramhorn = (g, P, c, r, rim) => { woolRim(g, P, c, r, rim, 0xf6ece0); const m = { cell: 'leather', color: P.lo ? 0xd8bc88 : 0xe8cfa0 }; for (const s of [1, -1]) horn(g, m, s, { c: [0.118, c[1] + 0.06, -0.022], R: 0.07, r: 0.0225, out: 0.07, inset: 0.045, turn: 1.25, a0: 0.95, ridge: 18, ring: 0xd9a23c }, P.lo); };
  H.dawn = (g, P, c, r, rim, front) => {
    const gd = M('brass', GOLD), g2 = M('brass', 0xffe29a), ty = c[1] + r[1]; put(g, cord(rimPts(c, r, rim, 0.002, P.lo ? 20 : 48), 0.0055, P.lo ? 4 : 6, true, P.lo ? 20 : 72), gd);
    // 부채 햇살: 정수리 앞에서 세로로 선 빛살 아홉 + 가운데 떠오른 해
    const o = grp(g, 0, ty - 0.028, 0.052, -0.2, 0, 0), n = P.lo ? 5 : 9;
    for (let i = 0; i < n; i++) { const a = lerp(-1.32, 1.32, i / (n - 1)), L = (i % 2 ? 0.062 : 0.088) * (P.lo ? 1.05 : 1), w = i % 2 ? 0.008 : 0.0105, q = grp(o, Math.sin(a) * 0.034, Math.cos(a) * 0.034 * 0.9, 0, 0, 0, -a); put(q, slab([[-w, 0], [-w * 1.15, L * 0.35], [0, L], [w * 1.15, L * 0.35], [w, 0]], 0.0055, P.lo ? 0 : 0.3), i % 2 ? g2 : gd); if (!P.lo) put(q, SPH(0.0042, 8, 6), M('metal', i % 2 ? 0x6ad8a8 : 0xc2242c), 0, L * 0.34, 0.004); }
    put(o, SPH(0.03, P.lo ? 10 : 20, P.lo ? 7 : 14, 0, TAU, 0, Math.PI * 0.56).scale(1, 1, 0.42), M('metal', 0xe23a20), 0, -0.002, 0.004); put(o, SPH(0.02, P.lo ? 8 : 16, 8, 0, TAU, 0, Math.PI * 0.55).scale(1, 1, 0.3), { glow: 0xff9a4a }, 0, 0.0, 0.0135); put(o, TOR(0.031, 0.0034, 5, P.lo ? 10 : 22, Math.PI), g2, 0, -0.002, 0.003);
    if (P.lo) return;
    // 구름 받침 · 정수리에서 뒤로 넘는 금 능선 · 옆 구름 판 · 구슬 끈
    for (const x of [-0.032, -0.012, 0.012, 0.032]) put(o, SPH(0.0125, 12, 8).scale(1, 0.72, 0.8), M('metal', 0xf6efe0), x, -0.013 - Math.abs(x) * 0.1, 0.008);
    const pts = ridge(g, c, r, Math.PI * 0.52, Math.PI * 0.94, 0.004, 0.006, gd); for (let k = 2; k < 10; k += 2) put(g, SPH(0.0078, 9, 7), M('metal', k % 4 ? 0x6ad8a8 : 0xc2242c), pts[k][0], pts[k][1] + 0.002, pts[k][2]);
    for (const s of [1, -1]) { const q = sp(c, r, s * 1.02, 0.62, 0.004), w = grp(g, q[0], q[1], q[2]); orient(w, [q[3], q[4], q[5]]); disc(w, 0.022, 'nySun', 0.005); for (let i = 0; i < 9; i++) { const t = i / 8; put(g, SPH(i % 3 === 1 ? 0.0062 : 0.0044, 8, 6), M('metal', i % 3 === 1 ? 0xf0a030 : i % 2 ? 0xc2242c : 0xffe29a), s * (0.1 + 0.014 * Math.sin(t * Math.PI)), 0.075 - t * 0.088, 0.034 - t * 0.01); } }
  };
  H.ram = (g, P, c, r, rim) => {
    const gd = M('brass', RG), g2 = M('brass', 0xffe09a), ty = c[1] + r[1]; woolRim(g, P, c, r, rim, 0xd6363a, 0.0125);
    for (const s of [1, -1]) horn(g, gd, s, { c: [0.122, c[1] + 0.056, -0.03], R: 0.09, r: 0.03, out: 0.094, inset: 0.05, turn: 1.32, a0: 0.95, ridge: 24, ring: 0xffe09a }, P.lo);
    ridge(g, c, r, Math.PI * 0.3, Math.PI * 0.92, 0.003, 0.0075, gd, P.lo);
    put(g, CY(0.011, 0.02, 0.02, P.lo ? 7 : 14, 'y'), gd, 0, ty + 0.008, -0.004); put(g, CONE(0.0068, 0.05, P.lo ? 6 : 12), g2, 0, ty + 0.042, -0.004); plume(g, 0, ty + 0.02, -0.004, 0.07, [0xd8343a, 0xa81a22, 0xe8504a], P.lo);
    const q = sp(c, r, 0, 0.8, 0.006), o = grp(g, q[0], q[1], q[2]); orient(o, [q[3], q[4], q[5]]); disc(o, 0.027, 'nyRam', 0.006, RG, P.lo); if (P.lo) return;
    for (const s of [1, -1]) { const pts = []; for (let k = 0; k <= 8; k++) { const t = lerp(0.35, 2.6, k / 8), uy = Math.sin(t) * 0.84, a = s * (0.55 + 0.0 * k) + (t > Math.PI / 2 ? 0 : 0), z = Math.cos(t), p = sp(c, r, Math.atan2(s * 0.52, z * 0.84), Math.min(0.93, uy), 0.003); pts.push([p[0], p[1], p[2]]); } put(g, cord(pts, 0.0042, 5, false, 24), gd); for (let k = 1; k < 8; k += 2) put(g, SPH(0.0072, 8, 6), g2, pts[k][0], pts[k][1], pts[k][2]); }
  };
  H.eve = (g, P, c, r, rim) => {
    const bz = M('brass', BZ), ty = c[1] + r[1], lo = P.lo; put(g, cord(rimPts(c, r, rim, 0.002, lo ? 20 : 48), 0.005, lo ? 4 : 6, true, lo ? 20 : 72), bz);
    // 단청 띠 한 바퀴 + 청동 테 둘
    const band = (a) => lerp(0.56, 0.3, sstep(0.35, 2.7, Math.abs(a))), nf = nS(c, r); put(g, ribbon(ringPts(c, r, band, 0.004, lo ? 24 : 48), nf, 0.03, 0.004, lo ? 24 : 48, true), { cell: 'nydan', color: 0xffffff }); if (!lo) for (const d of [0.1, -0.1]) put(g, cord(ringPts(c, r, (a) => band(a) + d, 0.006, 44), 0.0026, 5, true, 60), bz);
    // 꼭대기: 청동 종을 거꾸로 엎은 정자 지붕 모양 받침 + 작은 종 + 용 모양 고리(용뉴)
    put(g, CY(0.03, 0.042, 0.012, lo ? 8 : 20, 'y'), bz, 0, ty + 0.002, -0.004); const o = grp(g, 0, ty + 0.082, -0.004); bell(o, 0.078, lo, lo ? null : 'nybrz');
    if (lo) return; for (const s of [1, -1]) put(g, cord([[s * 0.004, ty + 0.078, -0.004], [s * 0.022, ty + 0.094, -0.004], [s * 0.024, ty + 0.074, 0.002], [s * 0.034, ty + 0.07, 0.006]], 0.0036, 6, false, 20), M('brass', 0xe8bc70)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; put(g, SPH(0.0055, 8, 6), M('metal', k % 2 ? 0xb8242c : 0x3a7ec0), Math.cos(a) * 0.037, ty + 0.009, -0.004 + Math.sin(a) * 0.037); }
    for (const s of [1, -1]) { const q = sp(c, r, s * 1.55, band(1.55) - 0.16, 0.01), w = grp(g, q[0], q[1], q[2]); put(g, cord([[q[0] - s * 0.002, q[1] + 0.03, q[2]], [q[0], q[1], q[2]]], 0.002, 4), M('cloth', 0xa81c2a)); bell(w, 0.032, false); tassel(w, 0, -0.036, 0, 0.045, 0xc2242c, BZ); }
    const q = sp(c, r, Math.PI, 0.62, 0.004), w = grp(g, q[0], q[1], q[2]); orient(w, [q[3], q[4], q[5]]); disc(w, 0.03, 'nyBell', 0.005, BZ);
  };
  // ───────── 가방 ─────────
  const back = (g, B, x, y, d = 0) => grp(g, x, y, rearZ(B, x, y) - d, 0, Math.PI, 0);   // 로컬 +z = 등 뒤 바깥
  K.knot = (g, P, B) => { put(g, onRear(pillow(B.w * 0.98, 0.036, 0.006, [0.04, 0.2, 0.5], 0, [8, 2, 1]), B, 0, B.cy + 0.05), M('cloth', 0xa81c2a)); const o = back(g, B, 0, B.cy + 0.05, 0.012); if (P.lo) { put(o, SPH(0.04, 8, 6).scale(1, 1, 0.4), M('cloth', 0xc2242c)); return; } knot(o, 0.05, 0xc2242c, 6); for (const s of [1, -1]) tassel(o, s * 0.016, -0.062, 0.004, 0.075, s > 0 ? 0xc2242c : 0x1f6fb0); };
  K.kite = (g, P, B) => {
    const w = 0.27, h = 0.34, o = back(g, B, 0, B.cy + 0.02, 0.05); o.rotation.x = 0.06; const bow = (geo) => { const q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - Math.pow(q.getX(i) / (w / 2), 2) * 0.022); q.needsUpdate = true; return smooth(geo); };
    put(o, bow(new THREE.BoxGeometry(w, h, 0.004, 10, 1, 1)), { cell: 'nykite', color: 0xffffff }); if (!P.lo) for (const [x0, y0, x1, y1] of [[-w / 2, h / 2 + 0.006, w / 2, h / 2 + 0.006], [-w / 2, 0, w / 2, 0], [0, h / 2, 0, -h / 2]]) put(o, cord(Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = lerp(x0, x1, t); return [x, lerp(y0, y1, t), 0.004 - Math.pow(x / (w / 2), 2) * 0.022]; }), 0.0026, 5, false, 16), M('wood', 0xb88a4a));
    put(o, TOR(0.047, 0.005, P.lo ? 4 : 7, P.lo ? 14 : 30), M('cloth', 0xd8343a), 0, 0.011, 0.0035);
    // 꼬리 둘 (양 아래 귀) — 물결치며 늘어짐
    for (const [x, c, L] of [[-w / 2 + 0.014, 0xd8343a, 0.19], [w / 2 - 0.014, 0x1f6fb0, 0.16]]) { const pts = []; for (let k = 0; k <= 6; k++) pts.push([x + Math.sin(k * 1.4) * 0.011, -h / 2 - k / 6 * L, 0.006 + Math.sin(k * 1.1) * 0.012 - 0.018]); put(o, ribbon(pts, () => [0, 0, 1], 0.022, 0.002, P.lo ? 6 : 22), M('paper', c)); }
    if (P.lo) return; // 얼레: 가방 오른쪽 옆에 매단 나무 실패
    const e = grp(g, -(B.w / 2 + 0.05), B.cy - 0.02, B.cz, 0.15, 0, 0.1); put(e, CY(0.006, 0.006, 0.17, 10, 'y'), M('wood', 0x8a5a2c)); for (const y of [-0.045, 0.045]) { put(e, BX(0.074, 0.007, 0.012), M('wood', 0xb07a3c), 0, y, 0); put(e, BX(0.012, 0.007, 0.074), M('wood', 0xb07a3c), 0, y, 0); } for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; put(e, CY(0.0045, 0.0045, 0.104, 7, 'y'), M('wood', 0xc08a48), Math.cos(a) * 0.033, 0, Math.sin(a) * 0.033); } put(e, CY(0.031, 0.031, 0.07, 14, 'y'), M('cloth', 0xf4ecd8));
  };
  K.bok = (g, P, B, lidY) => {
    // 윗부분을 주름 잡아 묶은 목 + 위로 벌어진 주름 귀 · 붉은 끈 두 줄 · 앞 금 꽃 수 판 · 양옆 매듭과 술
    const y0 = lidY - 0.012, N = P.lo ? 12 : 48, rz = B.d * 0.42, rx = B.w * 0.36, G = (L) => { const V = [], U = [], I = []; L.forEach(([y, k, pl], i) => { for (let j = 0; j <= N; j++) { const a = j / N * TAU, f = 1 + pl * Math.cos(a * 12); V.push(Math.sin(a) * rx * k * f, y, Math.cos(a) * rz * k * f); U.push(j / N, i / (L.length - 1)); } }); for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); return smooth(q); };
    put(g, G([[0, 1.14, 0.02], [0.02, 1.0, 0.05], [0.044, 0.66, 0.1], [0.06, 0.56, 0.1], [0.078, 0.7, 0.13], [0.105, 0.96, 0.17], [0.112, 0.94, 0.17], [0.1, 0.7, 0.13], [0.07, 0.4, 0.1]]), { cell: 'nysilk', color: 0xc2242c }, 0, y0, B.cz); if (!P.lo) for (const d of [0.054, 0.064]) put(g, G([[-0.004, 0.6, 0.06], [0, 0.66, 0.06], [0.004, 0.6, 0.06]]), M('brass', GOLD), 0, y0 + d, B.cz);
    const o = back(g, B, 0, B.cy + 0.02, 0.006); disc(o, 0.085, 'nygold', 0.006, GOLD, P.lo); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; put(o, SPH(0.022, P.lo ? 7 : 14, P.lo ? 5 : 9).scale(1, 1, 0.45), M('cloth', 0xc2242c), Math.sin(a) * 0.031, Math.cos(a) * 0.031, 0.01); } put(o, SPH(0.0155, 12, 8).scale(1, 1, 0.6), M('brass', 0xffe29a), 0, 0, 0.016);
    if (P.lo) return; for (let k = 0; k < 15; k++) { const a = k / 15 * TAU; put(o, SPH(0.0038, 6, 5), M('brass', 0xfff0b8), Math.sin(a) * 0.066, Math.cos(a) * 0.066, 0.008); }
    for (const s of [1, -1]) { const q = grp(g, s * (rx * 0.62), y0 + 0.056, B.cz - rz * 0.5, 0, Math.PI, 0); put(g, cord([[s * rx * 0.3, y0 + 0.058, B.cz - rz * 0.6], [s * rx * 0.66, y0 + 0.03, B.cz - rz * 1.1], [s * B.w * 0.34, B.top - 0.06, rearZ(B, s * B.w * 0.34, B.top - 0.06) - 0.012]], 0.0042, 6, false, 16), M('cloth', 0xe8b84a)); const t = grp(g, s * B.w * 0.34, B.top - 0.082, rearZ(B, s * B.w * 0.34, B.top - 0.08) - 0.016, 0, Math.PI, 0); knot(t, 0.026, 0x1f6fb0, 5); tassel(t, 0, -0.034, 0.002, 0.085, s > 0 ? 0xe8b84a : 0x1f6fb0); q.visible = true; }
  };
  K.dawn = (g, P, B, lidY) => {
    const o = back(g, B, 0, B.cy + 0.055, 0.008), gd = M('brass', GOLD), g2 = M('brass', 0xffe29a), lo = P.lo, n = lo ? 8 : 18;
    for (let i = 0; i < n; i++) { const a = lerp(-1.75, 1.75, i / (n - 1)), L = i % 2 ? 0.048 : 0.074, q = grp(o, Math.sin(a) * 0.056, Math.cos(a) * 0.056, 0.004, 0, 0, -a), w = i % 2 ? 0.005 : 0.0078; put(q, slab([[-w, 0], [0, L], [w, 0]], 0.007, lo ? 0 : 0.3), i % 2 ? g2 : gd); }
    put(o, SPH(0.05, lo ? 12 : 26, lo ? 8 : 16).scale(1, 1, 0.3), M('metal', 0xe23a20), 0, 0, 0.004); put(o, SPH(0.034, lo ? 10 : 20, 10).scale(1, 1, 0.22), { glow: 0xff8f42 }, 0, 0.002, 0.0125); put(o, TOR(0.052, 0.0046, lo ? 4 : 7, lo ? 14 : 34), g2, 0, 0, 0.005);
    // 봉우리 다섯(금 테) · 파도 두 줄
    const peak = (x, y, w, h, c, z) => { const pt = []; for (let k = 0; k <= (lo ? 6 : 14); k++) { const t = k / (lo ? 6 : 14) * 2 - 1; pt.push([t * w, h * Math.pow(Math.cos(t * Math.PI / 2), 0.8)]); } pt.push([w, -0.03], [-w, -0.03]); const q = grp(o, x, y, z); put(q, slab(pt, 0.01, lo ? 0 : 0.2), M('cloth', c)); if (!lo) put(q, cord(pt.slice(0, 15).map((p) => [p[0], p[1], 0.006]), 0.0022, 5, false, 28), gd); };
    peak(-0.062, -0.072, 0.05, 0.05, 0x4a2c6c, 0.006); peak(0.062, -0.072, 0.05, 0.046, 0x4a2c6c, 0.006); peak(0, -0.076, 0.055, 0.058, 0x2c2a68, 0.01); peak(-0.036, -0.088, 0.045, 0.034, 0x173e62, 0.015); peak(0.038, -0.088, 0.045, 0.032, 0x173e62, 0.015);
    for (let j = 0; j < (lo ? 1 : 2); j++) for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.036 + (j ? 0.018 : 0); if (Math.abs(x) > 0.11) continue; put(o, TOR(0.0165, 0.0036, lo ? 4 : 6, lo ? 6 : 14, Math.PI), M('metal', 0xf6efe0), x, -0.124 - j * 0.011, 0.02 + j * 0.003); if (!lo) put(o, TOR(0.0095, 0.0028, 5, 10, Math.PI), M('metal', 0x3a7ec0), x, -0.124 - j * 0.011, 0.02 + j * 0.003); }
    if (lo) return; const k = grp(g, 0, lidY + 0.006, B.cz - B.d * 0.42, 0.2, Math.PI, 0); knot(k, 0.034, 0xa81c2a, 6); for (const s of [1, -1]) { const x = s * B.w * 0.42, y = B.top - 0.05, t = grp(g, x, y, rearZ(B, x, y) - 0.016, 0, Math.PI, 0); put(t, SPH(0.0125, 10, 8), M('metal', 0x6ad8a8)); put(t, TOR(0.014, 0.0026, 5, 16), gd); tassel(t, 0, -0.026, 0, 0.1, s > 0 ? 0xa81c2a : 0x232c72); }
  };
  K.ram = (g, P, B, lidY) => {
    const o = back(g, B, 0, B.cy + 0.05, 0.016), gd = M('brass', RG), g2 = M('brass', 0xffe09a), lo = P.lo;
    // 양 머리: 이마 · 콧등 · 주둥이 · 눈(붉은 빛) · 곱슬 앞머리
    put(o, pillow(0.085, 0.07, 0.046, [0.6, 0.6, 0.7], [0, 0, 0.2], lo ? [3, 3, 2] : [8, 7, 4]), gd, 0, 0.018, 0.008); put(o, pillow(0.056, 0.092, 0.05, [0.6, 0.5, 0.7], [0, 0, 0.2], lo ? [3, 3, 2] : [7, 8, 4], [0.0, 0.0]), gd, 0, -0.038, 0.016); put(o, pillow(0.046, 0.032, 0.03, [0.7, 0.7, 0.7], [0, 0, 0.2], lo ? [2, 2, 2] : [6, 5, 4]), g2, 0, -0.077, 0.027);
    for (const s of [1, -1]) { horn(o, gd, s, { c: [0.058, 0.03, 0.0], R: 0.062, r: 0.0205, out: 0.034, turn: 1.3, a0: 1.5, ridge: 20, ring: 0xffe09a }, lo); put(o, SPH(0.0062, 9, 7), { glow: 0xff5a2a }, s * 0.0245, 0.004, 0.032); if (!lo) { put(o, pillow(0.03, 0.007, 0.01, 0.6, 0, [3, 2, 2]), g2, s * 0.0245, 0.0135, 0.033, 0, 0, s * 0.3); put(o, SPH(0.004, 6, 5), M('polymer', 0x3a1408), s * 0.009, -0.079, 0.043); } }
    if (!lo) { for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI, x = Math.cos(a) * 0.027; put(o, TOR(0.0088, 0.0044, 5, 12), g2, x, 0.044 + Math.sin(a) * 0.011, 0.024); } const t = grp(o, 0, -0.118, 0.016); knot(t, 0.03, 0xc2242c, 6); for (const s of [1, -1]) { put(t, cord([[s * 0.01, -0.02, 0], [s * 0.032, -0.04, 0.002], [s * 0.04, -0.06, 0.002]], 0.0026, 5), M('cloth', 0xc2242c)); put(t, SPH(0.0165, 14, 10), g2, s * 0.04, -0.072, 0.002); put(t, TOR(0.0168, 0.002, 4, 18), gd, s * 0.04, -0.072, 0.002, Math.PI / 2, 0, 0); } tassel(t, 0, -0.036, 0.002, 0.07, 0xc2242c, RG); }
    // 위 가장자리 붉은 양털 말이
    const L = []; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, sn = Math.sin(a), cs = Math.cos(a), q = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.6); L.push([q(sn) * (B.w / 2 * (1 - B.tx * 0.64) + 0.006), B.top - 0.045, B.cz + q(cs) * (B.d / 2 * (1 - B.tz * 0.64) + 0.006)]); } const G = cord(L, 0.019, lo ? 5 : 8, true, lo ? 16 : 60); put(g, lo ? G : fluff(G, 0.007), { cell: 'nycurl', color: 0xd6363a });
  };
  K.eve = (g, P, B, lidY) => {
    const lo = P.lo, bz = M('brass', BZ), o = back(g, B, 0, B.cy + B.h * 0.3, 0.004), w = Math.min(0.15, B.w * 0.47);
    // 단청 처마: 뒤로 내민 작은 기와지붕 (끝이 들린 처마 · 기왓골 · 서까래 단청)
    const roof = new THREE.BoxGeometry(w * 2, 0.008, 0.088, lo ? 6 : 20, 1, lo ? 2 : 5), q = roof.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / w, z = q.getZ(i) / 0.044; q.setY(i, q.getY(i) + 0.026 * Math.pow(Math.abs(x), 2.4) * (0.4 + 0.6 * (z + 1) / 2) - 0.03 * (z + 1) / 2 + 0.006 * (z + 1) * (z + 1) / 4); } q.needsUpdate = true; put(o, smooth(roof), M('polymer', 0x1c2434), 0, 0.02, 0.046);
    const eave = roof.clone(); eave.translate(0, -0.0075, -0.003); eave.scale(0.96, 1, 0.94); put(o, smooth(eave), { cell: 'nydan', color: 0xffffff }, 0, 0.02, 0.046);
    if (!lo) { for (let k = -6; k <= 6; k++) { const x = k / 6.4 * w, yy = 0.026 * Math.pow(Math.abs(x / w), 2.4); put(o, cord([[x, 0.028 + yy * 0.4, 0.004], [x, 0.012 + yy * 0.7, 0.046], [x, 0.0 + yy, 0.09]], 0.0042, 5, false, 8), M('polymer', 0x26314a)); put(o, SPH(0.0062, 9, 6).scale(1, 1, 0.5), bz, x, -0.001 + yy, 0.092); } put(o, cord([[-w * 0.98, 0.052, 0.006], [-w * 0.5, 0.036, 0.005], [0, 0.032, 0.005], [w * 0.5, 0.036, 0.005], [w * 0.98, 0.052, 0.006]], 0.0075, 7, false, 24), M('polymer', 0x1c2434)); }
    for (const s of [1, -1]) put(o, CY(0.0075, 0.0085, 0.2, lo ? 6 : 12, 'y'), M('cloth', 0xa81c2a), s * w * 0.72, -0.1, 0.014);
    const b = grp(o, 0, -0.012, 0.05); bell(b, lo ? 0.14 : 0.15, lo, lo ? null : 'nybrz'); if (lo) return;
    put(o, BX(w * 1.7, 0.012, 0.014), { cell: 'nydan', color: 0xffffff }, 0, -0.006, 0.05); const t = grp(b, 0, -0.096, 0.061); disc(t, 0.019, 'nyBell', 0.003, BZ);
    for (const s of [1, -1]) { const l = grp(o, s * w * 0.9, 0.0, 0.07); put(l, cord([[0, 0.006, 0], [0, -0.018, 0]], 0.0016, 4), M('cloth', 0x2a2018)); put(l, CY(0.0125, 0.0125, 0.03, 6, 'y'), { glow: 0xd8823a }, 0, -0.034, 0); for (const y of [-0.018, -0.05]) put(l, CY(0.0145, 0.0145, 0.004, 6, 'y'), M('cloth', 0xa81c2a), 0, y, 0); tassel(l, 0, -0.054, 0, 0.04, 0xa81c2a, BZ); }
  };
  // ───────── 방패연 낙하산: 가운데 큰 방구멍 고리 · 대나무 살 · 양 끝과 가운데 뒤로 나부끼는 종이 꼬리 ─────────
  Gear.EXT.kite = (G, { R, H: HH, span, chord, th }) => {
    const at = (a, d = 0) => [Math.sin(a) * (R + d), HH + Math.cos(a) * (R + d) - R];
    for (const [r0, c] of [[0.72, 0xd8343a], [0.56, 0x1f6fb0]]) for (const sd of [1, -1]) put(G, TOR(r0, 0.05, 6, 36), M('cloth', c), 0, HH + sd * (th / 2 + 0.02), 0.35, Math.PI / 2, 0, 0);
    for (const s of [1, -1]) { const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8, p = at(s * span * 0.47 * t, -th / 2 - 0.02); pts.push([p[0], p[1], 0.35 + chord * (0.45 - 0.9 * t)]); } put(G, cord(pts, 0.03, 5, false, 24), M('wood', 0xb88a4a)); }
    for (const [a, c, L] of [[-0.47, 0xd8343a, 2.6], [0, 0xf5c33a, 3.2], [0.47, 0x1f6fb0, 2.6]]) { const p = at(a * span), pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([p[0] + Math.sin(k * 1.1) * 0.12, p[1] - 0.1 - t * 0.5 + Math.sin(k * 1.5) * 0.1, 0.35 - chord / 2 - 0.3 - t * L]); } put(G, ribbon(pts, () => [0, 1, 0], 0.28, 0.02, 30), M('paper', c)); }
  };
})();
