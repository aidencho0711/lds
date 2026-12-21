// ============================================================
// 05_models_vskin_ardente.js — v41 엡실론 ARDENTE RS (EP-V005) — UAZ 자리 슈퍼 SUV · v41.5 낮은 쿠페 슈퍼 SUV 로 차체 · 구조 · 비율을 처음부터 다시 (자체 배지 · 글자 · 램프 그래픽) · v41.51 앞 얼굴 (펜더 눈썹 · 각진 칼날 램프 · V 부리 · 두꺼운 날)
//  · 비율 (v41.5): 길이 5.05 m(앞 2.50 ~ 뒤 −2.55) · 보이는 휠베이스 2.96 m(바퀴 z ±1.48 — 물리 바퀴는 그대로) · 폭 1.96 m(거울 2.24) · 높이 1.62 m · 23인치급 바퀴(반지름 0.44)
//    탄 사람은 37 cm 낮게 앉음(VSKINS seats 0.58) — 그래서 지붕을 1.62 m 로 낮출 수 있음 · 높이/폭 0.83 · 짧은 앞 오버행(1.0 m) · 뒤 오버행 1.07 m
//  · 실루엣: 높은 벨트라인(앞 1.15 → 뒤 1.24 · 뒤로 오르는 쐐기) · 낮고 좁은 검은 유리 집(지붕 정점은 앞좌석 머리 위) · 지붕이 한 호로 짧고 크게 누운 뒷유리(z −1.82 → −2.36)로
//    · 유리 집은 뒤 엉덩이보다 한쪽 20 cm 좁고(텀블홈 — 어깨 위로 안쪽으로 기욺) · 앞 펜더가 바퀴 위로 부풀어 보닛 가장자리보다 4 cm 솟음(보닛은 펜더 사이 · 코로 떨어지는 V 능선 둘)
//    · 가장 넓은 곳 = 뒤 바퀴 위 엉덩이(반폭 0.99 · 문 허리 0.92) · 옆면은 어깨 주름 아래로 둥글게 볼록 · 쐐기 주름 아래 오목한 띠(선 하나로 만남) · 둥근 뒤 모서리
//    · 바퀴를 감싸는 각진 차체 색 아치(위 4 cm · 옆 6 ~ 9 cm 틈 · 얇은 검은 립) · 검은 문턱 덮개와 새틴 날
//  · 평면 (3차): 위에서 보면 코 · 꼬리가 좁음 — 앞 바퀴의 반폭 0.97 → 코 0.74 로 마지막 0.3 m 에서 깎이고 얼굴은 위로 갈수록 뒤로 누움(끝 휘기 warp) · 뒤 모서리도 앞으로 둥글게
//    · 뒤 어깨 주름은 뒤 바퀴 뒤에서 0.97 높이로 내려와, 뒤에서 보면 램프 줄 아래로 엉덩이가 뒷문보다 한쪽 ~10 cm 넓음(뒷문이 두 엉덩이 사이에 앉음)
//  · 차체 = 길이 방향 단면 로프트 둘: 아래 몸통(바닥 · 휠 우물 · 아치 · 옆 · 주름 · 어깨 · 벨트 + 보닛 · 뒤 덱) · 유리 집(광택 검정 A 필러 · 창틀 · 지붕 · C 필러 · 짙은 앞 유리 · 거의 검은 뒷유리 — 차체 색은 벨트에서 끝)
//    벨트 ~ 창틀 사이 옆 띠(앞문 · 뒷문 유리 · 검은 B 필러 · 쪽창 기둥 · 뾰족한 쪽창)는 옆 윤곽 그대로 면 위에 펴 붙임
//  · 앞 (v41.51): 보닛보다 3.6 cm 솟은 펜더 윗마루가 램프 바깥 위로 내려와 2.8 cm 내민 눈썹(차체 색 입술) — 램프는 그 아래 3 cm 우묵한 소켓 · 얼굴은 3 × 2 cm 격자를 끝 휘기로 빚음(평면에서 뾰족한 코 · 누운 면)
//    · 보닛 앞 끝은 방패 위로 내려온 V 가름선(부리 — 그 위 7 cm 가 45° 로 꺾여 누움) · 넓은 검은 입 하나 — 가운데 육각 그릴(큰 육각 그물 · 레이더 육각) · 바깥 흡입구 둘(차체 색 루버 셋) · 아래 그릴(차체 색 기둥 넷 · 빈 번호판) — 입의 날은 3 cm 두께 차체 색 벽
//    · 램프: 볼록한 각진 칼날(안 끝 뾰족 → 바깥 끝 높이 11 cm · 모서리로 감김) 속 — 아랫선 주간등 · 바깥에서 위로 꺾이는 갈고리와 나란한 둘째 빗금 · 프로젝터 둘 · 은빛 반사판 · 호박 순차등 · 크롬 테
//    · 방패 'A' 엠블럼 · 둥근 안개등 · 주차 센서 · 카본 스플리터
//  · 옆: 문 가름선 · 숨은 손잡이 · 앞 펜더 아가미(루버 셋) · 연료 뚜껑(−x) · 차체 색 거울(카본 아랫면 · 호박색 줄) · 상어 지느러미 · 와이퍼 · 열선
//  · 뒤: 높은 화살 테일램프(LED 날 둘이 바깥 끝에서 화살촉으로 · 갈매기 빛길 셋 · 호박 · 후진)를 잇는 검은 빛 띠와 빨간 선 · ARDENTE 글자 · 램프 아래 깊은 선반 주름 · V 주름
//    · 옆이 V 로 기운 들어간 번호판 자리(빈 판 · 등 · 카메라) · 방패 엠블럼 · 덕테일 립 · 모서리 바람 출구 · 큰 광택 검정 범퍼(육각 그물 띠 · 반사등 · 센서) · 디퓨저 지느러미 다섯 · 가운데 안개등 · 양쪽 티타늄 배기 둘씩
//  · 액티브 지붕 스포일러(mov.wing): 뒷유리 맨 위(z −1.74 ~ −2.0) 지붕 끝의 얇은 트윌 카본 날개(빨간 입술 · 끝판 · 램 둘 · 셋째 브레이크등 brake2) — 회전축이 뒷전이라 에어브레이크 때 앞전이 들림 (08_vehicle_eps_ardente.js)
//  · 실내: 버킷 시트 넷(VSKINS seats) · 대시(계기판 차양 · 가운데 화면 · 송풍구 · 노란 선 · 앰비언트) · 3스포크 카본 핸들(VSKINS wheel · 04_motion.js WHEEL) · 콘솔(빨간 시동 덮개) · 문 안쪽 판 · 지붕 안감 · 짐칸
//  · 바퀴: 23인치급 단조 Y 10스포크(건메탈 + 깎은 면 · 광택 테 · 노란 핀라인 · 센터 록 너트) · 구멍 뚫린 카본 세라믹 디스크 · 노란 캘리퍼(A-RS)
//  · 도색 갈고리: 차체 색 면은 모두 'body' 묶음(정점 색 흰색 — 05_models_vpaint.js 가 고른 색 · 고급 도색 · 무늬를 그림 · 오목한 곳만 PSH) · 카본 · 검정은 gloss · 크롬 · 티타늄은 chrome
//  · 08_vehicle_eps.js 약속: fx(hl0~2 · bar0 · amber · emb · tail · brake · amb) · mov.wing(fx.brake2) · efx(kind 'ardente') — 연출은 08_vehicle_eps_ardente.js
//  · 실제 자동차 회사 · 브랜드의 이름 · 로고 · 램프 모양은 쓰지 않는다 (비율 · 구조 · 면만 참고 — 방패 'A' 와 지어낸 글자 · 빈 번호판)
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
  // ARDENTE RS — 형상 (단면 표 · 아치 · 면 묻기) — 2026-12-22 우르스형 비율: 길이 5.05 · 축거 2.96 · 지붕 1.62 · 너비 ±1.0
  // ============================================================
  const S = (() => {
    //  ZN · ZT = 차체 코 · 꼬리 면 (스플리터 · 검은 뒤 범퍼가 그 밖으로 2.50 / −2.55 까지) · ZWS 앞유리 밑 · ZRG 뒷유리 밑 · 바퀴 z ±1.48 · 트랙 0.84
    const WX = 0.84, WY = 0.44, WR = 0.44, WZ = [1.48, -1.48], INX = 0.62, ZN = 2.47, ZT = -2.505, ZWS = 0.85, ZRG = -2.36, FLE = 0.075, FLO = 0.022, TB = 0.42, LIPH = 0.022, YSK = 0.37;
    const T = {
      // 바닥 높이 · 어깨 주름 반폭(가장 넓은 선) · 어깨 주름 높이 · 벨트(어깨 윗선 = 옆 유리 밑 · 보닛 옆 · 덱 옆) · 벨트 x
      yb0: [[ZT, 0.4], [-2.49, 0.33], [-2.45, 0.27], [-2.38, 0.235], [-2.25, 0.215], [-2.05, 0.2], [2.05, 0.2], [2.25, 0.21], [2.38, 0.225], [2.44, 0.245], [ZN, 0.27]],
      w: [[ZT, 0.7], [-2.5, 0.76], [-2.48, 0.81], [-2.45, 0.85], [-2.4, 0.89], [-2.33, 0.925], [-2.24, 0.952], [-2.12, 0.972], [-1.95, 0.976], [-1.8, 0.978], [-1.5, 0.978], [-1.2, 0.97], [-0.9, 0.95], [-0.5, 0.925], [0.0, 0.918], [0.5, 0.928], [0.85, 0.946], [1.2, 0.962], [1.5, 0.968], [1.8, 0.966], [2.05, 0.958], [2.17, 0.945], [2.26, 0.92], [2.33, 0.885], [2.39, 0.85], [2.43, 0.82], [2.455, 0.79], [ZN, 0.74]],
      yc: [[ZT, 0.9], [-2.495, 0.925], [-2.475, 0.94], [-2.44, 0.95], [-2.3, 0.958], [-2.1, 0.97], [-1.98, 0.995], [-1.88, 1.035], [-1.78, 1.08], [-1.68, 1.105], [-1.6, 1.11], [-0.8, 1.09], [0.0, 1.07], [0.85, 1.052], [1.5, 1.03], [2.0, 0.995], [2.25, 0.968], [2.38, 0.94], [2.44, 0.915], [ZN, 0.88]],
      belt: [[ZT, 1.11], [-2.495, 1.14], [-2.485, 1.16], [-2.47, 1.178], [-2.45, 1.19], [-2.42, 1.2], [-2.36, 1.207], [-2.2, 1.215], [-1.9, 1.238], [-1.5, 1.225], [-1.0, 1.2], [-0.4, 1.18], [0.3, 1.16], [0.85, 1.15], [1.2, 1.145], [1.5, 1.132], [1.8, 1.108], [2.05, 1.08], [2.25, 1.045], [2.35, 1.012], [2.41, 0.985], [2.44, 0.962], [2.458, 0.942], [ZN, 0.915]],
      bx: [[ZT, 0.5], [-2.495, 0.54], [-2.48, 0.58], [-2.45, 0.62], [-2.38, 0.66], [-2.2, 0.7], [-1.95, 0.72], [-1.5, 0.762], [-1.0, 0.788], [-0.4, 0.798], [0.3, 0.8], [0.85, 0.805], [1.5, 0.81], [2.0, 0.8], [2.2, 0.78], [2.3, 0.75], [2.38, 0.715], [2.43, 0.69], [2.455, 0.665], [ZN, 0.62]],
      // 보닛 가운데 높이 · 가운데 돋은 판(플래토) 주름 x
      hc: [[ZWS, 1.168], [1.2, 1.148], [1.6, 1.118], [2.0, 1.078], [2.25, 1.04], [2.35, 1.008], [2.41, 0.978], [2.44, 0.957], [2.458, 0.94], [ZN, 0.92]],
      xp: [[ZWS, 0.44], [1.6, 0.38], [2.0, 0.335], [2.38, 0.29], [ZN, 0.27]],
      // 유리 집: 지붕 · 앞유리 · 뒷유리 가운데 높이(덱 뒤로 이어짐) · 지붕 끝 반폭 · 지붕 가로 굽음 · 창틀(DLO) 윗선
      //  앞유리 (0.85, 1.085) → (0.10, 1.595) 34° · 지붕 꼭대기 1.62 (앞좌석 위) · 뒷머리 위 1.58 · 지붕 끝(−1.42, 1.53) 에서 한 호로 뒷유리(21°) → 덕테일 덱 1.21 → 뒤 면
      rf: [[ZT, 1.13], [-2.5, 1.16], [-2.49, 1.182], [-2.475, 1.197], [-2.455, 1.207], [-2.43, 1.214], [ZRG, 1.235], [-2.2, 1.305], [-2.0, 1.39], [-1.9, 1.43], [-1.82, 1.46], [-1.72, 1.492], [-1.6, 1.522], [-1.5, 1.542], [-1.4, 1.558], [-1.24, 1.578], [-1.0, 1.598], [-0.7, 1.613], [-0.4, 1.62], [-0.15, 1.619], [0.0, 1.605], [0.06, 1.588], [0.2, 1.514], [0.4, 1.408], [0.6, 1.302], [ZWS, 1.17]],
      xr: [[ZT, 0.48], [-2.46, 0.54], [-2.42, 0.565], [ZRG, 0.575], [-2.1, 0.578], [-1.9, 0.584], [-1.72, 0.592], [-1.5, 0.603], [-1.2, 0.614], [-0.7, 0.628], [0.0, 0.632], [0.06, 0.63], [ZWS, 0.78]],
      cr: [[ZT, 0.004], [-2.45, 0.01], [ZRG, 0.018], [-1.7, 0.03], [-1.2, 0.04], [0.1, 0.04], [0.5, 0.025], [ZWS, 0.0]],
      dl: [[ZT, 1.0], [-1.86, 1.0], [-1.8, 1.235], [-1.75, 1.29], [-1.65, 1.36], [-1.5, 1.42], [-1.3, 1.468], [-1.0, 1.51], [-0.7, 1.54], [-0.4, 1.558], [-0.1, 1.565], [0.05, 1.555], [0.2, 1.49], [0.4, 1.386], [0.6, 1.28], [0.8, 1.16], [ZWS, 1.0]],
    };
    const F = {}; for (const k in T) F[k] = mono(T[k]);
    // v41.51 펜더 눈썹: 앞 0.5 m 에서 펜더 윗마루(벨트)만 3.6 cm 더 솟음(안쪽은 보닛으로 완만히 내려감 · 18°) — 보닛은 그대로라 앞에서 보면 램프 바깥 위로 펜더가 불룩 솟고 코끝까지 이어짐
    const BRW = (z) => 0.036 * sstep(1.95, 2.3, z), BR = (z) => BRW(z) - 0.016 * sstep(2.36, ZN, z);   // BRW: 보닛 쪽 비탈 폭(코끝에서 줄지 않게 — 면이 비틀리지 않음)   // 코끝 0.12 m 에서 다시 내려와 램프 바깥 위 모서리로 (옆에서 둥근 코)
    // ---------- 아치 (각진 사다리꼴 — 평평한 윗변 · 비스듬한 옆) ----------
    const hexPts = (zc, e) => [[zc + 0.5 + e, 0.0], [zc + 0.5 + e, 0.4], [zc + 0.43 + e * 0.9, 0.7 + e * 0.5], [zc + 0.24 + e * 0.5, 0.915 + e], [zc - 0.24 - e * 0.5, 0.92 + e], [zc - 0.43 - e * 0.9, 0.7 + e * 0.5], [zc - 0.5 - e, 0.4], [zc - 0.5 - e, 0.0]];
    function archTop(z, e) {
      for (const zc of WZ) { const H = hexPts(zc, e); if (z > H[0][0] || z < H[7][0]) continue; for (let k = 1; k < 6; k++) { const a = H[k], b = H[k + 1]; if (z <= a[0] && z >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - z) / ((a[0] - b[0]) || 1); } return 0.4; }
      return null;
    }
    // 쐐기 주름: 앞 바퀴 뒤 낮은 곳(0.5)에서 뒤 아치 앞 모서리 위(0.86)까지 곧게 오르는 날카로운 선 — 그 아래는 문을 따라 오목한 띠(위 볼록면과 선 하나로 만남)
    const SQT = mono([[-1.0, 0.86], [-0.4, 0.76], [0.3, 0.632], [0.92, 0.52]]);
    const sqDepth = (z) => (z > 0.94 || z < -0.98 ? 0 : 0.017 * sstep(0.94, 0.8, z) * sstep(-0.98, -0.84, z));
    const qBot = (qT) => Math.max(YSK + 0.05, qT - 0.2);   // 오목한 띠 아래 끝
    // ---------- 아래 몸통 반 단면 (+x 쪽, 바닥 가운데 → 벨트 → (보닛 · 덱) 윗면 가운데) ----------
    const NLOW = 17;   // 벨트까지 줄 수 (0 바닥 … 16 벨트)
    //  옆면 x: 어깨 주름(yc)이 가장 넓고 아래로 둥글게 들어감(볼록) · 쐐기 주름 아래는 오목한 띠(sin) · 뒤 바퀴 뒤는 꼬리로 갈수록 아래가 말려 듦
    const sideAt = (z, y, W, b, yc) => {
      const u = clamp((yc - y) / Math.max(0.1, yc - b), 0, 1); let x = W - 0.048 * u * u - 0.02 * u * u * u * u;
      const dq = sqDepth(z); if (dq > 0) { const qT = SQT(z), qB = qBot(qT); if (y < qT && y > qB) x -= dq * Math.pow(Math.sin(Math.PI * (qT - y) / (qT - qB)), 0.85); }
      x += 0.036 * sstep(-0.85, -1.2, z) * sstep(-2.42, -2.08, z) * Math.sin(Math.PI * clamp(u / 0.6, 0, 1));   // 뒤 엉덩이: 어깨 주름 아래로 한 번 더 부풂 (뒤에서 보면 램프 줄 아래로 넓어짐)
      if (z < -2.1) x -= 0.035 * sstep(-2.1, -2.45, z) * Math.pow(u, 1.4);
      return x;
    };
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
    const archFade = (z) => sstep(0, 0.03, Math.min(...WZ.map((zc) => Math.min(Math.abs(z - zc - 0.5), Math.abs(z - zc + 0.5)))));
    function lowHalf(z, lo, noArch) {
      const b = F.yb0(z), W = F.w(z), br = BR(z), yb = F.belt(z) + br, xb = Math.min(F.bx(z), W - 0.04), yc = Math.min(F.yc(z), yb - 0.035), P = [], K = [], row = (x, y, k) => { P.push([x, y]); K.push(k); };
      const sx = (y) => sideAt(z, y, W, b, yc);
      const A = noArch ? null : archTop(z, 0), Fy = noArch ? null : archTop(z, FLE), fo = A !== null ? FLO * archFade(z) : 0;
      const ysk = Math.min(YSK, b + 0.55 * (yc - b));
      row(0, b, 'u');
      let L;   // 옆면 아래 시작 높이
      if (A !== null) {   // 아치: 우물 · 아치 테(얇은 검은 립) · 차체 색 플레어(바깥으로 부풀었다 위로 갈수록 몸통에 묻힘)
        row(INX, b, 'w'); row(INX, A, 'w'); row(INX, A, 'w'); row(sx(A) + fo, A, 'l');
        const y5 = Math.min(A + LIPH, yc - 0.12), y6 = Math.max(y5 + 0.01, Math.min(nz(Fy, A + FLE), yc - 0.08)); row(sx(y5) + fo * 0.92, y5, 'l2'); row(sx(y6) + fo * 0.2, y6, 'f2'); L = y6;
      } else { row(W - 0.16, b, 'u'); row(sx(b) - 0.035, b + 0.012, 'r'); row(sx(b + 0.05) - 0.012, b + 0.05, 'r'); row(sx(ysk), ysk, 'sk'); const y5 = ysk + (yc - ysk) * 0.08, y6 = ysk + (yc - ysk) * 0.16; row(sx(y5), y5, 's'); row(sx(y6), y6, 's'); L = y6; }
      // 쐐기 주름: 아래 끝에서 깎인 면 → 주름 바로 아래가 가장 깊고 주름에서 바깥으로 꺾임
      const qT = SQT(z), dq = sqDepth(z), useQ = dq > 0.0005 && qT > L + 0.03 && qT < yc - 0.06;
      if (useQ) { const qB = qBot(qT), ya = Math.max(L + 0.015, qT - (qT - qB) * 0.62), yb3 = Math.max(ya + 0.01, qT - (qT - qB) * 0.3); row(sx(ya), ya, 's'); row(sx(yb3), yb3, 's'); row(sx(qT), qT, 'q2'); }
      else { const ya = L + (yc - L) * 0.12, yb2 = L + (yc - L) * 0.24, yc2 = L + (yc - L) * 0.3; row(sx(ya), ya, 's'); row(sx(yb2), yb2, 's'); row(sx(yc2), yc2, 's'); }
      const y8 = P[P.length - 1][1];
      for (const f of [0.4, 0.75]) { const y = y8 + (yc - y8) * f; row(sx(y), y, 's'); }
      row(W, yc, 'k');
      // 어깨: 주름 → 벨트 (뒤 엉덩이에서는 넓게 누운 윗면 · 앞 펜더에서는 좁은 윗면)
      const D = W - xb, H = yb - yc;
      row(W - D * 0.3, yc + H * 0.24, 'h'); row(W - D * 0.6, yc + H * 0.55, 'h'); row(W - D * 0.86, yc + H * 0.84, 'h');
      row(xb, yb, 'b');
      // 윗면 (보닛 · 덱 — 유리 집 구간은 덱과 같은 식으로 채워 두고 그리지 않음)
      if (z >= ZWS) {   // 보닛: 펜더 윗선(벨트) → 보닛 가름선 → 바깥 보닛 → 날카로운 두 주름이 만드는 돋은 가운데 판(코로 갈수록 좁아짐)
        const hc = F.hc(z), xp = Math.min(F.xp(z), xb - 0.12), xs = xb - 0.035 - 2.0 * BRW(z), yS = yb - br - 0.04 * sstep(ZWS, ZWS + 0.2, z) * sstep(ZN, 2.36, z), yF = Math.max(yS + 0.004, hc - 0.022), xm = (xs + xp + 0.014) / 2;
        row(xs, yS, 'bd'); row(xm, yS + (yF - yS) * 0.62, 't'); row(xp + 0.014, yF, 'bd'); row(xp, hc - 0.003, 'bd'); row(xp * 0.66, hc + 0.002, 't'); row(xp * 0.33, hc + 0.005, 't'); row(0.05, hc + 0.006, 't'); row(0, hc + 0.006, 't');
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
        z.push(ZT, -2.49, -2.47, -2.44, -2.38, -2.3, ZRG, -1.0, -0.4, 0.3, ZWS, 2.25, 2.36, 2.42, 2.455, ZN);
        for (const zc of WZ) { for (const p of hexPts(zc, 0).slice(1, 7)) z.push(p[0]); z.push(zc); }
        z.sort((a, b) => a - b); return z.filter((v, i) => i === 0 || v - z[i - 1] > 0.0025);
      }
      z.push(ZT, -2.5, -2.495, -2.49, -2.485, -2.478, -2.47, -2.462, -2.455, -2.447, -2.44, -2.43, -2.415, -2.4, -2.38, -2.35, -2.3, -2.26, -2.22, -2.18);
      for (const zc of WZ) {
        const H0 = hexPts(zc, 0), H1 = hexPts(zc, FLE);
        for (const p of [H0[1], H0[6]]) z.push(p[0], p[0] + 0.004, p[0] - 0.004);
        for (const p of [H0[2], H0[3], H0[4], H0[5], H1[2], H1[3], H1[4], H1[5]]) z.push(p[0]);
        seg(zc - 0.43, zc + 0.43, 6);
      }
      seg(-0.86, 0.86, 16); seg(-2.12, -2.06, 1); seg(2.1, 2.3, 3);
      z.push(2.32, 2.34, 2.36, 2.38, 2.4, 2.415, 2.43, 2.44, 2.45, 2.458, 2.465, ZN);
      z.push(ZWS, ZWS + 0.04, ZWS - 0.03, ZRG + 0.03, 0.92, 0.9, -0.98, -1.0);
      z.sort((a, b) => a - b); return z.filter((v, i) => i === 0 || v - z[i - 1] > 0.0025);
    }
    return { F, T, BR, BRW, WZ, WX, WY, WR, INX, ZN, ZT, ZWS, ZRG, FLE, TB, NLOW, YSK, lowHalf, cabRows, sideCab, yEdge, dRow, archTop, hexPts, sideX, topY, faceZ, inside, sidePt, topPt, facePt, decal, sideD, cabD, faceD, topD, ringOf, stations, SQT, sqDepth };
  })();
  // ============================================================
  // ARDENTE RS — 차체 · 유리 집 로프트, 옆 띠
  // ============================================================
  const PAINT = 0xffffff, PSH = 0xd4d4d4, RGL = 0x0a0c10, BLK = 0x0b0c0e, CF = 0x17181b, GLT = 0x0d1015, GAP = 0x020203;
  // 아래 몸통 로프트 (o: bd 도색 · gl 광택 검정/카본 · mt 무광)
  const LO_ROWS = [0, 1, 2, 4, 5, 6, 9, 12, 14, 16, 17, 19, 20, 22, 24];   // 멀리서 쓰는 단면 줄 (원래 번호)
  const ZWT = 0.06, ZRT = -1.82;   // 앞유리 위 · 뒷유리 위(지붕 끝)
  function bodyLoft(o, lo) {
    const { stations, lowHalf, ringOf, archTop, ZWS, ZRG } = S, zs = stations(lo), P = [], KD = [], R = lo ? LO_ROWS : null;
    for (const z of zs) { const h = lowHalf(z, lo); P.push(ringOf(R ? R.map((r) => h.P[r]) : h.P, z)); KD.push(R ? R.map((r) => h.K[r]) : h.K); }
    const n = KD[0].length, nv = 2 * n - 2, hr = (j) => (j < n ? j : 2 * n - 2 - j), RI = (j) => (R ? R[j] : j);
    const SH = { k: 1, b: 1, l: 1, l2: 1, q2: 1, q1: 1, sk: 1, bd: 1 }, sharp = []; for (let j = 0; j < nv; j++) sharp.push(KD.some((K) => !!SH[K[hr(j)]]));
    emit(P, true, (i, j) => {
      const a = hr(j), b = hr((j + 1) % nv), r0 = Math.min(RI(a), RI(b)), zc = (zs[i] + zs[i + 1]) / 2, K4 = [KD[i][a], KD[i][b], KD[i + 1][a], KD[i + 1][b]];
      const ym = (P[i][a][1] + P[i][b][1] + P[i + 1][a][1] + P[i + 1][b][1]) / 4;
      if (K4.includes('w')) return [o.mt, 0x0a0a0c, true];                                   // 바퀴 우물
      if (r0 === 0) return [o.mt, 0x101113, true];                                            // 바닥
      if (r0 >= 16) {                                                                          // 윗면
        if (zc > ZWS || zc < ZRG) return [o.bd, PAINT];                                        // 보닛 · 뒤 덱
        if (!lo) return null;                                                                  // 유리 집 구간: 비움 (유리 집 로프트 · 옆 띠가 덮음)
        if (r0 <= 17) return zc < -1.8 ? [o.gl, BLK] : (zc < -0.53 && zc > -0.6) || (zc < -1.38 && zc > -1.43) ? [o.gl, BLK] : [o.sg, GLT];   // 멀리서: 옆 띠 (C 필러는 광택 검정)
        if (r0 <= 19) return [o.gl, BLK];                                                       //   A 필러 · 지붕 테 · C 필러
        return zc < ZRT ? [o.gl, RGL] : zc > ZWT ? [o.sg, GLT] : [o.gl, BLK];                  //   뒤 · 앞 유리 · 검은 지붕
      }
      if ((K4.includes('l') && K4.includes('l2')) && archTop(zc, 0) !== null) return [o.gl, BLK];   // 아치 테 (얇은 검은 립)
      if (zc < -2.04 && ym < 0.55) return [o.gl, BLK];                                       // 뒤 범퍼 아래 (검게 — 모서리를 감아 뒤 아치까지)
      if (zc > 2.06 && ym < 0.33) return [o.gl, BLK];                                         // 앞 범퍼 아래 립
      if (r0 <= 3) return [o.gl, zc > -0.86 && zc < 0.86 ? 0x101114 : BLK];                    // 문턱 아래 검은 덮개 · 범퍼 아래
      if (K4.includes('q2') && K4.includes('q1')) return [o.bd, PSH];                         // 쐐기 주름 아랫면 (그늘진 도색)
      return [o.bd, PAINT];
    }, sharp, [zs.findIndex((z) => z > 0), R ? 7 : 10, [1, 0, 0]]);
    for (const [i, dz] of [[P.length - 1, 1], [0, -1]]) { const Rg = P[i], z = Rg[0][2], c = [0, (Rg[n - 1][1] + Rg[0][1]) / 2, z];
      if (dz > 0 && !lo) { S.decal(o.bd, Rg.map((p) => [p[0], p[1]]), (x, y) => ({ p: [x, y, z], n: [0, 0, 1] }), PAINT, [0.03, 0.02]); continue; }   // v41.51 앞 얼굴: 3 × 2 cm 격자 (끝 휘기가 코 · 부리 · 누운 면을 곡면으로 빚을 수 있게 — 부채꼴이면 평평)
      for (let j = 0; j < nv; j++) tri(o.bd, c, Rg[j], Rg[(j + 1) % nv], PAINT, [0, 0, dz]); }
  }
  // 유리 집 로프트: 창틀 → A 필러 · 지붕 테 · C 필러 → 앞유리 · 검은 지붕 · 뒷유리 (모두 광택 검정 — 차체 색은 벨트에서 끝)
  function cabinLoft(o, lo) {
    const { cabRows, ZWS, ZRG } = S;
    let zs = [];
    if (lo) zs = [ZRG, -1.95, -1.7, ZRT, -1.0, -0.4, 0, ZWT, 0.45, ZWS];
    else { for (let i = 0; i <= 36; i++) zs.push(ZRG + (ZWS - ZRG) * i / 36); zs.push(ZWT, ZWT - 0.03, ZWT + 0.04, ZRT, ZRT - 0.03, ZRT + 0.03, ZRG + 0.03, ZWS - 0.03, 0.04, -1.93, -1.98, -2.05, -1.84, -1.88, -1.76, -1.24, -1.3); }
    zs.sort((a, b) => a - b); zs = zs.filter((v, i) => i === 0 || v - zs[i - 1] > 0.004);
    const P = []; for (const z of zs) { const H = cabRows(z).P, r = []; for (let j = 0; j < H.length; j++) r.push([H[j][0], H[j][1], z]); for (let j = H.length - 2; j >= 0; j--) r.push([-H[j][0], H[j][1], z]); P.push(r); }
    const n = 7, nv = 2 * n - 1, hOf = (j) => (j < n - 1 ? j : 2 * n - 3 - j), sharp = []; for (let j = 0; j < nv; j++) { const h = j < n ? j : 2 * n - 2 - j; sharp.push(h === 0 || h === 2); }
    emit(P, false, (i, j) => {
      const zc = (zs[i] + zs[i + 1]) / 2, h = hOf(j);
      if (h <= 1) return [o.gl, BLK];                                                          // A 필러 · 지붕 테 · C 필러 (광택 검정 유리 집)
      if (zc > ZWT) return lo ? [o.sg, GLT] : zc > ZWS - 0.03 || zc < ZWT + 0.04 ? [o.gl, BLK] : [o.sg, GLT];   // 앞유리 (위 · 아래 검은 띠)
      if (zc < ZRT) return lo ? [o.gl, RGL] : zc > ZRT - 0.03 || zc < ZRG + 0.03 ? [o.gl, BLK] : [o.gl, RGL];   // 짙은 뒷유리   // 뒷유리 (위 · 아래 검은 띠)
      return [o.gl, BLK];                                                                      // 광택 검정 지붕
    }, sharp, [zs.findIndex((z) => z > -0.6), 6, [0, 1, 0]]);
    return zs;
  }
  // 옆 띠 (벨트 → 창틀): 앞문 유리 · B 필러 · 뒷문 유리 · 쪽창 기둥 · 뾰족한 쪽창 — 옆 윤곽 그대로 유리 집 면 위에 (그 뒤 · 위는 광택 검정 C 필러)
  const ZB0 = -0.5, ZB1 = -0.57, ZQ = [-1.3, -1.35, -1.3, -1.25];   // B 필러 앞 · 뒤 · 쪽창 기둥 (아래 앞 · 아래 뒤 · 위 뒤 · 위 앞)
  function sideBand(o, sd, lo) {
    const { F, dRow, cabD, decal, ZRG } = S, belt = F.belt, smp = (a, b, f, n) => { const o2 = []; for (let k = 0; k <= n; k++) { const z = a + (b - a) * k / n; o2.push([z, f(z)]); } return o2; };
    const zF = 0.8, pane = (z0, z1) => [...smp(z0, z1, belt, lo ? 2 : 8), ...smp(z1, z0, dRow, lo ? 2 : 8)];
    const D = cabD(sd, 0), sub = lo ? 0 : [0.16, 0.2];
    let zP = -1.6; while (zP > ZRG && dRow(zP - 0.005) > belt(zP - 0.005) + 0.0005) zP -= 0.005;
    decal(o.sg, pane(ZB0, zF), D, GLT, sub);
    decal(o.sg, [...smp(ZQ[0], ZB1, belt, lo ? 2 : 8), ...smp(ZB1, ZQ[3], dRow, lo ? 2 : 8)], D, GLT, sub);
    decal(o.gl, pane(ZB1, ZB0), D, BLK, [1, 0.2]); decal(o.gl, [[ZQ[0], belt(ZQ[0])], [ZQ[1], belt(ZQ[1])], [ZQ[2], dRow(ZQ[2])], [ZQ[3], dRow(ZQ[3])]], D, BLK, [1, 0.2]);   // B 필러 · 쪽창 기둥
    decal(o.sg, [...smp(zP, ZQ[1], belt, lo ? 2 : 6), ...smp(ZQ[2], zP, dRow, lo ? 2 : 8).slice(0, -1)], D, GLT, sub);   // 뾰족한 쪽창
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
  // 배기구: 열에 물든 티타늄 이중 테 (위 금빛 → 보라 → 아래 파랑) · 타공 속 — z0 안 · z1 바깥 끝 · 반지름 rx × ry
  function exhaust(ch, mt, cx, cy, z0, z1, rx, ry) {
    const n = 18, heat = (t) => (t < 0.5 ? mixC(0xd8b676, 0x9a64b6, t * 2) : mixC(0x9a64b6, 0x3e6ec6, t * 2 - 1));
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
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, r = k ? 0.55 : 0; disc(mt, [cx + Math.cos(a) * rx * r * 0.7, cy + Math.sin(a) * ry * r * 0.7, z1 + 0.029], [0, 0, -1], [0, 1, 0], 0.0055, 0.0055, 0x2c2d30, 6); }
  }

  // ============================================================
  // ARDENTE RS — 조립 (2026-12-22 우르스형 개편)
  // ============================================================
  // ---------- 앞면 (앞에서 본 x, y · 반쪽은 x ≥ 0): 램프 · 가운데 육각 입 · 바깥 흡입구 · 아래 그릴 — 그 사이 남은 차체 판이 Y 자 날(램프 아래 띠 → 입 · 흡입구 사이로 꺾여 내려옴 → 입 아래 날) ----------
  const pwl = (K) => (x) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * (x - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return K[K.length - 1][1]; };   // 꺾은선 보간
  //  v41.51 램프: 볼록한 각진 칼날 (안 끝 뾰족 → 윗선은 바깥으로 살짝 오름 · 아랫선은 바깥으로 내려가 바깥 끝 높이 11 cm · 바깥 끝은 펜더 모서리로 감김) — 윗선 = 보닛 · 펜더 끝(눈썹)
  const HP = [[0.34, 0.872], [0.4, 0.887], [0.6, 0.9], [0.78, 0.91], [0.885, 0.915], [0.925, 0.911], [0.942, 0.888], [0.935, 0.815], [0.88, 0.806], [0.78, 0.812], [0.65, 0.825], [0.5, 0.845]];
  const HPS = (s) => HP.map(([x, y]) => [s * x, y]), LT = pwl(HP.slice(0, 6)), LB = pwl([HP[0], HP[11], HP[10], HP[9], HP[8], HP[7]]);   // 램프 윗선 · 아랫선 y(x)
  const YV = pwl([[0, 0.862], [0.37, 0.8805]].concat(HP.slice(1, 5), [[1.0, 0.92]]));   // 보닛 앞 가름선: 가운데 V(부리) → 램프 윗선
  const CG = [[-0.5, 0.8], [0.5, 0.8], [0.6, 0.73], [0.56, 0.625], [0.49, 0.606], [-0.49, 0.606], [-0.56, 0.625], [-0.6, 0.73]];   // 가운데 넓은 육각 입
  const OI = (s) => [[0.635, 0.772], [0.9, 0.762], [0.905, 0.43], [0.86, 0.395], [0.6, 0.57], [0.59, 0.625]].map(([x, y]) => [s * x, y]);   // 바깥 흡입구 (바깥 선 세로 · 안 아래 선 비스듬히 · 램프 아래 4 ~ 6 cm 차체 색 날)
  const LG = [[-0.49, 0.567], [0.49, 0.567], [0.83, 0.345], [0.8, 0.315], [-0.8, 0.315], [-0.83, 0.345]];   // 아래 그릴 (차체 색 아래 날 · 입술 사이)
  // ---------- 옆 (z, y): 앞 펜더 아가미 · 문 틈 ----------
  const GILL = [[1.02, 1.128], [0.95, 1.134], [0.885, 0.962], [0.955, 0.956]];
  // ---------- 뒤 (뒤에서 본 x, y · 반쪽 x ≥ 0) ----------
  const TLP = [[0.37, 1.055], [0.43, 1.078], [0.6, 1.084], [0.764, 1.086], [0.846, 1.082], [0.882, 1.066], [0.89, 1.026], [0.874, 1.016], [0.846, 1.034], [0.764, 1.04], [0.6, 1.04], [0.44, 1.042]];   // 가는 화살 테일램프 (바깥 끝이 모서리를 돌아 아래로 꺾인 화살촉)
  const RV = (s) => [[0.8, 0.62], [0.84, 0.62], [0.845, 0.82], [0.8, 0.82]].map(([x, y]) => [s * x, y]);   // 뒤 모서리 세로 바람 구멍
  const PLR = () => [[-0.345, 0.8], [0.345, 0.8], [0.29, 0.628], [-0.29, 0.628]];   // 번호판 우묵한 자리 (옆이 V 로 기운 사다리꼴)
  const EXY = 0.275, EXX = [0.58, 0.72], EXR = [0.052, 0.04];   // 배기 가운데 높이 · x 둘 · 반지름
  // ---------- 지붕 스포일러 (액티브 · mov.wing): 지붕 끝에서 뒷유리 위로 내민 얇은 카본 판 — 빠르면 5.6 cm 솟고 세게 밟으면 앞전이 들림(뒷전 축 · 에어브레이크) ----------
  const SPZ = [-1.74, -2.0], SPX = 0.58;   // 앞전 · 뒷전 z · 반폭
  //  볼록 다각형 Q 안으로 자른 선분 (없으면 null)
  const segIn = (p, q, Q) => { let t0 = 0, t1 = 1, sg = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; sg += a[0] * b[1] - b[0] * a[1]; } sg = Math.sign(sg) || 1;
    for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], ex = b[0] - a[0], ey = b[1] - a[1], f0 = sg * (ex * (p[1] - a[1]) - ey * (p[0] - a[0])), f1 = sg * (ex * (q[1] - a[1]) - ey * (q[0] - a[0])); if (f0 < 0 && f1 < 0) return null; if (f0 < 0) t0 = Math.max(t0, f0 / (f0 - f1)); else if (f1 < 0) t1 = Math.min(t1, f0 / (f0 - f1)); }
    return t1 - t0 < 0.02 ? null : [[p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0], [p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1]]; };
  const rrect = (x0, y0, x1, y1, r, n = 4) => { const o = [], c = [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 0.5], [x0 + r, y0 + r, 1], [x1 - r, y0 + r, 1.5]]; for (const [cx, cy, a0] of c) for (let k = 0; k <= n; k++) { const a = (a0 + 0.5 * k / n) * Math.PI; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  // x 방향 로프트: xs 자리마다 prof(x) → 닫힌 단면 [[z, y], …] · cell(i, j) → [VB, 색] · sharp 꺾이는 단면 점 · ref [점 번호, 바깥 (z, y)] · cap [VB, 색] 양 끝 막음
  function loftX(xs, prof, cell, sharp = [], ref = [0, [0, 1]], cap) {
    const P = xs.map((x) => prof(x).map(([z, y]) => [x, y, z])), nv = P[0].length, sh = []; for (let j = 0; j < nv; j++) sh.push(sharp.indexOf(j) >= 0);
    emit(P, true, cell, sh, [Math.floor(xs.length / 2), ref[0], [0, ref[1][1], ref[1][0]]]);
    if (cap) for (const [i, dx] of [[0, -1], [P.length - 1, 1]]) { const R = P[i], c0 = mul(R.reduce((a, b) => add(a, b), [0, 0, 0]), 1 / nv); for (let j = 0; j < nv; j++) tri(cap[0], c0, R[j], R[(j + 1) % nv], cap[1], [dx, 0, 0]); }
  }
  // 검은 뒤 범퍼 단면 (옆에서 본 z, y · x 에서): 차체 아래 → 뒤로 4.5 cm 내민 뒷면(아래 디퓨저 칸은 4 cm 들어감) → 윗면이 차체 뒷면에 붙음
  const RBZ = (x) => nz(S.faceZ(-1, Math.min(Math.abs(x), 0.86), 0.45), -2.3);   // 차체 뒷면 z (범퍼 높이)
  const RBT = (x) => 0.49 + 0.06 * sstep(0.55, 0.86, Math.abs(x));   // 검은 범퍼 윗선 (모서리로 갈수록 오름)
  const RBB = (x) => { const ax = Math.abs(x), zb = RBZ(x) - 0.045, dif = 0.04 * sstep(0.6, 0.55, ax); return [[-2.12, 0.2], [zb + 0.035 + dif, 0.2], [zb + dif, 0.215], [zb + dif, 0.355], [zb, 0.37], [zb, RBT(x) - 0.012], [zb + 0.01, RBT(x)], [RBZ(x) + 0.004, RBT(x) + 0.006], [RBZ(x) + 0.004, 0.36], [-2.12, 0.3]]; };
  // 끝 휘기: 앞 0.45 m · 뒤 0.42 m 안에서 서서히 — 앞은 바깥(|x|)일수록 · 위(y)일수록 뒤로 (평면에서 둥근 코 · 뒤로 누운 얼굴 · 낮아진 보닛 끝),
  //  뒤는 바깥(|x| > 0.3)일수록 앞으로 (평면에서 둥근 엉덩이 모서리 · 램프가 모서리를 감음). 같은 점은 같은 만큼 옮겨 이음매가 벌어지지 않음 · 데칼도 함께 휨
  const ZF0 = S.ZN - 0.45, ZR0 = S.ZT + 0.42;
  const warpH = (x, y, z) => { const ax = Math.min(Math.abs(x), 0.98);
    //  v41.51 앞: 평면에서 더 뾰족한 코(|x|^1.4) · 위로 누운 얼굴 · 보닛 앞 V 가름선(YV) 위 7 cm 는 4.7 cm 더 누운 부리 면(45° — 도색 무늬가 보닛으로 읽음 · 05_models_vpaint.js N.y > 0.65)
    if (z > ZF0) return -(0.12 * Math.pow(ax / 0.85, 1.4) + 0.1 * Math.pow(clamp((y - 0.3) / 0.62, 0, 1), 1.2) + 0.047 * clamp((y - YV(ax)) / 0.07, 0, 1)) * sstep(ZF0, S.ZN, z);
    if (z < ZR0) return 0.07 * Math.pow(Math.max(0, ax - 0.3) / 0.5, 2) * sstep(ZR0, S.ZT, z);   // 가운데(|x| < 0.3 · 번호판 · 글자)는 그대로
    return 0; };
  function warp(vb) { const p = vb.p, n = vb.n, e = 1e-3;
    for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], h = warpH(x, y, z); if (h === 0) continue;
      const hx = (warpH(x + e, y, z) - warpH(x - e, y, z)) / (2 * e), hy = (warpH(x, y + e, z) - warpH(x, y - e, z)) / (2 * e), hz = (warpH(x, y, z + e) - warpH(x, y, z - e)) / (2 * e);
      p[i + 2] = z + h; const c = n[i + 2], nx = n[i] * (1 + hz) - c * hx, ny = n[i + 1] * (1 + hz) - c * hy, l = Math.hypot(nx, ny, c) || 1; n[i] = nx / l; n[i + 1] = ny / l; n[i + 2] = c / l; } }
  function build(sk) {
    const { F, facePt, sidePt, topPt, faceZ, WZ, WX, WY, WR, ZWS, ZN, ZT } = S;
    const bd = new VB(), gl = new VB(), mt = new VB(), ch = new VB(), sg = new VB(), o = { bd, gl, mt, ch, sg }, ACC = sk.accent !== undefined ? sk.accent : 0xd21e2a;   // 빨간 강조
    const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), bar0: new VB(), amber: new VB(), emb: new VB(), tail: new VB(), brake: new VB(), amb: new VB() };
    bodyLoft(o, false); cabinLoft(o, false); both((sd) => sideBand(o, sd, false)); headliner(mt);
    const FPt = (sd) => (u, v, off) => facePt(1, sd * u, v, off), RPt = (sd) => (u, v, off) => facePt(-1, sd * u, v, off), SPt = (sd) => (u, v, off) => sidePt(sd, u, v, off);
    const fc = (off) => (x, y) => facePt(1, x, y, off), rc = (off) => (x, y) => facePt(-1, x, y, off), F0 = (u, v, off) => facePt(1, u, v, off), R0 = (u, v, off) => facePt(-1, u, v, off);
    const vs = VehModels.kit.vs, WD = 0x1c1e22, WKC = 0x050506, FLC = 0x08090a, CB = 0x141518, FRM = 0x0d0e10;
    // ===== 보닛: 가름선(펜더 이음 · 코 끝) · 워셔 노즐 — 가운데 돋은 판과 날카로운 두 주름은 차체 로프트 =====
    both((sd) => {
      const ed = []; for (let k = 0; k <= 14; k++) { const z = ZWS + 0.02 + (ZN - 0.012 - ZWS - 0.02) * k / 14; ed.push([sd * (Math.min(F.bx(z), F.w(z) - 0.04) - 0.035 - 2.0 * S.BRW(z)), z]); }
      line(gl, ed, (x, z) => topPt(z, x, 0.0012), 0.0045, GAP);
      const q = topPt(ZWS + 0.05, sd * 0.3, 0.003); disc(gl, q.p, q.n, [0, 0, 1], 0.008, 0.005, 0x1a1b1e, 8);
    });
    // v41.51 보닛 앞 끝 = 얼굴 위 V 가름선: 가운데 방패 위로 내려온 부리 → 양 끝은 램프 윗선으로 이어짐 (그 위 보닛 코는 끝 휘기로 더 누움 — warpH)
    line(gl, dens([[-0.37, YV(0.37)], [0, YV(0)], [0.37, YV(0.37)]], 0.02), fc(0.0012), 0.0045, GAP);
    // ===== 앞 (사진 3): 큰 검은 입 셋(가운데 육각 · 바깥 사다리꼴 · 아래 그릴)을 정말 뚫은 공동 — 사이에 남은 차체 판이 Y 자 날 · 검은 스플리터
    //        v41.51: 날 · 입 테는 3 cm 두께 차체 색 벽(앞에서도 두꺼운 날로 읽힘 · 검은 테는 벽 안쪽 끝) · 램프는 3 cm 우묵한 소켓(위 벽 = 눈썹 아랫면) =====
    const FR = projF(1), prF = (p) => [p[0], p[1]], okF = (n, c) => n[2] > 0.2 && c[2] > 2.1 && c[1] < 0.86, okL = (n, c) => n[2] > 0.12 && c[2] > 1.95 && c[1] > 0.78 && c[1] < 0.98 && Math.abs(c[0]) > 0.25;
    const FB = 0.03, DL = 0.03, frm = (off) => (x, y) => { const q = facePt(1, x, y, 0); return q && { p: add(q.p, [0, 0, off]), n: q.n }; };
    for (const vb of [bd, gl]) { cutHole(vb, prF, CG, okF); cutHole(vb, prF, LG, okF); both((s) => { cutHole(vb, prF, OI(s), okF); cutHole(vb, prF, HPS(s), okL); }); }
    shield(o, fx.emb, F0, 0, 0.832, 0.55, [1, 0, 0], [0, 1, 0]);   // 부리 아래 · 가운데 입 위 띠
    { // 가운데 입: 12 cm 공동 · 3 cm 차체 색 날 벽 · 광택 검은 테(벽 안쪽 끝) · 큰 육각 칸(가로로 긴 벌집) · 가운데 레이더 육각
      pocket(bd, FR, CG, FB, PAINT, PSH, null, undefined, 0); pocket(mt, FR, CG, 0.12, WD, WKC, FLC, undefined, -FB);
      line(gl, dens(CG, 0.03, true), frm(-FB + 0.001), 0.012, FRM);
      const a = 0.1, b = 0.046, hx = (cx, cy) => [[cx - a, cy], [cx - a / 2, cy + b], [cx + a / 2, cy + b], [cx + a, cy], [cx + a / 2, cy - b], [cx - a / 2, cy - b]], IN = inset(CG, 0.008), at = (x, y) => { const p = FR(x, y); return p && { p: add(p, [0, 0, -0.045]), n: [0, 0, 1] }; };
      for (let c = -5; c <= 5; c++) for (let r = -2; r <= 1; r++) { const H = hx(c * 1.5 * a, 0.703 + r * 2 * b + ((c & 1) ? b : 0)); for (const k of [1, 2, 3]) { const sg2 = segIn(H[k], H[(k + 1) % 6], IN); if (sg2) line(gl, sg2, at, 0.009, 0x16171a); } }   // 칸마다 위 · 오른쪽 두 변만 (이웃과 겹치지 않게) · 입 테에서 잘림
      const RD = hx(0, 0.703).map(([x, y]) => [x * 0.42, 0.703 + (y - 0.703) * 0.85]); decal(gl, RD, (x, y) => at(x, y) && { p: add(at(x, y).p, [0, 0, 0.004]), n: [0, 0, 1] }, 0x1d1f23, 0); line(ch, dens(RD, 0.02, true), (x, y) => at(x, y) && { p: add(at(x, y).p, [0, 0, 0.005]), n: [0, 0, 1] }, 0.003, 0x7d828a);
    }
    { // 아래 그릴: 10 cm 공동 · 가로 날 둘 · 차체 색 기둥 넷(입술에서 솟음) · 빈 번호판(검은 받침)
      pocket(bd, FR, LG, FB, PAINT, PSH, null, undefined, 0); pocket(mt, FR, LG, 0.1, WD, WKC, FLC, undefined, -FB);
      line(gl, dens(LG, 0.03, true), frm(-FB + 0.001), 0.01, FRM);
      for (const y of [0.42, 0.49]) { const [xa, xb] = xrange(LG, y); finL(gl, FR, [xa + 0.01, y], [xb - 0.01, y], -0.06, -0.02, 0.008, CB, 0.2); }
      for (const x of [-0.5, -0.2, 0.2, 0.5]) prism(bd, [[2.4, 0.313], [ZN - 0.004, 0.313], [ZN - 0.004, 0.4], [2.43, 0.41], [2.4, 0.4]], x - 0.017, x + 0.017, 'x', PAINT);
      gl.box(-0.29, 0.395, ZN - 0.02, 0.29, 0.52, ZN + 0.004, 0x0b0c0e);
      decal(gl, rrect(-0.26, 0.405, 0.26, 0.51, 0.008), (x, y) => ({ p: [x, y, ZN + 0.0056], n: [0, 0, 1] }), 0xd5d8dc, 0);
      line(ch, dens(rrect(-0.26, 0.405, 0.26, 0.51, 0.008), 0.04, true), (x, y) => ({ p: [x, y, ZN + 0.0062], n: [0, 0, 1] }), 0.004, 0x9aa0a8);
    }
    for (const x of [-0.3, 0.3]) { const q = facePt(1, x, 0.585, 0.0012); if (q) disc(mt, q.p, q.n, [0, 1, 0], 0.01, 0.01, 0x2a2b2e, 10, 0.6); }   // 주차 센서 (아래 날 위)
    // 스플리터 (광택 검정 · 차체 앞에서 3 cm 내밈 · 모서리를 감아 앞 아치까지) · 끝 날
    { const SPL = [[0, 2.5], [0.55, 2.5], [0.7, 2.48], [0.8, 2.43], [0.87, 2.36], [0.92, 2.26], [0.95, 2.15], [0.92, 2.05], [0, 2.05]], SPF = SPL.concat(mirX(SPL.slice(1, -1)).reverse());
      prism(gl, SPF, 0.222, 0.272, 'y', 0x0b0c0e, 0x16171a);
      line(gl, dens(SPL.slice(0, 7), 0.05).map(([x, z]) => [x * 0.99, z - 0.008]).reverse().map(([x, z]) => [-x, z]).reverse().concat(dens(SPL.slice(0, 7), 0.05).map(([x, z]) => [x * 0.99, z - 0.008]).slice(1)), (x, z) => ({ p: [x, 0.2725, z], n: [0, 1, 0] }), 0.008, CF); }
    both((sd) => {
      const fp = FPt(sd), f = (off) => (u, v) => fp(u, v, off);
      // 헤드램프 (v41.51 · 각진 칼날 — 안 끝 뾰족 · 바깥으로 갈수록 높아져 끝 8 cm · 펜더 모서리로 감김): 3 cm 소켓(차체 색 벽 — 위 벽이 눈썹 아랫면) · 바닥 검은 집 · 크롬 테
      //   주간등은 자체 그래픽: 아랫선을 따라 안 → 바깥(hl0) · 바깥에서 위로 꺾이는 갈고리(hl1) · 나란한 둘째 빗금(hl2) = 바깥을 겨눈 이중 화살 · 프로젝터 둘 · 호박 순차 4칸 · 맑은 렌즈
      pocket(bd, FR, HPS(sd), DL, PAINT, PSH, null, undefined, 0);
      const fl = (off) => (u, v) => { const q = fp(u, v, 0); return q && { p: add(q.p, [0, 0, -DL + off]), n: q.n }; };
      decal(gl, HP, fl(0.0006), 0x121418, [0.04, 0.015]);
      line(ch, dens(HP, 0.02, true), fl(0.0016), 0.004, CHR);
      line(ch, dens([[0.39, LT(0.39) - 0.007], [0.6, LT(0.6) - 0.008], [0.8, LT(0.8) - 0.008]], 0.03), fl(0.0014), 0.007, 0x8c939c);   // 윗선 안쪽 은빛 반사판
      const yb = (x) => LB(x) + 0.008, L0 = []; for (let k = 0; k <= 12; k++) { const x = 0.385 + (0.74 - 0.385) * k / 12; L0.push([x, yb(x)]); }
      line(fx.hl0, L0, fl(0.0022), 0.009, HLC);
      line(fx.hl1, dens([[0.74, yb(0.74)], [0.81, LT(0.81) - 0.007]], 0.015), fl(0.0022), 0.009, HLC);
      line(fx.hl2, dens([[0.82, LB(0.82) + 0.01], [0.885, LT(0.885) - 0.008]], 0.015), fl(0.0022), 0.009, HLC);
      for (const x of [0.56, 0.665]) { const q = fl(0.0026)(x, (LT(x) + LB(x)) / 2 + 0.007); if (q) { disc(ch, q.p, q.n, [0, 1, 0], 0.016, 0.016, CHR, 14, 0.72); disc(fx.hl2, add(q.p, mul(q.n, 0.0012)), q.n, [0, 1, 0], 0.0115, 0.0115, 0xffffff, 14); } }
      for (let k = 0; k < 4; k++) { const x0 = 0.42 + k * 0.03, x1 = x0 + 0.024; decal(fx.amber, [[x0, LT(x0) - 0.009], [x1, LT(x1) - 0.009], [x1, LT(x1) - 0.004], [x0, LT(x0) - 0.004]], fl(0.0022), AMBR, 0); }
      decal(sg, HP, f(-0.004), 0x3a4654, [0.05, 0.015]);
      // 눈썹 (v41.51): 램프 윗선(x 0.42 → 바깥 모서리)을 따라 앞으로 2.8 cm 내민 차체 색 입술 — 윗면은 5 cm 위 면 속에서 나와 날카로운 아랫날로 끝나고 아랫면(그늘)은 소켓 위 벽으로 · 램프가 눈썹 그늘 속에
      { const R = []; for (let k = 0; k <= 18; k++) {
          const x = 0.42 + (0.925 - 0.42) * k / 18, y = LT(x) + 0.0015, q = fp(x, y, 0); if (!q) continue;
          const n = q.n, u = nrm(sub([0, 1, 0], mul(n, n[1]))), kk = sstep(0.42, 0.6, x) * (1 - 0.3 * sstep(0.87, 0.925, x));   // 윗면 시작점은 면 접선 위 · 살짝 안(모서리에서 면을 쏘아 묻지 않음 — 매끈)
          R.push([add(add(q.p, mul(u, 0.015 + 0.035 * kk)), mul(n, -0.006)), add(add(q.p, mul(n, 0.028 * kk)), mul(u, 0.007 * kk)), add(add(q.p, mul(n, 0.028 * kk)), mul(u, -0.002 * kk)), add(q.p, mul(n, -0.004))]);
        }
        emit(R, false, (i, j) => [bd, j === 2 ? PSH : PAINT], [false, true, true, false], [R.length >> 1, 1, [0, 0.4, 1]]);
        const E = R[R.length - 1], c0 = mul(add(add(E[0], E[1]), add(E[2], E[3])), 0.25); for (let j = 0; j < 3; j++) tri(bd, c0, E[j], E[j + 1], j === 2 ? PSH : PAINT, [sd, 0, -0.2]); }
      // 바깥 흡입구: 12 cm 공동 · 3 cm 차체 색 벽 · 광택 검은 테(벽 안쪽 끝) · 차체 색 가로 날 셋(사진 1) · 고운 그물
      const Q = OI(sd), Q1 = OI(1);
      pocket(bd, FR, Q, FB, PAINT, PSH, null, undefined, 0); pocket(mt, FR, Q, 0.12, WD, WKC, FLC, undefined, -FB);
      meshQ(mt, FR, Q, 0.06, 0.024, 0.003, 0x17181b);
      line(gl, dens(Q, 0.03, true), frm(-FB + 0.001), 0.011, FRM);
      for (const y of [0.53, 0.62, 0.71]) { const [xa, xb] = xrange(Q1, y); louvre(bd, FR, [sd * (xa + 0.008), y], [sd * (xb - 0.006), y + 0.006], -0.006, -0.055, [0, -0.025], 0.006, PAINT); }
      // 아래 바깥 모서리: 검은 판 · 둥근 안개등(크롬 테)
      decal(gl, [[0.79, 0.272], [0.905, 0.272], [0.905, 0.4], [0.86, 0.39], [0.83, 0.345], [0.8, 0.315]], f(0.0015), FRM, [0.04, 0.04]);
      { const q = fp(0.865, 0.33, 0.003); if (q) { disc(ch, q.p, q.n, [0, 1, 0], 0.022, 0.022, CHR, 14, 0.75); disc(fx.hl2, add(q.p, mul(q.n, 0.001)), q.n, [0, 1, 0], 0.016, 0.016, 0xf4f6ff, 14); } }
    });
    // ===== 옆: 문 틈 · 매립 손잡이 · 앞 펜더 검은 아가미 · 문턱 새틴 날 · 미러 · 주유구 =====
    both((sd) => {
      const sp = SPt(sd), s = (off) => (u, v) => sp(u, v, off), G0 = s(0.0012), SF = projS(sd), prS = (p) => [p[2], p[1]], okS = (n, c) => n[0] * sd > 0.3 && c[0] * sd > 0.5;
      line(gl, dens([[0.8, F.belt(0.8) - 0.004], [0.795, 1.0], [0.775, 0.62], [0.765, 0.4]], 0.02), G0, 0.005, GAP);   // 앞문 앞
      line(gl, dens([[-0.535, F.belt(-0.535) - 0.004], [-0.535, 1.0], [-0.54, 0.4]], 0.02), G0, 0.005, GAP);   // B 필러 아래 (두 문 사이)
      line(gl, dens(bez([-1.3, F.belt(-1.3) - 0.004], [-1.28, 1.06], [-1.12, 0.93], [-0.99, 0.8], 8), 0.02), G0, 0.005, GAP);   // 뒷문 뒤 (뒤 아치 위로)
      for (const [z0, z1] of [[0.06, -0.12], [-0.98, -1.15]]) { const y = F.yc((z0 + z1) / 2) - 0.04; line(mt, [[z0, y], [(z0 + z1) / 2, y], [z1, y]], s(0.0014), 0.026, 0x060607); line(ch, [[z0 - 0.008, y], [(z0 + z1) / 2, y], [z1 + 0.008, y]], s(0.003), 0.011, 0xb8bdc4); }
      // 앞 펜더 아가미: 판 공동 4 cm · 검은 칼날 셋
      for (const vb of [bd, gl]) cutHole(vb, prS, GILL, okS);
      pocket(mt, SF, GILL, 0.04, WD, WKC, FLC); line(gl, dens(GILL, 0.02, true), s(0.0015), 0.008, FRM);
      for (let k = 1; k <= 3; k++) { const t = k / 4; louvre(gl, SF, [lerp(0.885, 0.95, t) + 0.006, lerp(0.962, 1.134, t)], [lerp(0.955, 1.02, t) - 0.006, lerp(0.956, 1.128, t)], -0.03, -0.002, [-0.01, -0.02], 0.005, CB); }
      // 문턱 새틴 날 (검은 덮개 위 · 아치 사이)
      { const pts = []; for (let i = 0; i <= 12; i++) { const z = lerp(0.8, -0.86, i / 12); pts.push([z, 0.305]); } line(ch, pts, s(0.006), 0.022, 0x8e949c); line(gl, pts.map(([z, y]) => [z, y - 0.016]), s(0.004), 0.006, 0x050506); }
      if (sd < 0) { const fd = rrect(-2.02, 0.98, -1.88, 1.07, 0.025); line(gl, dens(fd, 0.02, true).map(([u, v]) => [u, v]), G0, 0.0035, GAP); }   // 주유구 (오른쪽 뒤)
      // 사이드미러 (문에 붙은 검은 받침 · 차체 색 덮개 · 카본 아래 · 호박 LED · 거울)
      {
        const zc = 0.6, yc = 1.29, RS = [[0.97, 0.55], [0.985, 0.85], [1.02, 1], [1.07, 1], [1.1, 0.88], [1.115, 0.62], [1.12, 0.25]];
        const rp = (x, s2, a, off = 0) => { const c = Math.cos(a), sn = Math.sin(a), pc = Math.sign(c) * Math.pow(Math.abs(c), 0.45), ps = Math.sign(sn) * Math.pow(Math.abs(sn), 0.45); return [sd * x, yc + (0.052 * s2 + off) * ps - 0.022 * Math.max(0, c) * s2, zc + (0.12 * s2 + off) * pc - 0.03 * Math.max(0, sn) * Math.max(0, c)]; };
        const P = RS.map(([x, s2]) => { const r = []; for (let k = 0; k < 12; k++) r.push(rp(x, s2, k / 12 * TAU)); return r; });
        emit(P, true, (i, j) => (Math.sin((j + 0.5) / 12 * TAU) > -0.3 ? [bd, PAINT] : [gl, CF]), [], [3, 3, [0, 1, 0]]);
        for (const [Rg, dir] of [[P[P.length - 1], 1], [P[0], -1]]) { const c0 = mul(Rg.reduce((s2, p) => add(s2, p), [0, 0, 0]), 1 / 12); for (let k = 0; k < 12; k++) tri(gl, c0, Rg[k], Rg[(k + 1) % 12], CF, [sd * dir, 0, 0]); }
        disc(mt, [sd * 1.045, yc - 0.003, zc - 0.121], [0, 0, -1], [0, 1, 0], 0.07, 0.046, 0x8d99a6, 16);
        ribbon(fx.amber, [[1.03, 1], [1.08, 0.94], [1.11, 0.7]].map(([x, s2]) => ({ p: rp(x, s2, -0.4, 0.003), n: nrm([sd * 0.3, -0.3, 1]) })), 0.009, AMBR);
        const xb = sideX0(0.62, 1.12); MK.sweep(gl, [[sd * (xb - 0.01), 1.125, 0.63], [sd * (xb + 0.04), 1.19, 0.615], [sd * 0.985, 1.255, 0.6]], 0.016, BLK, 6, { cap: true, ell: [0.7, 1.8] });
      }
    });
    // ===== 유리 집: 상어 지느러미 · 뒷유리 열선 · 와이퍼 · 앞유리 카메라 · 유리 가장자리 검은 띠 =====
    { const y0 = cabTop(-1.22, 0) - 0.006; hexa(gl, [[-0.026, y0, -1.34], [0.026, y0, -1.34], [0.026, y0, -1.12], [-0.026, y0, -1.12]], [[-0.005, y0 + 0.052, -1.32], [0.005, y0 + 0.052, -1.32], [0.003, y0 + 0.012, -1.13], [-0.003, y0 + 0.012, -1.13]], 0x08090b); }
    for (let k = 0; k < 5; k++) { const z = -1.92 - k * 0.09, xw = S.cabRows(z).P[2][0] * 0.82; line(mt, dens([[-xw, z], [xw, z]], 0.08), (x, zz) => cabPt(zz, x, 0.0012), 0.0022, 0x1c1714); }
    for (const s2 of [1, -1]) line(mt, [[s2 * 0.05, ZWS - 0.05], [s2 * 0.35, ZWS - 0.055], [s2 * 0.64, ZWS - 0.065]], (x, z) => cabPt(z, x, 0.012), 0.014, 0x0a0a0b);
    decal(gl, [[-0.075, ZWT + 0.03], [0.075, ZWT + 0.03], [0.055, ZWT + 0.15], [-0.055, ZWT + 0.15]], (x, z) => cabPt(z, x, 0.0016), 0x060607, 0);
    for (const s2 of [1, -1]) { const ed = (z0, z1, n) => { const o2 = []; for (let k = 0; k <= n; k++) { const z = z0 + (z1 - z0) * k / n; o2.push([s2 * (S.cabRows(z).P[2][0] - 0.022), z]); } return o2; }; line(gl, ed(ZWT + 0.03, ZWS - 0.02, 12), (x, z) => cabPt(z, x, 0.0016), 0.04, 0x050506); line(gl, ed(S.ZRG + 0.03, ZRT - 0.02, 10), (x, z) => cabPt(z, x, 0.0016), 0.04, 0x050506); }
    // ===== 지붕 스포일러 (액티브 · mov.wing · 카본 — mov 에는 차체 색 금지): 지붕 끝에 얹혀 뒷유리 위로 27 cm 내밈 · 뒷전 1.6 cm 들림 · 빨간 뒷날 · 셋째 브레이크등(brake2)
    //        · 광택 검은 램 둘(지붕 속 — 솟으면 드러남) / 축 = 뒷전 (세게 밟으면 앞전이 들려 에어브레이크) =====
    const ySp = (z, x) => cabTop(z, x), yTE = ySp(SPZ[1], 0) + 0.03, PV = [0, yTE, SPZ[1]];
    const wing = { pivot: PV, gloss: new VB(), fx: { brake2: new VB() } }, toPV = new THREE.Matrix4().makeTranslation(-PV[0], -PV[1], -PV[2]);
    const spProf = (x, lo) => { const ax = Math.abs(x), k = 1 - Math.pow(ax / SPX, 6), zt = SPZ[1] + 0.03 * Math.pow(ax / SPX, 2), y = (z) => ySp(z, Math.min(ax, 0.58)), kick = 0.016 * k;
      return lo ? [[SPZ[0], y(SPZ[0]) + 0.002], [zt, y(zt) + 0.026 + kick], [zt + 0.004, y(zt) + 0.012], [SPZ[0] - 0.06, y(SPZ[0] - 0.06) - 0.001]]
        : [[SPZ[0], y(SPZ[0]) + 0.001], [SPZ[0] - 0.05, y(SPZ[0] - 0.05) + 0.012], [-1.8, y(-1.8) + 0.02 + kick * 0.4], [zt + 0.01, y(zt) + 0.027 + kick], [zt, y(zt) + 0.024 + kick], [zt + 0.002, y(zt) + 0.012 + kick * 0.6], [-1.8, y(-1.8) + 0.006], [SPZ[0] - 0.06, y(SPZ[0] - 0.06) - 0.002]]; };
    xf(wing.gloss, toPV, (W) => {
      const xs = []; for (let i = 0; i <= 20; i++) xs.push(-SPX + 2 * SPX * i / 20);
      loftX(xs, (x) => spProf(x, false), (i, j) => (j <= 2 ? [W, ((i + j) & 3) < 2 ? 0x121316 : 0x1e2024] : j === 3 ? [W, ACC] : [W, 0x0b0c0e]), [1, 3, 4, 5], [2, [0, 1]], [W, 0x0b0c0e]);
      both((s2) => { const x = s2 * 0.34, y1 = ySp(-1.78, 0.34); MK.sweep(W, [[x, y1 + 0.004, -1.78], [x, y1 - 0.12, -1.775]], 0.011, 0x18191c, 8); prism(W, [[-1.76, y1 + 0.004], [-1.8, y1 + 0.004], [-1.8, y1 - 0.01], [-1.76, y1 - 0.01]], x - 0.02, x + 0.02, 'x', 0x0b0c0e); });
    });
    xf(wing.fx.brake2, toPV, (W) => { for (let i = 0; i < 10; i++) { const xa = -0.18 + 0.036 * i, xb = xa + 0.036, pa = spProf(xa, false)[5], pb = spProf(xb, false)[5]; quad(W, [xa, pa[1] - 0.001, pa[0] - 0.0015], [xb, pb[1] - 0.001, pb[0] - 0.0015], [xb, pb[1] - 0.009, pb[0] - 0.0015], [xa, pa[1] - 0.009, pa[0] - 0.0015], RED, [0, 0, -1]); } });
    { const Lw = new VB(); xf(Lw, toPV, (W) => { const xs = [-SPX, -0.3, 0, 0.3, SPX]; loftX(xs, (x) => spProf(x, true), () => [W, CF], [], [1, [0, 1]]); }); wing.gloss.lo = Lw; wing.fx.brake2.lo = false; }
    // ===== 덕테일 (짧은 덱 끝이 들려 오름 · 차체 색 윗면 · 검은 아랫날) =====
    { const XL = 0.7, xs = []; for (let i = 0; i <= 18; i++) xs.push(-XL + 2 * XL * i / 18);
      loftX(xs, (x) => {
        const ax = Math.abs(x), k = Math.max(0, 1 - Math.pow(ax / XL, 4)), kk = Math.sqrt(k), tY = (z) => nz(S.topY(z, ax), 1.2), z0 = S.ZRG + 0.02, z1 = -2.47, y0 = tY(z0), y1 = tY(z1), zE = -2.47 - 0.025 * kk, yE = y1 + 0.022 * k;
        return [[z0, y0 - 0.004], [z0, y0 + 0.0004], [z1 + 0.02, tY(z1 + 0.02) + 0.006 * k], [zE, yE], [zE - 0.003, yE - 0.008 * k], [zE + 0.01, yE - 0.016 * k], [z1 + 0.02, y1 - 0.012]];
      }, (i, j) => (j >= 1 && j <= 2 ? [bd, PAINT] : [gl, 0x0b0c0e]), [1, 3, 4], [2, [0, 1]]); }
    // ===== 뒤 (사진 4~6): 덕테일 아래 가는 빛 띠(화살 램프 둘 + 사이 검은 띠 · ARDENTE · 빨간 빛 선 bar0) · 넓은 뒷문(가로 주름 선반 · 우묵한 빈 번호판 · V 주름) · 모서리 세로 바람 구멍
    //        · 검은 뒤 범퍼 한 덩어리(빨간 반사등 · 육각 그물 띠 · 지느러미 다섯 디퓨저 · 바깥 모서리 배기 둘씩 · 가운데 안개등) =====
    const RRf = projF(-1), prR = (p) => [p[0], p[1]], okR = (n, c) => n[2] < -0.2 && c[2] < -2.2 && c[1] > 0.5;
    for (const vb of [bd, gl]) { cutHole(vb, prR, PLR(), okR); both((s) => cutHole(vb, prR, RV(s), okR)); }
    decal(gl, [[-0.37, 1.038], [0.37, 1.038], [0.37, 1.08], [-0.37, 1.08]], rc(0.002), 0x050506, [0.08, 0.02]);
    for (const y of [1.039, 1.079]) line(ch, dens([[-0.37, y], [0.37, y]], 0.08), rc(0.0028), 0.0022, 0x8d9299);
    for (const s2 of [1, -1]) line(fx.bar0, dens([[s2 * 0.01, 1.045], [s2 * 0.37, 1.045]], 0.05), rc(0.0035), 0.005, RED);
    { const q = facePt(-1, 0, 1.062, 0.0026); if (q) text(ch, 'ARDENTE', 0.022, q.p, [-1, 0, 0], [0, 1, 0], q.n, 0xeef1f4, 0.9, 1.7); }
    // 뒷문: 큰 판 윤곽 없이 램프 아래 깊은 가로 주름 선반 · V 주름 · 옆이 V 로 기운 우묵한 번호판 자리
    { const xs = []; for (let i = 0; i <= 14; i++) xs.push(-0.69 + 1.38 * i / 14);
      loftX(xs, (x) => { const z = nz(faceZ(-1, Math.abs(x), 0.98), ZT); return [[z + 0.004, 0.948], [z - 0.002, 0.955], [z - 0.03, 0.998], [z + 0.004, 1.004]]; }, (i, j) => (j === 1 ? [bd, PSH] : [bd, PAINT]), [1, 2], [2, [-1, 0]], [bd, PAINT]); }
    for (const s2 of [1, -1]) line(bd, dens([[s2 * 0.355, 0.81], [s2 * 0.56, 0.94]], 0.04), rc(0.0012), 0.006, PSH);
    pocket(bd, RRf, PLR(), 0.03, PAINT, PSH, PSH, undefined, 0);
    decal(gl, rrect(-0.26, 0.648, 0.26, 0.758, 0.008), (x, y) => ({ p: [x, y, ZT + 0.03 - 0.004], n: [0, 0, -1] }), 0xd5d8dc, 0);
    line(ch, dens(rrect(-0.26, 0.648, 0.26, 0.758, 0.008), 0.04, true), (x, y) => ({ p: [x, y, ZT + 0.03 - 0.0048], n: [0, 0, -1] }), 0.004, 0x9aa0a8);
    for (const s2 of [1, -1]) decal(fx.tail, [[s2 * 0.08, 0.778], [s2 * 0.15, 0.778], [s2 * 0.15, 0.785], [s2 * 0.08, 0.785]], (x, y) => ({ p: [x, y, ZT + 0.03 - 0.0045], n: [0, 0, -1] }), 0xf0f2f4, 0);
    { const p = [0, 0.776, ZT + 0.03 - 0.0045]; disc(gl, p, [0, 0, -1], [0, 1, 0], 0.012, 0.008, 0x050506, 10); disc(mt, add(p, [0, 0, -0.001]), [0, 0, -1], [0, 1, 0], 0.005, 0.005, 0x2a3440, 8); }   // 카메라 (번호판 자리 위)
    shield(o, fx.emb, R0, 0, 0.858, 0.5, [-1, 0, 0], [0, 1, 0]);
    // 검은 뒤 범퍼 (한 덩어리 · 광택)
    { const xs = []; for (let i = 0; i <= 30; i++) xs.push(-0.86 + 1.72 * i / 30);
      loftX(xs, RBB, (i, j) => (j === 0 ? [mt, 0x0d0e10] : j >= 2 && j <= 3 ? [gl, 0x101114] : [gl, 0x0b0c0e]), [1, 2, 3, 4, 5, 6, 7], [5, [-1, 0]], [gl, 0x0b0c0e]); }
    const rb = (off) => (x, y) => { const z = RBB(x)[5][0]; return { p: [x, y, z - off], n: [0, 0, -1] }; };
    { // 육각 그물 띠 (가운데 · 3 cm 공동)
      const HB = [[-0.6, 0.38], [0.6, 0.38], [0.62, 0.4], [0.6, 0.43], [-0.6, 0.43], [-0.62, 0.4]], RBf = (X, Y) => rb(0)(X, Y).p; RBf.ax = [0, 0, -1];
      cutHole(gl, prR, HB, (n, c) => n[2] < -0.5 && c[2] < -2.5 && c[1] > 0.37 && c[1] < 0.44);
      pocket(mt, RBf, HB, 0.03, WD, WKC, FLC); meshQ(mt, RBf, HB, 0.012, 0.018, 0.0028, 0x26282c);
    }
    for (const x of [-0.45, -0.225, 0, 0.225, 0.45]) { const zb = RBB(x)[2][0]; prism(gl, [[zb - 0.035, 0.215], [zb - 0.005, 0.215], [zb - 0.005, 0.355], [zb + 0.02, 0.355], [zb + 0.03, 0.3]], x - 0.006, x + 0.006, 'x', 0x1b1c20); }
    { const zb = RBB(0)[2][0]; decal(fx.tail, [[-0.05, 0.3], [0.05, 0.3], [0.05, 0.322], [-0.05, 0.322]], (x, y) => ({ p: [x, y, zb - 0.0015], n: [0, 0, -1] }), RED, 0); }   // 가운데 안개등
    for (const vbx of [gl, mt]) for (const s2 of [1, -1]) for (const ex of EXX) { const E = []; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; E.push([s2 * ex + Math.cos(a) * (EXR[0] + 0.006), EXY + Math.sin(a) * (EXR[1] + 0.006)]); } cutHole(vbx, prR, E, (n, c) => n[2] < -0.5 && c[2] < -2.45 && c[1] < 0.36 && c[1] > 0.2); }
    both((sd) => {
      const rp = RPt(sd), f = (off) => (u, v) => rp(u, v, off);
      // 화살 테일램프: 검은 집 · 은빛 테 · 브레이크 면 · LED 날 둘이 바깥 끝에서 화살촉으로 모임 · 갈매기 빛길 셋 · 호박 순차 · 후진 · 붉은 렌즈
      decal(gl, TLP, f(0.002), 0x0a0506, [0.05, 0.02]);
      line(ch, dens(TLP, 0.02, true), f(0.003), 0.0032, 0xd4d8de);
      decal(fx.brake, inset(TLP, 0.005), f(0.0032), 0xd8141c, [0.08, 0.02]);
      line(fx.tail, dens([[0.385, 1.058], [0.45, 1.072], [0.62, 1.077], [0.764, 1.078], [0.846, 1.075], [0.878, 1.06], [0.885, 1.028]], 0.02), f(0.004), 0.005, RED);
      line(fx.tail, dens([[0.385, 1.058], [0.46, 1.049], [0.62, 1.047], [0.764, 1.048], [0.846, 1.042], [0.885, 1.028]], 0.02), f(0.004), 0.005, RED);
      for (const c of [0.78, 0.812, 0.846]) line(fx.tail, [[c - 0.012, 1.071], [c + 0.006, 1.062], [c - 0.012, 1.053]], f(0.0042), 0.0035, RED);
      for (let k = 0; k < 3; k++) { const x0 = 0.5 + k * 0.034, x1 = x0 + 0.026; decal(fx.amber, [[x0, 1.058], [x1, 1.058], [x1, 1.066], [x0, 1.066]], f(0.0045), AMBR, 0); }
      decal(gl, [[0.62, 1.058], [0.68, 1.058], [0.68, 1.066], [0.62, 1.066]], f(0.0045), 0xe9e9eb, 0);
      decal(sg, TLP, f(0.007), 0x8a1c24, [0.08, 0.02]);
      // 모서리 세로 바람 구멍 (5 cm 공동 · 세로 날 둘)
      pocket(mt, RRf, RV(sd), 0.05, WD, WKC, FLC); line(gl, dens(RV(sd), 0.02, true), f(0.0015), 0.008, FRM);
      for (const x of [0.813, 0.829]) fin(gl, RRf, [sd * x, 0.63], [sd * x, 0.81], -0.045, -0.004, 0.004, CB);
      // 빨간 반사등 (검은 범퍼 위 바깥) · 센서
      decal(mt, [[0.5, 0.448], [0.82, 0.462], [0.82, 0.474], [0.5, 0.46]].map(([x, y]) => [sd * x, y]), rb(0.0015), 0x8a1018, 0);
      for (const x of [0.3, 0.62]) { const q = rb(0.0015)(sd * x, 0.45); disc(mt, q.p, q.n, [0, 1, 0], 0.01, 0.01, 0x1c1d20, 10); }
      // 배기 둘씩 (바깥 모서리 · 검은 범퍼 속): 열에 물든 티타늄 끝
      for (const ex of EXX) { const z1 = RBB(sd * ex)[5][0] - 0.004; exhaust(ch, mt, sd * ex, EXY, z1 + 0.08, z1, EXR[0], EXR[1]); }
    });
    // ===== 실내 · 브레이크 캘리퍼 (차체에 고정 · 차체 색 — 도색을 따라감 · 검은 A-RS) =====
    interior(o, fx, false, sk);
    for (const zc of WZ) for (const sd of [1, -1]) {
      const A0 = 0.56 * Math.PI, A1 = 0.84 * Math.PI, r0 = 0.168, r1 = 0.298, n = 5, pt = (a, r, x) => [x, WY + Math.sin(a) * r, zc + Math.cos(a) * r], xa = sd * (WX - 0.035), xb = sd * (WX + 0.075);
      for (let k = 0; k < n; k++) { const a = A0 + (A1 - A0) * k / n, b = A0 + (A1 - A0) * (k + 1) / n; hexa(bd, [pt(a, r0, xa), pt(b, r0, xa), pt(b, r1, xa), pt(a, r1, xa)], [pt(a, r0, xb), pt(b, r0, xb), pt(b, r1, xb), pt(a, r1, xb)], PAINT); }
      const am = (A0 + A1) / 2, tg = [0, Math.cos(am), -Math.sin(am)], rad = [0, Math.sin(am), Math.cos(am)];
      text(gl, 'A-RS', 0.03, pt(am, 0.233, xb + sd * 0.0015), mul(tg, sd), rad, [sd, 0, 0], 0x0a0a0b, 0.8);
    }
    // ===== 거리 단계 (같은 윤곽 · 같은 색 · 유리 집은 몸통 로프트에 함께) =====
    const L = { bd: new VB(), gl: new VB(), mt: new VB(), ch: new VB(), sg: new VB() };
    bodyLoft(L, true); interior(L, null, true, sk);
    both((sd) => { L.bd.box(sd * 0.97, 1.24, 0.48, sd * 1.12, 1.34, 0.72, PAINT); });   // 미러
    { const xs = [-0.86, -0.6, 0, 0.6, 0.86]; loftX(xs, (x) => { const P = RBB(x); return [P[0], P[2], P[5], P[7], P[9]]; }, () => [L.gl, 0x0b0c0e], [], [2, [-1, 0]]); }   // 검은 뒤 범퍼
    { const SPL = [[0.6, 2.5], [0.9, 2.43], [0.97, 2.22], [0.9, 2.05]]; prism(L.gl, SPL.concat(mirX(SPL).reverse()), 0.222, 0.272, 'y', 0x0b0c0e); }   // 스플리터
    const Lf = { hl0: new VB(), tail: new VB(), brake: new VB(), bar0: new VB() };
    for (const Q of [CG, LG]) decal(L.gl, Q, (x, y) => facePt(1, x, y, 0.014), 0x050506, [0.2, 0.1]);   // 가운데 입 · 아래 그릴
    both((sd) => {
      decal(L.gl, HP, (u, v) => facePt(1, sd * u, v, 0.012), 0x07080a, [0.12, 0.05]); decal(Lf.hl0, [[0.39, 0.874], [0.74, 0.842], [0.74, 0.851], [0.39, 0.883]], (u, v) => facePt(1, sd * u, v, 0.016), HLC, [0.12, 0.05]);
      decal(L.gl, OI(1), (u, v) => facePt(1, sd * u, v, 0.014), 0x050506, [0.1, 0.1]);
      decal(Lf.tail, TLP, (u, v) => facePt(-1, sd * u, v, 0.012), RED, [0.1, 0.02]);
      decal(Lf.brake, inset(TLP, 0.005), (u, v) => facePt(-1, sd * u, v, 0.013), 0xd8141c, [0.15, 0.03]);
      for (const ex of EXX) disc(L.mt, [sd * ex, EXY, RBB(sd * ex)[5][0] - 0.006], [0, 0, -1], [0, 1, 0], EXR[0], EXR[1], 0x0b0c0d, 8);
    });
    decal(Lf.bar0, [[-0.37, 1.04], [0.37, 1.04], [0.37, 1.05], [-0.37, 1.05]], (x, y) => facePt(-1, x, y, 0.008), RED, 0);
    bd.lo = L.bd; gl.lo = L.gl; mt.lo = L.mt; ch.lo = false; sg.lo = L.sg;
    for (const k in fx) fx[k].lo = Lf[k] || false;
    { const seen = new Set(); for (const vb of [bd, gl, mt, ch, sg, L.bd, L.gl, L.mt, L.ch, L.sg].concat(Object.values(fx), Object.values(Lf))) if (vb && vb.p && !seen.has(vb)) { seen.add(vb); warp(vb); } }   // 끝 휘기
    const W = wheel();
    const zB0 = nz(faceZ(1, 0.7, 0.872), 2.4), zB = zB0 + warpH(0.7, 0.872, zB0) - 0.01;   // 램프 소켓 속
    return { body: bd, gloss: gl, matte: mt, chrome: ch, sglass: sg, fx, mov: { wing }, wheel: W.tire, rim: W.rim, wheels: [[WX, WY, WZ[0], 1], [-WX, WY, WZ[0], 1], [WX, WY, WZ[1], 0], [-WX, WY, WZ[1], 0]], wr: WR,
      // 08_vehicle_eps.js: 계기판(핸들 너머 검은 유리 판) · 가운데 화면(콘솔 위) · 바닥 조명 · 헤드램프 빛줄기 · 빠른 주행 잔상(어깨 주름) — 시동 연출은 08_vehicle_eps_ardente.js
      //  anim: 시동 때 뒤 빨간 빛 선(bar0)이 가운데에서 양옆으로 그어짐 (x 크기 0 → 1)
      efx: { kind: 'ardente', screens: [{ id: 'cluster', p: [0.42, 1.172, 0.665], w: 0.25, h: 0.08, rx: -0.2 }, { id: 'center', p: [0, 1.045, 0.795], w: 0.26, h: 0.13, rx: -0.44 }],
        under: { w: 2.05, l: 4.85 }, beams: [[0.7, 0.872, zB], [-0.7, 0.872, zB]], trail: { y: 1.1, z0: -2.3, z1: 2.2, x: 1.0 },
        anim: (P, C) => { const m = P.fx && P.fx.bar0; if (m) m.scale.x = C.drv ? Math.max(0.001, clamp((C.t - 0.05) / 0.38, 0, 1)) : 1; } } };
  }
  const sideX0 = (z, y) => nz(S.sideX(z, y), 0.94);
  // ---------- 실내 (o: gl · mt · ch) — 낮은 좌석(엉덩이 0.58 · 발 바닥 0.37) · lo: 멀리서 보는 상자 ----------
  //  탄 사람 자세(04_motion.js 'lw'): 무릎 (z +0.35, y 0.71) · 발목 (z +0.69, y 0.46) — 뒷사람 발은 앞좌석 아래(z −0.26)
  function interior(o, fx, lo, sk) {
    const { mt, gl, ch } = o, ALC = 0x161618, LEA = 0x202124, CAR = 0x0c0c0e, PB = 0x060607, YS = 0xe8b400, AMBC = 0xffc23a, FL = 0.37;
    if (lo) {
      mt.box(-0.84, FL - 0.03, -2.25, 0.84, FL, 0.95, CAR); mt.box(-0.84, 0.82, 0.58, 0.84, 1.14, 0.92, LEA);
      for (const s of [1, -1]) for (const z of [-0.05, -1.0]) { mt.box(s * 0.2, FL, z - 0.22, s * 0.64, 0.54, z + 0.28, ALC); mt.box(s * 0.22, 0.54, z - 0.36, s * 0.62, 1.24, z - 0.2, ALC); }
      return;
    }
    // 바닥 · 앞 칸막이(발 공간) · 뒷좌석 뒤 벽 · 짐칸 바닥 · 짐칸 덮개
    mt.box(-0.86, FL - 0.03, -0.86, 0.86, FL, 0.86, CAR); mt.box(-0.6, FL - 0.03, -2.3, 0.6, FL, -0.86, CAR); mt.box(-0.6, FL - 0.03, 0.86, 0.6, FL, 0.97, CAR); mt.box(-0.6, FL, 0.96, 0.6, 0.95, 1.0, PB);   // 바퀴 우물(x 0.62 바깥 · 앞 z 0.88 ~ · 뒤 z −0.88 ~)은 비움
    hexa(mt, [[-0.6, FL, 0.86], [0.6, FL, 0.86], [0.6, FL, 0.97], [-0.6, FL, 0.97]], [[-0.6, FL + 0.01, 0.86], [0.6, FL + 0.01, 0.86], [0.6, 0.6, 0.97], [-0.6, 0.6, 0.97]], CAR);
    mt.box(-0.6, 0.56, -2.3, 0.6, 0.59, -1.42, LEA); mt.box(-0.6, FL, -1.46, 0.6, 0.82, -1.42, ALC); mt.box(-0.64, 0.59, -2.36, 0.64, 1.19, -2.33, LEA);
    mt.box(-0.64, 1.17, -2.3, 0.64, 1.18, -1.48, 0x141416);
    // 대시 (낮게 · 앞유리 밑 1.17 아래): 가죽 아래 · 알칸타라 윗면 · 노란 선 · 앰비언트 · 계기판 덮개 · 가운데 화면 판 · 송풍구 · 무릎 받침
    hexa(mt, [[-0.84, 1.1, 0.58], [0.84, 1.1, 0.58], [0.84, 1.1, 0.95], [-0.84, 1.1, 0.95]], [[-0.84, 1.135, 0.6], [0.84, 1.135, 0.6], [0.84, 1.16, 0.92], [-0.84, 1.16, 0.92]], LEA, ALC);
    hexa(mt, [[-0.84, 0.84, 0.66], [0.84, 0.84, 0.66], [0.84, 0.84, 0.95], [-0.84, 0.84, 0.95]], [[-0.84, 1.1, 0.58], [0.84, 1.1, 0.58], [0.84, 1.1, 0.95], [-0.84, 1.1, 0.95]], LEA);
    gl.box(-0.84, 1.128, 0.6, 0.84, 1.134, 0.606, YS); if (fx) fx.amb.box(-0.84, 1.02, 0.586, 0.84, 1.026, 0.592, AMBC);
    hexa(gl, [[0.27, 1.212, 0.6], [0.57, 1.212, 0.6], [0.57, 1.212, 0.71], [0.27, 1.212, 0.71]], [[0.27, 1.224, 0.6], [0.57, 1.224, 0.6], [0.57, 1.224, 0.71], [0.27, 1.224, 0.71]], 0x0d0e10);   // 계기판 차양 (화면 위 · 앞유리 아래)
    for (const x of [0.27, 0.57]) gl.box(x - 0.006, 1.135, 0.62, x + 0.006, 1.215, 0.71, 0x0d0e10);
    hexa(gl, [[-0.15, 0.97, 0.76], [0.15, 0.97, 0.76], [0.15, 0.97, 0.78], [-0.15, 0.97, 0.78]], [[-0.15, 1.12, 0.83], [0.15, 1.12, 0.83], [0.15, 1.12, 0.85], [-0.15, 1.12, 0.85]], PB);   // 가운데 화면 판
    for (const x of [-0.32, 0.32, -0.7, 0.7]) { gl.box(x - 0.06, 1.03, 0.6, x + 0.06, 1.08, 0.612, CF); for (let k = 0; k < 3; k++) mt.box(x - 0.055, 1.037 + k * 0.015, 0.606, x + 0.055, 1.042 + k * 0.015, 0.614, 0x2a2b2e); }
    // 핸들: 스킨 고리(VSKINS.uaz_ardente.wheel — 04_motion.js 가 손을 이 고리에 얹음) — 알칸타라 테 · 12시 노란 표시 · 카본 살 셋 · 방패 허브 · 패들 · 기둥
    {
      const [cx, cy, cz, th, rr] = sk.wheel || WHEEL.uaz, Rm = new THREE.Matrix4().makeRotationX(th), at = (x, y, z) => new V3(x, y, z).applyMatrix4(Rm).add(new V3(cx, cy, cz)).toArray();
      const nn = new V3(0, 0, 1).applyMatrix4(Rm).toArray(), up = new V3(0, 1, 0).applyMatrix4(Rm).toArray();
      mt.add(new THREE.TorusGeometry(rr, 0.017, 6, 26), mtx(cx, cy, cz, th, 0, 0), ALC);
      gl.add(new THREE.TorusGeometry(rr, 0.0176, 6, 3, 0.2), mtx(cx, cy, cz, th, 0, Math.PI / 2 - 0.1), YS);
      for (const a of [0, Math.PI, -Math.PI / 2]) MK.sweep(gl, [at(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.012), at(Math.cos(a) * (rr - 0.014), Math.sin(a) * (rr - 0.014), 0)], 0.01, CF, 4, { ell: [0.5, 1.5] });
      mt.add(new THREE.CylinderGeometry(0.055, 0.048, 0.045, 10), mtx(cx, cy, cz, th + Math.PI / 2, 0, 0), 0x121214);
      shield(o, fx && fx.emb, (u, v, off) => ({ p: at(u, v, -0.024 - off), n: mul(nn, -1) }), 0, 0, 0.4, [-1, 0, 0], up);
      for (const s of [1, -1]) gl.add(new THREE.BoxGeometry(0.011, 0.08, 0.045), mtx(...at(s * (rr + 0.018), 0, 0.032), th, 0, 0), CF);   // 변속 패들
      MK.sweep(mt, [at(0, 0, 0.03), [cx, cy - 0.06, Math.min(0.92, cz + 0.2)]], 0.028, 0x0e0f11, 8);
    }
    // 가운데 콘솔 (낮은 다리 사이 · 카본 윗면 · 빨간 시동 스위치 덮개)
    hexa(mt, [[-0.13, FL, -0.62], [0.13, FL, -0.62], [0.13, FL, 0.8], [-0.13, FL, 0.8]], [[-0.13, 0.66, -0.62], [0.13, 0.66, -0.62], [0.12, 0.98, 0.8], [-0.12, 0.98, 0.8]], LEA);
    hexa(gl, [[-0.11, 0.662, -0.2], [0.11, 0.662, -0.2], [0.1, 0.83, 0.6], [-0.1, 0.83, 0.6]], [[-0.11, 0.672, -0.2], [0.11, 0.672, -0.2], [0.1, 0.84, 0.6], [-0.1, 0.84, 0.6]], CF);
    gl.box(-0.018, 0.82, 0.54, 0.018, 0.842, 0.58, 0xc8101e);
    // 좌석: 버킷 넷 (알칸타라 · 가운데 띠 · 노란 바느질 · 옆 받침) — VSKINS.uaz_ardente.seats (x ±0.42 · 엉덩이 0.58 · 앞 z −0.05 · 뒤 z −1.0)
    const seatC = (p) => (Math.abs(Math.abs(p[0]) - 0.42) < 0.07 ? 0x242528 : ALC), SEATS = sk.seats || [[0.42, 0.58, -0.05], [-0.42, 0.58, -0.05], [0.42, 0.58, -1.0], [-0.42, 0.58, -1.0]];
    for (const [cx, sy, z] of SEATS) {
      const rear = z < -0.5, yb = sy - 0.08, tl = 0.2, z0 = z + 0.3, z1 = z - 0.18, bz = z - 0.2, P = (h, dx, dz = 0) => [cx + dx, yb + h * Math.cos(tl) + dz * Math.sin(tl), bz - h * Math.sin(tl) + dz * Math.cos(tl)];
      MK.loftZ(mt, [[z1, yb - 0.03, 0.19, 0.03, 0.05, 3, cx], [z1 + 0.04, yb, 0.215, 0.05, 0.07, 3.6, cx], [(z0 + z1) / 2, yb + 0.01, 0.225, 0.045, 0.07, 4, cx], [z0 - 0.05, yb + 0.04, 0.225, 0.05, 0.07, 4, cx], [z0, yb + 0.02, 0.2, 0.035, 0.05, 3, cx]], seatC, 10);
      xf(mt, mtx(cx, yb, bz, -Math.PI / 2 - tl, 0, 0), (t) => MK.loftZ(t, [[0, 0, 0.2, 0.05, 0.04, 3], [0.05, 0, 0.225, 0.06, 0.05, 4], [0.42, 0, 0.23, 0.065, 0.045, 4], [0.56, 0, 0.19, 0.06, 0.04, 4], [0.6, 0, 0.15, 0.055, 0.035, 4], [0.66, 0, 0.165, 0.06, 0.04, 4], [0.8, 0, 0.15, 0.05, 0.035, 3.4], [0.83, 0, 0.12, 0.03, 0.02, 3]], (p) => (Math.abs(p[0]) < 0.07 ? 0x242528 : ALC), 10));
      for (const dx of [-0.2, 0.2]) { MK.sweep(mt, [P(0.04, dx, 0.05), P(0.28, dx * 1.02, 0.06), P(0.52, dx * 0.92, 0.04)], 0.042, ALC, 6, { cap: true }); MK.sweep(mt, [[cx + dx, yb + 0.02, z1 + 0.02], [cx + dx * 1.02, yb + 0.045, (z0 + z1) / 2], [cx + dx, yb + 0.06, z0 - 0.04]], 0.038, ALC, 6, { cap: true }); }
      for (const dx of [-0.07, 0.07]) MK.sweep(gl, [P(0.08, dx, 0.047), P(0.52, dx, 0.047)], 0.003, YS, 3);
      mt.box(cx - 0.17, FL, z - 0.04, cx + 0.17, yb - 0.04, z + 0.26, 0x0b0b0d);   // 받침 (뒤쪽은 비워 뒷사람 발이 들어감)
      if (rear) mt.box(cx - 0.22, FL, z - 0.22, cx + 0.22, yb - 0.04, z + 0.26, 0x0b0b0d);
    }
    // 문 안쪽 판: 검은 아래 · 알칸타라 위 · 노란 선 + 앰비언트 · 카본 팔걸이 · 티타늄 손잡이 · 스피커
    for (const s of [1, -1]) for (const [z0, z1, door] of [[-0.52, 0.9, 1], [-1.4, -0.56, 1], [-2.25, -1.45, 0]]) {
      const X = s * 0.74, yt = Math.min(S.F.belt(z0), S.F.belt(z1)) - 0.03;
      mt.box(X - s * 0.02, FL, z0, X + s * 0.01, 0.8, z1, 0x0c0c0e); mt.box(X - s * 0.02, 0.8, z0, X + s * 0.01, yt, z1, ALC);
      gl.box(X - s * 0.024, yt - 0.06, z0 + 0.04, X - s * 0.02, yt - 0.054, z1 - 0.04, YS); if (fx) fx.amb.box(X - s * 0.026, yt - 0.08, z0 + 0.04, X - s * 0.022, yt - 0.073, z1 - 0.04, AMBC);
      if (!door) continue;
      gl.box(X - s * 0.07, 0.8, z0 + 0.1, X - s * 0.02, 0.84, z1 - 0.12, CF);
      ch.box(X - s * 0.03, 0.92, z1 - 0.26, X - s * 0.02, 0.94, z1 - 0.12, TI);
      disc(ch, [X - s * 0.022, 0.58, (z0 + z1) / 2], [-s, 0, 0], [0, 1, 0], 0.075, 0.075, 0x3a3d44, 14, 0.82); disc(mt, [X - s * 0.021, 0.58, (z0 + z1) / 2], [-s, 0, 0], [0, 1, 0], 0.065, 0.065, 0x101114, 14);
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
