// ============================================================
// 02_sky.js — 하늘 (v44.3 현실적인 하늘)
//  · 진짜 하늘 사진(Poly Haven CC0 「pure sky」 HDRI — assets/sky/README.md)을 tools/sky_bake.py 로 구운 4096×1024 WebP 한 장(약 0.2 MB)을 둥근 하늘에 입힌다
//    사진의 해가 가로 가운데 있어, 게임의 햇빛 방향(TIMES.dir)에 맞춰 돌리고 해 높이도 조금 당겨 맞춤 → 그림자와 해의 방향이 같다
//  · 지평선 가까이는 그 경기의 안개 색으로 녹아들어 먼 땅 · 바다와 이어짐 · 해 둘레 눈부심
//  · 사진은 로비가 뜬 뒤 · 경기를 만드는 동안 받고(서비스 워커가 캐시), 받기 전 · 받지 못했을 때는 예전 색 띠 → 오면 스르르 바뀜
//  · 품질 「낮음」 · 데이터 절약: 반 크기(2048×512) 사진
//  · 그리기: 불투명 물체를 모두 그린 뒤 맨 뒤 깊이에 (renderOrder) — 건물 · 땅에 가린 하늘은 계산하지 않음
//  · 로비 화면(LOBBY_FX)이 자기 하늘 색(env.top)을 정했으면 예전 색 띠 그대로 (11_game.js applyTime) — env.sky 를 적으면 사진 (크리스마스 로비)
//  · v46 섞는 하늘(SKIES 의 mix): 사진 세 장(밤 · 새벽 · 해돋이)을 정한 비율로 그래픽 메모리 안의 그림 한 장에 섞어 그 그림을 씀 — 하늘 · 물웅덩이 셰이더는 그대로.
//    비율은 08_dawn.js 가 경기 진행에 따라 바꾸고, 그림은 세로 띠 16개로 나눠 몇 프레임에 하나씩만 다시 그림(한 번에 그리는 부담이 없게) · 달과 반짝이는 별은 하늘 셰이더가 그림
//    skyAz: 사진의 해를 둘 방위(라디안) — 로비 카메라는 해를 등지고 서서, 노을 구름이 보이는 쪽으로 돌림 · skyTint: 곱하는 색
// ============================================================
// el: 사진 속 해 높이(도) · hz: 안개로 녹이는 높이(지평선 위, sin) · tint: 곱하는 색 · sun: 해 둘레에 더하는 빛 [색, 가운데 세기, 넓은 빛 세기]
const SKIES = {
  day: { el: 47.9, hz: 0.13, tint: [0.94, 1.03, 1.03], sun: [0xfff6e0, 0.55, 0.1] },
  dusk: { el: 7.1, hz: 0.1, tint: [1, 1, 1], sun: [0xffc27a, 0.6, 0.16] },
  sunrise: { soft: 1, el: 2.1, hz: 0.035, tint: [1, 1, 1], sun: [0xffd9a0, 0.5, 0.2] },   // 새해 로비
  first: { mix: ['night', 'dawn', 'sunrise'], el: 2.1, hz: 0.07, tint: [1, 1, 1], sun: [0xffc890, 0.6, 0.16] },   // 「첫 해돋이」 경기
};
const Sky = (() => {
  const ADDR = /*LD_SKY*/null;   // build.js 가 { day: 'c/sky-day.해시.webp', day_s: …, dusk: …, dusk_s: … } 로 채움 (assets/sky/*.webp 모두)
  const D = {}, busy = {}, bad = {};   // D[id] = 텍스처 · bad[id] = 받지 못한 횟수
  const lite = () => SETTINGS.quality === 'low' || !!(typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData);
  // ---------- 섞는 하늘 ----------
  const MX = { rt: null, m: null, sc: null, cam: null, i: 0, n: 16 };
  let dyn = null;   // 이 경기의 움직이는 유니폼 (하늘 · 물웅덩이가 같은 값 객체를 씀 — 08_dawn.js 가 바꿈)
  function mixLoad(id) {
    if (D[id]) return Promise.resolve(D[id]); if (busy[id]) return busy[id];
    return (busy[id] = Promise.all(SKIES[id].mix.map(load)).then((T) => {
      busy[id] = null; if (T.some((x) => !x) || !G.renderer) return null;
      const w = Math.min(T[0].image.width, lite() || IS_TOUCH ? 2048 : 4096);
      MX.rt = new THREE.WebGLRenderTarget(w, w / 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: false, depthBuffer: false, stencilBuffer: false });
      if (!MX.sc) {
        MX.m = new THREE.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, c: { value: null }, w: { value: new THREE.Vector3(1, 0, 0) } }, depthTest: false, depthWrite: false,
          vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
          fragmentShader: 'uniform sampler2D a; uniform sampler2D b; uniform sampler2D c; uniform vec3 w; varying vec2 v; void main() { gl_FragColor = vec4(texture2D(a, v).rgb * w.x + texture2D(b, v).rgb * w.y + texture2D(c, v).rgb * w.z, 1.0); }' });
        MX.sc = new THREE.Scene(); MX.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), MX.m); q.frustumCulled = false; MX.sc.add(q);
      }
      const U = MX.m.uniforms; U.a.value = T[0]; U.b.value = T[1]; U.c.value = T[2]; mixDraw(true); return (D[id] = MX.rt.texture);
    }));
  }
  function mixDraw(all) {
    const r = G.renderer, rt = MX.rt; if (!rt || !r || GLX.lost) return;
    const old = r.getRenderTarget(), ac = r.autoClear, W = rt.width / MX.n; MX.i = (MX.i + 1) % MX.n;
    rt.scissorTest = !all; if (!all) rt.scissor.set(MX.i * W, 0, W, rt.height);
    r.autoClear = false; r.setRenderTarget(rt); r.render(MX.sc, MX.cam); r.setRenderTarget(old); r.autoClear = ac;
  }
  function mixFree() { if (!MX.rt) return; MX.rt.dispose(); MX.rt = null; for (const k in SKIES) if (SKIES[k].mix) { D[k] = null; for (const q of SKIES[k].mix) if (D[q]) D[q].dispose(); } }
  // w = [밤, 새벽, 해돋이] · all: 한 번에 다 (경기 시작 · 이어하기), 아니면 띠 하나
  function mix(w, all) { if (!MX.m) return; MX.m.uniforms.w.value.fromArray(w); mixDraw(all); }
  function load(id) {
    if (SKIES[id] && SKIES[id].mix) return mixLoad(id);
    if (D[id] || !ADDR || typeof Image === 'undefined' || location.protocol === 'file:') return Promise.resolve(D[id] || null);
    if (busy[id]) return busy[id];
    const url = (lite() && ADDR[id + '_s']) || ADDR[id]; if (!url) return Promise.resolve(null);
    const im = new Image(); im.decoding = 'async'; im.src = url;
    const got = im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; });
    return (busy[id] = got.then(() => {
      const t = new THREE.Texture(im); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.format = THREE.RGBFormat; t.needsUpdate = true;
      if (G.renderer && !GLX.lost) G.renderer.initTexture(t);   // 도착하자마자 올려 둠 (경기 중에 와도 그리는 순간 멈칫하지 않게)
      D[id] = t; busy[id] = null; bad[id] = 0; return t;
    }).catch((e) => { busy[id] = null; const n = bad[id] = (bad[id] || 0) + 1; if (n < 6) setTimeout(() => load(id), 2000 * 2 ** n); console.warn('하늘 사진을 받지 못함 — 색 띠로', id, e && e.message); return null; }));
  }
  const V = `varying vec3 vD;
void main() { vD = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww; }`;
  // 방향 → 사진 색 (물웅덩이 반사도 같은 식을 씀 — 02_world_photo.js) · uEl = [게임에서 해가 보일 높이, 사진 속 해 높이] · uAz = 해의 방위
  const LOOK = `
uniform sampler2D uSky; uniform vec2 uEl; uniform float uAz; uniform float uMix; uniform vec3 uTint; uniform vec3 uTop; uniform vec3 uHor;
vec3 skyLook(vec3 d) {
  float y = clamp(d.y, 0.0, 1.0), el = asin(y);
  vec3 g = mix(uHor, uTop, clamp(y * 1.6, 0.0, 1.0));
  if (uMix <= 0.0) return g;
  float e = el < uEl.x ? el * uEl.y / uEl.x : uEl.y + (el - uEl.x) * (1.5707963 - uEl.y) / (1.5707963 - uEl.x);
  return mix(g, texture2D(uSky, vec2(0.5 + (atan(d.x, -d.z) - uAz) * 0.15915494, 1.0 - e * 0.63661977)).rgb * uTint, uMix);
}`;
  const F = LOOK + `
#ifdef SKY_MIX
uniform vec4 uMoon; uniform float uStar; uniform float uTw;
#endif
uniform vec3 color; uniform vec3 uFog; uniform vec3 uSun; uniform vec3 uSunC; uniform vec2 uGl; uniform float uHz;
varying vec3 vD;
void main() {
  vec3 d = normalize(vD), c = skyLook(d);
  float s = max(dot(d, uSun), 0.0);
#ifndef SKY_SOFT
  c += uSunC * (pow(s, 700.0) * uGl.x + pow(s, 24.0) * uGl.y) * uMix;
#else
  { vec3 gl = vec3(1.0, 0.56, 0.34) * (pow(s, 24.0) * uGl.y + pow(s, 260.0) * uGl.x * 0.5) + vec3(1.0, 0.9, 0.76) * pow(s, 1400.0) * uGl.x * 1.5; c = 1.0 - (1.0 - min(c, vec3(1.0))) * (1.0 - min(gl, vec3(1.0)) * uMix); }   // 밝은 노을에 더해도 누렇게 잘리지 않게 (스크린 섞기)
#endif
#ifdef SKY_MIX
  if (uStar > 0.01 && d.y > 0.02) {   // 반짝이는 별 몇백 개 (사진의 별 위에 · 화면 배율과 상관없이 또렷하게)
    vec3 q = d * 46.0, id = floor(q); float h = fract(sin(dot(id, vec3(127.1, 311.7, 74.7))) * 43758.5453);
    if (h > 0.955) { float h2 = fract(h * 917.3), h3 = fract(h * 3571.7); vec3 sp = normalize(id + 0.3 + 0.4 * vec3(h2, h3, fract(h * 7919.1))); float k = (h2 * h2 * 0.9 + 0.25);
      c += mix(vec3(0.72, 0.84, 1.0), vec3(1.0, 0.9, 0.74), h3) * smoothstep(0.0021, 0.0002, distance(d, sp)) * k * (0.66 + 0.34 * sin(uTw * (1.5 + h3 * 4.0) + h * 900.0)) * uStar * smoothstep(0.02, 0.22, d.y); } }
  if (uMoon.w > 0.01) { float m = dot(d, uMoon.xyz);   // 달: 바다 무늬 · 둘레 달무리
    if (m > 0.9) { vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), uMoon.xyz)), my = cross(uMoon.xyz, mx); vec2 q = vec2(dot(d, mx), dot(d, my)) / 0.026; float r = length(q), cr = 0.0;
      cr += smoothstep(0.42, 0.08, length(q - vec2(-0.3, 0.3))) * 0.3 + smoothstep(0.3, 0.05, length(q - vec2(0.22, 0.42))) * 0.24 + smoothstep(0.34, 0.06, length(q - vec2(0.38, 0.02))) * 0.26 + smoothstep(0.5, 0.1, length(q - vec2(-0.46, -0.12))) * 0.2 + smoothstep(0.2, 0.02, length(q - vec2(0.1, -0.52))) * -0.14;
      c += vec3(0.42, 0.55, 0.85) * (0.3 * exp(-max(r - 1.0, 0.0) * 0.5) + 0.12 * exp(-r * 0.09)) * smoothstep(0.9, 0.965, m) * uMoon.w; c = mix(c, vec3(1.0, 0.985, 0.93) * (1.0 - cr) * (1.0 - 0.16 * r * r), smoothstep(1.0, 0.93, r) * uMoon.w); } }
#endif
  c = mix(uFog, min(c, vec3(1.0)), smoothstep(0.0, uHz, d.y));
#ifdef SKY_SOFT
  c = mix(c, vec3(1.0, 0.965, 0.83), smoothstep(0.99952, 0.99968, s) * min(1.0, uGl.x * 1.9) * uMix);   // 떠오르는 해의 둥근 얼굴
#endif
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;
  gl_FragColor = vec4(c * color, 1.0);
}`;
  // 하늘 유니폼 한 벌 (t = TIMES 칸) — 하늘 메시와 물웅덩이가 함께 씀
  function uniforms(t) {
    const S = SKIES[t.sky], L = Math.hypot(t.dir[0], t.dir[1], t.dir[2]) || 1, le = Math.asin(t.dir[1] / L) * 180 / Math.PI, r = Math.PI / 180;
    if (S.mix) return dynU(t);
    const el = t.skyEl !== undefined ? t.skyEl : clamp(le, S.el - 5, S.el + 8), az = t.skyAz !== undefined ? t.skyAz : Math.atan2(t.dir[0], -t.dir[2]), ce = Math.cos(el * r), k = t.skyTint || S.tint;
    return {
      uSky: { value: D[t.sky] || null }, uMix: { value: D[t.sky] ? 1 : 0 }, uEl: { value: new THREE.Vector2(el * r, S.el * r) }, uAz: { value: az }, uTint: { value: new THREE.Vector3(k[0], k[1], k[2]) },
      uTop: { value: new THREE.Color(t.top) }, uHor: { value: new THREE.Color(t.hor) },
      uSun: { value: new THREE.Vector3(Math.sin(az) * ce, Math.sin(el * r), -Math.cos(az) * ce) },
    };
  }
  // 섞는 하늘: 움직이는 값은 모두 같은 객체 · 사진(uSky)과 나타나는 정도(uMix)만 쓰는 곳마다 따로
  function dynU(t) {
    if (!dyn) { const V3 = THREE.Vector3; dyn = { uEl: { value: new THREE.Vector2(0.06, 2.1 * Math.PI / 180) }, uAz: { value: t.skyAz || 0 }, uTint: { value: new V3(1, 1, 1) }, uTop: { value: new THREE.Color(t.top) }, uHor: { value: new THREE.Color(t.hor) }, uSun: { value: new V3(0, 0, -1) } }; }
    return Object.assign({ uSky: { value: D[t.sky] || null }, uMix: { value: D[t.sky] ? 1 : 0 } }, dyn);
  }
  // 사진이 도착하면 0.9초에 걸쳐 나타남
  function tick(U, st, id) {
    if (st.on) return; if (!U.uSky.value) { if (!D[id]) return; U.uSky.value = D[id]; st.t = performance.now(); }
    const k = Math.min(1, (performance.now() - st.t) / 900); U.uMix.value = k * k * (3 - 2 * k); st.on = k >= 1;
  }
  function dome(t, R) {
    const id = t.sky, S = SKIES[id]; if (S.mix) dyn = null; else mixFree();
    for (const k in D) if (k !== id && D[k] && !(S.mix && S.mix.includes(k))) D[k].dispose();   // 다른 시간대 사진은 그래픽 메모리에서 내림 (다시 쓰면 저절로 올라감)
    load(id);
    const U = Object.assign(uniforms(t), { color: { value: new THREE.Color(1, 1, 1) }, uFog: { value: new THREE.Color(t.fog) }, uSunC: { value: new THREE.Color(S.sun[0]) }, uGl: { value: new THREE.Vector2(S.sun[1], S.sun[2]) }, uHz: { value: t.skyHz || S.hz } });
    if (S.mix) Object.assign(dyn, { uSunC: U.uSunC, uGl: U.uGl, uHz: U.uHz, uMoon: U.uMoon = { value: new THREE.Vector4(0, 1, 0, 0) }, uStar: U.uStar = { value: 0 }, uTw: U.uTw = { value: 0 } });
    const m = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), new THREE.ShaderMaterial({ uniforms: U, defines: S.mix ? { SKY_MIX: 1, SKY_SOFT: 1 } : S.soft ? { SKY_SOFT: 1 } : {}, vertexShader: V, fragmentShader: F, side: THREE.BackSide, depthWrite: false, fog: false }));
    m.material.color = U.color.value;   // 로비 연출이 하늘 밝기를 바꿀 때 (10_partyfx.js · 재질의 color)
    m.renderOrder = 1000; m.frustumCulled = false; const st = { on: !!D[id], t: 0 };
    m.onBeforeRender = (r, sc) => { tick(U, st, id); if (cur) tick(cur, cur.st, cur.id); if (sc.fog) U.uFog.value.copy(sc.fog.color); };
    m.userData.sky = id;
    return m;
  }
  // 경기 하나가 함께 쓰는 하늘 유니폼 (땅 · 도로의 고인 물 — 02_world_photo_map.js) · 하늘 메시가 그려질 때마다 함께 나타남
  let cur = null;
  function share(t) { cur = null; if (!t || !t.sky || !SKIES[t.sky]) return null; cur = uniforms(t); Object.defineProperty(cur, 'st', { value: { on: !!D[t.sky], t: 0 } }); Object.defineProperty(cur, 'id', { value: t.sky }); return cur; }
  return { load, dome, uniforms, tick, share, mix, get dyn() { return dyn; }, get cur() { return cur; }, LOOK, get ready() { return Object.keys(D); }, tex: (id) => D[id] || null };
})();
// 하늘 메시: t.sky 가 있으면 사진 하늘, 없으면 예전 색 띠 (자기 하늘 색을 정한 로비 화면)
function skyDome(t, R = 1500) {
  if (t.sky && SKIES[t.sky]) return Sky.dome(t, R);
  const g = new THREE.SphereGeometry(R, 24, 12), col = [], top = new THREE.Color(t.top), hor = new THREE.Color(t.hor), c = new THREE.Color();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / R; c.copy(hor).lerp(top, clamp(y * 1.6, 0, 1)); if (y < 0) c.copy(hor).multiplyScalar(0.8); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -1;
  return m;
}
