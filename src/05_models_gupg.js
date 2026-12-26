// ============================================================
// 05_models_gupg.js — UPGRADE 등급 총기 스킨: 데이터 · 무늬 · 단계별 외장 모델 (v28)
//  · UPGRADE 는 EPSILON 과 별개의 희귀도(RARITY[9]). 스킨 하나가 LEVEL 0~5 로 진화한다 — 희귀도(rar 9)와 단계(upg.lv)는 따로 둔다
//  · 스킨 5종 (총마다 다른 디자인 · 겹치는 모양 없음) — 이 파일에 셋, v42.7 저격 둘(Win94 ABYSS TIDE · AWM ROSE NOIR)은 총 전체를 새로 빚어 05_models_gup_*.js 에(UPGX):
//      M416 ION SOVEREIGN — 첨단 에너지 정밀 무기: 티타늄 화이트 · 매트 블랙 · 실버 · 일렉트릭 시안
//      AUG  PRISM VEIL — 크리스털·프리즘 천상의 기계: 아이스 화이트 · 메탈릭 실버 · 페일 시안 · 오팔 반사 (불펍 구조 그대로)
//      VK9  NIGHTFALL PROTOCOL — 가장 어둡고 공격적: 다크 그래파이트 · 건메탈 블랙 · 크림슨 · 딥 바이올렛 (비대칭 외장)
//  · 단계마다 GSKINS 항목이 하나씩 있다: 기본 id = LEVEL 0, `${id}_l1` ~ `_l5` = 그 단계 외형. 장착 목록(Eco.glook)은 고른 외형 단계의 id 를
//    내보내므로 같이 하기 다른 기기·봇 화면·킬 로그까지 그 단계 외형이 그대로 보인다(10_upg.js). 보유·진행은 기본 id 로만 저장
//  · 외장은 실제 모델 좌표(05_models.js GUNS.vk9 · 05_models_guns.js m416 · aug)에 맞춰 손으로 배치 — 조준선(레일 위)·총구 앞(보정기)·탄창 교체를 피함
//    탄창 외장은 탄창 부품(parts.mag)에 붙여 재장전 때 같이 움직이고, 확장 탄창이면 길이에 맞춰 늘림
//  · 재질: 몸체 외장 = 그 총의 스킨 재질(무늬·금속감이 같고 꺼내기·넣기 빛 띠에 같이 나타나고 사라짐)
//          발광부 = 단계·총마다 다르게 켜지는 빛 셰이더 하나(LIGHT) · 크리스털 = 반투명 프리즘 셰이더(CRYS, AUG)
//  · v28.8 부속품·조준경 외장: 승천(UPG_ATT)부터 부속품도 스킨 재질 + 총마다 다른 외장(attParts · 조준경 자리표 ASC) · 완성(UPG_ATT_LIT)부터 그 홈에 빛
//  · 성능(피해·연사·반동·탄속·사거리·탄창·장전 시간·조준·판정)은 손대지 않는다 — 외형·효과만
// ============================================================
const UPG_LV = [
  { k: 'INITIAL', n: '기본' }, { k: 'ENHANCED', n: '강화' }, { k: 'AWAKENED', n: '각성' },
  { k: 'ASCENDED', n: '승천' }, { k: 'OVERDRIVE', n: '과부하' }, { k: 'ABSOLUTE', n: '완성' },
  { k: 'BEYOND', n: '초월' }, { k: 'FINALE', n: '피날레' },   // v28.6: 초월 = 전용 총성 + 새 외형 · 피날레 = 최종 외형 + 꺼내기·넣기 전용 효과(3인칭 포함)
];
const UPG_MAX = UPG_LV.length - 1;
const UPG_ATT = 3, UPG_ATT_LIT = 5;   // v28.8 부속품·조준경 외장(승천부터) · 그 홈에 빛(완성부터) — 05_models_gskin.js apply · 05_models_gupgfx.js attAtt
const UPGM = (() => {
  // ---------- 스킨 정의 ----------
  //  acc: 대표 빛 색 · acc2: 두 번째 빛 색 · lab: LAB 배경·조명 · fx: 효과 색 묶음 · lv[n]: 그 단계에서 새로 생기는 것(LAB 오른쪽 설명)
  const SK = {
    up_m416_ion: {
      gun: 'm416', kind: 'ion', code: 'i', name: 'ION SOVEREIGN', ko: '이온 소버린', acc: 0x3ff0ff, acc2: 0xbffcff, css: '#3ff0ff', css2: '#e8f6fa',
      lab: { bg: 0x04080c, fog: 0x061018, key: 0xdff6ff, rim: 0x3ff0ff, floor: '#0a1a22' },
      pal: [0x3ff0ff, 0x8ff8ff, 0xffffff, 0x1fb8d8], hit: 'zero',
      lore: '이온의 흐름을 다스리는 정밀 병기. 코어가 깨어날수록 회로가 총 전체로 번진다.',
      lv: [
        { t: '티타늄 화이트·매트 블랙 투톤 · 분리선 · 총몸 가운데 잠든 에너지 코어 · 기본 살펴보기', fx: ['티타늄 투톤 도장', '잠든 코어 렌즈', 'ION 각인'] },
        { t: '분리형 티타늄 패널(총열덮개 3장 · 개머리판 기하 장식) · 특수 금속 탄창 외장 · ION SOVEREIGN 엠블럼', fx: ['분리형 티타늄 패널', '기하학 개머리판 장식', '금속 탄창 외장', '엠블럼', '시체 상자 테마 도장'] },
        { t: '회로가 코어에서 바깥으로 차례로 점등 · 코어 고리 6마디 순차 점등 · 총열덮개 시안 표시등 · 코어 빛', fx: ['코어 순차 점등', '회로 발광', '시안 표시등', '코어 고유 조명', '시체 상자 발광·등장 효과'] },
        { t: '각진 블레이드 총열덮개 · 육각 코어 장갑 · 창이 난 탄창 장갑(에너지 셀 3칸) · 골격형 개머리판 · 육각 총구 덮개', fx: ['총몸 디자인 진화', '탄창 셀 장갑', '골격형 개머리판', '육각 총구 덮개', '시체 상자 전용 외형'] },
        { t: '코어→총열덮개 에너지 도관 · 총열을 도는 이온 고리 · 코어 회전자 · 살펴보기 회로 활성화 · 재장전 셀 충전 · 발사 이온 고리', fx: ['살펴보기 강화(패널 개방)', '전용 재장전 효과', '전용 발사 효과', '에너지 애니메이션', '시체 상자 지속 효과'] },
        { t: '코어 완전 활성(흰빛 심) · 코어를 도는 티타늄 날 6장 · 개머리판 날개 · 총 전체 광선 · 이온 입자 · 전용 살펴보기·재장전 · 획득 컷신', fx: ['최종 3D 외형', '코어 완전 활성', '이온 입자', '전용 살펴보기', '전용 재장전', '획득 컷신', '시체 상자 최종 연출'] },
        { t: '특이점 코어(떠 있는 이온 구체 + 짐벌 고리 두 겹) · 패널 사이 에너지 칼날 · 총열 가속 고리 셋 · 개머리 방열 지느러미 · 전용 총성(이온 방전음) · 블루 화이트 빛', fx: ['특이점 코어', '짐벌 고리', '에너지 칼날', '가속 고리', '전용 총성', '처치 효과 강화', '시체 상자 초월 외형'] },
        { t: '소버린 왕관(코어를 도는 티타늄 날 여덟 · 빛 고리) · 개머리 하드라이트 날개 · 역회전 이온 고리 셋 · 플라즈마 레일 · 꺼내기 = 육각 조각이 모여 완성 · 넣기 = 이온 흐름으로 흩어짐(3인칭 포함)', fx: ['최종 완전 외형', '소버린 왕관', '하드라이트 날개', '전용 꺼내기·넣기', '전용 총성', '최종 처치 효과', '시체 상자 피날레'] },
      ],
    },
    up_aug_prism: {
      gun: 'aug', kind: 'prism', code: 'p', name: 'PRISM VEIL', ko: '프리즘 베일', acc: 0xa8f4ff, acc2: 0xffd8f6, css: '#a8f4ff', css2: '#f2f8ff',
      lab: { bg: 0x070a10, fog: 0x0c1220, key: 0xffffff, rim: 0xc8b8ff, floor: '#141a28' },
      pal: [0xa8f4ff, 0xe8fbff, 0xffd8f6, 0xc8b8ff, 0xffffff], hit: 'frost',
      lore: '빛을 가두어 만든 천상의 기계. 크리스털이 빛을 머금을수록 베일이 짙어진다.',
      lv: [
        { t: '아이스 화이트 도자기 바탕의 가는 삼각 분할선 · 메탈릭 실버 · 개머리판의 흐린 원석 · 기본 살펴보기', fx: ['아이스 화이트 도장', '삼각 기하 문양', '흐린 원석'] },
        { t: '은색 프레임(몸체 윗선·개머리 아랫선) · 은 삼각 상감 · 은테 속 깎은 크리스털 · 총열 프리즘 고리 · PRISM VEIL 엠블럼', fx: ['은색 프레임', '깎은 크리스털', '프리즘 고리', '엠블럼', '시체 상자 테마 도장'] },
        { t: '크리스털 속 미세 광원 · 크리스털 판이 차례로 빛을 반사 · 은은한 오팔 반사', fx: ['크리스털 미세 광원', '순차 반사', '오팔 반사', '시체 상자 발광·등장 효과'] },
        { t: '반투명 크리스털 장갑판(입체 다면체) · 크리스털 탄창 · 총열 아래 프리즘 지느러미 · 은테 광학 장식', fx: ['크리스털 장갑판', '크리스털 탄창', '프리즘 지느러미', '광학 장식', '시체 상자 전용 외형'] },
        { t: '살펴보기 때 프리즘에 빛이 흐름 · 크리스털이 자라나는 꺼내기 · 발사 프리즘 조각 · 재장전 탄창 굴절', fx: ['살펴보기 강화(빛 흐름)', '전용 재장전 효과', '전용 발사 효과', '에너지 애니메이션', '시체 상자 지속 효과'] },
        { t: '총열 둘레를 떠도는 크리스털 베일 · 개머리판 크리스털 날개 · 조명에 반응하는 크리스털 · 무지개 굴절 · 전용 살펴보기·재장전 · 획득 컷신', fx: ['최종 3D 외형', '떠도는 크리스털 베일', '조명 반응 크리스털', '전용 살펴보기', '전용 재장전', '획득 컷신', '시체 상자 최종 연출'] },
        { t: '오로라 크리스털(빛이 갈라지는 분광 띠) · 개머리 결정 군집 · 총열 아래 크리스털 칼날 · 바깥 베일 결정 열 개 · 전용 총성(유리 공명음)', fx: ['오로라 분광', '결정 군집', '크리스털 칼날', '바깥 베일', '전용 총성', '처치 효과 강화', '시체 상자 초월 외형'] },
        { t: '천상의 프리즘(개머리 크리스털 날개 두 쌍 · 총구 프리즘 별) · 무지개로 빛나는 결정 · 꺼내기 = 결정이 자라나며 빛이 모임 · 넣기 = 무지개 조각으로 부서짐(3인칭 포함)', fx: ['최종 완전 외형', '크리스털 날개', '프리즘 별', '전용 꺼내기·넣기', '전용 총성', '최종 처치 효과', '시체 상자 피날레'] },
      ],
    },
    up_vk9_night: {
      gun: 'vk9', kind: 'night', code: 'n', name: 'NIGHTFALL PROTOCOL', ko: '나이트폴 프로토콜', acc: 0xff1a2e, acc2: 0x8a2cff, css: '#ff2a3e', css2: '#b06bff',
      lab: { bg: 0x060407, fog: 0x0e060c, key: 0xffd0d8, rim: 0xff1a2e, floor: '#1a0c12' },
      pal: [0xff1a2e, 0xff5a3a, 0x8a2cff, 0xc06bff, 0xffd0d8], hit: 'chaos',
      lore: '밤이 내리면 깨어나는 공격 규약. 붉은 에너지가 안정될수록 더 위험해진다.',
      lv: [
        { t: '다크 그래파이트에 비스듬한 비대칭 분리선 · 건메탈 블랙 · 왼쪽에만 잠든 붉은 코어 · 기본 살펴보기', fx: ['그래파이트 비대칭 도장', '잠든 붉은 코어', 'NP-09 각인'] },
        { t: '왼쪽 각진 장갑판 · 오른쪽 기계식 살 패널 · 리벳 박힌 금속 탄창 · 각인 · NIGHTFALL PROTOCOL 엠블럼', fx: ['비대칭 장갑판', '기계식 패널', '금속 탄창', '엠블럼', '시체 상자 테마 도장'] },
        { t: '총몸을 따라 붉은 발광 라인이 마디마다 깨어남 · 붉은 코어 점등 · 딥 바이올렛 이음매 빛', fx: ['붉은 라인 활성', '코어 점등', '바이올렛 이음매', '시체 상자 발광·등장 효과'] },
        { t: '비대칭 블레이드 총열 칼집 · 골격 장갑 개머리 · 붉은 창 탄창 장갑 · 가시 돋은 삼중 코어', fx: ['공격적 디자인 진화', '블레이드 칼집', '장갑 개머리', '붉은 창 탄창', '시체 상자 전용 외형'] },
        { t: '살펴보기 때 외장이 차례로 열리고 코어 순차 점등 · 발사 크림슨 충격 · 재장전 붉은 휩쓸림 · 에너지 흐름', fx: ['살펴보기 강화(외장 개방)', '전용 재장전 효과', '전용 발사 효과', '에너지 애니메이션', '시체 상자 지속 효과'] },
        { t: '세 겹으로 도는 자이로 코어 · 왼쪽 검은 날개 칼날 · 붉은 에너지가 안정적으로 흐름 · 보랏빛 잔재 · 전용 살펴보기·재장전 · 획득 컷신', fx: ['최종 3D 외형', '자이로 코어', '안정된 붉은 흐름', '전용 살펴보기', '전용 재장전', '획득 컷신', '시체 상자 최종 연출'] },
        { t: '이클립스 코어(검은 구체 · 크림슨 코로나) · 길어진 블레이드 칼집 · 개머리 칼날 지느러미 · 총몸의 보랏빛 균열 · 전용 총성(낮은 공허음)', fx: ['이클립스 코어', '크림슨 코로나', '블레이드 칼집', '공허 균열', '전용 총성', '처치 효과 강화', '시체 상자 초월 외형'] },
        { t: '밤의 군주(개머리 그림자 날개 · 코어를 도는 룬 고리) · 총열 아래 크림슨 칼날 · 꺼내기 = 공허의 틈에서 솟아남 · 넣기 = 틈 속으로 삼켜짐(3인칭 포함)', fx: ['최종 완전 외형', '그림자 날개', '룬 고리', '전용 꺼내기·넣기', '전용 총성', '최종 처치 효과', '시체 상자 피날레'] },
      ],
    },
  };
  // v42.7 저격 두 자루(05_models_gup_rose.js · 05_models_gup_tide.js): 스킨 하나 = 파일 하나 (총 전체를 새로 빚음)
  for (const k in UPGX) SK[UPGX[k].id] = UPGX[k].sk;
  const IDS = Object.keys(SK);
  const vid = (base, lv) => (lv > 0 ? base + '_l' + lv : base);
  const baseOf = (id) => { if (!id) return null; const m = /^(up_[a-z0-9]+_[a-z]+)(?:_l([1-7]))?$/.exec(id); return m && SK[m[1]] ? m[1] : null; };
  const lvOf = (id) => { const m = /_l([1-7])$/.exec(id || ''); return m ? +m[1] : 0; };

  // ---------- 무늬 (무늬 + 빛 지도, 이어 붙여도 끊기지 않게) ----------
  const cv = (S) => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const W9 = (S, fn) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) fn(dx, dy); };
  // 패널 나누기: 줄(높이 합 S) · 칸(폭 합 S) → 가장자리가 그대로 이어짐
  function split(L, n, rng, j = 0.6) { const w = []; let s = 0; for (let i = 0; i < n; i++) { const v = j + rng(); w.push(v); s += v; } let a = 0; return w.map((v) => { const o = [a, v / s * L]; a += v / s * L; return o; }); }
  const chamfer = (c, x, y, W, H, k) => { c.beginPath(); c.moveTo(x + k, y); c.lineTo(x + W, y); c.lineTo(x + W, y + H - k); c.lineTo(x + W - k, y + H); c.lineTo(x, y + H); c.lineTo(x, y + k); c.closePath(); };
  function trace(gc, x0, y0, W, H, rng, lw, segs = 3) {
    let px = x0 + W * (0.08 + rng() * 0.2), py = y0 + H * (0.2 + rng() * 0.6); gc.beginPath(); gc.moveTo(px, py);
    for (let s = 0; s < segs; s++) { if (s % 2 === 0) px = Math.min(x0 + W * 0.94, px + W * (0.18 + rng() * 0.32)); else py = clamp(py + (rng() - 0.5) * H * 0.7, y0 + H * 0.1, y0 + H * 0.9); gc.lineTo(px, py); }
    gc.stroke(); gc.beginPath(); gc.arc(px, py, 2.2 * lw, 0, TAU); gc.fill();
  }
  // ION SOVEREIGN: 티타늄 화이트 패널 + 매트 블랙 패널 · 가는 분리선 · 검은 판 안의 회로(빛 지도) — 단계가 오를수록 패널이 잘게·각지게, 실버 테·육각 미세 결
  function ionPat(lv) {
    return (S, pal, rng) => {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256, gap = (lv >= 3 ? 2.2 : 2.8) * lw;
      c.fillStyle = '#20262c'; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const rows = lv >= 3 ? 6 : lv >= 1 ? 5 : 4;
      for (const [y, h] of split(S, rows, rng)) for (const [x, w] of split(S, (lv >= 3 ? 3 : 2) + Math.floor(rng() * 2), rng)) {
        const x0 = x + gap / 2, y0 = y + gap / 2, W = w - gap, H = h - gap, k = Math.min(W, H) * (lv >= 3 ? 0.3 : 0.16), dark = rng() < (lv >= 6 ? 0.52 : lv >= 1 ? 0.36 : 0.3);
        if (!dark) {
          const gr = c.createLinearGradient(0, y0, 0, y0 + H); if (lv >= 6) { gr.addColorStop(0, '#e9eef3'); gr.addColorStop(0.3, '#c9d2db'); gr.addColorStop(1, '#8f9cab'); } else { gr.addColorStop(0, '#f3f5f7'); gr.addColorStop(0.25, '#dde2e6'); gr.addColorStop(1, '#b6bec6'); }
          chamfer(c, x0, y0, W, H, k); c.fillStyle = gr; c.fill();
          if (lv >= 1) { c.save(); chamfer(c, x0, y0, W, H, k); c.clip(); c.strokeStyle = 'rgba(120,135,150,0.13)'; c.lineWidth = 0.8 * lw; const hs = 5 * lw; for (let yy = y0; yy < y0 + H + hs; yy += hs * 0.87) for (let xx = x0 + ((Math.round((yy - y0) / (hs * 0.87)) % 2) * hs) / 2; xx < x0 + W + hs; xx += hs) { c.beginPath(); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; c.lineTo(xx + Math.cos(an) * hs * 0.5, yy + Math.sin(an) * hs * 0.5); } c.closePath(); c.stroke(); } c.restore(); }
          c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.3 * lw; c.beginPath(); c.moveTo(x0 + k, y0 + 1.4 * lw); c.lineTo(x0 + W - 1.5 * lw, y0 + 1.4 * lw); c.stroke();
          if (lv >= 3) { c.strokeStyle = '#aeb8c2'; c.lineWidth = 1.6 * lw; chamfer(c, x0 + 2 * lw, y0 + 2 * lw, W - 4 * lw, H - 4 * lw, k * 0.8); c.stroke(); }
          if (lv >= 5) { c.strokeStyle = 'rgba(150,165,180,0.55)'; c.lineWidth = 0.9 * lw; c.beginPath(); c.moveTo(x0 + W * 0.15, y0 + H * 0.5); c.lineTo(x0 + W * 0.3, y0 + H * 0.3); c.lineTo(x0 + W * 0.7, y0 + H * 0.3); c.lineTo(x0 + W * 0.85, y0 + H * 0.5); c.stroke(); }
          c.fillStyle = '#8e98a2'; for (const [sx, sy] of [[x0 + 4 * lw + k * 0.4, y0 + 4 * lw], [x0 + W - 4 * lw, y0 + H - 4 * lw - k * 0.4]]) { c.beginPath(); c.arc(sx, sy, 1.5 * lw, 0, TAU); c.fill(); }
          if (lv >= 4) { gc.strokeStyle = 'rgba(255,255,255,0.35)'; gc.lineWidth = 1 * lw; chamfer(gc, x0, y0, W, H, k); gc.stroke(); }
        } else {
          chamfer(c, x0, y0, W, H, k); c.fillStyle = '#121417'; c.fill();
          c.fillStyle = 'rgba(255,255,255,0.03)'; for (let i = 0; i < 40; i++) c.fillRect(x0 + rng() * W, y0 + rng() * H, 2 * lw, 0.6 * lw);
          if (lv >= 1) { c.strokeStyle = '#2c3238'; c.lineWidth = 1.2 * lw; c.fillStyle = '#2c3238'; for (let q = 0; q < 2; q++) trace(c, x0, y0, W, H, rng, lw); }
          gc.strokeStyle = '#fff'; gc.fillStyle = '#fff'; gc.lineWidth = (lv >= 4 ? 1.7 : 1.4) * lw; gc.lineJoin = 'round';
          for (let q = 0; q < (lv >= 3 ? 3 : 2); q++) trace(gc, x0, y0, W, H, rng, lw, lv >= 3 ? 4 : 3);
          c.strokeStyle = '#1c7f8e'; c.lineWidth = 1 * lw; c.globalAlpha = lv >= 2 ? 0.8 : 0.35; c.drawImage(g, 0, 0); c.globalAlpha = 1;
        }
      }
      // 빛 지도로 그린 회로 자리에 희미한 시안 홈 (빛이 꺼져도 회로가 보이게)
      //  빛 지도는 검은 바탕의 흰 선(불투명) → 곱하기로 선만 색을 입히고, 밝게 하기(lighten)로 어두운 판에만 얹는다 (흰 판은 그대로)
      const t = cv(S), tc = t.getContext('2d'); tc.drawImage(g, 0, 0); tc.globalCompositeOperation = 'multiply'; tc.fillStyle = lv >= 2 ? '#2fa9b8' : '#3a4a52'; tc.fillRect(0, 0, S, S);
      c.globalCompositeOperation = 'lighten'; c.globalAlpha = 0.85; c.drawImage(t, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      if (lv < 2) { gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S); }
      return { alb: a, glow: g };
    };
  }
  // PRISM VEIL: 아이스 화이트 도자기 · 가는 삼각 분할(오팔 빛이 도는 면) · 은 상감선 — 승천부터 크고 날카로운 결정 면, 완성은 육각별 문양
  function prismPat(lv) {
    return (S, pal, rng) => {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      const bg = c.createLinearGradient(0, 0, S, S); if (lv >= 6) { bg.addColorStop(0, '#cfd9e4'); bg.addColorStop(0.5, '#b4c2d2'); bg.addColorStop(1, '#d2d6ea'); } else { bg.addColorStop(0, '#dfe7ec'); bg.addColorStop(0.5, '#cfdae1'); bg.addColorStop(1, '#dfe7ec'); } c.fillStyle = bg; c.fillRect(0, 0, S, S);
      gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      const N = lv >= 3 ? 5 : 8, cs = S / N, tints = lv >= 5 ? ['rgba(130,220,252,0.38)', 'rgba(255,190,236,0.3)', 'rgba(184,168,255,0.32)', 'rgba(255,255,255,0.4)', 'rgba(150,240,230,0.26)', 'rgba(255,226,190,0.22)'] : lv >= 4 ? ['rgba(140,222,250,0.3)', 'rgba(255,198,238,0.22)', 'rgba(186,172,255,0.24)', 'rgba(255,255,255,0.34)', 'rgba(120,145,170,0.16)'] : ['rgba(150,225,250,0.22)', 'rgba(255,205,240,0.16)', 'rgba(190,175,255,0.18)', 'rgba(255,255,255,0.3)', 'rgba(120,145,170,0.16)'];
      // 삼각 격자 (위아래로 엇갈림) — 면마다 살짝 다른 오팔 기운
      for (let j = 0; j < N; j++) for (let i = 0; i < N * 2; i++) {
        const x = (i * cs) / 2, y = j * cs, up = (i + j) % 2 === 0, jx = lv >= 3 ? (rng() - 0.5) * cs * 0.35 : 0;
        const P = up ? [[x - cs / 2, y + cs], [x + jx, y], [x + cs / 2, y + cs]] : [[x - cs / 2, y], [x + cs / 2, y], [x + jx, y + cs]];
        if (lv >= 1 || rng() < 0.5) { c.fillStyle = tints[Math.floor(rng() * tints.length)]; W9(S, (dx, dy) => { c.beginPath(); c.moveTo(P[0][0] + dx, P[0][1] + dy); c.lineTo(P[1][0] + dx, P[1][1] + dy); c.lineTo(P[2][0] + dx, P[2][1] + dy); c.closePath(); c.fill(); }); }
        if (lv >= 3 && rng() < 0.3) { const gr = c.createLinearGradient(P[0][0], P[0][1], P[2][0], P[2][1]); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(200,220,235,0)'); c.fillStyle = gr; W9(S, (dx, dy) => { c.beginPath(); c.moveTo(P[0][0] + dx, P[0][1] + dy); c.lineTo(P[1][0] + dx, P[1][1] + dy); c.lineTo(P[2][0] + dx, P[2][1] + dy); c.closePath(); c.fill(); }); }
      }
      const line = (cx, x0, y0, x1, y1) => W9(S, (dx, dy) => { cx.beginPath(); cx.moveTo(x0 + dx, y0 + dy); cx.lineTo(x1 + dx, y1 + dy); cx.stroke(); });
      c.strokeStyle = lv >= 1 ? 'rgba(130,148,166,0.55)' : 'rgba(140,155,170,0.35)'; c.lineWidth = 0.8 * lw;
      gc.strokeStyle = '#fff'; gc.lineWidth = 1.2 * lw;
      for (let j = 0; j <= N; j++) { line(c, 0, j * cs, S, j * cs); if (j % 4 === 0) line(gc, 0, j * cs, S, j * cs); }
      for (let i = -N; i <= N * 2; i++) { line(c, i * cs / 2, 0, i * cs / 2 + S / 2, S); line(c, i * cs / 2, 0, i * cs / 2 - S / 2, S); if (i % 5 === 0) line(gc, i * cs / 2, 0, i * cs / 2 + S / 2, S); }
      if (lv >= 1) { c.strokeStyle = 'rgba(210,222,232,0.95)'; c.lineWidth = 2.2 * lw; for (let k = 0; k < 2; k++) { const y = (k + 0.5) * S / 2; line(c, 0, y, S, y); c.strokeStyle = 'rgba(120,135,150,0.6)'; c.lineWidth = 0.8 * lw; line(c, 0, y + 1.8 * lw, S, y + 1.8 * lw); c.strokeStyle = 'rgba(210,222,232,0.95)'; c.lineWidth = 2.2 * lw; } }
      if (lv >= 5) {   // 육각별 문양 (은 + 빛)
        for (let k = 0; k < 3; k++) { const x = (k * 0.33 + 0.16) * S, y = ((k * 0.61) % 1) * S + S * 0.2, R = S * 0.07;
          for (const cx of [c, gc]) { cx.strokeStyle = cx === c ? 'rgba(170,185,200,0.9)' : '#fff'; cx.lineWidth = 1.4 * lw; for (const o of [0, Math.PI / 6]) W9(S, (dx, dy) => { cx.beginPath(); for (let i = 0; i < 3; i++) { const an = o + i * TAU / 3 - Math.PI / 2; cx.lineTo(x + dx + Math.cos(an) * R, y + dy + Math.sin(an) * R); } cx.closePath(); cx.stroke(); }); } }
      }
      if (lv < 2) { gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S); }
      return { alb: a, glow: g };
    };
  }
  // NIGHTFALL PROTOCOL: 다크 그래파이트(가로 결) · 비스듬한 비대칭 판 이음매(빛 받는 모서리) · 기계 각인 · 이음매의 붉은 선(빛 지도)
  //  승천부터 칼날처럼 각진 판 · 딥 바이올렛 판 · 완성은 붉은 룬 줄
  function nightPat(lv) {
    return (S, pal, rng) => {
      const a = cv(S), g = cv(S), c = a.getContext('2d'), gc = g.getContext('2d'), lw = S / 256;
      c.fillStyle = '#17191c'; c.fillRect(0, 0, S, S); gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S);
      for (let i = 0; i < 900; i++) { const y = rng() * S; c.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)'; c.fillRect(rng() * S, y, (8 + rng() * 40) * lw, 0.7 * lw); }
      // 비스듬한 판: 기울기 하나로 자른 띠 (기울기가 같은 띠는 이어 붙여도 이어짐)
      const bands = lv >= 3 ? 7 : 5, slope = 0.5;
      for (let b = 0; b < bands; b++) {
        const y0 = b / bands * S, h = S / bands, col = lv >= 3 && b % 3 === 1 ? '#1e1527' : b % 2 ? '#202327' : '#141619';
        W9(S, (dx, dy) => { c.fillStyle = col; c.beginPath(); c.moveTo(dx, y0 + dy); c.lineTo(S + dx, y0 + dy - S * slope * 0); c.lineTo(S + dx, y0 + h + dy); c.lineTo(dx, y0 + h + dy); c.closePath(); c.fill(); });
      }
      const seam = (cx, x0, y0, x1, y1, w, col) => W9(S, (dx, dy) => { cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath(); cx.moveTo(x0 + dx, y0 + dy); cx.lineTo(x1 + dx, y1 + dy); cx.stroke(); });
      // 가로 이음매 + 비스듬한 칼자국 이음매
      for (let b = 0; b < bands; b++) { const y = b / bands * S; seam(c, 0, y, S, y, 2.2 * lw, '#08090a'); seam(c, 0, y + 1.6 * lw, S, y + 1.6 * lw, 0.8 * lw, '#3c4148'); }
      const cuts = lv >= 3 ? 9 : 6;
      for (let k = 0; k < cuts; k++) {
        const x = rng() * S, y = Math.floor(rng() * bands) / bands * S, L = S / bands * (lv >= 3 ? 1.0 : 1.0), dir = rng() < 0.7 ? 1 : -1;
        seam(c, x, y, x + dir * L * 0.9, y + L, 2 * lw, '#060708'); seam(c, x + 1.6 * lw, y, x + dir * L * 0.9 + 1.6 * lw, y + L, 0.8 * lw, '#40464e');
        const on = lv >= 4 || k % 2 === 0; if (on) seam(gc, x - 2.4 * lw, y, x + dir * L * 0.9 - 2.4 * lw, y + L, 1.4 * lw, '#fff');
      }
      // 붉은 선이 흐르는 가로 홈 (이음매 옆)
      for (let b = 0; b < bands; b += 2) { const y = (b + 0.5) / bands * S; seam(c, 0, y, S, y, 1.6 * lw, lv >= 2 ? '#3a0a10' : '#24262a'); seam(gc, 0, y, S, y, 1.2 * lw, '#fff'); }
      if (lv >= 1) {   // 기계 각인: 육각 볼트 · 눈금
        for (let i = 0; i < 18; i++) { const x = rng() * S, y = rng() * S, r = 2.2 * lw; W9(S, (dx, dy) => { c.fillStyle = '#2c3036'; c.beginPath(); for (let q = 0; q < 6; q++) { const an = q * Math.PI / 3; c.lineTo(x + dx + Math.cos(an) * r, y + dy + Math.sin(an) * r); } c.closePath(); c.fill(); c.fillStyle = '#0a0b0c'; c.fillRect(x + dx - r * 0.5, y + dy - 0.4 * lw, r, 0.8 * lw); }); }
        for (let i = 0; i < 8; i++) { const x = rng() * S, y = rng() * S; for (let q = 0; q < 6; q++) W9(S, (dx, dy) => { c.fillStyle = '#34383e'; c.fillRect(x + dx + q * 3 * lw, y + dy, 0.8 * lw, (q % 3 ? 2.5 : 4.5) * lw); }); }
      }
      if (lv >= 5) {   // 붉은 룬 줄
        for (let k = 0; k < 3; k++) { const y = ((k + 0.3) / 3) * S; let x = rng() * S;
          for (let q = 0; q < 14; q++) { const w = (3 + rng() * 5) * lw, kind = Math.floor(rng() * 3); W9(S, (dx, dy) => { for (const cx of [c, gc]) { cx.strokeStyle = cx === c ? '#5a0c16' : '#fff'; cx.lineWidth = 1.1 * lw; cx.beginPath(); if (kind === 0) { cx.moveTo(x + dx, y + dy - 3 * lw); cx.lineTo(x + dx + w / 2, y + dy + 3 * lw); cx.lineTo(x + dx + w, y + dy - 3 * lw); } else if (kind === 1) { cx.moveTo(x + dx, y + dy); cx.lineTo(x + dx + w, y + dy); cx.moveTo(x + dx + w / 2, y + dy - 3 * lw); cx.lineTo(x + dx + w / 2, y + dy + 3 * lw); } else { cx.moveTo(x + dx, y + dy + 3 * lw); cx.lineTo(x + dx + w, y + dy - 3 * lw); } cx.stroke(); } }); x += w + 2 * lw; }
        }
      }
      if (lv < 2) { gc.fillStyle = '#000'; gc.fillRect(0, 0, S, S); }
      return { alb: a, glow: g };
    };
  }
  // v28.6 초월(6)·피날레(7): 완성 무늬 위에 덧그림 (0~5 단계 무늬는 그대로)
  //  ION = 진주빛 블루 광택 · 플래티넘 갈매기 세공 · 빛 지도에 데이터 흐름(피날레는 육각 격자까지)
  //  PRISM = 오로라 분광 띠 · 결정 모서리마다 빛 · 피날레는 별 격자
  //  NIGHTFALL = 갈라진 공허 균열(보라 속 · 붉은 빛) · 피날레는 크림슨 핏줄과 룬이 더 촘촘히
  const BEYOND = {
    ion(c, gc, S, rng, lv) {
      const lw = S / 256, gr = c.createLinearGradient(0, 0, S, S); gr.addColorStop(0, 'rgba(150,230,255,0.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,170,255,0.2)');
      c.globalCompositeOperation = 'soft-light'; c.fillStyle = gr; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'source-over';
      const seg = (cx, pts, w, col) => W9(S, (dx, dy) => { cx.strokeStyle = col; cx.lineWidth = w; cx.beginPath(); pts.forEach(([x, y], i) => (i ? cx.lineTo(x + dx, y + dy) : cx.moveTo(x + dx, y + dy))); cx.stroke(); });
      for (let i = 0; i < (lv >= 7 ? 16 : 10); i++) { const x = rng() * S, y = rng() * S, w = (10 + rng() * 14) * lw; seg(c, [[x, y], [x + w / 2, y - w * 0.3], [x + w, y]], 1.1 * lw, 'rgba(236,244,250,0.75)'); seg(c, [[x, y + 2.5 * lw], [x + w / 2, y - w * 0.3 + 2.5 * lw], [x + w, y + 2.5 * lw]], 0.7 * lw, 'rgba(120,140,160,0.5)'); }
      // 데이터 흐름: 끊어진 세로 줄 (빛 지도) — 빛 셰이더가 위로 흐르게 비춤
      gc.globalAlpha = 0.8; for (let i = 0; i < (lv >= 7 ? 22 : 12); i++) { const x = rng() * S; let y = rng() * S; for (let q = 0; q < 5; q++) { const h = (2 + rng() * 7) * lw; W9(S, (dx, dy) => { gc.fillStyle = '#fff'; gc.fillRect(x + dx, y + dy, 1.1 * lw, h); }); y += h + (2 + rng() * 5) * lw; } }
      gc.globalAlpha = 1;
      if (lv >= 7) { gc.strokeStyle = 'rgba(255,255,255,0.32)'; gc.lineWidth = 0.8 * lw; const hs = 12 * lw; for (let yy = 0; yy < S + hs; yy += hs * 0.87) for (let xx = ((Math.round(yy / (hs * 0.87)) % 2) * hs) / 2; xx < S + hs; xx += hs) { gc.beginPath(); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; gc.lineTo(xx + Math.cos(an) * hs * 0.5, yy + Math.sin(an) * hs * 0.5); } gc.closePath(); gc.stroke(); } }
    },
    prism(c, gc, S, rng, lv) {
      const lw = S / 256, rb = ['rgba(255,120,170,0.2)', 'rgba(255,200,120,0.18)', 'rgba(250,250,140,0.16)', 'rgba(130,255,190,0.18)', 'rgba(120,210,255,0.22)', 'rgba(190,140,255,0.2)'];
      c.globalCompositeOperation = 'overlay'; for (let i = 0; i < 12; i++) { const y = i / 12 * S; c.fillStyle = rb[i % 6]; c.fillRect(0, y, S, S / 12 + 1); } c.globalCompositeOperation = 'source-over';
      const N = 5, cs = S / N, line = (cx, x0, y0, x1, y1) => W9(S, (dx, dy) => { cx.beginPath(); cx.moveTo(x0 + dx, y0 + dy); cx.lineTo(x1 + dx, y1 + dy); cx.stroke(); });
      gc.strokeStyle = 'rgba(255,255,255,0.75)'; gc.lineWidth = 1 * lw;
      for (let i = -N; i <= N * 2; i++) { if (rng() < 0.55) line(gc, i * cs / 2, 0, i * cs / 2 + S / 2, S); if (rng() < 0.55) line(gc, i * cs / 2, 0, i * cs / 2 - S / 2, S); }
      if (lv >= 7) for (let k = 0; k < 6; k++) { const x = rng() * S, y = rng() * S, R = S * (0.03 + rng() * 0.03); for (const cx of [c, gc]) { cx.strokeStyle = cx === c ? 'rgba(235,245,255,0.9)' : '#fff'; cx.lineWidth = 1.2 * lw; for (let i = 0; i < 4; i++) { const an = i * Math.PI / 4; line(cx, x - Math.cos(an) * R, y - Math.sin(an) * R, x + Math.cos(an) * R, y + Math.sin(an) * R); } } }
    },
    night(c, gc, S, rng, lv) {
      const lw = S / 256;
      // 균열: 갈라지는 선 (보라 속 + 붉은 빛) — 이어 붙여도 끊기지 않게 W9
      const walk = (x, y, a, n, d) => { const pts = [[x, y]]; for (let i = 0; i < n; i++) { a += (rng() - 0.5) * 1.1; x += Math.cos(a) * 5 * lw; y += Math.sin(a) * 5 * lw; pts.push([x, y]); if (d < 2 && rng() < 0.18) walk(x, y, a + (rng() < 0.5 ? -1 : 1) * 0.8, Math.max(3, (n - i) >> 1), d + 1); }
        for (const [cx, w, col] of [[c, 2.6 * lw, '#160a22'], [c, 1.2 * lw, '#7a2ad8'], [gc, (d ? 0.9 : 1.4) * lw, '#fff']]) W9(S, (dx, dy) => { cx.strokeStyle = col; cx.lineWidth = w; cx.lineJoin = 'round'; cx.beginPath(); pts.forEach(([px, py], i) => (i ? cx.lineTo(px + dx, py + dy) : cx.moveTo(px + dx, py + dy))); cx.stroke(); }); };
      for (let i = 0; i < (lv >= 7 ? 9 : 6); i++) walk(rng() * S, rng() * S, rng() * TAU, 10 + Math.floor(rng() * 10), 0);
      if (lv >= 7) { c.globalCompositeOperation = 'soft-light'; const gr = c.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, 'rgba(120,20,40,0.35)'); gr.addColorStop(0.5, 'rgba(40,10,70,0.3)'); gr.addColorStop(1, 'rgba(120,20,40,0.35)'); c.fillStyle = gr; c.fillRect(0, 0, S, S); c.globalCompositeOperation = 'source-over'; }
    },
  };
  const PATS = { ion: ionPat, prism: prismPat, night: nightPat };
  const patOf = (kind, lv) => { if (UPGX[kind]) return UPGX[kind].pat(lv); const base = PATS[kind](lv); return lv < 6 ? base : (S, pal, rng) => { const r = base(S, pal, rng); BEYOND[kind](r.alb.getContext('2d'), r.glow.getContext('2d'), S, rng, lv); return r; }; };
  for (const id of IDS) for (let lv = 0; lv <= UPG_MAX; lv++) GunSkin.PAT2['upg_' + SK[id].kind + lv] = patOf(SK[id].kind, lv);

  // v28.8 부속품·조준경 외장(승천부터) · 그 홈의 빛(완성부터) — LAB 오른쪽 설명 · 스킨 설명에도
  for (const k in SK) { if (UPGX[SK[k].kind]) continue; const a = SK[k].lv[UPG_ATT], b = SK[k].lv[UPG_ATT_LIT]; a.t += ' · 부속품(조준경·보정기·수직 손잡이·대용량 탄창)도 같은 도장 + 전용 외장'; a.fx.push('부속품·조준경 외장'); b.t += ' · 부속품 외장에 빛'; b.fx.push('부속품 발광'); }
  // ---------- GSKINS 등록: 기본 id = LEVEL 0 · _l1~_l5 = 단계 외형 ----------
  //  box 'upg': 상자·교환소·봇 목록에 나오지 않음(rar 9 도 그 목록들에 없음). 성능은 일반 총과 같음
  const GLOWA = { ion: [17, 17, 20, 20, 20, 20], prism: [18, 18, 21, 21, 21, 21], night: [19, 19, 19, 22, 22, 22] };   // LEVEL 2~5 빛 움직임 (셰이더 05_models_gskin.js)
  const GLOWK = [0, 0, 0.9, 1.1, 1.3, 1.6, 1.85, 2.1];
  function entry(id, lv) {
    const S = SK[id], kind = S.kind, L5 = lv >= 5, base = { gun: S.gun, box: 'upg', rar: 9, upg: { base: id, lv, kind }, name: S.name, pat: 'upg_' + kind + lv, sc: 2.6, glowMask: [1, 0, 0] };
    if (UPGX[kind]) return UPGX[kind].entry(base, lv, S);
    if (kind === 'ion') Object.assign(base, { pal: ['#121417', '#e8ecf0', '#c4ccd3', '#3ff0ff'], sc: lv >= 3 ? 2.4 : 2.7, env: 0.95 + lv * 0.04,
      body: { p: 1, mr: [0.12, 0.4 - lv * 0.03] }, furn: { c: 0xe6eaee, mr: [0.1, 0.36] }, steel: { c: lv >= 1 ? 0xd2d8de : 0x9aa2aa, mr: [1, lv >= 1 ? 0.14 : 0.3] } });
    else if (kind === 'prism') Object.assign(base, { pal: ['#eef4f7', '#c8d4dc', '#a8f4ff', '#ffd8f6'], sc: lv >= 3 ? 2.2 : 2.6, env: 0.8 + lv * 0.05,
      body: { p: 1, mr: [0.22, 0.3] }, furn: { c: 0xd9e2e9, mr: [0.25, 0.3] }, steel: { c: lv >= 1 ? 0xdfe6ec : 0xb0b8c0, mr: [1, lv >= 1 ? 0.1 : 0.25] } });
    else Object.assign(base, { pal: ['#17191c', '#202327', '#ff1a2e', '#8a2cff'], sc: lv >= 3 ? 2.6 : 2.9, env: 0.9 + lv * 0.03,
      body: { p: 1, mr: [0.62, 0.42 - lv * 0.03] }, furn: { c: 0x1a1c20, mr: [0.7, 0.36] }, steel: { c: lv >= 1 ? 0x2c2f35 : 0x34373c, mr: [0.95, lv >= 1 ? 0.22 : 0.34] } });
    if (lv >= 2) base.glow = { pat: base.pat, c: kind === 'night' ? 0xff1a2e : kind === 'ion' ? 0x3ff0ff : 0xb8f4ff, k: GLOWK[lv] * (kind === 'prism' ? 0.6 : 1), anim: GLOWA[kind][lv - 2] };
    // fx: 꺼내기·넣기 빛 띠(모든 단계) · 맞힘·처치 — 기본·강화는 약한 효과(lite), 각성부터 전용 처치(05_models_gupgfx.js) · 탄도 색은 과부하부터
    const c = S.acc, c2 = S.acc2;
    base.fx = lv < 2 ? { kind: 'upg' + kind, c, c2, lite: 1, tr: 0, pal: S.pal, lv } : { kind: 'upg' + kind, c, c2, tr: lv >= 6 ? (kind === 'night' ? 0xc03aff : kind === 'ion' ? 0x9fd8ff : 0xfff0ff) : lv >= 4 ? (kind === 'night' ? 0xff3a4a : kind === 'ion' ? 0x8ffcff : 0xd8f8ff) : 0, pal: S.pal, hit: S.hit, lv };
    // 초월부터: 금속이 더 맑게 (ION 플래티넘 · PRISM 거울 은 · NIGHTFALL 흑요석)
    if (lv >= 6) { base.env += kind === 'night' ? 0.12 : 0.04; if (kind === 'ion') base.steel = { c: 0xe8eef4, mr: [1, 0.1] }; else if (kind === 'prism') base.steel = { c: 0xf0f4f8, mr: [1, 0.06] }; else { base.steel = { c: 0x24202a, mr: [0.95, 0.16] }; base.body.mr = [0.7, 0.22]; } }
    base.en = c; base.enK = 1.6 + lv * 0.3; base.enAnim = 1;
    // 각인(05_models_gdeco.js): 기본 = 작은 이름 각인 · 강화부터 = 이름 발광/금속 각인 (엠블럼은 05_models_gupgfx.js 가 직접 붙임)
    //  z = 몸체 길이 비율(GunDeco) · ION 윗몸 코어 앞 · PRISM 앞몸 왼쪽 · NIGHTFALL 오른쪽 탄창 우물 위
    const tx = kind === 'ion' ? { z: 0.43, dy: 0.02, side: 'L', w: 0.07 } : kind === 'prism' ? { z: 0.58, dy: -0.03, side: 'L', w: 0.075 } : { z: 0.72, dy: -0.026, side: 'R', w: 0.06 };
    const nm = kind === 'night' ? (lv >= 1 ? 'NIGHTFALL PROTOCOL' : 'NP-09') : kind === 'ion' ? (lv >= 1 ? 'ION SOVEREIGN' : 'ION') : (lv >= 1 ? 'PRISM VEIL' : 'PRISM');
    base.deco = [Object.assign({ kind: 'text', text: nm, style: lv >= 2 ? 'neon' : 'plain', col: kind === 'night' ? (lv >= 2 ? '#ff3a4e' : '#8a8f96') : kind === 'ion' ? (lv >= 2 ? '#5ff4ff' : '#9aa6b0') : (lv >= 2 ? '#c8f8ff' : '#aab8c4') }, tx)];
    base.desc = S.lv[lv].t; base.lore = S.lore;
    return base;
  }
  for (const id of IDS) for (let lv = 0; lv <= UPG_MAX; lv++) GSKINS[vid(id, lv)] = entry(id, lv);

  // ---------- 지오메트리 조립 ----------
  const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  //  Geo: 스킨 재질용(kd) · Lit: 빛 셰이더용(lp = [무리, 순서 0~1, 위상]) · 둘 다 정점 단위로 합쳐 메시 하나
  function Geo(lit) {
    const L = [];
    const B = {
      // kd 0·2 몸체 무늬 · 1 손잡이 자리(외장 단색) · 3 강철(실버/건메탈) · 5 색 그대로(dark = 색) · 7 스킨 에너지 색 발광
      add(geo, k, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, extra = null) {
        _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
        const keep = geo.userData && geo.userData.keepN; let g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose(); g.applyMatrix4(_m);
        if ((lit && !keep) || (extra && extra.flat)) g.computeVertexNormals();   // keepN: 이미 매끈한 법선 (05_models_gup_*.js 물 · 꽃잎)
        L.push({ g, k, extra }); return B;
      },
      empty: () => !L.length,
      done() {
        if (!L.length) return null;
        let n = 0; for (const e of L) n += e.g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kd = lit ? null : new Float32Array(n), lp = lit ? new Float32Array(n * 3) : null;
        const gd = !lit && L.some((e) => e.extra && e.extra.gd) ? new Uint8Array(n * 3) : null;   // 표면 질감 [무늬, 닳음] (05_models_gun0.js GK.GD)
        let o = 0;
        for (const e of L) {
          const c = e.g.attributes.position.count; pos.set(e.g.attributes.position.array, o * 3); nor.set(e.g.attributes.normal.array, o * 3);
          if (lit && e.g.attributes.lp) lp.set(e.g.attributes.lp.array, o * 3);
          else if (lit) { const a = e.k, sd = e.g.attributes.sd; for (let i = o; i < o + c; i++) { lp[i * 3] = a[0]; lp[i * 3 + 1] = a[1]; lp[i * 3 + 2] = sd ? sd.array[i - o] : a[2] !== undefined ? a[2] : Math.random(); } }
          else { const dk = e.extra && e.extra.c !== undefined ? new THREE.Color(e.extra.c) : null, v = e.extra && e.extra.dark ? 0.07 : 1; for (let i = o; i < o + c; i++) { if (dk) { col[i * 3] = dk.r; col[i * 3 + 1] = dk.g; col[i * 3 + 2] = dk.b; } else col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v; } kd.fill(e.k, o, o + c); if (gd && e.extra && e.extra.gd) for (let i = o; i < o + c; i++) { gd[i * 3] = e.extra.gd[0]; gd[i * 3 + 1] = Math.round((e.extra.gd[1] || 0) * 255); gd[i * 3 + 2] = e.extra.gd[2] ? Math.round(127.5 + e.extra.gd[2] * 255) : 0; } }
          o += c; e.g.dispose();
        }
        const out = new THREE.BufferGeometry();
        out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        if (lit) out.setAttribute('lp', new THREE.BufferAttribute(lp, 3)); else { out.setAttribute('color', new THREE.BufferAttribute(col, 3)); out.setAttribute('kd', new THREE.BufferAttribute(kd, 1)); if (gd) out.setAttribute('gd', new THREE.BufferAttribute(gd, 3, true)); }
        out.computeBoundingSphere(); out.computeBoundingBox(); return out;
      },
    };
    return B;
  }
  const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const CY = (rt, rb, h, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s);
  const CYX = (r, h, s = 16) => new THREE.CylinderGeometry(r, r, h, s).rotateZ(Math.PI / 2);   // 축이 x (옆면에 붙는 원판)
  const CYZ = (r, h, s = 16, r2 = r) => new THREE.CylinderGeometry(r, r2, h, s).rotateX(Math.PI / 2);   // 축이 z (총열 방향)
  const TOX = (R, r, rs = 6, ts = 24, arc = TAU) => new THREE.TorusGeometry(R, r, rs, ts, arc).rotateY(Math.PI / 2);   // 옆면에서 보이는 고리
  const TOZ = (R, r, rs = 6, ts = 24, arc = TAU) => new THREE.TorusGeometry(R, r, rs, ts, arc);   // 총열을 감는 고리
  const OC = (r) => new THREE.OctahedronGeometry(r, 0);
  const IC = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
  const CO = (r, h, s = 6) => new THREE.ConeGeometry(r, h, s);
  // 옆판: (z, y) 다각형을 두께 t 로 밀어 x 방향 판으로 (가운데 x = 0) · bev: 모서리 깎기
  function PL(pts, t, bev = 0) {
    const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
    const g = new THREE.ExtrudeGeometry(s, bev ? { depth: Math.max(0.0002, t - bev * 2), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 1, curveSegments: 4 } : { depth: t, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, bev ? -(t - bev * 2) / 2 : -t / 2); g.rotateY(-Math.PI / 2); return g;
  }
  // 육각 기둥(축 z) · 크리스털 결정(축 y, 위아래 뾰족)
  const HEXZ = (r, h) => new THREE.CylinderGeometry(r, r, h, 6).rotateX(Math.PI / 2);
  function SHARD(r, h, tip = 0.35, sides = 6) {
    const g = new THREE.CylinderGeometry(r, r, h * (1 - tip * 2), sides, 1, true), top = new THREE.ConeGeometry(r, h * tip, sides), bot = new THREE.ConeGeometry(r, h * tip, sides);
    top.translate(0, h * (0.5 - tip / 2), 0); bot.rotateX(Math.PI); bot.translate(0, -h * (0.5 - tip / 2), 0);
    const parts = [g, top, bot].map((x) => x.toNonIndexed()), n = parts.reduce((a, x) => a + x.attributes.position.count, 0), pos = new Float32Array(n * 3);
    let o = 0; for (const p of parts) { pos.set(p.attributes.position.array, o); o += p.attributes.position.array.length; p.dispose(); } g.dispose(); top.dispose(); bot.dispose();
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.computeVertexNormals(); return out;
  }
  // 두 점을 잇는 막대(빛 도관·은 테)
  function rod(B, k, a, b, r, s = 6) { const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); const g = new THREE.CylinderGeometry(r, r, L, s); g.translate(0, L / 2, 0); g.applyMatrix4(_m.makeRotationFromQuaternion(_q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))); B.add(g, k, a[0], a[1], a[2]); }

  // ---------- 총별 외장 ----------
  //  build(lv, ext) → { body: Geo(스킨 재질) · mag: Geo(탄창에 붙음, 스킨 재질) · lit / magLit: Lit(빛) · crys / magCrys: 크리스털 · spin: 돌아가는 부품[] · halo: 코어 빛 자리 }
  //  lp 무리: 0 코어 · 1 띠/라인 · 2 표시등 · 3 도관/회로 · 4 탄창 셀 · 5 크리스털 속 광원 · 6 이음매(두 번째 색)
  //  spin: { geo, k(kd) 또는 lit(lp), pos, axis 'x'|'z', speed, orbit } — 대기 중 돌아가고, 살펴보기·과부하 때 빨라짐
  const BUILD = {
    // ======================= M416 ION SOVEREIGN =======================
    //  총몸(데모 새 M416): 윗몸 x±0.0131 y0.02~0.0475 z-0.08~0.15 · 아랫몸 x±0.0117 · 탄창 우물 x±0.0165 · 총열덮개 몸 x±0.0265 · 옆 레일 덮개 x±0.0386 y-0.011~0.058 z0.153~0.442 · 개머리 x±0.02 z-0.36~-0.2
    //  왼쪽(+x) = 1인칭에서 보이는 쪽 → 코어는 왼쪽 윗몸 z-0.03 (오른쪽에는 노리쇠 보조 손잡이·배출구)
    m416(lv) {
      const B = Geo(), M = Geo(), L = Geo(true), ML = Geo(true), spin = [], flaps = [], X = 0.0131, cz = -0.032, cy = 0.034;   // 데모(총 사실화): 새 M416 윗몸 옆면 x 0.0131 (예전 0.025) · 옆면 가운데 높이 0.034
      // 코어 받침 · 렌즈 (LEVEL 0: 잠든 코어)
      if (lv < 3) { B.add(CYX(0.0145, 0.0035, 20), 3, X + 0.0012, cy, cz); B.add(CYX(0.0115, 0.0016, 20), 0, X + 0.0028, cy, cz); }
      else { B.add(CYX(0.021, 0.004, 6), 1, X + 0.0016, cy - 0.002, cz, 0, 0, 0); B.add(TOX(0.0175, 0.0016, 6, 6), 3, X + 0.0038, cy - 0.002, cz); B.add(CYX(0.0135, 0.0022, 24), 3, X + 0.0036, cy - 0.002, cz); }
      const ccy = lv < 3 ? cy : cy - 0.002, cx = lv < 3 ? X + 0.0036 : X + 0.0049;
      L.add(CYX(0.0072, 0.0016, 20), [0, 0.5], cx + 0.0004, ccy, cz);                        // 렌즈(코어 심)
      for (let i = 0; i < 6; i++) { const a0 = i / 6 * TAU + 0.08; L.add(TOX(0.0098, 0.0013, 4, 6, TAU / 6 - 0.16).rotateX(a0), [0, i / 6], cx, ccy, cz); }   // 코어 고리 6마디 (순차 점등)
      // 오른쪽: 작은 보조 렌즈 (3인칭 대칭)
      B.add(CYX(0.008, 0.003, 14), 3, -X - 0.0012, 0.036, -0.07); L.add(CYX(0.0045, 0.0014, 14), [0, 0.2], -X - 0.003, 0.036, -0.07);   // 전진기(z -0.05 앞) 뒤
      if (lv >= 1) {
        // 분리형 티타늄 패널: 총열덮개 양옆 3장 (틈 사이로 검은 속) · 윗선 은 테 · LEVEL 3 부터 아래로 내려온 각진 블레이드 판
        const P = lv >= 3 ? [[0.168, 0.258], [0.264, 0.354], [0.36, 0.452]] : [[0.176, 0.256], [0.262, 0.342], [0.348, 0.43]];
        for (const s of [1, -1]) P.forEach(([z0, z1], i) => {
          const pts = lv >= 3 ? [[z0, 0.058], [z1 - 0.01, 0.058], [z1, 0.046], [z1 - 0.004, 0.006], [z1 - 0.022, -0.004], [z0 + 0.006, -0.004], [z0, 0.01]] : [[z0, 0.056], [z1 - 0.008, 0.056], [z1, 0.048], [z1, 0.014], [z0 + 0.008, 0.014], [z0, 0.022]];
          // 과부하부터 패널마다 따로 (살펴보기 때 바깥으로 분리되며 속의 빛이 드러남)
          const PB = lv >= 4 ? Geo() : B, PLt = lv >= 4 ? Geo(true) : L;
          PB.add(PL(pts, 0.0028, 0.0006), 1, s * 0.0399, 0, 0);   // 총열덮개 옆 레일 덮개 바깥(0.0386)
          PB.add(BX(0.0012, 0.0014, z1 - z0 - 0.012), 3, s * 0.0415, lv >= 3 ? 0.0575 : 0.0555, (z0 + z1) / 2 - 0.002);
          if (lv >= 3) PB.add(PL([[z0 + 0.012, 0.04], [z1 - 0.014, 0.04], [z1 - 0.018, 0.022], [z0 + 0.016, 0.022]], 0.0014), 0, s * 0.0419, 0, 0);   // 판 속 검은 창
          if (lv >= 2) PLt.add(BX(0.0014, 0.0022, lv >= 3 ? 0.03 : 0.022), [2, 0.45 + i * 0.18], s * 0.0419, lv >= 3 ? 0.0 : 0.0185, (z0 + z1) / 2 + 0.008);   // 시안 표시등
          if (lv >= 4) { flaps.push({ body: PB.done(), lit: PLt.done(), pos: [0, 0, 0], mode: 'slide', dir: [s, 0, 0], amt: 0.0045, ord: i / 3 }); L.add(BX(0.0008, 0.026, z1 - z0 - 0.024), [3, 0.4 + i * 0.2], s * 0.0389, 0.03, (z0 + z1) / 2); }   // 패널 뒤 에너지 판
        });
        // 개머리 기하 장식: 삼각 판 + 은 갈매기 줄 (LEVEL 3 부터 은 골격)
        for (const s of [1, -1]) {
          B.add(PL([[-0.335, 0.04], [-0.24, 0.04], [-0.29, -0.01]], 0.0022, 0.0005), 1, s * 0.0212, 0, 0);
          B.add(PL([[-0.33, -0.02], [-0.25, 0.0], [-0.31, -0.065]], 0.0022, 0.0005), 1, s * 0.0212, 0, 0);
          rod(B, 3, [s * 0.0226, 0.036, -0.33], [s * 0.0226, -0.006, -0.288], 0.0011); rod(B, 3, [s * 0.0226, -0.006, -0.288], [s * 0.0226, 0.036, -0.246], 0.0011);
          if (lv >= 3) { rod(B, 3, [s * 0.0222, 0.05, -0.345], [s * 0.0222, 0.05, -0.2], 0.0014); rod(B, 3, [s * 0.0222, -0.075, -0.345], [s * 0.0222, -0.015, -0.21], 0.0014); rod(B, 3, [s * 0.0222, 0.05, -0.2], [s * 0.0222, -0.015, -0.21], 0.0012); }
          if (lv >= 2) L.add(BX(0.0012, 0.0016, 0.05), [1, 0.08], s * 0.0236, 0.045, -0.29);
        }
        // 탄창 외장: 양옆 금속판(앞뒤 테 안쪽) · LEVEL 3 = 창 난 장갑 + 셀 3칸
        for (const s of [1, -1]) {
          const T = (t, f) => { const off = 0.035 * t * t; return f > 0 ? 0.031 + off + 0.004 * t - 0.005 : -0.031 + off + 0.005; };
          const pts = []; for (let i = 0; i <= 6; i++) { const t = 0.14 + i / 6 * 0.7; pts.push([T(t, 1), -0.18 * t]); } for (let i = 6; i >= 0; i--) { const t = 0.14 + i / 6 * 0.7; pts.push([T(t, -1), -0.18 * t]); }
          M.add(PL(pts, 0.0016, 0.0004), lv >= 3 ? 1 : 3, s * 0.0128, 0, 0);
          if (lv >= 3) { for (let c = 0; c < 3; c++) { const t = 0.32 + c * 0.17, zc = 0.035 * t * t + 0.002; M.add(BX(0.0012, 0.018, 0.034), 0, s * 0.0138, -0.18 * t, zc, 0.1 + c * 0.03); ML.add(BX(0.001, 0.012, 0.026), [4, c / 3], s * 0.0146, -0.18 * t, zc, 0.1 + c * 0.03); } }
          else M.add(BX(0.001, 0.004, 0.05), 3, s * 0.0138, -0.03, 0.012);
        }
      }
      if (lv >= 3) {
        // 육각 총구 덮개(총열 z 0.49~0.56) · 윗몸 옆 은 능선
        B.add(HEXZ(0.0158, 0.07).rotateZ(Math.PI / 6), 1, 0, 0.032, 0.528); B.add(TOZ(0.0162, 0.0016, 4, 6), 3, 0, 0.032, 0.494); B.add(TOZ(0.0162, 0.0016, 4, 6), 3, 0, 0.032, 0.562);
        L.add(TOZ(0.0165, 0.0011, 4, 24), [2, 0.95], 0, 0.032, 0.528);
        for (const s of [1, -1]) B.add(BX(0.0014, 0.0016, 0.18), 3, s * 0.0138, 0.0478, 0.03);   // 윗몸 옆 윗모서리
      }
      if (lv >= 4) {
        // 에너지 도관: 코어 → 총열덮개 (왼쪽 윗몸 아래선) · 총열을 도는 이온 고리 · 코어 회전자
        for (const [y, o] of [[0.031, 0], [0.024, 0.04]]) { rod(L, [3, 0.25], [X + 0.0012, y, cz + 0.016], [X + 0.0012, y, 0.15], 0.0011, 5); }
        for (let i = 0; i < 6; i++) L.add(BX(0.0016, 0.0016, 0.004), [3, 0.25 + i / 6 * 0.5], X + 0.0016, 0.0275, 0.0 + i * 0.026);
        const ring = Geo(true); ring.add(TOZ(0.024, 0.0011, 4, 40), [3, 0.9]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; ring.add(OC(0.0026), [0, 0.9], Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0); }
        spin.push({ lit: ring.done(), pos: [0, 0.032, 0.505], axis: 'z', speed: 1.6 });
        const rot = Geo(true); for (let i = 0; i < 3; i++) rot.add(BX(0.0008, 0.0022, 0.0105), [0, 0.6], 0, 0, 0, i / 3 * Math.PI, 0, 0); rot.add(CYX(0.0026, 0.001, 12), [0, 1]);
        spin.push({ lit: rot.done(), pos: [cx + 0.0016, ccy, cz], axis: 'x', speed: 4.5 });
      }
      if (lv >= 5) {
        // 코어를 도는 티타늄 날 6장(공전) · 개머리 날개 · 총 전체 광선(총열덮개 아래선 · 개머리 윗선) · 총열 위 날개 셋
        const halo = Geo(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; halo.add(PL([[-0.004, 0], [0.004, 0], [0.0015, 0.011], [-0.0015, 0.011]], 0.0016, 0.0003), 1, 0, Math.cos(a) * 0.026, Math.sin(a) * 0.026, a - Math.PI / 2, 0, 0); }
        spin.push({ body: halo.done(), pos: [X + 0.008, ccy, cz], axis: 'x', speed: 0.9 });
        const hl = Geo(true); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; hl.add(OC(0.0018), [0, 1], 0, Math.cos(a) * 0.029, Math.sin(a) * 0.029); } hl.add(TOX(0.0215, 0.0007, 3, 48), [0, 0.8]);
        spin.push({ lit: hl.done(), pos: [X + 0.008, ccy, cz], axis: 'x', speed: -0.6 });
        for (const s of [1, -1]) {
          B.add(PL([[-0.3, 0.052], [-0.2, 0.052], [-0.17, 0.066], [-0.25, 0.07], [-0.33, 0.062]], 0.0026, 0.0006), 1, s * 0.012, 0, 0);
          L.add(BX(0.0012, 0.0012, 0.12), [1, 0.04], s * 0.0136, 0.064, -0.26, -0.08);
          L.add(BX(0.0014, 0.0012, 0.28), [1, 0.7], s * 0.0419, 0.0035, 0.31);
        }
        for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.9; B.add(PL([[0, 0], [0.032, 0], [0.024, 0.007], [0.004, 0.007]], 0.0016, 0.0003).rotateZ(a + Math.PI / 2), 1, Math.cos(a) * 0.0165, 0.032 + Math.sin(a) * 0.0165, 0.496); }
      }
      if (lv >= 6) {
        // 초월: 특이점 코어 — 옆면 바깥에 떠 있는 이온 구체 + 서로 다른 축으로 도는 짐벌 고리 두 겹
        const ox = X + 0.019;
        const sph = Geo(true); sph.add(IC(0.0058, 1), [0, 1]); spin.push({ lit: sph.done(), pos: [ox, ccy, cz], axis: 'y', speed: 2.2, bob: 1 });
        const g1 = Geo(); g1.add(TOX(0.0112, 0.001, 4, 36), 3); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; g1.add(BX(0.0022, 0.0022, 0.0022), 3, 0, Math.cos(a) * 0.0112, Math.sin(a) * 0.0112); }
        spin.push({ body: g1.done(), pos: [ox, ccy, cz], axis: 'z', speed: 1.3, bob: 1 });
        const g2 = Geo(true); g2.add(TOZ(0.0142, 0.0007, 3, 40), [3, 0.5]); g2.add(OC(0.0017), [0, 1], 0.0142, 0, 0); spin.push({ lit: g2.done(), pos: [ox, ccy, cz], axis: 'x', speed: -0.9, bob: 1 });
        rod(L, [3, 0.1], [X + 0.002, ccy, cz], [ox - 0.004, ccy, cz], 0.0009, 5);   // 코어 → 구체 빛 다리
        // 패널 사이 에너지 칼날 · 총구 덮개 가속 고리 셋 · 개머리 방열 지느러미(빛 모서리)
        for (const s of [1, -1]) for (const z of [0.261, 0.357]) L.add(BX(0.0012, 0.05, 0.0034), [3, z > 0.3 ? 0.75 : 0.6], s * 0.0419, 0.027, z);
        for (let i = 0; i < 3; i++) L.add(TOZ(0.0176, 0.0009, 3, 6).rotateZ(Math.PI / 6), [3, 0.86 + i * 0.05], 0, 0.032, 0.505 + i * 0.022);
        for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const y = 0.03 - i * 0.016; B.add(PL([[-0.33, y], [-0.222, y], [-0.217, y - 0.006], [-0.325, y - 0.006]], 0.006, 0.001), 1, s * 0.0235, 0, 0); L.add(BX(0.001, 0.0012, 0.1), [1, 0.1 + i * 0.08], s * 0.0267, y - 0.003, -0.272); }
      }
      if (lv >= 7) {
        // 피날레: 소버린 왕관 — 코어를 크게 도는 티타늄 날 여덟 + 빛 고리 (정조준하면 접힘)
        const cr = Geo(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; cr.add(PL([[-0.0032, 0], [0.0032, 0], [0.0011, 0.015], [-0.0011, 0.015]], 0.0014, 0.0003), 3, 0, Math.cos(a) * 0.04, Math.sin(a) * 0.04, a - Math.PI / 2, 0, 0); }
        spin.push({ body: cr.done(), pos: [X + 0.013, ccy, cz], axis: 'x', speed: 0.45, ads: 1 });
        const crl = Geo(true); crl.add(TOX(0.0385, 0.0007, 3, 64), [0, 0.9]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.PI / 8; crl.add(OC(0.0017), [0, 1], 0, Math.cos(a) * 0.0385, Math.sin(a) * 0.0385); }
        spin.push({ lit: crl.done(), pos: [X + 0.013, ccy, cz], axis: 'x', speed: -0.3, ads: 1 });
        // 하드라이트 날개: 개머리 옆에서 뒤·바깥으로 퍼지는 빛 테 (양옆) — 날개깃 셋
        for (const s of [1, -1]) {
          const W = [[-0.19, 0.052, 0], [-0.3, 0.07, 0.014], [-0.36, 0.064, 0.022], [-0.33, 0.035, 0.017], [-0.36, 0.005, 0.022], [-0.32, -0.02, 0.016], [-0.35, -0.05, 0.022], [-0.26, -0.03, 0.01]];
          for (let i = 0; i < W.length - 1; i++) rod(L, [1, 0.05 + i * 0.04], [s * (0.021 + W[i][2]), W[i][1], W[i][0]], [s * (0.021 + W[i + 1][2]), W[i + 1][1], W[i + 1][0]], 0.0008, 4);
          for (const k of [1, 3, 5]) rod(L, [1, 0.3 + k * 0.03], [s * 0.0215, 0.02, -0.21], [s * (0.021 + W[k][2]), W[k][1], W[k][0]], 0.0005, 4);
        }
        // 역회전 이온 고리 둘: 총열덮개 앞을 크게 감쌈 (조준하면 접힘) · 총열덮개 윗모서리 플라즈마 레일
        //  데모: 새 총열덮개(옆 레일 0.0386 · 아래 레일 -0.011)를 비켜 반지름 0.05
        for (const [z, sp] of [[0.398, 1.1], [0.44, -1.4]]) { const r = Geo(true); r.add(TOZ(0.05, 0.0009, 3, 48), [3, 0.8]); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; r.add(BX(0.003, 0.003, 0.003), [2, 0.9], Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0); } spin.push({ lit: r.done(), pos: [0, 0.035, z], axis: 'z', speed: sp, ads: 1 }); }
        for (const s of [1, -1]) L.add(BX(0.0011, 0.0011, 0.29), [3, 0.6], s * 0.0292, 0.0512, 0.31);   // 총열덮개 몸 윗모서리(위 레일과 옆 레일 사이)
      }
      return { body: B.done(), mag: M.done(), lit: L.done(), magLit: ML.done(), spin, flaps, halo: { pos: [cx + 0.004, ccy, cz], r: lv >= 7 ? 0.09 : lv >= 5 ? 0.075 : lv >= 3 ? 0.05 : 0.04 } };
    },
    // ======================= AUG PRISM VEIL =======================
    //  몸체 x±0.032 z-0.428~0.15 · 개머리 불룩 x±0.035 y-0.016~0.04 z-0.305~-0.135 · 윗몸 x±0.023 y0.045~0.079 · 총열 r0.0105 z0.14~0.44 y0.03
    //  왼쪽(+x) 장전손잡이 홈 z0.01~0.14 y0.055 · 오른쪽 배출구 z-0.09 · 탄창은 손잡이 뒤(z-0.115)
    aug(lv) {
      const B = Geo(), M = Geo(), L = Geo(true), ML = Geo(true), C = Geo(true), MC = Geo(true), spin = [];
      // 원석: 개머리 옆 육각 은테 + 결정 (LEVEL 0: 흐린 원석)
      const gemZ = -0.238, gemY = 0.012;
      for (const s of [1, -1]) {
        B.add(CYX(0.0118, 0.0026, 6), 3, s * 0.0362, gemY, gemZ);
        if (lv === 0) B.add(CYX(0.0085, 0.003, 6), 5, s * 0.0372, gemY, gemZ, 0, 0, 0, 1, 1, 1, { c: 0x9fb6c2 });
        else { C.add(OC(0.0092).scale(0.35, 1, 1), [5, 0.2 + (s > 0 ? 0 : 0.05)], s * 0.0382, gemY, gemZ); L.add(OC(0.0035).scale(0.4, 1, 1), [5, 0.2], s * 0.0379, gemY, gemZ); }
      }
      if (lv >= 1) {
        // 은 프레임: 몸체 윗선(양옆) · 개머리 아랫선 · 은 삼각 상감 · 총열 프리즘 고리 둘
        for (const s of [1, -1]) {
          rod(B, 3, [s * 0.0326, 0.043, -0.41], [s * 0.0326, 0.046, 0.0], 0.0012); rod(B, 3, [s * 0.0326, 0.046, 0.0], [s * 0.0326, 0.04, 0.12], 0.0012);
          rod(B, 3, [s * 0.0326, -0.04, -0.19], [s * 0.0326, -0.066, -0.27], 0.0012); rod(B, 3, [s * 0.0326, -0.066, -0.27], [s * 0.0326, -0.088, -0.405], 0.0012);
          B.add(PL([[-0.2, 0.034], [-0.16, 0.034], [-0.18, 0.0]], 0.0012), 3, s * 0.0356, 0, 0); B.add(PL([[-0.3, 0.034], [-0.26, 0.034], [-0.28, 0.0]], 0.0012), 3, s * 0.0356, 0, 0);
          B.add(PL([[-0.27, -0.012], [-0.21, -0.012], [-0.24, 0.024]], 0.0012), 3, s * 0.0356, 0, 0);
        }
        for (const z of [0.3, 0.385]) { B.add(TOZ(0.0128, 0.0018, 6, 6), 3, 0, 0.03, z); if (lv >= 1) C.add(TOZ(0.0142, 0.0013, 3, 6).rotateZ(Math.PI / 6), [5, z > 0.35 ? 0.9 : 0.8], 0, 0.03, z + 0.006); }
      }
      if (lv >= 3) {
        // 크리스털 장갑판: 개머리 불룩 양옆의 깎은 크리스털 판(입체) + 은테 · 앞몸 옆 작은 결정 셋 · 총열 아래 프리즘 지느러미 · 크리스털 탄창
        for (const s of [1, -1]) {
          const slab = [[-0.3, 0.036], [-0.2, 0.036], [-0.15, 0.022], [-0.15, -0.006], [-0.19, -0.014], [-0.29, -0.014], [-0.305, 0.006]];
          C.add(PL(slab, 0.006, 0.0022), [5, 0.15], s * 0.0395, 0, 0); for (let i = 0; i < 4; i++) L.add(OC(0.0016), [5, 0.1 + i * 0.05], s * 0.0398, 0.01 + (i % 2) * 0.012, -0.28 + i * 0.03);
          const fr = slab.concat([slab[0]]); for (let i = 0; i < fr.length - 1; i++) rod(B, 3, [s * 0.0372, fr[i][1], fr[i][0]], [s * 0.0372, fr[i + 1][1], fr[i + 1][0]], 0.0011, 4);
          for (let i = 0; i < 3; i++) { C.add(SHARD(0.0042, 0.02 - i * 0.003, 0.3, 6).rotateX(Math.PI / 2 - 0.25), [5, 0.45 + i * 0.07], s * 0.0338, -0.018, -0.02 + i * 0.022); L.add(OC(0.0014), [5, 0.45 + i * 0.07], s * 0.0338, -0.018, -0.02 + i * 0.022); }
        }
        // 총열 아래 프리즘 용골: 길게 깎은 결정 하나 + 양옆 작은 결정 둘 (속에 빛)
        C.add(SHARD(0.0042, 0.13, 0.3, 6).rotateX(Math.PI / 2), [5, 0.8], 0, 0.0125, 0.37, 0, 0, 0, 1, 0.75, 1);
        for (const s of [1, -1]) { C.add(SHARD(0.0026, 0.075, 0.32, 6).rotateX(Math.PI / 2), [5, 0.86], s * 0.0085, 0.0155, 0.355); L.add(OC(0.0013), [5, 0.86], s * 0.0085, 0.0155, 0.355); }
        for (let i = 0; i < 3; i++) L.add(OC(0.0016), [5, 0.75 + i * 0.05], 0, 0.0125, 0.33 + i * 0.04);
        B.add(BX(0.003, 0.0024, 0.13), 3, 0, 0.0185, 0.35);
        // 탄창: 원래 탄창 위에 크리스털 껍데기 + 속 빛나는 탄 줄 (탄창 메시는 05_models_gupgfx.js 가 숨김)
        const T = (t, f) => (f > 0 ? 0.029 + 0.03 * t * t + 0.004 * t : -0.029 + 0.03 * t * t);
        const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([T(t, 1), -0.17 * t]); } for (let i = 8; i >= 0; i--) { const t = i / 8; pts.push([T(t, -1), -0.17 * t]); }
        MC.add(PL(pts, 0.026, 0.004), [5, 0.5]); M.add(PL([[-0.032, -0.168], [0.036, -0.168], [0.036, -0.18], [-0.032, -0.18]].map(([z, y]) => [z + 0.03 * 0.95, y]), 0.03, 0.002), 3, 0, 0, 0);
        for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.11, z = 0.03 * t * t + 0.002; ML.add(BX(0.006, 0.006, 0.03), [4, i / 7], 0, -0.17 * t, z); }
        M.add(PL([[-0.031, 0.0], [0.035, 0.0], [0.035, -0.008], [-0.031, -0.008]], 0.0275, 0.001), 3, 0, 0, 0);
      }
      if (lv >= 4) {
        // 프리즘 조준 장식: 총열 둘레 육각 크리스털 고리(돎) · 앞몸 은 결 빛줄
        const r1 = Geo(true); r1.add(TOZ(0.0205, 0.0012, 3, 6).rotateZ(Math.PI / 6), [5, 0.85]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; r1.add(OC(0.0024).scale(1, 1, 1.8), [5, 0.85 + i * 0.01], Math.cos(a) * 0.0205, Math.sin(a) * 0.0205, 0); }
        spin.push({ crys: r1.done(), pos: [0, 0.03, 0.42], axis: 'z', speed: 0.7 });
        for (const s of [1, -1]) L.add(BX(0.001, 0.0012, 0.2), [1, 0.5], s * 0.0335, 0.0405, -0.08);
      }
      if (lv >= 5) {
        // 크리스털 베일: 총열 둘레를 떠도는 결정 7개(두 겹) · 개머리 크리스털 날개 · 총구 쪽 프리즘 별
        // 총열을 따라 길게 누운 가는 결정 6개가 두 겹으로 천천히 돎 (조준선 아래로 지나가도록 반지름 0.036~0.042)
        const veil = Geo(true); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.26, R = 0.036 + (i % 2) * 0.006; veil.add(SHARD(0.0028, 0.055 - (i % 2) * 0.012, 0.4, 6).rotateX(Math.PI / 2), [5, i / 6], Math.cos(a) * R, Math.sin(a) * R, (i % 2 ? 0.018 : -0.01)); }
        spin.push({ crys: veil.done(), pos: [0, 0.03, 0.26], axis: 'z', speed: 0.35, bob: 1 });
        const vl = Geo(true); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.45, R = 0.036; vl.add(OC(0.0016), [5, i / 7], Math.cos(a) * R, Math.sin(a) * R, 0); }
        spin.push({ lit: vl.done(), pos: [0, 0.03, 0.26], axis: 'z', speed: -0.5 });
        for (const s of [1, -1]) {
          // 개머리 윗선 크리스털 볏 · 개머리판 옆 아래로 뻗은 크리스털 날개 (조준선 아래)
          C.add(PL([[-0.4, 0.045], [-0.3, 0.05], [-0.2, 0.05], [-0.24, 0.068], [-0.34, 0.077], [-0.41, 0.06]], 0.004, 0.0015), [5, 0.05], s * 0.02, 0, 0);
          C.add(PL([[-0.425, -0.02], [-0.33, -0.03], [-0.31, -0.06], [-0.37, -0.085], [-0.445, -0.07]], 0.004, 0.0015), [5, 0.08], s * 0.0345, 0, 0);
          for (let i = 0; i < 3; i++) L.add(OC(0.0018), [5, 0.05 + i * 0.03], s * 0.02, 0.056 + i * 0.004, -0.37 + i * 0.05);
          L.add(OC(0.0018), [5, 0.1], s * 0.0345, -0.06, -0.39);
        }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; C.add(SHARD(0.0026, 0.016, 0.45, 4).rotateZ(a), [5, 0.95], Math.cos(a) * 0.022, 0.03 + Math.sin(a) * 0.022, 0.408); }
      }
      if (lv >= 6) {
        // 초월: 개머리 결정 군집(양옆 다섯씩 바깥으로 솟음) · 총열 아래 크리스털 칼날 · 큰 원으로 도는 바깥 베일 열 개 · 분광 빛줄
        for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const z = -0.29 + i * 0.03, h = 0.018 + ((i * 7) % 3) * 0.006, y = 0.012 + (i % 2) * 0.01; C.add(SHARD(0.0034, h, 0.35, 6).rotateZ(-s * (0.55 + 0.15 * (i % 2))), [5, 0.1 + i * 0.04], s * (0.046 + 0.002 * (i % 2)), y, z); L.add(OC(0.0013), [5, 0.1 + i * 0.04], s * 0.045, y, z); }
        C.add(PL([[0.17, 0.011], [0.44, 0.015], [0.475, 0.007], [0.43, -0.004], [0.2, -0.002]], 0.003, 0.001), [5, 0.75], 0, 0, 0);
        for (let i = 0; i < 5; i++) L.add(OC(0.0014), [5, 0.7 + i * 0.05], 0, 0.006, 0.22 + i * 0.05);
        const ov = Geo(true); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, R = 0.056; ov.add(SHARD(0.0022, 0.022, 0.4, 4).rotateX(Math.PI / 2).rotateZ(a), [5, i / 10], Math.cos(a) * R, Math.sin(a) * R, 0); }
        spin.push({ crys: ov.done(), pos: [0, 0.03, 0.2], axis: 'z', speed: -0.22, ads: 1 });
        for (const s of [1, -1]) { L.add(BX(0.001, 0.0012, 0.3), [5, 0.3], s * 0.0337, 0.0, -0.17); L.add(BX(0.001, 0.0012, 0.18), [5, 0.6], s * 0.0337, -0.02, 0.03); }
      }
      if (lv >= 7) {
        // 피날레: 크리스털 날개 두 쌍(개머리 위·아래에서 뒤·바깥으로 펼침) · 총구 앞 크게 도는 프리즘 별
        for (const s of [1, -1]) {
          C.add(PL([[0, 0], [-0.1, 0.046], [-0.15, 0.054], [-0.1, 0.022], [-0.05, 0.004]], 0.0034, 0.0012), [5, 0.02], s * 0.04, 0.036, -0.26, 0, -s * 0.38, 0);
          C.add(PL([[0, 0], [-0.08, 0.03], [-0.12, 0.034], [-0.08, 0.012], [-0.04, 0.002]], 0.003, 0.001), [5, 0.04], s * 0.043, 0.03, -0.24, 0, -s * 0.55, 0);
          C.add(PL([[0, 0], [-0.1, -0.03], [-0.14, -0.05], [-0.09, -0.024], [-0.04, -0.006]], 0.0032, 0.0011), [5, 0.07], s * 0.04, -0.03, -0.27, 0, -s * 0.4, 0);
          for (let i = 0; i < 3; i++) L.add(OC(0.0016), [5, 0.03 + i * 0.02], s * (0.04 + 0.012 * (i + 1)), 0.036 + 0.012 * (i + 1), -0.26 - 0.03 * (i + 1));
        }
        const st = Geo(true); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; st.add(SHARD(0.0032, 0.032, 0.45, 4).rotateZ(a - Math.PI / 2), [5, 0.95 + (i % 2) * 0.03], Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0); } st.add(OC(0.006), [5, 1]);
        spin.push({ crys: st.done(), pos: [0, 0.03, 0.43], axis: 'z', speed: 0.6, ads: 1 });
      }
      return { body: B.done(), mag: M.done(), lit: L.done(), magLit: ML.done(), crys: C.done(), magCrys: MC.done(), spin, hideMag: lv >= 3, halo: { pos: [0.039, gemY, gemZ], r: lv >= 7 ? 0.085 : lv >= 5 ? 0.07 : 0.035 } };
    },
    // ======================= VK9 NIGHTFALL PROTOCOL =======================
    //  몸체 x±0.026 y-0.0175~0.0675 z-0.11~0.19 · 손잡이 z-0.09~-0.03 · 탄창 우물 x±0.018 y-0.043~-0.013 z0.065~0.115 · 덮개 r0.017 z0.19~0.26 · 총열 r0.0075 ~0.296
    //  개머리 막대 둘(y0.042 · -0.012, z-0.31~-0.11) · 개머리판 z-0.315 · 왼쪽(+x) 장전손잡이 z0.17 · 오른쪽 배출구 z0.085 → 비대칭: 왼쪽 큰 장갑판, 오른쪽 기계식 살
    vk9(lv) {
      const B = Geo(), M = Geo(), L = Geo(true), ML = Geo(true), spin = [], flaps = [], X = 0.0265, cz = 0.0, cy = 0.026;
      // 왼쪽 붉은 코어 (LEVEL 0: 육각 받침 + 어두운 렌즈)
      B.add(CYX(0.0135, 0.0032, 6).rotateX(Math.PI / 6), 3, X + 0.0014, cy, cz);
      L.add(CYX(0.0075, 0.0016, 6).rotateX(Math.PI / 6), [0, 0.5], X + 0.0034, cy, cz);
      if (lv >= 2) for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2; L.add(BX(0.0012, 0.0016, 0.006).rotateX(a), [0, i / 3], X + 0.0036, cy + Math.cos(a) * 0.0105, cz + Math.sin(a) * 0.0105); }
      if (lv >= 1) {
        // 왼쪽 각진 장갑판(칼날 같은 앞 끝 · 코어 자리 구멍 대신 테) · 오른쪽 살 패널 다섯 · 붉은 선 자리
        const plate = [[-0.085, 0.06], [0.11, 0.06], [0.16, 0.042], [0.13, 0.034], [0.135, 0.0], [0.07, -0.012], [-0.04, -0.012], [-0.07, 0.012], [-0.09, 0.044]];
        B.add(PL(plate, 0.0026, 0.0006), 1, X + 0.0014, 0, 0);
        B.add(CYX(0.0158, 0.0034, 6).rotateX(Math.PI / 6), 3, X + 0.0028, cy, cz);
        L.add(CYX(0.0075, 0.0016, 6).rotateX(Math.PI / 6), [0, 0.5], X + 0.0048, cy, cz);
        rod(L, [1, 0.3], [X + 0.0032, 0.0565, -0.07], [X + 0.0032, 0.0565, 0.1], 0.0009, 4); rod(L, [1, 0.62], [X + 0.0032, 0.0565, 0.1], [X + 0.0032, 0.04, 0.15], 0.0009, 4);
        rod(L, [1, 0.5], [X + 0.0032, -0.008, -0.03], [X + 0.0032, -0.008, 0.065], 0.0009, 4);
        for (let i = 0; i < 5; i++) {
          // 과부하부터 살 하나하나가 따로 (살펴보기 때 차례로 비틀려 열림)
          if (lv >= 4) { const sg = Geo(); sg.add(BX(0.0024, 0.034, 0.0072), 3, 0, 0, 0, 0.22, 0, 0); flaps.push({ body: sg.done(), pos: [-X - 0.0012, 0.022, -0.075 + i * 0.016], mode: 'rot', axis: 'y', amt: -1.05, ord: i / 5 }); }
          else B.add(BX(0.0024, 0.034, 0.0072), 3, -X - 0.0012, 0.022, -0.075 + i * 0.016, 0.22, 0, 0);
          if (lv >= 2) L.add(BX(0.0012, 0.026, 0.0016), [6, i / 5], -X - 0.0026, 0.022, -0.068 + i * 0.016, 0.22, 0, 0);
        }
        if (lv >= 4) L.add(BX(0.0008, 0.03, 0.074), [6, 0.5], -X - 0.0002, 0.022, -0.043);   // 살 뒤의 붉은 판 (열리면 드러남)
        B.add(PL([[0.03, 0.062], [0.17, 0.062], [0.18, 0.05], [0.12, 0.048], [0.03, 0.05]], 0.0022, 0.0005), 1, -X - 0.0011, 0, 0);
        // 탄창: 리벳 박힌 금속판 + 홈
        for (const s of [1, -1]) {
          M.add(PL([[-0.009, -0.012], [0.012, -0.012], [0.021, -0.16], [-0.002, -0.16]], 0.0016, 0.0004), 3, s * 0.0118, 0, 0);
          for (let i = 0; i < 4; i++) M.add(CYX(0.0013, 0.0012, 6), 3, s * 0.0128, -0.03 - i * 0.035, 0.002 + i * 0.002);
          if (lv >= 3) { M.add(BX(0.0012, 0.05, 0.012), 0, s * 0.0128, -0.08, 0.008); ML.add(BX(0.001, 0.042, 0.004), [4, 0.5], s * 0.0136, -0.08, 0.008); }
        }
      }
      if (lv >= 3) {
        // 비대칭 블레이드 칼집(덮개 z0.19~0.27): 왼쪽 위로 솟은 날 + 아래 날 · 장갑 개머리(윗막대 덮개 + 아래 날) · 개머리판 붉은 띠 · 삼중 코어 가시
        B.add(CYZ(0.0205, 0.075, 6).rotateZ(Math.PI / 6), 1, 0, 0.032, 0.23);
        B.add(PL([[0.19, 0.05], [0.27, 0.05], [0.31, 0.066], [0.24, 0.07], [0.2, 0.062]], 0.003, 0.0007), 1, 0.012, 0, 0);
        B.add(PL([[0.2, 0.014], [0.27, 0.014], [0.32, -0.006], [0.25, -0.004]], 0.003, 0.0007), 1, -0.008, 0, 0);
        L.add(BX(0.0012, 0.0012, 0.07), [1, 0.85], 0.0142, 0.06, 0.25, -0.12); L.add(TOZ(0.0212, 0.001, 3, 6).rotateZ(Math.PI / 6), [1, 0.9], 0, 0.032, 0.2);
        B.add(BX(0.018, 0.018, 0.17), 1, 0, 0.042, -0.21); B.add(PL([[-0.3, 0.051], [-0.12, 0.051], [-0.12, 0.034], [-0.3, 0.034]], 0.02, 0.002), 0, 0, 0, 0);
        B.add(PL([[-0.29, -0.018], [-0.13, -0.018], [-0.16, -0.035], [-0.27, -0.03]], 0.004, 0.001), 1, 0, 0, 0);
        for (const s of [1, -1]) L.add(BX(0.0011, 0.0012, 0.15), [1, 0.1], s * 0.0092, 0.042, -0.21);
        L.add(BX(0.035, 0.004, 0.0012), [1, 0.02], 0, 0.04, -0.3245);
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2; B.add(CO(0.0028, 0.012, 4).rotateZ(-Math.PI / 2).rotateX(a), 3, X + 0.004, cy + Math.cos(a) * 0.019, cz + Math.sin(a) * 0.019); }
      }
      if (lv >= 4) {
        // 붉은 흐름 줄: 코어 → 칼집 · 개머리로 · 이음매 보랏빛
        rod(L, [3, 0.4], [X + 0.0034, cy - 0.015, 0.01], [X + 0.0034, 0.008, 0.13], 0.001, 4); rod(L, [3, 0.2], [X + 0.0034, cy + 0.012, -0.012], [X + 0.0034, 0.05, -0.08], 0.001, 4);
        for (let i = 0; i < 4; i++) L.add(BX(0.0012, 0.0012, 0.006), [6, i / 4], X + 0.0034, 0.004, -0.06 + i * 0.022);
      }
      if (lv >= 5) {
        // 자이로 코어: 세 겹 고리가 서로 다른 축으로 돎 · 왼쪽 검은 날개 칼날 · 총구 세 갈래 칼날 왕관
        for (const [R, sp, tilt] of [[0.017, 1.2, 0], [0.0215, -0.8, 1.0], [0.026, 0.55, -0.7]]) {
          const g = Geo(true); g.add(TOX(R, 0.0009, 3, 40), [0, 0.7]); g.add(OC(0.0019), [0, 1], 0, R, 0);
          spin.push({ lit: g.done(), pos: [X + 0.008, cy, cz], axis: 'x', speed: sp, tilt });
        }
        B.add(PL([[-0.06, 0.07], [0.02, 0.064], [0.1, 0.075], [0.04, 0.084], [-0.04, 0.085], [-0.1, 0.078]], 0.0024, 0.0006).rotateZ(0.0), 1, X + 0.004, -0.012, 0, 0, 0, -0.35);
        L.add(BX(0.001, 0.0012, 0.14), [1, 0.45], X + 0.006, 0.054, 0.0, 0, 0, -0.35);
        for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i / 3 * TAU; B.add(PL([[0, 0], [0.026, 0.0], [0.02, 0.006], [0.0, 0.005]], 0.0016, 0.0004).rotateZ(a - Math.PI / 2), 1, Math.cos(a) * 0.0185, 0.032 + Math.sin(a) * 0.0185, 0.262); }
      }
      if (lv >= 6) {
        // 초월: 이클립스 코어 — 자이로 고리 속 검은 구체 + 크림슨 코로나(가시 열둘이 돎) + 보라 바깥 고리
        const ox = X + 0.012;
        B.add(IC(0.0085, 1), 5, ox, cy, cz, 0, 0, 0, 1, 1, 1, { c: 0x050307 });
        const co = Geo(true); co.add(TOX(0.0102, 0.0011, 3, 40), [0, 1]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; co.add(CO(0.0011, 0.0065, 3).rotateX(a), [0, i / 12], 0, Math.cos(a) * 0.0128, Math.sin(a) * 0.0128); }
        spin.push({ lit: co.done(), pos: [ox, cy, cz], axis: 'x', speed: 0.7 });
        const vo = Geo(true); vo.add(TOX(0.0138, 0.0006, 3, 48), [6, 0.5]); spin.push({ lit: vo.done(), pos: [ox, cy, cz], axis: 'x', speed: -0.4 });
        // 길어진 칼집 날(위로 솟은 송곳니) · 개머리 아래 칼날 지느러미 셋(붉은 모서리)
        B.add(PL([[0.26, 0.064], [0.35, 0.082], [0.3, 0.074], [0.25, 0.07]], 0.0024, 0.0006), 1, 0.012, 0, 0); L.add(BX(0.001, 0.001, 0.08), [1, 0.95], 0.0142, 0.0745, 0.3, -0.2, 0, 0);
        for (let i = 0; i < 3; i++) { const z = -0.27 + i * 0.05; B.add(PL([[z, -0.014], [z + 0.036, -0.014], [z + 0.01, -0.042]], 0.003, 0.0006), 1, 0, 0, 0); for (const s of [1, -1]) rod(L, [1, 0.12 + i * 0.1], [s * 0.0017, -0.014, z + 0.036], [s * 0.0017, -0.042, z + 0.01], 0.0006, 4); }
      }
      if (lv >= 7) {
        // 피날레: 그림자 날개 — 개머리 윗막대에서 뒤·바깥으로 뻗은 검은 칼날 깃 셋(양옆, 붉은 윗날) · 코어를 크게 도는 보라 룬 고리 · 총열 아래 크림슨 칼날
        for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
          const len = 0.1 - i * 0.02, o = [s * 0.012, 0.05 - i * 0.012, -0.14 - i * 0.045], ry = -s * (0.5 + i * 0.12), pts = [[0, 0], [-len, 0.022 + i * 0.006], [-len * 0.82, 0.008], [-len * 0.3, -0.005]];
          B.add(PL(pts, 0.0022, 0.0005), 5, o[0], o[1], o[2], 0, ry, 0, 1, 1, 1, { c: 0x0b0a10 });
          const P = (p) => [o[0] + p[0] * Math.sin(ry), o[1] + p[1], o[2] + p[0] * Math.cos(ry)];
          rod(L, [1, 0.05 + i * 0.08], P([0, 0.001]), P([-len, 0.023 + i * 0.006]), 0.0006, 4);
        }
        const rn = Geo(true); rn.add(TOX(0.034, 0.0006, 3, 64), [6, 0.5]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; rn.add(BX(0.0012, 0.0018, 0.0062).rotateX(a), [6, i / 12], 0, Math.cos(a) * 0.038, Math.sin(a) * 0.038); }
        spin.push({ lit: rn.done(), pos: [X + 0.01, cy, cz], axis: 'x', speed: 0.25, ads: 1 });
        B.add(PL([[0.15, 0.008], [0.29, 0.01], [0.318, 0.001], [0.27, -0.005], [0.16, -0.001]], 0.0026, 0.0006), 1, 0, 0, 0);
        for (const s of [1, -1]) rod(L, [1, 0.9], [s * 0.0015, -0.005, 0.27], [s * 0.0015, -0.001, 0.16], 0.0007, 4);
      }
      return { body: B.done(), mag: M.done(), lit: L.done(), magLit: ML.done(), spin, flaps, halo: { pos: [X + (lv >= 6 ? 0.012 : 0.006), cy, cz], r: lv >= 7 ? 0.085 : lv >= 5 ? 0.07 : lv >= 3 ? 0.045 : 0.035 } };
    },
  };
  // ---------- 부속품·조준경 외장 (v28.8) ----------
  //  승천(UPG_ATT = LEVEL 3)부터 부속품도 그 총의 스킨 재질(05_models_gskin.js apply)에 + 총마다 다른 외장 · 완성(UPG_ATT_LIT = LEVEL 5)부터 외장의 홈에 빛
  //  자리는 부속품 자기 공간 — 조준경: 레일 윗면이 원점 · 보정기: 총구가 원점(+z 앞, 몸통 r 0.0145 · 윗면에 구멍) · 수직 손잡이: 레일 아랫면이 원점(−y 아래, 손은 y −0.025~−0.075)
  //    대용량 탄창: 탄창 바닥 면 가운데(+y 탄창 안 · sub = [폭, 깊이]) — 05_models_gupgfx.js magFloor 가 실제 탄창(외장 포함)에서 잼
  //  조준경 표: arc = 관 둘레 판 { yc 관 중심 높이, r 관 반지름, zs 구간들(손잡이·링을 피함), a [아래 각, 위 각] (+x 쪽, −x 는 거울) } · pl = 상자형 옆판 [x 바깥 면, y0, y1, z0, z1]
  //    ring = 대물렌즈 둘레 [z, R, yc]. 조준선(관 안·위)은 비워 둠 — 위에는 아무것도 붙이지 않음
  const ASC = {   // v37.93 조준경 리모델링에 맞춘 자리 (8배율 추가)
    reddot: { arc: { yc: 0.04, r: 0.0168, zs: [[-0.02, 0.016]], a: [-1.0, -0.75] }, ring: [0.028, 0.0179, 0.04] },
    holo: { pl: [[0.0198, 0.026, 0.05, -0.028, 0.028], [0.0158, 0.009, 0.021, -0.045, 0.03]] },
    x2: { arc: { yc: 0.042, r: 0.0152, zs: [[-0.016, 0.0105]], a: [-0.95, -0.62] }, ring: [0.062, 0.0201, 0.042] },
    x3: { pl: [[0.0182, 0.062, 0.068, -0.036, 0.028], [0.0182, 0.025, 0.031, -0.036, 0.028]], ring: [0.066, 0.0224, 0.046] },
    x4: { pl: [[0.0182, 0.028, 0.038, -0.048, 0.044]], ring: [0.082, 0.0262, 0.048] },
    x6: { arc: { yc: 0.052, r: 0.0152, zs: [[-0.051, -0.0215], [0.0255, 0.051]], a: [-1.2, -0.35] }, ring: [0.155, 0.0262, 0.052] },
    x8: { arc: { yc: 0.056, r: 0.017, zs: [[-0.055, -0.0225], [0.061, 0.092]], a: [-1.2, -0.35] }, ring: [0.201, 0.0289, 0.056] },
  };
  // 관 둘레 판: 반지름 R0~R1 · 각 a0~a1 (x 축에서 반시계) · 길이 len (z 가운데 0)
  function ARCG(R0, R1, a0, a1, len, seg = 8) {
    const s = new THREE.Shape(), P = (R, i) => { const a = a0 + (a1 - a0) * i / seg; return [Math.cos(a) * R, Math.sin(a) * R]; };
    for (let i = 0; i <= seg; i++) { const [x, y] = P(R1, i); i ? s.lineTo(x, y) : s.moveTo(x, y); }
    for (let i = seg; i >= 0; i--) { const [x, y] = P(R0, i); s.lineTo(x, y); }
    const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -len / 2); return g;
  }
  const _Y = new THREE.Vector3(0, 1, 0);
  const aim = (geo, d) => geo.applyMatrix4(_m.makeRotationFromQuaternion(_q.setFromUnitVectors(_Y, _p.set(d[0], d[1], d[2]).normalize())));   // 축 y 인 모양을 d 방향으로
  const chamf = (z0, z1, y0, y1, c) => [[z0, y0 + c], [z0 + c, y0], [z1 - c, y0], [z1, y0 + c], [z1, y1 - c], [z1 - c, y1], [z0 + c, y1], [z0, y1 - c]];
  const TOY = (R, r, rs = 4, ts = 24) => new THREE.TorusGeometry(R, r, rs, ts).rotateX(Math.PI / 2);   // 손잡이를 감는 고리(축 y)
  function attBuild(kind, lit, type, sub) {
    const B = Geo(), L = Geo(true), C = Geo(true), I = kind === 'ion', P = kind === 'prism', N = kind === 'night';
    const DK = { c: I ? 0x05080b : P ? 0x1c2433 : 0x16050b };   // 빛이 들어갈 홈 (완성 전에는 어두운 홈만)
    // 빛 줄(완성부터) / 어두운 홈(승천·과부하)
    const seam = (geo, sq, x, y, z, rx = 0, ry = 0, rz = 0, grp = 1) => { if (lit) L.add(geo, [grp, sq], x, y, z, rx, ry, rz); else B.add(geo, 5, x, y, z, rx, ry, rz, 1, 1, 1, DK); };
    const bar = (a, b, r, sq, grp = 1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(d[0], d[1], d[2]), g = new THREE.CylinderGeometry(r, r, n, 4); g.translate(0, n / 2, 0); aim(g, d); seam(g, sq, a[0], a[1], a[2], 0, 0, 0, grp); };
    // NIGHTFALL 옆 칼날(가로 지느러미): (z, 바깥 x) 윤곽 · 바깥 끝 선은 붉은 홈/빛
    // PRISM 결정 줄: 옆면(바깥 방향 ox, oy)에서 앞으로 비스듬히 자라는 결정 2~3개 · 완성부터 속에 빛
    const crow = (x, y, zc, len, ox, oy, sq) => { const n = len > 0.03 ? 3 : 2, d = [ox * 0.62, oy * 0.62 + 0.14, 0.78]; for (let i = 0; i < n; i++) { const z = zc + (i - (n - 1) / 2) * len / n, k = 1 - Math.abs(i - (n - 1) / 2) * 0.25, L0 = Math.min(0.024, len / n * 1.35) * k; C.add(aim(SHARD(0.0037 * k, L0, 0.38, 4), d), [5, sq + i * 0.03], x, y, z); if (lit) L.add(aim(OC(0.001).scale(1, L0 / 0.0032, 1), d), [5, sq + i * 0.03], x, y, z); } };
    const fin = (x, y, zc, len, sq) => {
      const h = len / 2, pts = [[-h + 0.003, 0], [h + 0.004, 0], [h - 0.003, 0.0055], [-h + 0.011, 0.0105], [-h - 0.002, 0.004]];
      B.add(PL(pts, 0.0016).rotateZ(-Math.PI / 2), 0, x, y, zc);
      bar([x + 0.0055, y + 0.0009, zc + h - 0.003], [x + 0.0105, y + 0.0009, zc - h + 0.011], 0.0006, sq);
      if (lit) L.add(OC(0.0015), [2, sq], x + 0.0105, y + 0.0012, zc - h + 0.011);
    };
    if (type === 'scope') {
      const D = ASC[sub]; if (!D) return null; const sq = 0.45;
      if (D.arc) {
        const { yc, r, zs, a } = D.arc, R0 = r + 0.0002, R1 = r + 0.002;
        for (const sd of [1, -1]) zs.forEach(([z0, z1], si) => {
          const a0 = sd > 0 ? a[0] : Math.PI - a[1], a1 = sd > 0 ? a[1] : Math.PI - a[0], am = (a0 + a1) / 2, len = z1 - z0, zc = (z0 + z1) / 2;
          const lo = sd > 0 ? a0 : a1, up = sd > 0 ? a1 : a0, cx = (ang, R) => Math.cos(ang) * R, cy = (ang, R) => yc + Math.sin(ang) * R;
          if (N && sd < 0 && si > 0) return;   // NIGHTFALL: 오른쪽은 뒤 판 하나만 (비대칭)
          B.add(ARCG(R0, R1, a0, a1, len), I || N ? 1 : 3, 0, yc, zc);
          if (I) seam(BX(0.001, 0.0013, len * 0.82), sq + si * 0.04, cx(am, R1 + 0.0004), cy(am, R1 + 0.0004), zc, 0, 0, am);
          else if (P) {
            B.add(CYZ(0.001, len, 6), 3, cx(lo, R1), cy(lo, R1), zc);
            crow(cx(am, R1 + 0.0016), cy(am, R1 + 0.0016), zc, len, Math.cos(am), Math.sin(am), sq + si * 0.06);
          } else if (sd > 0 && si === zs.length - 1) fin(cx(up, R1) - 0.0008, cy(up, R1), zc, len, sq);
          else seam(BX(0.0009, 0.0011, len * 0.6), sq, cx(am, R1 + 0.0004), cy(am, R1 + 0.0004), zc, 0, 0, am);
        });
      }
      if (D.pl) D.pl.forEach(([x, y0, y1, z0, z1], pi) => {
        const len = z1 - z0, zc = (z0 + z1) / 2, ym = (y0 + y1) / 2, hh = y1 - y0;
        for (const sd of [1, -1]) {
          if (N && sd < 0 && pi > 0) continue;
          const zA = N && sd < 0 ? z0 : z0, zB = N && sd < 0 ? zc : z1;   // NIGHTFALL 오른쪽: 뒤쪽 절반만
          B.add(PL(chamf(zA, zB, y0, y1, Math.min(0.003, hh * 0.3)), 0.0016), I || N ? 1 : 3, sd * (x + 0.0008), 0, 0);
          if (I) seam(BX(0.0008, 0.0012, (zB - zA) * 0.8), sq + pi * 0.04, sd * (x + 0.0018), ym, (zA + zB) / 2);
          else if (P) {
            B.add(CYZ(0.0009, len, 6), 3, sd * (x + 0.0009), y0 + 0.0009, zc);
            if (pi === 0) crow(sd * (x + 0.0026), ym, zc, len, sd, 0, sq);
          } else if (sd > 0 && pi === 0) fin(x + 0.0008, y1 - 0.0008, zc, len, sq);
          else seam(BX(0.0008, 0.0011, (zB - zA) * 0.6), sq, sd * (x + 0.0018), ym, (zA + zB) / 2);
        }
      });
      if (D.ring) {
        const [z, R, yc] = D.ring;
        if (I) { B.add(TOZ(R + 0.0024, 0.0017, 4, 6).rotateZ(Math.PI / 6), 3, 0, yc, z - 0.001); seam(TOZ(R + 0.0024, 0.0008, 4, 24), sq + 0.1, 0, yc, z + 0.0011, 0, 0, 0, 2); }
        else if (P) { B.add(TOZ(R + 0.0018, 0.0012, 6, 24), 3, 0, yc, z - 0.0008); for (let i = 0; i < 6; i++) { const t = Math.PI / 6 + i * Math.PI / 3; C.add(OC(0.0031).scale(1, 1, 1.9), [5, sq + 0.1 + i * 0.02], Math.cos(t) * (R + 0.0026), yc + Math.sin(t) * (R + 0.0026), z); } if (lit) L.add(TOZ(R + 0.0018, 0.0006, 4, 24), [1, sq + 0.1], 0, yc, z + 0.0004); }
        else { B.add(TOZ(R + 0.0012, 0.0013, 4, 24), 1, 0, yc, z - 0.0006); for (let i = 0; i < 6; i++) { const t = Math.PI / 6 + i * Math.PI / 3; B.add(CO(0.0018, 0.0055, 4).rotateX(Math.PI / 2), 3, Math.cos(t) * (R + 0.0012), yc + Math.sin(t) * (R + 0.0012), z + 0.0022); } seam(TOZ(R + 0.0012, 0.0007, 4, 24), sq + 0.1, 0, yc, z + 0.0004); }
      }
    } else if (type === 'muzzle') {
      const sq = 0.95;
      if (I) {
        B.add(HEXZ(0.0186, 0.008), 1, 0, 0, 0.004); B.add(HEXZ(0.0178, 0.006), 3, 0, 0, 0.047);
        for (const sd of [1, -1]) { B.add(PL(chamf(0.01, 0.038, -0.008, 0.008, 0.003), 0.0014), 1, sd * 0.0152, 0, 0); seam(BX(0.0008, 0.0011, 0.022), sq, sd * 0.0161, 0, 0.024); }
        seam(TOZ(0.0168, 0.0008, 4, 24), sq + 0.03, 0, 0, 0.0505, 0, 0, 0, 2);
      } else if (P) {
        for (const z of [0.006, 0.044]) B.add(TOZ(0.0153, 0.0014, 6, 24), 3, 0, 0, z);
        for (const [t, r, h, z] of [[-Math.PI / 2, 0.0034, 0.026, 0.036], [Math.PI / 6, 0.0034, 0.026, 0.036], [Math.PI * 5 / 6, 0.0034, 0.026, 0.036], [-Math.PI * 5 / 6, 0.0024, 0.016, 0.012], [-Math.PI / 6, 0.0024, 0.016, 0.012]]) {   // 총구 프리즘 가시: 앞 셋 · 뒤 아래 둘 (위는 비움 — 가늠쇠 자리)
          const d = [Math.cos(t) * 0.55, Math.sin(t) * 0.55, 0.84], x = Math.cos(t) * 0.019, y = Math.sin(t) * 0.019;
          C.add(aim(SHARD(r, h, 0.4, 4), d), [5, sq], x, y, z); if (lit) L.add(aim(OC(0.0011).scale(1, h / 0.004, 1), d), [5, sq], x, y, z);
        }
        if (lit) L.add(TOZ(0.0158, 0.0007, 4, 24), [1, sq], 0, 0, 0.0455);
      } else {
        B.add(PL([[-0.004, -0.011], [0.062, -0.004], [0.05, 0.002], [0.006, 0.009], [-0.002, 0.004]], 0.0016), 0, 0.0156, 0, 0);
        bar([0.0165, 0.0021, 0.05], [0.0165, 0.0091, 0.006], 0.0006, sq);
        for (let i = 0; i < 5; i++) { const t = Math.PI * 0.3 + i * TAU / 5; B.add(CO(0.002, 0.0065, 4).rotateX(Math.PI / 2), 3, Math.cos(t) * 0.0128, Math.sin(t) * 0.0128, 0.0525); }
        B.add(PL([[0.008, -0.006], [0.03, -0.006], [0.026, 0.004], [0.012, 0.004]], 0.0014), 1, -0.0152, 0, 0);
        seam(TOZ(0.015, 0.0007, 4, 24), sq + 0.03, 0, 0, 0.0505);
      }
    } else if (type === 'grip') {
      const sq = 0.72;
      if (I) {
        B.add(TOY(0.0134, 0.0014, 4, 6), 3, 0, -0.013, 0); B.add(new THREE.CylinderGeometry(0.0168, 0.0155, 0.007, 6), 1, 0, -0.0885, 0);
        seam(BX(0.0012, 0.044, 0.0009), sq, 0, -0.046, 0.0137); seam(TOY(0.0168, 0.0007, 4, 24), sq + 0.05, 0, -0.0852, 0, 0, 0, 0, 2);
      } else if (P) {
        B.add(TOY(0.013, 0.0012, 6, 24), 3, 0, -0.014, 0); B.add(TOY(0.0144, 0.0012, 6, 24), 3, 0, -0.077, 0);
        C.add(SHARD(0.0075, 0.022, 0.42, 6), [5, sq], 0, -0.094, 0); if (lit) { L.add(OC(0.0025).scale(1, 2.5, 1), [5, sq], 0, -0.094, 0); L.add(TOY(0.0145, 0.0006, 4, 24), [1, sq], 0, -0.0772, 0); }
      } else {
        B.add(new THREE.ConeGeometry(0.0155, 0.016, 4).rotateX(Math.PI).rotateY(Math.PI / 4), 1, 0, -0.093, 0);
        B.add(PL([[-0.012, -0.004], [0.016, -0.004], [0.022, -0.012], [-0.004, -0.016]], 0.0015), 0, 0.0108, 0, 0);
        seam(TOY(0.0152, 0.0007, 4, 4).rotateY(Math.PI / 4), sq, 0, -0.0855, 0); bar([0.0117, -0.0115, 0.02], [0.0117, -0.0152, -0.002], 0.0006, sq);
      }
    } else if (type === 'ext') {
      const [w, d] = sub, sq = 0.6;
      if (I) {
        B.add(BX(w + 0.003, 0.005, d + 0.004), 1, 0, -0.0022, 0); B.add(BX(w + 0.0036, 0.003, d + 0.0036), 3, 0, 0.012, 0);
        seam(BX(w * 0.7, 0.0012, 0.0008), sq, 0, -0.0022, d / 2 + 0.0021); seam(BX(w + 0.0042, 0.0011, d + 0.0042), sq, 0, 0.012, 0, 0, 0, 0, 4);
      } else if (P) {
        B.add(BX(w + 0.003, 0.003, d + 0.003), 3, 0, -0.0015, 0);
        C.add(OC(0.01).scale((w + 0.002) / 0.02, 0.45, (d + 0.002) / 0.02), [5, sq], 0, -0.006, 0); if (lit) L.add(OC(0.004).scale(w / 0.02 * 1.6, 0.5, d / 0.02 * 1.6), [5, sq], 0, -0.006, 0);
      } else {
        B.add(BX(w + 0.003, 0.005, d + 0.004), 1, 0, -0.0022, 0);
        for (const sd of [1, -1]) B.add(aim(CO(0.0022, 0.009, 4), [0, -0.6, 0.8]), 3, sd * w * 0.36, -0.006, d / 2 - 0.001);
        seam(BX(w * 0.8, 0.0012, 0.0008), sq, 0, -0.0022, d / 2 + 0.0021);
      }
    } else return null;
    return { body: B.done(), lit: L.done(), crys: C.done() };
  }
  const ACACHE = {};
  function attParts(base, lv, type, sub) {
    if (lv < UPG_ATT) return null;
    const kind = SK[base].kind, lit = lv >= UPG_ATT_LIT, k = kind + '|' + (lit ? 1 : 0) + '|' + type + '|' + (Array.isArray(sub) ? sub.map((v) => v.toFixed(3)).join(',') : sub || '');
    return k in ACACHE ? ACACHE[k] : (ACACHE[k] = UPGX[kind] ? (UPGX[kind].att ? UPGX[kind].att(KIT, lit, type, sub, ASC) : null) : attBuild(kind, lit, type, sub));
  }
  // 만든 지오메트리는 (스킨 · 단계)마다 한 번 (총 인스턴스끼리 공유 — 재질만 인스턴스마다)
  const CACHE = {};
  const KIT = { Geo, BX, CY, CYX, CYZ, TOX, TOZ, TOY, OC, IC, CO, PL, HEXZ, SHARD, ARCG, rod, aim, chamf };
  function parts(id, lv, lo) { const X = UPGX[SK[id].kind], k = id + '|' + lv + (X && lo ? '|lo' : ''); return CACHE[k] || (CACHE[k] = X ? X.build(lv, !!lo, KIT) : BUILD[SK[id].gun](lv)); }

  // v42.7 총 전체를 새로 빚은 스킨은 모양 계산이 길어(0.1~0.3초) 경기 첫 프레임에 미리 만들어 둠 (05_models_gskinfx.js warmUp)
  //  내 것 = 정밀 + 간략 바로 · 봇 · 다른 사람 것 = 간략만, 몇 프레임에 하나씩 (수송기에 타고 있는 동안)
  const worn = (c, k) => { const id = c && c.skinOf ? c.skinOf(UPGX[k].sk.gun) : null; return id && baseOf(id) === UPGX[k].id ? id : null; };
  function warm(me) {
    const L = new Set(); let t = 700; const mk = (id, lo) => { try { parts(baseOf(id), lvOf(id), lo); GunSkin.texOf(id); } catch (e) { console.warn(e); } };
    for (const k in UPGX) { const id = worn(me, k); if (id) { mk(id, false); mk(id, true); } if (typeof CHARS !== 'undefined') for (const c of CHARS) { const q = c === me ? null : worn(c, k); if (q) L.add(q); } }
    for (const id of L) if (!CACHE[baseOf(id) + '|' + lvOf(id) + '|lo'] || !GunSkin._tx[GSKINS[id].texK || id]) { setTimeout(() => mk(id, true), t); t += 260; }
  }
  // 경기 중 다른 캐릭터의 손 · 모두의 등에 있는 총은 간략 모델로 (정밀 모양을 그 자리에서 계산하면 화면이 멈칫함) — 이미 만들어 둔 단계면 정밀 그대로
  const cheap = (g, u, gun) => { const X = UPGX[u.kind], D = g.userData; if (!X) return false; if (D.lo) return true; if (!D.setLod || CACHE[u.base + '|' + u.lv]) return false; if (typeof G === 'undefined' || G.state !== 'play') return false; const me = G.player, id = me && me.skinOf ? me.skinOf(gun) : null; return !(id && baseOf(id) === u.base && lvOf(id) === u.lv); };

  // ---------- 엠블럼 (캔버스) ----------
  const FONT = (w, px) => `${w} ${px}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;
  const ETEX = {};
  function emblemTex(id, lv) {
    const S = SK[id], key = id + (lv >= 2 ? 'lit' : 'dim') + (lv >= 5 ? Math.min(lv, UPG_MAX) : ''); if (ETEX[key]) return ETEX[key];
    const c = cv(256), g = c.getContext('2d'), cx = 128, cy = 128, A = S.css, lit = lv >= 2;
    g.clearRect(0, 0, 256, 256);
    if (UPGX[S.kind]) UPGX[S.kind].emblem(g, lit, lv);
    else if (S.kind === 'ion') {   // 육각 이중 테 · 가운데 이온 원자(타원 궤도 셋) · 위 왕관 갈매기
      const hex = (r) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); };
      hex(118); g.fillStyle = '#0d1114'; g.fill(); hex(118); g.lineWidth = 6; g.strokeStyle = '#d8dee4'; g.stroke(); hex(98); g.lineWidth = 3; g.strokeStyle = lit ? A : '#5a6670'; g.save(); if (lit) { g.shadowColor = A; g.shadowBlur = 16; } g.stroke();
      g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(cx, cy + 6, 62, 22, i * Math.PI / 3, 0, TAU); g.stroke(); }
      g.fillStyle = lit ? '#eaffff' : '#8e9aa4'; g.beginPath(); g.arc(cx, cy + 6, 12, 0, TAU); g.fill(); g.restore();
      g.fillStyle = '#d8dee4'; g.beginPath(); g.moveTo(cx - 34, cy - 70); g.lineTo(cx, cy - 92); g.lineTo(cx + 34, cy - 70); g.lineTo(cx + 22, cy - 64); g.lineTo(cx, cy - 78); g.lineTo(cx - 22, cy - 64); g.closePath(); g.fill();
      g.font = FONT(800, 22); g.textAlign = 'center'; g.fillStyle = '#d8dee4'; g.fillText('ION · SOVEREIGN', cx, cy + 82);
    } else if (S.kind === 'prism') {   // 마름모 프리즘 · 안의 삼각 · 빛 갈래(무지개) · 은 테
      g.beginPath(); g.moveTo(cx, 8); g.lineTo(248, cy); g.lineTo(cx, 248); g.lineTo(8, cy); g.closePath(); g.fillStyle = 'rgba(14,18,26,0.92)'; g.fill(); g.lineWidth = 6; g.strokeStyle = '#e4ebf0'; g.stroke();
      g.save(); if (lit) { g.shadowColor = '#bff6ff'; g.shadowBlur = 18; }
      g.beginPath(); g.moveTo(cx - 52, cy + 34); g.lineTo(cx, cy - 56); g.lineTo(cx + 52, cy + 34); g.closePath(); g.lineWidth = 5; g.strokeStyle = lit ? '#e8fbff' : '#9aa8b2'; g.stroke();
      const rb = ['#ff6a8a', '#ffb86a', '#fff07a', '#7affb0', '#7ad8ff', '#b88aff']; rb.forEach((col, i) => { g.strokeStyle = lit ? col : 'rgba(150,160,170,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 16, cy - 4); g.lineTo(cx + 92, cy - 22 + i * 9); g.stroke(); });
      g.strokeStyle = lit ? '#fff' : '#b0bac2'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 92, cy + 2); g.lineTo(cx - 12, cy - 4); g.stroke(); g.restore();
      g.font = FONT(800, 20); g.textAlign = 'center'; g.fillStyle = '#e4ebf0'; g.fillText('PRISM VEIL', cx, cy + 74);
    } else {   // 비대칭 방패 · 초승달을 가르는 칼날 · 붉은 눈
      g.beginPath(); g.moveTo(40, 30); g.lineTo(220, 22); g.lineTo(234, 120); g.lineTo(150, 236); g.lineTo(60, 200); g.lineTo(24, 100); g.closePath(); g.fillStyle = '#0b0c0e'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#4a4f57'; g.stroke();
      g.save(); g.beginPath(); g.arc(cx, cy, 66, 0.6, TAU - 0.9); g.arc(cx + 26, cy - 8, 54, TAU - 0.9, 0.6, true); g.closePath(); g.fillStyle = lit ? '#6a2cd8' : '#2a2433'; g.fill(); g.restore();
      g.save(); if (lit) { g.shadowColor = A; g.shadowBlur = 18; } g.fillStyle = lit ? A : '#5a1a22'; g.beginPath(); g.moveTo(cx - 70, cy + 70); g.lineTo(cx + 84, cy - 78); g.lineTo(cx + 64, cy - 52); g.lineTo(cx - 58, cy + 84); g.closePath(); g.fill();
      g.beginPath(); g.ellipse(cx - 6, cy + 6, 14, 7, -0.6, 0, TAU); g.fill(); g.restore();
      g.font = FONT(800, 19); g.textAlign = 'center'; g.fillStyle = '#9aa0a8'; g.fillText('NIGHTFALL', cx, cy + 92);
    }
    if (lv >= 6) {   // 초월·피날레: 바깥 궤도 테 + 별 넷 (피날레는 두 겹 + 흰 섬광)
      g.save(); g.globalCompositeOperation = 'destination-over'; g.shadowColor = A; g.shadowBlur = 20; g.strokeStyle = lv >= 7 ? '#ffffff' : A; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 124, 0, TAU); g.stroke(); if (lv >= 7) { g.lineWidth = 1.5; g.strokeStyle = A; g.beginPath(); g.arc(cx, cy, 116, 0, TAU); g.stroke(); } g.restore();
      g.fillStyle = lv >= 7 ? '#ffffff' : A; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = cx + Math.cos(a) * 124, y = cy + Math.sin(a) * 124; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 3, y); g.lineTo(x, y + 9); g.lineTo(x - 3, y); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x, y + 3); g.lineTo(x + 9, y); g.lineTo(x, y - 3); g.closePath(); g.fill(); }
    }
    if (lv >= 5) { g.font = FONT(900, 18); g.textAlign = 'center'; g.fillStyle = lv >= 7 ? '#ffffff' : A; g.fillText(UPG_LV[Math.min(lv, UPG_MAX)].k, cx, 248); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return (ETEX[key] = t);
  }
  // 엠블럼 자리 (총 공간 · 옆면 바깥을 보는 판)
  const EMB = { m416: { p: [0.0168, -0.014, 0.1], w: 0.028 }, aug: { p: [0.0326, 0.02, 0.03], w: 0.024 }, vk9: { p: [-0.0275, 0.028, 0.06], w: 0.026, side: -1 } };
  for (const k in UPGX) EMB[UPGX[k].sk.gun] = UPGX[k].emb;

  return { SK, IDS, vid, baseOf, lvOf, parts, attParts, ASC, emblemTex, EMB, FONT, warm, cheap, _c: CACHE, _a: ACACHE, _entry: entry };
})();
