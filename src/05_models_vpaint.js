// ============================================================
// 05_models_vpaint.js — v41 차량 도색 (창고 › 차량 › 도색): 기본 색 · 고급 도색(효과) · 무늬
//  · 도색을 고를 수 있는 스킨(VSKINS[id].colors 가 있는 것)은 차체를 'body' 묶음으로 짓는다 (정점 색 흰색 = 고른 색 그대로 · 회색 = 그늘진 홈)
//  · 재질은 셰이더 하나(값만 다름 — 프로그램 하나라 처음 보는 도색도 멈칫하지 않음): 스킨마다 기본 재질 하나를 공유, 고른 도색이 있는 차만 따로 (set)
//  · 무늬·효과는 조각의 물체 좌표(차체 기준 x 오른쪽 · y 위 · z 앞)와 법선으로 그린다 — 스킨마다 자리 값(VSKINS[id].pg · 없으면 차종 기본값)
//  · 고급 도색: 카멜레온(보는 각도 · 보라 → 청록 → 금) · 리퀴드 크롬(거울) · 스타더스트(움직이면 반짝임) · 오로라(빛 띠가 천천히 흐름)
//              엠버(속도만큼 불씨가 밝아짐) · 프로스트 펄(가장자리 얼음빛 광택과 반짝임) — 창고에서 골드 탄피로만 삼 (상자에서 나오지 않음)
//  · 무늬(무료): 레이싱 스트라이프 · 사이드 스트라이크 · 투톤 · 페이드 · 카본 · 핀스트라이프 — 기본 색에도 고급 도색에도 얹힘
//  · 업그레이드 L5 앱솔루트 플래티넘(parts.plat): 기본 색일 때만 플래티넘 (다른 색 · 고급 도색을 고르면 그것)
//  · 낮은 그래픽(QUALITY low)이 아니어도 움직이는 효과는 시간 하나(uTime)로만 — 차마다 따로 계산하는 것 없음 (엠버의 속도만 차마다)
// ============================================================
const VehPaint = (() => {
  // ---------- 고급 도색 · 무늬 목록 (창고 UI · 가격 · 셰이더 번호 n) ----------
  //  col: 멀리서(안개 상한 재질) · 썸네일에 쓰는 대표 색 · sw: 창고 견본 그라데이션
  const FX = {
    cham: { n: 1, name: '카멜레온', price: 18000, col: 0x6a2fc4, live: '보는 각도를 따라 바뀜', desc: '보는 각도에 따라 보라 · 청록 · 금빛으로 바뀌는 컬러 시프트 펄', sw: ['#3a1a8f', '#7b2fd8', '#1fa9c4', '#3fd6a0', '#e2c25a'] },
    chrome: { n: 2, name: '리퀴드 크롬', price: 12000, col: 0xdfe6ee, live: '주변이 그대로 비침', desc: '하늘과 지평선, 땅이 그대로 비치는 거울 같은 크롬', sw: ['#f6fbff', '#bcd6ee', '#eaf4ff', '#262a30', '#a9b6c4'] },
    star: { n: 3, name: '스타더스트', price: 12000, col: 0x121848, live: '움직이면 반짝임', desc: '촘촘한 반짝이가 박힌 미드나잇 블루 — 차가 움직이면 반짝임이 일렁임', sw: ['#26306a', '#0d1238', '#05071a', '#9fc4ff', '#ffffff'] },
    aur: { n: 4, name: '오로라', price: 20000, col: 0x0f3440, live: '빛 띠가 천천히 흐름', desc: '깊은 청록 위로 초록 · 보랏빛 띠가 천천히 흘러감', sw: ['#123a48', '#3dffb0', '#8a5cff', '#2fd6ff', '#050f18'] },
    ember: { n: 5, name: '엠버', price: 15000, col: 0x3a080a, live: '달릴수록 밝아짐', desc: '그을린 검붉은 바탕에 주황 불씨 — 빨리 달릴수록 불씨가 밝아짐', sw: ['#5a1012', '#2a0608', '#ff8a1f', '#ffd36a', '#140305'] },
    frost: { n: 6, name: '프로스트 펄', price: 8000, col: 0xdcecf7, live: '가장자리가 반짝임', desc: '새틴 펄 화이트에 얼음빛 푸른 광택과 가장자리 서리 반짝임', sw: ['#ffffff', '#dcecf7', '#7fc4ff', '#f4f2ff', '#cfe6f5'] },
  };
  const PAT = {
    stripes: { n: 1, name: '레이싱 스트라이프', desc: '빨간 테두리의 검은 두 줄 — 코부터 꼬리까지' },
    strike: { n: 2, name: '사이드 스트라이크', desc: '문을 따라 흐르며 넓어지는 검은 띠와 빨간 테두리' },
    two: { n: 3, name: '투톤', desc: '윗부분은 유광 블랙, 아래는 고른 색 · 금빛 경계선' },
    fade: { n: 4, name: '페이드', desc: '꼬리로 갈수록 검게 물듦' },
    carbon: { n: 5, name: '카본', desc: '보닛 · 뒤 덮개 · 아래 옆면에 카본 무늬가 드러남' },
    pin: { n: 6, name: '핀스트라이프', desc: '허리선과 바퀴 아치를 따라 가는 금빛 선' },
  };
  const FX_IDS = Object.keys(FX), PAT_IDS = Object.keys(PAT);
  // ---------- 무늬 자리 (차체 기준 m) ----------
  //  stX/stW 줄무늬 안쪽 x · 폭 · nose/tail 코·꼬리 z · sill 문턱 위 y · shF/shR 허리선 y(앞·뒤) · split 투톤 경계 y · sY/sT 스트라이크 높이·굵기 · sZ0/sZ1 스트라이크 앞·뒤 z
  //  hood [z0, z1] 보닛 · deck [z0, z1] 뒤 덮개 · aF/aR 바퀴 아치 z · aY 아치 가운데 y · aRr 아치 반지름
  const PG = {
    uaz: { stX: 0.07, stW: 0.15, nose: 2.45, tail: -2.5, sill: 0.46, shF: 1.12, shR: 1.2, split: 1.24, sY: 0.62, sT: 0.3, sZ0: 0.95, sZ1: -1.85, hood: [0.95, 2.45], deck: [-2.5, -2.05], aF: 1.4, aR: -1.36, aY: 0.44, aRr: 0.56 },
    sedan: { stX: 0.07, stW: 0.15, nose: 2.5, tail: -2.45, sill: 0.3, shF: 0.66, shR: 0.84, split: 0.66, sY: 0.42, sT: 0.16, sZ0: 0.95, sZ1: -1.75, hood: [1.05, 2.45], deck: [-2.45, -1.6], aF: 1.33, aR: -1.33, aY: 0.33, aRr: 0.42 },
  };
  const pgOf = (skin) => { const V = skin && VSKINS[skin]; return Object.assign({}, PG[V && PG[V.veh] ? V.veh : 'sedan'], V && V.pg); };
  const colorsOf = (skin) => { const V = skin && VSKINS[skin]; return V && V.colors ? V.colors : null; };
  const factory = (skin) => { const C = colorsOf(skin), V = skin && VSKINS[skin]; return C ? C[0][1] : V && V.paint !== undefined ? V.paint : 0xc0c4c8; };
  const has = (skin) => !!colorsOf(skin);

  // ---------- 셰이더 ----------
  const TIME = { value: 0 };
  const VERT_DECL = '#include <common>\nvarying vec3 vLp;\nvarying vec3 vLn;\n';
  const FRAG_DECL = `#include <common>
uniform float uFx, uPat, uTime, uSpeed;
uniform vec4 uA, uB, uC, uD, uE;
varying vec3 vLp;
varying vec3 vLn;
float vph(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vpb(float a, float b, float w, float x) { return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
`;
  // uA = (stX, nose, tail, sill) · uB = (shF, shR, split, stW) · uC = (sY, sT, sZ0, sZ1) · uD = (hood0, hood1, deck0, deck1) · uE = (aF, aR, aY, aRr)
  const FRAG_BODY = `#include <emissivemap_fragment>
{
  vec3 P = vLp, N = normalize(vLn), vd = normalize(vViewPosition);
  float fr = 1.0 - clamp(dot(normal, vd), 0.0, 1.0);
  float side = smoothstep(0.35, 0.6, abs(N.x)), up = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
  float u = clamp((uA.y - P.z) / max(0.5, uA.y - uA.z), 0.0, 1.0);
  vec3 vc = vColor, col = diffuseColor.rgb, emi = vec3(0.0);
  float rough = roughnessFactor, metal = metalnessFactor;
  if (uFx < 0.5) {
    float h = vph(floor(P * 230.0));
    col *= 0.95 + 0.1 * h; rough = clamp(rough - 0.06 * step(0.93, h), 0.05, 1.0);
  } else if (uFx < 1.5) {
    float t = clamp(fr * 1.35 + 0.14 * N.y + 0.07 * sin(P.z * 1.7 + P.y * 2.3), 0.0, 1.0);
    vec3 c1 = vec3(0.36, 0.12, 0.78), c2 = vec3(0.07, 0.52, 0.72), c3 = vec3(0.16, 0.78, 0.55), c4 = vec3(0.92, 0.74, 0.3);
    col = (t < 0.34 ? mix(c1, c2, t / 0.34) : t < 0.67 ? mix(c2, c3, (t - 0.34) / 0.33) : mix(c3, c4, (t - 0.67) / 0.33)) * vc;
    rough = 0.2; metal = 0.86;
  } else if (uFx < 2.5) {
    col = vec3(0.96, 0.97, 1.0) * mix(0.5, 1.0, up) * vc; rough = 0.035; metal = 1.0;
  } else if (uFx < 3.5) {
    col = mix(vec3(0.025, 0.03, 0.11), vec3(0.09, 0.12, 0.32), up) * vc; rough = 0.3; metal = 0.66;
    vec3 q = floor(P * 150.0); float h = vph(q);
    col += vec3(0.1, 0.13, 0.28) * step(0.9, vph(q + 7.0));
    float tw = pow(max(0.0, sin(uTime * 2.6 + h * 40.0 + (vd.x + vd.y) * 9.0)), 6.0);
    emi += mix(vec3(1.0), vec3(0.62, 0.77, 1.0), step(0.992, h)) * tw * 1.5 * step(0.972, h);
  } else if (uFx < 4.5) {
    col = mix(vec3(0.02, 0.06, 0.085), vec3(0.06, 0.22, 0.27), up) * vc; rough = 0.28; metal = 0.55;
    float w1 = sin(P.z * 1.1 + P.y * 2.4 + sin(P.x * 1.6 + uTime * 0.27) * 1.2 - uTime * 0.42);
    float w2 = sin(P.z * 0.8 - P.y * 3.1 + sin(P.x * 2.1 - uTime * 0.21) * 1.4 + uTime * 0.33 + 2.0);
    float w3 = sin(P.z * 1.6 + P.y * 1.3 - uTime * 0.55 + 4.0);
    emi += vec3(0.24, 1.0, 0.69) * smoothstep(0.55, 1.0, w1) * 0.5 + vec3(0.54, 0.36, 1.0) * smoothstep(0.6, 1.0, w2) * 0.45 + vec3(0.18, 0.84, 1.0) * smoothstep(0.75, 1.0, w3) * 0.32;
  } else if (uFx < 5.5) {
    col = mix(vec3(0.07, 0.01, 0.015), vec3(0.24, 0.035, 0.04), up) * vc; rough = 0.34; metal = 0.6;
    float h = vph(floor(P * 95.0)), fl = 0.75 + 0.25 * sin(uTime * 7.0 + h * 50.0), sp = 0.16 + 1.7 * uSpeed;
    emi += mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.8, 0.35), step(0.986, h)) * fl * sp * step(0.93, h);
    emi += vec3(1.0, 0.32, 0.05) * (1.0 - smoothstep(uA.w - 0.02, uA.w + 0.24, P.y)) * (0.04 + 0.45 * uSpeed);
  } else {
    col = mix(vec3(0.66, 0.76, 0.88), vec3(0.9, 0.94, 0.99), up) * vc;
    col = mix(col, mix(vec3(0.42, 0.7, 1.0), vec3(0.78, 0.66, 1.0), 0.5 + 0.5 * sin(P.z * 2.1 + P.y * 3.0)), pow(fr, 1.5) * 0.8); rough = 0.4; metal = 0.42;
    emi += vec3(0.2, 0.42, 0.7) * pow(fr, 3.0) * 0.35;
    float h = vph(floor(P * 120.0)), tw = pow(max(0.0, sin(uTime * 1.8 + h * 30.0 + (vd.x - vd.y) * 7.0)), 8.0);
    emi += vec3(0.75, 0.9, 1.0) * tw * (0.4 + 1.2 * fr) * step(0.985, h);
  }
  float m = 0.0;
  if (uPat > 0.5 && uPat < 1.5) {
    float ax = abs(P.x), tp = 1.0 - side;
    float x0 = uA.x, x1 = uA.x + uB.w;
    m = vpb(x0, x1, 0.003, ax) * tp;
    float e = (vpb(x0 - 0.014, x0 - 0.002, 0.002, ax) + vpb(x1 + 0.004, x1 + 0.016, 0.002, ax)) * tp;
    col = mix(col, vec3(0.03), m); rough = mix(rough, 0.2, m); metal = mix(metal, 0.3, m);
    col = mix(col, vec3(0.78, 0.05, 0.06), e); m = max(m, e);
  } else if (uPat < 2.5 && uPat > 0.5) {
    float uu = clamp((uC.z - P.z) / max(0.1, uC.z - uC.w), 0.0, 1.0), inZ = step(uC.w + (P.y - uC.x) * 0.35, P.z) * step(P.z, uC.z);
    float bot = uC.x + uC.y * 0.16 * uu, tpE = uC.x + uC.y * (0.1 + 0.9 * sqrt(uu));
    m = inZ * side * vpb(bot, tpE, 0.003, P.y);
    float e = inZ * side * vpb(tpE + 0.006, tpE + 0.02, 0.002, P.y);
    col = mix(col, vec3(0.03), m); rough = mix(rough, 0.2, m); metal = mix(metal, 0.3, m);
    col = mix(col, vec3(0.78, 0.05, 0.06), e); m = max(m, e);
  } else if (uPat < 3.5 && uPat > 0.5) {
    float sy = uB.z + u * 0.08 - 0.04;
    float ht = step(uD.x, P.z) * step(P.z, uD.y) * smoothstep(0.45, 0.65, N.y);
    m = max(smoothstep(sy - 0.003, sy + 0.003, P.y), ht);
    float g = vpb(sy - 0.014, sy - 0.004, 0.002, P.y) * (1.0 - ht);
    col = mix(col, vec3(0.025, 0.027, 0.03), m); rough = mix(rough, 0.15, m); metal = mix(metal, 0.4, m);
    col = mix(col, vec3(0.89, 0.78, 0.48), g); metal = mix(metal, 1.0, g); rough = mix(rough, 0.2, g); m = max(m, g);
  } else if (uPat < 4.5 && uPat > 0.5) {
    m = smoothstep(0.28, 1.0, u) * 0.95;
    col = mix(col, vec3(0.02, 0.022, 0.026), m); m *= 0.7;
  } else if (uPat < 5.5 && uPat > 0.5) {
    float tp = smoothstep(0.45, 0.65, N.y);
    float hood = step(uD.x, P.z) * step(P.z, uD.y) * tp, deck = step(uD.z, P.z) * step(P.z, uD.w) * tp;
    float low = side * (1.0 - smoothstep(uA.w + 0.06, uA.w + 0.09, P.y));
    m = max(max(hood, deck), low);
    vec2 cw = (low > 0.5 ? P.zy : P.xz) * 85.0;
    float w = mod(floor(cw.x) + floor(cw.y), 4.0) < 2.0 ? 1.0 : 0.0, g = w > 0.5 ? fract(cw.x) : fract(cw.y);
    vec3 cc = mix(vec3(0.035, 0.037, 0.042), vec3(0.11, 0.115, 0.13), 0.3 + 0.7 * sin(g * 3.14159)) * (0.8 + 0.25 * w);
    col = mix(col, cc, m); rough = mix(rough, 0.26, m); metal = mix(metal, 0.35, m);
  } else if (uPat > 0.5) {
    float shy = mix(uB.x, uB.y, u);
    float pl = side * (1.0 - smoothstep(0.007, 0.012, abs(P.y - shy)));
    float dF = length(vec2(P.z - uE.x, P.y - uE.z)), dR = length(vec2(P.z - uE.y, P.y - uE.z));
    float ar = side * ((1.0 - smoothstep(0.007, 0.012, abs(dF - uE.w))) + (1.0 - smoothstep(0.007, 0.012, abs(dR - uE.w)))) * step(uE.z - 0.02, P.y);
    m = clamp(pl + ar, 0.0, 1.0);
    col = mix(col, vec3(0.89, 0.76, 0.42), m); metal = mix(metal, 1.0, m); rough = mix(rough, 0.22, m);
  }
  diffuseColor.rgb = col; roughnessFactor = rough; metalnessFactor = metal;
  totalEmissiveRadiance += emi * (1.0 - m);
}
`;
  function obc(sh) {
    const U = this._vpU;
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = transformed; vLn = objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_DECL).replace('#include <emissivemap_fragment>', FRAG_BODY);
  }
  const KEYF = () => 'vpaint1';
  const v4 = (a, b, c, d) => ({ value: new THREE.Vector4(a, b, c, d) });
  function uniforms(skin, fx, pat) {
    const g = pgOf(skin);
    return { uFx: { value: fx ? FX[fx].n : 0 }, uPat: { value: pat ? PAT[pat].n : 0 }, uTime: TIME, uSpeed: { value: 0 },
      uA: v4(g.stX, g.nose, g.tail, g.sill), uB: v4(g.shF, g.shR, g.split, g.stW), uC: v4(g.sY, g.sT, g.sZ0, g.sZ1), uD: v4(g.hood[0], g.hood[1], g.deck[0], g.deck[1]), uE: v4(g.aF, g.aR, g.aY, g.aRr) };
  }
  // 재질 하나: hex(기본 색 · 고급 도색이면 멀리서 쓰는 대표 색) · fx · pat
  function make(skin, hex, fx, pat, o = {}) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ envMap: Models.env, vertexColors: true, color: hex, roughness: 0.3, metalness: 0.6, envMapIntensity: fx === 'chrome' ? 1.6 : 1.0 }, o));
    m._vpU = uniforms(skin, fx, pat); m.onBeforeCompile = obc; m.customProgramCacheKey = KEYF; m.userData.vpaint = true;
    return m;
  }
  const DEF = {}, PLAT = {};
  // 기본 색 재질 값: colors 항목의 셋째 { m: 금속감, r: 거칠기 } (실버 · 샴페인처럼 금속 색) — 없으면 make 기본
  //  v41.1: 스킨의 pm { m, r } = 그 스킨 기본 색들의 재질 값 (옛 스킨은 차체를 광택 · 도장 재질로 지었음 — 도색 전과 같은 느낌)
  const cOpt = (skin, i) => { const C = colorsOf(skin), e = (C && C[i] && C[i][2]) || (skin && VSKINS[skin] && VSKINS[skin].pm); return e ? { metalness: e.m, roughness: e.r } : {}; };
  function def(skin) { const k = skin || '-'; return DEF[k] || (DEF[k] = make(skin, factory(skin), null, null, cOpt(skin, 0))); }
  function plat(skin) { const k = skin || '-'; if (PLAT[k]) return PLAT[k]; const c = new THREE.Color(0xfff1dc).multiply(new THREE.Color(factory(skin))); return (PLAT[k] = make(skin, c.getHex(), null, null, { roughness: 0.28, metalness: 0.82 })); }

  // ---------- 고른 도색 { c: 기본 색 번호, fx: 고급 도색 id, p: 무늬 id } ----------
  //  norm: 이 스킨에서 쓸 수 있는 값만 (네트워크로 받은 것도 이걸로 거름) · 아무것도 고르지 않았으면 null
  function norm(skin, ch) {
    const C = colorsOf(skin); if (!C || !ch) return null;
    const a = Array.isArray(ch) ? { c: ch[0], fx: ch[1], p: ch[2] } : ch;
    const c = Number.isInteger(a.c) && a.c >= 0 && a.c < C.length ? a.c : 0, fx = hasId(FX, a.fx) ? a.fx : null, p = hasId(PAT, a.p) ? a.p : null;
    return c || fx || p ? { c, fx, p } : null;
  }
  const keyOf = (ch) => (ch ? `${ch.c}|${ch.fx || ''}|${ch.p || ''}` : '');
  const pack = (ch) => (ch ? [ch.c, ch.fx || 0, ch.p || 0] : null);   // 외형 묶음(myLook().vp)으로 보낼 때

  // ---------- 인스턴스 ----------
  function init(P) {
    P.paintMeshes = P.meshes.filter((m) => m.userData.vpaint);
    if (P.plat && P.paintMeshes.length) { const pm = plat(P.skin); for (const m of P.paintMeshes) m.material = pm; }
  }
  // 차 한 대에 도색 입히기 (같은 값이면 그대로) — 기본 색으로 돌아가면 스킨 공유 재질
  function set(P, ch) {
    if (!P || !P.paintMeshes || !P.paintMeshes.length) return;
    const n = norm(P.skin, ch), key = keyOf(n);
    if ((P.vpKey || '') === key) return; P.vpKey = key;
    let m;
    if (!n) m = P.plat ? plat(P.skin) : def(P.skin);
    else { const C = colorsOf(P.skin); m = make(P.skin, n.fx ? FX[n.fx].col : C[n.c][1], n.fx, n.p, n.fx ? {} : cOpt(P.skin, n.c)); }
    const W = VehModels.mats().wreck, old = P.vpMat;
    for (const x of P.paintMeshes) { if ((x.userData.m0 || x.material) === W || x.userData.off) continue; if (x.userData.m0) { x.userData.m0 = m; x.material = VehModels.capOf(m); } else x.material = m; }   // 멀리서 안개 상한 중이면 새 재질의 짝으로 (멀리서는 대표 색)
    P.vpMat = n ? m : null;
    if (old && old !== m) later(P, old);
  }
  // 옛 재질은 새 재질이 한 번 그려진 뒤에 버림 — 먼저 버리면 함께 쓰는 셰이더 프로그램이 지워져 다음 프레임에 다시 컴파일(창고에서 색을 누를 때 끊김)
  function later(P, old) {
    const x = P.paintMeshes.find((y) => !y.userData.off) || P.paintMeshes[0], prev = x.onAfterRender;
    x.onAfterRender = function () { x.onAfterRender = prev; old.dispose(); return prev.apply(this, arguments); };
  }
  // 엠버: 속도 비율(0~1) — 08_vehicle_eps.js 가 매 프레임
  function speed(P, r) { const m = P && P.vpMat; if (m && m._vpU.uFx.value === 5) m._vpU.uSpeed.value += (clamp(r, 0, 1) - m._vpU.uSpeed.value) * 0.1; }
  function tick(t) { TIME.value = t % 3600; }
  // 견본 CSS (창고 칩): 기본 색 · 고급 도색
  const swatch = (hex) => '#' + (hex >>> 0).toString(16).padStart(6, '0');
  const fxCss = (id) => { const s = FX[id].sw; return `linear-gradient(135deg, ${s.map((c, i) => `${c} ${Math.round(i / (s.length - 1) * 100)}%`).join(', ')})`; };
  return { FX, PAT, FX_IDS, PAT_IDS, has, colorsOf, factory, def, plat, init, set, norm, pack, keyOf, speed, tick, swatch, fxCss, pgOf };
})();
