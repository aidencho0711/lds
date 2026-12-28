// ============================================================
// 02_world_photo.js — 벽 · 땅 사진 재질 (v44.3 훈련장 구석에서 시작 · v45.2 모든 맵 — 땅 · 도로 · 소품은 02_world_photo_map.js)
//  · 진짜 벽돌 · 회벽 · 돌 · 나무 · 풀 · 진흙 · 아스팔트 · 모래 · 눈 · 바위 … 사진 20가지 (Poly Haven CC0 — assets/photo/README.md) 를 tools/photo_bake.py 로 구운 WebP
//    맵마다 쓰는 것만(SETS) 월드를 만드는 동안 받음 (약 3.5 ~ 5 MB · 서비스 워커가 캐시) · 그 맵에 없는 사진은 비슷한 것(FB)으로
//    색(틈의 그늘 포함) + 법선 · 거칠기 · 높이 → 텍스처 배열(WebGL2) 두 장에 층으로 — 재질 하나로 온 구역을 그려 그리기 횟수가 늘지 않음
//  · 벽: 집 짓기 코드(buildHouse · houseDeco)는 그대로 두고, 무늬 묶음 'tex' 를 'pho' 로 바꿔 받는다 → 무늬(HTX) 이름마다 짝이 되는 사진 (of)
//    정점 trect = [층, 색 섞기, 0, 0] — 층 -2 는 사진 없이 정점 색만 · 색 섞기 0 = 사진 색 그대로 · 1 = 정점 색에 사진의 결만
//  · 땅: 한 장의 바닥 판 — 자리마다 풀 · 진흙 · 자갈 · 돌바닥 · 아스팔트를 높이로 섞고(높은 돌 사이에 낮은 흙이 끼도록), 고인 물은 하늘 사진(02_sky.js)을 비춤 · 벽 가까이는 어둡게
//  · 품질 「낮음」: 색 사진만 (법선 · 반사 없이) · WebGL1 · 데이터 절약 · 파일로 연 한 파일판: 예전 무늬 그대로 (on() 거짓)
// ============================================================
const Photo = (() => {
  const ADDR = /*LD_PHOTO*/null;   // build.js 가 { brick_c: 'c/photo-brick_c.해시.webp', … } 로 채움 (assets/photo/*.webp 모두)
  // 층 순서 · 한 장의 실제 크기(m) · 사진의 평균 색(tools/photo_bake.py 출력 — 도착하기 전에도 이 색으로 보임) · 집 무늬로 쓸 때 색 섞기
  const ALL = [
    ['brick', 1.4, [135, 97, 76], 0.6], ['plaster', 3.2, [141, 138, 135], 1], ['stone', 2.0, [146, 131, 110], 0.5], ['plank', 1.8, [93, 73, 56], 0.5], ['concrete', 2.7, [139, 131, 110], 0.8],
    ['floor', 1.7, [122, 92, 63], 0.3], ['tile', 3.5, [84, 70, 49], 0.75], ['metal', 2.7, [83, 82, 76], 0.9], ['grass', 2.0, [124, 108, 73], 0], ['mud', 1.3, [86, 72, 44], 0],
    ['asphalt', 3.0, [78, 77, 73], 0], ['gravel', 2.0, [133, 130, 122], 0], ['pave', 2.0, [122, 117, 107], 0],
    ['sand', 2.5, [124, 115, 105], 0], ['snow', 2.0, [128, 128, 129], 1], ['rock', 2.7, [123, 98, 75], 0], ['forest', 2.0, [93, 87, 61], 0], ['thatch', 1.4, [68, 64, 59], 0.85], ['slate', 1.5, [92, 94, 93], 0.9], ['siding', 1.5, [69, 68, 63], 1],
  ];
  const BASE = ALL.slice(0, 13).map((e) => e[0]), HOUSE = BASE.concat('slate', 'siding');
  // 맵 → 쓰는 사진 (없는 맵 = 집이 있는 큰 맵)
  const SETS = {
    norden: HOUSE.concat('sand', 'rock', 'forest'), kalden: HOUSE.concat('sand', 'rock', 'forest', 'snow'), kinaru: BASE.concat('sand', 'rock', 'forest', 'thatch'), xmas: HOUSE.concat('snow', 'rock'), training: HOUSE.concat('sand', 'forest'),
    ruins: BASE.concat('sand', 'rock'), arena: BASE.concat('forest'), factory: BASE.concat('forest'), town: BASE.concat('forest', 'slate'),
    bowl: ['concrete', 'metal', 'plank', 'mud', 'grass', 'forest', 'rock', 'gravel'], quarry: ['concrete', 'metal', 'plank', 'stone', 'mud', 'rock', 'gravel', 'grass'], icelake: ['concrete', 'metal', 'plank', 'stone', 'snow', 'rock', 'gravel', 'grass', 'mud'],
  };
  const FB = { thatch: 'tile', slate: 'tile', siding: 'plank', sand: 'gravel', rock: 'stone', snow: 'gravel', forest: 'grass', floor: 'plank', brick: 'stone', plaster: 'concrete', tile: 'metal', asphalt: 'gravel', pave: 'concrete', stone: 'rock' };
  let L = ALL.slice(0, 13), N = L.length; const ID = {}, P = {};
  for (const [n, , , k] of ALL) P[n] = { pho: 1, r: [0, k, 0, 0], sx: 1, sy: 1, rot: n === 'siding' ? 1 : 0 };   // rot: 사진은 세로 널, 집 무늬는 가로 → 90도 돌려 입힘
  P.log = { pho: 1, r: [0, 0.6, 0, 0], sx: 1, sy: 1, rot: 1, as: 'plank' };
  function use(names) {
    L = ALL.filter((e) => names.includes(e[0])); N = L.length; const at = (n, d = 0) => { const i = L.findIndex((e) => e[0] === n); return i >= 0 ? i : d > 6 ? 0 : at(FB[n] || 'concrete', d + 1); };
    for (const n in P) { const i = at(P[n].as || n); if (!P[n].as) ID[n] = i; P[n].r[0] = i; P[n].sx = P[n].sy = L[i][1]; }
  }
  use(BASE);
  const own = (n, k = 0) => ({ pho: 1, nm: n, r: [ID[n], k, 0, 0], sx: P[n].sx, sy: P[n].sy });   // 색 섞기를 직접 정한 무늬
  const PLAIN = { pho: 1, r: [-2, 1, 0, 0], sx: 1, sy: 1 };
  // 집 무늬 → 사진
  let MAPOF = null;
  const of = (pat) => {
    if (!pat) return PLAIN; if (pat.pho) return pat;
    if (!MAPOF) { MAPOF = new Map(); const A = { brick: 'brick', stucco: 'plaster', stone: 'stone', log: 'log', plank: 'plank', siding: 'siding', concrete: 'concrete', tile: 'tile', shingle: 'slate', slate: 'slate', thatch: 'thatch', metal: 'metal', floor: 'floor' }; for (const k in A) MAPOF.set(HTX.P[k], P[A[k]]); }
    return MAPOF.get(pat) || PLAIN;
  };
  const has = (pat) => !!pat && of(pat) !== PLAIN;   // 짝이 되는 사진이 있나 (간판 · 선물 · 사탕 · 얼음 · 눈은 코드로 그린 무늬 그대로)
  const on = () => !!ADDR && !!G.renderer && G.renderer.capabilities.isWebGL2 && location.protocol !== 'file:' && !(navigator.connection && navigator.connection.saveData);
  const low = () => SETTINGS.quality === 'low', fineC = () => !IS_TOUCH && (SETTINGS.quality === 'high' || SETTINGS.quality === 'extra');

  // ---------- 텍스처 배열 ----------
  let T = null, gen = 0, done = null;   // T = { c: 색 배열, n: 법선 배열(낮음이면 없음), done }
  function arr(data, s) {
    const t = new THREE.DataTexture2DArray(data, s, s, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = low() ? 1 : Math.min(fineC() ? 8 : IS_TOUCH ? 2 : 4, G.renderer.capabilities.getMaxAnisotropy()); t.onUpdate = () => { if (s > 4) t.image.data = null; };   // 올린 뒤 메인 메모리의 사본은 버림 (화면이 끊기면 restore 가 다시 받음)
    t.needsUpdate = true; return t;
  }
  function flat(rgb) { const d = new Uint8Array(4 * 4 * 4 * N); for (let i = 0; i < N; i++) for (let k = 0; k < 16; k++) { const o = (i * 16 + k) * 4, c = rgb(i); d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = c[3]; } return d; }
  const uC = { value: null }, uN = { value: null };
  // 받기 시작 — 다 오면 배열을 통째로 바꿈 (그 전에는 평균 색 판)
  function start(map) {
    if (map) { if (T) dispose(); use(SETS[map] || SETS.norden); } if (T) return; const my = ++gen; T = { c: arr(flat((i) => L[i][2].concat(255)), 4), n: low() ? null : arr(flat(() => [128, 128, 200, 128]), 4), done: false }; uC.value = T.c; uN.value = T.n;
    const sc = low() ? 256 : fineC() ? 1024 : 512, sn = 512, names = L.map((e) => e[0]);
    const img = (u, n = 0) => { const im = new Image(); im.decoding = 'async'; im.src = u; return im.decode().then(() => im, (e) => { if (n >= 4 || my !== gen) throw e; return new Promise((r) => setTimeout(r, 600 * 2 ** n)).then(() => img(u, n + 1)); }); };   // 받지 못하면 조금 쉬었다 다시 (네 번까지)
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    const px = (im, w, h) => { cv.width = w; cv.height = h; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h); return g.getImageData(0, 0, w, h).data; };
    done = (async () => {
      const C = new Uint8Array(sc * sc * 4 * N), M = T.n ? new Uint8Array(sn * sn * 4 * N) : null;
      const ims = names.map((n) => [img(ADDR[n + '_c']), M ? img(ADDR[n + '_n']) : null]); for (const a of ims) for (const q of a) if (q) q.catch(() => 0);
      for (let i = 0; i < N; i++) {
        const c = await ims[i][0]; if (my !== gen) return; C.set(px(c, sc, sc), i * sc * sc * 4);
        if (!M) continue;
        const d = px(await ims[i][1], sn * 2, sn * 2), W = sn * 2; if (my !== gen) return;
        for (let y = 0, o = i * sn * sn * 4; y < sn; y++) for (let x = 0; x < sn; x++, o += 4) { const a = (y * W + x) * 4, b = a + sn * W * 4; M[o] = d[a]; M[o + 1] = d[a + sn * 4]; M[o + 2] = d[b]; M[o + 3] = d[b + sn * 4]; }   // 법선 x · y · 거칠기 · 높이
        await new Promise((r) => setTimeout(r, 0));   // 한 장마다 숨 돌림 (경기 중에 와도 끊기지 않게)
      }
      if (my !== gen) return;
      const old = [T.c, T.n]; T.c = arr(C, sc); if (M) T.n = arr(M, sn); uC.value = T.c; uN.value = T.n; T.done = true; for (const t of old) if (t && t !== T.n) t.dispose();
    })().catch((e) => { console.warn('사진 무늬를 받지 못함 — 평균 색으로', e && e.message); });
  }
  // 화면(WebGL)이 끊겼다 돌아옴 (11_game.js GLX.up): 버린 사본 대신 다시 받아 올림
  function restore() { if (!T || !T.done) return; T = null; start(); }
  function dispose() { gen++; if (!T) return; for (const t of [T.c, T.n]) if (t) t.dispose(); for (const m of mats) m.dispose(); mats.length = 0; if (MASK) { for (const t of MASK) t.dispose(); MASK = null; } T = null; uC.value = uN.value = null; }

  // ---------- 셰이더 ----------
  const mats = [];
  const HEAD = () => `precision highp sampler2DArray;
uniform sampler2DArray uPC; uniform sampler2DArray uPN; uniform vec3 uPM[${N}]; uniform highp mat4 projectionMatrix; varying vec3 vPW;
float phH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float phV(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(phH(i), phH(i + vec2(1.0, 0.0)), f.x), mix(phH(i + vec2(0.0, 1.0)), phH(i + vec2(1.0)), f.x), f.y); }
`;
  const vert = (sh, extra, body) => { sh.vertexShader = 'varying vec3 vPW;\n' + extra + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n' + body); };
  const means = () => L.map((e) => new THREE.Vector3(e[2][0] / 255, e[2][1] / 255, e[2][2] / 255));
  function base(o) { const m = low() ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial(Object.assign({ roughness: 1, metalness: 0 }, o)); mats.push(m); return m; }
  // 벽 (묶음 'pho') — trect = [층, 색 섞기, 그 꼭짓점 자리의 땅 높이, 0] (땅 높이는 월드를 다 만든 뒤 foot 이 채움 → 벽 아래쪽 흙때)
  //  컴퓨터 「높음 · 엑스트라」: 픽셀마다 빛 (Standard) · 그 밖: 꼭짓점 빛에 요철만 곱함 (02_world_photo_map.js hook — 휴대폰) · 「낮음」: 색만
  function wall() {
    const lo = low(), std = !lo && fineC();
    const vx = 'attribute vec4 trect; varying vec3 vPh; varying vec2 vPu;\n', vb = '  vPh = trect.xyz; vPu = uv;\n', fx = 'varying vec3 vPh; varying vec2 vPu;\n';
    const main = `
  float phL = floor(vPh.x + 0.5), phRr = 0.85, phDs = distance(cameraPosition, vPW) * min(1.0, 1.35 / projectionMatrix[1][1]); vec2 phDx = dFdx(vPu), phDy = dFdy(vPu), phNr = vec2(0.0); vec3 phA = vColor;
  if (phL >= 0.0) {
    vec3 mn = uPM[int(phL)]; phA = textureGrad(uPC, vec3(vPu, phL), phDx, phDy).rgb; phA *= mix(vec3(1.0), vColor / mn, vPh.y);
    ${lo ? '' : 'if (phDs < 110.0) { vec4 n = textureGrad(uPN, vec3(vPu, phL), phDx, phDy); phNr = (n.xy * 2.0 - 1.0) * (1.0 - smoothstep(30.0, 110.0, phDs)); phRr = n.z; }'}
  }
  { vec2 q = vec2(vPW.x + vPW.z, vPW.y); float d = 1.0 - smoothstep(0.0, 1.5, vPW.y - vPh.z - texture2D(uNz, q * 0.052).r * 0.9); d *= step(-0.6, vPW.y - vPh.z);   // 벽 아래쪽 흙때
    phA *= mix(vec3(1.0), vec3(0.72, 0.68, 0.6), d * 0.75) * (0.92 + 0.16 * texture2D(uNz, q * 0.0172).g); }
  diffuseColor.rgb *= phA;`;
    const bump = (N, q0, q1) => `
  { vec3 q0 = ${q0}, q1 = ${q1}, a = cross(q1, ${N}), b = cross(${N}, q0), t = a * phDx.x + b * phDy.x, u = a * phDx.y + b * phDy.y; float d = max(dot(t, t), dot(u, u));
    if (d > 0.0) { float k = inversesqrt(d); vec3 nn = normalize(t * (phNr.x * k * 1.25) - u * (phNr.y * k * 1.25) + ${N} * sqrt(max(0.05, 1.0 - dot(phNr, phNr)))); `;
    if (!std) {
      const m = new THREE.MeshLambertMaterial({ vertexColors: true });
      return PhotoMap.hook(m, 'wall', { vx, vb, fx, main: main + (lo ? '' : '\n  vec3 pN = normalize(vPNn);' + bump('pN', 'dFdx(vPW)', 'dFdy(vPW)') + 'phLit(pN, nn - pN, phRr, 1.0); } }'), late: (f) => f.replace('#include <color_fragment>', '') });
    }
    const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, vertexColors: true }); mats.push(m);
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uPC: uC, uPN: uN, uPM: { value: means() }, uNz: { value: kdNoiseTex() } }); vert(sh, vx, vb);
      sh.fragmentShader = (HEAD() + 'uniform sampler2D uNz;\n' + fx + sh.fragmentShader).replace('#include <map_fragment>', main).replace('#include <color_fragment>', '')
        .replace('#include <roughnessmap_fragment>', '  float roughnessFactor = clamp(phRr, 0.25, 1.0);').replace('#include <normal_fragment_maps>', bump('normal', 'dFdx(-vViewPosition)', 'dFdy(-vViewPosition)') + 'normal = nn; } }');
    };
    const ck = 'phWall' + N; m.customProgramCacheKey = () => ck; return m;
  }
  function foot(g) { const p = g.attributes.position.array, t = g.attributes.trect.array; for (let i = 0, a = 0; i < t.length; i += 4, a += 3) t[i + 2] = heightAt(p[a], p[a + 2]); }

  // ---------- 바닥 판 ----------
  let MASK = null;
  // spec: { x0, z0, x1, z1, at(x, z) → { a 아스팔트, p 돌바닥, m 진흙, g 자갈, w 물, e 판의 진하기, s 벽 그늘(1 = 없음) }, road: { x, hw, z0, z1, walk: [z, z], stop } } · y = 땅 높이
  function ground(spec, y, t) {
    const lo = low(), RS = 0.11, W = Math.round((spec.x1 - spec.x0) / RS), H = Math.round((spec.z1 - spec.z0) / RS), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), b8 = (v) => Math.round(clamp(v, 0, 1) * 255);
    for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 4) {
      const q = spec.at(spec.x0 + (i + 0.5) / W * (spec.x1 - spec.x0), spec.z0 + (j + 0.5) / H * (spec.z1 - spec.z0));
      A[o] = b8(q.a); A[o + 1] = b8(q.p); A[o + 2] = b8(q.m); A[o + 3] = b8(q.g); B[o] = b8(q.w); B[o + 1] = b8(q.e); B[o + 2] = b8(q.s); B[o + 3] = 255;
    }
    MASK = [A, B].map((d) => { const x = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); x.minFilter = x.magFilter = THREE.LinearFilter; x.needsUpdate = true; return x; });
    const g = new THREE.PlaneGeometry(spec.x1 - spec.x0, spec.z1 - spec.z0, 1, 1).rotateX(-Math.PI / 2); g.translate((spec.x0 + spec.x1) / 2, y + 0.012, (spec.z0 + spec.z1) / 2);
    const m = base({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), R = spec.road, sky = !lo && t.sky && SKIES[t.sky], SU = sky ? Sky.uniforms(t) : {}, st = { on: !!(sky && Sky.tex(t.sky)), t: 0 };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, SU, { uPC: uC, uPN: uN, uPM: { value: means() }, uMA: { value: MASK[0] }, uMB: { value: MASK[1] }, uRc: { value: new THREE.Vector4(spec.x0, spec.z0, 1 / (spec.x1 - spec.x0), 1 / (spec.z1 - spec.z0)) }, uRd: { value: new THREE.Vector4(R.x, R.hw, R.z0, R.z1) }, uRw: { value: new THREE.Vector3(R.walk[0], R.walk[1], R.stop) } });
      vert(sh, '', '');
      const S = (n) => (1 / P[n].sx).toFixed(4);
      let f = HEAD() + (sky ? Sky.LOOK : '') + `
uniform sampler2D uMA; uniform sampler2D uMB; uniform vec4 uRc; uniform vec4 uRd; uniform vec3 uRw; float phR; vec3 phNw; float phWet; float phPud;
const float GS[5] = float[5](${S('grass')}, ${S('asphalt')}, ${S('pave')}, ${S('mud')}, ${S('gravel')});
const float GL[5] = float[5](${ID.grass}.0, ${ID.asphalt}.0, ${ID.pave}.0, ${ID.mud}.0, ${ID.gravel}.0);
` + sh.fragmentShader;
      f = f.replace('#include <map_fragment>', `
  vec2 pw = vPW.xz, mu = (pw - uRc.xy) * uRc.zw, pdx = dFdx(pw), pdy = dFdy(pw); vec4 ma = texture2D(uMA, mu), mb = texture2D(uMB, mu);
  float w[5]; w[1] = ma.r; w[2] = ma.g; w[3] = ma.b; w[4] = ma.a; w[0] = max(0.0, 1.0 - ma.r - ma.g - ma.b - ma.a);
  int i0 = 0, i1 = 1; if (w[1] > w[0]) { i0 = 1; i1 = 0; }   // 가장 진한 두 가지만 읽음
  for (int i = 2; i < 5; i++) { if (w[i] > w[i0]) { i1 = i0; i0 = i; } else if (w[i] > w[i1]) i1 = i; }
  float s0 = GS[i0], s1 = GS[i1]; bool two = w[i1] > 0.004; vec3 c0 = textureGrad(uPC, vec3(pw * s0, GL[i0]), pdx * s0, pdy * s0).rgb, c1 = c0; if (two) c1 = textureGrad(uPC, vec3(pw * s1, GL[i1]), pdx * s1, pdy * s1).rgb;   // 한 가지뿐인 자리(대부분)는 한 번만 읽음
  if (i0 == 0) c0 *= vec3(0.62, 0.92, 0.55); if (i1 == 0 && two) c1 *= vec3(0.62, 0.92, 0.55);   // 낙엽 섞인 풀밭: 조금 더 푸르게
  ${lo ? 'float k = smoothstep(-0.25, 0.25, w[i0] - w[i1]); float hh = dot(c0, vec3(0.6)); vec2 nn = vec2(0.0); phR = 0.95;'
    : `vec4 n0 = textureGrad(uPN, vec3(pw * s0, GL[i0]), pdx * s0, pdy * s0), n1 = n0; if (two) n1 = textureGrad(uPN, vec3(pw * s1, GL[i1]), pdx * s1, pdy * s1);
  float k = smoothstep(-0.16, 0.16, (w[i0] + n0.w * 0.55) - (w[i1] + n1.w * 0.55)); vec4 nm = mix(n1, n0, k); float hh = nm.w; phR = nm.z; vec2 nn = (nm.xy * 2.0 - 1.0) * (1.0 - smoothstep(25.0, 90.0, length(vViewPosition)));`}
  if (!two) k = 1.0; vec3 c = mix(c1, c0, k);
  c *= 0.86 + 0.28 * phV(pw * 0.21) * (0.6 + 0.8 * phV(pw * 0.83 + 7.0));   // 넓은 얼룩 (같은 무늬가 되풀이되어 보이지 않게)
  // 길의 칠: 가운데 점선 · 가장자리 선 · 횡단보도 · 정지선 — 닳은 만큼 바랜 흰색
  float rx = pw.x - uRd.x, fw = max(0.012, fwidth(pw.x) + fwidth(pw.y)), ln = 0.0;
  #define BAND(v, h) (1.0 - smoothstep((h) - fw * 0.5, (h) + fw * 0.5, abs(v)))
  if (ma.r > 0.55) {
  float wk = BAND(pw.y - (uRw.x + uRw.y) * 0.5, (uRw.y - uRw.x) * 0.5);
  ln = max(ln, BAND(rx, 0.06) * BAND(mod(pw.y, 6.0) - 3.0, 1.5) * (1.0 - BAND(pw.y - (uRw.x + uRw.y) * 0.5, (uRw.y - uRw.x) * 0.5 + 1.8)));
  ln = max(ln, BAND(abs(rx) - (uRd.y - 0.32), 0.055) * (1.0 - wk));
  ln = max(ln, wk * BAND(mod(rx + 10.0, 1.0) - 0.5, 0.26) * BAND(rx, uRd.y - 0.55));
  ln = max(ln, BAND(pw.y - uRw.z, 0.2) * BAND(rx - uRd.y * 0.5, uRd.y * 0.5 - 0.35));
  ln *= smoothstep(0.55, 0.85, ma.r) * smoothstep(0.12, 0.55, phV(pw * 3.1) * 0.55 + phV(pw * 11.0) * 0.25 + hh * 0.5);
  c = mix(c, vec3(0.8, 0.79, 0.74) * (0.8 + 0.35 * hh), ln * 0.85);
  }
  // 젖은 자리 · 고인 물 (높은 돌은 물 위로)
  phWet = smoothstep(0.12, 0.5, mb.r); phPud = smoothstep(0.42, 0.62, mb.r - hh * 0.22);
  c *= mix(1.0, 0.55, phWet); c = mix(c, c * vec3(0.5, 0.48, 0.44), phPud); phR = mix(phR, 0.38, phWet * 0.7); phR = mix(phR, 0.05, phPud); nn *= 1.0 - phPud;
  ${lo ? 'c = mix(c, vec3(0.5, 0.56, 0.62), phPud * 0.55);' : ''}
  c *= mb.b; phNw = normalize(vec3(nn.x * 1.2, sqrt(max(0.05, 1.0 - dot(nn, nn))), -nn.y * 1.2));
  diffuseColor = vec4(c, smoothstep(0.25, 0.6, mb.g + (hh - 0.5) * 0.35 + (phV(pw * 2.3) - 0.5) * 0.3));`);
      if (!lo) f = f.replace('#include <roughnessmap_fragment>', '  float roughnessFactor = clamp(phR, 0.045, 1.0);').replace('#include <normal_fragment_maps>', '  normal = normalize((viewMatrix * vec4(phNw, 0.0)).xyz);')
        .replace('#include <emissivemap_fragment>', sky ? `
  if (phWet > 0.003) { vec3 V = normalize(cameraPosition - vPW), nr = normalize(mix(phNw, vec3(0.0, 1.0, 0.0), phPud)), Rr = reflect(-V, nr); float F = 0.02 + 0.98 * pow(1.0 - max(dot(nr, V), 0.0), 5.0);
    vec3 sk = skyLook(normalize(vec3(Rr.x, max(Rr.y, 0.02), Rr.z))); totalEmissiveRadiance += sk * min(1.0, F * 1.35 + 0.05) * phPud * mb.b + sk * F * 0.25 * phWet * (1.0 - phPud); diffuseColor.rgb *= 1.0 - F * phPud; }` : '');
      sh.fragmentShader = f;
    };
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.castShadow = false; mesh.renderOrder = -5; mesh.matrixAutoUpdate = false;
    if (sky) mesh.onBeforeRender = () => Sky.tick(SU, st, t.sky);
    return mesh;
  }
  // 다 올 때까지 (길어야 ms) — 로딩 화면에서
  const wait = (ms) => (T && !T.done && done ? Promise.race([done, new Promise((r) => setTimeout(r, ms))]) : Promise.resolve());
  // 02_world_photo_map.js 가 쓰는 속 도구
  const inner = { n: () => N, low, id: (l) => ID[l], uniforms: () => ({ uPC: uC, uPN: uN, uPM: { value: means() } }), mats };
  return { on, start, wait, restore, dispose, of, has, own, P, wall, foot, ground, inner, get names() { return L.map((e) => e[0]); }, get live() { return !!T; }, get ready() { return !!T && T.done; } };
})();

// ---------- 훈련장 「마을 길」 (v44.3 「사진 무늬 구역」 · 무기고 동쪽 x 29~74 · z 129~200) ----------
//  마을 길 한 토막: 아스팔트 길 · 돌바닥 인도 · 벽돌집 · 돌집 · 회벽 시골집 · 판자 헛간 · 돌담 · 컨테이너 · 무너진 벽돌 벽 · 방호벽 — 모두 엄폐물로 쓸 수 있는 진짜 충돌 상자
//  아래 숫자의 x 는 길(x=53)을 축으로 뒤집은 값 (MX) — 두 집의 앞면이 햇빛(동남쪽)을 받게
//  C = { w, y(땅 높이), addBox, frame, placeLot, buildHouse, getBatch, PAL, sign, poi } (02_world.js buildTraining 이 부름 · 훈련장 전용이라 다른 맵의 난수와 상관없음)
function photoCorner(C) {
  const { w, y, PAL } = C, on = Photo.on(), POST = 0x4b4f52, occ = [], MX = (x) => 106 - x;   // occ: 벽 그늘을 드리우는 자리
  const addBox = (x0, y0, z0, x1, y1, z1, col, o) => C.addBox(MX(x0), y0, z0, MX(x1), y1, z1, col, o), sign = (x, sy, z, ry, a, b, wd, ht) => C.sign(MX(x), sy, z, -ry, a, b, wd, ht);
  const OLD = { brick: ['brick', 0x9b6151], concrete: ['concrete', 0x8c877d], stone: ['stone', 0xbab4a6], plank: ['plank', 0x7a5c35], metal: ['metal', 0xb0b4b6], pave: ['stone', 0x9a948a] };
  // 사진 상자: 무늬 이름 · col 이 있으면 그 색에 사진의 결만
  const B = (n, x0, h0, z0, x1, h1, z1, o = {}) => {
    if (on && o.col === undefined) { const c = { concrete: 0x92918b, plank: 0x8a6d4e }[n]; if (c) o = Object.assign({ col: c }, o); }   // 누런 콘크리트 · 어두운 널빤지는 색을 바로잡음
    const uo = [MX(x1), y, z0], q = on ? { mat: 'pho', pat: Photo.own(n, o.col !== undefined ? 1 : 0), uo } : { mat: 'tex', pat: HTX.P[OLD[n][0]], uo };
    if (h0 < 0.3 && !o.noAO) occ.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
    return addBox(x0, y + h0, z0, x1, y + h1, z1, o.col !== undefined ? o.col : on ? 0xffffff : OLD[n][1], Object.assign(q, o));
  };
  const post = (x, z, h) => addBox(x - 0.05, y - 0.2, z - 0.05, x + 0.05, y + h, z + 0.05, POST);
  // 1) 집 셋: 길 서쪽에 벽돌집 · 돌집 · 동쪽에 회벽 시골집
  const house = (x, z, rot, wd, dp, fl, o) => {
    const F = C.placeLot(MX(x), z, rot, wd, dp, 'house', 3, 0.5, 0.5); if (!F) return;
    C.buildHouse(F, wd, dp, fl, PAL.house[0], Object.assign({ tier: 'low' }, o));
    const a = F.pt(-wd / 2 - 0.1, -dp / 2 - 0.1), b = F.pt(wd / 2 + 0.1, dp / 2 + 0.1); occ.push([MX(Math.max(a[0], b[0])), Math.min(a[1], b[1]), MX(Math.min(a[0], b[0])), Math.max(a[1], b[1])]);
  };
  house(66.5, 166, 3, 10, 9, 2, { balcony: true, style: 'brick', look: [145, 80] });
  house(66.5, 184, 3, 10, 9, 2, { balcony: true, style: 'stone', look: [131, 64] });
  house(40.5, 185, 1, 9, 8, 1, { style: 'cottage', look: [61, 27] });
  // 2) 판자 헛간 (길 쪽이 트임 · 함석 지붕이 뒤로 기움)
  B('plank', 36, -0.3, 165.5, 36.2, 2.6, 173.5); B('plank', 36.2, -0.3, 165.5, 43, 2.6, 165.7); B('plank', 36.2, -0.3, 173.3, 43, 2.6, 173.5);
  for (const z of [165.5, 169.4, 173.3]) B('plank', 42.8, -0.3, z, 43, 3.1, z + 0.2);
  B('plank', 42.78, 2.9, 165.4, 43.02, 3.12, 173.6, { noCollide: true });
  { const x0 = 35.5, x1 = 43.8, z0 = 165.1, z1 = 173.9, h0 = 2.62, h1 = 3.2, th = 0.08, q = on ? Photo.own('metal', 0) : HTX.P.metal, col = on ? 0xffffff : 0xb0b4b6, b = C.getBatch(MX(40), 169, on ? 'pho' : 'tex'), s = q.sx;
    const uv = [[z0 / s, 0], [z1 / s, 0], [z1 / s, (x1 - x0) / s], [z0 / s, (x1 - x0) / s]];
    const a = MX(x0), e = MX(x1); b.poly([[a, y + h0 + th, z1], [a, y + h0 + th, z0], [e, y + h1 + th, z0], [e, y + h1 + th, z1]], col, q, [uv[1], uv[0], uv[3], uv[2]]); b.poly([[a, y + h0, z0], [a, y + h0, z1], [e, y + h1, z1], [e, y + h1, z0]], col, q, uv);
    addBox(x0, y + h0, z0, (x0 + x1) / 2, y + h0 + 0.3, z1, 0, { invisible: true }); addBox((x0 + x1) / 2, y + h0 + 0.29, z0, x1, y + h1 + th, z1, 0, { invisible: true }); }
  B('plank', 37, 0, 166.4, 38.2, 1.2, 167.6); B('plank', 37.1, 1.2, 166.5, 38, 2.1, 167.4); B('plank', 38.6, 0, 166.6, 39.7, 0.9, 167.5); B('plank', 40.6, 0, 171.6, 41.8, 1.1, 172.8);
  // 3) 자갈 마당: 컨테이너 둘 · 돌담(가운데가 무너짐)
  B('metal', 36, 0.12, 143.2, 38.44, 2.72, 149.3, { col: 0x9a4a36 }); B('concrete', 36.1, -0.2, 143.6, 38.3, 0.12, 144.1); B('concrete', 36.1, -0.2, 148.4, 38.3, 0.12, 148.9);
  B('metal', 40.4, 0, 151.4, 46.0, 2.5, 153.8, { col: 0x3f6a80 });
  for (const [z0, z1, h] of [[141, 143.4, 1.25], [143.4, 146.2, 1.32], [146.2, 148.6, 1.18], [148.6, 149.7, 0.62], [155.4, 156.6, 0.55], [156.6, 159.6, 1.22], [159.6, 162.4, 1.3]]) { B('stone', 46.5, -0.3, z0, 46.95, h, z1); if (h > 1) B('stone', 46.44, h, z0, 47.01, h + 0.1, z1); }
  for (const [x, z, s] of [[46.1, 150.4, 0.42], [47.0, 150.9, 0.3], [46.5, 154.7, 0.36], [47.1, 154.2, 0.24]]) B('stone', x, -0.1, z, x + s, s * 0.7, z + s * 0.9, { noCollide: true });
  // 4) 무너진 벽돌 창고: 바닥판 · 계단처럼 낮아지는 벽
  B('concrete', 61.8, -0.3, 143, 72.2, 0.1, 153, { nav: true, noAO: true });
  for (const [x0, x1, h] of [[62, 63.4, 0.9], [63.4, 64.6, 1.5], [64.6, 66.2, 2.2], [66.2, 72, 3.0]]) B('brick', x0, 0.1, 143, x1, h, 143.35);
  for (const [z0, z1, h] of [[143.35, 146, 3.0], [146, 146.9, 1.05], [146.9, 148.2, 3.0], [148.2, 149.4, 2.3], [149.4, 150.6, 1.6], [150.6, 152, 0.8]]) B('brick', 71.65, 0.1, z0, 72, h, z1);
  B('concrete', 71.6, 2.5, 145.9, 72.05, 2.72, 147, {}); B('brick', 71.65, 2.72, 146, 72, 3.0, 146.9);
  B('brick', 62, 0.1, 147.5, 62.35, 1.1, 150.5); B('concrete', 64.4, 0.1, 147.6, 65, 3.0, 148.2); B('concrete', 68.4, 0.1, 147.6, 69, 1.5, 148.2);
  B('plank', 69.6, 0.1, 144, 70.8, 1.3, 145.2);
  // 5) 길: 연석 · 방호벽 · 가로등
  for (const x of [49.36, 56.5]) for (const [z0, z1] of [[140, 150], [150, 160], [160, 170.4], [174.6, 185], [185, 199.6]]) B('concrete', x, -0.1, z0, x + 0.14, 0.09, z1, { noCollide: true, noAO: true });
  for (const [x, z] of [[50.2, 146.5], [54.0, 154.5]]) { B('concrete', x, -0.1, z, x + 2.4, 0.3, z + 0.6); B('concrete', x + 0.02, 0.3, z + 0.16, x + 2.38, 0.95, z + 0.44); }
  for (const [x, z, s] of [[48.0, 158.5, 1], [58.1, 175.5, -1]]) { addBox(x - 0.07, y - 0.2, z - 0.07, x + 0.07, y + 5.2, z + 0.07, POST); addBox(Math.min(x, x + s * 1.6), y + 5.1, z - 0.04, Math.max(x, x + s * 1.6), y + 5.2, z + 0.04, POST, { noCollide: true }); addBox(x + s * 1.2 - 0.3, y + 5.02, z - 0.13, x + s * 1.2 + 0.3, y + 5.12, z + 0.13, 0xe8e4d4, { noCollide: true }); }
  // 6) 안내판
  for (const z of [155.4, 159.2]) post(74.8, z, 2.3); sign(74.8, y + 2.75, 157.3, Math.PI / 2, '마을 길 →', '벽돌집 · 돌집 · 헛간 · 컨테이너 — 시가전 연습', 4.6, 1.1);
  C.poi('마을 길', 53, 168); w.mapRects.push([67.6, 143.2, 70, 149.3], [60, 151.4, 65.6, 153.8], [63, 165.5, 70, 173.5], [34, 143, 44, 143.4], [34, 143, 34.4, 152]);
  if (!on) return;
  // 7) 바닥
  const n = makeNoise(mulberry32(4402)), fb = (x, z, s, k = 0) => fbm(n, x * s + k, z * s + k, 3), RX = 53, HW = 3.5;
  const rect = (x, z, r) => { const dx = Math.max(r[0] - x, x - r[2]), dz = Math.max(r[1] - z, z - r[3]); return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz); };   // 밖 + · 안 −
  const PAVE = [[47.5, 140, 49.5, 200.5], [56.5, 140, 58.5, 200.5], [58.4, 165, 61.4, 167], [58.4, 183, 61.4, 185], [44.6, 184, 47.6, 186]], GRAV = [[34.6, 141.5, 46.3, 157], [60.6, 142, 73, 154.4]], MUDS = [[43.4, 164, 47.4, 175.5], [36, 157, 47, 163]];
  const HOLE = [[54.7, 148.2, 1.0], [51.3, 188, 0.8], [51.0, 138.4, 1.3]], PUD = [[50.3, 163, 0.9, 2.7], [55.5, 179, 0.8, 2.1], [54.7, 148.2, 1.25, 1.1], [45.2, 169, 1.3, 2.3], [51.3, 188, 1.0, 1.4], [42.5, 156.4, 2.2, 1.0], [54.6, 194.5, 1.0, 1.8], [51.8, 171.5, 0.7, 1.0]];
  const spec = { x0: 29, z0: 129, x1: 74, z1: 200.6, road: { x: RX, hw: HW, z0: 129, z1: 200.6, walk: [171, 174], stop: 175.4 }, at(x, z) {
    x = MX(x);
    const n1 = fb(x, z, 1.3), n2 = fb(x, z, 0.45, 9), rag = z < 141 ? 0.7 : 0.1;
    let a = sstep(0.12, -0.12, Math.abs(x - RX) - HW + rag * n1) * sstep(131.5, 136, z + 3 * n2), g = 0, p = 0, m = 0;
    for (const [hx, hz, r] of HOLE) { const h = sstep(0.16, -0.16, Math.hypot(x - hx, z - hz) - r + 0.5 * n1); a *= 1 - h; g = Math.max(g, h); }
    for (const r of PAVE) p = Math.max(p, sstep(0.1, -0.1, rect(x, z, r) + 0.16 * n1 + Math.max(0, 143 - z) * 0.12)); p *= 1 - a;
    for (const r of GRAV) g = Math.max(g, sstep(0.9, -0.9, rect(x, z, r) + 1.7 * n2 + 0.4 * n1));
    for (const r of MUDS) m = Math.max(m, sstep(1.2, -1.2, rect(x, z, r) + 2.2 * n2 + 0.6 * n1)); m = Math.max(m, sstep(0.22, 0.46, fb(x, z, 0.17, 31)) * 0.85);
    g *= 1 - a - p; m *= Math.max(0, 1 - a - p - g);
    let wt = 0; for (const q of PUD) wt = Math.max(wt, sstep(1.35, 0.35, Math.hypot((x - q[0]) / q[2], (z - q[1]) / q[3]) + 0.55 * n1));
    let ao = 1; for (const r of occ) { const d = rect(x, z, r); if (d < 1.1) ao = Math.min(ao, 0.42 + 0.58 * sstep(-0.15, 1.1, d)); }
    const ex = Math.min(x - 32, 77 - x) / 3, e0 = (z - 129) / 3, e1 = a + p > 0.5 ? 1 : (200.6 - z) / 3;
    return { a, p, m, g, w: wt, e: clamp(Math.min(ex, e0, e1), 0, 1), s: ao };
  } };
  w.photo = { spec, y };   // 바닥 판은 월드를 다 만든 뒤 (02_world.js — 하늘 유니폼에 시간대가 필요)
}
