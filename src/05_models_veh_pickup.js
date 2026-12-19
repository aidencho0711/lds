// ============================================================
// 05_models_veh_pickup.js — 픽업트럭 새 모델 (초대규모 2부) — 겉모습만 바꿈 (좌석 · 바퀴 자리 · 충돌 상자 · 물리 그대로)
//  · 요즘 중형 픽업(가상의 'DROPWORKS'): 2인승 싱글 캡 + 긴 적재함 · 높고 각진 보닛과 큰 그릴(물방울 배지) · 각진 펜더 플레어(검은 클래딩)
//    높은 벨트라인 · 선 앞유리 · 스포츠 롤바 · 바닥 라이너(골) · 고리 · 테일게이트(손잡이 · 가상 글자) · 세로 테일램프 · 스텝 범퍼 · 번호판(가상 글자)
//  · 차체: 옆판은 바퀴 아치를 정확히 판 옆모습 판(아래판은 5mm 들어가 허리선 그림자) + 어깨 · 보닛은 단면 로프트(어깨 둥글림 · 보닛 가운데 돔 · 앞 모서리 둥글림)
//    캐빈은 높이마다 둥근 사각 단면을 쌓은 로프트 — 면마다 유리(옅은 sglass) · 필러(도장) · 검은 테를 나누고, 안쪽에서도 보이게 안쪽 면(내장 색)을 한 겹 더
//  · 아래: 사다리 프레임 · 앞 컨트롤 암 · 뒤 판 스프링 + 차축 + 디퍼렌셜 · 쇼크 · 추진축 · 배기 · 연료 탱크 · 적재함 밑 스페어 타이어 · 스키드 플레이트 · 견인 고리
//  · 실내: 대시보드 · 계기판 후드와 게이지 · 가운데 화면 · 송풍구 · 콘솔과 기어 레버 · 버킷 시트 둘(머리 받침) · 도어 트림 · 천장 · 핸들(04_motion.js WHEEL.pickup 고리 그대로)
//  · 적재함 두 자리 [±0.48, 1.0, −1.45]: 바퀴 우물 위에 놓은 쿠션 벤치 + 등받이 (엉덩이 높이 ≈ 0.96)
//  · 바퀴: 올터레인 타이어(엇갈린 블록 · 어깨 블록) + 6 트윈 스포크 알로이 휠(rim · metal) + 가운데 브레이크 디스크(바퀴와 함께 돎) · 캘리퍼는 차체에
//  · 재질 5개(paint · matte · sglass · lamp · tail) + 바퀴 8 = 드로우콜 13 · 빛나는 것(lamp · tail)은 등 발광부만
//  · 멀리서(거리 단계): 같은 윤곽 · 같은 색의 간략 모양(vb.lo) — 실내 작은 것 · 아래 부품은 숨김
//  · 실제 회사 이름 · 로고 · 그릴 모양은 쓰지 않는다 (글자는 지어낸 'DROPWORKS' · 'LDR' 만)
//  · 로컬 좌표: +z 앞, +x 왼쪽(운전석), y 위, 원점은 차량 가운데 아래 땅
// ============================================================
const PickupKit = (() => {
  const { VB, mtx, tube, ball, side } = VehModels.kit;
  const { V, put, tri, fan, surf, sweep, latheX, annX, smooth } = MotoKit;
  const { sub, add, mul, nrm, cross, dot } = V;
  const P = 0x23486b, BK = 0x18191c, CL = 0x1d1e21, DK = 0x0b0c0d, LIN = 0x242528, SV = 0xa9aeb4, CHR = 0xcfd4d9, GL = 0x7a8d9c;
  const HW = 0.955, ZF = 1.62, ZR = -1.6, YB = 0.48;                       // 옆면 반폭 · 앞뒤 바퀴 축 z · 차체 아래 끝
  // ---------- 작은 도구 ----------
  const quad = (vb, a, b, c, d, col, want) => { tri(vb, a, b, c, col, want); tri(vb, a, c, d, col, want); };
  // 바퀴 아치(각진 초타원 위 반쪽): 뒤 (zc − a, yb) → 위 → 앞 (zc + a, yb)
  const archPts = (zc, N = 12, a = 0.535, b = 0.49, n = 3.4, yb = YB) => { const o = []; for (let i = 0; i <= N; i++) { const t = Math.PI - i / N * Math.PI, c = Math.cos(t), s = Math.sin(t); o.push([zc + a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), yb + b * Math.pow(Math.abs(s), 2 / n)]); } return o; };
  // 평면(x, z) 윤곽을 y 로 세운 판 (bev: 모서리 둥글림 — 윤곽이 bev 만큼 부풂)
  function pext(vb, pts, y0, y1, col, bev = 0) {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.002, y1 - y0 - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, y0 + bev, 0); vb.add(g, null, col);
  }
  // 옆모습(z, y) 윤곽을 x 로 민 판 + 모서리 둥글림 (bev)
  function sideB(vb, pts, w, cx, col, bev, bs = 2) {
    const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.002, w - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: bs, curveSegments: 4 });
    g.rotateY(-Math.PI / 2); g.translate(cx + w / 2 - bev, 0, 0); vb.add(g, null, col);
  }
  // 판 위 글자 (블록 글꼴 · 지어낸 글자만): 가운데 (cx, cy) · 판 z · 높이 h · ux +1 = 앞을 보는 판(+x 로 읽음) / −1 = 뒤를 보는 판
  const FONT = {
    D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [0, 0, 1.4, 0], [2, 0.6, 2, 3.4], [1.4, 4, 2, 3.4], [1.4, 0, 2, 0.6]], R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0.8, 2, 2, 0]],
    O: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]], W: [[0, 4, 0.4, 0], [0.4, 0, 1, 2.2], [1, 2.2, 1.6, 0], [1.6, 0, 2, 4]],
    K: [[0, 0, 0, 4], [0, 1.8, 2, 4], [0.7, 2.4, 2, 0]], S: [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]], L: [[0, 0, 0, 4], [0, 0, 2, 0]],
    0: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], 2: [[0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0, 0, 0, 2], [0, 0, 2, 0]],
    4: [[0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 4]], 7: [[0, 4, 2, 4], [2, 4, 0.8, 0]],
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
  // 물방울 배지 (게임 표) — 앞/뒤를 보는 판: 가운데 (x, y, z) · 크기 h
  function drop(vb, x, y, z, h, nz, col) {
    const sh = new THREE.Shape(); sh.moveTo(0, 1); sh.bezierCurveTo(0.15, 0.62, 0.62, 0.3, 0.62, -0.18); sh.bezierCurveTo(0.62, -0.62, 0.3, -0.85, 0, -0.85); sh.bezierCurveTo(-0.3, -0.85, -0.62, -0.62, -0.62, -0.18); sh.bezierCurveTo(-0.62, 0.3, -0.15, 0.62, 0, 1);
    const g = new THREE.ShapeGeometry(sh, 3); if (nz < 0) g.rotateY(Math.PI); vb.add(g, mtx(x, y, z, 0, 0, 0, h, h, h), col);
  }
  // 격자 면 + 면마다 재질: pick(i, j) → [VB, 색, 안쪽 VB, 안쪽 색] (없으면 건너뜀) — 안쪽 VB 를 주면 뒤집어 조금 안으로 한 겹 더 (실내에서 보이는 면)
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
  // 골 (보이는 세 면만): 바닥 골은 z 로 긴 것 · 벽 골은 y 로 긴 것 (s: 안쪽을 보는 방향)
  const ribF = (vb, x0, x1, y0, y1, z0, z1, col) => { quad(vb, [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, [0, 1, 0]); quad(vb, [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], col, [-1, 0, 0]); quad(vb, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col, [1, 0, 0]); };
  const ribW = (vb, s, x, d, y0, y1, z0, z1, col) => { const xi = x - s * d; quad(vb, [xi, y0, z0], [xi, y1, z0], [xi, y1, z1], [xi, y0, z1], col, [-s, 0, 0]); quad(vb, [x, y0, z0], [xi, y0, z0], [xi, y1, z0], [x, y1, z0], col, [0, 0, -1]); quad(vb, [x, y0, z1], [xi, y0, z1], [xi, y1, z1], [x, y1, z1], col, [0, 0, 1]); };
  const gap = (vb, pts) => { for (let i = 0; i < pts.length - 1; i++) rodO(vb, pts[i], pts[i + 1], 0.0032, DK, 3); };
  // 뚜껑 없는 가는 막대 (보이지 않는 끝면 삼각형을 아낌)
  function rodO(vb, a, b, r, col, seg) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), seg, 1, true); vb.add(g, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), col); }   // 패널 틈 (가는 검은 선)

  // ============================================================
  // 바퀴: 올터레인 타이어 (wheel · 무광) + 트윈 스포크 알로이 휠 · 브레이크 디스크 (rim · metal) — 같은 메시를 좌우에 쓰므로 휠 면은 양쪽에
  // ============================================================
  function wheels() {
    const R = 0.42, rr = 0.235, rc = 0.4, mid = (rr + rc) / 2, t = new VB(), m = new VB(), TC = 0x19191b;
    const prof = [[-0.116, rr - 0.004], [-0.133, 0.282], [-0.14, 0.33], [-0.134, 0.372], [-0.112, 0.396], [0, rc], [0.112, 0.396], [0.134, 0.372], [0.14, 0.33], [0.133, 0.282], [0.116, rr - 0.004]];
    latheX(t, prof, 18, (p, i) => (i === 2 || i === 8 ? 0x232326 : TC), (p) => { const rad = Math.hypot(p[1], p[2]) || 1; return [p[0], p[1] / rad * (rad - mid), p[2] / rad * (rad - mid)]; });
    // 블록: 어깨까지 덮는 큰 블록을 좌우 엇갈리게 (가운데 지그재그 홈) — 블록 하나 = 윗면 · 앞뒤 · 양옆 (10 삼각형)
    const NB = 18, pitch = TAU / NB;
    const lug = (x0, x1, a, da, r0, r1a, r1b) => {
      const Pp = (x, r, q) => [x, Math.cos(q) * r, Math.sin(q) * r], q0 = a - da / 2, q1 = a + da / 2, ra = [0, Math.cos(a), Math.sin(a)], C = 0x151517;
      const t00 = Pp(x0, r1a, q0), t10 = Pp(x1, r1b, q0), t11 = Pp(x1, r1b, q1), t01 = Pp(x0, r1a, q1), b00 = Pp(x0, r0, q0), b10 = Pp(x1, r0, q0), b11 = Pp(x1, r0, q1), b01 = Pp(x0, r0, q1);
      quad(t, t00, t10, t11, t01, C, ra); quad(t, b00, b10, t10, t00, C, [0, Math.sin(q0), -Math.cos(q0)]); quad(t, b01, b11, t11, t01, C, [0, -Math.sin(q1), Math.cos(q1)]);
      quad(t, b00, t00, t01, b01, C, [Math.sign(x0 - x1), 0, 0]); quad(t, b10, t10, t11, b11, C, [Math.sign(x1 - x0), 0, 0]);
    };
    for (let k = 0; k < NB; k++) { const a = k * pitch; lug(0.01, 0.142, a, pitch * 0.6, 0.35, R, R - 0.006); lug(-0.01, -0.142, a + pitch / 2, pitch * 0.6, 0.35, R, R - 0.006); }
    // 휠: 테(립 · 안쪽 통) · 안쪽 어두운 막 · 디스크 · 허브
    const AL = 0xbfc4ca, AD = 0x4d5258;
    latheX(m, [[-0.118, 0.238], [-0.123, 0.228], [-0.114, 0.216], [-0.094, 0.207], [0.094, 0.207], [0.114, 0.216], [0.123, 0.228], [0.118, 0.238]], 16, (p, i) => (i >= 3 && i <= 4 ? 0x2c2f33 : AL), (p) => [0, -p[1], -p[2]]);
    annX(m, 0, 0, 0, 0.163, 0.209, 16, DK, 0.004, false);
    annX(m, 0, 0, 0, 0.088, 0.163, 16, 0x8e9297, 0.026);                 // 브레이크 디스크
    annX(m, 0, 0, 0, 0.02, 0.088, 8, 0x35383c, 0.07, false);              // 디스크 모자 · 허브
    // 6 트윈 스포크 (가운데가 들어간 오목 휠): 허브 → 테로 갈라지는 두 날
    const U = (a, r) => [0, Math.cos(a) * r, Math.sin(a) * r], T = (a) => [0, -Math.sin(a), Math.cos(a)];
    for (const sd of [1, -1]) {
      for (let i = 0; i < 6; i++) for (const d of [-0.12, 0.12]) {
        const a0 = i / 6 * TAU + d * 0.25, a1 = i / 6 * TAU + d, c0 = add([sd * 0.074, 0, 0], U(a0, 0.07)), c1 = add([sd * 0.106, 0, 0], U(a1, 0.209)), t0 = mul(T(a0), 0.013), t1 = mul(T(a1), 0.0145), bk = [-sd * 0.024, 0, 0], ta = T((a0 + a1) / 2);
        const A = sub(c0, t0), B = add(c0, t0), C = add(c1, t1), D = sub(c1, t1);
        quad(m, A, B, C, D, AL, [sd, 0, 0]); quad(m, A, D, add(D, bk), add(A, bk), AD, mul(ta, -1)); quad(m, B, C, add(C, bk), add(B, bk), AD, ta);
      }
      annX(m, sd * 0.078, 0, 0, 0.034, 0.078, 12, AL, 0.01, false);                                    // 허브 면
      const cp = new THREE.CircleGeometry(0.034, 10); cp.rotateY(sd * Math.PI / 2); m.add(cp, mtx(sd * 0.081, 0, 0), 0x1b1c1f);
      for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU, g = new THREE.CircleGeometry(0.0095, 5); g.rotateY(sd * Math.PI / 2); m.add(g, mtx(sd * 0.0845, Math.cos(a) * 0.055, Math.sin(a) * 0.055), 0x8d9298); }   // 휠 너트
      const dg = new THREE.ShapeGeometry((() => { const sh = new THREE.Shape(); sh.moveTo(0, 1); sh.bezierCurveTo(0.15, 0.62, 0.62, 0.3, 0.62, -0.18); sh.bezierCurveTo(0.62, -0.62, 0.3, -0.85, 0, -0.85); sh.bezierCurveTo(-0.3, -0.85, -0.62, -0.62, -0.62, -0.18); sh.bezierCurveTo(-0.62, 0.3, -0.15, 0.62, 0, 1); return sh; })(), 2);
      dg.rotateY(sd * Math.PI / 2); m.add(dg, mtx(sd * 0.0845, 0.002, 0, 0, 0, 0, 0.022, 0.022, 0.022), AL);   // 가운데 캡 물방울
    }
    const tire = t.build(), rim = m.build();
    const lt = new VB(), ct = new THREE.CylinderGeometry(R, R, 0.28, 12); ct.rotateZ(Math.PI / 2); lt.add(ct, null, TC);
    for (const s of [1, -1]) { const g = new THREE.CircleGeometry(0.225, 8); g.rotateY(s * Math.PI / 2); lt.add(g, mtx(s * 0.1405, 0, 0), 0x6a6f75); }
    tire.userData.lo = lt.build(); rim.userData.lo = 0;
    return { tire, rim };
  }

  // ============================================================
  // 차체
  // ============================================================
  const ys = (z) => 1.2 - Math.max(0, z - 1.14) * 0.019;                                   // 옆판 위 끝 (어깨 시작)
  const yT = (z) => 1.28 - Math.max(0, z - 1.14) * 0.019 - (z > 2.5 ? 0.06 * Math.pow((z - 2.5) / 0.12, 2) : 0);   // 펜더 · 보닛 윗면 (앞 끝은 둥글게 내려감)
  const hwz = (z) => (z <= 2.46 ? HW : HW - (0.16 - Math.sqrt(Math.max(0, 0.0256 - (z - 2.46) * (z - 2.46)))));       // 앞 모서리 평면 둥글림 (반지름 0.16)
  const shoulder = (h, s0, t0) => [0, 0.3, 0.58, 0.82, 1].map((u) => { const a = u * Math.PI / 2; return [h - 0.06 * (1 - Math.cos(a)), s0 + (t0 - s0) * Math.sin(a)]; });
  const dome = (xn, z) => 0.028 * sstep(0.44, 0.3, xn) * sstep(1.14, 1.5, z) * (1 - sstep(2.5, 2.62, z) * 0.6);
  // 보닛 단면 (왼쪽 반: 바깥 → 가운데)
  const hoodSec = (z) => { const h = hwz(z), xs = h / HW, t = yT(z); return [...shoulder(h, ys(z), t), [h - 0.19, t], [0.6 * xs, t + 0.003 + dome(0.6, z)], [0.43 * xs, t + 0.005 + dome(0.43, z)], [0.36 * xs, t + 0.006 + dome(0.36, z)], [0.24 * xs, t + 0.006 + dome(0.24, z)], [0, t + 0.006 + dome(0, z)]]; };
  const fullRow = (half, z) => [...half.slice().reverse().map(([x, y]) => [-x, y, z]), ...half.slice(1).map(([x, y]) => [x, y, z])].filter((p, i, a) => i === 0 || Math.abs(p[0] - a[i - 1][0]) > 1e-5 || Math.abs(p[1] - a[i - 1][1]) > 1e-5);
  // 캐빈 (그린하우스): 높이 y 의 둥근 사각 단면 — 반폭 w · 앞 z(앞유리 경사) · 뒤 z · 앞/뒤 모서리 반지름
  const GH = { y0: 1.278, yR: 1.745 };
  const ghW = (y) => 0.895 - (y - 1.28) * 0.135, ghF = (y) => 1.15 - (y - 1.28) / 0.465 * 0.47, ghR = (y) => -0.335 + (y - 1.28) * 0.04;
  const ghRF = (y) => 0.055 + (y - 1.28) * 0.1, RR = 0.06, BOW = 0.035;

  function build() {
    const paint = new VB(), matte = new VB(), sglass = new VB(), lamp = new VB(), tail = new VB();
    const W = wheels(), wheelsPos = [[0.86, 0.42, ZF, 1], [-0.86, 0.42, ZF, 1], [0.86, 0.42, ZR, 0], [-0.86, 0.42, ZR, 0]];
    // ---------- 보닛 · 앞 펜더 윗면 (로프트) ----------
    { const Z = [1.14, 1.5, 1.9, 2.25, 2.46, 2.52, 2.565, 2.6, 2.62], Pg = Z.map((z) => fullRow(hoodSec(z), z));
      surf(paint, Pg, P, false, (p) => [p[0], 1, p[2] > 2.5 ? 1 : 0]); }
    // ---------- 캐빈 어깨 · 적재함 어깨 (옆판 위 → 창턱/레일) ----------
    for (const s of [1, -1]) {
      const cab = [...shoulder(HW, 1.2, 1.28), [0.87, 1.28], [0.862, 1.262]], bed = [...shoulder(HW, 1.2, 1.28), [0.872, 1.28], [0.866, 1.262]];
      surf(paint, [-0.36, 1.14].map((z) => cab.map(([x, y]) => [s * x, y, z])), P, false, () => [s, 1, 0]);
      surf(paint, [-2.6, -0.42].map((z) => bed.map(([x, y]) => [s * x, y, z])), P, false, () => [s, 1, 0]);
      // 앞 모서리 (보닛 아래 세로 면): 평면 둥글림을 따라
      const Zc = [2.46, 2.52, 2.565, 2.6, 2.62]; surf(paint, Zc.map((z) => [[s * hwz(z), 0.78, z], [s * hwz(z), ys(z), z]]), P, false, (p) => [p[0] - s * 0.795, 0, p[2] - 2.46]);
    }
    // ---------- 옆판 (바퀴 아치를 판 옆모습 판 · 아래판은 5mm 들어감 = 허리선) ----------
    const aF = archPts(ZF), aR = archPts(ZR);
    for (const s of [1, -1]) {
      paint.add(side([[1.0, YB], ...aF, [2.46, YB], [2.46, 1.0], [1.0, 1.0]], 0.03, s * (HW - 0.02)), null, P);
      paint.add(side([[1.0, 1.0], [2.46, 1.0], [2.46, ys(2.46)], [1.0, ys(1.0)]], 0.03, s * (HW - 0.015)), null, P);
      paint.add(side([[-0.36, 0.47], [1.0, 0.47], [1.0, 1.0], [-0.36, 1.0]], 0.03, s * (HW - 0.02)), null, P);
      paint.add(side([[-0.36, 1.0], [1.0, 1.0], [1.0, 1.2], [-0.36, 1.2]], 0.03, s * (HW - 0.015)), null, P);
      paint.add(side([[-2.6, YB], ...aR, [-0.42, YB], [-0.42, 1.0], [-2.6, 1.0]], 0.03, s * (HW - 0.02)), null, P);
      paint.add(side([[-2.6, 1.0], [-0.42, 1.0], [-0.42, 1.2], [-2.6, 1.2]], 0.03, s * (HW - 0.015)), null, P);
      // 바퀴 우물: 아치를 따라 안쪽 천장(검정) + 안쪽 벽
      for (const [zc, A] of [[ZF, aF], [ZR, aR]]) {
        surf(matte, A.map(([z, y]) => [[s * 0.958, y, z], [s * 0.6, y, z]]), 0x111214, false, (p) => [0, 0.45 - p[1], zc - p[2]]);
        { const g = new THREE.ShapeGeometry(new THREE.Shape(A.map(([z, y]) => new THREE.Vector2(z, y)))); g.rotateY(-s * Math.PI / 2); matte.add(g, mtx(s * 0.6, 0, 0), 0x111214); }
        // 각진 펜더 플레어 (검은 클래딩): 아치 둘레 띠 — 바깥으로 0.085 · 가장 튀어나온 곳 x 1.004
        const sec = [[0.085, 0.951], [0.068, 0.986], [0.022, 1.004], [0.0, 0.996], [-0.005, 0.958]], rows = [];
        for (let i = 0; i < A.length; i++) {
          const pa = A[Math.max(0, i - 1)], pb = A[Math.min(A.length - 1, i + 1)], tz = pb[0] - pa[0], ty = pb[1] - pa[1], L = Math.hypot(tz, ty) || 1; let nz = ty / L, ny = -tz / L;
          if ((A[i][0] - zc) * nz + (A[i][1] - 0.45) * ny < 0) { nz = -nz; ny = -ny; }
          rows.push(sec.map(([o, x]) => [s * x, A[i][1] + ny * o, A[i][0] + nz * o]));
        }
        surf(matte, rows, (p, i, j) => (j === 2 ? 0x232427 : 0x1b1c1f), false, () => [s, 0, 0]);
        for (const r of [rows[0], rows[rows.length - 1]]) fan(matte, r, 0x1b1c1f, [0, -1, 0]);
      }
    }
    // ---------- 앞모습: 페시아 · 그릴 · 전조등 · 범퍼 · 스키드 플레이트 · 견인 고리 ----------
    const ZN = 2.62, yN = yT(ZN);
    paint.box(-0.795, 0.78, 2.598, 0.795, yN, ZN, P);
    { // 그릴 테 (둥근 사각 틀 · 은색) + 어두운 망 + 굵은 가로살 셋 + 가는 살 + 물방울 배지
      const fr = (x0, y0, x1, y1, r) => { const sh = new THREE.Shape(); sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1); sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0); return sh; };
      const sh = fr(-0.5, 0.8, 0.5, 1.19, 0.06), hole = fr(-0.455, 0.835, 0.455, 1.158, 0.035); sh.holes.push(hole);
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, ZN + 0.004); paint.add(g, null, 0x8c9298);
      matte.box(-0.46, 0.83, ZN - 0.004, 0.46, 1.165, ZN + 0.008, DK);
      for (const y of [0.875, 0.94, 1.065, 1.12]) matte.box(-0.455, y - 0.008, ZN + 0.008, 0.455, y + 0.008, ZN + 0.022, 0x26282c);
      for (const y of [0.905, 1.0, 1.095]) paint.box(-0.458, y - 0.019, ZN + 0.012, 0.458, y + 0.019, ZN + 0.036, y === 1.0 ? 0x2c3036 : 0x9aa0a6);
      const ov = new THREE.CircleGeometry(1, 18); paint.add(ov, mtx(0, 1.0, ZN + 0.037, 0, 0, 0, 0.085, 0.046, 1), CHR);
      drop(paint, 0, 1.0, ZN + 0.039, 0.034, 1, 0x2f6fc4);
    }
    // 전조등 (양쪽): 검은 하우징 · 은색 프로젝터 컵 둘 + 빛나는 렌즈 · ㄱ자 LED 주간등 · 호박색 방향지시등 · 투명 덮개
    for (const s of [1, -1]) {
      const x0 = 0.515, x1 = 0.79, y0 = 0.985, y1 = 1.17;
      matte.box(s * x0, y0, ZN, s * x1, y1, ZN + 0.004, 0x111214);
      for (const cx of [0.585, 0.695]) {
        const cup = new THREE.CylinderGeometry(0.044, 0.036, 0.02, 10, 1, true); cup.rotateX(Math.PI / 2); paint.add(cup, mtx(s * cx, 1.07, ZN + 0.012), 0xc6cbd0);
        const bk = new THREE.CircleGeometry(0.037, 10); paint.add(bk, mtx(s * cx, 1.07, ZN + 0.005), 0x9da3a9);
        const ln = new THREE.CircleGeometry(0.026, 10); lamp.add(ln, mtx(s * cx, 1.07, ZN + 0.016), 0);
      }
      lamp.box(s * 0.53, 1.138, ZN + 0.006, s * 0.775, 1.152, ZN + 0.016, 0); lamp.box(s * 0.762, 1.0, ZN + 0.006, s * 0.776, 1.152, ZN + 0.016, 0);
      paint.box(s * 0.53, 1.004, ZN + 0.005, s * 0.74, 1.02, ZN + 0.013, 0xd9861b);
      sglass.box(s * (x0 - 0.004), y0 - 0.004, ZN + 0.024, s * (x1 + 0.002), y1 + 0.004, ZN + 0.028, 0xe8eef3);
      paint.box(s * 0.78, 0.86, ZN - 0.03, s * 0.8, 0.9, ZN - 0.005, 0xd9861b);   // 옆 표시등 (앞 모서리)
    }
    // 앞 범퍼 (차체색 위 · 검은 아래 · 안개등 · 가운데 흡입구 · 번호판) + 스키드 플레이트 + 견인 고리
    const bumpF = [[-0.943, 2.44], [-0.935, 2.585], [-0.89, 2.66], [-0.77, 2.712], [-0.6, 2.722], [0.6, 2.722], [0.77, 2.712], [0.89, 2.66], [0.935, 2.585], [0.943, 2.44], [0.85, 2.44], [0.83, 2.6], [-0.83, 2.6], [-0.85, 2.44]];
    pext(paint, bumpF, 0.6, 0.79, P, 0.013);
    pext(matte, [[-0.92, 2.45], [-0.91, 2.58], [-0.86, 2.645], [-0.74, 2.69], [-0.58, 2.7], [0.58, 2.7], [0.74, 2.69], [0.86, 2.645], [0.91, 2.58], [0.92, 2.45], [0.82, 2.45], [0.8, 2.58], [-0.8, 2.58], [-0.82, 2.45]], 0.44, 0.605, CL, 0.01);
    matte.box(-0.42, 0.47, 2.69, 0.42, 0.575, 2.712, DK); for (const y of [0.5, 0.545]) matte.box(-0.41, y - 0.006, 2.705, 0.41, y + 0.006, 2.716, 0x2a2c30);
    for (const s of [1, -1]) {
      const fg = new THREE.CylinderGeometry(0.042, 0.042, 0.016, 10, 1, true); fg.rotateX(Math.PI / 2); paint.add(fg, mtx(s * 0.7, 0.52, 2.69), 0x9aa0a6);
      paint.add(new THREE.CircleGeometry(0.042, 10), mtx(s * 0.7, 0.52, 2.682), 0x34373b); paint.add(new THREE.CircleGeometry(0.033, 10), mtx(s * 0.7, 0.52, 2.699), 0xdfe4e8);
      sweep(paint, [[s * 0.33, 0.46, 2.66], [s * 0.33, 0.46, 2.75], [s * 0.33, 0.5, 2.775], [s * 0.33, 0.545, 2.755], [s * 0.33, 0.55, 2.7]], 0.014, 0xb3261f, 6);   // 견인 고리 (빨강)
    }
    paint.box(-0.52, 0.425, 2.42, 0.52, 0.437, 2.7, SV, -0.2, 0, 0);   // 스키드 플레이트 (앞으로 들림)
    paint.box(-0.26, 0.648, 2.735, 0.26, 0.758, 2.742, 0xe8e8e2); matte.box(-0.268, 0.641, 2.732, 0.268, 0.765, 2.736, BK);
    text(paint, 'LDR 2740', 0, 0.703, 2.744, 0.052, 1, 0x1d2a48);
    // 보닛 틈 · 앞 끝 틈 · 와이퍼 · 카울
    for (const s of [1, -1]) { gap(matte, [1.18, 1.6, 2.0, 2.4, 2.55, 2.6].map((z) => [s * (hwz(z) - 0.19), yT(z) + 0.0015, z])); }
    gap(matte, [[-0.6, yN - 0.004, ZN + 0.001], [0.6, yN - 0.004, ZN + 0.001]]);
    for (const x of [-0.6, 0.06]) tube(matte, [x, 1.302, 1.155], [x + 0.5, 1.305, 1.135], 0.008, BK, 4);
    matte.box(-0.86, 1.272, 1.12, 0.86, 1.293, 1.2, BK);

    // ---------- 캐빈: 둥근 사각 단면을 쌓은 그린하우스 ----------
    const ROWS = [1.278, 1.302, 1.42, 1.54, 1.64, 1.712, 1.734, GH.yR], ROOF = [[1.763, 0.02], [1.776, 0.055], [1.785, 0.11]];
    const ring = (y, d = 0) => {
      const yy = Math.min(y, GH.yR), w = ghW(yy) - d, zf = ghF(yy) - d, zr = ghR(yy) + d, rf = ghRF(yy) + d * 0.3, rr = RR + d * 0.3, ex = w - rf, bw = (x) => BOW * (x / w) * (x / w);
      const L = []; const T = []; // 점 [x, z] · 다음 점까지 마디의 종류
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
    { const rows = [...ROWS.map((y) => [y, 0]), ...ROOF], R0 = ring(1.5), nL = R0.L.length;
      const types = [...R0.T, ...R0.T.slice(0, nL - 1).reverse()];   // 닫힌 고리: 왼쪽 반(앞 가운데 → 뒤 가운데) + 오른쪽 반(뒤 → 앞)
      const Pg = rows.map(([y, d]) => { const { L } = ring(y, d), yy = d ? y : y; const left = L.map(([x, z]) => [x, yy, z]), right = L.slice(1, -1).reverse().map(([x, z]) => [-x, yy, z]); return [...left, ...right]; });
      const nR = ROWS.length - 1;   // 지붕 줄 시작
      gridPick(Pg, true, (i, j) => {
        const t = types[j] || 'F', glassRow = i >= 1 && i <= 4, top = i === 5, roof = i >= 6, inP = [matte, 0x5d6065];
        if (i === 0) return t === 'F' || t === 'Ff' ? [matte, BK] : [matte, BK, matte, 0x4a4d52];
        if (roof) return [paint, P];
        if (t === 'F') return glassRow ? [sglass, GL, sglass, GL, 0] : [matte, BK, ...inP];
        if (t === 'Ff') return [matte, BK, ...inP];
        if (t === 'SG') return glassRow ? [sglass, GL, sglass, GL, 0] : [matte, BK, ...inP];
        if (t === 'Sf' || t === 'SB') return [matte, BK, ...inP];
        if (t === 'RG') return glassRow && i >= 2 ? [sglass, GL, sglass, GL, 0] : top || i === 1 ? [matte, BK, ...inP] : [paint, P, ...inP];
        return [paint, P, ...inP];   // A · C 필러 · 뒤 모서리 · 뒤 창 바깥
      }, (p) => [p[0], 0.2, p[2] - 0.4]);
      // 지붕 가운데 마개 (위 · 안쪽 천장)
      const last = Pg[Pg.length - 1], c = [0, 1.789, (ghF(GH.yR) + ghR(GH.yR)) / 2];
      for (let j = 0; j < last.length; j++) { const a = last[j], b = last[(j + 1) % last.length]; tri(paint, c, a, b, P, [0, 1, 0]); }
      { const { L } = ring(1.712, 0.012), pl = [...L, ...L.slice(1, -1).reverse().map(([x, z]) => [-x, z])], g = new THREE.ShapeGeometry(new THREE.Shape(pl.map(([x, z]) => new THREE.Vector2(x, z)))); g.rotateX(Math.PI / 2); matte.add(g, mtx(0, 1.726, 0), 0x8a8d91); }   // 천장 (안에서 보이는 한 장)
    }
    // 캐빈 뒷벽 · 지붕 위 (세 번째 브레이크등 · 상어 지느러미 안테나 · 호박색 마커등 셋)
    paint.box(-HW + 0.03, 0.47, -0.36, HW - 0.03, 1.282, -0.33, P);
    paint.box(-0.12, 1.778, ghR(1.78) - 0.004, 0.12, 1.796, ghR(1.78) + 0.03, 0x6b1218);
    sideB(paint, [[-0.04, 1.784], [-0.13, 1.826], [-0.19, 1.836], [-0.22, 1.784]], 0.036, 0, P, 0.01);
    for (const x of [-0.16, 0, 0.16]) paint.box(x - 0.03, 1.782, ghF(1.745) - 0.15, x + 0.03, 1.796, ghF(1.745) - 0.12, 0xe0921e);
    // 캐빈과 적재함 사이 (어두운 틈)
    matte.box(-0.93, 0.5, -0.415, 0.93, 1.27, -0.362, DK);
    // 패널 틈 (문 앞 · 문 뒤 · 주유구) · 손잡이 · 미러 · 사이드 스텝
    for (const s of [1, -1]) {
      const xo = s * (HW + 0.0012), xl = s * (HW - 0.0038);
      gap(matte, [[xl, 0.48, 1.0], [xl, 1.0, 1.0]]); gap(matte, [[xo, 1.0, 1.0], [xo, 1.12, 1.0], [xo, 1.2, 1.07], [s * 0.94, 1.255, 1.1], [s * 0.9, 1.281, 1.12]]);
      gap(matte, [[xl, 0.48, -0.28], [xl, 1.0, -0.28]]); gap(matte, [[xo, 1.0, -0.28], [xo, 1.2, -0.28], [s * 0.94, 1.258, -0.28], [s * 0.9, 1.281, -0.28]]);
      // 손잡이 (문 뒤쪽) + 열쇠 구멍
      matte.box(s * (HW - 0.001), 1.098, -0.215, s * (HW + 0.003), 1.162, -0.045, DK); matte.box(s * HW, 1.113, -0.205, s * (HW + 0.017), 1.145, -0.06, BK);
      matte.box(s * HW, 1.12, -0.04, s * (HW + 0.006), 1.138, -0.026, 0x3a3d41);
      // 미러: 받침(삼각) · 팔 · 몸통(위 차체색 · 아래 검정) · 거울 · 방향지시등
      matte.box(s * 0.925, 1.282, 0.98, s * 0.975, 1.36, 1.1, BK); matte.box(s * 0.96, 1.34, 0.99, s * 1.0, 1.4, 1.035, BK);
      const mp = [[0.99, 0.95], [1.155, 0.955], [1.17, 0.975], [1.16, 1.02], [1.125, 1.045], [1.03, 1.05], [0.995, 1.03]].map(([x, z]) => [s * x, z]);
      pext(matte, s > 0 ? mp : mp.slice().reverse(), 1.33, 1.44, BK, 0.008); pext(paint, s > 0 ? mp : mp.slice().reverse(), 1.44, 1.53, P, 0.012);
      matte.box(s * 1.0, 1.345, 0.944, s * 1.15, 1.515, 0.95, 0x2a2c30); paint.box(s * 1.01, 1.355, 0.941, s * 1.14, 1.505, 0.944, 0xb4c3d0);   // 거울
      paint.box(s * 1.07, 1.333, 0.985, s * 1.145, 1.341, 1.035, 0xd9861b);
      // 사이드 스텝 (검은 발판 · 은색 끝 · 받침 셋)
      matte.box(s * 0.87, 0.37, -0.3, s * 1.015, 0.405, 0.98, BK); paint.box(s * 1.012, 0.368, -0.3, s * 1.024, 0.407, 0.98, SV);
      for (let k = 0; k < 4; k++) matte.box(s * 0.9, 0.405, -0.22 + k * 0.33, s * 1.0, 0.411, -0.08 + k * 0.33, 0x2e3034);
      for (const z of [-0.15, 0.35, 0.85]) matte.box(s * 0.82, 0.38, z - 0.03, s * 0.9, 0.47, z + 0.03, DK);
    }
    { const s = 1; gap(matte, [[s * (HW + 0.0012), 1.05, -0.62], [s * (HW + 0.0012), 1.17, -0.62], [s * (HW + 0.0012), 1.17, -0.8], [s * (HW + 0.0012), 1.05, -0.8], [s * (HW + 0.0012), 1.05, -0.62]]); }   // 주유구 (왼쪽)

    // ---------- 적재함: 앞벽 · 바닥(골 라이너) · 안벽 · 레일 덮개 · 바퀴 우물 위 벤치 · 고리 · 테일게이트 ----------
    paint.box(-0.92, YB, -0.46, 0.92, 1.28, -0.42, P);
    matte.box(-0.87, 0.8, -2.545, 0.87, 0.86, -0.46, LIN);
    for (const x of [-0.7, -0.5, -0.3, -0.1, 0.1, 0.3, 0.5, 0.7]) for (const [z0, z1] of Math.abs(x) > 0.25 ? [[-2.52, -2.04], [-1.27, -0.49]] : [[-2.52, -0.49]]) ribF(matte, x - 0.022, x + 0.022, 0.86, 0.872, z0, z1, 0x2d2e31);
    for (const s of [1, -1]) {
      matte.box(s * 0.858, 0.86, -2.545, s * 0.87, 1.266, -0.46, LIN);
      for (const z of [-0.62, -0.84, -1.06, -2.2, -2.4]) ribW(matte, s, s * 0.858, 0.008, 0.88, 1.22, z - 0.025, z + 0.025, 0x2b2c2f);
      matte.box(s * 0.862, 1.28, -2.6, s * 0.932, 1.294, -0.425, BK);                       // 레일 덮개
      // 바퀴 우물(안) + 쿠션 벤치 (적재함 탑승자 자리) + 등받이
      sideB(matte, [[-2.08, 0.86], [-1.12, 0.86], [-1.12, 0.905], [-1.18, 0.93], [-2.02, 0.93], [-2.08, 0.905]], 0.27, s * 0.725, LIN, 0.008, 1);
      matte.box(s * 0.3, 0.86, -1.98, s * 0.85, 0.905, -1.33, 0x1f2023);
      sideB(matte, [[-2.0, 0.905], [-1.32, 0.905], [-1.3, 0.93], [-1.34, 0.948], [-1.96, 0.948], [-2.0, 0.93]], 0.56, s * 0.575, 0x3b3530, 0.012, 1);
      for (const x of [0.36, 0.66]) tube(paint, [s * x, 0.95, -1.95], [s * x, 1.4, -1.74], 0.014, 0x2b2e33, 6);
      sideB(matte, [[-1.575, 1.08], [-1.615, 1.08], [-1.69, 1.42], [-1.65, 1.43]], 0.42, s * 0.51, 0x3b3530, 0.012, 1);
      // 고리 (바닥 모서리 · 레일 아래)
      for (const z of [-2.47, -0.54]) { matte.box(s * 0.845, 0.9, z - 0.03, s * 0.858, 0.95, z + 0.03, 0x3c3f44); tube(matte, [s * 0.84, 0.905, z - 0.02], [s * 0.84, 0.905, z + 0.02], 0.007, 0x6c7176, 4); }
    }
    matte.box(-0.93, 1.28, -0.468, 0.93, 1.294, -0.42, BK); matte.box(-0.858, 0.86, -0.472, 0.858, 1.266, -0.46, LIN);
    // 테일게이트 (바깥 도장 · 위 턱 · 손잡이 · 카메라 · 가상 글자 · 경첩 · 안쪽 라이너)
    paint.box(-0.862, 0.74, -2.6, 0.862, 1.265, -2.545, P); paint.box(-0.86, 1.2, -2.606, 0.86, 1.262, -2.6, P);
    matte.box(-0.862, 1.265, -2.605, 0.862, 1.282, -2.54, BK); matte.box(-0.858, 0.86, -2.545, 0.858, 1.262, -2.54, LIN);
    matte.box(-0.13, 1.13, -2.61, 0.13, 1.192, -2.6, BK); matte.box(-0.1, 1.142, -2.613, 0.1, 1.168, -2.608, DK);
    matte.box(-0.015, 1.114, -2.606, 0.015, 1.128, -2.6, 0x0f1012);
    text(paint, 'DROPWORKS', 0, 0.96, -2.6015, 0.072, -1, 0xc2c7cc);
    for (const s of [1, -1]) matte.box(s * 0.78, 0.74, -2.61, s * 0.84, 0.77, -2.56, DK);
    // 테일램프 (세로 · 적재함 옆 끝): 하우징 · 빨간 발광 띠 · 후진등 · 투명 덮개 · 옆 반사판
    for (const s of [1, -1]) {
      matte.box(s * 0.866, 0.78, -2.618, s * 0.962, 1.282, -2.598, DK);
      paint.box(s * 0.876, 0.8, -2.621, s * 0.954, 1.265, -2.617, 0x4a0a0d);
      tail.box(s * 0.926, 0.83, -2.626, s * 0.946, 1.25, -2.62, 0); for (const y of [0.83, 1.05, 1.235]) tail.box(s * 0.884, y, -2.626, s * 0.946, y + 0.015, -2.62, 0);
      paint.box(s * 0.886, 0.885, -2.624, s * 0.92, 0.99, -2.62, 0xd7dce0);
      sglass.box(s * 0.868, 0.79, -2.632, s * 0.96, 1.275, -2.628, 0xf0d0d0);
      tail.box(s * (HW + 0.001), 1.1, -2.55, s * (HW + 0.005), 1.14, -2.5, 0);
    }
    // 뒤 범퍼 (스텝 범퍼 · 위 발판 · 아래 검정 · 견인 리시버 · 번호판)
    pext(paint, [[-0.943, -2.48], [-0.94, -2.63], [-0.9, -2.72], [-0.78, -2.765], [-0.6, -2.775], [0.6, -2.775], [0.78, -2.765], [0.9, -2.72], [0.94, -2.63], [0.943, -2.48], [0.85, -2.48], [0.85, -2.6], [-0.85, -2.6], [-0.85, -2.48]], 0.5, 0.71, P, 0.013);
    matte.box(-0.34, 0.71, -2.775, 0.34, 0.717, -2.63, BK); for (const s of [1, -1]) matte.box(s * 0.62, 0.71, -2.76, s * 0.88, 0.717, -2.64, BK);
    for (let k = 0; k < 7; k++) matte.box(-0.32, 0.717, -2.765 + k * 0.02, 0.32, 0.721, -2.757 + k * 0.02, 0x2c2e31);
    matte.box(-0.8, 0.44, -2.72, 0.8, 0.505, -2.6, CL);
    matte.box(-0.04, 0.43, -2.77, 0.04, 0.5, -2.5, 0x202225); tube(paint, [-0.06, 0.465, -2.73], [0.06, 0.465, -2.73], 0.008, SV, 6);
    paint.box(-0.26, 0.565, -2.796, 0.26, 0.675, -2.789, 0xe8e8e2); matte.box(-0.268, 0.558, -2.792, 0.268, 0.682, -2.786, BK);
    text(paint, 'LDR 2740', 0, 0.62, -2.7975, 0.052, -1, 0x1d2a48);
    // ---------- 스포츠 롤바 (캐빈 뒤) + 위 LED 바(꺼짐) ----------
    { const hoop = smooth([[0.845, 1.29, -0.62], [0.82, 1.62, -0.62], [0.78, 1.82, -0.62], [0.62, 1.875, -0.62], [-0.62, 1.875, -0.62], [-0.78, 1.82, -0.62], [-0.82, 1.62, -0.62], [-0.845, 1.29, -0.62]], 2);
      sweep(paint, hoop, 0.033, 0x2b2e33, 6);
      for (const s of [1, -1]) { sweep(paint, [[s * 0.815, 1.68, -0.63], [s * 0.83, 1.5, -0.86], [s * 0.845, 1.3, -1.08]], 0.026, 0x2b2e33, 6); paint.box(s * 0.81, 1.294, -0.7, s * 0.89, 1.304, -0.54, 0x2b2e33); paint.box(s * 0.81, 1.294, -1.13, s * 0.89, 1.304, -1.03, 0x2b2e33); }
      matte.box(-0.5, 1.89, -0.66, 0.5, 1.945, -0.585, BK); for (let k = 0; k < 8; k++) paint.add(new THREE.PlaneGeometry(0.1, 0.043), mtx(-0.43 + k * 0.12, 1.9175, -0.583), 0xd5dade);
      for (const s of [1, -1]) matte.box(s * 0.44, 1.87, -0.64, s * 0.48, 1.89, -0.6, BK); }

    // ---------- 아래: 프레임 · 바닥 · 엔진룸 바닥 · 앞 서스펜션 · 뒤 차축과 판 스프링 · 추진축 · 배기 · 연료 탱크 · 스페어 · 캘리퍼 ----------
    const UC = 0x16171a, UC2 = 0x2a2c30;
    for (const s of [1, -1]) matte.box(s * 0.46, 0.36, -2.55, s * 0.53, 0.54, 2.45, UC);
    for (const z of [-2.45, -0.8, 0.9, 2.3]) matte.box(-0.46, 0.4, z - 0.04, 0.46, 0.5, z + 0.04, UC);
    matte.box(-0.86, 0.22, -0.33, 0.86, 0.47, 1.0, 0x131416);                        // 캐빈 바닥 판 (발 공간)
    matte.box(-0.6, 0.43, 1.0, 0.6, 0.5, 2.58, UC); matte.box(-0.3, 0.3, 1.4, 0.3, 0.43, 2.2, 0x222428);   // 엔진룸 바닥 · 엔진 아래 · 오일 팬
    ball(matte, 0.0, 0.33, ZF, 0.13, 0.1, 0.12, UC2, 7);                                 // 앞 디퍼렌셜 (4륜)
    for (const s of [1, -1]) {
      for (const [y0, y1] of [[0.34, 0.37], [0.5, 0.52]]) { rodO(matte, [s * 0.4, y0, ZF + 0.18], [s * 0.74, y1, ZF], 0.022, UC2, 4); rodO(matte, [s * 0.4, y0, ZF - 0.18], [s * 0.74, y1, ZF], 0.022, UC2, 4); }
      tube(matte, [s * 0.12, 0.35, ZF], [s * 0.74, 0.42, ZF], 0.03, UC, 6);              // 앞 구동축
      tube(matte, [s * 0.54, 0.45, ZF - 0.05], [s * 0.49, 0.78, ZF - 0.12], 0.035, 0x3a3d42, 6);   // 앞 쇼크 (코일오버)
    }
    tube(matte, [-0.8, 0.42, ZR], [0.8, 0.42, ZR], 0.045, UC2, 6);                        // 뒤 차축
    ball(matte, 0.06, 0.42, ZR, 0.14, 0.13, 0.12, UC2, 8); { const c = new THREE.CircleGeometry(0.1, 8); c.rotateY(Math.PI); matte.add(c, mtx(0.06, 0.42, ZR - 0.121), 0x3a3d42); }
    for (const s of [1, -1]) {
      const x = s * 0.53, lf = (k) => smooth([[x, 0.55 - k * 0.012, ZR - 0.68 + k * 0.12], [x, 0.49 - k * 0.012, ZR], [x, 0.55 - k * 0.012, ZR + 0.62 - k * 0.12]], 3);
      for (let k = 0; k < 2; k++) sweep(matte, lf(k), 0.03, 0x2d2f33, 4, { ell: [0.24, 1], up: [0, 1, 0] });
      for (const dz of [-0.06, 0.06]) tube(matte, [x - 0.03, 0.38, ZR + dz], [x + 0.03, 0.38, ZR + dz], 0.008, 0x4a4d52, 4);
      matte.box(x - 0.025, 0.36, ZR - 0.09, x + 0.025, 0.47, ZR + 0.09, 0x2d2f33);
      matte.box(x - 0.015, 0.52, ZR - 0.72, x + 0.015, 0.6, ZR - 0.64, UC);           // 섀클
      tube(matte, [s * 0.42, 0.44, ZR - 0.12], [s * 0.44, 0.66, ZR + 0.12], 0.028, 0x3a3d42, 6);   // 뒤 쇼크
    }
    tube(matte, [0, 0.36, 1.0], [0.05, 0.41, ZR + 0.12], 0.035, UC2, 6);                 // 추진축
    { const ex = smooth([[-0.2, 0.33, 1.3], [-0.32, 0.33, 0.6], [-0.6, 0.36, 0.0], [-0.6, 0.38, -0.55], [-0.58, 0.38, -1.2], [-0.6, 0.4, -2.0], [-0.7, 0.36, -2.4], [-0.72, 0.36, -2.62]], 2);
      sweep(matte, ex, 0.03, 0x2d2a28, 5); matte.box(-0.76, 0.32, -1.0, -0.56, 0.44, -0.55, 0x2a2826); tube(paint, [-0.72, 0.36, -2.6], [-0.72, 0.36, -2.66], 0.036, SV, 10); }
    matte.box(0.56, 0.34, -1.0, 0.84, 0.58, -0.47, 0x1d1e21);                              // 연료 탱크 (왼쪽)
    { const sp = new THREE.CylinderGeometry(0.38, 0.38, 0.22, 14); matte.add(sp, mtx(0, 0.27, -2.1), 0x18191b); const hb = new THREE.CircleGeometry(0.22, 10); hb.rotateX(Math.PI / 2); matte.add(hb, mtx(0, 0.159, -2.1), 0x2a2c30); }   // 스페어 타이어
    for (const [x, y, z] of wheelsPos) { const s = Math.sign(x); matte.add(new THREE.BoxGeometry(0.06, 0.05, 0.1), mtx(x - s * 0.002, y + 0.09, z - 0.09, -0.785, 0, 0), 0x3a3d42); }   // 캘리퍼

    // ---------- 실내 ----------
    const DS = 0x17181a, TR = 0x232529, ST = 0x1c1d20, SC = 0x2e3138;
    matte.box(-0.88, 0.22, -0.33, 0.88, 0.25, 1.0, 0x232427); matte.box(-0.14, 0.25, -0.2, 0.14, 0.42, 1.0, 0x232427);
    matte.add(new THREE.BoxGeometry(1.72, 0.03, 0.3), mtx(0, 0.38, 1.0, -0.95, 0, 0), 0x202124);   // 앞 발판 경사
    matte.add(side([[1.14, 1.27], [0.96, 1.315], [0.84, 1.315], [0.8, 1.29], [0.79, 1.12], [0.82, 1.0], [0.9, 0.9], [1.14, 0.9]], 1.72, 0), null, DS);   // 대시보드
    matte.add(side([[0.97, 1.31], [0.9, 1.372], [0.8, 1.37], [0.775, 1.33], [0.79, 1.305]], 0.44, 0.42), null, 0x161719);   // 계기판 후드
    matte.box(0.24, 1.2, 0.785, 0.6, 1.31, 0.793, 0x0b0c0e);
    for (const x of [0.33, 0.51]) { { const g = new THREE.RingGeometry(0.039, 0.047, 14); g.rotateY(Math.PI); matte.add(g, mtx(x, 1.258, 0.781), 0x8e9399); } matte.add(new THREE.BoxGeometry(0.035, 0.005, 0.002), mtx(x, 1.258, 0.782, 0, 0, 0.6), 0xc0392b); }
    matte.box(0.39, 1.225, 0.782, 0.45, 1.29, 0.784, 0x1e3a50);
    matte.add(new THREE.BoxGeometry(0.27, 0.15, 0.02), mtx(0, 1.245, 0.783, -0.2, 0, 0), 0x0f1012); matte.add(new THREE.BoxGeometry(0.24, 0.125, 0.004), mtx(0, 1.245, 0.771, -0.2, 0, 0), 0x1c3142);   // 가운데 화면
    for (const y of [1.21, 1.25, 1.285]) matte.add(new THREE.BoxGeometry(0.16 - (y - 1.21) * 0.6, 0.008, 0.003), mtx(-0.02, y, 0.768 - (y - 1.245) * 0.2, -0.2, 0, 0), 0x4c7a99);
    for (const x of [-0.07, 0.07]) matte.box(x - 0.055, 1.12, 0.782, x + 0.055, 1.16, 0.792, 0x0e0f10);
    for (const x of [-0.08, 0, 0.08]) { const k = new THREE.CircleGeometry(0.018, 8); k.rotateY(Math.PI); matte.add(k, mtx(x, 1.07, 0.775), 0x3a3d42); }
    for (const s of [1, -1]) matte.box(s * 0.68, 1.22, 0.787, s * 0.8, 1.27, 0.797, 0x0e0f10);
    matte.box(-0.86, 1.19, 0.787, 0.86, 1.2, 0.795, 0x6d7176); gap(matte, [[-0.7, 1.05, 0.803], [-0.3, 1.05, 0.803]]);
    // 콘솔 · 기어 레버 · 컵홀더
    matte.add(side([[0.9, 0.25], [0.9, 1.0], [0.78, 0.98], [0.55, 0.82], [0.25, 0.8], [-0.12, 0.83], [-0.2, 0.8], [-0.2, 0.25]], 0.26, 0), null, 0x222326);
    tube(matte, [0, 0.82, 0.52], [0, 0.93, 0.5], 0.012, 0x2a2c30, 6); ball(matte, 0, 0.945, 0.5, 0.025, 0.03, 0.03, 0x111214, 8); ball(matte, 0, 0.82, 0.52, 0.05, 0.02, 0.05, 0x111214, 8);
    for (const x of [-0.06, 0.06]) { const c = new THREE.CircleGeometry(0.035, 10); c.rotateX(-Math.PI / 2); matte.add(c, mtx(x, 0.803, 0.33), 0x0b0c0d); }
    // 핸들 (04_motion.js WHEEL.pickup = [0.42, 1.24, 0.72, 기울기 −0.5, 반지름 0.18]) · 스포크 셋 · 가운데 패드 · 기둥
    { const Mw = mtx(0.42, 1.24, 0.72, -0.5, 0, 0);
      matte.add(new THREE.TorusGeometry(0.18, 0.02, 4, 18), Mw, 0x141517);
      for (const [a, l] of [[0, 0.13], [Math.PI, 0.13], [-Math.PI / 2, 0.13]]) { const g = new THREE.BoxGeometry(l, 0.026, 0.014); g.translate(l / 2 + 0.05, 0, 0.012); g.rotateZ(a); matte.add(g, Mw, 0x1d1e21); }
      const hb = new THREE.CylinderGeometry(0.058, 0.064, 0.04, 10); hb.rotateX(Math.PI / 2); hb.translate(0, -0.008, 0.012); matte.add(hb, Mw, 0x1a1b1d);
      const em = new THREE.CircleGeometry(0.016, 10); em.rotateY(Math.PI); em.translate(0, -0.005, -0.009); matte.add(em, Mw, 0x8e9399);
      const c0 = new THREE.Vector3(0, 0, 0.03).applyMatrix4(Mw), c1 = new THREE.Vector3(0, 0, 0.17).applyMatrix4(Mw); tube(matte, c0.toArray(), c1.toArray(), 0.034, 0x161719, 8); }
    // 시트 (버킷 · 머리 받침) — 운전석 [0.42, 0.78, 0.22] (엉덩이 0.83) · 동승석 [−0.42, …]
    for (const s of [1, -1]) {
      const xc = s * 0.42;
      matte.box(xc - 0.2, 0.25, 0.0, xc + 0.2, 0.6, 0.42, 0x141516);
      matte.add(side([[0.5, 0.6], [0.515, 0.675], [0.49, 0.71], [0.1, 0.72], [0.03, 0.7], [0.03, 0.6]], 0.36, xc), null, SC);
      for (const sd of [1, -1]) matte.add(side([[0.47, 0.6], [0.485, 0.72], [0.44, 0.75], [0.06, 0.755], [0.0, 0.7], [0.0, 0.6]], 0.06, xc + sd * 0.21), null, ST);
      matte.add(side([[0.11, 0.7], [0.04, 1.08], [0.0, 1.42], [-0.1, 1.44], [-0.11, 1.08], [-0.05, 0.7]], 0.38, xc), null, SC);
      for (const sd of [1, -1]) matte.add(side([[0.15, 0.73], [0.09, 1.08], [0.035, 1.34], [-0.085, 1.36], [-0.1, 1.08], [-0.05, 0.73]], 0.06, xc + sd * 0.22), null, ST);
      matte.add(side([[0.025, 1.48], [0.025, 1.62], [0.0, 1.66], [-0.085, 1.66], [-0.1, 1.48]], 0.26, xc), null, ST);
      for (const dx of [-0.07, 0.07]) rodO(matte, [xc + dx, 1.42, -0.04], [xc + dx, 1.49, -0.04], 0.006, 0x8e9399, 3);
      // 도어 트림 (팔걸이 · 손잡이 · 스피커 · 창 스위치)
      matte.box(s * 0.87, 0.5, -0.27, s * 0.925, 1.262, 1.02, TR); matte.box(s * 0.865, 1.24, -0.27, s * 0.9, 1.28, 1.02, 0x45484d);
      matte.box(s * 0.82, 0.92, 0.12, s * 0.87, 0.97, 0.72, 0x3a3d41); matte.box(s * 0.86, 1.06, 0.72, s * 0.872, 1.09, 0.84, 0x8e9399);
      const spk = new THREE.CircleGeometry(0.075, 12); spk.rotateY(-s * Math.PI / 2); matte.add(spk, mtx(s * 0.868, 0.64, 0.78), 0x151617);
      matte.box(s * 0.815, 0.972, 0.42, s * 0.85, 0.978, 0.56, 0x101113);
      // 해가리개
      matte.add(new THREE.BoxGeometry(0.5, 0.012, 0.16), mtx(s * 0.42, 1.728, ghF(1.73) - 0.1, -0.25, 0, 0), 0x6d7075);
    }
    matte.box(-0.9, 0.25, -0.33, 0.9, 1.282, -0.31, 0x2a2c30);    // 캐빈 뒷벽 안쪽
    matte.box(-0.06, 1.66, ghF(1.7) - 0.05, 0.06, 1.7, ghF(1.7) - 0.03, 0x161719);  // 실내 거울
    matte.box(-0.6, 0.5, 1.02, 0.6, 0.9, 1.1, 0x1a1b1d);                              // 대시 아래 패널
    return { paint, matte, sglass, lamp, tail, W, wheelsPos };
  }

  // ============================================================
  // 멀리서 보는 간략 모양 (같은 윤곽 · 같은 색)
  // ============================================================
  function lowModel(B) {
    const lp = new VB(), lm = new VB(), lg = new VB(), ll = new VB(), lt = new VB(), aF = archPts(ZF, 6), aR = archPts(ZR, 6);
    lp.add(side([[1.0, YB], ...aF, [2.62, YB], [2.62, yT(2.62)], [2.46, yT(2.46)], [1.14, 1.28], [1.0, 1.28]], 1.91, 0), null, P);
    for (const s of [1, -1]) {
      lp.add(side([[-0.36, 0.47], [1.0, 0.47], [1.0, 1.28], [-0.36, 1.28]], 0.04, s * 0.935), null, P);
      lp.add(side([[-2.6, YB], ...aR, [-0.42, YB], [-0.42, 1.28], [-2.6, 1.28]], 0.09, s * 0.91), null, P);
      tube(lp, [s * 0.88, 1.28, 1.14], [s * 0.82, 1.75, 0.66], 0.04, P, 4); lp.box(s * 0.83, 1.28, -0.34, s * 0.905, 1.75, -0.22, P);
      lp.box(s * 1.03, 1.35, 0.95, s * 1.13, 1.53, 1.03, P);
      for (const [zc, A] of [[ZF, aF], [ZR, aR]]) { lm.add(side([...A.map(([z, y]) => [z + (z - zc) * 0.16, y + (y - 0.45) * 0.17]), ...A.slice().reverse()], 0.05, s * 0.98), null, 0x1b1c1f); lm.box(s * 0.6, YB, zc - 0.5, s * 0.94, 0.93, zc + 0.5, 0x111214); }
      lm.box(s * 0.87, 0.37, -0.3, s * 1.015, 0.405, 0.98, BK);
      lm.add(side([[0.5, 0.6], [0.5, 0.72], [0.1, 0.72], [0.0, 1.44], [-0.1, 1.44], [-0.05, 0.6]], 0.38, s * 0.42), null, 0x3c3f45); lp.box(s * 0.55, 1.28, -0.345, s * 0.86, 1.75, -0.325, P);
      lm.box(s * 0.3, 0.86, -1.98, s * 0.85, 0.958, -1.32, 0x3b3530);
      ll.box(s * 0.515, 0.985, 2.62, s * 0.79, 1.17, 2.645, 0); lt.box(s * 0.876, 0.8, -2.63, s * 0.954, 1.265, -2.6, 0);
    }
    lp.box(-0.955, 0.47, -0.36, 0.955, 1.28, -0.33, P);
    lp.add(side([[0.64, 1.745], [0.6, 1.786], [-0.3, 1.786], [-0.33, 1.745]], 1.68, 0), null, P);
    lp.box(-0.86, 0.74, -2.6, 0.86, 1.265, -2.545, P); lp.box(-0.92, YB, -0.46, 0.92, 1.28, -0.42, P);
    lp.box(-0.95, 0.6, 2.6, 0.95, 0.79, 2.74, P); lp.box(-0.95, 0.5, -2.78, 0.95, 0.71, -2.6, P);
    tube(lp, [-0.83, 1.29, -0.62], [-0.8, 1.86, -0.62], 0.035, 0x2b2e33, 4); tube(lp, [0.83, 1.29, -0.62], [0.8, 1.86, -0.62], 0.035, 0x2b2e33, 4); tube(lp, [-0.8, 1.86, -0.62], [0.8, 1.86, -0.62], 0.035, 0x2b2e33, 4);
    lm.box(-0.5, 0.8, 2.62, 0.5, 1.19, 2.65, 0x2a2d31); lm.box(-0.92, 0.44, 2.45, 0.92, 0.6, 2.71, CL); lm.box(-0.8, 0.44, -2.72, 0.8, 0.5, -2.6, CL);
    lm.box(-0.7, 0.24, -2.4, 0.7, 0.48, 2.4, 0x131416); lm.box(-0.87, 0.8, -2.545, 0.87, 0.86, -0.46, LIN);
    lm.box(-0.86, 0.9, 0.8, 0.86, 1.31, 1.12, 0x1d1e21); lm.box(-0.86, 1.272, 1.12, 0.86, 1.293, 1.2, BK);
    // 유리: 앞 · 옆 · 뒤 (평면 넷)
    const wsP = [[-0.84, 1.3, 1.13], [0.84, 1.3, 1.13], [0.79, 1.73, 0.7], [-0.79, 1.73, 0.7]]; quad(lg, ...wsP, GL, [0, 0.7, 1]); quad(lg, ...wsP.slice().reverse(), GL, [0, -0.7, -1]);
    for (const s of [1, -1]) { const sp = [[s * 0.89, 1.3, 1.0], [s * 0.89, 1.3, -0.2], [s * 0.84, 1.71, -0.2], [s * 0.84, 1.71, 0.6]]; quad(lg, ...sp, GL, [s, 0, 0]); quad(lg, ...sp.slice().reverse(), GL, [-s, 0, 0]); }
    const rp = [[-0.55, 1.33, -0.336], [0.55, 1.33, -0.336], [0.55, 1.7, -0.322], [-0.55, 1.7, -0.322]]; quad(lg, ...rp, GL, [0, 0, -1]); quad(lg, ...rp.slice().reverse(), GL, [0, 0, 1]);
    B.paint.lo = lp; B.matte.lo = lm; B.sglass.lo = lg; B.lamp.lo = ll; B.tail.lo = lt;
  }

  function pickup() {
    const B = build(); lowModel(B);
    return { paint: B.paint, matte: B.matte, sglass: B.sglass, lamp: B.lamp, tail: B.tail, wheel: B.W.tire, rim: B.W.rim, rimMat: 'metal', wheels: B.wheelsPos, wr: 0.42 };
  }
  return { pickup, archPts, wheels };
})();
VehModels.addType('pickup', () => PickupKit.pickup());
