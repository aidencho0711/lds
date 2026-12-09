// ============================================================
// 04_skins_s2.js — v29 배틀패스 시즌 2 「AFTERGLOW · 잔광」 투척·회복 스킨 (패스 전용 — box 'bp2' 는 상자·교환소에 없다)
//  · 모양은 05_models_iskin_s2.js · 보상 자리는 10_eco.js bpReward
//  · 패스 한정 총기 스킨(GSKINS · box 'bp2')과 근접 무기 스킨(Body.SKINS · box 'bp2')은 각자 파일에
// ============================================================
Object.assign(Body.SKINS, {
  frag_bp2_dusk: { slot: 't_frag', box: 'bp2', rar: 3, name: '석양 구슬', desc: '남색 구슬 아래로 차오르는 노을 띠 · 금빛 지평선 고리 · 주황 꼬리', shape: 'f_dusk' },
  smoke_bp2_dusk: { slot: 't_smoke', box: 'bp2', rar: 3, name: '보랏빛 저녁', desc: '주황 지평선에서 남색 밤으로 · 금빛 반쪽 해 · 장밋빛 보라 연기', shape: 's_dusk' },
  drink_bp2_dusk: { slot: 'h_drink', box: 'bp2', rar: 3, name: '노을 에이드', desc: '노을 띠 캔 · 지평선에 걸린 해 · 주황 회복 빛', shape: 'd_dusk' },
  aid_bp2_dusk: { slot: 'h_firstaid', box: 'bp2', rar: 3, name: '저녁 왕진 가방', desc: '남색 가죽 가방 · 노을 띠 · 금빛 해 십자 · 장밋빛 회복 빛', shape: 'a_dusk' },
});
