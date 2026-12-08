// ============================================================
// 05_models_gupgfx.js — UPGRADE 스킨이 살아 움직이는 부분 (v28)
//  · GunSkin(05_models_gskin.js)이 d.upg 스킨이면 여기로 넘긴다: attach · idle · draw · shot · reload · inspStart/insp/inspStop · vm · holster
//  · 빛 셰이더(LIGHT): 단계·총마다 다르게 켜지는 발광부. 무리(lp.x)마다 세기 · 순서(lp.y)대로 켜지는 연출(uSeq)
//  · 크리스털 셰이더(CRYS, AUG): 반투명 · 프레넬 · 면마다 오팔 무지개 · 조명 방향에 반짝임 · 순차 반사 띠
//  · 총마다 전용: 꺼내기·살펴보기·재장전·발사 · 1인칭 살펴보기 자세(OVERDRIVE~) · 처치 효과(각성~) · 시체 상자(강화~)
//  · 성능 값은 건드리지 않는다. 입자는 거리·화면 밖이면 내지 않음 · 정조준 때 눈앞 효과는 접음
// ============================================================
const GunUpg = (() => {
  const { SK, vid, baseOf, lvOf, parts, emblemTex, EMB } = UPGM;
  const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _r = new THREE.Vector3(), _d = new THREE.Vector3();
  const rnd = (a, b) => a + Math.random() * (b - a), pk = (a) => a[Math.floor(Math.random() * a.length)];
  const sm = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const backOut = (u) => { const a = 1.7, v = u - 1; return 1 + (a + 1) * v * v * v + a * v * v; };
  const em = (...a) => GunSkin.fx.emit(...a);
  const own = (c) => !c || c.isPlayer;
  const sfx = (ph, I, c) => { if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx(ph, I.d.fx.kind, c && !own(c) ? c.pos : null, own(c)); };
  const KIND = { ion: 0, prism: 1, night: 2 };
  // 무리별 기본 세기 [단계 0~5] — 0 코어 · 1 라인 · 2 표시등 · 3 도관 · 4 탄창 셀 · 5 크리스털 속 · 6 이음매(두 번째 색)
  const GLV = [[0.04, 0.1, 0.9, 1.0, 1.15, 1.45], [0, 0, 0.75, 0.85, 1.0, 1.3], [0, 0, 0.8, 0.9, 1.0, 1.25], [0, 0, 0, 0, 1.0, 1.3], [0, 0, 0, 0.7, 0.9, 1.2], [0.04, 0.22, 0.75, 0.85, 1.0, 1.3], [0, 0, 0.45, 0.55, 0.8, 1.05]];

  // ---------- 빛 셰이더 ----------
  const LV = `attribute vec3 lp; varying vec3 vLp; varying vec3 vOP; varying float vGZ; varying vec3 vN; varying vec3 vV; uniform mat4 uGunInv;
void main() { vLp = lp; vOP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vGZ = (uGunInv * wp).z; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
  const LF = `uniform float uTime; uniform float uG[7]; uniform float uSeq; uniform float uKind; uniform float uLv; uniform float uCoreW; uniform float uPulse; uniform float uSweepOn; uniform float uSweepZ; uniform vec3 uCol; uniform vec3 uCol2;
varying vec3 vLp; varying vec3 vOP; varying float vGZ; varying vec3 vN; varying vec3 vV;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  if (uSweepOn > 0.5 && vGZ > uSweepZ) discard;
  float gi = floor(vLp.x + 0.5), o = vLp.y, ph = vLp.z, t = uTime;
  float a = gi < 0.5 ? uG[0] : gi < 1.5 ? uG[1] : gi < 2.5 ? uG[2] : gi < 3.5 ? uG[3] : gi < 4.5 ? uG[4] : gi < 5.5 ? uG[5] : uG[6];
  if (uKind < 0.5) {
    if (gi < 0.5) a *= uLv > 1.5 ? 0.5 + 0.5 * pow(0.5 + 0.5 * sin(t * 3.0 - o * 6.283), 2.0) + 0.15 * sin(t * 2.2) : 0.8 + 0.2 * sin(t * 1.3);
    else if (gi < 2.5 && gi > 1.5) a *= 0.55 + 0.45 * step(0.45, fract(t * 0.7 - o * 1.7));
    else if (gi < 3.5 && gi > 2.5) a *= 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * 4.0 - vOP.z * 40.0), 3.0);
    else if (gi > 3.5 && gi < 4.5) a *= 0.7 + 0.3 * sin(t * 3.0 + o * 6.0);
    else if (gi < 1.5) a *= 0.6 + 0.4 * pow(0.5 + 0.5 * sin(t * 2.0 - vOP.z * 18.0), 2.0);
  } else if (uKind < 1.5) {
    a *= 0.45 + 0.55 * pow(0.5 + 0.5 * sin(t * (1.3 + ph * 2.1) + ph * 30.0), 4.0) + (uLv > 4.5 ? 0.25 * pow(0.5 + 0.5 * sin(t * 0.8 - o * 9.0), 6.0) : 0.0);
  } else {
    if (uLv < 3.5) a *= 0.22 + 0.78 * step(0.3, h1(floor(t * 1.6 + o * 3.0) + o * 17.3 + gi * 3.1));
    else a *= 0.62 + 0.38 * sin(t * 2.6 - vOP.z * 26.0 - o * 3.0);
    if (gi < 0.5) a *= 0.8 + 0.25 * pow(0.5 + 0.5 * sin(t * (uLv > 4.5 ? 2.4 : 4.6)), 3.0);
  }
  if (uSeq > -0.5) { float d = uSeq - o; a = a * smoothstep(-0.03, 0.03, d) + 2.2 * exp(-abs(d) * 26.0) * step(-0.08, d); }
  vec3 c = gi > 5.5 ? uCol2 : uCol;
  if (uKind > 0.5 && uKind < 1.5) { float fr = 1.0 - abs(dot(normalize(vN), normalize(vV))); c = mix(c, hue(fract(ph + t * 0.05 + fr * 0.6)) * 0.6 + 0.5, 0.45); }
  if (gi < 0.5) c = mix(c, vec3(1.0), uCoreW * 0.75);
  a += uPulse;
  vec3 col = c * (0.07 + a * 1.5);
  col = mix(col, vec3(1.0), clamp(a - 1.1, 0.0, 1.0) * 0.45);
  gl_FragColor = vec4(col, 1.0);
}`;
  // ---------- 크리스털 셰이더 ----------
  const CF = `uniform float uTime; uniform float uLv; uniform float uSeq; uniform float uPulse; uniform float uSweepOn; uniform float uSweepZ; uniform vec3 uCol; uniform vec3 uLd; uniform float uGrow;
varying vec3 vLp; varying vec3 vOP; varying float vGZ; varying vec3 vN; varying vec3 vV;
vec3 hue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
void main() {
  if (uSweepOn > 0.5 && vGZ > uSweepZ) discard;
  vec3 N = normalize(vN), V = normalize(vV); if (!gl_FrontFacing) N = -N;
  float nv = abs(dot(N, V)), fr = pow(1.0 - nv, 2.2), o = vLp.y, ph = vLp.z;
  float h = fract(dot(N, vec3(0.31, 0.53, 0.71)) * 1.4 + ph * 0.37 + uTime * (uLv > 4.5 ? 0.05 : 0.012));
  vec3 opal = uLv > 4.5 ? hue(h) * 0.72 + 0.32 : hue(h) * 0.55 + 0.45, R = reflect(-V, N);
  float sp = pow(max(dot(R, uLd), 0.0), 48.0) * 1.8;
  if (uLv > 4.5) sp += pow(max(dot(R, normalize(vec3(-uLd.x, 0.55, -uLd.z))), 0.0), 80.0) * 1.3 + pow(max(dot(R, normalize(vec3(sin(uTime * 0.7), 0.4, cos(uTime * 0.7)))), 0.0), 120.0) * 1.1;
  float band = uLv > 1.5 ? exp(-abs(fract(uTime * 0.22) - o) * 18.0) * 0.75 : 0.0;
  if (uSeq > -0.5) band += 2.0 * exp(-abs(uSeq - o) * 14.0);
  vec3 base = mix(vec3(0.42, 0.72, 0.95), opal, 0.28 + 0.3 * fr);
  vec3 col = base * (0.28 + 0.62 * fr) + uCol * band * 0.75 + vec3(1.0) * sp + opal * fr * 0.5 + uCol * uPulse;
  // 속 결정면: 잘게 쪼갠 칸마다 다른 박자로 반짝 (완성은 무지개빛으로 더 자주)
  float fc = fract(sin(dot(floor(vOP * 260.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453), fs = smoothstep(0.9, 1.0, fract(fc * 7.0 + uTime * (uLv > 4.5 ? 0.35 : 0.12)));
  col += opal * fs * (uLv > 4.5 ? 0.9 : 0.35);
  float al = clamp(0.32 + 0.5 * fr + sp * 0.8 + band * 0.3 + uPulse * 0.3 + fs * 0.2, 0.0, 0.9) * uGrow;
  gl_FragColor = vec4(col, al);
}`;
  function litMat(I, X) {
    const S = X.sk, U = I.U;
    return new THREE.ShaderMaterial({ vertexShader: LV, fragmentShader: LF, toneMapped: false,
      uniforms: { uTime: U.uTime, uSweepOn: U.uSweepOn, uSweepZ: U.uSweepZ, uGunInv: U.uGunInv, uG: { value: GLV.map((r) => r[X.lv]) }, uSeq: { value: -1 }, uKind: { value: KIND[X.kind] }, uLv: { value: X.lv },
        uCoreW: { value: X.kind === 'ion' ? [0, 0, 0.15, 0.25, 0.45, 1][X.lv] : X.kind === 'night' ? [0, 0, 0, 0.1, 0.2, 0.35][X.lv] : 0.3 }, uPulse: { value: 0 }, uCol: { value: new THREE.Color(S.acc) }, uCol2: { value: new THREE.Color(S.acc2) } } });
  }
  function crysMat(I, X) {
    const U = I.U;
    return new THREE.ShaderMaterial({ vertexShader: LV, fragmentShader: CF, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { uTime: U.uTime, uSweepOn: U.uSweepOn, uSweepZ: U.uSweepZ, uGunInv: U.uGunInv, uLv: { value: X.lv }, uSeq: { value: -1 }, uPulse: { value: 0 }, uGrow: { value: 1 }, uCol: { value: new THREE.Color(X.sk.acc) }, uLd: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() } } });
  }
  // 코어 빛 무리(스프라이트)
  let GLOWT = null;
  function glowTex() {
    if (GLOWT) return GLOWT;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return (GLOWT = new THREE.CanvasTexture(c));
  }
  // 장면의 해 방향 (크리스털 반짝임 · 장면마다 한 번 찾음)
  function sunDir(sc, out) {
    let L = sc.userData.__upgSun; if (L === undefined) { L = null; sc.traverse((o) => { if (!L && o.isDirectionalLight) L = o; }); sc.userData.__upgSun = L; }
    if (L) out.copy(L.position).sub(L.target.position).normalize(); else out.set(0.4, 0.8, 0.3).normalize();
    return out;
  }

  // ---------- 총에 붙이기 ----------
  let EMBG = null;   // 엠블럼 판 (모든 총이 같이 씀)
  function attach(I) {
    const g = I.g, u = I.d.upg, S = SK[u.base], lv = u.lv, P = parts(u.base, lv);
    let pm = null; g.traverse((o) => { if (!pm && o.isMesh && o.userData.gsInst === I) pm = o.material; });
    if (!pm) return;
    const X = I.upgX = { lv, kind: u.kind, base: u.base, sk: S, gun: S.gun, meshes: [], spins: [], flaps: [], t: Math.random() * 10, seq: null, fire: 0, boost: 1, glowK: I.d.glow ? I.d.glow.k : 0, moteT: 0, ads: 0, rl: null, drawS: null, insp: null, growK: 1 };
    // 꺼낼 때 빛(무늬 회로)이 차오르는 연출을 총마다 따로 (같은 스킨의 다른 총에 번지지 않게)
    I.U.uGlowAmt = { value: I.U.uGlowAmt.value };
    X.L = litMat(I, X); if (P.crys || P.magCrys || P.spin.some((s) => s.crys)) X.C = crysMat(I, X);
    const mk = (geo, mat, host, ro = 0) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.userData.noSkin = true; m.name = 'gupg'; if (mat === pm) m.userData.gsInst = I; if (ro) m.renderOrder = ro; host.add(m); X.meshes.push(m); return m; };
    mk(P.body, pm, g); mk(P.lit, X.L, g); mk(P.crys, X.C, g, 4);
    // 탄창 외장: 탄창 부품에 붙임 (재장전 때 같이 움직임) · 확장 탄창이면 길이만큼 늘림
    const mg = g.userData.parts && g.userData.parts.mag, ext = g.userData.att && g.userData.att.mag;
    if (mg) {
      if (P.hideMag) for (const ch of mg.children) ch.visible = false;   // 크리스털 탄창이 원래 탄창을 대신함
      const hold = new THREE.Group(); hold.name = 'gupgMag'; if (ext) hold.scale.y = S.gun === 'aug' ? 1.32 : S.gun === 'vk9' ? 1.33 : 1.3; mg.add(hold);
      mk(P.mag, pm, hold); mk(P.magLit, X.L, hold); mk(P.magCrys, X.C, hold, 4);
    }
    // 돌아가는 부품
    for (const s of P.spin) {
      const outer = new THREE.Group(), inner = new THREE.Group(); outer.position.fromArray(s.pos); outer.add(inner); g.add(outer);
      const m = mk(s.lit || s.crys || s.body, s.lit ? X.L : s.crys ? X.C : pm, inner, s.crys ? 4 : 0);
      X.spins.push({ outer, inner, m, s, base: outer.position.y, ph: Math.random() * TAU });
    }
    for (const f of P.flaps || []) { const holder = new THREE.Group(); holder.position.fromArray(f.pos); g.add(holder); mk(f.body, pm, holder); mk(f.lit, X.L, holder); X.flaps.push({ holder, f }); }
    // 엠블럼 (강화부터) — 빛 띠를 따라 나타남(GunSkin 의 deco 목록에 넣음)
    if (lv >= 1) {
      const e = EMB[S.gun], s = e.side || 1, tex = emblemTex(u.base, lv);
      const em = new THREE.Mesh(EMBG || (EMBG = new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: lv < 2, polygonOffset: true, polygonOffsetFactor: -2 }));
      em.position.set(e.p[0], e.p[1], e.p[2]); em.rotation.y = s * Math.PI / 2; em.scale.setScalar(e.w * (lv >= 3 ? 1.15 : 1)); em.renderOrder = 3; em.userData.noSkin = true; em.name = 'gupgEmb'; g.add(em); X.emb = em;
      (I.deco || (I.deco = [])).push({ mesh: em, kind: 'upgemb', zg: e.p[2] });
    }
    // 코어 빛 무리 (각성부터)
    if (lv >= 2) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: S.acc, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.4 }));
      sp.position.fromArray(P.halo.pos); sp.scale.setScalar(P.halo.r); sp.userData.noSkin = true; sp.renderOrder = 6; g.add(sp); X.halo = sp; X.haloR = P.halo.r;
      (I.deco || (I.deco = [])).push({ mesh: sp, kind: 'upghalo', zg: P.halo.pos[2] });
    }
  }

  // ---------- 매 프레임 (보이는 동안) ----------
  function idle(I, g, dt, vm) {
    const X = I.upgX; if (!X) return;
    X.t += dt; const sc = GunSkin.sceneOf(g);
    // 정조준: 눈앞의 빛 무리·떠도는 장식은 접음
    const want = vm && typeof Cam !== 'undefined' ? Cam.ads : 0; X.ads += (want - X.ads) * Math.min(1, dt * 14);
    const fold = 1 - sm(X.ads * 1.6);
    // 꺼내기 연출
    const L = X.L.uniforms;
    let seq = -1, pulse = Math.max(0, X.fire), glowMul = 1, coreBoost = 0;
    X.fire = Math.max(0, X.fire - dt * 5);
    if (X.drawS) seq = drawUpd(I, X, g, dt, vm, sc);
    if (X.insp) { const r = X.insp.out; if (r.seq > -1) seq = r.seq; glowMul = r.glow; pulse += r.pulse; coreBoost = r.core; }
    if (X.rl) { const r = rlUpd(I, X, g, dt, vm, sc); if (r.seq > -1) seq = r.seq; pulse += r.pulse; glowMul *= r.glow; }
    L.uSeq.value = seq; L.uPulse.value = pulse;
    if (X.C) { const C = X.C.uniforms; C.uSeq.value = X.cseq !== undefined && X.cseq > -1 ? X.cseq : seq > -1 ? seq : -1; C.uPulse.value = pulse * 0.6; C.uGrow.value = X.growK; if (sc && !(X.ldT > 0)) { sunDir(sc, C.uLd.value); X.ldT = 1; } X.ldT -= dt; }
    if (!X.drawS) I.U.uGlowAmt.value = X.glowK * glowMul;
    // 돌아가는 부품
    const B = X.boost = X.boost + ((X.insp ? X.insp.out.spin : 1) - X.boost) * Math.min(1, dt * 4);
    for (const s of X.spins) {
      const ax = s.s.axis || 'z'; s.inner.rotation[ax] += s.s.speed * dt * B;
      if (s.s.tilt !== undefined) s.outer.rotation.y = 0.22 * Math.sin(X.t * 0.8 + s.ph) + s.s.tilt * 0.12;
      if (s.s.bob) s.outer.position.y = s.base + 0.0025 * Math.sin(X.t * 1.4 + s.ph);
      const sk = (s.s.crys && s.s.axis === 'z' ? fold : 1) * (X.drawS ? X.growK : 1); s.outer.scale.setScalar(Math.max(0.001, sk));
    }
    // 외장 개방 (살펴보기)
    const fk = X.insp ? X.insp.out.flap : 0;
    for (let i = 0; i < X.flaps.length; i++) { const F = X.flaps[i], f = F.f, k = sm((fk * 1.5) - f.ord * 0.5); if (f.mode === 'slide') F.holder.position.set(f.pos[0] + f.dir[0] * f.amt * k, f.pos[1] + f.dir[1] * f.amt * k, f.pos[2] + f.dir[2] * f.amt * k); else F.holder.rotation[f.axis] = f.amt * k; }
    // 코어 빛 무리
    if (X.halo) {
      const br = X.kind === 'night' ? 0.55 + 0.25 * Math.sin(X.t * (X.lv >= 5 ? 2.4 : 4.6)) : X.kind === 'ion' ? 0.6 + 0.2 * Math.sin(X.t * 2.2) : 0.45 + 0.2 * Math.sin(X.t * 1.3);
      X.halo.material.opacity = clamp((br + pulse * 0.8 + coreBoost) * (vm ? 0.45 : 0.6) * fold * (X.drawS ? X.growK : 1), 0, 1);
      X.halo.scale.setScalar(X.haloR * (vm ? 0.7 : 1) * (1 + 0.4 * coreBoost + 0.25 * pulse));
    }
    motes(I, X, g, dt, vm, sc);
  }
  // 떠도는 입자 (각성부터 · 완성은 총마다 전용 입자)
  function motes(I, X, g, dt, vm, sc) {
    if (X.lv < 2 || !sc || X.ads > 0.5) return;
    if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > 22) return;
    X.moteT -= dt; if (X.moteT > 0) return;
    const L5 = X.lv >= 5, k = vm ? 1 : 2.2, P = GunSkin.fx.pool(sc), S = X.sk, h = X.halo ? X.halo.position : null;
    X.moteT = (vm ? 0.12 : 0.24) * (L5 ? 0.45 : X.lv >= 4 ? 0.7 : 1) * rnd(0.6, 1.4);
    if (X.kind === 'ion') {
      if (L5 && h && Math.random() < 0.7) {   // 코어를 도는 이온 입자
        const a = Math.random() * TAU, r = 0.03 + Math.random() * 0.012; _p.set(h.x + 0.004, h.y + Math.cos(a) * r, h.z + Math.sin(a) * r); g.localToWorld(_p);
        _d.set(0, -Math.sin(a), Math.cos(a)).transformDirection(g.matrixWorld).multiplyScalar(0.12 * (vm ? 1 : 2));
        em(P, _p, _d.x, _d.y + 0.01, _d.z, Math.random() < 0.3 ? 0xffffff : S.acc, (0.0028 + Math.random() * 0.002) * k, 0.45, { sq: 1, drag: 0.5 });
      } else { const m = g.userData.meta, z = rnd(-0.05, 0.45); _p.set(rnd(-0.03, 0.03), m.boreY + rnd(-0.02, 0.03), z); g.localToWorld(_p); em(P, _p, 0, 0.03 + Math.random() * 0.04, 0, pk(S.pal), (0.003 + Math.random() * 0.002) * k, 0.6, { sq: 1 }); }
    } else if (X.kind === 'prism') {
      const m = g.userData.meta, z = L5 ? rnd(0.18, 0.34) : rnd(-0.3, 0.1), R = L5 ? 0.045 : 0.03, a = Math.random() * TAU;
      _p.set(Math.cos(a) * R, m.boreY + Math.sin(a) * R, z); g.localToWorld(_p);
      em(P, _p, rnd(-0.01, 0.01), rnd(0.005, 0.025), rnd(-0.01, 0.01), Math.random() < 0.4 ? 0xffffff : pk(S.pal), (0.0035 + Math.random() * 0.003) * k, 0.7 + Math.random() * 0.4, { grow: -0.5, sq: Math.random() < 0.3 });
    } else {
      if (h) { _p.set(h.x + 0.004, h.y + rnd(-0.01, 0.01), h.z + rnd(-0.01, 0.01)); g.localToWorld(_p); }
      if (L5 && Math.random() < 0.5) { const m = g.userData.meta; _p.set(rnd(-0.03, 0.03), m.boreY + rnd(0, 0.03), rnd(-0.25, 0.25)); g.localToWorld(_p); em(P, _p, 0, 0.05 + Math.random() * 0.04, 0, 0x8a2cff, (0.006 + Math.random() * 0.004) * k, 0.8, { grow: 1.2, so: 0.4, a: 0.5 }); }
      else em(P, _p, rnd(-0.03, 0.03), 0.04 + Math.random() * 0.06, rnd(-0.03, 0.03), Math.random() < 0.7 ? S.acc : 0xff6a3a, (0.0028 + Math.random() * 0.002) * k, 0.5 + Math.random() * 0.3, { g: 0.05, drag: 1 });
    }
  }
  // 몸체 위 아무 점(총 공간) → 세계
  function bodyPt(g, X, out, zf) { const m = g.userData.meta; out.set(rnd(-0.025, 0.025), m.boreY + rnd(-0.02, 0.03), zf !== undefined ? zf : rnd(-0.25, 0.4)); return g.localToWorld(out); }
  function corePt(g, X, out) { if (X.halo) out.copy(X.halo.position); else out.set(0, g.userData.meta.boreY, 0); return g.localToWorld(out); }

  // ---------- 꺼내기: 빛 띠가 지나간 뒤 총마다 다르게 깨어남 ----------
  //  ION = 코어가 먼저 켜지고 회로가 바깥으로 차례로 · PRISM = 크리스털이 자라나며 개머리→총구로 빛이 굴절 · NIGHTFALL = 붉은 마디가 깜빡이며 하나씩 깨어나고 코어가 쿵
  function draw(I, dur) {
    const X = I.upgX; if (!X) return;
    X.drawS = { t: 0, dur, k: 0 }; X.growK = X.kind === 'prism' && X.lv >= 4 ? 0 : 1; I.U.uGlowAmt.value = 0;
  }
  function drawUpd(I, X, g, dt, vm, sc) {
    const s = X.drawS; s.t += dt;
    const t0 = s.dur * 0.7, len = X.kind === 'prism' ? 0.8 : X.kind === 'night' ? 0.7 : 0.55, v = (s.t - t0) / len;
    if (X.kind === 'prism' && X.lv >= 4) X.growK = Math.max(0.001, backOut(clamp((s.t - s.dur * 0.35) / 0.55, 0, 1)));
    I.U.uGlowAmt.value = X.glowK * sm(v * 1.2);
    let seq;
    if (v < 0) seq = -0.2;
    else if (X.kind === 'night') { const st = Math.floor(v * 7) / 7; seq = st + (Math.random() < 0.15 ? -0.15 : 0); }
    else seq = v * 1.15;
    if (sc && GunSkin.shown(g) && !s.burst && v > 0) {
      s.burst = true; const k = vm ? 1 : 2.2, P = GunSkin.fx.pool(sc), S = X.sk;
      if (X.lv >= 2) {
        corePt(g, X, _p);
        if (X.kind === 'ion') for (let i = 0; i < 14; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const R = 0.08 * (vm ? 1 : 2); _q.copy(_p).addScaledVector(_r, R); em(P, _q, -_r.x * R / 0.2, -_r.y * R / 0.2, -_r.z * R / 0.2, pk(S.pal), (0.004 + Math.random() * 0.003) * k, 0.2, { sq: 1 }); }
        else if (X.kind === 'night') { X.fire = 1.2; for (let i = 0; i < 12; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(0.2 + Math.random() * 0.3); em(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.6 ? S.acc : S.acc2, (0.004 + Math.random() * 0.004) * k, 0.35, { drag: 3 }); } }
        else for (let i = 0; i < 16; i++) { bodyPt(g, X, _q, rnd(-0.35, 0.4)); em(P, _q, rnd(-0.02, 0.02), rnd(0.01, 0.05), rnd(-0.02, 0.02), Math.random() < 0.4 ? 0xffffff : pk(S.pal), (0.004 + Math.random() * 0.004) * k, 0.5, { sq: Math.random() < 0.5, grow: -0.4 }); }
      }
    }
    if (v >= 1.15) { X.drawS = null; X.growK = 1; I.U.uGlowAmt.value = X.glowK; return -1; }
    return seq;
  }

  // ---------- 발사: 기본~승천 = 작은 빛 · 과부하부터 총마다 전용 ----------
  function shot(I, g, c) {
    const X = I.upgX, fx = I.d.fx; if (!X) return;
    if (X.lv >= 2) { I.flash = X.lv >= 4 ? 0.8 : 0.45; GunSkin._active.add(I); }
    X.fire = X.lv >= 4 ? 0.9 : X.lv >= 2 ? 0.45 : 0.2;
    const sc = GunSkin.sceneOf(g); if (!sc || !GunSkin.shown(g)) return;
    const vm = GunSkin.isVM(sc), k = vm ? 1.45 : 2.4, m = g.userData.meta;
    if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > (X.lv >= 4 ? 70 : 40)) return;
    const P = GunSkin.fx.pool(sc), S = X.sk;
    _p.set(0, m.boreY, (m.muzzleZ || 0.5) + 0.015 + (g.userData.att && g.userData.att.muzzle ? 0.05 : 0)); g.localToWorld(_p);
    _d.set(0, 0, 1).transformDirection(g.matrixWorld);
    em(P, _p, 0, 0, 0, S.acc, (X.lv >= 4 ? 0.09 : 0.06) * k, 0.05, { grow: 0.8 });
    if (X.lv < 4) { for (let i = 0; i < 2 + X.lv; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.8); em(P, _p, _d.x * 1.5 + _r.x, _d.y * 1.5 + _r.y, _d.z * 1.5 + _r.z, pk(S.pal), (0.005 + Math.random() * 0.004) * k, 0.1 + Math.random() * 0.08, { drag: 5, sq: X.kind !== 'night' }); } }
    else {
      // 총구 둘레 고리(총열에 수직) — ION 은 시안 이온 고리 둘 · PRISM 은 무지개 육각 조각 · NIGHTFALL 은 붉은 충격 + 보라 꼬리
      _r.set(1, 0, 0).transformDirection(g.matrixWorld); _q.set(0, 1, 0).transformDirection(g.matrixWorld);
      const n = X.kind === 'prism' ? 6 : 10, R = (X.kind === 'night' ? 0.9 : 0.7) * (X.lv >= 5 ? 1.25 : 1);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + Math.random() * 0.2, ca = Math.cos(a), sa = Math.sin(a), vx = (_r.x * ca + _q.x * sa) * R, vy = (_r.y * ca + _q.y * sa) * R, vz = (_r.z * ca + _q.z * sa) * R;
        if (X.kind === 'ion') { em(P, _p, vx + _d.x * 0.6, vy + _d.y * 0.6, vz + _d.z * 0.6, i % 2 ? 0xffffff : S.acc, 0.006 * k, 0.12, { drag: 7, sq: 1 }); if (X.lv >= 5) em(P, _p, vx * 0.5 + _d.x * 1.6, vy * 0.5 + _d.y * 1.6, vz * 0.5 + _d.z * 1.6, S.acc, 0.005 * k, 0.12, { drag: 6, sq: 1 }); }
        else if (X.kind === 'prism') em(P, _p, vx + _d.x * 1.2, vy + _d.y * 1.2, vz + _d.z * 1.2, GunSkin.PRISM[i % 6], (0.007 + Math.random() * 0.004) * k, 0.16 + Math.random() * 0.1, { drag: 5, sq: 1 });
        else { em(P, _p, vx + _d.x * 0.4, vy + _d.y * 0.4, vz + _d.z * 0.4, i % 3 ? S.acc : 0xff8a5a, 0.007 * k, 0.11, { drag: 8 }); if (i % 3 === 0) em(P, _p, _d.x * 0.6, _d.y * 0.6 + 0.05, _d.z * 0.6, S.acc2, 0.012 * k, 0.3, { grow: 1.5, so: 0.3, a: 0.6 }); }
      }
      if (X.kind === 'ion' && Math.random() < 0.5) { corePt(g, X, _q); em(P, _q, 0, 0.02, 0, 0xffffff, 0.012 * k * (vm ? 0.6 : 1), 0.06, { grow: 0.6 }); }
      if (X.kind === 'night' && X.lv >= 5 && Math.random() < 0.4) { bodyPt(g, X, _q); em(P, _q, 0, 0.04, 0, S.acc2, 0.01 * k, 0.4, { grow: 1, so: 0.3, a: 0.5 }); }
    }
    if (X.lv >= 2) sfx('shot', I, c);
  }

  // ---------- 재장전: 각성부터 · 과부하부터 총마다 전용 (탄창 셀 충전 / 크리스털 굴절 / 붉은 휩쓸림) ----------
  function reload(I, g, c, phase, ev, vm, k, P, m) {
    const X = I.upgX; if (!X || X.lv < 2) return;
    const S = X.sk, L4 = X.lv >= 4;
    if (phase === 'start') {
      X.rl = { t: 0, ph: 'start', mag: -1, done: -1 };
      if (X.kind === 'night') GunSkin.scan(I, L4 ? 0.55 : 0.45, S.acc);
      else if (X.kind === 'ion' && L4) GunSkin.scan(I, 0.5, S.acc);
      else if (X.kind === 'prism') GunSkin.scan(I, 0.6, 0xe8fbff, true);
      sfx('reload', I, c);
    } else if (phase === 'mag') {
      if (!X.rl) X.rl = { t: 0, ph: 'mag', mag: -1, done: -1 };
      if (ev === 'magFree') { X.rl.out = X.rl.t; if (L4) magBurst(I, X, g, vm, k, P, m, true); }
      else { X.rl.mag = X.rl.t; magBurst(I, X, g, vm, k, P, m, false); if (L4) sfx('reload', I, c); }
    } else if (phase === 'done') {
      if (!X.rl) X.rl = { t: 0, mag: -1, done: -1 };
      X.rl.done = X.rl.t; X.fire = L4 ? 1.1 : 0.6; I.flash = Math.max(I.flash || 0, L4 ? 0.9 : 0.5); GunSkin._active.add(I);
      corePt(g, X, _q);
      if (X.lv >= 5) for (let i = 0; i < 18; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.18 + Math.random() * 0.2); em(P, _q, _r.x, _r.y, _r.z, Math.random() < 0.3 ? 0xffffff : pk(S.pal), (0.004 + Math.random() * 0.004) * k, 0.4, { drag: 3, sq: X.kind !== 'night' }); }
    }
  }
  function magBurst(I, X, g, vm, k, P, m, out) {
    const mg = g.userData.parts && g.userData.parts.mag; if (!mg) return;
    mg.getWorldPosition(_q); const S = X.sk;
    const n = X.lv >= 5 ? 16 : X.lv >= 4 ? 10 : 6;
    for (let i = 0; i < n; i++) {
      _r.set(Math.random() - 0.5, out ? -Math.random() * 0.4 : Math.random() * 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.15 + Math.random() * 0.3);
      const col = X.kind === 'prism' ? GunSkin.PRISM[i % 6] : X.kind === 'ion' ? (i % 3 ? S.acc : 0xffffff) : (i % 3 ? S.acc : S.acc2);
      em(P, _q, _r.x, _r.y, _r.z, col, (0.004 + Math.random() * 0.004) * k, 0.3 + Math.random() * 0.2, { drag: 3, sq: X.kind !== 'night', g: X.kind === 'night' ? -0.6 : 0 });
    }
  }
  function rlUpd(I, X, g, dt, vm, sc) {
    const R = X.rl; R.t += dt; const out = { seq: -1, pulse: 0, glow: 1 };
    // ION: 탄창이 빠지면 코어가 잦아들고, 새 탄창이 들어가면 셀이 차례로 충전(빛 순서) → 끝나면 코어 재점화
    if (X.kind === 'ion') { if (R.out !== undefined && R.mag < 0) out.glow = 0.35; if (R.mag >= 0) { const v = (R.t - R.mag) / 0.45; if (v < 1.2) out.seq = v; } }
    // PRISM: 탄창을 갈 때 크리스털이 굴절(크리스털 빛 순서)
    else if (X.kind === 'prism') { if (R.mag >= 0) { const v = (R.t - R.mag) / 0.6; if (v < 1.2) X.cseq = v; else X.cseq = -1; } }
    // NIGHTFALL: 탄창이 빠지면 붉은 선이 꺼지고 새 탄창에 마디마다 다시 켜짐
    else { if (R.out !== undefined && R.mag < 0) out.glow = 0.25; if (R.mag >= 0) { const v = (R.t - R.mag) / 0.5; if (v < 1.1) out.seq = Math.floor(v * 6) / 6; } }
    if (R.done >= 0) { const v = (R.t - R.done) / 0.3; out.pulse = Math.max(0, 1 - v) * 0.8; if (v > 1) { X.rl = null; X.cseq = -1; } }
    if (R.t > 6) { X.rl = null; X.cseq = -1; }
    return out;
  }

  // ---------- 살펴보기 (2.3초) ----------
  //  ION: 회로가 코어에서 바깥으로 활성 → 과부하부터 총열덮개 패널이 열리고 코어 회전자 가속 → 완성은 코어 완전 활성(흰 섬광 + 이온 고리)
  //  PRISM: 프리즘에 빛이 개머리→총구로 두 번 흐름 → 과부하부터 크리스털 베일 가속·반짝임 → 완성은 무지개 굴절
  //  NIGHTFALL: 외장과 코어가 차례로 점등 → 과부하부터 오른쪽 살 패널이 열림 → 완성은 붉은 에너지가 안정적으로 흐르고 보랏빛 잔재
  function inspStart(I, s, g, vm) {
    const X = I.upgX; if (!X) return; s.upg = 1;
    X.insp = { out: { seq: -1, glow: 1, pulse: 0, core: 0, spin: 1, flap: 0 }, st: -1, done: {} };
    if (X.lv >= 2) GunSkin.scan(I, s.dur * 0.8, X.kind === 'night' ? X.sk.acc : X.kind === 'ion' ? X.sk.acc : 0xeefcff, true), s.scan = true;
  }
  function insp(I, s, g, u, dt, vm, k, P, m) {
    const X = I.upgX; if (!X || !X.insp) return;
    const o = X.insp.out, S = X.sk, L4 = X.lv >= 4, L5 = X.lv >= 5, D = X.insp.done, env = sm(u / 0.1) * sm((1 - u) / 0.1);
    o.seq = -1; o.pulse = 0; o.core = 0;
    if (X.kind === 'ion') {
      const v = (u - 0.08) / 0.4; o.seq = v > 0 && v < 1.25 ? v : -1; o.glow = 1 + 0.9 * sm(v) * env; o.spin = L4 ? 1 + 4 * env : 1 + env;
      o.flap = L4 ? sm((u - 0.25) / 0.2) * sm((0.9 - u) / 0.15) : 0;
      o.core = (X.lv >= 2 ? 0.4 : 0.1) * env + (L5 ? 1.2 * Math.max(0, 1 - Math.abs(u - 0.55) / 0.08) : 0);
      if (L5 && u > 0.55 && !D.c) { D.c = 1; I.flash = 1; GunSkin._active.add(I); corePt(g, X, _q); _r.set(1, 0, 0).transformDirection(g.matrixWorld);
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; _d.set(0, Math.cos(a), Math.sin(a)).transformDirection(g.matrixWorld).multiplyScalar(0.22 * (vm ? 1 : 2)); em(P, _q, _d.x, _d.y, _d.z, i % 2 ? 0xffffff : S.acc, 0.004 * k, 0.35, { sq: 1, drag: 2.5 }); } }
      if (X.lv >= 2 && Math.random() < dt * (L4 ? 26 : 12) * env) { bodyPt(g, X, _q, I.U.uScanZ.value); em(P, _q, 0, 0.02, 0, pk(S.pal), (0.003 + Math.random() * 0.003) * k, 0.45, { sq: 1, grow: -0.4 }); }
    } else if (X.kind === 'prism') {
      const v1 = (u - 0.06) / 0.38, v2 = (u - 0.5) / 0.38; X.cseq = v1 > 0 && v1 < 1.2 ? v1 : v2 > 0 && v2 < 1.2 ? v2 : -1; o.seq = X.cseq;
      o.glow = 1 + 0.6 * env; o.spin = L4 ? 1 + 3.5 * env : 1 + env; o.core = 0.4 * env;
      if (Math.random() < dt * (L5 ? 40 : L4 ? 26 : 12) * env) { const a = Math.random() * TAU, r = 0.03 + Math.random() * 0.03; _q.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, I.U.uScanZ.value); g.localToWorld(_q); em(P, _q, 0, 0.01, 0, L5 ? GunSkin.PRISM[Math.floor(Math.random() * 6)] : Math.random() < 0.5 ? 0xffffff : pk(S.pal), (0.004 + Math.random() * 0.004) * k, 0.6, { grow: -0.4, sq: Math.random() < 0.5 }); }
      if (L5 && u > 0.5 && !D.r) { D.r = 1; I.flash = 0.8; GunSkin._active.add(I); }
    } else {
      const st = Math.floor(clamp((u - 0.08) / 0.5, 0, 1) * 6);
      if (st !== X.insp.st && u < 0.6) { X.insp.st = st; I.flash = Math.max(I.flash || 0, 0.5 + st * 0.08); GunSkin._active.add(I); corePt(g, X, _q); for (let i = 0; i < 4 + st; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(0.12 + Math.random() * 0.2); em(P, _q, _r.x, _r.y, _r.z, Math.random() < 0.7 ? S.acc : S.acc2, (0.003 + Math.random() * 0.003) * k, 0.3, { drag: 3 }); } }
      o.seq = u < 0.62 ? st / 6 + 0.05 : -1; o.glow = 1 + 0.8 * env; o.core = 0.5 * env + 0.3 * Math.max(0, Math.sin(u * 40)) * env; o.spin = 1 + 2.5 * env;
      o.flap = L4 ? sm((u - 0.3) / 0.25) * sm((0.88 - u) / 0.12) : 0;
      if (L5 && Math.random() < dt * 30 * env) { bodyPt(g, X, _q); em(P, _q, 0, 0.05, 0, S.acc2, 0.008 * k, 0.7, { grow: 1.2, so: 0.3, a: 0.5 }); }
    }
  }
  function inspStop(I) { const X = I.upgX; if (!X) return; X.insp = null; X.cseq = -1; }
  function holster(I) { const X = I.upgX; if (!X) return; X.insp = null; X.rl = null; X.drawS = null; X.growK = 1; }

  // ---------- 1인칭 살펴보기 자세 (과부하부터 총마다 전용 · 그 아래는 기본 자세) ----------
  function vm(I, g, tilt, A, insU, insE) {
    const X = I.upgX; if (!X || X.lv < 4 || insE <= 0) return;
    // 기본 살펴보기 기울이기를 되돌림 (09_player.js 와 같은 식)
    const insB = sm((insU - 0.42) / 0.18);
    tilt.rotation.x -= lerp(0.32, -0.1, insB) * insE; tilt.rotation.y -= lerp(0.3, -0.55, insB) * insE; tilt.rotation.z -= lerp(-0.42, 0.55, insB) * insE;
    const t = insU * 2.4;
    if (X.kind === 'ion') {
      // 왼쪽 옆면(코어)을 얼굴 쪽으로 돌려 들어 올림 → 회로가 퍼지는 동안 멈춤 → 총열을 따라 시선이 가도록 앞으로 기울였다 돌아옴
      const turn = sm((t - 0.1) / 0.45) * (1 - sm((t - 1.7) / 0.4)), fwd = sm((t - 1.0) / 0.35) * (1 - sm((t - 1.75) / 0.3));
      tilt.rotation.y += 0.85 * turn * insE; tilt.rotation.z += 0.25 * turn * insE; tilt.rotation.x += 0.12 * turn * insE - 0.22 * fwd * insE;
      tilt.position.x += 0.06 * turn * insE; tilt.position.y += 0.03 * turn * insE; tilt.position.z += 0.05 * turn * insE;
      const j = t - 1.32; if (j > 0 && j < 0.3 && X.lv >= 5) tilt.position.y += 0.004 * Math.sin(j * 50) * Math.exp(-j * 10);   // 코어 완전 활성 때 살짝 떨림
    } else if (X.kind === 'prism') {
      // 크리스털이 빛을 받도록 총열 축으로 천천히 한 바퀴 굴리며 옆으로 돌림 (우아하게)
      const roll = sm((t - 0.15) / 1.9), turn = Math.sin(clamp((t - 0.1) / 2.0, 0, 1) * Math.PI);
      tilt.rotation.z += roll * TAU * insE; tilt.rotation.y += 0.55 * turn * insE; tilt.rotation.x += 0.1 * turn * insE;
      tilt.position.x += 0.05 * turn * insE; tilt.position.y += 0.035 * turn * insE; tilt.position.z += 0.04 * turn * insE;
    } else {
      // 공격적으로: 총을 홱 비틀어 오른쪽(살 패널)을 보여 주고, 외장이 열리는 순간마다 짧게 튕김 → 총구를 앞으로 겨누며 끝
      const snap = sm((t - 0.05) / 0.18) * (1 - sm((t - 1.6) / 0.3)), aim = sm((t - 1.6) / 0.25) * (1 - sm((t - 2.15) / 0.2));
      tilt.rotation.y -= 0.9 * snap * insE; tilt.rotation.z -= 0.45 * snap * insE; tilt.rotation.x += 0.08 * snap * insE - 0.12 * aim * insE;
      tilt.position.x -= 0.02 * snap * insE; tilt.position.y += 0.03 * snap * insE; tilt.position.z += 0.05 * snap * insE + 0.03 * aim * insE;
      for (const k of [0.75, 0.95, 1.15]) { const d = t - k; if (d > 0 && d < 0.25) { const j = Math.exp(-d * 18) * Math.sin(d * 60); tilt.rotation.z += 0.05 * j * insE; tilt.position.y += 0.003 * j * insE; } }
    }
  }

  // ---------- 처치 효과 (각성부터 · 단계가 오를수록 커짐) — 05_models_gskinfx.js KILL 에 등록 ----------
  function regKill() {
    if (typeof SkinFx === 'undefined' || !SkinFx.KILL) return;
    const K = SkinFx.kit, T = K.tex, E = K.E, A = new THREE.Vector3();
    SkinFx.KILL.upgion = (t, fx, gp, cp, k) => {
      const P = K.pool(), lv = fx.lv || 2;
      K.glow(cp, 0xe8ffff, 3.6 + lv * 0.4, 0.4); K.light(cp, fx.c, 5 + lv, 0.6); K.ring(gp, fx.c, 2.6 + lv * 0.5, 0.7); K.ring(gp, 0xffffff, 1.6 + lv * 0.3, 0.5, null, 0.1);
      K.pillar(gp, fx.c, 0.35, 3 + lv * 0.8, 0.8);
      if (lv >= 4) K.spinDecal(gp, T.ring, 3.2 + lv * 0.3, 1.6, fx.c, 1.6, 0.4);
      if (lv >= 5) { K.halo3(gp, fx.c, 0.4, 3.2, 0.6, 1.4, 1.1); K.halo3(gp, 0xffffff, 0.3, 2.4, 0.4, 1.1, 1.0, 0.18); A.set(gp.x, gp.y + 9, gp.z); K.beam(new THREE.Vector3(gp.x, gp.y, gp.z), A, fx.c, 0.5, 0.9); }
      for (let i = 0; i < 20 + lv * 8; i++) { const a = Math.random() * TAU, r = rnd(0.1, 0.6); A.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.2, 1.4), gp.z + Math.sin(a) * r); E(P, A, -Math.sin(a) * 1.4, rnd(0.6, 2.4), Math.cos(a) * 1.4, Math.random() < 0.3 ? 0xffffff : pk(fx.pal), rnd(0.07, 0.14) * k, rnd(0.8, 1.4), { sq: 1, drag: 0.8, so: 0.8 }); }
    };
    SkinFx.KILL.upgprism = (t, fx, gp, cp, k) => {
      const P = K.pool(), lv = fx.lv || 2;
      K.glow(cp, 0xffffff, 4 + lv * 0.4, 0.45); K.light(cp, 0xe8fbff, 5 + lv, 0.7); K.dome(cp, fx.c, 1.0 + lv * 0.15, 0.8);
      K.ring(gp, fx.c, 3 + lv * 0.4, 0.8); K.ring(gp, fx.c2, 2 + lv * 0.3, 0.6, null, 0.1);
      K.spinDecal(gp, T.flake, 2.6 + lv * 0.3, 1.8, 0xeafcff, 0.5, 0.3);
      if (lv >= 5) { const pal = GunSkin.PRISM; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.set(gp.x + Math.cos(a) * 2.4, gp.y + 4.5, gp.z + Math.sin(a) * 2.4); K.beam(new THREE.Vector3(gp.x, gp.y + 0.3, gp.z), A, pal[i], 0.3, 1.0, i * 0.04); } K.halo3(gp, 0xffffff, 0.3, 2.8, 0.6, 1.6, 1.2); }
      for (let i = 0; i < 24 + lv * 8; i++) { const a = Math.random() * TAU, o = rnd(0.5, 2.2); A.set(gp.x, gp.y + 0.4, gp.z); E(P, A, Math.cos(a) * o, rnd(2.5, 6), Math.sin(a) * o, lv >= 4 ? GunSkin.PRISM[i % 6] : Math.random() < 0.5 ? 0xffffff : pk(fx.pal), rnd(0.1, 0.18) * k, rnd(0.8, 1.4), { sq: 1, g: -7, drag: 0.4, so: 0.85 }); }
    };
    SkinFx.KILL.upgnight = (t, fx, gp, cp, k) => {
      const P = K.pool(), lv = fx.lv || 2;
      K.glow(cp, fx.c, 3.8 + lv * 0.4, 0.4); K.light(cp, fx.c, 6 + lv, 0.7); K.dome(cp, fx.c2, 1.1 + lv * 0.15, 0.85);
      K.ring(gp, fx.c, 3 + lv * 0.45, 0.75); K.ring(gp, fx.c2, 1.8 + lv * 0.3, 0.6, null, 0.12);
      if (lv >= 4) K.spinDecal(gp, T.trefoil, 3 + lv * 0.3, 1.8, fx.c, -1.2, 0.2);
      if (lv >= 5) { K.pillar(gp, 0x2a0010, 0.9, 6, 1.2); K.pillar(gp, fx.c, 0.3, 7, 0.8); K.halo3(gp, fx.c2, 3.5, 0.2, 1.6, 0.5, 1.0); }
      for (let i = 0; i < 18 + lv * 8; i++) { const a = Math.random() * TAU, r = rnd(0.2, 1.4); A.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.1, 1.2), gp.z + Math.sin(a) * r); E(P, A, rnd(-0.3, 0.3), rnd(0.5, 1.6), rnd(-0.3, 0.3), Math.random() < 0.6 ? fx.c : fx.c2, rnd(0.06, 0.1) * k, rnd(1.2, 2.0), { g: 0.3, drag: 0.8, so: 0.7 }); }
      for (let i = 0; i < 8 + lv * 3; i++) { A.set(gp.x + rnd(-0.8, 0.8), gp.y + rnd(0.1, 0.8), gp.z + rnd(-0.8, 0.8)); E(P, A, 0, rnd(0.2, 0.6), 0, 0x3a1060, rnd(0.4, 0.7) * k, rnd(1.4, 2.2), { grow: 1.4, so: 0.6, a: 0.6 }); }
    };
  }
  regKill();

  // 이 스킨으로 잡았을 때 시체 상자 테마 (강화부터): 'i3' 처럼 총 글자 + 단계 — 없으면 ''
  function crateTheme(by, cause) {
    if (!by || !by.skinOf) return '';
    const id = by.skinOf(cause), d = id && GSKINS[id]; if (!d || !d.upg || d.upg.lv < 1) return '';
    return SK[d.upg.base].code + d.upg.lv;
  }
  return { attach, idle, draw, shot, reload, inspStart, insp, inspStop, holster, vm, crateTheme, litMat, crysMat, glowTex, KIND, GLV, _sun: sunDir };
})();
