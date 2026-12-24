// ============================================================
// 05_models_vskin_imperial.js — 차량 스킨 개편 (UAZ 자리 스킨 둘): IMPERIAL X-01 · RUDOLPH EXPRESS
//  · 좌석 · 물리 · 충돌 · 바퀴 축은 UAZ 그대로 (VEH_TYPES.uaz.seats · 04_motion.js WHEEL.uaz 고리 — 운전자의 손이 그 고리를 잡음)
//  · 08_vehicle_eps.js 연출 약속: fx(hl0~4 · emb · tail · brake · amb) · efx(kind · screens · under · beams · trail · anim) · mov(움직이는 부품)
//  · 실제 자동차 회사 · 브랜드의 이름 · 로고 · 그릴 모양은 쓰지 않는다 (엡실론 ε 마름모와 지어낸 글자만)
// ============================================================
(() => {
  const { VB, mtx, tube, ball } = VehModels.kit, MK = MotoKit, V3 = THREE.Vector3;
  const _c = new THREE.Color();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  const mixC = MK.mixC;
  // 삼각형: want(바깥 방향)에 맞게 감는 방향을 고름 · 넓이 0 은 버림
  function tri(vb, a, b, c, col, want, na, nb, nc) {
    let n = cross(sub(b, a), sub(c, a)); const L = len(n); if (L < 1e-10) return; n = mul(n, 1 / L);
    if (want && dot(n, want) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; n = mul(n, -1); }
    put(vb, a, na || n, col); put(vb, b, nb || n, col); put(vb, c, nc || n, col);
  }
  const quad = (vb, a, b, c, d, col, want, na, nb, nc, nd) => { tri(vb, a, b, c, col, want, na, nb, nc); tri(vb, a, c, d, col, want, na, nc, nd); };
  // 여덟 꼭짓점 상자 (a0~a3 아래 고리 · b0~b3 위 고리, 같은 순서) — 쐐기 · 기운 판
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
  // fn(t) 로 지은 VB 를 행렬 m 으로 옮겨 dst 에 (좌석 등받이 · 머리 받침)
  function xf(dst, m, fn) {
    const t = new VB(); fn(t); const nm = new THREE.Matrix3().getNormalMatrix(m), v = new V3();
    for (let i = 0; i < t.p.length; i += 3) { v.set(t.p[i], t.p[i + 1], t.p[i + 2]).applyMatrix4(m); dst.p.push(v.x, v.y, v.z); v.set(t.n[i], t.n[i + 1], t.n[i + 2]).applyMatrix3(nm).normalize(); dst.n.push(v.x, v.y, v.z); dst.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); }
  }
  // 평면 원판 · 고리 (가운데 o · 법선 n · 위 up · 반지름 rx ry · r0 > 0 이면 고리) — seg 4 + 45° = 마름모
  function disc(vb, o, n, up, rx, ry, col, seg = 14, r0 = 0, a0 = 0) {
    const U = nrm(cross(up, n)), V = nrm(cross(n, U)), P = (a, r) => add(o, add(mul(U, Math.cos(a) * rx * r), mul(V, Math.sin(a) * ry * r)));
    for (let k = 0; k < seg; k++) { const a = a0 + k / seg * TAU, b = a0 + (k + 1) / seg * TAU; if (r0 > 0) quad(vb, P(a, r0), P(a, 1), P(b, 1), P(b, r0), col, n); else tri(vb, o, P(a, 1), P(b, 1), col, n); }
  }
  // ---------- 블록 글꼴 (가로 2 · 세로 4 칸 획) — 지어낸 글자만 · 'e' = 엡실론 ε ----------
  const FONT = {
    X: [[0, 0, 2, 4], [0, 4, 2, 0]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]], P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]],
    V: [[0, 4, 1, 0], [1, 0, 2, 4]], '-': [[0.4, 2, 1.6, 2]], '0': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], '1': [[1, 0, 1, 4], [0.3, 3.3, 1, 4]],
    e: [[1.9, 4, 0.6, 4], [0.6, 4, 0, 3.3], [0, 3.3, 0.5, 2], [0.5, 2, 1.5, 2], [0.5, 2, 0, 0.7], [0, 0.7, 0.6, 0], [0.6, 0, 1.9, 0]],
  };
  //  글자: 가운데 o · 읽는 방향 U · 위 V · 법선 n · 글자 높이 h
  function text(vb, str, h, o, U, Vv, n, col, wt = 0.8) {
    const g = h / 4, adv = 3.3 * g, th = wt * g, u0 = -(str.length * adv - 1.3 * g) / 2, P = (u, v) => add(add(o, mul(n, 0.0012)), add(mul(U, u), mul(Vv, v)));
    for (let i = 0; i < str.length; i++) for (const [x0, y0, x1, y1] of FONT[str[i]] || []) {
      const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2;
      quad(vb, P(ax - dx - dy, ay - dy + dx), P(bx + dx - dy, by + dy + dx), P(bx + dx + dy, by + dy - dx), P(ax - dx + dy, ay - dy - dx), col, n);
    }
  }

  // ============================================================
  // IMPERIAL X-01 (EPSILON · EP-V001) — 미래의 최상위 VIP 를 위한 플래그십 럭셔리 퍼포먼스 SUV (자체 디자인)
  //  · 비율: 높고 반듯한 차체 · 길고 평평한 보닛 · 수직에 가까운 앞면 · 거의 수평인 벨트라인 · 큰 유리 면적(옆 창 넷 + 뒤 쿼터) · 곧게 선 테일게이트 · 22인치급 큰 휠
  //  · 차체 = 길이 방향 줄 로프트 (바닥 · 로커 · 아치 · 옆 · 캐릭터 라인(k) · 어깨(h) · 윗면) — 꺾이는 줄은 법선을 나눠 또렷 · 바퀴 아치 테는 살짝 부풂(플레어)
  //    패널 틈(보닛 · 문 넷 · 테일게이트 · 주유구) · 매립 손잡이 · 금빛 코치라인 · 티타늄 사이드 실 블레이드 · 앞문 아래 공기 배출구 · 펜더 ε 배지
  //  · 그린하우스 줄 로프트: 티타늄 벨트 몰딩 · 티타늄 창틀(DLO) · 검은 B · C 필러(떠 있는 지붕) · 차체 색 D 필러 · 파노라마 유리 지붕(네이비 틴트) · 티타늄 루프 레일 · 지붕 끝 스포일러
  //  · 앞: 자체 디자인 그릴 — 팔각 티타늄 테 · 가로 티타늄 살 여덟 · 가운데 금빛 세로 기둥과 빛나는 ε 마름모 / 얇은 헤드램프(어두운 하우징 · 크롬 테 사각 LED 넷 hl0~3 · 바깥으로 꺾이는 주간등 hl4 · 투명 덮개)
  //    아래 흡입구 · 티타늄 스키드 바 · 모서리 공기 커튼 / 보닛 끝 ε 엠블럼
  //  · 뒤: 좌우를 잇는 빛 띠(검은 유리 띠 속) · 모서리를 감싸는 세로 등 + 브레이크 칸 · ε 엠블럼 · 'X-01' · 번호판 'EP-V001' · 티타늄 디퓨저 · 사각 배기구 넷
  //  · 실내(유리 너머로 보임): 네이비 가죽 대시보드 · 검은 유리 화면 판(08_vehicle_eps.js 계기판 · 가운데 화면) · 금빛 선과 앰비언트 등 · 티타늄 송풍구
  //    가운데 콘솔(크리스털 변속 노브) · 퀼팅 네이비 시트 넷(뒤는 독립 캡틴 시트 + 가운데 콘솔) · 문 안쪽 판 · 지붕 안감 · 핸들(WHEEL.uaz 고리 그대로)
  //  · 휠: 큰 타이어 + 티타늄 트윈 스포크 열 갈래 · 금빛 테 · 네이비 가운데 캡 금 ε · 브레이크 디스크(휠과 함께 돎) / 차체에 붙은 금빛 캘리퍼
  //  · 재질 4(gloss 차체 · matte 실내 · chrome 티타늄·금 · sglass 유리) + fx 9(빛) + 바퀴 4 × 2 — 예전과 같은 그리기 수
  //  · 거리 단계: 같은 로프트를 성기게 · 실내는 상자 · 바퀴는 원기둥 (멀리서 3천 삼각형 아래)
  //  · 그대로 둔 것: 바퀴 [±0.84, 0.46, 1.25 / −1.2] · wr 0.46 · fx 이름 · efx kind 'imperial'
  // ============================================================
  const Imperial = (() => {
    const WX = 0.84, WY = 0.46, WR = 0.46, WW = 0.32, WZ = [1.25, -1.2], AR = 0.535, INX = 0.64, ZEF = 2.22, ZER = -2.18;
    const BODY = {
      hw: [[-2.18, 0.84], [-2.172, 0.9], [-2.155, 0.94], [-2.12, 0.968], [-2.05, 0.985], [-1.8, 0.995], [-1.2, 1.0], [-0.5, 0.99], [0.5, 0.988], [1.25, 1.0], [1.8, 0.995], [2.08, 0.985], [2.15, 0.97], [2.19, 0.945], [2.21, 0.905], [2.22, 0.84]],
      y0: [[-2.18, 0.5], [-2.13, 0.45], [-1.95, 0.41], [1.95, 0.41], [2.15, 0.43], [2.22, 0.47]],
      yk: [[-2.18, 1.1], [-1.2, 1.105], [0, 1.1], [1.25, 1.095], [2.22, 1.08]],
      yS: [[-2.18, 1.31], [-2.14, 1.335], [-2.05, 1.348], [-1.2, 1.35], [0, 1.34], [0.6, 1.325], [1.0, 1.305], [1.5, 1.282], [1.9, 1.262], [2.1, 1.248], [2.18, 1.232], [2.205, 1.216], [2.22, 1.192]],
      yT: [[-2.18, 1.318], [-2.14, 1.344], [-2.05, 1.358], [-1.2, 1.36], [0, 1.35], [0.6, 1.336], [1.0, 1.32], [1.5, 1.302], [1.9, 1.284], [2.1, 1.268], [2.18, 1.248], [2.205, 1.228], [2.22, 1.2]],
      sh: [[-2.18, 0.03], [-2.12, 0.055], [-1.9, 0.07], [1.0, 0.07], [1.6, 0.065], [2.12, 0.05], [2.22, 0.03]],
      tu: [[-2.18, 0.03], [-2.05, 0.045], [2.05, 0.045], [2.22, 0.03]],
    };
    const F = {}; for (const k in BODY) F[k] = mono(BODY[k]);
    const archAt = (z) => { for (const zc of WZ) { const d = Math.abs(z - zc); if (d < AR) return WY + Math.sqrt(AR * AR - d * d); } return null; };
    // 아치 테 플레어: 아치 가장자리에서 가장 크게 부풀고 0.18 m 밖에서 사라짐
    const flare = (z, y) => { let f = 0; for (const zc of WZ) { const d = Math.hypot(z - zc, y - WY); if (d > AR - 0.02 && d < AR + 0.18 && y > 0.4) f = Math.max(f, 0.017 * Math.pow(1 - clamp((d - AR) / 0.18, 0, 1), 1.5)); } return f; };
    //  반 단면 (+x 쪽, 바닥 가운데 → 윗면 가운데) — u 바닥 · w 우물 · r 로커 · l 아치 테 · s 옆 · k 캐릭터 라인 · h 어깨 · t 윗면 · c 가운데
    function half(z, lo, noArch) {
      const w = F.hw(z), b = F.y0(z), S = F.yS(z), T = F.yT(z), s = F.sh(z), t = F.tu(z), k = clamp(F.yk(z), b + 0.2, S - 0.08);
      const lowX = (y) => w - t * Math.pow(clamp((k - y) / (k - b), 0, 1), 2) + flare(z, y);
      const upX = (y) => { const u = clamp((y - k) / (S - k), 0, 1); return w - s * (0.25 * u + 0.75 * u * u); };
      const xs = w - s, topAt = (x) => S + 0.004 + (T - S - 0.004) * (1 - (x / xs) * (x / xs));
      const A = noArch ? null : archAt(z), P = [], Kd = [], row = (x, y, kk) => { P.push([x, y]); Kd.push(kk); }, yr = b + 0.08;
      row(0, b, 'u');
      if (A !== null) { row(INX, b, 'w'); if (!lo) { row(INX, A, 'w'); row(INX, A, 'w'); } row(INX, A, 'w'); row(lowX(A) + 0.004, A, 'l'); }
      else { row(w - t - 0.1, b, 'u'); if (!lo) { row(w - t - 0.016, b + 0.016, 'r'); row(lowX(yr), yr, 'r'); } row(lowX(yr), yr, 'r'); row(lowX(yr), yr, 'l'); }
      const y1 = A !== null ? A : yr;
      for (const f of lo ? [0.5] : [0.25, 0.55, 0.82]) { const y = y1 + (k - y1) * f; row(lowX(y), y, 's'); }
      row(w + flare(z, k), k, 'k');
      for (const f of lo ? [0.5] : [0.38, 0.74]) { const y = k + (S - k) * f; row(upX(y), y, 's'); }
      row(xs, S, 'h');
      for (const f of lo ? [0.5] : [0.04, 0.35, 0.68]) { const x = xs * (1 - f); row(x, topAt(x), 't'); }
      row(0, T, 'c');
      return { P, K: Kd };
    }
    // 바깥면 묻기 (아치 없는 단면)
    const HQ = new Map();
    const halfQ = (z) => { const key = Math.round(z * 2000); let h = HQ.get(key); if (!h) { h = half(key / 2000, false, true).P; HQ.set(key, h); } return h; };
    function sideX(z, y) { const H = halfQ(z); let best = null; for (let j = 0; j < H.length - 1; j++) { const a = H[j], b = H[j + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && Math.abs(b[1] - a[1]) > 1e-6) { const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); if (best === null || x > best) best = x; } } return best; }
    function topY(z, x) { const H = halfQ(z), ax = Math.abs(x); let best = null; for (let j = 0; j < H.length - 1; j++) { const a = H[j], b = H[j + 1]; if ((a[0] - ax) * (b[0] - ax) <= 0 && Math.abs(b[0] - a[0]) > 1e-6) { const y = a[1] + (b[1] - a[1]) * (ax - a[0]) / (b[0] - a[0]); if (best === null || y > best) best = y; } } return best; }
    function sidePt(sd, z, y, off = 0) {
      const e = 0.008, x = sideX(z, y) || 0, gy = ((sideX(z, y + e) || x) - (sideX(z, y - e) || x)) / (2 * e), gz = ((sideX(z + e, y) || x) - (sideX(z - e, y) || x)) / (2 * e);
      const n = nrm([1, -gy, -gz]); return { p: [sd * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [sd * n[0], n[1], n[2]] };
    }
    function topPt(z, x, off = 0) {
      const e = 0.008, y = topY(z, x) || 0, gx = ((topY(z, x + e) || y) - (topY(z, x - e) || y)) / (2 * e), gz = ((topY(z + e, x) || y) - (topY(z - e, x) || y)) / (2 * e);
      const n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n };
    }
    // 앞뒤 면 둘레 좌표: 가운데(x 0)에서 모서리를 돌아 옆으로 — wrap(end, sd, s, y, off) → { p, n }
    const CT = new Map();
    function contour(end, y) {
      const key = end * 10000 + Math.round(y * 500); let C = CT.get(key); if (C) return C;
      const yq = Math.round(y * 500) / 500, zE = end > 0 ? ZEF : ZER, p = [], x0 = sideX(zE, yq);
      if (x0 !== null) p.push([0, zE], [x0, zE]);
      for (let k = 1; k <= 50; k++) { const z = zE - end * k * 0.01, x = sideX(z, yq); if (x !== null) { if (!p.length) p.push([0, z]); p.push([x, z]); } }
      if (p.length < 2) p.push([0, zE], [0.01, zE]);
      const s = [0]; for (let k = 1; k < p.length; k++) s.push(s[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
      C = { p, s }; CT.set(key, C); return C;
    }
    function wrap(end, sd, s, y, off = 0) {
      const C = contour(end, y), S = C.s, sc = clamp(s, 0, S[S.length - 1] - 1e-6); let k = 0;
      while (k < S.length - 2 && S[k + 1] < sc) k++;
      const a = C.p[k], b = C.p[k + 1], t = (sc - S[k]) / (S[k + 1] - S[k] || 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = end > 0 ? -dz / L : dz / L, nz = end > 0 ? dx / L : -dx / L;
      return { p: [sd * (x + nx * off), y, z + nz * off], n: [sd * nx, 0, nz] };
    }
    function patch(vb, end, sd, f, nu, nv, off, col) {
      const G = []; for (let i = 0; i <= nu; i++) { const r = []; for (let j = 0; j <= nv; j++) { const [s, y] = f(i / nu, j / nv); r.push(wrap(end, sd, s, y, off)); } G.push(r); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1]; quad(vb, a.p, b.p, c.p, d.p, col, a.n, a.n, b.n, c.n, d.n); }
    }
    const band = (vb, end, sd, s0, s1, yl, yh, off, col, nu = 8, nv = 1) => patch(vb, end, sd, (u, v) => { const s = s0 + (s1 - s0) * u; return [s, yl(s) + (yh(s) - yl(s)) * v]; }, nu, nv, off, col);
    const both = (fn) => { fn(1); fn(-1); };
    // 점 목록을 잇는 얇은 띠 (패널 틈 · 몰딩 · 코치라인): pts [{p, n}]
    function ribbon(vb, pts, w, col) {
      for (let i = 0; i < pts.length - 1; i++) {
        const A = pts[i], B = pts[i + 1], t = nrm(sub(B.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, B.n)), w / 2);
        quad(vb, sub(A.p, sa), add(A.p, sa), add(B.p, sb), sub(B.p, sb), col, A.n, A.n, A.n, B.n, B.n);
      }
    }
    // 앞뒤 평면 위 다각형 (x, y) — 그릴 · 흡입구 (z = 끝면 + off)
    function flatPoly(vb, end, pts, off, col) {
      const z = (end > 0 ? ZEF : ZER) + end * off, n = [0, 0, end];
      for (const ix of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) tri(vb, [pts[ix[0]][0], pts[ix[0]][1], z], [pts[ix[1]][0], pts[ix[1]][1], z], [pts[ix[2]][0], pts[ix[2]][1], z], col, n);
    }
    //  도드라진 테 (볼록 다각형 둘레 · 폭 w · 앞으로 d): 앞면 + 바깥 옆면 + 안쪽 턱
    function frame(vb, end, pts, w, d, col, off = 0) {
      const z0 = (end > 0 ? ZEF : ZER) + end * off, z1 = z0 + end * d, n = pts.length, cx = pts.reduce((s, p) => s + p[0], 0) / n, cy = pts.reduce((s, p) => s + p[1], 0) / n;
      // 안쪽 테: 변마다 안쪽으로 w 만큼 옮긴 직선들의 교점
      const lines = pts.map((a, i) => { const b = pts[(i + 1) % n], t = nrm([b[0] - a[0], b[1] - a[1], 0]); let nx = -t[1], ny = t[0]; if (nx * (cx - a[0]) + ny * (cy - a[1]) < 0) { nx = -nx; ny = -ny; } return { p: [a[0] + nx * w, a[1] + ny * w], t }; });
      const inset = pts.map((_, i) => { const A = lines[(i - 1 + n) % n], B = lines[i], det = A.t[0] * -B.t[1] - A.t[1] * -B.t[0]; if (Math.abs(det) < 1e-9) return B.p; const dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1], u = (dx * -B.t[1] - dy * -B.t[0]) / det; return [A.p[0] + A.t[0] * u, A.p[1] + A.t[1] * u]; });
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[(i + 1) % n], ai = inset[i], bi = inset[(i + 1) % n], o = nrm([-(b[1] - a[1]), b[0] - a[0], 0]), out = o[0] * (a[0] - cx) + o[1] * (a[1] - cy) > 0 ? o : mul(o, -1);
        quad(vb, [a[0], a[1], z1], [b[0], b[1], z1], [bi[0], bi[1], z1], [ai[0], ai[1], z1], col, [0, 0, end]);
        quad(vb, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], mixC(col, 0x202226, 0.35), out);
        quad(vb, [ai[0], ai[1], z1], [bi[0], bi[1], z1], [bi[0], bi[1], z1 - end * 0.02], [ai[0], ai[1], z1 - end * 0.02], mixC(col, 0x202226, 0.5), mul(out, -1));
      }
    }
    // ε 마름모 엠블럼: 금 테 · 빛나는 속(fxv) · 네이비 ε 글자 — o 가운데 · n 법선 · r 크기
    function emblem(ch, fxv, mt, o, n, up, r, GD, NV, lo) {
      disc(ch, o, n, up, r, r, GD, 4, 0.66, Math.PI / 4);
      if (fxv) disc(fxv, add(o, mul(n, 0.002)), n, up, r * 0.7, r * 0.7, 0xffd27a, 4, 0, Math.PI / 4);
      if (mt && !lo) { const U = nrm(cross(up, n)); text(mt, 'e', r * 0.62, add(o, mul(n, 0.004)), U, nrm(cross(n, U)), n, NV, 0.9); }
    }
    // ---------- 차체 로프트 ----------
    function stations(lo) {
      const z = [], seg = (a, b, n) => { for (let i = 0; i <= n; i++) z.push(a + (b - a) * i / n); }, e = 0.0035, o = AR + 0.006;
      z.push(...(lo ? [ZER, -2.155, -2.1] : [ZER, -2.176, -2.168, -2.155, -2.14, -2.12, -2.09, -2.05]));
      seg(-2.05, WZ[1] - o, lo ? 1 : 3);
      for (const zc of WZ) { seg(zc - AR + e, zc + AR - e, lo ? 4 : 16); z.push(zc - o, zc + o); }
      seg(WZ[1] + o, WZ[0] - o, lo ? 3 : 9); seg(WZ[0] + o, 2.1, lo ? 1 : 3);
      z.push(...(lo ? [2.16, 2.2, ZEF] : [2.13, 2.16, 2.18, 2.195, 2.205, 2.213, 2.218, ZEF]));
      if (!lo) z.push(1.0, 0.985, 0.76, -2.065);
      z.sort((a, b) => a - b); return z.filter((v, i) => i === 0 || v - z[i - 1] > 1e-4);
    }
    function ringOf(H, z) { const n = H.length, o = []; for (let j = 0; j < n; j++) o.push([H[j][0], H[j][1], z]); for (let j = n - 2; j >= 1; j--) o.push([-H[j][0], H[j][1], z]); return o; }
    function bodyLoft(gl, mt, PC, lo) {
      const zs = stations(lo), P = [], KD = [];
      for (const z of zs) { const h = half(z, lo); P.push(ringOf(h.P, z)); KD.push(h.K); }
      const n = KD[0].length, nv = 2 * n - 2, hr = (j) => (j < n ? j : 2 * n - 2 - j), hI = KD[0].indexOf('h'), kI = KD[0].indexOf('k');
      const sharp = []; for (let j = 0; j < nv; j++) { const kk = KD[0][hr(j)]; sharp.push(kk === 'k' || kk === 'h' || kk === 'l'); }
      const i0 = zs.findIndex((z) => z > 0);
      emit(P, true, (i, j) => {
        const j1 = (j + 1) % nv, a = hr(j), b = hr(j1), r0 = Math.min(a, b), zc = (zs[i] + zs[i + 1]) / 2;
        if (KD[i][a] === 'w' || KD[i][b] === 'w' || KD[i + 1][a] === 'w' || KD[i + 1][b] === 'w') return [mt, 0x0d0d0f, true];   // 바퀴 우물
        if (r0 === 0) return [mt, 0x101113, true];                                                                              // 바닥
        if (r0 >= hI) {                                                                                                           // 윗면
          if (zc > 1.0) return [gl, PC];                                    // 보닛
          if (zc > 0.76) return [mt, 0x0c0d10];                              // 카울 · 대시 윗면 (유리 아래)
          if (zc > -2.065) return lo ? [mt, 0x0b0c0f] : null;               // 실내가 보이게 비움 (멀리서는 덮개)
          return [gl, PC];
        }
        const ym = (P[i][j][1] + P[i][j1][1]) / 2; if (ym < F.y0(zc) + 0.075) return [mt, 0x131417];   // 로커 아래 (카본 무광)
        return [gl, PC];
      }, sharp, [i0, kI, [1, 0, 0]]);
      for (const [i, dz] of [[P.length - 1, 1], [0, -1]]) { const R = P[i], z = R[0][2], c = [0, (R[n - 1][1] + R[0][1]) / 2, z]; for (let j = 0; j < nv; j++) tri(gl, c, R[j], R[(j + 1) % nv], PC, [0, 0, dz]); }
    }
    // ---------- 그린하우스 ----------
    const CAB = { z0: -2.118, z1: 1.0, zWS: 0.29, zRW: -1.965, zB: -0.32, bw: 0.05, zC: -1.27, cw: 0.04, zD: -1.72 };
    const RF = mono([[-2.118, 1.33], [-2.1, 1.45], [-2.08, 1.58], [-2.05, 1.73], [-2.02, 1.855], [-1.985, 1.927], [-1.93, 1.952], [-1.7, 1.965], [-0.6, 1.972], [0.0, 1.966], [0.14, 1.955], [0.26, 1.928], [0.4, 1.83], [0.6, 1.655], [0.8, 1.48], [0.95, 1.345], [1.0, 1.3]]);
    //  반 단면 (밑변 → 지붕 가운데): b 벨트 몰딩 · g 옆 유리 · d 창틀(DLO) · f 지붕 레일 · r 지붕 끝 · e 지붕 / 앞뒤 유리 · c 가운데
    function cabHalf(z, lo) {
      const wb = F.hw(z) - F.sh(z) + 0.003, yb = F.yS(z), h = Math.max(0, RF(z) - yb), m = clamp(h / 0.3, 0, 1);
      const cr = 0.032 * m, rail = 0.045 * m, fr = 0.016 * m, tr = 0.012 * m, hs = Math.max(0, h - cr - rail), TB = 0.15;
      const xg = (y, f) => wb - 0.004 - TB * (y - yb) + Math.sin(Math.PI * f) * 0.008 * m;
      const xt = wb - 0.004 - TB * hs, yt = yb + hs, P = [], Kd = [], row = (x, y, k) => { P.push([x, y]); Kd.push(k); };
      if (lo) { row(wb, yb - 0.02, 'g'); row(xg(yb + hs / 2, 0.5), yb + hs / 2, 'g'); row(xt, yt, 'f'); row(xt - 0.014 * m, yb + h - cr, 'e'); row(xt * 0.55, yb + h - cr * 0.3, 'e'); row(0, yb + h, 'c'); }
      else {
        row(wb + 0.003, yb - 0.012, 'b'); row(wb - 0.002, yb + tr, 'g');
        for (const f of [1 / 3, 2 / 3]) { const y = yb + tr + (hs - tr) * f; row(xg(y, f), y, 'g'); }
        row(xt, yt, 'd'); row(xt - 0.003 * m, yt + fr, 'f'); row(xt - 0.012 * m, yb + h - cr, 'r'); row(xt - 0.04 * m, yb + h - cr * 0.6, 'e');
        row(xt * 0.62, yb + h - cr * 0.28, 'e'); row(xt * 0.3, yb + h - cr * 0.07, 'e'); row(0, yb + h, 'c');
      }
      return { P, K: Kd };
    }
    function cabinLoft(o, lo) {
      const { gl, ch, sg } = o, C = CAB, req = [C.zWS, C.zWS + 0.04, C.zB - C.bw, C.zB + C.bw, C.zC - C.cw, C.zC + C.cw, C.zD, C.zD - 0.012, C.zRW, C.zRW - 0.03, -1.6, 0.1];
      let zs = [];
      if (lo) zs = [C.z0, -2.08, -2.03, C.zRW, C.zD, C.zC - C.cw, C.zC + C.cw, -0.8, C.zB - C.bw, C.zB + C.bw, 0.0, C.zWS, 0.5, 0.8, C.z1];
      else { const n = 30; for (let i = 0; i <= n; i++) zs.push(C.z0 + (C.z1 - C.z0) * i / n); zs.push(...req, -2.105, -2.09, -2.065, -2.035, -2.0); }
      zs.sort((a, b) => a - b); zs = zs.filter((v, i) => i === 0 || v - zs[i - 1] > 1e-4);
      const P = [], K0 = cabHalf(0, lo).K, n = K0.length;
      for (const z of zs) { const H = cabHalf(z, lo).P, r = []; for (let j = 0; j < n; j++) r.push([-H[j][0], H[j][1], z]); for (let j = n - 2; j >= 0; j--) r.push([H[j][0], H[j][1], z]); P.push(r); }
      const nv = 2 * n - 1, hOf = (j) => (j < n - 1 ? j : 2 * n - 3 - j), BLK = 0x060607, GLC = 0x36414e, PANO = 0x141c30;
      const sharpH = lo ? [2] : [1, 4, 6], sharp = []; for (let j = 0; j < nv; j++) sharp.push(sharpH.includes(j < n ? j : 2 * n - 2 - j));
      const i0 = zs.findIndex((z) => z > -0.6);
      emit(P, false, (i, j) => {
        const zc = (zs[i] + zs[i + 1]) / 2, hj = hOf(j), k = K0[hj];
        if (k === 'b' || k === 'd') return zc > C.zD - 0.012 ? [ch, o.TI] : [gl, o.PC];
        if (k === 'g') { if (Math.abs(zc - C.zB) < C.bw || Math.abs(zc - C.zC) < C.cw) return [gl, BLK]; if (zc < C.zD) return [gl, o.PC]; return [sg, GLC]; }
        if (k === 'f') return [gl, o.PC];
        const ws = zc > C.zWS, rw = zc < C.zRW;
        if (!ws && !rw) return !lo && hj >= 8 && zc < 0.1 && zc > -1.6 ? [sg, PANO] : [gl, o.PC];
        if (!lo && (k === 'r' || (ws && zc < C.zWS + 0.04) || (rw && zc > C.zRW - 0.03))) return [gl, BLK];
        return [sg, GLC];
      }, sharp, [i0, nv - 3, [1, 0, 0]]);
      return { zs, half: (z) => cabHalf(z, false) };
    }

    // ============================================================
    function build(sk) {
      const PC = sk.paint, TI = sk.ti, GD = sk.gold, NV = sk.navy, BLK = 0x060607, GAP = 0x020203, HLC = 0xeaf4ff, RED = 0xff2030;
      const gl = new VB(), mt = new VB(), ch = new VB(), sg = new VB();
      const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), hl3: new VB(), hl4: new VB(), emb: new VB(), tail: new VB(), brake: new VB(), amb: new VB() };
      const o = { gl, mt, ch, sg, PC, TI };
      bodyLoft(gl, mt, PC, false);
      const cab = cabinLoft(o, false);
      // ===== 패널 틈 · 손잡이 · 코치라인 · 실 블레이드 =====
      const gapW = 0.0045, sp = (sd, z, y, off = 0.0012) => sidePt(sd, z, y, off);
      both((sd) => {
        const arcPts = (zc, a0, a1, r, n) => { const o2 = []; for (let k = 0; k <= n; k++) { const a = a0 + (a1 - a0) * k / n; o2.push([zc + Math.cos(a) * r, WY + Math.sin(a) * r]); } return o2; };
        // 앞문 앞끝 (A 필러 밑 → 아치 뒤를 따라 → 로커)
        const fd = [[0.985, 1.29], [0.965, 1.12], ...arcPts(WZ[0], Math.PI * 0.56, Math.PI * 0.93, AR + 0.075, 5), [0.66, 0.52]];
        ribbon(gl, fd.map(([z, y]) => sp(sd, z, y)), gapW, GAP);
        ribbon(gl, [[-0.32, 1.325], [-0.325, 0.9], [-0.33, 0.52]].map(([z, y]) => sp(sd, z, y)), gapW, GAP);                           // B 필러 (앞문 뒤 · 뒷문 앞)
        const rd = [[-1.27, 1.335], [-1.27, 1.1], ...arcPts(WZ[1], Math.PI * 0.42, Math.PI * 0.04, AR + 0.075, 5), [-0.6, 0.52]];      // 뒷문 뒤끝 (아치 앞을 감쌈)
        ribbon(gl, rd.map(([z, y]) => sp(sd, z, y)), gapW, GAP);
        ribbon(gl, [0.66, 0.2, -0.3, -0.62].map((z) => sp(sd, z, 0.52)), gapW, GAP);                                                     // 문 아래
        // 보닛 옆 틈 (어깨 안쪽)
        ribbon(gl, [1.01, 1.3, 1.6, 1.9, 2.06, 2.14].map((z) => topPt(z, sd * ((F.hw(z) - F.sh(z)) - 0.03), 0.0012)), gapW, GAP);
        // 매립 손잡이 (티타늄) · 손잡이 홈
        for (const z of [0.3, -0.9]) { ribbon(mt, [sp(sd, z - 0.115, 1.165, 0.0015), sp(sd, z + 0.075, 1.165, 0.0015)], 0.032, 0x050506); ribbon(ch, [sp(sd, z - 0.11, 1.165, 0.002), sp(sd, z + 0.07, 1.165, 0.002)], 0.018, TI); }
        // 금빛 코치라인 (캐릭터 라인 바로 아래) · 티타늄 실 블레이드 (두 바퀴 사이)
        { const zz = []; for (let z = 1.96; z >= -1.98; z -= 0.12) zz.push(z); ribbon(ch, zz.map((z) => sp(sd, z, F.yk(z) - 0.022, 0.0015)), 0.006, GD); }
        { const zz = []; for (let z = 0.66; z >= -0.62; z -= 0.16) zz.push(z); ribbon(ch, zz.map((z) => sp(sd, z, 0.585, 0.003)), 0.034, TI); ribbon(gl, zz.map((z) => sp(sd, z, 0.562, 0.004)), 0.01, 0x1a1c20); }
        // 앞문 아래 공기 배출구 (어두운 홈 + 티타늄 날 둘 + 금 ε)
        { const z0 = 0.46, z1 = 0.84; for (const [y, w, c, v] of [[0.705, 0.07, 0x050506, mt], [0.722, 0.008, TI, ch], [0.69, 0.008, TI, ch]]) ribbon(v, [z1, (z0 + z1) / 2, z0].map((z) => sp(sd, z, y, 0.0018 + (v === ch ? 0.002 : 0))), w, c);
          const q = sp(sd, z1 - 0.04, 0.705, 0.006); emblem(ch, null, null, q.p, q.n, [0, 1, 0], 0.026, GD, NV, true); }
        // 펜더 ε 배지 (앞바퀴 위 뒤쪽)
        { const q = sp(sd, 1.72, 1.02, 0.004); emblem(ch, fx.emb, mt, q.p, q.n, [0, 1, 0], 0.028, GD, NV); }
        // 주유구 (오른쪽 뒤 쿼터)
        if (sd < 0) { const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU; pts.push(sp(sd, -1.74 + Math.cos(a) * 0.085, 1.16 + Math.sin(a) * 0.07)); } ribbon(gl, pts, gapW, GAP); }
        // 사이드미러: 받침(검정) + 몸통(차체 색) + 티타늄 덮개 + 거울 + 방향지시등 줄
        { const x0 = F.hw(0.86) - F.sh(0.86) - 0.01, yb = F.yS(0.86);
          hexa(gl, [[sd * (x0 - 0.02), yb - 0.01, 0.8], [sd * (x0 + 0.05), yb - 0.01, 0.81], [sd * (x0 + 0.05), yb - 0.01, 0.93], [sd * (x0 - 0.02), yb - 0.01, 0.93]], [[sd * (x0 - 0.02), yb + 0.06, 0.82], [sd * (x0 + 0.1), yb + 0.08, 0.85], [sd * (x0 + 0.1), yb + 0.08, 0.9], [sd * (x0 - 0.02), yb + 0.06, 0.91]], BLK);
          const cx = sd * (x0 + 0.16), cy = yb + 0.11;   // 둥근 사각 몸통: 뒤(거울 쪽) 차체 색 → 앞 티타늄 덮개
          MK.loftZ(ch, [[0.82, cy, 0.1, 0.06, 0.06, 4, cx], [0.836, cy, 0.106, 0.066, 0.064, 4, cx], [0.88, cy, 0.102, 0.063, 0.06, 3.6, cx], [0.91, cy, 0.078, 0.047, 0.045, 3, cx], [0.926, cy, 0.04, 0.024, 0.024, 2.6, cx]], (p) => (p[2] > 0.862 ? TI : PC), 16);
          disc(mt, [cx, cy, 0.818], [0, 0, -1], [0, 1, 0], 0.092, 0.054, 0x8a96a4, 14);
          mt.box(cx + sd * 0.02, cy - 0.052, 0.895, cx + sd * 0.098, cy - 0.044, 0.905, 0xd8902e); }
      });
      // ===== 지붕: 티타늄 루프 레일 · 상어 지느러미 안테나 · 지붕 끝 스포일러 + 보조 브레이크등 =====
      both((sd) => {
        const at = (z, dy, dx = 0) => { const p = cab.half(z).P[6]; return [sd * (p[0] - 0.01 - dx), p[1] + dy, z]; };
        MK.sweep(ch, [-1.8, -1.5, -1.0, -0.5, 0.0, 0.06].map((z) => at(z, 0.02)), 0.01, TI, 6, { cap: true, ell: [0.8, 1] });
        for (const z of [-1.76, 0.02]) hexa(gl, [at(z - 0.03, -0.004), at(z + 0.03, -0.004), at(z + 0.03, -0.004, 0.02), at(z - 0.03, -0.004, 0.02)], [at(z - 0.02, 0.014), at(z + 0.02, 0.014), at(z + 0.02, 0.014, 0.016), at(z - 0.02, 0.014, 0.016)], BLK);
      });
      { const z = -1.8, y = RF(z); hexa(gl, [[-0.025, y - 0.005, z - 0.08], [0.025, y - 0.005, z - 0.08], [0.025, y - 0.005, z + 0.1], [-0.025, y - 0.005, z + 0.1]], [[-0.01, y + 0.045, z - 0.07], [0.01, y + 0.045, z - 0.07], [0.006, y + 0.01, z + 0.09], [-0.006, y + 0.01, z + 0.09]], PC); }
      { const y = RF(-1.96); hexa(gl, [[-0.74, y - 0.012, -1.94], [0.74, y - 0.012, -1.94], [0.72, y - 0.024, -2.04], [-0.72, y - 0.024, -2.04]], [[-0.74, y + 0.004, -1.94], [0.74, y + 0.004, -1.94], [0.72, y - 0.012, -2.045], [-0.72, y - 0.012, -2.045]], PC);
        fx.brake.box(-0.24, y - 0.03, -2.034, 0.24, y - 0.022, -2.026, RED); }
      // 와이퍼 (카울)
      for (const x0 of [0.42, -0.3]) MK.sweep(mt, [[x0 + 0.06, 1.3, 0.985], [x0 - 0.1, 1.31, 0.97], [x0 - 0.45, 1.33, 0.94]], 0.007, 0x0a0a0b, 4);
      // ===== 앞: 그릴 · 헤드램프 · 아래 흡입구 · 공기 커튼 · 스키드 바 =====
      {
        const GP = [[-0.39, 1.105], [0.39, 1.105], [0.455, 1.045], [0.455, 0.69], [0.395, 0.628], [-0.395, 0.628], [-0.455, 0.69], [-0.455, 1.045]];
        flatPoly(mt, 1, GP, 0.002, 0x050607);
        frame(ch, 1, GP, 0.026, 0.034, TI);
        for (let k = 0; k < 8; k++) { const y = 0.66 + k * 0.056, w = y > 1.045 ? 0.39 + (1.105 - y) / 0.06 * 0.065 : y < 0.69 ? 0.395 + (y - 0.628) / 0.062 * 0.06 : 0.455; ch.box(-(w - 0.03), y - 0.007, ZEF + 0.004, w - 0.03, y + 0.007, ZEF + 0.022, TI); mt.box(-(w - 0.03), y - 0.009, ZEF + 0.003, w - 0.03, y - 0.006, ZEF + 0.021, 0x0e0f12); }
        ch.box(-0.022, 0.63, ZEF + 0.004, 0.022, 1.1, ZEF + 0.036, GD);                                                    // 가운데 금 기둥
        emblem(ch, fx.emb, mt, [0, 0.875, ZEF + 0.04], [0, 0, 1], [0, 1, 0], 0.062, GD, NV);
        { const q = topPt(2.1, 0, 0.004); emblem(ch, fx.emb, mt, q.p, q.n, [0, 0, 1], 0.03, GD, NV); }                    // 보닛 끝 ε (작게)
        ribbon(gl, [-0.93, -0.6, -0.3, 0, 0.3, 0.6, 0.93].map((x) => topPt(2.175, x, 0.0012)), gapW, GAP);                // 보닛 앞끝 틈
        both((sd) => {
          const u = (s) => clamp((s - 0.5) / 0.42, 0, 1), yl = (s) => 0.962 + 0.028 * u(s), yh = (s) => 1.078 + 0.014 * u(s);
          band(gl, 1, sd, 0.485, 0.93, (s) => yl(s) - 0.008, (s) => yh(s) + 0.008, 0.0025, 0x0a0b0d, 10, 2);             // 하우징 (어두운 광택)
          band(ch, 1, sd, 0.49, 0.925, (s) => yl(s) - 0.003, (s) => yl(s) + 0.006, 0.004, 0x6a6e76, 10, 1);              // 아래 크롬 반사판 띠
          // LED 칸 넷 (안쪽 hl0 → 바깥 hl3): 크롬 사각 테 + 빛
          [0.555, 0.64, 0.725, 0.81].forEach((s, i) => { const y = (yl(s) + yh(s)) / 2 + 0.004, W = wrap(1, sd, s, y, 0.006); disc(ch, W.p, W.n, [0, 1, 0], 0.036, 0.034, 0x9aa0a8, 4, 0.7, Math.PI / 4); disc(fx['hl' + i], add(W.p, mul(W.n, 0.002)), W.n, [0, 1, 0], 0.026, 0.024, HLC, 4, 0, Math.PI / 4); });
          // 주간등 (hl4): 윗 가장자리 선 → 바깥 끝에서 아래로 꺾여 모서리를 감쌈
          band(fx.hl4, 1, sd, 0.52, 0.9, (s) => yh(s) - 0.012, (s) => yh(s) - 0.002, 0.007, HLC, 10);
          band(fx.hl4, 1, sd, 0.9, 0.93, (s) => yl(s) + 0.004, (s) => yh(s) - 0.002, 0.007, HLC, 2);
          band(sg, 1, sd, 0.48, 0.935, (s) => yl(s) - 0.012, (s) => yh(s) + 0.012, 0.014, 0x9aa6b2, 10, 2);              // 투명 덮개
          // 아래 흡입구 · 티타늄 살 둘 · 모서리 공기 커튼 (세로 홈 + 티타늄 날) · 안개등 자리 · 스키드 바
          band(mt, 1, sd, 0, 0.6, () => 0.5, () => 0.6, 0.002, 0x050607, 6, 1);
          for (const y of [0.53, 0.565]) band(ch, 1, sd, 0, 0.58, () => y, () => y + 0.008, 0.008, TI, 6);
          band(mt, 1, sd, 0.66, 0.74, () => 0.53, () => 0.86, 0.002, 0x050607, 2, 3);
          band(ch, 1, sd, 0.742, 0.756, () => 0.52, () => 0.87, 0.006, TI, 1, 3);
          band(mt, 1, sd, 0.6, 0.74, () => 0.6, () => 0.628, 0.003, 0x050607, 3); band(fx.hl4, 1, sd, 0.61, 0.73, () => 0.609, () => 0.619, 0.005, HLC, 3);
          band(ch, 1, sd, 0, 0.62, () => 0.468, () => 0.492, 0.012, TI, 6);
        });
      }
      // ===== 뒤: 빛 띠 · 모서리 등 · 엠블럼 · X-01 · 번호판 · 디퓨저 · 배기구 · 테일게이트 틈 =====
      {
        const E = -1;
        both((sd) => {
          band(gl, E, sd, 0, 0.76, () => 1.182, () => 1.238, 0.002, 0x040405, 8);                                       // 검은 유리 띠
          band(fx.tail, E, sd, 0, 0.75, () => 1.204, () => 1.216, 0.004, RED, 8);                                      // 가로 빛 띠
          band(gl, E, sd, 0.74, 0.96, () => 0.96, () => 1.25, 0.002, 0x0b0607, 4, 3);                                   // 모서리 등 하우징
          band(fx.tail, E, sd, 0.92, 0.955, () => 0.975, () => 1.238, 0.004, RED, 2, 3);                              // 바깥 세로 빛
          band(fx.tail, E, sd, 0.76, 0.955, () => 1.226, () => 1.238, 0.004, RED, 4);
          band(fx.brake, E, sd, 0.78, 0.9, () => 1.06, () => 1.19, 0.004, RED, 3, 2);                                 // 브레이크 칸
          band(mt, E, sd, 0.78, 0.9, () => 0.985, () => 1.04, 0.003, 0xdfe2e6, 3);                                     // 후진등 (꺼짐)
          band(sg, E, sd, 0.735, 0.965, () => 0.955, () => 1.255, 0.008, 0x6a2026, 4, 3);                             // 붉은 덮개
          ribbon(gl, [0.72, 0.95, 1.2, 1.27].map((y) => wrap(E, sd, 0.715, y, 0.0012)), gapW, GAP);                     // 테일게이트 틈 (세로)
          band(ch, E, sd, 0, 0.62, () => 0.468, () => 0.5, 0.012, TI, 6);                                              // 디퓨저
          for (const s of [0.46, 0.6]) { band(ch, E, sd, s - 0.055, s + 0.055, () => 0.505, () => 0.575, 0.016, TI, 2); band(mt, E, sd, s - 0.045, s + 0.045, () => 0.513, () => 0.567, 0.018, 0x050506, 2); }
          band(mt, E, sd, 0.72, 0.86, () => 0.62, () => 0.636, 0.003, 0x7a0d14, 3);                                    // 반사판
        });
        ribbon(gl, [-0.716, -0.4, 0, 0.4, 0.716].map((x) => ({ p: [x, 0.72, ZER - 0.0012], n: [0, 0, -1] })), gapW, GAP);
        emblem(ch, fx.emb, mt, [0, 1.085, ZER - 0.006], [0, 0, -1], [0, 1, 0], 0.05, GD, NV);
        text(ch, 'X-01', 0.05, [-0.5, 1.0, ZER - 0.003], [-1, 0, 0], [0, 1, 0], [0, 0, -1], TI, 0.75);
        mt.box(-0.28, 0.765, ZER - 0.004, 0.28, 0.895, ZER + 0.01, 0x08090b); mt.box(-0.26, 0.775, ZER - 0.008, 0.26, 0.885, ZER - 0.004, 0xe9e8e1);
        text(mt, 'EP-V001', 0.062, [0, 0.83, ZER - 0.008], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0x15171c, 0.85);
      }
      // ===== 실내 =====
      interior(o, fx, sk, false);
      // ===== 브레이크 캘리퍼 (차체에 고정 · 휠 살 사이로 보이는 금빛) =====
      for (const zc of WZ) for (const sd of [1, -1]) {
        const cx = sd * WX, A0 = 0.55 * Math.PI, A1 = 0.82 * Math.PI, r0 = 0.205, r1 = 0.29, n = 5, pt = (a, r, x) => [x, WY + Math.sin(a) * r, zc + Math.cos(a) * r];
        for (let k = 0; k < n; k++) { const a = A0 + (A1 - A0) * k / n, b = A0 + (A1 - A0) * (k + 1) / n; hexa(ch, [pt(a, r0, cx - sd * 0.05), pt(b, r0, cx - sd * 0.05), pt(b, r1, cx - sd * 0.05), pt(a, r1, cx - sd * 0.05)], [pt(a, r0, cx + sd * 0.07), pt(b, r0, cx + sd * 0.07), pt(b, r1, cx + sd * 0.07), pt(a, r1, cx + sd * 0.07)], GD); }
      }
      // ===== 거리 단계 (같은 윤곽 · 같은 색) =====
      const L = { gl: new VB(), mt: new VB(), ch: new VB(), sg: new VB() };
      bodyLoft(L.gl, L.mt, PC, true); cabinLoft({ gl: L.gl, ch: L.ch, sg: L.sg, PC, TI }, true);
      flatPoly(L.mt, 1, [[-0.455, 1.1], [0.455, 1.1], [0.455, 0.63], [-0.455, 0.63]], 0.004, 0x1c1e22);
      L.ch.box(-0.022, 0.63, ZEF, 0.022, 1.1, ZEF + 0.03, GD);
      interior(L, null, sk, true);
      { const x0 = F.hw(0.86) - F.sh(0.86) - 0.01, cy = F.yS(0.86) + 0.11; both((sd) => { L.gl.box(sd * (x0 + 0.06), cy - 0.06, 0.82, sd * (x0 + 0.26), cy + 0.06, 0.92, PC); L.gl.box(sd * x0, cy - 0.12, 0.83, sd * (x0 + 0.07), cy - 0.04, 0.91, BLK); }); }
      const Lf = { hl0: new VB(), tail: new VB(), brake: new VB() };
      both((sd) => { Lf.hl0.box(sd * 0.5, 0.99, ZEF - 0.01, sd * 0.92, 1.06, ZEF + 0.01, HLC); Lf.tail.box(0, 1.2, ZER - 0.01, sd * 0.94, 1.22, ZER + 0.01, RED); Lf.brake.box(sd * 0.78, 1.06, ZER - 0.012, sd * 0.9, 1.19, ZER + 0.01, RED); });
      gl.lo = L.gl; mt.lo = L.mt; ch.lo = L.ch; sg.lo = L.sg;
      fx.hl0.lo = Lf.hl0; for (const k of ['hl1', 'hl2', 'hl3', 'hl4', 'emb', 'amb']) fx[k].lo = false; fx.tail.lo = Lf.tail; fx.brake.lo = Lf.brake;
      const W = wheel(TI, GD, NV);
      return { gloss: gl, matte: mt, chrome: ch, sglass: sg, fx, wheel: W.tire, rim: W.rim, wheels: [[WX, WY, WZ[0], 1], [-WX, WY, WZ[0], 1], [WX, WY, WZ[1], 0], [-WX, WY, WZ[1], 0]], wr: WR,
        // 08_vehicle_eps.js: 계기판 · 가운데 화면(대시 검은 유리 판 위) · 바닥 조명 · 헤드램프 빛줄기(램프 자리) · 빠른 주행 잔상(어깨선)
        efx: { kind: 'imperial', screens: [{ id: 'cluster', p: [0.42, 1.31, 0.664], w: 0.3, h: 0.105, rx: -0.3 }, { id: 'center', p: [0, 1.3, 0.668], w: 0.38, h: 0.15, rx: -0.26 }],
          under: { w: 2.1, l: 4.5 }, beams: [[0.68, 1.03, ZEF + 0.02], [-0.68, 1.03, ZEF + 0.02]], trail: { y: 1.08, z0: -1.9, z1: 1.9, x: 1.01 } } };
    }
    // ---------- 실내 (o: gl · mt · ch 묶음) — lo: 멀리서 보는 상자 ----------
    function interior(o, fx, sk, lo) {
      const { gl, mt, ch } = o, NV = sk.navy, GD = sk.gold, TI = sk.ti, LEA = 0x18223f, LEA2 = 0x0e1428, CAR = 0x0a0d16, PB = 0x07080a, ST = 0x343848, AMBC = 0xffc864;
      if (lo) {
        mt.box(-0.88, 0.47, -2.08, 0.88, 0.5, 0.96, CAR); mt.box(-0.86, 0.95, 0.66, 0.86, 1.34, 0.98, LEA2);
        for (const s of [1, -1]) for (const z of [-0.05, -1.0]) { mt.box(s * 0.2, 0.62, z - 0.24, s * 0.64, 0.9, z + 0.3, LEA); mt.box(s * 0.2, 0.9, z - 0.36, s * 0.64, 1.62, z - 0.22, LEA); }
        mt.box(-0.88, 0.5, -2.08, 0.88, 0.95, -1.34, LEA2);
        return;
      }
      // 바닥 (카펫) · 앞 칸막이 · 뒤 짐칸 바닥 · 테일게이트 안쪽 · 지붕 안감 띠
      mt.box(-0.88, 0.47, -2.08, 0.88, 0.5, 0.97, CAR);
      mt.box(-0.88, 0.5, 0.95, 0.88, 1.0, 0.99, PB);
      mt.box(-0.86, 0.6, -2.1, 0.86, 0.63, -1.36, LEA2); mt.box(-0.86, 0.63, -2.1, 0.86, 1.28, -2.085, LEA2);
      for (const s of [1, -1]) mt.box(s * 0.6, 1.885, -1.9, s * 0.86, 1.9, 0.22, 0x1c2238);
      mt.box(-0.6, 1.885, 0.12, 0.6, 1.9, 0.24, 0x1c2238); mt.box(-0.6, 1.885, -1.9, 0.6, 1.9, -1.62, 0x1c2238);
      // ---- 대시보드: 네이비 가죽 윗면 · 화면 판(검은 유리) · 금빛 선 + 앰비언트 · 아래 판 · 송풍구 ----
      hexa(mt, [[-0.87, 1.22, 0.66], [0.87, 1.22, 0.66], [0.87, 1.22, 0.98], [-0.87, 1.22, 0.98]], [[-0.87, 1.375, 0.7], [0.87, 1.375, 0.7], [0.87, 1.29, 0.98], [-0.87, 1.29, 0.98]], LEA2, LEA);
      hexa(mt, [[-0.87, 0.95, 0.72], [0.87, 0.95, 0.72], [0.87, 0.95, 0.98], [-0.87, 0.95, 0.98]], [[-0.87, 1.22, 0.66], [0.87, 1.22, 0.66], [0.87, 1.22, 0.98], [-0.87, 1.22, 0.98]], LEA2);
      hexa(gl, [[-0.23, 1.235, 0.676], [0.62, 1.235, 0.676], [0.62, 1.235, 0.69], [-0.23, 1.235, 0.69]], [[-0.23, 1.37, 0.7], [0.62, 1.37, 0.7], [0.62, 1.37, 0.714], [-0.23, 1.37, 0.714]], PB);   // 화면 판
      ch.box(-0.86, 1.205, 0.652, 0.86, 1.212, 0.668, GD); if (fx) fx.amb.box(-0.86, 1.19, 0.656, 0.86, 1.197, 0.664, AMBC);
      ch.box(-0.235, 1.228, 0.672, 0.625, 1.234, 0.694, TI); ch.box(-0.235, 1.37, 0.696, 0.625, 1.376, 0.716, TI);
      for (const x of [-0.13, 0.13, -0.72]) { ch.box(x - 0.07, 1.1, 0.7, x + 0.07, 1.17, 0.712, TI); for (let k = 0; k < 4; k++) mt.box(x - 0.065, 1.108 + k * 0.016, 0.705, x + 0.065, 1.114 + k * 0.016, 0.714, 0x111216); }
      ch.box(-0.86, 1.05, 0.72, -0.4, 1.057, 0.73, TI);                                              // 동승석 쪽 장식 선
      // ---- 핸들: 04_motion.js WHEEL.uaz 고리를 그대로 읽음 (손이 이 고리를 잡음) — 가죽 테 · 티타늄 살 셋 · 금 ε 허브 · 기둥 ----
      {
        const [cx, cy, cz, th, rr] = WHEEL.uaz, Rm = new THREE.Matrix4().makeRotationX(th), at = (x, y, z) => new V3(x, y, z).applyMatrix4(Rm).add(new V3(cx, cy, cz)).toArray();
        const nn = new V3(0, 0, 1).applyMatrix4(Rm).toArray();   // 고리 면 법선 (앞쪽)
        mt.add(new THREE.TorusGeometry(rr, 0.017, 6, 26), mtx(cx, cy, cz, th, 0, 0), 0x141824);
        for (const a of [0, Math.PI, -Math.PI / 2]) MK.sweep(ch, [at(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.012), at(Math.cos(a) * (rr - 0.012), Math.sin(a) * (rr - 0.012), 0)], 0.011, TI, 4, { ell: [0.5, 1.4] });
        mt.add(new THREE.CylinderGeometry(0.058, 0.05, 0.05, 10), mtx(cx, cy, cz, th + Math.PI / 2, 0, 0), 0x10131c);
        emblem(ch, fx && fx.emb, null, at(0, 0, -0.027), mul(nn, -1), [0, 1, 0], 0.028, GD, NV, true);
        MK.sweep(mt, [at(0, 0, 0.03), [cx, 1.06, 0.69]], 0.03, 0x0e1016, 8);
      }
      // ---- 가운데 콘솔: 피아노 블랙 윗면 · 금 테 · 크리스털 변속 노브 · 다이얼 · 팔걸이 ----
      hexa(mt, [[-0.14, 0.5, -0.6], [0.14, 0.5, -0.6], [0.14, 0.5, 0.7], [-0.14, 0.5, 0.7]], [[-0.14, 0.97, -0.6], [0.14, 0.97, -0.6], [0.12, 1.08, 0.7], [-0.12, 1.08, 0.7]], LEA2);
      hexa(gl, [[-0.12, 0.972, -0.1], [0.12, 0.972, -0.1], [0.11, 1.05, 0.62], [-0.11, 1.05, 0.62]], [[-0.12, 0.982, -0.1], [0.12, 0.982, -0.1], [0.11, 1.06, 0.62], [-0.11, 1.06, 0.62]], PB);
      for (const s of [1, -1]) MK.sweep(ch, [[s * 0.125, 0.984, -0.1], [s * 0.115, 1.062, 0.62]], 0.005, GD, 4);
      ball(ch, 0, 1.03, 0.25, 0.03, 0.036, 0.03, 0xe8ecf2, 8); ch.add(new THREE.CylinderGeometry(0.028, 0.028, 0.015, 12), mtx(0, 1.005, 0.08), TI);
      hexa(mt, [[-0.15, 0.97, -0.62], [0.15, 0.97, -0.62], [0.15, 0.97, -0.12], [-0.15, 0.97, -0.12]], [[-0.14, 1.04, -0.6], [0.14, 1.04, -0.6], [0.14, 1.04, -0.14], [-0.14, 1.04, -0.14]], LEA);
      // ---- 좌석: 퀼팅 네이비 가죽 (앞 둘 · 뒤 독립 캡틴 둘) — 좌석 높이 VEH_TYPES.uaz.seats (y 0.95 · 앞 z −0.05 · 뒤 z −1.0) ----
      const seatC = (p) => mixC(LEA, 0x0e1428, 0.25 * sstep(0.1, 0.2, Math.abs(Math.abs(p[0]) - 0.42)));
      const cushion = (cx, z0, z1) => MK.loftZ(mt, [[z1, 0.82, 0.19, 0.03, 0.06, 3, cx], [z1 + 0.04, 0.85, 0.215, 0.055, 0.08, 3.6, cx], [(z0 + z1) / 2, 0.85, 0.225, 0.05, 0.08, 4, cx], [z0 - 0.05, 0.852, 0.225, 0.06, 0.08, 4, cx], [z0, 0.83, 0.2, 0.04, 0.06, 3, cx]], seatC, 10);
      const back = (cx, cy, cz, h, tilt) => xf(mt, mtx(cx, cy, cz, -Math.PI / 2 - tilt, 0, 0), (t) => MK.loftZ(t, [[0, 0, 0.2, 0.05, 0.04, 3], [0.05, 0, 0.225, 0.06, 0.05, 4], [h * 0.6, 0, 0.23, 0.065, 0.045, 4], [h - 0.05, 0, 0.2, 0.06, 0.04, 4], [h, 0, 0.17, 0.035, 0.03, 3]], seatC, 10));
      const quilt = (cx, cy, cz, h, tilt) => xf(mt, mtx(cx, cy, cz, -Math.PI / 2 - tilt, 0, 0), (t) => { for (let k = -3; k <= 3; k++) for (const s2 of [1, -1]) { const a = [clamp(k * 0.06 - 0.12 * s2, -0.16, 0.16), -0.072, 0.12], b = [clamp(k * 0.06 + 0.12 * s2, -0.16, 0.16), -0.072, h - 0.14]; if (Math.abs(a[0] - b[0]) < 0.05) continue; MK.sweep(t, [a, b], 0.0025, ST, 3); } });
      for (const s of [1, -1]) for (const [z, rear] of [[-0.05, false], [-1.0, true]]) {
        const cx = s * 0.42, tl = rear ? 0.24 : 0.2; cushion(cx, z + 0.33, z - 0.22);
        back(cx, 0.86, z - 0.24, 0.66, tl); quilt(cx, 0.86, z - 0.24, 0.66, tl);
        const hz = z - 0.24 - Math.sin(tl) * 0.72; MK.loftZ(mt, [[hz - 0.06, 1.66, 0.11, 0.08, 0.06, 3, cx], [hz - 0.03, 1.66, 0.13, 0.1, 0.08, 3.4, cx], [hz + 0.03, 1.66, 0.13, 0.1, 0.08, 3.4, cx], [hz + 0.05, 1.66, 0.11, 0.08, 0.06, 3, cx]], LEA, 10);
        mt.box(cx - 0.19, 0.5, z - 0.2, cx + 0.19, 0.78, z + 0.25, 0x0b0d14);
        ch.box(cx - 0.2, 0.86, z + 0.27, cx + 0.2, 0.866, z + 0.285, GD);
      }
      // 뒤 가운데 콘솔 (금 테 · 작은 화면)
      hexa(mt, [[-0.15, 0.5, -1.3], [0.15, 0.5, -1.3], [0.15, 0.5, -0.66], [-0.15, 0.5, -0.66]], [[-0.15, 1.0, -1.3], [0.15, 1.0, -1.3], [0.15, 0.95, -0.66], [-0.15, 0.95, -0.66]], LEA2, LEA);
      for (const s of [1, -1]) ch.box(s * 0.142, 0.995, -1.3, s * 0.152, 1.003, -0.68, GD); gl.box(-0.09, 0.88, -0.66, 0.09, 0.94, -0.652, PB);
      // ---- 문 안쪽 판: 검은 아래 · 네이비 위 · 금 선 + 앰비언트 · 팔걸이 · 티타늄 손잡이 · 스피커 ----
      for (const s of [1, -1]) for (const [z0, z1, door] of [[-0.31, 0.95, 1], [-1.26, -0.33, 1], [-2.08, -1.28, 0]]) {
        const X = s * 0.86;
        mt.box(X - s * 0.02, 0.5, z0, X + s * 0.01, 0.95, z1, 0x0c0e14); mt.box(X - s * 0.02, 0.95, z0, X + s * 0.01, 1.285, z1, LEA2);
        ch.box(X - s * 0.024, 1.15, z0 + 0.04, X - s * 0.02, 1.157, z1 - 0.04, GD); if (fx) fx.amb.box(X - s * 0.026, 1.135, z0 + 0.04, X - s * 0.022, 1.142, z1 - 0.04, AMBC);
        if (!door) continue;
        mt.box(X - s * 0.08, 0.98, z0 + 0.1, X - s * 0.02, 1.03, z1 - 0.12, LEA);
        ch.box(X - s * 0.03, 1.08, z1 - 0.26, X - s * 0.02, 1.1, z1 - 0.12, TI);
        disc(ch, [X - s * 0.022, 0.72, (z0 + z1) / 2], [-s, 0, 0], [0, 1, 0], 0.08, 0.08, 0x3a3d44, 14, 0.82); disc(mt, [X - s * 0.021, 0.72, (z0 + z1) / 2], [-s, 0, 0], [0, 1, 0], 0.07, 0.07, 0x101114, 14);
      }
    }
    // ---------- 휠: 큰 타이어 + 티타늄 트윈 스포크 열 갈래 · 금빛 테 · 네이비 캡 금 ε · 브레이크 디스크 ----
    function wheel(TI, GD, NV) {
      const t = new VB(), m = new VB(), RL = 0.336;
      const prof = [[-0.125, 0.335], [-0.158, 0.372], [-0.162, 0.412], [-0.146, 0.446], [-0.112, 0.459], [0.112, 0.459], [0.146, 0.446], [0.162, 0.412], [0.158, 0.372], [0.125, 0.335]];
      MK.latheX(t, prof, 28, (p, i) => (i === 2 || i === 7 ? 0x19191b : i >= 4 && i <= 5 ? 0x0d0d0e : 0x111112), (p) => [0, p[1], p[2]]);
      for (const sd of [1, -1]) {
        // 테: 티타늄 안쪽 턱 → 금빛 바깥 테 / 어두운 통
        MK.latheX(m, [[sd * 0.112, RL - 0.006], [sd * 0.146, RL - 0.004], [sd * 0.152, RL + 0.008], [sd * 0.143, RL + 0.016], [sd * 0.126, RL + 0.014]], 30, (p, i) => (i <= 1 ? 0x8d9096 : GD), () => [sd, 0, 0]);
        MK.latheX(m, [[sd * 0.12, RL - 0.008], [sd * 0.03, RL - 0.012]], 24, 0x15161a, (p) => [0, -p[1], -p[2]]);
        // 스포크 열 갈래 (둘씩) — 허브에서 테로 갈수록 바깥으로 (오목한 접시)
        for (let i = 0; i < 10; i++) for (const tw of [-1, 1]) {
          const ac = i / 10 * TAU, aH = ac + tw * 0.055, aL = ac + tw * 0.11, xH = sd * 0.118, xL = sd * 0.142, rH = 0.085, rL = RL - 0.012, wH = 0.011, wL = 0.009, d = 0.026;
          const P = (a, r, x, w, dd) => { const ca = Math.cos(a), sa = Math.sin(a); return [x - sd * dd, ca * r - sa * w, sa * r + ca * w]; }, Q = (a, r, x, w, dd) => { const ca = Math.cos(a), sa = Math.sin(a); return [x - sd * dd, ca * r + sa * w, sa * r - ca * w]; };
          const f0 = P(aH, rH, xH, wH, 0), f1 = Q(aH, rH, xH, wH, 0), f2 = Q(aL, rL, xL, wL, 0), f3 = P(aL, rL, xL, wL, 0), b0 = P(aH, rH, xH, wH, d), b1 = Q(aH, rH, xH, wH, d), b2 = Q(aL, rL, xL, wL, d), b3 = P(aL, rL, xL, wL, d);
          quad(m, f0, f1, f2, f3, 0xc4c8ce, [sd, 0, 0]);
          const mid = mul(add(f0, f2), 0.5);
          quad(m, f0, f3, b3, b0, 0x4a4e55, sub(mul(add(f0, f3), 0.5), mid)); quad(m, f1, f2, b2, b1, 0x4a4e55, sub(mul(add(f1, f2), 0.5), mid));
        }
        // 허브 · 너트 다섯 · 가운데 캡 (네이비 + 금 ε 마름모)
        MK.latheX(m, [[sd * 0.1, 0.1], [sd * 0.122, 0.095], [sd * 0.13, 0.07], [sd * 0.13, 0.0]], 16, (p, i) => (i <= 1 ? 0x3a3d44 : 0x9ea3aa), () => [sd, 0, 0]);
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3, g = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 6); g.rotateZ(Math.PI / 2); m.add(g, mtx(sd * 0.133, Math.cos(a) * 0.052, Math.sin(a) * 0.052), 0xd0d4da); }
        disc(m, [sd * 0.1325, 0, 0], [sd, 0, 0], [0, 1, 0], 0.036, 0.036, NV, 16);
        disc(m, [sd * 0.134, 0, 0], [sd, 0, 0], [0, 1, 0], 0.026, 0.026, GD, 4, 0.6, Math.PI / 4);
      }
      // 브레이크 디스크 (휠과 함께 돎 · 양쪽에서 보임) · 디스크 모자
      MK.annX(m, 0.02, 0, 0, 0.12, 0.282, 28, (k) => (k % 2 ? 0x5a5c60 : 0x4e5054), 0.028);
      MK.annX(m, 0.04, 0, 0, 0.0, 0.12, 14, 0x2a2b2e, 0.01, false);
      const tire = t.build(), rim = m.build();
      const lt = new VB(), g = new THREE.CylinderGeometry(WR, WR, 0.3, 12); g.rotateZ(Math.PI / 2); lt.add(g, null, 0x18181a);
      const lr = new VB(); for (const sd of [1, -1]) { const d = new THREE.CircleGeometry(RL - 0.02, 10), r = new THREE.RingGeometry(RL - 0.02, RL + 0.012, 10); d.rotateY(sd * Math.PI / 2); r.rotateY(sd * Math.PI / 2); lr.add(d, mtx(sd * 0.14, 0, 0), 0xa6aab0); lr.add(r, mtx(sd * 0.15, 0, 0), GD); }
      tire.userData.lo = lt.build(); rim.userData.lo = lr.build();
      return { tire, rim };
    }
    return { build };
  })();
  VehModels.register('uaz_imperial', () => Imperial.build(VSKINS.uaz_imperial));

  // ============================================================
  // RUDOLPH EXPRESS (크리스마스 EXCLUSIVE · X4) — 루돌프가 끄는 산타 썰매
  //  · 썰매: 붉은 옻칠 몸통 (길이 방향 로프트 — 위로 벌어지는 옆판 · 두께 있는 벽 · 금빛 윗테 · 안은 버건디 벨벳)
  //    뒤는 높은 등받이 언덕 → 가운데로 낮아졌다 → 앞은 바닥이 위로 휘어 올라가 뱃머리(대시)가 됨 · 앞 모서리 백조 목 소용돌이
  //    금 썰매 날(뒤 작은 말림 · 앞은 크게 올라가 안으로 말리는 소용돌이) + 금 받침 · 옆판 금 줄무늬와 소용돌이 장식
  //    벨벳 의자 둘(단추 누빔 · 금 테) · 뒤 갑판 선물 자루와 선물 · 뒤 볏판 금별(emb) · 앞 화환 · 앞 모서리 마차 랜턴 둘(hl1)
  //    윗테를 따라 요정 전구 (hl3 · hl4 번갈아) · 의자 앞 아래 은은한 빛(amb)
  //  · 운전석 고삐 손잡이: 04_motion.js WHEEL.uaz 고리의 두 손 자리를 잇는 가죽 감은 막대 (대시에서 휘어 나온 금 팔) — 운전자의 손이 그대로 잡음
  //  · 루돌프: 실제 순록 비율 (어깨 높이 1.16 m · 길고 가는 다리 · 큰 발굽 · 굵은 목과 늘어진 크림색 갈기 · 흰 엉덩이 · 짧은 꼬리)
  //    갈색빛 회색 털 (등은 짙게 · 옆구리 밝은 띠 · 배는 크림) · 넓고 뭉툭한 주둥이 · 큰 뿔(이마 앞 가지 · 중간 가지 · 뒤 가지 · 손바닥 모양 끝 가지)
  //    빨간 코(머리 fx.hl0 — 08_vehicle_eps.js 'sleigh' 가 깜빡이고 켬) · 붉은 가죽 목줄에 금방울 · 굴레 · 재갈 · 고삐 · 배띠와 방울 · 등 패드 · 나무 끌채
  //  · 움직임(mov · 08_vehicle_eps.js 약속 그대로): head(목뿌리 축 — 목 · 머리 · 뿔 · 목줄) · legFL/FR/BL/BR(어깨 · 엉덩이 축 — 윗다리)
  //    + shinFL/FR/BL/BR(앞무릎 · 비절 아래 — efx.anim 이 윗다리 각도에 맞춰 무릎 자리에 두고, 다리를 앞으로 들 때 접음)
  //  · 재질 3(gloss 옻칠 · matte 털 · 벨벳 · 가죽 · 나무 · chrome 금) + fx 5 + 머리 3 + 다리 8 + 숨은 바퀴 4(빈 지오메트리 — 그리지 않음)
  //  · 그대로 둔 것: 바퀴 자리 [±0.5, 0.44, 0.6 / −1.2] · wr 0.03 · fx 이름(hl0 코 · hl1·hl2 랜턴 · hl3·hl4 전구 · emb 별 · amb) · efx kind 'sleigh'
  // ============================================================
  const Sleigh = (() => {
    const { surf, fan, sweep, smooth, loftZ } = MK;
    const RD = 0x9e0f1a, RD2 = 0x2a0508, GD = 0xe2bd58, VEL = 0x40060f, VEL2 = 0x22030a, BTN = 0x160106, WOOD = 0x3a1c10, LEA = 0x6e1216;
    const COAT = 0x574535, DARK = 0x30241b, LITE = 0x83725d, CREAM = 0xa0937c, WHITE = 0xd8d2c6, LEGD = 0x2a2019, HOOF = 0x1a1715, ANT = 0x4e3e2e, ANT2 = 0xbfb296;
    // 축을 따라가는 초타원 단면 관 (목 · 머리 · 꼬리 · 귀): S[i] = [반폭, 위, 아래, 지수] · up = 위쪽 힌트 · col(p, i, j, 각) · jag(i, j, sin) = 반지름 배율 더함
    function tubeS(vb, pts, S, col, seg = 12, up = [0, 1, 0], caps = 0, jag = null) {
      const n = pts.length, R = [];
      for (let i = 0; i < n; i++) {
        const T = nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), U = nrm(sub(up, mul(T, dot(up, T)))), X = cross(U, T), [hw, hu, hd, e = 2.4] = S[i], ex = 2 / e, ring = [];
        for (let j = 0; j < seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a), k = 1 + (jag ? jag(i, j, s) : 0); ring.push(add(pts[i], add(mul(X, hw * k * Math.sign(c) * Math.pow(Math.abs(c), ex)), mul(U, (s >= 0 ? hu : hd) * k * Math.sign(s) * Math.pow(Math.abs(s), ex))))); }
        R.push(ring);
      }
      surf(vb, R, (p, i, j) => col(p, i, j, j / seg * TAU));
      if (caps & 1) fan(vb, R[0], col(R[0][0], 0, 0, 0), sub(pts[0], pts[1]));
      if (caps & 2) fan(vb, R[n - 1], col(R[n - 1][0], n - 1, 0, 0), sub(pts[n - 1], pts[n - 2]));
      return R;
    }
    // 키 점 사이를 매끈하게 + 단면 표도 같은 비율로 (smooth 와 같은 개수)
    const smoothS = (S, k) => { const o = []; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < k; j++) o.push(S[i].map((v, q) => v + (S[i + 1][q] - v) * j / k)); o.push(S[S.length - 1]); return o; };
    // VB 를 통째로 옮김 (움직이는 부품은 피벗 기준 좌표)
    const shift = (vb, p0) => { if (!vb) return vb; for (let i = 0; i < vb.p.length; i += 3) { vb.p[i] -= p0[0]; vb.p[i + 1] -= p0[1]; vb.p[i + 2] -= p0[2]; } if (vb.lo) shift(vb.lo, p0); return vb; };
    const fur = (p) => 0.94 + 0.06 * Math.sin(p[0] * 41 + p[1] * 23) * Math.sin(p[2] * 37 - p[1] * 19);   // 털 얼룩 (밝기)
    const shade = (c, k) => mixC(c, k < 1 ? 0x000000 : 0xffffff, Math.abs(1 - k) * 1.4);
    // ---------- 루돌프 몸통 표 (z: 위 · 아래 · 반폭) ----------
    const BT = mono([[1.27, 1.0], [1.3, 1.045], [1.36, 1.075], [1.45, 1.095], [1.58, 1.105], [1.75, 1.098], [1.95, 1.092], [2.12, 1.105], [2.27, 1.135], [2.4, 1.162], [2.5, 1.15], [2.58, 1.1], [2.63, 1.02], [2.65, 0.94]]);
    const BB = mono([[1.27, 0.88], [1.3, 0.8], [1.36, 0.745], [1.45, 0.705], [1.58, 0.685], [1.75, 0.67], [1.95, 0.64], [2.12, 0.612], [2.27, 0.612], [2.4, 0.632], [2.5, 0.67], [2.58, 0.72], [2.63, 0.8], [2.65, 0.86]]);
    const BW = mono([[1.27, 0.07], [1.3, 0.13], [1.36, 0.18], [1.45, 0.21], [1.58, 0.226], [1.75, 0.236], [1.95, 0.246], [2.12, 0.25], [2.27, 0.244], [2.4, 0.225], [2.5, 0.2], [2.58, 0.168], [2.63, 0.12], [2.65, 0.05]]);
    function bodyCol(p) {
      const z = p[2], t = BT(z), b = BB(z), v = clamp((p[1] - b) / Math.max(0.05, t - b), 0, 1);
      let c = mixC(COAT, DARK, sstep(0.7, 0.96, v));
      c = mixC(c, LITE, 0.45 * sstep(0.22, 0.34, v) * sstep(0.56, 0.42, v) * sstep(1.45, 1.6, z) * sstep(2.35, 2.2, z));   // 옆구리 밝은 띠
      c = mixC(c, CREAM, sstep(0.26, 0.08, v));                                                                      // 배
      c = mixC(c, CREAM, sstep(2.44, 2.6, z) * sstep(0.95, 0.75, p[1]) * 0.85);                                     // 가슴 앞 (목 갈기가 이어짐)
      c = mixC(c, WHITE, sstep(1.5, 1.34, z) * sstep(1.06, 0.98, p[1]));                                            // 흰 엉덩이
      return shade(c, fur(p));
    }
    function body(vb, lo) {
      const zs = lo ? [1.27, 1.34, 1.5, 1.8, 2.12, 2.4, 2.56, 2.65] : [1.27, 1.29, 1.31, 1.34, 1.38, 1.43, 1.5, 1.58, 1.67, 1.77, 1.88, 2.0, 2.12, 2.23, 2.33, 2.42, 2.5, 2.56, 2.61, 2.64, 2.65];
      loftZ(vb, zs.map((z) => { const t = BT(z), b = BB(z), cy = b + (t - b) * 0.54; return [z, cy, BW(z), t - cy, cy - b, 2.3]; }), bodyCol, lo ? 8 : 18);
    }
    // ---------- 다리 표 (높이 y · 발굽 z 기준 앞뒤 dz · 반폭 x · 반깊이 z) — 위 다리 | 아래 다리(정강이 · 구절 · 발굽) ----------
    const LF_UP = [[0.95, 0.01, 0.035, 0.055], [0.88, 0.0, 0.058, 0.088], [0.78, -0.012, 0.066, 0.088], [0.68, -0.016, 0.058, 0.07], [0.58, -0.01, 0.046, 0.055], [0.5, -0.004, 0.039, 0.046], [0.44, 0.0, 0.041, 0.048]];
    const LH_UP = [[0.99, 0.1, 0.045, 0.075], [0.92, 0.115, 0.082, 0.13], [0.82, 0.12, 0.085, 0.13], [0.72, 0.085, 0.068, 0.104], [0.62, 0.03, 0.052, 0.08], [0.54, -0.025, 0.04, 0.062], [0.48, -0.055, 0.036, 0.058]];
    const SHIN = (top, dz0) => [[top, dz0, 0.041, 0.048], [top - 0.04, dz0 * 0.5, 0.034, 0.043], [0.32, 0.002, 0.026, 0.036], [0.22, 0.004, 0.026, 0.035], [0.15, 0.006, 0.033, 0.041], [0.11, 0.016, 0.03, 0.036], [0.075, 0.03, 0.034, 0.038], [0.05, 0.04, 0.047, 0.052], [0.02, 0.048, 0.057, 0.063], [0.0, 0.05, 0.059, 0.067]];
    const LF_LO = SHIN(0.44, 0), LH_LO = SHIN(0.48, -0.055);
    const legCol = (y, p) => { let c = mixC(COAT, LEGD, sstep(0.8, 0.56, y)); c = mixC(c, WHITE, sstep(0.19, 0.155, y) * sstep(0.085, 0.11, y)); c = mixC(c, HOOF, sstep(0.062, 0.05, y)); return shade(c, fur(p)); };
    function legLoft(vb, x, z0, rows, seg, p0, cap) {
      const e = 2 / 2.3, R = rows.map(([y, dz, hw, hd]) => { const r = []; for (let j = 0; j < seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); r.push([x + hw * Math.sign(c) * Math.pow(Math.abs(c), e) - p0[0], y - p0[1], z0 + dz + hd * Math.sign(s) * Math.pow(Math.abs(s), e) - p0[2]]); } return r; });
      surf(vb, R, (p, i) => legCol(rows[i][0], p));
      if (cap) fan(vb, R[R.length - 1], HOOF, [0, -1, 0]);
    }
    const pick = (rows, keep) => rows.filter((_, i) => keep.includes(i));
    // 작은 공 (삼각형 적게) · 작은 고리 · 팔면체 (전구 · 단추)
    const orb = (vb, x, y, z, r, col, ws = 6, hs = 4, sy = 1) => vb.add(new THREE.SphereGeometry(1, ws, hs), mtx(x, y, z, 0, 0, 0, r, r * sy, r), col);
    const ring3 = (vb, r, t, m, col) => vb.add(new THREE.TorusGeometry(r, t, 3, 6), m, col);
    const oct = (vb, x, y, z, rx, ry, rz, col) => vb.add(new THREE.OctahedronGeometry(1, 0), mtx(x, y, z, 0, 0, 0, rx, ry, rz), col);
    // v2 붉은 벨벳 리본 (고리 둘 · 늘어진 꼬리 둘 · 매듭): 가운데 (x, y, z) · 크기 k · ry 로 보는 쪽 (0 = +z)
    const bow = (vb, x, y, z, k, ry) => { const M = mtx(x, y, z, 0, ry, 0), BR = 0xb3101c, BD = 0x7a0812;
      for (const sd of [1, -1]) { vb.add(new THREE.TorusGeometry(0.042 * k, 0.015 * k, 3, 7), M.clone().multiply(mtx(sd * 0.044 * k, 0.012 * k, 0, 0, 0, sd * 0.35, 1, 0.75, 0.6)), BR);
        vb.add(new THREE.BoxGeometry(0.024 * k, 0.1 * k, 0.006 * k), M.clone().multiply(mtx(sd * 0.026 * k, -0.055 * k, 0.004 * k, 0, 0, sd * 0.32)), BD); }
      vb.add(new THREE.IcosahedronGeometry(0.019 * k, 0), M.clone().multiply(mtx(0, 0.006 * k, 0.006 * k)), BR); };
    // ============================================================
    function build() {
      const gl = new VB(), mt = new VB(), ch = new VB();
      const fx = { hl0: new VB(), hl1: new VB(), hl3: new VB(), hl4: new VB(), emb: new VB(), amb: new VB() };
      const L = { gl: new VB(), mt: new VB(), ch: new VB() };
      // ================= 썰매 몸통 =================
      const TOPK = mono([[-2.06, 1.46], [-2.0, 1.55], [-1.9, 1.58], [-1.75, 1.56], [-1.55, 1.47], [-1.35, 1.33], [-1.15, 1.17], [-0.9, 1.06], [-0.5, 0.995], [-0.1, 0.98], [0.3, 0.985], [0.6, 1.03], [0.8, 1.11], [0.93, 1.2], [1.0, 1.24], [1.04, 1.235], [1.06, 1.22]]);
      const YBK = mono([[-2.06, 0.43], [-1.9, 0.4], [0.45, 0.4], [0.62, 0.42], [0.76, 0.48], [0.88, 0.6], [0.96, 0.76], [1.01, 0.94], [1.04, 1.08], [1.06, 1.2]]);
      const WB = 0.6, FLR = 0.115, TH = 0.03, xo = (v) => WB + FLR * Math.pow(v, 1.5) + 0.012 * Math.sin(Math.PI * v);
      function tubHalf(z, lo) {
        const yb = YBK(z), yt = Math.max(TOPK(z), yb + 0.004), h = yt - yb, P = [], K = [], row = (x, y, k) => { P.push([x, y]); K.push(k); };
        const fl = Math.min(0.05, 0.15 * h), cr = Math.min(0.035, 0.3 * h);
        row(0, yb, 'b'); row(WB - 0.1, yb, 'b'); if (!lo) row(WB - cr * 0.6, yb + cr * 0.25, 'b');
        for (const v of lo ? [0.12, 0.6] : [0.12, 0.38, 0.66, 0.9]) row(xo(v), yb + h * v, 's');
        row(xo(1), yt, 's'); row(xo(1) - TH, yt, 't');
        for (const v of lo ? [0.5] : [0.75, 0.32]) row(xo(v) - TH, yb + fl + (h - fl) * v, 'i');
        row(WB - 0.1, yb + fl, 'i'); row(0, yb + fl, 'i');
        return { P, K, yb, yt, h };
      }
      function tub(G, M, C, lo) {
        let zs = [];
        if (lo) zs = [-2.06, -1.97, -1.75, -1.45, -1.15, -0.6, 0.3, 0.7, 0.9, 1.0, 1.06];
        else { for (let z = -2.06; z < 1.0; z += 0.14) zs.push(z); zs.push(-2.03, -1.97, -1.85, -1.62, 0.72, 0.84, 0.92, 0.97, 1.0, 1.02, 1.04, 1.05, 1.06); zs.sort((a, b) => a - b); zs = zs.filter((v, i) => i === 0 || v - zs[i - 1] > 0.012); }
        const H0 = tubHalf(0, lo), K = H0.K, n = K.length, nv = 2 * n - 2, hr = (j) => (j < n ? j : 2 * n - 2 - j), P = [];
        for (const z of zs) { const H = tubHalf(z, lo).P, r = []; for (let j = 0; j < n; j++) r.push([H[j][0], H[j][1], z]); for (let j = n - 2; j >= 1; j--) r.push([-H[j][0], H[j][1], z]); P.push(r); }
        const sIdx = K.lastIndexOf('s'), sharp = []; for (let j = 0; j < nv; j++) { const h = hr(j); sharp.push(h === sIdx || h === sIdx + 1 || h === 1); }
        emit(P, true, (i, j) => {
          const a = K[hr(j)], b = K[hr((j + 1) % nv)];
          if (a === 'b' && b === 'b') return [G, RD2];
          if ((a === 's' && b === 't') || (a === 't' && b === 's')) return [C, GD];
          if (a === 'i' || a === 't' || b === 'i' || b === 't') return [M, (hr(j) >= n - 2 && hr((j + 1) % nv) >= n - 2) ? VEL2 : VEL];
          return [G, RD];
        }, sharp, [zs.findIndex((z) => z > -0.6), lo ? 3 : 4, [1, 0, 0]]);
        const R = P[P.length - 1], c = R.reduce((s, p) => add(s, mul(p, 1 / R.length)), [0, 0, 0]); for (let j = 0; j < nv; j++) tri(G, c, R[j], R[(j + 1) % nv], RD, [0, 0.3, 1]);   // 뱃머리 끝
        // 뒤판: 바깥 윤곽 + 가운데가 솟은 볏 (금별 받침)
        const H = tubHalf(-2.06, lo), out = H.P.slice(0, sIdx + 1), poly = [], crest = [];
        for (let j = out.length - 1; j >= 0; j--) poly.push([-out[j][0], out[j][1]]);
        for (let j = 1; j < out.length; j++) poly.push([out[j][0], out[j][1]]);
        const xt = out[out.length - 1][0], yt = out[out.length - 1][1];
        for (let k = 1; k < (lo ? 6 : 14); k++) { const u = k / (lo ? 6 : 14), x = xt * (1 - 2 * u), y = yt + 0.12 * Math.pow(Math.cos(x / xt * Math.PI / 2), 1.6) + 0.025 * Math.sin(u * Math.PI * 6) * (1 - Math.abs(1 - 2 * u)); crest.push([x, y]); poly.push([x, y]); }
        const tris = THREE.ShapeUtils.triangulateShape(poly.map(([x, y]) => new THREE.Vector2(x, y)), []);
        for (const [zz, dz, col, vb] of [[-2.062, -1, RD, G], [-2.03, 1, VEL, M]]) for (const t of tris) tri(vb, [poly[t[0]][0], poly[t[0]][1], zz], [poly[t[1]][0], poly[t[1]][1], zz], [poly[t[2]][0], poly[t[2]][1], zz], col, [0, 0, dz]);
        if (!lo) sweep(C, [[xt + 0.005, yt + 0.004, -2.046], ...crest.map(([x, y]) => [x, y + 0.006, -2.046]), [-xt - 0.005, yt + 0.004, -2.046]], 0.017, GD, 5);
        return { xt, yt, crest };
      }
      const T0 = tub(gl, mt, ch, false); tub(L.gl, L.mt, L.ch, true);
      // 옆판 겉면 점 (s 쪽 · z · 높이 비율 v · 띄움)
      const outPt = (s, z, v, off = 0.002) => { const yb = YBK(z), yt = Math.max(TOPK(z), yb + 0.004), h = yt - yb, e = 0.01, dx = (xo(Math.min(1, v + e)) - xo(Math.max(0, v - e))) / (2 * e * Math.max(h, 0.05)), n = nrm([s, -dx, 0]); return { p: [s * xo(v) + n[0] * off, yb + h * v + n[1] * off, z], n }; };
      const ribbonS = (vb, s, pts, w, col, off = 0.003) => { const Q = pts.map(([z, v]) => outPt(s, z, v, off)); for (let i = 0; i < Q.length - 1; i++) { const A = Q[i], B = Q[i + 1], t = nrm(sub(B.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, B.n)), w / 2); quad(vb, sub(A.p, sa), add(A.p, sa), add(B.p, sb), sub(B.p, sb), col, A.n); } };
      for (const s of [1, -1]) {
        // 옆판 금 줄무늬 둘 (윗테 아래 · 바닥 위) + 소용돌이 장식 (앞 · 뒤)
        const zz = []; for (let z = -1.98; z <= 0.98; z += 0.06) zz.push(z);
        ribbonS(ch, s, zz.map((z) => [z, 0.86]), 0.012, GD); ribbonS(ch, s, zz.filter((z) => z < 0.9).map((z) => [z, 0.17]), 0.01, GD);
        for (const [zc, vc, dir, R0, tl] of [[0.5, 0.5, 1, 0.12, 0.36], [-1.72, 0.5, -1, 0.11, 0.3]]) {
          const yb = YBK(zc), h = Math.max(TOPK(zc), yb + 0.05) - yb, sp = [];
          for (let k = 0; k <= 18; k++) { const u = k / 18, th = u * Math.PI * 2.5, r = R0 * (1 - 0.8 * u); sp.push([zc - dir * Math.cos(th) * r, vc + Math.sin(th) * r / h]); }
          ribbonS(ch, s, sp, 0.009, GD);
          ribbonS(ch, s, [[zc - dir * R0, vc], [zc - dir * (R0 + tl * 0.5), vc - 0.035 / h], [zc - dir * (R0 + tl), vc - 0.01 / h]], 0.007, GD);
        }
        // v2 옆판 가운데 메달: 짙은 초록 타원 바탕 · 굵은 금 테와 가는 안쪽 금 테 · 흰 눈꽃 (가운데 작은 소용돌이 둘 대신)
        { const zc = -0.79, yb = YBK(zc), h = Math.max(TOPK(zc), yb + 0.05) - yb, vc = 0.5, rz = 0.28, ry = 0.175, N = 28, el = (k, sc) => { const a = k / N * TAU; return [zc + Math.cos(a) * rz * sc, vc + Math.sin(a) * ry * sc / h]; };
          const C = outPt(s, zc, vc, 0.003); for (let k = 0; k < N; k++) tri(gl, C.p, outPt(s, ...el(k, 1.02), 0.003).p, outPt(s, ...el(k + 1, 1.02), 0.003).p, 0x0f3d24, C.n);
          const ring = (sc) => Array.from({ length: N + 1 }, (_, k) => el(k, sc)); ribbonS(ch, s, ring(1.0), 0.024, GD, 0.0055); ribbonS(ch, s, ring(0.84), 0.006, GD, 0.0055);
          const P = (a, r, o = [zc, vc]) => [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r / h];
          for (let k = 0; k < 6; k++) { const a = Math.PI / 2 + k * Math.PI / 3, m = P(a, 0.065); ribbonS(gl, s, [P(a, 0.012), P(a, 0.125)], 0.011, 0xf4f1e8, 0.0055); for (const d of [0.8, -0.8]) ribbonS(gl, s, [m, P(a + d, 0.04, m)], 0.009, 0xf4f1e8, 0.0055); }
          for (const [dz, dv] of [[-0.24, 0.3], [0.24, 0.3], [-0.24, -0.3], [0.24, -0.3]]) orb(ch, ...outPt(s, zc + dz * rz / 0.28 * 0.86, vc + dv * ry / h * 1.15, 0.012).p, 0.014, GD, 5, 3); }
        // 앞 모서리 백조 목 소용돌이 (금)
        const sw = smooth([[s * 0.712, 1.225, 0.97], [s * 0.73, 1.31, 1.05], [s * 0.735, 1.33, 1.15], [s * 0.73, 1.27, 1.24], [s * 0.725, 1.17, 1.24], [s * 0.722, 1.12, 1.17], [s * 0.72, 1.15, 1.11], [s * 0.72, 1.2, 1.13], [s * 0.72, 1.19, 1.18]], 2);
        sweep(ch, sw, (t) => 0.034 * (1 - 0.62 * t), GD, 6);
        sweep(L.ch, [[s * 0.712, 1.225, 0.97], [s * 0.73, 1.33, 1.15], [s * 0.725, 1.17, 1.24]], 0.03, GD, 4);
        // 썰매 날: 뒤 작은 말림 → 바닥 → 앞에서 크게 올라가 안으로 말림 (납작한 금 띠)
        const RUN = [[-2.06, 0.31], [-2.13, 0.29], [-2.16, 0.21], [-2.12, 0.12], [-2.0, 0.05], [-1.8, 0.033], [-0.6, 0.03], [0.4, 0.03], [0.75, 0.05], [1.0, 0.12], [1.2, 0.26], [1.33, 0.46], [1.38, 0.68], [1.34, 0.86], [1.24, 0.96], [1.12, 0.96], [1.05, 0.88], [1.06, 0.79], [1.13, 0.755], [1.19, 0.8], [1.17, 0.865], [1.12, 0.86]];
        { const R3 = RUN.map(([z, y]) => [s * 0.66, y, z]); sweep(ch, R3.slice(0, 8).concat(smooth(R3.slice(8), 2).slice(1)), 0.022, GD, 5, { ell: [0.65, 1.15] }); }
        sweep(L.ch, RUN.filter((_, i) => i % 2 === 0 || i > 14).map(([z, y]) => [s * 0.66, y, z]), 0.022, GD, 4);
        orb(ch, s * 0.66, 0.855, 1.115, 0.03, GD, 6, 4); orb(ch, s * 0.66, 0.315, -2.06, 0.028, GD, 6, 4);   // v2 날 끝 금 구슬
        // 받침 (날 → 몸통 아래 · S 자 금 쇠)
        for (const z of [-1.55, -0.55, 0.35]) sweep(ch, smooth([[s * 0.66, 0.035, z - 0.07], [s * 0.663, 0.14, z - 0.02], [s * 0.65, 0.26, z + 0.0], [s * 0.625, 0.35, z - 0.02], [s * 0.6, 0.41, z - 0.06]], 2), 0.016, GD, 4);
        sweep(ch, [[s * 0.66, 0.9, 1.12], [s * 0.63, 0.92, 1.06], [s * 0.6, 0.93, 1.0]], 0.014, GD, 4);   // 날 소용돌이 → 뱃머리 버팀
        // 마차 랜턴 (금 받침 팔 · 바닥 · 유리 기둥 여섯 · 빛 · 지붕 · 꼭지)
        { const lx = s * 0.81, lz = 0.93, ly = 1.27;
          sweep(ch, [[s * 0.7, 1.08, 0.94], [s * 0.76, 1.12, 0.94], [lx, 1.2, lz], [lx, ly, lz]], 0.012, GD, 4);
          ch.add(new THREE.CylinderGeometry(0.052, 0.04, 0.035, 8), mtx(lx, ly + 0.01, lz), GD);
          for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; tube(ch, [lx + Math.cos(a) * 0.045, ly + 0.03, lz + Math.sin(a) * 0.045], [lx + Math.cos(a) * 0.045, ly + 0.18, lz + Math.sin(a) * 0.045], 0.005, GD, 3); }
          fx.hl1.add(new THREE.CylinderGeometry(0.04, 0.04, 0.15, 6), mtx(lx, ly + 0.105, lz), 0xffd890);
          ch.add(new THREE.ConeGeometry(0.066, 0.075, 8), mtx(lx, ly + 0.22, lz), GD); orb(ch, lx, ly + 0.27, lz, 0.016, GD, 5, 3);
          L.ch.box(lx - 0.05, ly, lz - 0.05, lx + 0.05, ly + 0.03, lz + 0.05, GD); L.ch.box(lx - 0.05, ly + 0.18, lz - 0.05, lx + 0.05, ly + 0.23, lz + 0.05, GD);
          bow(mt, lx, 1.2, lz + 0.035, 1.05, 0);   // v2 랜턴 아래 붉은 벨벳 리본
          fx.hl1.lo = fx.hl1.lo || new VB(); fx.hl1.lo.box(lx - 0.04, ly + 0.03, lz - 0.04, lx + 0.04, ly + 0.18, lz + 0.04, 0xffd890); }
        // 요정 전구: 윗테 바로 아래 (전선은 짙은 초록 · 전구 사이로 처짐) — hl3 · hl4 번갈아
        { const wire = [], cols = [0xff4a4a, 0x6aff8a, 0xffd86a, 0x6ab4ff];
          for (let k = 0; k <= 12; k++) { const z = -1.92 + k * 0.24, top = outPt(s, z, 0.965, 0.012); wire.push(top.p); if (k < 12) { const zm = z + 0.12, m = outPt(s, zm, 0.9, 0.012); wire.push(m.p); }
            oct(fx[(k + (s > 0 ? 0 : 1)) % 2 ? 'hl3' : 'hl4'], top.p[0] + s * 0.012, top.p[1] - 0.03, top.p[2], 0.02, 0.032, 0.02, cols[(k + (s > 0 ? 0 : 2)) % 4]); }
          sweep(mt, wire, 0.004, 0x173a1c, 3); }
      }
      // ---- 의자 둘: 벨벳 쿠션 (위 0.9) · 기운 등받이 · 단추 누빔 · 금 테 / 의자 앞 아래 빛 ----
      const backrest = (vb, z0, y0, y1, tilt, w) => xf(vb, mtx(0, y0, z0, -Math.PI / 2 - tilt, 0, 0), (t) => loftZ(t, [[0, 0, w - 0.02, 0.05, 0.05, 3], [0.04, 0, w, 0.06, 0.06, 4], [(y1 - y0) * 0.55, 0, w, 0.075, 0.06, 4.5], [y1 - y0 - 0.05, 0, w, 0.07, 0.06, 4], [y1 - y0, 0, w - 0.03, 0.04, 0.04, 3]], (p) => mixC(VEL, VEL2, 0.4 * sstep(0.05, 0.08, -p[1])), 14));
      for (const [zf, zb, y1, tilt] of [[0.3, -0.27, 1.38, 0.14], [-0.66, -1.22, 1.42, 0.16]]) {
        loftZ(mt, [[zf + 0.01, 0.7, 0.57, 0.13, 0.27, 3], [zf - 0.02, 0.725, 0.61, 0.175, 0.3, 4], [(zf + zb) / 2, 0.73, 0.62, 0.17, 0.3, 4.5], [zb + 0.03, 0.725, 0.61, 0.17, 0.3, 4], [zb, 0.71, 0.58, 0.12, 0.28, 3]], (p) => mixC(VEL, 0x5a0c18, 0.5 * sstep(0.86, 0.9, p[1]) * (0.5 + 0.5 * Math.cos(p[0] * 9))), 16);
        sweep(ch, [[-0.6, 0.875, zf - 0.005], [0, 0.885, zf + 0.002], [0.6, 0.875, zf - 0.005]], 0.011, GD, 4);
        const zB = zb - 0.02; backrest(mt, zB, 0.86, y1, tilt, 0.62);
        const dz = Math.sin(tilt) * (y1 - 0.86), zt = zB - dz;
        sweep(ch, [[-0.6, y1 + 0.005, zt], [0, y1 + 0.02, zt - 0.005], [0.6, y1 + 0.005, zt]], 0.014, GD, 5);
        for (let r = 0; r < 3; r++) for (let c = -2; c <= 2; c++) { if (r === 1 && c === 2) continue; const x = (c + (r === 1 ? 0.5 : 0)) * 0.22, y = 0.98 + r * 0.14, z = zB - Math.sin(tilt) * (y - 0.86) + 0.072; oct(mt, x, y, z, 0.016, 0.016, 0.009, BTN); }
        for (const x of [-0.36, 0.36]) fx.amb.box(x - 0.16, 0.452, zf + 0.012, x + 0.16, 0.47, zf + 0.03, 0xffd8a0);
        L.mt.box(-0.6, 0.45, zb, 0.6, 0.9, zf, VEL); L.mt.box(-0.6, 0.86, zb - 0.12, 0.6, y1, zb, VEL);
      }
      // ---- 뒤 갑판 · 선물 자루 · 선물 · 금별 ----
      mt.box(-0.53, 0.44, -2.02, 0.53, 0.66, -1.42, WOOD);
      { const SK = [[0.66, 0.3, 0.2], [0.76, 0.41, 0.25], [0.92, 0.46, 0.28], [1.1, 0.44, 0.27], [1.25, 0.37, 0.22], [1.34, 0.32, 0.195], [1.41, 0.355, 0.225], [1.44, 0.37, 0.235]];
        const ax = SK.map(([y], i) => [0.04 - 0.02 * i / 7, y, -1.74 - 0.02 * i / 7]), VG = 0x1d5a32, VD = 0x0b2e17;
        const R = tubeS(mt, ax, SK.map(([, w, d]) => [w, d, d, 2.4]), (p, i, j, a) => mixC(VG, VD, 0.55 * (0.5 + 0.5 * Math.sin(a * 5 + i * 0.5)) * Math.sin(Math.PI * Math.min(i, 6) / 6.5)), 16, [0, 0, 1], 1, (i, j) => (i > 0 && i < 6 ? 0.055 * Math.sin(j * 1.9 + i * 2.3) : 0));
        const top = R[R.length - 1], mid = R[5]; fan(mt, top.map((p) => [p[0] * 0.96 + ax[7][0] * 0.04, p[1] - 0.02, p[2] * 0.96 + ax[7][2] * 0.04]), 0x07160b, [0, 1, 0]);
        sweep(mt, top.concat([top[0]]).map((p) => [p[0], p[1] + 0.005, p[2]]), 0.036, 0xf1ebde, 5);   // 크림 털 테
        sweep(ch, mid.concat([mid[0]]).map((p) => add(p, mul(nrm([p[0] - ax[5][0], 0, p[2] - ax[5][2]]), 0.008))), 0.011, GD, 4);   // 허리 금 끈
        for (const x of [0.1, 0.17]) { const p = mid[0]; sweep(ch, [[p[0] + 0.01, p[1], p[2] + x - 0.13], [p[0] + 0.03, p[1] - 0.14, p[2] + x - 0.11]], 0.007, GD, 3); orb(ch, p[0] + 0.03, p[1] - 0.16, p[2] + x - 0.11, 0.02, GD, 6, 4); }
        ball(L.mt, 0.04, 1.06, -1.74, 0.45, 0.4, 0.27, VG, 6); }
      for (const [x, y, z, w, h, d, c, ry] of [[-0.25, 1.55, -1.68, 0.17, 0.17, 0.17, 0x1f6e36, 0.3], [0.23, 1.57, -1.7, 0.15, 0.2, 0.15, 0x2a5ac8, -0.25], [0.02, 1.68, -1.8, 0.13, 0.13, 0.13, 0xd8c050, 0.6], [0.4, 0.78, -1.6, 0.2, 0.22, 0.2, 0xb01a2a, 0.15], [-0.38, 0.76, -1.88, 0.18, 0.18, 0.18, 0xe8e4dc, -0.4]]) {
        mt.add(new THREE.BoxGeometry(w, h, d), mtx(x, y, z, 0.12, ry, 0), c);
        const rb = new THREE.BoxGeometry(w + 0.006, h + 0.006, 0.028), rb2 = new THREE.BoxGeometry(0.028, h + 0.006, d + 0.006); ch.add(rb, mtx(x, y, z, 0.12, ry, 0), c === 0xd8c050 ? 0xb01a2a : GD); ch.add(rb2, mtx(x, y, z, 0.12, ry, 0), c === 0xd8c050 ? 0xb01a2a : GD);
        if (y > 1) { const M = mtx(x, y, z, 0.12, ry, 0), k = w / 0.17, rc = c === 0xd8c050 ? 0xb01a2a : GD; for (const sd of [1, -1]) ch.add(new THREE.TorusGeometry(0.03 * k, 0.009 * k, 3, 6), M.clone().multiply(mtx(sd * 0.03 * k, h / 2 + 0.022 * k, 0, 0, Math.PI / 2, sd * 0.55)), rc); ch.add(new THREE.IcosahedronGeometry(0.016 * k, 0), M.clone().multiply(mtx(0, h / 2 + 0.012 * k, 0)), rc); }   // v2 나비 매듭
      }
      { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.072 : 0.17; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath();
        bow(mt, 0, T0.yt - 0.15, -2.075, 2.0, Math.PI);   // v2 뒤판 붉은 벨벳 리본
        const sy = T0.yt + 0.25, eg = new THREE.ExtrudeGeometry(st, { depth: 0.024, bevelEnabled: false }); ch.add(eg, mtx(0, sy, -2.045, 0, Math.PI, 0), GD); L.ch.add(new THREE.ShapeGeometry(st), mtx(0, sy, -2.07, 0, Math.PI, 0), GD);
        const s2 = new THREE.ShapeGeometry(st); s2.scale(0.62, 0.62, 1); fx.emb.add(s2, mtx(0, sy, -2.0715, 0, Math.PI, 0), 0xfff0c0);
        void 0; }
      // ---- 뱃머리 화환 (초록 고리 · 빨간 열매 · 리본) ----
      { const wc = [0, 0.84, 1.035], wn = nrm([0, -0.25, 1]), up = nrm(cross(cross(wn, [0, 1, 0]), wn));
        mt.add(new THREE.TorusGeometry(0.12, 0.04, 6, 14), mtx(wc[0], wc[1], wc[2], -0.25, 0, 0), 0x1f4a26);
        for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + 0.3, r = 0.12 + (k % 2 ? 0.02 : -0.015); orb(mt, wc[0] + Math.cos(a) * r, wc[1] + Math.sin(a) * r * Math.cos(0.25), wc[2] + 0.045 + Math.sin(a) * r * Math.sin(0.25) * 0.2, 0.019, 0xc01020, 4, 3); }
        for (const s of [1, -1]) { mt.add(new THREE.ConeGeometry(0.045, 0.09, 4), mtx(wc[0] + s * 0.05, wc[1] - 0.12, wc[2] + 0.04, 0, 0, s * (Math.PI / 2 + 0.25)), 0xb01020); }
        orb(mt, wc[0], wc[1] - 0.12, wc[2] + 0.05, 0.024, 0xb01020, 5, 3); void up;
        L.mt.add(new THREE.TorusGeometry(0.12, 0.04, 3, 8), mtx(wc[0], wc[1], wc[2], -0.25, 0, 0), 0x1f4a26); }
      // ---- 고삐 손잡이: WHEEL.uaz 고리의 두 손 자리를 잇는 가죽 막대 (금 끝마개) · 대시에서 휘어 나온 금 팔 ----
      const [hcx, hcy, hcz, hth, hrr] = WHEEL.uaz, ha = 0.55, hy = hcy + Math.sin(ha) * hrr * Math.cos(hth), hz = hcz + Math.sin(ha) * hrr * Math.sin(hth), hx0 = hcx - Math.cos(ha) * hrr - 0.06, hx1 = hcx + Math.cos(ha) * hrr + 0.06;
      sweep(mt, [[hx0, hy, hz], [hx1, hy, hz]], 0.017, 0x3a1a10, 8);
      for (let k = 0; k < 5; k++) { const x = hx0 + 0.05 + k * (hx1 - hx0 - 0.1) / 4; ring3(mt, 0.018, 0.0035, mtx(x, hy, hz, 0, Math.PI / 2, 0), 0x241008); }
      for (const x of [hx0, hx1]) orb(ch, x, hy, hz, 0.025, GD, 6, 4);
      sweep(ch, smooth([[hcx, 1.2, 0.99], [hcx, 1.33, 0.88], [hcx, 1.41, 0.72], [hcx, 1.4, 0.57], [hcx, hy + 0.005, hz + 0.02]], 3), 0.014, GD, 5);
      L.mt.box(hx0, hy - 0.015, hz - 0.015, hx1, hy + 0.015, hz + 0.015, 0x3a1a10);
      // ================= 루돌프 =================
      body(mt, false); body(L.mt, true);
      // 꼬리 (위 갈색 · 아래 흰)
      tubeS(mt, [[0, 1.02, 1.3], [0, 1.01, 1.255], [0, 0.95, 1.225], [0, 0.89, 1.225]], [[0.045, 0.035, 0.035], [0.05, 0.04, 0.04], [0.04, 0.03, 0.035], [0.012, 0.01, 0.01]], (p, i, j, a) => mixC(WHITE, DARK, 0.7 * sstep(-0.2, 0.6, Math.sin(a + Math.PI / 2))), 8, [0, 0, -1], 2);
      // 배띠 (붉은 가죽 · 금 버클 · 방울) · 등 패드 · 고삐 고리(금) · 끌채 고리
      const girth = (z, off, seg) => { const t = BT(z), b = BB(z), cy = b + (t - b) * 0.54; return MK.sring(z, cy, BW(z) + off, t - cy + off, cy - b + off, 2.3, seg); };
      { const A = girth(2.17, 0.011, 18), B = girth(2.25, 0.011, 18), A2 = girth(2.17, 0.004, 18), B2 = girth(2.25, 0.004, 18); surf(mt, [A, B], LEA, true); surf(mt, [A2, A], LEA, true); surf(mt, [B, B2], LEA, true); }
      // v2 등 덮개: 짙은 초록 벨벳 (등을 덮고 옆구리로 늘어짐) · 앞뒤 · 아래 금 테 · 아래 모서리 금 술 · 옆 가운데 금방울
      { const zs = [1.8, 1.87, 1.95, 2.03, 2.09, 2.14], NA = 14, A0 = -0.7, A1 = Math.PI + 0.7, e = 2 / 2.3;
        const rows = zs.map((z) => { const t = BT(z), b = BB(z), cy = b + (t - b) * 0.54, hw = BW(z) + 0.016, hu = t - cy + 0.016, hd = cy - b + 0.016, o = []; for (let j = 0; j <= NA; j++) { const a = A0 + (A1 - A0) * j / NA, c = Math.cos(a), sn = Math.sin(a); o.push([hw * Math.sign(c) * Math.pow(Math.abs(c), e) * (sn < 0 ? 1.04 : 1), cy + (sn >= 0 ? hu : hd) * Math.sign(sn) * Math.pow(Math.abs(sn), e), z]); } return o; });
        surf(mt, rows, (p) => mixC(0x1d5a32, 0x0f3a20, 0.4 + 0.4 * Math.sin(p[2] * 40)), false, (p) => [p[0], p[1] - 0.9, 0]);
        sweep(ch, rows[0], 0.01, GD, 3); sweep(ch, rows[rows.length - 1], 0.01, GD, 3);
        for (const j of [0, NA]) { sweep(ch, rows.map((r) => r[j]), 0.011, GD, 3); for (const r of [rows[0], rows[rows.length - 1]]) { orb(ch, r[j][0] * 1.02, r[j][1] - 0.03, r[j][2], 0.016, GD, 5, 3); ch.add(new THREE.ConeGeometry(0.016, 0.05, 5), mtx(r[j][0] * 1.02, r[j][1] - 0.065, r[j][2]), GD); }
          const m = rows[2][j]; orb(ch, m[0] * 1.06, m[1] - 0.03, (rows[2][j][2] + rows[3][j][2]) / 2, 0.026, GD, 7, 4); }
        L.mt.box(-0.27, 0.92, 1.8, 0.27, 1.17, 2.14, 0x1d5a32); }
      for (const s of [1, -1]) {
        ring3(ch, 0.03, 0.007, mtx(s * 0.07, 1.205, 2.2, 0, Math.PI / 2, 0), GD);
        for (let k = 0; k < 4; k++) { const y = 0.98 - k * 0.1, x = s * (BW(2.21) + 0.03) * (1 - 0.18 * k * k / 9); orb(ch, x, y, 2.21, 0.024, GD, 6, 4); }
        ring3(ch, 0.03, 0.008, mtx(s * 0.255, 0.78, 2.21, 0, Math.PI / 2, 0), GD);
        // 끌채 (나무 · 금 끝마개): 썰매 뱃머리 → 루돌프 옆구리
        const sh = smooth([[s * 0.42, 0.6, 0.9], [s * 0.37, 0.7, 1.45], [s * 0.325, 0.8, 1.95], [s * 0.31, 0.84, 2.25], [s * 0.325, 0.85, 2.45]], 2);
        sweep(mt, sh, 0.022, WOOD, 6); sweep(L.mt, [sh[0], sh[sh.length - 1]], 0.022, WOOD, 4);
        orb(ch, s * 0.327, 0.852, 2.47, 0.03, GD, 6, 4); ch.add(new THREE.CylinderGeometry(0.027, 0.027, 0.04, 6), mtx(s * 0.42, 0.6, 0.92, Math.PI / 2 - 0.2, 0, 0), GD);
        ring3(mt, 0.035, 0.012, mtx(s * 0.31, 0.84, 2.2, Math.PI / 2, 0, 0), LEA);
        sweep(mt, [[s * 0.255, 0.76, 2.21], [s * 0.29, 0.8, 2.205], [s * 0.31, 0.83, 2.2]], 0.01, LEA, 3);
      }
      // ---- 다리 (mov: 윗다리 · 정강이) ----
      const mov = {}, KN = {};
      for (const [id, s, front] of [['FL', 1, 1], ['FR', -1, 1], ['BL', 1, 0], ['BR', -1, 0]]) {
        const x = s * (front ? 0.13 : 0.14), z0 = front ? 2.4 : 1.52, UP = front ? LF_UP : LH_UP, LO = front ? LF_LO : LH_LO, pv = [x, front ? 0.9 : 0.95, front ? 2.4 : 1.62], kn = [x, LO[0][0], z0 + LO[0][1]];
        const up = { pivot: pv, matte: new VB() }, sh = { pivot: kn, matte: new VB() };
        legLoft(up.matte, x, z0, UP, 10, pv, false); legLoft(sh.matte, x, z0, LO, 10, kn, true);
        up.matte.lo = new VB(); legLoft(up.matte.lo, x, z0, pick(UP, [0, 2, 4, 6]), 5, pv, false);
        sh.matte.lo = new VB(); legLoft(sh.matte.lo, x, z0, pick(LO, [0, 2, 4, 7, 9]), 5, kn, true);
        mov['leg' + id] = up; mov['shin' + id] = sh; KN[id] = sub(kn, pv);
      }
      // ---- 목 · 머리 · 뿔 · 목줄 (mov head: 목줄 가운데 축) ----
      const HP = [0, 1.12, 2.62], head = { pivot: HP, matte: new VB(), chrome: new VB(), fx: { hl0: new VB() } }, H = head;
      H.matte.lo = new VB(); H.fx.hl0.lo = new VB();
      const NPk = [[0, 0.97, 2.42], [0, 1.07, 2.56], [0, 1.17, 2.68], [0, 1.27, 2.79], [0, 1.35, 2.87]], NSk = [[0.16, 0.16, 0.2, 2.3], [0.14, 0.145, 0.205, 2.3], [0.118, 0.12, 0.18, 2.3], [0.092, 0.092, 0.125, 2.3], [0.076, 0.074, 0.085, 2.3]];
      const NP = smooth(NPk, 3), NS = smoothS(NSk, 3);
      const neckCol = (p, i, j, a) => { const s = Math.sin(a), t = i / (NP.length - 1); let c = mixC(COAT, CREAM, sstep(0.25, -0.35, s)); c = mixC(c, DARK, 0.5 * sstep(0.55, 0.95, s) * sstep(0.6, 0.1, t)); c = mixC(c, LITE, 0.4 * sstep(0.5, 1.0, t) * sstep(-0.2, 0.4, s)); return shade(c, fur(p)); };
      tubeS(H.matte, NP, NS, neckCol, 14, [0, 1, 0], 0, (i, j, s) => (s < -0.3 ? 0.07 * Math.sin(j * 2.7 + i * 1.3) * sstep(-0.3, -0.8, s) * Math.sin(Math.PI * i / (NP.length - 1)) : 0));
      tubeS(H.matte.lo, NPk, NSk, neckCol, 7);
      // 머리: 정수리 → 코끝 (아래로 23°) · 넓고 뭉툭한 주둥이
      const HJ = [0, 1.4, 2.87], HTp = [0, 1.215, 3.2], hp = (t) => add(HJ, mul(sub(HTp, HJ), t));
      const HSk = [[0, 0.07, 0.065, 0.075, 2.2], [0.12, 0.088, 0.078, 0.092, 2.3], [0.27, 0.085, 0.074, 0.086, 2.4], [0.45, 0.07, 0.062, 0.07, 2.4], [0.62, 0.06, 0.056, 0.062, 2.4], [0.78, 0.059, 0.055, 0.06, 2.3], [0.9, 0.055, 0.049, 0.052, 2.2], [0.97, 0.042, 0.036, 0.04, 2.0], [1.0, 0.014, 0.014, 0.014, 2.0]];
      const headCol = (p, i, j, a) => { const s = Math.sin(a), t = HSk[Math.min(i, HSk.length - 1)][0]; let c = mixC(COAT, 0x52422f, sstep(0.3, 0.95, s) * sstep(0.85, 0.3, t)); c = mixC(c, 0x857764, sstep(-0.3, -0.85, s)); c = mixC(c, 0x3e3226, sstep(0.55, 0.8, t) * sstep(-0.2, 0.5, s)); c = mixC(c, 0xa89e8e, sstep(0.88, 0.96, t) * sstep(-0.1, -0.6, s)); return shade(c, fur(p)); };
      tubeS(H.matte, HSk.map((k) => hp(k[0])), HSk.map((k) => k.slice(1)), headCol, 14, [0, 1, 0]);
      tubeS(H.matte.lo, [0, 0.27, 0.62, 0.9, 1.0].map(hp), [HSk[0], HSk[2], HSk[4], HSk[6], HSk[8]].map((k) => k.slice(1)), headCol, 7);
      ball(H.fx.hl0, HTp[0], HTp[1], HTp[2] + 0.01, 0.05, 0.047, 0.047, 0xff2a2a, 12); orb(H.fx.hl0.lo, HTp[0], HTp[1], HTp[2] + 0.008, 0.046, 0xff2a2a, 6, 4);
      for (const s of [1, -1]) {
        const e = hp(0.3); orb(H.chrome, s * 0.08, e[1] + 0.022, e[2], 0.017, 0x0a0806, 8, 5);
        // 귀 (짧고 둥근 잎 — 옆으로)
        tubeS(H.matte, [[s * 0.055, 1.455, 2.9], [s * 0.1, 1.475, 2.885], [s * 0.145, 1.485, 2.87], [s * 0.175, 1.49, 2.86]], [[0.012, 0.025, 0.025], [0.012, 0.036, 0.036], [0.009, 0.03, 0.03], [0.004, 0.008, 0.008]], (p, i, j, a) => (Math.cos(a) * s > 0.3 ? 0xb8a890 : COAT), 8, [0, 1, 0], 0);
        // 뿔: 큰 줄기 (뒤로 · 위로 · 끝은 앞으로) + 이마 앞 가지 · 중간 가지 · 뒤 가지 · 손바닥 끝 가지 둘
        const AO = (pts) => pts.map(([x, y, z]) => [x, y - 0.09, z + 0.04]), beam = AO([[s * 0.045, 1.555, 2.87], [s * 0.1, 1.66, 2.83], [s * 0.16, 1.8, 2.77], [s * 0.21, 1.95, 2.725], [s * 0.25, 2.08, 2.73], [s * 0.27, 2.19, 2.79], [s * 0.26, 2.27, 2.88], [s * 0.22, 2.31, 2.96]]);
        const aCol = (t) => mixC(ANT, ANT2, sstep(0.55, 1.0, t)), tine = (pts, r0) => sweep(H.matte, smooth(AO(pts), 2), (t) => r0 * (1 - 0.7 * t), aCol, 4);
        sweep(H.matte, smooth(beam, 2), (t) => 0.027 * (1 - 0.62 * t), (t) => mixC(ANT, ANT2, sstep(0.75, 1.0, t)), 5);
        tine([[s * 0.07, 1.62, 2.85], [s * 0.085, 1.7, 2.93], [s * 0.065, 1.725, 3.01], [s * 0.035, 1.69, 3.07]], s > 0 ? 0.016 : 0.012);
        tine([[s * 0.135, 1.75, 2.79], [s * 0.17, 1.82, 2.89], [s * 0.18, 1.845, 2.98]], 0.012);
        tine([[s * 0.215, 1.97, 2.722], [s * 0.27, 2.02, 2.63], [s * 0.3, 2.075, 2.58]], 0.011);
        tine([[s * 0.257, 2.12, 2.74], [s * 0.33, 2.2, 2.72], [s * 0.37, 2.27, 2.74]], 0.01);
        tine([[s * 0.268, 2.22, 2.82], [s * 0.34, 2.3, 2.86], [s * 0.36, 2.37, 2.9]], 0.009);
        sweep(H.matte.lo, [beam[0], beam[3], beam[5], beam[7]], 0.02, ANT, 3); sweep(H.matte.lo, AO([[s * 0.07, 1.62, 2.85], [s * 0.06, 1.72, 3.0]]), 0.012, ANT, 3);
        // 굴레: 코끈 · 정수리끈 · 뺨끈 (붉은 가죽) · 재갈 고리(금)
        const bit = add(hp(0.86), [s * 0.057, -0.032, 0]);
        sweep(H.matte, [add(hp(0.1), [s * 0.03, 0.078, 0.0]), add(hp(0.12), [s * 0.087, 0.02, 0]), add(hp(0.45), [s * 0.074, -0.015, 0]), add(hp(0.74), [s * 0.064, -0.004, 0])], 0.008, LEA, 4);
        ring3(H.chrome, 0.016, 0.004, mtx(bit[0], bit[1], bit[2], 0, Math.PI / 2, 0), GD);
        // 고삐 (머리 쪽): 재갈 → 목줄 고리
        const ring = [s * 0.13, 1.2, 2.62]; sweep(H.matte, [bit, add(mul(add(bit, ring), 0.5), [s * 0.03, -0.05, 0]), ring], 0.006, LEA, 3);
        ring3(H.chrome, 0.022, 0.006, mtx(ring[0], ring[1], ring[2], 0, Math.PI / 2, 0), GD);
      }
      { const ring = (t, off, seg) => { const c = hp(t), k = HSk.find((q) => q[0] >= t) || HSk[3], pts = []; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; pts.push(add(c, [Math.cos(a) * (k[1] + off), Math.sin(a) * (k[2] + off), 0])); } return pts; };
        sweep(H.matte, ring(0.72, 0.008, 14), 0.008, LEA, 4); }
      // 목줄 (목에 수직 · 붉은 가죽 고리) + 금방울
      { const c = HP, T = nrm(sub(NPk[2], NPk[1])), U = nrm(sub([0, 1, 0], mul(T, dot([0, 1, 0], T)))), X = cross(U, T), pts = [], bells = [];
        for (let k = 0; k <= 24; k++) { const a = k / 24 * TAU, s = Math.sin(a), r = s >= 0 ? 0.16 : 0.215; pts.push(add(c, add(mul(X, Math.cos(a) * 0.162), mul(U, s * r)))); if (k % 2 === 0 && s < -0.2 && k < 24) bells.push(add(c, add(mul(X, Math.cos(a) * 0.2), add(mul(U, s * (r + 0.045)), mul(T, 0.01))))); }
        sweep(H.matte, pts, 0.03, LEA, 6); sweep(H.matte.lo, pts.filter((_, k) => k % 4 === 0).concat([pts[0]]), 0.034, LEA, 4);
        for (const b of bells) orb(H.chrome, b[0], b[1], b[2], 0.03, GD, 7, 4);
        orb(H.chrome, ...add(c, mul(U, 0.2)), 0.026, GD, 6, 4); }
      shift(H.matte, HP); shift(H.chrome, HP); shift(H.fx.hl0, HP);
      mov.head = head;
      // ---- 고삐 (몸 쪽 · 움직이지 않음): 목줄 고리 → 등 패드 고리 → 운전석 손잡이 두 끝 ----
      for (const s of [1, -1]) { const hx = s > 0 ? hx1 : hx0; sweep(mt, [[s * 0.13, 1.2, 2.62], [s * 0.075, 1.225, 2.22], [s * 0.07, 1.215, 2.18], [(s * 0.07 + hx) / 2, 1.26, 1.3], [hx, hy + 0.01, hz + 0.02]], 0.0065, LEA, 3); }
      // ---- 거리 단계 · 묶음 ----
      gl.lo = L.gl; mt.lo = L.mt; ch.lo = L.ch;
      fx.hl3.lo = false; fx.hl4.lo = false; fx.amb.lo = false; H.chrome.lo = false;
      { const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.045 : 0.105; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); fx.emb.lo = new VB(); fx.emb.lo.add(new THREE.ShapeGeometry(st), mtx(0, T0.yt + 0.25, -2.072, 0, Math.PI, 0), 0xfff0c0); }
      const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); eg.setAttribute('normal', new THREE.Float32BufferAttribute([], 3)); eg.setAttribute('color', new THREE.Float32BufferAttribute([], 3)); eg.boundingSphere = new THREE.Sphere(new V3(), 0.05);
      // 다리 접기: 윗다리 각(08_vehicle_eps.js 가 줌)으로 무릎 자리를 옮기고, 앞으로 드는 동안 앞다리는 뒤로 · 뒷다리는 앞으로 접음
      const LEGS = [['legFL', 'shinFL', KN.FL, 1, 0], ['legFR', 'shinFR', KN.FR, 1, Math.PI], ['legBL', 'shinBL', KN.BL, 0, Math.PI], ['legBR', 'shinBR', KN.BR, 0, 0]];
      const anim = (P, C) => {
        const M = P.mov; if (!M || !M.shinFL) return; const Lc = C && C.L, a = (Lc && Lc.gal) || 0, ph = (Lc && Lc.gph) || 0;
        for (const [u, sn, k0, front, off] of LEGS) { const U = M[u], S = M[sn]; if (!U || !S) continue; const r = U.rotation.x, c = Math.cos(r), s = Math.sin(r), p0 = U.userData.p0;
          S.position.set(p0[0] + k0[0], p0[1] + k0[1] * c - k0[2] * s, p0[2] + k0[1] * s + k0[2] * c);
          const bend = Math.max(0, -Math.cos(ph + off)) * 0.95 * a; S.rotation.x = r + (front ? bend : -0.8 * bend); }
      };
      return { gloss: gl, matte: mt, chrome: ch, fx, mov, wheel: eg, wheels: [[0.5, 0.44, 0.6, 1], [-0.5, 0.44, 0.6, 1], [0.5, 0.44, -1.2, 0], [-0.5, 0.44, -1.2, 0]], wr: 0.03,
        efx: { kind: 'sleigh', screens: [], under: { w: 1.7, l: 3.4, z: -0.5 }, beams: [], trail: { y: 0.08, z0: -1.9, z1: 0.9, x: 0.66 }, anim } };
    }
    return { build };
  })();
  VehModels.register('uaz_sleigh', () => Sleigh.build());
})();
