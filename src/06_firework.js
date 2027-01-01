// ============================================================
// 06_firework.js — v46 불꽃놀이 (하늘에서 터지는 큰 불꽃 · 새해 카운트다운 · 자기장 축소 · 폭죽 · 새해 로비가 함께 씀)
//  · 별똥 하나하나를 그래픽 카드가 계산: 꼭짓점마다 「태어난 시각 · 가운데 · 처음 빠르기」만 담아 두고, 셰이더가 지금 시각으로 자리와 밝기를 구함
//    → 프레임마다 자바스크립트가 옮기는 것이 없음 · 불꽃이 아무리 많아도 그리기 1번 (터질 때 그 불꽃 자리만 한 번 올림)
//  · 꼬리: 별마다 조금 전 자리의 점을 몇 개 더 둠(같은 식에 시각만 늦게) · 처음 반짝 → 색 → 사그라들며 깜빡임
//  · 종류: peony 국화 · willow 금빛 버들 · ring 고리 · palm 야자 · cross 색이 둘로 갈리는 겹국화 · text 글자(2027) · ram 양 얼굴 · crackle 마지막에 자글자글
//  · 밤일수록 크게 보이고 낮 하늘에서는 옅음 · 터질 때 밤 땅이 그 색으로 잠깐 밝아짐(Dawn 이 켜진 경기에서만 · 조명을 더 달지 않음)
// ============================================================
const Firework = (() => {
  const LO = IS_TOUCH, MAX = LO ? 9000 : 30000, TR = LO ? 3 : 5;   // 점 수 · 별 하나의 꼬리 점 수
  const PAL = [[0xff4a4a, 0xffd070], [0xffc24a, 0xfff0c0], [0x5aa8ff, 0xd8f0ff], [0xff5ab0, 0xffe0f0], [0x6affa0, 0xf0ffd0], [0xb07aff, 0xffd0ff], [0xff8a2a, 0xffe890]];
  let g = null, m = null, pts = null, head = 0, T = 0, sc = null, lo = Infinity, hi = -1, lit = 0; const litC = new THREE.Color(), Q = [], A = {}, _c = new THREE.Color(), _d = new THREE.Color();
  function make() {
    g = new THREE.BufferGeometry(); const at = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(MAX * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); A[n] = a; };
    at('position', 3); at('aV', 3); at('aC', 3); at('aP', 4); at('aQ', 3);   // aP = [태어난 시각, 수명, 크기, 종류] · aQ = [저항, 떨어짐, 꼬리 늦음]
    for (let i = 0; i < MAX; i++) A.aP.array[i * 4] = -999;
    m = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uH: { value: 700 }, uK: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec3 aV; attribute vec3 aC; attribute vec4 aP; attribute vec3 aQ; uniform float uT; uniform float uH; varying vec4 vC; varying float vF;
void main() {
  float t = uT - aP.x - aQ.z, u = t / aP.y, kd = floor(aP.w + 0.5); vC = vec4(0.0); vF = 0.0; gl_PointSize = 0.0; gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (t <= 0.0 || u >= 1.0) return; vec3 p = position; float a, s = aP.z, h = fract(sin(dot(aV, vec3(12.98, 78.23, 37.71))) * 43758.5);
  if (kd == 1.0) { float e = 1.0 - (1.0 - u) * (1.0 - u); p += aV * e; p.x += sin(t * 21.0 + h * 6.0) * 0.5 * (1.0 - u); a = (1.0 - u * 0.5) * (1.0 - aQ.z * 2.2); vC.rgb = mix(vec3(1.0, 0.86, 0.6), aC, 0.25); }   // 올라가는 불씨
  else if (kd == 2.0) { a = (1.0 - u) * (1.0 - u); s *= 0.6 + 0.4 * sqrt(u); vC.rgb = aC; vF = 1.0; }   // 터지는 섬광
  else { p += aV * (1.0 - exp(-aQ.x * t)) / aQ.x; p.y -= aQ.y * (t - (1.0 - exp(-aQ.x * t)) / aQ.x) / aQ.x;
    a = smoothstep(1.0, 0.45, u); vC.rgb = mix(vec3(1.0, 0.98, 0.9), aC, smoothstep(0.0, 0.14, u)); float tw = 0.55 + 0.45 * sin(uT * (16.0 + h * 22.0) + h * 40.0); a *= mix(1.0, tw, smoothstep(0.4, 0.75, u));
    if (kd == 3.0) a *= u > 0.55 ? step(0.62, fract(sin(floor(uT * 22.0) * 7.13 + h * 91.7) * 437.5)) * 2.4 : 1.0;   // 자글자글
    a *= exp(-aQ.z * 7.0); s *= 1.0 - 0.45 * u; }
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float px = s * uH * projectionMatrix[1][1] / max(1.0, -mv.z); gl_PointSize = clamp(px, kd == 2.0 ? 1.0 : 2.2, kd == 2.0 ? 900.0 : kd == 1.0 ? uH * 0.022 : 90.0); if (kd != 2.0) a *= clamp(px / 1.4, 0.35, 1.0); vC.a = a;
}`,
      fragmentShader: `uniform float uK; varying vec4 vC; varying float vF;
void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0 || vC.a <= 0.0) discard; float k = vF > 0.5 ? pow(1.0 - r, 2.4) * 0.5 : smoothstep(1.0, 0.1, r); vec3 c = vC.rgb + vec3(vF > 0.5 ? 0.0 : 0.5 * smoothstep(0.45, 0.0, r)); gl_FragColor = vec4(c * k * vC.a * uK, 1.0); }`,
    });
    pts = new THREE.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 1001; pts.userData.fx = true;   // 하늘(1000) 다음에
  }
  function put(x, y, z, vx, vy, vz, c, t0, life, size, kind, drag, fall, lag) {
    const i = head; head = (head + 1) % MAX; if (i < lo) lo = i; if (i > hi) hi = i; if (head === 0) { flush(); }
    A.position.setXYZ(i, x, y, z); A.aV.setXYZ(i, vx, vy, vz); A.aC.setXYZ(i, c.r, c.g, c.b); A.aP.setXYZW(i, t0, life, size, kind); A.aQ.setXYZ(i, drag, fall, lag);
  }
  // 바뀐 칸만 올림 (three 는 올린 뒤 updateRange.count 를 -1 로 되돌림 — 아직 안 올린 구간이 있으면 합침)
  function flush() { if (hi < lo) return; for (const k in A) { const a = A[k], R = a.updateRange, o = lo * a.itemSize, e = (hi + 1) * a.itemSize; if (R.count === -1) { R.offset = o; R.count = e - o; } else { const e0 = R.offset + R.count; R.offset = Math.min(R.offset, o); R.count = Math.max(e0, e) - R.offset; } a.needsUpdate = true; } lo = Infinity; hi = -1; }
  const sph = (i, n, v) => { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return v.set(Math.cos(a) * r, y, Math.sin(a) * r); };
  const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  function star(x, y, z, v, c, t0, life, size, kind, drag, fall, tr = TR) { for (let j = 0; j < tr; j++) put(x, y, z, v.x, v.y, v.z, c, t0, life, size * (1 - j * 0.1), kind, drag, fall, j * (kind === 4 ? 0.09 : 0.045)); }
  // 글자 · 그림 모양: 작은 캔버스에 그려 점 자리를 뽑음 (한 번만)
  const SHP = {};
  function shape(k) {
    if (SHP[k]) return SHP[k]; const c = document.createElement('canvas'), W = 176, H = 72; c.width = W; c.height = H; const q = c.getContext('2d', { willReadFrequently: true }); q.fillStyle = q.strokeStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineCap = 'round';
    if (k === 'ram') {   // 양 얼굴: 말린 뿔 둘 · 얼굴 · 귀 · 곱슬
      q.lineWidth = 3.4; for (const s of [-1, 1]) { q.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 4.6, r = 21 - a * 3.7, x = 88 + s * (21 - Math.cos(a) * r * 0.9 + 6), y = 30 - Math.sin(a) * r; i ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); }
      q.lineWidth = 2.8; q.beginPath(); q.ellipse(88, 44, 13, 20, 0, 0, TAU); q.stroke(); q.beginPath(); q.arc(83, 41, 1.8, 0, TAU); q.arc(93, 41, 1.8, 0, TAU); q.fill(); q.beginPath(); q.moveTo(84, 55); q.quadraticCurveTo(88, 59, 92, 55); q.stroke(); for (let i = 0; i < 4; i++) { q.beginPath(); q.arc(79 + i * 6, 25, 3.4, 0, TAU); q.stroke(); }
    } else { q.font = `900 ${k.length > 4 ? 44 : 62}px "Saira Condensed","IBM Plex Sans KR","Malgun Gothic",sans-serif`; q.fillText(k, W / 2, H / 2 + 3); }
    const d = q.getImageData(0, 0, W, H).data, P = [], st = LO ? 4 : 3; for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) { const o = (y & 1) * 1, i = (y * W + Math.min(W - 1, x + o)) * 4; if (d[i + 3] > 120) P.push([(x - W / 2) / 88, (H / 2 - y) / 88]); }
    return (SHP[k] = P);
  }
  // 터뜨리기: p 가운데 · k 크기 배율(1 = 반지름 약 26m) · at 지금부터 몇 초 뒤
  function burst(kind, p, k, pal, t0) {
    const C = PAL[pal % PAL.length], a = _c.setHex(C[0]), b = _d.setHex(C[1]), N = Math.round((LO ? 62 : 120) * clamp(k, 0.5, 1.5)), x = p.x, y = p.y, z = p.z, V = 44 * k;
    put(x, y, z, 0, 0, 0, b, t0, 0.5, 62 * k, 2, 1, 0, 0); put(x, y, z, 0.01, 0, 0, a, t0, 1.1, 130 * k, 2, 1, 0, 0);
    if (kind === 'ring') {
      _u.set(rnd(-0.5, 0.5), 1, rnd(-0.5, 0.5)).normalize(); _r.set(1, 0, 0).cross(_u).normalize(); const w = _v.clone().crossVectors(_u, _r).clone(); const n = Math.round(N * 0.55);
      for (let i = 0; i < n; i++) { const t = i / n * TAU; _v.set(0, 0, 0).addScaledVector(_r, Math.cos(t)).addScaledVector(w, Math.sin(t)).multiplyScalar(V * 1.1); star(x, y, z, _v, a, t0, 2.1, 1.5 * k + 0.5, 0, 1.55, 5); } for (let i = 0; i < n / 2; i++) star(x, y, z, sph(i, n / 2, _v).multiplyScalar(V * 0.5), b, t0, 1.7, 1.2 * k + 0.4, 0, 1.6, 5);
    } else if (kind === 'willow' || kind === 'palm') {
      const n = Math.round(N * (kind === 'palm' ? 0.2 : 0.7)); b.setHex(0xffc35a); for (let i = 0; i < n; i++) { sph(i, n, _v); if (kind === 'palm') _v.y = Math.abs(_v.y) * 0.7 + 0.2; star(x, y, z, _v.multiplyScalar(V * (kind === 'palm' ? 1.25 : 0.95) * rnd(0.85, 1.05)), b, t0, rnd(3.2, 4.2), (kind === 'palm' ? 2.2 : 1.35) * k + 0.5, 4, 1.25, 8, TR + (LO ? 2 : 4)); }
    } else if (kind === 'text' || kind.startsWith('t:') || kind === 'ram') {
      const S = shape(kind === 'text' ? '2027' : kind === 'ram' ? 'ram' : kind.slice(2)), cam = camOf(); _u.set(x - cam.x, 0, z - cam.z).normalize(); _r.set(-_u.z, 0, _u.x);   // 보는 사람 쪽을 향해
      for (const [sx, sy] of S) { _v.copy(_r).multiplyScalar(sx * V * 1.9 + rnd(-0.25, 0.25)); _v.y = sy * V * 1.9 + rnd(-0.25, 0.25); star(x, y, z, _v, Math.random() < 0.25 ? b : a, t0, rnd(3.0, 3.6), 1.5 * k + 0.5, 0, 1.7, 1.2, LO ? 1 : 2); }
      const n = N >> 2; for (let i = 0; i < n; i++) star(x, y, z, sph(i, n, _v).multiplyScalar(V * 1.5), b, t0, 1.6, 1 * k + 0.4, 0, 1.6, 6);
    } else {
      const cr = kind === 'crackle' ? 3 : 0; for (let i = 0; i < N; i++) star(x, y, z, sph(i, N, _v).multiplyScalar(V * rnd(0.94, 1.04)), kind === 'cross' && _v.y > 0 ? b : a, t0, rnd(1.9, 2.5), 1.45 * k + 0.5, cr, 1.5, 6.5);
      const n = N >> 1; for (let i = 0; i < n; i++) star(x, y, z, sph(i, n, _v).multiplyScalar(V * 0.52), b, t0, rnd(1.5, 2.0), 1.2 * k + 0.5, cr, 1.5, 6, TR - 1);
    }
  }
  const camOf = () => (G.state === 'lobby' || !G.camera || !G.scene ? (Lobby.cam ? Lobby.cam.position : new THREE.Vector3()) : G.camera.position);
  // 쏘아 올리기: from 땅 · to 터질 곳 → 1.0~1.9초 뒤 터짐 (돌려주는 값 = 그 시간)
  function launch(kind, from, to, k = 1, pal = (Math.random() * PAL.length) | 0, wait = 0) {
    if (!ready()) return 0; const t0 = T + wait, up = clamp(from.distanceTo(to) / 62, 0.9, 1.9), c = new THREE.Color(PAL[pal % PAL.length][0]), dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    Q.push({ t: t0, k: 'up', p: from.clone(), s: k, f: () => { for (let j = 0, n = LO ? 9 : 22; j < n; j++) put(from.x, from.y, from.z, dx, dy, dz, c, t0, up, (1.5 * k + 0.4) * (1 - j / n * 0.75), 1, 1, 0, j * 0.38 / n); } });   // 촘촘한 꼬리 (가까이서 구슬처럼 보이지 않게 크기도 셰이더에서 막음)
    Q.push({ t: t0 + up, k: 'boom', p: to.clone(), s: k, c: PAL[pal % PAL.length][0], kind, f: () => burst(kind, to, k, pal, t0 + up) }); return wait + up;   // 점은 그때 가서 씀 (미리 쓰면 점 묶음이 한 바퀴 돌아 덮어씀)
  }
  const KN = ['peony', 'cross', 'willow', 'ring', 'crackle', 'palm', 'peony'];
  // 한바탕: c 가운데(땅) · r 퍼짐 · h 높이 · n 발 수 · dur 초 (R = 난수 — 모든 기기가 같게 하려면 시드 난수를 넘김)
  function show(c, { r = 60, h = 90, n = 10, dur = 8, k = 1, R = Math.random, wait = 0, kinds = KN } = {}) {
    for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r, x = c.x + Math.cos(a) * q, z = c.z + Math.sin(a) * q, a2 = R() * TAU; launch(kinds[(R() * kinds.length) | 0], new THREE.Vector3(x, c.y, z), new THREE.Vector3(x + Math.cos(a2) * 8, c.y + h * (0.75 + R() * 0.5), z + Math.sin(a2) * 8), k * (0.75 + R() * 0.5), (R() * 99) | 0, wait + (n > 1 ? i / (n - 1) * dur : 0) + R() * 0.4); }
  }
  // 이 장면에 붙임 (경기 · 로비) — 장면이 바뀌면 남은 불꽃은 지움
  function attach(scene) { if (!scene) return; if (!pts) make(); if (sc === scene && pts.parent === scene) return; if (pts.parent) pts.parent.remove(pts); sc = scene; scene.add(pts); clear(); }
  function clear() { Q.length = 0; lit = 0; if (!A.aP) return; for (let i = 0; i < MAX; i++) A.aP.array[i * 4] = -999; lo = 0; hi = MAX - 1; flush(); head = 0; }
  const ready = () => { const s = G.state === 'lobby' || G.state === 'loading' ? null : G.scene; if (s && s !== sc) attach(s); return !!sc; };
  function detach() { if (pts && pts.parent) pts.parent.remove(pts); sc = null; clear(); }
  function update(dt, scene) {
    if (!sc || (scene && scene !== sc)) return; T += dt; const U = m.uniforms; U.uT.value = T; U.uH.value = (G.renderer ? G.renderer.domElement.height : 700) * 0.5;
    const nt = G.state === 'lobby' ? 1 : typeof Dawn !== 'undefined' && Dawn.on ? 0.75 + 0.25 * Dawn.night : 0.7; U.uK.value = nt;
    for (let i = Q.length - 1; i >= 0; i--) { const q = Q[i]; if (q.t > T) continue; Q.splice(i, 1); if (q.f) q.f(); if (q.k === 'boom') { lit = Math.min(1, lit + 0.55 * q.s); litC.setHex(q.c); }
      if (G.state !== 'lobby' && typeof Audio !== 'undefined' && Audio.firework) Audio.firework(q.k === 'up' ? 'up' : q.kind === 'crackle' || q.kind === 'willow' ? 'crackle' : 'boom', q.p, q.s); }
    flush(); if (lit > 0) { lit = Math.max(0, lit - dt * 1.5); if (Dawn.on && G.hemi && Dawn.night > 0.05) { const k = lit * lit * 0.34 * Dawn.night; G.hemi.color.lerp(litC, Math.min(0.5, k * 1.2)); G.hemi.intensity += k; } }
  }
  return { launch, burst: (kind, p, k = 1, pal = 0, w = 0) => { if (!ready()) return; Q.push({ t: T + w, k: 'boom', p: p.clone(), s: k, c: PAL[pal % PAL.length][0], kind, f: () => burst(kind, p, k, pal, T) }); }, show, attach, detach, clear, update, PAL, KN, shape, get busy() { return Q.length > 0; }, get pts() { return pts; }, get T() { return T; } };
})();
// ---------- 새해 폭죽 (투척 아이템 fwork) ----------
//  떨어진 자리에 상자가 서고 불꽃 여섯 발이 차례로 올라간다 · 피해는 없지만 하늘에서 터지고 소리가 나 그 자리가 드러남 (봇도 듣고 온다)
//  지붕 아래에서는 천장 밑에서 작게 터짐 · 불꽃 종류와 자리는 기기마다 다를 수 있음 (보기만 하는 것)
const Popper = (() => {
  const L = [], SHOTS = 6, GAP = 0.9, H = new THREE.Vector3(), O = new THREE.Vector3();
  function go(p, look) {
    if (!G.scene) return; const m = Models.display('fwork'); m.position.set(p.x, p.y - 0.06, p.z); m.rotation.y = Math.random() * TAU; m.scale.multiplyScalar(2.4); G.scene.add(m);
    L.push({ x: p.x, y: p.y, z: p.z, by: p.owner, look, n: 0, t: 0, m, pal: (Math.random() * Firework.PAL.length) | 0, sc: G.scene });
  }
  function shot(s) {
    const a = Math.random() * TAU, r = rnd(2, 10), up = rnd(44, 66), c = rayBoxes(s.x, s.y + 0.5, s.z, 0, 1, 0, up, true), low = c.t < up - 1, h = low ? Math.max(1.2, c.t - 0.3) : up, q = low ? 0 : r;
    O.set(s.x, s.y + 0.35, s.z); H.set(s.x + Math.cos(a) * q, s.y + h, s.z + Math.sin(a) * q);
    Firework.launch(Firework.KN[(Math.random() * Firework.KN.length) | 0], O.clone(), H.clone(), low ? clamp(h / 110, 0.05, 0.4) : rnd(0.5, 0.68), s.pal + s.n);
    for (let i = 0; i < 5; i++) FX.puff(s.x, s.y + 0.4 + i * 0.12, s.z, i < 3 ? 0xffc060 : 0xb8b0a8, 0.12 + i * 0.05, 0.3 + i * 0.12, 1.6, 0.5);
    if (!s.look && !(s.n & 1)) G.noises.push({ x: s.x, y: s.y, z: s.z, t: G.time, r: 260, by: s.by, kind: 'blast' });
  }
  function update(dt) {
    for (let i = L.length - 1; i >= 0; i--) { const s = L[i]; if (s.sc !== G.scene) { L.splice(i, 1); continue; }
      s.t += dt; if (s.n < SHOTS && s.t >= s.n * GAP) { shot(s); s.n++; } if (s.t > SHOTS * GAP + 4) { s.sc.remove(s.m); L.splice(i, 1); } }
  }
  return { go, update, clear() { L.length = 0; }, get list() { return L; } };
})();
