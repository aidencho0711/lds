// ============================================================
// 10_lobbies_sakura.js — 로비 화면 「꽃잎 정원」 (로비 상자 · 초희귀)
//  · 봄날 꽃 정원: 겹겹의 분홍 꽃구름을 인 꽃나무 6그루(잎 뭉치 인스턴스) · 흩날리며 맴도는 꽃잎(셰이더 점 — 돌고 뒤집히며 떨어짐)
//  · 오른쪽 뒤 잔잔한 연못: 하늘빛 물결 · 꽃잎이 떨어진 자리에 번지는 물결 고리 · 물 위를 도는 꽃잎과 연잎 · 물에 비친 아치 나무다리
//  · 붉은 난간의 아치 나무다리 · 돌등 2개(창으로 따뜻한 불빛) · 받침에서 다리로 이어지는 디딤돌 · 연못가 돌 · 분홍 철쭉 덤불 · 흔들리는 풀
//  · 연한 하늘빛·분홍빛 하늘(뭉게구름이 천천히 흐름) · 꽃으로 덮인 먼 언덕 3겹 · 나비 두 마리
//  · 모델·텍스처 모두 코드로 (외부 에셋 없음) · 실제 장소·건축물을 본뜨지 않은 자체 디자인 · 메시 약 30개 · 점 900개(낮음 절반) · 점광원 없음
// ============================================================
(() => {
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _up = new THREE.Vector3(0, 1, 0);
  const tm = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  // 정적 조각 합치기: [[geo, Matrix4, 색], …] → 위치·법선·색 BufferGeometry 하나
  function merge(parts) {
    const P = [], N = [], C = [];
    for (const [g0, M, col] of parts) {
      const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(M); _c.setHex(col);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
      for (let i = 0; i < p.length / 3; i++) C.push(_c.r, _c.g, _c.b);
      g.dispose();
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    return g;
  }
  function seg(a, b) { _v.subVectors(b, a); const len = _v.length(); _q.setFromUnitVectors(_up, _v.normalize()); return [len, new THREE.Matrix4().compose(_s.addVectors(a, b).multiplyScalar(0.5), _q, new THREE.Vector3(1, 1, 1))]; }

  const POND = { x: 4.8, z: -5.9, rx: 3.4, rz: 2.9, y: -0.06 };   // 연못 (오른쪽 뒤) · 수면 높이
  const inPond = (x, z, k = 1) => ((x - POND.x) / (POND.rx * k)) ** 2 + ((z - POND.z) / (POND.rz * k)) ** 2 < 1;
  const BR = { x0: 1.0, x1: 8.6, z: -7.0, h: 0.8, w: 1.2 };   // 아치 다리: 왼쪽 끝 · 오른쪽 끝 · 가운데 높이 · 폭
  const brY = (x) => { const u = clamp((x - (BR.x0 + BR.x1) / 2) / ((BR.x1 - BR.x0) / 2), -1, 1); return 0.06 + BR.h * Math.pow(1 - u * u, 0.8); };
  // 꽃나무: [x, z, 크기, 씨앗]
  const TREES = [[9.4, -13.6, 1.0, 11], [-8.2, -11.5, 0.95, 12], [-2.5, -29, 1.2, 13], [15.5, -9.5, 0.9, 14], [8.5, -27, 1.2, 15], [-15, -20, 1.1, 16]];

  const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`;
  // 하늘: 위 연한 하늘색 → 지평선 연분홍 · 뭉게구름(아래는 분홍·보랏빛 그늘) 천천히 흐름
  const SKY_V = `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SKY_F = `uniform float uT; varying vec3 vD;
${NOISE}
void main(){
  vec3 d = normalize(vD); float y = max(d.y, 0.0);
  vec3 c = mix(vec3(0.98, 0.87, 0.91), vec3(0.80, 0.86, 0.96), smoothstep(0.0, 0.16, y));
  c = mix(c, vec3(0.50, 0.71, 0.92), smoothstep(0.12, 0.6, y));
  c = mix(c, vec3(1.0, 0.95, 0.86), pow(max(dot(d, normalize(vec3(-0.55, 0.35, -0.75))), 0.0), 8.0) * 0.35);   // 왼쪽 위 햇무리
  float az = atan(d.x, -d.z);
  vec2 q = vec2(az * 3.0 + uT * 0.008, y * 9.0 / (0.25 + y));
  float n = fbm(q + vec2(uT * 0.004, 0.0)), n2 = fbm(q * 2.1 + 3.0);
  float cl = smoothstep(0.5, 0.72, n + n2 * 0.18) * smoothstep(0.03, 0.12, y) * (1.0 - smoothstep(0.55, 0.85, y));
  vec3 cc = mix(vec3(0.93, 0.80, 0.90), vec3(1.0, 0.99, 0.98), smoothstep(0.45, 0.85, n + n2 * 0.25));
  c = mix(c, cc, cl * 0.9);
  c += (h21(gl_FragCoord.xy) - 0.5) / 180.0;
  gl_FragColor = vec4(c, 1.0);
}`;
  // 꽃잎: 셰이더 안에서 떨어지고 바람에 밀리고 돌고 뒤집힘 (CPU 갱신 없음) · 캐릭터 앞쪽 기둥 안에서는 사라짐
  const PET_V = `attribute float ph; attribute float sz; attribute vec3 col; uniform float uT, uVH; varying float vR, vF, vA; varying vec3 vC;
void main(){
  vec3 p = position; float sp = 0.32 + fract(ph * 9.13) * 0.42, gust = 0.65 + 0.35 * sin(uT * 0.23 + ph * 0.1);
  p.y = mod(p.y - uT * sp, 8.5);
  p.x = mod(p.x + uT * 0.5 * gust + 15.0 + sin(uT * 0.9 + ph * 5.0) * 0.7, 30.0) - 15.0;
  p.z += cos(uT * 0.7 + ph * 3.0) * 0.5 + sin(uT * 0.37 + p.y * 0.8) * 0.4;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  vR = ph * 6.28 + uT * (0.8 + fract(ph * 3.7) * 1.6); vF = abs(sin(uT * (1.4 + fract(ph * 5.1) * 2.0) + ph * 9.0)) * 0.75 + 0.25; vC = col;
  vA = smoothstep(0.0, 0.5, p.y) * (1.0 - smoothstep(7.6, 8.5, p.y)) * (p.z > -0.6 ? smoothstep(1.4, 2.4, abs(p.x - 0.1)) : 1.0);
  gl_PointSize = clamp(sz * projectionMatrix[1][1] * uVH * 0.5 / max(0.2, -mv.z), 1.0, 44.0);
}`;
  const PET_F = `uniform sampler2D map; varying float vR, vF, vA; varying vec3 vC;
void main(){ vec2 d = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); d = vec2(c * d.x - s * d.y, s * d.x + c * d.y); d.x /= vF; vec2 uv = d + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || vA < 0.01) discard; vec4 t = texture2D(map, uv); if (t.a < 0.1) discard; gl_FragColor = vec4(vC * t.rgb, t.a * vA); }`;
  // 연못 물: 하늘빛 반사(비스듬할수록 밝게) · 퍼지는 물결 고리 · 잔물결 반짝임 · 가장자리는 깊은 청록 · 아래 비친 다리가 비쳐 보이게 반투명
  const WAT_V = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
  const WAT_F = `uniform float uT; uniform vec2 uO, uR; varying vec3 vW;
${NOISE}
void main(){
  vec2 q = (vW.xz - uO) / uR; float e = length(q);
  vec3 V = normalize(cameraPosition - vW); float fr = pow(1.0 - max(V.y, 0.0), 2.0);
  vec3 col = mix(vec3(0.20, 0.42, 0.46), vec3(0.86, 0.86, 0.95), 0.25 + 0.6 * fr);
  float rp = 0.0;
  for (int i = 0; i < 4; i++) { float fi = float(i), T = uT * 0.3 + fi * 0.25, cy = fract(T), k = floor(T);
    vec2 c = vec2(sin(k * 12.9 + fi * 3.1), cos(k * 7.7 + fi * 1.3)) * 0.55; float dd = length((q - c) * vec2(1.0, 1.4)) * 2.4, r = cy * 1.5;
    rp += (1.0 - smoothstep(0.0, 0.06, abs(dd - r))) * (1.0 - cy) + (1.0 - smoothstep(0.0, 0.05, abs(dd - r * 0.6))) * (1.0 - cy) * 0.5; }
  float wv = vn(vW.xz * 2.6 + vec2(uT * 0.35, uT * 0.2)) * vn(vW.xz * 3.7 - vec2(uT * 0.25, -uT * 0.3));
  col += vec3(1.0, 0.97, 0.98) * (rp * 0.32 + smoothstep(0.35, 0.6, wv) * 0.22);
  col = mix(col, vec3(0.16, 0.32, 0.34), smoothstep(0.72, 1.05, e) * 0.55);
  gl_FragColor = vec4(col, mix(0.3, 0.58, fr) + rp * 0.15);
}`;

  // 먼 언덕 한 겹: 뒤쪽 반원 띠 · 꼭대기 울퉁불퉁(꽃나무 무리) · 꼭짓점 색에 분홍 무리 얼룩
  function hillLayer(R, base, amp, seed, col, pink, haze, dens) {
    const Rn = mulberry32(seed), ph = [Rn() * 6, Rn() * 6, Rn() * 6, Rn() * 6, Rn() * 6], cols = 220, A0 = -2.1, A1 = 2.1;
    const H = (a) => base + amp * (0.5 * Math.sin(a * 2.3 + ph[0]) + 0.3 * Math.sin(a * 5.1 + ph[1]) + 0.12 * Math.sin(a * 13 + ph[2])) + amp * 0.08 * Math.abs(Math.sin(a * 61 + ph[3]));
    const P = [], C = [], I = [], cT = new THREE.Color(), cM = new THREE.Color(), cB = new THREE.Color(haze), cp = new THREE.Color(pink), cg = new THREE.Color(col);
    for (let i = 0; i <= cols; i++) {
      const a = lerp(A0, A1, i / cols), x = Math.sin(a) * R, z = -Math.cos(a) * R, h = H(a);
      const pk = clamp((Math.sin(a * 19 + ph[4]) * 0.5 + Math.sin(a * 47 + ph[2]) * 0.35 + Math.sin(a * 7 + ph[1]) * 0.3) + dens, 0, 1);
      cT.copy(cg).lerp(cp, pk); cM.copy(cg).lerp(cp, pk * 0.5).lerp(cB, 0.5);
      P.push(x, h, z, x, h - amp * 0.4 - 3, z, x, -30, z); C.push(cT.r, cT.g, cT.b, cM.r, cM.g, cM.b, cB.r, cB.g, cB.b);
      if (i < cols) { const k = i * 3; I.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.renderOrder = -0.4; return m;
  }
  // 땅: 극좌표 격자 (연못 자리는 구멍) · 풀빛 얼룩 + 꽃나무 아래 꽃잎 깔림 + 연못가 이끼
  function gy(x, z) { const r = Math.hypot(x, z); return r > 18 ? Math.min(4, (r - 18) * 0.05) * (0.6 + 0.4 * Math.sin(Math.atan2(z, x) * 3 + 1)) : 0; }
  function ground() {
    const RAD = [0, 1.2, 2.4]; for (let r = 2.9; r <= 16; r += 0.45) RAD.push(r); RAD.push(18, 21, 25, 30, 37, 46, 58, 75, 100, 140);
    const AS = 128, P = [], C = [], I = [], g0 = new THREE.Color(0x86a85e), g1 = new THREE.Color(0x6a8f4c), pk = new THREE.Color(0xf4bccb), moss = new THREE.Color(0x4f6e3c);
    for (let j = 0; j < RAD.length; j++) for (let i = 0; i < AS; i++) {
      const a = i / AS * TAU, r = RAD[j], x = Math.cos(a) * r, z = Math.sin(a) * r, n = 0.5 + 0.5 * Math.sin(x * 1.1 + Math.sin(z * 0.6) * 2.2) * Math.cos(z * 0.9 - x * 0.35);
      _c.copy(g1).lerp(g0, n);
      let pp = 0; for (const [tx, tz, s] of TREES) { const d = Math.hypot(x - tx, z - tz) / (3.4 * s); pp = Math.max(pp, clamp(1.15 - d, 0, 1)); }
      pp *= 0.55 + 0.45 * Math.sin(x * 2.3 + z * 1.7) * Math.sin(z * 2.9 - x); if (pp > 0) _c.lerp(pk, clamp(pp, 0, 0.85));
      if (inPond(x, z, 1.35)) _c.lerp(moss, 0.45);
      P.push(x, gy(x, z), z); C.push(_c.r, _c.g, _c.b);
      if (j > 0) {
        const a0 = (j - 1) * AS + i, a1 = (j - 1) * AS + (i + 1) % AS, b0 = j * AS + i, b1 = j * AS + (i + 1) % AS;
        const cx = (P[a0 * 3] + P[a1 * 3] + x) / 3, cz = (P[a0 * 3 + 2] + P[a1 * 3 + 2] + z) / 3;
        if (!inPond(cx, cz)) I.push(a0, a1, b0, a1, b1, b0);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; return m;
  }
  // 아치 나무다리: 디딤판 · 아래 굽은 들보 · 받침 기둥 · 붉은 난간 기둥과 손잡이 (모두 한 덩어리)
  function bridgeGeo() {
    const parts = [], wood = 0x8a5a3a, wood2 = 0x74482e, red = 0xb4412e, dark = 0x3a2a22, NPk = 24;
    for (let i = 0; i <= NPk; i++) { const x = lerp(BR.x0 + 0.1, BR.x1 - 0.1, i / NPk), y = brY(x), sl = Math.atan2(brY(x + 0.05) - brY(x - 0.05), 0.1); parts.push([new THREE.BoxGeometry(0.27, 0.06, BR.w), tm(x, y, BR.z, 0, 0, sl), i % 2 ? wood : wood2]); }
    for (const sz of [-1, 1]) {
      let prev = null; for (let i = 0; i <= 14; i++) { const x = lerp(BR.x0, BR.x1, i / 14), p = new THREE.Vector3(x, brY(x) - 0.1, BR.z + sz * (BR.w / 2 - 0.08)); if (prev) { const [l, M] = seg(prev, p); parts.push([new THREE.BoxGeometry(0.12, l + 0.02, 0.1), M, dark]); } prev = p; }
      // 난간: 기둥 9개 + 손잡이 · 가운데 띠 (매끈한 관)
      const topPts = [], midPts = [];
      for (let i = 0; i <= 8; i++) { const x = lerp(BR.x0 + 0.15, BR.x1 - 0.15, i / 8), y = brY(x), z = BR.z + sz * (BR.w / 2 + 0.02); parts.push([new THREE.BoxGeometry(0.09, 0.8, 0.09), tm(x, y + 0.4, z), red], [new THREE.ConeGeometry(0.075, 0.12, 4), tm(x, y + 0.86, z, 0, Math.PI / 4), dark]); topPts.push(new THREE.Vector3(x, y + 0.76, z)); midPts.push(new THREE.Vector3(x, y + 0.42, z)); }
      parts.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 40, 0.04, 6), new THREE.Matrix4(), red], [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 40, 0.025, 5), new THREE.Matrix4(), red]);
    }
    for (const x of [2.8, 6.8]) for (const sz of [-1, 1]) { const yt = brY(x) - 0.1; parts.push([new THREE.CylinderGeometry(0.08, 0.09, yt + 0.6, 6), tm(x, yt - (yt + 0.6) / 2, BR.z + sz * 0.45), dark]); }
    return merge(parts);
  }
  // 돌등: 받침 · 기둥 · 받침판 · 불 창(네 귀 기둥) · 지붕 · 꼭지 — 돌은 한 덩어리, 불빛은 따로(깜빡임)
  function stoneLantern(parts, x, z, s, ry) {
    const st = 0x9a968c, st2 = 0x85827a, y = gy(x, z), P = (geo, yy, col, rx = 0, sy = 1) => parts.push([geo, tm(x, y + yy * s, z, rx, ry, 0, s, s * sy, s), col]);
    P(new THREE.CylinderGeometry(0.34, 0.4, 0.14, 6), 0.07, st2); P(new THREE.CylinderGeometry(0.12, 0.15, 0.62, 8), 0.45, st); P(new THREE.CylinderGeometry(0.34, 0.26, 0.1, 6), 0.81, st2);
    for (let k = 0; k < 4; k++) { const a = ry + k * Math.PI / 2 + Math.PI / 4; parts.push([new THREE.BoxGeometry(0.06, 0.3, 0.06), tm(x + Math.cos(a) * 0.19 * s, y + 1.01 * s, z + Math.sin(a) * 0.19 * s, 0, ry, 0, s, s, s), st]); }
    P(new THREE.ConeGeometry(0.5, 0.3, 6), 1.31, st2); P(new THREE.CylinderGeometry(0.42, 0.45, 0.06, 6), 1.18, st); P(new THREE.SphereGeometry(0.08, 8, 6), 1.5, st);
    return new THREE.Vector3(x, y + 1.01 * s, z);
  }

  LOBBIES.sakura.desc = '꽃나무 정원 · 흩날리는 꽃잎 · 잔잔한 연못과 아치 다리 · 돌등';
  LOBBY_FX.sakura = (sc, o) => {
    const root = new THREE.Group(), U = { value: 0 }, low = SETTINGS.quality === 'low', glow = o.glowTex(), upd = [], R = mulberry32(3031);
    // ── 하늘 · 먼 언덕 3겹 (꽃으로 덮임)
    const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 24), new THREE.ShaderMaterial({ uniforms: { uT: U }, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false })); sky.renderOrder = -0.5; sky.frustumCulled = false; root.add(sky);
    const HZ = 0xf0e0ea;
    root.add(hillLayer(170, 9, 16, 51, 0xb4bede, 0xe8c8e0, HZ, -0.25), hillLayer(118, 4, 11, 52, 0x8fae9c, 0xf0b6cc, HZ, -0.05), hillLayer(70, 0.5, 6, 53, 0x6f9468, 0xf4a8c4, 0xe6dce4, 0.15));
    // ── 땅 · 연못
    root.add(ground());
    const basin = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 8, 0, TAU, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc4d2ea, side: THREE.BackSide, fog: false }));
    basin.position.set(POND.x, POND.y, POND.z); basin.scale.set(POND.rx + 0.5, 2.0, POND.rz + 0.5); root.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.ShaderMaterial({ uniforms: { uT: U, uO: { value: new THREE.Vector2(POND.x, POND.z) }, uR: { value: new THREE.Vector2(POND.rx, POND.rz) } }, vertexShader: WAT_V, fragmentShader: WAT_F, transparent: true, depthWrite: false }));
    water.rotation.x = -Math.PI / 2; water.position.set(POND.x, POND.y, POND.z); water.scale.set(POND.rx + 0.5, POND.rz + 0.5, 1); water.renderOrder = 1; root.add(water);
    // ── 아치 다리 + 물에 비친 다리 (수면 아래 뒤집어 놓음 — 땅이 가리고 연못 구멍으로만 보임)
    const bg = bridgeGeo(), bm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const bridge = new THREE.Mesh(bg, bm); bridge.castShadow = bridge.receiveShadow = true; root.add(bridge);
    const mir = new THREE.Mesh(bg, bm); mir.scale.y = -0.42; mir.position.y = POND.y * 1.42; root.add(mir);   // 낮은 카메라에서도 연못 안에 보이게 비친 모습을 납작하게
    // ── 돌: 연못가 돌 · 디딤돌 (인스턴스 하나)
    {
      const rocks = [], N = 34;
      for (let i = 0; i < N; i++) { const a = i / N * TAU + R() * 0.1, k = 1.02 + R() * 0.08, x = POND.x + Math.cos(a) * POND.rx * k, z = POND.z + Math.sin(a) * POND.rz * k; if (Math.abs(z - BR.z) < 0.7 && (x < BR.x0 + 0.6 || x > BR.x1 - 0.6)) continue; const s = 0.18 + R() * 0.17; rocks.push([x, 0.0, z, s * 1.3, s * 0.55, s * 1.1, R() * 3]); }
      for (const [x, z, s] of [[1.25, -2.75, 0.42], [0.85, -3.75, 0.38], [0.55, -4.75, 0.4], [0.62, -5.75, 0.36]]) rocks.push([x, -0.02, z, s * 1.3, 0.12, s, R() * 3]);
      rocks.push([-3.6, 0, -5.0, 0.7, 0.45, 0.6, 1], [9.0, 0, -9.8, 0.9, 0.6, 0.7, 2], [-4.4, 0, -4.4, 0.45, 0.3, 0.4, 0.3]);
      const im = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), rocks.length);
      rocks.forEach(([x, y, z, sx, sy, sz, ry], i) => { im.setMatrixAt(i, tm(x, y, z, 0, ry, 0, sx, sy, sz)); _c.setHex(0x8e8a80).lerp(new THREE.Color(0x667a52), R() * 0.35); im.setColorAt(i, _c); });
      im.castShadow = im.receiveShadow = true; root.add(im);
    }
    // ── 꽃나무: 가지를 재귀로 뻗어 한 덩어리 · 가지 끝·마디에 꽃 뭉치(인스턴스) · 덤불도 같은 인스턴스
    const trunks = [], puffs = [], PK = [0xf4a6c0, 0xec8fb0, 0xf7bcd0, 0xe27aa2, 0xfad0de];
    for (const [tx, tz, s, seed] of TREES) {
      const far = tz < -16, np = far ? 1 : 2, ps = far ? 1.3 : 1;   // 먼 나무는 뭉치를 적게·크게
      const Rt = mulberry32(seed * 97), ty = gy(tx, tz);
      const grow = (p, dir, len, r, d) => {
        const end = p.clone().addScaledVector(dir, len), [l, M] = seg(p, end); trunks.push([new THREE.CylinderGeometry(r * 0.66, r, l * 1.04, 6, 1, true), M, d >= 3 ? 0x4a3832 : 0x5a463e]);
        if (d <= 1) for (let k = 0; k < (d === 0 ? np : 1); k++) puffs.push([end.x + (Rt() - 0.5) * 0.8 * s, end.y + (Rt() - 0.2) * 0.45 * s, end.z + (Rt() - 0.5) * 0.8 * s, (0.44 + Rt() * 0.36) * s * ps, end.y - ty]);
        if (d === 0) return;
        const nb = d === 4 ? 3 : 2 + (Rt() < 0.45 ? 1 : 0);
        for (let i = 0; i < nb; i++) {
          const a = (i / nb) * TAU + Rt() * 1.3 + d * 0.7, sp = d >= 3 ? 1.0 : 0.6 + Rt() * 0.4;
          const nd = new THREE.Vector3(dir.x + Math.cos(a) * sp, dir.y * (0.55 + Rt() * 0.3), dir.z + Math.sin(a) * sp).normalize();
          grow(end, nd, len * (0.68 + Rt() * 0.14), r * 0.64, d - 1);
        }
      };
      grow(new THREE.Vector3(tx, ty - 0.2, tz), new THREE.Vector3((Rt() - 0.5) * 0.2, 1, (Rt() - 0.5) * 0.2).normalize(), 1.7 * s, 0.3 * s, 4);
    }
    const tm0 = new THREE.Mesh(merge(trunks), new THREE.MeshLambertMaterial({ vertexColors: true })); tm0.castShadow = true; root.add(tm0);
    // 철쭉 덤불: 연못 뒤 · 돌등 둘레 · 왼쪽 앞 (짙은 분홍·초록)
    const BUSH = [[2.4, -9.6, 0.55], [3.6, -9.9, 0.6], [5.0, -9.8, 0.5], [6.4, -9.5, 0.6], [7.6, -9.6, 0.5], [-3.3, -6.2, 0.55], [-2.0, -6.6, 0.45], [-4.8, -5.4, 0.6], [9.6, -5.6, 0.6], [10.4, -10.2, 0.6], [-7.5, -6.2, 0.6], [-9.0, -9.4, 0.7]];
    const bushP = []; for (const [x, z, s] of BUSH) for (let k = 0; k < 3; k++) bushP.push([x + (R() - 0.5) * 0.7, s * 0.45 + R() * 0.1, z + (R() - 0.5) * 0.5, s * (0.6 + R() * 0.3), R() < 0.4 ? 1 : 2]);
    {
      const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x2e1a24 }), puffs.length + bushP.length); let k = 0;
      const top = new THREE.Color(0xfff2f6), BC = [0x5f8a4a, 0xd85a8e, 0xe87aa6], BG = new THREE.Color(BC[0]);
      for (const [x, y, z, s, hy] of puffs) { im.setMatrixAt(k, tm(x, y, z, R(), R(), R(), s * 1.25, s * 0.85, s * 1.25)); _c.setHex(PK[(R() * PK.length) | 0]).lerp(top, clamp((hy - 3.5) * 0.12, 0, 0.35)); im.setColorAt(k++, _c); }
      for (const [x, y, z, s, t] of bushP) { im.setMatrixAt(k, tm(x, y, z, R(), R(), R(), s * 1.2, s * 0.8, s * 1.2)); _c.setHex(BC[t]).lerp(BG, t ? R() * 0.15 : 0); im.setColorAt(k++, _c); }
      root.add(im);   // 꽃 뭉치는 그림자를 드리우지 않음 (휴대폰 — 삼각형 수 절반)
    }
    // ── 돌등 2개 (불 창 · 빛 번짐 깜빡임)
    const stoneParts = [], lamps = [stoneLantern(stoneParts, -2.7, -5.3, 1.0, 0.3), stoneLantern(stoneParts, 8.0, -9.0, 0.9, -0.4)];
    const sm = new THREE.Mesh(merge(stoneParts), new THREE.MeshLambertMaterial({ vertexColors: true })); sm.castShadow = sm.receiveShadow = true; root.add(sm);
    const lampM = new THREE.MeshBasicMaterial({ color: 0xffc070 }), lampG = new THREE.SpriteMaterial({ map: glow, color: 0xffb060, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 });
    for (const p of lamps) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.26), lampM); b.position.copy(p); root.add(b); const h = new THREE.Sprite(lampG); h.position.copy(p); h.scale.setScalar(1.1); root.add(h); }
    upd.push((dt, t) => { const k = 0.85 + 0.1 * Math.sin(t * 6.1) * Math.sin(t * 2.7) + 0.05 * Math.sin(t * 1.1); lampM.color.setRGB(1.0 * k, 0.75 * k, 0.44 * k); lampG.opacity = 0.4 + 0.3 * k; });
    // ── 흔들리는 풀
    {
      const P = [-0.025, 0, 0, 0.025, 0, 0, -0.016, 0.5, 0.02, 0.016, 0.5, 0.02, 0, 1, 0.07], cs = [0x3e6230, 0x3e6230, 0x6e9a48, 0x6e9a48, 0xa8c870], C = []; for (const h of cs) { _c.setHex(h); C.push(_c.r, _c.g, _c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      mat.onBeforeCompile = (sh) => { sh.uniforms.uT = U; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat hh = max(position.y, 0.0); vec4 ip = instanceMatrix[3];\ntransformed.x += (sin(uT * 1.5 + ip.x * 0.8 + ip.z * 0.5) * 0.5 + sin(uT * 2.7 + ip.z * 1.3) * 0.2) * hh * hh * 0.4;'); };
      const n = low ? 300 : 600, im = new THREE.InstancedMesh(g, mat, n); let k = 0;
      while (k < n) {
        const a = R() * TAU, r = 2.5 + Math.pow(R(), 0.9) * 12, x = Math.cos(a) * r, z = Math.sin(a) * r;
        if ((z > 0.3 && Math.abs(x) < 2.2) || inPond(x, z, 1.12) || (Math.abs(z - BR.z) < 0.8 && x > BR.x0 - 0.3 && x < BR.x1 + 0.3)) continue;
        const h = 0.18 + R() * 0.3; im.setMatrixAt(k, tm(x, gy(x, z) - 0.01, z, 0, R() * TAU, (R() - 0.5) * 0.4, 1, h, 1)); _c.setHSL(0.24 + R() * 0.06, 0.45, 0.55 + R() * 0.2); im.setColorAt(k++, _c);
      }
      im.frustumCulled = false; root.add(im);
    }
    // ── 연못 위: 연잎(가만히) + 물 위를 천천히 도는 꽃잎
    {
      const pads = [], PADS = [[2.9, -4.7, 0.32], [3.4, -4.25, 0.22], [6.7, -4.5, 0.36], [7.15, -5.0, 0.24], [5.3, -3.75, 0.26]];
      for (const [x, z, s] of PADS) pads.push([new THREE.CircleGeometry(s, 12, 0.3, TAU - 0.6), tm(x, POND.y + 0.012, z, -Math.PI / 2, 0, R() * 6), 0x5f8f4a]);
      const pm = new THREE.Mesh(merge(pads), new THREE.MeshLambertMaterial({ vertexColors: true })); root.add(pm);
      const NF = 36, fl = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), NF), F = [];
      for (let i = 0; i < NF; i++) { F.push([R() * TAU, 0.2 + R() * 0.7, 0.03 + R() * 0.05, R() * TAU]); fl.setColorAt(i, _c.setHex(PK[i % PK.length])); }
      root.add(fl);
      const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), E4 = new THREE.Euler(), P4 = new THREE.Vector3(), S4 = new THREE.Vector3(1, 0.6, 1);
      upd.push((dt, t) => { for (let i = 0; i < NF; i++) { const f = F[i], a = f[0] + t * f[2]; P4.set(POND.x + Math.cos(a) * POND.rx * f[1] * 0.8, POND.y + 0.018, POND.z + Math.sin(a) * POND.rz * f[1] * 0.8); E4.set(-Math.PI / 2, 0, f[3] + t * 0.1); M4.compose(P4, Q4.setFromEuler(E4), S4); fl.setMatrixAt(i, M4); } fl.instanceMatrix.needsUpdate = true; });
      // 내려앉은 꽃잎: 받침 위 가장자리 · 둘레 땅 · 나무 아래 (가만히)
      const NG = low ? 110 : 220, gp = new THREE.InstancedMesh(new THREE.CircleGeometry(0.045, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), NG);
      for (let i = 0; i < NG; i++) {
        let x, z, y;
        if (i < NG * 0.3) { const a = R() * TAU, r = 1.3 + R() * 0.95; x = Math.cos(a) * r; z = Math.sin(a) * r; y = 0.204; }
        else if (i < NG * 0.65) { const a = R() * TAU, r = 2.45 + R() * 3.5; x = Math.cos(a) * r; z = Math.sin(a) * r; y = 0.012; }
        else { const T = TREES[i % 2], a = R() * TAU, r = Math.sqrt(R()) * 3.2 * T[2]; x = T[0] + Math.cos(a) * r; z = T[1] + Math.sin(a) * r; y = gy(x, z) + 0.012; }
        if (inPond(x, z, 1.05)) { i--; continue; }
        gp.setMatrixAt(i, tm(x, y, z, -Math.PI / 2, 0, R() * 6, 1, 0.6 + R() * 0.3, 1)); gp.setColorAt(i, _c.setHex(PK[(R() * PK.length) | 0]).lerp(new THREE.Color(0xffffff), 0.3));
      }
      gp.receiveShadow = true; root.add(gp);
    }
    // ── 나비 두 마리 (날갯짓하며 덤불 위를 맴돎)
    {
      const wg = new THREE.PlaneGeometry(0.13, 0.1); wg.translate(0.065, 0, 0);
      const BF = [[-2.9, -5.6, 0xfff0f6, 0.0], [6.0, -3.6, 0xffd6e6, 2.0]].map(([cx, cz, col, ph]) => {
        const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide, emissive: 0x403038 }), L = new THREE.Mesh(wg, mat), Rw = new THREE.Mesh(wg, mat);
        Rw.scale.x = -1; g.add(L, Rw); root.add(g); return { g, L, Rw, cx, cz, ph };
      });
      upd.push((dt, t) => { for (const b of BF) { const u = t * 0.45 + b.ph; b.g.position.set(b.cx + Math.sin(u) * 1.1, 0.9 + Math.sin(u * 2.3) * 0.3 + Math.sin(t * 7) * 0.03, b.cz + Math.sin(u * 0.7) * Math.cos(u) * 0.8); b.g.rotation.y = -u + Math.PI / 2; const f = 0.25 + 1.1 * Math.abs(Math.sin(t * 13 + b.ph)); b.L.rotation.z = f; b.Rw.rotation.z = -f; } });
    }
    // ── 흩날리는 꽃잎 (셰이더 점)
    {
      const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 20, 1, 16, 16, 15); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#ffc6d8'); g.fillStyle = gr; g.beginPath(); g.moveTo(16, 31); g.bezierCurveTo(2, 22, 4, 6, 12, 2); g.lineTo(16, 7); g.lineTo(20, 2); g.bezierCurveTo(28, 6, 30, 22, 16, 31); g.fill(); return new THREE.CanvasTexture(c); })();
      const n = low ? 450 : 900, P = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n), col = new Float32Array(n * 3), PC = [0xffffff, 0xffe6ee, 0xffd0e0, 0xf8b4cc];
      for (let i = 0; i < n; i++) { P.set([(R() - 0.5) * 30, R() * 8.5, -22 + R() * 25], i * 3); ph[i] = R() * 10; sz[i] = 0.07 + R() * 0.07; _c.setHex(PC[(R() * PC.length) | 0]); col.set([_c.r, _c.g, _c.b], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('col', new THREE.BufferAttribute(col, 3));
      const VH = { value: 720 }, pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: U, uVH: VH, map: { value: tex } }, vertexShader: PET_V, fragmentShader: PET_F, transparent: true, depthWrite: false }));
      pts.frustumCulled = false; pts.renderOrder = 2; const vs = new THREE.Vector2(); pts.onBeforeRender = (r) => { r.getDrawingBufferSize(vs); VH.value = vs.y; }; root.add(pts);
    }
    return {
      root,
      update(dt, t) { U.value = t; for (const f of upd) f(dt, t); },
      env: { top: 0x80b4e6, hor: 0xf6dde6, fog: 0xecdde8, sun: 0xfff2e4, sunI: 0.9, hemiS: 0xe2eaf6, hemiG: 0x6a8256, hemiI: 0.62, dir: [-0.45, 0.78, 0.42], near: 30, far: 150 },
      ground: 0x7d9c58, hideBase: true, hideGround: true, pad: 0x86827a,
    };
  };
  LOBBY_PIC.sakura = (c, w, h) => {
    const A = LobbyArt; A.sky(c, w, h, ['#86b8e6', '#c6d6f0', '#f6dde6']);
    c.fillStyle = 'rgba(255,255,255,0.75)'; for (const [x, y, r] of [[0.15, 0.18, 9], [0.22, 0.16, 12], [0.3, 0.19, 8], [0.6, 0.12, 10], [0.68, 0.1, 13], [0.76, 0.13, 9]]) { c.beginPath(); c.arc(w * x, h * y, r, 0, TAU); c.fill(); }
    A.hill(c, w, h, h * 0.52, 5, '#b8c0dc', 31); A.hill(c, w, h, h * 0.58, 5, '#9ab49e', 32);
    let R = mulberry32(8); c.fillStyle = '#f0b8cc'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(R() * w, h * (0.52 + R() * 0.1), 2 + R() * 2, 0, TAU); c.fill(); }
    c.fillStyle = '#7da35a'; c.fillRect(0, h * 0.64, w, h);
    // 연못
    const px = w * 0.72, py = h * 0.76; c.fillStyle = '#c6d4ec'; c.beginPath(); c.ellipse(px, py, w * 0.2, h * 0.07, 0, 0, TAU); c.fill();
    // 아치 다리: 디딤판(갈색) · 붉은 난간과 기둥 · 물에 비친 모습(납작하게 · 엷게)
    const bx0 = px - w * 0.17, bw = w * 0.34, arc = (u, k) => py - 2 - k * Math.sin(u * Math.PI) * h * 0.11;
    const draw = (k, a) => { c.globalAlpha = a; c.lineWidth = 3; c.strokeStyle = '#8a5a3a'; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(bx0 + bw * i / 20, arc(i / 20, k)); c.stroke(); c.lineWidth = 1.6; c.strokeStyle = '#b4412e'; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(bx0 + bw * i / 20, arc(i / 20, k) - k * h * 0.075); c.stroke(); for (let i = 1; i < 8; i++) { const x = bx0 + bw * i / 8; c.beginPath(); c.moveTo(x, arc(i / 8, k)); c.lineTo(x, arc(i / 8, k) - k * h * 0.075); c.stroke(); } };
    draw(-0.4, 0.3); draw(1, 1); c.globalAlpha = 1;
    // 꽃나무 (오른쪽 뒤 · 왼쪽)
    const tree = (x, y, s) => { c.fillStyle = '#4a3832'; c.fillRect(x - 2 * s, y - h * 0.22 * s, 4 * s, h * 0.22 * s); R = mulberry32((x * 7) | 0); for (let i = 0; i < 26; i++) { c.fillStyle = ['#f7c8d8', '#f2a9c4', '#fde4ec', '#e68fb0'][i % 4]; c.beginPath(); c.arc(x + (R() - 0.5) * w * 0.2 * s, y - h * (0.22 + R() * 0.2) * s, (5 + R() * 6) * s, 0, TAU); c.fill(); } };
    tree(w * 0.86, h * 0.66, 1.2); tree(w * 0.12, h * 0.68, 1.0); tree(w * 0.42, h * 0.6, 0.6);
    // 돌등
    c.fillStyle = '#9a968c'; const lx = w * 0.28, ly = h * 0.8; c.fillRect(lx - 2, ly - 18, 4, 14); c.fillRect(lx - 6, ly - 6, 12, 4); c.beginPath(); c.moveTo(lx - 9, ly - 22); c.lineTo(lx + 9, ly - 22); c.lineTo(lx, ly - 29); c.fill(); A.glow(c, lx, ly - 19, 7, 'rgba(255,190,110,0.9)');
    // 꽃잎
    R = mulberry32(19); for (let i = 0; i < 60; i++) { c.fillStyle = ['#ffffff', '#ffd0e0', '#f8b4cc'][i % 3]; c.beginPath(); c.ellipse(R() * w, R() * h, 1.8, 1, R() * 3, 0, TAU); c.fill(); }
    A.figure(c, w, h);
  };
})();
