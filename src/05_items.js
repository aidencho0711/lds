// ============================================================
// 05_items.js — 아이템 정의, 인벤토리(무게/가방 용량), 월드 아이템, 무기 모델
// ============================================================
const ITEMS = {
  // ----- 무기 -----
  // modes: 사격 모드 순서(첫 번째가 기본). rKind: 장전 방식(없으면 탄창식) · rStyle: 탄창 장전 동작(ar/ak 로킹/bullpup)
  // supply: 보급상자 전용 · moveMul/adsMul: 이동 속도·정조준 시간 배율(경기관총)
  m416: { type: 'weapon', name: 'M416 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a556', dmg: 31, rpm: 700, modes: ['auto', 'single'], mag: 30, reload: 2.1, reloadEmpty: 2.7, rStyle: 'ar', spread: 0.95, recoil: 1.0, range: 290, zoom: 1.2, tier: 2, color: 0x2e3134 },
  aug: { type: 'weapon', name: 'AUG 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a556', dmg: 32, rpm: 720, modes: ['auto', 'single'], mag: 30, reload: 2.6, reloadEmpty: 3.2, rStyle: 'bullpup', spread: 0.8, recoil: 0.85, range: 300, zoom: 1.2, tier: 3, color: 0x4a5236 },
  akm: { type: 'weapon', name: 'AKM 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a762', dmg: 39, rpm: 600, modes: ['auto', 'single'], mag: 30, reload: 2.4, reloadEmpty: 3.0, rStyle: 'ak', spread: 1.3, recoil: 1.8, range: 260, zoom: 1.2, tier: 2, color: 0x6a4a2a },
  asm: { type: 'weapon', name: 'ASM Abakan 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a556', dmg: 34, rpm: 620, burstRpm: 1100, burstN: 3, burstGap: 0.26, modes: ['burst', 'single'], mag: 30, reload: 2.5, reloadEmpty: 3.1, rStyle: 'ak', spread: 0.85, recoil: 1.3, range: 280, zoom: 1.2, tier: 3, color: 0x23262a },
  vk9: { type: 'weapon', name: 'VK9 기관단총', cls: 'SMG', slot: 'primary', ammo: 'a9', dmg: 21, rpm: 800, modes: ['auto', 'single'], mag: 30, reload: 1.9, reloadEmpty: 2.4, rStyle: 'ar', spread: 1.5, recoil: 0.55, range: 110, zoom: 1.15, tier: 1, color: 0x2a2c2e },
  mini14: { type: 'weapon', name: 'Mini14 지정사수소총', cls: 'DMR', slot: 'primary', ammo: 'a556', dmg: 44, rpm: 300, modes: ['single'], mag: 20, reload: 2.4, reloadEmpty: 3.0, rStyle: 'ak', spread: 0.25, recoil: 1.5, range: 450, zoom: 1.25, tier: 2, color: 0x6b4a2c },
  slr: { type: 'weapon', name: 'SLR 지정사수소총', cls: 'DMR', slot: 'primary', ammo: 'a762', dmg: 56, rpm: 230, modes: ['single'], mag: 10, reload: 2.6, reloadEmpty: 3.3, rStyle: 'ak', spread: 0.22, recoil: 2.6, range: 500, zoom: 1.25, tier: 4, supply: true, color: 0x26282b },
  m24: { type: 'weapon', name: 'M24 저격소총', cls: 'SR', slot: 'primary', ammo: 'a762', dmg: 88, rpm: 46, modes: ['single'], mag: 5, rKind: 'bolt', rOpen: 0.5, rShell: 0.6, rClose: 0.5, cycle: 'bolt', spread: 0.05, recoil: 3.6, range: 700, zoom: 1.25, tier: 3, color: 0x4b5338 },
  awm: { type: 'weapon', name: 'AWM 저격소총', cls: 'SR', slot: 'primary', ammo: 'a300', dmg: 120, rpm: 40, modes: ['single'], mag: 5, rKind: 'boltmag', reload: 3.2, reloadEmpty: 4.1, cycle: 'bolt', cycleT: 1.2, spread: 0.03, recoil: 4.6, range: 900, zoom: 1.25, tier: 4, supply: true, color: 0x3f4a2e },
  s686: { type: 'weapon', name: 'S686 산탄총', cls: 'SG', slot: 'primary', ammo: 'a12', dmg: 16, pellets: 9, rpm: 400, modes: ['single'], mag: 2, rKind: 'break', rOpen: 0.42, rShell: 0.5, rClose: 0.38, spread: 2.3, recoil: 2.8, range: 45, zoom: 1.1, tier: 1, color: 0x6e4426 },
  s12k: { type: 'weapon', name: 'S12K 산탄총', cls: 'SG', slot: 'primary', ammo: 'a12', dmg: 13, pellets: 9, rpm: 230, modes: ['single'], mag: 5, reload: 3.0, reloadEmpty: 3.6, rStyle: 'ak', spread: 2.8, recoil: 2.5, range: 36, zoom: 1.1, tier: 1, color: 0x1c1d1f },
  m249: { type: 'weapon', name: 'M249 경기관총', cls: 'LMG', slot: 'primary', ammo: 'a556', dmg: 29, rpm: 750, modes: ['auto'], mag: 100, rKind: 'belt', reload: 7.4, reloadEmpty: 8.0, spread: 1.25, recoil: 1.15, range: 280, zoom: 1.15, moveMul: 0.9, adsMul: 1.45, tier: 3, color: 0x2c2f2a },
  mg3: { type: 'weapon', name: 'MG3 경기관총', cls: 'LMG', slot: 'primary', ammo: 'a762', dmg: 33, rpm: 990, rpmSlow: 660, modes: ['auto', 'slow'], mag: 75, rKind: 'belt', reload: 6.4, reloadEmpty: 7.0, spread: 1.4, recoil: 1.35, range: 300, zoom: 1.15, moveMul: 0.88, adsMul: 1.5, tier: 4, supply: true, color: 0x222426 },
  p19: { type: 'weapon', name: 'P-19 권총', cls: 'PISTOL', slot: 'secondary', ammo: 'a9', dmg: 24, rpm: 420, modes: ['single'], mag: 15, reload: 1.4, reloadEmpty: 1.75, spread: 1.2, recoil: 0.9, range: 70, zoom: 1.1, tier: 1, color: 0x222222 },
  // ----- v16 추가 10종 (rTL: 총마다 다른 장전 동작 · 06_combat.js RL_TL) -----
  //  vgrip: 수직 손잡이 가능 · noExt/noScope/noMuzzle: 대용량 탄창·조준경·총구 부착물 불가
  //  fixedScope: 총에 붙어 있는 조준경 (떼거나 바꿀 수 없음; 모델은 05_models.js SC[key])
  beryl: { type: 'weapon', name: 'Beryl M762 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a762', dmg: 41, rpm: 700, burstRpm: 900, burstN: 3, burstGap: 0.24, modes: ['auto', 'burst', 'single'], mag: 30, reload: 2.6, reloadEmpty: 3.25, rStyle: 'ak', rTL: 'beryl', spread: 1.25, recoil: 2.1, range: 270, zoom: 1.2, tier: 3, vgrip: true, color: 0x1c1d1f },
  m16a4: { type: 'weapon', name: 'M16A4 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a556', dmg: 33, rpm: 800, burstRpm: 900, burstN: 3, burstGap: 0.22, modes: ['burst', 'single'], mag: 30, reload: 2.2, reloadEmpty: 2.75, rStyle: 'ar', rTL: 'm16', spread: 0.8, recoil: 1.05, range: 330, zoom: 1.2, tier: 2, color: 0x232527 },
  vector: { type: 'weapon', name: 'Vector 기관단총', cls: 'SMG', slot: 'primary', ammo: 'a9', dmg: 19, rpm: 1090, burstRpm: 1200, burstN: 2, burstGap: 0.16, modes: ['auto', 'burst', 'single'], mag: 19, reload: 1.85, reloadEmpty: 2.35, rStyle: 'ar', rTL: 'vector', spread: 1.35, recoil: 0.5, range: 100, zoom: 1.15, tier: 2, vgrip: true, color: 0x161718 },
  bizon: { type: 'weapon', name: 'PP-19 Bizon 기관단총', cls: 'SMG', slot: 'primary', ammo: 'a9', dmg: 22, rpm: 680, modes: ['auto', 'single'], mag: 53, reload: 2.9, reloadEmpty: 3.5, rStyle: 'ak', rTL: 'helix', spread: 1.3, recoil: 0.45, range: 120, zoom: 1.15, tier: 1, noExt: true, color: 0x1f2022 },
  tommy: { type: 'weapon', name: 'Tommy Gun 기관단총', cls: 'SMG', slot: 'primary', ammo: 'a45', dmg: 26, rpm: 680, modes: ['auto', 'single'], mag: 50, reload: 3.0, reloadEmpty: 3.7, rTL: 'drum', spread: 1.45, recoil: 0.75, range: 110, zoom: 1.15, tier: 1, noExt: true, noScope: true, noMuzzle: true, color: 0x5a3418 },
  kar98k: { type: 'weapon', name: 'Kar98k 저격소총', cls: 'SR', slot: 'primary', ammo: 'a762', dmg: 90, rpm: 40, modes: ['single'], mag: 5, rKind: 'bolt', rOpen: 0.5, rShell: 0.58, rClose: 0.5, clip: 5, rClipIn: 0.45, rClipPush: 0.5, cycle: 'bolt', cycleT: 1.15, spread: 0.06, recoil: 3.8, range: 650, zoom: 1.25, tier: 2, noExt: true, color: 0x6b4123 },
  win94: { type: 'weapon', name: 'Win94 레버액션 소총', cls: 'SR', slot: 'primary', ammo: 'a45', dmg: 62, rpm: 66, modes: ['single'], mag: 8, rKind: 'gate', rOpen: 0.4, rShell: 0.5, rClose: 0.3, cycle: 'lever', cycleT: 0.6, spread: 0.12, recoil: 2.2, range: 350, zoom: 1.3, tier: 1, noExt: true, noScope: true, noMuzzle: true, fixedScope: { key: 'w94', zoom: 2.7, aimT: 0.22, sens: 'x3', name: '고정 2.7배 조준경' }, color: 0x7a4826 },
  s1897: { type: 'weapon', name: 'S1897 산탄총', cls: 'SG', slot: 'primary', ammo: 'a12', dmg: 17, pellets: 9, rpm: 70, modes: ['single'], mag: 5, rKind: 'shell', rOpen: 0.35, rShell: 0.5, rClose: 0.3, rCloseEmpty: 0.45, cycle: 'pump', spread: 2.2, recoil: 2.6, range: 42, zoom: 1.1, tier: 1, noExt: true, color: 0x6a3e1f },
  dp28: { type: 'weapon', name: 'DP-28 경기관총', cls: 'LMG', slot: 'primary', ammo: 'a762', dmg: 38, rpm: 550, modes: ['auto'], mag: 47, rTL: 'pan', reload: 4.4, reloadEmpty: 5.0, spread: 1.15, recoil: 1.25, range: 300, zoom: 1.15, moveMul: 0.92, adsMul: 1.35, tier: 2, color: 0x3a3f33 },
  deagle: { type: 'weapon', name: 'Deagle 권총', cls: 'PISTOL', slot: 'secondary', ammo: 'a45', dmg: 42, rpm: 230, modes: ['single'], mag: 7, reload: 1.7, reloadEmpty: 2.15, rTL: 'deagle', spread: 1.0, recoil: 2.3, range: 90, zoom: 1.12, tier: 2, color: 0x9da2a7 },
  // v20 새 총기: Groza(7.62 불펍 돌격소총 · 보급상자·최상급 지역) · AMR(.50 대물저격소총 · 보급상자 전용) · DBS(2연장 펌프 산탄총 · 14발)
  groza: { type: 'weapon', name: 'Groza 돌격소총', cls: 'AR', slot: 'primary', ammo: 'a762', dmg: 40, rpm: 750, modes: ['auto', 'single'], mag: 30, reload: 2.5, reloadEmpty: 3.1, rStyle: 'bullpup', spread: 0.85, recoil: 1.2, range: 290, zoom: 1.2, tier: 4, color: 0x262824 },
  amr: { type: 'weapon', name: 'AMR 대물저격소총', cls: 'SR', slot: 'primary', ammo: 'a50', dmg: 150, rpm: 36, modes: ['single'], mag: 5, rKind: 'boltmag', reload: 3.6, reloadEmpty: 4.5, cycle: 'bolt', cycleT: 1.35, spread: 0.025, recoil: 5.8, range: 1000, zoom: 1.25, tier: 4, supply: true, color: 0x2a2c2e },
  dbs: { type: 'weapon', name: 'DBS 산탄총', cls: 'SG', slot: 'primary', ammo: 'a12', dmg: 18, pellets: 9, rpm: 100, modes: ['single'], mag: 14, rKind: 'shell', rOpen: 0.3, rShell: 0.42, rClose: 0.28, rCloseEmpty: 0.4, cycle: 'pump', spread: 2.1, recoil: 2.7, range: 46, zoom: 1.1, tier: 3, noExt: true, color: 0x232527 },
  // v21 판처파우스트: 보급상자 전용 · 1발 쓰고 버리는 대전차 로켓 (탄약 없음, 장전 불가). 맞힌 사람·차량은 한 번에 파괴, 주변(반경 10m)도 큰 피해
  //  rocket: 06_combat.js 가 총알(06_ballistics.js) 대신 느리게 날아가는 로켓을 쏜다 (속도 rv m/s, 중력 rg) · 쏘고 나면 빈 발사관을 버리고 다른 무기로
  pzf: { type: 'weapon', name: '판처파우스트', cls: 'RL', slot: 'primary', ammo: null, dmg: 999, rpm: 30, modes: ['single'], mag: 1, rocket: true, rv: 90, rg: 1.6, blastR: 10, spread: 0.35, recoil: 5.2, range: 180, zoom: 1.12, tier: 5, supply: true, noExt: true, noScope: true, noMuzzle: true, moveMul: 0.9, adsMul: 1.35, color: 0x4a5230 },
  // v31 박격포: 60mm 손잡이형 박격포 — 조준점이 가리키는 땅(30~350m)으로 높은 포물선을 그리며 날아가 터진다 (lob: 06_combat.js fireRocket · 땅에 떨어질 자리 표시)
  //  · 지붕 아래·차 안에서는 못 쏨 · 한 발씩 포구에 넣어 장전(rKind 'shell') · 피해는 폭발만(반경 blastR · BLAST_DMG.mortar)
  //  · v31.1 땅에 설치해야 쏨(06_combat_lob.js Mortar — 손조준 · 지도 조준) · 사거리 30~1000m · 반경 12m · 사람·차 직격은 판처파우스트처럼
  //  · 바닥에서 아주 드물게(군사 지역) + 보급상자 덤. 봇은 줍지 않음
  mortar: { type: 'weapon', name: '박격포', cls: 'RL', slot: 'primary', ammo: 'a60', dmg: 320, rpm: 24, modes: ['single'], mag: 1, rKind: 'shell', rOpen: 0.3, rShell: 1.05, rClose: 0.3, rCloseEmpty: 0, noPump: true,
    lob: true, rg: 9.8, blastR: 12, rMin: 30, rMax: 1000, spread: 0, recoil: 3.4, range: 1000, zoom: 1.0, tier: 5, noExt: true, noScope: true, noMuzzle: true, moveMul: 0.82, adsMul: 1.2, color: 0x4e5638 },
  // v31 플레어건: 하늘로 쏘면 신호탄이 떠오른 자리로 수송기가 와서 BRDM 장갑차를 낙하산으로 떨어뜨린다 (08_flaredrop.js)
  //  · 바닥에서 매우 드물게(한 경기에 한두 자루) · 1발 쓰고 버림(rocket) · 위로(35° 이상) 쏴야 보급이 옴 · 사람에게 피해 없음
  flare: { type: 'weapon', name: '플레어건', cls: 'PISTOL', slot: 'secondary', ammo: null, dmg: 0, rpm: 30, modes: ['single'], mag: 1, rocket: true, flare: true, rv: 46, rg: 9.8,
    spread: 0.15, recoil: 1.6, range: 100, zoom: 1.08, tier: 5, noExt: true, noScope: true, noMuzzle: true, color: 0xd8542a },
  // ----- 탄약 -----
  a556: { type: 'ammo', name: '5.56mm 탄', w: 0.4, stack: 40, color: 0xb0a040 },
  a762: { type: 'ammo', name: '7.62mm 탄', w: 0.5, stack: 30, color: 0xb07a30 },
  a9:   { type: 'ammo', name: '9mm 탄', w: 0.3, stack: 45, color: 0xc0c060 },
  a12:  { type: 'ammo', name: '12게이지 탄', w: 1.0, stack: 15, color: 0xb03030 },
  a300: { type: 'ammo', name: '.300 매그넘 탄', w: 1.2, stack: 10, color: 0xc89040 },
  a45:  { type: 'ammo', name: '.45 ACP 탄', w: 0.4, stack: 30, color: 0x9a8a50 },
  a50:  { type: 'ammo', name: '.50 BMG 탄', w: 1.6, stack: 10, color: 0xb89a50 },
  a60:  { type: 'ammo', name: '60mm 박격포탄', w: 6, stack: 8, color: 0x6a7048 },   // v31 박격포
  // ----- 회복 -----
  bandage: { type: 'heal', name: '붕대', heal: 10, cap: 75, time: 3, w: 2, color: 0xe0d8c8 },
  firstaid: { type: 'heal', name: '구급상자', heal: 75, cap: 75, time: 6, w: 10, color: 0xd04040 },
  medkit: { type: 'heal', name: '의료 키트', heal: 100, cap: 100, time: 8, w: 20, color: 0xe8e8e8 },
  drink: { type: 'boost', name: '에너지 드링크', boost: 40, time: 3, w: 4, color: 0x40a0e0 },
  // v22 진통제: 에너지 드링크의 상위 — 부스트 60 (먹는 데 6초)
  pills: { type: 'boost', name: '진통제', boost: 60, time: 6, w: 10, color: 0xe8e4dc },
  // ----- 장비 -----
  vest1: { type: 'vest', name: '방탄조끼 Lv1', lvl: 1, red: 0.3, dur: 200, color: 0x6a6f55 },
  vest2: { type: 'vest', name: '방탄조끼 Lv2', lvl: 2, red: 0.4, dur: 220, color: 0x4a5a45 },
  vest3: { type: 'vest', name: '방탄조끼 Lv3', lvl: 3, red: 0.55, dur: 250, color: 0x2f3438 },
  helm1: { type: 'helmet', name: '헬멧 Lv1', lvl: 1, red: 0.3, dur: 80, color: 0x6b7260 },
  helm2: { type: 'helmet', name: '헬멧 Lv2', lvl: 2, red: 0.4, dur: 150, color: 0x5a5a52 },
  helm3: { type: 'helmet', name: '헬멧 Lv3', lvl: 3, red: 0.55, dur: 230, color: 0x3a4048 },
  bag1: { type: 'bag', name: '가방 Lv1', lvl: 1, cap: 160, color: 0x7a6a4a },
  bag2: { type: 'bag', name: '가방 Lv2', lvl: 2, cap: 210, color: 0x5a6a4a },
  bag3: { type: 'bag', name: '가방 Lv3', lvl: 3, cap: 260, color: 0x3a3a3a },
  // ----- 부착물 -----
  reddot: { type: 'att', slot: 'scope', name: '레드닷 사이트', zoom: 1.3, aimT: 0.17, w: 5, color: 0x903030 },
  holo: { type: 'att', slot: 'scope', name: '홀로그램 사이트', zoom: 1.3, aimT: 0.18, w: 5, color: 0x903030 },
  x2: { type: 'att', slot: 'scope', name: '2배율 스코프', zoom: 2, aimT: 0.2, w: 5, color: 0x305090 },
  x3: { type: 'att', slot: 'scope', name: '3배율 스코프', zoom: 3, aimT: 0.23, w: 5, color: 0x305090 },
  x4: { type: 'att', slot: 'scope', name: '4배율 스코프', zoom: 4, aimT: 0.26, w: 5, color: 0x309050 },
  x6: { type: 'att', slot: 'scope', name: '6배율 스코프', zoom: 6, aimT: 0.3, w: 5, color: 0x309050 },
  // v37.93 8배율: 바닥에서 드물게(일반 부착물 칸 ~1~2%) · AWM·AMR 보급상자 · 스카이타워 — only: 장착 가능한 총 종류(cls)·총 id (attFits)
  x8: { type: 'att', slot: 'scope', name: '8배율 스코프', zoom: 8, aimT: 0.34, w: 6, only: ['DMR', 'SR', 'm16a4'], color: 0xa07a2a },
  // v45.3 부착물 능력치 — 곱하는 값(1 = 그대로, attMul 이 단 것을 모두 곱함). 없는 것은 1
  //  recoilMul 반동 전체 · sideMul 좌우 반동 · bloomMul 연사로 벌어지는 탄 퍼짐 · recoverMul 그 퍼짐이 가라앉는 빠르기(클수록 빠름) · spreadMul 기본 탄 퍼짐 · pelletMul 산탄 퍼짐
  //  aimMul 정조준 시간 · equipMul 꺼내는 시간 · swayMul 배율 조준경 흔들림 · reloadMul 장전 시간 · shellMul 한 발씩 넣는 시간 · magMul 탄창 용량
  //  flashMul 총구 화염 · noiseMul 총소리가 들리는 거리 · spotMul 쏠 때 눈에 띄는 거리(봇) · hush 소음기 총소리
  //  fits: 달 수 있는 총 종류·총 id (attFits) · only: fits 와 같은데 '○○ 전용' 글자를 보여 줌 · rank: 자동 장착 순위 (종류·총마다 · 클수록 먼저)
  // 총구
  comp: { type: 'att', slot: 'muzzle', name: '보정기', short: '보정기', recoilMul: 0.72, flashMul: 0.6, fits: ['AR', 'SMG', 'DMR', 'SR', 'PISTOL', 's12k'], rank: { AR: 5, SMG: 5, DMR: 4.2, SR: 4, PISTOL: 4.5, x: 4 }, w: 5, color: 0x707070 },
  brake: { type: 'att', slot: 'muzzle', name: '제동기', short: '제동기', recoilMul: 0.84, sideMul: 0.5, bloomMul: 0.85, flashMul: 1.3, noiseMul: 1.15, only: ['AR', 'DMR', 'SR', 's12k'], rank: { AR: 4.6, DMR: 4.6, SR: 4.6, x: 3.6 }, w: 6, color: 0x5a5d60 },
  supp: { type: 'att', slot: 'muzzle', name: '소음기', short: '소음기', recoilMul: 0.95, flashMul: 0.05, noiseMul: 0.28, spotMul: 0.5, hush: 1, fits: ['AR', 'SMG', 'DMR', 'SR', 'PISTOL', 's12k'], rank: { AR: 4.8, SMG: 4.8, DMR: 5, SR: 5, PISTOL: 5, x: 4.4 }, w: 8, color: 0x26282a },
  fhide: { type: 'att', slot: 'muzzle', name: '소염기', short: '소염기', recoilMul: 0.86, flashMul: 0.12, spotMul: 0.65, fits: ['AR', 'SMG', 'DMR', 'SR', 'PISTOL', 's12k'], rank: { x: 3.5 }, w: 5, color: 0x45484b },
  choke: { type: 'att', slot: 'muzzle', name: '산탄총 초크', short: '초크', pelletMul: 0.7, only: ['SG'], rank: { x: 5 }, w: 4, color: 0x6c7074 },
  // 탄창
  extmag: { type: 'att', slot: 'mag', name: '대용량 탄창', short: '대용량', magMul: 1.4, reloadMul: 1.12, rank: { x: 3.6 }, w: 5, color: 0x505030 },
  qmag: { type: 'att', slot: 'mag', name: '퀵 드로우 탄창', short: '퀵드로우', reloadMul: 0.7, rank: { x: 3 }, w: 5, color: 0x6a6046 },
  eqmag: { type: 'att', slot: 'mag', name: '대용량 퀵 드로우 탄창', short: '대용량 퀵', magMul: 1.4, reloadMul: 0.84, rank: { x: 5 }, w: 7, color: 0x6a6046 },
  // 손잡이
  grip: { type: 'att', slot: 'grip', name: '수직 손잡이', short: '수직', spreadMul: 0.8, rank: { AR: 4.4, SMG: 4, x: 4 }, w: 5, color: 0x4a4a4a },
  lgrip: { type: 'att', slot: 'grip', name: '라이트 그립', short: '라이트', aimMul: 0.92, bloomMul: 0.85, recoverMul: 1.6, rank: { AR: 3.6, SMG: 4.4, x: 3.6 }, w: 4, color: 0x8d9296 },
  tgrip: { type: 'att', slot: 'grip', name: '엄지그립', short: '엄지', aimMul: 0.75, spreadMul: 0.92, rank: { AR: 3.2, SMG: 5, x: 3.2 }, w: 4, color: 0x3c3f42 },
  hgrip: { type: 'att', slot: 'grip', name: '하프 그립', short: '하프', recoilMul: 0.86, recoverMul: 0.9, rank: { AR: 5, SMG: 3.8, x: 4 }, w: 5, color: 0x55524a },
  kgrip: { type: 'att', slot: 'grip', name: '틸티드 그립', short: '틸티드', recoilMul: 0.95, sideMul: 0.62, rank: { AR: 4.7, SMG: 3.4, x: 4 }, w: 5, color: 0x5a5648 },
  agrip: { type: 'att', slot: 'grip', name: '앵글 손잡이', short: '앵글', sideMul: 0.78, aimMul: 0.86, rank: { AR: 4.1, SMG: 4.7, x: 4 }, w: 5, color: 0x4a4a4a },
  // 개머리판
  sttac: { type: 'att', slot: 'stock', name: '전술 개머리판', short: '전술', recoilMul: 0.92, spreadMul: 0.88, recoverMul: 1.2, only: ['m416', 'm16a4', 'vector'], rank: { AR: 4, SMG: 5, x: 4 }, w: 7, color: 0x6e6248 },
  sthvy: { type: 'att', slot: 'stock', name: '중량형 개머리판', short: '중량형', recoilMul: 0.8, swayMul: 0.7, aimMul: 1.12, only: ['m416', 'm16a4', 'asm', 'beryl'], rank: { x: 5 }, w: 11, color: 0x303234 },
  stfold: { type: 'att', slot: 'stock', name: '접이식 개머리판', short: '접이식', aimMul: 0.82, equipMul: 0.6, recoilMul: 0.96, only: ['vk9', 'bizon', 'vector', 'asm', 'beryl'], rank: { SMG: 4.4, AR: 3.6, x: 4 }, w: 5, color: 0x8d9296 },
  cheek: { type: 'att', slot: 'stock', name: '칙패드', short: '칙패드', recoilMul: 0.8, swayMul: 0.55, only: ['DMR', 'SR'], rank: { x: 5 }, w: 5, color: 0x7a6a4c },
  loops: { type: 'att', slot: 'stock', name: '탄띠', short: '탄띠', shellMul: 0.66, only: ['s686', 's1897', 'dbs', 'kar98k', 'm24', 'win94'], rank: { SG: 5, x: 4 }, w: 5, color: 0x6a5a3c },
  // ----- 투척 -----
  //  fuse: 핀을 뽑은 뒤 터지기까지(초) · impact: 처음 닿는 곳에서 바로 터짐(쥐고 있어도 손에서 터지지 않음, fuse = 최대 비행 시간)
  //  power: 던지는 힘 배율 (화염병은 무거워 덜 날아감) · short: 짧은 이름(빠른 선택·HUD)
  frag: { type: 'throw', name: '세열 수류탄', short: '수류탄', w: 15, fuse: 7, color: 0x3d5a30 },
  smoke: { type: 'throw', name: '연막탄', short: '연막탄', w: 12, fuse: 3, color: 0x8a8a8a },
  // v22: 화염병(깨지면 9초 동안 불바다) · 자기장 수류탄(10초 동안 작은 자기장) · 섬광탄(보고 있으면 눈이 멂) · 충격 수류탄(닿으면 바로 터짐, 세열보다 약함)
  molotov: { type: 'throw', name: '화염병', short: '화염병', w: 14, fuse: 8, impact: true, power: 0.88, color: 0xc0602a },
  zonegren: { type: 'throw', name: '자기장 수류탄', short: '자기장', w: 14, fuse: 2.5, color: 0x3a8ad8 },
  flash: { type: 'throw', name: '섬광탄', short: '섬광탄', w: 10, fuse: 2.2, color: 0x9aa0a4 },
  impact: { type: 'throw', name: '충격 수류탄', short: '충격탄', w: 13, fuse: 6, impact: true, color: 0xd88a2a },
  // v46 새해 폭죽: 떨어진 자리에서 불꽃 여섯 발을 하늘로 (피해 없음 · 멀리서도 보여 자리가 드러남 — 06_firework.js Popper)
  fwork: { type: 'throw', name: '새해 폭죽', short: '폭죽', w: 8, fuse: 1.8, color: 0xd8342c },
  // ----- v22 근접 무기: 하나만 든다 (전용 칸 · 가방 무게 없음). 총을 넣으면(맨손 자리) 이 무기를 든다 -----
  //  style: 휘두르는 동작 — stab 찌르기 · slash 대각선 베기(번갈아 되베기) · bash 크게 가로 휘두르기 · chop 머리 위에서 내려찍기
  //  dmg: 몸통 피해(머리는 1.5배) · reach: 닿는 거리(m) · wind/strike/rec: 젖히기·휘두르기·되돌리기(초) · arc: 맞는 부채꼴 반각(도)
  knife: { type: 'melee', name: '식칼', style: 'stab', dmg: 36, reach: 1.85, wind: 0.1, strike: 0.08, rec: 0.24, arc: 28, w: 0, color: 0xb8bcc0 },
  machete: { type: 'melee', name: '마체테', style: 'slash', dmg: 52, reach: 2.25, wind: 0.17, strike: 0.11, rec: 0.3, arc: 46, w: 0, color: 0x6a6e70 },
  pan: { type: 'melee', name: '프라이팬', style: 'bash', dmg: 66, reach: 2.1, wind: 0.25, strike: 0.13, rec: 0.36, arc: 52, w: 0, color: 0x2a2a2c },
  crowbar: { type: 'melee', name: '쇠지렛대', style: 'chop', dmg: 58, reach: 2.2, wind: 0.23, strike: 0.12, rec: 0.33, arc: 34, w: 0, color: 0xa02a22 },
  // ----- 상점 재화: 줍는 즉시 계정에 들어감(가방 무게 없음). count = 골드 탄피 양 -----
  gold: { type: 'gold', name: '골드 탄피 주머니', w: 0, color: 0xd8b04a },
  // ----- 리콜 카드 (08_recall.js): 탈락한 팀원이 떨어뜨림 · 그 팀만 주울 수 있음 · 가방 무게 없음 (inst = {who, team, t}) -----
  rcard: { type: 'card', name: '리콜 카드', w: 0, color: 0x2ec4d6 },
};
const AMMO_NAMES = { a556: '5.56', a762: '7.62', a9: '9mm', a12: '12G', a300: '.300', a45: '.45', a50: '.50', a60: '60mm' };
// 탄피 모델 종류 (배출·손에 든 탄)
const CASE_KIND = { a556: '556', a762: '762', a9: '9', a12: 'hull', a300: '300', a45: '45', a50: '50' };
for (const id in ITEMS) { const d = ITEMS[id]; if (d.type === 'weapon') d.auto = d.modes.includes('auto') || d.modes.includes('slow'); }
// v22 투척 무기 순서 (T 로 바꾸기·빠른 선택) · 근접 무기
const THROWS = ['frag', 'impact', 'molotov', 'zonegren', 'flash', 'smoke', 'fwork'];
// 아이콘이 가로로 긴 것 (총·근접 무기)
const wideItem = (id) => !!ITEMS[id] && (ITEMS[id].type === 'weapon' || ITEMS[id].type === 'melee');
// 사격 모드
const MODE_NAMES = { auto: '연사', single: '단발', burst: '3점사', slow: '저속 연사' };
// 점사 발수는 총마다 다름 (Vector 2점사)
function modeName(id, m) { return m === 'burst' ? (ITEMS[id].burstN || 3) + '점사' : MODE_NAMES[m]; }
function fireMode(wi) { const d = ITEMS[wi.id]; return d.modes[(wi.fm || 0) % d.modes.length]; }
function fireRpm(wi) { const d = ITEMS[wi.id], m = fireMode(wi); return m === 'burst' ? d.burstRpm : m === 'slow' ? d.rpmSlow : d.rpm; }
function cycleFireMode(wi) { const d = ITEMS[wi.id]; if (d.modes.length < 2) return false; wi.fm = ((wi.fm || 0) + 1) % d.modes.length; return true; }
const BASE_CAP = 70;

class Inventory {
  constructor(owner) {
    this.owner = owner;
    this.weapons = [null, null, null]; // [주무기1, 주무기2, 보조무기]
    this.cur = -1;
    this.gear = { helmet: null, vest: null, bag: null };
    this.items = {}; // id -> 수량 (탄약/회복/투척/여분 부착물)
    this.throwSel = 'frag';
    this.melee = null; // v22 근접 무기 id (하나만 · 총을 넣으면 든다)
    this.keep = {}; // v45 직접 뗀 부착물 id → 1 (가방에 있는 동안 자동 장착이 다시 달지 않음 · 아래 autoFit)
  }
  // 가진 투척 무기 중 다음 것 (없으면 지금 것)
  nextThrow(from) { const k = THROWS.indexOf(from || this.throwSel); for (let i = 1; i <= THROWS.length; i++) { const id = THROWS[(k + i) % THROWS.length]; if (this.count(id)) return id; } return from || this.throwSel; }
  // 고른 투척 무기가 없으면 가진 것 중 첫 번째
  throwPick() { return this.count(this.throwSel) ? this.throwSel : THROWS.find((id) => this.count(id)) || this.throwSel; }
  // 부스트: 부스트가 낮으면 진통제(큰 것)부터, 아니면 드링크부터
  bestBoost(boost) { const a = boost < 45 ? ['pills', 'drink'] : ['drink', 'pills']; return a.find((id) => this.count(id)) || null; }
  current() { return this.cur >= 0 ? this.weapons[this.cur] : null; }
  capacity() { return G.training ? 9999 : this.gear.bag ? ITEMS[this.gear.bag.id].cap : BASE_CAP; } // 훈련장은 무게 제한 없음
  weight() { let s = 0; for (const id in this.items) s += (ITEMS[id].w || 1) * this.items[id]; return s; }
  count(id) { return this.items[id] || 0; }
  room(id) { const w = ITEMS[id].w || 1; return Math.floor((this.capacity() - this.weight()) / w + 1e-6); }
  add(id, n) { const k = Math.min(n, this.room(id)); if (k > 0) { if (this.keep && !this.items[id]) delete this.keep[id]; this.items[id] = (this.items[id] || 0) + k; } return k; }
  take(id, n) { const k = Math.min(n, this.count(id)); this.items[id] = this.count(id) - k; if (!this.items[id]) delete this.items[id]; return k; }
  magSize(wi) { return Math.round(ITEMS[wi.id].mag * attMul(wi, 'magMul')); }
  bestHeal(hp) {
    if (hp < 70 && this.count('firstaid')) return 'firstaid';
    if (hp < 40 && this.count('medkit')) return 'medkit';
    if (hp < 75 && this.count('bandage')) return 'bandage';
    if (hp < 75 && this.count('firstaid')) return 'firstaid';
    if (hp < 100 && this.count('medkit')) return 'medkit';
    return null;
  }
  healCount() { return this.count('bandage') + this.count('firstaid') * 3 + this.count('medkit') * 4; }
}
function newWeapon(id, loaded = 0) { const d = ITEMS[id]; return { id, mag: loaded, fm: 0, att: { scope: d.defScope || null, muzzle: null, mag: null, grip: null, stock: null } }; }
// v45.3 단 부착물의 능력치를 모두 곱함 (없으면 1) · 부착물 묶음 열쇠글(총 모델을 다시 만들지 판단)
function attMul(wi, k) { let m = 1; if (wi) for (const s in wi.att) { const a = wi.att[s] && ITEMS[wi.att[s]]; if (a && a[k] !== undefined) m *= a[k]; } return m; }
const attStr = (a) => (a ? [a.scope, a.muzzle, a.mag, a.grip, a.stock].map((x) => x || '').join(',') : '');
const hushed = (wi) => !!(wi && wi.att.muzzle && ITEMS[wi.att.muzzle].hush);   // 소음기를 달았는가
// 총소리가 들리는 반경(m) — 소음기·제동기에 따라 달라짐 (봇 귀 · 소리 방향 표시 · 다른 기기)
function shotNoise(wi) { const d = ITEMS[wi.id]; return (d.cls === 'SMG' || d.cls === 'PISTOL' ? 160 : d.ammo === 'a300' || d.ammo === 'a50' ? 380 : 260) * attMul(wi, 'noiseMul'); }
function weaponScore(wi) { if (!wi) return 0; const d = ITEMS[wi.id]; return { AR: 60, LMG: 63, DMR: 55, SR: 50, SMG: 45, SG: 40, PISTOL: 15, RL: 30 }[d.cls] + (d.supply ? 12 : 0) + Object.values(wi.att).filter(Boolean).length * 4; }
// v37.93 장착 제한 글자: '지정사수소총 · 저격소총 · M16A4 전용' (only 가 있는 부착물만 · 없으면 '')
const ATT_CLS_KO = { AR: '돌격소총', SMG: '기관단총', DMR: '지정사수소총', SR: '저격소총', SG: '산탄총', LMG: '경기관총', PISTOL: '권총' };
//  short: 줍기 목록용 짧은 글자 '지정사수·저격·M16A4'
function attOnlyText(attId, short) { const a = ITEMS[attId]; if (!a || !a.only) return ''; const n = a.only.map((k) => ATT_CLS_KO[k] ? (short ? ATT_CLS_KO[k].replace(/소총|총$/, '') : ATT_CLS_KO[k]) : ITEMS[k] ? ITEMS[k].name.split(' ')[0] : k); return short ? n.join('·') : n.join(' · ') + ' 전용'; }
function attFits(attId, wid) {
  const a = ITEMS[attId], d = ITEMS[wid];
  const fits = a.only || a.fits; if (fits && !fits.includes(d.cls) && !fits.includes(wid)) return false;
  if (d.cls === 'RL' || d.flare) return false;
  if (a.slot === 'scope') {
    if (d.noScope) return false;
    if (a.only) return true;   // v37.93 8배율: 지정사수·저격소총·M16A4 만
    if (d.cls === 'PISTOL') return attId === 'reddot' || attId === 'holo';
    if (d.cls === 'SG') return a.zoom <= 2;
    if (d.cls === 'SMG') return a.zoom <= 4;
    if (d.cls === 'LMG' && wid === 'dp28') return a.zoom <= 4;
    return true;
  }
  if (a.slot === 'grip') return !!d.vgrip;
  if (a.slot === 'muzzle') return !d.noMuzzle;
  if (a.slot === 'stock') return true;
  return d.cls !== 'LMG' && !d.noExt; // 탄창
}
for (const k of ['m416', 'asm', 'vk9']) ITEMS[k].vgrip = true;
ITEMS.m24.noExt = ITEMS.s686.noExt = ITEMS.s686.noScope = true;   // 중절식 2연발: 초크 · 탄띠만

// ---------- v45 부착물 자리 · 점수 · 자동 장착 ----------
//  자리 순서 = 총 옆모습(총구가 오른쪽 — 아이콘과 같은 방향)에서 뒤 → 앞. 가방 창(10_inv.js)의 부착물 칸도 이 순서
//  그 총에 맞는 아이템이 하나도 없는 자리는 칸도 보이지 않는다
const ATT_SLOTS = ['stock', 'mag', 'scope', 'grip', 'muzzle'];
const ATT_SLOT_KO = { stock: '개머리판', mag: '탄창', scope: '조준경', grip: '손잡이', muzzle: '총구' };
const ATT_IDS = Object.keys(ITEMS).filter((k) => ITEMS[k].type === 'att');
const attSlots = () => ATT_SLOTS.filter((s) => ATT_IDS.some((k) => ITEMS[k].slot === s));
const attSlotFits = (slot, wid) => ATT_IDS.some((k) => ITEMS[k].slot === slot && attFits(k, wid));   // 이 총에 이 자리가 있는가
// 점수 (클수록 좋음 · 못 달면 -1). 조준경: 총 종류에 알맞은 배율까지는 높을수록, 그보다 높으면 조금씩 낮아진다
//  (저격·지정사수 8배 · 돌격·경기관총 4배 · 기관단총·산탄총·권총 2배 — 그래서 6배율은 돌격소총보다 저격소총에 간다)
const SCOPE_BEST = { SR: 8, DMR: 8, AR: 4, LMG: 4, SMG: 2, SG: 2, PISTOL: 2 };
function attScore(id, wid) {
  const a = ITEMS[id], d = ITEMS[wid]; if (!a || !d || a.type !== 'att' || !attFits(id, wid)) return -1;
  if (a.slot === 'scope') { const b = SCOPE_BEST[d.cls] || 4; return a.zoom <= b ? a.zoom : b - (a.zoom - b) * 0.12; }
  const r = a.rank; return r === undefined ? 1 : typeof r === 'number' ? r : r[wid] || r[d.cls] || r.x || 1;
}
//  손댄 자리(wi.lock[자리]): 플레이어가 직접 달거나 떼거나 바꾼 자리 — 그 총의 그 자리는 자동으로 달지도, 그 자리를 채우려고 자동으로 줍지도 않는다
//   (총을 땅에 놓으면 풀림 · 가방 창의 '자동' 단추로도 풀림). 봇에는 없음
const attLocked = (wi, slot) => !!(wi.lock && wi.lock[slot]);
const attLock = (wi, slot) => { (wi.lock || (wi.lock = {}))[slot] = 1; };
const attScoreOf = (wi, slot) => (wi.att[slot] ? attScore(wi.att[slot], wi.id) : 0);
// 이 부착물로 지금보다 좋아지는 총 번호 (없으면 -1)
function attBetter(c, id) {
  const inv = c.inv, d = ITEMS[id]; let best = -1, bg = 1e-6;
  for (const i of [inv.cur, 0, 1, 2]) { const w = i >= 0 && inv.weapons[i]; if (!w || attLocked(w, d.slot)) continue; const s = attScore(id, w.id); if (s < 0) continue; const g = s - attScoreOf(w, d.slot); if (g > bg) { bg = g; best = i; } }
  return best;
}
// 한 자리의 부착물(가방 + 단 것 + extra)을 가진 총들에 나누는 가장 좋은 방법 — 어떤 총도 지금보다 나빠지지 않게, 든 총 먼저
function attPlan(c, slot, extra) {
  const inv = c.inv, gi = [], pool = {}, put = (id, n) => { pool[id] = (pool[id] || 0) + n; };
  for (const i of [inv.cur, 0, 1, 2]) { const w = i >= 0 && inv.weapons[i]; if (w && !gi.includes(i) && !attLocked(w, slot) && attSlotFits(slot, w.id)) gi.push(i); }
  if (!gi.length) return null;
  for (const id in inv.items) if (ITEMS[id].type === 'att' && ITEMS[id].slot === slot && !(inv.keep && inv.keep[id])) put(id, inv.items[id]);
  if (extra) put(extra, 1);
  if (!Object.keys(pool).length && gi.length < 2) return null;
  for (const i of gi) if (inv.weapons[i].att[slot]) put(inv.weapons[i].att[slot], 1);
  let best = null, bs = -1; const cur = [];
  const rec = (k, s) => {
    if (k === gi.length) { if (s > bs + 1e-6) { bs = s; best = cur.slice(); } return; }
    const w = inv.weapons[gi[k]], now = w.att[slot], ns = attScoreOf(w, slot), use = (id, v) => { pool[id]--; cur.push(id); rec(k + 1, s + v); cur.pop(); pool[id]++; };
    if (now) { if (pool[now] > 0) use(now, ns); } else { cur.push(null); rec(k + 1, s); cur.pop(); }
    for (const id in pool) if (pool[id] > 0 && id !== now) { const v = attScore(id, w.id); if (v > ns + 1e-6) use(id, v + 1e-3 * (gi.length - k)); }
  };
  rec(0, 0);
  return best && gi.map((i, k) => [i, best[k]]).filter(([i, id]) => inv.weapons[i].att[slot] !== id);
}
// 탄창 크기가 줄면 넘치는 탄은 가방으로 (자리가 없으면 발밑에)
function trimMag(c, wi) {
  const inv = c.inv, m = inv.magSize(wi), over = wi.mag - m; if (over <= 0) return;
  wi.mag = m; const am = ITEMS[wi.id].ammo; if (!am) return; const k = inv.add(am, over); if (over - k > 0) dropNear(c, am, over - k);
}
// 부착물을 가방에 (자리가 없으면 발밑에). keep: 플레이어가 직접 뗀 것
function stashAtt(c, id, keep) {
  if (c.inv.add(id, 1)) { if (keep && c.isPlayer) (c.inv.keep || (c.inv.keep = {}))[id] = 1; return true; }
  dropNear(c, id, 1); return false;
}
// 자동 장착: 가방(+ 방금 주운 extra)의 부착물 중 더 좋은 것을 단다. 밀려난 것은 다른 총이나 가방으로
//  반환 { used: extra 를 달았는가, ch: [{ w, slot, id, old }] }
function autoFit(c, extra) {
  const inv = c.inv, out = { used: false, ch: [] };
  for (const slot of extra ? [ITEMS[extra].slot] : ATT_SLOTS) {
    const plan = attPlan(c, slot, extra); if (!plan || !plan.length) continue;
    const n = {}; if (extra) n[extra] = 1;
    for (const [i, id] of plan) { const w = inv.weapons[i], old = w.att[slot]; if (old) n[old] = (n[old] || 0) + 1; if (id) n[id] = (n[id] || 0) - 1; w.att[slot] = id; out.ch.push({ w: i, slot, id, old }); }
    if (extra) { if (n[extra] > 0) n[extra]--; else out.used = true; }
    for (const id in n) if (n[id] < 0) inv.take(id, -n[id]);
    for (const id in n) for (let k = 0; k < n[id]; k++) stashAtt(c, id);
    if (slot === 'mag') for (const [i] of plan) trimMag(c, inv.weapons[i]);
  }
  if (out.ch.length) { c.setVisibleGear(); if (c.isPlayer) setTimeout(() => Audio.attach(), 180); }
  return out;
}
const autoFitOn = (c) => !c.isPlayer || SETTINGS.autoAtt !== false;
// 손으로 달기 — src: 없으면 가방에서 · { it: 바닥 물건 } · { w: 다른 총 번호 } (그 총에 맞으면 서로 바꿈)
function attMount(c, w, id, src = {}) {
  const inv = c.inv, wi = inv.weapons[w], d = ITEMS[id]; if (!wi || !d || d.type !== 'att') return { ok: false };
  const wn = ITEMS[wi.id].name, slot = d.slot, old = wi.att[slot];
  if (!attFits(id, wi.id)) return { ok: false, msg: `${wn}에는 달 수 없습니다${d.only ? ' · ' + attOnlyText(id) : ''}` };
  if (src.w !== undefined) {
    const o = inv.weapons[src.w]; if (src.w === w || !o || o.att[slot] !== id) return { ok: false };
    const back = old && attFits(old, o.id) ? old : null; o.att[slot] = back; attLock(o, slot); wi.att[slot] = id;
    if (old && !back) stashAtt(c, old, true);
    if (slot === 'mag') trimMag(c, o);
  } else if (src.it) {
    const it = src.it; if (!it.alive || it.id !== id) return { ok: false, msg: '이미 사라진 아이템' };
    if (it.count > 1) { it.count--; if (G.net) Net.itemCount(it); } else removeItem(it);
    wi.att[slot] = id; if (old) stashAtt(c, old, true); c.pickT = PICK_T; c.pickId = id;
  } else { if (!inv.take(id, 1)) return { ok: false }; wi.att[slot] = id; if (old) stashAtt(c, old, true); }
  attLock(wi, slot); if (slot === 'mag') trimMag(c, wi);
  c.setVisibleGear(); if (c.isPlayer) Audio.attach();
  return { ok: true, msg: `${d.name} → ${wn}` };
}
// 손으로 떼기 (ground: 가방 대신 바닥에)
function attOff(c, w, slot, ground) {
  const wi = c.inv.weapons[w], id = wi && wi.att[slot]; if (!id) return { ok: false };
  wi.att[slot] = null; attLock(wi, slot);
  let bag = false; if (ground) dropNear(c, id, 1); else bag = stashAtt(c, id, true);
  if (slot === 'mag') trimMag(c, wi);
  c.setVisibleGear(); if (c.isPlayer) Audio.attach();
  return { ok: true, bag, msg: `${ITEMS[id].name} ${bag ? '떼어 가방에 넣음' : '떼어 바닥에 놓음'}` };
}
// 손댄 자리를 다시 자동으로 (가방 창 '자동' 단추): 이 총의 잠금 + 이 총에 맞는 '직접 뗀 것' 표시를 풀고 바로 맞춰 단다
function attAuto(c, w) {
  const inv = c.inv, wi = inv.weapons[w]; if (!wi) return; wi.lock = null;
  for (const id in inv.keep || {}) if (attFits(id, wi.id)) delete inv.keep[id];
  return autoFit(c);
}
// 주무기 1번 ↔ 2번 자리 바꾸기 (든 총은 그대로 손에)
function swapGuns(c) { const v = c.inv, W = v.weapons; if (!W[0] && !W[1]) return false; [W[0], W[1]] = [W[1], W[0]]; if (v.cur === 0 || v.cur === 1) { const k = 1 - v.cur; if (W[k]) v.cur = k; } c.setVisibleGear(); return true; }

// ---------- 월드 아이템 ----------
let GROUND = [];          // {id, count, inst, x, y, z, mesh, alive}
const IG = 16; let IGN = Math.ceil(SIZE / IG);
let itemGrid = [];
function itemCell(x, z) { return clamp(Math.floor((z + HALF) / IG), 0, IGN - 1) * IGN + clamp(Math.floor((x + HALF) / IG), 0, IGN - 1); }
function itemsNear(x, z, r, out) {
  out.length = 0;
  const i0 = clamp(Math.floor((x - r + HALF) / IG), 0, IGN - 1), i1 = clamp(Math.floor((x + r + HALF) / IG), 0, IGN - 1);
  const j0 = clamp(Math.floor((z - r + HALF) / IG), 0, IGN - 1), j1 = clamp(Math.floor((z + r + HALF) / IG), 0, IGN - 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) for (const it of itemGrid[j * IGN + i]) {
    if (it.alive && (it.x - x) ** 2 + (it.z - z) ** 2 <= r * r) out.push(it);
  }
  return out;
}
// 바닥 아이템: 정밀 모델 + 접지 그림자 (Models.ground가 지오메트리 공유)
// 메시는 플레이어 근처에 처음 들어올 때 만든다(itemMesh) → 대형 맵의 수천 개 아이템도 가볍게
// bx (v22): 상자 key — 시체 상자·보급 상자 안의 물건 (바닥 모델 없이 상자 하나로 보이고, 줍기 목록에 상자 이름으로 묶인다)
function spawnItem(scene, id, count, x, y, z, inst, uid, bx) {
  if (inst && inst.lock) delete inst.lock;
  const it = { id, count, inst: inst || null, x, y, z, ry: Math.random() * TAU, alive: true, mesh: null, scene, bx: bx || null };
  GROUND.push(it); gridPush(itemGrid, itemCell(x, z), it);
  if (bx) Crates.track(it);
  if (G.net) Net.itemAdded(it, uid); // 같이 하기: 번호를 붙이고 다른 기기에 알림
  if (id === 'rcard') Recall.track(it);
  return it;
}
function itemMesh(it) {
  if (it.mesh || !it.alive || it.bx) return it.mesh;
  it.mesh = Models.ground(it.id, it.inst && it.inst.att);
  it.mesh.position.set(it.x, it.y + 0.004, it.z); it.mesh.rotation.y = it.ry; it.mesh.visible = false;
  it.scene.add(it.mesh);
  return it.mesh;
}
// ---------- v45 버리기: 발밑이 아니라 바로 앞에 던져 놓는다 ----------
//  앞쪽 0.8~1.1m 부채꼴에 번갈아(여러 개를 버려도 겹치지 않게) · 벽 · 낭떠러지 · 물이면 가까이(발밑) · 낮은 탁자 위도 됨 · 탄 차에서는 차 옆
let dropSeq = 0; const DROP_FAN = [0, 0.42, -0.42, 0.84, -0.84, 0.2, -0.62];
function dropSpot(c) {
  const veh = c.veh, px = c.pos.x, pz = c.pos.z, wet = c.inWater, k = dropSeq++;
  let a = (veh ? veh.yaw !== undefined ? veh.yaw + Math.PI / 2 : c.yaw : c.yaw) + DROP_FAN[k % DROP_FAN.length] * (veh ? 0.4 : 1), r = (veh ? 1.9 : 0.8) + (k % 3) * 0.15;
  const base = wet ? c.pos.y : groundAt(px, pz, c.pos.y + 0.1), dx = Math.sin(a), dz = Math.cos(a), h = rayBoxes(px, base + 0.75, pz, dx, 0, dz, r + 0.25, true);
  if (h.t < r + 0.25) r = Math.max(0, h.t - 0.25);
  const x = px + dx * r, z = pz + dz * r, y = wet ? c.pos.y : groundAt(x, z, base);
  if (!wet && (y < base - 1.3 || y < WATER_Y - 0.1) && r > 0.1) return { x: px + dx * 0.12, y: base, z: pz + dz * 0.12 };
  return { x, y, z };
}
//  autoNo: 내가 버린 것은 내 자동 줍기가 다시 줍지 않는다 (손으로는 주울 수 있음 · 파티원의 자동 줍기는 주움)
function dropNear(c, id, count, inst) {
  const s = dropSpot(c), it = spawnItem(G.scene, id, count, s.x, s.y, s.z, inst);
  if (c.isPlayer) it.autoNo = Infinity;
  Toss.add(it, c); return it;
}
// 손에서 바닥까지 날아가는 동작 (가까운 것만 · 그리는 위치만 바뀌고 아이템 자리는 처음부터 바닥 — 같이 하기에서는 받은 기기가 가장 가까운 사람 손에서 던진 것으로 그림)
const Toss = {
  L: [],
  add(it, c) {
    if (it.bx || !G.camera || !c || Math.hypot(it.x - G.camera.position.x, it.z - G.camera.position.z) > 40) return;
    const a = Math.atan2(it.x - c.pos.x, it.z - c.pos.z), h = c.veh ? 1 : c.stance === 'prone' ? 0.35 : c.stance === 'crouch' ? 0.75 : 1.12;
    it.toss = { t: 0, T: 0.34 + Math.random() * 0.08, x: c.pos.x + Math.sin(a) * 0.3, y: c.pos.y + h, z: c.pos.z + Math.cos(a) * 0.3, s: (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 1.6), k: Math.random() - 0.5, own: !!c.isPlayer };
    this.L.push(it);
  },
  near(it) { let b = null, bd = 2.6; for (const c of CHARS) if (c.alive && c.mode === 'ground') { const d = Math.hypot(c.pos.x - it.x, c.pos.z - it.z); if (d < bd && Math.abs(c.pos.y - it.y) < 1.6) { bd = d; b = c; } } if (b) this.add(it, b); },
  update(dt) {
    for (let i = this.L.length - 1; i >= 0; i--) {
      const it = this.L[i], o = it.toss, m = it.alive && o ? itemMesh(it) : null; if (!m) { this.L.splice(i, 1); continue; }
      o.t += dt; const u = Math.min(1, o.t / o.T), e = 1 - u;
      m.visible = true; m.position.set(lerp(o.x, it.x, u), lerp(o.y, it.y + 0.004, u * u) + 0.22 * Math.sin(Math.PI * u) * e, lerp(o.z, it.z, u));
      m.rotation.set(o.k * 1.6 * e, it.ry + o.s * e, o.k * -1.1 * e);
      for (const k of m.children) if (k.material === Models.CLS.shadow) k.visible = u >= 1;
      if (u >= 1) { m.rotation.set(0, it.ry, 0); it.toss = null; this.L.splice(i, 1); Audio.dropped(pickupKind(it.id), it); }
    }
  },
  clear() { this.L.length = 0; },
};
function removeItem(it) {
  if (!it.alive) return;
  if (G.net) Net.itemRemoved(it);
  it.alive = false; if (it.mesh && it.mesh.parent) it.mesh.parent.remove(it.mesh);
  const l = itemGrid[itemCell(it.x, it.z)]; const k = l.indexOf(it); if (k >= 0) l.splice(k, 1);
  if (it.bx) Crates.untrack(it);
}
function itemLabel(it) {
  const d = ITEMS[it.id];
  if (d.type === 'weapon') return d.name + (it.inst && it.inst.mag ? ` (${it.inst.mag}발)` : '');
  if (d.type === 'melee') return d.name;
  if (d.type === 'vest' || d.type === 'helmet') return d.name + (it.inst ? ` ${Math.round(it.inst.dur / d.dur * 100)}%` : '');
  if (d.type === 'gold') return `${d.name} (+${it.count})`;
  if (d.type === 'card') return `${d.name} · ${Recall.cardName(it)}`;
  if (it.count > 1) return `${d.name} ×${it.count}`;
  return d.name;
}

// ---------- 상자 (v22): 시체 상자 · 보급 상자 ----------
//  상자 안 물건도 평범한 바닥 아이템(GROUND)이다: it.bx = 상자 key, 위치 = 상자 자리. 물건마다 바닥 모델을 만들지 않고 상자 모델 하나만 보인다
//  key 'd<캐릭터 id>_<목숨>_<번호>[.<테마>]' = 시체 상자(여기서 모델을 만듦 · 이름은 그 캐릭터) · 'a<번호>' = 보급 상자(모델은 08_airdrop.js)
//  같이 하기: 물건을 알릴 때 key 도 같이 보내므로(10_net.js gadd) 다른 기기에도 같은 자리에 같은 상자가 생긴다
//  다 비운 시체 상자는 뚜껑이 열린 채 남는다
const Crates = (() => {
  let scene = null, map = new Map(), seq = 0;
  function dispose() { for (const b of map.values()) if (b.mesh && b.mesh.parent) b.mesh.parent.remove(b.mesh); map = new Map(); }
  function init(sc) { dispose(); scene = sc; }
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function ensure(key, x, y, z) {
    let b = map.get(key); if (b) return b;
    const dead = key[0] === 'd';
    b = { key, dead, x, y, z, items: new Set(), mesh: null, lid: null, name: dead ? '' : '보급 상자', open: 0 };
    if (dead) {
      const cid = parseInt(key.slice(1), 10), ch = CHARS.find((c) => c.id === cid);
      b.name = ch ? ch.name : '';
      if (scene && Models.deathCrate) {
        // v28 UPGRADE 스킨으로 잡으면 key 끝 '.i3' 같은 테마 → 그 총의 테마 상자 (05_models_gupgx.js · 옛 버전은 보통 상자)
        const up = typeof UpgCrate !== 'undefined' ? UpgCrate.make(key) : null, m = up || Models.deathCrate(); m.position.set(x, y, z); m.rotation.y = (hash(key) % 628) / 100; scene.add(m);
        b.mesh = m; b.lid = m.userData.lid; if (up) UpgCrate.spawn(m);
      }
    }
    map.set(key, b); return b;
  }
  function track(it) {
    const b = ensure(it.bx, it.x, it.y, it.z); b.items.add(it); it.box = b;
    if (b.dead) { const n = parseInt(it.bx.slice(it.bx.lastIndexOf('_') + 1), 10); if (n >= seq) seq = n + 1; }   // 이어하기로 되살린 상자 · 다른 기기 상자와 번호가 겹치지 않게
  }
  function untrack(it) { const b = it.box; if (b) b.items.delete(it); }
  // 시체 상자 key: 같은 캐릭터가 리콜로 다시 죽어도 겹치지 않게 목숨·번호를 붙인다 · th = UPGRADE 상자 테마('.i3' 처럼 끝에)
  function newKey(c, th) { return 'd' + c.id + '_' + (c.life || 0) + '_' + (seq++) + (th ? '.' + th : ''); }
  // 매 0.25초 (11_game.js): 멀면 숨기고, 다 비우면 뚜껑을 연다
  function update(cam, far, dt) {
    for (const b of map.values()) {
      if (!b.mesh) continue;
      const d = Math.hypot(b.x - cam.x, b.z - cam.z); b.mesh.visible = d < far;
      if (b.lid && !b.items.size && b.open < 1) { b.open = Math.min(1, b.open + dt * 3); b.lid.rotation.x = -1.9 * smoothstep01(b.open); }
    }
  }
  function label(b) { return b.dead ? `시체 상자${b.name ? ' · ' + b.name : ''}` : b.name; }
  return { init, dispose, ensure, track, untrack, newKey, update, label, get map() { return map; } };
})();

// 루팅 테이블 (지역 등급별)
const LOOT = { // 무기 비중: 무기마다 탄약 2묶음이 같이 생기므로 탄약 단독 비중은 낮춘다 · v22 근접 무기(melee)
  low: [['weapon', 26], ['ammo', 18], ['heal', 20], ['vest', 8], ['helmet', 8], ['bag', 7], ['att', 11], ['throw', 7], ['melee', 4], ['none', 4]],
  mid: [['weapon', 28], ['ammo', 17], ['heal', 18], ['vest', 9], ['helmet', 9], ['bag', 7], ['att', 14], ['throw', 9], ['melee', 3], ['none', 2]],
  high: [['weapon', 29], ['ammo', 15], ['heal', 18], ['vest', 10], ['helmet', 10], ['bag', 7], ['att', 15], ['throw', 10], ['melee', 2], ['none', 2]],
  top: [['weapon', 30], ['ammo', 14], ['heal', 18], ['vest', 11], ['helmet', 10], ['bag', 7], ['att', 16], ['throw', 11], ['melee', 2], ['none', 2]],
};
// v45.3 조준경 말고 다른 부착물 비중 (조준경 합 ~65 : 이것 합 ~100 · 여러 총에 맞는 것이 자주, 산탄총·일부 총 전용은 드물게)
const ATT_TABLE = [['comp', 9], ['brake', 6], ['supp', 5], ['fhide', 7], ['choke', 5], ['extmag', 9], ['qmag', 9], ['eqmag', 4],
  ['grip', 5], ['lgrip', 4], ['tgrip', 4], ['hgrip', 4], ['kgrip', 4], ['agrip', 4], ['sttac', 5], ['sthvy', 5], ['stfold', 5], ['cheek', 6], ['loops', 5]];
// v22 투척 무기·회복·근접 무기 비중
const THROW_TABLE = [['frag', 34], ['smoke', 19], ['impact', 14], ['molotov', 15], ['flash', 10], ['zonegren', 8], ['fwork', 13]];
const HEAL_TABLE = [['bandage', 42], ['firstaid', 27], ['medkit', 7], ['drink', 16], ['pills', 8]];
const MELEE_TABLE = [['knife', 30], ['machete', 24], ['pan', 26], ['crowbar', 20]];
const LVL_TABLE = { low: [[1, 70], [2, 26], [3, 4]], mid: [[1, 50], [2, 40], [3, 10]], high: [[1, 35], [2, 48], [3, 17]], top: [[1, 20], [2, 50], [3, 30]] };
const WEAPON_TABLE = { // 지역 등급별 무기 비중 (v16: 10종 추가 — 흔한 총은 낮은 등급, 강한 총은 높은 등급에 많이)
  low: [['p19', 22], ['vk9', 18], ['s686', 12], ['s12k', 8], ['s1897', 10], ['m416', 8], ['akm', 7], ['m16a4', 6], ['mini14', 4], ['asm', 2], ['tommy', 8], ['bizon', 7], ['vector', 4], ['win94', 6], ['deagle', 6], ['kar98k', 2], ['beryl', 1.5], ['dp28', 1]],
  mid: [['p19', 10], ['vk9', 14], ['s686', 8], ['s12k', 8], ['s1897', 7], ['m416', 15], ['akm', 12], ['m16a4', 9], ['asm', 6], ['aug', 3], ['mini14', 6], ['m24', 1.5], ['m249', 1], ['dbs', 2], ['tommy', 6], ['bizon', 7], ['vector', 6], ['win94', 4], ['deagle', 4], ['kar98k', 4], ['beryl', 4], ['dp28', 3]],
  high: [['p19', 5], ['vk9', 11], ['s686', 6], ['s12k', 7], ['s1897', 5], ['dbs', 4], ['groza', 0.8], ['m416', 17], ['akm', 13], ['m16a4', 9], ['asm', 8], ['aug', 6], ['mini14', 8], ['m24', 3], ['m249', 2], ['tommy', 4], ['bizon', 6], ['vector', 7], ['win94', 3], ['deagle', 4], ['kar98k', 5], ['beryl', 7], ['dp28', 4]],
  top: [['vk9', 8], ['s12k', 5], ['dbs', 5], ['groza', 2], ['m416', 19], ['akm', 14], ['m16a4', 8], ['asm', 9], ['aug', 9], ['mini14', 11], ['m24', 4], ['m249', 3], ['vector', 7], ['bizon', 4], ['kar98k', 5], ['beryl', 9], ['dp28', 4], ['deagle', 2]],
};
// v32 아이템 자리 바로 위에 낮은 가구(침대·탁자 — 0.9m 이하)가 있으면 그 위에 (예전엔 가구 속에 묻혀 안 보이던 아이템)
const lootY = (x, z, y) => { const g = groundAt(x, z, y + 0.3); return g > y + 0.05 && g - y < 0.9 ? g + 0.02 : y; };
function populateLoot(scene) {
  GROUND = []; itemGrid = new Array(IGN * IGN).fill(EMPTY_LIST);
  for (const s of W.lootSpots) {
    const kind = weightedPick(LOOT[s.tier]);
    if (kind === 'none') continue;
    const jx = s.x + rnd(-0.4, 0.4), jz = s.z + rnd(-0.4, 0.4), sy = lootY(jx, jz, s.y);
    if (kind === 'weapon') {
      const id = weightedPick(WEAPON_TABLE[s.tier]);
      spawnItem(scene, id, 1, jx, sy, jz, newWeapon(id, Math.random() < 0.6 ? ITEMS[id].mag : 0));
      const am = ITEMS[id].ammo; spawnItem(scene, am, ITEMS[am].stack, jx + 0.55, sy, jz + 0.2);
      spawnItem(scene, am, ITEMS[am].stack, jx + 0.4, sy, jz - 0.45);
    } else if (kind === 'ammo') { const am = pick(['a556', 'a556', 'a762', 'a762', 'a9', 'a9', 'a12', 'a45']); spawnItem(scene, am, ITEMS[am].stack, jx, sy, jz); }
    else if (kind === 'heal') { const h = weightedPick(HEAL_TABLE); spawnItem(scene, h, h === 'bandage' ? 5 : 1, jx, sy, jz); }
    else if (kind === 'melee') { const m = weightedPick(MELEE_TABLE); spawnItem(scene, m, 1, jx, sy, jz); }
    else if (kind === 'vest' || kind === 'helmet' || kind === 'bag') {
      const lv = weightedPick(LVL_TABLE[s.tier]); const id = (kind === 'helmet' ? 'helm' : kind) + lv;
      spawnItem(scene, id, 1, jx, sy, jz, kind === 'bag' ? { id } : { id, dur: ITEMS[id].dur });
    } else if (kind === 'att') { const a = weightedPick([['reddot', 16], ['holo', 13], ['x2', 11], ['x3', 8], ['x4', 7], ['x6', s.tier === 'low' ? 2 : 5], ['x8', s.tier === 'low' ? 0.6 : s.tier === 'mid' ? 1.2 : 2]].concat(ATT_TABLE)); spawnItem(scene, a, 1, jx, sy, jz); }
    else if (kind === 'throw') { const t = weightedPick(THROW_TABLE); spawnItem(scene, t, 1, jx, sy, jz); }
  }
  // 골드 탄피 주머니: 작은 맵 8개 · 대형 맵 48개 (훈련장·데스매치 맵에는 없음)
  if (W.lootSpots.length && !(MAPS[SETTINGS.map] && (MAPS[SETTINGS.map].training || MAPS[SETTINGS.map].arena))) {
    const n = MAPS[SETTINGS.map].gold || (W.big ? 48 : 8), AMT = { low: [10, 16], mid: [14, 22], high: [20, 30], top: [26, 40] };
    for (let i = 0; i < n; i++) { const s = W.lootSpots[Math.floor(Math.random() * W.lootSpots.length)], A = AMT[s.tier] || AMT.mid; spawnItem(scene, 'gold', Math.round(rnd(A[0], A[1])), s.x + rnd(-0.3, 0.3), s.y, s.z + rnd(-0.3, 0.3)); }
    // v31 플레어건(아주 드물게 — 작은 맵 최대 1 · 대형 맵 최대 3, 각 55%) · 박격포(높은 등급 지역에 드물게 + 박격포탄 4발)
    //  맨 끝에 뽑아 앞 아이템들의 난수 순서는 그대로 (같이 하기는 같은 시드라 모든 기기가 같음)
    const hi = W.lootSpots.filter((s) => s.tier === 'top' || s.tier === 'high'), at = (L) => L[Math.floor(Math.random() * L.length)];
    for (let i = 0, n2 = W.big ? 3 : 1; i < n2; i++) if (Math.random() < 0.55) { const s = at(W.lootSpots); spawnItem(scene, 'flare', 1, s.x + rnd(-0.3, 0.3), s.y, s.z + rnd(-0.3, 0.3), newWeapon('flare', 1)); }
    for (let i = 0, n2 = W.big ? 5 : 1; i < n2; i++) if (Math.random() < 0.5) { const s = at(hi.length ? hi : W.lootSpots); spawnItem(scene, 'mortar', 1, s.x, lootY(s.x, s.z, s.y), s.z, newWeapon('mortar', 0)); spawnItem(scene, 'a60', 4, s.x + 0.6, s.y, s.z + 0.2); }
    for (let i = 0, n2 = W.big ? 18 : 6; i < n2; i++) { const s = at(W.lootSpots), x = s.x + rnd(-0.5, 0.5), z = s.z + rnd(-0.5, 0.5); spawnItem(scene, 'fwork', 2, x, lootY(x, z, s.y), z); }   // v46 새해 폭죽: 표(THROW_TABLE)만으로는 섬에 두어 개뿐이라 묶음으로 더
  }
}

// ---------- 줍기 (플레이어/봇 공용 규칙) ----------
// 줍는 소리 종류
function pickupKind(id) {
  const d = ITEMS[id];
  if (d.type === 'weapon') return d.cls === 'PISTOL' ? 'pistol' : 'gun';
  if (d.type === 'ammo') return id === 'a12' ? 'shell' : 'ammo';
  if (d.type === 'heal') return id === 'bandage' ? 'cloth' : id === 'medkit' ? 'medkit' : 'kit';
  if (d.type === 'boost') return id === 'pills' ? 'pills' : 'can';
  if (d.type === 'gold') return 'ammo';
  if (d.type === 'vest') return 'armor';
  if (id === 'molotov') return 'bottle';
  if (d.type === 'melee') return id === 'pan' ? 'pan' : 'blade';
  return { helmet: 'helmet', bag: 'bag', att: 'att', throw: 'nade' }[d.type] || 'att';
}
// 반환: {ok, msg}. 성공하면 허리를 굽혀 줍는 동작 + 물건별 소리(봇은 가까이 있으면 들린다)
function pickupItem(c, it, scene, opts = {}) {
  const id = it.id, drop = !!it.drop, r = pickupItemRaw(c, it, scene, opts);
  if (r.ok) {
    if (!(opts.auto && c.pickT > PICK_T * 0.4)) c.pickT = PICK_T;   // 자동 줍기로 여러 개를 연달아 주우면 허리를 한 번만 굽힌다
    c.pickId = id;   // v23 1인칭 줍기: 줍는 손에 잠깐 보여 줄 물건
    if (c.isPlayer) { c.lootN = (c.lootN || 0) + 1; if (drop) c.dropN = (c.dropN || 0) + 1; }
    if (c.isPlayer || (G.player && Math.hypot(c.pos.x - G.player.pos.x, c.pos.z - G.player.pos.z) < 22)) Audio.pickup(pickupKind(id), c.pos, c.isPlayer);
  }
  return r;
}
function pickupItemRaw(c, it, scene, opts = {}) {
  if (!it.alive) return { ok: false, msg: '이미 사라진 아이템' };
  const inv = c.inv, d = ITEMS[it.id];
  const dropAt = (id, count, inst) => dropNear(c, id, count, inst);
  if (d.type === 'gold') {
    // 내 캐릭터만 계정에 넣는다 (봇은 줍지 않음, 파티원은 자기 기기에서 처리)
    //  v24 탄피 복사 막기: 계정에 넣은 즉시 이어하기 상태도 저장 — 전에는 5초마다만 저장해, 줍고 곧바로 앱을 끄면 되살린 경기에 주머니가 다시 있었다
    const n = it.count; removeItem(it);
    if (c.isPlayer && roomMatch()) return { ok: true, msg: `${GOLD_NAME} — 초대 방 경기에서는 모이지 않습니다` };
    if (c.isPlayer) { c.goldN = (c.goldN || 0) + 1; c.goldAmt = (c.goldAmt || 0) + n; Eco.found(n); if (Audio.gacha) Audio.gacha('small', 2); try { Resume.save(); } catch (e) { /* */ } }
    return { ok: true, msg: `${GOLD_NAME} +${n}` };
  }
  if (d.type === 'card') {
    // 리콜 카드: 같은 팀만 · 들고 있으면 리콜 타워 단말기에서 등록할 수 있다 (가방과 무관)
    if (!Recall.canTake(c, it)) return { ok: false, msg: '팀원의 리콜 카드만 주울 수 있습니다' };
    const who = it.inst.who, nm = Recall.cardName(it); removeItem(it); (c.cards || (c.cards = [])).push(who); Recall.held(c);
    return { ok: true, msg: Recall.useful(it) ? `${nm}의 리콜 카드 — 지도의 리콜 타워에서 등록하세요` : `${nm}의 리콜 카드 (리콜할 수 없음)` };
  }
  if (d.type === 'weapon') {
    const inst = it.inst || newWeapon(it.id, 0), had = inv.weapons.some(Boolean);
    let slot;
    if (d.slot === 'secondary') slot = 2;
    else if (opts.slot !== undefined) slot = opts.slot;
    else if (!inv.weapons[0]) slot = 0; else if (!inv.weapons[1]) slot = 1;
    else slot = (inv.cur === 0 || inv.cur === 1) ? inv.cur : 0;
    const old = inv.weapons[slot];
    if (old) { // 교체: 기존 무기 장전 탄은 회수 후 버림
      const oa = ITEMS[old.id].ammo, rec = oa ? inv.add(oa, old.mag) : 0; old.mag -= rec;   // 판처파우스트(탄약 없음)는 장전된 채 그대로 버림
      // 부착물 이전: 새 총에 맞고 더 좋은 것 (v45 — 예전에는 빈자리만) · 직접 달아 둔 것은 새 총에 달린 것보다 먼저, 손댄 표시도 따라간다
      for (const k in old.att) {
        const a = old.att[k]; if (!a || !attFits(a, inst.id)) continue;
        const mine = c.isPlayer && attLocked(old, k); if (!mine && attScore(a, inst.id) <= attScoreOf(inst, k)) continue;
        old.att[k] = inst.att[k] && attFits(inst.att[k], old.id) ? inst.att[k] : null; if (inst.att[k] && !old.att[k]) dropAt(inst.att[k], 1);
        inst.att[k] = a; if (mine) attLock(inst, k);
      }
      if (old.mag > inv.magSize(old)) old.mag = inv.magSize(old);
      dropAt(old.id, 1, old);
    }
    inv.weapons[slot] = inst; removeItem(it); trimMag(c, inst);
    if (autoFitOn(c)) autoFit(c);   // v45 가방에 있던 부착물 중 이 총에 맞는 것
    // v23 자동 줍기로 두 번째 총을 주우면 손에 든 것은 그대로 (총이 하나도 없었을 때만 바로 든다)
    if (!(opts.auto && had && inv.cur !== slot) && (inv.cur < 0 || inv.cur === slot || !old)) { inv.cur = slot; c.equipT = 0.6; c.reloadT = 0; c.cycle = null; if (c.isPlayer) setTimeout(() => Audio.mech('equip', null, it.id, true), 260); }
    c.setVisibleGear();
    return { ok: true, msg: d.name + (old ? ` 획득 (${ITEMS[old.id].name.split(' ')[0]} 버림)` : ' 획득'), slot, old: old ? old.id : null };
  }
  if (d.type === 'melee') {
    // v22 근접 무기는 하나만: 이미 있으면 바꿔 들고 헌 것은 발밑에 버림. 총을 들고 있지 않으면 바로 든다
    const old = inv.melee; inv.melee = it.id; removeItem(it);
    if (old) dropAt(old, 1);
    if (!c.weapon) {
      c.equipT = Math.max(c.equipT, 0.35); c.swing = null;
      if (old && c.ka) c.ka.held = false;   // v23 들고 있던 근접 무기를 다른 것(같은 것)으로 바꿔 주워도 꺼내는 동작을 다시 (근접 무기 스킨 전용 동작)
      if (c.isPlayer && !(KAnim.ownDraw(c, it.id) && !c.veh)) setTimeout(() => Audio.melee('draw', it.id, null, true), 120);   // v23 전용 꺼내는 소리가 있는 스킨은 그 소리
    }
    c.setVisibleGear();
    return { ok: true, msg: d.name + (old ? ` 획득 (${ITEMS[old].name} 버림)` : ' 획득') };
  }
  if (d.type === 'vest' || d.type === 'helmet' || d.type === 'bag') {
    const old = inv.gear[d.type];
    if (old && d.type === 'bag' && ITEMS[old.id].cap > d.cap && inv.weight() > d.cap) return { ok: false, msg: '가방을 바꾸면 소지품이 넘칩니다' };
    if (old) dropAt(old.id, 1, old);
    inv.gear[d.type] = it.inst || { id: it.id, dur: d.dur };
    removeItem(it); c.setVisibleGear();
    return { ok: true, msg: d.name + ' 장착' };
  }
  if (d.type === 'att' && !opts.bag && autoFitOn(c)) {   // v45 더 좋아지는 총에 바로 단다 (빈자리 · 더 알맞은 것 · 손댄 자리는 건드리지 않음 — autoFit)
    const r = autoFit(c, it.id);
    if (r.used) {
      if (it.count > 1) { it.count--; if (G.net) Net.itemCount(it); } else removeItem(it);
      const on = r.ch.find((h) => h.id === it.id) || r.ch[0], out = r.ch.filter((h) => h !== on && h.id).map((h) => `${ITEMS[h.id].name} → ${ITEMS[inv.weapons[h.w].id].name.split(' ')[0]}`);
      return { ok: true, fit: r.ch, msg: `${d.name} → ${ITEMS[inv.weapons[on.w].id].name}${out.length ? ' · ' + out.join(' · ') : on.old && inv.count(on.old) ? ` (${ITEMS[on.old].name}은(는) 가방에)` : ''}` };
    }
  }
  // 소모품/탄약/여분 부착물 (opts.max: 이만큼만 — 자동 줍기)
  const n = inv.add(it.id, opts.max !== undefined ? Math.min(it.count, opts.max) : it.count);
  if (n <= 0) return { ok: false, msg: '가방 공간이 부족합니다' };
  if (opts.bag && d.type === 'att' && c.isPlayer) (inv.keep || (inv.keep = {}))[it.id] = 1;   // 가방에만 넣은 것도 자동으로 달지 않음
  it.count -= n;
  if (it.count <= 0) removeItem(it); else if (G.net) Net.itemCount(it);
  const only = d.type === 'att' && d.only && !inv.weapons.some((w) => w && attFits(it.id, w.id)) ? ' — ' + attOnlyText(it.id) : '';   // v37.93 8배율: 맞는 총이 없으면 알려 줌
  return { ok: true, msg: `${d.name} ${n > 1 ? '×' + n : ''} 획득${it.count > 0 ? ' (일부)' : ''}${only}` };
}
function dropFromInventory(c, scene, what) {
  const inv = c.inv, put = (id, n, inst) => dropNear(c, id, n, inst);
  if (what.weapon !== undefined) {
    const wi = inv.weapons[what.weapon]; if (!wi) return;
    inv.weapons[what.weapon] = null;
    put(wi.id, 1, wi);
    // 버린 총의 볼트·펌프 동작이 다른 총으로 이어지지 않게 · v45 다음 총을 꺼내는 동작과 소리 (예전엔 곧바로 손에 나타남)
    if (inv.cur === what.weapon) {
      inv.cur = inv.weapons.findIndex(Boolean); c.cycle = null; c.reloadT = 0; c.aiming = false; c.burstQ = 0; c.equipT = inv.cur >= 0 ? 0.6 : 0.35;
      if (c.isPlayer && inv.cur >= 0) Audio.mech('equip', null, inv.weapons[inv.cur].id, true); else if (c.isPlayer && inv.melee) Audio.melee('draw', inv.melee, null, true);
    }
  } else if (what.melee) {
    if (!inv.melee) return; put(inv.melee, 1); inv.melee = null; c.swing = null;
  } else if (what.gear) {
    const g = inv.gear[what.gear]; if (!g) return;
    if (what.gear === 'bag' && inv.weight() > BASE_CAP) return { ok: false, msg: '가방을 벗기 전에 짐을 줄이세요' };
    inv.gear[what.gear] = null; put(g.id, 1, g);
  } else if (what.item) {
    const n = inv.take(what.item, what.count || inv.count(what.item));
    if (n > 0) put(what.item, n);
  } else if (what.att) {
    return attOff(c, what.att.w, what.att.slot, what.att.ground);
  }
  c.setVisibleGear();
  return { ok: true };
}
// ---------- 자동 줍기 규칙 (v22 · 09_player.js autoPickup 이 쓴다) ----------
//  총: 빈 주무기 칸이 있으면 (v23 — 첫 총도, 두 번째 총도. 들고 있는 것과 같은 총은 또 줍지 않음) · 아무 총도 없으면 권총도
//  탄: 가진 총에 맞는 것만 (총을 바꾸면 줍는 탄도 바뀜) · 투척 무기: 종류마다 2개 · 근접 무기: 없으면 1개
//  회복: 붕대 5 · 드링크 2 · 구급상자 3 · 의료 키트 3 · 진통제 3
//  v23 헬멧·조끼·가방: 없거나 더 높은 레벨
//  v45 부착물: 가진 총 중에 달 수 있고, 그 총이 지금보다 좋아질 때만 (총을 바꾸면 조건도 바뀜) · 직접 달거나 뗀 자리(손댄 자리)는 채우려 하지 않음
const AUTO_KEEP = { bandage: 5, drink: 2, firstaid: 3, medkit: 3, pills: 3 }, AUTO_THROW = 2;
const AUTO_AMMO = { a556: 180, a762: 150, a9: 150, a45: 120, a12: 40, a300: 30, a50: 20 };
// 헬멧·조끼·가방이 지금 것보다 나은가: 없으면 무엇이든 · 더 높은 레벨(헬멧·조끼는 내구도 25% 이상) · 같은 레벨이면 내구도가 40%p 이상 많을 때
const durF = (g, d) => (g && g.dur !== undefined && d.dur ? g.dur / d.dur : 1);
function gearBetter(c, it) {
  const d = ITEMS[it.id], g = c.inv.gear[d.type]; if (!g) return true;
  const gd = ITEMS[g.id]; if (!gd) return true;
  if (d.type === 'bag') return d.lvl > gd.lvl;
  const nf = durF(it.inst, d);
  return d.lvl > gd.lvl ? nf >= 0.25 : d.lvl === gd.lvl && nf - durF(g, gd) >= 0.4;
}
// 몇 개 주울지 (0 = 안 주움)
function autoWant(c, it) {
  const inv = c.inv, d = ITEMS[it.id]; if (!d) return 0;
  switch (d.type) {
    case 'weapon': {
      if (d.rocket || d.lob) return 0;   // 로켓·플레어건·박격포는 자동으로 줍지 않음
      const W = inv.weapons; if (d.slot === 'secondary') return W.some(Boolean) ? 0 : 1;
      if (W[0] && W[1]) return 0; const has = W[0] || W[1];
      return has && has.id === it.id ? 0 : 1;
    }
    case 'ammo': return inv.weapons.some((w) => w && ITEMS[w.id].ammo === it.id) ? Math.max(0, (AUTO_AMMO[it.id] || 60) - inv.count(it.id)) : 0;
    case 'throw': return Math.max(0, AUTO_THROW - inv.count(it.id));
    case 'melee': return inv.melee ? 0 : 1;
    case 'heal': case 'boost': return Math.max(0, (AUTO_KEEP[it.id] || 0) - inv.count(it.id));
    case 'vest': case 'helmet': case 'bag': return gearBetter(c, it) ? 1 : 0;
    case 'att': return attBetter(c, it.id) >= 0 && (autoFitOn(c) || (!inv.count(it.id) && inv.room(it.id) > 0)) ? 1 : 0;   // 자동 장착을 끄면 가방에 하나까지
    case 'gold': return it.count;
    case 'card': return Recall.canTake(c, it) ? 1 : 0;
  }
  return 0;
}
// 줍는 순서 (클수록 먼저): 총(좋은 총부터) > 리콜 카드·골드 > 조끼·헬멧·가방(높은 레벨부터) > 근접 무기 > 탄 > 부착물 > 회복 > 투척
function autoRank(it) { const d = ITEMS[it.id]; return d.type === 'weapon' ? 100 + weaponScore(it.inst || newWeapon(it.id)) : ({ card: 90, gold: 85, vest: 72, helmet: 71, bag: 70, melee: 60, ammo: 50, att: 45, heal: 40, boost: 38, throw: 30 }[d.type] || 0) + (d.lvl || 0); }
// 노란색 표시 = 주워야 할 것: 자동으로 줍는 것 + 지금보다 좋은 장비 (헬멧·조끼·가방 레벨 · 빈 주무기 칸 · 더 좋은 총 · 비어 있는 부착물 자리 · 더 높은 배율)
function lootWant(c, it) {
  const inv = c.inv, d = ITEMS[it.id]; if (!d) return false;
  if (autoWant(c, it) > 0 && (d.type === 'weapon' || d.type === 'melee' || d.type === 'gold' || d.type === 'card' || d.type === 'vest' || d.type === 'helmet' || d.type === 'bag' || d.type === 'att' || inv.room(it.id) > 0)) return true;
  if (d.type === 'vest' || d.type === 'helmet' || d.type === 'bag') return false;
  if (d.type === 'weapon' && !d.rocket) {
    if (d.slot === 'secondary') return !inv.weapons[2];
    const a = inv.weapons[0], b = inv.weapons[1]; if (!a || !b) return !((a || b) && (a || b).id === it.id);
    return weaponScore(it.inst || newWeapon(it.id)) > Math.min(weaponScore(a), weaponScore(b)) + 10;
  }
  return false;   // v45 부착물은 autoWant 와 같은 규칙 (지금보다 좋아질 때만)
}
const gunShort = (id) => (id === 'mortar' || id === 'pzf' || id === 'flare' ? ITEMS[id].name : ITEMS[id].name.replace(/ (돌격소총|기관단총|지정사수소총|저격소총|대물저격소총|산탄총|경기관총|권총|레버액션 소총)$/, '').replace(' Abakan', ''));
// v45 줍기 목록에 붙는 짧은 설명 { t: 글자, k: 'up' 지금보다 좋아짐 · 'sw' 바꿔 듦 · 'no' 쓸 곳 없음 · '' }
function lootHint(c, it) {
  const inv = c.inv, d = ITEMS[it.id], W = inv.weapons, sn = (i) => gunShort(W[i].id);
  switch (d.type) {
    case 'att': {
      const i = autoFitOn(c) ? attBetter(c, it.id) : -1; if (i >= 0) return { t: '→ ' + sn(i) + (W[i].att[d.slot] ? ' (더 좋음)' : ''), k: 'up' };
      return W.some((w) => w && attFits(it.id, w.id)) ? { t: '배낭으로', k: '' } : { t: d.only ? attOnlyText(it.id, true) : '맞는 총 없음', k: 'no' };
    }
    case 'weapon': { if (d.slot === 'secondary') return W[2] ? { t: '↔ ' + sn(2), k: 'sw' } : { t: '', k: '' }; if (!W[0] || !W[1]) return { t: `${W[0] ? 2 : 1}번 칸으로`, k: 'up' }; return { t: '↔ ' + sn(inv.cur === 1 ? 1 : 0), k: 'sw' }; }
    case 'ammo': { const u = [0, 1, 2].filter((i) => W[i] && ITEMS[W[i].id].ammo === it.id); return u.length ? { t: u.map(sn).join(' · '), k: '' } : { t: '맞는 총 없음', k: 'no' }; }
    case 'vest': case 'helmet': case 'bag': { const g = inv.gear[d.type]; if (!g) return { t: '', k: 'up' }; return gearBetter(c, it) ? { t: `Lv${ITEMS[g.id].lvl} → Lv${d.lvl}`, k: 'up' } : { t: '지금 것이 나음', k: 'no' }; }
    case 'melee': return inv.melee ? { t: '↔ ' + ITEMS[inv.melee].name, k: 'sw' } : { t: '', k: '' };
  }
  return { t: '', k: '' };
}
// 가방의 부착물을 손으로 달기: 든 총부터, 맞는 첫 총에
function attachFromBag(c, attId) {
  const inv = c.inv;
  for (const i of [inv.cur, 0, 1, 2]) {
    const wi = i >= 0 && inv.weapons[i]; if (wi && attFits(attId, wi.id)) return attMount(c, i, attId).ok;
  }
  return false;
}

