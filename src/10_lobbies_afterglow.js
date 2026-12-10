// ============================================================
// 10_lobbies_afterglow.js — 로비 화면 「잔광 언덕」 (배틀패스 시즌 2 「AFTERGLOW · 잔광」 무료 15단계 · 슈퍼레어)
//  · 해 질 녘 언덕 꼭대기: 지평선에 반쯤 잠긴 큰 해(가는 구름 띠가 천천히 가로지름) · 금빛→주황→장밋빛→보라→밤 하늘
//    (하늘 셰이더 하나 — 흘러가는 분홍 구름 결 · 해에서 퍼지는 빛줄기 · 위쪽의 첫 별)
//  · 보랏빛으로 겹겹이 물러나는 언덕 실루엣 4겹(골짜기마다 노을 안개) · 먼 능선의 낡은 송신탑(꼭대기 붉은 등 깜빡임) · 해 앞을 지나가는 새 떼
//  · 오른쪽 뒤 외딴 나무(가지에 매단 등불 · 해를 보는 벤치) · 언덕길을 따라 내려가는 등불 기둥(흔들리는 종이 등 · 반짝이는 전구 줄)
//  · 받침 둘레 바람에 흔들리는 금빛 풀 · 떠오르는 불씨와 반딧불 · 받침 가장자리 금빛 고리
//  · 모델·텍스처 모두 코드로 (외부 에셋 없음) · 메시 약 45개 · 점 약 380개(낮음 절반) · 점광원 1개
// ============================================================
(() => {
  const PAL = { gold: 0xffd27a, orange: 0xff8a3d, rose: 0xe0457b, violet: 0x6b3fa0, night: 0x2c2150 };
  const SUN = new THREE.Vector3(0.21, 0.046, -0.977).normalize();   // 해 방향 (캐릭터 오른쪽 뒤 · 지평선에 반쯤 잠김)
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _up = new THREE.Vector3(0, 1, 0);
  const tm = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
  // 정적 조각 합치기: [[geo, Matrix4, 색], …] → 위치·법선·색 BufferGeometry 하나 (그리기 호출 하나)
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
  // 두 점을 잇는 원기둥 (가지·전선용 행렬)
  function seg(a, b) { _v.subVectors(b, a); const len = _v.length(); _q.setFromUnitVectors(_up, _v.normalize()); return [len, new THREE.Matrix4().compose(_s.addVectors(a, b).multiplyScalar(0.5), _q, new THREE.Vector3(1, 1, 1))]; }

  const NOISE = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`;
  // 하늘: 높이별 노을 띠 + 해 둘레 빛 + 흐르는 구름 결 + 해 원반(가로 구름 띠) + 빛줄기 + 첫 별
  const SKY_V = `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SKY_F = `uniform float uT; uniform vec3 uSun; varying vec3 vD;
${NOISE}
void main(){
  vec3 d = normalize(vD); float y = d.y, sd = dot(d, uSun), s = max(sd, 0.0), yy = max(y, 0.0);
  vec3 c = vec3(1.0, 0.80, 0.46);
  c = mix(c, vec3(1.0, 0.53, 0.22), smoothstep(0.0, 0.08, yy));
  c = mix(c, vec3(0.87, 0.27, 0.47), smoothstep(0.06, 0.22, yy));
  c = mix(c, vec3(0.40, 0.24, 0.62), smoothstep(0.18, 0.45, yy));
  c = mix(c, vec3(0.12, 0.09, 0.25), smoothstep(0.42, 0.98, yy));
  float away = 0.5 - sd * 0.5;
  c = mix(c, c * vec3(0.86, 0.66, 1.08), away * 0.7 * (1.0 - smoothstep(0.0, 0.45, yy)));
  float az = atan(d.x, -d.z), saz = atan(uSun.x, -uSun.z);
  // 빛줄기: 해를 중심으로 도는 각도 무늬 (해 위쪽 하늘에만 엷게)
  float ra = atan(y - uSun.y, az - saz);
  float ray = pow(0.5 + 0.5 * sin(ra * 18.0 + sin(ra * 7.0 + uT * 0.15) * 2.0), 3.0) * pow(s, 10.0) * smoothstep(0.02, 0.12, y);
  c += vec3(1.0, 0.66, 0.38) * ray * 0.22;
  c += vec3(1.0, 0.62, 0.30) * (pow(s, 6.0) * 0.32 + pow(s, 48.0) * 0.55) * (1.0 - smoothstep(0.0, 0.6, yy));
  // 구름 결: 가로로 길게 흐름 · 아래(해 가까이)는 금빛, 위는 분홍, 해 반대쪽은 보라
  vec2 q = vec2(az * 2.4 + uT * 0.006, y * 21.0);
  float n = fbm(q + vec2(vn(q * 0.6 + uT * 0.02) * 1.6, 0.0));
  float band = smoothstep(0.5, 0.78, n) * smoothstep(0.025, 0.085, y) * (1.0 - smoothstep(0.24, 0.44, y));
  vec3 cc = mix(vec3(1.0, 0.68, 0.42), vec3(0.96, 0.42, 0.62), smoothstep(0.05, 0.3, y));
  cc = mix(cc, vec3(0.50, 0.30, 0.62), away * 0.75);
  cc += vec3(1.0, 0.78, 0.45) * pow(s, 14.0) * 0.7;
  c = mix(c, cc, band * 0.85);
  // 해 원반: 위는 연한 금, 아래는 주황 · 아래쪽일수록 굵어지는 가는 구름 띠가 천천히 내려감
  float R = 0.088, ang = acos(clamp(sd, -1.0, 1.0)), disc = 1.0 - smoothstep(R - 0.004, R, ang);
  float rel = (y - uSun.y) / R;
  vec3 dc = mix(vec3(1.0, 0.56, 0.26), vec3(1.0, 0.95, 0.74), smoothstep(-1.0, 0.9, rel));
  float gw = clamp(0.12 - rel * 0.42, 0.0, 0.7), k = fract(rel * 4.5 + uT * 0.05);
  float stripe = smoothstep(gw - 0.06, gw, k) - smoothstep(0.94, 1.0, k);
  dc = mix(vec3(0.86, 0.34, 0.50), dc, gw > 0.0 ? clamp(stripe + step(k, 0.0), 0.0, 1.0) : 1.0);
  c = mix(c, dc, disc);
  // 첫 별 (위쪽 · 깜빡임)
  vec2 sg = vec2(az * 40.0, y * 40.0), id = floor(sg); float r = h21(id);
  float st = step(0.975, r) * (1.0 - smoothstep(0.0, 0.11, length(fract(sg) - 0.5))) * smoothstep(0.32, 0.62, y) * (0.6 + 0.4 * sin(uT * 2.0 + r * 60.0));
  c += vec3(1.0, 0.95, 0.9) * st;
  c += (h21(gl_FragCoord.xy) - 0.5) / 160.0;
  gl_FragColor = vec4(c, 1.0);
}`;
  // 불씨·반딧불: 셰이더 안에서 떠오르고 흔들리고 깜빡임 (매 프레임 CPU 갱신 없음)
  const EMB_V = `attribute float ph; attribute float sz; attribute vec3 col; uniform float uT, uVH; varying vec3 vC; varying float vA;
void main(){
  vec3 p = position; float sp = 0.12 + fract(ph * 13.7) * 0.28;
  p.y = 0.15 + mod(p.y + uT * sp, 5.4);
  p.x += sin(uT * 0.4 + ph * 6.28) * 0.9 + sin(uT * 1.3 + ph * 3.0) * 0.18;
  p.z += cos(uT * 0.33 + ph * 4.1) * 0.8;
  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
  float tw = 0.5 + 0.5 * sin(uT * (1.6 + fract(ph * 7.0) * 3.0) + ph * 40.0);
  vA = tw * tw * smoothstep(0.15, 0.9, p.y) * (1.0 - smoothstep(4.6, 5.5, p.y)); vC = col;
  gl_PointSize = clamp(sz * projectionMatrix[1][1] * uVH * 0.5 / max(0.2, -mv.z), 1.0, 40.0);
}`;
  const EMB_F = `uniform sampler2D map; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.rgb * vA, t.a * vA); }`;

  // 언덕 실루엣: 한 겹 = 뒤쪽 반원(±118°) 띠 · 꼭대기 → 안개 → 바닥 세 줄 꼭짓점 색
  function hillLayer(R, base, amp, seed, col, haze, rim) {
    const Rn = mulberry32(seed), ph = [Rn() * 6, Rn() * 6, Rn() * 6, Rn() * 6], cols = 120, A0 = -2.06, A1 = 2.06;
    const H = (a) => base + amp * (0.5 * Math.sin(a * 2.1 + ph[0]) + 0.3 * Math.sin(a * 5.3 + ph[1]) + 0.14 * Math.sin(a * 11.7 + ph[2]) + 0.06 * Math.sin(a * 23 + ph[3]));
    const P = [], C = [], I = [], cT = new THREE.Color(), cM = new THREE.Color(), cB = new THREE.Color(), hz = new THREE.Color(), saz = Math.atan2(SUN.x, -SUN.z);
    for (let i = 0; i <= cols; i++) {
      const a = lerp(A0, A1, i / cols), x = Math.sin(a) * R, z = -Math.cos(a) * R, h = H(a), near = Math.max(0, Math.cos(a - saz)) ** 10;
      hz.setHex(haze[1]).lerp(_c.setHex(haze[0]), near);
      cT.setHex(col).lerp(_c.setHex(PAL.gold), near * rim); cM.copy(cT).lerp(hz, 0.55); cB.copy(hz);
      P.push(x, h, z, x, h - amp * 0.35 - 4, z, x, -45, z); C.push(cT.r, cT.g, cT.b, cM.r, cM.g, cM.b, cB.r, cB.g, cB.b);
      if (i < cols) { const k = i * 3; I.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.renderOrder = -0.4;
    return { m, H };
  }
  // 언덕 꼭대기 땅: 가운데는 평평 · 능선(반지름 약 7m) 너머로 골짜기까지 떨어짐
  function hgt(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x), rc = 7.6 + 1.4 * Math.sin(a * 2 + 0.7) + 0.7 * Math.sin(a * 5 + 2.1) + 10 * Math.exp(-((a + 0.99) ** 2) / 0.05);   // 오른쪽 뒤로 뻗은 등성이 (등불 길 · 나무)
    const bump = r > 2.6 ? Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.8 - x * 0.3) * 0.09 * Math.min(1, (r - 2.6) / 2) : 0;
    return bump - (r > rc ? 0.1 * Math.pow(r - rc, 1.4) : 0);
  }
  function terrain() {
    const RAD = [0, 1.2, 2.4, 3.2, 4, 5, 6, 7, 8, 9.5, 11, 13, 16, 20, 25, 32, 42, 56, 75, 100, 140], AS = 72, P = [], C = [], I = [];
    const g0 = new THREE.Color(0xb48a46), g1 = new THREE.Color(0x8a5634), d0 = new THREE.Color(0x553248), d1 = new THREE.Color(0x3a2242);
    for (let j = 0; j < RAD.length; j++) for (let i = 0; i < AS; i++) {
      const a = i / AS * TAU, r = RAD[j], x = Math.cos(a) * r, z = Math.sin(a) * r, y = hgt(x, z), n = 0.5 + 0.5 * Math.sin(x * 1.3 + Math.sin(z * 0.7) * 2) * Math.cos(z * 1.1 - x * 0.4);
      _c.copy(g1).lerp(g0, n); if (r > 7) _c.lerp(d0,clamp((r - 7) / 6, 0, 1)); if (r > 14) _c.lerp(d1, clamp((r - 14) / 20, 0, 1));
      P.push(x, y, z); C.push(_c.r, _c.g, _c.b);
      if (j > 0) { const a0 = (j - 1) * AS + i, a1 = (j - 1) * AS + (i + 1) % AS, b0 = j * AS + i, b1 = j * AS + (i + 1) % AS; I.push(a0, a1, b0, a1, b1, b0); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; return m;
  }
  // 바람에 흔들리는 풀 (인스턴스 · 꼭짓점 셰이더에서 흔듦)
  function swayMat(U, opts) {
    const m = new THREE.MeshBasicMaterial(Object.assign({ vertexColors: true, side: THREE.DoubleSide }, opts));
    m.onBeforeCompile = (sh) => { sh.uniforms.uT = U; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat hh = max(position.y, 0.0); vec4 ip = instanceMatrix[3];\ntransformed.x += (sin(uT * 1.7 + ip.x * 0.9 + ip.z * 0.6) * 0.6 + sin(uT * 3.1 + ip.x * 1.7) * 0.22) * hh * hh * 0.5;\ntransformed.z += cos(uT * 1.3 + ip.z * 1.1) * hh * hh * 0.18;'); };
    return m;
  }
  function grass(U, n) {
    // 풀잎 하나: 세 마디로 가늘어지며 살짝 휨 · 밑동 어두운 보라 → 끝 금빛
    const P = [-0.03, 0, 0, 0.03, 0, 0, -0.022, 0.4, 0.02, 0.022, 0.4, 0.02, -0.011, 0.75, 0.06, 0.011, 0.75, 0.06, 0, 1, 0.12];
    const cs = [0x2e1a2a, 0x2e1a2a, 0x8a5a34, 0x8a5a34, 0xd89a48, 0xd89a48, 0xffd27a], C = []; for (const h of cs) { _c.setHex(h); C.push(_c.r, _c.g, _c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6]);
    const im = new THREE.InstancedMesh(g, swayMat(U), n), R = mulberry32(915);
    let k = 0;
    while (k < n) {
      const a = R() * TAU, r = 2.5 + Math.pow(R(), 0.8) * 7.5, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 0.3 && Math.abs(x) < 2.2) continue;   // 카메라와 캐릭터 사이엔 두지 않음
      const h = (0.35 + R() * 0.45) * (r < 3 ? 0.7 : 1);
      im.setMatrixAt(k, tm(x, hgt(x, z) - 0.02, z, 0, R() * TAU, (R() - 0.5) * 0.3, 1, h, 1)); _c.setHSL(0.08 + R() * 0.05, 0.6, 0.45 + R() * 0.25); im.setColorAt(k, _c); k++;
    }
    im.frustumCulled = false; return im;
  }
  // 종이 등: 둥근 몸통(빛) + 위·아래 나무 마개와 매단 끈 · 흔들림은 매단 점(그룹 원점) 기준
  function lanternKit(glow) {
    const prof = [[0.03, -0.24], [0.12, -0.2], [0.18, -0.1], [0.195, 0], [0.18, 0.1], [0.12, 0.2], [0.03, 0.24]].map(([r, y]) => new THREE.Vector2(r, y));
    const body = new THREE.LatheGeometry(prof, 12), cap = merge([[new THREE.CylinderGeometry(0.075, 0.09, 0.06, 8), tm(0, -0.27, 0), 0x2a1a14], [new THREE.CylinderGeometry(0.09, 0.075, 0.06, 8), tm(0, 0.27, 0), 0x2a1a14], [new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4), tm(0, 0.48, 0), 0x1a1210], [new THREE.CylinderGeometry(0.02, 0.012, 0.12, 5), tm(0, -0.36, 0), 0xa8452f]]);
    const capM = new THREE.MeshLambertMaterial({ vertexColors: true }), list = [];
    return {
      list,
      make(col, sc = 1) {
        const g = new THREE.Group(), base = new THREE.Color(col), mat = new THREE.MeshBasicMaterial({ color: col });
        const b = new THREE.Mesh(body, mat); b.position.y = -0.66 * sc; b.scale.setScalar(sc); g.add(b);
        const c = new THREE.Mesh(cap, capM); c.position.y = -0.66 * sc; c.scale.setScalar(sc); g.add(c);
        const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); h.scale.setScalar(1.5 * sc); h.position.y = -0.66 * sc; g.add(h);
        const L = { g, mat, base, h, ph: Math.random() * TAU, f: 1.1 + Math.random() * 0.6, sc }; list.push(L); return g;
      },
      update(t) { for (const L of list) { L.g.rotation.z = Math.sin(t * L.f + L.ph) * 0.1; L.g.rotation.x = Math.sin(t * L.f * 0.77 + L.ph * 1.7) * 0.07; const k = 0.86 + 0.1 * Math.sin(t * 7.3 + L.ph) * Math.sin(t * 3.1 + L.ph * 2) + 0.04 * Math.sin(t * 1.3 + L.ph); L.mat.color.copy(L.base).multiplyScalar(k); L.h.material.opacity = 0.55 + 0.35 * k * k; L.h.scale.setScalar((1.35 + 0.25 * k) * L.sc); } },
    };
  }

  LOBBIES.afterglow.desc = '해 질 녘 언덕 · 지평선에 걸린 큰 해 · 흔들리는 등불 · 금빛 풀 · 떠오르는 불씨';
  LOBBY_FX.afterglow = (sc, o) => {
    const root = new THREE.Group(), U = { value: 0 }, low = SETTINGS.quality === 'low', glow = o.glowTex(), upd = [];
    // ── 하늘 (기본 하늘 공 안쪽에 덮음)
    const skyM = new THREE.ShaderMaterial({ uniforms: { uT: U, uSun: { value: SUN } }, vertexShader: SKY_V, fragmentShader: SKY_F, side: THREE.BackSide, depthWrite: false, fog: false });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 24), skyM); sky.renderOrder = -0.5; sky.frustumCulled = false; root.add(sky);
    // ── 언덕 실루엣 4겹 (먼 쪽일수록 밝고 뿌옇게 · 가까울수록 짙은 보라)
    const HZ = [0xffa868, 0xe0708a];
    const L4 = hillLayer(175, 7, 13, 41, 0xc8668a, HZ, 0.55), L3 = hillLayer(128, 3, 11, 42, 0x9a4a86, HZ, 0.4), L2 = hillLayer(88, 0.5, 9, 43, 0x6a3480, [0xd8706e, 0xb85a84], 0.3), L1 = hillLayer(56, -2.5, 6, 44, 0x3e2052, [0xb05a6a, 0x8a4472], 0.22);
    for (const L of [L4, L3, L2, L1]) root.add(L.m);
    // ── 먼 능선의 낡은 송신탑 (격자 선 + 다리 4개 · 꼭대기 붉은 등)
    {
      const a = -0.2, R = 128, bx = Math.sin(a) * R, bz = -Math.cos(a) * R, by = L3.H(a) - 3, H = 17, V = [], leg = (k, y) => { const w = lerp(1.9, 0.35, y / H), s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][k % 4]; return [s[0] * w, y, s[1] * w]; };
      for (let y = 0; y < H - 0.1; y += 2.5) { const y2 = Math.min(H, y + 2.5); for (let k = 0; k < 4; k++) { V.push(...leg(k, y), ...leg(k + 1, y2), ...leg(k + 1, y), ...leg(k, y2), ...leg(k, y2), ...leg(k + 1, y2)); } }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
      const dark = 0x2a1636, mast = new THREE.Group(); mast.position.set(bx, by, bz); mast.rotation.y = 0.4;
      mast.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: dark, fog: false })));
      const parts = []; for (let k = 0; k < 4; k++) { const [len, M] = seg(new THREE.Vector3(...leg(k, 0)), new THREE.Vector3(...leg(k, H))); parts.push([new THREE.CylinderGeometry(0.12, 0.12, len, 4), M, dark]); }
      parts.push([new THREE.CylinderGeometry(0.06, 0.1, 7, 4), tm(0, H + 3.5, 0), dark], [new THREE.BoxGeometry(1.6, 0.25, 0.25), tm(0, H - 1, 0, 0, 0.6), dark], [new THREE.CylinderGeometry(0.5, 0.5, 0.15, 8), tm(0.9, H - 4, 0, 0, 0, 1.4), dark]);
      mast.add(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
      const red = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: 0xff3a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); red.position.y = H + 7; red.scale.setScalar(6); mast.add(red);
      root.add(mast);
      upd.push((dt, t) => { const k = (t % 2.2) < 0.9 ? Math.sin((t % 2.2) / 0.9 * Math.PI) : 0; red.material.opacity = 0.15 + 0.85 * k; red.scale.setScalar(4 + 3 * k); });
    }
    // ── 해 앞을 지나가는 새 떼 (V 자 · 날갯짓) — 꼭짓점만 매 프레임 고침
    {
      const NB = 7, pos = new Float32Array(NB * 6 * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const birds = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x2a1838, side: THREE.DoubleSide, fog: false })); birds.frustumCulled = false; root.add(birds);
      const OFF = [[0, 0, 0], [-1.6, -0.5, 1.2], [1.4, -0.6, 1.4], [-3.1, -1.1, 2.3], [2.9, -1.0, 2.6], [-4.4, -1.6, 3.4], [4.6, -1.5, 3.7]];
      upd.push((dt, t) => {
        const u = (t / 70) % 1, cx = lerp(-70, 85, u), cy = 10 + Math.sin(u * 7) * 1.5, cz = -78;
        for (let b = 0; b < NB; b++) {
          const [ox, oy, oz] = OFF[b], x = cx - Math.abs(ox) * 1.4 - oz * 0.3, y = cy + oy + Math.sin(t * 0.7 + b) * 0.3, z = cz + ox * 1.2, f = Math.sin(t * 6 + b * 1.3) * 0.55, w = 0.9, j = b * 18;
          // 왼날개 · 오른날개 (몸통 앞·뒤 + 날개 끝)
          pos.set([x + 0.35, y, z, x - 0.25, y, z, x, y + f, z - w, x + 0.35, y, z, x - 0.25, y, z, x, y + f, z + w], j);
        }
        g.attributes.position.needsUpdate = true;
      });
    }
    // ── 언덕 꼭대기 땅 · 금빛 풀
    root.add(terrain());
    root.add(grass(U, low ? 450 : 900));
    // ── 받침 가장자리 금빛 고리 (숨 쉬듯 밝아짐)
    const ringM = new THREE.MeshBasicMaterial({ color: PAL.gold, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.33, 0.025, 6, 72), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.205; root.add(ring);
    // ── 외딴 나무 (오른쪽 뒤): 가지를 재귀로 뻗어 한 덩어리로 합침 · 가지 끝마다 잎 뭉치(인스턴스)
    const LK = lanternKit(glow), wood = [], TX = 8.9, TZ = -13.6;
    const tips = [];
    {
      const R = mulberry32(2611), brown = 0x3a2230;
      const grow = (p, dir, len, r, d) => {
        const end = p.clone().addScaledVector(dir, len), [l, M] = seg(p, end); wood.push([new THREE.CylinderGeometry(r * 0.68, r, l * 1.04, 6, 1, true), M, brown]);
        if (d === 0) { tips.push(end); return; }
        const nb = d === 3 ? 3 : 2 + (R() < 0.5 ? 1 : 0);
        for (let i = 0; i < nb; i++) {
          const a = (i / nb) * TAU + R() * 1.2 + d, sp = d === 3 ? 0.75 : 0.6 + R() * 0.3;
          const nd = new THREE.Vector3(dir.x + Math.cos(a) * sp, dir.y * (0.7 + R() * 0.3), dir.z + Math.sin(a) * sp).normalize();
          nd.x -= 0.12; nd.y += 0.08; nd.normalize();   // 캐릭터 쪽(왼쪽)으로 조금 기울어 뻗음
          grow(end, nd, len * (0.62 + R() * 0.15), r * 0.62, d - 1);
        }
      };
      grow(new THREE.Vector3(TX, hgt(TX, TZ) - 0.2, TZ), new THREE.Vector3(-0.12, 1, 0.05).normalize(), 1.9, 0.26, 3);
      // 잎 뭉치: 짙은 자두빛 · 해 쪽 위 가장자리는 노을빛
      const pg = new THREE.IcosahedronGeometry(1, 1), NP = tips.length * 3 + 8, im = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ color: 0xffffff }), NP);
      let k = 0; const ctr = new THREE.Vector3(), LIT = new THREE.Color(0xc8603e); tips.forEach((p) => ctr.add(p)); ctr.multiplyScalar(1 / tips.length);
      for (let i = 0; i < NP; i++) {
        const p = i < tips.length * 3 ? tips[(i / 3) | 0] : ctr, s = i < tips.length * 3 ? 0.34 + R() * 0.32 : 0.75 + R() * 0.3;
        const x = p.x + (R() - 0.5) * 0.9, y = p.y + (R() - 0.3) * 0.55, z = p.z + (R() - 0.5) * 0.9;
        im.setMatrixAt(k, tm(x, y, z, R(), R(), R(), s * 1.2, s * 0.8, s * 1.2));
        const lit = clamp((y - ctr.y) * 0.4 + (x - ctr.x) * 0.15 + 0.3, 0, 1); _c.setHex(0x4a2248).lerp(LIT, lit * 0.55); im.setColorAt(k++, _c);
      }
      im.castShadow = true; root.add(im);
      // 가지에 매단 등불 4개 (아래쪽 가지 끝)
      const low4 = tips.slice().sort((a, b) => (a.y - b.y) + (b.z - a.z) * 0.3).slice(0, 4);
      low4.forEach((p, i) => { const g = LK.make([PAL.gold, PAL.orange, PAL.rose, PAL.gold][i], 0.85); g.position.set(p.x, p.y - 0.05, p.z); root.add(g); });
      // 벤치 (해 쪽을 보고)
      const bx = TX - 2.2, bz = TZ + 1.9, by = hgt(bx, bz), bw = 0x5a3a2a;
      for (let i = 0; i < 3; i++) wood.push([new THREE.BoxGeometry(1.7, 0.05, 0.13), tm(bx, by + 0.45, bz - 0.17 + i * 0.16, 0, 0.25), bw]);
      for (let i = 0; i < 2; i++) wood.push([new THREE.BoxGeometry(1.7, 0.1, 0.04), tm(bx + Math.sin(0.25) * 0.28, by + 0.66 + i * 0.16, bz + 0.28 * Math.cos(0.25), -0.12, 0.25), bw]);
      for (const sx of [-0.72, 0.72]) for (const sz of [-0.2, 0.2]) wood.push([new THREE.BoxGeometry(0.06, 0.45, 0.06), tm(bx + sx * Math.cos(0.25) + sz * Math.sin(0.25), by + 0.22, bz - sx * Math.sin(0.25) + sz * Math.cos(0.25)), 0x2a1a14]);
    }
    // ── 등불 기둥: 언덕길을 따라 나무 쪽으로 내려감 (오른쪽) + 왼쪽 두 개 · 기둥 위 전구 줄
    const POSTS = [[2.5, -5.0, 1], [3.9, -7.0, 1], [5.4, -9.0, 1], [-3.7, -5.6, -1], [-6.3, -7.3, -1]], tops = [];
    const LCOL = [PAL.gold, PAL.orange, PAL.rose, PAL.gold, PAL.orange];
    POSTS.forEach(([x, z, s], i) => {
      const y0 = hgt(x, z), H = 2.55; tops.push(new THREE.Vector3(x, y0 + H - 0.05, z));
      wood.push([new THREE.CylinderGeometry(0.055, 0.075, H, 6), tm(x, y0 + H / 2, z), 0x4a2e22], [new THREE.BoxGeometry(0.62, 0.06, 0.06), tm(x + s * 0.27, y0 + H - 0.22, z), 0x4a2e22], [new THREE.BoxGeometry(0.04, 0.3, 0.04), tm(x + s * 0.1, y0 + H - 0.36, z, 0, 0, s * 0.8), 0x4a2e22]);
      const g = LK.make(LCOL[i]); g.position.set(x + s * 0.52, y0 + H - 0.25, z); root.add(g);
    });
    tops.splice(3, 0, new THREE.Vector3(TX - 0.4, hgt(TX, TZ) + 2.6, TZ + 0.3));   // 오른쪽 줄 끝은 나무 줄기에 묶음
    const wm = new THREE.Mesh(merge(wood), new THREE.MeshLambertMaterial({ vertexColors: true })); wm.castShadow = wm.receiveShadow = true; root.add(wm);
    // 전구 줄: 처진 전선(선 하나) + 작은 전구(인스턴스 · 하나씩 반짝임) + 빛 번짐 점
    {
      const W = [], B = [], pairs = [[0, 1], [1, 2], [2, 3], [4, 5]];
      for (const [a, b] of pairs) { const A = tops[a], Bv = tops[b]; let prev = null; for (let k = 0; k <= 10; k++) { const u = k / 10, p = new THREE.Vector3().lerpVectors(A, Bv, u); p.y -= 0.42 * Math.sin(Math.PI * u); if (prev) W.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); prev = p; if (k > 0 && k < 10) B.push(p.x, p.y - 0.06, p.z); } }
      const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); root.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0x1e1218 })));
      const nB = B.length / 3, bm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), nB), base = [], BC = [PAL.gold, 0xfff0c8, PAL.orange, 0xff9ab8];
      const gp = new Float32Array(B), gc = new Float32Array(nB * 3);
      for (let i = 0; i < nB; i++) { bm.setMatrixAt(i, tm(B[i * 3], B[i * 3 + 1], B[i * 3 + 2])); const c = new THREE.Color(BC[i % 4]); base.push(c); bm.setColorAt(i, c); gc.set([c.r * 0.5, c.g * 0.5, c.b * 0.5], i * 3); }
      root.add(bm);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
      root.add(new THREE.Points(gg, new THREE.PointsMaterial({ size: 0.42, map: glow, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
      upd.push((dt, t) => { for (let i = 0; i < nB; i++) { const k = 0.45 + 0.55 * Math.max(0, Math.sin(t * 1.9 + i * 2.17)) ** 2; _c.copy(base[i]).multiplyScalar(0.35 + 0.75 * k); bm.setColorAt(i, _c); gc[i * 3] = _c.r * 0.55; gc[i * 3 + 1] = _c.g * 0.55; gc[i * 3 + 2] = _c.b * 0.55; } bm.instanceColor.needsUpdate = true; gg.attributes.color.needsUpdate = true; });
    }
    // ── 불씨·반딧불 (셰이더 점)
    {
      const n = low ? 160 : 320, P = new Float32Array(n * 3), ph = new Float32Array(n), sz = new Float32Array(n), col = new Float32Array(n * 3), R = mulberry32(77), EC = [PAL.gold, PAL.orange, 0xffb070, PAL.rose, 0xfff0b0];
      for (let i = 0; i < n; i++) {
        let x, z; do { x = (R() - 0.5) * 26; z = -18 + R() * 19.5; } while (z > -1.8 && Math.abs(x) < 2.6);
        P.set([x, R() * 5.4, z], i * 3); ph[i] = R() * 10; sz[i] = 0.06 + R() * 0.09; _c.setHex(EC[(R() * EC.length) | 0]); col.set([_c.r, _c.g, _c.b], i * 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('ph', new THREE.BufferAttribute(ph, 1)); g.setAttribute('sz', new THREE.BufferAttribute(sz, 1)); g.setAttribute('col', new THREE.BufferAttribute(col, 3));
      const VH = { value: 720 }, m = new THREE.ShaderMaterial({ uniforms: { uT: U, uVH: VH, map: { value: glow } }, vertexShader: EMB_V, fragmentShader: EMB_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const pts = new THREE.Points(g, m); pts.frustumCulled = false; const vs = new THREE.Vector2(); pts.onBeforeRender = (r) => { r.getDrawingBufferSize(vs); VH.value = vs.y; }; root.add(pts);
    }
    // ── 따뜻한 등불 빛 (점광원 하나 · 일렁임)
    const warm = new THREE.PointLight(0xffa04a, 1.1, 11, 2); warm.position.set(4.3, 2.3, -7.6); root.add(warm);
    return {
      root,
      update(dt, t) { U.value = t; LK.update(t); for (const f of upd) f(dt, t); ringM.opacity = 0.45 + 0.3 * Math.sin(t * 1.6); warm.intensity = 0.95 + 0.2 * Math.sin(t * 5.1) * Math.sin(t * 2.3); },
      env: { top: PAL.night, hor: 0xff9a5a, fog: 0xc8707a, sun: 0xffb27a, sunI: 0.95, hemiS: 0xff9e9a, hemiG: 0x3a2244, hemiI: 0.78, dir: [0.62, 0.38, -0.68], near: 24, far: 150 },
      ground: 0x553248, hideBase: true, hideGround: true, pad: 0x4e3a3c,
    };
  };
  LOBBY_PIC.afterglow = (c, w, h) => {
    const A = LobbyArt; A.sky(c, w, h, ['#221a44', '#5b3794', '#c8457e', '#ff8a3d', '#ffd27a']);
    // 해 + 구름 띠
    const sx = w * 0.68, sy = h * 0.6, sr = h * 0.2; A.glow(c, sx, sy, h * 0.6, 'rgba(255,170,90,0.55)');
    const g = c.createLinearGradient(0, sy - sr, 0, sy + sr); g.addColorStop(0, '#fff2c0'); g.addColorStop(1, '#ff8a3d'); c.fillStyle = g; c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fill();
    c.fillStyle = '#d8507e'; for (let i = 0; i < 5; i++) c.fillRect(sx - sr, sy - sr * 0.5 + i * sr * 0.17, sr * 2, 0.8 + i * 0.6);
    c.fillStyle = 'rgba(240,120,150,0.55)'; for (const [x, y, l] of [[0.1, 0.36, 0.3], [0.55, 0.3, 0.35], [0.3, 0.44, 0.22], [0.75, 0.42, 0.2]]) c.fillRect(w * x, h * y, w * l, 1.5);
    A.stars(c, w, h, 22, 15, 0.22);
    // 언덕 4겹
    A.hill(c, w, h, h * 0.62, 5, '#c0607e', 21); A.hill(c, w, h, h * 0.67, 5, '#93457f', 22); A.hill(c, w, h, h * 0.72, 4, '#64327a', 23);
    // 송신탑
    c.strokeStyle = '#2a1636'; c.lineWidth = 1; c.beginPath(); c.moveTo(w * 0.33, h * 0.68); c.lineTo(w * 0.35, h * 0.38); c.lineTo(w * 0.37, h * 0.68); c.stroke(); A.glow(c, w * 0.35, h * 0.37, 4, 'rgba(255,60,60,1)');
    A.hill(c, w, h, h * 0.8, 3, '#3a2046', 24);
    // 외딴 나무 + 등불
    const tx = w * 0.86; c.fillStyle = '#2a1430'; c.fillRect(tx - 2, h * 0.5, 4, h * 0.32); c.beginPath(); c.moveTo(tx, h * 0.56); c.lineTo(tx - w * 0.07, h * 0.44); c.lineTo(tx - w * 0.065, h * 0.45); c.lineTo(tx + 1, h * 0.53); c.fill(); for (const [x, y, r] of [[-0.1, 0.4, 9], [-0.05, 0.33, 11], [0.02, 0.36, 12], [0.07, 0.43, 9], [-0.13, 0.46, 7], [0.0, 0.45, 9]]) { c.beginPath(); c.arc(tx + w * x, h * y, r, 0, TAU); c.fill(); }
    for (const [x, y, col] of [[0.8, 0.56, '#ffd27a'], [0.9, 0.58, '#ff8a3d'], [0.72, 0.62, '#ffd27a'], [0.64, 0.66, '#e0457b'], [0.2, 0.66, '#ffd27a']]) { A.glow(c, w * x, h * y, 7, col); c.fillStyle = col; c.beginPath(); c.arc(w * x, h * y, 1.8, 0, TAU); c.fill(); }
    // 금빛 풀 + 불씨
    const R = mulberry32(5); c.strokeStyle = '#d89a48'; c.lineWidth = 1; for (let i = 0; i < 90; i++) { const x = R() * w, y = h * (0.86 + R() * 0.14); c.globalAlpha = 0.5 + R() * 0.5; c.beginPath(); c.moveTo(x, h); c.lineTo(x + (R() - 0.5) * 4, y); c.stroke(); }
    for (let i = 0; i < 26; i++) { c.globalAlpha = 0.5 + R() * 0.5; A.glow(c, R() * w, h * (0.35 + R() * 0.5), 2.5, '#ffc070'); } c.globalAlpha = 1;
    A.figure(c, w, h, 'rgba(26,14,30,0.9)');
  };
})();
