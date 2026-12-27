// ============================================================
// 05_models_vpaint.js — v41 차량 도색 (창고 › 차량 › 도색): 기본 색 · 고급 도색(효과) · 무늬
//  · 도색을 고를 수 있는 스킨(VSKINS[id].colors 가 있는 것)은 차체를 'body' 묶음으로 짓는다 (정점 색 흰색 = 고른 색 그대로 · 회색 = 그늘진 홈)
//  · 재질은 셰이더 하나(값만 다름 — 프로그램 하나라 처음 보는 도색도 멈칫하지 않음): 스킨마다 기본 재질 하나를 공유, 고른 도색이 있는 차만 따로 (set)
//  · 무늬·효과는 조각의 물체 좌표(차체 기준 x 오른쪽 · y 위 · z 앞)와 법선으로 그린다 — 자리 값은 스킨마다(VSKINS[id].pg · 없으면 차종 기본값)
//  · 고급 도색: 카멜레온(보는 각도 · 보라 → 청록 → 금) · 리퀴드 크롬(거울) · 스타더스트(움직이면 반짝임) · 오로라(빛 띠가 천천히 흐름)
//              엠버(속도만큼 불씨가 밝아짐) · 프로스트 펄(가장자리 얼음빛 광택과 반짝임) — 창고에서 골드 탄피로만 삼 (상자에서 나오지 않음)
//  · v42.8 여덟 가지 더: 24K 골드 · 캔디 루비 · 벚꽃 펄 · 딥 오션 · 썬더볼트 · 톡식 · 홀로그램 · 팬텀 — 그리고 고급 도색마다 달릴 때 차 둘레에 저마다의 효과 (08_vehicle_paintfx.js PaintFx · 설명 run)
//  · 무늬(무료): 레이싱 스트라이프 · 사이드 스트라이크 · 투톤 · 페이드 · 카본 · 핀스트라이프 — 기본 색에도 고급 도색에도 얹힘
//    v42.92: 차마다 차체를 재서 그린 도안을 읽음 (05_models_vpaint_art.js VehArt — 잉크 색은 차 색에 맞춰 고름)
//  · 업그레이드 L5 앱솔루트 플래티넘(parts.plat): 기본 색일 때만 플래티넘 (다른 색 · 고급 도색을 고르면 그것)
//  · 낮은 그래픽(QUALITY low)이 아니어도 움직이는 효과는 시간 하나(uTime)로만 — 차마다 따로 계산하는 것 없음 (속도 uSpeed 만 차마다)
// ============================================================
const VehPaint = (() => {
  // ---------- 고급 도색 · 무늬 목록 (창고 UI · 가격 · 셰이더 번호 n) ----------
  //  col: 멀리서(안개 상한 재질) · 썸네일에 쓰는 대표 색 · sw: 창고 견본 그라데이션
  const FX = {
    cham: { n: 1, name: '카멜레온', price: 18000, col: 0x6a2fc4, live: '보는 각도를 따라 바뀜', run: '보라 · 청록 · 금빛으로 물결치는 빛 리본', desc: '보는 각도에 따라 보라 · 청록 · 금빛으로 바뀌는 컬러 시프트 펄', sw: ['#3a1a8f', '#7b2fd8', '#1fa9c4', '#3fd6a0', '#e2c25a'] },
    chrome: { n: 2, name: '리퀴드 크롬', price: 12000, col: 0xdfe6ee, live: '주변이 그대로 비침', run: '차체를 타고 흐르는 은빛 바람결과 흩어지는 수은 방울', desc: '하늘과 지평선, 땅이 그대로 비치는 거울 같은 크롬', sw: ['#f6fbff', '#bcd6ee', '#eaf4ff', '#262a30', '#a9b6c4'] },
    star: { n: 3, name: '스타더스트', price: 12000, col: 0x121848, live: '움직이면 반짝임', run: '차를 감싸고 반짝이는 별과 푸른 혜성 꼬리', desc: '촘촘한 반짝이가 박힌 미드나잇 블루 — 차가 움직이면 반짝임이 일렁임', sw: ['#26306a', '#0d1238', '#05071a', '#9fc4ff', '#ffffff'] },
    aur: { n: 4, name: '오로라', price: 20000, col: 0x0f3440, live: '빛 띠가 천천히 흐름', run: '양옆으로 일렁이며 길게 늘어지는 오로라 커튼', desc: '깊은 청록 위로 초록 · 보랏빛 띠가 천천히 흘러감', sw: ['#123a48', '#3dffb0', '#8a5cff', '#2fd6ff', '#050f18'] },
    ember: { n: 5, name: '엠버', price: 15000, col: 0x3a080a, live: '달릴수록 밝아짐', run: '솟구치는 불씨와 달궈진 바퀴 자국', desc: '그을린 검붉은 바탕에 주황 불씨 — 빨리 달릴수록 불씨가 밝아짐', sw: ['#5a1012', '#2a0608', '#ff8a1f', '#ffd36a', '#140305'] },
    frost: { n: 6, name: '프로스트 펄', price: 8000, col: 0xdcecf7, live: '가장자리가 반짝임', run: '휘날리는 눈송이와 바퀴 밑 서리 길 · 찬 안개', desc: '새틴 펄 화이트에 얼음빛 푸른 광택과 가장자리 서리 반짝임', sw: ['#ffffff', '#dcecf7', '#7fc4ff', '#f4f2ff', '#cfe6f5'] },
    sakura: { n: 9, name: '벚꽃 펄', price: 10000, col: 0xf2b4ca, live: '꽃잎 무늬가 은은함', run: '꽃잎이 차를 감싸고 소용돌이치며 흩날림', desc: '분홍 진줏빛 바탕에 꼬리로 갈수록 짙어지는 벚꽃잎 무늬', sw: ['#fff0f5', '#f7bfd3', '#ffffff', '#ee8fb2', '#fbd9e5'] },
    ruby: { n: 8, name: '캔디 루비', price: 10000, col: 0x8e0b1c, live: '속까지 비치는 붉은빛', run: '붉은 보석 조각과 길게 남는 후미등 빛줄기', desc: '여러 겹의 투명한 붉은 도장 밑으로 금속 조각이 비치는 캔디 도색', sw: ['#ff5a6e', '#c00d28', '#4a0010', '#ff9aa6', '#7a0418'] },
    toxic: { n: 12, name: '톡식', price: 14000, col: 0x1c3510, live: '점액이 천천히 흘러내림', run: '부글부글 떠오르는 독 거품과 초록 안개', desc: '검은 바탕 위로 형광 연두 점액이 지붕에서 흘러내리는 도색', sw: ['#101a0c', '#8aff1a', '#1f3a10', '#c8ff5a', '#0a1206'] },
    ocean: { n: 10, name: '딥 오션', price: 16000, col: 0x07507a, live: '물결 빛이 일렁임', run: '바퀴 옆으로 갈라지는 물보라와 흰 물거품 길', desc: '깊은 바다색 위로 물속 햇살 그물이 일렁이는 도색', sw: ['#04304f', '#0b7fb0', '#5fe6ff', '#065070', '#02182c'] },
    phantom: { n: 14, name: '팬텀', price: 18000, col: 0x0d0b14, live: '가장자리만 보랏빛', run: '차를 휘감고 흐르는 검보랏빛 그림자 연기', desc: '빛을 삼키는 무광 검정 — 가장자리에서만 보랏빛 기운이 새어 나옴', sw: ['#08070c', '#15101f', '#7a3fe0', '#0c0a12', '#1e1433'] },
    volt: { n: 11, name: '썬더볼트', price: 24000, col: 0x161c44, live: '번개가 차체를 달림', run: '차체를 휘감아 튀는 번개와 푸른 불꽃', desc: '짙은 남색 차체 위로 번개 줄기가 번쩍이며 달리는 도색', sw: ['#0c1030', '#5a7bff', '#ffffff', '#2a1c70', '#0a0c22'] },
    holo: { n: 13, name: '홀로그램', price: 28000, col: 0xcdd3e6, live: '보는 각도마다 무지개', run: '양옆으로 뻗는 여섯 빛깔 무지개 줄기와 프리즘 조각', desc: '은빛 바탕에 보는 각도와 자리에 따라 무지개가 번지는 홀로그램 필름', sw: ['#ff8ae0', '#a58bff', '#6fe0ff', '#8affd0', '#fff39a'] },
    gold: { n: 7, name: '24K 골드', price: 36000, col: 0xd29a34, live: '순금 거울', run: '금가루와 금빛 비단 띠가 뒤따름', desc: '차 전체를 순금으로 두른 거울 광택 — 가장 비싼 도색', sw: ['#fff3c4', '#e6b13c', '#8a5a12', '#ffd970', '#b67a1e'] },
  };
  const PAT = {
    stripes: { n: 1, name: '레이싱 스트라이프', desc: '보닛 폭을 따라 좁아지며 코에서 꼬리까지 가는 두 줄과 가는 테두리 줄, 문턱에는 LAST DROP 띠' },
    strike: { n: 2, name: '사이드 스트라이크', desc: '어깨선을 타고 넓어지다 뒤 휠을 감싸고 꼬리로 빠지는 칼날 — 비스듬한 칼집과 보닛 창날' },
    two: { n: 3, name: '투톤', desc: '어깨선을 경계로 나뉜 두 색과 두 겹 코치라인 — 슈퍼카는 문 뒤로 감아 내려가고, 픽업은 옆면 띠' },
    fade: { n: 4, name: '페이드', desc: '꼬리에서 앞으로 흩어지는 육각 조각' },
    carbon: { n: 5, name: '카본', desc: '보닛 판 · 지붕 · 뒤 덮개 · 휠 아치 · 문 아래 쐐기를 카본 직조로 — 가는 테두리 줄' },
    pin: { n: 6, name: '핀스트라이프', desc: '어깨를 따라 가는 두 줄과 문의 창날, 휠 아치 테, 보닛 · 뒤 덮개의 붓 장식' },
  };
  const FX_IDS = Object.keys(FX), PAT_IDS = Object.keys(PAT);
  // ---------- 차체 자리 (차체 기준 m) — 고급 도색 · 주행 효과가 쓰고, 무늬는 차체를 잴 수 없을 때(유리 · 바퀴 없음)만 ----------
  //  nose/tail 코·꼬리 z · sill 문턱 위 y · split 투톤 경계 y · hood [z0, z1] 보닛 · deck [z0, z1] 뒤 덮개 · aF/aR 바퀴 아치 z · aY 아치 가운데 y · aRr 아치 반지름
  const PG = {
    uaz: { nose: 2.45, tail: -2.5, sill: 0.46, split: 1.24, hood: [0.95, 2.45], deck: [-2.5, -2.05], aF: 1.4, aR: -1.36, aY: 0.44, aRr: 0.56 },
    sedan: { nose: 2.5, tail: -2.45, sill: 0.3, split: 0.66, hood: [1.05, 2.45], deck: [-2.45, -1.6], aF: 1.33, aR: -1.33, aY: 0.33, aRr: 0.42 },
    buggy: { nose: 2.05, tail: -2.0, sill: 0.44, split: 0.62, hood: [0.95, 2.0], deck: [-0.98, -0.58], aF: 1.33, aR: -1.33, aY: 0.38, aRr: 0.56 },   // v43 버기 스킨 (05_models_vskin_buggy.js)
  };
  const pgOf = (skin) => { const V = skin && VSKINS[skin]; return Object.assign({}, PG[V && PG[V.veh] ? V.veh : 'sedan'], V && V.pg); };
  const colorsOf = (skin) => { const V = skin && VSKINS[skin]; return V && V.colors ? V.colors : null; };
  const factory = (skin) => { const C = colorsOf(skin), V = skin && VSKINS[skin]; return C ? C[0][1] : V && V.paint !== undefined ? V.paint : 0xc0c4c8; };
  const has = (skin) => !!colorsOf(skin);

  // ---------- 셰이더 ----------
  const TIME = { value: 0 };
  //  무늬: 차마다 그린 도안 한 장(05_models_vpaint_art.js VehArt) — 꼭짓점에서 그 z 의 어깨선(uPf)을 찾아 넘기고, 조각은 어깨에서 잰 거리 d 와 |x| 로 도안을 읽는다
  const VERT_DECL = '#include <common>\nuniform vec4 uM;\nuniform vec2 uPf[33];\nvarying vec2 vPs;\nvarying vec3 vLp;\nvarying vec3 vLn;\n';
  const FRAG_DECL = `#include <common>
uniform float uFx, uPat, uTime, uSpeed, uTy, uWv;
uniform vec4 uA, uB, uM, uBx;
uniform vec3 uI0, uI1, uI2, uIr, uIm;
uniform sampler2D uMap;
varying vec2 vPs;
varying vec3 vLp;
varying vec3 vLn;
float vph(vec3 p) { p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vpb(float a, float b, float w, float x) { return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }
float vpn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(vph(i), vph(i + vec3(1, 0, 0)), f.x), mix(vph(i + vec3(0, 1, 0)), vph(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(vph(i + vec3(0, 0, 1)), vph(i + vec3(1, 0, 1)), f.x), mix(vph(i + vec3(0, 1, 1)), vph(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
vec3 vpk(sampler2D t, vec2 v) { vec2 e = v * 1024.0, x = dFdx(e), y = dFdy(e); float k = clamp(1.0 / max(0.02, sqrt(max(dot(x, x), dot(y, y)))), 1.0, 7.0); return clamp((texture2D(t, v).rgb - 0.5) * k + 0.5, 0.0, 1.0); }
`;
  // uA = (-, nose, tail, sill) · uB = (글자 상자 기울기, -, split, -) — 고급 도색이 씀 · uM = (도안 앞 끝 z, 1/길이, 코 z, 칸/길이) · uBx = 글자 상자(z, 반폭, y, 반높이) · uTy = 윗면 도안을 쓰는 법선 문턱
  // uI0~2 잉크 색(주 · 포인트 · 셋째) · uIr · uIm 잉크마다 거칠기 · 금속감 · uWv = 주 잉크를 카본 직조로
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
  } else if (uFx > 6.5 && uFx < 7.5) {
    col = mix(vec3(0.62, 0.34, 0.08), vec3(1.0, 0.74, 0.3), up) * vc; rough = 0.11; metal = 1.0;
    float h = vph(floor(P * 140.0));
    emi += vec3(1.0, 0.82, 0.42) * pow(max(0.0, sin(uTime * 1.6 + h * 40.0 + (vd.x + vd.y) * 8.0)), 10.0) * 0.9 * step(0.988, h);
  } else if (uFx > 7.5 && uFx < 8.5) {
    col = mix(vec3(0.8, 0.02, 0.06), vec3(0.13, 0.0, 0.015), pow(fr, 0.75)) * vc; rough = 0.14; metal = 0.82;
    float h = vph(floor(P * 190.0)); col += vec3(0.55, 0.06, 0.08) * step(0.93, h) * (1.0 - fr);
    emi += vec3(1.0, 0.25, 0.32) * pow(max(0.0, sin(uTime * 1.9 + h * 50.0 + (vd.x - vd.y) * 9.0)), 8.0) * 0.9 * step(0.986, h);
  } else if (uFx > 8.5 && uFx < 9.5) {
    col = mix(vec3(0.86, 0.5, 0.62), vec3(1.0, 0.8, 0.87), up) * vc; rough = 0.3; metal = 0.4;
    col = mix(col, vec3(1.0, 0.93, 0.97), pow(fr, 1.6) * 0.7);
    vec2 g = (side > 0.5 ? P.zy : P.xz) * 4.6, id = floor(g), q = fract(g) - 0.5; float s = side > 0.5 ? 3.0 : 0.0, h = vph(vec3(id, s)), an = h * 6.2831 + uTime * 0.12;
    q -= (vec2(vph(vec3(id, s + 5.0)), vph(vec3(id, s + 9.0))) - 0.5) * 0.36; q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q * (2.6 + 1.8 * h);
    float pw = 0.4 * (1.0 + q.y * 0.9), pe = length(vec2(q.x / max(0.05, pw), q.y / 0.62)), nt = 0.36 + abs(q.x) * 1.6;
    float pt = (1.0 - smoothstep(0.86, 1.0, pe)) * (1.0 - smoothstep(nt - 0.03, nt + 0.03, q.y)) * step(1.0 - 0.12 - u * 0.8, vph(vec3(id, s + 13.0)));
    col = mix(col, mix(vec3(0.8, 0.1, 0.3), vec3(0.98, 0.42, 0.6), clamp(q.y + 0.6, 0.0, 1.0)) * vc, pt);
  } else if (uFx > 9.5 && uFx < 10.5) {
    col = mix(vec3(0.004, 0.05, 0.13), vec3(0.02, 0.32, 0.46), smoothstep(uA.w, uB.z + 0.5, P.y) * 0.6 + up * 0.4) * vc; rough = 0.16; metal = 0.6;
    vec2 q = (side > 0.5 ? P.zy : P.xz) * 3.2; float t = uTime * 0.55, c = 0.0;
    for (int i = 0; i < 3; i++) { q += 0.55 * vec2(sin(q.y * 1.7 + t + float(i) * 2.1), cos(q.x * 1.5 - t * 0.8 + float(i) * 1.3)); c += 1.0 / (0.16 + abs(sin(q.x * 1.3) + cos(q.y * 1.2)) * 2.6); }
    emi += vec3(0.16, 0.78, 1.0) * pow(clamp(c / 12.0, 0.0, 1.0), 2.2) * (0.55 + 0.5 * uSpeed);
  } else if (uFx > 10.5 && uFx < 11.5) {
    col = mix(vec3(0.012, 0.014, 0.05), vec3(0.06, 0.08, 0.24), up) * vc; rough = 0.24; metal = 0.7;
    float st = floor(uTime * 7.0), k = vph(vec3(st, 1.0, 2.0)); vec3 q = P * 2.1 + vec3(0.0, 0.0, uTime * 0.8 + k * 9.0);
    float n1 = abs(vpn(q + vpn(q * 3.1) * 0.7) - 0.5), n2 = abs(vpn(q * 1.9 + 7.0 + vpn(q * 5.0) * 0.5) - 0.5);
    float b1 = 1.0 - smoothstep(0.0, 0.035, n1), b2 = 1.0 - smoothstep(0.0, 0.022, n2);
    emi += (vec3(0.3, 0.42, 1.0) * b1 + vec3(0.62, 0.4, 1.0) * b2 * 0.7 + vec3(1.0) * pow(b1, 5.0) * 0.8) * (0.35 + 0.9 * step(0.55, k)) * (0.45 + 1.1 * uSpeed);
  } else if (uFx > 11.5 && uFx < 12.5) {
    col = mix(vec3(0.012, 0.02, 0.01), vec3(0.05, 0.08, 0.035), up) * vc; rough = 0.34; metal = 0.5;
    float zz = side > 0.5 ? P.z : P.x * 2.0 + 31.0, cel = floor(zz * 5.5), cf = fract(zz * 5.5) - 0.5, h = vph(vec3(cel, 3.0, 1.0));
    float ln = uB.z + 0.1 - (0.12 + 0.55 * h * h) * (0.75 + 0.25 * sin(uTime * 0.5 + h * 20.0)), wd = 0.42 - 0.18 * smoothstep(uB.z, ln, P.y);
    float base = smoothstep(uB.z + 0.02 + 0.05 * sin(zz * 6.0), uB.z + 0.05 + 0.05 * sin(zz * 6.0), P.y);
    float dr = side * step(ln, P.y) * (1.0 - smoothstep(wd - 0.08, wd, abs(cf))), tip = side * (1.0 - smoothstep(0.8, 1.0, length(vec2(cf / wd, (P.y - ln) * 9.0))));
    float sl = clamp(max(base, max(dr, tip)), 0.0, 1.0);
    vec3 gc = mix(vec3(0.25, 0.62, 0.02), vec3(0.62, 1.0, 0.12), clamp(up * 0.7 + 0.3 * sin(zz * 3.0 + P.y * 8.0 - uTime * 0.7), 0.0, 1.0));
    col = mix(col, gc * vc, sl); rough = mix(rough, 0.12, sl); metal = mix(metal, 0.1, sl);
    emi += gc * sl * (0.22 + 0.3 * uSpeed) + vec3(0.3, 0.9, 0.05) * pow(fr, 3.0) * 0.25;
  } else if (uFx > 12.5 && uFx < 13.5) {
    float hh = fr * 1.9 + P.z * 0.32 + P.y * 0.55 + 0.12 * sin(P.x * 3.0 + uTime * 0.4) + uTime * 0.03;
    vec3 rb = 0.5 + 0.5 * cos(6.2831 * (hh + vec3(0.0, 0.33, 0.67)));
    col = mix(vec3(0.86, 0.88, 0.95), rb, 0.66) * mix(0.72, 1.0, up) * vc; rough = 0.17; metal = 0.86;
    vec2 g = fract((side > 0.5 ? P.zy : P.xz) * 9.0) - 0.5; emi += rb * (1.0 - smoothstep(0.0, 0.05, abs(abs(g.x) + abs(g.y) - 0.42))) * 0.16 + rb * pow(fr, 2.0) * 0.22;
  } else if (uFx > 13.5) {
    col = vec3(0.012, 0.011, 0.017) * vc; rough = 0.78; metal = 0.08;
    float n = vpn(P * vec3(2.2, 3.4, 1.7) + vec3(0.0, -uTime * 0.25, uTime * 0.5));
    emi += vec3(0.42, 0.16, 0.95) * (pow(fr, 5.0) * (0.55 + 0.5 * uSpeed) + smoothstep(0.64, 0.88, n) * (0.02 + 0.07 * uSpeed));
  } else {
    col = mix(vec3(0.66, 0.76, 0.88), vec3(0.9, 0.94, 0.99), up) * vc;
    col = mix(col, mix(vec3(0.42, 0.7, 1.0), vec3(0.78, 0.66, 1.0), 0.5 + 0.5 * sin(P.z * 2.1 + P.y * 3.0)), pow(fr, 1.5) * 0.8); rough = 0.4; metal = 0.42;
    emi += vec3(0.2, 0.42, 0.7) * pow(fr, 3.0) * 0.35;
    float h = vph(floor(P * 120.0)), tw = pow(max(0.0, sin(uTime * 1.8 + h * 30.0 + (vd.x - vd.y) * 7.0)), 8.0);
    emi += vec3(0.75, 0.9, 1.0) * tw * (0.4 + 1.2 * fr) * step(0.985, h);
  }
  float m = 0.0;
  if (uPat > 0.5) {
    float ax = abs(P.x), hy = P.y - vPs.y, dd = hy + (vPs.x - ax) * max(smoothstep(-0.12, -0.01, hy), smoothstep(0.3, 0.55, N.y) * smoothstep(-0.45, -0.3, hy)), sg = P.x < 0.0 ? -1.0 : 1.0;
    vec2 a = vec2((uM.x - P.z) * uM.y, clamp((1.35 - dd) / 4.4, 0.001, 0.499)), b = vec2(a.x, clamp(0.5 + ax * 0.284091, 0.5, 0.812)), q = vec2(sg * (uBx.x - P.z) / uBx.y, (P.y - uBx.z - uB.x * (P.z - uBx.x)) / uBx.w), t = vec2(0.5 + 0.5 * q.x, 0.90625 - 0.09375 * q.y);
    vec3 s = vpk(uMap, a), h = vpk(uMap, b) * smoothstep(uTy - 0.1, uTy + 0.1, N.y);
    s = s * (1.0 - max(h.r, max(h.g, h.b))) + h;
    h = vpk(uMap, clamp(t, vec2(0.0), vec2(1.0))) * step(abs(q.x), 1.0) * step(abs(q.y), 1.0) * side;
    s = s * (1.0 - max(h.r, max(h.g, h.b))) + vec3(h.r, h.g, 0.0);
    m = clamp(s.r + s.g + s.b, 0.0, 1.0); s /= max(m, 0.001);
    vec3 ink = uI0 * s.r + uI1 * s.g + uI2 * s.b; float ir = dot(uIr, s), im = dot(uIm, s);
    if (uWv > 0.5) {
      vec2 cw = (side > 0.5 ? P.zy : P.xz) * 64.0, fw = fwidth(cw), ci = floor(cw), cf = fract(cw);
      float tw = step(mod(ci.x - ci.y, 4.0), 1.5), g = sin((tw > 0.5 ? cf.x : cf.y) * 3.14159), k = 1.0 - smoothstep(0.3, 0.75, max(fw.x, fw.y));
      ink = mix(ink, ink * mix(0.62, (0.35 + 0.65 * g) * (tw > 0.5 ? 1.35 : 0.6), k), s.r); ir += 0.14 * (1.0 - tw) * k * s.r;
    }
    col = mix(col, ink * vc, m); rough = mix(rough, ir, m); metal = mix(metal, im, m);
  }
  diffuseColor.rgb = col; roughnessFactor = rough; metalnessFactor = metal;
  totalEmissiveRadiance += emi * (1.0 - m);
}
`;
  function obc(sh) {
    const U = this._vpU;
    for (const k in U) sh.uniforms[k] = U[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_DECL).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = transformed; vLn = objectNormal; { float pt = clamp((uM.z - transformed.z) * uM.w, 0.0, 31.999); int pi = int(pt); vPs = mix(uPf[pi], uPf[pi + 1], pt - float(pi)); }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_DECL).replace('#include <emissivemap_fragment>', FRAG_BODY);
  }
  const KEYF = () => 'vpaint3';
  const v4 = (a, b, c, d) => ({ value: new THREE.Vector4(a, b, c, d) });
  const PF0 = Array.from({ length: 33 }, () => new THREE.Vector2()), c3 = (h) => ({ value: new THREE.Color(h) });
  // art: { F: 잰 차체, S: 도안, I: 잉크 } (무늬가 없으면 null)
  function uniforms(skin, fx, art) {
    const g = pgOf(skin), F = art && art.F, S = art && art.S, I = art && art.I, L = F ? F.z1 - F.z0 : 1, bx = (S && S.box) || [0, 1, 9, 0.001];
    return { uFx: { value: fx ? FX[fx].n : 0 }, uPat: { value: art ? 1 : 0 }, uTime: TIME, uSpeed: { value: 0 },
      uA: v4(0, g.nose, g.tail, g.sill), uB: v4(S && S.box ? S.box[4] : 0, 0, g.split, 0), uPf: { value: F ? F.pf : PF0 }, uM: F ? v4(F.z1 + VehArt.MG, 1 / (L + 2 * VehArt.MG), F.z1, VehArt.NS / L) : v4(0, 1, 0, 0), uBx: v4(bx[0], bx[1], bx[2], bx[3]), uTy: { value: S ? S.ty : 0 }, uWv: { value: art && art.pat === 'carbon' ? 1 : 0 },
      uMap: { value: S ? S.t : null }, uI0: c3(I ? I.a[0] : 0), uI1: c3(I ? I.a[1] : 0), uI2: c3(I ? I.a[2] : 0), uIr: { value: new THREE.Vector3(...(I ? I.r : [0, 0, 0])) }, uIm: { value: new THREE.Vector3(...(I ? I.m : [0, 0, 0])) } };
  }
  // 재질 하나: hex(기본 색 · 고급 도색이면 멀리서 쓰는 대표 색) · fx · pat
  function make(skin, hex, fx, art, o = {}) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ envMap: Models.env, vertexColors: true, color: hex, roughness: 0.3, metalness: 0.6, envMapIntensity: fx === 'chrome' ? 1.6 : fx === 'gold' ? 1.45 : fx === 'phantom' ? 0.25 : 1.0 }, o));
    m._vpU = uniforms(skin, fx, art); m.onBeforeCompile = obc; m.extensions = { derivatives: true }; m.customProgramCacheKey = KEYF; m.userData.vpaint = true;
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
  // 무늬 도안: 이 차의 모양을 재서(스킨마다 한 번) 그린 것 + 차 색에 맞춘 잉크
  function artOf(P, pat, hex) { try { const F = VehArt.fit(P); return F ? { F, S: VehArt.sheet(F, P.skin, pat), I: VehArt.inks(pat, hex, P.skin), pat } : null; } catch (e) { console.warn(e); return null; } }
  // 차 한 대에 도색 입히기 (같은 값이면 그대로) — 기본 색으로 돌아가면 스킨 공유 재질
  function set(P, ch) {
    if (!P || !P.paintMeshes || !P.paintMeshes.length) return;
    const n = norm(P.skin, ch), key = keyOf(n);
    if ((P.vpKey || '') === key) return; P.vpKey = key;
    let m;
    if (!n) m = P.plat ? plat(P.skin) : def(P.skin);
    else { const C = colorsOf(P.skin), hex = n.fx ? FX[n.fx].col : C[n.c][1]; let p = n.p;
      if (p && G.state !== 'lobby' && !VehArt.ready(P, p)) { VehArt.want(P, p, () => { if (P.vpKey === key && VehArt.ready(P, p)) { P.vpKey = null; set(P, ch); } }); n.p = null; }   // 경기 중 처음 보는 무늬: 색부터 입히고 도안이 다 되면 무늬까지
      m = make(P.skin, hex, n.fx, n.p ? artOf(P, n.p, hex) : null, n.fx ? {} : cOpt(P.skin, n.c)); }
    const W = VehModels.mats().wreck, old = P.vpMat;
    for (const x of P.paintMeshes) { if ((x.userData.m0 || x.material) === W || x.userData.off) continue; if (x.userData.m0) { x.userData.m0 = m; x.material = VehModels.capOf(m); } else x.material = m; }   // 멀리서 안개 상한 중이면 새 재질의 짝으로 (멀리서는 대표 색)
    P.vpMat = n ? m : null; P.vpFx = n ? n.fx : null;   // vpFx: 달릴 때 차 둘레 효과 (08_vehicle_paintfx.js)
    if (old && old !== m) later(P, old);
  }
  // 옛 재질은 새 재질이 한 번 그려진 뒤에 버림 — 먼저 버리면 함께 쓰는 셰이더 프로그램이 지워져 다음 프레임에 다시 컴파일(창고에서 색을 누를 때 끊김)
  function later(P, old) {
    const x = P.paintMeshes.find((y) => !y.userData.off) || P.paintMeshes[0], prev = x.onAfterRender;
    x.onAfterRender = function () { x.onAfterRender = prev; old.dispose(); return prev.apply(this, arguments); };
  }
  // 속도 비율(0~1) — 엠버 불씨 · 번개 · 물결 빛이 빠를수록 밝아짐 (08_vehicle.js · 08_vehicle_eps.js 가 매 프레임)
  function speed(P, r) { const m = P && P.vpMat; if (m && P.vpFx) m._vpU.uSpeed.value += (clamp(r, 0, 1) - m._vpU.uSpeed.value) * 0.1; }
  function tick(t) { TIME.value = t % 3600; VehArt.pump(); }
  // 견본 CSS (창고 칩): 기본 색 · 고급 도색
  const swatch = (hex) => '#' + (hex >>> 0).toString(16).padStart(6, '0');
  const fxCss = (id) => { const s = FX[id].sw; return `linear-gradient(135deg, ${s.map((c, i) => `${c} ${Math.round(i / (s.length - 1) * 100)}%`).join(', ')})`; };
  return { FX, PAT, FX_IDS, PAT_IDS, has, colorsOf, factory, def, plat, init, set, norm, pack, keyOf, speed, tick, swatch, fxCss, pgOf };
})();
