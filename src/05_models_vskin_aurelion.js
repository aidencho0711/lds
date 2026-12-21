// ============================================================
// 05_models_vskin_aurelion.js — 엡실론 AURELION GT (EP-V002) v41 스파이더 (지붕 없는 오픈 하이퍼 GT · 승인된 콘셉트 v2 그대로)
//  · 길이 4.94 m · 차체 높이 1.17 m (세단 머리 자리 y 1.10~1.41 가 그대로라 지붕을 덮으면 머리가 잘림 → 낮게 감싸는 앞유리 위로 머리가 나옴)
//  · v41.x 후면 개편 (사용자 요청 「너무 투박하고 위로 솟음 → 낮추고 압축」): 꼬리 위 1.0 → 0.853 m · 꼬리 끝 z −2.46 → −2.40 · 엔진 유리 상자 → 갑판 속 칸 ·
//    페어링 봉우리 1.155 → 1.066 m · 윙 윗면 1.20 → 1.045 m · 세로로 높던 꼬리 면 → 차체색 U 테 안 오목한 검은 뒤판
//  · v41.3 공력 개편 (사용자 평가 다섯 가지): ① 크고 투박한 윙 → 얇고 넓은 카본 액티브 블레이드 ② 평범한 범퍼 · 그릴 → 차체를 잘라 낸 큰 흡입구 셋 ·
//    송곳니 날 · 넓은 카본 스플리터 ③ 장식 같은 옆 흡입구 → 깊은 주머니 + 펜더 · 뒷바퀴 뒤 배출구 ④ 터빈 휠 → 샴페인 금 Y 살 단조 휠
//    ⑤ 따로 놀던 디퓨저 · 배기 → 한 덩어리(배기 베젤이 뒤판 아래 끝에 걸쳐 앉고 디퓨저 가운데 통로 벽이 감쌈) · 더 가늘고 뾰족한 테일 램프
//    — 구멍은 로프트 삼각형을 윤곽대로 잘라 냄 (loft o.cut · cutTri) · 그 뒤 주머니 벽 · 바닥은 따로 지음
//  · 차체: 단면마다 오른쪽 반 윤곽을 조절점 10개(바닥 · 옆 · 가장 넓은 곳 · 어깨 · 능선 · 윗면)로 정하고 구심 캣멀롬으로 매끈하게 →
//    z 를 따라 로프트 · 앞 펜더 능선이 보닛보다 솟고 문 위 능선은 실내 가장자리(금 테)가 됨 · 바퀴 우물은 경계에 점을 맞춰 깎음
//    옆 스쿱(앞바퀴 뒤 → 금 테 물방울 흡입구)은 표면을 안으로 눌러 만들고 입술 · 흡입구 가장자리 높이에 둘레 점을 정확히 둠 (날카로운 주름)
//  · 도색: 차체색 판은 모두 body 키(정점 색 흰색) — 고른 공장 색 · 고급 도색 · 무늬를 그대로 받음 (05_models_vpaint.js VehPaint)
//  · 앞: 크롬 링 프로젝터 셋 · LED 점 Y자 주간등 · 순차 호박색 지시등 · 잘라 낸 깊은 흡입구 셋(카본 세로 날 · 라디에이터 · 육각 그물 · 차체색 송곳니 날) · 카본 스플리터(트윌 · 금 선 · 엔드플레이트) ·
//    루버 보닛 배출구 · NACA 덕트 · 금 가운데 선 · 앞 펜더 루버 · 카나드 · 에어 커튼 · 레이더 판 · 주차 센서 · 금 크레스트
//  · 뒤: 꼬리 끝 바로 밑 전폭 빨간 라이트 블레이드(검은 크롬 하우징 · 안쪽 빛 길 둘 · 가운데 금 크레스트) — 모서리에서 Y 자로 갈라짐(뒷면 · 옆) ·
//    차체색 U 테 안 오목한 검은 뒤판: 크롬 AURELION 글자 · 육각 그물 · 뒤판 아래 끝에 걸친 금 베젤 속 열변색 티타늄 이중 배기 · 번호판 자리 · 카메라 · 후진등 ·
//    헌치 끝 반사판 · 센서 · 바퀴 뒤 배출구(카본 가로 날) · 차체 밑을 따라 솟는 카본 디퓨저(통로 벽이 배기를 감쌈)와 F1 식 안개등
//  · 액티브 윙: 가는 금 스완넥 둘이 위에서 잡은 얇고 넓은 카본 블레이드(폭 1.86 m · 두께 2.2 cm · 위 끝 1.04 m) · 칼날 엔드플레이트 · 금 거니 · 셋째 브레이크등 — 페어링 속에서 기둥이 올라와
//    08_vehicle_eps.js 가 +0.2·L.wing 들어 올리고 기울여도 받침과 떨어져 보이지 않음 (피벗 = 기둥 뿌리)
//  · 뒷좌석 머리 받침이 얹힌 낮은 페어링 둘 · 그 사이 갑판을 파낸 엔진 칸(갑판 높이 유리 · 금 테) 속 V12(금 캠 커버 · 흡기 트럼펫 12 · 열변색 헤더)
//  · 실내(위에서 다 보임): 다이아몬드 퀼팅 코냑 가죽 버킷 시트 · 뒷좌석 · 도어 트림 · 대시(계기판 · 떠 있는 화면 · 터빈 송풍구) · 금 테 센터 콘솔 · D자 핸들(WHEEL.sedan)
//  · 바퀴: 12날 터빈 단조 휠 · 광택 립 · 센터 록 · 구멍 뚫린 카본 세라믹 디스크 · AURELION 금 캘리퍼 · 글자 새긴 타이어
//  · 거리 단계(LOD): 키마다 간략 모양 · fx 이름(hl0~4 · line0~5 · emb · tail · brake · amb · 윙 brake2) · efx(aurelion) · surf 는 레벨 파츠(05_models_vskin_evo.js)용
//  · 실제 자동차 회사의 이름 · 로고 · 모양은 쓰지 않는다
// ============================================================
(() => {
  const K = VehModels.kit, VS = K.vs, { VB, mtx, ball } = K;
  const { mono, grid, aurShape, aurAirfoil, aurProj, aurN, aurPatch, aurRim, aurFin, aurStrip } = VS;
  const V3 = THREE.Vector3;
  // ---------- 점 계산 ([x, y, z]) ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const _c = new THREE.Color();
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  // 삼각형: want(바깥 방향)에 맞게 감는 방향을 고름
  function tri(vb, a, b, c, col, want, na, nb, nc) {
    let n = cross(sub(b, a), sub(c, a)); const L = Math.hypot(n[0], n[1], n[2]); if (L < 1e-12) return; n = mul(n, 1 / L);
    if (want && dot(n, want) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; n = mul(n, -1); }
    put(vb, a, na || n, col); put(vb, b, nb || n, col); put(vb, c, nc || n, col);
  }
  const quad = (vb, a, b, c, d, col, want, na, nb, nc, nd) => { tri(vb, a, b, c, col, want, na, nb, nc); tri(vb, a, c, d, col, want, na, nc, nd); };
  // 점 목록을 잇는 매끈한 관 (r: 수 또는 [u, v] 납작 · o.up 단면 기준 · o.closed 고리)
  function sweep(vb, pts, r, col, seg = 6, o = {}) {
    const n = pts.length; if (n < 2) return;
    const cl = !!o.closed, R = [], [ru, rv] = Array.isArray(r) ? r : [r, r]; let u0 = null;
    for (let i = 0; i < n; i++) {
      const a = pts[cl ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[cl ? (i + 1) % n : Math.min(n - 1, i + 1)], t = nrm(sub(b, a));
      let u = o.up || u0 || (Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); u = nrm(sub(u, mul(t, dot(u, t)))); u0 = u; const v = cross(t, u), ring = [];
      for (let k = 0; k < seg; k++) { const q = k / seg * TAU, cu = Math.cos(q), sv = Math.sin(q); ring.push([add(pts[i], add(mul(u, cu * ru), mul(v, sv * rv))), nrm(add(mul(u, cu / ru), mul(v, sv / rv)))]); }
      R.push(ring);
    }
    const cc = typeof col === 'function' ? col : () => col;
    for (let i = 0; i < (cl ? n : n - 1); i++) { const A = R[i], Bq = R[(i + 1) % n]; for (let k = 0; k < seg; k++) { const k1 = (k + 1) % seg; quad(vb, A[k][0], Bq[k][0], Bq[k1][0], A[k1][0], cc(i, k), add(A[k][1], A[k1][1]), A[k][1], Bq[k][1], Bq[k1][1], A[k1][1]); } }
  }
  // 면 위 얇은 띠: pts [{p, n}] (n = 바깥 법선)
  function ribbon(vb, pts, w, col) {
    for (let i = 0; i < pts.length - 1; i++) {
      const A = pts[i], Bq = pts[i + 1], t = nrm(sub(Bq.p, A.p)), sa = mul(nrm(cross(t, A.n)), w / 2), sb = mul(nrm(cross(t, Bq.n)), w / 2);
      quad(vb, sub(A.p, sa), add(A.p, sa), add(Bq.p, sb), sub(Bq.p, sb), col, A.n, A.n, A.n, Bq.n, Bq.n);
    }
  }
  const frame = (a) => { const u = nrm(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); return [u, cross(a, u)]; };
  // 축 a 를 따라 놓인 고리 띠: rows [[반지름(또는 [rx, ry]), 축 높이], …] · out 'in' / 'out' / [방향] · U = [u, v] 단면 축
  function ringBand(vb, p, a, rows, col, seg, out, U) {
    const [u, v] = U || frame(a), P = rows.map(([r, h]) => { const [rx, ry] = Array.isArray(r) ? r : [r, r], o = []; for (let k = 0; k < seg; k++) { const q = k / seg * TAU; o.push(add(add(p, mul(a, h)), add(mul(u, Math.cos(q) * rx), mul(v, Math.sin(q) * ry)))); } return o; });
    const rad = (q) => { const d = sub(q, p); return sub(d, mul(a, dot(d, a))); };
    grid(P, null, true, (i, j) => [vb, typeof col === 'function' ? col(i, j) : col], Array.isArray(out) ? () => out : out === 'in' ? (q) => mul(rad(q), -1) : rad);
  }
  function discA(vb, p, a, r, col, seg = 16, U) { const [u, v] = U || frame(a), [rx, ry] = Array.isArray(r) ? r : [r, r]; for (let k = 0; k < seg; k++) { const q0 = k / seg * TAU, q1 = (k + 1) / seg * TAU; tri(vb, p, add(p, add(mul(u, Math.cos(q0) * rx), mul(v, Math.sin(q0) * ry))), add(p, add(mul(u, Math.cos(q1) * rx), mul(v, Math.sin(q1) * ry))), col, a); } }
  function stations(ctrl) {
    const h = (z) => { for (let i = 0; i < ctrl.length - 1; i++) if (z <= ctrl[i + 1][0]) return lerp(ctrl[i][1], ctrl[i + 1][1], (z - ctrl[i][0]) / (ctrl[i + 1][0] - ctrl[i][0])); return ctrl[ctrl.length - 1][1]; };
    const z1 = ctrl[ctrl.length - 1][0], out = []; for (let z = ctrl[0][0]; z < z1 - h(z) * 0.5; z += h(z)) out.push(z); out.push(z1); return out;
  }
  // 2D 경로 도구: 3차 베지어 표본 · 경로 길이 매개 · 둥근 사각형 · 닫힌 윤곽의 가운데에서 퍼지는 조각 매개
  const bez = (P0, P1, P2, P3, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; return [a * P0[0] + b * P1[0] + c * P2[0] + d * P3[0], a * P0[1] + b * P1[1] + c * P2[1] + d * P3[1]]; });
  const bezPath = (P0, segs, n = 8) => { let p = P0; const out = [P0]; for (const [a, b, c] of segs) { out.push(...bez(p, a, b, c, n).slice(1)); p = c; } return out; };
  const pl = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const f = (u) => { const s = clamp(u, 0, 1) * L[L.length - 1]; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]; }; f.len = L[L.length - 1]; return f; };
  const rrect = (x0, y0, x1, y1, r, n = 4) => { const o = []; for (const [cx, cy, a0] of [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]]) for (let k = 0; k <= n; k++) { const a = a0 + k / n * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  const polyUV = (poly, c) => { const f = pl([...poly, poly[0]]), C = c || poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]); return (u, v) => { const p = f(u); return [lerp(C[0], p[0], v), lerp(C[1], p[1], v)]; }; };
  const fz = (pts) => { const P = pts.slice().sort((a, b) => a[0] - b[0]); return (z) => { if (z <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (z <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (z - P[i - 1][0]) / ((P[i][0] - P[i - 1][0]) || 1)); return P[P.length - 1][1]; }; };
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const segD = (P, x, y) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t)); } return d; };
  const hull2 = (P) => { const q = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), L = [], U = []; for (const p of q) { while (L.length >= 2 && cr(L[L.length - 2], L[L.length - 1], p) <= 0) L.pop(); L.push(p); } for (const p of q.reverse()) { while (U.length >= 2 && cr(U[U.length - 2], U[U.length - 1], p) <= 0) U.pop(); U.push(p); } return L.slice(0, -1).concat(U.slice(0, -1)); };   // 볼록 껍질 (구멍 자르기용)
  const crossY = (P, z) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if ((a[0] - z) * (b[0] - z) <= 0 && a[0] !== b[0]) o.push(lerp(a[1], b[1], (z - a[0]) / (b[0] - a[0]))); } return o; };
  // 구심 캣멀롬 (2D): 조절점을 지나는 매끈한 곡선 — 양 끝은 거울 이웃(가운데선에서 기울기 0) · 조절점 m 은 표본 m·n 번째
  function crP(p0, p1, p2, p3, t) {
    const d = (a, b) => Math.max(1e-5, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1]))), t1 = d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), u = t1 + (t2 - t1) * t;
    const L = (a, b, ta, tb) => { const k = (u - ta) / (tb - ta); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const A1 = L(p0, p1, 0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3); return L(L(A1, A2, 0, t2), L(A2, A3, t1, t3), t1, t2);
  }
  function crCurve(C, n = 8) {
    const E = [[-C[1][0], C[1][1]], ...C, [-C[C.length - 2][0], C[C.length - 2][1]]], out = [];
    for (let i = 1; i < E.length - 2; i++) for (let k = 0; k < n; k++) out.push(crP(E[i - 1], E[i], E[i + 1], E[i + 2], k / n));
    out.push(C[C.length - 1].slice()); return out;
  }
  // 3D 점 목록을 매끈하게 (균일 캣멀롬 · 마디마다 n 등분)
  function cr3(P, n) {
    const out = [], g = (i) => P[clamp(i, 0, P.length - 1)];
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (-a[q] + c[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + d[q]) * t3))); }
    out.push(P[P.length - 1].slice()); return out;
  }

  // ---------- 획 글꼴 (AURELION · CORSA — 자체 디자인) ----------
  const GLYPH = { A: [[[0, 0], [0.35, 1], [0.7, 0]], [[0.17, 0.4], [0.53, 0.4]]], U: [[[0, 1], [0, 0.22], [0.14, 0], [0.56, 0], [0.7, 0.22], [0.7, 1]]],
    R: [[[0, 0], [0, 1], [0.52, 1], [0.7, 0.86], [0.7, 0.64], [0.52, 0.5], [0, 0.5]], [[0.34, 0.5], [0.7, 0]]], E: [[[0.7, 1], [0, 1], [0, 0], [0.7, 0]], [[0, 0.5], [0.52, 0.5]]],
    L: [[[0, 1], [0, 0], [0.66, 0]]], I: [[[0.1, 0], [0.1, 1]]], O: [[[0.16, 0], [0.54, 0], [0.7, 0.2], [0.7, 0.8], [0.54, 1], [0.16, 1], [0, 0.8], [0, 0.2], [0.16, 0]]],
    N: [[[0, 0], [0, 1], [0.7, 0], [0.7, 1]]], C: [[[0.7, 0.82], [0.54, 1], [0.16, 1], [0, 0.8], [0, 0.2], [0.16, 0], [0.54, 0], [0.7, 0.18]]],
    S: [[[0.7, 0.84], [0.54, 1], [0.14, 1], [0, 0.84], [0, 0.64], [0.14, 0.5], [0.56, 0.5], [0.7, 0.36], [0.7, 0.16], [0.56, 0], [0.14, 0], [0, 0.16]]] };
  const advW = (ch) => (ch === 'I' ? 0.22 : ch === ' ' ? 0.5 : 0.7);
  const textW = (str, h, gap) => { let w = 0; for (const ch of str) w += h * (advW(ch) + gap); return w - h * gap; };
  //  place(u, v) → 점 (u 글줄 방향 · v 높이) · nrmAt(u, v) → 바깥 법선 · wt 획 굵기 · dep > 0 이면 도드라진 글자
  function text(vb, str, h, place, nrmAt, col, wt, dep = 0, gap = 0.3) {
    let pen = 0;
    for (const ch of str) {
      for (const st of GLYPH[ch] || []) for (let i = 0; i < st.length - 1; i++) {
        const [ax, ay] = st[i], [bx, by] = st[i + 1], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ox = -dy / L * wt / 2, oy = dx / L * wt / 2, ex = dx / L * wt / 2, ey = dy / L * wt / 2;
        const P = [[ax * h - ex + ox, ay * h - ey + oy], [bx * h + ex + ox, by * h + ey + oy], [bx * h + ex - ox, by * h + ey - oy], [ax * h - ex - ox, ay * h - ey - oy]].map(([u, v]) => place(pen + u, v));
        const n = nrmAt(pen + (ax + bx) * h / 2, (ay + by) * h / 2);
        if (!dep) { quad(vb, P[0], P[1], P[2], P[3], col, n); continue; }
        const Q = P.map((p) => add(p, mul(n, dep))), c = mul(add(add(P[0], P[2]), add(Q[0], Q[2])), 0.25);
        quad(vb, Q[0], Q[1], Q[2], Q[3], col, n);
        for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4; quad(vb, P[k], P[k1], Q[k1], Q[k], col, sub(mul(add(add(P[k], P[k1]), add(Q[k], Q[k1])), 0.25), c)); }
      }
      pen += h * (advW(ch) + gap);
    }
  }

  // ============================================================
  // 스파이더 차체: 단면(오른쪽 반) = 조절점 10개 → 구심 캣멀롬 · 둘레 길이 매개 · dent(z, y) = 옆 스쿱 · 물방울 흡입구 눌림(+) · 아치 플레어(−)
  //  조절점 순서: 바닥 가운데 · 바닥 모서리 · 아래 굴림 · 아래 옆 · 가장 넓은 곳(4) · 어깨 · 능선(6) · 윗면 둘 · 윗면 가운데(9)
  // ============================================================
  const NS = 8, IW = 4 * NS, IC = 6 * NS;
  function makeSpy(T, wells, dent) {
    const z0 = -2.40, z1 = 2.535, memo = new Map();
    const ctrl = (z) => {
      const hw = T.hw(z), yb = T.yb(z), yT = T.yT(z), yC = T.yC(z), xC = Math.min(T.xC(z), hw - 0.06), r = Math.min(0.16, hw * 0.45, T.r ? T.r(z) : 1);
      const yW = Math.max(yb + 0.08, Math.min(T.yW(z), yC - 0.07)), xS = xC + (hw - xC) * 0.62, yS = Math.max(yW + 0.035, yC - T.ds(z)), yL = Math.max(yb + 0.03, Math.min(yb + 0.15, yW - 0.05));
      return [[0, yb], [hw - r, yb], [hw - r * 0.34, yb + r * 0.13], [hw - Math.min(0.009, r * 0.1), yL], [hw, yW], [xS, yS], [xC, yC], [xC * 0.72, yT + 0.52 * (yC - yT)], [xC * 0.4, yT + 0.16 * (yC - yT)], [0, yT]];
    };
    function prof(z) {
      const key = Math.round(z * 2e4); let R = memo.get(key); if (R) return R;
      const pts = crCurve(ctrl(z), NS), L = [0];
      for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      R = { pts, L, iW: IW, iC: IC, hw: pts[IW][0] }; if (memo.size > 6000) memo.clear(); memo.set(key, R); return R;
    }
    const at = (R, s) => { const S = clamp(s, 0, 1) * R.L[R.L.length - 1]; let a = 0, b = R.L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (R.L[m] < S) a = m; else b = m; } const k = (S - R.L[a]) / ((R.L[b] - R.L[a]) || 1); return [lerp(R.pts[a][0], R.pts[b][0], k), lerp(R.pts[a][1], R.pts[b][1], k)]; };
    const topB = (R, ax) => { const P = R.pts; if (ax >= R.hw) return P[R.iW][1]; for (let i = P.length - 1; i > R.iW; i--) { const a = P[i], b = P[i - 1]; if (ax >= a[0] && ax <= b[0]) return lerp(a[1], b[1], (ax - a[0]) / ((b[0] - a[0]) || 1)); } return P[R.iW][1]; };
    const lowB = (R, ax) => { const P = R.pts; for (let i = 0; i < R.iW; i++) { const a = P[i], b = P[i + 1]; if (ax >= a[0] && ax <= b[0]) return lerp(a[1], b[1], (ax - a[0]) / ((b[0] - a[0]) || 1)); } return P[R.iW][1]; };
    const B = { z0, z1, hw: T.hw, y0: T.yb, prof, S: { wheels: wells } };
    B.y1 = (z) => prof(z).pts[IC][1];
    B.sec = (z) => { const yb = T.yb(z), yt = Math.max(B.y1(z), T.yT(z)), yc = (yb + yt) / 2; return { hw: T.hw(z), yc, hu: yt - yc, hl: yc - yb }; };
    B.ring = (z, t) => { const u = ((((t + Math.PI / 2) / TAU) % 1) + 1) % 1, R = prof(z), right = u <= 0.5, p = at(R, right ? u * 2 : (1 - u) * 2), x = p[0] > 0.45 ? p[0] - dent(z, p[1]) : p[0]; return [right ? x : -x, p[1]]; };
    B.topR = (z, x) => topB(prof(z), Math.abs(x));
    B.sideX = (z, y) => {
      const R = prof(z), P = R.pts; let x = R.hw;
      if (y >= P[R.iW][1]) { x = P[R.iC][0]; for (let i = R.iW; i < R.iC; i++) { const a = P[i], b = P[i + 1]; if ((y - a[1]) * (y - b[1]) <= 0 && a[1] !== b[1]) { x = lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); break; } } }
      else { x = 0; for (let i = R.iW; i > 0; i--) { const a = P[i], b = P[i - 1]; if ((y - a[1]) * (y - b[1]) <= 0 && a[1] !== b[1]) { x = lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])); break; } } }
      return x > 0.45 ? x - dent(z, y) : x;
    };
    B.inside = (x, y, z) => { if (z <= z0 || z >= z1) return false; const R = prof(z), ax = Math.abs(x); if (ax >= R.hw) return false; return y > lowB(R, ax) && y < topB(R, ax); };
    return B;
  }
  // 둘레 매개 (모든 단면 같은 점 수): 바닥 · 아래 모서리 · 윗면은 조절점 마디마다 고정 개수(둘레 길이로 고르게),
  //  옆 띠(P3 → 능선 P6)는 높이로 나눔 — 바퀴 아치 꼭대기 A1(z) · 스쿱 입술 A2(z)(바로 밑 d 한 줄) 에 점 줄이 정확히 놓임
  //  → 단면이 바뀌어도 같은 번호 점이 같은 선을 따라가 면이 비틀리지 않고, 아치 테 · 스쿱 입술이 깨끗한 한 줄
  function makeTs(B, cfg, A1, A2) {
    const { bot, n1, n2, d, n3, top } = cfg, M = bot.reduce((a, b) => a + b, 0) + n1 + n2 + (d ? 1 : 0) + n3 + top.reduce((a, b) => a + b, 0), N = M * 2;
    return (z) => {
      const R = B.prof(z), P = R.pts, L = R.L, Lt = L[L.length - 1], us = [], i3 = 3 * NS;
      const sAtY = (y) => { for (let i = i3; i < IC; i++) { const a = P[i][1], b = P[i + 1][1]; if ((y - a) * (y - b) <= 0 && a !== b) return lerp(L[i], L[i + 1], (y - a) / (b - a)); } return y < P[i3][1] ? L[i3] : L[IC]; };
      const run = (sa, sb, c) => { for (let i = 0; i < c; i++) us.push(lerp(sa, sb, i / c) / Lt / 2); };
      bot.forEach((c, k) => run(L[k * NS], L[(k + 1) * NS], c));
      const yL = P[i3][1], yC = P[IC][1], a1 = clamp(A1(z), yL + 0.01, yC - 0.05), a2 = clamp(A2(z), a1 + 0.03, yC - 0.015);
      const s1 = sAtY(a1), s2 = sAtY(a2), sd = d ? sAtY(a2 - d) : s2;
      run(L[i3], s1, n1); run(s1, sd, n2); if (d) run(sd, s2, 1); run(s2, L[IC], n3);
      top.forEach((c, k) => run(L[IC + k * NS], L[IC + (k + 1) * NS], c));
      us.push(0.5);
      const T = []; for (let j = 0; j < N; j++) { const u = j <= M ? us[j] : 1 - us[N - j]; T.push(-Math.PI / 2 + u * TAU); }
      return T;
    };
  }
  // 차체 로프트: 단면 zs · 둘레 매개 ts(z) · 바퀴 우물(아치 원 top(z) 아래 옆 점은 안쪽 inX 로 — 아치 테 줄은 makeTs 가 원 위에 둠 · 우물 벽은 dark)
  //  hole(실내 자리 비움 — 경계 점은 테 위로) · 면 법선은 60° 넘게 꺾인 면을 빼고 평균 · 삼각형 하나라도 우물 점이면 dark 키(검정) · 나머지는 paint(흰색)
  //  o.noRear: 뒤 끝 마개 없음(꼬리 U 테 · 오목한 뒤판은 따로) · o.darkF(p): 세 점이 모두 참인 삼각형은 dark 키 (꼬리 오목부 바닥)
  function loft(B, paint, dark, zs, ts, hole, o = {}) {
    const P = [], W = [], F = [], SN = [];
    for (const z of zs) {
      const T = ts(z), row = [], wr = [];
      for (const t of T) {
        let [x, y] = B.ring(z, t), well = 0;
        for (const Wl of B.S.wheels) if (Math.abs(x) > Wl.inX - 0.02 && Math.abs(z - Wl.z) < Wl.R && y < Wl.top(z) - 1e-4) { x = Math.sign(x) * Wl.inX; well = 1; }
        row.push([x, y, z]); wr.push(well);
      }
      P.push(row); W.push(wr); F.push(row.map((p) => !!hole && hole.in(p[0], p[1], p[2]))); SN.push(T.map(() => false));
    }
    if (hole) for (let i = 1; i < P.length - 1; i++) if (F[i - 1].some(Boolean) && F[i + 1].some(Boolean)) {
      const nv = P[i].length, z = P[i][0][2], hx = hole.hx(z);
      for (let j = 0; j < nv; j++) if (F[i][j]) { const x = (j / nv < 0.5 ? 1 : -1) * hx; P[i][j] = [x, B.topR(z, x), z]; SN[i][j] = true; }
    }
    const nu = P.length, nv = P[0].length, out = (p) => [p[0], p[1] - B.sec(p[2]).yc, 0], TR = [], NA = P.map((row) => row.map(() => []));
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv; j++) {
      const j1 = (j + 1) % nv; if (hole && F[i][j] && F[i + 1][j] && F[i][j1] && F[i + 1][j1]) continue;
      const anti = SN[i][j1] && SN[i + 1][j] && !(SN[i][j] && SN[i + 1][j1]);
      for (const Tq of anti ? [[[i, j], [i + 1, j], [i, j1]], [[i, j1], [i + 1, j], [i + 1, j1]]] : [[[i, j], [i + 1, j], [i + 1, j1]], [[i, j], [i + 1, j1], [i, j1]]]) {
        const [pa, pb, pc] = Tq.map(([r, q]) => P[r][q]), fn = cross(sub(pb, pa), sub(pc, pa)); if (Math.hypot(fn[0], fn[1], fn[2]) < 1e-12) continue; TR.push([Tq, fn]);
      }
    }
    let sg = 0; for (const [Tq, fn] of TR) { const [r, q] = Tq[0]; sg += Math.sign(dot(fn, out(P[r][q]))); }
    const fl = sg < 0 ? -1 : 1;
    for (const t of TR) { t[1] = mul(t[1], fl); t[2] = nrm(t[1]); for (const [r, q] of t[0]) NA[r][q].push(t); }
    const vn = (r, q, u) => { let n = [0, 0, 0]; for (const t of NA[r][q]) if (dot(t[2], u) > 0.5) n = add(n, t[1]); return Math.hypot(n[0], n[1], n[2]) < 1e-12 ? u : nrm(n); };
    //  o.cut: 흡입구 · 배출구 구멍 — 삼각형을 윤곽(볼록 다각형)으로 정확히 잘라 냄 (뒤에 주머니 벽 · 뒷판을 따로 지음)
    const emit = (vb, V, u, col) => { for (const T of o.cut ? cutTri(V, u, o.cut) : [V]) for (let k = 1; k < T.length - 1; k++) for (const w of [T[0], T[k], T[k + 1]]) put(vb, w.p, w.n, col); };
    for (const [Tq, , u] of TR) {
      let [a, b, c] = Tq; if (fl < 0) [b, c] = [c, b]; const dk = [a, b, c].some(([r, q]) => W[r][q] > 0.3) || (!!o.darkF && [a, b, c].every(([r, q]) => o.darkF(P[r][q])));
      emit(dk ? dark : paint, [a, b, c].map(([r, q]) => ({ p: P[r][q], n: vn(r, q, u) })), u, dk ? 0x0b0b0c : 0xffffff);
    }
    // 앞뒤 끝 마개 (평평한 부채꼴)
    for (const [i, dz] of o.noRear ? [[P.length - 1, 1]] : [[P.length - 1, 1], [0, -1]]) {
      const ring = P[i], z = ring[0][2], ctr = [0, B.sec(z).yc, z], nr = [0, 0, dz];
      for (let j = 0; j < ring.length; j++) { let a = ring[j], b = ring[(j + 1) % ring.length]; if (dot(cross(sub(a, ctr), sub(b, ctr)), nr) < 0) [a, b] = [b, a]; emit(paint, [ctr, a, b].map((p) => ({ p, n: nr })), nr, 0xffffff); }
    }
    return P;
  }
  //  볼록 다각형 구멍 빼기: 삼각형(다각형) V − 윤곽 C.poly (C.side 0 = 앞(x, y 좌표 · 앞을 보는 면만) · ±1 = 옆(z, y · 그쪽 옆을 보는 면만))
  //  윤곽 변마다 바깥쪽 조각을 남기고 안쪽으로 계속 잘라 들어감 (서덜랜드–호지먼) → 구멍 가장자리가 윤곽과 정확히 일치
  function cutTri(V, u, cuts) {
    let pcs = [V];
    for (const C of cuts) {
      if (C.side ? u[0] * C.side < 0.3 : u[2] < 0.2) continue;
      if (C.zMin !== undefined && (V[0].p[2] + V[1].p[2] + V[2].p[2]) / 3 < C.zMin) continue;
      const uv = C.side ? (p) => [p[2], p[1]] : (p) => [p[0], p[1]], P = C.poly, n = P.length, nx = [];
      if (!C.bb) { C.bb = [Math.min(...P.map((q) => q[0])), Math.max(...P.map((q) => q[0])), Math.min(...P.map((q) => q[1])), Math.max(...P.map((q) => q[1]))]; let A = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; } C.sg = A > 0 ? 1 : -1; }
      for (const pc of pcs) {
        const Q = pc.map((w) => uv(w.p)); if (Math.max(...Q.map((q) => q[0])) <= C.bb[0] || Math.min(...Q.map((q) => q[0])) >= C.bb[1] || Math.max(...Q.map((q) => q[1])) <= C.bb[2] || Math.min(...Q.map((q) => q[1])) >= C.bb[3]) { nx.push(pc); continue; }
        let rest = pc;
        for (let k = 0; k < n && rest.length >= 3; k++) {
          const a = P[k], b = P[(k + 1) % n], sd = (w) => { const q = uv(w.p); return C.sg * ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])); };
          const half = (R, keep) => { const o = []; for (let i = 0; i < R.length; i++) { const A = R[i], Bq = R[(i + 1) % R.length], da = keep * sd(A), db = keep * sd(Bq); if (da >= 0) o.push(A); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); o.push({ p: lp3(A.p, Bq.p, t), n: nrm(lp3(A.n, Bq.n, t)) }); } } return o; };
          const out = half(rest, -1); if (out.length >= 3) nx.push(out); rest = half(rest, 1);
        }
      }
      pcs = nx;
    }
    return pcs;
  }

  // ============================================================
  // 바퀴: 글자 새긴 타이어 + 구멍 뚫린 카본 세라믹 디스크 · 샴페인 금 Y 살 단조 휠 (광택 립 · 센터 록 · v41.3) — 반지름 0.33 · 폭 0.28
  // ============================================================
  const ringX = (x, r, N) => { const o = []; for (let k = 0; k < N; k++) { const a = k / N * TAU; o.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return o; };
  const lathe = (vb, rows, N, col, out) => grid(rows.map(([x, r]) => ringX(x, r, N)), null, true, (i, j) => [vb, typeof col === 'function' ? col(i, j) : col], out);
  function tyreGeo(WR) {
    const vb = new VB(), N = 20;
    const S = [[0.117, 0.25], [0.134, 0.266], [0.138, 0.3], [0.118, 0.325], [0.094, 0.33]];
    const prof = [...S, [0.072, WR], [-0.072, WR], ...S.slice().reverse().map(([x, r]) => [-x, r])];
    const C = [0x101011, 0x1d1d1f, 0x1f1f21, 0x18181a, 0x141415, 0x111112, 0x141415, 0x111112, 0x141415, 0x18181a, 0x1f1f21, 0x1d1d1f];
    lathe(vb, prof, N, (i) => C[i], (p) => [0, p[1], p[2]]);
    // 옆벽 글자 (AURELION CORSA · 반대편에 한 번 더)
    for (const sd of [1, -1]) for (const a0 of [0.55]) {
      const r0 = 0.272, h = 0.019, str = 'AURELION', W = textW(str, h, 0.32), aS = a0 + sd * W / r0 / 2;
      const place = (u, v) => { const rr = r0 + v, a = aS - sd * u / rr; return [sd * 0.1397, Math.cos(a) * rr, Math.sin(a) * rr]; };
      text(vb, str, h, place, () => [sd, 0, 0], 0x6a6d72, 0.0032, 0, 0.32);
    }
    // 카본 세라믹 디스크 (휠 날 사이로 보임): 마찰면에 구멍 무늬 · 가운데 햇
    for (const sd of [1, -1]) {
      grid([0.07, 0.12, 0.226].map((r) => ringX(sd * 0.072, r, 20)), null, true, (i, j) => [vb, i === 0 ? (j % 4 === 0 ? 0x0e0f10 : 0x1a1b1e) : (j + i) % 2 ? 0x111214 : 0x1a1c1f], () => [sd, 0, 0]);
    }
    const g = vb.build();
    const lt = new VB(), ct = new THREE.CylinderGeometry(WR, WR, 0.28, 12, 1, true); ct.rotateZ(Math.PI / 2); lt.add(ct, null, 0x1a1a1c);
    for (const s of [1, -1]) { const d = new THREE.CircleGeometry(WR * 0.97, 12); d.rotateY(s * Math.PI / 2); lt.add(d, mtx(s * 0.138, 0, 0), 0x1a1a1c); const r = new THREE.CircleGeometry(0.25, 10); r.rotateY(s * Math.PI / 2); lt.add(r, mtx(s * 0.141, 0, 0), 0x9aa0a6); }
    g.userData.lo = lt.build();
    return g;
  }
  //  단조 휠 (v41.3 — 「럭셔리카 휠」 → 고성능 단조): 오목한 접시처럼 허브에서 깊이 앉은 살이 테로 솟음 · 살 면(face)과 옆벽(side)을 따로 칠함 ·
  //  o.Y = Y 살 묶음 수(줄기 → 두 갈래) · o.twin = 쌍살 묶음 수 (허브에서 붙어 나와 테로 벌어짐) · 광택 립 · 어두운 홈 · 센터 록 너트 · o.bolts 티타늄 볼트 고리
  function forgedRim(o) {
    const vb = new VB(), N = 20, X = (sd) => [sd, 0, 0], xc = (r) => lerp(0.086, 0.127, Math.pow(clamp((r - 0.064) / 0.172, 0, 1), 0.6)), dp = 0.013;
    lathe(vb, [[0.124, 0.232], [-0.124, 0.232]], N, 0x141518, (p) => [0, -p[1], -p[2]]);
    //  살 하나: 중심선 [r, a] 목록 · 반폭 w[] → 면 + 옆벽 둘 (옆벽은 뒤로 dp)
    const spoke = (sd, L, W) => {
      const P = L.map(([r, a], i) => { const R = [0, Math.cos(a), Math.sin(a)], T = [0, -Math.sin(a), Math.cos(a)], C = add(mul(X(sd), xc(r)), mul(R, r)); return [add(C, mul(T, W[i])), sub(C, mul(T, W[i]))]; }), bk = mul(X(sd), -dp);
      for (let i = 0; i < P.length - 1; i++) { const [a0, b0] = P[i], [a1, b1] = P[i + 1], fw = nrm(add(X(sd), mul(nrm(sub(add(a1, b1), add(a0, b0))), -0.35 * sd))), sw = nrm(sub(a0, b0));
        quad(vb, a0, a1, b1, b0, o.face, fw); quad(vb, a0, a1, add(a1, bk), add(a0, bk), o.side, sw); quad(vb, b0, b1, add(b1, bk), add(b0, bk), o.side, mul(sw, -1)); }
    };
    for (const sd of [1, -1]) {
      lathe(vb, [[sd * 0.116, 0.249], [sd * 0.134, 0.2555], [sd * 0.126, 0.2375]], N, (i) => [o.lip, o.lip][i], (p) => [sd, p[1] * 0.3, p[2] * 0.3]);
      { const g = new THREE.CircleGeometry(0.232, N); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(sd * 0.03, 0, 0), 0x0b0b0c); }
      if (o.Y) for (let k = 0; k < o.Y; k++) { const a0 = k / o.Y * TAU, rs = 0.128;
        spoke(sd, [[0.064, a0], [0.1, a0], [rs, a0]], [0.016, 0.014, 0.0135]);
        for (const g of [1, -1]) spoke(sd, [[rs - 0.012, a0 + g * 0.012], [0.18, a0 + g * 0.13], [0.237, a0 + g * 0.245]], [0.0085, 0.0075, 0.0078]); }
      if (o.twin) for (let k = 0; k < o.twin; k++) { const a0 = (k + 0.5) / o.twin * TAU;
        for (const g of [1, -1]) spoke(sd, [[0.064, a0 + g * 0.07], [0.12, a0 + g * 0.055], [0.18, a0 + g * 0.06], [0.237, a0 + g * 0.068]], [0.0062, 0.0056, 0.0054, 0.0058]); }
      { const g = new THREE.CylinderGeometry(0.068, 0.074, 0.03, 12); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.094, 0, 0), o.hub); }
      { const g = new THREE.CylinderGeometry(0.04, 0.042, 0.02, 10); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.113, 0, 0), o.nut); }
      { const g = new THREE.CylinderGeometry(0.018, 0.02, 0.008, 8); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.125, 0, 0), o.cap); }
      if (o.bolts) for (let k = 0; k < o.bolts; k++) { const a = (k + 0.5) / o.bolts * TAU, g = new THREE.CylinderGeometry(0.0055, 0.0055, 0.008, 6); g.rotateZ(Math.PI / 2); vb.add(g, mtx(sd * 0.111, Math.cos(a) * 0.056, Math.sin(a) * 0.056), 0xb7bdc4); }
    }
    const g = vb.build(); g.userData.lo = 0; return g;
  }
  //  기본(L0): 샴페인 금 Y 살 6 (12 갈래) · 밝은 금 립 · 어두운 금 옆벽 · 티타늄 센터 록
  function rimGeo(GOLD) { return forgedRim({ Y: 6, face: GOLD, side: 0x7d693f, lip: 0xeee0b6, hub: 0x8a7448, nut: 0xc7ccd2, cap: GOLD }); }

  // ============================================================
  // 짓기
  // ============================================================
  function build(sk) {
    const GOLD = sk.gold || 0xd8c08a, GOLDD = 0x9a8250, CHR = 0xe2e5e9, BCH = 0x15161a, CB = 0x1b1c1f, CB2 = 0x26282c, DK = 0x0a0b0d, WH = 0xffffff;
    const MA = 0x040405, MB = 0x202226;                                              // 육각 그물 두 색
    const HLC = 0xf2f6ff, DRL = 0xeef8ff, AMB = 0xffab1f, EMB = 0xffe2a8, RED = 0xff2a3a, LN = 0xffdca0;
    const COG = 0x76482a, COG2 = 0x5e391e, COG3 = 0x3a2211, COGD = 0x2e1a0c, ALC = 0x1c1d20, CARP = 0x151618;
    const TIc = (k) => [0xd6b37a, 0xb68cc8, 0x5a6ee0, 0x7656c4, 0xc49a62][((k % 5) + 5) % 5];   // 열변색 티타늄
    const body = new VB(), matte = new VB(), gloss = new VB(), chrome = new VB(), metal = new VB(), coat = new VB(), sglass = new VB();
    const lo = { body: new VB(), matte: new VB(), gloss: new VB(), coat: new VB(), sglass: new VB(), chrome: new VB() };
    const fx = { hl0: new VB(), hl1: new VB(), hl2: new VB(), hl3: new VB(), hl4: new VB(), emb: new VB(), tail: new VB(), brake: new VB(), amb: new VB() };
    for (let i = 0; i < 6; i++) fx['line' + i] = new VB();
    for (const k of ['emb', 'amb', 'line0', 'line1', 'line2', 'line3', 'line4', 'line5']) fx[k].lo = false;   // 거리 단계: 작은 빛 장식은 멀리서 숨김 (그리기 수 −8) · 램프 · 테일 · 브레이크는 그대로

    // ----- 차체 형상 표 (콘셉트 옆 · 위 · 앞 · 뒤 윤곽 — 게임 미터 · 앞 = +z) -----
    //  뒤(z < −1.3)는 v41.x 후면 개편: 갑판이 실내 뒤 0.97 m → 꼬리 끝 0.853 m 로 낮게 흘러내림 · 오버행 6 cm 짧게(꼬리 z −2.40) ·
    //  헌치는 넓고 낮게(가장 넓은 높이 0.60 m) 꼬리 모서리를 감쌈 · 꼬리 바닥 0.40 m (그 아래는 디퓨저) · 바닥 모서리 굴림을 줄여 오목한 뒤판 자리를 넓힘
    const T = {
      hw: mono([[-2.40, 0.80], [-2.398, 0.858], [-2.393, 0.897], [-2.383, 0.93], [-2.36, 0.958], [-2.32, 0.976], [-2.25, 0.992], [-2.12, 1.012], [-1.966, 1.026], [-1.70, 1.038], [-1.33, 1.04], [-1.10, 1.03], [-0.966, 1.011], [-0.70, 0.995], [-0.40, 0.99], [0.30, 0.99], [0.566, 1.006], [0.90, 1.028], [1.33, 1.035], [1.70, 1.035], [1.879, 1.019], [2.116, 0.993], [2.30, 0.95], [2.4119, 0.8016], [2.4825, 0.5875], [2.519, 0.317], [2.535, 0.12]]),
      yb: mono([[-2.40, 0.40], [-2.28, 0.40], [-2.2, 0.392], [-2.12, 0.36], [-2.05, 0.28], [-1.98, 0.19], [-1.92, 0.165], [1.9, 0.165], [2.30, 0.155], [2.43, 0.155], [2.48, 0.175], [2.51, 0.205], [2.535, 0.26]]),
      yT: mono([[-2.40, 0.853], [-2.39, 0.851], [-2.36, 0.854], [-2.25, 0.866], [-2.1, 0.884], [-1.9, 0.91], [-1.7, 0.935], [-1.5, 0.957], [-1.3, 0.97], [-0.4, 0.945], [0.4, 0.94], [0.84, 0.93], [0.93, 0.84], [0.975, 0.80], [1.06, 0.775], [1.46, 0.745], [1.65, 0.71], [2.13, 0.59], [2.30, 0.545], [2.40, 0.515], [2.45, 0.50], [2.48, 0.475], [2.51, 0.445], [2.525, 0.42], [2.535, 0.39]]),
      yC: mono([[-2.40, 0.852], [-2.39, 0.851], [-2.36, 0.854], [-2.25, 0.866], [-2.1, 0.885], [-1.9, 0.912], [-1.7, 0.937], [-1.5, 0.958], [-1.30, 0.97], [-0.40, 0.945], [0.40, 0.94], [0.80, 0.932], [0.88, 0.905], [0.95, 0.874], [1.29, 0.805], [1.62, 0.737], [2.124, 0.615], [2.30, 0.565], [2.40, 0.53], [2.45, 0.505], [2.48, 0.478], [2.51, 0.446], [2.525, 0.42], [2.535, 0.39]]),
      xC: mono([[-2.40, 0.70], [-2.39, 0.765], [-2.36, 0.805], [-2.2, 0.835], [-1.6, 0.845], [-1.30, 0.845], [-0.60, 0.865], [0.20, 0.855], [0.80, 0.83], [0.93, 0.815], [1.05, 0.785], [2.10, 0.78], [2.25, 0.74], [2.35, 0.68], [2.42, 0.58], [2.47, 0.45], [2.51, 0.28], [2.535, 0.1]]),
      ds: mono([[-2.40, 0.03], [-2.0, 0.045], [-1.4, 0.05], [-0.5, 0.075], [0.8, 0.08], [1.0, 0.085], [2.1, 0.08], [2.4, 0.05], [2.535, 0.03]]),
      yW: mono([[-2.40, 0.60], [-2.2, 0.615], [-1.8, 0.63], [-1.3, 0.62], [-0.5, 0.58], [0.6, 0.58], [1.3, 0.60], [2.0, 0.56], [2.3, 0.48], [2.45, 0.38], [2.535, 0.33]]),
      r: mono([[-2.40, 0.095], [-2.25, 0.11], [-2.0, 0.16]]),
    };
    // 꼬리: 오목한 검은 뒤판(ZFa 평면 · |x| < XO · y < YO) 을 차체색 U 테(꼬리 끝 z0 = −2.40)가 감쌈 — 윗변은 라이트 블레이드가 얹힌 날카로운 꼬리 끝
    const ZFa = -2.32, XO = 0.655, YO = 0.776, RC = 0.035;
    // 바퀴 · 아치 (우물 벽 x 0.6 · 아치 입술 0.11 에 1.2 cm 플레어)
    const WX = 0.80, WR = 0.33, ZF = 1.33, ZR = -1.33;
    const arF = { z: ZF, y: WR, R: 0.405, inX: 0.6, lip: 0.11 }, arR = { z: ZR, y: WR, R: 0.41, inX: 0.6, lip: 0.11 };
    const wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    // 옆 스쿱(앞바퀴 뒤 → 물방울 흡입구로 깊어짐 · 위 가장자리는 날카로운 입술) · 물방울 흡입구 (콘셉트 SCOOP · INT 그대로)
    const SC_T = fz(bez([0.92, 0.66], [0.45, 0.64], [0.0, 0.69], [-0.30, 0.87], 30)), SC_B = fz(bez([-0.885, 0.48], [-0.50, 0.38], [0.30, 0.31], [0.92, 0.30], 30));
    const INTP = bezPath([-0.30, 0.87], [[[-0.52, 0.88], [-0.76, 0.81], [-0.90, 0.675]], [[-0.945, 0.61], [-0.94, 0.525], [-0.885, 0.48]], [[-0.72, 0.52], [-0.48, 0.63], [-0.36, 0.77]], [[-0.32, 0.81], [-0.30, 0.845], [-0.30, 0.87]]], 10);
    const INTO = INTP.slice(0, 21), INLO = INTP.slice(20), SC_R = fz(INLO);
    const GQ = (u, v) => [lerp(lerp(1.03, 0.895, v), lerp(0.915, 0.845, v), u), lerp(0.715, lerp(0.43, 0.44, v), u)];   // 앞 펜더 아가미 (u 길이 · v 폭 → z, y)         // 바깥(위 · 뒤) 가장자리 · 아래(스쿱 쪽) 가장자리
    // 앞 흡입구 윤곽 (v41.3 · 정면 x, y — 오른쪽): 바깥 큰 사다리꼴 SIp (위 바깥 모서리가 헤드램프 아래로 뾰족) · 가운데 낮은 입 CIp — 정밀 로프트가 이 윤곽대로 구멍을 냄 (뒤에 주머니)
    const SIp = [[0.40, 0.452], [0.83, 0.476], [0.905, 0.40], [0.872, 0.214], [0.37, 0.198]];
    const CIp = [[-0.245, 0.414], [0.245, 0.414], [0.305, 0.382], [0.33, 0.196], [0.26, 0.172], [-0.26, 0.172], [-0.33, 0.196], [-0.305, 0.382]];
    const INTH = hull2(INTP.slice(0, -1)), GQP = [GQ(0, 0), GQ(1, 0), GQ(1, 1), GQ(0, 1)], RVP = [[-1.975, 0.46], [-2.03, 0.715], [-2.225, 0.728], [-2.18, 0.47]];
    const CUTS = [{ poly: CIp, side: 0, zMin: 2.0 }, { poly: SIp, side: 0, zMin: 2.0 }, { poly: SIp.map(([x, y]) => [-x, y]), side: 0, zMin: 2.0 }, ...[INTH, GQP, RVP].flatMap((poly) => [1, -1].map((side) => ({ poly, side })))];
    //  스쿱 깊이: 앞바퀴 뒤에서 0 → 흡입구 앞 최대 · 아래는 완만히 · 입술(SC_T) 바로 밑 1.2 cm 에서 꺾임 (makeTs 가 그 두 줄에 점을 둠)
    const DSC = (z) => 0.040 * sstep(0.93, 0.5, z) + 0.016 * sstep(0, -0.6, z);
    const scoopD = (z, y) => {
      if (z > 0.93 || z < -0.885) return 0;
      const top = z >= -0.30 ? SC_T(z) : SC_R(z), bot = SC_B(z), h = top - bot; if (y <= bot || y >= top || h <= 0) return 0;
      return DSC(z) * sstep(0, 0.1, h) * sstep(0, 0.55 * h, y - bot) * (z >= -0.30 ? sstep(0, 0.012, top - y) : sstep(0, 0.012, segD(INTO, z, y)));
    };
    //  물방울 흡입구 (v41.3 — 「장식 같은 흡입구」 → 차체를 잘라 낸 깊은 주머니): 로프트 표면은 스쿱 깊이 그대로 이어지다 위 가장자리에서 1.2 cm 만에 꺾이고(intS) 윤곽대로 잘려 나감 ·
    //  주머니 바닥(intD) = 아래 가장자리(스쿱과 이어짐)에서 스쿱 깊이 → 위 · 뒤로 깊어져 뒤 끝 11.8 cm (실내 벽 x 0.84 보다 바깥)
    const dsc = (z) => DSC(z) * sstep(0, 0.1, SC_R(z) - SC_B(z));
    const intS = (z, y) => (z > -0.29 || z < -0.95 || y < 0.47 || y > 0.89 || !inPoly(INTP, z, y) ? 0 : dsc(z) * sstep(0, 0.012, segD(INTO, z, y)));
    const intD = (z, y) => { const ds = dsc(z), dm = lerp(0.07, 0.118, sstep(-0.35, -0.86, z)); return ds + (dm - ds) * sstep(0, 0.06, segD(INLO, z, y)); };
    //  아치 테: 가장자리에서 1.2 cm 부풀어 11 cm 에 걸쳐 잦아듦
    const flare = (z, y) => { let f = 0; for (const Wl of [arF, arR]) { const d = Math.hypot(z - Wl.z, y - Wl.y); if (d >= Wl.R - 0.002 && d < Wl.R + Wl.lip) f = Math.max(f, 0.012 * (1 - sstep(0, Wl.lip, d - Wl.R)) * sstep(Wl.y - 0.16, Wl.y - 0.04, y)); } return f; };
    const dent = (z, y) => (z > 0.95 || z < -0.96 || y < 0.28 || y > 0.9 ? 0 : Math.max(scoopD(z, y), intS(z, y))) - flare(z, y);
    for (const Wl of [arF, arR]) Wl.top = (z) => { const dz = z - Wl.z; return Math.abs(dz) < Wl.R ? Wl.y + Math.sqrt(Wl.R * Wl.R - dz * dz) : -1; };
    const B = makeSpy(T, [arF, arR], dent), z0 = B.z0;
    // 실내 자리 (위에서 본 COCK 윤곽): 반폭 hx(z) · 뒤 끝 둥근 모서리
    const CKW = mono([[-1.30, 0.82], [-0.60, 0.845], [0.20, 0.835], [0.93, 0.80]]);
    const hx = (z) => (z < -1.30 ? 0.55 + 0.27 * Math.sqrt(Math.max(0, 1 - ((z + 1.30) / 0.2) ** 2)) : CKW(z));
    const CZ0 = -1.50, CZ1 = 0.93, ckIn = (x, y, z) => z > CZ0 && z < CZ1 && y > 0.6 && Math.abs(x) < hx(z), holeLo = { in: ckIn, hx };
    // 엔진 칸: 페어링 사이 갑판을 실제로 파낸 오목한 칸(GZ0 → GZ1 · 반폭 GL) — 유리는 갑판 높이에 거의 맞붙음 (예전처럼 갑판 위로 솟은 검은 상자 없음)
    const GZ0 = -1.58, GZ1 = -2.06, GL = (z) => lerp(0.205, 0.27, clamp((GZ0 - z) / (GZ0 - GZ1), 0, 1));
    const hole = { in: (x, y, z) => ckIn(x, y, z) || (z < GZ0 && z > GZ1 && y > 0.7 && Math.abs(x) < GL(z)), hx: (z) => (z > CZ0 - 0.03 ? hx(z) : GL(z)) };
    { const in0 = B.inside; B.inside = (x, y, z) => in0(x, y, z) && !(z < ZFa && Math.abs(x) < XO && y < YO); }   // 투영(RR)이 오목한 뒤판 자리를 지나 ZFa 평면에 닿게
    const rimY = (z) => B.topR(z, hx(z));
    // 표면 위 점 + 바깥 법선
    const side = (z, y, d = 0.004) => B.sideX(z, y) + d;
    const sideP = (s, z, y, off = 0) => { const e = 0.005, x = B.sideX(z, y), gy = (B.sideX(z, y + e) - B.sideX(z, y - e)) / (2 * e), za = Math.max(z0 + 1e-4, z - e), zb = z + e, gz = (B.sideX(zb, y) - B.sideX(za, y)) / (zb - za), n = nrm([1, -gy, -gz]); return { p: [s * (x + n[0] * off), y + n[1] * off, z + n[2] * off], n: [s * n[0], n[1], n[2]] }; };
    const topP = (z, x, off = 0) => { const e = 0.005, y = B.topR(z, x), gx = (B.topR(z, x + e) - B.topR(z, x - e)) / (2 * e), gz = (B.topR(z + e, x) - B.topR(z - e, x)) / (2 * e), n = nrm([-gx, 1, -gz]); return { p: [x + n[0] * off, y + n[1] * off, z + n[2] * off], n }; };
    const SD = (s) => Object.assign((Z, Y) => [s * B.sideX(Z, Y), Y, Z], { ax: [s, 0, 0], ey: [0, 1, 0] });
    // 투영면: 정면 FR · 앞 위 45° HL(헤드램프) · 윗면 TP · 뒷면 RR
    const FR = aurProj(B, [0, 0, -1], [0, 1, 0], [0, 0, 2.56], 0.45, 1.2);
    const HL = aurProj(B, [0, -0.6222, -0.7828], [0, 0.7828, -0.6222], [0, 0.5, 2.25], 0.5, 1.15);
    const TP = (X, Y) => [X, B.topR(Y, X), Y]; TP.ax = [0, 1, 0]; TP.ey = [0, 0, 1];
    const RR = aurProj(B, [0, 0, 1], [0, 1, 0], [0, 0, -2.5], 0.45, 1.1);
    // 그물 판: 윤곽 poly 안을 그물 살(cW)로 깔고 엇갈린 마름모 구멍(cH) — 테 밑으로 들어가지 않게 경계에서 inset 안쪽만
    const meshArea = (vb, f, poly, px, py, off, cW = MB, cH = MA, inset = 0.005, nr = 1) => {
      px *= 1.3; py *= 1.3; const loop = [...poly, poly[0]], nP = Math.max(10, Math.round(pl(loop).len / 0.07));
      aurPatch(vb, f, polyUV(poly), nP, nr, off, cW);
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const ok = (x, y) => inPoly(poly, x, y) && segD(loop, x, y) > inset, a = px * 0.36, b = py * 0.74;
      for (let j = 0; y0 + j * py < y1; j++) { const y = y0 + (j + 0.5) * py; for (let i = 0; x0 + (i - 0.5) * px < x1; i++) {
        const x = x0 + (i + (j & 1) * 0.5) * px, Q = [[x - a, y], [x, y + b], [x + a, y], [x, y - b]]; if (!Q.every(([u, v]) => ok(u, v))) continue;
        const P = Q.map(([u, v]) => { const p = f(u, v); return p && add(p, mul(f.ax, off + 0.0008)); }); if (P.some((p) => !p)) continue; quad(vb, P[0], P[1], P[2], P[3], cH, f.ax); } }
    };

    // ----- 차체 로프트 (정밀 · 간략) -----
    //  옆 띠 점 줄: A1 = 바퀴 아치 꼭대기(바퀴 사이에선 아래 옆을 고르게) · A2 = 스쿱 입술 → 물방울 흡입구 위 가장자리 (그 밖은 부드럽게 이어지고 아치보다 3.5 cm 위)
    const xT = (z) => Math.max(...crossY(INTP, z), 0), a2r = xT(-0.90), a2f = SC_T(0.92);
    const A1 = (z) => Math.max(0.335 + 0.1 * sstep(arF.z - arF.R, arF.z - arF.R - 0.3, z) * sstep(arR.z + arR.R, arR.z + arR.R + 0.3, z), arF.top(z), arR.top(z));
    const A2 = (z) => (z >= -0.30 && z <= 0.92 ? SC_T(z) : z < -0.30 && z >= -0.90 ? xT(z) : z > 0.92 ? Math.max(lerp(a2f, 0.60, sstep(0.92, 1.9, z)), arF.top(z) + 0.035) : Math.max(lerp(a2r, 0.80, sstep(-0.90, -1.4, z)) - 0.06 * sstep(-1.6, -2.4, z), arR.top(z) + 0.035));
    const archZ = (lo) => [arF, arR].flatMap((Wl) => [-1, 1].flatMap((s) => (lo ? [Wl.R + 0.003, Wl.R - 0.003, Wl.R * 0.6] : [Wl.R + 0.003, Wl.R - 0.003]).map((r) => Wl.z + s * r)));
    const withZ = (zs, ex) => { const a = [...zs, ...ex].sort((p, q) => p - q), o = []; for (const z of a) if (!o.length || z - o[o.length - 1] > 0.0025) o.push(z); return o; };
    //  뒤: 꼬리 모서리(z −2.40 ~ −2.36) 촘촘히 · 오목부 앞 ZFa · 실내 뒤 끝과 엔진 칸 사이 빈 줄(−1.505 · −1.53 · −1.555) · 엔진 칸 앞뒤 끝 두 줄씩 (칸 가장자리가 반듯하게)
    const zsH = withZ(stations([[-2.40, 0.004], [-2.39, 0.008], [-2.37, 0.015], [-2.33, 0.035], [-2.2, 0.06], [-2.0, 0.08], [-1.75, 0.08], [-1.52, 0.05], [-1.28, 0.075], [-0.95, 0.045], [-0.85, 0.07], [-0.3, 0.1], [0.4, 0.15], [0.85, 0.075], [0.95, 0.05], [1.3, 0.1], [1.8, 0.1], [2.2, 0.065], [2.4, 0.03], [2.5, 0.015], [2.535, 0.008]]),
      [...archZ(false), ZFa, -1.505, -1.53, -1.555, GZ0 - 0.002, GZ0 - 0.008, GZ1 + 0.008, GZ1 + 0.002]).filter((z) => !(z > GZ0 - 0.002 && z < -1.555) && !(z < GZ1 + 0.002 && z > GZ1 - 0.006) && !(z > ZFa && z < ZFa + 0.003) && !(z < GZ0 - 0.002 && z > GZ0 - 0.008) && !(z > GZ1 + 0.002 && z < GZ1 + 0.008));
    //  꼬리 오목부 바닥 (ZFa 뒤 · 아래 평평한 판) = 검정
    const tailFloor = (p) => p[2] < ZFa + 0.001 && p[1] < B.y0(p[2]) + 0.004 && Math.abs(p[0]) < XO + 0.06;
    const PH = loft(B, body, matte, zsH, makeTs(B, { bot: [1, 1, 1], n1: 2, n2: 4, d: 0.012, n3: 4, top: [3, 2, 2] }, A1, A2), hole, { noRear: true, darkF: tailFloor, cut: CUTS });
    const zsL = withZ(stations([[-2.40, 0.04], [-2.36, 0.04], [-2.32, 0.14], [-2.2, 0.22], [-1.5, 0.15], [-1.3, 0.25], [0.8, 0.25], [0.95, 0.15], [2.3, 0.15], [2.45, 0.06], [2.535, 0.035]]), [...archZ(true), ZFa]);
    const PL = loft(B, lo.body, lo.matte, zsL, makeTs(B, { bot: [1, 1, 1], n1: 1, n2: 2, d: 0, n3: 2, top: [2, 1, 1] }, A1, A2), holeLo, { noRear: true, darkF: tailFloor });
    // 간략: 실내는 어두운 판 하나 (그 위로 좌석 덩어리)
    lo.matte.add(aurShape(Array.from({ length: 16 }, (_, i) => { const z = lerp(CZ0 + 0.02, CZ1, i / 15); return [hx(z) - 0.01, z]; }).concat(Array.from({ length: 16 }, (_, i) => { const z = lerp(CZ1, CZ0 + 0.02, i / 15); return [-hx(z) + 0.01, z]; })), 0.01, 'xz', 0), mtx(0, 0.8, 0), 0x16130f);

    // 다이아몬드 누빔 가죽: 매끈한 판 P0(u, v) (바깥 n(u, v) 로 off) + 대각 스티치 선 (가로 Kx × 세로 Ky 마름모)
    const quiltP = (P0, n, off, Kx, Ky, col = COG, st = COGD) => {
      const P = []; for (let i = 0; i <= 3; i++) { const row = []; for (let j = 0; j <= 4; j++) row.push(add(P0(i / 3, j / 4), mul(n(i / 3, j / 4), off))); P.push(row); }
      grid(P, null, false, () => [coat, col], () => n(0.5, 0.5));
      for (const sg of [1, -1]) for (let c = sg > 0 ? 1 - Ky : 1; c < (sg > 0 ? Kx : Kx + Ky); c++) {
        const v0 = clamp(sg > 0 ? -c / Ky : (c - Kx) / Ky, 0, 1), v1 = clamp(sg > 0 ? (Kx - c) / Ky : c / Ky, 0, 1); if (v1 - v0 < 0.02) continue;
        ribbon(coat, [0, 1 / 3, 2 / 3, 1].map((t) => { const v = lerp(v0, v1, t), u = clamp((c + sg * v * Ky) / Kx, 0, 1), nn = n(u, v); return { p: add(P0(u, v), mul(nn, off + 0.0012)), n: nn }; }), 0.0028, st);
      }
    };
    // ----- 페어링 둘 (뒷좌석 머리 받침 → 갑판으로 잦아듦) · 머리 받침 가죽 · 롤 후프 틈 · 금 능선 -----
    //  v41.x: 봉우리 1.155 → 1.066 m 로 낮추고 꼬리 끝 앞(z −2.34)에서 갑판 속으로 사라지는 낮은 버트레스 (뒷머리 상자 아래 끝 1.103 m 보다 7 cm 낮음)
    const FE = -2.34, FXm = mono([[FE, 0.43], [-2.0, 0.41], [-1.6, 0.405], [-1.375, 0.41]]);
    const FW = mono([[FE, 0.05], [-2.2, 0.085], [-2.0, 0.125], [-1.8, 0.165], [-1.6, 0.19], [-1.5, 0.196], [-1.44, 0.188], [-1.41, 0.165], [-1.39, 0.125], [-1.378, 0.06], [-1.372, 0.004]]);
    const FP = mono([[FE, 0.862], [-2.25, 0.887], [-2.10, 0.938], [-1.95, 0.99], [-1.80, 1.035], [-1.70, 1.058], [-1.62, 1.066], [-1.52, 1.052], [-1.42, 1.012], [-1.372, 0.99]]);
    const fBase = (z) => Math.min(B.topR(z, FXm(z)), 1.0) - 0.03;
    const fPt = (s, z, u) => { const w = FW(z), b = fBase(z), h = Math.max(0.002, FP(z) - b), k = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.55); return [s * (FXm(z) + u * w), b + h * k, z]; };
    const fN = (s, z, u) => { const e = 0.004, a = fPt(s, z + e, u), b = fPt(s, z - e, u), c = fPt(s, z, Math.min(1, u + 0.02)), d = fPt(s, z, Math.max(-1, u - 0.02)), n = nrm(cross(sub(c, d), sub(a, b))); return n[1] < 0 ? mul(n, -1) : n; };
    const fair = (vb, s, nz, nu, col) => {
      const zs = Array.from({ length: nz }, (_, i) => { const t = i / (nz - 1); return lerp(-1.372, FE, Math.pow(t, 1.25)); }), P = [];
      for (const z of zs) { const row = []; for (let j = 0; j <= nu; j++) row.push(fPt(s, z, -1 + 2 * j / nu)); const b = fBase(z) - 0.03; row.push([s * (FXm(z) + FW(z)), b, z], [s * (FXm(z) - FW(z)), b, z]); P.push(row); }
      grid(P, null, true, () => [vb, col], (p) => [p[0] - s * FXm(p[2]), p[1] - fBase(p[2]), 0]);
      const e = P[P.length - 1], c = [s * FXm(FE), fBase(FE) + 0.02, FE - 0.001]; for (let j = 0; j < e.length; j++) tri(vb, c, e[j], e[(j + 1) % e.length], col, [0, 0, -1]);
    };
    for (const s of [1, -1]) {
      fair(body, s, 15, 9, WH); fair(lo.body, s, 5, 4, WH);
      // 머리 받침 가죽 (앞 비탈) — 다이아몬드 퀼팅
      quiltP((u, v) => fPt(s, lerp(-1.415, -1.6, v), lerp(-0.72, 0.72, u)), (u, v) => fN(s, lerp(-1.415, -1.6, v), lerp(-0.72, 0.72, u)), 0.009, 3, 3);
      // 롤 후프 틈 · 금 능선 (꼭대기 → 갑판으로 잦아드는 끝까지)
      { const P = [[-1.62, -0.5], [-1.62, 0.5], [-1.655, 0.5], [-1.655, -0.5]].map(([z, u]) => add(fPt(s, z, u), mul(fN(s, z, u), 0.0015))); quad(matte, P[0], P[1], P[2], P[3], DK, [0, 1, 0]);
        sweep(chrome, Array.from({ length: 9 }, (_, i) => { const z = lerp(-1.68, -2.27, i / 8); return add(fPt(s, z, 0), [0, 0.003, 0]); }), [0.0045, 0.003], GOLD, 4, { up: [0, 1, 0] }); }
    }
    // ----- 엔진 칸 (갑판을 파낸 오목한 칸 · 깊이 8 cm · 페어링 사이): 검은 바닥 · 벽 · 금 캠 커버 · 흡기 트럼펫 12 · 열변색 헤더 → 갑판 높이의 유리 · 금 테 · 뒤 배출 틈 11 -----
    const deckY = (z, x) => B.topR(z, x), zW0 = GZ0 - 0.002, zW1 = GZ1 + 0.002, FLB = (z) => deckY(z, 0) - 0.082, SLP = Math.atan2(deckY(zW0, 0) - deckY(zW1, 0), zW0 - zW1);
    const GY = (z, x) => deckY(z, Math.min(Math.abs(x), GL(z))) + 0.004 + 0.007 * (1 - (x / GL(z)) ** 2);
    { const zs = Array.from({ length: 11 }, (_, i) => lerp(zW0, zW1, i / 10));
      grid(zs.map((z) => [-1, -0.5, 0, 0.5, 1].map((k) => [k * GL(z), FLB(z), z])), null, false, () => [matte, 0x0e0f11], () => [0, 1, 0]);
      for (const s of [1, -1]) grid(zs.map((z) => [[s * GL(z), FLB(z), z], [s * GL(z), deckY(z, GL(z)) + 0.001, z]]), null, false, () => [matte, 0x17181b], () => [-s, 0, 0]);
      for (const [zw, dz] of [[zW0, -1], [zW1, 1]]) { const X = [-1, -0.5, 0, 0.5, 1].map((k) => k * GL(zw)); grid([X.map((x) => [x, FLB(zw), zw]), X.map((x) => [x, deckY(zw, x) + 0.001, zw])], null, false, () => [matte, 0x17181b], () => [0, 0, dz]); }
      for (const s of [1, -1]) {
        // 금 캠 커버 (홈 있는 긴 덮개 · 칸 바닥 기울기를 따름)
        const cx = s * 0.105, cz = (zW0 + zW1) / 2;
        chrome.add(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 7, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), mtx(cx, FLB(cz) + 0.012, cz, -SLP, 0, 0, 1, 0.75, 1), GOLD);
        for (let k = 0; k < 5; k++) { const z = -1.66 - k * 0.08; matte.box(cx - 0.024, FLB(z) + 0.0325, z + 0.0075, cx + 0.024, FLB(z) + 0.035, z - 0.0075, 0x3a3020, -SLP); }
        // 흡기 트럼펫 6 (금 · 어두운 입)
        for (let k = 0; k < 6; k++) { const z = -1.65 - k * 0.07, p = [s * 0.036, FLB(z) + 0.012, z]; ringBand(chrome, p, [0, 1, 0], [[0.019, 0.0], [0.021, 0.03], [0.026, 0.037], [0.017, 0.034]], GOLD, 6, 'out'); discA(matte, add(p, [0, 0.03, 0]), [0, 1, 0], 0.017, DK, 6); }
        // 열변색 헤더 6 (캠 커버 바깥 → 칸 벽 밑으로)
        for (let k = 0; k < 6; k++) { const z = -1.67 - k * 0.07, yy = FLB(z), xe = GL(z) - 0.006; sweep(chrome, [[s * 0.138, yy + 0.03, z], [s * 0.165, yy + 0.034, z - 0.005], [s * (xe - 0.02), yy + 0.026, z - 0.012], [s * xe, yy + 0.016, z - 0.018]], 0.0085, (i) => TIc(k + i), 4); }
      }
      // 유리 (갑판 높이 · 가운데 0.7 cm 볼록) · 금 테 · 뒤 배출 틈 (유리 뒤 끝 · 금 테 안)
      const GP = []; for (let i = 0; i <= 8; i++) { const z = lerp(zW0, zW1 + 0.035, i / 8); GP.push([-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => [k * GL(z), GY(z, k * GL(z)), z])); }
      grid(GP, null, false, () => [sglass, 0x9fb0c0], () => [0, 1, 0]);
      const rimL = []; for (let i = 0; i <= 10; i++) { const z = lerp(zW0, zW1, i / 10); rimL.push([GL(z) + 0.002, deckY(z, GL(z)) + 0.003, z]); }
      const loop = [...rimL, ...rimL.slice().reverse().map(([x, y, z]) => [-x, y, z])]; sweep(chrome, loop, [0.008, 0.0045], GOLD, 4, { closed: true, up: [0, 1, 0] });
      { const zb = zW1 + 0.018, w = GL(zb) - 0.004, yv = deckY(zb, 0) + 0.003; grid([[-w, w].map((x) => [x, yv, zb + 0.017]), [-w, w].map((x) => [x, yv, zb - 0.017])], null, false, () => [chrome, BCH], () => [0, 1, 0]);
        for (let k = 0; k < 11; k++) { const x = lerp(-w + 0.03, w - 0.03, k / 10); matte.box(x - 0.008, yv + 0.0005, zb - 0.012, x + 0.008, yv + 0.0025, zb + 0.012, DK); } }
      // 간략: 칸을 파지 않은 갑판 위 어두운 판
      grid([zW0, (zW0 + zW1) / 2, zW1].map((z) => [-1, 0, 1].map((k) => [k * GL(z), deckY(z, k * GL(z)) + 0.003, z])), null, false, () => [lo.matte, 0x101113], () => [0, 1, 0]); }
    // 뒤 갑판 루버 (페어링 바깥 · 6줄)
    for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const z = -1.70 - i * 0.075; ribbon(matte, [0.66, 0.73, 0.8, 0.88].map((x) => topP(z, s * x, 0.002)), 0.03, 0x08090a); }

    // ----- 앞유리: 낮게 감싸는 스크린(위 끝 1.18 m · 핸들 고리 앞 1.4 cm) · 광택 테 · 가운데 작은 거울 -----
    const WT = [[0, 1.178, 0.30], [0.2, 1.177, 0.31], [0.4, 1.172, 0.345], [0.55, 1.15, 0.385], [0.65, 1.115, 0.43], [0.73, 1.058, 0.49], [0.78, 0.995, 0.54], [0.806, 0.955, 0.585]];
    const WBx = [[0, 0.978], [0.2, 0.973], [0.4, 0.96], [0.56, 0.945], [0.7, 0.935], [0.785, 0.9], [0.8, 0.79], [0.806, 0.566]];
    const WB = WBx.map(([x, z]) => { const xx = z < CZ1 ? Math.min(x, hx(z) - 0.004) : x; return [xx, B.topR(z, xx) + 0.004, z]; });
    const WTs = cr3(WT, 2), WBs = cr3(WB, 2);
    const wsPt = (i, v) => { const a = WBs[i], b = WTs[i], p = lp3(a, b, v), bul = 0.014 * Math.sin(Math.PI * v) * (1 - i / (WTs.length - 1)); return add(p, [p[0] * 0.02 * Math.sin(Math.PI * v), bul * 0.7, bul * 0.7]); };
    for (const s of [1, -1]) {
      const P = WTs.map((_, i) => [0, 0.3, 0.65, 1].map((v) => { const p = wsPt(i, v); return [s * p[0], p[1], p[2]]; }));
      grid(P, null, false, () => [sglass, 0x55667a], () => [0, 0.6, 0.8]);
      grid(P, null, false, () => [sglass, 0x55667a], () => [0, -0.6, -0.8]);
      sweep(chrome, WTs.map(([x, y, z]) => [s * x, y + 0.002, z]), [0.009, 0.006], CHR, 5);
      sweep(matte, WBs.map(([x, y, z]) => [s * x, y - 0.001, z]), [0.01, 0.006], CB, 4);
      const P2 = WTs.map((_, i) => [0, 1].map((v) => { const p = wsPt(i, v); return [s * p[0], p[1], p[2]]; })); grid(P2.filter((_, i) => i % 3 === 0 || i === P2.length - 1), null, false, () => [lo.sglass, 0x55667a], () => [0, 0.6, 0.8]);
    }
    ball(chrome, 0, 1.13, 0.278, 0.06, 0.018, 0.012, BCH, 10); sweep(matte, [[0, 1.174, 0.298], [0, 1.15, 0.285]], 0.006, CB, 5);

    // ----- 헤드램프 (HL 투영면 좌표 X = x · Y = 비탈 위로): 검은 하우징 · 크롬 베젤 · 프로젝터 셋(크롬 링) · LED 점 Y자 · 호박색 순차 지시등 -----
    const LOW = [[0.448, -0.1], [0.47, -0.135], [0.6, -0.125], [0.75, -0.085], [0.88, -0.02], [0.945, 0.04], [0.962, 0.09]];
    const UPP = [[0.448, -0.1], [0.466, -0.04], [0.55, -0.005], [0.7, 0.055], [0.85, 0.125], [0.935, 0.16], [0.962, 0.09]];
    const LOWe = pl(LOW), UPPe = pl(UPP), HU = (u, v) => { const a = LOWe(u), b = UPPe(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    const LENS = [[0.22, 0.4], [0.38, 0.42], [0.54, 0.44]], beam = [], STEM = [[0.05, 0.16], [0.3, 0.13], [0.5, 0.14], [0.66, 0.18]];
    for (const s of [1, -1]) {
      const Hs = (u, v) => { const [X, Y] = HU(u, v); return [s * X, Y]; }, M = (P) => P.map(([X, Y]) => [s * X, Y]);
      aurPatch(gloss, HL, Hs, 11, 3, 0.0015, 0x07080b);
      aurRim(chrome, HL, M([...LOW, ...UPP.slice(1, -1).reverse()]), [[-0.004, -0.004], [-0.004, 0.008], [0.0, 0.011], [0.005, 0.009], [0.009, 0.002]], CHR, undefined, 0.035);
      aurPatch(lo.gloss, HL, Hs, 5, 1, 0.004, 0x090a0d);
      LENS.forEach(([u, v], i) => {
        const [X, Y] = Hs(u, v), p = HL(X, Y), n = aurN(HL, X, Y), a = nrm([n[0], n[1] * 0.6, n[2] + 0.9]), r = 0.019;
        ringBand(matte, p, a, [[r * 1.6, -0.002], [r * 1.6, 0.004]], 0x0b0c0f, 10, 'out');
        ringBand(chrome, p, a, [[r * 1.15, 0.006], [r * 1.5, 0.0085], [r * 1.62, 0.001]], CHR, 12, a);
        const g = new THREE.SphereGeometry(r * 1.05, 10, 2, 0, TAU, 0, 1.0); g.rotateX(Math.PI / 2); fx['hl' + (2 + i)].add(g, new THREE.Matrix4().compose(new V3(...add(p, mul(a, 0.0005))), new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), new V3(...a)), new V3(1, 1, 0.55)), HLC);
        if (i === 1) beam.push([p[0], p[1], p[2] + 0.02]);
      });
      // Y 빛 길 (LED 점): 아래 줄기(hl0) → 바깥 끝에서 위 · 아래로 갈라짐(hl1)
      const dots = (vb, P, step = 0.019) => { const f = pl(P.map(([u, v]) => Hs(u, v))), n = Math.max(2, Math.round(f.len / step)); for (let k = 0; k < n; k++) aurStrip(vb, HL, [f((k + 0.15) / n), f((k + 0.85) / n)], 0.0075, 0.0028, DRL, 1); };
      dots(fx.hl0, STEM); dots(fx.hl1, [[0.66, 0.18], [0.8, 0.5], [0.9, 0.78]]); dots(fx.hl1, [[0.66, 0.18], [0.84, 0.24], [0.97, 0.36]]);
      aurStrip(matte, HL, STEM.map(([u, v]) => Hs(u, v)), 0.014, 0.0021, 0x030405, 10);
      // 호박색 순차 지시등 9칸 (윗 가장자리)
      for (let k = 0; k < 9; k++) { const u0 = 0.1 + k * 0.068; aurStrip(gloss, HL, [Hs(u0, 0.86), Hs(u0 + 0.05, 0.86)], 0.009, 0.003, AMB, 1); }
    }

    // ----- 정면 (v41.3 공력 개편 — 「범퍼 · 그릴이 평범」 → 공격적인 앞): 차체를 실제로 잘라 낸 큰 흡입구 셋 (가운데 낮은 입 · 바깥 큰 사다리꼴 둘) -----
    //  구멍 뒤 깊은 주머니(검은 벽 · 뒷판) · 바깥: 비스듬한 카본 세로 날 다섯 + 라디에이터 코어 · 가운데: 깊이 앉은 육각 그물 + 카본 가로 날 · 레이더 ·
    //  사이: 차체색 송곳니 날(날카로운 능선) · 윤곽마다 샴페인 금 테 · 아래: 넓게 튀어나온 카본 스플리터 + 엔드플레이트 · 카나드 · 에어 커튼
    const dens = (poly, step) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let k = 0; k < m; k++) o.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); } return o; };
    const spanX = (poly, y) => { const o = crossY([...poly, poly[0]].map(([x, yy]) => [yy, x]), y); return o.length >= 2 ? [Math.min(...o), Math.max(...o)] : null; };   // 가로줄 y 가 윤곽을 지나는 x 둘
    const spanY = (poly, x) => { const o = crossY([...poly, poly[0]], x); return o.length >= 2 ? [Math.min(...o), Math.max(...o)] : null; };
    const FB = (dep) => Object.assign((X, Y) => { const p = FR(X, Y); return p && [p[0], p[1], p[2] - dep]; }, { ax: FR.ax, ey: FR.ey });   // 앞면에서 dep 만큼 뒤 (주머니 바닥)
    const GBEAD = (dep) => [[-0.003, dep], [0.004, dep + 0.004], [0.011, dep * 0.6], [0.016, -0.002]];
    //  주머니: 구멍 윤곽 → 뒤로 곧게 dep (위는 밝은 검정 → 깊을수록 칠흑) · 뒷판 · 금 테 (잘린 가장자리를 덮음) · 간략 모양은 어두운 판
    const pocket = (poly, dep, cen) => {
      const S = dens(poly, 0.03).map(([x, y]) => FR(x, y));
      grid([S.map((p) => [p[0], p[1], p[2] + 0.0015]), S.map((p) => [p[0], p[1], p[2] - dep])], [S.map(() => 0x17191c), S.map(() => 0x030304)], true, () => matte, (p) => [cen[0] - p[0], cen[1] - p[1], 0]);
      aurPatch(matte, FB(dep), polyUV(poly, cen), 24, 1, 0, 0x050506);
      aurRim(chrome, FR, poly, GBEAD(0.006), GOLD, undefined, 0.05);
      aurPatch(lo.matte, FR, polyUV(poly, cen), 8, 1, 0.006, 0x101113);
    };
    //  비스듬한 세로 날: 뒷판 xB → 입구 1.4 cm 안 xF (윤곽 위아래 가장자리 사이) · 두께 th · 앞 끝은 밝은 카본
    const vane = (poly, xB, xF, dep, th = 0.006) => {
      const yb = spanY(poly, xB), yf = spanY(poly, xF); if (!yb || !yf) return;
      const y0 = Math.max(yb[0], yf[0]) + 0.004, y1 = Math.min(yb[1], yf[1]) - 0.004, R = [], C = [];
      for (let k = 0; k <= 3; k++) { const y = lerp(y0, y1, k / 3), b = FB(dep - 0.002)(xB, y), f = FB(0.014)(xF, y); R.push([[b[0] - th / 2, y, b[2]], [f[0] - th / 2, y, f[2]], [f[0] + th / 2, y, f[2]], [b[0] + th / 2, y, b[2]]]); C.push([0x040405, 0x15171a, 0x15171a, 0x040405]); }
      grid(R, C, false, () => matte, () => [1, 0, 0.3]);
    };
    for (const s of [1, -1]) {
      const M = (P) => (s > 0 ? P : P.map(([x, y]) => [-x, y]).reverse());
      // 바깥 큰 흡입구: 주머니 10 cm · 라디에이터 코어(가는 가로 핀) · 비스듬한 세로 날 다섯 (바깥으로 갈수록 입구가 바깥을 향함)
      const OI = M(SIp); pocket(OI, 0.10, [s * 0.64, 0.34]);
      for (let y = 0.212; y < 0.47; y += 0.0165) { const r = spanX(OI, y); if (r) aurStrip(matte, FB(0.097), [[r[0] + 0.006, y], [r[1] - 0.006, y]], 0.0055, 0, 0x0f1012, 6); }
      for (let k = 0; k < 5; k++) { const x = s * lerp(0.47, 0.83, k / 4); vane(OI, x, x + s * 0.028, 0.10); }
      // 송곳니 날: 가운데 입과 바깥 흡입구 사이 차체색 쐐기 (위에서 노즈로 잦아들고 아래 끝은 깎인 면) — 두 면을 따로 지어 능선이 날카로움
      { const F = []; for (let i = 0; i <= 8; i++) { const y = lerp(0.40, 0.205, i / 8), a = spanX(CIp, Math.min(y, 0.38)), b = spanX(OI, y); if (!a || !b) continue; const xl = s > 0 ? a[1] + 0.012 : b[1] + 0.012, xr = s > 0 ? b[0] - 0.012 : a[0] - 0.012, xm = (xl + xr) / 2, h = 0.024 * sstep(0.405, 0.355, y);
          F.push([FR(xl, y), add(FR(xm, y), [0, -0.004 * (h / 0.024), h]), FR(xr, y)]); }
        if (F.length > 2) { grid(F.map((r) => [r[0], r[1]]), null, false, () => [body, WH], (p) => [-1, 0, 0.6]); grid(F.map((r) => [r[1], r[2]]), null, false, () => [body, WH], (p) => [1, 0, 0.6]);
          const e = F[F.length - 1]; tri(body, e[0], e[1], e[2], WH, [0, -1, 0.3]); } }
      // 에어 커튼 (앞 모서리 세로 틈) · 카나드 둘 (날카로운 삼각)
      { const P = [0.33, 0.4, 0.48, 0.56].map((y) => { const z = 2.02 + (0.56 - y) * 0.12; return sideP(s, z, y, 0.002); }); ribbon(matte, P, 0.026, DK); }
      for (const [y, L, zc] of [[0.279, 0.10, 1.96], [0.336, 0.08, 2.0]]) { const sx = side(zc + 0.08, y, -0.012); gloss.add(aurShape([[0, zc], [s * L, zc + 0.03], [s * (L + 0.004), zc + 0.05], [0, zc + 0.19]], 0.007, 'xz', 0.0015), mtx(s * sx, y - 0.004, 0), CB); }
      // 주차 센서 · 옆 호박색 마커 (흡입구 테 밖)
      for (const [x, y] of [[0.62, 0.482], [0.34, 0.448]]) { const p = FR(s * x, y); if (p) discA(metal, add(p, [0, 0, 0.0015]), [0, 0, 1], 0.009, 0xb8bcc2, 10); }
      ribbon(gloss, [2.2, 2.235, 2.27].map((z) => sideP(s, z, 0.47, 0.0015)), 0.026, AMB);
    }
    // 가운데 낮은 입: 주머니 8.5 cm · 깊이 앉은 육각 그물 · 카본 가로 날(가운데 레이더) · 윗 가장자리 카메라
    pocket(CIp, 0.085, [0, 0.29]);
    meshArea(matte, FB(0.082), CIp, 0.03, 0.017, 0, MB, MA, 0.006);
    { const r = spanX(CIp, 0.288), xe = r[1] - 0.008, zf = Math.min(FR(0, 0.288)[2], FR(xe, 0.288)[2]) - 0.014, RP = Object.assign((X, Y) => [X, Y, zf + 0.0012], { ax: [0, 0, 1], ey: [0, 1, 0] });
      gloss.add(aurShape([[zf, 0.28], [zf, 0.297], [zf - 0.05, 0.3], [zf - 0.05, 0.277]], 2 * xe, 'zy', 0.002), mtx(-xe, 0, 0), CB);
      aurPatch(gloss, RP, (u, v) => [lerp(-0.075, 0.075, u), lerp(0.2795, 0.2975, v)], 3, 1, 0.0005, 0x0d0e11);
      aurRim(chrome, RP, rrect(-0.075, 0.2795, 0.075, 0.2975, 0.006, 2), [[-0.002, 0.0], [0.002, 0.003], [0.005, 0.0]], CHR, undefined, 0.05); }
    // 크레스트 (금 마름모 · 어두운 안 · 빛나는 다이아 fx.emb)
    const crestAt = (vb, p, n, h, col) => { const u = nrm(cross([0, 1, 0], n)), v = cross(n, u), P = (a, b, o) => add(add(p, add(mul(u, a), mul(v, b))), mul(n, o)), D = [[0, 1], [0.62, 0], [0, -1], [-0.62, 0]];
      for (let k = 0; k < 4; k++) { const [a0, b0] = D[k], [a1, b1] = D[(k + 1) % 4]; quad(vb, P(a0 * h, b0 * h, 0.004), P(a1 * h, b1 * h, 0.004), P(a1 * h * 0.7, b1 * h * 0.7, 0.006), P(a0 * h * 0.7, b0 * h * 0.7, 0.006), col, n); quad(vb, P(a0 * h, b0 * h, 0), P(a1 * h, b1 * h, 0), P(a1 * h, b1 * h, 0.004), P(a0 * h, b0 * h, 0.004), col, nrm(add(mul(u, a0 + a1), mul(v, b0 + b1)))); }
      return P; };
    { const p = FR(0, 0.468), n = aurN(FR, 0, 0.468), P = crestAt(chrome, p, n, 0.026, GOLD); quad(matte, P(0, 0.018, 0.0062), P(0.011, 0, 0.0062), P(0, -0.018, 0.0062), P(-0.011, 0, 0.0062), 0x16130d, n);
      quad(fx.emb, P(0, 0.012, 0.0068), P(0.0065, -0.004, 0.0068), P(0, -0.0005, 0.0068), P(-0.0065, -0.004, 0.0068), EMB, n); }
    // 카본 프런트 스플리터 (v41.3): 범퍼 밑에서 가운데 3 cm · 바깥 흡입구 아래 8~10 cm 튀어나온 넓은 판 (앞 끝은 노즈보다 더 나가지 않음 · z ≤ 2.566) ·
    //  윗면 카본 트윌 · 금 선 · 앞 모서리 세로 엔드플레이트 (금 윗 가장자리)
    const SPF = [[0, 2.566], [0.25, 2.563], [0.45, 2.553], [0.62, 2.535], [0.76, 2.505], [0.86, 2.462], [0.925, 2.41], [0.952, 2.355], [0.975, 2.26], [0.985, 2.12], [0.975, 2.0]];
    { const spl = [...SPF.slice(1).reverse().map(([x, z]) => [-x, z]), ...SPF, [0.6, 1.96], [-0.6, 1.96]], Y0 = 0.12, TH = 0.022;
      gloss.add(aurShape(spl, TH, 'xz', 0.003), mtx(0, Y0, 0), CB); lo.gloss.add(aurShape(spl.filter((_, i) => i % 2 === 0), 0.026, 'xz', 0), mtx(0, Y0, 0), CB);
      //  윗면 트윌 (범퍼 앞으로 드러난 띠만 · 4 cm 칸 대각 무늬)
      const yT = Y0 + TH + 0.0032, zF = fz(SPF), nx = 46, P = [];
      for (let j = 0; j <= 3; j++) { const row = []; for (let i = 0; i <= nx; i++) { const x = lerp(-0.92, 0.92, i / nx), zb = Math.max(FR(x, 0.17) ? FR(x, 0.17)[2] - 0.03 : 2.3, 2.25), zf = zF(Math.abs(x)) - 0.006; row.push([x, yT, lerp(zb, zf, j / 3)]); } P.push(row); }
      grid(P, null, false, (j, i) => [gloss, ((i + j) & 3) < 2 ? 0x121316 : 0x1d1f23], () => [0, 1, 0]);
      sweep(chrome, [...SPF.slice(0, 8).reverse().map(([x, z]) => [-x, z]), ...SPF.slice(1, 8)].map(([x, z]) => [x, Y0 + TH + 0.002, z + 0.001]), [0.0032, 0.0024], GOLD, 4);
      for (const s of [1, -1]) {
        const EPL = [[2.22, 0.0], [2.40, 0.0], [2.39, 0.028], [2.34, 0.08], [2.27, 0.094], [2.22, 0.07]].map(([z, y]) => [z, Y0 + TH + y - 0.004]);
        gloss.add(aurShape(EPL, 0.008, 'zy', 0.0015), mtx(s > 0 ? 0.926 : -0.934, 0, 0), CB);
        sweep(chrome, [[2.39, 0.028], [2.34, 0.08], [2.27, 0.094]].map(([z, y]) => [s * 0.93, Y0 + TH + y - 0.0035, z]), 0.0022, GOLD, 4);
      } }

    // ----- 보닛: 루버 배출구(크롬 날 6) · NACA 덕트 · 금 가운데 선 · 앞 펜더 루버 · 와셔 노즐 -----
    { const VQ = [[-0.24, 2.12], [0.24, 2.12], [0.27, 1.66], [-0.27, 1.66]], vq = (u, v) => [lerp(lerp(-0.24, 0.24, u), lerp(-0.27, 0.27, u), v), lerp(2.12, 1.66, v)];
      aurPatch(matte, TP, vq, 6, 8, 0.0012, 0x08090b);
      aurRim(chrome, TP, VQ, [[-0.003, -0.004], [-0.003, 0.006], [0.002, 0.009], [0.008, 0.006], [0.014, -0.003]], CHR, undefined, 0.04);
      for (let k = 0; k < 6; k++) { const v = (k + 0.5) / 6, z = lerp(2.12, 1.66, v), w = lerp(0.24, 0.27, v) - 0.006; aurFin(chrome, TP, [-w, z], [w, z], 0.008, 0.026, CHR, 10); }
      aurPatch(lo.matte, TP, vq, 1, 2, 0.003, 0x08090b);
      ribbon(chrome, [2.462, 2.35, 2.24, 2.13].map((z) => topP(z, 0, 0.0018)), 0.007, GOLD); ribbon(chrome, [1.65, 1.4, 1.2, 0.99].map((z) => topP(z, 0, 0.0018)), 0.007, GOLD);
      for (const s of [1, -1]) {
        // NACA 덕트: 앞 뾰족 → 뒤 넓은 입 · 입으로 갈수록 어두움
        const nt = (u, v) => { const z = lerp(1.46, 1.06, u), w = 0.075 * Math.pow(u, 0.8); return [s * (0.30 + (v - 0.5) * 2 * w), z]; };
        const P = []; for (let i = 0; i <= 8; i++) { const row = []; for (let j = 0; j <= 4; j++) { const [X, Y] = nt(i / 8, j / 4), p = TP(X, Y); row.push([p[0], p[1] + 0.0012, p[2]]); } P.push(row); }
        grid(P, P.map((r, i) => r.map(() => [0x4a5058, 0x30343a, 0x1c1f23, 0x101214, 0x07080a][Math.min(4, i >> 1)])), false, () => matte, () => [0, 1, 0]);
        ribbon(chrome, [-0.08, 0, 0.08].map((dx) => topP(1.062, s * (0.30 + dx), 0.002)), 0.004, CB2);
        // 앞 펜더 루버 6
        for (let i = 0; i < 6; i++) { const z = 1.56 - i * 0.075; ribbon(matte, [0.76, 0.81, 0.87, 0.93].map((x) => topP(z, s * x, 0.0015)), 0.03, 0x08090a); }
        ball(matte, s * 0.2, B.topR(1.0, 0.2) + 0.002, 1.0, 0.012, 0.006, 0.016, DK, 8);
      }
    }

    // ----- 옆: 스쿱 입술 빛 선(line0~5) · 물방울 흡입구(그물 · 금 테) · 펜더 아가미 · 문 틈 · 매립 손잡이 · 주유구 · 카본 스커트 · 뒤 배출구 · 사이드미러 -----
    //  흡입구 바닥 투영 (L3 스트레이크도 씀) · 주머니 벽: 잘린 가장자리(표면 + 1.5 mm) → 깊이 dep 까지 곧게 (위 밝은 검정 → 칠흑 · colF(j) 로 칸마다 색)
    const INF = (s) => Object.assign((Z, Y) => [s * (B.sideX(Z, Y) - Math.max(0, intD(Z, Y) - intS(Z, Y))), Y, Z], { ax: [s, 0, 0], ey: [0, 1, 0] });
    const sideWall = (s, path, depF, cen, closed, colF) => {
      const T = path.map(([z, y]) => [s * (B.sideX(z, y) + 0.0015), y, z]), D = path.map(([z, y]) => [s * (B.sideX(z, y) - depF(z, y)), y, z]);
      grid([T, D], [T.map(() => 0x17191c), D.map(() => 0x030304)], closed, (i, j) => { const c = colF && colF(j); return c ? [matte, c] : matte; }, (p) => [0, cen[1] - p[1], cen[0] - p[2]]);
    };
    //  날: 옆면 길 pts(z, y) 를 따라 바닥(표면 − inD) → 바깥(표면 + outD) · 두께 th · 옆면 [vb, 색] · 바깥 날 [vb, 색] · inAt(k) = 안쪽 끝을 다른 (z, y) 로 (기운 날)
    const blade = (s, pts, inD, outD, th, sideC, capC, inAt) => {
      const n = pts.length, a = pts[0], b = pts[n - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = [0, (b[0] - a[0]) / l * th / 2, -(b[1] - a[1]) / l * th / 2];
      const P = pts.map(([z, y], k) => { const [zi, yi] = inAt ? inAt(k) : [z, y], I = [s * (B.sideX(zi, yi) - inD(zi, yi)), yi, zi], O = [s * (B.sideX(z, y) + outD(z, y)), y, z]; return [add(I, t), add(O, t), sub(O, t), sub(I, t)]; });
      const o = nrm(sub(P[n >> 1][1], P[n >> 1][0]));
      grid(P, null, false, (i, j) => (j === 1 ? capC : sideC), () => sub(o, nrm(t)));
    };
    const GAP = 0x070708, MIR = bezPath([0.68, 0.975], [[[0.675, 1.035], [0.59, 1.065], [0.47, 1.058]], [[0.462, 1.038], [0.456, 1.018], [0.455, 1.0]], [[0.53, 0.98], [0.61, 0.972], [0.68, 0.975]]], 4).slice(0, -1);
    for (const s of [1, -1]) {
      const sd = SD(s);
      // 빛 선: 스쿱 위 입술 아래 그늘 (앞 → 뒤 여섯 마디)
      const lz = [0.86, 0.62, 0.38, 0.14, -0.06, -0.2, -0.29];
      for (let j = 0; j < 6; j++) sweep(fx['line' + j], [0, 0.5, 1].map((t) => { const z = lerp(lz[j], lz[j + 1], t), y = SC_T(z) - 0.012; return [s * (B.sideX(z, y) + 0.004), y, z]; }), 0.0042, LN, 4);
      // 물방울 흡입구 (v41.3 깊은 주머니): 위 · 뒤 가장자리는 곧게 떨어지는 벽 (뒤 벽 = 앞을 향한 라디에이터 핀 줄) · 아래 가장자리는 스쿱이 그대로 흘러듦 ·
      //  바닥 뒤쪽 가로 코어 · 가운데 카본 가름 날(금 윗날 · 표면 4 mm 아래) · 위 가장자리 금 비드
      { const F = INF(s), cen = INTH.reduce((a, p) => [a[0] + p[0] / INTH.length, a[1] + p[1] / INTH.length], [0, 0]);
        sideWall(s, INTO, intD, cen, false, (j) => (INTO[j][0] < -0.86 ? (j & 1 ? 0x24272b : 0x060607) : 0));
        aurPatch(matte, F, polyUV(INTH, cen), INTH.length, 2, 0, 0x0a0b0d); sideWall(s, INLO, (z, y) => Math.max(0, intD(z, y) - intS(z, y)) + 0.012, cen, false);
        for (let y = 0.5; y < 0.745; y += 0.021) { const r = spanX(INTH, y); if (r && Math.min(-0.6, r[1] - 0.012) - r[0] > 0.05) aurStrip(matte, F, [[r[0] + 0.012, y], [Math.min(-0.6, r[1] - 0.012), y]], 0.0075, 0.0015, 0x1f2125, 3); }
        { const zE = spanX(INTH, 0.588)[0] + 0.004; blade(s, [[-0.37, 0.822], [-0.52, 0.762], [-0.68, 0.694], [-0.82, 0.634], [zE, 0.588]], (z, y) => Math.max(0, intD(z, y) - intS(z, y)) - 0.002, (z, y) => intS(z, y) - 0.004, 0.008, [gloss, CB], [chrome, GOLD]); }
        sweep(chrome, INTO.map(([z, y]) => sideP(s, z, y, 0.0025).p), [0.0045, 0.003], GOLD, 4);
        aurPatch(lo.matte, sd, polyUV(INTH, [-0.62, 0.66]), 8, 1, 0.015, 0x101113); }
      // 앞 펜더 배출구 (v41.3 — 잘라 낸 4.5 cm 주머니): 차체색 날 셋이 바닥에서 바깥 뒤로 기울어 표면 위 1.2 cm 까지 · 금 앞 가장자리
      { const gq = GQ, d = 0.045, cen = gq(0.5, 0.5);
        sideWall(s, GQP.flatMap((a, i) => { const b = GQP[(i + 1) % 4]; return [0, 0.25, 0.5, 0.75].map((t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }), () => d, cen, true);
        aurPatch(matte, Object.assign((Z, Y) => [s * (B.sideX(Z, Y) - d), Y, Z], { ax: [s, 0, 0], ey: [0, 1, 0] }), gq, 4, 3, 0, 0x060607);
        for (const v of [0.25, 0.5, 0.75]) { const U = [0.04, 0.35, 0.65, 0.96]; blade(s, U.map((u) => gq(u, v)), () => d - 0.002, () => 0.012, 0.009, [body, WH], [body, WH], (k) => gq(U[k], v - 0.16)); }
        sweep(chrome, [0, 0.33, 0.66, 1].map((u) => { const [z, y] = gq(u, 0); return [s * (B.sideX(z, y) + 0.004), y, z]; }), 0.0045, GOLD, 5);
        aurPatch(lo.matte, sd, gq, 1, 1, 0.006, 0x07080a); }
      // 문 틈 · 매립 손잡이 · 주유구
      const sp = (z, y) => sideP(s, z, y, 0.0018), line = (P) => ribbon(matte, P.map(([z, y]) => sp(z, y)), 0.0042, GAP);
      line([[0.835, 0.255], [0.83, 0.4], [0.828, 0.55], [0.832, 0.7], [0.842, 0.82], [0.85, 0.88]]);
      line([[-0.245, 0.255], [-0.24, 0.42], [-0.236, 0.6], [-0.232, 0.76], [-0.232, 0.88]]);
      line([0.835, 0.5, 0.15, -0.1, -0.245].map((z) => [z, 0.262]));
      ribbon(matte, [-0.02, -0.07, -0.12, -0.17].map((z) => sideP(s, z, 0.853, 0.0015)), 0.016, 0x050506);
      ribbon(chrome, [-0.025, -0.07, -0.115, -0.165].map((z) => sideP(s, z, 0.857, 0.003)), 0.0045, CHR);
      { const q = sideP(s, -1.80, 0.835, 0.002); ringBand(metal, q.p, q.n, [[0.042, 0.0], [0.044, 0.003], [0.04, 0.006]], 0xc4c8ce, 12, q.n); discA(metal, add(q.p, mul(q.n, 0.006)), q.n, 0.04, 0xa9aeb5, 12); discA(chrome, add(q.p, mul(q.n, 0.0068)), q.n, 0.014, GOLD, 6); }
      // 카본 스커트 + 금 선
      { const zs = [0.94, 0.7, 0.4, 0.1, -0.2, -0.5, -0.8, -0.94], prof = [[0.0, 0.248], [0.018, 0.244], [0.026, 0.215], [0.022, 0.15], [0.006, 0.128], [-0.03, 0.126]];
        const P = zs.map((z) => prof.map(([d, y]) => [s * (B.sideX(z, Math.max(y, 0.2)) + d), y, z])); grid(P, null, false, () => [gloss, CB], () => [s, -0.2, 0]);
        for (const e of [0, P.length - 1]) { const r = P[e]; for (let j = 1; j < r.length - 1; j++) tri(gloss, r[0], r[j], r[j + 1], CB, [0, 0, e ? -1 : 1]); }
        sweep(chrome, zs.map((z) => [s * (B.sideX(z, 0.248) + 0.006), 0.249, z]), [0.0035, 0.0028], GOLD, 4);
        const zl = [0.94, 0.1, -0.8, -0.94]; grid([zl.map((z) => [s * (B.sideX(z, 0.24) + 0.02), 0.245, z]), zl.map((z) => [s * (B.sideX(z, 0.24) + 0.02), 0.13, z])], null, false, () => [lo.gloss, CB], () => [s, 0, 0]); }
      // 바퀴 뒤 배출구 (옆 · 그물 · 차체색 테)
      { const RV = [[-1.975, 0.46], [-2.03, 0.715], [-2.225, 0.728], [-2.18, 0.47]], rq = (u, v) => [lerp(lerp(-1.975, -2.03, v), lerp(-2.18, -2.225, v), u), lerp(lerp(0.46, 0.715, v), lerp(0.47, 0.728, v), u)];
        //  v41.3: 잘라 낸 5 cm 주머니 · 카본 가로 날 넷 (안쪽이 위 → 바깥 아래로 기울어 배출)
        sideWall(s, RVP.flatMap((a, i) => { const b = RVP[(i + 1) % 4]; return [0, 0.34, 0.67].map((t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); }), () => 0.05, rq(0.5, 0.5), true);
        aurPatch(matte, Object.assign((Z, Y) => [s * (B.sideX(Z, Y) - 0.05), Y, Z], { ax: [s, 0, 0], ey: [0, 1, 0] }), rq, 3, 2, 0, 0x060607);
        for (const v of [0.17, 0.39, 0.61, 0.83]) { const U = [0.03, 0.5, 0.97]; blade(s, U.map((u) => rq(u, v)), () => 0.048, () => 0.002, 0.007, [gloss, CB], [gloss, CB2], (k) => rq(U[k], v + 0.1)); }
        aurRim(body, sd, RV, [[-0.004, -0.003], [-0.003, 0.013], [0.008, 0.015], [0.018, 0.0]], WH, undefined, 0.06);
        aurPatch(lo.matte, sd, rq, 1, 1, 0.006, 0x101113); }
      ribbon(gloss, [-2.27, -2.30, -2.33].map((z) => sideP(s, z, 0.52, 0.0015)), 0.026, 0x8a0c14);
      // 사이드미러: 카본 팔(문 위) · 리퀴드 실버 몸통(body) · 카본 아래 반 · 거울 · 호박색 LED 띠 · 옆 카메라
      { const x0 = 0.85, x1 = 1.075, wdt = x1 - x0, cz = MIR.reduce((a, p) => a + p[0], 0) / MIR.length, cy = MIR.reduce((a, p) => a + p[1], 0) / MIR.length, zb = Math.min(...MIR.map((p) => p[0]));
        //  몸통: 옆모습 물방울 단면을 x 따라 키웠다 줄여 둥근 끝 · 아래 반은 카본
        const KM = [[0, 0.78], [0.15, 0.95], [0.5, 1], [0.82, 0.92], [0.95, 0.66], [1, 0.25]], P = KM.map(([tt, k]) => MIR.map(([z, y]) => [s * (x0 + tt * wdt), cy + (y - cy) * k, cz + (z - cz) * k]));
        grid(P, null, true, (i, j) => ((P[i][j][1] + P[i][(j + 1) % MIR.length][1]) / 2 < cy - 0.006 ? [gloss, CB] : [body, WH]), (p) => [0, p[1] - cy, p[2] - cz]);
        for (const e of [0, P.length - 1]) { const c = [P[e][0][0], cy, cz]; for (let j = 0; j < MIR.length; j++) tri(e ? body : gloss, c, P[e][j], P[e][(j + 1) % MIR.length], e ? WH : CB, [e ? s : -s, 0, 0]); }
        lo.body.add(aurShape(MIR.filter((_, i) => i % 3 === 0), wdt, 'zy', 0), mtx(s > 0 ? x0 : -x1, 0, 0), WH);
        { const g = new THREE.PlaneGeometry(0.11, 0.042); g.rotateY(Math.PI); chrome.add(g, mtx(s * (x0 + wdt * 0.52), cy + 0.006, zb - 0.002), 0x3a4656); }
        sweep(gloss, MIR.filter(([, y]) => y > cy + 0.01).map(([z, y]) => [s * (x0 + 0.9 * wdt + 0.004), cy + (y - cy) * 0.8 + 0.002, cz + (z - cz) * 0.8]), [0.004, 0.003], AMB, 4);
        sweep(gloss, [[s * 0.865, rimY(0.6) - 0.03, 0.61], [s * 0.89, 0.93, 0.6], [s * 0.92, 0.975, 0.585]], [0.012, 0.024], CB, 6, { up: [0, 0, 1] });
        ball(gloss, s * 1.0, 0.968, 0.56, 0.012, 0.012, 0.016, 0x0b0c0e, 8); discA(chrome, [s * 1.0, 0.962, 0.548], [0, -0.3, -1], 0.006, 0x1c2a44, 8); }
    }

    // ----- 뒤 (v41.x 후면 개편 — 낮고 압축된 꼬리): 차체색 U 테(꼬리 끝 z0 −2.40) 가 감싼 오목한 검은 뒤판(ZFa −2.32 · 8 cm 안쪽) -----
    //  꼬리 끝 바로 밑 전폭 라이트 블레이드(검은 크롬 하우징 · 빛 길 셋 · 가운데 금 크레스트) → 헌치를 돌아 Y 자로 갈라져 꺾임 ·
    //  뒤판: 크롬 AURELION 글자 띠 · 금 선 · 육각 그물 · 높이 앉은 금 베젤 열변색 티타늄 이중 배기 · 번호판 자리 · 카메라 · 후진등 · 헌치 끝 반사판 · 센서 · 큰 카본 디퓨저(세로 핀 10)
    //  꼬리 둘레 길(높이 y): 꼬리 면 가운데 → 모서리를 돌아 옆 zEnd 까지 (점 · 바깥 법선) · x0: 그보다 안쪽 점은 뺌 (오목부 앞에 뜨지 않게)
    const rearLoop = (y, zEnd, off, n = 11, x0 = 0) => {
      const out = [], xc = B.sideX(z0 + 1e-4, y);
      for (const k of [0, 0.5, 0.92]) if (k * xc >= x0) out.push({ p: [k * xc, y, z0 - off], n: [0, 0, -1] });
      for (let k = 0; k <= n; k++) { const z = z0 + 0.0008 + (zEnd - z0) * Math.pow(k / n, 2.2); out.push(sideP(1, z, y, off)); }
      return out;
    };
    const both = (L) => [...L.slice().reverse().map(({ p, n }) => ({ p: [-p[0], p[1], p[2]], n: [-n[0], n[1], n[2]] })), ...L.slice(1)];
    const bandG = (vb, y0, y1, zEnd, off, col, n = 14) => { const A = both(rearLoop(y0, zEnd, off, n)), Bq = both(rearLoop(y1, zEnd, off, n)); grid([A.map((q) => q.p), Bq.map((q) => q.p)], null, false, () => [vb, col], (p) => (Math.abs(p[0]) < 0.3 ? [0, 0, -1] : [Math.sign(p[0]), 0, -0.5])); };
    // U 테 · 오목부: 안쪽 입구 윤곽 inU (오른쪽 반 · 바닥 → 옆벽 x = XO → 모서리 RC → 윗변 y = YO → 가운데)
    const yb0 = B.y0(z0), inU = [[XO, yb0], [XO, YO - RC]];
    for (let k = 1; k < 6; k++) { const a = k / 6 * Math.PI / 2; inU.push([XO - RC + RC * Math.cos(a), YO - RC + RC * Math.sin(a)]); }
    inU.push([XO - RC, YO], [0.33, YO], [0, YO]);
    const inFull = [...inU, ...inU.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    //  U 테 면 (z0 평면 · 차체색): 바깥 = 로프트 마지막 줄(꼬리 끝 단면) 그대로 · 능선 점과 입구 모서리 가운데를 맞춰 옆 · 윗변을 따로 고르게 이음
    const uCap = (vb, ring, nA, nB) => {
      const M = ring.length / 2, R0 = ring.slice(1, M + 1).map((p) => [p[0], p[1]]), R = [[XO, yb0], ...R0.slice(Math.max(0, R0.findIndex((p) => p[0] > XO + 0.004 || p[1] > yb0 + 0.004)))];
      const xc = Math.min(T.xC(z0), T.hw(z0) - 0.06), yc = T.yC(z0); let js = 0, bd = 9;
      R.forEach((p, j) => { const d = Math.hypot(p[0] - xc, p[1] - yc); if (d < bd) { bd = d; js = j; } });
      const segs = [[pl(R.slice(0, js + 1)), pl(inU.slice(0, 5)), nA], [pl(R.slice(js)), pl(inU.slice(4)), nB]];
      for (const s of [1, -1]) for (const [Fo, Fi, n] of segs) for (let i = 0; i < n; i++) {
        const P = [Fo(i / n), Fo((i + 1) / n), Fi((i + 1) / n), Fi(i / n)].map(([x, y]) => [s * x, y, z0]); quad(vb, P[0], P[1], P[2], P[3], WH, [0, 0, -1]);
      }
    };
    uCap(body, PH[0], 12, 12); uCap(lo.body, PL[0], 3, 3);
    //  오목부 벽 (헌치 안벽 · 꼬리 끝 아랫면 — 검은 광택) · 입구 가장자리 금 비드 (앞 흡입구처럼)
    const tunnel = (vb, path, col) => grid([z0 - 0.0005, (z0 + ZFa) / 2, ZFa].map((z) => path.map(([x, y]) => [x, y, z])), null, false, () => [vb, col], (p) => [-p[0], (yb0 + YO) / 2 - p[1], 0]);
    tunnel(gloss, inFull, CB); tunnel(lo.gloss, inFull.filter((_, i) => i % 3 === 0 || i === inFull.length - 1), CB);
    for (const sx of [1, -1]) grid([z0 - 0.0005, ZFa].map((z) => [0.3, XO].map((x) => [sx * x, yb0 + 0.001, z])), null, false, () => [gloss, CB], () => [0, 1, 0]);   // 가운데(배기 · 디퓨저 통로)는 비움
    grid([z0 - 0.0005, ZFa].map((z) => [-XO, 0, XO].map((x) => [x, yb0 + 0.001, z])), null, false, () => [lo.gloss, CB], () => [0, 1, 0]);
    sweep(chrome, inFull.map(([x, y]) => [x * (1 + 0.006 / XO), y + (y > YO - 0.01 ? 0.003 : 0), z0 - 0.0025]), [0.0032, 0.0026], GOLD, 4);
    // 뒤판 평면 FA (ZFa · 보는 쪽 −z): 어두운 바탕 · 윗띠(글자) · 금 선 · 육각 그물
    const FA = (X, Y) => [X, Y, ZFa]; FA.ax = [0, 0, -1]; FA.ey = [0, 1, 0];
    //  디퓨저 (v41.3): 천장이 차체 밑면 아래를 따라 솟아 꼬리 끝(z0) 바로 앞에서 끝남 · 핀 아래 끝은 0.166 → 0.235 로 솟음 (차 밑으로 처지는 이빨 줄 없음) · 가운데 통로 천장 cramp (배기 베젤 밑)
    const DZA = -1.92, DZB = z0 + 0.006, DYA = 0.168, DYB = 0.362, DXW = 0.79, XW = 0.285, tD = (z) => clamp((DZA - z) / (DZA - DZB), 0, 1), ramp = (z) => lerp(DYA, DYB, Math.pow(tD(z), 1.3)), cramp = (z) => lerp(DYA, 0.326, Math.pow(tD(z), 1.15)), fBot = (z) => lerp(0.166, 0.26, Math.pow(tD(z), 0.9));
    { const yF = 0.3;
      aurPatch(matte, FA, (u, v) => [lerp(-XO - 0.01, XO + 0.01, u), lerp(yF, YO + 0.01, v)], 4, 2, 0, 0x0b0c0e); aurPatch(lo.matte, FA, (u, v) => [lerp(-XO, XO, u), lerp(yF, YO, v)], 1, 1, 0, 0x0b0c0e);
      aurPatch(gloss, FA, (u, v) => [lerp(-XO, XO, u), lerp(0.722, YO, v)], 4, 1, 0.002, 0x141518);
      aurPatch(chrome, FA, (u, v) => [lerp(-XO + 0.02, XO - 0.02, u), lerp(0.7175, 0.7205, v)], 4, 1, 0.0028, GOLD);
      { const h = 0.026, gap = 0.62, W = textW('AURELION', h, gap); text(chrome, 'AURELION', h, (u, v) => [W / 2 - u, 0.736 + v, ZFa - 0.0035], () => [0, 0, -1], CHR, 0.0048, 0.0025, gap); }
      meshArea(matte, FA, rrect(-XO + 0.012, 0.405, XO - 0.012, 0.713, 0.03, 3), 0.042, 0.024, 0.002); }
    // 금 베젤 (뒤판에서 5 cm 솟음 · v41.3: 뒤판 아래 끝 차체 밑선에 걸쳐 앉아 디퓨저 가운데 통로와 한 덩어리) · 열변색 티타늄 이중 배기 둘 (끝이 꼬리 면과 나란) · 베젤 가운데 카메라
    const EXH = { xs: [-0.124, 0.124], y: 0.40, z: ZFa - 0.035, rx: 0.094, ry: 0.062 };
    { const EB = rrect(-0.262, 0.333, 0.262, 0.467, 0.045, 4); aurPatch(matte, FA, polyUV(EB, [0, 0.40]), 16, 2, 0.018, 0x08090a);
      aurRim(chrome, FA, EB, [[-0.004, 0.0], [-0.004, 0.05], [0.002, 0.056], [0.009, 0.053], [0.014, 0.046], [0.014, 0.0]], GOLD, undefined, 0.04);
      for (const x of EXH.xs) {
        const p = [x, EXH.y, EXH.z], a = [0, 0, -1], U = [[1, 0, 0], [0, 1, 0]];
        ringBand(chrome, p, a, [[[0.094, 0.062], 0.0], [[0.094, 0.062], 0.04], [[0.089, 0.058], 0.047], [[0.082, 0.052], 0.041], [[0.078, 0.049], 0.022]], (i, j) => TIc(i + (j >> 2)), 18, a, U);
        ringBand(chrome, p, a, [[[0.07, 0.044], 0.022], [[0.066, 0.041], 0.043], [[0.06, 0.036], 0.039], [[0.06, 0.036], 0.0]], (i, j) => TIc(i + 2 + (j >> 2)), 16, a, U);
        ringBand(matte, p, a, [[[0.06, 0.036], 0.0], [[0.06, 0.036], -0.016]], 0x0a0a0b, 14, 'in', U); discA(matte, add(p, [0, 0, 0.014]), a, [0.06, 0.036], 0x040405, 14, U);
        lo.chrome.add(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6).rotateX(Math.PI / 2), mtx(x, EXH.y, ZFa - 0.04, 0, 0, 0, 1, 0.66, 1), 0x9a7fc0);
      }
      { const p = [0, 0.40, ZFa - 0.019]; ringBand(chrome, p, [0, 0, -1], [[0.008, 0.0], [0.008, 0.007]], CHR, 10, [0, 0, -1]); discA(gloss, add(p, [0, 0, -0.0075]), [0, 0, -1], 0.006, 0x0d1526, 8); }
      lo.chrome.add(aurShape(EB.filter((_, i) => i % 2 === 0), 0.03, 'xy', 0), mtx(0, 0, ZFa - 0.03), GOLD); }
    // 번호판 자리 (그물 위 · 글자 없음) · 후진등 둘 (아래 모서리 · 크롬 테) · 헌치 끝 반사판 · 주차 센서 (U 테)
    { const PR = rrect(-0.2, 0.545, 0.2, 0.642, 0.015, 3); aurPatch(matte, FA, polyUV(PR, [0, 0.593]), 16, 2, 0.008, 0x101113); aurRim(chrome, FA, PR, [[-0.003, 0.0], [-0.003, 0.016], [0.003, 0.019], [0.008, 0.014], [0.008, 0.0]], BCH, undefined, 0.05);
      aurPatch(matte, FA, (u, v) => [lerp(-0.175, 0.175, u), lerp(0.556, 0.631, v)], 4, 1, 0.012, 0x1b1d21); }
    for (const s of [1, -1]) {
      { const q = (u, v) => [s * lerp(0.36, 0.6, u), lerp(0.43, 0.452, v)]; aurPatch(gloss, FA, q, 6, 1, 0.009, 0xe6ecf0); aurRim(chrome, FA, rrect(0.36, 0.43, 0.6, 0.452, 0.01, 3).map(([x, y]) => [s * x, y]), [[-0.002, 0.0], [-0.002, 0.012], [0.002, 0.014], [0.006, 0.01], [0.006, 0.0]], CHR, undefined, 0.05); }
      aurPatch(gloss, RR, (u, v) => [s * lerp(0.672, 0.74, u), lerp(0.448, 0.466, v)], 3, 1, 0.0025, 0x8a0c14);
      { const p = RR(s * 0.71, 0.515); if (p) discA(metal, add(p, [0, 0, -0.0015]), [0, 0, -1], 0.009, 0xb8bcc2, 10); }
    }
    // 하우징 (검은 크롬 · 꼬리 끝 바로 밑 → 헌치를 돌아 옆으로) · 빨간 블레이드 (tail) · 안쪽 빛 길 둘 (brake) · 헌치에서 Y 로 갈라져 꺾이는 끝 (tail)
    //  v41.3: 하우징 5.1 → 3.6 cm · 블레이드 1.7 → 1.1 cm · Y 갈래를 더 길게 뻗어 칼끝처럼 뾰족하게
    bandG(chrome, 0.806, 0.842, -2.30, 0.003, BCH); bandG(lo.chrome, 0.806, 0.842, -2.30, 0.004, 0x2a0a0e, 5);
    { sweep(fx.tail, both(rearLoop(0.824, -2.31, 0.0065)).map((q) => q.p), [0.0055, 0.0025], RED, 4, { up: [0, 1, 0] });
      for (const y of [0.8115, 0.8365]) sweep(fx.brake, both(rearLoop(y, -2.33, 0.0062, 8)).map((q) => q.p), [0.0017, 0.0013], RED, 3, { up: [0, 1, 0] });
      for (const s of [1, -1]) for (const P of [[[-2.305, 0.827], [-2.262, 0.8355], [-2.22, 0.8415], [-2.178, 0.8455], [-2.14, 0.8475]], [[-2.305, 0.821], [-2.281, 0.8035], [-2.257, 0.783], [-2.236, 0.761], [-2.219, 0.738]]]) {
        ribbon(chrome, P.map(([z, y]) => sideP(s, z, y, 0.004)), 0.017, BCH);
        ribbon(fx.tail, P.map(([z, y]) => sideP(s, z, y, 0.0065)), 0.006, RED);
        { const e = sideP(s, P[4][0], P[4][1], 0.0065), f = sideP(s, P[3][0], P[3][1], 0.0065), t = nrm(sub(e.p, f.p)), w = nrm(cross(e.n, t)); tri(fx.tail, add(e.p, mul(w, 0.003)), add(e.p, mul(t, 0.03)), sub(e.p, mul(w, 0.003)), RED, e.n);
          const e2 = sideP(s, P[4][0], P[4][1], 0.004); tri(chrome, add(e2.p, mul(w, 0.0085)), add(e2.p, mul(t, 0.042)), sub(e2.p, mul(w, 0.0085)), BCH, e2.n); }
      } }
    //  뒷면 모서리 Y: 블레이드 끝에서 아래 바깥으로 갈라지는 갈래 (U 테 헌치 위 · 검은 크롬 받침 + 빨간 빛 + 화살촉) — 뒤에서 봐도 Y 램프
    for (const s of [1, -1]) { const P = [[0.652, 0.812], [0.712, 0.775], [0.774, 0.735]].map(([x, y]) => [s * x, y]), Q = [[0.645, 0.8185], [0.668, 0.802], [0.712, 0.775], [0.768, 0.739]].map(([x, y]) => [s * x, y]);
      aurStrip(chrome, RR, P, 0.024, 0.0025, BCH, 8); aurStrip(fx.tail, RR, Q, 0.0085, 0.0062, RED, 8);
      { const e = RR(s * 0.768, 0.739), dx = s * 0.056, dy = -0.036, l = Math.hypot(dx, dy), t = [dx / l, dy / l, 0], w = [-t[1], t[0], 0], b = add(e, [0, 0, -0.0062]); tri(fx.tail, add(b, mul(w, 0.0045)), add(b, mul(t, 0.03)), sub(b, mul(w, 0.0045)), RED, [0, 0, -1]); } }
    // 가운데 금 크레스트 (블레이드 위 보석처럼) · 빛나는 다이아 (emb)
    { const P = crestAt(chrome, [0, 0.824, z0 - 0.0095], [0, 0, -1], 0.0135, GOLD); quad(fx.emb, P(0, 0.007, 0.0068), P(0.004, -0.0025, 0.0068), P(0, 0, 0.0068), P(-0.004, -0.0025, 0.0068), EMB, [0, 0, -1]); }
    // 디퓨저 (카본 경사 천장 · 세로 핀 10 — 앞은 천장에 붙고 뒤로 갈수록 깊음 · 쐐기 옆 판 · 티타늄 볼트) + F1 식 안개등 (tail)
    //  카본 천장(바깥 둘 ramp · 가운데 통로 cramp · 폭 ±0.79 — 헌치 밑으로 숨어 옆에서 상자로 안 보임) · 핀 넷(±0.455 · ±0.625) · 통로 벽 둘(±0.285 — 뒤 끝에서 배기 베젤 옆 0.47 까지 솟아 감싸고 뒷전에 금 선) ·
    //  쐐기 옆 판 · 티타늄 볼트 · 통로 안 베젤 밑 F1 식 안개등 (tail)
    const DFIN = [-0.625, -0.455, -XW, XW, 0.455, 0.625];
    { const zs = Array.from({ length: 11 }, (_, i) => lerp(DZA, DZB, i / 10)), cc = (i, j) => [matte, (i + j) % 2 ? 0x141518 : 0x1b1d20];
      for (const sx of [1, -1]) grid(zs.map((z) => [XW, 0.455, 0.625, DXW].map((x) => [sx * x, ramp(z), z])), null, false, cc, () => [0, -0.9, -0.4]);
      grid(zs.map((z) => [-XW, -0.14, 0, 0.14, XW].map((x) => [x, cramp(z), z])), null, false, cc, () => [0, -0.9, -0.4]);
      const fin = (x, th, top, col, sw = 0.03) => matte.add(aurShape([...top, [DZB + sw, fBot(DZB + sw)], [DZA + 0.03, DYA - 0.001]], th, 'zy', 0.0015), mtx(x - th / 2, 0, 0), col);
      const topR = (z1) => Array.from({ length: 6 }, (_, i) => { const z = lerp(DZA + 0.03, z1, i / 5); return [z, ramp(z) + 0.002]; });
      for (const x of DFIN) if (Math.abs(x) > XW) fin(x, 0.012, topR(DZB), 0x1c1e22);
      for (const sx of [1, -1]) { fin(sx * XW, 0.014, [...topR(-2.30), [-2.325, 0.40], [-2.343, 0.466], [DZB, 0.472]], 0x16171a, 0);
        sweep(chrome, [[sx * (XW + 0.0072), 0.468, DZB + 0.002], [sx * (XW + 0.0072), 0.36, DZB + 0.002], [sx * (XW + 0.0072), fBot(DZB) + 0.006, DZB + 0.002]], 0.0026, GOLD, 4); }
      //  옆 판: 위 = 차체 밑면 · 아래 끝은 핀처럼 뒤로 솟음 (뒤 바퀴 뒤에서 상자처럼 보이지 않게)
      for (const s of [1, -1]) { const zs2 = [-1.95, -2.05, -2.16, -2.28, -2.36, DZB], pts = zs2.map((z) => [z, Math.max(ramp(z) + 0.02, Math.min(B.y0(z) + 0.012, 0.412))]);
        gloss.add(aurShape([...pts, [DZB + 0.03, fBot(DZB + 0.03) - 0.004], [-2.2, fBot(-2.2) - 0.004], [-1.95, ramp(-1.95) + 0.012]], 0.012, 'zy', 0.003), mtx(s > 0 ? DXW - 0.012 : -DXW, 0, 0), CB);
        for (const [z, y] of [[-2.16, 0.27], [-2.3, 0.3]]) discA(metal, [s * (DXW + 0.0035), y, z], [s, 0, 0], 0.0075, 0x8f97a3, 6); }
      chrome.box(-0.022, 0.25, DZB - 0.002, 0.022, cramp(DZB), DZB + 0.022, CHR); fx.tail.box(-0.014, 0.26, DZB - 0.008, 0.014, 0.318, DZB - 0.002, RED);
      lo.gloss.box(-0.86, 0.2, DZB, 0.86, 0.40, DZA - 0.13, CB); }

    // ----- 실내 (위에서 다 보임): 바닥 · 도어 트림 · 금 테 · 뒤 격벽 · 대시 · 화면 · 송풍구 · 센터 콘솔 · 시트 넷 · 핸들 -----
    const xw = (z) => hx(z) - 0.012, FLY = 0.245, zz = [CZ0 + 0.003, -1.485, -1.46, -1.42, -1.37, -1.3]; for (let z = -1.17; z < 0.78; z += 0.13) zz.push(z); zz.push(0.86, CZ1);
    { const P = zz.map((z) => [-1, -0.5, 0, 0.5, 1].map((k) => [k * (xw(z) - 0.01), FLY, z])); grid(P, null, false, () => [matte, CARP], () => [0, 1, 0]); }
    for (const s of [1, -1]) {
      // 도어 트림: 바닥 카펫 → 코냑 가죽(아래 · 가운데) → 금 선 → 카본 윗띠 · 안쪽을 봄
      const P = zz.map((z) => { const x = s * xw(z), yt = rimY(z) - 0.004; return [FLY, 0.4, 0.58, yt - 0.075, yt - 0.06, yt].map((y) => [x, y, z]); });
      grid(P, null, false, (i, j) => [j < 2 ? matte : j === 2 ? coat : j === 3 ? chrome : gloss, j === 0 ? CARP : j === 1 ? ALC : j === 2 ? COG3 : j === 3 ? GOLDD : CB], () => [-s, 0, 0]);
      // 테 덮개 (트림 위 → 차체 테) · 금 테 관
      grid(zz.map((z) => [xw(z), hx(z) + 0.004].map((x) => [s * x, rimY(z) - 0.002, z])), null, false, () => [gloss, CB], () => [0, 1, 0]);
      sweep(chrome, zz.map((z) => [s * (hx(z) + 0.002), rimY(z) + 0.002, z]), [0.006, 0.0045], GOLD, 5);
      // 팔걸이 · 금 손잡이 · 앰비언트 빛
      sweep(coat, [0.62, 0.35, 0.05, -0.2].map((z) => [s * (xw(z) - 0.03), 0.6, z]), [0.026, 0.024], COG, 6, { up: [0, 1, 0] });
      sweep(chrome, [0.45, 0.32].map((z) => [s * (xw(z) - 0.016), 0.68, z]), 0.0055, GOLD, 5);
      sweep(fx.amb, zz.filter((_, i) => i % 3 === 0).map((z) => [s * (xw(z) - 0.004), rimY(z) - 0.08, z]), 0.0035, LN, 3);
    }
    { const X = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((k) => k * 0.598); grid([X.map((x) => [x, FLY, CZ0 + 0.004]), X.map((x) => [x, 0.8, CZ0 + 0.004]), X.map((x) => [x, B.topR(CZ0, x) - 0.004, CZ0 + 0.004])], null, false, (i) => [i ? coat : matte, i ? COG3 : ALC], () => [0, 0, 1]);
      sweep(chrome, [-0.58, -0.2, 0.2, 0.58].map((x) => [x, B.topR(CZ0, x) + 0.002, CZ0 + 0.002]), [0.005, 0.004], GOLD, 5); }
    // 대시: 유리 밑에서 운전자 쪽으로 · 둥근 입술 · 카본 앞면 · 금 선 · 터빈 송풍구 · 계기판 후드
    { const yd = (x) => 0.868 - 0.03 * (x / 0.7) ** 2, top0 = (x) => Math.min(B.topR(CZ1, x), 0.86) - 0.004, xe = (z) => Math.min(xw(Math.min(z, CZ1 - 0.001)), 0.79) + 0.004;
      const prof = [[CZ1 + 0.03, (x) => top0(x) - 0.002], [CZ1, top0], [0.82, (x) => lerp(top0(x), yd(x), 0.5)], [0.7, yd], [0.63, (x) => yd(x) + 0.002], [0.6, (x) => yd(x) - 0.006], [0.585, (x) => yd(x) - 0.03],
        [0.58, () => 0.76], [0.585, () => 0.68], [0.62, () => 0.62], [0.7, () => 0.56], [0.85, () => 0.5], [CZ1, () => 0.47]];
      const C = [ALC, ALC, ALC, ALC, ALC, ALC, CB, CB, CB, CARP, CARP, CARP];
      const P = prof.map(([z, f]) => Array.from({ length: 13 }, (_, c) => { const x = (c / 6 - 1) * xe(z); return [x, f(x), z]; }));
      grid(P, null, false, (i) => [i >= 6 && i < 9 ? gloss : matte, C[i]], (p) => [0, p[1] > 0.7 ? 1 : 0, -1]);
      sweep(chrome, [-0.74, -0.3, 0, 0.3, 0.74].map((x) => [x, yd(x) - 0.004, 0.592]), 0.0035, GOLD, 4);
      sweep(fx.amb, [-0.74, 0, 0.74].map((x) => [x, yd(x) - 0.03, 0.583]), 0.003, LN, 3);
      for (const s of [1, -1]) { const p = [s * 0.66, 0.73, 0.578], a = [0, 0, -1]; ringBand(chrome, p, a, [[0.038, 0.0], [0.041, 0.007], [0.033, 0.009]], GOLD, 16, a); discA(matte, add(p, [0, 0, -0.003]), a, 0.034, 0x0a0a0c, 14);
        for (let k = 0; k < 6; k++) { const q = k / 6 * TAU; sweep(matte, [add(p, [Math.cos(q) * 0.007, Math.sin(q) * 0.007, -0.005]), add(p, [Math.cos(q + 0.55) * 0.031, Math.sin(q + 0.55) * 0.031, -0.005])], [0.0022, 0.006], 0x2a2c30, 4); } }
      gloss.add(aurShape([[0.6, 0.935], [0.63, 0.945], [0.68, 0.94], [0.73, 0.9], [0.75, 0.86], [0.66, 0.86], [0.645, 0.925], [0.615, 0.93]], 0.24, 'zy', 0.006), mtx(0.40 - 0.12, 0, 0), CB);
      matte.box(-0.76, FLY, CZ1 - 0.01, 0.76, 0.48, CZ1 + 0.01, CARP); }
    // 화면 자리 (efx.screens — 꺼지면 검은 유리): 계기판 = 운전석 앞 후드 아래 · 가운데 = 대시 위 떠 있는 판
    const SCR = [{ id: 'cluster', p: [0.40, 0.902, 0.636], w: 0.2, h: 0.075, rx: -0.5 }, { id: 'center', p: [0, 0.912, 0.652], w: 0.26, h: 0.1, rx: -0.42 }];
    for (const S of SCR) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(S.rx, Math.PI, 0, 'YXZ')), nB = new V3(0, 0, -1).applyQuaternion(q), atS = (d) => new V3(...S.p).addScaledVector(nB, d);
      chrome.add(new THREE.BoxGeometry(S.w + 0.006, S.h + 0.006, 0.006), new THREE.Matrix4().compose(atS(0.0045), q, new V3(1, 1, 1)), 0x05070b);
      chrome.add(new THREE.BoxGeometry(S.w + 0.014, S.h + 0.014, 0.004), new THREE.Matrix4().compose(atS(0.0075), q, new V3(1, 1, 1)), S.id === 'center' ? GOLDD : 0x3a3c40);
      if (S.id === 'center') sweep(gloss, [atS(0.02).toArray(), [0, 0.85, 0.7]], 0.012, CB, 6);
    }
    // 센터 콘솔: 대시 → 뒷좌석 앞 카본 등뼈 · 금 테 · 변속 셀렉터 · 시동 버튼
    { gloss.add(aurShape([[0.6, FLY], [0.6, 0.6], [0.45, 0.6], [0.1, 0.575], [-0.6, 0.55], [-0.95, 0.53], [-0.97, FLY]], 0.18, 'zy', 0.01), mtx(-0.09, 0, 0), CB);
      for (const s of [1, -1]) sweep(chrome, [[s * 0.098, 0.604, 0.58], [s * 0.098, 0.602, 0.4], [s * 0.098, 0.582, 0.05], [s * 0.098, 0.556, -0.6], [s * 0.098, 0.536, -0.95]], 0.0032, GOLD, 4);
      coat.add(aurShape([[0.2, 0.585], [0.2, 0.59], [-0.55, 0.562], [-0.55, 0.557]], 0.13, 'zy', 0.006), mtx(-0.065, 0, 0), COG);
      sweep(chrome, [[0, 0.578, -0.18], [0, 0.63, -0.19]], 0.007, 0x9a9fa6, 6); ball(chrome, 0, 0.64, -0.192, 0.022, 0.018, 0.03, GOLD, 10);
      { const p = [0, 0.592, 0.05]; ringBand(chrome, p, [0, 1, 0], [[0.018, 0.0], [0.018, 0.008]], GOLD, 12, 'out'); discA(chrome, add(p, [0, 0.009, 0]), [0, 1, 0], 0.017, 0x7a0d12, 12); } }
    // 시트: 다이아몬드 퀼팅 코냑 가죽 · 옆 받침 · 카본 등판 · 금 스티치 (앞 버킷 · 뒤 낮은 등받이 — 뒷머리는 페어링 받침에)
    function seat(xc, hz, rear) {
      const dz = hz + 0.3, w = rear ? 0.4 : 0.42, ins = 0.115;
      // 방석
      quiltP((u, v) => [xc + lerp(-ins, ins, u), 0.432 - 0.008 * Math.sin(Math.PI * u) + 0.01 * sstep(0.85, 1, v), lerp(-0.4, -0.03, v) + dz], () => [0, 1, 0], 0.006, 3, 4);
      coat.box(xc - w / 2 + 0.02, 0.3, -0.42 + dz, xc + w / 2 - 0.02, 0.43, -0.02 + dz, COG3);
      for (const s of [1, -1]) sweep(coat, [-0.03, -0.15, -0.3, -0.42].map((z, i) => [xc + s * (ins + 0.045), 0.462 + (i === 0 ? -0.01 : 0), z + dz]), [0.045, 0.04], COG2, 5, { up: [0, 1, 0] });
      sweep(coat, [-ins - 0.02, 0, ins + 0.02].map((x) => [xc + x, 0.43, -0.02 + dz]), 0.026, COG2, 6);
      // 등받이: 뒤로 기운 등뼈 (아래 → 위) — 뒷좌석은 격벽(z −1.50) 앞에서 끝남
      const H = rear ? 0.95 : 1.12, zt = rear ? -0.53 : -0.62, spine = (t) => [lerp(-0.43, zt, t) + dz, lerp(0.45, H, t)], tn = nrm([0, Math.sin(0.27), Math.cos(0.27)]);
      const shell = [[-0.405, 0.31], ...[0, 0.5, 1].map((t) => { const [z, y] = spine(t); return [z - dz - 0.004, y]; }), ...[1, 0.5, 0].map((t) => { const [z, y] = spine(t); return [z - dz - 0.06, y - (t === 1 ? 0 : 0.01)]; }), [-0.49, 0.31]];
      gloss.add(aurShape(shell.map(([z, y]) => [z + dz, y]), w - 0.05, 'zy', 0.012), mtx(xc - (w - 0.05) / 2, 0, 0), CB);
      quiltP((u, v) => { const [z, y] = spine(lerp(0.08, 0.92, v)); return [xc + lerp(-ins, ins, u), y, z + 0.012 + 0.012 * Math.sin(Math.PI * u)]; }, () => tn, 0.004, 3, rear ? 4 : 5);
      for (const s of [1, -1]) sweep(coat, [0.05, 0.35, 0.65, 0.95].map((t) => { const [z, y] = spine(t); return [xc + s * (ins + 0.045), y, z + 0.035 - 0.02 * t]; }), [0.046, 0.04], COG2, 5);
      for (const s of [1, -1]) sweep(chrome, [0.1, 0.5, 0.9].map((t) => { const [z, y] = spine(t); return [xc + s * (ins + 0.004), y, z + 0.022]; }), 0.0022, GOLD, 3);
      sweep(chrome, [-ins, 0, ins].map((x) => [xc + x, 0.442, -0.405 + dz]), 0.0022, GOLD, 3);
      if (!rear) { ball(coat, xc, H + 0.075, -0.645 + dz, 0.115, 0.07, 0.05, COG2, 9); ball(coat, xc, H + 0.075, -0.632 + dz, 0.09, 0.05, 0.04, COG, 8); discA(chrome, [xc, H + 0.08, -0.589 + dz], nrm([0, 0.15, 1]), 0.014, GOLD, 4); }
      lo.coat.box(xc - w / 2, 0.3, -0.42 + dz, xc + w / 2, 0.45, -0.02 + dz, COG); lo.coat.box(xc - w / 2, 0.45, zt - 0.03 + dz, xc + w / 2, H, zt + 0.09 + dz, COG2);
    }
    for (const x of [0.4, -0.4]) { seat(x, -0.3, false); seat(x, -1.22, true); }
    // 핸들: 04_motion.js WHEEL.sedan 고리 그대로 (손이 이 고리를 잡음) — D자 · 카본 윗부분 + 코냑 손잡이 · 12시 금 표시 · 바퀴살 셋 · 금 허브 · 패들 · 기둥
    { const W0 = [0.4, 0.98, 0.42], Tq = -0.45, ct = Math.cos(Tq), st = Math.sin(Tq), wp = (x, y, z) => [W0[0] + x, W0[1] + y * ct - z * st, W0[2] + y * st + z * ct], rr = 0.17;
      const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, k) => { const a = lerp(a0, a1, k / n); return wp(Math.cos(a) * rr, Math.sin(a) * rr, 0); });
      const yb = Math.sin(-0.95) * rr, xb = Math.cos(-0.95) * rr, back = nrm(sub(wp(0, 0, -1), wp(0, 0, 0)));
      sweep(coat, arc(1.05, -0.95, 9), 0.02, COG3, 7); sweep(coat, arc(Math.PI - 1.05, Math.PI + 0.95, 9), 0.02, COG3, 7);
      sweep(gloss, arc(1.05, Math.PI - 1.05, 6), 0.02, CB, 7);
      sweep(gloss, [wp(xb, yb, 0), wp(xb * 0.4, yb - 0.004, 0), wp(-xb * 0.4, yb - 0.004, 0), wp(-xb, yb, 0)], [0.016, 0.022], CB, 7);
      sweep(chrome, arc(Math.PI / 2 - 0.06, Math.PI / 2 + 0.06, 2).map((p) => add(p, mul(back, 0.004))), 0.0215, GOLD, 7);
      for (const s of [1, -1]) sweep(gloss, [wp(s * 0.045, 0.0, 0.012), wp(s * 0.1, -0.006, 0.006), wp(s * 0.152, -0.01, 0)], [0.012, 0.022], CB, 5);
      sweep(gloss, [wp(0, -0.04, 0.012), wp(0, -0.1, 0.006), wp(0, yb + 0.012, 0)], [0.012, 0.03], CB, 5);
      { const g = new THREE.CylinderGeometry(0.05, 0.056, 0.04, 6); g.rotateX(Math.PI / 2); gloss.add(g, new THREE.Matrix4().compose(new V3(...wp(0, 0, 0.014)), new THREE.Quaternion().setFromEuler(new THREE.Euler(Tq, 0, 0)), new V3(1, 1, 1)), CB); }
      discA(chrome, wp(0, 0.004, -0.0075), back, 0.017, GOLD, 4);
      for (const s of [1, -1]) sweep(chrome, [wp(s * 0.07, 0.03, 0.045), wp(s * 0.13, 0.04, 0.05), wp(s * 0.155, 0.01, 0.052)], [0.005, 0.016], 0xb9bec5, 4);
      sweep(gloss, [wp(0, 0, 0.04), [0.4, 0.93, 0.56], [0.4, 0.88, 0.62]], 0.03, 0x141517, 8); }

    // ----- 캘리퍼 (차체에 고정 · 바로 위 — 조향 축 가까이라 앞바퀴를 꺾어도 휠 날 뒤 · 금 · AURELION 글자) -----
    for (const [x, y, z] of wheels) {
      const s = Math.sign(x), xo = x + s * 0.079, a0 = Math.PI / 2 - 0.28, a1 = Math.PI / 2 + 0.28, P = [];
      for (let k = 0; k <= 5; k++) { const a = lerp(a0, a1, k / 5); P.push([z + Math.cos(a) * 0.214, y + Math.sin(a) * 0.214]); }
      for (let k = 5; k >= 0; k--) { const a = lerp(a0, a1, k / 5); P.push([z + Math.cos(a) * 0.135, y + Math.sin(a) * 0.135]); }
      chrome.add(aurShape(P, 0.017, 'zy', 0.004), mtx(s > 0 ? xo - 0.017 : xo, 0, 0), GOLD);
      const r0 = 0.175, h = 0.012, str = 'AURELION', Wt = textW(str, h, 0.3), xs = xo + s * 0.0048;
      const place = (u, v) => { const a = Math.PI / 2 + s * (u - Wt / 2) / r0, rr = r0 - h / 2 + v; return [xs, y + Math.sin(a) * rr, z + Math.cos(a) * rr]; };
      text(chrome, str, h, place, () => [s, 0, 0], 0x2a2216, 0.0022, 0, 0.3);
    }

    // ----- 액티브 리어 윙 (v41.3 공력 개편 — 「크고 투박한 판」 → 얇고 넓은 카본 블레이드 · 피벗 = 기둥 뿌리 [0, 0.975, −1.97]) -----
    //  익형 시위 0.29 · 두께 2.2 cm(뒷전은 날카롭게) · 폭 1.86 m(엔드플레이트가 차체 옆선 안) · 끝으로 갈수록 3.5 cm 뒤로 · 1.2 cm 아래로 휜 날 ·
    //  윗면 카본 트윌 · 샴페인 금 거니 립 · 셋째 브레이크등 · 얇은 칼날 엔드플레이트(금 윗선) · 가는 금 스완넥 둘(위에서 날개를 잡음 · 뿌리 0.24 m 는 페어링 속 —
    //  08_vehicle_eps.js 가 고속 · 제동 때 0.2 m 들어 올리고 기울이면 드러남) — 쉴 때 윗면 1.04 m · 뒷머리 상자(z −1.46 앞)와 60 cm 넘게 떨어짐
    const PV = [0, 0.975, -1.97], WTOP = 1.04, SPAN = 0.93, Lw = ([z, y]) => [z - PV[2], y - PV[1]];
    const foil0 = aurAirfoil(0.29, 0.075, 0.05, 0.4, 10), fMax = Math.max(...foil0.slice(0, 11).map((p) => p[1])), FOIL = foil0.map(([z, y]) => [z - 0.305, y + (WTOP - PV[1]) - fMax]);
    const wing = { pivot: PV, gloss: new VB(), chrome: new VB(), fx: { brake2: new VB() } }, NF = FOIL.length, yTE = FOIL[10][1], zTE = FOIL[10][0];
    const wSec = (x, k) => { const t = (x / SPAN) ** 2, [z, y] = FOIL[k]; return [x, y - 0.012 * t, z - 0.035 * t]; };   // 날 단면 점 (x 에서 · 익형 k 번째)
    { const NS = 56, xs = Array.from({ length: NS + 1 }, (_, i) => lerp(-SPAN, SPAN, i / NS)), CW = [0x101114, 0x1e2024];
      const up = xs.map((x) => Array.from({ length: 11 }, (_, k) => wSec(x, k))), lo = [0, 7, 14, 21, 28, 35, 42, 49, 56].map((i) => [10, ...Array.from({ length: NF - 11 }, (_, q) => 11 + q), 0].map((k) => wSec(xs[i], k)));
      grid(up, null, false, (i, k) => [wing.gloss, ((i + k) & 3) < 2 ? CW[0] : CW[1]], () => [0, 1, 0]);
      grid(lo, null, false, () => [wing.gloss, 0x101113], () => [0, -1, 0]);
      for (const s of [1, -1]) { const R = [...Array(NF).keys()].map((k) => wSec(s * SPAN, k)), c = mul(R.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / NF); for (let k = 0; k < NF; k++) tri(wing.gloss, c, R[k], R[(k + 1) % NF], CB, [s, 0, 0]); }
      //  금 거니 립 (뒷전 윗면 1.1 cm) · 가운데 셋째 브레이크등 (립 뒷면)
      const te = xs.filter((_, i) => i % 2 === 0).map((x) => wSec(x, 10)); grid([te.map((p) => add(p, [0, -0.002, 0.004])), te.map((p) => add(p, [0, 0.011, 0.002]))], null, false, () => [wing.chrome, GOLD], () => [0, 0.3, 1]);
      grid([te.map((p) => add(p, [0, 0.011, 0.002])), te.map((p) => add(p, [0, 0.011, -0.0035]))], null, false, () => [wing.chrome, GOLD], () => [0, 1, 0]);
      grid([te.map((p) => add(p, [0, -0.002, -0.0015])), te.map((p) => add(p, [0, 0.011, -0.0035]))], null, false, () => [wing.chrome, GOLDD], () => [0, 0, -1]);
      const tb = te.filter((p) => Math.abs(p[0]) <= 0.19); grid([tb.map((p) => add(p, [0, 0.0015, -0.004])), tb.map((p) => add(p, [0, 0.0085, -0.0055]))], null, false, () => [wing.fx.brake2, RED], () => [0, 0, -1]);
      //  간략: 단면 넷 · 익형 점 셋에 하나
      const L = new VB(); grid([-SPAN, -0.3, 0.3, SPAN].map((x) => FOIL.map((_, k) => wSec(x, k)).filter((_, k) => k % 2 === 0)), null, true, () => [L, CB], (p) => [0, p[1] - (WTOP - PV[1] - 0.01), 0]); wing.gloss.lo = L; }
    //  칼날 엔드플레이트: 끝 단면을 감싸고 뒤 위로 뾰족 · 두께 6 mm · 금 윗선 · 티타늄 볼트 둘
    const tip = (k) => wSec(SPAN, k), tLE = tip(0), tTE = tip(10), yc = (tLE[1] + tTE[1]) / 2;
    const EP = [[tLE[2] + 0.02, yc - 0.026], [tLE[2] + 0.028, yc + 0.008], [tLE[2] + 0.005, yc + 0.026], [tTE[2] - 0.005, yc + 0.05], [tTE[2] - 0.032, yc + 0.064], [tTE[2] - 0.026, yc + 0.034], [tTE[2] - 0.006, yc - 0.036], [tLE[2] - 0.09, yc - 0.036]];
    for (const s of [1, -1]) { wing.gloss.add(aurShape(EP, 0.006, 'zy', 0.0015), mtx(s > 0 ? SPAN : -SPAN - 0.006, 0, 0), CB);
      sweep(wing.chrome, [EP[1], EP[2], EP[3], EP[4]].map(([z, y]) => [s * (SPAN + 0.003), y + 0.0015, z]), [0.0042, 0.0018], GOLD, 4, { up: [1, 0, 0] });
      for (const k of [3, 7]) { const p = tip(k); discA(wing.chrome, [s * (SPAN + 0.0078), p[1], p[2]], [s, 0, 0], 0.0055, 0x8f97a3, 6); } }
    // 가는 금 스완넥 기둥 둘 (페어링 위 뿌리 → 활처럼 위로 → 날개 윗면 35 % 지점을 위에서 잡음 · 날개 위 금 발판)
    const PYL = [[-1.97, 0.735], [-1.97, 0.86], [-1.97, 0.975], [-1.975, 1.03], [-1.995, 1.075], [-2.03, 1.10], [-2.08, 1.112], [-2.14, 1.108], [-2.19, 1.088], [-2.215, 1.066], [-2.226, 1.042]];
    { const L = [], R = [];
      for (let i = 0; i < PYL.length; i++) { const a = PYL[Math.max(0, i - 1)], b = PYL[Math.min(PYL.length - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, w = lerp(0.046, 0.022, clamp(i / (PYL.length - 1) * 1.5 - 0.25, 0, 1)) / 2; L.push([PYL[i][0] - dy / l * w, PYL[i][1] + dz / l * w]); R.push([PYL[i][0] + dy / l * w, PYL[i][1] - dz / l * w]); }
      const out = [...L, ...R.reverse()].map(Lw), Lo = new VB();
      for (const s of [1, -1]) { wing.chrome.add(aurShape(out, 0.014, 'zy', 0.002), mtx(s * 0.40 - 0.007, 0, 0), GOLD); Lo.add(aurShape(out.filter((_, i) => i % 3 === 0), 0.014, 'zy', 0), mtx(s * 0.40 - 0.007, 0, 0), GOLD);
        const ft = Lw([-2.226, 0]), yf = wSec(0.4, 4)[1]; wing.chrome.add(aurShape([[ft[0] + 0.03, yf - 0.002], [ft[0] - 0.035, yf - 0.002], [ft[0] - 0.02, yf + 0.008], [ft[0] + 0.015, yf + 0.008]], 0.03, 'zy', 0.002), mtx(s * 0.40 - 0.015, 0, 0), GOLD); }
      wing.chrome.lo = Lo; }
    // 기둥 받침 금 고리 (페어링 위 · 고정)
    for (const s of [1, -1]) { const y = fPt(1, -1.97, 0)[1] + 0.002, P = []; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; P.push([s * 0.40 + Math.cos(a) * 0.026, y, -1.97 + Math.sin(a) * 0.045]); } sweep(chrome, P, [0.006, 0.004], GOLD, 5, { closed: true, up: [0, 1, 0] }); discA(matte, [s * 0.40, y + 0.001, -1.97], [0, 1, 0], [0.02, 0.04], DK, 12, [[1, 0, 0], [0, 0, 1]]); }

    // ----- 거리 단계 짝 -----
    body.lo = lo.body; matte.lo = lo.matte; gloss.lo = lo.gloss; coat.lo = lo.coat; sglass.lo = lo.sglass; chrome.lo = lo.chrome; metal.lo = false;
    // 레벨 파츠용 표면 정보
    const surf = { B, FR, HL, TP, RR, SD, side, sideP, topP, rearLoop, both, hx, rimY, fPt, fN, FXm, FW, FP, GL, GY, GZ0, GZ1, LOW, UPP, HU, LENS, STEM, CIp, SIp, INF, intD, INTH, forgedRim, INTP, INTO, INLO, GQ, SC_T, SC_B, wheels, WR, WW: 0.28, WX, ZF, ZR, arF, arR,
      wing: { PV, FOIL, EP, yTE, zTE, span: SPAN, epX: SPAN + 0.006, PYL, wSec }, mir: { x0: 0.85, x1: 1.075, MIR }, z0, z1: B.z1, CZ0, CZ1, FE, deckY, FLB,
      ZFa, XO, YO, FA, exh: EXH, dif: { zA: DZA, zB: DZB, yA: DYA, yB: DYB, xw: DXW, xc: XW, ramp, bot: fBot, fins: DFIN, ext: [-0.71, -0.54, -0.37, 0.37, 0.54, 0.71] },
      GOLD, CHR, CB, CB2, DK, HLC, EMB, RED, LN, AMB, WHITE: WH, TIc, crestAt, text, textW, sweep, ribbon, ringBand, discA, meshArea, polyUV, rrect, pl, bezPath, cr3, tri, quad };
    return { body, matte, gloss, chrome, metal, coat, sglass, fx, mov: { wing }, wheel: tyreGeo(WR), rim: rimGeo(GOLD), wheels, wr: WR,
      efx: { kind: 'aurelion', screens: SCR, under: { w: 1.9, l: 4.55, z: 0.06 }, beams: beam, trail: { y: 0.6, z0: -2.1, z1: 1.9, x: 1.04 } }, surf };
  }
  VehModels.register('sedan_aurelion', () => build(VSKINS.sedan_aurelion));
})();
