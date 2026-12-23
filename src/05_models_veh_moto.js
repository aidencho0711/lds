// ============================================================
// 05_models_veh_moto.js — 오토바이 새 모델 (초대규모 2부) + 오토바이 부품 도구 MotoKit (스킨도 같이 씀)
//  · 기본 오토바이 = 듀얼 스포츠(온·오프로드) 바이크
//    강관 프레임(쌍 스파 + 요람 아래관 + 뒤 서브프레임) · 단기통 엔진(냉각 핀 · 크랭크 케이스 덮개 · 라디에이터 · 기화기 · 에어박스)
//    배기(헤더 → 오른쪽 높은 머플러) · 체인과 스프로킷 · 알루미늄 스윙암과 모노 쇼크 · 텔레스코픽 포크(스탠천 · 주름 고무 · 아우터 · 삼발이)
//    핸들(레버 · 거울 · 핸드가드 · 스위치) · 계기판 · 전조등 · 방향지시등 · 앞뒤 흙받이 · 옆 덮개 · 연료탱크(가상의 물방울 배지) · 시트 · 번호판 · 발판 · 사이드 스탠드
//    바퀴살 바퀴 + 블록 타이어 + 디스크·캘리퍼 (앞 디스크 왼쪽 · 뒤 디스크 오른쪽 · 체인 왼쪽)
//  · 조향: 핸들 뭉치(steer)를 조향 축 기울기(rake)만큼 눕혀 두면 08_vehicle.js 가 rotation.y 만 바꿔도 기운 축으로 돈다 (진짜처럼)
//    앞바퀴 축 (0, 0.33, 0.74) · 뒷바퀴 축 (0, 0.32, -0.7) · wr 0.33 · 좌석·충돌·물리는 그대로 (겉모습만)
//  · rig: 탄 사람 자세용 점 — grip(손잡이 가운데, 조향 축 좌표 · +x 쪽) · hand(손목 = 손잡이 + 이만큼, 차량 좌표) · peg·ppeg(운전자·동승자 발판, 차량 좌표) · lean(상체 숙임)
//    → 04_motion.js poseRider 가 손을 손잡이에, 발을 발판에 (다리 IK)
//  · 거리 단계(LOD): 바퀴는 지오메트리 userData.lo, 나머지는 vb.lo 간략 모양 (멀리서 삼각형 1.5천 아래)
//  · 실제 회사의 이름·로고·모양은 쓰지 않는다 (배지는 게임의 물방울)
// ============================================================
const MotoKit = (() => {
  const { VB, mtx, tube, ball, side } = VehModels.kit;
  const _c = new THREE.Color(), _c2 = new THREE.Color();
  // ---------- 점 계산 ([x, y, z] 배열) ----------
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mixC = (a, b, k) => _c.setHex(a).lerp(_c2.setHex(b), clamp(k, 0, 1)).getHex();
  const colF = (col) => (typeof col === 'function' ? col : () => col);
  const mk = (keys) => { const o = {}; for (const k of keys) o[k] = new VB(); return o; };
  const put = (vb, p, n, hex) => { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _c.setHex(hex); vb.c.push(_c.r, _c.g, _c.b); };
  // 삼각형 하나: want(바깥 방향)에 맞게 감는 방향을 고름 · 법선은 면 법선(또는 na·nb·nc)
  function tri(vb, a, b, c, col, want, na, nb, nc) {
    let n = nrm(cross(sub(b, a), sub(c, a)));
    if (want && dot(n, want) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; n = mul(n, -1); }
    put(vb, a, na || n, col); put(vb, b, nb || n, col); put(vb, c, nc || n, col);
  }
  function fan(vb, ring, col, want) { const c = ring.reduce((s, p) => add(s, mul(p, 1 / ring.length)), [0, 0, 0]); for (let j = 0; j < ring.length; j++) tri(vb, c, ring[j], ring[(j + 1) % ring.length], col, want); }
  // 격자 면: P[i][j] · col(p, i, j) · cv 둘레가 닫힘 · out(p) 바깥 방향 (없으면 단면 가운데에서 밖으로)
  function surf(vb, P, col, cv = true, out = null) {
    const nu = P.length, nv = P[0].length, C = colF(col);
    const N = P.map((row, i) => row.map((p, j) => nrm(cross(sub(P[Math.min(nu - 1, i + 1)][j], P[Math.max(0, i - 1)][j]), sub(row[cv ? (j + 1) % nv : Math.min(nv - 1, j + 1)], row[cv ? (j - 1 + nv) % nv : Math.max(0, j - 1)])))));
    const im = nu >> 1, jm = nv >> 2, cen = P[im].reduce((s, p) => add(s, mul(p, 1 / nv)), [0, 0, 0]), ov = out ? out(P[im][jm]) : sub(P[im][jm], cen);
    const fl = dot(N[im][jm], ov) < 0; if (fl) for (const row of N) for (let j = 0; j < nv; j++) row[j] = mul(row[j], -1);
    const q = fl ? [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]] : [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < (cv ? nv : nv - 1); j++) for (const [a, b] of q) { const ii = i + a, jj = (j + b) % nv; put(vb, P[ii][jj], N[ii][jj], C(P[ii][jj], ii, jj)); }
  }
  // 꺾은선 → 매끈한 곡선 (캣멀-롬, 마디마다 k 조각)
  function smooth(P, k = 3) {
    const o = [];
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map((q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3))); }
    }
    o.push(P[P.length - 1]); return o;
  }
  // 관: pts 를 따라가는 둥근(또는 타원) 단면 — 회전 최소 틀 · r 숫자/함수(t) · col 숫자/함수(t) · o = { cap 끝 막기, ell [세로 비, 가로 비], up 첫 '세로' 방향 }
  function sweep(vb, pts, r, col, seg = 6, o = {}) {
    const n = pts.length, R = typeof r === 'function' ? (i) => r(i / (n - 1)) : () => r, C = typeof col === 'function' ? (i) => col(i / (n - 1)) : () => col, ex = o.ell || [1, 1];
    const T = pts.map((p, i) => nrm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])));
    let N = o.up || (Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]); const rings = [];
    for (let i = 0; i < n; i++) {
      N = nrm(sub(N, mul(T[i], dot(N, T[i])))); const B = cross(T[i], N), rr = R(i), ring = [];
      for (let k = 0; k < seg; k++) { const a = k / seg * TAU, cs = Math.cos(a), sn = Math.sin(a); ring.push([add(pts[i], add(mul(N, cs * rr * ex[0]), mul(B, sn * rr * ex[1]))), nrm(add(mul(N, cs / ex[0]), mul(B, sn / ex[1])))]); }
      rings.push(ring);
    }
    for (let i = 0; i < n - 1; i++) { const c0 = C(i), c1 = C(i + 1); for (let k = 0; k < seg; k++) { const a = rings[i][k], b = rings[i + 1][k], c = rings[i + 1][(k + 1) % seg], d = rings[i][(k + 1) % seg]; put(vb, a[0], a[1], c0); put(vb, d[0], d[1], c0); put(vb, c[0], c[1], c1); put(vb, a[0], a[1], c0); put(vb, c[0], c[1], c1); put(vb, b[0], b[1], c1); } }
    if (o.cap) { fan(vb, rings[0].map((q) => q[0]), C(0), mul(T[0], -1)); fan(vb, rings[n - 1].map((q) => q[0]), C(n - 1), T[n - 1]); }
  }
  const rod = (vb, a, b, r, col, seg = 4) => sweep(vb, [a, b], r, col, seg);
  // 초타원 단면 (z 고정 · xy 평면): 가운데 (cx, cy) · 반폭 hw · 위 hu · 아래 hd · 지수 n
  function sring(z, cy, hw, hu, hd, n = 2.6, seg = 14, cx = 0) { const o = [], e = 2 / n; for (let j = 0; j < seg; j++) { const t = j / seg * TAU, c = Math.cos(t), s = Math.sin(t); o.push([cx + hw * Math.sign(c) * Math.pow(Math.abs(c), e), cy + (s >= 0 ? hu : hd) * Math.sign(s) * Math.pow(Math.abs(s), e), z]); } return o; }
  // z 방향 로프트 (탱크·시트·카울): S = [[z, cy, hw, hu, hd, n?, cx?], …] — 앞뒤 끝은 부채꼴로 막음
  function loftZ(vb, S, col, seg = 14, n = 2.6) {
    const P = S.map((s) => sring(s[0], s[1], s[2], s[3], s[4], s[5] || n, seg, s[6] || 0)), C = colF(col), L = P.length - 1;
    surf(vb, P, col);
    fan(vb, P[0], C(P[0][0], 0, 0), [0, 0, Math.sign(S[0][0] - S[1][0])]); fan(vb, P[L], C(P[L][0], L, 0), [0, 0, Math.sign(S[L][0] - S[L - 1][0])]);
  }
  // 얇은 껍데기 (흙받이·카울): path 를 따라 가로 단면(가운데 볼록 h, 가장자리 아래로 말림) · hw(t)·h(t) 함수/숫자 · th 두께 · up 위쪽 힌트
  function shell(vb, path, hw, h, th, col, up = [0, 1, 0], nx = 7) {
    const HW = colF(hw), H = colF(h), n = path.length, rows = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), T = nrm(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])); let U = nrm(cross(T, [1, 0, 0])); if (dot(U, up) < 0) U = mul(U, -1);
      const w = HW(t), hh = H(t), row = [];
      for (let k = 0; k < nx; k++) { const u = -1 + 2 * k / (nx - 1), y = hh * (1 - u * u) - (Math.abs(u) > 0.85 ? (Math.abs(u) - 0.85) * 0.12 : 0); row.push(add(path[i], add([u * w, 0, 0], mul(U, y)))); }
      for (let k = nx - 1; k >= 0; k--) { const u = -1 + 2 * k / (nx - 1), y = hh * (1 - u * u) - (Math.abs(u) > 0.85 ? (Math.abs(u) - 0.85) * 0.12 : 0) - th; row.push(add(path[i], add([u * w * 0.97, 0, 0], mul(U, y)))); }
      rows.push(row);
    }
    surf(vb, rows, col); const C = colF(col);
    fan(vb, rows[0], C(rows[0][0], 0, 0), sub(path[0], path[1])); fan(vb, rows[n - 1], C(rows[n - 1][0], n - 1, 0), sub(path[n - 1], path[n - 2]));
  }
  // 판(옆 덮개·슈라우드·번호판·전조등 카울): 윤곽 pts [[u, v], …] · f(u, v) = 바깥면 깊이 · t 두께
  //  ax 'x': u = z, v = y, 깊이 = s·x (옆판) / ax 'z': u = x, v = y, 깊이 = s·z (앞판) · col(u, v)
  function slab(vb, pts, f, t, col, ax = 'x', s = 1) {
    const C = colF(col), P3 = ax === 'x' ? (u, v, w) => [s * w, v, u] : (u, v, w) => [u, v, s * w], e = 0.003;
    const nAt = (u, v) => { const du = (f(u + e, v) - f(u - e, v)) / (2 * e), dv = (f(u, v + e) - f(u, v - e)) / (2 * e); return nrm(ax === 'x' ? [s, -dv, -du] : [-du, -dv, s]); };
    const tris = THREE.ShapeUtils.triangulateShape(pts.map(([u, v]) => new THREE.Vector2(u, v)), []);
    for (const ix of tris) {
      const q = ix.map((i) => pts[i]), o = q.map(([u, v]) => P3(u, v, f(u, v))), on = q.map(([u, v]) => nAt(u, v)), cc = C(q[0][0], q[0][1]);
      tri(vb, o[0], o[1], o[2], cc, on[0], on[0], on[1], on[2]);
      const ii = q.map(([u, v]) => P3(u, v, f(u, v) - t)), inn = on.map((x) => mul(x, -1)); tri(vb, ii[0], ii[1], ii[2], cc, inn[0], inn[0], inn[1], inn[2]);
    }
    let ar = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], eu = b[0] - a[0], ev = b[1] - a[1], ou = ar > 0 ? ev : -ev, ov = ar > 0 ? -eu : eu, want = ax === 'x' ? [0, ov, ou] : [ou, ov, 0], cc = C(a[0], a[1]);
      const a0 = P3(a[0], a[1], f(a[0], a[1])), b0 = P3(b[0], b[1], f(b[0], b[1])), a1 = P3(a[0], a[1], f(a[0], a[1]) - t), b1 = P3(b[0], b[1], f(b[0], b[1]) - t);
      tri(vb, a0, b0, b1, cc, want); tri(vb, a0, b1, a1, cc, want);
    }
  }
  // 얇은 무늬(데칼: 불꽃·줄무늬): 윤곽 pts 를 sub 번 잘게 나눠 굽은 면 f 위에 바로 붙임 (바깥면만 — 판(slab)처럼 두께·옆면 없음)
  function decal(vb, pts, f, col, ax = 'x', s = 1, sub = 1) {
    const C = colF(col), P3 = ax === 'x' ? (u, v) => [s * f(u, v), v, u] : (u, v) => [u, v, s * f(u, v)], e = 0.003;
    const nAt = (u, v) => { const du = (f(u + e, v) - f(u - e, v)) / (2 * e), dv = (f(u, v + e) - f(u, v - e)) / (2 * e); return nrm(ax === 'x' ? [s, -dv, -du] : [-du, -dv, s]); };
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const emit = (a, b, c, k) => {
      if (k > 0) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); emit(a, ab, ca, k - 1); emit(ab, b, bc, k - 1); emit(ca, bc, c, k - 1); emit(ab, bc, ca, k - 1); return; }
      const na = nAt(a[0], a[1]); tri(vb, P3(a[0], a[1]), P3(b[0], b[1]), P3(c[0], c[1]), C((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3), na, na, nAt(b[0], b[1]), nAt(c[0], c[1]));
    };
    for (const ix of THREE.ShapeUtils.triangulateShape(pts.map(([u, v]) => new THREE.Vector2(u, v)), [])) emit(pts[ix[0]], pts[ix[1]], pts[ix[2]], sub);
  }
  // loftZ 단면 목록 S 의 바깥면 x (z, y 에서) — 데칼·빛 줄을 면 위에 붙일 때
  function loftX(S, n0 = 2.6) {
    return (z, y) => {
      let i = 0; while (i < S.length - 2 && (S[0][0] > S[1][0] ? z < S[i + 1][0] : z > S[i + 1][0])) i++;
      const a = S[i], b = S[i + 1], t = clamp((z - a[0]) / (b[0] - a[0] || 1), 0, 1), L = (k, d) => (a[k] === undefined ? d : a[k]) + ((b[k] === undefined ? d : b[k]) - (a[k] === undefined ? d : a[k])) * t;
      const cy = L(1), hw = L(2), hu = L(3), hd = L(4), n = L(5, n0), v = Math.min(1, Math.abs((y - cy) / (y > cy ? hu : hd)));
      return L(6, 0) + hw * Math.pow(Math.max(0, 1 - Math.pow(v, n)), 1 / n);
    };
  }
  // x 축을 도는 회전체 (바퀴 테·타이어): prof [[x, r], …] · out(p) 바깥 방향
  function latheX(vb, prof, seg, col, out) { const P = prof.map(([x, r]) => { const row = []; for (let k = 0; k < seg; k++) { const a = k / seg * TAU; row.push([x, Math.cos(a) * r, Math.sin(a) * r]); } return row; }); surf(vb, P, col, true, out); }
  // x 축에 수직인 고리판 (디스크·스프로킷·덮개): 가운데 (x, cy, cz) · 안 r0 · 바깥 r1(숫자 또는 k → 반지름) · 두께 t
  function annX(vb, x, cy, cz, r0, r1, seg, col, t = 0.006, edge = true) {
    const R1 = typeof r1 === 'function' ? r1 : () => r1, C = colF(col), pt = (k, r, xx) => { const a = k / seg * TAU; return [xx, cy + Math.cos(a) * r, cz + Math.sin(a) * r]; };
    for (const s of [1, -1]) { const xx = x + s * t / 2, nn = [s, 0, 0]; for (let k = 0; k < seg; k++) { const a0 = pt(k, r0, xx), a1 = pt(k + 1, r0, xx), b0 = pt(k, R1(k), xx), b1 = pt(k + 1, R1(k + 1), xx); tri(vb, a0, b0, b1, C(k), nn); tri(vb, a0, b1, a1, C(k), nn); } }
    if (edge) for (let k = 0; k < seg; k++) { const a = (k + 0.5) / seg * TAU, w = [0, Math.cos(a), Math.sin(a)], p0 = pt(k, R1(k), x - t / 2), p1 = pt(k + 1, R1(k + 1), x - t / 2), q0 = pt(k, R1(k), x + t / 2), q1 = pt(k + 1, R1(k + 1), x + t / 2); tri(vb, p0, p1, q1, C(k), w); tri(vb, p0, q1, q0, C(k), w); }
  }
  // 게임의 물방울 배지 (탱크 옆): 가운데 (x, y, z) · 크기 h · s 쪽 (+1 왼쪽)
  function drop(vb, x, y, z, h, s, col, col2) {
    const sh = new THREE.Shape(); sh.moveTo(0, 1); sh.bezierCurveTo(0.15, 0.62, 0.62, 0.3, 0.62, -0.18); sh.bezierCurveTo(0.62, -0.62, 0.3, -0.85, 0, -0.85); sh.bezierCurveTo(-0.3, -0.85, -0.62, -0.62, -0.62, -0.18); sh.bezierCurveTo(-0.62, 0.3, -0.15, 0.62, 0, 1);
    const g = new THREE.ShapeGeometry(sh, 3); g.rotateY(s * Math.PI / 2); vb.add(g, mtx(x, y, z, 0, 0, 0, h, h, h), col);
    if (col2 !== undefined) { const g2 = new THREE.ShapeGeometry(sh, 3); g2.scale(0.55, 0.55, 1); g2.translate(0, -0.18, 0); g2.rotateY(s * Math.PI / 2); vb.add(g2, mtx(x + s * 0.0012, y, z, 0, 0, 0, h, h, h), col2); }
  }

  // ---------- 바퀴 ----------
  //  o = { r 바깥 반지름, w 타이어 폭, rr 테 반지름, tread 'knob'|'street'|'slick', spoke 'wire'|'cast'|'solid'|'none', ns 바퀴살 수, rw 테 폭,
  //        disc [[x, 반지름, 꽃잎?], …], spr [x, 반지름, 이 수], hub [반폭, 반지름], wall 옆면 흰 띠 색, c { tire, rim, spoke, hub, disc, spr } }
  //  → { tire (바퀴 메시 · 무광), rim (테·살·허브·디스크·스프로킷 — 크롬 메시) } · 축 x · 원점 = 바퀴 중심 · 둘 다 userData.lo
  // 멀리서 보는 간략 모양은 무광 한 장이라 크롬·밝은 금속이 하얗게 뜸 → 어둡게
  const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255, dim = (c) => (lum(c) > 0.55 ? mixC(c, 0x2e3236, 0.75) : c);
  function wheel(o) {
    const R = o.r, W = o.w, rr = o.rr, seg = o.seg || 22, c = Object.assign({ tire: 0x17171a, rim: 0x26282b, spoke: 0xb4b9be, hub: 0x8a9096, disc: 0xa7abb0, spr: 0x34363a }, o.c);
    const t = new VB(), m = new VB(), kd = o.tread === 'knob' ? 0.013 : 0, rc = R - kd, mid = (rr + rc) / 2;
    const wallR = (x) => rr + (rc - rr) * x;
    const prof = o.tread === 'slick' ? [[-W * 0.4, rr - 0.003], [-W * 0.5, wallR(0.3)], [-W * 0.47, wallR(0.72)], [-W * 0.32, rc - 0.012], [0, rc], [W * 0.32, rc - 0.012], [W * 0.47, wallR(0.72)], [W * 0.5, wallR(0.3)], [W * 0.4, rr - 0.003]]
      : [[-W * 0.4, rr - 0.003], [-W * 0.5, wallR(0.36)], [-W * 0.46, rc - 0.016], [0, rc], [W * 0.46, rc - 0.016], [W * 0.5, wallR(0.36)], [W * 0.4, rr - 0.003]];
    latheX(t, prof, o.tread === 'knob' ? seg - 2 : seg, (p, i) => (o.wall !== undefined && (i === 1 || i === prof.length - 2) ? o.wall : c.tire), (p) => { const rad = Math.hypot(p[1], p[2]) || 1; return [p[0], p[1] / rad * (rad - mid), p[2] / rad * (rad - mid)]; });
    if (o.tread === 'knob') {   // 엇갈린 두 줄 블록 (듀얼 스포츠)
      const nk = o.nk || 26, L = TAU * R / nk * 1.15;
      for (let k = 0; k < nk; k++) { const a = k / nk * TAU, sd = k % 2 ? 1 : -1; knob(t, Math.min(sd * W * 0.06, sd * W * 0.47), Math.max(sd * W * 0.06, sd * W * 0.47), rc - 0.004, R, a, L / R, 0x1b1b1e); }
    } else if (o.tread === 'street') {   // 비스듬한 홈(어두운 줄)
      const nk = o.nk || 18;
      for (let k = 0; k < nk; k++) { const a = k / nk * TAU; for (const sd of [1, -1]) t.add(new THREE.PlaneGeometry(W * 0.3, 0.012).rotateX(-Math.PI / 2), mtx(sd * W * 0.2, Math.cos(a + sd * 0.05) * (rc + 0.0012), Math.sin(a + sd * 0.05) * (rc + 0.0012), a + sd * 0.05, sd * 0.5, 0), 0x0c0c0d); }   // 판 하나(삼각형 2)
    }
    // 테 (U 단면)
    const rw = o.rw || W * 0.78;
    if (o.spoke !== 'none') latheX(m, [[-rw / 2, rr + 0.005], [-rw / 2, rr - 0.022], [0, rr - 0.032], [rw / 2, rr - 0.022], [rw / 2, rr + 0.005]], seg, c.rim, (p) => [0, -p[1], -p[2]]);
    const hw = (o.hub && o.hub[0]) || W * 0.42, hr = (o.hub && o.hub[1]) || 0.034;
    if (o.spoke === 'ring') { for (const sd of [1, -1]) annX(m, sd * rw * 0.5, 0, 0, rr - 0.03, rr + 0.004, seg, c.rim, 0.004, false); for (const d of o.disc || []) annX(m, d[0], 0, 0, d[1] * 0.86, d[1], seg, c.disc, 0.004); }   // 허브 없는 바퀴: 테 고리 + 테에 붙은 둘레 디스크
    else if (o.spoke !== 'none') { tube(m, [-hw, 0, 0], [hw, 0, 0], hr, c.hub, 8); for (const s of [1, -1]) tube(m, [s * (hw - 0.008), 0, 0], [s * hw, 0, 0], hr + 0.018, c.hub, 10); }
    if (o.spoke === 'wire') {   // 엇갈려 짠 바퀴살 (양쪽 허브 테 → 테 가운데)
      const ns = o.ns || 28;
      for (let i = 0; i < ns; i++) { const a = i / ns * TAU, sd = i % 2 ? 1 : -1, ah = a + (i % 4 < 2 ? 0.55 : -0.55), rh = hr + 0.013, rt = rr - 0.03; rod(m, [sd * (hw - 0.004), Math.cos(ah) * rh, Math.sin(ah) * rh], [sd * 0.004, Math.cos(a) * rt, Math.sin(a) * rt], 0.0032, c.spoke, 3); }
    } else if (o.spoke === 'cast') {   // 주조 휠: 갈라진 Y 살 (ns 개)
      const ns = o.ns || 5, rt = rr - 0.03;
      for (let i = 0; i < ns; i++) { const a = i / ns * TAU; for (const d of [-0.16, 0.16]) { const b = a + d; sweep(m, [[0, Math.cos(a) * (hr + 0.01), Math.sin(a) * (hr + 0.01)], [0, Math.cos(a + d * 0.3) * rt * 0.55, Math.sin(a + d * 0.3) * rt * 0.55], [0, Math.cos(b) * rt, Math.sin(b) * rt]], 0.011, c.rim, 4, { ell: [1, 2.2], up: [1, 0, 0] }); } }
    } else if (o.spoke === 'solid') {   // 막힌 원판 휠 (크루저 뒤 · 커스텀)
      for (const s of [1, -1]) { const g = new THREE.CircleGeometry(rr - 0.02, seg); g.rotateY(s * Math.PI / 2); m.add(g, mtx(s * rw * 0.42, 0, 0), c.rim); }
    }
    for (const d of o.spoke === 'ring' ? [] : o.disc || []) {   // 브레이크 디스크 (꽃잎 = 물결 테두리) + 안쪽 받침
      const pet = d[2], dr = d[1]; annX(m, d[0], 0, 0, dr * 0.68, pet ? (k) => dr * (k % 2 ? 0.95 : 1) : dr, 20, c.disc, 0.005);
      annX(m, d[0] - Math.sign(d[0]) * 0.002, 0, 0, hr * 0.8, dr * 0.7, 8, c.hub, 0.006, false);
    }
    if (o.spr) { const [sx, sr, sn] = o.spr; annX(m, sx, 0, 0, sr * 0.55, (k) => sr * (k % 2 ? 0.91 : 1.0), (sn || 18) * 2, c.spr, 0.007, false); }
    const tire = t.build(), rim = m.build();
    // 멀리서: 타이어 원기둥 + 양옆 테 색 원판 (테·살은 숨김)
    const lt = new VB(), ct = new THREE.CylinderGeometry(R, R, W, 10); ct.rotateZ(Math.PI / 2); lt.add(ct, null, c.tire);
    for (const s of [1, -1]) { const g = new THREE.CircleGeometry(rr * 0.98, 8); g.rotateY(s * Math.PI / 2); const rc = o.spoke === 'wire' ? mixC(c.rim, c.spoke, 0.35) : c.rim; lt.add(g, mtx(s * (W / 2 + 0.002), 0, 0), mixC(rc, 0x2e3236, lum(rc) > 0.55 ? 0.75 : 0.3)); }
    tire.userData.lo = lt.build(); if (rim) rim.userData.lo = 0;
    return { tire, rim };
  }

  // ---------- 조향 축 ----------
  //  기울기 rake · 포크 오프셋 off(조향 축보다 포크가 앞) · 위 삼발이 높이 topY → 앞바퀴 축이 (0, 0.33, 0.74) 에 오도록 축 기준점(pivot)을 잡음
  //  조향 축 좌표(steer 안): y = 조향 축(위 +) · z = 축에 수직 앞 · 바퀴 축 = (0, -A, off)
  function steerSetup(rake, off, topY, ax = [0, 0.33, 0.74]) {
    const ca = Math.cos(rake), sa = Math.sin(rake), A = ((topY - ax[1]) + off * sa) / ca, P = [0, topY, ax[2] - (A * sa + off * ca)];
    const toW = (l) => [l[0], P[1] + l[1] * ca + l[2] * sa, P[2] - l[1] * sa + l[2] * ca];
    const toL = (w) => { const dy = w[1] - P[1], dz = w[2] - P[2]; return [w[0], dy * ca - dz * sa, dy * sa + dz * ca]; };
    const nL = (n) => [n[0], n[1] * ca - n[2] * sa, n[1] * sa + n[2] * ca];
    // 차량 좌표로 지은 VB 를 조향 축 좌표로 옮겨 dst 에 더함 (흙받이처럼 바깥 기준이 편한 부품)
    const into = (dst, fn) => { const t = new VB(); fn(t); for (let i = 0; i < t.p.length; i += 3) { const p = toL([t.p[i], t.p[i + 1], t.p[i + 2]]), n = nL([t.n[i], t.n[i + 1], t.n[i + 2]]); dst.p.push(...p); dst.n.push(...n); dst.c.push(t.c[i], t.c[i + 1], t.c[i + 2]); } };
    return { rake, off, A, P, toW, toL, into, axle: [0, -A, off] };
  }
  // ---------- 체인: 앞 스프로킷 a(y, z)·반지름 ra → 뒤 b·rb, x 줄 ----------
  function chain(vb, x, a, ra, b, rb, col) {
    const dz = b[1] - a[1], dy = b[0] - a[0], L = Math.hypot(dz, dy), uz = dz / L, uy = dy / L, nz = -uy, ny = uz, cs = (ra - rb) / L, sn = Math.sqrt(Math.max(0, 1 - cs * cs));
    const tan = (k) => [cs * uz + k * sn * nz, cs * uy + k * sn * ny];   // 바깥 접선 방향 (z, y)
    const [tz1, ty1] = tan(1), [tz2, ty2] = tan(-1), top = ty1 > ty2 ? [tz1, ty1] : [tz2, ty2], bot = ty1 > ty2 ? [tz2, ty2] : [tz1, ty1];
    const ang = (d) => Math.atan2(d[1], d[0]), arc = (c, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const q = a0 + (a1 - a0) * i / n; o.push([x, c[0] + Math.sin(q) * r, c[1] + Math.cos(q) * r]); } return o; };
    const at = ang(top), ab = ang(bot);   // 뒤 스프로킷: 위 → 뒤 → 아래 (뒤쪽 반) · 앞: 아래 → 앞 → 위
    const rear = arc(b, rb, at, at + ((ab - at + TAU * 4) % TAU), 9), front = arc(a, ra, ab, ab + ((at - ab + TAU * 4) % TAU), 6);
    const pts = [...front, ...rear, front[0]];
    sweep(vb, pts, 0.0055, col, 4, { ell: [1.25, 0.8], up: [1, 0, 0] });
  }
  // 코일 스프링: a → b, 반지름 r, 감은 수 n, 선 굵기 rw
  function coil(vb, a, b, r, n, rw, col) {
    const d = sub(b, a), T = nrm(d); let U = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; U = nrm(sub(U, mul(T, dot(U, T)))); const V = cross(T, U), pts = [], m = Math.round(n * 6);
    for (let i = 0; i <= m; i++) { const t = i / m, q = t * n * TAU; pts.push(add(add(a, mul(d, t)), add(mul(U, Math.cos(q) * r), mul(V, Math.sin(q) * r)))); }
    sweep(vb, pts, rw, col, 3);
  }
  // 모노 쇼크: top → bot · o = { body(VB), spring(VB), sc 스프링 색, bc 몸통 색, res 저장통 쪽 x(0 = 없음), n 스프링 감은 수 }
  function shock(o, top, bot) {
    const d = sub(bot, top), at = (t) => add(top, mul(d, t));
    tube(o.body, at(0), at(0.55), 0.024, o.bc, 8); rod(o.body, at(0.5), at(0.97), 0.009, 0xd6dade, 5);
    tube(o.body, at(0.52), at(0.6), 0.03, o.bc, 8); tube(o.body, at(0.86), at(0.92), 0.028, o.bc, 8);   // 스프링 받침
    for (const p of [at(-0.02), at(1.0)]) tube(o.body, add(p, [-0.022, 0, 0]), add(p, [0.022, 0, 0]), 0.016, o.bc, 6);   // 눈(볼트 구멍)
    coil(o.spring, at(0.58), at(0.88), 0.035, o.n || 5.5, 0.0065, o.sc);
    if (o.res) tube(o.body, add(at(0.04), [o.res, 0.02, -0.01]), add(at(0.32), [o.res, 0.02, -0.01]), 0.019, o.bc, 8);
  }
  // 발판 (톱니 모양 위면): 가운데 쪽 x0 → 바깥 x1 (양수), 높이 y, z
  function peg(vb, x0, x1, y, z, col, s) { vb.box(s * x0, y - 0.012, z - 0.022, s * x1, y + 0.008, z + 0.022, col); for (let i = 0; i < 2; i++) { const zz = z - 0.011 + i * 0.022; vb.box(s * (x0 + 0.004), y + 0.008, zz - 0.003, s * (x1 - 0.002), y + 0.014, zz + 0.003, col); } }
  // 타이어 블록 하나 (바닥면 없이 다섯 면): x0~x1 · 반지름 r0~r1 · 각 a 가운데 · 각 폭 da
  function knob(vb, x0, x1, r0, r1, a, da, col) {
    const P = (x, r, q) => [x, Math.cos(q) * r, Math.sin(q) * r], q0 = a - da / 2, q1 = a + da / 2, ra = [0, Math.cos(a), Math.sin(a)];
    const t00 = P(x0, r1, q0), t10 = P(x1, r1, q0), t11 = P(x1, r1, q1), t01 = P(x0, r1, q1), b00 = P(x0, r0, q0), b10 = P(x1, r0, q0), b11 = P(x1, r0, q1), b01 = P(x0, r0, q1);
    const Q = (a1, b1, c1, d1, w) => { tri(vb, a1, b1, c1, col, w); tri(vb, a1, c1, d1, col, w); };
    Q(t00, t10, t11, t01, ra); Q(b00, b10, t10, t00, [0, -Math.sin(q0), Math.cos(q0)].map((v) => -v)); Q(b01, b11, t11, t01, [0, -Math.sin(q1), Math.cos(q1)]); Q(b00, t00, t01, b01, [-1, 0, 0]); Q(b10, t10, t11, b11, [1, 0, 0]);
  }
  // 등 (빛나는 렌즈 + 테두리): 축 z(+앞 / -뒤) · 반지름 r
  function lamp(glow, rimVB, x, y, z, r, dir, col, rimCol, seg = 14) {
    const g = new THREE.CircleGeometry(r, seg); if (dir < 0) g.rotateY(Math.PI); glow.add(g, mtx(x, y, z + dir * 0.004), col);
    if (rimVB) { const h = new THREE.CylinderGeometry(r * 1.18, r * 1.1, 0.04, seg, 1, true); h.rotateX(Math.PI / 2); rimVB.add(h, mtx(x, y, z - dir * 0.012), rimCol); }
  }

  // ---------- 핸들 뭉치 (조향 축 좌표) ----------
  //  o = { gx 손잡이 끝, gy·gz 손잡이 높이·앞뒤, cy·cz 가운데, rc 바 반지름, cBar, cGrip, cLever, guard 핸드가드 색, mirror 'round'|'rect'|0, pad 크로스바 패드 색, clip 클립온(다리마다 따로) }
  //  → 손잡이 가운데 [x, y, z] (+x 쪽)
  function bars(st, o) {
    const gx = o.gx || 0.36, gy = o.gy, gz = o.gz, cy = o.cy, cz = o.cz, BK = 0x141516, Lc = o.cLever || 0xa8adb2;
    const P4 = (s) => [s * gx, gy - 0.004, gz - 0.012], P3 = (s) => [s * (gx - 0.13), gy, gz];
    if (!o.clip) {
      const half = (s) => [[s * 0.1, cy + 0.004, cz], [s * 0.17, cy + (gy - cy) * 0.7, cz + (gz - cz) * 0.45], P3(s), P4(s)];
      const path = smooth([...half(1).reverse(), [0, cy, cz], ...half(-1)], 2);
      sweep(st.metal, path, (t) => 0.0105 + 0.0045 * Math.max(0, 1 - Math.abs(t * 2 - 1) * 1.6), o.cBar, 7);
      for (const s of [1, -1]) { st.metal.box(s * 0.03, cy - 0.035, cz - 0.02, s * 0.06, cy + 0.012, cz + 0.02, o.cClamp || 0x5a5f65); }   // 바 고정대
      if (o.pad !== undefined) { tube(st.matte, [-0.09, cy + 0.035, cz + 0.004], [0.09, cy + 0.035, cz + 0.004], 0.019, o.pad, 8); }
    } else {   // 클립온: 포크 다리에 고정된 짧은 바 (레이서)
      for (const s of [1, -1]) { const a = [s * o.clip[0], o.clip[1], o.clip[2]]; tube(st.metal, [s * (o.clip[0] - 0.026), a[1], a[2]], [s * (o.clip[0] + 0.026), a[1], a[2]], 0.03, o.cClamp || 0x30333a, 10); sweep(st.metal, [a, P3(s), P4(s)], 0.011, o.cBar, 8); }
    }
    const grip = [];
    for (const s of [1, -1]) {
      const a = P3(s), b = P4(s), d = nrm(sub(b, a)), g0 = add(a, mul(d, -0.005)), g1 = add(b, mul(d, 0.01));
      tube(st.matte, g0, g1, 0.0175, o.cGrip || BK, 8); tube(st.metal, g1, add(g1, mul(d, 0.018)), 0.016, 0x2c2e31, 6);   // 손잡이 고무 · 바 끝 무게추
      st.matte.box(...add(a, [-s * 0.045 - 0.02, -0.02, -0.022]), ...add(a, [-s * 0.045 + 0.02, 0.022, 0.024]), BK);         // 스위치 뭉치
      // 레버: 받침 → 앞 바깥으로 휜 날
      const pv = add(a, [-s * 0.06, 0.004, 0.03]); st.metal.box(pv[0] - 0.014, pv[1] - 0.012, pv[2] - 0.016, pv[0] + 0.014, pv[1] + 0.012, pv[2] + 0.016, 0x2c2e31);
      sweep(st.metal, [pv, add(pv, [s * 0.05, -0.004, 0.04]), add(pv, [s * 0.13, -0.012, 0.045]), add(pv, [s * 0.165, -0.014, 0.03])], 0.0065, Lc, 4, { ell: [1.7, 0.6], up: [0, 1, 0] });
      if (s < 0) { st.metal.box(pv[0] - 0.02, pv[1] + 0.01, pv[2] - 0.03, pv[0] + 0.03, pv[1] + 0.035, pv[2] + 0.005, 0x2c2e31); tube(st.metal, add(pv, [0.008, 0.035, -0.014]), add(pv, [0.008, 0.055, -0.014]), 0.014, 0x3a3d41, 8); }   // 앞 브레이크 마스터 실린더
      if (o.mirror) {
        const m0 = add(a, [-s * 0.075, 0.015, 0.02]), m1 = add(a, [s * 0.0, 0.19, 0.01]);
        sweep(st.metal, [m0, add(m0, [s * 0.02, 0.1, 0.0]), m1], 0.0055, 0x2c2e31, 4);
        if (o.mirror === 'rect') st.matte.box(m1[0] - 0.05, m1[1] - 0.02, m1[2] - 0.012, m1[0] + 0.05, m1[1] + 0.03, m1[2] + 0.012, BK);
        else { const h = new THREE.CylinderGeometry(1, 1, 0.026, 12); h.rotateX(Math.PI / 2); st.matte.add(h, mtx(m1[0] + s * 0.02, m1[1] + 0.02, m1[2], 0, 0, 0, 0.045, 0.032, 1), BK); }
        const gl = new THREE.CircleGeometry(1, 10); gl.rotateY(Math.PI); st.metal.add(gl, mtx(m1[0] + s * 0.02, m1[1] + 0.02, m1[2] - 0.0135, 0, 0, 0, 0.038, 0.026, 1), 0xd4dbe2);
      }
      if (o.guard !== undefined) sweep(st.paint, smooth([add(a, [-s * 0.085, 0.0, 0.035]), add(a, [s * 0.01, 0.02, 0.085]), add(b, [s * 0.0, 0.016, 0.08]), add(b, [s * 0.03, 0.0, 0.025]), add(b, [s * 0.032, -0.004, -0.008])], 2), 0.022, o.guard, 5, { ell: [2.1, 0.32], up: [0, 1, 0] });
      grip.push(mul(add(a, b), 0.5));
    }
    return grip[0];
  }
  // ---------- 텔레스코픽 포크 (조향 축 좌표) ----------
  //  o = { fx 다리 간격 반, rs 스탠천, rl 아우터, ys 아우터 위 끝, yb 아랫 삼발이, cS 스탠천 색, cL 아우터 색, cC 삼발이 색, gaiter 주름 고무 색, guard 포크 가드 색, usd 거꾸로(굵은 쪽이 위), body(VB: 아우터) }
  function fork(st, S, o) {
    const A = S.A, of = S.off, fx = o.fx, yb = o.yb || -0.225, cC = o.cC || 0xaab0b6, LB = o.body || st.matte;
    for (const s of [1, -1]) {
      const x = s * fx;
      if (o.usd) {   // 거꾸로 포크: 위가 굵은 아우터(삼발이까지), 아래는 가는 도금 스탠천 + 바퀴 축 받침
        tube(LB, [x, 0.04, of], [x, o.ys, of], o.rl, o.cL, 12); tube(LB, [x, o.ys + 0.02, of], [x, o.ys - 0.015, of], o.rl * 1.06, o.cL, 12);
        tube(st.metal, [x, o.ys, of], [x, -A + 0.02, of], o.rs, o.cS, 10);
        LB.box(x - 0.022, -A - 0.032, of - 0.028, x + 0.022, -A + 0.06, of + 0.03, o.cL);
      } else {
        tube(st.metal, [x, 0.035, of], [x, o.ys + 0.02, of], o.rs, o.cS, 10);
        tube(st.metal, [x, 0.035, of], [x, 0.05, of], o.rs * 0.9, 0x4a4e53, 6);   // 포크 캡
        if (o.gaiter !== undefined) { const g = []; for (let i = 0; i <= 8; i++) g.push([x, yb - 0.035 + (o.ys - yb + 0.035) * i / 8, of]); sweep(st.matte, g, (t) => (Math.round(t * 8) % 2 ? o.rs + 0.006 : o.rs + 0.012), o.gaiter, 7); }
        sweep(LB, [[x, o.ys, of], [x, -A + 0.04, of], [x, -A - 0.034, of]], (t) => o.rl * (1 - t * 0.1), o.cL, 10, { cap: true });
        LB.box(x - 0.02, -A - 0.034, of - 0.03, x + 0.02, -A + 0.03, of + 0.033, o.cL);   // 바퀴 축 받침
      }
      // 포크 가드 (아우터 앞을 감싼 플라스틱)
      if (o.guard !== undefined) slab(st.paint, [[x - 0.024, -A + 0.09], [x + 0.024, -A + 0.09], [x + 0.027, o.ys - 0.03], [x - 0.027, o.ys - 0.03]], (u) => of + o.rl + 0.011 - (u - x) * (u - x) * 6, 0.005, o.guard, 'z', 1);
    }
    // 삼발이 (위·아래) + 다리 고리 + 조향 축 너트
    for (const [y0, y1] of [[-0.026, 0.012], [yb - 0.02, yb + 0.02]]) {
      st.metal.box(-fx + 0.01, y0, -0.035, fx - 0.01, y1, of + 0.012, cC);
      for (const s of [1, -1]) tube(st.metal, [s * fx, y0 - 0.004, of], [s * fx, y1 + 0.004, of], (o.usd ? o.rl : o.rs) + 0.011, cC, 8);
    }
    tube(st.metal, [0, 0.012, 0], [0, 0.03, 0], 0.02, 0x5c6167, 6);
    tube(st.metal, [-fx - 0.024, -A, of], [fx + 0.024, -A, of], 0.011, 0x8d9399, 8);   // 바퀴 축
  }
  // 앞 캘리퍼 (조향 축 좌표 · 디스크 x = dx): 바퀴 축 뒤 위
  function caliperF(vb, S, dx, dr, col) { const A = S.A, of = S.off, cy = -A + dr * 0.38, cz = of - dr * 0.9; vb.box(dx - 0.017, cy - 0.038, cz - 0.026, dx + 0.022, cy + 0.038, cz + 0.026, col); vb.box(dx - 0.004, cy - 0.03, cz - 0.02, dx + 0.03, cy + 0.06, of - 0.01, col); }

  // ---------- 단기통 듀얼 스포츠 뼈대 (기본 오토바이 · 레이드 스킨이 같이 씀): 프레임 · 엔진 · 흡기 · 라디에이터 · 배기 · 스윙암 · 체인 · 쇼크 ----------
  //  b = { paint 프레임·스프링, matte, metal } · C = { FR 프레임, AD 서브프레임·판, AL 알루미늄, EN 실린더, FIN 핀, BK 검정, hdr 헤더 색(함수), muf 머플러, spring 스프링 }
  function single(b, S, C) {
    const { FR, AD, AL, EN, FIN, BK } = C;
    // ---------- 프레임 (도장 · 흑연색) ----------
    const hT = S.toW([0, -0.02, 0]), hB = S.toW([0, -0.205, 0]);
    tube(b.paint, hT, hB, 0.031, FR, 10);
    for (const s of [1, -1]) {
      sweep(b.paint, [[s * 0.02, hT[1] - 0.025, hT[2] + 0.02], [s * 0.045, 0.935, 0.36], [s * 0.065, 0.915, 0.26], [s * 0.085, 0.885, 0.1], [s * 0.094, 0.855, -0.02], [s * 0.099, 0.8, -0.1], [s * 0.1, 0.72, -0.135], [s * 0.1, 0.56, -0.142], [s * 0.1, 0.47, -0.115]], 0.02, FR, 6, { ell: [1.5, 0.8], up: [0, 1, 0] });   // 쌍 스파
      sweep(b.paint, [[s * 0.018, hB[1] + 0.02, hB[2] - 0.01], [s * 0.05, 0.86, 0.33], [s * 0.07, 0.9, 0.22]], 0.014, FR, 5);   // 목 보강
      sweep(b.paint, [[0, 0.5, 0.39], [s * 0.035, 0.38, 0.355], [s * 0.055, 0.3, 0.315], [s * 0.064, 0.235, 0.24], [s * 0.066, 0.212, 0.16], [s * 0.07, 0.21, 0.0], [s * 0.078, 0.23, -0.07], [s * 0.088, 0.28, -0.11], [s * 0.1, 0.38, -0.13]], 0.016, FR, 6);   // 요람
      sweep(b.paint, [[s * 0.088, 0.87, -0.02], [s * 0.088, 0.885, -0.4], [s * 0.08, 0.9, -0.72], [s * 0.065, 0.91, -0.88], [s * 0.05, 0.915, -0.95]], 0.012, AD, 5);   // 서브프레임 위
      rod(b.paint, [s * 0.1, 0.6, -0.14], [s * 0.085, 0.87, -0.66], 0.011, AD, 5);   // 서브프레임 아래
      b.metal.box(s * 0.088, 0.36, -0.17, s * 0.114, 0.52, -0.05, AD);   // 스윙암 피벗 판
    }
    sweep(b.paint, [hB, [0, 0.66, 0.44], [0, 0.5, 0.39]], 0.019, FR, 8);   // 아래관
    rod(b.paint, [-0.09, 0.9, -0.94], [0.09, 0.9, -0.94], 0.01, AD, 4);
    tube(b.metal, [-0.125, 0.44, -0.1], [0.125, 0.44, -0.1], 0.012, AL, 8);   // 피벗 볼트
    // ---------- 엔진 (단기통 · 검은 도장 실린더 + 은색 핀 · 알루미늄 덮개) ----------
    ball(b.metal, 0, 0.395, 0.08, 0.082, 0.14, 0.185, 0x9aa0a6, 9);                                   // 크랭크 케이스
    tube(b.metal, [-0.07, 0.39, 0.1], [-0.108, 0.39, 0.1], 0.1, AL, 14); tube(b.metal, [-0.104, 0.39, 0.1], [-0.114, 0.39, 0.1], 0.07, 0xd0d4d8, 12);   // 오른쪽 클러치 덮개
    tube(b.metal, [-0.08, 0.33, 0.21], [-0.115, 0.33, 0.21], 0.03, 0x5c6167, 8);                        // 오일 필터 마개
    tube(b.metal, [0.07, 0.43, 0.14], [0.104, 0.43, 0.14], 0.085, AL, 14); tube(b.metal, [0.1, 0.43, 0.14], [0.11, 0.43, 0.14], 0.05, 0xd0d4d8, 10);   // 왼쪽 발전기 덮개
    b.matte.box(0.07, 0.34, -0.11, 0.108, 0.47, -0.0, BK);                                                 // 스프로킷 덮개
    const cu = [0, Math.cos(0.35), Math.sin(0.35)], cb = [0, 0.5, 0.145], cat = (t) => add(cb, mul(cu, t));
    tube(b.matte, cat(0), cat(0.21), 0.05, EN, 10);                                                        // 실린더
    for (let i = 0; i < 5; i++) b.metal.add(new THREE.CylinderGeometry(0.074 + i * 0.004, 0.074 + i * 0.004, 0.008, 8, 1, true).rotateY(Math.PI / 8), mtx(...cat(0.04 + i * 0.036), 0.35, 0, 0), FIN), b.metal.add(new THREE.CircleGeometry(0.074 + i * 0.004, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 8), mtx(...cat(0.044 + i * 0.036), 0.35, 0, 0), FIN);   // 냉각 핀 (윗면 + 테)
    b.metal.add(new THREE.BoxGeometry(0.16, 0.085, 0.15), mtx(...cat(0.25), 0.35, 0, 0), 0xa3a9ae);        // 헤드
    for (let i = 0; i < 2; i++) b.metal.add(new THREE.BoxGeometry(0.18, 0.007, 0.168), mtx(...cat(0.225 + i * 0.03), 0.35, 0, 0), FIN);
    b.matte.add(new THREE.BoxGeometry(0.12, 0.03, 0.11), mtx(...cat(0.305), 0.35, 0, 0), EN);             // 캠 덮개
    rod(b.matte, add(cat(0.27), [-0.075, 0.0, -0.02]), add(cat(0.29), [-0.11, 0.03, -0.035]), 0.012, 0x8a1c18, 6);   // 점화 플러그 캡
    sweep(b.matte, [add(cat(0.29), [-0.11, 0.03, -0.035]), [-0.09, 0.86, 0.12], [-0.05, 0.88, 0.0]], 0.005, BK, 4);
    // 기화기 + 흡기 고무 + 에어박스 (옆 덮개 안)
    tube(b.metal, [0, 0.73, 0.14], [0, 0.735, 0.03], 0.03, 0x9aa0a6, 10); b.metal.box(-0.03, 0.66, 0.05, 0.03, 0.71, 0.12, 0x8d9399);
    sweep(b.matte, [[0, 0.735, 0.04], [0.035, 0.76, -0.08], [0.03, 0.78, -0.22]], 0.034, BK, 8);
    b.matte.box(-0.1, 0.64, -0.6, 0.1, 0.88, -0.22, 0x1d1e20);
    sweep(b.matte, [[0.01, 0.76, 0.12], [0.05, 0.84, 0.18], [0.08, 0.9, 0.36]], 0.005, BK, 4);           // 스로틀 케이블
    // 라디에이터 (양옆, 앞바퀴 뒤) + 냉각수 호스
    for (const s of [1, -1]) {
      const rm = mtx(s * 0.112, 0.58, 0.385, 0.18, 0, s * 0.1);
      b.matte.add(new THREE.BoxGeometry(0.028, 0.27, 0.14), rm, 0x2a2d30);
      sweep(b.matte, [[s * 0.1, 0.71, 0.36], [s * 0.06, 0.76, 0.3], [s * 0.03, 0.78, 0.24]], 0.012, BK, 6);
    }
    // 스키드 플레이트
    b.metal.box(-0.075, 0.19, -0.06, 0.075, 0.2, 0.24, AD); b.metal.add(new THREE.BoxGeometry(0.15, 0.012, 0.14), mtx(0, 0.25, 0.3, -0.9, 0, 0), AD);
    // ---------- 배기 (오른쪽): 헤더(열 변색) → 높은 머플러 ----------
    const hdr = smooth([add(cat(0.25), [0, -0.01, 0.06]), [-0.03, 0.71, 0.35], [-0.085, 0.65, 0.365], [-0.125, 0.585, 0.3], [-0.14, 0.565, 0.17], [-0.145, 0.59, 0.02], [-0.148, 0.625, -0.14], [-0.152, 0.655, -0.29]], 2);
    sweep(b.metal, hdr, 0.02, C.hdr || ((t) => (t < 0.12 ? mixC(0x9a6a36, 0x5d4f86, t / 0.12) : t < 0.35 ? mixC(0x5d4f86, 0xa3a8ad, (t - 0.12) / 0.23) : 0xa3a8ad)), 7);
    const mu0 = [-0.155, 0.66, -0.3], mu1 = [-0.165, 0.8, -0.88];
    sweep(b.metal, [mu0, add(mu0, [0, 0.012, -0.05]), add(mu1, [0, -0.012, 0.05]), mu1], (t) => (t < 0.33 ? 0.03 + t * 0.075 : t > 0.9 ? 0.055 - (t - 0.9) * 0.15 : 0.055), C.muf || 0xc3c7cb, 12, { cap: true, ell: [1.15, 0.92], up: [0, 1, 0] });
    tube(b.matte, add(mu1, [0, 0.004, -0.004]), add(mu1, [0, 0.008, -0.03]), 0.017, 0x101011, 8);           // 배기구
    for (const t of [0.3, 0.7]) { const p = add(mu0, mul(sub(mu1, mu0), t)); tube(b.matte, add(p, [0, 0, 0.012]), add(p, [0, 0, -0.012]), 0.058, BK, 8); }   // 고정 띠
    rod(b.matte, add(mu0, mul(sub(mu1, mu0), 0.55)), [-0.09, 0.87, -0.5], 0.008, BK, 4);
    // ---------- 스윙암 (알루미늄) + 체인 + 쇼크 ----------
    for (const s of [1, -1]) {
      sweep(b.metal, [[s * 0.088, 0.44, -0.1], [s * 0.088, 0.4, -0.35], [s * 0.088, 0.33, -0.62], [s * 0.088, 0.32, -0.72]], (t) => 0.03 - t * 0.008, AL, 6, { ell: [1.25, 0.55], up: [0, 1, 0] });
      b.metal.box(s * 0.078, 0.3, -0.74, s * 0.112, 0.345, -0.66, AD);   // 바퀴 축 받침·체인 조절
    }
    rod(b.metal, [-0.088, 0.42, -0.2], [0.088, 0.42, -0.2], 0.016, AL, 6);
    tube(b.metal, [-0.12, 0.32, -0.7], [0.135, 0.32, -0.7], 0.011, 0x8d9399, 8);   // 뒷바퀴 축
    b.matte.box(0.095, 0.425, -0.32, 0.108, 0.455, -0.1, BK);                      // 체인 슬라이더
    b.matte.add(side([[-0.6, 0.31], [-0.42, 0.33], [-0.47, 0.24], [-0.58, 0.2]], 0.008, 0.112), null, BK);   // 체인 가이드
    chain(b.matte, 0.112, [0.4, -0.03], 0.042, [0.32, -0.7], 0.1, 0x3a3b3e);
    annX(b.matte, 0.11, 0.4, -0.03, 0.012, (k) => (k % 2 ? 0.038 : 0.045), 14, 0x4a4c50, 0.008, false);
    shock({ body: b.metal, spring: b.paint, bc: 0x5c6167, sc: C.spring || 0xd8a21c, res: -0.045 }, [0, 0.86, -0.13], [0, 0.41, -0.25]);
    b.metal.add(side([[-0.18, 0.42], [-0.3, 0.37], [-0.26, 0.32]], 0.05, 0), null, AD);   // 링크
    // 뒤 캘리퍼 (오른쪽) — 디스크는 바퀴에
    b.metal.box(-0.082, 0.38, -0.79, -0.048, 0.44, -0.73, AD); b.metal.box(-0.088, 0.4, -0.75, -0.072, 0.435, -0.6, AD);
  }
  // ============================================================
  // 기본 오토바이: 듀얼 스포츠
  // ============================================================
  function dual() {
    const S = steerSetup(0.42, 0.035, 1.0), A = S.A, of = S.off, rake = S.rake;
    const OR = 0xd8661e, WH = 0xe9e6dd, CH = 0x2a2c30, FR = 0x353a40, BK = 0x151617, AL = 0xb8bdc2, AD = 0x7d8389, EN = 0x2b2d30, FIN = 0xc4c8cb;
    const b = mk(['paint', 'matte', 'metal', 'glow']), st = Object.assign(mk(['paint', 'matte', 'metal', 'glow']), { pivot: S.P, rake });
    single(b, S, { FR, AD, AL, EN, FIN, BK });
    // ---------- 차체 (탱크 · 슈라우드 · 시트 · 옆 덮개 · 뒤 흙받이) ----------
    loftZ(b.paint, [[0.46, 0.93, 0.045, 0.045, 0.05], [0.4, 0.945, 0.105, 0.075, 0.09], [0.29, 0.955, 0.13, 0.085, 0.11], [0.17, 0.94, 0.122, 0.08, 0.1], [0.07, 0.92, 0.1, 0.068, 0.07], [-0.03, 0.905, 0.06, 0.05, 0.04]], OR, 14, 2.4);   // 탱크
    tube(b.metal, [0, 1.025, 0.27], [0, 1.045, 0.26], 0.03, 0x9ea4aa, 10); tube(b.metal, [0, 1.04, 0.265], [0, 1.05, 0.26], 0.018, 0x5c6167, 6);   // 주유구
    for (const s of [1, -1]) drop(b.metal, s * 0.131, 0.955, 0.24, 0.032, s, 0xd8dde2, 0x2a6ed8);   // 물방울 배지 (가상)
    for (const s of [1, -1]) {
      const xs = (z, y) => 0.142 + (z - 0.3) * 0.07 - Math.pow((y - 0.72) / 0.3, 2) * 0.012;
      slab(b.paint, [[0.47, 0.99], [0.54, 0.86], [0.535, 0.72], [0.38, 0.69], [0.235, 0.665], [0.2, 0.84], [0.25, 0.93], [0.36, 0.99]], xs, 0.01, OR, 'x', s);   // 슈라우드 위 (탱크 색)
      slab(b.paint, [[0.535, 0.72], [0.53, 0.66], [0.45, 0.51], [0.31, 0.5], [0.25, 0.6], [0.235, 0.665], [0.38, 0.69]], xs, 0.01, CH, 'x', s);   // 아래: 라디에이터 흡입구
      slab(b.paint, [[0.5, 0.93], [0.52, 0.89], [0.27, 0.735], [0.25, 0.77]], (z, y) => xs(z, y) + 0.0012, 0.002, WH, 'x', s);   // 가는 사선 줄
      for (let i = 0; i < 3; i++) { const y = 0.555 + i * 0.04; b.matte.box(s * (xs(0.42, y) - 0.002), y, 0.33 + i * 0.02, s * (xs(0.42, y) + 0.003), y + 0.016, 0.5 - i * 0.01, 0x0d0e0f); }   // 통풍 홈
      // 옆 덮개 (번호판 자리) + 바탕
      const sp = [[-0.1, 0.92], [-0.55, 0.95], [-0.64, 0.86], [-0.48, 0.7], [-0.17, 0.66], [-0.08, 0.78]], spx = (z, y) => 0.13 + (y - 0.8) * 0.04;
      slab(b.paint, sp, spx, 0.008, WH, 'x', s);
      slab(b.paint, [[-0.18, 0.88], [-0.48, 0.9], [-0.52, 0.84], [-0.42, 0.74], [-0.2, 0.72]], (z, y) => spx(z, y) + 0.0015, 0.002, 0xf8f6f0, 'x', s);
      slab(b.paint, [[-0.17, 0.675], [-0.47, 0.705], [-0.5, 0.725], [-0.19, 0.695]], (z, y) => spx(z, y) + 0.0015, 0.002, OR, 'x', s);
    }
    // 시트 (앞이 탱크 위로 올라탐)
    loftZ(b.matte, [[0.16, 0.985, 0.03, 0.012, 0.02], [0.08, 0.985, 0.065, 0.016, 0.04], [-0.02, 0.97, 0.09, 0.02, 0.06], [-0.13, 0.952, 0.11, 0.022, 0.07], [-0.3, 0.946, 0.12, 0.024, 0.075], [-0.55, 0.968, 0.12, 0.026, 0.08], [-0.8, 1.003, 0.112, 0.026, 0.08], [-0.93, 1.008, 0.09, 0.022, 0.07], [-0.98, 0.99, 0.05, 0.014, 0.04]], (p) => (Math.abs(p[0]) > 0.085 ? 0x2a2b2e : 0x18191b), 12, 3);
    // 뒤 흙받이 + 미등 + 번호판 받침 + 방향지시등
    shell(b.paint, [[0, 0.975, -0.78], [0, 0.995, -0.95], [0, 1.0, -1.1], [0, 0.985, -1.24]], (t) => 0.105 - t * 0.035, 0.022, 0.006, WH);
    b.glow.box(-0.045, 0.95, -1.13, 0.045, 0.985, -1.11, 0xd0141c); b.matte.box(-0.05, 0.945, -1.12, 0.05, 0.99, -1.08, BK);
    b.matte.add(new THREE.BoxGeometry(0.12, 0.2, 0.01), mtx(0, 0.84, -1.1, 0.2, 0, 0), BK); b.matte.add(new THREE.BoxGeometry(0.1, 0.075, 0.004), mtx(0, 0.82, -1.112, 0.2, 0, 0), 0xd6d2bf);
    b.glow.add(new THREE.BoxGeometry(0.035, 0.022, 0.006), mtx(0, 0.89, -1.115, 0.2, 0, 0), 0x8a0c10);   // 반사판
    for (const s of [1, -1]) { rod(b.matte, [s * 0.05, 0.93, -1.08], [s * 0.13, 0.93, -1.09], 0.005, BK, 4); b.glow.box(s * 0.125, 0.92, -1.105, s * 0.155, 0.94, -1.075, 0xff9a1a); }
    for (const s of [1, -1]) sweep(b.metal, [[s * 0.088, 0.885, -0.62], [s * 0.11, 0.9, -0.75], [s * 0.1, 0.905, -0.9]], 0.009, 0x3a3d41, 4);   // 손잡이(동승자)
    // ---------- 발판 · 페달 · 사이드 스탠드 ----------
    for (const s of [1, -1]) { b.metal.box(s * 0.1, 0.37, -0.16, s * 0.14, 0.42, -0.1, AD); peg(b.metal, 0.14, 0.235, 0.405, -0.13, 0x45484c, s); }
    for (const s of [1, -1]) { rod(b.metal, [s * 0.1, 0.62, -0.42], [s * 0.13, 0.54, -0.57], 0.01, AD, 4); peg(b.metal, 0.13, 0.205, 0.535, -0.58, 0x45484c, s); }   // 동승자 발판
    sweep(b.metal, [[0.11, 0.39, -0.03], [0.135, 0.38, 0.05], [0.15, 0.395, 0.11]], 0.008, 0x45484c, 4); tube(b.metal, [0.14, 0.395, 0.11], [0.175, 0.395, 0.11], 0.009, 0x45484c, 6);   // 변속 페달 (왼쪽)
    sweep(b.metal, [[-0.11, 0.37, -0.08], [-0.14, 0.36, 0.02], [-0.155, 0.37, 0.1]], 0.008, 0x45484c, 4); b.metal.box(-0.175, 0.365, 0.08, -0.135, 0.385, 0.12, 0x45484c);   // 뒤 브레이크 페달
    sweep(b.metal, [[0.105, 0.37, -0.06], [0.125, 0.345, -0.22], [0.135, 0.33, -0.36]], 0.011, 0x2c2e31, 5); b.metal.box(0.125, 0.318, -0.39, 0.16, 0.332, -0.34, 0x2c2e31);   // 사이드 스탠드 (접힘)
    // ---------- 핸들 뭉치 (조향 축 좌표) ----------
    fork(st, S, { fx: 0.085, rs: 0.021, rl: 0.031, ys: -0.44, yb: -0.225, cS: 0xd9dde1, cL: 0x2a2b2e, cC: AL, gaiter: BK, guard: WH });
    caliperF(st.metal, S, 0.048, 0.13, AD);
    const grip = bars(st, { gx: 0.37, gy: 0.17, gz: -0.105, cy: 0.075, cz: -0.035, cBar: 0x9ba1a7, cClamp: 0x5a5f65, guard: WH, mirror: 'round', pad: OR });
    // 계기판 (위 삼발이 위, 탄 사람 쪽으로 기움) + 화면(윗면)
    st.matte.add(new THREE.BoxGeometry(0.1, 0.03, 0.05), mtx(0, 0.06, 0.035, -0.5, 0, 0), BK);
    st.glow.add(new THREE.BoxGeometry(0.076, 0.004, 0.036), mtx(0, 0.06 + 0.016 * 0.878, 0.035 - 0.016 * 0.479, -0.5, 0, 0), 0x2f8fb0);
    // 전조등 카울 (번호판 모양) + 전조등 + 방향지시등
    const cw = [[0, -0.045], [0.085, -0.065], [0.118, -0.13], [0.108, -0.24], [0.06, -0.3], [0, -0.312], [-0.06, -0.3], [-0.108, -0.24], [-0.118, -0.13], [-0.085, -0.065]], cf = (x) => of + 0.075 - x * x * 1.4;
    slab(st.paint, cw, cf, 0.008, (x, y) => (y > -0.09 ? CH : WH), 'z', 1);
    lamp(st.glow, st.matte, 0, -0.17, cf(0) + 0.003, 0.05, 1, 0xfff3d6, BK);
    st.glow.box(-0.035, -0.255, cf(0) - 0.004, 0.035, -0.245, cf(0) + 0.004, 0xeaf2ff);   // 주간등 띠
    for (const s of [1, -1]) { rod(st.matte, [s * 0.1, -0.21, of + 0.03], [s * 0.15, -0.21, of + 0.02], 0.005, BK, 4); st.glow.box(s * 0.142, -0.222, of + 0.005, s * 0.168, -0.198, of + 0.035, 0xff9a1a); }
    // 브레이크 호스 (오른손 마스터 → 왼쪽 캘리퍼)
    sweep(st.matte, [[-0.17, 0.2, -0.07], [-0.1, 0.1, 0.0], [0.0, -0.05, of + 0.03], [0.06, -0.26, of + 0.03], [0.072, -0.5, of - 0.03], [0.06, -A + 0.08, of - 0.1]], 0.0055, BK, 4);
    // 앞 흙받이 (높은 오프로드 형) — 차량 좌표로 짓고 조향 축 좌표로
    S.into(st.paint, (t) => shell(t, [[0, 0.775, 0.46], [0, 0.782, 0.54], [0, 0.786, 0.62], [0, 0.785, 0.72], [0, 0.779, 0.82], [0, 0.768, 0.92], [0, 0.75, 1.03]], (u) => (u < 0.22 ? 0.046 : 0.046 + Math.min(1, (u - 0.22) / 0.3) * 0.028 - Math.max(0, u - 0.75) * 0.06), 0.02, 0.005, WH, [0, 1, 0], 5));
    S.into(st.matte, (t) => t.box(-0.04, 0.79, 0.47, 0.04, 0.81, 0.58, BK));   // 흙받이 받침
    // ---------- 바퀴 ----------
    const front = wheel({ r: 0.33, w: 0.09, rr: 0.25, tread: 'knob', spoke: 'wire', ns: 24, nk: 24, disc: [[0.048, 0.13, 1]], hub: [0.042, 0.03], c: { rim: 0x2a2c2f } });
    const rear = wheel({ r: 0.33, w: 0.12, rr: 0.235, tread: 'knob', spoke: 'wire', ns: 24, nk: 24, disc: [[-0.064, 0.11, 1]], spr: [0.112, 0.1, 20], hub: [0.06, 0.036], c: { rim: 0x2a2c2f } });
    // ---------- 멀리서 (간략) ----------
    lowBike(b, st, S, { paint: OR, frame: FR, seat: 0x18191b, eng: 0x8d9399, fork: 0x2a2b2e, tank: [0.45, -0.05, 0.94, 1.04], fender: WH, rearY: 1.0, rearZ: [-1.24, -0.78], seatZ: [0.12, -0.95], exhP: [[-0.155, 0.66, -0.3], [-0.165, 0.8, -0.88]], tailP: [0.97, -1.12], bar: [0.37, 0.17, -0.105] });
    const rig = { grip, hand: [0, 0.03, -0.055], rake, pivot: S.P, peg: [0.19, 0.405, -0.13], ppeg: [0.17, 0.535, -0.58], lean: 0.42 };
    return Object.assign({}, b, { steer: st, wheel: rear.tire, rim: rear.rim, wheelF: front.tire, rimF: front.rim, wheels: [[0, 0.33, 0.74, 1], [0, 0.32, -0.7, 0]], wr: 0.33, rig });
  }
  // ---------- 멀리서 보이는 간략 오토바이 (모든 오토바이 공통 뼈대): 주 도장·무광 두 묶음 + 핸들 뭉치 두 묶음 (+ 미등), 나머지 재질은 숨김 ----------
  //  c = { pk 주 도장 열쇠('paint'|'gloss'), spk 핸들 뭉치 쪽, paint 탱크 색, tank [z앞, z뒤, y아래, y위], tw 탱크 반폭, fair [z앞, z뒤, y아래, y위, 반폭] 카울 (여러 상자면 목록), fairC,
  //        seat 색 · seatY 시트 높이 · seatZ [z앞, z뒤], fender 뒤 흙받이(꼬리) 색 · rearY · rearZ [z뒤, z앞], frame · eng 엔진 색 · exhP [[점], [점]] 배기 · exh 색,
  //        tailP [y, z] 미등 · fork 색 · fx 포크 간격 반 · bar [gx, gy, gz] 손잡이(조향 축 좌표) · ffender 앞 흙받이 색 · ffY 앞 흙받이 높이 }
  function lowBike(b, st, S, c) {
    const lp = new VB(), lm = new VB(), sp = new VB(), sm = new VB(), lg = new VB(), PK = c.pk || 'paint', SPK = c.spk || PK;
    const [tz0, tz1, ty0, ty1] = c.tank, sy = c.seatY || 0.97, tw = c.tw || 0.11, sz = c.seatZ || [tz1 + 0.05, -0.95], ry = c.rearY || sy, rz = c.rearZ || [-1.22, -0.9];
    lp.box(-tw, ty0, tz1, tw, ty1, tz0, c.paint);
    if (c.fair) for (const [z0, z1, y0, y1, w] of typeof c.fair[0] === 'number' ? [c.fair] : c.fair) lp.box(-(w || 0.16), y0, z1, w || 0.16, y1, z0, c.fairC || c.paint);
    lm.box(-0.1, sy - 0.06, sz[1], 0.1, sy + 0.02, sz[0], c.seat);
    lp.box(-0.08, ry - 0.035, rz[0], 0.08, ry, rz[1], c.fender);
    lm.box(-0.09, 0.26, -0.08, 0.09, 0.66, 0.3, dim(c.eng));
    for (const s of [1, -1]) lp.box(s * 0.07, 0.4, -0.72, s * 0.11, 0.45, -0.12, c.frame);
    const h = S.toW([0, -0.08, 0]); tube(lp, h, [0, 0.42, h[2] - 0.08], 0.025, c.frame, 4); tube(lp, h, [0, sy - 0.1, -0.85], 0.028, c.frame, 4);
    const ex = c.exhP || [[-0.15, 0.62, -0.3], [-0.16, 0.78, -0.88]]; if (c.exhP !== 0) tube(lm, ex[0], ex[1], 0.05, dim(c.exh || 0x7d8287), 5);
    if (c.lg) c.lg(lg);   // 멀리서도 보이는 빛 줄 (프리미엄)
    const tl = c.tailP || [0.97, -1.12]; lg.box(-0.045, tl[0] - 0.02, tl[1] - 0.012, 0.045, tl[0] + 0.015, tl[1] + 0.012, 0xd0141c);
    const fx = c.fx || 0.085, fk = dim(c.fork); for (const s of [1, -1]) tube(sm, [s * fx, 0.03, S.off], [s * fx, -S.A, S.off], 0.026, fk, 4);
    const [gx, gy, gz] = c.bar || [0.36, 0.17, -0.1]; tube(sm, [-gx, gy, gz], [gx, gy, gz], 0.016, 0x2a2b2e, 4); for (const s of [1, -1]) tube(sm, [s * 0.05, 0.01, 0], [s * (gx - 0.1), gy, gz], 0.012, 0x2a2b2e, 4);
    sm.box(-fx - 0.015, -0.25, -0.03, fx + 0.015, 0.02, S.off + 0.02, fk);
    if (!c.fair) sp.box(-0.1, -0.3, S.off + 0.03, 0.1, -0.05, S.off + 0.08, dim(c.head || c.fender));   // 전조등·카울
    const fy = c.ffY === undefined ? 0.72 : c.ffY; if (fy) S.into(sp, (t) => t.box(-0.06, fy - 0.025, 0.5, 0.06, fy, 0.98, c.ffender || c.fender));
    for (const k in b) if (b[k] && b[k].p) b[k].lo = k === PK ? lp : k === 'matte' ? lm : k === 'glow' ? lg : false;
    for (const k in st) if (st[k] && st[k].p) st[k].lo = k === SPK ? sp : k === 'matte' ? sm : false;
  }
  return { V: { sub, add, mul, dot, cross, nrm }, mixC, mk, put, tri, fan, surf, smooth, sweep, rod, sring, loftZ, loftX, shell, slab, decal, latheX, annX, drop, knob, wheel, steerSetup, chain, coil, shock, peg, lamp, bars, fork, caliperF, lowBike, single, dual };
})();
VehModels.addType('moto', () => MotoKit.dual());
