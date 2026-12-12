// ============================================================
// 05_models_iskin_s2.js — v29 배틀패스 시즌 2 「AFTERGLOW · 잔광」 투척·회복 스킨 모양 4종 (패스 전용 · 04_skins_s2.js)
//  · 해가 지평선 아래로 넘어간 뒤의 하늘: 주황 → 장밋빛 → 보라 → 남색 띠 · 금빛 해 원반 · 가는 지평선 빛줄
//  · v29 두 투척 스킨(초희귀)은 던질 때(toss — 손을 떠나는 자리에 노을 불똥 고리 · 반짝 소리)와 터질 때(burst — 땅에 지는 해 원반 · 햇살 · 퍼지는 노을 고리 · 떠오르는 첫 별 · 화음) 효과가 있다 (05_models_iskin.js ItemFx)
//  · 좌표·크기는 기본 모델과 같다 (05_models_iskin_throw.js / _heal.js 머리말) — 모양·색·꼬리·터질 때 장식·회복 효과 색만
// ============================================================
const S2_SKY = [0xffb45a, 0xff8a3d, 0xe0457b, 0x9a3f9a, 0x6b3fa0, 0x2c2150];   // 위 → 아래가 아니라 지평선(밝음) → 밤(어두움)
// 세로 원통에 노을 띠를 쌓는다 (y0 아래 → y1 위로 갈수록 밤) — r 반지름, n 띠 수
function s2Bands(g, K, r, y0, y1, seg, rev) {
  const { put, M, CY } = K, n = S2_SKY.length, h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) put(g, CY(r, r, h * 1.01, seg, 'y', true), M('polymer', S2_SKY[rev ? n - 1 - i : i]), 0, y0 + h * (i + 0.5), 0);
}

// ---------- 세열 수류탄: 석양 구슬 ----------
//  남색 구슬 아래쪽에 노을 띠가 차오름 · 가운데 금빛 지평선 고리 · 신관 위에 작은 해 원반
ISHAPE.f_dusk = { item: 'frag', trail: [0xff8a3d, 0xe0457b, 0xffb45a], spark: 0xffd27a, tail: 0.075,
  toss: { c: [0xffd27a, 0xff8a3d, 0xe0457b], n: 12, flash: 0xffb45a, dusk: 1 },
  // 터질 때: 땅에 지는 해(금빛 → 장밋빛 → 보라로 식음) · 햇살 열 줄 · 노을 고리 두 겹 · 떠오르는 첫 별
  burst: { c: 0xff8a3d, c2: 0xffd27a, n: 14, r: 2.4, flash: 0xffb45a, sun: { c: 0xffc35a, c2: 0x6b3fa0, r: 2.6, life: 1.6 }, rays: { c: 0xffd27a, c2: 0xe0457b, n: 10, len: 4.2, life: 1.3 }, ring: { c: 0xff8a3d, c2: 0x6b3fa0, r: 5.5, life: 1.1, n: 2 }, stars: { c: [0xfff2d0, 0xffd27a], n: 10, r: 3, h: 2.2 } }, build(g, K) {
  const { put, M, SPH, TOR, glow } = K, nt = M('polymer', 0x1b1530), au = M('brass', 0xffc35a);
  const s = SPH(0.0296, 20, 16); s.scale(1, 1.15, 1); put(g, s, nt, 0, 0.035, 0);
  // 아래 반구를 덮는 띠: 지평선(가운데)이 가장 밝고 바닥으로 갈수록 보라
  for (let i = 0; i < 5; i++) {
    const y = 0.034 - i * 0.0062, r = Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.035) / 0.034, 2))) * 0.0302;
    if (r > 0.008) put(g, TOR(r, 0.0031, 6, 24), M('polymer', S2_SKY[Math.min(5, i + 1)]), 0, y, 0, Math.PI / 2, 0, 0);
  }
  put(g, TOR(0.0306, 0.0016, 6, 28), glow(0xffd27a), 0, 0.0365, 0, Math.PI / 2, 0, 0);   // 지평선 빛줄
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.4, y = 0.05 + (i % 3) * 0.007, rr = Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.035) / 0.034, 2))) * 0.0303; put(g, SPH(0.0016, 6, 4), glow(0xfff2d0), Math.cos(a) * rr, y, Math.sin(a) * rr); }   // 첫 별
  isFuse(g, K, 0.075, 0.033, [M('gunmetal', 0x2a2238), au, au]);
  put(g, K.CY(0.0085, 0.0085, 0.002, 16, 'z'), glow(0xffa24a), 0, 0.075, 0.0115);   // 해 원반(신관 앞)
} };

// ---------- 연막탄: 보랏빛 저녁 ----------
//  아래는 주황 지평선, 위로 갈수록 남색 밤 · 금빛 반쪽 해 문양 · 장밋빛이 도는 보라 연기
ISHAPE.s_dusk = { item: 'smoke', smoke: 0xd8bfd8, trail: [0xe0457b, 0x6b3fa0, 0xff8a3d], spark: 0xffd27a, tail: 0.06,
  toss: { c: [0xe0457b, 0x9a3f9a, 0xffd27a], n: 10, flash: 0xe0457b, dusk: 1 },
  // 터질 때: 연기 둘레로 퍼지는 금빛 지평선 고리 · 장밋빛 불티 · 연기 속에서 천천히 떠오르는 별 (연기 짙기·크기·시간은 그대로)
  burst: { c: 0xe0457b, c2: 0xffb45a, n: 10, r: 2.0, ring: { c: 0xffd27a, c2: 0x6b3fa0, r: 6.5, life: 1.6, n: 3 }, stars: { c: [0xfff2d0, 0xffd27a, 0xe8b8ff], n: 14, r: 3.2, h: 2.8 } }, build(g, K) {
  const { put, M, CY, TOR, glow } = K, nt = M('polymer', 0x1b1530), au = M('brass', 0xffc35a);
  s2Bands(g, K, 0.03, 0.006, 0.104, 20);
  for (const y of [0.004, 0.106]) put(g, CY(0.0308, 0.0308, 0.008, 20, 'y'), nt, 0, y, 0);
  put(g, TOR(0.0306, 0.0013, 6, 28), glow(0xffd27a), 0, 0.0225, 0, Math.PI / 2, 0, 0);
  // 반쪽 해: 앞면에 붙은 반원판 + 햇살 다섯
  const sun = new THREE.CylinderGeometry(0.012, 0.012, 0.002, 20, 1, false, Math.PI / 2, Math.PI); sun.rotateX(Math.PI / 2); put(g, sun, glow(0xffb45a), 0, 0.0235, 0.0305);
  for (let i = 0; i < 5; i++) { const a = 0.35 + i * 0.6; put(g, K.BX(0.0018, 0.008, 0.0015), au, Math.cos(a) * 0.018, 0.0235 + Math.sin(a) * 0.018, 0.0306, 0, 0, a - Math.PI / 2); }
  put(g, CY(0.012, 0.012, 0.02, 12, 'y'), M('gunmetal', 0x2a2238), 0, 0.12, 0);
  put(g, K.BX(0.014, 0.08, 0.005), au, 0, 0.08, 0.032);
  put(g, TOR(0.011, 0.0018, 6, 16), au, 0.018, 0.125, 0, 0, Math.PI / 2, 0);
} };

// ---------- 에너지 드링크: 노을 에이드 ----------
//  노을 띠 캔 · 지평선에 빛줄 · 금빛 뚜껑 · 회복 완료 = 주황 빛
ISHAPE.d_dusk = { item: 'drink', heal: 0xff9a4a, build(g, K) {
  const { put, M, CY, RB, TOR, glow } = K, al = M('alu', 0xd9c7b0), au = M('brass', 0xffc35a);
  s2Bands(g, K, 0.033, 0.007, 0.117, 24, true);
  put(g, CY(0.03, 0.033, 0.008, 24, 'y'), au, 0, 0.121, 0); put(g, CY(0.033, 0.03, 0.006, 24, 'y'), al, 0, 0.004, 0);
  put(g, RB(0.012, 0.002, 0.022, 0.004, 0.0008), al, 0, 0.1255, 0.006);
  put(g, TOR(0.0334, 0.0012, 6, 30), glow(0xffd27a), 0, 0.044, 0, Math.PI / 2, 0, 0);
  put(g, CY(0.011, 0.011, 0.0015, 20, 'z'), glow(0xffd27a), 0, 0.05, 0.0334);   // 지평선에 걸린 해
} };

// ---------- 구급상자: 저녁 왕진 가방 ----------
//  남색 가죽 왕진 가방 · 주황→보라 띠 · 금빛 해 문양 십자 · 놋쇠 걸쇠와 손잡이 · 회복 완료 = 장밋빛
ISHAPE.a_dusk = { item: 'firstaid', heal: 0xff7aa0, build(g, K) {
  const { put, M, RB, BX, CY, TOR, glow } = K, nt = M('cloth', 0x1f1836), dk = M('cloth', 0x140f24), au = M('brass', 0xffc35a);
  put(g, RB(0.24, 0.1, 0.17, 0.035, 0.02), nt, 0, 0.05, 0);
  put(g, RB(0.244, 0.008, 0.174, 0.03, 0.003), dk, 0, 0.05, 0);
  for (let i = 0; i < 4; i++) put(g, BX(0.241, 0.0075, 0.171), M('cloth', S2_SKY[i + 1]), 0, 0.0125 + i * 0.0075, 0);   // 아래 노을 띠
  put(g, BX(0.242, 0.0016, 0.172), glow(0xffd27a), 0, 0.0425, 0);
  put(g, CY(0.026, 0.026, 0.003, 24, 'y'), au, 0, 0.1015, 0.015); put(g, CY(0.021, 0.021, 0.0035, 24, 'y'), glow(0xffa24a), 0, 0.1022, 0.015);
  put(g, BX(0.03, 0.004, 0.009), M('polymer', 0xfff2d0), 0, 0.104, 0.015); put(g, BX(0.009, 0.004, 0.03), M('polymer', 0xfff2d0), 0, 0.104, 0.015);
  put(g, TOR(0.03, 0.004, 6, 14, Math.PI), au, 0, 0.1, -0.055);
  for (const x of [-0.07, 0.07]) put(g, BX(0.02, 0.022, 0.006), au, x, 0.078, 0.087);
} };
