// ============================================================
// 05_models_vskin_ardente.js — v41 엡실론 ARDENTE RS (EP-V005) — UAZ 자리 슈퍼 SUV (자체 디자인 · 승인 콘셉트 uaz_concept_v2)
//  · 비율: 길이 4.95 m(보이는 바퀴 z +1.40 / −1.36 — 물리 바퀴보다 18 cm 바깥) · 차체 색은 어깨(벨트라인)까지, 위는 검은 유리 집 · 지붕은 뒷좌석 머리 뒤에서 가파르게 떨어짐(1.96 m)
//    낮은 보닛 · 크게 누운 앞유리 · 넓은 육각 아치(광택 검정 플레어) · 날카로운 어깨 주름 하나 · 문 아래 깎은 홈 · 카본 사이드 스커트
//  · 차체 = 길이 방향 단면 로프트 두 개: 아래 몸통(바닥 · 휠 우물 · 플레어 · 옆 · 주름 · 어깨 · 벨트 + 보닛 / 뒤 덱) · 유리 집(A 필러 · 지붕 · 앞뒤 유리 · 검은 C 필러 윗면)
//    벨트 ~ 창틀 사이 옆 띠(옆 유리 · B 필러 · 쪽창 기둥)는 옆 윤곽 그대로 면 위에 펴 붙임 (경계가 계단 없이 정확)
//  · 뒤 (2026-12-21 개편 — 쿠페 SUV): 지붕이 뒷좌석 머리 뒤(z −1.30)부터 빠르게 누운 패스트백 유리로 떨어져 짧고 낮은 덱(1.53 m · 전 1.60~1.67)으로 ·
//    넓게 부푼 엉덩이(뒤 바퀴 위 어깨) 아래가 꼬리로 갈수록 말려 들어감 · 유리 집은 지붕부터 C 필러까지 검게(차체 색은 어깨에서 끝나 낮아 보임)
//  · v41.4 공력 · 성격 개편 (「얌전한 고급 SUV 같다 → 더 스포츠카다운 슈퍼 SUV」 — 다섯 가지 지적 + 쐐기 · 깎은 면):
//    - 옆: 창 윗선이 B 필러 뒤로 곧게 떨어져 쪽창 끝에서 뾰족하게(C 필러 아래 휜 꺾임 없음) · 벨트는 뒤로 곧게 오르는 쐐기 · 어깨는 두 평면(날카로운 주름 둘)
//      · 가장 넓은 곳이 어깨 주름(아래로 곧게 들어감) · 아치 사이 검은 아래 덮개가 문턱부터 깎은 홈 윗선까지 뒤로 높아지며 뒷문 아래 깊은 흡입구로 흘러듦
//      · 앞 펜더 배출구 · 뒤 엉덩이 배출구 · 뒷문 흡입구는 모두 차체를 정말 잘라 판 공동(기운 루버 · 카본 날 · 차체 색 입술) · 카본 스커트 날(빨간 바깥 선)
//    - 앞 (2차 — 「픽업 그릴 같다」): 앞면이 보닛 끝(2.3)에서 꺾여 앞으로 내민 턱 · 스플리터까지 21° 누운 쐐기(옆에서 보면 뾰족) · 램프 사이 가는 윗 틈 · 차체 색 코 날
//      · 가운데 입 = 모서리를 깎은 넓은 육각(아래가 넓음 · 14 cm 공동 · 고운 대각 그물 · 가는 카본 날 하나) · 바깥 흡입구 = 램프 갈고리 아래 끝까지 오르는 큰 사다리꼴
//        (안쪽 선이 가운데 아래로 비스듬히 · 13 cm 공동 · 그물 · 비스듬한 카본 날 하나 · 바깥 벽 세로 LED 날) · 그 사이 차체 색 기둥이 아래로 좁아짐
//      · 구멍 테는 두꺼운 노란 테 대신 차체 판이 공동 속으로 9 mm 접혀 드는 가는 입술 · 가늘고 각진 램프(갈고리 주간등) · 보닛 능선 둘
//    - 뒤: 지붕 끝 립 스포일러 + 덱 위 액티브 윙(얇은 카본 블레이드 하나 · mov.wing) · 더 가는 화살 테일램프(LED 날 둘 · 안쪽 갈매기 빛길) · 배기 넷이 디퓨저 골 속(카본 다리 · 키 큰 지느러미)
//    - 바퀴: 단조 Y 10스포크(오목 · 건메탈 + 깎은 은빛 · 노란 핀라인)
//  · 도색 갈고리: 차체 색 면은 모두 'body' 묶음(정점 색 흰색 — 05_models_vpaint.js 가 고른 색 · 고급 도색 · 무늬를 그림) · 카본 · 검정은 gloss · 크롬 · 티타늄은 chrome
//  · 앞: 갈고리 LED 헤드램프(작은 프로젝터 둘 · 빛길 · 호박색 순차 방향등 · 크롬 테) · 윗 틈 · 코 날 · 육각 입 · 사다리꼴 바깥 흡입구(그물 · 코너 LED 날) · 주차 센서 둘 · 에어 커튼 · 카본 스플리터와 카나드 둘
//  · 뒤: 엉덩이 모서리로 감겨 끝이 화살촉으로 모이는 테일램프(LED 날 둘 · 갈매기 빛길 · 호박 순차 셋 · 후진) 사이를 잇는 가는 검은 빛 띠와 빨간 선 · 방패 엠블럼 · ARDENTE 글자 · 손잡이 · 카메라 ·
//    광택 검정 아래 판(육각 그물 · 들어간 번호판 자리 · 견인 고리 덮개 · 센서) · 모서리 바람 출구(판 공동) · 반사등 · 디퓨저 골 속 티타늄 배기 넷 · 트윌 카본 디퓨저(키 큰 지느러미 여덟 · 가운데 안개등)
//  · 날개: 덱 위 액티브 윙(빨간 거니 립 · 칼날 끝판 · 카본 기둥과 광택 램 · 셋째 브레이크등 brake2) · 지붕 끝 립 스포일러 · 덱 끝 덕테일 립(차체 색 · 카본 뒷전)
//  · 실내: 버킷 시트 넷(VEH_TYPES.uaz.seats) · 대시(검은 유리 화면 판 — 08_vehicle_eps.js 계기판 · 가운데 화면) · 핸들(04_motion.js WHEEL.uaz) · 콘솔 · 문 안쪽 판 · 지붕 안감
//  · 바퀴: 23인치급 단조 Y 10스포크(건메탈 + 깎은 면 · 광택 테 · 노란 핀라인 · 센터 록 너트) · 구멍 뚫린 카본 세라믹 디스크 · 차체 색 10피스톤 캘리퍼(차체에 붙음)
//  · 08_vehicle_eps.js 약속: fx(hl0~2 · bar0 · amber · emb · tail · brake · amb) · mov.wing(fx.brake2) · efx(kind 'ardente') — 연출은 08_vehicle_eps_ardente.js
//  · 실제 자동차 회사 · 브랜드의 이름 · 로고 · 모양은 쓰지 않는다 (방패 'A' 와 지어낸 글자만)
// ============================================================
(() => {
  const { VB, mtx } = VehModels.kit, MK = MotoKit, V3 = THREE.Vector3;
  const _c = new THREE.Color();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  const mixC = MK.mixC;
  const nz = (v, d) => (v === null || v === undefined ? d : v);   // 없으면 d (예전 브라우저에서도 읽히게 — 널 병합 연산자 대신)
  function tri(vb, a, b, c, col, want, na, nb, nc) {
    let n = cross(sub(b, a), sub(c, a)); const L = len(n); if (L < 1e-10) return; n = mul(n, 1 / L);
    if (want && dot(n, want) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; n = mul(n, -1); }
    put(vb, a, na || n, col); put(vb, b, nb || n, col); put(vb, c, nc || n, col);
  }
  const quad = (vb, a, b, c, d, col, want, na, nb, nc, nd) => { tri(vb, a, b, c, col, want, na, nb, nc); tri(vb, a, c, d, col, want, na, nc, nd); };
  // 여덟 꼭짓점 상자 (A 아래 고리 · B 위 고리, 같은 순서)
  function hexa(vb, A, B, col, colTop) {
    const c = mul(A.concat(B).reduce((s, p) => add(s, p), [0, 0, 0]), 1 / 8), f = (p, q, r, s, cc) => { const m = mul(add(add(p, q), add(r, s)), 0.25); quad(vb, p, q, r, s, cc, sub(m, c)); };
    f(A[0], A[1], A[2], A[3], col); f(B[0], B[1], B[2], B[3], colTop === undefined ? col : colTop);
    for (let i = 0; i < 4; i++) f(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], col);
  }
  // 단조 3차 보간 (넘침 없이): 키 [[z, 값], …] → f(z)
  function mono(keys) {
    const n = keys.length, X = keys.map((k) => k[0]), Y = keys.map((k) => k[1]), d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (x) => {
      if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
      let i = 0; while (x > X[i + 1]) i++;
      const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }
  // 격자 → 삼각형: P[i][j] · ring(닫힌 고리) · cell(i, j) → [VB, 색, 평면?] | null · sharp[j] 꺾이는 줄(법선을 위 · 아래 따로) · ref [i, j, 바깥 벡터]
  function emit(P, ring, cell, sharp, ref) {
    const nu = P.length, nv = P[0].length, far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 1e-5;
    const nb = (i, j, d) => { const row = P[i], p = row[j]; for (let k = 1; k <= 5; k++) { let jj = j + d * k; if (ring) jj = (jj + nv) % nv; else if (jj < 0 || jj >= nv) break; if (far(row[jj], p)) return row[jj]; } return p; };
    const nu2 = (i, j, d) => { const p = P[i][j]; for (let k = 1; k <= 3; k++) { const ii = i + d * k; if (ii < 0 || ii >= nu) break; if (far(P[ii][j], p)) return P[ii][j]; } return p; };
    const raw = (i, j, mode) => cross(sub(nu2(i, j, 1), nu2(i, j, -1)), sub(mode >= 0 ? nb(i, j, 1) : P[i][j], mode <= 0 ? nb(i, j, -1) : P[i][j]));
    const sg = dot(raw(ref[0], ref[1], 0), ref[2]) >= 0 ? 1 : -1;
    const nAt = (i, j, mode) => { const n = raw(i, j, mode), L = len(n); return L < 1e-10 ? null : mul(n, sg / L); };
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < (ring ? nv : nv - 1); j++) {
      const k = cell(i, j); if (!k) continue;
      const [vb, col, flat] = k, j1 = (j + 1) % nv, a = P[i][j], b = P[i + 1][j], c = P[i + 1][j1], d = P[i][j1];
      const fn = cross(sub(c, a), sub(d, b)), fl = len(fn); if (fl < 1e-10) continue;
      const f = mul(fn, sg / fl), m0 = sharp[j] ? 1 : 0, m1 = sharp[j1] ? -1 : 0;
      const na = flat ? f : nAt(i, j, m0) || f, nb2 = flat ? f : nAt(i + 1, j, m0) || f, nc = flat ? f : nAt(i + 1, j1, m1) || f, nd = flat ? f : nAt(i, j1, m1) || f;
      quad(vb, a, b, c, d, col, f, na, nb2, nc, nd);
    }
  }
  // fn(t) 로 지은 VB 를 행렬 m 으로 옮겨 dst 에
  function xf(dst, m, fn) {
    const t = new VB(); fn(t); const nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3();
    for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); dst.p.push(v.x, v.y, v.z); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm).normalize(); dst.n.push(v.x, v.y, v.z); dst.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); }
  }
  // 평면 원판 · 고리 (가운데 o · 법선 n · 위 up · 반지름 rx ry · r0 > 0 이면 고리 · a0 시작 각)
  function disc(vb, o, n, up, rx, ry, col, seg = 14, r0 = 0, a0 = 0) {
    const U = nrm(cross(up, n)), V = nrm(cross(n, U)), P = (a, r) => add(o, add(mul(U, Math.cos(a) * rx * r), mul(V, Math.sin(a) * ry * r)));
    for (let k = 0; k < seg; k++) { const a = a0 + k / seg * TAU, b = a0 + (k + 1) / seg * TAU; if (r0 > 0) quad(vb, P(a, r0), P(a, 1), P(b, 1), P(b, r0), col, n); else tri(vb, o, P(a, 1), P(b, 1), col, n); }
  }
  // 점 목록을 잇는 얇은 띠 (패널 틈 · 몰딩): pts [{p, n}]
  function ribbon(vb, pts, w, col) {
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], t = nrm(sub(B.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, B.n)), w / 2);
      quad(vb, sub(A.p, sa), add(A.p, sa), add(B.p, sb), sub(B.p, sb), col, A.n, A.n, A.n, B.n, B.n);
    }
  }
  // 점 안 · 밖 (다각형 [[u, v], …])
  function inPoly(u, v, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > v) !== (b[1] > v) && u < (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  // ---------- 블록 글꼴 (가로 2 · 세로 4 칸 획) — 지어낸 글자만 ----------
  const FONT = {
    A: [[0, 0, 1, 4], [1, 4, 2, 0], [0.45, 1.6, 1.55, 1.6]], R: [[0, 0, 0, 4], [0, 4, 1.6, 4], [1.6, 4, 2, 3.4], [2, 3.4, 2, 2.6], [2, 2.6, 1.6, 2], [1.6, 2, 0, 2], [0.9, 2, 2, 0]],
    D: [[0, 0, 0, 4], [0, 4, 1.3, 4], [1.3, 4, 2, 3.2], [2, 3.2, 2, 0.8], [2, 0.8, 1.3, 0], [1.3, 0, 0, 0]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]],
    N: [[0, 0, 0, 4], [0, 4, 2, 0], [2, 0, 2, 4]], T: [[0, 4, 2, 4], [1, 4, 1, 0]], S: [[2, 4, 0, 4], [0, 4, 0, 2], [0, 2, 2, 2], [2, 2, 2, 0], [2, 0, 0, 0]],
    V: [[0, 4, 1, 0], [1, 0, 2, 4]], '0': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], '5': [[2, 4, 0, 4], [0, 4, 0, 2.2], [0, 2.2, 2, 2.2], [2, 2.2, 2, 0], [2, 0, 0, 0]], '-': [[0.4, 2, 1.6, 2]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]],
  };
  //  글자: 가운데 o · 읽는 방향 U · 위 V · 법선 n · 글자 높이 h · sp 글자 사이 배율
  function text(vb, str, h, o, U, Vv, n, col, wt = 0.8, sp = 1) {
    const g = h / 4, adv = 3.3 * g * sp, th = wt * g, u0 = -((str.length - 1) * adv + 2 * g) / 2, P = (u, v) => add(add(o, mul(n, 0.0012)), add(mul(U, u), mul(Vv, v)));
    for (let i = 0; i < str.length; i++) for (const [x0, y0, x1, y1] of FONT[str[i]] || []) {
      const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2;
      quad(vb, P(ax - dx - dy, ay - dy + dx), P(bx + dx - dy, by + dy + dx), P(bx + dx + dy, by + dy - dx), P(ax - dx + dy, ay - dy - dx), col, n);
    }
  }

  // ============================================================
  // ARDENTE RS — 형상 (단면 표 · 아치 · 면 묻기)
  // ============================================================
  const S = (() => {
    // 뒤 (2026-12-21 후면 개편): 유리 끝 ZRG 를 뒤로(−2.12 → −2.25) — 지붕이 뒷머리 뒤(−1.3)부터 빠르게 떨어지는 패스트백 · 짧고 낮은 덱(1.67 → 1.53) · 낮춘 어깨(벨트 1.49 → 1.43)
    const WX = 0.81, WY = 0.44, WR = 0.44, WZ = [1.4, -1.36], INX = 0.6, ZN = 2.495, ZT = -2.455, ZWS = 1.14, ZRG = -2.25, FLE = 0.06, FLO = 0.032, TB = 0.45;
    const T = {
      // 바닥 높이 · 평면 반폭(가운데 높이) · 어깨 주름 · 벨트(어깨 윗선 = 유리 밑 · 보닛 옆 · 덱 옆) · 벨트 x
      yb0: [[ZT, 0.47], [-2.43, 0.42], [-2.38, 0.33], [-2.3, 0.262], [-2.2, 0.25], [2.4, 0.25], [2.47, 0.268], [ZN, 0.31]],
      w: [[ZT, 0.64], [-2.445, 0.8], [-2.42, 0.9], [-2.37, 0.98], [-2.25, 1.04], [-2.1, 1.068], [-1.8, 1.088], [-1.5, 1.092], [-1.05, 1.07], [-0.75, 1.035], [-0.45, 1.005], [0.4, 1.0], [0.8, 1.04], [1.1, 1.078], [1.55, 1.075], [1.85, 1.052], [2.05, 1.036], [2.28, 1.008], [2.38, 0.955], [2.44, 0.875], [2.475, 0.77], [ZN, 0.6]],
      yc: [[ZT, 1.08], [-2.43, 1.17], [-2.38, 1.2], [-2.2, 1.215], [-1.6, 1.212], [-0.8, 1.192], [0.4, 1.142], [1.6, 1.092], [2.0, 1.065], [2.14, 1.035], [2.3, 0.945], [2.34, 0.85], [2.38, 0.75], [2.42, 0.645], [2.46, 0.54], [ZN, 0.44]],   // v41.4 앞 2차: 앞 모서리도 쐐기로 (턱에서 뒤로 누움)
      belt: [[ZT, 1.1], [-2.44, 1.24], [-2.42, 1.31], [-2.39, 1.37], [-2.33, 1.418], [-2.2, 1.458], [-2.0, 1.474], [-1.7, 1.474], [-1.35, 1.466], [-0.5, 1.44], [1.02, 1.398], [1.14, 1.37], [1.52, 1.245], [1.95, 1.122], [2.14, 1.065], [2.3, 0.975], [2.34, 0.88], [2.38, 0.78], [2.42, 0.675], [2.46, 0.57], [ZN, 0.465]],
      bx: [[ZT, 0.52], [-2.43, 0.7], [-2.38, 0.79], [-2.3, 0.845], [-2.12, 0.862], [-1.6, 0.875], [-0.6, 0.885], [0.3, 0.875], [0.7, 0.85], [1.02, 0.8], [1.14, 0.77], [1.5, 0.86], [1.9, 0.94], [2.14, 0.965], [2.3, 0.915], [2.4, 0.83], [2.46, 0.68], [ZN, 0.48]],
      // 보닛 가운데 높이 · 카본 띠 바깥 · 안 x
      hc: [[ZWS, 1.37], [1.52, 1.258], [1.95, 1.132], [2.14, 1.078], [2.24, 1.032], [2.3, 0.99], [2.34, 0.89], [2.38, 0.785], [2.42, 0.68], [2.46, 0.575], [ZN, 0.475]],   // v41.4 앞 2차: 보닛 끝(2.3)에서 꺾여 턱(ZN 0.31~0.475)까지 곧게 누운 앞면 (21° · 쐐기)
      bo: [[ZWS, 0.48], [2.3, 0.38], [ZN, 0.36]], bi: [[ZWS, 0.15], [2.3, 0.135], [ZN, 0.13]],
      // 유리 집: 지붕 · 앞유리 · 뒷유리 가운데 높이(덱 뒤로 이어짐) · 지붕 끝 반폭 · 지붕 가로 굽음
      //  뒤: 뒷머리(z −1.238 · y 1.895)까지는 1.944 그대로 → 패스트백 유리 → ZRG(1.545) → 거의 평평한 짧은 덱 → 덕테일 끝(−2.43)에서 날카롭게 꺾여 뒷면
      rf: [[ZT, 1.12], [-2.452, 1.27], [-2.446, 1.4], [-2.438, 1.468], [-2.428, 1.505], [-2.415, 1.522], [-2.4, 1.529], [-2.36, 1.532], [-2.3, 1.535], [ZRG, 1.545], [-2.15, 1.612], [-2.0, 1.712], [-1.85, 1.805], [-1.7, 1.872], [-1.55, 1.917], [-1.3, 1.944], [-0.75, 1.962], [-0.15, 1.954], [0.02, 1.938], [0.14, 1.908], [0.24, 1.865], [0.4, 1.78], [ZWS, 1.37]],
      xr: [[ZT, 0.45], [-2.44, 0.6], [-2.4, 0.68], [-2.33, 0.7], [ZRG, 0.645], [-2.0, 0.575], [-1.8, 0.55], [-1.6, 0.56], [-1.3, 0.6], [-0.75, 0.635], [0.0, 0.632], [0.14, 0.625], [ZWS, 0.77]],
      cr: [[ZT, 0.004], [-2.4, 0.012], [ZRG, 0.02], [-1.6, 0.04], [0.14, 0.04], [0.5, 0.03], [ZWS, 0.0]],
      // 창틀(DLO) 위 끝: 앞은 A 필러 아래 선(앞유리와 나란히) · 뒤는 지붕 아래 — 옆 띠 위 끝 (뒤: 쪽창이 뾰족하게 줄고 C 필러 윗선이 덱으로 흘러내림)
      dl: [[ZT, 1.0], [-2.4, 1.24], [-2.33, 1.3], [ZRG, 1.36], [-2.15, 1.41], [-2.02, 1.468], [-1.4, 1.742], [-0.9, 1.852], [-0.4, 1.888], [0.1, 1.885], [0.2, 1.862], [0.6, 1.627], [1.02, 1.398], [ZWS, 1.32]],
    };
    const F = {}; for (const k in T) F[k] = mono(T[k]);
    // ---------- 아치 (육각 — 콘셉트 arch(zc, e)) ----------
    const hexPts = (zc, e) => [[zc + 0.62 + e, 0.0], [zc + 0.62 + e, 0.25], [zc + 0.6 + e, 0.62 + e * 0.4], [zc + 0.4 + e * 0.6, 0.95 + e], [zc - 0.38 - e * 0.6, 0.955 + e], [zc - 0.58 - e, 0.64 + e * 0.4], [zc - 0.6 - e, 0.25], [zc - 0.6 - e, 0.0]];
    function archTop(z, e) {
      for (const zc of WZ) { const H = hexPts(zc, e); if (z > H[0][0] || z < H[7][0]) continue; for (let k = 1; k < 6; k++) { const a = H[k], b = H[k + 1]; if (z <= a[0] && z >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - z) / ((a[0] - b[0]) || 1); } return 0.25; }
      return null;
    }
    // 문 아래 깎은 홈 (위 끝 · 아래 끝 · 깊이)
    const SQT = mono([[-0.92, 0.935], [-0.555, 0.826], [-0.174, 0.732], [0.209, 0.656], [0.58, 0.6]]), SQB = mono([[-0.86, 0.62], [-0.5, 0.53], [-0.2, 0.495], [0.2, 0.47], [0.58, 0.46]]);
    const sqDepth = (z) => (z > 0.6 || z < -0.95 ? 0 : 0.03 * sstep(0.6, 0.36, z) * sstep(-0.9, -0.72, z));
    // ---------- 아래 몸통 반 단면 (+x 쪽, 바닥 가운데 → 벨트 → (보닛 · 덱) 윗면 가운데) ----------
    const NLOW = 17;   // 벨트까지 줄 수 (0 바닥 … 16 벨트)
    const sideAt = (z, y, W, b, yc) => { const ym = clamp(0.62, b + 0.14, yc - 0.1), tk = z < -1.98 ? 0.045 * sstep(-1.98, -2.38, z) * Math.pow(clamp((yc - y) / Math.max(0.1, yc - b), 0, 1), 1.3) : 0; return (y < ym ? W - 0.026 - 0.075 * Math.pow(clamp((ym - y) / Math.max(0.1, ym - b), 0, 1), 1.2) : W - 0.026 * clamp((yc - y) / Math.max(0.05, yc - ym), 0, 1)) - tk; };   // v41.4: 가장 넓은 곳이 어깨 주름 — 아래로 곧게 들어감(깎은 면)   // tk: 뒤 바퀴 뒤 — 주름 아래가 꼬리로 갈수록 안으로 (엉덩이가 도드라짐)
    // 유리 집 반 단면 (창틀 → 지붕 가운데) + 옆 띠(벨트 → 창틀)
    const sideCab = (z, y) => F.bx(z) - TB * (y - F.belt(z));
    const yEdge = (z) => F.rf(z) - F.cr(z);
    const dRow = (z) => clamp(F.dl(z), F.belt(z), yEdge(z) - 0.02);
    function cabRows(z) {
      const yb = F.belt(z), yd = dRow(z), xd = sideCab(z, yd), ye = yEdge(z), xe = Math.min(F.xr(z), xd - 0.004), cr = F.cr(z), rf = F.rf(z), h = ye - yd;
      const band = [[F.bx(z), yb], [sideCab(z, (yb + yd) / 2), (yb + yd) / 2]];
      const P = [[xd, yd], [xd - 0.006 - (xd - xe) * 0.25, yd + h * 0.55], [xe, ye], [xe * 0.78, rf - cr * 0.45], [xe * 0.5, rf - cr * 0.16], [xe * 0.22, rf - cr * 0.03], [0, rf]];
      return { band, P };
    }
    function lowHalf(z, lo, noArch) {
      const b = F.yb0(z), W = F.w(z), yb = F.belt(z), xb = Math.min(F.bx(z), W - 0.04), yc = Math.min(F.yc(z), yb - 0.035), P = [], K = [], row = (x, y, k) => { P.push([x, y]); K.push(k); };
      const sx = (y) => sideAt(z, y, W, b, yc);
      const A = noArch ? null : archTop(z, 0), Fy = noArch ? null : archTop(z, FLE);
      const fo = Fy !== null ? FLO * (A !== null ? 1 : sstep(0, 0.02, Math.min(...WZ.map((zc) => Math.min(Math.abs(z - zc - 0.62 - FLE), Math.abs(z - zc + 0.6 + FLE)))))) : 0;
      const ysk = Math.min(0.425, b + 0.6 * (yc - b));
      row(0, b, 'u');
      let L;   // 옆면 아래 시작 높이
      if (A !== null) { row(INX, b, 'w'); row(INX, A, 'w'); row(INX, A, 'w'); row(sx(A) + fo, A, 'l'); L = A; }
      else if (Fy !== null) { row(W - 0.15, b, 'u'); row(sx(b) - 0.02 + fo, b + 0.003, 'r'); row(sx(b) + fo, b + 0.012, 'r'); row(sx(b + 0.03) + fo, b + 0.03, 'l'); L = b + 0.03; }
      else { row(W - 0.15, b, 'u'); row(sx(b) - 0.04, b + 0.012, 'r'); row(sx(b + 0.05) - 0.012, b + 0.05, 'r'); row(sx(ysk), ysk, 'sk'); L = ysk; }
      // 플레어 윗 끝 (바깥 턱 → 차체 면)
      const qT = SQT(z), dq = sqDepth(z);
      if (Fy !== null) { row(sx(Fy) + fo, Fy, 'f1'); row(sx(Fy + 0.002), Fy + 0.002, 'f2'); L = Fy + 0.002; }
      else { const top = Math.max(L + 0.02, Math.min(qT, yc - 0.1)), y1 = L + (top - L) * 0.3, y2 = L + (top - L) * 0.55; row(sx(y1), y1, 's'); row(sx(y2), y2, 's'); }
      // 홈: 아래 끝에서 0 → 위 끝 바로 아래가 가장 깊고 위 끝에서 차체 면으로 꺾임
      const useQ = dq > 0.0005 && qT > L + 0.04 && qT < yc - 0.06;
      if (useQ) { const y7 = Math.max(L + 0.01, Math.min(SQB(z), qT - 0.03)); row(sx(y7), y7, 's'); row(sx(qT - 0.004) - dq, qT - 0.004, 'q2'); row(sx(qT + 0.003), qT + 0.003, 'q1'); }
      else { const ya = Math.max(L + 0.012, Math.min(qT, yc - 0.12)), y7 = L + (ya - L) * 0.5; row(sx(y7), y7, 's'); row(sx(ya), ya, 's'); row(sx(ya + 0.006), ya + 0.006, 's'); }
      const y8 = P[P.length - 1][1];
      for (const f of [0.4, 0.75]) { const y = y8 + (yc - y8) * f; row(sx(y), y, 's'); }
      row(W, yc, 'k');
      // 어깨: 주름 → 벨트 (위로 갈수록 눕는 둥근 면)
      const Wk = W, D = Wk - xb, H = yb - yc;   // v41.4: 두 평면(완만한 어깨 턱 → 가파른 윗면) · 꺾임 둘 다 날카롭게
      row(Wk - D * 0.26, yc + H * 0.13, 'h'); row(Wk - D * 0.52, yc + H * 0.26, 'h2'); row(Wk - D * 0.76, yc + H * 0.63, 'h');
      row(xb, yb, 'b');
      // 윗면 (보닛 · 덱 — 유리 집 구간은 덱과 같은 식으로 채워 두고 그리지 않음)
      if (z >= ZWS) {
        const hc = F.hc(z), xo = F.bo(z), xi = F.bi(z), hy = (x) => { const dome = 0.012 * (1 - sstep(xi - 0.03, xi, x)), fall = -0.025 * Math.pow(clamp(x / xb, 0, 1), 2); return hc + dome + fall + (yb - (hc - 0.025)) * sstep(xb - 0.12, xb, x); };
        const xk = xo + 0.075, rk = 0.014 * sstep(2.47, 2.3, z);   // v41.4 보닛 능선 (램프 안 끝에서 앞유리까지 곧게 · 2 cm 솟은 접힌 선)
        for (const x of [xb - 0.05, xk, xo, xo - (xo - xi) * 0.34, xo - (xo - xi) * 0.67, xi, 0.055, 0]) row(x, hy(x) + (x === xk ? rk : 0), x === xo || x === xi || x === xk ? 'bd' : 't');
      } else { const C = cabRows(z); for (const [x, y] of C.band.slice(1).concat(C.P)) row(x, y, 't'); }
      return { P, K };
    }
    // 바깥면 묻기 (아치 없는 단면 · 기억)
    const HQ = new Map();
    const halfQ = (z) => { const key = Math.round(z * 2000); let h = HQ.get(key); if (!h) { const zz = key / 2000; h = lowHalf(zz, false, true).P; if (zz < ZWS && zz > ZRG) h = h.slice(0, NLOW); HQ.set(key, h); } return h; };
    function sideX(z, y) { const H = halfQ(z); let best = null; for (let j = 0; j < H.length - 1; j++) { const a = H[j], b = H[j + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && Math.abs(b[1] - a[1]) > 1e-6) { const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); if (best === null || x > best) best = x; } } return best; }
    function topY(z, x) { const H = halfQ(z), ax = Math.abs(x); let best = null; for (let j = NLOW - 1; j < H.length - 1; j++) { const a = H[j], b = H[j + 1]; if ((a[0] - ax) * (b[0] - ax) <= 0 && Math.abs(b[0] - a[0]) > 1e-6) { const y = a[1] + (b[1] - a[1]) * (ax - a[0]) / (b[0] - a[0]); if (best === null || y > best) best = y; } } return best; }
    const HC = new Map(), closedQ = (z) => { const key = Math.round(z * 2000); let c = HC.get(key); if (!c) { const H = halfQ(z); c = H.concat([[0, H[H.length - 1][1]]]); HC.set(key, c); } return c; };
    const inside = (z, x, y) => (z > ZN || z < ZT ? false : inPoly(Math.abs(x), y, closedQ(z)));
    // 앞 · 뒤 면 (x, y 에서 z 방향으로 쏴 처음 만나는 면) — end 1 앞 · −1 뒤
    const FZ = new Map(), FZH = [null, null, null];
    function faceZ(end, x, y) {
      const key = end * 1e9 + Math.round(Math.abs(x) * 4000) * 1e4 + Math.round(y * 4000); let r = FZ.get(key); if (r !== undefined) return r;
      const z0 = end > 0 ? ZN : ZT; let a = z0, b = null;
      const h = FZH[end + 1];   // 바로 앞에 물은 점 근처부터 (이웃한 점은 면도 가까움)
      if (h !== null && h !== undefined) { const ha = h + end * 0.015, hb = h - end * 0.015; if ((end > 0 ? ha <= z0 : ha >= z0) && !inside(ha, x, y) && inside(hb, x, y)) { a = ha; b = hb; } }
      if (b === null) for (let k = 1; k <= 36; k++) { const z = z0 - end * k * 0.02; if (inside(z, x, y)) { b = z; break; } a = z; }
      if (b === null) r = null; else { for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (inside(m, x, y)) b = m; else a = m; } r = (a + b) / 2; }
      FZ.set(key, r); if (r !== null) FZH[end + 1] = r; return r;
    }
    const sidePt = (sd, z, y, off = 0) => {
      const e = 0.006, x = sideX(z, y) || 0, gy = ((sideX(z, y + e) || x) - (sideX(z, y - e) || x)) / (2 * e), gz = ((sideX(z + e, y) || x) - (sideX(z - e, y) || x)) / (2 * e);
      const n = nrm([1, -gy, -gz]); return { p: [sd * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [sd * n[0], n[1], n[2]] };
    };
    const topPt = (z, x, off = 0) => {
      const e = 0.006, y = topY(z, x) || 0, gx = ((topY(z, x + e) || y) - (topY(z, x - e) || y)) / (2 * e), gz = ((topY(z + e, x) || y) - (topY(z - e, x) || y)) / (2 * e);
      const n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n };
    };
    const FP = new Map();   // 같은 점(칸 모서리 · 선 끝)을 여러 번 묻는 일이 많아 기억
    const facePt = (end, x, y, off = 0) => {
      const key = (((end + 1) * 1e5 + Math.round((x + 2) * 1e4)) * 1e5 + Math.round(y * 1e4)) * 1e4 + Math.round(off * 1e5); let R = FP.get(key); if (R !== undefined) return R; R = facePt0(end, x, y, off); FP.set(key, R); return R;
    };
    const facePt0 = (end, x, y, off) => {
      const e = 0.006, z = faceZ(end, x, y); if (z === null) return null; const zx = (nz(faceZ(end, x + e, y), z) - nz(faceZ(end, x - e, y), z)) / (2 * e), zy = (nz(faceZ(end, x, y + e), z) - nz(faceZ(end, x, y - e), z)) / (2 * e);
      const n = nrm([-end * zx, -end * zy, end]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n };
    };
    // 면 위 다각형 (pt(u, v) → {p, n}) — 칸(cell) 격자로 잘라 면 곡률을 따라 붙임: sub 0 그대로 · 1 = 8 cm · 2 = 4 cm · 3 = 2.5 cm 칸 · [cu, cv] 직접
    function clipRect(P, x0, y0, x1, y1) {
      let out = P;
      for (const [ax, lim, ge] of [[0, x0, 1], [0, x1, 0], [1, y0, 1], [1, y1, 0]]) {
        const inp = out; out = []; if (inp.length < 3) return [];
        const ins = (p) => (ge ? p[ax] >= lim : p[ax] <= lim);
        for (let i = 0; i < inp.length; i++) { const a = inp[i], b = inp[(i + 1) % inp.length], ia = ins(a), ib = ins(b); if (ia) out.push(a); if (ia !== ib) { const t = (lim - a[ax]) / (b[ax] - a[ax]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
      }
      return out.filter((p, i) => { const q = out[(i + 1) % out.length]; return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 1e-7; });
    }
    function decal(vb, pts, pt, col, sub = 1) {
      const put1 = (poly) => {
        if (poly.length < 3) return; let T; try { T = THREE.ShapeUtils.triangulateShape(poly.map(([u, v]) => new THREE.Vector2(u, v)), []); } catch (e) { return; }
        const M = poly.map(([u, v]) => pt(u, v));
        for (const t of T) {
          const A = M[t[0]], B = M[t[1]], C = M[t[2]]; if (!A || !B || !C) continue;
          const cc = typeof col === 'function' ? col((poly[t[0]][0] + poly[t[1]][0] + poly[t[2]][0]) / 3, (poly[t[0]][1] + poly[t[1]][1] + poly[t[2]][1]) / 3) : col;
          tri(vb, A.p, B.p, C.p, cc, add(add(A.n, B.n), C.n), A.n, B.n, C.n);
        }
      };
      const cs = Array.isArray(sub) ? sub : sub ? [[0, 0.08, 0.04, 0.025][sub], [0, 0.08, 0.04, 0.025][sub]] : null;
      if (!cs) return put1(pts);
      let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity; for (const [u, v] of pts) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      const nu = Math.max(1, Math.ceil((u1 - u0) / cs[0] - 1e-6)), nv = Math.max(1, Math.ceil((v1 - v0) / cs[1] - 1e-6)), du = (u1 - u0) / nu, dv = (v1 - v0) / nv;
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) put1(clipRect(pts, u0 + i * du, v0 + j * dv, u0 + (i + 1) * du, v0 + (j + 1) * dv));
    }
    const sideD = (sd, off) => (z, y) => sidePt(sd, z, y, off);
    const cabD = (sd, off) => (z, y) => { const e = 0.005, x = sideCab(z, y), gz = (sideCab(z + e, y) - sideCab(z - e, y)) / (2 * e), n = nrm([1, TB, -gz]); return { p: [sd * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [sd * n[0], n[1], n[2]] }; };
    const faceD = (end, off) => (x, y) => facePt(end, x, y, off);
    const topD = (off) => (x, z) => topPt(z, x, off);
    const ringOf = (H, z) => { const n = H.length, o = []; for (let j = 0; j < n; j++) o.push([H[j][0], H[j][1], z]); for (let j = n - 2; j >= 1; j--) o.push([-H[j][0], H[j][1], z]); return o; };
    // ---------- 단면 자리 (곡률이 큰 곳 촘촘히 · 아치 꼭짓점 정확히) ----------
    function stations(lo) {
      const z = [], seg = (a, b, n) => { for (let i = 0; i <= n; i++) z.push(a + (b - a) * i / n); };
      if (lo) {   // 멀리서: 아치 꼭짓점 · 끝 모양만
        z.push(ZT, -2.446, -2.43, -2.37, -2.31, ZRG, -2.08, -1.85, -1.6, -0.4, 0, 0.4, ZWS, 2.3, 2.42, 2.475, ZN);
        for (const zc of WZ) { for (const p of [...hexPts(zc, 0).slice(1, 7), ...hexPts(zc, FLE).slice(1, 7)]) z.push(p[0]); z.push(zc); }
        z.sort((a, b) => a - b); return z.filter((v, i) => i === 0 || v - z[i - 1] > 0.0025);
      }
      z.push(ZT, -2.452, -2.446, -2.438, -2.428, -2.415, -2.4, -2.38, -2.355, -2.33, -2.3, -2.26);
      for (const zc of WZ) {
        const H0 = hexPts(zc, 0), H1 = hexPts(zc, FLE);
        for (const p of [H0[1], H0[6], H1[1], H1[6]]) z.push(p[0], p[0] + 0.004, p[0] - 0.004);
        for (const p of [H0[2], H0[3], H0[4], H0[5], H1[2], H1[3], H1[4], H1[5]]) z.push(p[0]);
        seg(zc - 0.38, zc + 0.4, 5);
      }
      seg(WZ[1] + 0.7, WZ[0] - 0.68, 10); seg(-2.26, WZ[1] - 0.67, 3); seg(WZ[0] + 0.7, 2.3, 3);
      z.push(2.29, 2.31, 2.335, 2.36, 2.385, 2.41, 2.435, 2.46, 2.48, ZN);   // v41.4 앞 2차: 곧게 누운 앞면 — 고르게
      z.push(ZWS, ZWS + 0.04, ZRG, ZRG + 0.03, 0.58, 0.6, -0.92, -0.95, -1.98, -2.1, -2.18);
      z.sort((a, b) => a - b); return z.filter((v, i) => i === 0 || v - z[i - 1] > 0.0025);
    }
    return { F, T, WZ, WX, WY, WR, INX, ZN, ZT, ZWS, ZRG, FLE, TB, NLOW, lowHalf, cabRows, sideCab, yEdge, dRow, archTop, hexPts, sideX, topY, faceZ, inside, sidePt, topPt, facePt, decal, sideD, cabD, faceD, topD, ringOf, stations, SQT, SQB, sqDepth };
  })();
  // ============================================================
  // ARDENTE RS — 차체 · 유리 집 로프트, 옆 띠
  // ============================================================
  const PAINT = 0xffffff, PSH = 0xd4d4d4, BLK = 0x0b0c0e, CF = 0x17181b, GLT = 0x2a3340, GAP = 0x020203;
  // 아래 몸통 로프트 (o: bd 도색 · gl 광택 검정/카본 · mt 무광)
  const LO_ROWS = [0, 1, 2, 4, 5, 6, 9, 12, 14, 16, 17, 18, 20, 22, 24];   // 멀리서 쓰는 단면 줄 (원래 번호)
  const yDS = mono([[-2.46, 0.5], [-2.2, 0.49], [-1.98, 0.25]]);       // 옆 디퓨저 윗선 (뒤 바퀴 뒤 아래 모서리 — 광택 검정 · 위는 차체 색 엉덩이가 감쌈)
  function bodyLoft(o, lo) {
    const { stations, lowHalf, ringOf, archTop, ZWS, ZRG, FLE } = S, zs = stations(lo), P = [], KD = [], R = lo ? LO_ROWS : null;
    for (const z of zs) { const h = lowHalf(z, lo); P.push(ringOf(R ? R.map((r) => h.P[r]) : h.P, z)); KD.push(R ? R.map((r) => h.K[r]) : h.K); }
    const n = KD[0].length, nv = 2 * n - 2, hr = (j) => (j < n ? j : 2 * n - 2 - j), RI = (j) => (R ? R[j] : j);
    const SH = { k: 1, b: 1, l: 1, f1: 1, f2: 1, q2: 1, q1: 1, sk: 1, bd: 1, h2: 1 }, mid = KD[Math.floor(KD.length / 2)], sharp = []; for (let j = 0; j < nv; j++) sharp.push(!!SH[KD[0][hr(j)]] || !!SH[mid[hr(j)]]);
    const isFl = (i) => KD[i].indexOf('f1') >= 0;
    emit(P, true, (i, j) => {
      const a = hr(j), b = hr((j + 1) % nv), r0 = Math.min(RI(a), RI(b)), zc = (zs[i] + zs[i + 1]) / 2, K4 = [KD[i][a], KD[i][b], KD[i + 1][a], KD[i + 1][b]];
      if (K4.includes('w')) return [o.mt, 0x0a0a0c, true];                                   // 바퀴 우물
      if (r0 === 0) return [o.mt, 0x101113, true];                                            // 바닥
      if (r0 >= 16) {                                                                          // 윗면
        if (zc > ZWS) return r0 >= 19 && r0 <= 21 && zc < 2.31 ? [o.gl, CF] : [o.bd, PAINT];  // 보닛 (카본 띠 자리는 검게 — 트윌 · 배출구는 덧댐)
        if (zc < ZRG) return [o.bd, PAINT];                                                    // 뒤 덱 · C 필러 밑
        if (!lo) return null;                                                                  // 유리 집 구간: 비움 (유리 집 로프트 · 옆 띠가 덮음)
        if (r0 <= 17) return zc < -1.99 || (zc < -0.5 && zc > -0.57) || (zc < -1.4 && zc > -1.445) ? [o.gl, BLK] : [o.sg, GLT];   // 멀리서: 옆 띠 (v41.4 쪽창이 −2.0 에서 뾰족하게 끝남)
        if (r0 <= 19) return [o.gl, BLK];                                                       //   A 필러 · 지붕 테 · C 필러
        return zc > ZWT || zc < ZRT ? [o.sg, GLT] : [o.gl, BLK];                               //   앞 · 뒤 유리 · 지붕
      }
      if (r0 <= 5 && (isFl(i) || isFl(i + 1)) && archTop(zc, FLE) !== null) return [o.gl, BLK];   // 플레어 (아치 테)
      if (zc < -1.98) { const ym = (P[i][a][1] + P[i][b][1] + P[i + 1][a][1] + P[i + 1][b][1]) / 4; if (ym < yDS(zc)) return [o.gl, BLK]; }   // 옆 디퓨저
      if (r0 <= 3) return [o.gl, zc > -0.74 && zc < 0.8 ? CF : BLK];                          // 문턱 아래(카본 스커트) · 범퍼 아래
      if (zc > -0.66 && zc < 0.72 && r0 >= 4 && r0 <= 8) return [o.gl, 0x131416];                // v41.4: 아치 사이 검은 아래 덮개 — 문턱부터 문 아래 깎은 홈 윗선까지 (뒤로 갈수록 높아지는 쐐기가 옆 흡입구로 흘러듦 · 차체 색이 낮아 보이게)
      if (K4[0] === 'q2' || K4[1] === 'q2') return [o.bd, PSH];                                // 홈 속 윗 끝 (그늘진 도색)
      return [o.bd, PAINT];
    }, sharp, [zs.findIndex((z) => z > 0), R ? 7 : 10, [1, 0, 0]]);
    for (const [i, dz] of [[P.length - 1, 1], [0, -1]]) { const Rg = P[i], z = Rg[0][2], c = [0, (Rg[n - 1][1] + Rg[0][1]) / 2, z]; for (let j = 0; j < nv; j++) tri(o.bd, c, Rg[j], Rg[(j + 1) % nv], PAINT, [0, 0, dz]); }
  }
  // 유리 집 로프트: 창틀 → A 필러 · 지붕 테 · C 필러 윗면 → 앞유리 · 지붕(파노라마 유리) · 뒷유리
  const ZWT = 0.17, ZRT = -1.6;
  function cabinLoft(o, lo) {
    const { cabRows, ZWS, ZRG } = S;
    let zs = [];
    if (lo) zs = [ZRG, -1.95, -1.8, ZRT, -1.2, -0.6, 0, ZWT, 0.45, 0.8, ZWS];
    else { for (let i = 0; i <= 34; i++) zs.push(ZRG + (ZWS - ZRG) * i / 34); zs.push(ZWT, ZWT - 0.03, ZWT + 0.04, ZRT, ZRT - 0.03, ZRT + 0.03, ZRG + 0.03, ZWS - 0.03, 0.04, -1.18, -1.15, 0.01, -2.0, -2.06, -2.12, -2.18, -1.7, -1.66, -1.76, -1.84); }
    zs.sort((a, b) => a - b); zs = zs.filter((v, i) => i === 0 || v - zs[i - 1] > 0.004);
    const P = []; for (const z of zs) { const H = cabRows(z).P, r = []; for (let j = 0; j < H.length; j++) r.push([H[j][0], H[j][1], z]); for (let j = H.length - 2; j >= 0; j--) r.push([-H[j][0], H[j][1], z]); P.push(r); }
    const n = 7, nv = 2 * n - 1, hOf = (j) => (j < n - 1 ? j : 2 * n - 3 - j), sharp = []; for (let j = 0; j < nv; j++) { const h = j < n ? j : 2 * n - 2 - j; sharp.push(h === 0 || h === 2); }
    emit(P, false, (i, j) => {
      const zc = (zs[i] + zs[i + 1]) / 2, h = hOf(j);
      if (h <= 1) return [o.gl, BLK];                                                          // A 필러 · 지붕 테 · (뒤) C 필러 윗면 (검은 유리 집)
      if (zc > ZWT) return lo ? [o.sg, GLT] : zc > ZWS - 0.03 || zc < ZWT + 0.04 ? [o.gl, BLK] : [o.sg, GLT];   // 앞유리 (위 · 아래 검은 띠)
      if (zc < ZRT) return lo ? [o.sg, GLT] : zc > ZRT - 0.03 || zc < ZRG + 0.03 ? [o.gl, BLK] : [o.sg, GLT];   // 뒷유리 (위 · 아래 검은 띠)
      if (!lo && h >= 3 && zc < 0.04 && zc > -1.18) return [o.gl, 0x141a24];                  // 파노라마 유리 지붕 (짙은 유리 — 위에서 실내가 비치지 않게)
      return [o.gl, BLK];
    }, sharp, [zs.findIndex((z) => z > -0.6), 6, [0, 1, 0]]);
    return zs;
  }
  // 옆 띠 (벨트 → 창틀): 앞문 유리 · B 필러 · 뒷문 유리 · 쪽창 기둥 · 쪽창 · 차체 색 C 필러 — 옆 윤곽 그대로 유리 집 면 위에
  function sideBand(o, sd, lo) {
    const { F, dRow, cabD, decal, ZRG } = S, belt = F.belt, smp = (a, b, f, n) => { const o2 = []; for (let k = 0; k <= n; k++) { const z = a + (b - a) * k / n; o2.push([z, f(z)]); } return o2; };
    const zF = 1.02, pane = (z0, z1) => [...smp(z0, z1, belt, lo ? 2 : 8), ...smp(z1, z0, dRow, lo ? 2 : 8)];
    const D = cabD(sd, 0), sub = lo ? 0 : [0.16, 0.2];
    // v41.4: 창 윗선이 B 필러 뒤로 곧게 떨어져 쪽창 끝에서 벨트와 뾰족하게 만남 (C 필러 아래 꺾임 · 휜 끝 없음) — 그 뒤 · 위는 유리 집 로프트의 광택 검정 C 필러
    let zP = -1.6; while (zP > ZRG && dRow(zP - 0.005) > belt(zP - 0.005) + 0.0005) zP -= 0.005;
    decal(o.sg, pane(-0.5, zF), D, GLT, sub);
    decal(o.sg, [...smp(-1.4, -0.57, belt, lo ? 2 : 8), ...smp(-0.57, -1.373, dRow, lo ? 2 : 8)], D, GLT, sub);
    decal(o.gl, pane(-0.57, -0.5), D, BLK, [1, 0.2]); decal(o.gl, [[-1.4, belt(-1.4)], [-1.445, belt(-1.445)], [-1.418, dRow(-1.418)], [-1.373, dRow(-1.373)]], D, BLK, [1, 0.2]);   // B 필러 · 쪽창 기둥(뒤로 누움)
    decal(o.sg, [...smp(zP, -1.445, belt, lo ? 2 : 6), ...smp(-1.418, zP, dRow, lo ? 2 : 8).slice(0, -1)], D, GLT, sub);   // 뾰족한 쪽창
    return zP;
  }
  // 지붕 안감 (지붕 안쪽 — 옆 유리로 들여다봐도 하늘이 비치지 않게)
  function headliner(mt) {
    const zs = []; for (let i = 0; i <= 18; i++) zs.push(ZRT + 0.03 + (ZWT - 0.05 - ZRT - 0.03) * i / 18);
    const P = zs.map((z) => { const H = S.cabRows(z).P, r = []; for (let j = 1; j < H.length; j++) r.push([H[j][0] * 0.97, H[j][1] - 0.011, z]); for (let j = H.length - 2; j >= 1; j--) r.push([-H[j][0] * 0.97, H[j][1] - 0.011, z]); return r; });
    emit(P, false, () => [mt, 0x1b1b1e], [], [9, 5, [0, -1, 0]]);
  }

  // ============================================================
  // ARDENTE RS — 조립 도구
  // ============================================================
  const both = (fn) => { fn(1); fn(-1); };
  const RED = 0xff2430, HLC = 0xe4f0ff, AMBR = 0xffa01e, GD = 0xdcb85e, TI = 0xa6abb2, CHR = 0xe2e6ea, CFA = 0x1f2024, CFB = 0x0f1013, MESH = 0x2c2e33;
  const twill = (i, j) => (((i + j) & 3) < 2 ? CFA : CFB);   // 2×2 트윌 카본 (대각 줄무늬)
  // 격자 붙이기: f(u, v) → {p, n} | null · col(i, j) | 색
  function grid(vb, nu, nv, f, col) {
    const G = []; for (let i = 0; i <= nu; i++) { const r = []; for (let j = 0; j <= nv; j++) r.push(f(i / nu, j / nv)); G.push(r); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1]; if (!a || !b || !c || !d) continue;
      const cc = typeof col === 'function' ? col(i, j) : col; if (cc === null) continue;
      quad(vb, a.p, b.p, c.p, d.p, cc, add(add(a.n, b.n), add(c.n, d.n)), a.n, b.n, c.n, d.n);
    }
  }
  // 유리 집 윗면 높이 (cabRows 단면을 x 로 읽음 — 지붕 · 앞뒤 유리 · 뒤 덱)
  function cabTop(z, x) { const P = S.cabRows(z).P, ax = Math.abs(x); for (let j = 0; j < P.length - 1; j++) { const a = P[j], b = P[j + 1]; if ((a[0] - ax) * (b[0] - ax) <= 0 && Math.abs(b[0] - a[0]) > 1e-6) return a[1] + (b[1] - a[1]) * (ax - a[0]) / (b[0] - a[0]); } return P[0][1]; }
  const cabPt = (z, x, off = 0) => { const e = 0.006, y = cabTop(z, x), gx = (cabTop(z, x + e) - cabTop(z, x - e)) / (2 * e), gz = (cabTop(z + e, x) - cabTop(z - e, x)) / (2 * e), n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n }; };
  const dens = (pts, step = 0.02, closed = false) => { const o = [], n = pts.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = pts[i], b = pts[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let s = 0; s < k; s++) o.push([a[0] + (b[0] - a[0]) * s / k, a[1] + (b[1] - a[1]) * s / k]); } o.push(closed ? pts[0] : pts[n - 1]); return o; };
  const bez = (p0, p1, p2, p3, n) => { const o = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; o.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]); } return o; };
  const line = (vb, pts, pt, w, col) => { const q = pts.map(([u, v]) => pt(u, v)).filter(Boolean); if (q.length > 1) ribbon(vb, q, w, col); };
  const mirX = (P) => P.map(([x, y]) => [-x, y]);
  const inset = (P, d) => { const cx = P.reduce((s, p) => s + p[0], 0) / P.length, cy = P.reduce((s, p) => s + p[1], 0) / P.length; return P.map(([x, y]) => { const dx = cx - x, dy = cy - y, L = Math.hypot(dx, dy) || 1; return [x + dx / L * d, y + dy / L * d]; }); };
  // 면 위 도드라진 판: pt(u, v, off) → {p, n} · (u0, v0)–(u1, v1) · 두께 t · nu × nv 조각 (면 곡률을 따름)
  function slabOn(vb, pt, u0, v0, u1, v1, t, col, colS, nu = 1, nv = 1) {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const c = [[i / nu, j / nv], [(i + 1) / nu, j / nv], [(i + 1) / nu, (j + 1) / nv], [i / nu, (j + 1) / nv]].map(([u, v]) => [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v]);
      const A = c.map(([u, v]) => pt(u, v, -0.004)), B = c.map(([u, v]) => pt(u, v, t)); if (A.some((q) => !q) || B.some((q) => !q)) continue;
      hexa(vb, A.map((q) => q.p), B.map((q) => q.p), colS === undefined ? col : colS, col);
    }
  }
  // 2D 다각형을 축 방향으로 밀어낸 덩어리 — ax 'x': (u, v) = (z, y) · 'y': (x, z) · 'z': (x, y) — 둘레 법선은 꺾임이 40° 안이면 부드럽게
  function prism(vb, poly, a0, a1, ax, col, colS) {
    const M = ax === 'x' ? (u, v, a) => [a, v, u] : ax === 'y' ? (u, v, a) => [u, a, v] : (u, v, a) => [u, v, a], AX = M(0, 0, 1), sg = Math.sign(a1 - a0), n = poly.length;
    for (const t of THREE.ShapeUtils.triangulateShape(poly.map(([u, v]) => new THREE.Vector2(u, v)), [])) for (const [a, s] of [[a1, sg], [a0, -sg]]) tri(vb, M(poly[t[0]][0], poly[t[0]][1], a), M(poly[t[1]][0], poly[t[1]][1], a), M(poly[t[2]][0], poly[t[2]][1], a), col, mul(AX, s));
    let A2 = 0; for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; A2 += a[0] * b[1] - b[0] * a[1]; }
    const en = poly.map((a, i) => { const b = poly[(i + 1) % n], du = b[0] - a[0], dv = b[1] - a[1], L = Math.hypot(du, dv) || 1; return A2 > 0 ? [dv / L, -du / L] : [-dv / L, du / L]; });
    const sm = (x, y) => (x[0] * y[0] + x[1] * y[1] > 0.77 ? nrm(M(x[0] + y[0], x[1] + y[1], 0)) : M(x[0], x[1], 0));
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], e = en[i], na = sm(e, en[(i - 1 + n) % n]), nb = sm(e, en[(i + 1) % n]); quad(vb, M(a[0], a[1], a0), M(b[0], b[1], a0), M(b[0], b[1], a1), M(a[0], a[1], a1), colS === undefined ? col : colS, M(e[0], e[1], 0), na, nb, nb, na); }
  }
  // ---------- 공기 길 도구 (v41.4 — 흡입구 · 배출구를 차체에 정말 뚫음 · FULMINE R 과 같은 방식) ----------
  //  투영면 f(X, Y) → 차체 표면 점 [x, y, z] | null · f.ax = 보는 쪽 (앞 · 뒤 · 옆)
  const projF = (end) => { const f = (X, Y) => { const q = S.facePt(end, X, Y, 0); return q ? q.p : null; }; f.ax = [0, 0, end]; return f; };
  const projS = (sd) => { const f = (Z, Y) => { const x = S.sideX(Z, Y); return x === null ? null : [sd * x, Y, Z]; }; f.ax = [sd, 0, 0]; return f; };
  //  볼록 다각형 Q 로 vb 의 삼각형(ok(법선, 가운데)인 것만)을 잘라 안쪽을 버림 — 투영 pr(점) → [u, v] · 바깥 조각은 무게중심 보간으로 다시 나눔
  const halfP = (P, fn) => { const o = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], fa = fn(a), fb = fn(b); if (fa >= 0) o.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return o; };
  function cutHole(vb, pr, Q, ok) {
    let A = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) Q = Q.slice().reverse();
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of Q) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const E = Q.map((a, i) => { const b = Q[(i + 1) % Q.length]; return (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); });
    const P = vb.p, N = vb.n, C = vb.c, op = [], on = [], oc = [];
    for (let t = 0; t < P.length; t += 9) {
      const keep = () => { for (let k = 0; k < 9; k++) { op.push(P[t + k]); on.push(N[t + k]); oc.push(C[t + k]); } };
      const a = [P[t], P[t + 1], P[t + 2]], b = [P[t + 3], P[t + 4], P[t + 5]], c = [P[t + 6], P[t + 7], P[t + 8]], fn = cross(sub(b, a), sub(c, a)), l = len(fn);
      if (l < 1e-12 || !ok(mul(fn, 1 / l), mul(add(add(a, b), c), 1 / 3))) { keep(); continue; }
      const T = [pr(a), pr(b), pr(c)];
      if (Math.max(T[0][0], T[1][0], T[2][0]) <= u0 || Math.min(T[0][0], T[1][0], T[2][0]) >= u1 || Math.max(T[0][1], T[1][1], T[2][1]) <= v0 || Math.min(T[0][1], T[1][1], T[2][1]) >= v1) { keep(); continue; }
      const d = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (T[1][1] - T[0][1]); if (Math.abs(d) < 1e-14) { keep(); continue; }
      const pieces = []; let rest = T;
      for (const e of E) { const o2 = halfP(rest, (p) => -e(p)); if (o2.length >= 3) pieces.push(o2); rest = halfP(rest, e); if (rest.length < 3) break; }
      if (rest.length < 3) { keep(); continue; }
      const vtx = (q) => { const l1 = ((q[0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (q[1] - T[0][1])) / d, l2 = ((T[1][0] - T[0][0]) * (q[1] - T[0][1]) - (q[0] - T[0][0]) * (T[1][1] - T[0][1])) / d, w0 = 1 - l1 - l2;
        for (const [o2, S2] of [[op, P], [on, N], [oc, C]]) for (let k = 0; k < 3; k++) o2.push(w0 * S2[t + k] + l1 * S2[t + 3 + k] + l2 * S2[t + 6 + k]); };
      for (const pc of pieces) for (let k = 1; k < pc.length - 1; k++) { vtx(pc[0]); vtx(pc[k]); vtx(pc[k + 1]); }
    }
    vb.p = op; vb.n = on; vb.c = oc;
  }
  //  위 · 아래 정점 색이 다른 사각형 (구멍 벽 밝기 그러데이션)
  function quadC(vb, a, b, c, d, ca, cc, want) {
    let n = cross(sub(b, a), sub(d, a)); const l = len(n); if (l < 1e-12) return; n = mul(n, 1 / l);
    if (want && dot(n, want) < 0) { [a, b] = [b, a]; [c, d] = [d, c]; n = mul(n, -1); }
    put(vb, a, n, ca); put(vb, b, n, ca); put(vb, c, n, cc); put(vb, a, n, ca); put(vb, c, n, cc); put(vb, d, n, cc);
  }
  //  볼록 다각형 바닥: 격자 칸을 다각형으로 잘라 투영면에 붙임 (off = 보는 쪽 거리)
  const clipC = (P, Cq) => { let sg = 0; for (let i = 0; i < Cq.length; i++) { const a = Cq[i], b = Cq[(i + 1) % Cq.length]; sg += a[0] * b[1] - b[0] * a[1]; } sg = Math.sign(sg) || 1; let out = P;
    for (let i = 0; i < Cq.length && out.length; i++) { const a = Cq[i], b = Cq[(i + 1) % Cq.length]; out = halfP(out, (p) => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))); } return out; };
  function fillPoly(vb, f, poly, cell, off, col) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const nu = Math.max(1, Math.ceil((x1 - x0) / cell)), nv = Math.max(1, Math.ceil((y1 - y0) / cell)), cx = (x1 - x0) / nu, cy = (y1 - y0) / nv;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const x = x0 + i * cx, y = y0 + j * cy, c = clipC([[x, y], [x + cx, y], [x + cx, y + cy], [x, y + cy]], poly); if (c.length < 3) continue;
      const P = c.map(([X, Y]) => { const p = f(X, Y); return p && add(p, mul(f.ax, off)); }); if (!P.every((p) => p)) continue;
      for (let k = 1; k < P.length - 1; k++) tri(vb, P[0], P[k], P[k + 1], col, f.ax);
    }
  }
  //  오목한 공동: Q 를 D 만큼 판 벽(입구 cA → 안 cB) + 바닥(cF) — 차체는 cutHole 로 같은 Q 를 잘라 냄 (투영이 같아 틈 없음)
  function pocket(vb, f, Q, D, cA, cB, cF, vbF, s0 = 0.003) {
    const n = Q.length, Sx = [], ax = f.ax;
    for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03)); for (let k = 0; k < m; k++) Sx.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
    const cu = Q.reduce((s2, p) => s2 + p[0], 0) / n, cv = Q.reduce((s2, p) => s2 + p[1], 0) / n, P = Sx.map(([X, Y]) => f(X, Y)), c0 = f(cu, cv), C3 = c0 ? add(c0, mul(ax, -D * 0.6)) : null; if (!C3) return;
    for (let i = 0; i < Sx.length; i++) { const a = P[i], b = P[(i + 1) % Sx.length]; if (!a || !b) continue; quadC(vb, add(a, mul(ax, s0)), add(b, mul(ax, s0)), add(b, mul(ax, -D)), add(a, mul(ax, -D)), cA, cB, sub(C3, mul(add(a, b), 0.5))); }
    if (cF !== null) fillPoly(vbF || vb, f, Q, 0.06, -D, cF);
  }
  //  선 날 (육면체): 투영면 선분 a → b · 표면에서 보는 쪽으로 h0 → h1 · 두께 th
  function fin(vb, f, a, b, h0, h1, th, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, px = -dy / l * th / 2, py = dx / l * th / 2, ax = f.ax;
    const at = (q, s2, h) => { const p = f(q[0] + s2 * px, q[1] + s2 * py) || f(q[0], q[1]); return p && add(p, mul(ax, h)); };
    const O = [at(a, 1, h1), at(b, 1, h1), at(b, -1, h1), at(a, -1, h1)], I = [at(a, 1, h0), at(b, 1, h0), at(b, -1, h0), at(a, -1, h0)];
    if (O.every((q) => q) && I.every((q) => q)) hexa(vb, I, O, col);
  }
  const finL = (vb, f, a, b, h0, h1, th, col, seg = 0.06) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / seg)); for (let i = 0; i < n; i++) fin(vb, f, [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n], [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n], h0, h1, th, col); };
  //  기운 날(루버): 선분 a → b 안쪽 모서리 깊이 dIn · 바깥 모서리는 투영면에서 sh 만큼 옮겨 깊이 dOut · 두께 th
  function louvre(vb, f, a, b, dIn, dOut, sh, th, col) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, px = -(b[1] - a[1]) / l * th / 2, py = (b[0] - a[0]) / l * th / 2, ax = f.ax;
    const at = (q, k, h) => { const p = f(q[0] + k * px, q[1] + k * py); return p && add(p, mul(ax, h)); }, ao = [a[0] + sh[0], a[1] + sh[1]], bo = [b[0] + sh[0], b[1] + sh[1]];
    const O = [at(a, 1, dIn), at(b, 1, dIn), at(bo, 1, dOut), at(ao, 1, dOut)], I = [at(a, -1, dIn), at(b, -1, dIn), at(bo, -1, dOut), at(ao, -1, dOut)];
    if (O.every((q) => q) && I.every((q) => q)) hexa(vb, O, I, col);
  }
  //  v41.4 앞 2차: 공동 속 고운 대각 그물 — 볼록 Q 안을 ±45° 띠 두 겹(간격 pt · 폭 w)으로 · 투영면에서 d 만큼 안
  function meshQ(vb, f, Q, d, pt, w, col) {
    let sg = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; sg += a[0] * b[1] - b[0] * a[1]; } sg = Math.sign(sg) || 1;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of Q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const ax = f.ax, at = (x, y) => { const q = f(x, y); return q && add(q, mul(ax, -d)); };
    for (const s2 of [1, -1]) {
      const dir = [s2 / Math.SQRT2, 1 / Math.SQRT2], pr = [1 / Math.SQRT2, -s2 / Math.SQRT2], c0 = s2 > 0 ? x0 - y1 : x0 + y0, c1 = s2 > 0 ? x1 - y0 : x1 + y1, st = pt * Math.SQRT2;
      for (let c = c0 + st / 2; c < c1; c += st) {
        let t0 = -1e9, t1 = 1e9; const p0 = [c, 0];
        for (let i = 0; i < Q.length && t0 < t1; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], e = [b[0] - a[0], b[1] - a[1]], v0 = sg * (e[0] * (p0[1] - a[1]) - e[1] * (p0[0] - a[0])), dv = sg * (e[0] * dir[1] - e[1] * dir[0]);
          if (Math.abs(dv) < 1e-12) { if (v0 < 0) t1 = -1e9; continue; } const t = -v0 / dv; if (dv > 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); }
        if (t1 - t0 < 0.01) continue;
        const n = Math.max(1, Math.ceil((t1 - t0) / 0.14)), hw = w / 2;
        for (let k = 0; k < n; k++) { const ta = t0 + (t1 - t0) * k / n, tb = t0 + (t1 - t0) * (k + 1) / n, A = [p0[0] + dir[0] * ta, p0[1] + dir[1] * ta], B = [p0[0] + dir[0] * tb, p0[1] + dir[1] * tb];
          const P4 = [at(A[0] + pr[0] * hw, A[1] + pr[1] * hw), at(B[0] + pr[0] * hw, B[1] + pr[1] * hw), at(B[0] - pr[0] * hw, B[1] - pr[1] * hw), at(A[0] - pr[0] * hw, A[1] - pr[1] * hw)];
          if (P4.every((q) => q)) quadC(vb, P4[0], P4[1], P4[2], P4[3], col, col, ax); }
      }
    }
  }
  //  다각형을 세로줄 X 로 자른 [아래, 위] · 가로줄 Y 로 자른 [왼, 오]
  const yrange = (Q, X) => { let a = 1e9, b = -1e9; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if ((p[0] - X) * (q[0] - X) <= 0 && p[0] !== q[0]) { const y = p[1] + (q[1] - p[1]) * (X - p[0]) / (q[0] - p[0]); a = Math.min(a, y); b = Math.max(b, y); } } return [a, b]; };
  const xrange = (Q, Y) => { let a = 1e9, b = -1e9; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if ((p[1] - Y) * (q[1] - Y) <= 0 && p[1] !== q[1]) { const x = p[0] + (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]); a = Math.min(a, x); b = Math.max(b, x); } } return [a, b]; };
  // 방패 엠블럼 (금 테 · 빛 테 emb · 검은 속 · 'A') — pt(u, v, off) 위 가운데 (cu, cv) · 크기 s · U 읽는 방향 · V 위
  const SHP = [[-0.04, 0.0475], [0.04, 0.0475], [0.046, 0.0], [0.032, -0.031], [0, -0.048], [-0.032, -0.031], [-0.046, 0.0]];
  function shield(o, emb, pt, cu, cv, s, U, V) {
    const P = (d) => inset(SHP, d).map(([u, v]) => [cu + u * s, cv + v * s]), f = (off) => (u, v) => pt(u, v, off);
    decal(o.ch, P(0), f(0.003), GD, 1);
    if (emb) decal(emb, P(0.006), f(0.0038), 0xffd36a, 1);
    decal(o.gl, P(0.011), f(0.0046), 0x060607, 1);
    const q = pt(cu, cv - 0.004 * s, 0.0054); if (q && U) text(o.ch, 'A', 0.05 * s, q.p, U, V, q.n, GD, 0.9);
  }
  const decal = (...a) => S.decal(...a);
  // 배기구: 열에 물든 티타늄 이중 테 (위 금빛 → 보라 → 아래 파랑) · 타공 속
  function exhaust(ch, mt, cx, cy) {
    const z0 = -2.42, z1 = -2.494, rx = 0.078, ry = 0.06, n = 18, heat = (t) => (t < 0.5 ? mixC(0xd8b676, 0x9a64b6, t * 2) : mixC(0x9a64b6, 0x3e6ec6, t * 2 - 1));
    const P = (a, r, z) => [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r, z];
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, b = (k + 1) / n * TAU, m = (a + b) / 2, c = heat((1 - Math.sin(m)) / 2), out = [Math.cos(m), Math.sin(m), 0];
      quad(ch, P(a, 1, z0), P(b, 1, z0), P(b, 1, z1), P(a, 1, z1), c, out);
      quad(ch, P(a, 1, z1), P(b, 1, z1), P(b, 0.84, z1), P(a, 0.84, z1), mixC(c, 0xffffff, 0.2), [0, 0, -1]);
      quad(ch, P(a, 0.84, z1), P(b, 0.84, z1), P(b, 0.84, z1 + 0.016), P(a, 0.84, z1 + 0.016), mixC(c, 0x202020, 0.45), mul(out, -1));
      quad(ch, P(a, 0.84, z1 + 0.016), P(b, 0.84, z1 + 0.016), P(b, 0.7, z1 + 0.016), P(a, 0.7, z1 + 0.016), mixC(c, 0x101010, 0.3), [0, 0, -1]);
      tri(mt, [cx, cy, z1 + 0.03], P(a, 0.7, z1 + 0.03), P(b, 0.7, z1 + 0.03), 0x0b0c0d, [0, 0, -1]);
      quad(mt, P(a, 0.7, z1 + 0.016), P(b, 0.7, z1 + 0.016), P(b, 0.7, z1 + 0.03), P(a, 0.7, z1 + 0.03), 0x1a1b1d, mul(out, -1));
    }
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = k ? 0.55 : 0; disc(mt, [cx + Math.cos(a) * rx * r * 0.7, cy + Math.sin(a) * ry * r * 0.7, z1 + 0.029], [0, 0, -1], [0, 1, 0], 0.0065, 0.0065, 0x2c2d30, 6); }
  }

  // ============================================================
  // ARDENTE RS — 조립
  // ============================================================
  const HP = [[0.47, 0.948], [0.985, 1.018], [1.015, 1.066], [0.66, 1.03], [0.48, 0.976]];   // 헤드램프 (v41.4 가늘게 · 각지게)
  //  앞 공기 길 (앞면 x, y): 가운데 넓은 입 · 램프 사이 윗 틈 · 바깥 흡입구(s 쪽)
  //  v41.4 앞 2차: 입 = 모서리를 깎은 넓은 육각(아래가 넓음 · 옆선이 바깥 흡입구 안쪽 선과 함께 아래로 모여 그 사이 차체 색 기둥이 송곳처럼 좁아짐)
  const MO = [[-0.42, 0.69], [0.42, 0.69], [0.5, 0.635], [0.565, 0.38], [0.525, 0.315], [-0.525, 0.315], [-0.565, 0.38], [-0.5, 0.635]], SLOT = [[-0.42, 0.798], [0.42, 0.798], [0.5, 0.85], [0.47, 0.858], [-0.47, 0.858], [-0.5, 0.85]];
  //  옆 공기 길 (옆면 z, y): 앞 펜더 배출구 · 뒷문 아래 흡입구(앞은 앞으로 · 뒤는 아치를 따라 뒤로 누운 부채꼴) · 뒤 엉덩이 배출구
  const BV = [[0.86, 1.06], [0.76, 1.06], [0.6, 0.7], [0.7, 0.7]], SIP = [[-0.46, 0.84], [-0.84, 0.925], [-0.65, 0.5], [-0.53, 0.49]], HOUT = [[-2.07, 0.66], [-2.12, 0.96], [-2.31, 0.96], [-2.33, 0.66]];
  //  바깥 흡입구 (v41.4 앞 2차): 큰 각진 사다리꼴 — 바깥 윗 모서리가 램프 갈고리 아래 끝까지 올라가 램프와 한 줄 · 안쪽 선은 가운데 쪽 아래로 비스듬히
  const OI = (s) => [[0.73, 0.93], [0.97, 0.885], [0.977, 0.62], [0.962, 0.34], [0.61, 0.315]].map(([x, y]) => [s * x, y]);
  // ---------- 뒤 (2026-12-21 후면 개편 — 쿠페 SUV) ----------
  // x 방향 로프트: xs 자리마다 prof(x) → 닫힌 단면 [[z, y], …] (옆에서 본 모양) · cell(i, j) → [VB, 색] · sharp 꺾이는 단면 점 · ref [점 번호, 바깥 (z, y)] · cap [VB, 색] 양 끝 막음
  function loftX(xs, prof, cell, sharp = [], ref = [0, [0, 1]], cap) {
    const P = xs.map((x) => prof(x).map(([z, y]) => [x, y, z])), nv = P[0].length, sh = []; for (let j = 0; j < nv; j++) sh.push(sharp.indexOf(j) >= 0);
    emit(P, true, cell, sh, [Math.floor(xs.length / 2), ref[0], [0, ref[1][1], ref[1][0]]]);
    if (cap) for (const [i, dx] of [[0, -1], [P.length - 1, 1]]) { const R = P[i], c0 = mul(R.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / nv); for (let j = 0; j < nv; j++) tri(cap[0], c0, R[j], R[(j + 1) % nv], cap[1], [dx, 0, 0]); }
  }
  // 액티브 리어 윙 (v41.4 공력 개편 — 「크고 투박한 두 겹 판」 → 얇고 넓은 카본 블레이드 하나): 짧은 덱 위 낮게 뜬 익형 날 · 덱에서 솟는 카본 기둥 둘
  //  시위 0.30 m(끝 0.275) · 두께 2.4 cm(뒷전 날카롭게) · 폭 1.68 m(끝판이 덱 어깨 위) · 끝으로 갈수록 3 cm 뒤로 · 1.4 cm 아래로 휨 · 받음각 5°(뒷전이 들림)
  //  쉴 때 날 가운데 1.745 m(덱 위 20 cm · 지붕 1.94 m 아래) · 08_vehicle_eps_ardente.js 가 빠르면 11 cm 들어 올리고(L.wing 0.55배) 세게 밟으면 17° 기울임
  //  피벗 = 덱 기둥 구멍 − 다 솟은 만큼 (다 솟으면 피벗이 구멍에 와서 기울기는 구멍이 축) · 기둥 아래 13 cm 는 덱 속(솟으면 광택 램이 드러남)
  const WGX = 0.84, WK = 0.55, WSZ = -2.3, WSX = 0.38;   // 날개 반폭 · 들림 배율(08_vehicle_eps_ardente.js 와 같은 값) · 기둥 구멍 z · x
  const wFoil = VehModels.kit.vs.aurAirfoil(1, 0.08, 0.045, 0.4, 9);   // 시위 1 익형 (앞전 z +0.5 → 뒷전 −0.5 · 점 0 앞전 · 9 뒷전 · 18 점 고리)
  //  날 단면 점 (x 에서 · 익형 k 번째) — 차체 좌표
  const wSec = (x, k) => { const t = (x / WGX) * (x / WGX), c = 0.3 - 0.025 * t, zc = -2.25 - 0.03 * t, yc = 1.745 - 0.014 * t, a = 0.09, [z0, y0] = wFoil[k], z = z0 * c, y = y0 * c; return [x, yc + y * Math.cos(a) - z * Math.sin(a), zc + z * Math.cos(a) + y * Math.sin(a)]; };
  // 뒷면 판 (x ≥ 0 반쪽 · 뒷면 좌표 x, y): 화살 테일램프(모서리에서 엉덩이로 꺾여 내려감) · 검은 아래 판(차체 색 엉덩이가 둘러쌈)
  const TLP = [[0.47, 1.421], [0.5, 1.402], [0.72, 1.398], [0.83, 1.372], [0.91, 1.334], [0.99, 1.282], [0.975, 1.312], [0.925, 1.358], [0.845, 1.4], [0.76, 1.43], [0.66, 1.442], [0.5, 1.44]];   // v41.4 더 가늘게 · 안 끝도 뾰족
  const FAS = [[0, 1.052], [0.6, 1.052], [0.69, 1.03], [0.76, 0.97], [0.81, 0.87], [0.84, 0.75], [0.858, 0.62], [0.866, 0.525], [0, 0.525]], FASF = FAS.concat(mirX(FAS.slice(1, -1)).reverse());
  const SLV = [[-2.305, 1.271], [-2.2, 1.289], [-2.09, 1.305], [-2.085, 1.312], [-2.2, 1.304], [-2.305, 1.299]];   // 옆으로 감아 도는 테일램프 끝 (어깨 위)
  //  디퓨저 단면 (옆에서 — 뒤로 갈수록 들리는 바닥 · 뒷면(트윌 4칸) · 윗면) · zB 뒷면 z
  const DFP = (zB) => [[-2.12, 0.258], [zB, 0.335], [zB - 0.006, 0.35], [zB - 0.006, 0.418], [zB - 0.006, 0.486], [zB - 0.006, 0.554], [zB - 0.006, 0.622], [zB + 0.04, 0.63], [-2.12, 0.6]];   // 뒷면 칸 네 줄 (트윌) · v41.4 배기까지 덮게 0.62 로
  const EXY = 0.53;   // 배기 가운데 높이 (v41.4 디퓨저 속 · 전 0.602)
  const dfZ = (x) => nz(S.faceZ(-1, Math.min(Math.abs(x), 0.99), 0.5), -2.4) - 0.018;
  const rrect = (x0, y0, x1, y1, r, n = 4) => { const o = [], c = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 0.5], [x0 + r, y0 + r, 1], [x1 - r, y0 + r, 1.5]]; for (const [cx, cy, a0] of c) for (let k = 0; k <= n; k++) { const a = (a0 + 0.5 * k / n) * Math.PI; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  function build(sk) {
    const { F, facePt, sidePt, topPt, faceZ, WZ, WX, WY, WR, ZWS } = S;
    const bd = new VB(), gl = new VB(), mt = new VB(), ch = new VB(), sg = new VB(), o = { bd, gl, mt, ch, sg }, ACC = sk.accent !== undefined ? sk.accent : 0xd21e2a;   // 빨간 강조
    const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), bar0: new VB(), amber: new VB(), emb: new VB(), tail: new VB(), brake: new VB(), amb: new VB() };
    bodyLoft(o, false); cabinLoft(o, false); both((sd) => sideBand(o, sd, false)); headliner(mt);
    const FPt = (sd) => (u, v, off) => facePt(1, sd * u, v, off), RPt = (sd) => (u, v, off) => facePt(-1, sd * u, v, off), SPt = (sd) => (u, v, off) => sidePt(sd, u, v, off);
    const fc = (off) => (x, y) => facePt(1, x, y, off), rc = (off) => (x, y) => facePt(-1, x, y, off), F0 = (u, v, off) => facePt(1, u, v, off), R0 = (u, v, off) => facePt(-1, u, v, off);
    // ===== 보닛: 카본 띠 둘 (트윌) · 배출구 셋씩 (크롬 테 · 루버) · 워셔 노즐 =====
    both((sd) => {
      const T = (x, z, off) => topPt(z, sd * x, off), zb0 = ZWS + 0.003, zb1 = 2.31;
      grid(gl, 24, 6, (u, v) => { const z = zb0 + (zb1 - zb0) * u; return T(F.bi(z) + (F.bo(z) - F.bi(z)) * v, z, 0.0015); }, twill);
      for (let i = 0; i < 3; i++) {
        const x0 = 0.19 + i * 0.085, x1 = x0 + 0.062, z0 = 1.22, z1 = 1.56;
        grid(mt, 4, 1, (u, v) => T(x0 + (x1 - x0) * v, z0 + (z1 - z0) * u, 0.003), 0x030304);
        for (let k = 0; k < 6; k++) { const z = z0 + 0.03 + k * 0.056; line(gl, [[x0 + 0.003, z], [x1 - 0.003, z]], (x, zz) => T(x, zz, 0.0048), 0.02, 0x1c1d21); }
        line(ch, [[x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]], (x, z) => T(x, z, 0.004), 0.005, CHR);
      }
      const q = T(0.26, ZWS + 0.06, 0.004); disc(ch, q.p, q.n, [0, 0, 1], 0.009, 0.006, 0x2a2b2e, 8);
    });
    // ===== 앞 (v41.4 — 슈퍼 SUV 얼굴 · 「가운데 큰 그릴」 대신 가로 층): 보닛 끝 → 램프 사이 가는 검은 윗 틈 → 날카로운 차체 색 코 날 → 범퍼를 가로지르는 넓고 낮은 검은 입
    //        → 카본 스플리터 · 양옆 큰 각진 흡입구(정말 뚫은 12~13 cm 공동 · 라디에이터 면 · 비스듬한 카본 날 · 세로 LED 날) · 흡입구 테 = 차체 색 날카로운 입술 · 사이 송곳 날 =====
    const vs = VehModels.kit.vs, FR = projF(1), prF = (p) => [p[0], p[1]], okF = (n, c) => n[2] > 0.2 && c[2] > 2.12 && c[1] < 0.95;
    const LIP = [[-0.003, -0.004], [-0.002, 0.014], [0.012, 0.008], [0.022, -0.003]], WD = 0x1c1e22, WKC = 0x050506, FLC = 0x08090a, CB = 0x141518, MSH = 0x17181b, FOLD = 0.009;   // FOLD: 차체 판이 공동 속으로 접혀 드는 깊이 (두꺼운 노란 테 대신 가는 날카로운 입술)
    for (const vb of [bd, gl]) { cutHole(vb, prF, MO, okF); cutHole(vb, prF, SLOT, okF); both((s) => cutHole(vb, prF, OI(s), okF)); }
    line(gl, dens([[-0.47, 0.982], [0, 0.99], [0.47, 0.982]], 0.04), fc(0.0012), 0.0045, GAP);
    shield(o, fx.emb, F0, 0, 0.912, 0.92, [1, 0, 0], [0, 1, 0]);
    { // 윗 틈 (램프 사이 · 6 cm 공동 · 가는 가로 날)
      pocket(bd, FR, SLOT, 0.008, PAINT, PSH, null, undefined, 0); pocket(mt, FR, SLOT, 0.06, WD, WKC, FLC, undefined, -0.008);
      for (const y of [0.81, 0.826, 0.842]) { const [xa, xb] = xrange(SLOT, y); finL(gl, FR, [xa + 0.004, y], [xb - 0.004, y], -0.05, -0.012, 0.0045, CB, 0.2); } }
    { // 가운데 입 (v41.4 앞 2차): 14 cm 깊은 공동 · 고운 대각 그물(4 cm 안) · 가는 카본 날 하나 — 가로 날 · 세로 창살 · 빨간 막대 없음
      pocket(bd, FR, MO, FOLD, PAINT, PSH, null, undefined, 0); pocket(mt, FR, MO, 0.14, WD, WKC, FLC, undefined, -FOLD);
      meshQ(mt, FR, MO, 0.04, 0.026, 0.0035, MSH);
      { const y = 0.5, [xa, xb] = xrange(MO, y); finL(gl, FR, [xa + 0.004, y], [xb - 0.004, y], -0.032, -0.016, 0.011, CB, 0.16); } }
    // 코 날 (입 위 · 램프 사이 · 차체 색): 입 윗선을 따라 앞으로 내민 날카로운 날 · 그 아래 그늘
    { const xs = []; for (let i = 0; i <= 16; i++) xs.push(-0.61 + 1.22 * i / 16);
      loftX(xs, (x) => { const ax = Math.abs(x), e = sstep(0.61, 0.5, ax), z0 = nz(faceZ(1, ax, 0.7), 2.42), z1 = nz(faceZ(1, ax, 0.772), 2.4), z2 = nz(faceZ(1, ax, 0.785), 2.39), t = 0.006 + 0.026 * e; return [[z0 - 0.02, 0.7], [z0 + t - 0.004, 0.7], [Math.min(2.494, z0 + t), 0.705], [z1 + t * 0.8, 0.772], [z2 + 0.001, 0.785], [z2 - 0.01, 0.785]]; }, (i, j) => (j === 0 ? [gl, 0x0b0c0e] : [bd, PAINT]), [1, 2, 3, 4], [2, [1, 0]]); }   // 앞면(도색 무늬에서 옆면처럼 · 기울기 N.y < 0.45) · 윗면은 짧고 납작
    for (const x of [-0.6, 0.6]) { const q = facePt(1, x, 0.5, 0.0015); if (q) disc(mt, q.p, q.n, [0, 1, 0], 0.011, 0.011, 0x2a2b2e, 10, 0.6); }   // 주차 센서 (입 · 흡입구 사이 기둥)
    // 스플리터 (카본 · 노란 앞날) · 끝판
    { const SPL = [[0, 2.53], [0.6, 2.53], [0.8, 2.505], [0.93, 2.44], [1.0, 2.37], [1.035, 2.29], [1.035, 2.2], [0.99, 2.02], [0.95, 1.95], [0, 1.95]], SPF = SPL.concat(mirX(SPL.slice(1, -1)).reverse());
      prism(gl, SPF, 0.232, 0.282, 'y', CF);
      const EDG = dens(SPL.slice(0, 7), 0.05).map(([x, z]) => [x * 0.988, z - 0.012]);
      line(bd, mirX(EDG).reverse().concat(EDG.slice(1)), (x, z) => ({ p: [x, 0.2828, z], n: [0, 1, 0] }), 0.012, PAINT);
      both((sd) => prism(gl, [[2.2, 0.282], [2.4, 0.282], [2.47, 0.3], [2.4, 0.34], [2.2, 0.33]], sd * 1.03, sd * 1.042, 'x', CF)); }
    both((sd) => {
      const fp = FPt(sd), f = (off) => (u, v) => fp(u, v, off);
      // 헤드램프 (가늘고 각진): 검은 집 · 크롬 테 · 갈고리 주간등 (안 → 가운데 → 바깥 = hl0 → hl1 → hl2) — 바깥 끝에서 모서리를 따라 꺾여 내려가는 날카로운 갈고리 · 작은 프로젝터 둘 · 호박 순차 8칸
      decal(gl, HP, f(0.002), 0x07080a, [0.05, 0.03]);
      line(ch, dens(HP, 0.025, true), f(0.003), 0.005, CHR);
      const dl = (x) => 0.958 + (x - 0.5) / 0.46 * 0.064, yt = (x) => (x < 0.66 ? 0.976 + (x - 0.48) / 0.18 * 0.054 : 1.03 + (x - 0.66) / 0.355 * 0.036);
      [[0.5, 0.65], [0.65, 0.8], [0.8, 0.965]].forEach(([a, b], i) => line(fx['hl' + i], dens([[a, dl(a)], [b, dl(b)]], 0.02), f(0.0035), 0.011, HLC));
      const HK = [[0.962, 1.008], [0.998, 1.022], [0.992, 0.905], [0.972, 0.9]];
      decal(gl, HK, f(0.002), 0x07080a, 0); line(ch, dens(HK, 0.02, true), f(0.003), 0.004, CHR);
      line(fx.hl2, [[0.965, dl(0.965)], [0.982, 1.012], [0.982, 0.912]], f(0.0035), 0.009, HLC);
      for (const x of [0.72, 0.84]) { const q = fp(x, (dl(x) + yt(x)) / 2 + 0.004, 0.0045); if (q) { disc(ch, q.p, q.n, [0, 1, 0], 0.019, 0.019, CHR, 12, 0.72); disc(fx.hl2, add(q.p, mul(q.n, 0.0012)), q.n, [0, 1, 0], 0.0145, 0.0145, 0xffffff, 12); } }
      for (let k = 0; k < 8; k++) { const x0 = 0.53 + k * 0.04, x1 = x0 + 0.03; decal(fx.amber, [[x0, yt(x0) - 0.013], [x1, yt(x1) - 0.013], [x1, yt(x1) - 0.005], [x0, yt(x0) - 0.005]], f(0.0035), AMBR, 0); }
      // 바깥 흡입구 (v41.4 앞 2차): 13 cm 깊은 공동 · 고운 대각 그물 · 비스듬한 카본 날 하나(안 아래 → 바깥 위 · 램프 아랫선과 나란히) · 바깥 벽을 따라 세로 LED 날(hl2) · 접혀 드는 가는 입술
      const Q = OI(sd), Q1 = OI(1);
      pocket(bd, FR, Q, FOLD, PAINT, PSH, null, undefined, 0); pocket(mt, FR, Q, 0.13, WD, WKC, FLC, undefined, -FOLD);
      meshQ(mt, FR, Q, 0.045, 0.026, 0.0035, MSH);
      { const yA = 0.47, xA = xrange(Q1, yA)[0] + 0.006; louvre(gl, FR, [sd * xA, yA], [sd * 0.94, 0.7], -0.008, -0.08, [0, -0.04], 0.007, CB); }
      fin(fx.hl2, FR, [sd * 0.947, 0.37], [sd * 0.952, 0.84], -0.03, -0.015, 0.011, HLC);
      // 에어 커튼 · 카나드 둘 (아래 · 위)
      decal(mt, [[1.035, 0.45], [1.065, 0.45], [1.065, 0.79], [1.035, 0.79]], f(0.0015), 0x030304, [0.03, 0.05]);
      for (const [y, dz] of [[0.336, 0], [0.47, -0.05]]) { const zA = nz(faceZ(1, 0.97, y), 2.3) + dz; hexa(gl, [[sd * 0.96, y, zA + 0.01], [sd * 1.1, y + 0.034, zA - 0.035], [sd * 1.1, y + 0.034, zA - 0.095], [sd * 0.96, y, zA - 0.11]], [[sd * 0.96, y + 0.007, zA + 0.01], [sd * 1.1, y + 0.041, zA - 0.035], [sd * 1.1, y + 0.041, zA - 0.095], [sd * 0.96, y + 0.007, zA - 0.11]], CF); }
    });
    // ===== 옆: 문 틈 · 매립 손잡이 · 펜더 칼날 배출구 · 방패 배지 · 주유구 · 스커트 노란 선 · 지느러미 · 미러 · 표시등 · 바람 출구 =====
    both((sd) => {
      const sp = SPt(sd), s = (off) => (u, v) => sp(u, v, off), G0 = s(0.0012);
      line(gl, [...bez([1.0, 1.4], [0.86, 1.27], [0.7, 1.16], [0.62, 1.08], 6), ...bez([0.62, 1.08], [0.56, 1.0], [0.53, 0.9], [0.53, 0.8], 5).slice(1), [0.525, 0.6], [0.52, 0.44]], G0, 0.006, GAP);
      line(gl, [[-0.535, F.belt(-0.535) - 0.003], [-0.533, 1.1], [-0.535, 0.8], [-0.54, 0.44]], G0, 0.006, GAP);
      line(gl, bez([-1.443, F.belt(-1.443) - 0.003], [-1.43, 1.2], [-1.3, 1.05], [-1.05, 0.99], 8), G0, 0.006, GAP);
      for (const [z0, z1, y] of [[-0.12, 0.12, 1.32], [-1.12, -0.92, 1.347]]) { line(mt, [[z0, y], [(z0 + z1) / 2, y], [z1, y]], s(0.0014), 0.03, 0x060607); line(ch, [[z0 + 0.01, y], [(z0 + z1) / 2, y], [z1 - 0.01, y]], s(0.0032), 0.013, CHR); }
      // 옆 공기 길 (v41.4 — 장식 배출구 대신 정말 판 공동 · 차체를 잘라 냄): 앞 펜더 배출구(4 cm · 기운 루버 셋) · 뒷문 아래 깊은 흡입구(7.5 cm · 기운 카본 날 둘 · 차체 색 입술 — 문 아래 깎은 홈이 흘러듦)
      //  · 뒤 엉덩이 배출구(5 cm · 뒤로 누운 루버 넷)
      const SF = projS(sd), prS = (p) => [p[2], p[1]], okS = (n, c) => n[0] * sd > 0.3 && c[0] * sd > 0.5;
      for (const vb of [bd, gl]) for (const Q of [BV, SIP, HOUT]) cutHole(vb, prS, Q, okS);
      pocket(mt, SF, BV, 0.04, WD, WKC, FLC);
      for (let k = 1; k <= 3; k++) { const t = k / 4, y = lerp(0.7, 1.06, t), za = lerp(0.6, 0.76, t) + 0.008, zb = lerp(0.7, 0.86, t) - 0.008; louvre(gl, SF, [za, y], [zb, y], -0.034, -0.002, [-0.012, -0.022], 0.006, CB); }
      vs.aurRim(bd, SF, BV, LIP.map(([a, h]) => [a, h * 0.5]), PAINT, undefined, 0.14);
      pocket(mt, SF, SIP, 0.075, WD, WKC, FLC);
      for (const t of [0.36, 0.68]) { const a = [lerp(SIP[3][0], SIP[2][0], t), lerp(SIP[3][1], SIP[2][1], t) + 0.012], b = [lerp(SIP[0][0], SIP[1][0], t), lerp(SIP[0][1], SIP[1][1], t) - 0.012]; louvre(gl, SF, a, b, -0.07, -0.004, [0.02, 0], 0.006, CB); }
      { const a = SIP[3], b = SIP[0]; finL(gl, SF, [a[0] - 0.012, a[1] + 0.02], [b[0] - 0.012, b[1] - 0.02], -0.06, -0.012, 0.008, ACC, 0.06); }
      vs.aurRim(bd, SF, SIP, LIP, PAINT, undefined, 0.14);
      pocket(mt, SF, HOUT, 0.05, WD, WKC, FLC);
      for (let k = 1; k <= 4; k++) { const y = lerp(0.66, 0.96, k / 5), [za, zb] = xrange(HOUT, y); louvre(gl, SF, [za + 0.008, y], [zb - 0.008, y], -0.045, -0.003, [0, -0.03], 0.006, CB); }
      vs.aurRim(bd, SF, HOUT, LIP.map(([a, h]) => [a, h * 0.6]), PAINT, undefined, 0.14);
      shield(o, null, sp, 0.9, 1.13, 0.55, null);
      if (sd > 0) { const pts = []; for (let k = 0; k <= 20; k++) { const a = k / 20 * TAU; pts.push([-1.62 + Math.cos(a) * 0.06, 1.36 + Math.sin(a) * 0.06]); } line(gl, pts, G0, 0.004, GAP); const q = sp(-1.62, 1.36, 0.002); disc(ch, q.p, q.n, [0, 1, 0], 0.052, 0.052, 0xc4c8ce, 20); disc(ch, add(q.p, mul(q.n, 0.001)), q.n, [0, 1, 0], 0.04, 0.04, 0x8a8f96, 20, 0.86); }
      // 카본 사이드 스커트 날 (아치 사이 · 4 cm 내밈 · 빨간 바깥 선)
      { const I = [], O = []; for (let i = 0; i <= 10; i++) { const z = lerp(0.7, -0.62, i / 10), x = (S.sideX(z, 0.3) || 0.93) - 0.012, k = Math.min(1, Math.min(i, 10 - i) / 2); I.push([sd * x, z]); O.push([sd * (x + 0.012 + 0.03 * k), z]); }
        prism(gl, I.concat(O.slice().reverse()), 0.283, 0.297, 'y', CF); line(gl, O.map(([x, z]) => [x - sd * 0.004, z]), (x, z) => ({ p: [x, 0.2975, z], n: [0, 1, 0] }), 0.005, ACC); }
      decal(fx.amber, [[2.16, 0.86], [2.22, 0.855], [2.22, 0.885], [2.16, 0.89]], s(0.002), AMBR, 0);   // v41.4 앞 2차: 누운 앞 모서리 뒤로
      { const HS = [[2.29, 0.9], [2.14, 0.996], [2.14, 1.02], [2.29, 0.926]]; decal(gl, HS, s(0.002), 0x07080a, [0.04, 0.03]); line(fx.hl2, dens([[2.28, 0.914], [2.16, 1.006]], 0.04), s(0.0035), 0.011, HLC); line(ch, dens([[2.29, 0.899], [2.14, 0.995]], 0.04), s(0.003), 0.004, CHR); }   // 옆으로 감긴 램프 끝 (v41.4 앞 2차: 누운 모서리에 맞춰 짧고 가파르게)
      // 테일램프 끝이 모서리를 돌아 어깨 위로 앞을 향해 뾰족하게 (빛길 하나)
      decal(gl, SLV, s(0.002), 0x0a0506, [0.04, 0.02]); line(ch, dens(SLV, 0.03, true), s(0.0028), 0.003, 0xd4d8de);
      line(fx.tail, [[-2.298, 1.285], [-2.2, 1.297], [-2.095, 1.308]], s(0.0036), 0.007, RED); decal(sg, SLV, s(0.006), 0x8a1c24, [0.04, 0.02]);
      // 사이드미러: 차체 색 덮개(위) · 카본 아래 · 호박 LED · 거울 · 카메라 · 검은 받침
      {
        const zc = 0.93, yc = 1.512, RS = [[0.935, 0.6], [0.955, 0.88], [1.0, 1], [1.08, 1], [1.13, 0.9], [1.155, 0.64], [1.164, 0.25]];
        const rp = (x, s2, a, off = 0) => { const c = Math.cos(a), sn = Math.sin(a), pc = Math.sign(c) * Math.pow(Math.abs(c), 0.4), ps = Math.sign(sn) * Math.pow(Math.abs(sn), 0.4); return [sd * x, yc + (0.058 * s2 + off) * ps - 0.03 * Math.max(0, c) * s2 + 0.01 * Math.max(0, -c), zc + (0.155 * s2 + off) * pc - 0.035 * Math.max(0, sn) * Math.max(0, c)]; };
        const P = RS.map(([x, s2]) => { const r = []; for (let k = 0; k < 12; k++) r.push(rp(x, s2, k / 12 * TAU)); return r; });
        emit(P, true, (i, j) => (Math.sin((j + 0.5) / 12 * TAU) > -0.25 ? [bd, PAINT] : [gl, CF]), [], [3, 3, [0, 1, 0]]);
        for (const [Rg, dir] of [[P[P.length - 1], 1], [P[0], -1]]) { const c0 = mul(Rg.reduce((s2, p) => add(s2, p), [0, 0, 0]), 1 / 12); for (let k = 0; k < 12; k++) tri(gl, c0, Rg[k], Rg[(k + 1) % 12], CF, [sd * dir, 0, 0]); }
        disc(mt, [sd * 1.05, yc - 0.002, zc - 0.157], [0, 0, -1], [0, 1, 0], 0.098, 0.056, 0x8d99a6, 16);
        ribbon(fx.amber, [[1.07, 1], [1.12, 0.92], [1.15, 0.7]].map(([x, s2]) => ({ p: rp(x, s2, -0.35, 0.003), n: nrm([sd * 0.3, -0.3, 1]) })), 0.012, AMBR);
        disc(gl, [sd * 1.06, yc - 0.072, zc - 0.02], [0, -1, 0], [0, 0, 1], 0.011, 0.011, 0x050506, 8);
        MK.sweep(gl, [[sd * 0.79, 1.425, 0.95], [sd * 0.87, 1.46, 0.935], [sd * 0.95, 1.49, 0.925]], 0.02, BLK, 6, { cap: true, ell: [0.8, 1.7] });
      }
    });
    // ===== 유리 집: 상어 지느러미 · 뒷유리 열선 · 와이퍼 · 앞유리 카메라 · 유리 가장자리 검은 띠 =====
    { const y0 = cabTop(-1.21, 0) - 0.006; hexa(gl, [[-0.028, y0, -1.32], [0.028, y0, -1.32], [0.028, y0, -1.1], [-0.028, y0, -1.1]], [[-0.005, y0 + 0.056, -1.3], [0.005, y0 + 0.056, -1.3], [0.003, y0 + 0.014, -1.11], [-0.003, y0 + 0.014, -1.11]], 0x08090b); }
    for (let k = 0; k < 5; k++) { const z = -1.72 - k * 0.1, xw = S.cabRows(z).P[2][0] * 0.82; line(mt, dens([[-xw, z], [xw, z]], 0.08), (x, zz) => cabPt(zz, x, 0.0012), 0.0025, 0x5a3a28); }
    for (const s2 of [1, -1]) line(mt, [[s2 * 0.05, ZWS - 0.05], [s2 * 0.35, ZWS - 0.055], [s2 * 0.64, ZWS - 0.065]], (x, z) => cabPt(z, x, 0.012), 0.014, 0x0a0a0b);
    decal(gl, [[-0.075, ZWT + 0.03], [0.075, ZWT + 0.03], [0.055, ZWT + 0.15], [-0.055, ZWT + 0.15]], (x, z) => cabPt(z, x, 0.0016), 0x060607, 0);
    for (const s2 of [1, -1]) { const ed = (z0, z1, n) => { const o2 = []; for (let k = 0; k <= n; k++) { const z = z0 + (z1 - z0) * k / n; o2.push([s2 * (S.cabRows(z).P[2][0] - 0.022), z]); } return o2; }; line(gl, ed(ZWT + 0.03, ZWS - 0.02, 12), (x, z) => cabPt(z, x, 0.0016), 0.04, 0x050506); line(gl, ed(S.ZRG + 0.03, ZRT - 0.02, 10), (x, z) => cabPt(z, x, 0.0016), 0.04, 0x050506); }
    // ===== 액티브 리어 윙 (v41.4 · mov.wing): 얇은 카본 블레이드(트윌 윗면 · 검은 아랫면) · 빨간 거니 립 · 칼날 끝판(아래 윙렛 · 빨간 뒷날 · 티타늄 볼트)
    //        · 카본 기둥 둘(아래는 광택 램 — 덱 속) · 거니 뒤 셋째 브레이크등(brake2) / 고정: 덱 위 카본 받침 둘(검은 구멍) =====
    const ySl = nz(S.topY(WSZ, WSX), 1.535), PV = [0, ySl - 0.2 * WK, WSZ + 0.04 * WK];
    const wing = { pivot: PV, gloss: new VB(), fx: { brake2: new VB() } }, toPV = new THREE.Matrix4().makeTranslation(-PV[0], -PV[1], -PV[2]);
    const under = (x, z) => { let best = null; for (let k = 9; k < 18; k++) { const a = wSec(x, k), b = wSec(x, (k + 1) % 18); if ((a[2] - z) * (b[2] - z) <= 0 && Math.abs(b[2] - a[2]) > 1e-6) { const y = a[1] + (b[1] - a[1]) * (z - a[2]) / (b[2] - a[2]); if (best === null || y < best) best = y; } } return best === null ? 1.73 : best; };
    xf(wing.gloss, toPV, (W) => {
      const NS = 26, xs = []; for (let i = 0; i <= NS; i++) xs.push(-WGX + 2 * WGX * i / NS);
      const P = xs.map((x) => { const r = []; for (let k = 0; k < 18; k++) r.push(wSec(x, k)); return r; });
      emit(P, true, (i, j) => (j < 9 ? [W, ((i + j) & 3) < 2 ? 0x121316 : 0x202227] : [W, 0x0d0e10]), [false, false, false, false, false, false, false, false, false, true], [NS / 2, 4, [0, 1, 0]]);
      for (const [R, s2] of [[P[0], -1], [P[NS], 1]]) { const c0 = mul(R.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / 18); for (let k = 0; k < 18; k++) tri(W, c0, R[k], R[(k + 1) % 18], CF, [s2, 0, 0]); }
      //  거니 립 (뒷전 위 1.1 cm · 빨강)
      for (let i = 0; i < NS; i++) { const a = wSec(xs[i], 9), b = wSec(xs[i + 1], 9), A = [a, add(a, [0, 0.011, 0.002]), add(a, [0, 0.011, 0.0055]), add(a, [0, -0.001, 0.004])], B = [b, add(b, [0, 0.011, 0.002]), add(b, [0, 0.011, 0.0055]), add(b, [0, -0.001, 0.004])]; for (let k = 0; k < 3; k++) quad(W, A[k], B[k], B[k + 1], A[k + 1], ACC, [0, k === 1 ? 1 : 0.2, k === 0 ? -1 : 0.6]); }
      //  칼날 끝판: 날 끝 단면을 감싸 뒤 위로 뾰족 · 아래로 내려온 윙렛 · 6 mm · 빨간 뒷날 · 티타늄 볼트 둘
      const tL = wSec(WGX, 0), tT = wSec(WGX, 9), yc = (tL[1] + tT[1]) / 2;
      const EP = [[tL[2] + 0.018, yc - 0.02], [tL[2] + 0.022, yc + 0.006], [tL[2], yc + 0.02], [tT[2] + 0.03, yc + 0.034], [tT[2] - 0.032, yc + 0.05], [tT[2] - 0.02, yc + 0.02], [tT[2] - 0.004, yc - 0.022], [tT[2] + 0.07, yc - 0.042], [tL[2] - 0.07, yc - 0.036]];
      both((s2) => {
        prism(W, EP, s2 * (WGX - 0.001), s2 * (WGX + 0.005), 'x', CF);
        line(W, [[tT[2] + 0.03, yc + 0.034], [tT[2] - 0.032, yc + 0.05], [tT[2] - 0.02, yc + 0.02]], (z, y) => ({ p: [s2 * (WGX + 0.0055), y, z], n: [s2, 0, 0] }), 0.006, ACC);
        for (const k of [2, 6]) { const p = wSec(WGX, k); disc(W, [s2 * (WGX + 0.0058), p[1] + 0.004, p[2]], [s2, 0, 0], [0, 1, 0], 0.005, 0.005, TI, 6); }
      });
      //  카본 기둥 둘: 덱 구멍에서 날개 아랫면 가운데로 넓어지는 칼날 판 (1.4 cm) · 아래 13 cm 광택 램(들림 방향으로 · 쉴 때 덱 속)
      const LD = nrm([0, 0.2, -0.04]), zA = -2.2, zB = -2.35;
      both((s2) => {
        const x = s2 * WSX, ST = [[WSZ + 0.03, ySl - 0.015], [WSZ + 0.028, ySl + 0.05], [zA + 0.015, under(x, zA + 0.015) - 0.03], [zA, under(x, zA) + 0.004], [zB, under(x, zB) + 0.004], [zB + 0.012, under(x, zB) - 0.022], [WSZ - 0.032, ySl + 0.05], [WSZ - 0.036, ySl - 0.015]];
        prism(W, ST, x - 0.007, x + 0.007, 'x', CF);
        line(W, [[zA + 0.015, under(x, zA + 0.015) - 0.03], [WSZ + 0.028, ySl + 0.05]], (z, y) => ({ p: [x + s2 * 0.0072, y, z], n: [s2, 0, 0] }), 0.004, ACC);
        MK.sweep(W, [[x, ySl - 0.01, WSZ], [x, ySl - 0.01 - LD[1] * 0.13, WSZ - LD[2] * 0.13]], 0.0105, 0xc2c7ce, 8);
        disc(W, [x + s2 * 0.0075, ySl + 0.02, WSZ], [s2, 0, 0], [0, 1, 0], 0.006, 0.006, TI, 6);
      });
    });
    //  셋째 브레이크등: 거니 립 뒤 가운데 40 cm
    xf(wing.fx.brake2, toPV, (W) => { for (let i = 0; i < 10; i++) { const a = wSec(-0.2 + 0.04 * i, 9), b = wSec(-0.2 + 0.04 * (i + 1), 9); quad(W, add(a, [0, 0.0015, -0.0012]), add(b, [0, 0.0015, -0.0012]), add(b, [0, 0.0085, -0.0012]), add(a, [0, 0.0085, -0.0012]), RED, [0, 0, -1]); } });
    //  간략: 단면 넷 · 익형 점 둘에 하나 · 기둥 판
    { const Lw = new VB(); xf(Lw, toPV, (W) => { const P = [-WGX, -0.3, 0.3, WGX].map((x) => [0, 2, 4, 6, 8, 9, 11, 13, 15, 17].map((k) => wSec(x, k))); emit(P, true, () => [W, CF], [], [1, 2, [0, 1, 0]]); both((s2) => prism(W, [[WSZ + 0.03, ySl - 0.015], [-2.2, under(s2 * WSX, -2.2)], [-2.35, under(s2 * WSX, -2.35)], [WSZ - 0.036, ySl - 0.015]], s2 * WSX - 0.007, s2 * WSX + 0.007, 'x', CF)); }); wing.gloss.lo = Lw; wing.fx.brake2.lo = false; }
    //  받침 (고정 · 덱 위 카본 물방울 · 검은 구멍)
    both((sd) => {
      const x = sd * WSX, P = [[x, -2.255], [x + 0.018, -2.27], [x + 0.022, -2.3], [x + 0.016, -2.335], [x, -2.36], [x - 0.016, -2.335], [x - 0.022, -2.3], [x - 0.018, -2.27]];
      prism(gl, P, ySl - 0.03, ySl + 0.022, 'y', CF);
      decal(gl, [[x - 0.009, WSZ - 0.02], [x + 0.009, WSZ - 0.02], [x + 0.009, WSZ + 0.018], [x - 0.009, WSZ + 0.018]], (u, v) => ({ p: [u, ySl + 0.0228, v], n: [0, 1, 0] }), 0x030304, 0);
    });
    // ===== 지붕 끝 립 스포일러 (v41.4 · 고정 · 광택 검정): 패스트백 유리가 떨어지기 시작하는 지붕 끝에서 뒤로 2 cm 들린 칼날 (옆에서 지붕선 끝이 살짝 차오름) =====
    { const xs = [], XL = 0.56; for (let i = 0; i <= 12; i++) xs.push(-XL + 2 * XL * i / 12);
      loftX(xs, (x) => { const k = Math.max(0, 1 - Math.pow(Math.abs(x) / XL, 4)), ya = cabTop(-1.47, x), yb = cabTop(-1.6, x); return [[-1.47, ya - 0.003], [-1.47, ya + 0.0015], [-1.6, yb + 0.006 + 0.008 * k], [-1.68, yb + 0.004 + 0.016 * k], [-1.68, yb - 0.003 + 0.01 * k], [-1.6, yb - 0.004]]; }, (i, j) => [gl, j === 2 ? 0x16171a : 0x0b0c0e], [1, 2, 3], [1, [0, 1]], [gl, 0x0b0c0e]); }
    // ===== 덕테일 립: 짧은 덱 끝이 들려 올라감 (차체 색 윗면 · 카본 뒷전 · 그늘진 아랫면) — 양 끝으로 갈수록 낮아져 덮개에 묻힘 =====
    { const XL = 0.68, xs = []; for (let i = 0; i <= 18; i++) xs.push(-XL + 2 * XL * i / 18);
      loftX(xs, (x) => {
        const ax = Math.abs(x), k = Math.max(0, 1 - Math.pow(ax / XL, 4)), kk = Math.sqrt(k), tY = (z) => nz(S.topY(z, ax), 1.5), zF = nz(faceZ(-1, ax, 1.47), -2.44), y1 = tY(-2.31), y2 = tY(-2.37), zz = (z) => -2.37 + (z + 2.37) * kk, yE = y2 + 0.024 * k;
        return [[-2.31, y1 - 0.006], [-2.31, y1 + 0.0004], [-2.37, y2 + 0.006 * k], [zz(zF - 0.004), yE - 0.0015 * k], [zz(zF - 0.016), yE], [zz(zF - 0.016), yE - 0.012 * k], [zz(zF - 0.004), yE - 0.02 * k], [zz(zF + 0.006), y2 + (1.468 - y2) * kk], [-2.37, y2 - 0.03]];
      }, (i, j) => (j >= 1 && j <= 3 ? [bd, PAINT] : j === 4 ? [gl, CF] : [gl, 0x0b0c0e]), [1, 4, 5, 7], [2, [0, 1]]); }
    // ===== 뒤: 가는 빛 띠(가운데 방패 · 빨간 빛 선 bar0) · 뒷문 판(ARDENTE · 손잡이 · 카메라) · 검은 아래 판(육각 그물 · 번호판 · 배기 넷 · 견인 고리 덮개 · 센서) =====
    decal(gl, [[-0.475, 1.391], [0.475, 1.391], [0.475, 1.447], [-0.475, 1.447]], rc(0.002), 0x050506, [0.08, 0.03]);
    for (const y of [1.3935, 1.4445]) line(ch, dens([[-0.47, y], [0.47, y]], 0.08), rc(0.0028), 0.0026, 0x8d9299);
    for (const s2 of [1, -1]) line(fx.bar0, dens([[s2 * 0.045, 1.419], [s2 * 0.47, 1.419]], 0.05), rc(0.0035), 0.008, RED);
    shield(o, fx.emb, R0, 0, 1.419, 0.58, [-1, 0, 0], [0, 1, 0]);
    line(gl, dens([[-0.47, 1.389], [-0.6, 1.335], [-0.655, 1.22], [-0.66, 1.058]], 0.04), rc(0.0012), 0.0045, GAP);
    line(gl, dens([[0.47, 1.389], [0.6, 1.335], [0.655, 1.22], [0.66, 1.058]], 0.04), rc(0.0012), 0.0045, GAP);
    { const q = facePt(-1, 0, 1.25, 0.0015); if (q) text(ch, 'ARDENTE', 0.04, q.p, [-1, 0, 0], [0, 1, 0], q.n, 0xeef1f4, 1.0, 1.9); }
    slabOn(ch, R0, -0.11, 1.112, 0.11, 1.13, 0.006, 0xc9cdd3, 0x8d9299, 2, 1);
    { const q = facePt(-1, 0, 1.121, 0.0075); if (q) disc(gl, q.p, q.n, [0, 1, 0], 0.007, 0.007, 0x050506, 8); }
    decal(gl, [[-0.6, 1.052], [0.6, 1.052], [0.69, 1.03], [0.76, 0.97], [0.81, 0.87], [0.84, 0.75], [0.8565, 0.61], [-0.8565, 0.61], [-0.84, 0.75], [-0.81, 0.87], [-0.76, 0.97], [-0.69, 1.03]], rc(0.006), 0x0b0c0e, [0.11, 0.09]);
    line(gl, dens(mirX(FAS.slice(1, -1)).reverse().concat(FAS.slice(1, -1)), 0.03), rc(0.0066), 0.006, GAP);
    { const r = 0.042, dx = r * Math.sqrt(3), IN = inset(FASF, 0.016), hole = (p) => (Math.abs(p[0]) < 0.315 && p[1] > 0.71 && p[1] < 0.93) || p[1] < 0.648 || (p[0] > 0.69 && p[0] < 0.75 && Math.abs(p[1] - 0.735) < 0.034);
      const inn = (p) => inPoly(p[0], p[1], IN) && !hole(p), run = (pts) => { let cur = []; for (const p of pts) { if (inn(p)) cur.push(p); else { if (cur.length > 1) line(gl, cur, rc(0.0082), 0.005, MESH); cur = []; } } if (cur.length > 1) line(gl, cur, rc(0.0082), 0.005, MESH); };
      for (let row = 0, cy = 0.545; cy < 1.04; row++, cy += 1.5 * r) {   // 뾰족한 위 육각: 윗변 지그재그 · 세로 변
        const ox = (row & 1) * dx / 2, zz = []; for (let x = -0.9 + ox; x < 0.92; x += dx) { zz.push([x - dx / 2, cy + r / 2], [x, cy + r]); if (inn([x + dx / 2, cy + r / 2]) && inn([x + dx / 2, cy - r / 2])) line(gl, [[x + dx / 2, cy + r / 2], [x + dx / 2, cy - r / 2]], rc(0.0082), 0.005, MESH); }
        run(zz);
      } }
    { const PR = rrect(-0.3, 0.722, 0.3, 0.918, 0.014); decal(mt, PR, rc(0.0072), 0x040405, 1); line(gl, dens(PR, 0.03, true), rc(0.0086), 0.006, 0x1f2024); }
    decal(gl, [[-0.255, 0.765], [0.255, 0.765], [0.255, 0.877], [-0.255, 0.877]], rc(0.0094), 0xd5d8dc, [0.1, 0.1]);
    { const q = facePt(-1, 0, 0.821, 0.01); if (q) text(gl, 'ARD-005', 0.056, q.p, [-1, 0, 0], [0, 1, 0], q.n, 0x15171b, 0.9, 1.1); }
    for (const s2 of [1, -1]) decal(gl, [[s2 * 0.08, 0.896], [s2 * 0.15, 0.896], [s2 * 0.15, 0.903], [s2 * 0.08, 0.903]], rc(0.0086), 0xf0f2f4, 0);
    { const q = facePt(-1, 0.72, 0.735, 0.0084); if (q) { disc(gl, q.p, q.n, [0, 1, 0], 0.026, 0.026, 0x020203, 14, 0.8); disc(gl, add(q.p, mul(q.n, 0.0006)), q.n, [0, 1, 0], 0.021, 0.021, 0x16171a, 14); } }   // 견인 고리 덮개
    for (const x of [-0.48, -0.24, 0.24, 0.48]) { const q = facePt(-1, x, 1.0, 0.007); if (q) disc(mt, q.p, q.n, [0, 1, 0], 0.011, 0.011, 0x1c1d20, 10); }
    // ===== 카본 디퓨저: 뒤로 갈수록 들리는 바닥 · 트윌 뒷면(차체 모서리를 따라 휨) · 지느러미 여덟 · 가운데 안개등 =====
    { const xs = []; for (let i = 0; i <= 28; i++) xs.push(-0.97 + 1.94 * i / 28);
      loftX(xs, (x) => DFP(dfZ(x)), (i, j) => (j >= 2 && j <= 5 ? [gl, ((i + j) & 3) < 2 ? 0x1b1c20 : 0x101114] : j === 1 ? [gl, 0x141518] : [gl, 0x0b0c0e]), [1, 2, 6, 7], [3, [-1, 0]], [gl, 0x0b0c0e]); }
    for (const vbx of [gl, mt]) for (const ex of [-0.545, -0.36, 0.36, 0.545]) { const E = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; E.push([ex + Math.cos(a) * 0.07, EXY + Math.sin(a) * 0.053]); } cutHole(vbx, (q) => [q[0], q[1]], E, (n, c) => n[2] < -0.5 && c[2] < -2.462 && c[1] > 0.44 && c[1] < 0.64); }
    for (const x of [-0.82, -0.66, -0.25, -0.1, 0.1, 0.25, 0.66, 0.82]) { const zB = dfZ(x), big = Math.abs(x) > 0.2; prism(gl, [[-2.17, 0.262], [zB - 0.022, 0.31], [zB - (big ? 0.03 : 0.022), big ? 0.6 : 0.5], [zB - 0.006, big ? 0.628 : 0.53], [zB + 0.01, big ? 0.628 : 0.53], [zB + 0.01, 0.34], [-2.17, 0.272]], x - 0.006, x + 0.006, 'x', 0x24262b); }
    { const z = dfZ(0) - 0.0065; gl.box(-0.03, 0.365, z - 0.003, 0.03, 0.5, z, 0x1f2024); decal(fx.tail, [[-0.018, 0.375], [0.018, 0.375], [0.018, 0.49], [-0.018, 0.49]], (x, y) => ({ p: [x, y, z - 0.0042], n: [0, 0, -1] }), RED, 0); }
    both((sd) => {
      const rp = RPt(sd), f = (off) => (u, v) => rp(u, v, off);
      // 화살 테일램프: 검은 집 · 은빛 테 · 브레이크 면 · 빛길 둘이 모서리 끝에서 만나 화살촉 · 안쪽 갈매기 둘 · 호박 순차등 · 후진등 · 붉은 렌즈
      decal(gl, TLP, f(0.002), 0x0a0506, [0.05, 0.03]);
      line(ch, dens(TLP, 0.02, true), f(0.003), 0.004, 0xd4d8de);
      decal(fx.brake, inset(TLP, 0.006), f(0.0032), 0xd8141c, [0.08, 0.04]);
      //  v41.4: 가는 LED 날 둘이 엉덩이 끝에서 화살촉으로 모임 · 그 사이 안쪽 빛길(갈매기 넷 — 바깥을 가리킴) · 안 끝도 뾰족
      line(fx.tail, dens([[0.485, 1.421], [0.51, 1.432], [0.66, 1.433], [0.76, 1.421], [0.845, 1.392], [0.925, 1.35], [0.982, 1.29]], 0.02), f(0.004), 0.006, RED);
      line(fx.tail, dens([[0.485, 1.421], [0.51, 1.409], [0.72, 1.406], [0.83, 1.38], [0.91, 1.342], [0.982, 1.29]], 0.02), f(0.004), 0.006, RED);
      for (const c of [0.7, 0.76, 0.82, 0.88]) { const yc = c < 0.72 ? 1.42 : c < 0.8 ? 1.413 : c < 0.85 ? 1.392 : 1.366, h = c < 0.85 ? 0.01 : 0.008; line(fx.tail, [[c - 0.014, yc + h], [c + 0.004, yc - 0.002], [c - 0.014, yc - h - 0.004]], f(0.0042), 0.004, RED); }
      for (let k = 0; k < 3; k++) { const x0 = 0.54 + k * 0.032, x1 = x0 + 0.024; decal(fx.amber, [[x0, 1.414], [x1, 1.414], [x1, 1.426], [x0, 1.426]], f(0.0045), AMBR, 0); }
      decal(gl, [[0.515, 1.414], [0.532, 1.414], [0.532, 1.426], [0.515, 1.426]], f(0.0045), 0xe9e9eb, 0);
      decal(sg, TLP, f(0.008), 0x8a1c24, [0.09, 0.05]);
      // 엉덩이 모서리 바람 출구 (세로 날개) · 반사등 · 센서
      { const RRf = projF(-1), Q = [[0.905, 0.63], [0.995, 0.63], [0.998, 0.93], [0.905, 0.93]].map(([x, y]) => [sd * x, y]); pocket(mt, RRf, Q, 0.05, WD, WKC, FLC); for (let k = 1; k <= 3; k++) { const x = sd * (0.905 + k * 0.023); fin(gl, RRf, [x, 0.64], [x, 0.92], -0.045, -0.004, 0.005, CB); } }
      decal(mt, [[0.885, 0.548], [0.975, 0.548], [0.97, 0.566], [0.885, 0.566]], f(0.0015), 0x8a1018, 0);
      for (const [x, y] of [[0.8, 1.02], [0.93, 0.99]]) { const q = rp(x, y, 0.0018); if (q) { disc(gl, q.p, q.n, [0, 1, 0], 0.013, 0.013, GAP, 10, 0.84); disc(bd, add(q.p, mul(q.n, 0.0004)), q.n, [0, 1, 0], 0.011, 0.011, PSH, 10); } }
      // 배기 둘씩 (v41.4 — 디퓨저 바깥 골 속 · 위는 빨간 앞날의 카본 다리 · 양옆은 디퓨저 지느러미): 열에 물든 티타늄 끝
      for (const ex of [0.36, 0.545]) exhaust(ch, mt, sd * ex, EXY);
      line(gl, dens([[0.27, 0.615], [0.635, 0.615]], 0.06), (x, y) => ({ p: [sd * x, y, dfZ(x) - 0.0072], n: [0, 0, -1] }), 0.006, ACC);
    });
    // ===== 실내 · 브레이크 캘리퍼 (차체에 고정 · 차체 색 — 도색을 따라감 · 검은 A-RS) =====
    interior(o, fx, false);
    for (const zc of WZ) for (const sd of [1, -1]) {
      const A0 = 0.56 * Math.PI, A1 = 0.84 * Math.PI, r0 = 0.168, r1 = 0.298, n = 5, pt = (a, r, x) => [x, WY + Math.sin(a) * r, zc + Math.cos(a) * r], xa = sd * (WX - 0.035), xb = sd * (WX + 0.075);
      for (let k = 0; k < n; k++) { const a = A0 + (A1 - A0) * k / n, b = A0 + (A1 - A0) * (k + 1) / n; hexa(bd, [pt(a, r0, xa), pt(b, r0, xa), pt(b, r1, xa), pt(a, r1, xa)], [pt(a, r0, xb), pt(b, r0, xb), pt(b, r1, xb), pt(a, r1, xb)], PAINT); }
      const am = (A0 + A1) / 2, tg = [0, Math.cos(am), -Math.sin(am)], rad = [0, Math.sin(am), Math.cos(am)];
      text(gl, 'A-RS', 0.03, pt(am, 0.233, xb + sd * 0.0015), mul(tg, sd), rad, [sd, 0, 0], 0x0a0a0b, 0.8);
    }
    // ===== 거리 단계 (같은 윤곽 · 같은 색 · 유리 집은 몸통 로프트에 함께) =====
    const L = { bd: new VB(), gl: new VB(), mt: new VB(), ch: new VB(), sg: new VB() };
    bodyLoft(L, true); interior(L, null, true);
    both((sd) => { L.bd.box(sd * 0.95, 1.45, 0.78, sd * 1.16, 1.585, 1.08, PAINT); prism(L.gl, [[sd * WSX, -2.255], [sd * WSX + 0.022, -2.3], [sd * WSX, -2.36], [sd * WSX - 0.022, -2.3]], ySl - 0.03, ySl + 0.022, 'y', CF); });   // 미러 · 날개 받침
    prism(L.gl, [[-2.12, 0.258], [-2.472, 0.335], [-2.478, 0.62], [-2.12, 0.6]], -0.94, 0.94, 'x', 0x0b0c0e);   // 디퓨저
    decal(L.gl, FASF, (x, y) => facePt(-1, x, y, 0.008), 0x0b0c0e, [0.3, 0.2]);   // 검은 아래 판
    const Lf = { hl0: new VB(), tail: new VB(), brake: new VB(), bar0: new VB() };
    both((sd) => {
      decal(L.gl, HP, (u, v) => facePt(1, sd * u, v, 0.01), 0x07080a, [0.1, 0.05]); decal(Lf.hl0, [[0.52, 0.955], [0.95, 1.015], [0.95, 1.027], [0.52, 0.967]], (u, v) => facePt(1, sd * u, v, 0.014), HLC, [0.1, 0.05]);
      decal(Lf.tail, TLP, (u, v) => facePt(-1, sd * u, v, 0.012), RED, [0.1, 0.03]);
      for (const ex of [0.36, 0.545]) disc(L.mt, [sd * ex, EXY, -2.485], [0, 0, -1], [0, 1, 0], 0.07, 0.054, 0x0b0c0d, 8);
      decal(L.gl, OI(1), (u, v) => { const q = facePt(1, sd * u, v, 0.012); return q && { p: [q.p[0], q.p[1], q.p[2] + 0.03], n: q.n }; }, 0x050506, [0.1, 0.1]);   // 바깥 흡입구 (누운 모서리 — 멀리서 쓰는 성긴 면 밖으로)
      for (const Q of [SIP, HOUT, BV]) decal(L.gl, Q, (z, y) => sidePt(sd, z, y, 0.008), 0x050506, [0.12, 0.12]);   // 옆 공기 길
    });
    for (const Q of [MO, SLOT]) decal(L.gl, Q, (x, y) => facePt(1, x, y, 0.016), 0x050506, [0.2, 0.15]);   // 가운데 입 · 윗 틈
    decal(Lf.bar0, [[-0.47, 1.41], [0.47, 1.41], [0.47, 1.428], [-0.47, 1.428]], (x, y) => facePt(-1, x, y, 0.006), RED, 0);
    both((sd) => decal(Lf.brake, inset(TLP, 0.006), (u, v) => facePt(-1, sd * u, v, 0.013), 0xd8141c, [0.15, 0.05]));
    bd.lo = L.bd; gl.lo = L.gl; mt.lo = L.mt; ch.lo = false; sg.lo = L.sg;
    for (const k in fx) fx[k].lo = Lf[k] || false;
    const W = wheel();
    const zB = nz(faceZ(1, 0.75, 1.0), 2.3) + 0.02;
    return { body: bd, gloss: gl, matte: mt, chrome: ch, sglass: sg, fx, mov: { wing }, wheel: W.tire, rim: W.rim, wheels: [[WX, WY, WZ[0], 1], [-WX, WY, WZ[0], 1], [WX, WY, WZ[1], 0], [-WX, WY, WZ[1], 0]], wr: WR,
      // 08_vehicle_eps.js: 계기판(운전석 덮개 화면) · 가운데 화면(대시 검은 유리 판) · 바닥 조명 · 헤드램프 빛줄기 · 빠른 주행 잔상(어깨 주름) — 시동 연출은 08_vehicle_eps_ardente.js
      //  anim: 시동 때 뒤 빨간 빛 선(bar0)이 가운데에서 양옆으로 그어짐 (x 크기 0 → 1)
      efx: { kind: 'ardente', screens: [{ id: 'cluster', p: [0.42, 1.34, 0.596], w: 0.29, h: 0.1, rx: -0.14 }, { id: 'center', p: [0, 1.24, 0.611], w: 0.34, h: 0.15, rx: -0.13 }],
        under: { w: 2.15, l: 4.7 }, beams: [[0.75, 1.0, zB], [-0.75, 1.0, zB]], trail: { y: 1.16, z0: -2.1, z1: 2.0, x: 1.08 },
        anim: (P, C) => { const m = P.fx && P.fx.bar0; if (m) m.scale.x = C.drv ? Math.max(0.001, clamp((C.t - 0.05) / 0.38, 0, 1)) : 1; } } };
  }
  // ---------- 실내 (o: gl · mt · ch) — lo: 멀리서 보는 상자 ----------
  function interior(o, fx, lo) {
    const { mt, gl, ch } = o, ALC = 0x161618, LEA = 0x202124, CAR = 0x0c0c0e, PB = 0x060607, YS = 0xe8b400, AMBC = 0xffc23a;
    if (lo) {
      mt.box(-0.84, 0.47, -2.2, 0.84, 0.5, 0.98, CAR); mt.box(-0.84, 0.95, 0.62, 0.84, 1.32, 1.0, LEA);
      for (const s of [1, -1]) for (const z of [-0.05, -1.0]) { mt.box(s * 0.22, 0.62, z - 0.24, s * 0.62, 0.88, z + 0.3, ALC); mt.box(s * 0.24, 0.88, z - 0.42, s * 0.6, 1.62, z - 0.26, ALC); }
      return;
    }
    // 바닥 · 앞 칸막이 · 짐칸 · 뒷좌석 뒤 벽
    mt.box(-0.86, 0.47, -2.2, 0.86, 0.5, 1.0, CAR); mt.box(-0.86, 0.5, 0.98, 0.86, 1.1, 1.02, PB);
    mt.box(-0.8, 0.62, -2.3, 0.8, 0.65, -1.4, LEA); mt.box(-0.74, 0.65, -2.31, 0.74, 1.48, -2.27, LEA); mt.box(-0.8, 0.5, -1.44, 0.8, 0.95, -1.4, ALC);
    mt.box(-0.76, 1.3, -2.28, 0.76, 1.312, -1.47, 0x141416);   // 짐칸 덮개 (패스트백 유리 아래)
    // 대시: 가죽 아래 · 알칸타라 윗면 · 노란 선 · 앰비언트 · 계기판 덮개 · 가운데 화면 판 · 송풍구
    hexa(mt, [[-0.84, 1.16, 0.62], [0.84, 1.16, 0.62], [0.84, 1.16, 1.0], [-0.84, 1.16, 1.0]], [[-0.84, 1.33, 0.645], [0.84, 1.33, 0.645], [0.84, 1.3, 1.02], [-0.84, 1.3, 1.02]], LEA, ALC);
    hexa(mt, [[-0.84, 0.95, 0.72], [0.84, 0.95, 0.72], [0.84, 0.95, 1.0], [-0.84, 0.95, 1.0]], [[-0.84, 1.16, 0.62], [0.84, 1.16, 0.62], [0.84, 1.16, 1.0], [-0.84, 1.16, 1.0]], LEA);
    gl.box(-0.84, 1.322, 0.64, 0.84, 1.328, 0.648, YS); if (fx) fx.amb.box(-0.84, 1.15, 0.612, 0.84, 1.156, 0.618, AMBC);
    hexa(gl, [[0.25, 1.27, 0.6], [0.59, 1.27, 0.6], [0.59, 1.27, 0.7], [0.25, 1.27, 0.7]], [[0.26, 1.41, 0.62], [0.58, 1.41, 0.62], [0.58, 1.41, 0.7], [0.26, 1.41, 0.7]], 0x0d0e10);
    hexa(gl, [[-0.19, 1.15, 0.617], [0.19, 1.15, 0.617], [0.19, 1.15, 0.632], [-0.19, 1.15, 0.632]], [[-0.19, 1.33, 0.641], [0.19, 1.33, 0.641], [0.19, 1.33, 0.656], [-0.19, 1.33, 0.656]], PB);
    for (const x of [-0.32, 0.32, -0.7]) { gl.box(x - 0.07, 1.04, 0.66, x + 0.07, 1.1, 0.675, CF); for (let k = 0; k < 3; k++) mt.box(x - 0.065, 1.048 + k * 0.018, 0.67, x + 0.065, 1.054 + k * 0.018, 0.678, 0x2a2b2e); }
    // 핸들: 04_motion.js WHEEL.uaz 고리 그대로 (손이 이 고리를 잡음) — 알칸타라 테 · 12시 노란 표시 · 카본 살 셋 · 방패 허브 · 기둥
    {
      const [cx, cy, cz, th, rr] = WHEEL.uaz, Rm = new THREE.Matrix4().makeRotationX(th), at = (x, y, z) => new V3(x, y, z).applyMatrix4(Rm).add(new V3(cx, cy, cz)).toArray();
      const nn = new V3(0, 0, 1).applyMatrix4(Rm).toArray(), up = new V3(0, 1, 0).applyMatrix4(Rm).toArray();
      mt.add(new THREE.TorusGeometry(rr, 0.018, 6, 26), mtx(cx, cy, cz, th, 0, 0), ALC);
      gl.add(new THREE.TorusGeometry(rr, 0.0186, 6, 3, 0.2), mtx(cx, cy, cz, th, 0, Math.PI / 2 - 0.1), YS);
      for (const a of [0, Math.PI, -Math.PI / 2]) MK.sweep(gl, [at(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.012), at(Math.cos(a) * (rr - 0.014), Math.sin(a) * (rr - 0.014), 0)], 0.011, CF, 4, { ell: [0.5, 1.5] });
      mt.add(new THREE.CylinderGeometry(0.06, 0.052, 0.05, 10), mtx(cx, cy, cz, th + Math.PI / 2, 0, 0), 0x121214);
      shield(o, fx && fx.emb, (u, v, off) => ({ p: at(u, v, -0.026 - off), n: mul(nn, -1) }), 0, 0, 0.42, [-1, 0, 0], up);
      for (const s of [1, -1]) gl.add(new THREE.BoxGeometry(0.012, 0.09, 0.05), mtx(...at(s * (rr + 0.02), 0, 0.035), th, 0, 0), CF);   // 변속 패들
      MK.sweep(mt, [at(0, 0, 0.03), [cx, 1.1, 0.64]], 0.03, 0x0e0f11, 8);
    }
    // 가운데 콘솔 (카본 윗면 · 빨간 시동 스위치 덮개)
    hexa(mt, [[-0.14, 0.5, -0.6], [0.14, 0.5, -0.6], [0.14, 0.5, 0.72], [-0.14, 0.5, 0.72]], [[-0.14, 0.97, -0.6], [0.14, 0.97, -0.6], [0.12, 1.1, 0.72], [-0.12, 1.1, 0.72]], LEA);
    hexa(gl, [[-0.12, 0.972, -0.1], [0.12, 0.972, -0.1], [0.11, 1.05, 0.62], [-0.11, 1.05, 0.62]], [[-0.12, 0.982, -0.1], [0.12, 0.982, -0.1], [0.11, 1.06, 0.62], [-0.11, 1.06, 0.62]], CF);
    gl.box(-0.02, 1.04, 0.42, 0.02, 1.062, 0.47, 0xc8101e);
    // 좌석: 버킷 넷 (알칸타라 · 가운데 띠 · 노란 바느질 · 옆 받침) — VEH_TYPES.uaz.seats (x ±0.42 · 엉덩이 y 0.95 · 앞 z −0.05 · 뒤 z −1.0)
    const seatC = (p) => (Math.abs(Math.abs(p[0]) - 0.42) < 0.075 ? 0x242528 : ALC);
    for (const s of [1, -1]) for (const [z, rear] of [[-0.05, false], [-1.0, true]]) {
      const cx = s * 0.42, tl = rear ? 0.24 : 0.2, z0 = z + 0.33, z1 = z - 0.22, bz = z - 0.24, P = (h, dx, dz = 0) => [cx + dx, 0.86 + h * Math.cos(tl) + dz * Math.sin(tl), bz - h * Math.sin(tl) + dz * Math.cos(tl)];
      MK.loftZ(mt, [[z1, 0.82, 0.19, 0.03, 0.06, 3, cx], [z1 + 0.04, 0.85, 0.215, 0.055, 0.08, 3.6, cx], [(z0 + z1) / 2, 0.85, 0.225, 0.05, 0.08, 4, cx], [z0 - 0.05, 0.86, 0.225, 0.06, 0.08, 4, cx], [z0, 0.83, 0.2, 0.04, 0.06, 3, cx]], seatC, 10);
      xf(mt, mtx(cx, 0.86, bz, -Math.PI / 2 - tl, 0, 0), (t) => MK.loftZ(t, [[0, 0, 0.2, 0.05, 0.04, 3], [0.05, 0, 0.225, 0.06, 0.05, 4], [0.45, 0, 0.23, 0.065, 0.045, 4], [0.6, 0, 0.19, 0.06, 0.04, 4], [0.64, 0, 0.15, 0.055, 0.035, 4], [0.7, 0, 0.165, 0.06, 0.04, 4], [0.78, 0, 0.15, 0.05, 0.035, 3.4], [0.8, 0, 0.12, 0.03, 0.02, 3]], (p) => (Math.abs(p[0]) < 0.075 ? 0x242528 : ALC), 10));
      for (const dx of [-0.2, 0.2]) { MK.sweep(mt, [P(0.04, dx, 0.05), P(0.3, dx * 1.02, 0.06), P(0.56, dx * 0.92, 0.04)], 0.045, ALC, 6, { cap: true }); MK.sweep(mt, [[cx + dx, 0.88, z1 + 0.02], [cx + dx * 1.02, 0.9, (z0 + z1) / 2], [cx + dx, 0.88, z0 - 0.04]], 0.04, ALC, 6, { cap: true }); }
      for (const dx of [-0.075, 0.075]) MK.sweep(gl, [P(0.08, dx, 0.047), P(0.55, dx, 0.047)], 0.003, YS, 3);
      mt.box(cx - 0.19, 0.5, z - 0.2, cx + 0.19, 0.78, z + 0.25, 0x0b0b0d);
    }
    // 문 안쪽 판: 검은 아래 · 알칸타라 위 · 노란 선 + 앰비언트 · 카본 팔걸이 · 티타늄 손잡이 · 스피커
    for (const s of [1, -1]) for (const [z0, z1, door] of [[-0.5, 0.95, 1], [-1.47, -0.56, 1], [-2.2, -1.52, 0]]) {
      const X = s * 0.78, yt = Math.min(S.F.belt(z0), S.F.belt(z1)) - 0.035;
      mt.box(X - s * 0.02, 0.5, z0, X + s * 0.01, 0.95, z1, 0x0c0c0e); mt.box(X - s * 0.02, 0.95, z0, X + s * 0.01, yt, z1, ALC);
      gl.box(X - s * 0.024, 1.15, z0 + 0.04, X - s * 0.02, 1.157, z1 - 0.04, YS); if (fx) fx.amb.box(X - s * 0.026, 1.135, z0 + 0.04, X - s * 0.022, 1.142, z1 - 0.04, AMBC);
      if (!door) continue;
      gl.box(X - s * 0.07, 0.98, z0 + 0.1, X - s * 0.02, 1.02, z1 - 0.12, CF);
      ch.box(X - s * 0.03, 1.08, z1 - 0.26, X - s * 0.02, 1.1, z1 - 0.12, TI);
      disc(ch, [X - s * 0.022, 0.72, (z0 + z1) / 2], [-s, 0, 0], [0, 1, 0], 0.08, 0.08, 0x3a3d44, 14, 0.82); disc(mt, [X - s * 0.021, 0.72, (z0 + z1) / 2], [-s, 0, 0], [0, 1, 0], 0.07, 0.07, 0x101114, 14);
    }
  }
  // ---------- 휠: 23인치급 타이어 · 단조 트윈 5스포크 (무광 검정 옆 · 깎은 면) · 광택 립 · 센터 록 육각 너트 · 구멍 뚫린 카본 세라믹 디스크 ----------
  function wheel() {
    // v41.4: 단조 Y 10스포크 — 허브에서 가는 살 열이 나와 반쯤에서 둘로 갈라짐(림 끝 20) · 오목(허브가 안으로 · 살이 테로 오른 뒤 배럴로 떨어짐) · 건메탈 + 앞면 반 깎은 은빛 · 테 안쪽 노란 핀라인 · 센터 록 너트
    //  캘리퍼(차체 · 바퀴 기준 바깥 7.5 cm 까지)가 살 사이로 보이게 뒤판 없음 · 구멍 뚫린 카본 세라믹 디스크
    const t = new VB(), m = new VB(), RL = 0.33, WR = S.WR, GM = 0x2a2c31, CUT = 0xc9cdd3, SIDE = 0x17181b, PIN = 0xe8b400;
    MK.latheX(t, [[-0.112, 0.336], [-0.14, 0.366], [-0.147, 0.404], [-0.138, 0.43], [-0.11, 0.44], [0.11, 0.44], [0.138, 0.43], [0.147, 0.404], [0.14, 0.366], [0.112, 0.336]], 26, (p, i) => (i === 2 || i === 7 ? 0x1a1a1c : i >= 4 && i <= 5 ? 0x0d0d0e : 0x121213), (p) => [0, p[1], p[2]]);
    for (const sd of [1, -1]) {
      MK.latheX(m, [[sd * 0.108, RL - 0.004], [sd * 0.14, RL - 0.002], [sd * 0.146, RL + 0.006], [sd * 0.138, RL + 0.012], [sd * 0.122, RL + 0.01]], 18, (p, i) => (i === 0 ? PIN : i === 1 ? 0x9a9ea5 : 0xf0f2f4), () => [sd, 0, 0]);
      MK.latheX(m, [[sd * 0.115, RL - 0.008], [sd * 0.02, RL - 0.012]], 20, 0x15161a, (p) => [0, -p[1], -p[2]]);
      //  살 단면 자리 [반지름 r, 면 x, 갈라짐 각, 반폭] — 허브 → 갈라짐 → 테 → 배럴 속으로
      const pt = (r, x, a, w, dd) => { const ca = Math.cos(a), sa = Math.sin(a); return [x - sd * dd, ca * r - sa * w, sa * r + ca * w]; }, D = 0.02;
      const bar = (A, B, a0, a1, cut, flat) => {   // A, B = [r, x, 반폭] 한 살 조각 (앞면 · 양옆)
        const f0 = pt(A[0], A[1], a0, -A[2], 0), f1 = pt(A[0], A[1], a0, A[2], 0), f2 = pt(B[0], B[1], a1, B[2], 0), f3 = pt(B[0], B[1], a1, -B[2], 0);
        const b0 = pt(A[0], A[1], a0, -A[2], D), b1 = pt(A[0], A[1], a0, A[2], D), b2 = pt(B[0], B[1], a1, B[2], D), b3 = pt(B[0], B[1], a1, -B[2], D), mid = mul(add(f0, f2), 0.5);
        if (cut) { const g0 = add(mul(f0, 0.45), mul(f1, 0.55)), g3 = add(mul(f3, 0.45), mul(f2, 0.55)); quad(m, f0, g0, g3, f3, CUT, [sd, 0, 0]); quad(m, g0, f1, f2, g3, GM, [sd, 0, 0]); } else quad(m, f0, f1, f2, f3, GM, [sd, 0, 0]);
        if (flat) return;
        quad(m, f0, f3, b3, b0, SIDE, sub(mul(add(f0, f3), 0.5), mid)); quad(m, f1, f2, b2, b1, SIDE, sub(mul(add(f1, f2), 0.5), mid));
      };
      for (let k = 0; k < 10; k++) {
        const ac = k / 10 * TAU + 0.16, H = [0.074, sd * 0.098, 0.012], M = [0.178, sd * 0.126, 0.011];
        bar(H, M, ac, ac, true);
        for (const tw of [-1, 1]) { const a1 = ac + tw * 0.045, a2 = ac + tw * 0.088, R = [0.312, sd * 0.139, 0.0085], Bq = [0.33, sd * 0.112, 0.0075]; bar([M[0], M[1], 0.0072], R, a1, a2, tw > 0); bar(R, Bq, a2, a2 + tw * 0.004, false, true); }
      }
      MK.latheX(m, [[sd * 0.09, 0.085], [sd * 0.108, 0.08], [sd * 0.116, 0.06], [sd * 0.116, 0.0]], 10, (p, i) => (i <= 1 ? 0x1a1b1e : 0x2a2b2f), () => [sd, 0, 0]);
      { const g = new THREE.CylinderGeometry(0.04, 0.04, 0.03, 6); g.rotateZ(Math.PI / 2); m.add(g, mtx(sd * 0.128, 0, 0), TI); }
      disc(m, [sd * 0.1435, 0, 0], [sd, 0, 0], [0, 1, 0], 0.017, 0.017, 0x0b0c0d, 8); disc(m, [sd * 0.144, 0, 0], [sd, 0, 0], [0, 1, 0], 0.012, 0.012, PIN, 8, 0.7);
    }
    MK.annX(m, 0, 0, 0, 0.15, 0.292, 24, (k) => (k % 2 ? 0x3e4045 : 0x36383c), 0.028);
    MK.annX(m, 0.03, 0, 0, 0.0, 0.15, 12, 0x2a2b2e, 0.01, false);
    for (const sd of [1, -1]) for (const [r, off] of [[0.2, 0], [0.245, 0.5]]) for (let k = 0; k < 14; k++) { const a = (k + off) / 14 * TAU, c = [sd * 0.0146, Math.cos(a) * r, Math.sin(a) * r], h = 0.0075, t1 = [0, -Math.sin(a), Math.cos(a)], r1 = [0, Math.cos(a), Math.sin(a)]; quad(m, add(c, mul(t1, h)), add(c, mul(r1, h)), add(c, mul(t1, -h)), add(c, mul(r1, -h)), 0x151618, [sd, 0, 0]); }
    const tire = t.build(), rim = m.build();
    const lt = new VB(), g = new THREE.CylinderGeometry(WR, WR, 0.29, 10); g.rotateZ(Math.PI / 2); lt.add(g, null, 0x151517);
    const lr = new VB(); for (const sd of [1, -1]) { const d = new THREE.CircleGeometry(RL, 10); d.rotateY(sd * Math.PI / 2); lr.add(d, mtx(sd * 0.146, 0, 0), 0x2c2e33); }
    tire.userData.lo = lt.build(); rim.userData.lo = lr.build();
    return { tire, rim };
  }
  VehModels.register('uaz_ardente', () => build(VSKINS.uaz_ardente));
})();
