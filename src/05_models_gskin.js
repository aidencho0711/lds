// ============================================================
// 05_models_gskin.js — 총기 스킨 (v17)
//  · 목록 GSKINS: 총 · 상자(총기 상자 g1 아스널 · g2 네온 / 옷 상자 br·sp·sup에 2개씩) · 레어도
//    등급이 높을수록 화려하게: 희귀 = 단색 도장 → 초희귀 = 무늬(위장·체크·홀로) → 슈퍼레어 = 금속 광택·빛나는 선 + 약한 효과(lite)
//    → 울트라레어(빨강) = 움직이는 빛 + 사격·꺼내기·넣기·맞힘·처치 효과 + 꺼내면 돋아나는 부속품(05_models_gparts.js, v20)
//  · 슈퍼레어 lite: 스킨 색 작은 섬광·조각 몇 개(사격·맞힘), 작은 고리(처치). 몸체 빛·탄도 색·휘장·꺼내기 효과는 울트라레어만
//  · 재질: 합친 지오메트리의 정점마다 재질 종류(kd: 플라스틱·나무·무광 금속·광택 금속…)를 남겨 두고(05_models.js)
//    셰이더가 종류별로 스킨 색·무늬·금속감을 고른다. 무늬는 물체 공간 3방향 투영(삼평면) → 부품 UV와 무관하게 크기가 같다
//  · 총 인스턴스마다 재질을 따로 만든다(프로그램은 공유) → 내 총만 번쩍이고, 1인칭·3인칭 총이 따로 사라지고 나타난다
//  · 효과(울트라레어): 사격 = 색 총구 화염 + 불씨/스파크/불꽃/파편 + 탄도 색 + 몸체 빛 번쩍
//    꺼내기 = 개머리판→총구로 빛 띠가 지나가며 총이 나타남, 넣기 = 총구→개머리판으로 빛 띠가 지나가며 사라짐(손에서 떨어진 자리에서)
//  · 실제 회사 이름·로고·다른 게임의 스킨 디자인은 쓰지 않는다
// ============================================================
const GSKINS = (() => {
  const S = {
    // ---------- 아스널 상자 (g1): 전술 테마 ----------
    g1_akm_sand: { gun: 'akm', box: 'g1', rar: 1, name: '사막 모래', body: { c: 0x9c8664, mr: [0.3, 0.6] }, furn: { c: 0xc2a77c, mr: [0, 0.72] } },
    g1_vector_od: { gun: 'vector', box: 'g1', rar: 1, name: '올리브 드랩', body: { c: 0x535b3a, mr: [0.1, 0.68] } },
    g1_s12k_tundra: { gun: 's12k', box: 'g1', rar: 1, name: '툰드라', body: { c: 0xb4babd, mr: [0.2, 0.58] } },
    g1_mini14_ebony: { gun: 'mini14', box: 'g1', rar: 1, name: '블랙 우드', body: { c: 0x1d1e21, mr: [0.4, 0.45] }, furn: { c: 0x2b1d16, mr: [0, 0.45] } },
    g1_m416_digi: { gun: 'm416', box: 'g1', rar: 3, name: '디지털 사막', pat: 'digital', pal: ['#b39e78', '#8f7a55', '#d1bf98', '#6a5a40'], sc: 4.5, body: { p: 1, mr: [0.12, 0.72] } },
    g1_kar98k_tiger: { gun: 'kar98k', box: 'g1', rar: 3, name: '타이거 스트라이프', pat: 'tiger', pal: ['#7d7a52', '#232319', '#4e4c2c', '#9a9468'], sc: 3.6, furn: { p: 1, mr: [0, 0.65] } },
    g1_dp28_snow: { gun: 'dp28', box: 'g1', rar: 3, name: '설원', pat: 'camo', pal: ['#e4e8eb', '#b9bfc4', '#8b9298', '#f7f9fa'], sc: 3.5, body: { p: 1, mr: [0.1, 0.62] }, furn: { p: 1, mr: [0, 0.66] } },
    g1_akm_gold: { gun: 'akm', box: 'g1', rar: 4, name: '황금 각인', pat: 'engrave', pal: ['#c8962f', '#f3d77e', '#7a5414', '#4a3008'], sc: 4, env: 1.0, body: { p: 1, mr: [1, 0.26] }, furn: { c: 0x17110e, mr: [0.15, 0.32] }, steel: { c: 0xe2bd58, mr: [1, 0.22] },
      lite: { kind: 'spark', c: 0xffc94a, c2: 0xfff1b8, lite: 1 } },
    g1_m24_carbon: { gun: 'm24', box: 'g1', rar: 4, name: '카본 블랙', pat: 'carbon', pal: ['#0c0d10', '#4c525c', '#1a1c21'], sc: 7, env: 0.9, body: { p: 1, mr: [0.35, 0.3] }, furn: { p: 1, mr: [0.35, 0.3] }, steel: { c: 0xd8b04a, mr: [1, 0.24] },
      glow: { pat: 'lines', c: 0xffa63a, k: 1.4, anim: 0 }, lite: { kind: 'ember', c: 0xffa63a, c2: 0xffdc96, lite: 1 } },
    g1_m416_magma: { gun: 'm416', box: 'g1', rar: 5, name: '마그마 코어', pat: 'lava', pal: ['#17110f', '#3a2620', '#ff6a1e'], sc: 3.2, env: 0.5, body: { p: 1, mr: [0.25, 0.62] }, steel: { c: 0x2a2220, mr: [0.8, 0.45] },
      glow: { pat: 'lava', c: 0xff5414, k: 2.8, anim: 2 }, fx: { kind: 'ember', c: 0xff5a1e, c2: 0xffc04a, tr: 0xff6a2a },
      parts: 'magma', en: 0xff6a1e, enK: 2.6, enAnim: 2, desc: '갈라진 틈으로 용암이 흐르는 몸체 · 꺼내면 용암 바위 장갑이 돋음 · 쏠 때 불씨' },
    g1_beryl_dragon: { gun: 'beryl', box: 'g1', rar: 5, name: '홍룡', pat: 'scales', pal: ['#4a080d', '#a51c25', '#d9b04c', '#1c0306'], sc: 3.4, env: 0.85, body: { p: 1, mr: [0.65, 0.32] }, furn: { p: 1, mr: [0.65, 0.32] }, steel: { c: 0xe6c25a, mr: [1, 0.22] },
      glow: { pat: 'scales', c: 0xff3a1a, k: 1.25, anim: 1 }, fx: { kind: 'flame', c: 0xff3a1a, c2: 0xffc24a, tr: 0xff4a22 },
      parts: 'dragon', en: 0xff3a1a, enK: 2.4, enAnim: 1, desc: '금테 붉은 비늘이 숨 쉬듯 빛남 · 꺼내면 금빛 뿔·날개가 펼쳐짐 · 쏠 때 불꽃' },
    g1_awm_frost: { gun: 'awm', box: 'g1', rar: 5, name: '서리 결정', pat: 'digital', pal: ['#9fc3dc', '#6f95b4', '#c9e1f0', '#4d6f8c'], sc: 4.2, env: 1.0, body: { p: 1, mr: [0.55, 0.3] }, furn: { p: 1, mr: [0.35, 0.34] }, steel: { c: 0xbfe6ff, mr: [1, 0.16] },
      glow: { pat: 'veins', c: 0x6fdcff, k: 1.7, anim: 1 }, fx: { kind: 'frost', c: 0x7fe4ff, c2: 0xeafcff, tr: 0x9be9ff },
      parts: 'frost', en: 0x7fe4ff, enK: 2.6, enAnim: 1, desc: '얼음 금이 간 서릿빛 몸체 · 꺼내면 얼음 결정이 돋음 · 쏠 때 얼음 파편' },
    // ---------- 네온 상자 (g2): 사이버·스트리트 테마 ----------
    g2_vk9_mint: { gun: 'vk9', box: 'g2', rar: 1, name: '민트 팝', body: { c: 0x74d6b9, mr: [0.08, 0.5] } },
    g2_deagle_pink: { gun: 'deagle', box: 'g2', rar: 1, name: '핑크 크롬', env: 1.0, body: { c: 0x232227, mr: [0.3, 0.5] }, steel: { c: 0xff9ccc, mr: [0.55, 0.28] } },
    g2_bizon_sunset: { gun: 'bizon', box: 'g2', rar: 1, name: '선셋 오렌지', body: { c: 0xe2702c, mr: [0.12, 0.5] } },
    g2_m16a4_ice: { gun: 'm16a4', box: 'g2', rar: 1, name: '아이스 블루', body: { c: 0x8cc6ec, mr: [0.18, 0.45] } },
    g2_vector_graffiti: { gun: 'vector', box: 'g2', rar: 3, name: '그래피티', pat: 'graffiti', pal: ['#ecebe4', '#ff3d8b', '#2ad4ff', '#ffd23f', '#16181c'], sc: 3, body: { p: 1, mr: [0.05, 0.55] } },
    g2_aug_holo: { gun: 'aug', box: 'g2', rar: 3, name: '홀로그램', pat: 'holo', sc: 2.4, env: 1.1, body: { p: 1, mr: [0.85, 0.2] } },
    g2_s686_checker: { gun: 's686', box: 'g2', rar: 3, name: '레이싱 체커', pat: 'checker', pal: ['#f2f2ee', '#141416'], sc: 7, body: { c: 0xc61e26, mr: [0.4, 0.38] }, furn: { p: 1, mr: [0.05, 0.42] } },
    g2_m416_circuit: { gun: 'm416', box: 'g2', rar: 4, name: '사이버 회로', env: 0.8, body: { c: 0x15181d, mr: [0.45, 0.38] }, glow: { pat: 'circuit', c: 0x2ae8ff, k: 1.6, anim: 0 }, sc: 2.6, lite: { kind: 'glitch', c: 0x2ae8ff, c2: 0xb8fbff, lite: 1 } },
    g2_kar98k_wave: { gun: 'kar98k', box: 'g2', rar: 4, name: '네온 웨이브', env: 0.7, body: { c: 0x101015, mr: [0.4, 0.4] }, furn: { c: 0x1c1424, mr: [0.1, 0.38] }, glow: { pat: 'wave', c: 0xff3df0, k: 1.7, anim: 0 }, sc: 3, lite: { kind: 'spark', c: 0xff3df0, c2: 0xffc2f8, lite: 1 } },
    g2_akm_plasma: { gun: 'akm', box: 'g2', rar: 5, name: '플라즈마', pat: 'camo', pal: ['#140709', '#2a0b12', '#0c0507', '#3a0d18'], sc: 3, env: 0.7, body: { p: 1, mr: [0.55, 0.35] }, furn: { p: 1, mr: [0.3, 0.38] }, steel: { c: 0x2a1418, mr: [0.9, 0.3] },
      glow: { pat: 'veins', c: 0xff2448, k: 2.6, anim: 2 }, fx: { kind: 'spark', c: 0xff2a5a, c2: 0xffc8d8, tr: 0xff3a66 },
      parts: 'plasma', en: 0xff2a5a, enK: 2.8, enAnim: 2, desc: '검붉은 몸체에 번개 같은 혈관이 흐름 · 꺼내면 총열에 코일이 감김 · 쏠 때 전기 스파크' },
    g2_vector_glitch: { gun: 'vector', box: 'g2', rar: 5, name: '크림슨 글리치', pat: 'glitch', pal: ['#1a0a0d', '#3d0d14', '#0d0d10', '#6e1420', '#262629'], sc: 3.4, env: 0.6, body: { p: 1, mr: [0.3, 0.42] }, steel: { c: 0x1d1d22, mr: [0.8, 0.35] },
      glow: { pat: 'glitch', c: 0xff2436, k: 2.4, anim: 3 }, fx: { kind: 'glitch', c: 0xff2436, c2: 0x3ff0ff, tr: 0xff3046 },
      parts: 'glitch', en: 0xff2436, enK: 2.4, enAnim: 3, desc: '화면이 깨지듯 깜빡이는 붉은 블록 · 꺼내면 몸체 둘레에 블록이 떠오름 · 쏠 때 디지털 파편' },
    g2_s12k_void: { gun: 's12k', box: 'g2', rar: 5, name: '공허', pat: 'camo', pal: ['#0d0714', '#1b0e29', '#08050d', '#2b1442'], sc: 3.2, env: 0.7, body: { p: 1, mr: [0.45, 0.32] }, furn: { p: 1, mr: [0.3, 0.4] }, steel: { c: 0x1a1024, mr: [0.9, 0.26] },
      glow: { pat: 'wave', c: 0xa64bff, k: 2.2, anim: 2 }, fx: { kind: 'void', c: 0xa64bff, c2: 0xe6c8ff, tr: 0xb45cff },
      parts: 'void', en: 0xb04aff, enK: 2.8, enAnim: 2, desc: '보랏빛 물결이 일렁이는 칠흑 몸체 · 꺼내면 총열 둘레에 고리가 돎 · 쏠 때 빨려 드는 빛' },
    // ---------- 테스터 (v20): 베타 테스터 한정 컬렉션 — 상자·교환소·봇에 없음. 개발자가 '베타 테스터' 칭호를 준 계정만 가짐 ----------
    //  공통: 육각 BETA 엠블럼 + 고유 번호(No.001~003, 05_models_gdeco.js) · 공중에서 회전하며 손에 붙는 전용 꺼내기 · 살펴보기(N / 무기 칸 누르기) 연출
    //  pal: 효과 입자 색 · glowMask: 빛 지도를 쓰는 부위(몸체·손잡이·강철) · flashK: 쏠 때 몸체 번쩍임 세기
    // ZERO PROTOCOL — 미래형 실험 병기: 티타늄 흰 장갑판 + 검은 기계 패널, 판 사이 틈·총열을 따라 시안 회로가 천천히 차례로 점등
    //  탄창 옆 에너지 표시등과 BETA-001 · 조준 장치 둘레 홀로그램 · 비스듬히 볼 때만 보이는 FIRST TESTER · 재장전 때 시안 스캔 · 살펴보면 SYSTEM ONLINE
    t_m416_beta: { gun: 'm416', box: 'beta', rar: 6, tester: 1, no: '001', name: 'ZERO PROTOCOL', pat: 'armor', pal: ['#14181c', '#e8ecef', '#c3cbd2', '#0a0c0e'], sc: 2.6, env: 1.1,
      body: { p: 1, mr: [0.55, 0.32] }, furn: { p: 1, mr: [0.5, 0.35] }, steel: { c: 0x14171a, mr: [0.85, 0.3] },
      glow: { pat: 'armor', c: 0x3ff5ff, k: 2.4, anim: 5 }, glowMask: [1, 1, 1], fx: { kind: 'zero', c: 0x3ff5ff, c2: 0xe9feff, tr: 0x8ffcff, pal: [0x3ff5ff, 0x8ffcff, 0xe9feff, 0x1fb8d8] },
      parts: 'zero', en: 0x3ff5ff, enK: 2.6, enAnim: 5,
      deco: [{ kind: 'emblem', no: '001', side: 'LR', z: 0.4, dy: -0.006, w: 0.04 }, { kind: 'text', on: 'mag', side: 'LR', text: 'BETA-001', style: 'neon', col: '#3ff5ff', w: 0.045, dy: -0.012 }, { kind: 'pips', on: 'mag', side: 'LR', col: '#3ff5ff', w: 0.028, h: 0.007, dy: 0.012 },
        { kind: 'text', side: 'LR', z: 0.73, dy: -0.004, text: 'ZERO PROTOCOL', style: 'neon', col: '#3ff5ff', w: 0.07 }, { kind: 'hidden', side: 'L', z: 0.15, dy: -0.036, text: 'FIRST TESTER', col: 0xbff8ff, w: 0.09 }, { kind: 'holo', col: '#5ff8ff', w: 0.05 }],
      desc: '티타늄 흰 장갑판과 검은 기계 패널 · 시안 회로가 천천히 차례로 점등 · 재장전 때 시안 스캔 · 살펴보면 SYSTEM ONLINE · EXCLUSIVE — NEVER AVAILABLE AGAIN' },
    // CHAOS CORE — 통제되지 않은 실험 에너지: 다크 건메탈에 갈라진 틈으로 주황 빛 · 검은 총열에 붉은 열전도 무늬 · 붉은 금속으로 바뀐 개머리판·손잡이
    //  몸통 옆 불안정한 코어와 UNSTABLE CORE 경고 · 탄창의 경고 표시와 실험 번호 · 붉은빛이 불규칙하게 점멸 · 탄창 갈 때 코어 둘레 붉은 입자 · 쏠 때 작은 붉은 잔광
    t_akm_beta: { gun: 'akm', box: 'beta', rar: 6, tester: 1, no: '002', name: 'CHAOS CORE', pat: 'fracture', pal: ['#17181a', '#2a2c30', '#ff5a12', '#0d0d0e'], sc: 3.0, env: 0.9,
      body: { p: 1, mr: [0.75, 0.38] }, furn: { c: 0x6a0d09, mr: [0.85, 0.3] }, steel: { p: 1, mr: [0.85, 0.34] },
      glow: { pat: 'fracture', c: 0xff5a14, k: 2.2, anim: 6 }, glowMask: [1, 0, 1], flashK: 0.45, fx: { kind: 'chaos', c: 0xff4a12, c2: 0xffb04a, tr: 0xff6a2a, pal: [0xff3a0e, 0xff6a1e, 0xffb04a, 0xd81e10] },
      parts: 'chaos', en: 0xff5014, enK: 3.0, enAnim: 6,
      deco: [{ kind: 'emblem', no: '002', side: 'LR', z: 0.5, dy: -0.004, w: 0.04 }, { kind: 'text', side: 'LR', z: 0.43, dy: -0.022, text: 'UNSTABLE CORE', style: 'warn', col: '#ff8a2a', w: 0.06 },
        { kind: 'text', on: 'mag', side: 'LR', text: '⚠ EXP-002', style: 'warn', col: '#ffb21e', w: 0.042, dy: 0.004 }],
      desc: '갈라진 건메탈 틈으로 주황 빛 · 붉은빛이 불규칙하게 점멸 · 탄창 갈 때 코어에서 붉은 입자 · 살펴보면 코어가 강하게 빛남 · EXCLUSIVE — NEVER AVAILABLE AGAIN' },
    // LAST FRONTIER — 전설적인 초기 테스트 모델: 아이보리·은 총몸 · 짙은 남색 개머리판의 금빛 기하 문양과 별자리 · 총열을 따라 길게 이어진 금 상감 · 조준경 금테
    //  THE FIRST GENERATION 각인 · BETA-003 일련번호 · 개발 초기 테스트 기록 각인 · 별자리가 은은하게 반짝 · 살펴보면 별빛이 총몸을 따라 지나감 · 재장전 끝나면 금빛이 한 번
    t_kar98k_beta: { gun: 'kar98k', box: 'beta', rar: 6, tester: 1, no: '003', name: 'LAST FRONTIER', pat: 'frontier', pal: ['#0d1838', '#16275a', '#e2c27a', '#f6e6b8'], sc: 2.2, env: 1.15,
      body: { c: 0xe9e1cc, mr: [0.55, 0.26] }, furn: { p: 1, mr: [0.35, 0.3] }, steel: { c: 0xc8ced6, mr: [1, 0.16] },
      glow: { pat: 'frontier', c: 0xfff0c0, k: 2.0, anim: 7 }, glowMask: [0, 1, 0], flashK: 0.6, fx: { kind: 'frontier', c: 0xf2d590, c2: 0xffffff, tr: 0xffe9b0, pal: [0xf2d590, 0xffe9b0, 0xffffff, 0xc9a24a] },
      parts: 'frontier', en: 0xe9c87a, enK: 1.1, enAnim: 7,
      deco: [{ kind: 'emblem', no: '003', side: 'LR', z: 0.5, dy: 0.0, w: 0.036 }, { kind: 'text', side: 'LR', z: 0.63, dy: -0.03, text: 'THE FIRST GENERATION', style: 'engrave', col: '#e2c27a', w: 0.12 },
        { kind: 'text', side: 'LR', z: 0.43, dy: -0.032, text: 'BETA-003', style: 'engrave', col: '#e2c27a', w: 0.05 }, { kind: 'text', side: 'L', z: 0.13, dy: -0.03, text: 'TEST LOG v0.0.1 · 2026', style: 'engrave', col: '#cfae64', w: 0.06 },
        { kind: 'rim', col: 0xe9cf8a }],
      desc: '아이보리·은 총몸 · 남색 개머리판의 금빛 문양과 별자리 · 살펴보면 별빛이 총몸을 따라 지나감 · 재장전 끝나면 금빛 · EXCLUSIVE — NEVER AVAILABLE AGAIN' },
    // ---------- 엡실론 (v20): EPSILON — THE ABSOLUTE. 울트라레어 위 최상위 등급, 엡실론 금고(box 'eps')·교환소에서만 ----------
    //  총마다 다른 주제(겹치는 디자인 없음) · 공통: ε 엠블럼 + 컬렉션 번호(Ε-01~08) · 공중에서 회전하며 손에 붙는 꺼내기 · 살펴보기 중간에 한 바퀴 도는 전용 동작
    //  · 주제별 대기 효과 · 살펴보기 효과 · 처치 효과 · 획득 컷신(10_shop.js Cutscene) · 소유 번호(계정마다 다른 다섯 자리) · 성능은 일반 총과 같음
    //  fx.shot/hit: 사격·맞힘 입자는 기존 효과 모양을 이 스킨 색으로 · fx.kind: 처치·대기·살펴보기 주제
    e_awm_celestial: { gun: 'awm', box: 'eps', rar: 7, eps: 1, no: '01', name: 'CELESTIAL JUDGMENT', pat: 'nebula', pal: ['#04050b', '#3a1466', '#1c2a6e', '#e8c46a'], sc: 2.4, env: 1.0,
      body: { p: 1, mr: [0.55, 0.3] }, furn: { p: 1, mr: [0.5, 0.32] }, steel: { c: 0x1a1426, mr: [1, 0.2] },
      glow: { pat: 'nebula', c: 0xf2dcff, k: 2.2, anim: 7 }, glowMask: [1, 1, 0], fx: { kind: 'celestial', c: 0xe8c46a, c2: 0xc9a6ff, tr: 0xf2e2ff, pal: [0xfff0c0, 0xe8c46a, 0xc9a6ff, 0xffffff, 0x8a5cff], shot: 'frontier', hit: 'frontier' },
      parts: 'celestial', en: 0xffe6a8, enK: 2.4, enAnim: 7,
      deco: [{ kind: 'eps', no: '01', side: 'LR', z: 0.47, dy: -0.004, w: 0.04 }, { kind: 'text', side: 'L', z: 0.72, dy: -0.004, text: 'CELESTIAL JUDGMENT', style: 'engrave', col: '#e8c46a', w: 0.11 }, { kind: 'rim', col: 0xe8c46a, orn: 'stars' }],
      desc: '미드나이트 블랙 총몸에 성운이 흐르고 별이 반짝임 · 몸통 둘레를 별 고리가 공전 · 조준경 테두리에 별자리 장식 · 처치하면 별빛이 퍼졌다 사라짐', lore: '하늘이 내린 최후의 심판. 첫 번째 엡실론.' },
    e_m416_divine: { gun: 'm416', box: 'eps', rar: 7, eps: 1, no: '02', name: 'DIVINE OVERDRIVE', pat: 'pearl', pal: ['#eef2f6', '#d6dee7', '#8e9aa8', '#2f7bff'], sc: 2.6, env: 1.2,
      body: { p: 1, mr: [0.45, 0.22] }, furn: { p: 1, mr: [0.4, 0.25] }, steel: { c: 0xc4ccd4, mr: [1, 0.14] },
      glow: { pat: 'pearl', c: 0x3f8cff, k: 3.4, anim: 1 }, glowMask: [1, 1, 1], fx: { kind: 'divine', c: 0x3f8cff, c2: 0xbfe0ff, tr: 0x9fd0ff, pal: [0x3f8cff, 0x7fb6ff, 0xffffff, 0xbfe0ff], shot: 'zero', hit: 'zero' },
      parts: 'divine', en: 0x4a9bff, enK: 3.2, enAnim: 1,
      deco: [{ kind: 'eps', no: '02', side: 'LR', z: 0.32, dy: -0.004, w: 0.036 }, { kind: 'text', side: 'LR', z: 0.7, dy: -0.004, text: 'DIVINE OVERDRIVE', style: 'neon', col: '#4a9bff', w: 0.08 }],
      desc: '펄 화이트·실버 총몸 · 가운데 푸른 에너지 코어 · 총열 둘레 발광 판 · 살펴보면 코어가 단계적으로 점등 · 처치하면 푸른 파동', lore: '한계를 넘어선 출력. 신의 엔진.' },
    e_akm_infernal: { gun: 'akm', box: 'eps', rar: 7, eps: 1, no: '03', name: 'INFERNAL SOVEREIGN', pat: 'infernal', pal: ['#080809', '#1b0d10', '#d4141e', '#e9b23a'], sc: 3.0, env: 0.9,
      body: { p: 1, mr: [0.7, 0.36] }, furn: { c: 0x120607, mr: [0.6, 0.3] }, steel: { p: 1, mr: [0.85, 0.3] },
      glow: { pat: 'infernal', c: 0xff3a1a, k: 2.5, anim: 8 }, glowMask: [1, 0, 1], fx: { kind: 'infernal', c: 0xff2a1a, c2: 0xffb33a, tr: 0xff5a2a, pal: [0xff2a1a, 0xff6a1e, 0xffb33a, 0xd4141e], shot: 'flame', hit: 'chaos' },
      parts: 'infernal', en: 0xff4a1e, enK: 2.8, enAnim: 8,
      deco: [{ kind: 'eps', no: '03', side: 'LR', z: 0.5, dy: -0.004, w: 0.038 }, { kind: 'crown', on: 'mag', side: 'LR', w: 0.034, dy: -0.01, col: '#e9b23a' }, { kind: 'text', side: 'L', z: 0.38, dy: -0.024, text: 'INFERNAL SOVEREIGN', style: 'engrave', col: '#e9b23a', w: 0.08 }],
      desc: '검은 총몸의 붉은 균열 사이로 붉은 에너지가 천천히 흐름 · 탄창에 왕관 · 총구를 문 왕관 가시 · 처치하면 붉은 불꽃이 피어남', lore: '불꽃으로 세운 왕국의 마지막 왕.' },
    e_groza_void: { gun: 'groza', box: 'eps', rar: 7, eps: 1, no: '04', name: 'VOID REAPER', pat: 'rift', pal: ['#06040b', '#1c0d2c', '#a64bff', '#f0d8ff'], sc: 2.6, env: 0.8,
      body: { p: 1, mr: [0.5, 0.32] }, furn: { p: 1, mr: [0.4, 0.36] }, steel: { c: 0x150d22, mr: [0.9, 0.24] },
      glow: { pat: 'rift', c: 0xb45cff, k: 2.6, anim: 1 }, glowMask: [1, 1, 0], fx: { kind: 'voidr', c: 0xa64bff, c2: 0xe6c8ff, tr: 0xc48aff, pal: [0xa64bff, 0xc48aff, 0x5a1aa0, 0xe6c8ff], shot: 'void', hit: 'void' },
      parts: 'void2', en: 0xb45cff, enK: 3.0, enAnim: 2,
      deco: [{ kind: 'eps', no: '04', side: 'LR', z: 0.36, dy: -0.004, w: 0.036 }, { kind: 'text', side: 'R', z: 0.24, dy: -0.018, text: 'VOID REAPER', style: 'neon', col: '#c48aff', w: 0.06 }],
      desc: '공간이 찢어진 틈으로 보랏빛 별밭이 보임 · 총열 둘레 보라 입자 · 살펴보면 둘레 공간이 일그러짐 · 처치하면 작은 차원 균열', lore: '차원의 틈에서 돌아온 사신.' },
    e_aug_seraph: { gun: 'aug', box: 'eps', rar: 7, eps: 1, no: '05', name: 'PHANTOM SERAPH', pat: 'seraph', pal: ['#eaf2f4', '#c7d8dd', '#6f8790', '#35cfc4'], sc: 2.4, env: 1.2,
      body: { p: 1, mr: [0.35, 0.24] }, furn: { p: 1, mr: [0.3, 0.26] }, steel: { c: 0x8ea3ad, mr: [1, 0.12] },
      glow: { pat: 'seraph', c: 0x6ff5ea, k: 2.8, anim: 1 }, glowMask: [1, 1, 0], fx: { kind: 'seraph', c: 0x8ff5ec, c2: 0xffffff, tr: 0xcffaf6, pal: [0x8ff5ec, 0xcffaf6, 0xffffff, 0x6fe3da], shot: 'frost', hit: 'frost' },
      parts: 'seraph', en: 0x9ff8f0, enK: 2.4, enAnim: 1,
      deco: [{ kind: 'eps', no: '05', side: 'LR', z: 0.58, dy: -0.004, w: 0.034 }, { kind: 'crystal', on: 'mag', side: 'LR', w: 0.03, dy: -0.006 }, { kind: 'wings', z: 0.4, dy: 0.016, w: 0.17 }],
      desc: '아이스 화이트 도자기에 은빛 깃털 · 몸통의 금속 날개 장식 · 탄창의 크리스털 · 가끔 투명한 빛의 날개가 펼쳐짐 · 처치하면 크리스털 파편', lore: '천상에서 만든 기계 천사.' },
    e_amr_apocalypse: { gun: 'amr', box: 'eps', rar: 7, eps: 1, no: '06', name: 'APOCALYPSE ENGINE', pat: 'engine', pal: ['#121417', '#2a2d31', '#ff7a1a', '#d9b25a'], sc: 2.0, env: 1.0,
      body: { p: 1, mr: [0.85, 0.32] }, furn: { p: 1, mr: [0.8, 0.34] }, steel: { c: 0xd9b25a, mr: [1, 0.2] },
      glow: { pat: 'engine', c: 0xff7a1a, k: 2.6, anim: 9 }, glowMask: [1, 1, 0], fx: { kind: 'apocalypse', c: 0xff6a12, c2: 0xffc04a, tr: 0xff8a2a, pal: [0xff6a12, 0xff9a2a, 0xffc04a, 0xd9b25a], shot: 'ember', hit: 'ember' },
      parts: 'apocalypse', en: 0xff7a1a, enK: 3.4, enAnim: 9,
      deco: [{ kind: 'eps', no: '06', side: 'LR', z: 0.3, dy: -0.004, w: 0.04 }, { kind: 'text', side: 'LR', z: 0.62, dy: -0.006, text: 'APOCALYPSE ENGINE', style: 'warn', col: '#ff8a2a', w: 0.09 }],
      desc: '티타늄 블랙 판과 주황 열 배출구 · 가운데 대형 에너지 코어가 일정한 간격으로 밝아졌다 어두워짐 · 총열의 기계식 금속 판 · 처치하면 주황 에너지 파동', lore: '세계를 끝내기 위해 만든 엔진.' },
    e_kar98k_dynasty: { gun: 'kar98k', box: 'eps', rar: 7, eps: 1, no: '07', name: 'ETERNAL DYNASTY', pat: 'dynasty', pal: ['#efe6d2', '#d9cdb1', '#c9a24a', '#14204a'], sc: 2.2, env: 1.15,
      body: { c: 0x0f1012, mr: [0.6, 0.22] }, furn: { p: 1, mr: [0.35, 0.3] }, steel: { c: 0xd8b25a, mr: [1, 0.18] },
      glow: { pat: 'dynasty', c: 0xffe2a0, k: 1.3, anim: 7 }, glowMask: [0, 1, 0], flashK: 0.6, fx: { kind: 'dynasty', c: 0xe2c27a, c2: 0xffffff, tr: 0xffe7b0, pal: [0xe2c27a, 0xfff0c8, 0xc9a24a, 0xffffff], shot: 'frontier', hit: 'frontier' },
      parts: 'dynasty', en: 0xe9c87a, enK: 1.2, enAnim: 7,
      deco: [{ kind: 'eps', no: '07', side: 'LR', z: 0.5, dy: 0.0, w: 0.034 }, { kind: 'crest', side: 'LR', z: 0.17, dy: -0.034, w: 0.05 }, { kind: 'text', side: 'LR', z: 0.64, dy: -0.03, text: 'ETERNAL DYNASTY', style: 'engrave', col: '#e2c27a', w: 0.1 }, { kind: 'rim', col: 0xe2c27a, orn: 'gems' }],
      desc: '흑칠 총몸과 아이보리 개머리판의 금빛 아라베스크 · 개머리판의 왕실 문장 · 조준경 보석 장식 · 살펴보면 왕실 문장이 빛나며 회전 · 처치하면 금색 문양이 공중에', lore: '잊혀진 왕조가 남긴 왕실의 유물.' },
    e_dbs_omega: { gun: 'dbs', box: 'eps', rar: 7, eps: 1, no: '08', name: 'OMEGA BREAKER', pat: 'breaker', pal: ['#141619', '#262a2f', '#ff2fd0', '#b9c0c8'], sc: 2.4, env: 1.0,
      body: { p: 1, mr: [0.8, 0.3] }, furn: { p: 1, mr: [0.7, 0.32] }, steel: { c: 0xb9c0c8, mr: [1, 0.15] },
      glow: { pat: 'breaker', c: 0xff3fd8, k: 2.4, anim: 1 }, glowMask: [1, 1, 0], fx: { kind: 'omega', c: 0xff2fd0, c2: 0xffc8f4, tr: 0xff6ae0, pal: [0xff2fd0, 0xff8ae8, 0xffffff, 0xb9c0c8], shot: 'spark', hit: 'spark' },
      parts: 'omega', en: 0xff3fd8, enK: 3.0, enAnim: 1,
      deco: [{ kind: 'eps', no: '08', side: 'LR', z: 0.24, dy: -0.004, w: 0.036 }, { kind: 'text', side: 'LR', z: 0.52, dy: -0.034, text: 'Ω OMEGA BREAKER', style: 'neon', col: '#ff5ae0', w: 0.08 }],
      desc: '건메탈 블랙 패널이 갈라진 틈의 마젠타 빛 · 두 총열 둘레 발광 코일 · 총열 주변에 전기 스파크 · 처치하면 짧은 마젠타 충격파', lore: '모든 것을 부수는 마지막 문자.' },
    // ---------- 크리스마스 상자 (v20, box 'xmas'): 겨울 테마 · EXCLUSIVE(rar 8, xm) 3종은 전용 대기·살펴보기·사격·처치 효과·킬 로그 ----------
    // 크리스마스 2 (2026-12-24): 일반 스킨도 단색 대신 무늬 — 전나무 = 바늘잎 잔가지와 눈가루 · 스노우 화이트 = 쌓인 눈 그늘과 반짝이 · 핫 코코아 = 크림이 감도는 초콜릿 마블
    x_m416_pine: { gun: 'm416', box: 'xmas', rar: 1, name: '전나무', pat: 'xpine', pal: ['#10281a', '#24503a', '#3d7050', '#74aa7c', '#eef4f2'], sc: 3.2, body: { p: 1, mr: [0.08, 0.66] }, furn: { c: 0x6a4426, mr: [0, 0.6] } },
    x_vector_snow: { gun: 'vector', box: 'xmas', rar: 1, name: '스노우 화이트', pat: 'xsnowy', pal: ['#e6edf2', '#c2d2e0', '#ffffff', '#8eaac2'], sc: 3.0, body: { p: 1, mr: [0.1, 0.42] } },
    x_s686_cocoa: { gun: 's686', box: 'xmas', rar: 1, name: '핫 코코아', pat: 'xcocoa', pal: ['#4a2e22', '#2c1810', '#7a4a30', '#d8c4a8', '#f6ece0'], sc: 3.4, body: { p: 1, mr: [0.28, 0.42] }, furn: { c: 0xd8c4a8, mr: [0, 0.55] } },
    // 스웨터 = 진짜 뜨개코(V 코) 도안: 초록 띠의 흰 눈꽃 · 빨간 바탕의 흰 물결과 초록 트리 · 선물 포장 = 인쇄 무늬 빨간 포장지에 금 리본 열십자와 나비 리본
    x_akm_sweater: { gun: 'akm', box: 'xmas', rar: 3, name: '크리스마스 스웨터', pat: 'knitx', pal: ['#a8202c', '#f2efe6', '#2a7a3a'], sc: 2.8, body: { p: 1, mr: [0.05, 0.85] }, furn: { p: 1, mr: [0, 0.85] } },
    x_m16a4_wrap: { gun: 'm16a4', box: 'xmas', rar: 3, name: '선물 포장', pat: 'xwrap', pal: ['#c8202e', '#e8c45a', '#8a0f18', '#f6efe0', '#1f7a3a', '#7a5414'], sc: 2.6, body: { p: 1, mr: [0.2, 0.4] } },
    // 홀리 베리 = 초록 쇠 + 와인빛 나무에 금 덩굴과 호랑가시(빛나는 빨간 열매 — 모드 10 깜빡) · 골드 오너먼트 = 빨간 유리 장식 볼(금 띠 · 금 덩굴 · 금 반짝이)
    x_kar98k_holly: { gun: 'kar98k', box: 'xmas', rar: 4, name: '홀리 베리', pat: 'xholly', pal: ['#5a1a1e', '#0e2a18', '#d8b04a', '#c8141e', '#3f8a50', '#9ad09a', '#6a4a10'], env: 0.9, body: { c: 0x1d3a26, mr: [0.4, 0.4] }, furn: { p: 1, mr: [0.1, 0.38] }, steel: { c: 0xd8b04a, mr: [1, 0.22] },
      glow: { pat: 'xholly', c: 0xffffff, k: 1.6, anim: 10 }, glowMask: [0, 1, 0], sc: 3, lite: { kind: 'spark', c: 0xff3a4a, c2: 0xffe08a, lite: 1 } },
    x_beryl_ornament: { gun: 'beryl', box: 'xmas', rar: 4, name: '골드 오너먼트', pat: 'xbauble', pal: ['#b8202c', '#f3d77e', '#6a0e14', '#3a0608'], sc: 3.2, env: 1.0, body: { p: 1, mr: [0.9, 0.26] }, furn: { c: 0x17110e, mr: [0.15, 0.32] }, steel: { c: 0xe2bd58, mr: [1, 0.22] },
      lite: { kind: 'spark', c: 0xffd65a, c2: 0xfff1b8, lite: 1 } },
    // 오로라 서리 = 얼음빛 바탕의 서리 고사리 결정과 돋을새김 눈꽃 · 그 위로 오로라 띠가 초록·청록·보라로 흐름(모드 13)
    x_aug_aurora: { gun: 'aug', box: 'xmas', rar: 5, name: '오로라 서리', pat: 'xaurora', pal: ['#cfe2ee', '#7fa8c4', '#ffffff', '#3d6688', '#9fe8ff', '#b9a6ff'], sc: 3.0, env: 1.0, body: { p: 1, mr: [0.5, 0.3] }, furn: { p: 1, mr: [0.35, 0.34] }, steel: { c: 0xc8ecff, mr: [1, 0.16] },
      glow: { pat: 'xaurora', c: 0x5fffc8, k: 1.9, anim: 13 }, fx: { kind: 'frost', c: 0x7fffd0, c2: 0xeafcff, tr: 0x9bffe0 },
      parts: 'frost', en: 0x7fffd0, enK: 2.4, enAnim: 1, desc: '눈꽃 결정 위로 오로라 빛이 흐름 · 꺼내면 얼음 결정이 돋음 · 쏠 때 얼음 파편' },
    // EXCLUSIVE (v21 개편 — 더 크리스마스답게, id·번호·처치 효과 종류는 그대로라 이미 가진 사람도 새 모습으로)
    // TREETOP STAR(M416): 크리스마스트리를 입은 총 — 바늘잎 초록 · 금 반짝이 줄 · 둥근 장식 · 색색 전구가 저마다 깜빡(모드 10) · 위에 금빛 트리 별
    //  처치하면 하늘에서 큰 별이 내려와 꽂히고 별똥별이 쏟아짐
    xm_m416_northstar: { gun: 'm416', box: 'xmas', rar: 8, xm: 1, no: 'X1', name: 'TREETOP STAR', pat: 'xtree', pal: ['#0d3420', '#1d5a34', '#e0b850', '#c8141e', '#dfe4ea', '#2a6ad0'], sc: 2.2, env: 1.0,
      body: { p: 1, mr: [0.2, 0.5] }, furn: { p: 1, mr: [0.15, 0.55] }, steel: { c: 0xe0b850, mr: [1, 0.2] },
      glow: { pat: 'xtree', c: 0xffffff, k: 2.8, anim: 10 }, glowMask: [1, 1, 0], fx: { kind: 'xstar', c: 0xf2cf6a, c2: 0xff3a3a, tr: 0xffe9b0, pal: [0xf2cf6a, 0xff3a3a, 0x3aff6a, 0xffffff], shot: 'frontier', hit: 'frontier' },
      parts: 'xtree', en: 0xffd65a, enK: 2.2, enAnim: 7,
      deco: [{ kind: 'text', side: 'LR', z: 0.7, dy: -0.004, text: 'TREETOP STAR', style: 'engrave', col: '#f2cf6a', w: 0.08 }, { kind: 'rim', col: 0xe0b850, orn: 'stars' }],
      desc: '크리스마스트리를 입은 총 — 바늘잎 초록에 금 반짝이 줄과 둥근 장식, 색색 전구가 저마다 깜빡임 · 위에 금빛 트리 별 · 살펴보면 선물 포장이 풀리고 별이 떠오름 · 처치하면 큰 별이 내려와 꽂히고 별똥별이 쏟아짐', lore: '트리 꼭대기에서 가장 밝게 빛나는 별.' },
    // CANDY CANE(AKM): 빨강·흰·초록 캔디케인 줄 · 페퍼민트 사탕 · 빛나는 호랑가시 열매 · 총구에 줄무늬 사탕 고리, 옆에 작은 지팡이 사탕, 위에 빨간 나비 리본
    //  처치하면 거대한 선물 상자가 터지며 리본과 색종이가 쏟아짐
    xm_akm_candy: { gun: 'akm', box: 'xmas', rar: 8, xm: 1, no: 'X2', name: 'CANDY CANE', pat: 'xcandy', pal: ['#f6f2ea', '#c8141e', '#1f7a3a', '#e8b84a'], sc: 2.4, env: 1.1,
      body: { p: 1, mr: [0.3, 0.22] }, furn: { p: 1, mr: [0.25, 0.28] }, steel: { c: 0xe8c45a, mr: [1, 0.2] },
      glow: { pat: 'xcandy', c: 0xffffff, k: 2.4, anim: 10 }, glowMask: [1, 1, 0], fx: { kind: 'xgift', c: 0xff3a4a, c2: 0xffd65a, tr: 0xff7a7a, pal: [0xff3a4a, 0xffd65a, 0x3aff7a, 0xffffff], shot: 'spark', hit: 'spark' },
      parts: 'xcandy', en: 0xff3a4a, enK: 1.8, enAnim: 1,
      deco: [{ kind: 'text', side: 'LR', z: 0.66, dy: -0.004, text: 'CANDY CANE', style: 'neon', col: '#ff4a5a', w: 0.08 }, { kind: 'rim', col: 0xe8c45a, orn: 'gems' }],
      desc: '빨강·흰·초록 캔디케인 줄에 페퍼민트 사탕과 빛나는 호랑가시 열매 · 총구의 줄무늬 사탕 고리와 빨간 나비 리본 · 살펴보면 선물 포장이 풀리고 사탕이 총 둘레를 돎 · 처치하면 거대한 선물 상자가 터짐', lore: '착한 아이 명단에 오르지 못한 자들을 위한 선물.' },
    // WHITE CHRISTMAS(AWM): 눈 덮인 흰 총몸 · 금 테 두른 빨간 벨벳 리본 띠 · 호랑가시 · 얼음빛으로 빛나는 눈꽃 · 총구 눈꽃 왕관, 총열 아래 금방울 둘
    //  처치하면 거대한 눈꽃 문양이 돌고 얼음 가시가 솟으며 눈보라
    xm_awm_winter: { gun: 'awm', box: 'xmas', rar: 8, xm: 1, no: 'X3', name: 'WHITE CHRISTMAS', pat: 'xwhite', pal: ['#eef3f8', '#b4c6d8', '#b3121c', '#e0b850', '#9fe8ff'], sc: 2.4, env: 0.9,
      body: { p: 1, mr: [0.05, 0.62] }, furn: { c: 0x8e1018, mr: [0.0, 0.72] }, steel: { c: 0xe0b850, mr: [1, 0.18] },
      glow: { pat: 'xwhite', c: 0xffffff, k: 2.4, anim: 10 }, glowMask: [1, 0, 0], fx: { kind: 'xsnow', c: 0x9fe8ff, c2: 0xffffff, tr: 0xcff4ff, pal: [0x9fe8ff, 0xcff4ff, 0xffffff, 0xff3a4a], shot: 'frost', hit: 'frost' },
      parts: 'xwhite', en: 0x9fe8ff, enK: 2.4, enAnim: 1,
      deco: [{ kind: 'text', side: 'LR', z: 0.72, dy: -0.004, text: 'WHITE CHRISTMAS', style: 'engrave', col: '#e0b850', w: 0.1 }],
      desc: '눈 덮인 흰 총몸에 금 테 두른 빨간 벨벳 리본·개머리와 호랑가시 · 얼음빛 눈꽃이 깜빡임 · 총구의 눈꽃 왕관과 총열 아래 금방울 · 살펴보면 선물 포장이 풀리고 스노글로브 속 눈보라 · 처치하면 거대한 눈꽃 문양과 얼음 가시', lore: '눈 내리는 밤, 모든 창에 불이 켜지는 날.' },
    // ---------- v21 판처파우스트(보급상자 전용 로켓) 스킨 3종 — 탄두(head, kd 8)를 발사관과 따로 칠하고, 날아가는 로켓·폭발 모양까지 스킨을 따른다(06_boom.js) ----------
    //  head: 탄두 무늬(HEADPAT)·색·금속감 · 성능은 기본 판처파우스트와 같음
    // 핵탄두(울트라레어, 아스널 상자): 바랜 국방색 발사관에 초록 방사능 균열이 가이거 계수기처럼 지직거리며 빛남 · 노랑·검정 경고 띠와 방사능 표지
    //  탄두 = 노란 바탕의 검은 방사능 표지 · 꺼내면 경고 띠 봉쇄 고리·방사능 날개·초록 연료봉·계수기가 돋음 · 터지면 버섯구름
    g1_pzf_nuke: { gun: 'pzf', box: 'g1', rar: 5, name: '핵탄두', pat: 'nuke', pal: ['#20251a', '#424b31', '#e3bb1c', '#0d0e0b', '#a6ff4a'], sc: 2.6, env: 0.75,
      body: { p: 1, mr: [0.5, 0.58] }, furn: { c: 0x26221c, mr: [0.1, 0.72] }, steel: { c: 0x3c4232, mr: [0.85, 0.38] },
      head: { pat: 'nukeHead', pal: ['#d8ad16', '#a47c0b', '#121210', '#3a3a30'], sc: 6, mr: [0.25, 0.5] },
      glow: { pat: 'nuke', c: 0x8dff3a, k: 2.6, anim: 12 }, glowMask: [1, 0, 0], fx: { kind: 'nuke', c: 0x8dff3a, c2: 0xfff27a, tr: 0xa6ff5a },
      parts: 'nuke', en: 0x6cff2a, enK: 1.4, enAnim: 6,
      deco: [{ kind: 'text', side: 'LR', z: 0.13, dy: -0.002, text: '☢ NUCLEAR', style: 'warn', col: '#a6ff4a', w: 0.075 }],
      desc: '바랜 국방색 발사관에 초록 방사능 균열이 지직거리며 빛남 · 노란 탄두의 검은 방사능 표지 · 꺼내면 봉쇄 고리·방사능 날개·연료봉이 돋음 · 쏘면 초록 섬광 · 터지면 18m 버섯구름 · 처치하면 몸이 초록 재로 흩어짐' },
    // SANTA'S DELIVERY(크리스마스 EXCLUSIVE): 산타 옷을 입은 발사관 — 빨간 벨벳에 금 덩굴무늬와 반짝이 · 양 끝 흰 털 · 가운데 검은 벨트와 금 버클 · 썰매 방울 · 호랑가시
    //  탄두 = 반짝이는 빨간 크리스마스 장식 볼(금 띠·눈꽃) · 날아가는 로켓이 반짝이 가루를 뿌리고 방울 소리 · 터지면 크리스마스 불꽃놀이
    xm_pzf_santa: { gun: 'pzf', box: 'xmas', rar: 8, xm: 1, no: 'X4', name: "SANTA'S DELIVERY", pat: 'xsanta', pal: ['#5e0910', '#b3121c', '#e9c25a', '#fff6e6'], sc: 4.2, env: 1.0,
      body: { p: 1, mr: [0.06, 0.6] }, furn: { c: 0x1a1412, mr: [0.25, 0.42] }, steel: { c: 0xe9c25a, mr: [1, 0.2] },
      head: { pat: 'xornament', pal: ['#d01624', '#7a0810', '#f3d27a', '#ffffff'], sc: 7, mr: [0.6, 0.16] },
      glow: { pat: 'xsanta', c: 0xffffff, k: 2.2, anim: 10 }, glowMask: [1, 0, 0],
      fx: { kind: 'xsanta', c: 0xff3a4a, c2: 0xffd65a, tr: 0xffe0a0, pal: [0xff3a4a, 0xffd65a, 0x3aff7a, 0xffffff], shot: 'frontier', hit: 'spark' },
      parts: 'xsanta', en: 0xff2a3a, enK: 1.5, enAnim: 1,
      deco: [{ kind: 'text', side: 'LR', z: 0.3, dy: -0.002, text: "SANTA'S DELIVERY", style: 'engrave', col: '#e9c25a', w: 0.085 }],
      desc: '산타 옷을 입은 발사관 — 빨간 벨벳의 금 덩굴무늬와 반짝이 · 양 끝 흰 털 · 검은 벨트와 금 버클 · 썰매 방울 · 탄두는 빨간 크리스마스 장식 볼 · 로켓이 반짝이 가루를 뿌리며 날아감 · 터지면 큰 선물 상자가 솟아 뚜껑이 날아가며 크리스마스 불꽃놀이 · 살펴보면 선물 포장이 풀리고 탄두에 산타 모자', lore: '굴뚝이 없는 집에도 선물은 반드시 도착한다.' },
    // EVENT HORIZON(엡실론 Ε-09): 블랙홀 — 칠흑 발사관에 탄두 쪽으로 빨려 드는 강착 원반 빛줄기(뒤는 주황, 탄두에 가까울수록 푸르게)
    //  탄두 = 빛을 삼키는 거울 같은 검은 구 + 둘레에 빛나는 광자 고리와 도는 강착 원반 · 로켓은 원반을 두르고 날아감 · 터지면 블랙홀이 생겼다 무너지며 폭발
    e_pzf_horizon: { gun: 'pzf', box: 'eps', rar: 7, eps: 1, no: '09', name: 'EVENT HORIZON', pat: 'horizon', pal: ['#030306', '#140c26', '#ff9a3a', '#a8d0ff'], sc: 4.6, env: 1.0,
      body: { p: 1, mr: [0.6, 0.28] }, furn: { p: 1, mr: [0.5, 0.32] }, steel: { c: 0x15121c, mr: [1, 0.18] },
      head: { pat: 'horizonHead', pal: ['#010102', '#0c0818', '#ffb070', '#9ecbff'], sc: 5, mr: [0.95, 0.07] },
      glow: { pat: 'horizon', c: 0xffc890, k: 2.6, anim: 11 }, glowMask: [1, 1, 0],
      fx: { kind: 'horizon', c: 0xffa34a, c2: 0xb58cff, tr: 0xffd2a0, pal: [0xffa34a, 0xffe2b8, 0xb58cff, 0x9ecbff, 0xffffff], shot: 'void', hit: 'void' },
      parts: 'horizon', en: 0xff9a40, enK: 1.4, enAnim: 8,
      deco: [{ kind: 'eps', no: '09', side: 'LR', z: 0.707, dy: -0.034, w: 0.022 }, { kind: 'text', side: 'L', z: 0.13, dy: -0.002, text: 'EVENT HORIZON', style: 'neon', col: '#ffb070', w: 0.075 }],
      desc: '칠흑 발사관에 탄두 쪽으로 빨려 드는 강착 원반 빛줄기 · 빛을 삼키는 검은 탄두와 광자 고리 · 탄두 둘레를 도는 강착 원반 · 로켓이 원반을 두르고 날아감 · 터지면 큰 블랙홀이 1.5초 동안 빛과 흙을 빨아들이다 무너지며 폭발 · 처치하면 몸 둘레에 원반이 돌다 위아래로 제트', lore: '빛조차 돌아오지 못하는 경계 너머에서 날아온 탄.' },
    // ---------- 옷 상자에 2개씩 ----------
    br_s686_hunter: { gun: 's686', box: 'br', rar: 1, name: '사냥꾼', body: { c: 0x3b3e33, mr: [0.45, 0.45] }, furn: { c: 0x7a4626, mr: [0, 0.5] } },
    br_mini14_wood: { gun: 'mini14', box: 'br', rar: 3, name: '산림 위장', pat: 'camo', pal: ['#4e5636', '#3b4129', '#6a6a44', '#2b2b22'], sc: 3.5, body: { p: 1, mr: [0.1, 0.7] }, furn: { p: 1, mr: [0, 0.72] } },
    sp_p19_bubble: { gun: 'p19', box: 'sp', rar: 1, name: '버블검', body: { c: 0xff8cc8, mr: [0.05, 0.45] } },
    sp_tommy_plaid: { gun: 'tommy', box: 'sp', rar: 3, name: '버펄로 체크', pat: 'plaid', pal: ['#a3262c', '#1a0c0c', '#d84a44'], sc: 6, furn: { p: 1, mr: [0, 0.7] } },
    sup_win94_nickel: { gun: 'win94', box: 'sup', rar: 1, name: '니켈 실버', env: 1.0, body: { c: 0xc5c9ce, mr: [1, 0.3] } },
    sup_slr_digi: { gun: 'slr', box: 'sup', rar: 3, name: '디지털 정글', pat: 'digital', pal: ['#6b6e4b', '#4a4d33', '#8b8661', '#2e3023'], sc: 4.5, body: { p: 1, mr: [0.12, 0.7] }, furn: { p: 1, mr: [0, 0.7] } },
    // ---------- v26 총 스킨 8종 ----------
    //  희귀 = 색·무늬 · 초희귀 = 무늬 + 바뀐 부품 몇 개 + 약한 빛 · 슈퍼레어 = 전용 모양·빛 + 살펴보기 전용 효과(insp)
    //  울트라레어(mo) = 전용 모양·움직이는 부품 + 꺼내기·살펴보기·재장전·처치 전용 모션 (폭풍선 · 불씨 공방 라인, '폭풍과 불씨 상자' ss)
    //  insp: 살펴보기 효과 주제 · mo: 꺼내기(moDraw)·살펴보기(moInsp)·재장전(moReload)·처치(SkinFx KILL[fx.kind]) 전용 모션을 씀 — 성능(반동·장전 시간·피해)은 그대로
    g1_bizon_wolf: { gun: 'bizon', box: 'g1', rar: 1, name: '회색 늑대', pat: 'wolf', pal: ['#6c6f72', '#2c2e31', '#b4b7ba', '#141517'], sc: 4, body: { p: 1, mr: [0.04, 0.84] } },
    g1_win94_pioneer: { gun: 'win94', box: 'g1', rar: 1, name: '개척지', pat: 'walnut', pal: ['#86532a', '#4e2c12', '#b47c44', '#2e1808'], sc: 3.2, env: 0.9, body: { c: 0xc89a48, mr: [0.95, 0.3] }, furn: { p: 1, mr: [0, 0.38] }, steel: { c: 0x23262b, mr: [0.9, 0.32] } },
    // 녹슨 철판(초희귀): 리벳 박힌 철판에 번진 녹과 흘러내린 녹물 · 판 이음매가 아직 식지 않은 듯 희미하게 달아오름 · 옆 장갑판·총열 띠·덧댄 판
    g1_dp28_rust: { gun: 'dp28', box: 'g1', rar: 3, name: '녹슨 철판', pat: 'rustplate', pal: ['#5d4c3f', '#8e4a1e', '#c4722e', '#231f1c', '#7c8182'], sc: 3.2, body: { p: 1, mr: [0.55, 0.8] }, furn: { c: 0x4a3324, mr: [0, 0.86] }, steel: { c: 0x3e3530, mr: [0.7, 0.62] },
      glow: { pat: 'rustplate', c: 0xff7a2a, k: 0.7, anim: 1 }, glowMask: [1, 0, 0], parts: 'rustplate', en: 0xff6a1e, enK: 0.9, enAnim: 1 },
    // 재즈 클럽(초희귀): 검정 래커에 금 줄과 아르데코 부채 무늬 · 금 총구 테·지느러미 · 옆의 금 메달
    g2_tommy_jazz: { gun: 'tommy', box: 'g2', rar: 3, name: '재즈 클럽', pat: 'jazz', pal: ['#09080a', '#1d1a20', '#d8b04a', '#f6e09a'], sc: 2.6, env: 1.1, body: { p: 1, mr: [0.4, 0.14] }, furn: { p: 1, mr: [0.25, 0.16] }, steel: { c: 0xd8b04a, mr: [1, 0.2] },
      glow: { pat: 'jazz', c: 0xffd27a, k: 0.6, anim: 1 }, glowMask: [1, 1, 0], parts: 'jazz', en: 0xffd27a, enK: 0.8, enAnim: 1 },
    // 오로라 렌즈(슈퍼레어): 밤하늘 총몸을 따라 오로라 띠가 초록·청록·보라로 흐름 · 총구와 옆의 렌즈 · 살펴보면 오로라 커튼이 총 위로 피어오름
    g2_slr_aurora: { gun: 'slr', box: 'g2', rar: 4, name: '오로라 렌즈', insp: 'aurora', pat: 'aurora', pal: ['#04060e', '#0b1630', '#172a48', '#d8f4ff'], sc: 2.2, env: 0.9, body: { p: 1, mr: [0.45, 0.26] }, steel: { c: 0x9fb4c8, mr: [1, 0.14] },
      glow: { pat: 'aurora', c: 0x5affc0, k: 2.1, anim: 13 }, glowMask: [1, 0, 0], lite: { kind: 'aurora', hit: 'frost', c: 0x5affc0, c2: 0xb68aff, lite: 1 }, parts: 'aurora', en: 0x8affe0, enK: 1.8, enAnim: 1,
      desc: '밤하늘 총몸을 따라 오로라 띠가 초록·청록·보라로 흐름 · 총구와 옆의 오로라 렌즈 · 살펴보면 오로라 커튼이 총 위로 피어오름' },
    // 고요한 호수(슈퍼레어): 거울 같은 청록 총몸에 물결이 퍼지며 반짝임 · 총구 물방울 테·옆의 물결 문양 · 살펴보면 물결 고리가 총구까지 번지고 물방울이 떨어짐
    g1_m24_lake: { gun: 'm24', box: 'g1', rar: 4, name: '고요한 호수', insp: 'lake', pat: 'lake', pal: ['#0b3439', '#1a646a', '#5cb6b2', '#e4fffb'], sc: 2.4, env: 1.35, body: { p: 1, mr: [0.85, 0.1] }, steel: { c: 0xcfe8ea, mr: [1, 0.08] },
      glow: { pat: 'lake', c: 0xa6fff2, k: 1.4, anim: 14 }, glowMask: [1, 0, 0], lite: { kind: 'lake', hit: 'frost', c: 0x8ff5ff, c2: 0xe8ffff, lite: 1 }, parts: 'lake', en: 0xa6fff2, enK: 1.4, enAnim: 1,
      desc: '거울 같은 청록 총몸에 물결이 퍼지며 반짝임 · 총구 물방울 테와 옆의 물결 문양 · 살펴보면 물결 고리가 총구까지 번지고 물방울이 떨어짐' },
    // ⚡ 폭풍선 STORMLINE — 뇌운 사수(울트라레어): 먹구름 같은 짙은 회색 총몸에 청백 번개가 번쩍 · 총열을 감은 구리 코일 · 총열을 따라 흐르는 전류선 · 옆의 뇌운 축전기
    //  꺼내기 = 아래에서 올라오며 개머리판→총구로 전기가 흐름 · 살펴보기 = 옆으로 눕혀 탄창을 손바닥으로 툭 → 전기가 총 전체로 · 재장전 = 새 탄창 끼울 때 스파크 · 처치 = 작은 낙뢰
    ss_groza_storm: { gun: 'groza', box: 'ss', rar: 5, mo: 1, name: '뇌운 사수', pat: 'storm', pal: ['#272c33', '#3c434c', '#5d6772', '#12151a'], sc: 2.4, env: 0.85, body: { p: 1, mr: [0.7, 0.36] }, furn: { p: 1, mr: [0.6, 0.4] }, steel: { c: 0x39404a, mr: [0.9, 0.3] },
      glow: { pat: 'storm', c: 0xbfe6ff, k: 2.6, anim: 15 }, glowMask: [1, 1, 0], fx: { kind: 'storm', c: 0x8fd0ff, c2: 0xffffff, tr: 0xbfe6ff, pal: [0x8fd0ff, 0xcfeeff, 0xffffff, 0x5aa8ff], shot: 'spark', hit: 'spark' },
      parts: 'storm', en: 0xaee0ff, enK: 2.6, enAnim: 6,
      deco: [{ kind: 'text', side: 'LR', z: 0.36, dy: -0.016, text: 'STORMLINE', style: 'neon', col: '#9fd8ff', w: 0.07 }],
      desc: '먹구름 같은 짙은 회색 총몸에 청백 번개가 번쩍 · 총열을 감은 구리 코일과 전류선 · 꺼내면 개머리판에서 총구로 전기가 흐름 · 살펴보면 탄창을 툭 쳐 전기가 총 전체로 번짐 · 새 탄창을 끼우면 스파크 · 처치하면 작은 낙뢰', lore: '먹구름이 몰려오면 총이 먼저 운다.' },
    // 🔥 불씨 공방 EMBERWORKS — 용광 심장(울트라레어): 검게 그을린 무쇠 총몸의 주황 균열 · 옆의 용광 심장(쇠창살 속 쇳물) · 손잡이 옆 작은 풀무 · 총구에 맺힌 쇳물 방울
    //  꺼내기 = 슬라이드를 당기는 순간 균열을 따라 불이 퍼짐 · 살펴보기 = 총을 돌려 보다가 총구를 후 불면 연기와 불씨 · 재장전 = 빠지는 빈 탄창이 빨갛게 달아 있음 · 처치 = 쇳물 방울이 터지듯 튐
    ss_deagle_forge: { gun: 'deagle', box: 'ss', rar: 5, mo: 1, name: '용광 심장', pat: 'forge', pal: ['#121110', '#2a2522', '#ff6a1a', '#4a3a32'], sc: 3.6, env: 0.6, body: { p: 1, mr: [0.7, 0.58] }, furn: { c: 0x3a2416, mr: [0, 0.72] }, steel: { p: 1, mr: [0.75, 0.52] },
      glow: { pat: 'forge', c: 0xff6418, k: 2.7, anim: 16 }, glowMask: [1, 0, 1], fx: { kind: 'molten', c: 0xff6a1a, c2: 0xffc04a, tr: 0xff7a2a, pal: [0xff5a12, 0xff8a2a, 0xffc04a, 0xffe6a0], shot: 'ember', hit: 'ember' },
      parts: 'forge', en: 0xff7a22, enK: 2.6, enAnim: 8,
      deco: [{ kind: 'text', side: 'LR', z: 0.62, dy: 0.012, text: 'EMBERWORKS', style: 'engrave', col: '#ff9a4a', w: 0.06 }],
      desc: '검게 그을린 무쇠 총몸의 주황 균열 · 쇠창살 속에서 끓는 용광 심장과 작은 풀무 · 꺼내며 슬라이드를 당기면 균열을 따라 불이 퍼짐 · 살펴보다 총구를 후 불면 연기와 불씨 · 빠지는 빈 탄창이 빨갛게 달아 있음 · 처치하면 쇳물이 튐', lore: '식지 않는 심장으로 두드려 만든 총.' },
    // ---------- 패스 시즌 2 "AFTERGLOW · 잔광" 한정 총 스킨 6종 (v29) ----------
    //  box 'bp2' = BOXES 에 없는 상자 → 어떤 상자·교환소에도 나오지 않음 (패스 보상으로만) · pass: 2 = 시즌 2 패스 한정 표시용
    //  주제: 지평선 너머로 해가 지며 따뜻한 빛이 보랏빛 밤으로 바뀌는 순간 — 주황 #ff8a3d · 장미 #e0457b · 보라 #6b3fa0 · 남보라 #1b1530 · 금 #ffd27a · 불씨 #ff5a2a
    //  희귀(3) = 무늬 + 바뀐 부품 몇 개 + 약한 빛 · 슈퍼레어(4) = 전용 빛 애니메이션 + 살펴보기 효과(insp) · 울트라레어(5) = mo 전용 모션 전부 (fx.kind 'dusk')
    //  texS: 무늬 텍스처 크기 (희귀도 기본 256 대신) · 게임 성능(피해·연사·반동·장전 시간·탄창)은 그대로 — 보이는 것만 바뀜
    // 황혼 사냥꾼(S1897): 짙은 호두나무 개머리판이 손잡이 쪽 금빛 → 장미 → 개머리 끝 보랏빛으로 물듦 · 짙은 자두빛 총몸 · 옆의 황동 해 문양 상감 · 총열 황동 띠
    s2_s1897_dusk: { gun: 's1897', box: 'bp2', pass: 2, rar: 3, name: '황혼 사냥꾼', pat: 'duskwood', texS: 512, pal: ['#2a170e', '#4a2a17', '#ffd27a', '#ff8a3d', '#e0457b', '#6b3fa0', '#24163a'], sc: 1.0, env: 0.9, body: { c: 0x221a1f, mr: [0.85, 0.34] }, furn: { p: 1, mr: [0, 0.4] }, steel: { c: 0xc9a24a, mr: [1, 0.26] },
      glow: { pat: 'duskwood', c: 0xff9a4a, k: 0.35, anim: 1 }, glowMask: [0, 1, 0], parts: 'duskhunt', en: 0xffb060, enK: 1.1, enAnim: 1 },
    // 저녁 연기(MG3): 그을음 낀 숯빛 총몸에 달군 쇠처럼 주황 열선 띠(가운데 금빛 · 가장자리 보랏빛 템퍼 색) · 띠를 따라 열기가 총구 쪽으로 흐름 · 총열 방열 고리
    s2_mg3_ember: { gun: 'mg3', box: 'bp2', pass: 2, rar: 3, name: '저녁 연기', pat: 'emberband', texS: 512, pal: ['#1c1a19', '#2f2a27', '#ff5a2a', '#ff8a3d', '#ffd27a', '#6b3fa0', '#3a3532'], sc: 2.0, env: 0.7, body: { p: 1, mr: [0.55, 0.6] }, furn: { c: 0x231e1c, mr: [0.1, 0.7] }, steel: { c: 0x1b1817, mr: [0.85, 0.42] },
      glow: { pat: 'emberband', c: 0xff6a2a, k: 1.0, anim: 2 }, glowMask: [1, 0, 0], parts: 'smoke', en: 0xff7a32, enK: 1.2, enAnim: 1 },
    // 지평선(ASM Abakan): 총몸 위쪽은 주황 → 장미 → 보라 → 남보라로 저무는 하늘, 아래쪽은 노을이 비친 어두운 물 · 그 사이에 가는 금빛 지평선 · 총구 금테 · 옆의 지는 해 메달
    s2_asm_horizon: { gun: 'asm', box: 'bp2', pass: 2, rar: 3, name: '지평선', pat: 'skyline', texS: 512, pal: ['#120e22', '#1b1530', '#6b3fa0', '#e0457b', '#ff8a3d', '#ffd27a', '#2a1838'], sc: 2.2, env: 0.85, body: { p: 1, mr: [0.5, 0.34] }, furn: { p: 1, mr: [0.3, 0.4] }, steel: { c: 0x2a2238, mr: [0.9, 0.3] },
      glow: { pat: 'skyline', c: 0xffc06a, k: 1.0, anim: 1 }, glowMask: [1, 1, 0], parts: 'skyline', en: 0xffc06a, enK: 1.2, enAnim: 1 },
    // 잔광 행진(M249 · 슈퍼레어): 보랏빛 저녁 하늘에 길게 누운 구름 · 구름 아랫단이 금빛으로 물듦 · 마지막 햇빛 띠가 개머리판에서 총구로 행진하듯 지나가며 장미·보랏빛 잔광을 남김
    //  살펴보기 = 빛나는 지평선 띠가 총을 따라 천천히 지나가고, 지나간 자리에서 잔광 입자가 피어올라 보랏빛으로 사라짐
    s2_m249_afterglow: { gun: 'm249', box: 'bp2', pass: 2, rar: 4, name: '잔광 행진', insp: 'sunband', pat: 'marchglow', pal: ['#1a1330', '#33204f', '#e0457b', '#ff8a3d', '#ffd27a', '#6b3fa0'], sc: 2.6, env: 0.9, body: { p: 1, mr: [0.5, 0.3] }, furn: { p: 1, mr: [0.3, 0.36] }, steel: { c: 0xd9a95a, mr: [1, 0.22] },
      glow: { pat: 'marchglow', c: 0xffb45a, k: 1.6, anim: 23 }, glowMask: [1, 1, 0], lite: { kind: 'sunband', hit: 'ember', c: 0xff8a3d, c2: 0xffd27a, lite: 1 }, parts: 'march', en: 0xffb45a, enK: 1.6, enAnim: 1,
      desc: '보랏빛 저녁 하늘에 금빛 테를 두른 구름 · 마지막 햇빛 띠가 총을 따라 행진하며 잔광을 남김 · 살펴보면 빛나는 지평선 띠가 지나가고 잔광이 피어오름' },
    // 등불 사수(Mini14 · 슈퍼레어): 남보라 칠기 위에 금박 조각과 따뜻한 종이 등불 무늬(등불마다 따로 일렁임) · 청동 총열 · 옆에 매단 작은 등불 장식
    //  살펴보기 = 등불이 숨 쉬듯 크게 밝아지고, 총 둘레에서 따뜻한 빛 알갱이와 작은 등불 빛이 천천히 떠오름
    s2_mini14_lantern: { gun: 'mini14', box: 'bp2', pass: 2, rar: 4, name: '등불 사수', insp: 'lantern', pat: 'lantern', pal: ['#17112b', '#2b1d47', '#ff8a3d', '#ffd27a', '#e0457b', '#6b3fa0'], sc: 3.0, env: 1.0, body: { p: 1, mr: [0.45, 0.28] }, furn: { p: 1, mr: [0.25, 0.22] }, steel: { c: 0xb88a4a, mr: [1, 0.28] },
      glow: { pat: 'lantern', c: 0xffa44a, k: 1.7, anim: 24 }, glowMask: [1, 1, 0], lite: { kind: 'lantern', hit: 'ember', c: 0xffa44a, c2: 0xffe2a0, lite: 1 }, parts: 'lantern', en: 0xffb060, enK: 1.8, enAnim: 1,
      desc: '남보라 칠기 위의 금박과 따뜻한 종이 등불 무늬가 하나하나 일렁임 · 청동 총열과 옆에 매단 작은 등불 · 살펴보면 등불이 숨 쉬듯 밝아지며 빛 알갱이가 떠오름' },
    // ☀ AFTERGLOW(Beryl M762 · 울트라레어 · 패스 시즌 2 최종 보상): 총몸 전체가 해 지는 바다 — 지평선에 반쯤 걸린 해와 부채꼴 햇살, 금빛 테 구름, 물에 비친 빛기둥, 위쪽의 첫 별
    //  빛은 높이에 따라 금 → 장미 → 보라로, 해가 지고 다시 뜨듯 천천히 숨 쉼 · 총구의 해 왕관(햇살 가시) · 옆의 지는 해 메달 · 총열 덮개의 금빛 지평선 띠
    //  꺼내기 = 꺼진(밤) 총이 올라오며 아래에서 위로 빛이 차오름(거꾸로 가는 해넘이) → 끝에서 해 왕관이 번쩍 · 살펴보기 = 총을 들어 옆면을 보이면 총 뒤로 해가 지고(빛이 위에서 아래로 가라앉음) 별이 반짝이다가 다시 해가 뜸
    //  재장전 = 빠지는 헌 탄창이 금빛 → 보랏빛으로 식으며 떨어지고, 새 탄창이 맞물리면 탄창 우물에서 해돋이 고리 · 처치 = 쓰러진 자리에 지는 해 원반과 햇살이 바닥에 눕고 보랏빛으로 사그라듦 · 별이 뜸
    s2_beryl_afterglow: { gun: 'beryl', box: 'bp2', pass: 2, rar: 5, mo: 1, name: 'AFTERGLOW', pat: 'afterglow', pal: ['#0f0b1e', '#1b1530', '#6b3fa0', '#e0457b', '#ff8a3d', '#ffd27a', '#2a1a3e'], sc: 2.0, env: 0.95, body: { p: 1, mr: [0.6, 0.28] }, furn: { p: 1, mr: [0.45, 0.3] }, steel: { c: 0xe8b860, mr: [1, 0.2] },
      glow: { pat: 'afterglow', c: 0xffb060, k: 2.3, anim: 25 }, glowMask: [1, 1, 0], fx: { kind: 'dusk', c: 0xff8a3d, c2: 0xffd27a, tr: 0xffa04a, pal: [0xff8a3d, 0xffd27a, 0xe0457b, 0xffb070, 0x9a6bff], shot: 'dusk', hit: 'dusk' },
      parts: 'dusk', en: 0xffc070, enK: 2.4, enAnim: 1,
      deco: [{ kind: 'text', side: 'LR', z: 0.7, dy: -0.006, text: 'AFTERGLOW', style: 'neon', col: '#ffb070', w: 0.07 }],
      desc: '총몸 전체가 해 지는 바다 — 지평선에 걸린 해와 햇살 · 금빛 테 구름 · 물에 비친 빛기둥 · 빛이 높이에 따라 금 → 장미 → 보랏빛으로 숨 쉼 · 꺼내면 아래에서 위로 빛이 차오름 · 살펴보면 총 뒤로 해가 졌다가 다시 뜸 · 새 탄창을 끼우면 해돋이 고리 · 처치하면 바닥에 지는 해가 눕고 별이 뜸', lore: '해는 져도 빛은 한동안 남는다.' },
  };
  return S;
})();

const GunSkin = (() => {
  // ---------- 무늬 텍스처 (캔버스, 이어 붙여도 이음매 없음) ----------
  const TEX = {};
  const cv = (S) => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const W9 = (S, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function vnoise(rng, G) {
    const v = []; for (let i = 0; i < G * G; i++) v.push(rng());
    return (x, y) => {
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, X0 = ((x0 % G) + G) % G, Y0 = ((y0 % G) + G) % G, X1 = (X0 + 1) % G, Y1 = (Y0 + 1) % G;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return lerp(lerp(v[Y0 * G + X0], v[Y0 * G + X1], sx), lerp(v[Y1 * G + X0], v[Y1 * G + X1], sx), sy);
    };
  }
  function blob(c, S, x, y, r, rng) {
    const pts = []; for (let a = 0; a < 11; a++) { const t = a / 11 * TAU, rr = r * (0.55 + rng() * 0.7); pts.push([Math.cos(t) * rr * 1.5, Math.sin(t) * rr]); }
    W9(S, (dx, dy) => { c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py))); c.closePath(); c.fill(); });
  }
  const PAT = {
    camo(c, S, pal, rng) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let L = 1; L < pal.length; L++) { c.fillStyle = pal[L]; for (let i = 0; i < 22; i++) blob(c, S, rng() * S, rng() * S, S * (0.035 + rng() * 0.065), rng); }
    },
    digital(c, S, pal, rng) {
      const n1 = vnoise(rng, 6), n2 = vnoise(rng, 14), N = 64, cs = S / N;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const u = i / N, v = j / N, val = n1(u * 6, v * 6) * 0.62 + n2(u * 14, v * 14) * 0.38 + (rng() - 0.5) * 0.09;
        c.fillStyle = pal[val < 0.4 ? 0 : val < 0.52 ? 1 : val < 0.63 ? 2 : 3]; c.fillRect(i * cs, j * cs, cs + 0.6, cs + 0.6);
      }
    },
    tiger(c, S, pal, rng) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 28; i++) {
        const y = rng() * S, th = S * (0.012 + rng() * 0.026), f1 = 1 + Math.floor(rng() * 3), f2 = 3 + Math.floor(rng() * 4), p1 = rng() * TAU, p2 = rng() * TAU, x0 = rng() * S, len = S * (0.3 + rng() * 0.5);
        c.fillStyle = pal[rng() < 0.7 ? 1 : 2];
        const top = [], bot = [];
        for (let k = 0; k <= 24; k++) { const t = k / 24, x = x0 + t * len, b = y + Math.sin(t * TAU * f1 + p1) * th * 0.8, w = th * Math.sin(t * Math.PI); top.push([x, b - w * (0.8 + 0.4 * Math.sin(t * f2 * 5 + p2))]); bot.push([x, b + w * (0.5 + 0.5 * Math.sin(t * 13 + p1))]); }
        W9(S, (dx, dy) => { c.beginPath(); top.forEach(([x, yy], k) => (k ? c.lineTo(x + dx, yy + dy) : c.moveTo(x + dx, yy + dy))); for (let k = bot.length - 1; k >= 0; k--) c.lineTo(bot[k][0] + dx, bot[k][1] + dy); c.closePath(); c.fill(); });
      }
    },
    carbon(c, S, pal) {
      const n = 16, cs = S / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const hor = ((i + j) % 4) < 2, g = hor ? c.createLinearGradient(0, j * cs, 0, j * cs + cs) : c.createLinearGradient(i * cs, 0, i * cs + cs, 0);
        g.addColorStop(0, pal[0]); g.addColorStop(0.45, pal[1]); g.addColorStop(1, pal[2]);
        c.fillStyle = g; c.fillRect(i * cs, j * cs, cs, cs);
      }
    },
    engrave(c, S, pal, rng) {
      const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[0]); c.fillStyle = g; c.fillRect(0, 0, S, S);
      c.globalAlpha = 0.16; for (let y = 0; y < S; y += 2) { c.fillStyle = rng() < 0.5 ? pal[1] : pal[2]; c.fillRect(0, y, S, 1); } c.globalAlpha = 1;
      const lw = S / 256;
      for (let i = 0; i < 10; i++) {
        const x = rng() * S, y = rng() * S, r = S * (0.045 + rng() * 0.05), turns = 1.5 + rng() * 0.9, dir = rng() < 0.5 ? 1 : -1, a0 = rng() * TAU;
        const pts = []; for (let k = 0; k <= 70; k++) { const t = k / 70, a = a0 + dir * t * turns * TAU, rr = r * (1 - t * 0.82); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
        // 잎사귀 꼬리
        const tail = []; for (let k = 0; k <= 20; k++) { const t = k / 20, a = a0 - dir * t * 1.4; tail.push([Math.cos(a) * r * (1 + t * 1.2), Math.sin(a) * r * (1 + t * 1.2) + t * r * 0.4]); }
        W9(S, (dx, dy) => {
          for (const [col, off, w] of [[pal[3], 1.2, 2.6], [pal[2], 0, 1.6], [pal[1], -0.8, 0.7]]) {
            c.strokeStyle = col; c.lineWidth = w * lw; c.lineCap = 'round';
            for (const P of [pts, tail]) { c.beginPath(); P.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px + off, y + dy + py + off) : c.moveTo(x + dx + px + off, y + dy + py + off))); c.stroke(); }
          }
        });
      }
    },
    graffiti(c, S, pal, rng) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      const cols = pal.slice(1);
      for (let i = 0; i < 16; i++) {
        const col = cols[Math.floor(rng() * cols.length)], x = rng() * S, y = rng() * S, r = S * (0.025 + rng() * 0.06), drips = [];
        for (let d = 0; d < 3; d++) drips.push([(rng() - 0.5) * r * 1.4, r * (1 + rng() * 2.4), S * (0.006 + rng() * 0.008)]);
        const dots = []; for (let d = 0; d < 7; d++) { const a = rng() * TAU, rr = r * (1.2 + rng() * 0.9); dots.push([Math.cos(a) * rr, Math.sin(a) * rr, S * (0.003 + rng() * 0.006)]); }
        W9(S, (dx, dy) => {
          c.fillStyle = col; c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill();
          for (const [ox, len, w] of drips) { c.fillRect(x + dx + ox - w / 2, y + dy, w, len); c.beginPath(); c.arc(x + dx + ox, y + dy + len, w * 0.8, 0, TAU); c.fill(); }
          for (const [ox, oy, rr] of dots) { c.beginPath(); c.arc(x + dx + ox, y + dy + oy, rr, 0, TAU); c.fill(); }
        });
      }
      // 굵은 붓질 (검은 테 + 색)
      for (let i = 0; i < 7; i++) {
        const col = cols[Math.floor(rng() * (cols.length - 1))], P = [[rng() * S, rng() * S]]; for (let k = 0; k < 3; k++) P.push([P[0][0] + (rng() - 0.3) * S * 0.35, P[0][1] + (rng() - 0.5) * S * 0.25]);
        W9(S, (dx, dy) => {
          for (const [cc, w] of [[pal[pal.length - 1], 0.034], [col, 0.022]]) { c.strokeStyle = cc; c.lineWidth = S * w; c.lineCap = 'round'; c.beginPath(); c.moveTo(P[0][0] + dx, P[0][1] + dy); c.bezierCurveTo(P[1][0] + dx, P[1][1] + dy, P[2][0] + dx, P[2][1] + dy, P[3][0] + dx, P[3][1] + dy); c.stroke(); }
        });
      }
    },
    holo(c, S, pal, rng) {
      c.lineWidth = 2;
      for (let x = -S; x < S; x += 1) { c.strokeStyle = `hsl(${((x / S) * 720 % 360 + 360) % 360},88%,62%)`; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + S, S); c.stroke(); }
      for (let i = 0; i < 160; i++) { const x = rng() * S, y = rng() * S, r = S * (0.002 + rng() * 0.004); c.fillStyle = `rgba(255,255,255,${0.35 + rng() * 0.5})`; W9(S, (dx, dy) => { c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); }); }
    },
    checker(c, S, pal) { const n = 8, cs = S / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { c.fillStyle = pal[(i + j) % 2]; c.fillRect(i * cs, j * cs, cs, cs); } },
    // 크리스마스 스웨터 니트 (크리스마스 2): 32코 × 32단 진짜 뜨개 도안 — 코마다 V 자 두 가닥(가닥 윤기 · 아래 그늘 · 털실마다 조금씩 다른 색) + 보풀
    //  도안 (위 → 아래): 흰 단 · 빨강/흰 점선 · 초록 띠에 흰 눈꽃 · 점선 · 빨간 바탕에 흰 물결 · 초록 트리(흰 별) · 흰 점
    knitx(c, S, pal, rng) {
      const N = 32, u = S / N, R = pal[0], Wt = pal[1], G = pal[2];
      const FL = ['...#....', '.#.#.#..', '..###...', '#######.', '..###...', '.#.#.#..', '...#....'], TR = ['....#...', '....#...', '...###..', '..#####.', '...###..', '..#####.', '....#...'];
      const at = (i, r) => {
        if (r === 0 || r === 2 || r === 10 || r === 12) return Wt;
        if (r === 1 || r === 11) return i % 2 ? R : Wt;
        if (r >= 3 && r <= 9) return FL[r - 3][i % 8] === '#' ? Wt : G;
        if (r >= 16 && r <= 18) { const k = i % 4; return (r === 16 && k === 0) || (r === 17 && k % 2 === 1) || (r === 18 && k === 2) ? Wt : R; }
        if (r >= 21 && r <= 27) return TR[r - 21][(i + 4) % 8] === '#' ? (r === 21 ? Wt : G) : R;
        if (r === 30) return i % 4 === 1 ? Wt : R;
        return R;
      };
      c.fillStyle = '#1c0a0c'; c.fillRect(0, 0, S, S);
      for (let r = 0; r < N; r++) for (let i = 0; i < N; i++) {
        const x = i * u, y = r * u, col = at(i, r), jit = rng() * 0.12;
        for (const s of [-1, 1]) {
          c.save(); c.translate(x + u * (0.5 + s * 0.22), y + u * 0.52); c.rotate(s * 0.5);
          c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, u * 0.25, u * 0.56, 0, 0, TAU); c.fill();
          c.fillStyle = `rgba(0,0,0,${jit})`; c.fill();
          c.fillStyle = 'rgba(255,255,255,0.17)'; c.beginPath(); c.ellipse(-s * u * 0.04, -u * 0.14, u * 0.09, u * 0.3, 0, 0, TAU); c.fill();
          c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(s * u * 0.06, u * 0.26, u * 0.15, u * 0.22, 0, 0, TAU); c.fill();
          c.restore();
        }
      }
      // 보풀: 짧은 털실 가닥
      c.lineWidth = Math.max(1, S / 400); c.lineCap = 'round';
      for (let i = 0; i < 1400; i++) { const x = rng() * S, y = rng() * S, an = rng() * TAU, L = u * (0.3 + rng() * 0.5); c.strokeStyle = rng() < 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.1)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); c.stroke(); }
    },
    plaid(c, S, pal) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      c.fillStyle = 'rgba(14,6,6,0.55)'; for (const k of [0, S / 2]) { c.fillRect(0, k, S, S / 4); c.fillRect(k, 0, S / 4, S); }
      c.fillStyle = pal[2]; for (const k of [S * 0.375, S * 0.875]) { c.globalAlpha = 0.5; c.fillRect(0, k, S, S / 64); c.fillRect(k, 0, S / 64, S); c.globalAlpha = 1; }
    },
  };
  // 무늬 + 빛 지도를 같이 만드는 것들 (빛 지도는 흰 = 빛남)
  const PAT2 = {
    lava(S, pal, rng) {
      const N = 24, P = []; for (let i = 0; i < N; i++) P.push([rng() * S, rng() * S]);
      const a = cv(S), g = cv(S), ac = a.getContext('2d'), gc = g.getContext('2d'), A = ac.createImageData(S, S), Gd = gc.createImageData(S, S), n1 = vnoise(rng, 8);
      const c0 = rgb(pal[0]), c1 = rgb(pal[1]), c2 = rgb(pal[2]), H = S / 2;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let d1 = 1e9, d2 = 1e9;
        for (const [px, py] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > H) dx = S - dx; if (dy > H) dy = S - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        const e = Math.sqrt(d2) - Math.sqrt(d1), crack = clamp(1 - e / (S * 0.016), 0, 1), heat = clamp(1 - e / (S * 0.07), 0, 1), nz = n1(x / S * 8, y / S * 8);
        const i4 = (y * S + x) * 4, k = nz * 0.7 + 0.15, hot = Math.max(crack, heat * 0.25);
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = lerp(lerp(c0[ch], c1[ch], k), c2[ch], hot);
        A.data[i4 + 3] = 255;
        const gv = clamp(Math.pow(crack, 1.3) + heat * heat * 0.3, 0, 1) * 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = gv; Gd.data[i4 + 3] = 255;
      }
      ac.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      return { alb: a, glow: g };
    },
    scales(S, pal) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), n = 8, s = S / n, lw = S / 256;
      c.fillStyle = pal[3]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      // 아래 줄부터 그려서 위 줄 비늘의 둥근 끝이 아래 줄 비늘 윗부분을 덮게 (물고기 비늘)
      for (let row = n * 2 + 1; row >= -2; row--) {
        const y = row * s * 0.5, off = (((row % 2) + 2) % 2) * s * 0.5;
        for (let col = -1; col <= n; col++) {
          const x = col * s + off, path = (cx) => { cx.beginPath(); cx.moveTo(x - s / 2, y - s * 0.22); cx.quadraticCurveTo(x - s / 2, y + s * 0.42, x, y + s * 0.5); cx.quadraticCurveTo(x + s / 2, y + s * 0.42, x + s / 2, y - s * 0.22); cx.closePath(); };
          const gr = c.createRadialGradient(x, y - s * 0.1, s * 0.05, x, y + s * 0.1, s * 0.62); gr.addColorStop(0, pal[1]); gr.addColorStop(0.75, pal[0]); gr.addColorStop(1, pal[3]);
          path(c); c.fillStyle = gr; c.fill(); c.strokeStyle = pal[2]; c.lineWidth = 1.8 * lw; c.stroke();
          path(gc); gc.fillStyle = '#000'; gc.fill(); gc.strokeStyle = '#fff'; gc.lineWidth = 1.5 * lw; gc.stroke();
        }
      }
      return { alb: a, glow: g };
    },
    glitch(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d');
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (let i = 0; i < 70; i++) {
        const w = S * (0.03 + rng() * 0.22), h = S * (0.008 + rng() * 0.05), x = rng() * S, y = rng() * S, col = pal[1 + Math.floor(rng() * (pal.length - 1))], lit = rng() < 0.32;
        W9(S, (dx, dy) => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, h); if (lit) { gc.fillStyle = `rgba(255,255,255,${0.55 + rng() * 0.45})`; gc.fillRect(x + dx, y + dy, w, h); } });
      }
      gc.fillStyle = 'rgba(255,255,255,0.22)'; for (let y = 0; y < S; y += 6) gc.fillRect(0, y, S, 1);
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < S; y += 3) c.fillRect(0, y, S, 1);
      return { alb: a, glow: g };
    },
    // ---------- 테스터 무늬 (v20) ----------
    // ZERO PROTOCOL: 티타늄 흰 장갑판(모서리 깎임·위쪽 반사·나사) + 검은 기계 패널(통풍 슬롯). 줄·판 경계가 정확히 S 로 나뉘어 이어 붙여도 맞음
    //  빛 지도 = 판 사이 틈(옅게) + 검은 패널 안의 직각 회로와 마디(밝게)
    armor(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, gap = 2.6 * lw;
      c.fillStyle = pal[3]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const split = (L, n) => { const w = []; let s = 0; for (let i = 0; i < n; i++) { const v = 0.6 + rng(); w.push(v); s += v; } let acc = 0; return w.map((v) => { const o = [acc, v / s * L]; acc += v / s * L; return o; }); };
      for (const [y, h] of split(S, 5)) for (const [x, w] of split(S, 2 + Math.floor(rng() * 3))) {
        const x0 = x + gap / 2, y0 = y + gap / 2, W = w - gap, H = h - gap, cut = Math.min(W, H) * 0.18, dark = rng() < 0.32;
        const plate = (cx) => { cx.beginPath(); cx.moveTo(x0 + cut, y0); cx.lineTo(x0 + W, y0); cx.lineTo(x0 + W, y0 + H - cut); cx.lineTo(x0 + W - cut, y0 + H); cx.lineTo(x0, y0 + H); cx.lineTo(x0, y0 + cut); cx.closePath(); };
        gc.strokeStyle = 'rgba(255,255,255,0.45)'; gc.lineWidth = 1.2 * lw; plate(gc); gc.stroke();
        if (!dark) {
          const gr = c.createLinearGradient(0, y0, 0, y0 + H); gr.addColorStop(0, '#fbfdfe'); gr.addColorStop(0.18, pal[1]); gr.addColorStop(1, pal[2]); plate(c); c.fillStyle = gr; c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.4 * lw; c.beginPath(); c.moveTo(x0 + cut, y0 + 1.5 * lw); c.lineTo(x0 + W - 2 * lw, y0 + 1.5 * lw); c.stroke();
          c.strokeStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.moveTo(x0 + 2 * lw, y0 + H - 1.5 * lw); c.lineTo(x0 + W - cut, y0 + H - 1.5 * lw); c.stroke();
          if (rng() < 0.5) { c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = lw; const yy = y0 + H * (0.3 + rng() * 0.4); c.beginPath(); c.moveTo(x0 + W * 0.1, yy); c.lineTo(x0 + W * 0.9, yy); c.stroke(); }
          c.fillStyle = '#8a939b'; for (const [sx, sy] of [[x0 + 4 * lw + cut * 0.4, y0 + 4 * lw], [x0 + W - 4 * lw, y0 + H - 4 * lw - cut * 0.4]]) { c.beginPath(); c.arc(sx, sy, 1.6 * lw, 0, TAU); c.fill(); }
        } else {
          plate(c); c.fillStyle = pal[0]; c.fill();
          c.fillStyle = '#060708'; const n = Math.max(2, Math.floor(W / (9 * lw))); for (let i = 0; i < n; i++) c.fillRect(x0 + W * 0.12 + i * (W * 0.76 / n), y0 + H * 0.25, W * 0.76 / n * 0.45, H * 0.5);
          // 직각 회로: 패널 안을 몇 번 꺾으며 지나감 + 끝 마디
          gc.strokeStyle = '#fff'; gc.fillStyle = '#fff'; gc.lineWidth = 1.5 * lw; gc.lineJoin = 'round';
          for (let k = 0; k < 2; k++) {
            let px = x0 + W * (0.1 + rng() * 0.2), py = y0 + H * (0.2 + rng() * 0.6); gc.beginPath(); gc.moveTo(px, py);
            for (let s2 = 0; s2 < 3; s2++) { if (s2 % 2 === 0) px = Math.min(x0 + W * 0.92, px + W * (0.15 + rng() * 0.3)); else py = clamp(py + (rng() - 0.5) * H * 0.6, y0 + H * 0.12, y0 + H * 0.88); gc.lineTo(px, py); }
            gc.stroke(); gc.beginPath(); gc.arc(px, py, 2.4 * lw, 0, TAU); gc.fill();
          }
        }
      }
      return { alb: a, glow: g };
    },
    // CHAOS CORE: 다크 건메탈(가로로 긁힌 결) + 가늘게 갈라진 틈(셀 경계)에서 주황 빛. 틈 둘레만 살짝 달아오름
    fracture(S, pal, rng) {
      const N = 30, P = []; for (let i = 0; i < N; i++) P.push([rng() * S, rng() * S]);
      const a = cv(S), g = cv(S), ac = a.getContext('2d'), gc = g.getContext('2d'), A = ac.createImageData(S, S), Gd = gc.createImageData(S, S), n1 = vnoise(rng, 10), n2 = vnoise(rng, 40);
      const c0 = rgb(pal[0]), c1 = rgb(pal[1]), c2 = rgb(pal[2]), H = S / 2;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let d1 = 1e9, d2 = 1e9;
        for (const [px, py] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > H) dx = S - dx; if (dy > H) dy = S - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        const e = Math.sqrt(d2) - Math.sqrt(d1), crack = clamp(1 - e / (S * 0.008), 0, 1), heat = clamp(1 - e / (S * 0.028), 0, 1);
        const k = n1(x / S * 10, y / S * 10) * 0.55 + n2(x / S * 40, y / S * 4) * 0.35, i4 = (y * S + x) * 4, hot = Math.pow(crack, 1.4) * 0.95 + heat * heat * 0.12;
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = lerp(lerp(c0[ch], c1[ch], k), c2[ch], hot);
        A.data[i4 + 3] = 255;
        const gv = clamp(Math.pow(crack, 1.3) + heat * heat * 0.22, 0, 1) * 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = gv; Gd.data[i4 + 3] = 255;
      }
      ac.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      return { alb: a, glow: g };
    },
    // LAST FRONTIER: 짙은 남색 + 샴페인 골드 기하 문양(사선 겹줄 · 지그재그 띠 · 계단 마름모) + 별과 별자리(점을 잇는 가는 선)
    //  빛 지도 = 별(빛 번짐) + 별자리 선(옅게). 금 문양은 빛나지 않고 금속처럼
    frontier(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      const bg = c.createLinearGradient(0, 0, S, S); bg.addColorStop(0, pal[0]); bg.addColorStop(0.5, pal[1]); bg.addColorStop(1, pal[0]); c.fillStyle = bg; c.fillRect(0, 0, S, S);
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      c.strokeStyle = pal[2]; c.lineCap = 'square';
      // 사선 겹줄 (기울기 1 → S 마다 반복되어 이어짐)
      for (const off of [0, S / 2]) for (const dd of [0, 5 * lw]) { c.lineWidth = (dd ? 1.2 : 2.4) * lw; for (const k of [-S, 0, S]) { c.beginPath(); c.moveTo(off + dd + k, 0); c.lineTo(off + dd + k + S, S); c.stroke(); } }
      // 지그재그 띠 두 줄
      for (const y0 of [S * 0.25, S * 0.75]) { c.lineWidth = 2 * lw; for (const dy of [-6 * lw, 6 * lw]) { c.beginPath(); for (let x = 0; x <= S; x += S / 16) { const yy = y0 + dy + ((x / (S / 16)) % 2 ? -8 * lw : 8 * lw); x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); } }
      // 계단 마름모 (가로·세로 S/4 간격)
      c.fillStyle = pal[2];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const cx = (i + 0.5) * S / 4 + (j % 2) * S / 8, cy = (j + 0.5) * S / 4, s = 3 * lw;
        W9(S, (dx, dy) => { for (let r = 0; r < 3; r++) for (let q = -r; q <= r; q++) { const sx = cx + dx + q * s * 2; c.fillRect(sx - s * 0.8, cy + dy + (r - 2) * s * 2 - s * 0.8, s * 1.6, s * 1.6); if (r < 2) c.fillRect(sx - s * 0.8, cy + dy + (2 - r) * s * 2 - s * 0.8, s * 1.6, s * 1.6); } });
      }
      // 별과 별자리
      const star = (x, y, r, b) => W9(S, (dx, dy) => {
        c.fillStyle = b > 0.7 ? pal[3] : 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(x + dx, y + dy, r * 0.7, 0, TAU); c.fill();
        const gr = gc.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * 3); gr.addColorStop(0, `rgba(255,255,255,${b})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(x + dx - r * 3, y + dy - r * 3, r * 6, r * 6);
        if (b > 0.75) { gc.strokeStyle = `rgba(255,255,255,${b * 0.8})`; gc.lineWidth = 0.8 * lw; gc.beginPath(); gc.moveTo(x + dx - r * 4, y + dy); gc.lineTo(x + dx + r * 4, y + dy); gc.moveTo(x + dx, y + dy - r * 4); gc.lineTo(x + dx, y + dy + r * 4); gc.stroke(); }
      });
      for (let i = 0; i < 70; i++) star(rng() * S, rng() * S, (0.8 + rng() * 1.2) * lw, 0.25 + rng() * 0.45);
      for (let k = 0; k < 4; k++) {
        const pts = []; let x = rng() * S, y = rng() * S; for (let i = 0; i < 5 + Math.floor(rng() * 3); i++) { pts.push([x, y]); x += (rng() - 0.3) * S * 0.12; y += (rng() - 0.5) * S * 0.12; }
        W9(S, (dx, dy) => { for (const [cx2, col, w2, al] of [[c, pal[3], 1, 0.55], [gc, '#fff', 1.1, 0.35]]) { cx2.strokeStyle = col; cx2.globalAlpha = al; cx2.lineWidth = w2 * lw; cx2.beginPath(); pts.forEach(([px, py], i) => (i ? cx2.lineTo(px + dx, py + dy) : cx2.moveTo(px + dx, py + dy))); cx2.stroke(); cx2.globalAlpha = 1; } });
        for (const [px, py] of pts) star(px, py, (1.6 + rng()) * lw, 0.8 + rng() * 0.2);
      }
      return { alb: a, glow: g };
    },
    // ---------- 엡실론 무늬 (v20) — 총마다 다른 주제 ----------
    // CELESTIAL JUDGMENT: 미드나이트 블랙에 보라·남색 성운 + 별 + 가는 금빛 기하 선. 빛 지도 = 별 + 옅은 성운
    nebula(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      c.globalCompositeOperation = 'lighter'; gc.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const x = rng() * S, y = rng() * S, r = S * (0.06 + rng() * 0.16), col = rng() < 0.55 ? pal[1] : pal[2], al = 0.22 + rng() * 0.3;
        W9(S, (dx, dy) => { const gr = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = al; c.fillStyle = gr; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
          const g2 = gc.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g2.addColorStop(0, 'rgba(255,255,255,0.18)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); gc.globalAlpha = al; gc.fillStyle = g2; gc.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); });
      }
      c.globalAlpha = 1; gc.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; gc.globalCompositeOperation = 'source-over';
      c.strokeStyle = pal[3]; c.lineWidth = 1.4 * lw;
      for (const k of [-S, 0, S]) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + S, S); c.stroke(); c.beginPath(); c.moveTo(k + S * 0.5 + 5 * lw, 0); c.lineTo(k + S * 1.5 + 5 * lw, S); c.stroke(); }
      for (let i = 0; i < 4; i++) { const x = (i + 0.5) * S / 4, y = ((i * 3) % 4 + 0.5) * S / 4, s = 6 * lw; W9(S, (dx, dy) => { c.beginPath(); c.moveTo(x + dx, y + dy - s); c.lineTo(x + dx + s * 0.7, y + dy); c.lineTo(x + dx, y + dy + s); c.lineTo(x + dx - s * 0.7, y + dy); c.closePath(); c.stroke(); }); }
      for (let i = 0; i < 120; i++) {
        const x = rng() * S, y = rng() * S, r = (0.5 + rng() * (rng() < 0.1 ? 2 : 0.9)) * lw, b = 0.3 + rng() * 0.7;
        W9(S, (dx, dy) => { c.fillStyle = rng() < 0.2 ? pal[3] : '#ffffff'; c.globalAlpha = b; c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); c.globalAlpha = 1;
          const gr = gc.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * 3.5); gr.addColorStop(0, `rgba(255,255,255,${b})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); gc.fillStyle = gr; gc.fillRect(x + dx - r * 4, y + dy - r * 4, r * 8, r * 8); });
      }
      return { alb: a, glow: g };
    },
    // DIVINE OVERDRIVE: 진주빛 흰 판(은은한 무지갯빛) + 은색 곡선 이음매 + 푸른 발광 선
    pearl(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      const bg = c.createLinearGradient(0, 0, 0, S); bg.addColorStop(0, pal[0]); bg.addColorStop(0.5, pal[1]); bg.addColorStop(1, pal[0]); c.fillStyle = bg; c.fillRect(0, 0, S, S);
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (let i = 0; i < 14; i++) { const x = rng() * S, y = rng() * S, r = S * (0.1 + rng() * 0.2), col = ['rgba(170,200,255,0.18)', 'rgba(255,200,235,0.14)', 'rgba(200,255,240,0.12)'][i % 3]; W9(S, (dx, dy) => { const gr = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      for (let k = 0; k < 4; k++) {
        const y0 = (k + 0.5) * S / 4, amp = S * 0.05 * (rng() - 0.5), ph = rng() * TAU, lit = k % 2 === 0;
        const path = (cx, dy) => { cx.beginPath(); for (let x = 0; x <= S; x += S / 32) { const y = y0 + dy + Math.sin(x / S * TAU + ph) * amp; x ? cx.lineTo(x, y) : cx.moveTo(x, y); } };
        for (const dy of [-S, 0, S]) {
          c.strokeStyle = 'rgba(60,70,85,0.75)'; c.lineWidth = 2.8 * lw; path(c, dy); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1 * lw; path(c, dy + 1.8 * lw); c.stroke();
          { gc.strokeStyle = lit ? '#fff' : 'rgba(255,255,255,0.55)'; gc.lineWidth = 2.6 * lw; path(gc, dy - 3.4 * lw); gc.stroke(); c.strokeStyle = pal[3]; c.lineWidth = 2.2 * lw; path(c, dy - 3.4 * lw); c.stroke(); }
        }
      }
      for (let i = 0; i < 6; i++) { const x = rng() * S, y = rng() * S, s = 4 * lw; W9(S, (dx, dy) => { c.strokeStyle = pal[2]; c.lineWidth = 1.2 * lw; c.beginPath(); c.moveTo(x + dx - s, y + dy); c.lineTo(x + dx, y + dy - s); c.lineTo(x + dx + s, y + dy); c.stroke(); gc.strokeStyle = 'rgba(255,255,255,0.7)'; gc.beginPath(); gc.moveTo(x + dx - s, y + dy); gc.lineTo(x + dx, y + dy - s); gc.lineTo(x + dx + s, y + dy); gc.stroke(); }); }
      return { alb: a, glow: g };
    },
    // INFERNAL SOVEREIGN: 검은 바탕의 진홍 균열(틈 가운데는 용암 금색) + 금빛 왕실 덩굴 무늬
    infernal(S, pal, rng) {
      const r = PAT2.fracture(S, [pal[0], pal[1], pal[2]], rng), c = r.alb.getContext('2d'), lw = S / 256;
      c.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const x = rng() * S, y = rng() * S, R = S * (0.05 + rng() * 0.04), dir = rng() < 0.5 ? 1 : -1, a0 = rng() * TAU, pts = [];
        for (let k = 0; k <= 50; k++) { const t = k / 50, an = a0 + dir * t * 2.2 * TAU, rr = R * (1 - t * 0.85); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
        W9(S, (dx, dy) => { for (const [col, w] of [['rgba(40,20,0,0.6)', 2.4], [pal[3], 1.3]]) { c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py))); c.stroke(); } });
      }
      return r;
    },
    // VOID REAPER: 검보라 바탕에 공간이 찢어진 틈(들쭉날쭉한 조각) — 틈 안은 보랏빛 별밭, 가장자리는 네온 보라
    rift(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, n1 = vnoise(rng, 8);
      const img = c.createImageData(S, S), c0 = rgb(pal[0]), c1 = rgb(pal[1]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = n1(x / S * 8, y / S * 8), i4 = (y * S + x) * 4; for (let ch = 0; ch < 3; ch++) img.data[i4 + ch] = lerp(c0[ch], c1[ch], k); img.data[i4 + 3] = 255; }
      c.putImageData(img, 0, 0); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (let i = 0; i < 6; i++) {
        const x = rng() * S, y = rng() * S, L = S * (0.18 + rng() * 0.22), an = rng() * Math.PI, w = S * (0.012 + rng() * 0.02), top = [], bot = [];
        for (let k = 0; k <= 10; k++) { const t = k / 10, j = (rng() - 0.5) * w * 0.8, ww = w * Math.sin(t * Math.PI) * (0.6 + rng() * 0.6); const px = Math.cos(an) * (t - 0.5) * L, py = Math.sin(an) * (t - 0.5) * L, nx = -Math.sin(an), ny = Math.cos(an); top.push([px + nx * (ww + j), py + ny * (ww + j)]); bot.push([px - nx * (ww - j), py - ny * (ww - j)]); }
        const shape = (cx, dx, dy) => { cx.beginPath(); top.forEach(([px, py], k) => (k ? cx.lineTo(x + dx + px, y + dy + py) : cx.moveTo(x + dx + px, y + dy + py))); for (let k = bot.length - 1; k >= 0; k--) cx.lineTo(x + dx + bot[k][0], y + dy + bot[k][1]); cx.closePath(); };
        W9(S, (dx, dy) => {
          shape(c, dx, dy); const gr = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, L * 0.5); gr.addColorStop(0, pal[3]); gr.addColorStop(0.3, pal[2]); gr.addColorStop(1, '#1a0630'); c.fillStyle = gr; c.fill();
          c.strokeStyle = pal[2]; c.lineWidth = 1.6 * lw; c.stroke();
          shape(gc, dx, dy); gc.strokeStyle = '#fff'; gc.lineWidth = 2.2 * lw; gc.stroke(); gc.fillStyle = 'rgba(255,255,255,0.25)'; gc.fill();
        });
      }
      for (let i = 0; i < 70; i++) { const x = rng() * S, y = rng() * S, r = (0.5 + rng()) * lw; W9(S, (dx, dy) => { c.fillStyle = 'rgba(230,200,255,0.8)'; c.beginPath(); c.arc(x + dx, y + dy, r, 0, TAU); c.fill(); }); }
      return { alb: a, glow: g };
    },
    // PHANTOM SERAPH: 아이스 화이트 도자기 바탕 + 은빛 깃털(가운데 깃대 + 깃가지) 줄지어 겹침. 빛 지도 = 깃대(옅은 청록)
    seraph(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      const bg = c.createLinearGradient(0, 0, S, S); bg.addColorStop(0, pal[0]); bg.addColorStop(1, pal[1]); c.fillStyle = bg; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const rows = 4, per = 5;
      for (let j = 0; j < rows; j++) for (let i = 0; i < per; i++) {
        const x = (i + (j % 2) * 0.5) * S / per, y = (j + 0.5) * S / rows, L = S / per * 1.25, Wd = S / rows * 0.32, an = -0.35;
        const feather = (cx) => { cx.beginPath(); cx.moveTo(-L / 2, 0); cx.quadraticCurveTo(0, -Wd, L / 2, -Wd * 0.1); cx.quadraticCurveTo(0, Wd * 0.7, -L / 2, 0); cx.closePath(); };
        W9(S, (dx, dy) => {
          for (const [cx, isG] of [[c, false], [gc, true]]) {
            cx.save(); cx.translate(x + dx, y + dy); cx.rotate(an);
            if (!isG) { feather(cx); const gr = cx.createLinearGradient(0, -Wd, 0, Wd); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, pal[1]); cx.fillStyle = gr; cx.fill(); cx.strokeStyle = pal[2]; cx.lineWidth = 1.1 * lw; cx.stroke();
              cx.strokeStyle = 'rgba(110,135,148,0.75)'; cx.lineWidth = 0.9 * lw; for (let k = 1; k < 9; k++) { const t = k / 9 - 0.5; cx.beginPath(); cx.moveTo(t * L, 0); cx.lineTo(t * L + L * 0.08, -Wd * 0.55 * Math.sin((t + 0.5) * Math.PI)); cx.stroke(); } }
            cx.strokeStyle = isG ? 'rgba(255,255,255,0.95)' : pal[3]; cx.lineWidth = (isG ? 2.2 : 1.6) * lw; cx.beginPath(); cx.moveTo(-L / 2, 0); cx.quadraticCurveTo(0, -Wd * 0.15, L / 2, -Wd * 0.1); cx.stroke();
            cx.restore();
          }
        });
      }
      return { alb: a, glow: g };
    },
    // APOCALYPSE ENGINE: 티타늄 검은 판(육각 볼트) + 주황 열 배출구 슬릿 + 금속 금테. 빛 지도 = 배출구
    engine(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, gap = 3 * lw;
      c.fillStyle = '#08090a'; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const n = 4;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x0 = i * S / n + gap, y0 = j * S / n + gap, w = S / n - gap * 2, h = S / n - gap * 2, v = rng();
        const gr = c.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, v < 0.5 ? pal[1] : '#33373c'); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(x0, y0, w, h);
        c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = lw; c.strokeRect(x0 + lw, y0 + lw, w - 2 * lw, h - 2 * lw);
        for (const [bx, by] of [[x0 + 5 * lw, y0 + 5 * lw], [x0 + w - 5 * lw, y0 + 5 * lw], [x0 + 5 * lw, y0 + h - 5 * lw], [x0 + w - 5 * lw, y0 + h - 5 * lw]]) { c.fillStyle = '#5a5f66'; c.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; k ? c.lineTo(bx + Math.cos(an) * 2.4 * lw, by + Math.sin(an) * 2.4 * lw) : c.moveTo(bx + Math.cos(an) * 2.4 * lw, by + Math.sin(an) * 2.4 * lw); } c.fill(); }
        if (v < 0.45) { for (let k = 0; k < 4; k++) { const yy = y0 + h * (0.3 + k * 0.12); c.fillStyle = '#ff6a10'; c.fillRect(x0 + w * 0.18, yy, w * 0.64, 2.4 * lw); gc.fillStyle = '#fff'; gc.fillRect(x0 + w * 0.18, yy, w * 0.64, 2.4 * lw); } }
        else if (v > 0.8) { c.strokeStyle = pal[3]; c.lineWidth = 1.6 * lw; c.strokeRect(x0 + 3 * lw, y0 + 3 * lw, w - 6 * lw, h - 6 * lw); }
      }
      return { alb: a, glow: g };
    },
    // ETERNAL DYNASTY: 아이보리 바탕 + 위아래 남색 띠(금 겹줄) + 금빛 아라베스크 덩굴 + 작은 금 마름모. 빛 지도 = 금 무늬(은은한 반짝임)
    dynasty(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (const y of [0, S / 2]) { c.fillStyle = pal[3]; c.fillRect(0, y, S, S * 0.09); for (const dy of [S * 0.012, S * 0.078]) { c.fillStyle = pal[2]; c.fillRect(0, y + dy, S, 1.6 * lw); gc.fillStyle = 'rgba(255,255,255,0.5)'; gc.fillRect(0, y + dy, S, 1.6 * lw); } }
      c.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const x = rng() * S, y = S * 0.12 + rng() * S * 0.3 + (i % 2) * S / 2, R = S * (0.035 + rng() * 0.03), dir = rng() < 0.5 ? 1 : -1, a0 = rng() * TAU, pts = [], tail = [];
        for (let k = 0; k <= 50; k++) { const t = k / 50, an = a0 + dir * t * 1.8 * TAU, rr = R * (1 - t * 0.8); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
        for (let k = 0; k <= 16; k++) { const t = k / 16, an = a0 - dir * t * 1.5; tail.push([Math.cos(an) * R * (1 + t * 1.4), Math.sin(an) * R * (1 + t * 1.4)]); }
        W9(S, (dx, dy) => { for (const P of [pts, tail]) { for (const [cx, col, w] of [[c, 'rgba(90,60,10,0.5)', 2.6], [c, pal[2], 1.4], [gc, 'rgba(255,255,255,0.6)', 1.4]]) { cx.strokeStyle = col; cx.lineWidth = w * lw; cx.beginPath(); P.forEach(([px, py], k) => (k ? cx.lineTo(x + dx + px, y + dy + py) : cx.moveTo(x + dx + px, y + dy + py))); cx.stroke(); } }
          c.fillStyle = pal[2]; const tx = x + dx + tail[16][0], ty = y + dy + tail[16][1]; c.beginPath(); c.ellipse(tx, ty, 3 * lw, 1.6 * lw, a0, 0, TAU); c.fill(); });
      }
      for (let i = 0; i < 8; i++) { const x = rng() * S, y = rng() * S, s = 2.6 * lw; W9(S, (dx, dy) => { c.fillStyle = pal[2]; c.beginPath(); c.moveTo(x + dx, y + dy - s); c.lineTo(x + dx + s, y + dy); c.lineTo(x + dx, y + dy + s); c.lineTo(x + dx - s, y + dy); c.fill(); }); }
      return { alb: a, glow: g };
    },
    // OMEGA BREAKER: 건메탈 판이 틈을 두고 갈라진 기계 패널 + 일부 틈 가장자리의 마젠타 띠 + 은 볼트 + 작은 마젠타 화살표
    breaker(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, gap = 3.2 * lw;
      c.fillStyle = '#060607'; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const split = (L, n) => { const w = []; let s = 0; for (let i = 0; i < n; i++) { const v = 0.6 + rng(); w.push(v); s += v; } let acc = 0; return w.map((v) => { const o = [acc, v / s * L]; acc += v / s * L; return o; }); };
      for (const [y, h] of split(S, 4)) for (const [x, w] of split(S, 3)) {
        const x0 = x + gap / 2, y0 = y + gap / 2, W = w - gap, H = h - gap, v = rng();
        const gr = c.createLinearGradient(0, y0, 0, y0 + H); gr.addColorStop(0, v < 0.5 ? pal[1] : '#2e3237'); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(x0, y0, W, H);
        c.fillStyle = pal[3]; for (const [bx, by] of [[x0 + 4 * lw, y0 + 4 * lw], [x0 + W - 4 * lw, y0 + H - 4 * lw]]) { c.beginPath(); c.arc(bx, by, 1.6 * lw, 0, TAU); c.fill(); }
        if (v < 0.4) { c.fillStyle = pal[2]; c.fillRect(x0, y0 + H - 2.6 * lw, W, 2.6 * lw); gc.fillStyle = '#fff'; gc.fillRect(x0, y0 + H - 2.6 * lw, W, 2.6 * lw); }
        if (v > 0.75) { c.strokeStyle = pal[2]; c.lineWidth = 1.6 * lw; const cx = x0 + W / 2, cy = y0 + H / 2; for (const o of [-5, 0, 5]) { c.beginPath(); c.moveTo(cx + (o - 3) * lw, cy - 4 * lw); c.lineTo(cx + o * lw, cy); c.lineTo(cx + (o - 3) * lw, cy + 4 * lw); c.stroke(); } }
      }
      return { alb: a, glow: g };
    },
  };
  // ---------- 크리스마스 (v20): 캔디케인 사선 줄 · 눈꽃 결정 · 북극성 밤하늘 (무늬 + 빛 지도) ----------
  const tile = (S, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  Object.assign(PAT2, {
    // ---------- v21 크리스마스 EXCLUSIVE 개편: 빛 지도에 색을 넣어(셰이더 모드 10) 전구마다 제 색으로 깜빡 ----------
    // TREETOP STAR — pal: [짙은 전나무, 밝은 전나무, 금 반짝이, 빨강 볼, 은 볼, 파랑 볼]
    //  크리스마스 2: 네 겹으로 늘어진 전나무 가지(앞 겹 바늘 끝 눈가루) · 가닥가닥 금 반짝이 줄(반짝 점이 빛남) · 진주 구슬 줄 · 전선에 매달린 색색 전구
    //  · 반사 · 금 꼭지 · 반짝이 띠를 두른 둥근 장식 · 작은 금 별 — 빛 지도 = 전구·반짝이·별 색 그대로(모드 10 이 하나씩 다른 박자로 깜빡)
    xtree(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(0, 0, S, S);
      [[110, '#04180b', 1], [120, '#0f3a20', 0.95], [100, '#22663c', 0.9], [64, '#4a9460', 0.85]].forEach(([n, col, al], li) => {
        c.globalAlpha = al;
        for (let i = 0; i < n; i++) { const x = rng() * S, y = rng() * S, an = Math.PI * 0.5 + (rng() - 0.5) * 2.0, L = S * (0.03 + rng() * 0.035), w = lw * (0.8 + rng() * 0.35); WE(S, x, y, L * 1.2, (dx, dy) => xmSprig(c, x + dx, y + dy, an, L, col, w, li === 3 ? 'rgba(232,242,236,0.8)' : null)); }
      });
      c.globalAlpha = 1;
      // 늘어진 줄: 주기 S/2 로 두 번 늘어짐 (이음매 없음)
      const drape = (y0, amp, ph) => (x) => y0 + Math.abs(Math.sin((x / S + ph) * TAU)) * amp;
      const GOLD = ['#f6dc7a', '#d8a83a', '#fff2b0', '#9a7020'];
      for (let k = 0; k < 2; k++) {
        const yA = drape((k * 0.5 + 0.05 + rng() * 0.08) * S, S * 0.1, rng());
        for (let x = 0; x < S; x += lw * 1.3) {
          const y = yA(x);
          for (let m = 0; m < 3; m++) { const an = rng() * TAU, L = lw * (2 + rng() * 4.5), col = GOLD[(rng() * 4) | 0]; WE(S, x, y, L, (dx, dy) => { c.strokeStyle = col; c.lineWidth = lw * 0.6; c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx + Math.cos(an) * L, y + dy + Math.sin(an) * L); c.stroke(); }); }
          if (rng() < 0.12) { const r = lw * (1 + rng() * 1.2); c.fillStyle = '#fffbe8'; c.fillRect(x - lw * 0.5, y - lw * 0.5, lw, lw); WE(S, x, y, r, (dx, dy) => xmDot(gc, x + dx, y + dy, r, '#ffe9a0')); }
        }
      }
      // 진주 구슬 줄
      { const yB = drape(S * (0.3 + rng() * 0.08), S * 0.08, rng()); for (let x = 0; x < S; x += lw * 4.2) { const y = yB(x); WE(S, x, y, lw * 3, (dx, dy) => { const q = c.createRadialGradient(x + dx - lw * 0.6, y + dy - lw * 0.6, 0, x + dx, y + dy, lw * 1.8); q.addColorStop(0, '#ffffff'); q.addColorStop(0.5, pal[4]); q.addColorStop(1, '#6a7078'); c.fillStyle = q; c.beginPath(); c.arc(x + dx, y + dy, lw * 1.8, 0, TAU); c.fill(); }); } }
      // 전선에 매달린 색색 전구 (꼭지 + 끝이 둥근 알 · 빛 지도에 제 색)
      const LC = ['#ff3a3a', '#3aff6a', '#ffd040', '#4aa8ff', '#ff7ad8'];
      for (let k = 0; k < 2; k++) {
        const yL = drape((k * 0.5 + 0.2 + rng() * 0.1) * S, S * 0.12, rng());
        c.strokeStyle = '#06140b'; c.lineWidth = lw * 0.9; for (const dy of [-S, 0, S]) { c.beginPath(); for (let x = 0; x <= S; x += 3) { const y = yL(x) + dy; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        const nb = 14;
        for (let i = 0; i < nb; i++) {
          const x = (i + 0.5) * S / nb, y = yL(x), col = LC[(i + k * 2) % LC.length], d = (yL(x + 1) - yL(x - 1)) / 2, an = Math.atan2(d, 1) + Math.PI / 2 + (i % 2 ? 0.35 : -0.35), r = S * 0.0075;
          WE(S, x, y, r * 4, (dx, dy) => {
            const bx = x + dx + Math.cos(an) * r * 1.6, by = y + dy + Math.sin(an) * r * 1.6;
            c.save(); c.translate(x + dx, y + dy); c.rotate(an - Math.PI / 2); c.fillStyle = '#1a2418'; c.fillRect(-r * 0.5, 0, r, r * 0.9); c.restore();
            const q = c.createRadialGradient(bx - r * 0.3, by - r * 0.3, 0, bx, by, r * 1.5); q.addColorStop(0, '#ffffff'); q.addColorStop(0.35, col); q.addColorStop(1, col); c.fillStyle = q; c.beginPath(); c.ellipse(bx, by, r * 0.85, r * 1.35, an - Math.PI / 2, 0, TAU); c.fill();
            xmDot(gc, bx, by, r * 2.6, col);
          });
        }
      }
      // 둥근 장식 (셋에 하나는 반짝이 띠)
      const BC = [pal[3], pal[2], pal[4], pal[5]];
      for (let i = 0; i < 9; i++) { const x = rng() * S, y = rng() * S, r = S * (0.022 + rng() * 0.018), col = BC[i % 4], band = i % 3 === 0 ? (i % 2 ? '#f6e6a0' : '#ffffff') : null; WE(S, x, y, r * 1.5, (dx, dy) => { xmBauble(c, x + dx, y + dy, r, col, pal[2], band); xmDot(gc, x + dx - r * 0.38, y + dy - r * 0.42, r * 0.3, '#fff6e0'); }); }
      // 작은 금 별
      for (let i = 0; i < 6; i++) { const x = rng() * S, y = rng() * S, r = S * (0.012 + rng() * 0.012); WE(S, x, y, r * 1.5, (dx, dy) => { xmStar(c, x + dx + lw * 0.6, y + dy + lw * 0.6, r, 'rgba(0,0,0,0.4)'); xmStar(c, x + dx, y + dy, r, pal[2]); xmStar(c, x + dx - r * 0.1, y + dy - r * 0.1, r * 0.45, '#fff4c8'); xmDot(gc, x + dx, y + dy, r * 1.4, '#ffe08a'); }); }
      return { alb: a, glow: g };
    },
    // CANDY CANE — pal: [흰 바탕, 빨강 굵은 줄, 초록 가는 줄, 금 띠(빛남)]
    //  크리스마스 2: 사탕처럼 둥글게 빛나는 줄(가장자리 짙고 가운데 윤기 · 분홍으로 번지는 테) · 초록 가는 줄 · 금 실(빛남) · 셀로판에 싼 페퍼민트 사탕
    //  · 윤기 나는 호랑가시(빛나는 열매) · 설탕 결정 반짝임(빛 지도 흰 점 — 모드 10 이 하나씩 깜빡)
    xcandy(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      const w = S / 8, band = (ctx, x, ww) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + ww, 0); ctx.lineTo(x + ww - S, S); ctx.lineTo(x - S, S); ctx.closePath(); ctx.fill(); };
      for (let k = -4; k < 12; k++) {
        const x = k * w * 2;
        c.fillStyle = 'rgba(160,110,100,0.12)'; band(c, x - w * 0.14, w * 1.2);
        c.fillStyle = '#f0a8ae'; band(c, x - w * 0.05, w * 1.02);
        c.fillStyle = '#8a0a12'; band(c, x, w * 0.92);
        c.fillStyle = pal[1]; band(c, x + w * 0.1, w * 0.72);
        c.fillStyle = '#e8343e'; band(c, x + w * 0.22, w * 0.36);
        c.fillStyle = 'rgba(255,220,225,0.55)'; band(c, x + w * 0.3, w * 0.1);
        c.fillStyle = '#0e4a22'; band(c, x + w * 1.16, w * 0.24); c.fillStyle = pal[2]; band(c, x + w * 1.19, w * 0.18); c.fillStyle = 'rgba(200,255,210,0.35)'; band(c, x + w * 1.23, w * 0.05);
        c.fillStyle = pal[3]; band(c, x + w * 1.52, w * 0.09); gc.fillStyle = '#ffcf50'; band(gc, x + w * 1.52, w * 0.09);
      }
      const mint = (x, y, r) => {
        // 셀로판 꼬인 양 끝
        for (const s of [-1, 1]) {
          c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(x + s * r * 0.9, y); c.lineTo(x + s * r * 1.75, y - r * 0.55); c.lineTo(x + s * r * 1.6, y); c.lineTo(x + s * r * 1.75, y + r * 0.55); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(150,170,190,0.6)'; c.lineWidth = lw * 0.6; c.stroke(); c.beginPath(); c.moveTo(x + s * r, y); c.lineTo(x + s * r * 1.65, y - r * 0.25); c.moveTo(x + s * r, y); c.lineTo(x + s * r * 1.65, y + r * 0.25); c.stroke();
        }
        c.fillStyle = 'rgba(80,0,10,0.35)'; c.beginPath(); c.arc(x + lw, y + lw, r, 0, TAU); c.fill();
        c.fillStyle = '#fbf8f2'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.fillStyle = pal[1]; for (let i = 0; i < 8; i++) { c.save(); c.translate(x, y); c.rotate(i / 8 * TAU); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.55, -r * 0.18, r * 0.94, -r * 0.4); c.quadraticCurveTo(r * 0.78, r * 0.02, 0, 0); c.fill(); c.restore(); }
        const q = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,0.55)'); q.addColorStop(0.5, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(60,0,10,0.25)'); c.fillStyle = q; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = lw * 1.2; c.beginPath(); c.arc(x, y, r * 0.78, 3.6, 4.6); c.stroke();
        xmDot(gc, x - r * 0.35, y - r * 0.5, r * 0.28, '#ffffff');
      };
      for (let i = 0; i < 5; i++) { const x = rng() * S, y = rng() * S, r = S * (0.03 + rng() * 0.015); WE(S, x, y, r * 1.9, (dx, dy) => mint(x + dx, y + dy, r)); }
      for (let i = 0; i < 6; i++) { const x = rng() * S, y = rng() * S, s = S * (0.065 + rng() * 0.025), rot = rng() * TAU; WE(S, x, y, s * 1.1, (dx, dy) => xmHolly(c, gc, x + dx, y + dy, s, rot, ['#0e4a22', '#2a9a4a', '#8ad09a'], i % 2 === 0)); }
      for (let i = 0; i < 160; i++) { const x = rng() * S, y = rng() * S; c.fillStyle = `rgba(255,255,255,${0.5 + rng() * 0.5})`; c.fillRect(x, y, lw * 0.9, lw * 0.9); if (i % 3 === 0) xmDot(gc, x, y, lw * 1.6, '#ffffff'); }
      return { alb: a, glow: g };
    },
    // WHITE CHRISTMAS — pal: [눈, 푸른 그늘, 빨간 리본, 금 테, 얼음빛]
    //  크리스마스 2: 눈 더미 그늘과 진주빛(옅은 청·보라) · 가루눈 결 · 은청색 돋을새김 눈꽃 레이스(크고 작게) · 총을 감는 빨간 벨벳 리본 고리(금 테 · 바늘땀) + 호랑가시
    //  · 반짝이 — 빛 지도 = 얼음빛 눈꽃 · 금 테 · 열매 · 반짝이 (모드 10)
    xwhite(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      c.fillStyle = '#e2eaf2'; c.fillRect(0, 0, S, S);
      const TINT = ['rgba(255,255,255,0.85)', 'rgba(128,158,196,0.42)', 'rgba(196,184,255,0.2)', 'rgba(160,226,255,0.22)'];
      for (let i = 0; i < 26; i++) { const x = rng() * S, y = rng() * S, r = S * (0.06 + rng() * 0.12), t = TINT[i % 4]; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, t); rg.addColorStop(1, 'rgba(238,243,248,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      for (let i = 0; i < 900; i++) { c.fillStyle = rng() < 0.65 ? `rgba(255,255,255,${0.3 + rng() * 0.5})` : 'rgba(110,140,175,0.14)'; c.fillRect(rng() * S, rng() * S, lw * (0.6 + rng() * 1.6), lw * (0.6 + rng() * 0.8)); }
      // 돋을새김 눈꽃 레이스 (큰 것은 빛 지도에 얼음빛)
      for (let i = 0; i < 30; i++) { const x = rng() * S, y = rng() * S, r = S * (0.028 + rng() * 0.04), w = lw * (1.1 + r / S * 16); WE(S, x, y, r * 1.2, (dx, dy) => { xmFlakeE(c, x + dx, y + dy, r, w, 'rgba(36,64,104,0.6)', '#ffffff', '#7096bc'); xmFlake(gc, x + dx, y + dy, r, pal[4], w * 0.8); }); }
      for (let i = 0; i < 50; i++) { const x = rng() * S, y = rng() * S, r = S * (0.008 + rng() * 0.01); WE(S, x, y, r * 1.2, (dx, dy) => xmFlake(c, x + dx, y + dy, r, 'rgba(100,140,182,0.85)', lw * 0.8)); }
      // 총을 감는 빨간 벨벳 리본 고리 (세로 띠 = 총 길이 방향으로 한 바퀴) · 금 테와 바늘땀 · 호랑가시
      const bx = S * 0.5, bw = S * 0.1;
      c.fillStyle = 'rgba(40,50,70,0.3)'; c.fillRect(bx - bw / 2 - lw * 2.5, 0, bw + lw * 5, S);
      const rg = c.createLinearGradient(bx - bw / 2, 0, bx + bw / 2, 0); rg.addColorStop(0, '#4a0206'); rg.addColorStop(0.3, pal[2]); rg.addColorStop(0.5, '#e0303a'); rg.addColorStop(0.7, pal[2]); rg.addColorStop(1, '#4a0206'); c.fillStyle = rg; c.fillRect(bx - bw / 2, 0, bw, S);
      c.lineWidth = lw * 0.5; for (let i = 0; i < 500; i++) { const x = bx - bw / 2 + rng() * bw, y = rng() * S; c.strokeStyle = rng() < 0.5 ? 'rgba(255,120,130,0.12)' : 'rgba(40,0,4,0.18)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.5) * lw, y + lw * 3); c.stroke(); }
      for (const s of [-1, 1]) {
        const ex = bx + s * bw / 2;
        c.fillStyle = '#7a5414'; c.fillRect(ex - lw * 1.6, 0, lw * 3.2, S); c.fillStyle = pal[3]; c.fillRect(ex - lw * 1.1, 0, lw * 2.2, S); c.fillStyle = '#fff0b8'; c.fillRect(ex - lw * 0.5, 0, lw * 0.6, S); gc.fillStyle = '#ffcf6a'; gc.fillRect(ex - lw * 0.8, 0, lw * 1.6, S);
        c.fillStyle = 'rgba(255,230,160,0.8)'; for (let y = 0; y < S; y += lw * 5) c.fillRect(ex - s * lw * 3.2 - lw * 0.4, y, lw * 0.8, lw * 2.4);
      }
      for (let i = 0; i < 4; i++) xmHolly(c, gc, bx, (i + 0.5) * S / 4, S * 0.055, (i % 2 ? 0.4 : -0.4) + Math.PI, ['#0e4a22', '#2a8a44', '#8ad09a'], false);
      // 반짝이 (셋에 하나는 빛 지도에)
      for (let i = 0; i < 260; i++) { const x = rng() * S, y = rng() * S, r = lw * (0.6 + rng() * 1.0); c.fillStyle = rng() < 0.7 ? '#ffffff' : '#cfeaff'; c.fillRect(x, y, r, r); if (i % 3 === 0) xmDot(gc, x, y, lw * 1.8, i % 2 ? '#ffffff' : pal[4]); }
      return { alb: a, glow: g };
    },
    // ---------- v21 판처파우스트 스킨 ----------
    // 핵폭탄 — pal: [짙은 국방색, 바랜 국방색, 경고 노랑, 검정, 방사능 초록]: 얼룩진 금속 · 긁힘 · 판 이음매와 리벳 · 노랑·검정 경고 사선 띠(발사관을 감는 고리)
    //  · 방사능 표지 · 갈라진 틈의 초록 빛과 방사능 얼룩(빛 지도)
    nuke(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, n1 = vnoise(rng, 6), n2 = vnoise(rng, 24);
      const L0 = cv(128), lc = L0.getContext('2d'), img = lc.createImageData(128, 128), c0 = rgb(pal[0]), c1 = rgb(pal[1]);   // 얼룩은 작게 그려 키움 (픽셀마다 계산이 적게)
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const k = n1(x / 128 * 6, y / 128 * 6) * 0.65 + n2(x / 128 * 24, y / 128 * 24) * 0.35, i4 = (y * 128 + x) * 4; for (let ch = 0; ch < 3; ch++) img.data[i4 + ch] = lerp(c0[ch], c1[ch], k); img.data[i4 + 3] = 255; }
      lc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(L0, 0, 0, S, S);
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (let i = 0; i < 260; i++) { const x = rng() * S, y = rng() * S, l = S * (0.004 + rng() * 0.02), an = rng() * TAU; c.strokeStyle = rng() < 0.5 ? 'rgba(150,150,120,0.22)' : 'rgba(8,10,4,0.3)'; c.lineWidth = lw * (0.6 + rng()); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); c.stroke(); }
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(0, S * 0.5 - lw, S, lw * 2); c.fillRect(0, 0, S, lw); c.fillRect(S * 0.62 - lw, 0, lw * 2, S);
      c.fillStyle = 'rgba(255,255,230,0.12)'; c.fillRect(0, S * 0.5 + lw, S, lw * 0.8);
      for (let i = 0; i < 16; i++) for (const yy of [S * 0.5 - 6 * lw, S * 0.5 + 6 * lw]) { const x = (i + 0.5) * S / 16; c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.arc(x + lw * 0.5, yy + lw * 0.6, 2.2 * lw, 0, TAU); c.fill(); c.fillStyle = '#6a7158'; c.beginPath(); c.arc(x, yy, 1.8 * lw, 0, TAU); c.fill(); }
      // 노랑·검정 경고 사선 띠: 세로 띠라 발사관을 감는 고리가 된다 (사선 간격 S/8 → 위아래로 이어짐)
      const hz = (x0, bw) => {
        c.save(); c.beginPath(); c.rect(x0, 0, bw, S); c.clip(); c.fillStyle = pal[3]; c.fillRect(x0, 0, bw, S); c.fillStyle = pal[2];
        const st = S / 16; for (let yy = -S / 4; yy < S + S / 8; yy += S / 8) { c.beginPath(); c.moveTo(x0, yy); c.lineTo(x0 + bw, yy + bw * 0.9); c.lineTo(x0 + bw, yy + bw * 0.9 + st); c.lineTo(x0, yy + st); c.closePath(); c.fill(); }
        c.fillStyle = 'rgba(30,24,8,0.25)'; for (let i = 0; i < 60; i++) c.fillRect(x0 + rng() * bw, rng() * S, lw * (1 + rng() * 3), lw * (1 + rng() * 2));
        c.restore(); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x0 - lw * 1.5, 0, lw * 1.5, S); c.fillRect(x0 + bw, 0, lw * 1.5, S);
      };
      hz(S * 0.06, S * 0.1);
      for (const [x, y, R] of [[S * 0.36, S * 0.25, S * 0.075], [S * 0.82, S * 0.76, S * 0.06]]) trefoil(c, x, y, R, pal[2], pal[3]);
      // 초록 방사능 균열: 같은 선을 무늬(어두운 틈 + 초록 심)와 빛 지도(흰 심 + 옅은 번짐)에 같이
      const V = [];
      const walk = (x, y, an, n, w) => { for (let i = 0; i < n; i++) { const nx = x + Math.cos(an) * S * 0.018, ny = y + Math.sin(an) * S * 0.018; V.push([x, y, nx, ny, w]); x = nx; y = ny; an += (rng() - 0.5) * 1.1; w = Math.max(0.7, w * 0.97); if (rng() < 0.09 && n > 6) walk(x, y, an + (rng() < 0.5 ? 0.9 : -0.9), (n * 0.45) | 0, w * 0.62); } };
      for (let b = 0; b < 7; b++) walk(rng() * S, rng() * S, rng() * TAU, 16 + ((rng() * 14) | 0), 2.6);
      const strokeV = (ctx, col, mul) => { ctx.strokeStyle = col; ctx.lineCap = 'round'; for (const [x0, y0, x1, y1, w] of V) W9(S, (dx, dy) => { ctx.lineWidth = w * mul * lw; ctx.beginPath(); ctx.moveTo(x0 + dx, y0 + dy); ctx.lineTo(x1 + dx, y1 + dy); ctx.stroke(); }); };
      strokeV(c, 'rgba(6,10,2,0.85)', 2.4); strokeV(c, pal[4], 0.9);
      strokeV(gc, 'rgba(255,255,255,0.28)', 3.4); strokeV(gc, '#ffffff', 1.1);
      for (let i = 0; i < 9; i++) { const x = rng() * S, y = rng() * S, r = (2 + rng() * 3) * lw; W9(S, (dx, dy) => { const gr = gc.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * 3); gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gc.fillStyle = gr; gc.fillRect(x + dx - r * 3, y + dy - r * 3, r * 6, r * 6); c.fillStyle = pal[4]; c.beginPath(); c.arc(x + dx, y + dy, r * 0.8, 0, TAU); c.fill(); }); }
      return { alb: a, glow: g };
    },
    // SANTA'S DELIVERY — pal: [짙은 빨강, 빨강, 금, 흰색]: 빨간 벨벳(윤기·결) · 발사관을 따라 길게 금 장식줄 두 줄 · 금 덩굴무늬 · 흰 눈꽃
    //  · 빛 지도 = 금·흰·빨강 반짝이(모드 10 — 셰이더가 하나씩 다른 박자로 깜빡)
    xsanta(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, pal[0]); gr.addColorStop(0.35, pal[1]); gr.addColorStop(0.65, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 30; i++) { const x = rng() * S, y = rng() * S, r = S * (0.05 + rng() * 0.1), al = 0.08 + rng() * 0.1, lite = rng() < 0.55; tile(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, lite ? `rgba(255,120,120,${al})` : `rgba(40,0,6,${al * 1.4})`); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      c.lineWidth = Math.max(1, S / 512); for (let i = 0; i < 1800; i++) { const x = rng() * S, y = rng() * S; c.strokeStyle = rng() < 0.5 ? 'rgba(255,90,100,0.08)' : 'rgba(50,0,8,0.12)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.5) * S * 0.01, y + S * 0.006); c.stroke(); }
      for (const yf of [0.22, 0.78]) { const y = S * yf; c.fillStyle = 'rgba(40,10,0,0.5)'; c.fillRect(0, y - 3.2 * lw, S, 6.4 * lw); c.fillStyle = pal[2]; c.fillRect(0, y - 2.4 * lw, S, 1.6 * lw); c.fillRect(0, y + 0.8 * lw, S, 1.6 * lw); }
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const x = (i % 3 + 0.5) * S / 3 + (rng() - 0.5) * S * 0.08, y = (i < 3 ? 0.5 : 0) * S + S * 0.25 + (rng() - 0.5) * S * 0.04, R = S * 0.06, dir = i % 2 ? 1 : -1, pts = [];
        for (let k = 0; k <= 40; k++) { const t = k / 40, an = dir * t * 2.1 * TAU, rr = R * (1 - t * 0.82); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
        tile(S, (dx, dy) => {
          for (const [col, w] of [['rgba(60,20,0,0.55)', 3], [pal[2], 1.6]]) { c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py))); c.stroke(); }
          c.fillStyle = pal[2]; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + dx + s * R * 1.25, y + dy + R * 0.2, R * 0.32, R * 0.13, s * 0.6, 0, TAU); c.fill(); }
        });
      }
      const flake = (x, y, r) => { c.strokeStyle = pal[3]; c.lineWidth = Math.max(1, lw * 0.9); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); c.stroke(); } };
      for (let i = 0; i < 10; i++) { const x = rng() * S, y = rng() * S, r = S * (0.012 + rng() * 0.012); tile(S, (dx, dy) => flake(x + dx, y + dy, r)); }
      const SC = ['#ffd65a', '#ffffff', '#ffd65a', '#ff6a6a'];
      for (let i = 0; i < 46; i++) { const x = rng() * S, y = rng() * S, r = S * (0.004 + rng() * 0.004), col = SC[i % 4]; tile(S, (dx, dy) => { c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(x + dx, y + dy, r * 0.8, 0, TAU); c.fill(); const rg = gc.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r * 2.6); rg.addColorStop(0, col); rg.addColorStop(0.4, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); gc.fillStyle = rg; gc.beginPath(); gc.arc(x + dx, y + dy, r * 2.6, 0, TAU); gc.fill(); }); }
      return { alb: a, glow: g };
    },
    // EVENT HORIZON — pal: [칠흑, 짙은 보라, 강착 주황, 푸른 흰빛]: 거의 검은 바탕의 옅은 보라 성운 · 소용돌이 중심으로 감겨 드는 빛줄기(바깥 주황 → 안쪽 흰빛·푸른빛)
    //  · 가운데 검은 구멍 · 별. 빛 지도 = 빛줄기(안쪽일수록 밝게) + 별
    horizon(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) { const x = rng() * S, y = rng() * S, r = S * (0.08 + rng() * 0.16), al = 0.25 + rng() * 0.3; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, pal[1]); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = al; c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); c.globalAlpha = 1; }); }
      const ccol = (t) => (t < 0.5 ? pal[2] : t < 0.8 ? '#ffe2b8' : pal[3]);
      for (let s = 0; s < 3; s++) {
        const cx = rng() * S, cy = rng() * S, rot = rng() * Math.PI, sq = 0.3 + rng() * 0.25;
        for (let j = 0; j < 9; j++) {
          const t = j / 8, R = S * (0.16 - t * 0.12), a0 = rng() * TAU, len = 1.1 + rng() * 1.8, w = (0.7 + t * 1.3) * lw;
          W9(S, (dx, dy) => { for (const [ctx, col, ww, al] of [[c, ccol(t), w, 0.85], [gc, '#ffffff', w * 1.1, 0.5 + t * 0.5], [gc, '#ffffff', w * 3.2, 0.12 + t * 0.12]]) { ctx.save(); ctx.globalAlpha = al; ctx.strokeStyle = col; ctx.lineWidth = ww; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, R, R * sq, rot, a0, a0 + len); ctx.stroke(); ctx.restore(); } });
        }
        W9(S, (dx, dy) => { c.fillStyle = '#000'; c.beginPath(); c.ellipse(cx + dx, cy + dy, S * 0.022, S * 0.022 * sq * 1.6, rot, 0, TAU); c.fill(); });
      }
      for (let i = 0; i < 90; i++) { const x = rng() * S, y = rng() * S, r = (0.4 + rng() * 0.9) * lw, b = 0.35 + rng() * 0.65; W9(S, (dx, dy) => { c.fillStyle = `rgba(230,236,255,${b})`; c.fillRect(x + dx, y + dy, r * 1.4, r * 1.4); gc.fillStyle = `rgba(255,255,255,${b * 0.8})`; gc.fillRect(x + dx - r * 0.2, y + dy - r * 0.2, r * 1.8, r * 1.8); }); }
      return { alb: a, glow: g };
    },
  });
  // 방사능 표지: (bg 가 있으면 그 색 원 위에) 가운데 점 + 세 날개(아래 하나 · 위 양쪽) (v21 핵폭탄)
  function trefoil(ctx, x, y, R, bg, fg) {
    if (bg) { ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); }
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(x, y, R * 0.17, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) { const ac = Math.PI / 2 + i * TAU / 3, a0 = ac - Math.PI / 6, a1 = ac + Math.PI / 6; ctx.beginPath(); ctx.arc(x, y, R * 0.86, a0, a1); ctx.arc(x, y, R * 0.27, a1, a0, true); ctx.closePath(); ctx.fill(); }
  }
  // ---------- 탄두 무늬 (v21 판처파우스트, GSKINS 의 head.pat) — 무늬만(빛 지도 없음). 세로 띠는 탄두를 감는 고리가 된다 ----------
  const HEADPAT = {
    // 핵폭탄 — pal: [노랑, 짙은 노랑, 검정, 벗겨진 속 금속]: 노란 칠(얼룩·벗겨짐) · 검은 띠 · 검은 방사능 표지 · 등록 표시
    nukeHead(S, pal, rng) {
      const a = cv(S), c = a.getContext('2d'), lw = S / 256;
      const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 400; i++) { c.fillStyle = rng() < 0.5 ? 'rgba(90,60,0,0.12)' : 'rgba(255,240,170,0.12)'; c.fillRect(rng() * S, rng() * S, lw * (1 + rng() * 4), lw * (1 + rng() * 2)); }
      for (let i = 0; i < 14; i++) { const x = rng() * S, y = rng() * S, r = lw * (2 + rng() * 6), sq = 0.5 + rng() * 0.5, rot = rng() * TAU; W9(S, (dx, dy) => { c.fillStyle = pal[3]; c.beginPath(); c.ellipse(x + dx, y + dy, r, r * sq, rot, 0, TAU); c.fill(); }); }
      c.fillStyle = pal[2]; c.fillRect(S * 0.02, 0, S * 0.045, S);
      for (const [x, y, R] of [[S * 0.36, S * 0.27, S * 0.17], [S * 0.8, S * 0.75, S * 0.17]]) trefoil(c, x, y, R, null, pal[2]);
      for (let i = 0; i < 5; i++) c.fillRect(S * (0.62 + i * 0.05), S * 0.2, S * 0.03, S * 0.045);
      return a;
    },
    // SANTA'S DELIVERY — pal: [빨강, 짙은 빨강, 금, 흰색]: 반짝이는 빨간 장식 볼 · 금 띠 둘(점 무늬) · 흰 눈꽃 · 반짝 가루
    xornament(S, pal, rng) {
      const a = cv(S), c = a.getContext('2d'), lw = S / 256;
      const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(0, 0, S, S);
      for (const x of [S * 0.08, S * 0.58]) {
        c.fillStyle = 'rgba(60,20,0,0.45)'; c.fillRect(x - 2 * lw, 0, S * 0.07 + 4 * lw, S); c.fillStyle = pal[2]; c.fillRect(x, 0, S * 0.07, S); c.fillStyle = 'rgba(255,250,220,0.5)'; c.fillRect(x + S * 0.012, 0, S * 0.012, S);
        for (let y = 0; y < S; y += S / 12) { c.fillStyle = pal[1]; c.beginPath(); c.arc(x + S * 0.035, y + S / 24, S * 0.012, 0, TAU); c.fill(); }
      }
      const flake = (x, y, r) => { c.strokeStyle = pal[3]; c.lineCap = 'round'; c.lineWidth = Math.max(1, r * 0.12); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU, bx = x + Math.cos(an) * r * 0.5, by = y + Math.sin(an) * r * 0.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + Math.cos(an + s * 0.8) * r * 0.32, by + Math.sin(an + s * 0.8) * r * 0.32); c.stroke(); } } };
      for (const [x, y] of [[0.33, 0.25], [0.33, 0.75], [0.83, 0.5], [0.83, 0], [0.83, 1]]) flake(x * S, y * S, S * 0.12);
      for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,240,200,0.6)'; c.fillRect(rng() * S, rng() * S, lw * 1.5, lw * 1.5); }
      return a;
    },
    // EVENT HORIZON — pal: [칠흑, 짙은 보라, 주황, 푸른빛]: 거의 검정(거울처럼 반사) · 아주 옅은 렌즈 고리와 별
    horizonHead(S, pal, rng) {
      const a = cv(S), c = a.getContext('2d'), lw = S / 256;
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 6; i++) { const x = rng() * S, y = rng() * S, r = S * (0.1 + rng() * 0.2); W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, pal[1]); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      for (const [x, y] of [[0.3, 0.3], [0.8, 0.75]]) for (let j = 0; j < 3; j++) { c.strokeStyle = j ? 'rgba(140,170,255,0.12)' : 'rgba(255,170,100,0.16)'; c.lineWidth = lw * (1.2 - j * 0.3); c.beginPath(); c.arc(x * S, y * S, S * (0.1 + j * 0.035), 0, TAU); c.stroke(); }
      for (let i = 0; i < 30; i++) { c.fillStyle = `rgba(200,210,255,${0.1 + rng() * 0.2})`; c.fillRect(rng() * S, rng() * S, lw, lw); }
      return a;
    },
  };
  // ---------- v26 총 스킨 무늬 (무늬만: 회색 늑대 · 개척지 / 무늬 + 빛 지도: 나머지) ----------
  //  WE: 가장자리 근처에 그린 것만 맞은편에도 한 번 더 (이어 붙여도 맞게, 획이 많아 W9 대신)
  const WE = (S, x, y, m, fn) => { for (const dx of [-S, 0, S]) { if (x + dx < -m || x + dx > S + m) continue; for (const dy of [-S, 0, S]) if (y + dy >= -m && y + dy <= S + m) fn(dx, dy); } };
  const ss3 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrapD = (d) => d - Math.round(d);   // 0~1 좌표의 이어 붙인 거리
  Object.assign(PAT, {
    // 회색 늑대: 회색 바탕 + 어두운 안장 무늬 + 한쪽으로 누운 짧은 털 결(밝은 털 · 검은 털이 겹침)
    wolf(c, S, pal, rng) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      c.globalAlpha = 0.85; c.fillStyle = pal[1]; for (let i = 0; i < 10; i++) blob(c, S, rng() * S, rng() * S, S * (0.05 + rng() * 0.07), rng);
      c.globalAlpha = 0.55; c.fillStyle = pal[3]; for (let i = 0; i < 7; i++) blob(c, S, rng() * S, rng() * S, S * (0.022 + rng() * 0.032), rng);
      const lw = S / 256; c.lineCap = 'round';
      for (let i = 0; i < 2600; i++) {
        const x = rng() * S, y = rng() * S, L = S * (0.014 + rng() * 0.024), an = 0.35 + (rng() - 0.5) * 0.7, bend = (rng() - 0.5) * 0.5, r = rng(), ex = Math.cos(an) * L, ey = Math.sin(an) * L;
        c.strokeStyle = r < 0.42 ? pal[2] : r < 0.84 ? pal[3] : pal[1]; c.globalAlpha = 0.28 + rng() * 0.45; c.lineWidth = (0.5 + rng() * 0.9) * lw;
        WE(S, x, y, L, (dx, dy) => { c.beginPath(); c.moveTo(x + dx, y + dy); c.quadraticCurveTo(x + dx + ex * 0.5 - ey * bend, y + dy + ey * 0.5 + ex * bend, x + dx + ex, y + dy + ey); c.stroke(); });
      }
      c.globalAlpha = 1;
    },
    // 개척지: 밝은 호두나무 — 옹이 둘레로 휘어 도는 물결 나뭇결(짙은 결 · 밝은 결) + 옹이 + 잔 기공 + 니스 광택
    walnut(c, S, pal, rng) {
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      const lw = S / 256, K = [[rng(), rng()], [rng(), rng()]];
      const bend = (u, v) => { let o = 0; for (const [ku, kv] of K) { const du = wrapD(u - ku), dv = wrapD(v - kv), e = Math.exp(-(du * du * 0.25 + dv * dv) / 0.0036); o += Math.sign(dv || 1) * 0.045 * e; } return o; };
      for (let k = 0; k < 48; k++) {
        const v0 = (k + rng() * 0.6) / 48, f = 1 + Math.floor(rng() * 2), ph = rng() * TAU, amp = 0.006 + rng() * 0.012, dark = rng() < 0.55;
        c.strokeStyle = dark ? pal[1] : pal[2]; c.globalAlpha = dark ? 0.32 + rng() * 0.36 : 0.22 + rng() * 0.3; c.lineWidth = (dark ? 1 + rng() * 2.6 : 0.8 + rng() * 1.4) * lw;
        for (const dy of [-1, 0, 1]) { c.beginPath(); for (let x = 0; x <= S; x += 3) { const u = x / S, v = v0 + Math.sin(u * TAU * f + ph) * amp; const y = (v + bend(u, v) + dy) * S; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      }
      for (const [ku, kv] of K) W9(S, (dx, dy) => { const x = ku * S + dx, y = kv * S + dy; for (let r = 5; r >= 1; r--) { c.globalAlpha = 0.18 + (5 - r) * 0.1; c.fillStyle = r % 2 ? pal[3] : pal[1]; c.beginPath(); c.ellipse(x, y, r * S * 0.007 * 2.2, r * S * 0.007, 0, 0, TAU); c.fill(); } });
      c.fillStyle = pal[3]; for (let i = 0; i < 700; i++) { c.globalAlpha = 0.25 + rng() * 0.3; c.fillRect(rng() * S, rng() * S, (1.5 + rng() * 3) * lw, 0.6 * lw); }
      const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,240,210,0.08)'); gr.addColorStop(0.5, 'rgba(255,240,210,0)'); gr.addColorStop(1, 'rgba(255,240,210,0.08)'); c.globalAlpha = 1; c.fillStyle = gr; c.fillRect(0, 0, S, S);
    },
  });
  Object.assign(PAT2, {
    // 녹슨 철판: 엇갈린 철판(이음매 · 리벳) + 번진 녹(얼룩 · 리벳에서 흘러내린 녹물) + 패인 곳 · 빛 지도 = 이음매(덜 식은 용접선) + 리벳 둘레 옅게
    rustplate(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), lw = S / 256;
      const n1 = vnoise(rng, 5), n2 = vnoise(rng, 16), n3 = vnoise(rng, 48), nv = vnoise(rng, 24), C = pal.map(rgb);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, r = n1(u * 5, v * 5) * 0.55 + n2(u * 16, v * 16) * 0.3 + n3(u * 48, v * 48) * 0.15, drip = nv(u * 24, 0.5) * 0.6 + n1(u * 5, v * 5) * 0.4, pit = n3(u * 48 + 7, v * 48 + 3), st = n2(u * 16 + 5, v * 16);
        const rust = ss3(0.42, 0.6, r * 0.75 + drip * 0.35), deep = ss3(0.58, 0.74, r), i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) { let q = lerp(C[4][ch], C[0][ch], 0.35 + st * 0.5); q = lerp(q, C[1][ch], rust); q = lerp(q, C[2][ch], deep * 0.55); if (pit > 0.8) q *= 0.55; A.data[i4 + ch] = q; }
        A.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      // 이음매: 가로 두 줄 + 줄마다 엇갈린 세로 이음매
      const seams = [];
      for (let row = 0; row < 2; row++) { const y = row * S / 2; seams.push([0, y, S, y]); for (let k = 0; k < 2; k++) { const x = (k / 2 + row * 0.25) * S; seams.push([x, y, x, y + S / 2]); } }
      for (const [x0, y0, x1, y1] of seams) W9(S, (dx, dy) => {
        c.strokeStyle = pal[3]; c.lineWidth = 2.6 * lw; c.beginPath(); c.moveTo(x0 + dx, y0 + dy); c.lineTo(x1 + dx, y1 + dy); c.stroke();
        c.strokeStyle = 'rgba(255,225,190,0.16)'; c.lineWidth = lw; c.beginPath(); c.moveTo(x0 + dx + (y0 === y1 ? 0 : 2 * lw), y0 + dy + (y0 === y1 ? 2 * lw : 0)); c.lineTo(x1 + dx + (y0 === y1 ? 0 : 2 * lw), y1 + dy + (y0 === y1 ? 2 * lw : 0)); c.stroke();
        gc.strokeStyle = 'rgba(255,255,255,0.75)'; gc.lineWidth = 1.5 * lw; gc.beginPath(); gc.moveTo(x0 + dx, y0 + dy); gc.lineTo(x1 + dx, y1 + dy); gc.stroke();
      });
      // 리벳: 이음매 양옆을 따라 · 몇 개는 아래로 녹물이 흐름
      const riv = (x, y) => {
        const drip = rng() < 0.35, dl = S * (0.04 + rng() * 0.09);
        W9(S, (dx, dy) => {
          const px = x + dx, py = y + dy;
          if (drip) { const gr = c.createLinearGradient(0, py, 0, py + dl); gr.addColorStop(0, 'rgba(160,72,22,0.6)'); gr.addColorStop(1, 'rgba(160,72,22,0)'); c.fillStyle = gr; c.fillRect(px - 1.6 * lw, py, 3.2 * lw, dl); }
          const rg = c.createRadialGradient(px - lw, py - lw, 0.2 * lw, px, py, 3 * lw); rg.addColorStop(0, '#a8a29b'); rg.addColorStop(0.6, '#5a524c'); rg.addColorStop(1, '#2a2522'); c.fillStyle = rg; c.beginPath(); c.arc(px, py, 3 * lw, 0, TAU); c.fill();
          gc.strokeStyle = 'rgba(255,255,255,0.4)'; gc.lineWidth = 0.8 * lw; gc.beginPath(); gc.arc(px, py, 3.4 * lw, 0, TAU); gc.stroke();
        });
      };
      for (const [x0, y0, x1, y1] of seams) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / (S / 12)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t); for (const s of [-1, 1]) riv(x + (y0 === y1 ? 0 : s * 6 * lw), y + (y0 === y1 ? s * 6 * lw : 0)); } }
      return { alb: a, glow: g };
    },
    // 재즈 클럽: 검정 래커(가운데 광택 띠 · 잔 결) + 금 이중 줄 두 쌍 + 아래로 펼친 아르데코 부채(햇살) · 셰브론 · 다이아몬드 · 빛 지도 = 금 줄과 무늬
    jazz(S, pal) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      const gr = c.createLinearGradient(0, 0, S, 0); gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, pal[1]); gr.addColorStop(1, pal[0]); c.fillStyle = gr; c.fillRect(0, 0, S, S);
      c.globalAlpha = 0.05; c.fillStyle = '#fff'; for (let y = 0; y < S; y += 4 * lw) c.fillRect(0, y, S, 0.6 * lw); c.globalAlpha = 1;
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const both = (fn) => { fn(c, pal[2], 1); fn(gc, '#ffffff', 0.85); };
      both((x, col, al) => {
        x.globalAlpha = al; x.fillStyle = col; x.strokeStyle = col;
        for (const y of [0.06, 0.1, 0.56, 0.6]) x.fillRect(0, y * S, S, 1.6 * lw);
        x.lineWidth = 1.3 * lw;
        for (let i = 0; i < 4; i++) {
          const cx = (i + 0.5) * S / 4, cy = 0.1 * S, R = S * 0.11;
          for (const rr of [R, R * 0.72, R * 0.45]) { x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI); x.stroke(); }
          for (let k = 0; k <= 8; k++) { const an = k / 8 * Math.PI; x.beginPath(); x.moveTo(cx + Math.cos(an) * R * 0.45, cy + Math.sin(an) * R * 0.45); x.lineTo(cx + Math.cos(an) * R, cy + Math.sin(an) * R); x.stroke(); }
          x.beginPath(); x.arc(cx, cy, R * 0.16, 0, Math.PI); x.fill();
        }
        x.lineWidth = 1.2 * lw; x.beginPath(); for (let k = 0; k <= 16; k++) { const px = k * S / 16, py = (0.66 + (k % 2) * 0.05) * S; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
        for (let k = 0; k < 8; k++) { const px = (k + 0.5) * S / 8, py = 0.82 * S, r = S * 0.02; x.beginPath(); x.moveTo(px, py - r); x.lineTo(px + r * 0.6, py); x.lineTo(px, py + r); x.lineTo(px - r * 0.6, py); x.closePath(); x.fill(); }
        x.fillRect(0, 0.9 * S, S, 0.8 * lw);
        x.globalAlpha = 1;
      });
      return { alb: a, glow: g };
    },
    // 오로라 렌즈: 밤하늘(구름 얼룩 · 옅은 별) + 오로라 빛이 비친 자국 · 빛 지도 = 물결치는 오로라 커튼 세 겹(아래 가장자리가 밝고 위로 세로 빛살이 흐려짐)
    aurora(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S);
      const n1 = vnoise(rng, 6), nr = vnoise(rng, 64), n8 = vnoise(rng, 8), C = pal.map(rgb), B = [];
      for (let k = 0; k < 3; k++) B.push({ y: 0.2 + k * 0.32 + rng() * 0.05, f: 1 + Math.floor(rng() * 2), ph: rng() * TAU, amp: 0.05 + rng() * 0.04, h: 0.14 + rng() * 0.07, o: rng() * 64 });
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, cl = n1(u * 6, v * 6); let au = 0;
        for (const b of B) {
          const d = wrapD(v - (b.y + Math.sin(u * TAU * b.f + b.ph) * b.amp));
          if (d < 0 && d > -b.h) { const t = 1 + d / b.h; au = Math.max(au, Math.pow(t, 2.4) * (0.35 + 0.65 * nr(u * 64 + b.o, 3.5)) * (0.7 + 0.3 * n8(u * 8, v * 8))); }
          else if (d >= 0 && d < 0.012) au = Math.max(au, 0.9 * (1 - d / 0.012));
        }
        const i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = lerp(lerp(C[0][ch], C[1][ch], cl * 0.9), C[2][ch], au * 0.7);
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(au, 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      c.fillStyle = pal[3]; for (let i = 0; i < 110; i++) { c.globalAlpha = 0.3 + rng() * 0.7; const s = (0.6 + rng() * 1.5) * S / 512; c.fillRect(rng() * S, rng() * S, s, s); }
      c.globalAlpha = 1;
      return { alb: a, glow: g };
    },
    // 고요한 호수: 청록 물빛(깊은 곳 · 얕은 곳) + 몇 곳에서 퍼지는 동심 물결 + 물 밑 빛 그물(코스틱) · 빛 지도 = 물결 마루 + 빛 그물
    lake(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S);
      const n1 = vnoise(rng, 4), n2 = vnoise(rng, 8), n3 = vnoise(rng, 16), C = pal.map(rgb), P = [];
      for (let i = 0; i < 5; i++) P.push([rng(), rng(), 0.12 + rng() * 0.14, rng() * TAU]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, dp = n1(u * 4, v * 4); let rp = 0;
        for (const [pu, pv, R, ph] of P) { const du = wrapD(u - pu), dv = wrapD(v - pv), d = Math.sqrt(du * du + dv * dv); if (d < R) rp += Math.sin(d * 130 - ph) * Math.pow(1 - d / R, 1.6) * ss3(0, 0.01, d); }
        const cs = Math.pow(1 - Math.abs(Math.sin((n2(u * 8, v * 8) + n3(u * 16, v * 16) * 0.5) * TAU * 1.5)), 9), crest = ss3(0.35, 0.9, rp), i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) { let q = lerp(C[0][ch], C[1][ch], 0.25 + dp * 0.75); q = lerp(q, C[2][ch], clamp(cs * 0.5 + Math.max(0, rp) * 0.35, 0, 1)); q = lerp(q, C[3][ch], crest * 0.55); q *= 1 - Math.max(0, -rp) * 0.18; A.data[i4 + ch] = q; }
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(crest * 0.85 + cs * 0.55, 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      return { alb: a, glow: g };
    },
    // 뇌운 사수: 먹구름(뭉게구름 · 밝은 구름 테 · 짙은 그늘) + 구름 사이 번개 자국(옅은 청백) · 빛 지도 = 갈라지는 번개 줄기(가지 · 둘레 옅은 빛) + 구름 테 아주 옅게
    storm(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S), lw = S / 256;
      const n1 = vnoise(rng, 4), n2 = vnoise(rng, 8), n3 = vnoise(rng, 16), n4 = vnoise(rng, 40), C = pal.map(rgb);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, f = n1(u * 4, v * 4) * 0.5 + n2(u * 8, v * 8) * 0.3 + n3(u * 16, v * 16) * 0.2, bl = 1 - Math.abs(f - 0.5) * 2;
        const rim = ss3(0.5, 0.53, f) * (1 - ss3(0.55, 0.62, f)), gr = n4(u * 40, v * 40), i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) { let q = lerp(C[3][ch], C[1][ch], ss3(0.25, 0.75, f)); q = lerp(q, C[0][ch], bl * 0.35); q = lerp(q, C[2][ch], rim * 0.8); A.data[i4 + ch] = q * (0.9 + gr * 0.2); }
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = rim * 40; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      const pts = [];
      const bolt = (x, y, an, n, w, d) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { an += (rng() - 0.5) * 1.3; x += Math.cos(an) * S * 0.026; y += Math.sin(an) * S * 0.026; P.push([x, y]); if (d < 2 && rng() < 0.12) bolt(x, y, an + (rng() < 0.5 ? 0.9 : -0.9), Math.floor(n * 0.45), w * 0.6, d + 1); } pts.push([P, w]); };
      for (let b = 0; b < 5; b++) bolt(rng() * S, rng() * S, rng() * TAU, 18 + Math.floor(rng() * 12), 1, 0);
      c.lineCap = gc.lineCap = c.lineJoin = gc.lineJoin = 'round';
      for (const [P, w] of pts) W9(S, (dx, dy) => {
        const path = (x2) => { x2.beginPath(); P.forEach(([px, py], k) => (k ? x2.lineTo(px + dx, py + dy) : x2.moveTo(px + dx, py + dy))); x2.stroke(); };
        for (const [lwk, al] of [[8, 0.12], [3.4, 0.4], [1.3, 1]]) { gc.strokeStyle = `rgba(255,255,255,${al})`; gc.lineWidth = lwk * w * lw; path(gc); }
        c.strokeStyle = 'rgba(190,220,255,0.55)'; c.lineWidth = 1.2 * w * lw; path(c);
      });
      return { alb: a, glow: g };
    },
    // 용광 심장: 검게 그을린 무쇠(주물 모래알 · 망치 자국 · 그을음) + 셀 경계로 가늘게 갈라진 균열(속은 노랗게 뜨겁고 둘레는 붉게 달아오름) + 작은 불티 점
    forge(S, pal, rng) {
      const N = 22, P = []; for (let i = 0; i < N; i++) P.push([rng() * S, rng() * S]);
      const a = cv(S), g = cv(S), ac = a.getContext('2d'), gc = g.getContext('2d'), A = ac.createImageData(S, S), Gd = gc.createImageData(S, S), n2 = vnoise(rng, 12), n3 = vnoise(rng, 64);
      const C = pal.map(rgb), Y = [255, 214, 120], H = S / 2;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        let d1 = 1e9, d2 = 1e9;
        for (const [px, py] of P) { let dx = Math.abs(x - px), dy = Math.abs(y - py); if (dx > H) dx = S - dx; if (dy > H) dy = S - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
        const e = Math.sqrt(d2) - Math.sqrt(d1), crack = clamp(1 - e / (S * 0.009), 0, 1), heat = clamp(1 - e / (S * 0.05), 0, 1), u = x / S, v = y / S;
        const gr = n3(u * 64, v * 64), dim = n2(u * 12, v * 12), i4 = (y * S + x) * 4, hot = Math.pow(crack, 1.2);
        for (let ch = 0; ch < 3; ch++) { let q = lerp(C[0][ch], C[1][ch], gr * 0.55 + dim * 0.35); q = lerp(q, C[3][ch], heat * heat * 0.55); q = lerp(q, C[2][ch], hot); q = lerp(q, Y[ch], ss3(0.75, 1, crack)); A.data[i4 + ch] = q; }
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(hot + heat * heat * 0.3, 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      ac.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      for (let i = 0; i < 40; i++) { const x = rng() * S, y = rng() * S, r = (0.6 + rng()) * S / 256; ac.fillStyle = '#ffb04a'; gc.fillStyle = '#ffffff'; ac.fillRect(x, y, r, r); gc.fillRect(x, y, r, r); }
      return { alb: a, glow: g };
    },
  });
  // ---------- 패스 시즌 2 AFTERGLOW 무늬 (v29) ----------
  //  CanvasTexture 는 위아래를 뒤집어 올리므로 캔버스 위쪽 = 총의 높은 곳 (옆면 삼평면 투영 p.zy: 가로 = 총 길이, 세로 = 높이)
  //  지평선 무늬(skyline · afterglow)는 총의 총열 높이쯤에 지평선이 오도록 캔버스 안 자리를 고름 (h = 지평선 위 높이, 무늬 한 장 단위)
  const ramp = (st, t) => { if (t <= st[0][0]) return st[0][1]; for (let i = 1; i < st.length; i++) if (t <= st[i][0]) { const a = st[i - 1], b = st[i], k = (t - a[0]) / (b[0] - a[0]); return [lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k), lerp(a[1][2], b[1][2], k)]; } return st[st.length - 1][1]; };
  const RS = (arr) => arr.map(([t, h]) => [t, rgb(h)]);
  const wrapH = (h) => (h > 0.5 ? h - 1 : h <= -0.5 ? h + 1 : h);
  Object.assign(PAT2, {
    // 황혼 사냥꾼: 짙은 호두나무 결(옹이 없이 길게 흐르는 결 · 잔 기공) + 개머리판 자리(몸체 z −0.455 ~ −0.06 → u 0.545 ~ 0.94)만 노을빛으로 물듦
    //  개머리 끝 보라 → 장미 → 주황 → 손잡이 쪽 금빛 → 다시 호두나무 (결은 물든 곳에도 그대로) · 빛 지도 = 물든 정도(주황·금빛 쪽이 밝음)
    duskwood(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S), C = pal.map(rgb);
      const n1 = vnoise(rng, 3), n2 = vnoise(rng, 8), n3 = vnoise(rng, 64), n4 = vnoise(rng, 20);
      const SUN = [[0.44, C[6]], [0.52, C[5]], [0.64, C[4]], [0.76, C[3]], [0.87, C[2]], [0.95, C[1]]];
      const wOf = (u) => (u < 0.44 || u > 0.98 ? 0 : u < 0.52 ? ss3(0.44, 0.52, u) : u < 0.88 ? 1 : 1 - ss3(0.88, 0.98, u));
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, warp = n1(u * 3, v * 3) * 5 + n2(u * 8, v * 8) * 1.4, gr = Math.pow(0.5 + 0.5 * Math.sin(v * TAU * 26 + warp), 3), fine = Math.pow(0.5 + 0.5 * Math.sin(v * TAU * 90 + warp * 2.2), 6), pore = n3(u * 64, v * 64);
        const base = [], w = wOf(u), sc2 = ramp(SUN, u), br = (1 - gr * 0.55) * (1 - fine * 0.18) * (pore > 0.82 ? 0.7 : 1), sh = 0.85 + 0.3 * n4(u * 20, v * 20);
        const i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) { const wd = lerp(C[0][ch], C[1][ch], 0.3 + 0.6 * n2(u * 8, v * 8)) * br * sh; base[ch] = lerp(wd, sc2[ch] * (0.35 + 0.45 * br) * sh, w * 0.72); A.data[i4 + ch] = base[ch]; }
        A.data[i4 + 3] = 255; const gl = clamp(w * (0.3 + 0.7 * ss3(0.6, 0.86, u)) * (0.55 + 0.45 * br), 0, 1) * 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = gl; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      // 니스 광택 (가로 결을 따라 옅은 빛줄)
      const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(255,230,200,0.06)'); gr.addColorStop(0.5, 'rgba(255,230,200,0)'); gr.addColorStop(1, 'rgba(255,230,200,0.06)'); c.fillStyle = gr; c.fillRect(0, 0, S, S);
      return { alb: a, glow: g };
    },
    // 저녁 연기: 그을음 낀 숯빛 쇠(얼룩 · 비스듬히 번진 연기 자국) + 무늬 한 장에 두 줄 달군 쇠 띠 — 가운데 금빛 → 주황 → 불씨 빨강 → 청동 → 보랏빛 템퍼 색 → 숯빛
    //  빛 지도 = 띠 가운데(뜨거운 곳)와 작은 불티 점
    emberband(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S), C = pal.map(rgb);
      const n1 = vnoise(rng, 4), n2 = vnoise(rng, 16), n3 = vnoise(rng, 64), nw = vnoise(rng, 2);
      const HEAT = [[0, C[4]], [0.016, C[3]], [0.034, C[2]], [0.056, rgb('#5a1a10')], [0.074, rgb('#6a4628')], [0.094, C[5]], [0.118, rgb('#2a2433')]];
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, f = n1(u * 4, v * 4) * 0.55 + n2(u * 16, v * 16) * 0.3 + n3(u * 64, v * 64) * 0.15;
        const sm = Math.pow(1 - Math.abs(Math.sin((v + nw(u * 2, v * 2) * 0.4) * TAU * 3 + u * TAU)), 7) * (0.4 + 0.6 * n1(u * 4 + 2, v * 4));
        const jit = (n2(u * 16 + 3, v * 16) - 0.5) * 0.014, d = Math.min(Math.abs(wrapD(u - 0.2 + jit)), Math.abs(wrapD(u - 0.7 + jit)));
        const hc = ramp(HEAT, d), hw = ss3(0.13, 0.1, d), i4 = (y * S + x) * 4;
        for (let ch = 0; ch < 3; ch++) { let q = lerp(C[0][ch], C[1][ch], f); q = lerp(q, C[6][ch], sm * 0.45); q = lerp(q, hc[ch] * (0.85 + 0.3 * f), hw); A.data[i4 + ch] = q; }
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(Math.pow(ss3(0.06, 0, d), 1.6) * (0.8 + 0.2 * f), 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      for (let i = 0; i < 70; i++) { const x = rng() * S, y = rng() * S, r = (0.6 + rng() * 1.1) * S / 512; c.fillStyle = rng() < 0.5 ? '#ffb04a' : '#ff6a2a'; gc.fillStyle = '#ffffff'; c.fillRect(x, y, r, r); gc.fillRect(x, y, r, r); }
      return { alb: a, glow: g };
    },
    // 지평선: 총열 높이쯤(ASM y ≈ 0.03)에 가는 금빛 지평선 · 위로 금 → 주황 → 산호 → 장미 → 보라 → 남보라 하늘(옅은 구름 결) · 아래로 노을이 비친 어두운 물(짧은 가로 반사 · 깊을수록 어두움)
    //  손잡이·탄창 쪽 깊은 곳은 남보라 밤 + 별 · 빛 지도 = 지평선 · 지평선 바로 위 하늘 · 반사 · 별
    skyline(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S), C = pal.map(rgb);
      const n1 = vnoise(rng, 4), nr = vnoise(rng, 40), nc = vnoise(rng, 6), HZ = 1 - ((0.03 * 2.2) % 1);
      const SKY = RS([[0, '#ffe6a8'], [0.01, pal[5]], [0.03, pal[4]], [0.05, '#f0603f'], [0.075, pal[3]], [0.11, pal[2]], [0.17, '#2c1d50'], [0.3, pal[1]], [0.5, pal[0]]]);
      const SEA = RS([[0, '#4a2340'], [0.04, pal[6]], [0.14, pal[1]], [0.5, pal[0]]]);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, h = wrapH(HZ - y / S), i4 = (y * S + x) * 4; let col, gl = 0;
        if (h >= 0) { col = ramp(SKY, h); const cl = ss3(0.55, 0.8, nc(u * 6, h * 30)) * ss3(0.02, 0.05, h) * ss3(0.16, 0.1, h); col = col.map((q, ch) => lerp(q, [255, 150, 130][ch], cl * 0.22)); gl = ss3(0.05, 0, h) * 0.4; }
        else { const dh = -h; col = ramp(SEA, dh); const r = ss3(0.62, 0.86, nr(u * 40, dh * 10 + n1(u * 4, 0.3) * 0.6)) * ss3(0.1, 0.0, dh), rc = dh < 0.03 ? C[4] : C[3]; col = col.map((q, ch) => lerp(q, rc[ch], r * 0.7)); gl = r * 0.5; }
        const hl = ss3(2.6 / S, 0.5 / S, Math.abs(h)); col = col.map((q, ch) => lerp(q, [255, 232, 170][ch], hl)); gl = Math.max(gl, hl);
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = col[ch];
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(gl, 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      for (let i = 0; i < 90; i++) { const x = rng() * S, hh = 0.26 + rng() * 0.48, y = ((HZ - (hh > 0.5 ? hh - 1 : hh)) % 1 + 1) % 1 * S, r = (0.6 + rng() * 1.3) * S / 512, b = 0.35 + rng() * 0.65; c.fillStyle = `rgba(235,225,255,${b})`; gc.fillStyle = `rgba(255,255,255,${b * 0.7})`; c.fillRect(x, y, r, r); gc.fillRect(x, y, r, r); }
      return { alb: a, glow: g };
    },
    // 잔광 행진: 남보라 → 보랏빛 저녁 하늘(위아래로 이어지게 숨 쉬는 그러데이션) + 길게 누운 구름 일곱(몸은 보라·장미, 아랫단은 해를 받아 주황·금빛 테) + 구름 사이 옅은 별
    //  빛 지도 = 구름 아랫단 테(밝음) · 구름 몸(옅음) · 별
    marchglow(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S), C = pal.map(rgb);
      const n1 = vnoise(rng, 4), n2 = vnoise(rng, 16), nb = vnoise(rng, 10), CL = [];
      for (let k = 0; k < 7; k++) CL.push({ u: rng(), v: (k + 0.2 + rng() * 0.6) / 7, L: 0.4 + rng() * 0.5, th: 0.014 + rng() * 0.02, ph: rng() * TAU, am: 0.006 + rng() * 0.012 });
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, v = y / S, i4 = (y * S + x) * 4, sky = 0.5 + 0.5 * Math.cos(v * TAU + n1(u * 4, v * 4) * 1.6);
        let col = [lerp(C[0][0], C[1][0], sky), lerp(C[0][1], C[1][1], sky), lerp(C[0][2], C[1][2], sky)], body = 0, rim = 0, tint = 0;
        for (const q of CL) {
          const du = Math.abs(wrapD(u - q.u)); if (du > q.L / 2) continue;
          const al = ss3(q.L / 2, q.L * 0.28, du) * (0.6 + 0.4 * nb(u * 10, v * 10)), dv = wrapD(v - q.v - Math.sin(u * TAU * 2 + q.ph) * q.am), th = q.th * (0.7 + 0.5 * nb(u * 10 + 4, q.v * 10));
          const b = Math.exp(-(dv / th) * (dv / th)) * al, r = Math.exp(-(((dv - th * 0.9) / (th * 0.32)) ** 2)) * al;
          if (b > body) { body = b; tint = q.v; } rim = Math.max(rim, r);
        }
        const bc = [lerp(C[5][0], C[2][0], 0.35 + 0.5 * n2(u * 16, v * 16)), lerp(C[5][1], C[2][1], 0.35 + 0.5 * n2(u * 16, v * 16)), lerp(C[5][2], C[2][2], 0.35 + 0.5 * n2(u * 16, v * 16))];
        const rc = rim > 0.5 ? C[4] : C[3];
        for (let ch = 0; ch < 3; ch++) { let qv = lerp(col[ch], bc[ch], Math.min(1, body * 1.15)); qv = lerp(qv, rc[ch], Math.min(1, rim * 1.25)); A.data[i4 + ch] = qv; }
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(rim * 1.05 + body * 0.18, 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      for (let i = 0; i < 70; i++) { const x = rng() * S, y = rng() * S, r = (0.7 + rng() * 1.2) * S / 512, b = 0.3 + rng() * 0.5; c.fillStyle = `rgba(240,230,255,${b})`; gc.fillStyle = `rgba(255,255,255,${b * 0.6})`; c.fillRect(x, y, r, r); gc.fillRect(x, y, r, r); }
      return { alb: a, glow: g };
    },
    // 등불 사수: 남보라 칠기(옅은 얼룩 · 세로 광택) + 금박 조각 + 종이 등불 아홉(둥근 몸 · 가로 살 · 위아래 검은 마개 · 금 끈 · 술) + 둘레 따뜻한 빛 번짐
    //  빛 지도 = 등불 몸(밝음) · 빛 번짐(옅음) · 금박(아주 옅음)
    lantern(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), C = pal.map(rgb), lw = S / 256;
      const n1 = vnoise(rng, 4), n2 = vnoise(rng, 16);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, f = n1(u * 4, v * 4) * 0.7 + n2(u * 16, v * 16) * 0.3, sh = 0.92 + 0.12 * Math.pow(0.5 + 0.5 * Math.sin(u * TAU * 2 + f * 2), 6), i4 = (y * S + x) * 4; for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = lerp(C[0][ch], C[1][ch], f) * sh; A.data[i4 + 3] = 255; }
      c.putImageData(A, 0, 0); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      // 금박 조각
      for (let i = 0; i < 220; i++) { const x = rng() * S, y = rng() * S, r = (0.8 + rng() * 2.6) * lw, al = 0.35 + rng() * 0.55, rot = rng() * TAU; WE(S, x, y, r * 2, (dx, dy) => { for (const [ctx, col, k] of [[c, `rgba(255,${190 + ((rng() * 40) | 0)},110,${al})`, 1], [gc, `rgba(255,255,255,${al * 0.18})`, 1]]) { ctx.save(); ctx.translate(x + dx, y + dy); ctx.rotate(rot); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-r * k, -r * 0.4); ctx.lineTo(r * 0.3, -r * 0.7); ctx.lineTo(r, r * 0.2); ctx.lineTo(-r * 0.2, r * 0.6); ctx.closePath(); ctx.fill(); ctx.restore(); } }); }
      // 등불 (겹치지 않게 자리를 고름)
      const L = []; for (let t = 0; t < 200 && L.length < 9; t++) { const x = rng() * S, y = rng() * S, r = S * (0.032 + rng() * 0.024); if (L.every((o) => Math.hypot(wrapD((o.x - x) / S), wrapD((o.y - y) / S)) * S > (o.r + r) * 2.6)) L.push({ x, y, r }); }
      for (const { x, y, r } of L) WE(S, x, y, r * 3.4, (dx, dy) => {
        const X = x + dx, Y = y + dy, w = r * 0.82, hgt = r * 1.05;
        for (const [ctx, k] of [[c, 1], [gc, 0]]) {
          const hg = ctx.createRadialGradient(X, Y, r * 0.3, X, Y, r * 3.2); hg.addColorStop(0, k ? 'rgba(255,150,70,0.42)' : 'rgba(255,255,255,0.32)'); hg.addColorStop(0.45, k ? 'rgba(224,69,123,0.14)' : 'rgba(255,255,255,0.1)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = hg; ctx.fillRect(X - r * 3.3, Y - r * 3.3, r * 6.6, r * 6.6); ctx.restore();
          ctx.strokeStyle = k ? 'rgba(255,214,140,0.6)' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 0.8 * lw; ctx.beginPath(); ctx.moveTo(X, Y - hgt - r * 0.2); ctx.lineTo(X, Y - hgt - r * 0.95); ctx.stroke();
          const bg = ctx.createRadialGradient(X - w * 0.2, Y - hgt * 0.15, r * 0.1, X, Y, hgt); bg.addColorStop(0, k ? '#fff0c0' : '#ffffff'); bg.addColorStop(0.55, k ? '#ffa44a' : '#e6e6e6'); bg.addColorStop(1, k ? '#e0457b' : '#9a9a9a');
          ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(X, Y, w, hgt, 0, 0, TAU); ctx.fill();
          ctx.strokeStyle = k ? 'rgba(140,40,40,0.45)' : 'rgba(0,0,0,0.35)'; ctx.lineWidth = 0.9 * lw; for (const t of [-0.55, -0.2, 0.15, 0.5]) { const yy = Y + t * hgt, ww = w * Math.sqrt(Math.max(0, 1 - t * t)); ctx.beginPath(); ctx.moveTo(X - ww, yy); ctx.quadraticCurveTo(X, yy + hgt * 0.1, X + ww, yy); ctx.stroke(); }
          ctx.fillStyle = k ? '#120c20' : '#000'; ctx.fillRect(X - w * 0.45, Y - hgt - r * 0.18, w * 0.9, r * 0.22); ctx.fillRect(X - w * 0.45, Y + hgt - r * 0.04, w * 0.9, r * 0.22);
          if (k) { ctx.fillStyle = 'rgba(255,214,122,0.85)'; ctx.fillRect(X - w * 0.45, Y - hgt + r * 0.02, w * 0.9, 0.7 * lw); ctx.fillRect(X - w * 0.45, Y + hgt - r * 0.06, w * 0.9, 0.7 * lw); ctx.strokeStyle = 'rgba(255,150,80,0.7)'; ctx.lineWidth = 1.1 * lw; ctx.beginPath(); ctx.moveTo(X, Y + hgt + r * 0.18); ctx.lineTo(X, Y + hgt + r * 0.6); ctx.stroke(); }
        }
      });
      return { alb: a, glow: g };
    },
    // AFTERGLOW: 해 지는 바다 한 장면 — 총열 높이쯤(Beryl y ≈ 0.028)에 금빛 지평선, 리시버 옆(z ≈ 0)에 반쯤 걸린 해(흰 금빛 원반 · 둘레 번짐 · 가는 금테 동심원 셋)
    //  해에서 위로 부채꼴 햇살(번갈아 밝음) · 금 → 주황 → 산호 → 장미 → 보라 → 남보라 하늘 · 해 앞을 지나는 가는 구름(아랫단 금빛 테)
    //  아래는 노을이 비친 물(해 아래로 끊긴 빛기둥 · 지평선 가까이 장미빛 잔물결) · 손잡이·탄창의 깊은 곳은 남보라 밤 + 별(몇 개는 십자 반짝임)
    //  빛 지도 = 해 · 지평선 · 햇살 · 구름 테 · 빛기둥 · 별
    afterglow(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), A = c.createImageData(S, S), Gd = gc.createImageData(S, S), C = pal.map(rgb);
      const n1 = vnoise(rng, 4), nr = vnoise(rng, 48), nb = vnoise(rng, 10), nc = vnoise(rng, 6), HZ = 1 - ((0.028 * 2.0) % 1), US = 0.0, HS = -0.008, R = 0.068, CL = [];
      const SKY = RS([[0, '#fff0c8'], [0.008, pal[5]], [0.026, pal[4]], [0.05, '#f2604a'], [0.08, pal[3]], [0.13, '#a33f8e'], [0.19, pal[2]], [0.29, '#2a1a50'], [0.4, pal[1]], [0.5, pal[0]]]);
      const SEA = RS([[0, '#5a2a46'], [0.03, '#3e1c4a'], [0.1, pal[6]], [0.24, pal[1]], [0.5, pal[0]]]);
      for (let k = 0; k < 6; k++) CL.push({ u: rng(), h: 0.035 + k * 0.03 + rng() * 0.02, L: 0.25 + rng() * 0.35, th: 0.005 + rng() * 0.006, ph: rng() * TAU });
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / S, h = wrapH(HZ - y / S), i4 = (y * S + x) * 4, du = wrapD(u - US); let col, gl = 0;
        if (h >= 0) {
          col = ramp(SKY, h);
          const dx = du, dy = h - HS, dist = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
          if (dist > R) {
            // 햇살: 위쪽 반원을 18 갈래로 · 번갈아 밝음 · 멀어질수록 옅음 · 금테 동심원 셋
            const ray = Math.pow(0.5 + 0.5 * Math.cos(th * 18), 5) * Math.exp(-(dist - R) / 0.22) * ss3(R, R * 1.25, dist);
            col = col.map((q, ch) => lerp(q, [255, 214, 150][ch], ray * 0.3)); gl = Math.max(gl, ray * 0.32);
            const halo = Math.exp(-(dist - R) / 0.035); col = col.map((q, ch) => lerp(q, [255, 196, 110][ch], halo * 0.55)); gl = Math.max(gl, halo * 0.55);
            for (const rr of [1.45, 1.95, 2.6]) { const ring = ss3(1.6 / S, 0.3 / S, Math.abs(dist - R * rr)); col = col.map((q, ch) => lerp(q, [255, 220, 150][ch], ring * 0.55)); gl = Math.max(gl, ring * 0.6); }
          } else { const t = dist / R; col = [lerp(255, 255, t), lerp(246, 196, t * t), lerp(214, 96, t * t)]; gl = 1; }
          // 구름 (해 앞을 지나감)
          let body = 0, rim = 0;
          for (const q of CL) { const cu = Math.abs(wrapD(u - q.u)); if (cu > q.L / 2) continue; const al = ss3(q.L / 2, q.L * 0.25, cu) * (0.6 + 0.4 * nb(u * 10, h * 10)), dv = h - q.h - Math.sin(u * TAU * 2 + q.ph) * 0.006, t2 = q.th * (0.7 + 0.6 * nb(u * 10 + 3, q.h * 10)); body = Math.max(body, Math.exp(-((dv / t2) ** 2)) * al); rim = Math.max(rim, Math.exp(-(((dv + t2 * 0.85) / (t2 * 0.35)) ** 2)) * al); }
          const bc = h < 0.09 ? [196, 70, 110] : [110, 60, 150];
          col = col.map((q, ch) => lerp(lerp(q, bc[ch], Math.min(1, body * 0.9)), [255, 200, 120][ch], Math.min(1, rim))); gl = Math.max(gl * (1 - body * 0.6), rim * 0.85);
          const cl = ss3(0.6, 0.82, nc(u * 6, h * 26)) * ss3(0.15, 0.25, h); col = col.map((q, ch) => lerp(q, [150, 80, 170][ch], cl * 0.3));
        } else {
          const dh = -h; col = ramp(SEA, dh);
          const colW = R * 1.1 * (1 - dh / 0.22) * (0.75 + 0.5 * nr(u * 48 + 7, dh * 6)), dash = ss3(0.5, 0.78, nr(u * 48, dh * 14 + n1(u * 4, 0.2) * 0.8));
          const pillar = Math.abs(du) < colW ? dash * ss3(0.22, 0.0, dh) * ss3(colW, colW * 0.4, Math.abs(du)) : 0, rip = ss3(0.66, 0.88, nr(u * 40 + 3, dh * 18)) * ss3(0.07, 0, dh) * 0.6;
          const pc = dh < 0.05 ? [255, 214, 140] : [255, 138, 61];
          col = col.map((q, ch) => lerp(lerp(q, pc[ch], pillar * 0.85), [224, 69, 123][ch], rip * 0.6)); gl = Math.max(pillar * 0.75, rip * 0.45);
        }
        const hl = ss3(2.4 / S, 0.4 / S, Math.abs(h)); col = col.map((q, ch) => lerp(q, [255, 236, 180][ch], hl)); gl = Math.max(gl, hl);
        for (let ch = 0; ch < 3; ch++) A.data[i4 + ch] = col[ch];
        A.data[i4 + 3] = 255; Gd.data[i4] = Gd.data[i4 + 1] = Gd.data[i4 + 2] = clamp(gl, 0, 1) * 255; Gd.data[i4 + 3] = 255;
      }
      c.putImageData(A, 0, 0); gc.putImageData(Gd, 0, 0);
      // 별: 깊은 곳(지평선에서 먼 곳) · 몇 개는 십자 반짝임
      for (let i = 0; i < 110; i++) {
        const x = rng() * S, hh = 0.3 + rng() * 0.4, y = ((HZ - (hh > 0.5 ? hh - 1 : hh)) % 1 + 1) % 1 * S, r = (0.7 + rng() * 1.4) * S / 512, b = 0.4 + rng() * 0.6;
        c.fillStyle = `rgba(240,232,255,${b})`; gc.fillStyle = `rgba(255,255,255,${b * 0.8})`; c.fillRect(x, y, r, r); gc.fillRect(x, y, r, r);
        if (rng() < 0.12) { const L2 = r * 4; for (const [ctx, col] of [[c, 'rgba(255,236,200,0.7)'], [gc, 'rgba(255,255,255,0.7)']]) { ctx.fillStyle = col; ctx.fillRect(x - L2 + r / 2, y + r * 0.3, L2 * 2, r * 0.4); ctx.fillRect(x + r * 0.3, y - L2 + r / 2, r * 0.4, L2 * 2); } }
      }
      return { alb: a, glow: g };
    },
  });
  // 빛 지도만 (흰 선 = 빛남)
  const GLOW = {
    lines(gc, S) { gc.fillStyle = '#fff'; const h = Math.max(1, S / 160); for (const y of [0.3, 0.7]) gc.fillRect(0, S * y, S, h); for (let x = 0; x < S; x += S / 8) gc.fillRect(x, S * 0.3, S / 64, S * 0.4 * 0.08); },
    circuit(gc, S, rng) {
      const st = S / 32, lw = S / 256 * 1.6;
      gc.strokeStyle = '#fff'; gc.fillStyle = '#fff'; gc.lineWidth = lw; gc.lineJoin = 'round';
      for (let i = 0; i < 24; i++) {
        let x = Math.floor(rng() * 32) * st, y = Math.floor(rng() * 32) * st, dir = Math.floor(rng() * 4); const P = [[x, y]];
        for (let k = 0, n = 3 + Math.floor(rng() * 4); k < n; k++) { if (k) dir = (dir + (rng() < 0.5 ? 1 : 3)) % 4; const L = (2 + Math.floor(rng() * 5)) * st; x += [L, 0, -L, 0][dir]; y += [0, L, 0, -L][dir]; P.push([x, y]); }
        const pad = rng() < 0.5;
        W9(S, (dx, dy) => {
          gc.beginPath(); P.forEach(([px, py], k) => (k ? gc.lineTo(px + dx, py + dy) : gc.moveTo(px + dx, py + dy))); gc.stroke();
          const [ex, ey] = P[P.length - 1]; if (pad) gc.fillRect(ex + dx - st * 0.3, ey + dy - st * 0.3, st * 0.6, st * 0.6); else { gc.beginPath(); gc.arc(ex + dx, ey + dy, st * 0.32, 0, TAU); gc.fill(); }
          gc.beginPath(); gc.arc(P[0][0] + dx, P[0][1] + dy, st * 0.2, 0, TAU); gc.fill();
        });
      }
    },
    wave(gc, S, rng) {
      gc.strokeStyle = '#fff'; const lw = S / 256;
      for (let k = 0; k < 5; k++) {
        const y0 = (k + 0.2 + rng() * 0.5) * S / 5, amp = S * (0.02 + rng() * 0.035), f = 1 + Math.floor(rng() * 2), ph = rng() * TAU;
        for (const [w, o, al] of [[2.4, 0, 1], [1, S * 0.012, 0.55]]) { gc.globalAlpha = al; gc.lineWidth = w * lw; for (const dy of [-S, 0, S]) { gc.beginPath(); for (let x = 0; x <= S; x += 2) { const y = y0 + o + dy + Math.sin(x / S * TAU * f + ph) * amp; x ? gc.lineTo(x, y) : gc.moveTo(x, y); } gc.stroke(); } }
      }
      gc.globalAlpha = 1;
    },
    veins(gc, S, rng) {
      const lw = S / 256;
      const bolt = (x, y, a, n, w) => {
        for (let i = 0; i < n; i++) {
          const nx = x + Math.cos(a) * S * 0.022, ny = y + Math.sin(a) * S * 0.022;
          W9(S, (dx, dy) => { gc.lineWidth = w * lw; gc.beginPath(); gc.moveTo(x + dx, y + dy); gc.lineTo(nx + dx, ny + dy); gc.stroke(); });
          x = nx; y = ny; a += (rng() - 0.5) * 0.9; w = Math.max(0.7, w * 0.985);
          if (rng() < 0.06 && n > 8) bolt(x, y, a + (rng() < 0.5 ? 0.8 : -0.8), Math.floor(n * 0.4), w * 0.6);
        }
      };
      gc.strokeStyle = '#fff'; gc.lineCap = 'round';
      for (let b = 0; b < 8; b++) bolt(rng() * S, rng() * S, rng() * TAU, 26 + Math.floor(rng() * 20), 2.6);
    },
  };
  // ---------- 크리스마스 2 (2026-12-24): 크리스마스 총 스킨 무늬 다듬기 — 일반 스킨도 무늬 · EXCLUSIVE 는 결·광택·반짝임을 더 ----------
  //  공용 도구 (크리스마스 무늬만 씀) · 이어 붙여도 맞게 가장자리 근처에 그린 것은 WE 로 맞은편에도
  // 눈꽃: 6갈래 + 갈래마다 V 가지 둘 — 경로 하나로 (빠르게)
  function xmFlake(ctx, x, y, r, col, lw) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const an = i / 6 * TAU + Math.PI / 6, ca = Math.cos(an), sa = Math.sin(an); ctx.moveTo(x, y); ctx.lineTo(x + ca * r, y + sa * r);
      for (const f of [0.4, 0.66]) { const bx = x + ca * r * f, by = y + sa * r * f, L = r * 0.34 * (1.15 - f); for (const s of [-1, 1]) { ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(an + s * 0.8) * L, by + Math.sin(an + s * 0.8) * L); } }
    }
    ctx.stroke();
  }
  // 돋을새김 눈꽃: 그늘(오른쪽 아래) → 빛(왼쪽 위) → 심
  function xmFlakeE(ctx, x, y, r, lw, sh, hi, core) { xmFlake(ctx, x + lw * 0.7, y + lw * 0.7, r, sh, lw * 1.7); xmFlake(ctx, x - lw * 0.45, y - lw * 0.45, r, hi, lw * 1.3); xmFlake(ctx, x, y, r, core, lw); }
  // 전나무 잔가지: (x, y) 에서 an 방향 길이 L — 줄기 + 양옆으로 앞을 향해 누운 바늘잎(빗살) · tip 색이 있으면 바늘 끝에 눈가루
  function xmSprig(ctx, x, y, an, L, col, lw, tip) {
    const ca = Math.cos(an), sa = Math.sin(an), n = Math.max(5, Math.round(L / (lw * 2.4))), ends = [];
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ca * L, y + sa * L);
    for (let k = 1; k <= n; k++) { const t = k / (n + 1), px = x + ca * L * t, py = y + sa * L * t, nl = L * 0.3 * (1 - t * 0.5); for (const s of [-1, 1]) { const a2 = an + s * 0.9, ex = px + Math.cos(a2) * nl, ey = py + Math.sin(a2) * nl; ctx.moveTo(px, py); ctx.lineTo(ex, ey); if (tip) ends.push(ex, ey); } }
    ctx.stroke();
    if (tip) { ctx.fillStyle = tip; for (let k = 0; k < ends.length; k += 2) if ((k * 7) % 5 < 2) ctx.fillRect(ends[k] - lw * 0.45, ends[k + 1] - lw * 0.45, lw * 0.9, lw * 0.9); }
  }
  // 호랑가시 잎 (뿌리 = 원점, -y 로 길이 s): 가시 돋은 윤곽 · 가로 그러데이션 · 테 · 가운데 잎맥
  function xmLeaf(ctx, s, dark, light, vein) {
    const N = 8, wAt = (i) => Math.sin(i / N * Math.PI) * s * 0.26 * (i % 2 ? 1.28 : 0.7);
    ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 1; i <= N; i++) ctx.lineTo(wAt(i), -i / N * s); for (let i = N - 1; i >= 1; i--) ctx.lineTo(-wAt(i), -i / N * s); ctx.closePath();
    const g = ctx.createLinearGradient(-s * 0.3, 0, s * 0.3, 0); g.addColorStop(0, dark); g.addColorStop(0.55, light); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,20,8,0.55)'; ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
    ctx.strokeStyle = vein; ctx.lineWidth = Math.max(1, s * 0.035); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.9); ctx.stroke();
  }
  // 호랑가시 가지: 잎 둘(three 면 셋) + 윤기 나는 빨간 열매 셋 — gc 가 있으면 빛 지도에 열매 빨간 빛
  function xmHolly(c, gc, x, y, s, rot, L, three) {
    c.save(); c.translate(x, y); c.rotate(rot); for (const an of three ? [-0.85, 0.85, Math.PI] : [-0.8, 0.8]) { c.save(); c.rotate(an); xmLeaf(c, s, L[0], L[1], L[2]); c.restore(); } c.restore();
    for (const [bx, by] of [[0, -s * 0.02], [s * 0.17, s * 0.1], [-s * 0.15, s * 0.12]]) {
      const px = x + bx, py = y + by, r = s * 0.12, g = c.createRadialGradient(px - r * 0.35, py - r * 0.35, r * 0.1, px, py, r); g.addColorStop(0, '#ff8a8a'); g.addColorStop(0.35, '#d8141e'); g.addColorStop(1, '#5a0408');
      c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(px - r * 0.38, py - r * 0.38, r * 0.2, 0, TAU); c.fill();
      if (gc) xmDot(gc, px, py, r * 1.5, '#ff3040');
    }
  }
  // 둥근 장식 볼: 빛 그러데이션 · 창문 반사 · 아래 테 빛 · 금 꼭지(홈) · 고리 · band 색이 있으면 반짝이 띠
  function xmBauble(c, x, y, r, col, cap, band) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.06, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.22, col); g.addColorStop(0.72, col); g.addColorStop(1, '#100608');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    if (band) { c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = band; c.fillRect(x - r, y - r * 0.12, r * 2, r * 0.24); c.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = -3; i <= 3; i++) c.fillRect(x + i * r * 0.26 - r * 0.04, y - r * 0.04, r * 0.08, r * 0.08); c.restore(); }
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.42, r * 0.2, r * 0.12, -0.6, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = Math.max(1, r * 0.08); c.beginPath(); c.arc(x, y, r * 0.82, 0.3, 1.5); c.stroke();
    c.fillStyle = cap; c.fillRect(x - r * 0.28, y - r * 1.18, r * 0.56, r * 0.28); c.fillStyle = 'rgba(0,0,0,0.35)'; for (let i = 0; i < 3; i++) c.fillRect(x - r * 0.2 + i * r * 0.16, y - r * 1.16, r * 0.05, r * 0.24);
    c.strokeStyle = cap; c.lineWidth = Math.max(1, r * 0.07); c.beginPath(); c.arc(x, y - r * 1.3, r * 0.13, 0, TAU); c.stroke();
  }
  // 별 (pts 갈래 · inner = 안쪽 반지름 비)
  function xmStar(ctx, x, y, r, col, pts = 5, inner = 0.42) { ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < pts * 2; i++) { const an = -Math.PI / 2 + i * Math.PI / pts, rr = i % 2 ? r * inner : r; i ? ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr) : ctx.moveTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); }
  // 빛 지도 반짝 점 (둥글게 번짐)
  function xmDot(gc, x, y, r, col) { const q = gc.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(0.35, col); q.addColorStop(1, 'rgba(0,0,0,0)'); gc.fillStyle = q; gc.fillRect(x - r, y - r, r * 2, r * 2); }
  Object.assign(PAT, {
    // 전나무 (일반): 짙은 바늘잎 바탕에 세 겹 잔가지(뒤 짙게 → 앞 밝게) · 앞 겹 바늘 끝 눈가루 · 흩날린 눈 알갱이
    xpine(c, S, pal, rng) {
      const lw = S / 256; c.fillStyle = pal[1]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 12; i++) { const x = rng() * S, y = rng() * S, r = S * (0.08 + rng() * 0.12); W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, 'rgba(8,24,14,0.5)'); rg.addColorStop(1, 'rgba(8,24,14,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      [[70, pal[0], 0.95], [64, pal[2], 0.8], [40, pal[3], 0.75]].forEach(([n, col, al], li) => {
        c.globalAlpha = al;
        for (let i = 0; i < n; i++) { const x = rng() * S, y = rng() * S, an = Math.PI * 0.5 + (rng() - 0.5) * 1.8, L = S * (0.05 + rng() * 0.05), w = lw * (0.8 + rng() * 0.35); WE(S, x, y, L * 1.2, (dx, dy) => xmSprig(c, x + dx, y + dy, an, L, col, w, li === 2 ? 'rgba(236,244,240,0.85)' : null)); }
      });
      c.fillStyle = pal[4]; for (let i = 0; i < 90; i++) { c.globalAlpha = 0.35 + rng() * 0.5; const r = lw * (0.6 + rng() * 1.1); c.fillRect(rng() * S, rng() * S, r, r); }
      c.globalAlpha = 1;
    },
    // 스노우 화이트 (일반): 바람에 쌓인 눈 — 푸른 그늘과 흰 볕 · 가루눈 결 · 옅은 돋을새김 눈꽃 · 반짝이
    xsnowy(c, S, pal, rng) {
      const lw = S / 256; c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 20; i++) { const x = rng() * S, y = rng() * S, r = S * (0.07 + rng() * 0.12), t = i % 2 ? 'rgba(255,255,255,0.75)' : 'rgba(132,160,190,0.3)'; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy - r * 0.25, 0, x + dx, y + dy, r); rg.addColorStop(0, t); rg.addColorStop(1, 'rgba(230,237,242,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      for (let i = 0; i < 520; i++) { c.fillStyle = rng() < 0.6 ? 'rgba(255,255,255,0.75)' : 'rgba(110,140,172,0.16)'; c.fillRect(rng() * S, rng() * S, lw * (1 + rng() * 3), lw * 0.8); }
      for (let i = 0; i < 6; i++) { const x = rng() * S, y = rng() * S, r = S * (0.028 + rng() * 0.03); WE(S, x, y, r * 1.2, (dx, dy) => xmFlakeE(c, x + dx, y + dy, r, lw * 0.9, 'rgba(100,130,165,0.35)', 'rgba(255,255,255,0.9)', 'rgba(214,228,240,0.95)')); }
      for (let i = 0; i < 110; i++) { const x = rng() * S, y = rng() * S; c.fillStyle = `rgba(255,255,255,${0.6 + rng() * 0.4})`; c.fillRect(x, y, lw * 1.3, lw * 1.3); c.fillStyle = 'rgba(140,180,214,0.5)'; c.fillRect(x + lw * 1.3, y + lw * 1.3, lw * 0.7, lw * 0.7); }
    },
    // 핫 코코아 (일반): 초콜릿 바탕에 크림이 감도는 마블 결 · 라테처럼 감긴 크림 소용돌이 · 코코아 가루
    xcocoa(c, S, pal, rng) {
      const lw = S / 256; c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 14; i++) { const x = rng() * S, y = rng() * S, r = S * (0.08 + rng() * 0.14), t = i % 2 ? 'rgba(30,14,8,0.45)' : 'rgba(140,90,60,0.3)'; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, t); rg.addColorStop(1, 'rgba(74,46,34,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      c.lineCap = 'round';
      for (let k = 0; k < 9; k++) {
        const y0 = rng() * S, f = 1 + ((rng() * 2) | 0), f2 = 2 + ((rng() * 3) | 0), amp = S * (0.03 + rng() * 0.07), ph = rng() * TAU, ph2 = rng() * TAU, cream = k % 3 === 0;
        c.strokeStyle = cream ? pal[3] : pal[2]; c.globalAlpha = cream ? 0.62 : 0.6; c.lineWidth = lw * (cream ? 1.5 + rng() * 2.5 : 2 + rng() * 6);
        for (const dy of [-S, 0, S]) { c.beginPath(); for (let x = 0; x <= S; x += 4) { const y = y0 + dy + Math.sin(x / S * TAU * f + ph) * amp + Math.sin(x / S * TAU * f2 + ph2) * amp * 0.35; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      }
      for (let i = 0; i < 4; i++) {
        const x = rng() * S, y = rng() * S, R = S * (0.04 + rng() * 0.03), dir = rng() < 0.5 ? 1 : -1, pts = [];
        for (let k = 0; k <= 50; k++) { const t = k / 50, an = dir * t * 2.4 * TAU, rr = R * (1 - t * 0.85); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
        WE(S, x, y, R * 1.2, (dx, dy) => { for (const [col, w, al] of [[pal[1], 3.2, 0.35], [pal[4], 1.6, 0.6]]) { c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = w * lw; c.beginPath(); pts.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px, y + dy + py) : c.moveTo(x + dx + px, y + dy + py))); c.stroke(); } });
      }
      c.globalAlpha = 1; for (let i = 0; i < 400; i++) { c.fillStyle = rng() < 0.5 ? 'rgba(20,8,4,0.35)' : 'rgba(150,100,70,0.3)'; c.fillRect(rng() * S, rng() * S, lw * (0.6 + rng()), lw * (0.6 + rng())); }
    },
    // 선물 포장 (희귀): 빨간 포장지(옅은 사선 주름 빛) · 엇갈린 줄의 인쇄 무늬(금 별 · 흰 눈꽃 · 초록 작은 트리) · 금 리본 열십자(테 · 가운데 윤기) + 나비 리본
    //  세로 띠 = 총을 감는 고리 · 가로 띠 = 총을 따라 가는 줄 (삼면 투영이라 옆·위에서 같은 자리)
    xwrap(c, S, pal, rng) {
      const lw = S / 256; c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) { const x = rng() * S, w = S * (0.02 + rng() * 0.05); c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(70,0,8,0.08)'; for (const dx of [-S, 0, S]) { c.beginPath(); c.moveTo(x + dx, 0); c.lineTo(x + dx + w, 0); c.lineTo(x + dx + w - S, S); c.lineTo(x + dx - S, S); c.closePath(); c.fill(); } }
      const n = 6, cs = S / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const x = (i + (j % 2) * 0.5 + 0.25) * cs, y = (j + 0.5) * cs, k = (i + j * 2) % 3;
        WE(S, x, y, cs * 0.3, (dx, dy) => {
          const px = x + dx, py = y + dy;
          if (k === 0) { xmStar(c, px + lw * 0.6, py + lw * 0.6, cs * 0.17, 'rgba(60,0,0,0.35)'); xmStar(c, px, py, cs * 0.17, pal[1]); }
          else if (k === 1) xmFlake(c, px, py, cs * 0.14, pal[3], lw * 1.1);
          else { c.fillStyle = pal[4]; c.beginPath(); c.moveTo(px, py - cs * 0.18); c.lineTo(px + cs * 0.12, py + cs * 0.1); c.lineTo(px - cs * 0.12, py + cs * 0.1); c.closePath(); c.fill(); c.fillStyle = pal[5]; c.fillRect(px - cs * 0.025, py + cs * 0.1, cs * 0.05, cs * 0.06); c.fillStyle = pal[1]; c.beginPath(); c.arc(px, py - cs * 0.18, cs * 0.03, 0, TAU); c.fill(); }
        });
      }
      const bx = S * 0.62, bw = S * 0.11, by = S * 0.3, bh = S * 0.09;
      const ribbon = (vert) => {
        const p0 = vert ? bx : by, w = vert ? bw : bh, g = vert ? c.createLinearGradient(p0 - w / 2, 0, p0 + w / 2, 0) : c.createLinearGradient(0, p0 - w / 2, 0, p0 + w / 2);
        g.addColorStop(0, pal[5]); g.addColorStop(0.18, pal[1]); g.addColorStop(0.42, '#fff2b8'); g.addColorStop(0.6, pal[1]); g.addColorStop(1, pal[5]);
        c.fillStyle = 'rgba(40,0,4,0.35)'; if (vert) c.fillRect(p0 - w / 2 - lw * 1.5, 0, w + lw * 3, S); else c.fillRect(0, p0 - w / 2 - lw * 1.5, S, w + lw * 3);
        c.fillStyle = g; if (vert) c.fillRect(p0 - w / 2, 0, w, S); else c.fillRect(0, p0 - w / 2, S, w);
        c.fillStyle = 'rgba(120,80,10,0.5)'; for (const o of [-0.3, 0.3]) { if (vert) c.fillRect(p0 + o * w - lw * 0.4, 0, lw * 0.8, S); else c.fillRect(0, p0 + o * w - lw * 0.4, S, lw * 0.8); }
      };
      ribbon(false); ribbon(true);
      // 나비 리본: 꼬리 둘(끝이 V 로 파임) + 고리 둘(안쪽 그늘) + 매듭
      const L = S * 0.1;
      for (const s of [-1, 1]) {
        c.fillStyle = pal[5]; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + s * L * 0.55, by + L * 1.05); c.lineTo(bx + s * L * 0.35, by + L * 0.92); c.lineTo(bx + s * L * 0.22, by + L * 1.1); c.lineTo(bx + s * L * 0.05, by + L * 0.2); c.closePath(); c.fill();
        const g = c.createRadialGradient(bx + s * L * 0.55, by - L * 0.25, L * 0.05, bx + s * L * 0.5, by - L * 0.2, L * 0.6); g.addColorStop(0, '#fff2b8'); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[5]); c.fillStyle = g;
        c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx + s * L * 0.3, by - L * 0.9, bx + s * L * 1.1, by - L * 0.7, bx + s * L * 0.95, by - L * 0.1); c.bezierCurveTo(bx + s * L * 0.85, by + L * 0.25, bx + s * L * 0.3, by + L * 0.15, bx, by); c.fill();
        c.strokeStyle = 'rgba(90,50,0,0.6)'; c.lineWidth = lw; c.stroke();
        c.fillStyle = 'rgba(90,50,0,0.45)'; c.beginPath(); c.ellipse(bx + s * L * 0.5, by - L * 0.22, L * 0.2, L * 0.1, -s * 0.5, 0, TAU); c.fill();
      }
      const kg = c.createRadialGradient(bx - L * 0.05, by - L * 0.05, 0, bx, by, L * 0.2); kg.addColorStop(0, '#fff2b8'); kg.addColorStop(1, pal[5]); c.fillStyle = kg; c.beginPath(); c.ellipse(bx, by, L * 0.17, L * 0.2, 0, 0, TAU); c.fill();
    },
    // 골드 오너먼트 (영웅): 빨간 유리 장식 볼 — 깊은 빨강에 둥근 반사 얼룩 · 총을 감는 금 띠 둘(물결 테 · 구슬 줄) · 사이사이 금 덩굴 소용돌이와 금 반짝이 · 작은 네 갈래 별
    xbauble(c, S, pal, rng) {
      const lw = S / 256; c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 22; i++) { const x = rng() * S, y = rng() * S, r = S * (0.05 + rng() * 0.12), t = i % 3 === 0 ? 'rgba(255,110,120,0.35)' : 'rgba(60,4,10,0.45)'; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, t); rg.addColorStop(1, 'rgba(184,32,44,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      for (let i = 0; i < 9; i++) {
        const x = rng() * S, y = rng() * S, r = S * (0.035 + rng() * 0.035), dir = rng() < 0.5 ? 1 : -1, a0 = rng() * TAU, pts = [], tail = [];
        for (let k = 0; k <= 48; k++) { const t = k / 48, an = a0 + dir * t * 1.8 * TAU, rr = r * (1 - t * 0.8); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
        for (let k = 0; k <= 16; k++) { const t = k / 16, an = a0 - dir * t * 1.3; tail.push([Math.cos(an) * r * (1 + t * 1.3), Math.sin(an) * r * (1 + t * 1.3) + t * r * 0.5]); }
        WE(S, x, y, r * 2.6, (dx, dy) => {
          for (const [col, off, w] of [[pal[3], 0.9, 2.6], [pal[1], 0, 1.5], ['#fff4c8', -0.5, 0.6]]) { c.strokeStyle = col; c.lineWidth = w * lw; c.lineCap = 'round'; for (const P of [pts, tail]) { c.beginPath(); P.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px + off, y + dy + py + off) : c.moveTo(x + dx + px + off, y + dy + py + off))); c.stroke(); } }
          const e = tail[tail.length - 1]; c.fillStyle = pal[1]; c.beginPath(); c.ellipse(x + dx + e[0], y + dy + e[1], r * 0.28, r * 0.12, 0.6 * dir, 0, TAU); c.fill();
        });
      }
      for (const bx of [S * 0.18, S * 0.68]) {
        const w = S * 0.055;
        c.fillStyle = 'rgba(30,0,4,0.5)'; c.fillRect(bx - w / 2 - lw * 2, 0, w + lw * 4, S);
        const g = c.createLinearGradient(bx - w / 2, 0, bx + w / 2, 0); g.addColorStop(0, '#8a6418'); g.addColorStop(0.3, pal[1]); g.addColorStop(0.5, '#fff4c8'); g.addColorStop(0.7, pal[1]); g.addColorStop(1, '#8a6418'); c.fillStyle = g; c.fillRect(bx - w / 2, 0, w, S);
        c.fillStyle = pal[1]; for (let k = 0; k < 24; k++) { const y = (k + 0.5) * S / 24; for (const s of [-1, 1]) { c.beginPath(); c.arc(bx + s * (w / 2 + lw * 0.3), y, S / 24 * 0.26, 0, TAU); c.fill(); } }
        for (let k = 0; k < 24; k++) { const y = (k + 0.5) * S / 24; c.fillStyle = pal[3]; c.beginPath(); c.arc(bx + lw * 0.5, y + lw * 0.5, w * 0.16, 0, TAU); c.fill(); c.fillStyle = '#fff0c0'; c.beginPath(); c.arc(bx, y, w * 0.14, 0, TAU); c.fill(); }
      }
      for (let i = 0; i < 140; i++) { const x = rng() * S, y = rng() * S, r = lw * (0.6 + rng() * 1.2); c.fillStyle = rng() < 0.7 ? pal[1] : '#fff8e0'; c.fillRect(x, y, r, r); }
      for (let i = 0; i < 10; i++) { const x = rng() * S, y = rng() * S, r = S * (0.008 + rng() * 0.01); WE(S, x, y, r, (dx, dy) => xmStar(c, x + dx, y + dy, r, '#fff4c8', 4, 0.25)); }
    },
  });
  Object.assign(PAT2, {
    // 홀리 베리 (영웅): 개머리·손잡이 나무 = 짙은 와인빛 칠기(옅은 결 · 윤기 얼룩) · 금 덩굴 소용돌이 · 호랑가시 가지(빛나는 빨간 열매) · 빛 지도 = 열매 빨강 + 금 덩굴 끝 반짝임 (모드 10)
    xholly(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      c.fillStyle = pal[0]; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 18; i++) { const x = rng() * S, y = rng() * S, r = S * (0.06 + rng() * 0.12), t = i % 2 ? 'rgba(24,2,6,0.5)' : 'rgba(255,140,140,0.12)'; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, t); rg.addColorStop(1, 'rgba(90,26,30,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      c.lineWidth = lw * 0.6; for (let i = 0; i < 500; i++) { const x = rng() * S, y = rng() * S; c.strokeStyle = rng() < 0.5 ? 'rgba(255,170,160,0.08)' : 'rgba(20,0,4,0.18)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + S * 0.02, y + (rng() - 0.5) * lw); c.stroke(); }
      c.lineCap = 'round';
      for (let i = 0; i < 7; i++) {
        const x = rng() * S, y = rng() * S, r = S * (0.03 + rng() * 0.03), dir = rng() < 0.5 ? 1 : -1, a0 = rng() * TAU, P = [], T = [];
        for (let k = 0; k <= 40; k++) { const t = k / 40, an = a0 + dir * t * 1.7 * TAU, rr = r * (1 - t * 0.82); P.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
        for (let k = 0; k <= 24; k++) { const t = k / 24, an = a0 - dir * t * 2.2; T.push([Math.cos(an) * r * (1 + t * 2.2), Math.sin(an) * r * (1 + t * 2.2) + t * r * 0.8]); }
        WE(S, x, y, r * 3.4, (dx, dy) => {
          for (const [col, off, w] of [['rgba(0,0,0,0.5)', 0.9, 2.4], [pal[2], 0, 1.3], ['#fff0b8', -0.4, 0.5]]) { c.strokeStyle = col; c.lineWidth = w * lw; for (const Q of [P, T]) { c.beginPath(); Q.forEach(([px, py], k) => (k ? c.lineTo(x + dx + px + off, y + dy + py + off) : c.moveTo(x + dx + px + off, y + dy + py + off))); c.stroke(); } }
          for (const k of [8, 16]) { c.fillStyle = pal[2]; c.beginPath(); c.ellipse(x + dx + T[k][0], y + dy + T[k][1], r * 0.3, r * 0.12, k * 0.4, 0, TAU); c.fill(); }
          xmDot(gc, x + dx + T[24][0], y + dy + T[24][1], lw * 3, '#ffd65a'); xmDot(gc, x + dx, y + dy, lw * 2.2, '#ffe9a0');
        });
      }
      for (let i = 0; i < 8; i++) { const x = rng() * S, y = rng() * S, s = S * (0.06 + rng() * 0.03), rot = rng() * TAU, three = i % 3 === 0; WE(S, x, y, s * 1.1, (dx, dy) => xmHolly(c, gc, x + dx, y + dy, s, rot, [pal[1], pal[4], pal[5]], three)); }
      c.fillStyle = 'rgba(255,230,150,0.8)'; for (let i = 0; i < 70; i++) c.fillRect(rng() * S, rng() * S, lw, lw);
      return { alb: a, glow: g };
    },
    // 오로라 서리 (전설): 얼음빛 바탕 · 굽이치는 오로라 띠 물(청록·보라 옅게) · 서리 고사리 결정(갈래가 갈라지며 뻗음) · 돋을새김 눈꽃 · 반짝이
    //  빛 지도 = 오로라 띠(부드럽게) + 서리 결정 + 눈꽃 — 셰이더 모드 13 이 초록·청록·보라로 흐르게
    xaurora(S, pal, rng) {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256; gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      c.fillStyle = '#a6c4da'; c.fillRect(0, 0, S, S);
      for (let i = 0; i < 16; i++) { const x = rng() * S, y = rng() * S, r = S * (0.08 + rng() * 0.14), t = i % 2 ? 'rgba(80,120,164,0.42)' : 'rgba(230,244,255,0.45)'; W9(S, (dx, dy) => { const rg = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); rg.addColorStop(0, t); rg.addColorStop(1, 'rgba(207,226,238,0)'); c.fillStyle = rg; c.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); }); }
      // 오로라 띠: 가로로 굽이치는 넓은 띠 (x 주기 S/f — 이음매 없음)
      for (let k = 0; k < 3; k++) {
        const y0 = (k + 0.3 + rng() * 0.4) * S / 3, f = 1 + (k % 2), amp = S * 0.06, ph = rng() * TAU, col = k % 2 ? 'rgba(185,166,255,' : 'rgba(110,240,210,';
        for (const [ctx, cs, w, al] of [[c, col, S * 0.07, 0.34], [c, col, S * 0.025, 0.45], [gc, 'rgba(255,255,255,', S * 0.08, 0.26], [gc, 'rgba(255,255,255,', S * 0.03, 0.5]]) {
          ctx.strokeStyle = cs + al + ')'; ctx.lineWidth = w; ctx.lineCap = 'butt';
          for (const dy of [-S, 0, S]) { ctx.beginPath(); for (let x = -12; x <= S + 12; x += 6) { const y = y0 + dy + Math.sin(x / S * TAU * f + ph) * amp; x > -12 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
        }
      }
      // 서리 고사리 결정: 줄기가 조금씩 휘며 뻗고 두 마디마다 양옆으로 갈라짐 (두 단계)
      for (let f = 0; f < 6; f++) {
        const F = [], x0 = rng() * S, y0 = rng() * S;
        const fern = (x, y, an, n, w, d) => { for (let i = 0; i < n; i++) { const nx = x + Math.cos(an) * S * 0.012, ny = y + Math.sin(an) * S * 0.012; F.push([x, y, nx, ny, w]); if (d < 2 && i % 2 === 1) for (const s of [-1, 1]) fern(nx, ny, an + s * 1.0, ((n - i) * 0.45) | 0, w * 0.6, d + 1); x = nx; y = ny; an += (rng() - 0.5) * 0.35; w *= 0.96; } };
        fern(x0, y0, rng() * TAU, 12 + ((rng() * 5) | 0), 1.6, 0);
        WE(S, x0, y0, S * 0.22, (dx, dy) => {
          for (const [ctx, col, k, o] of [[c, 'rgba(60,96,136,0.35)', 1.9, 0.7], [c, 'rgba(255,255,255,0.95)', 1, 0], [gc, 'rgba(255,255,255,0.4)', 0.9, 0]]) { ctx.strokeStyle = col; ctx.lineCap = 'round'; for (const [ax, ay, bx2, by2, w] of F) { ctx.lineWidth = w * k * lw; ctx.beginPath(); ctx.moveTo(ax + dx + o * lw, ay + dy + o * lw); ctx.lineTo(bx2 + dx + o * lw, by2 + dy + o * lw); ctx.stroke(); } }
        });
      }
      for (let i = 0; i < 8; i++) { const x = rng() * S, y = rng() * S, r = S * (0.02 + rng() * 0.03); WE(S, x, y, r * 1.2, (dx, dy) => { xmFlakeE(c, x + dx, y + dy, r, lw * 1.1, 'rgba(60,96,136,0.5)', '#ffffff', '#f4fbff'); xmFlake(gc, x + dx, y + dy, r, 'rgba(255,255,255,0.7)', lw); }); }
      for (let i = 0; i < 160; i++) { const x = rng() * S, y = rng() * S; c.fillStyle = `rgba(255,255,255,${0.6 + rng() * 0.4})`; c.fillRect(x, y, lw * 1.1, lw * 1.1); if (i % 3 === 0) xmDot(gc, x, y, lw * 1.6, '#ffffff'); }
      return { alb: a, glow: g };
    },
  });
  const blank = (() => { let t = null; return () => t || (t = (() => { const c = cv(4), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 4, 4); return new THREE.CanvasTexture(c); })()); })();
  function toTex(c) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
  // 스킨 하나의 텍스처(무늬·빛) — 처음 쓸 때 한 번 만든다
  function texOf(id) {
    const d = GSKINS[id], TK = d.texK || id; if (TEX[TK]) return TEX[TK];   // texK (v42.7): 무늬가 같은 단계끼리 한 장을 같이 씀
    const S = d.texS || (d.rar >= 4 ? 512 : 256), seed = [...TK].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 17), out = { pat: null, glow: null };
    if (d.pat && PAT2[d.pat]) { const r = PAT2[d.pat](d.pat === 'lava' || d.pat === 'fracture' || d.pat === 'infernal' || d.pat === 'rift' || d.pat === 'forge' ? 256 : S, d.pal, mulberry32(seed)); out.pat = toTex(r.alb); if (d.glow && d.glow.pat === d.pat) out.glow = toTex(r.glow); }
    else if (d.pat && PAT[d.pat]) { const c = cv(S); PAT[d.pat](c.getContext('2d'), S, d.pal || [], mulberry32(seed)); out.pat = toTex(c); }
    if (d.glow && !out.glow) {
      const c = cv(S), gc = c.getContext('2d'); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      if (GLOW[d.glow.pat]) GLOW[d.glow.pat](gc, S, mulberry32(seed ^ 0x5bd1e995)); else if (PAT2[d.glow.pat]) { const r = PAT2[d.glow.pat](S, d.pal || ['#000', '#000', '#fff'], mulberry32(seed)); gc.drawImage(r.glow, 0, 0); }
      out.glow = toTex(c);
    }
    if (d.head && d.head.pat && HEADPAT[d.head.pat]) out.head = toTex(HEADPAT[d.head.pat](S, d.head.pal || d.pal, mulberry32(seed ^ 0x2545f491)));   // v21 탄두 무늬
    return (TEX[TK] = out);
  }

  // ---------- 셰이더 ----------
  //  부위: kd 0 플라스틱·2 무광 금속 → 몸체(body) / 1 나무 → 손잡이·개머리(furn) / 3 광택 금속 → 강철(steel) / 4~6 황동·고무·천 → 그대로
  //        8 탄두 껍데기(v21 판처파우스트) → 탄두(head: 따로 정하지 않은 스킨은 몸체처럼) / 7 = 부속품 발광
  //  모드: 0 원래 색 · 1 단색 · 2 무늬. 디테일(어두운 작은 부품)은 원래 정점 색의 밝기만큼 조금 어둡게
  const V_HEAD = 'attribute float kd;\nvarying float vKd;\nvarying vec3 vOP;\nvarying vec3 vON;\nvarying float vGZ;\nuniform mat4 uGunInv;\n';
  const V_BODY = '\n\tvKd = kd; vOP = position; vON = normal; vGZ = (uGunInv * (modelMatrix * vec4(position, 1.0))).z;\n';
  const F_HEAD = `varying float vKd; varying vec3 vOP; varying vec3 vON; varying float vGZ;
uniform sampler2D uPat; uniform sampler2D uGlow; uniform float uScale;
uniform vec3 uBodyCol; uniform vec3 uFurnCol; uniform vec3 uSteelCol; uniform vec3 uMode;
uniform vec4 uMR; uniform vec2 uSteelMR;
uniform sampler2D uHeadPat; uniform float uHeadSc; uniform vec3 uHeadCol; uniform float uHeadMode; uniform vec2 uHeadMR; uniform float uHeadGlow;
uniform vec3 uGlowCol; uniform float uGlowAmt; uniform float uGlowAnim; uniform vec3 uGlowMask; uniform float uScanOn; uniform float uScanZ; uniform vec3 uScanCol;
uniform float uTime; uniform float uFlash; uniform float uSweepOn; uniform float uSweepZ; uniform vec3 uFxCol;
uniform vec3 uEnCol; uniform float uEnAmt; uniform float uEnAnim; uniform float uDeploy; uniform float uRise;
vec3 gsTriS(sampler2D t, vec3 p, vec3 n, float s) {
  vec3 w = abs(n); w = w * w; w = w * w; w /= (w.x + w.y + w.z + 1e-5);
  return texture2D(t, p.zy * s).rgb * w.x + texture2D(t, p.zx * s).rgb * w.y + texture2D(t, p.xy * s).rgb * w.z;
}
vec3 gsTri(sampler2D t, vec3 p, vec3 n) { return gsTriS(t, p, n, uScale); }
float gsHash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 gsHue(float h) { return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); }
`;
  const F_SWEEP = `
	float gsEdge = 0.0;
	if (uSweepOn > 0.5) {
		float gsD = vGZ - uSweepZ + (gsHash(floor(vOP * 160.0)) - 0.5) * 0.035;
		if (gsD > 0.0) discard;
		gsEdge = smoothstep(0.07, 0.0, -gsD);
	}
`;
  const F_COLOR = `
	float gsR = floor(vKd + 0.5);
	if (gsR > 7.5 && uHeadMode < 0.5) gsR = 0.0;
	float gsRole = gsR < 0.5 ? 0.0 : gsR < 1.5 ? 1.0 : gsR < 2.5 ? 0.0 : gsR < 3.5 ? 2.0 : gsR < 7.5 ? 3.0 : 4.0;
	float gsMode = gsRole < 0.5 ? uMode.x : gsRole < 1.5 ? uMode.y : gsRole < 2.5 ? uMode.z : gsRole > 3.5 ? uHeadMode : 0.0;
	vec3 gsNrm = normalize(vON);
	float gsDet = mix(0.45, 1.0, smoothstep(0.035, 0.14, dot(vColor, vec3(0.3, 0.59, 0.11))));
	if (gsMode > 1.5) diffuseColor.rgb = (gsRole > 3.5 ? gsTriS(uHeadPat, vOP, gsNrm, uHeadSc) : gsTri(uPat, vOP, gsNrm)) * gsDet;
	else if (gsMode > 0.5) diffuseColor.rgb = (gsRole < 0.5 ? uBodyCol : gsRole < 1.5 ? uFurnCol : gsRole < 2.5 ? uSteelCol : uHeadCol) * gsDet;
	if (gsR > 6.5 && gsR < 7.5) diffuseColor.rgb = uEnCol * 0.3;
	if (uGlowAnim > 55.5 && uGlowAnim < 56.5 && gsMode > 0.5) { float gsS = uRise > 1.5 ? 0.62 : clamp(uRise, 0.0, 1.0); diffuseColor.rgb *= mix(vec3(0.5, 0.56, 0.78), vec3(1.22, 1.08, 0.92), gsS); }	// FIRST LIGHT: 새벽엔 어둡고 푸르게, 해가 뜨면 따뜻하게
`;
  // 부속품 kd 4(황동)는 금속, 5·6(고무·천·칠 — 흰 털·잎·띠)은 금속감 없이 (부속품은 재질 하나를 같이 쓰므로)
  const F_MR = `
	if (gsMode > 0.5) { if (gsRole < 0.5) { metalnessFactor = uMR.x; roughnessFactor = uMR.y; } else if (gsRole < 1.5) { metalnessFactor = uMR.z; roughnessFactor = uMR.w; } else if (gsRole > 3.5) { metalnessFactor = uHeadMR.x; roughnessFactor = uHeadMR.y; } else { metalnessFactor = uSteelMR.x; roughnessFactor = uSteelMR.y; } }
	else if (gsR > 4.5 && gsR < 6.5) { metalnessFactor = 0.0; roughnessFactor = max(roughnessFactor, 0.7); }
	else if (gsR > 3.5 && gsR < 4.5) { metalnessFactor = max(metalnessFactor, 0.85); roughnessFactor = min(roughnessFactor, 0.4); }
	if (gsR > 6.5 && gsR < 7.5) { metalnessFactor = 0.0; roughnessFactor = 0.3; }
`;
  const F_EMIT = `
	float gsGM = gsRole < 0.5 ? uGlowMask.x : gsRole < 1.5 ? uGlowMask.y : gsRole < 2.5 ? uGlowMask.z : gsRole > 3.5 ? uHeadGlow : 0.0;
	if (uGlowAmt > 0.0 && gsGM > 0.0) {
		vec3 gsG3 = gsTri(uGlow, vOP, gsNrm); float gsG = gsG3.r;
		float gsA = 1.0; vec3 gsGC = uGlowCol;
		if (uGlowAnim > 22.5) {	// 패스 시즌 2 AFTERGLOW (v29): 23 잔광 행진 · 24 등불 사수 · 25 AFTERGLOW
			if (uGlowAnim > 24.5) { float gsY = vOP.y, gsW = 0.5 + 0.5 * sin(uTime * 0.9 - vOP.z * 7.0), gsC = 0.5 + 0.5 * sin(uTime * 0.33 + vOP.z * 1.5);
				gsGC = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.42, 0.5), smoothstep(0.03, 0.07, gsY)); gsGC = mix(gsGC, vec3(0.62, 0.36, 1.0), smoothstep(0.065, 0.1, gsY) * 0.8 + 0.2 * gsC * smoothstep(0.0, 0.06, gsY));
				gsA = (0.6 + 0.4 * gsW) * (0.85 + 0.25 * gsC) * smoothstep(uRise + 0.006, uRise - 0.006, gsY); }	// 해가 지고 다시 뜨듯 천천히 숨 쉼 · 높을수록 장미 → 보랏빛 · uRise 아래만 빛남 (꺼내기·살펴보기·재장전의 해넘이·해돋이)
			else if (uGlowAnim > 23.5) { float gsH = gsHash(floor(vOP * 26.0)), gsF = 0.5 + 0.5 * sin(uTime * (2.0 + gsH * 2.4) + gsH * 6.283), gsJ = gsHash(vec3(floor(uTime * 8.0 + gsH * 5.0), gsH, 3.0)); gsA = 0.5 + 0.38 * gsF + 0.2 * gsJ; gsGC = mix(uGlowCol, vec3(1.0, 0.84, 0.5), 0.4 * gsF); }	// 등불: 하나하나 다른 박자로 일렁임 (등불 사수)
			else { float gsZ = vOP.z * 0.9, gsP = fract(uTime * 0.24) * 1.6 - 0.55, gsD = gsP - gsZ, gsT = gsD > 0.0 ? exp(-gsD * 5.0) : smoothstep(-0.05, 0.0, gsD); gsA = 0.32 + 1.1 * gsT; gsGC = mix(mix(vec3(1.0, 0.8, 0.45), vec3(1.0, 0.4, 0.52), smoothstep(0.0, 0.22, gsD)), vec3(0.6, 0.36, 1.0), smoothstep(0.22, 0.6, gsD)); }	// 마지막 햇빛 띠가 개머리판 → 총구로 행진, 지나간 자리에 장미·보랏빛 잔광 (잔광 행진)
		}
		else if (uGlowAnim > 16.5) {	// UPGRADE 등급(05_models_gupg.js): 17·20 ION SOVEREIGN · 18·21 PRISM VEIL · 19·22 NIGHTFALL PROTOCOL (앞 = AWAKENED~ASCENDED, 뒤 = OVERDRIVE~ABSOLUTE)
			if (uGlowAnim > 21.5) { float gsW = 0.5 + 0.5 * sin(uTime * 2.6 - vOP.z * 26.0), gsV = 0.5 + 0.5 * sin(uTime * 0.9 + vOP.z * 7.0); gsA = 0.62 + 0.38 * gsW * gsW + 0.12 * gsV; gsGC = mix(uGlowCol, vec3(0.62, 0.18, 1.0), 0.32 * (1.0 - gsW) * gsV); }	// 붉은 에너지가 끊김 없이 안정적으로 흐름 · 가장자리에 보랏빛
			else if (uGlowAnim > 20.5) { float gsP = clamp((vOP.z + 0.45) / 0.95, 0.0, 1.0), gsB = smoothstep(0.09, 0.0, abs(fract(uTime * 0.32) - gsP)) + 0.6 * smoothstep(0.06, 0.0, abs(fract(uTime * 0.32 + 0.5) - gsP)), gsH = fract(dot(gsNrm, vec3(0.31, 0.53, 0.71)) * 0.9 + vOP.z * 1.6 + uTime * 0.06), gsK = gsHash(floor(vOP * 90.0)); gsGC = mix(uGlowCol, gsHue(gsH) * 0.7 + 0.35, 0.55); gsA = 0.45 + 0.9 * gsB + 0.5 * step(0.985, fract(gsK + uTime * 0.21)); }	// 프리즘에 빛이 흐름(두 줄기) · 오팔 무지개 · 반짝임
			else if (uGlowAnim > 19.5) { float gsD = abs(vOP.z - 0.02), gsW = fract(uTime * 0.7 - gsD * 2.6), gsW2 = fract(uTime * 0.7 - gsD * 2.6 + 0.5); gsA = 0.55 + 0.75 * smoothstep(0.0, 0.05, gsW) * smoothstep(0.3, 0.05, gsW) + 0.35 * smoothstep(0.0, 0.05, gsW2) * smoothstep(0.3, 0.05, gsW2); gsGC = mix(uGlowCol, vec3(0.9, 1.0, 1.0), 0.55 * exp(-gsD * 18.0)); }	// 코어에서 바깥으로 회로가 연달아 점등 · 코어 가까이는 흰빛
			else if (uGlowAnim > 18.5) { float gsS = floor((vOP.z + 0.4) * 14.0), gsF = gsHash(vec3(gsS, floor(uTime * 1.6 + gsS * 0.37), 3.0)); gsA = 0.2 + 0.7 * step(0.34, gsF) * (0.75 + 0.25 * sin(uTime * 2.2 + gsS)); }	// 붉은 선이 마디마다 켜졌다 꺼지며 깨어남
			else if (uGlowAnim > 17.5) { float gsP = clamp((vOP.z + 0.45) / 0.95, 0.0, 1.0), gsB = smoothstep(0.07, 0.0, abs(fract(uTime * 0.2) - gsP)), gsH = fract(dot(gsNrm, vec3(0.31, 0.53, 0.71)) * 0.7 + vOP.z * 1.2 + uTime * 0.03); gsGC = mix(uGlowCol, gsHue(gsH) * 0.6 + 0.45, 0.3); gsA = 0.3 + 0.75 * gsB; }	// 크리스털 판이 차례로 빛을 반사 · 은은한 오팔
			else { float gsD = abs(vOP.z - 0.02), gsW = fract(uTime * 0.45 - gsD * 2.2); gsA = 0.22 + 0.78 * smoothstep(0.0, 0.08, gsW) * smoothstep(0.38, 0.08, gsW); }	// 코어에서 바깥으로 회로가 차례로 점등
		}
		else if (uGlowAnim > 15.5) { float gsW = 0.5 + 0.5 * sin(uTime * 1.7 + vOP.z * 9.0 + vOP.y * 5.0), gsF = gsHash(vec3(floor(uTime * 7.0), floor(vOP.z * 14.0), 4.0)); gsA = 0.42 + 0.5 * gsW * gsW + 0.18 * gsF; gsGC = mix(uGlowCol, vec3(1.0, 0.86, 0.5), 0.35 * gsW * gsG); }	// 쇳물 균열: 풀무질하듯 숨 쉬며 달아오르고 군데군데 일렁임 (용광 심장 v26)
		else if (uGlowAnim > 14.5) { float gsW = 0.5 + 0.5 * sin(uTime * 6.0 - vOP.z * 30.0), gsS = gsHash(vec3(floor(uTime * 11.0), 9.0, 0.0)), gsS2 = gsHash(vec3(floor(uTime * 11.0) - 1.0, 9.0, 0.0)); gsA = 0.22 + 0.3 * gsW * gsW + 1.3 * step(0.9, gsS) + 0.5 * step(0.93, gsS2); }	// 번개: 전류가 총열 쪽으로 흐르다 가끔 두 번 번쩍 (뇌운 사수 v26)
		else if (uGlowAnim > 13.5) { float gsW = 0.5 + 0.5 * sin(uTime * 1.6 - length(vOP.zy) * 34.0 + vOP.x * 20.0); gsA = 0.35 + 0.65 * pow(gsW, 3.0); }	// 물결이 천천히 번지며 반짝 (고요한 호수 v26)
		else if (uGlowAnim > 12.5) { float gsH = fract(uTime * 0.07 + vOP.z * 0.9 + sin(vOP.z * 7.0 + uTime * 0.6) * 0.08); gsGC = mix(mix(vec3(0.3, 1.0, 0.62), vec3(0.25, 0.85, 1.0), smoothstep(0.0, 0.35, gsH) * smoothstep(0.7, 0.4, gsH)), vec3(0.72, 0.45, 1.0), smoothstep(0.45, 0.8, gsH) * smoothstep(1.0, 0.85, gsH)) * 1.1; float gsW = 0.5 + 0.5 * sin(uTime * 1.1 - vOP.z * 9.0 + sin(vOP.y * 40.0 + uTime) * 0.6); gsA = 0.35 + 0.65 * gsW; }	// 오로라: 초록·청록·보라가 총 길이를 따라 천천히 흐르며 일렁임 (오로라 렌즈 v26)
		else if (uGlowAnim > 11.5) { float gsF = gsHash(vec3(floor(uTime * 15.0), 7.0, 0.0)); gsA = 0.45 + 0.3 * sin(uTime * 2.2 + vOP.z * 4.0) + 0.65 * step(0.86, gsF); }	// 방사능: 은은한 맥박 + 가이거 계수기처럼 불규칙하게 번쩍 (핵폭탄)
		else if (uGlowAnim > 10.5) { float gsW = 0.5 + 0.5 * sin(uTime * 3.2 - vOP.z * 26.0); gsA = 0.2 + 0.8 * gsW * gsW * gsW; gsGC = mix(uGlowCol, vec3(0.62, 0.78, 1.0) * 1.15, smoothstep(-0.25, 0.15, vOP.z)); }	// 빛줄기가 탄두 쪽으로 빨려 들고 탄두에 가까울수록 푸르게 (EVENT HORIZON)
		else if (uGlowAnim > 9.5) { gsG = max(gsG3.r, max(gsG3.g, gsG3.b)); gsGC = uGlowCol * gsG3 / max(gsG, 0.001); float gsH = gsHash(floor(vOP * 55.0)), gsP = fract(uTime * 0.55 + gsH); gsA = 0.3 + 0.7 * smoothstep(0.0, 0.06, gsP) * smoothstep(0.66, 0.52, gsP); }	// 크리스마스 전구: 빛 지도의 색 그대로, 전구마다 다른 박자로 깜빡 (EXCLUSIVE)
		else if (uGlowAnim > 8.5) { float gsW = 0.5 + 0.5 * sin(uTime * 2.4); gsA = 0.2 + 0.8 * pow(gsW, 6.0); }	// 일정한 간격의 맥박 (APOCALYPSE ENGINE)
		else if (uGlowAnim > 7.5) { float gsW = 0.5 + 0.5 * sin(uTime * 1.6 - vOP.z * 12.0); gsA = 0.25 + 0.75 * pow(gsW, 4.0); }	// 붉은 에너지가 천천히 흐름 (INFERNAL SOVEREIGN)
		else if (uGlowAnim > 6.5) { float gsH = gsHash(floor(vOP * 70.0)); gsA = 0.2 + 0.8 * pow(0.5 + 0.5 * sin(uTime * (0.9 + gsH * 1.8) + gsH * 6.283), 3.0); }	// 별 반짝임 (LAST FRONTIER)
		else if (uGlowAnim > 5.5) { float gsF = gsHash(vec3(floor(uTime * 9.0), 1.0, 0.0)), gsF2 = gsHash(vec3(floor(uTime * 2.3), 2.0, 0.0)); gsA = 0.3 + 0.7 * mix(gsF * gsF, 1.0, step(0.72, gsF2)); }	// 불규칙 점멸 (CHAOS CORE)
		else if (uGlowAnim > 4.5) { float gsW = 0.5 + 0.5 * sin(uTime * 1.25 - vOP.z * 7.0 - vOP.y * 3.0); gsA = 0.16 + 0.84 * gsW * gsW * gsW; }	// 회로가 천천히 차례로 점등 (ZERO PROTOCOL)
		else if (uGlowAnim > 3.5) { gsGC = mix(uGlowCol, gsHue(fract(uTime * 0.16 + vOP.z * 2.4 + vOP.y * 1.4)), 0.85); float gsW = 0.5 + 0.5 * sin(uTime * 3.2 - vOP.z * 24.0); gsA = 0.5 + 0.5 * gsW; }	// 테스터: 무지개가 총 길이를 따라 흐름
		else if (uGlowAnim > 2.5) { float gsB = floor(uTime * 13.0) + floor(vOP.z * 22.0) * 7.0 + floor(vOP.y * 30.0); gsA = 0.3 + 0.7 * step(0.28, gsHash(vec3(gsB, 1.0, 2.0))); }
		else if (uGlowAnim > 1.5) { float gsW = 0.5 + 0.5 * sin(uTime * 4.2 - vOP.z * 16.0); gsA = 0.4 + 0.6 * gsW * gsW; }
		else if (uGlowAnim > 0.5) gsA = 0.72 + 0.28 * sin(uTime * 2.4 + vOP.z * 3.0);
		// ── v31 중화기 상자 스킨 (05_models_gskin_hv.js) · 모드 40~44 — 위 분기(22.5 넘음)가 정한 값을 덮어씀 ──
		if (uGlowAnim > 39.5 && uGlowAnim < 44.5) {
			float gsS = dot(vOP.yz, vec2(0.717, 0.697));	// 박격포 관(0.8 라디안 들림)을 따라 잰 거리
			if (uGlowAnim < 40.5) { float gsK = floor(uTime * 12.0), gsF = gsHash(vec3(gsK, 40.0, 0.0)), gsF2 = gsHash(vec3(gsK - 1.0, 40.0, 0.0)), gsU = fract(uTime * 0.7) * 1.3 - 0.25, gsB = exp(-abs(gsS - gsU) * 22.0);
				gsA = 0.22 + 0.16 * sin(uTime * 9.0 + gsS * 40.0) + 1.5 * step(0.93, gsF) + 0.6 * step(0.95, gsF2) + 1.1 * gsB; gsGC = mix(uGlowCol, vec3(0.92, 0.97, 1.0), clamp(gsA - 0.7, 0.0, 1.0) * 0.7); }	// 40 천둥 포격: 먹구름 속 번개가 일렁이다 가끔 두 번 번쩍 · 전류 띠가 관을 따라 포구로 솟음
			else if (uGlowAnim < 41.5) { float gsH = gsHash(floor(vOP * 60.0)), gsTw = pow(0.5 + 0.5 * sin(uTime * (1.2 + gsH * 2.5) + gsH * 6.283), 4.0), gsP = fract(uTime * 0.32) * 1.3 - 0.3, gsD = gsP - gsS, gsT = gsD > 0.0 ? exp(-gsD * 7.0) : smoothstep(-0.015, 0.0, gsD);
				gsA = 0.25 + 0.55 * gsTw + 1.2 * gsT; gsGC = mix(mix(vec3(1.0, 0.97, 1.0), uGlowCol, smoothstep(0.0, 0.1, gsD)), vec3(0.4, 0.88, 1.0), smoothstep(0.1, 0.45, gsD)); }	// 41 유성 낙하: 별이 저마다 반짝 · 흰 혜성 머리가 관을 따라 포구로 흐르고 지나간 자리는 보라 → 하늘빛 꼬리
			else { float gsN = gsHash(vec3(floor(vOP.z * 90.0), floor(uTime * 10.0), 42.0)), gsW = 0.5 + 0.5 * sin(uTime * 4.0 - vOP.y * 70.0 + sin(vOP.z * 50.0 + uTime * 2.0) * 1.5);
				gsA = 0.4 + 0.6 * gsW * gsW + 0.25 * gsN; gsGC = mix(uGlowCol, vec3(1.0, 0.86, 0.45), 0.6 * gsW * gsW); }	// 42 불사조: 깃털을 따라 불꽃이 위로 일렁이며 금빛으로 달아오름 (43·44 비어 있음)
		}
		// v31 빛 45~49 (05_models_gskin_icbm.js 핵미사일 박격포 — 이 구역만): 빛 지도 R = 관을 따라 흐르는 초록 반응로 선(맥박 + 3초마다 치솟는 충전 빛) · G = 붉은 경고등 깜빡임
		if (uGlowAnim > 44.5 && uGlowAnim < 49.5) { float gsS = vOP.y * 0.72 + vOP.z * 0.69, gsF = 0.5 + 0.5 * sin(uTime * 5.0 - gsS * 38.0), gsB = smoothstep(0.1, 0.0, abs(fract(uTime * 0.33) * 1.3 - 0.15 - gsS)), gsK = gsHash(vec3(floor(uTime * 14.0), 4.5, 0.0)), gsW = step(0.5, fract(uTime * 1.6));
			gsGC = uGlowCol * (0.35 + 0.8 * gsF * gsF + 1.8 * gsB + 0.45 * step(0.92, gsK)) * gsG3.r + vec3(1.0, 0.16, 0.05) * (0.12 + 1.5 * gsW) * gsG3.g; gsG = 1.0; gsA = 1.0; }
		// v42.7 빛 50~53 (05_models_gup_tide.js · 05_models_gup_rose.js 저격 업그레이드 스킨): 50·51 ABYSS TIDE = 물결 빛이 총구 쪽으로 밀려가며 물마루에서 흰 거품빛 · 52·53 ROSE NOIR = 심장 박동(두 번 뛰고 쉼)이 총몸 가운데서 양 끝으로 번짐
		if (uGlowAnim > 49.5 && uGlowAnim < 53.5) {
			if (uGlowAnim < 51.5) { float gsL = step(50.5, uGlowAnim), gsW = 0.5 + 0.5 * sin(uTime * (1.5 + 0.7 * gsL) - vOP.z * 15.0 + sin(vOP.z * 6.0 + vOP.y * 24.0 + uTime * 0.6) * 1.3); gsA = 0.16 + (0.7 + 0.45 * gsL) * gsW * gsW * gsW; gsGC = mix(uGlowCol, vec3(0.8, 0.95, 1.0), (0.35 + 0.3 * gsL) * pow(gsW, 6.0)); }
			else { float gsL = step(52.5, uGlowAnim), gsD = abs(vOP.z - 0.02), gsB = fract(uTime * (0.5 + 0.12 * gsL) - gsD * 0.9), gsP = exp(-gsB * 9.0) + 0.7 * exp(-abs(gsB - 0.2) * 16.0); gsA = 0.24 + 0.95 * gsP; gsGC = mix(uGlowCol, vec3(1.0, 0.72, 0.74), 0.4 * gsP * gsL); }
		}
		// 새해 「첫 해」 빛 54~58 (05_models_gskin_ny.js): 54 나전칠기 · 55 불꽃놀이 밤하늘 · 56 FIRST LIGHT · 57 RED RAM · 58 MIDNIGHT BELL
		if (uGlowAnim > 53.5 && uGlowAnim < 58.5) {
			vec3 gsV = normalize(vViewPosition);
			if (uGlowAnim < 54.5) { float gsF = 1.0 - clamp(dot(normal, gsV), 0.0, 1.0), gsH = fract(gsG3.g * 2.1 + gsF * 1.25 + dot(gsNrm, vec3(0.31, 0.53, 0.71)) * 0.35 + vOP.z * 0.8); gsGC = mix(vec3(0.72, 0.9, 0.84), 0.5 + 0.5 * cos(6.283 * (gsH + vec3(0.02, 0.36, 0.62))), 0.62); gsA = 0.42 + 0.5 * gsF + 0.28 * pow(0.5 + 0.5 * sin(uTime * 0.8 + gsG3.g * 40.0), 6.0); }	// 자개: 보는 각도와 조각마다 다른 결로 옥빛 · 분홍 · 보랏빛
			else if (uGlowAnim < 55.5) {	// 불꽃: R 가운데에서의 거리 · G 차례 · B 살 — 씨가 톡 → 살이 뻗고 → 끝에서 반짝이며 스러짐
				float gsT = fract(uTime * 0.17 + gsG3.g * 1.02), gsN = floor(uTime * 0.17 + gsG3.g * 1.02), gsFr = 1.0 - pow(1.0 - clamp(gsT / 0.3, 0.0, 1.0), 2.6), gsR0 = gsG3.r * 1.06, gsHd = smoothstep(0.2, 0.0, abs(gsR0 - gsFr)) * step(gsT, 0.34), gsTl = smoothstep(gsFr + 0.02, gsFr - 0.02, gsR0) * smoothstep(0.78, 0.28, gsT) * mix(1.0, smoothstep(0.1, 0.9, gsR0 + 0.25), smoothstep(0.2, 0.6, gsT));
				float gsTw = 0.55 + 0.45 * step(0.45, gsHash(vec3(floor(vOP.zy * 260.0), floor(uTime * 14.0)))), gsC = fract(gsG3.g * 7.3 + gsN * 0.37); vec3 gsK = gsC < 0.2 ? vec3(1.0, 0.72, 0.3) : gsC < 0.4 ? vec3(1.0, 0.34, 0.3) : gsC < 0.6 ? vec3(0.36, 0.78, 1.0) : gsC < 0.8 ? vec3(1.0, 0.5, 0.8) : vec3(0.5, 1.0, 0.62);
				gsGC = mix(gsK, vec3(1.0, 0.95, 0.82), 0.7 * gsHd + 0.25 * smoothstep(0.35, 0.0, gsR0)); gsG = smoothstep(0.12, 0.6, gsG3.b) + 0.16 * smoothstep(1.0, 0.1, gsR0) * step(0.004, gsG3.g) * gsHd; gsA = 0.07 + 1.5 * gsHd + 0.95 * gsTl * mix(1.0, gsTw, smoothstep(0.25, 0.5, gsT)); }
			else if (uGlowAnim < 56.5) {	// 해돋이: uRise 0(새벽) → 1(해가 다 뜸). R 해 · 햇살 · G 능선 · 구름 · B 물결
				float gsS = uRise > 1.5 ? 0.62 : clamp(uRise, 0.0, 1.0), gsY = smoothstep(-0.07, 0.07, vOP.y), gsUp = smoothstep(gsY * 0.75, gsY * 0.75 + 0.3, gsS), gsW = 0.5 + 0.5 * sin(uTime * 1.5 - vOP.z * 30.0 + sin(vOP.y * 60.0));
				vec3 gsDn = mix(vec3(1.0, 0.36, 0.2), vec3(1.0, 0.8, 0.42), gsS); gsGC = gsDn * gsG3.r * (0.06 + 1.15 * gsUp * gsS) + mix(vec3(0.3, 0.42, 0.9) * 0.3, gsDn * 0.85, gsUp) * gsG3.g * (0.3 + 0.5 * gsUp) + mix(vec3(0.24, 0.42, 0.95) * 0.34, vec3(1.0, 0.78, 0.46) * 0.75, gsS * gsW) * gsG3.b * (0.35 + 0.65 * gsW); gsG = 1.0; gsA = 0.8 + 0.3 * gsS; }
			else if (uGlowAnim < 57.5) { float gsN = gsHash(floor(vOP * 62.0)), gsW = 0.5 + 0.5 * sin(uTime * (1.1 + gsN * 1.3) + gsN * 6.283 - vOP.z * 7.0), gsB = 0.5 + 0.5 * sin(uTime * 1.25 + vOP.z * 2.0); gsGC = mix(vec3(1.0, 0.2, 0.06), vec3(1.0, 0.62, 0.22), gsW * gsW) * gsG3.r * (0.22 + 0.9 * gsW * gsW * (0.55 + 0.45 * gsB)) + vec3(1.0, 0.68, 0.28) * gsG3.g * (0.08 + 0.3 * pow(0.5 + 0.5 * sin(uTime * 0.9 - vOP.z * 11.0), 6.0)); gsG = 1.0; gsA = 1.0; }	// 양털 골의 불씨가 숨 쉬듯 달아오름 · 금테를 따라 윤이 흐름
			else { float gsD = abs(vOP.z - 0.06), gsP = fract(uTime * 0.24), gsE = exp(-gsP * 3.0), gsR0 = smoothstep(0.05, 0.0, abs(gsD - gsP * 0.9)) + 0.55 * smoothstep(0.04, 0.0, abs(gsD - gsP * 0.9 + 0.11)) * step(0.11, gsP * 0.9), gsQ = gsG3.r * (0.2 + 1.35 * gsE * gsR0 + 0.26 * gsE) + gsG3.g * (0.24 + 0.9 * gsR0 * gsE); gsGC = mix(uGlowCol, vec3(1.0, 0.86, 0.58), clamp(gsR0 * gsE * 0.8, 0.0, 1.0)) * gsQ; gsG = 1.0; gsA = 1.0; }	// 종소리: 가운데에서 울림 고리가 양 끝으로 번지며 잦아듦
		}
		totalEmissiveRadiance += gsGC * gsG * uGlowAmt * gsGM * (gsA + uFlash * 1.8);
	}
	// AFTERGLOW(v29): 해넘이·해돋이 앞머리 — uRise 높이에 가로로 지나가는 금빛 선 + 바로 아래 따뜻한 빛 (평소엔 uRise = 9 라 안 보임)
	if (uGlowAnim > 24.5 && uGlowAnim < 25.5 && uRise < 1.0) totalEmissiveRadiance += vec3(1.0, 0.74, 0.4) * (smoothstep(0.009, 0.0, abs(vOP.y - uRise)) * 2.2 + smoothstep(0.05, 0.0, uRise - vOP.y) * step(vOP.y, uRise) * 0.35);
	totalEmissiveRadiance += (uGlowAnim > 3.5 && uGlowAnim < 4.5 ? gsHue(fract(vOP.z * 3.0 + uTime * 0.6)) : uFxCol) * gsEdge * 2.6;
	// 스캔 띠 (테스터: 재장전·살펴보기 때 총을 따라 지나가는 빛)
	if (uScanOn > 0.5) totalEmissiveRadiance += uScanCol * smoothstep(0.035, 0.0, abs(vGZ - uScanZ)) * 3.2;
	// 부속품의 발광 부품(kd 7 = energy): 스킨 색으로 빛나고, 펼쳐질 때(uDeploy) 번쩍
	if (gsR > 6.5 && gsR < 7.5) {
		float gsE = 1.0; vec3 gsEC = uEnCol;
		if (uEnAnim > 8.5) { float gsW = 0.5 + 0.5 * sin(uTime * 2.4); gsE = 0.25 + 1.0 * pow(gsW, 6.0); }
		else if (uEnAnim > 7.5) gsE = 0.5 + 0.5 * (0.5 + 0.5 * sin(uTime * 1.6 - vOP.z * 12.0));
		else if (uEnAnim > 6.5) gsE = 0.85 + 0.15 * sin(uTime * 1.6);
		else if (uEnAnim > 5.5) { float gsF = gsHash(vec3(floor(uTime * 11.0), 5.0, 0.0)); gsE = 0.3 + 0.9 * gsF * gsF; }
		else if (uEnAnim > 4.5) gsE = 0.5 + 0.5 * (0.5 + 0.5 * sin(uTime * 1.25));
		else if (uEnAnim > 3.5) { gsEC = mix(uEnCol, gsHue(fract(uTime * 0.22 + vOP.z * 6.0 + vOP.x * 4.0 + vOP.y * 3.0)), 0.8); gsE = 0.82 + 0.18 * sin(uTime * 5.0 - vOP.z * 40.0); }
		else if (uEnAnim > 2.5) { float gsB = floor(uTime * 11.0) + floor(vOP.y * 40.0) * 5.0 + floor(vOP.z * 30.0) * 3.0; gsE = 0.3 + 0.7 * step(0.25, gsHash(vec3(gsB, 3.0, 1.0))); }
		else if (uEnAnim > 1.5) { float gsW = 0.5 + 0.5 * sin(uTime * 4.0 - vOP.z * 40.0 - vOP.x * 20.0); gsE = 0.55 + 0.45 * gsW; }
		else if (uEnAnim > 0.5) gsE = 0.78 + 0.22 * sin(uTime * 2.2);
		totalEmissiveRadiance += gsEC * uEnAmt * (gsE + uFlash * 1.2 + uDeploy * 2.5);
	}
`;
  function patchV(s) { return s.replace('void main() {', V_HEAD + 'void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>' + V_BODY); }
  function patchF(s) {
    return s.replace('void main() {', F_HEAD + 'void main() {')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + F_SWEEP)
      .replace('#include <color_fragment>', '#include <color_fragment>' + F_COLOR)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>' + F_MR)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + F_EMIT);
  }
  // 셰이더 시간은 10분마다 되감음(float 정밀도). 입자 정리는 되감지 않는 CLOCK
  const TIME = { value: 0 }; let CLOCK = 0;
  // 스킨마다 바뀌지 않는 값(텍스처·색·모드) — 인스턴스끼리 같은 객체를 공유
  const STATIC = {};
  function staticU(id) {
    if (STATIC[id]) return STATIC[id];
    const d = GSKINS[id], T = texOf(id), b = d.body || {}, f = d.furn || {}, s = d.steel || {}, hd = d.head || null;
    const mode = (r) => (r.p ? 2 : r.c !== undefined ? 1 : 0), gl = d.glow;
    return (STATIC[id] = {
      uPat: { value: T.pat || blank() }, uGlow: { value: T.glow || blank() }, uScale: { value: d.sc || 3 },
      // 탄두(v21 판처파우스트): head.pat → 탄두 무늬 · head.c → 단색 · 없으면 몸체처럼(uHeadMode 0)
      uHeadPat: { value: T.head || blank() }, uHeadSc: { value: (hd && hd.sc) || d.sc || 3 }, uHeadCol: { value: new THREE.Color(hd && hd.c !== undefined ? hd.c : 0x888888) },
      uHeadMode: { value: hd ? (hd.pat ? 2 : hd.c !== undefined ? 1 : 0) : 0 }, uHeadMR: { value: new THREE.Vector2(...((hd && hd.mr) || b.mr || [0.15, 0.6])) }, uHeadGlow: { value: (hd && hd.glow) || 0 },
      uBodyCol: { value: new THREE.Color(b.c !== undefined ? b.c : 0x888888) }, uFurnCol: { value: new THREE.Color(f.c !== undefined ? f.c : 0x888888) }, uSteelCol: { value: new THREE.Color(s.c !== undefined ? s.c : 0x888888) },
      uMode: { value: new THREE.Vector3(mode(b), mode(f), mode(s)) },
      uMR: { value: new THREE.Vector4((b.mr || [0.15, 0.6])[0], (b.mr || [0.15, 0.6])[1], (f.mr || [0, 0.7])[0], (f.mr || [0, 0.7])[1]) }, uSteelMR: { value: new THREE.Vector2((s.mr || [0.9, 0.3])[0], (s.mr || [0.9, 0.3])[1]) },
      uGlowCol: { value: new THREE.Color(gl ? gl.c : 0) }, uGlowAmt: { value: gl ? gl.k : 0 }, uGlowAnim: { value: gl ? gl.anim || 0 : 0 }, uGlowMask: { value: new THREE.Vector3(...(d.glowMask || [1, 1, 0])) },
      uEnCol: { value: new THREE.Color(d.en || (gl ? gl.c : 0)) }, uEnAmt: { value: d.enK || 2.2 }, uEnAnim: { value: d.enAnim || 1 },
    });
  }
  function makeMat(base, U, d) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: base.roughness, metalness: base.metalness, envMap: base.envMap, envMapIntensity: d.env !== undefined ? Math.max(d.env, base.envMapIntensity) : base.envMapIntensity });
    // 데모(총 사실화): 표면 질감 패치를 먼저(05_models.js gdPatch) — 스킨 색 위에 질감·닳은 모서리 (GD_SKIN: 스킨이 칠한 곳은 나뭇결 색을 약하게)
    m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); Models.gdPatch(sh); sh.fragmentShader = '#define GD_SKIN\n' + sh.fragmentShader; sh.vertexShader = patchV(sh.vertexShader); sh.fragmentShader = patchF(sh.fragmentShader); };
    m.customProgramCacheKey = () => 'gskin-v8'; m.extensions = { derivatives: true };
    return m;
  }
  // 그리기 직전에 총 공간 행렬(빛 띠 위치 계산용) — 효과가 진행 중일 때만
  let FRM = 0;
  function beforeRender() { const I = this.userData.gsInst; if (I && (I.U.uSweepOn.value > 0.5 || I.U.uScanOn.value > 0.5) && I.frm !== FRM) { I.frm = FRM; I.U.uGunInv.value.copy(I.g.matrixWorld).invert(); } }
  const _bb = new THREE.Box3();
  // 만들어진 총(그룹)에 스킨을 입힌다
  function apply(g, id) {
    const d = GSKINS[id]; if (!d || d.gun !== g.userData.id) return g;
    const U = Object.assign({ uTime: TIME, uFlash: { value: 0 }, uSweepOn: { value: 0 }, uSweepZ: { value: 0 }, uScanOn: { value: 0 }, uScanZ: { value: 0 }, uScanCol: { value: new THREE.Color(0x3ff5ff) }, uGunInv: { value: new THREE.Matrix4() }, uFxCol: { value: new THREE.Color(d.fx ? d.fx.c : rarOf(d.rar).hex) }, uDeploy: { value: 0 }, uRise: { value: 9 } }, staticU(id));
    if (d.mo) U.uGlowAmt = { value: U.uGlowAmt.value };   // v26 울트라레어: 꺼낼 때 빛이 번지는 연출을 총마다 따로
    const I = { g, id, d, U, flash: 0, sweep: null, dep: null, parts: null, frm: -1, z0: -0.4, z1: 0.6 }, mats = {};
    const upAtt = d.upg && d.upg.lv >= UPG_ATT;   // v28.8 UPGRADE 승천부터 부속품·조준경도 같은 재질 (유리·렌즈·고무는 그대로)
    const walk = (o) => {
      if (o.userData.noSkin && !(upAtt && o.userData.att)) return;
      if (o.isMesh && o.material && o.material.userData) {
        const k = o.material.userData.clsKey;
        if (k === 'cls:metal' || k === 'cls:matte' || k === 'cls:diel') { o.material = mats[k] || (mats[k] = makeMat(o.material, U, d)); o.userData.gsInst = I; o.onBeforeRender = beforeRender; }
      }
      for (const ch of o.children) walk(ch);
    };
    walk(g);
    // 몸체 길이(개머리판 끝 ~ 총구) — 빛 띠가 지나가는 구간
    const body = g.children[0]; let z0 = 1e9, z1 = -1e9;
    if (body) for (const m of body.children) { const gb = m.geometry && m.geometry.boundingBox; if (gb) { z0 = Math.min(z0, gb.min.z); z1 = Math.max(z1, gb.max.z); } }
    if (z0 < z1) { I.z0 = z0; I.z1 = z1; } else { _bb.setFromObject(g); I.z0 = _bb.min.z; I.z1 = _bb.max.z; }
    // 판처파우스트: 탄두(부품 head)는 몸체 밖이라 빛 띠·스캔은 탄두 끝까지(zt). 부속품·각인 자리는 몸체 길이(z0~z1) 그대로
    const hm = g.userData.meta; I.zt = g.userData.parts && g.userData.parts.head && hm && hm.muzzleZ > I.z1 ? hm.muzzleZ : I.z1;
    // 울트라레어 부속품 (05_models_gparts.js): 같은 스킨 재질을 써서 꺼내기·넣기 빛 띠에 같이 나타나고 사라진다
    const pm = mats['cls:metal'] || mats['cls:matte'] || mats['cls:diel'];
    // v45.4 부착물 꾸미기(05_models_gunattd.js)가 같은 재질을 이어 씀: 장식 재질 · 종류별 재질 · 빛 띠 연결
    I.pm = pm; I.matOf = (k, base) => mats[k] || (mats[k] = makeMat(base, U, d)); I.hook = (m) => { m.userData.gsInst = I; m.onBeforeRender = beforeRender; };
    if (d.parts && pm && typeof GunParts !== 'undefined') {
      I.parts = GunParts.attach(g, d.parts, pm, I.z0, I.z1);
      if (I.parts) for (const p of I.parts) { p.mesh.userData.gsInst = I; p.mesh.onBeforeRender = beforeRender; }
    }
    g.userData.skin = I;
    if (typeof GunSnd !== 'undefined') GunSnd.warm(d);   // v30.6 경기에서 고급 스킨 총이 만들어지면 그 스킨 총성을 미리 렌더 (01_audio_gskin.js)
    if (d.deco && typeof GunDeco !== 'undefined') I.deco = GunDeco.attach(g, d, I.z0, I.z1);   // 테스터: 엠블럼·각인·홀로그램 (05_models_gdeco.js)
    if (d.upg && typeof GunUpg !== 'undefined') GunUpg.attach(I);   // UPGRADE 등급: 단계별 외장·코어·크리스털 (05_models_gupg.js)
    if (d.tester || d.eps || d.xm || d.mo || d.upg) IDLE.add(I);
    return g;
  }
  // ---------- 부속품 전개: 빛 띠가 총구에 닿을 즈음부터 총 앞쪽 부속품부터 차례로 튀어나옴 ----------
  const DEP = { at: 0.8, wave: 0.26, each: 0.2, flare: 0.4 };   // at: 빛 띠 진행의 몇 % 에서 시작 · wave: 총구→개머리판까지 걸리는 시간 · each: 부속품 하나가 펼쳐지는 시간
  const backOut = (u) => { const a = 1.9, v = u - 1; return 1 + (a + 1) * v * v * v + a * v * v; };
  function setParts(I, k) { if (I.parts) for (const p of I.parts) { p.inner.scale.setScalar(Math.max(0.001, k)); p.inner.position.y = 0; p.popped = k > 0.5; } }
  function updateDeploy(I, dt) {
    const D = I.dep; D.t += dt; const t0 = D.dur * DEP.at; let done = true;
    for (const p of I.parts) {
      const u = clamp((D.t - t0 - (1 - p.zn) * DEP.wave) / DEP.each, 0, 1);
      if (u < 1) done = false;
      if (u > 0 && !p.popped) { p.popped = true; partPop(I, p); }
      p.inner.scale.setScalar(u > 0 ? Math.max(0.001, backOut(u)) : 0.001);
      p.inner.position.y = p.ring ? 0 : -0.014 * (1 - Math.min(1, u * 1.5));   // 몸체 안쪽에서 밀려 나옴
    }
    const fl = D.t < t0 ? 0 : clamp(1 - (D.t - t0 - DEP.wave) / DEP.flare, 0, 1);
    I.U.uDeploy.value = fl;
    if (done && fl <= 0) { I.dep = null; I.U.uDeploy.value = 0; }
  }
  // 부속품이 튀어나올 때 그 자리에 작은 빛 조각
  function partPop(I, p) {
    const g = I.g, sc = sceneOf(g); if (!sc || !shown(g) || !I.d.fx) return;
    const vm = isVM(sc), k = vm ? 0.8 : 1.8, fx = I.d.fx, P = pool(sc);
    p.outer.getWorldPosition(_p);
    for (let i = 0; i < 5; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(0.3 + Math.random() * 0.5); emit(P, _p, _r.x, _r.y, _r.z, pick(fx), (0.008 + Math.random() * 0.008) * k, 0.2 + Math.random() * 0.2, { drag: 3, sq: fx.kind === 'glitch' || fx.kind === 'frost' }); }
  }

  // ---------- 입자: 장면마다 점 구름 하나(그리기 1번) — 동그란 빛 / 네모 파편 / 꽃잎 ----------
  //  solid(0~1): 0 = 더하기(빛), 1 = 덮어 그리기(밝은 하늘·땅 위에서도 색이 하얗게 날아가지 않음). 미리 곱한 알파 혼합 하나로 둘 다
  const PV = `attribute float size; attribute float alpha; attribute float shape; attribute float solid; attribute vec3 pcol;
uniform float uVH; varying vec3 vC; varying float vA; varying float vS; varying float vO;
void main() { vC = pcol; vA = alpha; vS = shape; vO = solid; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
  gl_PointSize = alpha > 0.0 ? clamp(size * projectionMatrix[1][1] * uVH * 0.5 / max(0.02, -mv.z), 1.0, 256.0) : 0.0; }`;
  const PF = `varying vec3 vC; varying float vA; varying float vS; varying float vO;
void main() { vec2 q = gl_PointCoord - 0.5; float a, vB = 1.0;
  if (vS > 1.5) { float t = fract(vS) * 6.2832; q = mat2(cos(t), sin(t), -sin(t), cos(t)) * q; q.x /= 0.3 + 0.7 * abs(cos(t * 2.0 + 0.6)); float y = q.y + 0.4, w = 0.33 * sin(3.1416 * pow(clamp(y / 0.8, 0.0, 1.0), 0.72)) , n = 0.36 - 0.1 * smoothstep(0.09, 0.0, abs(q.x)); a = smoothstep(w + 0.02, w - 0.03, abs(q.x)) * step(0.0, y) * smoothstep(n + 0.03, n - 0.02, q.y); vB = 0.72 + 0.5 * smoothstep(0.0, 0.75, y) - 0.35 * smoothstep(0.03, 0.0, abs(q.x)); }
  else if (vS > 0.5) { vec2 r = abs(q); a = step(max(r.x, r.y), 0.36); } else { float d = clamp(1.0 - length(q) * 2.0, 0.0, 1.0); a = d * d * (0.6 + 0.4 * d); }
  if (a * vA < 0.004) discard; float k = vA * a; gl_FragColor = vec4(vC * vB * k, k * vO); }`;
  const POOLS = new Map(), _vs4 = new THREE.Vector4(), _col = new THREE.Color();
  function pool(sc) {
    let P = POOLS.get(sc);
    if (!P) {
      const N_POOL = isVM(sc) ? 192 : 768;   // (v28.6 1인칭 128→192: 피날레 꺼내기·넣기) 월드 장면은 맞힘·처치 효과(05_models_gskinfx.js)도 같이 씀
      const geo = new THREE.BufferGeometry(), A = (n) => new THREE.BufferAttribute(new Float32Array(N_POOL * n), n).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', A(3)); geo.setAttribute('pcol', A(3)); geo.setAttribute('size', A(1)); geo.setAttribute('alpha', A(1)); geo.setAttribute('shape', A(1)); geo.setAttribute('solid', A(1));
      const mat = new THREE.ShaderMaterial({ uniforms: { uVH: { value: 720 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
      const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5;
      pts.onBeforeRender = (r) => { mat.uniforms.uVH.value = r.getCurrentViewport(_vs4).w; };   // v44.4 지금 그리는 네모의 높이 (배율 조준경 렌즈 안에서도 같은 크기로)
      sc.add(pts);
      P = { sc, pts, geo, list: [], i: 0, used: 0, warm: 0 };
      for (let i = 0; i < N_POOL; i++) P.list.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), c: [1, 1, 1], life: 0, max: 1, g: 0, drag: 0, size: 0, grow: 0, a: 1, sq: 0, so: 0 });
      POOLS.set(sc, P);
    }
    P.used = CLOCK; return P;
  }
  function emit(P, pos, vx, vy, vz, col, size, life, o = {}) {
    const q = P.list[P.i++ % P.list.length];
    q.p.copy(pos); q.v.set(vx, vy, vz); _col.setHex(col); q.c[0] = _col.r; q.c[1] = _col.g; q.c[2] = _col.b;
    q.life = q.max = life; q.g = o.g || 0; q.drag = o.drag || 0; q.size = size; q.grow = o.grow || 0; q.a = o.a || 1; q.sq = o.sq === 2 ? 2 + Math.random() * 0.999 : o.sq ? 1 : 0; q.so = o.so || 0;   // sq 2 = 꽃잎 (소수 자리 = 도는 각도, v42.7)
  }
  function updateParticles(dt) {
    for (const [sc, P] of POOLS) {
      let alive = 0;
      const at = P.geo.attributes, pos = at.position.array, col = at.pcol.array, sz = at.size.array, al = at.alpha.array, sh = at.shape.array, so = at.solid.array;
      for (let i = 0; i < P.list.length; i++) {
        const q = P.list[i];
        if (q.life > 0) {
          q.life -= dt;
          if (q.life > 0) {
            alive++; const k = q.life / q.max;
            q.v.y += q.g * dt; if (q.drag) q.v.multiplyScalar(Math.max(0, 1 - q.drag * dt));
            q.p.addScaledVector(q.v, dt);
            pos[i * 3] = q.p.x; pos[i * 3 + 1] = q.p.y; pos[i * 3 + 2] = q.p.z; col[i * 3] = q.c[0]; col[i * 3 + 1] = q.c[1]; col[i * 3 + 2] = q.c[2];
            sz[i] = q.size * (1 + q.grow * (1 - k)); al[i] = q.a * Math.pow(k, 0.7); if (q.sq >= 2) q.sq = 2 + (q.sq - 2 + dt * (0.35 + (i & 3) * 0.12)) % 0.999; sh[i] = q.sq; so[i] = q.so; continue;
          }
        }
        al[i] = 0;
      }
      if (alive || P.was) for (const k of ['position', 'pcol', 'size', 'alpha', 'shape', 'solid']) at[k].needsUpdate = true;
      P.was = alive > 0; P.pts.visible = alive > 0 || P.warm > 0; if (P.warm > 0) P.warm--;
      // 쓰지 않는 장면(끝난 경기 등)의 입자는 정리
      if (!alive && CLOCK - P.used > 6 && sc !== G.scene && !isVM(sc)) { sc.remove(P.pts); P.geo.dispose(); P.pts.material.dispose(); POOLS.delete(sc); }
    }
  }
  const sceneOf = (o) => { while (o.parent) o = o.parent; return o.isScene ? o : null; };
  const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const isVM = (sc) => typeof VM !== 'undefined' && sc === VM.scene;
  const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  // 테스터(rainbow): 무지개 여섯 색 중 하나
  const PRISM = [0xff5ad8, 0x9b7bff, 0x45d8ff, 0x4dffc4, 0xfff07a, 0xffa34a];
  const pick = (fx) => (fx.pal ? fx.pal[(Math.random() * fx.pal.length) | 0] : fx.rainbow ? PRISM[(Math.random() * 6) | 0] : Math.random() < 0.55 ? fx.c : fx.c2);   // 테스터: 스킨마다 정한 색 묶음
  const own = (c) => !c || !!c.isPlayer;
  // ---------- 사격 ----------
  const SHOT = {
    // 마그마: 주황 고리 화염 + 위로 떠오르다 떨어지는 불씨
    ember(P, k, fx) {
      emit(P, _p, _d.x * 0.4, _d.y * 0.4, _d.z * 0.4, fx.c, 0.2 * k, 0.08, { grow: 0.9 });
      emit(P, _p, _d.x * 1.2, _d.y * 1.2, _d.z * 1.2, 0xffd27a, 0.09 * k, 0.06, { grow: 1.5 });
      for (let i = 0; i < 14; i++) { const sp = 1.2 + Math.random() * 2.6; emit(P, _p, _d.x * sp + (Math.random() - 0.5) * 1.3, _d.y * sp + 0.4 + Math.random() * 1.0, _d.z * sp + (Math.random() - 0.5) * 1.3, pick(fx), (0.016 + Math.random() * 0.016) * k, 0.4 + Math.random() * 0.4, { g: -1.6, drag: 1.4 }); }
    },
    // 홍룡: 앞으로 길게 뻗는 불꽃 혀 + 금빛 불티
    flame(P, k, fx) {
      for (let i = 0; i < 6; i++) { const sp = 0.8 + i * 0.6; emit(P, _p, _d.x * sp + (Math.random() - 0.5) * 0.2, _d.y * sp + 0.15, _d.z * sp + (Math.random() - 0.5) * 0.2, i < 2 ? 0xffd27a : fx.c, (0.045 + i * 0.012) * k, 0.14 + i * 0.03, { grow: 2.2, drag: 3 }); }
      for (let i = 0; i < 9; i++) { const sp = 2 + Math.random() * 3; emit(P, _p, _d.x * sp + (Math.random() - 0.5) * 1.5, _d.y * sp + (Math.random() - 0.3) * 1.5, _d.z * sp + (Math.random() - 0.5) * 1.5, fx.c2, (0.01 + Math.random() * 0.008) * k, 0.3 + Math.random() * 0.2, { g: -3, drag: 2 }); }
    },
    // 플라즈마: 분홍 고리 + 아주 빠르고 짧은 전기 스파크
    spark(P, k, fx) {
      emit(P, _p, 0, 0, 0, fx.c, 0.22 * k, 0.07, { grow: 1.4 });
      emit(P, _p, 0, 0, 0, 0xffffff, 0.07 * k, 0.04, { grow: 1 });
      for (let i = 0; i < 16; i++) { const sp = 4 + Math.random() * 5; _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(2.6); emit(P, _p, _d.x * sp + _r.x, _d.y * sp + _r.y, _d.z * sp + _r.z, pick(fx), (0.009 + Math.random() * 0.009) * k, 0.12 + Math.random() * 0.14, { drag: 8 }); }
    },
    // 글리치: 붉은·하늘색 네모 파편이 사방으로 튐
    glitch(P, k, fx) {
      emit(P, _p, 0, 0, 0, fx.c, 0.16 * k, 0.06, { grow: 0.6 });
      for (let i = 0; i < 12; i++) { const sp = 0.8 + Math.random() * 1.8; _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.8); emit(P, _p, _d.x * sp + _r.x, _d.y * sp + _r.y, _d.z * sp + _r.z, pick(fx), (0.014 + Math.random() * 0.016) * k, 0.18 + Math.random() * 0.22, { sq: 1, drag: 4 }); }
    },
    // 서리: 하얀 고리 + 앞으로 흩어지며 떨어지는 얼음 조각 + 옅은 서리 김
    frost(P, k, fx) {
      emit(P, _p, 0, 0, 0, fx.c2, 0.2 * k, 0.07, { grow: 1.1 });
      emit(P, _p, _d.x * 0.5, _d.y * 0.5, _d.z * 0.5, fx.c, 0.12 * k, 0.32, { grow: 1.6, drag: 2.5 });
      for (let i = 0; i < 12; i++) { const sp = 1.5 + Math.random() * 3; _r.set(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(1.4); emit(P, _p, _d.x * sp + _r.x, _d.y * sp + _r.y, _d.z * sp + _r.z, pick(fx), (0.009 + Math.random() * 0.012) * k, 0.3 + Math.random() * 0.3, { sq: 1, g: -4, drag: 2 }); }
    },
    // 공허: 보랏빛이 총구로 빨려 들었다가(안쪽으로 모이는 입자) 짧게 터짐
    void(P, k, fx) {
      emit(P, _p, 0, 0, 0, fx.c, 0.24 * k, 0.08, { grow: -0.6 });
      emit(P, _p, 0, 0, 0, fx.c2, 0.08 * k, 0.05, { grow: 1.2 });
      for (let i = 0; i < 12; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const R = 0.09 + Math.random() * 0.08; _q.copy(_p).addScaledVector(_r, R); emit(P, _q, -_r.x * R * 5, -_r.y * R * 5, -_r.z * R * 5, pick(fx), (0.01 + Math.random() * 0.01) * k, 0.2, { drag: 0 }); }
      for (let i = 0; i < 6; i++) { const sp = 2 + Math.random() * 3; emit(P, _p, _d.x * sp + (Math.random() - 0.5), _d.y * sp + (Math.random() - 0.5), _d.z * sp + (Math.random() - 0.5), fx.c, (0.012 + Math.random() * 0.01) * k, 0.25 + Math.random() * 0.15, { drag: 5 }); }
    },
    // 핵폭탄(v21): 하얗게 번쩍인 뒤 초록 섬광 고리가 퍼지고 · 초록·노랑 방사능 가루가 흩날리며 떠오름
    nuke(P, k, fx) {
      emit(P, _p, 0, 0, 0, 0xf4ffd8, 0.28 * k, 0.07, { grow: 1.6 });
      emit(P, _p, _d.x * 0.5, _d.y * 0.5, _d.z * 0.5, fx.c, 0.18 * k, 0.24, { grow: 2.3, drag: 3 });
      for (let i = 0; i < 18; i++) { const sp = 1 + Math.random() * 3.2; _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.6); emit(P, _p, _d.x * sp + _r.x, _d.y * sp + _r.y + 0.3, _d.z * sp + _r.z, Math.random() < 0.3 ? fx.c2 : fx.c, (0.01 + Math.random() * 0.012) * k, 0.35 + Math.random() * 0.4, { drag: 2.5, g: 0.6, sq: Math.random() < 0.4 }); }
    },
  };
  // 테스터(프로토타입 β): 하얀 섬광 + 총구 둘레로 무지개 여섯 빛이 육각으로 퍼짐 + 앞으로 뻗는 프리즘 조각 + 옅은 잔광 고리
  SHOT.prism = function (P, k, fx) {
    emit(P, _p, 0, 0, 0, 0xffffff, 0.2 * k, 0.06, { grow: 1.3 });
    emit(P, _p, _d.x * 0.6, _d.y * 0.6, _d.z * 0.6, fx.c, 0.13 * k, 0.16, { grow: 1.8, drag: 4 });
    _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.9) _u.set(1, 0, 0);
    _r.crossVectors(_d, _u).normalize(); _u.crossVectors(_r, _d).normalize();
    const a0 = Math.random() * TAU;
    for (let i = 0; i < 6; i++) {
      const a = a0 + i * TAU / 6, ca = Math.cos(a), sa = Math.sin(a);
      for (const sp of [1.4, 2.4]) emit(P, _p, (_r.x * ca + _u.x * sa) * sp + _d.x * 1.4, (_r.y * ca + _u.y * sa) * sp + _d.y * 1.4, (_r.z * ca + _u.z * sa) * sp + _d.z * 1.4, PRISM[i], (sp > 2 ? 0.012 : 0.02) * k, 0.2, { drag: 6, sq: 1 });
    }
    for (let i = 0; i < 10; i++) { const sp = 3 + Math.random() * 5; _q.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.4); emit(P, _p, _d.x * sp + _q.x, _d.y * sp + _q.y, _d.z * sp + _q.z, PRISM[(Math.random() * 6) | 0], (0.008 + Math.random() * 0.008) * k, 0.14 + Math.random() * 0.14, { drag: 5, sq: Math.random() < 0.5 }); }
  };
  // ZERO PROTOCOL: 하얀 섬광 + 총구 둘레 시안 육각 고리(여섯 점) + 앞으로 곧게 뻗는 시안 조각
  SHOT.zero = function (P, k, fx) {
    emit(P, _p, 0, 0, 0, 0xffffff, 0.16 * k, 0.05, { grow: 1.2 });
    _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.9) _u.set(1, 0, 0); _r.crossVectors(_d, _u).normalize(); _u.crossVectors(_r, _d).normalize();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.26, ca = Math.cos(a), sa = Math.sin(a); emit(P, _p, (_r.x * ca + _u.x * sa) * 1.3 + _d.x, (_r.y * ca + _u.y * sa) * 1.3 + _d.y, (_r.z * ca + _u.z * sa) * 1.3 + _d.z, fx.c, 0.012 * k, 0.16, { drag: 7, sq: 1 }); }
    for (let i = 0; i < 7; i++) { const sp = 4 + Math.random() * 5; emit(P, _p, _d.x * sp, _d.y * sp, _d.z * sp, pick(fx), (0.006 + Math.random() * 0.006) * k, 0.1 + Math.random() * 0.08, { drag: 6, sq: 1 }); }
  };
  // CHAOS CORE: 총구 화염은 그대로 두고 작은 붉은 잔광이 잠깐 남음 + 불티 몇 개
  SHOT.chaos = function (P, k, fx) {
    emit(P, _p, _d.x * 0.15, _d.y * 0.15 + 0.03, _d.z * 0.15, fx.c, 0.07 * k, 0.45, { grow: 0.6, drag: 3 });
    for (let i = 0; i < 4; i++) { const sp = 1 + Math.random() * 2; emit(P, _p, _d.x * sp + (Math.random() - 0.5) * 0.8, _d.y * sp + 0.3 + Math.random() * 0.5, _d.z * sp + (Math.random() - 0.5) * 0.8, pick(fx), (0.006 + Math.random() * 0.005) * k, 0.3 + Math.random() * 0.25, { g: -1.2, drag: 2 }); }
  };
  // LAST FRONTIER: 금빛 작은 섬광 + 천천히 흩어지는 별 반짝임
  // AFTERGLOW(v29): 따뜻한 흰 금빛 섬광 + 총구 둘레로 해 왕관처럼 금빛 점 여덟이 퍼짐 + 장미·보랏빛 잔광 몇 개가 천천히 떠오르며 사라짐
  SHOT.dusk = function (P, k, fx) {
    emit(P, _p, 0, 0, 0, 0xfff0c8, 0.16 * k, 0.05, { grow: 1.2 });
    emit(P, _p, _d.x * 0.5, _d.y * 0.5, _d.z * 0.5, fx.c, 0.14 * k, 0.12, { grow: 1.6, drag: 4 });
    _u.set(0, 1, 0); if (Math.abs(_d.y) > 0.9) _u.set(1, 0, 0); _r.crossVectors(_d, _u).normalize(); _u.crossVectors(_r, _d).normalize();
    const a0 = Math.random() * TAU;
    for (let i = 0; i < 8; i++) { const a = a0 + i * TAU / 8, ca = Math.cos(a), sa = Math.sin(a); emit(P, _p, (_r.x * ca + _u.x * sa) * 1.2 + _d.x * 0.8, (_r.y * ca + _u.y * sa) * 1.2 + _d.y * 0.8, (_r.z * ca + _u.z * sa) * 1.2 + _d.z * 0.8, i % 2 ? 0xffd27a : 0xffb070, 0.011 * k, 0.16, { drag: 7 }); }
    for (let i = 0; i < 5; i++) { const sp = 0.6 + Math.random() * 1.2; emit(P, _p, _d.x * sp + (Math.random() - 0.5) * 0.4, _d.y * sp + 0.25 + Math.random() * 0.3, _d.z * sp + (Math.random() - 0.5) * 0.4, Math.random() < 0.5 ? 0xe0457b : 0x9a6bff, (0.007 + Math.random() * 0.005) * k, 0.45 + Math.random() * 0.35, { drag: 2.2, g: 0.3, grow: -0.3 }); }
  };
  SHOT.frontier = function (P, k, fx) {
    emit(P, _p, 0, 0, 0, 0xfff0c0, 0.12 * k, 0.06, { grow: 1 });
    for (let i = 0; i < 6; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.4 + Math.random() * 0.5); emit(P, _p, _d.x * 1.5 + _r.x, _d.y * 1.5 + _r.y, _d.z * 1.5 + _r.z, pick(fx), (0.005 + Math.random() * 0.004) * k, 0.5 + Math.random() * 0.4, { drag: 3, grow: -0.4 }); }
  };
  // 슈퍼레어(약한 효과): 스킨 색 작은 섬광 + 조각 몇 개. 몸체 빛·탄도 색·효과음 없음 — 울트라레어와 등급 차이가 보이게
  function liteShot(P, k, fx) {
    emit(P, _p, 0, 0, 0, fx.c, 0.1 * k, 0.05, { grow: 0.8 });
    const sq = fx.kind === 'glitch';
    for (let i = 0; i < 4; i++) { const sp = 1 + Math.random() * 2; _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.2); emit(P, _p, _d.x * sp + _r.x, _d.y * sp + _r.y + (fx.kind === 'ember' ? 0.6 : 0), _d.z * sp + _r.z, pick(fx), (0.007 + Math.random() * 0.006) * k, 0.12 + Math.random() * 0.12, { sq, drag: 5, g: fx.kind === 'ember' ? -1.5 : 0 }); }
  }
  // 다른 파일이 더하는 EXCLUSIVE 연출 (05_models_gskin_ny.js): EXT[fx.kind] = { idle(I, g, dt) · mote(I, g, vm, m, k, P) · shot(I, s) · reload(I, g, c, phase, s) · start(I, s, g) · insp(I, s, g, u, dt, vm, k, P, m) · stop(I, s) }
  const EXT = {}, extOf = (I) => (I.d.ny && I.d.fx ? EXT[I.d.fx.kind] : null);
  const shotAt = () => ({ p: _p, d: _d });   // 쏘는 순간의 총구 자리 · 방향 (SHOT 을 밖에서 더할 때)
  function shot(g, c) {
    const I = g && g.userData.skin, fx = I && (I.d.fx || I.d.lite); if (!fx) return;
    const fk = attMul(g.userData, 'flashMul'), dim = fk < 0.08 ? 2 : fk < 0.3 ? 1 : 0;   // v45.3 소염기(1) · 소음기(2): 총구에서 터지는 색 화염은 없음 (몸체 빛은 그대로 · 소음기는 얹는 소리도 없음)
    if (I.d.upg && typeof GunUpg !== 'undefined') { GunUpg.shot(I, g, c, dim); return; }   // UPGRADE: 단계마다 다른 발사 효과 (OVERDRIVE 부터 전용)
    if (!fx.lite) { I.flash = I.d.flashK !== undefined ? I.d.flashK : 1; ACTIVE.add(I); }
    const sc = sceneOf(g); if (!sc || !shown(g)) return;
    const vm = isVM(sc), k = vm ? 1.45 : 2.4, m = g.userData.meta;   // 1인칭은 총구가 화면 구석이라 조금 크게
    if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > (fx.lite ? 40 : 70)) return;
    _p.set(0, m.boreY, m.muzzleZ + 0.015); g.localToWorld(_p); _d.set(0, m.boreY, m.muzzleZ + 1); g.localToWorld(_d); _d.sub(_p).normalize();
    if (fx.lite) { if (!dim) liteShot(pool(sc), k, fx); return; }
    if (!dim) (SHOT[fx.shot || fx.kind] || SHOT.ember)(pool(sc), k, fx);
    const X = extOf(I); if (X && X.shot) X.shot(I, { P: pool(sc), k, p: _p.clone(), d: _d.clone(), dim, vm, c });
    if (dim < 2 && typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('shot', fx.kind, c && !own(c) ? c.pos : null, own(c));
  }
  // ---------- 꺼내기·넣기 (빛 띠) ----------
  const ACTIVE = new Set();
  const upLv = (I) => I.upgX ? I.upgX.lv : I.d.fx && I.d.fx.lv;   // UPGRADE 단계 (효과음이 단계마다 겹을 더함)
  function draw(g, dur = 0.35, c = null, quiet = false) {
    const I = g && g.userData.skin; if (!I || !I.d.fx) return;
    g.updateWorldMatrix(true, true); I.U.uGunInv.value.copy(g.matrixWorld).invert();
    I.sweep = { t: 0, dur, out: false, c }; I.U.uSweepOn.value = 1; I.U.uSweepZ.value = I.z0 - 0.05; ACTIVE.add(I);
    if (I.parts) { setParts(I, 0); I.dep = { t: 0, dur }; }   // 부속품은 접어 두었다가 빛 띠를 따라 펼침
    if (I.deco) for (const e of I.deco) e.mesh.visible = false;   // 각인·엠블럼도 빛 띠를 따라 나타남
    if (I.d.upg && typeof GunUpg !== 'undefined') GunUpg.draw(I, dur);   // UPGRADE: 외장·빛은 빛 띠가 지나간 뒤 차례로 켜짐
    else if (I.d.mo) moDrawStart(I);   // v26 울트라레어 전용 꺼내기 (전기가 흐름 · 슬라이드를 당기면 불이 퍼짐)
    else if (I.d.tester || I.d.eps || I.d.xm) spinStart(I, dur);
    if (!quiet && typeof Audio !== 'undefined' && Audio.skinFx && shown(g)) Audio.skinFx('draw', I.d.fx.kind, c && !own(c) ? c.pos : null, own(c), false, upLv(I));
  }
  // ---------- 테스터 전용 꺼내기 동작 ----------
  //  1인칭: 총이 손을 떠나 살짝 떠오른 채 세로축으로 한 바퀴 돌며 옆으로 한 번 구르고, 제자리로 내려와 손에 착 붙음 (도는 동안 손은 숨김)
  //  3인칭·로비·진열: 손(받침)에 붙은 채 총열 축으로 두 바퀴 굴렀다가 멈춤
  //  둘 다 둘레에서 무지개 육각 조각이 총으로 빨려 들며 조립되는 모습
  function spinStart(I, dur) {
    const g = I.g, sc = sceneOf(g), vm = !!sc && isVM(sc);
    if (I.spin) { g.position.copy(I.spin.p0); g.rotation.copy(I.spin.r0); }
    I.spin = { t: 0, dur: vm ? Math.max(0.62, dur * 1.35) : Math.max(0.55, dur * 1.5), vm, p0: g.position.clone(), r0: g.rotation.clone() }; ACTIVE.add(I);
    if (!sc || !shown(g)) return;
    const k = vm ? 1 : 2.4, R0 = vm ? 0.16 : 0.32, P = pool(sc), m = g.userData.meta;
    for (let i = 0; i < (vm ? 22 : 28); i++) {
      _q.set(0, m.boreY, lerp(I.z0, I.z1, Math.random())); g.localToWorld(_q);
      _r.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize(); const R = R0 * (0.6 + Math.random() * 0.6), T = 0.22 + Math.random() * 0.16;
      _p.copy(_q).addScaledVector(_r, R);
      emit(P, _p, -_r.x * R / T, -_r.y * R / T, -_r.z * R / T, I.d.fx.pal ? I.d.fx.pal[i % I.d.fx.pal.length] : PRISM[i % 6], (0.012 + Math.random() * 0.01) * k, T, { sq: 1 });
    }
  }
  function spinUpdate(I, dt) {
    const s = I.spin, g = I.g; s.t += dt;
    const u = clamp(s.t / s.dur, 0, 1), e = 1 - Math.pow(1 - u, 3);
    if (s.vm) {
      const lift = Math.sin(Math.min(1, u * 1.25) * Math.PI);
      g.position.set(s.p0.x, s.p0.y + 0.055 * lift, s.p0.z - 0.03 * lift);
      g.rotation.set(s.r0.x + 0.25 * lift, s.r0.y + (1 - e) * TAU, s.r0.z + (1 - Math.min(1, e * 1.3)) * TAU);
      I.spinHide = u < 0.7;
    } else g.rotation.set(s.r0.x, s.r0.y, s.r0.z + (1 - e) * TAU * 2);
    if (u >= 1) { g.position.copy(s.p0); g.rotation.copy(s.r0); I.spin = null; I.spinHide = false; }
  }
  // 들고 있는 동안: 홀로 고리가 돌고(부속품 spin), 둘레에 작은 프리즘 빛이 떠다님
  const IDLE = new Set();
  function idleUpdate(dt) {
    for (const I of IDLE) {
      const g = I.g, sc = sceneOf(g);
      if (!sc) { I.gone = (I.gone || 0) + dt; if (I.gone > 8) IDLE.delete(I); continue; }
      I.gone = 0; if (!shown(g)) continue;
      if (I.parts) for (const p of I.parts) if (p.spin) p.inner.rotation.z += p.spin * dt * (I.spinBoost || 1);
      if (I.d.eps || I.d.xm) epsIdle(I, g, dt);   // 엡실론·EXCLUSIVE 대기 효과 (날개 등 — 거리와 무관하게 갱신)
      if (I.d.upg) { if (typeof GunUpg !== 'undefined') GunUpg.idle(I, g, dt, isVM(sc)); continue; }   // UPGRADE: 코어·빛·입자는 05_models_gupg.js
      const vm = isVM(sc);
      if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > 22) continue;
      I.moteT = (I.moteT || 0) - dt; if (I.moteT > 0) continue;
      // 주제별: ZERO = 시안 데이터 조각이 천천히 떠오름 · CHAOS = 코어 둘레에서 붉은 불티가 튐(불규칙) · FRONTIER = 개머리판 둘레 금빛 별 반짝임
      const kind = I.d.fx && I.d.fx.kind, m = g.userData.meta, k = vm ? 1 : 2.2, P = pool(sc), col = pick(I.d.fx);
      if (I.d.eps || I.d.xm) { epsMote(I, g, vm, m, k, P, col, kind); }
      else if (I.d.mo) moMote(I, g, vm, m, k, P, col, kind);
      else if (kind === 'chaos') {
        I.moteT = (vm ? 0.08 : 0.16) * (0.4 + Math.random() * 1.6);
        const core = I.parts && I.parts.find((p) => p.core); if (core) core.outer.getWorldPosition(_p); else { _p.set(0, m.boreY, lerp(I.z0, I.z1, 0.4)); g.localToWorld(_p); }
        emit(P, _p, (Math.random() - 0.5) * 0.25, 0.08 + Math.random() * 0.22, (Math.random() - 0.5) * 0.25, col, (0.004 + Math.random() * 0.004) * k, 0.35 + Math.random() * 0.3, { g: -0.4, drag: 1.5 });
      } else if (kind === 'frontier') {
        I.moteT = vm ? 0.12 : 0.24;
        const a = Math.random() * TAU, r = 0.03 + Math.random() * 0.04; _p.set(Math.cos(a) * r, m.boreY - 0.02 + Math.sin(a) * r, lerp(I.z0, lerp(I.z0, I.z1, 0.55), Math.random())); g.localToWorld(_p);
        emit(P, _p, 0, 0.01, 0, col, (0.004 + Math.random() * 0.004) * k, 0.6 + Math.random() * 0.5, { grow: -0.5 });
      } else {
        I.moteT = vm ? 0.14 : 0.28;
        const a = Math.random() * TAU, r = 0.03 + Math.random() * 0.035; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.z1, Math.random())); g.localToWorld(_p);
        emit(P, _p, (Math.random() - 0.5) * 0.02, 0.04 + Math.random() * 0.05, (Math.random() - 0.5) * 0.02, col, (0.0035 + Math.random() * 0.003) * k, 0.6 + Math.random() * 0.5, { sq: 1 });
      }
    }
  }
  // ---------- 엡실론: 대기 · 살펴보기 (총마다 다른 주제) ----------
  //  대기: CELESTIAL = 별 고리가 공전(부속품 spin) + 별 반짝임 · DIVINE = 코어에서 푸른 빛이 떠오름 · INFERNAL = 붉은 불티가 총구 쪽으로 흐름
  //        VOID = 총열 둘레 보라 입자가 소용돌이 · SERAPH = 가끔 투명한 빛의 날개가 펼쳐짐 · APOCALYPSE = 코어 맥박(셰이더) + 주황 불꽃
  //        DYNASTY = 금빛 가루 · OMEGA = 두 총열 둘레 전기 스파크
  //  살펴보기: CELESTIAL = 고리가 빨라지고 별빛 띠 · DIVINE = 코어가 네 단계로 점등 · INFERNAL = 진홍 띠 + 불티 · VOID = 화면이 순간 일그러짐 + 입자가 빨려 듦
  //           SERAPH = 날개를 끝까지 펼침 · APOCALYPSE = 코어 과부하 · DYNASTY = 왕실 문장이 위에서 빛나며 돎 · OMEGA = 전기 폭주 + 마젠타 띠
  function corePos(I, g, out) { const core = I.parts && I.parts.find((p) => p.core); if (core) core.outer.getWorldPosition(out); else { out.set(0, g.userData.meta.boreY, lerp(I.z0, I.z1, 0.45)); g.localToWorld(out); } return out; }
  function epsIdle(I, g, dt) {
    const X = extOf(I); if (X) { if (X.idle) X.idle(I, g, dt); return; }
    if (I.d.fx.kind !== 'seraph' || !I.deco) return;
    I.wingT = (I.wingT || Math.random() * 3) + dt; const cyc = 6, t = I.wingT % cyc;
    const k = I.wingHold ? Math.min(1, (I.wingK || 0) + dt * 3) : t < 1.6 ? Math.sin(Math.min(1, t / 1.6) * Math.PI) : 0; I.wingK = k;
    for (const e of I.deco) if (e.kind === 'wings') { e.mesh.scale.setScalar(Math.max(0.001, 0.2 + 0.8 * k)); e.mat.opacity = 0.75 * k; e.mesh.visible = k > 0.01 && (!I.sweep); }
  }
  function epsMote(I, g, vm, m, k, P, col, kind) {
    const rnd2 = Math.random, X = extOf(I); if (X && X.mote) { X.mote(I, g, vm, m, k, P); return; }
    if (kind === 'celestial') { I.moteT = vm ? 0.1 : 0.2; const a = rnd2() * TAU, r = 0.05 + rnd2() * 0.05; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.z1, 0.3 + rnd2() * 0.4)); g.localToWorld(_p); emit(P, _p, 0, 0.005, 0, col, (0.004 + rnd2() * 0.004) * k, 0.7, { grow: -0.5 }); }
    else if (kind === 'divine') { I.moteT = vm ? 0.12 : 0.24; corePos(I, g, _p); emit(P, _p, (rnd2() - 0.5) * 0.03, 0.05 + rnd2() * 0.06, (rnd2() - 0.5) * 0.03, col, (0.004 + rnd2() * 0.003) * k, 0.6, { sq: rnd2() < 0.5 }); }
    else if (kind === 'infernal') { I.moteT = vm ? 0.07 : 0.14; _p.set((rnd2() - 0.5) * 0.04, m.boreY + (rnd2() - 0.5) * 0.04, lerp(I.z0, I.z1, rnd2() * 0.6)); g.localToWorld(_p); _r.set(0, 0.02, 0.18); _r.transformDirection(g.matrixWorld).multiplyScalar(0.18); emit(P, _p, _r.x, _r.y + 0.04, _r.z, col, (0.004 + rnd2() * 0.004) * k, 0.5 + rnd2() * 0.3, { g: -0.3 }); }
    else if (kind === 'voidr') { I.moteT = vm ? 0.05 : 0.1; const a = rnd2() * TAU, r = 0.04 + rnd2() * 0.03, z = lerp(I.z0, I.z1, 0.75 + rnd2() * 0.25); _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, z); g.localToWorld(_p); _q.set(0, m.boreY, z); g.localToWorld(_q); _q.sub(_p).multiplyScalar(1.6); emit(P, _p, _q.x, _q.y, _q.z, col, (0.004 + rnd2() * 0.004) * k, 0.5, { sq: rnd2() < 0.3 }); }
    else if (kind === 'seraph') { I.moteT = vm ? 0.16 : 0.3; const a = rnd2() * TAU, r = 0.03 + rnd2() * 0.04; _p.set(Math.cos(a) * r, m.boreY + 0.02 + Math.sin(a) * r, lerp(I.z0, I.z1, rnd2())); g.localToWorld(_p); emit(P, _p, 0, -0.02, 0, col, (0.003 + rnd2() * 0.003) * k, 0.9, { sq: 1, grow: -0.3 }); }
    else if (kind === 'apocalypse') { I.moteT = (vm ? 0.1 : 0.2) * (0.5 + rnd2()); corePos(I, g, _p); _r.set(rnd2() - 0.5, rnd2(), rnd2() - 0.5).normalize().multiplyScalar(0.15 + rnd2() * 0.2); emit(P, _p, _r.x, _r.y, _r.z, col, (0.004 + rnd2() * 0.004) * k, 0.4, { g: -0.8, drag: 1.5 }); }
    else if (kind === 'dynasty') { I.moteT = vm ? 0.12 : 0.24; const a = rnd2() * TAU, r = 0.03 + rnd2() * 0.05; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.z1, rnd2())); g.localToWorld(_p); emit(P, _p, 0, -0.01, 0, col, (0.003 + rnd2() * 0.003) * k, 0.9, { grow: -0.4 }); }
    else if (kind === 'omega') { I.moteT = (vm ? 0.05 : 0.1) * (0.4 + rnd2() * 1.6); const a = rnd2() * TAU, r = 0.018 + rnd2() * 0.012, z = lerp(I.z0, I.z1, 0.7 + rnd2() * 0.3); _p.set(Math.cos(a) * r, m.boreY - 0.015 + Math.sin(a) * r * 1.6, z); g.localToWorld(_p); _r.set(rnd2() - 0.5, rnd2() - 0.5, rnd2() - 0.5).normalize().multiplyScalar(0.4 + rnd2() * 0.6); emit(P, _p, _r.x, _r.y, _r.z, rnd2() < 0.3 ? 0xffffff : col, (0.003 + rnd2() * 0.003) * k, 0.08 + rnd2() * 0.08, { drag: 8 }); }
    // EXCLUSIVE(크리스마스): NORTH STAR = 금빛 별 반짝임이 천천히 떠오름 · WINTER WONDER = 총 둘레로 눈송이가 내림 · CANDY STRIKER = 빨강·금·초록 색종이 반짝임
    else if (kind === 'xstar') { I.moteT = vm ? 0.09 : 0.18; const a = rnd2() * TAU, r = 0.04 + rnd2() * 0.05; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.z1, rnd2())); g.localToWorld(_p); emit(P, _p, 0, 0.012, 0, rnd2() < 0.3 ? 0xffffff : col, (0.004 + rnd2() * 0.004) * k, 0.8, { grow: -0.5 }); }
    else if (kind === 'xsnow') { I.moteT = vm ? 0.07 : 0.14; const a = rnd2() * TAU, r = 0.05 + rnd2() * 0.06; _p.set(Math.cos(a) * r, m.boreY + 0.06 + rnd2() * 0.04, lerp(I.z0, I.z1, rnd2())); g.localToWorld(_p); emit(P, _p, (rnd2() - 0.5) * 0.02, -0.035, (rnd2() - 0.5) * 0.02, rnd2() < 0.6 ? 0xffffff : col, (0.003 + rnd2() * 0.003) * k, 1.1, { sq: rnd2() < 0.4, grow: -0.3 }); }
    else if (kind === 'xgift') { I.moteT = vm ? 0.08 : 0.16; const a = rnd2() * TAU, r = 0.035 + rnd2() * 0.045; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.z1, rnd2())); g.localToWorld(_p); emit(P, _p, (rnd2() - 0.5) * 0.03, 0.02 + rnd2() * 0.03, (rnd2() - 0.5) * 0.03, col, (0.0035 + rnd2() * 0.003) * k, 0.7, { sq: 1, g: -0.05 }); }
    // v21 판처파우스트: SANTA'S DELIVERY = 금·빨강·흰 반짝이 가루가 천천히 떠오름 · EVENT HORIZON = 탄두 둘레로 물질이 소용돌이치며 빨려 듦
    else if (kind === 'xsanta') { I.moteT = vm ? 0.08 : 0.16; const a = rnd2() * TAU, r = 0.035 + rnd2() * 0.05; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, lerp(I.z0, I.zt, rnd2())); g.localToWorld(_p); emit(P, _p, (rnd2() - 0.5) * 0.02, 0.025 + rnd2() * 0.03, (rnd2() - 0.5) * 0.02, rnd2() < 0.35 ? 0xffffff : col, (0.0035 + rnd2() * 0.0035) * k, 0.8, { grow: -0.4, sq: rnd2() < 0.25 }); }
    else if (kind === 'horizon') { I.moteT = vm ? 0.045 : 0.09; const hz = m.headPos ? m.headPos[2] + 0.1 : I.z1; if (!g.userData.parts.head || g.userData.parts.head.visible) { const a = rnd2() * TAU, r = 0.08 + rnd2() * 0.06; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, hz + (rnd2() - 0.5) * 0.04); g.localToWorld(_p); _q.set(0, m.boreY, hz); g.localToWorld(_q); _r.set(-Math.sin(a), Math.cos(a), 0).transformDirection(g.matrixWorld); _q.sub(_p); const L = _q.length(); _q.multiplyScalar(2.4).addScaledVector(_r, L * 3.2); emit(P, _p, _q.x, _q.y, _q.z, rnd2() < 0.25 ? 0xffffff : col, (0.003 + rnd2() * 0.003) * k, 0.32, { sq: rnd2() < 0.3 }); } }
  }
  // VOID REAPER 살펴보기: 화면(캔버스)을 SVG 변위 필터로 잠깐 일그러뜨림 (내 화면에서만)
  let warpEl = null;
  function epsWarp(on) {
    const cvEl = G.renderer && G.renderer.domElement; if (!cvEl) return;
    if (!warpEl) { const d = document.createElement('div'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = '<svg width="0" height="0"><filter id="epsWarp" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>'; document.body.appendChild(d); warpEl = d.querySelector('feDisplacementMap'); }
    if (on > 0.01) { warpEl.setAttribute('scale', (on * 60).toFixed(1)); cvEl.style.filter = 'url(#epsWarp) hue-rotate(' + Math.round(on * 25) + 'deg)'; } else cvEl.style.filter = '';
  }
  function epsInspStart(I, s, g, vm) {
    const kind = I.d.fx.kind;
    // 공통(v20): ε 문양 고리가 총을 훑고 지나감 · 이름 명판(내 총이면 소유 번호까지) · 외형 키트가 벌어졌다 다시 맞물림
    if (typeof GunDeco !== 'undefined' && GunDeco.sigil) {
      const css = '#' + ((I.d.fx.c >>> 0) & 0xffffff).toString(16).padStart(6, '0');
      s.sigil = GunDeco.sigil(g, css);
      s.plate = GunDeco.plate(g, I.d, own(s.c) && typeof Eco !== 'undefined' ? Eco.serialOf(I.id) : '', css);
    }
    s.kit = !!I.parts; s.snap = false;
    if (kind === 'celestial') { I.spinBoost = 4; scan(I, s.dur * 0.8, 0xf2dcff, true); s.scan = true; }
    else if (kind === 'infernal') { scan(I, s.dur * 0.7, 0xff2a1a, true); s.scan = true; }
    else if (kind === 'omega') { scan(I, 0.45, 0xff2fd0); s.scan = true; }
    else if (kind === 'seraph') I.wingHold = 1;
    else if (kind === 'dynasty') s.crest = GunDeco.crestHolo(g);
    else if (kind === 'voidr' && vm) s.warp = true;
    else if (kind === 'xstar') { I.spinBoost = 4; scan(I, s.dur * 0.8, 0xffe6a0, true); s.scan = true; }
    else if (kind === 'xsnow') { scan(I, s.dur * 0.75, 0xcff4ff, true); s.scan = true; }
    else if (kind === 'xgift') { scan(I, s.dur * 0.6, 0xff4a5a, true); s.scan = true; }
    else if (kind === 'horizon') { I.spinBoost = 6; scan(I, s.dur * 0.7, 0xffb070, true); s.scan = true; s.jet = false; }
  }
  function epsInsp(I, s, g, u, dt, vm, k, P, m) {
    const kind = I.d.fx.kind, env = Math.sin(Math.min(1, u) * Math.PI);
    // ----- 공통 -----
    const inK = clamp(u / 0.14, 0, 1), outK = clamp((1 - u) / 0.14, 0, 1), vis = Math.min(inK, outK), L = I.z1 - I.z0;
    if (s.sigil) {
      const a = s.sigil.children[0], b = s.sigil.children[1], e = inK * (2 - inK);
      s.sigil.scale.setScalar((vm ? 0.3 : 0.36) * (0.55 + 0.45 * e));
      a.position.z = lerp(-0.42, 0.42, u * u * (3 - 2 * u)) * L / s.sigil.scale.x; a.rotation.z = s.t * 1.2; b.rotation.z = -s.t * 1.7;
      a.material.opacity = vis * 0.9; b.material.opacity = vis * 0.55;
    }
    if (s.plate) { s.plate.scale.set(0.24 * (0.3 + 0.7 * inK), 0.075 * inK * outK + 0.0005, 1); s.plate.material.opacity = vis * (Math.random() < 0.04 ? 0.5 : 1); }
    if (s.kit) {
      // 키트 전개: 조각마다 제 자리에서 바깥으로 밀려 나가 떠 있다가(0.1~0.62) 빠르게 되돌아와 맞물리며 번쩍
      const o = clamp((u - 0.1) / 0.2, 0, 1), c2 = clamp((u - 0.62) / 0.1, 0, 1), ex = o * o * (3 - 2 * o) * (1 - c2 * c2);
      for (const p of I.parts) {
        if (p.spin) continue;
        if (!p.ex) { const bb = p.mesh.geometry.boundingBox; p.ex = p.ring ? new THREE.Vector3((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) * 0.18) : new THREE.Vector3(0, 1, 0); if (p.ex.lengthSq() < 1e-7) p.ex.set(0, 0, 1); p.ex.normalize(); }
        const d = (p.ring ? 0.05 : 0.02) * ex * (1 + 0.12 * Math.sin(s.t * 5 + p.zn * 9));
        p.inner.position.set(p.ex.x * d, p.ex.y * d, p.ex.z * d);
      }
      if (c2 >= 1 && !s.snap) {
        s.snap = true; I.flash = Math.max(I.flash, 0.85); I.U.uFlash.value = I.flash;
        for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, z = lerp(I.z0, I.z1, Math.random()); _q.set(Math.cos(a) * 0.03, m.boreY + Math.sin(a) * 0.03, z); g.localToWorld(_q); _p.set(Math.cos(a) * 0.09, m.boreY + Math.sin(a) * 0.09, z); g.localToWorld(_p); _p.sub(_q).multiplyScalar(5 + Math.random() * 6); emit(P, _q, _p.x, _p.y, _p.z, Math.random() < 0.25 ? 0xffffff : pick(I.d.fx), (0.004 + Math.random() * 0.005) * k, 0.3 + Math.random() * 0.25, { drag: 4, sq: Math.random() < 0.4 }); }
      }
    }
    if (kind === 'divine') { const st = u < 0.1 ? 0 : u < 0.22 ? 0.25 : u < 0.34 ? 0.5 : u < 0.46 ? 0.75 : u < 0.85 ? 1 : (1 - u) / 0.15; if (st !== s.st && st > (s.st || 0) && u < 0.5) { corePos(I, g, _q); for (let i = 0; i < 8; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.12); emit(P, _q, _r.x, _r.y, _r.z, pick(I.d.fx), 0.005 * k, 0.3, { sq: 1, drag: 3 }); } } s.st = st; I.U.uDeploy.value = st * 1.2; }
    else if (kind === 'apocalypse') { I.U.uDeploy.value = env * (0.7 + 0.5 * Math.sin(s.t * 26)); if (Math.random() < dt * 50 * env) { corePos(I, g, _q); _r.set(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(0.3 + Math.random() * 0.4); emit(P, _q, _r.x, _r.y, _r.z, pick(I.d.fx), (0.004 + Math.random() * 0.005) * k, 0.35, { drag: 2, g: -1 }); } }
    else if (kind === 'omega') { I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.4 * env * (Math.random() < 0.3 ? 1 : 0.3)); if (Math.random() < dt * 70 * env) { const a = Math.random() * TAU, z = lerp(I.z0, I.z1, Math.random()); _q.set(Math.cos(a) * 0.03, m.boreY + Math.sin(a) * 0.03, z); g.localToWorld(_q); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.6); emit(P, _q, _r.x, _r.y, _r.z, Math.random() < 0.3 ? 0xffffff : pick(I.d.fx), 0.004 * k, 0.1, { drag: 8 }); } }
    else if (kind === 'xsnow' || kind === 'xgift' || kind === 'xstar') { if (I.scan && Math.random() < dt * 36) { const a = Math.random() * TAU, r = 0.025 + Math.random() * 0.035; _q.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, I.U.uScanZ.value); g.localToWorld(_q); emit(P, _q, 0, kind === 'xsnow' ? -0.04 : 0.03, 0, Math.random() < 0.3 ? 0xffffff : pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.7, { grow: -0.4, sq: kind !== 'xstar' && Math.random() < 0.5 }); } }
    else if (kind === 'celestial' || kind === 'infernal') { if (I.scan && Math.random() < dt * 30) { const a = Math.random() * TAU, r = 0.025 + Math.random() * 0.03; _q.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, I.U.uScanZ.value); g.localToWorld(_q); emit(P, _q, 0, kind === 'infernal' ? 0.06 : 0.01, 0, pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.6, { grow: -0.4, g: kind === 'infernal' ? -0.5 : 0 }); } }
    else if (kind === 'voidr') { if (s.warp) epsWarp(u < 0.35 ? Math.sin(u / 0.35 * Math.PI) : 0); if (Math.random() < dt * 50 * env) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); const R = 0.12 + Math.random() * 0.1; _q.set(0, m.boreY, lerp(I.z0, I.z1, 0.6)); g.localToWorld(_q); _p.copy(_q).addScaledVector(_r, R); emit(P, _p, -_r.x * R * 3, -_r.y * R * 3, -_r.z * R * 3, pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.33, { sq: Math.random() < 0.4 }); } }
    else if (kind === 'dynasty' && s.crest) { const inK = clamp(u / 0.15, 0, 1), outK = clamp((1 - u) / 0.15, 0, 1); s.crest.scale.setScalar(0.07 * Math.min(inK, outK) + 0.001); s.crest.rotation.y = s.t * 2.4; s.crest.material.opacity = Math.min(inK, outK); if (Math.random() < dt * 20) { s.crest.getWorldPosition(_q); emit(P, _q, (Math.random() - 0.5) * 0.1, -0.05, (Math.random() - 0.5) * 0.1, pick(I.d.fx), 0.004 * k, 0.6, { grow: -0.4 }); } }
    else if (kind === 'horizon') {
      // EVENT HORIZON(v21): 강착 원반이 빨라지고 물질이 소용돌이치며 탄두로 빨려 듦 → 절반쯤에서 광자 고리가 번쩍이며 탄두 앞으로 제트가 뿜어지고 둘레로 빛 고리가 퍼짐
      const hz = m.headPos ? m.headPos[2] + 0.1 : I.z1;
      if (Math.random() < dt * 70 * env) { const a = Math.random() * TAU, R = 0.11 + Math.random() * 0.08; _p.set(Math.cos(a) * R, m.boreY + Math.sin(a) * R, hz + (Math.random() - 0.5) * 0.06); g.localToWorld(_p); _q.set(0, m.boreY, hz); g.localToWorld(_q); _r.set(-Math.sin(a), Math.cos(a), 0).transformDirection(g.matrixWorld); _q.sub(_p); const L = _q.length(); _q.multiplyScalar(2.6).addScaledVector(_r, L * 3.4); emit(P, _p, _q.x, _q.y, _q.z, pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.3, { sq: Math.random() < 0.3 }); }
      if (!s.jet && u > 0.5) {
        s.jet = true; I.flash = Math.max(I.flash || 0, 0.9); ACTIVE.add(I);
        for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; _p.set(0, m.boreY, hz); g.localToWorld(_p); _r.set(Math.cos(a), Math.sin(a), 0).transformDirection(g.matrixWorld).multiplyScalar(vm ? 0.5 : 0.9); emit(P, _p, _r.x, _r.y, _r.z, i % 3 ? pick(I.d.fx) : 0xffffff, 0.004 * k, 0.4, { drag: 2.5, sq: 1 }); }
      }
      if (s.jet && u < 0.82) { I.U.uDeploy.value = 0.6 + 0.4 * Math.sin(s.t * 30); if (Math.random() < dt * 80) { _p.set(0, m.boreY, (m.muzzleZ || hz) - 0.02); g.localToWorld(_p); _r.set(0, 0, 1).transformDirection(g.matrixWorld).multiplyScalar(vm ? 0.8 + Math.random() * 0.6 : 1.4 + Math.random()); emit(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.5 ? 0xffffff : 0xb58cff, (0.003 + Math.random() * 0.004) * k, 0.24, { drag: 0.6 }); } }
    }
  }
  // ---------- 크리스마스 EXCLUSIVE 살펴보기 (v21) — 엡실론(ε 고리·홀로 명판·키트 전개·총열 축 회전)과 다른 '선물 풀기' ----------
  //  0~0.2 리본 띠 두 줄과 나비 리본으로 포장된 채 나타남 → 0.2 나비 리본이 톡 터지며(방울 소리·색종이) 리본이 총구 쪽으로 미끄러져 풀림
  //  → 총 위로 호랑가시 화환이 떠올라 돌고 가운데에 눈 덮인 나무 명판(MERRY CHRISTMAS · 이름 · 소유 번호) · 둘레로 눈이 내림
  //  · 1인칭은 종을 흔들듯 세 번 살랑(09_player.js) — 흔들 때마다 방울 소리
  //  총마다: TREETOP STAR = 총 앞쪽 위로 금빛 별이 떠올라 반짝이고 전구가 빠르게 깜빡 · CANDY CANE = 페퍼민트 사탕 넷이 총 둘레를 돎
  //          WHITE CHRISTMAS = 스노글로브가 총을 감싸고 안에서 눈보라 + 서리 띠
  const XM_CONF = [0xff3a4a, 0x3aff7a, 0xffd65a, 0xffffff, 0x4aa8ff];
  function xmInspStart(I, s, g, vm) {
    const kind = I.d.fx.kind, E = extOf(I); if (E) { s.ext = E; E.start(I, s, g, vm); return; }
    if (typeof GunDeco !== 'undefined' && GunDeco.xmas) s.xm = GunDeco.xmas(g, I.d, own(s.c) && typeof Eco !== 'undefined' ? Eco.serialOf(I.id) : '', kind);
    s.popped = false; s.bells = 0;
    if (kind === 'xsnow') { scan(I, s.dur * 0.75, 0xcff4ff, true); s.scan = true; }
  }
  function xmInsp(I, s, g, u, dt, vm, k, P, m) {
    if (s.ext) { s.ext.insp(I, s, g, u, dt, vm, k, P, m); return; }
    const kind = I.d.fx.kind, X = s.xm, L = I.z1 - I.z0, zc = (I.z0 + I.z1) / 2;
    const inK = clamp(u / 0.12, 0, 1), outK = clamp((1 - u) / 0.14, 0, 1), vis = Math.min(inK, outK);
    if (X) {
      // 포장 → 풀림: 띠가 부풀며 총구 쪽으로 미끄러져 사라지고, 나비 리본은 커지며 위로 날아가 사라짐
      const pop = clamp((u - 0.2) / 0.16, 0, 1);
      for (const b of X.bands) { const R = 0.052 * (1 + pop * 0.7); b.scale.set(R, R, 0.016 * (1 - pop * 0.5)); b.position.z = lerp(I.z0, I.z1, b.userData.f) + pop * pop * L * 0.7; b.material.opacity = inK * (1 - pop); b.visible = pop < 1; }
      const bs = (vm ? 0.07 : 0.085) * (u < 0.2 ? inK : 1 + (u - 0.2) * 4); X.bow.scale.set(bs, bs, 1); X.bow.material.opacity = u < 0.2 ? inK : Math.max(0, 1 - (u - 0.2) / 0.08); X.bow.position.y = m.boreY + 0.075 + Math.max(0, u - 0.2) * 0.3;
      if (!s.popped && u >= 0.2) {
        s.popped = true; I.flash = Math.max(I.flash || 0, 0.8); ACTIVE.add(I);
        _q.set(0, m.boreY + 0.06, zc); g.localToWorld(_q);
        for (let i = 0; i < 36; i++) { _r.set(Math.random() - 0.5, Math.random() * 0.8 + 0.1, Math.random() - 0.5).normalize().multiplyScalar(0.4 + Math.random() * 0.6); emit(P, _q, _r.x, _r.y, _r.z, XM_CONF[i % XM_CONF.length], (0.004 + Math.random() * 0.004) * k, 0.6 + Math.random() * 0.4, { sq: 1, g: -1.2, drag: 2.5 }); }
        if (typeof Audio !== 'undefined' && Audio.jingle && shown(g)) Audio.jingle(s.c && !own(s.c) ? s.c.pos : null, own(s.c), 0.9);
      }
      // 화환 (천천히 돎) · 가운데 명판
      const wr = clamp((u - 0.22) / 0.2, 0, 1) * outK, ws = (vm ? 0.17 : 0.22) * (0.6 + 0.4 * wr);
      X.wreath.scale.set(ws, ws, 1); X.wreath.material.opacity = 0.95 * wr; X.wreath.material.rotation = s.t * 0.35;
      const pk = clamp((u - 0.28) / 0.12, 0, 1) * outK, pw = vm ? 0.2 : 0.24; X.plate.scale.set(pw * (0.4 + 0.6 * pk), pw * 0.344 * pk + 0.0005, 1); X.plate.material.opacity = pk;
      // 총마다
      if (X.star) {
        const sk = clamp((u - 0.3) / 0.15, 0, 1) * outK, tw = 1 + 0.12 * Math.sin(s.t * 9);
        X.star.scale.set(0.1 * sk * tw, 0.1 * sk * tw, 1); X.star.position.y = m.boreY + 0.05 + sk * 0.05; X.star.material.opacity = sk; X.star.material.rotation = Math.sin(s.t * 1.3) * 0.2;
        I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.35 * sk * (0.5 + 0.5 * Math.sin(s.t * 14)));
        if (sk > 0.5 && Math.random() < dt * 24) { X.star.getWorldPosition(_q); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.12); emit(P, _q, _r.x, _r.y - 0.05, _r.z, Math.random() < 0.5 ? 0xffffff : 0xffd65a, 0.004 * k, 0.6, { grow: -0.4 }); }
      }
      for (const mt of X.extra) { const mk = clamp((u - 0.25) / 0.15, 0, 1) * outK, a = mt.userData.a + s.t * 2.2, R = 0.085; mt.position.set(Math.cos(a) * R, m.boreY + Math.sin(a) * R, zc + Math.sin(a * 0.5) * L * 0.25); const sc = 0.034 * mk; mt.scale.set(sc, sc, 1); mt.material.rotation = -s.t * 5; mt.material.opacity = mk; }
      if (X.globe) {
        const gk = clamp((u - 0.22) / 0.15, 0, 1) * outK, gs = (vm ? 0.34 : L * 0.72 + 0.1) * (0.85 + 0.15 * gk); X.globe.scale.set(gs, gs, 1); X.globe.material.opacity = 0.9 * gk; if (vm) X.globe.position.z = zc + L * 0.18;
        if (gk > 0.3 && Math.random() < dt * 60) { const a = Math.random() * TAU, R = Math.random() * gs * 0.4; _q.set(Math.cos(a) * R * 0.5, m.boreY + Math.sin(a) * R * 0.5, zc + (Math.random() - 0.5) * gs * 0.7); g.localToWorld(_q); emit(P, _q, (Math.random() - 0.5) * 0.14, (Math.random() - 0.4) * 0.1, (Math.random() - 0.5) * 0.14, Math.random() < 0.7 ? 0xffffff : 0xcff4ff, (0.003 + Math.random() * 0.003) * k, 0.8, { sq: Math.random() < 0.3 }); }
      }
      // SANTA'S DELIVERY(v21): 탄두 끝에 산타 모자가 톡 튀어나와 까딱이고, 금빛 반짝이가 흩날림
      if (X.hat) {
        const hi = clamp((u - 0.3) / 0.14, 0, 1), hk = hi * outK, bo = hi < 1 ? Math.max(0, backOut(hi)) : 1, hs = (vm ? 0.12 : 0.14) * bo * outK;
        X.hat.scale.set(hs, hs, 1); X.hat.material.opacity = Math.min(1, hk * 2); X.hat.material.rotation = -0.3 + Math.sin(s.t * 5) * 0.12 * hk;
        if (hk > 0.5 && Math.random() < dt * 20) { X.hat.getWorldPosition(_q); emit(P, _q, (Math.random() - 0.5) * 0.06, 0.03, (Math.random() - 0.5) * 0.06, Math.random() < 0.5 ? 0xffd65a : 0xffffff, 0.004 * k, 0.6, { grow: -0.4 }); }
      }
    }
    // 눈 (모두): 총 위에서 천천히 내림
    if (Math.random() < dt * 40 * vis) { const a = Math.random() * TAU, r = 0.04 + Math.random() * 0.1; _q.set(Math.cos(a) * r, m.boreY + 0.09 + Math.random() * 0.05, lerp(I.z0, I.z1, Math.random())); g.localToWorld(_q); emit(P, _q, (Math.random() - 0.5) * 0.02, -0.05, (Math.random() - 0.5) * 0.02, 0xffffff, (0.0028 + Math.random() * 0.0025) * k, 1.1, { grow: -0.3 }); }
    // 1인칭: 종을 흔드는 세 번(09_player.js 의 살랑 동작 꼭짓점과 같은 박자)마다 방울 소리
    if (vm && s.bells < 3 && u >= 0.483 + s.bells * 0.0867) { s.bells++; if (typeof Audio !== 'undefined' && Audio.jingle) Audio.jingle(null, true, 0.45 + s.bells * 0.1); }
    if (kind === 'xsnow' && I.scan && Math.random() < dt * 30) { const a = Math.random() * TAU, r = 0.025 + Math.random() * 0.035; _q.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r, I.U.uScanZ.value); g.localToWorld(_q); emit(P, _q, 0, -0.04, 0, Math.random() < 0.4 ? 0xffffff : pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.7, { grow: -0.4, sq: Math.random() < 0.5 }); }
  }
  // ---------- v26 울트라레어 전용 모션 (d.mo) · 슈퍼레어 살펴보기 효과 (d.insp) ----------
  //  스킨 id 가 아니라 스킨의 필드로 정함: mo = 꺼내기·살펴보기·재장전·처치 전용 연출 (fx.kind 로 주제를 고름) · insp = 살펴보기 효과만 (lite 색)
  //  뇌운 사수(storm): 꺼내기 = 아래에서 굴러 올라오며 개머리판 → 총구로 전류가 흐르고 끝에서 번쩍 · 살펴보기 = 총을 옆으로 눕히고 손바닥으로 탄창을 탁 → 총 전체에 전기
  //                    재장전 = 새 탄창이 들어갈 때 불꽃 · 대기 = 총구 코일 둘레에 작은 전기
  //  용광 심장(molten): 꺼내기 = 식은 채 나타나 슬라이드를 당겼다 놓으면 균열을 따라 불이 퍼짐 · 살펴보기 = 총을 돌려 보다가 총구에 입김 → 연기와 불티
  //                    재장전 = 빠져나가는 빈 탄창이 시뻘겋게 달아 있고 쇳물이 떨어짐 · 대기 = 총구에서 쇳물 방울·불티
  //  오로라 렌즈(aurora · 살펴보기만): 총 위로 오로라 커튼이 일렁이고 빛 띠가 천천히 지나감 · 고요한 호수(lake): 총열을 따라 물결 고리 세 번 + 물방울
  //  재장전 시간·사격 등 게임 규칙은 그대로 (보이는 연출만)
  const MO = { drawVM: 0.95, draw: 0.8, slapT: 1.15, blowT: 1.45 };
  const DUSK_POSE = { ry: 1.1, rx: 0.05, rz: 0.04, px: -0.05, py: 0.045, pz: 0.06 };   // AFTERGLOW 1인칭 살펴보기 자세 (옆면을 보임)
  const MO_RACK = [[0.16, 'fore'], [0.26, 'charge'], [0.28, 'charge'], [0.44, 'chargeBack'], [0.5, 'chargeBack'], [0.66, 'fore']];   // 슬라이드 당기기 손 (06_combat.js 의 손 자리 이름)
  const moS = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  // 짧은 전기 줄기: a → b 사이를 지그재그 점으로 (같은 프레임에 잠깐 보였다 사라짐)
  function moArc(P, a, b, col, k, n = 7) {
    const L = a.distanceTo(b) * 0.16;
    for (let i = 0; i <= n; i++) { const j = i && i < n ? L : 0; _u.lerpVectors(a, b, i / n); _u.x += (Math.random() - 0.5) * j; _u.y += (Math.random() - 0.5) * j; _u.z += (Math.random() - 0.5) * j; emit(P, _u, 0, 0, 0, i % 3 ? col : 0xffffff, (0.0026 + Math.random() * 0.0018) * k, 0.05 + Math.random() * 0.05); }
  }
  // 총몸 둘레의 아무 점 (z 는 몸체 길이 비율 f0~f1)
  function moBodyPt(I, g, m, f0, f1, r0, out) { const a = Math.random() * TAU, r = r0 * (0.6 + Math.random() * 0.6); out.set(Math.cos(a) * r, m.boreY - 0.01 + Math.sin(a) * r * 1.3, lerp(I.z0, I.z1, f0 + Math.random() * (f1 - f0))); return g.localToWorld(out); }
  function magBot(I) {
    if (I.magBot !== undefined) return I.magBot;
    const mg = I.g.userData.parts && I.g.userData.parts.mag; let y = -0.1;
    if (mg) {   // 탄창 기준 좌표로 바꾼 상자의 맨 아래 (처음 한 번만)
      mg.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(mg.matrixWorld).invert(), M = new THREE.Matrix4(), b = new THREE.Box3(); y = 0;
      mg.traverse((o) => { const ge = o.isMesh && !o.userData.noSkin && o.geometry; if (!ge) return; if (!ge.boundingBox) ge.computeBoundingBox(); b.copy(ge.boundingBox).applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld)); y = Math.min(y, b.min.y); });
    }
    return (I.magBot = y);
  }
  function magPt(I, g, dy, out) { const mg = g.userData.parts && g.userData.parts.mag; if (mg) { out.set(0, magBot(I) * 0.5 + dy, 0); return mg.localToWorld(out); } const mp = g.userData.meta.magPos || [0, -0.05, 0]; out.set(mp[0], mp[1] - 0.05 + dy, mp[2]); return g.localToWorld(out); }
  // ----- 꺼내기 -----
  function moDrawStart(I) {
    const g = I.g, sc = sceneOf(g), vm = !!sc && isVM(sc);
    I.mod = { t: 0, dur: vm ? MO.drawVM : MO.draw, vm, rel: false, tr: 0 }; ACTIVE.add(I);
    if (I.d.fx.kind === 'molten') I.U.uGlowAmt.value = I.d.glow.k * 0.1;   // 식은 쇳덩이로 나타남
    else if (I.d.fx.kind === 'dusk') { I.rise = null; I.U.uRise.value = -0.24; }   // AFTERGLOW: 꺼진(밤) 총으로 나타나 빛이 아래에서 위로 차오름
  }
  function moDrawEnd(I) { I.mod = null; I.U.uGlowAmt.value = I.d.glow.k; if (I.d.fx.kind === 'dusk' && !I.rise) I.U.uRise.value = 9; }
  function moDrawUpdate(I, dt) {
    const s = I.mod, g = I.g, sc = sceneOf(g); s.t += dt; if (!sc) { moDrawEnd(I); return; }
    const u = s.t / s.dur, kind = I.d.fx.kind, fx = I.d.fx, K = I.d.glow.k, vis = shown(g), k = s.vm ? 1 : 2.4, P = pool(sc), m = g.userData.meta;
    if (kind === 'storm') {
      // 빛 띠(개머리판 → 총구) 앞머리를 따라 전기가 튐 · 앞머리와 뒤쪽 몸통 사이로 전기 줄기
      if (vis && I.sweep && Math.random() < dt * 110) {
        const z = I.U.uSweepZ.value, a = Math.random() * TAU, r = 0.02 + Math.random() * 0.03;
        _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r * 1.3, z); g.localToWorld(_p); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.5 + Math.random() * 0.8);
        emit(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.35 ? 0xffffff : pick(fx), (0.0035 + Math.random() * 0.003) * k, 0.07 + Math.random() * 0.08, { drag: 8 });
        if (Math.random() < 0.3) { _q.set((Math.random() - 0.5) * 0.04, m.boreY + (Math.random() - 0.5) * 0.04, Math.max(I.z0, z - 0.08 - Math.random() * 0.12)); g.localToWorld(_q); moArc(P, _q, _p, pick(fx), k, 6); }
      }
      if (!s.rel && !I.sweep && u > 0.42) {
        // 전류가 총구에 닿음: 번쩍 + 흰 스캔 + 총구 코일에서 사방으로 불꽃
        s.rel = true; I.flash = Math.max(I.flash, 1); I.U.uDeploy.value = 1; I.coreT = 0.35; scan(I, 0.2, 0xe6f6ff);
        if (vis) { _q.set(0, m.boreY, m.muzzleZ - 0.03); g.localToWorld(_q); for (let i = 0; i < 22; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.3).normalize().multiplyScalar(0.6 + Math.random() * 0.9); emit(P, _q, _r.x, _r.y, _r.z, i % 4 ? pick(fx) : 0xffffff, (0.004 + Math.random() * 0.004) * k, 0.12 + Math.random() * 0.12, { drag: 7 }); } for (let i = 0; i < 3; i++) { moBodyPt(I, g, m, 0.1, 0.5, 0.03, _p); moArc(P, _p, _q, pick(fx), k); } }
      }
    } else if (kind === 'molten') {
      // 슬라이드를 당겼다 놓는 순간(1인칭 0.52 · 그 밖 0.4) 불이 붙음: 균열을 따라 주황 스캔이 지나가며 빛이 차오름 + 배출구에서 불티
      const rel = s.vm ? 0.52 : 0.4;
      if (!s.rel) {
        I.U.uGlowAmt.value = K * 0.1;
        if (vis && Math.random() < dt * 10) { moBodyPt(I, g, m, 0.1, 0.9, 0.03, _p); emit(P, _p, 0, 0.04, 0, 0x8a3a18, (0.003 + Math.random() * 0.002) * k, 0.5, { grow: -0.4 }); }
        if (u >= rel) {
          s.rel = true; s.tr = s.t; I.flash = Math.max(I.flash, 0.9); scan(I, 0.36, 0xff8a2a);
          if (vis) {
            const ep = m.ejectPos || [0, m.boreY + 0.02, lerp(I.z0, I.z1, 0.6)]; _q.set(ep[0], ep[1] + 0.01, ep[2]); g.localToWorld(_q);
            for (let i = 0; i < 20; i++) { _r.set(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(0.35 + Math.random() * 0.6); emit(P, _q, _r.x, _r.y, _r.z, i % 5 ? pick(fx) : 0xfff0c0, (0.0035 + Math.random() * 0.004) * k, 0.3 + Math.random() * 0.35, { drag: 2.5, g: -0.8 }); }
            emit(P, _q, 0, 0.02, 0, 0xffb060, 0.035 * k, 0.18, { grow: 1.2 });
          }
        }
      } else {
        const f = clamp((s.t - s.tr) / 0.36, 0, 1), ov = Math.max(0, 1 - (s.t - s.tr) / 0.6);
        I.U.uGlowAmt.value = K * (0.1 + 0.9 * moS(f)) * (1 + 0.5 * ov);
        if (vis && I.scan && Math.random() < dt * 70) { const a = Math.random() * TAU, r = 0.02 + Math.random() * 0.02; _p.set(Math.cos(a) * r, m.boreY - 0.01 + Math.sin(a) * r * 1.4, I.U.uScanZ.value); g.localToWorld(_p); emit(P, _p, (Math.random() - 0.5) * 0.06, 0.08 + Math.random() * 0.1, (Math.random() - 0.5) * 0.06, pick(fx), (0.003 + Math.random() * 0.003) * k, 0.35 + Math.random() * 0.3, { g: 0.2, drag: 1 }); }
      }
    }
    else if (kind === 'dusk') {
      // 빛 띠로 나타나는 동안은 꺼진 밤 · r0 부터 탄창 끝(아래) → 덮개(위)로 빛이 차오름(앞머리 금빛 선 = 셰이더 uRise) — 앞머리에서 금빛 알갱이가 떠올라 장미·보랏빛으로 식음
      //  → 다 차면 해 왕관이 번쩍: 총구 둘레로 금빛 고리 + 흰 섬광 + 금빛 스캔
      const r0 = s.vm ? 0.34 : 0.3, r1 = s.vm ? 0.86 : 0.8, f = clamp((u - r0) / (r1 - r0), 0, 1), y = lerp(-0.24, 0.13, moS(f));
      if (!I.rise) I.U.uRise.value = u < r1 ? y : 9;
      if (vis && f > 0 && f < 1) duskFront(I, g, y, dt, k, P, 90);
      if (!s.rel && u >= r1) { s.rel = true; I.flash = Math.max(I.flash, 0.9); I.U.uDeploy.value = 1; I.coreT = 0.35; scan(I, 0.32, 0xffd27a); if (vis) duskCrown(I, g, m, k, P, s.vm ? 1 : 1.5); }
    }
    if (u >= 1) moDrawEnd(I);
  }
  // AFTERGLOW: 해넘이·해돋이 앞머리(높이 y)에서 알갱이 — 위로 떠오르며(up > 0) 또는 아래로 흘러내리며(up < 0) 금빛 → 장미·보랏빛
  function duskFront(I, g, y, dt, k, P, rate, up = 1) {
    if (Math.random() > dt * rate) return;
    _p.set((Math.random() - 0.5) * 0.06, y, lerp(I.z0, I.z1, 0.08 + Math.random() * 0.84)); g.localToWorld(_p); const c = Math.random();
    emit(P, _p, (Math.random() - 0.5) * 0.03, up * (0.05 + Math.random() * 0.07), (Math.random() - 0.5) * 0.03, c < 0.5 ? 0xffd27a : c < 0.75 ? 0xff8a3d : c < 0.92 ? 0xe0457b : 0x9a6bff, (0.0035 + Math.random() * 0.003) * k, 0.5 + Math.random() * 0.4, { grow: -0.4, drag: 1.2 });
  }
  // AFTERGLOW: 총구의 해 왕관이 번쩍 — 흰 금빛 섬광 + 총열 둘레로 퍼지는 금빛 고리(긴 살 · 짧은 살 번갈아)
  function duskCrown(I, g, m, k, P, sp0) {
    _q.set(0, m.boreY, m.muzzleZ - 0.02); g.localToWorld(_q); emit(P, _q, 0, 0, 0, 0xfff0c8, 0.05 * k, 0.2, { grow: 1.6 });
    _r.set(0, 0, 1).transformDirection(g.matrixWorld); _u.set(0, 1, 0).transformDirection(g.matrixWorld); _d.crossVectors(_r, _u).normalize();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, ca = Math.cos(a), sa = Math.sin(a), sp = (i % 2 ? 0.35 : 0.6) * sp0; emit(P, _q, (_d.x * ca + _u.x * sa) * sp, (_d.y * ca + _u.y * sa) * sp, (_d.z * ca + _u.z * sa) * sp, i % 3 ? pick(I.d.fx) : 0xffffff, (0.004 + Math.random() * 0.003) * k, 0.3 + Math.random() * 0.2, { drag: 3.5 }); }
  }
  // AFTERGLOW: 해돋이(uRise from → to) — 재장전에서 새 탄창이 맞물릴 때. 앞머리에서 금빛 알갱이
  function riseUpdate(I, dt) {
    const r = I.rise, g = I.g, sc = sceneOf(g); r.t += dt; const f = clamp(r.t / r.dur, 0, 1), y = lerp(r.from, r.to, moS(f));
    I.U.uRise.value = f < 1 ? y : 9;
    if (sc && shown(g) && f < 1) duskFront(I, g, y, dt, isVM(sc) ? 1 : 2.4, pool(sc), 70);
    if (f >= 1) I.rise = null;
  }
  // ----- 대기 -----
  function moMote(I, g, vm, m, k, P, col, kind) {
    if (kind === 'storm') {
      I.moteT = (vm ? 0.07 : 0.14) * (0.4 + Math.random() * 1.6);
      moBodyPt(I, g, m, 0.82, 1, 0.022, _p); _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.3 + Math.random() * 0.5);
      emit(P, _p, _r.x, _r.y, _r.z, Math.random() < 0.3 ? 0xffffff : col, (0.003 + Math.random() * 0.003) * k, 0.08 + Math.random() * 0.08, { drag: 8 });
      if (Math.random() < 0.18) { moBodyPt(I, g, m, 0.75, 1, 0.03, _q); moArc(P, _q, _p, col, k, 5); }
    } else if (kind === 'molten') {
      I.moteT = (vm ? 0.1 : 0.2) * (0.5 + Math.random());
      if (Math.random() < 0.45) { _p.set((Math.random() - 0.5) * 0.008, m.boreY - 0.012, m.muzzleZ - 0.005); g.localToWorld(_p); emit(P, _p, 0, -0.02, 0, Math.random() < 0.5 ? 0xffc04a : col, (0.004 + Math.random() * 0.002) * k, 0.45, { g: -1.6, so: 0.5 }); }   // 총구 끝에서 쇳물 방울
      else { moBodyPt(I, g, m, 0.2, 0.95, 0.025, _p); emit(P, _p, (Math.random() - 0.5) * 0.03, 0.05 + Math.random() * 0.06, (Math.random() - 0.5) * 0.03, col, (0.003 + Math.random() * 0.003) * k, 0.5 + Math.random() * 0.4, { g: 0.15, grow: -0.4 }); }
    } else if (kind === 'dusk') {
      // AFTERGLOW: 총몸에서 따뜻한 잔광 알갱이가 천천히 떠오름(몇 개는 보랏빛으로 더 높이) · 가끔 옆의 해 메달이 반짝
      I.moteT = (vm ? 0.09 : 0.18) * (0.6 + Math.random() * 0.8);
      const core = Math.random() < 0.14 && I.parts && I.parts.find((p) => p.core);
      if (core) { core.outer.getWorldPosition(_p); emit(P, _p, 0, 0.01, 0, 0xfff0c8, (0.006 + Math.random() * 0.003) * k, 0.25, { grow: 0.8 }); return; }
      moBodyPt(I, g, m, 0.35, 0.95, 0.026, _p); const hi = Math.random() < 0.3;
      emit(P, _p, (Math.random() - 0.5) * 0.02, 0.03 + Math.random() * 0.04 + (hi ? 0.03 : 0), (Math.random() - 0.5) * 0.02, hi ? 0x9a6bff : Math.random() < 0.5 ? 0xffb070 : 0xe0457b, (0.003 + Math.random() * 0.0028) * k, 0.8 + Math.random() * 0.5, { grow: -0.45, drag: 0.6 });
    }
  }
  // ----- 재장전 (06_combat.js 의 GunSkin.reload: start · mag(ev = magIn …) · done) -----
  function moReload(I, g, c, phase, ev, vm, k, P, m) {
    const kind = I.d.fx.kind, fx = I.d.fx; let snd = false;
    if (kind === 'storm' && phase === 'mag' && ev !== 'magFree') {
      // 새 탄창이 맞물리는 순간 불꽃 + 탄창 → 총몸으로 전기 줄기 + 흰 스캔
      magPt(I, g, 0.01, _q);
      for (let i = 0; i < 26; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.4, Math.random() - 0.5).normalize().multiplyScalar(0.5 + Math.random() * 1); emit(P, _q, _r.x, _r.y, _r.z, i % 4 ? pick(fx) : 0xffffff, (0.004 + Math.random() * 0.004) * k, 0.12 + Math.random() * 0.14, { drag: 6, g: -1.5 }); }
      emit(P, _q, 0, 0, 0, 0xe6f6ff, 0.04 * k, 0.14, { grow: 1.5 });
      for (let i = 0; i < 3; i++) { moBodyPt(I, g, m, 0.3, 1, 0.03, _p); moArc(P, _q, _p, pick(fx), k, 8); }
      I.flash = Math.max(I.flash, 0.9); I.U.uDeploy.value = 1; I.coreT = 0.35; scan(I, 0.26, 0xbfe6ff); snd = true;
    } else if (kind === 'molten') {
      if (phase === 'start') { hotOverlay(I); I.hot = { t: 0, k: 0, c }; I.coreT = 0.35; ACTIVE.add(I); snd = true; }
      else if (phase === 'mag') { magPt(I, g, 0.02, _q); for (let i = 0; i < 10; i++) { _r.set(Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.2 + Math.random() * 0.3); emit(P, _q, _r.x, _r.y, _r.z, pick(fx), (0.003 + Math.random() * 0.003) * k, 0.3, { drag: 3, g: -0.5 }); } I.coreT = 0.35; ACTIVE.add(I); }
    } else if (kind === 'dusk') {
      // AFTERGLOW: 시작 = 헌 탄창에 노을빛 덧그림 준비(떨어지는 동안 금빛 → 보랏빛으로 식음, moHotUpdate) · 새 탄창이 맞물림 = 탄창 우물에서 해돋이
      //  (금빛 고리가 총 둘레 수평으로 퍼짐 + 위로 솟는 햇살 알갱이 + 아래에서 위로 빛이 다시 차오름 + 금빛 스캔)
      if (phase === 'start') { hotOverlay(I, 0xffb060); I.hot = { t: 0, k: 0, c }; I.coreT = 0.35; ACTIVE.add(I); }
      else if (phase === 'mag' && ev !== 'magFree') {
        const mp = m.magPos || [0, -0.006, 0.12]; _q.set(mp[0], mp[1] - 0.012, mp[2]); g.localToWorld(_q);
        emit(P, _q, 0, 0, 0, 0xfff0c8, 0.045 * k, 0.18, { grow: 1.6 });
        for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; _r.set(Math.cos(a), 0, Math.sin(a)).transformDirection(g.matrixWorld).multiplyScalar((i % 2 ? 0.3 : 0.5) * (vm ? 1 : 1.6)); emit(P, _q, _r.x, _r.y, _r.z, i % 4 ? pick(fx) : 0xffffff, (0.004 + Math.random() * 0.003) * k, 0.32 + Math.random() * 0.15, { drag: 3 }); }
        for (let i = 0; i < 10; i++) { _r.set((Math.random() - 0.5) * 0.3, 1, (Math.random() - 0.5) * 0.3).transformDirection(g.matrixWorld).multiplyScalar(0.3 + Math.random() * 0.4); emit(P, _q, _r.x, _r.y, _r.z, Math.random() < 0.5 ? 0xffd27a : 0xffb070, (0.0035 + Math.random() * 0.003) * k, 0.4 + Math.random() * 0.3, { drag: 2.5 }); }
        I.flash = Math.max(I.flash, 0.8); I.U.uDeploy.value = 1; I.coreT = 0.35; I.rise = { t: 0, dur: 0.5, from: -0.24, to: 0.13 }; I.U.uRise.value = -0.24; scan(I, 0.42, 0xffd27a, true); snd = true;
      }
    }
    if (snd && typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('reload', kind, c && !own(c) ? c.pos : null, own(c));
  }
  // 빨갛게 달아오른 탄창: 탄창 부품 위에 더하기 혼합으로 주황빛을 한 겹 (처음 재장전할 때 한 번만 만들고 다시 씀)
  function hotOverlay(I, col = 0xff4a12) {
    if (I.hotMs) return;
    const mg = I.g.userData.parts && I.g.userData.parts.mag; I.hotMs = [];
    if (!mg) return;
    I.hotMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const ms = []; mg.traverse((o) => { if (o.isMesh) ms.push(o); });
    for (const o of ms) { const h = new THREE.Mesh(o.geometry, I.hotMat); h.scale.setScalar(1.03); h.visible = false; h.userData.noSkin = true; h.renderOrder = 2; o.add(h); I.hotMs.push(h); }
  }
  function moHotUpdate(I, dt) {
    const h = I.hot, g = I.g, rl = h.c && h.c.rl, sc = sceneOf(g); h.t += dt;
    const f = rl && rl.tl ? rl.t / rl.total : 1, dusk = I.d.fx.kind === 'dusk', d0 = dusk && rl && rl.tl ? (rl.tl.drop ? rl.tl.drop[0] - 0.03 : rl.tl.hide[0] - 0.1) : 0;
    const on = !!sc && !!rl && !!rl.tl && f < rl.tl.hide[0] && (!dusk || f > d0);   // AFTERGLOW: 헌 탄창이 떨어지는 동안만
    h.k = on ? Math.min(1, h.k + dt * 7) : Math.max(0, h.k - dt * 5);
    if (I.hotMat) { I.hotMat.opacity = h.k * (dusk ? 0.85 : 0.8 + 0.2 * Math.sin(h.t * 27)); for (const o of I.hotMs) o.visible = h.k > 0.01; }
    if (dusk) {
      // 금빛 → 장미 → 보랏빛으로 식으며 떨어짐 + 아래로 잔광 알갱이
      const q = on ? clamp((f - d0) / Math.max(0.01, rl.tl.hide[0] - d0), 0, 1) : 1; if (I.hotMat) I.hotMat.color.setHex(q < 0.5 ? 0xffb060 : 0xe0457b).lerp(_col.setHex(q < 0.5 ? 0xe0457b : 0x7a4ad0), (q % 0.5) * 2);
      if (on && shown(g) && Math.random() < dt * 60) { const k = isVM(sc) ? 1 : 2.4; magPt(I, g, magBot(I) * 0.5, _p); emit(pool(sc), _p, (Math.random() - 0.5) * 0.04, -0.02, (Math.random() - 0.5) * 0.04, q < 0.5 ? 0xffb070 : Math.random() < 0.5 ? 0xe0457b : 0x9a6bff, (0.004 + Math.random() * 0.003) * k, 0.5, { grow: -0.4, drag: 1 }); }
      if (!on && h.k <= 0 && (!rl || f >= rl.tl.hide[0])) { I.hot = null; if (I.hotMs) for (const o of I.hotMs) o.visible = false; }
      return;
    }
    if (on && shown(g) && rl.tl.out && f > rl.tl.out[0] - 0.06 && Math.random() < dt * 70) {
      // 빠지는 탄창 아래로 쇳물이 떨어지고 김이 오름
      const vm = isVM(sc), k = vm ? 1 : 2.4, P = pool(sc); magPt(I, g, magBot(I) * 0.5, _p);
      if (Math.random() < 0.7) emit(P, _p, (Math.random() - 0.5) * 0.04, -0.05, (Math.random() - 0.5) * 0.04, Math.random() < 0.5 ? 0xffc04a : I.d.fx.c, (0.006 + Math.random() * 0.004) * k, 0.45, { g: -3, so: 0.5 });
      else emit(P, _p, (Math.random() - 0.5) * 0.03, 0.06, (Math.random() - 0.5) * 0.03, 0x9a948e, (0.014 + Math.random() * 0.01) * k, 0.7, { grow: 2, so: 0.6, a: 0.55 });
    }
    if (!on && h.k <= 0) { I.hot = null; if (I.hotMs) for (const o of I.hotMs) o.visible = false; }
  }
  // ----- 살펴보기 -----
  function moInspStart(I, s, kind) {
    s.mo = 1; s.hit = false; s.rip = 0;
    if (kind === 'aurora') { scan(I, s.dur * 0.85, 0x9affd8, true); s.scan = true; }
    else if (kind === 'lake') { scan(I, s.dur * 0.6, 0xbff8ff, true); s.scan = true; }
    else if (kind === 'molten') I.coreT = 0;
    else if (kind === 'sunband') { scan(I, s.dur * 0.8, 0xffc070, true); s.scan = true; }
    else if (kind === 'dusk') { s.sun = duskSun(I.g); s.set = s.dawn = false; s.stars = 0; }
  }
  function moInsp(I, s, g, u, dt, vm, k, P, m, kind) {
    const fx = I.d.fx || I.d.lite, vis = shown(g), env = Math.sin(clamp(u, 0, 1) * Math.PI);
    if (kind === 'storm') {
      // 0~0.5 눕히는 동안 탄창 둘레에 전기가 모임 → 손바닥으로 탁(0.5) → 번쩍 + 총 전체로 전기가 퍼져 지직거림
      if (!s.hit) {
        I.U.uDeploy.value = 0.6 * moS(s.t / MO.slapT);
        if (vis && Math.random() < dt * 30 * (s.t / MO.slapT)) { magPt(I, g, 0, _q); moBodyPt(I, g, m, 0.25, 0.6, 0.03, _p); moArc(P, _q, _p, pick(fx), k, 5); }
        if (s.t >= MO.slapT) {
          s.hit = true; I.flash = Math.max(I.flash, 1); I.U.uFlash.value = 1; scan(I, 0.3, 0xffffff); s.scan = true;
          if (vis) {
            magPt(I, g, 0, _q); emit(P, _q, 0, 0, 0, 0xe6f6ff, 0.06 * k, 0.16, { grow: 1.8 });
            for (let i = 0; i < 30; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.6 + Math.random() * 1.1); emit(P, _q, _r.x, _r.y, _r.z, i % 4 ? pick(fx) : 0xffffff, (0.004 + Math.random() * 0.004) * k, 0.14 + Math.random() * 0.14, { drag: 6 }); }
            for (let i = 0; i < 5; i++) { moBodyPt(I, g, m, i / 5, (i + 1) / 5, 0.035, _p); moArc(P, _q, _p, pick(fx), k, 9); }
            if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('mohit', kind, s.c && !own(s.c) ? s.c.pos : null, own(s.c));
          }
        }
      } else {
        const e2 = clamp(1 - (u - 0.5) / 0.42, 0, 1);
        I.U.uDeploy.value = e2 * (0.7 + 0.5 * Math.sin(s.t * 31)); I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.45 * e2 * (Math.random() < 0.3 ? 1 : 0.25));
        if (vis && Math.random() < dt * 60 * e2) { moBodyPt(I, g, m, 0, 1, 0.03, _p); moBodyPt(I, g, m, 0, 1, 0.03, _q); if (_p.distanceTo(_q) > 0.18 * (vm ? 1 : 1.5)) _q.lerp(_p, 0.6); moArc(P, _p, _q, pick(fx), k, 5); }
      }
    } else if (kind === 'molten') {
      // 돌려 보는 동안 균열에서 불티가 오름 → 총구에 입김(MO.blowT): 총구에서 연기·불티가 뿜어지고 심장이 확 달아오름 → 연기가 가늘게 피어오름
      if (vis && !s.hit && Math.random() < dt * 22) { moBodyPt(I, g, m, 0.1, 0.95, 0.03, _p); emit(P, _p, (Math.random() - 0.5) * 0.03, 0.06 + Math.random() * 0.07, (Math.random() - 0.5) * 0.03, pick(fx), (0.003 + Math.random() * 0.003) * k, 0.5 + Math.random() * 0.3, { g: 0.2, grow: -0.4 }); }
      if (!s.hit && s.t >= MO.blowT) {
        s.hit = true; I.flash = Math.max(I.flash, 0.8); I.U.uDeploy.value = 1; I.coreT = 0.35;
        if (vis) {
          _q.set(0, m.boreY, m.muzzleZ + 0.005); g.localToWorld(_q); _d.set(0, 0.25, 1).transformDirection(g.matrixWorld); if (vm && VM.cam) { VM.cam.getWorldDirection(_u); _d.multiplyScalar(0.5).addScaledVector(_u, 0.8).normalize(); }
          for (let i = 0; i < 16; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.12).addScaledVector(_d, 0.12 + Math.random() * 0.14); emit(P, _q, _r.x, _r.y + 0.03, _r.z, i % 3 ? 0x8f8a84 : 0xbab4ac, (0.022 + Math.random() * 0.016) * k, 1.0 + Math.random() * 0.7, { grow: 3, drag: 1.4, g: 0.05, so: 0.7, a: 0.7 }); }
          for (let i = 0; i < 26; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.4).addScaledVector(_d, 0.3 + Math.random() * 0.5); emit(P, _q, _r.x, _r.y, _r.z, i % 4 ? pick(fx) : 0xfff0c0, (0.004 + Math.random() * 0.004) * k, 0.35 + Math.random() * 0.35, { drag: 2, g: 0.1 }); }
          if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('moblow', kind, s.c && !own(s.c) ? s.c.pos : null, own(s.c));
        }
      }
      if (s.hit) { const w = clamp(1 - (s.t - MO.blowT) / 0.8, 0, 1); I.U.uDeploy.value = Math.max(I.U.uDeploy.value, w); if (vis && u < 0.95 && Math.random() < dt * 14) { _p.set(0, m.boreY + 0.01, m.muzzleZ); g.localToWorld(_p); emit(P, _p, (Math.random() - 0.5) * 0.02, 0.06, (Math.random() - 0.5) * 0.02, 0x9a948e, (0.01 + Math.random() * 0.006) * k, 1.0, { grow: 2.4, so: 0.6, a: 0.5 }); } }
    } else if (kind === 'aurora') {
      // 총 위로 초록·청록·보라 커튼이 일렁임 (세로로 긴 빛 조각이 천천히 내려옴) · 빛이 맥박
      I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.32 * env * (0.5 + 0.5 * Math.sin(s.t * 5)));
      if (vis && Math.random() < dt * 70 * env) {
        const f = Math.random(), z = lerp(I.z0, I.z1, f), wv = Math.sin(f * 9 + s.t * 2.2) * 0.025;
        for (let j = 0; j < 5; j++) { _p.set(wv + (Math.random() - 0.5) * 0.01, m.boreY + 0.06 + j * 0.016 + Math.random() * 0.008, z); g.localToWorld(_p); emit(P, _p, 0, -0.01, 0, j < 2 ? 0x5affc0 : j < 4 ? 0x5ae6ff : 0xb68aff, (0.012 + Math.random() * 0.006) * k * (1 - j * 0.12), 0.8 + Math.random() * 0.4, { grow: -0.2, a: 0.6 - j * 0.07 }); }
      }
    } else if (kind === 'lake') {
      // 물결 고리 세 번이 총열을 따라 앞으로 번지고, 총 아래로 물방울이 똑똑
      const tr = [0.15, 0.4, 0.65];
      if (s.rip < 3 && u >= tr[s.rip]) {
        const z = lerp(I.z0, I.z1, 0.45 + s.rip * 0.2); s.rip++; I.flash = Math.max(I.flash, 0.45); ACTIVE.add(I);
        if (vis) for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; _p.set(Math.cos(a) * 0.025, m.boreY + Math.sin(a) * 0.025, z); g.localToWorld(_p); _r.set(Math.cos(a), Math.sin(a), 0.25).transformDirection(g.matrixWorld).multiplyScalar(vm ? 0.18 : 0.3); emit(P, _p, _r.x, _r.y, _r.z, i % 4 ? pick(fx) : 0xffffff, (0.006 + Math.random() * 0.003) * k, 0.6, { drag: 2.2, grow: -0.3 }); }
      }
      if (vis && Math.random() < dt * 9 * env) { moBodyPt(I, g, m, 0.3, 1, 0.012, _p); _p.y -= 0.03 * (vm ? 1 : 2); emit(P, _p, 0, -0.02, 0, Math.random() < 0.5 ? 0xe6fffb : pick(fx), (0.0035 + Math.random() * 0.002) * k, 0.6, { g: -1.4 }); }
    } else if (kind === 'sunband') {
      // 잔광 행진: 빛나는 지평선 띠(스캔)가 총을 따라 지나감 — 띠 둘레로 금빛 고리 알갱이 · 지나간 자리에서 잔광 알갱이가 피어올라 주황 → 장미 → 보랏빛으로 식음
      I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.22 * env);
      if (vis && I.scan) {
        const z = I.U.uScanZ.value;
        if (Math.random() < dt * 110) { const a = Math.random() * TAU, r = 0.03 + Math.random() * 0.014; _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r * 1.5, z); g.localToWorld(_p); emit(P, _p, 0, 0.005, 0, Math.random() < 0.5 ? 0xffd27a : 0xffb070, (0.0045 + Math.random() * 0.003) * k, 0.2, { grow: -0.3 }); }
        if (Math.random() < dt * 55) { _p.set((Math.random() - 0.5) * 0.05, m.boreY + (Math.random() - 0.3) * 0.05, z - 0.02 - Math.random() * 0.08); g.localToWorld(_p); const c2 = Math.random(); emit(P, _p, (Math.random() - 0.5) * 0.015, 0.04 + Math.random() * 0.05, (Math.random() - 0.5) * 0.015, c2 < 0.4 ? 0xff8a3d : c2 < 0.75 ? 0xe0457b : 0x9a6bff, (0.004 + Math.random() * 0.003) * k, 0.9 + Math.random() * 0.5, { grow: -0.4, drag: 0.8 }); }
      }
    } else if (kind === 'lantern') {
      // 등불 사수: 등불이 숨 쉬듯 밝아짐(옆의 등불 장식 · 몸체 빛) + 총 둘레에서 따뜻한 빛 알갱이가 천천히 떠오름 + 큰 등불 빛 셋이 차례로 떠올라 멀어짐
      const br = env * (0.65 + 0.35 * Math.sin(s.t * 5.2));
      I.U.uDeploy.value = 1.2 * br; I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.28 * br);
      if (vis && Math.random() < dt * 34 * env) { moBodyPt(I, g, m, 0.05, 1, 0.035, _p); emit(P, _p, (Math.random() - 0.5) * 0.02, 0.025 + Math.random() * 0.03, (Math.random() - 0.5) * 0.02, Math.random() < 0.6 ? 0xffb060 : Math.random() < 0.5 ? 0xffe2a0 : 0xe0457b, (0.0035 + Math.random() * 0.003) * k, 1.1 + Math.random() * 0.6, { grow: -0.3, drag: 0.5 }); }
      const LT = [0.18, 0.42, 0.66];
      if (s.rip < 3 && u >= LT[s.rip]) { const f = 0.25 + s.rip * 0.25; s.rip++; if (vis) { moBodyPt(I, g, m, f, f + 0.1, 0.02, _p); emit(P, _p, (Math.random() - 0.5) * 0.02, 0.05, (Math.random() - 0.5) * 0.02, 0xff9a40, 0.022 * k, 1.4, { grow: -0.35, drag: 0.3, a: 0.9 }); emit(P, _p, 0, 0.05, 0, 0xfff0c0, 0.009 * k, 1.4, { grow: -0.35, drag: 0.3 }); } }
    } else if (kind === 'dusk') {
      // AFTERGLOW 살펴보기 (2.3초): 0~0.35 총 위로 해가 떠 있음 → 0.35~1.25 해넘이 — 해가 총 뒤로 가라앉고(총몸이 지평선) 빛이 위에서 아래로 꺼져 감, 앞머리에서 금빛이 흘러내림
      //  → 1.25 마지막 빛(총 위로 금빛이 번쩍 튐) → 1.3~1.65 밤: 둘레에 별이 반짝 → 1.65~2.05 해돋이: 아래에서 위로 다시 빛이 차오름 → 해 왕관 번쩍
      const t = s.t, T1 = 0.35, T2 = 1.25, T3 = 1.65, T4 = 2.05, zc = lerp(I.z0, I.z1, 0.47);
      if (s.sun) {
        const sk = clamp(t / 0.25, 0, 1) * (1 - clamp((t - T2) / 0.08, 0, 1)), sd = moS((t - T1) / (T2 - T1)), sun = s.sun, base = m.boreY;
        sun.position.set(0, base + lerp(0.095, -0.035, sd), zc); sun.scale.setScalar(0.13 * (0.7 + 0.3 * sk)); sun.material.opacity = sk; sun.visible = sk > 0.01;
        sun.material.color.setRGB(1, lerp(0.95, 0.55, sd), lerp(0.85, 0.55, sd));
        I.U.uDeploy.value = Math.max(I.U.uDeploy.value, 0.9 * sk * (1 - sd));
      }
      if (t < T1) I.U.uRise.value = 9;
      else if (t < T2) { const y = lerp(0.13, -0.24, moS((t - T1) / (T2 - T1))); I.U.uRise.value = y; if (vis) duskFront(I, g, y, dt, k, P, 70, -0.6); }
      else if (t < T3) I.U.uRise.value = -0.24;
      else if (t < T4) { const y = lerp(-0.24, 0.13, moS((t - T3) / (T4 - T3))); I.U.uRise.value = y; if (vis) duskFront(I, g, y, dt, k, P, 90); }
      else I.U.uRise.value = 9;
      if (!s.set && t >= T2) {
        s.set = true; I.flash = Math.max(I.flash, 0.6); ACTIVE.add(I);
        if (vis) { _q.set(0, m.boreY + 0.06, zc); g.localToWorld(_q); emit(P, _q, 0, 0, 0, 0xfff0c8, 0.04 * k, 0.16, { grow: 1.4 }); for (let i = 0; i < 18; i++) { _r.set((Math.random() - 0.5) * 1.4, 0.6 + Math.random() * 0.6, (Math.random() - 0.5) * 1.4).transformDirection(g.matrixWorld).multiplyScalar(0.12 + Math.random() * 0.2); emit(P, _q, _r.x, _r.y, _r.z, Math.random() < 0.6 ? 0xffd27a : 0xe0457b, (0.0035 + Math.random() * 0.003) * k, 0.5 + Math.random() * 0.3, { drag: 2 }); } }
        if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('moset', kind, s.c && !own(s.c) ? s.c.pos : null, own(s.c));
      }
      if (vis && t > T2 && t < T4 + 0.1 && Math.random() < dt * 22) { _p.set((Math.random() - 0.5) * 0.16, m.boreY + 0.02 + Math.random() * 0.1, lerp(I.z0, I.z1, Math.random())); g.localToWorld(_p); emit(P, _p, 0, 0, 0, Math.random() < 0.7 ? 0xffffff : 0xcab8ff, (0.0025 + Math.random() * 0.0025) * k, 0.35 + Math.random() * 0.35, { grow: -0.6 }); }   // 별
      if (!s.dawn && t >= T4) { s.dawn = true; I.flash = Math.max(I.flash, 0.9); I.U.uDeploy.value = 1; I.coreT = 0.35; ACTIVE.add(I); if (vis) duskCrown(I, g, m, k, P, vm ? 1 : 1.5); if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('mosun', kind, s.c && !own(s.c) ? s.c.pos : null, own(s.c)); }
    }
  }
  // AFTERGLOW 살펴보기의 해: 총(그룹)에 붙인 빛 원반(늘 카메라를 봄) — 깊이 검사를 하므로 총몸 뒤로 가라앉으면 가려짐(총이 지평선)
  let SUN_TEX = null;
  function duskSun(g) {
    if (!SUN_TEX) { const c = cv(128), x = c.getContext('2d'); let r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,180,100,0.5)'); r.addColorStop(0.5, 'rgba(255,120,70,0.16)'); r.addColorStop(1, 'rgba(255,90,60,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128);
      x.save(); x.translate(64, 64); x.fillStyle = 'rgba(255,214,140,0.18)'; for (let i = 0; i < 14; i++) { x.rotate(TAU / 14); x.beginPath(); x.moveTo(-3, 0); x.lineTo(0, -62); x.lineTo(3, 0); x.closePath(); x.fill(); } x.restore();
      r = x.createRadialGradient(60, 58, 2, 64, 64, 27); r.addColorStop(0, '#fffbe8'); r.addColorStop(0.55, '#ffe0a0'); r.addColorStop(0.92, '#ffb060'); r.addColorStop(1, 'rgba(255,150,80,0)'); x.fillStyle = r; x.beginPath(); x.arc(64, 64, 27, 0, TAU); x.fill();
      SUN_TEX = new THREE.CanvasTexture(c); }
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: SUN_TEX, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    sp.userData.noSkin = true; sp.renderOrder = 3; sp.visible = false; g.add(sp); return sp;
  }
  // ----- 1인칭 자세 (09_player.js 가 살펴보기 기울이기 다음에 부름) -----
  //  tilt: 총과 손이 같이 달린 묶음 · A: 손 자리(총 기준) · insU/insE: 살펴보기 진행·세기 (09_player.js 의 기본 살펴보기 자세는 빼고 전용 자세로)
  // v28.7 UPGRADE 초월·피날레 장전: 손·탄창·기울기를 고침 (weaponAnim 바로 뒤 · 1인칭 09_player.js · 3인칭 04_motion.js)
  //  v30.9: 고급 총 스킨(패스 한정 · 울트라레어 · 테스터 · 엡실론 · EXCLUSIVE · UPGRADE)은 등급마다 다른 손놀림을 그 위에 (05_models_gskinrl.js RlFx.mo · c = 장전 중인 캐릭터)
  function rlMo(g, A, c) { const I = g && g.userData.skin; if (!I) return; if (I.upgX && I.upgX.lv >= 6 && typeof GunUpg !== 'undefined') GunUpg.rlMo(I, A, g.userData.meta); if (c && typeof RlFx !== 'undefined') RlFx.mo(I, g, A, c); }
  function vmMo(g, tilt, A, insU, insE) {
    tilt.position.set(0, 0, 0);
    const I = g.userData.skin; if (!I || !(I.d.mo || I.d.upg)) return;
    if (I.d.upg) { if (typeof GunUpg !== 'undefined') GunUpg.vm(I, g, tilt, A, insU, insE); return; }   // UPGRADE: 총마다 다른 살펴보기 자세 (OVERDRIVE 부터)
    const kind = I.d.fx.kind, m = g.userData.meta, s = I.mod;
    if (s && s.vm) {
      const u = clamp(s.t / s.dur, 0, 1);
      if (kind === 'storm') { const e = 1 - Math.pow(1 - u, 3); tilt.position.y -= 0.06 * (1 - e); tilt.rotation.z += 0.9 * (1 - e) * (1 - e); tilt.rotation.x -= 0.2 * Math.sin(u * Math.PI); }   // 아래에서 굴러 올라옴
      else if (kind === 'dusk') { const e = 1 - Math.pow(1 - u, 2.4); tilt.position.y -= 0.07 * (1 - e); tilt.rotation.x += 0.3 * (1 - e) * (1 - e); tilt.rotation.z -= 0.22 * (1 - e); }   // AFTERGLOW: 떠오르는 해처럼 아래에서 천천히 올라옴
      else if (kind === 'molten') {
        // 왼손으로 슬라이드를 잡아 뒤로 당겼다(0.28~0.44) 놓음(0.52) · 그동안 총을 살짝 비틀어 옆면을 보임
        const sk = u < 0.28 ? 0 : u < 0.44 ? moS((u - 0.28) / 0.16) : u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) / 0.03), P = g.userData.parts;
        if (P && P.slide && m.slideTravel) { const ex = sk - (A.slide || 0); if (ex > 0) P.slide.position.z -= m.slideTravel * ex; }
        const tw = Math.sin(clamp((u - 0.12) / 0.6, 0, 1) * Math.PI); tilt.rotation.z -= 0.35 * tw; tilt.rotation.y += 0.25 * tw;
        if (m.chargeHand && u > 0.16 && u < 0.66 && typeof track === 'function') track(MO_RACK, u, m, A.left, A.li);
      }
    }
    if (kind === 'molten' && I.hot && I.hot.c && I.hot.c.rl && I.hot.c.rl.tl) { const rl = I.hot.c.rl, f = rl.t / rl.total, lk = moS((f - 0.03) / 0.08) * (1 - moS((f - rl.tl.hide[0]) / 0.08)); tilt.position.y += 0.11 * lk; tilt.position.x += 0.05 * lk; tilt.position.z += 0.04 * lk; tilt.rotation.x -= 0.3 * lk; }
    if (insE <= 0) return;
    // 기본 살펴보기 기울이기를 되돌림 (09_player.js 와 같은 식)
    const insB = moS((insU - 0.42) / 0.18);
    tilt.rotation.x -= lerp(0.32, -0.1, insB) * insE; tilt.rotation.y -= lerp(0.3, -0.55, insB) * insE; tilt.rotation.z -= lerp(-0.42, 0.55, insB) * insE;
    const t = insU * 2.4;
    if (kind === 'storm') {
      // 옆으로 눕혀 탄창을 왼손 쪽으로 → 손바닥으로 탄창 바닥을 탁(MO.slapT) → 총이 튕겨 흔들리고 다시 바로
      tilt.rotation.z += 1.0 * insE; tilt.rotation.x += 0.15 * insE; tilt.rotation.y += 0.75 * insE; tilt.position.x += 0.12 * insE; tilt.position.y += 0.02 * insE; tilt.position.z += 0.32 * insE;
      const d = t - MO.slapT;
      if (d > 0 && d < 0.5) { const j = Math.exp(-d * 9) * Math.sin(d * 42); tilt.position.x -= 0.014 * j; tilt.rotation.z -= 0.12 * j; tilt.rotation.y += 0.05 * j; }
      const mp = m.magPos || [0, -0.05, 0], by = mp[1] + magBot(I) - 0.02;
      const reach = moS((t - 0.55) / 0.3) * (1 - moS((t - 1.75) / 0.3)), wind = moS((t - 0.85) / 0.22) * (1 - moS((t - MO.slapT + 0.06) / 0.06));
      const hold = d > 0 ? Math.max(0, 1 - d / 0.12) : 0, gap = 0.035 + 0.06 * wind - 0.03 * hold;
      if (reach > 0) A.left.lerp(_d.set(mp[0] + 0.005, by - gap, mp[2]), reach * insE);
    } else if (kind === 'molten') {
      // 총을 돌려 양 옆면을 본 뒤(0.2~1.1초) 총구를 얼굴 쪽으로 들어 올려 후 — 불기(MO.blowT)
      const turn = Math.sin(clamp((t - 0.15) / 1.0, 0, 1) * Math.PI), up = moS((t - 1.0) / 0.35) * (1 - moS((t - 1.85) / 0.35));
      tilt.rotation.y += (0.85 * turn) * insE; tilt.rotation.z += 0.4 * Math.sin(clamp((t - 0.15) / 1.0, 0, 1) * TAU) * insE;
      tilt.rotation.x += -1.25 * up * insE; tilt.rotation.z -= 0.25 * up * insE; tilt.position.x += 0.1 * up * insE; tilt.position.y += 0.02 * up * insE; tilt.position.z += 0.02 * up * insE;
      const b = t - MO.blowT; if (b > 0 && b < 0.4) tilt.position.z += 0.006 * Math.sin(b / 0.4 * Math.PI);
    } else if (kind === 'dusk') {
      // AFTERGLOW: 총을 눈높이로 들어 옆면을 보이고 그대로 멈춤(해가 총 뒤로 짐) → 해가 뜰 때 살짝 들썩 → 내림
      tilt.rotation.y += DUSK_POSE.ry * insE; tilt.rotation.x += DUSK_POSE.rx * insE; tilt.rotation.z += DUSK_POSE.rz * insE; tilt.position.x += DUSK_POSE.px * insE; tilt.position.y += DUSK_POSE.py * insE; tilt.position.z += DUSK_POSE.pz * insE;
      const b = t - 1.65; if (b > 0 && b < 0.6) { const j = Math.sin(b / 0.6 * Math.PI); tilt.position.y += 0.012 * j; tilt.rotation.x -= 0.05 * j; }
    }
  }
  // ---------- 테스터: 재장전 · 살펴보기 ----------
  //  재장전(06_combat.js 가 부름): ZERO = 시작할 때 시안 스캔 띠 · CHAOS = 탄창 갈 때 코어 둘레 붉은 입자 · FRONTIER = 끝나면 금빛 한 번
  //  살펴보기(09_player.js · 진열장): ZERO = 옆에 SYSTEM ONLINE 홀로그램 · CHAOS = 코어가 강하게 빛나며 맥박 · FRONTIER = 별빛 띠가 총몸을 따라 천천히 지나감
  function gunsOf(c) {
    const out = [];
    if (c && c.isPlayer && typeof VM !== 'undefined' && VM.active && VM.gun) out.push(VM.gun);
    if (c && c.rig && c.rig.gunObj) out.push(c.rig.gunObj);
    return out.filter((g) => g.userData.skin && (g.userData.skin.d.tester || g.userData.skin.d.eps || g.userData.skin.d.xm || g.userData.skin.d.mo || g.userData.skin.d.upg));
  }
  function scan(I, dur, col, slow) { I.scan = { t: 0, dur, slow }; I.U.uScanCol.value.setHex(col); I.U.uScanOn.value = 1; I.U.uScanZ.value = I.z0 - 0.05; I.g.updateWorldMatrix(true, false); I.U.uGunInv.value.copy(I.g.matrixWorld).invert(); ACTIVE.add(I); }
  function reload(c, phase, ev) {
    for (const g of gunsOf(c)) {
      const I = g.userData.skin, kind = I.d.fx.kind, sc = sceneOf(g); if (!sc || !shown(g)) continue;
      const vm = isVM(sc), k = vm ? 1 : 2.4, P = pool(sc), m = g.userData.meta;
      if (I.d.mo) { moReload(I, g, c, phase, ev, vm, k, P, m); continue; }
      if (I.d.upg) { if (typeof GunUpg !== 'undefined') GunUpg.reload(I, g, c, phase, ev, vm, k, P, m); continue; }
      const X = extOf(I); if (X) { if (X.reload) X.reload(I, g, c, phase, { vm, k, P, m, act: () => ACTIVE.add(I) }); continue; }
      if (kind === 'zero' && phase === 'start') scan(I, 0.5, 0x3ff5ff);
      else if (kind === 'chaos' && phase === 'mag') {
        const core = I.parts && I.parts.find((p) => p.core); if (core) core.outer.getWorldPosition(_q); else { _q.set(0, m.boreY, lerp(I.z0, I.z1, 0.4)); g.localToWorld(_q); }
        for (let i = 0; i < 18; i++) { _r.set(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(0.25 + Math.random() * 0.5); emit(P, _q, _r.x, _r.y, _r.z, pick(I.d.fx), (0.005 + Math.random() * 0.006) * k, 0.25 + Math.random() * 0.25, { drag: 3, sq: Math.random() < 0.3 }); }
        I.U.uDeploy.value = 0.8; I.coreT = 0.35; ACTIVE.add(I);
      } else if (kind === 'frontier' && phase === 'done') {
        I.flash = 0.9; ACTIVE.add(I); _q.set(0, m.boreY + 0.01, lerp(I.z0, I.z1, 0.5)); g.localToWorld(_q);
        emit(P, _q, 0, 0, 0, 0xfff0c0, 0.05 * k, 0.3, { grow: 1.4 });
        for (let i = 0; i < 8; i++) { _r.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).normalize().multiplyScalar(0.15 + Math.random() * 0.2); emit(P, _q, _r.x, _r.y, _r.z, pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.5, { drag: 2 }); }
      }
      if (typeof Audio !== 'undefined' && Audio.skinFx && ((kind === 'zero' && phase === 'start') || (kind === 'chaos' && phase === 'mag') || (kind === 'frontier' && phase === 'done'))) Audio.skinFx('reload', kind, c && !own(c) ? c.pos : null, own(c));
    }
  }
  // delay: 진열장처럼 꺼내기 연출이 끝난 뒤에 시작 · loop: 진열장에서 몇 초마다 다시
  function inspect(g, c, delay = 0, loop = 0) {
    const I = g && g.userData.skin; if (!I || !(I.d.tester || I.d.eps || I.d.xm || I.d.mo || I.d.insp || I.d.upg)) return false;   // v26: mo(울트라레어 전용 모션) · insp(슈퍼레어 살펴보기 효과)도
    inspectStop(g); I.insp = { t: -delay, dur: 2.3, c, on: false, loop }; ACTIVE.add(I); return true;
  }
  function inspectStop(g) {
    const I = g && g.userData.skin; if (!I || !I.insp) return;
    if (I.insp.panel) { I.g.remove(I.insp.panel); I.insp.panel.material.dispose(); }
    if (I.insp.scan && I.scan) { I.scan = null; I.U.uScanOn.value = 0; }
    if (I.insp.crest) { I.g.remove(I.insp.crest); I.insp.crest.material.dispose(); }
    if (I.insp.warp) epsWarp(0);
    if (I.insp.sigil) { I.g.remove(I.insp.sigil); for (const ch of I.insp.sigil.children) ch.material.dispose(); }
    if (I.insp.plate) { I.g.remove(I.insp.plate); I.insp.plate.material.dispose(); }
    if (I.insp.kit && I.parts) for (const p of I.parts) if (!p.spin) p.inner.position.set(0, 0, 0);
    if (I.insp.xm && typeof GunDeco !== 'undefined') GunDeco.xmasDispose(I.insp.xm);
    if (I.insp.ext) I.insp.ext.stop(I, I.insp);
    if (I.insp.mo && I.scan) { I.scan = null; I.U.uScanOn.value = 0; }
    if (I.insp.sun) { I.g.remove(I.insp.sun); I.insp.sun.material.dispose(); }
    if (I.insp.mo && I.U.uRise && !I.rise && !I.mod) I.U.uRise.value = 9;
    if (I.insp.upg && typeof GunUpg !== 'undefined') GunUpg.inspStop(I);
    I.spinBoost = 1; I.wingHold = 0;
    I.U.uDeploy.value = 0; I.U.uFlash.value = Math.max(0, I.flash || 0); I.insp = null;
  }
  function inspUpdate(I, dt) {
    const s = I.insp, g = I.g; s.t += dt; if (s.t < 0) return;
    const sc = sceneOf(g); if (!sc) { inspectStop(g); return; }
    const kind = I.d.insp || I.d.fx.kind, u = s.t / s.dur, vm = isVM(sc), k = vm ? 1 : 2.4, P = pool(sc), m = g.userData.meta;
    if (!s.on) {
      s.on = true;
      if (kind === 'zero') s.panel = GunDeco.panel(g);
      if (I.d.upg) { if (typeof GunUpg !== 'undefined') GunUpg.inspStart(I, s, g, vm); } else if (I.d.xm) xmInspStart(I, s, g, vm); else if (I.d.eps) epsInspStart(I, s, g, vm); else if (I.d.mo || I.d.insp) moInspStart(I, s, kind);
      if (kind === 'frontier') { scan(I, s.dur * 0.85, 0xfff0c0, true); s.scan = true; }
      if (typeof Audio !== 'undefined' && Audio.skinFx && shown(g)) Audio.skinFx('inspect', kind, s.c && !own(s.c) ? s.c.pos : null, own(s.c), false, upLv(I));
    }
    if (kind === 'zero' && s.panel) {
      const inK = clamp(u / 0.12, 0, 1), outK = clamp((1 - u) / 0.12, 0, 1), fl = Math.random() < 0.06 ? 0.4 : 1;
      s.panel.scale.set(0.16 * (0.2 + 0.8 * inK), 0.08 * inK * outK + 0.0005, 1); s.panel.material.opacity = Math.min(inK, outK) * fl;
      I.U.uFlash.value = Math.max(I.U.uFlash.value, 0.25 * Math.sin(Math.min(1, u * 2) * Math.PI));
    } else if (kind === 'chaos') {
      const pulse = 0.5 + 0.5 * Math.sin(s.t * 18), env = Math.sin(Math.min(1, u) * Math.PI);
      I.U.uDeploy.value = env * (0.6 + 0.6 * pulse);
      if (Math.random() < dt * 40 * env) { const core = I.parts && I.parts.find((p) => p.core); if (core) core.outer.getWorldPosition(_q); else { _q.set(0, m.boreY, lerp(I.z0, I.z1, 0.4)); g.localToWorld(_q); } _r.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(0.2 + Math.random() * 0.35); emit(P, _q, _r.x, _r.y, _r.z, pick(I.d.fx), (0.004 + Math.random() * 0.005) * k, 0.3, { drag: 2 }); }
    } else if (I.d.upg) { if (typeof GunUpg !== 'undefined') GunUpg.insp(I, s, g, u, dt, vm, k, P, m); }
    else if (I.d.mo || I.d.insp) { moInsp(I, s, g, u, dt, vm, k, P, m, kind); }
    else if (I.d.xm) { xmInsp(I, s, g, u, dt, vm, k, P, m); }
    else if (I.d.eps) { epsInsp(I, s, g, u, dt, vm, k, P, m); }
    else if (kind === 'frontier' && I.scan) {
      if (Math.random() < dt * 30) { const a = Math.random() * TAU, r = 0.02 + Math.random() * 0.03; _q.set(Math.cos(a) * r, m.boreY - 0.01 + Math.sin(a) * r, I.U.uScanZ.value); g.localToWorld(_q); emit(P, _q, 0, 0.02, 0, pick(I.d.fx), (0.004 + Math.random() * 0.004) * k, 0.6, { grow: -0.4 }); }
    }
    if (u >= 1) { const loop = s.loop, c = s.c; inspectStop(g); if (loop) inspect(g, c, loop, loop); }
  }
  // 손에서 떠난 총: 장면에 그대로 두고(지금 자리·자세) 총구부터 사라지게 한 뒤 지운다. 효과가 없는 총이면 false
  function holster(g, dur = 0.32, c = null) {
    const I = g && g.userData.skin; if (!I || !I.d.fx) return false;
    const sc = sceneOf(g); if (!sc || !shown(g)) return false;
    if (I.spin) { I.spin = null; I.spinHide = false; }   // 테스터 꺼내기 동작 중에 넣으면 그 자세 그대로 사라짐
    if (I.mod) moDrawEnd(I);
    if (I.upgX && typeof GunUpg !== 'undefined') GunUpg.holster(I);
    sc.attach(g); g.updateMatrixWorld(true); I.U.uGunInv.value.copy(g.matrixWorld).invert();
    if (I.dep) { I.dep = null; I.U.uDeploy.value = 0; setParts(I, 1); }   // 부속품은 빛 띠가 지나가며 몸체와 같이 사라짐
    // 1인칭: 화면 아래로 가라앉으며 사라짐 (총구가 멀어 앞에서부터 사라지는 게 잘 안 보이므로)
    I.sweep = { t: 0, dur, out: true, c, sink: isVM(sc) ? 0.32 : 0 }; I.U.uSweepOn.value = 1; I.U.uSweepZ.value = I.zt + 0.05; ACTIVE.add(I);
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('holster', I.d.fx.kind, c && !own(c) ? c.pos : null, own(c), false, upLv(I));
    return true;
  }
  function sweepParticles(I, z, dt) {
    const g = I.g, sc = sceneOf(g); if (!sc || !shown(g)) return;
    const vm = isVM(sc), k = vm ? 1 : 2.4, fx = I.d.fx, m = g.userData.meta, P = pool(sc), n = Math.max(1, Math.round(dt * 90));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = 0.025 + Math.random() * 0.035;
      _p.set(Math.cos(a) * r, m.boreY + Math.sin(a) * r * 1.4 - 0.02, z); g.localToWorld(_p);
      _q.set(Math.cos(a) * (r + 0.05), m.boreY + Math.sin(a) * (r + 0.05) * 1.4 - 0.02, z); g.localToWorld(_q); _q.sub(_p).normalize().multiplyScalar(0.25 + Math.random() * 0.45);
      emit(P, _p, _q.x, _q.y + 0.15, _q.z, pick(fx), (0.011 + Math.random() * 0.011) * k, 0.25 + Math.random() * 0.25, { drag: 2, sq: fx.kind === 'glitch' });
    }
  }
  // 1인칭 정조준: 조준선·눈앞을 가리는 부속품(GunParts 의 sight)은 몸체 안으로 접어 넣고, 조준을 풀면 다시 편다
  function adsFold(dt) {
    const vg = typeof VM !== 'undefined' && VM.gun, pad = vg && vg.userData.pad, I = vg && vg.userData.skin;
    if (pad) { const k = clamp((typeof Cam !== 'undefined' ? Cam.ads : 0) * 1.6, 0, 1); pad.position.y = -0.03 * k; pad.visible = k < 0.9; }   // v45.3 조준선까지 올라오는 칙패드(AWM · AMR)는 정조준 때 내려감
    if (!I || (!I.parts && !I.deco)) return;
    const want = typeof Cam !== 'undefined' ? Cam.ads : 0;
    I.adsK = I.adsK === undefined ? want : I.adsK + (want - I.adsK) * Math.min(1, dt * 16);
    const f = clamp(I.adsK * 1.6, 0, 1), k = f * f * (3 - 2 * f);   // 조준이 반쯤 들어오면 이미 다 접힘
    if (I.deco) for (const e of I.deco) if (e.kind === 'holo') e.mesh.material.opacity = 0.85 * (1 - k);   // 조준 장치 둘레 홀로그램은 정조준 때 사라짐
    if (!I.parts) return;
    if (k <= 0.001 && !I.folded) return;
    I.folded = k > 0.001;
    for (const p of I.parts) {
      if (!p.sight) continue;
      const base = I.dep ? p.inner.scale.x : 1;
      p.inner.scale.setScalar(Math.max(0.001, base * (1 - k)));
      if (!I.dep) p.inner.position.y = p.ring ? 0 : -0.014 * k;
    }
  }
  function update(dt) {
    CLOCK += dt; TIME.value = CLOCK % 600; FRM++; if (typeof UpgCrate !== 'undefined') UpgCrate.tick(dt); if (typeof GunDeco_T !== 'undefined') GunDeco_T.value = TIME.value;
    for (const I of ACTIVE) {
      if (I.flash > 0) { I.flash = Math.max(0, I.flash - dt * 7); I.U.uFlash.value = I.flash; }
      const s = I.sweep;
      if (s) {
        s.t += dt; const u = clamp(s.t / s.dur, 0, 1), e = u * u * (3 - 2 * u);
        const z = s.out ? lerp(I.zt + 0.05, I.z0 - 0.05, e) : lerp(I.z0 - 0.05, I.zt + 0.05, e);
        I.U.uSweepZ.value = z;
        if (s.sink) { I.g.position.y -= s.sink * dt / s.dur; I.g.rotation.x += 0.5 * dt / s.dur; }
        if (u < 1) sweepParticles(I, z, dt);
        else { I.U.uSweepOn.value = 0; I.sweep = null; if (s.out && I.g.parent) I.g.parent.remove(I.g); }
      }
      if (I.dep) updateDeploy(I, dt);
      if (I.spin) spinUpdate(I, dt);
      if (I.deco) for (const e of I.deco) e.mesh.visible = !I.sweep || e.zg < I.U.uSweepZ.value;   // 각인·엠블럼은 빛 띠가 지나간 만큼만
      if (I.scan) { const sc2 = I.scan; sc2.t += dt; const u2 = clamp(sc2.t / sc2.dur, 0, 1), e2 = sc2.slow ? u2 : u2 * u2 * (3 - 2 * u2); I.U.uScanZ.value = lerp(I.z0 - 0.04, I.zt + 0.04, e2); if (u2 >= 1) { I.scan = null; I.U.uScanOn.value = 0; } }
      if (I.coreT > 0) { I.coreT -= dt; if (!I.insp) I.U.uDeploy.value = Math.max(0, I.coreT / 0.35) * 0.8; }
      if (I.insp) inspUpdate(I, dt);
      if (I.mod) moDrawUpdate(I, dt);
      if (I.hot) moHotUpdate(I, dt);
      if (I.rise) riseUpdate(I, dt);
      if (!I.sweep && !I.dep && !I.spin && !I.scan && !I.insp && !I.mod && !I.hot && !I.rise && !(I.coreT > 0) && I.flash <= 0) ACTIVE.delete(I);
    }
    idleUpdate(dt);
    adsFold(dt);
    if (typeof RlFx !== 'undefined') RlFx.update(dt);   // v30.9 고급 스킨 장전: 지난 프레임에 쓰고 이번엔 안 쓴 총의 띄움·홀로그램 되돌리기 · 로비 미리보기
    SkinFx.update(dt);   // 맞힘·처치 효과 (입자를 내보낸 뒤 같은 프레임에 갱신)
    updateParticles(dt);
  }
  // ---------- 따로 만든 모델에 스킨 재질만 (v21: 날아가는 판처파우스트 로켓 — 부속품·각인·효과 없이 무늬·탄두 색·빛만) ----------
  //  지운 뒤에는 o.userData.gsMats 의 재질을 버린다 (06_combat.js)
  function dress(o, id) {
    const d = GSKINS[id]; if (!d || !o) return o;
    const U = Object.assign({ uTime: TIME, uFlash: { value: 0 }, uSweepOn: { value: 0 }, uSweepZ: { value: 0 }, uScanOn: { value: 0 }, uScanZ: { value: 0 }, uScanCol: { value: new THREE.Color(0) }, uGunInv: { value: new THREE.Matrix4() }, uFxCol: { value: new THREE.Color(d.fx ? d.fx.c : rarOf(d.rar).hex) }, uDeploy: { value: 0 }, uRise: { value: 9 } }, staticU(id)), mats = {};
    o.traverse((m) => { if (!m.isMesh || !m.material || !m.material.userData) return; const k = m.material.userData.clsKey; if (k === 'cls:metal' || k === 'cls:matte' || k === 'cls:diel') m.material = mats[k] || (mats[k] = makeMat(m.material, U, d)); });
    o.userData.gsMats = Object.values(mats);
    return o;
  }
  // ---------- 이름 ----------
  const short = (gun) => (ITEMS[gun] ? ITEMS[gun].name.replace(/(\s[가-힣]+)+$/, '') : gun);
  const name = (id) => { const d = GSKINS[id]; return d ? `${short(d.gun)} · ${d.name}` : ''; };
  const tracerCol = (g) => { const I = g && g.userData.skin; return I && I.d.fx ? I.d.fx.tr : 0; };
  return { apply, dress, shot, draw, holster, update, reload, inspect, inspectStop, vmMo, rlMo, name, short, tracerCol, texOf, PRISM, fx: { pool, emit }, PAT2, GLOW, EXT, SHOT, shotAt, scan, sceneOf, shown, isVM, get time() { return TIME.value; }, _active: ACTIVE, _pools: POOLS, _idle: IDLE, _st: STATIC, _tx: TEX };
})();
