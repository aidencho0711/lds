// ============================================================
// tools/car_bake.js — 내려받은 차 모델(glTF · CC BY)을 게임용 작은 이진 파일로 굽기 → assets/cars/<id>.bin
//  사용: node tools/car_bake.js <차 id> <scene.gltf> [모듈 폴더]
//   필요 모듈(저장소 · 배포에는 넣지 않음): @gltf-transform/core@4 · meshoptimizer@0.22
//    → 아무 폴더에서 npm i @gltf-transform/core@4 meshoptimizer@0.22 하고 그 node_modules 를 [모듈 폴더]로
//  하는 일 (차마다 CARS[id] 설정):
//   · 원본 노드 변환을 펴서 게임 좌표로 — 축거를 세단 물리(2.66 m)에 맞춘 배율 · +z 앞 · +x 왼쪽(운전석) · 바닥 y 0 · 앞뒤 축 가운데가 원점
//   · 재질 → 게임 묶음(body 도색 차체 · gloss 카본 · 유광 검정 · matte 실내 · 그릴 · chrome · sglass 유리)과 정점 색 (텍스처는 평균 색)
//   · 원본이 양면 재질이라 삼각형마다 감기 방향을 원본 법선 쪽으로 맞춤 (게임 재질은 앞면만 그림)
//     CAR.orient (v42.51): 원본 법선이 곳곳에서 안쪽인 모델(COUNTACH 둘) — 삼각형마다 양쪽으로 광선을 쏴 밖이 더 보이는 쪽을 앞면으로 · 양쪽이 다 보이는 얇은 판은 뒷면을 더함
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
  // ---- v42.5 새 실제 차 아홉 (모두 CC BY 4.0) — ALIEEEN 넷 · Haris3D · kurojishi · Lionsharp Studios · Kai Xiang · vasyl.yarmola
  countach: {
    title: 'Free Lamborghini Countach 2021', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-lamborghini-countach-2021-cf4e16b74ef7499abbdf591c665fc0ee',
    rot: 0, wb: 2.66, wheelAuto: true, orient: 1,   // v42.51 원본 법선이 곳곳에서 안쪽 — 옆 흡기 · 문 뒤 루버 · 문턱에 구멍이 났음
    rules: [
      // v42.51 Extra_things(배기 끝 · 디퓨저 · 엔진 덮개 틀)는 삼각형이 모두 텍스처의 짙은 회색 자리 — 텍스처 평균(보라 빈자리가 섞임)으로 칠해 보라 · 회색으로 보였음
      //  엔진은 삼각형마다 텍스처 색 (tex) · 유리는 원본처럼 짙게
      [/^Body$/, 'body', 0xffffff], [/^Black_parts$/, 'gloss'], [/^Carbon$/, 'gloss', 0x37373a], [/^Extra_things$/, 'gloss', 0x222224], [/^engine#x$/, 'gloss'], [/^(Interior|Vents)$/, 'matte'], [/^Windows$/, 'sglass', 0x22262a], [/^Mirror$/, 'chrome', 0xc9cdd1],
      [/^Material\.005$/, 'fx.hl0', 0xfff6e8], [/^Material$/, null], [/^Material\.006$/, 'gloss', 0x0b0b0c],
      [/^Material\.003$/, 'fx.tail', 0xff1e28], [/^Material\.002$/, null], [/^Material\.004$/, 'gloss', 0x2a2a2c],
      [/^Turning_(right|left)_light$/, 'gloss', 0x5a3410], [/^(Lamborghini_Logo|Material\.001)$/, null],
      [/^Tires$/, 'tyre', 0x1e1e1f], [/^(Carbon_Rims|Disk)$/, 'rim'], [/^Brake$/, 'gloss'],
    ],
    tex: { mat: /^engine$/, f: () => 'x' },
    // 지붕 · 엔진 덮개 유리(Object_13)는 원본에서 거의 검은 색유리(불투명도 70 %) — 게임 유리(36 %)로는 밑의 엔진이 하얗게 비쳐 짙은 유광 판으로
    fx: [{ k: 'gloss', mat: 'Windows', node: /^Object_13$/, col: 0x141416, t: () => true }],
    keep: KEEP({ body: [13000, 1150], gloss: [16000, 1100] }),   // v42.51 원본(차체 14177 · 유광 14720)에 가깝게
  },
  countachse: {
    title: 'Free Lamborghini countach SE', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-lamborghini-countach-se-1fba239e5e66456eb5cff55f96485f00',
    rot: 0, wb: 2.66, wheelAuto: true, orient: 1,
    rules: [
      [/^Material\.00[478]$/, null],   // 진열 상자 (벽 · 바닥 · 테두리)
      [/^Body$/, 'body', 0xffffff], [/^(Body\.002|Back_colors|Material\.00[23])$/, 'gloss'],   // 차체(원본 로사 마우브)만 도색 — 청록 · 분홍 · 복숭아 리버리 조각과 금 장식은 원본 색 그대로
      [/^Gold$/, 'gloss', 0xb8862e], [/^(special_carbon|Black_parts|Black_part2)$/, 'gloss'], [/^Carbon$/, 'gloss', 0x37373a], [/^Extra_things$/, 'gloss', 0x222224], [/^(Interior|Vents)$/, 'matte'], [/^Windows$/, 'sglass', 0x22262a],
      [/^Material\.005$/, 'fx.hl0', 0xfff6e8], [/^Material$/, null], [/^Material\.006$/, 'gloss', 0x0b0b0c], [/^Material\.009$/, 'fx.tail', 0xff1e28],
      [/^Turning_(right|left)_light$/, 'gloss', 0x5a3410], [/^(Lamborghini_Logo|Material\.001)$/, null],
      [/^Tires$/, 'tyre', 0x1e1e1f], [/^Disk$/, 'rim'], [/^Brake$/, 'gloss'],
    ],
    rimIn: [[/^Gold$/, null]],   // 금 휠은 금 장식과 한 재질 — 바퀴 원기둥 속 것만 휠로
    fx: [{ k: 'gloss', mat: 'Windows', node: /^Object_28$/, col: 0x141416, t: () => true }],   // 지붕 · 엔진 덮개 유리 (LPI 와 같은 까닭)
    keep: KEEP({ body: [13000, 1150], gloss: [20000, 1100] }),   // v42.51 유광이 원본 26724 → 14000 으로 반이 되던 것 (리버리 조각 · 날개 · 카본)
  },
  gallardo: {
    title: 'Free Lamborghini Gallardo 2004', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-lamborghini-gallardo-2004-e6a7d7e98f4c46ca841eb930184b0f09',
    rot: 180, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Main_Body$/, 'body', 0xffffff], [/^(plasticbottomplates|Vents|interior|interior_plastics)$/, 'matte'], [/^WindshieldWindows$/, 'sglass', 0x3a4450], [/^Material$/, 'sglass', 0x3a4450],
      [/^Headlights_Base$/, 'gloss'], [/^(Headlights|Material\.002)$/, 'fx.hl0', 0xfff6e8], [/^Headlights_Glass$/, null],
      [/^Tail_lights_red$/, 'fx.tail', 0xff1e28], [/^Tail_lights_white$/, 'gloss', 0x2a2a2c], [/^Tail_lights_black$/, 'gloss', 0x0b0b0c], [/^Tail_lights_Glass(_white)?$/, null],
      [/^Turn_signal_(left|right)$/, 'gloss', 0x5a3410], [/^Exhaust$/, 'chrome', 0x8a8c90, { exh: 1 }], [/^Material\.004$/, 'chrome', 0xc9cdd1],
      [/^(Lamborghini_Logo|Material\.001)$/, null],
      [/^Tires$/, 'tyre', 0x1e1e1f], [/^(Rims|disk)$/, 'rim'], [/^brake$/, 'gloss'],
    ],
    keep: KEEP(),
  },
  tokyo: {
    title: 'Free Lamborghini Gallardo Tokyo Drift', author: 'ALIEEEN', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-lamborghini-gallardo-tokyo-drift-4e52dc4049f54cecb0b0445379c9a5c3',
    rot: 180, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Main_Body\.001$/, 'body', 0xffffff], [/^(interior|interior_plastics|plastics|Vents)$/, 'matte'], [/^(Plastics|Wing_Holder|Wing|Side_Mirrors|engine|Headlights_Base|Top_Headlights|Headlight_Yellow)$/, 'gloss'],
      [/^(WindshieldWindows|Engine_Window)$/, 'sglass', 0x3a4450], [/^Headlights$/, 'chrome', 0xb8bcc0], [/^Headlight_Light$/, 'fx.hl0', 0xfff6e8], [/^gold_chin_holderWindow_Golds$/, 'chrome'], [/^Mirros$/, 'chrome', 0xc9cdd1],
      [/^Tail_lights_red$/, 'fx.tail', 0xff1e28], [/^Tail_lights_white$/, 'gloss', 0x2a2a2c], [/^Tail_lights_black$/, 'gloss', 0x0b0b0c], [/^Tail_lights_Glass(_white)?$/, null],
      [/^exhaust$/, 'chrome', 0x8a8c90, { exh: 1 }],
      [/^(White|Black)_Tires$/, 'tyre', 0x1e1e1f], [/^((White|Black)_Rims|disk)$/, 'rim'], [/^(Golden|Red)_brake$/, 'gloss'],
    ],
    keep: KEEP(),
  },
  corvette: {
    title: '2019 Chevrolet Corvette C8 Stingray', author: 'Haris3D (Hari Prasath R)', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/2019-chevrolet-corvette-c8-stingray-790c40ccff6843eab0b7b4bd18421ff8',
    rot: 180, wb: 2.66, wheelAuto: true,
    rules: [
      [/^Body_Color$/, 'body', 0xffffff], [/^(Black|Plastic|Painted_Black|Engine_Cover)$/, 'gloss', 0x0b0b0c], [/^(Carbon_Fiber|Misc|Misc_2|Lights)$/, 'gloss'], [/^Invisible_Unimportant_Black$/, null],
      [/^(Interior|Seats_.*|Carpet|Interior_.*|Gauges|Mat_supergt\.209|Bolt_2_Interior|Grill_4_Speakers|Engine_Decals)$/, 'matte'], [/^Grille_\d$/, 'matte', 0x111112],
      [/^(Other_Glasses_than_Windshield|Windshield|Dark_Engine_View_Glass)$/, 'sglass', 0x3a4450], [/^Mirror$/, 'chrome', 0xc9cdd1], [/^Aluminium$/, 'chrome', 0xb0b4b8], [/^Chrome_Engine_Pipes.*$/, 'chrome', 0xb0b4b8],
      [/^Chrome$/, 'chrome', 0x9a9ca0, { exh: 1 }],
      [/^(Day_Lights|Headlights)$/, 'fx.hl0', 0xfff6e8], [/^(Taillights|Brake_Lights)$/, 'fx.tail', 0xff1e28], [/^Reverse_Lights$/, 'gloss', 0x2a2a2c], [/^(Right|Left)_Indicator$/, 'gloss', 0x5a3410],
      [/^(Badges|License_Plate.*)$/, null],
      [/^Tire_(Treads|Sidewall)$/, 'tyre', 0x1e1e1f], [/^(material|Brake_Disc)$/, 'rim'],
    ],
    // 램프 렌즈 유리(앞뒤 끝)는 버림 — 빛을 가림
    fx: [{ k: null, mat: 'Other_Glasses_than_Windshield', t: (c, n, B) => c[2] > B.z1 - 0.75 || c[2] < B.z0 + 0.6 },
      { k: null, mat: 'Black', t: (c) => Math.abs(c[0]) < 0.065 && c[1] > 0.725 && c[1] < 0.755 && c[2] > -2.155 && c[2] < -2.1 }],   // 번호판 자리 위 문장 (LDEXH · 4 cm)
    keep: KEEP(),
  },
  ghost: {
    title: 'Rolls Royce Ghost', author: 'kurojishi', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/rolls-royce-ghost-1f614e803fc24946b83bdc2dd9926d62',
    rot: 0, wb: 2.66, wheelAuto: true,
    rules: [
      [/^primary_paint_shad$/, 'body', 0xffffff], [/^secondary_paint_shad$/, 'gloss'], [/^ext_gloss_shad$/, 'gloss'], [/^(int_blocking_shad|ext_matte_shad)$/, 'matte'],
      [/^(ext_chrome_shad|hdlight_inner_chrome_shad|tailight_int_chrome_shad|mirror_glass_shad)$/, 'chrome', 0xd0d4d8], [/^windshield_shad1$/, 'sglass', 0x3a4450],
      [/^(small_light_shad|headlight_beam_shad)$/, 'fx.hl0', 0xfff6e8], [/^(ext_light_shad|tailight_red_strip_shad)$/, 'fx.tail', 0xff1e28],
      [/^(extra_light_glass_shad|light_glass_shad|brake_light_glass_shad|hdlight_inner_glass_shad|tailinght_inner_glass_shad)$/, null],
      [/^wheel_rubber_shad$/, 'tyre', 0x1e1e1f], [/^rim_shad$/, 'rim'], [/^brake_shad$/, 'gloss'],
    ],
    // 배지(LDEXH 로 찾음): 트렁크 가운데 · 그릴 위 가운데 크롬 조각 (7 cm · 4 cm) — 차 로고라 지움
    fx: [{ k: null, mat: 'ext_chrome_shad', t: (c) => Math.abs(c[0]) < 0.045 && ((c[1] > 0.73 && c[1] < 0.84 && c[2] < -2.2) || (c[1] > 0.66 && c[1] < 0.74 && c[2] > 1.98)) }],
    keep: KEEP(),
  },
  p911: {
    title: 'FREE 1975 Porsche 911 (930) Turbo', author: 'Lionsharp Studios', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/free-1975-porsche-911-930-turbo-8568d9d14a994b9cae59499f0dbed21e',
    rot: 0, wb: 2.66, wheelAuto: true,
    drop: { node: /^Object_49$/ },   // 앞 펜더에서 솟은 안테나 막대 (크롬 912 삼각형)
    cut: { node: /^Object_76$/, t: (c) => c[1] > 1.53 },   // 안테나 끝 (원본 좌표)
    rules: [
      [/^paint$/, 'body', 0xffffff], [/^(coat|930_lights_refraction|plate|930_stickers|material_0)$/, null],   // 투명 코팅 껍질 · 렌즈 굴절 · 번호판 · 스티커 · 바닥판
      [/^930_plastics$/, 'gloss'], [/^black$/, 'gloss', 0x0b0b0c], [/^930_chromes$/, 'chrome'], [/^glass$/, 'sglass', 0x3a4450], [/^930_wunderbaum$/, null],   // 거울에 걸린 방향제(상표 모양)는 뺌
      [/^930_lights$/, 'gloss'],
      [/^930_tire$/, 'tyre', 0x1e1e1f], [/^930_rim$/, 'rim'],
    ],
    // 램프: 앞 둥근 헤드램프 · 뒤 띠 램프 (한 재질) — 앞 끝 · 뒤 끝 것을 빛 연출로
    fx: [
      { k: 'fx.hl0', mat: '930_lights', col: 0xfff6e8, t: (c, n, B) => c[2] > B.z1 - 0.55 && c[1] > 0.45 },
      { k: 'fx.tail', mat: '930_lights', col: 0xff1e28, t: (c, n, B) => c[2] < B.z0 + 0.35 && c[1] > 0.55 },
      // 글자 · 문장 (LDEXH 로 찾음): 엔진 덮개의 「turbo」 글씨 (16 cm) · 보닛 앞 문장 (5 cm) — 지움
      { k: null, mat: '930_plastics', t: (c) => (Math.abs(c[0]) < 0.1 && c[1] > 0.7 && c[1] < 0.76 && c[2] < -2.35 && c[2] > -2.42) || (Math.abs(c[0]) < 0.035 && c[1] > 0.6 && c[1] < 0.65 && c[2] > 2.06 && c[2] < 2.14) },
    ],
    keep: KEEP(),
  },
  // URUS (UAZ 스킨 ARDENTE RS 를 실제 차로 — 2026-12-25 사용자 지시): 재질이 넷뿐(바퀴 · 램프 한 장 · 차체 한 장 · 유리) — 텍스처 색으로 나눔 (tex)
  //  원본 좌표: 앞이 −z · 바퀴 가운데 y 30.2 · z −63.9(앞) / 129.0(뒤) · 타이어 반지름 25.7 · 휠 반지름 약 20
  urus: {
    title: 'Lamborghini Urus 2018', author: 'Kai Xiang (kirikom9000)', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/lamborghini-urus-2018-32964087f5d24c3e90482724ddfc2fef',
    rot: 180, wb: 2.4, wheelAuto: true,
    tex: {
      mat: /^(wheellight|body)$/,
      f: ({ m, col, uv, c }) => {
        const lum = (col[0] + col[1] + col[2]) / 3, yellow = col[0] > 200 && col[1] > 160 && col[2] < 90;
        if (m === 'body') {
          if (col[3] < 128) return null;   // 투명 자리 (그릴 구멍)
          if (uv[0] > 0.43 && uv[0] < 0.62 && uv[1] > 0.55 && uv[1] < 0.76) return null;   // 앞 방패 배지
          return yellow ? 'paint' : lum > 200 ? 'lite' : lum > 90 ? 'grey' : 'dark';
        }
        const zc = Math.abs(c[2] + 63.9) < Math.abs(c[2] - 129.0) ? -63.9 : 129.0, d = Math.hypot(c[1] - 30.2, c[2] - zc);
        if (d < 26.5 && Math.abs(c[0]) > 30) {   // 바퀴 원기둥 속
          if (yellow) return 'cal';   // 노란 캘리퍼 (차체 · 안 돎)
          if (uv[0] > 0.77 && uv[1] > 0.66 && uv[1] < 0.93) return 'cap';   // 가운데 캡 (원본 로고 — 민무늬로)
          return lum < 60 && d > 19.8 ? 'tyre' : 'rim';
        }
        if (col[0] > 200 && col[1] < 80) return 'tail';
        if (col[0] > 200 && col[1] < 170 && col[2] < 80) return 'amber';
        if (lum > 190) return c[2] < -95 ? 'hl' : 'lite';
        return lum > 90 ? 'grey' : 'dark';
      },
    },
    rules: [
      [/^body#paint$/, 'body', 0xffffff], [/#dark$/, 'gloss'], [/#grey$/, 'matte'], [/#lite$/, 'chrome', 0xc9cdd1], [/^glass$/, 'sglass', 0x3a4450],
      [/^wheellight#hl$/, 'fx.hl0', 0xfff6e8], [/^wheellight#tail$/, 'fx.tail', 0xff1e28], [/^wheellight#amber$/, 'gloss', 0x5a3410], [/^wheellight#cal$/, 'gloss'],
      [/^wheellight#tyre$/, 'tyre', 0x1e1e1f], [/^wheellight#rim$/, 'rim'], [/^wheellight#cap$/, 'rim', 0x222324],
    ],
    // 코 끝 방패 문장은 지우지 않음: 지우면 밑의 검은 문장 · 구멍이 드러남 — 텍스처 대신 차체 도색 한 색이라 무늬 없는 판으로 보임 (v42.5 확인)
    keep: KEEP(),
  },
  // 사이버트럭 (픽업 스킨): 앞이 +z · 바퀴 가운데 y −2.495 · z 0.595(뒤) / 3.855(앞) · 반지름 0.385 · 전기차라 배기 없음
  cyber: {
    title: 'Tesla Cybertruck', author: 'vasyl.yarmola', license: 'CC-BY-4.0', src: 'https://sketchfab.com/3d-models/tesla-cybertruck-936a6e7c4e6f46e1a3b270c93c8ea2ee',
    rot: 0, wb: 3.22, wheelAuto: true,
    tex: {
      mat: /^(wheel_mat|light_mat|body_mat)$/,
      f: ({ m, col, em, uv, c }) => {
        if (m === 'body_mat') return uv[0] > 0.72 && uv[1] < 0.09 ? null : 'trim';   // 뒤 번호판 글자
        if (m === 'wheel_mat') { const zc = c[2] > 2.2 ? 3.855 : 0.595; return Math.hypot(c[1] + 2.495, c[2] - zc) > 0.385 * 0.7 ? 'tyre' : 'rim'; }
        if (em[0] > 180 && em[1] < 70) return 'tail';
        if (em[0] > 200 && em[1] >= 70 && em[1] < 190) return 'amber';
        if (em[0] > 200 && em[1] > 200 && em[2] > 200) return c[2] > 4.0 ? 'hl' : 'lite';
        return 'dark';
      },
    },
    rules: [
      [/^car_paint_mat$/, 'body', 0xffffff], [/^body_mat#trim$/, 'gloss'], [/^trunk_mat$/, 'gloss'], [/^interior_mat$/, 'matte'],
      [/^glass_windows_mat$/, 'sglass', 0x3a4450], [/^glass_light_mat$/, null],
      [/^light_mat#hl$/, 'fx.hl0', 0xfff6e8], [/^light_mat#tail$/, 'fx.tail', 0xff1e28], [/^light_mat#amber$/, 'gloss', 0x5a3410], [/^light_mat#lite$/, 'chrome', 0xd8dadc], [/^light_mat#dark$/, 'gloss', 0x0b0b0c],
      [/^wheel_mat#tyre$/, 'tyre', 0x1e1e1f], [/^wheel_mat#rim$/, 'rim'],
    ],
    keep: KEEP({ tyre: [2400, 100] }),   // 굵은 오프로드 타이어 무늬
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
    if (r[1] === undefined || r[1] === null) { r[1] = AUTO[mn] === undefined ? 0x808080 : AUTO[mn]; r.auto = 1; }   // 색을 비운 묶음: 삼각형마다 뽑은 텍스처 색(tex)이 있으면 그것
    return (MAT[mn] = r);
  };

  // 텍스처 픽셀 (tex 용) — 없으면 null · 색 뽑기는 UV 를 0~1 로 감아 가장 가까운 픽셀
  const TXC = new Map();
  const texPx = async (tx) => { if (!tx || !sharp) return null; if (TXC.has(tx)) return TXC.get(tx); const { data, info } = await sharp(Buffer.from(tx.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const r = { d: data, w: info.width, h: info.height }; TXC.set(tx, r); return r; };
  const texAt = (I, uv) => { if (!I) return [0, 0, 0, 255]; const x = Math.min(I.w - 1, Math.floor((((uv[0] % 1) + 1) % 1) * I.w)), y = Math.min(I.h - 1, Math.floor((((uv[1] % 1) + 1) % 1) * I.h)), o = (y * I.w + x) * 4; return [I.d[o], I.d[o + 1], I.d[o + 2], I.d[o + 3]]; };   // [r, g, b, 알파]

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
      // v42.5 tex: 텍스처 한 장(아틀라스)에 도색 · 장식 · 램프 · 바퀴가 같이 든 모델(URUS · 사이버트럭) — 삼각형 가운데 UV 의 텍스처 색(+ 발광 색)을 뽑아
      //  CAR.tex.f({ m 재질, col [r,g,b,알파] 0~255 sRGB, em 발광 색, uv, c 원본 좌표 가운데 }) 가 돌려준 이름을 「재질#이름」으로 (null = 버림) · 색을 비운 규칙이면 뽑은 색을 정점 색으로
      const TX = CAR.tex && CAR.tex.mat.test(mn) ? { b: await texPx(pr.getMaterial().getBaseColorTexture()), e: await texPx(pr.getMaterial().getEmissiveTexture()), uv: pr.getAttribute('TEXCOORD_0') } : null;
      if (!TX && !matOf(mn)[0]) { dropped += cnt / 3; continue; }
      const P = [], N = [], e = [0, 0, 0];
      for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, e); P.push(mulP(W, e)); if (nor) { nor.getElement(i, e); N.push(mulN(W, e)); } }
      for (let i = 0; i < cnt; i += 3) {
        const ia = idx ? idx.getScalar(i) : i, ib = idx ? idx.getScalar(i + 1) : i + 1, ic = idx ? idx.getScalar(i + 2) : i + 2;
        let a = P[ia], b = P[ib], c = P[ic]; const fn = cross(sub(b, a), sub(c, a)); if (len(fn) < 1e-12) continue;
        if (nor) { const vn = [N[ia][0] + N[ib][0] + N[ic][0], N[ia][1] + N[ib][1] + N[ic][1], N[ia][2] + N[ib][2] + N[ic][2]]; if (dot(fn, vn) < 0) { const t = b; b = c; c = t; flipped++; } }
        if (CAR.flipMat && CAR.flipMat.test(mn)) { const t = b; b = c; c = t; }   // v42.4 원본 법선이 거꾸로(안쪽)인 재질 — 앞면만 그리면 바깥면이 사라짐 (REVUELTO 왼쪽 휠)
        if (CAR.cut && CAR.cut.node.test(node.getName()) && CAR.cut.t([(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3])) { dropped++; continue; }   // v42.5 cut: 노드의 일부만 버림 (원본 좌표 · 상자 · 길이 계산 전에)
        if (TX) {
          const u = [0, 0], uv = [0, 0]; for (const v of [ia, ib, ic]) { TX.uv.getElement(v, u); uv[0] += u[0] / 3; uv[1] += u[1] / 3; }
          const col = texAt(TX.b, uv), em = texAt(TX.e, uv), cc = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
          const nm = CAR.tex.f({ m: mn, col, em, uv, c: cc }); if (nm === null) { dropped++; continue; }
          T.push({ p: [a, b, c], m: mn + '#' + nm, w: wg, nd: node.getName(), col: (col[0] << 16) | (col[1] << 8) | col[2] }); continue;
        }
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

  // ---------- 2b. 면 방향을 보이는 쪽으로 (CAR.orient · v42.51) ----------
  //  원본 법선이 안쪽을 보는 모델(COUNTACH 둘 — 양면 재질이라 원본에선 안 보임)은 법선 쪽으로 감기를 맞추면 바깥면이 빠져 구멍 · 그 뒤 판이 보였음
  //  삼각형 가운데에서 양쪽 반구로 광선 48 개를 쏴(유리는 지나감) 밖으로 더 많이 빠지는 쪽을 앞면으로 · 양쪽 다 잘 보이는 얇은 판(날개 · 날 · 루버)은 뒷면을 하나 더
  //  양쪽 다 막힌 속 부품은 원본 법선대로 둠
  if (CAR.orient) {
    const face = (p) => nrm(cross(sub(p[1], p[0]), sub(p[2], p[0]))), cen = (p) => [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3];
    const kOf = (t) => matOf(t.m)[0], occ = T.filter((t) => kOf(t) !== 'sglass'), nO = occ.length, TV = new Float32Array(nO * 9);
    occ.forEach((t, i) => { for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) TV[i * 9 + j * 3 + k] = t.p[j][k]; });
    // BVH (가운데 기준 가장 긴 축 중앙값으로 나눔 · 잎 4 개)
    const ord = new Int32Array(nO).map((_, i) => i), CE = new Float32Array(nO * 3);
    for (let i = 0; i < nO; i++) for (let k = 0; k < 3; k++) CE[i * 3 + k] = (TV[i * 9 + k] + TV[i * 9 + 3 + k] + TV[i * 9 + 6 + k]) / 3;
    const NB = [], NL = [], NR = [], NS = [], NC = [];   // 상자 · 왼쪽 · 오른쪽 자식(잎이면 -1) · 시작 · 개수
    const build = (s, e) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let i = s; i < e; i++) { const o = ord[i] * 9; for (let j = 0; j < 9; j++) { const k = j % 3, v = TV[o + j]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } }
      const id = NC.length; NB.push(...b); NL.push(-1); NR.push(-1); NS.push(s); NC.push(e - s);
      if (e - s <= 4) return id;
      const ax = [0, 1, 2].sort((x, y) => (b[y + 3] - b[y]) - (b[x + 3] - b[x]))[0];
      const sub_ = Array.from(ord.subarray(s, e)).sort((x, y) => CE[x * 3 + ax] - CE[y * 3 + ax]); ord.set(sub_, s);
      const m = (s + e) >> 1; NL[id] = build(s, m); NR[id] = build(m, e); return id;
    };
    build(0, nO);
    const BB = Float32Array.from(NB), stack = new Int32Array(256);
    const hitTri = (o, ox, oy, oz, dx, dy, dz) => {
      const ax = TV[o], ay = TV[o + 1], az = TV[o + 2], e1x = TV[o + 3] - ax, e1y = TV[o + 4] - ay, e1z = TV[o + 5] - az, e2x = TV[o + 6] - ax, e2y = TV[o + 7] - ay, e2z = TV[o + 8] - az;
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-12 && det < 1e-12) return false;
      const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) return false;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) return false;
      return (e2x * qx + e2y * qy + e2z * qz) * inv > 1e-5;
    };
    const blocked = (ox, oy, oz, dx, dy, dz) => {
      const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0; stack[sp++] = 0;
      while (sp) {
        const nd = stack[--sp], b = nd * 6;
        let t0 = ((ix >= 0 ? BB[b] : BB[b + 3]) - ox) * ix, t1 = ((ix >= 0 ? BB[b + 3] : BB[b]) - ox) * ix;
        const ty0 = ((iy >= 0 ? BB[b + 1] : BB[b + 4]) - oy) * iy, ty1 = ((iy >= 0 ? BB[b + 4] : BB[b + 1]) - oy) * iy;
        if (ty0 > t0) t0 = ty0; if (ty1 < t1) t1 = ty1;
        const tz0 = ((iz >= 0 ? BB[b + 2] : BB[b + 5]) - oz) * iz, tz1 = ((iz >= 0 ? BB[b + 5] : BB[b + 2]) - oz) * iz;
        if (tz0 > t0) t0 = tz0; if (tz1 < t1) t1 = tz1;
        if (t1 < 0 || t0 > t1) continue;
        if (NL[nd] < 0) { for (let i = NS[nd], e = i + NC[nd]; i < e; i++) if (hitTri(ord[i] * 9, ox, oy, oz, dx, dy, dz)) return true; continue; }
        stack[sp++] = NL[nd]; stack[sp++] = NR[nd];
      }
      return false;
    };
    const K = 48, DIR = []; for (let i = 0; i < K; i++) { const y = 1 - (2 * i + 1) / K, r = Math.sqrt(1 - y * y), a = i * 2.39996323; DIR.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
    let nf = 0, nd2 = 0, nk = 0; const add = [];
    for (const t of T) {
      const p = t.p, n = face(p), c = cen(p); let ep = 0, cp = 0, em = 0, cm = 0;
      for (const d of DIR) {
        const s = dot(d, n); if (s > -0.15 && s < 0.15) continue; const sg = s > 0 ? 1 : -1;
        const o = [c[0] + n[0] * sg * 0.0015, c[1] + n[1] * sg * 0.0015, c[2] + n[2] * sg * 0.0015];
        const esc = !blocked(o[0], o[1], o[2], d[0] || 1e-9, d[1] || 1e-9, d[2] || 1e-9);
        if (sg > 0) { cp++; ep += esc; } else { cm++; em += esc; }
      }
      const fp = cp ? ep / cp : 0, fm = cm ? em / cm : 0;
      if (Math.max(fp, fm) < 0.04) { nk++; continue; }   // 양쪽 다 막힘 — 원본 법선대로
      if (fm > fp + 0.04) { t.p = [p[0], p[2], p[1]]; nf++; }
      if (Math.min(fp, fm) >= 0.2) { add.push(Object.assign({}, t, { p: [t.p[0], t.p[2], t.p[1]], bk: 1 })); nd2++; }
    }
    T.push(...add);
    console.log(`면 방향(광선): 뒤집음 ${nf} · 양면 더함 ${nd2} · 막혀서 그대로 ${nk} (유리 빼고 가림 ${nO})`);
  }

  // ---------- 3. 묶음 나누기 ----------
  const groups = {}; const put = (k, p, col, bk) => (groups[k] || (groups[k] = [])).push({ p, c: col, bk });
  const face = (p) => nrm(cross(sub(p[1], p[0]), sub(p[2], p[0]))), cen = (p) => [(p[0][0] + p[1][0] + p[2][0]) / 3, (p[0][1] + p[1][1] + p[2][1]) / 3, (p[0][2] + p[1][2] + p[2][2]) / 3];
  const EXH = [];
  // 찾기 도움: LDBOX="x0,y0,z0,x1,y1,z1" (게임 좌표) 이면 가운데가 그 상자 안인 삼각형을 노드 · 재질별로 세어 보여 줌 (지울 조각 찾기)
  if (process.env.LDBOX) { const b = process.env.LDBOX.split(',').map(Number), cnt = {}; for (const t of T) { const c = cen(t.p); if (c[0] > b[0] && c[1] > b[1] && c[2] > b[2] && c[0] < b[3] && c[1] < b[4] && c[2] < b[5]) cnt[t.nd + ' · ' + t.m] = (cnt[t.nd + ' · ' + t.m] || 0) + 1; } console.log('LDBOX', cnt); }
  for (const t of T) {
    const [k, col0, opt] = matOf(t.m), col = MAT[t.m].auto && t.col !== undefined ? t.col : col0;
    if (opt.exh) EXH.push(t);
    if (t.w) {   // 바퀴: 왼쪽 앞 · 뒤 하나씩만 (바퀴 가운데 기준)
      if (CAR.wheelX.includes(t.w)) continue;
      const W = t.w === CAR.wheelL.F ? WF : WR, tag = t.w === CAR.wheelL.F ? 'F' : 'R';
      put((k === 'tyre' ? 'wheel' : 'rim') + tag, t.p.map((q) => sub(q, W.c)), col, t.bk); continue;
    }
    const f = (CAR.fx || []).find((F) => (F.mat === undefined || F.mat === t.m) && (!F.node || F.node.test(t.nd)) && F.t(cen(t.p), face(t.p), B));
    if (f) { if (f.k) put(f.k, t.p, f.col, t.bk); continue; }   // k 가 없으면 버림
    put(k, t.p, col, t.bk);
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
  // 찾기 도움: LDEXH="x0,y0,z0,x1,y1,z1" 면 그 상자 안 삼각형을 재질마다 이어진 조각으로 나눠 4~20 cm 조각의 상자를 보여 줌 (배기구 끝 찾기)
  if (process.env.LDEXH) { const b = process.env.LDEXH.split(',').map(Number), by = {}; for (const t of T) { if (t.w) continue; const c = cen(t.p); if (c[0] > b[0] && c[1] > b[1] && c[2] > b[2] && c[0] < b[3] && c[1] < b[4] && c[2] < b[5]) (by[t.m] || (by[t.m] = [])).push(t); }
    for (const m in by) for (const x of boxes(by[m])) { const w = x[3] - x[0], h = x[4] - x[1]; if (w > (+process.env.LDEXHMIN || 0.04) && h > (+process.env.LDEXHMIN || 0.04) && w < (+process.env.LDEXHMAX || 0.2) && h < (+process.env.LDEXHMAX || 0.2)) console.log('LDEXH', m, x.map((v) => v.toFixed(3)).join(',')); } }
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
      const k = Math.round(q[0] * 1e4) + ',' + Math.round(q[1] * 1e4) + ',' + Math.round(q[2] * 1e4) + (loose ? '' : ',' + t.c) + (t.bk ? 'b' : '');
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
