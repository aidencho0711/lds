// ============================================================
// 05_models_veh_sedan.js — 기본 세단 새 모델 (초대규모 2부) · SedanKit
//  · 요즘 중형 4도어 패밀리 세단 (가상의 디자인): 매끈한 로프트 차체 · 또렷한 어깨선과 문 손잡이 높이의 캐릭터 라인 · 짧은 오버행
//    패스트백처럼 누운 C 필러와 여섯 번째 창(쿼터 유리) · 짧은 트렁크 끝의 덕테일 · 깊은 메탈릭 레드
//  · 차체 = 길이 방향 '줄'(바닥 · 로커 · 아치 · 옆 · 캐릭터 라인 · 어깨 · 윗면)로 지은 단면 로프트 — 꺾이는 줄은 법선을 나눠 선이 또렷하다
//    바퀴 아치: 아치 안의 단면은 아치 높이에서 잘라 우물(안벽 · 라이너)로 → 아치 테두리가 계단 없이 둥글고 안쪽이 어둡다
//  · 그린하우스도 줄 로프트: 벨트 몰딩 · 옆 유리 · 검은 창틀 · 지붕 레일(A·C 필러) · 지붕 / 앞뒤 유리 (B 필러 · 쿼터 칸막이 · 유리 가장자리 검은 띠)
//  · 앞뒤 등화 · 그릴 · 범퍼 장식은 앞뒤 면을 감싸는 둘레 좌표(가운데에서 잰 둘레 거리 s, 높이 y)로 차체 면에 붙인다 (wrap)
//  · 실내(유리 너머로 보임): 대시보드(계기판 후드 · 가운데 화면 · 송풍구) · 센터 콘솔과 변속 레버 · 앞좌석 둘 · 뒷좌석 · 헤드레스트 · 도어 트림 · 핸들
//  · 좌석 · 바퀴 축 [±0.79, 0.33, ±1.33] · wr 0.33 · 충돌 상자 · 핸들 고리(04_motion.js WHEEL.sedan)는 그대로 (겉모습만)
//  · 재질 5개(도장 · 무광 · 유리 · 전조등 · 후미등) + 바퀴 4 × (타이어 · 알로이 휠) = 그리기 13
//  · 거리 단계(LOD): 같은 로프트를 성기게 + 실내 대신 벨트 높이 덮개 · 바퀴는 원기둥 (멀리서 삼각형 2천 아래)
//  · 실제 자동차 회사의 이름 · 로고 · 모양은 쓰지 않는다 (배지는 게임의 물방울, 글자는 LDR)
// ============================================================
const SedanKit = (() => {
  const { VB, mtx, tube } = VehModels.kit;
  const _c = new THREE.Color();
  // ---------- 점 계산 ([x, y, z] 배열) ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  // 삼각형: want(바깥 방향)에 맞게 감는 방향을 고름 · 넓이 0 은 버림
  function tri(vb, a, b, c, col, want, na, nb, nc) {
    let n = cross(sub(b, a), sub(c, a)); const L = len(n); if (L < 1e-9) return; n = mul(n, 1 / L);
    if (want && dot(n, want) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; n = mul(n, -1); }
    put(vb, a, na || n, col); put(vb, b, nb || n, col); put(vb, c, nc || n, col);
  }
  const quad = (vb, a, b, c, d, col, want, na, nb, nc, nd) => { tri(vb, a, b, c, col, want, na, nb, nc); tri(vb, a, c, d, col, want, na, nc, nd); };
  // 단조 3차 보간 (넘침 없이 부드럽게): 키 [[z, 값], …] → f(z)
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
  // ---------- 격자 → 삼각형 ----------
  //  P[i][j] = [x, y, z] (i: 길이 방향 단면, j: 단면 둘레) · ring: j 가 닫힌 고리 · cell(i, j) → [VB, 색, 평면?] 또는 null(건너뜀)
  //  sharp[j]: 이 줄에서 면이 꺾임 → 위·아래 칸이 법선을 따로 (선이 또렷) · want(i, j): 바깥 방향을 정할 기준점 하나의 바깥 벡터
  function emit(P, ring, cell, sharp, ref) {
    const nu = P.length, nv = P[0].length, far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 1e-5;
    const nb = (i, j, d) => { const row = P[i], p = row[j]; for (let k = 1; k <= 5; k++) { let jj = j + d * k; if (ring) jj = (jj + nv) % nv; else if (jj < 0 || jj >= nv) break; if (far(row[jj], p)) return row[jj]; } return p; };
    const nu2 = (i, j, d) => { const p = P[i][j]; for (let k = 1; k <= 3; k++) { const ii = i + d * k; if (ii < 0 || ii >= nu) break; if (far(P[ii][j], p)) return P[ii][j]; } return p; };
    const raw = (i, j, mode) => cross(sub(nu2(i, j, 1), nu2(i, j, -1)), sub(mode >= 0 ? nb(i, j, 1) : P[i][j], mode <= 0 ? nb(i, j, -1) : P[i][j]));
    // 바깥 부호: 기준점의 법선이 ref 바깥 벡터 쪽이면 +1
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
  // x 축 회전체: prof [[x, r], …] · seg 둘레 조각 · col(k) 띠 색 · want: 가운데 줄의 (0, r, 0) 점에서 바깥 방향 (기본 = 축에서 멀어지는 쪽)
  function latheX(vb, prof, seg, col, want = [0, 1, 0]) {
    const P = prof.map(([x, r]) => { const row = []; for (let k = 0; k < seg; k++) { const a = k / seg * TAU; row.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return row; });
    const C = typeof col === 'function' ? col : () => col, im = prof.length >> 1;
    emit(P, true, (i) => [vb, C(i)], [], [im, 0, want]);
  }

  // ============================================================
  // 차체 모양: 길이(z) 방향 키 — 반폭 hw · 바닥 y0 · 캐릭터 라인 yk · 어깨(벨트·보닛 가장자리) yS · 윗면 가운데 yT · 어깨 안쪽 들임 sh · 로커 말림 tu
  // ============================================================
  const WX = 0.79, WY = 0.33, AR = 0.405, WZ = [1.33, -1.33], INXF = 0.6, INXR = 0.63;
  const BODY = {
    hw: [[-2.3, 0.5], [-2.295, 0.6], [-2.283, 0.69], [-2.265, 0.76], [-2.24, 0.81], [-2.2, 0.845], [-2.1, 0.874], [-1.9, 0.893], [-1.33, 0.9], [-0.75, 0.887], [0, 0.879], [0.75, 0.886], [1.33, 0.9], [1.8, 0.894], [1.95, 0.884], [2.06, 0.86], [2.15, 0.82], [2.21, 0.76], [2.25, 0.68], [2.275, 0.58], [2.29, 0.46], [2.3, 0.3]],
    y0: [[-2.3, 0.36], [-2.27, 0.3], [-2.2, 0.27], [-1.9, 0.25], [1.9, 0.24], [2.18, 0.245], [2.26, 0.28], [2.3, 0.34]],
    yk: [[-2.3, 0.84], [-1.33, 0.84], [0, 0.815], [1.33, 0.79], [2.0, 0.77], [2.3, 0.72]],
    yS: [[-2.3, 0.955], [-2.27, 0.99], [-2.2, 1.005], [-1.82, 1.0], [-1.2, 0.98], [0, 0.958], [1.06, 0.938], [1.5, 0.91], [1.9, 0.872], [2.1, 0.838], [2.22, 0.8], [2.3, 0.735]],
    yT: [[-2.3, 0.965], [-2.27, 1.02], [-2.2, 1.03], [-1.82, 1.005], [-1.2, 0.98], [0, 0.958], [1.06, 0.942], [1.5, 0.925], [1.9, 0.888], [2.1, 0.855], [2.22, 0.815], [2.3, 0.745]],
    sh: [[-2.3, 0.03], [-2.2, 0.05], [-1.9, 0.068], [-1.4, 0.074], [-0.8, 0.094], [1.0, 0.095], [1.25, 0.072], [2.1, 0.055], [2.3, 0.03]],
    tu: [[-2.3, 0.03], [-2.1, 0.045], [2.1, 0.045], [2.3, 0.035]],
  };
  const F = {}; for (const k in BODY) F[k] = mono(BODY[k]);
  const archAt = (z) => { for (const zc of WZ) { const d = Math.abs(z - zc); if (d < AR) return { y: WY + Math.sqrt(AR * AR - d * d), inx: zc > 0 ? INXF : INXR }; } return null; };
  // 반 단면 (+x 쪽, 바닥 가운데 → 윗면 가운데): { P: [[x, y]…], K: 줄 종류 } — u 바닥 · w 우물 · r 로커 · l 아치 테 · s 옆 · k 캐릭터 라인 · h 어깨 · t 윗면 · c 가운데
  function half(z, lo, noArch) {
    const w = F.hw(z), b = F.y0(z), S = F.yS(z), T = F.yT(z), s = F.sh(z), t = F.tu(z), k = clamp(F.yk(z), b + 0.16, S - 0.06);
    const lowX = (y) => w - t * Math.pow(clamp((k - y) / (k - b), 0, 1), 2);
    const upX = (y) => { const u = clamp((y - k) / (S - k), 0, 1); return w - s * (0.3 * u + 0.7 * u * u); };
    const xs = w - s, topAt = (x) => S + 0.006 + (T - S - 0.006) * (1 - (x / xs) * (x / xs));
    const A = noArch ? null : archAt(z), P = [], K = [], row = (x, y, kk) => { P.push([x, y]); K.push(kk); };
    const yr = b + 0.08;
    row(0, b, 'u');
    if (A) { row(A.inx, b, 'w'); if (!lo) { row(A.inx, A.y, 'w'); row(A.inx, A.y, 'w'); } row(A.inx, A.y, 'w'); row(lowX(A.y) + 0.006, A.y, 'l'); }
    else { row(w - t - 0.09, b, 'u'); if (!lo) { row(w - t - 0.012, b + 0.014, 'r'); row(lowX(yr), yr, 'r'); } row(lowX(yr), yr, 'r'); row(lowX(yr), yr, 'l'); }
    const y1 = A ? A.y : yr;
    for (const f of lo ? [0.5] : [0.2, 0.45, 0.7, 0.88]) { const y = y1 + (k - y1) * f; row(lowX(y), y, 's'); }
    row(w, k, 'k');
    for (const f of lo ? [0.55] : [0.3, 0.62, 0.86]) { const y = k + (S - k) * f; row(upX(y), y, 's'); }
    row(xs, S, 'h');
    for (const f of lo ? [0.5] : [0.035, 0.3, 0.62]) { const x = xs * (1 - f); row(x, topAt(x), 't'); }
    row(0, T, 'c');
    return { P, K };
  }
  // 바깥면 묻기 (아치 없는 단면): 그 높이의 가장 바깥 x · 그 x 의 가장 높은 y
  const HQ = new Map();
  const halfQ = (z) => { const key = Math.round(z * 2000); let h = HQ.get(key); if (!h) { h = half(key / 2000, false, true).P; HQ.set(key, h); } return h; };
  function sideX(z, y) {
    const H = halfQ(z); let best = null;
    for (let j = 0; j < H.length - 1; j++) { const a = H[j], b = H[j + 1]; if ((a[1] - y) * (b[1] - y) <= 0 && Math.abs(b[1] - a[1]) > 1e-6) { const x = a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); if (best === null || x > best) best = x; } }
    return best;
  }
  function topY(z, x) {
    const H = halfQ(z), ax = Math.abs(x); let best = null;
    for (let j = 0; j < H.length - 1; j++) { const a = H[j], b = H[j + 1]; if ((a[0] - ax) * (b[0] - ax) <= 0 && Math.abs(b[0] - a[0]) > 1e-6) { const y = a[1] + (b[1] - a[1]) * (ax - a[0]) / (b[0] - a[0]); if (best === null || y > best) best = y; } }
    return best;
  }
  // 옆면 위 점 + 바깥 법선 (sd: +1 왼쪽 / −1 오른쪽)
  function sidePt(sd, z, y, off = 0) {
    const e = 0.008, x = sideX(z, y) || 0, gy = ((sideX(z, y + e) || x) - (sideX(z, y - e) || x)) / (2 * e), gz = ((sideX(z + e, y) || x) - (sideX(z - e, y) || x)) / (2 * e);
    const n = nrm([1, -gy, -gz]); return { p: [sd * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [sd * n[0], n[1], n[2]] };
  }
  // 윗면 위 점 + 법선
  function topPt(z, x, off = 0) {
    const e = 0.008, y = topY(z, x) || 0, gx = ((topY(z, x + e) || y) - (topY(z, x - e) || y)) / (2 * e), gz = ((topY(z + e, x) || y) - (topY(z - e, x) || y)) / (2 * e);
    const n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n };
  }
  // ---------- 앞뒤 면 둘레 좌표 ----------
  //  contour(end, y): 그 높이에서 가운데(x 0)부터 바깥 모서리를 돌아 옆으로 이어지는 평면 윤곽 [[x, z]…] + 누적 길이 s
  const CT = new Map();
  function contour(end, y) {
    const key = end * 10000 + Math.round(y * 500); let C = CT.get(key); if (C) return C;
    const yq = Math.round(y * 500) / 500, zE = end * 2.3, p = [], x0 = sideX(zE, yq);
    if (x0 !== null) p.push([0, zE], [x0, zE]);
    for (let k = 1; k <= 60; k++) { const z = zE - end * k * 0.01, x = sideX(z, yq); if (x !== null) { if (!p.length) p.push([0, z]); p.push([x, z]); } }
    if (p.length < 2) p.push([0, zE], [0.01, zE]);
    const s = [0]; for (let k = 1; k < p.length; k++) s.push(s[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    C = { p, s }; CT.set(key, C); return C;
  }
  //  wrap(end 1 앞 / −1 뒤, sd, s, y, off) → { p, n } 차체 면 위 점 · 수평 바깥 법선
  function wrap(end, sd, s, y, off = 0) {
    const C = contour(end, y), S = C.s, sc = clamp(s, 0, S[S.length - 1] - 1e-6); let k = 0;
    while (k < S.length - 2 && S[k + 1] < sc) k++;
    const a = C.p[k], b = C.p[k + 1], t = (sc - S[k]) / (S[k + 1] - S[k] || 1), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = end > 0 ? -dz / L : dz / L, nz = end > 0 ? dx / L : -dx / L;
    return { p: [sd * (x + nx * off), y, z + nz * off], n: [sd * nx, 0, nz] };
  }
  //  면 위 조각: f(u, v) → [s, y] (u, v ∈ 0~1) 를 nu × nv 칸으로 — 등화 · 그릴 · 범퍼 무늬
  function patch(vb, end, sd, f, nu, nv, off, col) {
    const G = []; for (let i = 0; i <= nu; i++) { const r = []; for (let j = 0; j <= nv; j++) { const [s, y] = f(i / nu, j / nv); r.push(wrap(end, sd, s, y, off)); } G.push(r); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = G[i][j], b = G[i + 1][j], c = G[i + 1][j + 1], d = G[i][j + 1]; quad(vb, a.p, b.p, c.p, d.p, col, a.n, a.n, b.n, c.n, d.n); }
  }
  //  띠: s0 ~ s1, 아래 yl(s) · 위 yh(s)
  const band = (vb, end, sd, s0, s1, yl, yh, off, col, nu = 8, nv = 1) => patch(vb, end, sd, (u, v) => { const s = s0 + (s1 - s0) * u; return [s, yl(s) + (yh(s) - yl(s)) * v]; }, nu, nv, off, col);
  const both = (fn) => { fn(1); fn(-1); };
  // 점 목록을 잇는 얇은 띠 (패널 틈 · 몰딩): pts [{p, n}]
  function ribbon(vb, pts, w, col) {
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], B = pts[i + 1], t = nrm(sub(B.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, B.n)), w / 2);
      quad(vb, sub(A.p, sa), add(A.p, sa), add(B.p, sb), sub(B.p, sb), col, A.n, A.n, A.n, B.n, B.n);
    }
  }
  // 평면 원판 · 고리 (가운데 o · 바깥 법선 n · 위 방향 up)
  function disc(vb, o, n, up, rx, ry, col, seg = 14, r0 = 0) {
    const U = nrm(cross(up, n)), V = nrm(cross(n, U)), P = (a, r) => add(o, add(mul(U, Math.cos(a) * rx * r), mul(V, Math.sin(a) * ry * r)));
    for (let k = 0; k < seg; k++) { const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU; if (r0 > 0) quad(vb, P(a0, r0), P(a0, 1), P(a1, 1), P(a1, r0), col, n); else tri(vb, o, P(a0, 1), P(a1, 1), col, n); }
  }
  // 게임의 물방울 배지 (고리 + 물방울): 가운데 o · 법선 n · 크기 r
  function badge(vb, o, n, r, col) {
    disc(vb, o, n, [0, 1, 0], r, r, col, 18, 0.8);
    const sh = new THREE.Shape(); sh.moveTo(0, 1); sh.bezierCurveTo(0.15, 0.62, 0.62, 0.3, 0.62, -0.18); sh.bezierCurveTo(0.62, -0.62, 0.3, -0.85, 0, -0.85); sh.bezierCurveTo(-0.3, -0.85, -0.62, -0.62, -0.62, -0.18); sh.bezierCurveTo(-0.62, 0.3, -0.15, 0.62, 0, 1);
    const g = new THREE.ShapeGeometry(sh, 3), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n));
    vb.add(g, new THREE.Matrix4().compose(new THREE.Vector3(...add(o, mul(n, 0.001))), q, new THREE.Vector3(r * 0.62, r * 0.62, 1)), col);
  }
  // ---------- 블록 글꼴 (2 × 4 칸 획) — 지어낸 글자만 ----------
  const FONT = {
    L: [[0, 0, 0, 4], [0, 0, 2, 0]], D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [0, 0, 1.4, 0], [2, 0.6, 2, 3.4], [1.4, 4, 2, 3.4], [1.4, 0, 2, 0.6]],
    R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0.8, 2, 2, 0]],
    '0': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], '1': [[1, 0, 1, 4], [0.3, 3.3, 1, 4]], '2': [[0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0, 0, 0, 2], [0, 0, 2, 0]],
    '3': [[0, 4, 2, 4], [2, 0, 2, 4], [0.6, 2, 2, 2], [0, 0, 2, 0]], '4': [[0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 4]], '5': [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]],
    '6': [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]], '7': [[0, 4, 2, 4], [2, 0, 2, 4]], '8': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 2, 2, 2], [0, 0, 2, 0]],
    '9': [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 4], [0, 0, 2, 0]],
  };
  //  글자: 가운데 o · 읽는 방향 U · 위 V · 법선 n · 글자 높이 h
  function text(vb, str, h, o, U, V, n, col) {
    const g = h / 4, adv = 3.3 * g, th = 0.8 * g, u0 = -(str.length * adv - 1.3 * g) / 2, P = (u, v) => add(o, add(mul(U, u), mul(V, v)));
    for (let i = 0; i < str.length; i++) {
      const S = FONT[str[i]]; if (!S) continue;
      for (const [x0, y0, x1, y1] of S) {
        const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1, dx = (bx - ax) / L * th / 2, dy = (by - ay) / L * th / 2;
        quad(vb, P(ax - dx - dy, ay - dy + dx), P(bx + dx - dy, by + dy + dx), P(bx + dx + dy, by + dy - dx), P(ax - dx + dy, ay - dy - dx), col, n);
      }
    }
  }

  // ============================================================
  // 차체 로프트
  // ============================================================
  function stationsBody(lo) {
    const z = [], seg = (a, b, n) => { for (let i = 0; i <= n; i++) z.push(a + (b - a) * i / n); }, e = 0.0035, o = AR + 0.006;
    z.push(...(lo ? [-2.3, -2.27, -2.2, -2.08] : [-2.3, -2.295, -2.283, -2.265, -2.24, -2.2, -2.16, -2.12]));
    seg(-2.12, -1.33 - o, lo ? 1 : 3);
    for (const zc of WZ) { seg(zc - AR + e, zc + AR - e, lo ? 4 : 20); z.push(zc - o, zc + o); }
    seg(-1.33 + o, 1.33 - o, lo ? 3 : 10); seg(1.33 + o, 2.12, lo ? 1 : 3);
    z.push(...(lo ? [2.12, 2.22, 2.27, 2.3] : [2.12, 2.17, 2.21, 2.24, 2.265, 2.283, 2.295, 2.3]));
    if (!lo) z.push(0.6, 1.06, 1.12, -1.52, -1.83);
    z.sort((a, b) => a - b); return z.filter((v, i) => i === 0 || v - z[i - 1] > 1e-4);
  }
  // 반 단면 → 닫힌 고리 (+x 쪽 아래 → 위, −x 쪽 위 → 아래)
  function ringOf(H, z) { const n = H.length, o = []; for (let j = 0; j < n; j++) o.push([H[j][0], H[j][1], z]); for (let j = n - 2; j >= 1; j--) o.push([-H[j][0], H[j][1], z]); return o; }
  function bodyLoft(pv, dark, PC, lo) {
    const zs = stationsBody(lo), P = [], KD = [];
    for (const z of zs) { const h = half(z, lo); P.push(ringOf(h.P, z)); KD.push(h.K); }
    const n = KD[0].length, nv = 2 * n - 2, hr = (j) => (j < n ? j : 2 * n - 2 - j), hI = KD[0].indexOf('h'), kI = KD[0].indexOf('k');
    const sharp = []; for (let j = 0; j < nv; j++) { const kk = KD[0][hr(j)]; sharp.push(kk === 'k' || kk === 'h' || kk === 'l'); }
    const i0 = zs.findIndex((z) => z > 0);
    emit(P, true, (i, j) => {
      const j1 = (j + 1) % nv, a = hr(j), b = hr(j1), r0 = Math.min(a, b), zc = (zs[i] + zs[i + 1]) / 2;
      if (KD[i][a] === 'w' || KD[i][b] === 'w' || KD[i + 1][a] === 'w' || KD[i + 1][b] === 'w') return [dark, 0x0f0f10, true];   // 바퀴 우물 · 라이너
      if (r0 === 0) return [dark, 0x151517, true];                                                                               // 바닥
      if ((lo ? r0 === 1 : r0 === 1 || r0 === 2) && Math.abs(zc) < 0.92) return [pv, 0x1e1f22];                                  // 두 바퀴 사이 검은 사이드 스커트
      if (r0 >= hI && zc < 1.12 && zc > -1.83) {                                                                                 // 실내 쪽 윗면
        if (zc > 1.06) return [dark, 0x111214];                       // 카울 (와이퍼 자리)
        if (!lo && zc < 0.6 && zc > -1.52) return null;               // 실내가 보이게 비움
        return [dark, 0x1b1c1f];                                       // 대시 윗면 · 뒷선반 (멀리서는 벨트 높이 덮개)
      }
      return [pv, PC];
    }, sharp, [i0, kI, [1, 0, 0]]);
    // 앞뒤 끝 마개 (평면 — 등화 · 번호판이 그 위에 붙음)
    for (const [i, dz] of [[P.length - 1, 1], [0, -1]]) {
      const R = P[i], z = R[0][2], top = R[n - 1][1], bot = R[0][1], c = [0, (top + bot) / 2, z];
      for (let j = 0; j < nv; j++) tri(pv, c, R[j], R[(j + 1) % nv], PC, [0, 0, dz]);
    }
  }

  // ============================================================
  // 그린하우스 (지붕 · 유리 · 필러)
  // ============================================================
  const CAB = { z0: -1.83, z1: 1.06, zWS: 0.2, zRW: -1.0, zB: -0.245, bw: 0.045, zQ: -1.09, qw: 0.016, zC: -1.5,
    roof: [[-1.83, 1.0], [-1.7, 1.14], [-1.5, 1.315], [-1.3, 1.405], [-1.05, 1.44], [-0.6, 1.452], [-0.25, 1.455], [0.05, 1.443], [0.25, 1.39], [0.5, 1.28], [0.75, 1.15], [0.95, 1.025], [1.06, 0.938]] };
  const RF = mono(CAB.roof);
  //  반 단면 (−x 쪽 밑변 → 지붕 가운데): K = 이 줄 위 칸의 종류 — b 벨트 몰딩 · g 옆 유리 · d 창틀 · f 지붕 레일 · r 지붕 끝 · e 지붕/앞뒤 유리 · c 가운데
  function cabHalf(z, lo) {
    const wb = F.hw(z) - F.sh(z) + 0.004, yb = F.yS(z), h = Math.max(0, RF(z) - yb), m = clamp(h / 0.3, 0, 1);
    const cr = 0.045 * m, rail = 0.035 * m, fr = 0.014 * m, tr = 0.014 * m, hs = Math.max(0, h - cr - rail), TB = 0.3;
    const xg = (y, f) => wb - 0.002 - TB * (y - yb) + Math.sin(Math.PI * f) * 0.012 * m;   // 옆 유리 (살짝 볼록)
    const xt = wb - 0.002 - TB * hs, yt = yb + hs, P = [], K = [], row = (x, y, k) => { P.push([x, y]); K.push(k); };
    if (lo) { row(wb, yb - 0.03, 'g'); row(xg(yb + hs / 2, 0.5), yb + hs / 2, 'g'); row(xt, yt, 'f'); row(xt - 0.016 * m, yb + h - cr, 'e'); row(xt * 0.55, yb + h - cr * 0.3, 'e'); row(0, yb + h, 'c'); }
    else {
      row(wb + 0.002, yb - 0.03, 'b'); row(wb - 0.002, yb + tr, 'g');
      for (const f of [1 / 3, 2 / 3]) { const y = yb + tr + (hs - tr) * f; row(xg(y, f), y, 'g'); }
      row(xt, yt, 'd'); row(xt - 0.004 * m, yt + fr, 'f'); row(xt - 0.016 * m, yb + h - cr, 'r'); row(xt - 0.05 * m, yb + h - cr * 0.7, 'e');
      row(xt * 0.62, yb + h - cr * 0.38, 'e'); row(xt * 0.3, yb + h - cr * 0.1, 'e'); row(0, yb + h, 'c');
    }
    return { P, K };
  }
  const cabTop = (z, x) => { const H = cabHalf(z, false).P, ax = Math.abs(x); for (let j = H.length - 1; j > 0; j--) { const a = H[j], b = H[j - 1]; if (ax >= a[0] && ax <= b[0]) return a[1] + (b[1] - a[1]) * (ax - a[0]) / ((b[0] - a[0]) || 1); } return H[0][1]; };
  function cabinLoft(pv, dark, gl, PC, lo) {
    const C = CAB, req = [C.zWS, C.zWS + 0.035, C.zB - C.bw, C.zB + C.bw, C.zQ - C.qw, C.zQ + C.qw, C.zC, C.zRW, C.zRW - 0.03];
    let zs = [];
    if (lo) zs = [C.z0, -1.7, C.zC, -1.25, C.zRW, -0.6, C.zB - C.bw, C.zB + C.bw, 0.05, C.zWS, 0.5, 0.8, C.z1];
    else { const n = 32; for (let i = 0; i <= n; i++) zs.push(C.z0 + (C.z1 - C.z0) * i / n); zs.push(...req); }
    zs.sort((a, b) => a - b); zs = zs.filter((v, i) => i === 0 || v - zs[i - 1] > 1e-4);
    const P = [], K0 = cabHalf(0, lo).K, n = K0.length;
    for (const z of zs) { const H = cabHalf(z, lo).P, r = []; for (let j = 0; j < n; j++) r.push([-H[j][0], H[j][1], z]); for (let j = n - 2; j >= 0; j--) r.push([H[j][0], H[j][1], z]); P.push(r); }
    const nv = 2 * n - 1, kOf = (j) => K0[j < n - 1 ? j : 2 * n - 3 - j], BLK = 0x0b0c0d, GL = 0x2c363e;
    const sharpH = lo ? [2] : [1, 4, 6], sharp = []; for (let j = 0; j < nv; j++) sharp.push(sharpH.includes(j < n ? j : 2 * n - 2 - j));
    const i0 = zs.findIndex((z) => z > -0.6);
    emit(P, false, (i, j) => {
      const zc = (zs[i] + zs[i + 1]) / 2, k = kOf(j);
      if (k === 'b') return [pv, BLK];
      if (k === 'g') { if (Math.abs(zc - C.zB) < C.bw || Math.abs(zc - C.zQ) < C.qw) return [pv, BLK]; if (zc < C.zC) return [pv, PC]; return [gl, GL]; }
      if (k === 'd') return [pv, BLK];
      if (k === 'f') return [pv, PC];
      const ws = zc > C.zWS, rw = zc < C.zRW;
      if (!ws && !rw) return [pv, PC];
      if (!lo && (k === 'r' || (ws && zc < C.zWS + 0.035) || (rw && zc > C.zRW - 0.03))) return [pv, BLK];   // 유리 가장자리 검은 띠
      return [gl, GL];
    }, sharp, [i0, nv - 3, [1, 0, 0]]);
  }

  // ============================================================
  // 앞 · 뒤 · 옆 장식
  // ============================================================
  const BLK = 0x0c0d0f, SAT = 0xb6babe, GAP = 0x09090a, DKP = 0x0a0a0b;
  // 앞: 날렵한 전조등(프로젝터 둘 · 위쪽 LED 주간등 · 방향지시등 · 투명 덮개) · 가는 위 그릴과 배지 · 큰 아래 그릴 · 안개등 자리 · 립
  function front(o, lo) {
    const { paint, matte, glass, lamp } = o, E = 1;
    const u = (s) => clamp((s - 0.36) / 0.62, 0, 1), yl = (s) => 0.655 + 0.11 * Math.pow(u(s), 1.6), yh = (s) => 0.738 + 0.075 * Math.pow(u(s), 1.2);
    both((sd) => {
      if (lo) { band(paint, E, sd, 0.36, 0.98, yl, yh, 0.004, 0x1e2124, 3); band(lamp, E, sd, 0.37, 0.95, (s) => yh(s) - 0.018, (s) => yh(s) - 0.005, 0.008, 0, 3);
        band(matte, E, sd, 0, 0.36, () => 0.665, () => 0.728, 0.004, BLK, 1); patch(matte, E, sd, (a, b) => { const y = 0.3 + 0.25 * b; return [(0.5 - 0.4 * b) * a, y]; }, 1, 1, 0.004, DKP); return; }
      // 전조등
      band(paint, E, sd, 0.36, 0.98, yl, yh, 0.003, 0x1d2024, 12, 3);
      band(lamp, E, sd, 0.372, 0.955, (s) => yh(s) - 0.017, (s) => yh(s) - 0.006, 0.007, 0, 12);                  // LED 주간등 (위 가장자리)
      band(lamp, E, sd, 0.37, 0.386, (s) => yl(s) + 0.008, (s) => yh(s) - 0.012, 0.007, 0, 1);                     // 안쪽으로 꺾이는 끝
      band(paint, E, sd, 0.8, 0.955, (s) => yl(s) + 0.004, (s) => Math.min(yl(s) + 0.017, yh(s) - 0.02), 0.006, 0xd2862a, 4);   // 방향지시등 (꺼진 호박색)
      for (const s of [0.5, 0.63]) {
        const y = (yl(s) + yh(s)) / 2 - 0.006, W = wrap(E, sd, s, y, 0.006);
        disc(paint, W.p, W.n, [0, 1, 0], 0.031, 0.031, SAT, 14, 0.7);                       // 프로젝터 테 (은색)
        disc(lamp, add(W.p, mul(W.n, 0.001)), W.n, [0, 1, 0], 0.022, 0.022, 0, 14);      // 렌즈 (빛)
      }
      band(glass, E, sd, 0.355, 0.985, (s) => yl(s) - 0.004, (s) => yh(s) + 0.004, 0.012, 0x56616a, 14, 3);          // 투명 덮개
      // 위 그릴 (광택 검정) + 아래 은색 선
      band(paint, E, sd, 0, 0.358, () => 0.664, () => 0.73, 0.004, BLK, 4);
      band(paint, E, sd, 0, 0.35, () => 0.664, () => 0.67, 0.006, SAT, 4);
      // 아래 그릴: 어두운 자리 + 광택 검정 테 + 가로 살
      const gB = (y) => 0.5 - 0.4 * (y - 0.3);   // 그릴 바깥 둘레 거리 (위로 갈수록 좁음)
      patch(matte, E, sd, (a, b) => { const y = 0.3 + 0.25 * b; return [gB(y) * a, y]; }, 4, 5, 0.002, DKP);
      for (const [y0, y1] of [[0.29, 0.305], [0.545, 0.56]]) band(paint, E, sd, 0, gB(y0), () => y0, () => y1, 0.006, BLK, 4);
      patch(paint, E, sd, (a, b) => { const y = 0.29 + 0.27 * b; return [gB(y) - 0.012 + 0.016 * a, y]; }, 1, 5, 0.006, BLK);
      for (let k = 0; k < 4; k++) { const y = 0.335 + k * 0.055; band(paint, E, sd, 0, gB(y) - 0.01, () => y, () => y + 0.012, 0.007, 0x1c1d21, 4); }
      // 안개등 자리 + 둥근 안개등 + 세로 공기 커튼
      patch(matte, E, sd, (a, b) => { const y = 0.31 + 0.13 * b; return [gB(y) + 0.06 + 0.2 * a, y]; }, 3, 3, 0.002, DKP);
      { const W = wrap(E, sd, 0.67, 0.37, 0.007); disc(paint, W.p, W.n, [0, 1, 0], 0.03, 0.03, SAT, 14, 0.75); disc(paint, add(W.p, mul(W.n, 0.001)), W.n, [0, 1, 0], 0.023, 0.023, 0xdfe5ea, 14); }
      band(matte, E, sd, 0.79, 0.812, () => 0.33, () => 0.5, 0.003, DKP, 1);
      band(matte, E, sd, 0, 0.86, () => 0.25, () => 0.278, 0.005, 0x141517, 6);      // 립
    });
    if (lo) return;
    const B = wrap(E, 1, 0, 0.697, 0.008); badge(paint, B.p, B.n, 0.03, 0xd7dbdf);
  }
  // 뒤: 모서리를 감싸는 후미등 + 가로 빛 띠 · 배지 · LDR 글자 · 번호판 · 디퓨저와 배기구
  function rear(o, lo) {
    const { paint, matte, tail } = o, E = -1;
    const u = (s) => clamp((s - 0.44) / 0.56, 0, 1), yl = (s) => 0.855 + 0.02 * u(s), yh = (s) => 0.958 - 0.03 * Math.pow(u(s), 1.5);
    both((sd) => {
      if (lo) { band(tail, E, sd, 0.44, 1.0, yl, yh, 0.005, 0, 3); band(tail, E, sd, 0, 0.44, () => 0.903, () => 0.918, 0.005, 0, 1); band(matte, E, sd, 0, 0.72, () => 0.33, () => 0.43, 0.004, 0x141517, 2); return; }
      band(paint, E, sd, 0.44, 1.0, yl, yh, 0.003, 0x3a0609, 10, 3);                                            // 짙은 빨강 하우징
      band(tail, E, sd, 0.45, 0.99, (s) => yh(s) - 0.016, (s) => yh(s) - 0.006, 0.007, 0, 10);                 // 위 빛줄
      band(tail, E, sd, 0.45, 0.84, (s) => yl(s) + 0.006, (s) => yl(s) + 0.014, 0.007, 0, 6);                  // 아래 빛줄
      band(tail, E, sd, 0.45, 0.466, (s) => yl(s) + 0.006, (s) => yh(s) - 0.006, 0.007, 0, 1);                 // 안쪽 세로
      band(paint, E, sd, 0.47, 0.98, (s) => yl(s) + 0.016, (s) => yh(s) - 0.018, 0.005, 0x6e0b11, 8, 2);          // 안쪽 렌즈
      band(paint, E, sd, 0.5, 0.6, (s) => yl(s) + 0.017, (s) => yl(s) + 0.034, 0.006, 0xd3d7da, 2);            // 후진등
      band(paint, E, sd, 0, 0.445, () => 0.893, () => 0.927, 0.003, BLK, 4);                                  // 가로 띠 바탕
      band(tail, E, sd, 0, 0.445, () => 0.904, () => 0.916, 0.006, 0, 4);                                     // 가로 빛 띠
      // 디퓨저 + 지느러미 · 배기구(사다리꼴 은색 테 + 어두운 속) · 반사판
      band(matte, E, sd, 0, 0.74, () => 0.315, () => 0.43, 0.003, 0x131416, 6);
      for (const s of [0.1, 0.24, 0.38]) band(matte, E, sd, s, s + 0.012, () => 0.315, () => 0.42, 0.012, 0x1d1e21, 1);
      patch(paint, E, sd, (a, b) => { const y = 0.335 + 0.07 * b; return [0.5 + 0.16 * a - 0.012 * b * (a - 0.5), y]; }, 2, 1, 0.008, 0xc9cdd1);
      patch(matte, E, sd, (a, b) => { const y = 0.344 + 0.052 * b; return [0.512 + 0.136 * a - 0.01 * b * (a - 0.5), y]; }, 2, 1, 0.0095, 0x070707);
      band(paint, E, sd, 0.76, 0.88, () => 0.455, () => 0.475, 0.004, 0x5c0a0d, 2);
    });
    if (lo) return;
    // 번호판 (트렁크 덮개 아래쪽): 광택 검정 자리 · 흰 판 · 지어낸 번호
    const z = -2.3;
    paint.box(-0.272, 0.618, z - 0.004, 0.272, 0.762, z - 0.001, BLK);
    matte.box(-0.256, 0.632, z - 0.009, 0.256, 0.748, z - 0.004, 0xe6e6df);
    text(matte, 'LDR 2026', 0.058, [0, 0.69, z - 0.0105], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0x1b2230);
    badge(paint, [0, 0.832, z - 0.006], [0, 0, -1], 0.03, 0xd7dbdf);
    text(paint, 'LDR', 0.034, [-0.39, 0.82, z - 0.005], [-1, 0, 0], [0, 1, 0], [0, 0, -1], 0xd0d4d8);
  }
  // 옆: 패널 틈 · 매립 손잡이 · 사이드미러(방향지시등) · 주유구 / 윗면: 보닛 · 트렁크 틈 · 와이퍼 · 안테나 · 보조 제동등
  function sides(o, PC, lo) {
    const { paint, matte, tail } = o, W = 0.0055, OFF = 0.0025;
    both((sd) => {
      if (lo) { paint.box(sd * 0.9, 0.99, 0.64, sd * 1.06, 1.09, 0.73, PC); return; }
      const sp = (z, y) => sidePt(sd, z, y, OFF), S = (z) => F.yS(z) - 0.012;
      const line = (pts) => ribbon(matte, pts, W, GAP);
      line([[1.0, S(1.0)], [0.985, 0.78], [0.93, 0.55], [0.9, 0.34]].map(([z, y]) => sp(z, y)));               // 앞문 앞
      line([[-0.245, S(-0.245)], [-0.245, 0.32]].map(([z, y]) => sp(z, y)));                                    // 앞뒤 문 사이
      const arc = []; for (let k = 0; k <= 8; k++) { const a0 = Math.atan2(0.4317, 0.21), a1 = Math.atan2(-0.02, 0.4796), a = a0 + (a1 - a0) * k / 8; arc.push([-1.33 + Math.cos(a) * 0.48, 0.33 + Math.sin(a) * 0.48]); }
      line([[-1.12, S(-1.12)], ...arc].map(([z, y]) => sp(z, y)));                                              // 뒷문 뒤 (아치를 돌아)
      line([0.9, 0.4, 0, -0.4, -0.86].map((z) => sp(z, 0.34)));                                                 // 문 아래 (사이드 스커트 위)
      if (sd < 0) { const fz = -1.62, fy = 0.915, q = [[fz + 0.085, fy + 0.075], [fz - 0.085, fy + 0.075], [fz - 0.085, fy - 0.075], [fz + 0.085, fy - 0.075], [fz + 0.085, fy + 0.075]]; line(q.map(([z, y]) => sp(z, y))); }   // 주유구
      // 매립 손잡이: 어두운 홈 + 차체 색 손잡이
      for (const zc of [0.035, -0.84]) {
        const c = sidePt(sd, zc, 0.875, 0), a = Math.atan2(c.n[1], c.n[0]);
        matte.add(new THREE.BoxGeometry(0.008, 0.036, 0.19), mtx(...add(c.p, mul(c.n, 0.001)), 0, 0, a), 0x111213);
        paint.add(new THREE.BoxGeometry(0.01, 0.022, 0.17), mtx(...add(c.p, mul(c.n, 0.004)), 0, 0, a), PC);
      }
      // 사이드미러: 문에 붙은 검은 받침 + 차체 색 반구 덮개 + 뒤를 보는 거울 + 방향지시등
      const mz = 0.8, my = F.yS(mz) + 0.06, mc = [sd * 0.975, my, mz];
      const bp = sidePt(sd, mz + 0.05, F.yS(mz) - 0.03, 0); paint.add(new THREE.BoxGeometry(0.03, 0.08, 0.13), mtx(...bp.p, 0, 0, Math.atan2(bp.n[1], bp.n[0])), BLK);   // 문에 붙은 받침
      tube(paint, add(bp.p, [0, 0.01, -0.01]), [sd * 0.93, my - 0.005, mz + 0.012], 0.017, BLK, 6);
      { const g = new THREE.SphereGeometry(1, 12, 7, 0, Math.PI); paint.add(g, mtx(...mc, 0, 0, 0, 0.098, 0.052, 0.1), PC); }
      disc(matte, add(mc, [0, 0, -0.0005]), [0, 0, -1], [0, 1, 0], 0.098, 0.052, BLK, 16);
      disc(paint, add(mc, [0, 0, -0.003]), [0, 0, -1], [0, 1, 0], 0.088, 0.044, 0x5d6973, 16);
      paint.add(new THREE.BoxGeometry(0.06, 0.012, 0.012), mtx(sd * 1.045, my - 0.01, mz + 0.064, 0, sd * 0.835, 0), 0xd2862a);   // 방향지시등 (덮개 바깥 아래 모서리)
    });
    if (lo) return;
    // 보닛 틈 (펜더 윗면을 따라 + 앞 가로)
    const xh = (z) => F.hw(z) - F.sh(z) - 0.035, hood = [];
    for (let k = 0; k <= 10; k++) { const z = 1.12 + (2.235 - 1.12) * k / 10; hood.push(topPt(z, -xh(z), OFF)); }
    for (let k = 1; k < 8; k++) { const x = -xh(2.235) + 2 * xh(2.235) * k / 8; hood.push(topPt(2.235, x, OFF)); }
    for (let k = 10; k >= 0; k--) { const z = 1.12 + (2.235 - 1.12) * k / 10; hood.push(topPt(z, xh(z), OFF)); }
    ribbon(matte, hood, W, GAP);
    // 트렁크 틈: 윗면 양옆 → 뒷면 세로 → 아래 가로
    both((sd) => {
      const deck = []; for (let k = 0; k <= 6; k++) { const z = -1.86 - (2.268 - 1.86) * k / 6; deck.push(topPt(z, sd * 0.62, OFF)); }
      ribbon(matte, deck, W, GAP);
      const sL = (() => { const C = contour(-1, 0.8); for (let k = 1; k < C.p.length; k++) if (C.p[k][0] >= 0.62) return C.s[k - 1] + (0.62 - C.p[k - 1][0]) / ((C.p[k][0] - C.p[k - 1][0]) || 1) * (C.s[k] - C.s[k - 1]); return 0.6; })();
      const vt = []; for (let k = 0; k <= 6; k++) vt.push(wrap(-1, sd, sL, 0.99 - 0.39 * k / 6, OFF)); ribbon(matte, vt, W, GAP);
      const hz = []; for (let k = 0; k <= 5; k++) hz.push(wrap(-1, sd, sL * (1 - k / 5), 0.6, OFF)); ribbon(matte, hz, W, GAP);
    });
    // 와이퍼 (유리 아래쪽에 누움)
    for (const [x0, x1] of [[0.42, -0.2], [-0.12, -0.66]]) {
      const zA = 1.03, zB = 0.93, a = [x0, cabTop(zA, x0) + 0.012, zA], b = [x1, cabTop(zB, x1) + 0.012, zB];
      tube(matte, a, b, 0.008, 0x0d0e0f, 4); tube(matte, add(a, [0, 0.008, -0.01]), add(b, [0, 0.008, -0.01]), 0.005, 0x0d0e0f, 4);
    }
    // 지붕 상어 지느러미 안테나 (광택 검정)
    { const zr = -0.86, yr = RF(zr) - 0.004, sh = new THREE.Shape(); [[0, 0], [-0.17, 0], [-0.15, 0.022], [-0.1, 0.05], [-0.045, 0.062], [-0.02, 0.05], [0.004, 0.015]].forEach(([a, b], i) => (i ? sh.lineTo(a, b) : sh.moveTo(a, b)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(0.025, 0, 0); paint.add(g, mtx(0, yr, zr), BLK); }
    // 뒤 유리 위 보조 제동등
    tail.box(-0.13, RF(-1.03) - 0.05, -1.03, 0.13, RF(-1.03) - 0.038, -1.02, 0);
  }

  // ============================================================
  // 실내 (유리 너머로 보이는 것)
  // ============================================================
  function interior(o) {
    const { paint, matte } = o, SEAT = 0x2b2c30, INS = 0x3a3c41, DASH = 0x1c1d20, TR = 0x9a9ea3;
    const beam = (vb, x0, x1, za, ya, zb, yb, th, col) => vb.add(new THREE.BoxGeometry(Math.abs(x1 - x0), th, Math.hypot(zb - za, yb - ya)), mtx((x0 + x1) / 2, (ya + yb) / 2, (za + zb) / 2, -Math.atan2(yb - ya, zb - za), 0, 0), col);
    // 바닥 · 앞 격벽 · 뒷좌석 뒤 칸막이 · 천장
    matte.box(-0.76, 0.24, -1.78, 0.76, 0.27, 0.95, 0x18181a);
    matte.box(-0.76, 0.27, 0.74, 0.76, 0.66, 0.8, DASH);
    matte.box(-0.74, 0.27, -1.8, 0.74, 0.98, -1.74, 0x1a1a1c);
    { let yc = 9; for (const z of [-0.95, -0.4, 0.1]) for (const x of [0, 0.56]) yc = Math.min(yc, cabTop(z, x)); matte.box(-0.56, yc - 0.03, -0.95, 0.56, yc - 0.018, 0.1, 0x77746e); }   // 천장 (지붕 아래로 숨김)
    // 도어 트림: 앞문 · 뒷문(아치 위) · 창틀 선반 · 팔걸이 · 은색 손잡이
    both((sd) => {
      const X = (a, b) => [sd * a, sd * b].sort((p, q) => p - q);
      { const [a, b] = X(0.745, 0.79); matte.box(a, 0.3, -0.245, b, F.yS(0.3) - 0.03, 0.9, 0x26272b); matte.box(a, 0.3, -0.9, b, F.yS(-0.6) - 0.03, -0.25, 0x26272b); matte.box(a, 0.77, -1.5, b, F.yS(-1.2) - 0.03, -0.9, 0x26272b); }
      { const [a, b] = X(0.7, 0.812); beam(matte, a, b, 0.9, F.yS(0.9) - 0.022, -0.24, F.yS(-0.24) - 0.022, 0.016, DASH); beam(matte, a, b, -0.25, F.yS(-0.25) - 0.022, -1.5, F.yS(-1.5) - 0.022, 0.016, DASH); }
      { const [a, b] = X(0.69, 0.745); matte.box(a, 0.6, -0.15, b, 0.65, 0.45, INS); matte.box(a, 0.6, -1.1, b, 0.65, -0.5, INS); }
      { const [a, b] = X(0.738, 0.746); paint.box(a, 0.79, 0.3, b, 0.81, 0.42, TR); paint.box(a, 0.79, -0.58, b, 0.81, -0.46, TR); }
      // 뒷바퀴 집 (실내 쪽)
      { const [a, b] = X(0.62, 0.635); matte.box(a, 0.27, -1.74, b, 0.77, -0.93, 0x1a1a1c); const [c, d] = X(0.62, 0.79); matte.box(c, 0.745, -1.74, d, 0.775, -0.93, 0x1a1a1c); }
    });
    // 대시보드: 몸통 · 위 둥근 패드 · 계기판 후드와 화면 · 가운데 화면 · 송풍구 · 은색 장식 선
    matte.box(-0.76, 0.62, 0.58, 0.76, 0.93, 1.06, DASH);
    tube(matte, [-0.75, 0.935, 0.6], [0.75, 0.935, 0.6], 0.03, DASH, 8);
    matte.box(0.235, 0.94, 0.5, 0.565, 1.03, 0.66, 0x151618);
    paint.box(0.255, 0.9, 0.575, 0.545, 0.99, 0.585, 0x15202a);
    matte.box(-0.175, 0.975, 0.598, 0.175, 1.13, 0.612, 0x0e0f10, -0.14);
    paint.box(-0.165, 0.985, 0.593, 0.165, 1.12, 0.6, 0x102231, -0.14);
    for (const [x0, x1, y0] of [[-0.15, -0.04, 0.85], [0.04, 0.15, 0.85], [-0.73, -0.6, 0.865], [0.6, 0.73, 0.865]]) matte.box(x0, y0, 0.572, x1, y0 + 0.045, 0.582, 0x0b0b0c);
    paint.box(-0.75, 0.8, 0.574, 0.75, 0.808, 0.58, TR);
    // 센터 콘솔 · 변속 레버 · 팔걸이
    matte.box(-0.12, 0.27, 0.45, 0.12, 0.84, 0.6, DASH);
    matte.box(-0.1, 0.27, -0.72, 0.1, 0.58, 0.46, 0x202124);
    matte.box(-0.095, 0.58, -0.72, 0.095, 0.64, -0.38, INS);
    matte.box(-0.05, 0.58, 0.08, 0.05, 0.6, 0.26, 0x111214);
    tube(paint, [0, 0.59, 0.18], [0, 0.67, 0.16], 0.011, 0x2a2b2e, 6);
    paint.add(new THREE.SphereGeometry(0.026, 10, 7), mtx(0, 0.685, 0.155, 0, 0, 0, 1, 0.85, 1.2), 0x2a2b2e);
    // 앞좌석 둘: 방석(앞이 살짝 들림) · 옆 날개 · 등받이(뒤로 누움) · 헤드레스트와 기둥
    for (const xc of [0.4, -0.4]) {
      matte.add(new THREE.BoxGeometry(0.46, 0.1, 0.52), mtx(xc, 0.415, -0.24, -0.07, 0, 0), SEAT); matte.add(new THREE.BoxGeometry(0.3, 0.1, 0.3), mtx(xc, 0.33, -0.13), 0x141416);   // 방석 + 레일 받침 (뒷사람 발이 밑으로)
      matte.add(new THREE.BoxGeometry(0.3, 0.02, 0.44), mtx(xc, 0.457, -0.23, -0.07, 0, 0), INS);
      for (const s of [1, -1]) matte.add(new THREE.BoxGeometry(0.07, 0.07, 0.48), mtx(xc + s * 0.2, 0.46, -0.24, -0.07, 0, 0), SEAT);
      matte.add(new THREE.BoxGeometry(0.46, 0.68, 0.12), mtx(xc, 0.79, -0.56, -0.2, 0, 0), SEAT);
      matte.add(new THREE.BoxGeometry(0.3, 0.56, 0.02), mtx(xc, 0.78, -0.494, -0.2, 0, 0), INS);
      for (const s of [1, -1]) matte.add(new THREE.BoxGeometry(0.07, 0.6, 0.1), mtx(xc + s * 0.2, 0.78, -0.5, -0.2, 0, 0), SEAT);
      matte.add(new THREE.BoxGeometry(0.24, 0.15, 0.1), mtx(xc, 1.25, -0.665, -0.12, 0, 0), SEAT);
      for (const s of [1, -1]) tube(paint, [xc + s * 0.06, 1.12, -0.632], [xc + s * 0.06, 1.18, -0.65], 0.006, TR, 4);
    }
    // 뒷좌석 (2 + 가운데) · 헤드레스트
    matte.add(new THREE.BoxGeometry(1.2, 0.16, 0.5), mtx(0, 0.38, -1.24, -0.06, 0, 0), SEAT);
    for (const xc of [0.4, -0.4]) matte.add(new THREE.BoxGeometry(0.36, 0.02, 0.42), mtx(xc, 0.462, -1.22, -0.06, 0, 0), INS);
    matte.add(new THREE.BoxGeometry(1.2, 0.62, 0.12), mtx(0, 0.76, -1.56, -0.22, 0, 0), SEAT);
    for (const xc of [0.4, -0.4]) { matte.add(new THREE.BoxGeometry(0.34, 0.5, 0.02), mtx(xc, 0.74, -1.495, -0.22, 0, 0), INS); matte.add(new THREE.BoxGeometry(0.22, 0.11, 0.09), mtx(xc, 1.08, -1.66, -0.2, 0, 0), SEAT); }
    // 핸들: 04_motion.js WHEEL.sedan 고리 그대로 (운전자 손이 여기를 잡음) + 바퀴살 셋 · 에어백 허브 · 기둥
    const W0 = [0.4, 0.98, 0.42], T = -0.45, ct = Math.cos(T), st = Math.sin(T), wp = (x, y, z) => [W0[0] + x, W0[1] + y * ct - z * st, W0[2] + y * st + z * ct];
    matte.add(new THREE.TorusGeometry(0.17, 0.021, 8, 26), mtx(...W0, T, 0, 0), 0x131416);
    for (const a of [0, Math.PI, -Math.PI / 2]) tube(matte, wp(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.02), wp(Math.cos(a) * 0.158, Math.sin(a) * 0.158, 0), 0.013, 0x1a1b1e, 5);
    { const g = new THREE.CylinderGeometry(0.058, 0.064, 0.05, 12); g.rotateX(Math.PI / 2); matte.add(g, mtx(...wp(0, 0, 0.02), T, 0, 0), 0x1a1b1e); }
    badge(paint, wp(0, 0, -0.0055), nrm(sub(wp(0, 0, -1), wp(0, 0, 0))), 0.016, TR);
    tube(matte, wp(0, 0, 0.04), [0.4, 0.84, 0.64], 0.032, 0x161719, 8);   // 기둥 (앞 아래로 대시 속까지)
    // 실내 거울
    tube(matte, [0, 1.395, 0.16], [0, 1.35, 0.19], 0.008, 0x111214, 4);
    matte.box(-0.12, 1.31, 0.185, 0.12, 1.365, 0.205, 0x141517);
  }

  // ============================================================
  // 바퀴: 둥근 옆벽 타이어 + 5 쌍살 알로이 휠 · 안쪽 통 · 브레이크 디스크 (캘리퍼는 차체에 고정)
  // ============================================================
  function wheelGeo() {
    const t = new VB(), m = new VB(), RB = 0.229;
    const prof = [[-0.094, RB], [-0.108, 0.258], [-0.111, 0.288], [-0.102, 0.316], [-0.084, 0.329], [-0.03, 0.331], [0.03, 0.331], [0.084, 0.329], [0.102, 0.316], [0.111, 0.288], [0.108, 0.258], [0.094, RB]];
    latheX(t, prof, 24, (i) => (i >= 4 && i <= 6 ? 0x121213 : i === 0 || i === 10 ? 0x161617 : 0x1d1d1f));
    const SIL = 0xb7bbbf, DK = 0x18191b, DISC = 0x7e8287, RI = 0.222;
    latheX(m, [[-0.09, RI], [0.09, RI]], 16, DK, [0, -1, 0]);                                                           // 안쪽 통
    for (const sd of [1, -1]) {
      latheX(m, [[sd * 0.085, 0.212], [sd * 0.1, 0.222], [sd * 0.1, 0.236]], 16, SIL, [sd, -0.3, 0]);                     // 테 (림 플랜지)
      for (const [r0, r1, c, x] of [[0.06, 0.168, DISC, 0.006], [0.168, RI, DK, 0.003]]) { const g = new THREE.RingGeometry(r0, r1, 16, 1); g.rotateY(sd * Math.PI / 2); m.add(g, mtx(sd * x, 0, 0), c); }
      // 바퀴살 5쌍 (V자 — 허브에서 테로 갈수록 벌어지고 바깥으로 나옴)
      for (let i = 0; i < 5; i++) for (const d of [-1, 1]) {
        const a0 = i / 5 * TAU + d * 0.05, a1 = i / 5 * TAU + d * 0.15, end = (a, r, hw, x, th) => { const R = [0, Math.cos(a), Math.sin(a)], T2 = [0, -Math.sin(a), Math.cos(a)], c = [x, R[1] * r, R[2] * r]; return [add(c, add(mul(T2, -hw), [sd * th, 0, 0])), add(c, add(mul(T2, hw), [sd * th, 0, 0])), add(c, add(mul(T2, hw), [-sd * th, 0, 0])), add(c, add(mul(T2, -hw), [-sd * th, 0, 0]))]; };
        const A = end(a0, 0.058, 0.013, sd * 0.066, 0.008), B = end(a1, 0.214, 0.011, sd * 0.087, 0.006), mid = [sd * 0.075, Math.cos((a0 + a1) / 2) * 0.13, Math.sin((a0 + a1) / 2) * 0.13];
        for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4, cc = mul(add(add(A[k], A[k1]), add(B[k], B[k1])), 0.25); quad(m, A[k], B[k], B[k1], A[k1], k === 0 ? SIL : k === 2 ? 0x5a5e62 : 0xa7abb0, sub(cc, mid)); }
      }
      // 허브 · 가운데 캡 · 물방울 배지
      const hb = new THREE.CylinderGeometry(0.062, 0.066, 0.016, 10, 1, true); hb.rotateZ(Math.PI / 2); m.add(hb, mtx(sd * 0.068, 0, 0), SIL);
      disc(m, [sd * 0.0765, 0, 0], [sd, 0, 0], [0, 1, 0], 0.04, 0.04, 0x2a2c2f, 12);
      badge(m, [sd * 0.077, 0, 0], [sd, 0, 0], 0.022, 0xd6dadd);
    }
    const tire = t.build(), rim = m.build();
    // 멀리서: 타이어 원기둥 + 양옆 휠 색 원판 (휠은 숨김)
    const lt = new VB(), ct = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12); ct.rotateZ(Math.PI / 2); lt.add(ct, null, 0x1b1b1d);
    for (const s of [1, -1]) { const g = new THREE.CircleGeometry(0.228, 10); g.rotateY(s * Math.PI / 2); lt.add(g, mtx(s * 0.1115, 0, 0), 0x5b5f63); }
    tire.userData.lo = lt.build(); rim.userData.lo = 0;
    return { tire, rim };
  }
  // 캘리퍼 (차체에 고정 · 디스크 위 조금 뒤 — 조향 축 가까이라 앞바퀴를 꺾어도 휠 밖으로 안 나옴)
  function calipers(vb) {
    for (const [x, y, z] of [[WX, WY, 1.33], [-WX, WY, 1.33], [WX, WY, -1.33], [-WX, WY, -1.33]]) {
      const s = Math.sign(x), a = 0.3; vb.add(new THREE.BoxGeometry(0.05, 0.05, 0.1), mtx(x + s * 0.004, y + Math.cos(a) * 0.14, z - Math.sin(a) * 0.14, -a, 0, 0), 0x3d4044);
    }
  }

  // ============================================================
  // 짓기
  // ============================================================
  function build() {
    const PC = 0x7c111a;   // 메탈릭 딥 레드
    const hi = { paint: new VB(), matte: new VB(), glass: new VB(), lamp: new VB(), tail: new VB() };
    const lo = { paint: new VB(), matte: new VB(), glass: new VB(), lamp: new VB(), tail: new VB() };
    for (const [o, l] of [[hi, false], [lo, true]]) {
      bodyLoft(o.paint, o.matte, PC, l); cabinLoft(o.paint, o.matte, o.glass, PC, l);
      front(o, l); rear(o, l); sides(o, PC, l);
    }
    interior(hi); calipers(hi.matte);
    for (const k in hi) hi[k].lo = lo[k];
    const { tire, rim } = wheelGeo();
    return { paint: hi.paint, matte: hi.matte, sglass: hi.glass, lamp: hi.lamp, tail: hi.tail, wheel: tire, rim, rimMat: 'metal',
      wheels: [[WX, WY, 1.33, 1], [-WX, WY, 1.33, 1], [WX, WY, -1.33, 0], [-WX, WY, -1.33, 0]], wr: 0.33 };
  }
  VehModels.addType('sedan', build);
  return { build, sideX, topY, contour };
})();
