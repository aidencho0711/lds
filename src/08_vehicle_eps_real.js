// ============================================================
// 08_vehicle_eps_real.js — v41.6 실제 차 모델(05_models_vskin_real.js)의 빛 연출 (VehFx 스크립트 · 빠른 주행 잔상 · 화면 강조색) — 보이는 것만, 성능 · 충돌은 기본 세단 그대로
//  · 765LT SPIDER (longtail): 시동하면 뒤 칼날 후미등이 먼저 차오르고(≈0.35초) → 헤드램프가 켜지고(≈0.8초) → 실내 · 계기판
//    달리면 후미등을 낮춰 은은하게 · 브레이크 때 칼날 전체가 밝은 빨강으로 · 저녁엔 빛줄기 · 정차하면 바닥 조명
//  · v41.7 나머지 실제 차 여섯(real): 같은 순서 (후미등 → 헤드램프 → 실내 · 계기판) · 잔상은 흰빛 · 화면 강조색은 은빛
// ============================================================
(() => {
  const SC = {
    longtail(c) {
      if (!c.drv) return VehFx.parked(c, { under: 0.35 });
      const { st, L, t, k } = c; VehFx.common(c, { beamT: 0.9 });
      L.tail = t < 0.1 ? 0 : t < 0.55 ? clamp((t - 0.1) / 0.25, 0, 1) : lerp(1, 0.42, clamp((t - 0.55) / 0.4, 0, 1));   // 달릴 땐 낮게 — 브레이크(1)가 또렷하게
      L.hl[0] = Math.min(clamp((t - 0.45) / 0.35, 0, 1), Math.max(0.6, st.hl));
      L.amb = clamp((t - 0.7) / 0.4, 0, 1); L.dash = clamp((t - 0.8) / 0.3, 0, 1);
      st.under += ((c.moving ? 0.08 : 0.35) - st.under) * k(2); L.under = st.under;
    },
  };
  SC.real = SC.longtail;
  Object.assign(VehFx.SCRIPT, SC);
  VehFx.TRAIL.longtail = { th: 0.5, rate: [26, 52], cols: [0xff8a2a, 0xffffff, 0xff3a2a] };
  VehFx.TRAIL.real = { th: 0.5, rate: [26, 52], cols: [0xffffff, 0xdfe8ff, 0xffe2b0] };
  VehFx.ACC.longtail = '#ff7a1a'; VehFx.ACC.real = '#d9dee6';
})();
