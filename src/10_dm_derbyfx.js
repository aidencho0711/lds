// ============================================================
// 10_dm_derbyfx.js — v44 차량 난투 그림 도구 (모양만 — 규칙은 10_dm_modes.js)
//  · 입자 묶음: 연기 · 모래 · 물보라 · 불티를 한 번에 그림 (예전엔 스프라이트 하나가 그리기 한 번 — 차 16대가 뒤엉키면 120번).
//    경기 중엔 FX.puff(06_combat.js)도 여기로 와서 차 연기 · 먼지까지 그리기 두 번(보통 · 빛)으로 끝난다
//  · 유령(자전거) · 잔상(2인승 세단): 테두리가 빛나는 홀로그램 재질 (뼈대 있는 몸도)
//  · 작살 · 줄 · 얼음 껍질 · 발사대 · 용암 웅덩이 · 얼음 구멍 물
// ============================================================
const DFX = (() => {
  let L = null;   // { sc, A(보통), B(빛), t }
  // ---------- 텍스처 (코드로 그림 · 한 번만) ----------
  let smokeT = null, glowT = null, noiseT = null;
  function smokeTex() {
    if (smokeT) return smokeT;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = mulberry32(77);
    const blob = (x, y, R, a) => { const q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(0.55, `rgba(255,255,255,${a * 0.55})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); };
    blob(64, 64, 50, 0.5); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * 32; blob(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 12 + r() * 16, 0.2 + r() * 0.22); }
    // 뭉게뭉게: 어두운 얼룩을 살짝 (알파는 그대로)
    g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 22; i++) { const a = r() * TAU, d = r() * 40, R = 8 + r() * 14, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d + 6, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(150,150,150,0.4)'); q.addColorStop(1, 'rgba(150,150,150,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
    return (smokeT = new THREE.CanvasTexture(c));
  }
  function glowTex() {
    if (glowT) return glowT;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.25, 'rgba(255,255,255,0.75)'); q.addColorStop(0.6, 'rgba(255,255,255,0.18)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    return (glowT = new THREE.CanvasTexture(c));
  }
  // 이음매 없는 잡음 (R · G · B 가 서로 다른 무늬) — 용암 · 물
  function noiseTex() {
    if (noiseT) return noiseT;
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), r = mulberry32(991);
    const lay = (n) => { const v = new Float32Array(n * n); for (let i = 0; i < n * n; i++) v[i] = r(); return (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), fx = smoothstep01(X - i), fy = smoothstep01(Y - j), a = v[(j % n) * n + (i % n)], b = v[(j % n) * n + ((i + 1) % n)], d = v[((j + 1) % n) * n + (i % n)], e = v[((j + 1) % n) * n + ((i + 1) % n)]; return lerp(lerp(a, b, fx), lerp(d, e, fx), fy); }; };
    const ch = [[4, 8, 16, 32], [5, 10, 20, 40], [3, 6, 12, 24]].map((q) => q.map(lay));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = (y * S + x) * 4; for (let h = 0; h < 3; h++) { let s = 0, a = 0.5, t = 0; for (const f of ch[h]) { s += f(x / S, y / S) * a; t += a; a *= 0.55; } im.data[k + h] = clamp((s / t - 0.5) * 1.7 + 0.5, 0, 1) * 255; } im.data[k + 3] = 255; }
    g.putImageData(im, 0, 0); noiseT = new THREE.CanvasTexture(c); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; return noiseT;
  }

  // ---------- 입자 묶음 ----------
  class Batch {
    constructor(n, map, add) {
      this.n = n; this.next = 0; this.p = []; for (let i = 0; i < n; i++) this.p.push({ life: 0 });
      const g = new THREE.BufferGeometry(), idx = [], uv = new Float32Array(n * 8); this.pos = new Float32Array(n * 12); this.col = new Float32Array(n * 16);
      for (let i = 0; i < n; i++) { const a = i * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3); uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8); }
      const dyn = (arr, k) => { const b = new THREE.BufferAttribute(arr, k); b.setUsage(THREE.DynamicDrawUsage); return b; };
      g.setAttribute('position', dyn(this.pos, 3)); g.setAttribute('color', dyn(this.col, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.setDrawRange(0, 0);
      this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !add }));
      this.m.frustumCulled = false; this.m.renderOrder = add ? 6 : 5;
    }
    // x y z 자리 · vx vy vz 속도 · s0→s1 크기(m) · life 초 · col 색 · a 진하기 · grav 떨어지는 힘 · drag 공기 저항
    add(x, y, z, vx, vy, vz, s0, s1, life, col, a = 1, grav = 0, drag = 0) {
      const q = this.p[this.next]; this.next = (this.next + 1) % this.n;
      q.x = x; q.y = y; q.z = z; q.vx = vx; q.vy = vy; q.vz = vz; q.s0 = s0; q.s1 = s1; q.life = q.max = life; q.a = a; q.g = grav; q.d = drag;
      q.r = ((col >> 16) & 255) / 255; q.gr = ((col >> 8) & 255) / 255; q.b = (col & 255) / 255; q.rot = Math.random() * TAU; q.sp = (Math.random() - 0.5) * 1.4;
    }
    update(dt, cam) {
      const E = cam.matrixWorld.elements, rx = E[0], ry = E[1], rz = E[2], ux = E[4], uy = E[5], uz = E[6], P = this.pos, C = this.col; let n = 0;
      for (const q of this.p) {
        if (q.life <= 0) continue; q.life -= dt; if (q.life <= 0) continue;
        if (q.d) { const k = Math.exp(-q.d * dt); q.vx *= k; q.vz *= k; if (!q.g) q.vy *= k; } q.vy -= q.g * dt;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.sp * dt;
        const k = 1 - q.life / q.max, s = lerp(q.s0, q.s1, 1 - (1 - k) * (1 - k)) * 0.5, al = q.a * Math.min(1, k * 9) * (1 - k * k), c = Math.cos(q.rot) * s, w = Math.sin(q.rot) * s;
        const ax = rx * c + ux * w, ay = ry * c + uy * w, az = rz * c + uz * w, bx = ux * c - rx * w, by = uy * c - ry * w, bz = uz * c - rz * w, j = n * 12, i = n * 16;
        P[j] = q.x - ax - bx; P[j + 1] = q.y - ay - by; P[j + 2] = q.z - az - bz; P[j + 3] = q.x + ax - bx; P[j + 4] = q.y + ay - by; P[j + 5] = q.z + az - bz;
        P[j + 6] = q.x + ax + bx; P[j + 7] = q.y + ay + by; P[j + 8] = q.z + az + bz; P[j + 9] = q.x - ax + bx; P[j + 10] = q.y - ay + by; P[j + 11] = q.z - az + bz;
        for (let h = 0; h < 16; h += 4) { C[i + h] = q.r; C[i + h + 1] = q.gr; C[i + h + 2] = q.b; C[i + h + 3] = al; }
        n++;
      }
      const g = this.m.geometry; g.setDrawRange(0, n * 6); this.m.visible = n > 0; if (!n) return;
      const ap = g.attributes.position, ac = g.attributes.color; ap.updateRange.count = n * 12; ac.updateRange.count = n * 16; ap.needsUpdate = true; ac.needsUpdate = true;
    }
    free() { if (this.m.parent) this.m.parent.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
  }
  function init(sc) {
    dispose();
    const q = SETTINGS.quality === 'low' ? 0.55 : 1;
    L = { sc, A: new Batch(Math.round(340 * q), smokeTex(), false), B: new Batch(Math.round(200 * q), glowTex(), true), t: 0, q };
    sc.add(L.A.m); sc.add(L.B.m); warm(sc);
  }
  function dispose() { if (!L) return; L.A.free(); L.B.free(); if (L.w && L.w.parent) L.w.parent.remove(L.w); L = null; }
  function update(dt) {
    if (!L || !G.camera) return; L.t += dt; U.t.value = L.t;

    if (L.w && ++L.wn > 3) { if (L.w.parent) L.w.parent.remove(L.w); L.w = null; }
    L.A.update(dt, G.camera); L.B.update(dt, G.camera);
  }
  const far = (x, z, d) => { const p = G.camera && G.camera.position; return !p || (x - p.x) ** 2 + (z - p.z) ** 2 > d * d; };
  const smoke = (...a) => { if (L && !far(a[0], a[2], 130)) L.A.add(...a); };
  const glow = (...a) => { if (L && !far(a[0], a[2], 130)) L.B.add(...a); };
  // FX.puff 와 같은 뜻 (06_combat.js 가 차량 난투 중에 이리로 보냄): size → size × (1 + grow) · vy 떠오름
  function puff(x, y, z, col, size, life, grow, vy) { smoke(x, y, z, 0, vy || 0, 0, size * 1.15, size * 1.15 * (1 + (grow || 0) * 0.8), life, col, 0.95); }

  // ---------- 홀로그램 재질 (유령 · 잔상) ----------
  const U = { t: { value: 0 } };
  const HV = `varying vec3 vN; varying vec3 vV; varying float vY;
#include <common>
#include <skinning_pars_vertex>
void main() {
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 mv = modelViewMatrix * vec4(transformed, 1.0); vN = normalize(normalMatrix * objectNormal); vV = -mv.xyz; vY = (modelMatrix * vec4(transformed, 1.0)).y; gl_Position = projectionMatrix * mv;
}`, HF = `uniform vec3 c; uniform vec3 c2; uniform float o; uniform float t; varying vec3 vN; varying vec3 vV; varying float vY;
void main() {
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.7), s = 0.72 + 0.28 * sin(vY * 26.0 - t * 9.0);
  gl_FragColor = vec4(mix(c, c2, f) * (0.16 + f * 1.25) * s, o);
}`;
  const holoMat = (c, c2, o, skin) => new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c) }, c2: { value: new THREE.Color(c2) }, o: { value: o }, t: U.t }, vertexShader: HV, fragmentShader: HF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, skinning: !!skin });
  let HM = null;
  const holo = () => HM || (HM = { ghost: holoMat(0x6a4dff, 0xc9b4ff, 0.9, false), ghostS: holoMat(0x6a4dff, 0xc9b4ff, 0.9, true), after: holoMat(0xff2fb0, 0x7af0ff, 0.95, false) });
  // 유령으로 바꾸기 · 되돌리기: 그 차와 탄 사람의 메시 재질만 잠깐 바꿈 (모양 · 자세는 그대로)
  function ghostOn(v) {
    const H = holo(), list = [], take = (root) => root && root.traverse((m) => { if (!m.isMesh || m.userData.noGhost) return; list.push([m, m.material, m.castShadow]); m.material = m.isSkinnedMesh ? H.ghostS : H.ghost; m.castShadow = false; });
    take(v.P.root); for (const c of v.seats) if (c && c.root) take(c.root);
    return list;
  }
  function ghostOff(list) { const H = holo(); for (const [m, mat, cs] of list) { if (m.material === H.ghost || m.material === H.ghostS) m.material = mat; m.castShadow = cs; } }
  // 잔상: 차 모양 그대로(지오메트리를 같이 씀) 빛으로만 된 차 한 대 — 멀리서 쓰는 간략 모양이 있으면 그것으로 (가볍게)
  function clone(v) {
    const g = new THREE.Group(), H = holo(), inv = new THREE.Matrix4(); v.P.root.updateMatrixWorld(true); inv.copy(v.P.root.matrixWorld).invert();
    v.P.root.traverse((m) => {
      if (!m.isMesh || m.isSkinnedMesh || !m.visible || !m.geometry || m.userData.noGhost) return;
      let p = m.parent, ok = true; while (p && p !== v.P.root) { if (!p.visible) { ok = false; break; } p = p.parent; } if (!ok) return;
      const lo = m.geometry.userData && m.geometry.userData.lo; if (lo === 0) return;
      const o = new THREE.Mesh(lo && lo.isBufferGeometry ? lo : m.geometry, H.after); o.matrixAutoUpdate = false; o.matrix.multiplyMatrices(inv, m.matrixWorld); o.renderOrder = 4; g.add(o);
    });
    return g;
  }

  // ---------- 작살 (버기) ----------
  let HK = null;
  function hook() {
    if (!HK) {
      const S = new THREE.MeshPhongMaterial({ color: 0x9aa2aa, specular: 0xffffff, shininess: 70, flatShading: true }), D = new THREE.MeshLambertMaterial({ color: 0x3a3f44 }), rx = (q) => q.rotateX(Math.PI / 2);
      const barb = (a) => rx(new THREE.ConeGeometry(0.07, 0.42, 4)).rotateX(Math.PI).translate(0, 0.13, 0.42).rotateZ(a);
      HK = { S, D, parts: [[rx(new THREE.ConeGeometry(0.15, 0.6, 4)).translate(0, 0, 0.85), S], [rx(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 8)), D], [barb(0), S], [barb(TAU / 3), S], [barb(TAU * 2 / 3), S]], rope: new THREE.MeshLambertMaterial({ color: 0x1c1e20 }), cyl: new THREE.CylinderGeometry(1, 1, 1, 6, 1, true) };
    }
    const g = new THREE.Group(), h = new THREE.Group(), r = new THREE.Mesh(HK.cyl, HK.rope); for (const [q, m] of HK.parts) h.add(new THREE.Mesh(q, m)); r.frustumCulled = false; g.add(h); g.add(r); g.userData = { h, r }; return g;
  }
  const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function hookSet(g, ax, ay, az, bx, by, bz) {   // a: 윈치 · b: 작살 끝
    const { h, r } = g.userData; _d.set(bx - ax, by - ay, bz - az); const n = _d.length() || 1; _d.divideScalar(n);
    h.position.set(bx, by, bz); h.lookAt(bx + _d.x, by + _d.y, bz + _d.z); r.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); r.quaternion.setFromUnitVectors(_up, _d); r.scale.set(0.035, n, 0.035);
  }

  // ---------- 얼음 껍질 (빙판 호수 구멍에 빠졌다 튀어나온 차) ----------
  let IC = null;
  function ice(v) {
    if (!IC) {
      const r = mulberry32(5), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, key = new Map();
      for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(2)).join(); if (!key.has(k)) key.set(k, 0.9 + r() * 0.24); const s = key.get(k), x = p.getX(i) * s, y = p.getY(i) * s, z = p.getZ(i) * s, sq = (q) => Math.sign(q) * Math.pow(Math.abs(q), 0.62); p.setXYZ(i, sq(x), sq(y), sq(z)); }   // 네모에 가깝게 깎인 얼음덩이
      g.computeVertexNormals();
      const sp = []; for (let i = 0; i < 9; i++) sp.push([r() * TAU, 0.14 + r() * 0.12, 0.35 + r() * 0.5]);
      IC = { g, sp, cone: new THREE.ConeGeometry(1, 1, 5).translate(0, 0.5, 0), m: new THREE.MeshPhongMaterial({ color: 0xa8d8f4, emissive: 0x16384c, specular: 0xffffff, shininess: 140, transparent: true, opacity: 0.44, flatShading: true, depthWrite: false }), m2: new THREE.MeshPhongMaterial({ color: 0xe4f6ff, emissive: 0x2a4c60, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.82, flatShading: true }) };
    }
    const T = v.T, o = new THREE.Group(), a = new THREE.Mesh(IC.g, IC.m), hw = T.hw + (T.animal || T.two ? 0.5 : 0.28), hl = T.hl + 0.3, hh = (T.animal || T.two ? T.H + 0.8 : T.H) * 0.5 + 0.12; a.scale.set(hw, hh, hl); a.position.set(0, hh - 0.08, T.zc); a.userData.noGhost = true; o.add(a);
    for (const [an, w, h] of IC.sp) { const s = new THREE.Mesh(IC.cone, IC.m2); s.position.set(Math.sin(an) * hw * 0.95, 0.02, T.zc + Math.cos(an) * hl * 0.95); s.rotation.set(Math.cos(an) * 0.4, 0, -Math.sin(an) * 0.4); s.scale.set(w, h, w); s.userData.noGhost = true; o.add(s); }
    return o;
  }

  // ---------- 발사대 (예전 경사로 점프대 대신 — 밟으면 판이 치솟아 차를 앞으로 · 높이 쏘아 올림) ----------
  //  어느 쪽에서 밟아도 됨 (차가 가던 쪽으로 날아감) — 그래서 둥근 판 · 바깥으로 번지는 화살표
  let LP = null;
  function padTex() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
    g.fillStyle = '#23272b'; g.beginPath(); g.arc(0, 0, 127, 0, TAU); g.fill();
    for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#17181a' : '#e9b62c'; g.beginPath(); g.moveTo(Math.cos(i / 24 * TAU) * 100, Math.sin(i / 24 * TAU) * 100); g.arc(0, 0, 126, i / 24 * TAU + 0.12, (i + 1) / 24 * TAU + 0.12); g.arc(0, 0, 100, (i + 1) / 24 * TAU, i / 24 * TAU, true); g.fill(); }
    g.strokeStyle = '#0c0d0e'; g.lineWidth = 3; for (const r of [98, 126]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
    const r = mulberry32(3); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.12})`; g.lineWidth = 0.6 + r() * 1.4; const a = r() * TAU, d = r() * 118; g.beginPath(); g.moveTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a) * d + (r() - 0.5) * 44, Math.sin(a) * d + (r() - 0.5) * 44); g.stroke(); }
    g.fillStyle = '#0f1113'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.arc(Math.cos(a) * 88, Math.sin(a) * 88, 4, 0, TAU); g.fill(); }
    return new THREE.CanvasTexture(c);
  }
  function launcher(col) {
    if (!LP) {
      const chev = []; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; for (const s of [-1, 1]) chev.push(new THREE.BoxGeometry(0.62, 0.03, 0.17).translate(0.26 * s, 0, 0).rotateY(s * 0.7).translate(0, 0, 1.0).rotateY(a)); }
      const pos = []; for (const g of chev) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); g.dispose(); } const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      LP = { top: new THREE.MeshPhongMaterial({ map: padTex(), specular: 0x667078, shininess: 40 }), side: new THREE.MeshPhongMaterial({ color: 0x3a4046, specular: 0x8a949c, shininess: 50 }), rod: new THREE.MeshPhongMaterial({ color: 0xc4ccd2, specular: 0xffffff, shininess: 120 }),
        plate: new THREE.CylinderGeometry(2.35, 2.45, 0.16, 28, 1, true), plateT: new THREE.CircleGeometry(2.35, 28).rotateX(-Math.PI / 2).translate(0, 0.08, 0), rim: merge([new THREE.CylinderGeometry(2.95, 3.2, 0.1, 28, 1, true).translate(0, 0.05, 0), new THREE.RingGeometry(2.42, 2.95, 28).rotateX(-Math.PI / 2).translate(0, 0.1, 0)]), rodG: new THREE.CylinderGeometry(0.26, 0.26, 1, 12), hole: new THREE.CircleGeometry(2.45, 28).rotateX(-Math.PI / 2), chev: cg, dark: new THREE.MeshBasicMaterial({ color: 0x08090a }), tri: new THREE.RingGeometry(3.25, 3.42, 32).rotateX(-Math.PI / 2) };
    }
    const g = new THREE.Group(), gm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 });
    const rim = new THREE.Mesh(LP.rim, LP.side), hole = new THREE.Mesh(LP.hole, LP.dark), up = new THREE.Group(), pl = new THREE.Mesh(LP.plateT, LP.top), ps = new THREE.Mesh(LP.plate, LP.side), ch = new THREE.Mesh(LP.chev, gm), rods = [], halo = new THREE.Mesh(LP.tri, gm);
    hole.position.y = 0.02; halo.position.y = 0.05; pl.position.y = ps.position.y = 0.06; ch.position.y = 0.16; up.add(pl, ps, ch); g.add(rim, hole, up, halo);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(LP.rodG, LP.rod); r.position.set(Math.sin(i / 3 * TAU) * 1.4, 0, Math.cos(i / 3 * TAU) * 1.4); g.add(r); rods.push(r); }
    pl.receiveShadow = true; g.userData = { up, ch, gm, rods, hid: [hole, ps], t: 9, col }; return g;
  }
  // 발사대 움직임: 튀어 오름(0.09초) → 천천히 내려감(0.7초) · 평소엔 화살표가 번짐
  function launcherTick(g, dt) {
    const d = g.userData; d.t += dt; const h = d.t < 0.09 ? d.t / 0.09 : Math.max(0, 1 - (d.t - 0.16) / 0.7), k = d.t < 0.16 ? Math.min(1, h) : h * h, y = k * 1.15; d.up.position.y = y;
    for (const r of d.hid) r.visible = y > 0.02;   // 판이 내려가 있을 땐 안 보이는 부분
    for (const r of d.rods) { r.visible = y > 0.04; r.scale.y = Math.max(0.01, y); r.position.y = y / 2; }
    const p = (L ? L.t : 0) * 1.6 % 1; d.ch.scale.setScalar(0.75 + p * 0.95); d.gm.opacity = d.t < 0.86 ? 1 : 0.95 - p * 0.75;
  }

  // 여러 도형을 하나로 (위치 · 법선 — 이미 제자리로 옮긴 것들): 작은 장식이 저마다 그리기 한 번씩 쓰지 않게
  function merge(L2) {
    const Q = L2.map((g) => { const q = g.index ? g.toNonIndexed() : g; if (q !== g) g.dispose(); return q; }), n = Q.reduce((s, q) => s + q.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
    for (const q of Q) { pos.set(q.attributes.position.array, o); nor.set(q.attributes.normal.array, o); o += q.attributes.position.count * 3; q.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
  }

  // ---------- 용암 웅덩이 · 얼음 구멍 물 (움직이는 면 — 재질 하나를 모든 웅덩이가 같이 씀) ----------
  const PV = `varying vec3 vP;
#include <fog_pars_vertex>
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
  const LAVA_F = `uniform sampler2D n; uniform float t; varying vec3 vP;
#include <fog_pars_fragment>
void main() {
  vec2 p = vP.xz * 0.075; float a = texture2D(n, p + vec2(t * 0.006, t * 0.004)).r, b = texture2D(n, p * 2.3 + vec2(-t * 0.009, t * 0.006) + a * 0.14).g, d = texture2D(n, p * 0.6 - vec2(t * 0.003, 0.0)).b;
  float h = a * 0.5 + b * 0.5 + (d - 0.5) * 0.4, e = abs(h - 0.5), crust = smoothstep(0.5, 0.6, h);
  vec3 hot = mix(vec3(1.0, 0.24, 0.02), vec3(1.0, 0.82, 0.32), smoothstep(0.5, 0.2, h)); vec3 col = mix(hot, vec3(0.11, 0.035, 0.02) + vec3(0.5, 0.09, 0.0) * smoothstep(0.75, 0.6, h), crust);
  col += vec3(1.0, 0.42, 0.06) * (1.0 - smoothstep(0.0, 0.05, e)) * (0.65 + 0.25 * sin(t * 1.7 + a * 18.0));
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}`, WATER_F = `uniform sampler2D n; uniform float t; varying vec3 vP;
#include <fog_pars_fragment>
void main() {
  vec2 p = vP.xz * 0.12; float a = texture2D(n, p + vec2(t * 0.02, t * 0.013)).r, b = texture2D(n, p * 1.7 - vec2(t * 0.017, -t * 0.011)).g, w = a - b;
  vec3 V = normalize(cameraPosition - vP), N = normalize(vec3(w * 0.5, 1.0, (a + b - 1.0) * 0.4)); float f = pow(1.0 - max(dot(V, N), 0.0), 3.0);
  vec3 col = mix(vec3(0.015, 0.075, 0.12), vec3(0.03, 0.17, 0.24), a) + vec3(0.62, 0.78, 0.88) * f * 0.75; col += vec3(0.75, 0.9, 1.0) * smoothstep(0.2, 0.34, w) * 0.35;
  gl_FragColor = vec4(col, 1.0);
  #include <fog_fragment>
}`;
  let PM = null;
  function poolMat(kind) {
    if (!PM) { const mk = (f) => new THREE.ShaderMaterial({ uniforms: Object.assign({ n: { value: noiseTex() }, t: U.t }, THREE.UniformsUtils.clone(THREE.UniformsLib.fog)), vertexShader: PV, fragmentShader: f, fog: true, side: THREE.DoubleSide }); PM = { lava: mk(LAVA_F), hole: mk(WATER_F) }; }
    return PM[kind];
  }
  function pool(kind, r) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), poolMat(kind)); m.userData.keep = true; return m; }

  // 처음 쓸 때 셰이더를 만드느라 멈칫하지 않게: 시작 몇 프레임 동안 카메라 앞에 아주 작게 그려 둠
  //  묶음(WG)은 한 번만 만들어 다음 경기에도 씀 — 재질이 살아 있어야 셰이더가 지워지지 않는다
  function warm(sc) {
    if (!WG) { WG = new THREE.Group(); warmSet(WG); WG.scale.setScalar(0.0005); }
    if (G.camera) { G.camera.add(WG); WG.position.set(0, 0, -2); } else sc.add(WG); L.w = WG; L.wn = 0;
  }
  // 로딩 화면 뒤에서 이 경기의 모든 재질(차 16대 · 장식 · 스킬)을 한꺼번에 — 10_dm.js 가 로딩 마무리 직전에 부름
  function prewarm() { if (L) try { G.renderer.compile(L.sc, G.camera); } catch (e) { /* 처음 그릴 때 컴파일됨 */ } }
  let WG = null;
  function warmSet(g) {
    const H = holo(), b = new THREE.BoxGeometry(1, 1, 1), add = (o) => { o.frustumCulled = false; g.add(o); }; b.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(b.attributes.position.count * 3), 3));   // 색 속성이 없으면 정점 색 재질이 다른 셰이더로 만들어짐 (11_game.js warmFar)
   
    add(new THREE.Mesh(b, H.ghost)); add(new THREE.Mesh(b, H.after)); hook(); ice({ T: { hw: 1, hl: 1, H: 1, zc: 0 } }); add(new THREE.Mesh(b, IC.m)); add(new THREE.Mesh(b, IC.m2)); add(new THREE.Mesh(b, HK.S)); add(new THREE.Mesh(b, HK.rope));
    let sk1 = null; try { const sg = b.clone(), n = sg.attributes.position.count, bone = new THREE.Bone(); sg.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4), 4)); const sw = new Float32Array(n * 4); for (let i = 0; i < n; i++) sw[i * 4] = 1; sg.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); const sm = new THREE.SkinnedMesh(sg, H.ghostS); sm.add(bone); sm.bind(new THREE.Skeleton([bone])); add(sm); sk1 = sm; } catch (e) { console.warn(e); }
    // 경기 중에 처음 나오는 갈래들: 고리(양면) · 그림 붙은 판 · 번개 선 · 폭발 스프라이트 · 비치는 퐁(종)
    const T = { transparent: true, depthWrite: false }, D2 = { side: THREE.DoubleSide }, mb = (o) => add(new THREE.Mesh(b, new THREE.MeshBasicMaterial(o)));
    mb({}); mb(T); mb(Object.assign({}, T, D2)); mb(Object.assign({ map: glowTex() }, T)); mb(Object.assign({ map: glowTex() }, T, D2)); mb(Object.assign({ map: glowTex(), vertexColors: true }, T, D2)); mb(Object.assign({ vertexColors: true }, T, D2)); mb(Object.assign({ blending: THREE.AdditiveBlending, fog: false }, T)); mb(Object.assign({ vertexColors: true, fog: false }, T, D2)); mb({ vertexColors: true });
    add(new THREE.Mesh(b, new THREE.MeshPhongMaterial(Object.assign({}, T, D2)))); add(new THREE.Mesh(b, new THREE.MeshLambertMaterial(T))); add(new THREE.LineSegments(b, new THREE.LineBasicMaterial(T))); add(new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ map: glowTex() }, T)))); add(new THREE.Sprite(new THREE.SpriteMaterial(Object.assign({ map: glowTex(), fog: false }, T))));
    const KM = Knight.mats(); add(new THREE.Mesh(b, KM.metal));   // 중세기사 갑옷 (말 · 탄 사람)
    const so = (o, sh) => { const m = new THREE.Mesh(b, new THREE.MeshStandardMaterial(o)); m.receiveShadow = sh; add(m); }; so({}, false); so({}, true); so({ vertexColors: true }, false); so({ vertexColors: true }, true);
    if (sk1) { const m = new THREE.SkinnedMesh(sk1.geometry, KM.sMetal); m.bind(sk1.skeleton, sk1.bindMatrix); add(m); }
  }
  return { init, dispose, update, smoke, glow, puff, ghostOn, ghostOff, clone, hook, hookSet, ice, launcher, launcherTick, prewarm, merge, pool, poolMat, get on() { return !!L; }, get low() { return !!L && L.q < 1; } };
})();
