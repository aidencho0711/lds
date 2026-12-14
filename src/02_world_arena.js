// ============================================================
// 02_world_arena.js — v22 데스매치·대결 아레나 3곳 추가: 녹슨 공장 · 모래 사원 · 골목 마을
//  모두 컨테이너 야드(02_world.js buildArena)와 같은 72×72m(담 안 ±36m) · 같은 틀:
//   남쪽(z+) = 0팀(블루) 출발 구역, 북쪽(z-) = 1팀(레드). 반쪽을 짓고 원점 기준 180° 돌려 한 번 더 지어 어느 팀도 유리하지 않게
//   출발 구역 앞 가림벽(틈 3곳 + 틈 뒤 차단벽) · 출발 지점 팀마다 16곳 · 미니맵 사각형(w.mapRects) · 지역 이름(w.pois)
//  봇 길찾기(03_nav.js)는 1m 격자 + 지면 높이라 2층·제단 위는 사람(과 물리로 올라간 봇)만 — 바닥 길은 세 갈래로 이어지게 둔다
//  generateWorld 가 MAPS[id].layout 이 있는 아레나에서 K(지형 도구)를 넘겨 부른다
// ============================================================
function buildArenaLayout(K) {
  const { w, M, frame, addBox, addRamp, PAL, DOOR, WIN, buildHouse, buildCar, getBatch } = K;
  const G0 = heightAt(0, 0), A = w.arena = { half: M.wall || 36, spawns: [[], []], G0, props: [] };
  w.mapRects = [];
  const P = HTX.P, T = (pat, o) => Object.assign({ mat: 'tex', pat: P[pat] }, o || {});
  const halves = [frame(0, 0, 0, G0), frame(0, 0, 2, G0)];
  const rect = (F, x0, z0, x1, z1) => { const a = F.pt(x0, z0), b = F.pt(x1, z1); w.mapRects.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); };
  const poi = (F, name, x, z, r) => { const p = F.pt(x, z); w.pois.push({ type: 'arena', name, x: p[0], z: p[1], r: r || 6, h: G0 }); };
  // 둥근 물체(탱크·기둥·통): 보이는 원기둥 + 충돌은 상자 3개(정사각 + 십자)로 원에 가깝게
  const cyl = (F, x, z, r, y0, y1, col, o) => {
    F.geo(new THREE.CylinderGeometry(r, r, y1 - y0, Math.max(10, Math.round(r * 9))), x, (y0 + y1) / 2, z, col);
    if (o && o.noCollide) return;
    const bs = []; for (const [a, b] of [[0.7, 0.7], [0.93, 0.4], [0.4, 0.93]]) { const q = F.box(x - r * a, y0 - 0.3, z - r * b, x + r * a, y1, z + r * b, col, { invisible: true }); if (q) bs.push(q); }
    return bs;   // v36 크래시 볼 가운데 기둥: 상자에 표시 (차가 박으면 튕겨 나감)
  };
  // 눕힌 원기둥(관·쓰러진 기둥): ax 'x' 또는 'z' 방향, 충돌은 상자 하나
  const log = (F, ax, a0, a1, c, r, y, col, noCol) => {
    const g = new THREE.CylinderGeometry(r, r, a1 - a0, 14); if (ax === 'x') g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
    const m = (a0 + a1) / 2;
    if (ax === 'x') { F.geo(g, m, y, c, col); if (!noCol) F.box(a0, -0.3, c - r, a1, y + r * 0.95, c + r, col, { invisible: true }); }
    else { F.geo(g, c, y, m, col); if (!noCol) F.box(c - r, -0.3, a0, c + r, y + r * 0.95, a1, col, { invisible: true }); }
  };
  // 계단 경사로: 로컬 ax 축 구간 [l0,l1] 을 따라 h0→h1 로 오름(dirL=+1 이면 + 쪽이 높음), 옆 폭은 [m0,m1]
  //  보이는 계단 + 아래 받침(옆에서 못 지나가게) — 컨테이너 야드 전망대 경사로와 같은 방식 (반쪽 틀은 회전 0·2 뿐)
  const stairs = (F, ax, l0, l1, m0, m1, h0, h1, dirL, col) => {
    const p0 = ax === 'x' ? F.pt(l0, m0) : F.pt(m0, l0), p1 = ax === 'x' ? F.pt(l1, m1) : F.pt(m1, l1), dirW = F.rot === 2 ? -dirL : dirL;
    addRamp(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), G0 + h0, G0 + h1, ax, dirW);
    const dh = h1 - h0, n = Math.max(5, Math.round(dh / 0.28)), L = l1 - l0;
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n, y = h0 + dh * (dirL > 0 ? t1 : 1 - t0), yb = h0 + dh * (dirL > 0 ? t0 : 1 - t1) - 0.08, a = l0 + L * t0, b = l0 + L * t1;
      if (ax === 'x') { F.box(a, h0 - 0.05, m0, b, y, m1, col, { noCollide: true }); if (yb > h0 + 0.3) F.box(a, h0 - 0.5, m0, b, yb, m1, col, { invisible: true }); }
      else { F.box(m0, h0 - 0.05, a, m1, y, b, col, { noCollide: true }); if (yb > h0 + 0.3) F.box(m0, h0 - 0.5, a, m1, yb, b, col, { invisible: true }); }
    }
  };
  const crate = (F, x, z, n, c1 = 0x7a5c35, c2 = 0x8a6a3f) => { for (let k = 0; k < n; k++) F.box(x - 0.65, -0.3 + (k ? 0.3 : 0) + k * 1.3, z - 0.65, x + 0.65, 1.3 * (k + 1), z + 0.65, k ? c2 : c1); rect(F, x - 0.65, z - 0.65, x + 0.65, z + 0.65); };
  // 반쪽 틀 기준 집: 로컬 (x,z) 에, 현관이 로컬 face('e' 동 · 'w' 서 · 'n' 가운데 쪽) 를 보게
  const house = (F, x, z, wd, dp, floors, face, o) => {
    const rr = { n: 0, e: 3, s: 2, w: 1 }[face], p = F.pt(x, z), HF = frame(p[0], p[1], (rr + F.rot) % 4, G0);
    buildHouse(HF, wd, dp, floors, o.pal, o);
    const ew = face === 'e' || face === 'w', hx = (ew ? dp : wd) / 2, hz = (ew ? wd : dp) / 2;
    rect(F, x - hx, z - hz, x + hx, z + hz);
  };
  // 공통: 바깥 담(높이 H) · 출발 구역 바닥 · 출발 지점 16곳 · 가림벽(틈 3곳)과 틈 뒤 차단벽
  const shell = (F, side, S) => {
    const H = S.wallH || 5, wo = S.wallO;
    F.box(-37.2, -1, 36, 37.2, H, 37.2, S.wall, wo); F.box(-37.2, H, 36, 37.2, H + 0.3, 37.2, S.trim);
    F.box(-37.2, -1, 0, -36, H, 36, S.wall, wo); F.box(-37.2, H, 0, -36, H + 0.3, 36, S.trim);
    F.box(36, -1, 0, 37.2, H, 36, S.wall, wo); F.box(36, H, 0, 37.2, H + 0.3, 36, S.trim);
    F.box(-36, -0.2, 25.4, 36, 0.03, 36, S.team[side], { noCollide: true });
    for (const [a, b] of [[-36, -22], [-16, -4], [4, 16], [22, 36]]) { F.box(a, -0.5, 24.75, b, S.barH, 25.25, S.bar, S.barO); F.box(a, S.barH, 24.7, b, S.barH + 0.15, 25.3, S.trim); rect(F, a, 24.75, b, 25.25); }
    for (const [a, b] of [[-2.8, 2.8], [-20.8, -17.2], [17.2, 20.8]]) { F.box(a, -0.5, 28.2, b, S.blockH || S.barH, 28.7, S.block || S.bar, S.blockO || S.barO); rect(F, a, 28.2, b, 28.7); }
    for (const z of [30.5, 33.5]) for (const x of [-31, -26, -14, -9, 9, 14, 26, 31]) { const q = F.pt(x, z); A.spawns[side].push({ x: q[0], z: q[1], yaw: side ? 0 : Math.PI }); }
    rect(F, -37.2, 36, 37.2, 37.2); rect(F, -37.2, 0, -36, 37.2); rect(F, 36, 0, 37.2, 37.2);
    poi(F, side ? '레드 출발' : '블루 출발', 0, 31, 6);
  };

  // ---------- 녹슨 공장: 가운데 지붕 작업장(프레스·컨베이어) · 서쪽 저장 탱크 · 동쪽 2층 사무동 · 지게차·팔레트 ----------
  function factory(F, side) {
    const STEEL = 0x5b6168, YEL = 0xc9a227, CONC = 0x8d8a83, PIPE = 0x6f7f86, TANK = 0xb9b4a8, DARK = 0x3f4448;
    shell(F, side, { wall: 0x857a6e, wallO: T('metal'), trim: 0x4b4640, bar: 0x6d747a, barO: T('metal'), barH: 2.6, block: 0x7d6f63, blockO: T('metal'), team: [0x6f7a84, 0x86716c] });
    // 가운데 작업장: 지붕(높이 6.2m) · 기둥 · 지붕 보 · 크레인 레일
    F.box(-13.4, 6.2, 0, 13.4, 6.5, 6.8, 0x50565c, T('metal'));
    for (const x of [-13, -6.5, 6.5, 13]) F.box(x - 0.25, -0.3, 6.1, x + 0.25, 6.2, 6.6, STEEL);
    F.box(-13.4, 5.75, 3.25, 13.4, 6.2, 3.55, STEEL, { noCollide: true }); F.box(-13.4, 5.3, 0.4, 13.4, 5.55, 0.7, YEL, { noCollide: true });
    F.box(-1.2, 4.6, 0.25, 1.2, 5.3, 0.85, YEL, { noCollide: true }); F.box(-0.08, 2.9, 0.47, 0.08, 4.6, 0.63, 0x2b2b2b, { noCollide: true });   // 크레인 갈고리
    // 프레스 기계(완전 엄폐) · 컨베이어(낮은 엄폐, 넘기 가능) · 작업대
    F.box(-9.7, -0.3, 1.2, -5.3, 0.25, 4.8, YEL, { noCollide: true });
    F.box(-9.5, -0.3, 1.4, -5.5, 2.7, 4.6, 0x6b7076, T('metal')); F.box(-8.2, 2.7, 2.3, -6.8, 4.4, 3.7, 0x8a8f94, { noCollide: true }); F.box(-9.8, 4.4, 1.9, -5.2, 4.8, 4.1, 0x6b7076, { noCollide: true });
    F.box(-1.5, -0.3, 2.5, 8.5, 0.95, 3.5, DARK); for (let x = -1.2; x < 8.3; x += 0.7) F.box(x, 0.95, 2.55, x + 0.28, 1.04, 3.45, 0x8a8f94, { noCollide: true });
    F.box(1.6, 1.0, 2.6, 2.7, 1.8, 3.4, 0x7a5c35); F.box(5.1, 1.0, 2.6, 5.9, 1.5, 3.4, 0x8a6a3f);
    F.box(9.8, -0.3, 0.6, 12.2, 0.92, 1.8, 0x5a4a3a); F.box(10.2, 0.92, 0.8, 10.8, 1.25, 1.3, 0xb84a2a, { noCollide: true });
    rect(F, -9.5, 1.4, -5.5, 4.6); rect(F, -1.5, 2.5, 8.5, 3.5); rect(F, 9.8, 0.6, 12.2, 1.8);
    for (const x of [-13, -6.5, 6.5, 13]) rect(F, x - 0.25, 6.1, x + 0.25, 6.6);
    // 서쪽: 저장 탱크 두 개(사다리·받침) + 사이 배관 · 바닥 배관(낮은 엄폐) · 드럼통
    cyl(F, -28.5, 6.5, 3.3, -0.3, 7.4, TANK); F.geo(new THREE.CylinderGeometry(3.45, 3.45, 0.35, 28), -28.5, 7.45, 6.5, 0x8d8a83);
    F.box(-25.25, 0, 6.2, -25.05, 7.4, 6.8, STEEL, { noCollide: true });
    cyl(F, -20.5, 16, 2.4, -0.3, 5.4, 0xa9a397); F.geo(new THREE.CylinderGeometry(2.55, 2.55, 0.3, 24), -20.5, 5.45, 16, 0x8d8a83);
    log(F, 'z', 9.6, 13.6, -24.6, 0.32, 4.6, PIPE, true); F.box(-24.95, 0, 11.4, -24.25, 4.3, 11.8, STEEL, { noCollide: true });
    log(F, 'x', -34.2, -25.5, 21.5, 0.55, 0.58, PIPE); for (const x of [-33, -29.5, -26.5]) F.box(x - 0.2, -0.3, 20.8, x + 0.2, 0.3, 22.2, STEEL, { noCollide: true });
    for (const [x, z] of [[-15.4, 19.2], [-14.6, 19.8], [-15.5, 20.4], [-30.5, 15.5]]) cyl(F, x, z, 0.33, -0.3, 0.95, z > 20 ? 0x2f5a8a : 0x8a3a2a);
    F.box(-16.5, -0.3, 7.6, -14.06, 2.6, 13.7, PAL.container[side ? 4 : 1]);
    rect(F, -31.8, 3.2, -25.2, 9.8); rect(F, -22.9, 13.6, -18.1, 18.4); rect(F, -34.2, 21, -25.5, 22); rect(F, -16.5, 7.6, -14.06, 13.7);
    // 동쪽: 2층 사무동 (현관은 가운데 쪽, 2층 창으로 가운데를 내려다봄)
    house(F, 25.5, 12.5, 12, 8, 2, 'w', { pal: PAL.city[0], style: 'modern', flatRoof: true, tier: 'mid' });
    // 가운데 길: 지게차 · 팔레트 더미 · 콘크리트 방호벽(넘기 가능)
    F.box(11.8, -0.3, 16.6, 14.4, 1.45, 18.4, YEL); F.box(12.1, 1.45, 17.2, 13.5, 2.3, 18.2, 0x2d3438, { noCollide: true }); F.box(11.2, -0.3, 16.9, 11.8, 2.6, 17.1, DARK); F.box(11.2, -0.3, 17.9, 11.8, 2.6, 18.1, DARK); F.box(10.2, -0.3, 16.8, 11.2, 0.18, 18.2, 0x7d7f80);
    rect(F, 10.2, 16.6, 14.4, 18.4);
    crate(F, -11, 14, 2); crate(F, -9.7, 14.3, 1); crate(F, 3, 12.5, 1); crate(F, 4.3, 12.2, 2); crate(F, 9.5, 9, 1); crate(F, -3, 19.5, 2); crate(F, 16.5, 3, 1); crate(F, -4.2, 9.5, 1);
    F.box(-6.5, -0.3, 17, -1.5, 1.0, 17.6, CONC, T('concrete')); F.box(5.5, -0.3, 21.2, 10.5, 1.0, 21.8, CONC, T('concrete')); F.box(-13.5, -0.3, 21.4, -9.5, 1.0, 22, CONC, T('concrete'));
    rect(F, -6.5, 17, -1.5, 17.6); rect(F, 5.5, 21.2, 10.5, 21.8); rect(F, -13.5, 21.4, -9.5, 22);
    poi(F, '저장 탱크', -26, 10, 6); poi(F, '사무동', 25.5, 12.5, 6);
    if (!side) poi(F, '작업장', 0, 0, 9);
  }

  // ---------- 모래 사원: 가운데 2단 제단(계단 4곳 · 꼭대기 오벨리스크) · 서쪽 폐허 집 · 동쪽 기둥 회랑 · 야자나무 ----------
  function ruins(F, side) {
    const SA = 0xc8ad7f, SB = 0xb89c6e, SC = 0xd4bc90, STEP = 0xbfa475, sO = T('stone');
    shell(F, side, { wall: 0xc2a77c, wallO: sO, trim: 0x9e8560, bar: SA, barO: sO, barH: 2.8, block: SB, blockO: sO, blockH: 2.2, team: [0x9aa3a6, 0xab9384] });
    // 가림벽 틈 위 아치(머리 위 2.3m 부터)
    for (const [a, b] of [[-22, -16], [-4, 4], [16, 22]]) F.box(a, 2.35, 24.75, b, 2.8, 25.25, SA, sO);
    // 1) 제단: 1단(1.5m, 16×16m) · 2단(3m, 8×8m) · 계단 — 1단: 동쪽(x방향)·남서쪽(z방향) · 2단: 동쪽 (반대편은 180° 돌아 서쪽·북동쪽)
    F.box(-8, -0.3, 0, 8, 1.5, 8, SB, sO); F.box(-8.15, 1.5, 7.85, 8.15, 1.62, 8.15, SC, { noCollide: true });
    F.box(-4, 1.5, 0, 4, 3.0, 4, SA, sO); F.box(-4.12, 3.0, 3.88, 4.12, 3.1, 4.12, SC, { noCollide: true });
    stairs(F, 'x', 8, 13.4, 1.2, 4.6, 0, 1.5, -1, STEP);
    stairs(F, 'z', 8, 12.2, -6.6, -3.4, 0, 1.5, -1, STEP);
    stairs(F, 'x', 4, 6.9, 0.6, 3.2, 1.5, 3.0, -1, STEP);
    F.box(-0.7, 3.0, 0, 0.7, 6.4, 0.7, SA, sO);   // 오벨리스크 (반쪽씩 → 1.4m 정사각)
    if (!side) F.geo(new THREE.ConeGeometry(1.0, 1.1, 4).rotateY(Math.PI / 4), 0, 6.95, 0, SC);
    for (const [x, h] of [[-7.2, 2.3], [7.2, 1.0]]) F.box(x - 0.42, 1.5, 6.78, x + 0.42, 1.5 + h, 7.62, SC, sO);   // 1단 모서리 기둥(하나는 부서짐)
    rect(F, -8, 0, 8, 8); rect(F, 8, 1.2, 13.4, 4.6); rect(F, -6.6, 8, -3.4, 12.2);
    // 2) 서쪽 폐허 집 (지붕 없음, 두꺼운 돌벽: 창 구멍·무너진 남쪽 벽·동쪽 입구)
    F.wallX(5, -32, -22, -0.3, 3.3, 0.6, [{ a: -28.6, b: -26.8, lo: 1.3, hi: 2.4 }], SA, sO);
    F.wallZ(-22, 5.3, 14.7, -0.3, 2.9, 0.6, [{ a: 8.4, b: 10.6, lo: 0, hi: 2.9 }], SA, sO);
    F.wallZ(-32, 5.3, 14.7, -0.3, 3.1, 0.6, [{ a: 9.2, b: 10.8, lo: 1.3, hi: 2.4 }], SA, sO);
    F.wallX(15, -32, -22, -0.3, 1.25, 0.6, [{ a: -26.4, b: -24.2, lo: 0, hi: 1.25 }], SB, sO);
    F.box(-32.3, 3.3, 4.7, -28.4, 3.9, 5.3, SA, sO); F.box(-22.3, 2.9, 5.3, -21.7, 3.6, 7.6, SA, sO);   // 높이가 들쭉날쭉한 벽 윗단
    F.box(-30.8, -0.3, 11.6, -28.6, 0.75, 13.6, SB); F.box(-30.3, 0.75, 12.1, -29.2, 1.25, 13.0, SB, { noCollide: true });   // 무너진 돌 더미
    rect(F, -32.3, 4.7, -21.7, 5.3); rect(F, -32.3, 5.3, -31.7, 14.7); rect(F, -22.3, 5.3, -21.7, 14.7); rect(F, -32.3, 14.7, -21.7, 15.3);
    // 3) 동쪽 기둥 회랑: 두 줄 기둥(일부 부서짐) · 위 보 · 쓰러진 기둥(낮은 엄폐)
    const col = (x, z, h) => { F.box(x - 0.45, -0.3, z - 0.45, x + 0.45, h, z + 0.45, SC, sO); F.box(x - 0.6, -0.3, z - 0.6, x + 0.6, 0.3, z + 0.6, SB, { noCollide: true }); rect(F, x - 0.45, z - 0.45, x + 0.45, z + 0.45); };
    const H1 = [4.4, 4.4, 1.6, 4.4], H2 = [4.4, 2.4, 4.4, 4.4];
    [5, 10, 15, 20].forEach((z, i) => { col(19, z, H1[i]); col(27, z, H2[i]); });
    F.box(18.45, 4.4, 4.5, 19.55, 4.95, 10.5, SA, sO); F.box(26.45, 4.4, 14.5, 27.55, 4.95, 20.5, SA, sO);
    log(F, 'x', 20.4, 25.6, 12.5, 0.46, 0.46, SC);
    // 4) 가운데 길: 낮은 무너진 벽(넘기 가능) · 돌 더미 · 야자나무
    F.box(-14, -0.3, 11.2, -8, 1.1, 11.9, SB, sO); F.box(5, -0.3, 17.2, 11, 1.1, 17.9, SB, sO); F.box(-3, -0.3, 20.6, 2, 0.9, 21.3, SB, sO); F.box(-27, -0.3, 19.4, -21, 1.15, 20.1, SB, sO);
    rect(F, -14, 11.2, -8, 11.9); rect(F, 5, 17.2, 11, 17.9); rect(F, -3, 20.6, 2, 21.3); rect(F, -27, 19.4, -21, 20.1);
    for (const [x, z] of [[-15, 20.5], [12.5, 6], [31.5, 23]]) {
      F.geo(new THREE.CylinderGeometry(0.16, 0.26, 6.4, 7), x, 3.2, z, 0x8a6a46); F.box(x - 0.24, -0.3, z - 0.24, x + 0.24, 6.2, z + 0.24, 0x8a6a46, { invisible: true });
      for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, g = new THREE.BoxGeometry(0.5, 0.06, 2.8); g.translate(0, 0, 1.25); g.rotateX(0.38); g.rotateY(a); F.geo(g, x, 6.35, z, k % 2 ? 0x4f7a3a : 0x5f8a3f); }
    }
    for (const [x, z, r] of [[-33, 27.5, 1.6], [33, 2, 1.3], [-6, 14.5, 1.1]]) F.geo(new THREE.SphereGeometry(r, 10, 6, 0, TAU, 0, Math.PI / 2).scale(1.6, 0.35, 1.2), x, -0.05, z, 0xcdb68a);   // 모래 둔덕(보이기만)
    poi(F, '폐허 집', -27, 10, 6); poi(F, '기둥 회랑', 23, 12.5, 6);
    if (!side) poi(F, '제단', 0, 0, 9);
  }

  // ---------- 골목 마을: 가운데 분수 광장 · 양쪽 2층 집(발코니로 광장을 내려다봄) · 1층 가게 · 시장 가판대 · 골목 ----------
  function town(F, side) {
    const STONE = 0xa9a39a, HEDGE = 0x3f6b35, WOOD = 0x6b4f37, AWN = [0xb8352c, 0x2f5a3a, 0x2d4a7a];
    shell(F, side, { wall: 0x9b6151, wallO: T('brick'), trim: 0xd9d0c0, bar: 0xd8cdb8, barO: T('stucco'), barH: 2.4, block: HEDGE, blockH: 2.0, team: [0x7b8590, 0x92807a] });
    // 분수: 사각 수반(벽 0.75m, 넘기 가능) · 물 · 가운데 기둥과 위 그릇
    F.box(-4, -0.3, 3.55, 4, 0.75, 4, STONE, T('stone')); F.box(3.55, -0.3, 0, 4, 0.75, 3.55, STONE, T('stone')); F.box(-4, -0.3, 0, -3.55, 0.75, 3.55, STONE, T('stone'));
    F.box(-3.55, -0.3, 0, 3.55, 0.32, 3.55, 0x4f8fb0, { noCollide: true });
    F.box(-0.6, -0.3, 0, 0.6, 2.2, 0.6, STONE, T('stone')); F.box(-1.4, 2.0, 0, 1.4, 2.3, 1.4, STONE, { noCollide: true });
    rect(F, -4, 0, 4, 4);
    // 집: 서쪽 2층(발코니 · 현관이 광장 쪽) + 서쪽 1층 가게, 동쪽 2층(현관이 가운데 쪽) — 반대편은 180° 돌아 마주 보는 골목이 된다
    const pal = PAL.city;
    house(F, -27, 8.75, 10.5, 8, 2, 'e', { pal: pal[1], style: 'town', balcony: true, tier: 'mid' });
    house(F, -27, 19.5, 6, 7, 1, 'e', { pal: pal[3], style: 'town', flatRoof: true, tier: 'low' });
    house(F, 27.5, 4.5, 9, 8, 2, 'w', { pal: pal[0], style: 'town', tier: 'mid' });
    // 시장 가판대 (계산대 0.95m + 기둥 + 차양)
    const stall = (x0, z0, x1, z1, c) => {
      F.box(x0, -0.3, z0, x1, 0.95, z1, WOOD); rect(F, x0, z0, x1, z1);
      for (const x of [x0 + 0.1, x1 - 0.25]) F.box(x, 0.95, z0 + 0.05, x + 0.15, 2.45, z0 + 0.2, WOOD, { noCollide: true });
      F.box(x0 - 0.3, 2.45, z0 - 0.6, x1 + 0.3, 2.55, z1 + 0.5, c, { noCollide: true });
      for (let x = x0 + 0.3; x < x1 - 0.3; x += 0.7) F.box(x, 0.95, z0 + 0.25, x + 0.45, 1.2, z1 - 0.25, [0xc8402a, 0xe0b040, 0x6a9a3a][((Math.round(x * 3) % 3) + 3) % 3], { noCollide: true });
    };
    stall(16.5, 13, 20.5, 14.2, AWN[side ? 1 : 0]); stall(23.5, 17.6, 27.5, 18.8, AWN[2]); stall(-12, 22, -8.5, 23.2, AWN[side ? 0 : 1]);
    // 화단(1m) · 산울타리(1.1m) · 벤치 · 가로등 · 주차한 차
    F.box(-11.2, -0.3, 8.4, -8.8, 0.9, 9.6, STONE, T('stone')); F.box(-11, 0.9, 8.6, -9, 1.35, 9.4, HEDGE, { noCollide: true });
    F.box(8.8, -0.3, 4.4, 11.2, 0.9, 5.6, STONE, T('stone')); F.box(9, 0.9, 4.6, 11, 1.35, 5.4, HEDGE, { noCollide: true });
    F.box(-16, -0.3, 16.8, -10.5, 1.1, 17.6, HEDGE); F.box(3.5, -0.3, 20.6, 9, 1.1, 21.4, HEDGE); F.box(12.5, -0.3, 8.6, 13.3, 1.1, 11.4, HEDGE);
    rect(F, -11.2, 8.4, -8.8, 9.6); rect(F, 8.8, 4.4, 11.2, 5.6); rect(F, -16, 16.8, -10.5, 17.6); rect(F, 3.5, 20.6, 9, 21.4); rect(F, 12.5, 8.6, 13.3, 11.4);
    for (const [x, z] of [[-6, 6.5], [6, 13]]) { F.box(x - 1, -0.3, z - 0.25, x + 1, 0.45, z + 0.25, WOOD); F.box(x - 1, 0.45, z + 0.15, x + 1, 0.85, z + 0.25, WOOD, { noCollide: true }); }
    for (const [x, z] of [[-6.5, 0.5], [6.5, 9.5], [-18, 12], [18, 21.5]]) { F.box(x - 0.09, -0.3, z - 0.09, x + 0.09, 3.6, z + 0.09, 0x2b2d30); F.box(x - 0.28, 3.6, z - 0.28, x + 0.28, 3.95, z + 0.28, 0xf1e2b0, { noCollide: true }); }
    buildCar(F, 4.5, 16.5, side ? 0x2a4a7b : 0x7b2a2a, Math.PI / 2); rect(F, 2.35, 15.6, 6.65, 17.4);
    buildCar(F, -19.5, 2.5, 0x8a8a8a, 0); rect(F, -20.4, 0.35, -18.6, 4.65);
    crate(F, 20.5, 9.5, 1, 0x7a5c35); crate(F, -15.5, 4.5, 2);
    // 신문 가판대(완전 엄폐) · 길가에 세운 차 한 대 더 (광장이 너무 트이지 않게)
    F.box(-10.7, -0.3, 13.3, -8.3, 2.5, 15.7, 0x2f5a3a); F.box(-11, 2.5, 13, -8, 2.75, 16, 0xd8cdb8, { noCollide: true }); F.box(-10.6, 1.0, 15.7, -8.4, 1.9, 15.8, 0xf1e2b0, { noCollide: true });
    rect(F, -10.7, 13.3, -8.3, 15.7);
    buildCar(F, 15.8, 2.2, 0x3a3a3a, 0); rect(F, 14.9, 0.05, 16.7, 4.35);
    poi(F, '2층집', -27, 8.75, 6); poi(F, '시장', 22, 16, 6);
    if (!side) poi(F, '분수 광장', 0, 0, 7);
  }

  // ---------- 차량 난투 경기장 (v35 크래시 볼 · v37 넓힘 + 용암 채석장 · 빙판 호수) ----------
  //  담 안쪽 ±R (MAPS[id].wall) · 남쪽(z+) = 블루 출발, 북쪽(z-) = 레드 — 출발 지점 8곳씩(차가 가운데를 봄) · 봇은 길찾기 없이 직접 운전 (10_dm_modes.js)
  //  담 상자는 담 면보다 0.9m 안쪽까지 — 차가 닿으면 담에 부딪친 것 (벽 충돌 피해는 모드가 줄임: G.dm.wallK)
  //  A.dpicks 수리 렌치 · A.dpads 부스트 패드 · A.hazard 가운데 위험 지대(용암 · 얼음 구멍) · A.gift 관중석 자리 — 모양과 효과는 차량 난투가 맡는다
  //  v36 작은 장애물(A.props)은 차로 들이받으면 부서진다: 여기서는 보이지 않는 충돌 상자만 만들고 적어 둠 — 모양 · 부서짐 · 다시 생김은 10_dm_modes.js
  const prop = (F, side, kind, x0, z0, x1, z1, h, col) => { const b = F.box(x0, -0.3, z0, x1, h, z1, col, { invisible: true }); rect(F, x0, z0, x1, z1); if (!b) return; b.prop = A.props.length; A.props.push({ i: A.props.length, kind, b, y0: b.y0, y1: b.y1, gy: b.y1 - h, cx: (b.x0 + b.x1) / 2, cz: (b.z0 + b.z1) / 2, sx: b.x1 - b.x0, sz: b.z1 - b.z0, h, col, team: side }); };
  const dpick = (F, x, z) => { const p = F.pt(x, z); (A.dpicks || (A.dpicks = [])).push(p); };
  const dpad = (F, x, z) => { const p = F.pt(x, z); (A.dpads || (A.dpads = [])).push(p); };
  // 담 · 모서리 비스듬한 막이 · 출발 구역 띠 · 출발선 · 출발 지점 8곳
  const dshell = (F, side, S) => {
    const R = A.half, i0 = R - 0.9, o = R + 1.2, WH = S.wallH || 2.3;
    F.box(-o, -1, i0, o, WH, o, S.wall, S.wallO); F.box(-o, -1, 0, -i0, WH, i0, S.wall, S.wallO); F.box(i0, -1, 0, o, WH, i0, S.wall, S.wallO);
    if (S.cap) { F.box(-o, WH, R, o, WH + 0.25, o, S.cap, { noCollide: true }); F.box(-o, WH, 0, -R, WH + 0.25, i0, S.cap, { noCollide: true }); F.box(R, WH, 0, o, WH + 0.25, i0, S.cap, { noCollide: true }); }
    rect(F, -o, i0, o, o); rect(F, -o, 0, -i0, i0); rect(F, i0, 0, o, i0);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {   // 차가 구석에 끼지 않게 — 45° 에 가깝게 4단
      const a = i0 - (4 - i) * 2.2, x0 = s > 0 ? a : -i0, x1 = s > 0 ? i0 : -a;
      F.box(x0, -0.5, i0 - (i + 1) * 2.2, x1, 1.4, i0 - i * 2.2, S.corner, S.cornerO);
      rect(F, Math.min(x0, x1), i0 - (i + 1) * 2.2, Math.max(x0, x1), i0 - i * 2.2);
    }
    F.box(-(R - 10), -0.2, R - 11.6, R - 10, 0.035, R - 3.4, S.team[side], { noCollide: true });
    for (let x = -(R - 12); x <= R - 12; x += 4) F.box(x, -0.2, R - 12, x + 2, 0.04, R - 11.6, 0xe8e4da, { noCollide: true });
    const st = Math.min(11, (2 * R - 30) / 7.5);
    for (let i = 0; i < 8; i++) { const q = F.pt((i - 3.5) * st, R - 7.5); A.spawns[side].push({ x: q[0], z: q[1], yaw: side ? 0 : Math.PI }); }
    poi(F, side ? '레드 출발' : '블루 출발', 0, R - 7.5, 6);
  };
  // 점프대: 로컬 x [x0,x1] · 낮은 끝 zl → 높은 끝 zh (가운데 쪽으로 오르며 h) — 반대편은 180° 돌아 마주 보는 대각선
  const jumpRamp = (F, x0, x1, zl, zh, h, col, c2, name) => {
    const L = zl - zh, cx = (x0 + x1) / 2, cz = (zl + zh) / 2, dark = 0x2a2a2a;
    const p0 = F.pt(x0, zh), p1 = F.pt(x1, zl), dirW = F.rot === 2 ? 1 : -1;   // 로컬 -z 로 오름 → 돌린 반쪽은 +z
    const r = addRamp(Math.min(p0[0], p1[0]), Math.min(p0[1], p1[1]), Math.max(p0[0], p1[0]), Math.max(p0[1], p1[1]), G0, G0 + h, 'z', dirW);
    // 받침(옆·뒤에서 오는 차를 막음 — 경사로를 타고 오는 차는 08_vehicle_phys.js 가 통과): 계단 상자
    const n = 8; for (let k = 1; k < n; k++) { const za = zl - L * k / n, zb = zl - L * (k + 1) / n, yb = h * k / n - 0.08; if (yb > 0.25) { const b = F.box(x0, -0.5, zb, x1, yb, za, col, { invisible: true }); if (b) b.vramp = r; } }
    const wedge = (a, b, c, d, hA, hB, cl, lift = 0, top = false) => {   // x a..b · z c(높이 hA)..d(높이 hB) — 로컬 좌표로 만들어 반쪽 틀이 돌림
      const P = [], q = (x, y, z) => [x - cx, y, z - cz], lo = -0.3;
      const A0 = q(a, hA + lift, c), A1 = q(b, hA + lift, c), B0 = q(a, hB + lift, d), B1 = q(b, hB + lift, d), a0 = q(a, lo, c), a1 = q(b, lo, c), b0 = q(a, lo, d), b1 = q(b, lo, d);
      const tri = (p, u, v) => P.push(...p, ...u, ...v);
      tri(A0, B0, B1); tri(A0, B1, A1);
      if (!top) { tri(a0, A0, B0); tri(a0, B0, b0); tri(a1, B1, A1); tri(a1, b1, B1); if (hA > 0.05) { tri(a0, a1, A1); tri(a0, A1, A0); } if (hB > 0.05) { tri(b0, B1, b1); tri(b0, B0, B1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      F.geo(g, cx, 0, cz, cl); g.dispose();
    };
    wedge(x0, x1, zh, zl, h, 0, col);
    for (let x = x0, i = 0; x < x1 - 0.01; x += 0.7, i++) wedge(x, Math.min(x1, x + 0.7), zh, zh + 1, h, h * (L - 1) / L, i % 2 ? dark : c2, 0.012, true);   // 높은 끝 띠
    for (const x of [x0 - 0.15, x1]) F.box(x, -0.2, zh, x + 0.15, 0.04, zl + 3, 0xe8e4da, { noCollide: true });   // 달려오는 길 표시
    rect(F, x0, zh, x1, zl); poi(F, name || '점프대', cx, cz, 5);
  };
  // 관중석 (담 밖 · 보이기만): 4단 계단 + 앉은 관중(색 상자) + 난간 + 조명탑 2 — A.gift: 관중이 선물 상자를 던지는 자리
  const stands = (F, side, w, col1, col2) => {
    const R = A.half, z0 = R + 2.5, STEEL = 0x5b6168, PEOPLE = [0xb8352c, 0x2f5a8a, 0xe0b040, 0x3a7a4a, 0xd8d0c0];
    for (let k = 0; k < 4; k++) F.box(-w, -0.5, z0 + k * 1.3, w, 0.6 + k * 0.75, z0 + 1.3 + k * 1.3, k % 2 ? col1 : col2, { noCollide: true });
    F.box(-w, 3.1, z0 + 5.1, w, 4.4, z0 + 5.4, STEEL, { noCollide: true });
    for (let x = -w + 2, i = 0; x <= w - 2; x += 2.6, i++) { const k = i % 4; F.box(x, 0.6 + k * 0.75, z0 + 0.3 + k * 1.3, x + 0.5, 1.3 + k * 0.75, z0 + 0.7 + k * 1.3, PEOPLE[(i * 7) % 5], { noCollide: true }); }
    for (const x of [-w - 4, w + 4]) { F.box(x - 0.3, -0.5, z0 + 1.5, x + 0.3, 14, z0 + 2.1, STEEL, { noCollide: true }); F.box(x - 2, 14, z0 + 1.3, x + 2, 15.4, z0 + 2.3, 0x2b2d30, { noCollide: true }); F.box(x - 1.8, 14.2, z0 + 1.2, x + 1.8, 15.2, z0 + 1.3, 0xfff2c0, { noCollide: true }); }
    const p = F.pt(0, z0 + 2.5); (A.gift || (A.gift = [])).push({ x: p[0], z: p[1], w, side });
  };

  // ---------- v35 크래시 볼: 콘크리트 바닥 · 타이어를 두른 담 · 점프대 2 · 가운데 기둥 · 관중석 (v37 96m → 128m · 관중이 선물 상자를 던짐) ----------
  function bowl(F, side) {
    const R = A.half, k = R / 48, CONC = 0x9a968c, CONC2 = 0x7e7a72, TIRE = 0x1e1f21, YEL = 0xe2b23a, RED = 0xb8352c, WHITE = 0xe8e4da;
    const TEAM = [0x2f4c72, 0x7a3532];   // 팀 색 (바닥 띠는 조명에 밝게 떠서 칠한 아스팔트처럼 어둡게)
    dshell(F, side, { wall: CONC, wallO: T('concrete'), cap: YEL, corner: CONC2, cornerO: T('concrete'), team: TEAM });
    // 담 앞 타이어 줄 (보이기만 — 충돌은 담 상자가 0.9m 안쪽까지 받음): 쌓은 타이어 기둥 하나 = 원기둥 하나 · 7개마다 팀 색 띠
    const tireG = new THREE.CylinderGeometry(0.42, 0.42, 1.0, 8, 1), bandG = new THREE.CylinderGeometry(0.435, 0.435, 0.22, 8, 1);
    const tcol = (x, z, i) => { F.geo(tireG, x, 0.5, z, TIRE); if (i % 7 === 3) F.geo(bandG, x, 0.62, z, TEAM[side]); };
    let ti = 0; for (let x = -(R - 1.4); x <= R - 1.4; x += 0.88) tcol(x, R - 0.45, ti++);
    for (let z = 0.44; z <= R - 1.4; z += 0.88) { tcol(-(R - 0.45), z, ti); tcol(R - 0.45, z, ti++); }
    jumpRamp(F, -19.5 * k - 3.5, -19.5 * k + 3.5, 25 * k + 4.75, 25 * k - 4.75, 1.5, CONC, YEL);
    // 낮은 콘크리트 방호벽(3토막씩) · 타이어 더미 · 드럼통 — 들이받으면 부서짐
    for (const [a, b, c] of [[22, 31, 15], [-34, -26.5, 31], [3, 9.5, 28], [-12, -5, 10]]) { const L = (b - a) * k / 3; for (let j = 0; j < 3; j++) prop(F, side, 'bar', a * k + L * j + 0.04, c * k - 0.4, a * k + L * (j + 1) - 0.04, c * k + 0.4, 0.95, CONC); }
    for (const [x, z] of [[30, 26], [31.2, 27], [-8, 9], [-40, 14], [40, 4], [16, 33], [-22, 22], [24, 6]]) prop(F, side, 'tire', x * k - 0.6, z * k - 0.6, x * k + 0.6, z * k + 0.6, 1.0, TIRE);
    for (const [x, z] of [[-26, 7.5], [-25.2, 8.3], [12, 20]]) prop(F, side, 'drum', x * k - 0.34, z * k - 0.34, x * k + 0.34, z * k + 0.34, 0.95, x < -25.5 ? RED : 0x2f5a8a);
    buildCar(F, 34.5 * k, 8.5 * k, side ? 0x5a3a2a : 0x4a4f55, Math.PI / 2); rect(F, 34.5 * k - 2.15, 8.5 * k - 0.9, 34.5 * k + 2.15, 8.5 * k + 0.9);
    stands(F, side, R - 8, 0x6a6c70, 0x74767a);
    dpick(F, -31 * k, 0); dpick(F, 0, 21 * k); dpad(F, -14 * k, 6 * k); dpad(F, 38 * k, 24 * k);
    // 가운데 기둥 (한 번만): 빨강·흰 띠를 두른 콘크리트 원기둥 (반지름 3.4m)
    if (!side) {
      { const p = F.pt(0, 0); for (const q of cyl(F, 0, 0, 3.4, -0.3, 2.6, CONC) || []) q.pillar = { x: p[0], z: p[1], r: 3.4 }; }   // v36 박으면 약하게 뒤로 튕겨 나감 (10_dm_modes.js pillarHit)
      for (const [y, c] of [[0.5, RED], [1.2, WHITE], [1.9, RED]]) F.geo(new THREE.CylinderGeometry(3.45, 3.45, 0.35, 28), 0, y, 0, c);
      F.geo(new THREE.CylinderGeometry(3.6, 3.6, 0.2, 28), 0, 2.7, 0, YEL);
      F.box(-6, -0.2, -0.15, 6, 0.035, 0.15, WHITE, { noCollide: true });   // 가운데 선
      poi(F, '가운데 기둥', 0, 0, 6);
    }
  }

  // ---------- v37 용암 채석장: 현무암 절벽 담 · 가운데 용암 웅덩이(빠지면 불타 터짐) · 광산 크레인 · 현무암 기둥 · 광차(부서짐) · 컨베이어 점프대 ----------
  function quarry(F, side) {
    const R = A.half, BAS = 0x3b3430, BAS2 = 0x2c2724, ROCK = 0x5a4f46, GRAV = 0x4a423b, RUST = 0x8a4a2a, STEEL = 0x4e5459, LAVA = 0xff6a1c, EMB = 0xc83a10;
    dshell(F, side, { wall: BAS, wallO: T('stone'), wallH: 3.2, corner: BAS2, cornerO: T('stone'), team: [0x2a3a52, 0x5a2a26] });
    F.box(-(R - 0.9), -0.2, 0, R - 0.9, 0.02, R - 0.9, GRAV, { noCollide: true });   // 자갈 바닥
    // 절벽 윗단: 들쭉날쭉한 바위 (보이기만)
    let sd = 17 + side * 31; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const crag = (x, z) => { const s = 1.4 + rr() * 1.6; F.geo(new THREE.DodecahedronGeometry(s, 0).scale(1, 0.8 + rr() * 0.9, 1), x, 3.2 + s * 0.4, z, rr() > 0.5 ? BAS : BAS2, rr() * 6); };
    for (let x = -R; x <= R; x += 3.1) crag(x, R + 0.6);
    for (let z = 1; z <= R; z += 3.1) { crag(-R - 0.6, z); crag(R + 0.6, z); }
    // 바닥의 용암 틈 (빛나는 줄 — 보이기만)
    for (const [x0, z0, x1, z1] of [[-30, 20, -18, 26], [8, 14, 22, 9], [-10, 34, 2, 38], [28, 30, 36, 22]]) {
      const n = 6; for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + (rr() - 0.5) * 1.2, z = z0 + (z1 - z0) * t + (rr() - 0.5) * 1.2; F.box(x - 0.9, -0.2, z - 0.12, x + 0.9, 0.04, z + 0.12, i % 2 ? LAVA : EMB, { noCollide: true }); }
    }
    // 광산 크레인 (다리 둘은 막힘 · 다리 사이로 지나감): 위 보 · 매달린 바가지
    { const z = 24, h = 8.5;
      for (const x of [-11, 11]) { F.box(x - 0.6, -0.3, z - 0.6, x + 0.6, h, z + 0.6, 0xc9a227); F.box(x - 0.9, -0.3, z - 0.9, x + 0.9, 0.5, z + 0.9, STEEL, { noCollide: true }); rect(F, x - 0.6, z - 0.6, x + 0.6, z + 0.6); }
      F.box(-12, h, z - 0.7, 12, h + 0.9, z + 0.7, 0xc9a227, { noCollide: true }); F.box(-3, h - 0.5, z - 1, 3, h, z + 1, STEEL, { noCollide: true });
      F.box(-0.06, 4.6, z - 0.06, 0.06, h - 0.5, z + 0.06, 0x222222, { noCollide: true }); F.box(-1.3, 3.4, z - 1, 1.3, 4.6, z + 1, RUST, { noCollide: true });
      poi(F, '광산 크레인', 0, z, 5); }
    // 현무암 기둥 무리 (육각 기둥 — 막힘)
    const hexCol = (x, z, r, h) => { F.geo(new THREE.CylinderGeometry(r, r, h, 6), x, h / 2 - 0.3, z, rr() > 0.5 ? BAS : BAS2, rr()); F.box(x - r * 0.8, -0.3, z - r * 0.8, x + r * 0.8, h - 0.3, z + r * 0.8, BAS, { invisible: true }); rect(F, x - r, z - r, x + r, z + r); };
    for (const [x, z, r, h] of [[-30, 10, 1.6, 5.5], [-28, 7.4, 1.2, 3.8], [-32.6, 7.6, 1.1, 2.6], [32, 40, 1.5, 4.8], [34.5, 38, 1.1, 3.2]]) hexCol(x, z, r, h);
    poi(F, '현무암 기둥', -30, 9, 5);
    // 광차 선로 (보이기만) + 광차 (들이받으면 부서짐)
    for (let x = -(R - 4); x < -12; x += 1.2) F.box(x, -0.2, 15.6, x + 0.25, 0.08, 17.4, 0x5a4030, { noCollide: true });
    for (const z of [15.9, 17.1]) F.box(-(R - 4), -0.2, z - 0.06, -12, 0.13, z + 0.06, STEEL, { noCollide: true });
    for (const x of [-40, -36.6, -22]) prop(F, side, 'cart', x - 0.8, 15.7, x + 0.8, 17.3, 1.2, RUST);
    // 바위 무더기 · 폭약 드럼통 (부서짐)
    for (const [x, z] of [[18, 30], [-6, 22], [40, 10], [-44, 30], [6, 36]]) prop(F, side, 'rock', x - 0.75, z - 0.75, x + 0.75, z + 0.75, 1.1, ROCK);
    for (const [x, z] of [[20, 18], [20.8, 18.8], [-18, 36]]) prop(F, side, 'drum', x - 0.34, z - 0.34, x + 0.34, z + 0.34, 0.95, 0xb8352c);
    jumpRamp(F, 26, 33, 26, 16.5, 1.6, 0x3e3a36, 0xff8a2a, '컨베이어 점프대');
    // 관중석 대신 절벽 위 전망대 (보이기만)
    stands(F, side, 18, 0x3e3a36, 0x4a4540);
    dpick(F, -40, 0); dpick(F, 0, 30); dpad(F, -16, 8); dpad(F, 40, 28);
    // 가운데 용암 웅덩이 (한 번만): 둘레 바위(낮음 · 보이기만 — 차를 밀어 넣을 수 있게) · 빛나는 용암 면은 차량 난투가 만들어 움직임
    if (!side) {
      A.hazard = { kind: 'lava', x: F.pt(0, 0)[0], z: F.pt(0, 0)[1], r: 8 };
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + rr() * 0.2, d = 8.6 + rr() * 0.9, s = 0.45 + rr() * 0.5; F.geo(new THREE.DodecahedronGeometry(s, 0).scale(1, 0.55, 1), Math.sin(a) * d, s * 0.15, Math.cos(a) * d, rr() > 0.4 ? BAS2 : ROCK, rr() * 6); }
      poi(F, '용암 웅덩이', 0, 0, 9);
    }
  }

  // ---------- v37 빙판 호수: 눈 둔덕 담 · 얼음 바닥(미끄러움) · 가운데 얼음 구멍(빠지면 가라앉음) · 낚시 오두막 · 얼어붙은 배 · 눈사람(부서짐) · 눈보라 ----------
  function icelake(F, side) {
    const R = A.half, SNOW = 0xeef3f8, SNOW2 = 0xd8e2ec, ICE = 0x78a8c6, ICE2 = 0x9cc4da, WOOD = 0x6b4f37, WOOD2 = 0x55402e, RED = 0xa8322a;
    dshell(F, side, { wall: SNOW, wallH: 2.0, corner: SNOW2, team: [0x5a7ea8, 0xa86a6a] });
    // 둔덕 윗단 (둥근 눈 더미 — 보이기만) · 나무 울타리
    let sd = 29 + side * 47; const rr = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    const mound = (x, z) => { const s = 1.6 + rr() * 1.2; F.geo(new THREE.SphereGeometry(s, 9, 6, 0, TAU, 0, Math.PI / 2).scale(1, 0.55 + rr() * 0.3, 1), x, 1.9, z, rr() > 0.5 ? SNOW : SNOW2); };
    for (let x = -R; x <= R; x += 3) mound(x, R + 0.4);
    for (let z = 1.5; z <= R; z += 3) { mound(-R - 0.4, z); mound(R + 0.4, z); }
    for (let x = -R + 2; x < R - 2; x += 2.4) F.box(x, 2.6, R + 1.4, x + 0.14, 3.6, R + 1.55, WOOD, { noCollide: true });
    F.box(-R, 3.25, R + 1.38, R, 3.37, R + 1.58, WOOD2, { noCollide: true });
    // 얼음 판 (담 안 전부 · 보이기만) + 갈라진 금 · 하얀 눈 얼룩
    F.box(-(R - 0.9), -0.2, 0, R - 0.9, 0.02, R - 0.9, ICE, { noCollide: true });
    for (let i = 0; i < 26; i++) { const x = (rr() - 0.5) * (2 * R - 10), z = 4 + rr() * (R - 16), a = rr() * Math.PI, L = 2 + rr() * 5; F.geo(new THREE.BoxGeometry(L, 0.012, 0.06), x, 0.03, z, 0xe8f4fb, a); }
    for (let i = 0; i < 10; i++) { const x = (rr() - 0.5) * (2 * R - 14), z = 6 + rr() * (R - 20), s = 1.5 + rr() * 2.5; F.geo(new THREE.CylinderGeometry(s, s * 1.1, 0.02, 12).scale(1, 1, 0.6 + rr() * 0.5), x, 0.035, z, ICE2, rr() * 3); }
    // 얼음낚시 오두막 (막힘): 나무 벽 · 빨간 지붕 · 굴뚝
    const hut = (x, z, ry) => {
      F.box(x - 1.6, -0.3, z - 1.3, x + 1.6, 2.2, z + 1.3, WOOD); rect(F, x - 1.6, z - 1.3, x + 1.6, z + 1.3);
      F.geo(new THREE.CylinderGeometry(0.01, 2.4, 1.1, 4, 1).rotateY(Math.PI / 4).scale(1.05, 1, 0.85), x, 2.75, z, RED);
      F.box(x + 0.7, 2.2, z - 0.4, x + 1.0, 3.6, z - 0.1, 0x3a3a3a, { noCollide: true }); F.box(x - 0.5, 0, z + 1.3, x + 0.5, 1.8, z + 1.36, WOOD2, { noCollide: true });
      F.geo(new THREE.SphereGeometry(1.0, 8, 5, 0, TAU, 0, Math.PI / 2).scale(1.7, 0.35, 1.4), x, 2.2, z, SNOW, ry);
    };
    hut(-34, 24, 0); hut(30, 12, 0); poi(F, '낚시 오두막', -34, 24, 5);
    // 얼어붙은 배 (막힘): 배 몸통 + 돛대
    { const x = 22, z = 34; F.geo(new THREE.CylinderGeometry(1.3, 0.9, 6.5, 10, 1).rotateZ(Math.PI / 2).scale(1, 0.7, 1), x, 0.55, z, 0x3e5a72, 0.3); F.box(x - 3.2, -0.3, z - 1.4, x + 3.2, 1.3, z + 1.4, 0x3e5a72, { invisible: true });
      F.box(x - 0.08, 0.8, z - 0.08, x + 0.08, 5.4, z + 0.08, WOOD, { noCollide: true }); F.box(x - 0.04, 2.2, z - 0.05, x + 1.8, 5.0, z + 0.05, 0xe8e0d0, { noCollide: true });
      F.geo(new THREE.SphereGeometry(1.2, 8, 5, 0, TAU, 0, Math.PI / 2).scale(2.4, 0.3, 1.1), x, 1.0, z, SNOW, 0.3); rect(F, x - 3.2, z - 1.4, x + 3.2, z + 1.4); poi(F, '얼어붙은 배', x, z, 5); }
    // 눈사람 (들이받으면 부서짐) · 얼음 덩어리 방호벽
    for (const [x, z] of [[-14, 12], [8, 20], [-40, 8], [44, 30], [-22, 38], [0, 40]]) prop(F, side, 'snow', x - 0.55, z - 0.55, x + 0.55, z + 0.55, 1.7, SNOW);
    for (const [a, b, c] of [[-28, -20, 18], [12, 20, 26]]) { const L = (b - a) / 3; for (let j = 0; j < 3; j++) prop(F, side, 'ice', a + L * j + 0.04, c - 0.45, a + L * (j + 1) - 0.04, c + 0.45, 1.0, ICE2); }
    // 눈 둔덕 점프대
    jumpRamp(F, -26, -19, 34, 24.5, 1.5, SNOW2, 0x5a7ea8, '눈 둔덕 점프대');
    // 담 밖 전나무 (보이기만)
    for (let i = 0; i < 16; i++) { const x = -R - 6 + rr() * (2 * R + 12), z = R + 5 + rr() * 9, h = 5 + rr() * 4; F.geo(new THREE.CylinderGeometry(0.2, 0.28, h * 0.3, 6), x, h * 0.15, z, 0x4a3426); for (let j = 0; j < 3; j++) F.geo(new THREE.ConeGeometry(h * (0.3 - j * 0.07), h * 0.45, 8), x, h * (0.38 + j * 0.22), z, j === 2 ? SNOW : 0x2e5a3e); }
    stands(F, side, 16, 0x6a5a4a, 0x7a6a58);
    dpick(F, -42, 0); dpick(F, 0, 28); dpad(F, -14, 8); dpad(F, 38, 22);
    // 가운데 얼음 구멍 (한 번만): 깨진 얼음 조각 둘레 (보이기만 — 차를 밀어 넣을 수 있게) · 물 면은 차량 난투가 만듦
    if (!side) {
      A.hazard = { kind: 'hole', x: F.pt(0, 0)[0], z: F.pt(0, 0)[1], r: 7 };
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rr() * 0.15, d = 7.3 + rr() * 0.8, s = 0.5 + rr() * 0.7; F.geo(new THREE.BoxGeometry(s * 1.6, 0.18 + rr() * 0.2, s), Math.sin(a) * d, 0.05, Math.cos(a) * d, rr() > 0.5 ? ICE2 : 0xe8f4fb, a + rr()); }
      poi(F, '얼음 구멍', 0, 0, 8);
    }
  }

  const L = { factory, ruins, town, bowl, quarry, icelake }[M.layout];
  halves.forEach((F, side) => L(F, side));
}
