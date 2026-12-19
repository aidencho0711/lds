// ============================================================
// 05_models_veh_brdm.js — v31 BRDM 장갑 정찰차 3D 모델 (자체 디자인)
//  · 배 모양 수륙 양용 차체: 길이 방향 단면(반쪽 7점)을 이어 붙인 로프트 — 면마다 평면 셰이딩이라 용접한 장갑판처럼 보인다
//    뱃머리 아래 경사판 · 위 경사판(글라시스) · 관측창 판(55°) · 지붕 · 기관실 덮개 · 뒤 경사판 / 옆은 아래 차체(바퀴 우물) → 스폰슨 → 안쪽으로 기운 윗 옆판
//  · 바퀴 아치: 스폰슨 아랫면을 바퀴 둘레로 들어 올린 깊은 아치 · 아래 차체 옆은 아치 안에서 좁혀 앞바퀴를 꺾어도 덜 닿게
//  · 디테일: 용접선 · 리벳 · 앞 관측창 둘(위로 열린 장갑 덮개) · 옆 관측창 · 지붕 해치 둘 · 1인 포탑(중기관총 + 공축 기관총 · 연막탄 발사관)
//           오른쪽 옆문 · 사격구 마개 · 전조등 + 보호 철망 · 견인 고리 · 접힌 파도막이 판 · 기관실 그릴 · 배기 머플러 · 연료통 · 삽·쇠지레 · 수납함
//           안테나 · 물 분사구 · 들어 올림 고리(공중 투하 줄이 걸리는 곳) · 흰 갈매기 표
//  · 실내: 안쪽을 향한 어두운 상자 — 관측창 유리 너머로 안에 앉은 사람만 어렴풋이 보이고, 반대편 벽이 뚫려 보이지 않게
//  · 로컬 좌표: +z 앞, +x 왼쪽(운전석), y 위, 원점은 차량 중심 아래 지면 (05_models_veh.js 와 같음)
//  · 좌석(08_vehicle.js VEH_TYPES.brdm.seats): 앞 [±0.45, 0.95, 0.5] · 뒤 [±0.45, 0.95, -0.75] — 머리 끝(좌석 + 약 0.9m)이 지붕(1.97m) 아래 · 무릎·엉덩이가 바퀴 우물로 나오지 않게
//  · 스킨(05_models_vskin_brdm.js)은 같은 함수에 색·무늬·재질·장식을 넘겨 만든다: BrdmKit.build(o) → 05_models_veh.js 의 빌드 결과
//    o: p·p2 바탕색 · pat(x,y,z) 무늬 · cell 무늬 칸 크기 · mat 차체 재질 · mark 흰 표(null 없음) · tools·gun false 면 공구·연료통·머플러 / 기관총 없음
//       lampC 전조등 색(빛나는 재질로) · amber 표시등 · rimC·tireC·hubC 바퀴 · jerry 연료통 · extra(B, kit) 장식
// ============================================================
const BrdmKit = (() => {
  const { VB, mtx, tube } = VehModels.kit, V3 = THREE.Vector3;
  // 꺾은선 보간: keys [[z, 값], ...] (z 오름차순)
  const lin = (keys) => (z) => { if (z <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (z <= keys[i][0]) { const [z0, v0] = keys[i - 1], [z1, v1] = keys[i]; return v0 + (v1 - v0) * (z - z0) / (z1 - z0); } return keys[keys.length - 1][1]; };
  const _c = new THREE.Color();
  const shade = (hex, k) => { _c.setHex(hex); return (Math.min(255, _c.r * k * 255) << 16) | (Math.min(255, _c.g * k * 255) << 8) | Math.min(255, _c.b * k * 255); };
  const mix = (a, b, t) => { const A = new THREE.Color(a), B = new THREE.Color(b); return A.lerp(B, t).getHex(); };
  // ---------- 차체 단면 ----------
  const AX = [1.55, -1.55], WR = 0.55, WX = 1.0, AR = 0.74;   // 바퀴 축 z · 바퀴 반지름 · 바퀴 x · 아치 반지름
  const YT = lin([[-2.9, 1.3], [-2.55, 1.76], [-1.35, 1.8], [-1.15, 1.97], [1.5, 1.97], [1.85, 1.47], [2.9, 1.02]]);   // 지붕·경사판 높이
  const XT = lin([[-2.9, 0.84], [-2.55, 0.92], [1.5, 0.94], [1.85, 1.0], [2.9, 0.8]]);                                 // 지붕 가장자리 반폭
  const XW = lin([[-2.9, 1.1], [-2.6, 1.17], [-2.3, 1.19], [2.3, 1.19], [2.9, 0.86]]);                                 // 가장 넓은 곳(스폰슨) 반폭
  const XB = lin([[-2.9, 0.6], [-2.45, 0.66], [2.15, 0.66], [2.9, 0.54]]);                                           // 배 밑 반폭
  const YB = lin([[-2.9, 0.86], [-2.45, 0.4], [2.15, 0.4], [2.9, 0.9]]);                                            // 배 밑 높이 (앞뒤로 들림)
  const archY = (z) => { let h = 0; for (const a of AX) { const d = Math.abs(z - a); if (d < AR) h = Math.max(h, WR + Math.sqrt(AR * AR - d * d)); } return h; };
  //  앞바퀴 우물만 안쪽으로 좁힘 (꺾인 타이어 안쪽 모서리가 닿는 z 1.15~1.95) — 운전석 발(z ~1.19)·뒷좌석 엉덩이는 넓은 곳에
  const inArch = (z) => Math.min(1, Math.max(0, (0.4 - Math.abs(z - 1.55)) / 0.12));
  // 초대규모 2부: 새 차들 사이에서 장난감처럼 보이지 않게 — 실제 차량처럼 낡은 도장 (o.dirt 0~1 · 기본 모양 1 · 위장 스킨 일부)
  //  판마다 살짝 다른 색 얼룩 · 아래 차체로 갈수록 흙때 · 바퀴 아치 둘레 진흙 튐 · 지붕 쪽 먼지. 난수 없이 위치로만 (같은 모양이 늘 같은 색)
  const MUD = new THREE.Color(0x463d2c), MUD2 = new THREE.Color(0x342c20), DUST = new THREE.Color(0x9b927a), _g = new THREE.Color();
  const sm = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  function grime(hex, x, y, z, d) {
    _g.setHex(hex);
    const n = Math.sin(x * 2.3 + z * 1.1) * Math.sin(z * 1.7 - y * 2.9) * 0.6 + Math.sin(z * 5.1 + x * 3.7 + y * 2.2) * 0.4;
    _g.multiplyScalar(1 + n * 0.06 * d);
    _g.lerp(MUD, 0.45 * sm(1.3, 0.45, y) * d);
    let a = 0; for (const az of AX) a = Math.max(a, sm(AR + 0.34, AR - 0.02, Math.hypot(z - az, y - WR)));
    if (Math.abs(x) > 0.55) _g.lerp(MUD2, 0.4 * a * d);
    _g.lerp(DUST, 0.16 * sm(1.55, 1.95, y) * d);
    return _g.getHex();
  }
  function S(z) {
    const yt = YT(z), xt = XT(z), xw = XW(z), yw = Math.min(1.34, yt - 0.03), ah = archY(z);
    const ys = Math.min(Math.max(1.12, ah), yw - 0.04), xs = xw - 0.02;
    const yl = Math.min(ys - 0.04, Math.max(1.0, ah - 0.04)), xl = 0.8 - 0.24 * inArch(z);
    const yb = Math.min(YB(z), yl - 0.03), xb = Math.min(XB(z), xl);
    return { yb, xb, yl, xl, ys, xs, yw, xw, yt, xt };
  }
  const secPts = (z) => { const s = S(z); return [[0, s.yb], [s.xb, s.yb], [s.xl, s.yl], [s.xs, s.ys], [s.xw, s.yw], [s.xt, s.yt], [0, s.yt]]; };
  function stations() {
    const zs = [-2.9, -2.6, -2.55, -2.45, -2.0, -1.35, -1.15, 0, 1.5, 1.85, 2.15, 2.3, 2.6, 2.9];
    for (const a of AX) for (let i = 0; i <= 12; i++) zs.push(a + AR * Math.cos(Math.PI * i / 12));
    zs.push(1.15, 1.27, 1.83, 1.95);   // 앞바퀴 우물 좁힘 경계
    zs.sort((a, b) => a - b); const out = [];
    for (const z of zs) if (!out.length || z - out[out.length - 1] > 0.02) out.push(z);
    return out;
  }
  // 윗 옆판 위의 점: (z, y) → 바깥 x 와 기울기(z축 회전) — 부품을 판에 붙일 때
  // 차체 겉면 반폭: 높이 y 에서 단면 꺾은선의 x (스킨 무늬·빛 선 · 08_flaredrop 등)
  function surfX(z, y) { const p = secPts(z); for (let i = 1; i < 5; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1]; if (y <= y1 || i === 4) return x0 + (x1 - x0) * clamp((y - y0) / Math.max(1e-3, y1 - y0), 0, 1); } return p[5][0]; }
  function onSide(z, y) { const s = S(z), k = (y - s.yw) / Math.max(0.01, s.yt - s.yw); return { x: s.xw + (s.xt - s.xw) * k, t: Math.atan2(s.xw - s.xt, s.yt - s.yw) }; }

  // ---------- 면 만들기: 사각형(바깥에서 보아 A→B→C→D 반시계)을 무늬 칸(cell)만큼 잘게 나눠 칸마다 색 ----------
  const _a = new V3(), _b = new V3(), _d = new V3(), _n = new V3(), _q = [new V3(), new V3(), new V3(), new V3()], _m = new V3();
  function tri(vb, a, b, c, col) {
    _b.subVectors(b, a); _d.subVectors(c, a); _n.crossVectors(_b, _d); const l = _n.length(); if (l < 1e-9) return; _n.multiplyScalar(1 / l);
    _c.setHex(col); for (const p of [a, b, c]) { vb.p.push(p.x, p.y, p.z); vb.n.push(_n.x, _n.y, _n.z); vb.c.push(_c.r, _c.g, _c.b); }
  }
  const bil = (A, B, C, D, u, v, out) => out.set(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u, A.z + (B.z - A.z) * u).lerp(_m.set(D.x + (C.x - D.x) * u, D.y + (C.y - D.y) * u, D.z + (C.z - D.z) * u), v);
  function quad(vb, A, B, C, D, pc, cell) {
    const nu = cell ? Math.max(1, Math.ceil(Math.max(A.distanceTo(B), D.distanceTo(C)) / cell)) : 1, nv = cell ? Math.max(1, Math.ceil(Math.max(A.distanceTo(D), B.distanceTo(C)) / cell)) : 1;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = _q; bil(A, B, C, D, i / nu, j / nv, q[0]); bil(A, B, C, D, (i + 1) / nu, j / nv, q[1]); bil(A, B, C, D, (i + 1) / nu, (j + 1) / nv, q[2]); bil(A, B, C, D, i / nu, (j + 1) / nv, q[3]);
      const cx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, cy = (q[0].y + q[1].y + q[2].y + q[3].y) / 4, cz = (q[0].z + q[1].z + q[2].z + q[3].z) / 4, col = pc(cx, cy, cz);
      tri(vb, q[0], q[1], q[2], col); tri(vb, q[0], q[2], q[3], col);
    }
  }
  // 막힌 다각형(중심에서 부채꼴, 별 모양이어야 함) — 링을 반지름 방향으로 나눠 무늬 칸
  function fan(vb, C, ring, pc, cell) {
    let R = 0; for (const p of ring) R = Math.max(R, p.distanceTo(C));
    const k = cell ? Math.max(1, Math.ceil(R / cell)) : 1;
    for (let i = 0; i < ring.length; i++) {
      const P0 = ring[i], P1 = ring[(i + 1) % ring.length];
      for (let j = 0; j < k; j++) {
        const a0 = new V3().lerpVectors(C, P0, j / k), a1 = new V3().lerpVectors(C, P1, j / k), b0 = new V3().lerpVectors(C, P0, (j + 1) / k), b1 = new V3().lerpVectors(C, P1, (j + 1) / k);
        quad(vb, a0, b0, b1, a1, pc, cell ? 1e9 : 0);
      }
    }
  }
  // 각기둥·각뿔대 (n각, 아래 반지름 r0 · 위 r1 · 높이 h) — 옆면과 윗면을 무늬 칸으로
  function frustum(vb, cx, y0, cz, r0, r1, h, n, a0, pc, cell, top = true) {
    const ring = (r, y) => { const o = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; o.push(new V3(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r)); } return o; };
    const lo = ring(r0, y0), hi = ring(r1, y0 + h);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(vb, lo[i], lo[j], hi[j], hi[i], pc, cell); }
    if (top) fan(vb, new V3(cx, y0 + h, cz), hi, pc, cell);
  }
  // 겉으로 보이는 면이 안쪽을 향하게 (실내 상자)
  function inward(g) { g = g.toNonIndexed(); const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) { const t = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = t; } g.deleteAttribute('normal'); g.computeVertexNormals(); return g; }

  // ---------- 바퀴: 큰 험지 타이어(갈매기 무늬 돌기) + 군용 강철 휠 + 허브 · 왼쪽·오른쪽 같은 메시라 양쪽 면을 같게 ----------
  function wheel(o = {}) {
    const r = WR, w = 0.36, vb = new VB(), tireC = o.tireC || 0x18191a, rimC = o.rimC || 0x3c4330, hubC = o.hubC || 0x22241f, rim = o.rimVB || vb, d = o.dirt || 0;
    // 초대규모 2부: 타이어 단면을 실제처럼 — 림에서 불룩하게 나와 어깨가 둥글고 접지면은 평평 (예전: 원기둥 + 고리)
    const prof = [[r * 0.54, -w * 0.47], [r * 0.7, -w * 0.5], [r * 0.84, -w * 0.52], [r * 0.92, -w * 0.48], [r * 0.955, -w * 0.38], [r * 0.955, w * 0.38], [r * 0.92, w * 0.48], [r * 0.84, w * 0.52], [r * 0.7, w * 0.5], [r * 0.54, w * 0.47]];
    const tire = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 28); tire.rotateZ(Math.PI / 2); vb.add(tire, null, d ? mix(tireC, 0x3a3328, 0.18 * d) : tireC);
    for (let i = 0; i < 18; i++) for (const s of [1, -1]) {   // 갈매기 돌기: 양쪽 반을 반 칸 엇갈리고 반대로 비스듬히
      const a = (i + (s > 0 ? 0 : 0.5)) / 18 * Math.PI * 2, rr = r * 0.955 + 0.016, g = new THREE.BoxGeometry(w * 0.47, 0.034, 0.1);
      g.translate(s * w * 0.25, 0, 0); g.rotateY(s * 0.32); g.translate(0, rr, 0); g.rotateX(a); vb.add(g, null, d ? mix(shade(tireC, 0.85), 0x5a4e3a, 0.3 * d) : shade(tireC, 0.85));
    }
    const disc = new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.012, 16); disc.rotateZ(Math.PI / 2); rim.add(disc, null, rimC);
    for (const s of [1, -1]) {
      const lip = new THREE.TorusGeometry(r * 0.52, 0.018, 3, 16); lip.rotateY(Math.PI / 2); rim.add(lip, mtx(s * (w / 2 + 0.008), 0, 0), shade(rimC, 1.2));
      const dish = new THREE.CylinderGeometry(r * 0.34, r * 0.4, 0.03, 12); dish.rotateZ(-s * Math.PI / 2); rim.add(dish, mtx(s * (w / 2 + 0.02), 0, 0), shade(rimC, 0.9));
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; rim.box(s * (w / 2 + 0.03) - 0.012, Math.cos(a) * r * 0.27 - 0.016, Math.sin(a) * r * 0.27 - 0.016, s * (w / 2 + 0.03) + 0.012, Math.cos(a) * r * 0.27 + 0.016, Math.sin(a) * r * 0.27 + 0.016, 0x9a9c92); }
      const hub = new THREE.CylinderGeometry(r * 0.15, r * 0.18, 0.08, 10); hub.rotateZ(-s * Math.PI / 2); vb.add(hub, mtx(s * (w / 2 + 0.06), 0, 0), hubC);
      vb.box(s * (w / 2 + 0.09) - 0.015, -0.02, -0.05, s * (w / 2 + 0.09) + 0.015, 0.02, 0.05, 0x55584e);   // 공기압 밸브 뭉치
    }
    return { wheel: vb.build(), rim: rim !== vb ? rim.build() : null };
  }

  // ---------- 본체 ----------
  //  o: { p 주 도장 · p2 아래 차체 · pat(x,y,z) 무늬(→색) · cell 무늬 칸 크기 · mat 차체 재질 키('coat'|'metal'|'gloss'|'chrome') · mark 흰 표 색(null 이면 없음)
  //       metal 총·쇠붙이 색 · dark 그릴·고무 · tools false 면 공구·연료통 없음 · rimC·tireC 바퀴 · rimMat 휠 재질('chrome' 이면 따로) · seam 용접선 밝기 배율 · lampC 전조등 색 }
  function build(o = {}) {
    const P = o.p || 0x4d5636, P2 = o.p2 || shade(P, 0.86), DK = o.dark || 0x1c1e19, MT = o.metal || 0x2c2e2a, dirt = o.dirt != null ? o.dirt : (o.pat ? 0 : 1), cell = o.cell || (dirt ? 0.34 : 0);
    const pc0 = o.pat || ((x, y) => (y < 1.08 ? P2 : P)), pc = dirt ? (x, y, z) => grime(pc0(x, y, z), x, y, z, dirt) : pc0;
    const hv = new VB(), matte = new VB(), glass = new VB(), lamp = new VB(), tail = new VB(), glow = new VB(), metal = new VB();
    const out = { matte, glass, lamp, tail, glow, metal }; out[o.mat || 'coat'] = hv; if (o.mat === 'metal') out.metal = hv;
    const gm = o.mat === 'metal' ? hv : metal;
    const pb = (cx, cy, cz, sx, sy, sz, rx = 0, ry = 0, rz = 0, k = 1) => hv.add(new THREE.BoxGeometry(sx, sy, sz), mtx(cx, cy, cz, rx, ry, rz), shade(pc(cx, cy, cz), k));
    const bx = (vb, cx, cy, cz, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) => vb.add(new THREE.BoxGeometry(sx, sy, sz), mtx(cx, cy, cz, rx, ry, rz), col);
    const cyl = (vb, r0, r1, h, seg, m, col) => vb.add(new THREE.CylinderGeometry(r1, r0, h, seg), m, col);
    const seamK = o.seam || 0.8, sc = (x, y, z) => shade(pc(x, y, z), seamK);
    // ----- 차체 로프트 -----
    const ZS = stations(), secs = ZS.map((z) => secPts(z).map(([x, y]) => new V3(x, y, z)));
    const mir = (p) => new V3(-p.x, p.y, p.z);
    for (let i = 0; i < ZS.length - 1; i++) {
      const s0 = secs[i], s1 = secs[i + 1];
      for (let j = 0; j < 6; j++) { quad(hv, s0[j], s0[j + 1], s1[j + 1], s1[j], pc, cell); quad(hv, mir(s0[j]), mir(s1[j]), mir(s1[j + 1]), mir(s0[j + 1]), pc, cell); }
    }
    { // 앞·뒤 막음판
      const F = secs[secs.length - 1], R = secs[0], cF = new V3(0, (F[0].y + F[6].y) / 2, F[0].z), cR = new V3(0, (R[0].y + R[6].y) / 2, R[0].z);
      fan(hv, cF, [...F, ...F.slice(1, 6).reverse().map(mir)], pc, cell);
      fan(hv, cR, [...R.map(mir), ...R.slice(1, 6).reverse()], pc, cell);
    }
    // ----- 용접선: 지붕 가장자리 · 스폰슨 위·아래 모서리(아치를 따라 펜더 테) · 판 이음 -----
    const seam = (pts, r = 0.013) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.01) continue; tube(hv, a, b, r, sc((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), 4); } };
    const along = (j, dx = 0, dy = 0) => { const pts = []; let last = null; for (let i = 0; i < ZS.length; i++) { const p = secs[i][j]; const q = [p.x + dx, p.y + dy, p.z]; if (last && i < ZS.length - 1) { const nx = secs[i + 1][j], d0 = [q[0] - last[0], q[1] - last[1], q[2] - last[2]], d1 = [nx.x + dx - q[0], nx.y + dy - q[1], nx.z - q[2]], l0 = Math.hypot(...d0), l1 = Math.hypot(...d1); if (l0 > 0 && l1 > 0 && (d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2]) / l0 / l1 > 0.9995) continue; } pts.push(q); last = q; } return pts; };
    for (const s of [1, -1]) for (const j of [3, 4, 5]) seam(along(j).map(([x, y, z]) => [s * x, y, z]), j === 3 ? 0.022 : 0.013);
    for (const z of [2.9, 1.85, 1.5, -1.15, -1.35, -2.55]) { const s = S(z); seam([[-s.xt, s.yt, z], [s.xt, s.yt, z]]); }
    // ----- 실내 (안쪽을 향한 어두운 상자): 관측창 너머로 반대편이 뚫려 보이지 않게 · 아치 속으로 나오지 않게 위·아래 둘 -----
    matte.add(inward(new THREE.BoxGeometry(1.8, 0.61, 2.57)), mtx(0, 1.625, 0.165), 0x121310);
    matte.add(inward(new THREE.BoxGeometry(1.1, 0.82, 2.57)), mtx(0, 0.91, 0.165), 0x121310);
    // ----- 앞 관측창 판: 관측창 둘 + 위로 열린 장갑 덮개 · 리벳 -----
    const cabT = [-0.574, 0.819], cabN = [0.819, 0.574], cabRx = -0.611;   // 판 위쪽 방향(z,y) · 바깥 법선(z,y)
    const cab = (u, d = 0) => [1.85 + cabT[0] * u * 0.61 + cabN[0] * d, 1.47 + cabT[1] * u * 0.61 + cabN[1] * d];
    for (const s of [1, -1]) {
      const x = s * 0.45, [zc, yc] = cab(0.46, 0.012);
      bx(matte, x, yc, zc, 0.6, 0.27, 0.03, DK, cabRx);
      bx(glass, x, ...cab(0.46, 0.03).reverse(), 0.5, 0.17, 0.02, 0, cabRx);
      for (const [du, h] of [[0.27, 0.05], [0.66, 0.05]]) { const [z1, y1] = cab(du, 0.035); pb(x, y1, z1, 0.66, h, 0.07, cabRx); }
      for (const dx of [-0.31, 0.31]) { const [z1, y1] = cab(0.46, 0.035); pb(x + dx, y1, z1, 0.05, 0.26, 0.07, cabRx); }
      // 덮개: 위 가장자리 경첩(u 0.72)에서 앞·위로 32° 들림
      const [hz, hy] = cab(0.72, 0.05), dz = 0.85, dy = 0.53;
      pb(x, hy + dy * 0.17, hz + dz * 0.17, 0.66, 0.34, 0.035, Math.atan2(dz, dy), 0, 0, 1.05);
      bx(matte, x, hy + dy * 0.34 - 0.01, hz + dz * 0.34, 0.66, 0.02, 0.02, DK, Math.atan2(dz, dy));
      for (const dx of [-0.24, 0.24]) { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.12, 8); g.rotateZ(Math.PI / 2); matte.add(g, mtx(x + dx, hy, hz), MT); }
      tube(matte, [x + s * 0.28, hy + dy * 0.3, hz + dz * 0.3], [x + s * 0.3, ...cab(0.3, 0.05).reverse()], 0.01, MT, 4);   // 받침대
    }
    for (let i = -7; i <= 7; i++) for (const u of [0.05, 0.95]) { const [z1, y1] = cab(u, 0.012); bx(hv, i * 0.125, y1, z1, 0.035, 0.035, 0.03, shade(pc(i * 0.125, y1, z1), 1.18), cabRx); }
    // 흰 갈매기 표(Λ) — 관측창 사이
    const MK = o.mark === undefined ? 0xd8d5c6 : o.mark;
    if (MK !== null) { const [z1, y1] = cab(0.46, 0.02); for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.03, 0.2, 0.01); g.rotateZ(s * 0.45); g.translate(s * 0.045, 0, 0); g.applyMatrix4(mtx(0, y1, z1, cabRx)); hv.add(g, null, MK); } }
    // ----- 옆 관측창(운전석·차장석 옆) -----
    for (const s of [1, -1]) {
      const z = 1.12, y = 1.7, { x, t } = onSide(z, y);
      bx(hv, s * (x + 0.02), y, z, 0.06, 0.18, 0.32, shade(pc(s * x, y, z), 1.05), 0, 0, s * t);
      bx(matte, s * (x + 0.052), y, z, 0.01, 0.12, 0.25, DK, 0, 0, s * t);
      bx(glass, s * (x + 0.056), y, z, 0.01, 0.08, 0.2, 0, 0, 0, s * t);
      bx(hv, s * (x + 0.07), y + 0.11, z, 0.12, 0.025, 0.36, shade(pc(s * x, y, z), 1.12), 0, 0, s * t - s * 0.5);   // 빗물 차양
    }
    // ----- 지붕 해치 둘(운전석·차장석) + 잠망경 -----
    for (const s of [1, -1]) {
      const x = s * 0.45, z = 0.95, y = 1.97;
      cyl(matte, 0.34, 0.34, 0.02, 8, mtx(x, y + 0.01, z, 0, Math.PI / 8, 0), DK);
      frustum(hv, x, y + 0.02, z, 0.31, 0.29, 0.05, 8, Math.PI / 8, pc, cell);
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; bx(hv, x + Math.sin(a) * 0.25, y + 0.075, z + Math.cos(a) * 0.25, 0.03, 0.02, 0.03, shade(pc(x, y, z), 1.2)); }
      for (const dx of [-0.13, 0.13]) { const g = new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8); g.rotateZ(Math.PI / 2); matte.add(g, mtx(x + dx, y + 0.04, z + 0.31), MT); }
      tube(matte, [x - 0.08, y + 0.07, z - 0.14], [x - 0.08, y + 0.12, z - 0.08], 0.012, MT, 4); tube(matte, [x - 0.08, y + 0.12, z - 0.08], [x + 0.08, y + 0.12, z - 0.08], 0.012, MT, 4); tube(matte, [x + 0.08, y + 0.12, z - 0.08], [x + 0.08, y + 0.07, z - 0.14], 0.012, MT, 4);
      pb(x - s * 0.02, y + 0.11, z + 0.17, 0.16, 0.08, 0.09); bx(glass, x - s * 0.02, y + 0.11, z + 0.217, 0.13, 0.05, 0.005, 0);
    }
    // ----- 포탑: 팔각 각뿔대 · 포방패 · 중기관총(냉각 구멍 덮개·소염기) · 공축 기관총 · 조준경 · 해치 · 연막탄 발사관 -----
    const TZ = -0.32, TY = 1.97;
    cyl(matte, 0.66, 0.66, 0.05, 16, mtx(0, TY + 0.02, TZ), 0x262920);
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; bx(matte, Math.sin(a) * 0.63, TY + 0.05, TZ + Math.cos(a) * 0.63, 0.03, 0.02, 0.03, 0x4a4d44); }
    frustum(hv, 0, TY + 0.04, TZ, 0.6, 0.46, 0.31, 8, Math.PI / 8, pc, cell);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, b = (i + 1.5) / 8 * Math.PI * 2; seam([[Math.sin(a) * 0.6, TY + 0.045, TZ + Math.cos(a) * 0.6], [Math.sin(a) * 0.46, TY + 0.35, TZ + Math.cos(a) * 0.46]], 0.01); seam([[Math.sin(a) * 0.46, TY + 0.352, TZ + Math.cos(a) * 0.46], [Math.sin(b) * 0.46, TY + 0.352, TZ + Math.cos(b) * 0.46]], 0.01); }
    pb(0, TY + 0.19, TZ + 0.53, 0.36, 0.24, 0.16, 0.18, 0, 0, 1.04);   // 포방패
    for (const s of [1, -1]) pb(s * 0.2, TY + 0.19, TZ + 0.56, 0.05, 0.2, 0.1, 0.18, 0, 0, 1.1);
    const GY = TY + 0.19, GZ = TZ + 0.6;
    if (o.gun !== false) {   // 스킨이 다른 무장을 달면 끔 (포방패는 남김)
    tube(gm, [0.03, GY, GZ], [0.03, GY, GZ + 0.55], 0.052, MT, 10);
    for (let i = 0; i < 4; i++) { const z = GZ + 0.1 + i * 0.11; const g = new THREE.CylinderGeometry(0.056, 0.056, 0.03, 10); g.rotateX(Math.PI / 2); matte.add(g, mtx(0.03, GY, z), 0x161714); }
    tube(gm, [0.03, GY, GZ + 0.55], [0.03, GY, GZ + 1.32], 0.026, MT, 8);
    { const g = new THREE.CylinderGeometry(0.044, 0.04, 0.16, 8); g.rotateX(Math.PI / 2); gm.add(g, mtx(0.03, GY, GZ + 1.36), shade(MT, 0.85)); for (const s of [1, -1]) bx(matte, 0.03 + s * 0.03, GY, GZ + 1.37, 0.02, 0.05, 0.09, 0x0c0c0b); }
    tube(gm, [-0.12, GY - 0.02, GZ - 0.02], [-0.12, GY - 0.02, GZ + 0.46], 0.017, MT, 6); }
    pb(0.2, TY + 0.4, TZ + 0.12, 0.11, 0.09, 0.16, 0, 0, 0, 1.06); bx(glass, 0.2, TY + 0.405, TZ + 0.202, 0.08, 0.05, 0.005, 0);
    frustum(hv, -0.05, TY + 0.35, TZ - 0.14, 0.25, 0.24, 0.035, 12, 0, pc, cell);
    { const g = new THREE.CylinderGeometry(0.025, 0.025, 0.14, 8); g.rotateZ(Math.PI / 2); matte.add(g, mtx(-0.05, TY + 0.38, TZ - 0.4), MT); }
    tube(matte, [-0.12, TY + 0.39, TZ - 0.05], [0.02, TY + 0.39, TZ - 0.05], 0.011, MT, 4);
    for (const s of [1, -1]) for (let i = 0; i < 3; i++) {   // 연막탄 발사관 셋 (포탑 앞 옆면 · 앞·위로)
      const a = s * (Math.PI * 0.3 + i * 0.14), r = 0.5, x = Math.sin(a) * r, z = TZ + Math.cos(a) * r, y = TY + 0.17 + (i % 2) * 0.07, e = [x + Math.sin(a) * 0.14, y + 0.09, z + Math.cos(a) * 0.14 + 0.05];
      tube(matte, [x, y, z], e, 0.036, shade(P, 0.7), 8); tube(matte, e, [e[0] + Math.sin(a) * 0.004, e[1] + 0.003, e[2] + 0.006], 0.028, 0x0e0f0c, 8);
    }
    for (const s of [1, -1]) { bx(glass, s * Math.sin(Math.PI * 0.25) * 0.475, TY + 0.25, TZ + Math.cos(Math.PI * 0.25) * 0.475, 0.1, 0.05, 0.02, 0, 0, s * Math.PI * 0.25, 0); }
    // ----- 위 경사판: 접힌 파도막이 판(갈비 셋 · 경첩) · 전조등 + 보호 철망 · 표시등 -----
    const gY = (z) => YT(z), gRx = 0.405, gN = [0.919, 0.394];   // 경사판 법선 (y, z)
    { const z = 2.54, y = gY(z); pb(0, y + gN[0] * 0.03, z + gN[1] * 0.03, 1.24, 0.035, 0.54, gRx);
      for (const x of [-0.42, 0, 0.42]) pb(x, y + gN[0] * 0.065, z + gN[1] * 0.065, 0.05, 0.035, 0.5, gRx, 0, 0, 1.12);
      for (const x of [-0.5, 0.5]) { const g = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8); g.rotateZ(Math.PI / 2); matte.add(g, mtx(x, gY(2.84) + 0.035, 2.84), MT); }
      tube(matte, [-0.3, gY(2.32) + 0.08, 2.33], [0.3, gY(2.32) + 0.08, 2.33], 0.014, MT, 5); }
    for (const s of [1, -1]) {
      const x = s * 0.79, z = 2.56, y = gY(z);
      bx(matte, x, y + 0.05, z, 0.12, 0.1, 0.12, DK, gRx);
      const hl = new THREE.CylinderGeometry(0.085, 0.09, 0.15, 12); hl.rotateX(Math.PI / 2); matte.add(hl, mtx(x, y + 0.15, z + 0.02), 0x2a2c26);
      const ln = new THREE.CylinderGeometry(0.072, 0.072, 0.01, 12); ln.rotateX(Math.PI / 2); (o.lampC ? glow : lamp).add(ln, mtx(x, y + 0.15, z + 0.096), o.lampC || 0xfff1cc);
      const gz = z + 0.14;   // 보호 철망
      for (const dx of [-0.1, 0.1]) { tube(matte, [x + dx, y + 0.02, z - 0.06], [x + dx, y + 0.27, gz], 0.009, MT, 4); }
      tube(matte, [x - 0.1, y + 0.27, gz], [x + 0.1, y + 0.27, gz], 0.009, MT, 4);
      for (const dy of [0.11, 0.19]) tube(matte, [x - 0.1, y + dy, gz - 0.01], [x + 0.1, y + dy, gz - 0.01], 0.006, MT, 4);
      tube(matte, [x, y + 0.27, gz], [x, y + 0.05, gz - 0.02], 0.006, MT, 4);
      bx(glow, s * 1.02, gY(2.36) + 0.035, 2.36, 0.07, 0.045, 0.05, o.amber || 0xffa020, gRx);
      // 견인 고리(앞)
      const hk = new THREE.TorusGeometry(0.06, 0.018, 5, 10, Math.PI); hk.rotateZ(-Math.PI / 2); matte.add(hk, mtx(s * 0.48, 0.95, 2.93), MT);
      bx(matte, s * 0.48, 0.95, 2.905, 0.12, 0.12, 0.02, DK);
    }
    // ----- 들어 올림 고리 넷 (공중 투하 줄 · 08_flaredrop.js) -----
    for (const [x, y, z] of [[0.8, 1.97, 1.3], [-0.8, 1.97, 1.3], [0.8, 1.77, -2.2], [-0.8, 1.77, -2.2]]) { const g = new THREE.TorusGeometry(0.045, 0.012, 4, 10); matte.add(g, mtx(x, y + 0.04, z, 0, Math.PI / 2, 0), MT); }
    // ----- 기관실: 그릴 둘(덧살) · 배기 머플러(오른쪽) · 연료통 둘(왼쪽) · 안테나 -----
    for (const s of [1, -1]) {
      const x = s * 0.42, z0 = -1.5, z1 = -2.28, y = 1.785;
      bx(matte, x, y + 0.005, (z0 + z1) / 2, 0.6, 0.02, z0 - z1, DK);
      for (let i = 0; i < 8; i++) { const z = z0 - 0.06 - i * 0.095; pb(x, y + 0.03, z, 0.58, 0.02, 0.05, 0.6); }
      for (const dx of [-0.31, 0.31]) pb(x + dx, y + 0.03, (z0 + z1) / 2, 0.03, 0.05, z0 - z1 + 0.04, 0, 0, 0, 1.08);
    }
    if (o.tools !== false) {
      // 머플러: 오른쪽 뒤 구석에 가로로 (열 차폐 띠) + 아래로 꺾인 배기구
      const my = 1.92, mz = -2.44; tube(matte, [-0.22, my, mz], [-0.86, my, mz], 0.085, 0x2d2b27, 10);
      for (let i = 0; i < 5; i++) tube(matte, [-0.27 - i * 0.13, my, mz], [-0.3 - i * 0.13, my, mz], 0.092, 0x3c3a34, 10);
      tube(matte, [-0.86, my, mz], [-0.94, my - 0.05, mz - 0.1], 0.04, 0x232120, 6); tube(matte, [-0.94, my - 0.05, mz - 0.1], [-0.95, my - 0.3, mz - 0.26], 0.04, 0x232120, 6);
      for (const x of [-0.35, -0.75]) bx(matte, x, 1.83, mz, 0.04, 0.1, 0.05, MT);
      // 연료통 둘: 왼쪽 뒤 구석 (손잡이 · X 자 돋을새김) + 받침
      const JC = o.jerry || 0x3a4628;
      for (const x of [0.4, 0.74]) {
        bx(matte, x, 1.79 + 0.23, -2.42, 0.32, 0.46, 0.16, JC);
        for (const s of [1, -1]) { const g = new THREE.BoxGeometry(0.02, 0.5, 0.012); g.rotateZ(s * 0.6); matte.add(g, mtx(x, 2.02, -2.42 + 0.085), shade(JC, 1.15)); }
        bx(matte, x - 0.08, 2.27, -2.42, 0.04, 0.03, 0.08, shade(JC, 0.9)); bx(matte, x + 0.08, 2.27, -2.42, 0.04, 0.03, 0.08, shade(JC, 0.9)); bx(matte, x, 2.29, -2.42, 0.2, 0.025, 0.06, shade(JC, 0.9));
        bx(matte, x + 0.12, 2.27, -2.42, 0.05, 0.05, 0.05, 0x8a7a3a);
      }
      tube(matte, [0.22, 1.82, -2.52], [0.92, 1.82, -2.52], 0.012, MT, 4); tube(matte, [0.22, 2.1, -2.52], [0.92, 2.1, -2.52], 0.012, MT, 4);
    }
    // 안테나 (오른쪽 앞 기관실 모서리, 살짝 뒤로 휨)
    { const bxp = [-0.72, 1.8, -1.42]; cyl(matte, 0.05, 0.035, 0.1, 8, mtx(bxp[0], bxp[1] + 0.05, bxp[2]), 0x2a2c26); tube(matte, [bxp[0], 1.9, bxp[2]], [bxp[0], 3.2, bxp[2] - 0.08], 0.008, 0x1a1a1a, 4, 0.006); tube(matte, [bxp[0], 3.2, bxp[2] - 0.08], [bxp[0], 4.15, bxp[2] - 0.3], 0.006, 0x1a1a1a, 4, 0.004); }
    // ----- 옆: 사격구 마개 · 공구(왼쪽: 삽·쇠지레) · 옆문(오른쪽) · 수납함(오른쪽) · 흰 표 -----
    const port = (s, z, y) => { const { x, t } = onSide(z, y), g = new THREE.CylinderGeometry(0.075, 0.08, 0.035, 10); g.rotateZ(Math.PI / 2); hv.add(g, mtx(s * (x + 0.015), y, z, 0, 0, s * t), shade(pc(s * x, y, z), 1.08)); const k = new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8); k.rotateZ(Math.PI / 2); matte.add(k, mtx(s * (x + 0.04), y, z, 0, 0, s * t), MT); bx(matte, s * (x + 0.02), y + 0.09, z, 0.03, 0.05, 0.04, MT, 0, 0, s * t); };
    port(1, 0.3, 1.62); port(1, -0.95, 1.62); port(-1, -0.95, 1.62);
    if (o.tools !== false) {
      const WD = o.wood || 0x6a4a2b, ST = 0x5c5f58;
      { const y = 1.45, { x, t } = onSide(0, y), X = x + 0.04; tube(matte, [X, y, 0.55], [X, y, -0.25], 0.018, WD, 6); bx(matte, X, y, -0.38, 0.02, 0.17, 0.24, ST, 0, 0, t); bx(matte, X, y, 0.6, 0.02, 0.07, 0.1, WD, 0, 0, t);
        for (const z of [0.3, -0.1]) bx(matte, X - 0.005, y, z, 0.03, 0.06, 0.04, MT, 0, 0, t); }
      { const y = 1.84, { x, t } = onSide(0, y), X = x + 0.03; tube(matte, [X, y, 0.62], [X, y, -0.62], 0.016, ST, 6); tube(matte, [X, y, 0.62], [X + 0.02, y - 0.06, 0.7], 0.016, ST, 6);
        for (const z of [0.4, -0.4]) bx(matte, X - 0.005, y, z, 0.03, 0.05, 0.04, MT, 0, 0, t); }
    }
    { // 오른쪽 옆문: 판보다 살짝 도드라진 문(경첩 둘 · 손잡이 · 가운데 사격구)
      const z0 = -0.48, z1 = 0.28, y0 = 1.4, y1 = 1.86, ym = (y0 + y1) / 2, { x, t } = onSide((z0 + z1) / 2, ym);
      pb(-(x + 0.012), ym, (z0 + z1) / 2, 0.03, (y1 - y0) / Math.cos(t), z1 - z0, 0, 0, -t, 1.06);
      for (const y of [y0 + 0.08, y1 - 0.08]) { const xx = onSide(z1, y).x; const g = new THREE.CylinderGeometry(0.025, 0.025, 0.1, 8); matte.add(g, mtx(-(xx + 0.035), y, z1 + 0.02, 0, 0, -t), MT); }
      { const xx = onSide(z0, ym).x; tube(matte, [-(xx + 0.04), ym - 0.05, z0 + 0.07], [-(xx + 0.04), ym + 0.05, z0 + 0.07], 0.012, MT, 4); }
      port(-1, (z0 + z1) / 2, ym + 0.02);
      for (const [y, z] of [[y0 + 0.04, z0 + 0.04], [y0 + 0.04, z1 - 0.04], [y1 - 0.04, z0 + 0.04], [y1 - 0.04, z1 - 0.04]]) { const xx = onSide(z, y).x; bx(hv, -(xx + 0.03), y, z, 0.02, 0.03, 0.03, shade(pc(-xx, y, z), 1.2), 0, 0, -t); }
    }
    if (o.tools !== false) { const y = 1.58, z = -1.72, { x, t } = onSide(z, y); pb(-(x + 0.1), y, z, 0.2, 0.3, 0.62, 0, 0, -t, 0.95); pb(-(x + 0.21), y + 0.12, z, 0.02, 0.04, 0.64, 0, 0, -t, 1.1); for (const zz of [z - 0.2, z + 0.2]) bx(matte, -(x + 0.205), y - 0.02, zz, 0.015, 0.2, 0.04, MT, 0, 0, -t); }
    // 옆 흰 갈매기 표: 왼쪽은 삽과 쇠지레 사이, 오른쪽은 옆문 앞
    if (MK !== null) for (const [s, z] of [[1, -0.25], [-1, 0.62]]) { const y = 1.64, { x, t } = onSide(z, y); for (const q of [1, -1]) { const g = new THREE.BoxGeometry(0.012, 0.2, 0.035); g.rotateX(q * 0.45); g.translate(0, 0, -q * 0.045); g.applyMatrix4(mtx(s * (x + 0.008), y, z, 0, 0, s * t)); hv.add(g, null, MK); } }
    // ----- 바퀴 우물: 짧은 축 · 완충기 -----
    for (const s of [1, -1]) for (const za of AX) {
      const g = new THREE.CylinderGeometry(0.075, 0.075, 0.3, 8); g.rotateZ(Math.PI / 2); matte.add(g, mtx(s * 0.72, WR, za), 0x202219);
      const sx = s * (za > 0 ? 0.67 : 0.78); tube(matte, [sx, 0.5, za + 0.28], [sx, 1.18, za - 0.04], 0.035, 0x2a2c24, 6); tube(matte, [sx, 0.5, za + 0.28], [sx, 0.78, za + 0.16], 0.05, 0x3a3d33, 6);
    }
    // ----- 뒤: 미등 · 견인 고리 · 견인 걸쇠 · 물 분사구(덮개) · 흰 표 -----
    for (const s of [1, -1]) {
      bx(matte, s * 0.82, 1.17, -2.905, 0.2, 0.12, 0.03, DK); bx(tail, s * 0.85, 1.17, -2.922, 0.1, 0.07, 0.01, 0); bx(lamp, s * 0.75, 1.17, -2.922, 0.05, 0.07, 0.01, 0, 0, 0, 0);
      const hk = new THREE.TorusGeometry(0.06, 0.018, 5, 10, Math.PI); hk.rotateZ(-Math.PI / 2); hk.rotateY(Math.PI); matte.add(hk, mtx(s * 0.5, 0.98, -2.93), MT);
    }
    { const g = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8); g.rotateX(Math.PI / 2); matte.add(g, mtx(0, 0.93, -2.97), MT); bx(matte, 0, 0.93, -2.92, 0.16, 0.1, 0.04, DK); }
    { const r = new THREE.TorusGeometry(0.13, 0.02, 5, 16); matte.add(r, mtx(0, 1.12, -2.915), MT); const d = new THREE.CircleGeometry(0.12, 16); d.rotateY(Math.PI); matte.add(d, mtx(0, 1.12, -2.912), 0x0b0b0a); pb(0, 1.12 + 0.06, -2.95, 0.26, 0.2, 0.02, -0.35, 0, 0, 1.05); }
    // ----- 장식 끼우기 (스킨) -----
    const B = Object.assign(out, { wheels: [[WX, WR, AX[0], 1], [-WX, WR, AX[0], 1], [WX, WR, AX[1], 0], [-WX, WR, AX[1], 0]], wr: WR });
    const W = wheel({ tireC: o.tireC, rimC: o.rimC, hubC: o.hubC, rimVB: o.rimMat ? new VB() : null, dirt }); B.wheel = W.wheel; if (W.rim) B.rim = W.rim;
    if (o.extra) o.extra(B, { hv, pc, pb, bx, cyl, seam, onSide, S, cab, cabRx, gY, gRx, gN, TZ, TY, GY, GZ, along, secs, ZS });
    return B;
  }
  return { build, wheel, lin, shade, mix, S, onSide, surfX, YT, stations, quad, fan, frustum, inward, AX, WR, WX };
})();
VehModels.addType('brdm', () => BrdmKit.build());
