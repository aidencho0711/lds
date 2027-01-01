// ============================================================
// 05_models_mskin_ny.js — 새해 모음 「첫 해」 근접 무기 모양 4종 (MSHAPE 에 등록 · 좌표 약속은 05_models_mskin.js)
//  · 윷가락(yut · 쇠지렛대) = 한쪽은 둥글고 한쪽은 납작한 통나무 윷 — 둥근 등에 불로 지진 × 셋, 납작한 배에 붉은 칠 판과 금 양뿔, 붉은 끈 손잡이 · 매듭과 윷말
//  · 놋쇠 징(jing · 프라이팬) = 테가 안으로 접힌 놋쇠 징 — 망치 자국 · 동심원, 테 구멍에 꿴 붉은 끈, 손잡이 끝은 천을 감은 징채
//  · 은장도(eunjang · 식칼) = 곧은 은빛 날에 새긴 매화 가지 · 칠보 꽃과 은 구름을 두른 자루 · 옥 · 오색 술
//  · 해돋이 환도(hwando · 마체테 · 울트라레어) = 가늘게 휜 날을 따라 새벽빛이 손잡이 쪽부터 차오름(live — 동작표의 lit) · 해를 새긴 둥근 코등이 · 금 구름 칼자루
//  동작은 09_player_mskin_v27ny.js · 처치 효과는 05_models_mskinfx_ny.js
// ============================================================
(() => {
  // 매듭 + 술: (x, y, z) 에서 dir(-y 기본)로 늘어짐 · cols = 술 색들(여럿이면 오색)
  function tassel(K, g, x, y, z, s, cord, cols, dz = -0.3) {
    const { put, M, TOR, SPH, rod } = K, cd = M('cloth', cord), au = M('brass', 0xe0ae50);
    for (const [a, r] of [[0, 1], [2.1, 0.8], [-2.1, 0.8]]) put(g, TOR(s * 0.24 * r, s * 0.085, 4, 9), cd, x, y - s * 0.28 - Math.cos(a) * s * 0.26, z + Math.sin(a) * s * 0.26 + dz * s * 0.2, 0, Math.PI / 2, 0);
    put(g, SPH(s * 0.16, 6, 4), cd, x, y - s * 0.28, z + dz * s * 0.2);
    put(g, SPH(s * 0.13, 6, 4), au, x, y - s * 0.72, z + dz * s * 0.5);
    const n = Math.max(5, cols.length); for (let i = 0; i < n; i++) { const a = i / n * TAU; rod(g, M('cloth', cols[i % cols.length]), [x + Math.cos(a) * s * 0.06, y - s * 0.76, z + Math.sin(a) * s * 0.06 + dz * s * 0.5], [x + Math.cos(a) * s * 0.17, y - s * 1.62, z + Math.sin(a) * s * 0.17 + dz * s * 1.15], s * 0.055, s * 0.085, 3); }
  }
  const lz = (K, pts, seg) => K.lathe(pts[0][1] > pts[pts.length - 1][1] ? pts.slice().reverse() : pts, seg, 'z');   // 적는 순서와 상관없이 바깥을 봄
  const spiral = (x, y, z, s, sy, n = 14, turns = 1.35) => { const P = []; for (let i = 0; i <= n; i++) { const t = i / n, a = 2.6 - t * turns * TAU, r = s * (1 - 0.78 * t); P.push([x, y + Math.sin(a) * r * sy, z + Math.cos(a) * r]); } return P; };

  MSHAPE.yut = { melee: 'crowbar', tip: 0.43, build(g, K, S) {
    const { put, M, BX, CY, TOR, SPH, PF, lathe, tubeAlong, glow } = K, PI = Math.PI, R = 0.0245, CUT = -0.34;
    const wd = M('wood', 0xa8783e), cut = M('wood', 0xe0bd84), burn = M('wood', 0x2a1408), red = M('cloth', 0xb01824), red2 = M('cloth', 0x8e101c), au = M('brass', 0xe2b04c), lac = M('polymer', 0xa3121e), ink = M('polymer', 0x3a1c0c);
    // 굵기: 손잡이는 가늘고 앞으로 갈수록 통통 · 끝은 살짝 오므라듦
    const f = (z) => { const u = clamp((z + 0.2) / 0.3, 0, 1), e = clamp((z - 0.34) / 0.09, 0, 1); return (0.6 + 0.4 * u * u * (3 - 2 * u)) * (1 - 0.14 * e * e); };
    const half = (r, z0, z1, bev, n = 12, kz = 1) => {
      const A = Math.acos(CUT), s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = -A + 2 * A * i / n; (i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r)); } s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * bev, steps: kz, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2 }); geo.translate(0, 0, z0 + bev);
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = f(p.getZ(i)); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } geo.computeVertexNormals(); return geo;
    };
    put(g, half(R, -0.2, 0.43, 0.004, 14, 9), wd);
    // 납작한 배(-x): 밝은 속살 판 → 붉은 칠 판 + 금 테 → 금 양뿔 · 나뭇결
    const fx = (z, d) => CUT * R * f(z) - d;
    put(g, PF([[0.1, 0.0135], [0.405, 0.0178], [0.412, 0], [0.405, -0.0178], [0.1, -0.0135]], 0.0012, 0.0003), cut, fx(0.3, 0.0002));
    put(g, PF([[0.17, 0.0105], [0.33, 0.0128], [0.346, 0], [0.33, -0.0128], [0.17, -0.0105], [0.156, 0]], 0.0016, 0.0004), au, fx(0.3, 0.0006));
    put(g, PF([[0.172, 0.0088], [0.328, 0.011], [0.341, 0], [0.328, -0.011], [0.172, -0.0088], [0.161, 0]], 0.002, 0.0004), lac, fx(0.3, 0.0009));
    const xf = fx(0.3, 0.0022);
    for (const s of [-1, 1]) put(g, tubeAlong(spiral(xf, s * 0.0066, 0.262, 0.0062, s * 0.78), 0.0011, 16, 4), au);
    put(g, PF([[0.262, 0], [0.257, 0.0032], [0.244, 0.0026], [0.23, 0], [0.244, -0.0026], [0.257, -0.0032]], 0.0024, 0.0004), au, xf);
    for (const z of [0.192, 0.208, 0.298, 0.314]) put(g, SPH(0.0018, 5, 3), au, xf, 0, z);
    for (const [y, a, b] of [[0.015, 0.36, 0.404], [0.006, 0.352, 0.408], [-0.005, 0.354, 0.406], [-0.0145, 0.35, 0.402], [0.008, 0.104, 0.146], [-0.007, 0.104, 0.15]]) put(g, BX(0.0008, 0.0009, b - a), ink, fx(0.3, 0.0008), y, (a + b) / 2);
    // 둥근 등(+x): 불로 지진 × 셋 (등을 타고 감기는 막대 · 가운데 아직 붉은 숯불)
    const back = (z, a, r) => { const k = R * f(z) + r; return [Math.cos(a) * k, Math.sin(a) * k, z]; };
    for (const zc of [0.18, 0.262, 0.344]) for (const s of [-1, 1]) {
      const P = [], Q = []; for (let i = 0; i <= 8; i++) { const t = i / 4 - 1; P.push(back(zc + t * 0.022, s * t * 0.98, -0.0008)); if (Math.abs(t) < 0.55) Q.push(back(zc + t * 0.022, s * t * 0.98, 0.0015)); }
      put(g, tubeAlong(P, 0.0032, 7, 4), burn); put(g, tubeAlong(Q, 0.001, 4, 3), glow(0xd84a14));
    }
    // 양 끝: 그을린 띠 + 금 테
    for (const [z, w] of [[0.415, 0.008], [0.123, 0.005]]) { const a = half(R + 0.0008, z - w / 2, z + w / 2, 0, 12, 1); put(g, a, au); }
    put(g, half(R + 0.0005, 0.398, 0.409, 0, 12, 1), burn); put(g, half(R + 0.0006, -0.2, -0.186, 0, 12, 1), au);
    // 손잡이: 붉은 끈을 감은 마디 (엇갈린 두 붉은색)
    for (let i = 0; i < 12; i++) { const z = -0.088 + i * 0.0155, k = R * f(z), c = lathe([[k * 0.95 + 0.0008, -0.0084], [k * 0.96 + 0.0022, 0], [k * 0.95 + 0.0008, 0.0084]], 11, 'z'); c.scale(0.76, 1.03, 1); put(g, c, i % 2 ? red : red2, k * 0.3, 0, z, i % 2 ? 0.14 : -0.14); }
    for (const z of [-0.1, 0.096]) { const k = R * f(z), t = TOR(k + 0.0014, 0.0016, 4, 12); t.scale(0.78, 1.04, 1); put(g, t, au, k * 0.3, 0, z); }
    // 뒤 끝: 고리 → 붉은 매듭 · 술 + 윷말 둘 (붉은 말 · 푸른 말)
    put(g, TOR(0.006, 0.0018, 5, 12), au, 0.004, 0, -0.205, 0, PI / 2, 0);
    tassel(K, g, 0.004, -0.004, -0.209, 0.036, 0xb01824, [0xb01824, 0x8e101c]);
    for (const [y, z, c] of [[-0.026, -0.2, 0xc02430], [-0.034, -0.232, 0x2456a8]]) { put(g, CY(0.0072, 0.0072, 0.005, 12, 'x'), M('polymer', c), 0.012, y, z); put(g, TOR(0.0042, 0.0008, 3, 8), au, 0.0148, y, z, 0, PI / 2, 0); }
  } };

  MSHAPE.jing = { melee: 'pan', tip: 0.415, trail: 0xffd88a, build(g, K, S) {
    const { put, M, CY, TOR, SPH, lathe, slab, rod, tubeAlong, tint } = K, PI = Math.PI, c = 0.266, HY = 0.003;
    const br = M('brass', 0xc08a34), brL = M('brass', 0xd8a648), brD = M('brass', 0xa4742a), in1 = M('brass', 0x8e6224), au = M('brass', 0xf0c468), red = M('cloth', 0xb01824), red2 = M('cloth', 0x8a0f1a), wd = M('wood', 0x4a1a12), wh = M('cloth', 0xd8cdb8), navy = M('anod', 0x1c2c5e), cin = M('anod', 0x9c1a20);
    // 징 몸통: 때리는 면(-y)은 가운데가 조금 부른 원판, 둘레가 크게 꺾여 깊은 테로 · 안쪽(+y)은 어두운 놋쇠
    put(g, lathe([[0, -0.0315], [0.03, -0.031], [0.034, -0.0285], [0.1, -0.0275], [0.126, -0.0245], [0.14, -0.017], [0.146, -0.004], [0.1465, 0.014]], 26), br, 0, 0, c);
    put(g, lathe([[0.1465, 0.014], [0.1475, 0.018], [0.143, 0.021], [0.137, 0.019], [0.1355, 0.014]], 26), au, 0, 0, c);
    put(g, lathe([[0.1355, 0.014], [0.134, -0.006], [0.122, -0.0165], [0.1, -0.0205], [0, -0.0215]], 24), in1, 0, 0, c);
    // 망치 자국: 때리는 면을 동심원으로 도는 두 빛 놋쇠 조각 (정해진 순서)
    const Yf = (r) => (r < 0.1 ? -0.0278 - (0.1 - r) * 0.008 : -0.0275 + (r - 0.1) * 0.11) - 0.0005; let q = 0;
    for (const [r, n] of [[0.048, 13], [0.067, 18], [0.087, 23], [0.107, 28]]) for (let i = 0; i < n; i++, q++) { const a = (i + (q % 2) * 0.3) / n * TAU, h = new THREE.CircleGeometry(0.0096, 6); h.rotateX(PI / 2); put(g, h, (q * 7) % 5 < 2 ? brD : brL, Math.cos(a) * r, Yf(r) - ((q * 3) % 4) * 0.00012, c + Math.sin(a) * r, 0, a, 0); }
    for (const [r, t] of [[0.0345, 0.0016], [0.1195, 0.0014]]) put(g, TOR(r, t, 3, 26).rotateX(PI / 2), au, 0, Yf(r), c);
    // 가운데 봉: 금 해 + 짧은 햇살
    put(g, CY(0.026, 0.027, 0.0024, 20, 'y'), au, 0, -0.0318, c); put(g, CY(0.014, 0.014, 0.003, 16, 'y'), cin, 0, -0.0322, c);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; put(g, new THREE.ConeGeometry(0.0021, 0.0075, 3).rotateX(PI / 2), cin, Math.sin(a) * 0.0195, -0.0332, c + Math.cos(a) * 0.0195, 0, a, 0); }
    // 안쪽(들고 있을 때 보이는 면): 남색 법랑 원 + 금 동심원 + 금 겹꽃 · 둘레에 엽전 무늬 여덟
    put(g, CY(0.058, 0.058, 0.0014, 24, 'y'), navy, 0, -0.0206, c);
    for (const [r, t] of [[0.06, 0.0022], [0.036, 0.0011], [0.104, 0.0016]]) put(g, TOR(r, t, 3, 22).rotateX(PI / 2), au, 0, r > 0.1 ? -0.019 : -0.0196, c);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = SPH(0.0105, 7, 4); p.scale(0.62, 0.14, 1.25); put(g, p, i % 2 ? au : cin, Math.sin(a) * 0.0185, -0.0192, c + Math.cos(a) * 0.0185, 0, a, 0); put(g, TOR(0.0085, 0.0017, 3, 10).rotateX(PI / 2), au, Math.sin(a + 0.39) * 0.082, -0.0197, c + Math.cos(a + 0.39) * 0.082); put(g, CY(0.0026, 0.0026, 0.0012, 4, 'y'), au, Math.sin(a + 0.39) * 0.082, -0.0198, c + Math.cos(a + 0.39) * 0.082, 0, a + 0.39, 0); }
    put(g, SPH(0.008, 10, 6).scale(1, 0.35, 1), au, 0, -0.0192, c);
    // 테 구멍 둘에 꿴 붉은 끈 → 손잡이 목으로 (두 가닥이 꼬여 내려옴) · 구멍 둘레 금 쇠
    for (const s of [-1, 1]) {
      put(g, tubeAlong([[s * 0.056, 0.002, c - 0.128], [s * 0.05, 0.006, c - 0.15], [s * 0.03, 0.012, c - 0.166], [s * 0.012, HY + 0.014, 0.088], [s * 0.004, HY + 0.0145, 0.074]], 0.0038, 11, 5), red);
      put(g, TOR(0.0062, 0.0019, 4, 10), au, s * 0.0588, 0.002, c - 0.1335, 0, s * -0.42, 0);
    }
    // 목: 놋쇠 받침 (징 테를 물고 있음)
    put(g, K.PF([[0.086, -0.011], [0.13, -0.014], [0.135, 0.008], [0.118, 0.016], [0.086, 0.014]], 0.03, 0.0025), br, 0, 0, 0); put(g, CY(0.0145, 0.0135, 0.012, 12, 'z'), au, 0, HY, 0.084);
    // 손잡이: 옻칠 나무에 붉은 끈을 감음
    put(g, lathe([[0.0112, -0.096], [0.0122, -0.04], [0.0118, 0.02], [0.0118, 0.082]], 10, 'z'), wd, 0, HY, 0);
    for (let i = 0; i < 10; i++) put(g, lathe([[0.0122, -0.0074], [0.0146, 0], [0.0122, 0.0074]], 9, 'z'), i % 2 ? red : red2, 0, HY, -0.062 + i * 0.0146, i % 2 ? 0.16 : -0.16);
    for (const z of [-0.072, 0.078]) put(g, CY(0.0146, 0.0146, 0.0044, 12, 'z'), au, 0, HY, z);
    // 뒤 끝: 천을 감은 징채 머리 (흰 천 · 붉은 띠) + 오색 술
    put(g, lz(K, [[0.0116, -0.094], [0.019, -0.099], [0.0235, -0.11], [0.0235, -0.124], [0.018, -0.135], [0.0, -0.139]], 12), wh, 0, HY, 0);
    for (const [z, r] of [[-0.104, 0.0226], [-0.117, 0.0246], [-0.13, 0.0215]]) put(g, TOR(r, 0.0018, 3, 12), red, 0, HY, z);
    tassel(K, g, 0, -0.016, -0.09, 0.034, 0xb01824, [0xb02430, 0x2f8464, 0xdca42c, 0x2456a8, 0xd8cdb8]);
  } };

  MSHAPE.eunjang = { melee: 'knife', tip: 0.262, trail: 0xe6ecff, build(g, K, S) {
    const { put, M, PF, CY, TOR, SPH, lathe, tubeAlong, rod } = K, PI = Math.PI, Y = -0.006;
    const st = M('metal', 0xb9bfca), ed = M('metal', 0xf1f4fa), ag = M('metal', 0xd6dae2), agD = M('metal', 0x7c828e), jade = M('anod', 0x3f9c78), blue = M('anod', 0x1f4c9c), rd = M('anod', 0xb02430), au = M('brass', 0xe6b858), ink = M('polymer', 0x2a2f3a), plum = M('polymer', 0xb4203a);
    // 날: 곧고 짧은 외날 — 등에서 비스듬히 내려오는 끝 · 등 쪽 은 홈 · 밝은 날 띠
    put(g, PF([[0.066, 0.0102], [0.2, 0.0096], [0.244, 0.0052], [0.262, -0.0068], [0.252, -0.015], [0.225, -0.0222], [0.18, -0.0252], [0.074, -0.0252], [0.066, -0.0226]], 0.0034, 0.0007), st);
    put(g, PF([[0.262, -0.0072], [0.252, -0.0156], [0.225, -0.0228], [0.18, -0.0258], [0.076, -0.0258], [0.08, -0.0196], [0.18, -0.0194], [0.222, -0.0168], [0.246, -0.0112]], 0.0038, 0.0003), ed);
    put(g, PF([[0.078, 0.0066], [0.196, 0.0062], [0.214, 0.0044], [0.196, 0.0036], [0.078, 0.0038]], 0.004, 0.0002), agD);
    // 새긴 매화 가지: 날 양면 — 굽은 가지(검은 은) + 꽃 다섯 (다섯 잎 · 금 꽃술)
    for (const s of [-1, 1]) {
      const x = s * 0.0019; put(g, tubeAlong([[x, -0.0165, 0.08], [x, -0.011, 0.102], [x, -0.0125, 0.124], [x, -0.006, 0.146], [x, -0.0078, 0.168], [x, -0.003, 0.19]], 0.0008, 12, 3), ink);
      for (const P of [[[x, -0.0118, 0.118], [x, -0.016, 0.128], [x, -0.0165, 0.138]], [[x, -0.0068, 0.143], [x, -0.001, 0.15], [x, 0.001, 0.157]], [[x, -0.0076, 0.165], [x, -0.0125, 0.174], [x, -0.0135, 0.182]]]) put(g, tubeAlong(P, 0.0006, 4, 3), ink);
      for (const [z, y, r] of [[0.102, -0.0106, 0.0034], [0.139, -0.0162, 0.0029], [0.158, 0.0012, 0.0027], [0.168, -0.0076, 0.0032], [0.183, -0.0134, 0.0024], [0.191, -0.0028, 0.0026]]) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + z * 50, p = new THREE.CircleGeometry(r * 0.52, 5); p.rotateY(s * PI / 2); put(g, p, plum, s * 0.00215, y + Math.sin(a) * r * 0.55, z + Math.cos(a) * r * 0.55); } put(g, SPH(r * 0.26, 4, 3), au, s * 0.0021, y, z); }
    }
    // 목: 은 구름 가드(납작한 겹구름) + 옥 고리
    for (const [z, k] of [[0.0625, 1], [0.0572, 0.82]]) put(g, PF([[-0.0026, 0.0165 * k], [0.0026, 0.0165 * k], [0.0026, -0.0165 * k], [-0.0026, -0.0165 * k]], 0.016 * k, 0.0014), k === 1 ? ag : au, 0, Y, z);
    for (const s of [-1, 1]) put(g, tubeAlong(spiral(0, Y + s * 0.0178, 0.0652, 0.0052, s, 12, 1.2), 0.0017, 11, 4), ag);
    put(g, lathe([[0.0102, -0.0042], [0.0136, 0], [0.0102, 0.0042]], 14, 'z'), jade, 0, Y, 0.0505);
    // 자루: 은 몸통(가운데가 살짝 부름 · 팔각 기운) + 칠보 꽃판 넷 + 은 구름 부조 + 마디 고리
    const h = lathe([[0.0102, -0.062], [0.0114, -0.054], [0.0126, -0.02], [0.0128, 0.008], [0.0116, 0.04], [0.0108, 0.047]], 16, 'z'); h.scale(0.94, 1.04, 1); put(g, h, ag, 0, Y, 0);
    for (const z of [-0.055, -0.0245, 0.0125, 0.0425]) { put(g, TOR(0.0126, 0.0013, 4, 13), z === 0.0125 || z === -0.0245 ? au : agD, 0, Y, z); }
    for (let i = 0; i < 4; i++) for (const [z, cl] of [[-0.006, i % 2 ? blue : rd], [-0.0395, i % 2 ? jade : blue], [0.0275, i % 2 ? rd : jade]]) {
      const a = i * PI / 2 + PI / 4, r = 0.0122, x = Math.cos(a) * r, y = Y + Math.sin(a) * r; for (let j = 0; j < 5; j++) { const b = j / 5 * TAU, p = new THREE.ConeGeometry(0.0026, 0.0011, 5, 1, true); p.rotateZ(-PI / 2); p.translate(0.0006, 0, 0); p.rotateZ(a); put(g, p, cl, x - Math.sin(a) * Math.cos(b) * 0.0031, y + Math.cos(a) * Math.cos(b) * 0.0031, z + Math.sin(b) * 0.0031); } put(g, SPH(0.0013, 4, 3), au, x * 1.07, Y + Math.sin(a) * r * 1.07, z);
    }
    // 끝: 은 봉오리 + 고리 + 오색 술 · 산호 구슬
    put(g, lz(K, [[0.0112, -0.0605], [0.0128, -0.066], [0.0108, -0.0715], [0.0046, -0.0755], [0.0, -0.079]], 14), ag, 0, Y, 0); put(g, lz(K, [[0.0118, -0.0672], [0.0135, -0.0684], [0.0118, -0.0696]], 12), au, 0, Y, 0);
    put(g, TOR(0.0052, 0.0013, 5, 12), ag, 0, Y, -0.0826, 0, PI / 2, 0); put(g, SPH(0.0046, 8, 6), rd, 0, Y - 0.0092, -0.0852);
    tassel(K, g, 0, Y - 0.011, -0.086, 0.03, 0xb01a26, [0xb02430, 0xdca42c, 0x2f8464, 0x2456a8, 0xe0d6c0]);
  } };

  MSHAPE.hwando = { melee: 'machete', tip: 0.505, trail: 0xffb45a, lit0: 0.8, build(g, K, S) {
    const { put, M, PF, CY, TOR, SPH, lathe, tubeAlong, glow } = K, PI = Math.PI, Y = -0.005;
    const bl = M('metal', 0x59617c), sp = M('metal', 0x2b3352), au = M('brass', 0xeab84e), au2 = M('brass', 0xffd88a), navy = M('cloth', 0x1b2550), navy2 = M('cloth', 0x2b3a78), blk = M('anod', 0x151c3a), rd = M('anod', 0xb0222c);
    const Z = (t) => 0.074 + t * 0.431, B = (t) => 0.05 * t * t, WS = (t) => 0.0125 * (1 - Math.pow(t, 5)), WE = (t) => (0.0195 + 0.004 * Math.sin(PI * t)) * (1 - Math.pow(t, 7));
    const T = []; for (let i = 0; i <= 11; i++) T.push(i / 11);
    const band = (a, b, t0, t1, n) => { const A = [], C = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; A.push([Z(t), a(t)]); C.push([Z(t), b(t)]); } return A.concat(C.reverse()); };
    // 날: 새벽하늘빛 쇠 (등은 남색 · 가운데 홈)
    put(g, PF(T.map((t) => [Z(t), B(t) + WS(t)]).concat(T.slice(0, -1).reverse().map((t) => [Z(t), B(t) - WE(t)])), 0.0038, 0.0007), bl);
    put(g, PF(band((t) => B(t) + WS(t) + 0.0004, (t) => B(t) + WS(t) * 0.42, 0, 0.93, 9), 0.0044, 0.0003), sp);
    // 날을 따라 차오르는 새벽빛: 손잡이 쪽부터 세 마디 (해 → 금빛 → 여명) · 물결 담금질 무늬
    const grad = (geo, t0, t1, cols) => { const p = geo.attributes.position, c = geo.attributes.color, C = cols.map((h) => new THREE.Color(h)), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const u = clamp((p.getZ(i) - Z(t0)) / (Z(t1) - Z(t0)), 0, 1) * (C.length - 1), k = Math.min(C.length - 2, Math.floor(u)); q.copy(C[k]).lerp(C[k + 1], u - k); c.setXYZ(i, q.r, q.g, q.b); } };
    const SEG = [[0.015, 0.34, [0xff4a1e, 0xff7a2a, 0xffa53c]], [0.34, 0.67, [0xffa53c, 0xffcf70, 0xffe6ac]], [0.67, 0.992, [0xffe6ac, 0xf2c8c0, 0xa8b8f0]]];
    SEG.forEach(([a, b, cols], i) => {
      const wv = (t) => 0.0062 * (1 + 0.42 * Math.sin(t * 46)) * (1 - 0.72 * Math.pow(t, 4)), e = PF(band((t) => B(t) - WE(t) - 0.0006, (t) => B(t) - WE(t) + wv(t), a, b, 13), 0.0042, 0); put(g, e, glow(0xffffff, 'hwando:e' + i)); grad(e, a, b, cols);
      const ln = PF(band((t) => B(t) + WS(t) * 0.34, (t) => B(t) + WS(t) * 0.34 - 0.0013, a + 0.03, Math.min(0.9, b), 4), 0.0046, 0); put(g, ln, glow(0xffffff, 'hwando:e' + i)); grad(ln, a, b, cols);
    });
    // 날 뿌리 양면: 금 능선 위로 반쯤 떠오른 해 + 햇살 · 날을 따라 금 구름 셋
    for (const s of [-1, 1]) {
      const x = s * 0.0024, zc = 0.108, y0 = -0.0085; const d = new THREE.CircleGeometry(0.0078, 16, 0, PI); d.rotateY(s * PI / 2); put(g, d, glow(0xffc060, 'hwando:sun'), x, y0, zc);
      for (let i = 0; i < 7; i++) { const a = (i + 0.5) / 7 * PI, r = i % 2 ? 0.0125 : 0.0142; put(g, K.BX(0.0006, 0.0009, r - 0.0095), au2, x, y0 + Math.sin(a) * (r + 0.0095) / 2, zc + Math.cos(a) * (r + 0.0095) / 2, -a); }
      put(g, tubeAlong([[x, y0 - 0.0006, 0.085], [x, y0 + 0.0022, 0.093], [x, y0 - 0.0002, 0.101], [x, y0 + 0.0026, 0.109], [x, y0, 0.117], [x, y0 + 0.0018, 0.124], [x, y0 - 0.0008, 0.132]], 0.0009, 12, 3), au);
      for (const t of [0.25, 0.46, 0.66]) { const yy = B(t) - 0.0016, k = 1 - t * 0.35; put(g, tubeAlong(spiral(x, yy, Z(t), 0.0058 * k, 1, 11, 1.25), 0.0009, 11, 3), au); put(g, tubeAlong(spiral(x, yy - 0.0006, Z(t) + 0.0094 * k, 0.0043 * k, -1, 9, 1.1), 0.0008, 9, 3), au); put(g, tubeAlong([[x, yy - 0.0052 * k, Z(t) - 0.012 * k], [x, yy - 0.0058 * k, Z(t) + 0.004 * k], [x, yy - 0.0044 * k, Z(t) + 0.022 * k]], 0.0008, 4, 3), au); }
    }
    // 덧쇠 + 둥근 코등이: 남색 판에 금 햇살 여덟 · 구슬 테
    put(g, PF([[0.066, 0.0145], [0.0815, 0.0145], [0.0845, 0.002], [0.0815, -0.0225], [0.066, -0.0225]], 0.0074, 0.0008), au);
    put(g, CY(0.0345, 0.0345, 0.0046, 26, 'z'), blk, 0, Y, 0.0625); put(g, TOR(0.0345, 0.0024, 4, 26), au, 0, Y, 0.0625); put(g, CY(0.0165, 0.0165, 0.0066, 16, 'z'), au, 0, Y, 0.0625);
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, c = new THREE.ConeGeometry(0.0023, i % 2 ? 0.0085 : 0.0125, 3, 1, true); c.scale(1, 1, 0.5); c.translate(0, (i % 2 ? 0.0085 : 0.0125) / 2 + 0.0168, 0); c.rotateZ(a); put(g, c, au2, 0, Y, 0.0625 + s * 0.0024); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; put(g, SPH(0.002, 4, 3), i % 3 ? au2 : rd, Math.cos(a) * 0.0315, Y + Math.sin(a) * 0.0315, 0.06); }
    // 칼자루: 남색 어피 위에 마름모로 엇감은 끈 + 금 구름 메뉴키 · 앞뒤 금 마개
    const h = lathe([[0.0118, -0.062], [0.0128, -0.05], [0.0126, 0.0], [0.0122, 0.04], [0.0124, 0.058]], 12, 'z'); h.scale(0.86, 1.1, 1); put(g, h, navy, 0, Y, 0);
    for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1, r = TOR(0.0131, 0.0021, 3, 11); r.scale(0.86, 1.1, 1); put(g, r, i % 2 ? navy2 : navy, 0, Y, -0.05 + i * 0.0079, s * 0.34, 0, 0); }
    for (const s of [-1, 1]) { put(g, tubeAlong(spiral(s * 0.0122, Y + 0.001, -0.004, 0.0062, 1, 11, 1.25), 0.0014, 11, 4), au); put(g, tubeAlong(spiral(s * 0.0122, Y, 0.0068, 0.0046, -1, 9, 1.1), 0.0013, 9, 4), au); }
    for (const [z0, z1] of [[0.046, 0.0598], [-0.0745, -0.0545]]) { const c = lathe([[0.0128, z0], [0.0142, z0 + 0.003], [0.0142, z1 - 0.003], [0.0128, z1]], 14, 'z'); c.scale(0.88, 1.1, 1); put(g, c, au, 0, Y, 0); }
    const e = SPH(0.0128, 10, 6); e.scale(0.88, 1.1, 0.5); put(g, e, au, 0, Y, -0.0745); put(g, SPH(0.0045, 10, 6).scale(1, 1, 0.5), glow(0xffc060, 'hwando:sun'), 0, Y, -0.0808); put(g, TOR(0.0062, 0.0011, 5, 14), au2, 0, Y, -0.0796);
    put(g, TOR(0.0044, 0.0012, 5, 10), au2, 0, Y - 0.0168, -0.0665, 0, PI / 2, 0); tassel(K, g, 0, Y - 0.018, -0.067, 0.036, 0xb01824, [0xb01824, 0xd83a30, 0x8e101c]);
  }, live(m, k, lit, t) {
    const C = m.material.color, h = clamp(lit, 0, 1.6);
    if (k === 'hwando:sun') { C.setScalar((0.35 + 0.65 * Math.min(1, h * 1.2)) * (0.93 + 0.07 * Math.sin(t * 2.3))); return; }
    // 세 마디가 차례로 밝아짐: 세기 0.3 = 첫 마디만 · 0.9 = 셋 다 · 1.4 = 눈부시게 · 대기 중엔 빛이 끝으로 천천히 흘러감
    const i = +k.slice(-1), v = clamp((h * 1.25 - i * 0.3) / 0.34, 0, 1), f = 0.14 * Math.sin(t * 1.9 - i * 1.5); C.setScalar(clamp(0.1 + 0.62 * v + f * v + Math.max(0, h - 0.95) * 0.7, 0.06, 1.25));
  } };
})();
