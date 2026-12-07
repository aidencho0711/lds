// ============================================================
// 05_models_iskin_heal.js — v26 회복 아이템 스킨 모양 12종 (05_models_iskin.js 의 ISHAPE 에 등록)
//  · 좌표는 기본 모델과 같다: 붕대 = 손에 드는 롤(04_motion.js heldModel — 가운데 원점, 축 x) · 구급상자 0.24×0.1×0.17 · 의료 키트 0.34×0.12×0.25
//    (바닥 가운데 원점, 위 +y, 뚜껑 경첩은 뒤 -z) · 에너지 드링크 r 0.033 h 0.125 · 진통제 r 0.026 h 0.08
//  · 사용 시간·회복량은 기본 그대로 — 모양 · 진열대 살펴보기(부품) · 회복 완료 효과(heal 색)만
// ============================================================
// 붕대 롤 (축 x, 가운데 원점) — mats = [감긴 천, 심, 풀린 끝]
function isRoll(g, K, mats) {
  const { put, CY, BX } = K;
  put(g, CY(0.03, 0.03, 0.07, 20, 'x'), mats[0]);
  for (const s of [-1, 1]) put(g, CY(0.011, 0.011, 0.0015, 14, 'x'), mats[1], s * 0.0352, 0, 0);
  put(g, BX(0.064, 0.003, 0.045), mats[2], 0, -0.0295, 0.03);
}

// ---------- 붕대 ----------
ISHAPE.b_camo = { item: 'bandage', build(g, K) {
  const { put, M, CY } = K, c = [M('cloth', 0x8a7f5a), M('cloth', 0x5f5a3c), M('cloth', 0xa8996c), M('cloth', 0x3e3f2a)];
  isRoll(g, K, [c[0], M('paper', 0xd8d0b8), c[0]]);
  for (let i = 0; i < 7; i++) put(g, CY(0.0302, 0.0302, 0.006 + (i % 3) * 0.003, 20, 'x', true), c[1 + (i % 3)], -0.03 + i * 0.0095, 0, 0, (i * 0.9) % TAU);
  for (let i = 0; i < 4; i++) put(g, K.BX(0.012 + (i % 2) * 0.008, 0.0035, 0.012), c[1 + (i % 3)], -0.02 + i * 0.013, -0.0302, 0.016 + (i % 3) * 0.012);
} };
ISHAPE.b_dots = { item: 'bandage', build(g, K) {
  const { put, M, SPH } = K, wh = M('cloth', 0xf4f0ea), rd = M('polymer', 0xd8343a);
  isRoll(g, K, [wh, rd, wh]);
  const C = [0xff6f9e, 0x46c8ff, 0xffd23a, 0x6fdc7a, 0xa98bff];
  for (let i = 0; i < 40; i++) { const a = i * 2.39996, x = -0.03 + (i % 7) * 0.01; const d = SPH(0.0055, 8, 6); d.scale(1, 0.3, 1); const o = put(g, d, M('polymer', C[i % 5]), x, Math.cos(a) * 0.0301, Math.sin(a) * 0.0301); o.rotation.x = a + Math.PI / 2; }
  for (let i = 0; i < 4; i++) put(g, SPH(0.004, 8, 6), M('polymer', C[(i + 2) % 5]), -0.02 + i * 0.014, -0.0315, 0.016 + i * 0.008);
} };

// ---------- 구급상자 ----------
// 야전 가방: 올리브 천 가방 · 흰 띠와 십자 · 지퍼 · 손잡이
ISHAPE.a_field = { item: 'firstaid', build(g, K) {
  const { put, M, RB, BX } = K, ol = M('cloth', 0x4f5638), dk = M('cloth', 0x353a24), wh = M('cloth', 0xece6d6), rd = M('cloth', 0xb02a2a);
  put(g, RB(0.24, 0.1, 0.17, 0.035, 0.02), ol, 0, 0.05, 0);
  put(g, RB(0.244, 0.008, 0.174, 0.03, 0.003), dk, 0, 0.05, 0);
  put(g, BX(0.03, 0.002, 0.172), wh, 0, 0.1005, 0); put(g, BX(0.03, 0.098, 0.002), wh, 0, 0.05, 0.0858);
  put(g, BX(0.05, 0.003, 0.014), rd, 0, 0.1015, 0.02); put(g, BX(0.014, 0.003, 0.05), rd, 0, 0.1015, 0.02);
  put(g, RB(0.07, 0.012, 0.02, 0.005), dk, 0, 0.104, -0.06); put(g, BX(0.012, 0.006, 0.026), M('metal', 0x8a8a86), 0.11, 0.057, 0.08);
} };
// 구름 가방(슈퍼레어): 하늘색 방수 가방 · 위에 흰 구름 덩이 · 뒤 경첩 덮개 — 진열대에서 덮개가 열리며 안쪽에 작은 전기
//  채널: 0 덮개 열기 · 1 전기 번쩍
ISHAPE.a_cloud = { item: 'firstaid', heal: 0x9fd8ff, parts: {
  body: { build(g, K) {
    const { put, M, RB, BX } = K, bl = M('polymer', 0x6fa8d8), dk = M('polymer', 0x3a6a96), wh = M('cloth', 0xf4f8fb);
    put(g, RB(0.24, 0.08, 0.17, 0.035, 0.02), bl, 0, 0.04, 0); put(g, RB(0.244, 0.008, 0.174, 0.03, 0.003), dk, 0, 0.078, 0);
    put(g, RB(0.2, 0.004, 0.13, 0.02, 0.001), M('cloth', 0x1e2a36), 0, 0.0765, 0);
    put(g, BX(0.012, 0.006, 0.026), M('metal', 0xc8d0d8), 0.11, 0.05, 0.08); put(g, BX(0.03, 0.06, 0.004), wh, 0, 0.04, 0.0858);
  } },
  lid: { at: [0, 0.079, -0.083], ch: 0, mode: 'rx', k: -1.9, build(g, K) {
    const { put, M, RB, SPH } = K, bl = M('polymer', 0x7fb8e6), wh = M('cloth', 0xf4f8fb);
    put(g, RB(0.24, 0.022, 0.17, 0.035, 0.008), bl, 0, 0.011, 0.083);
    for (const [x, z, r] of [[-0.05, 0.08, 0.026], [-0.015, 0.09, 0.032], [0.025, 0.08, 0.028], [0.058, 0.09, 0.02], [0.0, 0.06, 0.022]]) { const s = SPH(r, 12, 8, 0, Math.PI / 2); s.scale(1, 0.85, 0.85); put(g, s, wh, x, 0.02, z); }
    put(g, RB(0.07, 0.012, 0.02, 0.005), M('polymer', 0x3a6a96), 0, 0.026, 0.02);
  } },
  arc: { at: [0, 0.07, 0], ch: 1, mode: 'show', build(g, K) { const { put, tubeAlong, glow } = K; put(g, tubeAlong([[-0.06, 0, 0.01], [-0.03, 0.012, -0.01], [0, 0.002, 0.012], [0.03, 0.014, -0.006], [0.06, 0.003, 0.008]], 0.0018, 16, 4), glow(0xcfeeff)); } },
} };
// 피뢰 응급함(울트라레어): 짙은 금속 응급함 · 청백 빛 이음매 · 뚜껑 위 피뢰침 손잡이 · 걸쇠 둘 · 안에서 충전 패드가 나옴
//  채널: 0 뚜껑 열기 · 1 걸쇠 튕기기 · 2 패드 꺼내기(위·오른쪽) · 3 패드 충전(빛 커짐 · 0~1)
ISHAPE.a_rod = { item: 'firstaid', heal: 0x9fe8ff, parts: {
  body: { build(g, K) {
    const { put, M, RB, BX, glow } = K, st = M('gunmetal', 0x4a525c), dk = M('gunmetal', 0x2a3038);
    put(g, RB(0.24, 0.075, 0.17, 0.02, 0.006), st, 0, 0.0375, 0);
    put(g, RB(0.244, 0.004, 0.174, 0.02, 0.0015), glow(0x7fd0ff), 0, 0.071, 0);   // 이음매 빛 (안쪽은 천이 덮어 테두리만)
    put(g, RB(0.226, 0.004, 0.158, 0.014, 0.0015), M('cloth', 0x15181c), 0, 0.0735, 0);
    for (const x of [-0.08, 0, 0.08]) put(g, BX(0.004, 0.06, 0.172), dk, x, 0.036, 0);
    for (const s of [-1, 1]) put(g, BX(0.03, 0.03, 0.006), dk, s * 0.07, 0.05, 0.0865);
    put(g, K.CY(0.014, 0.014, 0.003, 18, 'z'), glow(0x9fe8ff), 0, 0.038, 0.0862);
  } },
  lid: { at: [0, 0.075, -0.083], ch: 0, mode: 'rx', k: -1.85, build(g, K) {
    const { put, M, RB, rod, CY, SPH, glow } = K, st = M('gunmetal', 0x56606c), cu = M('brass', 0xb87333);
    put(g, RB(0.24, 0.025, 0.17, 0.02, 0.006), st, 0, 0.0125, 0.083);
    for (const s of [-1, 1]) rod(g, cu, [s * 0.05, 0.025, 0.083], [s * 0.035, 0.05, 0.083], 0.004);
    rod(g, cu, [-0.035, 0.05, 0.083], [0.035, 0.05, 0.083], 0.0045);
    put(g, CY(0.004, 0.0015, 0.04, 8, 'y'), M('metal', 0xc8d0d8), 0, 0.07, 0.083); put(g, SPH(0.004, 8, 6), glow(0xcfeeff), 0, 0.091, 0.083);
    for (let i = 0; i < 6; i++) put(g, K.TOR(0.0052, 0.0011, 4, 12), cu, 0, 0.052 + i * 0.0032, 0.083, Math.PI / 2, 0, 0);
  } },
  latchL: { at: [-0.07, 0.068, 0.088], ch: 1, mode: 'rx', k: 1.6, build(g, K) { K.put(g, K.BX(0.024, 0.026, 0.005), K.M('metal', 0x9aa4b0), 0, 0, 0.002); } },
  latchR: { at: [0.07, 0.068, 0.088], ch: 1, mode: 'rx', k: 1.6, build(g, K) { K.put(g, K.BX(0.024, 0.026, 0.005), K.M('metal', 0x9aa4b0), 0, 0, 0.002); } },
  pad: { at: [0.03, 0.05, 0.01], ch: 2, mode: 'move', v: [0.05, 0.11, 0.03], build(g, K) {
    const { put, M, RB, CY, tubeAlong } = K;
    put(g, RB(0.07, 0.012, 0.05, 0.012, 0.003), M('polymer', 0x22272e), 0, 0, 0); put(g, CY(0.017, 0.017, 0.003, 18, 'y'), M('metal', 0xb8c4d0), 0, 0.007, 0);
    put(g, tubeAlong([[-0.035, 0, -0.02], [-0.06, -0.01, -0.03], [-0.07, -0.03, -0.01]], 0.0018, 10, 4), M('rubber', 0x111214));
  } },
  padGlow: { parent: 'pad', at: [0, 0.0085, 0], ch: 3, mode: 'show', build(g, K) { K.put(g, K.CY(0.016, 0.016, 0.002, 18, 'y'), K.glow(0x9fe8ff)); K.put(g, K.TOR(0.02, 0.0015, 5, 20), K.glow(0xdff6ff), 0, 0, 0, Math.PI / 2, 0, 0); } },
} };

// ---------- 의료 키트 ----------
ISHAPE.k_hard = { item: 'medkit', build(g, K) {
  const { put, M, RB, BX } = K, bk = M('polymer', 0x1c1d20), dk = M('polymer', 0x111214), or = M('polymer', 0xe8742a);
  put(g, RB(0.34, 0.12, 0.25, 0.02), bk, 0, 0.06, 0); put(g, RB(0.344, 0.008, 0.254, 0.02, 0.003), dk, 0, 0.078, 0);
  for (let i = 0; i < 5; i++) put(g, BX(0.3, 0.004, 0.006), dk, 0, 0.121, -0.09 + i * 0.045);
  for (const x of [-0.11, 0.11]) put(g, BX(0.045, 0.034, 0.012), or, x, 0.078, 0.128);
  put(g, RB(0.13, 0.016, 0.03, 0.006), or, 0, 0.137, -0.02); for (const x of [-0.055, 0.055]) put(g, BX(0.012, 0.014, 0.02), dk, x, 0.127, -0.02);
  put(g, BX(0.05, 0.003, 0.014), M('polymer', 0xf2f2ee), 0.1, 0.1215, 0.07); put(g, BX(0.014, 0.003, 0.05), M('polymer', 0xf2f2ee), 0.1, 0.1215, 0.07);
} };
// 단조 의료 키트(울트라레어): 그을린 무쇠 공구함 · 뚜껑이 양쪽으로 갈라져 열리고 안의 쟁반이 계단처럼 올라옴 · 주황으로 빛나는 붕대 롤 · 이음매 불씨
//  채널: 0 펼치기(뚜껑 둘이 바깥으로 · 쟁반이 위로) · 1 붕대 롤 꺼내기(보임) · 2 롤 감기(돌림)
ISHAPE.k_forge = { item: 'medkit', heal: 0xffa040, parts: {
  body: { build(g, K) {
    const { put, M, RB, BX, glow } = K, ir = M('gunmetal', 0x2a2522), ir2 = M('gunmetal', 0x3e3530);
    put(g, RB(0.34, 0.1, 0.25, 0.012, 0.004), ir, 0, 0.05, 0);
    for (const z of [-0.126, 0.126]) for (let i = 0; i < 5; i++) put(g, K.SPH(0.0045, 6, 4), ir2, -0.14 + i * 0.07, 0.09, z);
    put(g, BX(0.33, 0.004, 0.252), glow(0xff7a1a), 0, 0.068, 0);
    for (const x of [-0.12, 0.12]) put(g, BX(0.03, 0.05, 0.01), ir2, x, 0.06, 0.128);
    put(g, BX(0.06, 0.04, 0.006), M('brass', 0xb08a3a), 0, 0.05, 0.127);
  } },
  tray: { at: [0, 0.05, 0], ch: 0, mode: 'move', v: [0, 0.07, 0], build(g, K) {
    const { put, M, BX, CY, glow } = K, ir = M('gunmetal', 0x3a322c);
    put(g, BX(0.3, 0.008, 0.21), ir, 0, 0.045, 0); for (const s of [-1, 1]) put(g, BX(0.3, 0.02, 0.006), ir, 0, 0.055, s * 0.105);
    for (let i = 0; i < 4; i++) put(g, CY(0.006, 0.006, 0.05, 8, 'z'), M('metal', 0x9a948a), -0.1 + i * 0.03, 0.054, -0.05);
    put(g, CY(0.012, 0.012, 0.03, 10, 'y'), M('polymer', 0xe8e4dc), 0.08, 0.06, 0.04); put(g, CY(0.0125, 0.0125, 0.008, 10, 'y'), glow(0xff8a2a), 0.08, 0.078, 0.04);
  } },
  lidL: { at: [-0.17, 0.1, 0], ch: 0, mode: 'rz', k: 1.75, build(g, K) {
    const { put, M, RB, BX } = K; put(g, RB(0.17, 0.022, 0.25, 0.012, 0.004), M('gunmetal', 0x2e2824), 0.085, 0.011, 0); put(g, BX(0.06, 0.012, 0.03), M('gunmetal', 0x4a4038), 0.12, 0.028, 0);
  } },
  lidR: { at: [0.17, 0.1, 0], ch: 0, mode: 'rz', k: -1.75, build(g, K) {
    const { put, M, RB, BX } = K; put(g, RB(0.17, 0.022, 0.25, 0.012, 0.004), M('gunmetal', 0x2e2824), -0.085, 0.011, 0); put(g, BX(0.06, 0.012, 0.03), M('gunmetal', 0x4a4038), -0.12, 0.028, 0);
  } },
  roll: { at: [-0.04, 0.165, 0.0], ch: 1, mode: 'show', build() {} },
  rollS: { parent: 'roll', ch: 2, mode: 'rx', k: 1, build(g, K) {
    const { put, CY, glow } = K; put(g, CY(0.03, 0.03, 0.075, 18, 'x'), glow(0xff8a2a)); for (const x of [-0.022, 0.012]) put(g, CY(0.0305, 0.0305, 0.008, 18, 'x', true), glow(0xffd27a), x, 0, 0); put(g, CY(0.01, 0.01, 0.078, 10, 'x'), K.M('paper', 0x3a2a1c));
  } },
} };

// ---------- 에너지 드링크 ----------
ISHAPE.d_lemon = { item: 'drink', build(g, K) {
  const { put, M, CY, RB } = K, yl = M('polymer', 0xf2d21e), al = M('alu', 0xc9cdd2), wh = M('polymer', 0xfaf6e8), gr = M('polymer', 0x4caf50);
  put(g, CY(0.033, 0.033, 0.11, 24, 'y'), yl, 0, 0.062, 0); put(g, CY(0.03, 0.033, 0.008, 24, 'y'), al, 0, 0.121, 0); put(g, CY(0.033, 0.03, 0.006, 24, 'y'), al, 0, 0.004, 0);
  put(g, RB(0.012, 0.002, 0.022, 0.004, 0.0008), al, 0, 0.1255, 0.006);
  for (const a of [0.4, 2.5, 4.6]) { const x = Math.sin(a) * 0.0332, z = Math.cos(a) * 0.0332; put(g, CY(0.014, 0.014, 0.0015, 16, 'z'), wh, x, 0.06, z, 0, a, 0); put(g, CY(0.012, 0.012, 0.0018, 16, 'z'), M('polymer', 0xffe45a), x * 1.003, 0.06, z * 1.003, 0, a, 0); for (let i = 0; i < 6; i++) put(g, K.BX(0.0012, 0.0115, 0.002), wh, x * 1.006, 0.06, z * 1.006, 0, a, i / 6 * Math.PI); }
  put(g, CY(0.0333, 0.0333, 0.008, 24, 'y', true), gr, 0, 0.098, 0);
} };
ISHAPE.d_soda = { item: 'drink', build(g, K) {
  const { put, M, CY, lathe, glass } = K, cap = M('metal', 0xd23a2a);
  put(g, lathe([[0.03, 0], [0.032, 0.006], [0.032, 0.06], [0.028, 0.075], [0.016, 0.098], [0.0125, 0.118], [0.0135, 0.122], [0.012, 0.124]], 20), glass);
  put(g, lathe([[0.029, 0.003], [0.0305, 0.008], [0.0305, 0.058], [0.026, 0.072], [0.016, 0.09], [0, 0.092]], 18), M('polymer', 0x6a2a12));
  put(g, CY(0.0306, 0.0306, 0.026, 20, 'y', true), M('paper', 0xf2e6c8), 0, 0.035, 0); put(g, CY(0.0307, 0.0307, 0.005, 20, 'y', true), M('paper', 0xc83a2a), 0, 0.035, 0);
  put(g, CY(0.0145, 0.0145, 0.006, 18, 'y'), cap, 0, 0.126, 0); for (let i = 0; i < 12; i++) put(g, K.BX(0.003, 0.006, 0.002), cap, Math.sin(i / 12 * TAU) * 0.0148, 0.125, Math.cos(i / 12 * TAU) * 0.0148, 0, i / 12 * TAU, 0);
} };
// 용광 원액(슈퍼레어): 그을린 무쇠 보온병 · 주황으로 빛나는 띠 두 줄 · 돌려 여는 뚜껑 — 진열대에서 뚜껑을 돌려 들어 올리면 김이 남
//  채널: 0 뚜껑 돌리기 · 1 뚜껑 들어 올리기 · 2 김(보임)
ISHAPE.d_ember = { item: 'drink', heal: 0xffa040, parts: {
  body: { build(g, K) {
    const { put, M, CY, TOR, glow } = K, ir = M('gunmetal', 0x2a2624), ir2 = M('gunmetal', 0x433a33);
    put(g, CY(0.031, 0.033, 0.11, 22, 'y'), ir, 0, 0.055, 0);
    for (const y of [0.03, 0.08]) { put(g, TOR(0.0332, 0.0022, 6, 26), glow(0xff8a2a), 0, y, 0, Math.PI / 2, 0, 0); put(g, TOR(0.0336, 0.0012, 4, 26), ir2, 0, y + 0.004, 0, Math.PI / 2, 0, 0); }
    for (let i = 0; i < 4; i++) put(g, K.BX(0.004, 0.034, 0.003), ir2, Math.sin(i / 4 * TAU + 0.4) * 0.0322, 0.055, Math.cos(i / 4 * TAU + 0.4) * 0.0322, 0, i / 4 * TAU + 0.4, 0);
    put(g, CY(0.033, 0.03, 0.006, 22, 'y'), ir2, 0, 0.003, 0);
  } },
  capM: { at: [0, 0.11, 0], ch: 1, mode: 'move', v: [0, 0.035, 0], build() {} },
  cap: { parent: 'capM', ch: 0, mode: 'ry', k: 1, build(g, K) {
    const { put, M, CY, glow } = K; put(g, CY(0.026, 0.028, 0.02, 18, 'y'), M('gunmetal', 0x3a322c), 0, 0.01, 0); for (let i = 0; i < 12; i++) put(g, K.BX(0.003, 0.016, 0.003), M('gunmetal', 0x221e1b), Math.sin(i / 12 * TAU) * 0.0272, 0.01, Math.cos(i / 12 * TAU) * 0.0272, 0, i / 12 * TAU, 0);
    put(g, CY(0.008, 0.008, 0.002, 12, 'y'), glow(0xffa040), 0, 0.0205, 0);
  } },
  steam: { at: [0, 0.125, 0], ch: 2, mode: 'show', pulse: [5, 0.8, 1.2], build(g, K) { const { put, SPH, glow } = K; for (let i = 0; i < 4; i++) { const s = SPH(0.009 + i * 0.002, 8, 6); s.scale(1, 1.3, 1); put(g, s, glow([0xffd2a0, 0xffb070, 0xffe6c8, 0xff9a50][i]), Math.sin(i * 1.7) * 0.006, 0.012 + i * 0.014, Math.cos(i * 1.7) * 0.006); } } },
} };

// ---------- 진통제 ----------
// 알약 케이스: 요일 칸 일곱이 세로로 · 칸마다 다른 색 덮개
ISHAPE.p_week = { item: 'pills', build(g, K) {
  const { put, M, RB } = K, wh = M('polymer', 0xf2efe8), C = [0xff6f6f, 0xffa040, 0xffd23a, 0x6fdc7a, 0x46c8ff, 0x6f7dff, 0xc27aff];
  put(g, RB(0.036, 0.084, 0.026, 0.006, 0.002), wh, 0, 0.042, 0);
  for (let i = 0; i < 7; i++) { put(g, RB(0.03, 0.0095, 0.004, 0.002, 0.0008), M('polymer', C[i]), 0, 0.0065 + i * 0.0115, 0.0135); put(g, K.BX(0.004, 0.003, 0.002), M('polymer', 0xffffff), 0.009, 0.0065 + i * 0.0115, 0.0158); }
} };
// 금고형 약통(슈퍼레어): 짙은 초록 강철 작은 금고 · 앞 다이얼과 손잡이 · 경첩 문 — 진열대에서 다이얼을 돌리고 문을 열면 알약이 빛남
//  채널: 0 다이얼 돌리기 · 1 문 열기 · 2 알약 빛
ISHAPE.p_safe = { item: 'pills', parts: {
  body: { build(g, K) {
    const { put, M, RB, BX } = K, gr = M('gunmetal', 0x2c4a3a), dk = M('gunmetal', 0x1c2a22), br = M('brass', 0xc9a24a);
    put(g, RB(0.05, 0.075, 0.05, 0.006, 0.002), gr, 0, 0.0375, 0);
    put(g, BX(0.044, 0.069, 0.003), dk, 0, 0.0375, 0.0242);
    for (const y of [0.012, 0.063]) put(g, BX(0.004, 0.012, 0.006), br, -0.024, y, 0.022);
    for (let i = 0; i < 3; i++) put(g, K.SPH(0.0045, 8, 6), M('polymer', [0xf2efe8, 0xff6f6f, 0x46c8ff][i]), -0.008 + i * 0.008, 0.02 + (i % 2) * 0.012, 0.012);
  } },
  door: { at: [-0.024, 0.0375, 0.026], ch: 1, mode: 'ry', k: -1.7, build(g, K) {
    const { put, M, RB, CY, BX } = K, gr = M('gunmetal', 0x35584a), br = M('brass', 0xd9b453);
    put(g, RB(0.048, 0.072, 0.006, 0.005, 0.0015), gr, 0.024, 0, 0.003);
    put(g, BX(0.004, 0.02, 0.004), br, 0.04, -0.016, 0.008); put(g, CY(0.0022, 0.0022, 0.012, 8, 'x'), br, 0.035, -0.022, 0.008);
  } },
  dial: { parent: 'door', at: [0.024, 0.008, 0.008], ch: 0, mode: 'rz', k: 1, build(g, K) {
    const { put, M, CY, BX } = K, br = M('brass', 0xd9b453); put(g, CY(0.011, 0.012, 0.005, 20, 'z'), M('metal', 0x9aa4a0)); put(g, CY(0.0045, 0.0045, 0.007, 12, 'z'), br, 0, 0, 0.002);
    for (let i = 0; i < 10; i++) put(g, BX(0.0008, 0.0028, 0.001), M('polymer', 0x111111), Math.sin(i / 10 * TAU) * 0.0095, Math.cos(i / 10 * TAU) * 0.0095, 0.0027, 0, 0, -i / 10 * TAU);
  } },
  glowP: { at: [0, 0.03, 0.01], ch: 2, mode: 'show', build(g, K) { K.put(g, K.SPH(0.016, 10, 8), K.glow(0xfff2c0)); } },
} };
