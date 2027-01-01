// ============================================================
// 05_models.js — 정밀 3D 모델과 인벤토리 아이콘
//  · 총기: 본체 + 움직이는 부품(탄창·장전손잡이·펌프·볼트·슬라이드·급탄 덮개·꺾이는 총열)
//    VK9·P-19는 여기, 나머지 12종은 05_models_guns.js
//  · 조준경 7종(레드닷·홀로·2·3·4·6·8배), 보정기·수직손잡이·대용량 탄창
//  · 탄약·회복·방어구·가방·투척 아이템 (라벨은 캔버스로 그린 자체 디자인)
//  · 재질은 광택 금속 / 무광 금속 / 비금속 3계열로 묶고 색은 정점 색으로 → 드로우콜 최소화
//  · 같은 부품의 지오메트리는 한 번만 만들고 모든 인스턴스가 공유
//  · 아이콘: 스튜디오 조명으로 오프스크린 렌더 → PNG data URL
// ============================================================
const Models = (() => {
  let R = null, ENV = null;
  const CLS = {}, TEXMAT = {}, TEX = {}, CL = {}, ICON = {};
  const WHITE = new THREE.Color(1, 1, 1);
  const KIND2CLS = { metal: 'metal', brass: 'metal', alu: 'metal', gunmetal: 'matte', anod: 'matte', foil: 'matte', shell: 'matte', polymer: 'diel', rubber: 'diel', wood: 'diel', cloth: 'diel', paper: 'diel' };
  // gd(데모 · 총 사실화): [무늬, 닳음 0~1, 거칠기 가감 -0.5~0.5] — 정점마다 남겨 셰이더가 표면 질감을 그린다 (아래 GD_*)
  const M = (kind, color, gd) => ({ desc: true, cls: KIND2CLS[kind] || 'diel', color: new THREE.Color(color), kind, gd });
  // 총 거리 단계: buildGun 이 간략 모델을 만드는 동안 lo = true → 05_models_gun0.js 도구가 작은 부품을 빼고 곡선 마디를 줄인다
  const Q = { lo: false };
  // ---------- 표면 질감(데모 · 총 사실화): 정점 속성 gd(무늬·닳음·거칠기)로 법선을 흔들고 색·거칠기를 바꾼다 ----------
  //  무늬 1 사출 플라스틱 결 · 2 오톨도톨한 손잡이 · 3 널링(마름모) · 4 나뭇결 · 5 고무 줄무늬 · 6 인산염 처리 · 7 선반 가공 결 · 8 세로 홈 · 9 체크무늬(나무)
  //  · 총 공간(객체 좌표, m) 기준 절차 무늬 → 합친 지오메트리에 UV 가 없어도 됨 · 화면 미분(dFdx)으로 범프 → 높이 계산 한 번
  //  · 무늬 한 칸이 화소보다 작아지면(멀리) 흐려 없앰(반짝임 방지) · gd 가 없는 메시(아이템·장비)는 (0,0,0) → 아무것도 안 함
  //  · 총기 스킨 재질(05_models_gskin.js makeMat)도 같은 패치를 받아 스킨 위에도 질감이 보임 (GD_SKIN: 나뭇결 색은 약하게)
  const GD_V = 'attribute vec3 gd;\nvarying vec3 vGd;\nvarying vec3 vGdP;\nvarying vec3 vGdN;\n';
  const GD_VB = '\n\tvGd = gd; vGdP = position; vGdN = normal;\n';
  const GD_F = `varying vec3 vGd; varying vec3 vGdP; varying vec3 vGdN;
float gdH(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float gdN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gdH(i), gdH(i + vec3(1.0, 0.0, 0.0)), f.x), mix(gdH(i + vec3(0.0, 1.0, 0.0)), gdH(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(gdH(i + vec3(0.0, 0.0, 1.0)), gdH(i + vec3(1.0, 0.0, 1.0)), f.x), mix(gdH(i + vec3(0.0, 1.0, 1.0)), gdH(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z); }
vec2 gdUV(vec3 p, vec3 n) { vec3 a = abs(n); return a.x > a.y && a.x > a.z ? p.zy : a.y > a.z ? p.zx : p.xy; }
vec3 gdPert(vec3 gsx, vec3 gsy, vec3 gsn, vec2 gdh, float gfd) { vec3 gR1 = cross(gsy, gsn), gR2 = cross(gsn, gsx); float gDet = dot(gsx, gR1) * gfd;	// three 가 r1·r0 등을 #define 하므로 이름 주의
  vec3 gGr = sign(gDet) * (gdh.x * gR1 + gdh.y * gR2); return normalize(abs(gDet) * gsn - gGr); }
`;
  const GD_COL = `
	float gdT = floor(vGd.x * 255.0 + 0.5), gdFp = length(fwidth(vGdP)), gdWd = 0.0;
	#ifdef GD_SKIN
	float gdCK = gsMode > 0.5 ? 0.3 : 1.0;
	#else
	float gdCK = 1.0;
	#endif
	if (gdT > 3.5 && gdT < 4.5 || gdT > 8.5 && gdT < 9.5) {	// 나뭇결: 총 길이(z) 방향 결 + 나이테 줄 + 물관 점
		vec3 gw = vGdP + vec3(0.0, gdN(vGdP * vec3(70.0, 70.0, 9.0)) * 0.006, gdN(vGdP * 31.0) * 0.02);
		float gl = fract((gw.y * 1.0 + gw.x * 0.35) * 330.0), gp = gdN(vec3(vGdP.x * 900.0, vGdP.y * 900.0, vGdP.z * 60.0));
		gdWd = smoothstep(0.55, 0.95, gl) * (0.55 + 0.45 * gdN(vGdP * vec3(160.0, 160.0, 24.0))) * (1.0 - smoothstep(0.0005, 0.002, gdFp));
		diffuseColor.rgb *= mix(1.0, (1.0 - 0.38 * gdWd) * (0.93 + 0.14 * gp), gdCK);
	}
	float gdWear = 0.0;
	if (vGd.y > 0.003) {	// 닳은 모서리: 축과 어긋난 법선(모따기·둥근 모서리)에 얼룩지게 → 밝은 바탕이 드러남
		vec3 ga = abs(normalize(vGdN)); float gm = max(ga.x, max(ga.y, ga.z));
		gdWear = smoothstep(0.985, 0.8, gm) * vGd.y * smoothstep(0.32, 0.72, gdN(vGdP * 210.0) * 0.7 + gdN(vGdP * 1100.0) * 0.3);
		diffuseColor.rgb = mix(diffuseColor.rgb, max(diffuseColor.rgb * 2.1, vec3(0.3, 0.3, 0.31)), gdWear * 0.55);
	}
`;
  const GD_NRM = `
	float gdH0 = 0.0, gdDp = 0.0;
	if (gdT > 0.5) {
		float gdC = 0.001; vec3 gq = vGdP;
		if (gdT < 1.5) { gdC = 0.0012; gdH0 = gdN(gq * 820.0); gdDp = 0.00006; }
		else if (gdT < 2.5) { gdC = 0.0009; gdH0 = smoothstep(0.42, 0.78, gdN(gq * 1250.0)) * 0.8 + gdN(gq * 3100.0) * 0.2; gdDp = 0.00028; }
		else if (gdT < 3.5) { gdC = 0.0016; vec2 u = gdUV(gq, vGdN) * 2780.0; gdH0 = abs(sin(u.x + u.y)) * abs(sin(u.x - u.y)); gdDp = 0.00032; }
		else if (gdT < 4.5) { gdC = 0.0016; gdH0 = gdWd * 0.6 + gdN(vec3(gq.x * 700.0, gq.y * 700.0, gq.z * 50.0)) * 0.4; gdDp = 0.00008; }
		else if (gdT < 5.5) { gdC = 0.004; gdH0 = smoothstep(0.15, 0.85, abs(sin(gq.y * 785.0))); gdDp = 0.0005; }
		else if (gdT < 6.5) { gdC = 0.0005; gdH0 = gdN(gq * 2600.0); gdDp = 0.00003; }
		else if (gdT < 7.5) { gdC = 0.0006; gdH0 = gdN(vec3(gq.x * 60.0, gq.y * 60.0, gq.z * 3800.0)); gdDp = 0.000025; }
		else if (gdT < 8.5) { gdC = 0.002; gdH0 = smoothstep(0.25, 0.75, abs(sin(gq.z * 1700.0))); gdDp = 0.00035; }
		else { gdC = 0.0022; vec2 u = gdUV(gq, vGdN) * 2000.0; gdH0 = abs(sin(u.x + u.y)) * abs(sin(u.x - u.y)) * 0.8 + gdWd * 0.2; gdDp = 0.0003; }
		gdDp *= 1.0 - smoothstep(gdC * 0.18, gdC * 0.55, gdFp);
		roughnessFactor = clamp(roughnessFactor + (gdT > 5.5 && gdT < 6.5 ? (gdH0 - 0.5) * 0.18 : gdT > 1.5 && gdT < 2.5 ? 0.08 : 0.0), 0.04, 1.0);
	}
	vec2 gdDH = vec2(dFdx(gdH0), dFdy(gdH0)) * gdDp; vec3 gdSx = dFdx(-vViewPosition), gdSy = dFdy(-vViewPosition);	// 미분은 분기 밖에서
	if (gdDp > 0.0) normal = gdPert(gdSx, gdSy, normal, gdDH, faceDirection);
	if (vGd.z > 0.002) roughnessFactor = clamp(roughnessFactor + vGd.z - 0.5, 0.04, 1.0);
	roughnessFactor = clamp(roughnessFactor - gdWear * 0.25, 0.04, 1.0);
`;
  function gdPatch(sh) {
    sh.vertexShader = sh.vertexShader.replace('void main() {', GD_V + 'void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>' + GD_VB);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', GD_F + 'void main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>' + GD_COL)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + GD_NRM);
    return sh;
  }
  function gdMat(m) { m.onBeforeCompile = gdPatch; m.customProgramCacheKey = () => 'gd1'; m.extensions = { derivatives: true }; return m; }
  // 정점마다 남기는 재질 종류(총기 스킨이 부위별로 칠할 때 씀): 0 플라스틱 · 1 나무 · 2 무광 금속 · 3 광택 금속 · 4 황동 · 5 고무 · 6 천·종이
  //  8 탄두 껍데기(shell, v21 판처파우스트): 스킨이 탄두를 따로 칠할 수 있다(GSKINS 의 head). 정하지 않은 스킨은 몸체처럼 (7 = 부속품 발광, 05_models_gparts.js)
  const KD = { polymer: 0, wood: 1, gunmetal: 2, anod: 2, metal: 3, alu: 3, brass: 4, rubber: 5, cloth: 6, paper: 6, foil: 6, shell: 8 };
  const FONT = '"Saira Condensed","Arial Narrow",Arial,sans-serif';

  // ---------- 환경광(반사) ----------
  function makeEnv(r) {
    const pm = new THREE.PMREMGenerator(r), sc = new THREE.Scene();
    const geo = new THREE.SphereGeometry(10, 32, 16), col = [], p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 10;
      if (y > 0) col.push(lerp(0.5, 0.78, y), lerp(0.55, 0.84, y), lerp(0.6, 0.95, y));
      else col.push(0.2 + 0.12 * (1 + y), 0.18 + 0.1 * (1 + y), 0.15 + 0.08 * (1 + y));
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const box = (x, y, z, w, h, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * 0.97), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    box(0, 8, 2, 9, 5, 3.2); box(-8, 3, -1, 3, 7, 1.7); box(6, 2, -6, 5, 4, 1.3); box(3, 1, 8, 6, 2, 0.9);
    const rt = pm.fromScene(sc, 0.02);
    pm.dispose();
    // v23: 렌더 타깃(GPU 에만 있음)을 CPU 사본(DataTexture · 768×768 RGBA 약 2.4MB)으로 바꿔 둔다 — 화면(GL)이 끊겼다 돌아오면
    //  three 가 GPU 에만 있던 것은 빈 텍스처로 다시 만들어 금속 반사가 까맣게 됐다. CPU 사본은 그대로 다시 올라감 (11_game.js GLX)
    const t = rt.texture, w = rt.width, h = rt.height, px = new Uint8Array(w * h * 4);
    r.readRenderTargetPixels(rt, 0, 0, w, h, px);
    let any = false; for (let i = 0; i < px.length && !any; i += 4) any = px[i] !== 0 || px[i + 1] !== 0 || px[i + 2] !== 0;
    if (!any) return t;   // 읽지 못함(빈 값): 예전처럼 렌더 타깃 그대로
    const env = new THREE.DataTexture(px, w, h, t.format, t.type, t.mapping, t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.encoding);
    env.name = t.name; rt.dispose();
    return env;
  }
  // v46 반사 밝기 (시간대가 바뀌는 경기 — 08_dawn.js): 같은 텍스처의 값을 색마다 k 배(0~1)로 다시 써서 올린다 → 금속 · 얼굴 · 차의 반사가 함께 어두워짐 (RGBE: 지수와 가수로)
  //  soft: 59만 칸을 한꺼번에 고치면 휴대폰에서 멈칫하므로 여러 프레임에 나눠 고치고(envStep) 다 되면 한 번에 올림
  let ENV0 = null, ENVK = '1,1,1', EJ = null;
  function envTint(r, g, b, soft) {
    const E = ENV; if (!E || !E.isDataTexture) return; const key = [r, g, b].map((v) => clamp(v, 0.02, 1).toFixed(3)).join(); if (key === ENVK) return; ENVK = key;
    if (!ENV0) ENV0 = E.image.data.slice(); const sh = Math.min(0, Math.floor(Math.log2(Math.max(r, g, b, 0.02))) + 1), q = 2 ** -sh; EJ = { sh, a: r * q, e: g * q, f: b * q, i: 0 }; if (!soft) envStep(Infinity);
  }
  function envStep(n = 24576) {   // n: 이번에 고칠 칸 수 · 끝났으면 false
    if (!EJ) return false; const d = ENV.image.data, { sh, a, e, f } = EJ, to = Math.min(d.length, EJ.i + n * 4);
    for (let i = EJ.i; i < to; i += 4) { d[i] = ENV0[i] * a + 0.5; d[i + 1] = ENV0[i + 1] * e + 0.5; d[i + 2] = ENV0[i + 2] * f + 0.5; d[i + 3] = ENV0[i + 3] ? Math.max(0, ENV0[i + 3] + sh) : 0; }
    EJ.i = to; if (to < d.length) return true; EJ = null; ENV.needsUpdate = true; return false;
  }
  function init(renderer) {
    R = renderer;
    try { ENV = makeEnv(renderer); } catch (e) { console.warn('환경맵 생성 실패', e); ENV = null; }
    const S = (o) => new THREE.MeshStandardMaterial(Object.assign({ envMap: ENV }, o));
    CLS.metal = S({ vertexColors: true, roughness: 0.32, metalness: 0.9, envMapIntensity: 0.85 });
    CLS.matte = S({ vertexColors: true, roughness: 0.52, metalness: 0.5, envMapIntensity: 0.6 });
    CLS.diel = S({ vertexColors: true, roughness: 0.8, metalness: 0.0, envMapIntensity: 0.22 });
    for (const k of ['metal', 'matte', 'diel']) gdMat(CLS[k]);   // 데모: 총 표면 질감 (gd 가 없는 메시는 그대로)
    CLS.glass = S({ color: 0xb4dcf5, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.18, depthWrite: false, envMapIntensity: 1.6 });
    CLS.lens = S({ color: 0x14233a, roughness: 0.02, metalness: 0.9, envMapIntensity: 1.9 });
    CLS.glow = new THREE.MeshBasicMaterial({ color: 0xff5a2e });
    // v37.93 조준경 렌즈 — 대물(호박·녹색)·접안(남보라) 코팅, 레드닷 창(주황)·홀로 창(청록), 홀로 뒤창 얇은 유리
    CLS.lensA = S({ color: 0x5a3a10, roughness: 0.04, metalness: 0.95, envMapIntensity: 2.1 });
    CLS.lensG = S({ color: 0x17382a, roughness: 0.04, metalness: 0.95, envMapIntensity: 2.0 });
    CLS.lensB = S({ color: 0x241d48, roughness: 0.04, metalness: 0.92, envMapIntensity: 1.8 });
    CLS.coatR = S({ color: 0xff6a30, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 2.2 });
    CLS.coatH = S({ color: 0x58d0c0, roughness: 0.05, metalness: 0.6, transparent: true, opacity: 0.36, depthWrite: false, envMapIntensity: 2.2 });
    CLS.eyeG = S({ color: 0xcfe6ff, roughness: 0.02, metalness: 0.3, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 0.9 });
    CLS.shadow = new THREE.MeshBasicMaterial({ map: blobTex(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const k in CLS) CLS[k].userData.clsKey = 'cls:' + k;
  }

  // ---------- 텍스처 ----------
  function ctex(key, w, h, draw, rep) {
    if (TEX[key]) return TEX[key];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv); t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
    return (TEX[key] = t);
  }
  function MT(tex, o = {}) {
    const k = tex.uuid + JSON.stringify(o);
    if (TEXMAT[k]) return TEXMAT[k];
    return (TEXMAT[k] = new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough !== undefined ? o.rough : 0.8, metalness: o.metal || 0, envMap: ENV, envMapIntensity: 0.22, alphaTest: o.alpha ? 0.5 : 0 }));
  }
  function blobTex() {
    return ctex('blob', 64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(0.55, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  }
  function camoTex(kind) {
    const P = { desert: ['#a48d68', '#8a7350', '#c2ad86', '#6e5a3e'], coyote: ['#7f6b4c', '#958159', '#62523a', '#a8956c'], woodland: ['#4e5636', '#3b4129', '#6a6a44', '#2b2b22'] }[kind];
    return ctex('camo:' + kind, 256, 256, (c, w, h) => {
      const rng = mulberry32(kind.length * 977);
      c.fillStyle = P[0]; c.fillRect(0, 0, w, h);
      for (let layer = 1; layer < P.length; layer++) {
        c.fillStyle = P[layer];
        for (let i = 0; i < 26; i++) {
          const x = rng() * w, y = rng() * h, r = 8 + rng() * 22;
          c.beginPath();
          for (let a = 0; a <= 10; a++) { const t = a / 10 * TAU, rr = r * (0.6 + rng() * 0.6); c.lineTo(x + Math.cos(t) * rr * 1.4, y + Math.sin(t) * rr); }
          c.closePath(); c.fill();
          // 경계에서 이어지도록 복제
          if (x < 40 || y < 40) { c.save(); c.translate(x < 40 ? w : 0, y < 40 ? h : 0); c.fill(); c.restore(); }
        }
      }
      // 직물 결
      c.globalAlpha = 0.08; c.fillStyle = '#000';
      for (let y = 0; y < h; y += 3) c.fillRect(0, y, w, 1);
      c.globalAlpha = 1;
    }, 5);
  }
  function txt(c, s, x, y, size, color, weight = 700, align = 'center') { c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y); }
  function barcode(c, x, y, w, h) { c.fillStyle = '#111'; let px = x; const rng = mulberry32(Math.round(x * 7 + y)); while (px < x + w) { const bw = 1 + Math.floor(rng() * 3); if (rng() > 0.4) c.fillRect(px, y, bw, h); px += bw + 1; } }
  const LABELS = {
    a556: (c, w, h) => { c.fillStyle = '#cdb98e'; c.fillRect(0, 0, w, h); c.fillStyle = '#3c5a32'; c.fillRect(0, 0, w, h * 0.22); txt(c, '5.56 × 45 mm', w / 2, h * 0.11, 30, '#f2ecd8'); txt(c, '5.56', w / 2, h * 0.42, 92, '#2a2418', 800); txt(c, '40 CARTRIDGES', w / 2, h * 0.62, 26, '#2a2418'); txt(c, 'BALL · 62 GR', w / 2, h * 0.72, 22, '#4a4030', 500); barcode(c, w * 0.2, h * 0.8, w * 0.6, h * 0.12); c.strokeStyle = '#2a2418'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12); },
    a9: (c, w, h) => { c.fillStyle = '#ebe7dc'; c.fillRect(0, 0, w, h); c.fillStyle = '#244a7a'; c.fillRect(0, h * 0.7, w, h * 0.3); txt(c, '9 × 19', w / 2, h * 0.3, 80, '#1d2a3a', 800); txt(c, 'mm LUGER · FMJ', w / 2, h * 0.53, 26, '#1d2a3a'); txt(c, '45 ROUNDS', w / 2, h * 0.85, 30, '#f0f0f0'); },
    a12: (c, w, h) => { c.fillStyle = '#9c1f18'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f0e2c8'; c.lineWidth = 5; c.strokeRect(10, 10, w - 20, h - 20); txt(c, '12', w * 0.35, h * 0.38, 110, '#f0e2c8', 800); txt(c, 'GA', w * 0.7, h * 0.44, 50, '#f0e2c8', 800); txt(c, '00 BUCK · 9 PELLETS', w / 2, h * 0.68, 24, '#f0e2c8'); txt(c, '15 SHELLS', w / 2, h * 0.82, 26, '#f0e2c8'); },
    a300: (c, w, h) => { c.fillStyle = '#272b29'; c.fillRect(0, 0, w, h); c.fillStyle = '#c99a3c'; c.fillRect(0, h * 0.08, w, h * 0.05); c.fillRect(0, h * 0.87, w, h * 0.05); txt(c, '.300', w / 2, h * 0.3, 96, '#e7d9b4', 800); txt(c, 'MAGNUM', w / 2, h * 0.5, 50, '#c99a3c', 800); txt(c, '10 ROUNDS · MATCH', w / 2, h * 0.67, 24, '#bdb39a'); barcode(c, w * 0.25, h * 0.74, w * 0.5, h * 0.09); },
    // .50 BMG: 검정 금속 탄약통 색 + 노란 띠 (자체 디자인)
    a50: (c, w, h) => { c.fillStyle = '#1f2220'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0b21e'; c.fillRect(0, h * 0.1, w, h * 0.06); c.fillRect(0, h * 0.84, w, h * 0.06); txt(c, '.50', w / 2, h * 0.32, 110, '#efe6c8', 800); txt(c, 'BMG', w / 2, h * 0.52, 56, '#e0b21e', 800); txt(c, '10 ROUNDS · AP', w / 2, h * 0.7, 30, '#cfc6a8'); },
    a762: (c, w, h) => { c.clearRect(0, 0, w, h); txt(c, '7.62 MM', w / 2, h * 0.3, 78, '#e2c23a', 800); txt(c, '30 CARTRIDGES · BALL', w / 2, h * 0.62, 30, '#e2c23a'); txt(c, 'LOT 26-114', w / 2, h * 0.84, 24, '#e2c23a', 500); },
    // .45 ACP: 올리브색 종이 상자 + 굵은 숫자 (자체 디자인)
    a45: (c, w, h) => { c.fillStyle = '#6f6a45'; c.fillRect(0, 0, w, h); c.fillStyle = '#e9e1c4'; c.fillRect(w * 0.08, h * 0.08, w * 0.84, h * 0.5); txt(c, '.45', w / 2, h * 0.27, 110, '#3b3a26', 800); txt(c, 'ACP · 230 GR', w / 2, h * 0.48, 30, '#3b3a26'); txt(c, '30 ROUNDS', w / 2, h * 0.7, 34, '#f1ead2', 800); txt(c, 'FULL METAL JACKET', w / 2, h * 0.8, 22, '#d9d0b0', 500); barcode(c, w * 0.3, h * 0.85, w * 0.4, h * 0.08); },
    bandage: (c, w, h) => { c.fillStyle = '#e9e4d4'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f6b6a'; c.fillRect(0, 0, w * 0.13, h); txt(c, 'FIELD', w * 0.57, h * 0.2, 46, '#1f2a2a', 800); txt(c, 'DRESSING', w * 0.57, h * 0.33, 46, '#1f2a2a', 800); txt(c, 'STERILE · 10 CM', w * 0.57, h * 0.47, 24, '#3a4444'); txt(c, 'PRESSURE PAD', w * 0.57, h * 0.56, 24, '#3a4444'); c.fillStyle = '#7a2e1e'; c.fillRect(w * 0.42, h * 0.66, w * 0.3, h * 0.07); txt(c, 'SINGLE USE', w * 0.57, h * 0.695, 20, '#f2ecd8'); txt(c, 'TEAR ▸', w * 0.57, h * 0.88, 26, '#1f2a2a'); },
    cross: (c, w, h) => { c.fillStyle = '#e8e2d0'; c.beginPath(); c.arc(w / 2, h / 2, w / 2, 0, TAU); c.fill(); c.fillStyle = '#2d7a4b'; c.beginPath(); c.arc(w / 2, h / 2, w * 0.44, 0, TAU); c.fill(); c.fillStyle = '#f4f2ea'; const a = w * 0.1, b = w * 0.3; c.fillRect(w / 2 - a, h / 2 - b, a * 2, b * 2); c.fillRect(w / 2 - b, h / 2 - a, b * 2, a * 2); },
    med: (c, w, h) => { c.fillStyle = '#353b29'; c.fillRect(0, 0, w, h); c.strokeStyle = '#d8d2bc'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = '#2d7a4b'; c.beginPath(); c.arc(h * 0.5, h * 0.5, h * 0.3, 0, TAU); c.fill(); c.fillStyle = '#f4f2ea'; const a = h * 0.06, b = h * 0.19; c.fillRect(h * 0.5 - a, h * 0.5 - b, a * 2, b * 2); c.fillRect(h * 0.5 - b, h * 0.5 - a, b * 2, a * 2); txt(c, 'MED KIT', w * 0.62, h * 0.38, 56, '#ece6d2', 800); txt(c, 'TRAUMA · FIELD', w * 0.62, h * 0.66, 28, '#c8c2ae'); },
    can: (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1a3a'); g.addColorStop(1, '#16306c'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (const ox of [0, w / 2]) { c.fillStyle = '#f5c518'; c.beginPath(); c.moveTo(ox + w * 0.1, h * 0.12); c.lineTo(ox + w * 0.18, h * 0.12); c.lineTo(ox + w * 0.14, h * 0.45); c.lineTo(ox + w * 0.2, h * 0.45); c.lineTo(ox + w * 0.09, h * 0.88); c.lineTo(ox + w * 0.12, h * 0.55); c.lineTo(ox + w * 0.06, h * 0.55); c.closePath(); c.fill(); txt(c, 'VOLT', ox + w * 0.34, h * 0.45, 58, '#ffffff', 800); txt(c, 'RUSH', ox + w * 0.34, h * 0.68, 34, '#f5c518', 800); } c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(0, h * 0.06, w, 3); c.fillRect(0, h * 0.93, w, 3); },
    smoke: (c, w, h) => { c.fillStyle = '#d9dcd2'; c.fillRect(0, 0, w, h); c.fillStyle = '#2e6b3a'; c.fillRect(0, 0, w, h * 0.25); c.fillRect(0, h * 0.75, w, h * 0.25); for (const ox of [0, w / 2]) txt(c, 'SMOKE · GREEN', ox + w / 4, h / 2, 34, '#1d2a1f', 800); },
    // v22 자기장 수류탄: 남색 바탕 + 하늘색 번개 + FIELD · 진통제 병 라벨 · 시체 상자 앞면 스텐실 (모두 자체 디자인)
    zone: (c, w, h) => { c.fillStyle = '#16233e'; c.fillRect(0, 0, w, h); c.fillStyle = '#6fd2ff'; c.fillRect(0, h * 0.1, w, h * 0.08); c.fillRect(0, h * 0.82, w, h * 0.08); for (const ox of [0, w / 2]) { c.beginPath(); c.moveTo(ox + w * 0.1, h * 0.3); c.lineTo(ox + w * 0.16, h * 0.3); c.lineTo(ox + w * 0.13, h * 0.5); c.lineTo(ox + w * 0.18, h * 0.5); c.lineTo(ox + w * 0.09, h * 0.72); c.lineTo(ox + w * 0.11, h * 0.56); c.lineTo(ox + w * 0.07, h * 0.56); c.closePath(); c.fill(); txt(c, 'FIELD', ox + w * 0.33, h * 0.5, 44, '#dff4ff', 800); } },
    pills: (c, w, h) => { c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8322a'; c.fillRect(0, h * 0.14, w, h * 0.12); for (const ox of [0, w / 2]) { c.fillStyle = '#c8322a'; const cx = ox + w * 0.1, cy = h * 0.56, a = h * 0.05, b = h * 0.15; c.fillRect(cx - a, cy - b, a * 2, b * 2); c.fillRect(cx - b, cy - a, b * 2, a * 2); txt(c, 'PAIN', ox + w * 0.3, h * 0.47, 40, '#2a2420', 800); txt(c, 'RELIEF', ox + w * 0.3, h * 0.66, 30, '#2a2420', 700); } c.fillStyle = '#c8322a'; c.fillRect(0, h * 0.84, w, h * 0.05); },
    kia: (c, w, h) => { c.fillStyle = '#46502f'; c.fillRect(0, 0, w, h); c.fillStyle = '#d8a21e'; c.fillRect(0, h * 0.12, w, h * 0.1); c.fillRect(0, h * 0.78, w, h * 0.1); txt(c, 'K.I.A.', w / 2, h * 0.5, 92, '#e7dfc2', 800); c.globalAlpha = 0.25; c.fillStyle = '#000'; for (let i = 0; i < 40; i++) c.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 1 + Math.random() * 2); c.globalAlpha = 1; },
    // 리콜 카드 인쇄면(투명 바탕): 안테나 그림 + RECALL + 일련번호
    rcard: (c, w, h) => {
      c.clearRect(0, 0, w, h); c.strokeStyle = '#8fe8ff'; c.fillStyle = '#8fe8ff'; c.lineWidth = 8;
      c.beginPath(); c.moveTo(w * 0.72, h * 0.78); c.lineTo(w * 0.72, h * 0.42); c.stroke(); c.beginPath(); c.arc(w * 0.72, h * 0.38, 9, 0, TAU); c.fill();
      for (let i = 1; i <= 3; i++) { c.lineWidth = 6; c.beginPath(); c.arc(w * 0.72, h * 0.38, 10 + i * 15, -Math.PI * 0.85, -Math.PI * 0.15); c.stroke(); }
      txt(c, 'RECALL', w * 0.3, h * 0.4, 64, '#e8fbff', 800); txt(c, 'ID 0417-26', w * 0.3, h * 0.66, 30, '#9fc7d6', 500);
    },
  };
  function label(key, w = 256, h = 384) { return MT(ctex('lbl:' + key, w, h, LABELS[key]), key === 'a762' ? { alpha: true, rough: 0.7 } : {}); }

  // ---------- 지오메트리 도우미 ----------
  const A = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
  const BX = (w, h, l) => new THREE.BoxGeometry(w, h, l);
  function CY(r1, r2, len, seg = 12, axis = 'z', open = false) {
    const g = new THREE.CylinderGeometry(r1, r2, len, seg, 1, open);
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return g;
  }
  function rrShape(L, H, r) {
    const s = new THREE.Shape(), x = -L / 2, y = -H / 2;
    r = Math.max(0, Math.min(r, L / 2 - 1e-4, H / 2 - 1e-4));
    s.moveTo(x + r, y); s.lineTo(x + L - r, y); s.quadraticCurveTo(x + L, y, x + L, y + r);
    s.lineTo(x + L, y + H - r); s.quadraticCurveTo(x + L, y + H, x + L - r, y + H);
    s.lineTo(x + r, y + H); s.quadraticCurveTo(x, y + H, x, y + H - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  // 둥근 상자: w=x(폭), h=y(높이), l=z(길이). 옆면 윤곽은 반경 r로 둥글고, 모서리는 베벨
  function RB(w, h, l, r = 0.004, bev) {
    const b = bev !== undefined ? bev : Math.min(r * 0.5, w * 0.25, 0.006);
    const d = Math.max(0.0005, w - 2 * b);
    const geo = new THREE.ExtrudeGeometry(rrShape(Math.max(0.001, l - 2 * b), Math.max(0.001, h - 2 * b), Math.max(0, r - b)), { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
    geo.rotateY(-Math.PI / 2); geo.translate(d / 2, 0, 0);
    return geo;
  }
  // 측면 윤곽(z,y) 압출. w = 두께(x)
  function PF(pts, w, bev = 0.0015) {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    s.closePath();
    const d = Math.max(0.0005, w - 2 * bev);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 4 });
    g.rotateY(-Math.PI / 2); g.translate(d / 2, 0, 0);
    return g;
  }
  const SPH = (r, ws = 14, hs = 10, t0 = 0, tl = Math.PI, p0 = 0, pl = TAU) => new THREE.SphereGeometry(r, ws, hs, p0, pl, t0, tl);
  const TOR = (r, t, rs = 8, ts = 16, arc = TAU) => new THREE.TorusGeometry(r, t, rs, ts, arc);
  const PL = (w, h) => new THREE.PlaneGeometry(w, h);
  function flip(geo) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null;
    for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const a = i + 3 + k, b = i + 6 + k; let t = p[a]; p[a] = p[b]; p[b] = t; t = n[a]; n[a] = n[b]; n[b] = t; }
    for (let i = 0; i < n.length; i++) n[i] = -n[i];
    if (uv) for (let i = 0; i < uv.length; i += 6) { let t = uv[i + 2]; uv[i + 2] = uv[i + 4]; uv[i + 4] = t; t = uv[i + 3]; uv[i + 3] = uv[i + 5]; uv[i + 5] = t; }
    return g;
  }
  function tube(g, ro, ri, len, m, x, y, z, seg = 20) {
    A(g, CY(ro, ro, len, seg, 'z', true), m, x, y, z);
    A(g, flip(CY(ri, ri, len, seg, 'z', true)), m, x, y, z);
    A(g, new THREE.RingGeometry(ri, ro, seg), m, x, y, z + len / 2);
    A(g, flip(new THREE.RingGeometry(ri, ro, seg)), m, x, y, z - len / 2);
  }
  function rail(g, z0, z1, y, w = 0.021, m = M('anod', 0x222427)) {
    A(g, BX(w, 0.006, z1 - z0), m, 0, y + 0.003, (z0 + z1) / 2);
    const t = BX(w, 0.0045, 0.0052);
    for (let z = z0 + 0.004; z < z1 - 0.002; z += 0.0105) A(g, t, m, 0, y + 0.0083, z);
  }

  // ---------- 병합 ----------
  function concat(geos) {
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), kd = new Float32Array(n);
    const gd = geos.some((g) => g.userData.gd) ? new Uint8Array(n * 3) : null;   // 표면 질감 [무늬, 닳음, 거칠기] (바이트 3개 · 정규화)
    let o = 0;
    for (const g of geos) {
      const c = g.attributes.position.count;
      pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
      uv.set(g.attributes.uv.array, o * 2);
      // 이미 줄인(compact) 총을 다시 합칠 때(바닥 아이템 ground) 색이 바이트(0~255 · 정규화)로 온다 → 0~1 로 되돌림 (그대로 넣으면 하얗게 보임)
      const ca = g.attributes.color, cs = ca.normalized ? (ca.array instanceof Uint8Array ? 1 / 255 : ca.array instanceof Uint16Array ? 1 / 65535 : 1) : 1;
      if (cs === 1) col.set(ca.array, o * 3); else { const a = ca.array; for (let i = 0; i < a.length; i++) col[o * 3 + i] = a[i] * cs; }
      if (g.attributes.kd) kd.set(g.attributes.kd.array, o);
      const b = g.userData.gd; if (gd && b) for (let i = 0; i < c; i++) { gd[(o + i) * 3] = b[0]; gd[(o + i) * 3 + 1] = b[1]; gd[(o + i) * 3 + 2] = b[2]; }
      o += c; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('kd', new THREE.BufferAttribute(kd, 1));
    if (gd) out.setAttribute('gd', new THREE.BufferAttribute(gd, 3, true));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }
  const _inv = new THREE.Matrix4(), _tm = new THREE.Matrix4();
  // 데모(총 사실화): 총 묶음은 정점이 많아(정밀 몸체 수만 개) 메모리를 줄인다 — 같은 정점을 하나로(색인) · 색·kd 는 바이트 · 지도(map) 없는 재질은 UV 없음
  //  위치·법선은 그대로(Float32: 광선 재기·부속품 자리가 읽음). 같은 정점 = 위치(0.01mm)·법선·색·kd·gd 가 모두 같음
  function compact(out, needUv) {
    const P = out.attributes.position.array, N = out.attributes.normal.array, C = out.attributes.color.array, K = out.attributes.kd.array, D = out.attributes.gd ? out.attributes.gd.array : null, U = out.attributes.uv.array, n = P.length / 3;
    const map = new Map(), idx = new Uint32Array(n), first = []; let u = 0;
    for (let i = 0; i < n; i++) {
      const i3 = i * 3, key = Math.round(P[i3] * 1e5) + ',' + Math.round(P[i3 + 1] * 1e5) + ',' + Math.round(P[i3 + 2] * 1e5) + '|' + Math.round(N[i3] * 1e3) + ',' + Math.round(N[i3 + 1] * 1e3) + ',' + Math.round(N[i3 + 2] * 1e3)
        + '|' + Math.round(C[i3] * 255) + ',' + Math.round(C[i3 + 1] * 255) + ',' + Math.round(C[i3 + 2] * 255) + '|' + K[i] + (D ? '|' + D[i3] + ',' + D[i3 + 1] + ',' + D[i3 + 2] : '') + (needUv ? '|' + U[i * 2] + ',' + U[i * 2 + 1] : '');
      let j = map.get(key); if (j === undefined) { j = u++; map.set(key, j); first.push(i); }
      idx[i] = j;
    }
    const pos = new Float32Array(u * 3), nor = new Float32Array(u * 3), col = new Uint8Array(u * 3), kd = new Uint8Array(u), gd = D ? new Uint8Array(u * 3) : null, uv = needUv ? new Float32Array(u * 2) : null;
    for (let j = 0; j < u; j++) {
      const i = first[j], i3 = i * 3, j3 = j * 3;
      for (let k = 0; k < 3; k++) { pos[j3 + k] = P[i3 + k]; nor[j3 + k] = N[i3 + k]; col[j3 + k] = Math.round(clamp(C[i3 + k], 0, 1) * 255); if (gd) gd[j3 + k] = D[i3 + k]; }
      kd[j] = K[i]; if (uv) { uv[j * 2] = U[i * 2]; uv[j * 2 + 1] = U[i * 2 + 1]; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
    g.setAttribute('kd', new THREE.BufferAttribute(kd, 1)); if (gd) g.setAttribute('gd', new THREE.BufferAttribute(gd, 3, true)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(u < 65536 ? new Uint16Array(idx) : idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); out.dispose();
    return g;
  }
  function mergeGroup(root, opt) {
    root.updateMatrixWorld(true);
    _inv.copy(root.matrixWorld).invert();
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const m = o.material; let key, real, col = null, kd = 0;
      if (m && m.desc) { key = 'cls:' + m.cls; real = CLS[m.cls]; col = m.color; kd = KD[m.kind] || 0; }
      else { key = (m.userData && m.userData.clsKey) || m.uuid; real = m; }
      _tm.multiplyMatrices(_inv, o.matrixWorld);
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(_tm);
      if (_tm.determinant() < 0) flip(g);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      const n = g.attributes.position.count;
      if (!g.attributes.normal) g.computeVertexNormals();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      if (col || !g.attributes.color) {
        const c = new Float32Array(n * 3), cc = col || WHITE;
        for (let i = 0; i < n; i++) { c[i * 3] = cc.r; c[i * 3 + 1] = cc.g; c[i * 3 + 2] = cc.b; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      if (kd) g.setAttribute('kd', new THREE.BufferAttribute(new Float32Array(n).fill(kd), 1));
      g.userData = { gd: null }; g.userData.gd = m && m.desc && m.gd ? [m.gd[0] | 0, Math.round(clamp(m.gd[1] || 0, 0, 1) * 255), m.gd[2] ? Math.round(clamp(127.5 + m.gd[2] * 255, 1, 255)) : 0] : null;
      if (!buckets.has(key)) buckets.set(key, { mat: real, geos: [] });
      buckets.get(key).geos.push(g);
    });
    const out = [];
    for (const b of buckets.values()) { const geo = concat(b.geos); out.push({ mat: b.mat, geo: opt && opt.gun ? compact(geo, !!b.mat.map) : geo }); }
    // 투명 재질은 마지막에
    out.sort((a, b) => (a.mat.transparent ? 1 : 0) - (b.mat.transparent ? 1 : 0));
    return out;
  }
  // 같은 키는 한 번만 생성 → 새 그룹은 지오메트리·재질을 공유하는 메시 몇 개
  function cluster(key, build, opt) {
    let parts = CL[key];
    if (!parts) { const g = new THREE.Group(); build(g); parts = CL[key] = mergeGroup(g, opt); }
    const out = new THREE.Group();
    for (const p of parts) { const m = new THREE.Mesh(p.geo, p.mat); m.castShadow = !p.mat.transparent && p.mat !== CLS.shadow; out.add(m); }
    return out;
  }

  // ---------- 총기 ----------
  const GUNS = {
    // ---------------- VK9 (데모 · 사실화: 폴리머 상자형 9mm 기관단총 · 자체 모델) ----------------
    //  총몸은 05_models_gun0.js(GK) 보다 먼저 읽히므로 도구는 함수 안에서 늦게 꺼냄 (모델을 만들 때는 GK 가 있음)
    //  윗몸: 둥근 모서리 폴리머 상자(옆면 ±0.0265 그대로 — UPGRADE 장갑판 자리) · 위·아래 이음 선 · 앞 옆 환기 홈 · 오른쪽 배출구 · 왼쪽 장전 홈
    //  위 레일 + 접이식 가늠자·가늠쇠(조준경을 달면 눕힘) · 홈 난 총열 덮개(반지름 ≤ 0.0175 — 칼집 자리) + 나사 보호 고리
    //  아래: 탄창 우물 + 멈치 판 · 큰 방아쇠울 · 오톨도톨 손잡이 판 · 왼쪽 조정간 · 뒤 마개 + 두 막대 개머리(고무 받침) · QD 고리
    vk9: {
      lod: true,
      meta: { railY: 0.078, scopeZ: 0.035, ironY: 0.09, ironRearZ: -0.1, muzzleZ: 0.297, boreY: 0.032, magPos: [0, -0.015, 0.09], chargePos: [0.031, 0.052, 0.17], chargeTravel: 0.07, chargeHand: [0.055, 0.06, 0.18],
        gripPos: [0, -0.07, -0.058], forePos: [0.035, 0.005, 0.165], vgripPos: [0, -0.0175, 0.15], vgripHand: [0.004, -0.065, 0.15], ejectPos: [-0.028, 0.04, 0.085], hip: [0.12, -0.14, -0.4],
        gripShape: { k: 'box', c: [0, -0.07, -0.061], a: [0, -0.993, -0.117], h: 0.052, s: [0.016, 0.024], rr: 0.008 },
        foreShape: { k: 'box', c: [0, 0.025, 0.16], a: [0, 0, 1], h: 0.03, s: [0.0265, 0.0425], rr: 0.004 },
        wellShape: { k: 'box', c: [0, -0.047, 0.09], a: [0, -1, 0], h: 0.004, s: [0.018, 0.029], rr: 0.003 },
        trigPos: [0, -0.0303, -0.0065], idxRest: [-0.0268, -0.008, 0.018] },
      body(g) {
        const { MS, det, PX, LT, rect, slot, railP, railSide, pins, screw, qd, trigBlade, gripPanels } = GK;
        const pb = MS('polymer', 0x2a2c2e, 'mold', 0.12), pbs = MS('polymer', 0x2a2c2e, 'stip'), dk = MS('polymer', 0x161718, 'mold'), st = MS('gunmetal', 0x303236, 'park', 0), bl = M('polymer', 0x080808), an = MS('anod', 0x1e2022, 'park', 0.3);
        // 윗몸 (모따기 0.0025 만큼 안쪽으로 그림 → 바깥 y -0.0175~0.0675 · z -0.11~0.193) · 이음 선 · 앞 환기 홈(양쪽)
        A(g, PX([[-0.1075, -0.015, 0.002], [0.1875, -0.015, 0.002], [0.1905, -0.006, 0.002], [0.1905, 0.054, 0.003], [0.184, 0.065, 0.003], [-0.104, 0.065, 0.003], [-0.1075, 0.06, 0.002]], 0.053, 0.0025, { bs: 2 }), pb);
        det(() => { A(g, BX(0.0538, 0.0008, 0.27), bl, 0, 0.012, 0.035); for (const s of [-1, 1]) for (const y of [0.022, 0.035]) A(g, PX(slot(0.157, y, 0.044, 0.0052), 0.0008, 0), bl, s * 0.0266, 0, 0); });
        // 오른쪽 배출구(노리쇠 면) · 왼쪽 장전 손잡이 홈
        A(g, PX(rect(0.085, 0.04, 0.04, 0.016, 0.002), 0.001, 0), bl, -0.0266, 0, 0);
        det(() => A(g, PX(rect(0.088, 0.04, 0.024, 0.0042, 0.001), 0.0008, 0), st, -0.0268, 0, 0));
        A(g, PX(slot(0.14, 0.052, 0.096, 0.0062), 0.0008, 0), bl, 0.0266, 0, 0);
        // 위 레일 · 아래 짧은 레일(손잡이 자리)
        railP(g, -0.1, 0.18, 0.0675, an);
        railSide(g, 0.128, 0.184, 0, -0.0175, 0, an, { w: 0.02 });
        // 홈 난 총열 덮개 (반지름 0.0165) · 앞 테 · 총열 + 나사 보호 고리(널링) · 총구
        A(g, LT([[0.19, 0.0165], [0.257, 0.0165], [0.262, 0.0128], [0.262, 0.0082]], 20), dk, 0, 0.032, 0);
        det(() => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) A(g, PX(slot(0.2 + i * 0.015, 0.032, 0.009, 0.0045), 0.0006, 0), bl, s * 0.0164, 0, 0); });
        A(g, LT([[0.255, 0], [0.255, 0.0075], [0.276, 0.0075], [0.276, 0]], 12), st, 0, 0.032, 0);
        A(g, LT([[0.276, 0], [0.276, 0.0089], [0.2955, 0.0089], [0.297, 0.0079], [0.297, 0]], 16), MS('gunmetal', 0x303236, 'knurl'), 0, 0.032, 0);
        A(g, CY(0.0047, 0.0047, 0.0006, 12), bl, 0, 0.032, 0.2973);
        // 탄창 우물 + 멈치 판
        A(g, PX([[0.0595, -0.016], [0.1205, -0.016], [0.1205, -0.0395, 0.003], [0.117, -0.0445, 0.002], [0.063, -0.0445, 0.002], [0.0595, -0.0395, 0.003]], 0.036, 0.0015, { bs: 2 }), pb);
        A(g, PX([[0.047, -0.018], [0.056, -0.018], [0.056, -0.033, 0.002], [0.05, -0.036, 0.002], [0.047, -0.032]], 0.02, 0.0008), dk);
        // 큰 방아쇠울 · 방아쇠 · 핀
        A(g, PX([[0.03, -0.016], [0.032, -0.039, 0.004], [0.026, -0.048, 0.006], [-0.036, -0.048], [-0.033, -0.043], [0.021, -0.043, 0.004], [0.026, -0.038, 0.003], [0.025, -0.016]], 0.014, 0.0012, { bs: 2 }), pb);
        trigBlade(g, dk, -0.008, -0.0175);
        pins(g, st, 0.0265, -0.007, -0.02, 0.0022); pins(g, st, 0.0265, -0.007, 0.04, 0.0022);
        // 손잡이 (모따기 0.004 → 바깥 앞 -0.03 · 뒤 -0.092 · 바닥 -0.128) + 오톨도톨 판
        A(g, PX([[-0.034, -0.015], [-0.046, -0.12, 0.003], [-0.05, -0.124, 0.002], [-0.081, -0.124, 0.004], [-0.088, -0.114, 0.005], [-0.077, -0.015]], 0.032, 0.004, { bs: 3 }), pb);
        gripPanels(g, pbs, [[-0.036, -0.028, 0.003], [-0.047, -0.11, 0.004], [-0.083, -0.11, 0.006], [-0.075, -0.028, 0.004]], 0.016);
        // 왼쪽 조정간 (장갑판 뒤쪽 · 손잡이 위)
        A(g, PX([[-0.083, 0.0, 0.001], [-0.064, 0.003, 0.002], [-0.062, 0.008, 0.002], [-0.066, 0.0105, 0.001], [-0.081, 0.0065, 0.001]], 0.0022, 0.0005), dk, 0.0277, 0, 0);
        det(() => A(g, CY(0.0046, 0.0046, 0.0014, 14, 'x'), dk, 0.0272, 0.0035, -0.079));
        // 뒤 마개 + 막대 받이 · 개머리 해제 단추 · QD 고리
        A(g, PX([[-0.1185, -0.0165, 0.003], [-0.106, -0.0165], [-0.106, 0.063], [-0.1185, 0.063, 0.003]], 0.046, 0.0012, { bs: 2 }), dk);
        det(() => { for (const y of [0.042, -0.012]) A(g, LT([[-0.13, 0.0058], [-0.13, 0.0086], [-0.1185, 0.0086]], 14), dk, 0, y, 0); A(g, CY(0.0035, 0.0035, 0.002, 12, 'x'), st, 0.0235, 0.026, -0.112); });
        qd(g, st, bl, 0.0265, 0.045, -0.1, 1);
        // 두 막대 개머리 (y 0.042 · -0.012 — UPGRADE 덮개 자리) · 개머리판 + 고무 받침(뒤 면 -0.324)
        for (const y of [0.042, -0.012]) A(g, LT([[-0.31, 0.0058], [-0.1185, 0.0058]], 12), dk, 0, y, 0);
        A(g, PX([[-0.306, -0.043, 0.002], [-0.306, 0.066, 0.002], [-0.311, 0.068, 0.003], [-0.321, 0.068, 0.002], [-0.321, -0.045, 0.002], [-0.311, -0.046, 0.003]], 0.036, 0.0015, { bs: 2 }), dk);
        A(g, PX([[-0.321, -0.043, 0.002], [-0.321, 0.066, 0.002], [-0.324, 0.064, 0.003], [-0.324, -0.041, 0.003]], 0.034, 0.0008), MS('rubber', 0x141414, 'rub'));
        det(() => { for (const y of [0.042, -0.012]) screw(g, st, bl, 0.018, y, -0.3135, 0.0022, 'x', 1, true); });
      },
      // 탄창: 살짝 앞으로 휜 9mm 상자 · 확인 구멍(양쪽) · 맨 위 탄 · 바닥판
      mag(g, ext) {
        const { MS, det, PX, LT } = GK;
        const L = ext ? 0.24 : 0.18, mp = MS('polymer', 0x141516, 'mold', 0.1);
        A(g, PX([[-0.012, 0], [0.012, 0], [0.0165, -L * 0.5], [0.023, -L, 0.002], [-0.003, -L, 0.002], [-0.0075, -L * 0.5]], 0.022, 0.001), mp);
        det(() => { const h = CY(0.0017, 0.0017, 0.0005, 8, 'x'), hm = M('polymer', 0x050505); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -0.035 - i * 0.03; A(g, h, hm, s * 0.011, y, 0.0012 - y * 0.055); } });
        A(g, LT([[-0.011, 0], [-0.011, 0.0049], [0.008, 0.0048], [0.008, 0]], 12), MS('brass', 0xc9a24a, 'mach'), 0, 0.0028, 0);
        A(g, LT([[0.008, 0], [0.008, 0.0047], [0.013, 0.0042], [0.0165, 0.0022], [0.0172, 0]], 12), M('brass', 0xb07038), 0, 0.0028, 0);
        A(g, PX([[-0.0055, -L + 0.001, 0.002], [0.0265, -L + 0.001, 0.002], [0.0275, -L - 0.0055, 0.003], [-0.0065, -L - 0.0055, 0.003]], 0.026, 0.0012, { bs: 2 }), M('polymer', 0x0e0f10));
      },
      // 왼쪽 장전 손잡이: 홈 속 미끄럼 판 + 목 + 앞으로 꺾인 손잡이 막대(고무 끝)
      charge(g) {
        const { MS, PX, PY, LT, rect } = GK;
        const dkc = MS('gunmetal', 0x26282b, 'park', 0), kn = MS('polymer', 0x111111, 'mold');
        A(g, PX(rect(0, 0, 0.02, 0.0046, 0.002), 0.0016, 0.0003), dkc, -0.0035, 0, 0);
        A(g, CY(0.0024, 0.0024, 0.01, 10, 'x'), dkc, 0.0005, 0, 0);
        A(g, PY([[0.004, -0.0035, 0.001], [0.013, -0.002, 0.002], [0.015, 0.006, 0.002], [0.01, 0.0075, 0.002], [0.004, 0.004, 0.001]], 0.0055, 0.0008, { bs: 2 }), dkc);
        A(g, LT([[0, 0], [0, 0.0048], [0.009, 0.0052], [0.0115, 0.0042], [0.012, 0]], 14), kn, 0.0135, 0, 0.0035, 0, Math.PI / 2, 0);
      },
      rear(g) { GK.sightRear(g, GK.MS('anod', 0x1e2022, 'park', 0.3), M('polymer', 0x080808), 0.078, -0.088, 0.09, false); },
      rearFolded(g) { GK.sightRear(g, GK.MS('anod', 0x1e2022, 'park', 0.3), M('polymer', 0x080808), 0.078, -0.088, 0.09, true); },
      front(g) { GK.sightFront(g, GK.MS('anod', 0x1e2022, 'park', 0.3), M('polymer', 0x080808), 0.078, 0.168, 0.09, false); },
      frontFolded(g) { GK.sightFront(g, GK.MS('anod', 0x1e2022, 'park', 0.3), M('polymer', 0x080808), 0.078, 0.168, 0.09, true); },
    },
    // ---------------- P19 (데모 · 사실화: 공이치기 없는 폴리머 9mm 권총 · 자체 모델) ----------------
    //  슬라이드: 위 모서리 깎은 단면 · 앞뒤 비스듬한 홈 · 오른쪽 배출구 + 총열 머리 · 추출기 · 세 점 가늠자(U 홈 + 기둥)
    //  몸통: 레일 달린 덮개 · 각진 방아쇠울 · 방아쇠 + 가운데 안전 날 · 오톨도톨 손잡이 판 · 왼쪽 슬라이드 멈치·탄창 단추 · 분해 레버
    p19: {
      lod: true,
      meta: { railY: 0.035, scopeZ: -0.01, ironY: 0.041, ironRearZ: -0.055, muzzleZ: 0.11, boreY: 0.02, magPos: [0, -0.02, -0.042], slidePos: [0, 0, 0], slideTravel: 0.032, gripPos: [0, -0.06, -0.045], forePos: [0.022, -0.08, -0.03],
        chargeHand: [0, 0.05, -0.05], ejectPos: [-0.016, 0.032, 0.03], hip: [0.1, -0.12, -0.36], pistol: true,
        gripShape: { k: 'box', c: [0, -0.07, -0.049], a: [0, -0.9916, -0.1296], h: 0.05, s: [0.015, 0.029], rr: 0.008 },
        wellShape: { k: 'box', c: [0, -0.124, -0.0556], a: [0, -0.9916, -0.1296], h: 0.004, s: [0.0145, 0.028], rr: 0.003 },
        trigPos: [0, -0.0318, 0.0095], idxRest: [-0.0128, -0.009, 0.035] },
      body(g) {
        const { MS, det, PX, LT, rect, railSide, pins, trigBlade, gripPanels } = GK;
        const pf = MS('polymer', 0x1b1c1e, 'mold', 0.1), ps = MS('polymer', 0x0f1011, 'stip'), dk = MS('polymer', 0x0f1011, 'mold'), st = MS('gunmetal', 0x2c2e31, 'mach', 0), bl = M('polymer', 0x050505);
        // 윗몸통 (모따기 0.0015 만큼 안쪽 → 바깥 앞 0.098 · 아래 -0.019 · 뒤 꼬리 -0.076) · 아래 레일(몸통과 한 몸)
        A(g, PX([[0.0965, 0.0025, 0.001], [0.0965, -0.0105, 0.004], [0.09, -0.0175, 0.003], [-0.06, -0.0175], [-0.068, -0.012, 0.003], [-0.0745, -0.004, 0.004], [-0.071, 0.0025, 0.002]], 0.025, 0.0015, { bs: 2 }), pf);
        railSide(g, 0.05, 0.094, 0, -0.019, 0, pf, { w: 0.019 });
        // 손잡이 (모따기 0.003 → 바깥 앞 -0.012 · 바닥은 탄창 축에 수직) + 오톨도톨 판
        A(g, PX([[-0.015, -0.016], [-0.0283, -0.1245, 0.003], [-0.0825, -0.117, 0.004], [-0.0695, -0.016]], 0.03, 0.003, { bs: 3 }), pf);
        gripPanels(g, ps, [[-0.022, -0.036, 0.003], [-0.0305, -0.104, 0.004], [-0.075, -0.098, 0.005], [-0.067, -0.036, 0.004]], 0.015);
        // 각진 방아쇠울 · 방아쇠 + 가운데 안전 날
        A(g, PX([[0.034, -0.018], [0.036, -0.041, 0.003], [0.031, -0.048, 0.004], [-0.004, -0.048, 0.005], [-0.017, -0.038, 0.004], [-0.0115, -0.035, 0.003], [-0.002, -0.0435, 0.003], [0.028, -0.0435, 0.003], [0.031, -0.04, 0.002], [0.029, -0.018]], 0.011, 0.001, { bs: 2 }), pf);
        trigBlade(g, dk, 0.008, -0.019);
        det(() => A(g, PX([[0.0088, -0.022], [0.0114, -0.025, 0.001], [0.012, -0.031, 0.001], [0.0098, -0.0335]], 0.0014, 0.0002), M('polymer', 0x2a2b2d)));
        // 왼쪽: 슬라이드 멈치 · 탄창 단추 · 양쪽 분해 레버 · 핀
        A(g, PX([[-0.012, -0.002, 0.001], [0.018, 0.0, 0.002], [0.02, 0.004, 0.002], [0.014, 0.0045, 0.001], [-0.01, 0.003, 0.001]], 0.0018, 0.0004), dk, 0.0128, 0, 0);
        A(g, PX(rect(-0.0195, -0.027, 0.009, 0.008, 0.002), 0.002, 0.0004), dk, 0.0152, 0, 0);
        det(() => A(g, PX(rect(0.025, -0.0105, 0.01, 0.003, 0.001), 0.026, 0.0004), dk));
        pins(g, st, 0.0125, -0.008, 0.022, 0.0018); pins(g, st, 0.0125, -0.008, -0.012, 0.0018);
        // 총열(고정 · 슬라이드가 물러나면 보임) + 총구 구멍
        A(g, LT([[0.0, 0], [0.0, 0.0062], [0.104, 0.0062], [0.104, 0]], 14), st, 0, 0.02, 0);
        A(g, CY(0.0045, 0.0045, 0.0005, 12), bl, 0, 0.02, 0.1043);
      },
      // 슬라이드 (움직임: -z 로 slideTravel)
      slide(g) {
        const { MS, det, PX, PY, PZ, rect } = GK;
        const st = MS('gunmetal', 0x2a2c2f, 'park', 0.3), dk = M('polymer', 0x0b0b0b), sl = MS('gunmetal', 0x3a3d40, 'mach', 0), wt = M('paper', 0xf0f0e8);
        A(g, PZ([[-0.0115, 0.006, 0.001], [0.0115, 0.006, 0.001], [0.0115, 0.029, 0.002], [0.0085, 0.034, 0.002], [-0.0085, 0.034, 0.002], [-0.0115, 0.029, 0.002]], 0.168, 0.001, { bs: 2, cs: 3 }), st, 0, 0, 0.02);
        // 앞뒤 비스듬한 홈 (어두운 판 + 슬라이드 살)
        for (const s of [-1, 1]) {
          det(() => { A(g, BX(0.0005, 0.017, 0.025), dk, s * 0.0125, 0.0185, -0.0495); A(g, BX(0.0005, 0.012, 0.016), dk, s * 0.0125, 0.0195, 0.0735); for (let i = 0; i < 7; i++) A(g, BX(0.001, 0.018, 0.0017), st, s * 0.0128, 0.0185, -0.0603 + i * 0.0036, -0.2, 0, 0); for (let i = 0; i < 5; i++) A(g, BX(0.001, 0.013, 0.0017), st, s * 0.0128, 0.0195, 0.0665 + i * 0.0035, -0.2, 0, 0); });
        }
        // 오른쪽 배출구 + 총열 머리 · 추출기
        A(g, PY(rect(-0.0035, 0.03, 0.012, 0.032, 0.001), 0.0006, 0), dk, 0, 0.0349, 0);
        A(g, PX(rect(0.03, 0.026, 0.032, 0.006, 0.001), 0.0008, 0), dk, -0.0126, 0, 0);
        A(g, PY(rect(-0.0032, 0.032, 0.0085, 0.025, 0.001), 0.0006, 0), sl, 0, 0.0353, 0);
        det(() => A(g, PX(rect(0.04, 0.0235, 0.014, 0.003, 0.001), 0.0008, 0), dk, -0.0127, 0, 0));
        // 세 점 가늠자: U 홈 가늠자(흰 점 둘) + 기둥 가늠쇠(흰 점)
        A(g, PZ([[-0.0085, 0.034], [0.0085, 0.034], [0.0085, 0.0395, 0.001], [0.0075, 0.0425, 0.001], [0.002, 0.0425], [0.002, 0.0413, 0.0004], [-0.002, 0.0413, 0.0004], [-0.002, 0.0425], [-0.0075, 0.0425, 0.001], [-0.0085, 0.0395, 0.001]], 0.007, 0.0005), dk, 0, 0, -0.055);
        A(g, PZ([[-0.0018, 0.034], [0.0018, 0.034], [0.0018, 0.0405, 0.0005], [-0.0018, 0.0405, 0.0005]], 0.006, 0.0004), dk, 0, 0, 0.095);
        det(() => { const d = CY(0.001, 0.001, 0.0005, 8); for (const s of [-1, 1]) A(g, d, wt, s * 0.0048, 0.0392, -0.0592); A(g, d, wt, 0, 0.0385, 0.0913); });
        // 앞 면: 총구 구멍 · 복좌 막대 구멍 · 뒤 덮개 판
        A(g, CY(0.0068, 0.0068, 0.0006, 14), dk, 0, 0.02, 0.1052);
        det(() => { A(g, CY(0.0034, 0.0034, 0.0006, 10), dk, 0, 0.0098, 0.1052); A(g, PZ(rect(0, 0.018, 0.016, 0.018, 0.002), 0.0006, 0.0002), dk, 0, 0, -0.0652); });
      },
      // 탄창: 기운 묶음 안에 폴리머 몸 · 확인 구멍 · 맨 위 탄 · 넓은 바닥판
      mag(g, ext) {
        const { MS, det, PZ, LT } = GK;
        const L = ext ? 0.135 : 0.105, r = new THREE.Group(); r.rotation.x = 0.13; g.add(r);
        A(r, PZ([[-0.0095, -L, 0.002], [0.0095, -L, 0.002], [0.0095, 0, 0.001], [-0.0095, 0, 0.001]], 0.03, 0.0008), MS('polymer', 0x141516, 'mold', 0.1), 0, 0, 0);
        det(() => { const h = CY(0.0014, 0.0014, 0.0005, 8, 'x'), hm = M('polymer', 0x050505); for (let i = 0; i < 4; i++) A(r, h, hm, -0.0103, -0.025 - i * 0.02, -0.006); });
        A(r, LT([[-0.0135, 0], [-0.0135, 0.0049], [0.0055, 0.0048], [0.0055, 0]], 12), MS('brass', 0xc9a24a, 'mach'), 0, 0.0005, 0);
        A(r, LT([[0.0055, 0], [0.0055, 0.0047], [0.0105, 0.0042], [0.014, 0.0022], [0.0147, 0]], 12), M('brass', 0xb07038), 0, 0.0005, 0);
        A(r, PZ([[-0.013, -0.008, 0.002], [0.013, -0.008, 0.002], [0.013, 0, 0.001], [-0.013, 0, 0.001]], 0.052, 0.0012, { bs: 2 }), M('polymer', 0x0c0d0e), 0, -L, -0.001);
      },
    },
  };

  // ---------- 조준경 (v37.93 리모델링) ----------
  //  모두 레일 윗면이 원점(+z 앞) · eyeY 조준선 높이 · len 길이(뒤 끝 = −len/2, 눈은 그 뒤 relief) · 렌즈는 한쪽 면만 그리는 원판
  //   — 레드닷·홀로의 앞유리는 앞에서만 코팅 반사가 보이고, 뒤(눈)에서는 맑은 뒷유리만 보임
  //  부품: 톱니 고리 RIBC · 터릿 turret · 레일 집게 sclamp · 링 마운트 srings · 속 빈 경통 bell · 옆면 글자 smark
  function RBs(w, h, l, r = 0.004) {   // 가벼운 둥근 상자(곡선 2 · 모따기 1단) — 조준경은 작아서 이걸로 충분 · 정점 절반
    const b = Math.min(r * 0.5, w * 0.25, 0.006), d = Math.max(0.0005, w - 2 * b);
    const geo = new THREE.ExtrudeGeometry(rrShape(Math.max(0.001, l - 2 * b), Math.max(0.001, h - 2 * b), Math.max(0, r - b)), { depth: d, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 2 });
    geo.rotateY(-Math.PI / 2); geo.translate(d / 2, 0, 0); return geo;
  }
  function RIBC(r0, r1, len, n = 16, axis = 'z') {   // 톱니(널링) 고리: 옆면을 마루 r1 / 골 r0 로 번갈아 · 각진 면
    let g = new THREE.CylinderGeometry(r1, r1, len, n * 2, 1, true); const p = g.attributes.position, k = r0 / r1;
    for (let i = 0; i < p.count; i++) if ((i % (n * 2 + 1)) % 2) { p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g = g.toNonIndexed(); g.computeVertexNormals();
    if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2);
    return g;
  }
  const DISC = (r, seg = 20, back) => { const g = new THREE.CircleGeometry(r, seg); if (back) g.rotateY(Math.PI); return g; };
  const RING = (r0, r1, seg = 20, back) => { const g = new THREE.RingGeometry(r0, r1, seg); if (back) g.rotateY(Math.PI); return g; };
  function bell(g, rf, rb, len, t, m, y, z, seg = 22) {   // 속 빈 경통(앞 반지름 rf · 뒤 rb · 두께 t): 후드 · 눈받이
    A(g, CY(rf, rb, len, seg, 'z', true), m, 0, y, z); A(g, flip(CY(rf - t, rb - t, len, seg, 'z', true)), m, 0, y, z);
    A(g, RING(rf - t, rf, seg), m, 0, y, z + len / 2); A(g, RING(rb - t, rb, seg, true), m, 0, y, z - len / 2);
  }
  // 터릿: 받침 + 톱니 뚜껑 + 윗면 + 흰 눈금선 · axis 'y'(위) / 'x'(옆, s ±1) · (x,y,z) 경통 쪽 시작점 · r 뚜껑 반지름 · h 높이 · ticks 받침 둘레 눈금
  function turret(g, m, wm, axis, s, x, y, z, r, h, n = 14, ticks = 0) {
    const P = (d) => axis === 'y' ? [x, y + d, z] : [x + d * s, y, z], C = (ra, rb, l, seg) => axis === 'x' && s < 0 ? CY(rb, ra, l, seg, 'x') : CY(ra, rb, l, seg, axis);
    const b = h * 0.34, k = h * 0.52, t = h - b - k;
    A(g, C(r * 1.08, r * 1.16, b, 14), m, ...P(b / 2)); A(g, RIBC(r * 0.9, r, k, n, axis), m, ...P(b + k / 2)); A(g, C(r * 0.9, r * 0.97, t, 14), m, ...P(b + k + t / 2));
    if (axis === 'y') A(g, BX(0.0008, 0.0005, r * 0.7), wm, x, y + h + 0.0002, z - r * 0.42); else A(g, BX(0.0005, r * 0.7, 0.0008), wm, x + s * (h + 0.0002), y + r * 0.42, z);
    for (let i = 0; i < ticks; i++) { const a = i / ticks * TAU, rr = r * 1.13, q = i % 4 ? 0.45 : 0.75; if (axis === 'y') A(g, BX(0.0007, b * q, 0.0007), wm, x + Math.cos(a) * rr, y + b * (1 - q / 2), z + Math.sin(a) * rr); else A(g, BX(b * q, 0.0007, 0.0007), wm, x + s * b * (1 - q / 2), y + Math.cos(a) * rr, z + Math.sin(a) * rr); }
  }
  // 피카티니 레일 집게: 길이 L · 받침 높이 h · 폭 w · 오른쪽 십자 볼트 너트(nuts = z 자리) · 왼쪽은 QD 레버(qd) 또는 너트
  function sclamp(g, m, dk, L, h, w, z = 0, qd = false, nuts = [0]) {
    A(g, RBs(w, h, L, 0.0025), m, 0, h / 2, z);
    for (const sx of [-1, 1]) A(g, RBs(0.0034, 0.009, L * 0.92, 0.0012), m, sx * 0.0125, -0.0022, z);
    for (const dz of nuts) { A(g, CY(0.0036, 0.0036, 0.004, 6, 'x'), dk, 0.0162, -0.0015, z + dz); A(g, CY(0.0018, 0.0018, 0.0016, 8, 'x'), dk, 0.0188, -0.0015, z + dz); }
    if (qd) { A(g, PF([[-0.004, 0.0028], [L * 0.62, 0.0008], [L * 0.68, -0.0034], [-0.004, -0.0032]], 0.0026), m, -0.0152, -0.0016, z - L * 0.28); A(g, CY(0.0036, 0.0036, 0.0042, 14, 'x'), dk, -0.0158, -0.0016, z - L * 0.28); }
    else for (const dz of nuts) A(g, CY(0.0032, 0.0032, 0.003, 12, 'x'), dk, -0.0152, -0.0015, z + dz);
  }
  // 링 마운트: 경통 반지름 R · 중심 높이 Y · 링 자리 zs · 링 폭 wl (링 뚜껑 이음 + 나사 2개씩)
  function srings(g, m, dk, R, Y, zs, wl = 0.013) {
    for (const z of zs) {
      sclamp(g, m, dk, wl + 0.007, 0.007, 0.026, z);
      A(g, PF([[-wl / 2 - 0.0035, 0.006], [wl / 2 + 0.0035, 0.006], [wl / 2, Y - R * 0.55], [-wl / 2, Y - R * 0.55]], 0.017), m, 0, 0, z);
      tube(g, R + 0.0034, R, wl, m, 0, Y, z, 22);
      for (const sx of [-1, 1]) { A(g, BX(0.0046, 0.0017, wl * 0.92), m, sx * (R + 0.0036), Y + 0.0009, z); for (const dz of [-wl * 0.25, wl * 0.25]) A(g, CY(0.0015, 0.0015, 0.0012, 8, 'x'), dk, sx * (R + 0.0064), Y + 0.0009, z + dz); }
    }
  }
  // 옆면 글자(흰 인쇄, 자체 표기): 왼쪽(side −1)·오른쪽(+1) 면에 붙는 얇은 판 · w = 가로 길이(m)
  function smark(g, text, w, x, y, z, side = -1) {
    const tex = ctex('scm:' + text, 256, 64, (c, W, H) => { c.clearRect(0, 0, W, H); txt(c, text, W / 2, H / 2 + 2, 46, '#e6e1d4', 700); });
    A(g, PL(w, w / 4), MT(tex, { alpha: true, rough: 0.6 }), x, y, z, 0, side * Math.PI / 2, 0);
  }
  const SC = {
    // 레드닷: 작은 관형 도트 사이트 — 높은 받침(QD 레버) · 위 터릿을 감싼 귀 · 오른쪽 터릿 · 왼쪽 밝기 다이얼(붉은 표시) · 앞 덮개를 젖혀 올림
    //  앞유리는 붉은 반사 코팅(앞에서만) · 뒷유리는 맑은 유리 — 정조준하면 관 속으로 빛나는 점(10_hud.js drawDot)
    reddot: { eyeY: 0.04, len: 0.056, relief: 0.17, build(g) {
      const an = M('anod', 0x1c1e21), dk = M('anod', 0x111214), rb = M('rubber', 0x18181a), wm = M('paper', 0xe8e4d8), Y = 0.04;
      sclamp(g, an, dk, 0.034, 0.008, 0.024, 0, true);
      A(g, PF([[-0.017, 0.007], [0.017, 0.007], [0.0135, 0.0262], [-0.0135, 0.0262]], 0.016), an);
      tube(g, 0.0168, 0.0138, 0.042, an, 0, Y, 0, 24);
      tube(g, 0.0179, 0.0146, 0.01, an, 0, Y, 0.023, 24); tube(g, 0.0176, 0.0142, 0.006, an, 0, Y, -0.025, 24);
      A(g, RBs(0.015, 0.009, 0.017, 0.003), an, 0, Y + 0.0188, 0); turret(g, an, wm, 'y', 1, 0, Y + 0.0232, 0, 0.0068, 0.0076, 12);
      for (const sx of [-1, 1]) A(g, PF([[-0.0125, 0.052], [0.0125, 0.052], [0.0105, 0.069], [0.006, 0.0725], [-0.006, 0.0725], [-0.0105, 0.069]], 0.0032, 0.0008), an, sx * 0.0098, 0, 0);
      A(g, CY(0.0078, 0.0078, 0.004, 14, 'x'), an, 0.0185, Y, 0); turret(g, an, wm, 'x', 1, 0.0205, Y, 0, 0.0066, 0.0068, 12);
      A(g, CY(0.0102, 0.0102, 0.003, 16, 'x'), an, -0.0182, Y, 0.003); A(g, RIBC(0.0097, 0.0106, 0.0065, 14, 'x'), an, -0.0228, Y, 0.003); A(g, CY(0.0095, 0.0095, 0.0012, 16, 'x'), dk, -0.0266, Y, 0.003);
      A(g, CY(0.0013, 0.0013, 0.0008, 8, 'x'), CLS.glow, -0.0273, Y + 0.0062, 0.003);
      A(g, DISC(0.0146, 24), CLS.coatR, 0, Y, 0.0262); A(g, RING(0.0128, 0.0146, 24), dk, 0, Y, 0.0264);
      A(g, DISC(0.0142, 24, true), CLS.eyeG, 0, Y, -0.0232);
      // 앞 덮개: 고무 띠 + 경첩 + 젖혀 올린 뚜껑(앞으로 약 106°)
      tube(g, 0.0189, 0.0179, 0.006, rb, 0, Y, 0.025, 24); A(g, BX(0.009, 0.0042, 0.006), rb, 0, Y + 0.0205, 0.0285);
      A(g, CY(0.0186, 0.0186, 0.0028, 20), rb, 0, Y + 0.0262, 0.0502, -1.85, 0, 0); A(g, BX(0.007, 0.003, 0.006), rb, 0, Y + 0.0285, 0.0688, -1.85, 0, 0);
    } },
    // 홀로그램: 상자형 창 + 창을 감싼 덮개(후드) · 앞쪽 가로 배터리 · 뒤쪽 버튼 3개 · 오른쪽 QD 레버 · 덮개 윗면 미끄럼 방지 홈
    //  앞유리는 청록 반사(앞에서만), 뒷유리는 맑게 — 정조준하면 창 속에 원+점 홀로그램(10_hud.js drawDot)
    holo: { eyeY: 0.037, len: 0.1, relief: 0.18, build(g) {
      const an = M('anod', 0x1d1f22), dk = M('anod', 0x121315), rb = M('rubber', 0x101011), Y = 0.037;
      A(g, RBs(0.031, 0.007, 0.094, 0.0025), an, 0, 0.0035, 0);
      for (const sx of [-1, 1]) A(g, RBs(0.0034, 0.009, 0.07, 0.0012), an, sx * 0.0125, -0.0022, 0.004);
      A(g, PF([[-0.022, 0.0028], [0.018, 0.0012], [0.021, -0.0032], [-0.02, -0.0034]], 0.0028), an, 0.0168, -0.0012, 0.008); A(g, CY(0.0036, 0.0036, 0.0042, 14, 'x'), dk, 0.0172, -0.0012, -0.012);
      A(g, CY(0.0036, 0.0036, 0.004, 6, 'x'), dk, -0.0162, -0.0015, 0.008);
      A(g, RBs(0.03, 0.016, 0.098, 0.004), an, 0, 0.0152, 0);
      A(g, CY(0.0082, 0.0082, 0.031, 14, 'x'), an, 0, 0.0158, 0.0405); A(g, RIBC(0.0077, 0.0085, 0.0055, 12, 'x'), an, 0.0182, 0.0158, 0.0405); A(g, CY(0.0072, 0.0072, 0.001, 16, 'x'), dk, 0.0212, 0.0158, 0.0405); A(g, CY(0.0084, 0.0084, 0.002, 14, 'x'), dk, -0.0162, 0.0158, 0.0405);
      { // 덮개: ㄷ자 단면(바깥 ±0.0198 · 안 ±0.0158, 위 0.0548/0.0505)을 앞뒤로 밀어냄 — 안쪽 빈 곳이 창
        const s = new THREE.Shape(), o = 0.0198, i = 0.0158, y0 = 0.021, to = 0.0548, ti = 0.0505, ro = 0.0075, ri = 0.0045;
        s.moveTo(-o, y0); s.lineTo(-o, to - ro); s.quadraticCurveTo(-o, to, -o + ro, to); s.lineTo(o - ro, to); s.quadraticCurveTo(o, to, o, to - ro); s.lineTo(o, y0);
        s.lineTo(i, y0); s.lineTo(i, ti - ri); s.quadraticCurveTo(i, ti, i - ri, ti); s.lineTo(-i + ri, ti); s.quadraticCurveTo(-i, ti, -i, ti - ri); s.lineTo(-i, y0); s.closePath();
        const hg = new THREE.ExtrudeGeometry(s, { depth: 0.062, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 4 }); hg.translate(0, 0, -0.031); A(g, hg, an);
      }
      for (const z of [-0.015, -0.005, 0.005, 0.015]) A(g, BX(0.022, 0.0007, 0.0022), dk, 0, 0.0553, z);
      A(g, BX(0.0318, 0.0016, 0.003), dk, 0, 0.0496, 0.0305); A(g, BX(0.0318, 0.0014, 0.003), dk, 0, 0.0238, 0.0305); for (const sx of [-1, 1]) A(g, BX(0.0014, 0.027, 0.003), dk, sx * 0.0151, Y, 0.0305);
      A(g, PL(0.0306, 0.0262), CLS.coatH, 0, Y, 0.0322); A(g, PL(0.0316, 0.0272), CLS.eyeG, 0, Y, -0.026, 0, Math.PI, 0);
      for (const sx of [-1, 0, 1]) { A(g, RBs(0.0068, 0.0058, 0.0032, 0.0016), rb, sx * 0.0086, 0.0148, -0.0497); }
      A(g, BX(0.028, 0.0012, 0.004), an, 0, 0.0187, -0.0497);
      for (const sx of [-1, 1]) { A(g, RBs(0.0012, 0.0088, 0.046, 0.0025), dk, sx * 0.0151, 0.0152, -0.008); for (const z of [-0.026, 0.01]) A(g, CY(0.0011, 0.0011, 0.0008, 8, 'x'), an, sx * 0.0158, 0.0152, z); }
    } },
    // 2배율: 30mm 짧은 경통 + 한 몸 마운트(QD) · 위·오른쪽 터릿 · 왼쪽 조명 다이얼 · 고무 눈받이 — 원·점 붉은 조준선
    x2: { eyeY: 0.042, len: 0.128, relief: 0.2, build(g) {
      const an = M('anod', 0x1e2023), dk = M('anod', 0x121315), rb = M('rubber', 0x0f0f10), wm = M('paper', 0xe8e4d8), Y = 0.042, R = 0.0152;
      sclamp(g, an, dk, 0.05, 0.008, 0.024, -0.003, true);
      A(g, PF([[-0.03, 0.007], [0.025, 0.007], [0.022, 0.018], [0.013, Y - R * 0.6], [-0.025, Y - R * 0.6], [-0.03, 0.018]], 0.017), an);
      for (const z of [-0.022, 0.016]) { tube(g, R + 0.003, R, 0.011, an, 0, Y, z, 22); for (const sx of [-1, 1]) A(g, CY(0.0016, 0.0016, 0.0016, 8, 'x'), dk, sx * (R + 0.0036), Y + 0.007, z); }
      A(g, CY(R, R, 0.07, 24), an, 0, Y, -0.004);
      A(g, CY(0.0196, R, 0.014, 24), an, 0, Y, 0.038); A(g, CY(0.0198, 0.0198, 0.012, 24), an, 0, Y, 0.051); bell(g, 0.0201, 0.0201, 0.005, 0.0025, an, Y, 0.0595, 24);
      A(g, DISC(0.0176, 24), CLS.lens, 0, Y, 0.0572); A(g, RING(0.0166, 0.0177, 24), dk, 0, Y, 0.0574);
      A(g, CY(R, 0.0182, 0.008, 24), an, 0, Y, -0.043); A(g, RIBC(0.0184, 0.0192, 0.008, 16), an, 0, Y, -0.051); bell(g, 0.0196, 0.0196, 0.009, 0.003, rb, Y, -0.0595, 24);
      A(g, DISC(0.0166, 24, true), CLS.lensB, 0, Y, -0.0585);
      A(g, CY(0.0078, 0.0082, 0.003, 14, 'y'), an, 0, Y + R + 0.0008, -0.004); turret(g, an, wm, 'y', 1, 0, Y + R + 0.0023, -0.004, 0.0068, 0.0072, 12);
      turret(g, an, wm, 'x', 1, R - 0.001, Y, -0.004, 0.0068, 0.0082, 12); turret(g, an, wm, 'x', -1, -R + 0.001, Y, -0.004, 0.0074, 0.0085, 14);
      A(g, CY(0.0016, 0.0016, 0.0008, 8, 'x'), CLS.glow, -R - 0.0078, Y + 0.0048, -0.004);
      smark(g, '2×', 0.012, -0.0199, Y, 0.051);
    } },
    // 3배율: 프리즘 상자형 — 고무 옆판 · 윗면 레일 · 엄지 나사 2개 · 왼쪽 조명 다이얼 — 말굽 붉은 조준선 + 낙차 점
    x3: { eyeY: 0.046, len: 0.132, relief: 0.2, build(g) {
      const an = M('anod', 0x22252a), dk = M('anod', 0x131416), rb = M('rubber', 0x111113), wm = M('paper', 0xe8e4d8), Y = 0.046;
      sclamp(g, an, dk, 0.06, 0.009, 0.026, -0.004, false, [-0.02, 0.008]);
      for (const z of [-0.024, 0.004]) { A(g, RIBC(0.0051, 0.0058, 0.0055, 10, 'x'), dk, -0.0185, -0.0015, z); A(g, CY(0.0052, 0.0052, 0.0008, 12, 'x'), dk, -0.0217, -0.0015, z); A(g, CY(0.0024, 0.0024, 0.003, 8, 'x'), dk, -0.0148, -0.0015, z); }
      A(g, PF([[-0.04, 0.008], [0.034, 0.008], [0.036, 0.02], [0.03, 0.025], [-0.034, 0.025], [-0.04, 0.019]], 0.02), an);
      A(g, RBs(0.034, 0.048, 0.072, 0.009), an, 0, 0.047, -0.004);
      for (const sx of [-1, 1]) A(g, RBs(0.002, 0.03, 0.05, 0.006), rb, sx * 0.0172, 0.046, -0.006);
      A(g, CY(0.0215, 0.0195, 0.014, 24), an, 0, Y, 0.038); A(g, CY(0.022, 0.022, 0.012, 24), an, 0, Y, 0.051); bell(g, 0.0224, 0.0224, 0.009, 0.0028, an, Y, 0.0615, 24);
      A(g, DISC(0.0194, 24), CLS.lens, 0, Y, 0.0572); A(g, RING(0.0184, 0.0195, 24), dk, 0, Y, 0.0574);
      A(g, CY(0.0172, 0.0176, 0.01, 24), an, 0, Y, -0.045); A(g, RIBC(0.0178, 0.0186, 0.006, 14), an, 0, Y, -0.053); bell(g, 0.019, 0.019, 0.01, 0.003, rb, Y, -0.061, 24);
      A(g, DISC(0.016, 24, true), CLS.lensB, 0, Y, -0.0605);
      rail(g, -0.03, 0.02, 0.071, 0.016, an);
      turret(g, an, wm, 'y', 1, 0, 0.071, 0.026, 0.0052, 0.006, 10);
      turret(g, an, wm, 'x', 1, 0.017, Y, 0.012, 0.0062, 0.007, 12); turret(g, an, wm, 'x', -1, -0.0182, Y, -0.02, 0.0085, 0.008, 16);
      A(g, CY(0.0016, 0.0016, 0.0008, 8, 'x'), CLS.glow, -0.0266, Y + 0.0055, -0.02);
      smark(g, '3×32', 0.022, -0.0184, 0.0565, 0.006);
    } },
    // 4배율: 단조 몸통(ACOG 풍 일반형) — 윗면 광섬유(빛 · 보호 턱) · 큰 대물 후드 · 아래 받침에 엄지 나사 2개 — 쐐기 + 낙차 사다리
    x4: { eyeY: 0.048, len: 0.165, relief: 0.2, build(g) {
      const an = M('anod', 0x272a2e), dk = M('anod', 0x141517), rb = M('rubber', 0x111112), wm = M('paper', 0xe8e4d8), Y = 0.048;
      sclamp(g, an, dk, 0.07, 0.009, 0.026, -0.006, false, [-0.022, 0.012]);
      for (const z of [-0.028, 0.006]) { A(g, RIBC(0.0052, 0.0059, 0.0055, 10, 'x'), dk, -0.0185, -0.0015, z); A(g, CY(0.0053, 0.0053, 0.0008, 12, 'x'), dk, -0.0217, -0.0015, z); A(g, CY(0.0024, 0.0024, 0.003, 8, 'x'), dk, -0.0148, -0.0015, z); }
      A(g, RBs(0.026, 0.02, 0.08, 0.004), an, 0, 0.017, -0.006);
      A(g, PF([[-0.054, 0.024], [0.044, 0.024], [0.05, 0.03], [0.05, 0.068], [0.04, 0.075], [-0.044, 0.075], [-0.054, 0.066]], 0.036, 0.003), an);
      for (const sx of [-1, 1]) A(g, BX(0.0028, 0.0045, 0.06), an, sx * 0.0058, 0.0772, 0.004);
      A(g, CY(0.0027, 0.0027, 0.058, 10), CLS.glow, 0, 0.0772, 0.004); for (const z of [-0.026, 0.034]) A(g, CY(0.0034, 0.0034, 0.003, 10), dk, 0, 0.0772, z);
      A(g, CY(0.0255, 0.0228, 0.022, 24), an, 0, Y, 0.061); bell(g, 0.0262, 0.0262, 0.01, 0.003, an, Y, 0.077, 24);
      A(g, DISC(0.0228, 24), CLS.lens, 0, Y, 0.0722); A(g, RING(0.0216, 0.0229, 24), dk, 0, Y, 0.0724);
      A(g, CY(0.0188, 0.0176, 0.014, 24), an, 0, Y, -0.061); A(g, RIBC(0.019, 0.0198, 0.006, 16), an, 0, Y, -0.071); bell(g, 0.0202, 0.0202, 0.0085, 0.003, rb, Y, -0.07825, 24);
      A(g, DISC(0.0172, 24, true), CLS.lensB, 0, Y, -0.0775);
      turret(g, an, wm, 'x', 1, 0.0188, Y, 0.02, 0.0064, 0.0068, 12); turret(g, an, wm, 'y', 1, 0, 0.075, -0.039, 0.006, 0.0062, 12);
      smark(g, '4×32', 0.026, -0.0183, 0.062, 0.002);
    } },
    // 6배율: 30mm 사냥·저격 조준경 — 링 마운트 2개 · 터릿 3개(왼쪽 조명 붉은 끝) · 배율 고리 + 손잡이 · 초록 코팅 대물렌즈 — 밀 도트 조준선
    x6: { eyeY: 0.052, len: 0.29, relief: 0.2, build(g) {
      const an = M('anod', 0x1b1d20), dk = M('anod', 0x111214), rb = M('rubber', 0x0e0e0f), wm = M('paper', 0xe8e4d8), Y = 0.052, R = 0.0152;
      srings(g, an, dk, R, Y, [-0.058, 0.058]);
      A(g, CY(R, R, 0.17, 24), an, 0, Y, 0);
      A(g, RBs(0.0335, 0.0335, 0.046, 0.011), an, 0, Y, 0.002);
      turret(g, an, wm, 'y', 1, 0, Y + 0.0165, 0.002, 0.0108, 0.0135, 14, 12); turret(g, an, wm, 'x', 1, 0.0165, Y, 0.002, 0.0102, 0.012, 14);
      turret(g, an, wm, 'x', -1, -0.0165, Y, 0.002, 0.0112, 0.011, 14); A(g, CY(0.0024, 0.0024, 0.0012, 10, 'x'), CLS.glow, -0.0281, Y, 0.002);
      A(g, CY(0.0255, R, 0.05, 24), an, 0, Y, 0.11); A(g, CY(0.0258, 0.0258, 0.014, 24), an, 0, Y, 0.142); bell(g, 0.0262, 0.0262, 0.006, 0.003, an, Y, 0.152, 24);
      A(g, DISC(0.0226, 24), CLS.lensG, 0, Y, 0.1492); A(g, RING(0.0214, 0.0227, 24), dk, 0, Y, 0.1494);
      A(g, RIBC(0.0166, 0.0176, 0.014, 16), an, 0, Y, -0.093); A(g, BX(0.003, 0.009, 0.007), an, 0.0184, Y + 0.004, -0.093, 0, 0, -0.35);
      A(g, CY(0.0166, 0.0196, 0.024, 24), an, 0, Y, -0.112); A(g, RIBC(0.0198, 0.0206, 0.008, 16), an, 0, Y, -0.128); bell(g, 0.0208, 0.0208, 0.013, 0.0032, rb, Y, -0.1385, 24);
      A(g, DISC(0.0174, 24, true), CLS.lensB, 0, Y, -0.143);
      smark(g, '6×40', 0.022, -(R + 0.0003), Y, -0.036);
    } },
    // 8배율 (v37.93 새로): 34mm 정밀 저격 조준경 — 일체형 마운트(링 2 · 수평계) · 노출형 고도 터릿(제로 스톱 띠 · 눈금) · 오른쪽 터릿
    //  왼쪽 시차·조명 겸용 큰 다이얼(붉은 끝) · 배율 고리 + 손잡이 · 긴 차광 후드 · 금빛 코팅 대물렌즈 — 정밀 트리 조준선 (지정사수·저격소총·M16A4 전용, 05_items.js)
    x8: { eyeY: 0.056, len: 0.332, relief: 0.2, build(g) {
      const an = M('anod', 0x1a1c1f), dk = M('anod', 0x101113), rb = M('rubber', 0x0d0d0e), al = M('alu', 0x8d9298), wm = M('paper', 0xe8e4d8), Y = 0.056, R = 0.017;
      sclamp(g, an, dk, 0.138, 0.009, 0.026, -0.007, false, [-0.05, -0.006, 0.04]);
      for (const z of [-0.064, 0.05]) {
        A(g, PF([[-0.012, 0.008], [0.012, 0.008], [0.0085, Y - R * 0.5], [-0.0085, Y - R * 0.5]], 0.018), an, 0, 0, z);
        tube(g, R + 0.0036, R, 0.016, an, 0, Y, z, 24);
        for (const sx of [-1, 1]) { A(g, BX(0.0046, 0.0018, 0.0148), an, sx * (R + 0.0038), Y + 0.001, z); for (const dz of [-0.0045, 0.0045]) A(g, CY(0.0016, 0.0016, 0.0012, 8, 'x'), dk, sx * (R + 0.0067), Y + 0.001, z + dz); }
      }
      A(g, RBs(0.006, 0.0075, 0.014, 0.002), an, -(R + 0.0072), Y - 0.0085, -0.064); A(g, CY(0.0019, 0.0019, 0.0095, 10), CLS.lensG, -(R + 0.0072), Y - 0.0045, -0.064);
      A(g, CY(R, R, 0.19, 24), an, 0, Y, 0);
      A(g, RBs(0.038, 0.038, 0.054, 0.012), an, 0, Y, 0.006);
      turret(g, an, wm, 'y', 1, 0, Y + 0.0188, 0.006, 0.0128, 0.02, 16, 16); A(g, CY(0.0133, 0.0133, 0.0022, 18, 'y'), al, 0, Y + 0.0188 + 0.0072, 0.006);
      turret(g, an, wm, 'x', 1, 0.0188, Y, 0.006, 0.0118, 0.014, 14, 12);
      turret(g, an, wm, 'x', -1, -0.0188, Y, 0.006, 0.0145, 0.009, 16);
      A(g, CY(0.0082, 0.0082, 0.006, 14, 'x'), an, -0.031, Y, 0.006); A(g, RIBC(0.0075, 0.0082, 0.005, 12, 'x'), an, -0.0365, Y, 0.006); A(g, CY(0.0074, 0.0074, 0.001, 16, 'x'), dk, -0.0392, Y, 0.006); A(g, CY(0.0036, 0.0036, 0.0012, 14, 'x'), CLS.glow, -0.0399, Y, 0.006);
      A(g, CY(0.0282, R, 0.056, 26), an, 0, Y, 0.123); A(g, CY(0.0285, 0.0285, 0.016, 26), an, 0, Y, 0.159); bell(g, 0.0289, 0.0289, 0.034, 0.0026, an, Y, 0.184, 26);
      for (const z of [0.176, 0.192]) A(g, CY(0.0292, 0.0292, 0.0016, 26), dk, 0, Y, z);
      A(g, DISC(0.0255, 26), CLS.lensA, 0, Y, 0.1672); A(g, RING(0.0244, 0.0256, 26), dk, 0, Y, 0.1674);
      A(g, RIBC(0.0188, 0.0198, 0.016, 18), an, 0, Y, -0.104); A(g, BX(0.0034, 0.011, 0.008), an, 0.0208, Y + 0.0045, -0.104, 0, 0, -0.42);
      A(g, CY(0.0186, 0.0222, 0.03, 26), an, 0, Y, -0.127); A(g, RIBC(0.0222, 0.023, 0.01, 18), an, 0, Y, -0.147); bell(g, 0.0232, 0.0232, 0.014, 0.0034, rb, Y, -0.159, 26);
      A(g, DISC(0.0196, 26, true), CLS.lensB, 0, Y, -0.1645);
      smark(g, '8×44', 0.026, -(R + 0.0003), Y, -0.0385);
    } },
    // Win94 고정 조준경 (주울 수 없음): 가는 몸통의 고전 사냥용 2.7배 스코프 · 받침 위 링 2개 · 접안부에 놋쇠 띠
    w94: { eyeY: 0.042, len: 0.28, relief: 0.26, build(g) {
      const bl = M('gunmetal', 0x17181b), dk = M('polymer', 0x0b0b0c), rb = M('rubber', 0x101010), br = M('brass', 0xb08a3e), y = 0.042;
      A(g, RB(0.013, 0.004, 0.13, 0.0015), bl, 0, 0.002, -0.012);
      for (const z of [-0.06, 0.04]) {
        A(g, RB(0.018, 0.022, 0.016, 0.003), bl, 0, 0.013, z);
        A(g, TOR(0.0142, 0.0038, 8, 18), bl, 0, y, z);
        for (const sx of [-1, 1]) A(g, CY(0.0022, 0.0022, 0.004, 8, 'x'), dk, sx * 0.0172, y + 0.006, z);
      }
      A(g, CY(0.0127, 0.0127, 0.18, 18), bl, 0, y, 0);
      A(g, CY(0.0127, 0.019, 0.03, 18), bl, 0, y, -0.105); A(g, CY(0.019, 0.019, 0.02, 18), bl, 0, y, -0.13);
      A(g, CY(0.0193, 0.0193, 0.004, 18), br, 0, y, -0.118); A(g, CY(0.0197, 0.0197, 0.007, 18), rb, 0, y, -0.1375);
      A(g, CY(0.021, 0.0127, 0.035, 18), bl, 0, y, 0.1075); A(g, CY(0.021, 0.021, 0.015, 18), bl, 0, y, 0.1325);
      A(g, CY(0.0175, 0.0175, 0.002, 18), CLS.lens, 0, y, 0.1395); A(g, CY(0.0165, 0.0165, 0.002, 18), CLS.lens, 0, y, -0.1405);
      A(g, CY(0.009, 0.0095, 0.014, 12, 'y'), bl, 0, y + 0.0185, -0.008); A(g, CY(0.0095, 0.0095, 0.003, 12, 'y'), br, 0, y + 0.0265, -0.008);
      A(g, CY(0.009, 0.0095, 0.014, 12, 'x'), bl, 0.0185, y, -0.008);
    } },
  };
  const ATT = {
    comp(g) { A(g, CY(0.0145, 0.0145, 0.05, 12), M('gunmetal', 0x1a1b1d), 0, 0, 0.025); for (let i = 0; i < 3; i++) A(g, BX(0.02, 0.004, 0.007), M('polymer', 0x050505), 0, 0.0135, 0.012 + i * 0.012); },
    grip(g) { const pb = M('polymer', 0x1c1e20); A(g, RB(0.02, 0.01, 0.034, 0.003), pb, 0, -0.005, 0); A(g, CY(0.0125, 0.014, 0.07, 12, 'y'), pb, 0, -0.045, 0); A(g, CY(0.0145, 0.0145, 0.006, 12, 'y'), pb, 0, -0.082, 0); },
  };

  // skin: 총기 스킨 id (05_models_gskin.js). 조준경·보정기·손잡이·조준경 받침은 스킨을 입히지 않는다(noSkin)
  //  · v28.8 UPGRADE 승천(LEVEL 3)부터는 입힘 — 부속품 묶음에 userData.att(scope/muzzle/grip/rail)를 달아 둠 (05_models_gskin.js apply · 05_models_gupgfx.js attAtt)
  // 데모(총 사실화) 거리 단계 lod: 생략 = 정밀 + 간략 둘 다(손에 든 총 — userData.setLod(0|1) 로 바꿈, 처음엔 정밀)
  //  'hi' = 정밀만(1인칭·로비·아이콘·상점) · 'lo' = 간략만(바닥 아이템·등에 멘 총). 간략 모델은 같은 모델 함수를 Q.lo = true 로 한 번 더 불러 만든다
  //  (작은 부품·레일 이빨·핀·나사를 빼고 곡선 마디를 줄임 — 05_models_gun0.js) · 아직 다시 만들지 않은 총(D.lod 없음)은 한 벌만
  const loBuild = (fn) => (gg) => { const p = Q.lo; Q.lo = true; try { fn(gg); } finally { Q.lo = p; } };
  function buildGun(id, att, skin, lod) {
    att = att || {};
    const D = GUNS[id], meta = Object.assign({}, D.meta), g = new THREE.Group(), parts = {};
    const two = !!D.lod && !lod, useLo = !!D.lod && lod === 'lo', HI = [], LO = [];
    // 같은 부품의 정밀/간략 묶음 (two 면 둘 다 — 간략은 숨김)
    const GO = D.lod ? { gun: true } : null;   // 다시 만든 총: 묶음을 줄여 저장 (compact)
    const cl = (key, fn, host) => {
      const a = useLo ? cluster(key + '~lo', loBuild(fn), GO) : cluster(key, fn, GO); host.add(a);
      if (two) { const b = cluster(key + '~lo', loBuild(fn), GO); b.visible = false; host.add(b); HI.push(a); LO.push(b); }
      return a;
    };
    const body = useLo ? cluster('gb:' + id + '~lo', loBuild(D.body), GO) : cluster('gb:' + id, D.body, GO); g.add(body);
    if (two) HI.push(body);
    const ext = attMul({ att }, 'magMul') > 1 ? 1 : 0, quick = !!att.mag && attMul({ att }, 'reloadMul') < 1;
    const mk = (name, posKey, key, fn) => { const pv = new THREE.Group(); pv.position.fromArray(meta[posKey]); cl(key, fn, pv); pv.userData.home = pv.position.clone(); g.add(pv); parts[name] = pv; return pv; };
    if (D.mag) mk('mag', 'magPos', 'gm:' + id + ext, (gg) => D.mag(gg, ext));
    // 예비 탄창(새 탄창을 든 채 헌 탄창을 쳐 내는 장전): 같은 모델을 하나 더, 평소엔 숨김
    if (D.mag && meta.spareMag) { mk('mag2', 'magPos', 'gm:' + id + ext, (gg) => D.mag(gg, ext)).visible = false; }
    if (D.charge) mk('charge', 'chargePos', 'gc:' + id, D.charge);
    if (D.pump) mk('pump', 'pumpPos', 'gp:' + id, D.pump);
    if (D.bolt) mk('bolt', 'boltPos', 'gbo:' + id, D.bolt);
    if (D.slide) mk('slide', 'slidePos', 'gs:' + id, D.slide);
    if (D.cover) mk('cover', 'coverPos', 'gcv:' + id, D.cover);
    if (D.barrel) mk('barrel', 'barrelPos', 'gbr:' + id, D.barrel);
    if (D.lever) mk('lever', 'leverPos', 'glv:' + id, D.lever);
    if (D.head) mk('head', 'headPos', 'gh:' + id, D.head);   // 판처파우스트 탄두 (쏘면 빈 발사관만 남음)
    // 클립(삽탄자): 클립 띠 + 탄 5발(눌러 내리면 탄창으로 들어감). 장전할 때만 보임
    if (D.clip) { const c = mk('clip', 'clipPos', 'gcl:' + id, D.clip); const r = cluster('gclr:' + id, D.clipRounds); r.name = 'rounds'; c.add(r); c.userData.rounds = r; c.visible = false; }
    const host = meta.scopeOnCover && parts.cover ? parts.cover : (!meta.scopeFixed && parts.slide) || g, hp = host === g ? [0, 0, 0] : host.position.toArray();
    if (D.rear) att.scope ? cl('grf:' + id, D.rearFolded, g) : cl('gr:' + id, D.rear, g);
    if (att.scope && SC[att.scope]) {
      if (meta.railOnScope) { const [z0, z1, y] = meta.railOnScope; const rm = cluster('rail:' + id, (gg) => (D.mount || ((g2) => rail(g2, z0, z1, y, 0.018, M('anod', 0x1e2022))))(gg)); rm.userData.noSkin = true; rm.userData.att = 'rail'; g.add(rm); }
      const S = SC[att.scope], s = cluster('sc:' + att.scope, S.build); s.userData.noSkin = true; s.userData.att = 'scope'; s.userData.sc = att.scope; s.name = 'scope';
      s.position.set(-hp[0], meta.railY - hp[1], meta.scopeZ - hp[2]); host.add(s);
      meta.sightY = meta.railY + S.eyeY; meta.sightRearZ = meta.scopeZ - S.len / 2; meta.relief = S.relief;
    } else if (meta.fixedScope && SC[meta.fixedScope]) {
      const S = SC[meta.fixedScope], s = cluster('sc:' + meta.fixedScope, S.build); s.userData.noSkin = true; s.name = 'scope';
      s.position.set(0, meta.railY, meta.scopeZ); g.add(s);
      meta.sightY = meta.railY + S.eyeY; meta.sightRearZ = meta.scopeZ - S.len / 2; meta.relief = S.relief;
    } else { meta.sightY = meta.ironY; meta.sightRearZ = meta.ironRearZ; meta.relief = meta.ironRelief || (meta.pistol ? 0.4 : 0.3); }
    if (D.front) att.scope && D.frontFolded ? cl('gff:' + id, D.frontFolded, g) : cl('gf:' + id, D.front, g);
    // v45.3 새 총구 · 손잡이 부착물은 05_models_gunatt.js (보정기 · 수직 손잡이는 예전 모양 그대로)
    if (att.muzzle && att.muzzle !== 'comp') meta.muzzleZ += GunAtt.muzzle(cl, att.muzzle, id, meta, att.muzzle === 'choke' && parts.barrel ? parts.barrel : g);
    else if (att.muzzle) { const m = cluster('at:comp', ATT.comp); m.userData.noSkin = true; m.userData.att = 'muzzle'; m.userData.aid = 'comp'; m.position.set(0, meta.boreY, meta.muzzleZ); g.add(m); meta.muzzleZ += 0.05; }
    if (att.grip && att.grip !== 'grip' && meta.vgripPos && GunAtt.grip[att.grip]) GunAtt.gripOn(cl, att.grip, id, meta, g);
    else if (att.grip && meta.vgripPos) {
      const m = cluster('at:grip', ATT.grip); m.userData.noSkin = true; m.userData.att = 'grip'; m.userData.aid = 'grip'; m.position.fromArray(meta.vgripPos); g.add(m); meta.forePos = meta.vgripHand; meta.vfore = true;
      // 손가락이 감쌀 모양(사람 사실화 세션과 맞춘 형식 — docs/realism-plan.md §4): 수직 손잡이 원기둥
      const v = meta.vgripPos; meta.foreShape = { k: 'cyl', c: [v[0], v[1] - 0.046, v[2]], a: [0, -1, 0], h: 0.034, r: 0.0132 };
    }
    // 간략 몸체는 맨 끝에(몸체 = children[0] 은 그대로) · setLod(1) = 멀리: 정밀 묶음을 숨기고 간략을 보임
    if (two) {
      const lb = cluster('gb:' + id + '~lo', loBuild(D.body), GO); lb.visible = false; lb.userData.lodLo = true; g.add(lb); LO.push(lb);
    }
    g.userData = { id, meta, parts, att, lo: useLo, lod: 0, setLod: two ? (l) => { if (g.userData.lod === l) return; g.userData.lod = l; for (const o of HI) o.visible = !l; for (const o of LO) o.visible = !!l; } : null };
    if (skin && typeof GunSkin !== 'undefined') GunSkin.apply(g, skin);
    // v45.3 스킨을 입힌 다음: 개머리판(잘라 내고 달거나 단면에 맞춰 감쌈) · 퀵 드로우 고리(탄창 바닥을 재서)
    if (att.stock) GunAtt.stock(cl, g, att.stock, id, skin);
    if (quick) GunAtt.pull(cl, g, att.mag, id, ext, skin);
    if (g.userData.skin && typeof AttDress !== 'undefined') AttDress.apply(g, skin, HI);   // v45.4 고급 스킨: 부착물에 스킨 재질 + 테마 장식 (05_models_gunattd.js)
    return g;
  }

  // ---------- 아이템 ----------
  const CAL = { 50: [0.1, 0.0102, 0.0072, 0.04, 0.0065], 556: [0.045, 0.0048, 0.0037, 0.019, 0.0029], 762: [0.051, 0.006, 0.0045, 0.024, 0.0039], 9: [0.019, 0.005, 0.0049, 0.011, 0.0045], 300: [0.067, 0.0068, 0.0047, 0.03, 0.0039], 45: [0.023, 0.006, 0.006, 0.012, 0.0057] };
  function cart(g, cal, x, z, ry) {
    const ax = Math.sin(ry), az = Math.cos(ry);
    const P = (geo, m, off, r) => A(g, geo, m, x + ax * off, r, z + az * off, 0, ry, 0);
    const brass = M('brass', 0xc9a24a), cu = M('brass', 0xb8703a);
    if (cal === 12) { P(CY(0.0105, 0.0105, 0.05, 14), M('polymer', 0xa82020), 0.008, 0.0105); P(CY(0.011, 0.011, 0.016, 14), brass, -0.025, 0.0105); return; }
    const [L, r, rn, bl, br] = CAL[cal];
    P(CY(r, r, L * 0.82, 12), brass, -L * 0.09, r);
    P(CY(rn, r, L * 0.12, 12), brass, L * 0.38, r);
    P(CY(0.0004, br, bl, 12), cu, L * 0.44 + bl / 2, r);
    P(CY(r * 1.03, r * 1.03, 0.002, 12), brass, -L / 2, r);
  }
  const ITEMB = {
    a556(g) { A(g, RB(0.1, 0.055, 0.15, 0.004), M('paper', 0xb9a679), 0, 0.0275, 0); A(g, PL(0.094, 0.144), label('a556'), 0, 0.0557, 0, -Math.PI / 2); cart(g, 556, 0.075, -0.03, 0.35); cart(g, 556, 0.085, 0.01, 0.2); cart(g, 556, 0.07, 0.045, 0.5); },
    a762(g) {
      const od = M('anod', 0x47502f), dk = M('anod', 0x3a4227), st = M('gunmetal', 0x2a2d2a);
      A(g, RB(0.1, 0.1, 0.19, 0.006), od, 0, 0.05, 0); A(g, RB(0.104, 0.016, 0.194, 0.004), dk, 0, 0.104, 0);
      A(g, BX(0.02, 0.012, 0.11), st, 0, 0.122, 0); for (const z of [-0.05, 0.05]) A(g, BX(0.012, 0.012, 0.012), st, 0, 0.116, z);
      A(g, BX(0.03, 0.04, 0.012), st, 0, 0.085, 0.1);
      A(g, PL(0.16, 0.08), label('a762', 384, 192), 0.0506, 0.05, 0, 0, Math.PI / 2);
      cart(g, 762, 0.085, -0.02, 0.4); cart(g, 762, 0.09, 0.03, 0.15);
    },
    a50(g) {
      const bk = M('anod', 0x2a2d2a), dk = M('anod', 0x1a1c1a), yl = M('polymer', 0xe0b21e);
      A(g, RB(0.15, 0.07, 0.21, 0.006), bk, 0, 0.035, 0); A(g, RB(0.154, 0.014, 0.214, 0.004), dk, 0, 0.074, 0); A(g, BX(0.03, 0.012, 0.09), dk, 0, 0.086, 0);
      A(g, BX(0.155, 0.012, 0.004), yl, 0, 0.05, 0.105);
      A(g, PL(0.13, 0.19), label('a50'), 0, 0.0815, 0, -Math.PI / 2);
      cart(g, 50, 0.11, -0.03, 0.3); cart(g, 50, 0.12, 0.04, 0.05);
    },
    a300(g) {
      const od = M('polymer', 0x2f3330), dk = M('polymer', 0x1e2120), lt = M('metal', 0xa8aaa6);
      A(g, RB(0.13, 0.05, 0.19, 0.008), od, 0, 0.025, 0); A(g, RB(0.134, 0.016, 0.194, 0.006), dk, 0, 0.056, 0);
      for (const z of [-0.06, 0.06]) A(g, BX(0.03, 0.01, 0.014), lt, 0.066, 0.045, z);
      A(g, PL(0.12, 0.17), label('a300'), 0, 0.0645, 0, -Math.PI / 2);
      cart(g, 300, 0.1, -0.03, 0.25); cart(g, 300, 0.11, 0.03, 0.05);
    },
    a9(g) { A(g, RB(0.075, 0.04, 0.1, 0.003), M('paper', 0xe8e4da), 0, 0.02, 0); A(g, PL(0.07, 0.095), label('a9'), 0, 0.0405, 0, -Math.PI / 2); cart(g, 9, 0.055, -0.02, 0.6); cart(g, 9, 0.06, 0.015, 0.1); cart(g, 9, 0.05, 0.04, 1.2); },
    a45(g) { A(g, RB(0.085, 0.045, 0.11, 0.003), M('paper', 0x6f6a45), 0, 0.0225, 0); A(g, PL(0.08, 0.105), label('a45'), 0, 0.0455, 0, -Math.PI / 2); cart(g, 45, 0.06, -0.025, 0.4); cart(g, 45, 0.068, 0.012, 1.1); cart(g, 45, 0.058, 0.045, 0.2); },
    a12(g) { A(g, RB(0.085, 0.055, 0.115, 0.003), M('paper', 0x9a1e18), 0, 0.0275, 0); A(g, PL(0.08, 0.11), label('a12'), 0, 0.0556, 0, -Math.PI / 2); cart(g, 12, 0.075, -0.01, 0.3); cart(g, 12, 0.08, 0.04, 0.05); },
    bandage(g) { A(g, RB(0.13, 0.028, 0.19, 0.012, 0.01), M('foil', 0x5a6248), 0, 0.014, 0); A(g, PL(0.095, 0.13), label('bandage'), 0, 0.0285, 0.008, -Math.PI / 2); A(g, BX(0.132, 0.008, 0.014), M('foil', 0x4c5340), 0, 0.012, -0.094); },
    firstaid(g) {
      A(g, RB(0.24, 0.1, 0.17, 0.035, 0.02), MT(camoTex('desert'), { rough: 0.95 }), 0, 0.05, 0);
      A(g, RB(0.244, 0.008, 0.174, 0.03, 0.003), M('cloth', 0x2e2a24), 0, 0.05, 0);
      A(g, BX(0.012, 0.006, 0.026), M('metal', 0x8a8a86), 0.11, 0.057, 0.08);
      A(g, new THREE.CircleGeometry(0.036, 28), MT(ctex('lbl:cross', 128, 128, LABELS.cross)), 0, 0.1005, 0.01, -Math.PI / 2);
      A(g, RB(0.07, 0.012, 0.02, 0.005), M('cloth', 0x3a3428), 0, 0.104, -0.065);
    },
    medkit(g) {
      A(g, RB(0.34, 0.12, 0.25, 0.02), M('polymer', 0x4c5139), 0, 0.06, 0);
      A(g, RB(0.344, 0.008, 0.254, 0.02, 0.003), M('polymer', 0x2e3122), 0, 0.078, 0);
      for (const x of [-0.09, 0.09]) A(g, BX(0.04, 0.03, 0.01), M('gunmetal', 0x3a3d3f), x, 0.078, 0.128);
      A(g, RB(0.13, 0.016, 0.03, 0.006), M('rubber', 0x1b1c1a), 0, 0.137, -0.02); for (const x of [-0.055, 0.055]) A(g, BX(0.012, 0.014, 0.02), M('rubber', 0x1b1c1a), x, 0.127, -0.02);
      A(g, PL(0.2, 0.1), MT(ctex('lbl:med', 384, 192, LABELS.med)), 0, 0.1206, 0.045, -Math.PI / 2);
    },
    drink(g) {
      const al = M('alu', 0xb9bdc2);
      A(g, CY(0.033, 0.033, 0.11, 24, 'y', true), MT(ctex('lbl:can', 512, 256, LABELS.can), { rough: 0.35, metal: 0.5 }), 0, 0.062, 0);
      A(g, CY(0.03, 0.033, 0.008, 24, 'y'), al, 0, 0.121, 0); A(g, CY(0.033, 0.03, 0.006, 24, 'y'), al, 0, 0.004, 0);
      A(g, RB(0.012, 0.002, 0.022, 0.004, 0.0008), M('alu', 0xcfd3d6), 0, 0.1255, 0.006);
    },
    // 골드 탄피 주머니: 가죽 주머니 + 끈 + 쏟아진 금빛 탄피
    gold(g) {
      const lt = M('cloth', 0x6e4b2b), dk = M('cloth', 0x3a2716), au = M('brass', 0xf0c45a);
      const bag = SPH(0.075, 16, 12); bag.scale(1, 0.78, 1); A(g, bag, lt, 0, 0.058, 0);
      A(g, CY(0.026, 0.04, 0.04, 14, 'y'), lt, 0, 0.115, 0); A(g, TOR(0.029, 0.006, 6, 18), dk, 0, 0.112, 0, Math.PI / 2, 0, 0);
      const cs = (x, z, ry, up) => { const o = A(g, CY(0.0068, 0.0068, 0.042, 10, 'y'), au, x, up ? 0.14 : 0.007, z, up ? 0.3 : Math.PI / 2, ry, 0); A(g, CY(0.0074, 0.0074, 0.003, 10, 'y'), au, x + (up ? 0 : Math.sin(ry) * 0.021), up ? 0.12 : 0.007, z + (up ? 0 : Math.cos(ry) * 0.021), up ? 0.3 : Math.PI / 2, ry, 0); return o; };
      cs(0.0, 0.0, 0, true); cs(0.012, 0.008, 0.6, true);
      cs(0.1, 0.03, 0.4); cs(0.085, -0.06, 1.9); cs(-0.06, 0.09, 2.6); cs(0.04, 0.1, 0.9); cs(-0.1, -0.03, 1.2);
    },
    // 리콜 카드: 남색 카드 + 하늘색 띠 + 금속 칩 + 인쇄면 (바닥에서 찾기 쉽게 실물보다 크게)
    rcard(g) {
      A(g, RB(0.2, 0.012, 0.13, 0.012, 0.003), M('polymer', 0x1c2b3c), 0, 0.006, 0);
      A(g, BX(0.2, 0.003, 0.026), M('anod', 0x2ec4d6), 0, 0.0125, -0.043);
      A(g, RB(0.034, 0.003, 0.026, 0.004, 0.001), M('brass', 0xd9b453), -0.062, 0.0128, 0.016);
      A(g, PL(0.15, 0.09), MT(ctex('lbl:rcard', 384, 232, LABELS.rcard), { alpha: true }), 0.022, 0.0132, 0.012, -Math.PI / 2);
    },
    // 헬멧·조끼·가방: 몸에 걸친 장비(05_models_gear.js)와 같은 모델 → 바닥·아이콘·착용 모습이 일치
    //  v23: 바닥에 놓인 것은 턱끈·어깨끈을 뺀 모양 (끈 때문에 공중에 뜨지 않게)
    vest(g, id) { Gear.item('vest', ITEMS[id].lvl, g); },
    helmet(g, id) { Gear.item('helmet', ITEMS[id].lvl, g); },
    bag(g, id) { const s = new THREE.Group(); s.rotation.y = Math.PI; g.add(s); Gear.item('pack', ITEMS[id].lvl, s); },
    frag(g) {
      const s = SPH(0.03, 16, 12); s.scale(1, 1.15, 1); A(g, s, M('polymer', 0x4a5236), 0, 0.035, 0);
      A(g, CY(0.011, 0.012, 0.02, 12, 'y'), M('gunmetal', 0x5a5c58), 0, 0.075, 0);
      A(g, BX(0.014, 0.07, 0.005), M('gunmetal', 0x6a6c66), 0, 0.045, 0.033, 0.12, 0, 0);
      A(g, TOR(0.011, 0.0018, 6, 16), M('metal', 0xa8a8a2), 0.018, 0.08, 0, 0, Math.PI / 2, 0);
    },
    smoke(g) {
      A(g, CY(0.03, 0.03, 0.11, 18, 'y'), M('polymer', 0x5a6050), 0, 0.055, 0);
      A(g, CY(0.0305, 0.0305, 0.04, 18, 'y', true), MT(ctex('lbl:smoke', 512, 128, LABELS.smoke)), 0, 0.055, 0);
      A(g, CY(0.012, 0.012, 0.02, 12, 'y'), M('gunmetal', 0x5a5c58), 0, 0.12, 0);
      A(g, BX(0.014, 0.08, 0.005), M('gunmetal', 0x6a6c66), 0, 0.08, 0.032);
      A(g, TOR(0.011, 0.0018, 6, 16), M('metal', 0xa8a8a2), 0.018, 0.125, 0, 0, Math.PI / 2, 0);
    },
    // ----- v22 투척 무기 -----
    // 화염병: 짙은 녹색 유리병 + 목에 꽂은 천 심지(끝이 그을림)
    molotov(g) {
      const gl = M('metal', 0x2f4a26), cl = M('cloth', 0xd6ccb2);
      A(g, CY(0.033, 0.031, 0.12, 18, 'y'), gl, 0, 0.06, 0);
      const sh = SPH(0.033, 18, 8, 0, Math.PI / 2); A(g, sh, gl, 0, 0.12, 0);
      A(g, CY(0.012, 0.015, 0.06, 12, 'y'), gl, 0, 0.168, 0);
      A(g, CY(0.0145, 0.0145, 0.008, 12, 'y'), gl, 0, 0.198, 0);
      A(g, CY(0.035, 0.035, 0.05, 18, 'y', true), M('paper', 0xc9b98e), 0, 0.07, 0);   // 종이 띠
      A(g, CY(0.011, 0.013, 0.05, 8, 'y'), cl, 0, 0.215, 0); A(g, BX(0.02, 0.06, 0.004), cl, 0.012, 0.2, 0.012, 0.2, 0.5, 0.3);
      A(g, SPH(0.012, 8, 6), M('cloth', 0x2a1a10), 0, 0.243, 0);
    },
    // 자기장 수류탄: 남색 원통 + 하늘색 띠 2개 + 위 신관·손잡이·고리
    zonegren(g) {
      A(g, CY(0.029, 0.029, 0.1, 18, 'y'), M('anod', 0x22314e), 0, 0.05, 0);
      A(g, CY(0.0295, 0.0295, 0.05, 18, 'y', true), MT(ctex('lbl:zone', 512, 128, LABELS.zone)), 0, 0.052, 0);
      for (const y of [0.012, 0.094]) A(g, CY(0.031, 0.031, 0.008, 18, 'y'), M('polymer', 0x6fd2ff), 0, y, 0);
      A(g, CY(0.012, 0.014, 0.022, 12, 'y'), M('gunmetal', 0x5a5c58), 0, 0.111, 0);
      A(g, BX(0.014, 0.075, 0.005), M('gunmetal', 0x6a6c66), 0, 0.075, 0.031);
      A(g, TOR(0.011, 0.0018, 6, 16), M('metal', 0xa8a8a2), 0.018, 0.118, 0, 0, Math.PI / 2, 0);
    },
    // 섬광탄: 회색 원통에 구멍 두 줄 + 위 신관
    flash(g) {
      A(g, CY(0.026, 0.026, 0.105, 16, 'y'), M('gunmetal', 0x8a8e90), 0, 0.0525, 0);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r * 0.5, y = 0.035 + r * 0.04; A(g, BX(0.012, 0.016, 0.004), M('polymer', 0x101010), Math.sin(a) * 0.0262, y, Math.cos(a) * 0.0262, 0, a, 0); }
      A(g, CY(0.0262, 0.0262, 0.008, 16, 'y'), M('polymer', 0xd8d8d0), 0, 0.012, 0);
      A(g, CY(0.011, 0.013, 0.02, 12, 'y'), M('gunmetal', 0x5a5c58), 0, 0.115, 0);
      A(g, BX(0.014, 0.08, 0.005), M('gunmetal', 0x6a6c66), 0, 0.078, 0.028);
      A(g, TOR(0.011, 0.0018, 6, 16), M('metal', 0xa8a8a2), 0.018, 0.12, 0, 0, Math.PI / 2, 0);
    },
    // v46 새해 폭죽: 붉은 종이 상자 + 금빛 띠 · 위에 발사관 여섯 · 옆으로 나온 심지
    fwork(g) {
      const rd = M('paper', 0xc42a22), gd = M('brass', 0xe0b050), dk = M('polymer', 0x1c1210), cr = M('paper', 0xf0dcae);
      A(g, RB(0.096, 0.062, 0.066, 0.004), rd, 0, 0.033, 0); for (const y of [0.006, 0.058]) A(g, BX(0.0985, 0.007, 0.0685), gd, 0, y, 0);
      A(g, BX(0.04, 0.034, 0.0675), cr, 0, 0.033, 0); A(g, CY(0.011, 0.011, 0.0695, 18, 'z'), gd, 0, 0.033, 0);
      for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.029, z = (i < 3 ? -1 : 1) * 0.0155; A(g, CY(0.0115, 0.0115, 0.02, 14, 'y'), i % 2 ? gd : cr, x, 0.07, z); A(g, CY(0.0088, 0.0088, 0.001, 14, 'y'), dk, x, 0.0806, z); }
      A(g, CY(0.0022, 0.0022, 0.045, 6, 'y'), cr, 0.053, 0.072, 0.01, 0, 0, -0.6); A(g, SPH(0.0042, 8, 6), M('polymer', 0xff8a2a), 0.066, 0.091, 0.01);
    },
    // 충격 수류탄: 세열보다 작은 몸통 + 주황 띠 + 위의 둥근 충격 신관(주황)
    impact(g) {
      const s = SPH(0.027, 16, 12); s.scale(1, 1.08, 1); A(g, s, M('polymer', 0x4d3a28), 0, 0.03, 0);
      A(g, TOR(0.0272, 0.0035, 6, 20), M('polymer', 0xd88a2a), 0, 0.03, 0, Math.PI / 2, 0, 0);
      A(g, CY(0.012, 0.014, 0.016, 12, 'y'), M('gunmetal', 0x5a5c58), 0, 0.066, 0);
      A(g, SPH(0.014, 12, 8, 0, Math.PI / 2), M('polymer', 0xe0902a), 0, 0.074, 0);
      A(g, BX(0.012, 0.055, 0.005), M('gunmetal', 0x6a6c66), 0, 0.045, 0.029, 0.15, 0, 0);
      A(g, TOR(0.01, 0.0017, 6, 16), M('metal', 0xa8a8a2), 0.017, 0.07, 0, 0, Math.PI / 2, 0);
    },
    // 진통제: 흰 약병 + 라벨 + 주황 뚜껑
    pills(g) {
      A(g, CY(0.026, 0.026, 0.07, 18, 'y'), M('polymer', 0xf2efe8), 0, 0.035, 0);
      A(g, CY(0.0265, 0.0265, 0.05, 18, 'y', true), MT(ctex('lbl:pills', 512, 128, LABELS.pills)), 0, 0.034, 0);
      A(g, CY(0.022, 0.024, 0.006, 16, 'y'), M('polymer', 0xe8e4dc), 0, 0.073, 0);
      A(g, CY(0.0285, 0.0285, 0.022, 18, 'y'), M('polymer', 0xe0742a), 0, 0.086, 0);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A(g, BX(0.003, 0.02, 0.003), M('polymer', 0xc8621e), Math.sin(a) * 0.0285, 0.086, Math.cos(a) * 0.0285, 0, a, 0); }
    },
    // ----- v22 근접 무기: 손 좌표계 그대로 — 손잡이 가운데 = 원점, 날은 +z, 날(때리는 쪽)은 -y, 두께는 x -----
    knife(g) {
      const st = M('metal', 0xc9cdd1), wd = M('wood', 0x3a2416), br = M('brass', 0xc9a24a);
      A(g, RB(0.021, 0.03, 0.115, 0.009), wd, 0, -0.004, -0.002);
      for (const z of [-0.035, 0, 0.033]) A(g, CY(0.0035, 0.0035, 0.0225, 8, 'x'), br, 0, -0.004, z);
      A(g, BX(0.018, 0.036, 0.012), st, 0, -0.006, 0.061);
      A(g, PF([[0.066, 0.012], [0.2, 0.01], [0.262, 0.002], [0.272, -0.002], [0.24, -0.014], [0.17, -0.025], [0.1, -0.029], [0.066, -0.029]], 0.003, 0.0006), st);
    },
    machete(g) {
      const bl = M('gunmetal', 0x5a5e62), ed = M('metal', 0xd6dade), rb = M('rubber', 0x151515);
      A(g, RB(0.026, 0.034, 0.13, 0.011), rb, 0, -0.004, 0);
      for (let i = 0; i < 5; i++) A(g, BX(0.0275, 0.036, 0.006), M('rubber', 0x222222), 0, -0.004, -0.048 + i * 0.024);
      A(g, BX(0.028, 0.052, 0.008), rb, 0, -0.008, 0.069); A(g, BX(0.022, 0.018, 0.016), rb, 0, -0.022, -0.068, 0.5, 0, 0);
      A(g, PF([[0.072, 0.016], [0.36, 0.019], [0.445, 0.014], [0.478, -0.004], [0.455, -0.026], [0.32, -0.04], [0.16, -0.036], [0.072, -0.026]], 0.0034, 0.0007), bl);
      A(g, PF([[0.08, -0.021], [0.32, -0.031], [0.44, -0.021], [0.472, -0.006], [0.452, -0.027], [0.32, -0.041], [0.16, -0.037], [0.08, -0.027]], 0.0042, 0.0006), ed);
    },
    pan(g) {
      const ir = M('gunmetal', 0x2c2d2f), ns = M('polymer', 0x1b1b1d), hd = M('polymer', 0x161616);
      A(g, CY(0.0105, 0.0125, 0.19, 10, 'z'), hd, 0, 0.004, 0.015);
      A(g, TOR(0.009, 0.003, 6, 12), hd, 0, 0.004, -0.088, 0, Math.PI / 2, 0);
      A(g, BX(0.022, 0.012, 0.04), ir, 0, 0.006, 0.125);
      A(g, CY(0.142, 0.128, 0.042, 30, 'y'), ir, 0, -0.008, 0.268);
      A(g, CY(0.13, 0.13, 0.003, 30, 'y'), ns, 0, 0.0145, 0.268);
      A(g, TOR(0.137, 0.0055, 6, 30), ir, 0, 0.013, 0.268, Math.PI / 2, 0, 0);
      for (const x of [-0.01, 0.01]) A(g, SPH(0.004, 6, 4), M('metal', 0x8a8c8e), x, 0.009, 0.142);
    },
    crowbar(g) {
      const rd = M('polymer', 0xa3241c), st = M('metal', 0x9a9ea2);
      A(g, CY(0.0105, 0.0105, 0.52, 6, 'z'), rd, 0, 0, 0.12);
      A(g, CY(0.0105, 0.0105, 0.08, 6, 'z'), st, 0, 0, -0.175);
      A(g, BX(0.026, 0.008, 0.045), st, 0, -0.004, -0.232, 0.25, 0, 0);
      const hk = TOR(0.045, 0.0105, 6, 14, Math.PI); hk.rotateZ(Math.PI / 2); hk.rotateY(Math.PI / 2); A(g, hk, rd, 0, -0.045, 0.38);
      A(g, BX(0.024, 0.01, 0.045), st, 0, -0.09, 0.362, -0.12, 0, 0);
      A(g, BX(0.008, 0.012, 0.03), M('gunmetal', 0x2a2c2e), 0, -0.09, 0.345);
    },
  };
  function buildDisplay(id, att, lod) {
    const d = ITEMS[id];
    if (d.type === 'weapon') return buildGun(id, att, null, lod || 'hi');
    if (SC[id]) return cluster('sc:' + id, SC[id].build);
    if (id === 'comp') return cluster('at:comp', ATT.comp);
    if (id === 'grip') return cluster('at:grip', ATT.grip);
    if (id === 'extmag') return cluster('gm:m4161', (gg) => GUNS.m416.mag(gg, 1));
    if (GunAtt.has(id)) return cluster('ap:' + id, (gg) => GunAtt.piece(gg, id), GunAtt.GO);
    const fn = ITEMB[id] || ITEMB[d.type] || (d.type === 'ammo' ? ITEMB.a762 : null);   // v31: 모양이 없는 새 탄약은 탄약 상자 모양 (박격포탄 a60 은 05_models_guns5.js 가 ITEMB 에 더함)
    return cluster('it:' + id, (g) => fn(g, id));
  }
  const POSE = {
    weapon: (o) => { o.rotation.z = Math.PI / 2; },
    vest: (o) => { o.rotation.x = -Math.PI / 2; },
    bag: (o) => { o.rotation.x = -Math.PI / 2; },
    extmag: (o) => { o.rotation.z = Math.PI / 2; }, qmag: (o) => { o.rotation.z = Math.PI / 2; }, eqmag: (o) => { o.rotation.z = Math.PI / 2; },
    lgrip: (o) => { o.rotation.z = Math.PI / 2; }, tgrip: (o) => { o.rotation.z = Math.PI / 2; }, hgrip: (o) => { o.rotation.x = Math.PI / 2; }, kgrip: (o) => { o.rotation.z = Math.PI / 2; }, agrip: (o) => { o.rotation.z = Math.PI / 2; },
    sttac: (o) => { o.rotation.z = Math.PI / 2; }, sthvy: (o) => { o.rotation.z = Math.PI / 2; }, stfold: (o) => { o.rotation.z = Math.PI / 2; }, loops: (o) => { o.rotation.z = -Math.PI / 2; },
    comp: (o) => { o.rotation.y = 0.3; },
    frag: (o) => { o.rotation.z = 1.35; },
    smoke: (o) => { o.rotation.z = Math.PI / 2; },
    drink: (o) => { o.rotation.z = Math.PI / 2; },
    // v22: 원통형 투척물·약병은 눕히고, 칼·쇠지렛대는 날 옆면이 바닥에 닿게 (프라이팬은 그대로 평평)
    molotov: (o) => { o.rotation.z = Math.PI / 2; }, zonegren: (o) => { o.rotation.z = Math.PI / 2; }, flash: (o) => { o.rotation.z = Math.PI / 2; }, pills: (o) => { o.rotation.z = Math.PI / 2; },
    impact: (o) => { o.rotation.z = 1.35; },
    melee: (o) => { o.rotation.z = Math.PI / 2; }, pan: () => {},
  };
  const attKey = attStr;
  const _box = new THREE.Box3(), _c = new THREE.Vector3(), _s = new THREE.Vector3();
  function ground(id, att) {
    const d = ITEMS[id], key = 'gr:' + id + ':' + (d.type === 'weapon' ? attKey(att) : '');
    const grp = cluster(key, (g) => {
      const o = buildDisplay(id, att, 'lo');   // 데모: 바닥의 총은 간략 모델 (수백 개)
      const pose = POSE[id] || POSE[d.type]; if (pose) pose(o);
      g.add(o); o.updateMatrixWorld(true);
      _box.setFromObject(o); _box.getCenter(_c); _box.getSize(_s);
      o.position.set(-_c.x, -_box.min.y + 0.002, -_c.z);
      A(g, PL(Math.max(0.12, _s.x * 1.35), Math.max(0.12, _s.z * 1.35)), CLS.shadow, 0, 0.004, 0, -Math.PI / 2);
    });
    grp.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    return grp;
  }

  // ---------- 아이콘 ----------
  let iconScene = null, iconCam = null, iconRT = null;
  const VIEW = { gold: [0.7, 0.9, 1.1], weapon: [-1, 0.14, -0.05], att: [-1, 0.42, 0.4], ammo: [0.75, 0.9, 1.1], heal: [0.65, 1.0, 1.0], boost: [0.6, 0.35, 1.0], vest: [0.4, 0.22, 1], helmet: [0.85, 0.45, 1], bag: [0.6, 0.3, 1], throw: [0.7, 0.55, 1], bandage: [0.25, 1.4, 0.6], firstaid: [0.5, 0.9, 1], card: [0.2, 1.5, 0.75],
    melee: [-1, 0.32, -0.04], pan: [-0.35, 1, -0.08], molotov: [0.7, 0.4, 1], pills: [0.6, 0.45, 1] };
  let iconKeyL = null;
  function setupIcon() {
    iconScene = new THREE.Scene();
    iconScene.add(new THREE.HemisphereLight(0xe2ebf3, 0x2a2622, 0.6));
    const key = new THREE.DirectionalLight(0xfff2e2, 1.55); key.position.set(-3, 5, 4); iconScene.add(key); iconKeyL = key;
    const fill = new THREE.DirectionalLight(0xbcd2ff, 0.5); fill.position.set(4, 1, 3); iconScene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.95); rim.position.set(0.5, 3, -5); iconScene.add(rim);
    iconCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 40);
  }
  const _v = new THREE.Vector3(), _col = new THREE.Color();
  // 아이콘 3D 렌더: 렌더 타깃에 그리고 크기·복원 함수를 돌려준다 (픽셀 읽기는 아래 동기/비동기)
  function iconShot(obj, W, H, dir, fr) {   // fr: 재지 않고 정해 둔 틀 { cy: 가운데 높이, h: 보이는 높이 } — 서 있는 인물 (뼈로 움직이는 몸은 크기를 재면 어긋남)
    if (!iconScene) setupIcon();
    const S = 2, rw = W * S, rh = H * S;
    if (!iconRT || iconRT.width !== rw || iconRT.height !== rh) { if (iconRT) iconRT.dispose(); iconRT = new THREE.WebGLRenderTarget(rw, rh); }
    iconScene.add(obj); obj.updateMatrixWorld(true);
    if (fr) _c.set(0, fr.cy, 0); else { _box.setFromObject(obj); _box.getCenter(_c); }
    const dv = new THREE.Vector3().fromArray(dir).normalize();
    iconCam.position.copy(_c).addScaledVector(dv, 10); iconCam.up.set(0, 1, 0); iconCam.lookAt(_c); iconCam.updateMatrixWorld(true);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (let i = 0; i < 8; i++) {
      _v.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z).applyMatrix4(iconCam.matrixWorldInverse);
      x0 = Math.min(x0, _v.x); x1 = Math.max(x1, _v.x); y0 = Math.min(y0, _v.y); y1 = Math.max(y1, _v.y);
    }
    let w = x1 - x0, h = y1 - y0; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, asp = W / H;
    if (w / h > asp) h = w / asp; else w = h * asp;
    w *= 1.08; h *= 1.08;
    if (fr) { h = fr.h; w = h * asp; } const ox = fr ? 0 : cx, oy = fr ? 0 : cy;
    iconCam.left = ox - w / 2; iconCam.right = ox + w / 2; iconCam.top = oy + h / 2; iconCam.bottom = oy - h / 2; iconCam.updateProjectionMatrix();
    const prevRT = R.getRenderTarget(), prevA = R.getClearAlpha(); R.getClearColor(_col);
    iconKeyL.intensity = fr ? 1.05 : 1.55;   // 사람 살색은 물건보다 약한 빛에서
    R.setRenderTarget(iconRT); R.setClearColor(0x000000, 0); R.clear(); R.render(iconScene, iconCam);
    return { rw, rh, W, H, done() { R.setRenderTarget(prevRT); R.setClearColor(_col, prevA); iconScene.remove(obj); } };
  }
  // 읽은 픽셀(아래가 위) → 뒤집어 2배 크기 캔버스 → 반으로 줄인 캔버스 (부드러운 가장자리)
  function iconCanvas(px, rw, rh, W, H) {
    const big = document.createElement('canvas'); big.width = rw; big.height = rh;
    const bg = big.getContext('2d'), img = bg.createImageData(rw, rh);
    for (let y = 0; y < rh; y++) img.data.set(px.subarray((rh - 1 - y) * rw * 4, (rh - y) * rw * 4), y * rw * 4);
    bg.putImageData(img, 0, 0);
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const og = out.getContext('2d'); og.imageSmoothingEnabled = true; og.imageSmoothingQuality = 'high'; og.drawImage(big, 0, 0, W, H);
    return out;
  }
  // 화면(GL)이 끊긴 동안은 빈 그림만 나온다 → null (부른 쪽이 저장하지 않고 나중에 다시 — icon · 10_shop.js thumb)
  const glOff = () => R.getContext().isContextLost();
  function renderIcon(obj, W, H, dir, fr) {
    if (glOff()) return null;
    const s = iconShot(obj, W, H, dir, fr), px = new Uint8Array(s.rw * s.rh * 4);
    R.readRenderTargetPixels(iconRT, 0, 0, s.rw, s.rh, px); s.done();
    if (glOff()) return null;   // 그리는 사이에 끊김
    return iconCanvas(px, s.rw, s.rh, W, H).toDataURL('image/png');
  }
  // v22 비동기 아이콘 (경기 중): 픽셀 읽기를 GPU 가 끝낼 때까지 기다리지 않고(WebGL2 PBO + fence) 다음 프레임들에서 받아 오고,
  //  PNG 인코딩도 toBlob(다른 스레드)으로 — 경기 중 부착물을 주우면 화면이 잠깐 멈추던 것(아이콘 하나에 PC 30~60ms, 태블릿은 몇 배)
  let rd = null;   // 읽는 중: { sync, buf, rw, rh, W, H, cb, back, t0 } — back: 화면(GL)이 끊겨 버릴 때 다시 줄에
  function renderIconAsync(obj, W, H, dir, cb, back, fr) {
    const gl = R.getContext();
    if (!R.capabilities.isWebGL2 || typeof gl.fenceSync !== 'function') { cb(renderIcon(obj, W, H, dir, fr)); return; }
    const s = iconShot(obj, W, H, dir, fr), buf = gl.createBuffer();
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, s.rw * s.rh * 4, gl.STREAM_READ);
    gl.readPixels(0, 0, s.rw, s.rh, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    s.done();
    rd = { sync, buf, rw: s.rw, rh: s.rh, W, H, cb, back, t0: performance.now() };
  }
  // 화면(GL)이 끊김 (11_game.js GLX): 읽는 중이던 아이콘은 버리고 다시 줄에 (그 PBO·fence 는 끊긴 컨텍스트 것이라 복구 뒤엔 못 씀)
  //  아이콘 렌더 타깃도 놓고 새로 만든다 (끊기기 전 것을 dispose 하면 three 가 옛 컨텍스트 것을 지우려다 WebGL 경고)
  function glLost() { iconRT = null; if (rd) { const r = rd; rd = null; r.back(); } }
  // 읽기가 끝났으면 마무리하고 true (읽는 중이 아니어도 true)
  function readDone() {
    if (!rd) return true;
    const gl = R.getContext();
    if (gl.getSyncParameter(rd.sync, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - rd.t0 < 3000) return false;
    const r = rd; rd = null;
    const px = new Uint8Array(r.rw * r.rh * 4);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, r.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    gl.deleteSync(r.sync); gl.deleteBuffer(r.buf);
    if (gl.isContextLost()) { r.back(); return true; }   // 읽는 사이에 끊김: 빈 그림 → 다시 줄에
    const out = iconCanvas(px, r.rw, r.rh, r.W, r.H);
    if (out.toBlob) out.toBlob((b) => r.cb(b ? URL.createObjectURL(b) : out.toDataURL('image/png')), 'image/png'); else r.cb(out.toDataURL('image/png'));
    return true;
  }
  function iconKey(id, att) { return ITEMS[id].type === 'weapon' ? 'w:' + id + ':' + attKey(att) : 'i:' + id; }
  // cb: 경기 중이라 바로 못 그렸을 때 다 그려지면 불림 (그동안은 같은 총의 부착물 없는 아이콘 · 없으면 '')
  const later = new Map(), inflight = new Map();   // 경기 중 미룬 아이콘 · 그리는 중: key → { id, att, cbs }
  let laterT = 0;
  const finish = (key, e, url) => { ICON[key] = url; inflight.delete(key); for (const f of e.cbs) { try { f(url); } catch (er) { console.warn(er); } } };
  // 지금 못 그리는 아이콘은 줄에 넣고 대신 같은 총의 부착물 없는 아이콘 (없으면 '')
  function defer(key, id, att, cb) {
    let e = inflight.get(key) || later.get(key);
    if (!e) { e = { id, att: att ? Object.assign({}, att) : null, cbs: [] }; later.set(key, e); }
    if (cb) e.cbs.push(cb);
    return (ITEMS[id].type === 'weapon' && ICON[iconKey(id, null)]) || '';
  }
  function icon(id, att, cb) {
    if (!ITEMS[id]) return '';
    const key = iconKey(id, att);
    if (ICON[key] !== undefined) return ICON[key];
    if (!R) return '';
    if (G.state === 'play' || glOff()) return defer(key, id, att, cb);   // 경기 중 · 화면(GL)이 끊긴 동안: 나중에 그림
    try {
      const d = ITEMS[id], wide = wideItem(id), url = renderIcon(buildDisplay(id, att), wide ? 320 : 160, wide ? 128 : 160, VIEW[id] || VIEW[d.type] || VIEW.ammo);
      if (url === null) return defer(key, id, att, cb);
      ICON[key] = url;
    } catch (e) { console.warn('아이콘 렌더 실패', id, e); ICON[key] = ''; }
    return ICON[key];
  }
  // 경기 중 매 프레임 (11_game.js loop): 미룬 아이콘을 0.35초에 하나씩, GPU 를 기다리지 않고 그린다
  let figQ = null;   // v45 가방 창 가운데의 인물 (10_inv.js) — 줄 맨 앞에
  function figure(obj, W, H, cb) { figQ = { obj, W, H, cb }; }
  function idle() {
    if (!R || glOff() || !readDone()) return;
    if (figQ) { const q = figQ; figQ = null; renderIconAsync(q.obj, q.W, q.H, [0, 0.07, 1], q.cb, () => { if (!figQ) figQ = q; }, { cy: 0.94, h: 2.02 }); return; }
    if (!later.size) return;
    const t = performance.now(); if (t - laterT < (InvUI.on ? 40 : 350)) return; laterT = t;   // v45 가방 창을 열고 있으면 그림을 먼저
    const [key, e] = later.entries().next().value; later.delete(key);
    if (ICON[key] !== undefined) { finish(key, e, ICON[key]); return; }
    inflight.set(key, e);
    const back = () => { inflight.delete(key); later.set(key, e); };   // 화면(GL)이 끊겨 못 그림: 다시 줄에
    try {
      const d = ITEMS[e.id], wide = wideItem(e.id);
      renderIconAsync(buildDisplay(e.id, e.att), wide ? 320 : 160, wide ? 128 : 160, VIEW[e.id] || VIEW[d.type] || VIEW.ammo, (url) => (url === null ? back() : finish(key, e, url)), back);
    } catch (er) { console.warn('아이콘 렌더 실패', e.id, er); finish(key, e, ''); }
  }
  const queue = [];
  function prewarm() { for (const id in ITEMS) queue.push(id); }
  // 로비에서 (경기 중에는 부르지 않음 — v22): 미리 그리기 + 경기 중 미뤄 둔 것 마저
  function pump(budgetMs = 6) {
    if (!R || glOff() || !readDone()) return;
    const t0 = performance.now();
    while (later.size && G.state !== 'play' && performance.now() - t0 < budgetMs) {
      const [key, e] = later.entries().next().value; later.delete(key);
      const url = icon(e.id, e.att); if (ICON[key] === undefined) { later.set(key, e); return; }   // 그리는 사이 화면(GL)이 끊김: 다시 줄에
      finish(key, e, url);
    }
    while (queue.length && performance.now() - t0 < budgetMs) icon(queue.shift());
  }

  // ---------- 손·소매(1인칭), 탄피 ----------
  function hand() { return cluster('hand', (g) => { const gl = M('cloth', 0x2a2925); A(g, RB(0.046, 0.04, 0.088, 0.016), gl); A(g, RB(0.02, 0.018, 0.045, 0.008), gl, 0.022, 0.01, 0.02, 0, -0.5, 0); A(g, RB(0.044, 0.012, 0.03, 0.005), M('cloth', 0x1c1b18), 0, -0.016, -0.03); }); }
  function sleeve(hex) { return cluster('sleeve:' + hex, (g) => { A(g, CY(0.034, 0.042, 1, 12, 'y', true), M('cloth', hex)); A(g, CY(0.03, 0.034, 0.06, 12, 'y'), M('cloth', 0x2a2925), 0, 0.5, 0); }); }
  // 탄피·탄(손에 든 것)·떨어뜨린 탄창(mag:총:대용량)·빈 클립
  function casing(kind) {
    return cluster('case:' + kind, (g) => {
      if (kind === 'hull') { A(g, CY(0.0105, 0.0105, 0.05, 10), M('polymer', 0xa82020), 0, 0, 0.008); A(g, CY(0.011, 0.011, 0.016, 10), M('brass', 0xc9a24a), 0, 0, -0.025); }
      else if (kind.startsWith('mag:')) { const [, id, m] = kind.split(':'), A0 = ITEMS[m] || {}, ext = A0.magMul > 1 ? 1 : 0; if (A0.reloadMul < 1) GunAtt.quickMag(g, GUNS[id], ext); else GUNS[id].mag(g, ext); }   // m: 단 탄창 부착물 id (없으면 0)
      else if (kind === 'clip' && GUNS.kar98k && GUNS.kar98k.clip) GUNS.kar98k.clip(g);
      else if (kind.startsWith('rnd')) { const cal = +kind.slice(3), [L, r, rn, bl, br] = CAL[cal]; A(g, CY(r, r, L * 0.82, 10), M('brass', 0xc9a24a), 0, 0, -L * 0.09); A(g, CY(rn, r, L * 0.12, 10), M('brass', 0xc9a24a), 0, 0, L * 0.38); A(g, CY(0.0004, br, bl, 10), M('brass', 0xb8703a), 0, 0, L * 0.44 + bl / 2); }
      else { const r = kind === '9' ? 0.0048 : kind === '762' ? 0.006 : kind === '300' ? 0.0068 : kind === '50' ? 0.0102 : kind === '45' ? 0.006 : 0.0048, L = kind === '9' ? 0.019 : kind === '762' ? 0.051 : kind === '300' ? 0.067 : kind === '50' ? 0.099 : kind === '45' ? 0.023 : 0.045; A(g, CY(r, r, L, 8), M('brass', 0xd0a84e), 0, 0, 0); A(g, CY(r * 0.75, r, L * 0.15, 8), M('brass', 0xd0a84e), 0, 0, L * 0.55); }
    });
  }
  // ---------- 보급상자 ----------
  function crate() {
    return cluster('crate', (g) => {
      const od = M('anod', 0x4a5236), dk = M('anod', 0x2f3424), yl = M('polymer', 0xd8a21e), st = M('gunmetal', 0x3a3d3a), bk = M('polymer', 0x161616);
      A(g, RB(1.2, 0.8, 0.95, 0.04, 0.02), od, 0, 0.4, 0);
      for (const z of [-0.36, 0, 0.36]) A(g, RB(1.23, 0.82, 0.07, 0.02, 0.01), dk, 0, 0.4, z);
      for (const x of [-0.52, 0.52]) A(g, RB(0.07, 0.82, 0.98, 0.02, 0.01), dk, x, 0.4, 0);
      A(g, RB(1.24, 0.06, 0.99, 0.02, 0.01), dk, 0, 0.8, 0);
      // 측면 노란 V자 표시 + 손잡이
      for (const sz of [-1, 1]) {
        for (let i = 0; i < 2; i++) { A(g, BX(0.3, 0.06, 0.006), yl, -0.13 + i * 0.0, 0.44 + i * 0.16, sz * 0.479, 0, 0, 0.55); A(g, BX(0.3, 0.06, 0.006), yl, 0.13, 0.44 + i * 0.16, sz * 0.479, 0, 0, -0.55); }
        A(g, BX(0.2, 0.03, 0.03), st, 0, 0.62, sz * 0.5);
      }
      for (const sx of [-1, 1]) for (const z of [-0.2, 0.2]) A(g, BX(0.03, 0.06, 0.08), st, sx * 0.62, 0.68, z);
      A(g, RB(0.28, 0.012, 0.16, 0.01), bk, 0.3, 0.834, 0.25);
    });
  }
  // v22 시체 상자: 올리브색 금속 사물함 (앞면 K.I.A. 스텐실 · 양옆 손잡이 · 모서리 보강) — 뚜껑은 따로(userData.lid, 뒤 모서리 경첩) · 다 비우면 열림
  function deathCrate() {
    const out = new THREE.Group();
    out.add(cluster('dcrate', (g) => {
      const od = M('anod', 0x46502f), dk = M('anod', 0x2c321f), st = M('gunmetal', 0x3a3d3a);
      A(g, RB(0.84, 0.34, 0.46, 0.025, 0.008), od, 0, 0.17, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) A(g, RB(0.06, 0.35, 0.06, 0.01, 0.004), dk, sx * 0.405, 0.172, sz * 0.205);
      A(g, BX(0.85, 0.03, 0.47), dk, 0, 0.02, 0);
      for (const sx of [-1, 1]) { A(g, BX(0.012, 0.035, 0.16), st, sx * 0.43, 0.24, 0); A(g, BX(0.03, 0.012, 0.16), st, sx * 0.44, 0.26, 0); }
      A(g, PL(0.42, 0.21), MT(ctex('lbl:kia', 384, 192, LABELS.kia)), 0, 0.17, 0.2315);
      for (const sx of [-0.25, 0.25]) A(g, BX(0.05, 0.05, 0.016), st, sx, 0.3, 0.235);
      A(g, PL(1.15, 0.8), CLS.shadow, 0, 0.004, 0, -Math.PI / 2);
    }));
    const lid = new THREE.Group(); lid.position.set(0, 0.34, -0.23); out.add(lid);
    const lm = cluster('dcrate:lid', (g) => {
      const od = M('anod', 0x4c5634), dk = M('anod', 0x2c321f);
      A(g, RB(0.86, 0.05, 0.47, 0.02, 0.008), od, 0, 0.025, 0.23);
      for (const x of [-0.25, 0, 0.25]) A(g, BX(0.06, 0.012, 0.44), dk, x, 0.052, 0.23);
      A(g, BX(0.2, 0.02, 0.02), M('gunmetal', 0x3a3d3a), 0, 0.03, 0.465);
    });
    lid.add(lm); out.userData.lid = lid;
    return out;
  }
  function canopy() {
    return cluster('canopy', (g) => {
      const n = 12, cols = [0xd65a1e, 0xe9e2cf];
      for (let i = 0; i < n; i++) { const seg = SPH(3.2, 2, 6, 0, Math.PI * 0.38, i / n * TAU, TAU / n); seg.scale(1, 0.55, 1); A(g, seg, M('cloth', cols[i % 2]), 0, 6.2, 0); const inn = flip(seg.clone()); A(g, inn, M('cloth', cols[i % 2]), 0, 6.2, 0); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = Math.cos(a) * 2.9, z = Math.sin(a) * 2.9; const L = Math.hypot(x, 5.1, z); const o = A(g, CY(0.008, 0.008, L, 4, 'y'), M('cloth', 0x2a2a26), x / 2, 0.85 + 5.1 / 2, z / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, 5.1, z).normalize()); }
    });
  }
  const scopeInfo = (id) => SC[id] || null;
  const kit = { A, BX, CY, RB, PF, SPH, TOR, PL, rail, tube, flip, M, cart, rrShape };
  return { gq: Q, gdPatch, init, buildGun, ground, display: buildDisplay, icon, iconKey, prewarm, pump, idle, figure, glLost, hand, sleeve, casing, scopeInfo, cluster, M, crate, deathCrate, canopy, kit, _render: renderIcon, get env() { return ENV; }, envTint, envStep, GUNS, CLS, ITEMB };
})();
function buildGunMesh(id, att, skin, lod) { return Models.buildGun(id, att, skin, lod); }
