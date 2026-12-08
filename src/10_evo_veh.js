// ============================================================
// 10_evo_veh.js — EPSILON EVOLUTION 차량 종류 모듈: AURELION GT 정의(단계·외형·효과·비용) + LAB 무대 어댑터
//  · 외형 파츠: 05_models_vskin_evo.js (VehEvo) · 공통 진행: 10_evo.js (Evo) · LAB 화면: 10_evo_lab.js (EvoLab)
//  · 다른 엡실론 차량(IMPERIAL X-01 · TITAN VANGUARD · SOVEREIGN ECLIPSE)도 같은 모양으로 Evo.define(…, { kind: 'veh' }) + VehModels.evo(id, 파츠) 를 더하면 된다
// ============================================================
Evo.define('sedan_aurelion', {
  kind: 'veh', name: 'AURELION GT', rar: 9, max: 5, col: '#e6cf9a', tag: 'EP-V002 · 하이퍼 GT',
  lore: '낮고 날렵한 하이퍼 GT. 공방소에서 단계를 올릴수록 빛·공기·에너지를 깨우며 최종 ABSOLUTE FORM 에 이른다',
  levels: [
    { code: 'L0', name: 'INITIAL FORM', sub: '기본 외형',
      parts: ['리퀴드 실버 도장', '샴페인 골드 장식', '터빈 단조 휠', '화살촉 헤드램프'], fx: ['부메랑 시동 점등', '고속에서 솟는 액티브 리어 윙'], anim: ['기본 시동 연출'] },
    { code: 'L1', name: 'ENHANCED DESIGN', sub: '디자인 강화 — 실루엣은 그대로',
      parts: ['전용 멀티 스포크 휠 (쌍살 10조 · 금 상감)', '휠 중앙 EPSILON 엠블럼', '측면 샴페인 메탈 블레이드 · 펜더 아가미', '어깨 캐릭터 라인', '카본 보닛 블레이드 · 도어 실 · 미러 캡'],
      fx: ['디테일이 더해진 차체 라인'], anim: [],
      cost: [{ id: 'evc', n: 300 }, { id: 'alloy', n: 12 }, { id: 'carbon', n: 8 }] },
    { code: 'L2', name: 'AWAKENED LIGHT', sub: '빛의 각성',
      parts: ['독립 3D 하우징 화살촉 헤드라이트', '프로젝터 3구 · Y자 주간등 · 화살 셰브론 LED', '감싸는 화살 테일 LED · 송곳니 라이트'],
      fx: ['엠블럼 빛 고리', '휠 엠블럼 발광'], anim: ['시동 시 헤드라이트 순차 점등', '테일 LED 가운데 → 바깥 순차 점등'],
      cost: [{ id: 'evc', n: 650 }, { id: 'photon', n: 18 }, { id: 'alloy', n: 8 }] },
    { code: 'L3', name: 'AERODYNAMIC FORM', sub: '공력 형태 — 차체에 이어지는 카본 파츠',
      parts: ['카본 프런트 스플리터 연장 · 엔드플레이트', '다이브 플레인', '사이드 스커트 블레이드 · 윙렛', '측면 흡기 스트레이크', '확장 리어 디퓨저', '덕테일 립 · 샤크 핀 · 엔진 덮개 루버', '액티브 리어 윙 2단 플랩 업그레이드'],
      fx: ['에어로 실루엣 (속도·조향은 그대로)'], anim: ['2단 액티브 윙 전개'],
      cost: [{ id: 'evc', n: 1100 }, { id: 'carbon', n: 24 }, { id: 'flux', n: 6 }] },
    { code: 'L4', name: 'ENERGY AWAKENING', sub: '에너지 각성',
      parts: ['하부 앰비언트 LED', '배기구 발광', '차체 에너지 라인'],
      fx: ['전용 시동음', '주행 중 은은한 에너지 잔상', '정차 시 조명 호흡'], anim: ['고유 시동 애니메이션 (하부 빛 → 에너지 라인 → 배기 → 윙 인사)', '정차 엠블럼·조명 애니메이션', '차량 검사 애니메이션'],
      cost: [{ id: 'evc', n: 1700 }, { id: 'flux', n: 16 }, { id: 'photon', n: 14 }, { id: 'prism', n: 2 }] },
    { code: 'L5', name: 'ABSOLUTE FORM', sub: '최종 형태',
      parts: ['앱솔루트 플래티넘 도장', '카본 센터 밴드 · 금 핀스트라이프', '엔진 덮개 EPSILON 크레스트', '앱솔루트 휠 (금 날 · 카본 링)', '노즈 라이트 바 · 하단 테일 블레이드', '샴페인 인테이크 프레임 · 스플리터 날 · 윙 LED'],
      fx: ['시동 바닥 빛 고리', '강화된 에너지 잔상'], anim: ['전용 시동 컷신', '정차 전시 애니메이션 (윙·조명)', '전용 검사 애니메이션'],
      cost: [{ id: 'evc', n: 2600 }, { id: 'prism', n: 5 }, { id: 'alloy', n: 24 }, { id: 'flux', n: 20 }, { id: 'carbon', n: 16 }] },
  ],
});
// ---------- LAB 어댑터 (차량) ----------
//  make(id, lv) → 무대 객체 o { root, size(카메라 거리 기준), cy(바라볼 높이), groups(레벨 → 새 파츠 메시 — 성공 연출에서 차례로 공개), P }
//  tick(o, dt, s) s = { mode: 'show'|'start'|'inspect'|'off', t(그 모드 시작 뒤 시간), u(검사 진행 0~1), lv }
//  start(o) 시동음 · thumb(id) 썸네일 · owns/equipped/equip
Evo.kind('veh', {
  owns: (id) => Eco.ownsVeh(id),
  equipped: (id) => { const V = VSKINS[id]; return !!V && Eco.vlook()[V.veh] === id; },
  equip: (id) => { const V = VSKINS[id]; if (V) Eco.equipVeh(V.veh, id); },
  thumb: (id) => Shop.vehThumb(id),
  where: (id) => `엡실론 금고(0.1%) · 교환소(${COIN_NAME} ${VSKINS[id] ? VSKINS[id].price : 400})`,
  views: [{ id: 'front', name: '정면', yaw: 0.18, pitch: 0.1 }, { id: 'side', name: '측면', yaw: Math.PI / 2, pitch: 0.06 }, { id: 'rear', name: '후면', yaw: Math.PI - 0.2, pitch: 0.12 }, { id: 'top', name: '위', yaw: 0.6, pitch: 0.9 }],
  make(id, lv) {
    const V = VSKINS[id], P = VehModels.instance(V.veh, id, lv);
    VehFx.attach(P); VehFx.setSerial(P, Eco.serialOf(id));
    P.root.traverse((m) => { if (m.isMesh && !m.userData.fx) m.castShadow = true; });
    return { root: P.root, P, size: 5.6, cy: 0.62, groups: (P.evo && P.evo.groups) || {}, lv, id };
  },
  start(o) { const P = o.P; if (typeof Audio !== 'undefined' && Audio.vehStart) Audio.vehStart((P.evo && P.evo.snd) || (P.efx ? P.efx.kind : 'imperial'), null, true); },
  tick(o, dt, s) {
    const P = o.P, lv = o.lv;
    if (s.mode === 'off') { VehFx.preview(P, 0, { drv: false, parkT: 30, night: true }); return; }
    if (s.mode === 'start') { VehFx.preview(P, s.t, { still: Math.max(0, s.t - 1.6), night: true, dt }); return; }
    if (s.mode === 'inspect') {
      // 차량 검사: 꺼짐 → 시동 → 바퀴가 돌고 → 윙 전개·각도 → 브레이크 점검 → 조명 순환 → 정차
      const u = s.u, T = s.t;
      if (u < 0.12) { VehFx.preview(P, 0, { drv: false, parkT: 30, night: true }); return; }
      const lt = (u - 0.12) * 7.2, wing = u > 0.42 && u < 0.86 ? smoothstep01(clamp((u - 0.42) / 0.08, 0, 1)) * (1 - smoothstep01(clamp((u - 0.78) / 0.08, 0, 1))) : 0;
      VehFx.preview(P, lt, { still: Math.max(0, lt - 1.6), night: true, wing: P.mov && P.mov.wing ? wing : undefined, brake: u > 0.62 && u < 0.7 ? 1 : 0, dt });
      if (P.mov && P.mov.wing && u > 0.56 && u < 0.62) P.mov.wing.rotation.x = -0.55 * Math.sin((u - 0.56) / 0.06 * Math.PI);   // 윙 각도 점검
      const spin = u > 0.24 && u < 0.6 ? Math.sin((u - 0.24) / 0.36 * Math.PI) * 14 : 0; for (const w of P.wheels) w.rotation.x += spin * dt;
      for (const sp of P.steerPivots) sp.rotation.y = u > 0.3 && u < 0.5 ? Math.sin((u - 0.3) / 0.2 * TAU) * 0.35 : 0;   // 조향 점검
      return;
    }
    // 정차 전시: 시동이 걸린 채 · L5 는 윙이 천천히 솟았다 내려오는 전시 연출
    s.show = (s.show || 0) + dt;
    VehFx.preview(P, 6 + s.show, { still: 1.0 + s.show, night: true, wing: lv >= 5 && P.mov && P.mov.wing ? 0.5 - 0.5 * Math.cos(s.show * 0.5) : undefined, dt });
    for (const sp of P.steerPivots) sp.rotation.y = lv >= 5 ? Math.sin(s.show * 0.35) * 0.18 : 0;
  },
  dispose(o) { o.root.traverse((m) => { if (m.isMesh && m.userData.fx && m.material && m.material.dispose) m.material.dispose(); }); },
});
