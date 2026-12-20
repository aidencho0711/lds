// ============================================================
// 05_models_vskin_aurelion.js — 엡실론 AURELION GT (EP-V002) 새 모델 (초대규모 2부 차량 스킨 개편 · 새 세단·픽업·UAZ 의 사실감에 맞춤)
//  · 차체 형상은 v20 그대로 — 해석적 표면 B · 캐빈 Cb · 투영면 FR/HL/TP 와 surf 로 넘기는 값이 같아서 레벨 파츠(05_models_vskin_evo.js L1~L5)가
//    같은 자리에 그대로 붙는다. 바뀐 것은 표면 위·속에 붙는 것과 삼각형 배분
//  · 차체 로프트: 단면을 곡률이 큰 곳(코·꼬리·바퀴 아치·흡입구)에만 촘촘히 · 보닛 구간은 윗면에, 캐빈 구간은 옆면에 둘레 점을 몰아 줌
//    캐빈 안 윗면은 비우고 실내 통(바닥 · 도어 트림 · 격벽 · 문턱 덮개)을 따로 지어 유리 너머로 진짜 실내가 보이게
//    바퀴 아치 · 캐빈 가장자리는 점을 경계 위로 맞추고 대각선을 경계 따라 · 법선은 60° 넘게 꺾인 면을 빼고 → 예전의 톱니 · 물결 없이
//  · 헤드램프: 다크 하우징 · 크롬 반사경 속 볼록 렌즈 프로젝터 셋 · 어두운 홈 위 Y자 LED 주간등 · 방향지시등 · 실버 베젤 (덮개 없이 — 반투명 덮개는 검은 하우징을 회색으로 흐림)
//  · 바퀴: 둥근 옆벽 · 트레드 홈 타이어 + 카본 세라믹 디스크(타이어 쪽 — 레벨 휠로 바뀌어도 남음) · 깊은 통의 터빈 단조 휠(비틀린 날 14장 · 센터 록) · 샴페인 캘리퍼
//  · 패널 틈(문 · 보닛 · 엔진 덮개 · 범퍼)은 표면을 따르는 얇은 띠 · 매립 손잡이 · 사이드미러(거울 · 지시등) · 뒤 엔진 배출구 · 깊은 배기구 · 테일 하우징
//  · 실내: 버킷 시트(옆 날개 · 일체형 머리 받침 · 샴페인 스티치) · 2+2 뒷좌석 · 대시(계기판 후드 · 떠 있는 가운데 화면 = efx.screens · 터빈 송풍구) · D자 핸들(WHEEL.sedan · 패들) · 높은 센터 터널
//  · 거리 단계(LOD): 같은 표면을 성기게 + 벨트 높이 덮개 · 바퀴는 원기둥
//  · fx 이름(hl0~4 · line0~5 · emb · tail · brake · amb · 윙 brake2) · mov.wing 피벗 · efx · surf 는 그대로 (08_vehicle_eps.js · 05_models_vskin_evo.js)
//  · 실제 자동차 회사의 이름 · 로고 · 모양은 쓰지 않는다
// ============================================================
(() => {
  const K = VehModels.kit, VS = K.vs, { VB, mtx, ball } = K;
  const { mono, grid, mixHex, aurShape, aurAirfoil, aurBand, aurProj, aurN, aurPatch, aurRim, aurFin, aurStrip } = VS;
  const V3 = THREE.Vector3;
  // ---------- 점 계산 ([x, y, z]) ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const _c = new THREE.Color();
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  // 삼각형: want(바깥 방향)에 맞게 감는 방향을 고름
  function tri(vb, a, b, c, col, want, na, nb, nc) {
    let n = cross(sub(b, a), sub(c, a)); const L = Math.hypot(n[0], n[1], n[2]); if (L < 1e-10) return; n = mul(n, 1 / L);
    if (want && dot(n, want) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; n = mul(n, -1); }
    put(vb, a, na || n, col); put(vb, b, nb || n, col); put(vb, c, nc || n, col);
  }
  const quad = (vb, a, b, c, d, col, want, na, nb, nc, nd) => { tri(vb, a, b, c, col, want, na, nb, nc); tri(vb, a, c, d, col, want, na, nc, nd); };
  // 점 목록을 잇는 매끈한 관 — 마디마다 공을 얹지 않고 고리를 이어 붙임 (삼각형이 적고 이음매가 없음)
  //  r: 수 또는 [u 반지름, v 반지름] (납작한 관) · o.up: 단면 u 방향 기준 · o.closed: 고리
  function sweep(vb, pts, r, col, seg = 6, o = {}) {
    const n = pts.length; if (n < 2) return;
    const cl = !!o.closed, R = [], [ru, rv] = Array.isArray(r) ? r : [r, r]; let u0 = null;
    for (let i = 0; i < n; i++) {
      const a = pts[cl ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[cl ? (i + 1) % n : Math.min(n - 1, i + 1)], t = nrm(sub(b, a));
      let u = o.up || u0 || (Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); u = nrm(sub(u, mul(t, dot(u, t)))); u0 = u; const v = cross(t, u), ring = [];
      for (let k = 0; k < seg; k++) { const q = k / seg * TAU, cu = Math.cos(q), sv = Math.sin(q); ring.push([add(pts[i], add(mul(u, cu * ru), mul(v, sv * rv))), nrm(add(mul(u, cu / ru), mul(v, sv / rv)))]); }
      R.push(ring);
    }
    for (let i = 0; i < (cl ? n : n - 1); i++) { const A = R[i], Bq = R[(i + 1) % n]; for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; quad(vb, A[k][0], Bq[k][0], Bq[k1][0], A[k1][0], col, add(A[k][1], A[k1][1]), A[k][1], Bq[k][1], Bq[k1][1], A[k1][1]); } }
  }
  // 면 위 얇은 띠 (패널 틈 · 몰딩): pts [{p, n}] (n = 바깥 법선)
  function ribbon(vb, pts, w, col) {
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], Bq = pts[i + 1], t = nrm(sub(Bq.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, Bq.n)), w / 2);
      quad(vb, sub(A.p, sa), add(A.p, sa), add(Bq.p, sb), sub(Bq.p, sb), col, A.n, A.n, A.n, Bq.n, Bq.n);
    }
  }
  // 축 a 를 따라 놓인 고리 띠: 가운데 p · rows [[반지름, 축 높이], …] · out: 'in' 축 쪽 / 'out' 바깥 / [x,y,z] 그 방향
  const frame = (a) => { const u = nrm(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [u, cross(a, u)]; };
  function ringBand(vb, p, a, rows, col, seg, out) {
    const [u, v] = frame(a), P = rows.map(([r, h]) => { const o = []; for (let k = 0; k < seg; k++) { const q = k / seg * TAU; o.push(add(add(p, mul(a, h)), add(mul(u, Math.cos(q) * r), mul(v, Math.sin(q) * r)))); } return o; });
    const rad = (q) => { const d = sub(q, p); return sub(d, mul(a, dot(d, a))); };
    grid(P, null, true, (i, j) => [vb, typeof col === 'function' ? col(i, j) : col], Array.isArray(out) ? () => out : out === 'in' ? (q) => mul(rad(q), -1) : rad);
  }
  // 평면 원판 (가운데 p · 법선 a)
  function discA(vb, p, a, r, col, seg = 16) { const [u, v] = frame(a); for (let k = 0; k < seg; k++) { const q0 = k / seg * TAU, q1 = (k + 1) / seg * TAU; tri(vb, p, add(p, add(mul(u, Math.cos(q0) * r), mul(v, Math.sin(q0) * r))), add(p, add(mul(u, Math.cos(q1) * r), mul(v, Math.sin(q1) * r))), col, a); } }
  // 단면 위치 목록: ctrl [[z, 간격], …] 사이 간격을 선형으로 바꿔 가며
  function stations(ctrl) {
    const h = (z) => { for (let i = 0; i < ctrl.length - 1; i++) if (z <= ctrl[i + 1][0]) return lerp(ctrl[i][1], ctrl[i + 1][1], (z - ctrl[i][0]) / (ctrl[i + 1][0] - ctrl[i][0])); return ctrl[ctrl.length - 1][1]; };
    const z1 = ctrl[ctrl.length - 1][0], out = []; for (let z = ctrl[0][0]; z < z1 - h(z) * 0.5; z += h(z)) out.push(z); out.push(z1); return out;
  }

  // ============================================================
  // v20 차체 형상 도구 — 05_models_vskin.js 와 같은 식 (레벨 파츠가 같은 표면에 붙도록 바꾸지 않음)
  // ============================================================
  function makeBody(S) {
    const F = { S, z0: S.z0, z1: S.z1 }, D = { n: 3.5, tb: 0.15, mid: 0.4, valley: 0 };
    for (const k of ['hw', 'y0', 'y1', 'n', 'tb', 'mid', 'valley']) F[k] = mono(S[k] === undefined ? D[k] : S[k]);
    F.sec = (z) => { const y0 = F.y0(z), y1 = F.y1(z), yc = y0 + (y1 - y0) * F.mid(z); return { hw: F.hw(z), yc, hu: y1 - yc, hl: yc - y0, n: F.n(z), tb: F.tb(z), v: F.valley(z) }; };
    const dip = (q, x, u) => { const t = x / q.hw, w = Math.max(0, 1 - t * t); return q.v * w * w * u * u; };
    F.ring = (z, t) => {
      const q = F.sec(z), c = Math.cos(t), s = Math.sin(t), e = 2 / q.n, cx = q.hw * Math.sign(c) * Math.pow(Math.abs(c), e);
      if (s >= 0) { const u = Math.pow(s, e), x = cx * (1 - q.tb * u); return [x, q.yc + q.hu * u - dip(q, x, u)]; }
      return [cx, q.yc - q.hl * Math.pow(-s, e * 0.55)];
    };
    F.topY = (z, x) => {
      const q = F.sec(z), ax = Math.abs(x); let u = 0;
      for (let it = 0; it < 4; it++) { const xe = ax / (q.hw * (1 - q.tb * u)); u = xe >= 1 ? 0 : Math.pow(1 - Math.pow(xe, q.n), 1 / q.n); }
      return q.yc + q.hu * u - dip(q, x, u);
    };
    F.sideX = (z, y) => {
      const q = F.sec(z);
      if (y >= q.yc) { const u = clamp((y - q.yc) / q.hu, 0, 1), s = Math.pow(u, q.n / 2), c = Math.sqrt(Math.max(0, 1 - s * s)); return q.hw * Math.pow(c, 2 / q.n) * (1 - q.tb * u); }
      const u = clamp((q.yc - y) / q.hl, 0, 1), s = Math.pow(u, q.n / 1.1), c = Math.sqrt(Math.max(0, 1 - s * s)); return q.hw * Math.pow(c, 2 / q.n);
    };
    return F;
  }
  function makeCabin(B, C) {
    const wc = mono(C.wc), roof = mono(C.roof), n = C.n || 3, tb = C.tb === undefined ? 0.1 : C.tb;
    const base = (z) => B.topY(z, wc(z)) - 0.025;
    const pt = (z, v) => {
      const t = Math.PI * (1 - v), c = Math.cos(t), s = Math.sin(t), e = 2 / n, b = base(z), h = Math.max(0.003, roof(z) - b), u = Math.pow(Math.abs(s), e);
      return [wc(z) * Math.sign(c) * Math.pow(Math.abs(c), e) * (1 - tb * u), b + h * u];
    };
    return { S: C, wc, roof, base, pt };
  }
  function aurSurf(B, sc) {
    const ring0 = B.ring, top0 = B.topY, T = [], S = [], N = 160; let zc = null;
    const w = (z, y) => { const q = B.sec(z), u = clamp((y - q.yc) / q.hu, 0, 1); return u * u; };
    B.ring = (z, t) => {
      if (zc !== z) { zc = z; T.length = S.length = 0; const s0 = B.sec(z), wt = (y) => y > s0.yc ? 1 + 1.3 * ((y - s0.yc) / s0.hu) ** 2 : 0.55 + 0.45 * clamp(1 - (s0.yc - y) / s0.hl, 0, 1); let p = ring0(z, -Math.PI / 2); for (let i = 0; i <= N; i++) { const tt = -Math.PI / 2 + i / N * TAU, q = ring0(z, tt); T.push(tt); S.push(i ? S[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]) * wt((q[1] + p[1]) / 2) : 0); p = q; } }
      const L = ((((t + Math.PI / 2) / TAU) % 1) + 1) % 1 * S[N]; let a = 0, b = N;
      while (b - a > 1) { const m = (a + b) >> 1; if (S[m] < L) a = m; else b = m; }
      const p = ring0(z, T[a] + (T[b] - T[a]) * (L - S[a]) / ((S[b] - S[a]) || 1)); p[1] += sc(z, p[0]) * w(z, p[1]); return p;
    };
    B.topY = (z, x) => { const y = top0(z, x); return y + sc(z, x) * w(z, y); };
    B.topR = (z, x) => {
      const q = B.sec(z), ax = Math.abs(x); if (ax >= q.hw) return q.yc; let lo = 0, hi = 1;
      for (let i = 0; i < 12; i++) { const u = (lo + hi) / 2; if (q.hw * Math.pow(1 - Math.pow(u, q.n), 1 / q.n) * (1 - q.tb * u) > ax) lo = u; else hi = u; }
      const u = (lo + hi) / 2, t = ax / q.hw, k = Math.max(0, 1 - t * t), y = q.yc + q.hu * u - q.v * k * k * u * u; return y + sc(z, x) * w(z, y);
    };
    B.inside = (x, y, z) => { if (z <= B.z0 || z >= B.z1 || y <= B.y0(z)) return false; const q = B.sec(z); if (Math.abs(x) >= q.hw || y > q.yc + q.hu + 0.06) return false; return y >= q.yc ? y < B.topR(z, x) : Math.abs(x) < B.sideX(z, y); };
    return B;
  }
  const archW = (z, y, r, wx, w) => ({ z, y, R: r + 0.055, inX: Math.abs(wx) - w / 2 - 0.035, lip: 0.11, flare: 0.022 });
  const cabinKey = (K) => (z, vv, dy) => {
    if (dy < K.trimH) return K.trim;
    if (vv < K.vS) { if (z < K.zC) return K.pillar; if (K.zB !== undefined && Math.abs(z - K.zB) < K.bw) return K.bpil; return K.glass; }
    if (vv < K.vS + K.vP) return K.pillar;
    if (z > K.zRF) return K.glass;
    if (z < K.zRR) return K.rear || K.glass;
    return K.roof;
  };
  function cap(vb, ring, cols, center, dz) {
    const n = ring.length, nr = [0, 0, dz];
    for (let j = 0; j < n; j++) {
      const a = ring[j], b = ring[(j + 1) % n], ux = a[0] - center[0], uy = a[1] - center[1], vx = b[0] - center[0], vy = b[1] - center[1];
      const ccw = (ux * vy - uy * vx) * dz > 0;
      const T = ccw ? [[center, cols[j]], [a, cols[j]], [b, cols[(j + 1) % n]]] : [[center, cols[j]], [b, cols[(j + 1) % n]], [a, cols[j]]];
      for (const [p, c] of T) put(vb, p, nr, c);
    }
  }
  function dentHoles(B, dark) {
    for (const D of B.S.dents || []) for (const s of [1, -1]) {
      const g = new THREE.CircleGeometry(1, 18); g.scale(D.rz * 0.66, D.ry * 0.66, 1); g.rotateZ(-s * (D.a || 0)); g.rotateY(s * Math.PI / 2);
      g.translate(s * (B.sideX(D.z, D.y) - D.d + 0.006), D.y, D.z); dark.add(g, null, 0x0a0a0b);
    }
  }
  function loftCabin(Cb, keyOf, nu, nv) {
    const P = [], C = [], { z0, z1 } = Cb.S;
    for (let i = 0; i < nu; i++) { const z = z0 + (z1 - z0) * i / (nu - 1), row = []; for (let j = 0; j < nv; j++) { const [x, y] = Cb.pt(z, j / (nv - 1)); row.push([x, y, z]); } P.push(row); C.push(row.map(() => 0xffffff)); }
    grid(P, C, false, (i, j) => {
      const z = (P[i][j][2] + P[i + 1][j][2]) / 2, v = (j + 0.5) / (nv - 1), y = (P[i][j][1] + P[i + 1][j][1] + P[i][j + 1][1] + P[i + 1][j + 1][1]) / 4;
      return keyOf(z, Math.min(v, 1 - v), y - Cb.base(z));
    }, (p) => [p[0], p[1] - Cb.base(p[2]) + 0.3, 0]);
  }
  // 차체 로프트 (v20 loftBody 와 같은 점 · 바퀴 우물 · 흡입구 · 색 계산) — 단면 위치 zs · 둘레 매개 ts(z) 를 따로 줌
  //  hole = { in(x, y, z), hx(z) }: 구멍 안 점만 있는 칸은 비우고, 구멍 안 점은 경계(|x| = hx)로 모아 가장자리를 톱니 없이 곧게 (앞뒤 끝 단면은 그대로 — 격벽이 막음)
  function loft(B, vb, colorAt, zs, ts, hole) {
    const P = [], C = [], F = [], SN = [];   // SN: 경계에 맞춘 점 (칸 대각선을 경계 따라 고름)
    for (const z of zs) {
      const row = [], crow = [], T = ts(z).slice(), raw = T.map((t) => B.ring(z, t));
      // 바퀴 우물 가장자리 맞추기: 둘레를 따라 지나는 칸마다 가까운 점을 경계 위로 옮김 — 우선순위: 펜더 부풂 꼭대기(d = R + lip/2) · 우물 벽 바깥 끝(R + 0.012) · 안 끝(R − 0.035)
      //  (단면마다 같은 자리에 점이 있어야 어깨에 걸친 아치 위 부풂 · 벽 끝이 톱니 없이 이어짐) — 표면 함수 · 우물 모양은 그대로, 점 자리만 · 간략(둘레 점 24개 이하)은 그대로
      const T0 = T.slice(), R0 = raw.slice(), used = new Set();
      if (T.length > 24) for (const W of B.S.wheels) for (let j = 0; j < T.length - 1; j++) {
        const a = R0[j], b = R0[j + 1]; if (Math.max(Math.abs(a[0]), Math.abs(b[0])) < W.inX - 0.02 || a[0] * b[0] <= 0) continue;
        const c = [];
        [W.R + W.lip * 0.5, W.R + 0.012, W.R - 0.035].forEach((r, pr) => {
          const dd = (p) => Math.hypot(z - W.z, p[1] - W.y) - r, da = dd(a); if ((da < 0) === (dd(b) < 0)) return;
          let t0 = T0[j], t1 = T0[j + 1], f0 = da; for (let k = 0; k < 16; k++) { const m = (t0 + t1) / 2, fm = dd(B.ring(z, m)); if ((fm < 0) === (f0 < 0)) { t0 = m; f0 = fm; } else t1 = m; }
          c.push({ t: (t0 + t1) / 2, pr });
        });
        const free = [j, j + 1].filter((q) => !used.has(q)); if (!c.length || !free.length) continue;
        const pick = c.sort((p, q) => p.pr - q.pr).slice(0, free.length).sort((p, q) => p.t - q.t), mv = (q, t) => { used.add(q); T[q] = t; raw[q] = B.ring(z, t); };
        if (pick.length === 2) { mv(free[0], pick[0].t); mv(free[1], pick[1].t); continue; }
        const tc = pick[0].t; mv(free.length === 2 ? (tc - T0[j] < T0[j + 1] - tc ? j : j + 1) : free[0], tc);
      }
      for (let jj = 0; jj < T.length; jj++) {
        let [x, y] = raw[jj], well = 0;
        for (const W of B.S.wheels) {
          if (Math.abs(x) < W.inX - 0.02) continue;
          const d = Math.hypot(z - W.z, y - W.y), k = sstep(W.R + 0.012, W.R - 0.035, d);
          if (k > 0) { x = Math.sign(x) * lerp(Math.abs(x), W.inX, k); well = Math.max(well, k); }
          else if (d < W.R + W.lip && y > W.y - 0.1) x += Math.sign(x) * W.flare * Math.sin(Math.PI * (d - W.R) / W.lip);
        }
        for (const D of B.S.dents || []) {
          if (Math.abs(x) < 0.4) continue;
          const dz = z - D.z, dy = y - D.y, ca = Math.cos(D.a || 0), sa = Math.sin(D.a || 0), u = (ca * dz + sa * dy) / D.rz, w = (-sa * dz + ca * dy) / D.ry, e = u * u + w * w;
          if (e < 1) { const k = sstep(1, 0.5, e); x -= Math.sign(x) * D.d * k; }
        }
        let c = colorAt(x, y, z); if (well > 0) c = mixHex(c, 0x0c0c0d, clamp((well - 0.25) / 0.4, 0, 1));
        row.push([x, y, z]); crow.push(c);
      }
      P.push(row); C.push(crow); F.push(row.map((p) => !!hole && hole.in(p[0], p[1], p[2]))); SN.push(T.map((_, j) => used.has(j)));
    }
    if (hole) for (let i = 1; i < P.length - 1; i++) if (F[i - 1].some(Boolean) && F[i + 1].some(Boolean)) {
      const nv = P[i].length, z = P[i][0][2], hx = hole.hx(z);
      for (let j = 0; j < nv; j++) if (F[i][j]) { const x = (j / nv < 0.5 ? 1 : -1) * hx, y = B.topR(z, x); P[i][j] = [x, y, z]; C[i][j] = colorAt(x, y, z); SN[i][j] = true; }   // 색도 경계 자리 것으로 (안쪽 어두운 색이 모서리에 톱니로 번지지 않게)
    }
    // 면 짓기: 감는 방향은 몸 전체를 한 번에 (면 법선 · 바깥 방향 합으로) · 점 법선은 둘레 면 법선의 넓이 가중 합 — 60° 넘게 꺾인 면은 빼고 (우물 벽 · 캐빈 가장자리 모서리가 어깨 쪽을 어둡게 물들이지 않게)
    const nu = P.length, nv = P[0].length, out = (p) => [p[0], p[1] - B.sec(p[2]).yc, 0], TR = [], NA = P.map((row) => row.map(() => []));
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv; j++) {
      const j1 = (j + 1) % nv; if (hole && F[i][j] && F[i + 1][j] && F[i][j1] && F[i + 1][j1]) continue;
      const anti = SN[i][j1] && SN[i + 1][j] && !(SN[i][j] && SN[i + 1][j1]);   // 경계 점 둘이 반대 대각선에 있으면 그 대각선으로 (아치 · 캐빈 가장자리 톱니 없음)
      for (const T of anti ? [[[i, j], [i + 1, j], [i, j1]], [[i, j1], [i + 1, j], [i + 1, j1]]] : [[[i, j], [i + 1, j], [i + 1, j1]], [[i, j], [i + 1, j1], [i, j1]]]) {
        const [pa, pb, pc] = T.map(([r, q]) => P[r][q]), fn = cross(sub(pb, pa), sub(pc, pa)); if (Math.hypot(fn[0], fn[1], fn[2]) < 1e-12) continue; TR.push([T, fn]);
      }
    }
    let sg = 0; for (const [T, fn] of TR) { const [r, q] = T[0]; sg += Math.sign(dot(fn, out(P[r][q]))); }
    const fl = sg < 0 ? -1 : 1;
    for (const t of TR) { t[1] = mul(t[1], fl); t[2] = nrm(t[1]); for (const [r, q] of t[0]) NA[r][q].push(t); }
    const vn = (r, q, u) => { let n = [0, 0, 0]; for (const t of NA[r][q]) if (dot(t[2], u) > 0.5) n = add(n, t[1]); return Math.hypot(n[0], n[1], n[2]) < 1e-12 ? u : nrm(n); };
    for (const [T, , u] of TR) { let [a, b, c] = T; if (fl < 0) [b, c] = [c, b]; for (const [r, q] of [a, b, c]) put(vb, P[r][q], vn(r, q, u), C[r][q]); }
    for (const [i, dz] of [[P.length - 1, 1], [0, -1]]) { const z = P[i][0][2]; cap(vb, P[i], C[i], [0, B.sec(z).yc, z + dz * 0.012], dz); }
    return P;
  }
  // 둘레 매개 휘기: a > 0 윗면에 · b > 0 옆면에 점을 몰아 줌 (u 0 = 바닥 가운데 · 0.25 옆 · 0.5 윗면 가운데)
  const warpT = (nv, a, b) => { const o = []; for (let j = 0; j < nv; j++) { const u = j / nv, w = u + a * Math.sin(TAU * u) / TAU + b * Math.sin(2 * TAU * u) / (2 * TAU); o.push(-Math.PI / 2 + w * TAU); } return o; };

  // ============================================================
  // 바퀴: 타이어(+ 카본 세라믹 디스크) · 터빈 단조 휠 · 간략 모양
  // ============================================================
  const ringX = (x, r, N) => { const o = []; for (let k = 0; k < N; k++) { const a = k / N * TAU; o.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return o; };
  const lathe = (vb, rows, N, col, out) => grid(rows.map(([x, r]) => ringX(x, r, N)), null, true, (i, j) => [vb, typeof col === 'function' ? col(i, j) : col], out);
  function tyreGeo(WR) {
    const vb = new VB(), N = 26, k = WR / 0.37;
    // 옆벽(둥근 불룩) → 숄더 → 트레드(가장자리 홈 둘) → 반대쪽 — [x, r]
    const S = [[0.136, 0.262], [0.157, 0.279], [0.167, 0.312], [0.16, 0.348], [0.136, 0.366], [0.104, 0.37]].map(([x, r]) => [x, r * k]);
    const prof = [...S, [0.072, WR], [0.06, WR], [-0.06, WR], [-0.072, WR], ...S.slice().reverse().map(([x, r]) => [-x, r])];
    const C = [0x101011, 0x1e1e20, 0x212123, 0x1e1e20, 0x18181a, 0x141415, 0x0a0a0b, 0x141415, 0x0a0a0b, 0x141415, 0x18181a, 0x1e1e20, 0x212123, 0x1e1e20, 0x101011];
    lathe(vb, prof, N, (i) => C[i], (p) => [0, p[1], p[2]]);
    // 카본 세라믹 디스크 (휠 살 뒤로 보임): 마찰면에 통풍 홈 무늬 · 가운데 햇
    for (const sd of [1, -1]) grid([0.058, 0.09, 0.205].map((r) => ringX(sd * 0.077, r, 24)), null, true, (i, j) => [vb, i === 0 ? 0x2c2e31 : j % 3 === 0 ? 0x2a2b2e : 0x3f4145], () => [sd, 0, 0]);
    const g = vb.build();
    // 멀리서: 타이어 원기둥 + 양옆 휠 색 원판
    const lt = new VB(), ct = new THREE.CylinderGeometry(WR, WR, 0.32, 12, 1, true); ct.rotateZ(Math.PI / 2); lt.add(ct, null, 0x1a1a1c);
    for (const s of [1, -1]) { const d = new THREE.CircleGeometry(WR * 0.97, 12); d.rotateY(s * Math.PI / 2); lt.add(d, mtx(s * 0.158, 0, 0), 0x1a1a1c); const r = new THREE.CircleGeometry(0.262, 10); r.rotateY(s * Math.PI / 2); lt.add(r, mtx(s * 0.162, 0, 0), 0x6c7076); }
    g.userData.lo = lt.build();
    return g;
  }
  //  터빈 단조 휠: 샴페인 테(둥근 립) · 실버 바깥 링 · 깊은 통(어두움) · 비틀린 날 14장(허브에서 깊게 → 테에서 바깥으로 — 오목) · 다크 허브 · 샴페인 센터 록 너트 · 다이아 엠블럼
  function rimGeo(CHc) {
    const vb = new VB(), N = 24, SP = 0xd0d4da, HB = 0x26282c;
    lathe(vb, [[0.146, 0.24], [-0.146, 0.24]], N, 0x15161a, (p) => [0, -p[1], -p[2]]);                                   // 통 안쪽 (휠 살 사이로 보임)
    for (const sd of [1, -1]) {
      lathe(vb, [[sd * 0.142, 0.262], [sd * 0.157, 0.266], [sd * 0.156, 0.254]], N, CHc, (p) => [sd, p[1] * 0.3, p[2] * 0.3]);   // 둥근 립
      lathe(vb, [[sd * 0.156, 0.254], [sd * 0.146, 0.236]], N, SP, () => [sd, 0, 0]);                                    // 바깥 링 (날 끝이 붙는 자리)
      { const g = new THREE.CircleGeometry(0.24, N); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(sd * 0.05, 0, 0), 0x0b0b0c); }   // 뒤판 (디스크 뒤 어둠)
      // 날: 허브 r 0.068 · x 0.108 → 테 r 0.238 · x 0.146 (세 마디 · 비틀림 0.85 → 0.5) — 앞면 + 두 옆면
      for (let i = 0; i < 14; i++) {
        const a = i / 14 * TAU, R = [0, Math.cos(a), Math.sin(a)], T = [0, -Math.sin(a), Math.cos(a)], X = [sd, 0, 0], st = [];
        for (const f of [0, 0.5, 1]) { const r = lerp(0.068, 0.238, f), xc = lerp(0.108, 0.146, Math.pow(f, 0.6)), tw = lerp(0.85, 0.5, f), cw = lerp(0.022, 0.016, f), D = add(mul(T, Math.cos(tw)), mul(X, -Math.sin(tw))), C = add(mul(X, xc), mul(R, r)); st.push([add(C, mul(D, cw)), sub(C, mul(D, cw)), D]); }
        const F = nrm(cross(st[1][2], R)), fw = dot(F, X) < 0 ? mul(F, -1) : F;
        for (let k = 0; k < 2; k++) {
          const [a0, b0, D0] = st[k], [a1, b1] = st[k + 1], bk = mul(X, -0.012);
          quad(vb, a0, a1, b1, b0, SP, fw);
          quad(vb, a0, a1, add(a1, bk), add(a0, bk), 0xaeb3b9, D0); quad(vb, b0, b1, add(b1, bk), add(b0, bk), 0x8d9298, mul(D0, -1));
        }
      }
      { const g = new THREE.CylinderGeometry(0.072, 0.078, 0.03, 14); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.112, 0, 0), HB); }          // 허브
      { const g = new THREE.CylinderGeometry(0.042, 0.046, 0.016, 6); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.133, 0, 0), CHc); }         // 센터 록 너트 (육각)
      { const g = new THREE.CylinderGeometry(0.024, 0.024, 0.008, 4); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.142, 0, 0), 0x16130d); }    // 다이아 엠블럼
      { const g = new THREE.CylinderGeometry(0.011, 0.011, 0.004, 4); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.147, 0, 0), CHc); }
    }
    const g = vb.build(); g.userData.lo = 0; return g;
  }

  // ============================================================
  // 짓기
  // ============================================================
  function build(sk) {
    const SV = mixHex(sk.paint, 0x8a9098, 0.38), CH = sk.gold, CB = 0x16171a, DK = 0x0a0b0d;
    const HLC = 0xf2f6ff, EMB = 0xffe2a8, RED = 0xff2030, LN = 0xffdca0;
    const LEA = 0x1b1c1f, ALC = 0x232428, CARP = 0x131416;   // 가죽 · 알칸타라 · 바닥
    //  그리기 키 5개: metal(차체색 — L5 플래티넘이 바꿈) · matte(카본 · 고무 · 실내) · chrome(샴페인 · 크롬 · 검은 광택 부품) · glass(캐노피 — v20 다크 스모크)
    const metal = new VB(), matte = new VB(), glass = new VB(), chrome = new VB();
    const lo = { metal: new VB(), matte: new VB(), glass: new VB(), chrome: new VB() };
    const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), hl3: new VB(), hl4: new VB(), emb: new VB(), tail: new VB(), brake: new VB(), amb: new VB() };
    for (let i = 0; i < 6; i++) fx['line' + i] = new VB();
    // ----- 차체 형상 (v20 그대로) -----
    const WR = 0.37, WW = 0.33, WX = 0.87, ZF = 1.42, ZR = -1.36, wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    const arF = archW(ZF, WR, WR, WX, WW), arR = archW(ZR, WR, WR, WX, WW); arF.flare = 0.024; arR.flare = 0.03; arF.lip = arR.lip = 0.17;
    const INT = { z: -0.55, y: 0.55, rz: 0.36, ry: 0.15, a: 0.3, d: 0.15 };
    const B = makeBody({ z0: -2.4, z1: 2.5,
      hw: [[-2.4, 0.42], [-2.385, 0.6], [-2.36, 0.72], [-2.32, 0.82], [-2.26, 0.9], [-2.16, 0.97], [-2.0, 1.02], [-1.7, 1.05], [-1.36, 1.06], [-0.95, 1.0], [-0.3, 0.95], [0.4, 0.94], [0.95, 0.97], [1.42, 1.0],
        [1.8, 0.99], [2.05, 0.95], [2.2, 0.89], [2.3, 0.81], [2.38, 0.7], [2.44, 0.57], [2.48, 0.43], [2.5, 0.3]],
      y0: [[-2.4, 0.36], [-2.3, 0.33], [-2.15, 0.27], [-1.95, 0.22], [-1.7, 0.19], [2.3, 0.19], [2.45, 0.2], [2.5, 0.21]],
      y1: [[-2.4, 0.52], [-2.385, 0.6], [-2.36, 0.67], [-2.32, 0.74], [-2.26, 0.8], [-2.16, 0.86], [-2.0, 0.91], [-1.7, 0.95], [-1.36, 0.97], [-0.95, 0.91], [-0.4, 0.84], [0.3, 0.8], [0.95, 0.79],
        [1.42, 0.81], [1.8, 0.75], [2.05, 0.68], [2.22, 0.6], [2.34, 0.53], [2.42, 0.46], [2.47, 0.4], [2.5, 0.34]],
      valley: [[-2.4, 0.0], [-2.28, 0.0], [-2.12, 0.05], [-1.9, 0.09], [-1.5, 0.11], [-1.1, 0.06], [-0.5, 0.02], [0.6, 0.03], [1.0, 0.1], [1.4, 0.15], [1.8, 0.15], [2.1, 0.13], [2.3, 0.1], [2.42, 0.06], [2.5, 0.02]],
      n: [[-2.4, 2.4], [-2.33, 3.0], [-2.2, 3.4], [-1.9, 3.5], [0, 3.4], [1.9, 3.3], [2.3, 3.0], [2.5, 2.4]], tb: 0.27, mid: 0.38,
      dents: [INT], wheels: [arF, arR] });
    const gs = (v, s) => Math.exp(-(v * v) / (s * s)), zw = (z, a, b, c, d) => sstep(a, b, z) * (1 - sstep(c, d, z)), VT = { x: 0.555, z: 1.435, rx: 0.115, rz: 0.15 };
    aurSurf(B, (z, x) => { const ax = Math.abs(x), ev = ((ax - VT.x) / VT.rx) ** 2 + ((z - VT.z) / VT.rz) ** 2;
      return (0.026 + 0.012 * sstep(1.9, 2.3, z)) * gs(ax, 0.055) * zw(z, 1.05, 1.3, 2.36, 2.48) - 0.04 * gs(ax - 0.31, 0.06) * zw(z, 1.05, 1.35, 2.28, 2.46) + 0.05 * gs(ax - 0.7, 0.11) * zw(z, 1.0, 1.25, 2.02, 2.28) - 0.013 * sstep(1.15, 0.7, ev); });
    const side = (z, y, d = 0.004) => B.sideX(z, y) + d;
    const CWK = [[-1.85, 0.52], [-1.5, 0.68], [-1.0, 0.77], [-0.3, 0.79], [0.4, 0.77], [1.0, 0.6]], CWC = mono(CWK);
    const col = (x, y, z) => {
      const ax = Math.abs(x), k = sstep(1.85, 2.25, z);
      if (y < B.y0(z) + lerp(0.035, 0.012, k) || y < lerp(0.25, 0, k)) return CB;
      if (z > -1.8 && z < 0.95 && ax < CWC(z) - 0.05 && y > 0.6) return 0x1b1c1f;
      return SV;
    };
    // 표면 위 점 + 바깥 법선: 옆(s 쪽) · 윗면
    const sideP = (s, z, y, off = 0) => { const e = 0.006, x = B.sideX(z, y), gy = (B.sideX(z, y + e) - B.sideX(z, y - e)) / (2 * e), gz = (B.sideX(z + e, y) - B.sideX(z - e, y)) / (2 * e), n = nrm([1, -gy, -gz]); return { p: [s * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [s * n[0], n[1], n[2]] }; };
    const topP = (z, x, off = 0) => { const e = 0.006, y = B.topR(z, x), gx = (B.topR(z, x + e) - B.topR(z, x - e)) / (2 * e), gz = (B.topR(z + e, x) - B.topR(z - e, x)) / (2 * e), n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n }; };

    // ----- 차체 로프트 (정밀: 곡률 따라 단면 · 캐빈 안 윗면 비움 / 간략: 성기게 · 벨트 높이 덮개) -----
    const zsH = stations([[-2.4, 0.012], [-2.3, 0.026], [-2.2, 0.04], [-1.8, 0.05], [-1.36, 0.055], [-0.93, 0.042], [-0.55, 0.05], [-0.15, 0.08], [0.4, 0.09], [0.8, 0.055], [1.42, 0.055], [1.9, 0.045], [2.3, 0.026], [2.45, 0.014], [2.5, 0.01]]);
    const tsH = (z) => warpT(64, 0.4 * sstep(0.8, 1.2, z) + 0.15 * (1 - sstep(-1.95, -1.65, z)), 0.35 * sstep(-1.95, -1.65, z) * (1 - sstep(0.8, 1.2, z)));
    loft(B, metal, col, zsH, tsH, { in: (x, y, z) => z > -1.79 && z < 0.94 && y > 0.6 && Math.abs(x) < CWC(z) - 0.035, hx: (z) => CWC(z) - 0.035 });
    const zHR = zsH.find((z) => z > -1.79), zHF = zsH.filter((z) => z < 0.94).pop();   // 비운 자리 앞뒤 끝 (단면 위치)
    loft(B, lo.metal, col, stations([[-2.4, 0.05], [-2.25, 0.13], [-1.85, 0.12], [-0.9, 0.12], [-0.8, 0.3], [0.8, 0.3], [0.95, 0.12], [1.9, 0.12], [2.3, 0.08], [2.5, 0.045]]), (z) => warpT(16, 0.3 * sstep(0.8, 1.2, z), 0));
    dentHoles(B, matte);
    // ----- 캐빈: 길게 누운 앞유리 → 낮은 파노라마 캐노피(다크 스모크 glass) → 엔진 덮개로 흐르는 패스트백 (형상 그대로) -----
    const Cb = makeCabin(B, { z0: -1.85, z1: 1.0, n: 4.2, tb: 0.24, wc: CWK,
      roof: [[-1.85, 0.93], [-1.6, 1.05], [-1.25, 1.2], [-0.85, 1.27], [-0.35, 1.3], [0.05, 1.29], [0.4, 1.17], [0.72, 0.98], [1.0, 0.8]] });
    const ck = (o) => cabinKey({ vS: 0.22, vP: 0.055, trimH: 0.022, zC: -1.42, zB: -0.42, bw: 0.04, trim: [o.chrome, CH], pillar: [o.metal, SV], bpil: [o.chrome, CB], glass: [o.glass, 0xffffff], roof: [o.glass, 0xffffff], zRF: 0.36, zRR: -1.5, rear: [o.glass, 0xffffff] });
    loftCabin(Cb, ck({ metal, chrome, glass }), 36, 26);
    loftCabin(Cb, ck(lo), 11, 9);

    // ----- 앞: 투영면 FR(정면) · HL(앞 위 45°) · TP(윗면) — v20 과 같은 면 · 같은 윤곽 -----
    const FR = aurProj(B, [0, 0, -1], [0, 1, 0], [0, 0, 2.5], 0.45, 1.1);
    const HL = aurProj(B, [0, -0.6222, -0.7828], [0, 0.7828, -0.6222], [0, 0.5, 2.25], 0.5, 1.15);
    const TP = (X, Y) => [X, B.topR(Y, X), Y]; TP.ax = [0, 1, 0]; TP.ey = [0, 0, 1];
    const RR = aurProj(B, [0, 0, 1], [0, 1, 0], [0, 0, -2.5], 0.45, 1.1);   // 뒷면 (엔진 배출구)
    const pl = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return (u) => { const s = u * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]; }; };
    const HI = [[0.58, -0.11], [0.5, -0.06], [0.465, 0.06], [0.45, 0.2], [0.44, 0.34]], HO = [[0.78, -0.03], [0.73, 0.04], [0.63, 0.12], [0.53, 0.23], [0.446, 0.343]];
    const HIe = pl(HI), HOe = pl(HO), HU = (u, v) => { const a = HIe(u), b = HOe(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    const LENS = [[0.28, 0.24, 0.028], [0.44, 0.3, 0.024], [0.6, 0.36, 0.02]], DRLa = [[0.4, 0.78], [0.2, 0.86], [0.03, 0.93]], DRLb = [[0.95, 0.55], [0.62, 0.7], [0.4, 0.78], [0.2, 0.5], [0.03, 0.12]];
    const CI = [[0.3, 0.335], [0.46, 0.285], [0.42, 0.225], [-0.42, 0.225], [-0.46, 0.285], [-0.3, 0.335]], SQ = [[0.5, 0.33], [0.75, 0.405], [0.79, 0.33], [0.6, 0.225]];
    const VQ = [[0.46, 1.57], [0.63, 1.53], [0.66, 1.3], [0.49, 1.33]];
    const RIM = [[-0.002, 0.0], [0.005, 0.005], [0.013, 0.001], [0.021, -0.018], [0.026, -0.034], [0.03, -0.052]];
    const beam = [];
    // 프로젝터: 표면점 p · 축 a — 크롬 반사경(오목 깔때기) · 어두운 통 · 볼록 렌즈(빛 — fx) · 크롬 테
    function projector(p, a, r, lens) {
      ringBand(chrome, p, a, [[r * 1.06, 0.0045], [r * 1.5, 0.0085], [r * 1.62, 0.0068]], 0xdfe4ea, 16, a);
      ringBand(matte, p, a, [[r * 1.06, 0.0], [r * 1.06, 0.0072]], 0x0b0c0f, 12, 'out');
      const th = 0.62, R = r * 0.84 / Math.sin(th), g = new THREE.SphereGeometry(R, 12, 2, 0, TAU, 0, th); g.rotateX(Math.PI / 2);
      const q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(...a)), c = add(p, mul(a, 0.0062 - R * Math.cos(th)));
      lens.add(g, new THREE.Matrix4().compose(new V3(...c), q, new V3(1, 1, 1)), HLC);
      ringBand(chrome, p, a, [[r * 0.86, 0.0066], [r * 0.9, 0.0082], [r * 0.98, 0.0066]], 0xc3c9d0, 12, a);
    }
    for (const s of [1, -1]) {
      const Hs = (u, v) => { const [X, Y] = HU(u, v); return [s * X, Y]; }, M = (P) => P.map(([X, Y]) => [s * X, Y]);
      // 헤드램프: 하우징(다크 스모크 안판) → 프로젝터 셋 → 주간등 홈 + 빛 띠 → 방향지시등 → 실버 베젤
      aurPatch(chrome, HL, Hs, 18, 6, 0.0025, 0x090b0e);
      LENS.forEach(([u, v, r], i) => { const [X, Y] = Hs(u, v), p = HL(X, Y), n = aurN(HL, X, Y); projector(p, nrm([n[0], n[1], n[2] + 0.7]), r, fx['hl' + (2 + i)]); if (i === 1) beam.push([p[0], p[1], p[2] + 0.02]); });
      aurStrip(matte, HL, DRLa.map(([u, v]) => Hs(u, v)), s * 0.021, 0.0042, 0x040506, 10);
      aurStrip(matte, HL, DRLb.map(([u, v]) => Hs(u, v)), s * 0.021, 0.0042, 0x040506, 14);
      aurStrip(fx.hl0, HL, DRLa.map(([u, v]) => Hs(u, v)), s * 0.011, 0.0068, HLC, 10);
      aurStrip(fx.hl1, HL, DRLb.map(([u, v]) => Hs(u, v)), s * 0.011, 0.0068, HLC, 14);
      aurStrip(chrome, HL, [Hs(0.52, 0.93), Hs(0.7, 0.9), Hs(0.86, 0.84)], s * 0.012, 0.0052, 0x8a4c12, 6);
      aurRim(metal, HL, M([...HO, ...HI.slice().reverse()]), [[-0.007, 0.0], [-0.0066, 0.0128], [-0.003, 0.0152], [0.004, 0.0146], [0.012, 0.0088], [0.019, 0.0022], [0.024, -0.004]], SV, undefined, 0.03);
      aurPatch(lo.chrome, HL, Hs, 5, 2, 0.004, 0x0b0d10);
      // 좌우 흡입구: 깊은 카본 안판 · 카본 안벽 · 실버 테 · 세로 카본 핀
      const Q = M(SQ), [A, Bq, D, C] = Q, cx = s * 0.66, dep = 0.034, qd = (u, v) => { const t = [lerp(A[0], Bq[0], u), lerp(A[1], Bq[1], u)], b = [lerp(C[0], D[0], u), lerp(C[1], D[1], u)]; return [lerp(t[0], b[0], v), lerp(t[1], b[1], v)]; };
      aurPatch(matte, FR, qd, 8, 4, 0.003, 0x0e0f12);
      aurRim(matte, FR, Q, [[-0.002, -0.006], [-0.002, dep]], CB, (p) => [cx - p[0], 0.32 - p[1], 0], 0.035);
      aurRim(metal, FR, Q, RIM.map(([o, h]) => [o, dep + h]), SV, undefined, 0.035);
      for (const u of [0.2, 0.4, 0.6, 0.8]) aurFin(matte, FR, [lerp(A[0], Bq[0], u), lerp(A[1], Bq[1], u) - 0.003], [lerp(C[0], D[0], u), lerp(C[1], D[1], u) + 0.003], dep - 0.006, 0.005, CB, 6);
      aurPatch(lo.matte, FR, qd, 2, 1, 0.006, 0x111215);
      // 보닛 배출구: 오목한 자리 어두운 바닥 · 실버 날 4장 · 실버 테
      const Vq = M(VQ), [va, vb2, vd, vc] = Vq, vq = (u, v) => { const t = [lerp(va[0], vb2[0], u), lerp(va[1], vb2[1], u)], b = [lerp(vc[0], vd[0], u), lerp(vc[1], vd[1], u)]; return [lerp(t[0], b[0], v), lerp(t[1], b[1], v)]; };
      aurPatch(matte, TP, vq, 6, 4, 0.0015, 0x0c0d0f);
      aurRim(metal, TP, Vq, [[-0.003, -0.004], [-0.003, 0.007], [0.003, 0.01], [0.01, 0.007], [0.02, -0.005]], SV, undefined, 0.04);
      for (const v of [0.2, 0.4, 0.6, 0.8]) aurFin(metal, TP, [lerp(va[0], vc[0], v) + s * 0.004, lerp(va[1], vc[1], v)], [lerp(vb2[0], vd[0], v) - s * 0.004, lerp(vb2[1], vd[1], v)], 0.01, 0.007, SV, 5);
      aurPatch(lo.matte, TP, vq, 1, 1, 0.003, 0x0c0d0f);
      // 카나드: 범퍼 옆 모서리 (뿌리는 차체에 묻힘)
      for (const [y, L] of [[0.31, 0.065], [0.26, 0.05]]) { const sx = side(2.08, y, -0.012); matte.add(aurShape([[0, 1.99], [s * L, 2.07], [s * (L + 0.005), 2.1], [0, 2.17]], 0.007, 'xz', 0), mtx(s * sx, y, 0), CB); }
    }
    // 가운데 흡입구: 깊은 카본 안판 · 카본 안벽 · 실버 테 · 가로 핀 2장(광택) · 사선 핀 6장(카본)
    { const yt = (x) => { const a = Math.abs(x); return a <= 0.3 ? 0.335 : lerp(0.335, 0.285, (a - 0.3) / 0.16); }, yb = (x) => { const a = Math.abs(x); return a <= 0.42 ? 0.225 : lerp(0.225, 0.285, (a - 0.42) / 0.04); }, dep = 0.044;
      const ci = (u, v) => { const x = (u * 2 - 1) * 0.457; return [x, lerp(yb(x) + 0.001, yt(x) - 0.001, v)]; };
      aurPatch(matte, FR, ci, 24, 4, (p) => 0.003 + 0.013 * sstep(2.47, 2.5, p[2]), 0x0e0f12);
      aurRim(matte, FR, CI, [[-0.002, -0.006], [-0.002, dep]], CB, (p) => [-p[0], 0.28 - p[1], 0], 0.035);
      aurRim(metal, FR, CI, RIM.map(([o, h]) => [o, dep + h]), SV, undefined, 0.035);
      for (const y of [0.258, 0.298]) { const xe = (y < 0.285 ? lerp(0.42, 0.46, (y - 0.225) / 0.06) : lerp(0.46, 0.3, (y - 0.285) / 0.05)) - 0.004; aurFin(chrome, FR, [-xe, y], [xe, y], dep - 0.008, 0.006, 0x1c1e22, 14); }
      for (const x0 of [0.08, 0.19, 0.3]) for (const s of [1, -1]) { const x1 = x0 * 1.1; aurFin(matte, FR, [s * x0, yb(x0) + 0.002], [s * x1, yt(x1) - 0.002], dep - 0.014, 0.005, CB, 5); }
      aurPatch(lo.matte, FR, ci, 4, 1, 0.006, 0x111215); }
    // 스플리터: 노즈 곡선을 따라 아랫면과 맞닿음 + 양 끝 위로 휜 윙렛
    { const R = []; for (let i = 0; i <= 14; i++) { const z = 1.9 + (B.z1 - 1.9) * i / 14; R.push([B.hw(z) * 0.97 + 0.012, z]); }
      const xe = R[R.length - 1][0], F = []; for (let i = 1; i < 10; i++) { const x = xe - 2 * xe * i / 10; F.push([x, B.z1 + 0.03 - 0.02 * (x / xe) ** 2]); }
      const spl = [...R, ...F, ...R.slice().reverse().map(([x, z]) => [-x, z])];
      matte.add(aurShape(spl, 0.014, 'xz', 0.007), mtx(0, 0.176, 0), CB); lo.matte.add(aurShape(spl.filter((_, i) => i % 2 === 0), 0.02, 'xz', 0), mtx(0, 0.176, 0), CB);
      for (const s of [1, -1]) { const x = B.hw(2.14) * 0.97 + 0.01; matte.add(aurShape([[1.94, 0.18], [2.34, 0.18], [2.33, 0.206], [2.22, 0.236], [2.0, 0.218]], 0.01, 'zy', 0), mtx(s > 0 ? x : -x - 0.01, 0, 0), CB); } }
    // 엠블럼: 노즈 윗면 가운데 날개 달린 셰브론 (샴페인) + 빛나는 다이아(fx.emb)
    { let Y = -0.42, p = null; for (; Y < 0; Y += 0.004) { p = HL(0, Y); if (p && p[1] > 0.385) break; }
      const n = aurN(HL, 0, Y), nz = new V3(n[0], n[1], n[2]), ex = new V3(1, 0, 0), ey = new V3().crossVectors(nz, ex);
      const Me = new THREE.Matrix4().makeBasis(ex, ey, nz).setPosition(p[0] + n[0] * 0.0015, p[1] + n[1] * 0.0015, p[2] + n[2] * 0.0015);
      const W = [[0, 0.032], [0.015, 0.008], [0.056, 0.0], [0.04, -0.008], [0.012, -0.003], [0, 0.013]];
      chrome.add(aurShape([...W, ...W.slice(1, -1).reverse().map(([x, y]) => [-x, y])], 0.003, 'xy', 0.0012), Me, CH);
      fx.emb.add(aurShape([[0, 0.025], [0.0075, 0.0145], [0, 0.018], [-0.0075, 0.0145]], 0.002, 'xy', 0), Me.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0048)), EMB); }

    // ----- 옆: 깊은 흡입구 · 빛 선 · 패널 틈 · 매립 손잡이 · 사이드미러 · 카본 사이드 스커트 · 바퀴 아치 테 -----
    const GAP = 0x070708;
    for (const s of [1, -1]) {
      const ca = Math.cos(INT.a), sa = Math.sin(INT.a), at = (ph) => { const dz = INT.rz * Math.cos(ph) * ca - INT.ry * Math.sin(ph) * sa, dy = INT.rz * Math.cos(ph) * sa + INT.ry * Math.sin(ph) * ca; return [INT.z + dz, INT.y + dy]; };
      sweep(chrome, Array.from({ length: 11 }, (_, k) => { const [z, y] = at(Math.PI * (0.06 + k / 10 * 0.88)); return [s * side(z, y, 0.006), y, z]; }), 0.007, CH, 6);
      sweep(matte, Array.from({ length: 9 }, (_, k) => { const [z, y] = at(-Math.PI * (0.1 + k / 8 * 0.8)); return [s * side(z, y, 0.008), y, z]; }), 0.009, CB, 6);
      for (const dy of [-0.045, 0, 0.045]) { const y = INT.y + dy, xi = (z) => side(z, y, -INT.d * 0.75); sweep(matte, [INT.z + INT.rz * 0.55, INT.z, INT.z - INT.rz * 0.55].map((z) => [s * xi(z), y + (z - INT.z) * Math.tan(INT.a) * 0.5, z]), 0.006, 0x101113, 5); }
      const zs = [0.95, 0.6, 0.25, -0.1, -0.45, -0.8, -1.05];
      for (let j = 0; j < 6; j++) sweep(fx['line' + j], [zs[j], (zs[j] + zs[j + 1]) / 2, zs[j + 1]].map((z) => [s * side(z, 0.33, 0.006), 0.33, z]), 0.006, LN, 4);
      // 패널 틈: 문(앞 · 뒤 · 아래) · 앞뒤 범퍼 — 펜더 아가미(레벨 1) 뒤로 문 앞선
      const sp = (z, y) => sideP(s, z, y, 0.0022), line = (P) => ribbon(matte, P.map(([z, y]) => sp(z, y)), 0.0048, GAP);
      line([[0.745, 0.37], [0.738, 0.46], [0.742, 0.57], [0.758, 0.66], [0.79, 0.72], [0.83, 0.755]]);
      line([[-0.125, 0.37], [-0.122, 0.5], [-0.116, 0.62], [-0.104, 0.72], [-0.09, 0.775]]);
      line([0.745, 0.5, 0.2, -0.1, -0.125].map((z) => [z, 0.37]));
      line([0.27, 0.36, 0.46, 0.56].map((y) => [2.04, y]));
      line([0.32, 0.45, 0.6, 0.72, 0.8].map((y) => [-2.1, y]));
      // 매립 손잡이: 어두운 홈 + 샴페인 띠
      { const P0 = [0.17, 0.12, 0.06, 0.02].map((z) => sideP(s, z, 0.712, 0.0018)); ribbon(matte, P0, 0.024, 0x07080a); ribbon(chrome, [0.165, 0.12, 0.06, 0.025].map((z) => sideP(s, z, 0.716, 0.0034)), 0.007, CH); }
      // 사이드미러: 문에 붙은 받침 · 리퀴드 실버 몸통(레벨 1 카본 캡 자리 그대로) · 뒤를 보는 거울 · 바깥 아래 지시등
      { const x = Cb.wc(0.6) - 0.02, y = Cb.base(0.6) + 0.08, mc = [s * (x + 0.11), y + 0.05, 0.57];
        sweep(metal, [[s * x, y - 0.012, 0.62], [s * (x + 0.04), y + 0.012, 0.6], [s * (x + 0.075), y + 0.035, 0.585]], [0.012, 0.022], SV, 6, { up: [0, 1, 0] });
        ball(metal, mc[0], mc[1], mc[2], 0.065, 0.042, 0.05, SV, 12); ball(lo.metal, mc[0], mc[1], mc[2], 0.065, 0.042, 0.05, SV, 6);
        { const g = new THREE.CircleGeometry(1, 16); g.scale(0.058, 0.034, 1); g.rotateY(Math.PI); chrome.add(g, mtx(mc[0], mc[1], mc[2] - 0.044), 0x2a3038); }
        sweep(chrome, [[s * (x + 0.085), mc[1] - 0.026, 0.585], [s * (x + 0.13), mc[1] - 0.03, 0.575], [s * (x + 0.168), mc[1] - 0.016, 0.56]], 0.0045, 0x9a5a14, 5); }
      // 카본 사이드 스커트 + 밝은 끝 · 바퀴 아치 테 (아치를 판 경계를 따라 차체색 말린 테)
      sweep(matte, [1.02, 0.6, 0.1, -0.4, -0.8, -0.98].map((z) => [s * side(z, 0.24, 0.016), 0.22, z]), [0.02, 0.022], CB, 6, { up: [0, 1, 0] });
      sweep(matte, [1.02, 0.6, 0.1, -0.4, -0.8, -0.98].map((z) => [s * side(z, 0.24, 0.034), 0.205, z]), 0.006, 0x2a2b2e, 4);
      sweep(lo.matte, [1.02, -0.98].map((z) => [s * side(z, 0.24, 0.016), 0.22, z]), 0.02, CB, 4);
      for (const W of [arF, arR]) { const P = []; for (let k = 0; k <= 16; k++) { const a = lerp(-0.22, Math.PI + 0.22, k / 16), z = W.z + Math.cos(a) * (W.R + 0.004), y = W.y + Math.sin(a) * (W.R + 0.004); if (y < B.y0(z) + 0.02) continue; const x = Math.max(B.sideX(z, y), W.inX - 0.012); P.push([s * (x + 0.003), Math.min(y, B.topR(z, x) - 0.004), z]); } sweep(metal, P, 0.012, SV, 6); }
    }
    // 보닛 틈 (윗면 채널 바닥 안쪽을 따라 + 앞 가로 + 앞유리 앞 가로) · 엔진 덮개 틈
    { const tp = (z, x) => topP(z, x, 0.0022), xh = 0.292, F = [];
      for (const z of [1.1, 1.35, 1.6, 1.85, 2.05, 2.2, 2.27]) F.push([z, xh]);
      for (let k = 1; k <= 7; k++) { const x = xh * (1 - k / 4); F.push([2.27 + 0.035 * (1 - (x / xh) ** 2), x]); }
      for (const z of [2.2, 2.05, 1.85, 1.6, 1.35, 1.1]) F.push([z, -xh]);
      ribbon(matte, F.map(([z, x]) => tp(z, x)), 0.0046, GAP);
      ribbon(matte, [-xh, -0.15, 0, 0.15, xh].map((x) => tp(1.1, x)), 0.0046, GAP);
      for (const s of [1, -1]) ribbon(matte, [-1.88, -2.0, -2.12, -2.24].map((z) => tp(z, s * lerp(0.44, 0.36, (-1.88 - z) / 0.36))), 0.0042, GAP);
      ribbon(matte, [-0.36, -0.18, 0, 0.18, 0.36].map((x) => tp(-2.24, x)), 0.0042, GAP); }

    // ----- 뒤: 테일 하우징 위 감싸는 LED · 브레이크 선 · 엔진 배출구 · 깊은 배기 베젤과 4구 배기 · 디퓨저 핀 -----
    const z0 = B.z0, TY = 0.71;
    const wrap = (y, n0, n1, off) => { const P = []; for (let i = n0; i <= n1; i++) { const z = z0 + 0.012 + i * 0.02; if (y > B.y1(z) - 0.006 || y < B.y0(z) + 0.01) continue; P.push([B.sideX(z, y) + off, y, z]); } return P; };
    const both = (R) => [...R.slice().reverse().map(([x, y, z]) => [-x, y, z]), ...R];
    { const R = wrap(TY, 0, 18, 0.006).filter((_, i) => i % 2 === 0); if (R.length > 1) sweep(fx.tail, both(R), 0.009, RED, 4);
      const R2 = wrap(TY - 0.04, 0, 6, 0.006).filter((_, i) => i % 2 === 0); if (R2.length > 1) sweep(fx.brake, both(R2), 0.008, RED, 4);
      const H = wrap(TY + 0.002, 0, 19, -0.003); if (H.length > 1) { sweep(chrome, both(H.filter((_, i) => i % 2 === 0)), [0.021, 0.0105], 0x16060a, 8, { up: [0, 1, 0] }); sweep(lo.chrome, both(H.filter((_, i) => i % 4 === 0)), [0.02, 0.01], 0x16060a, 4, { up: [0, 1, 0] }); } }
    { const ez = (y) => { let z = z0; while (z < z0 + 0.3 && y > B.topY(z, 0) - 0.01) z += 0.004; return z; }, z = ez(0.6);
      chrome.box(-0.035, 0.565, z - 0.016, 0.035, 0.635, z - 0.002, CH, 0.55, 0, Math.PI / 4); fx.emb.box(-0.02, 0.58, z - 0.022, 0.02, 0.62, z - 0.012, EMB, 0.55, 0, Math.PI / 4); }
    // 엔진 배출구 (테일 아래 · 배기 베젤 위): 어두운 그물 바닥 · 가로 날 · 실버 테
    { const VR = [[0.3, 0.645], [-0.3, 0.645], [-0.36, 0.575], [0.36, 0.575]], vr = (u, v) => [lerp(lerp(0.3, 0.36, v), lerp(-0.3, -0.36, v), u), lerp(0.645, 0.575, v)];
      aurPatch(matte, RR, vr, 10, 3, 0.002, 0x0a0b0d);
      for (const y of [0.598, 0.622]) aurFin(matte, RR, [-(0.3 + (0.645 - y) * 0.86) + 0.006, y], [(0.3 + (0.645 - y) * 0.86) - 0.006, y], 0.008, 0.005, 0x1a1c20, 10);
      aurRim(metal, RR, VR, [[-0.003, -0.003], [-0.003, 0.006], [0.003, 0.008], [0.01, 0.004], [0.016, -0.003]], SV, undefined, 0.045);
      aurPatch(lo.matte, RR, vr, 2, 1, 0.004, 0x0a0b0d); }
    { const bez = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, cx = Math.cos(a), cy = Math.sin(a); bez.push([Math.sign(cx) * Math.pow(Math.abs(cx), 0.32) * 0.46, 0.44 + Math.sign(cy) * Math.pow(Math.abs(cy), 0.32) * 0.088]); }
      matte.add(aurShape(bez, 0.06, 'xy', 0.008), mtx(0, 0, z0 - 0.03), DK); lo.matte.add(aurShape(bez.filter((_, i) => i % 2 === 0), 0.06, 'xy', 0), mtx(0, 0, z0 - 0.03), DK);
      // 4구 배기: 티타늄 관(바깥 → 둥근 입술 → 깊은 안쪽) + 어두운 속
      for (const x of [-0.29, -0.17, 0.17, 0.29]) {
        const p = [x, 0.44, z0 - 0.02], a = [0, 0, -1];
        ringBand(chrome, p, a, [[0.039, 0.0], [0.04, 0.026], [0.037, 0.034], [0.033, 0.03], [0.033, 0.004]], (i) => (i < 2 ? 0xb9b4aa : 0x8c8680), 18, a);
        ringBand(matte, p, a, [[0.033, 0.004], [0.033, -0.01]], 0x0e0e10, 14, 'in');
        discA(matte, add(p, [0, 0, 0.012]), a, 0.034, 0x050506, 14);
      }
      for (const x of [-0.04, 0.04]) matte.box(x - 0.006, 0.36, z0 - 0.045, x + 0.006, 0.52, z0 - 0.025, 0x1c1d20); }
    for (const x of [-0.4, -0.25, -0.1, 0.1, 0.25, 0.4]) {
      const zEnd = Math.abs(x) > 0.3 ? z0 + 0.08 : z0 - 0.04, top = []; for (let i = 0; i <= 8; i++) { const z = lerp(-1.75, zEnd, i / 8); top.push([z, B.y0(z) - 0.002]); }
      matte.add(aurShape([...top.filter((_, i) => i % 2 === 0), [zEnd - 0.02, 0.23], [-1.75, 0.172]], 0.012, 'zy', 0), mtx(x - 0.006, 0, 0), CB);
    }

    // ----- 실내 (캐노피 너머로 보임): 바닥 · 도어 트림 · 문턱 덮개 · 뒤 격벽 · 대시 · 화면 · 송풍구 · 센터 터널 · 버킷 시트 · 뒷좌석 · 핸들 -----
    const xw = (z) => CWC(z) - 0.08;                                                 // 도어 트림 안쪽 면
    matte.box(-0.72, 0.24, zHR, 0.72, 0.26, zHF + 0.02, CARP);                       // 바닥
    { const zz = []; for (let z = zHR; z < zHF; z += 0.12) zz.push(z); zz.push(zHF);
      for (const s of [1, -1]) {
        // 도어 트림: 아래 카펫 · 가운데 가죽 · 위 알칸타라 (안쪽을 봄)
        const P = zz.map((z) => { const x = xw(z), yt = B.topR(z, x) - 0.002; return [0.255, 0.43, yt - 0.075, yt - 0.02, yt].map((y) => [s * x, y, z]); });
        grid(P, null, false, (i, j) => [matte, [CARP, LEA, LEA, ALC][j]], () => [-s, 0, 0]);
        // 문턱 덮개 (비운 윗면 가장자리를 덮는 카본 띠 — 트림 위 → 유리 밑변 아래)
        const T = zz.map((z) => [xw(z) - 0.006, (xw(z) + CWC(z)) / 2, CWC(z) + 0.008].map((x) => topP(z, s * x, 0.0025).p));
        grid(T, null, false, () => [matte, CB], () => [0, 1, 0]);
        // 팔걸이 · 샴페인 손잡이 · 앰비언트 빛 띠
        sweep(matte, [0.2, -0.05, -0.45].map((z) => [s * (xw(z) - 0.03), 0.585, z]), [0.022, 0.03], LEA, 6, { up: [0, 1, 0] });
        sweep(chrome, [0.32, 0.22].map((z) => [s * (xw(z) - 0.012), 0.66, z]), 0.006, CH, 5);
        sweep(fx.amb, zz.filter((_, i) => i % 3 === 0).concat([zHF]).map((z) => [s * (xw(z) - 0.004), B.topR(z, xw(z)) - 0.08, z]), 0.0045, LN, 3);
      }
      // 뒤 격벽 (뒷좌석 뒤 · 엔진 쪽)
      const X = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => k * xw(zHR));
      grid([X.map((x) => [x, 0.25, zHR + 0.004]), X.map((x) => [x, B.topR(zHR, x) - 0.003, zHR + 0.004])], null, false, () => [matte, LEA], () => [0, 0, 1]); }
    // 대시: 앞 윗면이 차체 윗면(비운 자리 앞 끝)에 맞닿고 → 운전자 쪽으로 높아지는 윗면 → 둥근 입술 → 카본 앞면 → 무릎 공간
    { const yd = (x) => 0.832 - 0.03 * (x / 0.6) ** 2, top0 = (x) => B.topR(zHF, x) - 0.005;
      const prof = [[zHF + 0.03, (x) => top0(x) - 0.002], [zHF, top0], [0.82, (x) => lerp(top0(x), yd(x), 0.5)], [0.7, yd], [0.62, (x) => yd(x) + 0.004], [0.592, (x) => yd(x) - 0.004], [0.573, (x) => yd(x) - 0.03],
        [0.566, () => 0.74], [0.575, () => 0.66], [0.62, () => 0.6], [0.7, () => 0.545], [0.85, () => 0.5], [zHF, () => 0.48]];
      const C = [ALC, ALC, ALC, ALC, ALC, ALC, CB, CB, CB, CARP, CARP, CARP];
      const P = prof.map(([z, f]) => { const xe = Math.min(xw(Math.min(z, zHF)), 0.7) + 0.012; return Array.from({ length: 11 }, (_, c) => { const x = (c / 5 - 1) * xe; return [x, f(x), z]; }); });
      grid(P, null, false, (i) => [matte, C[i]], (p) => [0, p[1] > 0.7 ? 1 : 0, -1]);
      // 샴페인 선 · 앰비언트 빛 · 터빈 송풍구 (양 끝)
      sweep(chrome, [-0.56, 0, 0.56].map((x) => [x, 0.79, 0.566]), 0.004, CH, 4);
      sweep(fx.amb, [-0.56, 0, 0.56].map((x) => [x, 0.772, 0.568]), 0.003, LN, 3);
      for (const s of [1, -1]) { const p = [s * 0.53, 0.72, 0.565], a = [0, 0, -1]; ringBand(chrome, p, a, [[0.042, 0.0], [0.045, 0.008], [0.036, 0.01]], CH, 16, a); discA(matte, add(p, [0, 0, -0.004]), a, 0.037, 0x0a0a0c, 14); for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; sweep(matte, [add(p, [Math.cos(q) * 0.008, Math.sin(q) * 0.008, -0.006]), add(p, [Math.cos(q + 0.5) * 0.034, Math.sin(q + 0.5) * 0.034, -0.006])], [0.0025, 0.007], 0x2a2c30, 4); } } }
    // 화면 자리 (efx.screens — 꺼지면 검은 유리): 계기판 = 운전석 앞 후드 아래 · 가운데 = 대시 위에 떠 있는 판
    const SCR = [{ id: 'cluster', p: [0.39, 0.895, 0.6], w: 0.22, h: 0.085, rx: -0.5 }, { id: 'center', p: [0, 0.905, 0.626], w: 0.3, h: 0.12, rx: -0.45 }];
    for (const S of SCR) {
      const E = new THREE.Euler(S.rx, Math.PI, 0, 'YXZ'), q = new THREE.Quaternion().setFromEuler(E), nB = new V3(0, 0, -1).applyQuaternion(q), at = (d) => new V3(...S.p).addScaledVector(nB, d);
      chrome.add(new THREE.BoxGeometry(S.w + 0.006, S.h + 0.006, 0.006), new THREE.Matrix4().compose(at(0.0045), q, new V3(1, 1, 1)), 0x05070b);
      chrome.add(new THREE.BoxGeometry(S.w + 0.016, S.h + 0.016, 0.004), new THREE.Matrix4().compose(at(0.0075), q, new V3(1, 1, 1)), 0x3a3c40);
      if (S.id === 'center') sweep(matte, [at(0.02).toArray(), [0, 0.83, 0.67]], 0.012, CB, 6);
    }
    // 계기판 후드 (카본 · 화면 위로 덮음 · 앞유리 아래로 낮게)
    matte.add(aurShape([[0.565, 0.945], [0.59, 0.955], [0.64, 0.95], [0.69, 0.9], [0.71, 0.83], [0.64, 0.83], [0.625, 0.935], [0.59, 0.94]], 0.24, 'zy', 0.008), mtx(0.39 - 0.12, 0, 0), CB);
    matte.box(-0.7, 0.25, zHF, 0.7, 0.5, zHF + 0.02, CARP);   // 앞 격벽 (발 공간 앞)
    // 센터 터널: 대시에서 뒷좌석 앞까지 높은 카본 등뼈 · 샴페인 테 · 변속 레버 · 시동 버튼
    { matte.add(aurShape([[0.6, 0.26], [0.6, 0.6], [0.4, 0.6], [-0.1, 0.56], [-0.72, 0.53], [-0.78, 0.26]], 0.2, 'zy', 0.012), mtx(-0.1, 0, 0), CB);
      for (const s of [1, -1]) sweep(chrome, [[s * 0.106, 0.604, 0.55], [s * 0.106, 0.6, 0.35], [s * 0.106, 0.566, -0.1], [s * 0.106, 0.536, -0.7]], 0.0035, CH, 4);
      sweep(chrome, [[0, 0.605, 0.18], [0, 0.66, 0.15]], 0.008, 0x8d9197, 6); ball(chrome, 0, 0.67, 0.145, 0.022, 0.02, 0.03, CH, 10);
      { const p = [0, 0.598, 0.42]; ringBand(chrome, p, [0, 1, 0], [[0.02, 0.0], [0.02, 0.008]], CH, 12, 'out'); discA(chrome, add(p, [0, 0.009, 0]), [0, 1, 0], 0.019, 0x7a0d12, 12); } }
    // 버킷 시트 (앞 둘 · 엉덩이 자리 [±0.4, 0.51, −0.3] — 낮은 자세 그대로) · 2+2 뒷좌석
    function seat(xc, dz, rear) {
      const Z = (P) => P.map(([z, y]) => [z + dz, y]), w = rear ? 0.34 : 0.4;
      matte.add(aurShape(Z([[0.05, 0.37], [0.075, 0.43], [0.058, 0.46], [-0.1, 0.452], [-0.36, 0.438], [-0.43, 0.43], [-0.43, 0.37]]), w - 0.12, 'zy', 0.012), mtx(xc - (w - 0.12) / 2, 0, 0), ALC);
      for (const s of [1, -1]) matte.add(aurShape(Z([[0.06, 0.39], [0.08, 0.47], [0.04, 0.5], [-0.25, 0.488], [-0.43, 0.48], [-0.44, 0.39]]), 0.05, 'zy', 0), mtx(xc + s * (w / 2 - 0.035) - 0.025, 0, 0), LEA);
      const H = rear ? 0.93 : 0.99, BK = Z([[-0.44, 0.44], [-0.475, 0.7], [-0.525, H - 0.04], [-0.55, H], [-0.62, H - 0.01], [-0.6, 0.72], [-0.54, 0.43]]);
      matte.add(aurShape(BK, w - 0.02, 'zy', 0.014), mtx(xc - (w - 0.02) / 2, 0, 0), LEA);
      matte.add(aurShape(Z([[-0.43, 0.48], [-0.465, 0.71], [-0.51, H - 0.07], [-0.522, H - 0.07], [-0.478, 0.71], [-0.443, 0.48]]), w - 0.15, 'zy', 0), mtx(xc - (w - 0.15) / 2, 0, 0), ALC);   // 가운데 알칸타라 패드
      for (const s of [1, -1]) matte.add(aurShape(Z([[-0.405, 0.47], [-0.435, 0.7], [-0.49, H - 0.06], [-0.555, H - 0.035], [-0.565, 0.62], [-0.52, 0.45]]), 0.055, 'zy', 0), mtx(xc + s * (w / 2 - 0.03) - 0.0275, 0, 0), LEA);   // 옆 날개
      for (const s of [1, -1]) sweep(chrome, [[-0.442, 0.5], [-0.474, 0.7], [-0.515, H - 0.08]].map(([z, y]) => [xc + s * ((w - 0.15) / 2 + 0.006), y, z + dz - 0.006]), 0.0026, 0x9c8a62, 3);   // 샴페인 스티치
      if (!rear) { matte.add(aurShape(Z([[-0.535, 0.95], [-0.548, 1.09], [-0.57, 1.14], [-0.62, 1.14], [-0.632, 1.09], [-0.616, 0.95]]), 0.22, 'zy', 0.014), mtx(xc - 0.11, 0, 0), LEA);   // 일체형 머리 받침
        discA(chrome, [xc, 1.085, -0.548 + dz - 0.017], nrm([0, 0.1, 1]), 0.016, CH, 4);
        matte.box(xc - 0.13, 0.26, -0.3 + dz, xc + 0.13, 0.37, -0.06 + dz, 0x101113); }   // 받침 (뒷사람 발끝이 밑으로)
    }
    for (const x of [0.4, -0.4]) { seat(x, 0, false); seat(x, -0.92, true); }
    matte.add(aurShape([[-0.75, 0.26], [-0.75, 0.47], [-1.3, 0.47], [-1.4, 0.62], [-1.48, 0.62], [-1.48, 0.26]], 0.2, 'zy', 0.01), mtx(-0.1, 0, 0), CB);   // 뒷좌석 사이 콘솔
    // 핸들: 04_motion.js WHEEL.sedan 고리 그대로 (손이 이 고리를 잡음) — D자(아래 평평) · 카본 윗부분 + 가죽 · 12시 샴페인 표시 · 바퀴살 셋 · 허브 엠블럼 · 패들 · 기둥
    { const W0 = [0.4, 0.98, 0.42], T = -0.45, ct = Math.cos(T), st = Math.sin(T), wp = (x, y, z) => [W0[0] + x, W0[1] + y * ct - z * st, W0[2] + y * st + z * ct], rr = 0.17;
      const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n); return wp(Math.cos(a) * rr, Math.sin(a) * rr, 0); });
      const yb = Math.sin(-0.95) * rr, xb = Math.cos(-0.95) * rr;
      sweep(matte, arc(1.05, -0.95, 9), 0.02, LEA, 7); sweep(matte, arc(Math.PI - 1.05, Math.PI + 0.95, 9), 0.02, LEA, 7);
      sweep(matte, arc(1.05, Math.PI - 1.05, 6), 0.02, CB, 7);
      sweep(matte, [wp(xb, yb, 0), wp(xb * 0.4, yb - 0.004, 0), wp(-xb * 0.4, yb - 0.004, 0), wp(-xb, yb, 0)], [0.016, 0.022], CB, 7);
      sweep(chrome, arc(Math.PI / 2 - 0.06, Math.PI / 2 + 0.06, 2).map((p) => add(p, mul(nrm(sub(wp(0, 0, -1), wp(0, 0, 0))), 0.004))), 0.0215, CH, 7);
      for (const s of [1, -1]) sweep(matte, [wp(s * 0.045, 0.0, 0.012), wp(s * 0.1, -0.006, 0.006), wp(s * 0.152, -0.01, 0)], [0.012, 0.022], CB, 5);
      sweep(matte, [wp(0, -0.04, 0.012), wp(0, -0.1, 0.006), wp(0, yb + 0.012, 0)], [0.012, 0.03], CB, 5);
      { const g = new THREE.CylinderGeometry(0.052, 0.058, 0.04, 6); g.rotateX(Math.PI / 2); matte.add(g, new THREE.Matrix4().compose(new V3(...wp(0, 0, 0.014)), new THREE.Quaternion().setFromEuler(new THREE.Euler(T, 0, 0)), new V3(1, 1, 1)), LEA); }
      discA(chrome, wp(0, 0.004, -0.0075), nrm(sub(wp(0, 0, -1), wp(0, 0, 0))), 0.017, CH, 4);
      for (const s of [1, -1]) sweep(matte, [wp(s * 0.07, 0.03, 0.045), wp(s * 0.13, 0.04, 0.05), wp(s * 0.155, 0.01, 0.052)], [0.006, 0.018], CB, 4);
      sweep(matte, [wp(0, 0, 0.04), [0.4, 0.93, 0.56], [0.4, 0.86, 0.66]], 0.03, 0x141517, 8); }

    // ----- 캘리퍼 (차체에 고정 · 디스크 위 조금 뒤 — 조향 축 가까이라 앞바퀴를 꺾어도 휠 살 밖으로 안 나옴) -----
    //  바로 위 · 짧게: 앞바퀴를 끝까지(0.6) 꺾어도 바깥면이 휠 날 뒷면(x 0.11)보다 안쪽
    for (const [x, y, z] of wheels) { const s = Math.sign(x), rc = 0.2; chrome.add(new THREE.BoxGeometry(0.03, 0.05, 0.1), mtx(x + s * 0.078, y + rc, z), CH); chrome.add(new THREE.BoxGeometry(0.026, 0.03, 0.08), mtx(x + s * 0.055, y + rc - 0.012, z), 0x8c7a52); }

    // ----- 액티브 리어 윙 (v20 그대로 — 피벗 · 움직임 · 레벨 3/5 파츠 자리): 익형 블레이드 · 스완넥 지지대 · 엔드플레이트 -----
    const wingZ = -2.04, wy = B.topY(wingZ, 0) + 0.004, wing = { pivot: [0, wy, wingZ], metal: new VB(), chrome: new VB(), fx: { brake2: new VB() } };
    const foil = aurAirfoil(0.3, 0.09, 0.05).map(([z, y]) => [z, y + 0.05]), neck = aurBand([[0.045, -0.27], [0.05, -0.08], [0.046, 0.015], [0.026, 0.07], [-0.012, 0.094], [-0.052, 0.09], [-0.078, 0.074], [-0.082, 0.058]], 0.026);
    const EP = [[0.15, 0.0], [0.155, 0.05], [0.115, 0.085], [-0.1, 0.098], [-0.16, 0.072], [-0.165, 0.005], [-0.09, -0.024], [0.09, -0.024]];
    wing.metal.add(aurShape(foil, 1.8, 'zy', 0.004), mtx(-0.9, 0, 0), SV);
    sweep(wing.chrome, [[-0.89, 0.051, -0.148], [0.89, 0.051, -0.148]], 0.0035, CH, 5);
    for (const x of [-0.3, 0.3]) wing.metal.add(aurShape(neck, 0.018, 'zy', 0.006), mtx(x - 0.009, 0, 0), SV);
    for (const s of [1, -1]) wing.metal.add(aurShape(EP, 0.01, 'zy', 0.004), mtx(s > 0 ? 0.902 : -0.912, 0, 0), SV);
    wing.fx.brake2.box(-0.55, 0.053, -0.146, 0.55, 0.06, -0.134, RED);
    { const L = new VB(); L.add(aurShape(foil.filter((_, i) => i % 3 === 0), 1.8, 'zy', 0), mtx(-0.9, 0, 0), SV); for (const x of [-0.3, 0.3]) L.add(aurShape(neck.filter((_, i) => i % 2 === 0), 0.018, 'zy', 0), mtx(x - 0.009, 0, 0), SV); for (const s of [1, -1]) L.add(aurShape(EP, 0.01, 'zy', 0), mtx(s > 0 ? 0.902 : -0.912, 0, 0), SV); wing.metal.lo = L; wing.chrome.lo = false; }
    for (const s of [1, -1]) { const x = s * 0.3, z = wingZ + 0.045; ball(metal, x, B.topY(z, 0.3) + 0.004, z, 0.028, 0.02, 0.085, SV, 10); }

    // ----- 거리 단계 짝 -----
    metal.lo = lo.metal; matte.lo = lo.matte; glass.lo = lo.glass; chrome.lo = lo.chrome;
    return { matte, glass, chrome, metal, fx, mov: { wing }, wheel: tyreGeo(WR), rim: rimGeo(CH), wheels, wr: WR,
      efx: { kind: 'aurelion', screens: SCR, under: { w: 1.9, l: 4.4 }, beams: beam, trail: { y: 0.55, z0: -2.0, z1: 1.8, x: 1.0 } },
      // v27 EPSILON EVOLUTION: 레벨 파츠가 같은 표면 · 윤곽에 붙도록 넘겨 줌 (v20 과 같은 값)
      surf: { B, Cb, FR, HL, TP, HI, HO, LENS, DRLa, DRLb, CI, INT, side, wheels, WR, WW, WX, ZF, ZR, wingZ, wy, TY, SV, CH, CB, DK, HLC, EMB, RED, LN } };
  }
  VehModels.register('sedan_aurelion', () => build(VSKINS.sedan_aurelion));
})();
