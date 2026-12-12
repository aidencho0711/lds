// ============================================================
// 08_vehicle_eps_brdm.js — v31 BRDM 스킨 연출 (VehFx 스크립트 · 빠른 주행 잔상) — 보이는 것과 소리만, 성능·충돌은 기본 BRDM 그대로
//  · 마그마 코어(울트라레어, kind 'bmagma'): 시동 = 기관실(뒤)에서 앞으로 열기가 차오름 → 균열이 숨 쉬듯 / 달리면 속도만큼 빠르게 앞→뒤로 흐르는 맥동 · 불씨 잔상
//    내리면 8초 동안 서서히 식어 은은한 불빛만
//  · AEGIS BASTION(EXCLUSIVE, kind 'bastion'):
//    시동: 관측창 화면이 깜빡이며 켜짐 → 패널 빛 선이 앞에서 뒤로 차례로 (켜지는 순간 번쩍) → 앞 빛 막대가 가운데부터 → 포탑 감지 고리가 빠르게 한 바퀴
//          → 레일포 충전 → 육각 방어막이 한 번 번쩍 · 옆 방어막 발생기가 밖으로 나옴
//    달리면: 빛 선 위로 속도만큼 빠른 맥동이 앞→뒤로 흐름 · 고리가 속도만큼 빨리 돎 · 고속에서 방어막이 일렁임 · 뒤 추진구가 밝아짐 · 하늘빛 잔상
//    정차: 발생기가 들어가고 방어막은 희미하게 / 내리면 꺼지며 빛 선만 천천히 숨 쉼 → 20초 뒤 절전
//  · 방어막·레이더·발생기 움직임은 모델의 anim(05_models_vskin_brdm.js)이 이 값(L.shield · L.pod · L.radS · L.ring)으로 그림
// ============================================================
(() => {
  const pulse = (t, per, sh = 8) => Math.pow(Math.max(0, Math.sin(t * TAU / per)), sh);
  const HL_ORDER = [2, 1, 3, 0, 4];   // 앞 빛 막대: 가운데부터 바깥으로
  Object.assign(VehFx.SCRIPT, {
    bmagma(c) {
      const { st, L, dt, k } = c, drv = !!c.drv, r = clamp(c.ratio, 0, 1), t = c.t;
      st.mg = (st.mg || 0) + dt * (drv ? 0.9 + 3.4 * r : 0.35);
      st.heat = (st.heat || 0) + ((drv ? 1 : Math.max(0.3, 1 - (st.parkT || 0) / 8)) - (st.heat || 0)) * k(drv ? 3 : 0.6);
      const boot = drv ? clamp((t - 0.1) / 1.3, 0, 1) : 1;
      for (let j = 0; j < 6; j++) {
        const w = 0.5 + 0.5 * Math.sin(st.mg * 2.6 + j * 1.05), surge = drv && t < 2 ? Math.exp(-Math.pow((t - 0.3 - (5 - j) * 0.16) / 0.13, 2)) : 0;
        L.line[j] = clamp(st.heat * boot * (0.32 + 0.48 * w * w + 0.2 * r) + surge, 0, 1);
      }
      L.emb = clamp(st.heat * (0.55 + 0.3 * Math.sin(st.mg * 1.7) + 0.15 * r) + (drv && t < 0.7 ? 0.5 * (1 - t / 0.7) : 0), 0, 1);
      L.brake = drv ? st.brake : 0; L.hl.fill(0); L.beam = 0;
      st.under = (st.under || 0) + ((drv ? 0.4 + 0.35 * r : 0.25 * st.heat) - st.under) * k(2); L.under = st.under;
    },
    bastion(c) {
      const { st, L, dt, k } = c, drv = !!c.drv, t = c.t, r = clamp(c.ratio, 0, 1);
      st.ph = (st.ph || 0) + dt * (drv ? 0.7 + 3.2 * r : 0.4);
      if (!drv) {   // 내린 뒤
        const pt = st.parkT || 0, save = pt > 20;
        st.hl = (st.hl || 0) + (0 - (st.hl || 0)) * k(1.2); L.hl.fill(st.hl);
        for (let j = 0; j < 6; j++) L.line[j] = Math.max(Math.max(0, L.line[j] - dt * 0.8), (save ? 0.04 : 0.14) + (save ? 0.12 : 0.3) * pulse(st.ph - j * 0.09, 3.4, 4));
        st.ring = (st.ring || 0) + dt * (save ? 0.3 : 0.8); for (let i = 0; i < 6; i++) L.bar[i] = (save ? 0.05 : 0.15) + (save ? 0.1 : 0.4) * Math.pow(0.5 + 0.5 * Math.cos(st.ring - i * TAU / 6), 6);
        L.emb = Math.max(save ? 0.04 : 0.15, pulse(pt, save ? 6 : 2.8) * (save ? 0.4 : 0.8));
        L.amb = Math.max(0, L.amb - dt * 0.7); L.dash = 0; L.tail = Math.max(0, L.tail - dt * 0.35); L.brake = st.brake = 0; L.beam = 0;
        st.under = (st.under || 0) + ((save ? 0 : 0.3) - st.under) * k(1.5); L.under = st.under;
        st.pod = (st.pod || 0) + (0 - st.pod) * k(2); L.pod = st.pod; L.pod0 = L.pod1 = 0.15 * st.pod;
        L.shield = 0; L.ring = save ? 0 : 0.3; L.radS = save ? 0 : 0.5; L.rad = save ? 0.05 : 0.3; L.jet = 0.05;
        return;
      }
      // 시동 · 주행
      st.hl = (st.hl || 0) + ((c.moving || c.stillT < 1.2 ? 1 : 0.45) - (st.hl || 0)) * k(c.moving ? 6 : 0.7);
      L.amb = t < 0.5 ? (Math.sin(t * 55) > 0 ? 0.85 : 0.1) : 0.75 + 0.1 * Math.sin(t * 1.7);
      for (let j = 0; j < 6; j++) {
        const t0 = 0.3 + j * 0.13, on = clamp((t - t0) / 0.08, 0, 1), flash = on * clamp(1 - (t - t0 - 0.08) / 0.35, 0, 1) * 0.5;
        L.line[j] = clamp(on * (0.5 + 0.5 * (0.35 + 0.65 * r) * pulse(st.ph - j * 0.11, 1.1, 5) + (c.moving ? 0 : 0.12 * Math.sin(t * 1.4 - j * 0.5))) + flash, 0, 1);
      }
      for (let n = 0; n < 5; n++) L.hl[HL_ORDER[n]] = Math.min(clamp((t - 0.95 - n * 0.07) / 0.06, 0, 1), st.hl);
      const ringOn = clamp((t - 1.15) / 0.15, 0, 1);
      st.ring = (st.ring || 0) + dt * (t < 2.1 ? 11 : 1.4 + 6 * r);
      for (let i = 0; i < 6; i++) L.bar[i] = ringOn * (0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.cos(st.ring - i * TAU / 6), 6));
      const charge = clamp((t - 1.2) / 0.9, 0, 1), done = t > 2.1 && t < 2.5 ? Math.sin((t - 2.1) / 0.4 * Math.PI) : 0;
      L.emb = clamp(charge * (0.65 + 0.2 * Math.sin(t * 3.1)) + done * 0.4, 0, 1);
      L.tail = clamp((t - 0.5) / 0.3, 0, 1) * 0.6; L.brake = st.brake; L.beam = c.night ? st.hl * clamp((t - 1.0) / 0.3, 0, 1) : 0;
      st.pod = (st.pod || 0) + (((c.moving || (t > 2.0 && t < 4.5)) ? 1 : 0) - st.pod) * k(3); L.pod = st.pod; L.pod0 = L.pod1 = clamp(0.2 + 0.8 * st.pod, 0, 1) * ringOn;
      const burst = t > 2.0 && t < 3.0 ? Math.sin((t - 2.0) * Math.PI) : 0;
      L.shield = burst * 0.8 + (c.moving ? 0.05 + 0.3 * sstep(0.3, 1, r) * (0.8 + 0.2 * Math.sin(t * 9)) : 0.06 + 0.03 * Math.sin(t * 1.3)) * ringOn;
      L.ring = ringOn; L.radS = ringOn * (1.2 + 2.5 * r); L.rad = ringOn * (0.6 + 0.4 * pulse(t, 1.4, 3));
      L.jet = clamp(0.15 + (c.moving ? 0.35 + 0.5 * r : 0) + (t > 1.2 && t < 1.6 ? 0.5 : 0), 0, 1);
      st.under = (st.under || 0) + ((c.moving ? 0.2 : c.stillT > 0.8 ? 0.75 : 0.35) - st.under) * k(2); L.under = st.under;
    },
  });
  // 빠른 주행 잔상: 마그마 = 불씨(천천히 달려도) · 요새 = 하늘빛 불꽃
  Object.assign(VehFx.TRAIL, { bmagma: { th: 0.22, rate: [8, 22], cols: [0xff6a10, 0xffb040, 0xff3008] }, bastion: { th: 0.45, rate: [16, 36], cols: [0x6ff4ff, 0xffffff, 0x3a9cff] } });
})();
