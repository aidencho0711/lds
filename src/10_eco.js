// ============================================================
// 10_eco.js — 상점 경제: 재화 · 보유 스킨 · 뽑기 확률 · 교환소 · 미션 · 출석 보상
//  · 재화 '골드 탄피': 뽑기(레어 등급으로 나옴) · 배틀로얄 경기 중 주운 골드 탄피 주머니 · 미션 · 출석 보상
//  · '차량 교환 코인': 차량 뽑기(높은 확률) · 출석 6일째 → 교환소에서 차량 스킨과 바꿈
//  · '총기 교환 코인': 총기 상자 2종(70%) → 교환소에서 총기 스킨과 바꿈 (v17)
//  · 저장: STATS.eco(재화·미션·출석) · STATS.skins(옷) · STATS.vskins(차량) · STATS.gskins(총기) → 로그인하면 서버(player_data.stats)에 함께 저장
//    장착: SETTINGS.vlook(차종별) · SETTINGS.glook(총마다) · SETTINGS.gshow(로비 캐릭터가 드는 총)
//  · 여러 기기: 서버에 다른 기기가 쓴 기록이 있으면 '마지막 동기화 이후 바뀐 양'만 더해 합친다 (mergeStats)
//    → 한 기기에서 쓴 재화가 다른 기기의 옛 기록 때문에 되살아나거나, 얻은 스킨이 사라지지 않는다
//  · 확률은 상자마다 공개(상점 '확률' 버튼). 무작위는 이 기기에서 뽑는다(실제 돈 결제가 없는 게임 재화)
// ============================================================
const GOLD_NAME = '골드 탄피', COIN_NAME = '차량 교환 코인', GCOIN_NAME = '총기 교환 코인';
// 상점 진열 순서 = 이 순서 (총기 상자 → 옷 상자 → 차량)
const BOXES = {
  // v46 첫 해 상자: 새해 모음 — EXCLUSIVE 옷 세 벌(일곱 점이 통째로) · 옷·장비·근접 무기·총기·차량 (확률은 크리스마스 상자와 같은 XMAS_P · 스킨은 *_ny.js)
  ny27: { name: '첫 해 상자', theme: '새해 옷 · 헬멧 · 가방 · 근접 무기 · 총기 · 차량 스킨 — EXCLUSIVE 옷은 일곱 점 한 벌이 통째로', cost: 300, accent: '#ffb84a', hex: 0xc2242c, isNew: true, ny: true },
  // v28.9 공방 금고: UPGRADE 총기 스킨 5종(rar 9 · v42.7 Win94 · AWM) + EPSILON EVOLUTION 재화·재료 (확률은 FORGE_P · 보증은 FORGE_PITY). gun 은 붙이지 않음(총기 교환 코인·교환소와 무관)
  // v30 로비 상자: 로비 화면 4종(꽃잎 정원 · 네온 옥상 · 오로라 빙원 · 용암 요새 — 10_lobbies.js) + 골드 탄피 (확률은 LOBBY_P). 이미 가진 로비는 골드 탄피로
  // v31 중화기 상자: 박격포·플레어건 총기 스킨 + BRDM 차량 스킨 (확률은 HV_P) · 이미 가진 총기 스킨은 골드 탄피, 차량 스킨은 차량 교환 코인으로 돌려받음
  hv: { name: '중화기 상자', theme: '박격포·플레어건 총기 스킨 · BRDM 장갑차 스킨', cost: 300, accent: '#ff7a2e', hex: 0x4f5a2a, isNew: true, hv: true },
  lobby: { name: '로비 상자', theme: '로비 화면 4종 · 골드 탄피', cost: 300, accent: '#7ad8ff', hex: 0x2a6f9a, isNew: true, lobby: true },
  forge: { name: '공방 금고', theme: 'UPGRADE 총기 스킨 5종 · 에보 코어 · 업그레이드 재료', cost: 500, accent: '#e6cf9a', hex: 0x8a6d2e, isNew: true, forge: true },
  // v26 폭풍과 불씨: 두 테마 라인(⚡ 폭풍선 · 🔥 불씨 공방) — 투척 무기·회복 아이템·총기·근접 무기 스킨을 섞음 (확률은 SS_P)
  ss: { name: '폭풍과 불씨 상자', theme: '폭풍선·불씨 공방 투척 무기·회복 아이템·총기·근접 무기 스킨', cost: 300, accent: '#ff9a4a', hex: 0x35507a, isNew: true, mix: true },
  // v20 크리스마스: 겨울 테마 옷·총기·차량 스킨 + EXCLUSIVE (확률은 XMAS_P)
  //  v46 closed = 판매 종료(리미티드): 열 수 없고(Eco.pull) 이 상자의 스킨은 오늘의 스킨 · 보상 · 교환 어디에서도 나오지 않음(limitedSkin) — 상점에는 잠긴 카드로 남아 내용물 · 그때의 확률만 봄. 가진 스킨 · 번호 · 단계 · 킬 로그는 그대로
  xmas: { name: '크리스마스 상자', theme: '2026 크리스마스 한정 — 판매가 끝나 다시 나오지 않습니다', cost: 300, accent: '#e8384a', hex: 0xc8202e, xmas: true, closed: '판매 종료', limited: 'LIMITED 2026' },
  g1: { name: '아스널 상자', theme: '전술 테마 총기 스킨', cost: 200, accent: '#d9a441', hex: 0x8a6a2a, gun: true, isNew: true },
  g2: { name: '네온 상자', theme: '사이버 테마 총기 스킨', cost: 200, accent: '#ff3d9a', hex: 0xd0307a, gun: true, isNew: true },
  br: { name: '배틀로얄 상자', theme: '전장 테마 옷·헬멧·가방·근접 무기', cost: 100, accent: '#9db35e', hex: 0x6f8a3a },
  sp: { name: '스페셜 상자', theme: '스트리트 테마 옷·헬멧·가방·근접 무기', cost: 100, accent: '#ff6fb0', hex: 0xd0457f },
  sup: { name: '보급 상자', theme: '엘리트 테마 옷·헬멧·가방·근접 무기', cost: 100, accent: '#f0a43a', hex: 0xd07a1e },
  eps: { name: '엡실론 금고', theme: 'EPSILON 총기 스킨 9종 · 엡실론 차량 21종 · 울트라레어 이하 총기 스킨', cost: 600, accent: '#c084fc', hex: 0x7a3cff, gun: true, isNew: true, eps: true },
  veh: { name: '차량 뽑기', theme: '교환 코인 · 차량 스킨', cost: 200, accent: '#46c8ff', hex: 0x2a8ac0 },
};
const boxClosed = (b) => !!(b && BOXES[b] && BOXES[b].closed);
const limitedSkin = (d) => !!d && boxClosed(d.box);   // 판매가 끝난 상자의 스킨 (옷 · 총기 · 차량 정의) — 새로 얻을 수 없음
// v46 한 벌로 나오는 옷: 대표(lead) 옷 id → 그 벌의 모든 옷 id (04_skins_ny.js set · lead) — 상자 · 오늘의 스킨 · 보상에는 대표만 나오고, 받으면 모두 들어옴
const SKIN_SET = (() => { const o = {}, K = Body.SKINS; for (const id of Object.keys(K)) if (K[id].set && K[id].lead) o[id] = [id, ...Object.keys(K).filter((k) => k !== id && K[k].set === K[id].set)]; return o; })();
const setPart = (d) => !!(d && d.set && !d.lead);   // 한 벌에 딸린 옷 (따로 나오지 않음)
const BOX_TIER_P = [45, 25, 18, 8, 3.2, 0.8];                 // 옷 상자의 레어도별 확률(%) — 2번(레어)은 골드 탄피
const BOX_GOLD = [[30, 9], [60, 6], [150, 2.5], [500, 0.5]];   // 상자 속 골드 탄피 [양, %] (합 18%)
const DUP_GOLD = [10, 20, 0, 60, 150, 400, 0, 0, 3000];         // 이미 가진 옷이 나오면 레어도별 골드 탄피 환급 (8 = EXCLUSIVE)
// 크리스마스 상자(판매 종료) · 첫 해 상자: 골드 탄피 [양, %] + 레어도별 합(%) — 같은 레어도 안에서 옷·총기·차량이 똑같이 나눔 (합 100%)
const HV_P = { gold: [[50, 40], [150, 22], [500, 7], [1500, 2]], 1: 11, 3: 9, 4: 5.5, 5: 2.6, 7: 0, 8: 0.9 };   // v31 중화기 상자: 골드 탄피 71% · 희귀 11 · 초희귀 9 · 슈퍼레어 5.5 · 울트라레어 2.6 · EXCLUSIVE 0.9
const XMAS_P = { gold: [[300, 9], [1000, 4], [3000, 1.5]], 0: 27, 1: 24, 3: 17, 4: 10.5, 5: 5, 8: 2 };
// v26 폭풍과 불씨 상자: 골드 탄피 [양, %] + 레어도별 합(%) — 같은 레어도 안에서 투척·회복·총기·근접이 똑같이 나눔 (합 100%)
const SS_P = { gold: [[50, 42], [150, 25], [500, 9], [1500, 2]], 4: 16, 5: 6 };
// v30 로비 상자: 골드 탄피 [양, %] + 로비 화면 레어도별 합(%) — 같은 레어도 안에서 똑같이 나눔 (합 100%) · 중복 환급은 LOBBY_DUP
const LOBBY_P = { gold: [[60, 38], [150, 26], [500, 9], [1500, 2]], 3: 13, 4: 9, 5: 3 }, LOBBY_DUP = { 3: 120, 4: 300, 5: 800 };
const VEH_COINS = [[3, 55], [5, 25], [10, 10], [20, 2]];        // 차량 뽑기 코인 [개수, %] (합 92%)
const VEH_SKIN_P = { 3: 5.5, 4: 2, 5: 0.5 };                    // 차량 뽑기 스킨 레어도별 합(%) — 같은 레어도 안에서 똑같이 나눔
const GUN_COINS = [[3, 40], [5, 20], [10, 8], [20, 2]];         // 총기 상자 코인 [개수, %] (합 70%)
const GBOX_TIER_P = { 1: 18, 3: 8, 4: 3.2, 5: 0.8 };            // 총기 상자 스킨 레어도별 합(%) (합 30%) — 같은 레어도 안에서 똑같이 나눔
const GSKIN_PRICE = { 1: 10, 3: 25, 4: 50, 5: 120, 7: 1000 };   // 교환소 가격(총기 교환 코인) · 7 = 엡실론(1,000). 총기 상자에서 중복이면 절반을 코인으로 돌려받음
const EPS_COINS = [[5, 38.3], [10, 20], [20, 8], [40, 2]];      // 엡실론 금고 코인 [개수, %] (합 68.3% — v41 엡실론 차량 2종을 더하며 0.2%, v41.6 765LT SPIDER 로 0.1%, v41.7 실제 차 여섯으로 0.6%, v42.5 실제 차 여덟으로 0.8% 덜어 냄 · 합이 100 을 넘으면 끝 항목이 안 나옴)
const EPS_VEH_P = 0.1;                                          // 엡실론 금고: 엡실론 차량 한 종의 확률(%) — 21종(IMPERIAL X-01 · AURELION GT · TITAN VANGUARD · SOVEREIGN ECLIPSE · v41 ARDENTE RS(v42.5 URUS) · FULMINE R · v41.6 765LT SPIDER · v41.7 CHIRON · P1 GTR · SESTO ELEMENTO · CC850 · GEMERA · REVUELTO · v42.5 COUNTACH LPI 800-4 · COUNTACH SE · GALLARDO · GALLARDO DRIFT · CORVETTE C8 · GHOST · 911 TURBO · CYBERTRUCK)
const EPS_TIER_P = { 3: 16.3, 4: 9, 5: 3.4, 7: 0.9 };              // 엡실론 금고 스킨 레어도별 합(%) — 엡실론 9종이 0.9% 를 똑같이 나눔(각 0.1% · v21 EVENT HORIZON 추가, 초희귀 16.4 → 16.3) · 나머지는 아스널·네온 상자 스킨
// v28.9 공방 금고: UPGRADE 스킨 하나마다 upg% (5종 2.5% — v42.7 저격 둘을 더하며 에보 코어 60 칸에서 1% 덜어 냄) + 재화·재료 [id, 개수, 표시 등급, %] (합 100%)
//  · 보증: UPGRADE 스킨 없이 FORGE_PITY 번째가 되면 그 한 번은 반드시 UPGRADE 스킨(가지지 않은 것 먼저) — 횟수는 STATS.eco.fp (UPGRADE 스킨이 나오면 0)
//  · 이미 가진 UPGRADE 스킨이 나오면 FORGE_DUP(재료)로 바꿔 줌. 나온 스킨은 LEVEL 0 부터 (공방소 › UPGRADE LAB 에서 재료로 올림 — 10_evo_gun.js 비용)
const FORGE_P = { upg: 0.5, rows: [['prism', 1, 5, 4.5], ['prism', 2, 5, 1], ['flux', 2, 4, 11], ['flux', 4, 4, 4], ['evc', 150, 3, 14], ['evc', 400, 3, 4], ['evc', 60, 2, 23], ['alloy', 4, 2, 12], ['carbon', 4, 2, 12], ['photon', 4, 2, 12]] };
const FORGE_PITY = 100, FORGE_DUP = [{ id: 'prism', n: 3 }, { id: 'evc', n: 300 }];
// v30.1 오늘의 스킨 (상점 › 오늘의 스킨): 1시간마다 3칸 — 칸마다 레어도 확률(%) [낮은 칸 · 가운데 칸 · 높은 칸]. 가지지 않은 것 중에서, 칸마다 종류(옷 · 장비 · 근접 · 투척·회복 · 총기 · 차량)가 겹치지 않게
//  · 값은 골드 탄피 또는 공방 재료 — 레어도별 값(DS_GOLD · DS_MAT) × 종류 배율(DS_KIND). 'c' = 그 종류의 일반 재료 (옷·장비 카본 위브 · 총기·근접·차량 리퀴드 합금 · 투척·회복 포톤 렌즈)
//  · 재설정: 골드 탄피로 지금 3칸을 새로 — 할 때마다 DS_ROLL 다음 값, 첫 재설정 DS_RESET(6시간) 뒤 처음 값으로. 상태는 STATS.eco.ds { h 시각(시간 단위), s 이번 시간 재설정 수, o 3칸, b 산 것, n 재설정 횟수, t 첫 재설정 시각 }
//  · 패스 한정 · 기본 · 테스터 스킨과 UPGRADE 총기의 LEVEL 단계는 나오지 않음
const DS_TIER = [{ 0: 45, 1: 55 }, { 3: 60, 4: 40 }, { 5: 76, 7: 9, 8: 9, 9: 6 }];
const DS_SLOT = ['낮은 칸', '가운데 칸', '높은 칸'];
const DS_GOLD = { 0: 200, 1: 400, 3: 1200, 4: 3000, 5: 8000, 7: 60000, 8: 45000, 9: 80000 };
const DS_MAT = { 0: [['c', 4]], 1: [['c', 8]], 3: [['c', 12], ['flux', 1]], 4: [['flux', 4]], 5: [['flux', 6], ['prism', 2]], 7: [['flux', 12], ['prism', 18]], 8: [['flux', 10], ['prism', 14]], 9: [['flux', 16], ['prism', 24]] };
const DS_KIND = { wear: [1, 'carbon', '옷'], gear: [1, 'carbon', '장비'], melee: [1.1, 'alloy', '근접 무기'], item: [0.9, 'photon', '투척·회복'], gun: [1.25, 'alloy', '총기'], veh: [1.5, 'alloy', '차량'] };
const DS_ROLL = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600], DS_RESET = 6 * 3600e3;
// v46 새해 출석: 12월 31일 ~ 1월 31일 사이 서로 다른 날 7번 (이어지지 않아도 됨) · 7일째 = 칭호 「2027 첫 해」
const NY_ATT = { from: '2026-12-31', to: '2027-01-31', title: '2027 첫 해', days: [{ gold: 300 }, { coin: 3 }, { gold: 500 }, { coin: 5 }, { gold: 800 }, { coin: 8 }, { gold: 2027, ti: 1 }] };
const ATTEND = [{ gold: 50 }, { gold: 50 }, { gold: 100 }, { gold: 50 }, { gold: 100 }, { coin: 3 }, { gold: 300 }];
const WELCOME_GOLD = 1000;
// 미션: key = 경기에서 세는 값. 일일 미션은 날마다 4개(겹치는 key 없이), 주간 미션은 4개 고정
const QUESTS = {
  d_play: { name: '배틀로얄 1판 완료', goal: 1, key: 'play', gold: 30 },
  d_play3: { name: '배틀로얄 3판 완료', goal: 3, key: 'play', gold: 60 },
  d_kill5: { name: '적 5명 처치', goal: 5, key: 'kill', gold: 40 },
  d_head3: { name: '헤드샷 3번 맞히기', goal: 3, key: 'head', gold: 30 },
  d_dmg500: { name: '피해 500 주기', goal: 500, key: 'dmg', gold: 40 },
  d_top10: { name: '10위 안에 들기', goal: 1, key: 'top10', gold: 40 },
  d_drive: { name: '차량으로 2km 이동', goal: 2000, key: 'drive', gold: 30, unit: 'm' },
  d_loot: { name: '아이템 30개 줍기', goal: 30, key: 'loot', gold: 20 },
  d_heal: { name: '회복 아이템 5번 사용', goal: 5, key: 'heal', gold: 20 },
  d_surv: { name: '한 판에서 10분 생존', goal: 600, key: 'surv', gold: 30, unit: 's', max: true },
  d_gold: { name: '골드 탄피 주머니 찾기', goal: 1, key: 'goldFind', gold: 20 },
  d_drop: { name: '보급품 상자에서 아이템 줍기', goal: 1, key: 'drop', gold: 40 },
};
const WEEKLY = {
  w_play10: { name: '배틀로얄 10판 완료', goal: 10, key: 'play', gold: 150 },
  w_kill30: { name: '적 30명 처치', goal: 30, key: 'kill', gold: 150 },
  w_win: { name: '우승 1번', goal: 1, key: 'win', gold: 200 },
  w_pull5: { name: '상점 상자 5번 뽑기', goal: 5, key: 'pull', gold: 100 },
};
const DAILY_BONUS = 50;   // 일일 미션 4개를 모두 받으면
// ---------- 골드 탄피 이벤트 (v20, 상점 → 이벤트) — 날마다·주마다 돌아오는 상시 이벤트 ----------
//  rush: 하루 한 번 무료 · lucky: 4시간마다 무료 행운 상자(무작위) · match: 배틀로얄 한 판 끝날 때 자동(하루 6판까지)
//  week: 이번 주 판수 3·7·12판 달성 보상 · bounty: 이번 주 처치 10명마다(주 5번까지)
const GOLD_EV = {
  rush: 200,
  lucky: { gap: 4 * 3600e3, table: [[50, 40], [100, 30], [200, 18], [500, 9], [1000, 3]] },
  match: { max: 6, base: 30, kill: 10, top10: 40, win: 150 },
  week: [[3, 300], [7, 600], [12, 1200]],
  bounty: { per: 10, gold: 150, max: 5 },
};

// ---------- 배틀패스 (v20) ----------
//  · 누구나 기본 패스(무료 보상 줄)를 가진다. '배틀패스 플러스'는 골드 탄피로 사면 같은 단계의 플러스 보상 줄이 함께 열린다
//    (단계는 하나 — 무료·플러스가 같이 오른다. 플러스를 나중에 사도 이미 지난 단계의 플러스 보상이 한꺼번에 들어온다)
//  · 단계는 패스 경험치로 오른다: 상자 뽑기 · 배틀로얄 한 판 완료 · 처치 · 10위 안 · 우승 · 판수 누적(5판마다) · 데스매치
//  · 단계가 오르면 그 단계 보상이 바로 들어온다(받기 버튼 없음). 저장: STATS.eco.bp = { s 시즌, xp, m 판수, lv 무료 지급 단계, lp 플러스 지급 단계, plus }
const BP = { season: 2, name: 'SEASON 2 · AFTERGLOW', theme: '잔광 — 해가 진 뒤 하늘에 남은 빛', max: 50, per: 100, plusCost: 20000,
  xp: { pull: 10, play: 20, kill: 5, killMax: 20, top10: 15, win: 60, every: 5, everyXp: 50, dm: 8, dmKill: 1, dmWin: 12 } };
//  칭호: 시즌 1 것(선발대 · 시즌 1 정복자)은 이미 얻은 사람에게 그대로 남는다 · 패스 플러스는 시즌마다 다시 들어와도 같은 칭호
const BP_TITLES = { bp_run: '선발대', bp_plus: '패스 플러스', bp_s1: '시즌 1 정복자', bp_run2: '잔광 주자', bp_s2: '시즌 2 정복자' };
//  v29 시즌 2 패스 한정 스킨 — box 'bp2' (상자·교환소·랭크 보상에 없음 · 이 패스에서만). 단계 → 스킨 id
const BP_SKINS = {
  free: { 10: 'smoke_bp2_dusk', 25: 'knife_bp2_dusk', 30: 'aid_bp2_dusk', 40: 's2_mg3_ember' },
  plus: { 5: 'frag_bp2_dusk', 10: 's2_s1897_dusk', 15: 'drink_bp2_dusk', 20: 's2_asm_horizon', 30: 's2_mini14_lantern', 35: 'pan_bp2_lantern', 40: 's2_m249_afterglow', 50: 's2_beryl_afterglow' },
};
const bpLimited = (d) => !!d && d.box === 'bp2';   // 패스 한정 스킨인가 (GSKINS · Body.SKINS 항목)
// 단계 보상 하나를 스킨 보상으로 (스킨이 아직 없으면 — 빌드가 빠졌을 때 — 골드 탄피로)
function bpSkin(id, fb) {
  if (typeof GSKINS !== 'undefined' && GSKINS[id]) return { k: 'gskin', id, rar: GSKINS[id].rar };
  if (Body.SKINS[id]) return { k: 'skin', id, rar: Body.SKINS[id].rar };
  return fb;
}
// 단계별 보상.  k: gold·coin·gcoin = 재화 · box = 그 상자를 무료로 n번 열기 · skin·gskin = 패스 한정 스킨 · title = 함께 주는 프로필 칭호(플러스 칭호는 테두리도)
function bpReward(lv, plus) {
  const t = Math.floor(lv / 10), sk = BP_SKINS[plus ? 'plus' : 'free'][lv];
  if (!plus) {
    if (sk) return bpSkin(sk, { k: 'gold', n: 300 });
    if (lv === BP_LOBBY.lv && LOBBY_FX[BP_LOBBY.id]) return { k: 'lobby', id: BP_LOBBY.id, rar: LOBBIES[BP_LOBBY.id].rar };   // v30 로비 화면 「잔광 언덕」
    if (lv === 50) return { k: 'gcoin', n: 50, title: 'bp_run2' };
    if (lv % 10 === 0) return lv === 20 ? { k: 'box', box: 'g1', n: 1 } : { k: 'gcoin', n: 15 };
    if (lv % 5 === 0) return lv === 5 || lv === 45 ? { k: 'coin', n: 3 } : lv === 35 ? { k: 'box', box: 'g2', n: 1 } : { k: 'gold', n: 200 };
    return { k: 'gold', n: 40 + t * 10 };
  }
  if (lv === 1) return { k: 'gold', n: 500, title: 'bp_plus' };
  if (sk) { const R = bpSkin(sk, { k: 'gcoin', n: 50 }); if (lv === 50) R.title = 'bp_s2'; return R; }
  if (lv % 5 === 0) return lv === 25 ? { k: 'box', box: 'eps', n: 1 } : lv === 45 ? { k: 'box', box: 'eps', n: 2 } : { k: 'gcoin', n: 20 };
  return { k: 'gold', n: 200 + t * 20 };
}
const Eco = (() => {
  const DEV = (() => { let d = store.get('devId', null); if (!d) { d = Math.random().toString(36).slice(2, 10); store.set('devId', d); } return d; })();
  const listeners = [];
  const pad2 = (n) => String(n).padStart(2, '0');
  // 기기 시간 기준 날짜 / 주(월요일 시작)
  function today(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  //  v24 기기 시간 되돌리기 막기: 날짜·주 키는 'YYYY-MM-DD' 라 글자 순서 = 날짜 순서. 출석·미션·골드 이벤트는 마지막으로 받은 날보다 뒤일 때만 새로 열림
  //   (기기 날짜를 어제로 돌려 다시 받거나 미션·러시를 되살리는 것을 막음 · 앞으로 돌려 미리 받은 만큼은 실제 날짜가 따라잡을 때까지 받을 수 없음)
  const back = (d, last) => !!last && d < last;
  function weekKey(d = new Date()) { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return 'W' + today(m); }
  function E() {
    if (!STATS.eco || typeof STATS.eco !== 'object') { STATS.eco = { v: 1, gold: WELCOME_GOLD, coin: 0, gcoin: 0, rev: 1, dev: DEV, pulls: {}, att: { last: '', n: 0 }, q: null, welcome: 1 }; }
    const e = STATS.eco;
    if (!(e.gcoin >= 0)) e.gcoin = 0;
    if (!Array.isArray(STATS.skins)) STATS.skins = [];
    if (!Array.isArray(STATS.vskins)) STATS.vskins = [];
    if (!Array.isArray(STATS.gskins)) STATS.gskins = [];
    if (!Array.isArray(STATS.lobbies)) STATS.lobbies = [];   // v30 가진 로비 화면 (10_lobbies.js)
    if (!Array.isArray(STATS.planes)) STATS.planes = [];   // v31.3 가진 수송기 스킨 (05_models_plane.js PLANE_SKINS)
    if (!Array.isArray(STATS.vpaints)) STATS.vpaints = [];   // v41 가진 고급 도색 (05_models_vpaint.js VehPaint.FX — 한 번 사면 도색을 고를 수 있는 모든 차에)
    if (!e.pulls) e.pulls = {}; if (!e.att) e.att = { last: '', n: 0 };
    rollQuests(e);
    return e;
  }
  function changed(what) { const e = E(); e.rev = (e.rev || 0) + 1; e.dev = DEV; saveStats(); for (const f of listeners) try { f(what); } catch (err) { console.warn(err); } }
  // ---------- 보유 ----------
  const owns = (id) => Body.SKINS[id] && (/_basic$/.test(id) || (STATS.skins || []).includes(id));
  const ownsVeh = (id) => (STATS.vskins || []).includes(id);
  const ownsPlane = (id) => !!PLANE_SKINS[id] && (STATS.planes || []).includes(id);   // v31.3 수송기 스킨
  // 베타 테스터: 개발자가 부여(서버 함수 admin_beta → STATS.beta = { on, t }). 테스터 등급(rar 6) 총기 스킨은 베타 테스터인 동안만 가진다
  const isBeta = () => !!(STATS.beta && STATS.beta.on);
  //  UPGRADE(v28): 단계 외형 id(_l1~_l5)는 기본 스킨을 가졌고 그 단계를 열었을 때만 (보유 기록에는 기본 id 만 — 10_upg.js)
  const ownsGun = (id) => { const S = GSKINS[id]; if (!S) return false; if (S.upg && S.upg.lv) return typeof Upg !== 'undefined' && Upg.unlocked(S.upg.base, S.upg.lv); return S.tester ? isBeta() : (STATS.gskins || []).includes(id); };
  const gskinsOwned = () => (STATS.gskins || []).filter((id) => GSKINS[id] && !GSKINS[id].tester && !(GSKINS[id].upg && GSKINS[id].upg.lv)).concat(isBeta() ? Object.keys(GSKINS).filter((id) => GSKINS[id].tester) : []);
  // 엡실론 소유 번호: 계정과 스킨으로 정해지는 다섯 자리 (창고 카드·설명에 표시)
  const serialOf = (id) => { let h = 2166136261; for (const ch of String((typeof Cloud !== 'undefined' && Cloud.uid) || 'guest') + '|' + id) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return String((h >>> 0) % 100000).padStart(5, '0'); };
  const gunBox = (box) => !!(BOXES[box] && BOXES[box].gun);
  const gskinsIn = (box, r) => Object.keys(GSKINS).filter((id) => GSKINS[id].box === box && GSKINS[id].rar === r);
  function ownedSkins() { const s = new Set(Object.keys(Body.SKINS).filter((k) => /_basic$/.test(k))); for (const k of (STATS.skins || [])) if (Body.SKINS[k]) s.add(k); return s; }
  // ---------- 뽑기 확률표 ----------
  const POOLS = {};
  function pool(box) {
    if (POOLS[box]) return POOLS[box];
    const out = [];
    if (box === 'lobby') {
      // v30 로비 상자: 골드 탄피 75% · 초희귀 13 · 슈퍼레어 9 · 울트라레어 3 (등급 안에서 로비 화면이 똑같이)
      for (const [n, p] of LOBBY_P.gold) out.push({ k: 'gold', n, rar: 2, p });
      for (const r of [3, 4, 5]) { const ids = Object.keys(LOBBIES).filter((id) => LOBBIES[id].box === 'lobby' && LOBBIES[id].rar === r && LOBBY_FX[id]); for (const id of ids) out.push({ k: 'lobby', id, rar: r, p: LOBBY_P[r] / ids.length }); }
    } else if (box === 'forge') {
      // v28.9 공방 금고: UPGRADE 총기 스킨 5종(각 0.5%) + 에보 코어·재료 (k 'evo' = EPSILON EVOLUTION 지갑으로)
      for (const id of UPGM.IDS) out.push({ k: 'gskin', id, rar: 9, p: FORGE_P.upg });
      for (const [id, n, rar, p] of FORGE_P.rows) out.push({ k: 'evo', id, n, rar, p });
    } else if (box === 'veh') {
      for (const [n, p] of VEH_COINS) out.push({ k: 'coin', n, rar: 2, p });
      for (const r of [3, 4, 5]) { const ids = Object.keys(VSKINS).filter((id) => VSKINS[id].rar === r && !VSKINS[id].box); for (const id of ids) out.push({ k: 'vskin', id, rar: r, p: VEH_SKIN_P[r] / ids.length }); }   // 크리스마스 차량은 크리스마스 상자에서만
    } else if (box === 'eps') {
      // 엡실론 금고: 총기 교환 코인 68.3% · 초희귀 16.3% · 슈퍼레어 9% · 울트라레어 3.4% · 엡실론 총기 0.9%(각 0.1%) · 엡실론 차량 2.1%(21종 · 각 0.1%)
      for (const [n, p] of EPS_COINS) out.push({ k: 'gcoin', n, rar: 2, p });
      for (const r of [3, 4, 5, 7]) { const ids = Object.keys(GSKINS).filter((id) => GSKINS[id].rar === r && (r === 7 ? GSKINS[id].box === 'eps' : gunBox(GSKINS[id].box) && GSKINS[id].box !== 'eps')); for (const id of ids) out.push({ k: 'gskin', id, rar: r, p: EPS_TIER_P[r] / ids.length }); }
      for (const id of Object.keys(VSKINS).filter((x) => VSKINS[x].eps && VSKINS[x].box === 'eps')) out.push({ k: 'vskin', id, rar: VSKINS[id].rar, p: EPS_VEH_P });   // v27: AURELION GT 는 UPGRADE 등급이 됐어도 엡실론 컬렉션 그대로
    } else if (box === 'ss') {
      // 폭풍과 불씨 상자: 골드 탄피 78% · 슈퍼레어 16% · 울트라레어 6% (등급 안에서 옷 칸 스킨(투척·회복·근접)과 총기 스킨이 똑같이)
      for (const [n, p] of SS_P.gold) out.push({ k: 'gold', n, rar: 2, p });
      for (const r of [4, 5]) {
        const sk = Object.keys(Body.SKINS).filter((id) => Body.SKINS[id].box === 'ss' && Body.SKINS[id].rar === r), gk = gskinsIn('ss', r), all = sk.length + gk.length;
        if (!all) continue;
        for (const id of sk) out.push({ k: 'skin', id, rar: r, p: SS_P[r] / all });
        for (const id of gk) out.push({ k: 'gskin', id, rar: r, p: SS_P[r] / all });
      }
    } else if (box === 'hv') {
      // v31 중화기 상자: 골드 탄피 71% + 등급 안에서 박격포·플레어건 총기 스킨과 BRDM 차량 스킨이 똑같이
      for (const [n, p] of HV_P.gold) out.push({ k: 'gold', n, rar: 2, p });
      for (const r of [1, 3, 4, 5, 7, 8]) {
        const gk = gskinsIn('hv', r), vk = Object.keys(VSKINS).filter((id) => VSKINS[id].box === 'hv' && VSKINS[id].rar === r), all = gk.length + vk.length;
        if (!all || !HV_P[r]) continue;
        for (const id of gk) out.push({ k: 'gskin', id, rar: r, p: HV_P[r] / all });
        for (const id of vk) out.push({ k: 'vskin', id, rar: r, p: HV_P[r] / all });
      }
    } else if (box === 'xmas' || box === 'ny27') {
      // 크리스마스 상자 · 첫 해 상자: 골드 탄피 14.5% · 기본 27 · 희귀 24 · 초희귀 17 · 슈퍼레어 10.5 · 울트라레어 5 · EXCLUSIVE 2 (등급 안에서 옷·총기·차량이 똑같이)
      for (const [n, p] of XMAS_P.gold) out.push({ k: 'gold', n, rar: 2, p });
      for (const r of [0, 1, 3, 4, 5, 8]) {
        const sk = Object.keys(Body.SKINS).filter((id) => Body.SKINS[id].box === box && Body.SKINS[id].rar === r && !setPart(Body.SKINS[id])), gk = gskinsIn(box, r), vk = Object.keys(VSKINS).filter((id) => VSKINS[id].box === box && VSKINS[id].rar === r), all = sk.length + gk.length + vk.length;
        if (!all) continue;
        for (const id of sk) out.push({ k: 'skin', id, rar: r, p: XMAS_P[r] / all });
        for (const id of gk) out.push({ k: 'gskin', id, rar: r, p: XMAS_P[r] / all });
        for (const id of vk) out.push({ k: 'vskin', id, rar: r, p: XMAS_P[r] / all });
      }
    } else if (gunBox(box)) {
      // 총기 상자: 총기 교환 코인 70% + 총기 스킨 30%
      for (const [n, p] of GUN_COINS) out.push({ k: 'gcoin', n, rar: 2, p });
      for (const r of [1, 3, 4, 5]) { const ids = gskinsIn(box, r); for (const id of ids) out.push({ k: 'gskin', id, rar: r, p: GBOX_TIER_P[r] / ids.length }); }
    } else {
      // 옷 상자: 등급마다 옷 + (있으면) 그 상자의 총기 스킨이 확률을 똑같이 나눔
      for (let r = 0; r < BOX_TIER_P.length; r++) {
        if (r === 2) { for (const [n, p] of BOX_GOLD) out.push({ k: 'gold', n, rar: 2, p }); continue; }
        const ids = Object.keys(Body.SKINS).filter((id) => Body.SKINS[id].box === box && Body.SKINS[id].rar === r), gids = gskinsIn(box, r), all = ids.length + gids.length;
        for (const id of ids) out.push({ k: 'skin', id, rar: r, p: BOX_TIER_P[r] / all });
        for (const id of gids) out.push({ k: 'gskin', id, rar: r, p: BOX_TIER_P[r] / all });
      }
    }
    const tot = out.reduce((a, x) => a + x.p, 0); for (const x of out) x.p = x.p * 100 / tot;   // 빈 등급이 있어도 합 100%
    return (POOLS[box] = out);
  }
  function draw(box, rnd = Math.random) {
    const P = pool(box); let r = rnd() * 100;
    for (const x of P) { r -= x.p; if (r < 0) return x; }
    return P[P.length - 1];
  }
  // 보상 지급(뽑기·교환 공통) → 결과 카드 정보
  function give(x) {
    const e = E(), o = { k: x.k, id: x.id, n: x.n, rar: x.rar };
    if (x.pity) o.pity = true;
    if (x.k === 'gold') e.gold += x.n;
    else if (x.k === 'evo') { if (typeof Evo !== 'undefined') Evo.add(x.id, x.n, true); }   // v28.9 공방 금고: 에보 코어·재료
    else if (x.k === 'coin') e.coin += x.n;
    else if (x.k === 'skin') { if (owns(x.id)) { o.dup = true; o.refund = DUP_GOLD[x.rar] || 10; e.gold += o.refund; } else { for (const id of SKIN_SET[x.id] || [x.id]) if (!STATS.skins.includes(id)) STATS.skins.push(id); o.isNew = true; } }   // v46 한 벌이면 일곱 점 모두
    else if (x.k === 'vskin') { if (ownsVeh(x.id)) { o.dup = true; o.refundCoin = VSKINS[x.id].dupCoin || Math.ceil(VSKINS[x.id].price / 2);   // v41.6 값이 터무니없는 차(실제 차 — 765LT 등)는 겹쳐도 dupCoin 만
      e.coin += o.refundCoin; } else { STATS.vskins.push(x.id); o.isNew = true; if (typeof Evo !== 'undefined') Evo.acquired(x.id); } }
    else if (x.k === 'gcoin') e.gcoin += x.n;
    else if (x.k === 'lobby') { if ((STATS.lobbies || []).includes(x.id) || (LOBBIES[x.id] && LOBBIES[x.id].free)) { o.dup = true; o.refund = LOBBY_DUP[x.rar] || 100; e.gold += o.refund; } else { STATS.lobbies.push(x.id); o.isNew = true; } }   // v30 로비 화면
    else if (x.k === 'gskin') {
      // 중복: 총기 상자 스킨은 교환가 절반을 총기 코인으로, 옷 상자 스킨은 옷처럼 골드 탄피로
      if (ownsGun(x.id)) { o.dup = true; if (GSKINS[x.id].rar === 9) { o.refundEvo = FORGE_DUP.map((c) => ({ id: c.id, n: c.n })); if (typeof Evo !== 'undefined') for (const c of FORGE_DUP) Evo.add(c.id, c.n, true); } else if (gunBox(GSKINS[x.id].box)) { o.refundGC = Math.ceil(GSKIN_PRICE[x.rar] / 2); e.gcoin += o.refundGC; } else { o.refund = DUP_GOLD[x.rar] || 10; e.gold += o.refund; } }
      else { STATS.gskins.push(x.id); o.isNew = true; if (typeof Evo !== 'undefined') Evo.acquired(x.id); }   // v27 업그레이드 스킨: 새로 얻으면 Level 0
    }
    return o;
  }
  // v28.9 공방 금고 한 번: 보통 확률 → UPGRADE 스킨 없이 FORGE_PITY 번째면 UPGRADE 스킨(가지지 않은 것 먼저 · 다 가졌으면 아무거나 → 중복 재료)
  function forgeDraw() {
    const e = E(); let x = draw('forge');
    e.fp = (e.fp | 0) + 1;
    if (x.rar !== 9 && e.fp >= FORGE_PITY) { const ids = UPGM.IDS.filter((id) => !ownsGun(id)), L = ids.length ? ids : UPGM.IDS; x = { k: 'gskin', id: L[Math.floor(Math.random() * L.length)], rar: 9, pity: true }; }
    if (x.rar === 9) e.fp = 0;
    return x;
  }
  const forgeInfo = () => ({ left: Math.max(1, FORGE_PITY - (E().fp | 0)), pity: FORGE_PITY, n: E().fp | 0 });
  function pull(box, n = 1) {
    const B = BOXES[box], e = E(); if (!B) return { err: '없는 상자입니다' };
    if (B.closed) return { err: `${B.name}는 판매가 끝났습니다 — 이제 열 수 없습니다` };   // v46 리미티드
    if (B.lobby && !pool(box).some((x) => x.k === 'lobby')) return { err: '아직 열 수 없는 상자입니다' };   // v30 로비 화면이 하나도 없는 빌드
    if (B.hv && !pool(box).some((x) => x.k !== 'gold')) return { err: '아직 열 수 없는 상자입니다' };   // v31 스킨이 하나도 없으면 골드만 나와 뽑을 까닭이 없음
    const cost = B.cost * n;
    if (e.gold < cost) return { err: `${GOLD_NAME}이(가) 부족합니다 (필요 ${cost.toLocaleString()} · 보유 ${e.gold.toLocaleString()})` };
    e.gold -= cost;
    const res = []; for (let i = 0; i < n; i++) res.push(give(box === 'forge' ? forgeDraw() : draw(box)));
    e.pulls[box] = (e.pulls[box] || 0) + n;
    if (box !== 'veh') questAdd('pull', n, true);
    if (typeof Evo !== 'undefined') { Evo.onPull(box, n, cost); if (box === 'forge') Evo.changed('pull'); }   // v27 EPSILON EVOLUTION: 골드 탄피 100마다 공방 토큰 1 · 엡실론 금고는 가끔 플럭스 코일 · v28.9 공방 금고 재료는 공방소 화면도 새로
    bpAdd(BP.xp.pull * n, true);   // 배틀패스: 상자를 뽑을 때마다 경험치
    changed('pull');
    return { res, cost, best: res.reduce((m, x) => Math.max(m, x.rar), 0) };
  }
  function exchange(id) {
    const V = VSKINS[id], e = E(); if (!V) return { err: '없는 차량입니다' };
    if (V.box === 'xmas') return { err: '크리스마스 한정 차량입니다 — 판매가 끝났습니다' };
    if (V.box === 'ny27') return { err: '첫 해 상자에서만 나오는 차량입니다' };
    if (V.box === 'hv') return { err: '중화기 상자에서만 나오는 차량입니다' };
    if (ownsVeh(id)) return { err: '이미 가지고 있습니다' };
    if (e.coin < V.price) return { err: `${COIN_NAME}이 부족합니다 (필요 ${V.price.toLocaleString('ko-KR')} · 보유 ${e.coin.toLocaleString('ko-KR')})` };
    e.coin -= V.price; const o = give({ k: 'vskin', id, rar: V.rar }); changed('exchange');
    return { res: [o], best: V.rar };
  }
  // 총기 교환소: 총기 상자에서 나오는 스킨만 (옷 상자 속 총기 스킨은 그 상자에서만)
  const gunPrice = (id) => (GSKINS[id] && gunBox(GSKINS[id].box) ? GSKIN_PRICE[GSKINS[id].rar] : 0);
  function exchangeGun(id) {
    const S = GSKINS[id], e = E(), price = gunPrice(id); if (!S || !price) return { err: '교환할 수 없는 스킨입니다' };
    if (ownsGun(id)) return { err: '이미 가지고 있습니다' };
    if (e.gcoin < price) return { err: `${GCOIN_NAME}이 부족합니다 (필요 ${price} · 보유 ${e.gcoin})` };
    e.gcoin -= price; const o = give({ k: 'gskin', id, rar: S.rar }); changed('exchange');
    return { res: [o], best: S.rar };
  }
  // ---------- v30.1 오늘의 스킨 (DS_*) ----------
  const dsCat = (o) => { if (o.k === 'gskin') return 'gun'; if (o.k === 'vskin') return 'veh'; const s = (Body.SKINS[o.id] || {}).slot || ''; return s === 'helmet' || s === 'pack' ? 'gear' : /^m_/.test(s) ? 'melee' : /^[th]_/.test(s) ? 'item' : 'wear'; };
  const dsOwns = (o) => (o.k === 'gskin' ? ownsGun(o.id) : o.k === 'vskin' ? ownsVeh(o.id) : owns(o.id));
  //  이 기기 시계로 본 가장 늦은 시각(시간 단위) — 동기화하지 않음: 시계를 되돌린 것은 이 기기 기록으로만 판단 (시계가 앞선 다른 기기의 3칸이 합쳐져도 이 기기 재설정은 막지 않음)
  let dsSeen = +store.get('dsSeen', 0) || 0;
  const dsDef = (o) => (o && typeof o === 'object' ? (o.k === 'gskin' ? GSKINS : o.k === 'vskin' ? VSKINS : Body.SKINS)[o.id] : null);
  // 팔 수 있는 것 전부 (패스 한정 · 기본 · 테스터 · UPGRADE 단계 빼고)
  function dsAll() {
    const out = [];
    for (const id of Object.keys(Body.SKINS)) { const d = Body.SKINS[id]; if (d.box && !/_basic$/.test(id) && !bpLimited(d) && !limitedSkin(d) && !setPart(d) && DS_GOLD[d.rar] !== undefined) out.push({ k: 'skin', id, rar: d.rar }); }
    for (const id of Object.keys(GSKINS)) { const d = GSKINS[id]; if (!d.tester && !bpLimited(d) && !limitedSkin(d) && !(d.upg && d.upg.lv) && DS_GOLD[d.rar] !== undefined) out.push({ k: 'gskin', id, rar: d.rar }); }
    for (const id of Object.keys(VSKINS)) { const d = VSKINS[id]; if (!limitedSkin(d) && DS_GOLD[d.rar] !== undefined) out.push({ k: 'vskin', id, rar: d.rar }); }
    return out;
  }
  // 3칸 뽑기: 계정·시각·재설정 수로 정해진 난수 → 두 기기에서 같은 3칸. avoid = 이번에 빼야 할 것(재설정 전 3칸)
  function dsRoll(h, s, avoid) {
    let x = 2166136261; for (const ch of String((typeof Cloud !== 'undefined' && Cloud.uid) || DEV) + '|ds|' + h + '|' + s) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0;
    const R = mulberry32(x), all = dsAll(), skip = new Set(avoid || []), got = [], cats = new Set(), taken = (o) => got.some((g) => g.id === o.id);
    const free = all.filter((o) => !dsOwns(o) && !skip.has(o.id));
    for (const T of DS_TIER) {
      const src = free.filter((o) => !taken(o)), w = {};
      for (const r of Object.keys(T)) if (src.some((o) => o.rar === +r)) w[r] = T[r];
      let list;
      if (Object.keys(w).length) { const ks = Object.keys(w); let t = ks.reduce((a, k) => a + w[k], 0) * R(), r = +ks[ks.length - 1]; for (const k of ks) { t -= w[k]; if (t < 0) { r = +k; break; } } list = src.filter((o) => o.rar === r); }
      else list = src.length ? src : all.filter((o) => !skip.has(o.id) && !taken(o));   // 이 칸 레어도를 모두 가졌으면 다른 레어도 · 전부 가졌으면 가진 것도
      if (!list.length) list = all.filter((o) => !taken(o));
      if (!list.length) break;
      const cs = [...new Set(list.map(dsCat))], fresh = cs.filter((c) => !cats.has(c)), pool = fresh.length ? fresh : cs, c = pool[Math.floor(R() * pool.length)];
      const L = list.filter((o) => dsCat(o) === c), o = L[Math.floor(R() * L.length)];
      got.push({ k: o.k, id: o.id, rar: o.rar }); cats.add(c);
    }
    return got;
  }
  // 지금 상태: 시간이 바뀌었으면 새 3칸 (기기 시계가 뒤로 가면 늦은 시각의 3칸을 그대로) · 첫 재설정 6시간 뒤면 재설정 값 처음으로
  function dsS() {
    const e = E(), now = Date.now(), h = Math.floor(now / 36e5);
    if (h > dsSeen) { dsSeen = h; store.set('dsSeen', h); }
    if (!e.ds || typeof e.ds !== 'object' || !Array.isArray(e.ds.o)) e.ds = { h: -1, s: 0, o: [], b: [], n: 0, t: 0 };
    const d = e.ds; if (!Array.isArray(d.b)) d.b = [];
    //  시간마다 바뀌는 것은 진행이 아님 → changed(rev 올림) 대신 저장만 (Cloud.hasProgress 가 eco.rev 로 진행한 계정을 가림)
    if (!(d.h >= h) || !d.o.length) { d.h = Math.max(h, d.h | 0); d.s = 0; d.o = dsRoll(d.h, 0, []); d.b = []; saveStats(); }
    //  v46 판매가 끝난 상자의 스킨이 걸려 있던 칸(아직 안 산 것)도 다시 뽑음
    //  다른(새) 빌드가 뽑아 합쳐진, 이 빌드에 없는 스킨이나 값이 없는 레어도 → 같은 시각 · 재설정 수로 이 빌드 목록에서 다시 (같은 h·s 면 합치기가 이쪽 3칸을 두므로 오가지 않음)
    else if (!d.o.every((o) => { const D = dsDef(o); return D && DS_GOLD[D.rar] !== undefined && (d.b.includes(o.id) || (!limitedSkin(D) && !setPart(D))); })) { d.o = dsRoll(d.h, d.s | 0, []); d.b = d.b.filter((id) => d.o.some((o) => o.id === id)); saveStats(); }
    for (const o of d.o) o.rar = dsDef(o).rar;   // 레어도는 늘 이 빌드의 정의대로 (값도 그것으로)
    if (d.n && now >= (d.t || 0) + DS_RESET) { d.n = 0; d.t = 0; }
    return d;
  }
  // 값: 골드 탄피 (1,000 아래는 50 · 1만 아래는 100 · 그 위는 1,000 단위) · 공방 재료 [{ id, n }]
  function dsPrice(o) {
    const K0 = DS_KIND[dsCat(o)], K = o.k === 'skin' && SKIN_SET[o.id] ? [K0[0] * 1.6, K0[1], K0[2]] : K0, g = (DS_GOLD[o.rar] || 0) * K[0];   // v46 한 벌(일곱 점)은 1.6배
    const gold = g < 1000 ? Math.round(g / 50) * 50 : g < 10000 ? Math.round(g / 100) * 100 : Math.round(g / 1000) * 1000;
    return { gold, mat: (DS_MAT[o.rar] || []).map(([k, n]) => ({ id: k === 'c' ? K[1] : k, n: Math.max(1, Math.round(n * K[0])) })) };
  }
  const dsRollPrice = (n) => DS_ROLL[Math.min(Math.max(0, n | 0), DS_ROLL.length - 1)];
  function dsInfo() {
    const d = dsS(), now = Date.now();
    return { h: d.h, s: d.s | 0, next: Math.max(0, (d.h + 1) * 36e5 - now),
      offers: d.o.map((o, i) => Object.assign({ i, slot: DS_SLOT[i] || '', cat: dsCat(o), kind: DS_KIND[dsCat(o)][2], bought: d.b.includes(o.id), owned: dsOwns(o) }, o, dsPrice(o))),
      roll: { n: d.n | 0, price: dsRollPrice(d.n), after: dsRollPrice((d.n | 0) + 1), base: DS_ROLL[0], reset: d.n ? Math.max(0, (d.t || 0) + DS_RESET - now) : 0 } };
  }
  // 사기: how = 'gold' | 'mat' (공방 재료)
  //  id = 누른 칸의 스킨 — 누르는 사이 정각이 되거나 다른 기기에서 재설정해 그 칸이 바뀌었으면 사지 않음
  function dsBuy(i, how, id) {
    const e = E(), d = dsS(), o = d.o[i]; if (!o) return { err: '없는 칸입니다' };
    if (id && o.id !== id) return { err: '오늘의 스킨이 바뀌었습니다 — 새 3칸을 확인하세요', stale: true };
    if (d.b.includes(o.id)) return { err: '이미 산 스킨입니다 — 다음 교체를 기다리거나 재설정하세요' };
    if (dsOwns(o)) return { err: '이미 가지고 있는 스킨입니다' };
    if (limitedSkin(dsDef(o))) return { err: '판매가 끝난 한정 스킨입니다' };
    const P = dsPrice(o);
    if (how === 'mat') {
      if (typeof Evo === 'undefined') return { err: '공방 재료를 쓸 수 없습니다' };
      const sh = Evo.short(P.mat); if (sh.length) return { err: `공방 재료가 모자랍니다 — ${sh.map((x) => `${Evo.info(x.id).name} ${(x.need - x.have).toLocaleString()}개`).join(' · ')} 더 필요 (창고 › 공방소 › 얻는 방법)` };
      Evo.pay(P.mat);
    } else {
      if (e.gold < P.gold) return { err: `${GOLD_NAME}이(가) 부족합니다 (필요 ${P.gold.toLocaleString()} · 보유 ${e.gold.toLocaleString()})` };
      e.gold -= P.gold;
    }
    const r = give(o); d.b.push(o.id); changed('ds');
    return { res: [r], best: o.rar, cost: how === 'mat' ? 0 : P.gold, mat: how === 'mat' ? P.mat : null };
  }
  // 재설정: 지금 3칸을 모두 다른 것으로 (산 기록도 새로)
  //  시계 되돌리기 막기: 이 기기가 본 가장 늦은 시각보다 시계가 이르면 거절 (앞으로 돌려 재설정 값을 처음으로 만든 뒤 되돌아오는 것 — 출석 · 행운 상자와 같은 방식)
  //   첫 재설정 시각 t 는 당기지 않음 — 앞으로 돌려 연 6시간은 실제 시간이 따라올 때까지 빌린 것 · 기기마다 같은 t 라야 합치기가 큰 수를 둠
  function dsReroll() {
    const e = E(), d = dsS(), p = dsRollPrice(d.n), now = Date.now();
    if (dsSeen * 36e5 > now + 60e3) return { err: '기기 시간이 마지막으로 본 시각보다 이릅니다 — 기기의 날짜 · 시간을 확인해 주세요' };
    if (e.gold < p) return { err: `${GOLD_NAME}이(가) 부족합니다 (재설정 ${p.toLocaleString()} · 보유 ${e.gold.toLocaleString()})` };
    e.gold -= p; if (!d.n) d.t = now; d.n = (d.n | 0) + 1; d.s = (d.s | 0) + 1;
    d.o = dsRoll(d.h, d.s, d.o.map((x) => x.id)); d.b = [];
    changed('ds');
    return { cost: p, n: d.n };
  }
  // ---------- 출석 ----------
  function attendInfo() { const e = E(), a = e.att; const d = today(); return { can: !a.last || d > a.last, back: back(d, a.last), n: a.n, day: a.n % 7, rewards: ATTEND, last: a.last }; }
  function attend() {
    const e = E(), a = e.att, d = today(); if (back(d, a.last)) return { err: '기기 날짜가 마지막으로 출석한 날보다 이릅니다 — 기기 날짜·시간을 확인해 주세요' }; if (a.last === d) return { err: '오늘은 이미 받았습니다' };
    const R = ATTEND[a.n % 7]; a.n++; a.last = d;
    if (R.gold) e.gold += R.gold; if (R.coin) e.coin += R.coin; if (typeof Evo !== 'undefined') Evo.onAttend((a.n - 1) % 7 + 1);
    changed('attend'); return { reward: R, day: (a.n - 1) % 7 + 1 };
  }
  // v46 새해 출석 (한 번만 도는 7칸)
  function nyInfo() { const a = E().ny || { last: '', n: 0 }, d = today(); return { on: d >= NY_ATT.from && d <= NY_ATT.to, n: a.n, can: d >= NY_ATT.from && d <= NY_ATT.to && a.n < 7 && (!a.last || d > a.last) }; }
  function nyAttend() {
    const e = E(), I = nyInfo(); if (!I.can) return { err: I.n >= 7 ? '새해 출석을 모두 받았습니다' : I.on ? '오늘은 이미 받았습니다' : '새해 출석이 끝났습니다' };
    if (!e.ny) e.ny = { last: '', n: 0 }; const R = NY_ATT.days[e.ny.n]; e.ny.n++; e.ny.last = today(); if (R.gold) e.gold += R.gold; if (R.coin) e.coin += R.coin;
    changed('attend'); return { reward: R, day: e.ny.n };
  }
  // ---------- 미션 ----------
  function rollQuests(e) {
    const d = today(), w = weekKey();
    if (!e.q || !(e.q.d >= d)) {   // 날짜가 앞으로 갔을 때만 새 미션 (되돌리면 그대로)
      // 날짜 시드로 4개 (같은 key는 한 번만)
      const rng = mulberry32([...d].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)), ids = Object.keys(QUESTS), pickd = [], keys = new Set();
      while (pickd.length < 4 && ids.length) { const i = Math.floor(rng() * ids.length), id = ids.splice(i, 1)[0]; if (keys.has(QUESTS[id].key)) continue; keys.add(QUESTS[id].key); pickd.push(id); }
      const old = e.q || {};
      e.q = { d, ids: pickd, p: {}, c: [], bonus: 0, w: old.w, wp: old.wp || {}, wc: old.wc || [] };
    }
    if (!(e.q.w >= w)) { e.q.w = w; e.q.wp = {}; e.q.wc = []; }
  }
  function questList() {
    const e = E(), q = e.q;
    const row = (id, Q, prog, claimed) => ({ id, name: Q.name, goal: Q.goal, cur: Math.min(Q.goal, prog[Q.key] || 0), gold: Q.gold, unit: Q.unit, done: (prog[Q.key] || 0) >= Q.goal, claimed: claimed.includes(id) });
    const daily = q.ids.map((id) => row(id, QUESTS[id], q.p, q.c)), weekly = Object.keys(WEEKLY).map((id) => row(id, WEEKLY[id], q.wp, q.wc));
    return { daily, weekly, bonus: { gold: DAILY_BONUS, can: !q.bonus && daily.every((x) => x.claimed), got: !!q.bonus } };
  }
  // n만큼 더하기(최대형 key는 큰 값으로). silent: 저장은 호출한 쪽에서
  function questAdd(key, n, silent) {
    if (!n) return; const e = E(), q = e.q;
    for (const [P, list] of [[q.p, q.ids.map((id) => QUESTS[id])], [q.wp, Object.values(WEEKLY)]]) {
      const Q = list.find((x) => x.key === key); if (!Q) continue;
      P[key] = Q.max ? Math.max(P[key] || 0, n) : (P[key] || 0) + n;
    }
    if (!silent) changed('quest');
  }
  function claim(id) {
    const e = E(), q = e.q, Q = QUESTS[id] || WEEKLY[id]; if (!Q) return { err: '없는 미션' };
    const weekly = !!WEEKLY[id], P = weekly ? q.wp : q.p, C = weekly ? q.wc : q.c;
    if (!weekly && !q.ids.includes(id)) return { err: '오늘의 미션이 아닙니다' };
    if (C.includes(id)) return { err: '이미 받았습니다' };
    if ((P[Q.key] || 0) < Q.goal) return { err: '아직 완료하지 않았습니다' };
    C.push(id); e.gold += Q.gold; if (typeof Evo !== 'undefined') Evo.onClaim(weekly ? 'weekly' : 'daily'); changed('claim');
    return { gold: Q.gold };
  }
  function claimBonus() { const L = questList(); if (!L.bonus.can) return { err: '일일 미션을 모두 받아야 합니다' }; E().q.bonus = 1; E().gold += DAILY_BONUS; if (typeof Evo !== 'undefined') Evo.onClaim('bonus'); changed('claim'); return { gold: DAILY_BONUS }; }
  // 받을 것이 있나(탭 배지)
  function claimable() { const L = questList(); return attendInfo().can || nyInfo().can || L.bonus.can || L.daily.some((x) => x.done && !x.claimed) || L.weekly.some((x) => x.done && !x.claimed); }
  // 배틀로얄 경기 끝: 경기 기록으로 미션 진행 (훈련장·데스매치는 호출하지 않음)
  function matchEnd(m) {
    E();
    const add = { play: m.quit ? 0 : 1, kill: m.kills, head: m.heads, dmg: Math.round(m.dmg), top10: m.place <= 10 ? 1 : 0, drive: Math.round(m.drive), loot: m.loot, heal: m.heals, goldFind: m.goldN, drop: m.drops, win: m.win ? 1 : 0 };
    for (const k in add) questAdd(k, add[k], true);
    questAdd('surv', Math.round(m.surv), true);
    const evGold = evMatch(m);   // 골드 이벤트: 매치 보너스(자동)·주간 누적
    // 배틀패스 경험치: 처치(한 판 20명까지) · 완료 · 10위 안 · 우승 · 5판마다 누적 보너스 (중간에 나가면 처치만)
    { const X = BP.xp, b = bpS(); let px = Math.min(X.killMax, m.kills || 0) * X.kill;
      if (!m.quit) { px += X.play + (m.place <= 10 ? X.top10 : 0) + (m.win ? X.win : 0); b.m = (b.m || 0) + 1; if (b.m % X.every === 0) px += X.everyXp; }
      bpLast = bpAdd(px, true); }
    if (typeof Evo !== 'undefined') Evo.onMatch(m);   // v27 EPSILON EVOLUTION: 에보 코어 · 재료
    changed('match');
    return evGold;
  }
  // 경기 중 골드 탄피 주머니 (바로 지급)
  function found(n) { E().gold += n; changed('found'); }
  // ---------- 보상 대기열 (v21) — 이벤트 보상이 사라지지 않게 ----------
  //  문제였던 것: 백룸에서 돌아와 새로 열린 창은 계정을 불러오는 데 몇 초 걸리는데, 그 사이 받은 보상은 기기 기록에만 들어갔다가
  //   계정을 다 불러오면서 서버 기록으로 덮여 사라졌다(1,000 → 30,000 차액 지급도 같은 이유). 받자마자 창을 닫아 서버에 못 올린 보상도 사라졌다
  //  지금: 보상을 기기에 따로 적어 두고(store 'pendG') 계정을 다 불러온 뒤 넣으며, 서버에 저장될 때까지 지우지 않는다
  //   넣은 보상은 계정 기록(STATS.eco.gr = 받은 보상 id)에 남아 다시 불러와도 두 번 들어가지 않는다
  const PEND = 'pendG';
  const pend = () => { const P = store.get(PEND, null); return Array.isArray(P) ? P : []; };
  function grantApply(g) {
    const e = E(); if (!Array.isArray(e.gr)) e.gr = [];
    if (e.gr.includes(g.id)) return false;
    e.gr.push(g.id); if (g.gold) e.gold += g.gold; if (g.brx) e.brx = 1; if (g.brx12) e.brx12 = 1; if (g.brmad) e.brmad = 1; if (g.lwx) e.lwx = 1; if (g.tut) e.tut = 1;
    changed('grant'); return true;
  }
  // g = { id, gold, brx(백룸 탈출 1회 칭호·사진·테두리), brx12(백룸 12가지 탈출), lwx(v25 LOW WATER CHAPTER 01 칭호) } → 'ok'(지금 넣음) · 'wait'(계정을 불러오는 중 — 다 불러오면 들어감)
  function grant(g) {
    const P = pend(); if (!P.some((x) => x.id === g.id)) { P.push(g); store.set(PEND, P); }
    if (typeof Cloud !== 'undefined' && Cloud.status === 'restoring') return 'wait';
    grantApply(g);
    if (!(typeof Cloud !== 'undefined' && Cloud.user) && !store.get('account', null)) store.set(PEND, pend().filter((x) => x.id !== g.id));   // 계정을 쓰지 않는 기기(게스트): 서버가 없으니 바로 끝
    return 'ok';
  }
  // mode 'login': 계정 기록을 막 불러옴 → 기록에 없는 것은 넣고(서버에 저장될 때까지 남김), 이미 있는 것은 지움 / 'saved': 서버 저장 성공 → 기록에 있는 것만 지움
  function flushGrants(mode, eco) {   // eco: 'saved' 일 때 실제로 올린 기록의 eco (올리는 사이 받은 보상은 아직 서버에 없으므로 대기열에 남김)
    const P = pend(); if (!P.length) return;
    const e = (eco && typeof eco === 'object' && eco) || E(), left = [];
    for (const g of P) {
      const had = Array.isArray(e.gr) && e.gr.includes(g.id);
      if (mode === 'login' && !had) { grantApply(g); left.push(g); }
      else if (!had) left.push(g);
    }
    store.set(PEND, left);
  }
  // 홍보 이벤트 보상 (예전 이름 — 지금은 10_event.js 가 grant 에 id 를 붙여 부름)
  function brClaim(gold) { return grant({ id: 'brx:' + Date.now().toString(36), gold, brx: 1 }); }
  // ---------- 골드 탄피 이벤트 ----------
  function evS() {
    const e = E(), d = today(), w = weekKey();
    if (!e.ev || typeof e.ev !== 'object') e.ev = {};
    const v = e.ev;
    if (!(v.d >= d)) { v.d = d; v.rush = 0; v.mg = 0; v.mgGold = 0; }
    if (!(v.w >= w)) { v.w = w; v.wm = 0; v.wk = 0; v.wc = []; v.bc = 0; }
    if (!Array.isArray(v.wc)) v.wc = [];
    return v;
  }
  function evInfo() {
    const v = evS(), now = Date.now(), luckyAt = (v.spinT || 0) + GOLD_EV.lucky.gap;
    const bountyReady = Math.min(GOLD_EV.bounty.max, Math.floor((v.wk || 0) / GOLD_EV.bounty.per)) - (v.bc || 0);
    return { rush: !v.rush, luckyIn: Math.max(0, luckyAt - now), mg: v.mg || 0, mgGold: v.mgGold || 0, wm: v.wm || 0, wk: v.wk || 0, wc: v.wc, bc: v.bc || 0, bountyReady: Math.max(0, bountyReady),
      weekReady: GOLD_EV.week.filter(([n], i) => (v.wm || 0) >= n && !v.wc.includes(i)).length };
  }
  function evClaim(kind, arg) {
    const e = E(), v = evS();
    let gold = 0;
    if (kind === 'rush') { if (v.rush) return { err: '오늘은 이미 받았습니다' }; v.rush = 1; gold = GOLD_EV.rush; }
    else if (kind === 'lucky') { if (Date.now() < (v.spinT || 0) + GOLD_EV.lucky.gap || (v.spinT || 0) > Date.now() + 60e3) return { err: '아직 열 수 없습니다' }; v.spinT = Date.now(); gold = weightedPick(GOLD_EV.lucky.table); }
    else if (kind === 'week') { const T = GOLD_EV.week[arg]; if (!T || v.wc.includes(arg)) return { err: '이미 받았습니다' }; if ((v.wm || 0) < T[0]) return { err: `이번 주 ${T[0]}판을 채워야 합니다` }; v.wc.push(arg); gold = T[1]; }
    else if (kind === 'bounty') { if (evInfo().bountyReady <= 0) return { err: `이번 주 처치 ${GOLD_EV.bounty.per}명마다 받을 수 있습니다` }; v.bc = (v.bc || 0) + 1; gold = GOLD_EV.bounty.gold; }
    else return { err: '없는 이벤트' };
    e.gold += gold; changed('event'); return { gold };
  }
  // 배틀로얄 한 판 끝 (matchEnd 에서): 매치 보너스 자동 지급 + 주간 판수·처치 누적
  function evMatch(m) {
    const v = evS(); if (m.quit) return 0;
    v.wm = (v.wm || 0) + 1; v.wk = (v.wk || 0) + (m.kills || 0);
    if ((v.mg || 0) >= GOLD_EV.match.max) return 0;
    const M = GOLD_EV.match, g = M.base + (m.kills || 0) * M.kill + (m.place <= 10 ? M.top10 : 0) + (m.win ? M.win : 0);
    v.mg = (v.mg || 0) + 1; v.mgGold = (v.mgGold || 0) + g; E().gold += g; return g;
  }
  function evClaimable() { const I = evInfo(); return I.rush || I.luckyIn <= 0 || I.weekReady > 0 || I.bountyReady > 0; }
  // ---------- 장착(차량) ----------
  //  vlookFix: 고른 그대로(랜덤 칸은 랜덤을 켜기 전에 고른 것) · vlook: 경기 · 로비 · 같이 하기에 쓰는 것 (랜덤 칸은 이번에 뽑은 것 — 아래 v42.4 랜덤)
  function vlook() { const out = vlookFix(); for (const t in VEH_SKIN_TYPES) if (vrandOn(t)) out[t] = vrollOk(t) ? ROLL[t] : vrollOne(t); return out; }
  function vlookFix() { const v = SETTINGS.vlook && typeof SETTINGS.vlook === 'object' ? SETTINGS.vlook : {}; const out = {}; for (const t in VEH_SKIN_TYPES) out[t] = v[t] && VSKINS[v[t]] && VSKINS[v[t]].veh === t && ownsVeh(v[t]) ? v[t] : null;
    //  v42 · v42.1 차종을 옮긴 스킨(v42.1 2인승 슈퍼카: 세단 → 2인승 세단): 옛 차종 칸에 끼워 둔 것은 새 차종(VSKINS veh) 칸이 비어 있으면 그리로 (서버에 남은 옛 설정도) — 장착을 한 번 바꾸면 옛 칸 값은 지워짐(equipVeh)
    for (const t in v) { const id = v[t], V = id && VSKINS[id]; if (V && V.veh !== t && VEH_SKIN_TYPES[V.veh] && !out[V.veh] && !v[V.veh] && ownsVeh(id)) out[V.veh] = id; }
    return out; }
  // v31.3 수송기 스킨: 상점에서 골드 탄피로 바로 구매 · 장착은 하나 (SETTINGS.plook) — 경기 수송기는 그 경기 사람들 중 가장 비싼 스킨 (PlaneSkin.pick)
  function plook() { const id = SETTINGS.plook; return id && ownsPlane(id) ? id : null; }
  function equipPlane(id) { SETTINGS.plook = id && ownsPlane(id) ? id : null; saveSettings(); for (const f of listeners) try { f('pequip'); } catch (err) { console.warn(err); } }
  function buyPlane(id) {
    const P = PLANE_SKINS[id], e = E(); if (!P) return { err: '없는 수송기 스킨입니다' };
    if (ownsPlane(id)) return { err: '이미 가지고 있습니다' };
    if (e.gold < P.price) return { err: `${GOLD_NAME}이(가) 부족합니다 — 필요 ${P.price.toLocaleString('ko-KR')}, 보유 ${Math.floor(e.gold).toLocaleString('ko-KR')}` };
    e.gold -= P.price; STATS.planes.push(id); changed('plane');
    if (!plook()) equipPlane(id);   // 처음 산 수송기는 바로 장착
    return { ok: true };
  }
  // ---------- v41 차량 도색 (창고 › 차량 › 도색) ----------
  //  고른 값: SETTINGS.vpaint[스킨] = [기본 색 번호, 고급 도색 id | 0, 무늬 id | 0] · 고급 도색은 창고에서 골드 탄피로 사야 쓸 수 있음(가진 목록 STATS.vpaints)
  const ownsPaint = (fx) => !!VehPaint.FX[fx] && (STATS.vpaints || []).includes(fx);
  function paintOf(skin) {
    const raw = SETTINGS.vpaint && typeof SETTINGS.vpaint === 'object' ? SETTINGS.vpaint[skin] : null, n = VehPaint.norm(skin, raw);
    if (n && n.fx && !ownsPaint(n.fx)) n.fx = null;   // 사지 않은 고급 도색은 쓰지 않음 (다른 기기에서 고른 값 등)
    return n && (n.c || n.fx || n.p) ? n : null;
  }
  function setPaint(skin, ch) {
    if (!VehPaint.has(skin) || !ownsVeh(skin)) return false;
    const n = VehPaint.norm(skin, ch); if (n && n.fx && !ownsPaint(n.fx)) return false;
    const v = SETTINGS.vpaint && typeof SETTINGS.vpaint === 'object' ? Object.assign({}, SETTINGS.vpaint) : {};
    if (n) v[skin] = VehPaint.pack(n); else delete v[skin];
    SETTINGS.vpaint = v; if (VSKINS[skin] && VEH_SKIN_TYPES[VSKINS[skin].veh]) SETTINGS.lveh = VSKINS[skin].veh; saveSettings(); for (const f of listeners) try { f('vpaint'); } catch (err) { console.warn(err); }
    return true;
  }
  function buyPaint(fx) {
    const F = hasId(VehPaint.FX, fx) ? VehPaint.FX[fx] : null, e = E(); if (!F) return { err: '없는 도색입니다' };
    if (ownsPaint(fx)) return { err: '이미 가지고 있습니다' };
    if (e.gold < F.price) return { err: `${GOLD_NAME}이(가) 부족합니다 — 필요 ${F.price.toLocaleString('ko-KR')}, 보유 ${Math.floor(e.gold).toLocaleString('ko-KR')}` };
    e.gold -= F.price; STATS.vpaints.push(fx); changed('vpaint');
    return { ok: true };
  }
  // 외형 묶음으로 보내는 도색: 장착한 스킨 중 도색을 고른 것만 { 스킨: [색, 효과, 무늬] }
  function vpLook() { const vl = vlook(), out = {}; let any = false; for (const t in vl) { const id = vl[t], n = id ? paintOf(id) : null; if (n) { out[id] = VehPaint.pack(n); any = true; } } return any ? out : null; }
  function equipVeh(type, id) { const v = vlookFix(); v[type] = id && ownsVeh(id) ? id : null; SETTINGS.vlook = v; vrandSet(type, false, true); if (v[type]) SETTINGS.lveh = type; saveSettings(); for (const f of listeners) try { f('vequip'); } catch (err) { console.warn(err); } }
  // ---------- v42.4 랜덤 (창고 › 차량 › 차종마다 「랜덤」) ----------
  //  켜면(SETTINGS.vrand[차종] = 1) 가진 그 차종 스킨 중 하나를 무작위로 — 로비로 돌아올 때마다 다시 뽑음(vroll · 11_game.js toLobby) → 경기마다 다른 차
  //  뽑은 것은 이 기기 기억(ROLL)에만 · 로비 진열 · 파티원 · 경기가 모두 같은 것을 봄 (vlook 이 그 값) · 가진 것이 둘 이상이면 바로 전과 다른 것으로
  //  창고에서 다른 스킨을 고르면 그 차종의 랜덤은 꺼짐 (equipVeh) · 랜덤을 다시 누르면 그 자리에서 다시 뽑기
  const ROLL = {};
  const vrandOn = (t) => !!(SETTINGS.vrand && typeof SETTINGS.vrand === 'object' && SETTINGS.vrand[t]);
  const vpool = (t) => Object.keys(VSKINS).filter((k) => VSKINS[k].veh === t && ownsVeh(k));
  const vrollOk = (t) => !!ROLL[t] && !!VSKINS[ROLL[t]] && VSKINS[ROLL[t]].veh === t && ownsVeh(ROLL[t]);
  function vrollOne(t) {
    const P = vpool(t); if (!P.length) return (ROLL[t] = null);
    let i = Math.floor(Math.random() * P.length); if (P.length > 1 && P[i] === ROLL[t]) i = (i + 1 + Math.floor(Math.random() * (P.length - 1))) % P.length;
    return (ROLL[t] = P[i]);
  }
  function vrandSet(t, on, quiet) {
    const r = SETTINGS.vrand && typeof SETTINGS.vrand === 'object' ? Object.assign({}, SETTINGS.vrand) : {};
    if (on) r[t] = 1; else delete r[t];
    SETTINGS.vrand = Object.keys(r).length ? r : null;
    if (on) { vrollOne(t); SETTINGS.lveh = t; }
    if (quiet) return; saveSettings(); for (const f of listeners) try { f('vequip'); } catch (err) { console.warn(err); }
  }
  //  vroll(t): 그 차종만 다시 (창고에서 랜덤을 다시 누름) · vroll(): 랜덤인 차종 모두 (로비로 돌아올 때)
  function vroll(t) {
    const ts = t ? [t] : Object.keys(VEH_SKIN_TYPES).filter(vrandOn); if (!ts.length) return;
    for (const k of ts) vrollOne(k);
    for (const f of listeners) try { f('vequip'); } catch (err) { console.warn(err); }
  }
  // ---------- 장착(총기): 총마다 스킨 하나. 경기에서 그 총을 들면 내 스킨 ----------
  //  glookRaw: 저장된 그대로(UPGRADE 는 기본 id) · glook: 경기·로비·같이 하기에 보내는 것(UPGRADE 는 고른 외형 단계의 id — 10_upg.js Upg.vis)
  function glookRaw() { const v = SETTINGS.glook && typeof SETTINGS.glook === 'object' ? SETTINGS.glook : {}, out = {}; for (const g in v) { const S = GSKINS[v[g]]; if (S && S.gun === g && !(S.upg && S.upg.lv) && ownsGun(v[g])) out[g] = v[g]; } return out; }
  function glook() { const out = glookRaw(); if (typeof Upg !== 'undefined') for (const g in out) out[g] = Upg.vis(out[g]); return out; }
  function equipGun(gun, id) {
    if (id && GSKINS[id] && GSKINS[id].upg && GSKINS[id].upg.lv) { if (typeof Upg !== 'undefined') Upg.select(GSKINS[id].upg.base, GSKINS[id].upg.lv, true); id = GSKINS[id].upg.base; }   // 단계 외형을 고르면 기본 id 로 장착 + 외형 단계 선택
    const v = glookRaw(); if (id && GSKINS[id] && GSKINS[id].gun === gun && ownsGun(id)) v[gun] = id; else delete v[gun];
    SETTINGS.glook = v; SETTINGS.gshow = gun; saveSettings(); for (const f of listeners) try { f('gequip'); } catch (err) { console.warn(err); }
  }
  // 로비 캐릭터가 드는 총: 마지막으로 스킨을 바꾼 총 (없으면 M416)
  function showGun() { const g = SETTINGS.gshow; return g && ITEMS[g] && ITEMS[g].type === 'weapon' ? g : 'm416'; }
  // ---------- 여러 기기 합치기 ----------
  //  base: 마지막 동기화 때의 기록, local: 이 기기, server: 서버. 숫자(재화·전적)는 서버 + (이 기기에서 늘어난/줄어든 양)
  function mergeStats(base, local, server) {
    const B = base || {}, L = local || {}, S = server || {}, out = Object.assign({}, S);
    const delta = (b, l, s) => (s || 0) + ((l || 0) - (b || 0));
    for (const k of ['matches', 'wins', 'kills', 'xp']) out[k] = Math.max(0, base ? delta(B[k], L[k], S[k]) : Math.max(L[k] || 0, S[k] || 0));
    if (L.pt || S.pt) out.pt = Math.max(0, base ? delta(B.pt, L.pt, S.pt) : Math.max(L.pt || 0, S.pt || 0));   // v37.7 플레이타임(초 — 10_ranking.js): 바뀐 양만 더함
    out.best = Math.min(L.best || 99, S.best || 99);
    { const mb = Math.max(L.meleeBest || 0, S.meleeBest || 0); if (mb) out.meleeBest = mb; }   // v24.2 한 경기 근접 처치 최고 (파쇄기) — 큰 쪽
    out.recent = JSON.stringify(L.recent || []) !== JSON.stringify(B.recent || []) ? (L.recent || []) : (S.recent || L.recent || []);
    const dm = {}, Bd = B.dm || {}, Ld = L.dm || {}, Sd = S.dm || {}; for (const k of ['matches', 'wins', 'kills', 'deaths']) dm[k] = Math.max(0, base ? delta(Bd[k], Ld[k], Sd[k]) : Math.max(Ld[k] || 0, Sd[k] || 0)); out.dm = dm;
    out.skins = [...new Set([...(S.skins || []), ...(L.skins || [])])];
    out.vskins = [...new Set([...(S.vskins || []), ...(L.vskins || [])])];
    out.gskins = [...new Set([...(S.gskins || []), ...(L.gskins || [])])];
    if (L.lobbies || S.lobbies) out.lobbies = [...new Set([...(S.lobbies || []), ...(L.lobbies || [])])];   // v30 로비 화면
    if (L.ny27) out.ny27 = 1;   // v46 새해 첫 접속 확인 (10_lobbies_ny.js)
    if (L.planes || S.planes) out.planes = [...new Set([...(S.planes || []), ...(L.planes || [])])];   // v31.3 수송기 스킨
    if (L.vpaints || S.vpaints) out.vpaints = [...new Set([...(S.vpaints || []), ...(L.vpaints || [])])];   // v41 고급 도색
    if (typeof Upg !== 'undefined' && (L.upg || S.upg)) out.upg = Upg.merge(B.upg, L.upg, S.upg);   // UPGRADE 단계·외형 선택 (10_upg.js)
    // 프로필 꾸미기(사진·테두리·칭호): 이 기기에서 바꿨으면 이 기기 것, 아니면 서버 것 · 아이디 변경 시각은 최근 것
    out.prof = JSON.stringify(L.prof || null) !== JSON.stringify(B.prof || null) ? L.prof : (S.prof || L.prof);
    out.nameT = Math.max(L.nameT || 0, S.nameT || 0) || undefined;
    if (typeof Evo !== 'undefined') { const ev = Evo.merge(base ? B.evo : null, L.evo, S.evo); if (ev) out.evo = ev; }   // v27 EPSILON EVOLUTION: 재료·재화는 바뀐 양만 · 레벨은 큰 쪽
    // 베타 테스터: 개발자(서버)가 바꾼 시각 t 가 늦은 쪽 — 이 기기에서 스스로 바꾸지 않음
    { const lb = L.beta || null, sb = S.beta || null; out.beta = lb && (!sb || (lb.t || 0) > (sb.t || 0)) ? lb : sb || undefined; }
    const Be = B.eco || {}, Le = L.eco, Se = S.eco;
    if (Le || Se) {
      const le = Le || {}, se = Se || {}, e = Object.assign({}, se.v ? se : le);
      e.gold = Math.max(0, Se && Le ? (base ? delta(Be.gold, le.gold, se.gold) : Math.max(le.gold || 0, se.gold || 0)) : (le.gold !== undefined ? le.gold : se.gold || 0));
      e.coin = Math.max(0, Se && Le ? (base ? delta(Be.coin, le.coin, se.coin) : Math.max(le.coin || 0, se.coin || 0)) : (le.coin !== undefined ? le.coin : se.coin || 0));
      e.gcoin = Math.max(0, Se && Le ? (base ? delta(Be.gcoin, le.gcoin, se.gcoin) : Math.max(le.gcoin || 0, se.gcoin || 0)) : (le.gcoin !== undefined ? le.gcoin : se.gcoin || 0));
      const pulls = {}; for (const k of new Set([...Object.keys(le.pulls || {}), ...Object.keys(se.pulls || {})])) pulls[k] = Math.max((le.pulls || {})[k] || 0, (se.pulls || {})[k] || 0); e.pulls = pulls;
      // v28.9 공방 금고 보증 횟수: 바뀐 양만 (UPGRADE 스킨이 나와 0 이 된 것도 그대로 전해지게) · 0 ~ FORGE_PITY-1
      { const fb = Be.fp | 0, fl = le.fp | 0, fs = se.fp | 0, f = Se && Le ? (base ? fs + (fl - fb) : Math.max(fl, fs)) : (Le ? fl : fs); e.fp = clamp(f, 0, FORGE_PITY - 1); }
      const la = le.att || { last: '', n: 0 }, sa = se.att || { last: '', n: 0 }; e.att = { last: la.last > sa.last ? la.last : sa.last, n: Math.max(la.n || 0, sa.n || 0) };
      if (le.ny || se.ny) { const a = le.ny || { last: '', n: 0 }, b = se.ny || { last: '', n: 0 }; e.ny = { last: a.last > b.last ? a.last : b.last, n: Math.max(a.n || 0, b.n || 0) }; }   // v46 새해 출석
      const lq = le.q, sq = se.q;
      if (lq && sq) {
        const q = Object.assign({}, lq.d >= sq.d ? lq : sq);
        if (lq.d === sq.d) { q.p = {}; for (const k of new Set([...Object.keys(lq.p || {}), ...Object.keys(sq.p || {})])) q.p[k] = Math.max((lq.p || {})[k] || 0, (sq.p || {})[k] || 0); q.c = [...new Set([...(lq.c || []), ...(sq.c || [])])]; q.bonus = lq.bonus || sq.bonus ? 1 : 0; }
        if (lq.w === sq.w) { q.wp = {}; for (const k of new Set([...Object.keys(lq.wp || {}), ...Object.keys(sq.wp || {})])) q.wp[k] = Math.max((lq.wp || {})[k] || 0, (sq.wp || {})[k] || 0); q.wc = [...new Set([...(lq.wc || []), ...(sq.wc || [])])]; }
        e.q = q;
      } else e.q = lq || sq || null;
      // 골드 이벤트: 같은 날·같은 주면 받은 기록은 큰 쪽(합집합)으로 → 다른 기기에서 다시 받을 수 없게
      const lv = le.ev, sv = se.ev;
      if (lv && sv) {
        const v = Object.assign({}, lv.d >= sv.d ? lv : sv);
        if (lv.d === sv.d) { v.rush = Math.max(lv.rush || 0, sv.rush || 0); v.mg = Math.max(lv.mg || 0, sv.mg || 0); v.mgGold = Math.max(lv.mgGold || 0, sv.mgGold || 0); }
        if (lv.w === sv.w) { v.w = lv.w; v.wm = Math.max(lv.wm || 0, sv.wm || 0); v.wk = Math.max(lv.wk || 0, sv.wk || 0); v.wc = [...new Set([...(lv.wc || []), ...(sv.wc || [])])]; v.bc = Math.max(lv.bc || 0, sv.bc || 0); }
        v.spinT = Math.max(lv.spinT || 0, sv.spinT || 0);
        e.ev = v;
      } else e.ev = lv || sv || undefined;
      // 배틀패스: 경험치·판수는 바뀐 양만 더하고, 지급한 단계는 큰 쪽, 플러스는 한쪽이라도 샀으면 유지 (시즌이 다르면 새 시즌 쪽)
      { const lb = le.bp, sb = se.bp, bb = Be.bp && lb && Be.bp.s === lb.s ? Be.bp : null;
        if (lb && sb && lb.s === sb.s) e.bp = { s: lb.s, xp: Math.max(0, bb ? delta(bb.xp, lb.xp, sb.xp) : Math.max(lb.xp || 0, sb.xp || 0)), m: Math.max(0, bb ? delta(bb.m, lb.m, sb.m) : Math.max(lb.m || 0, sb.m || 0)), lv: Math.max(lb.lv || 0, sb.lv || 0), lp: Math.max(lb.lp || 0, sb.lp || 0), plus: lb.plus || sb.plus ? 1 : 0 };
        else e.bp = lb && sb ? ((lb.s || 0) > (sb.s || 0) ? lb : sb) : lb || sb || undefined;
        if (le.bpt || se.bpt) e.bpt = [...new Set([...(se.bpt || []), ...(le.bpt || [])])]; }
      if (le.bplb || se.bplb) e.bplb = 1;   // v30 패스 로비 지난 계정에 한 번 넣었음
      if (le.brx || se.brx) e.brx = 1;   // 백룸 탈출 이벤트 칭호: 한 기기에서라도 받았으면 계정에 유지 (v22: 받기는 계정마다 한 번 — 서버 br_claim, 10_event.js)
      if (le.brx12 || se.brx12) e.brx12 = 1;   // 백룸 12가지 탈출 이벤트 (v22)
      if (le.brmad || se.brmad) e.brmad = 1;
      if (le.tut || se.tut) e.tut = 1;   // v30.2 튜토리얼 완료 (칭호 「신병 수료」 — 10_tutorial.js)
      if (le.lwx || se.lwx) e.lwx = 1;   // v25 LOW WATER 생존 이벤트 칭호 (서버 lw_claim — 10_event_lw.js)   // v24.2 백룸 히든 칭호 「광인」 (서버 br_hidden — 10_event.js)
      if (le.gr || se.gr) e.gr = [...new Set([...(se.gr || []), ...(le.gr || [])])];   // 받은 보상 id (보상 대기열 — 두 번 들어가지 않게)
      // v30.1 오늘의 스킨: 같은 시간이면 재설정을 더 한 쪽의 3칸(같으면 산 기록 합집합) · 다른 시간이면 늦은 시간 쪽 · 재설정 횟수는 늦게 시작한 6시간 쪽(같으면 큰 수)
      { const ld = le.ds, sd = se.ds;
        if (ld && sd) {
          const pick = ld.h !== sd.h ? ((ld.h | 0) > (sd.h | 0) ? ld : sd) : (ld.s | 0) !== (sd.s | 0) ? ((ld.s | 0) > (sd.s | 0) ? ld : sd) : null, d = Object.assign({}, pick || ld);
          d.b = pick ? [...(pick.b || [])] : [...new Set([...(ld.b || []), ...(sd.b || [])])];
          const lt = ld.t || 0, st = sd.t || 0; if (lt !== st) { const w = lt > st ? ld : sd; d.n = w.n | 0; d.t = w.t || 0; } else d.n = Math.max(ld.n | 0, sd.n | 0);
          e.ds = d;
        } else e.ds = ld || sd || undefined; }
      e.welcome = 1; e.rev = Math.max(le.rev || 0, se.rev || 0) + 1; e.dev = DEV;
      // v33.3 첫 접속 선물 안내는 새 계정에 한 번만: 어느 쪽이든 띄운 적 있거나 서버에 이미 재화 기록이 있던 계정이면 띄운 것으로 (예전엔 서버 것을 바탕으로 합치며 이 표시를 잃어 새로고침마다 다시 떴다)
      if (le.welcomed || se.welcomed || (Se && Le && se.v)) e.welcomed = 1;
      out.eco = e;
    }
    return out;
  }
  // ---------- 배틀패스 ----------
  let bpNews = [], bpLast = null;   // bpNews: 방금 들어온 단계 보상(화면 알림용, 저장 안 함) · bpLast: 마지막 경기에서 얻은 패스 경험치
  function bpS() { const e = E(); if (!e.bp || typeof e.bp !== 'object' || e.bp.s !== BP.season) e.bp = { s: BP.season, xp: 0, m: 0, lv: 0, lp: 0, plus: 0 }; if (!Array.isArray(e.bpt)) e.bpt = []; return e.bp; }
  const bpLvOf = (xp) => Math.min(BP.max, Math.floor((xp || 0) / BP.per));
  // 아직 안 들어온 단계 보상을 넣는다 → 넣은 보상 목록 [{ lv, plus, k, n, box, title, res(상자에서 나온 것) }]
  function bpGrant() {
    const b = bpS(), e = E(), lv = bpLvOf(b.xp), got = [];
    const one = (L, plus) => {
      const R = bpReward(L, plus), o = { lv: L, plus, k: R.k, n: R.n, box: R.box, title: R.title };
      if (R.k === 'box') { o.res = []; for (let i = 0; i < R.n; i++) o.res.push(give(draw(R.box))); }
      else if (R.k === 'skin' || R.k === 'gskin' || R.k === 'lobby') { o.id = R.id; o.rar = R.rar; o.res = [give(R)]; }   // v29 패스 한정 스킨 (중복이면 give 가 되돌려 줌)
      else give(R);
      if (R.title && !e.bpt.includes(R.title)) e.bpt.push(R.title);
      got.push(o);
    };
    while (b.lv < lv) one(++b.lv, false);
    if (b.plus) while (b.lp < lv) one(++b.lp, true);
    // v30 패스 로비(무료 15단계)를 넣기 전에 이미 그 단계를 지난 계정: 한 번 넣어 줌 (가지고 있으면 그대로)
    if (b.lv >= BP_LOBBY.lv && LOBBY_FX[BP_LOBBY.id] && !(STATS.lobbies || []).includes(BP_LOBBY.id) && !e.bplb) { e.bplb = 1; const R = bpReward(BP_LOBBY.lv, false); if (R.k === 'lobby') { got.push({ lv: BP_LOBBY.lv, plus: false, k: R.k, id: R.id, rar: R.rar, res: [give(R)] }); } }
    if (got.length) bpNews.push(...got);
    return got;
  }
  // 패스 경험치 더하기 → { xp, lv0, lv, got }.  silent: 저장·알림은 호출한 쪽에서(changed)
  function bpAdd(xp, silent) {
    const b = bpS(), lv0 = bpLvOf(b.xp); xp = Math.max(0, Math.round(xp || 0));
    b.xp = Math.min(BP.max * BP.per, (b.xp || 0) + xp);
    const got = bpGrant(), r = { xp, lv0, lv: bpLvOf(b.xp), got };
    if (!silent) changed('bp');
    return r;
  }
  function bpInfo() {
    const b = bpS(); if (bpGrant().length) changed('bp');   // 다른 기기와 합쳐져 단계가 올랐으면 여기서 지급
    const lv = bpLvOf(b.xp), X = BP.xp;
    return { season: BP.season, name: BP.name, max: BP.max, per: BP.per, xp: b.xp, lv, cur: lv >= BP.max ? BP.per : b.xp - lv * BP.per, plus: !!b.plus, cost: BP.plusCost, m: b.m || 0, everyLeft: X.every - (b.m || 0) % X.every };
  }
  // 배틀패스 플러스 구매: 골드 탄피를 내고, 지금 단계까지의 플러스 보상을 한꺼번에 받는다
  function bpBuy() {
    const e = E(), b = bpS(); if (b.plus) return { err: '이미 배틀패스 플러스를 가지고 있습니다' };
    if (e.gold < BP.plusCost) return { err: `${GOLD_NAME}이(가) 부족합니다 (필요 ${BP.plusCost.toLocaleString()} · 보유 ${e.gold.toLocaleString()})` };
    e.gold -= BP.plusCost; b.plus = 1; const got = bpGrant(); changed('bp');
    return { got };
  }
  function bpTake() { const n = bpNews; bpNews = []; return n; }
  const bpPeek = () => bpNews.slice();   // v29: 뽑기 결과 화면이 '패스 보상이 이어서 열린다'고 알릴 때 (가져가지 않음)
  const bpTitle = (id) => (E().bpt || []).includes(id);
  // 데스매치 한 판 끝 (10_dm.js)
  function bpDm(kills, win) { const X = BP.xp; bpLast = bpAdd(X.dm + Math.min(X.killMax, kills || 0) * X.dmKill + (win ? X.dmWin : 0)); return bpLast; }
  // ---------- v23 랭크 개편 보상 (10_rank.js settle) ----------
  //  가지고 있지 않은 최상위 등급 스킨(엡실론 · EXCLUSIVE — 옷·총기·차량, 테스터 제외) n종을 무작위로. 모자라면 울트라레어, 그래도 모자라면 골드 탄피 3,000씩
  //  seed: 계정마다 고정 → 두 기기에서 동시에 받아도 같은 스킨이라 합쳐도 늘지 않는다.  돌려주는 값: 지급 카드 목록 (give 결과)
  function grantTop(n, seed) {
    E();
    let h = 2166136261; for (const ch of String(seed || '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    const R = mulberry32(h), got = [];
    const pool = (rars) => {
      const out = [];
      for (const id of Object.keys(Body.SKINS)) { const d = Body.SKINS[id]; if (rars.includes(d.rar) && !/_basic$/.test(id) && !bpLimited(d) && !limitedSkin(d) && !setPart(d) && !owns(id)) out.push({ k: 'skin', id, rar: d.rar }); }
      for (const id of Object.keys(GSKINS)) { const d = GSKINS[id]; if (rars.includes(d.rar) && !d.tester && !bpLimited(d) && !limitedSkin(d) && !ownsGun(id)) out.push({ k: 'gskin', id, rar: d.rar }); }
      for (const id of Object.keys(VSKINS)) { const d = VSKINS[id]; if (rars.includes(d.rar) && !limitedSkin(d) && !ownsVeh(id)) out.push({ k: 'vskin', id, rar: d.rar }); }
      return out;
    };
    for (const rars of [[7, 8], [5]]) { const P = pool(rars); while (got.length < n && P.length) got.push(give(P.splice(Math.floor(R() * P.length), 1)[0])); }
    while (got.length < n) got.push(give({ k: 'gold', n: 3000, rar: 8 }));
    changed('grant');
    return got;
  }
  // ---------- 개발자 계정 (10_dev.js) ----------
  // 모든 옷·차량·총기 스킨을 기록에 넣는다 (이미 있으면 그대로). 넣은 개수
  function devGrantAll() {
    E(); let n = 0;
    const add = (arr, ids) => { const s = new Set(arr); for (const id of ids) if (!s.has(id)) { arr.push(id); n++; } };
    add(STATS.skins, Object.keys(Body.SKINS).filter((k) => !/_basic$/.test(k)));
    add(STATS.vskins, Object.keys(VSKINS)); add(STATS.planes, PLANE_SKIN_IDS); add(STATS.vpaints, VehPaint.FX_IDS); add(STATS.gskins, Object.keys(GSKINS).filter((id) => !GSKINS[id].tester && !(GSKINS[id].upg && GSKINS[id].upg.lv)));   // 테스터 스킨은 베타 테스터 칭호로만 (엡실론은 개발자 계정에 지급)
    if (n) changed('dev');
    return n;
  }
  function devAdd(kind, n) { const e = E(); if (kind === 'gold') e.gold += n; else if (kind === 'coin') e.coin += n; else if (kind === 'gcoin') e.gcoin += n; else if (kind === 'bp') bpAdd(n, true); changed('dev'); }
  function devAttend() { E().att.last = ''; changed('dev'); }
  function devQuests() { const e = E(), q = e.q; for (const id of q.ids) q.p[QUESTS[id].key] = QUESTS[id].goal; for (const id in WEEKLY) q.wp[WEEKLY[id].key] = WEEKLY[id].goal; changed('dev'); }
  return { E, today, weekKey, nyInfo, nyAttend, evInfo, evClaim, evClaimable, owns, ownsVeh, ownsGun, ownsPlane, plook, equipPlane, buyPlane, ownsPaint, paintOf, setPaint, buyPaint, vpLook, isBeta, gskinsOwned, serialOf, ownedSkins, grantTop, devGrantAll, devAdd, devAttend, devQuests, pool, draw, pull, forgeInfo, exchange, exchangeGun, gunPrice, dsInfo, dsBuy, dsReroll, dsPrice, dsAll, dsCat, attendInfo, attend, questList, questAdd, claim, claimBonus, claimable, matchEnd, found, brClaim, grant, flushGrants, bpInfo, bpBuy, bpAdd, bpTake, bpPeek, bpTitle, bpDm, get bpLast() { return bpLast; }, vlook, vlookFix, equipVeh, vrand: vrandOn, vrandSet, vroll, vpool, glook, glookRaw, equipGun, showGun, mergeStats, changed,
    on: (f) => listeners.push(f), get gold() { return E().gold; }, get coin() { return E().coin; }, get gcoin() { return E().gcoin; }, DEV };
})();
