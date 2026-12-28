// ============================================================
// 05_models_eye.js — 배율 조준경 접안부 (v44.4 · 1인칭 총에만 붙는 정밀 모델)
//  조준하면 화면 가운데에 크게 보이는 조준경 뒷모습: 렌즈 구멍 · 어두운 깔때기 · 글자를 새긴 고리 · 고무 눈받이 / 몸통 테 · 귀와 볼트 · 다이얼
//  · 조준경 모델(05_models.js SC)과 같은 좌표: 레일 윗면이 원점 · +z 앞 · 눈은 −z 쪽 · Y = 조준선 높이
//  · 여기 부품은 3인칭 · 바닥 · 아이콘에는 없다 (화면에 크게 나오는 뒤쪽만 정밀하게 → 다른 곳의 정점은 그대로)
//  · side(다이얼 · 터릿 · 젖힌 덮개)는 조준할 때만 보임 — 눈에서 본 원근으로 실제 터릿이 접안부 뒤에 숨으므로 조준 화면에 맞춰 조금 크게 놓음
//  SPEC: r 렌즈 구멍 반지름(m) · z 구멍 자리 · R 화면에서 렌즈 반지름(화면 높이의 절반 기준) · tint 코팅 색
//   화면에 보이는 크기는 09_player_scope.js 가 뷰모델 시야각으로 맞춘다 (r · z 가 바뀌어도 R 은 그대로)
// ============================================================
const ScopeEye = (() => {
  const M = (k, c) => Models.M(k, c);
  const A = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const BX = (w, h, l) => new THREE.BoxGeometry(w, h, l);
  const CY = (r1, r2, len, seg = 16, axis = 'z', open = false) => { const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open); if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2); return g; };
  // 돌려 깎은 고리: 단면 path [[r, z], …] — 가는 방향의 왼쪽이 겉면 (안쪽 구멍 → 바깥 → 앞(+z)으로 적으면 눈 쪽 · 바깥쪽이 보임)
  //  이웃 단면이 완만하면(38° 안) 부드럽게, 꺾이면 각지게 — 모따기에 빛이 맺힌다
  function LAT(path, seg = 72) {
    const S = []; for (let i = 0; i < path.length - 1; i++) { const [r0, z0] = path[i], [r1, z1] = path[i + 1], dr = r1 - r0, dz = z1 - z0, l = Math.hypot(dr, dz) || 1; S.push({ r0, z0, r1, z1, n: [dz / l, -dr / l] }); }
    const mix = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < 0.79) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    const pos = [], nor = [], uv = [];
    S.forEach((s, i) => {
      const na = mix(s.n, i ? S[i - 1].n : null), nb = mix(s.n, S[i + 1] && S[i + 1].n);
      for (let k = 0; k < seg; k++) {
        const a = k / seg * TAU, b = (k + 1) / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const V = (c0, s0, r, z, n) => { pos.push(c0 * r, s0 * r, z); nor.push(c0 * n[0], s0 * n[0], n[1]); uv.push(0, 0); };
        V(ca, sa, s.r0, s.z0, na); V(cb, sb, s.r0, s.z0, na); V(cb, sb, s.r1, s.z1, nb);
        V(ca, sa, s.r0, s.z0, na); V(cb, sb, s.r1, s.z1, nb); V(ca, sa, s.r1, s.z1, nb);
      }
    });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
  }
  // 극좌표 윤곽 판: R(각도) 로 정한 둘레를 d 두께로 (귀 달린 몸통 테) · hole = 가운데 구멍 반지름
  function PLATE(R, d, hole, bev = 0.0008, n = 120) {
    const s = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = R(a); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); }
    if (hole) { const h = new THREE.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h); }
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0004, d - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 24 }); g.translate(0, 0, -(d - 2 * bev) / 2); return g;
  }
  // 톱니 다이얼 (옆으로 눕힌 원통): s = ±1 방향 · 눈에서 옆모습이 보이므로 둘레 톱니를 길쭉한 막대로
  function dial(g, m, dk, s, x, y, z, r, w, n = 18) {
    A(g, CY(r * 0.8, r * 0.86, w * 0.35, 24, 'x'), dk, x + s * w * 0.16, y, z);
    A(g, CY(r * 0.94, r * 0.94, w * 0.66, 28, 'x'), m, x + s * w * 0.62, y, z);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; A(g, BX(w * 0.56, r * 0.12, r * 0.17), m, x + s * w * 0.62, y + Math.cos(a) * r * 0.95, z + Math.sin(a) * r * 0.95, a, 0, 0); }
    A(g, CY(r * 0.8, r * 0.9, w * 0.08, 28, 'x'), m, x + s * w * 0.99, y, z);
  }
  // 위로 선 터릿: 받침 · 톱니 몸통 · 뚜껑 · 흰 눈금
  function knob(g, m, dk, wm, x, y, z, r, h, n = 20) {
    A(g, CY(r * 1.08, r * 1.16, h * 0.24, 28, 'y'), m, x, y + h * 0.12, z); A(g, CY(r * 0.9, r * 0.9, h * 0.1, 28, 'y'), dk, x, y + h * 0.29, z);
    A(g, CY(r * 0.95, r * 0.95, h * 0.62, 28, 'y'), m, x, y + h * 0.64, z);
    for (let i = 0; i < n; i++) { const a = i / n * TAU; A(g, BX(r * 0.16, h * 0.5, r * 0.12), m, x + Math.cos(a) * r * 0.96, y + h * 0.66, z + Math.sin(a) * r * 0.96, 0, -a, 0); }
    A(g, CY(r * 0.82, r * 0.94, h * 0.06, 28, 'y'), m, x, y + h * 0.98, z);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, l = i % 4 ? 0.45 : 0.8; A(g, BX(0.00035, h * 0.16 * l, 0.00035), wm, x + Math.cos(a) * r * 1.13, y + h * 0.15, z + Math.sin(a) * r * 1.13); }
  }
  // 눈 쪽 고리에 새긴 글자·눈금 (평평한 고리 판 · 흰 인쇄) — 각도 0 = 위, 시계 방향
  const TXM = {};
  function textRing(g, key, r0, r1, Y, z, draw) {
    let m = TXM[key];
    if (!m) {
      const cv = document.createElement('canvas'), N = 1024; cv.width = cv.height = N; const c = cv.getContext('2d'); c.translate(N / 2, N / 2);
      const R0 = r0 / r1 * N / 2, R1 = N / 2, rm = (R0 + R1) / 2, th = R1 - R0;
      const T = (s, ang, size = 0.5, col = '#cfcabb') => { c.save(); c.fillStyle = col; c.font = `700 ${Math.round(th * size)}px "Saira Condensed", "Arial Narrow", Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        const W = [...s].map((ch) => c.measureText(ch).width + th * 0.05), tot = W.reduce((a, b) => a + b, 0), f = Math.cos(ang) < -0.1 ? -1 : 1;   // 아래쪽 글자는 뒤집어 바로 읽히게
        let a = ang - f * tot / rm / 2; [...s].forEach((ch, i) => { a += f * W[i] / rm / 2; c.save(); c.rotate(a); c.translate(0, -rm); if (f < 0) c.rotate(Math.PI); c.fillText(ch, 0, 0); c.restore(); a += f * W[i] / rm / 2; }); c.restore(); };
      const K = (ang, len = 0.5, w = 2.4, col = '#cfcabb', at = 0) => { c.save(); c.rotate(ang); c.fillStyle = col; c.fillRect(-w / 2, -(R1 - th * (0.12 + at)), w, th * len); c.restore(); };
      draw(T, K);
      const t = new THREE.CanvasTexture(cv); t.anisotropy = 8;
      m = TXM[key] = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.75, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    }
    const ge = new THREE.RingGeometry(r0, r1, 72); ge.rotateY(Math.PI); A(g, ge, m, 0, Y, z - 0.00007);
  }
  // 고리 홈 (빛이 맺히는 작은 턱) n 개
  const slots = (g, m, dk, r, z, Y, n, off, w = 0.0024) => { for (let i = 0; i < n; i++) { const a = off + i / n * TAU; const x = Math.cos(a) * r, y = Y + Math.sin(a) * r; A(g, BX(w, 0.0008, 0.0009), m, x, y, z, 0, 0, a + Math.PI / 2); A(g, BX(w * 0.62, 0.00042, 0.001), dk, x, y, z - 0.0001, 0, 0, a + Math.PI / 2); } };
  const bolt = (g, m, dk, x, y, z, r = 0.0017) => { A(g, CY(r, r, 0.0014, 18), m, x, y, z); A(g, CY(r * 0.5, r * 0.5, 0.0004, 6), dk, x, y, z - 0.0007); };
  const deg = (d) => d * Math.PI / 180;

  // ---------- 조준경마다 ----------
  const SPEC = {
    // 2배: 넓은 렌즈 · 얇은 테 — 골이 진 고무 눈받이 + 디옵터 고리(흰 눈금)
    x2: { dz: -0.0012, r: 0.0142, z: -0.0594, R: 0.52, Y: 0.042, tint: [0.62, 0.8, 1], build(g, s) {
      const an = M('anod', 0x24272b), dk = M('anod', 0x0a0b0c), rb = M('rubber', 0x161617), wm = M('paper', 0xe8e4d8), Y = 0.042;
      A(g, LAT([[0.0142, -0.0592], [0.0152, -0.0622], [0.0156, -0.0626], [0.0163, -0.0624]]), dk, 0, Y, 0);
      A(g, LAT([[0.0156, -0.0628], [0.0159, -0.0633], [0.0175, -0.0635], [0.0178, -0.063]]), an, 0, Y, 0);
      textRing(g, 'x2', 0.0159, 0.0175, Y, -0.0635, (T, K) => { T('2×20  CQ', 0, 0.62); T('LDR OPTICS', Math.PI, 0.5); for (let i = -6; i <= 6; i++) { K(deg(90 + i * 5), i % 3 ? 0.32 : 0.6, 3); K(deg(270 + i * 5), i % 3 ? 0.32 : 0.6, 3); } });
      A(g, LAT([[0.0178, -0.0626], [0.0184, -0.0652], [0.0191, -0.0662], [0.0199, -0.0663], [0.0206, -0.0656], [0.0209, -0.0642], [0.0208, -0.0545], [0.0196, -0.053]]), rb, 0, Y, 0);
      for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; A(g, CY(0.00062, 0.00062, 0.0095, 6), rb, Math.cos(a) * 0.0209, Y + Math.sin(a) * 0.0209, -0.0595); }
      slots(g, an, dk, 0.0167, -0.0637, Y, 4, Math.PI / 4, 0.0016);
      // 옆: 왼쪽 조명 다이얼 · 오른쪽 · 위 터릿
      dial(s, an, dk, 1, 0.0205, Y - 0.001, -0.036, 0.0092, 0.0078, 20); A(s, CY(0.0019, 0.0019, 0.0006, 14, 'x'), Models.CLS.glow, 0.0286, Y + 0.0045, -0.036);
      dial(s, an, dk, -1, -0.0205, Y - 0.001, -0.03, 0.0074, 0.0064, 18);
      A(s, CY(0.0092, 0.0122, 0.005, 32, 'y'), an, 0, Y + 0.0214, -0.034); knob(s, an, dk, wm, 0, Y + 0.0235, -0.034, 0.0082, 0.0085, 20);
      A(s, PLATE((a) => 0.0212 + 0.0012 * Math.pow(Math.abs(Math.cos(a * 2)), 14), 0.006, 0.019), an, 0, Y, -0.047);
    } },
    // 3배: 두꺼운 프리즘 몸통 테 — 귀 넷 + 볼트 · 젖혀 올린 덮개 · 왼쪽 큰 조명 다이얼
    x3: { dz: -0.0011, r: 0.0131, z: -0.0609, R: 0.48, Y: 0.046, tint: [1, 0.84, 0.6], build(g, s) {
      const an = M('anod', 0x26292d), an2 = M('anod', 0x1c1f22), dk = M('anod', 0x08090a), rb = M('rubber', 0x141415), wm = M('paper', 0xe8e4d8), Y = 0.046;
      A(g, LAT([[0.0131, -0.0606], [0.0144, -0.0636], [0.0149, -0.064], [0.0156, -0.0638]]), dk, 0, Y, 0);
      A(g, LAT([[0.0149, -0.0641], [0.0152, -0.0646], [0.0174, -0.0652], [0.0178, -0.0648]]), an2, 0, Y, 0);
      textRing(g, 'x3', 0.0153, 0.0173, Y, -0.06555, (T, K) => { T('3×32  PRISM', deg(62), 0.6); T('No.0417-26', deg(118), 0.46); T('LAST DROP', deg(242), 0.52); for (let i = 0; i < 12; i++) if (![2, 3, 4, 8].includes(i)) K(i * TAU / 12 + deg(15), 0.3, 3, '#8f8c82'); });
      slots(g, an, dk, 0.0147, -0.0642, Y, 4, Math.PI / 4 + 0.14, 0.0026);
      A(g, LAT([[0.0178, -0.0644], [0.0182, -0.0666], [0.0189, -0.0676], [0.0201, -0.0677], [0.021, -0.0669], [0.0213, -0.0654], [0.0212, -0.0575], [0.0205, -0.0565]]), an, 0, Y, 0);
      const ear = (a) => { let r = 0.0216; for (const e of [46, 134, 226, 314]) { let d = Math.abs(a - deg(e)); if (d > Math.PI) d = TAU - d; r += 0.0034 * Math.exp(-Math.pow(d / 0.125, 4)); } return r; };
      A(g, PLATE(ear, 0.0085, 0.0192, 0.001), an2, 0, Y, -0.0545);
      for (const e of [46, 134, 226, 314]) bolt(g, an, dk, Math.cos(deg(e)) * 0.0229, Y + Math.sin(deg(e)) * 0.0229, -0.0593, 0.0015);
      // 옆: 왼쪽 조명 다이얼(붉은 점) · 오른쪽 작은 다이얼 · 위 접안 덮개 경첩 두 귀 + 터릿
      dial(s, an, dk, 1, 0.0215, Y + 0.001, -0.044, 0.0098, 0.0082, 22); A(s, CY(0.002, 0.002, 0.0006, 14, 'x'), Models.CLS.glow, 0.0298, Y + 0.0062, -0.044);
      dial(s, an, dk, -1, -0.0212, Y + 0.004, -0.036, 0.0066, 0.0056, 16);
      for (const sx of [-1, 1]) { A(s, BX(0.0038, 0.006, 0.0062), an2, sx * 0.0068, Y + 0.0226, -0.055); A(s, CY(0.0019, 0.0019, 0.0063, 20), an2, sx * 0.0068, Y + 0.0256, -0.055); A(s, CY(0.0008, 0.0008, 0.0004, 12), dk, sx * 0.0068, Y + 0.0256, -0.0583); }
      A(s, CY(0.0011, 0.0011, 0.017, 12, 'x'), dk, 0, Y + 0.0256, -0.0545); A(s, CY(0.0016, 0.0016, 0.0088, 16, 'x'), rb, 0, Y + 0.0256, -0.0545);
      A(s, CY(0.0088, 0.0112, 0.0046, 32, 'y'), an2, 0, Y + 0.0215, -0.044); knob(s, an, dk, wm, 0, Y + 0.0236, -0.044, 0.0078, 0.0076, 20);
    } },
    // 4배: 단조 몸통 — 위가 납작한 테 · 꼭대기 붉은 광섬유 · 옆 조절 캡
    x4: { dz: -0.0014, r: 0.0144, z: -0.0779, R: 0.53, Y: 0.048, tint: [1, 0.8, 0.58], build(g, s) {
      const an = M('anod', 0x2b2e32), an2 = M('anod', 0x202326), dk = M('anod', 0x090a0b), rb = M('rubber', 0x151516), wm = M('paper', 0xe8e4d8), Y = 0.048;
      A(g, LAT([[0.0144, -0.0776], [0.0156, -0.0806], [0.0161, -0.081], [0.0168, -0.0808]]), dk, 0, Y, 0);
      A(g, LAT([[0.0161, -0.0811], [0.0164, -0.0815], [0.0181, -0.0817], [0.0184, -0.0813]]), an2, 0, Y, 0);
      textRing(g, 'x4', 0.0164, 0.0181, Y, -0.0817, (T, K) => { T('4×32  FIELD', Math.PI, 0.6); T('BDC 7.62 / 5.56', 0, 0.5); for (let i = 0; i < 24; i++) if (i % 12 > 2 && i % 12 < 10) K(i * TAU / 24, i % 3 ? 0.28 : 0.5, 3, '#8f8c82'); });
      A(g, LAT([[0.0184, -0.0808], [0.0189, -0.0828], [0.0196, -0.0836], [0.0206, -0.0836], [0.0213, -0.0828], [0.0216, -0.0812], [0.0215, -0.0745], [0.0205, -0.073]]), rb, 0, Y, 0);
      for (let i = 0; i < 5; i++) A(g, LAT([[0.02155, -0.0808 + i * 0.0014], [0.0221, -0.0804 + i * 0.0014], [0.02155, -0.08 + i * 0.0014]], 64), rb, 0, Y, 0);
      // 몸통 테: 위가 납작한 둥근 사각
      const box = (a) => { const c = Math.cos(a), si = Math.sin(a), n = 5; const w = 0.0226, h = si > 0 ? 0.0236 : 0.0232; return Math.pow(Math.pow(Math.abs(c) / w, n) + Math.pow(Math.abs(si) / h, n), -1 / n); };
      A(g, PLATE(box, 0.009, 0.0195, 0.0014), an, 0, Y, -0.0655);
      for (const [x, y] of [[-0.0184, 0.0192], [0.0184, 0.0192], [-0.0184, -0.0188], [0.0184, -0.0188]]) bolt(g, an2, dk, x, Y + y, -0.0708, 0.0016);
      // 위: 광섬유 관(붉게 빛남) + 보호 턱 · 옆: 조절 캡
      for (const sx of [-1, 1]) A(s, BX(0.0036, 0.0058, 0.013), an2, sx * 0.0046, Y + 0.0252, -0.064, 0, 0, sx * 0.16);
      A(s, CY(0.0027, 0.0027, 0.0125, 24), dk, 0, Y + 0.0246, -0.0642); A(s, CY(0.0013, 0.0013, 0.0128, 24), Models.CLS.glow, 0, Y + 0.0246, -0.0644);
      dial(s, an, dk, 1, 0.0222, Y + 0.002, -0.052, 0.0086, 0.0074, 20); dial(s, an2, dk, -1, -0.0222, Y + 0.002, -0.046, 0.0064, 0.0054, 16);
      A(s, BX(0.0008, 0.0008, 0.004), wm, 0.0292, Y + 0.0096, -0.052);
    } },
    // 6배: 사냥·저격형 — 넓은 디옵터 고리(눈금 · −0+) · 배율 고리 손잡이 · 큰 터릿 셋
    x6: { r: 0.0152, z: -0.1434, R: 0.61, Y: 0.052, tint: [0.6, 1, 0.8], build(g, s) {
      const an = M('anod', 0x212427), an2 = M('anod', 0x191b1e), dk = M('anod', 0x070809), rb = M('rubber', 0x121213), wm = M('paper', 0xe8e4d8), Y = 0.052;
      A(g, LAT([[0.0152, -0.1431], [0.0162, -0.1462], [0.0166, -0.1466], [0.0173, -0.1464]]), dk, 0, Y, 0);
      A(g, LAT([[0.0166, -0.1467], [0.0169, -0.1471], [0.0186, -0.1473], [0.0189, -0.1469]]), an2, 0, Y, 0);
      textRing(g, 'x6', 0.0169, 0.0186, Y, -0.1473, (T, K) => { T('6×40', 0, 0.66); T('−  0  +', Math.PI, 0.62); T('LONG RANGE', deg(300), 0.42); T('MIL-DOT', deg(60), 0.42); for (let i = -9; i <= 9; i++) if (Math.abs(i) > 1) K(Math.PI + deg(i * 4.4), Math.abs(i) % 3 ? 0.26 : 0.5, 3); });
      A(g, LAT([[0.0189, -0.1464], [0.0193, -0.1484], [0.0199, -0.1492], [0.0208, -0.1492], [0.0214, -0.1485], [0.0216, -0.147], [0.0215, -0.1385], [0.0208, -0.1372]]), rb, 0, Y, 0);
      for (let i = 0; i < 44; i++) { const a = i / 44 * TAU; A(g, BX(0.0012, 0.0016, 0.0085), an, Math.cos(a) * 0.0211, Y + Math.sin(a) * 0.0211, -0.1318, 0, 0, a); }
      A(g, LAT([[0.0214, -0.1362], [0.0214, -0.1274], [0.019, -0.125]]), an2, 0, Y, 0);
      // 배율 고리 손잡이(오른쪽 위) · 터릿 셋 (왼쪽 조명 붉은 끝)
      A(s, BX(0.0042, 0.0115, 0.0085), an, -0.0178, Y + 0.0205, -0.098, 0, 0, 0.72);
      A(s, BX(0.024, 0.014, 0.03), an, 0, Y + 0.0185, -0.045); knob(s, an, dk, wm, 0, Y + 0.0245, -0.045, 0.0132, 0.0165, 24);
      A(s, BX(0.02, 0.022, 0.028), an, 0.0195, Y, -0.045); dial(s, an, dk, 1, 0.0275, Y, -0.045, 0.0128, 0.0128, 24); A(s, CY(0.0032, 0.0032, 0.0008, 18, 'x'), Models.CLS.glow, 0.0405, Y, -0.045);
      A(s, BX(0.02, 0.022, 0.028), an, -0.0195, Y, -0.045); dial(s, an, dk, -1, -0.0275, Y, -0.045, 0.0118, 0.0115, 24);
      for (let i = -3; i <= 3; i++) for (const sx of [-1, 1]) A(s, BX(0.0007, 0.0005, i % 3 ? 0.0018 : 0.0032), wm, sx * 0.0283, Y + i * 0.0022, -0.0596);
    } },
    // 8배: 정밀 저격형 — 가장 넓은 렌즈 · 이중 고리(초점 눈금) · 노출 고도 터릿 · 수평계
    x8: { r: 0.0174, z: -0.1649, R: 0.66, Y: 0.056, tint: [1, 0.88, 0.62], build(g, s) {
      const an = M('anod', 0x202326), an2 = M('anod', 0x181a1d), dk = M('anod', 0x060708), rb = M('rubber', 0x111112), al = M('alu', 0x8d9298), wm = M('paper', 0xe8e4d8), Y = 0.056;
      A(g, LAT([[0.0174, -0.1646], [0.0184, -0.1682], [0.0188, -0.1687], [0.0195, -0.1685]]), dk, 0, Y, 0);
      A(g, LAT([[0.0188, -0.1688], [0.0191, -0.1692], [0.0208, -0.1694], [0.0211, -0.169]]), an2, 0, Y, 0);
      textRing(g, 'x8', 0.0191, 0.0208, Y, -0.1694, (T, K) => { T('8×44  PRECISION', 0, 0.6); T('−  0  +', Math.PI, 0.62); T('FFP 0.1 MIL', deg(292), 0.42); T('No.0888-26', deg(68), 0.42); for (let i = -11; i <= 11; i++) if (Math.abs(i) > 1) K(Math.PI + deg(i * 3.6), Math.abs(i) % 5 ? 0.24 : 0.5, 3); });
      A(g, LAT([[0.0211, -0.1685], [0.0214, -0.1704], [0.022, -0.1712], [0.0229, -0.1712], [0.0235, -0.1705], [0.0237, -0.169], [0.0236, -0.1598], [0.0229, -0.1585]]), rb, 0, Y, 0);
      A(g, LAT([[0.0229, -0.1582], [0.0233, -0.1578], [0.0233, -0.1568], [0.0229, -0.1564]]), al, 0, Y, 0);
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; A(g, BX(0.0012, 0.0017, 0.0092), an, Math.cos(a) * 0.0232, Y + Math.sin(a) * 0.0232, -0.1506, 0, 0, a); }
      A(g, LAT([[0.0234, -0.1558], [0.0234, -0.1454], [0.021, -0.143]]), an2, 0, Y, 0);
      A(s, BX(0.0046, 0.0125, 0.0092), an, -0.0198, Y + 0.0225, -0.108, 0, 0, 0.72);
      A(s, BX(0.028, 0.014, 0.034), an, 0, Y + 0.021, -0.052); knob(s, an, dk, wm, 0, Y + 0.0268, -0.052, 0.0156, 0.0215, 28); A(s, CY(0.0159, 0.0159, 0.0018, 32, 'y'), al, 0, Y + 0.0342, -0.052);
      A(s, BX(0.022, 0.026, 0.032), an, 0.0225, Y, -0.052); dial(s, an, dk, 1, 0.0315, Y, -0.052, 0.0152, 0.011, 26); dial(s, an2, dk, 1, 0.0425, Y, -0.052, 0.0098, 0.0072, 20); A(s, CY(0.0036, 0.0036, 0.0008, 20, 'x'), Models.CLS.glow, 0.05, Y, -0.052);
      A(s, BX(0.022, 0.026, 0.032), an, -0.0225, Y, -0.052); dial(s, an, dk, -1, -0.0315, Y, -0.052, 0.0138, 0.0135, 26);
      for (let i = -3; i <= 3; i++) for (const sx of [-1, 1]) A(s, BX(0.0008, 0.0005, i % 3 ? 0.0018 : 0.0034), wm, sx * 0.0325, Y + i * 0.0026, -0.0686);
      // 수평계: 고리 왼쪽 아래 (초록 기포)
      A(g, BX(0.0135, 0.0052, 0.0058), an, 0, Y - 0.0262, -0.1545); A(g, CY(0.0019, 0.0019, 0.0104, 16, 'x'), Models.CLS.lensG, 0, Y - 0.0262, -0.1572); A(g, CY(0.00135, 0.00135, 0.0022, 12, 'x'), wm, 0, Y - 0.0258, -0.1582); for (const sx of [-1, 1]) A(g, BX(0.0003, 0.0044, 0.0004), dk, sx * 0.0016, Y - 0.0262, -0.1592);
    } },
    // Win94 고정 2.7배: 고전 — 얇고 매끈한 검푸른 쇠 테 + 놋쇠 띠 · 놋쇠 캡
    w94: { r: 0.0143, z: -0.1419, R: 0.55, Y: 0.042, tint: [1, 0.9, 0.7], build(g, s, o = {}) {
      const bl = M('gunmetal', o.bl || 0x24262b), dk = M('polymer', 0x08080a), br = o.br ? M('alu', o.br) : M('brass', 0xb08a3e), Y = 0.042, ink = o.ink || '#c9b27a';
      A(g, LAT([[0.0143, -0.1416], [0.0152, -0.1444], [0.0156, -0.1448], [0.0163, -0.1446]]), dk, 0, Y, 0);
      A(g, LAT([[0.0156, -0.1449], [0.0158, -0.1454], [0.0163, -0.1457], [0.0167, -0.1454], [0.0174, -0.1451]]), br, 0, Y, 0);
      A(g, LAT([[0.0167, -0.1455], [0.0171, -0.1458], [0.0186, -0.1458], [0.0189, -0.1455]]), bl, 0, Y, 0);
      textRing(g, o.key || 'w94', 0.017, 0.0187, Y, -0.1458, (T, K) => { T('· 2¾ POWER ·', 0, 0.62, ink); T(o.name || 'RIVERTON', Math.PI, 0.56, ink); for (const d of [90, 270]) K(deg(d), 0.5, 4, ink); });
      A(g, LAT([[0.0189, -0.1454], [0.0194, -0.1462], [0.0202, -0.1463], [0.0208, -0.1456], [0.021, -0.1442], [0.021, -0.1352], [0.0202, -0.134]]), bl, 0, Y, 0);
      A(g, LAT([[0.0204, -0.1334], [0.0213, -0.133], [0.0213, -0.129], [0.0204, -0.1286]]), br, 0, Y, 0);
      A(s, CY(0.0118, 0.0128, 0.012, 28, 'y'), bl, 0, Y + 0.0205, -0.05); A(s, CY(0.0124, 0.0124, 0.0062, 32, 'y'), br, 0, Y + 0.0295, -0.05); A(s, BX(0.017, 0.0012, 0.0016), dk, 0, Y + 0.0327, -0.05);
      A(s, CY(0.0118, 0.0128, 0.012, 28, 'x'), bl, 0.0205, Y, -0.05); A(s, CY(0.0124, 0.0124, 0.0062, 32, 'x'), br, 0.0295, Y, -0.05);
    } },
  };
  // 조준경까지 새로 빚은 총 스킨(05_models_gup_*.js · hide 에 'scope')의 접안부: 자리 · 크기는 같고 색 · 글자만 스킨에 맞춤 — 열쇠 = 조준경 + ':' + 스킨 (단계 스킨은 바탕 이름)
  SPEC['w94:up_win94_tide'] = Object.assign({}, SPEC.w94, { tint: [0.7, 0.88, 1], build: (g, s) => SPEC.w94.build(g, s, { key: 'w94t', bl: 0x1b2a44, br: 0xa8c0d4, ink: '#a9d6ff', name: 'ABYSS TIDE' }) });

  // ---------- 렌즈 (셰이더): 눈 자리 그림자 · 가장자리 어둠과 색 번짐 · 코팅 색 · 유리 반사 — 확대 화면 위에 얹는다 ----------
  const LV = 'varying vec2 vP; void main() { vP = vec2(-position.x, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const LF = `precision highp float; varying vec2 vP; uniform float uR, uK; uniform vec2 uOff; uniform vec3 uTint, uSun;
void over(inout vec4 o, vec3 c, float a) { float n = a + o.a * (1.0 - a); o.rgb = n > 0.0 ? (c * a + o.rgb * o.a * (1.0 - a)) / n : vec3(0.0); o.a = n; }
void main() {
  vec2 p = vP / uR; float d = length(p), e = length(p - uOff);
  vec4 o = vec4(0.0);
  over(o, uTint, 0.035);	// 코팅 색
  float gl = smoothstep(0.62, 0.0, length((p - vec2(-0.36, 0.46)) * mat2(0.82, 0.57, -1.36, 1.95))); over(o, uSun, gl * 0.06);	// 유리 반사 한 줄기
  float rb = smoothstep(0.86, 0.93, d) * smoothstep(0.985, 0.95, d); over(o, vec3(0.25, 0.5, 1.0), rb * 0.16); float ro = smoothstep(0.93, 0.965, d); over(o, vec3(1.0, 0.5, 0.2), ro * 0.1);	// 색 번짐: 안 청 · 밖 주황
  float sh = max(smoothstep(0.84, 1.04, e), smoothstep(0.92, 0.995, d));	// 눈이 가운데에서 벗어나면 그림자가 한쪽으로
  over(o, vec3(0.0), sh * sh);
  // 닫힌 렌즈(조준하기 전): 짙은 남보라 코팅에 하늘이 비침 → uK 만큼 열림
  vec3 cl = mix(vec3(0.012, 0.012, 0.022), vec3(0.07, 0.06, 0.13), smoothstep(-0.9, 1.0, p.y)) + uSun * smoothstep(0.5, 0.0, length((p - vec2(-0.3, 0.45)) * vec2(1.0, 2.2))) * 0.12; cl *= 1.0 - smoothstep(0.7, 1.0, d) * 0.7;
  over(o, mix(cl, vec3(0.0), smoothstep(0.0, 0.5, uK)), 1.0 - smoothstep(0.15, 1.0, uK));
  gl_FragColor = o;
}`;
  const C = {};
  // 접안부 한 벌 (조준경 종류마다 하나 — 1인칭 총은 하나뿐이라 총을 바꾸면 옮겨 붙임)
  function get(key, skin) {
    if (skin && SPEC[key + ':' + skin]) key += ':' + skin; const D = SPEC[key]; if (!D) return null; if (C[key]) return C[key];
    const g = new THREE.Group(), ring = Models.cluster('eye:' + key, (q) => D.build(q, new THREE.Group())), side = Models.cluster('eyeS:' + key, (q) => D.build(new THREE.Group(), q));
    ring.position.z = D.dz || 0; g.add(ring); g.add(side);   // dz: 원래 접안부 고무 테보다 눈 쪽으로 (새긴 글자가 테 속에 묻히지 않게) g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
    // 구멍 가리개: 깊이만 써서 렌즈 앞쪽 경통 · 대물렌즈가 확대 화면을 가리지 않게 (맨 먼저 그림)
    const hole = new THREE.Mesh(new THREE.CircleGeometry(D.r * 1.03, 64), new THREE.MeshBasicMaterial({ colorWrite: false })); hole.rotation.y = Math.PI; hole.position.set(0, D.Y, D.z + 0.0002); hole.renderOrder = -1000; g.add(hole);
    const U = { uR: { value: D.r }, uK: { value: 0 }, uOff: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(...D.tint) }, uSun: { value: new THREE.Vector3(1, 0.98, 0.94) } };
    const lens = new THREE.Mesh(new THREE.CircleGeometry(D.r * 1.03, 64), new THREE.ShaderMaterial({ uniforms: U, vertexShader: LV, fragmentShader: LF, transparent: true, depthWrite: false })); lens.rotation.y = Math.PI; lens.position.set(0, D.Y, D.z); lens.renderOrder = 5; g.add(lens);
    g.name = 'eye'; g.userData.noSkin = true;
    return (C[key] = { key, group: g, ring, side, hole, lens, U, r: D.r, R: D.R, z: D.z, Y: D.Y });
  }
  return { get, SPEC, LAT, PLATE };
})();
