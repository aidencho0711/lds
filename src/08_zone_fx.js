// ============================================================
// 08_zone_fx.js — v31.2 자기장 벽 외형 · 전기 효과 (보이는 것과 소리만 — 판정·피해·동기화 없음, 다른 기기와 모양이 달라도 됨)
//  · 벽(Zone.mesh 재질): 위로 흐르는 플라스마 · 덩어리째 번쩍이는 전기 핏줄(능선 노이즈) · 오르는 에너지 띠 · 넘실대는 꼭대기 빛 테 · 번개 맞은 자리 섬광
//    대기 = 잔잔하게 · 축소 10초 전부터 조금씩 충전 · 축소 중 = 빠르고 밝게 (uS 0→1) · 축소가 시작되는 순간 땅에서 꼭대기로 오르는 빛 물결(uSurge) + 하늘 번개 몇 줄기
//    가까운 벽일수록 가는 핏줄이 또렷 · 아주 가까우면(몇 m) 번쩍임을 줄여 화면이 하얗게 덮이지 않게 · 멀면 바탕색만 (먼 곳 깜빡임 방지)
//    노이즈는 코드로 만든 256² 그림 한 장 — 한 번 읽어 3D 값 하나 (조각마다 계산이 가볍다)
//  · 땅 경계(skirt): 카메라에서 D m 안쪽 호만, 지면(물이면 수면) 높이를 따라 세운 띠 — 맞닿은 선이 하얗게 빛나고 위로 번지며, 경계를 따라 맥이 달리고 조각마다 파직 번쩍
//  · 번개(bolt): 미리 만든 풀(품질별 8~30줄기)을 돌려 쓴다 — 생길 때 한 번만 점을 쓰고, 자라남·깜빡임·떨림·사라짐은 셰이더(uT)
//    벽을 타고 기는 번개 · 땅에 내리꽂는 방전(땅 섬광 + 불티) · 축소 중 꼭대기에서 떨어지는 하늘 번개 — 카메라 가까이, 화면에 보이는 벽에만
//  · 불티(spark): Points 풀 — 처음 자리·속도만 쓰고 움직임(중력)·크기·빛은 셰이더 · 벽 밑에서 천천히 오르는 빛 알갱이
//  · 소리: Audio.zoneZap(자리, 종류) 파직·딱·천둥(거리 감쇠·소리 지연) · Audio.zoneHum(크기, 축소, 자리) 벽 가까이 웅웅 지지직
//  · 미니맵·지도: 축소 중 자기장 원 위에 지지직 떨리는 선 (원 자체는 HUD 가 Zone.cur 로 그린 그대로)
//  · 관전·1인칭·3인칭 모두 G.camera 기준 — 같은 장면이 같은 모습
// ============================================================
const ZoneFx = (() => {
  // 품질별: nb 번개 풀 · ns 불티 풀 · seg 땅 경계 띠 칸 수 · rate 생기는 빈도 배율 · D 땅 경계를 그리는 거리(m) · def 벽 셰이더 겹 수(0 낮음 · 1 보통 · 2 높음)
  const QB = {
    low: { nb: 8, ns: 64, seg: 64, rate: 0.45, D: 220, def: 0 },
    medium: { nb: 14, ns: 128, seg: 96, rate: 0.7, D: 300, def: 1 },
    high: { nb: 22, ns: 192, seg: 128, rate: 1, D: 340, def: 2 },
    extra: { nb: 30, ns: 256, seg: 160, rate: 1.25, D: 380, def: 2 },
  };
  const q = () => QB[SETTINGS.quality] || QB.medium;
  // 번개 한 줄기 = 몸통 TP 점 + 가지 2개 × BP 점 → 카메라를 보는 띠 (점마다 정점 2개)
  const TP = 22, BP = 9, NPT = TP + BP * 2, NV = NPT * 2;
  const U = { uDn: { value: 0 }, uT: { value: 0 }, uS: { value: 0 }, uSurge: { value: -99 }, uCam: { value: new THREE.Vector3() }, uZC: { value: new THREE.Vector2() }, uPx: { value: 0.002 }, uScale: { value: 600 }, uH: { value: 7 }, uFq: { value: 0.21 }, uP: { value: new THREE.Vector4() }, uQ: { value: new THREE.Vector4() } };
  // 흐름 위상: 셰이더에서 uT×(uS 에 따른 빠르기)로 계산하면 uS 가 바뀌는 동안 위상이 T 에 비례해 튀어(경기 후반일수록) 벽 전체가 깜빡인다 → 여기서 dt 로 쌓고 주기에 맞춰 감는다
  const PH = [0, 0, 0, 0, 0];
  const HIT = [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, -99)), HK = [0, 0, 0, 0];
  let T = 0, S = 0, st0 = '', surged = -1, burst = 0, hitI = 0, accC = 0, accG = 0, accS = 0, accM = 0, humT = 0, Qk = '', sc = null;
  let noiseTex = null, wallG = null, wallM = null, skM = null, boltM = null, spM = null, sk = null, bo = null, sp = null;
  const skAt = { x: 1e9, z: 0, r: 0, cx: 0, cz: 0 }, HP = { x: 0, y: 0, z: 0 }, PK = { a: 0, x: 0, z: 0, g: 0 };

  // ---------- 노이즈 그림: R = 무작위, G = R 을 (37,17) 칸 민 것 → 셰이더에서 한 번 읽어 z 층 두 개를 섞는다 ----------
  function noiseTexture() {
    if (noiseTex) return noiseTex;
    const N = 256, R = new Uint8Array(N * N), d = new Uint8Array(N * N * 4);
    let s = 0x2f6b1d3 >>> 0; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) >>> 24;   // 고정 씨앗 (모든 기기 같은 무늬)
    for (let i = 0; i < N * N; i++) R[i] = rnd();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; d[i] = R[y * N + x]; d[i + 1] = R[((y - 17) & 255) * N + ((x - 37) & 255)]; d[i + 2] = 0; d[i + 3] = 255; }
    noiseTex = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
    noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = noiseTex.minFilter = THREE.LinearFilter; noiseTex.generateMipmaps = false; noiseTex.needsUpdate = true;
    return noiseTex;
  }
  const NZ = `uniform sampler2D uN;
float nz(vec3 x) { vec3 p = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f); vec2 uv = mod(p.xy + vec2(37.0, 17.0) * p.z, 256.0) + f.xy; vec2 rg = texture2D(uN, (uv + 0.5) / 256.0).yx; return mix(rg.x, rg.y, f.z); }
float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
`;

  // ---------- 벽 ----------
  const WV = `varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  // uDn: v46 시간대 「첫 해돋이」 1 · 나머지 0 — 먼 벽의 푸른 막이 별과 떠오르는 해를 덮지 않게 얇게 (40m 안쪽과 꼭대기 · 땅 선은 그대로)
  const WF = `uniform float uT; uniform float uDn; uniform float uS; uniform vec4 uP; uniform vec4 uQ; uniform float uSurge; uniform vec3 uCam; uniform vec2 uZC; uniform vec4 uHit[4]; uniform float uHk[4];
varying vec3 vW;
${NZ}
void main() {
  float dc = distance(vW, uCam);
  float tf = uP.x;
  float n1 = nz(vW * 0.035 + vec3(0.0, -tf, tf * 0.3));
#if Q > 0
  float n2 = nz(vW * 0.08 + vec3(n1 * 1.7, -tf * 1.9, 3.1));
#else
  float n2 = 0.5;
#endif
  float pl = n1 * 0.62 + n2 * 0.38;
  vec3 qv = vW * vec3(0.085, 0.06, 0.085) + vec3(pl * 1.6, -uP.y, uQ.y);
  float sh = mix(6.0, 18.0, clamp(1.0 - dc / 260.0, 0.0, 1.0));
  // 번쩍 조각: 다음 무늬로 반 칸 동안 스르르 넘어감 (딱 끊기는 큰 면 깜빡임 = 광과민 위험 · 날카로운 파직은 번개가 맡음)
  float st = floor(uP.z); vec3 pq = vW * vec3(0.022, 0.03, 0.022);
  float pn = mix(nz(pq + vec3(st * 3.71, 0.0, st * 1.93)), nz(pq + vec3(st * 3.71 + 3.71, 0.0, st * 1.93 + 1.93)), smoothstep(0.0, 0.5, fract(uP.z)));
  float pm = smoothstep(0.64 - uS * 0.12, 0.84 - uS * 0.1, pn);
  float near = 1.0 - smoothstep(15.0, 90.0, dc), farK = 1.0 - smoothstep(380.0, 760.0, dc), touch = smoothstep(0.8, 5.0, dc);
  float vv = 0.0;
  if (dc < 760.0) {
    float vein = pow(1.0 - abs(nz(qv) * 2.0 - 1.0), sh);
#if Q > 0
    vein += pow(1.0 - abs(nz(qv * 2.8 + 7.1) * 2.0 - 1.0), sh * 1.1) * near * (0.35 + pm * 0.9);
#endif
    vv = vein * (0.22 + pl * 0.1 + pm * (0.45 + uS * 0.4)) * (0.6 + near * 0.4) * farK * touch * (0.5 + 0.5 * uS);   // 조각이 켜져도 4배 안 (가까이서 하얗게 타지 않게)
  }
  // 비스듬히 보이는 벽일수록 짙고 빛남 (막의 두께감 · 정면은 맑게 — 건너편이 잘 보이게)
  vec2 rn = normalize(vW.xz - uZC + vec2(1e-4, 0.0)); vec3 vd = normalize(vW - uCam);
  float fr = 1.0 - abs(rn.x * vd.x + rn.y * vd.z); fr = fr * fr * fr;
  float bd = pow(max(0.0, 0.5 + 0.5 * sin(vW.y * 0.3 - uP.w + pl * 4.0)), 14.0) * (0.14 + uS * 0.22) * farK;
  float topY = 338.0 + (n1 - 0.5) * 22.0, cy = (vW.y - topY) / 3.5;
  float crest = exp(-cy * cy) * (0.7 + uS * 0.5 + pm * 0.4);
  float bodyA = 1.0 - smoothstep(topY - 130.0, topY, vW.y) * 0.55;
  float cut = 1.0 - smoothstep(topY, topY + 7.0, vW.y);
  float sa = uT - uSurge, surge = 0.0;
  if (sa > 0.0 && sa < 5.0) { float sy = (vW.y - (sa * 85.0 - 10.0)) / 9.0; surge = exp(-sy * sy) * (1.0 - sa / 5.0) * 1.1; }
  float hit = 0.0;
  for (int i = 0; i < 4; i++) { float a = uT - uHit[i].w; if (a >= 0.0 && a < 0.7) { float d = distance(vW, uHit[i].xyz); hit += uHk[i] * exp(-a * 8.0) * (exp(-d * d / 40.0) * 0.9 + exp(-d * 0.09) * 0.1); } }
  vec3 base = mix(vec3(0.09, 0.26, 0.92), vec3(0.42, 0.24, 1.0), smoothstep(0.55, 0.9, pl) * 0.55);
  float thin = 1.0 - 0.72 * uDn * smoothstep(40.0, 170.0, dc);
  float al = (0.15 + pl * 0.07 + uS * 0.035 + fr * 0.2) * bodyA * thin;
  float e = vv * 1.2 * (0.4 + 0.6 * thin) + bd * thin + crest * (0.6 + 0.4 * thin) + surge + hit + fr * fr * (0.12 + uS * 0.14) * farK * thin;
  vec3 hot = mix(vec3(0.25, 0.62, 1.0), vec3(0.85, 0.95, 1.0), clamp(vv * 0.7 + hit * 0.5 + surge * 0.3, 0.0, 1.0));
  gl_FragColor = vec4((base * al + hot * e * 0.8) * cut, clamp(al + e * 0.22, 0.0, 0.85) * cut);
}`;
  // 바탕은 보통 섞기(뒤가 비침) + 빛은 더하기 — 미리 곱한 알파 (ONE, 1-알파)
  function wallMat() {
    if (!wallM) wallM = new THREE.ShaderMaterial({ uniforms: { uN: { value: noiseTexture() }, uDn: U.uDn, uT: U.uT, uS: U.uS, uP: U.uP, uQ: U.uQ, uSurge: U.uSurge, uCam: U.uCam, uZC: U.uZC, uHit: { value: HIT }, uHk: { value: HK } }, defines: { Q: q().def },
      vertexShader: WV, fragmentShader: WF, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const d = q().def; if (wallM.defines.Q !== d) { wallM.defines.Q = d; wallM.needsUpdate = true; }
    return wallM;
  }
  // 원통(반지름 1 · 높이 1): 큰 맵의 3.9km 원에서도 면이 실제 원과 0.3m 안으로 맞게 256칸
  function wallGeo() { return wallG || (wallG = new THREE.CylinderGeometry(1, 1, 1, 256, 1, true)); }

  // ---------- 땅 경계 띠 ----------
  const SV = `attribute float aV; attribute float aU; uniform float uH; varying float vV; varying float vU; varying float vD;
void main() { vec3 p = position; p.y += aV * uH; vec4 mv = modelViewMatrix * vec4(p, 1.0); vV = aV; vU = aU; vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
  const SF = `uniform float uT; uniform float uS; uniform float uH; uniform float uFq; uniform vec4 uQ; varying float vV; varying float vU; varying float vD;
${NZ}
void main() {
  float y = vV * uH;
  float line = exp(-y * y / 0.05);
  float halo = y > 0.0 ? exp(-y * 1.1) : exp(y * 3.0);
  float up = y > 0.0 ? exp(-y * 0.35) : 0.0;
  float fw = 0.5 + 0.5 * sin(vU * uFq - uQ.x); fw = fw * fw * fw * fw;
  float seg = smoothstep(0.55 - uS * 0.15, 0.85 - uS * 0.1, nz(vec3(vU * 0.22, mod(floor(uT * 15.0), 997.0) * 1.71, 0.5)));
  float fl = nz(vec3(vU * 0.13, y * 0.45 - uQ.z, uQ.w));
  float k = line * (0.9 + seg * 0.9) + halo * (0.22 + seg * 0.35 + fw * 0.2) + up * (0.05 + fw * 0.08 + uS * 0.04) * (0.4 + fl);
  float fade = (1.0 - smoothstep(160.0, 330.0, vD)) * (0.5 + 0.5 * smoothstep(3.0, 16.0, vD));   // 코앞(1인칭)에서는 반쯤 — 화면 아래가 하얗게 덮이지 않게
  vec3 c = mix(vec3(0.28, 0.6, 1.0), vec3(0.92, 0.97, 1.0), clamp(line * 0.8 + seg * 0.2, 0.0, 1.0));
  gl_FragColor = vec4(c * k * fade * (0.75 + uS * 0.35), 1.0);
}`;
  function skirtMesh(n) {
    const nv = (n + 1) * 3, g = new THREE.BufferGeometry(), aV = new Float32Array(nv), idx = new Uint16Array(n * 12);
    for (let i = 0; i <= n; i++) { aV[i * 3] = -0.25; aV[i * 3 + 1] = 0; aV[i * 3 + 2] = 1; }
    let k = 0; for (let i = 0; i < n; i++) for (let r = 0; r < 2; r++) { const a = i * 3 + r, b = a + 3; idx[k++] = a; idx[k++] = b; idx[k++] = a + 1; idx[k++] = a + 1; idx[k++] = b; idx[k++] = b + 1; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aU', new THREE.BufferAttribute(new Float32Array(nv), 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aV', new THREE.BufferAttribute(aV, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (!skM) skM = new THREE.ShaderMaterial({ uniforms: { uN: { value: noiseTexture() }, uT: U.uT, uS: U.uS, uH: U.uH, uFq: U.uFq, uQ: U.uQ }, vertexShader: SV, fragmentShader: SF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const m = new THREE.Mesh(g, skM); m.frustumCulled = false; m.renderOrder = 6; m.n = n; m.visible = false;
    return m;
  }
  const gY = (x, z) => Math.max(heightAt(x, z), WATER_Y);
  // 카메라에서 D 안쪽 호 (원 둘레가 짧거나 카메라가 중심이면 한 바퀴) — 자기장·카메라가 거의 그대로면 다시 쓰지 않음
  function updSkirt(Z, cam) {
    const n = sk.n, D = q().D, dx = cam.x - Z.x, dz = cam.z - Z.z, dc = Math.hypot(dx, dz);
    let half = Math.PI;
    if (!(Z.r * TAU <= n * 7 || dc < 1)) { const c = (Z.r * Z.r + dc * dc - D * D) / (2 * Z.r * dc); if (c >= 1) { sk.visible = false; skAt.x = 1e9; return; } if (c > -1) half = Math.acos(c); }
    sk.visible = true;
    if (Math.abs(skAt.x - Z.x) + Math.abs(skAt.z - Z.z) + Math.abs(skAt.r - Z.r) < 0.04 && Math.abs(skAt.cx - cam.x) + Math.abs(skAt.cz - cam.z) < 3) return;
    skAt.x = Z.x; skAt.z = Z.z; skAt.r = Z.r; skAt.cx = cam.x; skAt.cz = cam.z;
    const a0 = Math.atan2(dz, dx), P = sk.geometry.attributes.position, A = sk.geometry.attributes.aU, p = P.array, u = A.array;
    for (let i = 0; i <= n; i++) {
      const a = a0 - half + 2 * half * i / n, x = Z.x + Math.cos(a) * Z.r, z = Z.z + Math.sin(a) * Z.r, y = gY(x, z);
      for (let r = 0; r < 3; r++) { const k = i * 3 + r; p[k * 3] = x; p[k * 3 + 1] = y; p[k * 3 + 2] = z; u[k] = a * Z.r; }
    }
    P.needsUpdate = true; A.needsUpdate = true;
  }

  // ---------- 번개 풀 ----------
  const BV = `attribute vec3 aN; attribute vec4 aA; attribute vec4 aB; uniform float uT; uniform float uPx; varying float vS; varying float vI; varying float vP;
float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
void main() {
  float age = uT - aB.x;
  if (age < 0.0 || age > aB.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vS = 0.0; vI = 0.0; vP = 1.0; return; }
  vec4 mv = modelViewMatrix * vec4(position, 1.0); vec4 mn = modelViewMatrix * vec4(aN, 1.0);
  vec3 sd = cross(mn.xyz - mv.xyz, mv.xyz); float l = length(sd); sd = l > 1e-6 ? sd / l : vec3(1.0, 0.0, 0.0);
  float fr = mod(floor(uT * 40.0), 997.0);
  float w = max(aA.y, -mv.z * uPx * 2.5);
  float jit = (h11(fr * 7.13 + aA.w * 131.0 + aA.z * 977.0) - 0.5) * aB.w;
  mv.xyz += sd * (aA.x * w + jit);
  gl_Position = projectionMatrix * mv;
  float g = clamp(age / max(0.001, aB.y * 0.16), 0.0, 1.0);
  vP = aA.z - g * 1.001;
  float fade = 1.0 - smoothstep(aB.y * 0.4, aB.y, age);
  float fl = 0.4 + 0.6 * step(0.3, h11(fr + aA.w * 53.0));
  vI = aB.z * fade * fl; vS = aA.x;
}`;
  const BF = `varying float vS; varying float vI; varying float vP;
void main() {
  if (vP > 0.0 || vI < 0.004) discard;
  float d = vS * vS;
  vec3 c = vec3(0.93, 0.97, 1.0) * exp(-d * 10.0) * 1.2 + vec3(0.3, 0.6, 1.0) * exp(-d * 2.4) * 0.6;
  gl_FragColor = vec4(c * vI, 1.0);
}`;
  function boltPool(nb) {
    const nv = nb * NV, g = new THREE.BufferGeometry(), at = (k) => new THREE.BufferAttribute(new Float32Array(nv * k), k).setUsage(THREE.DynamicDrawUsage);
    const p = at(3), nx = at(3), A = at(4), B = at(4);
    const idx = new Uint16Array(nb * (TP - 1 + (BP - 1) * 2) * 6); let k = 0;
    for (let b = 0; b < nb; b++) for (const [s0, n] of [[0, TP], [TP, BP], [TP + BP, BP]]) for (let i = 0; i < n - 1; i++) { const v = (b * NPT + s0 + i) * 2; idx[k++] = v; idx[k++] = v + 1; idx[k++] = v + 2; idx[k++] = v + 2; idx[k++] = v + 1; idx[k++] = v + 3; }
    g.setAttribute('position', p); g.setAttribute('aN', nx); g.setAttribute('aA', A); g.setAttribute('aB', B); g.setIndex(new THREE.BufferAttribute(idx, 1));
    if (!boltM) boltM = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uPx: U.uPx }, vertexShader: BV, fragmentShader: BF, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
    const m = new THREE.Mesh(g, boltM); m.frustumCulled = false; m.renderOrder = 8;
    return { mesh: m, n: nb, cur: 0, at: [p, nx, A, B], lo: 1e9, hi: -1 };
  }
  // ---------- 불티 풀 (kind 0 튀는 불티 · 1 땅 섬광 · 2 떠오르는 빛 알갱이) ----------
  const PV = `attribute vec3 aV; attribute vec4 aT; uniform float uT; uniform float uScale; varying float vA; varying float vK;
void main() {
  float age = uT - aT.x;
  if (age < 0.0 || age > aT.y) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vK = 0.0; return; }
  float u = age / aT.y, gr = aT.w < 0.5 ? 9.0 : (aT.w < 1.5 ? 0.0 : -0.5);
  vec3 p = position + aV * age; p.y -= 0.5 * gr * age * age;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  bool fl = aT.w > 0.5 && aT.w < 1.5;
  gl_PointSize = clamp(aT.z * (fl ? 0.5 + u * 1.3 : 1.0 - u * 0.6) * uScale / max(0.1, -mv.z), 1.0, 160.0);
  vA = aT.w > 1.5 ? sin(u * 3.14159) * 0.8 : (fl ? (1.0 - u) * (1.0 - u) * 1.4 : (1.0 - u * u) * 1.2);
  vK = aT.w;
}`;
  const PF = `varying float vA; varying float vK;
void main() {
  vec2 c = gl_PointCoord - 0.5; float d = dot(c, c) * 4.0; if (d > 1.0 || vA < 0.004) discard;
  float core = exp(-d * (vK > 0.5 && vK < 1.5 ? 3.0 : 7.0));
  vec3 col = vK > 1.5 ? vec3(0.35, 0.75, 1.0) * core : mix(vec3(0.3, 0.6, 1.0), vec3(1.0), core * core) * core;
  gl_FragColor = vec4(col * vA, 1.0);
}`;
  function sparkPool(n) {
    const g = new THREE.BufferGeometry(), at = (k) => new THREE.BufferAttribute(new Float32Array(n * k), k).setUsage(THREE.DynamicDrawUsage);
    const p = at(3), v = at(3), t = at(4);
    g.setAttribute('position', p); g.setAttribute('aV', v); g.setAttribute('aT', t);
    if (!spM) spM = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uScale: U.uScale }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const m = new THREE.Points(g, spM); m.frustumCulled = false; m.renderOrder = 9;
    return { mesh: m, n, cur: 0, at: [p, v, t], lo: 1e9, hi: -1 };
  }
  // 새 경기: 살아 있던 번개·불티를 모두 지움 (T 가 0 부터 다시 세므로)
  //  (다음 flush 가 전체를 올림 — 예전 경기의 번개가 새 경기 시간에 다시 나타나지 않게)
  function clearPool(o, lifeAttr) { const a = o.at[lifeAttr].array; for (let i = 0; i < a.length; i += 4) a[i + 1] = -1; o.lo = 0; o.hi = a.length / 4; o.cur = 0; }
  // 이번 프레임에 쓴 칸만 GPU 로 (링 버퍼라 대개 이어진 구간)
  //  (그리기 전에 두 번 부르면 앞 범위가 사라지지 않게 — three 는 올린 뒤 count 를 -1 로 되돌림)
  function flush(o) { if (o.hi < 0) return; for (const a of o.at) { const r = a.updateRange; let lo = o.lo * a.itemSize, hi = o.hi * a.itemSize; if (r.count !== -1) { lo = Math.min(lo, r.offset); hi = Math.max(hi, r.offset + r.count); } r.offset = lo; r.count = hi - lo; a.needsUpdate = true; } o.lo = 1e9; o.hi = -1; }

  function strand(b, s0, n, pts, w, inten, pr0, pr1, t0, life, jit, seed, taper) {
    const [Pa, Na, Aa, Ba] = bo.at, P = Pa.array, N = Na.array, A = Aa.array, B = Ba.array;
    for (let i = 0; i < n; i++) {
      const j = i * 3, f = i / (n - 1), nx = i < n - 1 ? pts[j + 3] : 2 * pts[j] - pts[j - 3], ny = i < n - 1 ? pts[j + 4] : 2 * pts[j + 1] - pts[j - 2], nz = i < n - 1 ? pts[j + 5] : 2 * pts[j + 2] - pts[j - 1];
      for (let s = 0; s < 2; s++) {
        const v = (b * NPT + s0 + i) * 2 + s;
        P[v * 3] = pts[j]; P[v * 3 + 1] = pts[j + 1]; P[v * 3 + 2] = pts[j + 2]; N[v * 3] = nx; N[v * 3 + 1] = ny; N[v * 3 + 2] = nz;
        A[v * 4] = s ? 1 : -1; A[v * 4 + 1] = w * (1 - taper * f); A[v * 4 + 2] = pr0 + (pr1 - pr0) * f; A[v * 4 + 3] = seed;
        B[v * 4] = t0; B[v * 4 + 1] = life; B[v * 4 + 2] = inten * (1 - taper * 0.6 * f); B[v * 4 + 3] = jit;
      }
    }
  }
  function hideStrand(b, s0, n) { const B = bo.at[3].array; for (let i = 0; i < n * 2; i++) B[((b * NPT + s0) * 2 + i) * 4 + 1] = -1; }
  const PT = new Float32Array(TP * 3), PB = new Float32Array(BP * 3), W1 = new Float32Array(TP), W2 = new Float32Array(TP), W3 = new Float32Array(TP);
  // 브라운 다리: 양 끝 0, 가장 큰 값 ±1 — 번개처럼 들쭉날쭉한 굽이
  function bridge(o, n) { let w = 0; for (let i = 0; i < n; i++) { o[i] = w; w += Math.random() * 2 - 1; } const e = o[n - 1]; let m = 1e-6; for (let i = 0; i < n; i++) { o[i] -= e * i / (n - 1); m = Math.max(m, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] /= m; }
  // 몸통 k 번째 점에서 갈라지는 가지 (down 만큼 아래로 꺾임)
  function branch(b, s0, k, L, life, w, inten, seed, down) {
    const j = k * 3, j2 = Math.min(TP - 1, k + 3) * 3;
    let dx = PT[j2] - PT[j], dy = PT[j2 + 1] - PT[j + 1], dz = PT[j2 + 2] - PT[j + 2]; const l = Math.hypot(dx, dy, dz) || 1;
    dx = dx / l + (Math.random() - 0.5) * 1.3; dy = dy / l + (Math.random() - 0.5) * 1.3 - down; dz = dz / l + (Math.random() - 0.5) * 1.3;
    const l2 = Math.hypot(dx, dy, dz) || 1; dx /= l2; dy /= l2; dz /= l2;
    let ux = -dz, uz = dx; const ul = Math.hypot(ux, uz); if (ul < 1e-3) { ux = 1; uz = 0; } else { ux /= ul; uz /= ul; }
    const vx = dy * uz, vy = dz * ux - dx * uz, vz = -dy * ux;
    bridge(W1, BP); bridge(W2, BP);
    const amp = L * 0.15;
    for (let i = 0; i < BP; i++) { const t = i / (BP - 1), a1 = W1[i] * amp, a2 = W2[i] * amp; PB[i * 3] = PT[j] + dx * L * t + ux * a1 + vx * a2; PB[i * 3 + 1] = PT[j + 1] + dy * L * t + vy * a2; PB[i * 3 + 2] = PT[j + 2] + dz * L * t + uz * a1 + vz * a2; }
    const p0 = k / (TP - 1);
    strand(b, s0, BP, PB, w, inten, p0, Math.min(1, p0 + 0.35), T, life, w * 0.35, seed + s0 * 0.01, 0.7);
  }
  function slot() { const b = bo.cur; bo.cur = (bo.cur + 1) % bo.n; bo.lo = Math.min(bo.lo, b * NV); bo.hi = Math.max(bo.hi, (b + 1) * NV); return b; }
  // kind 0 벽을 타고 기는 번개 (a0 각도 · y0 높이 · L 길이) → 가운데 점
  function crawl(Z, a0, y0, L) {
    const b = slot(), r = Z.r, tilt = (Math.random() - 0.5) * 1.3, dir = Math.random() < 0.5 ? -1 : 1;
    L = Math.min(L, r * 1.2);
    const da = dir * L * Math.cos(tilt) / r, dy = L * Math.sin(tilt), amp = L * 0.17;
    bridge(W1, TP); bridge(W2, TP); bridge(W3, TP);
    for (let i = 0; i < TP; i++) { const t = i / (TP - 1), a = a0 + da * t + W1[i] * amp / r, rr = r + W3[i] * 0.3, x = Z.x + Math.cos(a) * rr, z = Z.z + Math.sin(a) * rr; PT[i * 3] = x; PT[i * 3 + 1] = Math.max(y0 + dy * t + W2[i] * amp, gY(x, z) + 0.2); PT[i * 3 + 2] = z; }
    const life = 0.13 + Math.random() * 0.2, seed = Math.random();
    strand(b, 0, TP, PT, 0.3 + L * 0.01, 1, 0, 1, T, life, 0.07, seed, 0.25);
    if (Math.random() < 0.75) branch(b, TP, 4 + (Math.random() * 10 | 0), L * (0.25 + Math.random() * 0.2), life, 0.2, 0.7, seed, 0.25); else hideStrand(b, TP, BP);
    if (Math.random() < 0.3) branch(b, TP + BP, 8 + (Math.random() * 10 | 0), L * 0.22, life, 0.16, 0.6, seed, 0.1); else hideStrand(b, TP + BP, BP);
    const m = (TP >> 1) * 3; return { x: PT[m], y: PT[m + 1], z: PT[m + 2], ex: PT[(TP - 1) * 3], ey: PT[(TP - 1) * 3 + 1], ez: PT[(TP - 1) * 3 + 2] };
  }
  // kind 1 땅 방전(H = 땅 위 시작 높이) · kind 2 하늘 번개(꼭대기 빛 테에서) → 땅에 닿는 점
  function strike(Z, a0, H, sky) {
    const b = slot(), r = Z.r, xb = Z.x + Math.cos(a0) * r, zb = Z.z + Math.sin(a0) * r, gb = gY(xb, zb);
    if (sky) H = Math.max(40, 330 + Math.random() * 14 - gb);
    const a1 = a0 + (Math.random() - 0.5) * Math.min(0.5, H * (sky ? 0.25 : 0.5) / r);
    bridge(W1, TP); bridge(W2, TP); bridge(W3, TP);
    for (let i = 0; i < TP; i++) { const t = i / (TP - 1), a = a1 + (a0 - a1) * t + W1[i] * H * (sky ? 0.07 : 0.13) / r, rr = r + W3[i] * (sky ? 2 : 0.6); PT[i * 3] = Z.x + Math.cos(a) * rr; PT[i * 3 + 1] = gb + H * (1 - t) + W2[i] * H * 0.05; PT[i * 3 + 2] = Z.z + Math.sin(a) * rr; }
    const life = sky ? 0.42 + Math.random() * 0.16 : 0.24 + Math.random() * 0.12, seed = Math.random(), w = sky ? 2.4 : 0.65;
    strand(b, 0, TP, PT, w, sky ? 1.7 : 1.25, 0, 1, T, life, sky ? 0.9 : 0.12, seed, 0.15);
    branch(b, TP, 3 + (Math.random() * 9 | 0), H * (0.18 + Math.random() * 0.2), life, w * 0.55, 0.75, seed, 0.6);
    if (Math.random() < 0.8) branch(b, TP + BP, 5 + (Math.random() * 10 | 0), H * (0.14 + Math.random() * 0.16), life, w * 0.45, 0.6, seed, 0.5); else hideStrand(b, TP + BP, BP);
    return { x: xb, y: gb, z: zb };
  }
  function spark(x, y, z, vx, vy, vz, life, size, kind) {
    const i = sp.cur, [Pa, Va, Ta] = sp.at; sp.cur = (sp.cur + 1) % sp.n; sp.lo = Math.min(sp.lo, i); sp.hi = Math.max(sp.hi, i + 1);
    Pa.array[i * 3] = x; Pa.array[i * 3 + 1] = y; Pa.array[i * 3 + 2] = z; Va.array[i * 3] = vx; Va.array[i * 3 + 1] = vy; Va.array[i * 3 + 2] = vz;
    Ta.array[i * 4] = T; Ta.array[i * 4 + 1] = life; Ta.array[i * 4 + 2] = size; Ta.array[i * 4 + 3] = kind;
  }
  function burstAt(x, y, z, n, sp0) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = sp0 * (0.4 + Math.random() * 0.8); spark(x, y + 0.15, z, Math.cos(a) * s, 1.5 + Math.random() * sp0, Math.sin(a) * s, 0.3 + Math.random() * 0.5, 0.08 + Math.random() * 0.1, 0); } }
  function hit(x, y, z, k) { HIT[hitI].set(x, y, z, T); HK[hitI] = k; hitI = (hitI + 1) & 3; }

  // ---------- 화면에 보이는 벽 위의 점 고르기 (카메라 쪽 · 가까울수록 자주 · 4번까지) ----------
  const _sph = new THREE.Sphere(), _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();
  function pick(Z, cam, spread, h, rad) {
    const a0 = Math.atan2(cam.z - Z.z, cam.x - Z.x), full = Math.PI * Z.r <= spread;
    for (let k = 0; k < 4; k++) {
      const a = full ? Math.random() * TAU : a0 + (Math.random() < 0.5 ? -1 : 1) * Math.pow(Math.random(), 1.6) * spread / Z.r;
      const x = Z.x + Math.cos(a) * Z.r, z = Z.z + Math.sin(a) * Z.r, g = gY(x, z);
      _sph.center.set(x, g + h, z); _sph.radius = rad;
      if (_fr.intersectsSphere(_sph)) { PK.a = a; PK.x = x; PK.z = z; PK.g = g; return PK; }
    }
    return null;
  }
  function spawnCrawl(Z, cam, dw) {
    const L = 4 + Math.random() * 18, h = 0.4 + Math.pow(Math.random(), 2) * 30, pk = pick(Z, cam, 170, h + L * 0.3, L * 0.7);
    if (!pk) { if (dw < 22 && Math.random() < 0.5) Audio.zoneZap(HP, 0); return; }   // 등 뒤 벽: 보이지 않아도 가까우면 소리만
    const c = crawl(Z, pk.a, pk.g + h, L);
    Audio.zoneZap(c, 0);
    if (Math.random() < 0.5) hit(c.x, c.y, c.z, 0.45);
    if (Math.random() < 0.6) for (let i = 0; i < 3; i++) spark(c.ex, c.ey, c.ez, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3, 0.3 + Math.random() * 0.35, 0.07, 0);
  }
  function spawnStrike(Z, cam, sky) {
    const H = sky ? 170 : 18 + Math.random() * 40, pk = pick(Z, cam, sky ? 600 : 260, H * 0.5, H * 0.6);
    if (!pk) return;
    const g = strike(Z, pk.a, H, sky), lo = SETTINGS.quality === 'low';
    spark(g.x, g.y + 0.4, g.z, 0, 0, 0, sky ? 0.3 : 0.18, sky ? 16 : 7, 1);
    burstAt(g.x, g.y, g.z, (sky ? 22 : 12) >> (lo ? 1 : 0), sky ? 9 : 6);
    hit(g.x, g.y + (sky ? 8 : 3), g.z, sky ? 1.6 : 1);
    Audio.zoneZap(g, sky ? 2 : 1);
  }
  function spawnMote(Z, cam) {
    const pk = pick(Z, cam, 70, 1.5, 3); if (!pk) return;
    const ta = pk.a + Math.PI / 2, tv = (Math.random() - 0.5) * 0.7;
    spark(pk.x + (Math.random() - 0.5) * 0.6, pk.g + Math.random() * 2.5, pk.z + (Math.random() - 0.5) * 0.6, Math.cos(ta) * tv, 0.5 + Math.random() * 0.9, Math.sin(ta) * tv, 2.4 + Math.random() * 1.6, 0.09 + Math.random() * 0.13, 2);
  }

  function init(scene) {
    sc = scene; T = 0; S = 0; st0 = Zone.state; surged = -1; PH.fill(0); burst = 0; accC = accG = accS = accM = 0; humT = 0; U.uT.value = 0; U.uS.value = 0; U.uSurge.value = -99;
    for (const h of HIT) h.w = -99;
    const Q = q(), key = SETTINGS.quality;
    if (Qk !== key || !bo) {
      for (const o of [sk, bo && bo.mesh, sp && sp.mesh]) if (o) o.geometry.dispose();
      sk = skirtMesh(Q.seg); bo = boltPool(Q.nb); sp = sparkPool(Q.ns); Qk = key;
    }
    clearPool(bo, 3); clearPool(sp, 2); flush(bo); flush(sp); skAt.x = 1e9; sk.visible = false;
    scene.add(sk); scene.add(bo.mesh); scene.add(sp.mesh);
    Audio.zoneWarm();
  }
  function dispose(scene) {
    if (scene) for (const o of [sk, bo && bo.mesh, sp && sp.mesh]) if (o) scene.remove(o);
    sc = null; S = 0; Audio.zoneHumStop();
  }
  // quiet: 결산 화면(경기는 멈췄지만 장면은 계속 그림) — 시간·흐름만 흘려 떠 있던 번개·불티가 멈춘 채 남지 않게, 새 번개·소리는 없음
  function update(dt, quiet) {
    const Z = Zone.cur, cam = G.camera; if (!Z || !sc || !bo) return;
    T += dt; U.uT.value = T; U.uDn.value = typeof Dawn !== 'undefined' && Dawn.on ? 1 : 0;
    const st = Zone.state, warm = st === 'wait' && Zone.next && Zone.timer < 10 ? (10 - Math.max(0, Zone.timer)) * 0.03 : 0;
    const tgt = st === 'shrink' ? 1 : st === 'final' ? 0.8 : warm;
    S += (tgt - S) * Math.min(1, dt * (tgt > S ? 1.6 : 0.8)); U.uS.value = S;
    PH[0] = (PH[0] + dt * (0.2 + 0.5 * S)) % 2560; PH[1] = (PH[1] + dt * (0.45 + 1.3 * S)) % 256; PH[2] = (PH[2] + dt * (5 + 7 * S)) % 997; PH[3] = (PH[3] + dt * (1.6 + 4.5 * S)) % TAU; PH[4] = (PH[4] + dt * (2.5 + 7 * S)) % TAU;
    U.uP.value.set(PH[0], PH[1], PH[2], PH[3]); U.uQ.value.set(PH[4], (T * 0.21) % 256, (T * 2.2) % 256, (T * 0.4) % 256);   // 노이즈는 256 주기 (2560 = x·0.3·1.9 모두 256 의 배수)
    // 축소 시작: 빛 물결 + 하늘 번개 몇 줄기 — 막 시작했을 때만(이어하기·다시 들어오기로 축소 중에 들어오면 없음) · 단계마다 한 번
    if (st === 'shrink' && st0 && st0 !== 'shrink' && !quiet && surged !== Zone.phase && Zone.shrinkTotal - Zone.timer < 1.5) { surged = Zone.phase; U.uSurge.value = T; burst = 1.4; Audio.zoneZap(null, 3); }
    st0 = st;
    const cp = cam.position; U.uCam.value.copy(cp); U.uZC.value.set(Z.x, Z.z);
    const fh = Math.tan(cam.fov * Math.PI / 360) * 2, bh = G.renderer.domElement.height || 720;
    U.uPx.value = fh / bh; U.uScale.value = bh / fh; U.uH.value = 6 + S * 4; U.uFq.value = Math.max(1, Math.round(Z.r * 0.21)) / Math.max(0.5, Z.r);
    updSkirt(Z, cp);
    const dx = cp.x - Z.x, dz = cp.z - Z.z, dc = Math.hypot(dx, dz) || 1, dw = Math.hypot(Math.abs(dc - Z.r), Math.max(0, cp.y - 350));
    HP.x = Z.x + dx / dc * Z.r; HP.y = clamp(cp.y, 0, 340); HP.z = Z.z + dz / dc * Z.r;
    if (quiet) return;
    cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
    const R = q().rate, kS = clamp(1 - dw / 700, 0, 1);
    accC = Math.min(3, accC + (0.8 + 6.5 * S) * R * Math.sqrt(clamp(1 - dw / 160, 0, 1)) * dt);
    accG = Math.min(2, accG + (0.12 + 1.5 * S) * R * clamp(1 - dw / 260, 0, 1) * dt);
    accS = Math.min(2, accS + ((S > 0.35 ? 0.32 * S : 0) + (burst > 0 ? 2.8 : 0)) * kS * dt);
    accM = Math.min(3, accM + (5 + 6 * S) * R * clamp(1 - dw / 90, 0, 1) * dt);
    if (burst > 0) burst -= dt;
    for (let n = 0; accC >= 1 && n < 3; n++) { accC--; spawnCrawl(Z, cp, dw); }
    for (let n = 0; accG >= 1 && n < 2; n++) { accG--; spawnStrike(Z, cp, false); }
    if (accS >= 1) { accS--; spawnStrike(Z, cp, true); }
    for (let n = 0; accM >= 1 && n < 3; n++) { accM--; spawnMote(Z, cp); }
    flush(bo); flush(sp);
    // 웅웅 소리: 벽에서 50m 안 (0.1초마다)
    humT -= dt; if (humT <= 0) { humT = 0.1; Audio.zoneHum((0.3 + 0.7 * S) * Math.pow(clamp(1 - dw / 50, 0, 1), 1.5), S, HP); }
  }
  // 미니맵·지도: 축소 중 자기장 원 위에 지지직 떨리는 선 + 튀는 빛점 (1/14초마다 모양이 바뀜 · 원은 HUD 가 그린 그대로)
  //  (원이 그림보다 크면(큰 자기장 · 확대된 미니맵) 그림 안에 들어오는 호만 약 4px 간격으로 — 긴 줄이 원에서 벗어나 보이지 않게)
  function mapEdge(ctx, cx, cy, R, W) {
    if (S < 0.06 || !(R > 2) || !sc) return;
    let s = Math.imul(Math.floor(T * 14) + 1, 2654435761) >>> 0; const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    W = W || ctx.canvas.width;
    const hx = W / 2 - cx, hy = W / 2 - cy, d = Math.hypot(hx, hy), h = W * 0.75;
    let a0 = 0, span = TAU;
    if (d > 1e-3) { const c = (R * R + d * d - h * h) / (2 * R * d); if (c >= 1) return; if (c > -1) { const da = Math.acos(c); a0 = Math.atan2(hy, hx) - da; span = da * 2; } }
    const full = span >= TAU - 1e-6, n = Math.max(8, Math.min(full ? 140 : 360, Math.round(span * R / 4))), amp = 1.8 * S;
    ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(190,235,255,' + (0.35 + 0.5 * S).toFixed(2) + ')'; ctx.lineWidth = 1.1; ctx.beginPath();
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * span, rr = R + (full && i === n ? 0 : (i || !full ? (rnd() - 0.5) * 2 * amp : 0)), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    ctx.stroke(); ctx.fillStyle = 'rgba(235,250,255,' + (0.5 + 0.4 * S).toFixed(2) + ')';
    for (let i = 0; i < 3; i++) { const a = a0 + rnd() * span; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 1.2 + rnd() * 1.6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  return { init, dispose, update, mapEdge, wallMat, wallGeo,
    // v44.4 배율 조준경 렌즈 안을 그리는 동안: 번개 최소 굵기 · 불티 크기를 그 시야각으로
    view(fov) { const fh = Math.tan(fov * Math.PI / 360) * 2, bh = G.renderer.domElement.height || 720; U.uPx.value = fh / bh; U.uScale.value = bh / fh; },
    // 테스트·개발자 도구용
    get S() { return S; }, get T() { return T; }, meshes() { return [sk, bo && bo.mesh, sp && sp.mesh].filter(Boolean); }, info() { return { S: +S.toFixed(3), T: +T.toFixed(2), q: Qk, bolts: bo ? bo.n : 0, sparks: sp ? sp.n : 0, skirt: !!(sk && sk.visible) }; },
    force(kind) { const Z = Zone.cur; if (!Z || !bo) return; const cp = G.camera.position; G.camera.updateMatrixWorld(); _pm.multiplyMatrices(G.camera.projectionMatrix, G.camera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm); if (kind === 0) spawnCrawl(Z, cp, 99); else spawnStrike(Z, cp, kind === 2); flush(bo); flush(sp); } };
})();
Zone.fx = ZoneFx;   // 디버그 훅(__LD.Zone.fx)
