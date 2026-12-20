// ============================================================
// 08_vehicle_eps_fulmine.js — v41 FULMINE R 빛 연출 (VehFx 스크립트 · 빠른 주행 잔상 · 차량 화면 강조색) — 보이는 것만, 성능 · 충돌은 기본 세단 그대로
//  · 시동(≈1.5초): 후미등 화살 LED 가 안쪽부터 하나씩(셋) → 빛 길 → 호박색 방향등이 안 → 밖으로 흐르며 인사 → 헤드램프 긴 LED 선이 안 → 밖 → 사선 셋 → 프로젝터
//          → 번개 엠블럼이 한 번 번쩍 · 실내 빨간 빛 · 계기판 화면
//  · 달리면: 후미등 은은히 · 브레이크 때 화살 · 보조 제동등 · 저녁엔 빛줄기와 옆 표시등 / 정차: 엠블럼이 숨 쉬듯 · 바닥 조명
//  · 내리면: 공통 정차 연출(VehFx.parked) — 순차 칸은 모두 켜진 모양
//  · 순차 점등 값 st.fs = { hl0, tail, amber } (0~1) 을 모델의 efx.anim(05_models_vskin_fulmine.js)이 drawRange 로 그림
// ============================================================
(() => {
  Object.assign(VehFx.SCRIPT, {
    fulmine(c) {
      const { st } = c; st.fs = st.fs || { hl0: 1, tail: 1, amber: 1 };
      if (!c.drv) { st.fs.hl0 = st.fs.tail = st.fs.amber = 1; return VehFx.parked(c, { under: 0.4 }); }
      const { L, t, k } = c; VehFx.common(c, { beamT: 1.1 });
      // 후미등: 화살 하나씩(0.05 · 0.2 · 0.35초) → 빛 길(0.5) → 나머지(0.65) · 켜질 때 가장 밝고 주행 밝기로
      st.fs.tail = t < 0.05 ? 0 : clamp((t - 0.05) / 0.75 + 0.2, 0, 1);
      L.tail = t < 0.05 ? 0 : t < 0.75 ? 1 : lerp(1, 0.6, clamp((t - 0.75) / 0.35, 0, 1));
      // 호박색 방향등: 0.55초부터 안 → 밖으로 흐름 → 0.4초 머문 뒤 꺼짐 (저녁엔 옆 표시등처럼 은은히)
      st.fs.amber = clamp((t - 0.55) / 0.32, 0, 1);
      L.amber = t < 0.55 ? 0 : t < 1.25 ? 1 : Math.max(c.night ? 0.3 : 0, 1 - (t - 1.25) / 0.3);
      // 헤드램프: LED 선 6칸 → 사선 셋 (0.75 ~ 1.25초) → 프로젝터 (1.2초~)
      st.fs.hl0 = clamp((t - 0.75) / 0.5, 0, 1);
      L.hl[0] = (t > 0.75 ? 1 : 0) * Math.max(0.55, st.hl); L.hl[1] = Math.min(clamp((t - 1.2) / 0.15, 0, 1), st.hl);
      const flash = t > 1.25 && t < 1.8 ? Math.sin((t - 1.25) / 0.55 * Math.PI) : 0;
      L.emb = Math.max(t > 1.25 ? 0.45 : 0, flash, !c.moving && c.stillT > 1.2 ? VehFx.pulseOf(c.stillT, 2.4) : 0);
      L.amb = clamp((t - 0.9) / 0.5, 0, 1); L.dash = clamp((t - 1.0) / 0.3, 0, 1);
      st.under += ((c.moving ? 0.1 : 0.45) - st.under) * k(2); L.under = st.under;
    },
  });
  VehFx.TRAIL.fulmine = { th: 0.5, rate: [28, 56], cols: [0x7dff9e, 0xffffff, 0xff4a55] };
  VehFx.ACC.fulmine = '#ff3341';
})();
