// ============================================================
// 02_world_photo_map.js — 사진 무늬를 모든 맵에 (v45.2 · 재질 배열과 벽은 02_world_photo.js)
//  · 땅: 표면 번호(풀 · 흙 · 바위 · 모래 · 갓길 · 포장 · 밭 · 숲 · 논 · 흙길 · 눈)마다 짝이 되는 사진 — 꼭짓점마다 표면을 싣고, 픽셀에서 가장 진한 두 가지를 잡음 · 높이로 섞음(칸 모양이 보이지 않게)
//    색은 맵의 표면 색(SC) 그대로 + 사진의 결 → 미니맵 · 계절과 어긋나지 않음 · 가까이는 잔무늬, 멀리는 5배 큰 무늬로 되풀이가 덜 보임 · 170m 밖은 색만(사진을 읽지 않음)
//  · 도로 리본: 아스팔트 · 가장자리 닳음 · 흰 옆줄 · 바퀴 자국 / 흙길: 바퀴 골 · 가운데 풀 · 눈 맵: 길가의 눈
//  · 고인 물: 잡음 텍스처(kdNoiseTex) 한 장으로 자리를 정함 → 셰이더와 발소리(02_world_step.js)가 같은 자리를 봄 · 하늘을 비춤
//  · 소품(나무 · 바위 · 원기둥 …): 색을 보고 잎 · 나무껍질 · 바위의 결을 입힘 (75m 안)
//  · 빛: 원래의 Lambert(꼭짓점 빛 + 그림자)에 법선 사진의 요철을 햇빛 방향으로 곱함 — 픽셀마다 빛을 다시 계산하는 재질보다 가벼움 (휴대폰)
// ============================================================
// 표면 번호 → [사진, 결의 세기, 바탕 젖음, 물 고임 정도, 밭고랑]
const PH_SURF = [['grass', 0.9], ['mud', 0.75, 0, 0.8], ['rock', 0.85], ['sand', 0.8], ['gravel', 0.8, 0, 1], ['pave', 0.85, 0, 1], ['grass', 0.9, 0, 0, 1], ['grass', 0.9, 0, 0, 1], ['forest', 0.9], ['mud', 0.6, 0.92], ['grass', 0.9, 0.3], ['gravel', 0.75, 0, 1], ['concrete', 0.9, 0, 1]];   // 12 = 군사기지 · 공장의 포장 (표면 번호는 5 그대로)
const PH_SNOW = { 0: ['snow', 0.4], 1: ['mud', 0.6], 3: ['gravel', 0.45], 4: ['gravel', 0.5], 5: ['pave', 0.6], 6: ['snow', 0.4, 0, 0, 1], 7: ['snow', 0.4, 0, 0, 1], 8: ['snow', 0.4], 9: ['snow', 0.3, 0.6] };
const PH_ONE = [1, 1, 1], PH_HARD = new Set(['military', 'base', 'industrial', 'depot', 'radar', 'docks', 'gas', 'power', 'prison', 'hospital', 'school']);
const PhotoMap = (() => {
  let cfg = null;   // { w, M, t, SC, slots, of: 표면 → 자리, pud: 물 고임 문턱(0 = 없음), sky, key }
  let FAR = 170;   // 사진을 읽는 거리 — 휴대폰 · 중간 아래는 110m (setup)
  // 고인 물: 셰이더와 같은 식 (kdNoiseTex 의 값을 이중 선형으로 읽음)
  const nz = (u, v, ch) => { const d = kdNoiseTex().image.data, N = 256, x = u * N - 0.5, y = v * N - 0.5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, q) => d[((((q % N) + N) % N) * N + (((p % N) + N) % N)) * 4 + ch] / 255; return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b); };
  const pudN = (x, z) => nz(x * 0.0137, z * 0.0137, 1) * 0.68 + nz(x * 0.0613, z * 0.0613, 2) * 0.32;
  // (x, z) 에 고인 물이 있나 0~1 (사진 무늬가 켜져 있을 때만)
  function puddle(x, z) {
    if (!cfg || !cfg.pud || !Photo.live) return 0; const s = surfaceAt(x, z), k = (PH_SURF[s] || [])[3] || 0; if (!k) return 0;
    const e = 1, gx = heightAt(x + e, z) - heightAt(x - e, z), gz = heightAt(x, z + e) - heightAt(x, z - e); if (gx * gx + gz * gz > 0.022) return 0;
    return sstep(cfg.pud + 0.02, cfg.pud + 0.06, pudN(x, z)) * k;
  }

  // ---------- 셰이더 조각 ----------
  const f1 = (v) => { const s = String(+v.toFixed(5)); return /[.e]/.test(s) ? s : s + '.0'; }, V3 = (c) => `vec3(${f1(c[0])}, ${f1(c[1])}, ${f1(c[2])})`;
  // 공통: P 자리 · dx dy 화면 미분 · N 법선 · D 카메라 거리 → 결(평균 1 의 곱셈 색) · 법선 흔들림 o · 거칠기 r · 높이 h
  const LIB = (N, lo) => `precision highp sampler2DArray;
uniform sampler2DArray uPC; ${lo ? '' : 'uniform sampler2DArray uPN;'} uniform vec3 uPM[${N}]; uniform highp mat4 projectionMatrix; uniform sampler2D uNz; uniform vec3 uSunD; varying vec3 vPW; varying vec3 vPNn;
vec3 phCam; float phRD = 1.0, phRI = 1.0, phSp = 0.0, phPud = 0.0; vec3 phN2;
void phTex(float l, float s, float ct, bool steep, vec3 P, vec3 dx, vec3 dy, vec3 N, float D, out vec3 c, out vec3 o, out float r, out float h) {
  vec2 q = P.xz, a = dx.xz, b = dy.xz; int ax = 0;
  if (steep) { if (abs(N.x) > abs(N.z)) { q = vec2(P.z, -P.y); a = vec2(dx.z, -dx.y); b = vec2(dy.z, -dy.y); ax = 1; } else { q = vec2(P.x, -P.y); a = vec2(dx.x, -dx.y); b = vec2(dy.x, -dy.y); ax = 2; } }
  float f = smoothstep(12.0, 42.0, D); vec3 t = vec3(0.0); vec4 n = vec4(0.5, 0.5, 0.9, 0.5);
  if (f < 0.99) { t += textureGrad(uPC, vec3(q * s, l), a * s, b * s).rgb * (1.0 - f); ${lo ? '' : 'n = textureGrad(uPN, vec3(q * s, l), a * s, b * s);'} }
  if (f > 0.01) { float z = s * 0.19; t += textureGrad(uPC, vec3(q * z + 0.37, l), a * z, b * z).rgb * f; }
  vec3 mn = uPM[int(l)]; const vec3 W = vec3(0.3, 0.5, 0.2); c = mix(vec3(1.0), mix(vec3(dot(t, W) / dot(mn, W)), t / mn, 0.42), ct); h = ${lo ? 'clamp(dot(c, vec3(0.17)), 0.0, 1.0)' : 'n.w'}; r = n.z;
  vec2 m = (n.xy * 2.0 - 1.0) * (1.0 - smoothstep(16.0, 60.0, D)); o = ax == 0 ? vec3(m.x, 0.0, -m.y) : ax == 1 ? vec3(0.0, m.y, m.x) : vec3(m.x, m.y, 0.0);
}
// 요철: 햇빛을 받는 정도의 비 · 하늘빛은 위를 볼수록 조금 밝게 · 옅은 반짝임
void phLit(vec3 N, vec3 o, float r, float k) {
  phN2 = normalize(N + o * k); float a = dot(N, uSunD), b = max(dot(phN2, uSunD), 0.0);
  phRD = clamp(b / max(a, 0.22), 0.0, 1.8); phRI = 1.0 + clamp(dot(phN2 - N, vec3(0.25, 0.7, 0.18)), -0.4, 0.4);
  phSp = pow(max(dot(phN2, normalize(uSunD + normalize(cameraPosition - vPW))), 0.0), 40.0) * (1.0 - r) * 0.8;
}
float phPudN(vec2 p) { return texture2D(uNz, p * 0.0137).g * 0.68 + texture2D(uNz, p * 0.0613).b * 0.32; }
`;
  const VERT = '#include <project_vertex>\n#ifdef USE_INSTANCING\n  vPW = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; vPNn = mat3(modelMatrix) * (mat3(instanceMatrix) * normal);\n#else\n  vPW = (modelMatrix * vec4(position, 1.0)).xyz; vPNn = mat3(modelMatrix) * normal;\n#endif\n';
  const LIT = `#include <aomap_fragment>
  { vec3 lit = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.03)); reflectedLight.directDiffuse = reflectedLight.directDiffuse * phRD + lit * phSp; reflectedLight.indirectDiffuse *= phRI; }`;
  // 고인 물이 하늘을 비춤 (phPud 0~1)
  const REFL = (sky) => sky ? `
  if (phPud > 0.003) { vec3 V = normalize(cameraPosition - vPW), n = normalize(vPNn), R = reflect(-V, vec3(0.0, 1.0, 0.0)); float F = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
    totalEmissiveRadiance += skyLook(normalize(vec3(R.x, max(R.y, 0.02), R.z))) * min(1.0, F * 1.3 + 0.06) * phPud; diffuseColor.rgb *= 1.0 - min(F, 0.9) * phPud; phSp += pow(max(dot(vec3(0.0, 1.0, 0.0), normalize(uSunD + V)), 0.0), 500.0) * phPud * 2.0; }` : '';
  // 재질에 끼움: vx 꼭짓점 앞에 붙일 것 · vb 꼭짓점 본문 · fx 조각 앞에 붙일 것 · sky 하늘 반사를 쓰나
  //  three r128 은 Lambert 재질에 cameraPosition 을 넣어 주지 않는다 → 보기 행렬에서 구한 phCam 으로 바꿔 씀
  const CAM = 'void main() {\n  phCam = -(viewMatrix[3].xyz * mat3(viewMatrix));';
  function hook(m, key, { vx = '', vb = '', fx = '', main = '', after = '', sky = false, late = null }) {
    const I = Photo.inner, pk = m.customProgramCacheKey(), pre = m.onBeforeCompile, lib = LIB(I.n(), I.low()), S = sky && Sky.cur;
    m.onBeforeCompile = (sh, r) => {
      if (pre) pre.call(m, sh, r);
      Object.assign(sh.uniforms, I.uniforms(), { uNz: { value: kdNoiseTex() }, uSunD: { value: cfg ? cfg.sun : new THREE.Vector3(0, 1, 0) } }); if (S) for (const k of ['uSky', 'uEl', 'uAz', 'uMix', 'uTint', 'uTop', 'uHor']) sh.uniforms[k] = S[k];
      sh.vertexShader = 'varying vec3 vPW; varying vec3 vPNn;\n' + vx + sh.vertexShader.replace('#include <project_vertex>', VERT + vb);
      let f = lib + (S ? Sky.LOOK : '') + fx + sh.fragmentShader;
      if (main) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + main); if (after) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + after);
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + REFL(!!S)).replace('#include <aomap_fragment>', LIT); if (late) f = late(f);
      sh.fragmentShader = f.replace(/\bcameraPosition\b/g, 'phCam').replace('void main() {', CAM);
    };
    const ck = 'ph-' + key + '|' + pk + '|' + I.n() + (I.low() ? 'l' : '') + (S ? 's' : '') + '|' + vx + vb + fx + main + after; m.customProgramCacheKey = () => ck; I.mats.push(m); return m;
  }
  //  pD: 눈에서의 거리 — 배율 조준경 렌즈 안에서는 확대한 만큼 가까운 것으로 (먼 땅의 무늬도 보이게)
  const AX = '  vec3 pN = normalize(vPNn), pX = dFdx(vPW), pY = dFdy(vPW); float pD = distance(cameraPosition, vPW) * min(1.0, 1.35 / projectionMatrix[1][1]);\n';

  // ---------- 맵 하나의 준비 (표면이 다 정해진 뒤 · SC = 표면 색) ----------
  const conc = (w, M) => !!(M.training || M.arena && M.layout !== 'town' || w.v2 === 'jungle'), hardPois = (w) => w.phoHard || (w.phoHard = w.pois.filter((p) => PH_HARD.has(p.type)).map((p) => [p.x, p.z, (p.r + 6) * (p.r + 6)]));
  // (x, z) 의 포장이 콘크리트인가 (사진을 끈 기기에서도 — 발소리)
  const hardAt = (w, x, z) => conc(w, MAPS[w.mapId] || {}) || hardPois(w).some((h) => (x - h[0]) * (x - h[0]) + (z - h[1]) * (z - h[1]) < h[2]);
  function setup(w, M, t, SC) {
    const seen = new Uint8Array(16); for (let i = 0; i < w.surf.length; i++) seen[w.surf[i]] = 1;
    const snow = !!(w.xmas || w.snowy), L = Math.hypot(t.dir[0], t.dir[1], t.dir[2]) || 1, slots = [], of = new Uint8Array(16), con = conc(w, M);
    //  군사기지 · 공장 · 창고 · 항구의 포장은 콘크리트 (도시 · 마을은 돌바닥)
    const hard = con ? [] : hardPois(w); if (hard.length && seen[5]) seen[12] = 1;
    Sky.share(t); FAR = IS_TOUCH || SETTINGS.quality === 'low' || SETTINGS.quality === 'medium' ? 110 : 170;
    for (let s = 0; s < 13; s++) if (seen[s]) {
      let d = (snow && PH_SNOW[s]) || PH_SURF[s]; if (s === 5 && con) d = ['concrete', 0.9, 0, 1]; if (s === 4 && (M.arena || M.training)) d = ['asphalt', 0.9, 0, 1];
      const c = s === 4 && !M.arena && !M.training ? (snow ? [0.62, 0.64, 0.68] : [0.42, 0.395, 0.35]) : SC[s === 12 ? 5 : s]; of[s] = slots.length; slots.push({ s, l: d[0], ct: d[1], wet: d[2] || 0, pud: d[3] || 0, row: d[4] || 0, c });   // 4 = 도로 밑 땅: 리본 밖으로 드러나는 자갈 갓길
    }
    if (slots.length < 2) slots.push(Object.assign({}, slots[0]));
    cfg = { w, M, t, slots, of, snow, hard, kd: !!w.v2 && w.v2 === 'kalden', sun: new THREE.Vector3(t.dir[0] / L, t.dir[1] / L, t.dir[2] / L), pud: snow || M.derby || M.layout === 'ruins' ? 0 : w.v2 === 'jungle' ? 0.6 : 0.66, sky: !Photo.inner.low() && !!Sky.cur };
    return cfg;
  }
  // ---------- 땅 ----------
  function terrain(m) {
    const { slots, snow, kd, pud } = cfg, n = slots.length, nA = Math.ceil(n / 4), I = Photo.inner, id = (l) => f1(I.id(l)), arr = (ty, f) => `${ty}[${n}](${slots.map(f).join(', ')})`;
    let vx = '', vb = '', vary = ''; for (let k = 0; k < nA; k++) { vx += `attribute vec4 sf${k}; `; vary += `varying vec4 vS${k}; `; vb += `  vS${k} = sf${k};\n`; } vx += vary + '\n';
    const fx = vary + `
const float GL[${n}] = ${arr('float', (s) => id(s.l))}; const float GS[${n}] = ${arr('float', (s) => f1(1 / Photo.P[s.l].sx))}; const float GC[${n}] = ${arr('float', (s) => f1(s.ct))};
const vec3 GT[${n}] = ${arr('vec3', (s) => V3(s.c))}; const float GW[${n}] = ${arr('float', (s) => f1(s.wet))}; const float GP[${n}] = ${arr('float', (s) => f1(s.pud))}; const float GR[${n}] = ${arr('float', (s) => f1(s.row))};
`;
    const main = AX + `  float w[${n}]; ${slots.map((s, i) => `w[${i}] = vS${i >> 2}.${'xyzw'[i & 3]};`).join(' ')}
  int i0 = 0, i1 = 1; if (w[1] > w[0]) { i0 = 1; i1 = 0; }
  for (int i = 2; i < ${n}; i++) { if (w[i] > w[i0]) { i1 = i0; i0 = i; } else if (w[i] > w[i1]) i1 = i; }
  vec2 pw = vPW.xz; vec4 z1 = texture2D(uNz, pw * 0.0213), z2 = texture2D(uNz, pw * 0.13); float w0 = w[i0], w1 = w[i1], pr = 0.9, ph = 0.5; vec3 c0 = vec3(1.0), po = vec3(0.0);
  bool near = pD < ${f1(FAR)}, two = w1 > 0.05;
  if (near) phTex(GL[i0], GS[i0], GC[i0], GL[i0] == ${id('rock')} && pN.y < 0.76, vPW, pX, pY, pN, pD, c0, po, pr, ph);
  vec3 pc = c0 * GT[i0]; float pk = 1.0, wt = GW[i0], pp = GP[i0], rw = GR[i0];
  if (two) {   // 두 표면의 경계: 잡음과 높이(돌은 위로 · 흙은 틈으로)로 들쭉날쭉하게
    vec3 c1 = vec3(1.0), o1 = vec3(0.0); float r1 = 0.9, h1 = 0.5; if (near) phTex(GL[i1], GS[i1], GC[i1], GL[i1] == ${id('rock')} && pN.y < 0.76, vPW, pX, pY, pN, pD, c1, o1, r1, h1);
    float ww = mix(0.13, 0.6, smoothstep(15.0, 90.0, pD)); pk = smoothstep(-ww, ww, (w0 - w1) + ((z2.r - 0.5) * 1.1 + (ph - h1) * 0.6) * smoothstep(0.05, 0.4, w1)); pc = mix(c1 * GT[i1], pc, pk); po = mix(o1, po, pk); pr = mix(r1, pr, pk); ph = mix(h1, ph, pk); wt = mix(GW[i1], wt, pk); pp = mix(GP[i1], pp, pk); rw = mix(GR[i1], rw, pk);
  }
  pc *= ${snow ? '0.84 + 0.12 * z1.b * (0.55 + 0.9 * z2.g)' : '0.86 + 0.28 * z1.b * (0.55 + 0.9 * z2.g)'};   // 넓은 얼룩
  if (rw > 0.01 && pD < 120.0) { float q = sin(pw.x * 7.4 + (z2.r - 0.5) * 1.6); pc *= mix(1.0, ${snow ? '0.95 + 0.06' : '0.9 + 0.12'} * q, rw * (1.0 - smoothstep(45.0, 120.0, pD))); po.x += cos(pw.x * 7.4) * 0.16 * rw * (1.0 - smoothstep(20.0, 60.0, pD)); }
` + (snow || kd ? '' : `  { float sh = 1.0 - smoothstep(0.1, 1.1, vPW.y - ${f1(WATER_Y)} + (z2.r - 0.5) * 0.7); pc *= mix(1.0, 0.6, sh); pr = mix(pr, 0.35, sh * 0.8); }   // 물가: 젖은 땅
`) + (pud ? `  if (pp > 0.01 && pD < 220.0) { float fl = smoothstep(0.9955, 0.9985, pN.y) * pp, v = phPudN(pw) - ph * 0.02, q = smoothstep(${f1(pud - 0.05)}, ${f1(pud + 0.03)}, v) * fl; phPud = smoothstep(${f1(pud + 0.02)}, ${f1(pud + 0.05)}, v) * fl; pc *= mix(1.0, 0.62, q); pr = mix(pr, 0.4, q * 0.7); }
` : '') + `  if (wt > 0.01) { phPud = max(phPud, wt * smoothstep(0.62, 0.3, ph * 0.6 + (1.0 - wt) * 0.5)); }   // 논 · 얼음
  pc = mix(pc, pc * ${snow ? 'vec3(0.86, 0.95, 1.05)' : 'vec3(0.55, 0.53, 0.5)'}, phPud); po *= 1.0 - phPud; phLit(pN, po, pr, ${snow ? '0.8' : '1.1'});
  diffuseColor.rgb = pc;`;
    // 칼덴: 비탈의 바위에도 사진 (kdTerrainMat 의 GLSL 이 kRock 을 정한 다음)
    const late = kd ? (f) => f.replace('/*PH_ROCK*/', `if (kRk > 0.01 && pD < ${f1(FAR)}) { vec3 rc, ro; float rr, rh; phTex(${id('rock')}, ${f1(1 / 3.4)}, 0.95, pN.y < 0.76, vPW, pX, pY, pN, pD, rc, ro, rr, rh); kRock *= rc * 1.05; po = mix(po, ro, kRk); phLit(pN, po, 0.9, 1.3); phPud *= 1.0 - kRk; }`)
      .replace('/*PH_SNOW*/', `if (kSn > 0.01 && pD < ${f1(FAR)}) { vec3 rc, ro; float rr, rh; phTex(${id('snow')}, ${f1(1 / Photo.P.snow.sx)}, 0.4, false, vPW, pX, pY, pN, pD, rc, ro, rr, rh); kSw *= rc * 0.88; phLit(pN, mix(po, ro, kSn), 0.85, 0.8); phPud *= 1.0 - kSn; }`) : null;   // 이글피크 꼭대기의 눈
    return hook(m, 'terr' + (cfg.M.name || ''), { vx, vb, fx, main, sky: cfg.sky && (pud > 0 || slots.some((s) => s.wet)), late });
  }
  // 지형 칸의 꼭짓점: 표면 자리(sf0 …) — nx × nz 꼭짓점, at(i, j) = 표면 번호
  const isHard = (x, z) => { for (const h of cfg.hard) if ((x - h[0]) * (x - h[0]) + (z - h[1]) * (z - h[1]) < h[2]) return true; return false; };
  function attrs(g, cnt, surfAt) {
    const P = g.attributes.position.array;
    const nA = Math.ceil(cfg.slots.length / 4), A = []; for (let k = 0; k < nA; k++) A.push(new Uint8Array(cnt * 4));
    for (let v = 0; v < cnt; v++) { const s = surfAt(v), j = cfg.of[s === 5 && isHard(P[v * 3], P[v * 3 + 2]) ? 12 : s]; A[j >> 2][v * 4 + (j & 3)] = 255; }
    A.forEach((a, k) => g.setAttribute('sf' + k, new THREE.BufferAttribute(a, 4, true)));
  }
  // ---------- 도로 ---------- (리본 꼭짓점 rl = [가운데에서 옆으로 m, 반폭 — 갈림길 가까이는 99 = 가장자리 꾸밈 없음, 옆줄 1/0])
  function road(m, kind) {
    const { snow, pud } = cfg, I = Photo.inner, id = (l) => f1(I.id(l)), S = (l, k = 1) => f1(1 / (Photo.P[l].sx * k)), dirt = kind === 'dirt', base = cfg.w.xmas ? [0.33, 0.35, 0.38] : [0.285, 0.283, 0.27], sn = cfg.slots.find((s) => s.l === 'snow'), gr = cfg.slots.find((s) => s.s === 0) || cfg.slots[0];
    const vx = 'attribute vec3 rl; varying vec3 vRl;\n', fx = 'varying vec3 vRl;\n';
    const main = AX + `  vec2 pw = vPW.xz; vec4 z1 = texture2D(uNz, pw * 0.0213), z2 = texture2D(uNz, pw * 0.13); vec3 pc, po; float pr = 0.9, ph = 0.5, o = abs(vRl.x), hw = vRl.y, ed = hw - o, fw = max(0.012, fwidth(vRl.x));
  if (ed < 0.42 * z2.r * ${dirt ? '1.6' : '0.9'} - 0.02 + (texture2D(uNz, pw * 0.61).a - 0.5) * 0.12) discard;   // 들쭉날쭉한 가장자리
  pc = vec3(1.0); po = vec3(0.0); if (pD < ${f1(FAR)}) phTex(${id(dirt ? 'mud' : 'asphalt')}, ${S(dirt ? 'mud' : 'asphalt', dirt ? 1.5 : 1)}, ${dirt ? '0.8' : '0.95'}, false, vPW, pX, pY, pN, pD, pc, po, pr, ph);
  pc *= ${dirt ? 'diffuse * 1.12' : V3(base)}; pc *= 0.86 + 0.28 * z1.b * (0.55 + 0.9 * z2.g);
` + (dirt ? `  if (hw < 50.0) { float rt = exp(-pow((o - 1.05) * 2.6, 2.0)); pc *= 1.0 - 0.24 * rt; pr = mix(pr, 0.55, rt * 0.5);
    float mg = smoothstep(0.42, 0.7, z2.g + z1.r * 0.25 - o * 0.55) + smoothstep(0.75, 0.1, ed) * smoothstep(0.35, 0.75, z2.b); if (mg > 0.02 && pD < 120.0) { vec3 gc, go; float r1, h1; phTex(${id(gr.l)}, ${S(gr.l)}, ${f1(gr.ct)}, false, vPW, pX, pY, pN, pD, gc, go, r1, h1); mg = smoothstep(0.15, 0.95, mg + (h1 - ph) * 0.6) * 0.85; pc = mix(pc, gc * ${V3(gr.c)} * 0.86, mg); po = mix(po, go, mg); pr = mix(pr, r1, mg); } }
` : `  if (hw < 50.0) { float tr = exp(-pow((abs(o - hw * 0.5) - 0.78) * 2.8, 2.0)); pc *= 1.0 - 0.1 * tr;   // 바퀴가 지나는 자리
    pc = mix(pc, ${V3(snow ? [0.6, 0.62, 0.66] : [0.36, 0.33, 0.28])} * (0.7 + 0.6 * ph), smoothstep(0.75, 0.1, ed) * smoothstep(0.3, 0.7, z2.b) * 0.65);   // 길가의 흙먼지
    float ln = vRl.z * (1.0 - smoothstep(0.055 - fw * 0.5, 0.055 + fw * 0.5, abs(ed - 0.42))) * smoothstep(0.14, 0.5, z2.a * 0.6 + ph * 0.45); pc = mix(pc, vec3(0.78, 0.77, 0.72) * (0.8 + 0.35 * ph), ln * 0.85); }
`) + (sn ? `  { float s = smoothstep(0.5, 0.75, z2.r * 0.6 + z1.g * 0.4 + (hw < 50.0 ? 0.32 * smoothstep(1.3, 0.2, ed) - 0.12 : 0.0)); if (s > 0.01) { vec3 gc, go; float r1, h1; phTex(${id('snow')}, ${S('snow')}, 0.4, false, vPW, pX, pY, pN, pD, gc, go, r1, h1); pc = mix(pc, gc * ${V3(sn.c)}, s); po = mix(po, go, s); } }   // 쌓인 눈
` : '') + (pud ? `  if (pD < 220.0) { float fl = smoothstep(0.9955, 0.9985, pN.y), v = phPudN(pw) - ph * 0.02, q = smoothstep(${f1(pud - 0.05)}, ${f1(pud + 0.03)}, v) * fl; phPud = smoothstep(${f1(pud + 0.02)}, ${f1(pud + 0.05)}, v) * fl; pc *= mix(1.0, 0.6, q); pr = mix(pr, 0.4, q * 0.7); }
` : '') + `  pc = mix(pc, pc * vec3(0.55, 0.53, 0.5), phPud); po *= 1.0 - phPud; phLit(pN, po, pr, 1.0); diffuseColor.rgb = pc;`;
    return hook(m, 'road-' + kind + snow, { vx, vb: '  vRl = rl;\n', fx, main, sky: cfg.sky && pud > 0 });
  }
  // 가운데 점선: 닳은 칠
  function line(m) { return hook(m, 'line', { main: AX + '  { vec4 z2 = texture2D(uNz, vPW.xz * 0.13), z3 = texture2D(uNz, vPW.xz * 0.61); if (pD < 90.0 && z2.a * 0.6 + z3.a * 0.4 < 0.3) discard; diffuseColor.rgb *= 0.78 + 0.4 * z3.g; }' }); }
  // ---------- 소품 ---------- (색으로 갈래를 정함: 풀빛 = 잎 · 갈색 = 나무 · 나머지 = 바위 / 콘크리트) · hard = 바위 대신 콘크리트
  function prop(m, hard) {
    const I = Photo.inner, id = (l) => f1(I.id(l)), S = (l, k = 1) => f1(1 / (Photo.P[l].sx * k));
    return hook(m, 'prop' + (hard ? 'h' : ''), { after: AX + `  if (pD < 75.0) { vec3 bc = diffuseColor.rgb; float mx = max(bc.r, max(bc.g, bc.b)), mn = min(bc.r, min(bc.g, bc.b)), st = (mx - mn) / max(mx, 0.01), l = ${id(hard ? 'concrete' : 'rock')}, s = ${S(hard ? 'concrete' : 'rock')}, ct = ${hard ? '0.7' : '0.85'}, k = ${hard ? '0.8' : '1.2'};
    if (${hard ? 'bc.g > bc.r * 1.15 && bc.b < bc.g * 0.62' : 'bc.g > bc.r * 1.03 && bc.g >= bc.b * 1.02 && st > 0.3'}) { l = ${id('grass')}; s = ${S('grass', 0.8)}; ct = 0.95; k = 1.5; }
    else if (mx < 0.62 && bc.r > bc.b * 1.3 && bc.g > bc.r * 0.57 && st < 0.68) { l = ${id('plank')}; s = ${S('plank', 0.7)}; ct = 0.7; k = 0.9; }
    else if (st > 0.42) { ${hard ? `l = ${id('metal')}; s = ${S('metal')};` : ''} ct *= 0.6; } else if (mn > 0.78) ct *= 0.35;   // 칠한 것 · 눈처럼 흰 것은 옅게
    vec3 pc, po; float pr, ph; phTex(l, s, ct * (1.0 - smoothstep(48.0, 75.0, pD)), abs(pN.y) < 0.72, vPW, pX, pY, pN, pD, pc, po, pr, ph); diffuseColor.rgb = bc * pc; phLit(pN, po, 0.95, k); }` });
  }
  // 차량 난투 바닥: 그려 둔 경기장 무늬에 사진의 결을 곱함
  function derby(m, kind) {
    const I = Photo.inner, l = { bowl: 'mud', quarry: 'rock', icelake: 'snow' }[kind] || 'mud', id = f1(I.id(l));
    return hook(m, 'derby' + kind, { after: AX + `  if (pD < ${f1(FAR)}) { vec3 pc, po; float pr, ph; phTex(${id}, ${f1(1 / (Photo.P[l].sx * 1.6))}, ${l === 'snow' ? '0.3' : '0.7'}, pN.y < 0.72, vPW, pX, pY, pN, pD, pc, po, pr, ph); diffuseColor.rgb *= pc; phLit(pN, po, ${l === 'snow' ? '0.5' : '0.9'}, ${l === 'snow' ? '0.5' : '1.0'}); }` });
  }
  return { setup, hook, terrain, attrs, road, line, prop, derby, puddle, pudN, hardAt, get cfg() { return cfg; }, end() { cfg = null; } };
})();
