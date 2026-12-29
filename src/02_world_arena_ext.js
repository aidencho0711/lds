// ============================================================
// 02_world_arena_ext.js — v45.5 초대 방: 인원에 맞춰 넓힌 경기장 (난투전 · 데스매치 아레나 4곳 · 차량 난투 3곳)
//  넓이는 인원 하나로 정해진다 (00_core.js arenaExtOf → 02_world.js setMapSize(id, an)) — 모든 기기가 같은 an 을 받으므로 같은 맵
//  가운데(기본 72×72m)는 그대로 두고 담 · 출발 구역 · 가림벽만 E(12 · 24 · 36m) 만큼 밖으로 밀어낸 뒤, 그 사이 띠를 12m 칸으로 나눠 엄폐물 묶음을 하나씩 놓는다
//   · 반쪽만 정하고 180° 돌려 한 번 더 → 두 팀이 똑같은 조건 (난수는 띠 전용 · 맵 난수 순서와 무관)
//   · 색 · 무늬는 가운데와 같은 것만 → 사진 무늬(02_world_photo_map.js) · 발소리(02_world_step.js) 짝이 그대로 맞음
//  E = 0 이면 이 파일은 불리지 않는다 = 기존 경기장은 상자 하나까지 예전과 같다
// ============================================================
// 바깥 가림벽 · 출발 지점: 12m 마다 [틈 5m + 벽 7m] — shell(02_world_arena.js) 과 buildArena(02_world.js) 가 같이 씀
const arenaExtBars = (E) => { const L = []; for (let x = 36; x < 36 + E; x += 12) L.push([x + 5, x + 12], [-x - 12, -x - 5]); return L; };
const arenaExtBlocks = (E) => { const L = []; for (let x = 36; x < 36 + E; x += 12) L.push([x - 0.6, x + 5.6], [-x - 5.6, -x + 0.6]); return L; };
const arenaExtSpawns = (E) => { const L = []; for (let x = 36; x < 36 + E; x += 12) L.push(x + 7, -x - 7, x + 10.2, -x - 10.2); return L; };

function arenaRing(H) {
  const { w, M, A, frame, addRamp, PAL, DOOR, WIN, buildHouse, buildCar, G0 } = H, E = M.ext, LY = M.layout || 'yard', P = HTX.P;
  const T = (p, o) => Object.assign({ mat: 'tex', pat: P[p] }, o || {}), NC = { noCollide: true };
  let F = null;   // 지금 칸의 틀 (칸 가운데 = 0,0 · 회전 4가지)
  const rect = (x0, z0, x1, z1) => { const a = F.pt(x0, z0), b = F.pt(x1, z1); w.mapRects.push([Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]); };
  const wall = (x0, z0, x1, z1, h, c, o) => { F.box(x0, -0.3, z0, x1, h, z1, c, o); rect(x0, z0, x1, z1); };
  const crate = (x, z, n) => { for (let k = 0; k < n; k++) F.box(x - 0.65, -0.3 + (k ? 0.3 : 0) + k * 1.3, z - 0.65, x + 0.65, 1.3 * (k + 1), z + 0.65, k ? 0x8a6a3f : 0x7a5c35); rect(x - 0.65, z - 0.65, x + 0.65, z + 0.65); };
  const cyl = (x, z, r, h, col) => { F.geo(new THREE.CylinderGeometry(r, r, h + 0.3, Math.max(10, Math.round(r * 9))), x, (h - 0.3) / 2, z, col); for (const [a, b] of [[0.7, 0.7], [0.93, 0.4], [0.4, 0.93]]) F.box(x - r * a, -0.3, z - r * b, x + r * a, h, z + r * b, col, { invisible: true }); if (r > 1) rect(x - r * 0.9, z - r * 0.9, x + r * 0.9, z + r * 0.9); };
  const pipe = (x0, x1, z, r, y, col) => { F.geo(new THREE.CylinderGeometry(r, r, x1 - x0, 14).rotateZ(Math.PI / 2), (x0 + x1) / 2, y, z, col); F.box(x0, -0.3, z - r, x1, y + r * 0.95, z + r, col, { invisible: true }); rect(x0, z - r, x1, z + r); };
  const house = (wd, dp, fl, o) => { buildHouse(F, wd, dp, fl, o.pal, o); rect(-wd / 2, -dp / 2, wd / 2, dp / 2); };
  const cont = (x, z, n, c, c2) => { F.box(x, -0.3, z, x + 6.1, 2.6, z + 2.44, c); if (n > 1) F.box(x, 2.6, z + 0.15, x + 6.1, 5.2, z + 2.59, c2); rect(x, z, x + 6.1, z + 2.44); };
  const CN = PAL.container, SAND = PAL.sand, AWN = [0xb8352c, 0x2f5a3a, 0x2d4a7a];
  // [무게(높은 것 2 · 중간 1 · 낮은 것 0), 짓는 함수(난수)] — 저마다 12m 칸 안 ±4.7m 에 들어가 둘레 길이 막히지 않는다
  const KITS = {
    yard: [
      [2, (r) => { cont(-3.6, -3.4, 2, CN[Math.floor(r() * 5)], CN[Math.floor(r() * 5)]); crate(-2.4, 0.4, 2); crate(-1.1, 0.7, 1); wall(1.6, 2.4, 4.4, 2.9, 1.0, 0x5d5f5a); }],
      [2, (r) => { cont(-3, -3.4, 1, CN[Math.floor(r() * 5)]); cont(-3, 1.0, 1, CN[Math.floor(r() * 5)]); crate(4.0, -2.2, 1); crate(-4.0, 2.2, 1); }],
      [2, () => { const c = CN[4]; F.box(-3.05, -0.3, -1.22, 3.05, 0.12, 1.22, 0x4a4a4a, NC); F.box(-3.05, 0.12, -1.22, 3.05, 2.6, -1.1, c); F.box(-3.05, 0.12, 1.1, 3.05, 2.6, 1.22, c); F.box(-3.05, 2.48, -1.22, 3.05, 2.6, 1.22, c); rect(-3.05, -1.22, 3.05, 1.22); crate(-1.8, 2.5, 2); crate(1.6, -2.4, 1); wall(0.4, 3.2, 4.4, 3.6, 1.0, 0x5d5f5a); }],
      [2, () => { const hh = 3.3, c = 0x9a8f7e, t = 0.25; F.box(-4, -0.3, -3.5, 4, 0.1, 3.5, 0x77736a, { nav: true }); F.wallX(-3.5, -4, 4, 0.1, hh, t, [WIN(1.5, 1.6)], c); F.wallX(3.5, -4, 4, 0.1, hh, t, [WIN(-1.5, 1.6)], c); F.wallZ(-4, -3.5 + t / 2, 3.5 - t / 2, 0.1, hh, t, [DOOR(1.4)], c); F.wallZ(4, -3.5 + t / 2, 3.5 - t / 2, 0.1, hh, t, [DOOR(-1.4)], c); F.box(-4.2, hh + 0.1, -3.7, 4.2, hh + 0.35, 3.7, 0x4a4f52); F.box(-1, 0.1, -0.6, 1, 1.0, 0.6, 0x7a5c35); rect(-4, -3.5, 4, 3.5); }],
      [1, () => { wall(-3.6, -0.3, 3.6, 0.2, 2.4, 0x6f7369); F.box(-3.6, 2.4, -0.35, 3.6, 2.55, 0.25, 0x5d5f5a); wall(-3.6, 0.2, -3.2, 3.4, 1.0, 0x5d5f5a); wall(3.2, -3.5, 3.6, -0.3, 1.0, 0x5d5f5a); crate(1.2, 2.2, 1); }],
      [1, () => { crate(-1.4, -0.8, 2); crate(-0.1, -0.6, 2); crate(1.3, 0.9, 1); crate(-0.8, 0.8, 1); crate(3.2, -2.4, 1); crate(-3.4, 2.6, 2); }],
      [0, () => { wall(-3.8, -2.2, 0.6, -1.4, 0.9, SAND); wall(-0.8, 1.6, 3.8, 2.4, 0.9, SAND); }],
      [0, () => { wall(-4, 1.8, 0, 2.2, 1.0, 0x5d5f5a); wall(1.4, -3.4, 1.8, 0.8, 1.0, 0x5d5f5a); crate(-2.6, -2, 1); }],
    ],
    factory: [
      [2, (r) => { cyl(-1.4, -0.8, 2.7, 6.2, 0xb9b4a8); F.geo(new THREE.CylinderGeometry(2.85, 2.85, 0.3, 24), -1.4, 6.3, -0.8, 0x8d8a83); for (const [x, z] of [[2.6, 1.6], [3.3, 2.1], [2.5, 2.5]]) cyl(x, z, 0.33, 0.95, r() > 0.5 ? 0x2f5a8a : 0x8a3a2a); wall(1.6, -3.4, 4.4, -2.8, 1.0, 0x8d8a83, T('concrete')); }],
      [2, (r) => { cont(-3.2, -2.6, 2, CN[Math.floor(r() * 5)], CN[Math.floor(r() * 5)]); crate(-1, 1.6, 1); crate(0.4, 1.8, 2); crate(3.6, 1.6, 1); }],
      [2, () => { F.box(-4.2, 5.0, -3.6, 4.2, 5.3, 3.6, 0x50565c, T('metal')); for (const x of [-3.9, 3.9]) for (const z of [-3.3, 3.3]) F.box(x - 0.2, -0.3, z - 0.2, x + 0.2, 5.0, z + 0.2, 0x5b6168); F.box(-2.4, -0.3, -1.9, 2.0, 0.22, 1.7, 0xc9a227, NC); wall(-2.2, -1.7, 1.8, 1.5, 2.7, 0x6b7076, T('metal')); F.box(-1, 2.7, -0.8, 0.6, 4.2, 0.6, 0x8a8f94, NC); }],
      [2, (r) => house(9, 8, 2, { pal: PAL.city[0], style: 'modern', flatRoof: true, tier: 'mid' })],
      [1, () => { F.box(-1.6, -0.3, -0.9, 1.0, 1.45, 0.9, 0xc9a227); F.box(-1.3, 1.45, -0.3, 0.1, 2.3, 0.7, 0x2d3438, NC); F.box(1.0, -0.3, -0.6, 1.6, 2.6, -0.4, 0x3f4448); F.box(1.0, -0.3, 0.4, 1.6, 2.6, 0.6, 0x3f4448); rect(-1.6, -0.9, 1.6, 0.9); crate(3.0, -0.2, 2); crate(-3.4, 2.4, 1); wall(-3.8, -3.2, 0.8, -2.6, 1.0, 0x8d8a83, T('concrete')); }],
      [1, () => { wall(-3.8, -0.3, 3.8, 0.2, 2.6, 0x6d747a, T('metal')); F.box(-3.8, 2.6, -0.35, 3.8, 2.75, 0.25, 0x4b4640); pipe(-3.6, 0.4, 2.6, 0.5, 0.52, 0x6f7f86); wall(2.4, -3, 3, -0.3, 1.0, 0x8d8a83, T('concrete')); }],
      [0, () => { pipe(-4, 3, -2, 0.55, 0.58, 0x6f7f86); pipe(-2, 4, 2.2, 0.55, 0.58, 0x6f7f86); }],
      [0, () => { wall(-4, -2.4, 0.4, -1.8, 1.0, 0x8d8a83, T('concrete')); wall(-0.4, 1.8, 4, 2.4, 1.0, 0x8d8a83, T('concrete')); cyl(3.2, -1.6, 0.33, 0.95, 0x8a3a2a); cyl(-3.2, 1.8, 0.33, 0.95, 0x2f5a8a); }],
    ],
    ruins: [
      [2, () => { const c = 0xc8ad7f, o = T('stone'); F.wallX(-3.4, -4.2, 4.2, -0.3, 3.3, 0.6, [{ a: -1, b: 0.8, lo: 1.3, hi: 2.4 }], c, o); F.wallZ(-4.2, -3.1, 3.4, -0.3, 2.9, 0.6, [{ a: -0.4, b: 1.6, lo: 0, hi: 2.9 }], c, o); F.wallZ(4.2, -3.1, 3.4, -0.3, 3.1, 0.6, [{ a: 0, b: 1.6, lo: 1.3, hi: 2.4 }], c, o); F.wallX(3.4, -4.2, 4.2, -0.3, 1.25, 0.6, [{ a: 0.4, b: 2.4, lo: 0, hi: 1.25 }], 0xb89c6e, o); rect(-4.5, -3.7, 4.5, -3.1); rect(-4.5, -3.1, -3.9, 3.4); rect(3.9, -3.1, 4.5, 3.4); rect(-4.5, 3.1, 4.5, 3.7); }],
      [2, (r) => { const o = T('stone'); for (const [x, z] of [[-3, -2.8], [0, -2.8], [3, -2.8], [-3, 2.4], [0, 2.4], [3, 2.4]]) { const h = r() > 0.35 ? 4.4 : 1.4 + r(); F.box(x - 0.45, -0.3, z - 0.45, x + 0.45, h, z + 0.45, 0xd4bc90, o); F.box(x - 0.6, -0.3, z - 0.6, x + 0.6, 0.3, z + 0.6, 0xb89c6e, NC); rect(x - 0.45, z - 0.45, x + 0.45, z + 0.45); } wall(-1.6, -0.5, 1.8, 0.3, 1.0, 0xc8ad7f, o); }],
      [2, () => { const o = T('stone'); F.box(-0.9, -0.3, -2.6, 4.6, 1.5, 2.6, 0xb89c6e, o); F.box(-1.02, 1.5, -2.72, 4.72, 1.62, 2.72, 0xd4bc90, NC); F.ramp(-4.7, -1.4, -0.9, 1.4, 0, 1.5, 'x', 0xbfa475); w.ramps[w.ramps.length - 1].mt = 'stone'; F.box(-3.5, -0.3, -1.4, -2.2, 0.4, 1.4, 0, { invisible: true }); F.box(-2.2, -0.3, -1.4, -0.9, 0.9, 1.4, 0, { invisible: true }); F.box(1.3, 1.5, -0.6, 2.5, 4.2, 0.6, 0xc8ad7f, o); F.box(3.7, 1.5, 1.7, 4.5, 2.9, 2.5, 0xd4bc90, o); rect(-0.9, -2.6, 4.6, 2.6); rect(-4.7, -1.4, -0.9, 1.4); }],
      [1, () => { const o = T('stone'); wall(-3.6, -0.3, 1.4, 0.3, 2.6, 0xc8ad7f, o); wall(1.4, -0.3, 3.6, 0.3, 1.2, 0xb89c6e, o); wall(-3.6, 0.3, -3.0, 3.2, 1.1, 0xb89c6e, o); pipe(-0.6, 3.6, 2.6, 0.46, 0.46, 0xd4bc90); }],
      [1, (r) => { const o = T('stone'); wall(-1.6, -1.4, 0.8, 0.8, 1.9, 0xb89c6e, o); wall(0.8, -0.6, 2.2, 1.0, 1.0, 0xc8ad7f, o); palm(-3, 2.4); palm(3.2, -2.8); F.geo(new THREE.SphereGeometry(1.4, 10, 6, 0, TAU, 0, Math.PI / 2).scale(1.6, 0.35, 1.2), 2.6, -0.05, 3, 0xcdb68a); }],
      [0, () => { const o = T('stone'); wall(-4, -2.2, 0.4, -1.5, 1.1, 0xb89c6e, o); wall(-0.4, 1.7, 4, 2.4, 1.1, 0xb89c6e, o); }],
      [0, () => { pipe(-3.6, 1.8, -1.6, 0.46, 0.46, 0xd4bc90); wall(0.6, 1.4, 3.4, 2.1, 0.9, 0xb89c6e, T('stone')); palm(-2.8, 2.2); }],
    ],
    town: [
      [2, (r) => house(9, 8, 2, { pal: PAL.city[Math.floor(r() * 2)], style: 'town', balcony: r() > 0.5, tier: 'mid' })],
      [2, (r) => { F.box(3.6, -0.3, -1.4, 4.4, 1.1, 2.4, 0x3f6b35); rect(3.6, -1.4, 4.4, 2.4); const p = F.pt(-0.6, 0), S = F; F = frame(p[0], p[1], S.rot, G0); house(6, 7, 1, { pal: PAL.city[3], style: 'town', flatRoof: true, tier: 'low' }); F = S; }],
      [2, () => { stall(-4, -2.6, 0, -1.4, AWN[0]); stall(0.6, 1.4, 4.4, 2.6, AWN[2]); wall(-3.4, 1.2, -1.0, 3.6, 2.5, 0x2f5a3a); F.box(-3.7, 2.5, 0.9, -0.7, 2.75, 3.9, 0xd8cdb8, NC); }],
      [1, (r) => { buildCar(F, -1.4, -1.6, [0x2a4a7b, 0x7b2a2a, 0x8a8a8a, 0x3a3a3a][Math.floor(r() * 4)], Math.PI / 2); rect(-3.55, -2.5, 0.75, -0.7); wall(1.4, 1.4, 3.8, 2.6, 0.9, 0xa9a39a, T('stone')); F.box(1.6, 0.9, 1.6, 3.6, 1.35, 2.4, 0x3f6b35, NC); wall(-3.6, 2.2, -0.4, 3.0, 1.1, 0x3f6b35); }],
      [1, () => { wall(-3.4, -0.3, 3.4, 0.2, 2.4, 0xd8cdb8, T('stucco')); F.box(-3.4, 2.4, -0.35, 3.4, 2.55, 0.25, 0xd9d0c0); wall(-3.4, 0.2, -2.6, 3.0, 1.1, 0x3f6b35); wall(2.6, -3.0, 3.4, -0.3, 1.1, 0x3f6b35); lamp(0, 2.6); }],
      [1, () => { const o = T('stone'); for (const q of [[-1.8, 1.4, 1.8, 1.8], [-1.8, -1.8, 1.8, -1.4], [-1.8, -1.4, -1.4, 1.4], [1.4, -1.4, 1.8, 1.4]]) F.box(q[0], -0.3, q[1], q[2], 0.75, q[3], 0xa9a39a, o); F.box(-1.4, -0.3, -1.4, 1.4, 0.32, 1.4, 0x4f8fb0, NC); F.box(-0.35, -0.3, -0.35, 0.35, 2.2, 0.35, 0xa9a39a, o); rect(-1.8, -1.8, 1.8, 1.8); wall(-4.2, 2.8, -1.2, 3.6, 1.1, 0x3f6b35); wall(1.2, -3.6, 4.2, -2.8, 1.1, 0x3f6b35); }],
      [0, () => { wall(-4, -2.4, 0, -1.6, 1.1, 0x3f6b35); wall(0.4, 1.6, 4, 2.4, 1.1, 0x3f6b35); lamp(-2.8, 1.8); }],
      [0, () => { wall(-1.2, -0.6, 1.2, 0.6, 0.9, 0xa9a39a, T('stone')); F.box(-1, 0.9, -0.4, 1, 1.35, 0.4, 0x3f6b35, NC); for (const z of [-2.8, 2.8]) { F.box(-1, -0.3, z - 0.25, 1, 0.45, z + 0.25, 0x6b4f37); } crate(3.2, 0.6, 1); }],
    ],
  }[LY];
  function palm(x, z) { F.geo(new THREE.CylinderGeometry(0.16, 0.26, 6.4, 7), x, 3.2, z, 0x8a6a46); F.box(x - 0.24, -0.3, z - 0.24, x + 0.24, 6.2, z + 0.24, 0x8a6a46, { invisible: true }); for (let k = 0; k < 7; k++) { const g = new THREE.BoxGeometry(0.5, 0.06, 2.8); g.translate(0, 0, 1.25); g.rotateX(0.38); g.rotateY(k / 7 * TAU); F.geo(g, x, 6.35, z, k % 2 ? 0x4f7a3a : 0x5f8a3f); } }
  function lamp(x, z) { F.box(x - 0.09, -0.3, z - 0.09, x + 0.09, 3.6, z + 0.09, 0x2b2d30); F.box(x - 0.28, 3.6, z - 0.28, x + 0.28, 3.95, z + 0.28, 0xf1e2b0, NC); }
  function stall(x0, z0, x1, z1, c) {
    F.box(x0, -0.3, z0, x1, 0.95, z1, 0x6b4f37); rect(x0, z0, x1, z1); for (const x of [x0 + 0.1, x1 - 0.25]) F.box(x, 0.95, z0 + 0.05, x + 0.15, 2.45, z0 + 0.2, 0x6b4f37, NC); F.box(x0 - 0.3, 2.45, z0 - 0.6, x1 + 0.3, 2.55, z1 + 0.5, c, NC);
    for (let x = x0 + 0.3, k = 0; x < x1 - 0.3; x += 0.7, k++) F.box(x, 0.95, z0 + 0.25, x + 0.45, 1.2, z1 - 0.25, [0xc8402a, 0xe0b040, 0x6a9a3a][k % 3], NC);
  }
  // 칸 사이 가로막: 곧게 뚫린 긴 길을 끊는다 (길이 4m — 옆으로 돌아갈 자리는 남음)
  const LINK = { yard: [0x6f7369, null, 2.4], factory: [0x6d747a, 'metal', 2.6], ruins: [0xc8ad7f, 'stone', 2.8], town: [0xd8cdb8, 'stucco', 2.4] }[LY];
  // 반쪽(B: 02_world_arena.js halves 의 틀)의 칸을 채운다 — 두 반쪽이 같은 난수를 쓰므로 180° 대칭
  return function fill(B, side) {
    const r = mulberry32(9100 + E * 7 + LY.length * 131), n = E / 12, put = new Map(), big = Math.round((LY === 'town' ? 5 : 3) + n * 2); let houses = 0;
    for (let j = 0; j < 2 + n; j++) for (let i = -3 - n; i < 3 + n; i++) {
      if (i >= -3 && i < 3 && j < 2) continue;   // 가운데 72×72m 는 기존 맵
      const last = j === 1 + n, want = !last && (((i % 3) + 3 + j) % 3 === 0) ? 0 : r() < 0.6 ? 2 : 1, near = [put.get((i - 1) + ',' + j), put.get(i + ',' + (j - 1))]; let L = KITS.map((k, q) => q).filter((q) => KITS[q][0] === want && !near.includes(q)); if (!L.length) L = KITS.map((k, q) => q).filter((q) => !near.includes(q));
      let q = L[Math.floor(r() * L.length)]; const isH = (x) => (LY === 'town' ? x < 2 : (LY === 'factory' || LY === 'yard') && x === 3); if (isH(q) && ++houses > big) q = L.find((x) => !isH(x)) !== undefined ? L.find((x) => !isH(x)) : KITS.length - 1;
      put.set(i + ',' + j, q); const cx = i * 12 + 6 + (r() - 0.5) * 1.6, cz = j * 12 + 6.4 + (r() - 0.5) * 1.2, p = B.pt(cx, cz), rot = Math.floor(r() * 4), rk = mulberry32((r() * 1e9) | 0);
      F = frame(p[0], p[1], (rot + B.rot) % 4, G0); KITS[q][1](rk);
      if (r() < 0.34) { const g = B.pt(i * 12 + (r() < 0.5 ? 0.6 : 11.4), j * 12 + 6.4); if (Math.abs(i * 12 + 6) > 36 || j > 1) { F = frame(g[0], g[1], B.rot, G0); const z0 = -2, z1 = 2; F.box(-0.25, -0.3, z0, 0.25, LINK[2], z1, LINK[0], LINK[1] ? T(LINK[1]) : undefined); rect(-0.25, z0, 0.25, z1); } }
    }
    F = null; const p = B.pt(36 + E / 2, 10); w.pois.push({ type: 'arena', name: { yard: '바깥 야적장', factory: '바깥 작업장', ruins: '바깥 유적', town: '바깥 마을' }[LY], x: p[0], z: p[1], r: 6, h: G0 });
  };
}
