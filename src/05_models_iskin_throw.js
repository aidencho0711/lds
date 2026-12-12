// ============================================================
// 05_models_iskin_throw.js — v26 투척 무기 스킨 모양 13종 (05_models_iskin.js 의 ISHAPE 에 등록)
//  · 좌표는 기본 모델(05_models.js ITEMB)과 같다: 바닥 가운데 = 원점, 위 +y · 크기·윤곽은 기본과 비슷하게 (날아오는 수류탄을 알아볼 수 있게 — 색과 장식만 다름)
//    세열 r 0.03 (y 0~0.08) · 연막 r 0.03 h 0.11 · 화염병 r 0.033 h 0.24 · 섬광 r 0.026 h 0.105 · 충격 r 0.027 · 자기장 r 0.029 h 0.1
//  · 신관·손잡이(스푼)·고리는 기본과 같은 자리 (손에 쥐는 자리 HOLD_POSE 가 그대로 맞음)
//  · 난수 없이 고정된 숫자로만 만든다
// ============================================================
// 신관 + 스푼 + 고리 (세열·충격: 위 y, 스푼 앞 z) — mats = [신관, 스푼, 고리]
function isFuse(g, K, y, z, mats, ring = 0.011) {
  const { put, CY, BX, TOR } = K;
  put(g, CY(0.011, 0.012, 0.02, 12, 'y'), mats[0], 0, y, 0);
  put(g, BX(0.014, 0.07, 0.005), mats[1], 0, y - 0.03, z, 0.12, 0, 0);
  put(g, TOR(ring, 0.0018, 6, 16), mats[2], 0.018, y + 0.005, 0, 0, Math.PI / 2, 0);
}

// ---------- 세열 수류탄 ----------
// 사막 파인애플: 모래색 몸통에 가로·세로 홈 격자(옛 파인애플 수류탄) · 빛바랜 노란 띠
ISHAPE.f_desert = { item: 'frag', build(g, K) {
  const { put, M, SPH, TOR } = K, sd = M('polymer', 0xb59e78), dk = M('polymer', 0x8f7a56), yl = M('paper', 0xd9b84a);
  const s = SPH(0.0295, 18, 14); s.scale(1, 1.15, 1); put(g, s, sd, 0, 0.035, 0);
  for (let i = 0; i < 5; i++) { const y = 0.012 + i * 0.011, r = Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.035) / 0.034, 2))) * 0.0302; if (r > 0.01) put(g, TOR(r, 0.0016, 4, 20), dk, 0, y, 0, Math.PI / 2, 0, 0); }
  for (let i = 0; i < 6; i++) { const t = TOR(0.0305, 0.0015, 4, 22, Math.PI); t.scale(1, 1.15, 1); put(g, t, dk, 0, 0.035, 0, 0, i / 6 * Math.PI, Math.PI / 2); }
  put(g, TOR(0.0308, 0.0032, 6, 24), yl, 0, 0.044, 0, Math.PI / 2, 0, 0);
  isFuse(g, K, 0.075, 0.033, [M('gunmetal', 0x6a6248), M('gunmetal', 0x8a8168), M('metal', 0xb8b2a0)]);
} };
// 탄피 장식: 검은 몸통에 녹인 탄피 조각(놋쇠 원통) 열두 개가 박힘 · 놋쇠 신관·스푼
ISHAPE.f_brass = { item: 'frag', trail: [0xffd27a, 0xd9a441], spark: 0xfff2c0, tail: 0.06, toss: { c: [0xffd27a, 0xd9a441, 0xfff2c0], n: 10, flash: 0xffc84a }, build(g, K) {
  const { put, M, SPH, CY, TOR } = K, bk = M('polymer', 0x1c1d1f), br = M('brass', 0xd9a441), dbr = M('brass', 0x9a7428);
  const s = SPH(0.03, 18, 14); s.scale(1, 1.15, 1); put(g, s, bk, 0, 0.035, 0);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 12; i++) {
    const a = i * 2.39996, yy = -0.8 + (i % 6) / 5 * 1.5, rr = Math.sqrt(1 - yy * yy), n = new THREE.Vector3(Math.cos(a) * rr, yy * 1.15, Math.sin(a) * rr).normalize();
    const o = put(g, CY(0.0045, 0.0045, 0.012, 10, 'y'), i % 3 ? br : dbr, n.x * 0.029, 0.035 + n.y * 0.033, n.z * 0.029); o.quaternion.setFromUnitVectors(up, n);
  }
  put(g, TOR(0.0305, 0.002, 6, 24), br, 0, 0.035, 0, Math.PI / 2, 0, 0);
  isFuse(g, K, 0.075, 0.033, [br, dbr, M('brass', 0xf0c45a)]);
} };
// 폭풍 씨앗: 짙은 회색 쇠 창(가로 고리 둘 · 세로 갈비 넷) 사이로 유리 속 구름 한 점이 보임 · 신관에 청백 빛 띠
ISHAPE.f_seed = { item: 'frag', trail: [0x9fe8ff, 0xdff4ff], spark: 0xffffff, tail: 0.085, toss: { c: [0x9fe8ff, 0xdff4ff, 0xffffff], n: 10, flash: 0xbfe6ff }, burst: { c: 0x9fd8ff, c2: 0xe8f6ff, n: 10, r: 2.2 }, build(g, K) {
  const { put, M, SPH, TOR, glow, glass } = K, st = M('gunmetal', 0x454b53), lt = M('metal', 0x8a939e);
  put(g, SPH(0.0175, 12, 10), glow(0xcfe8ff), 0, 0.036, 0); put(g, SPH(0.012, 10, 8), glow(0xf4fbff), 0.009, 0.042, 0.004); put(g, SPH(0.011, 10, 8), glow(0xa9d8ff), -0.008, 0.03, -0.004);
  const gl = SPH(0.0285, 18, 14); gl.scale(1, 1.15, 1); put(g, gl, glass, 0, 0.035, 0);
  for (const y of [0.016, 0.054]) put(g, TOR(y < 0.03 ? 0.024 : 0.025, 0.0032, 6, 24), st, 0, y, 0, Math.PI / 2, 0, 0);
  for (let i = 0; i < 4; i++) { const t = TOR(0.0295, 0.0028, 5, 20, Math.PI); t.scale(1, 1.15, 1); put(g, t, st, 0, 0.035, 0, 0, i / 4 * Math.PI, Math.PI / 2); }
  put(g, SPH(0.012, 10, 6, 0, Math.PI / 2), st, 0, 0.003, 0, Math.PI);
  isFuse(g, K, 0.075, 0.033, [st, lt, lt]);
  put(g, TOR(0.0122, 0.0016, 6, 16), glow(0x9fe8ff), 0, 0.072, 0, Math.PI / 2, 0, 0);
} };
// 뇌운 코어(울트라레어): 유리 구슬 속 먹구름이 천천히 돌고 번개가 번쩍임 · 쇠 고리 두 개가 구슬을 감쌈 · 바깥 고리 = 핀(비틀어 뺌)
//  채널: 0 고리 빼기(위로) · 1 번개 번쩍(크게) · 2 고리 비틀기 · 3 고리 숨김(빠진 뒤)
ISHAPE.f_core = { item: 'frag', trail: [0x9fe8ff, 0xe8f6ff, 0x6fc0ff], spark: 0xffffff, tail: 0.1, toss: { c: [0x6fc0ff, 0xe8f6ff, 0x9fe8ff], n: 14, flash: 0x8fd0ff }, burst: { c: 0x9fd8ff, c2: 0xffffff, n: 16, r: 2.8, flash: 0xbfe6ff, scorch: 0x1a1c22 }, parts: {
  body: { build(g, K) {
    const { put, M, SPH, TOR, CY, glass, glow } = K, st = M('gunmetal', 0x3a4048), cu = M('brass', 0xb87333);
    const gl = SPH(0.031, 20, 16); gl.scale(1, 1.08, 1); put(g, gl, glass, 0, 0.036, 0);
    put(g, TOR(0.0312, 0.0034, 6, 28), st, 0, 0.036, 0, Math.PI / 2, 0, 0);
    put(g, TOR(0.0318, 0.0026, 6, 28), st, 0, 0.036, 0, 0, 0, 0);
    for (const s of [-1, 1]) put(g, SPH(0.004, 8, 6), cu, s * 0.0315, 0.036, 0);
    put(g, CY(0.014, 0.017, 0.008, 16, 'y'), st, 0, 0.003, 0); put(g, TOR(0.0145, 0.0018, 6, 18), glow(0x6fc0ff), 0, 0.006, 0, Math.PI / 2, 0, 0);
    put(g, CY(0.0105, 0.013, 0.014, 14, 'y'), st, 0, 0.073, 0); put(g, TOR(0.011, 0.0015, 6, 16), glow(0x9fe8ff), 0, 0.077, 0, Math.PI / 2, 0, 0);
    put(g, K.BX(0.013, 0.062, 0.0045), cu, 0, 0.046, 0.034, 0.1, 0, 0);
  } },
  cloud: { at: [0, 0.036, 0], spin: ['y', 0.7], build(g, K) {
    const { put, M, SPH } = K, c1 = M('cloth', 0x3a4048), c2 = M('cloth', 0x2a2f36), c3 = M('cloth', 0x55606c);
    put(g, SPH(0.014, 10, 8), c1, 0, 0.003, 0); put(g, SPH(0.011, 10, 8), c2, 0.011, -0.002, 0.004); put(g, SPH(0.01, 10, 8), c3, -0.01, 0.002, -0.005); put(g, SPH(0.009, 10, 8), c1, 0.002, 0.008, 0.011); put(g, SPH(0.0085, 10, 8), c2, -0.004, -0.006, -0.012);
  } },
  boltF: { at: [0, 0.036, 0], ch: 1, mode: 'scale', build() {} },
  bolt: { parent: 'boltF', pulse: [23, 0.7, 1.15], build(g, K) {
    const { glow, tubeAlong, put } = K, c = glow(0xcfeeff);
    put(g, tubeAlong([[0.0, 0.02, 0.003], [0.006, 0.01, 0.0], [-0.003, 0.003, 0.004], [0.007, -0.008, 0.0], [0.001, -0.019, 0.003]], 0.0011, 12, 4), c);
    put(g, tubeAlong([[-0.016, 0.012, -0.004], [-0.008, 0.006, 0.002], [-0.012, -0.003, -0.002], [-0.004, -0.012, 0.001]], 0.0009, 10, 4), c);
  } },
  pin: { at: [0.018, 0.08, 0], ch: 0, mode: 'move', v: [0.012, 0.06, 0], build() {} },
  pinR: { parent: 'pin', ch: 2, mode: 'ry', k: 1, build() {} },
  ring: { parent: 'pinR', ch: 3, mode: 'hide', build(g, K) {
    const { put, M, TOR, glow } = K;
    put(g, TOR(0.013, 0.0022, 6, 20), M('metal', 0xa8b0ba), 0, 0, 0, 0, Math.PI / 2, 0);
    put(g, TOR(0.0132, 0.0008, 4, 20), glow(0x9fe8ff), 0, 0, 0, 0, Math.PI / 2, 0);
  } },
} };

// ---------- 연막탄 ----------
ISHAPE.s_moss = { item: 'smoke', smoke: 0xc9d4bf, build(g, K) {
  const { put, M, CY, SPH, TOR } = K, ol = M('polymer', 0x4f5a3a), lt = M('polymer', 0x6f7d52), lf = M('cloth', 0x3d5a2a), lf2 = M('cloth', 0x5f7a3a);
  put(g, CY(0.03, 0.03, 0.11, 18, 'y'), ol, 0, 0.055, 0);
  for (const y of [0.018, 0.092]) put(g, CY(0.0306, 0.0306, 0.012, 18, 'y'), lt, 0, y, 0);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, y = 0.03 + (i % 5) * 0.012, l = SPH(0.009, 8, 6); l.scale(1, 0.25, 0.55); const o = put(g, l, i % 2 ? lf : lf2, Math.cos(a) * 0.0305, y, Math.sin(a) * 0.0305); o.rotation.set(0, -a, 0.7 + (i % 3) * 0.3); }
  put(g, CY(0.012, 0.012, 0.02, 12, 'y'), M('gunmetal', 0x4a4f40), 0, 0.12, 0);
  put(g, K.BX(0.014, 0.08, 0.005), M('gunmetal', 0x5a604a), 0, 0.08, 0.032);
  put(g, TOR(0.011, 0.0018, 6, 16), M('metal', 0xa8a8a2), 0.018, 0.125, 0, 0, Math.PI / 2, 0);
} };
// 스프레이 캔(슈퍼레어): 흰 캔에 분홍·하늘 물감이 흘러내림 · 둥근 어깨 + 분사 꼭지 · 분홍 기가 도는 연기 · 살펴보기 = 흔들어 '딸깍'
ISHAPE.s_spray = { item: 'smoke', smoke: 0xe2d2df, trail: [0xff6fb0, 0x46c8ff], tail: 0.06, toss: { c: [0xff6fb0, 0x46c8ff], n: 10 }, build(g, K) {
  const { put, M, CY, SPH, TOR, lathe } = K, wh = M('alu', 0xe8e4ee), pk = M('polymer', 0xff4f9e), cy = M('polymer', 0x2ec4f0), yl = M('polymer', 0xffd23a), bk = M('polymer', 0x1c1c22);
  put(g, CY(0.03, 0.03, 0.095, 20, 'y'), wh, 0, 0.0475, 0);
  put(g, lathe([[0.03, 0.095], [0.028, 0.104], [0.021, 0.112], [0.012, 0.116], [0, 0.117]], 20), wh);
  put(g, CY(0.0305, 0.0305, 0.016, 20, 'y', true), pk, 0, 0.082, 0);
  for (let i = 0; i < 7; i++) { const a = i * 0.9, L = 0.012 + (i % 3) * 0.01, d = SPH(0.0042, 8, 6); d.scale(1, L / 0.0084, 0.6); const o = put(g, d, i % 2 ? pk : cy, Math.cos(a) * 0.0302, 0.074 - L / 2, Math.sin(a) * 0.0302); o.rotation.y = -a; }
  for (let i = 0; i < 3; i++) { const a = 2 + i * 1.6, s = SPH(0.006, 8, 6); s.scale(0.3, 1, 1); put(g, s, [cy, yl, pk][i], Math.cos(a) * 0.0302, 0.035 + i * 0.01, Math.sin(a) * 0.0302, 0, -a, 0); }
  put(g, TOR(0.0302, 0.0016, 5, 22), bk, 0, 0.004, 0, Math.PI / 2, 0, 0);
  put(g, CY(0.008, 0.009, 0.012, 12, 'y'), bk, 0, 0.122, 0); put(g, CY(0.0025, 0.0025, 0.006, 8, 'z'), bk, 0, 0.124, 0.008);
  put(g, K.BX(0.012, 0.06, 0.004), M('gunmetal', 0x8a8e96), 0, 0.085, 0.0315); put(g, TOR(0.01, 0.0018, 6, 16), pk, 0.016, 0.118, 0, 0, Math.PI / 2, 0);
} };

// ---------- 화염병 ----------
ISHAPE.m_wine = { item: 'molotov', trail: [0xb0103a, 0xff4a7a], spark: 0xffd27a, tail: 0.07, toss: { c: [0xff4a7a, 0xb0103a, 0xffd27a], n: 10, flash: 0xff4a7a }, build(g, K) {
  const { put, M, CY, SPH, lathe } = K, gl = M('metal', 0x1a3320), au = M('brass', 0xd9b453), cr = M('paper', 0xefe6cc), rd = M('cloth', 0x9a1a22), ck = M('wood', 0x8a6238);
  put(g, lathe([[0.031, 0], [0.033, 0.004], [0.033, 0.12], [0.03, 0.135], [0.02, 0.15], [0.0125, 0.165], [0.0115, 0.2], [0.0135, 0.203], [0.0135, 0.208], [0.011, 0.21]], 20), gl);
  put(g, CY(0.0336, 0.0336, 0.045, 20, 'y', true), cr, 0, 0.065, 0); put(g, CY(0.0337, 0.0337, 0.006, 20, 'y', true), au, 0, 0.09, 0); put(g, CY(0.0337, 0.0337, 0.004, 20, 'y', true), au, 0, 0.04, 0);
  put(g, CY(0.0125, 0.012, 0.03, 12, 'y', true), au, 0, 0.19, 0);
  put(g, CY(0.009, 0.01, 0.02, 8, 'y'), ck, 0, 0.212, 0);
  put(g, CY(0.008, 0.011, 0.045, 8, 'y'), rd, 0, 0.226, 0); put(g, K.BX(0.018, 0.055, 0.004), rd, 0.011, 0.205, 0.011, 0.2, 0.5, 0.3);
  put(g, SPH(0.011, 8, 6), M('cloth', 0x2a1210), 0, 0.249, 0);
} };
// 도가니 화염병(울트라레어): 쇠 그물로 감싼 두꺼운 병 속에 주황 쇳물이 출렁 · 목에 쇠 고리와 부싯돌 바퀴 · 심지에 불씨
//  채널: 0 부싯돌 바퀴 돌리기 · 1 쇳물 출렁(기울임) · 2 심지 불꽃(보임) · 3 병 속 쇳물 밝기(크게)
ISHAPE.m_crucible = { item: 'molotov', trail: [0xffa040, 0xff6a1a, 0xffd27a], spark: 0xffe0a0, tail: 0.11, toss: { c: [0xffe0a0, 0xffa040, 0xff6a1a], n: 14, flash: 0xffc060 }, burst: { c: 0xff8a2a, c2: 0xffd27a, n: 14, r: 3.4 }, parts: {
  body: { build(g, K) {
    const { put, M, CY, lathe, rod, TOR, glass } = K, ir = M('gunmetal', 0x26211e), ir2 = M('gunmetal', 0x3a312a);
    put(g, lathe([[0.032, 0], [0.034, 0.004], [0.034, 0.118], [0.03, 0.134], [0.018, 0.152], [0.013, 0.17], [0.013, 0.192], [0, 0.193]], 22), glass);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, b = a + 0.62; rod(g, ir, [Math.cos(a) * 0.0352, 0.006, Math.sin(a) * 0.0352], [Math.cos(b) * 0.0352, 0.116, Math.sin(b) * 0.0352], 0.0013); rod(g, ir, [Math.cos(a) * 0.0352, 0.006, Math.sin(a) * 0.0352], [Math.cos(a - 0.62) * 0.0352, 0.116, Math.sin(a - 0.62) * 0.0352], 0.0013); }
    for (const y of [0.006, 0.06, 0.116]) put(g, TOR(0.0352, 0.0022, 6, 28), ir2, 0, y, 0, Math.PI / 2, 0, 0);
    put(g, CY(0.035, 0.035, 0.006, 22, 'y'), ir2, 0, 0.002, 0);
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; rod(g, ir, [Math.cos(a) * 0.035, 0.116, Math.sin(a) * 0.035], [Math.cos(a) * 0.0175, 0.174, Math.sin(a) * 0.0175], 0.0015); }   // 목까지 오르는 쇠 띠 (투명한 유리 목이 떠 보이지 않게)
    put(g, TOR(0.0222, 0.0018, 6, 20), ir2, 0, 0.148, 0, Math.PI / 2, 0, 0);
    put(g, CY(0.0165, 0.0165, 0.016, 14, 'y'), ir2, 0, 0.18, 0); put(g, TOR(0.0168, 0.0025, 6, 16), ir, 0, 0.188, 0, Math.PI / 2, 0, 0);
    put(g, K.BX(0.006, 0.02, 0.012), ir2, 0.019, 0.196, 0);
    put(g, CY(0.006, 0.0075, 0.03, 8, 'y'), M('cloth', 0x3a2a1c), 0, 0.205, 0);
  } },
  melt: { at: [0, 0.006, 0], ch: 1, mode: 'rz', k: 0.16, build(g, K) {
    const { put, CY, SPH, glow } = K;
    put(g, CY(0.029, 0.031, 0.07, 20, 'y'), glow(0xff7a1a), 0, 0.037, 0); const s = SPH(0.029, 18, 6, 0, Math.PI / 2); s.scale(1, 0.18, 1); put(g, s, glow(0xffc04a), 0, 0.071, 0);
    for (let i = 0; i < 5; i++) put(g, SPH(0.004, 8, 6), glow(0xffe08a), Math.cos(i * 1.3) * 0.02, 0.05 + (i % 3) * 0.008, Math.sin(i * 1.3) * 0.02);
  } },
  meltB: { parent: 'melt', at: [0, 0.04, 0], ch: 3, mode: 'scale', pulse: [2.2, 0.97, 1.03], build() {} },
  wheel: { at: [0.024, 0.198, 0], ch: 0, mode: 'rx', k: 1, build(g, K) {
    const { put, M, CY } = K, st = M('metal', 0x9a948a);
    put(g, CY(0.0065, 0.0065, 0.004, 14, 'x'), st); for (let i = 0; i < 8; i++) put(g, K.BX(0.0046, 0.0012, 0.0012), M('gunmetal', 0x4a4640), 0, Math.cos(i / 8 * TAU) * 0.0066, Math.sin(i / 8 * TAU) * 0.0066, i / 8 * TAU);
  } },
  flame: { at: [0, 0.222, 0], ch: 2, mode: 'show', pulse: [17, 0.85, 1.15], build(g, K) {
    const { put, SPH, glow } = K; const f = SPH(0.009, 10, 8); f.scale(1, 2.2, 1); put(g, f, glow(0xff8a1e), 0, 0.012, 0); const f2 = SPH(0.0055, 8, 6); f2.scale(1, 2, 1); put(g, f2, glow(0xffe6a0), 0, 0.009, 0);
  } },
} };

// ---------- 섬광탄 ----------
ISHAPE.l_chrome = { item: 'flash', build(g, K) {
  const { put, M, CY, TOR } = K, ch = M('metal', 0xdfe4e8), dk = M('polymer', 0x101214);
  put(g, CY(0.026, 0.026, 0.105, 20, 'y'), ch, 0, 0.0525, 0);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + r * 0.5, y = 0.035 + r * 0.04; put(g, K.BX(0.011, 0.018, 0.004), dk, Math.sin(a) * 0.0262, y, Math.cos(a) * 0.0262, 0, a, 0); }
  for (const y of [0.006, 0.099]) put(g, TOR(0.0262, 0.0018, 6, 22), M('metal', 0xf4f6f8), 0, y, 0, Math.PI / 2, 0, 0);
  put(g, CY(0.011, 0.013, 0.02, 12, 'y'), ch, 0, 0.115, 0); put(g, K.BX(0.014, 0.08, 0.005), ch, 0, 0.078, 0.028); put(g, TOR(0.011, 0.0018, 6, 16), M('metal', 0xf4f6f8), 0.018, 0.12, 0, 0, Math.PI / 2, 0);
} };
// 카메라 플래시(슈퍼레어): 검은 손잡이 통 위에 은빛 반사갓과 유리 전구 · 살펴보기 = 들어 올려 '번쩍'(채널 1 필라멘트)
ISHAPE.l_bulb = { item: 'flash', trail: [0xfff6d8, 0xffffff], tail: 0.05, toss: { c: [0xfff6d8, 0xffffff], n: 8 }, burst: { c: 0xfff6d8, c2: 0xffffff, n: 8, r: 1.6 }, parts: {
  body: { build(g, K) {
    const { put, M, CY, lathe, TOR, glass } = K, bk = M('rubber', 0x18181a), sv = M('metal', 0xd8dde2), br = M('brass', 0xc9a24a);
    put(g, CY(0.022, 0.024, 0.066, 18, 'y'), bk, 0, 0.033, 0);
    for (let i = 0; i < 4; i++) put(g, TOR(0.0232, 0.0014, 4, 20), M('polymer', 0x2a2a2e), 0, 0.012 + i * 0.013, 0, Math.PI / 2, 0, 0);
    put(g, lathe([[0.012, 0.066], [0.016, 0.07], [0.026, 0.082], [0.036, 0.096], [0.04, 0.104], [0.0405, 0.106], [0.0385, 0.106], [0.034, 0.098], [0.024, 0.086], [0.014, 0.075], [0.01, 0.072]], 24), sv);
    put(g, CY(0.007, 0.008, 0.01, 12, 'y'), br, 0, 0.077, 0);
    const b = K.SPH(0.012, 14, 12); b.scale(1, 1.25, 1); put(g, b, glass, 0, 0.092, 0);
    put(g, K.BX(0.012, 0.055, 0.005), sv, 0, 0.042, 0.026); put(g, TOR(0.0105, 0.0018, 6, 16), sv, 0.02, 0.068, 0, 0, Math.PI / 2, 0);
  } },
  fil: { at: [0, 0.092, 0], ch: 1, mode: 'show', build(g, K) { const { put, SPH, glow } = K; put(g, SPH(0.0105, 12, 10), glow(0xfff6d8), 0, 0, 0); put(g, SPH(0.022, 12, 10), glow(0xfff0c0), 0, 0.004, 0); } },
} };

// ---------- 충격 수류탄 ----------
// 경고 줄무늬: 노란 몸통에 검은 사선 띠 다섯 · 빨간 신관 캡
ISHAPE.i_hazard = { item: 'impact', trail: [0xffd23a, 0xff8a1a], tail: 0.06, toss: { c: [0xffd23a, 0xff8a1a], n: 10, flash: 0xffc800 }, build(g, K) {
  const { put, M, SPH, TOR, CY } = K, yl = M('polymer', 0xf0c21e), bk = M('polymer', 0x15161a), rd = M('polymer', 0xd42a22);
  const s = SPH(0.0268, 18, 14); s.scale(1, 1.08, 1); put(g, s, yl, 0, 0.03, 0);
  for (let i = 0; i < 5; i++) { const y = 0.012 + i * 0.0085, r = Math.sqrt(Math.max(0, 1 - Math.pow((y - 0.03) / 0.029, 2))) * 0.0272; if (r > 0.006) put(g, TOR(r, 0.0024, 4, 22), bk, 0, y, 0, Math.PI / 2 + 0.45, 0, 0); }
  put(g, CY(0.012, 0.014, 0.016, 12, 'y'), bk, 0, 0.066, 0);
  put(g, SPH(0.014, 12, 8, 0, Math.PI / 2), rd, 0, 0.074, 0);
  put(g, K.BX(0.012, 0.055, 0.005), bk, 0, 0.045, 0.029, 0.15, 0, 0); put(g, TOR(0.01, 0.0017, 6, 16), M('metal', 0xa8a8a2), 0.017, 0.07, 0, 0, Math.PI / 2, 0);
} };
// 망치 머리(슈퍼레어): 팔각으로 깎은 무쇠 망치 머리 + 주황으로 달아오른 신관 · 불똥 꼬리 · 살펴보기 = 던졌다 받기
ISHAPE.i_hammer = { item: 'impact', trail: [0xff8a2a, 0xffc060], spark: 0xffe0a0, tail: 0.08, toss: { c: [0xffe0a0, 0xff8a2a], n: 10, flash: 0xffb060 }, burst: { c: 0xff8a2a, c2: 0xffd27a, n: 10, r: 2.2 }, build(g, K) {
  const { put, M, CY, SPH, TOR, glow } = K, ir = M('gunmetal', 0x2e2a27), ir2 = M('gunmetal', 0x4a433c), lt = M('cloth', 0x5a3a22);
  put(g, CY(0.022, 0.022, 0.062, 8, 'x'), ir, 0, 0.03, 0, Math.PI / 8, 0, 0);
  for (const s of [-1, 1]) { put(g, CY(0.0235, 0.0235, 0.006, 8, 'x'), ir2, s * 0.028, 0.03, 0, Math.PI / 8, 0, 0); put(g, CY(0.017, 0.0215, 0.004, 8, 'x'), ir, s * 0.0325, 0.03, 0, Math.PI / 8, 0, 0); }
  put(g, CY(0.0105, 0.0105, 0.04, 8, 'y'), ir2, 0, 0.03, 0);
  for (let i = 0; i < 3; i++) put(g, TOR(0.0112, 0.0015, 4, 12), lt, 0, 0.008 + i * 0.004, 0, Math.PI / 2, 0, 0);
  put(g, CY(0.011, 0.013, 0.014, 12, 'y'), ir, 0, 0.058, 0);
  put(g, SPH(0.0125, 12, 8, 0, Math.PI / 2), glow(0xff7a1a), 0, 0.065, 0); put(g, TOR(0.0128, 0.0014, 5, 14), glow(0xffd27a), 0, 0.066, 0, Math.PI / 2, 0, 0);
  put(g, K.BX(0.011, 0.05, 0.005), ir2, 0, 0.042, 0.024, 0.15, 0, 0); put(g, TOR(0.0095, 0.0017, 6, 16), M('metal', 0x9a948a), 0.016, 0.066, 0, 0, Math.PI / 2, 0);
} };

// ---------- 자기장 수류탄 ----------
// 공명기: 투명 몸통 안에서 기울기가 다른 빛 고리 셋이 따로 돎 · 남색 금속 마개 위아래
ISHAPE.z_reson = { item: 'zonegren', trail: [0x8a5cff, 0xd0b8ff], spark: 0x7ae0ff, tail: 0.06, toss: { c: [0x8a5cff, 0xd0b8ff, 0x7ae0ff], n: 12, flash: 0xb08cff }, parts: {
  body: { build(g, K) {
    const { put, M, CY, TOR, glass, glow } = K, nv = M('anod', 0x1c2a44), lt = M('metal', 0x9fb4cc);
    put(g, CY(0.0285, 0.0285, 0.074, 22, 'y', true), glass, 0, 0.05, 0);
    for (const [y, h] of [[0.007, 0.014], [0.093, 0.014]]) { put(g, CY(0.0295, 0.0295, h, 22, 'y'), nv, 0, y, 0); put(g, TOR(0.0297, 0.0016, 5, 22), glow(0x6fd2ff), 0, y + (y < 0.05 ? h / 2 : -h / 2), 0, Math.PI / 2, 0, 0); }
    put(g, CY(0.004, 0.004, 0.074, 8, 'y'), glow(0xdff6ff), 0, 0.05, 0);
    put(g, CY(0.012, 0.014, 0.022, 12, 'y'), nv, 0, 0.111, 0); put(g, K.BX(0.014, 0.075, 0.005), lt, 0, 0.075, 0.031); put(g, TOR(0.011, 0.0018, 6, 16), lt, 0.018, 0.118, 0, 0, Math.PI / 2, 0);
  } },
  r1: { at: [0, 0.05, 0], spin: ['y', 2.1], build(g, K) { K.put(g, K.TOR(0.02, 0.0016, 5, 24), K.glow(0x6fd2ff), 0, 0, 0, Math.PI / 2 + 0.5, 0, 0); } },
  r2: { at: [0, 0.05, 0], spin: ['y', -1.5], build(g, K) { K.put(g, K.TOR(0.016, 0.0014, 5, 22), K.glow(0xa98bff), 0, 0, 0, Math.PI / 2 - 0.7, 0, 0); } },
  r3: { at: [0, 0.05, 0], spin: ['y', 3.2], build(g, K) { K.put(g, K.TOR(0.012, 0.0013, 5, 20), K.glow(0xdff6ff), 0, 0, 0, 0.3, 0, 0); } },
} };
