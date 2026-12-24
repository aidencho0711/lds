// ============================================================
// tools/car_bake.js — 내려받은 차 모델(glTF · CC BY)을 게임용 작은 이진 파일로 굽기 → assets/cars/<id>.bin
//  사용: node tools/car_bake.js <차 id> <scene.gltf> [모듈 폴더]
//   필요 모듈(저장소 · 배포에는 넣지 않음): @gltf-transform/core@4 · meshoptimizer@0.22
//    → 아무 폴더에서 npm i @gltf-transform/core@4 meshoptimizer@0.22 하고 그 node_modules 를 [모듈 폴더]로
//  하는 일 (차마다 CARS[id] 설정):
//   · 원본 노드 변환을 펴서 게임 좌표로 — 축거를 세단 물리(2.66 m)에 맞춘 배율 · +z 앞 · +x 왼쪽(운전석) · 바닥 y 0 · 앞뒤 축 가운데가 원점
//   · 재질 → 게임 묶음(body 도색 차체 · gloss 카본 · 유광 검정 · matte 실내 · 그릴 · chrome · sglass 유리)과 정점 색 (텍스처는 평균 색)
//   · 원본이 양면 재질이라 삼각형마다 감기 방향을 원본 법선 쪽으로 맞춤 (게임 재질은 앞면만 그림)
//   · 지우는 것: 상표 로고 · 다른 모델에서 온 이름의 부품 (CARS[id].drop)
//   · 바퀴: 왼쪽 앞 · 뒤 바퀴 하나씩을 바퀴 가운데 기준으로 (오른쪽은 게임이 x 를 뒤집어 씀 — wheelFlip) · 타이어(wheel) · 휠(rim) 따로
//     원본에 없는 브레이크 디스크(휠 안 · 같이 돎)와 캘리퍼(차체 · 안 돎)는 여기서 코드로 만들어 넣음
//   · 등화(빛 연출 fx): 원본 삼각형 중 조건에 맞는 것을 골라 hl0(헤드램프) · tail(후미등)으로 (제동등은 게임이 tail 모양으로 만듦) · k 가 null 이면 버림(램프 렌즈 유리)
//   · 묶음마다 정점 용접 → meshoptimizer 단순화 → 꺾임 각 35° 로 법선 다시 계산 · 거리 단계(lo) 모양도 같이
//  형식 'LDV1': 'LDV1' · u32 머리글 길이 · JSON 머리글 · 4바이트 맞춤 덩어리
//   머리글 { id, src, q (위치 배율 m), g: { 이름: { v 정점 수, i 인덱스 수, p, n, c, x: [덩어리 위치, 바이트], x32 } }, wheels, wr, … }
//   위치 int16×3 · 법선 int8×3 · 색 uint8×3 · 인덱스 uint16 (정점이 65536 이상이면 uint32) — 덩어리마다 4바이트 맞춤
//   이름: body · gloss · matte · chrome · sglass (+ '.lo' 거리 단계) · wheelF · rimF · wheelR · rimR (+ '.lo') · fx.hl0 · fx.tail (제동등은 게임이 tail 모양을 같이 씀)
// ============================================================
const fs = require('fs'), path = require('path');
const [, , ID, SRC, MODS] = process.argv;
const need = (m) => require(MODS ? path.join(MODS, m) : m);
const { NodeIO } = need('@gltf-transform/core');
const { MeshoptSimplifier: MS } = need('meshoptimizer');
let sharp = null; try { sharp = need('sharp'); } catch (e) { /* 텍스처 평균 색을 못 구하면 재질 색만 */ }

// ---------- 차마다 설정 ----------
//  mats: 원본 재질 이름(앞머리 빼고) → [묶음, 정점 색] · 묶음 null = 버림
//  keep: 묶음마다 [정밀 삼각형 수, 거리 단계 삼각형 수 (0 = 멀리서 숨김)]
//  wheelL: 게임 왼쪽(+x) 바퀴 노드 { F 앞, R 뒤 } · wheelX: 나머지 바퀴 노드(버림 — 게임이 거울로 그림)
// v42.4 삼각형 수를 늘림 (휠 1150 → 3600 · 차체 9000 → 11000 · 유광 11000 → 14000 · 크롬 900 → 1600 · 타이어 640 → 800) — 휠 살 · 구멍이 뭉개지고 금이 가 보이던 것
//  차마다 다른 것만 KEEP({ … }) 로 덮어씀 · 거리 단계(뒤 수)는 그대로
const KEEP = (o) => Object.assign({ body: [11000, 1150], gloss: [14000, 1100], matte: [5200, 0], chrome: [1600, 0], sglass: [1400, 160], tyre: [800, 100], rim: [3600, 0], 'fx.tail': [1100, 160] }, o || {});
const CARS = {
  '765lt': {
    title: '3d model Supercar McLaren 765LT VR Ready', author: 'zizian', license: 'CC-BY-4.0',
    src: 'https://sketchfab.com/3d-models/3d-model-supercar-mclaren-765lt-vr-ready-70106c466d664a909b9920f292a64bbe',
    strip: /^M_00___McLaren_765LT___/, wb: 2.66, mirror: false,
    drop: { node: /Calip|Callip/, mat: /^(Logo|FrontColor|Plastico_Vermelho)$/ },
    wheelL: { F: 'Group9', R: 'Group4' }, wheelX: ['Group1', 'Group7'],
    mats: {
      Pintura: ['body', 0xffffff],
      Fibra_de_Caborno: ['gloss', 0x1f2022], Plastico_Preto: ['gloss', 0x0b0b0c], Black_Piano: ['gloss', 0x101011],
      Cromado: ['chrome', 0xc9cdd1], Vidros: ['sglass', 0x52606a],
      Interno: ['matte', 0x2b2a2a], Banco: ['matte', 0x3d3d3f], Banco1: ['matte', 0x3d3d3f], Banco2: ['matte', 0x3d3d3f],
      Interno1: ['matte', 0x373737], Interno2: ['matte', 0x1f1f1f], Interno3: ['matte', 0x2e2525], Interno4: ['matte', 0x282828], Interno5: ['matte', 0x282828],
      Interno6: ['matte', 0x292929], Interno7: ['matte', 0x2a2a2a], Interno8: ['matte', 0x7d7d7d], Interno9: ['matte', 0x242424],
      Grade_01: ['matte', 0x0e0e0e], Grade_02: ['matte', 0x5c5c5c], Grade_03: ['matte', 0x1b1b1b], Grade_04: ['matte', 0x101010],
      Metal_Preto: ['matte', 0x262626], Plastico_Cinza: ['matte', 0x1a1a1b],
      Metal: ['fx.hl0', 0xfff6e8],   // 헤드램프 속 (빛나는 부분)
      Pneu: ['tyre', 0x232222],
    },
    keep: KEEP({ body: [13000, 1150], gloss: [16000, 1100] }),
    // 후미등: 뒤 끝의 검은 칼날(그릴 띠 위 바깥쪽 · 뒤를 봄) — 게임 좌표 m
    fx: [
      { k: 'fx.tail', mat: 'Plastico_Preto', col: 0xff1e28, t: (c, n, B) => c[2] < B.z0 + 0.32 && c[1] > 0.74 && c[1] < 0.98 && Math.abs(c[0]) > 0.3 && n[2] < -0.25 },
      // 후미등 렌즈 속 피아노 블랙 칼날 (뒤 유리 렌즈 Vidros 뒤 · 뒤 끝에서 45 cm 안 · 가운데 배기 위는 빼고)
      // 후미등 렌즈(뒤 유리)는 버림 — 반투명 유리가 빛을 가려 제동등이 흐려짐
      { k: null, mat: 'Vidros', t: (c, n, B) => c[2] < B.z0 + 0.45 && c[1] > 0.72 && c[1] < 0.86 && Math.abs(c[0]) > 0.25 },
      { k: 'fx.tail', mat: 'Black_Piano', col: 0xff1e28, t: (c, n, B) => c[2] < B.z0 + 0.45 && c[1] > 0.72 && c[1] < 0.86 && Math.abs(c[0]) > 0.25 && n[2] < -0.2 },
    ],
    disc: { r0: 0.1, r1: 0.2, t: 0.028, col: 0x55585c }, caliper: { col: 0x17181a, acc: 0xd8d9db },
  },
  // ---- v41.7 ALIEEEN(옛 이름 Desiccated_Lemon)의 무료 모델 여섯 (CC BY 4.0) — 재질 이름이 깔끔해 rules(정규식)로 나눔 · 색을 비우면 원본 색(텍스처 평균)
  //  바퀴 노드가 모델마다 달라 wheelAuto(타이어 상자 가운데로 네 칸) · 캘리퍼는 원본 것을 차체(gloss)에 (안 돎) · 디스크는 휠과 같이 돎
  chiron: {
    title: 'Free Bugatti Chiron', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-bugatti-chiron-374890e62c5a44e9a739ca638b6e0a18',
    rot: -90, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Body$/, 'body', 0xffffff], [/^Darker_Parts$/, 'gloss', 0x0c1424], [/^Carbon$/, 'gloss'], [/^(Plastic|Vents-texture)$/, 'matte', 0x0b0b0c],
      [/^(Silver|Steel|Mirror|Tail-light_holder)$/, 'chrome', 0xc9cdd1], [/^exhaust$/, 'chrome', 0x8a8c90, { exh: 1 }],
      [/^(Interior|seats|Speedo|Buttons)/, 'matte'],
      [/^(Glass|Windshield)$/, 'sglass', 0x3a4450],
      [/^(Headlights|Headlight-1)$/, 'gloss', 0x2a2d31], [/^Headlights-(light|Lights)$/, 'fx.hl0', 0xfff6e8], [/^Headlight_glass$/, null],
      [/^(Tail-light-insides|Brake-lights|Tail-light-LIGHT)$/, 'fx.tail', 0xff1e28], [/^Tail-light-glass/, null], [/^Reverse-light/, 'matte', 0x302020],
      [/^Turning_lights/, 'gloss', 0x5a3410], [/^Logo$/, null],
      [/^Tire$/, 'tyre', 0x1e1e1f], [/^(Rims|Brake_rotor)$/, 'rim'], [/^Caliper$/, 'gloss'],
    ],
    keep: KEEP(),
  },
  p1gtr: {
    title: 'Free McLaren P1 GTR', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-mclaren-p1-gtr-d805bec04cf5407fa7c036c20c726d39',
    rot: 0, wb: 2.66, wheelAuto: true,
    rules: [
      [/^main_body$/, 'body', 0xffffff], [/^(Carbon|wing|back_body_metal|back_extra_[1-6]|bck_extra_4|back_extra_3_lights|back_extra_5_nitro|side_mirrors)$/, 'gloss'],
      [/^(Vents|exhaust_box)$/, 'matte'], [/^plastic$/, 'matte', 0x0d0d0e], [/^interior$/, 'matte', 0x34363a], [/^exhaust$/, 'chrome', 0x9a9ca0, { exh: 1 }],   // 창틀 · 실내는 텍스처 평균이 분홍 · 흰색이라 검정 · 짙은 회색으로
      [/^windshieldwindows$/, 'sglass', 0x3a4450], [/^side_mirrors_glass$/, 'chrome', 0xc9cdd1],
      [/^headlight_inside(_black|_strips|_glass)?$/, 'gloss'], [/^headlight_glass$/, null], [/^headlight_light$/, 'fx.hl0', 0xfff6e8],
      [/^tail_light_light\d+$/, 'fx.tail', 0xff1e28], [/^tail_light_glass$/, null], [/^tail_light_(black|inside)$/, 'gloss', 0x0b0b0c],
      [/^tires$/, 'tyre', 0x1e1e1f], [/^tire_logo$/, null], [/^rims$/, 'rim', 0x1c1d20], [/^(disk|disk_circles)$/, 'rim'], [/^brake$/, 'gloss'],
    ],
    keep: KEEP(),
  },
  sesto: {
    title: 'Free Lamborghini Sesto Elemento', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-lamborghini-sesto-elemento-d96a03102e744dccae648c381a734d1c',
    rot: 90, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Main_Body$/, 'body', 0xffffff], [/^Main_Body_red$/, 'gloss'], [/^backside-Engine/, 'gloss'], [/^(engine|vents|plasticbottomplates)$/, 'matte'],
      [/^exhaust$/, 'chrome', 0x8a8c90, { exh: 1 }], [/^(interior_black|interior_red)$/, 'matte'], [/^Windows$/, 'sglass', 0x3a4450],
      [/^Tail_Lights$/, 'fx.tail', 0xff1e28], [/^Tail_Lights_low$/, 'gloss', 0x0b0b0c], [/^HeadlightTaillights_glass$/, null], [/^Material\.002$/, 'gloss'],
      [/^Headlights$/, 'fx.hl0', 0xfff6e8], [/^Headlight_glass$/, null], [/^headlight_metal$/, 'chrome', 0xb8bcc0], [/^Material(\.00[3-7])?$/, 'gloss'], [/^Material\.008$/, 'chrome', 0xc9cdd1],
      [/^Material\.001$/, null], [/^Lamborghini_Logo$/, null],
      [/^TIres$/, 'tyre', 0x1e1e1f], [/^(rims|rims_red_thing|Disk)$/, 'rim'], [/^Rims_logo_black$/, null], [/^brake$/, 'gloss'],
    ],
    keep: KEEP({ gloss: [12200, 1100] }),
  },
  cc850: {
    title: 'Free Koenigsegg CC850', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-koenigsegg-cc850-a6a3561352084a0a9a32d57e4a75b478',
    rot: -90, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Body$/, 'body', 0xffffff], [/^Carbon$/, 'gloss'], [/^Interior_Color$/, 'gloss'], [/^(bottom|Vents)$/, 'matte'],
      [/^(Interior_Black_changeble|Interior_Black_not_changeble|Black_Plastics_Interior_and_others|Interior_light_[12])$/, 'matte'], [/^Logo_innterior$/, null],
      [/^Metal$/, 'chrome', 0xc9cdd1], [/^Mirrors$/, 'chrome', 0xc9cdd1], [/^Windows$/, 'sglass', 0x3a4450],
      [/^Headlight_image$/, 'gloss'], [/^Headlight_image_(light|strong_light)$/, 'fx.hl0', 0xfff6e8], [/^Material$/, null],
      [/^Backlight_1$/, null], [/^Material\.002$/, 'fx.tail', 0xff1e28], [/^Material\.003$/, 'gloss', 0x1a1a1c],
      [/^Exhaust$/, 'chrome', 0x8a8c90, { exh: 1 }], [/^Koenigsegg_Logo$/, null],
      [/^Tire\.00[12]$/, 'tyre', 0x1e1e1f], [/^(material|Disk)$/, 'rim'], [/^Disk_Holes$/, 'rim', 0x0a0a0a], [/^Brake$/, 'gloss'],
    ],
    // 문 바깥의 「CC850」 글자 (문 카본 조각 Object_66 · 74 에 붙은 것 — LDBOX 로 찾음) 는 지움
    fx: [{ k: null, mat: 'Carbon', node: /^Object_(66|74)$/, t: (c) => Math.abs(c[0]) > 0.78 && c[1] > 0.65 && c[1] < 0.92 && c[2] > 0.45 && c[2] < 0.75 }],
    keep: KEEP(),
  },
  gemera: {
    title: 'Free Koenigsegg Gemera', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-koenigsegg-gemera-8bae74bd359940508717afb5c1f212a3',
    rot: 180, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Main_Body$/, 'body', 0xffffff], [/^(Main_Body_Line|Carbon|Back)$/, 'gloss'], [/^(Black_Plastics_Interior_and_others|Yellow_Plastics_Interior_and_others|Vents)$/, 'matte'],
      [/^Material\.003$/, 'chrome', 0xc9cdd1], [/^Windows$/, 'sglass', 0x3a4450],
      [/^(Engine_sides|engine_plastic|Engine|Engine_Lines|engine_Metals)$/, 'gloss'], [/^Exhaust$/, 'chrome', 0x9a9ca0, { exh: 1 }],
      [/^HeadlightTail_light_metal$/, 'chrome', 0xb8bcc0], [/^HeadlightTail_light_Plastic$/, 'gloss'],
      [/^Material(\.00[12])?$/, 'gloss', 0x0b0b0c],
      [/^(Koenigsegg_Logo|Koenigsegg_transparent_logo|Koenigsegg_transparent_logo_Brake|Material\.004)$/, null],
      [/^Tires$/, 'tyre', 0x1e1e1f], [/^(disk|disk_circles)$/, 'rim'],
    ],
    // v42.4 휠은 카본(Object_49 — 아래판 · 옆 치마와 한 조각) · 검정 가운데(Object_54) · 노란 가운데 캡(Object_55) — 바퀴 원기둥 속 것만 휠로 (노란 캘리퍼 Object_36 은 차체 그대로)
    rimIn: [[/^(Carbon|Black_Plastics_Interior_and_others)$/, /^Object_(49|54)$/], [/^Yellow_Plastics_Interior_and_others$/, /^Object_55$/]],
    // 램프: 검은 렌즈 덩어리(Material.001 · .002 · Material) — 앞(+z)은 헤드램프 · 뒤는 후미등 빛으로
    fx: [
      { k: 'fx.hl0', mat: 'Material.001', col: 0xfff6e8, t: (c) => c[2] > 0 }, { k: 'fx.tail', mat: 'Material.001', col: 0xff1e28, t: (c) => c[2] < 0 },
      { k: 'fx.tail', mat: 'Material.002', col: 0xff1e28, t: () => true }, { k: 'fx.hl0', mat: 'Material', col: 0xfff6e8, t: () => true },
    ],
    keep: KEEP(),
  },
  revuelto: {
    title: 'Free Lamborghini Revuelto', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-lamborghini-revuelto-cf52245eb68f48daa909c7ad2a8deaa3',
    rot: 0, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Body$/, 'body', 0xffffff], [/^(Carbon|Plastic)$/, 'gloss'], [/^Sphere$/, 'gloss', 0x14171b], [/^(Vents|Metal|Engine)$/, 'matte'],
      [/^(Interior_black|Interior_Black|Interior_color|Steering_wheel|Start_button_lol|Cluster)$/, 'matte'], [/^Windows$/, 'sglass', 0x3a4450], [/^mirror$/, 'chrome', 0xc9cdd1],
      [/^Exhaust$/, 'chrome', 0x9a9ca0, { exh: 1 }],
      [/^(Headlight|Inside_Headlight)$/, 'gloss'], [/^(Headlight_light|Headlight_ligh_second|Light)$/, 'fx.hl0', 0xfff6e8], [/^Headlight_glass(\.001)?$/, null],
      [/^(Taillight_glass|Tail_light|Tail_light_brake|Taillight_rear)$/, 'fx.tail', 0xff1e28], [/^Turning_light_glass$/, null], [/^Turning_light_(inside|right|Left)$/, 'gloss', 0x5a3410],
      [/^Logo$/, null],
      [/^Tire$/, 'tyre', 0x1e1e1f], [/^material$/, 'rim', 0x6a6f77], [/^Brake_rotor$/, 'rim'], [/^Caliper$/, 'gloss'],   // v42.4 휠: 원본은 거의 검정(0.03) — 어두운 디스크 위의 얇은 살이 금처럼 보여 밝은 건메탈로
    ],
    keep: KEEP({ rim: [5600, 0] }),   // 얇은 육각 그물 살 — 줄이면 끊어짐 (원본 5442)
    flipMat: /^material$/,   // 왼쪽(+x · 게임이 쓰는 쪽) 휠은 원본 법선이 차 안쪽을 봄 (넓이 77 %) — 바깥면이 가려 살이 머리카락처럼 보이던 것 · 오른쪽 휠은 버리는 쪽
  },
};
const CAR = CARS[ID];
if (!CAR || !SRC || !fs.existsSync(SRC)) { console.error('사용: node tools/car_bake.js <' + Object.keys(CARS).join('|') + '> <scene.gltf> [모듈 폴더]'); process.exit(1); }
// 비교 도움: LDOUT=<폴더> 면 거기에 씀 · LDKEEP=<배율> 이면 모든 삼각형 수(keep)에 곱함 (예: 100 = 거의 원본 그대로 — 줄인 것과 나란히 보기)
const OUT = process.env.LDOUT || path.join(__dirname, '..', 'assets', 'cars'); fs.mkdirSync(OUT, { recursive: true });

// ---------- 작은 수학 ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]), nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];
const mulP = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
const mulN = (m, p) => nrm([m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]]);   // 배율이 고른 변환 (원본은 균등 배율)

(async () => {
  await MS.ready;
  const doc = await new NodeIO().read(SRC);
  const parentOf = new Map(); for (const n of doc.getRoot().listNodes()) for (const c of n.listChildren()) parentOf.set(c, n);
  const anc = (n) => { const a = []; while (n) { a.push(n.getName()); n = parentOf.get(n); } return a; };
  const strip = (n) => (CAR.strip ? n.replace(CAR.strip, '') : n);

  // ---------- 0. 재질 → [묶음, 정점 색, 덧] ----------
  //  mats(정확한 이름) 먼저 · 없으면 rules([정규식, 묶음, 색?, 덧?])를 차례로 · 묶음 null = 버림
  //  색을 비우면 원본 색 = 재질 색 × 텍스처 평균 (선형으로 곱해 sRGB 16진으로) · 덧 { exh: 1 } 배기구 (불꽃 자리를 여기서 찾음)
  const AUTO = {};
  for (const m of doc.getRoot().listMaterials()) {
    const bf = m.getBaseColorFactor(); let c = [bf[0], bf[1], bf[2]]; const tx = m.getBaseColorTexture();
    if (tx && sharp) try { const px = await sharp(Buffer.from(tx.getImage())).resize(1, 1, { fit: 'fill' }).removeAlpha().raw().toBuffer(); c = c.map((v, i) => v * Math.pow(px[i] / 255, 2.2)); } catch (e) { /* 못 읽는 텍스처 */ }
    const h = c.map((v) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2)));
    AUTO[strip(m.getName())] = (h[0] << 16) | (h[1] << 8) | h[2];
  }
  const MAT = {};
  const matOf = (mn) => {
    if (mn in MAT) return MAT[mn];
    let r = null;
    if (CAR.mats && mn in CAR.mats) r = [CAR.mats[mn][0], CAR.mats[mn][1], CAR.mats[mn][2] || {}];
    else for (const R of CAR.rules || []) if (R[0].test(mn)) { r = [R[1], R[2], R[3] || {}]; break; }
    if (!r) throw new Error('설정에 없는 재질: ' + mn);
    if (r[1] === undefined || r[1] === null) r[1] = AUTO[mn] === undefined ? 0x808080 : AUTO[mn];
    return (MAT[mn] = r);
  };

  // ---------- 1. 원본 삼각형 (원본 좌표) ----------
  //  T: { p: [a, b, c] (원본 좌표), n: 면 법선(원본 법선 쪽으로 감기 맞춤), m: 재질 이름, w: 바퀴 노드 이름 | null }
  const T = []; let flipped = 0, dropped = 0;
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const A = anc(node), W = node.getWorldMatrix();
    if (CAR.drop && CAR.drop.node && A.some((x) => CAR.drop.node.test(x))) { for (const pr of mesh.listPrimitives()) dropped += (pr.getIndices() ? pr.getIndices().getCount() : pr.getAttribute('POSITION').getCount()) / 3; continue; }
    const wg = CAR.wheelAuto ? null : [CAR.wheelL.F, CAR.wheelL.R, ...CAR.wheelX].find((g) => A.includes(g)) || null;
    for (const pr of mesh.listPrimitives()) {
      const mn = strip(pr.getMaterial() ? pr.getMaterial().getName() : ''), pos = pr.getAttribute('POSITION'), nor = pr.getAttribute('NORMAL'), idx = pr.getIndices();
      const cnt = idx ? idx.getCount() : pos.getCount();
      if (CAR.drop && CAR.drop.mat && CAR.drop.mat.test(mn)) { dropped += cnt / 3; continue; }
      if (!matOf(mn)[0]) { dropped += cnt / 3; continue; }
      const P = [], N = [], e = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, e); P.push(mulP(W, e)); if (nor) { nor.getElement(i, e); N.push(mulN(W, e)); } }
      for (let i = 0; i < cnt; i += 3) {
        const ia = idx ? idx.getScalar(i) : i, ib = idx ? idx.getScalar(i + 1) : i + 1, ic = idx ? idx.getScalar(i + 2) : i + 2;
        let a = P[ia], b = P[ib], c = P[ic]; const fn = cross(sub(b, a), sub(c, a)); if (len(fn) < 1e-12) continue;
        if (nor) { const vn = [N[ia][0] + N[ib][0] + N[ic][0], N[ia][1] + N[ib][1] + N[ic][1], N[ia][2] + N[ib][2] + N[ic][2]]; if (dot(fn, vn) < 0) { const t = b; b = c; c = t; flipped++; } }
        if (CAR.flipMat && CAR.flipMat.test(mn)) { const t = b; b = c; c = t; }   // v42.4 원본 법선이 거꾸로(안쪽)인 재질 — 앞면만 그리면 바깥면이 사라짐 (REVUELTO 왼쪽 휠)
        T.push({ p: [a, b, c], m: mn, w: wg, nd: node.getName() });
      }
    }
  }
  if (CAR.mirror) for (const t of T) { for (const q of t.p) q[0] = -q[0]; const x = t.p[1]; t.p[1] = t.p[2]; t.p[2] = x; }
  // 회전(세로축 · 도): 원본의 앞이 +z 가 아니면 — −90 = 앞이 +x 인 모델 · 90 = 앞이 −x · 180 = 앞이 −z
  if (CAR.rot) { const a = CAR.rot * Math.PI / 180, cs = Math.round(Math.cos(a) * 1e6) / 1e6, sn = Math.round(Math.sin(a) * 1e6) / 1e6; for (const t of T) t.p = t.p.map((q) => [q[0] * cs + q[2] * sn, q[1], -q[0] * sn + q[2] * cs]); }
  // 바퀴 자동(wheelAuto): 바퀴 노드가 따로 없는 모델 — 타이어 · 휠 묶음 삼각형을 타이어 상자의 가운데로 네 칸(앞 F · 뒤 R × 왼쪽 L(+x) · 오른쪽 X)에 나눔
  if (CAR.wheelAuto) {
    const kOf = (t) => matOf(t.m)[0], cc = (p) => [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3];
    const b = [1e9, -1e9, 1e9, -1e9]; for (const t of T) if (kOf(t) === 'tyre') for (const q of t.p) { b[0] = Math.min(b[0], q[0]); b[1] = Math.max(b[1], q[0]); b[2] = Math.min(b[2], q[2]); b[3] = Math.max(b[3], q[2]); }
    const xm = (b[0] + b[1]) / 2, zm = (b[2] + b[3]) / 2;
    for (const t of T) if (kOf(t) === 'tyre' || kOf(t) === 'rim') { const c = cc(t.p); t.w = (c[2] > zm ? 'F' : 'R') + (c[0] > xm ? 'L' : 'X'); }
    CAR.wheelL = { F: 'FL', R: 'RL' }; CAR.wheelX = ['FX', 'RX'];
    // v42.4 rimIn: 휠이 차체와 같은 재질 · 조각에 섞인 모델(GEMERA 의 카본 휠 — 아래판 · 옆 치마와 한 조각) — [재질 정규식, 노드 정규식] 에 맞고
    //  바퀴 원기둥(타이어 반지름 0.97 안 · 타이어 폭 0.75 안) 속에 다 들어간 삼각형을 그 바퀴의 휠로 (타이어와 같이 돎 · 캘리퍼는 노드로 빼 둠)
    if (CAR.rimIn) {
      const b4 = {}; for (const t of T) if (t.w && kOf(t) === 'tyre') { const b = b4[t.w] || (b4[t.w] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (const q of t.p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } }
      let n = 0;
      for (const t of T) if (!t.w && CAR.rimIn.some(([m, nd]) => m.test(t.m) && (!nd || nd.test(t.nd)))) for (const g in b4) {
        const b = b4[g], c = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2], r = (b[4] - b[1]) / 2, w = b[3] - b[0];
        if (t.p.every((q) => Math.hypot(q[1] - c[1], q[2] - c[2]) < r * 0.97 && Math.abs(q[0] - c[0]) < w * 0.75)) { t.w = g; n++; break; }
      }
      console.log('rimIn → 휠', n);
    }
  }
  console.log(`원본 삼각형 ${T.length} · 감기 뒤집음 ${flipped} · 버림 ${dropped}`);

  // ---------- 2. 게임 좌표 ----------
  //  바퀴 가운데: 타이어 삼각형의 상자 가운데 · 반지름 = 높이 / 2 · 폭 = x 폭
  const wheelBox = (g) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of T) if (t.w === g && matOf(t.m)[0] === 'tyre') for (const q of t.p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } return b; };
  const WB = {}; for (const g of [CAR.wheelL.F, CAR.wheelL.R, ...CAR.wheelX]) WB[g] = wheelBox(g);
  const ctr = (b) => [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2];
  const cF = ctr(WB[CAR.wheelL.F]), cR = ctr(WB[CAR.wheelL.R]), front = cF[2] > cR[2] ? 1 : -1;
  if (front < 0) throw new Error('앞이 −z 인 모델 — 설정에 회전을 더해야 함');
  const S = CAR.wb / Math.abs(cF[2] - cR[2]);
  let bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of T) for (const q of t.p) for (let k = 0; k < 3; k++) { bb[k] = Math.min(bb[k], q[k]); bb[k + 3] = Math.max(bb[k + 3], q[k]); }
  const yG = Math.min(WB[CAR.wheelL.F][1], WB[CAR.wheelL.R][1]), x0 = (bb[0] + bb[3]) / 2, z0 = (cF[2] + cR[2]) / 2;
  const G = (q) => [(q[0] - x0) * S, (q[1] - yG) * S, (q[2] - z0) * S];
  for (const t of T) t.p = t.p.map(G);
  const gb = [(bb[0] - x0) * S, (bb[1] - yG) * S, (bb[2] - z0) * S, (bb[3] - x0) * S, (bb[4] - yG) * S, (bb[5] - z0) * S];
  const B = { x0: gb[0], x1: gb[3], y1: gb[4], z0: gb[2], z1: gb[5] };
  const wInfo = (g) => { const b = WB[g], c = G(ctr(b)); return { c, r: (b[4] - b[1]) / 2 * S, w: (b[3] - b[0]) * S, x: c[0] }; };
  const WF = wInfo(CAR.wheelL.F), WR = wInfo(CAR.wheelL.R);
  console.log(`배율 ${S.toFixed(5)} m/단위 · 길이 ${(gb[5] - gb[2]).toFixed(3)} · 폭 ${(gb[3] - gb[0]).toFixed(3)} · 높이 ${gb[4].toFixed(3)} · 앞 끝 z ${gb[5].toFixed(3)} · 뒤 끝 z ${gb[2].toFixed(3)}`);
  console.log(`앞바퀴 ${WF.c.map((v) => v.toFixed(3))} r ${WF.r.toFixed(3)} 폭 ${WF.w.toFixed(3)} · 뒷바퀴 ${WR.c.map((v) => v.toFixed(3))} r ${WR.r.toFixed(3)} 폭 ${WR.w.toFixed(3)}`);
  if (WF.x < 0 || WR.x < 0) throw new Error('wheelL 노드가 게임 왼쪽(+x)에 있지 않음');

  // ---------- 3. 묶음 나누기 ----------
  const groups = {}; const put = (k, p, col) => (groups[k] || (groups[k] = [])).push({ p, c: col });
  const face = (p) => nrm(cross(sub(p[1], p[0]), sub(p[2], p[0]))), cen = (p) => [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3];
  const EXH = [];
  // 찾기 도움: LDBOX="x0,y0,z0,x1,y1,z1" (게임 좌표) 이면 가운데가 그 상자 안인 삼각형을 노드 · 재질별로 세어 보여 줌 (지울 조각 찾기)
  if (process.env.LDBOX) { const b = process.env.LDBOX.split(',').map(Number), cnt = {}; for (const t of T) { const c = cen(t.p); if (c[0] > b[0] && c[1] > b[1] && c[2] > b[2] && c[0] < b[3] && c[1] < b[4] && c[2] < b[5]) cnt[t.nd + ' · ' + t.m] = (cnt[t.nd + ' · ' + t.m] || 0) + 1; } console.log('LDBOX', cnt); }
  for (const t of T) {
    const [k, col, opt] = matOf(t.m);
    if (opt.exh) EXH.push(t);
    if (t.w) {   // 바퀴: 왼쪽 앞 · 뒤 하나씩만 (바퀴 가운데 기준)
      if (CAR.wheelX.includes(t.w)) continue;
      const W = t.w === CAR.wheelL.F ? WF : WR, tag = t.w === CAR.wheelL.F ? 'F' : 'R';
      put((k === 'tyre' ? 'wheel' : 'rim') + tag, t.p.map((q) => sub(q, W.c)), col); continue;
    }
    const f = (CAR.fx || []).find((F) => (F.mat === undefined || F.mat === t.m) && (!F.node || F.node.test(t.nd)) && F.t(cen(t.p), face(t.p), B));
    if (f) { if (f.k) put(f.k, t.p, f.col); continue; }   // k 가 없으면 버림
    put(k, t.p, col);
  }

  // ---------- 3b. 배기구 끝 (불꽃 자리) · 헤드램프 빛 가운데 (빛줄기 자리) ----------
  //  배기 재질 삼각형을 이어진 조각으로 나눠 상자를 구하고, 맨 뒤(가장 작은 z)에서 25 cm 안의 조각만 — 같은 관의 안팎(가운데가 8 cm 안)은 하나로
  //  CAR.exh 가 있으면 그것을 씀 ([x, y, z, 반지름] · 게임 좌표 m)
  function boxes(list) {
    const id = new Map(), par = [], fnd = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    const vi = (q) => { const k = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4); let v = id.get(k); if (v === undefined) { v = par.length; id.set(k, v); par.push(v); } return v; };
    const tv = list.map((t) => t.p.map(vi)); for (const [a, b, c] of tv) { par[fnd(b)] = fnd(a); par[fnd(c)] = fnd(a); }
    const bx = new Map(); list.forEach((t, i) => { const r = fnd(tv[i][0]); let b = bx.get(r); if (!b) bx.set(r, (b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (const q of t.p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } });
    return [...bx.values()];
  }
  let exh = CAR.exh || [];
  if (!CAR.exh && EXH.length) {
    const bs = boxes(EXH).filter((b) => Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.03), z0 = Math.min(...bs.map((b) => b[2]));
    for (const b of bs.filter((b) => b[2] < z0 + 0.25).sort((a, c) => Math.max(c[3] - c[0], c[4] - c[1]) - Math.max(a[3] - a[0], a[4] - a[1]))) {
      const e = [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, b[2], Math.max(b[3] - b[0], b[4] - b[1]) / 2];
      if (!exh.some((o) => Math.abs(o[0] - e[0]) < 0.08 && Math.abs(o[1] - e[1]) < 0.08)) exh.push(e);
    }
    exh = exh.slice(0, 6).sort((a, c) => c[0] - a[0]);
  }
  exh = exh.map((e) => e.map((v) => Math.round(v * 1000) / 1000));
  const hlL = (groups['fx.hl0'] || []).map((t) => t.p).filter((p) => p[0][0] + p[1][0] + p[2][0] > 0);
  const hl = hlL.length ? [0, 1, 2].map((k) => Math.round(hlL.reduce((a, p) => a + (p[0][k] + p[1][k] + p[2][k]) / 3, 0) / hlL.length * 1000) / 1000) : null;
  console.log('배기구 끝', JSON.stringify(exh), '· 헤드램프 빛(왼쪽)', JSON.stringify(hl));

  // ---------- 4. 코드로 만드는 부품: 브레이크 디스크(휠 안) · 캘리퍼(차체) ----------
  //  디스크: 바퀴 가운데 기준 · 안쪽(−x)으로 휠 폭의 0.22 · 구멍 대신 어두운 줄 · 가운데 허브
  const ring = (k, xc, r0, r1, th, segs, col, fn) => {   // x 축 둘레 고리 (두께 th): 바깥 · 안 면과 바깥 · 안 테
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2, C = fn ? fn(i) : col;
      const P = (r, a, x) => [x, Math.sin(a) * r, Math.cos(a) * r];
      for (const s of [1, -1]) { const x = xc + s * th / 2, A = P(r0, a0, x), Bq = P(r1, a0, x), Cq = P(r1, a1, x), D = P(r0, a1, x); if (s > 0) { put(k, [A, Bq, Cq], C); put(k, [A, Cq, D], C); } else { put(k, [A, Cq, Bq], C); put(k, [A, D, Cq], C); } }
      const o0 = P(r1, a0, xc - th / 2), o1 = P(r1, a0, xc + th / 2), o2 = P(r1, a1, xc + th / 2), o3 = P(r1, a1, xc - th / 2); put(k, [o0, o2, o1], C); put(k, [o0, o3, o2], C);
    }
  };
  const box = (k, c, h, col, rx = 0) => {   // 상자 (가운데 c · 반 크기 h · x 축 회전 rx)
    const cs = Math.cos(rx), sn = Math.sin(rx), R = (q) => [q[0], q[1] * cs - q[2] * sn, q[1] * sn + q[2] * cs];
    const v = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const r = R([sx * h[0], sy * h[1], sz * h[2]]); v.push([c[0] + r[0], c[1] + r[1], c[2] + r[2]]); }
    const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]];
    for (const f of F) { put(k, [v[f[0]], v[f[1]], v[f[2]]], col); put(k, [v[f[0]], v[f[2]], v[f[3]]], col); }
  };
  const D = CAR.disc, Cc = CAR.caliper;
  if (D) for (const [tag, W] of [['F', WF], ['R', WR]]) {
    const xd = -W.w * 0.22, sc = W.r / 0.36;
    ring('rim' + tag, xd, D.r0 * sc, D.r1 * sc, D.t, 28, D.col, (i) => (i % 4 === 0 ? 0x3a3c40 : D.col));
    ring('rim' + tag, xd, 0.035 * sc, D.r0 * sc, D.t + 0.03, 12, 0x2a2c2e);
    // 캘리퍼: 디스크 뒤쪽 위(뒤로 기운 자리)를 감싸는 덩어리 — 차체(gloss)에 · 왼쪽 오른쪽 둘 다
    for (const s of [1, -1]) {
      const c = [s * (W.x + xd), W.c[1], W.c[2]], a = 2.25, rr = (D.r1 - 0.025) * sc, cy = c[1] + Math.cos(a) * rr * -1, cz = c[2] - Math.sin(a) * rr * 0.6;
      const at = [c[0] + s * 0.004, c[1] + Math.cos(Math.PI - 0.9) * -rr, c[2] - Math.sin(Math.PI - 0.9) * rr];
      box('gloss', [at[0], at[1], at[2]], [D.t / 2 + 0.03, 0.05 * sc, 0.085 * sc], Cc.col, 0.9);
      box('gloss', [at[0] + s * (D.t / 2 + 0.031), at[1], at[2]], [0.0015, 0.014 * sc, 0.05 * sc], Cc.acc, 0.9);
      void cy; void cz;
    }
  }

  // ---------- 5. 줄이기 · 법선 · 정점 만들기 ----------
  const COS = Math.cos(35 / 180 * Math.PI);
  // 이어진 조각(위치를 공유하는 삼각형 묶음)마다 상자 대각선이 minD 보다 작은 조각은 버림 (멀리서 안 보이는 볼트 · 작은 장식)
  function pieces(list, minD) {
    const id = new Map(), par = [], fnd = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
    const vi = (q) => { const k = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4); let v = id.get(k); if (v === undefined) { v = par.length; id.set(k, v); par.push(v); } return v; };
    const tv = list.map((t) => t.p.map(vi)); for (const [a, b, c] of tv) { par[fnd(b)] = fnd(a); par[fnd(c)] = fnd(a); }
    const bx = new Map(); list.forEach((t, i) => { const r = fnd(tv[i][0]); let b = bx.get(r); if (!b) bx.set(r, (b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9])); for (const q of t.p) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], q[k]); b[k + 3] = Math.max(b[k + 3], q[k]); } });
    return list.filter((t, i) => { const b = bx.get(fnd(tv[i][0])); return Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) >= minD; });
  }
  // loose: 거리 단계용 — 색이 달라도 같은 자리 정점을 하나로 (색 경계에서 줄이기가 막히지 않게 · 색은 처음 것)
  // v42.4 lock: 휠(rim)의 정밀 단계는 테두리(재질 · 색 경계 — 휠 · 디스크 · 구멍)를 고정하고 줄임 (LockBorder) · 목표의 1.3 배 안으로 못 줄이면 풂
  //  차체 묶음은 고정하지 않음 — 고정하면 765LT 뒤 디퓨저 판이 하늘을 비춰 하얗게 떠 보였음
  function mesh(list, target, err = 0.02, minD = 0, loose = false, lock = false) {
    if (minD) list = pieces(list, minD);
    // 용접: 위치(0.1 mm) + 색
    const key = new Map(), pos = [], col = [], idx = [];
    for (const t of list) for (const q of t.p) {
      const k = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4) + (loose ? '' : ',' + t.c);
      let v = key.get(k); if (v === undefined) { v = pos.length / 3; key.set(k, v); pos.push(q[0], q[1], q[2]); col.push(t.c); } idx.push(v);
    }
    let I = new Uint32Array(idx);
    if (target && I.length / 3 > target) {
      const P32 = new Float32Array(pos);
      let [r] = loose || !lock ? [null] : MS.simplify(I, P32, 3, target * 3, err, ['LockBorder']);
      if (!r || r.length / 3 > target * 1.3) {   // 테두리가 많아(작은 조각 · 색이 많은 실내) 고정하면 목표 근처로 못 줄이는 묶음은 예전처럼 풀고
        [r] = MS.simplify(I, P32, 3, target * 3, err, []);
        if (r.length / 3 > target * 1.15) [r] = MS.simplify(I, P32, 3, target * 3, err * 4, []);
      }
      I = r;
    }
    // 면 법선 · 이웃 면 → 꺾임 각 안의 면만 평균
    const nT = I.length / 3, FN = new Float32Array(nT * 3), FA = new Float32Array(nT), adj = new Map();
    for (let f = 0; f < nT; f++) {
      const a = I[f * 3], b = I[f * 3 + 1], c = I[f * 3 + 2], pa = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], pb = [pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]], pc = [pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2]];
      const n = cross(sub(pb, pa), sub(pc, pa)), l = len(n); FA[f] = l; if (l > 0) for (let k = 0; k < 3; k++) FN[f * 3 + k] = n[k] / l;
      for (const v of [a, b, c]) { let L = adj.get(v); if (!L) adj.set(v, (L = [])); L.push(f); }
    }
    const out = { p: [], n: [], c: [], i: [] }, vk = new Map();
    for (let f = 0; f < nT; f++) {
      if (!FA[f]) continue;
      for (let j = 0; j < 3; j++) {
        const v = I[f * 3 + j]; const s = [0, 0, 0];
        for (const g of adj.get(v)) if (FN[g * 3] * FN[f * 3] + FN[g * 3 + 1] * FN[f * 3 + 1] + FN[g * 3 + 2] * FN[f * 3 + 2] > COS) for (let k = 0; k < 3; k++) s[k] += FN[g * 3 + k] * FA[g];
        const n = nrm(s), q = [Math.round(n[0] * 127), Math.round(n[1] * 127), Math.round(n[2] * 127)];
        const k = v + '|' + q.join(','); let o = vk.get(k);
        if (o === undefined) { o = out.p.length / 3; vk.set(k, o); out.p.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); out.n.push(...q); out.c.push(col[v]); }
        out.i.push(o);
      }
    }
    return out;
  }
  // 거울(오른쪽 바퀴 · 캘리퍼처럼 한쪽만 지은 것)은 게임이 함 — 여기서는 그대로
  const parts = {};
  const KM = +process.env.LDKEEP || 1, K = Object.fromEntries(Object.entries(CAR.keep).map(([k, v]) => [k, [v[0] * KM, v[1]]])), stat = [];
  for (const [g, list] of Object.entries(groups)) {
    const base = g.replace(/[FR]$/, ''), kk = g.startsWith('wheel') ? 'tyre' : g.startsWith('rim') ? 'rim' : base, keep = K[kk] || [0, 0];
    const hi = mesh(list, keep[0], 0.02, keep[0] ? 0.012 : 0, false, kk === 'rim'); parts[g] = hi; stat.push(`${g} ${list.length}→${hi.i.length / 3}`);
    if (keep[1]) { const lo = mesh(list, keep[1], 0.08, 0.3, true); parts[g + '.lo'] = lo; stat.push(`${g}.lo →${lo.i.length / 3}`); }
  }
  console.log(stat.join(' · '));

  // ---------- 6. 쓰기 ----------
  let q = 0; for (const p of Object.values(parts)) for (const v of p.p) q = Math.max(q, Math.abs(v)); q = q / 32767;
  const chunks = []; let off = 0; const H = { id: ID, title: CAR.title, author: CAR.author, license: CAR.license, src: CAR.src, q, g: {},
    wheels: [[WF.x, WF.c[1], WF.c[2], 1], [-WF.x, WF.c[1], WF.c[2], 1], [WR.x, WR.c[1], WR.c[2], 0], [-WR.x, WR.c[1], WR.c[2], 0]], wrF: WF.r, wrR: WR.r,
    box: { x: [gb[0], gb[3]], y: [0, gb[4]], z: [gb[2], gb[5]] }, exh, hl };
  const add = (buf) => { const pad = (4 - (buf.length % 4)) % 4, o = off; chunks.push(buf, Buffer.alloc(pad)); off += buf.length + pad; return [o, buf.length]; };
  let tri = 0, triLo = 0;
  for (const [name, p] of Object.entries(parts)) {
    const nv = p.p.length / 3, P = new Int16Array(nv * 3), N = new Int8Array(nv * 3), C = new Uint8Array(nv * 3);
    for (let i = 0; i < nv; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = Math.round(p.p[i * 3 + k] / q); N[i * 3 + k] = p.n[i * 3 + k]; } const c = rgb(p.c[i]); for (let k = 0; k < 3; k++) C[i * 3 + k] = Math.round(c[k] * 255); }
    const big = nv > 65535, X = big ? new Uint32Array(p.i) : new Uint16Array(p.i);
    H.g[name] = { v: nv, i: p.i.length, p: add(Buffer.from(P.buffer)), n: add(Buffer.from(N.buffer)), c: add(Buffer.from(C.buffer)), x: add(Buffer.from(X.buffer)), x32: big ? 1 : 0 };
    if (name.endsWith('.lo')) triLo += p.i.length / 3; else tri += p.i.length / 3;
  }
  const J = Buffer.from(JSON.stringify(H)), jp = (4 - ((8 + J.length) % 4)) % 4, head = Buffer.alloc(8);
  head.write('LDV1', 0, 'ascii'); head.writeUInt32LE(J.length + jp, 4);
  const file = Buffer.concat([head, J, Buffer.alloc(jp, 32), ...chunks]);
  fs.writeFileSync(path.join(OUT, ID + '.bin'), file);
  console.log(`assets/cars/${ID}.bin ${(file.length / 1024).toFixed(0)} KB · 정밀 삼각형 ${tri} (바퀴 하나씩) · 거리 단계 ${triLo}`);
})().catch((e) => { console.error(e); process.exit(1); });
