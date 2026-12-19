// ============================================================
// 05_models_veh_horse.js — 초대규모 2부: 말 새 모델 (실제 말 해부 · 뼈대 하나에 묶인 스킨드 메시)
//  · 몸통 · 목 · 머리 · 다리는 단면 로프트 — 깊은 가슴과 배, 어깨 · 세갈래근 · 엉덩이 · 넓적다리 근육 덩어리, 옆구리 오목, 기갑 능선, 엉덩이 가운데 홈
//    머리: 볼(턱) · 눈썹 · 얼굴 능선 · 콧구멍 · 입술 · 귀 · 앞머리 / 갈기는 목덜미 능선에서 한쪽으로 흘러내린 머리채, 꼬리는 결 있는 다발 + 흩날리는 가닥
//  · 다리 관절: 앞 = 어깨 · 팔꿈치 · 무릎(앞무릎) · 구절, 뒤 = 엉덩이 · 뒷무릎(스타이플) · 비절(제대로 뒤로 꺾임) · 구절 — 정강이 힘줄 · 구절 · 발목뼈 · 발굽
//  · 마구: 안장(앉는 자리 · 앞테 · 뒤테 · 안장날개 · 무릎받이 · 복대) · 안장 깔개(테두리) · 등자 가죽과 등자 · 굴레(정수리끈 · 이마끈 · 볼끈 · 코끈 · 목끈) · 재갈 · 고삐(머리 따라 움직임)
//  · 털 색은 정점 색: 등 쪽 어둡게 · 배 밝게 · 근육 결 · 다리 끝(갈색말 검은 다리) · 흰 양말 · 얼굴 흰 줄(o.blaze) · 회색 얼룩(o.dapple)
//  · 재질은 털(coat) · 가죽(tack) · 쇠(metal) · 빛(glow 불투명 · add 더하기) — 말 한 마리 그리기 3~5번(예전 12~14번), 멀리서는 털 메시 하나(간략 1.3k 삼각형)
//  · 뼈(로컬 좌표: +z 앞, +x 왼쪽, y 위 — 원점은 몸 아래 땅): 몸 · 목 2 · 머리 · 갈기 2 · 앞머리 · 꼬리 4 · 다리마다 4 = 27 (+ 고급 스킨 뼈)
//    공개 부품(08_vehicle_horse.js · 10_dm_modes.js 기사 갑옷): P.neck(목 밑동 (0, 1.5, 0.72)) · P.tail(꼬리 뿌리) · P.legs[i].hip/mid/knee/fet · P.body
//  · 고급 스킨(05_models_vskin_horse.js)은 o.extra(ctx) 로 뼈 · 부품을 더한다 (날개 · 불꽃 · 뿔)
// ============================================================
const HorseKit = (() => {
  const V3 = THREE.Vector3;
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sst = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const gs = (x, w) => Math.exp(-(x * x) / (w * w));
  const SP = (a, n) => (a < 0 ? -1 : 1) * Math.pow(Math.abs(a), 2 / n);
  const C = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  const cmix = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  const cmul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const hsh = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  // 키 보간 (구간별 3차 · 끝 기울기 = 이웃 차분 · 꺾이는 곳은 평평하게) — K: [[x, a, b, …]] → f(x) = [a, b, …] (돌려준 배열은 다음 호출에서 바뀜)
  function curveK(K) {
    const n = K.length, m = K[0].length - 1, X = K.map((k) => k[0]), S = [];
    for (let c = 1; c <= m; c++) {
      const d = [], s = new Array(n);
      for (let i = 0; i < n - 1; i++) d.push((K[i + 1][c] - K[i][c]) / (X[i + 1] - X[i]));
      s[0] = d[0]; s[n - 1] = d[n - 2];
      for (let i = 1; i < n - 1; i++) s[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
      S.push(s);
    }
    const out = new Array(m);
    return (x) => {
      let i = 0; while (i < n - 2 && x > X[i + 1]) i++;
      const h = X[i + 1] - X[i], t = cl((x - X[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
      const a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2;
      for (let k = 0; k < m; k++) out[k] = a * K[i][k + 1] + b * h * S[k][i] + c * K[i + 1][k + 1] + d * h * S[k][i + 1];
      return out;
    };
  }

  // ---------- 스킨드 정점 묶음 (위치 · 색 · 뼈 4개 · 면 번호) ----------
  //  W = [뼈, 무게, 뼈, 무게, …] (최대 4쌍, 합은 1로 맞춤)
  class SB {
    constructor() { this.p = []; this.c = []; this.si = []; this.sw = []; this.ix = []; this.n = 0; }
    v(p, c, W) {
      this.p.push(p[0], p[1], p[2]); this.c.push(c[0], c[1], c[2]);
      let s = 0; for (let k = 1; k < W.length && k < 8; k += 2) s += Math.max(0, W[k]);
      for (let k = 0; k < 8; k += 2) if (k < W.length) { this.si.push(W[k]); this.sw.push(Math.max(0, W[k + 1]) / (s || 1)); } else { this.si.push(0); this.sw.push(0); }
      return this.n++;
    }
    // 고리(같은 개수의 정점 번호 줄)들을 면으로 — 바깥(고리 중심에서 먼 쪽)을 보게 감김 방향을 맞춤
    rings(R, closed = true, dir = null) {   // dir: 바깥 방향을 정해 줄 때 (옆에 붙은 판 · 벽)
      const nr = R.length, nc = R[0].length, P = this.p; if (nr < 2) return;
      const i0 = Math.min(nr - 2, nr >> 1), r = R[i0], q = R[i0 + 1];
      let cx = 0, cy = 0, cz = 0; for (const k of r) { cx += P[3 * k]; cy += P[3 * k + 1]; cz += P[3 * k + 2]; } cx /= nc; cy /= nc; cz /= nc;
      let best = 0;
      for (let j = 0; j < nc - 1; j++) {
        const a = r[j], b = q[j], d = r[j + 1];
        const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2];
        const vx = P[3 * d] - P[3 * a], vy = P[3 * d + 1] - P[3 * a + 1], vz = P[3 * d + 2] - P[3 * a + 2];
        const ox = dir ? dir[0] : P[3 * a] - cx, oy = dir ? dir[1] : P[3 * a + 1] - cy, oz = dir ? dir[2] : P[3 * a + 2] - cz;
        const dt = (uy * vz - uz * vy) * ox + (uz * vx - ux * vz) * oy + (ux * vy - uy * vx) * oz;
        if (Math.abs(dt) > Math.abs(best)) best = dt;
      }
      const flip = best < 0, cols = closed ? nc : nc - 1;
      for (let i = 0; i < nr - 1; i++) for (let j = 0; j < cols; j++) {
        const a = R[i][j], b = R[i + 1][j], c = R[i + 1][(j + 1) % nc], d = R[i][(j + 1) % nc];
        if (flip) this.ix.push(a, d, b, b, d, c); else this.ix.push(a, b, d, b, c, d);
      }
    }
    // 고리 마개 (부채꼴) — dir: 바깥 방향
    cap(ring, p, c, W, dir) {
      const k0 = this.v(p, c, W), P = this.p, nc = ring.length, a = ring[0], b = ring[Math.max(1, nc >> 2)];
      const ux = P[3 * a] - p[0], uy = P[3 * a + 1] - p[1], uz = P[3 * a + 2] - p[2], vx = P[3 * b] - p[0], vy = P[3 * b + 1] - p[1], vz = P[3 * b + 2] - p[2];
      const flip = (uy * vz - uz * vy) * dir[0] + (uz * vx - ux * vz) * dir[1] + (ux * vy - uy * vx) * dir[2] < 0;
      for (let j = 0; j < nc; j++) { const i = ring[j], k = ring[(j + 1) % nc]; if (flip) this.ix.push(k0, k, i); else this.ix.push(k0, i, k); }
    }
    // 양면 띠 (털 가닥 · 깃털): pts 를 따라 side 방향으로 폭 wid
    ribbon(pts, side, wid, cols, Ws) {
      const A = [], B = [], A2 = [], B2 = [];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], s = side[i], w = wid[i] / 2, l = [p[0] - s[0] * w, p[1] - s[1] * w, p[2] - s[2] * w], r = [p[0] + s[0] * w, p[1] + s[1] * w, p[2] + s[2] * w];
        A.push(this.v(l, cols[i], Ws[i])); B.push(this.v(r, cols[i], Ws[i])); A2.push(this.v(l, cols[i], Ws[i])); B2.push(this.v(r, cols[i], Ws[i]));
      }
      for (let i = 0; i < pts.length - 1; i++) { this.ix.push(A[i], A[i + 1], B[i], B[i], A[i + 1], B[i + 1]); this.ix.push(A2[i], B2[i], A2[i + 1], B2[i], B2[i + 1], A2[i + 1]); }
    }
    // 바깥 면 하나짜리 띠 (몸에 붙은 끈): nrm = 바깥 방향
    strip(pts, side, wid, nrm, c, Ws) {
      const A = [], B = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], s = side[i], w = wid / 2; A.push(this.v([p[0] - s[0] * w, p[1] - s[1] * w, p[2] - s[2] * w], c, Ws[i])); B.push(this.v([p[0] + s[0] * w, p[1] + s[1] * w, p[2] + s[2] * w], c, Ws[i])); }
      const P = this.p, a = A[0], b = A[1], d = B[0];
      const ux = P[3 * b] - P[3 * a], uy = P[3 * b + 1] - P[3 * a + 1], uz = P[3 * b + 2] - P[3 * a + 2], vx = P[3 * d] - P[3 * a], vy = P[3 * d + 1] - P[3 * a + 1], vz = P[3 * d + 2] - P[3 * a + 2];
      const flip = (uy * vz - uz * vy) * nrm[0] + (uz * vx - ux * vz) * nrm[1] + (ux * vy - uy * vx) * nrm[2] < 0;
      for (let i = 0; i < pts.length - 1; i++) { if (flip) this.ix.push(A[i], B[i], A[i + 1], B[i], B[i + 1], A[i + 1]); else this.ix.push(A[i], A[i + 1], B[i], B[i], A[i + 1], B[i + 1]); }
    }
    // three 지오메트리 붙이기 — c, W 는 값 또는 (점) => 값
    geo(g, m, c, W) {
      if (m) g.applyMatrix4(m);
      const P = g.attributes.position.array, base = this.n, cnt = P.length / 3;
      for (let i = 0; i < cnt; i++) { const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; this.v(p, typeof c === 'function' ? c(p) : c, typeof W === 'function' ? W(p) : W); }
      if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) this.ix.push(base + I[i]); } else for (let i = 0; i < cnt; i++) this.ix.push(base + i);
      g.dispose(); return this;
    }
    // 점들을 잇는 관 (평행 이동 틀) — r: 반지름(수 또는 배열), c/W: 값 또는 (i) => 값
    sweep(pts, r, n, c, W, caps) {
      const rows = [], T = new V3(), N = new V3(1, 0, 0), B = new V3(), q = new V3();
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
        if (i === 0) { N.set(0, 1, 0); if (Math.abs(T.y) > 0.9) N.set(1, 0, 0); }
        N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
        const rr = typeof r === 'number' ? r : r[i], cc = typeof c === 'function' ? c(i) : c, ww = typeof W === 'function' ? W(i) : W, row = [];
        for (let j = 0; j < n; j++) { const a2 = j / n * Math.PI * 2; q.copy(N).multiplyScalar(Math.cos(a2) * rr).addScaledVector(B, Math.sin(a2) * rr); row.push(this.v([pts[i][0] + q.x, pts[i][1] + q.y, pts[i][2] + q.z], cc, ww)); }
        rows.push(row);
      }
      this.rings(rows, true);
      if (caps) { const L = pts.length - 1; this.cap(rows[0], pts[0], typeof c === 'function' ? c(0) : c, typeof W === 'function' ? W(0) : W, [pts[0][0] - pts[1][0], pts[0][1] - pts[1][1], pts[0][2] - pts[1][2]]); this.cap(rows[L], pts[L], typeof c === 'function' ? c(L) : c, typeof W === 'function' ? W(L) : W, [pts[L][0] - pts[L - 1][0], pts[L][1] - pts[L - 1][1], pts[L][2] - pts[L - 1][2]]); }
    }
    build(bs) {
      if (!this.n) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
      g.setIndex(this.ix); g.computeVertexNormals();
      g.boundingSphere = bs; return g;
    }
  }
  // Catmull-Rom 으로 점 n개 (pts: [[x,y,z]])
  const crv = (pts, n) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2]))); const o = []; for (let i = 0; i <= n; i++) { const v = c.getPoint(i / n); o.push([v.x, v.y, v.z]); } return o; };

  // ============ 몸 모양 ============
  // 몸통 단면 키 (z: 위 y · 아래 y · 반폭 · 가장 넓은 높이 · 위 지수 · 아래 지수) — 뒤(엉덩이 끝 z −1.02)에서 앞(가슴 z 0.92)
  const Z0 = -1.02, Z1 = 0.965;
  const BK = curveK([
    [-1.02, 1.4, 1.14, 0.06, 1.28, 2.0, 2.0], [-0.99, 1.48, 1.02, 0.16, 1.27, 2.2, 2.0], [-0.93, 1.535, 0.94, 0.24, 1.26, 2.3, 2.1],
    [-0.82, 1.575, 0.925, 0.28, 1.26, 2.5, 2.2], [-0.68, 1.6, 0.95, 0.295, 1.28, 2.6, 2.3], [-0.54, 1.598, 0.995, 0.292, 1.3, 2.5, 2.3],
    [-0.42, 1.58, 0.99, 0.288, 1.3, 2.4, 2.2], [-0.3, 1.568, 0.945, 0.298, 1.28, 2.4, 2.2], [-0.1, 1.568, 0.875, 0.31, 1.25, 2.3, 2.3],
    [0.1, 1.578, 0.865, 0.308, 1.24, 2.2, 2.3], [0.28, 1.6, 0.875, 0.29, 1.24, 2.0, 2.2], [0.42, 1.618, 0.9, 0.268, 1.24, 1.75, 2.2],
    [0.55, 1.582, 0.925, 0.26, 1.2, 1.85, 2.2], [0.68, 1.52, 0.955, 0.248, 1.15, 2.0, 2.3], [0.78, 1.45, 1.0, 0.232, 1.15, 2.1, 2.4],
    [0.86, 1.4, 1.05, 0.205, 1.18, 2.2, 2.4], [0.91, 1.37, 1.08, 0.17, 1.2, 2.1, 2.2], [0.945, 1.33, 1.12, 0.1, 1.22, 2.0, 2.0], [0.965, 1.29, 1.16, 0.03, 1.23, 2.0, 2.0],
  ]);
  // 근육 덩어리(+) · 오목(−): 단면 바깥 방향으로 더할 길이 (선분 둘레 가우스)
  const segG = (z, y, a, b, w) => { const dz = b[0] - a[0], dy = b[1] - a[1], L2 = dz * dz + dy * dy, t = cl(((z - a[0]) * dz + (y - a[1]) * dy) / L2, 0, 1), ez = z - a[0] - dz * t, ey = y - a[1] - dy * t; return Math.exp(-(ez * ez + ey * ey) / (w * w)); };
  const g2 = (z, y, cz, cy, wz, wy) => Math.exp(-(((z - cz) / wz) ** 2) - (((y - cy) / wy) ** 2));
  function bodyBump(z, y, x) {
    let d = 0.022 * segG(z, y, [0.44, 1.5], [0.8, 1.18], 0.07);   // 어깨뼈 선 (기갑 → 어깨 끝)
    d += 0.03 * g2(z, y, 0.63, 1.1, 0.12, 0.1);                     // 위팔 세갈래근 (팔꿈치 위)
    d += 0.014 * g2(z, y, 0.82, 1.2, 0.06, 0.08);                   // 어깨 끝
    d -= 0.013 * g2(z, y, 0.34, 1.22, 0.06, 0.2);                   // 어깨 뒤 오목 (복대 자리)
    d += 0.036 * g2(z, y, -0.72, 1.32, 0.2, 0.15);                  // 엉덩이 근육
    d += 0.018 * g2(z, y, -0.82, 1.1, 0.12, 0.12);                  // 넓적다리 뒤 근육
    d += 0.022 * g2(z, y, -0.54, 1.04, 0.1, 0.1);                   // 뒷무릎(스타이플) 앞
    d -= 0.022 * g2(z, y, -0.37, 1.24, 0.07, 0.12);                 // 옆구리 오목
    d -= 0.012 * g2(z, y, -0.93, 1.12, 0.05, 0.12);                 // 넓적다리 뒤 홈
    d += 0.008 * g2(z, y, 0.05, 1.12, 0.35, 0.12);                  // 갈비 둥근 배
    d += 0.02 * g2(z, y, 0.84, 1.1, 0.07, 0.12) * gs(Math.abs(x) - 0.11, 0.07);   // 가슴 근육 (앞다리 사이 둘)
    d -= 0.013 * gs(x, 0.035) * sst(-0.4, -0.55, z) * sst(-1.0, -0.86, z) * sst(1.45, 1.55, y);   // 엉덩이 가운데 홈
    return d;
  }
  // 몸 겉면 점: th 0 = 위(등) · π/2 = 왼쪽(+x) · π = 배 · off = 바깥으로 띄움
  function bodyPt(z, th, off = 0) {
    const k = BK(z), top = k[0], bot = k[1], w = k[2], ym = k[3], nT = k[4], nB = k[5];
    const s = Math.sin(th), c = Math.cos(th), up = c >= 0, n = up ? nT : nB, h = up ? top - ym : ym - bot;
    const x = w * SP(s, n), y = ym + h * SP(c, n);
    let nx = x / (w * w), ny = (y - ym) / (h * h); const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
    const b = bodyBump(z, y, x) + off;
    return [x + nx * b, y + ny * b, z, nx, ny];
  }
  // 높이 y 에 닿는 각 (왼쪽 0..π · 이분법)
  function bodyTh(z, y) { let a = 0, b = Math.PI; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (bodyPt(z, m)[1] > y) a = m; else b = m; } return (a + b) / 2; }
  // 목 (가운데 선 Catmull-Rom · 단면 = 목덜미 쪽 반높이 · 목 아래 반높이 · 반폭 · 지수)
  const NC = new THREE.CatmullRomCurve3([[0, 1.24, 0.46], [0, 1.42, 0.63], [0, 1.62, 0.79], [0, 1.82, 0.915], [0, 1.98, 1.0], [0, 2.07, 1.045]].map((a) => new V3(a[0], a[1], a[2])));
  const NK = curveK([[0, 0.32, 0.31, 0.24, 2.2], [0.15, 0.29, 0.26, 0.205, 2.3], [0.3, 0.25, 0.21, 0.168, 2.3], [0.5, 0.212, 0.172, 0.14, 2.3], [0.7, 0.174, 0.14, 0.118, 2.3], [0.85, 0.145, 0.126, 0.104, 2.3], [1.0, 0.124, 0.125, 0.096, 2.2]]);
  const _np = new V3(), _nt = new V3();
  function neckPt(t, ph, off = 0) {
    NC.getPoint(t, _np); NC.getTangent(t, _nt); const Uy = _nt.z, Uz = -_nt.y, uL = Math.hypot(Uy, Uz), uy = Uy / uL, uz = Uz / uL;   // U = 목덜미 쪽 (위 · 뒤)
    const k = NK(t), c = Math.cos(ph), s = Math.sin(ph), h = c >= 0 ? k[0] : k[1], w = k[2], n = k[3];
    const a = h * SP(c, n), b = w * SP(s, n); let na = a / (h * h), nb = b / (w * w); const L = Math.hypot(na, nb) || 1; na /= L; nb /= L;
    const d = off + 0.012 * gs(t - 0.42, 0.2) * gs(ph, 0.5);   // 목덜미 볼록 (crest)
    const A = a + na * d, Bx = b + nb * d;
    return [Bx, _np.y + uy * A, _np.z + uz * A, nb, uy * na, uz * na];
  }
  // 머리 (정수리 관절 HJ → 코끝 HT · 단면: 이마 쪽 · 턱 쪽 · 반폭 · 지수 2)
  const HJ = new V3(0, 2.08, 1.05), HT = new V3(0, 1.73, 1.51), HD = HT.clone().sub(HJ), HL = HD.length(); HD.normalize();
  const HU = new V3(0, HD.z, -HD.y);   // 이마 쪽 (위 · 앞)
  const HK = curveK([[-0.12, 0.072, 0.105, 0.078, 2.2, 2.2], [0, 0.086, 0.15, 0.094, 2.4, 2.2], [0.12, 0.095, 0.188, 0.104, 2.6, 2.2], [0.25, 0.1, 0.172, 0.11, 2.8, 2.2],
    [0.38, 0.093, 0.128, 0.093, 2.8, 2.2], [0.52, 0.085, 0.095, 0.076, 2.6, 2.3], [0.66, 0.078, 0.08, 0.066, 2.5, 2.4], [0.78, 0.075, 0.077, 0.066, 2.4, 2.4],
    [0.88, 0.072, 0.084, 0.071, 2.3, 2.4], [0.95, 0.06, 0.076, 0.064, 2.2, 2.3], [1.0, 0.026, 0.04, 0.03, 2.0, 2.0]]);
  function headBump(s, ph) {
    const a = Math.abs(ph);
    let d = 0.013 * gs(s - 0.17, 0.1) * gs(a - 2.25, 0.5);                  // 볼(턱) 둥글게
    d += 0.011 * gs(s - 0.245, 0.035) * gs(a - 0.72, 0.18);                 // 눈썹
    d -= 0.011 * gs(s - 0.16, 0.04) * gs(a - 0.5, 0.2);                     // 눈 위 오목
    d += 0.007 * gs(a - 1.5, 0.16) * sst(0.24, 0.32, s) * sst(0.52, 0.42, s);  // 얼굴 능선
    d -= 0.016 * gs(s - 0.9, 0.024) * gs(a - 1.22, 0.2);                    // 콧구멍
    d += 0.006 * gs(s - 0.9, 0.04) * gs(a - 1.22, 0.36) * (1 - gs(s - 0.9, 0.024) * gs(a - 1.22, 0.2));   // 콧구멍 테
    d += 0.01 * gs(s - 0.9, 0.035) * gs(a - Math.PI, 0.45);                 // 아래턱 끝
    d -= 0.005 * gs(s - 0.955, 0.02) * gs(a - 2.05, 0.3);                   // 입술 사이
    return d;
  }
  function headPt(s, ph, off = 0) {
    if (ph > Math.PI) ph -= Math.PI * 2;
    const k = HK(s), top = k[0] * 1.05, bot = k[1] * 1.05, w = k[2] * 1.05, nT = k[3], nB = k[4];
    const c = Math.cos(ph), sn = Math.sin(ph), up = c >= 0, n = up ? nT : nB, h = up ? top : bot;
    const a = h * SP(c, n), b = w * SP(sn, n); let na = a / (h * h), nb = b / (w * w); const L = Math.hypot(na, nb) || 1; na /= L; nb /= L;
    const d = headBump(s, ph) + off, A = a + na * d, Bx = b + nb * d, base = s * HL;
    return [Bx, HJ.y + HD.y * base + HU.y * A, HJ.z + HD.z * base + HU.z * A, nb, HU.y * na, HU.z * na];
  }
  // 다리 단면 키 (y: z 중심 · 반폭(옆) · 반깊이(앞뒤)) — 땅(y 0)이 발굽 바닥
  const LEGF = [[1.2, 0.58, 0.065, 0.1], [1.1, 0.552, 0.082, 0.112], [1.0, 0.54, 0.09, 0.118], [0.88, 0.545, 0.084, 0.1], [0.76, 0.55, 0.07, 0.08], [0.64, 0.555, 0.053, 0.063],
    [0.56, 0.56, 0.057, 0.066], [0.5, 0.56, 0.058, 0.067], [0.45, 0.56, 0.05, 0.06], [0.38, 0.555, 0.037, 0.056], [0.28, 0.553, 0.036, 0.054], [0.21, 0.553, 0.043, 0.058],
    [0.165, 0.553, 0.05, 0.064], [0.125, 0.566, 0.043, 0.05], [0.095, 0.58, 0.04, 0.044], [0.077, 0.591, 0.044, 0.047], [0.07, 0.594, 0.05, 0.053], [0.035, 0.607, 0.057, 0.062], [0.0, 0.62, 0.063, 0.069]];
  const LEGH = [[1.3, -0.7, 0.105, 0.18], [1.16, -0.68, 0.124, 0.21], [1.04, -0.68, 0.112, 0.18], [0.94, -0.71, 0.088, 0.135], [0.84, -0.76, 0.074, 0.105], [0.74, -0.8, 0.061, 0.088],
    [0.66, -0.835, 0.054, 0.083], [0.6, -0.85, 0.056, 0.087], [0.55, -0.855, 0.054, 0.08], [0.5, -0.852, 0.046, 0.068], [0.42, -0.848, 0.039, 0.058], [0.3, -0.845, 0.038, 0.056],
    [0.21, -0.843, 0.044, 0.06], [0.165, -0.843, 0.05, 0.064], [0.125, -0.83, 0.043, 0.05], [0.095, -0.815, 0.04, 0.044], [0.077, -0.806, 0.044, 0.047], [0.07, -0.803, 0.05, 0.053], [0.035, -0.79, 0.056, 0.061], [0.0, -0.778, 0.062, 0.068]];
  const legX = (i, y) => (i < 2 ? mix(0.155, 0.172, sst(0.4, 1.1, y)) : mix(0.15, 0.198, sst(0.5, 1.15, y))) * (i % 2 ? -1 : 1);
  // 뼈 (이름 · 부모 · 몸 좌표 쉼 자세) — 다리 i: 0 왼앞 · 1 오른앞 · 2 왼뒤 · 3 오른뒤 · a 위 관절(어깨/엉덩이) · b 팔꿈치/뒷무릎 · c 앞무릎/비절 · d 구절
  const BONES0 = [['body', -1, [0, 0, 0]], ['nk', 'body', [0, 1.5, 0.72]], ['nk2', 'nk', [0, 1.84, 0.93]], ['hd', 'nk2', [0, 2.08, 1.05]],
    ['mn1', 'nk', [0, 1.8, 0.8]], ['mn2', 'nk2', [0, 2.01, 0.97]], ['fl', 'hd', [0, 2.15, 1.1]],
    ['tl0', 'body', [0, 1.5, -0.975]], ['tl1', 'tl0', [0, 1.24, -1.11]], ['tl2', 'tl1', [0, 0.95, -1.16]], ['tl3', 'tl2', [0, 0.66, -1.18]],
    ['rn', 'body', [0, 1.66, 0.5]], ['st0', 'body', [0.3, 0.99, 0.11]], ['st1', 'body', [-0.3, 0.99, 0.11]]];   // 고삐 끝(탄 사람 손으로) · 등자(탄 사람 발로) — 쉼 자세는 안 탔을 때
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1;
    if (i < 2) BONES0.push(['L' + i + 'a', 'body', [s * 0.17, 1.18, 0.64]], ['L' + i + 'b', 'L' + i + 'a', [s * 0.17, 1.0, 0.545]], ['L' + i + 'c', 'L' + i + 'b', [s * 0.16, 0.52, 0.56]], ['L' + i + 'd', 'L' + i + 'c', [s * 0.155, 0.165, 0.553]]);
    else BONES0.push(['L' + i + 'a', 'body', [s * 0.19, 1.3, -0.7]], ['L' + i + 'b', 'L' + i + 'a', [s * 0.2, 1.0, -0.52]], ['L' + i + 'c', 'L' + i + 'b', [s * 0.155, 0.58, -0.858]], ['L' + i + 'd', 'L' + i + 'c', [s * 0.15, 0.165, -0.843]]);
  }
  const HOOF = [[0.62 - 0.02, 0.0], [-0.778 - 0.02, 0.0]];   // 발굽 닿는 점 (z, y) 앞 · 뒤 (발굽 가운데)

  // ============ 만들기 ============
  // o: 스킨 { coat, belly, top(등), dark(갈기·꼬리), points(다리 끝), muzzle, hoof, fetlock, socks:[왼앞,오른앞,왼뒤,오른뒤 높이], blaze:'star'|'stripe'|'blaze',
  //          dapple(0~0.3), leath(안장), bridle, cloth(깔개), trim(깔개 테 · 쇠 장식), metal(등자·재갈), mane(갈기 색 끝), extra(ctx) }
  function make(o, lo) {
    const base = o.coat === undefined;
    // 정점 색은 선형 값으로 쓰여 화면에서 밝아진다 → 기본 갈색말은 어둡게 고름 (진한 적갈색 · 검은 갈기와 다리)
    const coat = C(o.coat || 0x3b1709), dark = C(o.dark || 0x0b0806);
    const PAL = {
      coat, dark, top: o.top ? C(o.top) : cmul(coat, base ? 0.7 : 0.88), belly: C(o.belly || (base ? 0x56290f : o.coat)),
      points: o.points === undefined ? (base ? dark : null) : o.points ? C(o.points) : null,
      muzzle: C(o.muzzle || (base ? 0x1c0d06 : o.coat)), hoof: C(o.hoof || 0x1c1713), hoofW: C(0x6a5a44), white: C(o.white || 0xe9e5dc),
      socks: o.socks || (base ? [0, 0, 0.2, 0] : [0, 0, 0, 0]), blaze: o.blaze === undefined ? (base ? 'star' : null) : o.blaze, dapple: o.dapple || 0,
      maneTip: o.mane ? C(o.mane) : cmul(dark, base ? 2.2 : 1.15), leath: C(o.leath || 0x1e0d06), brid: C(o.bridle || 0x140a05), cloth: C(o.cloth || 0x0f1a36),
      trim: o.trim ? C(o.trim) : null, metal: C(o.metal || 0x9aa0a6), eye: C(o.eye || 0x0a0503),
    };
    const S = { coat: new SB(), tack: new SB(), metal: new SB(), glow: new SB(), add: new SB() };
    const bones = BONES0.map((b) => [b[0], b[1], b[2].slice()]), bi = {};
    bones.forEach((b, i) => { bi[b[0]] = i; });
    const bone = (name, parent, pos) => { if (bi[name] === undefined) { bi[name] = bones.length; bones.push([name, parent, pos.slice()]); } return bi[name]; };
    const TK = lo ? S.coat : S.tack, MT = lo ? null : S.metal;   // 멀리서는 마구도 털 메시에 (쇠붙이는 숨김)
    const R = lo ? { bz: 13, ba: 10, nt: 5, na: 8, hs: 7, ha: 8, lr: 1, la: 6, mane: 5, tail: 4 } : { bz: 32, ba: 28, nt: 18, na: 22, hs: 22, ha: 22, lr: 0, la: 10, mane: 22, tail: 10 };
    const LF = [0, 1, 2, 3].map((i) => ['a', 'b', 'c', 'd'].map((k) => bi['L' + i + k]));
    const grain = (c, p, k = 0.06) => cmul(c, 1 - k / 2 + k * hsh(p[0] * 9.1, p[1] * 9.3, p[2] * 8.7));
    // 회색 말 얼룩: 3차원 세포 거리 (가까운 무작위 점까지)
    const cellD = (x, y, z, sp) => { const gx = Math.floor(x / sp), gy = Math.floor(y / sp), gz = Math.floor(z / sp); let d = 9; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { const X = gx + a, Y = gy + b, Z = gz + e, px = (X + hsh(X, Y, Z)) * sp, py = (Y + hsh(Y, Z, X)) * sp, pz = (Z + hsh(Z, X, Y)) * sp, q = Math.hypot(x - px, y - py, z - pz); if (q < d) d = q; } return d / sp; };
    const dap = (c, p, k) => { if (!k) return c; const d = cellD(p[0], p[1], p[2], 0.12), spot = 1 - sst(0.26, 0.5, d); return cmul(c, 1 + k * (spot * 0.7 - 0.45)); };

    // ----- 몸통 -----
    const bodyCol = (p) => {
      const x = p[0], y = p[1], z = p[2];
      let c = cmix(PAL.coat, PAL.top, 0.6 * sst(1.25, 1.6, y));
      c = cmix(c, PAL.belly, 0.85 * sst(1.08, 0.9, y));
      c = cmul(c, 1 + 3.2 * bodyBump(z, y, x));
      c = dap(c, p, PAL.dapple * sst(0.92, 1.15, y));
      return grain(c, p, 0.05);
    };
    const bodyW = (p) => {
      const x = p[0], y = p[1], z = p[2], s = x >= 0 ? 0 : 1, side = sst(0.05, 0.17, Math.abs(x));
      const kf = 0.8 * side * (1 - sst(0.55, 1.0, Math.hypot((z - 0.6) / 0.22, (y - 1.0) / 0.26)));
      const kh = 0.85 * side * (1 - sst(0.5, 1.0, Math.hypot((z + 0.7) / 0.36, (y - 1.06) / 0.34)));
      const kn = 0.55 * sst(0.6, 0.86, z) * sst(1.26, 1.5, y);
      return [bi.body, Math.max(0.05, 1 - kf - kh - kn), LF[s][0], kf, LF[2 + s][0], kh, bi.nk, kn];
    };
    {
      const rows = [];
      for (let i = 0; i <= R.bz; i++) {
        const u = i / R.bz, z = mix(Z0, Z1, (1 - Math.cos(Math.PI * u)) / 2), row = [];
        for (let j = 0; j < R.ba; j++) { const p = bodyPt(z, j / R.ba * Math.PI * 2); row.push(S.coat.v(p, bodyCol(p), bodyW(p))); }
        rows.push(row);
      }
      S.coat.rings(rows, true);
      const k0 = BK(Z0), p0 = [0, k0[3], Z0 - 0.015]; S.coat.cap(rows[0], p0, bodyCol(p0), bodyW(p0), [0, 0, -1]);
      const k1 = BK(Z1), p1 = [0, k1[3], Z1 + 0.012]; S.coat.cap(rows[R.bz], p1, bodyCol(p1), bodyW(p1), [0, 0, 1]);
    }
    // ----- 목 -----
    const wNeck = (t) => t < 0.14 ? [bi.body, 1 - sst(0, 0.14, t), bi.nk, sst(0, 0.14, t)] : t < 0.46 ? [bi.nk, 1] : t < 0.64 ? [bi.nk, 1 - sst(0.46, 0.64, t), bi.nk2, sst(0.46, 0.64, t)] : t < 0.9 ? [bi.nk2, 1] : [bi.nk2, 1 - sst(0.9, 1.0, t), bi.hd, sst(0.9, 1.0, t)];
    const neckCol = (p, t, ph) => {
      let c = cmix(PAL.coat, PAL.top, 0.55 * gs(ph, 0.9));
      c = cmix(c, PAL.belly, 0.4 * gs(Math.abs(ph) - Math.PI, 0.8) * sst(0.1, 0.4, t));
      return grain(dap(c, p, PAL.dapple * 0.8), p, 0.05);
    };
    {
      const rows = [];
      for (let i = 0; i <= R.nt; i++) { const t = i / R.nt, row = []; for (let j = 0; j < R.na; j++) { const ph = j / R.na * Math.PI * 2, p = neckPt(t, ph); row.push(S.coat.v(p, neckCol(p, t, ph > Math.PI ? ph - Math.PI * 2 : ph), wNeck(t))); } rows.push(row); }
      S.coat.rings(rows, true);
    }
    // ----- 머리 -----
    const WH = [bi.hd, 1];
    const blazeK = (s, ph) => {
      const a = Math.abs(ph); if (!PAL.blaze) return 0;
      if (PAL.blaze === 'star') return sst(0.055, 0.035, Math.hypot((s - 0.2) * 0.8, a * 0.07));
      const w = PAL.blaze === 'blaze' ? 0.62 + 0.2 * sst(0.6, 0.9, s) : 0.3 + 0.12 * sst(0.6, 0.9, s);
      return sst(w + 0.08, w - 0.08, a) * sst(0.1, 0.16, s) * (PAL.blaze === 'stripe' ? sst(0.99, 0.9, s) : 1);
    };
    const headCol = (p, s, ph) => {
      const a = Math.abs(ph);
      let c = cmix(PAL.coat, PAL.top, 0.25 * gs(a, 0.8));
      c = cmix(c, PAL.belly, 0.25 * gs(a - Math.PI, 0.9) * sst(0.0, 0.2, s));
      c = cmix(c, PAL.muzzle, sst(0.72, 0.86, s));
      c = cmix(c, PAL.white, blazeK(s, ph));
      c = cmix(c, cmul(PAL.muzzle, 0.25), gs(s - 0.9, 0.022) * gs(a - 1.22, 0.16));   // 콧구멍 안
      c = cmix(c, cmul(PAL.muzzle, 0.35), gs(s - 0.955, 0.016) * gs(a - 2.05, 0.35));  // 입술 선
      c = cmix(c, cmul(PAL.coat, 0.35), gs(s - 0.255, 0.035) * gs(a - 0.95, 0.24));   // 눈 둘레
      return grain(dap(c, p, PAL.dapple * 0.5 * sst(0.6, 0.3, s)), p, 0.04);
    };
    {
      const rows = [], ns = R.hs;
      for (let i = 0; i <= ns; i++) {
        const u = i / ns, s = -0.12 + 1.12 * (1 - Math.pow(1 - u, 1.35)), row = [];
        for (let j = 0; j < R.ha; j++) { const ph = j / R.ha * Math.PI * 2, pp = ph > Math.PI ? ph - Math.PI * 2 : ph, p = headPt(s, pp); row.push(S.coat.v(p, headCol(p, s, pp), WH)); }
        rows.push(row);
      }
      S.coat.rings(rows, true);
      const tp = [0, HT.y - 0.006, HT.z + 0.004]; S.coat.cap(rows[ns], tp, PAL.muzzle, WH, [0, HD.y, HD.z]);
    }
    // 눈 (쇠 재질 — 젖은 눈빛) + 속눈썹 그늘은 털 색으로
    const eyeAt = (sd) => { const p = headPt(0.255, sd * 0.95, -0.006); return p; };
    for (const sd of [1, -1]) {
      const p = eyeAt(sd), n = new V3(p[3], p[4], p[5]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), n);
      const m = new THREE.Matrix4().compose(new V3(p[0], p[1], p[2]), q, new V3(0.026, 0.021, 0.02));
      if (MT) MT.geo(new THREE.SphereGeometry(1, 10, 6), m, PAL.eye, WH);
      else S.coat.geo(new THREE.SphereGeometry(1, 6, 4), m, PAL.eye, WH);
    }
    // 귀 (머리 뼈 · 위로 조금 앞 · 바깥)
    for (const sd of [1, -1]) {
      const b0 = headPt(0.035, sd * 0.62, -0.012), dir = new V3(sd * 0.32, 0, 0).addScaledVector(HU, 0.74).addScaledVector(HD, -0.34).normalize();
      const fw = HD.clone().addScaledVector(dir, -HD.dot(dir)).normalize().add(new V3(sd * 0.45, 0, 0)).normalize(), side = new V3().crossVectors(fw, dir).normalize();
      const rows = [], NR = lo ? 3 : 5, NA = lo ? 4 : 7;
      for (let i = 0; i <= NR; i++) {
        const t = i / NR, L = 0.155 * t, wx = 0.036 * Math.sin(Math.PI * Math.pow(t, 0.7) * 0.92 + 0.25) * (1 - t * 0.6) + 0.002, wz = 0.028 * (1 - t) + 0.002, row = [];
        const cpt = new V3(b0[0], b0[1], b0[2]).addScaledVector(dir, L).addScaledVector(fw, 0.012 * Math.sin(Math.PI * t));
        for (let j = 0; j < NA; j++) {
          const a = j / NA * Math.PI * 2, q = cpt.clone().addScaledVector(side, Math.cos(a) * wx).addScaledVector(fw, Math.sin(a) * wz * (Math.sin(a) > 0 ? 0.35 : 1));
          const inner = Math.sin(a) > 0.3 ? 1 : 0, tipD = sst(0.7, 1.0, t);
          row.push(S.coat.v([q.x, q.y, q.z], cmix(cmix(PAL.coat, cmul(PAL.coat, 0.4), inner * 0.8), PAL.points || cmul(PAL.coat, 0.6), tipD * 0.8), WH));
        }
        rows.push(row);
      }
      S.coat.rings(rows, true);
    }
    // ----- 다리 -----
    for (let i = 0; i < 4; i++) {
      const K = i < 2 ? LEGF : LEGH, F = i < 2, sd = i % 2 ? -1 : 1, B4 = LF[i], kneeY = F ? 0.56 : 0.62, sock = PAL.socks[i] || 0;
      const wL = (y) => F
        ? (y > 1.06 ? [B4[0], 1] : y > 0.94 ? [B4[0], sst(0.94, 1.06, y), B4[1], 1 - sst(0.94, 1.06, y)] : y > 0.58 ? [B4[1], 1] : y > 0.47 ? [B4[1], sst(0.47, 0.58, y), B4[2], 1 - sst(0.47, 0.58, y)] : y > 0.21 ? [B4[2], 1] : y > 0.12 ? [B4[2], sst(0.12, 0.21, y), B4[3], 1 - sst(0.12, 0.21, y)] : [B4[3], 1])
        : (y > 1.04 ? [B4[0], 1] : y > 0.92 ? [B4[0], sst(0.92, 1.04, y), B4[1], 1 - sst(0.92, 1.04, y)] : y > 0.65 ? [B4[1], 1] : y > 0.52 ? [B4[1], sst(0.52, 0.65, y), B4[2], 1 - sst(0.52, 0.65, y)] : y > 0.21 ? [B4[2], 1] : y > 0.12 ? [B4[2], sst(0.12, 0.21, y), B4[3], 1 - sst(0.12, 0.21, y)] : [B4[3], 1]);
      const legCol = (p, y, a) => {
        const inner = Math.max(0, -Math.sin(a) * sd);   // 안쪽 (다리 사이)
        let c = cmix(PAL.coat, PAL.belly, 0.4 * inner * sst(1.1, 0.8, y));
        c = cmul(c, 1 - 0.12 * sst(0.9, 0.6, y));
        if (PAL.points) c = cmix(c, PAL.points, sst(kneeY + 0.16, kneeY - 0.02, y + 0.03 * Math.sin(a * 2 + i)));
        if (sock > 0) c = cmix(c, PAL.white, sst(sock + 0.012, sock - 0.012, y + 0.02 * Math.sin(a * 3 + i * 1.7)));
        if (o.fetlock && !sock) c = cmix(c, C(o.fetlock), gs(y - 0.15, 0.05) * 0.6);
        if (y < 0.076) c = cmix(sock > 0.08 ? PAL.hoofW : PAL.hoof, cmul(sock > 0.08 ? PAL.hoofW : PAL.hoof, 0.75), sst(0.06, 0.077, y));
        return grain(c, p, 0.05);
      };
      // 단면 사이를 더 촘촘히 (멀리서는 키만)
      const ys = []; for (let k = 0; k < K.length; k++) { ys.push(k); if (!lo && k < 2) ys.push(k + 0.5); }
      const rows = [], na = R.la, keepK = lo ? [0, 2, 4, 6, 9, 12, 14, 17, K.length - 1] : null;
      for (const kk of (keepK || ys)) {
        const k0 = Math.floor(kk), f = kk - k0, A0 = K[k0], A1 = K[Math.min(K.length - 1, k0 + 1)];
        const y = mix(A0[0], A1[0], f), z = mix(A0[1], A1[1], f), rx = mix(A0[2], A1[2], f), rz = mix(A0[3], A1[3], f), x = legX(i, y), row = [];
        for (let j = 0; j < na; j++) {
          const a = j / na * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          // 정강이: 앞은 평평 · 뒤는 힘줄 · 구절 뒤 혹(ergot) · 비절 끝 뒤로
          let ex = rx * SP(sa, y < 0.45 && y > 0.18 ? 2.5 : 2.1), ez = rz * SP(ca, y < 0.45 && y > 0.18 ? 2.5 : 2.1);
          if (ca < 0) ez *= 1 + 0.18 * gs(y - 0.155, 0.03) + (F ? 0.12 * gs(y - 1.03, 0.07) : 0.14 * gs(y - 0.6, 0.04));   // 구절 뒤 · 팔꿈치 끝 · 비절 끝
          if (y < 0.075) ez += 0.012 * (1 - y / 0.075) * (ca > 0 ? 1 : 0.2);   // 발굽 앞 기울기
          const p = [x + ex, y, z + ez];
          row.push(S.coat.v(p, legCol(p, y, a), wL(y)));
        }
        rows.push(row);
      }
      S.coat.rings(rows, true);
      const last = K[K.length - 1]; S.coat.cap(rows[rows.length - 1], [legX(i, 0), 0.0, last[1] + 0.005], cmul(PAL.hoof, 0.6), wL(0), [0, -1, 0]);
      S.coat.cap(rows[0], [legX(i, K[0][0]), K[0][0] + 0.02, K[0][1]], PAL.coat, wL(K[0][0]), [0, 1, 0]);   // 몸 속 위 마개
    }
    // ----- 갈기 · 앞머리 · 꼬리 (가닥) -----
    const hairCol = (u, j) => cmix(cmul(PAL.dark, 0.92 + 0.16 * hsh(j, 3.1, 7.7)), PAL.maneTip, sst(0.45, 1.0, u) * 0.55);
    const maneW = (t, u) => { const n = wNeck(t), m = t < 0.6 ? bi.mn1 : bi.mn2, k = 0.85 * sst(0.0, 0.7, u); const W = []; for (let q = 0; q < n.length; q += 2) W.push(n[q], n[q + 1] * (1 - k)); W.push(m, k); return W; };
    {
      // 목덜미 털 능선 (갈기 뿌리)
      const rows = [], N = lo ? 4 : 18, NA = lo ? 4 : 5;
      for (let i = 0; i <= N; i++) {
        const t = mix(0.13, 0.97, i / N), row = [], c0 = neckPt(t, 0, 0);
        for (let j = 0; j < NA; j++) { const a = -Math.PI / 2 + j / (NA - 1) * Math.PI, p = neckPt(t, a * 0.32, 0.004 + 0.028 * Math.cos(a) * sst(0.13, 0.2, t) * sst(0.97, 0.9, t)); row.push(S.coat.v(p, cmul(PAL.dark, 0.95), wNeck(t))); }
        rows.push(row);
      }
      S.coat.rings(rows, false);
      // 머리채: 목덜미에서 오른쪽(−x)으로 넘어가 흘러내림 · 가닥마다 길이 · 굽이 다르게
      const n = R.mane;
      for (let j = 0; j < n; j++) {
        const t = mix(0.15, 0.95, (j + 0.5) / n) + (hsh(j, 1, 2) - 0.5) * 0.02, len = mix(0.24, 0.36, hsh(j, 5, 1)) * (t > 0.85 ? 0.7 : 1), side = -1;
        const pts = [], sides = [], wid = [], cols = [], Ws = [], NSEG = lo ? 3 : 5, lay = 0.014 * (j % 2) + 0.006 * hsh(j, 8, 8);
        for (let k = 0; k <= NSEG; k++) {
          // 목덜미에서 옆으로 넘어가 목에 붙어 흘러내림 (끝은 조금 들려 굽음)
          const u = k / NSEG, ph = side * mix(0.18, 1.5, Math.min(1, u * 1.35)), drop = Math.max(0, u - 0.6) * len * 1.1;
          const p = neckPt(Math.max(0.1, t - u * 0.05), ph, 0.016 + lay + 0.016 * u);
          p[1] -= drop; p[2] -= drop * 0.3; p[0] += side * (0.012 * u + 0.02 * Math.max(0, u - 0.7));
          pts.push([p[0], p[1], p[2]]); NC.getTangent(t, _nt); sides.push([0, _nt.y, _nt.z]);
          wid.push(mix(0.09, 0.035, u * u) * (0.8 + 0.4 * hsh(j, 2, 9)) * (lo ? 1.6 : 1)); cols.push(hairCol(u, j)); Ws.push(maneW(t, u));
        }
        S.coat.ribbon(pts, sides, wid, cols, Ws);
      }
      // 앞머리 (정수리 → 이마)
      const nf = lo ? 1 : 5;
      for (let j = 0; j < nf; j++) {
        const ph0 = (j - (nf - 1) / 2) * 0.16, pts = [], sides = [], wid = [], cols = [], Ws = [];
        for (let k = 0; k <= 4; k++) { const u = k / 4, s = mix(0.0, 0.27 + 0.03 * hsh(j, 2, 2), u), p = headPt(s, ph0 * (1 - u * 0.3), 0.012 + 0.01 * (1 - u)); pts.push([p[0], p[1], p[2]]); sides.push([1, 0, 0]); wid.push(mix(0.05, 0.012, u)); cols.push(hairCol(u, j + 40)); Ws.push([bi.hd, 1 - u * 0.9, bi.fl, u * 0.9]); }
        S.coat.ribbon(pts, sides, wid, cols, Ws);
      }
    }
    {
      // 꼬리: 꼬리뼈(털 색) + 결 있는 털 다발(골 진 단면) + 흩날리는 가닥
      const T0 = bones[bi.tl0][2], T1 = bones[bi.tl1][2], T2 = bones[bi.tl2][2], T3 = bones[bi.tl3][2];
      const tW = (y) => y > T1[1] ? [bi.tl0, sst(T1[1], T0[1], y), bi.tl1, 1 - sst(T1[1], T0[1], y)] : y > T2[1] ? [bi.tl1, sst(T2[1], T1[1], y), bi.tl2, 1 - sst(T2[1], T1[1], y)] : y > T3[1] ? [bi.tl2, sst(T3[1], T2[1], y), bi.tl3, 1 - sst(T3[1], T2[1], y)] : [bi.tl3, 1];
      const dock = crv([[0, T0[1] + 0.04, T0[2] + 0.06], [0, T0[1], T0[2]], [0, (T0[1] + T1[1]) / 2, (T0[2] + T1[2]) / 2 - 0.01], T1], lo ? 3 : 6);
      S.coat.sweep(dock, dock.map((_, k) => mix(0.058, 0.04, k / (dock.length - 1))), lo ? 5 : 10, (k) => cmix(PAL.coat, PAL.dark, k / (dock.length - 1)), (k) => tW(dock[k][1]), false);
      // 털 다발
      const path = crv([[0, T0[1] - 0.02, T0[2] - 0.05], [0, T1[1], T1[2] - 0.04], [0, T2[1], T2[2] - 0.02], [0, T3[1], T3[2]], [0, 0.43, T3[2] + 0.03]], lo ? 4 : 11);
      const rad = (u) => 0.055 + 0.068 * Math.sin(Math.PI * Math.min(1, u * 1.2)) * (1 - u * 0.35) + 0.012;
      const rows = [], NA = lo ? 5 : 16, Tq = new V3(), Nq = new V3();
      for (let k = 0; k < path.length; k++) {
        const u = k / (path.length - 1), a0 = path[Math.max(0, k - 1)], a1 = path[Math.min(path.length - 1, k + 1)];
        Tq.set(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]).normalize(); Nq.set(0, Tq.z, -Tq.y).normalize();
        const row = [], r = rad(u) * (k === path.length - 1 ? 0.25 : 1);
        for (let j = 0; j < NA; j++) {
          const a = j / NA * Math.PI * 2, fl = 1 + (lo ? 0 : 0.17 * Math.sin(a * 7 + u * 3) + 0.08 * Math.sin(a * 13 + 1)), rr = r * fl;
          const p = [Math.sin(a) * rr * 1.05, path[k][1] + Nq.y * Math.cos(a) * rr, path[k][2] + Nq.z * Math.cos(a) * rr];
          row.push(S.coat.v(p, cmul(hairCol(u, j), 0.85 + 0.3 * (fl - 1) + 0.1), tW(p[1])));
        }
        rows.push(row);
      }
      S.coat.rings(rows, true);
      // 흩날리는 가닥
      const nw = lo ? 0 : 7;
      for (let j = 0; j < nw; j++) {
        const a = j / nw * Math.PI * 2 + 0.3, sp = 0.05 + 0.04 * hsh(j, 9, 9), end = 0.42 + 0.12 * hsh(j, 4, 4), pts = [], sides = [], wid = [], cols = [], Ws = [];
        for (let k = 0; k <= 6; k++) { const u = k / 6, y = mix(T1[1] + 0.02, end, u), z = mix(T1[2] - 0.04, T3[2] + 0.01, u) - 0.02 * Math.sin(Math.PI * u); const r2 = rad(u) * 0.9 + sp * Math.sin(Math.PI * u * 0.8); pts.push([Math.sin(a) * r2, y, z + Math.cos(a) * r2 * 0.8]); sides.push([Math.cos(a), 0, -Math.sin(a)]); wid.push(mix(0.05, 0.012, u)); cols.push(hairCol(u, j + 70)); Ws.push(tW(y)); }
        S.coat.ribbon(pts, sides, wid, cols, Ws);
      }
    }
    // ============ 마구 ============
    const WB = [bi.body, 1];
    // 안장 깔개: 몸 위에 펴서 덮음 (아래 끝 둥근 모서리)
    const padB = (z) => { const r = 0.11, a = -0.47, b = 0.37; const dz = Math.max(0, a + r - z, z - (b - r)); return 1.19 + r - Math.sqrt(Math.max(0, r * r - dz * dz)); };
    {
      const NZ = lo ? 3 : 12, NU = lo ? 4 : 12, rows = [], tgt = S.coat;
      for (let i = 0; i <= NZ; i++) {
        const z = mix(-0.47, 0.37, i / NZ), thB = bodyTh(z, padB(z)), row = [];
        for (let j = 0; j <= NU; j++) { const u = j / NU * 2 - 1, th = u * thB, p = bodyPt(z, th, 0.012 + 0.006 * (1 - u * u)); row.push(tgt.v(p, grain(PAL.cloth, p, 0.05), WB)); }
        rows.push(row);
      }
      tgt.rings(rows, false);
      // 깔개 테두리 (끈 · 금속 테면 쇠 재질)
      if (!lo) {
        const edge = [];
        for (let i = 0; i <= 18; i++) { const z = mix(-0.47, 0.37, i / 18), p = bodyPt(z, bodyTh(z, padB(z)) - 0.004, 0.017); edge.push([p[0], p[1], p[2]]); }
        for (const sd of [1, -1]) (PAL.trim ? S.metal : S.tack).sweep(edge.map((p) => [p[0] * sd, p[1], p[2]]), 0.0065, 4, PAL.trim || cmul(PAL.cloth, 0.55), WB, false);
      }
    }
    // 안장: 앉는 자리(앞테 · 뒤테) — 몸 위 두께로 단면을 쌓음 · 양 끝은 몸까지 벽
    // 앉는 자리 높이 (뒤테 → 가장 낮은 자리 → 앞테 — 양 끝은 몸으로 내려앉음) · 앉는 자리 반폭
    const SEAT = curveK([[-0.43, 1.62], [-0.39, 1.735], [-0.34, 1.8], [-0.29, 1.8], [-0.2, 1.758], [-0.08, 1.722], [0.05, 1.728], [0.17, 1.752], [0.25, 1.782], [0.31, 1.775], [0.36, 1.71], [0.4, 1.645]]);
    const SEATW = curveK([[-0.43, 0.15], [-0.32, 0.17], [-0.1, 0.16], [0.1, 0.12], [0.26, 0.095], [0.4, 0.08]]);
    const seatOff = (z, th) => { const b = bodyPt(z, th), hw = SEATW(z)[0], ax = Math.abs(b[0]), top = SEAT(z)[0] - 0.035 * (ax / hw) * (ax / hw), k = 1 - sst(hw - 0.015, hw + 0.075, ax); return 0.024 + Math.max(0, top - b[1] - 0.024) * k; };
    {
      const NZ = lo ? 4 : 16, NU = lo ? 6 : 18, rows = [], walls = [[], []];
      for (let i = 0; i <= NZ; i++) {
        const z = mix(-0.43, 0.4, i / NZ), thB = bodyTh(z, 1.47), row = [], wrow = [];
        for (let j = 0; j <= NU; j++) {
          const u = j / NU * 2 - 1, th = u * thB, off = seatOff(z, th), p = bodyPt(z, th, off), hi = sst(0.03, 0.1, off);
          const c = cmul(PAL.leath, 0.82 + 0.25 * hi - 0.12 * gs(off - 0.06, 0.02));
          row.push(TK.v(p, c, WB));
          if (i === 0 || i === NZ) wrow.push(TK.v(bodyPt(z, th, 0.0), cmul(PAL.leath, 0.7), WB));
        }
        rows.push(row);
        if (i === 0) walls[0] = [wrow, row.map((k) => k)]; if (i === NZ) walls[1] = [row.map((k) => k), wrow];
      }
      TK.rings(rows, false);
      // 앞 · 뒤 벽 (따로 정점 — 모서리 각지게)
      walls.forEach(([A, B], wi) => {
        const ra = A.map((k) => TK.v([TK.p[3 * k], TK.p[3 * k + 1], TK.p[3 * k + 2]], [TK.c[3 * k], TK.c[3 * k + 1], TK.c[3 * k + 2]], WB));
        const rb = B.map((k) => TK.v([TK.p[3 * k], TK.p[3 * k + 1], TK.p[3 * k + 2]], [TK.c[3 * k] * 0.85, TK.c[3 * k + 1] * 0.85, TK.c[3 * k + 2] * 0.85], WB));
        TK.rings([ra, rb], false, [0, 0, wi ? 1 : -1]);
      });
      if (!lo) {
        // 앉는 자리 가장자리 바느질 테 · 뒤테 위 테
        // 앉는 자리 가장자리 바느질 테 (앉는 자리 폭 끝을 따라)
        const seam = []; for (let i = 0; i <= 12; i++) { const z = mix(-0.36, 0.33, i / 12), hw = SEATW(z)[0]; let a = 0, b = 1.4; for (let k = 0; k < 16; k++) { const m = (a + b) / 2; if (bodyPt(z, m)[0] < hw - 0.01) a = m; else b = m; } const th = (a + b) / 2, p = bodyPt(z, th, seatOff(z, th) + 0.004); seam.push([p[0], p[1], p[2]]); }
        for (const sd of [1, -1]) S.tack.sweep(seam.map((p) => [p[0] * sd, p[1], p[2]]), 0.0055, 3, cmul(PAL.leath, 0.55), WB, false);
        // 안장날개 (무릎 쪽으로 앞이 길게) + 무릎받이 + 등자 쇠고리(D 링)
        for (const sd of [1, -1]) {
          const NV = 8, NW = 8, rows2 = [];
          for (let a = 0; a <= NV; a++) {
            const v = a / NV, y = mix(1.5, 1.2, v), zb = mix(-0.11, -0.06, v) + 0.05 * sst(0.75, 1.0, v), zf = mix(0.25, 0.36, v) - 0.08 * sst(0.8, 1.0, v), row = [];
            for (let b = 0; b <= NW; b++) { const z = mix(zb, zf, b / NW), th = bodyTh(z, y), p = bodyPt(z, sd * th, 0.038 + 0.008 * (1 - v)); row.push(S.tack.v(p, cmul(PAL.leath, 0.95 + 0.1 * (1 - v)), WB)); }
            rows2.push(row);
          }
          S.tack.rings(rows2, false, [sd, 0, 0]);
          const roll = []; for (let a = 0; a <= 8; a++) { const v = a / 8, y = mix(1.47, 1.26, v), z = mix(0.235, 0.33, v) - 0.06 * sst(0.8, 1.0, v), p = bodyPt(z, sd * bodyTh(z, y), 0.055); roll.push([p[0], p[1], p[2]]); }
          S.tack.sweep(roll, roll.map((_, k) => 0.016 * Math.sin(Math.PI * (0.15 + 0.7 * k / 8))), 5, cmul(PAL.leath, 0.8), WB, true);
          const d = bodyPt(0.27, sd * bodyTh(0.27, 1.6), 0.07); S.metal.geo(new THREE.TorusGeometry(0.018, 0.004, 4, 8), new THREE.Matrix4().compose(new V3(d[0], d[1], d[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), new V3(1, 1, 1)), PAL.trim || PAL.metal, WB);
        }
        // 복대 (배 밑으로 한 바퀴) + 버클
        { const rows3 = [], NA = 16; for (let a = 0; a <= 1; a++) { const z = mix(0.08, 0.16, a), th0 = bodyTh(z, 1.24), row = []; for (let b = 0; b <= NA; b++) { const th = mix(th0, Math.PI * 2 - th0, b / NA), p = bodyPt(z, th, 0.014); row.push(S.tack.v(p, cmul(PAL.leath, 0.75), WB)); } rows3.push(row); } S.tack.rings(rows3, false);
          for (const sd of [1, -1]) { const p = bodyPt(0.12, sd * bodyTh(0.12, 1.25), 0.03); S.metal.geo(new THREE.BoxGeometry(0.01, 0.045, 0.06), new THREE.Matrix4().makeTranslation(p[0], p[1], p[2]), PAL.trim || PAL.metal, WB); } }
      }
    }
    // 등자 가죽 + 등자: 쉼 자세는 안장날개 아래로 늘어뜨림 — 사람이 타면 등자 뼈(st0 · st1)가 발 자리(rig.stirrup)로 (08_vehicle_horse.js)
    for (const sd of [1, -1]) {
      if (lo) break;
      const ST = bones[bi[sd > 0 ? 'st0' : 'st1']][2], WS = [bi[sd > 0 ? 'st0' : 'st1'], 1];
      const top = bodyPt(0.2, sd * bodyTh(0.2, 1.52), 0.05), mid = bodyPt(0.16, sd * bodyTh(0.16, 1.3), 0.058), eye = [ST[0], ST[1] + 0.13, ST[2]];
      const path = crv([[top[0], top[1], top[2]], [mid[0], mid[1], mid[2]], [ST[0] + sd * 0.012, ST[1] + 0.27, ST[2] + 0.02], eye], 8), side = path.map(() => [0, 0, 1]);
      const pw = path.map((p, k) => { const t = sst(0.35, 1.0, k / (path.length - 1)); return [bi.body, 1 - t, WS[0], t]; });
      S.tack.strip(path, side, 0.024, [sd, 0, 0], cmul(PAL.leath, 0.85), pw);
      S.tack.strip(path.map((p) => [p[0] - sd * 0.003, p[1], p[2]]), side, 0.024, [-sd, 0, 0], cmul(PAL.leath, 0.7), pw);
      // 등자 쇠: 위가 둥근 고리 (발이 앞뒤로 들어가게 고리 면 = x-y) + 발판
      const ring = [], cx = ST[0], cz = ST[2];
      for (let k = 0; k <= 10; k++) { const a = Math.PI * (k / 10); ring.push([cx + Math.cos(a) * 0.055, ST[1] + 0.035 + Math.sin(a) * 0.085, cz]); }
      ring.unshift([cx + 0.06, ST[1] - 0.005, cz]); ring.push([cx - 0.06, ST[1] - 0.005, cz]);
      S.metal.sweep(ring, 0.0075, 5, PAL.trim || PAL.metal, WS, true);
      S.metal.geo(new THREE.BoxGeometry(0.13, 0.012, 0.055), new THREE.Matrix4().makeTranslation(cx, ST[1] - 0.006, cz), cmul(PAL.trim || PAL.metal, 0.75), WS);
    }
    // ----- 굴레 (머리 뼈) · 재갈 · 고삐 -----
    const BIT = (sd) => headPt(0.875, sd * 2.0, 0.006);
    if (!lo) {
      const strap = (pts, w) => {   // pts: [[s, ph]] → 머리 겉면을 따라 끈
        const P = crv(pts.map(([s, ph]) => headPt(s, ph, 0.007).slice(0, 3)), Math.max(6, pts.length * 3)), side = [], nr = [];
        for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], t = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); const c = new V3(P[k][0], P[k][1], P[k][2]).sub(new V3(0, HJ.y, HJ.z).addScaledVector(HD, HD.dot(new V3(P[k][0], P[k][1] - HJ.y, P[k][2] - HJ.z)))).normalize(); const s2 = new V3().crossVectors(t, c).normalize(); side.push([s2.x, s2.y, s2.z]); nr.push(c); }
        const mid = nr[nr.length >> 1]; S.tack.strip(P, side, w, [mid.x, mid.y, mid.z], PAL.brid, P.map(() => WH));
      };
      strap([[0.03, -1.75], [0.02, -1.2], [0.01, -0.5], [0.005, 0], [0.01, 0.5], [0.02, 1.2], [0.03, 1.75]], 0.024);          // 정수리끈
      strap([[0.09, -1.35], [0.085, -0.6], [0.08, 0], [0.085, 0.6], [0.09, 1.35]], 0.018);                                    // 이마끈
      for (const sd of [1, -1]) strap([[0.03, sd * 1.75], [0.25, sd * 1.72], [0.5, sd * 1.82], [0.72, sd * 1.95], [0.86, sd * 2.0]], 0.02);   // 볼끈
      strap([[0.6, 0], [0.6, 0.8], [0.61, 1.6], [0.62, 2.4], [0.63, 3.14], [0.62, 3.88], [0.61, 4.68], [0.6, 5.48], [0.6, 6.28]], 0.026);    // 코끈
      for (const sd of [1, -1]) strap([[0.03, sd * 1.8], [-0.02, sd * 2.3], [-0.06, sd * 2.8], [-0.08, sd * 3.14]], 0.016);   // 목끈
      for (const sd of [1, -1]) {
        const b = BIT(sd), n = new V3(b[3], b[4], b[5]).normalize();
        S.metal.geo(new THREE.TorusGeometry(0.028, 0.0045, 4, 12), new THREE.Matrix4().compose(new V3(b[0], b[1], b[2]).addScaledVector(n, 0.006), new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), n), new V3(1, 1, 1)), PAL.trim || PAL.metal, WH);
        const e = headPt(0.088, sd * 1.4, 0.012), en = new V3(e[3], e[4], e[5]).normalize();   // 이마끈 끝 장식
        S.metal.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 12), new THREE.Matrix4().compose(new V3(e[0], e[1], e[2]), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), en), new V3(1, 1, 1)), PAL.trim || PAL.metal, WH);
      }
      // 고삐: 재갈 → 목 옆 → 기갑 위 (쉼) — 사람이 타면 고삐 뼈(rn)가 손 자리(rig.rein)로 올라가 고삐가 목에서 떠오름
      const RN = bones[bi.rn][2];
      for (const sd of [1, -1]) {
        const b = BIT(sd), n1 = neckPt(0.66, sd * 1.15, 0.03), n2 = neckPt(0.34, sd * 1.0, 0.035);
        const ctl = [[b[0], b[1], b[2]], [n1[0], n1[1] + 0.01, n1[2]], [n2[0], n2[1] + 0.02, n2[2]], [sd * 0.1, RN[1], RN[2]]];
        const P = crv(ctl, 14), Wc = [[bi.hd, 1], [bi.nk2, 1], [bi.nk, 1], [bi.rn, 1]];
        const wr = (k) => { const u = k / (P.length - 1), f = u * 3, a = Math.min(2, Math.floor(f)), t = f - a, r = sst(0.3, 1.0, u); return [Wc[a][0], (1 - t) * (1 - r), Wc[a + 1][0], t * (1 - r), bi.rn, r]; };
        S.tack.sweep(P, 0.0075, 4, cmul(PAL.brid, 1.1), wr, false);
      }
    }
    // ----- 고급 스킨 부품 -----
    if (o.extra) o.extra({ S, lo, bi, bone, bones, PAL, o, WB, WH, wNeck, bodyPt, bodyTh, neckPt, headPt, HJ, HD, HU, HL, NC, crv, C, cmix, cmul, mix, sst, gs, hsh, cl, V3, eyeAt });
    return { S, bones, bi };
  }

  const IDENT = new THREE.Matrix4();
  // 스킨 하나 분 지오메트리 (정밀 + 간략) — VehModels.geos 가 한 번만 부르고 모든 말이 같이 씀
  function build(o = {}) {
    const H = make(o, false), L = make(o, true), bs = new THREE.Sphere(new V3(0, 1.25, 0.05), o.bsR || 2.6), geo = {};
    for (const k of ['coat', 'tack', 'metal', 'glow', 'add']) {
      const g = H.S[k].build(bs); if (!g) continue;
      const gl = L.S[k].build(bs); g.userData.lo = gl || 0; geo[k] = g;
    }
    const bones = H.bones.map((b) => ({ n: b[0], p: typeof b[1] === 'string' ? H.bi[b[1]] : -1, pos: b[2] }));
    const inv = bones.map((b) => new THREE.Matrix4().makeTranslation(-b.pos[0], -b.pos[1], -b.pos[2]));
    return { skel: { bones, inv, geo, kind: o.kind || null, rest: bones.map((b) => b.pos) }, rig: { rein: [0.1, 2.0, 0.32], stirrup: [0.385, 0.965, 0.06] } };   // 탄 사람 손(고삐 끝) · 발 앞꿈치(등자 발판 위) — 04_motion.js poseRider 와 맞춤
  }
  // ---------- 재질 (스킨드) ----------
  let SM = null;
  function smats() {
    if (SM) return SM;
    const env = Models.env, S = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: env, vertexColors: true, skinning: true }, o));
    SM = {
      coat: S({ roughness: 0.56, metalness: 0.0, envMapIntensity: 0.42 }),
      tack: S({ roughness: 0.42, metalness: 0.05, envMapIntensity: 0.6 }),
      metal: S({ roughness: 0.24, metalness: 0.92, envMapIntensity: 1.25 }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, skinning: true }),
      add: new THREE.MeshBasicMaterial({ vertexColors: true, skinning: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      wreck: S({ vertexColors: false, color: 0x24211e, roughness: 0.95, metalness: 0.25, envMapIntensity: 0.1 }),
    };
    return SM;
  }
  // 말 한 마리: 뼈 · 스킨드 메시를 parts 에 붙임 (05_models_veh.js instance)
  function attach(parts, K) {
    const M = smats(), B = K.bones.map((b) => { const o = new THREE.Bone(); o.name = b.n; return o; });
    K.bones.forEach((b, i) => { const o = B[i]; if (b.p < 0) { o.position.fromArray(b.pos); parts.body.add(o); } else { const q = K.bones[b.p].pos; o.position.set(b.pos[0] - q[0], b.pos[1] - q[1], b.pos[2] - q[2]); B[b.p].add(o); } });
    const skel = new THREE.Skeleton(B, K.inv), by = {};
    B.forEach((o) => { by[o.name] = o; });
    const fx = [];
    for (const k of ['coat', 'tack', 'metal', 'glow', 'add']) {
      const g = K.geo[k]; if (!g) continue;
      const fxk = k === 'glow' || k === 'add', m = new THREE.SkinnedMesh(g, fxk ? M[k].clone() : M[k]);
      m.bind(skel, IDENT); m.castShadow = !fxk; m.receiveShadow = false;
      if (fxk) { m.userData.fx = true; fx.push(m); }
      parts.body.add(m); parts.meshes.push(m);
    }
    parts.neck = by.nk; parts.tail = by.tl0; parts.bones = by; parts.skel = skel; parts.hkind = K.kind; parts.hfx = fx;
    parts.legs = [0, 1, 2, 3].map((i) => ({ hip: by['L' + i + 'a'], mid: by['L' + i + 'b'], knee: by['L' + i + 'c'], fet: by['L' + i + 'd'], front: i < 2 ? 1 : 0, side: i % 2 ? -1 : 1 }));
    parts.hrest = K.rest; parts.hbi = {}; K.bones.forEach((b, i) => { parts.hbi[b.n] = i; });
    if (K.kind && SHOW[K.kind]) SHOW[K.kind](parts);   // 진열 자세 (로비 · 상점 — 경기에서는 걸음걸이가 덮어씀)
    return parts;
  }
  // ---------- 겉면 묻기 (10_dm_knight.js 마갑이 새 몸에 딱 붙게) ----------
  // 몸 단면(근육 덩어리 빼고) 안인지 · 몸 안 o 에서 d(단위) 방향으로 겉면까지 거리 (+ 근육 덩어리)
  function insideBody(x, y, z) { if (z < Z0 || z > Z1) return false; const k = BK(z), dy = y - k[3], up = dy >= 0, h = up ? k[0] - k[3] : k[3] - k[1], n = up ? k[4] : k[5]; return Math.pow(Math.abs(x / k[2]), n) + Math.pow(Math.abs(dy / h), n) <= 1; }
  function bodyHit(o, d) {
    const at = (t) => insideBody(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t);
    let t = 0; while (t < 3 && at(t)) t += 0.03;
    let a = Math.max(0, t - 0.03), b = t; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (at(m)) a = m; else b = m; }
    const m = (a + b) / 2; return m + Math.max(0, bodyBump(o.z + d.z * m, o.y + d.y * m, o.x + d.x * m));
  }
  const eyePt = (sd) => headPt(0.255, sd * 0.95, -0.006);
  function earAt(sd) { const b0 = headPt(0.035, sd * 0.62, -0.012), dir = new V3(sd * 0.32, 0, 0).addScaledVector(HU, 0.74).addScaledVector(HD, -0.34).normalize(); return { p: new V3(b0[0], b0[1], b0[2]), dir }; }
  const SHAPE = { bodyHit, insideBody, bodyPt, neckPt, headPt, eyePt, earAt, NK0: [0, 1.5, 0.72] };
  const SHOW = {};   // 고급 스킨 진열 자세: SHOW[kind] = (parts) => …
  const ANIM = {};   // 고급 스킨 움직이는 부품 (날개 · 불꽃): ANIM[kind] = (P, v, st, dt) => … — 08_vehicle_horse.js 가 걸음마다 부름
  const wreckMat = () => smats().wreck;
  return { build, attach, smats, wreckMat, SHOW, ANIM, SHAPE, SB, curveK, HOOF, BONES0 };
})();
