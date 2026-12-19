// ============================================================
// 05_models_vskin_luxsedan.js — 럭셔리 세단 스킨 새 모델 (차량 스킨 개편 · 2026-12-20)
//  · 엠버서더 L(럭셔리카 · 블랙 오닉스 / 샴페인 골드) · 엡실론 SOVEREIGN ECLIPSE(초호화 의전 세단) — 겉모습만 (좌석 · 핸들 · 물리 · 충돌은 기본 세단)
//  · 차체 = 줄(레일) 단면 로프트: 단면 점마다 맡은 자리(바닥 · 로커 · 바퀴 우물 · 아치 테 · 옆 · 투톤 경계 · 어깨 꺾임 · 윗면)가 있다
//    바퀴 아치 안의 줄은 아치 원 높이에 정확히 맞춰 우물(안벽 · 라이너)로 들어감 → 아치 테두리가 계단 없이 둥글다 (아치 앞뒤 끝은 같은 z 두 줄)
//    실내 구간은 윗면 대신 창턱 · 도어 트림 · 바퀴 집 · 바닥으로 열려 있어 유리 너머로 실내가 보임 (앞뒤 칸막이도 같은 z 두 줄)
//  · 그린하우스도 줄 로프트: 벨트 크롬 · 옆 유리 · 창틀 크롬 · 필러 · 지붕 / 앞 · 뒤 유리 · 안쪽 천장(헤드라이너)
//  · 등화 · 그릴 · 범퍼 장식 · 문틈 · 손잡이는 차체 표면 좌표(앞뒤 면 x·y · 옆면 z·y · 윗면 z·x)로 붙인다
//    등은 어두운 하우징 + 크롬 반사경 + 발광부(lamp · tail 또는 엡실론 fx) + 볼록한 투명 커버
//  · 거리 단계(LOD): 같은 단면을 성기게 · 실내 대신 어두운 덮개 · 바퀴는 원기둥 (멀리서 삼각형 2~3천)
//  · 바퀴 축 · wr 은 예전 모델 그대로 (땅에 닿는 높이 같음) · 핸들 고리는 04_motion.js WHEEL.sedan 그대로 (운전자 손)
//  · 실제 자동차 회사의 이름 · 로고 · 그릴 · 장식 모양은 쓰지 않는다 (글자는 지어낸 이름만)
// ============================================================
(() => {
  const { VB, mtx, tube } = VehModels.kit, { mono } = VehModels.kit.vs;
  const _c = new THREE.Color();
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; };
  const lum = (hex) => (0.299 * ((hex >> 16) & 255) + 0.587 * ((hex >> 8) & 255) + 0.114 * (hex & 255)) / 255;
  function vx(vb, p, n, hex) { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); }
  // 삼각형: 앞면이 정점 법선 쪽을 보게 감음 · 넓이 0 은 버림
  function tri(vb, a, b, c, na, nb, nc, ca, cb, cc) {
    const f = cross(sub(b, a), sub(c, a)); if (len(f) < 1e-11) return;
    if (dot(f, add(add(na, nb), nc)) < 0) { vx(vb, a, na, ca); vx(vb, c, nc, cc); vx(vb, b, nb, cb); } else { vx(vb, a, na, ca); vx(vb, b, nb, cb); vx(vb, c, nc, cc); }
  }
  // 좌우 대칭: fn 이 +x 쪽에 넣은 삼각형을 −x 쪽에도 (감는 방향 뒤집음)
  function sym(vbs, fn) {
    const n0 = vbs.map((v) => v.p.length); fn();
    vbs.forEach((v, k) => { const e = v.p.length; for (let i = n0[k]; i < e; i += 9) for (const j of [0, 6, 3]) { const q = i + j; v.p.push(-v.p[q], v.p[q + 1], v.p[q + 2]); v.n.push(-v.n[q], v.n[q + 1], v.n[q + 2]); v.c.push(v.c[q], v.c[q + 1], v.c[q + 2]); } });
  }
  // 격자 면: P[i][j] · key(i, j) → [VB, 색] 또는 null · 법선은 정점마다 — ci(i) · cj(j, i) 가 참인 줄에서는 나눔(꺾인 선)
  //  sg: 매개 방향(i × j)에 곱할 부호 = 바깥 · cx: x = 0 줄의 법선 x 를 0 으로 (대칭 이음매)
  function surf(P, key, o = {}) {
    const nu = P.length, nv = P[0].length, ci = o.ci || (() => false), cj = o.cj || (() => false), sg = o.sg || 1;
    const nAt = (i, j, i0, j0) => {
      const du = i > 0 && i < nu - 1 && !ci(i) ? sub(P[i + 1][j], P[i - 1][j]) : sub(P[i0 + 1][j], P[i0][j]);
      const dv = j > 0 && j < nv - 1 && !cj(j, i) ? sub(P[i][j + 1], P[i][j - 1]) : sub(P[i][j0 + 1], P[i][j0]);
      let n = cross(du, dv); if (len(n) < 1e-12) n = cross(sub(P[i0 + 1][j0 + 1], P[i0][j0]), sub(P[i0][j0 + 1], P[i0 + 1][j0]));
      n = mul(nrm(n), sg); if (o.cx && Math.abs(P[i][j][0]) < 1e-5) { n[0] = 0; n = nrm(n); } return n;
    };
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      const k = key(i, j); if (!k) continue; const [vb, c] = k;
      const A = P[i][j], B = P[i + 1][j], C = P[i + 1][j + 1], D = P[i][j + 1], nA = nAt(i, j, i, j), nB = nAt(i + 1, j, i, j), nC = nAt(i + 1, j + 1, i, j), nD = nAt(i, j + 1, i, j);
      tri(vb, A, B, C, nA, nB, nC, c, c, c); tri(vb, A, C, D, nA, nC, nD, c, c, c);
    }
  }
  // 회전체(축 x): prof = [[반지름, x], ...] · cols(k) 조각 색 · 법선은 단면 진행 방향의 왼쪽 (−dr, dx) — 바깥을 보려면 −x → +x 로 바깥을 돌아 감
  function latheX(vb, prof, seg, cols, crease = []) {
    const n2 = []; for (let k = 0; k < prof.length - 1; k++) { const dx = prof[k + 1][1] - prof[k][1], dr = prof[k + 1][0] - prof[k][0], L = Math.hypot(dx, dr) || 1; n2.push([-dr / L, dx / L]); }
    const vn = (k, own) => { if (k === 0 || k === prof.length - 1 || crease.includes(k)) return n2[own]; const a = n2[k - 1], b = n2[k], x = a[0] + b[0], y = a[1] + b[1], L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, x0] = prof[k], [r1, x1] = prof[k + 1]; if (Math.abs(r0 - r1) + Math.abs(x0 - x1) < 1e-7) continue;
      const c = typeof cols === 'function' ? cols(k) : cols, na = vn(k, k), nb = vn(k + 1, k);
      for (let s = 0; s < seg; s++) {
        const a0 = s / seg * TAU, a1 = (s + 1) / seg * TAU, P = (r, x, a) => [x, Math.cos(a) * r, Math.sin(a) * r], N = (n, a) => [n[0], Math.cos(a) * n[1], Math.sin(a) * n[1]];
        const A = P(r0, x0, a0), B = P(r1, x1, a0), C = P(r1, x1, a1), D = P(r0, x0, a1);
        tri(vb, A, B, C, N(na, a0), N(nb, a0), N(nb, a1), c, c, c); tri(vb, A, C, D, N(na, a0), N(nb, a1), N(na, a1), c, c, c);
      }
    }
  }
  // 상자 모양 쿠션 (구를 상자 쪽으로 부풀림 — 모서리가 둥근 가죽 쿠션)
  function pillow(vb, x, y, z, sx, sy, sz, col, rx = 0, ry = 0, k = 0.32, seg = 8) {
    const g = new THREE.SphereGeometry(1, seg, Math.max(4, seg * 0.75 | 0)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) for (const ax of ['X', 'Y', 'Z']) { const v = p['get' + ax](i); p['set' + ax](i, Math.sign(v) * Math.pow(Math.abs(v), k)); }
    vb.add(g, mtx(x, y, z, rx, ry, 0, sx, sy, sz), col);
  }
  // 기울어진 판: z·y 두 점 사이 (x0~x1 폭, 두께 th)
  const slab = (vb, x0, x1, za, ya, zb, yb, th, col) => vb.add(new THREE.BoxGeometry(Math.abs(x1 - x0), th, Math.hypot(zb - za, yb - ya)), mtx((x0 + x1) / 2, (ya + yb) / 2, (za + zb) / 2, -Math.atan2(yb - ya, zb - za), 0, 0), col);
  const cylX = (vb, x, y, z, r, w, col, seg = 12) => { const g = new THREE.CylinderGeometry(r, r, w, seg); g.rotateZ(Math.PI / 2); vb.add(g, mtx(x, y, z), col); };
  const cylZ = (vb, x, y, z, r, d, col, seg = 12, rx = 0) => { const g = new THREE.CylinderGeometry(r, r, d, seg); g.rotateX(Math.PI / 2); vb.add(g, mtx(x, y, z, rx, 0, 0), col); };

  // ---------- 표면 매퍼: M(a, b) → [x, y, z] · 법선은 차분으로 (out 쪽) ----------
  function mN(M, a, b, out) { const h = 0.003, n = nrm(cross(sub(M(a + h, b), M(a - h, b)), sub(M(a, b + h), M(a, b - h)))); return dot(n, out) < 0 ? mul(n, -1) : n; }
  //  조각: f(u, v) → [a, b] (u · v ∈ 0..1) · off 만큼 바깥으로 · crown(u, v) 더 볼록하게 (렌즈)
  function patch(vb, M, f, nu, nv, col, out, off = 0.002, crown = null) {
    const G = [];
    for (let i = 0; i <= nu; i++) { const row = []; for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, ab = f(u, v), n = mN(M, ab[0], ab[1], out); row.push([add(M(ab[0], ab[1]), mul(n, off + (crown ? crown(u, v) : 0))), n, typeof col === 'function' ? col(u, v) : col]); } G.push(row); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const A = G[i][j], B = G[i + 1][j], C = G[i + 1][j + 1], D = G[i][j + 1]; tri(vb, A[0], B[0], C[0], A[1], B[1], C[1], A[2], B[2], C[2]); tri(vb, A[0], C[0], D[0], A[1], C[1], D[1], A[2], C[2], D[2]); }
  }
  // 매개: 둥근 사각(초타원 · e = 2 타원, 클수록 사각) — u 각 · v 반지름(r0~r1) / 사각 / 띠
  const disc = (a0, b0, ra, rb, e = 2, r0 = 0, r1 = 1) => (u, v) => { const t = u * TAU, c = Math.cos(t), s = Math.sin(t), q = 2 / e, r = r0 + (r1 - r0) * v; return [a0 + ra * r * Math.sign(c) * Math.pow(Math.abs(c), q), b0 + rb * r * Math.sign(s) * Math.pow(Math.abs(s), q)]; };
  const rect = (a0, a1, b0, b1) => (u, v) => [a0 + (a1 - a0) * u, b0 + (b1 - b0) * v];
  const bandF = (pts, w) => { const n = pts.length - 1; return (u, v) => { const i = Math.min(n - 1, Math.floor(u * n + 1e-9)), t = u * n - i, a = pts[i], b = pts[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1; return [a[0] + tx * t - ty / L * w * (v - 0.5), a[1] + ty * t + tx / L * w * (v - 0.5)]; }; };
  const band = (vb, M, pts, w, col, out, off = 0.0015) => patch(vb, M, bandF(pts, w), pts.length - 1, 1, col, out, off);
  // 관: 점들을 잇는 매끈한 관 (평행 이동 틀 · 이음매 공 없음 · 끝은 납작한 마개)
  function pipe(vb, pts, r, col, seg = 6) {
    const n = pts.length; if (n < 2) return; let nv = null; const R = [];
    for (let i = 0; i < n; i++) {
      const t = nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
      if (!nv) { nv = nrm(cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); } else { nv = nrm(sub(nv, mul(t, dot(nv, t)))); }
      const bv = cross(t, nv), ring = []; for (let k = 0; k < seg; k++) { const a = k / seg * TAU, d = add(mul(nv, Math.cos(a)), mul(bv, Math.sin(a))); ring.push([add(pts[i], mul(d, r)), d]); } R.push(ring);
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg, A = R[i][k], B = R[i + 1][k], C = R[i + 1][k1], D = R[i][k1]; tri(vb, A[0], B[0], C[0], A[1], B[1], C[1], col, col, col); tri(vb, A[0], C[0], D[0], A[1], C[1], D[1], col, col, col); }
    for (const [i, s] of [[0, -1], [n - 1, 1]]) { const t = mul(nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])), s); for (let k = 1; k < seg - 1; k++) tri(vb, R[i][0][0], R[i][k][0], R[i][k + 1][0], t, t, t, col, col, col); }
  }
  // 둥근 몰딩(크롬 · 고무): 매개 점들을 표면 위 off 에 띄운 관
  const trim = (vb, M, pts, r, col, out, off, seg = 5) => pipe(vb, pts.map(([a, b]) => add(M(a, b), mul(mN(M, a, b, out), off))), r, col, seg);
  const lineP = (a, b, n) => { const o = []; for (let i = 0; i <= n; i++) o.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return o; };
  const arcP = (ca, cb, r, t0, t1, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; o.push([ca + Math.cos(t) * r, cb + Math.sin(t) * r]); } return o; };

  // ---------- 지어낸 이름 글자 (2 × 4 칸 획) ----------
  const FONT = {
    A: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 2, 2, 2]], B: [[0, 0, 0, 4], [0, 4, 1.5, 4], [0, 2, 1.6, 2], [0, 0, 1.6, 0], [2, 2.4, 2, 3.6], [2, 0.4, 2, 1.6]], C: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 0, 2, 0]],
    D: [[0, 0, 0, 4], [0, 4, 1.4, 4], [0, 0, 1.4, 0], [2, 0.6, 2, 3.4], [1.4, 4, 2, 3.4], [1.4, 0, 2, 0.6]], E: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 2, 1.5, 2], [0, 0, 2, 0]], G: [[0, 0, 0, 4], [0, 4, 2, 4], [0, 0, 2, 0], [2, 0, 2, 2], [1.1, 2, 2, 2]],
    I: [[1, 0, 1, 4]], L: [[0, 0, 0, 4], [0, 0, 2, 0]], M: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 1, 2.2], [1, 2.2, 2, 4]], N: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 0]], O: [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]],
    P: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2]], R: [[0, 0, 0, 4], [0, 4, 2, 4], [2, 2, 2, 4], [0, 2, 2, 2], [0.8, 2, 2, 0]], S: [[0, 4, 2, 4], [0, 2, 0, 4], [0, 2, 2, 2], [2, 0, 2, 2], [0, 0, 2, 0]],
    V: [[0, 4, 1, 0], [1, 0, 2, 4]], '4': [[0, 4, 0, 1.6], [0, 1.6, 2, 1.6], [1.6, 0, 1.6, 4]], '-': [[0.3, 2, 1.7, 2]], '0': [[0, 0, 0, 4], [2, 0, 2, 4], [0, 4, 2, 4], [0, 0, 2, 0]], '7': [[0, 4, 2, 4], [2, 4, 0.6, 0]], '1': [[1, 0, 1, 4], [0.4, 3.4, 1, 4]],
  };
  //  면 매퍼 M(a, b) 위에 (a0, b0) 가운데로 · dir = 읽는 방향의 a 부호 · h 글자 높이
  function letters(vb, M, str, a0, b0, h, dir, col, out, off = 0.003) {
    const g = h / 4, adv = 3.3 * g, th = 0.8 * g, u0 = -(str.length * adv - 1.3 * g) / 2;
    for (let i = 0; i < str.length; i++) for (const [x0, y0, x1, y1] of FONT[str[i]] || []) {
      const ax = u0 + i * adv + x0 * g, ay = (y0 - 2) * g, bx = u0 + i * adv + x1 * g, by = (y1 - 2) * g, L = Math.hypot(bx - ax, by - ay) || 1, ex = (bx - ax) / L * th / 2, ey = (by - ay) / L * th / 2;
      const p0 = [ax - ex, ay - ey], p1 = [bx + ex, by + ey];
      patch(vb, M, (u, v) => { const px = p0[0] + (p1[0] - p0[0]) * u - ey * (v * 2 - 1), py = p0[1] + (p1[1] - p0[1]) * u + ex * (v * 2 - 1); return [a0 + dir * px, b0 + py]; }, 1, 1, col, out, off);
    }
  }

  // ============================================================
  // 차체 로프트
  //  S = { z0, z1, hw · yb · ySh · yTop (z 키), yM(가장 넓은 높이), tb(텀블홈), tuck, cr(윗면 볼록), yR0(로커 위 · 문 아래), yF, ySp(투톤 경계 · 없으면 그냥 줄),
  //        wheels: [{ z, y, R, inX, flare }], open: [실내 뒤, 실내 앞], yFloor, cabZ: [그린하우스 뒤, 앞] }
  //  단면 줄: 0 바닥 가운데 · 1 바닥 끝 · 2 로커 아래 · 3 로커 옆 · 4 우물 안 · 5 아치 테 · 6 테 볼록 · 7 · 8 투톤 경계 · 9 · 10 · 11 · 12 어깨(꺾임) · 13 어깨 둥글기(창턱)
  //          14~17 윗면(닫힘) 또는 창턱 안 · 도어 트림 아래 · 바닥 끝 · 바닥 가운데(열림)
  // ============================================================
  function bodyKit(S) {
    const hw = mono(S.hw), yb = mono(S.yb), ySh = mono(S.ySh), yTop = mono(S.yTop), yM = S.yM || 0.6, tb = S.tb === undefined ? 0.032 : S.tb, tuck = S.tuck === undefined ? 0.05 : S.tuck, cr = S.cr || 0.014;
    const xs = (z, y) => { const h = hw(z), b = yb(z), s = ySh(z); if (y <= yM) { const t = clamp((yM - y) / Math.max(0.05, yM - b), 0, 1); return h * (1 - tuck * t * t); } const t = clamp((y - yM) / Math.max(0.05, s - yM), 0, 1); return h * (1 - tb * Math.pow(t, 1.5)); };
    const archOf = (z) => S.wheels.findIndex((W) => Math.abs(z - W.z) < W.R - 1e-6);
    const openAt = (z) => !!S.open && z > S.open[0] + 1e-6 && z < S.open[1] - 1e-6;
    function sec(z, a = archOf(z), o = openAt(z)) {
      const b = yb(z), s = ySh(z), top = Math.max(yTop(z), s + 0.03), W = a >= 0 ? S.wheels[a] : null, p = new Array(18), yR0 = Math.max(S.yR0, b + 0.1);
      let yE = yR0; if (W) { const d = z - W.z; yE = Math.max(yR0, W.y + Math.sqrt(Math.max(0, W.R * W.R - d * d))); }
      const yF = Math.min(S.yF || 0.88, s - 0.05), xSh = xs(z, s), inX = W ? W.inX : 9, cl = (x) => Math.min(x, inX), yL = yE + 0.03;
      const ysp = S.ySp ? clamp(S.ySp, yL + 0.02, yF - 0.03) : (yL + yF) / 2;
      p[0] = [0, b]; p[1] = [cl(xs(z, b) - 0.17), b]; p[2] = [cl(xs(z, b + 0.025) - 0.04), b + 0.025]; p[3] = [cl(xs(z, b + 0.075) - 0.008), Math.min(b + 0.075, yE - 0.004)];
      p[4] = [W ? inX : xs(z, yE), yE]; p[5] = [xs(z, yE), yE]; p[6] = [xs(z, yL) + (W ? W.flare : 0), yL];
      for (const [j, y] of [[7, (yL + ysp) / 2], [8, ysp], [9, (ysp + yF) / 2], [10, yF], [11, (yF + s) / 2]]) p[j] = [xs(z, y), y];
      p[12] = [xSh, s]; p[13] = [xSh - 0.03, s + 0.016];
      if (!o) { p[14] = [xSh - 0.1, Math.max(s + 0.018, top - cr * 0.9)]; p[15] = [xSh * 0.72, Math.max(p[14][1], top - cr * 0.55)]; p[16] = [xSh * 0.38, top - cr * 0.18]; p[17] = [0, top]; }
      else {
        const fy = S.yFloor; let xd = xSh - 0.105, yd = fy + 0.12; if (W) { xd = Math.min(xd, inX - 0.015); yd = Math.max(yd, yE + 0.025); }
        p[14] = [xSh - 0.08, s + 0.006]; p[15] = [xd, yd]; p[16] = [xd, fy]; p[17] = [0, fy];
      }
      return { p, a, o, yE, ysp };
    }
    // 옆면 x (z, y) · 윗면 y (z, x)
    function sideX(z, y) { const p = sec(z).p; if (y <= p[2][1]) return p[2][0]; for (let j = 2; j < 14; j++) { const a = p[j], b = p[j + 1]; if (y <= b[1] && b[1] > a[1]) return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]); } return p[14][0]; }
    function topY(z, x) { const p = sec(z, -1, false).p; if (x >= p[12][0]) return p[12][1]; for (let j = 12; j < 17; j++) { const a = p[j], b = p[j + 1]; if (x >= b[0]) return a[1] + (b[1] - a[1]) * (a[0] - x) / Math.max(1e-6, a[0] - b[0]); } return p[17][1]; }
    // 앞(e = 1) · 뒤(−1) 면의 z (x, y): 끝면 안이면 끝 z, 모서리면 옆면이 x 에 닿는 z
    function endZ(e, x, y) {
      const zE = e > 0 ? S.z1 : S.z0; if (sideX(zE, y) >= x) return zE;
      let a = zE, b = zE - e * 0.6; if (sideX(b, y) < x) return b;
      for (let it = 0; it < 24; it++) { const m = (a + b) / 2; if (sideX(m, y) >= x) b = m; else a = m; }
      return (a + b) / 2;
    }
    function rows(lo) {
      const sp = [], st = lo ? 0.24 : 0.1;
      sp.push({ z: S.z0 }, { z: S.z1 }); for (const d of lo ? [0.035, 0.1] : [0.006, 0.02, 0.042, 0.075, 0.12, 0.18]) sp.push({ z: S.z0 + d }, { z: S.z1 - d });
      S.wheels.forEach((W, k) => {
        const n = lo ? 6 : 12; for (let t = 1; t < n; t++) sp.push({ z: W.z - W.R * Math.cos(Math.PI * t / n), a: k });
        sp.push({ z: W.z - W.R, a: -1, cr: 1, ord: 0 }, { z: W.z - W.R, a: k, cr: 1, ord: 1 }, { z: W.z + W.R, a: k, cr: 1, ord: 0 }, { z: W.z + W.R, a: -1, cr: 1, ord: 1 });
      });
      if (S.open && !lo) { const [r, f] = S.open; sp.push({ z: r, o: false, cr: 1, ord: 0 }, { z: r, o: true, cr: 1, ord: 1 }, { z: f, o: true, cr: 1, ord: 0 }, { z: f, o: false, cr: 1, ord: 1 }); }
      for (let z = S.z0 + st; z < S.z1 - st * 0.5; z += st) if (archOf(z) < 0 && !sp.some((q) => Math.abs(q.z - z) < st * 0.35)) sp.push({ z });
      for (const q of sp) { if (q.a === undefined) q.a = archOf(q.z); if (q.o === undefined) q.o = lo ? false : openAt(q.z); }
      return sp.sort((u, v) => u.z - v.z || (u.ord || 0) - (v.ord || 0));
    }
    // 차체 면 짓기 (+x 반쪽 — 부르는 쪽이 sym) · col(ja, jb, A, B, ym, zm) → [VB, 색]
    const CJ = new Set([2, 4, 5, 12]);
    function loft(col, lo) {
      const R = rows(lo), cols = lo ? [0, 2, 4, 5, 8, 10, 12, 13, 15, 17] : [...Array(18).keys()], SC = R.map((r) => sec(r.z, r.a, r.o));
      const P = R.map((r, i) => cols.map((j) => [SC[i].p[j][0], SC[i].p[j][1], r.z]));
      surf(P, (i, k) => col(cols[k], cols[k + 1], SC[i], SC[i + 1], (P[i][k][1] + P[i][k + 1][1] + P[i + 1][k][1] + P[i + 1][k + 1][1]) / 4, (R[i].z + R[i + 1].z) / 2),
        { sg: -1, ci: (i) => !!R[i].cr, cj: (k, i) => CJ.has(cols[k]) || (cols[k] === 14 && i !== undefined && R[i].o), cx: true });
      // 앞뒤 끝면: 가로 띠 (단면 점 사이 높이마다 x = 0 까지) — 투톤 경계가 또렷하게
      for (const [i, dz] of [[0, -1], [R.length - 1, 1]]) {
        const ring = P[i], n = [0, 0, dz];
        for (let k = 0; k < ring.length - 1; k++) {
          const a = ring[k], b = ring[k + 1]; if (b[1] - a[1] < 1e-5) continue; const [vb, c] = col(cols[k], cols[k + 1], SC[i], SC[i], (a[1] + b[1]) / 2, a[2]);
          const a0 = [0, a[1], a[2]], b0 = [0, b[1], b[2]]; tri(vb, a0, a, b, n, n, n, c, c, c); tri(vb, a0, b, b0, n, n, n, c, c, c);
        }
      }
    }
    return { S, xs, sec, sideX, topY, endZ, loft, yb, ySh, yTop, hw, archOf };
  }

  // ============================================================
  // 그린하우스 로프트 (벨트 = 차체 줄 13)
  //  C = { zc 앞 유리 아래 · zRF 지붕 앞 · zRR 지붕 뒤 · zd 뒤 유리 아래 · yR 지붕 선(z 키) · cr 지붕 볼록 · th 옆 유리 기울기 · gap 유리 위 ~ 지붕 선
  //        zB · bw B 필러 · zQ [쿼터 칸막이] · zCq 옆 유리 뒤 끝 · key(줄, zm) → [VB, 색] · head 안쪽 천장 색 · inner VB }
  //  단면 줄: 0 벨트 · 1 유리 아래(크롬 벨트 위) · 2 유리 위 · 3 창틀 크롬 위 · 4 지붕 옆 · 5 · 6 · 7 지붕 가운데
  // ============================================================
  function cabinKit(K, C) {
    const yR = mono(C.yR), cr = C.cr || 0.03, th = C.th || 0.27, gap = C.gap || 0.075;
    const wB = (z) => K.xs(z, K.ySh(z)) - 0.03, yB = (z) => K.ySh(z) + 0.016;
    function sec(z) {
      const b = yB(z), w = wB(z), r = yR(z), y2 = Math.max(b + 0.034, r - gap), w2 = w - th * (y2 - b), y3 = Math.max(y2, Math.min(y2 + 0.026, r - 0.014)), y4 = Math.max(y3, r - 0.014), wr = w2 - 0.028;
      return [[w, b], [w - 0.004, b + 0.032], [w2, y2], [w2 - 0.009, y3], [wr, y4], [wr * 0.8, Math.max(y4, r + cr * 0.55)], [wr * 0.42, Math.max(y4, r + cr * 0.88)], [0, Math.max(y4, r + cr)]];
    }
    // 옆 유리 면의 x (z, y) — 필러 장식을 붙일 때
    const sideX = (z, y) => { const p = sec(z); const t = clamp((y - p[1][1]) / Math.max(1e-4, p[2][1] - p[1][1]), 0, 1); return p[1][0] + (p[2][0] - p[1][0]) * t; };
    function rows(lo) {
      const zs = [C.zd, C.zc, C.zRF, C.zRR, C.zCq, C.zB - C.bw, C.zB + C.bw, ...(C.zQ || []), ...(C.extraZ || [])];
      const fill = (a, b, st) => { const n = Math.max(1, Math.round((b - a) / st)); for (let i = 1; i < n; i++) zs.push(a + (b - a) * i / n); };
      if (lo) { fill(C.zd, C.zRR, 0.2); fill(C.zRR, C.zRF, 0.5); fill(C.zRF, C.zc, 0.2); }
      else { fill(C.zd, C.zRR, 0.065); fill(C.zRR, C.zRF, 0.2); fill(C.zRF, C.zc, 0.06); }
      const u = [...new Set(zs.map((z) => Math.round(z * 1e4) / 1e4))].filter((z) => z >= C.zd - 1e-6 && z <= C.zc + 1e-6).sort((a, b) => a - b);
      return u.filter((z, i) => i === 0 || z - u[i - 1] > 0.004);
    }
    function loft(lo) {
      const R = rows(lo), cols = lo ? [0, 2, 4, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7], SC = R.map((z) => sec(z));
      const P = R.map((z, i) => cols.map((j) => [SC[i][j][0], SC[i][j][1], z]));
      const keyOf = (i, k) => C.key(cols[k], (R[i] + R[i + 1]) / 2, lo, cols[k + 1]);
      surf(P, keyOf, { sg: -1, cj: (k) => [1, 2, 4].includes(cols[k]), cx: true });
      if (lo || !C.inner) return;
      // 안쪽 천장 · 필러 안쪽: 유리가 아닌 칸만, 2 cm 안으로 (밖에서 유리 너머로 보이는 실내 천장)
      const Q = SC.map((s, i) => s.map((p, j) => { const a = s[Math.max(0, j - 1)], b = s[Math.min(s.length - 1, j + 1)], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1; return [p[0] - ty / L * 0.02, p[1] + tx / L * 0.02, R[i]]; }));
      surf(Q, (i, j) => { if (j < 1) return null; const k = keyOf(i, j); return k && k[0] !== C.glassVB ? [C.inner, C.head] : null; }, { sg: 1, cx: true });
    }
    return { sec, sideX, loft, yR, wB, yB };
  }

  // ============================================================
  // 바퀴: 둥근 옆벽 타이어(화이트월 띠 선택) + 깊은 림(테 · 어두운 통 · 디스크 로터 · 바퀴살 · 허브 캡) — 같은 메시를 양쪽에 쓰므로 양면
  //  o = { R, W, ri(림 반지름), n 바퀴살 수, twin 쌍살, spC 바퀴살 색, lipC 테 색, capC, emb 캡 무늬 색, wall 화이트월 색 }
  // ============================================================
  function wheelGeos(o) {
    const { R, W } = o, h = W / 2, ri = o.ri, T = new VB(), M = new VB(), seg = 22;
    const prof = [[ri, -h * 0.84], [ri + 0.014, -h * 0.97], [R * 0.86, -h], [R * 0.955, -h * 0.93], [R * 0.997, -h * 0.76], [R, -h * 0.25], [R, h * 0.25], [R * 0.997, h * 0.76], [R * 0.955, h * 0.93], [R * 0.86, h], [ri + 0.014, h * 0.97], [ri, h * 0.84]];
    const TC = 0x1c1c1e, TR = 0x141415;
    if (o.wall) {   // 화이트월: 옆벽 가운데 띠
      const w0 = ri + (R - ri) * 0.3, w1 = ri + (R - ri) * 0.62, pr = [[ri, -h * 0.84], [ri + 0.014, -h * 0.97], [w0, -h * 0.995], [w1, -h], [R * 0.86, -h], [R * 0.955, -h * 0.93], [R * 0.997, -h * 0.76], [R, -h * 0.25], [R, h * 0.25], [R * 0.997, h * 0.76], [R * 0.955, h * 0.93], [R * 0.86, h], [w1, h], [w0, h * 0.995], [ri + 0.014, h * 0.97], [ri, h * 0.84]];
      latheX(T, pr, seg, (k) => (k === 2 || k === 12 ? o.wall : k >= 6 && k <= 8 ? TR : TC));
    } else latheX(T, prof, seg, (k) => (k >= 4 && k <= 6 ? TR : TC));
    for (const sd of [1, -1]) {
      const X = (t) => sd * h * t;
      // 테(바깥 립) — 반짝이는 띠, 안쪽 어두운 통 (안을 보는 면)
      latheX(M, sd < 0 ? [[ri - 0.018, X(0.8)], [ri - 0.004, X(0.9)], [ri + 0.008, X(0.9)], [ri + 0.012, X(0.84)]] : [[ri + 0.012, X(0.84)], [ri + 0.008, X(0.9)], [ri - 0.004, X(0.9)], [ri - 0.018, X(0.8)]], 20, o.lipC, [1, 2]);
      latheX(M, sd > 0 ? [[ri - 0.02, X(0.8)], [ri - 0.022, X(0.05)]] : [[ri - 0.022, X(0.05)], [ri - 0.02, X(0.8)]], 18, 0x18191b);
      { const g = new THREE.CircleGeometry(ri - 0.02, 18); g.rotateY(sd * Math.PI / 2); M.add(g, mtx(X(0.04), 0, 0), 0x0d0d0e); }
      // 디스크 로터 + 모자
      { const g = new THREE.RingGeometry(0.075, Math.min(ri * 0.86, 0.23), 16, 1); g.rotateY(sd * Math.PI / 2); M.add(g, mtx(X(0.2), 0, 0), 0x7c8086); const g2 = new THREE.CircleGeometry(0.075, 12); g2.rotateY(sd * Math.PI / 2); M.add(g2, mtx(X(0.24), 0, 0), 0x3a3c40); }
      // 바퀴살 (허브 → 테, 바깥으로 오목하게 나옴 · 끝이 가늘어짐)
      const xh = X(0.6), xl = X(0.86), rh = 0.068, rl = ri - 0.014;
      for (let i = 0; i < o.n; i++) for (const off of o.twin ? [-o.twin, o.twin] : [0]) {
        const a = i / o.n * TAU + off, a2 = a + (o.sweep || 0), cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(a2), sB = Math.sin(a2), w0 = o.w0 || 0.014, w1 = o.w1 || 0.009, d = 0.012;
        const at = (x, r, c, s, w, dz) => [x + sd * dz, c * r - s * w, s * r + c * w];
        const A0 = at(xh, rh, cA, sA, -w0, 0), A1 = at(xh, rh, cA, sA, w0, 0), B0 = at(xl, rl, cB, sB, -w1, 0), B1 = at(xl, rl, cB, sB, w1, 0);
        const A2 = at(xh, rh, cA, sA, -w0, -d), A3 = at(xh, rh, cA, sA, w0, -d), B2 = at(xl, rl, cB, sB, -w1, -d), B3 = at(xl, rl, cB, sB, w1, -d);
        const fN = nrm(cross(sub(B0, A0), sub(A1, A0))), nF = dot(fN, [sd, 0, 0]) < 0 ? mul(fN, -1) : fN;
        tri(M, A0, B0, B1, nF, nF, nF, o.spC, o.spC, o.spC); tri(M, A0, B1, A1, nF, nF, nF, o.spC, o.spC, o.spC);
        for (const [p, q, p2, q2, sgn] of [[A0, B0, A2, B2, -1], [A1, B1, A3, B3, 1]]) { const n0 = [0, -sA * sgn, cA * sgn], ns = nrm(add(n0, mul(nF, 0.25))); tri(M, p, q, q2, ns, ns, ns, o.spD, o.spD, o.spD); tri(M, p, q2, p2, ns, ns, ns, o.spD, o.spD, o.spD); }
      }
      // 허브 · 캡 · 무늬
      { const g = new THREE.CylinderGeometry(rh + 0.004, rh + 0.01, 0.024, 16, 1, true); g.rotateZ(-sd * Math.PI / 2); M.add(g, mtx(X(0.6) - sd * 0.006, 0, 0), o.spC); }
      { const g = new THREE.CircleGeometry(rh * 0.82, 16); g.rotateY(sd * Math.PI / 2); M.add(g, mtx(X(0.6) + sd * 0.006, 0, 0), o.capC); }
      { const g = new THREE.CircleGeometry(rh * 0.42, 4); g.rotateY(sd * Math.PI / 2); M.add(g, mtx(X(0.6) + sd * 0.008, 0, 0), o.emb); }
    }
    const tire = T.build(), rim = M.build();
    // 멀리서: 타이어 원기둥 + 양옆 휠 색 원판 (휠 메시는 숨김)
    const L = new VB(), ct = new THREE.CylinderGeometry(R, R, W * 0.96, 12, 1, true); ct.rotateZ(Math.PI / 2); L.add(ct, null, TC);
    for (const s of [1, -1]) { const g = new THREE.CircleGeometry(R * 0.97, 12); g.rotateY(s * Math.PI / 2); L.add(g, mtx(s * h * 0.96, 0, 0), s ? o.loC : o.loC); const g2 = new THREE.RingGeometry(ri * 1.03, R * 0.97, 12, 1); g2.rotateY(s * Math.PI / 2); L.add(g2, mtx(s * h * 0.965, 0, 0), o.wall || TC); }
    tire.userData.lo = L.build(); rim.userData.lo = 0;
    return { tire, rim };
  }
  // 브레이크 캘리퍼 (차체에 고정 · 디스크 위 뒤쪽)
  function calipers(vb, wheels, col) { for (const [x, y, z] of wheels) { const s = Math.sign(x), a = 0.8; vb.add(new THREE.BoxGeometry(0.045, 0.06, 0.13), mtx(x - s * 0.045, y + Math.cos(a) * 0.16, z - Math.sin(a) * 0.16, -a, 0, 0), col); } }

  // ============================================================
  // 실내 (유리 너머로 보임): 대시보드 · 계기판 · 가운데 화면 · 송풍구 · 장식 띠 · 센터 콘솔 · 앞좌석 둘 · 뒷좌석 · 도어 팔걸이 · 핸들 · 실내 거울
  //  I = { V(키 묶음), seat, pipe(테두리), dash, dashTop, wood(장식), metal, carpet, rear: 'bench' | 'vip', head, yHead(천장 아래), dashZ, sov }
  // ============================================================
  function interior(I) {
    const { matte, chrome } = I.V, SE = I.seat, PI2 = I.pipe, DK = I.dash, MT = I.metal;
    // 대시보드 몸통 (옆 윤곽을 폭만큼) + 위 패드 + 앞 장식 띠 + 송풍구
    { const pr = [[0.98, 0.6], [0.62, 0.6], [0.56, 0.7], [0.545, 0.83], [0.565, 0.915], [0.64, 0.955], [0.8, 0.97], [0.98, 0.975]], s = new THREE.Shape(pr.map(([z, y]) => new THREE.Vector2(z, y)));
      const g = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(0.8, 0, 0); matte.add(g, null, DK);
      pillow(matte, 0, 0.958, 0.62, 0.79, 0.022, 0.05, I.dashTop, 0, 0, 0.3, 8);
      slab(matte, -0.78, 0.78, 0.548, 0.8, 0.545, 0.855, 0.012, I.wood); chrome.box(-0.78, 0.856, 0.538, 0.78, 0.862, 0.552, MT); chrome.box(-0.78, 0.795, 0.538, 0.78, 0.8, 0.552, MT);
      for (const x of [-0.66, -0.12, 0.12, 0.66]) { matte.box(x - 0.06, 0.81, 0.538, x + 0.06, 0.845, 0.546, 0x0b0b0c); for (let k = 0; k < 3; k++) chrome.box(x - 0.058, 0.817 + k * 0.01, 0.536, x + 0.058, 0.819 + k * 0.01, 0.54, MT); } }
    // 계기판 · 가운데 화면 (엡실론은 efx 화면이 그 앞에 뜸)
    if (I.sov) {
      for (const [x, y, z, w, hh, rx] of I.panels) { const n = [0, Math.sin(rx), -Math.cos(rx)], by = y - Math.cos(rx) * hh / 2, bz = z - Math.sin(rx) * hh / 2; matte.box(x - w * 0.42, 0.94, bz - 0.035, x + w * 0.42, by + 0.01, bz + 0.01, 0x0a0a0c); matte.add(new THREE.BoxGeometry(w + 0.03, hh + 0.03, 0.02), mtx(x - n[0] * 0.014, y - n[1] * 0.014, z - n[2] * 0.014, rx, 0, 0), 0x050608); chrome.add(new THREE.BoxGeometry(w + 0.036, hh + 0.036, 0.012), mtx(x - n[0] * 0.022, y - n[1] * 0.022, z - n[2] * 0.022, rx, 0, 0), MT); }
    } else {
      pillow(matte, 0.4, 0.975, 0.63, 0.2, 0.05, 0.1, DK, 0, 0, 0.35, 8);   // 계기판 덮개
      for (const dx of [-0.075, 0.075]) { const c = [0.4 + dx, 0.93, 0.575]; matte.add(new THREE.CircleGeometry(0.052, 16).rotateY(Math.PI).rotateX(-0.25), mtx(...c), 0x0c0d10); chrome.add(new THREE.TorusGeometry(0.054, 0.005, 4, 18), mtx(c[0], c[1], c[2] - 0.002, -0.25, 0, 0), MT); matte.box(c[0] - 0.003, c[1], c[2] - 0.006, c[0] + 0.003, c[1] + 0.04, c[2] - 0.004, 0xe8e2d4, -0.25); }
      matte.add(new THREE.BoxGeometry(0.3, 0.13, 0.015), mtx(0, 0.905, 0.555, -0.3, 0, 0), 0x0d141c); chrome.add(new THREE.BoxGeometry(0.31, 0.14, 0.008), mtx(0, 0.905, 0.562, -0.3, 0, 0), MT);
      chrome.add(new THREE.TorusGeometry(0.03, 0.004, 4, 16), mtx(0, 0.765, 0.545), MT); matte.add(new THREE.CircleGeometry(0.03, 14).rotateY(Math.PI), mtx(0, 0.765, 0.544), 0xf0ebe0);   // 아날로그 시계
    }
    // 센터 콘솔: 앞 스택 · 터널 · 팔걸이 · 변속 레버
    matte.box(-0.13, 0.3, 0.42, 0.13, 0.78, 0.6, DK); slab(matte, -0.12, 0.12, 0.1, 0.62, 0.44, 0.7, 0.03, I.wood);
    matte.box(-0.11, 0.28, -0.72, 0.11, 0.6, 0.42, DK); pillow(matte, 0, 0.625, -0.5, 0.1, 0.03, 0.2, SE, 0, 0, 0.3, 6);
    chrome.add(new THREE.SphereGeometry(0.028, 10, 7), mtx(0, 0.69, 0.24, 0, 0, 0, 1, 0.8, 1.3), I.sov ? 0xe8f0ff : MT); tube(matte, [0, 0.62, 0.24], [0, 0.68, 0.24], 0.012, DK, 6);
    // 앞좌석
    for (const xc of [0.4, -0.4]) {
      matte.box(xc - 0.1, 0.27, -0.3, xc + 0.1, 0.39, -0.02, 0x161618);   // 좁은 받침 (뒷사람 발이 좌석 밑으로)
      pillow(matte, xc, 0.43, -0.22, 0.245, 0.046, 0.26, SE, -0.07, 0, 0.32, 8); for (const s of [1, -1]) pillow(matte, xc + s * 0.21, 0.45, -0.24, 0.045, 0.06, 0.24, PI2 === SE ? SE : PI2, -0.07, 0, 0.4, 6);
      pillow(matte, xc, 0.8, -0.575, 0.24, 0.34, 0.065, SE, -0.2, 0, 0.3, 8); for (const s of [1, -1]) pillow(matte, xc + s * 0.205, 0.8, -0.545, 0.045, 0.32, 0.06, PI2 === SE ? SE : PI2, -0.2, 0, 0.4, 6);
      pillow(matte, xc, 1.235, -0.665, 0.12, 0.075, 0.05, SE, -0.12, 0, 0.35, 8); for (const s of [1, -1]) tube(chrome, [xc + s * 0.06, 1.12, -0.638], [xc + s * 0.06, 1.17, -0.652], 0.006, MT, 4);
      // 등받이 뒷판 (뒷좌석에서 보임) — 엡실론: 뒷좌석 화면
      slab(matte, xc - 0.22, xc + 0.22, -0.65, 0.5, -0.71, 1.1, 0.012, I.back || DK);
      if (I.sov) { matte.add(new THREE.BoxGeometry(0.24, 0.15, 0.008), mtx(xc, 0.92, -0.69, -0.2, Math.PI, 0), 0x07080c); chrome.add(new THREE.BoxGeometry(0.25, 0.16, 0.004), mtx(xc, 0.92, -0.686, -0.2, Math.PI, 0), MT); }
    }
    // 뒷좌석
    if (I.rear === 'vip') {
      for (const xc of [0.4, -0.4]) {
        pillow(matte, xc, 0.38, -1.2, 0.25, 0.075, 0.26, SE, -0.06, 0, 0.32, 8); for (const s of [1, -1]) pillow(matte, xc + s * 0.215, 0.43, -1.2, 0.045, 0.07, 0.25, PI2, -0.06, 0, 0.4, 6);
        pillow(matte, xc, 0.79, -1.5, 0.25, 0.33, 0.075, SE, -0.26, 0, 0.3, 8); for (const s of [1, -1]) pillow(matte, xc + s * 0.215, 0.79, -1.47, 0.045, 0.31, 0.07, PI2, -0.26, 0, 0.4, 6);
        pillow(matte, xc, 1.16, -1.64, 0.14, 0.085, 0.06, SE, -0.2, 0, 0.32, 8);
        pillow(matte, xc, 0.279, -0.46, 0.17, 0.01, 0.14, 0x2a2620, 0, 0, 0.35, 6);   // 발 매트
      }
      matte.box(-0.14, 0.28, -1.55, 0.14, 0.6, -0.86, DK); slab(matte, -0.13, 0.13, -1.5, 0.61, -0.92, 0.61, 0.02, I.wood); chrome.box(-0.135, 0.6, -0.935, 0.135, 0.625, -0.915, MT); chrome.box(-0.135, 0.6, -1.5, 0.135, 0.625, -1.48, MT);
      for (const x of [-0.06, 0.06]) { chrome.add(new THREE.CylinderGeometry(0.012, 0.014, 0.1, 8), mtx(x, 0.66, -1.25), MT); chrome.add(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), mtx(x, 0.62, -1.25), MT); }   // 잔 받침 · 병
    } else {
      pillow(matte, 0, 0.38, -1.2, 0.66, 0.075, 0.26, SE, -0.06, 0, 0.3, 10);
      pillow(matte, 0, 0.78, -1.52, 0.66, 0.34, 0.075, SE, -0.24, 0, 0.3, 10);
      for (const xc of [0.4, -0.4]) { pillow(matte, xc, 0.79, -1.475, 0.2, 0.3, 0.03, PI2, -0.24, 0, 0.4, 6); pillow(matte, xc, 1.15, -1.63, 0.13, 0.08, 0.055, SE, -0.2, 0, 0.32, 8); }
      pillow(matte, 0, 0.58, -1.36, 0.1, 0.035, 0.18, SE, 0, 0, 0.35, 6); slab(matte, -0.08, 0.08, -1.25, 0.62, -1.47, 0.62, 0.008, I.wood);   // 가운데 팔걸이
    }
    // 도어 팔걸이 · 장식 띠 (앞문 · 뒷문)
    for (const s of [1, -1]) for (const [z0, z1] of [[-0.55, 0.45], [-1.15, -0.68]]) { const x = s * (I.doorX - 0.03); pillow(matte, x, 0.62, (z0 + z1) / 2, 0.035, 0.025, (z1 - z0) / 2, SE, 0, 0, 0.35, 6); matte.box(x - 0.004, 0.79, z0, x + 0.004, 0.81, z1, I.wood); chrome.box(x - 0.006, 0.715, (z0 + z1) / 2 + 0.06, x + 0.006, 0.73, (z0 + z1) / 2 + 0.16, MT); }
    // 핸들: WHEEL.sedan 고리 그대로 (운전자 손) + 바퀴살 · 허브 · 기둥
    const W0 = [0.4, 0.98, 0.42], T = -0.45, ct = Math.cos(T), st = Math.sin(T), wp = (x, y, z) => [W0[0] + x, W0[1] + y * ct - z * st, W0[2] + y * st + z * ct];
    matte.add(new THREE.TorusGeometry(0.17, 0.019, 7, 30), mtx(...W0, T, 0, 0), I.wheelC || 0x161617);
    if (I.wheelWood) chrome.add(new THREE.TorusGeometry(0.17, 0.0195, 7, 12, Math.PI * 0.55), mtx(...W0, T, 0, Math.PI * 0.225), I.wheelWood);
    for (const a of I.sov ? [0, Math.PI] : [0, Math.PI, -Math.PI / 2]) tube(chrome, wp(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.022), wp(Math.cos(a) * 0.155, Math.sin(a) * 0.155, 0), 0.011, MT, 5);
    { const g = new THREE.CylinderGeometry(0.056, 0.06, 0.045, 14); g.rotateX(Math.PI / 2); matte.add(g, mtx(...wp(0, 0, 0.022), T, 0, 0), DK); const e = new THREE.CircleGeometry(0.02, 4); e.rotateY(Math.PI); chrome.add(e, mtx(...wp(0, 0, -0.002), T, 0, 0), MT); }
    tube(matte, wp(0, 0, 0.04), [0.4, 0.86, 0.6], 0.03, DK, 8);
    // 실내 거울 (천장 앞)
    tube(matte, [0, I.yHead, 0.24], [0, I.yHead - 0.05, 0.27], 0.008, 0x111214, 4); matte.box(-0.12, I.yHead - 0.1, 0.268, 0.12, I.yHead - 0.045, 0.282, 0x141517); matte.box(-0.112, I.yHead - 0.094, 0.264, 0.112, I.yHead - 0.051, 0.268, 0x4a525c);
  }

  // ============================================================
  // 엠버서더 L — 긴 보닛의 롱 휠베이스 이그제큐티브 세단
  //  곧게 선 크롬 테 그릴(가는 가로 바 6개 + 가운데 세로 바 + 문장) · 가늘고 긴 전조등(프로젝터 둘 + 위 주간등 + 호박색 깜빡이) · 크롬 범퍼 날 · 안개등
  //  크롬 벨트 · 창틀 · 문 손잡이 · 로커 몰딩 · 앞 펜더 크롬 숨구멍 · 문틈 · 보닛 · 트렁크 틈 · 뒤 가로 빛 띠로 이어진 테일램프 · 트렁크 글자 · 쌍 배기구
  //  골드: 샴페인 도장 + 어두운 지붕 · 크림 가죽 / 블랙: 오닉스 + 코냑 가죽
  // ============================================================
  function buildAmbassador(sk) {
    const P = sk.paint, RF = sk.roof !== undefined ? sk.roof : P, CR = 0xe4e8eb, DK = 0x0b0c0d, gold = lum(P) > 0.4;
    const WR = 0.39, WW = 0.27, WX = 0.8, wheels = [[WX, WR, 1.5, 1], [-WX, WR, 1.5, 1], [WX, WR, -1.48, 0], [-WX, WR, -1.48, 0]];
    const mk = () => ({ gloss: new VB(), matte: new VB(), sglass: new VB(), chrome: new VB(), lamp: new VB(), tail: new VB() }), V = mk(), L = mk();
    const SEAT = gold ? 0xd9ccb2 : 0x8a4f2a, PIPE = gold ? 0x8a6a48 : 0x5a3218, WOOD = gold ? 0x6a3f22 : 0x3a2214, CAB = 0x17181a, GL = 0x8e9eaa;
    const K = bodyKit({ z0: -2.36, z1: 2.4,
      hw: [[-2.36, 0.84], [-2.3, 0.905], [-2.18, 0.935], [-1.9, 0.948], [-1.0, 0.95], [1.0, 0.95], [1.9, 0.946], [2.18, 0.925], [2.32, 0.885], [2.4, 0.82]],
      yb: [[-2.36, 0.42], [-2.26, 0.35], [-2.0, 0.28], [1.95, 0.28], [2.25, 0.33], [2.4, 0.37]],
      ySh: [[-2.36, 0.955], [-2.15, 0.985], [-1.0, 0.985], [0.6, 0.975], [1.5, 0.955], [2.1, 0.93], [2.4, 0.895]],
      yTop: [[-2.36, 0.975], [-2.28, 1.01], [-2.0, 1.024], [-1.6, 1.025], [0.9, 1.02], [1.3, 1.005], [2.0, 0.975], [2.3, 0.955], [2.4, 0.93]],
      tb: 0.03, tuck: 0.05, cr: 0.016, yR0: 0.43, yF: 0.88, yFloor: 0.27, open: [-1.66, 0.84],
      wheels: [[1.5], [-1.48]].map(([z]) => ({ z, y: WR, R: WR + 0.058, inX: WX - WW / 2 - 0.03, flare: 0.012 })) });
    const C = cabinKit(K, { zc: 1.0, zRF: 0.3, zRR: -1.28, zd: -1.9, cr: 0.03, th: 0.27, gap: 0.075, zB: -0.6, bw: 0.045, zQ: [-1.2, -1.16], zCq: -1.58,
      yR: [[-1.9, 0.99], [-1.78, 1.12], [-1.58, 1.3], [-1.4, 1.42], [-1.25, 1.462], [-0.6, 1.488], [0.0, 1.482], [0.3, 1.458], [0.45, 1.4], [0.7, 1.245], [0.9, 1.1], [1.0, 1.01]],
      inner: V.matte, head: gold ? 0xd8d0c0 : 0x3a3631, glassVB: V.sglass,
      key: (k, z, lo) => {
        const T = lo ? L : V, ws = z > 0.3, bl = z < -1.28, dlo = z > -1.58, bp = Math.abs(z + 0.6) < 0.045, qd = z > -1.2 && z < -1.16, paint = [T.gloss, P], roof = [T.gloss, RF], glass = [T.sglass, GL];
        if (lo) { if (k === 0) return dlo ? glass : paint; if (k === 2) return ws || bl ? paint : roof; if (ws) return glass; if (bl) return k === 4 ? paint : glass; return roof; }
        if (k === 0) return dlo && !lo ? [T.chrome, CR] : paint;
        if (k === 1) return !dlo ? paint : bp ? [T.gloss, 0x0a0a0b] : qd ? [T.chrome, CR] : glass;
        if (k === 2) return dlo && !lo ? [T.chrome, CR] : dlo ? glass : paint;
        if (k === 3) return ws || bl ? paint : roof;
        if (ws) return glass; if (bl) return k === 4 ? paint : glass; return roof;
      } });
    const bodyCol = (T) => (ja, jb, A, B, ym, zm) => {
      if (jb <= 2) return [T.matte, 0x0e0f10];
      if ((A.a >= 0 || B.a >= 0) && jb <= 5) return [T.matte, 0x0a0a0b];
      if (ja >= 13 && zm > -1.9 && zm < 1.0) {
        if ((A.o || B.o) && !(A.o && B.o)) return [T.matte, CAB];
        if (A.o) return [T.matte, ja === 13 ? (gold ? SEAT : 0x2a1c14) : ja === 14 ? (gold ? 0xb8a688 : 0x2c241e) : ja === 15 ? 0x1e1c1a : 0x1a1918];
        return [T.matte, CAB];
      }
      return [T.gloss, P];
    };
    sym(Object.values(V), () => { K.loft(bodyCol(V), false); C.loft(false); });
    sym(Object.values(L), () => { K.loft(bodyCol(L), true); C.loft(true); });
    const FR = (x, y) => [x, y, K.endZ(1, x, y)], RR = (x, y) => [x, y, K.endZ(-1, x, y)], SD = (z, y) => [K.sideX(z, y), y, z], TP = (z, x) => [x, K.topY(z, x), z];
    const oF = [0, 0, 1], oR = [0, 0, -1], oS = [1, 0, 0], oT = [0, 1, 0], z1 = 2.4, z0 = -2.36;
    sym([V.gloss, V.matte, V.chrome, V.lamp, V.tail, V.sglass], () => {
      // ----- 앞: 그릴 (반쪽) -----
      const gx = 0.34, gy0 = 0.47, gy1 = 0.82, rc = 0.05;
      V.matte.box(0, gy0, z1, gx, gy1, z1 + 0.012, 0x08090a);
      const outl = [[0, gy1], ...arcP(gx - rc, gy1 - rc, rc, Math.PI / 2, 0, 4), ...arcP(gx - rc, gy0 + rc, rc, 0, -Math.PI / 2, 4), [0, gy0]].map(([x, y]) => [x, y, z1 + 0.024]);
      pipe(V.chrome, outl, 0.017, CR, 8);
      for (let i = 0; i < 6; i++) { const y = gy0 + 0.04 + i * 0.054; V.chrome.box(0, y - 0.007, z1 + 0.012, gx - 0.02, y + 0.007, z1 + 0.03, CR); V.matte.box(0, y - 0.02, z1 + 0.012, gx - 0.02, y - 0.008, z1 + 0.02, 0x141517); }
      V.chrome.box(0, gy0, z1 + 0.014, 0.012, gy1, z1 + 0.036, CR);
      // 보닛 앞 끝 · 틈
      band(V.matte, FR, lineP([0, 0.855], [0.78, 0.86], 10), 0.005, 0x050505, oF, 0.0012);
      band(V.matte, TP, [[z1 - 0.01, 0.78], [2.2, 0.79], [1.8, 0.8], [1.4, 0.8], [1.03, 0.79]], 0.005, 0x050505, oT, 0.0012);
      band(V.matte, TP, lineP([1.03, 0], [1.03, 0.79], 8), 0.005, 0x050505, oT, 0.0012);
      // 카울(앞 유리 아래 검은 판) · 와이퍼
      patch(V.matte, TP, rect(0.99, 1.06, 0, 0.8), 1, 6, 0x101112, oT, 0.003);
      for (const xw of [0.08, 0.62]) { const a = [xw, K.topY(1.06, xw) + 0.01, 1.07]; tube(V.matte, a, [xw - 0.44, a[1] + 0.02, 1.075], 0.007, 0x0c0c0d, 4); }
      // ----- 전조등: 어두운 하우징 · 크롬 반사경 · 프로젝터 둘 · 위 주간등 띠 · 호박색 깜빡이 · 볼록한 커버 -----
      const hx0 = 0.4, hx1 = 0.79, hy0 = 0.705, hy1 = 0.81;   // 앞면 안에서 (모서리를 감으면 차체가 뚫고 나옴)
      patch(V.matte, FR, disc((hx0 + hx1) / 2, (hy0 + hy1) / 2, (hx1 - hx0) / 2, (hy1 - hy0) / 2, 7, 0, 1), 20, 1, 0x0a0b0d, oF, 0.002);
      patch(V.chrome, FR, rect(hx0 + 0.03, hx1 - 0.05, hy0 + 0.018, hy1 - 0.035), 6, 1, 0x9aa0a6, oF, 0.004);
      for (const [x, r] of [[0.475, 0.03], [0.565, 0.03]]) { patch(V.chrome, FR, disc(x, 0.748, r + 0.008, r + 0.008, 2, 0.75, 1), 14, 1, CR, oF, 0.006); patch(V.lamp, FR, disc(x, 0.748, r, r, 2, 0, 1), 14, 1, 0xffffff, oF, 0.008, (u, v) => 0.004 * (1 - v * v)); }
      band(V.lamp, FR, lineP([hx0 + 0.02, 0.796], [hx1 - 0.02, 0.796], 10), 0.012, 0xffffff, oF, 0.007);
      band(V.lamp, FR, [[hx1 - 0.02, 0.796], [hx1 - 0.014, 0.77], [hx1 - 0.018, 0.738]], 0.011, 0xffffff, oF, 0.007);
      patch(V.matte, FR, rect(0.63, hx1 - 0.04, 0.716, 0.734), 4, 1, 0xc87418, oF, 0.006);
      patch(V.matte, SD, disc(2.24, 0.75, 0.045, 0.011, 6, 0, 1), 8, 1, 0xd88420, oS, 0.003);   // 옆 표시등
      patch(V.sglass, FR, disc((hx0 + hx1) / 2, (hy0 + hy1) / 2, (hx1 - hx0) / 2 + 0.004, (hy1 - hy0) / 2 + 0.004, 7, 0, 1), 20, 2, 0xd8e2ea, oF, 0.01, (u, v) => 0.008 * (1 - v * v));
      trim(V.chrome, FR, [...lineP([hx0 + 0.04, hy0 - 0.01], [hx1 - 0.06, hy0 - 0.012], 6)], 0.004, CR, oF, 0.004);
      // ----- 범퍼: 크롬 날 · 아래 흡입구(그물 + 크롬 바) · 안개등 · 번호판 자리 없음 -----
      trim(V.chrome, FR, lineP([0, 0.452], [0.74, 0.455], 12), 0.009, CR, oF, 0.006);
      for (let i = 0; i < 6; i++) V.matte.box(i * 0.09, 0.372, z1 + 0.003, i * 0.09 + 0.006, 0.428, z1 + 0.008, 0x1a1b1d);
      trim(V.chrome, FR, lineP([0, 0.4], [0.5, 0.4], 6), 0.005, CR, oF, 0.005);
      patch(V.matte, FR, disc(0.68, 0.4, 0.055, 0.03, 6, 0, 1), 12, 1, 0x0a0a0b, oF, 0.002); patch(V.lamp, FR, disc(0.68, 0.4, 0.038, 0.016, 5, 0, 1), 12, 1, 0xffffff, oF, 0.005); trim(V.chrome, FR, arcP(0.68, 0.4, 0.05, Math.PI * 0.85, Math.PI * 0.15, 6).map(([a, b]) => [a, 0.4 + (b - 0.4) * 0.6]), 0.004, CR, oF, 0.004);
      patch(V.matte, SD, disc(-2.2, 0.84, 0.045, 0.011, 6, 0, 1), 8, 1, 0x9a1018, oS, 0.003);   // 뒤 옆 표시등
      // ----- 옆: 문틈 · 손잡이 · 크롬 몰딩 · 펜더 숨구멍 · 미러 -----
      const seam = (pts) => band(V.matte, SD, pts, 0.005, 0x050505, oS, 0.0012);
      seam([[0.99, 0.44], [1.0, 0.7], [1.01, 0.975]]); seam([[-0.6, 0.44], [-0.6, 0.975]]);
      seam([...arcP(-1.48, WR, WR + 0.118, 0.02, 1.0, 8), [-1.22, 0.86], [-1.21, 0.975]]); seam(lineP([1.0, 0.44], [-0.98, 0.44], 10));
      band(V.matte, SD, lineP([z1 - 0.02, 0.86], [1.06, 0.88], 6), 0.004, 0x070707, oS, 0.001);
      for (const z of [-0.46, -1.08]) { patch(V.matte, SD, disc(z, 0.835, 0.07, 0.022, 4, 0, 1), 10, 1, 0x0c0c0d, oS, 0.0015); patch(V.chrome, SD, disc(z - 0.01, 0.838, 0.075, 0.013, 6, 0, 1), 12, 1, CR, oS, 0.012, (u, v) => 0.004 * (1 - v * v)); }
      trim(V.chrome, SD, lineP([0.96, 0.475], [-0.98, 0.475], 12), 0.006, CR, oS, 0.004);
      for (let i = 0; i < 3; i++) trim(V.chrome, SD, lineP([0.93 - i * 0.012, 0.6 + i * 0.03], [0.8 - i * 0.012, 0.6 + i * 0.03], 2), 0.005, CR, oS, 0.004);
      { const zm = 0.82, ym = K.ySh(zm) + 0.08, xm = C.wB(zm) + 0.02; tube(V.gloss, [xm - 0.03, ym - 0.05, zm], [xm + 0.07, ym, zm - 0.02], 0.016, P, 6); pillow(V.gloss, xm + 0.15, ym + 0.02, zm - 0.04, 0.1, 0.06, 0.045, P, 0, 0.12, 0.45, 10); V.chrome.add(new THREE.BoxGeometry(0.17, 0.006, 0.012), mtx(xm + 0.15, ym - 0.03, zm + 0.0, 0, 0.12, 0), CR); V.matte.add(new THREE.BoxGeometry(0.17, 0.09, 0.006), mtx(xm + 0.15, ym + 0.02, zm - 0.09, 0, 0.12, 0), 0x3a4550); }
      // ----- 뒤: 테일램프(감싸는 하우징 · 크롬 테 · 두 줄 빛 · C자 · 후진등 · 붉은 커버) · 가로 빛 띠 · 트렁크 틈 · 글자 · 번호판 · 범퍼 · 쌍 배기구 -----
      const tx0 = 0.44, tx1 = 0.815, ty0 = 0.8, ty1 = 0.915;
      patch(V.matte, RR, disc((tx0 + tx1) / 2, (ty0 + ty1) / 2, (tx1 - tx0) / 2, (ty1 - ty0) / 2, 7, 0, 1), 20, 1, 0x0c0506, oR, 0.002);
      patch(V.tail, RR, rect(tx0 + 0.03, tx1 - 0.02, 0.88, 0.892), 8, 1, 0xffffff, oR, 0.006); patch(V.tail, RR, rect(tx0 + 0.03, tx1 - 0.02, 0.83, 0.84), 8, 1, 0xffffff, oR, 0.006);
      band(V.tail, RR, [[tx1 - 0.02, 0.89], [tx1 - 0.008, 0.86], [tx1 - 0.02, 0.832]], 0.011, 0xffffff, oR, 0.006);
      patch(V.lamp, RR, rect(tx0 + 0.03, tx0 + 0.11, 0.848, 0.872), 2, 1, 0xffffff, oR, 0.006);
      patch(V.chrome, RR, rect(tx0 + 0.12, tx1 - 0.04, 0.848, 0.872), 6, 1, 0x7a2a2e, oR, 0.004);
      patch(V.sglass, RR, disc((tx0 + tx1) / 2, (ty0 + ty1) / 2, (tx1 - tx0) / 2 + 0.004, (ty1 - ty0) / 2 + 0.004, 7, 0, 1), 20, 2, 0xc0303a, oR, 0.01, (u, v) => 0.007 * (1 - v * v));
      patch(V.tail, RR, rect(0, tx0 - 0.01, 0.862, 0.872), 6, 1, 0xffffff, oR, 0.004); patch(V.matte, RR, rect(0, tx0 - 0.01, 0.852, 0.882), 6, 1, 0x0c0506, oR, 0.002);
      trim(V.chrome, RR, lineP([0, 0.842], [tx0 - 0.01, 0.842], 6), 0.004, CR, oR, 0.004);
      band(V.matte, RR, [[0, 0.62], [0.42, 0.62], [0.44, 0.64], [0.44, 0.79]], 0.005, 0x050505, oR, 0.0012);
      band(V.matte, TP, [[-2.33, 0.44], [-2.1, 0.7], [-1.93, 0.72]], 0.005, 0x050505, oT, 0.0012);
      patch(V.matte, RR, rect(0, 0.18, 0.64, 0.75), 2, 1, 0x0c0c0d, oR, 0.002); patch(V.matte, RR, rect(0, 0.165, 0.648, 0.742), 2, 1, 0xe8e6de, oR, 0.004);
      trim(V.chrome, RR, lineP([0, 0.505], [0.8, 0.51], 10), 0.008, CR, oR, 0.006);
      { const ex = 0.52, ey = 0.43, zz = K.endZ(-1, ex, ey) - 0.015, g = new THREE.CylinderGeometry(0.05, 0.05, 0.07, 18, 1, true); g.rotateX(Math.PI / 2); g.scale(1.5, 1, 1); V.chrome.add(g, mtx(ex, ey, zz), CR); const g2 = new THREE.CircleGeometry(0.045, 18); g2.rotateY(Math.PI); g2.scale(1.5, 1, 1); V.matte.add(g2, mtx(ex, ey, zz - 0.02), 0x050505); }
      patch(V.matte, RR, disc(0.75, 0.5, 0.045, 0.012, 6, 0, 1), 8, 1, 0x6a0a10, oR, 0.004);
      // 실내 (반쪽만 대칭이 아닌 것은 아래에서)
    });
    // 가운데 것(대칭 복사하면 겹침) · 트렁크 글자 · 번호판 글자 · 주유구(오른쪽 −x)
    { const s = new THREE.Shape([[-0.03, 0.028], [0.03, 0.028], [0.03, -0.004], [0, -0.034], [-0.03, -0.004]].map(([a, b]) => new THREE.Vector2(a, b))); V.chrome.add(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), mtx(0, 0.75, z1 + 0.034), CR); V.matte.add(new THREE.CircleGeometry(0.014, 6), mtx(0, 0.752, z1 + 0.043), 0x1a2a4a); }   // 문장(방패)
    patch(V.chrome, TP, disc(2.27, 0, 0.03, 0.022, 3, 0, 1), 12, 1, CR, oT, 0.004, (u, v) => 0.004 * (1 - v * v));
    patch(V.matte, FR, disc(0, 0.4, 0.56, 0.032, 8, 0, 1), 16, 1, 0x070708, oF, 0.002);
    patch(V.matte, RR, disc(0, 0.42, 0.7, 0.05, 8, 0, 1), 14, 1, 0x0b0b0c, oR, 0.002);
    letters(V.chrome, RR, 'AMBASSADOR', 0, 0.78, 0.026, -1, CR, oR, 0.004);
    letters(V.matte, RR, 'AMB-L', 0, 0.695, 0.05, -1, 0x1a1c24, oR, 0.006);
    band(V.matte, (z, y) => { const p = SD(z, y); return [-p[0], p[1], p[2]]; }, [...arcP(-1.92, 0.83, 0.05, 0, TAU, 12)], 0.004, 0x050505, [-1, 0, 0], 0.0012);
    calipers(V.chrome, wheels, 0x8a8e93);
    interior({ V, seat: SEAT, pipe: PIPE, dash: 0x141416, dashTop: gold ? 0x3a2a1e : 0x18191b, wood: WOOD, metal: 0xc8ccd0, rear: 'bench', back: 0x1a1b1d, doorX: 0.83, yHead: C.yR(0.25) - 0.03, wheelC: 0x141414, wheelWood: WOOD });
    // 멀리서: 등 · 그릴 · 범퍼를 단순 판으로
    sym([L.lamp, L.tail, L.matte, L.chrome], () => {
      L.matte.box(0, 0.47, z1, 0.34, 0.82, z1 + 0.02, 0x2a2c2e); L.chrome.box(0.3, 0.46, z1, 0.35, 0.83, z1 + 0.025, CR);
      patch(L.lamp, FR, rect(0.42, 0.88, 0.72, 0.8), 3, 1, 0xffffff, oF, 0.006); patch(L.tail, RR, rect(0, 0.9, 0.83, 0.9), 4, 1, 0xffffff, oR, 0.006);
      patch(L.matte, FR, rect(0, 0.6, 0.37, 0.43), 2, 1, 0x0a0a0b, oF, 0.004); patch(L.matte, RR, rect(0, 0.7, 0.38, 0.46), 2, 1, 0x0a0a0b, oR, 0.004);
    });
    for (const k in V) V[k].lo = L[k];
    const { tire, rim } = wheelGeos({ R: WR, W: WW, ri: 0.268, n: 10, twin: 0.07, spC: gold ? 0xd8d2c4 : 0xdfe3e6, spD: 0x9aa0a6, lipC: CR, capC: 0x18191b, emb: CR, w0: 0.012, w1: 0.008, loC: gold ? 0x8e887c : 0x7e8286 });
    return Object.assign({}, V, { wheel: tire, rim, wheels, wr: WR });
  }

  // ============================================================
  // 엡실론 SOVEREIGN ECLIPSE (EP-V004) — 길고 높은 의전 리무진
  //  위는 블랙 펄 · 아래는 실버 투톤(허리선에서 또렷하게 나뉨 + 크롬 코치 라인) · 거의 수평인 어깨선 · 곧게 선 앞 유리 · 넓은 C 필러(빛나는 ε 엠블럼)
  //  크레스트 그릴(위가 좁은 사다리꼴 크롬 테 · 세로 날 · 뒤에서 차오르는 빛 줄 grille0~4 · 가운데 엠블럼 emb) · 둥근 쌍 '이클립스' 전조등(hl0~4 — 렌즈 둘 · 초승달 테 둘 · 눈썹)
  //  보닛 가운데 크롬 등뼈 · 솟아오르는 보닛 장식(mov.orn — 고리 속 초승달 '일식' · 빛나는 마름모 emb2) · 코치 도어(뒷문이 뒤에 경첩 — 손잡이가 B 필러 쪽에 모임)
  //  뒤: 이클립스 원형 등(빛 고리 ring + 브레이크 때 차는 원 brake) · 크롬 가로 바 + 글자 · ε 엠블럼 · 타원 쌍 배기
  //  화이트월 타이어 · 14살 크롬 휠 · 아이보리 가죽(검은 테두리) · 뒷좌석 독립 시트와 가운데 콘솔 · 앞좌석 뒤 화면 · 스타라이트 천장(amb) · 대시 · 도어 앰비언트 줄(amb)
  // ============================================================
  function buildSovereign(sk) {
    const BKP = sk.paint, SL = sk.silver, CB = 0x121214, DK = 0x08080a, IV = 0xd8cfc0, CR = 0xeef1f4, HLC = 0xf4f8ff, EMB = 0xe8eeff, RED = 0xff2a36, AMB = 0xe8f0ff;
    const WR = 0.36, WW = 0.26, WX = 0.82, ZF = 1.55, ZR = -1.42, wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    const mk = () => ({ gloss: new VB(), matte: new VB(), sglass: new VB(), chrome: new VB() }), V = mk(), L = mk();
    const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), hl3: new VB(), hl4: new VB(), ring: new VB(), emb: new VB(), brake: new VB(), amb: new VB() };
    for (let i = 0; i < 5; i++) fx['grille' + i] = new VB();
    const K = bodyKit({ z0: -2.48, z1: 2.52,
      hw: [[-2.48, 0.86], [-2.42, 0.92], [-2.3, 0.952], [-2.0, 0.962], [-1.0, 0.965], [1.4, 0.965], [2.1, 0.958], [2.36, 0.935], [2.46, 0.9], [2.52, 0.845]],
      yb: [[-2.48, 0.4], [-2.36, 0.32], [-2.05, 0.26], [2.05, 0.26], [2.36, 0.31], [2.52, 0.35]],
      ySh: [[-2.48, 0.965], [-2.3, 0.995], [-1.0, 1.005], [0.8, 1.0], [1.8, 0.99], [2.35, 0.975], [2.52, 0.955]],
      yTop: [[-2.48, 0.99], [-2.4, 1.025], [-2.0, 1.04], [1.1, 1.04], [1.6, 1.035], [2.3, 1.02], [2.45, 1.005], [2.52, 0.985]],
      tb: 0.028, tuck: 0.05, cr: 0.012, yR0: 0.41, yF: 0.9, ySp: 0.66, yFloor: 0.26, open: [-1.62, 0.9],
      wheels: [ZF, ZR].map((z) => ({ z, y: WR, R: WR + 0.06, inX: WX - WW / 2 - 0.03, flare: 0.01 })) });
    const zCq = -1.52, zB = -0.62;
    const C = cabinKit(K, { zc: 1.08, zRF: 0.5, zRR: -1.3, zd: -1.92, cr: 0.028, th: 0.22, gap: 0.08, zB, bw: 0.05, zCq, extraZ: [-1.62, -1.78],
      yR: [[-1.92, 0.995], [-1.8, 1.16], [-1.62, 1.36], [-1.46, 1.48], [-1.3, 1.522], [-0.6, 1.54], [0.2, 1.535], [0.5, 1.51], [0.62, 1.46], [0.85, 1.26], [1.08, 1.035]],
      inner: V.matte, head: 0x2a2830, glassVB: V.sglass,
      key: (k, z, lo) => {
        const T = lo ? L : V, ws = z > 0.5, bl = z < -1.3, dlo = z > zCq, bp = Math.abs(z - zB) < 0.05, paint = [T.gloss, BKP], glass = [T.sglass, z < zB ? 0x5a6474 : 0x7d8a98];
        if (lo) { if (k === 0) return dlo ? glass : paint; if (k === 2) return paint; if (ws) return glass; if (bl) return k === 4 ? paint : glass; return paint; }
        if (k === 0) return dlo && !lo ? [T.chrome, CR] : paint;
        if (k === 1) return !dlo ? paint : bp ? paint : glass;
        if (k === 2) return dlo && !lo ? [T.chrome, CR] : dlo ? glass : paint;
        if (k === 3) return paint;
        if (ws) return glass; if (bl) return k === 4 ? paint : glass; return paint;
      } });
    const bodyCol = (T) => (ja, jb, A, B, ym, zm) => {
      if (jb <= 2) return [T.matte, 0x0c0c0d];
      if ((A.a >= 0 || B.a >= 0) && jb <= 5) return [T.matte, 0x09090a];
      if (ja >= 13 && zm > -1.92 && zm < 1.08) {
        if ((A.o || B.o) && !(A.o && B.o)) return [T.matte, 0x141416];
        if (A.o) return [T.matte, ja === 13 ? IV : ja === 14 ? 0xcfc6b6 : ja === 15 ? 0x1c1a1c : 0x221f24];
        return [T.matte, 0x141416];
      }
      if (ja >= 8) return [T.gloss, BKP];
      if (ja >= 4) return [T.gloss, SL];
      return [T.gloss, CB];
    };
    sym(Object.values(V), () => { K.loft(bodyCol(V), false); C.loft(false); });
    sym(Object.values(L), () => { K.loft(bodyCol(L), true); C.loft(true); });
    const FR = (x, y) => [x, y, K.endZ(1, x, y)], RR = (x, y) => [x, y, K.endZ(-1, x, y)], SD = (z, y) => [K.sideX(z, y), y, z], TP = (z, x) => [x, K.topY(z, x), z];
    const CS = (z, y) => [C.sideX(z, y), y, z];
    const oF = [0, 0, 1], oR = [0, 0, -1], oS = [1, 0, 0], oT = [0, 1, 0], z1 = 2.52;
    const HL = [[0.47, 0.775, 0.07], [0.67, 0.775, 0.06]];
    sym([V.gloss, V.matte, V.chrome, V.sglass, ...Object.values(fx)], () => {
      // ----- 크레스트 그릴 (반쪽): 위가 좁은 사다리꼴 · 위 테가 살짝 솟음 · 세로 날 7 · 빛 줄 5 · 가운데 가로 바 + 엠블럼 -----
      const gy0 = 0.47, gy1 = 0.92, gxB = 0.3, gxT = 0.25, gxAt = (y) => gxB + (gxT - gxB) * (y - gy0) / (gy1 - gy0), topAt = (x) => gy1 + 0.025 * (1 - (x / gxT) ** 2);
      { const P0 = [], P1 = []; for (let i = 0; i <= 6; i++) { const y = gy0 + (gy1 - gy0) * i / 6; P0.push([0, y, z1 + 0.004]); P1.push([gxAt(y), y, z1 + 0.004]); } for (let i = 0; i < 6; i++) { const n = [0, 0, 1]; tri(V.matte, P0[i], P1[i], P1[i + 1], n, n, n, DK, DK, DK); tri(V.matte, P0[i], P1[i + 1], P0[i + 1], n, n, n, DK, DK, DK); } }
      for (let j = 0; j < 5; j++) { const y = gy0 + 0.06 + j * 0.075; fx['grille' + j].box(0, y - 0.006, z1 + 0.008, gxAt(y) - 0.01, y + 0.006, z1 + 0.012, AMB); }
      for (let i = 0; i < 7; i++) { const x = 0.018 + i * 0.039, h0 = gy0 + 0.01, h1 = Math.min(topAt(x) - 0.012, gy1 + 0.02); if (x > gxAt(h1) - 0.01) continue; V.chrome.box(x - 0.005, h0, z1 + 0.01, x + 0.005, h1, z1 + 0.045, CR); }
      const frame = [[0, topAt(0) + 0.012], ...lineP([0.06, topAt(0.06) + 0.012], [gxT, gy1 + 0.004], 4), ...lineP([gxT + 0.012, gy1 - 0.02], [gxB + 0.012, gy0 + 0.03], 4), [gxB - 0.01, gy0 - 0.012], [0, gy0 - 0.012]].map(([x, y]) => [x, y, z1 + 0.035]);
      pipe(V.chrome, frame, 0.022, CR, 8);
      V.chrome.box(0, 0.665, z1 + 0.03, gxAt(0.68), 0.69, z1 + 0.05, CR);
      // 보닛: 가운데 크롬 등뼈 · 틈 · 카울 · 와이퍼 · 장식 받침
      band(V.matte, FR, lineP([0, 0.955], [0.8, 0.952], 10), 0.005, 0x050505, oF, 0.0012);
      band(V.matte, TP, [[z1 - 0.01, 0.8], [2.2, 0.81], [1.7, 0.82], [1.12, 0.81]], 0.005, 0x050505, oT, 0.0012);
      patch(V.matte, TP, rect(1.06, 1.13, 0, 0.82), 1, 6, 0x101112, oT, 0.003);
      for (const xw of [0.1, 0.64]) { const a = [xw, K.topY(1.13, xw) + 0.012, 1.135]; tube(V.matte, a, [xw - 0.45, a[1] + 0.025, 1.14], 0.007, 0x0c0c0d, 4); }
      // ----- 이클립스 전조등: 하우징 · 크롬 테 · 렌즈 둘(hl0 안 · hl1 바깥) · 초승달 테(hl2 · hl3) · 위 눈썹(hl4) · 커버 -----
      patch(V.matte, FR, disc(0.57, 0.775, 0.205, 0.088, 5, 0, 1), 22, 1, 0x07080a, oF, 0.002);
      HL.forEach(([x, y, r], i) => {
        patch(V.chrome, FR, disc(x, y, r + 0.012, r + 0.012, 2, 0.82, 1), 24, 1, CR, oF, 0.006, (u, v) => 0.004 * v);
        patch(V.chrome, FR, disc(x, y, r * 0.78, r * 0.78, 2, 0.5, 1), 18, 1, 0x8a9096, oF, 0.004);
        patch(fx['hl' + i], FR, disc(x, y, r * 0.42, r * 0.42, 2, 0, 1), 16, 1, HLC, oF, 0.009, (u, v) => 0.006 * (1 - v * v));
        patch(fx['hl' + (i + 2)], FR, (u, v) => { const t = Math.PI * (0.62 + 0.9 * u), rr = r * (0.84 + 0.08 * v); return [x + Math.cos(t) * rr, y + Math.sin(t) * rr]; }, 12, 1, HLC, oF, 0.008);
      });
      band(fx.hl4, FR, [[0.39, 0.862], [0.5, 0.868], [0.62, 0.866], [0.74, 0.855], [0.77, 0.83]], 0.009, HLC, oF, 0.007);
      patch(V.sglass, FR, disc(0.57, 0.775, 0.2, 0.084, 5, 0, 1), 22, 2, 0xdfe8f2, oF, 0.016, (u, v) => 0.008 * (1 - v * v));
      // ----- 범퍼: 넓은 크롬 날 · 가는 흡입구(크롬 테) · 코너 숨구멍 -----
      trim(V.chrome, FR, lineP([0, 0.455], [0.8, 0.458], 12), 0.012, CR, oF, 0.008);
      trim(V.chrome, FR, [[0, 0.428], [0.42, 0.428], [0.49, 0.41], [0.5, 0.38], [0.42, 0.364], [0, 0.364]], 0.005, CR, oF, 0.004);
      for (let i = 0; i < 3; i++) trim(V.chrome, FR, lineP([0.62, 0.37 + i * 0.022], [0.76, 0.375 + i * 0.022], 2), 0.004, CR, oF, 0.004);
      // ----- 옆: 코치 라인(투톤 경계 크롬) · 로커 크롬 · 문틈(코치 도어) · 손잡이 · B 필러 크롬 · C 필러 엠블럼 · 미러 · 앞 펜더 장식 -----
      const coach = (z0, z1b) => trim(V.chrome, SD, lineP([z0, 0.66], [z1b, 0.66], Math.max(2, Math.round(Math.abs(z1b - z0) / 0.15))), 0.0055, CR, oS, 0.003);
      { const W1 = ZF, W2 = ZR, R = WR + 0.06, dz = Math.sqrt(R * R - (0.66 - WR) ** 2) + 0.025; coach(2.46, W1 + dz); coach(W1 - dz, W2 + dz); coach(W2 - dz, -2.42); }
      trim(V.chrome, SD, lineP([1.04, 0.47], [-0.96, 0.47], 12), 0.007, CR, oS, 0.004);
      const seam = (pts) => band(V.matte, SD, pts, 0.005, 0x050505, oS, 0.0012);
      seam([[1.04, 0.43], [1.05, 0.7], [1.07, 0.99]]); seam([[zB + 0.03, 0.43], [zB + 0.03, 0.99]]); seam([[zB - 0.03, 0.43], [zB - 0.03, 0.99]]);
      seam([...arcP(ZR, WR, WR + 0.12, 0.02, 1.05, 8), [-1.2, 0.88], [-1.2, 0.99]]); seam(lineP([1.05, 0.43], [-0.94, 0.43], 10));
      for (const z of [zB + 0.12, zB - 0.12]) { patch(V.matte, SD, disc(z, 0.84, 0.065, 0.02, 4, 0, 1), 10, 1, 0x0c0c0d, oS, 0.0015); patch(V.chrome, SD, disc(z, 0.843, 0.07, 0.012, 6, 0, 1), 12, 1, CR, oS, 0.012, (u, v) => 0.004 * (1 - v * v)); }
      trim(V.chrome, CS, lineP([zB, C.yB(zB) + 0.04], [zB, C.sec(zB)[2][1] - 0.01], 6), 0.007, CR, oS, 0.012);
      { const ze = -1.72, ye = 1.16, p = CS(ze, ye); fx.emb.add(new THREE.CircleGeometry(0.03, 4), mtx(p[0] + 0.008, ye, ze, 0, Math.PI / 2, 0), EMB); V.chrome.add(new THREE.TorusGeometry(0.034, 0.006, 4, 4), mtx(p[0] + 0.006, ye, ze, 0, Math.PI / 2, Math.PI / 4), CR); }
      for (let i = 0; i < 3; i++) trim(V.chrome, SD, lineP([0.98 - i * 0.012, 0.76 + i * 0.03], [0.82 - i * 0.012, 0.76 + i * 0.03], 2), 0.005, CR, oS, 0.004);
      { const zm = 0.9, ym = K.ySh(zm) + 0.09, xm = C.wB(zm) + 0.02; tube(V.gloss, [xm - 0.03, ym - 0.06, zm], [xm + 0.07, ym, zm - 0.02], 0.016, BKP, 6); pillow(V.gloss, xm + 0.15, ym + 0.02, zm - 0.04, 0.1, 0.062, 0.046, BKP, 0, 0.12, 0.45, 10); V.chrome.add(new THREE.BoxGeometry(0.18, 0.012, 0.03), mtx(xm + 0.15, ym - 0.035, zm - 0.03, 0, 0.12, 0), CR); V.matte.add(new THREE.BoxGeometry(0.17, 0.09, 0.006), mtx(xm + 0.15, ym + 0.02, zm - 0.09, 0, 0.12, 0), 0x3a4550); }
      // ----- 뒤: 이클립스 원형 등 · 크롬 가로 바 · 트렁크 틈 · 번호판 · 범퍼 · 타원 배기 -----
      { const tx = 0.66, ty = 0.82; patch(V.matte, RR, disc(tx, ty, 0.13, 0.13, 2, 0, 1), 26, 1, DK, oR, 0.002); patch(V.chrome, RR, disc(tx, ty, 0.14, 0.14, 2, 0.9, 1), 26, 1, CR, oR, 0.005, (u, v) => 0.004 * v);
        patch(fx.ring, RR, disc(tx, ty, 0.112, 0.112, 2, 0.8, 1), 26, 1, RED, oR, 0.007); patch(fx.brake, RR, disc(tx, ty, 0.088, 0.088, 2, 0, 1), 22, 1, RED, oR, 0.006);
        patch(V.chrome, RR, disc(tx, ty, 0.022, 0.022, 2, 0, 1), 10, 1, 0x8a9096, oR, 0.008);
        patch(V.sglass, RR, disc(tx, ty, 0.135, 0.135, 2, 0, 1), 26, 2, 0xe4c8cc, oR, 0.012, (u, v) => 0.01 * (1 - v * v)); }
      trim(V.chrome, RR, lineP([0, 0.82], [0.52, 0.82], 6), 0.012, CR, oR, 0.008);
      band(V.matte, RR, [[0, 0.6], [0.44, 0.6], [0.46, 0.62], [0.47, 0.74]], 0.005, 0x050505, oR, 0.0012);
      band(V.matte, TP, [[-2.45, 0.47], [-2.2, 0.72], [-1.95, 0.74]], 0.005, 0x050505, oT, 0.0012);
      patch(V.matte, RR, rect(0, 0.18, 0.62, 0.73), 2, 1, 0x0c0c0d, oR, 0.002); patch(V.matte, RR, rect(0, 0.165, 0.628, 0.722), 2, 1, 0xe8e6de, oR, 0.004);
      trim(V.chrome, RR, lineP([0, 0.5], [0.82, 0.505], 10), 0.011, CR, oR, 0.007);
      { const ex = 0.5, ey = 0.42, zz = K.endZ(-1, ex, ey) - 0.012, g = new THREE.CylinderGeometry(0.05, 0.05, 0.07, 20, 1, true); g.rotateX(Math.PI / 2); g.scale(1.6, 1, 1); V.chrome.add(g, mtx(ex, ey, zz), CR); const g2 = new THREE.CircleGeometry(0.046, 20); g2.rotateY(Math.PI); g2.scale(1.6, 1, 1); V.matte.add(g2, mtx(ex, ey, zz - 0.02), 0x050505); }
      // 실내 앰비언트: 도어 줄 (amb)
      for (const [z0, z1b] of [[-0.55, 0.45], [-1.15, -0.68]]) fx.amb.box(0.828, 0.775, z0, 0.834, 0.782, z1b, AMB);
    });
    fx.emb.add(new THREE.CircleGeometry(0.034, 4), mtx(0, 0.678, z1 + 0.054), EMB); V.chrome.add(new THREE.TorusGeometry(0.036, 0.006, 4, 4), mtx(0, 0.678, z1 + 0.052, 0, 0, Math.PI / 4), CR);
    band(V.chrome, TP, lineP([2.27, 0], [1.16, 0], 12), 0.012, CR, oT, 0.0016); patch(V.chrome, TP, disc(2.3, 0, 0.04, 0.03, 2, 0, 1), 12, 1, CR, oT, 0.003); patch(V.matte, TP, disc(2.3, 0, 0.022, 0.012, 2, 0, 1), 10, 1, 0x050505, oT, 0.0045);
    patch(V.matte, FR, disc(0, 0.395, 0.5, 0.03, 8, 0, 1), 16, 1, 0x060607, oF, 0.002); patch(V.matte, RR, disc(0, 0.41, 0.72, 0.05, 8, 0, 1), 14, 1, 0x0b0b0c, oR, 0.002);
    letters(V.chrome, RR, 'SOVEREIGN', 0, 0.865, 0.03, -1, CR, oR, 0.004);
    letters(V.matte, RR, 'EP-V004', 0, 0.675, 0.048, -1, 0x1a1c24, oR, 0.006);
    { const p = RR(0, 0.82); V.chrome.add(new THREE.TorusGeometry(0.05, 0.008, 4, 4), mtx(0, 0.82, p[2] - 0.012, 0, 0, Math.PI / 4), CR); fx.emb.add(new THREE.CircleGeometry(0.04, 4).rotateY(Math.PI), mtx(0, 0.82, p[2] - 0.016), EMB); }
    calipers(V.chrome, wheels, SL);
    // 대시: 화면 자리 (efx.screens 와 같은 곳 · 같은 기울기) + 앰비언트 줄 · 스타라이트
    const screens = [{ id: 'cluster', p: [0.4, 1.03, 0.64], w: 0.28, h: 0.1, rx: -0.5 }, { id: 'center', p: [0, 1.04, 0.67], w: 0.32, h: 0.13, rx: -0.45 }];   // 대시 위에 선 화면
    interior({ V, seat: IV, pipe: 0x1a1a1c, dash: CB, dashTop: 0x1c1a20, wood: 0x2a2026, metal: 0xd6dae0, rear: 'vip', back: 0x101012, doorX: 0.83, yHead: C.yR(0.3) - 0.03, wheelC: IV, sov: true,
      panels: screens.map((s) => [s.p[0], s.p[1], s.p[2], s.w, s.h, -s.rx]) });
    fx.amb.box(-0.76, 0.866, 0.537, 0.76, 0.872, 0.543, AMB);
    { let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), n = [0, -1, 0];
      for (let i = 0; i < 64; i++) { const z = -1.55 + rnd() * 1.95, x = (rnd() - 0.5) * 1.2, y = C.yR(z) - 0.035 - Math.abs(x) * 0.06, s = 0.004 + rnd() * 0.004, c = rnd() < 0.2 ? 0xdfe8ff : 0xffffff; tri(fx.amb, [x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], n, n, n, c, c, c); tri(fx.amb, [x - s, y, z - s], [x + s, y, z + s], [x - s, y, z + s], n, n, n, c, c, c); } }
    // 보닛 장식 (pivot = 보닛 앞 윗면 · 시동 때 솟아오름 — 08_vehicle_eps.js 는 내릴 때 13 cm 아래로 넣음): 받침 · 가는 날개 받침대 · 일식 고리 + 초승달 · 빛나는 마름모
    const oz = 2.3, orn = { pivot: [0, K.topY(oz, 0) - 0.004, oz], chrome: new VB(), fx: { emb2: new VB() } };
    { const O = orn.chrome; tube(O, [0, -0.11, 0], [0, 0.012, 0], 0.009, CR, 8); O.add(new THREE.CylinderGeometry(0.012, 0.02, 0.02, 12), mtx(0, 0.012, 0), CR);
      const sail = new THREE.Shape([[-0.012, 0.0], [0.012, 0.0], [0.006, 0.04], [-0.006, 0.04]].map(([a, b]) => new THREE.Vector2(a, b))); O.add(new THREE.ExtrudeGeometry(sail, { depth: 0.006, bevelEnabled: false }), mtx(0, 0.02, -0.003, 0, Math.PI / 2, 0), CR);
      O.add(new THREE.TorusGeometry(0.036, 0.005, 6, 26), mtx(0, 0.096, 0, 0, Math.PI / 2, 0), CR);
      const cres = new THREE.Shape(); cres.absarc(0, 0, 0.03, 0, TAU, false); const hole = new THREE.Path(); hole.absarc(0.012, 0.006, 0.026, 0, TAU, true); cres.holes.push(hole);
      O.add(new THREE.ExtrudeGeometry(cres, { depth: 0.005, bevelEnabled: false, curveSegments: 16 }), mtx(-0.0025, 0.096, 0, 0, Math.PI / 2, 0), CR);
      for (const s of [1, -1]) orn.fx.emb2.add(new THREE.CircleGeometry(0.009, 4), mtx(s * 0.004, 0.106, -0.008, 0, s * Math.PI / 2, 0), EMB); }
    // 멀리서
    sym([L.matte, L.chrome], () => { L.matte.box(0, 0.47, z1, 0.3, 0.93, z1 + 0.02, 0x2a2c30); L.chrome.box(0.27, 0.46, z1, 0.32, 0.94, z1 + 0.03, CR); patch(L.matte, FR, rect(0.38, 0.76, 0.7, 0.85), 3, 1, 0x0a0a0c, oF, 0.004); patch(L.matte, RR, disc(0.66, 0.82, 0.13, 0.13, 2, 0, 1), 8, 1, 0x2a0a0e, oR, 0.004); });
    for (const k in V) V[k].lo = L[k];
    fx.amb.lo = false;
    const { tire, rim } = wheelGeos({ R: WR, W: WW, ri: 0.245, n: 14, spC: 0xe6e9ec, spD: 0xa4aab0, lipC: 0xf4f6f8, capC: 0x121214, emb: 0xe8eeff, w0: 0.01, w1: 0.007, wall: 0xe8e4da, loC: 0x82868c });
    const hb = HL.map(([x, y]) => FR(x, y));
    return Object.assign({}, V, { fx, mov: { orn }, wheel: tire, rim, wheels, wr: WR,
      efx: { kind: 'sovereign', screens, under: null, puddle: [[1.22, -0.68], [-1.22, -0.68]], beams: [hb[0], [-hb[0][0], hb[0][1], hb[0][2]]].map((p) => [p[0], p[1], p[2] + 0.03]), trail: { y: 0.72, z0: -2.3, z1: 2.2, x: 0.99 } } });
  }

  VehModels.register('sedan_lux_black', () => buildAmbassador(VSKINS.sedan_lux_black));
  VehModels.register('sedan_lux_gold', () => buildAmbassador(VSKINS.sedan_lux_gold));
  VehModels.register('sedan_sovereign', () => buildSovereign(VSKINS.sedan_sovereign));
})();
