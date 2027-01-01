// ============================================================
// 10_lobbies_ny.js — v46 로비 화면 「새해 해돋이 언덕」 + 첫 접속 확인(NYGate)
//  · 바다 위로 첫 해가 떠오르는 언덕: 실제 해돋이 하늘 사진(02_sky.js sunrise) · 하늘이 비치는 바다와 해까지 이어지는 금빛 물길 · 안개 낀 섬 · 불 켠 고깃배
//  · 종각(08_newyear.js) · 청사초롱 줄 · 굽은 소나무 · 돌탑 · 솟대 · 바람에 흔들리는 마른 풀 · 하늘의 방패연 넷(실까지) · 떠오르는 소원등 · 먼 바다의 불꽃
//  · 2027 = 붉은 양의 해: 한지 등 어미 양과 새끼 양 둘 · 받침대는 붉은 옻칠에 금 구름 무늬
//  · 모두가 가지는 로비 (새해 업데이트 뒤 처음 접속하면 한 번 이 로비로 바뀜 — NYGate)
//  · 그리기: 서 있는 것은 묶고(10_lobbies_bake.js) 등 · 풀 · 소원등은 인스턴스 · 점광원 2개
// ============================================================
(() => {
  const AZ = 0.2, EL = 2.5, SEA = -14, R1 = 2027;
  const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {})), bas = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  const ctex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const ENV = { sky: 'sunrise', skyAz: AZ, skyEl: EL, top: 0x4d6a94, hor: 0xf6b98a, fog: 0xe6b6a0, near: 30, far: 420, sun: 0xffd6ac, sunI: 0.9, hemiS: 0xf2e0ea, hemiG: 0x80685a, hemiI: 0.78, dir: [0.48, 0.62, 0.62] };
  // 언덕 높이: 가운데는 평평 · 바다 쪽(-z)은 내리막 뒤 벼랑 · 옆은 낮은 굴곡
  const hgt = (x, z) => { const r = Math.hypot(x, z), d = Math.max(0, -z - 6), side = Math.max(0, Math.abs(x) - 9); let y = -d * 0.05 - d * d * 0.008; const n = smoothstep01(clamp((r - 5) / 6, 0, 1)); y += n * (Math.sin(x * 0.55 + 1.2) * 0.12 + Math.sin(z * 0.7 + x * 0.3) * 0.1 - 0.05) + side * side * 0.004; if (z < -19) y -= (-19 - z) * (-19 - z) * 0.3; if (side > 22) y -= (side - 22) * 0.9; return y; };

  function ground(root) {
    const g = new THREE.PlaneGeometry(90, 64, 72, 54).rotateX(-Math.PI / 2), p = g.attributes.position, c = [], a = new THREE.Color(0x9a8250), b = new THREE.Color(0x6f6a40), e = new THREE.Color(0x6a5a48), k = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 2; p.setZ(i, z); p.setY(i, hgt(x, z) + 0.012); const n = 0.5 + 0.5 * Math.sin(x * 0.8 + Math.sin(z * 0.6) * 2); k.copy(a).lerp(b, n).lerp(e, clamp((-z - 19) / 5, 0, 1)); c.push(k.r, k.g, k.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const tex = ctex(512, 512, (q, W, H) => { q.fillStyle = '#d2c6a4'; q.fillRect(0, 0, W, H); const R = mulberry32(5), C = ['rgba(120,98,54,0.5)', 'rgba(244,226,170,0.55)', 'rgba(96,100,56,0.45)', 'rgba(176,148,88,0.5)']; q.lineCap = 'round'; for (let i = 0; i < 5200; i++) { const x = R() * W, y = R() * H, a = -Math.PI / 2 + (R() - 0.5) * 1.5, l = 5 + R() * 13; q.strokeStyle = C[(R() * 4) | 0]; q.lineWidth = 0.8 + R() * 1.3; for (const ox of [0, x < 20 ? W : x > W - 20 ? -W : 0]) { q.beginPath(); q.moveTo(x + ox, y); q.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); } } }, 22);
    const m = new THREE.Mesh(g, lam(0xffffff, { vertexColors: true, map: tex })); m.receiveShadow = true; root.add(m);
  }
  // 바다: 물결 법선 → 반사한 하늘 사진(Sky.LOOK) + 해 쪽 반짝임 · 아주 먼 곳까지(깊이만 잘라 둠)
  function sea(root, upd) {
    const U = Object.assign(Sky.uniforms(Object.assign({}, TIMES.day, ENV)), { uT: { value: 0 }, uFog: { value: new THREE.Color(ENV.fog) } }), st = { on: U.uMix.value >= 1, t: 0 };
    const g = new THREE.RingGeometry(14, 5000, 96, 26).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), q = 14 * Math.pow(5000 / 14, (r - 14) / 4986); p.setXYZ(i, x / r * q, 0, z / r * q); }
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, fog: false, vertexShader: 'varying vec3 vW; void main() { vW = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999); }',
      fragmentShader: Sky.LOOK + `
uniform float uT; uniform vec3 uFog; uniform vec3 uSun; varying vec3 vW;
vec2 wv(vec2 p, vec2 d, float f, float s) { float a = dot(p, d) * f + uT * s; return d * cos(a + 0.6 * sin(dot(p, d.yx) * f * 0.37 + uT * 0.3)) ; }
float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 V = vW - cameraPosition; float D = length(V); V /= D; vec2 p = vW.xz; float k = 1.0 / (1.0 + D * 0.004);
  vec2 n = wv(p, vec2(0.8, 0.6), 0.22, 0.9) * 0.05 + wv(p, vec2(-0.45, 0.89), 0.41, 1.3) * 0.04 + wv(p, vec2(0.97, -0.24), 0.93, 1.9) * 0.032 * k + wv(p, vec2(0.28, 0.96), 1.7, 2.7) * 0.026 * k;
  vec3 N = normalize(vec3(n.x, 1.0, n.y)), R = reflect(V, N); R.y = abs(R.y) + 0.012;
  float fr = 0.25 + 0.75 * pow(1.0 - clamp(dot(-V, N), 0.0, 1.0), 4.0); vec3 c = mix(vec3(0.13, 0.2, 0.3), skyLook(normalize(R)), fr);
  vec2 hv = normalize(V.xz), hs = normalize(uSun.xz); float az = acos(clamp(dot(hv, hs), -1.0, 1.0)), w = 0.035 + 0.07 * exp(-D * 0.006);   // 해까지 이어지는 금빛 물길
  float path = exp(-az * az / (w * w)), sp = pow(0.5 + 0.5 * sin(p.y * 0.9 * k + n.x * 40.0 + uT * 1.6), 3.0) * pow(0.5 + 0.5 * sin(p.x * 0.6 * k + n.y * 46.0 - uT * 1.1), 2.0);
  c += vec3(1.0, 0.66, 0.36) * path * (0.3 + 1.5 * sp); c += vec3(1.0, 0.5, 0.3) * exp(-az * az * 18.0) * 0.12;
  c = mix(min(c, vec3(1.0)), uFog, smoothstep(300.0, 4200.0, D) * 0.75); c += (h2(gl_FragCoord.xy) - 0.5) / 200.0; gl_FragColor = vec4(c, 1.0);
}` })); m.position.y = SEA; m.frustumCulled = false; root.add(m);
    upd.push((dt, t, sc) => { U.uT.value = t % 2000; Sky.tick(U, st, 'sunrise'); if (sc.fog) U.uFog.value.copy(sc.fog.color); });
  }
  // 섬: 안개에 잠긴 실루엣 (멀수록 옅게)
  function isle(root, az, D, w, h, seed, col) {
    const R = mulberry32(seed), n = 40, pos = [], c = [], ix = [], a = new THREE.Color(col), f = new THREE.Color(0xf0bea4), ph = R() * 6; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, e = Math.pow(Math.max(0, 1 - u * u), 0.7), y = h * e * (0.62 + 0.25 * Math.sin(u * 3.1 + ph) + 0.13 * Math.sin(u * 7.7 + ph * 2)) + e * R() * h * 0.05; pos.push(u * w, 0, 0, u * w, y, 0); c.push(...a.clone().lerp(f, 0.72).toArray(), ...a.toArray()); if (i) { const b = i * 2; ix.push(b - 2, b, b - 1, b - 1, b, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, bas(0xffffff, { vertexColors: true, fog: false, side: THREE.DoubleSide })); m.position.set(Math.sin(az) * D, SEA, -Math.cos(az) * D); m.rotation.y = -az; root.add(m);
  }
  function boat(root, upd, glow, az, D, s, ph) {
    const g = new THREE.Group(), d = bas(0x3a2a34, { fog: false }), b = (w, h, l, x, y, z, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), d); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); }; b(10, 1.3, 3, 0, 0.7, 0); b(3, 1.1, 2.6, 6, 1.1, 0, 0.3); b(3, 2.4, 2.4, -2.6, 2.3, 0); b(0.2, 6, 0.2, 1, 4, 0); b(0.16, 7, 0.16, -1, 4.2, 0, 0.75);
    for (const [x, y, k] of [[1, 7, 7], [-2.6, 3.9, 4], [4, 3.2, 4]]) { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xffe0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.position.set(x, y, 0); q.scale.setScalar(k); g.add(q); }
    g.position.set(Math.sin(az) * D, SEA, -Math.cos(az) * D); g.rotation.y = -az + 0.3; g.scale.setScalar(s); root.add(g); upd.push((dt, t) => { g.position.y = SEA + Math.sin(t * 0.8 + ph) * 0.25; g.rotation.z = Math.sin(t * 0.6 + ph) * 0.03; }); return g;
  }
  // 마른 풀: 잎 다섯 갈래 한 포기 · 끝이 금빛 · 바람(셰이더)
  function grass(root, upd, n) {
    const B = [], C = [], R = mulberry32(77), bl = (a, l, w, o) => { const x = Math.cos(a), z = Math.sin(a), tx = x * l * 0.45, tz = z * l * 0.45; B.push(-z * w + x * o, 0, x * w + z * o, z * w + x * o, 0, -x * w + z * o, tx + x * o, l, tz + z * o); C.push(0, 0, 1); }; for (let i = 0; i < 7; i++) bl(i * 2.4, 0.34 + (i % 3) * 0.12, 0.016, 0.03);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(C, 1)); const I = []; for (let i = 0; i < n * 4 && I.length < n * 4; i++) { const a = R() * TAU, r = 3.2 + Math.pow(R(), 0.8) * 20, x = Math.cos(a) * r, z = Math.sin(a) * r - 2; if (z > 3.4 || z < -19 || (Math.abs(x) < 2.9 && z > -4)) continue; I.push(x, hgt(x, z), z, (0.55 + R() * 0.8) * (r > 9 ? 1.35 : 0.85)); } g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array(I), 4)); g.instanceCount = I.length / 4;
    const U = { uT: { value: 0 }, uFog: { value: new THREE.Color(ENV.fog) } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute float aH; attribute vec4 aI; uniform float uT; varying float vH; varying float vD; varying float vR;
void main() { vR = fract(aI.x * 7.31 + aI.z * 3.17); float a = vR * 6.283, c = cos(a), s = sin(a); vec3 p = position * vec3(1.0, 1.0, 1.0) * aI.w; p.xz = mat2(c, s, -s, c) * p.xz; float w = sin(uT * 1.5 + aI.x * 0.5 + aI.z * 0.35) * 0.5 + sin(uT * 3.1 + aI.x * 1.3) * 0.18 + 0.35; p.x += w * aH * 0.16 * aI.w; vH = aH; vec4 mv = viewMatrix * vec4(p + aI.xyz, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: 'uniform vec3 uFog; varying float vH; varying float vD; varying float vR; void main() { vec3 c = mix(vec3(0.36, 0.3, 0.17), mix(vec3(0.98, 0.78, 0.46), vec3(0.8, 0.72, 0.42), vR), vH); gl_FragColor = vec4(mix(c, uFog, smoothstep(14.0, 90.0, vD) * 0.6), 1.0); }' })); m.frustumCulled = false; root.add(m); upd.push((dt, t) => { U.uT.value = t; });
  }
  // 굽은 소나무: 기둥 · 가지(관) + 납작한 솔잎 뭉치
  function pine(root, x, z, k) {
    const g = new THREE.Group(), R = mulberry32(31), bark = lam(0x6a4634), V = (a) => new THREE.Vector3(a[0], a[1], a[2]), tube = (P, r0, r1) => { const cv = new THREE.CatmullRomCurve3(P.map(V)), n = 16, tg = new THREE.TubeGeometry(cv, n, 1, 7), p = tg.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, c); const r = lerp(r0, r1, i / n) * (1 + 0.12 * Math.sin(i * 2.3)); for (let j = 0; j <= 7; j++) { const q = i * 8 + j; v.fromBufferAttribute(p, q).sub(c).multiplyScalar(r).add(c); p.setXYZ(q, v.x, v.y, v.z); } } tg.computeVertexNormals(); const m = new THREE.Mesh(tg, bark); m.castShadow = m.receiveShadow = true; g.add(m); return cv; };
    tube([[0, -0.3, 0], [0.25, 1.2, 0.1], [-0.1, 2.4, 0], [0.7, 3.7, -0.1], [1.9, 4.9, 0]], 0.3, 0.09); const br = [[[0.1, 2.2, 0], [-1.0, 2.9, 0.3], [-1.9, 3.0, 0.5]], [[0.3, 3.1, 0], [1.5, 3.2, 0.5], [2.7, 3.5, 0.6]], [[0.7, 3.8, 0], [0.1, 4.6, -0.3], [-0.8, 4.9, -0.4]], [[1.5, 4.6, 0], [2.6, 4.7, -0.2], [3.5, 5.0, -0.2]]]; for (const b of br) tube(b, 0.11, 0.04);
    const C = [[-1.9, 3.25, 0.5, 1.0], [-1.1, 3.35, 0.2, 0.7], [2.7, 3.8, 0.6, 1.05], [1.8, 3.6, 0.4, 0.7], [-0.8, 5.15, -0.4, 0.95], [0.1, 5.0, -0.3, 0.7], [3.5, 5.3, -0.2, 0.95], [2.0, 5.3, 0, 1.15], [2.7, 5.0, -0.1, 0.7]], im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lam(0xffffff), C.length * 11), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c0 = new THREE.Color(0x24492f), c1 = new THREE.Color(0x8f9a50), cc = new THREE.Color(); let i = 0;
    for (const c of C) for (let j = 0; j < 11; j++) { const a = R() * TAU, r = Math.sqrt(R()) * c[3]; p.set(c[0] + Math.cos(a) * r, c[1] + (1 - r / c[3]) * 0.24 + R() * 0.08, c[2] + Math.sin(a) * r * 0.8); q.setFromEuler(e.set(R() * 3, R() * 3, 0)); const k2 = 0.24 + R() * 0.2; im.setMatrixAt(i, m4.compose(p, q.setFromEuler(e.set(0, R() * 6, 0)), s.set(k2 * 1.5, k2 * 0.62, k2 * 1.5))); im.setColorAt(i++, cc.copy(c0).lerp(c1, R() * 0.55)); } im.castShadow = true; g.add(im);
    g.position.set(x, hgt(x, z), z); g.scale.setScalar(k); root.add(g);
  }
  function cairn(root, x, z, k, seed) { const R = mulberry32(seed), cs = [0x8a8478, 0x9c9486, 0x746e66, 0xa89c8a]; let y = hgt(x, z); for (let i = 0; i < 7; i++) { const r = (0.42 - i * 0.05) * k, h = (0.17 - i * 0.012) * k, g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const n = 1 + 0.1 * Math.sin(p.getX(j) * 5 + seed + i) + 0.07 * Math.sin(p.getZ(j) * 6 + i * 2); p.setXYZ(j, p.getX(j) * r * n, p.getY(j) * h * 0.62, p.getZ(j) * r * n * 0.86); } g.computeVertexNormals(); const m = new THREE.Mesh(g, lam(cs[(R() * 4) | 0])); m.position.set(x + (R() - 0.5) * 0.06 * k, y + h * 0.5, z + (R() - 0.5) * 0.06 * k); m.rotation.y = R() * 6; m.castShadow = m.receiveShadow = true; root.add(m); y += h * 1.02; } }
  function sotdae(root, x, z, H, ry) { const w = lam(0x5a4030), g = new THREE.Group(), a = (geo, px, py, pz, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, w); m.position.set(px, py, pz); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); }; a(new THREE.CylinderGeometry(0.04, 0.06, H, 7), 0, H / 2, 0); const b = new THREE.SphereGeometry(0.16, 12, 8); b.scale(1, 0.62, 2); a(b, 0, H + 0.1, 0); a(new THREE.CylinderGeometry(0.035, 0.05, 0.28, 7), 0, H + 0.24, 0.24, 0.5); const hd = new THREE.SphereGeometry(0.075, 10, 8); hd.scale(1, 1, 1.25); a(hd, 0, H + 0.37, 0.33); a(new THREE.ConeGeometry(0.03, 0.16, 6), 0, H + 0.36, 0.47, Math.PI / 2); a(new THREE.ConeGeometry(0.1, 0.24, 5), 0, H + 0.15, -0.36, -Math.PI / 2 - 0.4); g.position.set(x, hgt(x, z), z); g.rotation.y = ry; root.add(g); }
  const padTex = () => ctex(512, 512, (q, W) => {
    const c = W / 2, r = q.createRadialGradient(c, c, 30, c, c, c); r.addColorStop(0, '#a8202a'); r.addColorStop(0.75, '#7e121c'); r.addColorStop(1, '#4c0a10'); q.fillStyle = r; q.fillRect(0, 0, W, W); q.strokeStyle = '#e8bc5a'; q.lineCap = 'round';
    for (const [R0, w] of [[246, 7], [232, 2], [150, 2]]) { q.lineWidth = w; q.beginPath(); q.arc(c, c, R0, 0, TAU); q.stroke(); }
    for (let i = 0; i < 12; i++) { q.save(); q.translate(c, c); q.rotate(i / 12 * TAU); q.translate(0, -191); q.lineWidth = 3.4; for (const s of [-1, 1]) { q.beginPath(); q.moveTo(0, 14); q.bezierCurveTo(s * 10, -18, s * 42, -16, s * 36, 6); q.bezierCurveTo(s * 32, 20, s * 14, 16, s * 18, 4); q.stroke(); } q.fillStyle = '#e8bc5a'; q.beginPath(); q.arc(0, -16, 5, 0, TAU); q.fill(); q.restore(); }
    for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const a = (i + k * 0.5) / 16 * TAU, d = 112 - k * 36; q.lineWidth = 2.2; q.fillStyle = k ? 'rgba(240,200,110,0.35)' : 'rgba(232,188,90,0.18)'; q.beginPath(); q.ellipse(c + Math.cos(a) * d, c + Math.sin(a) * d, 32 - k * 8, 15 - k * 3, a, 0, TAU); q.fill(); q.stroke(); }
    q.fillStyle = '#e8bc5a'; q.beginPath(); q.arc(c, c, 42, 0, TAU); q.fill(); q.fillStyle = '#7e121c'; q.font = '900 34px "Saira Condensed",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(String(R1), c, c + 2);
  });

  LOBBY_FX.newyear = (sc, o) => {
    const root = new THREE.Group(), upd = [], keep = [], low = SETTINGS.quality === 'low', glow = o.glowTex(), R = mulberry32(2027), rr = (a, b) => a + (b - a) * R();
    ground(root); sea(root, upd); grass(root, upd, low ? 420 : 1100);
    isle(root, -0.52, 620, 190, 74, 3, 0xa8788a); isle(root, 0.62, 560, 170, 66, 8, 0xa2748a); isle(root, -0.2, 430, 62, 34, 5, 0x8a5e78); isle(root, 0.4, 380, 48, 28, 13, 0x84587a); isle(root, -0.36, 320, 40, 30, 21, 0x70486a);
    keep.push(boat(root, upd, glow, 0.05, 235, 1, 0), boat(root, upd, glow, 0.31, 300, 1.1, 2));
    // 받침대
    const top = new THREE.Mesh(new THREE.CircleGeometry(2.18, 48), lam(0xffffff, { map: padTex(), emissive: 0x1c0608 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.205; top.receiveShadow = true; root.add(top);
    const gm = new THREE.MeshStandardMaterial({ color: 0xe0b450, metalness: 0.85, roughness: 0.3, emissive: 0x3a2608 }); for (const [r, w, y] of [[2.2, 0.045, 0.2], [2.38, 0.03, 0.03]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 60), gm); t.rotation.x = Math.PI / 2; t.position.y = y; t.castShadow = true; root.add(t); }
    // 종각 · 디딤돌 · 돌탑 · 솟대 · 소나무
    const P = NY.pavilion('해돋이 종각'), px = 8.3, pz = -11; P.g.position.set(px, hgt(px, pz) - 0.12, pz); P.g.rotation.y = -0.5; P.g.scale.setScalar(0.82); root.add(P.g);
    for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(2.6, 6.4, u) + Math.sin(u * 5) * 0.35, z = lerp(-2.4, -8.6, u), m = new THREE.Mesh(new THREE.CylinderGeometry(0.42 + (i % 3) * 0.06, 0.48 + (i % 3) * 0.06, 0.12, 9), lam([0x9a9284, 0x8a8478, 0xa59c8c][i % 3])); m.position.set(x, hgt(x, z) + 0.03, z); m.rotation.y = i * 1.3; m.scale.z = 0.8; m.receiveShadow = true; root.add(m); }
    cairn(root, -3.0, -4.9, 1.25, 4); cairn(root, 3.1, -5.9, 1.0, 9); cairn(root, 5.9, -5.0, 1.5, 15); sotdae(root, 4.5, -6.8, 3.1, 0.5); sotdae(root, 4.95, -7.3, 2.5, 0.2); pine(root, -5.6, -9.6, 1.05);
    // 청사초롱: 줄 셋 · 앞쪽 등대 둘
    const L = [], line = [], red = lam(0x9c2f26, { emissive: 0x2c0a06 }), poles = [[-9.4, -5.4], [-3.3, -7.7], [3.9, -8.2]], tp = poles.map(([x, z]) => [x, hgt(x, z) + 4.35, z]);
    for (const [x, y, z] of tp) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.5, 8), red); m.position.set(x, y - 2.2, z); m.castShadow = true; root.add(m); }
    NY.strand(tp[0], tp[1], 5, 0.7, L, line); NY.strand(tp[1], tp[2], 6, 0.85, L, line); NY.strand(tp[2], [5.9, hgt(px, pz) + 3.9, -8.2], 2, 0.3, L, line); const lp = NY.lamps(L, 1.15); root.add(lp, NY.lineObj(line, 0x4a3028));
    const F = []; for (const [x, z] of [[-3.75, -2.9], [5.0, -3.3]]) { const y = hgt(x, z); for (const [g, a, b, c, rz] of [[new THREE.CylinderGeometry(0.05, 0.07, 2.5, 8), x, y + 1.25, z, 0], [new THREE.CylinderGeometry(0.035, 0.035, 0.7, 6), x + (x < 0 ? 0.28 : -0.28), y + 2.4, z, Math.PI / 2]]) { const m = new THREE.Mesh(g, red); m.position.set(a, b, c); m.rotation.z = rz; m.castShadow = true; root.add(m); } F.push([x + (x < 0 ? 0.52 : -0.52), y + 1.95, z]); } const fl = NY.lamps(F, 1.7); root.add(fl);
    const PL = F.map(([x, y, z]) => { const l = new THREE.PointLight(0xff9a5a, 0.9, 7, 2); l.position.set(x, y, z + 0.3); root.add(l); return l; });
    // 붉은 양 가족
    const sh = [NY.sheep({ lit: true, s: 1.05 }), NY.sheep({ wool: 0xa83a30, s: 0.5 }), NY.sheep({ wool: 0xf2e6d8, face: 0xe8c8a8, s: 0.46 })]; [[3.95, -2.55, -0.55], [3.15, -0.35, -0.75], [-2.75, -0.55, 0.7]].forEach(([x, z, ry], i) => { sh[i].position.set(x, hgt(x, z), z); sh[i].rotation.y = ry; root.add(sh[i]); keep.push(sh[i].userData.head); });
    const sg = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff6a40, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending })); sg.position.set(3.95, 1.1, -2.6); sg.scale.setScalar(3.6); root.add(sg);
    upd.push((dt, t) => { sh.forEach((s, i) => { const h = s.userData.head, q = t * 0.5 + i * 2.1; h.rotation.y = Math.sin(q) * 0.28; h.rotation.x = Math.max(0, Math.sin(q * 0.6 + i)) * 0.3; }); const k = 0.9 + 0.1 * Math.sin(t * 5.1) * Math.sin(t * 2.3); PL[0].intensity = 0.85 * k; PL[1].intensity = 0.85 * (1.9 - k); lp.userData.glow.material.opacity = fl.userData.glow.material.opacity = 0.34 + 0.08 * k; });
    // 방패연 넷 (실은 점 열둘)
    const KS = [[-3.4, 7.6, -22, 0, 1.15], [2.4, 11.2, -30, 1, 1.5], [7.8, 9.4, -25, 2, 1.1], [-9.5, 12.0, -34, 3, 1.5]].map(([x, y, z, k, s], i) => { const g = NY.kite(k, s); root.add(g); keep.push(g); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(36), 3)); const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xfff0dc, transparent: true, opacity: 0.45, fog: false })); ln.frustumCulled = false; root.add(ln); return { g, ln, x, y, z, ax: x * 0.55 - 1, az: -15, i }; });
    upd.push((dt, t) => { for (const K of KS) { const a = t * 0.45 + K.i * 1.9, x = K.x + Math.sin(a) * 1.5, y = K.y + Math.sin(a * 1.7) * 0.7, z = K.z; K.g.position.set(x, y, z); K.g.rotation.set(0.35 + Math.sin(a * 2.3) * 0.08, Math.sin(a) * 0.3, -Math.cos(a) * 0.24); const p = K.ln.geometry.attributes.position, gy = hgt(K.ax, K.az); for (let j = 0; j < 12; j++) { const u = j / 11; p.setXYZ(j, lerp(x, K.ax, u), lerp(y - 0.2, gy, u) - Math.sin(u * Math.PI) * 1.3, lerp(z, K.az, u)); } p.needsUpdate = true; } });
    // 소원등: 바다 위로 천천히 떠오름
    { const n = low ? 14 : 30, im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.42, 0.3, 0.9, 10, 1, true), bas(0xffb060, { fog: false, side: THREE.DoubleSide }), n), D = [], m4 = new THREE.Matrix4(), gp = new Float32Array(n * 3), gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); const pt = new THREE.Points(gg, new THREE.PointsMaterial({ color: 0xff9a4a, size: 4.2, map: glow, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); im.frustumCulled = pt.frustumCulled = false; root.add(im, pt);
      for (let i = 0; i < n; i++) D.push([rr(-26, 30), rr(0, 1), -rr(30, 74), rr(0.016, 0.03), rr(0, 9)]); upd.push((dt, t) => { D.forEach((d, i) => { const u = (d[1] + t * d[3]) % 1, x = d[0] + Math.sin(t * 0.2 + d[4]) * 1.6 + u * 5, y = -7 + u * 34, k = Math.min(1, u * 8, (1 - u) * 6); m4.makeScale(k, k, k); m4.setPosition(x, y, d[2]); im.setMatrixAt(i, m4); gp[i * 3] = x; gp[i * 3 + 1] = y - 0.2; gp[i * 3 + 2] = k > 0.3 ? d[2] : 9999; }); im.instanceMatrix.needsUpdate = true; gg.attributes.position.needsUpdate = true; }); }
    // 먼 바다의 불꽃 (소리 없이 · 낮음에서는 없음)
    let fw = 2.5; if (!low) upd.push((dt) => { if (G.state !== 'lobby' && G.state !== undefined) return; Firework.attach(root); Firework.update(dt); fw -= dt; if (fw > 0) return; fw = rr(4.5, 9); const a = R() < 0.5 ? rr(-0.5, 0.02) : rr(0.36, 0.6), d = rr(150, 220), x = Math.sin(a) * d, z = -Math.cos(a) * d; Firework.launch(Firework.KN[(R() * 7) | 0], new THREE.Vector3(x, SEA, z), new THREE.Vector3(x, rr(26, 46), z), rr(0.45, 0.7)); });
    return { root, bake: keep, env: ENV, hideBase: true, hideGround: true, pad: 0x5a0e16, update(dt, t) { for (const f of upd) f(dt, t, sc); } };
  };
  LOBBY_PIC.newyear = (c, w, h) => {
    const A = LobbyArt; A.sky(c, w, h * 0.66, ['#5a6a9a', '#b08ab0', '#f0a08a', '#ffd08a']); const sx = w * 0.62, sy = h * 0.56; A.glow(c, sx, sy, h * 0.5, 'rgba(255,214,140,0.95)'); c.fillStyle = '#fff3d0'; c.beginPath(); c.arc(sx, sy, h * 0.085, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, h * 0.58, 0, h * 0.8); g.addColorStop(0, '#f2b08a'); g.addColorStop(1, '#4a5a86'); c.fillStyle = g; c.fillRect(0, h * 0.58, w, h * 0.3); c.fillStyle = '#8a5e7a'; for (const [x, r, k] of [[0.1, 0.16, 0.1], [0.34, 0.08, 0.06], [0.92, 0.14, 0.09]]) { c.beginPath(); c.ellipse(w * x, h * 0.58, w * r, h * k, 0, Math.PI, TAU); c.fill(); }
    const R = mulberry32(3); for (let i = 0; i < 60; i++) { const u = R(); c.globalAlpha = 0.35 + R() * 0.6; c.fillStyle = '#ffe6ac'; const ww = w * (0.01 + u * 0.05); c.fillRect(sx - ww / 2 + (R() - 0.5) * w * 0.14 * u, h * (0.585 + u * 0.2), ww, 1.1); } c.globalAlpha = 1;
    A.hill(c, w, h, h * 0.8, 5, '#7a6a44', 4); // 종각
    c.fillStyle = '#2b2a34'; const px = w * 0.84, py = h * 0.8; c.beginPath(); c.moveTo(px - w * 0.13, py - h * 0.27); c.quadraticCurveTo(px - w * 0.05, py - h * 0.3, px, py - h * 0.44); c.quadraticCurveTo(px + w * 0.05, py - h * 0.3, px + w * 0.13, py - h * 0.27); c.fill(); c.fillStyle = '#9c2f26'; for (const s of [-0.08, 0.07]) c.fillRect(px + w * s, py - h * 0.27, w * 0.016, h * 0.3); c.fillStyle = '#c89a46'; c.fillRect(px - w * 0.03, py - h * 0.22, w * 0.06, h * 0.14);
    // 청사초롱 줄 · 연
    c.strokeStyle = 'rgba(60,36,30,0.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, h * 0.12); c.quadraticCurveTo(w * 0.35, h * 0.3, w * 0.72, h * 0.1); c.stroke(); for (let i = 0; i < 6; i++) { const u = (i + 0.6) / 6.4, x = w * 0.72 * u, y = h * (0.12 + 0.36 * u * (1 - u) - 0.02 * u) + h * 0.03; A.glow(c, x, y + h * 0.05, h * 0.09, 'rgba(255,150,80,0.5)'); c.fillStyle = '#e8402e'; c.fillRect(x - 4, y, 8, h * 0.045); c.fillStyle = '#2f6ac8'; c.fillRect(x - 4, y + h * 0.045, 8, h * 0.045); }
    c.save(); c.translate(w * 0.28, h * 0.4); c.rotate(-0.3); c.fillStyle = '#f6f1e4'; c.fillRect(-9, -12, 18, 24); c.fillStyle = '#c8202e'; c.fillRect(-9, -12, 18, 5); c.fillStyle = '#1d4f9a'; c.fillRect(-9, 7, 18, 5); c.restore();
    // 붉은 양
    const qx = w * 0.2, qy = h * 0.84; c.fillStyle = '#d8342c'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.arc(qx + Math.cos(a) * w * 0.055, qy + Math.sin(a) * h * 0.055, h * 0.045, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(qx, qy, w * 0.06, h * 0.06, 0, 0, TAU); c.fill(); c.fillStyle = '#f0dcc0'; c.beginPath(); c.ellipse(qx + w * 0.07, qy - h * 0.05, h * 0.036, h * 0.05, 0.3, 0, TAU); c.fill(); c.strokeStyle = '#e0b450'; c.lineWidth = 2.4; c.beginPath(); c.arc(qx + w * 0.05, qy - h * 0.07, h * 0.035, 0.3, 5.2); c.stroke();
    A.figure(c, w, h);
  };
})();

// ---------- v46 첫 접속 확인 ----------
//  · 크리스마스 로비: 이 업데이트 전에 접속한 적이 있는 사람만 (기기의 기록 · 계정 기록 · 계정을 만든 날 가운데 하나라도 업데이트 전이면 계정에 넣어 줌 → 그 뒤로는 가진 로비)
//    STATS.ny27 = 확인을 마친 기록 (처음부터 v46 으로 시작한 사람은 표시만 있고 로비는 없음)
//  · 새해 로비 · 「첫 해돋이」 시간대: 새해 기간에 처음 접속하면 무엇을 골라 두었든 한 번 바꿈 (SETTINGS.ny27 — 계정 설정과 함께 저장 · 그 뒤로는 고른 대로)
const NYGate = (() => {
  const T0 = Date.parse('2027-01-01T22:30:00+09:00');
  let told = false;
  // srv: 방금 서버에서 계정 기록을 받음 (표시가 없으면 업데이트 전부터 있던 계정) · made: 계정을 만든 시각 (기록이 없는 계정)
  function check({ srv = false, made = null } = {}) {
    let a = false, b = false; if (!Array.isArray(STATS.lobbies)) STATS.lobbies = [];
    if ((!STATS.ny27 && (srv || DEV_OLD)) || (made && Date.parse(made) < T0)) if (!STATS.lobbies.includes('xmas')) { STATS.lobbies.push('xmas'); a = true; }
    if (!STATS.ny27) { STATS.ny27 = 1; a = true; }
    if (!SETTINGS.ny27 && NY.on()) { SETTINGS.ny27 = 1; SETTINGS.lobby = 'newyear'; SETTINGS.time = 'dawn'; b = true; if (!told) { told = true; setTimeout(() => { if (G.state === 'lobby') HUD.lobbyNote('새해 복 많이 받으세요! 로비를 「새해 해돋이 언덕」, 시간대를 「첫 해돋이」로 바꿔 두었습니다 (설정 › 로비 화면 · 모드 선택에서 언제든 바꿀 수 있어요)'); }, 5000); } }
    if (a) store.set('stats', STATS); if (b) store.set('settings', SETTINGS); return a || b;
  }
  return { check };
})();
