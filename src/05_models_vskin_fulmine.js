// ============================================================
// 05_models_vskin_fulmine.js — FULMINE R (엡실론 V006 · 오픈 슈퍼카 · 세단 바탕 · kind 'fulmine') — v41
//  · 승인 시안(fulmine_concept_v2) 그대로: 낮은 쐐기 차체(1.18 m) · 지붕 없는 2+2 (헬멧이 낮은 앞유리 위로 나오는 것이 맞음 — 닫힌 지붕은 머리를 자름)
//  · 차체 = CoupeKit.Body 단면 로프트 · 도색 차체(body 묶음 · 정점 색 흰색 — 05_models_vpaint.js 가 색 · 고급 도색 · 무늬를 그림)
//    문 오목면(scallop)이 뒤로 갈수록 깊어져 뒷바퀴 앞 흡입구가 됨 — v41.3 공기 길 개편: 차체 로프트를 실제로 뚫고(cutHole) 닫힌 공동(pocket)을 지음
//    (6.5 cm 공동 · 라디에이터 면 · 가로 카본 날(빨간 앞날)) · 앞바퀴 뒤 배출 아가미 · 엉덩이 배출구 · 에어 커튼도 진짜 구멍(기운 카본 날) · 카본 사이드 스커트 날
//  · 뒷좌석 뒤 낮은 롤 후프(1.13 m · 공기 흡입구 · 열 변색 티타늄 테)가 낮은 엔진 덮개 양옆 지느러미(버트레스)로 흘러 꼬리 끝까지 · 가운데 루버 카본 덮개(선 날 · 빨간 줄)
//  · 뒤(2026-12-21 낮추고 압축): 꼬리 끝 0.90 m(전 1.045) · 뒤 덮개는 거의 평평하게 내려감 · 뒤 오버행 10 cm 짧게 · 꼬리 면은 11 cm 띠뿐
//    꼬리 끝 아래는 10 cm 안으로 들어간 홈(차체 홈 — CoupeKit notch · 아래로 좁은 사다리꼴) · 양 모서리는 차체색 엉덩이가 범퍼까지 감쌈
//    액티브 리어 윙(v41.3 · mov.wing): 지느러미 뒤 끝 카본 받침에서 솟는 스완넥 카본 기둥 + 크롬 램 · 2.2 cm 두께 넓은 카본 익형(능직 칸 · 끝으로 휨) · 빨간 거니 · 작은 끝판
//    빠르면 0.2 m 솟고 세게 밟으면 받침 구멍을 축으로 기울어 에어브레이크 · 보조 제동등 둘(날개 거니 · 덕테일 입술)
//  · 앞(v41.3 공격적으로): 크롬 테 가는 헤드램프(프로젝터 둘 · 긴 LED + 사선 셋 · 순차 호박색 방향등) · 보닛 S 덕트(날 · 크롬 입술 · 빨간 줄) · 번개 방패 엠블럼
//        정말 패인 가운데 입(10 cm · 라디에이터 가로 날 · 빨간 앞날 카본 가로 날) · 큰 바깥 흡입구 둘(12 cm 공동 · 기운 카본 날 넷 · 라디에이터 면)
//        날카로운 차체색 테와 송곳 날 · 카본 스플리터(빨간 앞날 · 뾰족한 끝판 · 카나드 둘) · 빨간 견인 고리
//  · 뒤: 꼬리 끝을 따라 꽉 찬 V 화살 셋 후미등(위아래 빛 안내선) → 바깥 끝에서 엉덩이로 꺾여 내려가는 빛 길 · 후진등 · 카본 덕테일 입술 · 가운데 번개 방패
//        검은 띠(크롬 FULMINE 글자) · 벌집 그물 · 번호판 · 그 아래 디퓨저와 배기가 한 덩어리: 카본 판 + 빨간 날 윗입술 + 날 여섯(차 밑 → 판 위)
//        가운데 칸에 열 변색 티타늄 2구 배기(이중 벽 · 칸막이)와 사이 F1 식 빨간 등 · 날 아래 끝은 바닥에서 뒤로 올라감 · 엉덩이 반사판 · 센서
//  · 바퀴(v41.3): 7 Y 살 단조 휠(건메탈 · 깎은 면 · 오목 · 빨간 핀라인 · 센터락) · 구멍 + 굽은 홈 디스크 · 'FR' 빨간 캘리퍼 · 글자 새긴 타이어
//  · 빛(fx): hl0 LED 선 + 사선 · hl1 프로젝터 · tail 화살 · brake 덕테일 제동등 · brake2 날개 제동등(mov) · emb 번개 · amb 실내 · amber 방향등 · 시동 순서는 08_vehicle_eps_fulmine.js
//    순차 점등: 같은 묶음 안에서 지은 순서대로 drawRange 를 늘려 그림(그리기 수가 늘지 않음 — efx.anim 이 차마다 onBeforeRender 로)
//  · 좌석 · 핸들 · 물리 · 충돌은 기본 세단 그대로 (앞유리는 고정 핸들 때문에 시안보다 20 cm 앞) · 실제 자동차 회사의 이름 · 로고 · 모양은 쓰지 않는다
// ============================================================
(() => {
  const K = VehModels.kit, { VB, mtx, tube, ball } = K, { mono, grid, aurShape, aurAirfoil, aurProj, aurN, aurPatch, aurRim, aurStrip, mixHex } = K.vs;
  const { Body, surf, ribbon, tyre, tyreLo, calipers, tri3, quad3, hexa, cylZ, latheX } = CoupeKit;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const _c = new THREE.Color();
  // 이미 지은 지오메트리(정점 색 포함)를 VB 에 그대로
  const merge = (vb, g) => { const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; for (let i = 0; i < P.length; i++) { vb.p.push(P[i]); vb.n.push(N[i]); vb.c.push(C[i]); } };
  // 마지막에 더한 정점들의 색을 위치로 (열 변색 티타늄)
  const grad = (vb, from, fn) => { for (let i = from; i < vb.p.length; i += 3) { _c.setHex(fn(vb.p[i], vb.p[i + 1], vb.p[i + 2])); vb.c[i] = _c.r; vb.c[i + 1] = _c.g; vb.c[i + 2] = _c.b; } };
  const TI = (k) => (k < 0.5 ? mixHex(0xd6b47a, 0x9a68c4, clamp(k, 0, 0.5) * 2) : mixHex(0x9a68c4, 0x3d74d6, clamp(k - 0.5, 0, 0.5) * 2));   // 밀짚 금색 → 보라 → 파랑
  const bez = (a, b, c, d, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } return o; };
  const inPoly = (Q, x, y) => { let c = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) { const a = Q[i], b = Q[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const quadUV = (Q) => (u, v) => [lerp(lerp(Q[0][0], Q[1][0], u), lerp(Q[3][0], Q[2][0], u), v), lerp(lerp(Q[0][1], Q[1][1], u), lerp(Q[3][1], Q[2][1], u), v)];
  // ---------- 획 글꼴 (칸 0~1) ----------
  const FONT = {
    F: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0, 0.52, 0.6, 0.52]], U: [[0, 1, 0, 0.18], [0, 0.18, 0.18, 0], [0.18, 0, 0.62, 0], [0.62, 0, 0.8, 0.18], [0.8, 0.18, 0.8, 1]],
    L: [[0, 1, 0, 0], [0, 0, 0.75, 0]], M: [[0, 0, 0, 1], [0, 1, 0.45, 0.42], [0.45, 0.42, 0.9, 1], [0.9, 1, 0.9, 0]], I: [[0.15, 0, 0.15, 1]],
    N: [[0, 0, 0, 1], [0, 1, 0.8, 0], [0.8, 0, 0.8, 1]], E: [[0, 0, 0, 1], [0, 1, 0.75, 1], [0, 0.5, 0.6, 0.5], [0, 0, 0.75, 0]],
    R: [[0, 0, 0, 1], [0, 1, 0.6, 1], [0.6, 1, 0.78, 0.84], [0.78, 0.84, 0.78, 0.66], [0.78, 0.66, 0.6, 0.5], [0.6, 0.5, 0, 0.5], [0.38, 0.5, 0.8, 0]],
    S: [[0.8, 1, 0.15, 1], [0.15, 1, 0, 0.84], [0, 0.84, 0, 0.64], [0, 0.64, 0.15, 0.5], [0.15, 0.5, 0.65, 0.5], [0.65, 0.5, 0.8, 0.36], [0.8, 0.36, 0.8, 0.16], [0.8, 0.16, 0.65, 0], [0.65, 0, 0, 0]],
    T: [[0, 1, 0.8, 1], [0.4, 1, 0.4, 0]], A: [[0, 0, 0.4, 1], [0.4, 1, 0.8, 0], [0.16, 0.4, 0.64, 0.4]],
    D: [[0, 0, 0, 1], [0, 1, 0.5, 1], [0.5, 1, 0.8, 0.72], [0.8, 0.72, 0.8, 0.28], [0.8, 0.28, 0.5, 0], [0.5, 0, 0, 0]],
    0: [[0, 0.15, 0, 0.85], [0, 0.85, 0.15, 1], [0.15, 1, 0.65, 1], [0.65, 1, 0.8, 0.85], [0.8, 0.85, 0.8, 0.15], [0.8, 0.15, 0.65, 0], [0.65, 0, 0.15, 0], [0.15, 0, 0, 0.15]],
    6: [[0.75, 1, 0.2, 1], [0.2, 1, 0, 0.8], [0, 0.8, 0, 0.15], [0, 0.15, 0.15, 0], [0.15, 0, 0.65, 0], [0.65, 0, 0.8, 0.15], [0.8, 0.15, 0.8, 0.38], [0.8, 0.38, 0.65, 0.52], [0.65, 0.52, 0, 0.52]],
  };
  const cw = (ch) => (ch === 'I' ? 0.3 : ch === ' ' ? 0.6 : ch === 'M' ? 0.9 : 0.8);
  //  글줄: at(u, v) → 3D 점 (u = 글줄 방향 m · v = 위 m · 가운데 정렬) · n = 보는 쪽 · h 글자 높이 · w 획 굵기 · gap 글자 사이(높이 배)
  function text(vb, str, at, n, h, w, col, gap = 0.3) {
    const tot = [...str].reduce((s, ch) => s + (cw(ch) + gap) * h, -gap * h); let u = -tot / 2;
    for (const ch of str) {
      for (const [a, b, c, d] of FONT[ch] || []) {
        const p = [u + a * h, (b - 0.5) * h], q = [u + c * h, (d - 0.5) * h], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, ex = dx / l * w / 2, ey = dy / l * w / 2, px = -ey, py = ex;
        const P = [[p[0] - ex + px, p[1] - ey + py], [q[0] + ex + px, q[1] + ey + py], [q[0] + ex - px, q[1] + ey - py], [p[0] - ex - px, p[1] - ey - py]].map(([x, y]) => at(x, y));
        quad3(vb, P[0], P[1], P[2], P[3], col, n);
      }
      u += (cw(ch) + gap) * h;
    }
  }
  // ---------- 투영면 도구 ----------
  //  볼록 다각형으로 자르기 (Sutherland–Hodgman)
  const clipC = (S, C) => {
    let sg = 0; for (let i = 0; i < C.length; i++) { const a = C[i], b = C[(i + 1) % C.length]; sg += a[0] * b[1] - b[0] * a[1]; } sg = Math.sign(sg) || 1;
    let out = S;
    for (let i = 0; i < C.length && out.length; i++) {
      const a = C[i], b = C[(i + 1) % C.length], side = (p) => sg * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])), inp = out; out = [];
      for (let k = 0; k < inp.length; k++) { const P = inp[k], Q = inp[(k + 1) % inp.length], sp = side(P), sq = side(Q); if (sp >= 0) out.push(P); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
    }
    return out;
  };
  //  다각형을 세로줄 X 로 자른 [아래, 위]
  const yr = (Q, X) => { let a = 1e9, b = -1e9; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if ((p[0] - X) * (q[0] - X) <= 0 && p[0] !== q[0]) { const y = p[1] + (q[1] - p[1]) * (X - p[0]) / (q[0] - p[0]); a = Math.min(a, y); b = Math.max(b, y); } } return [a, b]; };
  //  다각형 바닥 (볼록): 격자 칸을 다각형으로 잘라 표면에 붙임 (투영이 빗나간 칸은 건너뜀)
  function fillPoly(vb, f, poly, cell, off, col) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const nu = Math.max(1, Math.ceil((x1 - x0) / cell)), nv = Math.max(1, Math.ceil((y1 - y0) / cell)), cx = (x1 - x0) / nu, cy = (y1 - y0) / nv;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const x = x0 + i * cx, y = y0 + j * cy, c = clipC([[x, y], [x + cx, y], [x + cx, y + cy], [x, y + cy]], poly); if (c.length < 3) continue;
      const P = c.map(([X, Y]) => { const p = f(X, Y); return p && add(p, mul(f.ax, off)); }); if (!P.every((p) => p)) continue;
      for (let k = 1; k < P.length - 1; k++) tri3(vb, P[0], P[k], P[k + 1], col, f.ax);
    }
  }
  //  벌집 그물: 다각형 poly 안(cut 다각형들 밖)만 · r 칸 반지름 · off 표면에서 · w 굵기
  function honey(vb, f, poly, r, off, w, col, cut) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const ok = (p) => inPoly(poly, p[0], p[1]) && !(cut && cut.some((c) => inPoly(c, p[0], p[1]))), ax = f.ax;
    const seg = (a, b) => {
      if (!ok(a) || !ok(b)) return;
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, px = -dy / l * w / 2, py = dx / l * w / 2;
      const P = [[a[0] + px, a[1] + py], [b[0] + px, b[1] + py], [b[0] - px, b[1] - py], [a[0] - px, a[1] - py]].map(([X, Y]) => { const p = f(X, Y); return p && [p[0] + ax[0] * off, p[1] + ax[1] * off, p[2] + ax[2] * off]; });
      if (P.every((q) => q)) quad3(vb, P[0], P[1], P[2], P[3], col, ax);
    };
    const hx = Math.sqrt(3) * r, hy = 1.5 * r;
    for (let j = 0, y = y0 - r; y < y1 + r; j++, y += hy) for (let x = x0 - hx + (j % 2) * hx / 2; x < x1 + hx; x += hx) {
      const v = (i) => [x + r * Math.cos(Math.PI / 6 + i * Math.PI / 3), y + r * Math.sin(Math.PI / 6 + i * Math.PI / 3)];
      seg(v(0), v(1)); seg(v(1), v(2)); seg(v(2), v(3));
    }
  }
  //  선 날: 투영면 선분 a→b 위로 표면에서 h0 → h1 · 두께 th (육면체 — 어느 투영면이든 바깥을 향함)
  function fin(vb, f, a, b, h0, h1, th, col) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, px = -dy / l * th / 2, py = dx / l * th / 2, ax = f.ax;
    const at = (q, s, h) => { const p = f(q[0] + s * px, q[1] + s * py) || f(q[0], q[1]); return p && [p[0] + ax[0] * h, p[1] + ax[1] * h, p[2] + ax[2] * h]; };
    const O = [at(a, 1, h1), at(b, 1, h1), at(b, -1, h1), at(a, -1, h1)], I = [at(a, 1, h0), at(b, 1, h0), at(b, -1, h0), at(a, -1, h0)];
    if (O.every((q) => q) && I.every((q) => q)) hexa(vb, O, I, col);
  }
  //  긴 날은 곡면을 따라 여러 토막으로
  const finL = (vb, f, a, b, h0, h1, th, col, seg = 0.06) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / seg)); for (let i = 0; i < n; i++) fin(vb, f, [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], [lerp(a[0], b[0], (i + 1) / n), lerp(a[1], b[1], (i + 1) / n)], h0, h1, th, col); };
  //  점 p 에 법선 n 을 향한 평면 (ShapeGeometry 'xy' 를 n 으로 돌림)
  const faceM = (p, n, s = 1) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n).normalize()); return new THREE.Matrix4().compose(new THREE.Vector3(...p), q, new THREE.Vector3(s, s, s)); };
  const shapeG = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  const SHIELD = [[-0.5, 0.55], [0.5, 0.55], [0.5, 0.0], [0, -0.62], [-0.5, 0.0]], BOLT = [[0.14, 0.46], [-0.22, -0.02], [-0.01, -0.02], [-0.14, -0.48], [0.24, 0.07], [0.03, 0.07]];
  //  다각형을 가로줄 Y 로 자른 [왼, 오]
  const xr = (Q, Y) => { let a = 1e9, b = -1e9; for (let i = 0; i < Q.length; i++) { const p = Q[i], q = Q[(i + 1) % Q.length]; if ((p[1] - Y) * (q[1] - Y) <= 0 && p[1] !== q[1]) { const x = p[0] + (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]); a = Math.min(a, x); b = Math.max(b, x); } } return [a, b]; };
  // ---------- 차체에 진짜 구멍 (2026-12-21 공기 길 개편 · 흡입구 · 배출구가 정말 패여 보이게) ----------
  //  vb 의 삼각형 중 ok(면 법선, 가운데 점)인 것만: 투영 pr(점) → [u, v] 이 볼록 다각형 Q 와 겹치면 Q 밖 볼록 조각들로 다시 나누고 안쪽은 버림 (정점 위치 · 법선 · 색은 무게중심 보간)
  //  pocket 이 같은 Q 를 같은 축으로 파서 벽 · 바닥을 지으므로 구멍 가장자리와 벽이 투영에서 정확히 겹침 (틈 없음)
  const half = (S, fn) => { const o = []; for (let k = 0; k < S.length; k++) { const P = S[k], Q = S[(k + 1) % S.length], a = fn(P), b = fn(Q); if (a >= 0) o.push(P); if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); o.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } } return o; };
  function cutHole(vb, pr, Q, ok) {
    let A = 0; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) Q = Q.slice().reverse();
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const [u, v] of Q) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const E = Q.map((a, i) => { const b = Q[(i + 1) % Q.length]; return (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); });
    const P = vb.p, N = vb.n, C = vb.c, op = [], on = [], oc = [];
    for (let t = 0; t < P.length; t += 9) {
      const keep = () => { for (let k = 0; k < 9; k++) { op.push(P[t + k]); on.push(N[t + k]); oc.push(C[t + k]); } };
      const a = [P[t], P[t + 1], P[t + 2]], b = [P[t + 3], P[t + 4], P[t + 5]], c = [P[t + 6], P[t + 7], P[t + 8]], fn = cross(sub(b, a), sub(c, a)), l = Math.hypot(fn[0], fn[1], fn[2]);
      if (l < 1e-12 || !ok(mul(fn, 1 / l), mul(add(add(a, b), c), 1 / 3))) { keep(); continue; }
      const T = [pr(a), pr(b), pr(c)];
      if (Math.max(T[0][0], T[1][0], T[2][0]) <= u0 || Math.min(T[0][0], T[1][0], T[2][0]) >= u1 || Math.max(T[0][1], T[1][1], T[2][1]) <= v0 || Math.min(T[0][1], T[1][1], T[2][1]) >= v1) { keep(); continue; }
      const d = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (T[1][1] - T[0][1]); if (Math.abs(d) < 1e-14) { keep(); continue; }
      const pieces = []; let rest = T;
      for (const e of E) { const o = half(rest, (p) => -e(p)); if (o.length >= 3) pieces.push(o); rest = half(rest, e); if (rest.length < 3) break; }
      if (rest.length < 3) { keep(); continue; }
      const vtx = (q) => { const l1 = ((q[0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[2][0] - T[0][0]) * (q[1] - T[0][1])) / d, l2 = ((T[1][0] - T[0][0]) * (q[1] - T[0][1]) - (q[0] - T[0][0]) * (T[1][1] - T[0][1])) / d, w0 = 1 - l1 - l2;
        for (const [o, S] of [[op, P], [on, N], [oc, C]]) for (let k = 0; k < 3; k++) o.push(w0 * S[t + k] + l1 * S[t + 3 + k] + l2 * S[t + 6 + k]); };
      for (const pc of pieces) for (let k = 1; k < pc.length - 1; k++) { vtx(pc[0]); vtx(pc[k]); vtx(pc[k + 1]); }
    }
    vb.p = op; vb.n = on; vb.c = oc;
  }
  //  정점 색이 위 · 아래로 다른 사각형 (a · b 위 = ca · c · d 아래 = cc) — 구멍 벽의 밝기 그러데이션
  const putC = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  function quadC(vb, a, b, c, d, ca, cc, want) {
    let n = cross(sub(b, a), sub(d, a)); const l = Math.hypot(n[0], n[1], n[2]); if (l < 1e-12) return; n = mul(n, 1 / l);
    if (want && n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { [a, b] = [b, a]; [c, d] = [d, c]; n = mul(n, -1); }
    putC(vb, a, n, ca); putC(vb, b, n, ca); putC(vb, c, n, cc); putC(vb, a, n, ca); putC(vb, c, n, cc); putC(vb, d, n, cc);
  }
  //  오목한 공동: 투영면 f 위 볼록 다각형 Q 를 D 만큼 판 벽(입구 cA → 안 cB) + 바닥(cF, vbF) — 차체는 cutHole 로 같은 Q 를 잘라 냄
  function pocket(vb, f, Q, D, cA, cB, cF, vbF) {
    const n = Q.length, S = [], ax = f.ax;
    for (let i = 0; i < n; i++) { const a = Q[i], b = Q[(i + 1) % n], m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.03)); for (let k = 0; k < m; k++) S.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); }
    const cu = Q.reduce((s, p) => s + p[0], 0) / n, cv = Q.reduce((s, p) => s + p[1], 0) / n, P = S.map(([X, Y]) => f(X, Y)), C3 = add(f(cu, cv), mul(ax, -D * 0.6));
    for (let i = 0; i < S.length; i++) { const a = P[i], b = P[(i + 1) % S.length]; if (!a || !b) continue; quadC(vb, add(a, mul(ax, 0.003)), add(b, mul(ax, 0.003)), add(b, mul(ax, -D)), add(a, mul(ax, -D)), cA, cB, sub(C3, mul(add(a, b), 0.5))); }
    fillPoly(vbF || vb, f, Q, 0.06, -D, cF);
  }
  //  기운 날(루버): 투영면 선분 a→b · 안쪽 모서리 깊이 dIn · 바깥 모서리는 sh(투영면) 만큼 옮겨 깊이 dOut · 두께 th(투영면에서 선분에 수직)
  function louvre(vb, f, a, b, dIn, dOut, sh, th, col) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, px = -(b[1] - a[1]) / l * th / 2, py = (b[0] - a[0]) / l * th / 2;
    const ax = f.ax, at = (q, k, h) => { const p = f(q[0] + k * px, q[1] + k * py); return p && add(p, mul(ax, h)); }, ao = [a[0] + sh[0], a[1] + sh[1]], bo = [b[0] + sh[0], b[1] + sh[1]];
    const O = [at(a, 1, dIn), at(b, 1, dIn), at(bo, 1, dOut), at(ao, 1, dOut)], I = [at(a, -1, dIn), at(b, -1, dIn), at(bo, -1, dOut), at(ao, -1, dOut)];
    if (O.every((q) => q) && I.every((q) => q)) hexa(vb, O, I, col);
  }
  //  바퀴살 막대(윗면 · 두 옆면 — 바퀴 안쪽을 보는 밑면은 없음): 점 pts · 폭 ws · 깊이 t · up 바깥 축 · col 윗면 · cs 옆면 · fc 깎은 면 띠(없으면 생략)
  function bar(vb, pts, ws, t, up, col, cs, fc) {
    const n = pts.length, sv = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; return nrm(cross(up, sub(b, a))); });
    const L = pts.map((p, i) => add(p, mul(sv[i], ws[i] / 2))), R = pts.map((p, i) => sub(p, mul(sv[i], ws[i] / 2))), dn = mul(up, -t);
    for (let i = 0; i < n - 1; i++) {
      quad3(vb, L[i], L[i + 1], R[i + 1], R[i], col, up);
      quad3(vb, L[i], L[i + 1], add(L[i + 1], dn), add(L[i], dn), cs, sv[i]);
      quad3(vb, R[i], R[i + 1], add(R[i + 1], dn), add(R[i], dn), cs, mul(sv[i], -1));
      if (fc) { const k = 0.24, e = mul(up, 0.0007), A = add(pts[i], e), Bq = add(pts[i + 1], e); quad3(vb, add(A, mul(sv[i], ws[i] * k)), add(Bq, mul(sv[i + 1], ws[i + 1] * k)), sub(Bq, mul(sv[i + 1], ws[i + 1] * k)), sub(A, mul(sv[i], ws[i] * k)), fc, up); }
    }
  }
  //  7 Y 살 단조 휠 (건메탈 · 깎은 면 · 바퀴살이 허브에서 오목하게 솟아 테 밑 배럴로 휘어 들어감 · 빨간 핀라인 · 센터락) · 구멍 + 홈 큰 디스크
  //   r 타이어 반지름 · w 폭 · ri 휠 반지름 — 왼쪽 · 오른쪽 겸용이라 양면 (05_models_vskin_coupe.js rimGeo 와 같은 짜임 · 스트라이커 GT · 펄스 X9 휠은 그대로)
  function rimY(r, w, ri, acc) {
    const vb = new VB(), GM = 0x33373d, SDc = 0x17191c, FC = 0x6a7078, rh = 0.05, re = ri * 0.955;
    vb.add(latheX([[ri * 0.95, w * 0.42], [ri * 0.95, -w * 0.42]], 14), mtx(0, 0, 0), 0x1f2023);                                                               // 안쪽 배럴 (안을 향함)
    for (const sd of [1, -1]) {
      const x0 = sd * w * 0.44, up = [sd, 0, 0], X = (rr) => x0 - sd * (0.007 + 0.044 * Math.pow(clamp(1 - (rr - rh) / (re - rh), 0, 1), 1.35)), P = (rr, a) => [X(rr), Math.cos(a) * rr, Math.sin(a) * rr];
      vb.add(latheX([[ri * 0.95, -0.02], [ri * 1.01, -0.009], [ri * 0.944, 0]], 20), mtx(x0, 0, 0, 0, sd > 0 ? 0 : Math.PI, 0), 0x3a3e45);   // 테 입술
      { const g = new THREE.RingGeometry(ri * 0.958, ri * 0.97, 18, 1); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(x0 + sd * 0.0009, 0, 0), acc); }                // 빨간 핀라인
      // 큰 디스크 (밝은 마찰면 · 구멍 · 굽은 홈) + 어두운 모자
      { const g = new THREE.RingGeometry(r * 0.3, r * 0.67, 18, 1); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(sd * 0.026, 0, 0), 0x3e4146); }
      { const g = new THREE.CircleGeometry(r * 0.3, 10); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(sd * 0.033, 0, 0), 0x232427); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = i % 2 ? 0.168 : 0.142, g = new THREE.CircleGeometry(0.0058, 4); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(sd * 0.0268, Math.cos(a) * rr, Math.sin(a) * rr), 0x1c1d1f); }
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26, A = [sd * 0.0268, Math.cos(a) * 0.118, Math.sin(a) * 0.118], Bq = [sd * 0.0268, Math.cos(a + 0.42) * 0.212, Math.sin(a + 0.42) * 0.212], q = nrm(cross([sd, 0, 0], sub(Bq, A))), e = 0.002; quad3(vb, add(A, mul(q, e)), add(Bq, mul(q, e)), sub(Bq, mul(q, e)), sub(A, mul(q, e)), 0x1c1d1f, [sd, 0, 0]); }
      // 7 Y 살: 줄기(허브 → 0.125) → 두 팔(벌어져 테 밑으로)
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU + 0.22, rs = 0.122;
        bar(vb, [P(rh * 0.92, a), P(rs, a)], [0.036, 0.026], 0.02, up, GM, SDc);
        for (const k of [-1, 1]) { const E = P(re, a + k * 0.205); E[0] = x0 - sd * 0.011; bar(vb, [P(rs - 0.006, a + k * 0.03), P(0.178, a + k * 0.118), E], [0.02, 0.017, 0.0145], 0.02, up, GM, SDc, FC); }
      }
      // 허브 · 센터락(티타늄 육각 너트 · 빨간 고리 · 검은 캡)
      const xh = X(rh);
      { const g = new THREE.CylinderGeometry(rh, rh * 1.08, 0.03, 12, 1, true); g.rotateZ(Math.PI / 2); vb.add(g, mtx(xh - sd * 0.01, 0, 0), GM); }
      { const g = new THREE.CircleGeometry(rh, 12); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(xh + sd * 0.004, 0, 0), GM); }
      { const g = new THREE.CylinderGeometry(0.031, 0.034, 0.018, 6); g.rotateZ(Math.PI / 2); vb.add(g, mtx(xh + sd * 0.012, 0, 0), 0x9ba2ab); }
      { const g = new THREE.RingGeometry(0.019, 0.026, 12, 1); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(xh + sd * 0.0215, 0, 0), acc); }
      { const g = new THREE.CircleGeometry(0.019, 10); g.rotateY(sd * Math.PI / 2); vb.add(g, mtx(xh + sd * 0.021, 0, 0), 0x111214); }
    }
    return vb.build();
  }

  // ============================================================
  function build(sk) {
    const W = 0xffffff, CB = sk.carbon !== undefined ? sk.carbon : 0x141518, CB2 = mixHex(CB, 0x2c2f35, 0.4), BK = 0x0d0e10, DK = 0x070708, TR = 0x16171a, MESH = 0x08090a;
    const RED = sk.accent !== undefined ? sk.accent : 0xd21e2a, RA = 0xe8262f, SEAT = 0x111214, INS = 0x1c1d21, FLOOR = 0x121315, DASH = 0x141517;
    const LED = 0xeef6ff, AMB = 0xffab1f, TLR = 0xff2a3a, AMBI = 0xff3341;
    const body = new VB(), gloss = new VB(), matte = new VB(), chrome = new VB(), sglass = new VB();
    const fx = { hl0: new VB(), hl1: new VB(), tail: new VB(), brake: new VB(), emb: new VB(), amb: new VB(), amber: new VB() };
    const lo = { body: new VB(), gloss: new VB(), matte: new VB(), sglass: new VB(), hl0: new VB(), tail: new VB(), brake: new VB() };
    // 순차 점등 칸: 이 묶음에서 지금까지 지은 정점 수 (efx.anim 이 drawRange 로 앞에서부터 그림)
    const CP = { hl0: [0], tail: [0], amber: [0] }, mark = (k) => CP[k].push(fx[k].p.length / 3);
    const both = (fn) => { fn(1); fn(-1); };

    // ---------- 차체 ----------
    const WR = 0.33, WW = 0.27, WX = 0.8, ZF = 1.33, ZR = -1.33, wheels = [[WX, WR, ZF, 1], [-WX, WR, ZF, 1], [WX, WR, ZR, 0], [-WX, WR, ZR, 0]];
    const arch = (z) => ({ z, y: WR, R: 0.395, inx: WX - WW / 2 - 0.03, lip: 0.12, flare: 0.012 });
    //  뒤(낮추고 압축): 꼬리 끝 ZT · 꼬리 끝 아래 안으로 들어간 판 ZW (홈 천장 YN · 엉덩이 안벽 위 XN → 아래 XB: 홈이 아래로 좁은 사다리꼴) — 홈 밖 엉덩이가 범퍼까지 감쌈
    const ZT = -2.32, ZW = -2.215, YN = 0.79, XN = 0.75, XB = 0.6, Y0T = 0.37, xe = (y) => lerp(XB, XN, (y - Y0T) / (YN - Y0T));
    const B = Body({ z0: ZT, z1: 2.44,
      hw: [[-2.32, 0.86], [-2.317, 0.905], [-2.31, 0.935], [-2.295, 0.96], [-2.26, 0.982], [-2.18, 0.998], [-2.05, 1.016], [-1.8, 1.032], [-1.5, 1.038], [-1.2, 1.022], [-1.0, 1.0], [-0.8, 0.975], [-0.4, 0.962], [0.3, 0.966], [0.8, 0.99], [1.2, 1.008], [1.6, 1.012], [2.0, 0.992], [2.2, 0.955], [2.26, 0.925], [2.32, 0.85], [2.36, 0.76], [2.4, 0.62], [2.42, 0.54], [2.44, 0.36]],
      y0: [[-2.32, 0.37], [-2.215, 0.37], [-2.12, 0.33], [-2.0, 0.26], [-1.88, 0.205], [-1.8, 0.19], [2.3, 0.19], [2.4, 0.21], [2.44, 0.23]],
      yr: [[-2.32, 0.38], [-2.215, 0.38], [-2.1, 0.34], [-1.95, 0.3], [-1.7, 0.29], [1.7, 0.285], [2.2, 0.29], [2.38, 0.29], [2.44, 0.28]],
      ri: [[-2.32, 0.03], [-2.2, 0.045], [-1.6, 0.065], [1.6, 0.065], [2.2, 0.05], [2.44, 0.03]],
      yk: [[-2.32, 0.82], [-2.15, 0.84], [-1.8, 0.862], [-1.33, 0.878], [-1.0, 0.895], [-0.6, 0.895], [-0.4, 0.885], [-0.1, 0.82], [0.3, 0.74], [0.72, 0.67], [0.95, 0.72], [1.2, 0.77], [1.6, 0.64], [2.0, 0.5], [2.3, 0.4], [2.44, 0.33]],
      yS: [[-2.32, 0.897], [-2.22, 0.91], [-2.0, 0.932], [-1.75, 0.95], [-1.4, 0.961], [-1.1, 0.958], [-0.6, 0.95], [0.2, 0.942], [0.7, 0.934], [0.8, 0.918], [0.9, 0.885], [1.1, 0.84], [1.3, 0.795], [1.62, 0.705], [1.95, 0.575], [2.15, 0.515], [2.32, 0.458], [2.39, 0.43], [2.42, 0.405], [2.44, 0.37]],
      si: [[-2.32, 0.055], [-2.2, 0.065], [-1.6, 0.08], [-1.0, 0.05], [-0.4, 0.035], [0.5, 0.035], [0.8, 0.05], [1.2, 0.07], [1.8, 0.08], [2.2, 0.09], [2.44, 0.08]],
      yT: [[-2.32, 0.9], [-2.22, 0.91], [-2.0, 0.926], [-1.75, 0.94], [-1.52, 0.948], [-1.0, 0.96], [0.2, 0.94], [0.74, 0.91], [0.84, 0.895], [1.0, 0.83], [1.3, 0.765], [1.6, 0.68], [1.95, 0.555], [2.15, 0.505], [2.32, 0.452], [2.44, 0.365]],
      cr: [[-2.32, 0], [-2.0, 0.006], [-1.6, 0.008], [-1.2, 0], [0.9, 0], [1.1, 0.012], [1.6, 0.018], [2.1, 0.01], [2.44, 0]],
      wheels: [arch(ZF), arch(ZR)], tub: { z0: -1.52, z1: 0.74, fl: 0.27, wb: [[-1.52, 0.74], [-1.3, 0.79], [-0.6, 0.8], [0.2, 0.8], [0.6, 0.78], [0.74, 0.74]] },
      scoop: { z0: 0.7, z1: -0.9, d: 0.11 }, notch: { z: ZW, yN: YN, xN: XN, xB: XB } });
    const SC = B.S.scoop, F = B.F, T = B.S.tub, inSk = (z) => z < 0.96 && z > -0.96;
    //  면 색: 흰색(도장 묶음) · [묶음, 색] — 바닥 · 우물 검정 · 카본 스커트 · 앞 아랫입술 · 디퓨저 경사면 카본 · 꼬리 홈(천장 · 엉덩이 안벽 유광 검정 · 벽) · 흡입구 안 = 깊을수록 회색(도장) · 욕조
    const bodyCol = (V) => (r0, r1, j, m) => {
      if (r0.z === r1.z) return r0.tub !== r1.tub ? [V.m, TR] : [V.m, MESH];
      if (j < 4) {
        if (m[2] < ZW) return j === 1 ? [V.g, BK] : [V.m, DK];
        return j >= 1 && j <= 2 && inSk(m[2]) ? [V.g, CB] : j >= 1 && m[2] > 1.95 ? [V.g, CB] : m[2] < -1.8 ? [V.g, CB] : [V.m, DK];
      }
      if (m[2] < -1.76 && m[1] < 0.33) return [V.g, BK];
      if ((j === 5 || j === 6) && m[2] < SC.z0 && m[2] > SC.z1) return mixHex(W, 0xb4b4b4, clamp(B.scoopD(m[2]) / SC.d, 0, 1) ** 1.3 * (j === 6 ? 1 : 0.7));
      if (r0.tub && r1.tub && j >= 14) return j >= 18 ? [V.m, FLOOR] : [V.m, TR];
      return W;
    };
    B.loft(body, 0.1, bodyCol({ g: gloss, m: matte }), null, () => W);
    B.loft(lo.body, 0.22, bodyCol({ g: lo.gloss, m: lo.matte }), [0, 1, 2, 4, 6, 7, 9, 11, 12, 13, 14, 15, 17, 18, 19, 20], () => W);
    // ---------- 공기 길 구멍 (2026-12-21): 차체 로프트(도장 · 아랫입술 카본)를 실제로 뚫음 — 벽 · 바닥 · 날은 아래 각 부분에서 같은 다각형으로 ----------
    //  앞(투영 x · y): 가운데 입 CM · 큰 바깥 흡입구 OI / 옆(투영 z · y): 문 오목면 끝 흡입구 SIP · 앞바퀴 뒤 배출 아가미 GX · 엉덩이 배출구 RVQ
    const CM = [[-0.28, 0.39], [0.28, 0.39], [0.39, 0.3], [0.365, 0.248], [-0.365, 0.248], [-0.39, 0.3]];
    const OI = (s) => [[0.47, 0.25], [0.82, 0.25], [0.885, 0.3], [0.88, 0.425], [0.56, 0.432]].map(([x, y]) => [s * x, y]);
    const SIP = [[-0.4, 0.872], [-0.865, 0.878], [-0.87, 0.56], [-0.8, 0.47], [-0.66, 0.445]], ACQ = [[1.98, 0.35], [1.875, 0.355], [1.85, 0.6], [1.94, 0.612]], GX = [[0.9, 0.62], [0.785, 0.69], [0.755, 0.52], [0.85, 0.44]], RVQ = [[-1.82, 0.79], [-2.06, 0.805], [-2.17, 0.52], [-1.93, 0.5]];
    for (const vb of [body, gloss, matte]) {
      const fr = (n, m) => n[2] > 0.12 && m[2] > 1.9;
      for (const Q of [CM, OI(1), OI(-1)]) cutHole(vb, (p) => [p[0], p[1]], Q, fr);
      both((s) => { const sd = (n, m) => n[0] * s > 0.3 && m[0] * s > 0.5; for (const Q of [SIP, GX, RVQ, ACQ]) cutHole(vb, (p) => [p[2], p[1]], Q, sd); });
    }
    // ---------- 투영면 ----------
    const TP = (X, Y) => [X, B.topY(Y, X), Y]; TP.ax = [0, 1, 0]; TP.ey = [0, 0, 1];
    const FR = aurProj(B, [0, 0, -1], [0, 1, 0], [0, 0, 2.44], 0.3, 0.9);
    const RP = aurProj(B, [0, 0, 1], [0, 1, 0], [0, 0, ZT], 0.3, 0.9);
    const HL = aurProj(B, nrm([0, -0.45, -0.89]), [0, 0.89, -0.45], [0, 0.48, 2.22], 0.5, 1.3);
    const SD = (s) => { const f = (X, Y) => [s * B.meshX(X, Y), Y, X]; f.ax = [s, 0, 0]; f.ey = [0, 1, 0]; return f; };

    // ---------- 패널 틈 · 문 손잡이 · 빨간 문턱 선 · 주유구 ----------
    both((s) => {
      const L = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; o.push(B.meshP(s, lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t), 0.0015)); } return o; };
      ribbon(matte, L([[0.745, F.yS(0.745) - 0.012], [0.72, 0.82], [0.705, 0.7], [0.7, F.yr(0.7) + 0.02]], 4), 0.004, DK);                 // 문 앞
      ribbon(matte, L([[0.7, F.yr(0.7) + 0.022], [-0.71, F.yr(-0.71) + 0.022]], 14), 0.004, DK);                                         // 문 아래
      ribbon(matte, L([[2.2, F.yS(2.2) - 0.03], [2.1, 0.42], [2.06, F.yr(2.06) + 0.012]], 4), 0.004, DK);                              // 앞 범퍼 이음
      ribbon(matte, L([[-2.02, F.yS(-2.02) - 0.03], [-1.95, 0.62], [-1.9, F.yr(-1.9) + 0.03]], 4), 0.004, DK);                          // 뒤 범퍼 이음
      ribbon(matte, Array.from({ length: 12 }, (_, k) => { const z = lerp(1.0, 2.22, k / 11), x = s * lerp(0.6, 0.44, (k / 11) ** 1.4); return B.topP(z, x, 0.0015); }), 0.004, DK);   // 앞 트렁크 뚜껑 옆
      // 숨은 문 손잡이 (크롬 · 어깨 아래)
      const hp = [[0.34, 0.874], [0.12, 0.884]].map(([z, y]) => B.meshP(s, z, y, 0.002));
      ribbon(chrome, [hp[0], { p: lerp3(hp[0].p, hp[1].p, 0.5), n: hp[0].n }, hp[1]], 0.016, 0xd9dee4);
      ribbon(matte, [0.36, 0.1].map((z) => B.meshP(s, z, 0.866, 0.001)), 0.006, DK);
      // 빨간 문턱 선 (카본 스커트 윗날)
      ribbon(gloss, Array.from({ length: 13 }, (_, k) => { const z = lerp(0.95, -0.95, k / 12); return B.sideP(s, z, F.yr(z) - 0.007, 0.003); }), 0.007, RED);
      lo.gloss.box(s * (B.sideX(0, 0.28) - 0.004), 0.276, -0.95, s * (B.sideX(0, 0.28) + 0.006), 0.286, 0.95, RED);
    });
    ribbon(matte, Array.from({ length: 11 }, (_, k) => { const x = lerp(-0.44, 0.44, k / 10); return B.topP(2.22 + 0.02 * (1 - (x / 0.44) ** 2), x, 0.0015); }), 0.004, DK);
    { const zf = -1.64, yf = 0.8, x = B.meshX(zf, yf);   // 주유구 (왼쪽 · 솔 무늬 알루미늄 + 방패)
      chrome.add(new THREE.CircleGeometry(0.042, 18), faceM([x + 0.004, yf, zf], [1, 0, 0]), 0xb5babf); matte.add(new THREE.RingGeometry(0.042, 0.047, 18, 1), faceM([x + 0.002, yf, zf], [1, 0, 0]), DK);
      gloss.add(shapeG(SHIELD), faceM([x + 0.006, yf, zf], [1, 0, 0], 0.03), RED); chrome.add(shapeG(BOLT), faceM([x + 0.007, yf, zf], [1, 0, 0], 0.03), 0xf2f4f6); }

    // ---------- 앞유리 (고정 핸들 앞 · 낮고 가파름) · 검은 틀 · 와이퍼 · 실내 거울 ----------
    const WSb = (u) => { const x = 0.745 * u, z = 0.86 - 0.07 * u * u; return [x, B.topY(z, x) + 0.004, z]; }, WSt = (u) => { const x = 0.6 * u; return [x, 1.172 - 0.022 * u * u, 0.37 - 0.05 * u * u]; };
    const WS = (u, v) => { const a = WSb(u), b = WSt(u); return [lerp(a[0], b[0], v), lerp(a[1], b[1], v) + 0.012 * Math.sin(Math.PI * v), lerp(a[2], b[2], v)]; };
    { const P = []; for (let i = 0; i <= 6; i++) { const r = []; for (let j = 0; j <= 10; j++) r.push(WS(j / 10, i / 6)); P.push(r); }
      surf(sglass, P, () => 0x7d909f, [], [], true);
      const bar = (vb, pts, w, t, col, up) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], d = nrm(sub(b, a)), n = nrm(cross(d, up)), o = (p) => [add(p, mul(n, w / 2)), sub(p, mul(n, w / 2))]; const [a1, a2] = o(a), [b1, b2] = o(b), U = mul(up, t); hexa(vb, [add(a1, U), add(b1, U), add(b2, U), add(a2, U)], [a1, b1, b2, a2], col); } };
      const head = Array.from({ length: 9 }, (_, k) => WS(lerp(-1, 1, k / 8), 1)).map((p) => [p[0], p[1] + 0.006, p[2]]);
      bar(gloss, head, 0.04, 0.016, BK, [0, 0.4, 0.92]);
      both((s) => { const pl = Array.from({ length: 7 }, (_, k) => { const p = WS(1, k / 6); return [s * (p[0] + 0.012), p[1], p[2]]; }); bar(gloss, pl, 0.03, 0.02, BK, [s * 0.9, 0.2, 0.3]); });
      tube(matte, [0.32, WSb(0.43)[1] + 0.012, 0.85], [-0.12, WSb(0.16)[1] + 0.012, 0.88], 0.006, 0x0c0d0f, 5);                         // 와이퍼
      gloss.box(-0.08, 1.11, 0.36, 0.08, 1.15, 0.385, BK, 0.2, 0, 0); chrome.box(-0.072, 1.115, 0.355, 0.072, 1.145, 0.358, 0xc9d0d6, 0.2, 0, 0);
      lo.sglass.add(new THREE.PlaneGeometry(1.34, 0.36).rotateX(-1.02), mtx(0, 1.04, 0.62), 0x7d909f); lo.gloss.box(-0.62, 1.15, 0.35, 0.62, 1.185, 0.39, BK); }

    // ---------- 헤드램프: 크롬 테 · 검은 하우징 · 프로젝터 둘 · 긴 LED 선 + 사선 셋 · 윗날 순차 방향등 · 투명 덮개 ----------
    const HLo = (u) => [lerp(0.47, 0.95, u), lerp(-0.088, 0.062, u)], HLu = (u) => [lerp(0.47, 0.968, u), u < 0.42 ? lerp(-0.02, 0.03, u / 0.42) : lerp(0.03, 0.108, (u - 0.42) / 0.58)];
    const HU = (s, u, v) => { const a = HLo(u), b = HLu(u); return [s * lerp(a[0], b[0], v), lerp(a[1], b[1], v)]; };
    const lensAt = (s, u, v, r) => { const [X, Y] = HU(s, u, v), p = HL(X, Y), n = aurN(HL, X, Y), a = nrm([n[0] * 0.4, n[1] * 0.5, n[2] + 0.9]);
      matte.add(cylZ(r * 1.18, r * 1.18, 0.02, 14, true), faceM(add(p, mul(a, 0.002)), a), 0x0b0c0e); chrome.add(new THREE.RingGeometry(r * 0.8, r * 1.18, 16, 1), faceM(add(p, mul(a, 0.0125)), a), 0xd2d8de);
      fx.hl1.add(new THREE.CircleGeometry(r * 0.8, 16), faceM(add(p, mul(a, 0.011)), a), 0xf4f8ff); };
    both((s) => {
      const Hs = (u, v) => HU(s, u, v), out = [...[0, 0.25, 0.5, 0.75, 1].map((u) => Hs(u, 0)), ...[1, 0.75, 0.42, 0.2, 0].map((u) => Hs(u, 1))];
      aurPatch(gloss, HL, Hs, 14, 3, 0.002, 0x0a0c0f);
      aurPatch(matte, HL, (u, v) => Hs(0.3 + u * 0.68, 0.12 + v * 0.3), 8, 1, 0.004, 0x23272c);                                         // LED 반사판 띠
      aurPatch(gloss, HL, (u, v) => Hs(0.38 + u * 0.6, 0.78 + v * 0.16), 10, 1, 0.005, 0x3a2408);                                       // 방향등 렌즈(꺼짐)
      lensAt(s, 0.075, 0.48, 0.022); lensAt(s, 0.2, 0.52, 0.022);
      aurPatch(sglass, HL, Hs, 14, 3, 0.014, 0xcfdbe6);
      aurRim(chrome, HL, out, [[-0.004, 0.012], [0.002, 0.017], [0.008, 0.012], [0.012, -0.003]], 0xd9dee4, undefined, 0.03);
      aurStrip(lo.hl0, HL, [HU(s, 0.28, 0.3), HU(s, 0.98, 0.3)], 0.022, 0.045, LED, 1);
    });
    //  순차: LED 선 6칸(안 → 밖 · 양쪽 함께) → 사선 셋
    for (let k = 0; k < 6; k++) { both((s) => aurStrip(fx.hl0, HL, [HU(s, 0.3 + k * 0.113, 0.26), HU(s, 0.3 + (k + 1) * 0.113 - 0.006, 0.26)], 0.012, 0.018, LED, 3)); mark('hl0'); }
    for (const u of [0.5, 0.64, 0.78]) { both((s) => aurStrip(fx.hl0, HL, [HU(s, u, 0.42), HU(s, u + 0.045, 0.72)], 0.011, 0.018, LED, 2)); mark('hl0'); }
    //  방향등: 10칸 안 → 밖 (양쪽 함께)
    for (let k = 0; k < 10; k++) { both((s) => aurStrip(fx.amber, HL, [HU(s, 0.4 + k * 0.058, 0.86), HU(s, 0.4 + k * 0.058 + 0.044, 0.86)], 0.011, 0.018, AMB, 2)); mark('amber'); }

    // ---------- 앞 (2026-12-21 공격적으로): 날카로운 범퍼 — 정말 패인 가운데 입(카본 가로 날 · 빨간 앞날 · 라디에이터) · 큰 바깥 흡입구(12 cm 공동 · 비스듬한 카본 날 넷 · 라디에이터 면)
    //            흡입구 테 = 차체색 날카로운 입술 · 흡입구 사이 차체색 송곳 날(가운데 능선 · 빨간 견인 고리) · 엠블럼 · 카본 스플리터(빨간 앞날 · 큰 끝판 · 카나드 둘) · 센서 ----------
    const LIP = [[-0.003, -0.004], [-0.003, 0.013], [0.003, 0.019], [0.016, 0.007], [0.026, -0.003]], WD = 0x1c1e22, WK = 0x050506, FL = 0x141619, RF = 0x30343a;
    { const p = FR(0, 0.45), n = aurN(FR, 0, 0.45), M = (o, sc) => faceM(add(p, mul(n, o)), n, sc);
      chrome.add(shapeG(SHIELD.map(([x, y]) => [x * 1.14, y * 1.1 - 0.01])), M(0.003, 0.055), 0xd9dee4); gloss.add(shapeG(SHIELD), M(0.005, 0.055), RED); fx.emb.add(shapeG(BOLT), M(0.007, 0.055), 0xfff1dc); }
    { // 가운데 입: 10 cm 공동 · 라디에이터 가로 날 · 가운데 세로 받침 · 카본 가로 날(빨간 앞날)
      pocket(matte, FR, CM, 0.1, WD, WK, FL);
      for (let k = 1; k <= 5; k++) { const y = lerp(0.248, 0.39, k / 6), [xa, xb] = xr(CM, y); finL(matte, FR, [xa + 0.006, y], [xb - 0.006, y], -0.1, -0.086, 0.005, RF, 0.26); }
      fin(gloss, FR, [0, 0.252], [0, 0.386], -0.1, -0.035, 0.014, CB);
      { const y = 0.318, [xa, xb] = xr(CM, y); finL(gloss, FR, [xa + 0.003, y], [xb - 0.003, y], -0.06, -0.006, 0.016, CB, 0.16); finL(gloss, FR, [xa + 0.003, y], [xb - 0.003, y], -0.009, -0.003, 0.0175, RED, 0.16); }
      aurRim(body, FR, CM, LIP, W, undefined, 0.04);
      aurPatch(lo.matte, FR, quadUV([[-0.37, 0.248], [0.37, 0.248], [0.28, 0.39], [-0.28, 0.39]]), 3, 1, 0.045, MESH); }
    both((s) => {
      const Q = OI(s);
      pocket(matte, FR, Q, 0.12, WD, WK, FL);
      for (let k = 0; k < 8; k++) { const x = s * lerp(0.5, 0.86, k / 7), [ya, yb] = yr(Q, x); fin(matte, FR, [x, ya + 0.008], [x, yb - 0.008], -0.12, -0.106, 0.004, RF); }   // 라디에이터 면 (세로 날)
      //  비스듬한 카본 날 넷: 입구 1.5 cm 안 앞 모서리 → 바닥에서 바깥으로 3 cm (공기를 앞바퀴 쪽으로)
      for (const x0 of [0.58, 0.65, 0.72, 0.79]) {
        const xa = s * x0, xb = s * (x0 + 0.03), [ya, yb] = yr(Q, xa), [yc, yd] = yr(Q, xb), th = 0.0045;
        const at = (x, y, h, o) => { const p = FR(x, y); return p && [p[0] + o, p[1], p[2] + h]; };
        const O = [at(xa, yb - 0.006, -0.015, th), at(xb, yd - 0.006, -0.114, th), at(xb, yc + 0.006, -0.114, th), at(xa, ya + 0.006, -0.015, th)], I = O.map((q, k) => q && [q[0] - 2 * th, q[1], q[2]]);
        if (O.every((q) => q)) hexa(gloss, O, I, CB);
      }
      aurRim(body, FR, Q, LIP, W, undefined, 0.04);
      // 송곳 날 가운데 능선 (차체색 · 날카로운 접힌 선)
      finL(body, FR, [s * 0.5, 0.425], [s * 0.422, 0.262], -0.002, 0.009, 0.01, W, 0.04);
      aurPatch(lo.matte, FR, quadUV([[s * 0.47, 0.248], [s * 0.84, 0.248], [s * 0.905, 0.428], [s * 0.56, 0.432]]), 2, 1, 0.045, MESH);
      // 견인 고리 (빨강 · 송곳 날 끝) · 센서
      const tz = (FR(s * 0.444, 0.24) || [0, 0, 2.42])[2]; gloss.box(s * 0.428, 0.207, tz - 0.01, s * 0.46, 0.249, tz + 0.022, RA);
      for (const x of [0.15, 0.31]) { const p = FR(s * x, 0.448); if (p) { const n = aurN(FR, s * x, 0.448); matte.add(new THREE.CircleGeometry(0.011, 8), faceM(add(p, mul(n, 0.002)), n), 0x2a2c30); } }
    });
    // 스플리터 (노즈 곡선 + 4.5 cm · 2.4 cm 두께 · 빨간 앞날) · 큰 끝판 · 카나드 둘(윗것 빨간 앞날)
    { const R = []; for (let i = 0; i <= 8; i++) { const z = 1.84 + (2.44 - 1.84) * i / 8; R.push([B.sideX(z, 0.24) * 0.99 + 0.035, z]); }
      const xe = R[R.length - 1][0], Fr = []; for (let i = 1; i < 10; i++) { const x = xe - 2 * xe * i / 10; Fr.push([x, 2.44 + 0.045 - 0.02 * (x / xe) ** 2]); }
      const OUT = [...R, ...Fr, ...R.slice().reverse().map(([x, z]) => [-x, z])];
      gloss.add(aurShape(OUT, 0.022, 'xz', 0.003), mtx(0, 0.186, 0), CB);
      lo.gloss.add(aurShape(OUT, 0.022, 'xz', 0), mtx(0, 0.186, 0), CB);
      { const E = [...R.slice(4), ...Fr, ...R.slice(4).reverse().map(([x, z]) => [-x, z])];
        ribbon(gloss, E.map(([x, z], i) => { const a = E[Math.max(0, i - 1)], b = E[Math.min(E.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let n = [dz / l, 0, -dx / l]; if (n[0] * x + n[2] * (z - 2.1) < 0) n = mul(n, -1); return { p: [x + n[0] * 0.0034, 0.199, z + n[2] * 0.0034], n }; }), 0.009, RED); }
      both((s) => {
        const EP = [[1.86, 0.19], [2.2, 0.19], [2.235, 0.208], [2.13, 0.305], [1.975, 0.296], [1.89, 0.25]];
        gloss.add(aurShape(EP, 0.012, 'zy', 0.002), mtx(s * (R[3][0] - 0.004) - 0.006, 0, 0), CB);   // 스플리터 끝판 (뾰족)
        gloss.add(aurShape([[2.13, 0.305], [2.235, 0.208], [2.226, 0.204], [2.122, 0.298]], 0.0135, 'zy', 0.001), mtx(s * (R[3][0] - 0.004) - 0.0068, 0, 0), RED);
        for (const [y, z0, z1, o, red] of [[0.362, 2.05, 2.235, 0.075, 1], [0.302, 2.08, 2.26, 0.065, 0]]) {
          const zs = [z0, (z0 + z1) / 2, z1], In = zs.map((z) => [B.sideX(z, y) - 0.012, z]), P = [...In, [In[2][0] + 0.022, z1 - 0.004], [In[0][0] + o, z0 + 0.012]].map(([x, z]) => [s * x, z]);
          gloss.add(aurShape(P, 0.009, 'xz', 0.002), mtx(0, y, 0), CB);
          if (red) { const A = P[3], Bq = P[4]; ribbon(gloss, [A, Bq].map(([x, z]) => ({ p: [x, y + 0.0045, z], n: [0, 1, 0] })), 0.006, RED); }
        }
      }); }
    // 보닛 S 덕트 (날 일곱 · 크롬 입술) · 빨간 가운데 줄 · 펜더 루버
    { const Q = [[-0.22, 2.16], [0.22, 2.16], [0.25, 1.88], [-0.25, 1.88]];
      aurPatch(matte, TP, quadUV([[-0.25, 1.88], [0.25, 1.88], [0.22, 2.16], [-0.22, 2.16]]), 6, 4, 0.0015, MESH);
      for (let k = 0; k < 7; k++) { const x = lerp(-0.18, 0.18, k / 6); fin(gloss, TP, [x, 1.9], [x * 0.92, 2.14], -0.004, 0.012, 0.006, BK); }
      aurRim(chrome, TP, Q, [[-0.003, -0.004], [-0.003, 0.008], [0.004, 0.011], [0.012, 0.005], [0.018, -0.003]], 0xd9dee4, undefined, 0.04);
      ribbon(gloss, Array.from({ length: 16 }, (_, k) => B.topP(lerp(0.9, 1.865, k / 15), 0, 0.0018)), 0.012, RED);
      lo.matte.box(-0.24, B.topY(2.0, 0) - 0.005, 1.88, 0.24, B.topY(2.0, 0) + 0.006, 2.16, MESH);
      both((s) => { for (let k = 0; k < 5; k++) { const z = 1.08 + k * 0.05; aurPatch(matte, TP, quadUV([[s * 0.715, z - 0.009], [s * 0.885, z - 0.009], [s * 0.885, z + 0.009], [s * 0.715, z + 0.009]]), 3, 1, 0.0015, MESH); } }); }

    // ---------- 옆 (2026-12-21 공기 길): 문 오목면 끝 깊은 흡입구(6.5 cm 공동 · 가로 카본 날 · 빨간 앞날 · 라디에이터 면) · 앞바퀴 뒤 배출 아가미(카본 날 셋)
    //            엉덩이 배출구(공동 · 아래로 기운 날 넷) · 카본 사이드 스커트 날 · 에어 커튼 · 사이드미러 · 옆 표시등 ----------
    const LIPS = [[-0.003, -0.004], [-0.003, 0.012], [0.004, 0.016], [0.016, 0.005], [0.028, -0.003]];
    both((s) => {
      const fd = SD(s);
      pocket(matte, fd, SIP, 0.065, WD, WK, FL);
      for (let k = 0; k < 10; k++) { const z = lerp(-0.46, -0.855, k / 9), [ya, yb] = yr(SIP, z); fin(matte, fd, [z, ya + 0.01], [z, yb - 0.01], -0.065, -0.052, 0.005, RF); }   // 라디에이터 면
      { const y = 0.7, [za, zb] = xr(SIP, y); finL(gloss, fd, [za + 0.004, y], [zb - 0.004, y], -0.05, -0.004, 0.013, CB, 0.13); finL(gloss, fd, [za + 0.004, y], [zb - 0.004, y], -0.008, -0.002, 0.0135, RED, 0.13); }
      { const y = 0.56, [za, zb] = xr(SIP, y); finL(gloss, fd, [za + 0.004, y], [zb - 0.004, y], -0.05, -0.012, 0.01, CB, 0.13); }
      aurRim(body, fd, SIP, LIPS, W, undefined, 0.05);
      // 앞바퀴 뒤 배출 아가미: 공동 4 cm · 카본 날 셋 (안쪽 모서리 앞 · 바깥 모서리 뒤로 3 cm — 바퀴집 공기를 뒤로 뽑음)
      pocket(matte, fd, GX, 0.04, WD, WK, FL);
      for (const v of [0.2, 0.47, 0.74]) { const T = [lerp(0.935, 0.8, v), lerp(0.62, 0.7, v)], Bm = [lerp(0.87, 0.755, v), lerp(0.43, 0.52, v)]; louvre(gloss, fd, [T[0] + 0.004, T[1] - 0.012], [Bm[0] + 0.004, Bm[1] + 0.012], -0.036, 0.003, [-0.028, 0], 0.006, CB); }
      aurRim(body, fd, GX, LIPS, W, undefined, 0.05);
      // 엉덩이 배출구: 공동 5 cm · 아래로 기운 가로 날 넷
      pocket(matte, fd, RVQ, 0.05, WD, WK, FL);
      for (const v of [0.18, 0.39, 0.6, 0.81]) louvre(gloss, fd, [lerp(-1.93, -1.82, v) - 0.008, lerp(0.5, 0.79, v) + 0.012], [lerp(-2.17, -2.06, v) + 0.012, lerp(0.52, 0.805, v) + 0.012], -0.045, 0.002, [0, -0.026], 0.006, CB);
      aurRim(body, fd, RVQ, LIPS, W, undefined, 0.05);
      aurPatch(gloss, fd, quadUV([[-2.22, 0.43], [-2.3, 0.432], [-2.3, 0.454], [-2.22, 0.452]]), 2, 1, 0.003, 0x7a0d12);             // 뒤 반사판
      aurPatch(lo.matte, fd, quadUV([[-0.4, 0.872], [-0.865, 0.878], [-0.87, 0.56], [-0.66, 0.445]]), 2, 2, 0.016, MESH);
      aurPatch(lo.matte, fd, quadUV([[-1.93, 0.5], [-2.17, 0.52], [-2.06, 0.805], [-1.82, 0.79]]), 2, 1, 0.01, MESH);
      aurPatch(lo.matte, fd, quadUV([[0.85, 0.44], [0.755, 0.52], [0.785, 0.69], [0.9, 0.62]]), 1, 1, 0.01, MESH);
      // 카본 사이드 스커트 날 (문턱 밑 3.5 cm 튀어나옴 · 끝이 뾰족 · 바깥 면 빨간 줄)
      { const ZS = [0.93, 0.8, 0.5, 0.2, -0.1, -0.4, -0.7, -0.86, -0.93], wd = (z) => 0.035 * Math.min(1, (0.93 - z) / 0.14, (z + 0.93) / 0.12) + 0.004, yk = 0.232;
        const In = ZS.map((z) => [B.sideX(z, yk + 0.006) - 0.012, z]), Out = ZS.map((z, i) => [In[i][0] + 0.012 + wd(z), z]);
        gloss.add(aurShape([...In, ...Out.slice().reverse()].map(([x, z]) => [s * x, z]), 0.013, 'xz', 0.002), mtx(0, yk, 0), CB);
        ribbon(gloss, Out.slice(1, -1).map(([x, z]) => ({ p: [s * (x + 0.0015), yk + 0.0065, z], n: [s, 0, 0] })), 0.006, RED);
        lo.gloss.box(s * (B.sideX(0, 0.24) - 0.01), yk, -0.9, s * (B.sideX(0, 0.24) + 0.03), yk + 0.012, 0.9, CB); }
      // 에어 커튼 (앞바퀴 앞 세로 틈 · 3 cm 공동 · 날 둘)
      pocket(matte, fd, ACQ, 0.03, WD, WK, FL);
      for (const v of [0.35, 0.68]) louvre(gloss, fd, [lerp(1.975, 1.94, v) - 0.004, lerp(0.35, 0.612, v)], [lerp(1.878, 1.85, v) + 0.006, lerp(0.355, 0.6, v)], -0.026, 0.002, [0, -0.012], 0.005, CB);
      aurRim(body, fd, ACQ, [[-0.003, -0.004], [-0.003, 0.008], [0.004, 0.011], [0.014, -0.003]], W, undefined, 0.06);
      // 사이드미러: 카본 받침 · 차체색 몸통(반 타원) · 거울(크롬) · 바깥 끝 LED(호박색)
      const zm = 0.58, xb = B.sideX(zm, 0.93), xc = s * (xb + 0.075);
      gloss.add(aurShape([[0.64, 0.925], [0.585, 0.925], [0.6, 1.0], [0.648, 1.0]], 0.022, 'zy', 0.004), mtx(s * (xb + 0.005) - 0.011, 0, 0, 0, 0, s * 0.35), CB);
      const hs = new THREE.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2); hs.rotateX(Math.PI / 2);
      body.add(hs, mtx(xc, 1.025, 0.475, 0, 0, 0, 0.125, 0.042, 0.15), W);
      gloss.add(new THREE.RingGeometry(0.9, 1, 16, 1).rotateY(Math.PI), mtx(xc, 1.025, 0.474, 0, 0, 0, 0.125, 0.042, 1), BK);
      chrome.add(new THREE.CircleGeometry(1, 16).rotateY(Math.PI), mtx(xc, 1.025, 0.476, 0, 0, 0, 0.112, 0.034, 1), 0xd5dbe1);
      fx.amber.box(s * (xb + 0.19), 1.012, 0.478, s * (xb + 0.204), 1.038, 0.52, AMB);
      lo.body.add(new THREE.BoxGeometry(0.24, 0.08, 0.13), mtx(xc, 1.025, 0.53), W);
      // 옆 표시등 (앞 범퍼 옆)
      aurPatch(fx.amber, fd, quadUV([[2.06, 0.44], [1.98, 0.445], [1.98, 0.462], [2.06, 0.457]]), 2, 1, 0.003, AMB);
    });
    mark('amber');

    // ---------- 낮은 롤 후프 → 지느러미(버트레스 · 꼬리 끝까지) · 루버 카본 엔진 덮개(선 날 · 빨간 줄) ----------
    //  후프 꼭대기 1.13 m(전 1.19) · 뒷좌석 등받이 바로 뒤(z −1.57) — 뒷좌석 머리 칸(z ≥ −1.458)에 닿지 않음 · 뒤로 덮개 높이 + 2 cm 까지 내려가 꼬리 입술로
    const cvW = mono([[-2.3, 0.34], [-2.0, 0.29], [-1.56, 0.2]]), cvw = (z) => (z > -1.56 ? 0.2 : cvW(z));
    const CR = mono([[-2.29, 0.928], [-2.15, 0.946], [-2.0, 0.964], [-1.88, 0.99], [-1.78, 1.03], [-1.7, 1.074], [-1.64, 1.107], [-1.6, 1.125], [-1.57, 1.13], [-1.545, 1.117], [-1.52, 1.075], [-1.5, 0.95]]);
    const xo = (z) => lerp(0.64, 0.6, clamp((-1.5 - z) / 0.8, 0, 1)), xi = (z) => cvw(z) + 0.016;
    const HZ = [-2.29, -2.24, -2.17, -2.09, -2.0, -1.92, -1.85, -1.78, -1.72, -1.67, -1.62, -1.6, -1.575, -1.55, -1.53, -1.515, -1.5], NU = 12, ZH = -1.62;
    const humpP = (z, u) => { const x = lerp(xo(z), xi(z), u), d = B.topY(z, x), c = Math.pow(Math.sin(Math.PI * u), 0.55), dm = B.topY(z, (xo(z) + xi(z)) / 2); return [x, d - 0.004 + Math.max(0, CR(z) - dm) * c, z]; };
    { const P = HZ.map((z) => Array.from({ length: NU + 1 }, (_, j) => humpP(z, j / NU)));
      surf(body, P, (i, j) => { const z = (HZ[i] + HZ[i + 1]) / 2, c = Math.sin(Math.PI * (j + 0.5) / NU); return z > ZH + 0.04 * (1 - c) ? [gloss, (i + j) % 2 ? CB : CB2] : W; }, [], [10], true);
      // 지느러미 바깥 경사면 열 배출 틈 셋 (검은 틈 + 차체색 윗입술)
      both((s) => { const S2 = (z, u, h) => { const p = humpP(z, u); return [s * p[0], p[1] + h, p[2]]; }; for (let k = 0; k < 3; k++) { const za = -1.74 - k * 0.075, zb = za - 0.048; quad3(matte, S2(za, 0.16, 0.003), S2(za, 0.34, 0.003), S2(zb, 0.34, 0.003), S2(zb, 0.16, 0.003), MESH, [0, 1, 0]); quad3(body, S2(za + 0.002, 0.15, 0.0), S2(za + 0.002, 0.35, 0.0), S2(za - 0.012, 0.35, 0.007), S2(za - 0.012, 0.15, 0.007), W, [0, 1, 0.5]); } });
      // 지느러미 뒤 끝 면 (꼬리 입술 앞에서 끊김)
      both((s) => { for (let j = 0; j < NU; j++) { const a = humpP(HZ[0], j / NU), b = humpP(HZ[0], (j + 1) / NU), q = (p) => [s * p[0], B.topY(p[2], p[0]) - 0.004, p[2]], S2 = (p) => [s * p[0], p[1], p[2]]; quad3(body, S2(a), S2(b), q(b), q(a), W, [0, 0, -1]); } });
      // 후프 테 (열 변색 티타늄) · 공기 흡입구 (육각 · 앞 경사면)
      both((s) => {
        const e = Array.from({ length: NU + 1 }, (_, j) => { const u = j / NU, z = ZH + 0.04 * (1 - Math.sin(Math.PI * u)), p = humpP(z, u); return [s * p[0], p[1] + 0.004, p[2]]; });
        for (let j = 0; j < NU; j++) { const n0 = chrome.p.length; tube(chrome, e[j], e[j + 1], 0.007, 0, 5); grad(chrome, n0, (x, y) => TI(clamp((y - 0.98) / 0.15, 0, 1))); }
        const zc = -1.536, pc = humpP(zc, 0.5), pa = humpP(zc + 0.01, 0.5), pb = humpP(zc - 0.01, 0.5), t = nrm(sub(pb, pa)), n = nrm([0, -t[2], t[1]]), C = [s * pc[0], pc[1], pc[2]], M = faceM(add(C, mul(n, 0.009)), n);
        const hx = [[-0.075, 0], [-0.045, 0.034], [0.045, 0.034], [0.075, 0], [0.045, -0.034], [-0.045, -0.034]];
        matte.add(shapeG(hx), M, MESH);
        for (let k = 0; k < 6; k++) { const a = hx[k], b = hx[(k + 1) % 6], A = new THREE.Vector3(a[0], a[1], 0).applyMatrix4(M), Bv = new THREE.Vector3(b[0], b[1], 0).applyMatrix4(M); const n0 = chrome.p.length; tube(chrome, A.toArray(), Bv.toArray(), 0.005, 0, 4); grad(chrome, n0, () => TI(0.35 + 0.1 * k)); }
        for (let k = 1; k < 4; k++) gloss.add(new THREE.BoxGeometry(0.004, 0.06, 0.006), M.clone().multiply(mtx(lerp(-0.045, 0.045, k / 4), 0, 0.001)), 0x1d1f23);
      });
      const PL = [-2.29, -2.09, -1.92, -1.78, -1.67, -1.6, -1.545, -1.5].map((z) => Array.from({ length: 5 }, (_, j) => humpP(z, j / 4))); surf(lo.body, PL, () => W, [], [], true); }
    { const CZ = [-2.3, -2.22, -2.14, -2.06, -1.98, -1.9, -1.82, -1.74, -1.66, -1.56], NX = 6;
      const P = CZ.map((z) => Array.from({ length: NX + 1 }, (_, j) => { const x = cvw(z) * (1 - j / NX); return [x, B.topY(z, x) + 0.007, z]; }));
      surf(gloss, P, (i, j) => ((i + j) % 2 ? CB : CB2), [], [], true);
      //  루버 아홉: 검은 틈 + 뒤 가장자리에 선 카본 날 (평평한 엔진 덮개)
      for (let k = 0; k < 9; k++) { const z = -1.68 - k * 0.064; both((s) => { aurPatch(matte, TP, (u, v) => [s * lerp(0.036, cvw(z) - 0.03, u), z + (v - 0.5) * 0.03], 3, 1, 0.0095, MESH); finL(gloss, TP, [s * 0.036, z - 0.017], [s * (cvw(z) - 0.03), z - 0.017], 0.006, 0.019, 0.006, CB2, 0.1); }); }
      ribbon(gloss, CZ.map((z) => ({ p: [0, B.topY(z, 0) + 0.0105, z], n: [0, 1, 0] })), 0.044, RED);
      lo.gloss.box(-0.3, B.topY(-2.0, 0), -2.3, 0.3, B.topY(-2.0, 0) + 0.01, -1.56, CB); }

    // ---------- 액티브 리어 윙 (2026-12-21 · 얇고 넓은 카본): 지느러미 뒤 끝 카본 받침(열 변색 티타늄 고리 · 고정) 둘에서 솟는 스완넥 기둥
    //   피벗 = 받침 구멍 − (0, 0.2, −0.04): 다 솟으면 피벗이 구멍에 와서 기울기(에어브레이크)는 구멍이 축 · 크롬 램이 솟는 방향으로 기울어 구멍을 따라 미끄러짐 (쉴 때는 받침 · 몸 속)
    //   날개: 2.2 cm 두께 익형(시위 0.27 → 끝 0.245 · 끝이 3 cm 뒤로 · 1.2 cm 위로 휨) · 카본 능직 칸 · 빨간 거니 · 작은 끝판(빨간 뒷날) · 보조 제동등(brake2) — 뒷좌석 머리 칸(z ≥ −1.458)보다 40 cm 뒤 ----------
    const XS = 0.465, ZS = -2.2, YS = 1.003, PV = [0, YS - 0.2, ZS + 0.04], Lw = (p) => [p[0], p[1] - PV[1], p[2] - PV[2]], Lz = ([z, y]) => [z - PV[2], y - PV[1]];
    const wing = { pivot: PV, gloss: new VB(), chrome: new VB(), fx: { brake2: new VB() } }, WL = new VB();
    { const SPAN = 0.9, NX = 16, a = 0.1, AFc = (c) => aurAirfoil(c, 0.082, 0.05, 0.4, 9), up = [0, Math.cos(a), Math.sin(a)], fw = [0, -Math.sin(a), Math.cos(a)];
      const st = (x) => { const k = (x / SPAN) ** 2; return { c: 0.27 - 0.025 * k, zc: -2.045 - 0.03 * k, yc: 1.06 + 0.012 * k }; };
      const wp = (x, z, y, S) => Lw([x, S.yc + y * Math.cos(a) - z * Math.sin(a), S.zc + z * Math.cos(a) + y * Math.sin(a)]);
      const P = Array.from({ length: 2 * NX + 1 }, (_, i) => { const x = -SPAN + SPAN * i / NX, S = st(x); return AFc(S.c).map(([z, y]) => wp(x, z, y, S)); });
      grid(P, P.map((r) => r.map(() => CB)), true, (i, j) => [wing.gloss, (i + j) % 2 ? CB : CB2], (p) => { const S = st(p[0]), c = Lw([p[0], S.yc, S.zc]); return [0, p[1] - c[1], p[2] - c[2]]; });
      // 거니 (빨강 · 뒷날 위 1.1 cm)
      const G = P.map((r) => { const T = r[9]; return [T, add(T, mul(up, 0.011)), add(add(T, mul(up, 0.011)), mul(fw, 0.0035)), add(T, mul(fw, 0.0035))]; }), gc = add(add(G[NX][0], mul(up, 0.0055)), mul(fw, 0.00175));
      grid(G, G.map((r) => r.map(() => RED)), true, () => [wing.gloss, RED], (p) => sub(p, gc));
      { const T = G[NX][0]; wing.fx.brake2.box(-0.13, T[1] + 0.002, T[2] - 0.0026, 0.13, T[1] + 0.009, T[2] - 0.0006, 0xff1a2a); }
      // 끝판 (뾰족한 작은 판 · 빨간 뒷날)
      const EPo = [[-1.94, 1.046], [-1.952, 1.075], [-2.205, 1.112], [-2.222, 1.1], [-2.21, 1.066], [-2.12, 1.04], [-2.0, 1.032]].map(Lz);
      both((s) => {
        wing.gloss.add(aurShape(EPo, 0.006, 'zy', 0.0015), mtx(s > 0 ? SPAN : -SPAN - 0.006, 0, 0), CB);
        ribbon(wing.gloss, [[-2.2, 1.108], [-2.214, 1.099], [-2.204, 1.068]].map(([z, y]) => ({ p: Lw([s * (SPAN + (s > 0 ? 0.0078 : 0.0018)), y, z]), n: [s, 0, 0] })), 0.007, RED);
        WL.add(aurShape(EPo.filter((_, i) => i % 2 === 0), 0.006, 'zy', 0), mtx(s > 0 ? SPAN : -SPAN - 0.006, 0, 0), CB);
      });
      // 스완넥 기둥 (카본 · 뒷날 뒤로 솟아 날개 윗면을 잡음 · 아래로 갈수록 굵게) + 크롬 램
      const NP = [[-2.2, 0.99], [-2.203, 1.02], [-2.207, 1.05], [-2.203, 1.076], [-2.188, 1.093], [-2.163, 1.1], [-2.135, 1.096], [-2.112, 1.083], [-2.1, 1.064]], Lb = [], Rb = [];
      for (let i = 0; i < NP.length; i++) { const p = NP[Math.max(0, i - 1)], q = NP[Math.min(NP.length - 1, i + 1)], dz = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dz, dy) || 1, w = lerp(0.032, 0.016, i / (NP.length - 1)) / 2; Lb.push([NP[i][0] - dy / l * w, NP[i][1] + dz / l * w]); Rb.push([NP[i][0] + dy / l * w, NP[i][1] - dz / l * w]); }
      const NO = [...Lb, ...Rb.reverse()].map(Lz), UL = nrm([0, 0.2, -0.04]), rc = mul(UL, 0.0675);
      both((s) => {
        wing.gloss.add(aurShape(NO, 0.012, 'zy', 0), mtx(s * XS - 0.006, 0, 0), CB);
        wing.chrome.add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.275, 8, 1, true), mtx(s * XS, rc[1], rc[2], -0.197, 0, 0), 0xd5dbe1);
        WL.add(aurShape(NO.filter((_, i) => i % 3 === 0), 0.012, 'zy', 0), mtx(s * XS - 0.006, 0, 0), CB);
      });
      { const S = st(0.45), f0 = AFc(0.26).filter((_, i) => i % 2 === 0).map(([z, y]) => { const q = wp(0, z, y, S); return [q[2], q[1]]; }); WL.add(aurShape(f0, 2 * SPAN, 'zy', 0), mtx(-SPAN, 0, 0), CB); }
      wing.gloss.lo = WL; wing.chrome.lo = false; }
    //  받침 (고정 · 지느러미 마루 위 카본 장화 · 위에 열 변색 티타늄 고리와 검은 구멍)
    both((s) => {
      gloss.add(aurShape([[-2.125, 0.925], [-2.14, 0.955], [-2.17, 0.985], [-2.2, 0.998], [-2.232, 0.991], [-2.262, 0.963], [-2.28, 0.925]], 0.044, 'zy', 0.005), mtx(s * XS - 0.022, 0, 0), CB);
      { const n0 = chrome.p.length; chrome.add(new THREE.TorusGeometry(0.015, 0.0035, 5, 12), mtx(s * XS, YS, ZS, Math.PI / 2 - 0.197, 0, 0), 0); grad(chrome, n0, (x, y, z) => TI(clamp(0.5 + (z - ZS) / 0.03, 0, 1))); }
      matte.add(new THREE.CircleGeometry(0.0125, 10).rotateX(-Math.PI / 2), mtx(s * XS, YS - 0.0005, ZS), DK);
      lo.gloss.box(s * XS - 0.025, 0.925, -2.275, s * XS + 0.025, 0.998, -2.13, CB);
    });

    // ---------- 뒤 (2026-12-21 · 하나로 묶은 디퓨저 + 배기 · 날카로운 화살 후미등): 꼬리 띠의 큰 화살 셋(꽉 찬 뾰족 V) · 위아래 빛 안내선 → 엉덩이로 꺾여 내려가는 빛 길 · 후진등 · 방패 · 카본 덕테일 입술(가운데 제동등)
    //            홈 안: 검은 띠(크롬 FULMINE) · 벌집 그물 · 번호판(위로 올림) · 아래는 카본 디퓨저 판 — 디퓨저 날이 차 밑에서 판 위까지 올라와 윗입술(빨간 날)과 칸을 이룸
    //            가운데 칸 = 열 변색 티타늄 2구 배기(이중 벽 · 칸막이) + 사이 F1 식 빨간 등 · 바깥 날 둘은 엉덩이 밑 · 날 아래 끝은 바닥(0.19 m)에서 뒤로 올라감(이빨처럼 늘어지지 않음) ----------
    //  후미등 윤곽 (투영면 RP: X = x · Y = y) — 꼬리 끝을 따라 가는 날(안쪽 끝 뾰족) + 바깥 끝에서 엉덩이로 꺾여 내려가는 띠 (둘 다 볼록 · 테는 합친 윤곽)
    const TLB = (s) => [[0.3, 0.846], [0.37, 0.875], [0.865, 0.877], [0.895, 0.862], [0.79, 0.816], [0.36, 0.818]].map(([x, y]) => [s * x, y]);
    const TLK = (s) => [[xe(0.6) + 0.008, 0.6], [xe(0.6) + 0.048, 0.6], [0.89, 0.856], [0.8, 0.818]].map(([x, y]) => [s * x, y]);
    const TLO = (s) => [[0.3, 0.846], [0.37, 0.875], [0.865, 0.877], [0.895, 0.862], [xe(0.6) + 0.048, 0.6], [xe(0.6) + 0.008, 0.6], [0.794, 0.816], [0.36, 0.818]].map(([x, y]) => [s * x, y]);
    both((s) => {
      for (const Q of [TLB(s), TLK(s)]) { fillPoly(gloss, RP, Q, 0.03, 0.002, 0x1c0304); fillPoly(sglass, RP, Q, 0.03, 0.012, 0x6a3a40); }
      aurPatch(chrome, RP, quadUV([[s * 0.335, 0.838], [s * 0.42, 0.84], [s * 0.42, 0.857], [s * 0.355, 0.857]]), 2, 1, 0.005, 0xe4e8ec);   // 후진등
      aurRim(chrome, RP, TLO(s), [[-0.003, 0.012], [0.001, 0.015], [0.005, 0.011], [0.008, -0.003]], 0xd9dee4, undefined, 0.03);
      aurPatch(lo.tail, RP, quadUV([[s * 0.33, 0.82], [s * 0.88, 0.82], [s * 0.88, 0.874], [s * 0.35, 0.874]]), 2, 1, 0.012, TLR);
      aurPatch(lo.tail, RP, quadUV(TLK(s)), 1, 2, 0.012, TLR);
    });
    //  순차: 화살 셋(안 → 밖 · 꽉 찬 V = 위아래 반쪽 둘) → 빛 길(위 선 · 꺾인 선 · 아래 선) → 나머지(옆 감싼 조각 · F1 등)
    const ARW = (s, x0) => { const w = 0.023, L = 0.034, yT = 0.869, yB = 0.825, yM = 0.847; return [[[x0, yT], [x0 + w, yT], [x0 + w + L, yM], [x0 + L, yM]], [[x0 + L, yM], [x0 + w + L, yM], [x0 + w, yB], [x0, yB]]].map((Q) => Q.map(([x, y]) => [s * x, y])); };
    for (const x0 of [0.46, 0.565, 0.67]) { both((s) => { for (const Q of ARW(s, x0)) aurPatch(fx.tail, RP, quadUV(Q), 2, 1, 0.016, 0xff3442); }); mark('tail'); }
    both((s) => { aurStrip(fx.tail, RP, [[s * 0.385, 0.8715], [s * 0.86, 0.873]], 0.004, 0.016, 0xff3a48, 8); aurStrip(fx.tail, RP, [[s * 0.862, 0.846], [s * (xe(0.615) + 0.028), 0.615]], 0.01, 0.016, 0xff3a48, 8); aurStrip(fx.tail, RP, [[s * 0.43, 0.8215], [s * 0.78, 0.8195]], 0.004, 0.016, 0xff3a48, 6); }); mark('tail');
    { // 꼬리 띠 가운데 번개 방패
      const p = RP(0, 0.846), n = aurN(RP, 0, 0.846), M = (o) => faceM(add(p, mul(n, o)), n, 0.045);
      chrome.add(shapeG(SHIELD.map(([x, y]) => [x * 1.14, y * 1.1 - 0.01])), M(0.003), 0xd9dee4); gloss.add(shapeG(SHIELD), M(0.005), RED); fx.emb.add(shapeG(BOLT), M(0.007), 0xfff1dc); }
    { // 덕테일 입술 (카본 · 꼬리 끝을 따라 1.5 cm 들림 — 날카로운 가로 끝) · 가운데 제동등
      const E = Array.from({ length: 13 }, (_, i) => 0.8 * i / 12);
      const P = E.map((x) => [[x, B.topY(ZT + 0.045, x) - 0.003, ZT + 0.045], [x, B.topY(ZT, x) + 0.015, ZT - 0.014], [x, B.topY(ZT, x) - 0.012, ZT - 0.016]]);
      grid(P, P.map((r) => r.map(() => CB)), false, () => [gloss, CB], () => [0, 0.5, -1]); const Q = P.map((r) => r.map(([x, y, z]) => [-x, y, z])); grid(Q, Q.map((r) => r.map(() => CB)), false, () => [gloss, CB], () => [0, 0.5, -1]);
      lo.gloss.box(-0.8, B.topY(ZT, 0) - 0.01, ZT - 0.016, 0.8, B.topY(ZT, 0) + 0.015, ZT + 0.04, CB);
      const yb = B.topY(ZT, 0); fx.brake.box(-0.11, yb - 0.004, ZT - 0.0185, 0.11, yb + 0.006, ZT - 0.0165, 0xff1a2a); lo.brake.box(-0.11, yb - 0.004, ZT - 0.019, 0.11, yb + 0.006, ZT - 0.016, 0xff1a2a); }
    const ZE = -2.345, YD = 0.53;
    { // 홈 안 (벽 z = ZW): 검은 띠 + 크롬 글자 · 벌집 그물(뒤 냉각 날 · 번호판 자리 비움) · 번호판 · 카메라
      aurPatch(gloss, RP, quadUV([[-xe(0.744) + 0.004, 0.744], [xe(0.744) - 0.004, 0.744], [xe(0.786) - 0.004, 0.786], [-xe(0.786) + 0.004, 0.786]]), 14, 1, 0.003, BK);
      text(chrome, 'FULMINE', (u, v) => { const p = RP(-u, 0.765 + v); return [p[0], p[1], p[2] - 0.0045]; }, [0, 0, -1], 0.022, 0.0042, 0xe8ecf0, 1.3);
      const M = [[-xe(YD) + 0.004, YD], [xe(YD) - 0.004, YD], [xe(0.742) - 0.004, 0.742], [-xe(0.742) + 0.004, 0.742]], PLT = [[-0.235, 0.565], [0.235, 0.565], [0.235, 0.715], [-0.235, 0.715]];
      fillPoly(matte, RP, M, 0.07, 0.002, MESH);
      for (let k = 0; k < 16; k++) { const x = lerp(-0.7, 0.7, k / 15); if (Math.abs(x) < xe(YD) - 0.01) fin(matte, RP, [x, Math.abs(x) < 0.25 ? 0.718 : YD + 0.01], [x, 0.735], 0, 0.014, 0.006, 0x1d1f23); }
      honey(matte, RP, M, 0.028, 0.02, 0.005, 0x1d1f23, [PLT]);
      aurPatch(gloss, RP, quadUV([[-0.218, 0.572], [0.218, 0.572], [0.218, 0.708], [-0.218, 0.708]]), 4, 1, 0.006, BK);
      aurPatch(matte, RP, quadUV([[-0.2, 0.584], [0.2, 0.584], [0.2, 0.698], [-0.2, 0.698]]), 4, 1, 0.009, 0xc6cbd1);
      text(matte, 'FR 006', (u, v) => { const p = RP(-u, 0.641 + v); return [p[0], p[1], p[2] - 0.0105]; }, [0, 0, -1], 0.056, 0.008, 0x15161a, 0.32);
      for (const x of [-0.18, 0.18]) chrome.add(new THREE.CircleGeometry(0.006, 8).rotateY(Math.PI), mtx(x, 0.689, RP(x, 0.689)[2] - 0.0105), 0xc4cad1);
      aurPatch(chrome, RP, quadUV([[-0.08, 0.712], [0.08, 0.712], [0.08, 0.718], [-0.08, 0.718]]), 2, 1, 0.008, 0xeef2f5);
      aurPatch(gloss, RP, quadUV([[-0.026, 0.546], [0.026, 0.546], [0.026, 0.566], [-0.026, 0.566]]), 1, 1, 0.012, BK);
      const cz = RP(0, 0.556)[2]; chrome.add(new THREE.RingGeometry(0.006, 0.009, 10, 1).rotateY(Math.PI), mtx(0, 0.556, cz - 0.0135), 0xc4cad1); matte.add(new THREE.CircleGeometry(0.006, 10).rotateY(Math.PI), mtx(0, 0.556, cz - 0.0133), 0x040405);
      lo.matte.add(new THREE.PlaneGeometry(0.4, 0.114).rotateY(Math.PI), mtx(0, 0.641, ZW - 0.012), 0xd6dade);
      both((s) => { // 엉덩이: 반사판 · 주차 센서
        aurPatch(gloss, RP, quadUV([[s * 0.69, 0.425], [s * 0.83, 0.425], [s * 0.83, 0.447], [s * 0.7, 0.447]]), 3, 1, 0.003, 0x7a0d12);
        const ps = RP(s * 0.78, 0.52); if (ps) matte.add(new THREE.CircleGeometry(0.011, 8).rotateY(Math.PI), mtx(ps[0], ps[1], ps[2] - 0.002), 0x2a2c30); }); }
    { // 디퓨저 + 배기 (한 덩어리): 카본 판(홈 아래 0.37 ~ 0.53) · 윗입술(빨간 날) · 날 열(차 밑 → 판 위 · 칸) · 가운데 칸 = 배기 둘 + F1 식 등
      const y0 = F.y0, YB = (z) => lerp(0.19, 0.355, clamp((z + 1.86) / (ZE + 1.86), 0, 1)), xl = xe(YD) - 0.004;
      fillPoly(gloss, RP, [[-xe(0.372) + 0.004, 0.372], [xe(0.372) - 0.004, 0.372], [xl, YD], [-xl, YD]], 0.06, 0.002, CB2);
      gloss.add(aurShape([[-xl, ZW + 0.004], [xl, ZW + 0.004], [xl - 0.012, ZT - 0.008], [-xl + 0.012, ZT - 0.008]], 0.012, 'xz', 0.002), mtx(0, YD, 0), CB);
      ribbon(gloss, [[-xl + 0.016, ZT - 0.0105], [xl - 0.016, ZT - 0.0105]].map(([x, z]) => ({ p: [x, YD + 0.006, z], n: [0, 0, -1] })), 0.006, RED);
      lo.gloss.box(-xl, YD, ZT - 0.008, xl, YD + 0.012, ZW, CB); lo.gloss.add(new THREE.PlaneGeometry(2 * xl, YD - 0.372).rotateY(Math.PI), mtx(0, (YD + 0.372) / 2, ZW - 0.003), CB);
      //  날 여섯(±0.19 · 0.36 · 0.52): 차 밑 경사 천장 → 벽 → 판 위 윗입술까지 — 아래 끝은 경사 천장 4 cm 밑 · 뒷날은 꼬리 끝(ZT)에서 아래로 갈수록 안으로 기움 (늘어진 이빨 없음)
      for (const x of [0.19, 0.36, 0.52]) {
        const z0 = -1.86, top = Array.from({ length: 6 }, (_, i) => { const z = lerp(z0, ZW, i / 5); return [z, y0(z) - 0.003]; });
        const pr = [...top, [ZW + 0.004, YD + 0.004], [ZT - 0.004, YD + 0.004], [ZW - 0.04, 0.345], ...[0.8, 0.6, 0.4, 0.2].map((t) => { const z = lerp(z0, ZW - 0.04, t); return [z, Math.max(YB(z), y0(Math.max(z, ZW)) - 0.04)]; })];
        for (const s of [1, -1]) gloss.add(aurShape(pr, 0.012, 'zy', 0.0015), mtx(s * x - 0.006, 0, 0), CB);
      }
      //  가운데 칸: 검은 받침 · 배기 둘(검은 테 · 바깥 관 열 변색 티타늄 · 안 관 · 끝 고리 · 구멍 뚫린 칸막이) · 사이 F1 식 등
      fillPoly(gloss, RP, [[-0.178, 0.378], [0.178, 0.378], [0.178, YD - 0.004], [-0.178, YD - 0.004]], 0.06, 0.004, BK);
      const EX = 0.095, EY = 0.452, ER = 0.056, EL = 0.07;
      both((s) => {
        const x = s * EX;
        gloss.add(new THREE.RingGeometry(ER, ER + 0.014, 24, 1).rotateY(Math.PI), mtx(x, EY, ZW - 0.006), 0x1d1f23);
        for (const [r, z, c] of [[ER, ZW - EL / 2, 1], [ER - 0.012, ZW - EL / 2 + 0.004, 0.6]]) { const n0 = chrome.p.length; chrome.add(cylZ(r, r, EL, 22, true), mtx(x, EY, z), 0); grad(chrome, n0, (px, py, pz) => TI(clamp((ZW - 0.01 - pz) / 0.06 * c, 0, 1))); }
        { const n0 = chrome.p.length; chrome.add(new THREE.TorusGeometry(ER - 0.006, 0.0065, 5, 22), mtx(x, EY, ZW - EL), 0); grad(chrome, n0, (px, py) => mixHex(0xe2e6ea, 0x5f7fd0, clamp(1 - Math.hypot(px - x, py - EY) / ER, 0, 1) * 6)); }
        matte.add(new THREE.CircleGeometry(ER - 0.013, 18).rotateY(Math.PI), mtx(x, EY, ZW - 0.028), 0x1a1b1d);
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; matte.add(new THREE.CircleGeometry(0.0055, 6).rotateY(Math.PI), mtx(x + Math.cos(a) * 0.025, EY + Math.sin(a) * 0.025, ZW - 0.0285), 0x030303); }
        matte.add(new THREE.CircleGeometry(0.012, 10).rotateY(Math.PI), mtx(x, EY, ZW - 0.0285), 0x030303);
        lo.gloss.add(cylZ(ER, ER, EL, 8, false), mtx(x, EY, ZW - EL / 2), 0x6a6f88);
      });
      gloss.box(-0.019, 0.392, ZW - 0.05, 0.019, 0.512, ZW - 0.004, BK); fx.tail.box(-0.012, 0.402, ZW - 0.054, 0.012, 0.502, ZW - 0.05, 0xff2030);
      lo.tail.box(-0.012, 0.402, ZW - 0.054, 0.012, 0.502, ZW - 0.048, 0xff2030);
      // 옆으로 감싼 후미등 조각 (꼬리 끝 옆)
      both((s) => { const f = SD(s); aurStrip(fx.tail, f, [[-2.18, 0.872], [-2.25, 0.868], [-2.305, 0.858]], 0.012, 0.003, TLR, 2); aurStrip(lo.tail, f, [[-2.18, 0.872], [-2.305, 0.858]], 0.012, 0.006, TLR, 1); }); }
    mark('tail');

    // ---------- 실내: 대시(계기판 후드 · 가운데 화면 · 송풍구 · 빨간 빛 띠) · D 자 핸들 · 카본 콘솔(빨간 시동 단추) · 버킷 넷(빨간 스티치) · 도어 트림 ----------
    matte.add(aurShape([[0.95, 0.8], [0.74, 0.905], [0.62, 0.914], [0.52, 0.91], [0.462, 0.884], [0.44, 0.8], [0.5, 0.66], [0.62, 0.58], [0.95, 0.58]], 1.42, 'zy', 0.01), mtx(-0.71, 0, 0), DASH);
    gloss.add(aurShape([[0.6, 0.918], [0.52, 0.914], [0.472, 0.894], [0.478, 0.886], [0.53, 0.904], [0.6, 0.908]], 1.3, 'zy', 0.004), mtx(-0.65, 0, 0), CB);
    matte.add(aurShape([[0.66, 0.914], [0.56, 0.99], [0.5, 0.992], [0.485, 0.945], [0.53, 0.912]], 0.3, 'zy', 0.012), mtx(0.25, 0, 0), DASH);
    gloss.box(0.29, 0.895, 0.508, 0.51, 0.972, 0.52, 0x050608, -0.5, 0, 0);
    const SCR = [{ id: 'cluster', p: [0.4, 0.933, 0.502], w: 0.2, h: 0.07, rx: -0.5 }, { id: 'center', p: [0, 0.96, 0.548], w: 0.24, h: 0.1, rx: -0.35 }];
    { const s = SCR[1], M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(s.rx, Math.PI, 0, 'YXZ')), n = new THREE.Vector3(0, 0, 1).applyMatrix4(M);
      const g = new THREE.BoxGeometry(s.w + 0.022, s.h + 0.022, 0.012); g.applyMatrix4(M); gloss.add(g, mtx(s.p[0] - n.x * 0.008, s.p[1] - n.y * 0.008, s.p[2] - n.z * 0.008), 0x08090b);
      gloss.box(-0.03, 0.9, 0.55, 0.03, 0.93, 0.6, CB); }
    for (const x of [-0.6, 0.6, -0.2, 0.2]) { chrome.add(new THREE.RingGeometry(0.026, 0.034, 14, 1).rotateY(Math.PI), mtx(x, 0.83, 0.428, -0.1, 0, 0), 0xb9bfc7); matte.add(new THREE.CircleGeometry(0.026, 12).rotateY(Math.PI), mtx(x, 0.83, 0.431, -0.1, 0, 0), 0x0b0c0e); }
    fx.amb.box(-0.62, 0.668, 0.47, 0.62, 0.675, 0.477, AMBI);
    { const Wm = mtx(0.4, 0.98, 0.42, -0.45, 0, 0), L = (x, y, z, rx = 0, ry = 0, rz = 0) => Wm.clone().multiply(mtx(x, y, z, rx, ry, rz)), gap = 1.3;
      matte.add(new THREE.TorusGeometry(0.17, 0.021, 6, 20, TAU - gap), L(0, 0, 0, 0, 0, -Math.PI / 2 + gap / 2), 0x151618);
      matte.add(new THREE.CylinderGeometry(0.021, 0.021, 2 * 0.17 * Math.sin(gap / 2), 7).rotateZ(Math.PI / 2), L(0, -0.17 * Math.cos(gap / 2), 0), 0x151618);
      gloss.add(new THREE.CylinderGeometry(0.052, 0.058, 0.05, 14).rotateX(Math.PI / 2), L(0, 0, 0.012), CB);
      gloss.add(shapeG(SHIELD), L(0, 0.004, -0.0145, 0, Math.PI, 0).multiply(mtx(0, 0, 0, 0, 0, 0, 0.045, 0.045, 1)), RED);
      for (const [a, l] of [[0, 0.115], [Math.PI, 0.115], [-Math.PI / 2, 0.1]]) gloss.add(new THREE.BoxGeometry(l, 0.028, 0.014), L(Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.006, 0, 0, a), CB);
      gloss.add(new THREE.BoxGeometry(0.014, 0.024, 0.01), L(0, 0.168, -0.002), RED);
      tube(matte, [0.4, 0.955, 0.47], [0.4, 0.86, 0.6], 0.03, 0x1b1c1e, 8);
      for (const s of [1, -1]) gloss.add(aurShape([[0, 0], [0.012, 0.11], [-0.012, 0.11], [-0.02, 0]], 0.006, 'xy', 0.002), L(s * 0.11, 0.035, 0.03, 0, 0, s * -1.2), CB); }
    gloss.add(aurShape([[0.46, 0.7], [0.3, 0.66], [0.0, 0.56], [-0.5, 0.52], [-1.4, 0.5], [-1.45, 0.29], [0.46, 0.29]], 0.18, 'zy', 0.012), mtx(-0.09, 0, 0), CB);
    fx.amb.add(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 12), mtx(0, 0.578, -0.08, 0.08, 0, 0), 0xff2030);
    chrome.add(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 12), mtx(0, 0.572, -0.08, 0.08, 0, 0), 0xc4cad1);
    tube(chrome, [0, 0.555, -0.3], [0, 0.63, -0.33], 0.008, 0xc8ccd1, 6); ball(gloss, 0, 0.64, -0.335, 0.018, 0.022, 0.022, CB, 8);
    both((s) => fx.amb.box(s * 0.103, 0.5, -0.1, s * 0.105, 0.508, -1.3, AMBI));
    //  버킷: x · 엉덩이 z · bk(등판 기울기 배) · h(등판 꼭대기) — 볼스터 · 가운데 알칸타라 · 빨간 스티치
    const bucket = (x, z, bk, h) => {
      const fl = 0.27, wd = 0.46, Z = ([o, y]) => [z + (o < -0.12 ? o * bk : o), y];
      matte.add(aurShape([[0.36, fl + 0.16], [0.36, fl + 0.21], [0.06, fl + 0.17], [-0.12, fl + 0.18], [-0.2, fl + 0.24], [-0.3, h - 0.08], [-0.32, h], [-0.4, h], [-0.4, h - 0.12], [-0.3, fl + 0.12], [-0.16, fl + 0.02], [0.3, fl + 0.02]].map(Z), wd - 0.12, 'zy', 0.018), mtx(x - (wd - 0.12) / 2, 0, 0), SEAT);
      for (const s of [1, -1]) {
        const xb = x + s * (wd / 2 - 0.045);
        matte.add(aurShape([[0.3, fl + 0.2], [0.34, fl + 0.27], [0.02, fl + 0.27], [-0.17, fl + 0.36], [-0.24, h - 0.24], [-0.3, h - 0.12], [-0.37, h - 0.14], [-0.33, fl + 0.18], [-0.12, fl + 0.06], [0.24, fl + 0.06]].map(Z), 0.05, 'zy', 0.016), mtx(xb - 0.025, 0, 0), SEAT);
        const st = [[0.34, fl + 0.287], [0.02, fl + 0.287], [-0.17, fl + 0.377], [-0.24, h - 0.223], [-0.3, h - 0.103]].map(Z);
        for (let i = 0; i < st.length - 1; i++) tube(matte, [xb - s * 0.024, st[i][1], st[i][0]], [xb - s * 0.024, st[i + 1][1], st[i + 1][0]], 0.003, RED, 3);
        const xi2 = x + s * ((wd - 0.24) / 2 + 0.004), A = Z([-0.215, fl + 0.3]), Bb = Z([-0.28, h - 0.2]);
        tube(matte, [xi2, A[1], A[0] + 0.006], [xi2, Bb[1], Bb[0] + 0.006], 0.0032, RED, 3); tube(matte, [xi2, fl + 0.226, z + 0.3], [xi2, fl + 0.19, z + 0.06], 0.0032, RED, 3);
      }
      matte.add(aurShape([[-0.215, fl + 0.3], [-0.28, h - 0.2], [-0.295, h - 0.2], [-0.23, fl + 0.3]].map(Z), wd - 0.24, 'zy', 0), mtx(x - (wd - 0.24) / 2, 0, 0), INS);
      matte.add(aurShape([[0.3, fl + 0.214], [0.06, fl + 0.178], [0.06, fl + 0.186], [0.3, fl + 0.222]], wd - 0.24, 'zy', 0), mtx(x - (wd - 0.24) / 2, 0, 0), INS);
      lo.matte.box(x - 0.22, fl + 0.02, z - 0.2, x + 0.22, fl + 0.2, z + 0.34, SEAT); lo.matte.box(x - 0.22, fl + 0.1, Z([-0.4, 0])[0], x + 0.22, h, Z([-0.24, 0])[0], SEAT);
    };
    for (const s of [1, -1]) { bucket(s * 0.4, -0.3, 1, 1.2); bucket(s * 0.4, -1.22, 0.72, 1.1); }
    // 도어 트림: 빨간 빛 띠 · 카본 띠 · 빨간 스티치 · 당김 끈 · 뒤 콘솔
    both((s) => {
      const wb = (z) => T.wbF(z), zs = [0.6, 0.3, 0.0, -0.3, -0.6, -0.9, -1.2, -1.4];
      ribbon(fx.amb, zs.map((z) => ({ p: [s * (wb(z) - 0.049), F.yS(z) - 0.055, z], n: [-s, 0, 0] })), 0.006, AMBI);
      ribbon(gloss, zs.slice(0, 5).map((z) => ({ p: [s * (wb(z) - 0.06), F.yS(z) - 0.12, z], n: [-s, 0, 0] })), 0.05, CB);
      for (let i = 0; i < 4; i++) { const a = zs[i], b = zs[i + 1]; tube(matte, [s * (wb(a) - 0.053), F.yS(a) - 0.093, a], [s * (wb(b) - 0.053), F.yS(b) - 0.093, b], 0.0028, RED, 3); }
      gloss.box(s * (wb(0.1) - 0.075), 0.7, 0.02, s * (wb(0.1) - 0.062), 0.716, 0.2, RED);
    });
    gloss.box(-0.12, 0.29, -1.05, 0.12, 0.5, -1.5, CB);
    // 뒷바퀴 집 덮개 (실내에서 바퀴가 보이지 않게 · 뒷좌석 옆 팔걸이)
    both((s) => { const hb = new THREE.CylinderGeometry(0.4, 0.4, 0.15, 14, 1, false, 0, Math.PI); hb.rotateZ(Math.PI / 2); matte.add(hb, mtx(s * 0.71, WR + 0.02, ZR), TR); matte.box(s * 0.635, 0.27, ZR - 0.41, s * 0.79, WR + 0.02, ZR + 0.41, TR); fx.amb.box(s * 0.634, 0.55, ZR - 0.2, s * 0.636, 0.556, ZR + 0.2, AMBI); });
    lo.matte.add(new THREE.BoxGeometry(1.42, 0.3, 0.4), mtx(0, 0.76, 0.62), DASH);

    // ---------- 바퀴 (2026-12-21): 7 Y 살 단조 휠(건메탈 · 깎은 면 · 허브에서 테 밑으로 오목하게 · 빨간 핀라인 · 센터락) · 구멍 + 굽은 홈 디스크 · 'FR' 빨간 캘리퍼 · 글자 타이어 ----------
    const ri = 0.245;
    const tyreV = new VB(); merge(tyreV, tyre(WR, WW, ri, 26));
    for (const sd of [1, -1]) text(tyreV, 'FULMINE R', (u, v) => { const r = 0.292 + v, a = sd * u / 0.292 + Math.PI / 2; return [sd * (WW / 2 * 1.03 + 0.0015), Math.sin(a) * r, Math.cos(a) * r]; }, [sd, 0, 0], 0.02, 0.0035, 0x8c9095, 0.45);
    const wheel = tyreV.build(), rim = rimY(WR, WW, ri, RA);
    wheel.userData.lo = tyreLo(WR, WW, ri, 0x1c1d20); rim.userData.lo = 0;
    calipers(gloss, wheels, WW, WR, RA);
    for (const [x, y, z] of wheels) { const s = Math.sign(x), xf = x + s * 0.0545; text(gloss, 'FR', (u, v) => [xf, y + 0.197 + v, z - s * u], [s, 0, 0], 0.034, 0.007, 0xf2f2f2, 0.25); }

    // ---------- 거리 단계 · 묶음 ----------
    body.lo = lo.body; gloss.lo = lo.gloss; matte.lo = lo.matte; sglass.lo = lo.sglass; chrome.lo = false;
    fx.hl0.lo = lo.hl0; fx.tail.lo = lo.tail; fx.brake.lo = lo.brake; fx.amber.lo = false; fx.hl1.lo = false; fx.emb.lo = false; fx.amb.lo = false;
    // 순차 점등: 묶음의 지오메트리를 차마다 앞에서부터 그림 (rev 0~1 → 지은 칸 수 · 1 = 전부)
    const hook = (m, cp) => {
      if (!m || m.userData.seq) return; m.userData.seq = 1; m.userData.rev = 1;
      m.onBeforeRender = (r, sc, cam, g) => { const f = m.userData.rev; if (f >= 1) return; const n = cp.length - 1; g.drawRange.count = !m.userData.hiG || g === m.userData.hiG ? cp[clamp(Math.floor(f * n + 1e-6), 0, n)] : Math.floor(g.attributes.position.count * f / 3) * 3; };
      m.onAfterRender = (r, sc, cam, g) => { g.drawRange.count = Infinity; };
    };
    const anim = (P, C) => {
      const F2 = P.fx; if (!F2) return; const st = C.st, on = !!C.drv;
      for (const k of ['hl0', 'tail', 'amber']) { hook(F2[k], CP[k]); if (F2[k]) F2[k].userData.rev = on && st.fs ? st.fs[k] : 1; }
    };
    return { body, gloss, matte, chrome, sglass, fx, mov: { wing }, wheel, rim, rimMat: 'gloss', wheels, wr: WR,
      efx: { kind: 'fulmine', screens: SCR, under: { w: 1.9, l: 4.3, z: 0.06 }, beams: [[0.54, 0.47, 2.3], [-0.54, 0.47, 2.3]], trail: { y: 0.55, z0: -1.95, z1: 1.8, x: 1.04 }, anim } };
  }
  VehModels.register('sedan_fulmine', () => build(VSKINS['sedan_fulmine']));
})();
