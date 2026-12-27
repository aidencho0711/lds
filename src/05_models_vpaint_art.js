// ============================================================
// 05_models_vpaint_art.js — v42.92 차량 무늬 도안: 차체를 재서(fit) 그 차에 맞춰 그리는 무늬 여섯 가지
//  · 전에는 모든 차에 같은 숫자로 찍은 납작한 도형이라 어깨선 · 휠 아치 · 문턱과 어긋났음 → 차마다 차체 모양(도색 메시)을 옆에서 재서 그 선을 따라 그림
//  · fit(P): 옆에서 본 차체 폭 지도 → 어깨선(xs 폭 · ys 높이 — z 칸마다) · 문턱 · 휠 아치(가운데 · 반지름) · 앞유리 밑동 · 뒷유리 끝
//  · 도안 좌표: z(앞뒤) × d(어깨선에서 표면을 따라 잰 거리 — 위 · 보닛 안쪽 +, 문 · 문턱 쪽 −): d = (y − ys) + (xs − |x|) · 어깨에서 12 cm 아래 옆면은 높이만(y − ys — 문이 파인 차에서도 선이 곧게)
//    어깨에서 표면과 직각으로 만나는 45° 면이라 옆면이든 윗면이든 선이 번지지 않음 (펜더가 부풀면 선도 같이 부풂)
//  · 도안 한 장(1024² RGB565 · 스킨 + 무늬마다 한 번): 위 절반 S = 옆 도안(z, d) · 가운데 T = 위에서 본 도안(z, |x| — 보닛 · 지붕 · 뒤 덮개) · 아래 D = 글자판(좌우에서 모두 바로 읽힘)
//    색이 아니라 잉크 자리만 담음 — 빨강 = 주 잉크 · 초록 = 포인트 · 파랑 = 셋째 (D 의 파랑 = 지우개). 잉크 색은 차 색을 보고 고름(inks — 어두운 차에는 밝은 잉크) → 같은 도안을 모든 색이 같이 씀
//  · 셰이더(05_models_vpaint.js)는 가까이서 잉크 가장자리를 다시 또렷하게 세움 (작은 도안으로도 창고에서 번지지 않음)
// ============================================================
const VehArt = (() => {
  const NS = 32, SZ = 1024, HS = 512, HT = 320, HD = 192, D1 = 1.35, D0 = -0.85, AX = 1.1, MG = 0.04;   // NS: 어깨선 칸 수(셰이더 uPf 는 NS + 1) · HS/HT/HD: 도안 줄 수
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const lerp1 = (a, b, t) => a + (b - a) * t;
  const med = (A, r) => A.map((_, i) => { const w = []; for (let k = -r; k <= r; k++) w.push(A[clamp(i + k, 0, A.length - 1)]); return w.sort((a, b) => a - b)[r]; });
  const gauss = (A, s) => { const r = Math.ceil(s * 2.5); return A.map((_, i) => { let v = 0, w = 0; for (let k = -r; k <= r; k++) { const g = Math.exp(-k * k / (2 * s * s)); v += g * A[clamp(i + k, 0, A.length - 1)]; w += g; } return v / w; }); };
  // 빈 칸(NaN)을 이웃 사이로 채움 (끝은 가장 가까운 값)
  const fill = (A) => { let p = -1; const n = A.length; for (let i = 0; i <= n; i++) if (i === n || A[i] === A[i]) { for (let k = p + 1; k < i; k++) A[k] = p < 0 ? (i < n ? A[i] : NaN) : i === n ? A[p] : lerp1(A[p], A[i], (k - p) / (i - p)); p = i; } return A; };

  // ---------- 차체 재기 (도색 메시 · 유리 · 바퀴 — 스킨마다 한 번 · PC 10~35 ms 라 경기 중에는 여러 프레임에 나눠서: want) ----------
  const FIT = new WeakMap();   // 차체 지오메트리 → 잰 값 (실제 차를 받기 전 · 후 모양이 다르면 따로)
  const srcOf = (P) => P.paintMeshes.filter((m) => m.parent === P.body && !m.userData.evoPaint), geoOf = (m) => m && (m.userData.hiG || m.geometry);
  function fit(P) { const key = geoOf(srcOf(P)[0]); if (!key) return null; if (!FIT.has(key)) for (const _ of measure(P, key)); return FIT.get(key); }
  function* measure(P, key) {   // 점 2 만 개마다 쉼(yield)
    const src = srcOf(P);
    const g0 = VehPaint.pgOf(P.skin), M = VehModels.mats(), NZ = 176, NY = 96, cy = 0.024; let ns = 0;
    const each = function* (m, fn) { const g = m.userData.hiG || m.geometry, p = g.attributes.position.array, ix = g.index && g.index.array, n = ix ? ix.length : p.length / 3; for (let t = 0; t < n; t += 3) { fn(p, (ix ? ix[t] : t) * 3, (ix ? ix[t + 1] : t + 1) * 3, (ix ? ix[t + 2] : t + 2) * 3); if (ns > 20000) { ns = 0; yield; } } };
    // 삼각형 위에 2 cm 안팎으로 점을 찍음 — 가장 긴 변의 맞은편 꼭짓점에서 두 변을 따라 (가늘고 긴 삼각형에 점을 낭비하지 않게)
    const e2 = (p, a, b) => (p[a] - p[b]) ** 2 + (p[a + 1] - p[b + 1]) ** 2 + (p[a + 2] - p[b + 2]) ** 2;
    const samp = (p, a, b, c, fn) => {
      const ab = e2(p, a, b), bc = e2(p, b, c), ca = e2(p, c, a); if (ab > bc && ab > ca) [a, b, c] = [c, a, b]; else if (ca > bc) [a, b, c] = [b, c, a];
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nu = clamp(Math.ceil(Math.hypot(ux, uy, uz) / 0.021), 1, 120), nv = clamp(Math.ceil(Math.hypot(vx, vy, vz) / 0.021), 1, 120), nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
      for (let i = 0; i <= nu; i++) { const s = i / nu, m = Math.ceil((1 - s) * nv - 1e-6); ns += m + 1; for (let j = 0; j <= m; j++) { const t = m ? (1 - s) * j / m : 0; fn(p[a] + ux * s + vx * t, p[a + 1] + uy * s + vy * t, p[a + 2] + uz * s + vz * t, nx / l, ny / l, nz / l); } }
    };
    let z0 = 9, z1 = -9; for (const m of src) { const g = geoOf(m); if (!g.boundingBox) g.computeBoundingBox(); z0 = Math.min(z0, g.boundingBox.min.z); z1 = Math.max(z1, g.boundingBox.max.z); }
    const cz = (z1 - z0) / NZ, X = new Float32Array(NZ * NY), iz = (z) => clamp(Math.floor((z - z0) / cz), 0, NZ - 1), zi = (i) => z0 + (i + 0.5) * cz;
    for (const m of src) yield* each(m, (p, a, b, c) => samp(p, a, b, c, (x, y, z) => { const j = Math.floor(y / cy); if (j < 0 || j >= NY) return; const k = iz(z) * NY + j, ax = Math.abs(x); if (ax > X[k]) X[k] = ax; }));
    const wp = P.wheels.map((w) => (w.parent === P.body ? w.position : w.parent.position)), wr = P.wr || 0.33, ax0 = (f) => { const q = wp.filter((v) => (v.z > 0) === f); return q.length ? q[0] : { y: g0.aY, z: f ? g0.aF : g0.aR }; }, F0 = ax0(true), R0 = ax0(false), yg = F0.y + wr * 1.1;   // yg: 이보다 낮은 유리는 전조등 · 후미등
    // 유리: 옆 창 아랫변(허리 — 어깨선은 이보다 위로 가지 않음) · 앞유리 밑동 · 뒷유리 끝
    const yb = new Array(NZ).fill(NaN); let zW = -9, zB = 9;
    for (const m of P.meshes) if (m.parent === P.body && (m.material === M.glass || m.material === M.sglass || (m.userData.m0 && (m.userData.m0 === M.glass || m.userData.m0 === M.sglass)))) yield* each(m, (p, a, b, c) => samp(p, a, b, c, (x, y, z, nx, ny, nz) => {
      const ax = Math.abs(x); if (Math.abs(nx) > 0.5 && ax > 0.4 && y > yg && z > z0 + 0.35 && z < F0.z) { const i = iz(z); if (!(yb[i] <= y)) yb[i] = y; }
      if (ax < 0.3 && Math.abs(nx) < 0.5 && Math.abs(ny) > 0.15 && y > yg - 0.06) { if (Math.abs(nz) > 0.2 && z > zW && z < z1 - 0.5) zW = z; if (z < zB && z > z0 + 0.1) zB = z; }
    }));
    if (zW < 0) zW = g0.hood[0]; if (zB > 0) zB = g0.deck[1];
    const gl = yb.some((v) => v === v), first = yb.findIndex((v) => v === v); let last = -1; yb.forEach((v, i) => { if (v === v) last = i; }); fill(yb);
    // 사이드미러: 앞유리 밑동 뒤에서 아래 몸통보다 튀어나온 칸을 지움
    for (let i = iz(zW - 0.8); i <= iz(Math.min(zW + 0.2, F0.z - wr * 1.4)); i++) { let w = 0; for (let j = 0; j < NY; j++) { const x = X[i * NY + j], y = (j + 0.5) * cy; if (y < yg - 0.08) w = Math.max(w, x); else if (w && x > w + 0.025) X[i * NY + j] = 0; } }
    const W = [], XS = [], YS = [], sk = P.skin && VSKINS[P.skin].veh === 'pickup' ? 3 : 1.6;   // sk: 클수록 옆으로 가장 튀어나온 모서리를 어깨로 (픽업은 각진 옆 모서리)
    for (let i = 0; i < NZ; i++) {
      const lim = !gl ? 9 : yb[i] + (i > last ? 0.06 : i < first ? 0.1 : 0.02); let w = 0, best = -1, bx = NaN, by = NaN;
      for (let j = 0; j < NY; j++) {
        const x = X[i * NY + j], y = (j + 0.5) * cy; if (!x || y > lim) continue;
        if (x > w) w = x; const s = sk * x + y; if (s > best) { best = s; bx = x; by = y; }
      }
      W.push(w || NaN); XS.push(bx); YS.push(by);
    }
    const Wm = gauss(med(fill(W), 5), 2), xs = gauss(med(fill(XS), 5), 3.4), ys = gauss(med(fill(YS), 5), 3.4);
    // 바퀴 · 아치
    const arch = (c) => { const L = []; for (let t = 30; t <= 150; t += 8) { const cs = Math.cos(t * Math.PI / 180), sn = Math.sin(t * Math.PI / 180); for (let r = 0.22; r < 0.85; r += 0.01) { const z = c.z + cs * r, i = iz(z), j = Math.floor((c.y + sn * r) / cy); if (z > z0 && z < z1 && X[i * NY + j] > Wm[i] * 0.75) { L.push(r); break; } } } L.sort((a, b) => a - b); return L.length > 5 ? clamp(L[L.length >> 1], wr * 1.02, wr * 1.6) : wr * 1.28; };
    const rF = arch(F0), rR = arch(R0);
    // 문턱: 아치 사이 · 앞뒤 범퍼에서 폭이 꽉 찬 가장 낮은 높이
    const sl = []; for (let i = 0; i < NZ; i++) { const z = zi(i); let v = NaN; if (Math.abs(z - F0.z) > rF + 0.05 && Math.abs(z - R0.z) > rR + 0.05) for (let j = 0; j < NY; j++) if (X[i * NY + j] > Wm[i] * 0.88) { v = j * cy; break; } sl.push(v); }
    { const m = sl.filter((v, i) => v === v && zi(i) < F0.z && zi(i) > R0.z).sort((a, b) => a - b), top = m.length ? m[Math.floor(m.length * 0.3)] + 0.07 : 9; for (let i = 0; i < NZ; i++) if (sl[i] > top && zi(i) < F0.z && zi(i) > R0.z) sl[i] = top; }   // 문 아래가 카본 등으로 파인 차: 도색 끝을 따라 띠가 솟지 않게
    const sill = gauss(med(fill(sl).map((v) => (v === v ? v : g0.sill)), 9), 6);
    const at = (A, z) => { const f = clamp((z - z0) / cz - 0.5, 0, NZ - 1), i = Math.floor(f); return lerp1(A[i], A[Math.min(NZ - 1, i + 1)], f - i); };
    // 옆면의 (z, y) → 도안 d (그 높이의 실제 폭으로 — 문턱이 안으로 말려 들어간 차도 아치 · 문턱 선이 제자리)
    const xAt = (z, y) => { let v = 0, n = 0; const i0 = iz(z), j0 = Math.floor(y / cy); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const x = i >= 0 && i < NZ && j >= 0 && j < NY ? X[i * NY + j] : 0; if (x > Wm[i0] * 0.8) { v += x; n++; } } return n ? v / n : Math.min(Wm[i0], at(xs, z) + 0.02); };
    const F = { z0, z1, zW, zB, xs: (z) => at(xs, z), ys: (z) => at(ys, z), W: (z) => at(Wm, z), sill: (z) => at(sill, z), dOf: (z, y) => { const h = y - at(ys, z), w = sm(-0.12, -0.01, h); return h + (w ? w * (at(xs, z) - xAt(z, y)) : 0); }, aF: F0.z, aR: R0.z, aY: F0.y, aYr: R0.y, rF, rR, X, NZ, NY, cz, cy, tex: {} };
    // 보닛 반폭: 앞유리 밑동에서 코까지 곧게 좁아지는 선 (펜더가 부푼 차에서도 보닛 무늬가 출렁이지 않게)
    const hw = at(xs, zW) * 0.7, hn = Math.min(hw * 0.86, at(xs, z1 - 0.3) * 0.66); F.hood = (z) => lerp1(hn, hw, clamp((z1 - 0.3 - z) / Math.max(0.3, z1 - 0.3 - zW), -0.2, 1.1));
    F.pf = []; for (let i = 0; i <= NS; i++) { const z = z1 - (z1 - z0) * i / NS; F.pf.push(new THREE.Vector2(at(xs, z), at(ys, z))); }
    FIT.set(key, F);
  }

  // ---------- 그리기 도구 (좌표는 모두 m: S = (z, d) · T = (z, |x|)) ----------
  const R = '#f00', G = '#0f0', B = '#00f', O = '#000';
  let CV = null, CX = null;
  function kit(F, q) {   // q: 도안 크기 비율 (낮은 그래픽 0.5)
    const c = CX, zA = F.z1 + MG, kx = SZ / (F.z1 - F.z0 + 2 * MG), ky = HS / (D1 - D0), kt = HT / AX;
    const K = { F, zA, kx };
    K.on = (which) => { if (which === 'S') c.setTransform(-kx * q, 0, 0, -ky * q, zA * kx * q, D1 * ky * q); else if (which === 'T') c.setTransform(-kx * q, 0, 0, kt * q, zA * kx * q, HS * q); else c.setTransform(q, 0, 0, q, 0, (HS + HT) * q); };
    K.part = (which, fn) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, (which === 'S' ? 0 : which === 'T' ? HS : HS + HT) * q, SZ * q, (which === 'S' ? HS : which === 'T' ? HT : HD) * q); c.clip(); K.on(which); fn(c); c.restore(); };
    K.poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
    K.line = (pts, w, col, cap) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.lineCap = cap || 'butt'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
    const N = 64; K.run = (fn, za, zb, n = N) => { const o = []; for (let i = 0; i <= n; i++) { const z = lerp1(za, zb, i / n); o.push([z, fn(z, i / n)]); } return o; };
    K.band = (f0, f1, za, zb, col) => K.poly([...K.run(f0, za, zb), ...K.run(f1, za, zb).reverse()], col);
    // 아치: 바퀴 가운데에서 반지름 r 인 원을 도안 좌표로 (a0 → a1 도 · 0 = 앞 · 90 = 위)
    K.arc = (front, r, a0, a1, n = 40) => { const zc = front ? F.aF : F.aR, yc = front ? F.aY : F.aYr, o = []; for (let i = 0; i <= n; i++) { const t = lerp1(a0, a1, i / n) * Math.PI / 180, z = zc + Math.cos(t) * r, y = yc + Math.sin(t) * r; o.push([z, F.dOf(z, y)]); } return o; };
    K.ring = (front, r0, r1, a0, a1, col) => K.poly([...K.arc(front, r0, a0, a1), ...K.arc(front, r1, a0, a1).reverse()], col);
    K.hole = (front, r) => K.poly(K.arc(front, r, -70, 250, 60), O);   // 아치 둘레를 비움 (띠 끝이 바퀴와 나란히 둥글게 잘림)
    // 붓 놀림: 점들을 지나는 부드러운 곡선 · 굵기 w(t)
    K.brush = (P0, w, col, n = 56) => {
      const cr = (a, b, c1, d, t) => 0.5 * ((2 * b) + (-a + c1) * t + (2 * a - 5 * b + 4 * c1 - d) * t * t + (-a + 3 * b - 3 * c1 + d) * t * t * t), q0 = [], m = P0.length - 1;
      for (let i = 0; i <= n; i++) { const f = i / n * m, k = Math.min(m - 1, Math.floor(f)), t = f - k, a = P0[Math.max(0, k - 1)], b = P0[k], d = P0[k + 1], e = P0[Math.min(m, k + 2)]; q0.push([cr(a[0], b[0], d[0], e[0], t), cr(a[1], b[1], d[1], e[1], t)]); }
      const L = [], Rr = []; for (let i = 0; i <= n; i++) { const a = q0[Math.max(0, i - 1)], b = q0[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, h = w(i / n) / 2; L.push([q0[i][0] - dy / l * h, q0[i][1] + dx / l * h]); Rr.push([q0[i][0] + dy / l * h, q0[i][1] - dx / l * h]); }
      K.poly([...L, ...Rr.reverse()], col);
    };
    K.hex = (z, d, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 6; i++) { const t = (i * 60 + 30) * Math.PI / 180; c[i ? 'lineTo' : 'moveTo'](z + Math.cos(t) * r, d + Math.sin(t) * r); } c.closePath(); c.fill(); };
    // 글자판 D: 차 옆 상자(가운데 z, y · 반높이 hh — 반폭은 도안 비율대로 · sl = 앞뒤 기울기)에 글자 (굵은 기울임)
    K.text = (str, zc, yc, hh, sl, col, o = {}) => { K.box = [zc, hh * SZ / HD, yc, hh, sl]; K.part('D', () => { c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; let px = o.px || 150; do { c.font = `italic 900 ${px}px "Arial Black", "Segoe UI Black", Impact, "Noto Sans KR", sans-serif`; px -= 6; } while (c.measureText(str).width > SZ * 0.94 && px > 40); c.fillText(str, SZ / 2, HD * 0.53); }); };
    return K;
  }

  // ---------- 무늬 여섯 ----------
  //  차 성격: sport(슈퍼카 · 쿠페) · lux(의전 · GT 세단) · truck(픽업)
  const LUX = ['lux', 'sovereign', 'imperial', 'ghost', 'aurelion'];
  const styleOf = (skin) => { const V = VSKINS[skin] || {}; return V.veh === 'pickup' ? 'truck' : LUX.includes(V.cls) ? 'lux' : 'sport'; };
  const DRAW = {
    // 레이싱 스트라이프: 보닛 폭을 따라 코에서 좁아지는 두 줄 + 가는 테두리 줄 · 문턱을 따라 가는 옆 줄(글자)
    stripes(K, st, V) {
      const F = K.F, gt = V.cls === 'sport', wm = F.xs(0) * (st === 'truck' ? 0.24 : gt ? 0.11 : 0.2), xi = st === 'truck' ? 0.09 : gt ? 0.2 : 0.055,   // gt: 스트라이커 GT 는 차체에 흰 두 줄이 이미 있어 그 바깥에
        q = (z) => 0.62 + 0.38 * sm(F.z1 + 0.05, F.zW + 0.1, z), qr = (z) => 1 - 0.22 * sm(0, F.z0, z), xo = (z) => xi + wm * q(z) * qr(z);
      K.part('T', () => { K.band(() => xi, xo, F.z1 + MG, F.z0 - MG, R); K.band((z) => xo(z) + 0.02, (z) => xo(z) + 0.036, F.z1 + MG, F.z0 - MG, G); });
      const lo = (z) => F.dOf(z, F.sill(z) + 0.05), za = F.aF, zb = F.aR;
      K.part('S', () => {
        K.band((z) => lo(z) + 0.115, lo, za, zb, R); K.band((z) => lo(z) + 0.155, (z) => lo(z) + 0.137, za, zb, G);
        K.hole(true, F.rF + 0.05); K.hole(false, F.rR + 0.05);
        const s = F.aR + F.rR + 0.24; for (let i = 0; i < 3; i++) { const z = s + i * 0.075, d = lo(z); K.poly([[z, d - 0.01], [z + 0.028, d - 0.01], [z - 0.01, d + 0.126], [z - 0.038, d + 0.126]], O); }
      });
      const zc = lerp1(F.aF - F.rF, F.aR + F.rR, 0.42); K.text('LAST DROP', zc, F.sill(zc) + 0.1075, 0.05, (F.sill(zc + 0.2) - F.sill(zc - 0.2)) / 0.4, B);
      return { ty: -2 };
    },
    // 사이드 스트라이크: 앞 아치 뒤에서 뾰족하게 시작해 어깨를 따라 넓어지며 뒤 휠을 감싸고 꼬리로 빠지는 칼날
    strike(K, st) {
      const F = K.F, zs = F.aF - F.rF * 0.2, ze = F.z0 + 0.02, L = zs - ze, T = (z) => (zs - z) / L, zr = F.aR + F.rR, tr = T(zr);
      const top = (z) => -0.035 - 0.12 * Math.pow(1 - T(z), 1.6), th = (z) => { const t = T(z); return 0.012 + 0.2 * Math.pow(clamp(t / tr, 0, 1), 1.25) - 0.13 * sm(tr + 0.12, 1, t); };
      const bot = (z) => top(z) - th(z);
      K.part('S', () => {
        K.band(top, bot, zs, ze, R);
        K.band((z) => bot(z) - 0.022, (z) => bot(z) - 0.022 - 0.02 * sm(0, 0.12, T(z)), zs - 0.1, ze, G);
        // 칼집: 앞에서 뒤로 갈수록 넓어지는 비스듬한 틈
        for (let i = 0; i < 5; i++) { const z = lerp1(zs, zr, 0.5 + i * 0.09), w = 0.012 + i * 0.006, k = 0.16; K.poly([[z, top(z) + 0.01], [z - w, top(z) + 0.01], [z - w + k, bot(z) - 0.012], [z + k, bot(z) - 0.012]], O); }
        K.hole(false, F.rR + 0.045); K.hole(true, F.rF + 0.04);
        // 앞 펜더로 이어지는 속도선
        for (let i = 0; i < 3; i++) K.band((z) => top(z) + 0.004 - i * 0.034, (z) => top(z) - 0.01 - i * 0.034, F.aF + 0.04 - i * 0.12, F.aF + 0.34 - i * 0.1, i === 1 ? G : R);
        K.ring(false, F.rR + 0.02, F.rR + 0.034, 20, 175, G);
      });
      K.part('T', () => {   // 보닛 가장자리 창날
        const zn = F.z1 - 0.32, zw = F.zW + 0.02; const e = (z) => F.hood(z) * 0.94, w = (z) => 0.012 + 0.12 * Math.pow(clamp((zn - z) / (zn - zw), 0, 1), 1.3);
        K.band(e, (z) => e(z) - w(z), zn, zw, R); K.band((z) => e(z) + 0.032, (z) => e(z) + 0.016, zn + 0.05, zw, G); K.band((z) => e(z) - w(z) - 0.02, (z) => e(z) - w(z) - 0.034, lerp1(zn, zw, 0.35), zw, R);
        for (let i = 0; i < 3; i++) { const z = zw + 0.09 + i * 0.07; K.poly([[z, 0], [z - 0.02 + i * 0.004, 0], [z + 0.06, 1], [z + 0.08 - i * 0.004, 1]], O); }
      });
      return { ty: 0.35 };
    },
    // 투톤: 어깨선을 경계로 위아래 두 색 + 두 겹 금빛 코치라인 · 슈퍼카는 문 뒤에서 문턱까지 감아 내려감 · 픽업은 옆면 가운데 띠
    two(K, st) {
      const F = K.F;
      K.part('S', () => {
        if (st === 'truck') {
          const hi = (z) => -0.1, lo = (z) => Math.min(-0.3, F.dOf(z, F.sill(z)) + 0.2); K.band(hi, lo, F.z1 - 0.12, F.z0 + 0.1, R);
          for (const [f, s] of [[hi, 1], [lo, -1]]) K.band((z) => f(z) + s * 0.022, (z) => f(z) + s * 0.04, F.z1 - 0.1, F.z0 + 0.08, G);
          K.hole(true, F.rF + 0.05); K.hole(false, F.rR + 0.05);
          return;
        }
        const zs = F.aF - F.rF - 0.02, ze = F.aR + F.rR, low = (z) => F.dOf(z, F.sill(z)) - 0.05;
        const cut = (z) => (st === 'lux' ? -0.05 : lerp1(-0.03, low(z), Math.pow(sm(lerp1(zs, ze, 0.32), ze + 0.02, z), 1.1)));
        K.band(() => D1, cut, F.z1 + MG, F.z0 - MG, R);
        for (const [a, b] of [[0.022, 0.04], [0.056, 0.066]]) K.band((z) => cut(z) - a, (z) => cut(z) - b, F.z1 + MG, F.z0 - MG, G);
        if (st === 'lux') { const lo = (z) => F.dOf(z, F.sill(z)) + 0.07; K.band(lo, (z) => lo(z) - 0.4, F.z1 + MG, F.z0 - MG, R); K.band((z) => lo(z) + 0.034, (z) => lo(z) + 0.018, F.z1 + MG, F.z0 - MG, G); }
      });
      return { ty: 0.35 };
    },
    // 페이드: 꼬리에서 앞으로 흩어지는 육각 조각 (어깨 · 지붕까지 이어짐)
    fade(K, st) {
      const F = K.F, p = 0.078, zs = lerp1(F.aF, F.zW, 0.5), ze = F.aR + 0.1, rnd = (i, j) => { let h = Math.imul(i + 11, 374761393) ^ Math.imul(j + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
      K.part('S', () => {
        const nz = Math.ceil((F.z1 - F.z0 + 0.2) / (p * 0.866)), nd = Math.ceil((D1 - D0) / p);
        for (let i = 0; i < nz; i++) for (let j = -1; j <= nd; j++) {
          const z = F.z0 - 0.08 + i * p * 0.866, d = D0 + (j + (i & 1) * 0.5) * p, t = (zs - z - 0.42 * d) / (zs - ze), f = clamp(t, 0, 1.2), h = rnd(i, j);
          if (f <= 0.02) continue; const r = p * 0.6 * Math.min(1, Math.pow(f, 0.75) * (0.62 + 0.55 * h) + (f > 0.8 ? (f - 0.8) * 2.4 : 0)); if (r < 0.008 || (f < 0.35 && h < 0.35)) continue;
          K.hex(z, d, r, f < 0.7 && f > 0.1 && (i * 3 + j * 5) % 11 === 0 && h > 0.42 ? G : R);
        }
      });
      return { ty: 0.35 };
    },
    // 카본: 보닛 판(가운데 등뼈는 차 색) · 지붕 · 뒤 덮개 · 문턱에서 문 아래로 솟는 쐐기 · 아치 테 — 가는 테두리 줄
    carbon(K, st) {
      const F = K.F, e = 0.014;
      K.part('T', () => {
        const zn = F.z1 - 0.34, zw = F.zW + 0.03, xh = (z) => F.hood(z) * 1.02 - 0.05 * sm(zw + 0.35, zn, z), xc = (z) => 0.03 + 0.05 * sm(zw, zn, z);
        const pan = (g, col) => K.poly([...K.run((z) => xh(z) + g, zn + g, zw - g), [zw - g, xc(zw) - g], ...K.run((z) => xc(z) - g, zw - g, zn + 0.13 + g)], col);
        pan(e, G); pan(0, R);
        K.band((z) => F.xs(z) * 0.76, () => 0, F.zW - 0.3, F.zB + 0.03, R);
        K.band((z) => F.xs(z) * 0.72 + e, () => 0, F.zB, F.z0 - MG, G); K.band((z) => F.xs(z) * 0.72, () => 0, F.zB, F.z0 - MG, R);
      });
      K.part('S', () => {
        const za = F.aF - F.rF, zb = F.aR + F.rR, lo = (z) => F.dOf(z, F.sill(z)), hi = (z) => lo(z) + 0.09 + 0.24 * Math.pow(sm(lerp1(za, zb, 0.25), zb, z), 1.4);
        K.band((z) => hi(z) + e, (z) => lo(z) - 0.4, za + 0.2, zb - 0.2, G); K.band(hi, (z) => lo(z) - 0.4, za + 0.2, zb - 0.2, R);
        for (const f of [true, false]) { const r = f ? F.rF : F.rR; K.ring(f, 0.05, r + 0.055 + e, -40, 220, G); K.ring(f, 0.05, r + 0.055, -40, 220, R); }
        const ff = F.aF + F.rF, lf = (z) => F.dOf(z, F.sill(z)) + 0.07; K.band((z) => lf(z) + e, (z) => lf(z) - 0.4, F.z1 + MG, ff, G); K.band(lf, (z) => lf(z) - 0.4, F.z1 + MG, ff, R);
        const fr = F.aR - F.rR; K.band((z) => lf(z) + e, (z) => lf(z) - 0.4, fr, F.z0 - MG, G); K.band(lf, (z) => lf(z) - 0.4, fr, F.z0 - MG, R);
      });
      return { ty: 0.35 };
    },
    // 핀스트라이프: 어깨를 따라 가는 굵은 줄 + 가는 줄, 양 끝은 붓으로 감아 올린 장식 · 아치 테 · 보닛과 뒤 덮개 가운데 장식
    pin(K, st, V) {
      const F = K.F, zs = F.aF + 0.1, ze = F.z0 + 0.22, d0 = (z) => -0.055 - 0.02 * sm(zs - 0.6, zs, z);
      K.part('S', () => {
        const wd = (t) => 0.019 * Math.min(1, t * 9 + 0.15) * Math.min(1, (1 - t) * 9 + 0.15);
        K.brush(K.run(d0, zs, ze, 24), (t) => 1.25 * wd(t), R, 120); K.brush(K.run((z) => d0(z) - 0.038, zs - 0.2, ze + 0.12, 24), (t) => 0.7 * wd(t), G, 120);
        const lo = (z) => F.dOf(z, F.sill(z) + 0.055); K.line(K.run(lo, F.aF - F.rF - 0.02, F.aR + F.rR + 0.02), 0.016, R);
        K.ring(true, F.rF + 0.036, F.rF + 0.053, 8, 168, R); K.ring(false, F.rR + 0.036, F.rR + 0.053, 8, 172, R);
        // 문을 따라 갈라졌다 다시 만나는 긴 창날 + 앞 끝의 말린 붓 장식
        const zf = F.aF - F.rF - 0.1, zb = F.aR + F.rR * 0.9, Ls = zf - zb, y0 = (z) => d0(z) - 0.066, P = (t, o) => [zf - Ls * t, y0(zf - Ls * t) - o];
        K.brush([P(0, 0), P(0.22, 0.062), P(0.5, 0.075), P(0.78, 0.05), P(1, 0.004)], (t) => 0.005 + 0.019 * Math.sin(Math.PI * Math.min(1, t * 1.1)), R, 90);
        K.brush([P(0.06, 0.034), P(0.26, 0.088), P(0.5, 0.102), P(0.72, 0.084)], (t) => 0.004 + 0.011 * Math.sin(Math.PI * t), G, 80);
        K.brush([P(0.0, 0.0), P(-0.035, 0.05), P(0.02, 0.105), P(0.09, 0.1), P(0.085, 0.066)], (t) => 0.004 + 0.015 * Math.sin(Math.PI * Math.min(1, t * 1.2)), R, 60);
        const gz = lerp1(zf, zb, 0.52), gd = y0(gz) - 0.034; K.poly([[gz + 0.05, gd], [gz, gd + 0.013], [gz - 0.05, gd], [gz, gd - 0.013]], G);
      });
      K.part('T', () => {
        const zn = F.z1 - 0.24, zw = F.zW + 0.06, xh = (z) => F.hood(z) * lerp1(0.5, 0.98, Math.pow(clamp((zn - z) / (zn - zw), 0, 1), 0.7));
        K.brush(K.run(xh, zn, zw, 20), (t) => 0.017 * Math.min(1, t * 6 + 0.2), R, 80); K.brush(K.run((z) => xh(z) - 0.034, zn - 0.08, zw, 20), (t) => 0.01 * Math.min(1, t * 6 + 0.3), G, 80);
        const orn = (z, s, k) => {   // 가운데 장식 (|x| 로 그려 좌우 대칭)
          K.brush([[z + 0.3 * s * k, 0.0], [z + 0.12 * s * k, 0.028 * k], [z, 0.0]], (t) => 0.022 * Math.sin(Math.PI * t) + 0.004, R);
          K.brush([[z, 0.0], [z - 0.05 * s * k, 0.07 * k], [z + 0.04 * s * k, 0.13 * k], [z + 0.12 * s * k, 0.1 * k], [z + 0.09 * s * k, 0.065 * k]], (t) => 0.017 * Math.sin(Math.PI * Math.min(1, t * 1.2)) + 0.004, R);
          K.brush([[z - 0.02 * s * k, 0.0], [z - 0.12 * s * k, 0.06 * k], [z - 0.16 * s * k, 0.15 * k], [z - 0.08 * s * k, 0.2 * k], [z - 0.03 * s * k, 0.165 * k]], (t) => 0.014 * Math.sin(Math.PI * Math.min(1, t * 1.2)) + 0.004, G);
          K.brush([[z - 0.06 * s * k, 0.0], [z - 0.2 * s * k, 0.03 * k], [z - 0.36 * s * k, 0.0]], (t) => 0.02 * Math.sin(Math.PI * t) + 0.004, R);
        };
        if (V.cls !== 'sport') orn(lerp1(zn, zw, 0.5), 1, 1); if (F.zB - F.z0 > 0.4) orn(lerp1(F.zB, F.z0, 0.5), -1, 0.85);
      });
      return { ty: 0.35 };
    },
  };

  // ---------- 도안 한 장 ----------
  const LRU = [], qOf = () => (SETTINGS.quality === 'low' ? 0.5 : 1);
  function sheet(F, skin, pat) { const key = pat + qOf(); if (!F.tex[key]) for (const _ of paintSheet(F, skin, pat)); return sheetOf(F, key); }
  function sheetOf(F, key) { if (F.tex[key]) { const i = LRU.indexOf(F.tex[key]); if (i >= 0) LRU.push(LRU.splice(i, 1)[0]); return F.tex[key]; } return null; }
  function* paintSheet(F, skin, pat) {
    const q = qOf(), key = pat + q, n = SZ * q; if (!CV) { CV = document.createElement('canvas'); CX = CV.getContext('2d', { willReadFrequently: true }); } if (CV.width !== n) CV.width = CV.height = n;
    CX.setTransform(1, 0, 0, 1, 0, 0); CX.fillStyle = O; CX.fillRect(0, 0, n, n);
    const K = kit(F, q), o = DRAW[pat](K, styleOf(skin), VSKINS[skin] || {}) || {}, D = new Uint16Array(n * n), box = K.box || null, st = n >> 3, SV0 = CV; CV = CX = null; yield;   // 그리는 판은 다 읽을 때까지 이 도안 것 (읽는 사이에 다른 도안이 그려도 안 섞이게)
    const cx = SV0.getContext('2d');
    for (let y = 0; y < n; y += st) { const im = cx.getImageData(0, y, n, st).data; for (let i = y * n, k = 0; k < im.length; i++, k += 4) D[i] = ((im[k] >> 3) << 11) | ((im[k + 1] >> 2) << 5) | (im[k + 2] >> 3); yield; }
    CV = SV0; CX = cx;
    const t = new THREE.DataTexture(D, n, n, THREE.RGBFormat, THREE.UnsignedShort565Type); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = q < 1 ? 1 : 4; t.needsUpdate = true;
    F.tex[key] = { t, box, ty: o.ty === undefined ? 0.35 : o.ty, n, F, key }; LRU.push(F.tex[key]);
    if (LRU.length > 16) { const old = LRU.shift(); delete old.F.tex[old.key]; old.t.dispose(); }   // 오래 안 쓴 도안은 GPU 에서 내림 (아직 쓰는 차가 있으면 three 가 다시 올림)
  }
  // 경기 중: 처음 보는 차 · 무늬는 프레임마다 조금씩(2 ms 안팎) 만들고 다 되면 done — 차에 탈 때 멈칫하지 않게 (05_models_vpaint.js set · tick)
  const JOBS = [];
  const ready = (P, pat) => { const F = FIT.get(geoOf(srcOf(P)[0])); return !!(F && F.tex[pat + qOf()]); };
  function want(P, pat, done) { JOBS.push({ g: (function* () { const key = geoOf(srcOf(P)[0]); if (!key) return; if (!FIT.has(key)) yield* measure(P, key); const F = FIT.get(key); yield; if (!F.tex[pat + qOf()]) yield* paintSheet(F, P.skin, pat); })(), done }); }
  function pump() {
    const j = JOBS[0]; if (!j) return; const t0 = performance.now(); let r = null;
    try { do r = j.g.next(); while (!r.done && performance.now() - t0 < 2); } catch (e) { console.warn(e); r = { done: true }; }
    if (r.done) { JOBS.shift(); j.done(); }
  }
  // 잉크: [주, 포인트, 셋째] 색 · 거칠기 · 금속감 — 차 색과 가장 잘 갈리는 것으로 고름 (검은 차에는 밝은 잉크 · 노란 차에는 금색 대신 빨강 · 흰색)
  const BK = 0x0b0c0e, IV = 0xf0eee6, RD = 0xc90d18, GD = 0xdcb768, SV = 0xb9c0c8;
  const srgb = (h) => [(h >> 16) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255], far = (a, b) => { const p = srgb(a), q = srgb(b), g = (p[0] + q[0]) / 2; return Math.sqrt((2 + g) * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + (3 - g) * (p[2] - q[2]) ** 2); };
  // 앞에서부터 차 색 · 앞 잉크와 충분히 갈리는(t 이상) 첫 색 — 없으면 가장 먼 색
  const pickInk = (t, list, ...vs) => { const v = list.map((h) => Math.min(...vs.map((o) => far(h, o)))), i = v.findIndex((x) => x > t); return list[i < 0 ? v.indexOf(Math.max(...v)) : i]; };
  const MET = { [GD]: 0.72, [SV]: 0.8 };
  function inks(pat, hex, skin) {
    const tk = styleOf(skin) === 'truck' ? 0.7 : 0.8;   // 픽업(무광 회색)은 검은 옆면 띠가 은색보다 또렷함
    const c = new THREE.Color(hex), L = Math.sqrt(0.2126 * c.r * c.r + 0.7152 * c.g * c.g + 0.0722 * c.b * c.b); let a;   // L: 눈에 보이는 밝기 (0~1)
    if (pat === 'pin') { const m = pickInk(0.95, [GD, BK], hex); a = [m, pickInk(0.7, m === GD ? [IV, BK, RD] : [RD, IV, GD], hex, m), IV]; }
    else if (pat === 'two') { const m = pickInk(tk, [BK, SV], hex); a = [m, pickInk(0.8, m === SV ? [GD, RD] : [GD, IV, RD], hex), IV]; }
    else if (pat === 'carbon') a = [0x30333a, pickInk(0.8, L < 0.2 ? [SV] : [RD, IV], hex, 0x30333a), IV];
    else { const m = pickInk(tk, pat === 'fade' ? [BK, SV] : L < 0.45 ? [IV, BK] : [BK, IV], hex); a = [m, pickInk(0.75, [RD, IV, GD, BK], hex, m), IV]; }
    return { a, r: a.map((h, i) => (MET[h] ? 0.22 : pat === 'carbon' && !i ? 0.28 : 0.2)), m: a.map((h) => MET[h] || 0.32) };
  }
  return { NS, fit, sheet, inks, ready, want, pump, styleOf, SZ, HS, HT, HD, D1, D0, AX, MG, fits: FIT };
})();
