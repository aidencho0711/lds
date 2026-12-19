// ============================================================
// 05_models_veh_uaz.js — UAZ 새 모델 (초대규모 2부 · 자체 디자인): 냉전기 군용 경 4x4
//  · 납작하게 찍어 낸 강판 차체: 따로 붙인 넓은 앞 펜더(앞이 둥글게 내려감) · 평평한 보닛(옆 걸쇠 · 경첩) · 거의 수직인 틀 앞유리(위에 매달린 와이퍼 · 접이 경첩)
//    문 넷(바퀴 아치를 따라 모서리를 도려낸 문 · 드러난 경첩 · 손잡이 · 창틀 + 미닫이 창) · 눌러 찍은 띠(갈비)가 있는 옆판 · 둥글게 만 윗 가장자리와 아치 테
//  · 캔버스 덮개: 활대(틀) 사이가 살짝 처진 천 · 아래 고정 띠 · 옆 투명 창 · 말아 올린 뒤 창 덮개 · 안쪽 면과 활대도 보임
//  · 앞: 내 그릴(가운데 갈비 양옆으로 눌러 뺀 가로 루버 일곱 줄) · 둥근 전조등(크롬 테 · 유리 돔) · 펜더 위 차폭등 · 방향지시등 · ㄷ자 범퍼 · 견인 고리 · 가상 번호 'LDR 07-41'
//  · 뒤: 옆으로 여는 뒷문 + 스페어 바퀴 · 제리캔 받침 · 작은 미등 · 범퍼 끝 둘 · 견인 갈고리 · 연료 주입구(왼쪽) · 삽(오른쪽) · 안테나(오른쪽 뒤)
//  · 아래: 사다리 프레임 · 통짜 차축 둘(공 모양 너클 · 차동기) · 판 스프링 · 완충기 · 추진축 · 변속기 · 배기와 소음기 · 연료통 · 조향 막대
//  · 실내: 철판 대시보드(둥근 계기 다섯 · 스위치 · 손잡이 · 사물함) · 핸들(04_motion.js WHEEL.uaz 고리 그대로) · 변속 · 부변속 레버 · 페달 · 버킷 시트 둘 · 뒤 벤치 · 무전기 · 바퀴 우물
//  · 바퀴: 강철 휠(너트 다섯 · 통풍 구멍 · 무광 올리브) + 갈매기 블록 타이어 — 왼쪽 · 오른쪽이 같은 메시라 양쪽 면을 같게
//  · 낡은 느낌은 정점 색: 햇빛 바램 얼룩 · 아래쪽 흙때 · 바퀴 뒤 흙먼지 · 모서리 칠 벗겨짐 (도장은 무광 coat — 군용)
//  · 재질 다섯: coat(차체 · 캔버스 · 실내 · 고무) · chrome(전조등 테 · 거울 · 계기 테) · sglass(옅은 유리 — 안에 탄 사람이 보이게) · lamp · tail → 바퀴 8 + 5 = 13 그리기
//  · 거리 단계(LOD): 같은 윤곽 · 색의 상자 모델 (vb.lo) · 바퀴 userData.lo
//  · 그대로 둔 것: 바퀴 [±0.8, 0.44, 1.22 / −1.18] · wr 0.44 · 좌석 · 충돌 상자 · 물리 — 겉모습만
//  · 실제 회사 이름 · 배지 · 그릴 모양 · 국적 표시는 쓰지 않는다
// ============================================================
const UazKit = (() => {
  const { VB, mtx, tube, ball } = VehModels.kit, MK = MotoKit, { tri, mixC } = MotoKit, V3 = THREE.Vector3;
  // ---------- 치수 (옛 UAZ · 08_vehicle.js VEH_TYPES.uaz 와 같음) ----------
  const WX = 0.8, WR = 0.44, ZF = 1.22, ZR = -1.18, AR = 0.56, BX = 0.9, ZB = -2.02, YT = 1.235, FZ = 1.99;
  const OD = 0x4f5a37, CV = 0x7b7457, DK = 0x151612, FRC = 0x2b2a22, AXC = 0x2f3027, RIMC = 0x4b5335, SEATC = 0x393b2f, JC = 0x46512f, STR = 0x4d4937;
  // ---------- 얼룩 잡음 (0~1) ----------
  const h3 = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
  function vn(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), c = w * w * (3 - 2 * w);
    const f = (dj, dk) => lerp(h3(i, j + dj, k + dk), h3(i + 1, j + dj, k + dk), a);
    return lerp(lerp(f(0, 0), f(1, 0), b), lerp(f(0, 1), f(1, 1), b), c);
  }
  const archY = (z, zc) => { const d = z - zc; return Math.abs(d) < AR ? WR + Math.sqrt(AR * AR - d * d) : -1; };
  const botF = (z) => Math.max(0.6, archY(z, ZF) + 0.004, archY(z, ZR) + 0.004);   // 옆판 아래 끝 (바퀴 아치를 따라 도려냄)
  // 낡은 군용 도장: 바탕 → 햇빛 바램 얼룩 · 어두운 얼룩 · 아래쪽 흙먼지(바퀴 뒤가 더) · 맨 아래 젖은 흙 · e = 모서리 칠 벗겨짐
  function wear(base, x, y, z, e = 0) {
    const ax = Math.abs(x), n = vn(ax * 1.9 + 5.3, y * 1.9 + 1.1, z * 1.9), f = vn(ax * 8.1, y * 8.1 + 2.7, z * 8.1 + 4.4);
    let c = mixC(base, 0x7e8261, 0.3 * sstep(0.45, 0.9, n));
    c = mixC(c, 0x333725, 0.24 * sstep(0.55, 0.1, n) * f);
    let d = 0; for (const wz of [ZF, ZR]) { const dz = z - wz, r = Math.hypot(dz, y - WR); d = Math.max(d, sstep(AR + 0.42, AR, r) * (dz < 0 ? 1 : 0.5)); }
    c = mixC(c, 0x8b7f5e, clamp(sstep(1.0, 0.6, y) * 0.5 + d * 0.3, 0, 0.7) * (0.45 + 0.55 * f));
    c = mixC(c, 0x2e2a20, sstep(0.75, 0.52, y) * 0.45 * (0.5 + 0.5 * f));
    if (e) c = mixC(c, 0x8e8b76, e * (0.3 + 0.7 * f));
    return c;
  }
  const pc = (p) => wear(OD, p[0], p[1], p[2]);
  const pw = (x, y, z, e = 0) => wear(OD, x, y, z, e);
  const bp = (x, e = 0) => mixC(mixC(OD, 0x34301f, 0.22), 0x8e8b76, e * (0.3 + 0.7 * vn(x * 8 + 3, 3, 1)));   // 범퍼 (흙탕물에 젖은 어두운 차체 색)
  const inC = (p) => mixC(wear(OD, p[0], Math.max(p[1], 0.95), p[2]), 0x2c3122, 0.3);   // 안쪽 면 (그늘 · 흙 적게)
  // 캔버스: 바랜 천 · 얼룩 · 지붕 먼지 · 아래 가장자리 때 / 안쪽은 어둡게
  function cvc(p) {
    const x = Math.abs(p[0]), y = p[1], z = p[2], n = vn(x * 2.3 + 9, y * 2.3, z * 2.3), f = vn(x * 9 + 1, y * 9, z * 9 + 3);
    let c = mixC(CV, 0x9a9273, 0.2 * n); c = mixC(c, 0x5c573f, 0.28 * (1 - n) * f);
    c = mixC(c, 0xa39b7c, 0.12 * sstep(1.92, 1.975, y) * f); return mixC(c, 0x57513c, 0.35 * sstep(1.36, 1.22, y));
  }
  const cvIn = (p) => mixC(cvc(p), 0x2f2c22, 0.55);

  // ---------- 격자 면: P[i][j] → 삼각형 (정점 법선 · 정점 색) · out(p) 바깥 방향 · skip(i, j) 칸 건너뜀 · bk = [두께, 색(p)] 안쪽 면 ----------
  function sheet(vb, P, col, out, skip, bk) {
    const nu = P.length, nv = P[0].length, S = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const N = P.map((row, i) => row.map((p, j) => { const a = S(P[Math.min(nu - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), b = S(row[Math.min(nv - 1, j + 1)], row[Math.max(0, j - 1)]); const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }));
    const im = nu >> 1, jm = nv >> 1, o = out(P[im][jm]), m = N[im][jm], fl = m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0;
    if (fl) for (const row of N) for (const n of row) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
    const C = P.map((row) => row.map((p) => col(p)));
    const B = bk && P.map((row, i) => row.map((p, j) => { const n = N[i][j]; return [p[0] - n[0] * bk[0], p[1] - n[1] * bk[0], p[2] - n[2] * bk[0]]; }));
    const BC = bk && B.map((row) => row.map((p) => bk[1](p)));
    const q = fl ? [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      if (skip && skip(i, j)) continue;
      for (const [a, b] of q) MK.put(vb, P[i + a][j + b], N[i + a][j + b], C[i + a][j + b]);
      if (B) for (let k = 5; k >= 0; k--) { const [a, b] = q[k], n = N[i + a][j + b]; MK.put(vb, B[i + a][j + b], [-n[0], -n[1], -n[2]], BC[i + a][j + b]); }
    }
  }
  // fn(t) 로 지은 VB 를 행렬 m 으로 옮겨 dst 에 더함 (등받이 · 스페어 바퀴)
  function xf(dst, m, fn) {
    const t = new VB(); fn(t); const nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3();
    for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); dst.p.push(v.x, v.y, v.z); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm).normalize(); dst.n.push(v.x, v.y, v.z); dst.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); }
  }
  // 얇은 판 하나(양면): q = [[z, y], …] 네 점 · x 고정 (옆 창 유리)
  function pane(vb, q, X, col) { const p = q.map(([z, y]) => [X, y, z]); for (const s of [1, -1]) { const n = [s, 0, 0], o = (v) => [v[0] + s * 0.002, v[1], v[2]]; tri(vb, o(p[0]), o(p[1]), o(p[2]), col, n); tri(vb, o(p[0]), o(p[2]), o(p[3]), col, n); } }
  // ---------- 군용 스텐실 글자 (가로 3 · 세로 5 칸 획 · 긴 획은 가운데가 끊김) — 지어낸 번호만 ----------
  const FONT = { L: [[0, 0, 0, 4], [0, 0, 2, 0]], D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [0, 0, 1.4, 0], [2, 0.6, 2, 3.4], [1.4, 4, 2, 3.4], [1.4, 0, 2, 0.6]], R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0.8, 2, 2, 0]],
    '0': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], '1': [[1, 0, 1, 4], [0.3, 3.3, 1, 4]], '4': [[0, 4, 0, 2], [0, 2, 2, 2], [1.6, 0, 1.6, 4]], '7': [[0, 4, 2, 4], [2, 4, 0.8, 0]], '-': [[0.4, 2, 1.6, 2]] };
  //  O 가운데 · R 읽는 방향 · U 글자 위 · N 바깥 법선 · h 글자 높이
  function stencil(vb, str, h, O, R, U, N, col) {
    const g = h / 4, adv = 3.4 * g, th = 0.72 * g, n = str.length, u0 = -(n * adv - 1.4 * g) / 2;
    const P = (u, v) => [0, 1, 2].map((k) => O[k] + R[k] * u + U[k] * v + N[k] * 0.0012);
    const seg = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2; tri(vb, P(ax - dx - dy, ay - dy + dx), P(bx + dx - dy, by + dy + dx), P(bx + dx + dy, by + dy - dx), col, N); tri(vb, P(ax - dx - dy, ay - dy + dx), P(bx + dx + dy, by + dy - dx), P(ax - dx + dy, ay - dy - dx), col, N); };
    for (let i = 0; i < n; i++) for (const [x0, y0, x1, y1] of FONT[str[i]] || []) {
      const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay);
      if (L > 3 * g) { const k0 = 0.5 - 0.35 * g / L, k1 = 0.5 + 0.35 * g / L; seg(ax, ay, ax + (bx - ax) * k0, ay + (by - ay) * k0); seg(ax + (bx - ax) * k1, ay + (by - ay) * k1, bx, by); } else seg(ax, ay, bx, by);
    }
  }

  // ---------- 바퀴 ----------
  //  돌기 하나 (네 면 · 바닥과 가운데 끝은 없음): x0 → x1 · 반지름 r0~r1 · 각 a 가운데 · 각 폭 da · sk = 어깨 쪽으로 갈수록 비끼는 정도(갈매기 무늬)
  function lug(vb, x0, x1, r0, r1, a, da, sk, col) {
    const xc = Math.abs(x0), P = (x, r, k) => { const t = a + (k - 0.5) * da + sk * (Math.abs(x) - xc); return [x, Math.cos(t) * r, Math.sin(t) * r]; };
    const ra = [0, Math.cos(a), Math.sin(a)], tg = [0, -Math.sin(a), Math.cos(a)], sx = Math.sign(x1 - x0), Q = (p, q, r, s, w) => { tri(vb, p, q, r, col, w); tri(vb, p, r, s, col, w); };
    Q(P(x0, r1, 0), P(x1, r1, 0), P(x1, r1, 1), P(x0, r1, 1), ra);
    Q(P(x0, r0, 0), P(x1, r0, 0), P(x1, r1, 0), P(x0, r1, 0), [0, -tg[1], -tg[2]]); Q(P(x0, r0, 1), P(x1, r0, 1), P(x1, r1, 1), P(x0, r1, 1), tg);
    Q(P(x1, r0, 0), P(x1, r1, 0), P(x1, r1, 1), P(x1, r0, 1), [sx, 0, 0]);
  }
  //  군용 험지 타이어: 불룩한 옆면 + 엇갈린 갈매기 돌기 (축 x · 바퀴 중심 원점)
  function tyreVB(t, seg = 14, nk = 14) {
    const prof = [[-0.1, 0.238], [-0.128, 0.285], [-0.135, 0.345], [-0.126, 0.402], [-0.092, 0.423], [0.092, 0.423], [0.126, 0.402], [0.135, 0.345], [0.128, 0.285], [0.1, 0.238]];
    MK.latheX(t, prof, seg, (p, i) => (i === 2 || i === 7 ? 0x252526 : 0x1a1a1b), (p) => { const r = Math.hypot(p[1], p[2]) || 1; return [p[0], p[1] / r * (r - 0.33), p[2] / r * (r - 0.33)]; });
    const da = TAU / nk; for (let k = 0; k < nk; k++) for (const s of [1, -1]) lug(t, s * 0.012, s * 0.126, 0.402, WR, (k + (s > 0 ? 0 : 0.5)) * da, da * 0.46, 1.15, 0x1f1f20);
  }
  //  강철 휠 (무광 올리브): 테 · 깊은 접시 · 눌러 찍은 고리 · 통풍 구멍 다섯 · 너트 다섯 · 허브 덮개 — both 면 양쪽 (스페어는 바깥쪽만)
  function rimVB(m, seg = 12, both = true, holes = true) {
    const half = [[0.066, 0.0005], [0.042, 0.07], [0.04, 0.15], [0.054, 0.184], [0.03, 0.208], [0.106, 0.22], [0.118, 0.258]];
    const col = (p, i) => (i === 0 ? 0x434a2f : i >= 5 ? mixC(RIMC, 0x8a876f, 0.35) : i === 3 ? mixC(RIMC, 0x7d7a62, 0.15) : RIMC);
    for (const s of both ? [1, -1] : [1]) MK.latheX(m, half.map(([x, r]) => [s * x, r]), seg, col, (p) => [s, -p[1], -p[2]]);
    for (const s of both ? [1, -1] : [1]) for (let k = 0; k < 5; k++) {
      const a = k / 5 * TAU, b = a + Math.PI / 5, g = new THREE.CylinderGeometry(0.0145, 0.0145, 0.026, 6, 1, true); g.rotateZ(-s * Math.PI / 2);
      m.add(g, mtx(s * 0.05, Math.cos(a) * 0.1, Math.sin(a) * 0.1, a, 0, 0), 0x6e6c5a);
      const c = new THREE.CircleGeometry(0.0145, 6); c.rotateY(s * Math.PI / 2); m.add(c, mtx(s * 0.063, Math.cos(a) * 0.1, Math.sin(a) * 0.1, a, 0, 0), 0x7a786a);
      if (!holes) continue;
      const h = new THREE.CircleGeometry(1, 6); h.rotateY(s * Math.PI / 2); m.add(h, mtx(s * 0.0415, Math.cos(b) * 0.132, Math.sin(b) * 0.132, b, 0, 0, 1, 0.012, 0.018), 0x0e0f0c);
    }
  }
  function wheelGeo() {
    const t = new VB(), m = new VB(); tyreVB(t); rimVB(m);
    const tire = t.build(), rim = m.build(), lo = new VB(), g = new THREE.CylinderGeometry(WR, WR, 0.26, 10); g.rotateZ(Math.PI / 2); lo.add(g, null, 0x1a1a1b);
    for (const s of [1, -1]) { const d = new THREE.CircleGeometry(0.24, 8); d.rotateY(s * Math.PI / 2); lo.add(d, mtx(s * 0.132, 0, 0), RIMC); }
    tire.userData.lo = lo.build(); rim.userData.lo = 0;
    return { tire, rim };
  }

  // ============================================================
  function build() {
    const hv = new VB(), mt = new VB(), gl = new VB(), lp = new VB(), tl = new VB();
    const bx = (vb, cx, cy, cz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => vb.add(new THREE.BoxGeometry(sx, sy, sz), mtx(cx, cy, cz, rx, ry, rz), col);
    const cyl = (vb, r0, r1, h, seg, m, col, open = false) => vb.add(new THREE.CylinderGeometry(r1, r0, h, seg, 1, open), m, col);
    const rod = (vb, a, b, r, col, seg = 6) => tube(vb, a, b, r, col, seg);
    const GLC = 0x92a4a8;
    // 안쪽 면 하나 (평평한 판 · 안을 봄): x 고정 판 (z0~z1 · y0~y1) — 문 · 옆판 안쪽
    const inPlane = (s, X, z0, z1, y0, y1, col) => { const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0); g.rotateY(-s * Math.PI / 2); hv.add(g, mtx(X, (y0 + y1) / 2, (z0 + z1) / 2), col); };
    // ---------- 옆판: 앞문 · 뒷문 · 뒤 적재함 옆 (아치를 따라 도려낸 아래 끝 · 안쪽 면) ----------
    const zList = (z0, z1) => { const o = [z0]; let z = z0; while (z < z1 - 1e-4) { const inA = Math.abs(z - ZF) < AR + 0.06 || Math.abs(z - ZR) < AR + 0.06; z = Math.min(z1, z + (inA ? 0.07 : 0.16)); if (z1 - z < 0.02) z = z1; o.push(z); } return o; };
    const sidePanel = (s, z0, z1, ny) => sheet(hv, zList(z0, z1).map((z) => { const yb = botF(z), row = []; for (let j = 0; j <= ny; j++) row.push([s * BX, yb + (YT - yb) * j / ny, z]); return row; }), pc, () => [s, 0, 0]);
    const DOOR = [[0.05, 0.955], [-0.835, 0.035]];
    for (const s of [1, -1]) {
      for (const [z0, z1] of DOOR) sidePanel(s, z0, z1, 4);
      sidePanel(s, ZB, -0.85, 4);
      for (const [z0, z1] of [...DOOR, [ZB + 0.03, -0.85]]) inPlane(s, s * (BX - 0.03), z0, z1, 0.645, YT, inC([s * BX, 1.0, (z0 + z1) / 2]));
      for (const [z0, z1] of DOOR) bx(hv, s * (BX - 0.017), YT + 0.011, (z0 + z1) / 2, 0.042, 0.026, z1 - z0, pw(s * BX, YT, (z0 + z1) / 2, 0.3));   // 문 위 테 (두께를 덮음)
      for (const z of [-0.8425, 0.0425, 0.9625]) { const yb = botF(z); bx(hv, s * (BX - 0.03), (yb + YT) / 2, z, 0.05, YT - yb, 0.022, DK); }   // 틈 뒤 어두운 문틀
      rod(hv, [s * (BX - 0.012), YT + 0.008, ZB + 0.012], [s * (BX - 0.012), YT + 0.008, -0.85], 0.02, pw(s * BX, YT, -1.4, 0.35), 6);   // 적재함 윗 가장자리 (둥글게 만 테)
      // 눌러 찍은 띠: 옆 전체 (문 손잡이 아래) + 뒤 아치 뒤 아래쪽
      for (const [z0, z1] of [...DOOR, [ZB + 0.03, -0.865]]) rod(hv, [s * (BX - 0.005), 1.1, z0 + 0.03], [s * (BX - 0.005), 1.1, z1 - 0.03], 0.011, pw(s * BX, 1.1, (z0 + z1) / 2, 0.2), 4);
      rod(hv, [s * (BX - 0.005), 0.8, ZB + 0.03], [s * (BX - 0.005), 0.8, ZR - AR - 0.07], 0.011, pw(s * BX, 0.8, -1.9, 0.2), 4);
      // 아치 테 (말아 접은 가장자리) — 판마다 끊김
      for (const [zc, segs] of [[ZF, [[0.66, 0.955]]], [ZR, [[ZB, -0.85], [-0.835, 0.035]]]]) for (const [z0, z1] of segs) {
        const pts = []; for (let k = 0; k <= 13; k++) { const a = k / 13 * Math.PI, z = zc - Math.cos(a) * (AR + 0.004), y = WR + Math.sin(a) * (AR + 0.004); if (y >= 0.6 && z >= z0 + 0.004 && z <= z1 - 0.004) pts.push([s * (BX + 0.002), y, z]); }
        if (pts.length > 1) MK.sweep(hv, pts, 0.016, pw(s * BX, 0.85, zc, 0.45), 4);
      }
      bx(hv, s * (BX - 0.022), 0.578, 0.02, 0.046, 0.046, 1.31, pw(s * BX, 0.58, 0, 0.3));   // 문턱
      // 경첩 (문 앞 끝 · 드러난 축) · 손잡이 · 열쇠 구멍
      for (const [zh, zl, ys] of [[0.962, 0.9, [1.0, 1.17]], [0.042, -0.02, [0.8, 1.14]]]) for (const y of ys) {
        cyl(hv, 0.013, 0.013, 0.075, 6, mtx(s * (BX + 0.012), y, zh), 0x30342a, true); bx(hv, s * (BX + 0.004), y, zl, 0.008, 0.052, 0.11, pw(s * BX, y, zl, 0.35));
      }
      for (const z of [0.13, -0.75]) { MK.sweep(hv, [[s * BX, 1.165, z + 0.065], [s * (BX + 0.028), 1.165, z + 0.05], [s * (BX + 0.028), 1.165, z - 0.05], [s * BX, 1.165, z - 0.065]], 0.008, 0x2a2b26, 4); cyl(mt, 0.011, 0.011, 0.012, 6, mtx(s * (BX + 0.005), 1.13, z + 0.1, 0, 0, -s * Math.PI / 2), 0xaeb2ae); }
    }
    // ---------- 바퀴 우물: 뒤 (적재함 안 상자 — 안은 차체 색, 바퀴 쪽은 어둡게) · 앞 (펜더 아래 · 엔진룸 벽) ----------
    const WD = 0x1f1e19;
    for (const s of [1, -1]) {
      const aR = Math.asin((0.645 - WR) / AR), arc = (zc, a0, xs) => { const P = []; for (let k = 0; k <= 10; k++) { const a = a0 + (Math.PI - 2 * a0) * k / 10; P.push(xs.map((x) => [s * x, WR + Math.sin(a) * AR, zc - Math.cos(a) * AR])); } return P; };
      sheet(hv, arc(ZR, aR, [0.64, 0.77, 0.895]), () => WD, (p) => [0, WR - p[1], ZR - p[2]], null, [0.01, inC]);
      { const P = []; for (let k = 0; k <= 10; k++) { const a = aR + (Math.PI - 2 * aR) * k / 10, z = ZR - Math.cos(a) * AR; P.push([[s * 0.64, 0.645, z], [s * 0.64, WR + Math.sin(a) * AR, z]]); } sheet(hv, P, inC, () => [-s, 0, 0], null, [0.008, () => WD]); }
      const aF = Math.asin((0.6 - WR) / AR);
      sheet(hv, arc(ZF, aF, [0.44, 0.7, 0.955]), () => WD, (p) => [0, WR - p[1], ZF - p[2]]);
      bx(hv, s * 0.44, 0.86, ZF, 0.012, 0.52, 1.12, WD);   // 엔진룸 옆벽
    }
    // ---------- 앞 펜더 (따로 붙인 넓은 날개 · 앞이 둥글게 내려감) ----------
    const wTop = (z) => (z <= 1.76 ? 1.12 : 0.7 + 0.42 * Math.sqrt(Math.max(0, 1 - ((z - 1.76) / 0.275) ** 2)));
    const wBot = (z) => Math.max(z > ZF ? 0.66 : 0.6, archY(z, ZF));
    const wz = []; for (let z = 0.975; z < 1.7; z += 0.125) wz.push(z); for (let k = 0; k <= 6; k++) wz.push(1.76 + 0.27 * Math.sin(k / 6 * Math.PI / 2));
    for (const s of [1, -1]) {
      const sec = (z) => { const yt = wTop(z), yb = Math.min(wBot(z), yt - 0.012), yA = Math.max(yb, yt - 0.05); return [[0.622, yt - 0.003], [0.72, yt + 0.004], [0.9, yt + 0.001], [0.951, yt - 0.02], [0.965, yA], [0.964, Math.min(yA, yb + 0.006)], [0.94, yb - 0.003]].map(([x, y]) => [s * x, y, z]); };
      sheet(hv, wz.map(sec), (p) => pw(p[0], p[1], p[2], Math.abs(p[0]) > 0.945 && p[1] > 1.06 ? 0.4 : 0), () => [s, 1, 0]);
      bx(hv, s * 0.794, (wBot(0.975) + 1.12) / 2, 0.977, 0.344, 1.12 - wBot(0.975), 0.006, pw(s * 0.9, 1.0, 0.97));   // 뒤 끝 막음
      bx(hv, s * 0.794, 0.68, 2.027, 0.344, 0.04, 0.006, pw(s * 0.9, 0.68, 2.03, 0.3));                            // 앞 끝
      bx(hv, s * 0.79, 0.658, 1.885, 0.35, 0.006, 0.29, WD);                                                       // 앞쪽 아랫면
      // 보닛 옆 · 펜더 사이 안쪽 벽 (펜더가 앞으로 내려가며 생기는 틈을 막음)
      sheet(hv, [1.7, 1.78, 1.85, 1.91, 1.95, 1.99].map((z) => [[s * 0.621, wTop(z) - 0.01, z], [s * 0.621, 1.2, z]]), (p) => pw(p[0], p[1], p[2]), () => [s, 0, 0]);
      // 펜더 위 차폭등 (앞을 봄)
      const sx = s * 0.86, sz = 1.64; cyl(hv, 0.03, 0.03, 0.028, 6, mtx(sx, 1.133, sz), 0x30362a); cyl(hv, 0.026, 0.026, 0.07, 8, mtx(sx, 1.172, sz, Math.PI / 2, 0, 0), 0x3a4129);
      lp.add(new THREE.CircleGeometry(0.02, 10), mtx(sx, 1.172, sz + 0.0355), 0);
    }
    // ---------- 카울 (앞유리 아래) · 카울 옆 ----------
    bx(hv, 0, 1.24, 1.008, 1.8, 0.03, 0.076, pw(0, 1.24, 1.0, 0.1));
    for (const s of [1, -1]) bx(hv, s * (BX - 0.015), 1.177, 1.008, 0.03, 0.155, 0.076, pw(s * BX, 1.18, 1.0, 0.15));
    // ---------- 보닛: 살짝 둥근 윗면 · 앞이 말려 내려감 · 경첩 · 옆 걸쇠 · 스텐실 번호 ----------
    {
      const H = [[0.622, 1.115], [0.622, 1.205], [0.614, 1.236], [0.588, 1.251], [0.36, 1.259], [0, 1.263]], hs = [...H.map(([x, y]) => [-x, y]), ...H.slice(0, -1).reverse()];
      const hz = [1.045, 1.2, 1.38, 1.56, 1.74, 1.88, 1.94, 1.975, 2.0];
      sheet(hv, hz.map((z) => { const k = clamp((z - 1.93) / 0.07, 0, 1), dr = 0.05 * k * k; return hs.map(([x, y]) => [x, y - dr * sstep(1.2, 1.25, y), z]); }), (p) => pw(p[0], p[1], p[2], p[2] > 1.975 ? 0.4 : Math.abs(p[0]) > 0.6 && p[1] > 1.2 ? 0.25 : 0), () => [0, 1, 0]);
      for (const s of [1, -1]) {
        rod(hv, [s * 0.34, 1.268, 1.056], [s * 0.5, 1.268, 1.056], 0.011, 0x3a3f2c, 4);
        for (const z of [1.3, 1.83]) { bx(hv, s * 0.629, 1.17, z, 0.012, 0.056, 0.036, 0x30342a); bx(hv, s * 0.637, 1.175, z + 0.01, 0.008, 0.05, 0.01, 0x262722, -0.4, 0, 0); }
        stencil(hv, '07-41', 0.05, [s * 0.623, 1.162, 1.44], [0, 0, -s], [0, 1, 0], [s, 0, 0], 0xd9d6c8);
      }
    }
    // ---------- 앞판: 그릴(가운데 갈비 + 가로 루버 일곱 줄 · 테) · 전조등 · 방향지시등 ----------
    {
      const P = []; for (let i = 0; i <= 4; i++) { const x = -0.622 + 1.244 * i / 4, row = []; for (let j = 0; j <= 3; j++) row.push([x, 0.62 + 0.595 * j / 3, FZ]); P.push(row); }
      sheet(hv, P, pc, () => [0, 0, 1]);
      bx(hv, 0, 0.93, FZ + 0.008, 0.07, 0.43, 0.016, pw(0, 0.93, FZ, 0.25));
      for (const c of [1, -1]) for (let r = 0; r < 7; r++) { const y = 0.76 + r * 0.056; hv.add(new THREE.PlaneGeometry(0.27, 0.026), mtx(c * 0.19, y, FZ + 0.002), 0x0c0d0b); hv.add(new THREE.PlaneGeometry(0.28, 0.034), mtx(c * 0.19, y + 0.012, FZ + 0.014, -1.0, 0, 0), pw(c * 0.19, y, FZ, 0.2)); }
      for (const [x, y, w, h] of [[0, 1.152, 0.72, 0.02], [0, 0.712, 0.72, 0.02], [0.35, 0.932, 0.02, 0.46], [-0.35, 0.932, 0.02, 0.46]]) bx(hv, x, y, FZ + 0.006, w, h, 0.012, pw(x, y, FZ, 0.3));
      for (const s of [1, -1]) {
        const x = s * 0.48, y = 0.995;
        cyl(hv, 0.118, 0.118, 0.05, 14, mtx(x, y, FZ + 0.018, Math.PI / 2, 0, 0), 0x2b2e24, true);
        mt.add(new THREE.TorusGeometry(0.108, 0.012, 3, 16), mtx(x, y, FZ + 0.043), 0xc8ccce);
        lp.add(new THREE.CircleGeometry(0.097, 16), mtx(x, y, FZ + 0.034), 0);
        gl.add(new THREE.SphereGeometry(0.124, 14, 2, 0, TAU, 0, 0.9).rotateX(Math.PI / 2), mtx(x, y, FZ, 0, 0, 0, 1, 1, 0.5), 0xeef4f4);
        cyl(hv, 0.036, 0.036, 0.016, 10, mtx(x, 0.795, FZ + 0.008, Math.PI / 2, 0, 0), 0x2b2e24); cyl(hv, 0.03, 0.027, 0.026, 10, mtx(x, 0.795, FZ + 0.022, Math.PI / 2, 0, 0), 0xc98a2e);
      }
    }
    // ---------- 앞 범퍼 (ㄷ자 강철) · 받침 · 견인 고리 · 번호판 ----------
    {
      const y0 = 0.485, y1 = 0.625, z0 = 2.045, z1 = 2.125;
      bx(hv, 0, (y0 + y1) / 2, z1 - 0.006, 1.94, y1 - y0, 0.012, bp(0, 0.12));
      bx(hv, 0, y1 - 0.005, (z0 + z1) / 2, 1.94, 0.01, z1 - z0, bp(0.5, 0.3)); bx(hv, 0, y0 + 0.005, (z0 + z1) / 2, 1.94, 0.01, z1 - z0, bp(0));
      for (const s of [1, -1]) {
        bx(hv, s * 0.965, (y0 + y1) / 2, (z0 + z1) / 2 - 0.01, 0.012, y1 - y0, 0.09, bp(s, 0.3), 0, s * 0.5, 0);
        bx(hv, s * 0.4, 0.56, 2.02, 0.07, 0.09, 0.06, FRC);
        bx(hv, s * 0.52, 0.47, 2.1, 0.05, 0.05, 0.07, 0x34362e); hv.add(new THREE.TorusGeometry(0.04, 0.013, 4, 7, Math.PI * 1.2), mtx(s * 0.52, 0.47, 2.15, 0, Math.PI / 2, -Math.PI * 0.6), 0x34362e);
      }
      bx(hv, 0, 0.555, z1 + 0.003, 0.46, 0.1, 0.004, 0x141513); stencil(hv, 'LDR 07-41', 0.05, [0, 0.555, z1 + 0.005], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0xd8d6cc);
    }
    // ---------- 앞유리: 틀(기둥 · 위아래 막대) · 유리 · 접이 경첩 · 고정 쇠 · 위에 매달린 와이퍼 둘 ----------
    const WL = Math.hypot(0.128, 0.598), uy = 0.598 / WL, uz = -0.128 / WL, wrx = Math.atan2(uz, uy);
    const wp = (x, t, d = 0) => [x, 1.262 + uy * t - uz * d, 1.0 + uz * t + uy * d];
    {
      const fc = (x, t) => { const p = wp(x, t); return pw(p[0], p[1], p[2], 0.25); };
      for (const s of [1, -1]) bx(hv, ...wp(s * 0.866, WL / 2), 0.05, WL + 0.03, 0.046, fc(s * 0.866, WL / 2), wrx);
      bx(hv, ...wp(0, 0.026), 1.782, 0.052, 0.05, fc(0, 0), wrx); bx(hv, ...wp(0, WL - 0.022), 1.782, 0.044, 0.05, fc(0, WL), wrx);
      bx(gl, ...wp(0, WL / 2 + 0.002), 1.69, WL - 0.08, 0.006, GLC, wrx);
      for (const s of [1, -1]) { const h = wp(0, 0, -0.03); rod(hv, [s * 0.78, h[1], h[2]], [s * 0.9, h[1], h[2]], 0.016, 0x34382a, 6); bx(hv, ...wp(s * 0.897, 0.3, 0), 0.02, 0.07, 0.03, 0x34382a, wrx); }
      for (const x0 of [0.4, -0.28]) {
        rod(hv, wp(x0, WL - 0.04, 0.035), wp(x0 - 0.06, WL - 0.43, 0.03), 0.006, 0x1c1d1a, 4); rod(hv, wp(x0 - 0.018, WL - 0.1, 0.018), wp(x0 - 0.066, WL - 0.47, 0.016), 0.008, 0x111210, 4);
        cyl(hv, 0.018, 0.018, 0.03, 6, mtx(...wp(x0, WL - 0.035, 0.03), wrx + Math.PI / 2, 0, 0), 0x2a2c26); bx(hv, ...wp(x0, WL - 0.04, -0.05), 0.07, 0.05, 0.05, 0x2a2c26, wrx);
      }
    }
    // ---------- 문 창틀 · 미닫이 창 · B 기둥 · 거울 ----------
    for (const s of [1, -1]) {
      const X = s * 0.888, frC = (z) => pw(s * BX, 1.5, z, 0.25), fr = (q) => { for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; rod(hv, [X, a[1], a[0]], [X, b[1], b[0]], 0.0145, frC(a[0]), 4); } };
      const F = [[0.065, 1.262], [0.065, 1.822], [0.83, 1.822], [0.945, 1.272]], R = [[-0.82, 1.262], [-0.82, 1.822], [0.02, 1.822], [0.02, 1.262]];
      fr(F); fr(R); rod(hv, [X, 1.262, 0.5], [X, 1.822, 0.5], 0.01, frC(0.5), 4); rod(hv, [X, 1.262, -0.4], [X, 1.822, -0.4], 0.01, frC(-0.4), 4);
      pane(gl, F, X, GLC); pane(gl, R, X, GLC);
      rod(hv, [s * 0.886, 1.24, 0.042], [s * 0.886, 1.87, 0.042], 0.02, frC(0.04), 5);
      const a = wp(s * 0.89, 0.24, -0.005), c = [s * 1.05, a[1] + 0.2, a[2] - 0.025];
      MK.sweep(hv, [[s * 0.888, a[1], a[2]], [s * 0.97, a[1] + 0.01, a[2] + 0.005], [s * 1.04, a[1] + 0.07, a[2] - 0.01], [s * 1.05, a[1] + 0.15, a[2] - 0.02]], 0.008, 0x2c2e27, 4);
      cyl(hv, 0.07, 0.066, 0.03, 10, mtx(c[0], c[1], c[2], Math.PI / 2, 0, 0), 0x384028);
      const mg = new THREE.CircleGeometry(0.061, 10); mg.rotateY(Math.PI); mt.add(mg, mtx(c[0], c[1], c[2] - 0.016), 0xd6dce0);
    }
    // ---------- 캔버스 덮개: 활대 사이가 처진 천 · 문 위는 창틀 · 옆 투명 창 · 안쪽 면 ----------
    const SEC = [[0.882, 1.215], [0.882, 1.38], [0.882, 1.7], [0.882, 1.84], [0.868, 1.902], [0.83, 1.942], [0.74, 1.962], [0.45, 1.971], [0, 1.975]];
    const SC = [...SEC, ...SEC.slice(0, -1).reverse().map(([x, y]) => [-x, y])];   // 17 점 · 칸 j 0~2 / 13~15 = 옆면 (1 · 14 = 옆 창 높이)
    const secY = (x) => { x = Math.abs(x); for (let k = SEC.length - 1; k > 3; k--) { const [x0, y0] = SEC[k], [x1, y1] = SEC[k - 1]; if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return SEC[3][1]; };
    const BOW = [0.875, 0.042, -0.85, -1.45, ZB];
    const cz = [0.875, 0.7, 0.5, 0.3, 0.15, 0.042, -0.2, -0.42, -0.64, -0.85, -1.09, -1.27, -1.45, -1.62, -1.792, -1.92, ZB];
    const sagAt = (z) => { for (let b = 0; b < 4; b++) { const a = BOW[b], c = BOW[b + 1]; if (z <= a && z >= c) return Math.pow(Math.sin(Math.PI * (a - z) / (a - c)), 1.4); } return 0; };
    const hkY = (y, z) => (y > 1.84 ? 1.84 + (y - 1.84) * (1 - 0.55 * sstep(0.68, 0.875, z)) : y);   // 앞유리 위에서 눌린 앞 끝
    const cvP = (x, y, z) => {
      const sg = sagAt(z), wr = sstep(1.84, 1.95, y), ws = (1 - wr) * sstep(1.22, 1.5, y), wv = (vn(x * 6 + 2, y * 6, z * 6) - 0.5) * 0.006;
      return [x - Math.sign(x) * (0.008 * sg - wv) * ws, hkY(y - 0.02 * sg * wr + wv * wr, z), z];
    };
    {
      const side = (j) => j <= 2 || j >= 13, win = (j) => j === 1 || j === 14;
      sheet(hv, cz.map((z) => SC.map(([x, y]) => cvP(x, y, z))), cvc, () => [0, 1, 0], (i, j) => (side(j) && i <= 8) || (win(j) && i >= 10 && i <= 13));
      // 안쪽 면: 활대 · 창 경계에서만 꺾이는 성긴 껍데기 (안을 봄 · 어둡게)
      const zi = [0.875, 0.042, -0.85, -1.09, -1.45, -1.792, ZB];
      sheet(hv, zi.map((z) => SC.map(([x, y]) => { const w = sstep(1.84, 1.95, y); return [x - Math.sign(x) * 0.012 * (1 - w), hkY(y - 0.024 * w, z), z]; })), cvIn, () => [0, -1, 0], (i, j) => (side(j) && i <= 1) || (win(j) && (i === 3 || i === 4)));
      for (const s of [1, -1]) {
        pane(gl, [[-1.09, 1.38], [-1.09, 1.7], [-1.792, 1.7], [-1.792, 1.38]], s * 0.878, GLC);
        for (const [y, z, h, l] of [[1.38, -1.441, 0.022, 0.72], [1.7, -1.441, 0.022, 0.72], [1.54, -1.09, 0.34, 0.022], [1.54, -1.792, 0.34, 0.022]]) bx(hv, s * 0.884, y, z, 0.006, h, l, 0x5a553f);   // 창 둘레 박음질 테
        for (const z of [-0.98, -1.45, -1.92]) { bx(hv, s * 0.9, 1.262, z, 0.006, 0.15, 0.03, STR, 0, 0, s * 0.2); bx(mt, s * 0.912, 1.188, z, 0.008, 0.022, 0.038, 0x8d8d80); }   // 아래 고정 띠 · 고리
      }
      // 뒤 천: 가운데 창(투명) + 말아 올린 덮개 · 띠 둘 · 버클
      const RX = [0.882, 0.87, 0.835, 0.75, 0.56, 0.28, 0, -0.28, -0.56, -0.75, -0.835, -0.87, -0.882], RY = [1.215, 1.33, 1.44, 1.6, 1.76];
      const RP = RX.map((x) => [...RY.map((ry) => cvP(x, ry, ZB)), cvP(x, secY(x), ZB)].map((p) => [p[0], p[1], ZB - 0.004 - 0.008 * sstep(1.25, 1.55, p[1]) * (1 - Math.abs(p[0]) / 0.9)]));
      sheet(hv, RP, cvc, () => [0, 0, -1], (i, j) => i >= 4 && i <= 7 && (j === 2 || j === 3), [0.012, cvIn]);
      bx(gl, 0, 1.6, ZB - 0.004, 1.12, 0.32, 0.004, GLC);
      for (const [y, h] of [[1.44, 0.022], [1.76, 0.022]]) bx(hv, 0, y, ZB - 0.01, 1.14, h, 0.006, 0x5a553f);
      for (const x of [0.56, -0.56]) bx(hv, x, 1.6, ZB - 0.01, 0.022, 0.34, 0.006, 0x5a553f);
      rod(hv, [-0.6, 1.805, ZB - 0.05], [0.6, 1.805, ZB - 0.05], 0.042, 0x6b654c, 8);
      for (const x of [0.36, -0.36]) { bx(hv, x, 1.84, ZB - 0.093, 0.036, 0.16, 0.005, STR); bx(hv, x, 1.905, ZB - 0.05, 0.036, 0.006, 0.085, STR); bx(mt, x, 1.785, ZB - 0.097, 0.044, 0.028, 0.006, 0x9c9c8e); }
      MK.sweep(hv, SC.map(([x, y]) => cvP(x, y, ZB + 0.004)), 0.011, 0x5f5a45, 3);   // 뒤 가장자리 박음질 테
      MK.sweep(hv, SC.slice(3, 14).map(([x, y]) => cvP(x, y, 0.872)), 0.012, 0x5f5a45, 3);   // 앞 가장자리 (앞유리 위)
      for (const z of [0.042, -0.85, -1.45]) MK.sweep(hv, [0, 3, 5, 6, 8, 10, 11, 13, 16].map((k) => { const [x, y] = SC[k], p = cvP(x, y, z), w = sstep(1.84, 1.95, y); return [p[0] - Math.sign(x) * 0.022 * (1 - w), p[1] - 0.022 * w, z]; }), 0.015, 0x3b3e31, 3);   // 활대 (안)
    }
    // ---------- 뒤판 · 뒷문(틈 · 경첩 · 손잡이) · 미등 · 범퍼 끝 · 견인 갈고리 · 번호판 ----------
    {
      const P = []; for (let i = 0; i <= 6; i++) { const x = -BX + 2 * BX * i / 6, row = []; for (let j = 0; j <= 3; j++) row.push([x, 0.6 + (YT - 0.6) * j / 3, ZB]); P.push(row); }
      sheet(hv, P, pc, () => [0, 0, -1]); hv.add(new THREE.PlaneGeometry(2 * BX - 0.06, YT - 0.645), mtx(0, (YT + 0.645) / 2, ZB + 0.03), inC([0, 1, ZB]));
      rod(hv, [-BX, YT + 0.008, ZB + 0.012], [BX, YT + 0.008, ZB + 0.012], 0.02, pw(0, YT, ZB, 0.35), 6);
      for (const s of [1, -1]) rod(hv, [s * (BX - 0.008), 0.6, ZB + 0.008], [s * (BX - 0.008), YT + 0.005, ZB + 0.008], 0.016, pw(s * BX, 0.9, ZB, 0.5), 6);
      for (const x of [0.52, -0.52]) bx(hv, x, 0.94, ZB - 0.002, 0.01, 0.6, 0.004, DK);
      bx(hv, 0, 0.645, ZB - 0.002, 1.05, 0.01, 0.004, DK);
      for (const y of [0.78, 1.12]) { cyl(hv, 0.015, 0.015, 0.08, 6, mtx(0.535, y, ZB - 0.014), 0x3a3e2e); bx(hv, 0.47, y, ZB - 0.006, 0.11, 0.045, 0.008, pw(0.47, y, ZB, 0.35)); }
      bx(hv, -0.3, 1.19, ZB - 0.01, 0.04, 0.055, 0.02, 0x2a2b26); rod(hv, [-0.3, 1.19, ZB - 0.022], [-0.23, 1.19, ZB - 0.022], 0.008, 0x2a2b26, 5);
      for (const s of [1, -1]) {
        const x = s * 0.8; bx(hv, x, 0.86, ZB - 0.018, 0.11, 0.19, 0.036, 0x272824); bx(tl, x, 0.91, ZB - 0.037, 0.085, 0.065, 0.004, 0); bx(hv, x, 0.835, ZB - 0.037, 0.085, 0.05, 0.004, 0xc4772a);
        cyl(hv, 0.022, 0.022, 0.008, 8, mtx(x, 0.785, ZB - 0.038, Math.PI / 2, 0, 0), 0x6e1210);
        const e = bp(s * 0.75, 0.12); bx(hv, s * 0.75, 0.555, ZB - 0.095, 0.38, 0.13, 0.012, e); bx(hv, s * 0.75, 0.615, ZB - 0.05, 0.38, 0.01, 0.09, bp(s * 0.7, 0.3)); bx(hv, s * 0.75, 0.495, ZB - 0.05, 0.38, 0.01, 0.09, e); bx(hv, s * 0.56, 0.555, ZB - 0.05, 0.012, 0.13, 0.09, e);
      }
      bx(hv, 0, 0.6, ZB + 0.02, 0.86, 0.08, 0.05, FRC); bx(hv, 0, 0.555, ZB - 0.03, 0.18, 0.1, 0.06, FRC); bx(hv, 0, 0.53, ZB - 0.085, 0.08, 0.06, 0.06, 0x2e2f29);
      hv.add(new THREE.TorusGeometry(0.04, 0.014, 4, 8, Math.PI * 1.3), mtx(0, 0.53, ZB - 0.13, 0, Math.PI / 2, Math.PI * 0.85), 0x2e2f29);
      bx(hv, 0.75, 0.555, ZB - 0.103, 0.3, 0.085, 0.004, 0x141513); stencil(hv, '07-41', 0.045, [0.75, 0.555, ZB - 0.105], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0xd8d6cc);
    }
    // ---------- 스페어 바퀴 (뒷문 왼쪽) · 받침 ----------
    const SP = [0.22, 1.05, ZB - 0.17];
    xf(hv, mtx(SP[0], SP[1], SP[2], 0, Math.PI / 2, 0), (t) => { tyreVB(t, 12, 12); rimVB(t, 10, false, false); });
    bx(hv, SP[0], SP[1], ZB - 0.04, 0.16, 0.16, 0.05, 0x2a2c24);
    // ---------- 제리캔 (뒤 오른쪽 받침) ----------
    {
      const c = [-0.48, 0.91, ZB - 0.1], jw = 0.3, jh = 0.44, jd = 0.15, J2 = mixC(JC, 0x232619, 0.35);
      bx(hv, ...c, jw, jh, jd, pw(c[0], c[1], c[2] - 0.2, 0.15)); bx(hv, ...c, jw + 0.012, jh + 0.012, 0.012, mixC(JC, 0x8a8a70, 0.2));
      for (const q of [1, -1]) bx(hv, c[0], c[1] - 0.015, c[2] - jd / 2 - 0.004, 0.022, 0.4, 0.008, mixC(JC, 0x8a8a70, 0.12), 0, 0, q * 0.6);
      for (const dx of [-0.09, 0, 0.09]) { bx(hv, c[0] + dx, c[1] + jh / 2 + 0.035, c[2], 0.014, 0.012, 0.11, J2); for (const dz of [-0.05, 0.05]) bx(hv, c[0] + dx, c[1] + jh / 2 + 0.017, c[2] + dz, 0.012, 0.035, 0.01, J2); }
      cyl(hv, 0.024, 0.024, 0.05, 8, mtx(c[0] - 0.115, c[1] + jh / 2 + 0.02, c[2]), J2); bx(hv, c[0] - 0.115, c[1] + jh / 2 + 0.048, c[2], 0.05, 0.014, 0.05, J2);
      bx(hv, c[0], c[1] - jh / 2 - 0.008, c[2] + 0.01, jw + 0.04, 0.012, jd + 0.03, FRC);
      for (const q of [1, -1]) bx(hv, c[0] + q * (jw / 2 + 0.014), c[1] - 0.05, c[2] + 0.04, 0.012, jh * 0.6, 0.06, FRC);
      bx(hv, c[0], c[1] + 0.07, c[2] - jd / 2 - 0.006, jw + 0.03, 0.035, 0.006, 0x3e3c2c); bx(mt, c[0] + jw / 2 + 0.008, c[1] + 0.07, c[2] - jd / 2 - 0.01, 0.03, 0.04, 0.012, 0x8d8d80);
    }
    // ---------- 연료 주입구 (왼쪽 뒤) · 삽 (오른쪽) · 안테나 (오른쪽 뒤) ----------
    { const x = BX, y = 0.93, z = -1.9; cyl(hv, 0.066, 0.066, 0.006, 10, mtx(x + 0.002, y, z, 0, 0, -Math.PI / 2), 0x23241d); cyl(hv, 0.05, 0.047, 0.026, 10, mtx(x + 0.014, y, z, 0, 0, -Math.PI / 2), pw(x, y, z, 0.45)); bx(hv, x + 0.03, y, z, 0.012, 0.012, 0.07, 0x2e2f27); bx(hv, x + 0.012, y + 0.058, z, 0.012, 0.03, 0.022, 0x30322a); }
    {
      const X = -0.927, y = 1.155, WD2 = 0x4e3b28;
      rod(hv, [X, y, -1.1], [X, y, -1.7], 0.016, WD2, 5);
      MK.sweep(hv, [[X, y, -1.7], [X, y + 0.045, -1.73], [X, y + 0.045, -1.82], [X, y, -1.85], [X, y - 0.045, -1.82], [X, y - 0.045, -1.73], [X, y, -1.7]], 0.011, WD2, 4);
      rod(hv, [X, y, -1.1], [X, y, -1.05], 0.02, 0x4b4f42, 6);
      MK.slab(hv, [[-1.06, y + 0.085], [-0.95, y + 0.09], [-0.87, y], [-0.95, y - 0.09], [-1.06, y - 0.085]], () => 0.93, 0.005, 0x5b5f51, 'x', -1);
      for (const z of [-1.25, -1.6]) bx(hv, X + 0.008, y, z, 0.034, 0.05, 0.03, 0x2b2c25);
    }
    { bx(hv, -0.912, 1.12, -1.975, 0.026, 0.09, 0.07, 0x2a2b25); cyl(hv, 0.03, 0.024, 0.1, 8, mtx(-0.945, 1.19, -1.975), 0x23241f); cyl(hv, 0.015, 0.015, 0.08, 6, mtx(-0.945, 1.28, -1.975), 0x3a3b36);
      tube(hv, [-0.945, 1.24, -1.975], [-0.945, 2.3, -2.0], 0.007, 0x151514, 4, 0.005); tube(hv, [-0.945, 2.3, -2.0], [-0.94, 2.92, -2.1], 0.005, 0x151514, 4, 0.003); }
    // ---------- 실내: 바닥 · 앞 칸막이 · 가운데 턱 · 대시보드 · 계기 · 핸들 · 페달 · 레버 · 좌석 · 무전기 ----------
    const flC = (p) => mixC(wear(OD, p[0], 0.95, p[2]), 0x3a3528, 0.35 + 0.3 * vn(p[0] * 4, 0, p[2] * 4));
    { const P = []; for (let i = 0; i <= 6; i++) { const z = ZB + 0.02 + (0.98 - ZB - 0.02) * i / 6, row = []; for (let j = 0; j <= 4; j++) row.push([-0.88 + 1.76 * j / 4, 0.645, z]); P.push(row); } sheet(hv, P, flC, () => [0, 1, 0]); }
    bx(hv, 0, 0.94, 0.985, 1.76, 0.6, 0.02, inC([0, 1, 1])); bx(hv, 0, 0.705, 0.3, 0.26, 0.12, 1.36, flC([0, 0.7, 0.3]));
    bx(hv, 0, 1.232, 0.905, 1.76, 0.03, 0.17, pw(0, 1.23, 0.9, 0.1)); bx(hv, 0, 1.12, 0.815, 1.76, 0.2, 0.02, inC([0, 1.1, 0.8])); bx(hv, 0.42, 1.115, 0.8, 0.36, 0.17, 0.02, 0x2f3424);
    const gauge = (x, y, r) => { const z = 0.789, f = new THREE.CircleGeometry(r, 12); f.rotateY(Math.PI); hv.add(f, mtx(x, y, z), 0x111210); const rg = new THREE.RingGeometry(r, r + 0.008, 12); rg.rotateY(Math.PI); mt.add(rg, mtx(x, y, z - 0.001), 0xbfc3c4); bx(hv, x - r * 0.3, y + r * 0.15, z - 0.002, r * 0.75, 0.004, 0.002, 0xe8e4d0, 0, 0, -0.5); };
    gauge(0.42, 1.12, 0.052); for (const [x, y] of [[0.29, 1.16], [0.29, 1.075], [0.55, 1.16], [0.55, 1.075]]) gauge(x, y, 0.026);
    for (let k = 0; k < 4; k++) cyl(mt, 0.006, 0.004, 0.03, 4, mtx(0.02 + k * 0.05, 1.07, 0.795, -Math.PI / 2 + 0.3, 0, 0), 0xb8bcbc);
    for (const x of [-0.08, -0.14]) cyl(hv, 0.016, 0.016, 0.02, 6, mtx(x, 1.12, 0.8, Math.PI / 2, 0, 0), 0x1a1b18);
    MK.sweep(hv, [[-0.66, 1.21, 0.81], [-0.62, 1.185, 0.745], [-0.26, 1.185, 0.745], [-0.22, 1.21, 0.81]], 0.012, 0x1d1e1a, 5);   // 동승석 손잡이
    bx(hv, -0.42, 1.08, 0.803, 0.3, 0.11, 0.006, mixC(OD, 0x2c3122, 0.15)); cyl(mt, 0.01, 0.01, 0.01, 6, mtx(-0.42, 1.12, 0.799, Math.PI / 2, 0, 0), 0xb0b4b0);   // 사물함
    {   // 핸들: 04_motion.js WHEEL.uaz 고리를 그대로 읽음 (손이 이 고리를 잡음 — 값이 바뀌어도 따라감) — 세 갈래 살 · 허브 · 기둥
      //  기둥은 고리 면에 수직으로 대시까지 (고리 앞면이 아래를 볼 때) · 아니면 대시 아래 고정점으로 비스듬히
      const [cx, cy, cz, th, rr] = WHEEL.uaz, Rm = new THREE.Matrix4().makeRotationX(th), at = (x, y, z) => new V3(x, y, z).applyMatrix4(Rm).add(new V3(cx, cy, cz)).toArray();
      const ny = -Math.sin(th), nz = Math.cos(th), E = ny < -0.15 && nz > 0.3 ? [cx, cy + ny * (0.83 - cz) / nz, 0.83] : [cx, 0.99, 0.84], H = at(0, 0, 0.02);
      hv.add(new THREE.TorusGeometry(rr, 0.0135, 4, 18), mtx(cx, cy, cz, th, 0, 0), 0x171816);
      for (const a of [0, Math.PI, -Math.PI / 2]) rod(hv, at(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0.004), at(Math.cos(a) * (rr - 0.008), Math.sin(a) * (rr - 0.008), 0), 0.009, 0x22231f, 4);
      cyl(hv, 0.04, 0.034, 0.045, 8, mtx(cx, cy, cz, th + Math.PI / 2, 0, 0), 0x1c1d1a);
      rod(hv, H, E, 0.021, 0x1f201c, 6); rod(hv, H.map((h, k) => h + (E[k] - h) * 0.62), E, 0.034, 0x262822, 6);
    }
    for (const [x, z] of [[0.3, 0.7], [0.44, 0.7], [0.56, 0.69]]) { bx(hv, x, 0.71, z, 0.06, 0.07, 0.012, 0x1b1c19, -0.5, 0, 0); rod(hv, [x, 0.74, z + 0.01], [x, 0.95, z + 0.12], 0.008, 0x22231f, 4); }
    const knob = (p, r) => hv.add(new THREE.DodecahedronGeometry(r, 0), mtx(p[0], p[1], p[2]), 0x161613);
    rod(hv, [0.06, 0.765, 0.46], [0.1, 1.08, 0.34], 0.009, 0x2a2b27, 4); knob([0.1, 1.08, 0.34], 0.024); cyl(hv, 0.05, 0.022, 0.06, 6, mtx(0.06, 0.79, 0.46), 0x151613);
    rod(hv, [0.13, 0.765, 0.3], [0.17, 0.98, 0.22], 0.008, 0x2a2b27, 4); knob([0.17, 0.98, 0.22], 0.019);
    rod(hv, [0.07, 0.765, 0.24], [0.11, 0.97, 0.17], 0.008, 0x2a2b27, 4); knob([0.11, 0.97, 0.17], 0.019);
    const seatC = (p) => mixC(SEATC, 0x5c5b48, 0.4 * sstep(0.55, 0.95, vn(p[0] * 7 + 3, p[1] * 7, p[2] * 7)));
    const cushion = (cx, z0, z1, hw) => MK.loftZ(hv, [[z0, 0.836, hw - 0.03, 0.025, 0.03, 3, cx], [z0 - 0.035, 0.85, hw - 0.005, 0.05, 0.055, 3.5, cx], [(z0 + z1) / 2, 0.848, hw, 0.055, 0.06, 4, cx], [z1 + 0.05, 0.842, hw, 0.052, 0.06, 4, cx], [z1, 0.835, hw - 0.02, 0.035, 0.045, 3, cx]], seatC, 8);
    const back = (cx, cy, cz, hw, h, tilt) => xf(hv, mtx(cx, cy, cz, -Math.PI / 2 - tilt, 0, 0), (t) => MK.loftZ(t, [[0, 0, hw - 0.01, 0.04, 0.035, 3], [0.04, 0, hw, 0.045, 0.045, 4], [h - 0.06, 0, hw, 0.045, 0.045, 4], [h, 0, hw - 0.03, 0.03, 0.03, 3]], seatC, 8));
    for (const s of [1, -1]) {
      cushion(s * 0.42, 0.2, -0.22, 0.225); back(s * 0.42, 0.86, -0.2, 0.22, 0.52, 0.16);
      for (const [dx, z] of [[-0.17, 0.15], [0.17, 0.15], [-0.17, -0.18], [0.17, -0.18]]) bx(hv, s * 0.42 + dx, 0.72, z, 0.025, 0.15, 0.025, 0x23241f);
      bx(hv, s * 0.42, 0.785, -0.015, 0.4, 0.02, 0.4, 0x23241f);
    }
    cushion(0, -0.78, -1.18, 0.6); back(0, 0.86, -1.13, 0.6, 0.5, 0.2); bx(hv, 0, 0.72, -0.8, 1.2, 0.15, 0.02, inC([0, 0.8, -0.8]));
    {   // 무전기 (뒤 짐칸 · 앞을 봄) + 안테나 줄
      const c = [-0.42, 0.82, -1.62]; bx(hv, ...c, 0.34, 0.34, 0.3, 0x3e4630); bx(hv, c[0], c[1], c[2] + 0.152, 0.3, 0.3, 0.006, 0x2a3022);
      for (const [dx, dy, r] of [[0.08, 0.08, 0.022], [-0.07, 0.08, 0.022], [0.0, -0.05, 0.03]]) cyl(hv, r, r, 0.025, 6, mtx(c[0] + dx, c[1] + dy, c[2] + 0.165, Math.PI / 2, 0, 0), 0x151612);
      for (const dx of [-0.13, 0.13]) rod(hv, [c[0] + dx, c[1] + 0.13, c[2] + 0.15], [c[0] + dx, c[1] + 0.13, c[2] + 0.19], 0.008, 0x55574c, 4);
      MK.sweep(hv, [[c[0], c[1] + 0.17, c[2] - 0.1], [-0.7, 1.1, -1.85], [-0.88, 1.15, -1.96]], 0.007, 0x151614, 4);
    }
    // ---------- 아래: 사다리 프레임 · 차축 · 차동기 · 너클 · 판 스프링 · 완충기 · 추진축 · 변속기 · 배기 · 연료통 · 조향 막대 ----------
    {
      const SPC = 0x2c2d26, SHC = 0x2a2c25;
      for (const s of [1, -1]) bx(hv, s * 0.4, 0.6, 0.0, 0.07, 0.1, 4.02, FRC);
      for (const z of [1.98, 0.72, -0.4]) bx(hv, 0, 0.59, z, 0.74, 0.07, 0.06, FRC);
      for (const [zc, dx] of [[ZF, -0.12], [ZR, -0.1]]) {
        rod(hv, [-0.62, WR, zc], [0.62, WR, zc], 0.045, AXC, 6); ball(hv, dx, WR, zc, 0.13, 0.14, 0.13, AXC, 6);
        cyl(hv, 0.1, 0.1, 0.03, 8, mtx(dx, WR, zc + Math.sign(zc) * 0.12, Math.PI / 2, 0, 0), 0x282921); rod(hv, [dx, WR + 0.01, zc - Math.sign(zc) * 0.1], [dx, WR + 0.02, zc - Math.sign(zc) * 0.2], 0.04, AXC, 6);
        for (const s of [1, -1]) {
          const x = s * 0.4;
          for (const [L, dy] of [[0.5, 0], [0.3, -0.016]]) { const pts = []; for (let k = 0; k <= 4; k++) { const u = -1 + 2 * k / 4, zr = u * L; pts.push([x, 0.528 + dy + 0.035 * (zr / 0.5) ** 2, zc + zr]); } MK.sweep(hv, pts, 0.026, SPC, 4, { ell: [0.27, 1], up: [0, 1, 0] }); }
          for (const e of [-1, 1]) bx(hv, x, 0.575, zc + e * 0.5, 0.05, 0.07, 0.03, FRC);
          bx(hv, x, 0.49, zc, 0.075, 0.15, 0.014, 0x3a3b33);
        }
      }
      for (const s of [1, -1]) {
        ball(hv, s * 0.6, WR, ZF, 0.085, 0.085, 0.085, AXC, 6); rod(hv, [s * 0.6, WR, ZR], [s * 0.67, WR, ZR], 0.075, AXC, 8);
        rod(hv, [s * 0.5, 0.47, ZF - 0.13], [s * 0.48, 0.62, ZF - 0.26], 0.026, SHC, 5); rod(hv, [s * 0.48, 0.62, ZF - 0.26], [s * 0.47, 0.76, ZF - 0.37], 0.012, 0x6d7065, 5);
        rod(hv, [s * 0.52, 0.46, ZR + 0.13], [s * 0.5, 0.56, ZR + 0.3], 0.026, SHC, 5); rod(hv, [s * 0.5, 0.56, ZR + 0.3], [s * 0.5, 0.63, ZR + 0.4], 0.012, 0x6d7065, 5);
      }
      rod(hv, [-0.03, 0.5, 0.15], [-0.12, 0.46, ZF - 0.22], 0.026, 0x34352e, 6); rod(hv, [-0.03, 0.5, -0.05], [-0.1, 0.46, ZR + 0.22], 0.026, 0x34352e, 6);
      bx(hv, 0, 0.54, 0.3, 0.26, 0.18, 0.5, 0x2c2d26); bx(hv, 0, 0.56, 1.6, 0.36, 0.14, 0.5, 0x2c2d26);
      MK.sweep(hv, [[-0.2, 0.53, 1.35], [-0.26, 0.5, 0.9], [-0.32, 0.5, 0.35], [-0.5, 0.5, 0.05]], 0.024, 0x3b3530, 4);
      rod(hv, [-0.52, 0.5, 0.05], [-0.52, 0.5, -0.5], 0.075, 0x3d3832, 8);
      MK.sweep(hv, [[-0.52, 0.5, -0.5], [-0.56, 0.56, -0.85], [-0.56, 0.56, -1.5], [-0.6, 0.5, -1.85], [-0.62, 0.49, ZB - 0.04]], 0.022, 0x3b3530, 4);
      bx(hv, 0.52, 0.54, -0.33, 0.24, 0.16, 0.6, 0x353a27);
      rod(hv, [0.44, 0.56, 1.6], [0.6, 0.5, 1.3], 0.014, 0x2e2f29, 5); rod(hv, [-0.5, 0.42, ZF - 0.16], [0.5, 0.42, ZF - 0.16], 0.015, 0x2e2f29, 5);
    }
    // ============ 멀리서 보는 간략 모양 (같은 윤곽 · 같은 색) ============
    const lb = new VB(), Lu = mixC(OD, 0x7e8261, 0.1), Ld = mixC(mixC(OD, 0x8b7f5e, 0.3), 0x2e2a20, 0.12), Lc = mixC(OD, 0x34301f, 0.22);
    lb.box(-BX, 1.0, ZB, BX, YT + 0.02, 0.97, Lu); lb.box(-BX, 0.58, ZR + AR - 0.02, BX, 1.0, ZF - AR + 0.02, Ld); lb.box(-BX, 0.6, ZB, BX, 1.0, ZR - AR, Ld);
    for (const s of [1, -1]) {
      lb.box(s * 0.62, 1.0, 0.975, s * 0.965, 1.12, 1.76, Lu); lb.box(s * 0.62, 0.66, 1.76, s * 0.965, 1.0, 2.03, Lc); lb.box(s * 0.62, 1.0, 1.76, s * 0.94, 1.1, 1.92, Lu);
      lb.box(s * 0.84, 1.26, 0.89, s * 0.89, 1.86, 1.02, Lu); lb.box(s * 0.87, 1.25, 0.02, s * 0.905, 1.86, 0.06, Lu);
      lb.box(s * 1.0, 1.62, 0.92, s * 1.12, 1.76, 0.96, 0x384028); lb.box(s * 0.56, 0.49, ZB - 0.1, s * 0.94, 0.62, ZB - 0.01, Lc);
    }
    lb.box(-0.62, 1.0, 1.0, 0.62, 1.255, 2.0, Lu); lb.box(-0.62, 0.62, 1.9, 0.62, 1.0, 1.99, Lc); lb.box(-0.33, 0.74, 1.99, 0.33, 1.12, 1.995, 0x1c1d19);
    lb.box(-0.97, 0.485, 2.04, 0.97, 0.625, 2.125, Lc); lb.box(-0.89, 1.83, 0.85, 0.89, 1.89, 0.9, Lu);
    lb.box(-0.882, 1.215, ZB, 0.882, 1.975, -0.85, CV); lb.box(-0.882, 1.84, -0.85, 0.882, 1.975, 0.875, CV);
    { const g = new THREE.CylinderGeometry(WR, WR, 0.24, 10); g.rotateX(Math.PI / 2); lb.add(g, mtx(SP[0], SP[1], SP[2]), 0x1a1a1b); const d = new THREE.CircleGeometry(0.24, 8); d.rotateY(Math.PI); lb.add(d, mtx(SP[0], SP[1], SP[2] - 0.122), RIMC); }
    lb.box(-0.63, 0.69, ZB - 0.175, -0.33, 1.13, ZB - 0.025, JC);
    lb.box(-0.88, 0.6, ZB, 0.88, 0.645, 0.98, 0x3d3f2f); lb.box(-0.86, 1.0, 0.8, 0.86, 1.25, 0.99, mixC(OD, 0x2c3122, 0.3));
    for (const s of [1, -1]) { lb.box(s * 0.2, 0.78, -0.22, s * 0.645, 0.9, 0.2, SEATC); lb.box(s * 0.2, 0.86, -0.3, s * 0.645, 1.38, -0.2, SEATC); }
    lb.box(-0.6, 0.78, -1.18, 0.6, 0.9, -0.78, SEATC); lb.box(-0.6, 0.86, -1.27, 0.6, 1.36, -1.17, SEATC);
    lb.box(-0.44, 0.5, -2.0, 0.44, 0.62, 2.0, FRC); for (const zc of [ZF, ZR]) lb.box(-0.62, 0.4, zc - 0.05, 0.62, 0.49, zc + 0.05, AXC);
    const lg = new VB(); lg.add(new THREE.BoxGeometry(1.69, WL - 0.08, 0.006), mtx(...wp(0, WL / 2), wrx), GLC);
    for (const s of [1, -1]) { lg.box(s * 0.884, 1.26, 0.065, s * 0.892, 1.82, 0.9, GLC); lg.box(s * 0.884, 1.26, -0.82, s * 0.892, 1.82, 0.02, GLC); }
    const ll = new VB(); for (const s of [1, -1]) ll.add(new THREE.CircleGeometry(0.1, 8), mtx(s * 0.48, 0.995, FZ + 0.04), 0);
    const lt = new VB(); for (const s of [1, -1]) lt.box(s * 0.76, 0.88, ZB - 0.04, s * 0.84, 0.94, ZB - 0.035, 0);
    hv.lo = lb; mt.lo = false; gl.lo = lg; lp.lo = ll; tl.lo = lt;
    const W = wheelGeo();
    return { coat: hv, chrome: mt, sglass: gl, lamp: lp, tail: tl, wheel: W.tire, rim: W.rim, rimMat: 'coat', wheels: [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]], wr: WR };
  }
  return { build, wear, sheet, stencil, tyreVB, rimVB };
})();
VehModels.addType('uaz', () => UazKit.build());
