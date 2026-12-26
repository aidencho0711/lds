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
  const sfx = (ph, I, c) => { if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx(ph, I.d.fx.kind, c && !own(c) ? c.pos : null, own(c), false, I.upgX ? I.upgX.lv : I.d.fx.lv); };
  // 초월·피날레 장식 자리 (총 공간): ION 특이점 구체 · 왕관 가운데·반지름 / PRISM 바깥 베일 · 날개 끝 / NIGHTFALL 이클립스 · 날개 끝
  const BEY = { ion: { orb: [0.0321, 0.032, -0.032], crown: [0.0261, 0.032, -0.032, 0.04], tips: [[0.047, 0.07, -0.36], [-0.047, 0.07, -0.36], [0.047, -0.05, -0.35], [-0.047, -0.05, -0.35]] },   // 데모: 새 M416 코어 자리(x 0.0131 · y 0.032)
    prism: { orb: [0, 0.03, 0.2], veil: 0.056, tips: [[0.1, 0.09, -0.37], [-0.1, 0.09, -0.37], [0.09, -0.06, -0.38], [-0.09, -0.06, -0.38]] },
    night: { orb: [0.0385, 0.026, 0], tips: [[0.07, 0.075, -0.22], [-0.07, 0.075, -0.22], [0.06, 0.06, -0.26], [-0.06, 0.06, -0.26]] } };
  const loc = (g, a, out) => g.localToWorld(out.set(a[0], a[1], a[2]));
  const KIND = { ion: 0, prism: 1, night: 2, tide: 3, rose: 4 };
  const XF = (X) => { const e = UPGX[X.kind]; return e && e.fx; };   // v42.7 저격 스킨 연출 (05_models_gup_tide.js · 05_models_gup_rose.js)
  // 무리별 기본 세기 [단계 0~7] — 0 코어 · 1 라인 · 2 표시등 · 3 도관 · 4 탄창 셀 · 5 크리스털 속 · 6 이음매(두 번째 색)
  const GLV = [[0.04, 0.1, 0.9, 1.0, 1.15, 1.45, 1.6, 1.8], [0, 0, 0.75, 0.85, 1.0, 1.3, 1.45, 1.6], [0, 0, 0.8, 0.9, 1.0, 1.25, 1.35, 1.5], [0, 0, 0, 0, 1.0, 1.3, 1.45, 1.6], [0, 0, 0, 0.7, 0.9, 1.2, 1.3, 1.45], [0.04, 0.22, 0.75, 0.85, 1.0, 1.3, 1.45, 1.6], [0, 0, 0.45, 0.55, 0.8, 1.05, 1.2, 1.35]];

  // ---------- 빛 셰이더 ----------
  const LV = `attribute vec3 lp; varying vec3 vLp; varying vec3 vOP; varying float vGZ; varying vec3 vN; varying vec3 vV; uniform mat4 uGunInv;
void main() { vLp = lp; vOP = position; vec4 wp = modelMatrix * vec4(position, 1.0); vGZ = (uGunInv * wp).z; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`;
  const LF = `uniform float uTime; uniform float uG[7]; uniform float uSeq; uniform float uKind; uniform float uLv; uniform float uRnd; uniform float uSurge; uniform float uCoreW; uniform float uPulse; uniform float uSweepOn; uniform float uSweepZ; uniform vec3 uCol; uniform vec3 uCol2;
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
  } else if (uKind > 2.5) {
    float sp = 1.0 - uSurge, so = step(0.001, uSurge);   // uSurge 1 → 0: 레버 · 노리쇠를 다룬 뒤 빛이 한 번 훑고 지나감
    if (uKind < 3.5) {   // ABYSS TIDE: 물마루가 총구 쪽으로 밀려가며 밝아짐 · 눈은 천천히 숨 쉼 · 탄관(4)은 남은 탄만
      float w = 0.5 + 0.5 * sin(t * 2.1 - vOP.z * 21.0 + sin(vOP.z * 9.0 + t * 0.7) * 1.2);
      if (gi < 0.5) a *= 0.72 + 0.28 * sin(t * 1.7 + o * 5.0);
      else if (gi > 3.5 && gi < 4.5) a *= (0.78 + 0.22 * sin(t * 2.4 - o * 7.0)) * (o < uRnd - 0.001 ? 1.0 : 0.06);
      else a *= 0.34 + 0.66 * w * w;
      a += so * 1.7 * exp(-abs(vOP.z + 0.5 - sp * 1.15) * 13.0);
    } else {   // ROSE NOIR: 심장 박동(두 번 뛰고 쉼)이 장미에서 덩굴 끝으로 번짐
      float b = fract(t * (uLv > 4.5 ? 0.62 : 0.5) - o * 0.55), p = exp(-b * 9.0) + 0.7 * exp(-abs(b - 0.2) * 16.0);
      if (gi > 3.5 && gi < 4.5) a *= (0.55 + 0.6 * p) * (o < uRnd - 0.001 ? 1.0 : 0.07);
      else a *= 0.42 + 0.85 * p;
      a += so * 1.7 * exp(-abs(o - sp * 1.25) * 8.0);
    }
  } else {
    if (uLv < 3.5) a *= 0.22 + 0.78 * step(0.3, h1(floor(t * 1.6 + o * 3.0) + o * 17.3 + gi * 3.1));
    else a *= 0.62 + 0.38 * sin(t * 2.6 - vOP.z * 26.0 - o * 3.0);
    if (gi < 0.5) a *= 0.8 + 0.25 * pow(0.5 + 0.5 * sin(t * (uLv > 4.5 ? 2.4 : 4.6)), 3.0);
  }
  if (uSeq > -0.5) { float d = uSeq - o; a = a * smoothstep(-0.03, 0.03, d) + 2.2 * exp(-abs(d) * 26.0) * step(-0.08, d); }
  vec3 c = gi > 5.5 ? uCol2 : uCol;
  if (uKind > 0.5 && uKind < 1.5) { float fr = 1.0 - abs(dot(normalize(vN), normalize(vV))); c = mix(c, hue(fract(ph + t * 0.05 + fr * 0.6)) * 0.6 + 0.5, 0.45); }
  // 초월부터: ION = 블루 화이트 물결이 총열 쪽으로 · PRISM = 총 길이를 따라 흐르는 분광 · NIGHTFALL = 크림슨 ↔ 바이올렛이 맥박처럼 (피날레는 흰 빛 흐름 · 더 빠름)
  if (uLv > 5.5) {
    float f7 = uLv > 6.5 ? 1.0 : 0.0;
    if (uKind < 0.5) { c = mix(c, vec3(0.5, 0.72, 1.0), 0.38 * (0.5 + 0.5 * sin(t * 1.5 - vOP.z * 12.0))); a += f7 * 0.45 * pow(0.5 + 0.5 * sin(t * 4.0 - vOP.z * 28.0 - o * 3.0), 10.0); }
    else if (uKind < 1.5) { c = mix(c, hue(fract(vOP.z * 2.2 - t * (0.12 + f7 * 0.1) + ph * 0.3)) * 0.7 + 0.4, 0.5 + f7 * 0.15); }
    else if (uKind > 2.5) { c = mix(c, uCol2, (0.3 + f7 * 0.15) * pow(0.5 + 0.5 * sin(t * 1.4 - vOP.z * 17.0), 4.0)); }
    else { c = mix(c, uCol2 * 1.25, (0.45 + f7 * 0.2) * pow(0.5 + 0.5 * sin(t * (1.7 + f7) + vOP.z * 14.0), 3.0)); }
  }
  if (gi < 0.5) c = mix(c, vec3(1.0), uCoreW * 0.75);
  float hot = 0.0; if (uKind > 2.5 && ph > 1.5) { hot = 1.0 - abs(ph - 2.5) * 2.0; a *= 0.34 + 0.86 * smoothstep(0.0, 0.85, hot); }   // 붓 선: 가장자리는 어둡게 스미고 가운데가 뜨거움
  a += uPulse;
  vec3 col = c * (0.07 + a * 1.5);
  if (uKind > 2.5) col += uCol2 * pow(hot, 3.0) * a * 0.55;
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
  if (uLv > 5.5) col += hue(fract(vOP.z * 3.0 - uTime * 0.2 + o)) * (0.22 + 0.25 * fr) * (uLv > 6.5 ? 1.4 : 1.0);   // 초월: 결정 속을 지나가는 오로라 띠
  float al = clamp(0.32 + 0.5 * fr + sp * 0.8 + band * 0.3 + uPulse * 0.3 + fs * 0.2, 0.0, 0.9) * uGrow;
  gl_FragColor = vec4(col, al);
}`;
  function litMat(I, X) {
    const S = X.sk, U = I.U;
    return new THREE.ShaderMaterial({ vertexShader: LV, fragmentShader: LF, toneMapped: false,
      uniforms: { uTime: U.uTime, uSweepOn: U.uSweepOn, uSweepZ: U.uSweepZ, uGunInv: U.uGunInv, uG: { value: GLV.map((r) => r[X.lv]) }, uSeq: { value: -1 }, uKind: { value: KIND[X.kind] }, uLv: { value: X.lv }, uRnd: { value: 1 }, uSurge: { value: 0 },
        uCoreW: { value: X.kind === 'ion' ? [0, 0, 0.15, 0.25, 0.45, 1, 1, 1][X.lv] : X.kind === 'night' ? [0, 0, 0, 0.1, 0.2, 0.35, 0.4, 0.5][X.lv] : 0.3 }, uPulse: { value: 0 }, uCol: { value: new THREE.Color(S.acc) }, uCol2: { value: new THREE.Color(S.acc2) } } });
  }
  function crysMat(I, X) {
    const U = I.U, E = UPGX[X.kind]; if (E && E.glass) return E.glass(I, X, LV);   // 물(ABYSS TIDE) · 꽃잎(ROSE NOIR) 은 각자 재질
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
    const g = I.g, u = I.d.upg, S = SK[u.base], lv = u.lv, cheap = UPGM.cheap(g, u, I.d.gun), P = parts(u.base, lv, cheap);
    let pm = null; g.traverse((o) => { if (!pm && o.isMesh && o.userData.gsInst === I) pm = o.material; });
    if (!pm) return;
    const X = I.upgX = { lv, kind: u.kind, base: u.base, sk: S, gun: S.gun, meshes: [], spins: [], flaps: [], t: Math.random() * 10, seq: null, fire: 0, boost: 1, glowK: I.d.glow ? I.d.glow.k : 0, moteT: 0, ads: 0, rl: null, drawS: null, insp: null, growK: 1 };
    // 꺼낼 때 빛(무늬 회로)이 차오르는 연출을 총마다 따로 (같은 스킨의 다른 총에 번지지 않게)
    I.U.uGlowAmt = { value: I.U.uGlowAmt.value };
    X.L = litMat(I, X); if (P.crys || P.magCrys || P.spin.some((s) => s.crys)) X.C = crysMat(I, X);
    if (P.full) { X.hiG = new THREE.Group(); X.hiG.name = 'gupgHi'; g.add(X.hiG); }
    const HO = P.full ? X.hiG : g;   // 돌아가는 부품 · 열리는 판이 붙는 곳 (새로 빚은 총은 정밀 묶음 안 → 멀리서는 같이 숨김)
    const mk = (geo, mat, host, ro = 0) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.userData.noSkin = true; m.name = 'gupg'; if (mat === pm) m.userData.gsInst = I; if (ro) m.renderOrder = ro; host.add(m); X.meshes.push(m); return m; };
    if (P.full) fullBody(I, X, g, P, u, pm, mk, cheap); else { mk(P.body, pm, g); mk(P.lit, X.L, g); mk(P.crys, X.C, g, 4); }
    // 탄창 외장: 탄창 부품에 붙임 (재장전 때 같이 움직임) · 확장 탄창이면 길이만큼 늘림
    const mg = g.userData.parts && g.userData.parts.mag, ext = g.userData.att && g.userData.att.mag;
    if (mg && !P.full) {
      if (P.hideMag) for (const ch of mg.children) ch.visible = false;   // 크리스털 탄창이 원래 탄창을 대신함
      const hold = new THREE.Group(); hold.name = 'gupgMag'; if (ext) hold.scale.y = S.gun === 'aug' ? 1.32 : S.gun === 'vk9' ? 1.33 : 1.3; mg.add(hold);
      mk(P.mag, pm, hold); mk(P.magLit, X.L, hold); mk(P.magCrys, X.C, hold, 4);
    }
    if (lv >= UPG_ATT) attAtt(I, X, g, pm, mk, mg, ext);   // v28.8 부속품·조준경 외장
    // 돌아가는 부품
    if (!(P.full && g.userData.lo)) for (const s of P.spin) {
      const outer = new THREE.Group(), inner = new THREE.Group(); outer.position.fromArray(s.pos); outer.add(inner); HO.add(outer);
      const m = mk(s.lit || s.crys || s.body, s.lit ? X.L : s.crys ? X.C : pm, inner, s.crys ? 4 : 0);
      X.spins.push({ outer, inner, m, s, base: outer.position.y, ph: Math.random() * TAU });
    }
    if (!(P.full && g.userData.lo)) for (const f of P.flaps || []) { const holder = new THREE.Group(); holder.position.fromArray(f.pos); HO.add(holder); mk(f.body, pm, holder); mk(f.lit, X.L, holder); X.flaps.push({ holder, f }); }
    // 엠블럼 (강화부터) — 빛 띠를 따라 나타남(GunSkin 의 deco 목록에 넣음)
    if (lv >= 1) {
      const e = EMB[S.gun], s = e.side || 1, tex = emblemTex(u.base, lv);
      const em = new THREE.Mesh(EMBG || (EMBG = new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: lv < 2, polygonOffset: true, polygonOffsetFactor: -2 }));
      em.position.set(e.p[0], e.p[1], e.p[2]); em.rotation.y = s * Math.PI / 2; em.scale.setScalar(e.w * (lv >= 3 ? 1.15 : 1)); em.renderOrder = 3; em.userData.noSkin = true; em.name = 'gupgEmb'; (P.embOn !== undefined && X.flaps[P.embOn] ? X.flaps[P.embOn].holder : HO).add(em); X.emb = em;
      (I.deco || (I.deco = [])).push({ mesh: em, kind: 'upgemb', zg: e.p[2] });
    }
    // 코어 빛 무리 (각성부터)
    if (lv >= 2) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: S.acc, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.4 }));
      sp.position.fromArray(P.halo.pos); sp.scale.setScalar(P.halo.r); sp.userData.noSkin = true; sp.renderOrder = 6; HO.add(sp); X.halo = sp; X.haloR = P.halo.r;
      (I.deco || (I.deco = [])).push({ mesh: sp, kind: 'upghalo', zg: P.halo.pos[2] });
    }
  }

  // v42.7 총 전체를 새로 빚은 스킨(P.full · 05_models_gup_*.js): 기본 몸체 · 부품 메시는 숨기고 같은 축(parts.lever · bolt · mag)에 새 부품을 붙임
  //  손에 든 총(setLod 가 있음) = 정밀 + 간략 둘 다 · 등에 멘 총(userData.lo) = 간략만 · 1인칭/상점(정밀만) = 정밀만. 숨기는 것은 묶음 속 메시라 거리 단계가 묶음을 켜도 다시 나타나지 않음
  function fullBody(I, X, g, P, u, pm, mk, cheap) {
    const D = g.userData, ps = D.parts || {}, off = (o) => { if (o) for (const ch of o.children) { if (ch.isMesh) ch.visible = false; else for (const m of ch.children) if (m.isMesh) m.visible = false; } };
    for (const n of P.hide || []) { if (n === 'body') { off({ children: [g.children[0]] }); for (const ch of g.children) if (ch.userData.lodLo) off({ children: [ch] }); } else if (n === 'scope') { const s = g.getObjectByName('scope'); if (s && !s.userData.att) off(s); } else off(ps[n]); }
    const ext = D.att && D.att.mag, tier = { hi: [X.hiG], lo: [] }, cast = (m) => { if (m) m.castShadow = true; return m; };
    const put = (Q, k, root) => {
      cast(mk(Q.body, pm, root)); mk(Q.lit, X.L, root); mk(Q.crys, X.C, root, 4);
      for (const n in Q.on || {}) { if (!ps[n]) continue; const h = new THREE.Group(), q = Q.on[n]; h.name = 'gupgOn'; if (n === 'mag' && ext) h.scale.y = Q.extK || 1.3; ps[n].add(h); cast(mk(q.body, pm, h)); mk(q.lit, X.L, h); mk(q.crys, X.C, h, 4); tier[k].push(h); }
      for (const [x, y, z, r, s] of Q.lens || []) { const m = mk(new THREE.CircleGeometry(r, k === 'hi' ? 28 : 10), Models.CLS.lens, root); m.position.set(x, y, z); if (s < 0) m.rotation.y = Math.PI; (I.deco || (I.deco = [])).push({ mesh: m, kind: 'upglens', zg: z }); }
    };
    if (!D.lo && !cheap) put(P, 'hi', X.hiG);
    if (D.lo || cheap || D.setLod) { const r = new THREE.Group(); r.name = 'gupgLo'; g.add(r); tier.lo.push(r); put(parts(u.base, u.lv, true), 'lo', r); }
    const show = (l) => { for (const o of tier.hi) o.visible = !l; for (const o of tier.lo) o.visible = !!l || cheap; };
    if (D.setLod) { const f = D.setLod; D.setLod = (l) => { f(l); show(l); }; }
    show(D.lo || (D.setLod && D.lod));
  }

  // ---------- 부속품·조준경 외장 (v28.8 · 모양은 05_models_gupg.js attParts) ----------
  //  조준경·보정기·수직 손잡이 묶음(buildGun 의 userData.att)에 붙여 같이 움직임 · 대용량 탄창은 탄창 부품에 붙여 장전 때 같이 (초월 장전의 탄창 크기도 따라감)
  function attAtt(I, X, g, pm, mk, mg, ext) {
    const put = (A, host) => { if (!A) return; mk(A.body, pm, host); mk(A.lit, X.L, host); if (A.crys) mk(A.crys, X.C || (X.C = crysMat(I, X)), host, 4); };
    const hosts = []; g.traverse((o) => { const t = o.userData.att; if (t && t !== 'rail' && o !== g) hosts.push(o); });
    for (const o of hosts) put(UPGM.attParts(X.base, X.lv, o.userData.att, o.userData.att === 'scope' ? o.userData.sc : null), o);
    // 조준경 속 형광 막대(4배율의 주황 광섬유)는 스킨 빛 색으로
    for (const o of hosts) if (o.userData.att === 'scope') o.traverse((m) => { if (m.isMesh && m.material === Models.CLS.glow) m.material = ATTG[X.kind] || (ATTG[X.kind] = new THREE.MeshBasicMaterial({ color: X.kind === 'night' ? 0xff1a2e : X.sk.acc, toneMapped: false })); });
    if (mg && ext) { const f = magFloor(X, mg); if (f) { const h = new THREE.Group(); h.name = 'gupgAtt'; h.position.fromArray(f.p); h.rotation.x = f.rx; mg.add(h); put(UPGM.attParts(X.base, X.lv, 'ext', f.dim), h); } }
  }
  const ATTG = {};
  // 대용량 탄창 바닥 자리: 탄창(외장 포함)의 보이는 정점에서 바닥 근처 기울기 → 기울인 틀에서 바닥 면의 가운데·폭·깊이 (스킨·단계마다 한 번)
  const MFL = {};
  function magFloor(X, mg) {
    const key = X.base + '|' + X.lv; if (key in MFL) return MFL[key];
    mg.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(mg.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), P = [];
    mg.traverseVisible((o) => { if (!o.isMesh || !o.geometry || o.name === 'gupgAtt') return; m.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); } });
    if (P.length < 9) return (MFL[key] = null);
    let y0 = 1e9; for (let i = 1; i < P.length; i += 3) y0 = Math.min(y0, P[i]);
    const cen = (lo, hi) => { let n = 0, y = 0, z = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] >= lo && P[i + 1] <= hi) { n++; y += P[i + 1]; z += P[i + 2]; } return n ? [y / n, z / n] : null; };
    const lo = cen(y0, y0 + 0.006), up = cen(y0 + 0.022, y0 + 0.032), rx = lo && up ? Math.atan2(-(lo[1] - up[1]), -(lo[0] - up[0])) : 0, c = Math.cos(rx), s = Math.sin(rx);
    // 기울인 틀(탄창 축 = +y)로 돌려서 바닥 면을 찾음
    let by = 1e9; const Q = []; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1] * c + P[i + 2] * s, z = -P[i + 1] * s + P[i + 2] * c; Q.push(x, y, z); by = Math.min(by, y); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < Q.length; i += 3) if (Q[i + 1] < by + 0.003) { x0 = Math.min(x0, Q[i]); x1 = Math.max(x1, Q[i]); z0 = Math.min(z0, Q[i + 2]); z1 = Math.max(z1, Q[i + 2]); }
    const qy = by, qz = (z0 + z1) / 2, q = (n) => Math.round(n * 1000) / 1000;
    return (MFL[key] = { p: [(x0 + x1) / 2, qy * c - qz * s, qy * s + qz * c], rx, dim: [q(Math.max(0.012, x1 - x0)), q(Math.max(0.02, z1 - z0))] });
  }

  // ---------- 매 프레임 (보이는 동안) ----------
  function idle(I, g, dt, vm) {
    const X = I.upgX; if (!X) return;
    X.t += dt; const sc = GunSkin.sceneOf(g), xf = XF(X);
    if (xf) actWatch(I, X, g, dt, vm, sc, xf);
    // 정조준: 눈앞의 빛 무리·떠도는 장식은 접음
    const want = vm && typeof Cam !== 'undefined' ? Cam.ads : 0; X.ads += (want - X.ads) * Math.min(1, dt * 14);
    const fold = 1 - sm(X.ads * 1.6);
    // 꺼내기 연출
    const L = X.L.uniforms;
    let seq = -1, pulse = Math.max(0, X.fire), glowMul = 1, coreBoost = 0;
    X.fire = Math.max(0, X.fire - dt * 5);
    if (X.drawS) seq = drawUpd(I, X, g, dt, vm, sc);
    if (X.holS) holUpd(I, X, g, dt, vm, sc);
    if (X.insp) { const r = X.insp.out; if (r.seq > -1) seq = r.seq; glowMul = r.glow; pulse += r.pulse; coreBoost = r.core; }
    if (X.rl) { const r = rlUpd(I, X, g, dt, vm, sc); if (r.seq > -1) seq = r.seq; pulse += r.pulse; glowMul *= r.glow; coreBoost += r.core; }
    if (X.magSc && rlF(X) < 0) magReset(g, X);   // 장전이 끝나거나 끊기면 탄창 크기를 되돌림
    L.uSeq.value = seq; L.uPulse.value = pulse;
    if (X.C) { const C = X.C.uniforms; C.uSeq.value = X.cseq !== undefined && X.cseq > -1 ? X.cseq : seq > -1 ? seq : -1; C.uPulse.value = pulse * 0.6; C.uGrow.value = X.growK; if (sc && !(X.ldT > 0)) { sunDir(sc, C.uLd.value); X.ldT = 1; } X.ldT -= dt; }
    if (!X.drawS) I.U.uGlowAmt.value = X.glowK * glowMul;
    // 돌아가는 부품
    const B = X.boost = X.boost + ((X.insp ? X.insp.out.spin : 1) - X.boost) * Math.min(1, dt * 4);
    for (const s of X.spins) {
      const ax = s.s.axis || 'z'; s.inner.rotation[ax] += s.s.speed * dt * B;
      if (s.s.tilt !== undefined) s.outer.rotation.y = 0.22 * Math.sin(X.t * 0.8 + s.ph) + s.s.tilt * 0.12;
      if (s.s.bob) s.outer.position.y = s.base + 0.0025 * Math.sin(X.t * 1.4 + s.ph);
      const sk = ((s.s.crys && s.s.axis === 'z') || s.s.ads ? fold : 1) * (X.drawS ? X.growK : 1); s.outer.scale.setScalar(Math.max(0.001, sk));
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
    if (xf && xf.tick) xf.tick(I, X, g, dt, vm, sc);
    motes(I, X, g, dt, vm, sc);
  }
  // v42.7 저격 스킨: 남은 탄(탄관 · 탄창 칸)과 레버 · 노리쇠 움직임을 지켜봄 (보이는 것만 — 탄 · 발사 간격은 06_combat.js 그대로)
  function actWatch(I, X, g, dt, vm, sc, xf) {
    const L = X.L.uniforms, c = vm ? (typeof G !== 'undefined' && G.player) : X.chr, wi = c && c.weapon;
    L.uRnd.value = wi && wi.id === X.gun && ITEMS[X.gun] ? clamp(wi.mag / ITEMS[X.gun].mag, 0, 1) : 1;
    const ps = g.userData.parts, m = g.userData.meta, k = ps.lever ? -ps.lever.rotation.x / (m.leverAngle || 0.9) : ps.bolt ? (ps.bolt.userData.home.z - ps.bolt.position.z) / (m.boltTravel || 0.1) : 0;
    if (!X.act && k > 0.7) { X.act = 1; if (X.lv >= 2 && xf.open && sc && GunSkin.shown(g)) xf.open(I, X, g, vm, sc); }
    else if (X.act && k < 0.12) { X.act = 0; X.surge = 1; if (X.lv >= 2 && xf.close && sc && GunSkin.shown(g)) xf.close(I, X, g, vm, sc); }
    X.surge = Math.max(0, (X.surge || 0) - dt / 0.55); L.uSurge.value = X.lv >= 2 ? X.surge * (X.lv >= 4 ? 1 : 0.999) : 0;
  }
  // 떠도는 입자 (각성부터 · 완성은 총마다 전용 입자)
  function motes(I, X, g, dt, vm, sc) {
    if (X.lv < 2 || !sc || X.ads > 0.5) return;
    if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > 22) return;
    X.moteT -= dt; if (X.moteT > 0) return;
    const L5 = X.lv >= 5, k = vm ? 1 : 2.2, P = GunSkin.fx.pool(sc), S = X.sk, h = X.halo ? X.halo.position : null;
    X.moteT = (vm ? 0.12 : 0.24) * (X.lv >= 6 ? 0.34 : L5 ? 0.45 : X.lv >= 4 ? 0.7 : 1) * rnd(0.6, 1.4);
    if (XF(X)) { XF(X).mote(I, X, g, vm, k, P, S, h); return; }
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
    if (X.lv >= 6) beyondMote(X, g, vm, k, P, S);
  }
  // 초월: ION 구체에서 튀는 이온 방전 · PRISM 바깥 베일에서 떨어지는 무지개 반짝임 · NIGHTFALL 코로나 불씨와 보랏빛 연기
  //  피날레: ION 왕관에서 떠오르는 육각 조각 · PRISM 날개 끝 반짝임 · NIGHTFALL 날개 끝에서 끌리는 그림자 연기
  function beyondMote(X, g, vm, k, P, S) {
    const B = BEY[X.kind], L7 = X.lv >= 7;
    if (X.kind === 'ion') {
      loc(g, B.orb, _p); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.12 * (vm ? 1 : 2));
      em(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.5 ? 0xffffff : 0x7ab8ff, (0.0024 + Math.random() * 0.0016) * k, 0.18, { sq: 1, drag: 2 });
      if (L7 && Math.random() < 0.6) { const a = Math.random() * TAU, c = B.crown; _q.set(c[0], c[1] + Math.cos(a) * c[3], c[2] + Math.sin(a) * c[3]); g.localToWorld(_q); em(P, _q, 0, 0.03 + Math.random() * 0.03, 0, Math.random() < 0.4 ? 0xffffff : S.acc, (0.0035 + Math.random() * 0.002) * k, 0.9, { sq: 1, grow: -0.5 }); }
    } else if (X.kind === 'prism') {
      const a = Math.random() * TAU, o = B.orb; _p.set(o[0] + Math.cos(a) * B.veil, o[1] + Math.sin(a) * B.veil, o[2] + rnd(-0.02, 0.02)); g.localToWorld(_p);
      em(P, _p, 0, -0.02, 0, GunSkin.PRISM[Math.floor(Math.random() * 6)], (0.003 + Math.random() * 0.003) * k, 0.8, { grow: -0.5, sq: Math.random() < 0.5, g: -0.02 });
      if (L7 && Math.random() < 0.5) { loc(g, pk(B.tips), _q); em(P, _q, rnd(-0.01, 0.01), 0.01, rnd(-0.01, 0.01), Math.random() < 0.5 ? 0xffffff : GunSkin.PRISM[Math.floor(Math.random() * 6)], (0.004 + Math.random() * 0.003) * k, 0.7, { grow: -0.6, sq: 1 }); }
    } else {
      loc(g, B.orb, _p); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.06);
      em(P, _p, _r.x, _r.y + 0.04, _r.z, Math.random() < 0.6 ? S.acc : 0xff8a5a, (0.0024 + Math.random() * 0.002) * k, 0.5, { drag: 1.5, g: 0.04 });
      if (L7 && Math.random() < 0.55) { loc(g, pk(B.tips), _q); em(P, _q, 0, 0.02, 0, Math.random() < 0.5 ? S.acc2 : 0x4a1080, (0.007 + Math.random() * 0.005) * k, 0.9, { grow: 1.4, so: 0.4, a: 0.5 }); }
    }
  }
  // 몸체 위 아무 점(총 공간) → 세계
  function bodyPt(g, X, out, zf) { const m = g.userData.meta; out.set(rnd(-0.025, 0.025), m.boreY + rnd(-0.02, 0.03), zf !== undefined ? zf : rnd(-0.25, 0.4)); return g.localToWorld(out); }
  function corePt(g, X, out) { if (X.halo) out.copy(X.halo.position); else out.set(0, g.userData.meta.boreY, 0); return g.localToWorld(out); }

  // ---------- 꺼내기: 빛 띠가 지나간 뒤 총마다 다르게 깨어남 ----------
  //  ION = 코어가 먼저 켜지고 회로가 바깥으로 차례로 · PRISM = 크리스털이 자라나며 개머리→총구로 빛이 굴절 · NIGHTFALL = 붉은 마디가 깜빡이며 하나씩 깨어나고 코어가 쿵
  function draw(I, dur) {
    const X = I.upgX; if (!X) return;
    X.drawS = { t: 0, dur, k: 0 }; X.holS = null; X.growK = (X.kind === 'prism' || XF(X)) && X.lv >= 4 ? 0 : 1; I.U.uGlowAmt.value = 0;
  }
  function drawUpd(I, X, g, dt, vm, sc) {
    const s = X.drawS; s.t += dt;
    const t0 = s.dur * 0.7, len = X.kind === 'prism' ? 0.8 : X.kind === 'night' ? 0.7 : 0.55, v = (s.t - t0) / len;
    if ((X.kind === 'prism' || XF(X)) && X.lv >= 4) X.growK = Math.max(0.001, backOut(clamp((s.t - s.dur * 0.35) / 0.55, 0, 1)));
    I.U.uGlowAmt.value = X.glowK * sm(v * 1.2);
    let seq;
    if (v < 0) seq = -0.2;
    else if (X.kind === 'night') { const st = Math.floor(v * 7) / 7; seq = st + (Math.random() < 0.15 ? -0.15 : 0); }
    else seq = v * 1.15;
    if (sc && GunSkin.shown(g) && !s.burst && v > 0) {
      s.burst = true; const k = vm ? 1 : 2.2, P = GunSkin.fx.pool(sc), S = X.sk;
      if (X.lv >= 2) {
        corePt(g, X, _p);
        if (XF(X)) XF(X).wake(I, X, g, vm, P, k);
        else if (X.kind === 'ion') for (let i = 0; i < 14; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const R = 0.08 * (vm ? 1 : 2); _q.copy(_p).addScaledVector(_r, R); em(P, _q, -_r.x * R / 0.2, -_r.y * R / 0.2, -_r.z * R / 0.2, pk(S.pal), (0.004 + Math.random() * 0.003) * k, 0.2, { sq: 1 }); }
        else if (X.kind === 'night') { X.fire = 1.2; for (let i = 0; i < 12; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(0.2 + Math.random() * 0.3); em(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.6 ? S.acc : S.acc2, (0.004 + Math.random() * 0.004) * k, 0.35, { drag: 3 }); } }
        else for (let i = 0; i < 16; i++) { bodyPt(g, X, _q, rnd(-0.35, 0.4)); em(P, _q, rnd(-0.02, 0.02), rnd(0.01, 0.05), rnd(-0.02, 0.02), Math.random() < 0.4 ? 0xffffff : pk(S.pal), (0.004 + Math.random() * 0.004) * k, 0.5, { sq: Math.random() < 0.5, grow: -0.4 }); }
      }
    }
    if (X.lv >= 7 && sc && GunSkin.shown(g) && finNear(g, vm)) { const P = GunSkin.fx.pool(sc), k = vm ? FK : 3; if (v < 0) finIn(X, g, dt, vm, P, k); else if (!s.wake) { s.wake = 1; finWake(I, X, g, vm, P, k); } }
    if (v >= 1.15) { X.drawS = null; X.growK = 1; I.U.uGlowAmt.value = X.glowK; return -1; }
    return seq;
  }

  // ---------- 피날레(L7) 꺼내기·넣기 — 1인칭·3인칭·LAB 모두 (GunSkin.draw/holster 가 모두 여기로 옴) ----------
  //  ION = 둘레에서 육각 조각이 모여들어 몸체에 맞물림 → 깨어나면 총열에 수직인 이온 고리 둘 + 왕관 고리 · 넣으면 조각이 위로 흩어지고 코어가 안으로 꺼짐
  //  PRISM = 무지개 파편이 날개 끝·몸체로 모여듦 → 깨어나면 여섯 갈래 별빛 + 날개 끝 반짝임 · 넣으면 사라지는 자리부터 무지개 파편으로 부서져 떨어짐
  //  NIGHTFALL = 총 둘레에 붉은 균열 고리가 돌고 보랏빛 연기 속에서 총이 나옴 → 깨어나면 붉은 X 베기 · 넣으면 붉은 입자가 코어로 빨려 들고 보랏빛 연기
  const FK = 1.7;   // 피날레 입자 크기 (다른 단계 입자보다 크게 — 헤드리스로 맞춤)
  function finNear(g, vm) { return vm || !G.camera || _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) < 40; }
  const midPt = (g, z, out) => g.localToWorld(out.set(0, g.userData.meta.boreY, z));
  const prc = () => GunSkin.PRISM[Math.floor(Math.random() * 6)];
  // 총열에 수직인 평면의 고리 (가운데 c · 바깥으로 sp 속도)
  function finRing(P, c, g, n, sp, col, sz, life, o) {
    _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 1, 0).transformDirection(g.matrixWorld);
    for (let i = 0; i < n; i++) { const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a); em(P, c, (_r.x * ca + _d.x * sa) * sp, (_r.y * ca + _d.y * sa) * sp, (_r.z * ca + _d.z * sa) * sp, typeof col === 'function' ? col(i) : col, sz, life, o); }
  }
  function finIn(X, g, dt, vm, P, k) {
    if (XF(X)) { XF(X).finIn(X, g, dt, vm, P, k); return; }
    const S = X.sk, V = vm ? 1 : 2, n = Math.max(1, Math.round(dt * (vm ? 150 : 90))), R = 0.16 * V, life = 0.16;
    for (let i = 0; i < n; i++) {
      if (X.kind === 'night') {
        _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 1, 0).transformDirection(g.matrixWorld);
        const a = Math.random() * TAU, ca = Math.cos(a), sa = Math.sin(a), rr = R * 0.55, tv = 0.9 * V; midPt(g, rnd(-0.15, 0.15), _p); _q.copy(_p).addScaledVector(_r, ca * rr).addScaledVector(_d, sa * rr);
        em(P, _q, (_d.x * ca - _r.x * sa) * tv, (_d.y * ca - _r.y * sa) * tv, (_d.z * ca - _r.z * sa) * tv, Math.random() < 0.7 ? S.acc : 0xff8a5a, (0.004 + Math.random() * 0.003) * k, 0.14, { drag: 2 });
        if (Math.random() < 0.3) { bodyPt(g, X, _p); em(P, _p, 0, 0.03, 0, Math.random() < 0.5 ? 0x8a2cff : 0x4a1080, (0.012 + Math.random() * 0.008) * k, 0.45, { grow: 1.2, so: 0.4, a: 0.5 }); }
      } else {
        if (X.kind === 'prism' && Math.random() < 0.35) loc(g, pk(BEY.prism.tips), _p); else bodyPt(g, X, _p);
        _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); _q.copy(_p).addScaledVector(_r, R);
        const col = X.kind === 'ion' ? (Math.random() < 0.35 ? 0xffffff : pk(S.pal)) : (Math.random() < 0.3 ? 0xffffff : prc());
        em(P, _q, -_r.x * R / life, -_r.y * R / life, -_r.z * R / life, col, (0.004 + Math.random() * 0.003) * k, life, { sq: 1, grow: -0.3 });
      }
    }
  }
  function finWake(I, X, g, vm, P, k) {
    const S = X.sk, V = vm ? 1 : 2; I.flash = 1; GunSkin._active.add(I); X.fire = 1.4;
    if (XF(X)) { XF(X).finWake(I, X, g, vm, P, k); return; }
    if (X.kind === 'ion') {
      midPt(g, 0.1, _p); finRing(P, _p, g, 28, 0.55 * V, (i) => i % 2 ? 0xffffff : S.acc, 0.0045 * k, 0.35, { sq: 1, drag: 3 });
      midPt(g, 0.32, _p); finRing(P, _p, g, 18, 0.4 * V, 0x9fd8ff, 0.004 * k, 0.3, { sq: 1, drag: 3 });
      const c = BEY.ion.crown; loc(g, c, _q); em(P, _q, 0, 0, 0, 0xffffff, 0.05 * k * (vm ? 0.6 : 1), 0.14, { grow: 1 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; _q.set(c[0], c[1] + Math.cos(a) * c[3], c[2] + Math.sin(a) * c[3]); g.localToWorld(_q); _p.set(0, Math.cos(a), Math.sin(a)).transformDirection(g.matrixWorld).multiplyScalar(0.25 * V); em(P, _q, _p.x, _p.y, _p.z, i % 2 ? 0xffffff : S.acc, 0.004 * k, 0.3, { sq: 1, drag: 3 }); }
    } else if (X.kind === 'prism') {
      const o = BEY.prism.orb; loc(g, o, _p); em(P, _p, 0, 0, 0, 0xffffff, 0.06 * k * (vm ? 0.6 : 1), 0.16, { grow: 1.2 });
      _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 1, 0).transformDirection(g.matrixWorld);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6, ca = Math.cos(a), sa = Math.sin(a); for (let j = 0; j < 5; j++) { const sp = (0.15 + j * 0.12) * V; em(P, _p, (_r.x * ca + _d.x * sa) * sp, (_r.y * ca + _d.y * sa) * sp, (_r.z * ca + _d.z * sa) * sp, j === 4 ? 0xffffff : GunSkin.PRISM[i], (0.006 - j * 0.0007) * k, 0.4, { drag: 4, sq: 1 }); } }
      for (const t of BEY.prism.tips) { loc(g, t, _q); em(P, _q, 0, 0, 0, 0xffffff, 0.02 * k * (vm ? 0.6 : 1), 0.18, { grow: 0.8 }); for (let j = 0; j < 4; j++) em(P, _q, rnd(-0.1, 0.1) * V, rnd(0, 0.12) * V, rnd(-0.1, 0.1) * V, prc(), 0.004 * k, 0.5, { drag: 3, sq: 1 }); }
    } else {
      const m = g.userData.meta; _r.set(0, 0.07, 0.22).normalize(); _d.set(0, -0.07, 0.22).normalize();
      for (let s = 0; s < 2; s++) { const D = s ? _d : _r; for (let j = 0; j < 14; j++) { const u = j / 13 - 0.5; _p.set(s ? 0.03 : -0.03, m.boreY + D.y * u * 0.46, D.z * u * 0.46); g.localToWorld(_p); _q.set(0, D.y, D.z).transformDirection(g.matrixWorld).multiplyScalar(0.5 * V); em(P, _p, _q.x, _q.y, _q.z, j % 4 ? S.acc : 0xffffff, (0.0055 - Math.abs(u) * 0.004) * k, 0.28, { drag: 6 }); } }
      midPt(g, 0, _p); finRing(P, _p, g, 16, 0.5 * V, S.acc, 0.005 * k, 0.22, { drag: 6 });
      for (let i = 0; i < 6; i++) { bodyPt(g, X, _q); em(P, _q, 0, 0.04, 0, i % 2 ? 0x8a2cff : S.acc2, (0.016 + Math.random() * 0.008) * k, 0.6, { grow: 1.6, so: 0.35, a: 0.55 }); }
    }
  }
  function finOut(I, X, g, vm, P, k) {
    if (XF(X)) { XF(X).finOut(I, X, g, vm, P, k); return; }
    const S = X.sk, V = vm ? 1 : 2;
    if (X.kind === 'ion') {
      for (let i = 0; i < 20; i++) { bodyPt(g, X, _p); em(P, _p, rnd(-0.08, 0.08) * V, rnd(0.15, 0.35) * V, rnd(-0.08, 0.08) * V, Math.random() < 0.35 ? 0xffffff : pk(S.pal), (0.004 + Math.random() * 0.003) * k, 0.6, { sq: 1, drag: 1.5, grow: -0.4 }); }
      loc(g, BEY.ion.orb, _p); for (let i = 0; i < 14; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const R = 0.12 * V; _q.copy(_p).addScaledVector(_r, R); em(P, _q, -_r.x * R / 0.15, -_r.y * R / 0.15, -_r.z * R / 0.15, i % 2 ? 0xffffff : S.acc, 0.004 * k, 0.15, { sq: 1 }); }
    } else if (X.kind === 'prism') {
      for (let i = 0; i < 26; i++) { bodyPt(g, X, _p, rnd(-0.35, 0.45)); _r.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).normalize().multiplyScalar(rnd(0.15, 0.35) * V); em(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.25 ? 0xffffff : prc(), (0.004 + Math.random() * 0.004) * k, 0.7, { sq: 1, drag: 0.6, g: -1.2 * V }); }
    } else {
      _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 1, 0).transformDirection(g.matrixWorld); midPt(g, 0, _p);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, ca = Math.cos(a), sa = Math.sin(a), R = 0.13 * V; _q.copy(_p).addScaledVector(_r, ca * R).addScaledVector(_d, sa * R); em(P, _q, -(_r.x * ca + _d.x * sa) * R / 0.18, -(_r.y * ca + _d.y * sa) * R / 0.18, -(_r.z * ca + _d.z * sa) * R / 0.18, i % 3 ? S.acc : 0xff8a5a, 0.0045 * k, 0.18, {}); }
    }
  }
  // 넣는 동안 (빛 띠가 지나가는 자리에서)
  function holUpd(I, X, g, dt, vm, sc) {
    const H = X.holS; H.t += dt; if (H.t > 0.45 || !sc || !GunSkin.shown(g)) { X.holS = null; return; }
    const S = X.sk, V = vm ? 1 : 2, k = vm ? FK : 3, P = GunSkin.fx.pool(sc), z = I.U.uSweepZ.value, n = Math.max(1, Math.round(dt * (vm ? 90 : 55)));
    if (XF(X)) { for (let i = 0; i < n; i++) { bodyPt(g, X, _p, z + rnd(-0.03, 0.03)); XF(X).holMote(X, P, _p, k, V); } return; }
    for (let i = 0; i < n; i++) {
      bodyPt(g, X, _p, z + rnd(-0.03, 0.03));
      if (X.kind === 'ion') em(P, _p, rnd(-0.05, 0.05) * V, rnd(0.12, 0.3) * V, rnd(-0.05, 0.05) * V, Math.random() < 0.4 ? 0xffffff : pk(S.pal), (0.0035 + Math.random() * 0.003) * k, 0.5, { sq: 1, drag: 1.5, grow: -0.4 });
      else if (X.kind === 'prism') em(P, _p, rnd(-0.12, 0.12) * V, rnd(0, 0.15) * V, rnd(-0.12, 0.12) * V, Math.random() < 0.25 ? 0xffffff : prc(), (0.004 + Math.random() * 0.003) * k, 0.6, { sq: 1, g: -1.2 * V });
      else em(P, _p, 0, 0.04, 0, Math.random() < 0.6 ? 0x8a2cff : S.acc2, (0.01 + Math.random() * 0.008) * k, 0.5, { grow: 1.3, so: 0.35, a: 0.5 });
    }
    if (H.t > 0.16 && !H.f) {   // 끝 번쩍: ION 코어가 안으로 꺼짐 · NIGHTFALL 보랏빛 연기 + 붉은 점
      H.f = 1;
      if (X.kind === 'ion') { loc(g, BEY.ion.orb, _p); em(P, _p, 0, 0, 0, 0xffffff, 0.04 * k * (vm ? 0.6 : 1), 0.12, { grow: -0.6 }); }
      else if (X.kind === 'night') { midPt(g, 0, _p); em(P, _p, 0, 0, 0, S.acc, 0.03 * k * (vm ? 0.6 : 1), 0.12, { grow: -0.7 }); for (let i = 0; i < 5; i++) em(P, _p, rnd(-0.05, 0.05) * V, rnd(0.02, 0.08) * V, rnd(-0.05, 0.05) * V, i % 2 ? 0x8a2cff : 0x4a1080, (0.018 + Math.random() * 0.01) * k, 0.7, { grow: 1.6, so: 0.4, a: 0.55 }); }
    }
  }

  // ---------- 발사: 기본~승천 = 작은 빛 · 과부하부터 총마다 전용 ----------
  function shot(I, g, c) {
    const X = I.upgX, fx = I.d.fx; if (!X) return; X.chr = c || X.chr;
    if (X.lv >= 2) { I.flash = X.lv >= 4 ? 0.8 : 0.45; GunSkin._active.add(I); }
    X.fire = X.lv >= 4 ? 0.9 : X.lv >= 2 ? 0.45 : 0.2;
    const sc = GunSkin.sceneOf(g); if (!sc || !GunSkin.shown(g)) return;
    const vm = GunSkin.isVM(sc), k = vm ? 1.45 : 2.4, m = g.userData.meta;
    if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > (X.lv >= 4 ? 70 : 40)) return;
    const P = GunSkin.fx.pool(sc), S = X.sk;
    _p.set(0, m.boreY, (m.muzzleZ || 0.5) + 0.015 + (g.userData.att && g.userData.att.muzzle ? 0.05 : 0)); g.localToWorld(_p);
    _d.set(0, 0, 1).transformDirection(g.matrixWorld);
    em(P, _p, 0, 0, 0, S.acc, (X.lv >= 4 ? 0.09 : 0.06) * k, 0.05, { grow: 0.8 });
    if (X.lv < 4) { for (let i = 0; i < 2 + X.lv; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.8); em(P, _p, _d.x * 1.5 + _r.x, _d.y * 1.5 + _r.y, _d.z * 1.5 + _r.z, pk(S.pal), (0.005 + Math.random() * 0.004) * k, 0.1 + Math.random() * 0.08, { drag: 5, sq: X.kind === 'rose' ? 2 : X.kind !== 'night' && X.kind !== 'tide' }); } }
    else if (XF(X)) XF(X).shot(I, X, g, vm, P, k, _p.clone(), _d.clone());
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
      // 초월: ION = 총열을 따라 앞으로 뻗는 레일 줄기 + 구체 번쩍 · PRISM = 무지개 여섯 갈래 · NIGHTFALL = 보랏빛 공허 연기 + 붉은 고리 한 겹 더
      if (X.lv >= 6) {
        if (X.kind === 'ion') { for (let i = 0; i < 3; i++) em(P, _p, _d.x * (5 + i * 2), _d.y * (5 + i * 2), _d.z * (5 + i * 2), i ? 0x9fd8ff : 0xffffff, (0.004 - i * 0.0008) * k, 0.07, { sq: 1, drag: 1 }); if (Math.random() < 0.5) { loc(g, BEY.ion.orb, _q); em(P, _q, 0, 0, 0, 0xdff6ff, 0.01 * k * (vm ? 0.6 : 1), 0.05, { grow: 0.6 }); } }
        else if (X.kind === 'prism') for (let i = 0; i < 6; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.7); em(P, _p, _d.x * 2.2 + _r.x, _d.y * 2.2 + _r.y, _d.z * 2.2 + _r.z, GunSkin.PRISM[i], 0.0045 * k, 0.12, { drag: 4, sq: 1 }); }
        else { _r.set(1, 0, 0).transformDirection(g.matrixWorld); _q.set(0, 1, 0).transformDirection(g.matrixWorld); em(P, _p, _d.x * 0.3, _d.y * 0.3 + 0.04, _d.z * 0.3, 0x8a2cff, 0.016 * k, 0.32, { grow: 1.6, so: 0.35, a: 0.55 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, ca = Math.cos(a), sa = Math.sin(a); em(P, _p, (_r.x * ca + _q.x * sa) * 0.5 + _d.x * 0.3, (_r.y * ca + _q.y * sa) * 0.5 + _d.y * 0.3, (_r.z * ca + _q.z * sa) * 0.5 + _d.z * 0.3, 0xff4a5a, 0.005 * k, 0.1, { drag: 8 }); } }
      }
    }
    if (X.lv >= 2) sfx('shot', I, c);
  }

  // ---------- 재장전 (v28.7 다시 만듦 · 장전 시간·탄 처리·취소·바꾸기는 06_combat.js 그대로 — 여기는 겉모습만) ----------
  //  각성~승천(L2~3): 탄창이 빠지면 빛이 잦아들고 새 탄창에 순서대로 켜짐 (손동작은 기본)
  //  과부하(L4): ION 회로가 켜지고 코어가 점점 밝아짐 · PRISM 크리스털이 차례로 빛나고 작은 프리즘 빛 · NIGHTFALL 붉은 코어 점등 + 회로가 마디마다 켜짐
  //  완성(L5): ION 시안 입자 + 탄창 둘레 에너지 · PRISM 표면을 흐르는 빛 + 반사 반짝임 · NIGHTFALL 어두운 입자 + 코어 점멸
  //  초월(L6) · 피날레(L7): 움직임 자체가 다름 — 손은 주머니로 가지 않고 탄창 우물 아래에 머물고, 탄창은 흩어졌다가 다시 만들어짐 (rlMo: 손·탄창·기울기 · rlPose: 1인칭 자세)
  //   ION = 에너지 재구성(탄창이 데이터처럼 위로 풀려 코어로 → 나선 에너지가 총을 감쌈 → 층층이 다시 찍혀 나옴) · L7 넓은 시안 파동 · 입자가 탄창으로 모임 · 코어 → 회로 순서로 점등
  //   PRISM = 프리즘 재구성(탄창이 크리스털 조각으로 부서져 탄창 우물 둘레를 돎 → 모여 다시 자람 · 손은 앞뒤로 빛을 고르듯) · L7 거대한 프리즘 광륜 · 마지막에 모든 크리스털이 한꺼번에
  //   NIGHTFALL = 그림자 재조립(손이 아래로 찢어 내림 → 붉은 에너지와 어둠이 서로 반대로 감김 → 지직거리며 다시 짜임 → 손바닥으로 쳐 올림) · L7 총 둘레가 어두워짐 · 붉은 파동 · 어둠이 코어로 · 완전 점등
  //  탄 처리는 기본 장전 사건(magIn 등)이 그대로 함 — 연출이 중간에 끊겨도(무기 교체·사망) 탄창 크기는 다음 프레임에 되돌림
  const RLO = { seq: -1, pulse: 0, glow: 1, core: 0 };
  const LOQ = () => typeof SETTINGS !== 'undefined' && SETTINGS.quality === 'low';
  // 지금 이 총이 장전 중이면 진행 비율 0~1, 아니면 -1 (c.rl 이 바뀌거나 사라지면 곧바로 -1)
  const rlF = (X) => { const R = X.rlR; return R && X.rlC && X.rlC.rl === R && R.total > 0 ? clamp(R.t / R.total, 0, 1) : -1; };
  // 장전 흐름의 기준점 [탄창이 빠지기 시작 · 새 탄창이 들어감 · 기울임 끝] (전술 · 빈 탄창 모두)
  const rlKeys = (R) => { const T = (R && R.tl) || {}; return [T.out ? T.out[0] : T.drop ? T.drop[0] : 0.1, T.inn ? T.inn[1] : T.hide ? T.hide[1] : 0.55, T.tilt ? T.tilt[1] : 0.8]; };
  function reload(I, g, c, phase, ev, vm, k, P, m) {
    const X = I.upgX; if (X && c) X.chr = c; if (!X || X.lv < 2) return;
    const S = X.sk, L4 = X.lv >= 4;
    if (phase === 'start') {
      X.rl = { t: 0, ph: 'start', mag: -1, done: -1 }; X.rlC = c || null; X.rlR = c && c.rl || null; X.rlK = rlKeys(X.rlR);
      if (X.kind === 'night') GunSkin.scan(I, L4 ? 0.55 : 0.45, S.acc);
      else if (X.kind === 'ion' && L4) GunSkin.scan(I, 0.5, S.acc);
      else if (X.kind === 'prism') GunSkin.scan(I, 0.6, 0xe8fbff, true);
      else if (XF(X)) GunSkin.scan(I, 0.55, S.acc, true);
      sfx('reload', I, c);
    } else if (phase === 'mag') {
      if (!X.rl) X.rl = { t: 0, ph: 'mag', mag: -1, done: -1 };
      if (X.lv >= 6) { if (ev !== 'magFree' && ev !== 'magOut') { X.rl.mag = X.rl.t; sfx('reload', I, c); } return; }   // 초월부터 탄창 연출은 흐름(rlUpd)에 맞춰
      if (ev === 'magFree' || ev === 'magOut') { X.rl.out = X.rl.t; if (L4) magBurst(I, X, g, vm, k, P, m, true); }
      else { X.rl.mag = X.rl.t; magBurst(I, X, g, vm, k, P, m, false); if (L4) sfx('reload', I, c); }
    } else if (phase === 'done') {
      if (!X.rl) X.rl = { t: 0, mag: -1, done: -1 };
      X.rl.done = X.rl.t; X.fire = L4 ? 1.1 : 0.6; I.flash = Math.max(I.flash || 0, L4 ? 0.9 : 0.5); GunSkin._active.add(I);
      corePt(g, X, _q);
      if (X.lv >= 5) for (let i = 0; i < 18; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.18 + Math.random() * 0.2); em(P, _q, _r.x, _r.y, _r.z, Math.random() < 0.3 ? 0xffffff : pk(S.pal), (0.004 + Math.random() * 0.004) * k, 0.4, { drag: 3, sq: X.kind === 'rose' ? 2 : X.kind !== 'night' && X.kind !== 'tide' }); }
      if (X.lv >= 7 && GunSkin.shown(g)) rlFinal(I, X, g, vm, P, vm ? FK : 3);
    }
  }
  function magReset(g, X) { const mg = g && g.userData.parts && g.userData.parts.mag; if (mg) mg.scale.set(1, 1, 1); X.magSc = 0; }
  function magBurst(I, X, g, vm, k, P, m, out) {
    const mg = g.userData.parts && g.userData.parts.mag; if (!mg) return;
    mg.getWorldPosition(_q); const S = X.sk;
    const n = X.lv >= 5 ? 16 : X.lv >= 4 ? 10 : 6;
    for (let i = 0; i < n; i++) {
      _r.set(Math.random() - 0.5, out ? -Math.random() * 0.4 : Math.random() * 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.15 + Math.random() * 0.3);
      const col = X.kind === 'prism' ? GunSkin.PRISM[i % 6] : X.kind === 'ion' ? (i % 3 ? S.acc : 0xffffff) : (i % 3 ? S.acc : S.acc2);
      em(P, _q, _r.x, _r.y, _r.z, col, (0.004 + Math.random() * 0.004) * k, 0.3 + Math.random() * 0.2, { drag: 3, sq: X.kind === 'rose' ? 2 : X.kind !== 'night' && X.kind !== 'tide', g: X.kind === 'night' ? -0.6 : 0 });
    }
  }

  // ---------- 초월·피날레 손·탄창·기울기 (06_combat.js weaponAnim 결과를 고침 · 1인칭 09_player.js · 3인칭 04_motion.js 같은 길) ----------
  //  손 열쇠 [u, dx, dy, dz] — u = 탄창이 빠지기 시작(0) ~ 새 탄창이 들어감(1) · 탄창 우물(well) 자리에서 얼마나 떨어지나 (총 공간 m)
  //  탄창이 흩어지고 다시 만들어지는 모습이 보이도록 손은 탄창 아래(손바닥을 위로)에 둠 — 마지막에 새 탄창을 밀어 올림
  const RLH = {
    ion: [[0, 0, 0, 0], [0.15, 0.015, -0.1, 0.03], [0.36, 0.01, -0.11, 0.02], [0.55, 0.015, -0.12, 0.035], [0.72, 0.01, -0.11, 0.02], [0.9, 0.005, -0.05, 0.005], [1, 0, 0, 0]],
    prism: [[0, 0, 0, 0], [0.14, 0.02, -0.09, 0.06], [0.4, 0.03, -0.1, 0.02], [0.66, 0.02, -0.1, -0.035], [0.86, 0.01, -0.05, 0], [1, 0, 0, 0]],
    night: [[0, 0, 0, 0], [0.08, 0.02, -0.135, 0.03], [0.2, 0.015, -0.11, 0.025], [0.56, 0.015, -0.1, 0.015], [0.86, 0.01, -0.09, 0.01], [0.94, 0, 0.01, 0], [1, 0, 0, 0]],
  };
  const _ha = new THREE.Vector3(), _hb = new THREE.Vector3();
  function hkey(K, u, out) {
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], v = sm((u - a[0]) / Math.max(1e-4, b[0] - a[0]));
    return out.set(a[1] + (b[1] - a[1]) * v, a[2] + (b[2] - a[2]) * v, a[3] + (b[3] - a[3]) * v);
  }
  // 탄창 크기 (1 = 그대로 · 0 = 사라짐): 흩어지기 → 비어 있음 → 다시 만들어짐 (총마다 다른 결)
  function magK(X, u) {
    if (X.kind === 'ion') {   // 데이터처럼 위에서부터 층층이 지워지고, 층층이 다시 찍힘
      if (u < 0.32) return 1 - Math.floor(sm(u / 0.3) * 7) / 7;
      if (u < 0.55) return 0;
      return u >= 0.96 ? 1 : Math.floor(sm((u - 0.55) / 0.4) * 9) / 9;
    }
    if (X.kind === 'prism') {   // 한 번에 부서짐 → 크리스털처럼 자라며 살짝 넘침
      if (u < 0.13) return 1 - sm(u / 0.12);
      if (u < 0.6) return 0;
      return Math.max(0, backOut(clamp((u - 0.6) / 0.36, 0, 1)));
    }
    if (u < 0.04) return 1;   // 찢겨 사라지고 지직거리며 다시 짜임
    if (u < 0.17) return 1 - sm((u - 0.04) / 0.12);
    if (u < 0.55) return 0;
    const v = sm((u - 0.55) / 0.37); return v >= 1 ? 1 : v * (Math.random() < 0.22 ? 0.55 : 1);
  }
  function rlMo(I, A, meta) {
    const X = I.upgX; if (!X || X.lv < 6) return;
    const f = rlF(X), R = X.rlR; if (f >= 0 && XF(X)) { if (XF(X).rlMo) XF(X).rlMo(I, X, A, meta, f, R, X.rlK); return; }
    if (f < 0 || R.kind !== 'mag' || !R.tl || !X.rlK) return;
    const [p0, p1, p2] = X.rlK, u = (f - p0) / (p1 - p0), K = X.kind;
    // 왼손: 앞손잡이 → 탄창 우물 → (총마다 다른 길로 우물 아래에 머묾) → 앞손잡이
    anchorPos(meta, 'well', _ha);
    if (f < p0) { anchorPos(meta, 'fore', _hb); A.left.copy(_hb).lerp(_ha, sm(f / (p0 * 0.85))); A.li.a = 'fore'; A.li.b = 'well'; A.li.k = sm(f / (p0 * 0.85)); }
    else if (u <= 1) {
      hkey(RLH[K], u, _hb); A.left.copy(_ha).add(_hb);
      if (K === 'ion') { const w = sm((u - 0.3) / 0.1) * (1 - sm((u - 0.7) / 0.1)), a = u * TAU * 2.5; A.left.y += 0.011 * Math.sin(a) * w; A.left.z += 0.011 * Math.cos(a) * w; }   // 손바닥으로 에너지를 굴림
      A.li.a = A.li.b = 'well'; A.li.k = 1;
    } else { anchorPos(meta, 'fore', _hb); const v = sm((f - p1) / Math.max(0.05, p2 + 0.04 - p1)); A.left.copy(_ha).lerp(_hb, v); A.li.a = 'well'; A.li.b = 'fore'; A.li.k = v; }
    // 탄창: 손을 따라가지 않고 제자리에서 흩어졌다 다시 만들어짐
    const s = f < p0 ? 1 : u > 1 ? 1 : magK(X, u);
    A.magOff.set(0, 0, 0); A.magRot = 0; A.magVis = s > 0.02; A.mag2Vis = false;
    const mg = I.g.userData.parts && I.g.userData.parts.mag;
    if (mg) { const z = Math.max(0.001, s); if (K === 'ion') mg.scale.set(1, z, 1); else if (K === 'prism') mg.scale.setScalar(z); else mg.scale.set(1 + (s < 1 && s > 0 ? rnd(-0.08, 0.08) : 0), z, 1); X.magSc = 1; }
    // 총 기울기 (3인칭도 같이): ION 왼쪽 옆면으로 굴림 · PRISM 천천히 기울었다 돌아옴 · NIGHTFALL 반대로 눕히고 총구를 숙였다 쳐 올림
    const b = win(f, 0.02, p0, p1 + 0.04, p2);
    if (K === 'ion') { A.tiltZ = (0.22 + 0.1 * sm((u - 0.3) / 0.3) * (1 - sm((u - 0.8) / 0.2))) * b; A.tiltX = 0.06 * b; }
    else if (K === 'prism') { A.tiltZ = (0.22 + 0.14 * Math.sin(Math.PI * clamp(u, 0, 1))) * b; A.tiltX = -0.04 * b; }
    else { const j = u - 0.94, jolt = j > 0 && j < 0.4 ? Math.exp(-j * 14) * Math.sin(j * 40) : 0; A.tiltZ = (-0.26 + 0.12 * jolt) * b; A.tiltX = (0.2 - 0.1 * sm((u - 0.9) / 0.08)) * b; }
    if (ANIM_VM) { A.tiltZ = 0; A.tiltX = 0; A.rw = 0; }   // 1인칭은 기본 장전 기울임을 빼고 rlPose 의 전용 자세 하나로 (둘을 겹치면 총구가 하늘을 보고 개머리가 카메라로 옴)
    else A.rw = Math.max(A.rw, b);
  }
  // 1인칭 자세 (GunUpg.vm 에서 · 기본 장전 기울임 대신 · 처음·끝 0 이라 튀지 않음 · 정조준이면 접음)
  //  살펴보기와 같은 옆모습 규칙: 제 깊이에서 먼저 총구를 오른쪽으로 돌려(−ry) 왼쪽 옆면(탄창 우물)을 보이고, 옆모습일 때만 앞으로 밀며, 돌아올 땐 먼저 당긴 뒤 돌림
  //  열쇠 [φ, rx, ry, rz, px, py, pz] — φ: −1 장전 시작 · 0 탄창이 흩어지기 시작 · 1 새 탄창이 들어감 · 2 끝 (rz − 는 아랫면이 카메라 쪽)
  const RLP = {
    ion: [[-1, 0, 0, 0, 0, 0, 0], [-0.55, 0.02, -0.3, -0.08, 0.02, -0.03, 0.03], [0, 0.04, -0.62, -0.25, 0.08, 0.03, 0.22], [0.45, -0.04, -0.7, -0.18, 0.09, 0.05, 0.25], [0.8, 0.02, -0.64, -0.3, 0.08, 0.035, 0.23], [1.15, 0.03, -0.55, -0.15, 0.06, 0.02, 0.18], [1.55, 0.02, -0.28, -0.05, 0.02, -0.03, 0.04], [2, 0, 0, 0, 0, 0, 0]],
    prism: [[-1, 0, 0, 0, 0, 0, 0], [-0.55, 0.02, -0.28, 0, 0.02, -0.03, 0.03], [0, 0.05, -0.55, -0.15, 0.1, 0.05, 0.28], [0.5, 0, -0.5, 0.2, 0.1, 0.07, 0.3], [0.85, 0.04, -0.56, -0.2, 0.1, 0.05, 0.29], [1.2, 0.03, -0.5, -0.1, 0.08, 0.04, 0.24], [1.55, 0.02, -0.26, 0, 0.02, -0.03, 0.04], [2, 0, 0, 0, 0, 0, 0]],
    night: [[-1, 0, 0, 0, 0, 0, 0], [-0.6, 0.04, -0.3, -0.15, 0.02, -0.04, 0.02], [-0.1, 0.12, -0.66, -0.45, 0.08, 0, 0.22], [0.15, 0.2, -0.7, -0.55, 0.08, -0.02, 0.24], [0.6, 0.14, -0.66, -0.45, 0.08, 0.01, 0.24], [0.92, 0.06, -0.62, -0.35, 0.08, 0.03, 0.24], [1, -0.02, -0.6, -0.3, 0.08, 0.045, 0.24], [1.3, 0.02, -0.5, -0.2, 0.06, 0.03, 0.2], [1.6, 0.02, -0.26, -0.05, 0.02, -0.035, 0.04], [2, 0, 0, 0, 0, 0, 0]],
  };
  const _rp = [0, 0, 0, 0, 0, 0];
  function rlPose(I, X, g, tilt) {
    const f = rlF(X); if (f >= 0 && XF(X)) { if (XF(X).rlPose) XF(X).rlPose(I, X, g, tilt, f, X.rlR, X.rlK); return; }
    if (f < 0 || !X.rlK || X.rlR.kind !== 'mag') return;
    const [p0, p1, p2] = X.rlK, u = (f - p0) / (p1 - p0), L7 = X.lv >= 7;
    const ph = f < p0 ? -1 + f / p0 : u <= 1 ? u : Math.min(2, 1 + (f - p1) / Math.max(0.05, p2 + 0.04 - p1));
    const p = poseAt(RLP[X.kind], ph, _rp), e = 1 - (typeof Cam !== 'undefined' ? Cam.ads : 0), w = clamp(u, 0, 1), inU = ph > 0 && ph < 1;
    if (X.kind === 'ion') { if (L7 && inU) { const h = Math.sin(Math.PI * w); p[0] -= 0.05 * h; p[1] -= 0.1 * h; p[4] += 0.015 * h; } const j = u - 0.94; if (j > 0 && j < 0.3) p[2] += 0.05 * Math.exp(-j * 16) * Math.sin(j * 55); }   // 피날레: 에너지가 감쌀 때 더 들어 보여 줌 · 다시 찍혀 맞물릴 때 떨림
    else if (X.kind === 'prism') { if (L7 && inU) p[1] += 0.08 * Math.sin(TAU * w); }   // 피날레: 광륜 앞에서 천천히 한 번 흔듦
    else { if (L7 && ph > 0 && ph < 0.8) p[0] += 0.06 * Math.sin(Math.PI * ph / 0.8); const j = u - 0.94; if (j > 0 && j < 0.4) { const k = Math.exp(-j * 12) * Math.sin(j * 42); p[2] += 0.07 * k; p[4] += 0.012 * k; } }   // 피날레: 더 깊이 숙임 · 쳐 올릴 때 튕김
    turnAbout(I, g, tilt, p[0] * e, p[1] * e, p[2] * e, p[3] * e, p[4] * e, p[5] * e);
  }
  // 총 가운데(보어 높이 · z 가운데)를 축으로 손 묶음을 돌림 (살펴보기와 같은 보정)
  function turnAbout(I, g, tilt, rx, ry, rz, px, py, pz) {
    const m = g.userData.meta || {}; _c0.set(0, m.boreY || 0, ((I.z0 || -0.3) + (I.z1 || 0.4)) / 2).applyQuaternion(g.quaternion).add(g.position);
    _qa.setFromEuler(_ea.set(tilt.rotation.x, tilt.rotation.y, tilt.rotation.z)); _c1.copy(_c0).applyQuaternion(_qa);
    tilt.rotation.x += rx; tilt.rotation.y += ry; tilt.rotation.z += rz;
    _qb.setFromEuler(_ea.set(tilt.rotation.x, tilt.rotation.y, tilt.rotation.z)); _c0.applyQuaternion(_qb);
    tilt.position.x += _c1.x - _c0.x + px; tilt.position.y += _c1.y - _c0.y + py; tilt.position.z += _c1.z - _c0.z + pz;
  }

  // ---------- 장전 중 매 프레임: 빛 순서 · 코어 · 입자 ----------
  function rlUpd(I, X, g, dt, vm, sc) {
    const R = X.rl; R.t += dt; const out = RLO; out.seq = -1; out.pulse = 0; out.glow = 1; out.core = 0;
    const f = rlF(X);
    if (XF(X)) { if (f >= 0) XF(X).rl(I, X, g, dt, vm, sc, f, R, out); }
    else if (X.lv < 4) {
      // ION·NIGHTFALL: 탄창이 빠지면 빛이 잦아들고 새 탄창에 셀이 차례로 · PRISM: 탄창을 갈 때 크리스털 굴절
      if (X.kind === 'ion') { if (R.out !== undefined && R.mag < 0) out.glow = 0.35; if (R.mag >= 0) { const v = (R.t - R.mag) / 0.45; if (v < 1.2) out.seq = v; } }
      else if (X.kind === 'prism') { if (R.mag >= 0) { const v = (R.t - R.mag) / 0.6; X.cseq = v < 1.2 ? v : -1; } }
      else { if (R.out !== undefined && R.mag < 0) out.glow = 0.25; if (R.mag >= 0) { const v = (R.t - R.mag) / 0.5; if (v < 1.1) out.seq = Math.floor(v * 6) / 6; } }
    } else if (f >= 0) rlFx(I, X, g, dt, vm, sc, f, R, out);
    if (R.done >= 0) {
      const d = R.t - R.done, v = d / 0.3; out.pulse = Math.max(out.pulse, Math.max(0, 1 - v) * 0.8);
      if (X.lv >= 7) {   // 피날레 마무리: ION 코어 → 회로 순서 · PRISM 모든 크리스털 한꺼번에 · NIGHTFALL 코어와 무늬 완전 점등
        if (X.kind === 'ion') { out.core = Math.max(0, 1.4 - d * 2.5); out.seq = d < 0.5 ? clamp((d - 0.08) / 0.4, 0, 1) * 1.15 : -1; }
        else if (X.kind === 'prism') { out.pulse = Math.max(out.pulse, Math.max(0, 1.6 - d * 3)); X.cseq = -1; out.core = Math.max(0, 1 - d * 2); }
        else if (XF(X)) { out.seq = d < 0.55 ? sm(d / 0.45) * 1.15 : -1; out.pulse = Math.max(out.pulse, Math.max(0, 1.3 - d * 2.4)); out.core = Math.max(0, 1.2 - d * 2); }
        else { out.seq = d < 0.6 ? 1.15 : -1; out.pulse = Math.max(out.pulse, Math.max(0, 1.4 - d * 2.4)); out.core = Math.max(0, 1.2 - d * 2); }
      }
      if (d > (X.lv >= 7 ? 0.65 : 0.3)) { X.rl = null; X.cseq = -1; }
    }
    if (X.rl && R.t > 8) { X.rl = null; X.cseq = -1; }
    return out;
  }
  // 한 프레임에 낼 입자 수 (초당 rate · 저사양 절반 · 3인칭은 덜)
  function cnt(rate, dt, vm) { const x = rate * dt * (LOQ() ? 0.5 : 1) * (vm ? 1 : 0.6); return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); }
  const once = (R, key, cond) => { if (!cond || R[key]) return false; R[key] = 1; return true; };
  function magPt(g, out, dy) { const mg = g.userData.parts && g.userData.parts.mag, mp = g.userData.meta.magPos || [0, -0.02, 0.1]; out.set(mp[0], mp[1] - (dy || 0), mp[2]); return g.localToWorld(out); }
  function rlFx(I, X, g, dt, vm, sc, f, R, out) {
    const L5 = X.lv >= 5, L6 = X.lv >= 6, L7 = X.lv >= 7, S = X.sk, K = X.kind;
    const [p0, p1] = X.rlK || [0.1, 0.55], u = (f - p0) / (p1 - p0), t = R.t;
    // 빛 (셰이더) — 입자를 못 내는 거리에서도
    if (K === 'ion') {
      out.seq = t < 0.52 ? t / 0.45 * 1.15 : -1; out.core = 0.15 + 0.6 * sm(f);   // 회로가 켜지고 코어가 점점 밝아짐
      if (L6) { if (u > 0 && u < 0.4) out.glow = 1 - 0.5 * Math.sin(Math.PI * u / 0.4); if (u > 0.55 && u < 1) out.seq = (u - 0.55) / 0.4; if (u > 0.92) out.core += 0.6; }
    } else if (K === 'prism') {
      X.cseq = t < 0.7 ? t / 0.6 : -1;   // 크리스털이 차례로
      if (L5) { out.seq = (t * 1.4) % 1.3; out.pulse = 0.25 * (0.5 + 0.5 * Math.sin(t * 9)); }   // 표면을 흐르는 빛 + 반사 반짝임
      if (L6 && u > 0.6 && u < 1) X.cseq = (u - 0.6) / 0.4;
      if (L7 && u > 0.4 && u < 0.85) out.core = 1.3 * Math.sin(Math.PI * (u - 0.4) / 0.45);
    } else {
      out.core = 0.35 + 0.55 * Math.max(0, 1 - t * 1.5); out.seq = t < 0.7 ? Math.floor(t / 0.6 * 7) / 7 : -1;   // 붉은 코어 점등 + 회로가 마디마다
      if (L5) out.core += Math.sin(t * 14) > 0.3 ? 0.5 : 0;   // 코어 점멸
      if (L6) { if (u > 0.04 && u < 0.6) out.glow = 0.45; if (u > 0.55 && u < 0.95) out.seq = Math.floor((u - 0.55) / 0.4 * 6) / 6 + (Math.random() < 0.15 ? -0.15 : 0); }
    }
    if (!sc || !GunSkin.shown(g) || !finNear(g, vm) || (X.ads > 0.5)) return;
    const P = GunSkin.fx.pool(sc), k = vm ? 1 : 2.2, V = vm ? 1 : 2, kf = L7 ? (vm ? FK : 3) : k;
    // L4~5 입자 (초월부터는 아래 전용 연출이 대신)
    if (!L6) {
      if (K === 'ion' && L5) {
        for (let i = cnt(18, dt, vm); i > 0; i--) { bodyPt(g, X, _p); em(P, _p, rnd(-0.01, 0.01), 0.03 + Math.random() * 0.04, rnd(-0.01, 0.01), Math.random() < 0.35 ? 0xffffff : S.acc, (0.003 + Math.random() * 0.002) * k, 0.5, { sq: 1 }); }
        const mg = g.userData.parts && g.userData.parts.mag;
        if (mg && mg.visible) for (let i = cnt(26, dt, vm); i > 0; i--) { mg.getWorldPosition(_q); const a = Math.random() * TAU, r = 0.028 * V; _p.set(Math.cos(a) * r, rnd(-0.08, 0.01) * V, Math.sin(a) * r).add(_q); em(P, _p, -Math.sin(a) * 0.2 * V, 0.02, Math.cos(a) * 0.2 * V, Math.random() < 0.4 ? 0xffffff : S.acc, 0.0028 * k, 0.22, { sq: 1, drag: 2 }); }
      } else if (K === 'prism') {
        for (let i = cnt(L5 ? 14 : 8, dt, vm); i > 0; i--) { bodyPt(g, X, _p, rnd(-0.35, 0.4)); _p.x += rnd(-0.04, 0.04) * V; _p.y += rnd(0, 0.05) * V; em(P, _p, 0, 0.01, 0, Math.random() < 0.3 ? 0xffffff : prc(), (0.004 + Math.random() * 0.003) * k, 0.45, { grow: -0.5, sq: 1 }); }
      } else if (K === 'night' && L5) {
        for (let i = cnt(14, dt, vm); i > 0; i--) { bodyPt(g, X, _p); em(P, _p, rnd(-0.02, 0.02), 0.03 + Math.random() * 0.03, rnd(-0.02, 0.02), Math.random() < 0.5 ? 0x1a0626 : 0x3a0c4a, (0.012 + Math.random() * 0.008) * k, 0.7, { grow: 1.2, so: 0.55, a: 0.55 }); }
      }
      return;
    }
    if (u < 0 || u > 1.05) return;
    if (K === 'ion') {
      // 풀림: 탄창에서 데이터 조각이 코어로 흘러 올라감
      if (u < 0.36) { corePt(g, X, _d); for (let i = cnt(60, dt, vm); i > 0; i--) { magPt(g, _p, rnd(0, 0.12)); _r.copy(_d).sub(_p).multiplyScalar(1 / 0.28); em(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.35 ? 0xffffff : pk(S.pal), (0.0035 + Math.random() * 0.002) * k, 0.28, { sq: 1 }); } }
      // 나선 에너지가 총을 감쌈 (총열에 수직인 고리가 앞뒤로 흐름)
      if (u > 0.22 && u < 0.82) {
        _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 1, 0).transformDirection(g.matrixWorld);
        for (let i = cnt(L7 ? 90 : 70, dt, vm); i > 0; i--) { const z = -0.3 + ((X.t * 0.9 + Math.random() * 0.12) % 1) * 0.8, a = X.t * 9 + z * 18 + (Math.random() < 0.5 ? Math.PI : 0), ca = Math.cos(a), sa = Math.sin(a), rr = (0.05 + 0.01 * Math.sin(z * 9)) * V; midPt(g, z, _p); _p.addScaledVector(_r, ca * rr).addScaledVector(_d, sa * rr); em(P, _p, (-_r.x * sa + _d.x * ca) * 0.25 * V, (-_r.y * sa + _d.y * ca) * 0.25 * V, (-_r.z * sa + _d.z * ca) * 0.25 * V, Math.random() < 0.3 ? 0xffffff : S.acc, (0.0032 + Math.random() * 0.0018) * kf, 0.16, { sq: 1, drag: 1 }); }
      }
      // 다시 찍힘: 둘레에서 탄창으로 모여듦
      if (u > 0.5 && u < 0.97) for (let i = cnt(L7 ? 110 : 60, dt, vm); i > 0; i--) { magPt(g, _q, rnd(0, 0.12)); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const Rr = (L7 ? 0.22 : 0.09) * V, life = L7 ? 0.22 : 0.15; _p.copy(_q).addScaledVector(_r, Rr); em(P, _p, -_r.x * Rr / life, -_r.y * Rr / life, -_r.z * Rr / life, Math.random() < 0.4 ? 0xffffff : S.acc, (0.0035 + Math.random() * 0.002) * kf, life, { sq: 1 }); }
      if (once(R, 'w1', L7 && u > 0.3)) { midPt(g, 0.05, _p); finRing(P, _p, g, 36, 1.1 * V, (i) => i % 3 ? S.acc : 0xffffff, 0.006 * kf, 0.45, { sq: 1, drag: 2 }); sfx('inspect', I, X.rlC); }
      if (once(R, 'w2', L7 && u > 0.42)) { midPt(g, 0.28, _p); finRing(P, _p, g, 28, 0.9 * V, 0x9fd8ff, 0.005 * kf, 0.4, { sq: 1, drag: 2 }); }
      if (once(R, 'c1', L6 && u > 0.92)) { corePt(g, X, _p); em(P, _p, 0, 0, 0, 0xffffff, (L7 ? 0.05 : 0.03) * kf * (vm ? 0.6 : 1), 0.14, { grow: 1 }); if (L7) { const c = BEY.ion.crown; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; _q.set(c[0], c[1] + Math.cos(a) * c[3], c[2] + Math.sin(a) * c[3]); g.localToWorld(_q); _d.set(0, Math.cos(a), Math.sin(a)).transformDirection(g.matrixWorld).multiplyScalar(0.22 * V); em(P, _q, _d.x, _d.y, _d.z, i % 2 ? 0xffffff : S.acc, 0.004 * kf, 0.3, { sq: 1, drag: 3 }); } } }
    } else if (K === 'prism') {
      // 부서짐: 탄창이 무지개 크리스털 조각으로
      if (once(R, 'b1', u > 0.01)) { magPt(g, _q, 0.06); for (let i = 0; i < (L7 ? 30 : 22); i++) { _r.set(Math.random() - 0.5, Math.random() - 0.6, Math.random() - 0.5).normalize().multiplyScalar(rnd(0.15, 0.4) * V); em(P, _q, _r.x, _r.y, _r.z, i % 4 ? GunSkin.PRISM[i % 6] : 0xffffff, (0.005 + Math.random() * 0.004) * kf, 0.4, { sq: 1, drag: 3 }); } }
      // 조각이 탄창 우물 둘레를 돎 (여섯 자리 · 빛을 굴절하듯 자리마다 다른 색)
      if (u > 0.08 && u < 0.78) {
        magPt(g, _q, 0.05); _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 0, 1).transformDirection(g.matrixWorld);
        const rr = (0.07 + 0.015 * Math.sin(X.t * 3)) * V;
        for (let i = cnt(L7 ? 100 : 80, dt, vm); i > 0; i--) { const s = Math.floor(Math.random() * 6), a = X.t * 3.2 + s / 6 * TAU + rnd(-0.05, 0.05), ca = Math.cos(a), sa = Math.sin(a); _p.copy(_q).addScaledVector(_r, ca * rr).addScaledVector(_d, sa * rr); _p.y += Math.sin(a * 2 + X.t) * 0.012 * V; em(P, _p, (-_r.x * sa + _d.x * ca) * 0.22 * V, (-_r.y * sa + _d.y * ca) * 0.22 * V, (-_r.z * sa + _d.z * ca) * 0.22 * V, Math.random() < 0.2 ? 0xffffff : GunSkin.PRISM[s], (0.0045 + Math.random() * 0.002) * kf, 0.14, { sq: 1 }); }
      }
      // 모여 다시 자람
      if (u > 0.58 && u < 0.96) for (let i = cnt(L7 ? 110 : 70, dt, vm); i > 0; i--) { magPt(g, _q, rnd(0, 0.1)); _r.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize(); const Rr = (L7 ? 0.2 : 0.1) * V, life = 0.2; _p.copy(_q).addScaledVector(_r, Rr); em(P, _p, -_r.x * Rr / life, -_r.y * Rr / life, -_r.z * Rr / life, Math.random() < 0.3 ? 0xffffff : prc(), (0.004 + Math.random() * 0.002) * kf, life, { sq: 1 }); }
      // 피날레: 거대한 프리즘 광륜 두 겹
      if (once(R, 'h1', L7 && u > 0.45)) { midPt(g, 0.05, _p); finRing(P, _p, g, 42, 1.0 * V, (i) => i % 7 === 6 ? 0xffffff : GunSkin.PRISM[i % 6], 0.0065 * kf, 0.55, { sq: 1, drag: 2.2 }); loc(g, BEY.prism.orb, _q); em(P, _q, 0, 0, 0, 0xffffff, 0.05 * kf * (vm ? 0.6 : 1), 0.18, { grow: 1.2 }); sfx('inspect', I, X.rlC); }
      if (once(R, 'h2', L7 && u > 0.55)) { midPt(g, 0.15, _p); finRing(P, _p, g, 30, 0.75 * V, (i) => GunSkin.PRISM[(i + 3) % 6], 0.005 * kf, 0.5, { sq: 1, drag: 2.2 }); }
    } else {
      // 찢어 내림: 탄창이 붉은 불씨와 보랏빛 연기로
      if (once(R, 'b1', u > 0.05)) { magPt(g, _q, 0.06); for (let i = 0; i < 16; i++) { _r.set(Math.random() - 0.5, -Math.random(), Math.random() - 0.5).normalize().multiplyScalar(rnd(0.2, 0.5) * V); em(P, _q, _r.x, _r.y, _r.z, i % 3 ? S.acc : 0xff8a5a, (0.004 + Math.random() * 0.003) * kf, 0.35, { drag: 3, g: -0.8 * V }); } for (let i = 0; i < 5; i++) em(P, _q, rnd(-0.04, 0.04) * V, rnd(-0.06, 0.02) * V, rnd(-0.04, 0.04) * V, i % 2 ? 0x8a2cff : 0x2a0838, (0.02 + Math.random() * 0.01) * kf, 0.7, { grow: 1.4, so: 0.6, a: 0.6 }); }
      // 붉은 에너지(빛)와 어둠(덮어 그림)이 탄창 우물 둘레를 서로 반대로 감음
      if (u > 0.12 && u < 0.8) {
        magPt(g, _q, 0.05); _r.set(1, 0, 0).transformDirection(g.matrixWorld); _d.set(0, 0, 1).transformDirection(g.matrixWorld);
        for (let i = cnt(L7 ? 70 : 55, dt, vm); i > 0; i--) { const red = Math.random() < 0.55, a = (red ? 1 : -1) * X.t * 5 + Math.random() * TAU, ca = Math.cos(a), sa = Math.sin(a), rr = (red ? 0.05 : 0.075) * V, sp = (red ? 0.3 : -0.2) * V; _p.copy(_q).addScaledVector(_r, ca * rr).addScaledVector(_d, sa * rr); _p.y += rnd(-0.05, 0.03) * V;
          if (red) em(P, _p, (-_r.x * sa + _d.x * ca) * sp, 0.03, (-_r.z * sa + _d.z * ca) * sp, Math.random() < 0.75 ? S.acc : 0xff8a5a, (0.0035 + Math.random() * 0.002) * kf, 0.2, { drag: 1 });
          else em(P, _p, (-_r.x * sa + _d.x * ca) * sp, 0.02, (-_r.z * sa + _d.z * ca) * sp, Math.random() < 0.5 ? 0x14041c : 0x3a0c4a, (0.012 + Math.random() * 0.008) * kf, 0.45, { grow: 0.8, so: 0.7, a: 0.6 }); }
      }
      // 피날레: 총 둘레가 어두워짐 (덮어 그리는 짙은 연기) · 붉은 파동이 총 전체를 감쌈 · 어둠이 붉은 코어로 모임
      if (L7 && u < 0.62) { const dk = Math.sin(Math.PI * clamp(u / 0.62, 0, 1)); for (let i = cnt(70, dt, vm); i > 0; i--) { bodyPt(g, X, _p, rnd(-0.3, 0.4)); _p.x += rnd(-0.06, 0.06) * V; _p.y += rnd(-0.07, 0.05) * V; em(P, _p, rnd(-0.015, 0.015), 0.005, rnd(-0.015, 0.015), Math.random() < 0.6 ? 0x030005 : 0x0e0214, (0.05 + Math.random() * 0.03) * k, 0.5, { grow: 0.4, so: 0.95, a: 0.1 + 0.55 * dk }); } }
      if (once(R, 'w1', L7 && u > 0.36)) { for (const z of [-0.18, 0.04, 0.26]) { midPt(g, z, _p); finRing(P, _p, g, 20, 0.6 * V, (i) => i % 4 ? S.acc : 0xff8a5a, 0.0055 * kf, 0.3, { drag: 4 }); } sfx('inspect', I, X.rlC); }
      if (L7 && u > 0.4 && u < 0.92) { corePt(g, X, _q); for (let i = cnt(80, dt, vm); i > 0; i--) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const Rr = 0.2 * V, life = 0.24; _p.copy(_q).addScaledVector(_r, Rr); const dark = Math.random() < 0.5; em(P, _p, -_r.x * Rr / life, -_r.y * Rr / life, -_r.z * Rr / life, dark ? 0x14041c : S.acc, (dark ? 0.009 : 0.0035) * kf, life, dark ? { so: 0.8, a: 0.7 } : {}); } }
      // 다시 짜임: 붉은 불꽃이 지직거리며 탄창 자리로
      if (u > 0.55 && u < 0.93) for (let i = cnt(40, dt, vm); i > 0; i--) { magPt(g, _p, rnd(0, 0.12)); _p.x += rnd(-0.015, 0.015) * V; em(P, _p, rnd(-0.05, 0.05) * V, rnd(-0.02, 0.05) * V, rnd(-0.05, 0.05) * V, Math.random() < 0.8 ? S.acc : 0xffffff, (0.003 + Math.random() * 0.002) * kf, 0.12, { drag: 4 }); }
      if (once(R, 's1', u > 0.94)) { midPt(g, 0, _p); finRing(P, _p, g, 14, 0.5 * V, S.acc, 0.005 * kf, 0.2, { drag: 6 }); X.fire = Math.max(X.fire, 1); }
    }
  }
  // 피날레 마무리 한 번 (장전이 끝나는 순간)
  function rlFinal(I, X, g, vm, P, kf) {
    const sc = GunSkin.sceneOf(g); if (!sc || !finNear(g, vm)) return;
    const S = X.sk, V = vm ? 1 : 2;
    if (XF(X)) { if (XF(X).rlFinal) XF(X).rlFinal(I, X, g, vm, P, kf, V); return; }
    if (X.kind === 'ion') { midPt(g, 0.12, _p); finRing(P, _p, g, 24, 0.5 * V, (i) => i % 2 ? 0xffffff : S.acc, 0.0045 * kf, 0.3, { sq: 1, drag: 3 }); }
    else if (X.kind === 'prism') { for (const t of BEY.prism.tips) { loc(g, t, _q); em(P, _q, 0, 0, 0, 0xffffff, 0.018 * kf * (vm ? 0.6 : 1), 0.2, { grow: 0.8 }); } for (let i = 0; i < 16; i++) { bodyPt(g, X, _q, rnd(-0.35, 0.4)); em(P, _q, rnd(-0.05, 0.05) * V, rnd(0.02, 0.1) * V, rnd(-0.05, 0.05) * V, i % 3 ? GunSkin.PRISM[i % 6] : 0xffffff, 0.0045 * kf, 0.5, { sq: 1, drag: 3 }); } }
    else { corePt(g, X, _p); em(P, _p, 0, 0, 0, S.acc, 0.04 * kf * (vm ? 0.6 : 1), 0.16, { grow: 1 }); for (let i = 0; i < 4; i++) em(P, _p, rnd(-0.04, 0.04) * V, rnd(0.02, 0.06) * V, rnd(-0.04, 0.04) * V, i % 2 ? 0x8a2cff : 0x4a1080, (0.016 + Math.random() * 0.008) * kf, 0.6, { grow: 1.5, so: 0.4, a: 0.5 }); }
  }

  // ---------- 살펴보기 (2.3초) ----------
  //  ION: 회로가 코어에서 바깥으로 활성 → 과부하부터 총열덮개 패널이 열리고 코어 회전자 가속 → 완성은 코어 완전 활성(흰 섬광 + 이온 고리)
  //  PRISM: 프리즘에 빛이 개머리→총구로 두 번 흐름 → 과부하부터 크리스털 베일 가속·반짝임 → 완성은 무지개 굴절
  //  NIGHTFALL: 외장과 코어가 차례로 점등 → 과부하부터 오른쪽 살 패널이 열림 → 완성은 붉은 에너지가 안정적으로 흐르고 보랏빛 잔재
  function inspStart(I, s, g, vm) {
    const X = I.upgX; if (!X) return; s.upg = 1;
    X.insp = { out: { seq: -1, glow: 1, pulse: 0, core: 0, spin: 1, flap: 0 }, st: -1, done: {} };
    if (X.lv >= 2) GunSkin.scan(I, s.dur * 0.8, X.kind === 'prism' ? 0xeefcff : X.sk.acc, true), s.scan = true;
  }
  function insp(I, s, g, u, dt, vm, k, P, m) {
    const X = I.upgX; if (!X || !X.insp) return;
    const o = X.insp.out, S = X.sk, L4 = X.lv >= 4, L5 = X.lv >= 5, D = X.insp.done, env = sm(u / 0.1) * sm((1 - u) / 0.1);
    o.seq = -1; o.pulse = 0; o.core = 0;
    if (XF(X)) { XF(X).insp(I, X, s, g, u, dt, vm, k, P, m, o, env, D); return; }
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
  function holster(I) {
    const X = I.upgX; if (!X) return; X.insp = null; X.rl = null; X.drawS = null; X.growK = 1; X.holS = null; if (X.magSc) magReset(I.g, X);
    if (X.lv >= 7) { const g = I.g, sc = GunSkin.sceneOf(g); if (sc && GunSkin.shown(g)) { const vm = GunSkin.isVM(sc); if (finNear(g, vm)) { finOut(I, X, g, vm, GunSkin.fx.pool(sc), vm ? FK : 3); X.holS = { t: 0 }; } } }   // 피날레: 넣기 연출
  }

  // ---------- 1인칭 살펴보기 자세 (과부하부터 총마다 전용 · 그 아래는 기본 자세) ----------
  //  v28.6 다시 만듦: 예전엔 손 묶음(tilt)의 원점을 축으로 크게 돌려 개머리가 화면 절반을 덮었고, PRISM 은 끝날 때 한 바퀴를 거꾸로 되감았다
  //  지금: 자세 열쇠(시간 · 회전 · 위치)를 부드럽게 이어(캐트멀-롬) 총의 가운데를 축으로 돌림 · 열쇠는 처음과 끝이 0 이라 세기(insE)를 곱하지 않는다
  //  규칙 (헤드리스로 여러 번 맞춤): 총구가 앞을 보는 동안 총을 앞으로 밀면 개머리 끝이 카메라 바로 앞 큰 덩어리로 보인다
  //   → 제 깊이에서 먼저 옆으로 돌리고(총구 오른쪽 · 개머리는 화면 왼쪽 밖) 옆모습일 때만 앞으로 밀며, 돌아올 땐 먼저 당긴 뒤 돌림 · 지나가는 열쇠는 살짝 아래로
  //   총구 왼쪽(+ry)·총구 들기(−rx 크게)는 개머리 끝이 카메라를 향해 쓰지 않음 · 굴림(rz)은 옆모습에서만
  //  ION = 옆모습 → 코어가 켜질 때 총구를 살짝 들며 윗면으로 굴림 · PRISM = 옆모습에서 크리스털이 빛을 받도록 총열 축으로 크게 흔듦 · NIGHTFALL = 옆판이 열릴 때마다 튕긴 뒤 반대로 굴림
  //  [t초, rx, ry, rz, px, py, pz] — rx: 총구 위(−)/아래(+) · ry: 총구 왼쪽(+) · rz: 총열 축 굴림 · px: 화면 가운데 쪽(+) · py: 위 · pz: 앞
  const POSE = {
    ion: [[0, 0, 0, 0, 0, 0, 0], [0.18, 0.02, -0.32, -0.1, 0.01, -0.035, 0.03], [0.45, 0.05, -0.72, -0.35, 0.09, 0.04, 0.28], [1.0, 0.03, -0.64, -0.3, 0.09, 0.05, 0.3], [1.35, -0.12, -0.7, 0.45, 0.09, 0.045, 0.28], [1.7, -0.04, -0.66, 0.3, 0.08, 0.04, 0.26], [1.98, 0.02, -0.34, 0.05, 0.01, -0.035, 0.03], [2.4, 0, 0, 0, 0, 0, 0]],
    prism: [[0, 0, 0, 0, 0, 0, 0], [0.18, 0.02, -0.3, 0, 0.01, -0.035, 0.03], [0.45, 0.05, -0.6, 0, 0.1, 0.05, 0.3], [1.1, -0.06, -0.5, 0, 0.1, 0.06, 0.32], [1.7, 0.04, -0.58, 0, 0.1, 0.045, 0.3], [2.0, 0.02, -0.32, 0, 0.01, -0.035, 0.03], [2.4, 0, 0, 0, 0, 0, 0]],
    night: [[0, 0, 0, 0, 0, 0, 0], [0.12, 0.02, -0.32, -0.12, 0.01, -0.035, 0.03], [0.3, 0.06, -0.74, -0.52, 0.08, 0.04, 0.28], [0.4, 0.04, -0.62, -0.42, 0.08, 0.045, 0.29], [1.12, 0.06, -0.66, -0.46, 0.08, 0.045, 0.29], [1.4, 0, -0.7, 0.35, 0.08, 0.05, 0.28], [1.7, 0.02, -0.66, 0.2, 0.07, 0.04, 0.26], [1.98, 0.02, -0.3, 0.02, 0.01, -0.035, 0.03], [2.4, 0, 0, 0, 0, 0, 0]],
  };
  const _pv = [0, 0, 0, 0, 0, 0], _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _ea = new THREE.Euler(), _c0 = new THREE.Vector3(), _c1 = new THREE.Vector3();
  function poseAt(K, t, out) {
    let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(K.length - 1, i + 2)], u = clamp((t - b[0]) / Math.max(1e-4, c[0] - b[0]), 0, 1), u2 = u * u, u3 = u2 * u;
    for (let k = 0; k < 6; k++) { const p0 = a[k + 1], p1 = b[k + 1], p2 = c[k + 1], p3 = d[k + 1]; out[k] = 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3); }
    return out;
  }
  function vm(I, g, tilt, A, insU, insE) {
    const X = I.upgX; if (!X) return;
    if (X.lv >= 6 && X.rl) rlPose(I, X, g, tilt);   // 초월·피날레 장전 자세
    if (X.lv < 4 || insE <= 0) return;
    // 기본 살펴보기 기울이기를 되돌림 (09_player.js 와 같은 식)
    const insB = sm((insU - 0.42) / 0.18);
    tilt.rotation.x -= lerp(0.32, -0.1, insB) * insE; tilt.rotation.y -= lerp(0.3, -0.55, insB) * insE; tilt.rotation.z -= lerp(-0.42, 0.55, insB) * insE;
    const t = insU * 2.4, xf = XF(X), p = poseAt((xf && xf.pose) || POSE[X.kind], t, _pv);
    if (xf && xf.poseX) xf.poseX(X, t, p);
    let rz = p[2];
    if (X.kind === 'prism') rz += 0.9 * Math.sin(TAU * sm((t - 0.45) / 1.3));   // 크리스털이 빛을 받도록 총열 축으로 크게 흔듦 (0.45~1.75초 · 한 바퀴를 돌리면 팔이 꼬여 보였음)
    if (X.kind === 'night') for (const k of [0.75, 0.95, 1.15]) { const d = t - k; if (d > 0 && d < 0.25) { const j = Math.exp(-d * 18) * Math.sin(d * 60); rz += 0.05 * j; p[4] += 0.003 * j; } }   // 외장이 열릴 때마다 짧게 튕김
    if (X.kind === 'ion' && X.lv >= 5) { const j = t - 1.32; if (j > 0 && j < 0.3) p[4] += 0.004 * Math.sin(j * 50) * Math.exp(-j * 10); }   // 코어 완전 활성 때 살짝 떨림
    // 총 가운데(손 묶음 공간)를 축으로: 돌리기 전·후 가운데 점이 같은 곳에 있도록 위치를 보정
    const m = g.userData.meta || {}; _c0.set(0, m.boreY || 0, ((I.z0 || -0.3) + (I.z1 || 0.4)) / 2).applyQuaternion(g.quaternion).add(g.position);
    _qa.setFromEuler(_ea.set(tilt.rotation.x, tilt.rotation.y, tilt.rotation.z)); _c1.copy(_c0).applyQuaternion(_qa);
    tilt.rotation.x += p[0]; tilt.rotation.y += p[1]; tilt.rotation.z += rz;
    _qb.setFromEuler(_ea.set(tilt.rotation.x, tilt.rotation.y, tilt.rotation.z)); _c0.applyQuaternion(_qb);
    tilt.position.x += _c1.x - _c0.x + p[3]; tilt.position.y += _c1.y - _c0.y + p[4]; tilt.position.z += _c1.z - _c0.z + p[5];
  }

  // ---------- 처치 효과 (각성부터 · 단계가 오를수록 커짐) — 05_models_gskinfx.js KILL 에 등록 ----------
  //  v28.6 고침: kit.tex 는 '그림을 만드는 함수'라 불러서 넘겨야 한다 (예전엔 함수를 그대로 넘겨 처치 뒤 1~2초 동안 화면 그리기가 매 프레임 멈췄다)
  //  초월(6) · 피날레(7): 총마다 전용 큰 연출 — ION 특이점 붕괴 · PRISM 천상의 분광 · NIGHTFALL 일식
  const KT = {};
  const ktex = (k, fn) => KT[k] || (KT[k] = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; fn(c.getContext('2d')); return new THREE.CanvasTexture(c); })());
  // 육각 격자 원판(ION) · 룬 원(NIGHTFALL) · 여섯 갈래 별(PRISM) — 흰색으로 그리고 색은 재질로
  const hexDisk = () => ktex('hex', (g) => { g.translate(128, 128); g.strokeStyle = '#fff'; g.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let q = -r; q <= r; q++) { for (const [x, y] of [[q, -r], [q, r], [-r, q], [r, q]]) { const px = (x + y * 0.5) * 30, py = y * 26; if (px * px + py * py > 112 * 112) continue; g.globalAlpha = 1 - Math.hypot(px, py) / 130; g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(px + Math.cos(a) * 14, py + Math.sin(a) * 14); } g.closePath(); g.stroke(); } }
    g.globalAlpha = 1; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 110, 0, TAU); g.stroke(); });
  const runeDisk = () => ktex('rune', (g) => { g.translate(128, 128); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 96, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.save(); g.rotate(a); g.translate(0, -108); const k = i % 4; g.beginPath(); if (k === 0) { g.moveTo(-5, -6); g.lineTo(0, 6); g.lineTo(5, -6); } else if (k === 1) { g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(0, -6); g.lineTo(0, 6); } else if (k === 2) { g.moveTo(-5, 6); g.lineTo(5, -6); g.moveTo(-5, -6); g.lineTo(-1, -2); } else { g.arc(0, 0, 4, 0, TAU); } g.stroke(); g.restore(); }
    g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * TAU / 3; g.lineTo(Math.cos(a) * 92, Math.sin(a) * 92); } g.closePath(); g.stroke(); g.beginPath(); for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * TAU / 3; g.lineTo(Math.cos(a) * 92, Math.sin(a) * 92); } g.closePath(); g.stroke(); });
  const star6 = () => ktex('star6', (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.15, 'rgba(255,255,255,0.45)'); r.addColorStop(0.5, 'rgba(255,255,255,0.08)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    g.translate(128, 128); g.fillStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, -126); g.lineTo(6, 0); g.lineTo(-6, 0); g.closePath(); g.fill(); } });
  const corona = () => ktex('corona', (g) => { const r = g.createRadialGradient(128, 128, 40, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.52, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,1)'); r.addColorStop(0.7, 'rgba(255,255,255,0.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    g.translate(128, 128); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, r0 = 74, r1 = 90 + Math.random() * 36; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); } });
  function regKill() {
    if (typeof SkinFx === 'undefined' || !SkinFx.KILL) return;
    const K = SkinFx.kit, T = K.tex, E = K.E, A = new THREE.Vector3(), B3 = new THREE.Vector3();
    const v3 = (p, dy = 0) => new THREE.Vector3(p.x, p.y + dy, p.z);
    SkinFx.KILL.upgion = (t, fx, gp, cp, k) => {
      const P = K.pool(), lv = fx.lv || 2, L6 = lv >= 6, L7 = lv >= 7;
      K.glow(cp, 0xe8ffff, 3.6 + lv * 0.4, 0.4); K.light(cp, fx.c, 5 + lv, 0.6); K.ring(gp, fx.c, 2.6 + lv * 0.5, 0.7); K.ring(gp, 0xffffff, 1.6 + lv * 0.3, 0.5, null, 0.1);
      K.pillar(gp, fx.c, 0.35, 3 + lv * 0.8, 0.8);
      if (lv >= 4) K.spinDecal(gp, T.ring(), 3.2 + lv * 0.3, 1.6, fx.c, 1.6, 0.4);
      if (lv >= 5) { K.halo3(gp, fx.c, 0.4, 3.2, 0.6, 1.4, 1.1); K.halo3(gp, 0xffffff, 0.3, 2.4, 0.4, 1.1, 1.0, 0.18); K.beam(v3(gp), v3(gp, 9), fx.c, 0.5, 0.9); }
      if (L6) {
        // 특이점 붕괴: 이온이 몸 쪽으로 빨려 들었다가(0.25초) 육각 충격파로 터짐
        for (let i = 0; i < 36; i++) { const a = Math.random() * TAU, r = rnd(1.2, 2.2), y = rnd(0.2, 1.8); A.set(cp.x + Math.cos(a) * r, gp.y + y, cp.z + Math.sin(a) * r); E(P, A, (cp.x - A.x) / 0.28, (cp.y - A.y) / 0.28, (cp.z - A.z) / 0.28, Math.random() < 0.4 ? 0xffffff : 0x7ab8ff, rnd(0.05, 0.09) * k, 0.28, { sq: 1 }); }
        K.delayed(0.26, () => { K.glow(cp, 0xffffff, 6 + lv, 0.35); K.spinDecal(gp, hexDisk(), 4.6 + (L7 ? 1.4 : 0), 1.8, 0x7ad8ff, 0.8, 0.5); K.ring(gp, 0x9fd8ff, 5.5 + (L7 ? 1.5 : 0), 0.6, T.ring()); K.halo3(gp, 0x7ab8ff, 0.2, 1.4, 0.8, 3.4, 0.8);
          for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, o = rnd(3, 7); A.set(gp.x, gp.y + 0.6, gp.z); E(P, A, Math.cos(a) * o, rnd(0.3, 2.2), Math.sin(a) * o, Math.random() < 0.5 ? 0xffffff : fx.c, rnd(0.06, 0.12) * k, rnd(0.5, 0.9), { sq: 1, drag: 2.5 }); } });
      }
      if (L7) {
        // 소버린 왕관: 바닥 둘레 여덟 점에서 하늘 한 점으로 모이는 빛줄기 + 겹겹이 오르는 고리 + 별 섬광
        A.set(gp.x, gp.y + 7.5, gp.z);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; B3.set(gp.x + Math.cos(a) * 2.6, gp.y + 0.1, gp.z + Math.sin(a) * 2.6); K.beam(B3, A, i % 2 ? 0xffffff : fx.c, 0.22, 1.2, 0.3 + i * 0.03); }
        for (let i = 0; i < 3; i++) K.halo3(gp, i % 2 ? 0xffffff : fx.c, 0.5 + i * 1.6, 6 + i * 0.4, 1.8 - i * 0.4, 0.5, 1.3, 0.35 + i * 0.12);
        K.delayed(0.45, () => K.card(v3(gp, 7.5), star6(), 0xdff6ff, 0.9, (m, u) => { m.scale.setScalar(5 * Math.sin(Math.min(1, u * 1.4) * Math.PI) + 0.01); m.rotateZ(u * 1.6); m.material.opacity = 1 - u; }));
      }
      for (let i = 0; i < 20 + lv * 8; i++) { const a = Math.random() * TAU, r = rnd(0.1, 0.6); A.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.2, 1.4), gp.z + Math.sin(a) * r); E(P, A, -Math.sin(a) * 1.4, rnd(0.6, 2.4), Math.cos(a) * 1.4, Math.random() < 0.3 ? 0xffffff : pk(fx.pal), rnd(0.07, 0.14) * k, rnd(0.8, 1.4), { sq: 1, drag: 0.8, so: 0.8 }); }
    };
    SkinFx.KILL.upgprism = (t, fx, gp, cp, k) => {
      const P = K.pool(), lv = fx.lv || 2, L6 = lv >= 6, L7 = lv >= 7, pal = GunSkin.PRISM;
      K.glow(cp, 0xffffff, 4 + lv * 0.4, 0.45); K.light(cp, 0xe8fbff, 5 + lv, 0.7); K.dome(cp, fx.c, 1.0 + lv * 0.15, 0.8);
      K.ring(gp, fx.c, 3 + lv * 0.4, 0.8); K.ring(gp, fx.c2, 2 + lv * 0.3, 0.6, null, 0.1);
      K.spinDecal(gp, T.flake(), 2.6 + lv * 0.3, 1.8, 0xeafcff, 0.5, 0.3);
      if (lv >= 5) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.set(gp.x + Math.cos(a) * 2.4, gp.y + 4.5, gp.z + Math.sin(a) * 2.4); K.beam(v3(gp, 0.3), A, pal[i], 0.3, 1.0, i * 0.04); } K.halo3(gp, 0xffffff, 0.3, 2.8, 0.6, 1.6, 1.2); }
      if (L6) {
        // 천상의 분광: 무지개 고리가 차례로 퍼지고 · 결정 기둥이 바닥에서 솟았다 부서짐
        for (let i = 0; i < 6; i++) K.ring(gp, pal[i], 2.2 + i * 0.7, 0.9, T.ring(), i * 0.07);
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + Math.random() * 0.4, r = rnd(0.9, 1.8); B3.set(gp.x + Math.cos(a) * r, gp.y, gp.z + Math.sin(a) * r); K.pillar({ x: B3.x, y: B3.y, z: B3.z, n: gp.n }, pal[i % 6], 0.16, rnd(1.2, 2.4), 1.0); }
        K.delayed(0.5, () => { for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, o = rnd(1, 3.5); A.set(gp.x + Math.cos(a) * 1.2, gp.y + rnd(0.5, 2), gp.z + Math.sin(a) * 1.2); E(P, A, Math.cos(a) * o, rnd(1, 4), Math.sin(a) * o, pal[i % 6], rnd(0.08, 0.15) * k, rnd(0.7, 1.2), { sq: 1, g: -6, drag: 0.6 }); } });
      }
      if (L7) {
        // 프리즘 별: 머리 위 큰 여섯 갈래 별이 돌고 · 바닥에는 별 문양 · 날개처럼 펼쳐지는 빛 두 줄
        K.spinDecal(gp, star6(), 6.5, 2.2, 0xffffff, 0.35, 0.2);
        K.card(v3(cp, 1.4), star6(), 0xffffff, 1.4, (m, u) => { m.scale.setScalar(3.2 * Math.sin(Math.min(1, u * 1.6) * Math.PI) + 0.01); m.rotateZ(u * 1.2); m.material.opacity = (1 - u) * 0.9; });
        for (const s of [1, -1]) for (let i = 0; i < 3; i++) { A.set(cp.x + s * (1.5 + i * 0.7), cp.y + 1.2 + i * 0.55, cp.z); K.beam(v3(cp, 0.2), A, pal[(i * 2 + (s > 0 ? 0 : 3)) % 6], 0.2, 1.1, 0.2 + i * 0.06); }
      }
      for (let i = 0; i < 24 + lv * 8; i++) { const a = Math.random() * TAU, o = rnd(0.5, 2.2); A.set(gp.x, gp.y + 0.4, gp.z); E(P, A, Math.cos(a) * o, rnd(2.5, 6), Math.sin(a) * o, lv >= 4 ? pal[i % 6] : Math.random() < 0.5 ? 0xffffff : pk(fx.pal), rnd(0.1, 0.18) * k, rnd(0.8, 1.4), { sq: 1, g: -7, drag: 0.4, so: 0.85 }); }
    };
    SkinFx.KILL.upgnight = (t, fx, gp, cp, k) => {
      const P = K.pool(), lv = fx.lv || 2, L6 = lv >= 6, L7 = lv >= 7;
      K.glow(cp, fx.c, 3.8 + lv * 0.4, 0.4); K.light(cp, fx.c, 6 + lv, 0.7); K.dome(cp, fx.c2, 1.1 + lv * 0.15, 0.85);
      K.ring(gp, fx.c, 3 + lv * 0.45, 0.75); K.ring(gp, fx.c2, 1.8 + lv * 0.3, 0.6, null, 0.12);
      if (lv >= 4) K.spinDecal(gp, T.trefoil(), 3 + lv * 0.3, 1.8, fx.c, -1.2, 0.2);
      if (lv >= 5) { K.pillar(gp, 0x2a0010, 0.9, 6, 1.2); K.pillar(gp, fx.c, 0.3, 7, 0.8); K.halo3(gp, fx.c2, 3.5, 0.2, 1.6, 0.5, 1.0); }
      if (L6) {
        // 일식: 쓰러진 몸 위에 크림슨 코로나 고리가 떠올라 천천히 커지고 · 바닥에 도는 룬 원
        K.card(v3(cp, 1.6), corona(), fx.c, 1.8, (m, u) => { m.scale.setScalar(1.6 + u * 1.2); m.rotateZ(-u * 0.9); m.material.opacity = Math.min(1, u * 6) * (1 - u); });
        K.card(v3(cp, 1.6), corona(), fx.c2, 1.8, (m, u) => { m.scale.setScalar(2.3 + u * 1.6); m.rotateZ(u * 0.7); m.material.opacity = Math.min(1, u * 4) * (1 - u) * 0.7; });
        K.spinDecal(gp, runeDisk(), 4.2 + (L7 ? 1.4 : 0), 2.4, fx.c, -0.6, 0.25);
      }
      if (L7) {
        // 밤의 군주: X 자로 베고 지나가는 그림자 칼날 두 줄 + 보랏빛 날개 그림자 + 솟는 붉은 기둥 넷
        for (const [a, d] of [[0.7, 0], [-0.7, 0.12]]) { A.set(cp.x - Math.cos(a) * 2.2, cp.y + 1.8, cp.z - Math.sin(a) * 2.2); B3.set(cp.x + Math.cos(a) * 2.2, cp.y - 0.6, cp.z + Math.sin(a) * 2.2); K.beam(A, B3, 0xff2a3e, 0.35, 0.5, d); K.beam(A, B3, 0xffffff, 0.12, 0.35, d); }
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; B3.set(gp.x + Math.cos(a) * 2, gp.y, gp.z + Math.sin(a) * 2); K.pillar({ x: B3.x, y: B3.y, z: B3.z, n: gp.n }, fx.c, 0.22, 4, 1.1); }
        for (const s of [1, -1]) for (let i = 0; i < 18; i++) { const u = i / 18; A.set(cp.x + s * u * 2.4, cp.y + 0.8 + Math.sin(u * Math.PI) * 1.2, cp.z); E(P, A, s * 0.3, 0.4, 0, Math.random() < 0.5 ? fx.c2 : 0x4a1080, rnd(0.25, 0.45) * k, rnd(1.0, 1.6), { grow: 1.2, so: 0.5, a: 0.6 }); }
      }
      for (let i = 0; i < 18 + lv * 8; i++) { const a = Math.random() * TAU, r = rnd(0.2, 1.4); A.set(gp.x + Math.cos(a) * r, gp.y + rnd(0.1, 1.2), gp.z + Math.sin(a) * r); E(P, A, rnd(-0.3, 0.3), rnd(0.5, 1.6), rnd(-0.3, 0.3), Math.random() < 0.6 ? fx.c : fx.c2, rnd(0.06, 0.1) * k, rnd(1.2, 2.0), { g: 0.3, drag: 0.8, so: 0.7 }); }
      for (let i = 0; i < 8 + lv * 3; i++) { A.set(gp.x + rnd(-0.8, 0.8), gp.y + rnd(0.1, 0.8), gp.z + rnd(-0.8, 0.8)); E(P, A, 0, rnd(0.2, 0.6), 0, 0x3a1060, rnd(0.4, 0.7) * k, rnd(1.4, 2.2), { grow: 1.4, so: 0.6, a: 0.6 }); }
    };
  }
  regKill();
  // v42.7 저격 스킨: 맞힘 · 몸에 남는 효과 · 처치를 스킨 파일에서 (05_models_gup_tide.js · 05_models_gup_rose.js)
  if (typeof SkinFx !== 'undefined') for (const n in UPGX) { const e = UPGX[n].fx; if (!e) continue; const k = 'upg' + n; if (e.kill) SkinFx.KILL[k] = e.kill; if (e.hit) SkinFx.HIT[k] = e.hit; if (e.body) { SkinFx.BODYFX[k] = e.body; SkinFx.RATE[k] = e.rate || 40; } }

  // 이 스킨으로 잡았을 때 시체 상자 테마 (강화부터): 'i3' 처럼 총 글자 + 단계 — 없으면 ''
  function crateTheme(by, cause) {
    if (!by || !by.skinOf) return '';
    const id = by.skinOf(cause), d = id && GSKINS[id]; if (!d || !d.upg || d.upg.lv < 1) return '';
    return SK[d.upg.base].code + d.upg.lv;
  }
  // 스킨 파일이 함께 쓰는 도구
  const h = { em, rnd, pk, sm, backOut, loc, midPt, bodyPt, corePt, finRing, finNear, cnt, once, sfx, hkey, magPt, turnAbout, poseAt, ktex, prc, FK, LOQ, own };
  return { h, attach, idle, draw, shot, reload, rlMo, inspStart, insp, inspStop, holster, vm, crateTheme, litMat, crysMat, glowTex, KIND, GLV, _sun: sunDir };
})();
