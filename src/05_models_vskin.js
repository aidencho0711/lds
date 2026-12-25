// ============================================================
// 05_models_vskin.js — 차량 스킨 모델 + 목록 (상점 차량 뽑기·교환소)
//  · 승용차(세단) 스킨: 스포츠카(스트라이커 GT, 미드십 쿠페) · 럭셔리카(엠버서더 L, 3박스 세단) · 하이퍼카(펄스 X9, 캐노피 쿠페)
//    v20: 단면 로프트 차체(아래 '승용차 스킨' 설명) — 너무 둥글지도 각지지도 않게, 유리는 필러로 나눔
//  · 오토바이 스킨: 레이서 R(앞 카울) · 크루저(크롬·물방울 탱크) / 말 스킨: 백마 · 흑마(금장 마구)
//  · 실제 자동차 회사의 이름·로고·디자인은 쓰지 않는다 (모양은 일반적인 장르 특징만)
//  · 좌석·핸들 위치·물리는 원래 차종과 같다 (스킨은 겉모습만) → 운전 자세·탑승·충돌이 그대로 맞는다
// ============================================================
const VSKINS = {
  sedan_gt_red: { veh: 'sedan', cls: 'sport', name: '스트라이커 GT · 레이싱 레드', rar: 4, price: 30, paint: 0xc4161c, accent: 0xffffff },
  sedan_gt_yellow: { veh: 'sedan', cls: 'sport', name: '스트라이커 GT · 선셋 옐로', rar: 4, price: 30, paint: 0xf2b705, accent: 0x111111 },
  sedan_lux_black: { veh: 'sedan', cls: 'lux', name: '엠버서더 L · 블랙 오닉스', rar: 4, price: 30, paint: 0x0e1013, roof: 0x0e1013 },
  sedan_lux_gold: { veh: 'sedan', cls: 'lux', name: '엠버서더 L · 샴페인 골드', rar: 4, price: 30, paint: 0xbfa36a, roof: 0x2a2622 },
  sedan_hyper_green: { veh: 'sedan', cls: 'hyper', name: '펄스 X9 · 네온 그린', rar: 5, price: 50, paint: 0x2fd35a, glow: 0x6dff8e, carbon: 0x16181a },
  sedan_hyper_white: { veh: 'sedan', cls: 'hyper', name: '펄스 X9 · 화이트 카본', rar: 5, price: 50, paint: 0xeeeeee, glow: 0x46c8ff, carbon: 0x16181a },
  moto_racer_blue: { veh: 'moto', cls: 'racer', name: '레이서 R · 블루', rar: 3, price: 15, paint: 0x1d4fd8, paint2: 0xf2f2f2 },
  moto_cruiser_black: { veh: 'moto', cls: 'cruiser', name: '크루저 · 블랙 크롬', rar: 3, price: 15, paint: 0x141416, paint2: 0x5a1a1a },
  horse_white: { veh: 'horse', cls: 'white', name: '백마 · 은빛 갈기', rar: 3, price: 15 },
  horse_black: { veh: 'horse', cls: 'black', name: '흑마 · 금장 마구', rar: 3, price: 15 },
  // EPSILON VEHICLE COLLECTION (v20) — 엡실론 금고(0.1%) · 교환소(차량 교환 코인 400). 기본 SUV(UAZ)에 적용, 성능은 그대로
  uaz_imperial: { veh: 'uaz', cls: 'imperial', name: 'IMPERIAL X-01', rar: 7, eps: 1, no: 'V001', box: 'eps', price: 400, eng: 'imperial', paint: 0x0b0c0f, ti: 0xa9adb3, gold: 0xc9a24a, navy: 0x141c33,
    desc: '미래의 최상위 VIP를 위해 만든 초고급 전천후 퍼포먼스 SUV. 옵시디언 블랙 · 티타늄 실버 · 임페리얼 골드 · 미드나이트 네이비' },
  sedan_aurelion: { veh: 'sedan', cls: 'aurelion', name: 'AURELION GT', rar: 9, eps: 1, no: 'V002', box: 'eps', price: 400, eng: 'aurelion', paint: 0xc9cdd3, gold: 0xd8c08a,
    pg: { nose: 2.535, tail: -2.40, sill: 0.25, shF: 0.63, shR: 0.66, split: 0.58, sY: 0.84, sT: 0.09, sZ0: 0.8, sZ1: -0.9, hood: [0.95, 2.535], deck: [-2.37, -2.07], aF: 1.33, aR: -1.33, aY: 0.33, aRr: 0.45 },
    colors: [['리퀴드 실버', 0xc9cdd3, { m: 0.92, r: 0.2 }], ['샴페인', 0xd8c08a, { m: 0.88, r: 0.24 }], ['로열 블루', 0x1d3f9a], ['보르도', 0x6a0f22], ['옵시디언', 0x15171b], ['아이보리', 0xece6d6]],
    fire: { at: [[0.124, 0.40, -2.36, 0.065], [-0.124, 0.40, -2.36, 0.065]], dir: [0, 0, -1] },   // v41.7 배기 불꽃 (금 베젤 속 이중 배기)
    desc: '낮고 날렵한 오픈 하이퍼 GT 스파이더. 리퀴드 실버와 샴페인 골드, 금빛 받침 위에서 고속에 솟아오르는 액티브 리어 윙, 유리 아래 V12' },
  pickup_titan: { veh: 'pickup', cls: 'titan', name: 'TITAN VANGUARD', rar: 7, eps: 1, no: 'V003', box: 'eps', price: 400, eng: 'titan', paint: 0x464a50, ti: 0xa9adb3, accent: 0xc46a2a,
    desc: '묵직하고 웅장한 럭셔리 오프로드. 티타늄과 건메탈, 지붕 LED 바와 비드록 휠' },
  // 크리스마스 상자 (v20, box 'xmas'): 교환소에는 없음
  moto_cruiser_xmas: { veh: 'moto', cls: 'cruiser', name: '크루저 · 캔디 레드', rar: 3, price: 15, box: 'xmas', paint: 0xc8141e, paint2: 0xf4f0e8 },
  sedan_gt_xmas: { veh: 'sedan', cls: 'sport', name: '스트라이커 GT · 홀리 그린', rar: 4, price: 30, box: 'xmas', paint: 0x1d5a33, accent: 0xc8202e },
  sedan_hyper_xmas: { veh: 'sedan', cls: 'hyper', name: '펄스 X9 · 프로스트', rar: 5, price: 50, box: 'xmas', paint: 0xe8f2f8, glow: 0x9fe8ff, carbon: 0x1a2a3a },
  uaz_sleigh: { veh: 'uaz', cls: 'sleigh', name: 'RUDOLPH EXPRESS', rar: 8, no: 'X4', box: 'xmas', price: 400, eng: 'sleigh',
    desc: '루돌프가 끄는 산타 썰매 — 달리면 루돌프가 다리를 움직이고 코가 빛나며, 썰매 날에서 금빛 가루와 방울 소리' },
  sedan_sovereign: { veh: 'sedan', cls: 'sovereign', name: 'SOVEREIGN ECLIPSE', rar: 7, eps: 1, no: 'V004', box: 'eps', price: 400, eng: 'sovereign', paint: 0x17141d, silver: 0xb9bec6,
    desc: '길고 우아한 초호화 의전 세단. 블랙 펄과 실버 투톤, 솟아오르는 보닛 장식과 이클립스 원형 등' },
  // v41 EPSILON 슈퍼카 2종 — 도색을 고를 수 있음(창고 › 차량 › 도색): colors = 기본 색 6가지(가진 사람은 무료) · 고급 도색 · 무늬는 05_models_vpaint.js
  // v42.5 ARDENTE RS → 실제 차 URUS (2026-12-25 사용자 지시 — 같은 스킨 id · 번호라 가진 사람은 그대로 · 실제 차 모델을 받기 전에는 예전 ARDENTE RS 코드 모양 05_models_vskin_ardente.js)
  uaz_ardente: { veh: 'uaz', cls: 'ardente', name: 'URUS', brand: 'Lamborghini', car: 'Urus', real: 'urus', rar: 7, eps: 1, no: 'V005', box: 'eps', price: 900000, dupCoin: 200, eng: 'ardente', paint: 0xf2c000, carbon: 0x141518, accent: 0xd21e2a,
    pg: { stX: 0.03, stW: 0.11, nose: 2.05, tail: -2.02, sill: 0.36, shF: 0.86, shR: 0.93, split: 0.92, sY: 0.61, sT: 0.3, sZ0: 0.9, sZ1: -0.95, hood: [0.95, 1.96], deck: [-1.99, -1.6], aF: 1.2, aR: -1.2, aY: 0.32, aRr: 0.38 },
    // 실제 차는 UAZ 물리 축거(2.4 m)에 맞춰 줄여 낮은 쿠페 SUV (지붕 1.31) — 좌석 0.44 (다리를 앞으로 뻗는 자세 · 04_motion.js) · 피격 상자도 낮게
    seats: [[0.38, 0.44, 0.05], [-0.38, 0.44, 0.05], [0.37, 0.38, -0.72], [-0.37, 0.38, -0.72]], wheel: [0.38, 0.88, 0.5, -0.45, 0.18], hb: [[-0.88, 0.13, -2.02, 0.88, 1.1, 2.05]],
    colors: [['볼트 옐로', 0xf2c000], ['블레이즈 오렌지', 0xff5a1f], ['애시드 라임', 0xb8d90a], ['코르사 레드', 0xc8101e], ['글레이셔 화이트', 0xeef2f5], ['미드나잇 블랙', 0x16181c]],
    fire: { at: [[0.667, 0.3, -1.84, 0.045], [0.579, 0.3, -1.88, 0.045], [-0.579, 0.3, -1.88, 0.045], [-0.667, 0.3, -1.84, 0.045]], dir: [0, 0, -1] },
    desc: '람보르기니(Lamborghini) 우루스 (2018) — 실제 차를 본뜬 3D 모델 (제작 Kai Xiang · kirikom9000 · CC BY 4.0 · 설정 › 정보에 크레딧). 슈퍼카의 얼굴을 한 SUV, 날 선 Y 램프와 노란 캘리퍼, 뒤 네 개 배기 · 트윈 터보 V8 소리 (v42.5 전에는 자체 디자인 ARDENTE RS 였던 스킨 — 가진 사람은 그대로)' },
  sedan_fulmine: { veh: 'sedan', cls: 'fulmine', name: 'FULMINE R', rar: 7, eps: 1, no: 'V006', box: 'eps', price: 400, eng: 'fulmine', paint: 0x3fd16b, carbon: 0x141518, accent: 0xd21e2a,
    pg: { nose: 2.44, tail: -2.32, sill: 0.29, shF: 0.7, shR: 0.89, split: 0.79, sY: 0.5, sT: 0.14, sZ0: 0.9, sZ1: -0.4, hood: [0.86, 2.22], deck: [-2.32, -1.5], aF: 1.33, aR: -1.33, aY: 0.33, aRr: 0.44 },
    colors: [['애시드 그린', 0x3fd16b], ['일렉트릭 블루', 0x2f8fff], ['티타늄 실버', 0xa9b3bd, { m: 0.9, r: 0.24 }], ['라바 오렌지', 0xff6a1a], ['펄 화이트', 0xf2f4f6], ['스텔스 그레이', 0x4a4f57]],
    fire: { at: [[0.095, 0.452, -2.29, 0.05], [-0.095, 0.452, -2.29, 0.05]], dir: [0, 0, -1] },   // v41.7 배기 불꽃 (가운데 칸 2구)
    desc: '번개처럼 날카로운 쐐기 차체의 오픈 슈퍼카. 롤 후프에서 이어지는 지느러미, 고정 카본 윙, 화살 세 개의 테일 램프' },
  // v41.6 실제 차: 내려받은 CC BY 모델을 구운 것 (05_models_vskin_real.js · assets/cars/765lt.bin — real: 차 데이터 id · 받기 전에는 그 차종의 기본 모양)
  //  v42.1 2인승이라 세단(4인승)에서 새 차종 2인승 세단(coupe)으로 옮김 — id 는 sedan_765lt 그대로 (가진 기록 · 도색 · 진화가 id 로 남음 · 세단 칸에 끼워 둔 것은 Eco.vlook 이 2인승 세단 칸으로)
  //  값은 일부러 터무니없이 (교환소 765,000 코인 — 엡실론 금고에서도 나옴) · 겹치면 돌려받는 코인은 값의 반이 아니라 dupCoin
  //  real: 구운 차 데이터 id (assets/cars/<real>.bin — 받기 전에는 그 차종의 기본 모양) · brand: 실제 브랜드(설명 · 크레딧용 표시)
  //  좌석: 진짜 버킷 둘(낮게 · 다리를 앞으로) · 핸들은 왼쪽(운전석 +x) · 바퀴 축 ±1.33 은 2인승 세단과 같음
  sedan_765lt: { veh: 'coupe', cls: 'longtail', name: '765LT SPIDER', brand: 'McLaren', real: '765lt', rar: 7, eps: 1, no: 'V007', box: 'eps', price: 765000, dupCoin: 200, eng: 'longtail', paint: 0xff6a00,
    pg: { nose: 2.42, tail: -2.15, sill: 0.24, shF: 0.66, shR: 0.86, split: 0.74, sY: 0.44, sT: 0.13, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.35], deck: [-2.12, -0.95], aF: 1.33, aR: -1.33, aY: 0.355, aRr: 0.43 },
    colors: [['파파야 스파크', 0xff6a00], ['볼케이노 옐로', 0xf2c200], ['실리카 화이트', 0xeef0ee], ['오닉스 블랙', 0x141517, { m: 0.55, r: 0.2 }], ['아마란스 레드', 0x8d1020], ['벨로시티 블루', 0x1f5fd6]],
    seats: [[0.3, 0.36, 0.02], [-0.3, 0.36, 0.02]], wheel: [0.3, 0.8, 0.5, -0.4, 0.17], hb: [[-0.96, 0.12, -2.15, 0.96, 0.95, 2.42]],
    fire: { at: [[0.11, 0.48, -2.14, 0.05], [-0.11, 0.48, -2.14, 0.05], [0.25, 0.48, -2.14, 0.05], [-0.25, 0.48, -2.14, 0.05]], dir: [0, 0, -1] },   // v41.7 배기 불꽃
    desc: '맥라렌(McLaren) 765LT 스파이더 — 실제 차를 본뜬 3D 모델 (제작 zizian · CC BY 4.0 · 설정 › 정보에 크레딧). 길게 늘인 롱테일 차체, 카본 앞 날개와 거대한 디퓨저, 가운데로 모인 네 개의 배기' },
  // v41.7 실제 차 여섯 (ALIEEEN 의 무료 모델 · CC BY 4.0 — assets/cars/<real>.bin): 값은 마력이나 이름에서 딴 터무니없는 숫자 · 겹치면 dupCoin
  //  car: 설명에 쓰는 실제 차 이름 · fire: 배기 불꽃 자리 { at: [[x, y, z, 반지름]], dir: 불꽃 방향 } (08_vehicle_eps_real.js — 가속 · 변속 · 가속 페달을 뗄 때)
  //  좌석 · 핸들은 구운 모델의 지붕선에서 (운전석 +x 왼쪽) — v42.1 2인승 다섯은 새 차종 2인승 세단(coupe · 진짜 버킷 둘) · 4인승 GEMERA 만 세단 (진짜 뒷좌석)
  sedan_chiron: { veh: 'coupe', cls: 'w16', name: 'CHIRON', brand: 'Bugatti', car: 'Chiron', real: 'chiron', rar: 7, eps: 1, no: 'V008', box: 'eps', price: 1500000, dupCoin: 200, eng: 'w16', paint: 0x1d4fc4,
    pg: { nose: 2.26, tail: -2.16, sill: 0.24, shF: 0.65, shR: 0.85, split: 0.73, sY: 0.43, sT: 0.13, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.17], deck: [-2.13, -0.95], aF: 1.33, aR: -1.33, aY: 0.36, aRr: 0.43 },
    colors: [['프렌치 레이싱 블루', 0x1d4fc4], ['느와르 카본', 0x15171a, { m: 0.55, r: 0.2 }], ['이탈리안 레드', 0xb3121c], ['아틀란틱 실버', 0xc8ccd2, { m: 0.7, r: 0.22 }], ['샹파뉴 골드', 0xc9a25a, { m: 0.6, r: 0.25 }], ['에메랄드 그린', 0x0f6a46]],
    seats: [[0.32, 0.33, -0.18], [-0.32, 0.33, -0.18]], wheel: [0.32, 0.77, 0.3, -0.4, 0.17], hb: [[-0.97, 0.12, -2.16, 0.97, 0.95, 2.26]],
    fire: { at: [[0.17, 0.35, -2.13, 0.055], [0.06, 0.35, -2.13, 0.055], [-0.06, 0.35, -2.13, 0.055], [-0.17, 0.35, -2.13, 0.055]], dir: [0, 0, -1] },
    desc: '부가티(Bugatti) 시롱 — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 말굽 그릴과 C자 옆선, 투톤 차체, 가운데 네 구 배기 · 쿼드 터보 W16 소리' },
  sedan_p1gtr: { veh: 'coupe', cls: 'gtr', name: 'P1 GTR', brand: 'McLaren', car: 'P1 GTR', real: 'p1gtr', rar: 7, eps: 1, no: 'V009', box: 'eps', price: 1000000, dupCoin: 200, eng: 'gtr', paint: 0xf2c200,
    pg: { nose: 2.45, tail: -2.24, sill: 0.23, shF: 0.64, shR: 0.83, split: 0.71, sY: 0.43, sT: 0.13, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.36], deck: [-2.21, -0.95], aF: 1.33, aR: -1.33, aY: 0.33, aRr: 0.41 },
    colors: [['볼케이노 옐로', 0xf2c200], ['파파야 오렌지', 0xff6a00], ['오닉스 블랙', 0x141517, { m: 0.55, r: 0.2 }], ['아이스 실버', 0xc9ced4, { m: 0.75, r: 0.22 }], ['레이싱 그린', 0x0e5a3a], ['마이애미 블루', 0x2aa7d8]],
    seats: [[0.3, 0.31, -0.18], [-0.3, 0.31, -0.18]], wheel: [0.3, 0.75, 0.3, -0.4, 0.17], hb: [[-0.9, 0.12, -2.24, 0.9, 0.92, 2.45]],
    fire: { at: [[0.089, 0.487, -2.13, 0.08], [-0.089, 0.487, -2.13, 0.08]], dir: [0, 0, -1] },
    desc: '맥라렌(McLaren) P1 GTR — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 서킷 전용 하이퍼카: 거대한 고정 윙, 넓힌 펜더, 높이 솟은 쌍둥이 배기 · 트윈 터보 V8 하이브리드 소리' },
  sedan_sesto: { veh: 'coupe', cls: 'sesto', name: 'SESTO ELEMENTO', brand: 'Lamborghini', car: 'Sesto Elemento', real: 'sesto', rar: 7, eps: 1, no: 'V010', box: 'eps', price: 666666, dupCoin: 200, eng: 'v10', paint: 0x1a1b1e,
    pg: { nose: 2.46, tail: -2.06, sill: 0.24, shF: 0.66, shR: 0.85, split: 0.74, sY: 0.44, sT: 0.13, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.37], deck: [-2.03, -0.95], aF: 1.33, aR: -1.33, aY: 0.35, aRr: 0.43 },
    colors: [['카본 블랙', 0x1a1b1e, { m: 0.35, r: 0.32 }], ['로소 마르스', 0xb0141c], ['지알로 오리온', 0xf0b400], ['비앙코 이카루스', 0xeeeeea], ['블루 세펙스', 0x1b5ad0], ['베르데 만티스', 0x6bc11f]],
    seats: [[0.3, 0.34, 0.02], [-0.3, 0.34, 0.02]], wheel: [0.3, 0.78, 0.5, -0.4, 0.17], hb: [[-0.9, 0.12, -2.06, 0.9, 0.95, 2.46]],
    fire: { at: [[0.367, 0.878, -1.96, 0.065], [-0.367, 0.878, -1.96, 0.065]], dir: [0, 0.5, -1] },
    desc: '람보르기니(Lamborghini) 세스토 엘레멘토 — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 탄소(여섯 번째 원소)로 빚은 날 선 차체, 엔진 덮개 위로 뿜는 배기 · 자연흡기 V10 소리' },
  sedan_cc850: { veh: 'coupe', cls: 'cc850', name: 'CC850', brand: 'Koenigsegg', car: 'CC850', real: 'cc850', rar: 7, eps: 1, no: 'V011', box: 'eps', price: 850000, dupCoin: 200, eng: 'kv8', paint: 0x8fb8e8,
    pg: { nose: 2.26, tail: -2.01, sill: 0.23, shF: 0.62, shR: 0.8, split: 0.69, sY: 0.41, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.17], deck: [-1.98, -0.95], aF: 1.33, aR: -1.33, aY: 0.35, aRr: 0.42 },
    colors: [['글레이셜 블루', 0x8fb8e8], ['아틱 화이트', 0xeef0ee], ['크라운 레드', 0xb0121c], ['스웨디시 옐로', 0xf2c200], ['그라파이트', 0x3b3f45, { m: 0.6, r: 0.25 }], ['카본 블랙', 0x15171a, { m: 0.35, r: 0.32 }]],
    seats: [[0.28, 0.28, 0.2], [-0.28, 0.28, 0.2]], wheel: [0.28, 0.72, 0.68, -0.4, 0.17], hb: [[-0.86, 0.12, -2.01, 0.86, 0.9, 2.26]],
    fire: { at: [[0, 0.409, -2.015, 0.1]], dir: [0, 0, -1] },
    desc: '쾨닉세그(Koenigsegg) CC850 — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 매끈한 원조 CC 의 실루엣, 다이얼 휠, 가운데 큰 배기 하나 · 트윈 터보 V8 소리' },
  sedan_gemera: { veh: 'sedan', cls: 'gemera', name: 'GEMERA', brand: 'Koenigsegg', car: 'Gemera', real: 'gemera', rar: 7, eps: 1, no: 'V012', box: 'eps', price: 1700000, dupCoin: 200, eng: 'tfg', paint: 0xe05a10,
    pg: { nose: 2.21, tail: -2.15, sill: 0.22, shF: 0.6, shR: 0.77, split: 0.67, sY: 0.4, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.12], deck: [-2.12, -0.95], aF: 1.33, aR: -1.33, aY: 0.3, aRr: 0.38 },
    colors: [['선라이즈 오렌지', 0xe05a10], ['아틱 화이트', 0xeef0ee], ['딥 블루', 0x123a8a], ['그라파이트', 0x3b3f45, { m: 0.6, r: 0.25 }], ['라임 그린', 0x7ac01f], ['카본 블랙', 0x15171a, { m: 0.35, r: 0.32 }]],
    seats: [[0.28, 0.24, 0.1], [-0.28, 0.24, 0.1], [0.28, 0.26, -0.85], [-0.28, 0.26, -0.85]], wheel: [0.28, 0.68, 0.58, -0.4, 0.17], hb: [[-0.86, 0.12, -2.15, 0.86, 0.88, 2.21]],
    fire: { at: [[0.348, 0.91, -1.39, 0.05], [-0.348, 0.91, -1.39, 0.05]], dir: [0, 1, -0.25] },
    desc: '쾨닉세그(Koenigsegg) 제메라 — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 네 사람이 진짜 좌석에 타는 메가 GT, 지붕 뒤로 하늘을 향한 배기 · 3기통 트윈 터보 + 전기 모터 소리' },
  sedan_revuelto: { veh: 'coupe', cls: 'revuelto', name: 'REVUELTO', brand: 'Lamborghini', car: 'Revuelto', real: 'revuelto', rar: 7, eps: 1, no: 'V013', box: 'eps', price: 1015000, dupCoin: 200, eng: 'v12', paint: 0xff4d10,
    pg: { nose: 2.39, tail: -2.15, sill: 0.23, shF: 0.62, shR: 0.81, split: 0.69, sY: 0.41, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.3], deck: [-2.12, -0.95], aF: 1.33, aR: -1.33, aY: 0.33, aRr: 0.41 },
    colors: [['아란치오 아페이론', 0xff4d10], ['지알로 오리온', 0xf0b400], ['베르데 셀바지아', 0x3aa53a], ['블루 엘레오스', 0x1f5fd6], ['비앙코 모노케루스', 0xeef0ee], ['네로 아돈', 0x141517, { m: 0.55, r: 0.2 }]],
    seats: [[0.3, 0.25, 0.02], [-0.3, 0.25, 0.02]], wheel: [0.3, 0.69, 0.5, -0.4, 0.17], hb: [[-0.95, 0.12, -2.15, 0.95, 0.9, 2.39]],
    fire: { at: [[0.179, 0.775, -2.125, 0.1], [-0.179, 0.775, -2.125, 0.1]], dir: [0, 0, -1] },
    desc: '람보르기니(Lamborghini) 레부엘토 — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). Y자 램프와 날 선 쐐기 차체, 높이 앉은 육각 쌍둥이 배기 · 자연흡기 V12 하이브리드 소리' },
  // ---- v42.5 실제 차 여덟 (V014~V021 · 모두 CC BY 4.0 · 크레딧 설정 › 정보) — 2인승 다섯은 2인승 세단 · GHOST · 911 TURBO 는 세단(4인승) · CYBERTRUCK 은 픽업트럭
  coupe_countach: { veh: 'coupe', cls: 'lpi', name: 'COUNTACH LPI 800-4', brand: 'Lamborghini', car: 'Countach LPI 800-4', real: 'countach', rar: 7, eps: 1, no: 'V014', box: 'eps', price: 1280000, dupCoin: 200, eng: 'lpi', paint: 0xeef0ee,
    pg: { nose: 2.32, tail: -2.12, sill: 0.21, shF: 0.72, shR: 0.8, split: 0.65, sY: 0.46, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.23], deck: [-2.09, -0.95], aF: 1.33, aR: -1.33, aY: 0.3, aRr: 0.36 },
    colors: [['비앙코 시데랄레', 0xeef0ee], ['블루 코스모스', 0x2a4fa8], ['지알로 오리온', 0xf0b400], ['로쏘 마르스', 0xb0101a], ['베르데 시칠리아', 0x2f7a3e], ['네로 마이아', 0x121315, { m: 0.55, r: 0.2 }]],
    seats: [[0.29, 0.18, -0.02], [-0.29, 0.18, -0.02]], wheel: [0.29, 0.62, 0.44, -0.4, 0.16], hb: [[-0.92, 0.12, -2.12, 0.92, 0.82, 2.32]],
    fire: { at: [[0.193, 0.39, -2.06, 0.045], [0.093, 0.39, -2.07, 0.045], [-0.093, 0.39, -2.07, 0.045], [-0.193, 0.39, -2.06, 0.045]], dir: [0, 0, -1] },
    desc: '람보르기니(Lamborghini) 카운타크 LPI 800-4 — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 1970년대 쐐기를 다시 그린 낮은 차체, 육각 테일램프와 가운데 네 개 배기 · 자연흡기 V12 하이브리드 소리' },
  coupe_countachse: { veh: 'coupe', cls: 'lpise', name: 'COUNTACH SE', brand: 'Lamborghini', car: 'Countach', real: 'countachse', rar: 7, eps: 1, no: 'V015', box: 'eps', price: 1340000, dupCoin: 200, eng: 'lpi', paint: 0x86596a,
    pg: { nose: 2.38, tail: -2.28, sill: 0.21, shF: 0.7, shR: 0.75, split: 0.65, sY: 0.45, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.29], deck: [-2.25, -0.95], aF: 1.33, aR: -1.33, aY: 0.3, aRr: 0.36 },
    colors: [['로사 마우브', 0x86596a], ['일렉트릭 시안', 0x00b8c8], ['라벤더', 0xa878c0], ['피치 코랄', 0xf08a6a], ['미드나잇', 0x1a1d24], ['카본 블랙', 0x15171a, { m: 0.35, r: 0.32 }]],
    seats: [[0.29, 0.18, -0.02], [-0.29, 0.18, -0.02]], wheel: [0.29, 0.62, 0.44, -0.4, 0.16], hb: [[-0.95, 0.12, -2.28, 0.95, 0.82, 2.38]],
    fire: { at: [[0.05, 0.39, -2.06, 0.045], [-0.05, 0.39, -2.06, 0.045]], dir: [0, 0, -1] },
    desc: '람보르기니(Lamborghini) 카운타크 — 실제 차를 본뜬 3D 모델에 제작자가 입힌 특별 리버리와 큰 날개 (원본 「Free Lamborghini countach SE」 · 제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 청록 · 분홍 · 복숭아 조각과 금 장식, 가운데 쌍둥이 배기 · V12 하이브리드 소리' },
  coupe_gallardo: { veh: 'coupe', cls: 'gallardo', name: 'GALLARDO', brand: 'Lamborghini', car: 'Gallardo', real: 'gallardo', rar: 7, eps: 1, no: 'V016', box: 'eps', price: 520000, dupCoin: 200, eng: 'v10', paint: 0xf2c200,
    pg: { nose: 2.37, tail: -2.11, sill: 0.14, shF: 0.84, shR: 0.92, split: 0.81, sY: 0.49, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.28], deck: [-2.08, -0.95], aF: 1.33, aR: -1.33, aY: 0.34, aRr: 0.4 },
    colors: [['지알로 미다스', 0xf2c200], ['아란치오 보레알리스', 0xff6a00], ['베르데 이타카', 0x2f8a3a], ['블루 칼레도니아', 0x1f4fb0], ['비앙코 카노푸스', 0xeef0ee], ['네로 노크티스', 0x121315, { m: 0.55, r: 0.2 }]],
    seats: [[0.31, 0.32, -0.1], [-0.31, 0.32, -0.1]], wheel: [0.31, 0.76, 0.36, -0.4, 0.17], hb: [[-1.0, 0.12, -2.11, 1.0, 1.0, 2.37]],
    fire: { at: [[0.607, 0.4, -2.07, 0.08], [-0.607, 0.4, -2.07, 0.08]], dir: [0, 0, -1] },
    desc: '람보르기니(Lamborghini) 가야르도 (2004) — 실제 차를 본뜬 3D 모델 (제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 각진 쐐기 차체와 유리 아래 엔진, 양쪽 굵은 배기 · 자연흡기 V10 소리' },
  coupe_gdrift: { veh: 'coupe', cls: 'gdrift', name: 'GALLARDO DRIFT', brand: 'Lamborghini', car: 'Gallardo', real: 'tokyo', rar: 7, eps: 1, no: 'V017', box: 'eps', price: 610000, dupCoin: 200, eng: 'tv10', paint: 0x4a4d52,
    pg: { nose: 2.43, tail: -2.26, sill: 0.11, shF: 0.79, shR: 0.87, split: 0.76, sY: 0.45, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.34], deck: [-2.23, -0.95], aF: 1.33, aR: -1.33, aY: 0.34, aRr: 0.4 },
    colors: [['건메탈 그레이', 0x4a4d52, { m: 0.9, r: 0.24 }], ['캔디 레드', 0xd0102a], ['미드나잇 퍼플', 0x3a1a5a], ['펄 화이트', 0xf0f0ec], ['일렉트릭 블루', 0x1a5ad8], ['매트 블랙', 0x18191b, { m: 0.2, r: 0.7 }]],
    seats: [[0.31, 0.31, -0.1], [-0.31, 0.31, -0.1]], wheel: [0.31, 0.75, 0.36, -0.4, 0.17], hb: [[-1.0, 0.12, -2.26, 1.0, 0.98, 2.43]],
    fire: { at: [[0.637, 0.651, -2.075, 0.07], [-0.637, 0.651, -2.075, 0.07]], dir: [0, 0, -1] },
    desc: '람보르기니(Lamborghini) 가야르도를 드리프트용으로 꾸민 3D 모델 (원본 「Free Lamborghini Gallardo Tokyo Drift」 · 제작 ALIEEEN · CC BY 4.0 · 설정 › 정보에 크레딧). 큰 뒷날개와 흰 앞 · 검은 뒤 휠, 금빛 앞 립 · 터보를 단 V10 소리' },
  coupe_c8: { veh: 'coupe', cls: 'c8', name: 'CORVETTE C8', brand: 'Chevrolet', car: 'Corvette C8 Stingray', real: 'corvette', rar: 7, eps: 1, no: 'V018', box: 'eps', price: 380000, dupCoin: 200, eng: 'lt2', paint: 0xc1281a,
    pg: { nose: 2.34, tail: -2.19, sill: 0.12, shF: 0.75, shR: 0.91, split: 0.76, sY: 0.44, sT: 0.12, sZ0: 0.95, sZ1: -0.75, hood: [0.95, 2.25], deck: [-2.16, -0.95], aF: 1.33, aR: -1.33, aY: 0.32, aRr: 0.38 },
    colors: [['토치 레드', 0xc1281a], ['악셀레이트 옐로', 0xf2c000], ['래피드 블루', 0x1f6fd6], ['아크틱 화이트', 0xeef0ee], ['엘크하트 레이크 블루', 0x24427e], ['블랙', 0x121315, { m: 0.55, r: 0.2 }]],
    seats: [[0.32, 0.29, -0.05], [-0.32, 0.29, -0.05]], wheel: [0.32, 0.73, 0.4, -0.4, 0.17], hb: [[-1.0, 0.12, -2.19, 1.0, 0.95, 2.34]],
    fire: { at: [[0.773, 0.281, -2.0, 0.05], [0.663, 0.28, -2.04, 0.05], [-0.663, 0.28, -2.04, 0.05], [-0.773, 0.281, -2.0, 0.05]], dir: [0, 0, -1] },
    desc: '쉐보레(Chevrolet) 콜벳 C8 스팅레이 (2019) — 실제 차를 본뜬 3D 모델 (제작 Haris3D · Hari Prasath R · CC BY 4.0 · 설정 › 정보에 크레딧). 처음으로 엔진을 운전석 뒤에 얹은 콜벳, 유리 아래 보이는 엔진과 네 개 배기 · 둥둥 울리는 V8 소리' },
  sedan_ghost: { veh: 'sedan', cls: 'ghost', name: 'GHOST', brand: 'Rolls-Royce', car: 'Ghost', real: 'ghost', rar: 7, eps: 1, no: 'V019', box: 'eps', price: 1100000, dupCoin: 200, eng: 'ghost', paint: 0x0e1013,
    pg: { nose: 2.07, tail: -2.3, sill: 0.18, shF: 0.81, shR: 0.83, split: 0.85, sY: 0.49, sT: 0.12, sZ0: 0.95, sZ1: -1.3, hood: [0.75, 1.98], deck: [-2.27, -1.75], aF: 1.33, aR: -1.33, aY: 0.3, aRr: 0.36 },
    colors: [['다이아몬드 블랙', 0x0e1013, { m: 0.55, r: 0.2 }], ['잉글리시 화이트', 0xeeeee8], ['살라만카 블루', 0x14213d], ['쥬빌리 실버', 0xb8bcc2, { m: 0.9, r: 0.24 }], ['버건디', 0x4a0f18], ['다크 에메랄드', 0x0f3a2a]],
    seats: [[0.33, 0.36, 0.1], [-0.33, 0.36, 0.1], [0.33, 0.3, -0.82], [-0.33, 0.3, -0.82]], wheel: [0.33, 0.8, 0.55, -0.45, 0.17], hb: [[-0.86, 0.12, -2.3, 0.86, 1.05, 2.07]],
    desc: '롤스로이스(Rolls-Royce) 고스트 — 실제 차를 본뜬 3D 모델 (제작 kurojishi · CC BY 4.0 · 설정 › 정보에 크레딧). 네 사람이 타는 길고 조용한 플래그십 세단, 큰 판 그릴과 은빛 보닛 · 거의 들리지 않는 V12 소리 (배기 불꽃 없음)' },
  sedan_930: { veh: 'sedan', cls: 'p930', name: '911 TURBO', brand: 'Porsche', car: '911 Turbo (930)', real: 'p911', rar: 7, eps: 1, no: 'V020', box: 'eps', price: 450000, dupCoin: 200, eng: 'flat6', paint: 0x585554,
    pg: { nose: 2.39, tail: -2.61, sill: 0.24, shF: 0.9, shR: 0.9, split: 0.94, sY: 0.57, sT: 0.12, sZ0: 0.95, sZ1: -1.3, hood: [0.95, 2.3], deck: [-2.58, -1.6], aF: 1.33, aR: -1.33, aY: 0.37, aRr: 0.43 },
    colors: [['슬레이트 그레이', 0x585554], ['그랑프리 화이트', 0xeeeee8], ['인디언 레드', 0xb0141a], ['미노 블루', 0x2a4f8a], ['플래티넘 실버', 0xb8bcc2, { m: 0.9, r: 0.24 }], ['블랙', 0x121315, { m: 0.55, r: 0.2 }]],
    seats: [[0.36, 0.48, 0.0], [-0.36, 0.48, 0.0], [0.33, 0.5, -0.85], [-0.33, 0.5, -0.85]], wheel: [0.36, 0.92, 0.45, -0.45, 0.17], hb: [[-0.95, 0.12, -2.61, 0.95, 1.25, 2.39]],
    fire: { at: [[0.59, 0.33, -2.49, 0.045]], dir: [0, 0, -1] },
    desc: '포르쉐(Porsche) 911 터보 (930 · 1975) — 실제 차를 본뜬 3D 모델 (제작 Lionsharp Studios · CC BY 4.0 · 설정 › 정보에 크레딧). 넓은 뒤 펜더와 고래 꼬리 날개의 고전 터보, 뒤에 작은 좌석 둘 · 휘파람 부는 수평대향 6기통 터보 소리' },
  pickup_cyber: { veh: 'pickup', cls: 'cyber', name: 'CYBERTRUCK', brand: 'Tesla', car: 'Cybertruck', real: 'cyber', rar: 7, eps: 1, no: 'V021', box: 'eps', price: 999999, dupCoin: 200, eng: 'cyber', ev: 1, paint: 0xc3c7c8,
    pg: { nose: 2.35, tail: -2.59, sill: 0.47, shF: 1.21, shR: 1.28, split: 1.11, sY: 0.84, sT: 0.12, sZ0: 1.2, sZ1: -1.2, hood: [1.75, 2.26], deck: [-2.56, -0.95], aF: 1.61, aR: -1.61, aY: 0.38, aRr: 0.44 },
    colors: [['스테인리스', 0xc3c7c8, { m: 0.95, r: 0.38 }], ['새틴 블랙', 0x1a1b1d, { m: 0.3, r: 0.5 }], ['아크틱 화이트', 0xeef0ee], ['매트 아미 그린', 0x4b5233, { m: 0.2, r: 0.7 }], ['레이싱 레드', 0xc4161c], ['블루 스틸', 0x3a5a7a, { m: 0.9, r: 0.24 }]],
    // 네 자리 모두 실내 (뒷자리는 적재함이 아니라 2열 · 04_motion.js 픽업 2~3번 자리 자세) · 앞자리도 0.6 아래라 다리를 앞으로 뻗음 (바닥 밑으로 다리가 나오지 않게)
    seats: [[0.42, 0.57, 0.45], [-0.42, 0.57, 0.45], [0.42, 0.56, -0.48], [-0.42, 0.56, -0.48]], wheel: [0.42, 1.01, 0.9, -0.5, 0.18], hb: [[-0.95, 0.14, -2.59, 0.95, 1.4, 2.35]],
    desc: '테슬라(Tesla) 사이버트럭 — 실제 차를 본뜬 3D 모델 (제작 vasyl.yarmola · CC BY 4.0 · 설정 › 정보에 크레딧). 꺾인 스테인리스 판 차체와 앞뒤를 가로지르는 빛 띠, 덮인 적재함 · 기어 없이 차오르는 전기 모터 소리 (배기 불꽃 없음)' },
};
// v41.1 도색: 옛 차량 스킨(스트라이커 GT · 펄스 X9 · 엠버서더 L · SOVEREIGN · IMPERIAL · TITAN)에도 기본 색 6가지 — 첫째 = 원래 색 (정점 색으로 구운 차체를 05_models_veh.js splitPaint 가 body 로 옮김)
//  같은 모델의 다른 스킨 색(레이싱 레드 ↔ 선셋 옐로 등)은 서로 넣지 않음 — 그 스킨을 따로 모으는 뜻이 남게 · pm = 원래 차체 재질 값(광택 · 도장) · pg = 무늬 자리
//  산타 썰매(RUDOLPH EXPRESS)는 도색 없음 (칠기 썰매 · 루돌프)
(() => {
  const GL = { m: 0.55, r: 0.2 }, PT = { m: 0.42, r: 0.36 }, SIL = { m: 0.9, r: 0.24 };
  const fam = (own, ext, pm) => { for (const id in own) Object.assign(VSKINS[id], { colors: [own[id], ...ext], pm }); };
  fam({ sedan_gt_red: ['레이싱 레드', 0xc4161c], sedan_gt_yellow: ['선셋 옐로', 0xf2b705], sedan_gt_xmas: ['홀리 그린', 0x1d5a33] },
    [['아틱 화이트', 0xeef0f2], ['플래티넘 실버', 0xaab2bb, SIL], ['건메탈 그레이', 0x3b3f45], ['딥 블루', 0x163a8a], ['미드나잇 블랙', 0x121316]], GL);
  fam({ sedan_hyper_green: ['네온 그린', 0x2fd35a], sedan_hyper_white: ['화이트 카본', 0xeeeeee], sedan_hyper_xmas: ['프로스트', 0xe8f2f8] },
    [['일렉트릭 블루', 0x1f6bff], ['플라즈마 오렌지', 0xff6a14], ['마그마 레드', 0xc8101e], ['사이버 퍼플', 0x6a2fd0], ['스텔스 블랙', 0x141518]], GL);
  fam({ sedan_lux_black: ['블랙 오닉스', 0x0e1013], sedan_lux_gold: ['샴페인 골드', 0xbfa36a] },
    [['아이보리 펄', 0xe9e4d8], ['사파이어 블루', 0x1b2c5a], ['버건디', 0x5a1020], ['브리티시 그린', 0x153a2a], ['플래티넘 실버', 0xb8bcc2, SIL]], GL);
  fam({ sedan_sovereign: ['블랙 펄', 0x17141d] }, [['미드나잇 사파이어', 0x15204a], ['옥스블러드', 0x40101a], ['에메랄드 나이트', 0x0f3026], ['펄 화이트', 0xe9e7e1], ['샴페인 골드', 0xc2ab78, { m: 0.88, r: 0.26 }]], GL);
  fam({ uaz_imperial: ['옵시디언 블랙', 0x0b0c0f] }, [['미드나이트 네이비', 0x18213d], ['티타늄 그레이', 0x6b7078, { m: 0.85, r: 0.3 }], ['펄 화이트', 0xecebe6], ['로열 버건디', 0x4a0f1c], ['포레스트 그린', 0x18352a]], GL);
  fam({ pickup_titan: ['건메탈', 0x464a50] }, [['데저트 샌드', 0xb59c72], ['올리브 드랍', 0x4b5233], ['아틱 화이트', 0xe6e8e9], ['마그마 레드', 0x8e1a17], ['미드나잇 블랙', 0x18191b]], PT);
  // 무늬 자리 (모델마다 잼 — 05_models_vpaint.js PG 설명)
  const PGS = {
    gt: { stX: 0.21, stW: 0.1, nose: 2.4, tail: -2.3, sill: 0.32, shF: 0.56, shR: 0.7, split: 0.8, sY: 0.36, sT: 0.22, sZ0: 0.95, sZ1: -0.1, hood: [1.2, 2.4], deck: [-2.3, -1.65], aF: 1.42, aR: -1.36, aY: 0.37, aRr: 0.45 },
    hyper: { stX: 0.07, stW: 0.15, nose: 2.44, tail: -2.32, sill: 0.32, shF: 0.56, shR: 0.72, split: 0.8, sY: 0.36, sT: 0.2, sZ0: 0.98, sZ1: -0.9, hood: [1.2, 2.44], deck: [-2.32, -1.6], aF: 1.45, aR: -1.38, aY: 0.38, aRr: 0.46 },
    lux: { stX: 0.07, stW: 0.15, nose: 2.4, tail: -2.36, sill: 0.36, shF: 0.86, shR: 0.9, split: 0.92, sY: 0.45, sT: 0.22, sZ0: 1.0, sZ1: -0.95, hood: [0.75, 2.4], deck: [-2.36, -1.75], aF: 1.5, aR: -1.48, aY: 0.39, aRr: 0.46 },
    sov: { stX: 0.07, stW: 0.15, nose: 2.52, tail: -2.48, sill: 0.72, shF: 0.95, shR: 0.97, split: 1.0, sY: 0.72, sT: 0.18, sZ0: 1.0, sZ1: -0.9, hood: [1.1, 2.52], deck: [-2.48, -1.95], aF: 1.55, aR: -1.42, aY: 0.36, aRr: 0.46 },
    imp: { stX: 0.07, stW: 0.15, nose: 2.22, tail: -2.18, sill: 0.55, shF: 1.1, shR: 1.15, split: 1.25, sY: 0.62, sT: 0.28, sZ0: 0.75, sZ1: -0.7, hood: [0.95, 2.22], deck: [-2.18, -2.08], aF: 1.25, aR: -1.2, aY: 0.46, aRr: 0.53 },
    titan: { stX: 0.07, stW: 0.15, nose: 2.64, tail: -2.6, sill: 0.62, shF: 1.2, shR: 1.2, split: 1.3, sY: 0.7, sT: 0.3, sZ0: 0.95, sZ1: -0.9, hood: [1.2, 2.64], deck: [-2.6, -2.45], aF: 1.62, aR: -1.6, aY: 0.47, aRr: 0.6 },
  };
  for (const [ids, k] of [[['sedan_gt_red', 'sedan_gt_yellow', 'sedan_gt_xmas'], 'gt'], [['sedan_hyper_green', 'sedan_hyper_white', 'sedan_hyper_xmas'], 'hyper'], [['sedan_lux_black', 'sedan_lux_gold'], 'lux'], [['sedan_sovereign'], 'sov'], [['uaz_imperial'], 'imp'], [['pickup_titan'], 'titan']]) for (const id of ids) VSKINS[id].pg = PGS[k];
})();
const VEH_SKIN_TYPES = { sedan: '승용차', coupe: '2인승 세단', buggy: '버기', uaz: 'SUV', pickup: '픽업트럭', moto: '오토바이', horse: '말', bike: '자전거', brdm: 'BRDM' };   // 초대규모 2부 자전거 (05_models_vskin_bike.js)   // v31 BRDM (플레어건 보급 장갑차)   // v42 버기 (아직 스킨 없음 — 창고에 기본 버기만)
const VCLS_NAME = { longtail: '롱테일 슈퍼카', w16: '쿼드 터보 하이퍼카', gtr: '서킷 하이퍼카', sesto: '카본 슈퍼카', cc850: '그랜드 하이퍼카', gemera: '4인승 메가 GT', revuelto: 'V12 하이브리드 슈퍼카', lpi: 'V12 하이브리드 쐐기', lpise: '리버리 슈퍼카', gallardo: 'V10 슈퍼카', gdrift: '드리프트 슈퍼카', c8: '미드십 스포츠카', ghost: '플래그십 리무진', p930: '클래식 터보', cyber: '전기 픽업트럭', ardente: '슈퍼 SUV', fulmine: '오픈 슈퍼카', sleigh: '산타 썰매', imperial: '럭셔리 퍼포먼스 SUV', aurelion: '하이퍼카', titan: '럭셔리 오프로드', sovereign: '초호화 세단', sport: '스포츠카', lux: '럭셔리카', hyper: '하이퍼카', racer: '오토바이', cruiser: '오토바이', white: '말', black: '말' };
(() => {
  const K = VehModels.kit, { VB, mtx, arch, side, tube, ball, wheelGeo, SEAT_C, TRIM } = K;
  // 크롬 휠 살(바퀴와 함께 돈다): 테 + 바퀴살 + 허브
  // 같은 바퀴 메시를 왼쪽·오른쪽에 쓰므로 양쪽 면에 모두 만든다
  function rimGeo(r, w, spokes, thin) {
    const vb = new VB(), c = 0xe8ecef, t = r * (thin ? 0.025 : 0.045);
    for (const sd of [1, -1]) {
      const ring = new THREE.CylinderGeometry(r * 0.66, r * 0.66, w * 0.16, 22, 1, true); ring.rotateZ(Math.PI / 2); vb.add(ring, mtx(sd * w * 0.44, 0, 0), c);
      for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2; vb.box(sd * w * 0.42, -t, -r * 0.6, sd * w * 0.53, t, r * 0.6, c, a, 0, 0); }
      const hub = new THREE.CylinderGeometry(r * 0.13, r * 0.13, 0.03, 12); hub.rotateZ(Math.PI / 2); vb.add(hub, mtx(sd * w * 0.53, 0, 0), c);
    }
    return vb.build();
  }
  const tire = (r, w) => wheelGeo(r, w, 0x222426, 0, 0x151516);
  const steering = (matte) => matte.add(new THREE.TorusGeometry(0.17, 0.025, 6, 16), mtx(0.4, 0.98, 0.42, -0.45, 0, 0), 0x111213);   // 세단과 같은 자리(운전 자세)
  // 실내 기본: 앞좌석 2 + 뒷좌석(2+2) + 대시보드. o: 좁은 쿠페 실내가 차체 밖으로 나오지 않게 (dashW 대시보드 반폭 · rearW·rearH 뒷좌석 반폭·등받이 높이)
  function interior(matte, seatC, rear = true, backH = 1.2, o = {}) {
    const dw = o.dashW || 0.8, rw = o.rearW || 0.7, rh = o.rearH || 1.02;
    for (const s of [1, -1]) { matte.box(s * 0.18, 0.4, -0.48, s * 0.62, 0.6, -0.05, seatC); matte.box(s * 0.18, 0.58, -0.56, s * 0.62, backH, -0.44, seatC, -0.2); }
    if (rear) { matte.box(-rw, 0.4, -1.42, rw, 0.6, -0.98, seatC); matte.box(-rw, 0.58, -1.5, rw, rh, -1.4, seatC, -0.22); }
    matte.box(-dw, 0.72, 0.5, dw, o.dashY || 0.9, 0.95, 0x1b1c1e);
    steering(matte);
  }

  // ============================================================
  // 승용차 스킨 (v20): 단면 로프트 차체
  //  · 차체 = 길이 방향 키 값(폭·바닥·어깨 높이·단면 지수)을 단조 3차 보간(넘침 없이 부드럽게)한 단면들을 이어 붙임
  //    단면은 초타원 — 지수 2 = 타원(너무 둥긂), 클수록 상자(너무 각짐) → 3~4로 그 사이. 바닥 쪽은 평평하게, 위로 갈수록 안쪽으로(텀블홈)
  //  · 바퀴 아치: 아치 원 안의 단면 점을 바퀴 안쪽 면까지 밀어 넣어 파고(어둡게), 아치 바깥 테두리는 살짝 부풀림(펜더)
  //  · 지붕(그린하우스)도 위쪽 반 단면 로프트. 유리는 면 분류기로 나눔: 아래 테두리 = 창틀 / 모서리 띠 = A·C 필러·지붕 옆선 /
  //    옆 = 옆 유리(B 필러 자리는 검게, 뒤쪽은 C 필러 판) / 위 = 지붕(앞뒤는 앞·뒤 유리) — 통유리로 하면 거품처럼 보임
  //  · 유리는 옅게(sglass) — 안에 탄 사람이 보여야 한다. 등화·그릴·날개·미러는 차체 표면 높이를 재서 그 위에 붙인다
  //  · 바퀴살은 바퀴 축을 중심으로 돌려 배치(제 중심에서 돌리면 한쪽에 뭉침). 회사 이름·로고·엠블럼·차명 글자는 넣지 않는다
  // ============================================================
  // 단조 3차 보간(Fritsch–Carlson): 키 [[z, 값], ...] 또는 숫자 → f(z)
  function mono(keys) {
    if (typeof keys === 'number') return () => keys;
    const n = keys.length, X = keys.map((k) => k[0]), Y = keys.map((k) => k[1]), d = [], m = [];
    if (n === 1) return () => Y[0];
    for (let i = 0; i < n - 1; i++) d.push((Y[i + 1] - Y[i]) / (X[i + 1] - X[i]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) {
      if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
      const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
      if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
    }
    return (x) => {
      if (x <= X[0]) return Y[0]; if (x >= X[n - 1]) return Y[n - 1];
      let i = 0; while (x > X[i + 1]) i++;
      const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
    };
  }
  // 차체: S = { z0, z1, hw(반폭), y0(바닥), y1(어깨·보닛·트렁크 윗면), n(단면 지수), tb(텀블홈), mid(가장 넓은 높이 비율), valley(보닛 골짜기 깊이), wheels }
  //  valley: 윗면 가운데를 낮춰 양옆 펜더 봉우리가 보닛보다 높게 — 슈퍼카다운 앞모습 (0이면 가운데가 가장 높은 둥근 지붕)
  function makeBody(S) {
    const F = { S, z0: S.z0, z1: S.z1 }, D = { n: 3.5, tb: 0.15, mid: 0.4, valley: 0 };
    for (const k of ['hw', 'y0', 'y1', 'n', 'tb', 'mid', 'valley']) F[k] = mono(S[k] === undefined ? D[k] : S[k]);
    F.sec = (z) => { const y0 = F.y0(z), y1 = F.y1(z), yc = y0 + (y1 - y0) * F.mid(z); return { hw: F.hw(z), yc, hu: y1 - yc, hl: yc - y0, n: F.n(z), tb: F.tb(z), v: F.valley(z) }; };
    const dip = (q, x, u) => { const t = x / q.hw, w = Math.max(0, 1 - t * t); return q.v * w * w * u * u; };
    // 단면 한 점: t = −π/2(바닥 가운데) → 0(옆, +x) → π/2(위 가운데) → π → 3π/2
    F.ring = (z, t) => {
      const q = F.sec(z), c = Math.cos(t), s = Math.sin(t), e = 2 / q.n, cx = q.hw * Math.sign(c) * Math.pow(Math.abs(c), e);
      if (s >= 0) { const u = Math.pow(s, e), x = cx * (1 - q.tb * u); return [x, q.yc + q.hu * u - dip(q, x, u)]; }
      return [cx, q.yc - q.hl * Math.pow(-s, e * 0.55)];   // 아래는 더 평평하게
    };
    // 윗면 높이 (z, x) · 옆면 x (z, y) — 부품을 표면에 붙일 때
    F.topY = (z, x) => {
      const q = F.sec(z), ax = Math.abs(x); let u = 0;
      for (let it = 0; it < 4; it++) { const xe = ax / (q.hw * (1 - q.tb * u)); u = xe >= 1 ? 0 : Math.pow(1 - Math.pow(xe, q.n), 1 / q.n); }
      return q.yc + q.hu * u - dip(q, x, u);
    };
    F.sideX = (z, y) => {
      const q = F.sec(z);
      if (y >= q.yc) { const u = clamp((y - q.yc) / q.hu, 0, 1), s = Math.pow(u, q.n / 2), c = Math.sqrt(Math.max(0, 1 - s * s)); return q.hw * Math.pow(c, 2 / q.n) * (1 - q.tb * u); }
      const u = clamp((q.yc - y) / q.hl, 0, 1), s = Math.pow(u, q.n / 1.1), c = Math.sqrt(Math.max(0, 1 - s * s)); return q.hw * Math.pow(c, 2 / q.n);
    };
    return F;
  }
  // 그린하우스: C = { z0, z1, wc(밑변 반폭), roof(지붕 높이), n, tb } — 밑변은 차체 윗면에 살짝 묻힘
  function makeCabin(B, C) {
    const wc = mono(C.wc), roof = mono(C.roof), n = C.n || 3, tb = C.tb === undefined ? 0.1 : C.tb;
    const base = (z) => B.topY(z, wc(z)) - 0.025;
    // v = 0(오른쪽 밑변) → 0.5(지붕 가운데) → 1(왼쪽 밑변)
    const pt = (z, v) => {
      const t = Math.PI * (1 - v), c = Math.cos(t), s = Math.sin(t), e = 2 / n, b = base(z), h = Math.max(0.003, roof(z) - b), u = Math.pow(Math.abs(s), e);
      return [wc(z) * Math.sign(c) * Math.pow(Math.abs(c), e) * (1 - tb * u), b + h * u];
    };
    return { S: C, wc, roof, base, pt };
  }
  // ---------- 격자 → 삼각형 (정점마다 색, 면마다 재질) ----------
  const _cc = new THREE.Color();
  function put(vb, p, n, hex) { vb.p.push(p[0], p[1], p[2]); vb.n.push(n[0], n[1], n[2]); _cc.setHex(hex); vb.c.push(_cc.r, _cc.g, _cc.b); }
  //  P[i][j] 점 · C[i][j] 색 · pick(i, j) → VB 또는 [VB, 면 색] (없으면 건너뜀) · out(p) 바깥 방향(감는 방향·법선 맞춤)
  function grid(P, C, closed, pick, out) {
    const nu = P.length, nv = P[0].length;
    const N = P.map((row, i) => row.map((p, j) => {
      const a = P[Math.min(nu - 1, i + 1)][j], b = P[Math.max(0, i - 1)][j];
      const c = P[i][closed ? (j + 1) % nv : Math.min(nv - 1, j + 1)], d = P[i][closed ? (j - 1 + nv) % nv : Math.max(0, j - 1)];
      const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
      return [nx / L, ny / L, nz / L];
    }));
    const im = nu >> 1, jm = closed ? nv >> 2 : nv >> 1, o = out(P[im][jm]), r = N[im][jm], flip = r[0] * o[0] + r[1] * o[1] + r[2] * o[2] < 0;
    if (flip) for (const row of N) for (const n of row) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; }
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < (closed ? nv : nv - 1); j++) {
      const k = pick(i, j); if (!k) continue;
      const vb = Array.isArray(k) ? k[0] : k, fc = Array.isArray(k) ? k[1] : null, j1 = (j + 1) % nv;
      const q = flip ? [[i, j], [i + 1, j1], [i + 1, j], [i, j], [i, j1], [i + 1, j1]] : [[i, j], [i + 1, j], [i + 1, j1], [i, j], [i + 1, j1], [i, j1]];
      for (const [a, b] of q) put(vb, P[a][b], N[a][b], fc === null ? C[a][b] : fc);
    }
  }
  // 끝 마개(부채꼴): 앞뒤 면
  function cap(vb, ring, cols, center, dz) {
    const n = ring.length, nr = [0, 0, dz];
    for (let j = 0; j < n; j++) {
      const a = ring[j], b = ring[(j + 1) % n], ux = a[0] - center[0], uy = a[1] - center[1], vx = b[0] - center[0], vy = b[1] - center[1];
      const ccw = (ux * vy - uy * vx) * dz > 0;
      const tri = ccw ? [[center, cols[j]], [a, cols[j]], [b, cols[(j + 1) % n]]] : [[center, cols[j]], [b, cols[(j + 1) % n]], [a, cols[j]]];
      for (const [p, c] of tri) put(vb, p, nr, c);
    }
  }
  // 차체 로프트: colorAt(x, y, z) → 도장 색(검은 스커트 등)
  //  S.dents: 옆 흡입구 — 타원(z·y 반지름 rz·ry, 기울기 a) 안쪽 점을 깊이 d만큼 밀어 넣고 안쪽으로 갈수록 어둡게 (색만 칠하면 얼룩처럼 보임)
  const _ca = new THREE.Color(), _cb2 = new THREE.Color();
  const mixHex = (a, b, k) => _ca.setHex(a).lerp(_cb2.setHex(b), k).getHex();
  function loftBody(B, vb, colorAt, nu = 72, nv = 60) {
    const P = [], C = [];
    for (let i = 0; i < nu; i++) {
      const z = B.z0 + (B.z1 - B.z0) * i / (nu - 1), row = [], crow = [];
      for (let j = 0; j < nv; j++) {
        let [x, y] = B.ring(z, -Math.PI / 2 + j / nv * TAU), well = 0, dent = 0;
        for (const W of B.S.wheels) {
          if (Math.abs(x) < W.inX - 0.02) continue;
          const d = Math.hypot(z - W.z, y - W.y), k = sstep(W.R + 0.012, W.R - 0.035, d);
          if (k > 0) { x = Math.sign(x) * lerp(Math.abs(x), W.inX, k); well = Math.max(well, k); }
          else if (d < W.R + W.lip && y > W.y - 0.1) x += Math.sign(x) * W.flare * Math.sin(Math.PI * (d - W.R) / W.lip);   // 펜더 테두리
        }
        for (const D of B.S.dents || []) {
          if (Math.abs(x) < 0.4) continue;
          const dz = z - D.z, dy = y - D.y, ca = Math.cos(D.a || 0), sa = Math.sin(D.a || 0), u = (ca * dz + sa * dy) / D.rz, w = (-sa * dz + ca * dy) / D.ry, e = u * u + w * w;
          if (e < 1) { const k = sstep(1, 0.5, e); x -= Math.sign(x) * D.d * k; dent = Math.max(dent, k); }
        }
        let c = colorAt(x, y, z); if (well > 0) c = mixHex(c, 0x0c0c0d, clamp((well - 0.25) / 0.4, 0, 1));   // 바퀴 우물: 테두리에서 서서히 어둡게(계단 무늬 방지)
        row.push([x, y, z]); crow.push(c);   // 흡입구 벽은 차체 색 그대로(굴곡 음영) — 정점 색으로 어둡게 하면 격자 때문에 얼룩처럼 번짐
      }
      P.push(row); C.push(crow);
    }
    grid(P, C, true, () => vb, (p) => [p[0], p[1] - B.sec(p[2]).yc, 0]);
    for (const [i, dz] of [[nu - 1, 1], [0, -1]]) { const z = P[i][0][2]; cap(vb, P[i], C[i], [0, B.sec(z).yc, z + dz * 0.012], dz); }   // 끝면은 살짝 볼록하게
  }
  // 흡입구 바닥: 오목하게 판 자리의 가장 깊은 곳에 검은 타원(또렷한 구멍) — dark: 넣을 VB(무광)
  function dentHoles(B, dark) {
    for (const D of B.S.dents || []) for (const s of [1, -1]) {
      const g = new THREE.CircleGeometry(1, 22); g.scale(D.rz * 0.66, D.ry * 0.66, 1); g.rotateZ(-s * (D.a || 0)); g.rotateY(s * Math.PI / 2);
      g.translate(s * (B.sideX(D.z, D.y) - D.d + 0.006), D.y, D.z); dark.add(g, null, 0x0a0a0b);
    }
  }
  // 그린하우스 로프트: keyOf(z, vv(0 밑변 ~ 0.5 지붕 가운데), dy(밑변에서 높이)) → [VB, 색]
  function loftCabin(Cb, keyOf, nu = 40, nv = 28) {
    const P = [], C = [], { z0, z1 } = Cb.S;
    for (let i = 0; i < nu; i++) { const z = z0 + (z1 - z0) * i / (nu - 1), row = []; for (let j = 0; j < nv; j++) { const [x, y] = Cb.pt(z, j / (nv - 1)); row.push([x, y, z]); } P.push(row); C.push(row.map(() => 0xffffff)); }
    grid(P, C, false, (i, j) => {
      const z = (P[i][j][2] + P[i + 1][j][2]) / 2, v = (j + 0.5) / (nv - 1), y = (P[i][j][1] + P[i + 1][j][1] + P[i][j + 1][1] + P[i + 1][j + 1][1]) / 4;
      return keyOf(z, Math.min(v, 1 - v), y - Cb.base(z));
    }, (p) => [p[0], p[1] - Cb.base(p[2]) + 0.3, 0]);
  }
  // 그린하우스 면 분류: K = { vS(옆 유리 끝), vP(필러 띠 폭), trimH(창틀 높이), zC(C 필러 시작), zB·bw(B 필러), zRF·zRR(지붕 앞·뒤 끝), glass, trim, pillar, bpil, roof, rear }
  const cabinKey = (K) => (z, vv, dy) => {
    if (dy < K.trimH) return K.trim;
    if (vv < K.vS) { if (z < K.zC) return K.pillar; if (K.zB !== undefined && Math.abs(z - K.zB) < K.bw) return K.bpil; return K.glass; }
    if (vv < K.vS + K.vP) return K.pillar;
    if (z > K.zRF) return K.glass;
    if (z < K.zRR) return K.rear || K.glass;
    return K.roof;
  };
  // 표면을 따라가는 가는 줄(등화·몰딩): 점 목록을 잇는 원기둥
  function curve(vb, pts, r, color, seg = 6) { for (let i = 0; i < pts.length - 1; i++) tube(vb, pts[i], pts[i + 1], r, color, seg); for (let i = 1; i < pts.length - 1; i++) ball(vb, pts[i][0], pts[i][1], pts[i][2], r, r, r, color, seg); }
  // 윗면을 따라 깔리는 띠(줄무늬): x0~x1, z0~z1
  function topStrip(vb, B, x0, x1, z0, z1, color, n = 14) {
    const P = [], C = [];
    for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; P.push([x0, x1].map((x) => [x, B.topY(z, x) + 0.004, z])); C.push([color, color]); }
    grid(P, C, false, () => vb, () => [0, 1, 0]);
  }
  // 사이드미러: 받침 + 납작한 거울 몸통
  function mirror(vb, s, x, y, z, color) {
    tube(vb, [s * x, y, z], [s * (x + 0.08), y + 0.035, z - 0.02], 0.014, color, 5);
    ball(vb, s * (x + 0.11), y + 0.05, z - 0.03, 0.065, 0.042, 0.05, color, 10);
  }
  // ---------- 바퀴: 둥근 어깨 타이어 + 축 기준으로 돌린 바퀴살 ----------
  function tireGeo(r, w) {
    const vb = new VB(), ri = r * 0.7;
    const prof = [[ri, -w * 0.5], [r * 0.88, -w * 0.5], [r * 0.96, -w * 0.46], [r, -w * 0.36], [r, w * 0.36], [r * 0.96, w * 0.46], [r * 0.88, w * 0.5], [ri, w * 0.5]];
    const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 28); g.rotateZ(Math.PI / 2);
    vb.add(g, null, 0x19191a);
    return vb.build();
  }
  //  st = { n: 바퀴살 수, twin: 쌍살, c: 휠 색, lip: 테 색, blade: 비틀림(터빈) }
  function rimGeo2(r, w, st) {
    const vb = new VB(), ri = r * 0.7, rh = r * 0.17;
    for (const sd of [1, -1]) {
      const x0 = sd * w * 0.42;
      const lip = new THREE.TorusGeometry(ri * 0.985, 0.011, 5, 26); lip.rotateY(Math.PI / 2); vb.add(lip, mtx(x0, 0, 0), st.lip);
      const back = new THREE.CircleGeometry(ri * 0.97, 24); back.rotateY(sd * Math.PI / 2); vb.add(back, mtx(sd * w * 0.18, 0, 0), 0x0b0b0c);   // 안쪽(어두운 통)
      const hub = new THREE.CylinderGeometry(rh, rh * 1.1, 0.03, 12); hub.rotateZ(Math.PI / 2); vb.add(hub, mtx(x0, 0, 0), st.c);
      for (let i = 0; i < st.n; i++) {
        const a0 = i / st.n * TAU;
        for (const off of st.twin ? [-0.09, 0.09] : [0]) {
          const g = new THREE.BoxGeometry(0.022, ri - rh, st.wd || 0.026);
          if (st.blade) g.rotateY(st.blade);                                        // 터빈 날처럼 비틀기 (제 축)
          g.translate(x0 - sd * 0.006, (ri + rh) / 2, 0); g.rotateX(a0 + off);     // 바퀴 축 기준으로 돌림
          vb.add(g, null, st.c);
        }
      }
    }
    return vb.build();
  }
  // 브레이크 캘리퍼(차체에 고정, 바퀴 안쪽 위): 바퀴살 사이로 보이는 색
  function calipers(vb, wheels, w, color) { for (const [x, y, z] of wheels) { const s = Math.sign(x); vb.box(s * (Math.abs(x) - w * 0.32), y + 0.04, z - 0.16, s * (Math.abs(x) - w * 0.1), y + 0.2, z - 0.02, color); } }
  const archW = (z, y, r, wx, w) => ({ z, y, R: r + 0.055, inX: Math.abs(wx) - w / 2 - 0.035, lip: 0.11, flare: 0.022 });

  // ---------- 스트라이커 GT · 펄스 X9 · 엠버서더 L: v40.2 새 모델로 옮김 (05_models_vskin_coupe.js CoupeKit · 05_models_vskin_luxsedan.js) ----------
  // ---------- 오토바이 스킨 ----------
  //  초대규모 2부: 레이서(풀 카울 스포츠) · 크루저(크롬 V트윈) 새 모델은 05_models_vskin_moto.js (MotoKit.racer · MotoKit.cruiser)
  //  — 스킨을 실제로 지을 때(인스턴스) 부르므로 뒤 파일에 있어도 됨. 앞바퀴 축·좌석·충돌은 기본 오토바이와 같음
  function buildMotoSkin(sk, style) { return style === 'racer' ? MotoKit.racer(sk) : MotoKit.cruiser(sk); }
  // ---------- 말 스킨: 털 색·갈기·마구 ----------
  const HORSE = {
    white: { coat: 0xe3dfd6, belly: 0xd4cfc4, dark: 0xd8d4cc, muzzle: 0x9a9088, hoof: 0x5a554e, fetlock: 0xcac4b8, cloth: 0x274a7a, leath: 0x2a2018, metal: 0xd6dadd, bridle: 0x2a2018, trim: 0xd6dadd },
    black: { coat: 0x1d1a18, belly: 0x171513, dark: 0x0a0908, muzzle: 0x2a2522, hoof: 0x1a1816, fetlock: 0x151312, cloth: 0x5a1012, leath: 0x1a1210, metal: 0xd8b04a, bridle: 0x120d0b, trim: 0xd8b04a },
  };
  // ---------- 엡실론 IMPERIAL X-01 · 크리스마스 RUDOLPH EXPRESS: v40.3 새 모델로 옮김 (05_models_vskin_imperial.js) ----------
  // ---------- 엡실론 AURELION GT (EP-V002) — v20 전면 재설계: 미드십 하이퍼카 ----------
  //  비율: 낮고 넓은 차체 · 길고 날카로운 노즈 · 앞뒤 바퀴 위로 솟은 펜더와 그 사이 낮은 보닛 · 앞바퀴 뒤에 앉은 캐빈 · 넓은 뒤 헌치 사이로 흘러내리는 엔진 덮개
  //  캐빈: 보닛에서 이어지는 경사 앞유리 → 낮고 긴 파노라마 캐노피(스모크 유리 지붕 + 실버 지붕 테 + 샴페인 창틀) → 엔진 덮개로 이어지는 패스트백 · 옆 유리는 B 필러로 나뉨
  //  디테일은 상자 대신 윤곽을 돌출(둥근 모서리)하거나 차체 표면을 따라 깐다:
  //   (3차 전면) 화살촉 헤드램프(다크 스모크 하우징 · 프로젝터 3개 · Y자 주간등) · 보닛 능선/채널/펜더 능선(실제 표면 높이) · 육각 가운데·사각 좌우 흡입구(깊은 안판·핀·실버 테)
  //   · 노즈 곡선을 따르는 카본 스플리터와 윙렛·카나드 · 문 뒤 깊은 사이드 흡입구와 샴페인 날 · 바퀴 아치 테
  //   엔진 덮개 속에서 올라오는 스완넥 지지대의 액티브 윙(익형 단면 블레이드 · 곡선 엔드플레이트) · 뒤를 감싸는 얇은 테일 LED · 곡선 핀의 깊은 디퓨저와 베젤 속 4구 배기 · 터빈형 단조 휠
  //  재질: 리퀴드 실버 = 메탈릭 도장(metal) · 샴페인 골드 = 크롬 장식 · 카본 블랙 · 다크 스모크 유리
  //  좌석·핸들·바퀴 축(세단과 같은 자리) · 액티브 윙 피벗(mov.wing) · fx 이름(hl0~4 · line0~5 · emb · tail · brake · brake2 · amb) · efx 는 그대로
  //  2D 윤곽을 돌출해 둥근 모서리 부품으로: plane 'xz' = 윤곽 [x, z] 를 수평으로 깔고 위로 두께 d · 'zy' = 윤곽 [z, y] 를 x 방향으로 두께 d · 'xy' = 윤곽 [x, y] 를 z 방향으로
  function aurShape(pts, d, plane, bevel = 0.006) {
    const sh = new THREE.Shape(), P = plane === 'xz' ? pts.map(([x, z]) => [x, -z]) : plane === 'zy' ? pts.map(([z, y]) => [-z, y]) : pts;
    P.forEach(([a, b], i) => (i ? sh.lineTo(a, b) : sh.moveTo(a, b)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
    if (plane === 'xz') g.rotateX(-Math.PI / 2); else if (plane === 'zy') g.rotateY(Math.PI / 2);
    return g;
  }
  // 익형 단면 (NACA 4자리 식, 아래로 휜 다운포스 날개): 앞전 z = +c/2 → 뒷전 z = −c/2
  function aurAirfoil(c, t, m, p = 0.4, n = 18) {
    const up = [], lo = [];
    for (let i = 0; i <= n; i++) {
      const x = (1 - Math.cos(i / n * Math.PI)) / 2, yt = 5 * t * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      const yc = -(x < p ? m / (p * p) * (2 * p * x - x * x) : m / ((1 - p) ** 2) * (1 - 2 * p + 2 * p * x - x * x)), z = c / 2 - x * c;
      up.push([z, (yc + yt) * c]); lo.push([z, (yc - yt) * c]);
    }
    return [...up, ...lo.reverse().slice(1, -1)];
  }
  // 곡선을 따라 폭 w 의 띠 윤곽 (스완넥 지지대)
  function aurBand(path, w) {
    const L = [], R = [];
    for (let i = 0; i < path.length; i++) {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], dz = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dz, dy) || 1, nz = -dy / l * w / 2, ny = dz / l * w / 2;
      L.push([path[i][0] + nz, path[i][1] + ny]); R.push([path[i][0] - nz, path[i][1] - ny]);
    }
    return [...L, ...R.reverse()];
  }
  // 터빈형 단조 휠: 비틀린 날 14장 · 실버 · 샴페인 테 · 가운데 EPSILON 엠블럼 (바퀴와 함께 돎)
  function rimTurbine(r, w, lipC) {
    const vb = new VB(), ri = r * 0.74, rh = r * 0.19, SPc = 0xc9cdd3, HB = 0x2a2c30;
    for (const sd of [1, -1]) {
      const x0 = sd * w * 0.42;
      const lip = new THREE.TorusGeometry(ri * 0.985, 0.012, 6, 30); lip.rotateY(Math.PI / 2); vb.add(lip, mtx(x0, 0, 0), lipC);
      const shroud = new THREE.TorusGeometry(ri * 0.84, 0.006, 4, 30); shroud.rotateY(Math.PI / 2); vb.add(shroud, mtx(x0 - sd * 0.004, 0, 0), SPc);
      const back = new THREE.CircleGeometry(ri * 0.97, 28); back.rotateY(sd * Math.PI / 2); vb.add(back, mtx(sd * w * 0.18, 0, 0), 0x0b0b0c);
      const hub = new THREE.CylinderGeometry(rh, rh * 1.1, 0.034, 18); hub.rotateZ(Math.PI / 2); vb.add(hub, mtx(x0, 0, 0), HB);
      const cap = new THREE.CylinderGeometry(rh * 0.62, rh * 0.62, 0.012, 4); cap.rotateZ(Math.PI / 2); vb.add(cap, mtx(x0 + sd * 0.019, 0, 0), lipC);
      const capIn = new THREE.CylinderGeometry(rh * 0.36, rh * 0.36, 0.012, 4); capIn.rotateZ(Math.PI / 2); vb.add(capIn, mtx(x0 + sd * 0.022, 0, 0), 0x16130d);
      for (let i = 0; i < 14; i++) {
        const g = new THREE.BoxGeometry(0.016, ri - rh, 0.042); g.rotateY(sd * 0.62); g.translate(x0 - sd * 0.006, (ri + rh) / 2, 0); g.rotateX(i / 14 * TAU); vb.add(g, null, SPc);
      }
    }
    return vb.build();
  }
  // ----- AURELION 전면 조형 도구: 해석적 차체 표면에 부품을 투영해 붙임 (정점 색으로 칠하면 격자 때문에 경계가 얼룩, 상자를 얹으면 떠 보임) -----
  //  aurSurf(B, sc): ① B.ring 을 둘레 길이로 고르게 다시 매개 (초타원 각도 매개는 윗면 가운데 점이 성겨 보닛 굴곡이 뭉개짐)
  //                  ② 윗면 높이 조각 sc(z, x) 를 ring · topY 에 똑같이 더함 (보닛 능선·채널·펜더 능선·배출구 오목) ③ B.inside(x, y, z) 안팎 판정
  function aurSurf(B, sc) {
    const ring0 = B.ring, top0 = B.topY, T = [], S = [], N = 160; let zc = null;
    const w = (z, y) => { const q = B.sec(z), u = clamp((y - q.yc) / q.hu, 0, 1); return u * u; };
    B.ring = (z, t) => {
      // 둘레 길이에 높이 가중: 윗면(보닛 굴곡)은 촘촘히 · 아랫면은 성기게
      if (zc !== z) { zc = z; T.length = S.length = 0; const s0 = B.sec(z), wt = (y) => y > s0.yc ? 1 + 1.3 * ((y - s0.yc) / s0.hu) ** 2 : 0.55 + 0.45 * clamp(1 - (s0.yc - y) / s0.hl, 0, 1); let p = ring0(z, -Math.PI / 2); for (let i = 0; i <= N; i++) { const tt = -Math.PI / 2 + i / N * TAU, q = ring0(z, tt); T.push(tt); S.push(i ? S[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]) * wt((q[1] + p[1]) / 2) : 0); p = q; } }
      const L = ((((t + Math.PI / 2) / TAU) % 1) + 1) % 1 * S[N]; let a = 0, b = N;
      while (b - a > 1) { const m = (a + b) >> 1; if (S[m] < L) a = m; else b = m; }
      const p = ring0(z, T[a] + (T[b] - T[a]) * (L - S[a]) / ((S[b] - S[a]) || 1)); p[1] += sc(z, p[0]) * w(z, p[1]); return p;
    };
    B.topY = (z, x) => { const y = top0(z, x); return y + sc(z, x) * w(z, y); };
    // 윗면 높이 (이분법 — topY 의 반복식은 텀블홈이 큰 옆 가까이에서 수렴하지 않음): x(u) = hw·(1 − uⁿ)^(1/n)·(1 − tb·u) 를 풀어 단면 식 그대로
    B.topR = (z, x) => {
      const q = B.sec(z), ax = Math.abs(x); if (ax >= q.hw) return q.yc; let lo = 0, hi = 1;
      for (let i = 0; i < 12; i++) { const u = (lo + hi) / 2; if (q.hw * Math.pow(1 - Math.pow(u, q.n), 1 / q.n) * (1 - q.tb * u) > ax) lo = u; else hi = u; }
      const u = (lo + hi) / 2, t = ax / q.hw, k = Math.max(0, 1 - t * t), y = q.yc + q.hu * u - q.v * k * k * u * u; return y + sc(z, x) * w(z, y);
    };
    B.inside = (x, y, z) => { if (z <= B.z0 || z >= B.z1 || y <= B.y0(z)) return false; const q = B.sec(z); if (Math.abs(x) >= q.hw || y > q.yc + q.hu + 0.06) return false; return y >= q.yc ? y < B.topR(z, x) : Math.abs(x) < B.sideX(z, y); };
    return B;
  }
  //  aurProj: 투영면 (X = x, Y = ey 방향 거리) 에서 d 방향으로 쏴 처음 만나는 차체 표면 점 (d·ey 의 x 성분 0 · |x| 로만 판정 → 좌우 정확히 대칭) · f.ax = 보는 쪽
  function aurProj(B, d, ey, c, back, len) {
    const at = (X, Y, s) => [X, c[1] + Y * ey[1] + (s - back) * d[1], c[2] + Y * ey[2] + (s - back) * d[2]], memo = new Map(); let last = 0;
    // 기억: 테·벽·핀이 같은 점을 다시 묻고, 왼쪽(X < 0)은 오른쪽 결과를 x 만 뒤집어 씀 (차체가 좌우 대칭 → 계산도 절반 · 대칭도 정확)
    const f = (X, Y) => {
      const ax = Math.abs(X), key = Math.round(ax * 1e6) + ',' + Math.round(Y * 1e6); let r = memo.get(key);
      if (r === undefined) {
        let a = 0, b = -1, s0 = 0; r = null;
        if (last > 0.14) { const p = at(ax, Y, last - 0.14); if (!B.inside(p[0], p[1], p[2])) s0 = last - 0.14; }   // 이웃 점은 거의 같은 깊이 → 바로 앞에서 시작
        for (let s = s0; s <= len; s += 0.04) { const p = at(ax, Y, s); if (B.inside(p[0], p[1], p[2])) { b = s; break; } a = s; }
        if (b > 0) { for (let i = 0; i < 10; i++) { const m = (a + b) / 2, p = at(ax, Y, m); if (B.inside(p[0], p[1], p[2])) b = m; else a = m; } r = at(ax, Y, (a + b) / 2); last = b; }
        memo.set(key, r);
      }
      return r && X < 0 ? [-r[0], r[1], r[2]] : r;
    };
    f.ax = [-d[0], -d[1], -d[2]]; f.ey = ey; return f;
  }
  //  투영 표면 법선 (유한 차분 · 보는 쪽으로)
  function aurN(f, X, Y, e = 0.005) {
    const a = f(X + e, Y), b = f(X - e, Y), c = f(X, Y + e), d = f(X, Y - e), u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(n[0], n[1], n[2]) || 1, sg = n[0] * f.ax[0] + n[1] * f.ax[1] + n[2] * f.ax[2] < 0 ? -1 : 1;
    return n.map((k) => k / L * sg);
  }
  //  조각 격자: uv(u, v) → [X, Y] 를 표면에 붙이고 보는 쪽으로 off(수 또는 점 → 수) 만큼 띄움
  function aurPatch(vb, f, uv, nu, nv, off, color) {
    const P = [];
    for (let i = 0; i <= nu; i++) { const row = []; for (let j = 0; j <= nv; j++) { const [X, Y] = uv(i / nu, j / nv), p = f(X, Y); if (!p) return; const o = typeof off === 'function' ? off(p) : off; row.push([p[0] + f.ax[0] * o, p[1] + f.ax[1] * o, p[2] + f.ax[2] * o]); } P.push(row); }
    grid(P, P.map((r) => r.map(() => color)), false, () => vb, () => f.ax);
  }
  //  닫힌 윤곽 poly(투영면 좌표)를 따라 단면 prof [[바깥쪽 거리, 높이], ...] 를 쓸어 입체 테 (꼭짓점은 마이터) · out: 면 방향 기준 (기본 = 보는 쪽)
  function aurRim(vb, f, poly, prof, color, out, per = 0.02) {
    const n = poly.length; let A = 0;
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
    const sg = A > 0 ? 1 : -1, en = (i) => { const a = poly[i], b = poly[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [sg * dy / l, -sg * dx / l]; }, S = [];
    for (let i = 0; i < n; i++) {
      const a = poly[i], b = poly[(i + 1) % n], e0 = en((i + n - 1) % n), e1 = en(i), mx = e0[0] + e1[0], my = e0[1] + e1[1], ml = Math.hypot(mx, my) || 1, k = Math.min(2.2, 1 / Math.max(0.3, (mx * e1[0] + my * e1[1]) / ml));
      S.push([a[0], a[1], mx / ml * k, my / ml * k]);
      const m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / per)); for (let t = 1; t < m; t++) S.push([lerp(a[0], b[0], t / m), lerp(a[1], b[1], t / m), e1[0], e1[1]]);
    }
    // 단면 점마다 투영하지 않고 바깥쪽 0 · 1.5 · 3cm 세 점만 투영해 2차 보간 (같은 윤곽의 벽·테가 같은 점을 공유)
    const H = 0.015, Q = S.map(([X, Y, bx, by]) => { const p0 = f(X, Y), p1 = f(X + bx * H, Y + by * H) || p0, p2 = f(X + bx * 2 * H, Y + by * 2 * H) || [2 * p1[0] - p0[0], 2 * p1[1] - p0[1], 2 * p1[2] - p0[2]]; return [p0, p1, p2]; });
    const P = prof.map(([o, h]) => { const l0 = (o - H) * (o - 2 * H) / (2 * H * H), l1 = -o * (o - 2 * H) / (H * H), l2 = o * (o - H) / (2 * H * H);
      return Q.map(([a, b, c]) => [0, 1, 2].map((k) => a[k] * l0 + b[k] * l1 + c[k] * l2 + f.ax[k] * h)); });
    grid(P, P.map((r) => r.map(() => color)), true, () => vb, out || (() => f.ax));
  }
  //  흡입구·배출구 날: 투영면 선분 a→b 를 따라 표면에서 보는 쪽으로 dep 만큼 선 얇은 판 (두께 th)
  function aurFin(vb, f, a, b, dep, th, color, m = 10) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, tx = -dy / l * th / 2, ty = dx / l * th / 2, ax = f.ax;
    const at = (k, sd, h) => { const X = lerp(a[0], b[0], k / m), Y = lerp(a[1], b[1], k / m), p = f(X + sd * tx, Y + sd * ty) || f(X, Y); return [p[0] + ax[0] * h, p[1] + ax[1] * h, p[2] + ax[2] * h]; };
    const P = []; for (let k = 0; k <= m; k++) P.push([at(k, 1, -0.004), at(k, 1, dep), at(k, -1, dep), at(k, -1, -0.004)]);
    const tw = [tx, ty * f.ey[1], ty * f.ey[2]], tl = Math.hypot(tw[0], tw[1], tw[2]) || 1;
    grid(P, P.map((r) => r.map(() => color)), false, () => vb, () => [ax[0] - tw[0] / tl, ax[1] - tw[1] / tl, ax[2] - tw[2] / tl]);
  }
  //  빛 띠: 투영면 경로 pts 를 따라 폭 w 의 얇은 띠 (표면에서 off)
  function aurStrip(vb, f, pts, w, off, color, m = 16) {
    const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const T = L[L.length - 1], at = (s) => { s = clamp(s, 0, T); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / ((L[i] - L[i - 1]) || 1); return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; };
    aurPatch(vb, f, (u, v) => { const p = at(u * T), q = at(u * T + 0.004), r = at(u * T - 0.004), dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; return [p[0] - dy / l * (v - 0.5) * w, p[1] + dx / l * (v - 0.5) * w]; }, m, 1, off, color);
  }
  //  프로젝터: 표면점 p · 축 a — 어두운 통(하우징에 묻힘) + 빛 렌즈(fx) + 렌즈 칸막이 고리 + 크롬 테 (테가 렌즈보다 높아 깊이감)
  function aurLens(can, lens, rim, p, a, r, h, lc) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(a[0], a[1], a[2]).normalize()), P = new THREE.Vector3(p[0], p[1], p[2]);
    const M = (dz) => new THREE.Matrix4().compose(P.clone().add(new THREE.Vector3(0, 0, dz).applyQuaternion(q)), q, new THREE.Vector3(1, 1, 1)), top = h - 0.006;
    const c = new THREE.CylinderGeometry(r * 1.06, r * 1.12, h, 24); c.rotateX(Math.PI / 2); can.add(c, M(h / 2 - 0.006), 0x0c0d10);
    lens.add(new THREE.CircleGeometry(r * 0.8, 24), M(top + 0.0008), lc);
    can.add(new THREE.TorusGeometry(r * 0.46, 0.0024, 5, 20), M(top + 0.0016), 0x15171a);
    rim.add(new THREE.TorusGeometry(r, 0.0042, 6, 26), M(top + 0.0006), 0xb9bfc7);
  }
  // ---------- AURELION GT 본체: v40.3 새 모델로 옮김 (05_models_vskin_aurelion.js — 위 aur* 조형 도구 · 아래 K.vs 는 새 모델과 레벨 파츠(05_models_vskin_evo.js)가 함께 씀) ----------
  // ---------- 엡실론 TITAN VANGUARD · SOVEREIGN ECLIPSE: v40.2 새 모델로 옮김 (05_models_vskin_titan.js · 05_models_vskin_luxsedan.js) ----------
  for (const [id, sk] of Object.entries(VSKINS)) {
    if (sk.cls === 'racer' || sk.cls === 'cruiser') VehModels.register(id, () => buildMotoSkin(sk, sk.cls));
    else if (sk.veh === 'horse') VehModels.register(id, () => K.buildHorse(HORSE[sk.cls]));
  }
  // v27 EPSILON EVOLUTION: 레벨 파츠 모듈이 같은 도구로 짓게 (05_models_vskin_evo.js)
  K.vs = { mono, grid, curve, mirror, tireGeo, rimGeo2, calipers, mixHex, aurShape, aurAirfoil, aurBand, aurProj, aurN, aurPatch, aurRim, aurFin, aurStrip, aurLens, rimTurbine };
})();
