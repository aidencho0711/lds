// ============================================================
// 05_models_gun0.js — 데모(초대규모 1부 · 총 사실화) 총기 모델 공용 도구
//  실총의 치수·비율을 참고한 자체 절차 모델링용 (게임 에셋·로고 없음 · 각인 글자는 가상)
//  · rshape: 꼭짓점마다 둥근 반지름을 주는 다각형 → 모서리를 깎은 옆모습
//  · PX 옆모습(z,y)을 x 로 밀기 · PZ 단면(x,y)을 z 로 밀기 · PY 평면(x,z)을 y 로 밀기 — 모두 모따기, 구멍(holes) 가능
//  · LT 선반 깎기(z 축 회전체): 꺾이는 곳마다 띠를 나눠 법선이 꺾임 (총열·소염기·완충관)
//  · railP 진짜 피카티니 레일(받침·비둘기꼬리 목·윗날 + 10mm 마다 홈) · pins 핀 머리 · screw 나사 · qd QD 고리 · cage 소염기 창살
//  · MS(재질, 색, 무늬, 닳음, 거칠기) — 표면 질감(05_models.js gd: stip 오톨도톨 · knurl 널링 · wood 나뭇결 · rub 고무 줄 · park 인산염 · mach 가공 결 · serr 세로 홈 · check 체크무늬 · mold 사출 결)
//  · 간략 모델(Q.lo = true, 05_models.js buildGun): det() 안의 작은 부품은 건너뛰고, 작은 둥근 모서리는 각지게, 곡선·모따기·원 마디는 줄임
//  좌표: +z 총구 · +y 위 · -x 오른쪽(배출구) · m 단위
// ============================================================
const GK = (() => {
  const { A, BX, CY, SPH, TOR, flip, M } = Models.kit, Q = Models.gq;
  const GD = { mold: 1, stip: 2, knurl: 3, wood: 4, rub: 5, park: 6, mach: 7, serr: 8, check: 9 };
  const MS = (kind, color, pat, wear = 0, rough = 0) => M(kind, color, [GD[pat] || 0, wear, rough]);
  const det = (fn) => { if (!Q.lo) fn(); };
  const seg = (n) => (Q.lo ? Math.max(6, Math.round(n * 0.5)) : n);

  // ---------- 둥근 모서리 다각형 ----------
  //  pts: [[x, y, r?], ...] — r 은 그 꼭짓점을 둥글게 깎는 반지름 (2차 곡선). 간략 모델은 2.5mm 미만 둥근 모서리를 각지게
  function rshape(pts, path) {
    const s = path || new THREE.Shape(), n = pts.length, P = (i) => pts[(i + n) % n];
    for (let i = 0; i < n; i++) {
      const p = P(i), r0 = p[2] || 0, r = Q.lo && r0 < 0.0025 ? 0 : r0;
      if (!r) { if (i) s.lineTo(p[0], p[1]); else s.moveTo(p[0], p[1]); continue; }
      const a = P(i - 1), b = P(i + 1), da = Math.hypot(a[0] - p[0], a[1] - p[1]) || 1e-6, db = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1e-6, t = Math.min(r, da * 0.5, db * 0.5);
      const x1 = p[0] + (a[0] - p[0]) / da * t, y1 = p[1] + (a[1] - p[1]) / da * t, x2 = p[0] + (b[0] - p[0]) / db * t, y2 = p[1] + (b[1] - p[1]) / db * t;
      if (i) s.lineTo(x1, y1); else s.moveTo(x1, y1);
      s.quadraticCurveTo(p[0], p[1], x2, y2);
    }
    return s;
  }
  function shapeOf(pts, holes) { const s = rshape(pts); if (holes) for (const h of holes) s.holes.push(rshape(h, new THREE.Path())); return s; }
  function ext(s, depth, bev, bs, cs) {
    const b = Math.max(0, Math.min(bev, depth * 0.45)), d = Math.max(0.0002, depth - 2 * b);
    return { d, g: new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: Q.lo ? 1 : bs, curveSegments: Q.lo ? 2 : cs, steps: 1 }) };
  }
  // 옆모습 (z, y) 을 폭 w 로 x 방향 밀기 (가운데 x = 0). o: { holes, bs 모따기 마디(1 = 45° 모따기, 2~3 = 둥글게), cs 곡선 마디 }
  function PX(pts, w, bev = 0.0012, o = {}) {
    const { d, g } = ext(shapeOf(pts, o.holes), w, bev, o.bs || 1, o.cs || 4);
    g.rotateY(-Math.PI / 2); g.translate(d / 2, 0, 0); return g;
  }
  // 단면 (x, y) 을 길이 l 로 z 방향 밀기 (가운데 z = 0)
  function PZ(pts, l, bev = 0.0008, o = {}) {
    const { d, g } = ext(shapeOf(pts, o.holes), l, bev, o.bs || 1, o.cs || 4);
    g.translate(0, 0, -d / 2); return g;
  }
  // 평면 (x, z) 을 두께 h 로 y 방향 밀기 (가운데 y = 0)
  function PY(pts, h, bev = 0.0008, o = {}) {
    const { d, g } = ext(shapeOf(pts, o.holes), h, bev, o.bs || 1, o.cs || 4);
    g.rotateX(Math.PI / 2); g.translate(0, d / 2, 0); return g;
  }
  // 둥근 모서리 직사각형 점 (가운데 cx, cy · 폭 w · 높이 h · 반지름 r)
  const rect = (cx, cy, w, h, r = 0) => [[cx - w / 2, cy - h / 2, r], [cx + w / 2, cy - h / 2, r], [cx + w / 2, cy + h / 2, r], [cx - w / 2, cy + h / 2, r]];
  // 길쭉한 구멍(슬롯) 점: 가운데 (cx, cy), 길이 l(x 방향), 폭 w
  const slot = (cx, cy, l, w) => rect(cx, cy, l, w, w * 0.49);

  // 여러 지오메트리를 하나로 (색인 없는 삼각형)
  function mergeG(geos) {
    const arr = geos.map((g) => (g.index ? g.toNonIndexed() : g)); let n = 0; for (const g of arr) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of arr) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }
  // 선반 깎기: prof = [[z, r], ...] (z 오름차순으로 바깥 면을 따라 — 뒤 끝 [z, 0] 에서 시작해 앞 끝 [z, 0] 으로 닫으면 막힌 몸)
  //  꺾임이 ang(라디안)보다 크면 띠를 나눠 법선을 꺾음 · th0/thl: 일부만(열린 반원 등)
  function LT(prof, n = 20, ang = 0.6, th0 = 0, thl = Math.PI * 2) {
    const s = seg(n), bands = []; let cur = [prof[0]];
    for (let i = 1; i < prof.length; i++) {
      cur.push(prof[i]);
      if (i < prof.length - 1) {
        const a = prof[i - 1], b = prof[i], c = prof[i + 1];
        let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])); if (d > Math.PI) d = Math.PI * 2 - d;
        if (d > ang) { bands.push(cur); cur = [prof[i]]; }
      }
    }
    bands.push(cur);
    const geos = bands.filter((b) => b.length > 1).map((b) => { const g = new THREE.LatheGeometry(b.map((p) => new THREE.Vector2(Math.max(p[1], 1e-5), p[0])), s, th0, thl); g.rotateX(Math.PI / 2); return g; });
    return mergeG(geos);
  }

  // ---------- 피카티니 레일 ----------
  //  y = 받침 면 · 윗면 = y + 0.0105 (예전 rail() 과 같은 높이 → meta.railY 그대로) · z0~z1 · 폭 0.0212
  //  단면: 받침(조금 좁음) → 비둘기꼬리 목 → 45° 아랫면의 윗날(모서리 모따기) · 윗날은 10mm 마다 5.3mm 홈 (간략: 홈 없음)
  //  옆·아래 레일은 o.g(회전한 묶음)에 그린다 → railSide
  function railP(g, z0, z1, y, m, o = {}) {
    const w = o.w || 0.0212, hw = w / 2, L = z1 - z0, zc = (z0 + z1) / 2;
    A(g, PZ([[-hw + 0.0007, 0], [hw - 0.0007, 0], [hw - 0.0007, 0.0021], [hw - 0.0032, 0.0046], [hw - 0.0032, 0.0072], [-hw + 0.0032, 0.0072], [-hw + 0.0032, 0.0046], [-hw + 0.0007, 0.0021]], L, 0.0003), m, 0, y, zc);
    const fl = [[-hw + 0.0032, 0.0059], [hw - 0.0032, 0.0059], [hw, 0.0087], [hw, 0.0097], [hw - 0.0008, 0.0105], [-hw + 0.0008, 0.0105], [-hw, 0.0097], [-hw, 0.0087]];
    if (Q.lo || o.flat) { A(g, PZ(fl, L, 0.0003), m, 0, y, zc); return; }
    const pitch = 0.01, tw = 0.0047, n = Math.max(1, Math.floor((L - 0.002) / pitch) + 1), zs = zc - (n - 1) * pitch / 2, tg = PZ(fl, tw, 0);   // 이빨은 모따기 없이(윗날 단면이 이미 모서리를 깎음 · 정점 절반)
    for (let i = 0; i < n; i++) A(g, tg, m, 0, y, zs + i * pitch);
  }
  // 옆(s = +1 왼쪽 · -1 오른쪽) 또는 아래(s = 0) 레일: 받침 면 중심 (x, y)
  function railSide(g, z0, z1, x, y, s, m, o) {
    const sg = new THREE.Group(); sg.position.set(x, y, 0); sg.rotation.z = s === 0 ? Math.PI : -s * Math.PI / 2; g.add(sg);
    railP(sg, z0, z1, 0, m, o); return sg;
  }

  // ---------- 작은 부품 (간략 모델에선 생략) ----------
  // 핀 머리 양쪽: 총몸 반폭 hw 바깥으로 t 만큼
  function pins(g, m, hw, y, z, r = 0.0025, t = 0.0011) { det(() => { const c = CY(r, r, t, 12, 'x'); for (const s of [-1, 1]) A(g, c, m, s * (hw + t / 2 - 0.0003), y, z); }); }
  // 나사: 축 axis('x' | 'y' | 'z') 방향 면에 머리(반지름 r) + 홈 · s = 면 쪽 부호 · hex = 육각 홈
  function screw(g, m, dk, x, y, z, r = 0.002, axis = 'x', s = 1, hex = false) {
    det(() => {
      const t = r * 0.5, d = s * t / 2, P = axis === 'x' ? [x + d, y, z] : axis === 'y' ? [x, y + d, z] : [x, y, z + d];
      A(g, CY(r, r, t, 10, axis), m, ...P);
      const e = s * (t + 0.0001), Q2 = axis === 'x' ? [x + e, y, z] : axis === 'y' ? [x, y + e, z] : [x, y, z + e];
      if (hex) A(g, CY(r * 0.45, r * 0.45, 0.0004, 6, axis), dk, ...Q2);
      else { const sl = axis === 'x' ? BX(0.0004, r * 1.5, r * 0.32) : axis === 'y' ? BX(r * 1.5, 0.0004, r * 0.32) : BX(r * 1.5, r * 0.32, 0.0004); A(g, sl, dk, ...Q2, axis === 'x' ? 0.6 : 0, 0, axis === 'z' ? 0.6 : 0); }
    });
  }
  // QD 고리 소켓: 면 바깥(x 방향 s) — 바깥 테 + 어두운 구멍
  function qd(g, m, dk, x, y, z, s = 1, r = 0.0072) {
    det(() => { const tg = LT([[0, 0], [0, r], [0.0035, r], [0.0035, r * 0.62], [0.0015, r * 0.62], [0.0015, 0]], 14); tg.rotateY(s * Math.PI / 2); A(g, tg, m, x, y, z); A(g, CY(r * 0.55, r * 0.55, 0.0004, 12, 'x'), dk, x + s * 0.0019, y, z); });
  }
  // 소염기 창살: z0~z0+len, 바깥 반지름 r, 두께 t · 창(slots) 수 n, 바닥은 막힘(bottom) — 창살 조각 = 열린 원기둥의 일부(안쪽 면 포함)
  function cage(g, m, dk, y, z0, len, r, t = 0.002, n = 4, slotL = 0.6, bottom = true) {
    const back = len * 0.22, frontR = len * 0.14, mid = len - back - frontR, zc = z0 + back + mid / 2;
    A(g, LT([[z0, r * 0.62], [z0, r], [z0 + back, r]], 18), m, 0, y, 0);
    A(g, LT([[z0 + len - frontR, r], [z0 + len, r], [z0 + len, r - t]], 18), m, 0, y, 0);
    A(g, flip(CY(r - t, r - t, len, seg(18), 'z', true)), dk, 0, y, z0 + len / 2);
    if (Q.lo) { A(g, CY(r, r, mid, 12, 'z', true), m, 0, y, zc); return; }
    // 창: 위·옆으로 n 개 (아래는 막힘 — 먼지가 덜 날림) · 창 사이 살
    const gap = bottom ? 1.1 : 0, open = Math.PI * 2 - gap, w = open / n, sw = w * slotL;
    const piece = (a0, al) => { const o = new THREE.CylinderGeometry(r, r, mid, 4, 1, true, a0, al); o.rotateX(Math.PI / 2); const i = flip(new THREE.CylinderGeometry(r - t, r - t, mid, 4, 1, true, a0, al).rotateX(Math.PI / 2)); A(g, o, m, 0, y, zc); A(g, i, m, 0, y, zc);
      for (const a of [a0, a0 + al]) A(g, BX(0.0003, t, mid), m, Math.sin(a) * (r - t / 2), y - Math.cos(a) * (r - t / 2), zc, 0, 0, a); };   // 창 옆면(살 두께)
    if (bottom) piece(-gap / 2, gap);
    for (let i = 0; i < n; i++) { const a = gap / 2 + i * w; piece(a + sw, w - sw); }
  }
  // 방아쇠: 앞이 둥글게 휜 날 (z = 날 앞면 가운데, y = 날 뿌리) · 두께 0.0058
  function trigBlade(g, m, z, y, s = 1) {
    A(g, PX([[z - 0.004 * s, y], [z + 0.0015 * s, y, 0.001], [z + 0.0032 * s, y - 0.007, 0.003], [z + 0.0015 * s, y - 0.016, 0.003], [z - 0.0045 * s, y - 0.0215, 0.0015], [z - 0.0068 * s, y - 0.019, 0.001], [z - 0.0025 * s, y - 0.0135, 0.003], [z - 0.0028 * s, y - 0.005, 0.002]], 0.0058, 0.0008, { bs: 2 }), m);
  }
  // 손잡이 그물 질감 판(오톨도톨): 옆면 두 장 — 옆모습 pts, 손잡이 반폭 hw
  function gripPanels(g, m, pts, hw, t = 0.0012) { for (const s of [-1, 1]) A(g, PX(pts, t, 0.0004, { bs: 1 }), m, s * (hw - t * 0.3), 0, 0); }

  // ---------- 레일 위 접이식 가늠자·가늠쇠 (조준선 높이 eyeY 그대로 — 1인칭 조준 그림이 바뀌지 않음) ----------
  //  top = 레일 윗면 · z = 가늠판 자리 · 받침은 레일 윗날을 감싸는 집게 · folded = 앞으로 눕힘(조준경을 달았을 때)
  function clampBase(g, m, top, z, l) { A(g, PZ([[-0.0128, top - 0.0036, 0.0008], [0.0128, top - 0.0036, 0.0008], [0.0128, top + 0.0042, 0.002], [-0.0128, top + 0.0042, 0.002]], l, 0.0006), m, 0, 0, z); }
  // 가늠자: 구멍 뚫린 판(원형 조리개) + 양옆 보호 귀 + 오른쪽 좌우 조절 손잡이
  function sightRear(g, m, dk, top, z, eyeY, folded) {
    clampBase(g, m, top, z, 0.024);
    det(() => A(g, CY(0.0034, 0.0034, 0.004, 12, 'x'), MS('anod', 0x1b1d20, 'knurl'), -0.0148, top + 0.0005, z + 0.004));
    const p = new THREE.Group(); p.position.set(0, top + 0.004, z); g.add(p); if (folded) p.rotation.x = Math.PI / 2 - 0.02;
    const e = eyeY - top - 0.004;
    A(p, PZ([[-0.0085, 0, 0.001], [0.0085, 0, 0.001], [0.0085, e + 0.0045, 0.003], [0.0035, e + 0.0075, 0.003], [-0.0035, e + 0.0075, 0.003], [-0.0085, e + 0.0045, 0.003]], 0.0042, 0.0006, { holes: [rect(0, e, 0.0042, 0.0042, 0.00205)], cs: 6 }), m, 0, 0, 0);
    for (const s of [-1, 1]) A(p, PZ([[s * 0.0082, 0, 0.0005], [s * 0.0122, 0, 0.0005], [s * 0.0122, e + 0.007, 0.0025], [s * 0.0092, e + 0.0105, 0.0015], [s * 0.0082, e + 0.0105, 0.0005]], 0.011, 0.0007), m, 0, 0, -0.0012);
    det(() => A(p, LT([[-0.0021, 0.0034], [-0.0021, 0.0046], [0.0021, 0.0046], [0.0021, 0.0034]], 16), dk, 0, e, 0));   // 조리개 테
  }
  // 가늠쇠: 아래 판 + 양옆 귀(위가 열림) + 가늘고 각진 기둥 (기둥 끝 = eyeY)
  function sightFront(g, m, dk, top, z, eyeY, folded) {
    clampBase(g, m, top, z, 0.022);
    const p = new THREE.Group(); p.position.set(0, top + 0.004, z); g.add(p); if (folded) p.rotation.x = -(Math.PI / 2 - 0.02);
    const e = eyeY - top - 0.004;
    A(p, PZ([[-0.0092, 0, 0.001], [0.0092, 0, 0.001], [0.0092, e - 0.0115, 0.002], [-0.0092, e - 0.0115, 0.002]], 0.006, 0.0006), m, 0, 0, 0);
    for (const s of [-1, 1]) A(p, PZ([[s * 0.0046, e - 0.012], [s * 0.0092, e - 0.012], [s * 0.0092, e + 0.0025, 0.0028], [s * 0.0058, e + 0.0052, 0.0015], [s * 0.0046, e + 0.0046, 0.0008]], 0.008, 0.0006), m, 0, 0, 0);
    A(p, PX([[-0.0014, e - 0.0125], [0.0014, e - 0.0125], [0.0011, e, 0.0003], [-0.0011, e, 0.0003]], 0.0022, 0.0003), dk, 0, 0, 0);
  }

  return { MS, GD, det, seg, clampBase, sightRear, sightFront, rshape, PX, PZ, PY, LT, rect, slot, mergeG, railP, railSide, pins, screw, qd, cage, trigBlade, gripPanels, Q };
})();
