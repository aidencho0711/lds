// ============================================================
// 04_skins_item.js — v26 투척 무기·회복 아이템 스킨 목록 (창고·상점 뽑기) — 색이 아니라 모양이 바뀐다
//  · slot 't_<투척 id>'·'h_<회복 id>' (04_body.js SLOTS) · shape = 05_models_iskin_<throw|heal>.js 의 ISHAPE 열쇠
//  · 성능은 기본과 똑같다 (사용 시간·회복량·신관·피해·범위·연막 가림·섬광 밝기) — 모양 · 날아가는 꼬리 · 터질 때 장식 · 회복 효과만
//  · 울트라레어(5) = 모든 상태 전용 동작(09_player_iskin_<throw|heal>.js) · 슈퍼레어(4) = 살펴보기(회복 아이템은 진열대) · 그 아래 = 모양
//  · box: br 배틀로얄 · sp 스페셜 · sup 보급 · ss 폭풍과 불씨(폭풍선·불씨 공방 두 테마 라인)
// ============================================================
Object.assign(Body.SKINS, {
  // ---------- 투척 무기 ----------
  frag_br_desert: { slot: 't_frag', box: 'br', rar: 1, name: '사막 파인애플', desc: '모래색 격자 몸통 · 빛바랜 노란 띠', shape: 'f_desert' },
  frag_sup_brass: { slot: 't_frag', box: 'sup', rar: 3, name: '탄피 장식', desc: '녹인 탄피 조각을 박아 넣은 검은 몸통 · 놋쇠 신관', shape: 'f_brass' },
  frag_ss_seed: { slot: 't_frag', box: 'ss', rar: 4, name: '폭풍 씨앗', desc: '쇠 창 안에 구름 한 점이 갇힌 수류탄 · 청백 꼬리 · 살펴보기', shape: 'f_seed' },
  frag_ss_core: { slot: 't_frag', box: 'ss', rar: 5, name: '뇌운 코어', desc: '유리 구슬 속 작은 먹구름과 번개 · 쇠 고리 두 개 · 모든 동작 전용 · 번개 그을음', shape: 'f_core' },
  smoke_br_moss: { slot: 't_smoke', box: 'br', rar: 1, name: '숲 안개', desc: '이끼색 통 · 옅은 녹회색 연기', shape: 's_moss' },
  smoke_sp_spray: { slot: 't_smoke', box: 'sp', rar: 4, name: '스프레이 캔', desc: '물감이 흘러내린 그래피티 캔 · 분홍 기가 도는 연기 · 살펴보기', shape: 's_spray' },
  molo_sp_wine: { slot: 't_molotov', box: 'sp', rar: 3, name: '와인 병', desc: '짙은 녹색 와인 병 · 붉은 천 심지 · 금박 라벨', shape: 'm_wine' },
  molo_ss_crucible: { slot: 't_molotov', box: 'ss', rar: 5, name: '도가니 화염병', desc: '쇠 그물로 감싼 병 속 출렁이는 쇳물 · 부싯돌 바퀴 점화 · 모든 동작 전용', shape: 'm_crucible' },
  flash_sup_chrome: { slot: 't_flash', box: 'sup', rar: 1, name: '크롬 실린더', desc: '거울처럼 반짝이는 은색 통', shape: 'l_chrome' },
  flash_sp_bulb: { slot: 't_flash', box: 'sp', rar: 4, name: '카메라 플래시', desc: '옛 사진기 반사갓과 전구 · 살펴보기', shape: 'l_bulb' },
  impact_sup_hazard: { slot: 't_impact', box: 'sup', rar: 3, name: '경고 줄무늬', desc: '노랑·검정 사선 몸통 · 빨간 신관 캡', shape: 'i_hazard' },
  impact_ss_hammer: { slot: 't_impact', box: 'ss', rar: 4, name: '망치 머리', desc: '무쇠 망치 머리 모양 · 불똥 꼬리 · 살펴보기', shape: 'i_hammer' },
  zone_sup_reson: { slot: 't_zonegren', box: 'sup', rar: 3, name: '공명기', desc: '투명 몸통 안에서 도는 빛 고리 세 개', shape: 'z_reson' },
  // ---------- 회복 아이템 ----------
  band_br_camo: { slot: 'h_bandage', box: 'br', rar: 1, name: '위장 붕대', desc: '카키 위장 무늬 붕대 롤', shape: 'b_camo' },
  band_sp_dots: { slot: 'h_bandage', box: 'sp', rar: 3, name: '반창고 롤', desc: '알록달록 물방울 무늬 롤 · 빨간 심', shape: 'b_dots' },
  aid_br_field: { slot: 'h_firstaid', box: 'br', rar: 1, name: '야전 가방', desc: '올리브 천 가방 · 흰 띠와 십자', shape: 'a_field' },
  aid_ss_cloud: { slot: 'h_firstaid', box: 'ss', rar: 4, name: '구름 가방', desc: '하늘색 방수 가방 · 열면 작은 전기 · 진열대 살펴보기', shape: 'a_cloud' },
  aid_ss_rod: { slot: 'h_firstaid', box: 'ss', rar: 5, name: '피뢰 응급함', desc: '피뢰침 손잡이 금속 응급함 · 충전 패드 · 모든 동작 전용 · 번개 고리', shape: 'a_rod' },
  med_sup_hard: { slot: 'h_medkit', box: 'sup', rar: 3, name: '하드케이스', desc: '검은 하드케이스 · 주황 손잡이와 걸쇠', shape: 'k_hard' },
  med_ss_forge: { slot: 'h_medkit', box: 'ss', rar: 5, name: '단조 의료 키트', desc: '계단처럼 펼쳐지는 무쇠 공구함 · 달군 붕대 · 모든 동작 전용 · 따뜻한 김', shape: 'k_forge' },
  drink_sp_lemon: { slot: 'h_drink', box: 'sp', rar: 1, name: '레몬 캔', desc: '노란 캔 · 레몬 조각 그림', shape: 'd_lemon' },
  drink_sp_soda: { slot: 'h_drink', box: 'sp', rar: 3, name: '유리병 탄산', desc: '옛날식 유리병 · 왕관 병뚜껑', shape: 'd_soda' },
  drink_ss_ember: { slot: 'h_drink', box: 'ss', rar: 4, name: '용광 원액', desc: '무쇠 보온병 · 주황 빛 띠 · 진열대 살펴보기', shape: 'd_ember' },
  pills_sup_week: { slot: 'h_pills', box: 'sup', rar: 1, name: '알약 케이스', desc: '요일 칸이 나뉜 약통', shape: 'p_week' },
  pills_sup_safe: { slot: 'h_pills', box: 'sup', rar: 4, name: '금고형 약통', desc: '다이얼을 돌려 여는 작은 금고 · 진열대 살펴보기', shape: 'p_safe' },
});
