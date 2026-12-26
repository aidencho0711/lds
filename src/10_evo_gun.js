// ============================================================
// 10_evo_gun.js — v28 UPGRADE 총기 스킨을 EPSILON EVOLUTION 공통 코어(10_evo.js)에 등록
//  · 단계(레벨)는 공통 코어 하나에 — STATS.evo.lv[기본 id] (차량 AURELION GT 와 같은 저장 · 같은 합치기)
//  · 고른 외형 단계는 총기 쪽(10_upg.js STATS.upg[id].sel)에 따로 저장 · 외형·연출은 05_models_gupg*.js
//  · 비용(v28.9): UPG_COST[L] = L-1 → L 로 올리는 재화·재료 (다섯 총 같음 · 차량 AURELION GT 의 5단계 비용을 7단계로 늘린 크기)
//    모두 합치면 에보 코어 10,650 · 엡실론 프리즘 13 · 플럭스 코일 80 · 리퀴드 합금 66 · 카본 위브 48 · 포톤 렌즈 62
//    재화는 이 기기 지갑(STATS.evo.w)에서 냄 — 서버 upg_level_up 은 보유·한 단계씩만 확인 (supabase/upgrade.sql)
//  · 얻는 곳(v28.9): 상점 › 공방 금고 (10_eco.js FORGE_P · 100번 보증 — v29.11 에서 40 → 100)
//  · 공방소(창고) 카드는 EVOLUTION LAB 대신 총기 전용 UPGRADE LAB(10_upglab.js)을 연다 — 어댑터 lab()
// ============================================================
const UPG_COST = [null,
  [{ id: 'evc', n: 200 }, { id: 'alloy', n: 8 }, { id: 'photon', n: 6 }],
  [{ id: 'evc', n: 450 }, { id: 'carbon', n: 12 }, { id: 'photon', n: 10 }],
  [{ id: 'evc', n: 800 }, { id: 'alloy', n: 16 }, { id: 'carbon', n: 12 }, { id: 'flux', n: 4 }],
  [{ id: 'evc', n: 1200 }, { id: 'photon', n: 18 }, { id: 'flux', n: 10 }, { id: 'prism', n: 1 }],
  [{ id: 'evc', n: 1800 }, { id: 'alloy', n: 22 }, { id: 'flux', n: 16 }, { id: 'prism', n: 2 }],
  [{ id: 'evc', n: 2600 }, { id: 'carbon', n: 24 }, { id: 'flux', n: 22 }, { id: 'prism', n: 4 }],
  [{ id: 'evc', n: 3600 }, { id: 'photon', n: 28 }, { id: 'alloy', n: 20 }, { id: 'flux', n: 28 }, { id: 'prism', n: 6 }],
];
(() => {
  for (const id of UPGM.IDS) {
    const S = UPGM.SK[id];
    Evo.define(id, { kind: 'gun', name: S.name, rar: 9, max: UPG_MAX, tag: S.ko,
      levels: UPG_LV.map((L, i) => ({ code: 'L' + i, name: L.k, sub: S.lv[i].t, parts: [], fx: S.lv[i].fx || [], anim: [], cost: i ? UPG_COST[i] || null : [] })) });
  }
  Evo.kind('gun', {
    owns: (id) => Eco.ownsGun(id),
    equipped: (id) => { const S = GSKINS[id]; return !!S && Eco.glookRaw()[S.gun] === id; },
    equip: (id) => Eco.equipGun(GSKINS[id].gun, id),
    thumb: (id) => { try { return Shop.gunThumb(GSKINS[id].gun, typeof Upg !== 'undefined' ? Upg.vis(id) : id) || ''; } catch (e) { return ''; } },
    where: () => `상점 › 공방 금고 (스킨마다 ${FORGE_P.upg}% · ${FORGE_PITY}번 안에 반드시 하나)`,
    lab: (id) => UpgLab.open(id), labName: 'UPGRADE LAB',
  });
})();
