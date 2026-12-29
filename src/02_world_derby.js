// ============================================================
// 02_world_derby.js — v44 차량 난투 경기장 3곳 (8 대 8 · 넓힘 · 실제 같은 모습): 크래시 볼 · 용암 채석장 · 빙판 호수
//  buildArenaLayout(02_world_arena.js) 이 도구 묶음(H)을 넘겨 부르면 { bowl, quarry, icelake, finish } 를 돌려줌 — 반쪽(F, side)씩 두 번 짓는 틀은 그대로
//  가볍게: 구조물은 모두 정적 묶음(getBatch) · 관중 · 광고판 · 철망 · 먼 산은 저마다 메시 하나 · 바닥은 지형 메시 그대로 + 텍스처 두 장(경기장 전체 그림 · 잔무늬)
//   → 바퀴 자국 · 얼룩 · 금 · 눈 더미를 바닥 그림에 칠하므로 그리기 횟수가 늘지 않음
//  A.hazards 위험 지대(움푹 판 땅 — 용암 · 물 면은 10_dm_modes.js hazardInit) · A.jpads 발사대 자리 · A.dpicks 렌치 · A.dpads 부스트 · A.gift 관중석 · A.tick(t) 관중 들썩임 · A.score(s) 전광판
// ============================================================
function derbyLayouts(H) {
  const { w, M, A, G0, T, rect, poi, cyl, prop, dpick, dpad, dshell } = H;
  const R = A.half, EX = M.ext || 0, FL = A.floor = { kind: M.layout, R, draw: [] }, crowd = [], boards = [], fence = [];
  A.hazards = []; A.jpads = []; A.tex = [];
  const rng = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };
  const NC = { noCollide: true }, INV = { invisible: true };
  const paint = (side, fn) => FL.draw.push([side, fn]);   // 바닥 그림 (단위 m · 반쪽 좌표 그대로)
  const jpad = (F, x, z) => A.jpads.push(F.pt(x, z));
  // ---------- 모양 도구 ----------
  // 옆모습(점들 [앞뒤, 높이])을 폭 wd 로 밀어낸 입체 — 차체 · 짐칸 · 배
  const ext = (pts, wd) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); return new THREE.ExtrudeGeometry(s, { depth: wd, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -wd / 2); };
  // 두 점 사이 각재 (트러스 · 붐 · 전선)
  const beam = (F, a, b, t, col, t2) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, g = new THREE.BoxGeometry(t, t2 || t, L);
    g.rotateX(-Math.asin(dy / L)); g.rotateY(Math.atan2(dx, dz)); F.geo(g, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, col);
  };
  // 울퉁불퉁한 바위 · 눈덩이 (같은 자리 점은 같이 움직여 틈이 없음)
  const lump = (r, sx, sy, sz, det, k = 0.3) => {
    const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position, m = new Map();
    for (let i = 0; i < p.count; i++) { const key = Math.round(p.getX(i) * 50) + ',' + Math.round(p.getY(i) * 50) + ',' + Math.round(p.getZ(i) * 50); if (!m.has(key)) m.set(key, 1 - k / 2 + r() * k); const q = m.get(key); p.setXYZ(i, p.getX(i) * q * sx, p.getY(i) * q * sy, p.getZ(i) * q * sz); }
    return g;
  };
  const wallBox = (F, x0, z0, x1, z1, h) => { F.box(x0, -0.3, z0, x1, h, z1, 0, INV); rect(F, x0, z0, x1, z1); };
  // 위험 지대: 땅을 움푹 팜 (가장자리는 비스듬히 — 밀려 들어감) + 지도 이름
  const hazard = (F, kind, x, z, r, name) => {
    const p = F.pt(x, z); A.hazards.push({ kind, x: p[0], z: p[1], r }); if (!A.hazard) A.hazard = A.hazards[0];
    const dep = kind === 'hole' ? 2.6 : 0.75, edge = kind === 'hole' ? 2.6 : 2.2;
    for (let j = 0; j < HF_N; j++) for (let i = 0; i < HF_N; i++) { const X = -HALF + i * HF_RES, Z = -HALF + j * HF_RES, d = Math.hypot(X - p[0], Z - p[1]); if (d < r + 1) w.hf[j * HF_N + i] -= dep * (1 - smoothstep01(clamp((d - (r - edge)) / (edge + 0.6), 0, 1))); }
    if (name) poi(F, name, x, z, r);
  };
  // 담 밖 땅 높이 (m: 담에서 떨어진 거리)
  const outside = (fn) => { for (let j = 0; j < HF_N; j++) for (let i = 0; i < HF_N; i++) { const x = -HALF + i * HF_RES, z = -HALF + j * HF_RES, m = Math.max(Math.abs(x), Math.abs(z)) - R; if (m > 2) { const q = fn(x, z, m); w.hf[j * HF_N + i] = G0 + q; } } };
  // 광고판 · 표지판: 그림 한 장(8칸)을 나눠 씀 — dir: 보는 쪽(0 = +z)
  const board = (F, x, y, z, wd, h, dir, cell, tilt = 0) => { const p = F.pt(x, z); boards.push([p[0], G0 + y, p[1], wd / 2, h / 2, dir + (F.rot === 2 ? Math.PI : 0), cell, tilt]); };
  // 관중 한 줄: 2m 토막마다 따로 들썩임
  const seats = (F, x0, z0, x1, z1, y, dir) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = F.pt(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); crowd.push([p[0], G0 + y, p[1], L / n / 2, dir + (F.rot === 2 ? Math.PI : 0)]); } };
  // ---------- 관중석 한 채: 담 밖 · 계단 · 관중 · 지붕 트러스 — ax 's'(남쪽 줄) · 'w'(서쪽 줄) ----------
  const tribune = (F, ax, c, len, rows, o = {}) => {
    const z0 = R + 2.6, y0 = o.y0 || 2.4, dep = 1.05, up = 0.55, P = (u, v) => (ax === 's' ? [c + u, z0 + v] : [-(z0 + v), c + u]), dir = ax === 's' ? Math.PI : Math.PI / 2;
    const bx = (u0, v0, y00, u1, v1, y1, col, q) => { const a = P(u0, v0), b = P(u1, v1); F.box(Math.min(a[0], b[0]), y00, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1]), col, Object.assign({}, q || {}, NC)); };
    const C1 = o.c1 || 0x8a8880, C2 = o.c2 || 0x77756e, h = len / 2, D = rows * dep, top = y0 + rows * up;
    bx(-h, -0.5, -0.5, h, 0, y0 - 0.1, o.front || 0x4d5258, T(o.fpat || 'concrete'));
    for (let k = 0; k < rows; k++) { bx(-h, k * dep, -0.5, h, (k + 1) * dep, y0 + k * up, k % 2 ? C1 : C2); if (!o.empty) { for (let s = 0; s < (o.sec || 4); s++) { const a = -h + len * s / (o.sec || 4) + 0.7, b = -h + len * (s + 1) / (o.sec || 4) - 0.7, p = P(a, k * dep + 0.62), q = P(b, k * dep + 0.62); seats(F, p[0], p[1], q[0], q[1], y0 + k * up, dir); } } }
    for (let s = 0; s <= (o.sec || 4); s++) { const u = clamp(-h + len * s / (o.sec || 4), -h + 0.6, h - 0.6); for (let k = 0; k < rows; k++) bx(u - 0.55, k * dep - 0.02, y0 + k * up - 0.3, u + 0.55, (k + 0.5) * dep, y0 + k * up + 0.27, 0xa9a69c); }   // 통로 계단
    bx(-h, D, -0.5, h, D + 0.3, top + 1.2, 0x565b61, T('metal'));
    for (const v of [-0.42]) { bx(-h, v - 0.04, y0 + 0.75, h, v + 0.04, y0 + 0.83, 0xc9ced2); for (let u = -h; u <= h; u += 3) bx(u - 0.03, v - 0.03, y0 - 0.1, u + 0.03, v + 0.03, y0 + 0.8, 0xc9ced2); }
    if (o.roof) {   // 지붕: 뒤 기둥 · 트러스 · 앞으로 뻗은 지붕판
      const RY = top + 5.2, n = Math.max(2, Math.round(len / 14)), pt = (u, v, y) => { const p = P(u, v); return [p[0], y, p[1]]; };
      bx(-h - 1, -0.6, RY, h + 1, D + 1.4, RY + 0.22, o.roof, T('metal')); bx(-h - 1, -0.85, RY - 0.75, h + 1, -0.6, RY + 0.35, o.fascia || 0xb8352c);
      for (let i = 0; i <= n; i++) { const u = -h + len * i / n; beam(F, pt(u, D + 0.9, -0.5), pt(u, D + 0.9, RY), 0.42, 0x565c62); beam(F, pt(u, D + 0.9, RY - 3), pt(u, 0.2, RY - 0.3), 0.2, 0x6a7076); beam(F, pt(u, D + 0.9, RY - 0.4), pt(u, -0.4, RY - 0.4), 0.22, 0x6a7076); for (let k = 0; k < 4; k++) { const a = D + 0.9 - (D + 0.9) * k / 4, b = D + 0.9 - (D + 0.9) * (k + 0.5) / 4; beam(F, pt(u, a, RY - 0.4), pt(u, b, RY - 3 + 2.7 * (k + 0.5) / 4), 0.1, 0x7d848a); } }
      for (let u = -h + 3; u < h; u += 7) bx(u - 0.5, -0.5, RY - 0.4, u + 0.5, 0.1, RY - 0.1, 0xfff6d8);   // 지붕 밑 조명
    }
    const g = P(0, D * 0.6); if (o.gift) { const p = F.pt(g[0], g[1]); (A.gift || (A.gift = [])).push({ x: p[0], z: p[1], w: ax === 's' ? h * 0.8 : 6, side: 0 }); }
  };
  // 조명탑: 네 다리 격자 철탑 + 조명판
  const tower = (F, x, z, h, face) => {
    const S = 0x6b7278, leg = (sx, sz, y) => { const k = 1.5 - y / h * 0.9; return [x + sx * k, y, z + sz * k]; }, n = 6;
    F.box(x - 2, -0.5, z - 2, x + 2, 0.5, z + 2, 0x8d8a83, Object.assign({}, T('concrete'), NC));
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam(F, leg(sx, sz, 0), leg(sx, sz, h), 0.2, S);
    for (let k = 0; k < n; k++) { const y0 = h * k / n, y1 = h * (k + 1) / n, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4]; beam(F, leg(a[0], a[1], y0), leg(b[0], b[1], y1), 0.08, S); beam(F, leg(a[0], a[1], y1), leg(b[0], b[1], y1), 0.08, S); } }
    const sn = Math.sin(face), cs = Math.cos(face), g = new THREE.BoxGeometry(6.4, 3.6, 0.35).rotateX(0.35).rotateY(face); F.geo(g, x + sn * 0.6, h + 1.4, z + cs * 0.6, 0x2b2f33);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) F.geo(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 10).rotateX(Math.PI / 2).translate((i - 2) * 1.2, (j - 1) * 1.1, 0.24).rotateX(0.35).rotateY(face), x + sn * 0.6, h + 1.4, z + cs * 0.6, 0xfffbe6);
  };
  // 폐차: 옆모습을 밀어낸 차체(보닛 · 지붕 · 트렁크) + 유리 + 바퀴(몇 개는 빠짐) — tilt: 옆으로 기움 · y: 쌓은 높이
  const wreck = (F, x, z, ry, col, r, o = {}) => {
    const y = o.y || 0, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, 0, o.rz || 0)), put = (g, c) => { g.applyMatrix4(m); F.geo(g, x, y, z, c, ry); }, van = o.van;
    const rust = new THREE.Color(col).lerp(new THREE.Color(0x6b4a34), 0.25 + r() * 0.35).getHex();
    if (van) {
      put(ext([[-2.3, 0.35], [-2.35, 1.2], [-2.2, 2.05], [1.0, 2.1], [1.75, 1.25], [2.4, 1.05], [2.45, 0.4]], 1.85), rust); put(ext([[1.02, 1.95], [1.62, 1.28], [1.1, 1.28], [0.9, 1.95]], 1.9), 0x1d2429); put(ext([[-2.0, 1.3], [-2.0, 1.85], [0.6, 1.85], [0.75, 1.3]], 1.89), 0x20272c);
    } else {
      put(ext([[-2.15, 0.32], [-2.2, 0.82], [-2.05, 0.94], [-1.35, 0.98], [1.05, 0.98], [2.0, 0.84], [2.2, 0.66], [2.2, 0.32]], 1.76), rust);
      put(ext([[-1.5, 0.96], [-0.95, 1.4], [0.35, 1.43], [1.1, 0.96]], 1.5), 0x1b2126); put(ext([[-1.0, 1.38], [-0.92, 1.46], [0.32, 1.49], [0.42, 1.4]], 1.54), rust);
      for (const s of [-1, 1]) put(ext([[-0.38, 0.97], [-0.34, 1.42], [-0.22, 1.42], [-0.24, 0.97]], 0.05).translate(0, 0, s * 0.76), rust);
    }
    put(new THREE.BoxGeometry(0.16, 0.26, 1.82).translate(2.24, 0.5, 0), 0x2a2d30); put(new THREE.BoxGeometry(0.16, 0.24, 1.8).translate(-2.24, 0.5, 0), 0x2a2d30);
    for (const s of [-1, 1]) for (const e of [-1, 1]) if (r() > 0.22) { put(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10).rotateX(Math.PI / 2).translate(e * 1.35, 0.34, s * 0.82), 0x17181a); put(new THREE.CylinderGeometry(0.17, 0.17, 0.24, 8).rotateX(Math.PI / 2).translate(e * 1.35, 0.34, s * 0.82), 0x767c82); }
    if (!o.free) { const a = Math.abs(Math.cos(ry)), b = Math.abs(Math.sin(ry)), hx = 2.2 * a + 0.92 * b, hz = 2.2 * b + 0.92 * a; wallBox(F, x - hx, z - hz, x + hx, z + hz, van ? 2.05 : 1.45); }
  };
  const CARS = [0x8a3a30, 0x3c5a7a, 0xb9b2a2, 0x5a6b4a, 0xb08a34, 0x474c52, 0x7a4a6a, 0x2f6a6a];
  // 컨테이너: 골판 옆면 · 모서리 기둥 · 문 빗장
  const container = (F, x0, z0, x1, z1, n, cols) => {
    for (let k = 0; k < n; k++) { const y = k * 2.6, c = cols[k % cols.length]; F.box(x0, y - (k ? 0 : 0.3), z0, x1, y + 2.55, z1, c, T('metal')); for (const x of [x0, x1]) for (const z of [z0, z1]) F.box(x - 0.09, y, z - 0.09, x + 0.09, y + 2.6, z + 0.09, 0x3a3f44, NC); const lx = x1 - x0 > z1 - z0; for (const s of [-0.5, 0.5]) { if (lx) F.box(x1, y + 0.15, (z0 + z1) / 2 + s - 0.04, x1 + 0.07, y + 2.4, (z0 + z1) / 2 + s + 0.04, 0xc9ced2, NC); else F.box((x0 + x1) / 2 + s - 0.04, y + 0.15, z1, (x0 + x1) / 2 + s + 0.04, y + 2.4, z1 + 0.07, 0xc9ced2, NC); } }
    rect(F, x0, z0, x1, z1);
  };
  const bars = (F, side, x0, x1, z, n, col, kind = 'bar', h = 0.95) => { const L = (x1 - x0) / n; for (let j = 0; j < n; j++) prop(F, side, kind, x0 + L * j + 0.05, z - 0.4, x0 + L * (j + 1) - 0.05, z + 0.4, h, col); };
  const barsZ = (F, side, x, z0, z1, n, col, kind = 'bar', h = 0.95) => { const L = (z1 - z0) / n; for (let j = 0; j < n; j++) prop(F, side, kind, x - 0.4, z0 + L * j + 0.05, x + 0.4, z0 + L * (j + 1) - 0.05, h, col); };

  // ================= 크래시 볼 — 흙바닥 경기장: 사방 관중석 · 조명탑 · 가운데 전광판 탑 · 폐차 더미 · 컨테이너 · 버스 =================
  function bowl(F, side) {
    const CONC = 0x9a968c, CONC2 = 0x7e7a72, TIRE = 0x1e1f21, RED = 0xb8352c, WHITE = 0xe8e4da, r = rng(41 + side * 7);
    dshell(F, side, { wall: CONC, wallO: T('concrete'), wallH: 1.9, corner: CONC2, cornerO: T('concrete') });
    // 담 앞 타이어 줄 (두 개씩 쌓음 · 가끔 흰 칠)
    const tg = new THREE.CylinderGeometry(0.46, 0.46, 0.52, 9, 1), tg0 = new THREE.CylinderGeometry(0.46, 0.46, 0.52, 8, 1, true); let ti = 0;   // 아래 타이어는 윗면이 안 보이므로 통만
    const tire = (x, z) => { for (let k = 0; k < 2; k++) F.geo(k ? tg : tg0, x + (r() - 0.5) * 0.08, 0.27 + k * 0.54, z + (r() - 0.5) * 0.08, ti % 9 < 2 ? (side ? 0x8a3a34 : 0x35557e) : ti % 9 === 5 && k ? 0xcfcabd : TIRE, r() * 3); ti++; };
    for (let x = -(R - 9.4); x <= R - 9.4; x += 0.98) tire(x, R - 0.42); for (let z = 0.49; z <= R - 9.4; z += 0.98) { tire(-(R - 0.42), z); tire(R - 0.42, z); }
    // 담 위 철망 · 담 안쪽 광고판
    for (const s of [[-R, R, 's'], [0, R, 'w'], [0, R, 'e']]) { const n = Math.round((s[1] - s[0]) / 8); for (let i = 0; i < n; i++) { const a = s[0] + (s[1] - s[0]) * i / n, b = s[0] + (s[1] - s[0]) * (i + 1) / n, y = 1.9; const p = s[2] === 's' ? [F.pt(a, R + 0.5), F.pt(b, R + 0.5)] : s[2] === 'w' ? [F.pt(-R - 0.5, a), F.pt(-R - 0.5, b)] : [F.pt(R + 0.5, a), F.pt(R + 0.5, b)]; fence.push([p[0][0], p[0][1], p[1][0], p[1][1], G0 + y, 2.6]); const q = s[2] === 's' ? [a, R + 0.5] : s[2] === 'w' ? [-R - 0.5, a] : [R + 0.5, a]; F.box(q[0] - 0.05, y, q[1] - 0.05, q[0] + 0.05, y + 2.7, q[1] + 0.05, 0x8a9096, NC); } }
    for (let x = -(R - 16), i = 0; x <= R - 16; x += 11, i++) board(F, x, 1.42, R - 0.93, 9.6, 0.92, Math.PI, (i + side * 3) % 8); for (let z = 6, i = 2; z <= R - 14; z += 12, i++) { board(F, -(R - 0.93), 1.42, z, 9.6, 0.92, Math.PI / 2, (i + side) % 8); board(F, R - 0.93, 1.42, z, 9.6, 0.92, -Math.PI / 2, (i + 4) % 8); }
    // 관중석: 남 · 서 (반대 반쪽이 북 · 동)
    tribune(F, 's', 0, 150 + EX * 1.6, 11, { roof: 0x6d757c, sec: 7 + Math.round(EX / 14), gift: true, fascia: side ? 0x9a342c : 0x2c5a94 }); tribune(F, 'w', 0, 140 + EX * 1.6, 9, { sec: 7 + Math.round(EX / 14), gift: true, c1: 0x7f858b, c2: 0x6f757b });
    for (const x of [-R - 9, R + 9]) tower(F, x, R + 9, 27, x < 0 ? Math.PI * 0.75 : -Math.PI * 0.75);
    // 가운데: 충돌 기둥 + 네 면 전광판 탑
    if (!side) {
      { const p = F.pt(0, 0); for (const q of cyl(F, 0, 0, 3.4, -0.3, 2.6, CONC) || []) q.pillar = { x: p[0], z: p[1], r: 3.4 }; }   // 박으면 뒤로 튕김 (10_dm_modes.js pillarHit)
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; for (let k = 0; k < 3; k++) F.geo(tg, Math.sin(a) * 3.62, 0.27 + k * 0.54, Math.cos(a) * 3.62, k === 1 ? (i % 4 < 2 ? RED : WHITE) : TIRE); }
      F.geo(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 28), 0, 2.68, 0, 0xe2b23a); const L = 1.7;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { beam(F, [sx * L, 2.6, sz * L], [sx * L * 0.8, 16.5, sz * L * 0.8], 0.26, 0x4d545a); for (let k = 0; k < 4; k++) { const y = 2.8 + k * 1.9; beam(F, [sx * L, y, sz * L], [sz > 0 === sx > 0 ? -sx * L : sx * L, y + 1.9, sz > 0 === sx > 0 ? sz * L : -sz * L], 0.1, 0x6a7178); } }
      F.box(-4.3, 10.2, -4.3, 4.3, 15.4, 4.3, 0x1b1e21, NC); F.box(-4.6, 15.4, -4.6, 4.6, 15.8, 4.6, 0xe2b23a, NC); F.box(-4.6, 9.9, -4.6, 4.6, 10.2, 4.6, 0xe2b23a, NC);
      for (let i = 0; i < 4; i++) { const d = i * Math.PI / 2; (A.scr || (A.scr = [])).push([Math.sin(d) * 4.34, G0 + 12.8, Math.cos(d) * 4.34, 4.1, 2.4, d]); }
      F.geo(new THREE.CylinderGeometry(0.06, 0.1, 5, 6), 0, 18.3, 0, 0x8a9096); F.geo(new THREE.SphereGeometry(0.22, 8, 6), 0, 20.9, 0, 0xff4a3a);
      poi(F, '전광판 탑', 0, 0, 6);
    }
    // 폐차 더미 (막힘): 아래 셋 · 위 둘이 기대어 쌓임
    const pile = (x, z, name) => { wreck(F, x - 2.4, z - 1.1, 0.1, CARS[(side * 3) % 8], r, { free: true }); wreck(F, x + 2.5, z - 0.7, -0.15, CARS[1 + side], r, { free: true, van: true }); wreck(F, x - 0.2, z + 1.4, 0.05, CARS[2], r, { free: true }); wreck(F, x - 1.5, z + 0.1, 0.5, CARS[3], r, { free: true, y: 1.5, rz: 0.12, rx: 0.1 }); wreck(F, x + 1.6, z + 0.5, -0.4, CARS[4], r, { free: true, y: 1.65, rz: -0.14 }); wreck(F, x, z + 0.2, 1.2, CARS[5], r, { free: true, y: 2.95, rz: 0.08, rx: -0.12 }); wallBox(F, x - 4.6, z - 2.2, x + 4.8, z + 2.4, 3.6); for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 4.6 + r() * 2; F.geo(new THREE.BoxGeometry(0.3 + r() * 0.8, 0.08, 0.3 + r() * 0.5), x + Math.sin(a) * d, 0.05, z + Math.cos(a) * d * 0.7, CARS[i % 8], r() * 3); } if (name) poi(F, name, x, z, 6); };
    pile(-34, 41, '폐차 더미'); pile(70, 60);
    // 납작하게 눌린 차 더미 (압착 폐차)
    for (const [cx, cz, n] of [[-84, 62, 4], [22, 14, 2]]) { for (let k = 0; k < n; k++) for (const s of [0, 1]) { const q = 0.16 * (r() - 0.5); F.geo(new THREE.BoxGeometry(4.3, 0.62, 1.9), cx + q, 0.32 + k * 0.66, cz - 1 + s * 2, CARS[(k * 3 + s + side) % 8], (r() - 0.5) * 0.12); F.geo(new THREE.BoxGeometry(4.0, 0.1, 1.7), cx + q, 0.66 + k * 0.66, cz - 1 + s * 2, 0x24282c); } wallBox(F, cx - 2.2, cz - 2, cx + 2.2, cz + 2, n * 0.66); }
    // 낡은 버스 (막힘)
    { const x = 34, z = 52, Y = 0xc08a24, D = 0x1f262b; F.geo(ext([[-5.6, 0.45], [-5.7, 1.2], [-5.6, 2.95], [-5.3, 3.12], [4.0, 3.12], [4.25, 2.9], [4.5, 1.75], [5.7, 1.6], [5.85, 1.3], [5.85, 0.5]], 2.5), x, 0, z, Y); for (let i = 0; i < 8; i++) F.box(x - 5.1 + i * 1.13, 1.75, z - 1.27, x - 4.2 + i * 1.13, 2.6, z + 1.27, D, NC); F.box(x - 5.75, 1.45, z - 1.28, x + 4.4, 1.6, z + 1.28, 0x23272a, NC); F.box(x - 5.75, 0.95, z - 1.28, x + 5.8, 1.05, z + 1.28, 0x23272a, NC); F.geo(ext([[4.12, 2.85], [4.36, 1.85], [4.3, 1.85], [4.05, 2.85]], 2.2), x + 0.05, 0, z, D); for (const e of [-3.4, 3.7]) for (const s of [-1, 1]) { F.geo(new THREE.CylinderGeometry(0.52, 0.52, 0.32, 12).rotateX(Math.PI / 2), x + e, 0.5, z + s * 1.15, 0x17181a); F.geo(new THREE.CylinderGeometry(0.25, 0.25, 0.36, 8).rotateX(Math.PI / 2), x + e, 0.5, z + s * 1.15, 0x8a9096); } F.box(x - 2, 3.12, z - 0.5, x - 0.8, 3.3, z + 0.5, 0x8a6a2a, NC); wallBox(F, x - 5.75, z - 1.3, x + 5.85, z + 1.3, 3.1); poi(F, '낡은 버스', x, z, 6); }
    // 컨테이너
    container(F, -69, 16, -66.5, 28.2, 2, side ? [0x9a4a34, 0x3c5a7a] : [0x2f5a8a, 0xb08a34]); container(F, 56, 21, 68.2, 23.5, 1, [0x4a6b4a]); container(F, 64.5, 23.9, 67, 30, 1, [0x8a3a30]);
    // 폐차 한 대씩
    wreck(F, 12, 33, 0.35, CARS[side ? 6 : 0], r); wreck(F, -14, 63, 1.3, CARS[7], r, { van: true }); wreck(F, 86, 36, 1.5, CARS[2 + side], r); wreck(F, 42, 7, 0.1, CARS[5], r); wreck(F, -52, 74, 0.2, CARS[3], r); wreck(F, -88, 20, 1.45, CARS[4], r);
    // 부서지는 것: 콘크리트 방호벽 · 타이어 더미 · 드럼통
    bars(F, side, -24, -12, 24, 4, CONC); bars(F, side, 26, 38, 34, 4, CONC); bars(F, side, -60, -48, 57, 4, CONC); barsZ(F, side, 50, 60, 72, 4, CONC); bars(F, side, -7, 7, 45, 4, CONC); barsZ(F, side, -80, 34, 46, 4, CONC); bars(F, side, 78, 90, 16, 4, CONC);
    for (const [x, z] of [[30, 26], [31.4, 26.6], [30.6, 27.7], [-8, 14], [-44, 14], [-45.3, 14.8], [92, 50], [16, 54], [-26, 56], [-27.2, 56.8], [48, 40], [-60, 38], [74, 78], [6, 76], [-74, 74], [-75.3, 74.6]]) prop(F, side, 'tire', x - 0.6, z - 0.6, x + 0.6, z + 0.6, 1.0, TIRE);
    for (const [x, z] of [[-26, 8], [-25.1, 8.8], [-25.9, 9.6], [20, 44], [54, 54], [54.9, 54.8], [-92, 44], [80, 26], [-40, 66]]) prop(F, side, 'drum', x - 0.34, z - 0.34, x + 0.34, z + 0.34, 0.95, r() > 0.5 ? RED : 0x2f5a8a);
    dpick(F, 0, 27); dpick(F, -84, 6); dpick(F, 48, 80); dpick(F, -48, 40); dpick(F, 84, 62);
    dpad(F, -20, 10); dpad(F, 38, 20); dpad(F, -64, 48); dpad(F, 66, 44); dpad(F, 18, 74); dpad(F, -36, 78);
    jpad(F, 0, 64); jpad(F, -52, 6); jpad(F, 78, 4);
    // 바닥 그림: 다져진 흙 트랙 · 바퀴 자국 · 도넛 자국 · 기름 · 분필 선
    paint(side, (g) => {
      const q = rng(977 + side * 13); track(g, q, 210, 1.5, 0.24, 'rgba(46,33,22,', 0.32); for (let i = 0; i < 26; i++) { const x = (q() - 0.5) * 180, z = 4 + q() * 90, a = 3 + q() * 5; g.lineWidth = 0.28; for (const d of [0, 1.45]) { g.strokeStyle = `rgba(38,27,18,${0.2 + q() * 0.25})`; g.beginPath(); g.ellipse(x, z, a + d, (a + d) * (0.85 + q() * 0.2), q() * 3, q() * 3, 3 + q() * 4); g.stroke(); } }
      for (let i = 0; i < 40; i++) blot(g, (q() - 0.5) * 190, q() * 96, 0.6 + q() * 2.4, 'rgba(22,17,13,', 0.4); for (let i = 0; i < 16; i++) blot(g, (q() - 0.5) * 190, q() * 96, 3 + q() * 5, 'rgba(58,42,30,', 0.5);
      g.strokeStyle = 'rgba(236,230,214,0.5)'; g.lineWidth = 0.32; g.beginPath(); g.arc(0, 0, 16, 0, Math.PI); g.stroke(); g.beginPath(); g.moveTo(-R + 4, 0); g.lineTo(-16, 0); g.stroke();
      g.fillStyle = side ? 'rgba(170,54,44,0.1)' : 'rgba(44,90,150,0.12)'; g.fillRect(-(R - 10), R - 22, 2 * R - 20, 17); hatch(g, side ? 'rgba(186,58,46,0.62)' : 'rgba(48,104,186,0.62)'); g.fillStyle = 'rgba(236,230,214,0.6)'; for (let x = -(R - 12); x < R - 12; x += 4) g.fillRect(x, R - 23, 2, 0.5);
      g.save(); g.translate(0, 72); g.scale(0.1, 0.1); g.textAlign = 'center'; g.font = '900 78px "Saira Condensed", "Arial Narrow", sans-serif'; g.fillStyle = 'rgba(236,230,214,0.36)'; g.fillText('CRASH BOWL', 0, 0); g.restore();
    });
  }

  // ================= 용암 채석장 — 계단식 노천 광산: 절벽 단 · 용암 폭포 · 굴착기 · 광석 트럭 · 운반 띠 · 현무암 기둥 =================
  function quarry(F, side) {
    const BAS = 0x3b3430, BAS2 = 0x2c2724, ROCK = 0x5a4f46, RUST = 0x8a4a2a, STEEL = 0x4e5459, YEL = 0xc9962a, DK = 0x1c1f22, WOOD = 0x5a4230, r = rng(1117 + side * 31);
    dshell(F, side, { wall: BAS, wallO: T('stone'), wallH: 2.6, corner: BAS2, cornerO: T('stone') });
    // 담을 덮은 바위
    const crag = (x, z, s) => F.geo(lump(r, s * (0.9 + r() * 0.5), s * (0.8 + r() * 0.8), s * (0.9 + r() * 0.4), 1, 0.45), x, s * 0.45, z, [BAS, BAS2, 0x453c36, ROCK][Math.floor(r() * 4)], r() * 6);
    for (let x = -R; x <= R; x += 3.4) crag(x + r(), R + 0.9 + r() * 0.8, 2 + r() * 1.1); for (let z = 1.7; z <= R; z += 3.4) { crag(-R - 0.9 - r() * 0.8, z, 2 + r() * 1.1); crag(R + 0.9 + r() * 0.8, z, 2 + r() * 1.1); }
    // 용암 웅덩이: 가운데 큰 것 + 작은 것 (식은 바위 테)
    const pool = (x, z, rad, name) => { hazard(F, 'lava', x, z, rad, name); const n = Math.round(rad * 2.6); for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.2, d = rad + 0.5 + r() * 0.9, s = 0.4 + r() * 0.5; F.geo(lump(r, s * 1.3, s * 0.55, s, 0, 0.4), x + Math.sin(a) * d, s * 0.1, z + Math.cos(a) * d, r() > 0.4 ? BAS2 : ROCK, r() * 6); } };
    if (!side) pool(0, 0, 11.5, '용암 웅덩이'); pool(-47, 28, 6, '작은 용암'); pool(38, 58, 5.5, null);
    // 굴착기 (막힘): 궤도 · 몸통 · 조종실 · 꺾인 붐 · 바가지
    { const x = -20, z = 56; for (const s of [-1.75, 1.75]) { F.geo(ext([[-3.2, 0.55], [-2.7, 0.05], [2.7, 0.05], [3.2, 0.55], [2.9, 1.25], [-2.9, 1.25]], 0.95), x, 0, z + s, DK); for (let i = 0; i < 5; i++) F.geo(new THREE.CylinderGeometry(0.36, 0.36, 1.02, 10).rotateX(Math.PI / 2), x - 2.2 + i * 1.1, 0.62, z + s, 0x4a4f54); }
      F.geo(new THREE.CylinderGeometry(1.3, 1.5, 0.5, 14), x, 1.45, z, STEEL); F.geo(ext([[-3.6, 1.7], [-3.7, 3.2], [-2.8, 3.7], [0.6, 3.6], [1.9, 3.1], [2.1, 1.7]], 3.3), x, 0, z, YEL); F.geo(ext([[-3.95, 1.75], [-4.0, 3.0], [-3.5, 3.3], [-3.5, 1.75]], 3.4), x, 0, z, 0x3a3f44);
      F.geo(ext([[0.3, 3.1], [0.3, 5.0], [1.6, 5.05], [2.35, 3.2]], 1.35), x, 0, z + 0.95, 0x20282e); F.geo(ext([[0.2, 4.95], [0.2, 5.12], [1.7, 5.18], [1.75, 5.0]], 1.45), x, 0, z + 0.95, YEL);
      beam(F, [x + 1.4, 2.6, z - 0.7], [x + 5.2, 7.2, z - 0.7], 0.8, YEL, 1.0); beam(F, [x + 5.0, 7.3, z - 0.7], [x + 9.0, 6.4, z - 0.7], 0.75, YEL, 0.85); beam(F, [x + 8.9, 6.7, z - 0.7], [x + 9.6, 2.4, z - 0.7], 0.55, YEL, 0.7); beam(F, [x + 2.6, 2.7, z - 0.7], [x + 5.2, 6.2, z - 0.7], 0.22, 0xb8c0c6); beam(F, [x + 5.4, 8.0, z - 0.7], [x + 8.4, 7.2, z - 0.7], 0.2, 0xb8c0c6);
      F.geo(ext([[-0.9, 0.2], [-1.1, 1.3], [-0.3, 1.9], [0.7, 1.7], [0.9, 0.6], [0.3, 0.0]], 1.9), x + 9.4, 0.7, z - 0.7, STEEL); for (let i = 0; i < 4; i++) F.geo(new THREE.ConeGeometry(0.12, 0.5, 4).rotateZ(2.4), x + 8.5, 0.85, z - 1.4 + i * 0.47, 0xb8c0c6); for (const q of [-0.6, 0.6]) F.geo(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8), x - 2.4, 4, z + q, DK);
      wallBox(F, x - 4, z - 2.3, x + 3.2, z + 2.3, 3.5); wallBox(F, x + 8.3, z - 1.7, x + 10.4, z + 0.3, 2.4); poi(F, '굴착기', x, z, 6); }
    // 광석 트럭 (막힘): 큰 바퀴 · 짐칸 · 광석
    { const x = 66, z = 26; for (const e of [-2.6, 2.7]) for (const s of [-1.75, 1.75]) { F.geo(new THREE.CylinderGeometry(1.35, 1.35, 1.0, 18).rotateX(Math.PI / 2), x + e, 1.35, z + s, 0x191a1c); F.geo(new THREE.CylinderGeometry(0.62, 0.62, 1.08, 10).rotateX(Math.PI / 2), x + e, 1.35, z + s, YEL); }
      F.box(x - 4, 1.4, z - 1.1, x + 4.4, 2.1, z + 1.1, STEEL, NC); F.geo(ext([[-4.8, 3.4], [-4.3, 2.3], [1.4, 2.2], [2.0, 3.9], [4.6, 4.5], [4.6, 4.85], [1.6, 4.55], [-4.9, 4.4]], 4.3), x, 0, z, YEL); F.geo(ext([[2.2, 2.0], [2.2, 3.7], [3.9, 3.7], [4.5, 2.7], [4.6, 1.2], [2.2, 1.2]], 3.4), x, 0, z, 0xb58424); F.geo(ext([[2.6, 2.75], [2.6, 3.5], [3.85, 3.5], [4.3, 2.75]], 3.46), x, 0, z, 0x1d252b);
      F.geo(lump(r, 2.9, 1.2, 1.9, 1, 0.5), x - 1.6, 4.3, z, ROCK); F.box(x + 4.5, 0.9, z - 1.8, x + 4.75, 1.7, z + 1.8, 0x2a2d30, NC); for (const s of [-1.4, 1.4]) F.box(x + 4.62, 2.0, z + s - 0.2, x + 4.7, 2.35, z + s + 0.2, 0xfff2c0, NC); wallBox(F, x - 4.6, z - 2.3, x + 4.8, z + 2.3, 4.4); poi(F, '광석 트럭', x, z, 6); }
    // 광석 운반 띠: 땅의 투입구 → 높은 끝 · 떨어진 광석 더미 (서쪽 벽 쪽)
    { const x = -86, za = 22, zb = 56, h = 9.5, Y = (z) => 1.4 + (z - za) / (zb - za) * (h - 1.4); for (const s of [-0.9, 0.9]) { beam(F, [x + s, Y(za), za], [x + s, Y(zb), zb], 0.16, STEEL, 0.3); beam(F, [x + s, Y(za) + 0.9, za], [x + s, Y(zb) + 0.9, zb], 0.08, YEL); for (let z = za; z < zb; z += 2.4) { beam(F, [x + s, Y(z), z], [x + s, Y(z + 1.2) + 0.9, z + 1.2], 0.07, STEEL); beam(F, [x + s, Y(z + 1.2) + 0.9, z + 1.2], [x + s, Y(z + 2.4), z + 2.4], 0.07, STEEL); } }
      beam(F, [x, Y(za) + 0.25, za], [x, Y(zb) + 0.25, zb], 1.5, 0x26282a, 0.12); for (let z = za + 1; z < zb; z += 1.5) F.geo(lump(r, 0.42, 0.28, 0.42, 0, 0.5), x + (r() - 0.5) * 0.6, Y(z) + 0.45, z, r() > 0.75 ? 0xd06a2a : ROCK, r() * 6);
      for (const z of [32, 42, 52]) { for (const s of [-1.6, 1.6]) beam(F, [x + s, -0.2, z], [x + s * 0.55, Y(z), z], 0.24, STEEL); beam(F, [x - 1.4, Y(z) * 0.5, z], [x + 1.4, Y(z) * 0.5, z], 0.14, STEEL); wallBox(F, x - 1.8, z - 0.3, x + 1.8, z + 0.3, Math.min(4, Y(z))); }
      F.geo(new THREE.CylinderGeometry(2.1, 1.0, 1.6, 4).rotateY(Math.PI / 4), x, 1.7, za - 0.6, RUST); F.box(x - 1.3, -0.3, za - 1.9, x + 1.3, 1, za + 0.7, STEEL, NC); wallBox(F, x - 1.6, za - 2.2, x + 1.6, za + 1, 2.4); F.geo(new THREE.ConeGeometry(4.6, 4, 14, 3), x, 1.9, zb + 2.4, ROCK); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 1.5 + r() * 4; F.geo(lump(r, 0.5, 0.4, 0.5, 0, 0.5), x + Math.sin(a) * d, Math.max(0.1, 3.4 - d * 0.8), zb + 2.4 + Math.cos(a) * d, r() > 0.8 ? 0xc8622a : [ROCK, BAS, 0x6a5d52][i % 3], r() * 6); } wallBox(F, x - 3.2, zb - 0.6, x + 3.2, zb + 5.4, 2.6); poi(F, '광석 운반 띠', x, 40, 6); }
    // 현무암 기둥 (주상절리): 육각 기둥이 다닥다닥
    const hexes = (x, z, n, h0) => { let k = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const X = (i + (j & 1) * 0.5) * 1.62, Z = j * 1.4, d = Math.hypot(X, Z); if (d > n) continue; k++; const h = Math.max(0.7, h0 * (1.15 - d / n * 0.85) * (0.7 + r() * 0.5)); F.geo(new THREE.CylinderGeometry(0.92, 0.94, h + 0.4, 6), x + X, h / 2 - 0.2, z + Z, [BAS, BAS2, 0x4a4039, 0x352e2a][k % 4], 0); } wallBox(F, x - n * 0.86, z - n * 0.8, x + n * 0.86, z + n * 0.8, h0 * 0.7); };
    hexes(-72, 60, 3.4, 6.5); hexes(22, 27, 2.6, 4.6); hexes(86, 62, 3.2, 7.5); poi(F, '현무암 기둥', -72, 60, 5);
    // 광차 선로: 서쪽 벽 갱도 입구 → 가운데 쪽 · 갱도 문틀 (보이기만)
    for (let x = -(R - 2); x < -30; x += 1.1) F.box(x, -0.2, 7.1, x + 0.28, 0.07, 9.1, WOOD, NC); for (const z of [7.5, 8.7]) F.box(-(R - 2), -0.2, z - 0.05, -30, 0.15, z + 0.05, 0x7a7f84, NC);
    F.box(-R - 1.4, 0, 5.4, -R + 1.1, 3.9, 10.8, 0x0c0a09, NC); for (const z of [5.3, 10.5]) F.box(-R - 0.6, -0.2, z, -R + 1.4, 4, z + 0.5, WOOD, NC); F.box(-R - 0.6, 3.8, 4.9, -R + 1.5, 4.4, 11.4, WOOD, NC); board(F, -R + 1.55, 4.9, 8.1, 3.6, 0.9, Math.PI / 2, 1);
    for (const x of [-76, -72.4, -40]) prop(F, side, 'cart', x - 0.8, 7.3, x + 0.8, 8.9, 1.2, RUST);
    // 안전 표지 · 작업등 기둥
    for (const [x, z, d, c] of [[-R + 1.2, 40, Math.PI / 2, 0], [-R + 1.2, 72, Math.PI / 2, 2], [R - 1.2, 20, -Math.PI / 2, 3], [R - 1.2, 56, -Math.PI / 2, 5], [-52, R - 1.1, Math.PI, 4], [0, R - 1.1, Math.PI, 0], [52, R - 1.1, Math.PI, 6]]) board(F, x, 3.1, z, 6.4, 1.6, d, c);
    for (const [x, z] of [[-R + 0.4, 24], [R - 0.4, 40], [-28, R - 0.4], [28, R - 0.4]]) { F.box(x - 0.09, 0, z - 0.09, x + 0.09, 7.5, z + 0.09, STEEL, NC); F.box(x - 0.6, 7.3, z - 0.6, x + 0.6, 7.75, z + 0.6, 0xffdc9a, NC); }
    // 부서지는 것: 바위 · 드럼통 · 나무 방호벽
    for (const [x, z] of [[18, 40], [-6, 24], [48, 14], [-60, 14], [6, 44], [56, 42], [-30, 40], [82, 46], [-64, 78], [24, 72], [90, 12]]) prop(F, side, 'rock', x - 0.75, z - 0.75, x + 0.75, z + 0.75, 1.1, ROCK);
    for (const [x, z] of [[26, 14], [26.9, 14.8], [-34, 72], [-33.1, 72.7], [50, 70], [-12, 38], [74, 74], [74.8, 74.9]]) prop(F, side, 'drum', x - 0.34, z - 0.34, x + 0.34, z + 0.34, 0.95, 0xb8352c);
    bars(F, side, -10, 2, 74, 4, 0x8a8178); barsZ(F, side, 48, 24, 34, 3, 0x8a8178); bars(F, side, -66, -56, 44, 3, 0x8a8178);
    dpick(F, 0, 31); dpick(F, -62, 18); dpick(F, 56, 78); dpick(F, -46, 66); dpick(F, 84, 30);
    dpad(F, -22, 14); dpad(F, 36, 36); dpad(F, -70, 34); dpad(F, 72, 50); dpad(F, 14, 78); dpad(F, -44, 84);
    jpad(F, 0, 60); jpad(F, -24, 3); jpad(F, 62, 6);
    if (!side) {
      // 담 밖: 계단식 절벽 (한 단 8m) — 둘레 땅 높이를 올림 · 표면은 바위
      const n = makeNoise(mulberry32(4471)); outside((x, z, m) => { const q = Math.max(0, m - 3 + (n(x * 0.03, z * 0.03) + 0.5) * 5), k = Math.min(4, Math.floor(q / 14)), f = (q - k * 14) / 14; return Math.min(40, 8.5 * (k + smoothstep01(clamp(f / 0.38, 0, 1)))) + n(x * 0.12, z * 0.12) * 1.3; });
      for (let i = 0; i < HF_N * HF_N; i++) if (w.surf[i] !== 5) w.surf[i] = 2;
      A.falls = [[-34, 1, 7], [52, 1, 5], [-1, -30, 6], [1, 44, 6]];   // 용암 폭포 [담 따라 자리, …] (finish 가 만듦)
    }
    paint(side, (g) => {
      const q = rng(3301 + side * 17); g.lineCap = 'round'; g.strokeStyle = 'rgba(112,98,84,0.35)'; for (const [a, b, c, d, e, f] of [[-95, 40, -40, 70, 0, 40], [0, 40, 60, 20, 95, 60], [-60, 96, -50, 40, -95, 8]]) { g.lineWidth = 9; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); }
      track(g, q, 120, 2.2, 0.5, 'rgba(24,19,16,', 0.36); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(${q() > 0.5 ? '128,114,100' : '20,16,14'},${0.12 + q() * 0.25})`; g.beginPath(); g.ellipse((q() - 0.5) * 198, q() * 99, 0.2 + q() * 0.9, 0.2 + q() * 0.6, q() * 3, 0, TAU); g.fill(); }
      // 웅덩이에서 뻗어 나온 갈라진 틈 (속이 벌겋게 빛남 — 바닥 셰이더가 주황을 스스로 빛나게)
      for (const [px, pz, rad] of [[0, 0, 11.5], [-47, 28, 6], [38, 58, 5.5]]) { const gr = g.createRadialGradient(px, pz, rad * 0.8, px, pz, rad + 6); gr.addColorStop(0, 'rgba(12,8,7,0.95)'); gr.addColorStop(1, 'rgba(12,8,7,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, pz, rad + 6, 0, TAU); g.fill(); for (let i = 0; i < 9; i++) { const a = px || q() < 2 ? q() * TAU : q() * Math.PI; fissure(g, q, px + Math.cos(a) * (rad + 0.3), pz + Math.sin(a) * (rad + 0.3), a, 5 + q() * 13); } }
      for (let i = 0; i < 9; i++) fissure(g, q, (q() - 0.5) * 170, 14 + q() * 66, q() * TAU, 6 + q() * 12);
      g.fillStyle = side ? 'rgba(150,44,34,0.1)' : 'rgba(44,84,140,0.12)'; g.fillRect(-(R - 10), R - 22, 2 * R - 20, 17); hatch(g, side ? 'rgba(170,50,38,0.6)' : 'rgba(46,98,176,0.6)'); g.fillStyle = 'rgba(214,196,150,0.55)'; for (let x = -(R - 12); x < R - 12; x += 4) g.fillRect(x, R - 23, 2, 0.5);
    });
  }

  // ================= 빙판 호수 — 산속 얼어붙은 호수: 눈 둔덕 · 전나무 숲 · 등대 · 얼음에 갇힌 어선 · 낚시 마을 · 하키장 =================
  function icelake(F, side) {
    const SNOW = 0xeef3f8, SNOW2 = 0xd8e2ec, ICE = 0xa4cfe4, WOOD = 0x6b4f37, WOOD2 = 0x4c3a2a, RED = 0xa8322a, r = rng(733 + side * 47);
    dshell(F, side, { wall: SNOW2, wallH: 1.5, corner: SNOW2 });
    const bank = (x, z, s) => F.geo(lump(r, s * 1.35, s * (0.75 + r() * 0.35), s, 1, 0.24), x, s * 0.3, z, r() > 0.35 ? SNOW : SNOW2, r() * 6);
    for (let x = -R; x <= R; x += 2.9) bank(x, R + 0.7 + r() * 0.7, 1.9 + r() * 0.8); for (let z = 1.4; z <= R; z += 2.9) { bank(-R - 0.7 - r() * 0.7, z, 1.9 + r() * 0.8); bank(R + 0.7 + r() * 0.7, z, 1.9 + r() * 0.8); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) bank(s * (R - 3 - i * 1.6), R - 9 + i * 2, 2.2);   // 구석 눈 더미
    // 얼음 구멍: 가운데 큰 것 + 작은 것 (솟아오른 얼음 조각 테)
    const hole = (x, z, rad, name) => { hazard(F, 'hole', x, z, rad, name); const n = Math.round(rad * 3.4); for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * 0.16, d = rad + 0.35 + r() * 0.9, s = 0.5 + r() * 0.9; F.geo(new THREE.BoxGeometry(s * 1.9, 0.2 + r() * 0.16, s * 1.2).rotateX((r() - 0.5) * 0.5).rotateZ((r() - 0.5) * 0.4), x + Math.sin(a) * d, 0.08 + r() * 0.12, z + Math.cos(a) * d, r() > 0.5 ? ICE : 0xe8f4fb, a + r()); } };
    if (!side) hole(0, 0, 9.5, '얼음 구멍'); hole(-42, 34, 5.5, '작은 얼음 구멍'); hole(50, 24, 5.5, null);
    { const sx = 6.8, sz = 3; for (const [x, z] of [[-sx - 42, 34 + sz], [57, 27]]) { F.box(x - 0.06, 0, z - 0.06, x + 0.06, 1.5, z + 0.06, WOOD, NC); board(F, x, 1.5, z, 1.7, 0.6, x < 0 ? Math.PI / 2 : Math.PI, 0); } }
    // 얼음에 갇힌 어선 (막힘): 뱃전이 휜 선체 · 조타실 · 돛대 · 그물 틀
    { const x = 16, z = 52, S = 9, N = 12, sec = [], P = []; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, k = t > 0 ? Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.6))) : 1 - Math.pow(-t, 6) * 0.35, sh = 2.1 + Math.max(0, t) ** 2 * 1.5 + Math.max(0, -t) ** 2 * 0.3; sec.push([t * S * 0.78, [[0, -0.7], [1.15 * k, -0.35], [1.75 * k, 0.7], [2.05 * k, sh]]]); }
      const ring = (q) => [...q[1].slice().reverse().map((p) => [q[0], p[1], -p[0]]), ...q[1].slice(1).map((p) => [q[0], p[1], p[0]])], lay = (a, b, c0, c1, col) => { const V = []; for (let i = 0; i < N; i++) { const A1 = ring(sec[i]), B1 = ring(sec[i + 1]); for (const j of [a, b]) V.push(...A1[j], ...A1[j + 1], ...B1[j + 1], ...A1[j], ...B1[j + 1], ...B1[j]); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.rotateX(0.13); F.geo(g, x, 0.35, z, col, 0.1); };
      lay(0, 5, 0, 0, 0x2f5a82); lay(1, 4, 0, 0, 0x8f3a2c); lay(2, 3, 0, 0, 0x6a2c24);
      { const V = []; for (let i = 0; i < N; i++) { const a = sec[i], b = sec[i + 1], p = (q, s) => [q[0], q[1][3][1] - 0.35, q[1][3][0] * s * 0.97]; V.push(...p(a, -1), ...p(a, 1), ...p(b, 1), ...p(a, -1), ...p(b, 1), ...p(b, -1)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.rotateX(0.13); F.geo(g, x, 0.37, z, 0xdfe8ef, 0.1); }
      const q = (g, X, Y, Z, c) => { g.translate(X, Y, Z); g.rotateX(0.13); F.geo(g, x, 0.35, z, c, 0.1); };
      q(new THREE.BoxGeometry(3.2, 2.3, 2.5), -3.2, 3.0, 0, 0xe6e2d6); q(new THREE.BoxGeometry(3.3, 0.6, 2.56), -3.2, 3.5, 0, 0x1f2a31); q(new THREE.BoxGeometry(3.7, 0.22, 2.9), -3.2, 4.25, 0, RED); q(lump(r, 1.9, 0.3, 1.5, 1), -3.2, 4.4, 0, SNOW); q(new THREE.CylinderGeometry(0.09, 0.13, 7, 6), -1.2, 5.4, 0, WOOD); q(new THREE.CylinderGeometry(0.07, 0.07, 4.6, 5).rotateZ(1.0), 0.9, 5.6, 0, WOOD); q(new THREE.CylinderGeometry(0.25, 0.25, 1.3, 8), -4.4, 5, 0.5, 0x2b2f33); q(new THREE.BoxGeometry(1.4, 0.8, 1.4), 2.2, 2.6, 0, 0x7a5c3c); q(lump(r, 1.1, 0.35, 0.9, 1), 4.2, 3.0, 0, SNOW);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; F.geo(new THREE.BoxGeometry(1.5, 0.22, 1).rotateX((r() - 0.5) * 0.9).rotateZ((r() - 0.5) * 0.7), x + Math.sin(a) * 7.7, 0.15, z + Math.cos(a) * 2.7, r() > 0.5 ? ICE : 0xe8f4fb, r() * 3); } wallBox(F, x - 7.1, z - 2.1, x + 7, z + 2.1, 2.6); poi(F, '갇힌 어선', x, z, 6); }
    // 얼음낚시 오두막 (막힘): 통나무 벽 · 눈 덮인 맞배지붕 · 연통 · 창 불빛
    const hut = (x, z, c) => { F.box(x - 1.9, -0.3, z - 1.5, x + 1.9, 2.3, z + 1.5, c, T('plank')); rect(F, x - 1.9, z - 1.5, x + 1.9, z + 1.5); const rf = (o, y, col, t) => { F.geo(new THREE.BoxGeometry(4.5, t, 2.25).rotateX(0.62).translate(0, y, 0.92 + o), x, 0, z, col); F.geo(new THREE.BoxGeometry(4.5, t, 2.25).rotateX(-0.62).translate(0, y, -0.92 - o), x, 0, z, col); }; rf(0, 2.85, WOOD2, 0.12); rf(0, 3.02, SNOW, 0.24); for (const s of [-1, 1]) F.geo(ext([[-1.5, 2.3], [0, 3.4], [1.5, 2.3]], 0.1).rotateY(Math.PI / 2), x + s * 1.84, 0, z, c); F.geo(new THREE.CylinderGeometry(0.13, 0.13, 1.7, 8), x + 1.1, 3.6, z - 0.5, 0x33383c); F.box(x - 0.5, 0, z + 1.5, x + 0.4, 1.85, z + 1.57, WOOD2, NC); F.box(x + 0.8, 1.05, z + 1.5, x + 1.5, 1.65, z + 1.56, 0xffd27a, NC); F.box(x - 1.97, 1.05, z - 0.4, x - 1.9, 1.7, z + 0.4, 0xffd27a, NC); for (let i = 0; i < 3; i++) F.geo(lump(r, 0.9, 0.4, 0.6, 1), x - 1.6 + i * 1.6, 0.05, z - 1.7, SNOW); };
    hut(-72, 52, 0x7a5a3c); hut(-79, 58, 0x8a3f30); hut(-68, 60, 0x44607a); hut(74, 56, 0x6b4f37); poi(F, '낚시 마을', -73, 56, 7);
    for (const [x, z] of [[-75, 55.5], [-70.5, 56], [70, 58.6]]) { F.geo(new THREE.CylinderGeometry(0.55, 0.55, 0.03, 14), x, 0.03, z, 0x16364a); F.geo(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 8), x + 0.9, 0.2, z, 0x3c6a8a); beam(F, [x + 0.8, 0.35, z], [x, 1.2, z], 0.04, WOOD); }
    // 얼음 능선 (막힘): 서로 밀려 솟은 얼음판 줄
    const ridge = (x0, x1, z) => { for (let x = x0; x < x1; x += 0.8) { const h = 1.1 + r() * 1.5; F.geo(new THREE.BoxGeometry(1.5 + r(), h, 0.3 + r() * 0.25).rotateX((r() - 0.5) * 1.0).rotateZ((r() - 0.5) * 0.7), x + r() * 0.5, h * 0.36, z + (r() - 0.5) * 0.9, [ICE, 0xc6e4f2, 0x86bcd8, 0xe8f4fb][Math.floor(r() * 4)], (r() - 0.5) * 0.9); } wallBox(F, x0 - 0.3, z - 0.75, x1 + 0.3, z + 0.75, 1.5); };
    ridge(-30, -20, 60); ridge(28, 37, 12); ridge(78, 88, 36); ridge(-92, -84, 26);
    // 하키장: 낮은 판(부서짐) · 골대 (바닥 선은 바닥 그림)
    { const x = -66, z = 12; bars(F, side, x - 15, x + 15, z - 9.4, 7, 0xe8ecf0, 'ice', 0.9); bars(F, side, x - 15, x - 5, z + 9.4, 3, 0xe8ecf0, 'ice', 0.9); bars(F, side, x + 5, x + 15, z + 9.4, 3, 0xe8ecf0, 'ice', 0.9); for (const s of [-1, 1]) { const gx = x + s * 13; for (const q of [-0.9, 0.9]) F.geo(new THREE.CylinderGeometry(0.06, 0.06, 1.25, 6), gx, 0.62, z + q, 0xc8342a); F.box(gx - 0.06, 1.2, z - 0.95, gx + 0.06, 1.32, z + 0.95, 0xc8342a, NC); for (let k = 0; k < 5; k++) beam(F, [gx, 1.2, z - 0.8 + k * 0.4], [gx + s * 0.8, 0.05, z - 0.8 + k * 0.4], 0.02, 0xdde6ec); } poi(F, '하키장', x, z, 8); }
    // 부두 (서쪽 물가): 말뚝 · 널 · 등불 · 뒤집힌 나룻배
    { const z = 76, x0 = -R + 0.4, x1 = -R + 13; F.box(x0, 0.95, z - 1.4, x1, 1.12, z + 1.4, WOOD, Object.assign({}, T('plank'), NC)); for (let x = x0 + 1; x <= x1; x += 2.8) for (const s of [-1.35, 1.35]) { F.geo(new THREE.CylinderGeometry(0.14, 0.16, 2.1, 7), x, 0.75, z + s, WOOD2); F.geo(new THREE.SphereGeometry(0.2, 7, 5, 0, TAU, 0, 1.5), x, 1.8, z + s, SNOW); } F.box(x1 - 0.5, 1.1, z + 1.2, x1 - 0.4, 3.2, z + 1.3, WOOD2, NC); F.box(x1 - 0.65, 2.8, z + 1.05, x1 - 0.25, 3.25, z + 1.45, 0xffd27a, NC); wallBox(F, x0, z - 1.5, x1, z + 1.5, 1.1); for (const [bx, bz] of [[-80, 70], [-84, 84]]) F.geo(ext([[-2.1, 0], [-1.4, 0.7], [1.2, 0.75], [2.3, 0]], 1.3), bx, 0, bz, bx < -82 ? 0x3e6a8a : 0x9a4a30, r()); poi(F, '부두', -92, z, 5); }
    // 담 밖: 전나무 숲
    for (let i = 0; i < 78; i++) { const e = i % 3, m = 5 + r() * r() * 58, t = (r() * 2 - 1) * (R + 24), x = e === 0 ? t : e === 1 ? -R - m : R + m, z = e === 0 ? R + m : Math.abs(t), hg = 5.5 + r() * 6, p = F.pt(x, z), y = lakeH(p[0], p[1], Math.max(Math.abs(x), Math.abs(z)) - R) - 0.3; if (side && z < 4) continue; F.geo(new THREE.CylinderGeometry(0.16, 0.26, hg * 0.3, 5), x, y + hg * 0.14, z, 0x4a3426); for (let k = 0; k < 4; k++) { const rr = hg * (0.27 - k * 0.055), yy = y + hg * (0.3 + k * 0.17); F.geo(new THREE.ConeGeometry(rr, hg * 0.3, 7), x, yy, z, k & 1 ? 0x2c5540 : 0x274b38, r()); F.geo(new THREE.ConeGeometry(rr * 0.8, hg * 0.13, 7), x, yy + hg * 0.095, z, SNOW, r()); } }
    // 물가 나무 관람대
    tribune(F, 's', 0, 44, 5, { sec: 3, y0: 1.9, c1: 0x7a644c, c2: 0x6a563f, front: 0x5a4632, fpat: 'plank' });
    for (const [x, z, d, c] of [[-60, R - 1.05, Math.PI, 2], [60, R - 1.05, Math.PI, 5], [R - 1.05, 50, -Math.PI / 2, 3], [-R + 1.05, 40, Math.PI / 2, 1]]) board(F, x, 2.5, z, 6.4, 1.6, d, c);
    if (!side) {
      // 등대 (동쪽 물가 언덕): 흰 · 빨강 띠 탑 · 등실 · 난간 / 서쪽: 불 켜진 산장
      { const x = R + 17, z = -34, y = lakeH(x, z, 17) - 0.4, rk = rng(9); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; F.geo(lump(rk, 2.2, 1.5, 2.2, 1, 0.5), x + Math.sin(a) * 4.6, y + 0.4, z + Math.cos(a) * 4.6, i % 2 ? 0x6a7078 : SNOW2, i); } for (let k = 0; k < 6; k++) F.geo(new THREE.CylinderGeometry(3.1 - (k + 1) * 0.24, 3.1 - k * 0.24, 3.4, 20), x, y + 1.7 + k * 3.4, z, k % 2 ? 0xb8352c : 0xf0ece2); F.geo(new THREE.CylinderGeometry(2.5, 2.2, 0.5, 20), x, y + 20.7, z, 0x3a3f44); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; F.geo(new THREE.CylinderGeometry(0.04, 0.04, 1, 4), x + Math.sin(a) * 2.35, y + 21.4, z + Math.cos(a) * 2.35, 0x2b2f33); } F.geo(new THREE.TorusGeometry(2.35, 0.05, 5, 24).rotateX(Math.PI / 2), x, y + 21.9, z, 0x2b2f33); F.geo(new THREE.CylinderGeometry(1.25, 1.25, 2.2, 12), x, y + 22, z, 0xfff0b0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; F.geo(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 5), x + Math.sin(a) * 1.3, y + 22, z + Math.cos(a) * 1.3, 0x2b2f33); } F.geo(new THREE.ConeGeometry(1.8, 1.5, 16), x, y + 23.8, z, 0xb8352c); F.geo(new THREE.ConeGeometry(1.35, 0.9, 16), x, y + 24.4, z, SNOW); A.beamAt = [x, G0 + y + 22, z]; w.pois.push({ type: 'arena', name: '등대', x: F.pt(R - 6, z)[0], z: F.pt(R - 6, z)[1], r: 5, h: G0 }); }
      { const x = -R - 18, z = 30, y = lakeH(x, z, 18); F.box(x - 5, y - 3, z - 8, x + 5, y + 4, z + 8, 0x7a5a3c, Object.assign({}, T('log'), NC)); for (const s of [-1, 1]) { F.geo(new THREE.BoxGeometry(7.6, 0.25, 18.4).rotateZ(-s * 0.72), x + s * 2.75, y + 6.1, z, WOOD2); F.geo(new THREE.BoxGeometry(7.4, 0.5, 18).rotateZ(-s * 0.72), x + s * 2.85, y + 6.4, z, SNOW); } for (const s of [-1, 1]) F.geo(ext([[-5, 4], [0, 8.4], [5, 4]], 0.2), x, y, z + s * 7.9, 0x7a5a3c); for (let i = 0; i < 4; i++) F.box(x + 5, y + 1.2, z - 6.4 + i * 3.7, x + 5.08, y + 2.8, z - 4.6 + i * 3.7, 0xffd27a, NC); F.box(x - 2, y + 5, z + 3, x - 0.8, y + 10, z + 4.2, 0x6a6660, Object.assign({}, T('stone'), NC)); }
      outside(lakeH);
    }
    // 부서지는 것: 눈사람 · 얼음 덩어리 · 드럼통
    for (const [x, z] of [[-14, 18], [8, 28], [-40, 14], [44, 40], [-22, 44], [0, 42], [64, 72], [-54, 66], [30, 34], [86, 14], [-88, 44], [22, 80]]) prop(F, side, 'snow', x - 0.55, z - 0.55, x + 0.55, z + 0.55, 1.7, SNOW);
    bars(F, side, -30, -20, 26, 3, ICE, 'ice', 1); bars(F, side, 18, 28, 66, 3, ICE, 'ice', 1); barsZ(F, side, 64, 30, 40, 3, ICE, 'ice', 1); bars(F, side, -10, 4, 74, 4, ICE, 'ice', 1); barsZ(F, side, -56, 46, 56, 3, ICE, 'ice', 1);
    dpick(F, 0, 30); dpick(F, -90, 8); dpick(F, 54, 80); dpick(F, -46, 76); dpick(F, 86, 26);
    dpad(F, -20, 14); dpad(F, 36, 44); dpad(F, -60, 34); dpad(F, 72, 46); dpad(F, 40, 72); dpad(F, -28, 82);
    jpad(F, 0, 60); jpad(F, -24, 4); jpad(F, 70, 6);
    paint(side, (g) => {
      const q = rng(6007 + side * 19); for (let i = 0; i < 26; i++) blot(g, (q() - 0.5) * 190, q() * 98, 6 + q() * 13, 'rgba(38,92,128,', 0.34); for (let i = 0; i < 30; i++) blot(g, (q() - 0.5) * 190, q() * 98, 2 + q() * 7, 'rgba(196,226,240,', 0.3);
      // 갈라진 금: 굵은 금에서 잔금이 갈라져 나감 · 흰 서리 테
      for (let i = 0; i < 34; i++) crack(g, q, (q() - 0.5) * 190, q() * 96, q() * TAU, 14 + q() * 34, 0.2, 2); for (const [px, pz, rad] of [[0, 0, 9.5], [-42, 34, 5.5], [50, 24, 5.5]]) { for (let i = 0; i < 11; i++) { const a = q() * TAU; crack(g, q, px + Math.cos(a) * rad, pz + Math.sin(a) * rad, a, 6 + q() * 14, 0.24, 2); } const gr = g.createRadialGradient(px, pz, rad * 0.9, px, pz, rad + 5); gr.addColorStop(0, 'rgba(240,248,252,0.95)'); gr.addColorStop(1, 'rgba(240,248,252,0)'); g.fillStyle = gr; g.beginPath(); g.arc(px, pz, rad + 5, 0, TAU); g.fill(); g.fillStyle = 'rgba(16,48,68,1)'; g.beginPath(); g.arc(px, pz, rad - 0.2, 0, TAU); g.fill(); }
      // 바람에 쓸린 눈 · 담 밑 눈
      for (let i = 0; i < 46; i++) { const x = (q() - 0.5) * 196, z = q() * 98, a = 0.5 + (q() - 0.5) * 0.5; g.save(); g.translate(x, z); g.rotate(a); g.scale(3 + q() * 4, 1); blot(g, 0, 0, 1 + q() * 2.2, 'rgba(242,247,251,', 0.72); g.restore(); }
      for (let x = -R; x < R; x += 3) blot(g, x, R - 1 + q(), 2.5 + q() * 4, 'rgba(240,246,250,', 0.95); for (let z = 0; z < R; z += 3) for (const s of [-1, 1]) blot(g, s * (R - 1 + q()), z, 2.5 + q() * 4, 'rgba(240,246,250,', 0.95);
      track(g, q, 70, 1.5, 0.2, 'rgba(232,243,249,', 0.45); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(236,246,251,${0.12 + q() * 0.25})`; g.lineWidth = 0.05; g.beginPath(); g.arc((q() - 0.5) * 190, q() * 96, 3 + q() * 14, q() * 6, q() * 6 + 1.2); g.stroke(); }
      // 하키장 선
      g.save(); g.translate(-66, 12); g.lineWidth = 0.3; g.strokeStyle = 'rgba(190,46,40,0.85)'; g.strokeRect(-15, -9, 30, 18); g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke(); g.strokeStyle = 'rgba(38,86,170,0.85)'; for (const s of [-5, 5]) { g.beginPath(); g.moveTo(s, -9); g.lineTo(s, 9); g.stroke(); } g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.stroke(); g.strokeStyle = 'rgba(190,46,40,0.85)'; g.lineWidth = 0.14; for (const [x, z] of [[-9.5, -4.6], [-9.5, 4.6], [9.5, -4.6], [9.5, 4.6]]) { g.beginPath(); g.arc(x, z, 2.2, 0, TAU); g.stroke(); } g.restore();
      g.fillStyle = side ? 'rgba(206,92,84,0.14)' : 'rgba(52,108,186,0.14)'; g.fillRect(-(R - 10), R - 22, 2 * R - 20, 17); hatch(g, side ? 'rgba(200,62,52,0.6)' : 'rgba(36,92,190,0.6)'); g.fillStyle = 'rgba(250,252,254,0.7)'; for (let x = -(R - 12); x < R - 12; x += 4) g.fillRect(x, R - 23, 2, 0.5);
    });
  }
  const _ln = makeNoise(mulberry32(8123));
  const lakeH = (x, z, m) => (m < 2 ? 0 : smoothstep01(clamp((m - 3) / 70, 0, 1)) * 26 * (0.75 + _ln(x * 0.012, z * 0.012) * 0.7) + smoothstep01(clamp((m - 2) / 8, 0, 1)) * (1.4 + _ln(x * 0.06, z * 0.06) * 1.6));
  // ---------- 바닥 그림 도구 (단위 m) ----------
  function hatch(g, c) { g.fillStyle = c; for (let x = -(R - 10); x < R - 12; x += 2.4) { g.beginPath(); g.moveTo(x, R - 20.2); g.lineTo(x + 1.2, R - 20.2); g.lineTo(x + 2.4, R - 22); g.lineTo(x + 1.2, R - 22); g.fill(); } }   // 출발선 안쪽 팀 색 빗금
  function blot(g, x, z, r, rgb, a) { const q = g.createRadialGradient(x, z, 0, x, z, r); q.addColorStop(0, rgb + a + ')'); q.addColorStop(0.6, rgb + a * 0.55 + ')'); q.addColorStop(1, rgb + '0)'); g.fillStyle = q; g.fillRect(x - r, z - r, r * 2, r * 2); }
  function track(g, q, n, gap, wd, rgb, a) { g.lineCap = 'butt'; for (let i = 0; i < n; i++) { const x = (q() - 0.5) * 2 * (R - 6), z = q() * (R - 6), an = q() * TAU, L = 10 + q() * 30, bend = (q() - 0.5) * 24, nx = Math.cos(an), nz = Math.sin(an); g.strokeStyle = rgb + (a * (0.35 + q() * 0.65)).toFixed(3) + ')'; g.lineWidth = wd; for (const s of [-gap / 2, gap / 2]) { const ox = -nz * s, oz = nx * s; g.beginPath(); g.moveTo(x + ox, z + oz); g.quadraticCurveTo(x + nx * L * 0.5 - nz * bend + ox, z + nz * L * 0.5 + nx * bend + oz, x + nx * L + ox, z + nz * L + oz); g.stroke(); } } }
  function fissure(g, q, x, z, a, L) { const P = [[x, z]]; for (let d = 0; d < L; d += 0.9) { a += (q() - 0.5) * 0.9; x += Math.cos(a) * 0.9; z += Math.sin(a) * 0.9; P.push([x, z]); } for (const [w0, c] of [[1.7, 'rgba(14,9,7,0.5)'], [0.75, 'rgba(150,34,6,0.75)'], [0.3, 'rgba(255,128,24,1)']]) for (let i = 1; i < P.length; i++) { g.lineWidth = w0 * (1 - i / P.length * 0.75); g.strokeStyle = c; g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); } }
  function crack(g, q, x, z, a, L, wd, dep) { const P = [[x, z]]; for (let d = 0; d < L; d += 1.6) { a += (q() - 0.5) * 0.7; x += Math.cos(a) * 1.6; z += Math.sin(a) * 1.6; P.push([x, z]); if (dep && q() < 0.2) crack(g, q, x, z, a + (q() > 0.5 ? 1 : -1) * (0.5 + q() * 0.7), L * 0.35, wd * 0.6, dep - 1); } for (const [w0, c] of [[wd * 4, 'rgba(206,232,244,0.16)'], [wd, 'rgba(244,251,254,0.72)']]) for (let i = 1; i < P.length; i++) { g.lineWidth = w0 * (1 - i / P.length * 0.7); g.strokeStyle = c; g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); } }

  // ---------- 마무리: 관중 · 광고판 · 철망 · 전광판 · 먼 산 · 용암 폭포 (저마다 메시 하나) ----------
  const quads = (L, fn) => { const pos = [], uv = [], nor = [], ph = [], idx = []; L.forEach((q, i) => { const o = fn(q, i), b = pos.length / 3; for (let k = 0; k < 4; k++) { pos.push(...o.p[k]); uv.push(...o.uv[k]); nor.push(...o.n); ph.push(k > 1 ? o.ph || 0 : -1); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(ph, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g; };
  const flat = (x, y, z, hw, hh, dir, tilt = 0) => { const c = Math.cos(dir), s = Math.sin(dir), dy = Math.cos(tilt) * hh, dv = Math.sin(tilt) * hh; return { n: [s, 0, c], p: [[x - c * hw + s * dv, y - dy, z + s * hw + c * dv], [x + c * hw + s * dv, y - dy, z - s * hw + c * dv], [x + c * hw - s * dv, y + dy, z - s * hw - c * dv], [x - c * hw - s * dv, y + dy, z + s * hw - c * dv]] }; };
  const tex = (cv, wrap) => { const t = new THREE.CanvasTexture(cv); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; A.tex.push(t); return t; };
  const canvas = (W2, H2) => { const c = document.createElement('canvas'); c.width = W2; c.height = H2; return c; };
  function crowdTex() {   // 8m × 1.25m 짜리 관중 네 줄: 어깨 · 머리 · 머리카락 · 든 팔 · 응원 도구
    const c = canvas(1024, 640), g = c.getContext('2d'), q = rng(515), cold = M.layout === 'icelake', SH = cold ? ['#7a2f2a', '#2c4a6e', '#c9c3b2', '#3d5a45', '#c98a2e', '#4a3f5e', '#26323a', '#a8b6c0'] : ['#b8352c', '#2f5a8a', '#e0b040', '#3a7a4a', '#d8d0c0', '#6a3f7a', '#2a2d33', '#d0762e', '#5a9ab8'], SK = ['#e8b996', '#c98f66', '#8d5b3c', '#f0c9a8', '#a87048'], HR = ['#1c1613', '#3a2618', '#6b4a2a', '#111', '#8a6a3c', '#4a4a4e'];
    for (let row = 0; row < 4; row++) { const y0 = row * 160, by = y0 + 158; g.save(); g.beginPath(); g.rect(0, y0, 1024, 160); g.clip(); for (let i = 0; i < 15; i++) { if (q() < 0.07) continue; const x = 34 + i * 68.3 + (q() - 0.5) * 12, h = 78 + q() * 16, s = SH[Math.floor(q() * SH.length)], k = SK[Math.floor(q() * 5)], up = q(); const hy = by - h; g.fillStyle = s; g.beginPath(); g.moveTo(x - 27, by); g.quadraticCurveTo(x - 29, hy + 14, x - 12, hy + 8); g.lineTo(x + 12, hy + 8); g.quadraticCurveTo(x + 29, hy + 14, x + 27, by); g.fill(); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - 28, by - 30, 56, 30); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x - 22, hy + 12, 14, 40);
      if (up > 0.62) { g.strokeStyle = s; g.lineWidth = 11; g.lineCap = 'round'; for (const d of up > 0.8 ? [-1, 1] : [1]) { g.beginPath(); g.moveTo(x + d * 20, hy + 22); g.lineTo(x + d * 29, hy - 10); g.stroke(); g.fillStyle = k; g.beginPath(); g.arc(x + d * 30, hy - 20, 6.5, 0, TAU); g.fill(); } if (up > 0.93) { g.fillStyle = ['#ffd24a', '#f2efe6', '#5ad0ff'][i % 3]; g.fillRect(x - 32, hy - 46, 64, 24); g.fillStyle = '#20262c'; g.fillRect(x - 24, hy - 38, 48, 4); g.fillRect(x - 18, hy - 31, 36, 4); } }
      g.fillStyle = k; g.fillRect(x - 6, hy, 12, 12); g.beginPath(); g.ellipse(x, hy - 9, 12.5, 15, 0, 0, TAU); g.fill(); g.fillStyle = cold && q() > 0.4 ? SH[Math.floor(q() * SH.length)] : HR[Math.floor(q() * 6)]; g.beginPath(); g.ellipse(x, hy - 14, 13.5, 12, 0, Math.PI, TAU); g.fill(); if (q() > 0.6) g.fillRect(x - 14, hy - 15, 28, 5); g.fillStyle = 'rgba(30,20,16,0.75)'; g.fillRect(x - 6, hy - 9, 3, 3); g.fillRect(x + 3, hy - 9, 3, 3); } g.restore(); }
    return tex(c);
  }
  function boardTex() {
    const c = canvas(1024, 512), g = c.getContext('2d'), q = rng(99);
    const L = { bowl: [['LAST DROP DERBY', '#12161a', '#ffc42a'], ['볼트 타이어', '#d8322a', '#ffffff'], ['드롭 소다', '#1f7ab8', '#f4fbff'], ['쾅! 자동차 보험', '#f2efe6', '#1d3a5c'], ['CRASH BOWL', '#ffc42a', '#17181a'], ['렌치 정비소', '#1d5a3a', '#e9ffd8'], ['니트로 제로', '#3a1d5a', '#7af0ff'], ['헬멧은 필수', '#e8792a', '#1a1412']],
      quarry: [['위험 · 용암', '#e9b62c', '#17130e'], ['제3 갱도', '#2a2c2e', '#e9b62c'], ['안전모 착용', '#1f5a34', '#f2f7ee'], ['발파 구역', '#b8352c', '#fff3e0'], ['낙석 주의', '#e9b62c', '#17130e'], ['광석 야적장', '#2c4a6a', '#eef4f8'], ['작업 중 · 접근 금지', '#c8612a', '#17100a'], ['점검 완료', '#d8d4c8', '#23282c']],
      icelake: [['얼음 얇음!', '#d8322a', '#ffffff'], ['부두', '#2c4a6a', '#eef6fb'], ['얼음낚시 대회', '#1f6a8a', '#f2fbff'], ['등대 가는 길', '#f2efe6', '#2c4a6a'], ['하키장', '#a8322a', '#ffffff'], ['따뜻한 코코아', '#5a3a28', '#ffe6c0'], ['썰매 대여', '#1f5a3a', '#f2f7ee'], ['눈보라 주의', '#e9b62c', '#1a1712']] }[M.layout];
    L.forEach(([t, bg, fg], i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 128; g.save(); g.beginPath(); g.rect(x, y, 512, 128); g.clip(); g.fillStyle = bg; g.fillRect(x, y, 512, 128); const s = g.createLinearGradient(x, y, x, y + 128); s.addColorStop(0, 'rgba(255,255,255,0.16)'); s.addColorStop(1, 'rgba(0,0,0,0.22)'); g.fillStyle = s; g.fillRect(x, y, 512, 128);
      if (M.layout === 'quarry' && /주의|위험|발파|금지/.test(t)) { g.fillStyle = '#17130e'; for (let k = -1; k < 12; k++) for (const yy of [0, 112]) { g.beginPath(); g.moveTo(x + k * 48, y + yy + 16); g.lineTo(x + k * 48 + 24, y + yy + 16); g.lineTo(x + k * 48 + 40, y + yy); g.lineTo(x + k * 48 + 16, y + yy); g.fill(); } }
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = 76; do { g.font = `900 ${f}px "Saira Condensed", "Noto Sans KR", "Malgun Gothic", sans-serif`; f -= 4; } while (g.measureText(t).width > 450 && f > 24); g.fillText(t, x + 256, y + 66); g.strokeStyle = fg; g.globalAlpha = 0.55; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, 496, 112); g.globalAlpha = 1;
      for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${q() > 0.5 ? '40,28,18' : '210,200,184'},${q() * 0.2})`; g.fillRect(x + q() * 512, y + q() * 128, 2 + q() * 26, 1 + q() * 3); } g.restore(); });
    return tex(c);
  }
  function finish() {
    const add = (m) => { m.matrixAutoUpdate = false; m.updateMatrix(); w.objects.add(m); return m; }, ut = { value: 0 }; let last = '';
    if (crowd.length) {
      const g = quads(crowd, ([x, y, z, hw, d], i) => { const o = flat(x, y + 0.6, z, hw, 0.62, d), k = (i * 7) % 4, u = ((i * 0.37) % 1), v = 1 - (k + 1) / 4; o.uv = [[u, v], [u + hw / 4, v], [u + hw / 4, v + 0.25], [u, v + 0.25]]; o.ph = 1 + ((i * 2.399) % 6.28); return o; });
      const t = crowdTex(); t.wrapS = THREE.RepeatWrapping; const mt = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide });
      mt.onBeforeCompile = (s) => { s.uniforms.uT = ut; s.vertexShader = 'attribute float aPh; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y += max(0.0, sin(uT * 5.2 + aPh * 3.7)) * 0.12 * step(0.0, aPh);'); };
      const m = new THREE.Mesh(g, mt); m.receiveShadow = false; add(m);
    }
    if (boards.length) add(new THREE.Mesh(quads(boards, ([x, y, z, hw, hh, d, c, tl]) => { const o = flat(x, y, z, hw, hh, d, tl), u = (c % 2) * 0.5, v = 1 - (Math.floor(c / 2) + 1) * 0.25; o.uv = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.25], [u, v + 0.25]]; return o; }), new THREE.MeshLambertMaterial({ map: boardTex(), side: THREE.DoubleSide })));
    if (fence.length) {
      const c = canvas(64, 64), g = c.getContext('2d'); g.strokeStyle = 'rgba(178,186,192,0.95)'; g.lineWidth = 3.4; for (const [a, b, d, e] of [[0, 0, 64, 64], [64, 0, 0, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }
      const m = new THREE.Mesh(quads(fence, ([x0, z0, x1, z1, y, h]) => { const L = Math.hypot(x1 - x0, z1 - z0) / 0.32, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz); return { n: [dz / l, 0, -dx / l], p: [[x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0]], uv: [[0, 0], [L, 0], [L, h / 0.32], [0, h / 0.32]] }; }), new THREE.MeshLambertMaterial({ map: tex(c, true), transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; add(m);
    }
    if (A.scr) {   // 전광판: 점수가 바뀔 때만 다시 그림
      const c = canvas(512, 300), g = c.getContext('2d'), t = tex(c), m = add(new THREE.Mesh(quads(A.scr, ([x, y, z, hw, hh, d]) => { const o = flat(x, y, z, hw, hh, d); o.uv = [[0, 0], [1, 0], [1, 1], [0, 1]]; return o; }), new THREE.MeshBasicMaterial({ map: t, fog: false })));
      A.score = (s, goal) => { const k = s[0] + ':' + s[1] + ':' + goal; if (k === last) return; last = k; g.fillStyle = '#07090c'; g.fillRect(0, 0, 512, 300); for (const [i, x, a, b] of [[0, 0, '#1d56b8', '#0a1f48'], [1, 256, '#c23a2e', '#48120d']]) { const q = g.createLinearGradient(0, 60, 0, 300); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x + 6, 66, 244, 228); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px "Saira Condensed", "Arial Narrow", sans-serif'; g.fillText(String(s[i]), x + 128, 176); g.font = '800 28px "Noto Sans KR", "Malgun Gothic", sans-serif'; g.fillText(i ? '레드' : '블루', x + 128, 268); } g.fillStyle = '#ffc42a'; g.font = '900 40px "Saira Condensed", "Arial Narrow", sans-serif'; g.fillText('CRASH BOWL · ' + goal, 256, 36); g.fillStyle = 'rgba(0,0,0,0.24)'; for (let y = 0; y < 300; y += 4) g.fillRect(0, y, 512, 1.5); t.needsUpdate = true; };
      A.score([0, 0], 30); m.castShadow = false;
    }
    // 먼 산 (안개에 다 묻히지 않게 안개를 62%까지만) — 채석장: 검은 산 + 연기 나는 화산 · 호수: 눈 덮인 산맥 · 크래시 볼: 도시 불빛 언덕
    {
      const K = M.layout, n = makeNoise(mulberry32(K === 'quarry' ? 91 : K === 'icelake' ? 92 : 93)), SEG = 120, ROW = 6, R0 = 214 + EX, R1 = 262 + EX, pos = [], col = [], idx = [], cc = new THREE.Color(), c2 = new THREE.Color();
      const P = K === 'icelake' ? { h: 78, lo: 0x6f8496, hi: 0xf4f8fc, snow: 0.34 } : K === 'quarry' ? { h: 66, lo: 0x2e2623, hi: 0x54453c, snow: 9 } : { h: 26, lo: 0x4a5a42, hi: 0x6a7a58, snow: 9 };
      for (let i = 0; i <= SEG; i++) { const a = i / SEG * TAU, cx = Math.cos(a), cz = Math.sin(a); let H0 = P.h * (0.42 + Math.abs(n(cx * 2.1 + 5, cz * 2.1)) * 0.9 + Math.abs(n(cx * 6, cz * 6 + 3)) * 0.42); let vol = 0; if (K === 'quarry') for (const va of [0.9, 0.9 + Math.PI]) { const d = Math.abs(Math.atan2(Math.sin(a - va), Math.cos(a - va))); vol = Math.max(vol, clamp(1 - d / 0.42, 0, 1)); } if (vol) H0 = Math.max(H0, Math.min(112, 40 + vol * 96));
        for (let j = 0; j <= ROW; j++) { const t = j / ROW, y = H0 * Math.pow(t, 1.25) * (1 + (j && j < ROW ? n(cx * 9 + j, cz * 9) * 0.22 : 0)), rr = lerp(R0, R1, t) + n(cx * 7, cz * 7 + j) * 9; pos.push(cx * rr, G0 - 6 + y, cz * rr); cc.setHex(P.lo).lerp(c2.setHex(P.hi), clamp((y / P.h - P.snow * (0.8 + n(cx * 14, cz * 14 + j) * 0.7)) * 5, 0, 1)); if (P.snow > 1) cc.setHex(P.lo).lerp(c2, t * 0.8); cc.multiplyScalar(0.86 + n(cx * 22, cz * 22 + j * 2) * 0.34); if (vol > 0.72 && t > 0.5) cc.lerp(c2.setHex(0xff6a1a), clamp((t - 0.5) * 2, 0, 1) * clamp(Math.sin(a * 90) * 1.6 - 0.2, 0, 1)); col.push(cc.r, cc.g, cc.b); } }
      for (let i = 0; i < SEG; i++) for (let j = 0; j < ROW; j++) { const a = i * (ROW + 1) + j, b = a + ROW + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose();
      const mt = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mt.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', 'fogFactor = min(fogFactor, 0.62);\n  gl_FragColor.rgb = mix(')); };
      const m = add(new THREE.Mesh(f, mt)); m.frustumCulled = false;
    }
    if (A.falls) {   // 절벽을 타고 흐르는 용암 (담 밖 — 보이기만): 땅을 따라 붙은 띠 · 용암 재질을 웅덩이와 같이 씀
      const V = []; for (const [t, k, wd] of A.falls) for (const s of [1, -1]) { const n = 80, dm = 0.62, ns = t === -1 || t === 1, P = (u, m) => { const x = ns ? t * (R + m) : t + u, z = ns ? k + u : R + m; return [x * s, heightAt(x * s, z * s) + 0.5, z * s]; }; for (let i = 0; i < n; i++) { const m0 = 2 + i * dm, m1 = m0 + dm, ww = (q) => wd * (0.36 + 0.13 * Math.sin(q * 0.31 + k) + 0.05 * Math.sin(q * 0.83) + Math.max(0, 1 - q / 9) * 0.3), w0 = ww(i), w1 = ww(i + 1); for (let j = 0; j < 4; j++) { const u0 = j / 2 - 1, u1 = (j + 1) / 2 - 1, a = P(u0 * w0, m0), b = P(u1 * w0, m0), c = P(u1 * w1, m1), d = P(u0 * w1, m1); V.push(...a, ...b, ...c, ...a, ...c, ...d); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, DFX.poolMat('lava')); m.userData.keep = true; add(m);
    }
    if (A.beamAt) { const mt = new THREE.MeshBasicMaterial({ color: 0xfff2c0, vertexColors: true, transparent: true, opacity: (TIMES[SETTINGS.time] || {}).sunI > 1 ? 0.05 : 0.15, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }), g = new THREE.Group(); for (const s of [0, Math.PI]) { const q = new THREE.CylinderGeometry(9, 0.7, 90, 14, 3, true).rotateX(Math.PI / 2).translate(0, 0, 45), p = q.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.pow(1 - p.getZ(i) / 90, 1.4); c.push(k, k, k); } q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.add(new THREE.Mesh(q.rotateX(0.1).rotateY(s), mt)); } g.position.set(...A.beamAt); w.objects.add(g); A.lamp = g; }
    A.tick = (t) => { ut.value = t; if (A.lamp) A.lamp.rotation.y = t * 0.55; };
  }
  // ---------- v45.5 넓힌 경기장의 바깥 띠: 장애물을 서로 15m 넘게 띄워 놓음 (두 반쪽이 같은 난수 → 180° 대칭) · 렌치 · 부스트 · 발사대도 띠에 더 ----------
  function ring(F, side) {
    const r = rng(5501 + EX * 17), q = rng(77 + side), B = R - EX - 10, S = [], K = M.layout, X1 = R - 13, Z1 = R - 27, far = (x, z, d) => S.every((s) => Math.hypot(s[0] - x, s[1] - z) > d && Math.hypot(s[0] + x, s[1] + z) > d);
    const spot = (d) => { for (let t = 0; t < 300; t++) { const x = (r() * 2 - 1) * X1, z = 7 + r() * (Z1 - 7); if ((Math.abs(x) < B && z < B - 6) || !far(x, z, d)) continue; S.push([x, z]); return [x, z]; } return null; };
    const ROCKC = 0x5a4f46, big = (x, z, s, cols) => { for (let i = 0; i < 3; i++) F.geo(lump(q, s * (0.8 + q() * 0.4), s * (0.6 + q() * 0.4), s * (0.8 + q() * 0.4), 1, K === 'icelake' ? 0.24 : 0.45), x + (i - 1) * s * 0.55, s * 0.3, z + (q() - 0.5) * s * 0.5, cols[i % cols.length], q() * 6); wallBox(F, x - s * 1.2, z - s * 0.85, x + s * 1.2, z + s * 0.85, s * 0.8); };
    const pair = (kind, x, z, a, h, col) => { for (const [u, v] of [[-0.8, 0], [0.7, 0.4], [-0.1, 1.3]]) prop(F, side, kind, x + u - a, z + v - a, x + u + a, z + v + a, h, col); };
    const L = K === 'bowl' ? [(x, z) => wreck(F, x, z, r() * 1.4, CARS[Math.floor(r() * 8)], q), (x, z) => bars(F, side, x - 6, x + 6, z, 4, 0x9a968c), (x, z) => pair('tire', x, z, 0.6, 1.0, 0x1e1f21), (x, z) => container(F, x - 6.1, z - 1.25, x + 6.1, z + 1.25, 1, [[0x2f5a8a, 0x9a4a34, 0x4a6b4a][Math.floor(r() * 3)]]), (x, z) => barsZ(F, side, x, z - 5, z + 5, 4, 0x9a968c), (x, z) => wreck(F, x, z, r() * 1.4, CARS[Math.floor(r() * 8)], q, { van: true }), (x, z) => pair('drum', x, z, 0.34, 0.95, 0xb8352c)]
      : K === 'quarry' ? [(x, z) => big(x, z, 3.2, [0x3b3430, ROCKC, 0x2c2724]), (x, z) => pair('rock', x, z, 0.75, 1.1, ROCKC), (x, z) => bars(F, side, x - 5, x + 5, z, 3, 0x8a8178), (x, z) => pair('drum', x, z, 0.34, 0.95, 0xb8352c), (x, z) => big(x, z, 2.4, [ROCKC, 0x3b3430]), (x, z) => barsZ(F, side, x, z - 5, z + 5, 3, 0x8a8178)]
        : [(x, z) => big(x, z, 2.8, [0xeef3f8, 0xd8e2ec]), (x, z) => pair('snow', x, z, 0.55, 1.7, 0xeef3f8), (x, z) => bars(F, side, x - 5, x + 5, z, 3, 0xa4cfe4, 'ice', 1), (x, z) => big(x, z, 2.1, [0xeef3f8, 0xd8e2ec]), (x, z) => barsZ(F, side, x, z - 5, z + 5, 3, 0xa4cfe4, 'ice', 1)];
    for (let i = 0; i < EX / 12; i++) { const p = spot(24); if (p) dpick(F, p[0], p[1]); const b = spot(24); if (b) dpad(F, b[0], b[1]); } if (EX >= 24) { const p = spot(26); if (p) jpad(F, p[0], p[1]); }
    for (let i = 0; i < EX * 0.75; i++) { const p = spot(15); if (!p) break; L[i % L.length](p[0], p[1]); }
    paint(side, (g) => { const u = rng(911 + side), c = { bowl: ['rgba(46,33,22,', 0.32], quarry: ['rgba(24,19,16,', 0.36], icelake: ['rgba(232,243,249,', 0.45] }[K]; track(g, u, EX * 4, 1.5, 0.24, c[0], c[1]); });
  }
  return { bowl, quarry, icelake, ring, finish };
}

// ---------- 경기장 바닥 재질: 지형 메시 그대로 · 경기장 안은 전체 그림(약 10cm/점) × 잔무늬 · 밖은 정점 색 × 잔무늬 ----------
//  채석장: 주황 틈은 스스로 빛남 · 절벽엔 지층 줄 / 빙판: 비스듬히 볼수록 하늘(안개 색)이 비침
function derbyGroundMat(w) {
  const A = w.arena, F = A.floor, K = F.kind, E = F.R + 1.5, S = SETTINGS.quality === 'low' ? 1024 : 2048, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'), r = mulberry32(2207), base = { bowl: '#8d7154', quarry: '#4b423b', icelake: '#86b6d0' }[K]; g.fillStyle = base; g.fillRect(0, 0, S, S); const k = S / (2 * E);
  g.setTransform(k, 0, 0, k, S / 2, S / 2);
  const tone = { bowl: ['rgba(66,48,34,', 'rgba(176,146,110,'], quarry: ['rgba(26,21,18,', 'rgba(104,92,80,'], icelake: ['rgba(60,122,160,', 'rgba(190,220,236,'] }[K];
  for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * 2 * E, z = (r() - 0.5) * 2 * E, R = 3 + r() * 15, q = g.createRadialGradient(x, z, 0, x, z, R), a = 0.06 + r() * 0.13, c = tone[i & 1]; q.addColorStop(0, c + a + ')'); q.addColorStop(1, c + '0)'); g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); }
  if (K === 'bowl') { g.strokeStyle = 'rgba(70,52,38,0.34)'; for (const [a, b, l] of [[70, 66, 22], [70, 66, 13], [34, 32, 12]]) { g.lineWidth = l; g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, TAU); g.stroke(); } }
  for (const [side, fn] of F.draw) { g.save(); if (side) g.rotate(Math.PI); fn(g); g.restore(); }
  // 잔무늬 (이어지는 한 장): 흙 · 자갈 · 서리
  const D = 512, dc = document.createElement('canvas'); dc.width = dc.height = D; const d = dc.getContext('2d'), im = d.createImageData(D, D), lat = (n) => { const v = new Float32Array(n * n); for (let i = 0; i < n * n; i++) v[i] = r(); return (x, y) => { const X = x / D * n, Y = y / D * n, i = Math.floor(X), j = Math.floor(Y), a = smoothstep01(X - i), b = smoothstep01(Y - j); return lerp(lerp(v[(j % n) * n + i % n], v[(j % n) * n + (i + 1) % n], a), lerp(v[((j + 1) % n) * n + i % n], v[((j + 1) % n) * n + (i + 1) % n], a), b); }; }, L = [lat(8), lat(24), lat(64), lat(160)], W4 = K === 'icelake' ? [0.45, 0.3, 0.15, 0.1] : [0.2, 0.25, 0.27, 0.28];
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) { let s = 0; for (let i = 0; i < 4; i++) s += L[i](x, y) * W4[i]; const q = clamp(128 + (s - 0.5) * (K === 'icelake' ? 150 : 260), 0, 255), o = (y * D + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = q; im.data[o + 3] = 255; }
  d.putImageData(im, 0, 0);
  const wrap = (x, y, R, fn) => { for (const ox of [0, x < R ? D : x > D - R ? -D : 0]) for (const oy of [0, y < R ? D : y > D - R ? -D : 0]) { fn(x + ox, y + oy); if (!oy && y >= R && y <= D - R) break; } };
  if (K === 'icelake') for (let i = 0; i < 90; i++) { const x = r() * D, y = r() * D, a = r() * TAU, l = 20 + r() * 90; d.strokeStyle = `rgba(255,255,255,${0.1 + r() * 0.3})`; d.lineWidth = 0.6 + r(); wrap(x, y, 110, (X, Y) => { d.beginPath(); d.moveTo(X, Y); d.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); d.stroke(); }); }
  else for (let i = 0; i < (K === 'quarry' ? 900 : 420); i++) { const x = r() * D, y = r() * D, s = 1 + r() * r() * (K === 'quarry' ? 9 : 5), v = 70 + r() * 130, a = r() * 3; wrap(x, y, 12, (X, Y) => { d.fillStyle = 'rgba(0,0,0,0.35)'; d.beginPath(); d.ellipse(X + s * 0.25, Y + s * 0.3, s, s * 0.75, a, 0, TAU); d.fill(); d.fillStyle = `rgb(${v},${v},${v})`; d.beginPath(); d.ellipse(X, Y, s, s * 0.75, a, 0, TAU); d.fill(); }); }
  const mac = new THREE.CanvasTexture(cv), det = new THREE.CanvasTexture(dc); mac.anisotropy = 4; det.wrapS = det.wrapT = THREE.RepeatWrapping; det.anisotropy = 4; A.tex.push(mac, det);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.dMac = { value: mac }; s.uniforms.dDet = { value: det };
    s.vertexShader = 'varying vec3 dW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  dW = position;');
    s.fragmentShader = 'varying vec3 dW; uniform sampler2D dMac; uniform sampler2D dDet;\n' + s.fragmentShader.replace('#include <color_fragment>', `
  float dIn = step(max(abs(dW.x), abs(dW.z)), ${E.toFixed(2)}); vec2 dq = dW.xz + dW.y * vec2(0.62, 0.48) * (1.0 - dIn);
  float d1 = texture2D(dDet, dq * 0.21).r, d2 = texture2D(dDet, dq.yx * 0.043 + 0.31).r;
  vec3 dM = texture2D(dMac, vec2(dW.x, -dW.z) / ${(2 * E).toFixed(2)} + 0.5).rgb, dC = mix(vColor, dM, dIn); float dK = (0.52 + d1 * 0.96) * (0.72 + d2 * 0.56);
  ${K === 'icelake' ? 'float dI = dIn * smoothstep(0.05, 0.2, dM.b - dM.r); dK = mix(1.0, dK, 0.45); ' : ''}${K === 'quarry' ? 'dC *= mix(0.78 + 0.34 * smoothstep(0.2, 0.8, 0.5 + 0.5 * sin(dW.y * 2.1 + d2 * 5.0)), 1.0, dIn); float dG = dIn * smoothstep(0.16, 0.55, dM.r - dM.b); ' : ''}
  diffuseColor.rgb *= dC * dK;`)
      .replace('#include <fog_fragment>', `${K === 'icelake' ? '#ifdef USE_FOG\n  vec3 dV = normalize(cameraPosition - dW); float dF = pow(1.0 - clamp(dV.y, 0.0, 1.0), 4.0); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor * (0.9 + d1 * 0.2), dI * (0.1 + 0.62 * dF));\n  #endif' : ''}${K === 'quarry' ? 'gl_FragColor.rgb += dM * dG * 0.85;' : ''}
  #include <fog_fragment>`);
  };
  m.customProgramCacheKey = () => 'derbyG-' + K + F.R; return m;   // F.R: 넓힌 경기장은 셰이더 속 크기 숫자가 다르다
}
