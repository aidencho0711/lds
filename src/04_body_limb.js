// ============================================================
// 04_body_limb.js — 초대규모 1부: 사실적인 팔·손 (가까운 캐릭터 · 로비 · 창고 · 1인칭)
//  모양: MakeHuman(CC0) 팔·손을 tools/human_bake_limb.js 로 게임 뼈대(A 자세)에 맞춰 구운 c/limb.*.bin — 얼굴(c/head.*.bin)과 같이 로비가 뜬 뒤 늦게 받음
//   팔 길이·손 위치는 게임 뼈대 그대로, 굵기·생김은 지역 × 성별 섞기(얼굴과 같은 비율) · 여성 손은 조금 작게
//  손가락: 손마다 15마디 뼈(엄지·검지·중지·약지·소지 × 3)를 이 메시를 켤 때만 손 뼈 아래 붙이고, 예전 손가락 뼈(idx·fin·thumb 2마디씩)의
//   각도를 그려지기 직전(onBeforeRender)에 옮겨 받는다 — 손가락 자세를 정하는 코드(04_motion.js FING · setFingers 등)는 그대로
//   약지·소지는 중지를 조금 더 굽혀 따라가고, 끝마디는 가운데 마디의 70% (힘줄이 같이 당김)
//  피부·손톱·손바닥·마디 주름은 셰이더(질감 없음, 얼굴과 같은 감싸는 빛) · 장갑을 끼면 같은 메시에 장갑 칠(1.4mm 부풀림)
//  몸 정밀 메시는 팔 피부·손 색인을 뺀 판(cutBody)으로 — 소매가 있으면 소매 아래(가장자리 3.5cm 안쪽부터)만 그림
// ============================================================
const Limb = (() => {
  // ---------- 데이터 받기 ----------
  let D = null, loading = null, failed = false;
  const listeners = [];
  function load() {
    const A = Face.assets;
    if (D || loading || failed || !A || !A.limb || typeof fetch !== 'function') return loading;
    loading = fetch(A.limb).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then((buf) => {
      D = parse(buf); loading = null; for (const f of listeners.splice(0)) try { f(); } catch (e) { console.error(e); }
    }).catch((e) => { failed = true; loading = null; console.warn('팔·손 데이터를 받지 못함 — 예전 손으로', e && e.message); });
    return loading;
  }
  const onReady = (f) => { if (D) f(); else listeners.push(f); };
  function parse(buf) {
    const dv = new DataView(buf); if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'LDL1') throw new Error('팔 데이터 형식이 다름');
    const n = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n;
    const A = (T, e) => new T(buf, base + e[0], e[1]);
    const T = {}; for (const t of H.targets) T[t.n] = { idx: new Uint16Array(buf, base + t.i, t.c), d: new Int16Array(buf, base + t.d, t.c * 3), s: t.s };
    const d = { H, nP: H.nP, pos: A(Float32Array, H.buf.pos), idx: A(Uint16Array, H.buf.idx), bw: A(Uint8Array, H.buf.bw), att: A(Uint8Array, H.buf.att), sq: A(Uint16Array, H.buf.s), T };
    // 정점마다: 팔 위치 s(m) · 마디(0 팔 · 0.5 손바닥 · 1~3 손가락 마디 — 반장갑 칠) · 손 무게(여성 손 크기 줄일 때)
    d.s = new Float32Array(d.nP); d.seg = new Float32Array(d.nP); d.wh = new Float32Array(d.nP);
    for (let i = 0; i < d.nP; i++) {
      d.s[i] = d.sq[i] / 10000 - 0.1; const b = d.bw[i * 8]; d.seg[i] = b >= 5 ? ((b - 5) % 3) + 1 : b === 4 ? 0.5 : 0;
      let w = 0; for (let k = 0; k < 4; k++) if (d.bw[i * 8 + k] >= 4) w += d.bw[i * 8 + 4 + k] / 255; d.wh[i] = w;
    }
    d.fb = H.fb.map(([nm, p, v, q, rc]) => ({ n: nm, p, v, q, rc }));
    return d;
  }

  // ---------- 모양 (지역 × 성별 · 얼굴과 같은 비율) ----------
  const HAND_F = 0.9;   // 여성 손 크기 (같은 키 기준 — MakeHuman 남녀 평균 비교 약 0.87~0.9)
  const shapeKey = (f) => f.mix.join(',') + '|' + f.g;
  const GEO = new Map(), GEO_MAX = 12;
  const mirQ = (q) => new THREE.Quaternion(q.x, -q.y, -q.z, q.w);
  // 손가락 뼈 쉬는 자세 (손 크기 hs) → 바인드 역행렬 (양손)
  function fingerBind(hs) {
    const BP = Body.bindPose(), out = { L: [], R: [] };
    for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
      const W = {}, m = new THREE.Matrix4(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      for (const b of D.fb) {
        p.set(b.v[0] * hs * s, b.v[1] * hs, b.v[2] * hs); const q = new THREE.Quaternion(b.q[0], b.q[1], b.q[2], b.q[3]);
        m.compose(p, s > 0 ? q : mirQ(q), one);
        const pw = b.p === 'hand' ? BP.M['hand' + k] : W[b.p]; W[b.n] = pw.clone().multiply(m);
        out[k].push({ n: b.n, pos: p.clone(), q: s > 0 ? q : mirQ(q), inv: W[b.n].clone().invert() });
      }
    }
    return out;
  }
  // 가장자리 정점(한 삼각형만 쓰는 모서리) → 그 이웃 2겹까지: 어깨 관절(Msh 위치) 쪽으로 28% · 14% · 5%
  let EDGE = null;
  function tuck(P, I, n, Msh) {
    if (!EDGE) {
      const cnt = new Map(), key = (a, b) => (a < b ? a * 65536 + b : b * 65536 + a);
      for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const e = key(I[i + k], I[i + (k + 1) % 3]); cnt.set(e, (cnt.get(e) || 0) + 1); }
      const ring = new Int8Array(n).fill(-1);
      for (const [e, c] of cnt) if (c === 1) { const a = Math.floor(e / 65536), b = e % 65536; if (D.s[a] < 0.3) ring[a] = 0; if (D.s[b] < 0.3) ring[b] = 0; }
      for (let r = 1; r <= 2; r++) for (let i = 0; i < I.length; i += 3) for (let k = 0; k < 3; k++) { const a = I[i + k], b = I[i + (k + 1) % 3]; if (ring[a] === r - 1 && ring[b] < 0) ring[b] = r; if (ring[b] === r - 1 && ring[a] < 0) ring[a] = r; }
      EDGE = ring;
    }
    const jx = Msh.elements[12], jy = Msh.elements[13], jz = Msh.elements[14], K = [0.28, 0.14, 0.05];
    for (let i = 0; i < n; i++) { const r = EDGE[i]; if (r < 0) continue; const k = K[r], o = i * 3; P[o] += (jx - P[o]) * k; P[o + 1] += (jy - P[o + 1]) * k; P[o + 2] += (jz - P[o + 2]) * k; }
  }
  function geometry(f) {
    const key = shapeKey(f); let g = GEO.get(key);
    if (g) { GEO.delete(key); GEO.set(key, g); return g; }
    const n = D.nP, P = new Float32Array(D.pos);
    const add = (name, w) => { const t = D.T[name]; if (!t || !w) return; const { idx, d, s } = t, k = w * s; for (let i = 0; i < idx.length; i++) { const o = idx[i] * 3, j = i * 3; P[o] += d[j] * k; P[o + 1] += d[j + 1] * k; P[o + 2] += d[j + 2] * k; } };
    ['african', 'asian', 'caucasian'].forEach((r, i) => { add(r + '-male', f.mix[i] * f.g); add(r + '-female', f.mix[i] * (1 - f.g)); });
    // 손 크기: 손 뼈 원점 기준으로 줄임 (손 무게만큼 — 손목에서 이어짐)
    const hs = 1 + (HAND_F - 1) * (1 - f.g), Mh = Body.bindPose().M.handL, Mi = Mh.clone().invert(), v = new THREE.Vector3();
    if (hs !== 1) for (let i = 0; i < n; i++) { const w = D.wh[i]; if (w <= 0) continue; v.fromArray(P, i * 3).applyMatrix4(Mi).multiplyScalar(1 + (hs - 1) * w).applyMatrix4(Mh); v.toArray(P, i * 3); }
    // 팔 윗가장자리(어깨 · 겨드랑이)를 어깨 관절 쪽으로 조금 집어넣음 — 민소매에서 가장자리가 몸통 옷 속으로 들어가 이음매가 안 보이게
    const I = D.idx; tuck(P, I, n, Body.bindPose().M.shL);
    // 법선 (왼팔)
    const N = new Float32Array(n * 3);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      for (const q of [a, b, c]) { N[q] += nx; N[q + 1] += ny; N[q + 2] += nz; }
    }
    for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
    // 양팔: 오른팔 = x 뒤집기 (감김 방향도 뒤집음) · 뼈 번호: 0 가슴, 1~19 왼쪽, 20~38 오른쪽
    const pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), si = new Uint16Array(n * 8), sw = new Float32Array(n * 8), at = new Uint8Array(n * 8), ls = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) for (let side = 0; side < 2; side++) {
      const j = i + side * n, sx = side ? -1 : 1;
      pos[j * 3] = P[i * 3] * sx; pos[j * 3 + 1] = P[i * 3 + 1]; pos[j * 3 + 2] = P[i * 3 + 2];
      nor[j * 3] = N[i * 3] * sx; nor[j * 3 + 1] = N[i * 3 + 1]; nor[j * 3 + 2] = N[i * 3 + 2];
      for (let k = 0; k < 4; k++) { const b = D.bw[i * 8 + k]; si[j * 4 + k] = side && b ? b + 19 : b; sw[j * 4 + k] = D.bw[i * 8 + 4 + k] / 255; at[j * 4 + k] = D.att[i * 4 + k]; }
      ls[j * 2] = D.s[i]; ls[j * 2 + 1] = D.seg[i];
    }
    const idx = new Uint16Array(I.length * 2); idx.set(I);
    for (let i = 0; i < I.length; i += 3) { idx[I.length + i] = I[i] + n; idx[I.length + i + 1] = I[i + 2] + n; idx[I.length + i + 2] = I[i + 1] + n; }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    g.setAttribute('aat', new THREE.BufferAttribute(at, 4, true)); g.setAttribute('als', new THREE.BufferAttribute(ls, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    // 자세에 따라 팔이 바인드 자리 밖으로 나가므로 몸과 같은 넉넉한 경계구
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
    g.userData = { hs, bind: fingerBind(hs), cut: new Map(), n };
    GEO.set(key, g);
    while (GEO.size > GEO_MAX) { const k = GEO.keys().next().value, o = GEO.get(k); GEO.delete(k); for (const c of o.userData.cut.values()) c.dispose(); o.dispose(); }
    return g;
  }
  // 소매 아래만: 삼각형의 가장 먼 점이 from - 3.5cm 아래면 그림 (from = 소매 끝 · 0 = 민소매)
  function cut(g, from) {
    if (from <= 0) return g;
    const k = Math.round(from * 100); let c = g.userData.cut.get(k); if (c) return c;
    const I = g.index.array, S = g.attributes.als.array, lim = from - 0.035, out = [];
    for (let i = 0; i < I.length; i += 3) if (Math.max(S[I[i] * 2], S[I[i + 1] * 2], S[I[i + 2] * 2]) >= lim) out.push(I[i], I[i + 1], I[i + 2]);
    c = new THREE.BufferGeometry(); for (const a in g.attributes) c.setAttribute(a, g.attributes[a]);
    c.setIndex(new THREE.BufferAttribute(new Uint16Array(out), 1)); c.boundingSphere = g.boundingSphere; c.userData = g.userData;
    g.userData.cut.set(k, c); return c;
  }

  // ---------- 재질 ----------
  //  피부: 얼굴과 같은 바탕 · 손바닥(어두운 피부일수록 밝음) · 손가락 마디 붉은 기와 주름 · 손톱(분홍 바탕 · 반들) · 손가락 사이 그늘(구운 가림)
  //  장갑: uGlove.x 켜짐 · y 반장갑(손바닥·첫마디만) · z 전술(손등 보호대 색) — 손목(s 0.535)부터
  const LIMB_FRAG = `
  vec3 q = vBP; vec3 sk = uSkin; float lum = dot(sk, vec3(0.3, 0.55, 0.15));
  float nail = vAT.x, palm = vAT.y, crease = vAT.z, occ = vAT.w;
  float mott = ldN3(q * 160.0) * 0.6 + ldN3(q * 420.0) * 0.4;
  vec3 col = sk * (0.955 + 0.09 * mott);
  vec3 palmC = mix(sk * vec3(1.05, 0.94, 0.91), vec3(0.8, 0.62, 0.55) * (0.85 + 0.25 * lum), smoothstep(0.6, 0.22, lum) * 0.72);
  col = mix(col, palmC, palm * 0.85);
  float lineN = ldN3(vec3(q.x * 2600.0, q.y * 420.0, q.z * 2600.0));
  col *= mix(vec3(1.0), vec3(1.05, 0.9, 0.88), crease * (1.0 - palm) * 0.4 * (0.4 + 0.6 * lum));
  col *= 1.0 - crease * (0.1 + 0.18 * palm) * smoothstep(0.3, 0.75, lineN);
  vec3 nailC = mix(sk, vec3(0.95, 0.79, 0.75), 0.62) * (1.0 + 0.04 * mott);
  col = mix(col, nailC, nail * 0.92);
  col *= mix(1.0, 0.62, occ);
  ldRough = 0.56 - 0.38 * nail + 0.07 * palm;
  float fw = length(fwidth(q)) * 1200.0;
  ldBump = (ldN3(q * 1300.0) - 0.5) * 0.28 * (1.0 - smoothstep(0.4, 1.2, fw)) + (mott - 0.5) * 0.3 - crease * (0.3 + 0.7 * lineN) * 0.9 + nail * 0.3;
  ldBump *= 0.0004;
  // 장갑: 손목(s 0.50)부터 · 손목 조임 단(0.50~0.545, 단 색) · 전술 장갑은 손등 마디 위 보호대(손등 쪽 · 손바닥 뼈 구간 0.60~0.66)
  float gm = uGlove.x * step(0.5, vLS.x) * (uGlove.y > 0.5 ? step(vLS.y, 1.2) : 1.0);
  if (gm > 0.5) {
    float kn = ldN3(q * 700.0) * 0.6 + ldN3(q * 2200.0) * 0.4;
    vec3 gc = uGloveC * (0.95 + 0.07 * kn);
    float cuff = smoothstep(0.55, 0.54, vLS.x);
    gc = mix(gc, uCuffC, cuff);
    float pad = uGlove.z * step(vLS.y, 0.6) * smoothstep(0.35, 0.15, palm) * smoothstep(0.6, 0.61, vLS.x) * smoothstep(0.665, 0.655, vLS.x);
    gc = mix(gc, uPadC, pad);
    col = gc * mix(1.0, 0.72, occ) * (1.0 - 0.12 * palm * (1.0 - cuff)); ldRough = 0.78 - 0.1 * pad;
    ldBump = ((kn - 0.5) * 0.12 - crease * 0.5 + pad * 0.6 + cuff * 0.3) * 0.0004;
  }
  diffuseColor.rgb = col;
`;
  function material() {
    const env = typeof Models !== 'undefined' ? Models.env : null;
    const m = new THREE.MeshStandardMaterial({ roughness: 0.56, metalness: 0, envMap: env || null, envMapIntensity: 0.22 });
    m.skinning = true;
    const U = { uSkin: { value: new THREE.Color() }, uGlove: { value: new THREE.Vector3() }, uGloveC: { value: new THREE.Color() }, uCuffC: { value: new THREE.Color() }, uPadC: { value: new THREE.Color() } };
    m.userData.U = U;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U); sh.uniforms.uFogMax = Body.fogMax;
      sh.vertexShader = 'attribute vec4 aat;\nattribute vec2 als;\nuniform vec3 uGlove;\nvarying vec3 vBP;\nvarying vec4 vAT;\nvarying vec2 vLS;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vBP = position; vAT = aat; vLS = als;\n float gw = uGlove.x * smoothstep(0.49, 0.5, als.x) * (uGlove.y > 0.5 ? step(als.y, 1.2) : 1.0);\n float gpad = uGlove.z * smoothstep(0.6, 0.61, als.x) * smoothstep(0.665, 0.655, als.x) * step(als.y, 0.6) * smoothstep(0.35, 0.15, aat.y);\n transformed += normal * gw * (0.0014 + 0.0016 * smoothstep(0.55, 0.54, als.x) + 0.0022 * gpad);');
      sh.fragmentShader = 'uniform vec3 uSkin, uGlove, uGloveC, uCuffC, uPadC; uniform float uFogMax;\nvarying vec3 vBP;\nvarying vec4 vAT;\nvarying vec2 vLS;\n' + Face.kit.NOISE + sh.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', Face.kit.lights())
        .replace('#include <color_fragment>', 'float ldRough = 0.56; float ldBump = 0.0;\n{' + LIMB_FRAG + '}')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ldRough, 0.15, 0.95);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal = ldPerturb( -vViewPosition, normal, vec2( dFdx( ldBump ), dFdy( ldBump ) ), faceDirection );')
        .replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, min( fogFactor, uFogMax )'));
    };
    m.customProgramCacheKey = () => 'ldlimb1';
    return m;
  }
  function setMat(m, f, look) {
    const U = m.userData.U, gl = look.gloves && Body.SKINS[look.gloves];
    U.uSkin.value.setHex(f.skin);
    if (gl) {
      U.uGlove.value.set(1, gl.kind === 'fingerless' ? 1 : 0, gl.kind === 'tac' ? 1 : 0);
      U.uGloveC.value.setHex(gl.color); U.uCuffC.value.setHex(gl.cuff !== undefined ? gl.cuff : gl.color).multiplyScalar(gl.cuff !== undefined ? 1 : 0.78); U.uPadC.value.setHex(gl.pad !== undefined ? gl.pad : 0x2a2a2a);
    } else U.uGlove.value.set(0, 0, 0);
  }

  // ---------- 손가락 뼈 (캐릭터마다 한 번 · 손 뼈 아래) ----------
  function fingerBones(B) {
    const out = { L: [], R: [] };
    for (const k of ['L', 'R']) { const by = {}; for (const b of D.fb) { const o = new THREE.Bone(); o.name = b.n + k; by[b.n] = o; (b.p === 'hand' ? B['hand' + k] : by[b.p]).add(o); out[k].push(o); } }
    return out;
  }
  // 예전 손가락 뼈 각도 → 새 마디 (s: 왼손 1 · 오른손 -1)
  const _z = new THREE.Vector3(0, 0, 1), _q = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _e = new THREE.Euler();
  const ang = (b, s) => -s * b.rotation.z;
  function drive(B, FBn, bind, k, s) {
    const R = Body.REST['thumb1' + k], fb = D.fb;
    const i1 = ang(B['idx1' + k], s), i2 = ang(B['idx2' + k], s), m1 = ang(B['fin1' + k], s), m2 = ang(B['fin2' + k], s), t2 = ang(B['thumb2' + k], s);
    const A = [0, t2, 0.8 * t2, i1, i2, 0.7 * i2, m1, m2, 0.7 * m2, m1 * 1.04, m2 * 1.03, 0.72 * m2 * 1.03, m1 * 1.08, m2 * 1.05, 0.74 * m2 * 1.05];
    // 엄지 첫 마디: 예전 thumb1 이 쉬는 자세에서 돈 만큼(손 기준) 그대로
    _qr.setFromEuler(_e.set(R[0], R[1], R[2])).invert(); _q.copy(B['thumb1' + k].quaternion).multiply(_qr);
    for (let j = 0; j < 15; j++) {
      const o = FBn[j], bd = bind[j];
      if (j === 0) o.quaternion.copy(_q).multiply(bd.q);
      else o.quaternion.copy(bd.q).multiply(_qr.setFromAxisAngle(_z, -s * (A[j] - fb[j].rc)));
      o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    }
  }

  // ---------- 캐릭터에 붙이기 ----------
  //  inst: { B: 뼈 이름 → 뼈 } · from: 소매 끝(0 = 민소매, 0.5 = 긴소매 → 손목·손만) · 반환 { mesh, dispose() }
  function make(inst, look, from) {
    if (!D) return null;
    const f = Face.resolve(look), g0 = geometry(f), bind = g0.userData.bind, B = inst.B;
    const FBn = inst.fingers || (inst.fingers = fingerBones(B));
    for (const k of ['L', 'R']) FBn[k].forEach((o, j) => { o.position.copy(bind[k][j].pos); o.quaternion.copy(bind[k][j].q); });
    const BP = Body.bindPose(), BI = Body.BI, bones = [B.chest], inv = [BP.inv[BI.chest]];
    for (const k of ['L', 'R']) {
      for (const n of ['clav', 'sh', 'el', 'hand']) { bones.push(B[n + k]); inv.push(BP.inv[BI[n + k]]); }
      FBn[k].forEach((o, j) => { bones.push(o); inv.push(bind[k][j].inv); });
    }
    const skel = new THREE.Skeleton(bones, inv), mat = material(); setMat(mat, f, look);
    const m = new THREE.SkinnedMesh(cut(g0, from), mat); m.bind(skel, new THREE.Matrix4()); m.castShadow = true; m.receiveShadow = false; m.name = 'limb';
    let fr = -1;
    m.onBeforeRender = (r) => {
      const n = r.info.render.frame; if (n === fr) return; fr = n;
      drive(B, FBn.L, bind.L, 'L', 1); drive(B, FBn.R, bind.R, 'R', -1); skel.update();
    };
    return { mesh: m, dispose() { if (m.parent) m.parent.remove(m); mat.dispose(); skel.dispose(); } };
  }
  // 몸 정밀 메시에서 사실 얼굴(머리·목) · 사실 팔(팔 피부·손)이 맡은 부분을 뺀 판 — 속성은 공유, 색인만
  //  04_body.js geometry 가 headI(머리·목 끝) · handI(팔 피부·손 끝)를 적어 둠: [0, headI) 머리·목 · [headI, handI) 팔 피부·손
  const CUTS = new WeakMap();
  function cutBody(g, face, limb) {
    const hI = g.userData.headI || 0, aI = g.userData.handI || 0;
    if (!limb || !aI) return face ? Face.headless(g) : g;   // 얼굴만: 얼굴 쪽 캐시
    const key = face ? 3 : 2; let c = CUTS.get(g); if (!c) CUTS.set(g, c = {}); if (c[key]) return c[key];
    const I = g.index.array; let idx;
    if (face || !hI) idx = I.subarray(aI);
    else { idx = new (I.constructor)(I.length - (aI - hI)); idx.set(I.subarray(0, hI)); idx.set(I.subarray(aI), hI); }
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]);
    h.setIndex(new THREE.BufferAttribute(idx, 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.userData = g.userData;
    return (c[key] = h);
  }
  let on = true;   // 끄면 예전 팔·손 (성능 비교 · 문제가 생겼을 때)
  return { get on() { return on; }, set on(v) { on = !!v; }, load, onReady, get ready() { return !!D; }, get data() { return D; }, geometry, make, cutBody, HAND_F };
})();
