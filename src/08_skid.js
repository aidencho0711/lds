// ============================================================
// 08_skid.js — 바닥에 남는 검은 타이어 자국 (v34)
//  · 미끄러지는 바퀴(드리프트 · 급제동 · 옆미끄럼 · 급출발)가 지나간 자리에 띠, 세게 부딪친 자리에 짧은 자국 여러 줄
//  · 메시 하나(사각형 띠 고리 버퍼): 가득 차면 가장 오래된 것부터 덮어쓰고, 시간이 지나면 옅어져 사라짐
//  · 08_vehicle.js 가 부름: Skid.wheel(줄 번호, 접지점, 법선, 진행 방향, 폭, 세기) · Skid.scuff(점, 세기, 반지름)
//  · 같이 하기: 다른 기기가 움직이는 차는 받은 '미끄러짐' 표시(10_net.js 플래그 16)와 급감속으로 같은 자리에 그림
// ============================================================
const Skid = (() => {
  const LIFE = 50;   // 초 — 마지막 40% 동안 옅어짐
  let scene = null, mesh = null, geo = null, mat = null, N = 0, head = 0, lo = 1e9, hi = -1, wrap = false;
  let P = null, B = null, A = null;
  const tracks = new Map();
  const VS = 'attribute float aB; attribute float aS; uniform float uT; uniform float uL; varying float vA;\n#include <fog_pars_vertex>\nvoid main() {\n  float age = uT - aB;\n  vA = aS * clamp((uL - age) / (uL * 0.4), 0.0, 1.0) * step(0.0, age);\n  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);\n  gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}';
  const FS = 'uniform vec3 uC; varying float vA;\n#include <fog_pars_fragment>\nvoid main() {\n  if (vA < 0.01) discard;\n  gl_FragColor = vec4(uC, vA);\n#include <fog_fragment>\n}';
  function init(sc) {
    dispose(); scene = sc;
    N = SETTINGS.quality === 'low' ? 1400 : 2600;
    P = new Float32Array(N * 12); B = new Float32Array(N * 4).fill(-1e6); A = new Float32Array(N * 4);
    const idx = new (N * 4 > 65535 ? Uint32Array : Uint16Array)(N * 6);
    for (let q = 0; q < N; q++) { const v = q * 4, i = q * 6; idx[i] = v; idx[i + 1] = v + 1; idx[i + 2] = v + 2; idx[i + 3] = v; idx[i + 4] = v + 2; idx[i + 5] = v + 3; }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aB', new THREE.BufferAttribute(B, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aS', new THREE.BufferAttribute(A, 1).setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uL: { value: LIFE }, uC: { value: new THREE.Color(0x0a0a0a) } }]),
      vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, fog: true,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
    });
    mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.name = 'skid';
    sc.add(mesh); head = 0; lo = 1e9; hi = -1; wrap = false; tracks.clear();
  }
  function dispose() {
    if (mesh && scene) scene.remove(mesh);
    if (geo) geo.dispose(); if (mat) mat.dispose();
    mesh = geo = mat = null; scene = null; tracks.clear();
  }
  // 사각형 하나 (네 꼭짓점: a0 a1 = 이전 끝, b1 b0 = 새 끝)
  function quad(ax0, ay0, az0, ax1, ay1, az1, bx1, by1, bz1, bx0, by0, bz0, s0, s1) {
    const q = head, o = q * 12, t = G.time;
    P[o] = ax0; P[o + 1] = ay0; P[o + 2] = az0; P[o + 3] = ax1; P[o + 4] = ay1; P[o + 5] = az1;
    P[o + 6] = bx1; P[o + 7] = by1; P[o + 8] = bz1; P[o + 9] = bx0; P[o + 10] = by0; P[o + 11] = bz0;
    const k = q * 4; B[k] = B[k + 1] = B[k + 2] = B[k + 3] = t; A[k] = A[k + 1] = s0; A[k + 2] = A[k + 3] = s1;
    if (q < lo) lo = q; if (q > hi) hi = q;
    head = (head + 1) % N; if (head === 0) wrap = true;
  }
  // 바닥에서 띄우는 높이: 도로 그림(02_world_road.js RD.off 4cm · 차선 6.5cm)보다 위 — v42.71 예전엔 3.5cm 라 포장도로에서는 자국이 도로 밑에 숨어 안 보였음
  const liftAt = (x, y, z) => { const s = surfaceAt(x, z); return (s === 4 || s === 5 || s === 11) && y < heightAt(x, z) + 0.12 ? 0.075 : 0.035; };
  // 바퀴 자국 줄: key 마다 마지막 끝을 기억해 이어 그림 (세기 0 이면 줄이 끊김)
  function wheel(key, x, y, z, nx, ny, nz, dx, dz, w, s) {
    if (!mesh) return;
    if (!(s > 0.04) || !Number.isFinite(x + y + z)) { tracks.delete(key); return; }   // v34.13 위치가 없으면(숫자 아님) 그리지 않음 — 자국 때문에 게임이 멈추지 않게
    let tr = tracks.get(key);
    if (tr) { const mx = x - tr.x, mz = z - tr.z; if (mx * mx + mz * mz > 0.04) { dx = mx; dz = mz; } }   // v44 바퀴가 실제로 간 쪽으로 (제자리에서 돌 때 — 도넛 스핀 — 자국이 나뭇가지처럼 갈라지던 것)
    let L = Math.hypot(dx, dz); if (L < 1e-3) { if (!tr) return; dx = x - tr.x; dz = z - tr.z; L = Math.hypot(dx, dz) || 1; }
    dx /= L; dz /= L;
    // 옆 방향 = 법선 × 진행 방향 (땅 기울기를 따라 눕힘)
    let sx = ny * dz, sy = nz * dx - nx * dz, sz = -ny * dx; const sl = Math.hypot(sx, sy, sz) || 1; sx *= w / 2 / sl; sy *= w / 2 / sl; sz *= w / 2 / sl;
    const lift = liftAt(x, y, z), px = x + nx * lift, py = y + ny * lift, pz = z + nz * lift;
    const t = G.time;
    if (!tr || t - tr.t > 0.15 || Math.hypot(x - tr.x, z - tr.z) > 3.5) { tracks.set(key, { x, z, t, s, l: [px + sx, py + sy, pz + sz], r: [px - sx, py - sy, pz - sz] }); return; }
    if (Math.hypot(x - tr.x, z - tr.z) < 0.22) { tr.t = t; return; }
    const l = [px + sx, py + sy, pz + sz], r = [px - sx, py - sy, pz - sz];
    quad(tr.l[0], tr.l[1], tr.l[2], tr.r[0], tr.r[1], tr.r[2], r[0], r[1], r[2], l[0], l[1], l[2], tr.s, s);
    tr.x = x; tr.z = z; tr.t = t; tr.s = s; tr.l = l; tr.r = r;
  }
  // 땅 위 짧은 줄 하나 (충돌 자국)
  function streak(x0, z0, x1, z1, w, s, feet) {
    let y0 = groundAt(x0, z0, feet), y1 = groundAt(x1, z1, feet); y0 += liftAt(x0, y0, z0); y1 += liftAt(x1, y1, z1);
    if (Math.abs(y1 - y0) > 0.6) return;
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz) || 1, sx = dz / L * w / 2, sz = -dx / L * w / 2;
    quad(x0 + sx, y0, z0 + sz, x0 - sx, y0, z0 - sz, x1 - sx, y1, z1 - sz, x1 + sx, y1, z1 + sz, s * 0.7, s);
  }
  // 세게 부딪친 자리: 사방으로 짧게 그은 검은 줄 여러 개 (세기 0~1, 반지름 m)
  function scuff(x, y, z, s, r = 1.4) {
    if (!mesh || !(s > 0.05) || !Number.isFinite(x + y + z)) return;
    if (WATER_Y > heightAt(x, z) + 0.1 && groundAt(x, z, y + 0.3) <= heightAt(x, z) + 0.05) return;   // 물 위는 안 남김
    const n = 3 + Math.round(s * 4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, d0 = Math.random() * r * 0.35, d1 = d0 + r * (0.35 + Math.random() * 0.65);
      streak(x + Math.sin(a) * d0, z + Math.cos(a) * d0, x + Math.sin(a) * d1, z + Math.cos(a) * d1, 0.12 + Math.random() * 0.14, Math.min(1, s * (0.75 + Math.random() * 0.4)), y + 0.5);
    }
  }
  // 매 프레임: 시간 · 바뀐 부분만 GPU 로
  function update() {
    if (!mesh) return;
    mat.uniforms.uT.value = G.time;
    if (hi < 0 && !wrap) return;
    if (hi >= 0) {
      // 아직 GPU 로 안 올라간 앞 구간(그리기 전에 여러 번 불림)과 합침 — 덮어쓰면 그 사이 자국이 안 보임
      const upd = (a, k) => { const r = a.updateRange; let o = lo * k, e = (hi + 1) * k; if (r.count !== -1) { o = Math.min(o, r.offset); e = Math.max(e, r.offset + r.count); } r.offset = o; r.count = e - o; a.needsUpdate = true; };
      upd(geo.attributes.position, 12); upd(geo.attributes.aB, 4); upd(geo.attributes.aS, 4);
    }
    lo = 1e9; hi = -1;
    // 오래 끊긴 줄 정리
    if (tracks.size > 64) { const t = G.time; for (const [k, tr] of tracks) if (t - tr.t > 1) tracks.delete(k); }
  }
  function count() { let c = 0; if (B) for (let q = 0; q < N; q++) if (G.time - B[q * 4] < LIFE) c++; return c; }
  const tint = (c) => { if (mat) mat.uniforms.uC.value.setHex(c); };   // v44 얼음 위 자국은 검은 고무가 아니라 긁힌 푸른 줄 (10_dm_modes.js)
  return { tint, init, dispose, wheel, scuff, update, count, get mesh() { return mesh; } };
})();
