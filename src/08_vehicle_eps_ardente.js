// ============================================================
// 08_vehicle_eps_ardente.js — v41 엡실론 ARDENTE RS 연출 (v41.5 쿠페 슈퍼 SUV 차체) (VehFx 스크립트 · 빠른 주행 잔상 · 화면 강조색) — 보이는 것만, 성능 · 충돌은 기본 UAZ 그대로
//  · 시동: 뒤 빨간 빛 선(bar0)이 가운데에서 양옆으로 그어짐(모델 efx.anim — 05_models_vskin_ardente.js) → 화살 테일램프
//          → 앞뒤 호박색 순차등이 두 번 환영 깜빡 → 갈고리 주간등 안 → 가운데 → 바깥(프로젝터 · 코너 LED) → 방패 엠블럼 번쩍 → 실내 노란 앰비언트 · 계기판
//  · 달리기: 주간등 · 테일램프 · 빛 선 그대로(v41.4: 테일램프가 낮에도 또렷하게 — 시동 때 가장 밝고 0.9 로 · 전 0.6) / 저녁엔 빛줄기 · 브레이크 때 날개 셋째 브레이크등(brake2)과 테일램프 칸 · 고속에서 노랑 · 흰 · 빨강 잔상이 어깨 주름을 따라
//  · 액티브 지붕 스포일러(v41.5 · 모델 mov.wing — 뒷유리 위 지붕 끝 날개 · 회전축은 뒷전): 빠르면 솟고 · 솟은 채 세게 밟으면 앞전이 들려 에어브레이크 (AURELION · FULMINE 과 같은 규칙)
//          08_vehicle_eps.js 의 0.2 m 들림을 WK(0.28)배 — 5.6 cm 솟음 · 0.55 rad 기울기는 WT(0.4)배 — 13° (앞전이 ~6 cm 더 들림 · 05_models_vskin_ardente.js 의 램 12 cm 가 들려도 지붕에 묻혀 있게)
//  · 정차: 바닥 조명이 차오르고 엠블럼이 숨 쉼 / 내리면 꺼지며 바닥 조명 · 엠블럼만 → 20초 뒤 절전 (공통 parked — 날개는 같은 배율로 내려앉음)
// ============================================================
(() => {
  const { common, parked, pulseOf } = VehFx, WK = 0.28, WT = 0.4;
  VehFx.SCRIPT.ardente = (c) => {
    if (!c.drv) { parked(c, { under: 0.6 }); c.L.wing = c.st.wing * WK; return; }
    const { st, L, t, k } = c; common(c, { beamT: 0.75 });
    L.bar[0] = clamp((t - 0.05) / 0.12, 0, 1);
    L.tail = t < 0.3 ? 0 : t < 0.95 ? clamp((t - 0.3) / 0.2, 0, 1) : lerp(1, 0.9, clamp((t - 0.95) / 0.35, 0, 1));   // 낮에도 또렷하게 (전 0.6)
    L.amber = t > 0.32 && t < 0.92 ? (Math.sin((t - 0.32) * TAU * 3.33) > 0 ? 1 : 0.05) : 0;
    for (let i = 0; i < 3; i++) L.hl[i] = Math.min(clamp((t - 0.5 - i * 0.12) / 0.08, 0, 1), st.hl);
    const flash = t > 0.95 && t < 1.6 ? Math.sin((t - 0.95) / 0.65 * Math.PI) : 0;
    L.emb = Math.max(t > 0.95 ? 0.45 : 0, flash, !c.moving && c.stillT > 1.2 ? pulseOf(c.stillT, 2.4) : 0);
    L.amb = clamp((t - 1.0) / 0.5, 0, 1); L.dash = clamp((t - 1.1) / 0.3, 0, 1);
    st.wing += ((c.ratio > 0.45 || (st.wing > 0.5 && st.brake > 0.3 && c.ratio > 0.2) ? 1 : 0) - st.wing) * k(3); L.wing = st.wing * WK; L.wtilt = st.brake * st.wing * WT;
    st.under += ((c.moving ? 0.12 : c.stillT > 0.8 ? 0.8 : 0.3) - st.under) * k(2); L.under = st.under;
  };
  VehFx.TRAIL.ardente = { th: 0.5, rate: [26, 54], cols: [0xffd23f, 0xffffff, 0xff3a2a] };
  VehFx.ACC.ardente = '#ffc81e';
})();
