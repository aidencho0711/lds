// ============================================================
// 05_models_vskin_titan.js — 엡실론 TITAN VANGUARD (pickup_titan · EP-V003) 새 모델 (차량 스킨 개편 · 2026-12-20)
//  · 새 픽업(05_models_veh_pickup.js)의 실제 비율 위에 지은 럭셔리 오프로드 플래그십 — 더 넓게(옆판 반폭 0.985 · 플레어 1.1) · 더 높게(차체 +6cm · 37인치 바퀴)
//  · 겉모습만: 좌석 · 핸들(04_motion.js WHEEL.pickup) · 물리 · 충돌 상자는 픽업 그대로 — 바퀴 자리 · 반지름은 예전 TITAN 그대로 [±0.9, 0.47, 1.62/−1.6] · wr 0.47
//  · 건메탈 도장(paint) · 티타늄(ti) · 구리(accent): 큰 펜더 플레어(검은 클래딩 · 티타늄 볼트) · 윈치 범퍼 · 티타늄 스키드 플레이트 · 구리 D링 · 티타늄 록 슬라이더
//    롱 트래블 서스펜션(위아래 A암 · 구리 코일오버 · 저장통 쇼크) · 비드록 휠(티타늄 링 · 구리 볼트) + 머드 터레인 타이어(어깨 블록 · 가운데 블록)
//    지붕 LED 바(여섯 칸) · 마커등 다섯 · A필러 아래 보조등 포드 · 티타늄 체이스 랙 · 두 톤 실내(차콜 + 코냑 가죽 · 구리 스티치 · 티타늄 · 앰비언트)
//  · 엡실론 연출(08_vehicle_eps.js 'titan')이 쓰는 키 그대로 — fx: hl0 C자 주간등 세로 · hl1 위 · hl2 아래 · hl3 프로젝터 · hl4 범퍼 · A필러 보조등
//    amber 지붕 마커등 · emb 앞 그릴 · 뒤 테일게이트 엠블럼 · tail 세로 테일등 · brake 안쪽 · 세 번째 브레이크등 · amb 실내 · bar0~5 LED 바 (왼쪽 → 오른쪽)
//    efx: 계기판 · 가운데 화면(새 대시보드) · 바닥 조명 · 헤드램프 빛줄기(새 전조등 자리)
//  · 재질 4개(gloss · matte · sglass · chrome) + 빛 16 + 바퀴 8 · 멀리서(거리 단계)는 같은 윤곽 · 같은 색의 간략 모양(vb.lo)
//  · 실제 회사 이름 · 로고 · 그릴 모양은 쓰지 않는다 (글자는 지어낸 'EPSILON' · 번호판 'EP V003' 만)
//  · 로컬 좌표: +z 앞, +x 왼쪽(운전석), y 위, 원점은 차량 가운데 아래 땅
// ============================================================
(() => {
  const { VB, mtx, tube, ball, side } = VehModels.kit;
  const { V, put, tri, fan, surf, sweep, latheX, annX, smooth, coil } = MotoKit;
  const { sub, add, mul, nrm, cross, dot } = V;
  const BK = 0x17181b, CL = 0x1c1d20, DK = 0x0b0c0d, LIN = 0x232427, GLC = 0x63788a, CHC = 0x1d1e21, CG = 0x50301c, CG2 = 0x3a2213, HDL = 0x4a4643;
  const HW = 0.985, ZF = 1.62, ZR = -1.6, YB = 0.56, WR = 0.47, WX = 0.9, ZN = 2.64, ZD = 0.95;   // 옆면 반폭 · 앞뒤 축 · 차체 아래 끝 · 바퀴 · 앞 얼굴 z · 문 앞 끝 z
  // ---------- 작은 도구 (새 픽업과 같은 방식) ----------
  const quad = (vb, a, b, c, d, col, want) => { tri(vb, a, b, c, col, want); tri(vb, a, c, d, col, want); };
  // 바퀴 아치 (각진 초타원 위 반쪽): 뒤 (zc − a, yb) → 위 → 앞 (zc + a, yb)
  const archPts = (zc, N = 12, a = 0.6, b = 0.55, n = 3.3, yb = YB) => { const o = []; for (let i = 0; i <= N; i++) { const t = Math.PI - i / N * Math.PI, c = Math.cos(t), s = Math.sin(t); o.push([zc + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), yb + b * Math.pow(Math.abs(s), 2 / n)]); } return o; };
  function pext(vb, pts, y0, y1, col, bev = 0) {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.002, y1 - y0 - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, y0 + bev, 0); vb.add(g, null, col);
  }
  function sideB(vb, pts, w, cx, col, bev, bs = 2) {
    const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.002, w - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: bs, curveSegments: 4 });
    g.rotateY(-Math.PI / 2); g.translate(cx + w / 2 - bev, 0, 0); vb.add(g, null, col);
  }
  // 블록 글꼴 (지어낸 글자만): 가운데 (cx, cy) · 판 z · 높이 h · ux +1 = 앞을 보는 판 / −1 = 뒤를 보는 판
  const FONT = {
    E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.6, 2], [0, 0, 2, 0]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]], S: [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]],
    I: [[1, 0, 1, 4], [0.3, 4, 1.7, 4], [0.3, 0, 1.7, 0]], L: [[0, 0, 0, 4], [0, 0, 2, 0]], O: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]],
    V: [[0, 4, 1, 0], [1, 0, 2, 4]], 0: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], 3: [[0, 4, 2, 4], [2, 0, 2, 4], [0.6, 2, 2, 2], [0, 0, 2, 0]],
  };
  function text(vb, str, cx, cy, zp, h, ux, col) {
    const g = h / 4, adv = 3.4 * g, th = 0.8 * g, n = str.length, u0 = -(n * adv - 1.4 * g) / 2, Pt = (u, v) => [cx + ux * u, cy + v, zp];
    for (let i = 0; i < n; i++) {
      const S = FONT[str[i]]; if (!S) continue;
      for (const [x0, y0, x1, y1] of S) {
        const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2;
        quad(vb, Pt(ax - dx - dy, ay - dy + dx), Pt(bx + dx - dy, by + dy + dx), Pt(bx + dx + dy, by + dy - dx), Pt(ax - dx + dy, ay - dy - dx), col, [0, 0, ux]);
      }
    }
  }
  // 격자 면 + 면마다 재질: pick(i, j) → [VB, 색, 안쪽 VB, 안쪽 색, 안쪽 거리] — 안쪽 VB 를 주면 뒤집어 한 겹 더 (실내에서 보이는 면)
  function gridPick(Pg, closed, pick, out) {
    const nu = Pg.length, nv = Pg[0].length;
    const N = Pg.map((row, i) => row.map((p, j) => nrm(cross(sub(Pg[Math.min(nu - 1, i + 1)][j], Pg[Math.max(0, i - 1)][j]), sub(row[closed ? (j + 1) % nv : Math.min(nv - 1, j + 1)], row[closed ? (j - 1 + nv) % nv : Math.max(0, j - 1)])))));
    const im = nu >> 1, jm = closed ? nv >> 2 : nv >> 1, fl = dot(N[im][jm], out(Pg[im][jm])) < 0;
    if (fl) for (const row of N) for (let j = 0; j < nv; j++) row[j] = mul(row[j], -1);
    const q = fl ? [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < (closed ? nv : nv - 1); j++) {
      const k = pick(i, j); if (!k) continue;
      for (const [a, b] of q) { const ii = i + a, jj = (j + b) % nv; put(k[0], Pg[ii][jj], N[ii][jj], k[1]); }
      if (k[2]) for (let t = 5; t >= 0; t--) { const [a, b] = q[t], ii = i + a, jj = (j + b) % nv, n = N[ii][jj]; put(k[2], sub(Pg[ii][jj], mul(n, k[4] !== undefined ? k[4] : 0.012)), mul(n, -1), k[3]); }
    }
  }
  const ribF = (vb, x0, x1, y0, y1, z0, z1, col) => { quad(vb, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, [0, 1, 0]); quad(vb, [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], col, [-1, 0, 0]); quad(vb, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col, [1, 0, 0]); };
  const ribW = (vb, s, x, d, y0, y1, z0, z1, col) => { const xi = x - s * d; quad(vb, [xi, y0, z0], [xi, y1, z0], [xi, y1, z1], [xi, y0, z1], col, [-s, 0, 0]); quad(vb, [x, y0, z0], [xi, y0, z0], [xi, y1, z0], [x, y1, z0], col, [0, 0, -1]); quad(vb, [x, y0, z1], [xi, y0, z1], [xi, y1, z1], [x, y1, z1], col, [0, 0, 1]); };
  function rodO(vb, a, b, r, col, seg) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true); vb.add(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col); }
  const gap = (vb, pts) => { for (let i = 0; i < pts.length - 1; i++) rodO(vb, pts[i], pts[i + 1], 0.0032, DK, 3); };
  // 엡실론 마름모 엠블럼 (앞/뒤를 보는 판): 구리 테(chrome) + 빛나는 속(fx.emb)
  function diamond(vb, glow, x, y, z, h, nz, col, gc) {
    const d = (r, zz, v, c) => { const g = new THREE.CircleGeometry(r, 4); if (nz < 0) g.rotateY(Math.PI); v.add(g, mtx(x, y, zz), c); };
    { const g = new THREE.CylinderGeometry(h, h, 0.016, 4, 1); g.rotateX(Math.PI / 2); vb.add(g, mtx(x, y, z + nz * 0.008), col); }
    d(h * 0.62, z + nz * 0.0175, vb, 0x2a1a10); d(h * 0.48, z + nz * 0.019, glow, gc);
  }

  // ============================================================
  // 바퀴: 머드 터레인 타이어 (wheel · 무광) + 비드록 휠 (rim · metal): 건메탈 8 스포크 · 티타늄 비드록 링 · 구리 볼트 · 구리 가운데 캡 · 브레이크 디스크
  //  같은 메시를 좌우에 쓰므로 휠 면은 양쪽에
  // ============================================================
  function wheels(sk) {
    const R = WR, rb = 0.255, t = new VB(), m = new VB(), TC = 0x18181a, CU = sk.accent;
    const prof = [[-0.152, rb - 0.004], [-0.165, 0.3], [-0.172, 0.355], [-0.166, 0.4], [-0.148, 0.425], [-0.1, 0.434], [0, 0.436], [0.1, 0.434], [0.148, 0.425], [0.166, 0.4], [0.172, 0.355], [0.165, 0.3], [0.152, rb - 0.004]], mid = (rb + 0.43) / 2;
    latheX(t, prof, 18, (p, i) => (i === 2 || i === 10 ? 0x232326 : TC), (p) => { const rad = Math.hypot(p[1], p[2]) || 1; return [p[0], p[1] / rad * (rad - mid), p[2] / rad * (rad - mid)]; });
    // 블록: 어깨 블록(옆면까지 물림)을 좌우 엇갈리게 + 가운데 블록 — 블록 하나 = 윗면 · 앞뒤 · 양옆 (10 삼각형)
    const NB = 16, pitch = TAU / NB;
    const lug = (x0, x1, a, da, r0, r1a, r1b) => {
      const Pp = (x, r, q) => [x, Math.cos(q) * r, Math.sin(q) * r], q0 = a - da / 2, q1 = a + da / 2, ra = [0, Math.cos(a), Math.sin(a)], C = 0x141416;
      const t00 = Pp(x0, r1a, q0), t10 = Pp(x1, r1b, q0), t11 = Pp(x1, r1b, q1), t01 = Pp(x0, r1a, q1), b00 = Pp(x0, r0, q0), b10 = Pp(x1, r0, q0), b11 = Pp(x1, r0, q1), b01 = Pp(x0, r0, q1);
      quad(t, t00, t10, t11, t01, C, ra); quad(t, b00, b10, t10, t00, C, [0, Math.sin(q0), -Math.cos(q0)]); quad(t, b01, b11, t11, t01, C, [0, -Math.sin(q1), Math.cos(q1)]);
      quad(t, b00, t00, t01, b01, C, [Math.sign(x0 - x1), 0, 0]); quad(t, b10, t10, t11, b11, C, [Math.sign(x1 - x0), 0, 0]);
    };
    for (let k = 0; k < NB; k++) {
      const a = k * pitch;
      lug(0.07, 0.18, a, pitch * 0.5, 0.385, R, R - 0.01); lug(-0.07, -0.18, a + pitch / 2, pitch * 0.5, 0.385, R, R - 0.01);
      lug(-0.058, 0.058, a + pitch / 4, pitch * 0.32, 0.41, R - 0.004, R - 0.004);
    }
    // 휠: 배럴 · 안쪽 어두운 막 · 브레이크 디스크
    const GMW = 0x3b3f45, RING = 0xb3b8be;
    latheX(m, [[-0.15, 0.262], [-0.156, 0.25], [-0.146, 0.236], [-0.12, 0.226], [0.12, 0.226], [0.146, 0.236], [0.156, 0.25], [0.15, 0.262]], 16, (p, i) => (i >= 3 && i <= 4 ? 0x24272b : GMW), (p) => [0, -p[1], -p[2]]);
    annX(m, 0, 0, 0, 0.17, 0.228, 16, DK, 0.004, false);
    annX(m, 0, 0, 0, 0.09, 0.17, 16, 0x8e9297, 0.026);                      // 브레이크 디스크
    annX(m, 0, 0, 0, 0.02, 0.09, 8, 0x35383c, 0.07, false);
    const U = (a, r) => [0, Math.cos(a) * r, Math.sin(a) * r], T = (a) => [0, -Math.sin(a), Math.cos(a)];
    for (const sd of [1, -1]) {
      annX(m, sd * 0.158, 0, 0, 0.214, 0.268, 16, RING, 0.016);              // 비드록 링 (티타늄)
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU, g = new THREE.CircleGeometry(0.009, 6); g.rotateY(sd * Math.PI / 2); m.add(g, mtx(sd * 0.1665, Math.cos(a) * 0.241, Math.sin(a) * 0.241), CU); }   // 링 볼트 (구리)
      // 8 스포크 (가운데가 들어간 오목 휠): 허브 → 테
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU, c0 = add([sd * 0.088, 0, 0], U(a, 0.075)), c1 = add([sd * 0.142, 0, 0], U(a, 0.216)), t0 = mul(T(a), 0.017), t1 = mul(T(a), 0.026), bk = [-sd * 0.03, 0, 0];
        const A = sub(c0, t0), B = add(c0, t0), C = add(c1, t1), D = sub(c1, t1);
        quad(m, A, B, C, D, GMW, [sd, 0, 0]); quad(m, A, D, add(D, bk), add(A, bk), 0x26292d, mul(T(a), -1)); quad(m, B, C, add(C, bk), add(B, bk), 0x26292d, T(a));
        const e0 = add(add(c0, mul(T(a), 0.0)), [sd * 0.0015, 0, 0]), e1 = add(add(c1, [sd * 0.0015, 0, 0]), [0, 0, 0]);   // 스포크 가운데 가공선 (티타늄)
        quad(m, sub(e0, mul(T(a), 0.004)), add(e0, mul(T(a), 0.004)), add(e1, mul(T(a), 0.006)), sub(e1, mul(T(a), 0.006)), RING, [sd, 0, 0]);
      }
      annX(m, sd * 0.094, 0, 0, 0.042, 0.085, 10, GMW, 0.014, false);                                  // 허브 면
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, g = new THREE.CircleGeometry(0.0085, 5); g.rotateY(sd * Math.PI / 2); m.add(g, mtx(sd * 0.1015, Math.cos(a) * 0.064, Math.sin(a) * 0.064), RING); }   // 휠 너트
      const cp = new THREE.CircleGeometry(0.044, 12); cp.rotateY(sd * Math.PI / 2); m.add(cp, mtx(sd * 0.103, 0, 0), CU);   // 가운데 캡 (구리)
      const dm = new THREE.CircleGeometry(0.022, 4); dm.rotateY(sd * Math.PI / 2); m.add(dm, mtx(sd * 0.1045, 0, 0), 0x2a2d31);
    }
    const tire = t.build(), rim = m.build();
    const lt = new VB(), ct = new THREE.CylinderGeometry(R, R, 0.34, 12); ct.rotateZ(Math.PI / 2); lt.add(ct, null, TC);
    for (const s of [1, -1]) { const g = new THREE.CircleGeometry(0.215, 8); g.rotateY(s * Math.PI / 2); lt.add(g, mtx(s * 0.1705, 0, 0), 0x4a4e54); const r = new THREE.RingGeometry(0.214, 0.268, 10); r.rotateY(s * Math.PI / 2); lt.add(r, mtx(s * 0.1712, 0, 0), RING); }
    tire.userData.lo = lt.build(); rim.userData.lo = 0;
    return { tire, rim };
  }

  // ============================================================
  // 차체 (새 픽업 비율 + 6cm 높이 · 3cm 넓게)
  // ============================================================
  const ys = (z) => 1.26 - Math.max(0, z - 1.14) * 0.016;                                     // 옆판 위 끝 (어깨 시작)
  const yT = (z) => 1.34 - Math.max(0, z - 1.14) * 0.016 - (z > 2.52 ? 0.06 * Math.pow((z - 2.52) / 0.12, 2) : 0);   // 펜더 · 보닛 윗면
  const hwz = (z) => (z <= 2.48 ? HW : HW - (0.16 - Math.sqrt(Math.max(0, 0.0256 - (z - 2.48) * (z - 2.48)))));       // 앞 모서리 평면 둥글림
  const shoulder = (h, s0, t0) => [0, 0.3, 0.58, 0.82, 1].map((u) => { const a = u * Math.PI / 2; return [h - 0.06 * (1 - Math.cos(a)), s0 + (t0 - s0) * Math.sin(a)]; });
  const dome = (xn, z) => 0.05 * sstep(0.5, 0.36, xn) * sstep(1.16, 1.5, z) * (1 - sstep(2.3, 2.6, z) * 0.75);   // 보닛 가운데 파워 돔
  const hoodSec = (z) => { const h = hwz(z), xs = h / HW, t = yT(z), d = (x) => dome(x, z); return [...shoulder(h, ys(z), t), [h - 0.2, t], [0.62 * xs, t + 0.003], [0.52 * xs, t + 0.005 + d(0.52)], [0.46 * xs, t + 0.006 + d(0.46)], [0.4 * xs, t + 0.006 + d(0.4)], [0.32 * xs, t + 0.006 + d(0.32)], [0.18 * xs, t + 0.006 + d(0.18)], [0, t + 0.006 + d(0)]]; };
  const fullRow = (half, z) => [...half.slice().reverse().map(([x, y]) => [-x, y, z]), ...half.slice(1).map(([x, y]) => [x, y, z])].filter((p, i, a) => i === 0 || Math.abs(p[0] - a[i - 1][0]) > 1e-5 || Math.abs(p[1] - a[i - 1][1]) > 1e-5);
  // 캐빈 (그린하우스): 높이 y 의 둥근 사각 단면 — 반폭 · 앞 z(앞유리 경사) · 뒤 z · 앞/뒤 모서리 반지름
  const GH = { y0: 1.338, yR: 1.805 };
  const ghW = (y) => 0.912 - (y - 1.34) * 0.135, ghF = (y) => 1.15 - (y - 1.34) / 0.465 * 0.47, ghR = (y) => -0.335 + (y - 1.34) * 0.04;
  const ghRF = (y) => 0.055 + (y - 1.34) * 0.1, RR = 0.06, BOW = 0.035;

  function build(sk) {
    const GM = sk.paint, TI = sk.ti, CU = sk.accent, BMP = 0x2d3034, DTI = 0x70757c, RF = 0x18191c;   // RF: 검은 지붕 (두 톤)
    const gloss = new VB(), matte = new VB(), sglass = new VB(), chrome = new VB();
    const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), hl3: new VB(), hl4: new VB(), amber: new VB(), emb: new VB(), tail: new VB(), brake: new VB(), amb: new VB() };
    for (let i = 0; i < 6; i++) fx['bar' + i] = new VB();
    const HLC = 0xf0f6ff, EMB = 0xffc890, RED = 0xff2030, AMB = 0xffb050, AMBER = 0xffa020;
    const W = wheels(sk), wheelsPos = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    // ---------- 보닛 · 앞 펜더 윗면 (로프트 · 가운데 파워 돔) ----------
    { const Z = [1.14, 1.32, 1.5, 1.9, 2.25, 2.48, 2.54, 2.585, 2.62, ZN], Pg = Z.map((z) => fullRow(hoodSec(z), z));
      surf(gloss, Pg, GM, false, (p) => [p[0], 1, p[2] > 2.5 ? 1 : 0]); }
    // 보닛 배출구 둘 (돔 옆 · 검은 망 + 티타늄 날)
    for (const s of [1, -1]) {
      for (let k = 0; k < 5; k++) { const z = 1.92 + k * 0.07, x0 = 0.6, x1 = 0.78, y = yT(z) + 0.004; matte.box(s * x0, y - 0.004, z - 0.022, s * x1, y + 0.002, z + 0.022, DK); chrome.box(s * x0, y + 0.002, z - 0.02, s * x1, y + 0.012, z - 0.008, DTI, 0.5, 0, 0); }
      gap(matte, [[s * 0.585, yT(1.88) + 0.004, 1.88], [s * 0.795, yT(1.88) + 0.004, 1.88], [s * 0.795, yT(2.26) + 0.004, 2.26], [s * 0.585, yT(2.26) + 0.004, 2.26], [s * 0.585, yT(1.88) + 0.004, 1.88]]);
    }
    // ---------- 캐빈 어깨 · 적재함 어깨 (옆판 위 → 창턱/레일) ----------
    for (const s of [1, -1]) {
      const cab = [...shoulder(HW, 1.26, 1.34), [0.9, 1.34], [0.892, 1.322]], bed = [...shoulder(HW, 1.26, 1.34), [0.902, 1.34], [0.896, 1.322]];
      surf(gloss, [-0.36, 1.14].map((z) => cab.map(([x, y]) => [s * x, y, z])), GM, false, () => [s, 1, 0]);
      surf(gloss, [-2.6, -0.42].map((z) => bed.map(([x, y]) => [s * x, y, z])), GM, false, () => [s, 1, 0]);
      const Zc = [2.48, 2.54, 2.585, 2.62, ZN]; surf(gloss, Zc.map((z) => [[s * hwz(z), 0.84, z], [s * hwz(z), ys(z), z]]), GM, false, (p) => [p[0] - s * 0.825, 0, p[2] - 2.48]);
    }
    // ---------- 옆판 (바퀴 아치를 판 옆모습 판 · 아래판은 5mm 들어감 = 허리선) + 큰 펜더 플레어 ----------
    const aF = archPts(ZF), aR = archPts(ZR);
    for (const s of [1, -1]) {
      gloss.add(side([[ZD, YB], ...aF, [2.48, YB], [2.48, 1.06], [ZD, 1.06]], 0.03, s * (HW - 0.02)), null, GM);
      gloss.add(side([[ZD, 1.06], [2.48, 1.06], [2.48, ys(2.48)], [ZD, ys(ZD)]], 0.03, s * (HW - 0.015)), null, GM);
      gloss.add(side([[-0.36, YB - 0.01], [ZD, YB - 0.01], [ZD, 1.06], [-0.36, 1.06]], 0.03, s * (HW - 0.02)), null, GM);
      gloss.add(side([[-0.36, 1.06], [ZD, 1.06], [ZD, 1.26], [-0.36, 1.26]], 0.03, s * (HW - 0.015)), null, GM);
      gloss.add(side([[-2.6, YB], ...aR, [-0.42, YB], [-0.42, 1.06], [-2.6, 1.06]], 0.03, s * (HW - 0.02)), null, GM);
      gloss.add(side([[-2.6, 1.06], [-0.42, 1.06], [-0.42, 1.26], [-2.6, 1.26]], 0.03, s * (HW - 0.015)), null, GM);
      // 아래 클래딩 (검정 · 위에 티타늄 줄): 문 아래 · 적재함 아래 (아치 사이)
      for (const [z0, z1] of [[-0.34, ZD - 0.005], [-0.99, -0.44], [-2.6, -2.21]]) { matte.box(s * (HW - 0.012), YB - 0.008, z0, s * (HW + 0.006), 0.665, z1, CL); chrome.box(s * (HW - 0.01), 0.665, z0, s * (HW + 0.008), 0.673, z1, TI); }
      // 허리선 구리 띠 (문 · 적재함)
      chrome.box(s * (HW - 0.0165), 1.056, -0.33, s * (HW - 0.0125), 1.064, ZD - 0.03, CU); chrome.box(s * (HW - 0.0165), 1.056, -2.56, s * (HW - 0.0125), 1.064, -0.46, CU);
      for (const [zc, A] of [[ZF, aF], [ZR, aR]]) {
        // 바퀴 우물: 아치를 따라 안쪽 천장(검정) + 안쪽 벽
        surf(matte, A.map(([z, y]) => [[s * 1.06, y, z], [s * 0.64, y, z]]), 0x111214, false, (p) => [0, 0.5 - p[1], zc - p[2]]);
        { const g = new THREE.ShapeGeometry(new THREE.Shape(A.map(([z, y]) => new THREE.Vector2(z, y)))); g.rotateY(s * Math.PI / 2); matte.add(g, mtx(s * 0.64, 0, 0), 0x111214); }   // 바깥에서 보이게 (밖을 봄)
        // 큰 펜더 플레어 (검은 클래딩): 아치 둘레 띠 — 바깥으로 0.13 · 가장 튀어나온 곳 x 1.1 · 안쪽은 아치 속으로 말려 들어감
        const sec = [[0.13, HW - 0.01], [0.118, 1.045], [0.085, 1.088], [0.04, 1.102], [0.004, 1.094], [-0.012, 1.066]], rows = [];
        for (let i = 0; i < A.length; i++) {
          const pa = A[Math.max(0, i - 1)], pb = A[Math.min(A.length - 1, i + 1)], tz = pb[0] - pa[0], ty = pb[1] - pa[1], L = Math.hypot(tz, ty) || 1; let nz = ty / L, ny = -tz / L;
          if ((A[i][0] - zc) * nz + (A[i][1] - 0.5) * ny < 0) { nz = -nz; ny = -ny; }
          const tp = 0.42 + 0.58 * Math.pow(Math.sin(Math.PI * i / (A.length - 1)), 0.6);   // 끝으로 갈수록 좁게 (문을 덮지 않게)
          rows.push(sec.map(([o, x]) => [s * x, A[i][1] + ny * o * tp, A[i][0] + nz * o * tp]));
          if (i % 2 === 0 && i > 0 && i < A.length - 1) { const b = new THREE.CircleGeometry(0.011, 6); b.rotateY(s * Math.PI / 2); chrome.add(b, mtx(s * 1.0905, A[i][1] + ny * 0.1, A[i][0] + nz * 0.1), TI); }   // 플레어 볼트
        }
        surf(matte, rows, (p, i, j) => (j === 3 ? 0x26272a : CL), false, () => [s, 0, 0]);
        for (const r of [rows[0], rows[rows.length - 1]]) fan(matte, r, CL, [0, -1, 0]);
      }
    }
    // ---------- 앞모습: 페시아 · 그릴 · 전조등 · 윈치 범퍼 · 스키드 플레이트 · 구리 D링 ----------
    const yN = yT(ZN);
    gloss.box(-0.825, 0.84, ZN - 0.022, 0.825, yN, ZN, GM);
    { // 그릴: 티타늄 둥근 사각 테(위 끝은 전조등까지 이어지는 눈썹) · 구리 안쪽 테 · 검은 망(마름모 돌기) · 가로 굵은 살 둘 · 가운데 엡실론 마름모
      const fr = (x0, y0, x1, y1, r) => { const sh = new THREE.Shape(); sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1); sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0); return sh; };
      const sh = fr(-0.52, 0.86, 0.52, 1.255, 0.05), hole = fr(-0.47, 0.895, 0.47, 1.215, 0.03); sh.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, ZN + 0.004); chrome.add(g, null, TI);
      { const s2 = fr(-0.475, 0.89, 0.475, 1.22, 0.032), h2 = fr(-0.462, 0.902, 0.462, 1.208, 0.026); s2.holes.push(h2); const g2 = new THREE.ShapeGeometry(s2, 3); g2.translate(0, 0, ZN + 0.036); chrome.add(g2, null, CU); }
      matte.box(-0.47, 0.89, ZN - 0.004, 0.47, 1.22, ZN + 0.006, DK);
      for (let r = 0; r < 6; r++) for (let c = 0; c < 15; c++) { const x = -0.42 + c * 0.06 + (r % 2) * 0.03, y = 0.92 + r * 0.054; if (x > 0.45) continue; const d = new THREE.CircleGeometry(0.02, 4); matte.add(d, mtx(x, y, ZN + 0.008), 0x2c2e32); }
      for (const y of [0.985, 1.13]) chrome.box(-0.468, y - 0.016, ZN + 0.012, 0.468, y + 0.016, ZN + 0.04, DTI);
      chrome.box(-0.86, 1.238, ZN + 0.004, 0.86, 1.262, ZN + 0.026, TI);                                 // 눈썹 (그릴 위 → 전조등 위)
      diamond(chrome, fx.emb, 0, 1.058, ZN + 0.04, 0.075, 1, CU, EMB);
    }
    // 전조등 (양쪽): 검은 하우징 · C자 주간등(hl0 세로 · hl1 위 · hl2 아래 — 그릴 쪽으로 열림) · 프로젝터 둘(hl3) · 호박색 방향지시등 · 투명 덮개
    for (const s of [1, -1]) {
      const x0 = 0.53, x1 = 0.815, y0 = 1.04, y1 = 1.232;
      matte.box(s * x0, y0, ZN, s * x1, y1, ZN + 0.006, 0x101113);
      fx.hl0.box(s * 0.782, 1.062, ZN + 0.008, s * 0.8, 1.21, ZN + 0.02, HLC);
      fx.hl1.box(s * 0.56, 1.195, ZN + 0.008, s * 0.8, 1.21, ZN + 0.02, HLC);
      fx.hl2.box(s * 0.56, 1.062, ZN + 0.008, s * 0.8, 1.077, ZN + 0.02, HLC);
      for (const cx of [0.615, 0.71]) {
        const cup = new THREE.CylinderGeometry(0.045, 0.037, 0.02, 12, 1, true); cup.rotateX(Math.PI / 2); chrome.add(cup, mtx(s * cx, 1.136, ZN + 0.016), 0xc6cbd0);
        const bk = new THREE.CircleGeometry(0.038, 12); chrome.add(bk, mtx(s * cx, 1.136, ZN + 0.008), 0x8d939a);
        const ln = new THREE.CircleGeometry(0.027, 12); fx.hl3.add(ln, mtx(s * cx, 1.136, ZN + 0.02), HLC);
      }
      gloss.box(s * 0.575, 1.088, ZN + 0.007, s * 0.765, 1.098, ZN + 0.014, 0xd9861b);
      sglass.box(s * (x0 - 0.004), y0 - 0.004, ZN + 0.03, s * (x1 + 0.003), y1 + 0.002, ZN + 0.034, 0xe8eef3);
      gloss.box(s * 0.8, 0.9, ZN - 0.035, s * 0.82, 0.94, ZN - 0.008, 0xd9861b);   // 옆 표시등
    }
    // 윈치 범퍼 (어두운 건메탈 강철 · 날개 끝은 뒤로 꺾임) + 보조등(hl4) + 윈치 · 페어리드 · 구리 고리 + 구리 D링 + 티타늄 스키드 플레이트
    pext(gloss, [[-0.985, 2.44], [-0.985, 2.56], [-0.88, 2.73], [-0.46, 2.765], [0.46, 2.765], [0.88, 2.73], [0.985, 2.56], [0.985, 2.44], [0.87, 2.44], [0.85, 2.6], [-0.85, 2.6], [-0.87, 2.44]], 0.6, 0.84, BMP, 0.014);
    chrome.box(-0.46, 0.836, 2.6, 0.46, 0.848, 2.76, DTI);                                         // 위 발판 (티타늄)
    for (const s of [1, -1]) {
      fx.hl4.box(s * 0.56, 0.69, 2.752, s * 0.8, 0.735, 2.765, HLC, 0, s * 0.084, 0); matte.box(s * 0.55, 0.68, 2.74, s * 0.81, 0.745, 2.757, DK, 0, s * 0.084, 0);
      const ring = new THREE.TorusGeometry(0.05, 0.013, 5, 12); ring.rotateY(Math.PI / 2); chrome.add(ring, mtx(s * 0.38, 0.62, 2.8), CU);   // D링
      matte.box(s * 0.36, 0.62, 2.75, s * 0.4, 0.68, 2.8, BK);
    }
    matte.box(-0.28, 0.65, 2.755, 0.28, 0.8, 2.8, 0x141517);                                        // 윈치 몸통
    { const dr = new THREE.CylinderGeometry(0.05, 0.05, 0.46, 10); dr.rotateZ(Math.PI / 2); matte.add(dr, mtx(0, 0.725, 2.805), 0x26282c); }
    chrome.box(-0.13, 0.69, 2.855, 0.13, 0.76, 2.868, TI); matte.box(-0.08, 0.715, 2.867, 0.08, 0.735, 2.871, DK);   // 페어리드
    sweep(chrome, [[0, 0.725, 2.869], [0, 0.69, 2.89], [0, 0.652, 2.886], [0.0, 0.638, 2.868]], 0.011, CU, 5);   // 윈치 고리
    { const L = Math.hypot(0.44, 0.18), a = Math.atan2(0.18, 0.44); chrome.add(new THREE.BoxGeometry(1.24, 0.02, L), mtx(0, 0.51, 2.52, -a, 0, 0), TI);   // 스키드 플레이트 (앞으로 들려 범퍼 아래에 닿음)
      for (const x of [-0.4, 0, 0.4]) matte.add(new THREE.BoxGeometry(0.16, 0.008, 0.16), mtx(x, 0.495, 2.5, -a, 0, 0), DK); }
    // 보닛 틈 · 앞 끝 틈 · 와이퍼 · 카울
    for (const s of [1, -1]) gap(matte, [1.18, 1.6, 2.0, 2.4, 2.56, 2.62].map((z) => [s * (hwz(z) - 0.2), yT(z) + 0.0015, z]));
    gap(matte, [[-0.62, yN - 0.004, ZN + 0.001], [0.62, yN - 0.004, ZN + 0.001]]);
    for (const x of [-0.6, 0.06]) tube(matte, [x, 1.362, 1.155], [x + 0.5, 1.365, 1.135], 0.008, BK, 4);
    matte.box(-0.88, 1.332, 1.12, 0.88, 1.353, 1.2, BK);

    // ---------- 캐빈: 둥근 사각 단면을 쌓은 그린하우스 (창 아래 티타늄 몰딩) ----------
    const ROWS = [1.338, 1.362, 1.48, 1.6, 1.7, 1.772, 1.794, GH.yR], ROOF = [[1.823, 0.02], [1.836, 0.055], [1.845, 0.11]];
    const ring = (y, d = 0) => {
      const yy = Math.min(y, GH.yR), w = ghW(yy) - d, zf = ghF(yy) - d, zr = ghR(yy) + d, rf = ghRF(yy) + d * 0.3, rr = RR + d * 0.3, ex = w - rf, bw = (x) => BOW * (x / w) * (x / w);
      const L = []; const T = [];
      for (const f of [0, 0.35, 0.7]) { L.push([f * ex, zf - bw(f * ex)]); T.push('F'); }
      L.push([ex - 0.035, zf - bw(ex - 0.035)]); T.push('Ff');
      const czF = zf - bw(ex) - rf; L.push([ex, zf - bw(ex)]); T.push('A');
      for (const a of [60, 30]) { const r = a * Math.PI / 180; L.push([ex + rf * Math.cos(r), czF + rf * Math.sin(r)]); T.push('A'); }
      L.push([w, czF]); T.push('Sf'); L.push([w, czF - 0.045]); T.push('SG');
      const zg = [czF - 0.045, -0.2]; L.push([w, lerp(zg[0], zg[1], 0.5)]); T.push('SG'); L.push([w, -0.2]); T.push('SB'); L.push([w, -0.245]); T.push('SC');
      const czR = zr + rr; L.push([w, czR]); T.push('C');
      for (const a of [-30, -60]) { const r = a * Math.PI / 180; L.push([w - rr + rr * Math.cos(r), czR + rr * Math.sin(r)]); T.push('C'); }
      L.push([w - rr, zr]); T.push('R'); L.push([0.7 * (w - rr), zr]); T.push('RG'); L.push([0.35 * (w - rr), zr]); T.push('RG'); L.push([0, zr]);
      return { L, T };
    };
    { const rows = [...ROWS.map((y) => [y, 0]), ...ROOF], R0 = ring(1.56), nL = R0.L.length;
      const types = [...R0.T, ...R0.T.slice(0, nL - 1).reverse()];
      const Pg = rows.map(([y, d]) => { const { L } = ring(y, d); const left = L.map(([x, z]) => [x, y, z]), right = L.slice(1, -1).reverse().map(([x, z]) => [-x, y, z]); return [...left, ...right]; });
      gridPick(Pg, true, (i, j) => {
        const t = types[j] || 'F', glassRow = i >= 1 && i <= 4, top = i === 5, roof = i >= 6, inP = [matte, HDL];
        if (i === 0) return t === 'F' || t === 'Ff' ? [matte, BK] : [chrome, TI, matte, CHC];
        if (roof) return [gloss, RF];
        if (t === 'F') return glassRow ? [sglass, GLC, sglass, GLC, 0] : [matte, BK, ...inP];
        if (t === 'Ff') return [matte, BK, ...inP];
        if (t === 'SG') return glassRow ? [sglass, GLC, sglass, GLC, 0] : [matte, BK, ...inP];
        if (t === 'Sf' || t === 'SB') return [matte, BK, ...inP];
        if (t === 'RG') return glassRow && i >= 2 ? [sglass, GLC, sglass, GLC, 0] : top || i === 1 ? [matte, BK, ...inP] : [gloss, GM, ...inP];
        return [gloss, GM, ...inP];
      }, (p) => [p[0], 0.2, p[2] - 0.4]);
      const last = Pg[Pg.length - 1], c = [0, 1.849, (ghF(GH.yR) + ghR(GH.yR)) / 2];
      for (let j = 0; j < last.length; j++) { const a = last[j], b = last[(j + 1) % last.length]; tri(gloss, c, a, b, RF, [0, 1, 0]); }
      { const { L } = ring(1.772, 0.012), pl = [...L, ...L.slice(1, -1).reverse().map(([x, z]) => [-x, z])], g = new THREE.ShapeGeometry(new THREE.Shape(pl.map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2); matte.add(g, mtx(0, 1.786, 0), HDL); }   // 천장
    }
    // 캐빈 뒷벽 · 세 번째 브레이크등 · 상어 지느러미 안테나
    gloss.box(-HW + 0.03, 0.53, -0.36, HW - 0.03, 1.342, -0.33, GM);
    matte.box(-0.13, 1.835, ghR(1.84) - 0.006, 0.13, 1.857, ghR(1.84) + 0.03, BK); fx.brake.box(-0.11, 1.839, ghR(1.84) - 0.01, 0.11, 1.853, ghR(1.84) - 0.004, RED);
    sideB(gloss, [[-0.04, 1.844], [-0.13, 1.886], [-0.19, 1.896], [-0.22, 1.844]], 0.036, 0, RF, 0.01);
    // 지붕: 마커등 다섯(amber) · LED 바(여섯 칸 bar0~5 · 검은 몸통 · 티타늄 받침) · 루프 레일(티타늄)
    for (let i = -2; i <= 2; i++) { matte.box(i * 0.15 - 0.036, 1.83, 0.595, i * 0.15 + 0.036, 1.846, 0.64, BK); fx.amber.box(i * 0.15 - 0.03, 1.834, 0.61, i * 0.15 + 0.03, 1.849, 0.644, AMBER); }
    { const yb = 1.9, z0 = 0.4, z1 = 0.5;
      matte.box(-0.86, yb, z0, 0.86, yb + 0.07, z1, 0x141517); matte.box(-0.85, yb + 0.004, z1, 0.85, yb + 0.066, z1 + 0.006, 0x0c0d0e);
      for (let j = 0; j < 6; j++) { const xa = -0.84 + j * 0.28; fx['bar' + j].box(xa, yb + 0.012, z1 + 0.006, xa + 0.26, yb + 0.058, z1 + 0.012, HLC); }
      for (const s of [1, -1]) { chrome.box(s * 0.86, yb - 0.01, z0 - 0.01, s * 0.885, yb + 0.08, z1 + 0.01, TI); tube(chrome, [s * 0.87, yb, 0.45], [s * 0.82, 1.83, 0.3], 0.012, TI, 5); }
      for (const s of [1, -1]) { const rail = [0.4, 0.1, -0.2].map((z) => [s * 0.72, 1.86, z]); sweep(chrome, [[s * 0.72, 1.83, 0.42], ...rail, [s * 0.72, 1.83, -0.23]], 0.013, TI, 5); }
    }
    // A필러 아래 보조등 포드 (hl4) — 검은 몸통 · 티타늄 받침
    for (const s of [1, -1]) {
      const px = s * 0.905, py = 1.425, pz = 1.13;
      matte.box(px - 0.045, py - 0.04, pz - 0.05, px + 0.045, py + 0.04, pz + 0.03, 0x141517); fx.hl4.box(px - 0.035, py - 0.03, pz + 0.03, px + 0.035, py + 0.03, pz + 0.036, HLC);
      tube(chrome, [px, py - 0.04, pz - 0.01], [s * 0.93, 1.34, 1.08], 0.01, TI, 5);
    }
    // 캐빈과 적재함 사이 (어두운 틈)
    matte.box(-0.95, 0.56, -0.415, 0.95, 1.33, -0.362, DK);
    // 패널 틈 (문 앞 · 문 뒤 · 주유구) · 티타늄 손잡이 · 큰 미러 · 티타늄 록 슬라이더
    for (const s of [1, -1]) {
      const xo = s * (HW + 0.0012), xl = s * (HW - 0.0038);
      gap(matte, [[xl, YB, ZD], [xl, 1.06, ZD]]); gap(matte, [[xo, 1.06, ZD], [xo, 1.18, ZD + 0.02], [xo, 1.26, 1.07], [s * 0.97, 1.315, 1.1], [s * 0.93, 1.341, 1.12]]);
      gap(matte, [[xl, YB, -0.28], [xl, 1.06, -0.28]]); gap(matte, [[xo, 1.06, -0.28], [xo, 1.26, -0.28], [s * 0.97, 1.318, -0.28], [s * 0.93, 1.341, -0.28]]);
      matte.box(s * (HW - 0.001), 1.158, -0.215, s * (HW + 0.003), 1.222, -0.045, DK); chrome.box(s * HW, 1.173, -0.205, s * (HW + 0.017), 1.205, -0.06, TI);
      // 미러 (견인형 · 큰 몸통): 받침 · 팔 · 몸통(위 건메탈 · 아래 검정) · 거울 · 방향지시등
      matte.box(s * 0.955, 1.342, 0.98, s * 1.005, 1.42, 1.1, BK); matte.box(s * 0.99, 1.4, 0.99, s * 1.03, 1.46, 1.035, BK);
      const mp = [[1.02, 0.95], [1.2, 0.955], [1.215, 0.975], [1.205, 1.025], [1.17, 1.05], [1.06, 1.055], [1.025, 1.035]].map(([x, z]) => [s * x, z]);
      pext(matte, s > 0 ? mp : mp.slice().reverse(), 1.385, 1.5, BK, 0.008); pext(gloss, s > 0 ? mp : mp.slice().reverse(), 1.5, 1.61, GM, 0.012);
      chrome.box(s * 1.03, 1.497, 1.0, s * 1.2, 1.503, 1.056, TI);
      matte.box(s * 1.03, 1.4, 0.944, s * 1.195, 1.595, 0.95, 0x2a2c30); chrome.box(s * 1.04, 1.41, 0.941, s * 1.185, 1.585, 0.944, 0xb4c3d0);
      gloss.box(s * 1.1, 1.388, 0.985, s * 1.19, 1.396, 1.04, 0xd9861b);
      // 록 슬라이더: 티타늄 관 · 검은 발판 · 받침 셋
      sweep(chrome, [[s * 0.9, 0.47, -0.34], [s * 1.02, 0.47, -0.3], [s * 1.035, 0.47, 0.0], [s * 1.035, 0.47, 0.6], [s * 1.02, 0.47, 0.9], [s * 0.9, 0.47, 0.94]], 0.03, TI, 8);
      matte.box(s * 0.9, 0.49, -0.26, s * 1.02, 0.508, 0.88, BK); for (let k = 0; k < 6; k++) matte.box(s * 0.93, 0.508, -0.2 + k * 0.2, s * 1.0, 0.513, -0.1 + k * 0.2, 0x2e3034);
      for (const z of [-0.15, 0.35, 0.8]) matte.box(s * 0.53, 0.44, z - 0.03, s * 0.95, 0.5, z + 0.03, DK);
    }
    { const s = 1, x = s * (HW + 0.0012); gap(matte, [[x, 1.11, -0.62], [x, 1.23, -0.62], [x, 1.23, -0.8], [x, 1.11, -0.8], [x, 1.11, -0.62]]); }   // 주유구 (왼쪽)

    // ---------- 적재함: 앞벽 · 바닥(골 라이너) · 안벽 · 레일 덮개 · 바퀴 우물 · 두 톤 가죽 벤치 · 고리 · 테일게이트 ----------
    gloss.box(-0.94, YB, -0.46, 0.94, 1.34, -0.42, GM);
    matte.box(-0.9, 0.84, -2.545, 0.9, 0.88, -0.46, LIN);
    for (const x of [-0.75, -0.55, -0.35, -0.15, 0.15, 0.35, 0.55, 0.75]) for (const [z0, z1] of Math.abs(x) > 0.25 ? [[-2.52, -2.06], [-1.25, -0.49]] : [[-2.52, -0.49]]) ribF(matte, x - 0.022, x + 0.022, 0.88, 0.892, z0, z1, 0x2d2e31);
    for (const s of [1, -1]) {
      matte.box(s * 0.888, 0.88, -2.545, s * 0.9, 1.326, -0.46, LIN);
      for (const z of [-0.62, -0.84, -2.25, -2.42]) ribW(matte, s, s * 0.888, 0.008, 0.9, 1.28, z - 0.025, z + 0.025, 0x2b2c2f);
      matte.box(s * 0.892, 1.34, -2.6, s * 0.962, 1.356, -0.425, BK); chrome.box(s * 0.958, 1.338, -2.6, s * 0.966, 1.354, -0.425, TI);   // 레일 덮개 + 티타늄 끝
      // 바퀴 우물(안) — 큰 바퀴라 높음 · 그 안쪽에 쿠션 벤치 (적재함 탑승자 자리 [±0.48, 1.0, −1.45]) + 등받이
      sideB(matte, [[-2.2, 0.88], [-1.0, 0.88], [-1.0, 0.98], [-1.1, 1.05], [-2.1, 1.05], [-2.2, 0.98]], 0.17, s * 0.81, LIN, 0.01, 1);
      matte.box(s * 0.28, 0.88, -1.98, s * 0.7, 0.905, -1.33, 0x1f2023);
      sideB(matte, [[-2.0, 0.905], [-1.32, 0.905], [-1.3, 0.93], [-1.34, 0.95], [-1.96, 0.95], [-2.0, 0.93]], 0.44, s * 0.49, CHC, 0.012, 1);
      sideB(matte, [[-1.94, 0.948], [-1.38, 0.948], [-1.38, 0.954], [-1.94, 0.954]], 0.34, s * 0.49, CG, 0.003, 1);   // 코냑 가죽 방석
      for (const z of [-1.52, -1.66, -1.8]) chrome.box(s * 0.33, 0.9545, z - 0.002, s * 0.65, 0.9575, z + 0.002, CU);
      for (const x of [0.33, 0.65]) tube(chrome, [s * x, 0.95, -1.95], [s * x, 1.4, -1.74], 0.014, TI, 6);
      sideB(matte, [[-1.575, 1.08], [-1.615, 1.08], [-1.69, 1.42], [-1.65, 1.43]], 0.42, s * 0.49, CHC, 0.012, 1);
      sideB(matte, [[-1.568, 1.11], [-1.582, 1.11], [-1.654, 1.4], [-1.64, 1.4]], 0.3, s * 0.49, CG, 0.004, 1);
      // 고리 (바닥 모서리 · 레일 아래)
      for (const z of [-2.47, -0.54]) { chrome.box(s * 0.875, 0.92, z - 0.03, s * 0.888, 0.97, z + 0.03, TI); tube(chrome, [s * 0.87, 0.925, z - 0.02], [s * 0.87, 0.925, z + 0.02], 0.007, CU, 4); }
    }
    matte.box(-0.962, 1.34, -0.468, 0.962, 1.356, -0.42, BK); matte.box(-0.888, 0.88, -0.472, 0.888, 1.326, -0.46, LIN);
    // 테일게이트 (바깥 건메탈 · 위 턱 · 티타늄 손잡이 · 카메라 · 'EPSILON' 티타늄 글자 · 구리 엠블럼 · 경첩 · 안쪽 라이너)
    gloss.box(-0.895, 0.8, -2.6, 0.895, 1.325, -2.545, GM); gloss.box(-0.893, 1.26, -2.606, 0.893, 1.322, -2.6, GM);
    matte.box(-0.895, 1.325, -2.605, 0.895, 1.342, -2.54, BK); matte.box(-0.89, 0.88, -2.545, 0.89, 1.322, -2.54, LIN);
    chrome.box(-0.14, 1.19, -2.612, 0.14, 1.25, -2.6, TI); matte.box(-0.1, 1.2, -2.615, 0.1, 1.226, -2.61, DK);
    matte.box(-0.015, 1.255, -2.606, 0.015, 1.268, -2.6, 0x0f1012);
    text(gloss, 'EPSILON', 0, 0.94, -2.6018, 0.07, -1, 0xc9cdd2);
    diamond(chrome, fx.emb, 0, 1.085, -2.6, 0.06, -1, CU, EMB);
    for (const s of [1, -1]) matte.box(s * 0.8, 0.8, -2.61, s * 0.87, 0.83, -2.56, DK);
    // 테일램프 (세로 · 적재함 옆 끝): 하우징 · 세로 빛 띠 + 가로 셋(tail) · 안쪽 브레이크(brake) · 후진등 · 붉은 덮개 · 옆 반사판
    for (const s of [1, -1]) {
      matte.box(s * 0.897, 0.84, -2.618, s * 0.99, 1.342, -2.598, DK);
      gloss.box(s * 0.906, 0.86, -2.621, s * 0.982, 1.325, -2.617, 0x4a0a0d);
      fx.tail.box(s * 0.954, 0.885, -2.627, s * 0.974, 1.31, -2.62, RED); for (const y of [0.885, 1.105, 1.295]) fx.tail.box(s * 0.912, y, -2.627, s * 0.974, y + 0.015, -2.62, RED);
      fx.brake.box(s * 0.914, 1.125, -2.626, s * 0.95, 1.29, -2.621, RED);
      gloss.box(s * 0.914, 0.935, -2.624, s * 0.948, 1.04, -2.62, 0xd7dce0);
      sglass.box(s * 0.898, 0.85, -2.633, s * 0.988, 1.335, -2.629, 0xf0d0d0);
      fx.tail.box(s * (HW + 0.001), 1.16, -2.55, s * (HW + 0.005), 1.2, -2.5, RED);
    }
    // 뒤 범퍼 (강철 스텝 범퍼 · 티타늄 발판 · 구리 D링 · 견인 리시버 · 번호판)
    pext(gloss, [[-0.985, -2.48], [-0.985, -2.63], [-0.93, -2.74], [-0.8, -2.795], [0.8, -2.795], [0.93, -2.74], [0.985, -2.63], [0.985, -2.48], [0.87, -2.48], [0.87, -2.6], [-0.87, -2.6], [-0.87, -2.48]], 0.56, 0.78, BMP, 0.014);
    chrome.box(-0.36, 0.778, -2.79, 0.36, 0.786, -2.63, TI); for (let k = 0; k < 7; k++) matte.box(-0.34, 0.786, -2.78 + k * 0.02, 0.34, 0.79, -2.772 + k * 0.02, 0x2c2e31);
    for (const s of [1, -1]) { const ring = new THREE.TorusGeometry(0.048, 0.012, 5, 12); ring.rotateY(Math.PI / 2); chrome.add(ring, mtx(s * 0.6, 0.55, -2.83), CU); matte.box(s * 0.58, 0.56, -2.83, s * 0.62, 0.6, -2.78, BK); }
    matte.box(-0.04, 0.5, -2.84, 0.04, 0.57, -2.5, 0x202225); tube(chrome, [-0.06, 0.535, -2.8], [0.06, 0.535, -2.8], 0.008, TI, 6);
    gloss.box(-0.26, 0.625, -2.816, 0.26, 0.735, -2.809, 0xe8e8e2); matte.box(-0.268, 0.618, -2.812, 0.268, 0.742, -2.806, BK);
    text(gloss, 'EP V003', 0, 0.68, -2.8175, 0.052, -1, 0x1d2a48);
    // ---------- 티타늄 체이스 랙 (캐빈 뒤) ----------
    { const hoop = smooth([[0.9, 1.35, -0.62], [0.88, 1.66, -0.62], [0.84, 1.92, -0.62], [0.66, 1.98, -0.62], [-0.66, 1.98, -0.62], [-0.84, 1.92, -0.62], [-0.88, 1.66, -0.62], [-0.9, 1.35, -0.62]], 2);
      sweep(chrome, hoop, 0.035, TI, 8);
      for (const s of [1, -1]) { sweep(chrome, [[s * 0.87, 1.76, -0.63], [s * 0.88, 1.56, -0.86], [s * 0.9, 1.36, -1.1]], 0.028, TI, 6); chrome.box(s * 0.86, 1.354, -0.7, s * 0.94, 1.364, -0.54, DTI); chrome.box(s * 0.86, 1.354, -1.15, s * 0.94, 1.364, -1.05, DTI); }
      tube(chrome, [-0.86, 1.78, -0.62], [0.86, 1.78, -0.62], 0.022, TI, 6); }

    // ---------- 아래: 프레임 · 바닥 · 롱 트래블 앞 서스펜션(A암 · 구리 코일오버) · 뒤 차축 · 판 스프링 · 저장통 쇼크 · 추진축 · 배기 · 연료 탱크 · 스페어 · 캘리퍼 ----------
    const UC = 0x16171a, UC2 = 0x2a2c30, AR = 0x4a4f56;
    for (const s of [1, -1]) matte.box(s * 0.46, 0.42, -2.55, s * 0.53, 0.6, 2.45, UC);
    for (const z of [-2.45, -0.8, 0.9, 2.3]) matte.box(-0.46, 0.46, z - 0.04, 0.46, 0.56, z + 0.04, UC);
    matte.box(-0.86, 0.22, -0.33, 0.86, 0.47, 1.0, 0x131416);
    matte.box(-0.6, 0.49, 1.0, 0.6, 0.56, 2.58, UC); matte.box(-0.3, 0.36, 1.4, 0.3, 0.49, 2.2, 0x222428);
    chrome.box(-0.42, 0.33, 0.9, 0.42, 0.345, 2.3, DTI);                                             // 엔진 · 트랜스퍼 스키드 플레이트
    ball(matte, 0.0, 0.4, ZF, 0.13, 0.1, 0.12, UC2, 7);
    for (const s of [1, -1]) {
      for (const [z0, z1] of [[0.2, -0.2]]) { rodO(chrome, [s * 0.4, 0.4, ZF + z0], [s * 0.78, 0.37, ZF], 0.024, AR, 5); rodO(chrome, [s * 0.4, 0.4, ZF + z1], [s * 0.78, 0.37, ZF], 0.024, AR, 5); }   // 아래 A암
      rodO(chrome, [s * 0.46, 0.66, ZF + 0.15], [s * 0.76, 0.6, ZF], 0.02, AR, 5); rodO(chrome, [s * 0.46, 0.66, ZF - 0.15], [s * 0.76, 0.6, ZF], 0.02, AR, 5);   // 위 A암
      tube(matte, [s * 0.76, 0.36, ZF], [s * 0.76, 0.62, ZF], 0.04, UC2, 6);                          // 너클
      tube(matte, [s * 0.12, 0.42, ZF], [s * 0.78, 0.47, ZF], 0.03, UC, 6);
      // 코일오버 (구리 스프링 · 검은 몸통 · 저장통)
      const ca = [s * 0.66, 0.4, ZF - 0.06], cb = [s * 0.53, 0.98, ZF - 0.16];
      tube(matte, ca, cb, 0.032, 0x1c1d20, 8); coil(chrome, add(ca, mul(sub(cb, ca), 0.2)), add(ca, mul(sub(cb, ca), 0.85)), 0.06, 5, 0.011, CU);
      tube(chrome, [s * 0.58, 0.95, ZF - 0.28], [s * 0.6, 0.72, ZF - 0.26], 0.028, CU, 8);
    }
    tube(matte, [-0.84, WR, ZR], [0.84, WR, ZR], 0.048, UC2, 6);
    ball(matte, 0.06, WR, ZR, 0.15, 0.14, 0.13, UC2, 8); { const c = new THREE.CircleGeometry(0.11, 8); c.rotateY(Math.PI); matte.add(c, mtx(0.06, WR, ZR - 0.131), 0x3a3d42); }
    for (const s of [1, -1]) {
      const x = s * 0.53, lf = (k) => smooth([[x, 0.62 - k * 0.012, ZR - 0.68 + k * 0.12], [x, 0.545 - k * 0.012, ZR], [x, 0.62 - k * 0.012, ZR + 0.62 - k * 0.12]], 3);
      for (let k = 0; k < 2; k++) sweep(matte, lf(k), 0.03, 0x2d2f33, 4, { ell: [0.24, 1], up: [0, 1, 0] });
      for (const dz of [-0.06, 0.06]) tube(matte, [x - 0.03, 0.42, ZR + dz], [x + 0.03, 0.42, ZR + dz], 0.008, 0x4a4d52, 4);
      matte.box(x - 0.025, 0.41, ZR - 0.09, x + 0.025, 0.53, ZR + 0.09, 0x2d2f33);
      matte.box(x - 0.015, 0.58, ZR - 0.72, x + 0.015, 0.66, ZR - 0.64, UC);
      // 저장통 쇼크 (구리 몸통) 둘
      for (const dz of [-0.14, 0.14]) { tube(chrome, [s * 0.62, 0.48, ZR + dz], [s * 0.6, 0.78, ZR + dz * 2.2], 0.03, CU, 8); rodO(matte, [s * 0.62, 0.4, ZR + dz * 0.6], [s * 0.62, 0.5, ZR + dz], 0.01, 0xd6dade, 4); }
      tube(chrome, [s * 0.66, 0.8, ZR + 0.22], [s * 0.66, 0.8, ZR - 0.22], 0.022, CU, 8);
    }
    tube(matte, [0, 0.42, 1.0], [0.05, WR, ZR + 0.13], 0.035, UC2, 6);
    { const ex = smooth([[-0.2, 0.4, 1.3], [-0.32, 0.4, 0.6], [-0.6, 0.43, 0.0], [-0.6, 0.45, -0.55], [-0.58, 0.45, -1.2], [-0.62, 0.5, -2.0], [-0.72, 0.46, -2.4], [-0.74, 0.46, -2.66]], 2);
      sweep(matte, ex, 0.032, 0x2d2a28, 5); matte.box(-0.78, 0.38, -1.0, -0.56, 0.5, -0.55, 0x2a2826);
      { const tp = new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12, 1, true); tp.rotateX(Math.PI / 2); chrome.add(tp, mtx(-0.74, 0.46, -2.66), TI); const ti = new THREE.CircleGeometry(0.04, 10); ti.rotateY(Math.PI); matte.add(ti, mtx(-0.74, 0.46, -2.65), DK); } }
    matte.box(0.56, 0.4, -1.0, 0.84, 0.62, -0.47, 0x1d1e21);
    { const sp = new THREE.CylinderGeometry(0.42, 0.42, 0.25, 14); matte.add(sp, mtx(0, 0.4, -2.12), 0x18191b); const hb = new THREE.CircleGeometry(0.24, 10); hb.rotateX(Math.PI / 2); matte.add(hb, mtx(0, 0.274, -2.12), 0x3b3f45); }
    for (const [x, y, z] of wheelsPos) { const s = Math.sign(x); chrome.add(new THREE.BoxGeometry(0.075, 0.06, 0.12), mtx(x - s * 0.002, y + 0.1, z - 0.1, -0.785, 0, 0), CU); }   // 캘리퍼 (구리)

    // ---------- 실내 (두 톤: 차콜 + 코냑 가죽 · 구리 스티치 · 티타늄 · 앰비언트) ----------
    matte.box(-0.88, 0.22, -0.33, 0.88, 0.25, 1.0, 0x1e1f22); matte.box(-0.14, 0.25, -0.2, 0.14, 0.42, 1.0, 0x1e1f22);
    matte.add(new THREE.BoxGeometry(1.72, 0.03, 0.3), mtx(0, 0.38, 1.0, -0.95, 0, 0), 0x1c1d20);
    // 대시보드: 위 차콜 · 아래 코냑 · 경계에 티타늄 띠 + 앰비언트(amb)
    matte.add(side([[1.14, 1.31], [0.96, 1.345], [0.84, 1.345], [0.8, 1.32], [0.795, 1.21], [1.14, 1.21]], 1.76, 0), null, CHC);
    matte.add(side([[1.14, 1.21], [0.795, 1.21], [0.79, 1.15], [0.82, 1.02], [0.9, 0.9], [1.14, 0.9]], 1.74, 0), null, CG);
    chrome.box(-0.87, 1.2, 0.786, 0.87, 1.212, 0.796, TI); fx.amb.box(-0.86, 1.19, 0.789, 0.86, 1.197, 0.794, AMB);
    matte.add(side([[0.97, 1.34], [0.9, 1.402], [0.8, 1.4], [0.775, 1.36], [0.79, 1.335]], 0.44, 0.42), null, 0x141517);   // 계기판 후드
    matte.box(0.24, 1.23, 0.785, 0.6, 1.34, 0.793, 0x0b0c0e);
    // 가운데 화면 (테 · 화면) — 위로 비스듬히
    matte.add(new THREE.BoxGeometry(0.36, 0.17, 0.02), mtx(0, 1.275, 0.79, 0.2, 0, 0), 0x0f1012); matte.add(new THREE.BoxGeometry(0.33, 0.145, 0.004), mtx(0, 1.277, 0.779, 0.2, 0, 0), 0x1c2a36);
    for (const x of [-0.07, 0.07]) { matte.box(x - 0.055, 1.13, 0.784, x + 0.055, 1.17, 0.794, 0x0e0f10); chrome.box(x - 0.058, 1.127, 0.787, x + 0.058, 1.131, 0.792, TI); }
    for (const x of [-0.08, 0, 0.08]) { const k = new THREE.CircleGeometry(0.018, 8); k.rotateY(Math.PI); chrome.add(k, mtx(x, 1.075, 0.777), TI); }
    for (const s of [1, -1]) { matte.box(s * 0.68, 1.25, 0.787, s * 0.8, 1.3, 0.797, 0x0e0f10); chrome.box(s * 0.675, 1.246, 0.79, s * 0.805, 1.25, 0.796, TI); }
    // 콘솔 (코냑 · 위 차콜) · 기어 셀렉터 (티타늄) · 컵홀더
    matte.add(side([[0.9, 0.25], [0.9, 1.0], [0.78, 0.98], [0.55, 0.82], [0.25, 0.8], [-0.12, 0.83], [-0.2, 0.8], [-0.2, 0.25]], 0.26, 0), null, CG);
    matte.add(side([[0.55, 0.818], [0.25, 0.798], [-0.12, 0.828], [-0.2, 0.798], [-0.2, 0.812], [-0.12, 0.842], [0.25, 0.812], [0.55, 0.832]], 0.24, 0), null, CHC);
    for (const s of [1, -1]) chrome.box(s * 0.129, 0.771, -0.2, s * 0.133, 0.776, 0.25, CU);
    tube(chrome, [0, 0.83, 0.52], [0, 0.93, 0.5], 0.014, TI, 6); ball(matte, 0, 0.945, 0.5, 0.026, 0.032, 0.032, 0x111214, 8); ball(chrome, 0, 0.83, 0.52, 0.05, 0.02, 0.05, TI, 8);
    for (const x of [-0.06, 0.06]) { const c = new THREE.CircleGeometry(0.035, 10); c.rotateX(-Math.PI / 2); matte.add(c, mtx(x, 0.8195, 0.33), 0x0b0c0d); }
    // 핸들 (04_motion.js WHEEL.pickup = [0.42, 1.24, 0.72, 기울기 −0.5, 반지름 0.18]) · 티타늄 스포크 셋 · 구리 마름모 · 기둥
    { const Mw = mtx(0.42, 1.24, 0.72, -0.5, 0, 0);
      matte.add(new THREE.TorusGeometry(0.18, 0.021, 5, 20), Mw, 0x141517);
      for (const [a, l] of [[0, 0.13], [Math.PI, 0.13], [-Math.PI / 2, 0.13]]) { const g = new THREE.BoxGeometry(l, 0.026, 0.014); g.translate(l / 2 + 0.05, 0, 0.012); g.rotateZ(a); chrome.add(g, Mw, TI); }
      const hb = new THREE.CylinderGeometry(0.058, 0.064, 0.04, 10); hb.rotateX(Math.PI / 2); hb.translate(0, -0.008, 0.012); matte.add(hb, Mw, 0x1a1b1d);
      const em = new THREE.CircleGeometry(0.02, 4); em.rotateY(Math.PI); em.translate(0, -0.005, -0.009); chrome.add(em, Mw, CU);
      const c0 = new THREE.Vector3(0, 0, 0.03).applyMatrix4(Mw), c1 = new THREE.Vector3(0, 0, 0.17).applyMatrix4(Mw); tube(matte, c0.toArray(), c1.toArray(), 0.034, 0x161719, 8); }
    // 시트 (버킷 · 머리 받침): 차콜 옆구리 · 코냑 가운데 · 구리 스티치 — 운전석 [0.42, 0.78, 0.22] · 동승석 [−0.42, …] (새 픽업과 같은 자리)
    for (const s of [1, -1]) {
      const xc = s * 0.42;
      matte.box(xc - 0.2, 0.25, 0.0, xc + 0.2, 0.6, 0.42, 0x141516);
      matte.add(side([[0.5, 0.6], [0.515, 0.675], [0.49, 0.71], [0.1, 0.72], [0.03, 0.7], [0.03, 0.6]], 0.36, xc), null, CG);
      for (const sd of [1, -1]) matte.add(side([[0.47, 0.6], [0.485, 0.72], [0.44, 0.75], [0.06, 0.755], [0.0, 0.7], [0.0, 0.6]], 0.06, xc + sd * 0.21), null, CHC);
      matte.add(side([[0.11, 0.7], [0.04, 1.08], [0.0, 1.42], [-0.1, 1.44], [-0.11, 1.08], [-0.05, 0.7]], 0.38, xc), null, CG);
      for (const sd of [1, -1]) matte.add(side([[0.15, 0.73], [0.09, 1.08], [0.035, 1.34], [-0.085, 1.36], [-0.1, 1.08], [-0.05, 0.73]], 0.06, xc + sd * 0.22), null, CHC);
      for (const y of [0.92, 1.04, 1.16]) chrome.add(new THREE.BoxGeometry(0.3, 0.004, 0.003), mtx(xc, y, (y < 1.08 ? 0.11 - (y - 0.7) / 0.38 * 0.07 : 0.04 - (y - 1.08) / 0.34 * 0.04) + 0.003, -0.19, 0, 0), CU);
      matte.add(side([[0.025, 1.48], [0.025, 1.62], [0.0, 1.66], [-0.085, 1.66], [-0.1, 1.48]], 0.26, xc), null, CHC);
      for (const dx of [-0.07, 0.07]) rodO(chrome, [xc + dx, 1.42, -0.04], [xc + dx, 1.49, -0.04], 0.006, TI, 3);
      // 도어 트림 (차콜 위 · 코냑 가운데 · 팔걸이 · 티타늄 손잡이 · 스피커 · 앰비언트 줄)
      matte.box(s * 0.9, 0.56, -0.27, s * 0.955, 1.322, 1.02, CHC); matte.box(s * 0.895, 1.3, -0.27, s * 0.93, 1.34, 1.02, 0x2a2b2e);
      matte.box(s * 0.893, 0.86, -0.2, s * 0.9, 1.12, 0.9, CG); fx.amb.box(s * 0.89, 1.128, -0.2, s * 0.896, 1.134, 0.9, AMB);
      matte.box(s * 0.85, 0.94, 0.12, s * 0.9, 0.99, 0.72, CG2); chrome.box(s * 0.888, 1.08, 0.72, s * 0.9, 1.11, 0.84, TI);
      const spk = new THREE.CircleGeometry(0.075, 12); spk.rotateY(-s * Math.PI / 2); matte.add(spk, mtx(s * 0.892, 0.7, 0.78), 0x151617);
      const spr = new THREE.RingGeometry(0.075, 0.084, 12); spr.rotateY(-s * Math.PI / 2); chrome.add(spr, mtx(s * 0.891, 0.7, 0.78), TI);
      matte.add(new THREE.BoxGeometry(0.5, 0.012, 0.16), mtx(s * 0.42, 1.788, ghF(1.79) - 0.1, -0.25, 0, 0), HDL);
    }
    matte.box(-0.92, 0.25, -0.33, 0.92, 1.342, -0.31, 0x222326);
    matte.box(-0.06, 1.72, ghF(1.76) - 0.05, 0.06, 1.76, ghF(1.76) - 0.03, 0x161719);
    matte.box(-0.6, 0.5, 1.02, 0.6, 0.9, 1.1, 0x1a1b1d);
    return { gloss, matte, sglass, chrome, fx, W, wheelsPos };
  }

  // ============================================================
  // 멀리서 보는 간략 모양 (같은 윤곽 · 같은 색)
  // ============================================================
  function lowModel(B, sk) {
    const GM = sk.paint, TI = sk.ti, lg = new VB(), lm = new VB(), ls = new VB(), lc = new VB(), aF = archPts(ZF, 6), aR = archPts(ZR, 6);
    lg.add(side([[ZD, YB], ...aF, [ZN, YB], [ZN, yT(ZN)], [2.48, yT(2.48)], [1.14, 1.34], [ZD, 1.34]], 1.97, 0), null, GM);
    for (const s of [1, -1]) {
      lg.add(side([[-0.36, YB - 0.01], [ZD, YB - 0.01], [ZD, 1.34], [-0.36, 1.34]], 0.04, s * 0.965), null, GM);
      lg.add(side([[-2.6, YB], ...aR, [-0.42, YB], [-0.42, 1.34], [-2.6, 1.34]], 0.09, s * 0.94), null, GM);
      tube(lg, [s * 0.9, 1.34, 1.14], [s * 0.84, 1.81, 0.66], 0.04, GM, 4); lg.box(s * 0.85, 1.34, -0.34, s * 0.925, 1.81, -0.22, GM);
      lg.box(s * 1.03, 1.39, 0.95, s * 1.2, 1.61, 1.05, GM);
      for (const [zc, A] of [[ZF, aF], [ZR, aR]]) { lm.add(side([...A.map(([z, y]) => [z + (z - zc) * 0.2, y + (y - 0.5) * 0.22]), ...A.slice().reverse()], 0.12, s * 1.04), null, CL); lm.box(s * 0.64, YB, zc - 0.55, s * 0.97, 1.05, zc + 0.55, 0x111214); }
      lc.box(s * 0.98, 0.44, -0.3, s * 1.06, 0.5, 0.92, TI);
      lm.add(side([[0.5, 0.6], [0.5, 0.72], [0.1, 0.72], [0.0, 1.44], [-0.1, 1.44], [-0.05, 0.6]], 0.38, s * 0.42), null, CG);
      lg.box(s * 0.57, 1.34, -0.345, s * 0.88, 1.81, -0.325, GM);
      lm.box(s * 0.28, 0.88, -1.98, s * 0.7, 0.95, -1.32, CHC);
      lm.box(s * 0.53, 1.04, ZN, s * 0.815, 1.232, ZN + 0.03, 0x9aa2aa); lm.box(s * 0.897, 0.84, -2.63, s * 0.99, 1.342, -2.6, 0x8a1418);
    }
    lg.box(-0.985, YB - 0.01, -0.36, 0.985, 1.34, -0.33, GM);
    lg.add(side([[0.64, 1.805], [0.6, 1.846], [-0.3, 1.846], [-0.33, 1.805]], 1.72, 0), null, 0x18191c);
    lg.box(-0.895, 0.8, -2.6, 0.895, 1.325, -2.545, GM); lg.box(-0.94, YB, -0.46, 0.94, 1.34, -0.42, GM);
    lg.box(-0.98, 0.6, 2.6, 0.98, 0.84, 2.765, 0x2d3034); lg.box(-0.98, 0.56, -2.79, 0.98, 0.78, -2.6, 0x2d3034);
    for (const s of [1, -1]) tube(lc, [s * 0.9, 1.35, -0.62], [s * 0.84, 1.96, -0.62], 0.035, TI, 4);
    tube(lc, [-0.84, 1.96, -0.62], [0.84, 1.96, -0.62], 0.035, TI, 4); lc.box(-0.52, 0.86, ZN, 0.52, 1.255, ZN + 0.03, TI); lc.add(new THREE.BoxGeometry(1.24, 0.02, 0.475), mtx(0, 0.51, 2.52, -0.388, 0, 0), TI);
    lm.box(-0.47, 0.89, ZN + 0.03, 0.47, 1.22, ZN + 0.036, 0x202226); lm.box(-0.86, 1.9, 0.4, 0.86, 1.97, 0.5, 0x141517);
    lm.box(-0.7, 0.3, -2.4, 0.7, 0.56, 2.4, 0x131416); lm.box(-0.9, 0.84, -2.545, 0.9, 0.88, -0.46, LIN);
    lm.box(-0.86, 0.9, 0.8, 0.86, 1.34, 1.12, CHC); lm.box(-0.88, 1.332, 1.12, 0.88, 1.353, 1.2, BK);
    // 유리: 앞 · 옆 · 뒤 (평면 넷)
    const wsP = [[-0.86, 1.36, 1.13], [0.86, 1.36, 1.13], [0.81, 1.79, 0.7], [-0.81, 1.79, 0.7]]; quad(ls, ...wsP, GLC, [0, 0.7, 1]); quad(ls, ...wsP.slice().reverse(), GLC, [0, -0.7, -1]);
    for (const s of [1, -1]) { const sp = [[s * 0.91, 1.36, 1.0], [s * 0.91, 1.36, -0.2], [s * 0.86, 1.77, -0.2], [s * 0.86, 1.77, 0.6]]; quad(ls, ...sp, GLC, [s, 0, 0]); quad(ls, ...sp.slice().reverse(), GLC, [-s, 0, 0]); }
    const rp = [[-0.56, 1.39, -0.336], [0.56, 1.39, -0.336], [0.56, 1.76, -0.322], [-0.56, 1.76, -0.322]]; quad(ls, ...rp, GLC, [0, 0, -1]); quad(ls, ...rp.slice().reverse(), GLC, [0, 0, 1]);
    B.gloss.lo = lg; B.matte.lo = lm; B.sglass.lo = ls; B.chrome.lo = lc; B.fx.amb.lo = false;
  }

  function titan(sk) {
    const B = build(sk); lowModel(B, sk);
    return { paint: B.gloss, matte: B.matte, sglass: B.sglass, chrome: B.chrome, fx: B.fx, wheel: B.W.tire, rim: B.W.rim, rimMat: 'metal', wheels: B.wheelsPos, wr: WR,
      efx: { kind: 'titan', screens: [{ id: 'cluster', p: [0.42, 1.285, 0.781], w: 0.32, h: 0.1, rx: 0 }, { id: 'center', p: [0, 1.2795, 0.7745], w: 0.32, h: 0.138, rx: -0.2 }],
        under: { w: 2.6, l: 4.6, z: 0.05 }, beams: [[0.665, 1.136, 2.68], [-0.665, 1.136, 2.68]], trail: null } };
  }
  VehModels.register('pickup_titan', () => titan(VSKINS.pickup_titan));
})();
