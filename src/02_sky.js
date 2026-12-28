// ============================================================
// 02_sky.js — 하늘 (v44.3 현실적인 하늘)
//  · 진짜 하늘 사진(Poly Haven CC0 「pure sky」 HDRI — assets/sky/README.md)을 tools/sky_bake.py 로 구운 4096×1024 WebP 한 장(약 0.2 MB)을 둥근 하늘에 입힌다
//    사진의 해가 가로 가운데 있어, 게임의 햇빛 방향(TIMES.dir)에 맞춰 돌리고 해 높이도 조금 당겨 맞춤 → 그림자와 해의 방향이 같다
//  · 지평선 가까이는 그 경기의 안개 색으로 녹아들어 먼 땅 · 바다와 이어짐 · 해 둘레 눈부심
//  · 사진은 로비가 뜬 뒤 · 경기를 만드는 동안 받고(서비스 워커가 캐시), 받기 전 · 받지 못했을 때는 예전 색 띠 → 오면 스르르 바뀜
//  · 품질 「낮음」 · 데이터 절약: 반 크기(2048×512) 사진
//  · 그리기: 불투명 물체를 모두 그린 뒤 맨 뒤 깊이에 (renderOrder) — 건물 · 땅에 가린 하늘은 계산하지 않음
//  · 로비 화면(LOBBY_FX)이 자기 하늘 색(env.top)을 정했으면 예전 색 띠 그대로 (11_game.js applyTime) — env.sky 를 적으면 사진 (크리스마스 로비)
//    skyAz: 사진의 해를 둘 방위(라디안) — 로비 카메라는 해를 등지고 서서, 노을 구름이 보이는 쪽으로 돌림 · skyTint: 곱하는 색
// ============================================================
// el: 사진 속 해 높이(도) · hz: 안개로 녹이는 높이(지평선 위, sin) · tint: 곱하는 색 · sun: 해 둘레에 더하는 빛 [색, 가운데 세기, 넓은 빛 세기]
const SKIES = {
  day: { el: 47.9, hz: 0.13, tint: [0.94, 1.03, 1.03], sun: [0xfff6e0, 0.55, 0.1] },
  dusk: { el: 7.1, hz: 0.1, tint: [1, 1, 1], sun: [0xffc27a, 0.6, 0.16] },
};
const Sky = (() => {
  const ADDR = /*LD_SKY*/null;   // build.js 가 { day: 'c/sky-day.해시.webp', day_s: …, dusk: …, dusk_s: … } 로 채움 (assets/sky/*.webp 모두)
  const D = {}, busy = {}, bad = {};   // D[id] = 텍스처 · bad[id] = 받지 못한 횟수
  const lite = () => SETTINGS.quality === 'low' || !!(typeof navigator !== 'undefined' && navigator.connection && navigator.connection.saveData);
  function load(id) {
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
uniform vec3 color; uniform vec3 uFog; uniform vec3 uSun; uniform vec3 uSunC; uniform vec2 uGl; uniform float uHz;
varying vec3 vD;
void main() {
  vec3 d = normalize(vD), c = skyLook(d);
  float s = max(dot(d, uSun), 0.0);
  c += uSunC * (pow(s, 700.0) * uGl.x + pow(s, 24.0) * uGl.y) * uMix;
  c = mix(uFog, min(c, vec3(1.0)), smoothstep(0.0, uHz, d.y));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;
  gl_FragColor = vec4(c * color, 1.0);
}`;
  // 하늘 유니폼 한 벌 (t = TIMES 칸) — 하늘 메시와 물웅덩이가 함께 씀
  function uniforms(t) {
    const S = SKIES[t.sky], L = Math.hypot(t.dir[0], t.dir[1], t.dir[2]) || 1, le = Math.asin(t.dir[1] / L) * 180 / Math.PI, r = Math.PI / 180;
    const el = clamp(le, S.el - 5, S.el + 8), az = t.skyAz !== undefined ? t.skyAz : Math.atan2(t.dir[0], -t.dir[2]), ce = Math.cos(el * r), k = t.skyTint || S.tint;
    return {
      uSky: { value: D[t.sky] || null }, uMix: { value: D[t.sky] ? 1 : 0 }, uEl: { value: new THREE.Vector2(el * r, S.el * r) }, uAz: { value: az }, uTint: { value: new THREE.Vector3(k[0], k[1], k[2]) },
      uTop: { value: new THREE.Color(t.top) }, uHor: { value: new THREE.Color(t.hor) },
      uSun: { value: new THREE.Vector3(Math.sin(az) * ce, Math.sin(el * r), -Math.cos(az) * ce) },
    };
  }
  // 사진이 도착하면 0.9초에 걸쳐 나타남
  function tick(U, st, id) {
    if (st.on) return; if (!U.uSky.value) { if (!D[id]) return; U.uSky.value = D[id]; st.t = performance.now(); }
    const k = Math.min(1, (performance.now() - st.t) / 900); U.uMix.value = k * k * (3 - 2 * k); st.on = k >= 1;
  }
  function dome(t, R) {
    const id = t.sky, S = SKIES[id]; for (const k in D) if (k !== id && D[k]) D[k].dispose();   // 다른 시간대 사진은 그래픽 메모리에서 내림 (다시 쓰면 저절로 올라감)
    load(id);
    const U = Object.assign(uniforms(t), { color: { value: new THREE.Color(1, 1, 1) }, uFog: { value: new THREE.Color(t.fog) }, uSunC: { value: new THREE.Color(S.sun[0]) }, uGl: { value: new THREE.Vector2(S.sun[1], S.sun[2]) }, uHz: { value: t.skyHz || S.hz } });
    const m = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), new THREE.ShaderMaterial({ uniforms: U, vertexShader: V, fragmentShader: F, side: THREE.BackSide, depthWrite: false, fog: false }));
    m.material.color = U.color.value;   // 로비 연출이 하늘 밝기를 바꿀 때 (10_partyfx.js · 재질의 color)
    m.renderOrder = 1000; m.frustumCulled = false; const st = { on: !!D[id], t: 0 };
    m.onBeforeRender = (r, sc) => { tick(U, st, id); if (cur) tick(cur, cur.st, cur.id); if (sc.fog) U.uFog.value.copy(sc.fog.color); };
    m.userData.sky = id;
    return m;
  }
  // 경기 하나가 함께 쓰는 하늘 유니폼 (땅 · 도로의 고인 물 — 02_world_photo_map.js) · 하늘 메시가 그려질 때마다 함께 나타남
  let cur = null;
  function share(t) { cur = null; if (!t || !t.sky || !SKIES[t.sky]) return null; cur = uniforms(t); Object.defineProperty(cur, 'st', { value: { on: !!D[t.sky], t: 0 } }); Object.defineProperty(cur, 'id', { value: t.sky }); return cur; }
  return { load, dome, uniforms, tick, share, get cur() { return cur; }, LOOK, get ready() { return Object.keys(D); }, tex: (id) => D[id] || null };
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
