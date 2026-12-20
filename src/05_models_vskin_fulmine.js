// ============================================================
// 05_models_vskin_fulmine.js — FULMINE R (엡실론 V006 · 오픈 슈퍼카 · 세단 바탕 · kind 'fulmine') — v41
//  · 승인 시안(fulmine_concept_v2) 그대로: 낮은 쐐기 차체(1.18 m) · 지붕 없는 2+2 (헬멧이 낮은 앞유리 위로 나오는 것이 맞음 — 닫힌 지붕은 머리를 자름)
//  · 차체 = CoupeKit.Body 단면 로프트 · 도색 차체(body 묶음 · 정점 색 흰색 — 05_models_vpaint.js 가 색 · 고급 도색 · 무늬를 그림)
//    문 오목면(scallop)이 뒤로 갈수록 깊어져 뒷바퀴 앞 큰 각진 흡입구가 됨(검은 그물 · 그물 뒤 냉각 날 · 대각선 차체색 날)
//  · 뒷좌석 뒤 낮은 롤 후프(1.13 m · 공기 흡입구 · 열 변색 티타늄 테)가 낮은 엔진 덮개 양옆 지느러미(버트레스)로 흘러 꼬리 끝까지 · 가운데 루버 카본 덮개(선 날 · 빨간 줄)
//  · 뒤(2026-12-21 낮추고 압축): 꼬리 끝 0.90 m(전 1.045) · 뒤 덮개는 거의 평평하게 내려감 · 뒤 오버행 10 cm 짧게 · 꼬리 면은 11 cm 띠뿐
//    꼬리 끝 아래는 10 cm 안으로 들어간 검은 벌집 판(차체 홈 — CoupeKit notch · 아래로 좁은 사다리꼴) · 양 모서리는 차체색 엉덩이가 범퍼까지 감쌈
//    지느러미 마루의 지지대 둘 위 가는 카본 날개(1.05~1.13 m · 덮개 위 15 cm) · 작은 끝판(빨간 윗날) · 거니 · 보조 제동등 · 지느러미 열 배출 틈
//  · 앞: 크롬 테 가는 헤드램프(프로젝터 둘 · 긴 LED + 사선 셋 · 순차 호박색 방향등) · 보닛 S 덕트(날 · 크롬 입술 · 빨간 줄) · 번개 방패 엠블럼
//        벌집 그물 흡입구(차체색 날로 나뉨) · 카본 스플리터(옆 날개 · 카나드) · 빨간 견인 고리 · 에어 커튼 · 펜더 루버
//  · 뒤: 꼬리 끝을 따라 가는 화살 LED 셋 후미등 → 바깥 끝에서 엉덩이로 꺾여 내려가는 빛 길 · 후진등 · 카본 덕테일 입술 · 가운데 번개 방패
//        검은 띠(크롬 FULMINE 글자) · 벌집 그물(뒤에 냉각 날) 속 높이 단 열 변색 티타늄 2구 배기(이중 벽) · 가운데 번호판 · 카메라
//        카본 선반 아래 큰 디퓨저(날 열 · 가운데 F1 식 등) · 엉덩이 반사판 · 센서
//  · 바퀴: 검은 10살 단조 휠(깎은 날 · 광택 테 · 센터락) · 구멍 뚫린 디스크 · 'FR' 빨간 캘리퍼 · 글자 새긴 타이어
//  · 빛(fx): hl0 LED 선 + 사선 · hl1 프로젝터 · tail 화살 · brake 보조 제동등 · emb 번개 · amb 실내 · amber 방향등 · 시동 순서는 08_vehicle_eps_fulmine.js
//    순차 점등: 같은 묶음 안에서 지은 순서대로 drawRange 를 늘려 그림(그리기 수가 늘지 않음 — efx.anim 이 차마다 onBeforeRender 로)
//  · 좌석 · 핸들 · 물리 · 충돌은 기본 세단 그대로 (앞유리는 고정 핸들 때문에 시안보다 20 cm 앞) · 실제 자동차 회사의 이름 · 로고 · 모양은 쓰지 않는다
// ============================================================
(() => {
  const K = VehModels.kit, { VB, mtx, tube, ball } = K, { mono, grid, aurShape, aurAirfoil, aurProj, aurN, aurPatch, aurRim, aurStrip, mixHex } = K.vs;
  const { Body, surf, ribbon, tyre, tyreLo, rimGeo, calipers, tri3, quad3, hexa, cylZ } = CoupeKit;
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

    // ---------- 앞: 엠블럼 · 가운데 · 옆 벌집 흡입구(차체색 날) · 에어 커튼 · 카본 스플리터(옆 날개 · 카나드) · 빨간 견인 고리 · 센서 ----------
    { const p = FR(0, 0.418), n = aurN(FR, 0, 0.418), M = (o, sc) => faceM(add(p, mul(n, o)), n, sc);
      chrome.add(shapeG(SHIELD.map(([x, y]) => [x * 1.14, y * 1.1 - 0.01])), M(0.003, 0.068), 0xd9dee4); gloss.add(shapeG(SHIELD), M(0.005, 0.068), RED); fx.emb.add(shapeG(BOLT), M(0.007, 0.068), 0xfff1dc); }
    { const Q = [[-0.34, 0.405], [0.34, 0.405], [0.425, 0.335], [0.415, 0.235], [-0.415, 0.235], [-0.425, 0.335]];
      fillPoly(matte, FR, Q, 0.04, 0.006, MESH);
      for (let k = 0; k < 15; k++) { const x = lerp(-0.38, 0.38, k / 14), [ya, yb] = yr(Q, x); fin(matte, FR, [x, ya + 0.01], [x, yb - 0.01], 0.0, 0.012, 0.005, 0x1a1c1f); }   // 라디에이터 날
      honey(matte, FR, Q, 0.026, 0.016, 0.005, 0x1d1f23);
      aurRim(gloss, FR, Q, [[-0.003, -0.004], [-0.003, 0.018], [0.006, 0.022], [0.016, 0]], BK, undefined, 0.05);
      const cp = FR(0, 0.39); chrome.add(new THREE.RingGeometry(0.009, 0.013, 10, 1), mtx(0, 0.39, cp[2] + 0.024), 0xc4cad1); matte.add(new THREE.CircleGeometry(0.009, 10), mtx(0, 0.39, cp[2] + 0.023), 0x040405);
      aurPatch(lo.matte, FR, quadUV([[-0.42, 0.235], [0.42, 0.235], [0.34, 0.405], [-0.34, 0.405]]), 3, 1, 0.045, MESH); }
    both((s) => {
      const Q = [[0.465, 0.235], [0.84, 0.24], [0.895, 0.36], [0.9, 0.45], [0.49, 0.41]].map(([x, y]) => [s * x, y]), BL = [[0.69, 0.236], [0.77, 0.238], [0.62, 0.423], [0.555, 0.417]].map(([x, y]) => [s * x, y]);
      fillPoly(matte, FR, Q, 0.035, 0.006, MESH);
      for (let k = 0; k < 6; k++) { const x = s * lerp(0.51, 0.87, k / 5), [ya, yb] = yr(Q, x); fin(matte, FR, [x, ya + 0.01], [x, yb - 0.01], 0, 0.012, 0.005, 0x1a1c1f); }
      honey(matte, FR, Q, 0.027, 0.016, 0.005, 0x1d1f23, [BL]);
      aurRim(body, FR, Q, [[-0.003, -0.004], [-0.003, 0.016], [0.006, 0.02], [0.016, 0]], W, undefined, 0.05);
      aurPatch(body, FR, quadUV(BL), 2, 5, 0.022, W); aurRim(body, FR, BL, [[0, -0.004], [0, 0.022]], W, undefined, 0.04);        // 차체색 대각 날
      aurPatch(lo.matte, FR, quadUV([[s * 0.465, 0.235], [s * 0.84, 0.24], [s * 0.9, 0.45], [s * 0.49, 0.41]]), 2, 1, 0.045, MESH);
      // 견인 고리 (빨강) · 센서
      const tz = (FR(s * 0.444, 0.24) || [0, 0, 2.42])[2]; gloss.box(s * 0.428, 0.207, tz - 0.01, s * 0.46, 0.249, tz + 0.022, RA);
      for (const x of [0.15, 0.31]) { const p = FR(s * x, 0.442); if (p) { const n = aurN(FR, s * x, 0.442); matte.add(new THREE.CircleGeometry(0.011, 8), faceM(add(p, mul(n, 0.002)), n), 0x2a2c30); } }
    });
    // 스플리터 (노즈 곡선 + 4 cm) · 끝 날개 · 카나드 둘
    { const R = []; for (let i = 0; i <= 7; i++) { const z = 1.84 + (2.44 - 1.84) * i / 7; R.push([B.sideX(z, 0.24) * 0.99 + 0.035, z]); }
      const xe = R[R.length - 1][0], Fr = []; for (let i = 1; i < 8; i++) { const x = xe - 2 * xe * i / 8; Fr.push([x, 2.44 + 0.045 - 0.02 * (x / xe) ** 2]); }
      gloss.add(aurShape([...R, ...Fr, ...R.slice().reverse().map(([x, z]) => [-x, z])], 0.02, 'xz', 0.004), mtx(0, 0.19, 0), CB);
      lo.gloss.add(aurShape([...R, ...Fr, ...R.slice().reverse().map(([x, z]) => [-x, z])], 0.02, 'xz', 0), mtx(0, 0.19, 0), CB);
      both((s) => {
        gloss.add(aurShape([[1.88, 0.205], [2.2, 0.205], [2.22, 0.245], [2.08, 0.27], [1.92, 0.26]], 0.012, 'zy', 0.002), mtx(s * (R[3][0] - 0.004) - 0.006, 0, 0), CB);   // 스플리터 끝 날개
        for (const [y, z0, z1] of [[0.345, 2.14, 2.34], [0.292, 2.18, 2.37]]) { const zs = [z0, (z0 + z1) / 2, z1], In = zs.map((z) => [B.sideX(z, y) - 0.012, z]), P = [...In, [In[2][0] + 0.06, z1 - 0.012], [In[1][0] + 0.075, zs[1]], [In[0][0] + 0.07, z0 + 0.03]].map(([x, z]) => [s * x, z]);
          gloss.add(aurShape(P, 0.007, 'xz', 0.002), mtx(0, y, 0), CB); }
      }); }
    // 보닛 S 덕트 (날 일곱 · 크롬 입술) · 빨간 가운데 줄 · 펜더 루버
    { const Q = [[-0.22, 2.16], [0.22, 2.16], [0.25, 1.88], [-0.25, 1.88]];
      aurPatch(matte, TP, quadUV([[-0.25, 1.88], [0.25, 1.88], [0.22, 2.16], [-0.22, 2.16]]), 6, 4, 0.0015, MESH);
      for (let k = 0; k < 7; k++) { const x = lerp(-0.18, 0.18, k / 6); fin(gloss, TP, [x, 1.9], [x * 0.92, 2.14], -0.004, 0.012, 0.006, BK); }
      aurRim(chrome, TP, Q, [[-0.003, -0.004], [-0.003, 0.008], [0.004, 0.011], [0.012, 0.005], [0.018, -0.003]], 0xd9dee4, undefined, 0.04);
      ribbon(gloss, Array.from({ length: 16 }, (_, k) => B.topP(lerp(0.9, 1.865, k / 15), 0, 0.0018)), 0.012, RED);
      lo.matte.box(-0.24, B.topY(2.0, 0) - 0.005, 1.88, 0.24, B.topY(2.0, 0) + 0.006, 2.16, MESH);
      both((s) => { for (let k = 0; k < 5; k++) { const z = 1.08 + k * 0.05; aurPatch(matte, TP, quadUV([[s * 0.715, z - 0.009], [s * 0.885, z - 0.009], [s * 0.885, z + 0.009], [s * 0.715, z + 0.009]]), 3, 1, 0.0015, MESH); } }); }

    // ---------- 옆: 문 뒤 큰 흡입구(그물 · 뒤 냉각 날 · 차체색 대각 날) · 펜더 배출구 · 에어 커튼 · 뒤 옆 배출구 · 사이드미러 · 옆 표시등 ----------
    const SIN = [[-0.42, 0.876], [-0.885, 0.88], [-0.892, 0.66], [-0.86, 0.53], [-0.7, 0.452]], BLD = [[-0.5, 0.876], [-0.585, 0.878], [-0.84, 0.5], [-0.765, 0.47]];
    both((s) => {
      const fd = SD(s);
      fillPoly(matte, fd, SIN, 0.06, 0.002, MESH);
      for (let k = 0; k < 8; k++) { const z = lerp(-0.47, -0.875, k / 7), [ya, yb] = yr(SIN, z); fin(matte, fd, [z, ya + 0.012], [z, yb - 0.012], 0, 0.014, 0.006, 0x1d1f23); }
      honey(matte, fd, SIN, 0.03, 0.02, 0.006, 0x1d1f23, [BLD]);
      aurRim(body, fd, SIN, [[-0.003, -0.004], [-0.003, 0.01], [0.006, 0.013], [0.014, 0.002]], W, undefined, 0.06);
      { const uv = quadUV(BLD); for (let k = 0; k < 6; k++) { const c = [[0, k / 6], [1, k / 6], [1, (k + 1) / 6], [0, (k + 1) / 6]].map(([u, v]) => uv(u, v)); hexa(body, c.map(([z, y]) => [s * (B.sideX(z, y) - 0.006), y, z]), c.map(([z, y]) => [s * (B.meshX(z, y) + 0.002), y, z]), W); } }
      // 앞 펜더 배출구 (날 셋 · 차체색 테)
      const FO = [[1.02, 0.64], [0.86, 0.69], [0.83, 0.46], [0.93, 0.42]];
      aurPatch(matte, fd, quadUV([[0.93, 0.42], [0.83, 0.46], [0.86, 0.69], [1.02, 0.64]]), 3, 5, 0.0015, MESH);
      for (const v of [0.28, 0.52, 0.76]) { const a = [lerp(0.93, 1.02, v) - 0.004, lerp(0.42, 0.64, v)], b = [lerp(0.83, 0.86, v) + 0.004, lerp(0.46, 0.69, v)]; fin(body, fd, a, b, -0.003, 0.009, 0.014, W); }
      aurRim(body, fd, FO, [[-0.003, -0.004], [-0.003, 0.007], [0.004, 0.01], [0.012, 0.004], [0.018, -0.003]], W, undefined, 0.06);
      // 에어 커튼 (앞바퀴 앞 세로 틈)
      const AC = [[1.9, 0.345], [1.8, 0.35], [1.77, 0.6], [1.86, 0.615]];
      aurPatch(matte, fd, quadUV(AC), 2, 4, 0.0015, MESH);
      aurRim(body, fd, AC, [[-0.003, -0.004], [-0.003, 0.006], [0.004, 0.009], [0.012, -0.003]], W, undefined, 0.06);
      // 뒤 옆 배출구 (엉덩이 뒷바퀴 뒤 · 벌집 · 가로 날 넷 · 낮아진 어깨에 맞춰 아래로)
      const RV = [[-1.82, 0.79], [-2.06, 0.805], [-2.17, 0.52], [-1.93, 0.5]];
      aurPatch(matte, fd, quadUV([[-1.93, 0.5], [-2.17, 0.52], [-2.06, 0.805], [-1.82, 0.79]]), 6, 4, 0.0015, MESH);
      honey(matte, fd, RV, 0.026, 0.008, 0.005, 0x1d1f23);
      for (const v of [0.2, 0.4, 0.6, 0.8]) finL(gloss, fd, [lerp(-1.93, -1.82, v) - 0.01, lerp(0.5, 0.79, v)], [lerp(-2.17, -2.06, v) + 0.01, lerp(0.52, 0.805, v)], -0.003, 0.014, 0.012, BK, 0.1);
      aurRim(body, fd, RV, [[-0.003, -0.004], [-0.003, 0.016], [0.004, 0.02], [0.014, 0.004], [0.02, -0.003]], W, undefined, 0.06);
      aurPatch(gloss, fd, quadUV([[-2.22, 0.43], [-2.3, 0.432], [-2.3, 0.454], [-2.22, 0.452]]), 2, 1, 0.003, 0x7a0d12);             // 뒤 반사판
      aurPatch(lo.matte, fd, quadUV([[-0.42, 0.876], [-0.885, 0.88], [-0.89, 0.62], [-0.7, 0.452]]), 2, 2, 0.016, MESH);
      aurPatch(lo.matte, fd, quadUV([[-1.93, 0.5], [-2.17, 0.52], [-2.06, 0.805], [-1.82, 0.79]]), 2, 1, 0.01, MESH);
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

    // ---------- 가는 고정 날개(덮개 위 15 cm): 카본 익형(2x2 능직) · 거니 · 작은 끝판(빨간 윗날) · 지느러미 위 지지대 둘(티타늄 볼트) · 보조 제동등 ----------
    { const CH = 0.36, AF = aurAirfoil(CH, 0.1, 0.05, 0.4, 9).slice().reverse(), a = 0.085, zc = -2.05, yc = 1.075, SPAN = 0.9, NX = 12, XS = 0.47;
      const wp = ([z, y]) => [zc + z * Math.cos(a) + y * Math.sin(a), yc + y * Math.cos(a) - z * Math.sin(a)];
      const prof = [...AF, AF[0]].map(wp), P = Array.from({ length: NX + 1 }, (_, i) => prof.map(([z, y]) => [SPAN * i / NX, y, z])), out = (p) => [0, p[1] - yc, p[2] - zc];
      grid(P, P.map((r) => r.map(() => CB)), false, (i, j) => [gloss, (i + j) % 2 ? CB : CB2], out);
      { const Q = P.map((r) => r.map(([x, y, z]) => [-x, y, z])); grid(Q, Q.map((r) => r.map(() => CB)), false, (i, j) => [gloss, (i + j) % 2 ? CB : CB2], out); }
      const te = wp([-CH / 2, 0]); gloss.box(-SPAN, te[1] - 0.005, te[0] - 0.002, SPAN, te[1] + 0.017, te[0] + 0.01, BK);
      fx.brake.box(-0.13, te[1] + 0.004, te[0] - 0.0045, 0.13, te[1] + 0.013, te[0] - 0.0025, 0xff1a2a); lo.brake.box(-0.13, te[1] + 0.004, te[0] - 0.006, 0.13, te[1] + 0.013, te[0] - 0.002, 0xff1a2a);
      //  끝판: 날개 끝을 감싸 아래로 휜 작은 판 · 지지대: 지느러미 꼭대기에서 앞으로 기운 날 (아래 받침 · 볼트)
      const END = [[-1.85, 1.088], [-2.255, 1.13], [-2.27, 1.006], ...bez([-2.27, 1.006], [-2.15, 0.996], [-1.98, 1.008], [-1.86, 1.05], 4).slice(1)];
      const yb = (z) => CR(z) - 0.006, PYL = [[-2.205, yb(-2.205)], ...bez([-2.085, yb(-2.085)], [-2.06, 1.0], [-2.03, 1.04], [-1.99, 1.07], 4), [-2.08, 1.075], ...bez([-2.095, 1.068], [-2.13, 1.03], [-2.17, 0.99], [-2.205, yb(-2.205) + 0.004], 3).slice(1, -1)];
      both((s) => {
        gloss.add(aurShape(END, 0.02, 'zy', 0.003), mtx(s > 0 ? SPAN : -SPAN - 0.02, 0, 0), CB);
        gloss.add(aurShape([[-1.85, 1.088], [-2.255, 1.13], [-2.255, 1.117], [-1.85, 1.076]], 0.024, 'zy', 0.002), mtx(s > 0 ? SPAN - 0.002 : -SPAN - 0.022, 0, 0), RED);
        gloss.add(aurShape(PYL, 0.022, 'zy', 0.004), mtx(s * XS - 0.011, 0, 0), 0x0e0f11);
        for (const [z, y] of [[-2.035, 1.05], [-2.07, 1.02]]) { const n0 = chrome.p.length; chrome.add(new THREE.CylinderGeometry(0.007, 0.007, 0.038, 6).rotateZ(Math.PI / 2), mtx(s * XS, y, z), 0); grad(chrome, n0, (x) => TI(clamp((Math.abs(x) - XS + 0.019) / 0.038, 0, 1))); }
        const za = -2.225, zb = -2.07, ya = CR(za) - 0.004, yb2 = CR(zb) - 0.004, ang = Math.atan2(yb2 - ya, zb - za);
        gloss.add(new THREE.BoxGeometry(0.07, 0.009, Math.hypot(zb - za, yb2 - ya)), mtx(s * XS, (ya + yb2) / 2 + 0.0015, (za + zb) / 2, -ang, 0, 0), 0x1d1f23);
        for (const z of [-2.2, -2.095]) chrome.add(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 6), mtx(s * XS, CR(z) + 0.005, z, -ang, 0, 0), 0xc4cad1);
        lo.gloss.box(s * SPAN, 1.0, -2.26, s * (SPAN + 0.02), 1.12, -1.86, CB);
        lo.gloss.add(aurShape(PYL, 0.022, 'zy', 0), mtx(s * XS - 0.011, 0, 0), 0x0e0f11);
      });
      lo.gloss.add(new THREE.BoxGeometry(SPAN * 2, 0.034, CH), mtx(0, yc, zc, a, 0, 0), CB); }

    // ---------- 뒤(낮추고 압축 · 2026-12-21): 꼬리 띠의 화살 LED 후미등 → 엉덩이로 꺾여 내려가는 빛 길 · 후진등 · 방패 · 카본 덕테일 입술
    //            홈 안: 검은 띠(크롬 FULMINE) · 벌집 그물(뒤 냉각 날) · 높이 단 티타늄 2구 배기(이중 벽) · 번호판 · 카메라 · 카본 선반 · 큰 디퓨저(날 열 · F1 식 등) · 엉덩이 반사판 · 센서 ----------
    //  후미등 윤곽 (투영면 RP: X = x · Y = y) — 꼬리 끝을 따라 가는 날(안쪽 끝 뾰족) + 바깥 끝에서 엉덩이로 꺾여 내려가는 띠 (둘 다 볼록 · 테는 합친 윤곽)
    const TLB = (s) => [[0.3, 0.846], [0.37, 0.875], [0.865, 0.877], [0.895, 0.862], [0.79, 0.816], [0.36, 0.818]].map(([x, y]) => [s * x, y]);
    const TLK = (s) => [[xe(0.6) + 0.008, 0.6], [xe(0.6) + 0.048, 0.6], [0.89, 0.856], [0.8, 0.818]].map(([x, y]) => [s * x, y]);
    const TLO = (s) => [[0.3, 0.846], [0.37, 0.875], [0.865, 0.877], [0.895, 0.862], [xe(0.6) + 0.048, 0.6], [xe(0.6) + 0.008, 0.6], [0.794, 0.816], [0.36, 0.818]].map(([x, y]) => [s * x, y]);
    both((s) => {
      for (const Q of [TLB(s), TLK(s)]) { fillPoly(gloss, RP, Q, 0.03, 0.002, 0x2a0508); fillPoly(sglass, RP, Q, 0.03, 0.012, 0x6a3a40); }
      aurPatch(matte, RP, quadUV([[s * 0.4, 0.83], [s * 0.86, 0.832], [s * 0.86, 0.862], [s * 0.4, 0.86]]), 8, 1, 0.004, 0x23272c);      // 반사판 띠
      aurPatch(chrome, RP, quadUV([[s * 0.335, 0.838], [s * 0.42, 0.84], [s * 0.42, 0.857], [s * 0.355, 0.857]]), 2, 1, 0.005, 0xe4e8ec);   // 후진등
      aurRim(chrome, RP, TLO(s), [[-0.003, 0.012], [0.001, 0.015], [0.005, 0.011], [0.008, -0.003]], 0xd9dee4, undefined, 0.03);
      aurPatch(lo.tail, RP, quadUV([[s * 0.33, 0.82], [s * 0.88, 0.82], [s * 0.88, 0.874], [s * 0.35, 0.874]]), 2, 1, 0.012, TLR);
      aurPatch(lo.tail, RP, quadUV(TLK(s)), 1, 2, 0.012, TLR);
    });
    //  순차: 화살 셋(안 → 밖) → 빛 길(위 선 · 꺾인 선 · 아래 선) → 나머지(옆 감싼 조각 · F1 등)
    for (const xk of [0.5, 0.6, 0.7]) { both((s) => { for (const y0 of [0.827, 0.867]) aurStrip(fx.tail, RP, [[s * xk, y0], [s * (xk + 0.032), 0.847]], 0.009, 0.016, TLR, 2); }); mark('tail'); }
    both((s) => { aurStrip(fx.tail, RP, [[s * 0.385, 0.8705], [s * 0.86, 0.872]], 0.005, 0.016, 0xff3a48, 8); aurStrip(fx.tail, RP, [[s * 0.862, 0.846], [s * (xe(0.615) + 0.028), 0.615]], 0.01, 0.016, 0xff3a48, 8); aurStrip(fx.tail, RP, [[s * 0.43, 0.8235], [s * 0.78, 0.8215]], 0.004, 0.016, 0xff3a48, 6); }); mark('tail');
    { // 꼬리 띠 가운데 번개 방패
      const p = RP(0, 0.846), n = aurN(RP, 0, 0.846), M = (o) => faceM(add(p, mul(n, o)), n, 0.045);
      chrome.add(shapeG(SHIELD.map(([x, y]) => [x * 1.14, y * 1.1 - 0.01])), M(0.003), 0xd9dee4); gloss.add(shapeG(SHIELD), M(0.005), RED); fx.emb.add(shapeG(BOLT), M(0.007), 0xfff1dc); }
    { // 덕테일 입술 (카본 · 꼬리 끝을 따라 1.5 cm 들림 — 날카로운 가로 끝)
      const E = Array.from({ length: 13 }, (_, i) => 0.8 * i / 12);
      const P = E.map((x) => [[x, B.topY(ZT + 0.045, x) - 0.003, ZT + 0.045], [x, B.topY(ZT, x) + 0.015, ZT - 0.014], [x, B.topY(ZT, x) - 0.012, ZT - 0.016]]);
      grid(P, P.map((r) => r.map(() => CB)), false, () => [gloss, CB], () => [0, 0.5, -1]); const Q = P.map((r) => r.map(([x, y, z]) => [-x, y, z])); grid(Q, Q.map((r) => r.map(() => CB)), false, () => [gloss, CB], () => [0, 0.5, -1]);
      lo.gloss.box(-0.8, B.topY(ZT, 0) - 0.01, ZT - 0.016, 0.8, B.topY(ZT, 0) + 0.015, ZT + 0.04, CB); }
    { // 홈 안 (벽 z = ZW): 검은 띠 + 크롬 글자 · 벌집 그물(뒤 냉각 날 · 배기 · 번호판 자리 비움)
      aurPatch(gloss, RP, quadUV([[-xe(0.744) + 0.004, 0.744], [xe(0.744) - 0.004, 0.744], [xe(0.786) - 0.004, 0.786], [-xe(0.786) + 0.004, 0.786]]), 14, 1, 0.003, BK);
      text(chrome, 'FULMINE', (u, v) => { const p = RP(-u, 0.765 + v); return [p[0], p[1], p[2] - 0.0045]; }, [0, 0, -1], 0.022, 0.0042, 0xe8ecf0, 1.3);
      const M = [[-xe(0.43) + 0.004, 0.43], [xe(0.43) - 0.004, 0.43], [xe(0.742) - 0.004, 0.742], [-xe(0.742) + 0.004, 0.742]], EX = 0.4, EY = 0.6, ER = 0.084;
      const sq = (x, y, r) => [[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]], PLT = [[-0.235, 0.46], [0.235, 0.46], [0.235, 0.676], [-0.235, 0.676]];
      fillPoly(matte, RP, M, 0.07, 0.002, MESH);
      for (let k = 0; k < 16; k++) { const x = lerp(-0.7, 0.7, k / 15), yb = Math.max(0.44, lerp(Y0T, YN, (Math.abs(x) - XB) / (XN - XB)) + 0.012); if (yb < 0.72) fin(matte, RP, [x, Math.abs(x) < 0.25 ? 0.682 : yb], [x, 0.735], 0, 0.014, 0.006, 0x1d1f23); }
      honey(matte, RP, M, 0.028, 0.02, 0.005, 0x1d1f23, [sq(EX, EY, 0.112), sq(-EX, EY, 0.112), PLT]);
      // 배기: 검은 테 · 바깥 관(열 변색 티타늄 · 벽 쪽 밀짚 금색 → 끝 파랑) · 안 관 · 끝 고리 · 구멍 뚫린 칸막이
      both((s) => {
        const x = s * EX;
        gloss.add(new THREE.RingGeometry(ER, ER + 0.026, 28, 1).rotateY(Math.PI), mtx(x, EY, ZW - 0.024), BK); gloss.add(new THREE.TorusGeometry(ER + 0.026, 0.004, 4, 28), mtx(x, EY, ZW - 0.024), 0x1d1f23);
        for (const [r, h, z, c] of [[ER, 0.11, ZW - 0.055, 1], [ER - 0.014, 0.11, ZW - 0.05, 0.6]]) { const n0 = chrome.p.length; chrome.add(cylZ(r, r, h, 24, true), mtx(x, EY, z), 0); grad(chrome, n0, (px, py, pz) => TI(clamp((ZW - 0.03 - pz) / 0.07 * c, 0, 1))); }
        { const n0 = chrome.p.length; chrome.add(new THREE.TorusGeometry(ER - 0.007, 0.0075, 6, 28), mtx(x, EY, ZW - 0.11), 0); grad(chrome, n0, (px, py) => mixHex(0xe2e6ea, 0x5f7fd0, clamp(1 - Math.hypot(px - x, py - EY) / ER, 0, 1) * 6)); }
        matte.add(new THREE.CircleGeometry(ER - 0.015, 20).rotateY(Math.PI), mtx(x, EY, ZW - 0.04), 0x1a1b1d);
        for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; matte.add(new THREE.CircleGeometry(0.0065, 6).rotateY(Math.PI), mtx(x + Math.cos(a) * 0.036, EY + Math.sin(a) * 0.036, ZW - 0.0405), 0x030303); }
        matte.add(new THREE.CircleGeometry(0.016, 10).rotateY(Math.PI), mtx(x, EY, ZW - 0.0405), 0x030303);
        lo.gloss.add(cylZ(ER, ER, 0.11, 8, false), mtx(x, EY, ZW - 0.055), 0x6a6f88);
        // 엉덩이: 반사판 · 주차 센서
        aurPatch(gloss, RP, quadUV([[s * 0.69, 0.425], [s * 0.83, 0.425], [s * 0.83, 0.447], [s * 0.7, 0.447]]), 3, 1, 0.003, 0x7a0d12);
        const ps = RP(s * 0.78, 0.52); if (ps) matte.add(new THREE.CircleGeometry(0.011, 8).rotateY(Math.PI), mtx(ps[0], ps[1], ps[2] - 0.002), 0x2a2c30);
      });
      // 번호판 (가상 · 밝은 판 · 검은 글자 · 크롬 볼트) · 번호판 등 · 카메라
      aurPatch(gloss, RP, quadUV([[-0.218, 0.478], [0.218, 0.478], [0.218, 0.622], [-0.218, 0.622]]), 4, 1, 0.006, BK);
      aurPatch(matte, RP, quadUV([[-0.2, 0.492], [0.2, 0.492], [0.2, 0.606], [-0.2, 0.606]]), 4, 1, 0.009, 0xc6cbd1);
      text(matte, 'FR 006', (u, v) => { const p = RP(-u, 0.549 + v); return [p[0], p[1], p[2] - 0.0105]; }, [0, 0, -1], 0.056, 0.008, 0x15161a, 0.32);
      for (const x of [-0.18, 0.18]) chrome.add(new THREE.CircleGeometry(0.006, 8).rotateY(Math.PI), mtx(x, 0.596, RP(x, 0.596)[2] - 0.0105), 0xc4cad1);
      aurPatch(chrome, RP, quadUV([[-0.08, 0.628], [0.08, 0.628], [0.08, 0.636], [-0.08, 0.636]]), 2, 1, 0.008, 0xeef2f5);
      aurPatch(gloss, RP, quadUV([[-0.028, 0.64], [0.028, 0.64], [0.028, 0.67], [-0.028, 0.67]]), 1, 1, 0.012, BK);
      const cz = RP(0, 0.655)[2]; chrome.add(new THREE.RingGeometry(0.007, 0.011, 10, 1).rotateY(Math.PI), mtx(0, 0.655, cz - 0.0135), 0xc4cad1); matte.add(new THREE.CircleGeometry(0.007, 10).rotateY(Math.PI), mtx(0, 0.655, cz - 0.0133), 0x040405);
      lo.matte.add(new THREE.PlaneGeometry(0.4, 0.114).rotateY(Math.PI), mtx(0, 0.549, ZW - 0.012), 0xd6dade); }
    { // 카본 선반(디퓨저 윗날 · 홈 아래 끝) · 디퓨저 날 열(바깥 넷은 엉덩이 밑) · 가운데 F1 식 등
      const ZE = -2.345, y0 = F.y0;
      gloss.add(aurShape([[ZW + 0.01, 0.368], [ZW - 0.088, 0.368], [ZW - 0.094, 0.38], [ZW - 0.09, 0.392], [ZW + 0.01, 0.402]], 2 * XB + 0.04, 'zy', 0.003), mtx(-XB - 0.02, 0, 0), CB);
      lo.gloss.box(-XB, 0.368, ZW - 0.09, XB, 0.4, ZW + 0.01, CB);
      for (const x of [0.12, 0.3, 0.48, 0.66, 0.82]) {
        const th = x > 0.6 ? 0.018 : 0.012, z0 = x > 0.6 ? -1.95 : -1.86, top = Array.from({ length: 6 }, (_, i) => { const z = lerp(z0, ZW, i / 5); return [z, y0(z) - 0.003]; });
        const pr = [...top, [ZE, 0.366], [ZE + 0.012, 0.3], [-2.29, 0.212], [-2.05, 0.2], [z0 - 0.04, y0(z0) - 0.006]];
        for (const s of [1, -1]) gloss.add(aurShape(pr, th, 'zy', 0), mtx(s * x - th / 2, 0, 0), BK);
      }
      gloss.box(-0.03, 0.215, ZE - 0.004, 0.03, 0.37, ZE + 0.02, BK); fx.tail.box(-0.017, 0.228, ZE - 0.008, 0.017, 0.322, ZE - 0.004, 0xff2030);
      lo.tail.box(-0.017, 0.228, ZE - 0.008, 0.017, 0.322, ZE - 0.002, 0xff2030);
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

    // ---------- 바퀴: 검은 10살 단조(깎은 날 · 광택 테 · 센터락 · 빨간 가운데) · 구멍 뚫린 디스크 · 'FR' 캘리퍼 · 글자 타이어 ----------
    const ri = 0.245;
    const tyreV = new VB(); merge(tyreV, tyre(WR, WW, ri, 26));
    for (const sd of [1, -1]) text(tyreV, 'FULMINE R', (u, v) => { const r = 0.292 + v, a = sd * u / 0.292 + Math.PI / 2; return [sd * (WW / 2 * 1.03 + 0.0015), Math.sin(a) * r, Math.cos(a) * r]; }, [sd, 0, 0], 0.02, 0.0035, 0x8c9095, 0.45);
    const wheel = tyreV.build(), rimV = new VB();
    merge(rimV, rimGeo(WR, WW, ri, { n: 10, c: 0x141517, lip: 0xd8dce1, hub: 0x141517, cap: 0x1a1b1d, lock: 0x1d1e21, dish: 0.05, wa: 0.04, wb: 0.03, disc: 0x6a6e74 }));
    for (const sd of [1, -1]) {
      const x0 = sd * WW * 0.44, xa = x0 - sd * 0.05, xb = x0 - sd * 0.006, rA = WR * 0.19 * 0.92, rB = ri * 0.95, xr = (r) => xa + (xb - xa) * (r - rA) / (rB - rA) + sd * 0.0015;
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, u = [0, Math.cos(a), Math.sin(a)], p = [0, -Math.sin(a), Math.cos(a)], r1 = 0.075, r2 = ri * 0.92, A = add(mul(u, r1), [xr(r1), 0, 0]), Bq = add(mul(u, r2), [xr(r2), 0, 0]), w = 0.0025;
        quad3(rimV, add(A, mul(p, w)), add(Bq, mul(p, w)), sub(Bq, mul(p, w)), sub(A, mul(p, w)), 0xc9cdd2, [sd, 0, 0]); }
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + (i % 3) * 0.07, r = [0.125, 0.155, 0.185][i % 3], g = new THREE.CircleGeometry(0.0065, 5); g.rotateY(sd * Math.PI / 2); rimV.add(g, mtx(sd * 0.0285, Math.cos(a) * r, Math.sin(a) * r), 0x2a2b2e); }
      const c = new THREE.CircleGeometry(0.013, 10); c.rotateY(sd * Math.PI / 2); rimV.add(c, mtx(xa + sd * 0.0175, 0, 0), RA);
    }
    const rim = rimV.build();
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
    return { body, gloss, matte, chrome, sglass, fx, wheel, rim, rimMat: 'gloss', wheels, wr: WR,
      efx: { kind: 'fulmine', screens: SCR, under: { w: 1.9, l: 4.3, z: 0.06 }, beams: [[0.54, 0.47, 2.3], [-0.54, 0.47, 2.3]], trail: { y: 0.55, z0: -1.95, z1: 1.8, x: 1.04 }, anim } };
  }
  VehModels.register('sedan_fulmine', () => build(VSKINS['sedan_fulmine']));
})();
