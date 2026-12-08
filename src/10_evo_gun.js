// ============================================================
// 10_evo_gun.js — v28 UPGRADE 총기 스킨을 EPSILON EVOLUTION 공통 코어(10_evo.js)에 등록
//  · 단계(레벨)는 공통 코어 하나에 — STATS.evo.lv[기본 id] (차량 AURELION GT 와 같은 저장 · 같은 합치기)
//  · 고른 외형 단계는 총기 쪽(10_upg.js STATS.upg[id].sel)에 따로 저장 · 외형·연출은 05_models_gupg*.js
//  · 비용: 아직 가격을 정하지 않았으므로 levels[L].cost 를 비워 둔다 → Evo.canUpgrade 가 '업그레이드 재화 준비 중'(tbd)으로 막음
//    가격이 정해지면 cost: [{ id: 'evc', n }, { id: 'photon', n } …] 만 채우면 된다 (공방소 · UPGRADE LAB 이 그대로 씀)
//  · 공방소(창고) 카드는 EVOLUTION LAB 대신 총기 전용 UPGRADE LAB(10_upglab.js)을 연다 — 어댑터 lab()
// ============================================================
(() => {
  for (const id of UPGM.IDS) {
    const S = UPGM.SK[id];
    Evo.define(id, { kind: 'gun', name: S.name, rar: 9, max: UPG_MAX, tag: S.ko,
      levels: UPG_LV.map((L, i) => ({ code: 'L' + i, name: L.k, sub: S.lv[i].t, parts: [], fx: S.lv[i].fx || [], anim: [] })) });
  }
  Evo.kind('gun', {
    owns: (id) => Eco.ownsGun(id),
    equipped: (id) => { const S = GSKINS[id]; return !!S && Eco.glookRaw()[S.gun] === id; },
    equip: (id) => Eco.equipGun(GSKINS[id].gun, id),
    thumb: (id) => { try { return Shop.gunThumb(GSKINS[id].gun, typeof Upg !== 'undefined' ? Upg.vis(id) : id) || ''; } catch (e) { return ''; } },
    where: () => '아직 얻는 곳이 없습니다 (준비 중)',
    lab: (id) => UpgLab.open(id), labName: 'UPGRADE LAB',
  });
})();
