// ============================================================
// 06_boom_icbm.js — v31 중화기 상자 EXCLUSIVE 「LAST DAWN」(핵미사일 박격포) 폭발 · 소리 · 처치 효과 (자체 디자인 · 모양만 — 피해·반경 9m 는 박격포 그대로)
//  · 폭발(Boom.ext.icbm): 눈을 멀게 하는 흰 섬광(화면이 잠깐 하얗게 → 0.5초 남짓에 걷힘) · 별 섬광 · 둘레를 비추는 빛
//    → 눈부신 불덩이가 부풀며 솟고(흰빛 → 노랑 → 주황 → 검붉게 식음) · 반구 충격파가 빠르게 퍼지고 · 응결 막이 불덩이를 잠깐 감쌈
//    → 땅을 따라 140m 넘게 달려 나가는 충격파 고리와 그 앞에서 솟는 흙먼지 벽 · 바닥을 따라 퍼지는 먼지 치마
//    → 버섯구름: 흙먼지 기둥이 솟아 꼭대기에서 둘레가 말려 도는 머리(약 64m · 지름 45m 남짓) — 속은 주황으로 빛나다 검게 식음 · 기둥 둘레 흰 응결 고리 둘
//    → 땅에 빛나는 분화구(용암 균열)와 그을음 · 거대한 초록 방사능 표지 · 잔불 · 날아가는 파편과 불붙은 조각 · 떨어지는 재와 불씨 · 떠오르는 초록 가루
//    → 하늘이 붉게 물들며 어두워졌다 걷힘 (몇 초) · 충격파가 닿으면 화면이 한 번 더 흔들림 · 14초 남짓에 모두 정리
//  · 그리기: 연기·먼지 덩이는 인스턴스 판 하나(그리기 1번 · 뒤→앞 정렬 · 온도에 따라 스스로 빛남), 불빛은 더하기 판 하나, 불덩이·충격파·응결 막은 셰이더 구 하나씩
//    → 판처파우스트 핵탄두(스프라이트 40개 남짓)보다 덩이가 훨씬 많아도 그리기 횟수는 적다. 안개는 조금만 받아 멀리서도 버섯구름이 보임 · 멀수록(lod) 덩이 수를 줄임
//  · 재질·지오메트리는 한 번 만들어 계속 씀(셰이더를 다시 만들지 않음) · 장면이 바뀌면(경기 끝) 모두 정리
//  · 소리(Audio.boomStyle 'icbm'): 날카로운 갈라짐 · 아주 낮은 쿵 · 6~9초 구르는 천둥 같은 울림 · 밀려오는 바람 · 산 메아리 · 가이거 계수기
// ============================================================
const IcbmFx = (() => {
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _cd = new THREE.Vector3();
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let sc = null, SM = null, GL = null, FB = null, SH = null, VE = null, flEl = null, skyEl = null, lightOwner = null;
  const BOOMS = [];
  // ---------- 그림 ----------
  const ct = (key, S, fn) => Boom.parts.ctex('icbm:' + key, S, fn);
  // 뭉게 덩이: 회색 덩이 여럿(위가 밝음 — 빨강 채널을 명암으로 씀) · 투명도 = 모양
  const puffTex = () => ct('puff', 128, (g, S) => {
    const R = mulberry32(71);
    for (let i = 0; i < 34; i++) {
      const a = R() * TAU, d = Math.sqrt(R()) * S * 0.24, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, r = S * (0.09 + R() * 0.13), sh = Math.round(255 * (0.45 + 0.55 * (1 - y / S)));
      const gr = g.createRadialGradient(x, y - r * 0.3, r * 0.08, x, y, r); gr.addColorStop(0, `rgba(${sh},${sh},${sh},0.55)`); gr.addColorStop(0.55, `rgba(${sh},${sh},${sh},0.28)`); gr.addColorStop(1, `rgba(${sh},${sh},${sh},0)`);
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  const glowTex = () => ct('glow', 128, (g, S) => { const r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.75)'); r.addColorStop(0.45, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, S, S); });
  const scorchTex = () => ct('scorch', 256, (g, S) => {
    const R = mulberry32(9), c = S / 2;
    for (let i = 0; i < 46; i++) { const a = R() * TAU, d = Math.sqrt(R()) * S * 0.3, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, r = S * (0.07 + R() * 0.12), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineCap = 'round';
    for (let i = 0; i < 40; i++) { const a = R() * TAU, r0 = S * (0.1 + R() * 0.08), r1 = S * (0.3 + R() * 0.19), a1 = a + (R() - 0.5) * 0.16; g.lineWidth = 1 + R() * 5; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a1) * r1, c + Math.sin(a1) * r1); g.stroke(); }
    const gr = g.createRadialGradient(c, c, 0, c, c, S * 0.24); gr.addColorStop(0, 'rgba(0,0,0,0.92)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  });
  // ---------- 셰이더 ----------
  //  판 하나 = 인스턴스 하나: iP 위치 · iC 색·투명도 · iD (크기, 돌림, 온도, 명암 켬)
  const HEAT = 'vec3 icHeat(float h) { vec3 a = vec3(0.2, 0.07, 0.04), b = vec3(0.95, 0.3, 0.06), c = vec3(1.0, 0.72, 0.28), d = vec3(1.0, 0.97, 0.88); return h < 0.33 ? mix(a, b, h / 0.33) : h < 0.66 ? mix(b, c, (h - 0.33) / 0.33) : mix(c, d, (h - 0.66) / 0.34); }\n';
  const BV = `attribute vec3 iP; attribute vec4 iC; attribute vec4 iD; uniform vec2 uFog;
varying vec2 vUv; varying vec4 vC; varying vec2 vH; varying float vF;
void main() {
  vec4 mv = modelViewMatrix * vec4(iP, 1.0); mv.xy += position.xy * iD.x;
  float c = cos(iD.y), s = sin(iD.y); vUv = vec2(c * position.x - s * position.y, s * position.x + c * position.y) + 0.5;
  vC = iC; vH = vec2(iD.z, mix(1.0, 0.55 + 0.65 * (position.y + 0.5), iD.w));
  vF = clamp((-mv.z - uFog.x) / max(1.0, uFog.y - uFog.x), 0.0, 1.0);
  gl_Position = projectionMatrix * mv;
}`;
  const SF = `uniform sampler2D uMap; uniform vec3 uFogC; uniform float uFogK; varying vec2 vUv; varying vec4 vC; varying vec2 vH; varying float vF;
${HEAT}void main() {
  vec4 t = texture2D(uMap, vUv); float a = t.a * vC.a; if (a < 0.003) discard;
  vec3 col = vC.rgb * vH.y * (0.62 + 0.38 * t.r); float h = vH.x;
  col = mix(col, icHeat(h) * (1.0 + 1.5 * h), smoothstep(0.02, 0.5, h) * (0.55 + 0.45 * t.r));
  gl_FragColor = vec4(mix(col, uFogC, vF * uFogK), a);
}`;
  const GF = `uniform sampler2D uMap; uniform float uFogK; varying vec2 vUv; varying vec4 vC; varying vec2 vH; varying float vF;
void main() { float a = texture2D(uMap, vUv).a * vC.a * (1.0 - vF * uFogK * 0.6); if (a < 0.003) discard; gl_FragColor = vec4(vC.rgb * a, 1.0); }`;
  // 불덩이: 잡음으로 울퉁불퉁 부푼 구 · 가운데일수록 뜨겁고 가장자리는 부드럽게 사라짐
  const NZ = `float icH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float icN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(icH(i), icH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(icH(i + vec3(0.0, 1.0, 0.0)), icH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(icH(i + vec3(0.0, 0.0, 1.0)), icH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(icH(i + vec3(0.0, 1.0, 1.0)), icH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
`;
  const FV = `uniform float uT; uniform float uAmp; varying vec3 vN; varying vec3 vV; varying float vNz;
${NZ}void main() {
  vec3 p = position; float n = icN(p * 2.3 + vec3(0.0, -uT * 1.1, uT * 0.3)) * 0.62 + icN(p * 5.3 + vec3(uT * 0.7, -uT * 1.9, 0.0)) * 0.38; vNz = n; p *= 1.0 + (n - 0.45) * uAmp;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv;
}`;
  const FF = `uniform float uHeat; uniform float uA; varying vec3 vN; varying vec3 vV; varying float vNz;
${HEAT}void main() { float f = abs(dot(normalize(vN), normalize(vV))); float h = clamp(uHeat * (0.5 + 0.65 * f) + (vNz - 0.45) * 0.8, 0.0, 1.0);
  gl_FragColor = vec4(icHeat(h) * (1.0 + 1.9 * h), uA * smoothstep(0.03, 0.42, f)); }`;
  // 충격파 반구(더하기 · 테두리만 밝음) / 응결 막(덮어 그리기 · 옅은 흰 막)
  const DV = 'varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
  const DF = 'uniform vec3 uC; uniform float uA; varying vec3 vN; varying vec3 vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC * pow(f, 3.2) * 1.3 * uA, 1.0); }';
  const VF = 'uniform vec3 uC; uniform float uA; varying vec3 vN; varying vec3 vV; void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC, uA * (0.16 + 0.75 * pow(f, 1.5))); }';

  // ---------- 덩이 묶음 (인스턴스 판) ----------
  function mkPool(N, frag, add, tex, ro) {
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const P = new Float32Array(N * 3), C = new Float32Array(N * 4), D = new Float32Array(N * 4);
    const aP = new THREE.InstancedBufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), aC = new THREE.InstancedBufferAttribute(C, 4).setUsage(THREE.DynamicDrawUsage), aD = new THREE.InstancedBufferAttribute(D, 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iP', aP); geo.setAttribute('iC', aC); geo.setAttribute('iD', aD); geo.instanceCount = 0;
    const mat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: tex }, uFog: { value: new THREE.Vector2(200, 900) }, uFogC: { value: new THREE.Color(0x9db8b4) }, uFogK: { value: 0.75 } },
      vertexShader: BV, fragmentShader: frag, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = ro;
    const Q = []; for (let i = 0; i < N; i++) Q.push({ on: false, t: 0, life: 1, fn: null, x: 0, y: 0, z: 0, s: 0, r: 0, cr: 1, cg: 1, cb: 1, a: 0, h: 0, l: 0 });
    const pl = { N, geo, mat, mesh, Q, P, C, D, aP, aC, aD, cur: 0, live: 0, sort: !add, ord: [], dep: new Float32Array(N) };
    pl.cmp = (i, j) => pl.dep[j] - pl.dep[i];   // 먼 것부터
    return pl;
  }
  function ensure() {
    if (SM) return;
    SM = mkPool(300, SF, false, puffTex(), 5); GL = mkPool(96, GF, true, glowTex(), 7);
    const fm = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uAmp: { value: 0.4 }, uHeat: { value: 1 }, uA: { value: 1 } }, vertexShader: FV, fragmentShader: FF, transparent: true, depthWrite: false });
    FB = { mesh: new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), fm), mat: fm, owner: null }; FB.mesh.renderOrder = 4; FB.mesh.frustumCulled = false;
    const sm2 = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(0xfff0dc) }, uA: { value: 1 } }, vertexShader: DV, fragmentShader: DF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    SH = { mesh: new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, TAU, 0, Math.PI / 2), sm2), mat: sm2, owner: null }; SH.mesh.renderOrder = 6; SH.mesh.frustumCulled = false;
    const vm = new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Color(0xf4f6f8) }, uA: { value: 0 } }, vertexShader: DV, fragmentShader: VF, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    VE = { mesh: new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), vm), mat: vm, owner: null }; VE.mesh.renderOrder = 5; VE.mesh.frustumCulled = false;
  }
  // 하나 꺼내기: fn(q, t, dt) 가 q 의 위치·크기·색·투명도·온도를 정함 (꽉 차면 null — 덩이가 조금 덜 나옴)
  function spawn(pl, life, fn) {
    const Q = pl.Q, N = pl.N;
    for (let k = 0; k < N; k++) { const i = (pl.cur + k) % N, q = Q[i]; if (q.on) continue; pl.cur = i + 1; q.on = true; q.t = 0; q.life = life; q.fn = fn; q.a = 0; q.h = 0; q.l = 1; q.r = 0; q.s = 0; return q; }
    return null;
  }
  const spawnS = (life, fn) => { if (!G.scene) return null; ensure(); return spawn(SM, life, fn); };
  const spawnG = (life, fn) => { if (!G.scene) return null; ensure(); return spawn(GL, life, fn); };
  function stepPool(pl, dt, cam) {
    const Q = pl.Q, ord = pl.ord, dep = pl.dep; let n = 0, live = 0;
    cam.getWorldDirection(_cd);
    for (let i = 0; i < pl.N; i++) {
      const q = Q[i]; if (!q.on) continue;
      q.t += dt; if (q.t >= q.life) { q.on = false; q.fn = null; continue; }
      live++; q.fn(q, q.t, dt);
      if (q.a <= 0.002 || q.s <= 0.001) continue;
      dep[i] = (q.x - cam.position.x) * _cd.x + (q.y - cam.position.y) * _cd.y + (q.z - cam.position.z) * _cd.z;
      if (dep[i] < -q.s) continue;   // 카메라 뒤
      ord[n++] = i;
    }
    ord.length = n; if (pl.sort && n > 1) ord.sort(pl.cmp);
    const P = pl.P, C = pl.C, D = pl.D;
    for (let k = 0; k < n; k++) { const q = Q[ord[k]], j3 = k * 3, j4 = k * 4; P[j3] = q.x; P[j3 + 1] = q.y; P[j3 + 2] = q.z; C[j4] = q.cr; C[j4 + 1] = q.cg; C[j4 + 2] = q.cb; C[j4 + 3] = q.a; D[j4] = q.s; D[j4 + 1] = q.r; D[j4 + 2] = q.h; D[j4 + 3] = q.l; }
    pl.geo.instanceCount = n; pl.live = live;
    if (n) { pl.aP.updateRange.count = n * 3; pl.aC.updateRange.count = n * 4; pl.aD.updateRange.count = n * 4; pl.aP.needsUpdate = pl.aC.needsUpdate = pl.aD.needsUpdate = true; }
    const want = live > 0; if (want && pl.mesh.parent !== sc) sc.add(pl.mesh); else if (!want && pl.mesh.parent) pl.mesh.parent.remove(pl.mesh);
    pl.mesh.visible = n > 0;
  }
  // 장면이 바뀌면(경기 끝·새 경기) 모두 정리
  function reset() {
    BOOMS.length = 0;
    for (const pl of [SM, GL]) if (pl) { for (const q of pl.Q) { q.on = false; q.fn = null; } pl.geo.instanceCount = 0; if (pl.mesh.parent) pl.mesh.parent.remove(pl.mesh); }
    for (const o of [FB, SH, VE]) if (o) { o.owner = null; if (o.mesh.parent) o.mesh.parent.remove(o.mesh); }
    if (flEl) flEl.style.opacity = '0'; if (skyEl) skyEl.style.opacity = '0';
    if (lightOwner && G.muzzleLight) { const L = G.muzzleLight; L.color.setHex(0xffb060); L.distance = 9; L.intensity = 0; } lightOwner = null;
  }
  function update(dt) {
    if (sc !== G.scene) { reset(); sc = G.scene; }
    if (!sc || !G.camera || !dt) return;
    for (let i = BOOMS.length - 1; i >= 0; i--) { const b = BOOMS[i]; b.t += dt; b.upd(b.t, dt); if (b.t >= b.dur) { if (b.end) b.end(); BOOMS.splice(i, 1); } }
    if (!SM) return;
    const f = sc.fog;
    for (const pl of [SM, GL]) { const U = pl.mat.uniforms; if (f) { U.uFog.value.set(f.near * 1.8, f.far * 2.6); U.uFogC.value.copy(f.color); U.uFogK.value = 0.78; } else U.uFogK.value = 0; }
    stepPool(SM, dt, G.camera); stepPool(GL, dt, G.camera);
  }
  // 하나뿐인 셰이더 구(불덩이·충격파·응결 막): 쓰는 동안 장면에 — 동시에 둘이면 뒤 폭발은 빛 덩이로만
  function take(o, who) { if (o.owner && o.owner !== who) return false; o.owner = who; if (o.mesh.parent !== sc) sc.add(o.mesh); o.mesh.visible = true; return true; }
  function give(o, who) { if (o.owner !== who) return; o.owner = null; if (o.mesh.parent) o.mesh.parent.remove(o.mesh); }
  // ---------- 화면: 흰 섬광 · 붉게 물든 하늘 ----------
  function overlay(id, css) { const e = document.createElement('div'); e.id = id; e.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:2;opacity:0;' + css; document.body.appendChild(e); return e; }
  function whiteK(c) {
    const cam = G.camera, d = c.distanceTo(cam.position); if (d > 900) return 0;
    _a.copy(c).sub(cam.position).normalize(); cam.getWorldDirection(_b); const face = Math.max(0, _a.dot(_b));
    return clamp(1.12 - d / 620, 0.12, 1) * (0.3 + 0.6 * Math.sqrt(face));   // 가장 세도 0.9 (뒤돌면 0.3)
  }

  // ---------- 폭발 ----------
  //  o = { c 폭발 중심, gp 땅 점, k, lod 0~2, air, wet, wind, main, K }
  function doom(o) {
    ensure(); if (sc !== G.scene) { reset(); sc = G.scene; }
    const K = o.K, c = o.c.clone(), gp = o.gp, lod = o.lod, wet = !!o.wet, air = !!o.air, me = {};
    const cx = air ? c.x : gp.x, cz = air ? c.z : gp.z, gy = air ? c.y - 1 : gp.y, H = 64, n = (a) => Math.max(1, Math.round(a * [0.45, 0.7, 1][lod]));
    const nm = (a) => Math.round(a * [0.8, 0.9, 1][lod]), zk = [1.12, 1.05, 1][lod];   // 버섯구름 덩이 수 · 크기 (멀면 화면에서 작아 덜 줄이고 조금 키움)
    const capY = (t) => gy + 5 + (H - 5) * (1 - Math.exp(-0.42 * t)), Rc = (t) => 5 + 18 * (1 - Math.exp(-0.55 * t));
    const fbY = (t) => lerp(gy + 3, capY(t), sm(0, 1.3, t));
    const cam = G.camera, dCam = c.distanceTo(cam.position);
    // 연기 색: 물 위면 흰 수증기
    const SK = wet ? [0.86, 0.88, 0.9] : [0.45, 0.4, 0.37], DU = wet ? [0.9, 0.92, 0.94] : [0.56, 0.48, 0.4], ST = wet ? [0.8, 0.82, 0.84] : [0.46, 0.4, 0.35], hk = wet ? 0.35 : 1;
    const fade = (t, a, b) => (t < a ? 1 : t > b ? 0 : 1 - (t - a) / (b - a));
    // ----- 0초: 섬광 -----
    K.glow(c, 0xffffff, 66, 0.32); K.glow(c, 0xfff2c8, 44, 1.1); K.glow(c, 0xa8ff6a, 32, 1.9);
    K.card(_a.set(c.x, c.y + 3, c.z), K.tex.star4(), 0xfff0d0, 0.7, (m, u) => { m.scale.setScalar(110 * (0.35 + 0.65 * Math.sqrt(u))); m.material.opacity = (1 - u) * (1 - u); m.rotateZ(0.004); });
    const wk = whiteK(c);
    if (wk > 0.02) { if (!flEl) flEl = overlay('icbmFlash', 'background:radial-gradient(circle at 50% 45%, #ffffff 0%, #fffaf0 55%, #fff0d8 100%)'); }
    const skyK = dCam < 950 ? clamp(1 - dCam / 950, 0, 1) * 0.92 : 0;
    if (skyK > 0.02 && !skyEl) skyEl = overlay('icbmSky', 'mix-blend-mode:multiply;background:linear-gradient(to bottom, rgba(255,128,52,1) 0%, rgba(214,110,58,0.75) 30%, rgba(150,96,70,0.38) 58%, rgba(0,0,0,0) 82%)');
    // ----- 불덩이 · 충격파 · 응결 막 (셰이더 구) -----
    const hasFB = take(FB, me), hasSH = take(SH, me), hasVE = take(VE, me);
    // ----- 땅: 충격파 고리 · 분화구 · 그을음 · 방사능 표지 -----
    if (!air || gy - gp.y < 12) {
      K.ring(gp, 0xfff4e0, 145, 2.4); K.ring(gp, 0xffb070, 100, 2.9, null, 0.06); K.ring(gp, 0x9dff6a, 60, 2.2, null, 0.12);
      if (!wet) {
        K.decal(gp, K.tex.lava(), 22, 13.5, 0xffe0a8, 0x5a0e00);
        const m = new THREE.Mesh(K.geo().plane, K.addMat(scorchTex(), 0x0c0907)); m.material.blending = THREE.NormalBlending; m.material.opacity = 0; K.lay(m, gp, 0.03); m.rotateY(Math.random() * TAU); m.scale.setScalar(30); m.renderOrder = 2;
        K.add(m, 14, (e, u) => { m.material.opacity = Math.min(1, e.t * 5) * (u < 0.75 ? 0.92 : 0.92 * (1 - (u - 0.75) / 0.25)); });
        K.delayed(0.25, () => K.spinDecal(gp, K.tex.trefoil(), 28, 7.5, 0x8dff3a, 0.22, 0.22));
      } else if (Boom.parts.water) Boom.parts.water(c, 2.6, lod);
    }
    // 흙먼지 벽: 충격파 고리 앞에서 솟음
    const ringR = (t) => 145 * (0.1 + 0.9 * (1 - Math.pow(1 - Math.min(1, t / 2.4), 2.4)));
    for (let i = 0, N = n(32); i < N; i++) {
      const tb = 0.06 + (i / N) * 1.5 + rnd(0, 0.05), an = rnd(0, TAU), ca = Math.cos(an), sa = Math.sin(an), s0 = rnd(2.4, 3.6), rot = rnd(0, TAU); let y0 = null, r0 = 0;
      spawnS(tb + 2.4, (q, t) => {
        if (t < tb) { q.a = 0; return; }
        if (y0 === null) { r0 = ringR(tb); y0 = groundAt(cx + ca * r0, cz + sa * r0, gy + 30); }
        const tt = t - tb, u = tt / 2.4, R = r0 + 12 * (1 - Math.exp(-tt * 1.6));
        q.x = cx + ca * R; q.y = y0 + 1.2 + tt * 1.8; q.z = cz + sa * R; q.s = s0 * (1 + 2.2 * Math.sqrt(u)); q.r = rot + tt * 0.3;
        q.cr = DU[0]; q.cg = DU[1]; q.cb = DU[2]; q.a = Math.min(1, tt * 8) * Math.pow(1 - u, 1.3) * 0.62; q.h = 0; q.l = 1;
      });
    }
    // 바닥 먼지 치마: 바닥을 따라 천천히 퍼지며 부풂
    for (let i = 0, N = n(18); i < N; i++) {
      const an = (i / N) * TAU + rnd(-0.15, 0.15), ca = Math.cos(an), sa = Math.sin(an), sp = rnd(0.85, 1.15), rot = rnd(0, TAU), life = rnd(11.5, 13);
      spawnS(life, (q, t) => {
        const R = 4 + 36 * sp * (1 - Math.exp(-t * 0.42));
        q.x = cx + ca * R; q.y = gy + 1.4 + 3 * (1 - Math.exp(-t * 0.5)); q.z = cz + sa * R; q.s = (5 + 9 * (1 - Math.exp(-t * 0.35))) * sp; q.r = rot + t * 0.08;
        q.cr = DU[0]; q.cg = DU[1]; q.cb = DU[2]; q.a = Math.min(1, t * 2.5) * fade(t, life - 3.5, life) * 0.82; q.h = Math.max(0, 0.45 - t * 0.35) * hk; q.l = 1;
      });
    }
    // ----- 버섯구름 -----
    // 기둥: 땅에서 머리 밑까지 (아래가 굵음) · 처음엔 위쪽이 달아올라 붉음
    for (let i = 0, N = nm(22); i < N; i++) {
      const f = (i + 0.5) / N, ph = rnd(0, TAU), rot = rnd(0, TAU), sp = i % 2 ? 0.3 : -0.3, life = rnd(12.5, 13.6), w0 = (5.6 + 7 * Math.pow(1 - f, 1.6)) * zk;
      const col = [lerp(DU[0], ST[0], f), lerp(DU[1], ST[1], f), lerp(DU[2], ST[2], f)];
      spawnS(life, (q, t) => {
        const top = capY(t) - Rc(t) * 0.35, w = (1 + 0.6 * (1 - f)) * Math.sin(t * 0.7 + ph);
        q.x = cx + w * 0.8; q.y = gy + 1 + f * (top - gy - 1); q.z = cz + Math.cos(t * 0.6 + ph) * (1 + 0.6 * (1 - f)) * 0.8;
        q.s = w0 * (0.55 + 0.45 * Math.min(1, t * 1.1)) * (1 + t * 0.035); q.r = rot + t * sp;
        q.cr = col[0]; q.cg = col[1]; q.cb = col[2]; q.a = Math.min(1, t * 2.6) * fade(t, life - 3, life) * 0.9; q.h = clamp(1.05 - t * 0.42 - (1 - f) * 0.7, 0, 1) * hk; q.l = 1;
      });
    }
    // 머리: 둘레가 말려 도는 고리(바깥은 아래로, 안은 위로) + 위로 부푼 덩이 — 처음엔 불덩이를 감싼 불꽃
    for (let i = 0, N = nm(36); i < N; i++) {
      const a0 = (i / N) * TAU + rnd(-0.08, 0.08), b0 = rnd(0, TAU), sz = rnd(0.95, 1.25) * zk, rot = rnd(0, TAU), life = rnd(13, 14.2), dk = rnd(0.85, 1.1);
      spawnS(life, (q, t) => {
        const rc = Rc(t), Rm = rc * 0.62, rm = rc * 0.42, b = b0 + 0.95 * t * (1 - t / 32), a = a0 + t * 0.05, cb = Math.cos(b), R = Rm + rm * cb;
        q.x = cx + Math.cos(a) * R; q.y = capY(t) + rm * Math.sin(b) * 0.82; q.z = cz + Math.sin(a) * R; q.s = rm * 1.4 * sz; q.r = rot + t * 0.16;
        const dd = 1 - 0.2 * sm(3, 10, t); q.cr = SK[0] * dk * dd; q.cg = SK[1] * dk * dd; q.cb = SK[2] * dk * dd;
        q.a = Math.min(1, t * 4) * fade(t, life - 3, life) * 0.96; q.h = Math.pow(clamp(1.12 - t * 0.27, 0, 1), 1.25) * (0.72 + 0.28 * -Math.sin(b)) * hk; q.l = 1;
      });
    }
    for (let i = 0, N = nm(12); i < N; i++) {
      const an = rnd(0, TAU), rr = rnd(0, 0.55), up = rnd(0.7, 1.05), sz = rnd(1.3, 1.7) * zk, rot = rnd(0, TAU), life = rnd(13, 14);
      spawnS(life, (q, t) => {
        const rc = Rc(t), Rm = rc * 0.62, rm = rc * 0.42;
        q.x = cx + Math.cos(an + t * 0.05) * Rm * rr; q.y = capY(t) + rm * up; q.z = cz + Math.sin(an + t * 0.05) * Rm * rr; q.s = rm * sz; q.r = rot + t * 0.1;
        const dd = 1 - 0.18 * sm(3, 10, t); q.cr = SK[0] * 1.08 * dd; q.cg = SK[1] * 1.08 * dd; q.cb = SK[2] * 1.08 * dd;
        q.a = Math.min(1, t * 3) * fade(t, life - 3, life) * 0.95; q.h = Math.pow(clamp(1.0 - t * 0.3, 0, 1), 1.4) * 0.8 * hk; q.l = 1;
      });
    }
    // 머리 속 불빛 (더하기): 고리 속을 따라 주황 · 가운데 큰 빛 — 5~7초에 걸쳐 식음
    if (!wet) {
      for (let i = 0, N = nm(8); i < N; i++) {
        const a0 = (i / N) * TAU, life = 7.5;
        spawnG(life, (q, t) => {
          const rc = Rc(t), Rm = rc * 0.62, rm = rc * 0.42, k = sm(0, 0.35, t) * Math.pow(Math.max(0, 1 - t / 7), 1.6) * (0.85 + 0.15 * Math.sin(t * 9 + i));
          q.x = cx + Math.cos(a0 + t * 0.05) * Rm; q.y = capY(t) - rm * 0.25; q.z = cz + Math.sin(a0 + t * 0.05) * Rm; q.s = rm * 2.8;
          q.cr = 1; q.cg = 0.48 + 0.3 * Math.max(0, 1 - t / 2); q.cb = 0.14 + 0.2 * Math.max(0, 1 - t / 1.5); q.a = k * 0.85;
        });
      }
      spawnG(6.5, (q, t) => { q.x = cx; q.y = capY(t) - 2; q.z = cz; q.s = Rc(t) * 2.6; q.cr = 1; q.cg = 0.62; q.cb = 0.3; q.a = sm(0, 0.3, t) * Math.pow(Math.max(0, 1 - t / 6.5), 1.8) * 0.9; });
      // 기둥 아래 불빛
      spawnG(4.5, (q, t) => { q.x = cx; q.y = gy + 6 + t * 3; q.z = cz; q.s = 22; q.cr = 1; q.cg = 0.5; q.cb = 0.18; q.a = sm(0, 0.2, t) * Math.pow(Math.max(0, 1 - t / 4.5), 1.5) * 0.7; });
    }
    // 응결 고리: 기둥 가운데 높이에서 수평으로 퍼지는 흰 고리 둘 + 흰 덩이 고리
    K.halo3(new THREE.Vector3(cx, gy, cz), 0xffffff, H * 0.4, H * 0.48, 6, 27, 3.1, 0.75);
    K.halo3(new THREE.Vector3(cx, gy, cz), 0xeaf4ff, H * 0.66, H * 0.73, 8, 34, 3.4, 1.05);
    for (let i = 0, N = n(12); i < N; i++) {
      const an = (i / N) * TAU, rot = rnd(0, TAU), y1 = rnd(-1, 1);
      spawnS(4.6, (q, t) => {
        if (t < 0.8) { q.a = 0; return; } const tt = t - 0.8, u = tt / 3.8, R = 9 + 17 * (1 - Math.exp(-tt * 0.9));
        q.x = cx + Math.cos(an) * R; q.y = gy + H * 0.45 + tt * 1.2 + y1; q.z = cz + Math.sin(an) * R; q.s = 6.5 + 3 * u; q.r = rot;
        q.cr = 0.95; q.cg = 0.96; q.cb = 0.98; q.a = Math.sin(Math.min(1, u) * Math.PI) * 0.55; q.h = 0; q.l = 0.4;
      });
    }
    // 잔불: 둘레 바닥에서 일렁임
    if (!wet && lod) for (let i = 0, N = n(14); i < N; i++) {
      const an = rnd(0, TAU), R = rnd(3, 14), x = cx + Math.cos(an) * R, z = cz + Math.sin(an) * R, y = groundAt(x, z, gy + 4) + 0.6, life = rnd(6, 11), sz = rnd(1.8, 3.2), ph = rnd(0, TAU);
      spawnG(life, (q, t) => { const f = 0.7 + 0.3 * Math.sin(t * 17 + ph) * Math.sin(t * 7.3 + ph); q.x = x; q.y = y + sz * 0.3; q.z = z; q.s = sz * f; q.cr = 1; q.cg = 0.5; q.cb = 0.16; q.a = sm(0.3, 0.9, t) * fade(t, life - 2, life) * 0.9; });
    }
    // 파편 · 불붙은 조각 (06_boom.js 조각)
    if (lod) { Boom.parts.debris(c, 2.3, lod > 1 ? 40 : 18, lod > 1 ? 56 : 24, air); Boom.parts.trails(c, 1.9, lod > 1 ? 8 : 4); }
    // 떨어지는 재·불씨 · 분화구에서 떠오르는 초록 가루 (점 구름)
    const P = K.pool(); let acc = 0;
    // ----- 매 프레임: 화면 섬광 · 하늘 · 빛 · 셰이더 구 -----
    const L0 = G.muzzleLight && dCam < 260 ? G.muzzleLight : null; if (L0) lightOwner = me;
    let shook = false; const tShock = dCam / 340;
    BOOMS.push({ t: 0, dur: 14.5, upd(t, dt) {
      // 화면 섬광: 잠깐 하얗게 → 0.5초면 거의 걷힘 (섬광탄처럼 오래 가리지 않게)
      if (flEl && wk > 0.02) { const a = t < 2 ? wk * (t < 0.08 ? 1 : Math.exp(-(t - 0.08) * 5)) : 0; flEl.style.opacity = a.toFixed(3); }
      if (skyEl && skyK > 0.02) skyEl.style.opacity = (skyK * sm(0.15, 1.8, t) * (1 - sm(4.5, 9.5, t))).toFixed(3);
      if (L0 && lightOwner === me) {
        if (t < 3.2) { _a.set(cx, fbY(t), cz); L0.position.copy(_a); const w = t < 0.25 ? 1 : Math.exp(-(t - 0.25) * 1.4); L0.color.setRGB(1, 0.55 + 0.45 * Math.max(0, 1 - t * 1.5), 0.25 + 0.75 * Math.max(0, 1 - t * 2.5)); L0.distance = 300; L0.intensity = 3.6 * w * (0.9 + 0.1 * Math.sin(t * 40)); }
        else { L0.color.setHex(0xffb060); L0.distance = 9; L0.intensity = 0; lightOwner = null; }
      }
      if (hasFB && FB.owner === me) {
        const r = t < 0.15 ? 9 * Math.sqrt(t / 0.15) : 9 + 5 * (1 - Math.exp(-(t - 0.15) * 1.5)), U = FB.mat.uniforms;
        FB.mesh.position.set(cx, fbY(t), cz); FB.mesh.scale.setScalar(Math.max(0.01, r)); FB.mesh.rotation.y = t * 0.2;
        U.uT.value = t; U.uAmp.value = 0.3 + 0.3 * Math.min(1, t); U.uHeat.value = (t < 0.2 ? 1 : Math.max(0, 1 - (t - 0.2) * 0.31)) * (wet ? 0.6 : 1); U.uA.value = fade(t, 1.6, 3.4);
        if (t > 3.4) give(FB, me);
      }
      // 충격파 반구: 막이 다가오면 흐려져 사라짐 (코앞에서 밝은 하늘을 하얗게 덮지 않게 · 멀리서만 막이 보임)
      if (hasSH && SH.owner === me) { const R = 3 + 100 * (1 - Math.exp(-t * 2.1)), dc = Math.hypot(G.camera.position.x - cx, G.camera.position.z - cz); SH.mesh.position.set(cx, gy - 1, cz); SH.mesh.scale.set(R, R * 0.8, R); SH.mat.uniforms.uA.value = Math.pow(Math.max(0, 1 - t / 1.5), 1.8) * 0.85 * clamp((dc - 1.15 * R) / (0.8 * R), 0, 1); if (t > 1.5) give(SH, me); }
      if (hasVE && VE.owner === me) { const R = 15 + 14 * sm(0.1, 2.2, t); VE.mesh.position.set(cx, fbY(t), cz); VE.mesh.scale.setScalar(R); VE.mat.uniforms.uA.value = sm(0.12, 0.5, t) * (1 - sm(1.1, 2.5, t)) * 0.36; if (t > 2.5) give(VE, me); }
      // 충격파가 내 자리에 닿으면 한 번 더 흔들림
      if (!shook && t >= tShock) { shook = true; if (G.player && G.player.alive && dCam < 420) G.shake = Math.max(G.shake || 0, 1.3 * (1 - dCam / 420)); }
      // 재·불씨·초록 가루
      if (dt && t > 1.2 && t < 11.5 && dCam < 420) {
        acc += dt * (lod > 1 ? 44 : lod ? 22 : 8);
        while (acc >= 1) {
          acc--; const rc = Rc(t), an = rnd(0, TAU), rr = Math.sqrt(Math.random()) * rc;
          if (Math.random() < 0.72) { _a.set(cx + Math.cos(an) * rr, capY(t) - rc * 0.3, cz + Math.sin(an) * rr); const emb = Math.random() < 0.4 && t < 7; K.E(P, _a, rnd(-0.8, 0.8), rnd(-2.2, -0.6), rnd(-0.8, 0.8), emb ? (Math.random() < 0.5 ? 0xff8a2a : 0xffc060) : (Math.random() < 0.5 ? 0x5a5550 : 0x7a746c), emb ? rnd(0.25, 0.45) : rnd(0.3, 0.55), rnd(2.5, 4.2), { g: -0.5, drag: 0.4, so: emb ? 0.5 : 1, sq: !emb }); }
          else if (!wet) { const R = rnd(0.5, 9); _a.set(cx + Math.cos(an) * R, gy + rnd(0.3, 2), cz + Math.sin(an) * R); K.E(P, _a, rnd(-0.3, 0.3), rnd(1.2, 3.2), rnd(-0.3, 0.3), Math.random() < 0.75 ? 0x9dff4a : 0xfff27a, rnd(0.18, 0.32), rnd(1.6, 2.8), { sq: Math.random() < 0.5, drag: 0.5, so: 0.5 }); }
        }
      }
    }, end() {
      give(FB, me); give(SH, me); give(VE, me);
      if (lightOwner === me && G.muzzleLight) { const L = G.muzzleLight; L.color.setHex(0xffb060); L.distance = 9; L.intensity = 0; lightOwner = null; }
      if (flEl && !BOOMS.some((b) => b.t < 2 && b !== this)) flEl.style.opacity = '0';
      if (skyEl && !BOOMS.some((b) => b.t < 9.5 && b !== this)) skyEl.style.opacity = '0';
    } });
  }
  // 바닥 그을음 (발사 자리 등): 크기 s · dur 초 — 덮어 그리는 검은 자국
  function scorch(gp, s, dur) { const K = SkinFx.kit, m = new THREE.Mesh(K.geo().plane, K.addMat(scorchTex(), 0x0c0907)); m.material.blending = THREE.NormalBlending; m.material.opacity = 0; K.lay(m, gp, 0.03); m.rotateY(Math.random() * TAU); m.scale.setScalar(s); m.renderOrder = 2; K.add(m, dur, (e, u) => { m.material.opacity = Math.min(1, e.t * 6) * (u < 0.7 ? 0.85 : 0.85 * (1 - (u - 0.7) / 0.3)); }); }
  return { update, spawnS, spawnG, doom, reset, scorch, get live() { return (SM ? SM.live : 0) + (GL ? GL.live : 0); }, get booms() { return BOOMS.length; }, _pools: () => [SM, GL] };
})();
Boom.ext.icbm = (o) => IcbmFx.doom(o);
// 매 프레임: 총기 스킨 갱신(GunSkin.update — 경기·로비 모두) 뒤에 이 효과의 덩이와 폭발 진행
(() => { const up = GunSkin.update; GunSkin.update = function (dt) { up.call(this, dt); IcbmFx.update(dt); }; })();

// ---------- 소리 ----------
//  긴 잡음은 반복 재생 버퍼로 (기본 잡음 버퍼는 2초라 길게 구르는 울림이 중간에 끊김)
const IcbmSnd = (() => {
  let nb = null;
  const S = () => (typeof Audio !== 'undefined' ? Audio.synth : null);
  function buf(ctx) { if (nb && nb.sampleRate === ctx.sampleRate) return nb; const b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (nb = b); }
  // 잡음: 필터 주파수 f0 → f1 · att 동안 커졌다가 dur 까지 지수로 줄어듦
  function noise(out, t, dur, type, f0, f1, q, g0, att = 0.008) {
    const ctx = S().ctx, src = ctx.createBufferSource(); src.buffer = buf(ctx); src.loop = true; src.playbackRate.value = 0.85 + Math.random() * 0.3;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + att); g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
    src.connect(f); f.connect(g); g.connect(out); src.start(t, Math.random() * 2.5); src.stop(t + dur + 0.05);
  }
  function osc(out, t, dur, type, f0, f1, g0, att = 0.004) {
    const ctx = S().ctx, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + att); g.gain.exponentialRampToValueAtTime(0.0004, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  // 경보 울음: f0 → f1 로 올라갔다가 f2 로 내려옴 (톱니 + 대역 통과)
  function wail(out, t, dur, f0, f1, f2, g0) {
    const ctx = S().ctx, o = ctx.createOscillator(), o2 = ctx.createOscillator(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.value = 1400;
    for (const [x, k] of [[o, 1], [o2, 1.007]]) { x.frequency.setValueAtTime(f0 * k, t); x.frequency.linearRampToValueAtTime(f1 * k, t + dur * 0.62); x.frequency.linearRampToValueAtTime(f2 * k, t + dur); }
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + dur * 0.2); g.gain.setValueAtTime(g0, t + dur * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(bp); o2.connect(bp); bp.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }
  return { S, noise, osc, wail };
})();
// 폭발: 갈라지는 소리 · 엄청나게 낮은 쿵 · 길게 구르는 우르릉(멀리까지 — 거리 감쇠가 완만한 따로 출력) · 바람 · 메아리 · 가이거 계수기
if (typeof Audio !== 'undefined' && Audio.boomStyle) Audio.boomStyle('icbm', (S, out, t, d) => {
  const N = IcbmSnd.noise, O = IcbmSnd.osc;
  S.voice(10);
  S.noise(out, t, 0.12, 'highpass', 2300, 0.7, 1.3); N(out, t, 0.4, 'bandpass', 1500, 600, 0.8, 1.0, 0.002);
  O(out, t, 4.8, 'sine', 64, 16, 1.7, 0.008); O(out, t, 2.4, 'triangle', 124, 26, 0.6); O(out, t + 0.015, 1.5, 'sawtooth', 52, 22, 0.22);
  N(out, t, 1.8, 'lowpass', 1700, 260, 0.7, 1.35, 0.004);
  const far = S.chain(1.55 / (1 + d / 150), 0, clamp(2600 / (1 + d / 220), 300, 2600), clamp(0.6 + d / 320, 0.6, 1.4), false);
  N(far, t + 0.08, 9.2, 'lowpass', 130, 42, 0.7, 1.0, 0.5);   // 땅울림
  for (let i = 0; i < 10; i++) { const st = t + 0.3 + i * 0.72 + Math.random() * 0.35; N(far, st, 1.5 + Math.random() * 1.5, 'lowpass', 150 + Math.random() * 260, 70, 0.8, 0.95 * Math.pow(0.84, i), 0.3 + Math.random() * 0.25); }   // 구르는 천둥
  N(out, t + 0.45, 4.6, 'bandpass', 360, 950, 0.9, 0.4, 1.1); N(out, t + 0.9, 5.2, 'highpass', 2400, 1300, 0.6, 0.1, 1.5);   // 밀려오는 바람
  for (const [dt, g] of [[1.45, 0.55], [2.7, 0.4], [4.2, 0.26], [6.0, 0.16]]) { N(far, t + dt, 1.9, 'lowpass', 520, 130, 0.8, g, 0.03); O(far, t + dt, 1.6, 'sine', 56, 22, g * 0.75, 0.02); }   // 산 메아리
  for (let i = 0; i < 28; i++) S.noise(out, t + 1.1 + Math.random() * 6.5, 0.012, 'highpass', 4300, 1, 0.15);   // 가이거 계수기
  if (d < 170) for (let i = 0; i < 18; i++) S.noise(out, t + 0.55 + Math.random() * 3.4, 0.07, 'bandpass', 700 + Math.random() * 2600, 2, 0.13);   // 떨어지는 파편
});
// 총기 스킨 효과음(꺼내기·넣기·쏘기·처치): 핵탄두(nuke) 소리를 빌리고 · 꺼낼 때는 무장 표시등이 하나씩 켜지는 삑 소리와 ARMED 두 음을 얹음
//  (Audio 안에서도 api.skinFx 로 부르므로 같은 객체의 속성을 바꾸면 안팎 모두 이 길로 옴)
if (typeof Audio !== 'undefined' && Audio.skinFx) (() => {
  const sf = Audio.skinFx;
  Audio.skinFx = function (ph, kind, pos, own, lite, lv, force) {
    if (kind !== 'icbm') return sf.apply(this, arguments);
    const S = IcbmSnd.S(), ctx = S && S.ctx;
    if (ctx && ph === 'draw' && S.voice(1.6)) {
      const g = own || !pos ? { d: 0, pan: 0 } : S.geom(pos);
      if (g.d < 40) { const out = S.chain(0.5 / (1 + g.d / 8), g.pan, 6000, 0.15, false), t = ctx.currentTime; for (let i = 0; i < 5; i++) IcbmSnd.osc(out, t + 0.3 + i * 0.13, 0.07, 'square', 880 + i * 110, 880 + i * 110, 0.06, 0.002); IcbmSnd.osc(out, t + 1.06, 0.14, 'square', 1320, 1320, 0.07, 0.002); IcbmSnd.osc(out, t + 1.22, 0.24, 'square', 1760, 1760, 0.07, 0.002); IcbmSnd.osc(out, t + 0.02, 0.5, 'sine', 70, 40, 0.3); }
    }
    return sf.call(this, ph, 'nuke', pos, own, lite, lv, force);
  };
})();
// ---------- 처치 효과: 몸이 빛나는 재로 흩어져 폭풍에 날려 감 · 바닥에 그을린 그림자와 초록 방사능 표지 ----------
SkinFx.KILL.icbm = function (t, fx, gp, cp, k) {
  const K = SkinFx.kit, P = K.pool(), _v = new THREE.Vector3(), _p = new THREE.Vector3();
  K.glow(cp, 0xfff2d0, 4.2, 0.35); K.glow(cp, 0x9dff4a, 3.2, 0.9);
  K.ring(gp, 0x9dff4a, 3.6, 0.7); K.ring(gp, 0xffb070, 2.4, 0.5, null, 0.08);
  K.spinDecal(gp, K.tex.trefoil(), 3.4, 3.4, 0x8dff3a, 0.5, 0.12);
  K.decal(gp, K.tex.lava(), 2.2, 3.2, 0xffc080, 0x3a0a00);
  const away = Math.random() * TAU;
  for (let i = 0; i < 80; i++) {
    _p.set(t.pos.x + rnd(-0.3, 0.3), t.pos.y + rnd(0.1, 1.7), t.pos.z + rnd(-0.3, 0.3)); _v.set(Math.cos(away) * rnd(0.6, 2.2) + rnd(-0.4, 0.4), rnd(0.3, 2), Math.sin(away) * rnd(0.6, 2.2) + rnd(-0.4, 0.4));
    const r = Math.random(); K.E(P, _p, _v.x, _v.y, _v.z, r < 0.35 ? 0xff8a2a : r < 0.6 ? 0x9dff4a : r < 0.8 ? 0xfff2c8 : 0x2a2622, rnd(0.04, 0.09) * k, rnd(0.9, 2.0), { sq: Math.random() < 0.6, drag: 0.8, g: 0.2, so: 0.7 });
  }
};
