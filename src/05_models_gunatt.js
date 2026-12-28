// ============================================================
// 05_models_gunatt.js — v45.3 부착물 모양 (총구 · 탄창 · 손잡이 · 개머리판) · 자체 모델링, 게임 에셋 없음
//  · 총구: 제동기 brake · 소음기 supp · 소염기 fhide · 산탄총 초크 choke (원점 = 총구 끝, +z 앞)
//  · 손잡이: 라이트 lgrip · 엄지 tgrip · 하프 hgrip · 틸티드 kgrip · 앵글 agrip (원점 = 아래 레일 면, -y 로 매달림) + 왼손이 감쌀 모양
//  · 탄창: 퀵 드로우 = 그 총의 탄창 바닥에 손가락 고리 (pull — 총마다 탄창 바닥을 재서 맞춤)
//  · 개머리판: 전술 sttac · 중량형 sthvy · 접이식 stfold = 원래 개머리판을 잘라 내고(cutStock) 그 자리에 새로 단다
//              칙패드 cheek · 탄띠 loops = 총(스킨 입힌 모습 포함)의 개머리판 단면을 재서(sections) 그 둘레에 꼭 맞게 감싼다 → 총마다 따로 자리를 잡지 않아도 뜨거나 파고들지 않음
//  · 묶음마다 userData.att(자리) · aid(부착물 id) · noSkin → 고급 스킨 전용 꾸밈(05_models_gunattd.js AttDress)이 aid 로 골라 덧입힌다 · userData.dress = 장식 자리 치수
//  좌표: +z 총구 · +y 위 · -x 오른쪽(배출구) · m 단위 (05_models_gun0.js GK 와 같음)
// ============================================================
const GunAtt = (() => {
  const { A, BX, CY, RB, M } = Models.kit, { MS, det, PX, PZ, PY, LT, rect, slot, seg, screw, pins, qd } = GK, Q = Models.gq;
  const GO = { gun: true }, BK = () => M('polymer', 0x050505);
  const ring = (r, z0, z1) => [[z0, r], [z1, r]];

  // ---------- 총구 ----------
  //  k: 굵기 묶음 — s 기관단총·권총 · r 소총 · x 저격 · g 산탄총 · h 대구경(AMR)
  const MZK = { SMG: 's', PISTOL: 's', AR: 'r', DMR: 'r', SR: 'x', SG: 'g' };
  const muzzleKind = (gid) => (gid === 'amr' ? 'h' : gid === 'win94' ? 'r' : MZK[ITEMS[gid].cls] || 'r');
  const MZS = { s: 0.88, r: 1, x: 1.08, g: 1.12, h: 1.5 };   // 제동기 · 소염기 · 보정기 크기
  const SUP = { s: [0.0165, 0.125], r: [0.0192, 0.165], x: [0.021, 0.195], g: [0.0225, 0.17], h: [0.027, 0.25] };   // 소음기 [반지름, 길이]
  const MZ = {
    // 제동기: 옆으로 크게 뚫린 비스듬한 창 3쌍 + 위쪽 작은 구멍 — 가스를 옆·뒤로 뿜는 네모난 덩어리
    brake(g) {
      const st = MS('gunmetal', 0x33363a, 'mach', 0), sb = MS('gunmetal', 0x2a2c2f, 'park', 0.4), bk = BK();
      A(g, LT([[0, 0], [0, 0.0112], [0.002, 0.0126], [0.0125, 0.0126], [0.0145, 0.0112]], 20), st);
      det(() => A(g, LT(ring(0.0129, 0.0035, 0.011), 20), MS('gunmetal', 0x26282a, 'knurl')));
      const hs = [0.0275, 0.0415, 0.0555].map((z) => [[z - 0.0062, -0.0092, 0.0012], [z + 0.0008, -0.0092, 0.0012], [z + 0.0062, 0.0092, 0.0012], [z - 0.0008, 0.0092, 0.0012]]);
      A(g, PX([[0.0135, -0.0102, 0.002], [0.0195, -0.0146, 0.003], [0.067, -0.0146, 0.002], [0.071, -0.0112, 0.002], [0.071, 0.0112, 0.002], [0.067, 0.0146, 0.002], [0.0195, 0.0146, 0.003], [0.0135, 0.0102, 0.002]], 0.031, 0.0018, { holes: hs, bs: 2 }), sb);
      A(g, CY(0.0062, 0.0062, 0.05, seg(12)), bk, 0, 0, 0.0445);
      A(g, CY(0.0058, 0.0058, 0.0006, seg(14)), bk, 0, 0, 0.0713);
      det(() => { for (const z of [0.0345, 0.0485]) for (const x of [-0.0065, 0.0065]) A(g, CY(0.0019, 0.0019, 0.0006, 10, 'y'), bk, x, 0.0147, z); for (const s of [-1, 1]) screw(g, st, bk, s * 0.0155, 0, 0.0205, 0.0022, 'x', s, true); });
    },
    // 소음기: 매끈한 긴 통 + 마디 홈 + 뒤쪽 널링 고리 + 앞마개
    supp(g, k) {
      const [r, L] = SUP[k], an = MS('anod', 0x1f2124, 'park', 0), dk = MS('anod', 0x17181a, 'park', 0), st = MS('gunmetal', 0x2e3033, 'mach', 0), rb = MS('rubber', 0x131415, 'rub'), n = 24;
      A(g, LT([[0, 0], [0, r * 0.66], [0.002, r * 0.74], [0.0135, r * 0.74], [0.0165, r - 0.002], [0.0195, r], [0.052, r], [0.0535, r - 0.0014], [0.0565, r - 0.0014], [0.058, r], [L - 0.027, r], [L - 0.0255, r - 0.0014], [L - 0.0225, r - 0.0014], [L - 0.021, r], [L - 0.003, r], [L, r - 0.003], [L, 0.0068], [L - 0.005, 0.0056], [L - 0.005, 0]], n), an);
      A(g, CY(0.0056, 0.0056, 0.0004, seg(14)), BK(), 0, 0, L - 0.0047);
      det(() => {
        A(g, LT(ring(r * 0.755, 0.0035, 0.0125), n), MS('gunmetal', 0x26282a, 'knurl'));
        A(g, LT([[0.064, r], [0.0645, r + 0.0009], [L - 0.0335, r + 0.0009], [L - 0.033, r]], n), rb);   // 열 가리개 고무 소매
        A(g, LT(ring(r + 0.0002, 0.0235, 0.0265), n), st); A(g, LT(ring(r + 0.0002, L - 0.0175, L - 0.0155), n), st);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; A(g, CY(0.0014, 0.0014, 0.0006, 8), dk, Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68, L + 0.0002); }
      });
    },
    // 소염기: 앞이 네 갈래로 길게 갈라진 새장
    fhide(g) {
      const st = MS('gunmetal', 0x303336, 'mach', 0), sp = MS('gunmetal', 0x292b2e, 'park', 0), bk = BK(), R = 0.0136, r = 0.0088, z0 = 0.0165, L = 0.0605;
      A(g, LT([[0, 0], [0, 0.011], [0.002, 0.0124], [0.011, 0.0124], [0.0125, 0.0112], [0.0145, 0.0112], [0.0165, R], [0.0215, R], [0.0215, r]], 22), st);
      det(() => { for (const s of [-1, 1]) A(g, BX(0.0008, 0.0125, 0.0075), sp, s * 0.0121, 0, 0.0065); });
      const W = 58 * Math.PI / 180, m = Q.lo ? 2 : 5;
      for (let i = 0; i < 4; i++) {
        const c = Math.PI / 4 + i * Math.PI / 2, P = [];
        for (let k = 0; k <= m; k++) { const a = c - W / 2 + W * k / m; P.push([Math.cos(a) * R, Math.sin(a) * R]); }
        for (let k = m; k >= 0; k--) { const a = c - W / 2 + W * k / m; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
        A(g, PZ(P, L - z0 - 0.003, 0.0007), sp, 0, 0, (L + z0 + 0.003) / 2);
      }
      A(g, CY(r * 0.99, r * 0.99, 0.0006, seg(16)), bk, 0, 0, 0.0222);
    },
    // 산탄총 초크: 총구에 돌려 끼우는 짧은 통 — 널링 고리 · 붉은 띠 · 앞이 조금 좁아지고 앞면에 톱니 홈 (r: 총열 반지름)
    choke(g, r) {
      const st = MS('gunmetal', 0x4a4e52, 'mach', 0), dk = MS('gunmetal', 0x2c2e30, 'knurl'), n = 22, R = r + 0.0016;
      A(g, LT([[-0.006, r * 0.98], [-0.006, R], [0.0135, R], [0.0148, R - 0.001], [0.0335, R - 0.0016], [0.0365, R - 0.0026], [0.0365, R - 0.0054], [0.026, R - 0.0062]], n), st);
      A(g, CY(R - 0.0058, R - 0.0058, 0.0006, seg(16)), BK(), 0, 0, 0.0262);
      A(g, LT(ring(R - 0.0004, 0.0165, 0.0195), n), M('polymer', 0xb2382a));
      det(() => { A(g, LT(ring(R + 0.0004, -0.004, 0.011), n), dk); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; A(g, BX(0.0032, 0.0032, 0.0026), BK(), Math.cos(a) * (R - 0.0038), Math.sin(a) * (R - 0.0038), 0.0356); } });
    },
  };
  // 산탄총마다 초크 자리 [x, y(총열 축), z, 총열 반지름] — 2연장은 둘
  const CHK = {
    s12k: [[0, null, 0, 0.0125]],
    s1897: [[0, null, 0, 0.0118]],
    s686: [[0, 0.048, 0, 0.0108], [0, 0.023, 0, 0.0108]], dbs: [[0, 0.05, 0, 0.0128], [0, 0.02, 0, 0.0128]],   // 2연장은 총열마다 하나
  };
  // 총구 부착물을 달고, 총구가 앞으로 나가는 길이를 돌려줌
  //  host: 붙일 곳 (S686 은 꺾이는 총열 부품)
  function muzzle(cl, id, gid, meta, host) {
    const h = new THREE.Group(); h.userData.noSkin = true; h.userData.att = 'muzzle'; h.userData.aid = id; h.name = 'attMuzzle'; host.add(h);
    const k = muzzleKind(gid);
    if (id === 'choke') {
      const L = CHK[gid] || [[0, null, 0, 0.0125]];
      for (const [x, y, z, r] of L) { const p = new THREE.Group(); (h.userData.dress || (h.userData.dress = { r: [] })).r.push(r); p.position.set(x, y === null ? meta.boreY : y, meta.muzzleZ + z).sub(host.userData.home || _v.set(0, 0, 0)); cl('at:choke:' + r, (g) => MZ.choke(g, r), p); h.add(p); }
      return 0.034;
    }
    h.position.set(0, meta.boreY, meta.muzzleZ);
    if (id === 'supp') { h.userData.dress = { key: k, r: SUP[k][0], L: SUP[k][1] }; cl('at:supp:' + k, (g) => MZ.supp(g, k), h); return SUP[k][1]; }
    const s = MZS[k]; h.scale.setScalar(s); cl('at:' + id, MZ[id], h); return (id === 'brake' ? 0.0705 : 0.06) * s;
  }

  // ---------- 손잡이 ----------
  // 레일 물림쇠: 받침 + 양쪽 턱 + 조임 나사
  const clampOn = (g, l, m, z = 0) => { A(g, RB(0.0262, 0.0082, l, 0.0028), m, 0, -0.0036, z); det(() => { const st = MS('gunmetal', 0x3a3d40, 'mach'), bk = BK(); for (const s of [-1, 1]) A(g, BX(0.0014, 0.005, l * 0.8), m, s * 0.0134, -0.0014, z); A(g, CY(0.0034, 0.0034, 0.003, 12, 'x'), st, 0.0142, -0.0044, z); A(g, CY(0.0016, 0.0016, 0.0004, 6, 'x'), bk, 0.0159, -0.0044, z); }); };
  const GR = {
    // 라이트 그립: 구멍을 숭숭 뚫은 얇은 알루미늄 뼈대
    lgrip(g) {
      const al = MS('anod', 0x63696f, 'park', 0.2), dk = MS('anod', 0x3a3e42, 'park', 0.2), rb = MS('rubber', 0x1b1c1e, 'rub');
      clampOn(g, 0.034, dk);
      A(g, PX([[-0.0165, -0.0075, 0.002], [0.0165, -0.0075, 0.002], [0.0142, -0.026, 0.01], [0.0132, -0.062, 0.008], [0.0152, -0.0705, 0.002], [0.0135, -0.0745, 0.002], [-0.0135, -0.0745, 0.002], [-0.0152, -0.0705, 0.002], [-0.0132, -0.062, 0.008], [-0.0142, -0.026, 0.01]], 0.0175, 0.0024, { bs: 2,
        holes: [-0.0205, -0.0365, -0.0525].map((y) => rect(0, y, 0.0145, 0.0112, 0.0045)) }), al);
      det(() => { for (const y of [-0.0285, -0.0445]) A(g, RB(0.0186, 0.0032, 0.0285, 0.0012), rb, 0, y, 0); });
      A(g, RB(0.0192, 0.0046, 0.0292, 0.0018), rb, 0, -0.0745, 0);
    },
    // 엄지그립: 손바닥만 걸치는 낮은 받침 + 왼쪽 엄지 턱
    tgrip(g) {
      const pb = MS('polymer', 0x232527, 'mold', 0.12), st = MS('polymer', 0x1a1b1d, 'stip', 0.1), rb = MS('rubber', 0x141516, 'rub');
      clampOn(g, 0.05, pb);
      A(g, PX([[-0.028, -0.0068, 0.002], [0.029, -0.0068, 0.002], [0.032, -0.0125, 0.004], [0.017, -0.0185, 0.01], [0.0, -0.031, 0.008], [-0.016, -0.0345, 0.008], [-0.027, -0.0305, 0.006], [-0.03, -0.018, 0.006]], 0.0285, 0.0045, { bs: 3 }), pb);
      A(g, PX([[-0.022, -0.0105, 0.002], [0.014, -0.0105, 0.002], [0.017, -0.0145, 0.002], [-0.02, -0.0185, 0.003], [-0.0245, -0.0155, 0.002]], 0.0075, 0.0018, { bs: 2 }), rb, 0.0172, 0, 0);
      det(() => { for (let i = 0; i < 5; i++) A(g, BX(0.0205, 0.0016, 0.0022), st, 0, -0.0322 + i * 0.0021, -0.0125 + i * 0.0072, -0.55); });
    },
    // 하프 그립: 짧고 굵은 통 + 고리 홈
    hgrip(g) {
      const bd = MS('polymer', 0x3a3831, 'stip', 0.15), dk = MS('polymer', 0x232426, 'mold', 0.12);
      clampOn(g, 0.036, dk);
      const b = LT([[0, 0], [0, 0.0148], [0.004, 0.0158], [0.028, 0.0166], [0.0315, 0.0176], [0.0365, 0.0176], [0.0395, 0.0152], [0.0395, 0]], 20); b.rotateX(Math.PI / 2); A(g, b, bd, 0, -0.0072, 0);
      det(() => { for (const y of [-0.0155, -0.0225, -0.0295]) { const c = LT([[-0.0011, 0.0156], [-0.0011, 0.0171], [0.0011, 0.0171], [0.0011, 0.0156]], 20); c.rotateX(Math.PI / 2); A(g, c, dk, 0, y, 0); } A(g, CY(0.006, 0.006, 0.0006, 14, 'y'), dk, 0, -0.0469, 0); });
    },
    // 틸티드 그립: 앞으로 비스듬히 기운 손잡이
    kgrip(g) {
      const bd = MS('polymer', 0x443f31, 'mold', 0.14), pn = MS('polymer', 0x363227, 'stip', 0.1), dk = MS('polymer', 0x232426, 'mold', 0.1);
      clampOn(g, 0.044, dk);
      A(g, PX([[-0.02, -0.0068, 0.002], [0.021, -0.0068, 0.002], [0.0255, -0.018, 0.008], [0.0385, -0.0535, 0.008], [0.0355, -0.0655, 0.006], [0.0165, -0.0685, 0.005], [0.0085, -0.0575, 0.006], [-0.002, -0.0305, 0.012], [-0.017, -0.0175, 0.008]], 0.0255, 0.0052, { bs: 3 }), bd);
      det(() => { for (const s of [-1, 1]) A(g, PX([[0.0045, -0.0215, 0.003], [0.0185, -0.0215, 0.003], [0.0305, -0.0535, 0.003], [0.0165, -0.0565, 0.003]], 0.0012, 0.0004), pn, s * 0.0126, 0, 0); for (let i = 0; i < 4; i++) A(g, RB(0.0215, 0.0022, 0.0042, 0.001), dk, 0, -0.0275 - i * 0.0078, 0.0292 + i * 0.0029); });
    },
    // 앵글 손잡이: 레일 밑에 길게 붙는 쐐기 — 뒤가 깊고 앞으로 갈수록 얇아짐
    agrip(g) {
      const pb = MS('polymer', 0x222426, 'mold', 0.14), st = MS('polymer', 0x17181a, 'stip', 0.1);
      clampOn(g, 0.075, pb, 0.003);
      A(g, PX([[-0.043, -0.0068, 0.002], [0.047, -0.0068, 0.002], [0.05, -0.0115, 0.003], [0.036, -0.0165, 0.014], [0.002, -0.0315, 0.016], [-0.02, -0.0435, 0.008], [-0.034, -0.0465, 0.006], [-0.0425, -0.0405, 0.006], [-0.0455, -0.022, 0.01]], 0.0295, 0.0055, { bs: 3 }), pb);
      det(() => { for (const s of [-1, 1]) A(g, PX([[-0.034, -0.0145, 0.003], [0.022, -0.0145, 0.003], [0.004, -0.0235, 0.006], [-0.02, -0.036, 0.004], [-0.0335, -0.0375, 0.003]], 0.0012, 0.0004), st, s * 0.0147, 0, 0); for (let i = 0; i < 6; i++) A(g, RB(0.021, 0.0022, 0.0046, 0.001), st, 0, -0.0432 + i * 0.0044, -0.0165 + i * 0.0083, -0.49); });
    },
  };
  // 왼손이 잡는 법: v = 세로로 쥠(true) · hand = 손 자리 · shape = 손가락이 감쌀 모양 (원점 = 레일 면 기준)
  const HOLD = {
    lgrip: { v: true, hand: [0.004, -0.042, 0], shape: { k: 'box', c: [0, -0.042, 0], a: [0, -1, 0], h: 0.03, s: [0.0088, 0.0135], rr: 0.005 } },
    hgrip: { v: true, hand: [0.004, -0.034, 0], shape: { k: 'cyl', c: [0, -0.03, 0], a: [0, -1, 0], h: 0.02, r: 0.0164 } },
    kgrip: { v: true, hand: [0.004, -0.043, 0.014], shape: { k: 'box', c: [0, -0.041, 0.0155], a: [0, -0.943, 0.333], h: 0.026, s: [0.0128, 0.0135], rr: 0.005 } },
    tgrip: { v: false, dy: -0.012, dz: -0.004 },
    agrip: { v: false, dy: -0.017, dz: -0.006 },
  };
  //  레일이 짧고 바로 뒤가 탄창인 총: 길이를 줄이고 앞으로 옮김 [길이 배율, 앞으로 m]
  const FIT = { vector: { agrip: [0.76, 0.0135], tgrip: [0.94, 0.0075] }, vk9: { agrip: [0.8, 0.0095], tgrip: [1, 0.005] } };
  function gripOn(cl, id, gid, meta, g) {
    const h = new THREE.Group(), F = (FIT[gid] || {})[id], v = F ? [meta.vgripPos[0], meta.vgripPos[1], meta.vgripPos[2] + F[1]] : meta.vgripPos; h.userData.noSkin = true; h.userData.att = 'grip'; h.userData.aid = id; h.name = 'attGrip';
    h.position.fromArray(v); if (F) h.scale.z = F[0]; g.add(h); cl('at:' + id, GR[id], h); gripHold(id, meta, v);
  }
  function gripHold(id, meta, v) {
    const H = HOLD[id]; if (!H) return;
    if (H.v) { meta.forePos = [v[0] + H.hand[0], v[1] + H.hand[1], v[2] + H.hand[2]]; meta.vfore = true; const s = H.shape; meta.foreShape = Object.assign({}, s, { c: [v[0] + s.c[0], v[1] + s.c[1], v[2] + s.c[2]] }); return; }
    // 얹어 쥐는 손잡이: 손은 원래 총열 덮개를 받치는 자세 그대로, 손잡이 두께만큼 내려가고 손잡이 자리로
    const f = meta.forePos, s = meta.foreShape; meta.forePos = [f[0], f[1] + H.dy, v[2] + H.dz];
    if (s && s.k === 'box') meta.foreShape = Object.assign({}, s, { c: [s.c[0], s.c[1] + H.dy / 2, v[2] + H.dz], h: Math.min(s.h, 0.05), s: [s.s[0], s.s[1] - H.dy / 2] });
  }

  // ---------- 탄창 바닥 고리 (퀵 드로우) ----------
  // 탄창 바닥: 보이는 정점에서 바닥 근처 기울기 → 기울인 틀에서 바닥 면의 가운데·폭·깊이. { p, rx, dim: [폭, 깊이] } (05_models_gupgfx.js 도 씀)
  function magFloor(mg, skip) {
    mg.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(mg.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), P = [];
    mg.traverseVisible((o) => { if (!o.isMesh || !o.geometry || (skip && o.name === skip)) return; m.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push(v.x, v.y, v.z); } });
    if (P.length < 9) return null;
    let y0 = 1e9; for (let i = 1; i < P.length; i += 3) y0 = Math.min(y0, P[i]);
    const cen = (lo, hi) => { let n = 0, y = 0, z = 0; for (let i = 0; i < P.length; i += 3) if (P[i + 1] >= lo && P[i + 1] <= hi) { n++; y += P[i + 1]; z += P[i + 2]; } return n ? [y / n, z / n] : null; };
    const lo = cen(y0, y0 + 0.006), up = cen(y0 + 0.022, y0 + 0.032), rx = lo && up ? Math.atan2(-(lo[1] - up[1]), -(lo[0] - up[0])) : 0, c = Math.cos(rx), s = Math.sin(rx);
    // 기울인 틀(탄창 축 = +y)로 돌려서 바닥 면을 찾음
    let by = 1e9; const R = []; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1] * c + P[i + 2] * s, z = -P[i + 1] * s + P[i + 2] * c; R.push(x, y, z); by = Math.min(by, y); }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < R.length; i += 3) if (R[i + 1] < by + 0.003) { x0 = Math.min(x0, R[i]); x1 = Math.max(x1, R[i]); z0 = Math.min(z0, R[i + 2]); z1 = Math.max(z1, R[i + 2]); }
    const qy = by, qz = (z0 + z1) / 2, q = (n) => Math.round(n * 1000) / 1000;
    return { p: [(x0 + x1) / 2, qy * c - qz * s, qy * s + qz * c], rx, dim: [q(Math.max(0.012, x1 - x0)), q(Math.max(0.02, z1 - z0))] };
  }
  // 퀵 드로우 고리를 달 바닥: 휜 탄창 · 비스듬한 탄창은 맨 아래 모서리만 닿으므로, 각도를 돌려 보며 바닥에 닿는 점들이 앞뒤로 가장 길게 퍼지는 각도를 찾음 (= 바닥판과 나란한 각도)
  function pullFloor(mg) {
    mg.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(mg.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), P = []; let y0 = 1e9;
    mg.traverseVisible((o) => { if (!o.isMesh || !o.geometry) return; m.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); P.push([v.x, v.y, v.z]); y0 = Math.min(y0, v.y); } });
    const L = P.filter((p) => p[1] < y0 + 0.05);   // 바닥 근처만 if (L.length < 3) return null;
    let best = null;
    for (let i = -32; i <= 32; i++) {
      const rx = i * 0.02, c = Math.cos(rx), s = Math.sin(rx); let by = 1e9; for (const p of L) by = Math.min(by, p[1] * c + p[2] * s);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of L) if (p[1] * c + p[2] * s < by + 0.0022) { const z = -p[1] * s + p[2] * c; x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const k = (z1 - z0) - Math.abs(rx) * 0.004; if (!best || k > best.k) best = { k, rx, by, x0, x1, z0, z1 };
    }
    const b = best, c = Math.cos(b.rx), s = Math.sin(b.rx), z = (b.z0 + b.z1) / 2;
    return { p: [(b.x0 + b.x1) / 2, b.by * c - z * s, b.by * s + z * c], rx: b.rx, dim: [Math.max(0.012, b.x1 - b.x0), Math.max(0.018, b.z1 - b.z0)] };
  }
  // 바닥 덮개(고무 신발) + 당김 고리. big: 대용량 퀵 드로우 — 두꺼운 덮개 + 띠
  function pullOn(g, f, big, k = 1) {
    const [w, d] = f.dim, h = new THREE.Group(); h.position.fromArray(f.p); h.rotation.x = f.rx; g.add(h);
    const tan = MS('rubber', 0x9a5a22, 'rub'), dk = MS('rubber', 0x1e1f20, 'rub'), t = (big ? 0.013 : 0.009) * k, D = Math.min(d, 0.06), hw = clamp(D * 0.33, 0.0115, 0.0165);
    A(h, RB(w + 0.0042, t, d + 0.0042, 0.0025), dk, 0, t / 2 - 0.0035, 0);
    const L = new THREE.Group(); L.scale.setScalar(k); h.add(L);   // k: 바닥 · 아이콘용은 고리를 크게 (작은 그림에서도 구분되게)
    A(L, PX([[-hw, -0.001], [hw, -0.001], [hw, -0.014, 0.008], [hw * 0.55, -0.0235, 0.007], [-hw * 0.55, -0.0235, 0.007], [-hw, -0.014, 0.008]], Math.min(0.013, w * 0.62), 0.0014, { bs: 2, holes: [[[-hw + 0.0042, -0.004, 0.002], [hw - 0.0042, -0.004, 0.002], [hw - 0.0042, -0.0125, 0.006], [hw * 0.42, -0.0192, 0.005], [-hw * 0.42, -0.0192, 0.005], [-hw + 0.0042, -0.0125, 0.006]]] }), tan);
    if (big) A(h, RB(w + 0.0052, 0.0034 * k * k, d + 0.0052, 0.0016), tan, 0, t - 0.0045, 0);
  }
  // 그 총의 탄창 + 고리 (묶음 하나 — 장전 때 떨어지는 탄창 · 아이템 모형)
  function quickMag(g, D, ext, k) { const m = new THREE.Group(); g.add(m); D.mag(m, ext); const f = pullFloor(m); if (f) pullOn(m, f, !!ext, k); }

  // 손에 든 총: 스킨까지 입힌 탄창(예비 탄창도)의 바닥에 고리를 따로 닮 — 재장전 · 초월 장전 때 탄창과 같이 움직임
  const PULL = {};
  function pull(cl, g, id, gid, ext, skin) {
    const ps = g.userData.parts; if (!ps.mag) return;
    const key = gid + ext + upgKey(skin); let f = PULL[key]; if (f === undefined) f = PULL[key] = pullFloor(ps.mag); if (!f) return;
    for (const m of [ps.mag, ps.mag2]) if (m) { const h = new THREE.Group(); h.userData.noSkin = true; h.userData.att = 'mag'; h.userData.aid = id; h.name = 'attPull'; h.userData.dress = { p: f.p, rx: f.rx, dim: f.dim, big: !!ext }; m.add(h); cl('at:pull:' + key, (gg) => pullOn(gg, f, !!ext), h); }
  }

  // ---------- 개머리판 바꾸기 ----------
  //  cut: 여기보다 뒤에만 있는 삼각형은 지움 · zm 새 개머리판이 물리는 자리 · zb 어깨 끝(원래 총과 같게) · y 축 높이 · tube: 완충관이 없는 총은 새로 그릴 길이
  const STK = {
    m416: { cut: -0.164, zm: -0.168, zb: -0.366, y: 0.032 },
    vector: { cut: -0.192, zm: -0.194, zb: -0.36, y: 0.034 },
    m16a4: { cut: -0.0775, zm: -0.205, zb: -0.452, y: 0.032, tube: [-0.079, -0.29] },
    beryl: { cut: -0.1165, zm: -0.129, zb: -0.388, y: 0.0165 },
    asm: { cut: -0.124, zm: -0.13, zb: -0.394, y: 0.0155 },
    vk9: { cut: -0.1185, zm: -0.12, zb: -0.322, y: 0.023 },
    bizon: { cut: -0.1005, zm: -0.112, zb: -0.346, y: 0.0195 },
  };
  const tubeOn = (g, S) => { if (!S.tube) return; const an = MS('anod', 0x1f2123, 'park', 0), [z1, z0] = S.tube; A(g, LT([[z0, 0], [z0, 0.0125], [z0 + 0.002, 0.0142], [z1 - 0.012, 0.0142], [z1 - 0.012, 0.0178], [z1, 0.0178], [z1, 0.012]], 20), an, 0, S.y, 0); A(g, PX([[z1 - 0.012, -0.013], [z1, -0.013], [z1, 0.014, 0.002], [z1 - 0.012, 0.014, 0.002]], 0.024, 0.0012), an, 0, S.y, 0); det(() => { for (let z = z1 - 0.03; z > S.zm; z -= 0.018) A(g, CY(0.0032, 0.0032, 0.0006, 10, 'y'), BK(), 0, S.y - 0.0143, z); }); };
  const ST = {
    // 전술 개머리판: 세모로 비운 가벼운 몸통 · 양옆 둥근 수납통 · 얇은 고무 받침 (모래색)
    sttac(g, S) {
      const { y, zm, zb } = S, pb = MS('polymer', 0x4f4632, 'mold', 0.14), p2 = MS('polymer', 0x413928, 'stip', 0.1), dk = MS('polymer', 0x1b1c1e, 'mold', 0.1), rb = MS('rubber', 0x131313, 'rub'), st = MS('gunmetal', 0x2a2c2e, 'park');
      tubeOn(g, S);
      A(g, PX([[zm, y + 0.0165, 0.003], [zm - 0.012, y + 0.0215, 0.004], [zb + 0.008, y + 0.0235, 0.003], [zb + 0.004, y - 0.1, 0.004], [zb + 0.026, y - 0.103, 0.006], [zb + 0.054, y - 0.06, 0.02], [Math.max(zb + 0.09, zm - 0.06), y - 0.0255, 0.016], [zm - 0.008, y - 0.021, 0.006], [zm, y - 0.0165, 0.003]], 0.0345, 0.0038, { bs: 2,
        holes: [[[zb + 0.022, y - 0.0275, 0.005], [zb + 0.074, y - 0.0265, 0.008], [zb + 0.044, y - 0.055, 0.012], [zb + 0.0225, y - 0.0845, 0.006]]] }), pb);
      const L = zm - zb - 0.04, zc = (zm + zb) / 2 + 0.002;
      for (const s of [-1, 1]) { const c = LT([[-L / 2, 0], [-L / 2, 0.007], [-L / 2 + 0.003, 0.0092], [L / 2 - 0.01, 0.0092], [L / 2, 0.005], [L / 2, 0]], 14); A(g, c, p2, s * 0.0155, y + 0.0062, zc); }
      A(g, PX([[zb + 0.007, y + 0.0252, 0.003], [zb - 0.003, y + 0.0235, 0.004], [zb - 0.0045, y - 0.05, 0.03], [zb - 0.003, y - 0.0985, 0.004], [zb + 0.007, y - 0.1035, 0.003]], 0.0385, 0.0028, { bs: 2 }), rb);
      det(() => { A(g, PX([[zm - 0.018, y - 0.021, 0.002], [zm - 0.05, y - 0.0255, 0.003], [zm - 0.046, y - 0.031, 0.002], [zm - 0.02, y - 0.0275, 0.003]], 0.012, 0.0012), dk); for (const s of [-1, 1]) qd(g, st, BK(), s * 0.0172, y - 0.0185, zb + 0.03, s, 0.0062); });
    },
    // 중량형 개머리판: 속이 찬 묵직한 몸통 · 두 기둥 위 뺨 받침 · 두꺼운 고무 받침
    sthvy(g, S) {
      const { y, zm, zb } = S, pb = MS('polymer', 0x2b2d2f, 'mold', 0.16), p2 = MS('polymer', 0x1c1d1f, 'stip', 0.1), rb = MS('rubber', 0x111112, 'rub'), st = MS('gunmetal', 0x4a4d51, 'mach'), an = MS('anod', 0x1d1f21, 'park', 0.4), bk = BK();
      tubeOn(g, S);
      const zr0 = zb + 0.042, zr1 = Math.max(zr0 + 0.07, zm - 0.034);
      A(g, PX([[zm, y + 0.0175, 0.003], [zm - 0.016, y + 0.0195, 0.004], [zm - 0.026, y + 0.0095, 0.004], [zb + 0.036, y + 0.0095, 0.004], [zb + 0.032, y + 0.0215, 0.004], [zb + 0.014, y + 0.0215, 0.003], [zb + 0.014, y - 0.1085, 0.004], [zb + 0.044, y - 0.1105, 0.008], [zb + 0.062, y - 0.0845, 0.014], [zm - 0.05, y - 0.047, 0.03], [zm - 0.008, y - 0.0235, 0.01], [zm, y - 0.0165, 0.003]], 0.041, 0.0042, { bs: 2 }), pb);
      // 뺨 받침 + 높이 조절 기둥
      for (const z of [zr0 + 0.014, zr1 - 0.014]) A(g, CY(0.0036, 0.0036, 0.014, seg(12), 'y'), st, 0, y + 0.012, z);
      A(g, PX([[zr0, y + 0.0145, 0.004], [zr1, y + 0.0145, 0.004], [zr1 - 0.004, y + 0.0265, 0.006], [zr0 + 0.003, y + 0.0285, 0.006]], 0.0335, 0.005, { bs: 3 }), p2);
      // 고무 받침: 간격 띄운 금속판 + 두꺼운 고무
      A(g, PX(rect(zb + 0.0105, y - 0.0435, 0.005, 0.126, 0.001), 0.037, 0.0008), an);
      A(g, PX([[zb + 0.009, y + 0.0235, 0.003], [zb - 0.004, y + 0.0215, 0.005], [zb - 0.0065, y - 0.045, 0.03], [zb - 0.004, y - 0.1065, 0.005], [zb + 0.009, y - 0.1115, 0.003]], 0.0445, 0.0035, { bs: 2 }), rb);
      det(() => {
        for (const s of [-1, 1]) { A(g, PX([[zb + 0.03, y - 0.0145, 0.004], [zm - 0.045, y - 0.0125, 0.006], [zm - 0.07, y - 0.036, 0.01], [zb + 0.058, y - 0.064, 0.01], [zb + 0.03, y - 0.09, 0.005]], 0.0012, 0.0005), p2, s * 0.0204, 0, 0); A(g, CY(0.0062, 0.0062, 0.0046, 16, 'x'), st, s * 0.0218, y + 0.001, (zr0 + zr1) / 2); A(g, CY(0.0032, 0.0032, 0.0006, 6, 'x'), bk, s * 0.0243, y + 0.001, (zr0 + zr1) / 2); screw(g, st, bk, s * 0.0205, y - 0.1, zb + 0.028, 0.0026, 'x', s, true); }
        for (let i = 0; i < 4; i++) A(g, RB(0.02, 0.0024, 0.0042, 0.0008), an, 0, y - 0.1112, zb + 0.022 + i * 0.0078);
      });
    },
    // 접이식 개머리판: 옆으로 접는 경첩 + 가는 알루미늄 뼈대 + 휜 어깨 판
    stfold(g, S) {
      const { y, zm, zb } = S, al = MS('anod', 0x666c71, 'park', 0.25), st = MS('gunmetal', 0x2c2e31, 'park', 0.3), sm = MS('gunmetal', 0x46494d, 'mach'), rb = MS('rubber', 0x151617, 'rub'), bk = BK();
      tubeOn(g, S); const z1 = zm - 0.02;
      A(g, PX([[zm + 0.002, y - 0.0175, 0.002], [zm + 0.002, y + 0.0165, 0.002], [zm - 0.011, y + 0.0165, 0.003], [zm - 0.015, y + 0.012, 0.003], [zm - 0.015, y - 0.0135, 0.003], [zm - 0.011, y - 0.0175, 0.003]], 0.034, 0.002, { bs: 2 }), st);
      A(g, CY(0.0058, 0.0058, 0.033, seg(14), 'y'), sm, 0.0125, y - 0.0005, zm - 0.0165);
      A(g, PX([[z1 + 0.006, y + 0.0135, 0.002], [zb + 0.004, y + 0.0175, 0.003], [zb + 0.004, y - 0.0835, 0.004], [zb + 0.0135, y - 0.0865, 0.004], [zb + 0.03, y - 0.0555, 0.014], [z1 - 0.012, y - 0.0145, 0.02], [z1 + 0.006, y - 0.0125, 0.002]], 0.0115, 0.0022, { bs: 2,
        holes: [[[z1 - 0.012, y + 0.0052, 0.003], [zb + 0.0135, y + 0.0085, 0.004], [zb + 0.0135, y - 0.0555, 0.006], [zb + 0.0245, y - 0.0445, 0.012], [z1 - 0.016, y - 0.0048, 0.006]]] }), al);
      // 뺨이 닿는 고무 관 · 휜 어깨 판
      { const L = (z1 - zb) * 0.62, c = LT([[-L / 2, 0], [-L / 2, 0.0072], [-L / 2 + 0.002, 0.0086], [L / 2 - 0.002, 0.0086], [L / 2, 0.0072], [L / 2, 0]], 14); A(g, c, rb, 0, y + 0.0155, (z1 + zb) / 2 + 0.002); }
      A(g, PX([[zb + 0.0085, y + 0.0265, 0.003], [zb - 0.001, y + 0.0255, 0.004], [zb - 0.0035, y - 0.03, 0.03], [zb - 0.0015, y - 0.0885, 0.004], [zb + 0.0085, y - 0.0905, 0.003], [zb + 0.004, y - 0.03, 0.03]], 0.0315, 0.0022, { bs: 2 }), rb);
      det(() => { A(g, CY(0.0042, 0.0042, 0.003, 12, 'x'), sm, -0.0178, y, zm - 0.006); for (const s of [-1, 1]) A(g, CY(0.0068, 0.0068, 0.002, 14, 'y'), st, 0.0125, y + s * 0.0165, zm - 0.0165); pins(g, sm, 0.0058, y - 0.045, zb + 0.0135, 0.0024); });
    },
  };

  // ---------- 단면 재기 (칙패드 · 탄띠) ----------
  //  총 g 를 z 평면으로 잘라 개머리판의 위·아래·반폭을 잼 — 맨 위 덩어리만(구멍 뚫린 개머리판은 위쪽 뼈대). 숨긴 것 · 부착물 · 조준경 · 빛 껍데기는 뺌
  function sections(g, zs) {
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), m = new THREE.Matrix4(), out = zs.map(() => []), P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const walk = (o) => {
      if (!o.visible || (o !== g && o.userData.att) || o.name === 'scope' || o.isSprite) return;   // (총 자체의 userData.att 은 부착물 목록)
      const mt = o.material;
      if (o.isMesh && o.geometry && mt && !mt.transparent && o.geometry.attributes.position) {
        m.multiplyMatrices(inv, o.matrixWorld); const a = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : a.count;
        for (let i = 0; i < n; i += 3) {
          for (let k = 0; k < 3; k++) P[k].fromBufferAttribute(a, ix ? ix.getX(i + k) : i + k).applyMatrix4(m);
          const lo = Math.min(P[0].z, P[1].z, P[2].z), hi = Math.max(P[0].z, P[1].z, P[2].z);
          zs.forEach((z, j) => { if (z < lo || z > hi || hi - lo < 1e-7) return; const S = []; for (let k = 0; k < 3; k++) { const a0 = P[k], b0 = P[(k + 1) % 3]; if ((a0.z - z) * (b0.z - z) <= 0 && a0.z !== b0.z) { const t = (z - a0.z) / (b0.z - a0.z); S.push([a0.x + (b0.x - a0.x) * t, a0.y + (b0.y - a0.y) * t]); } } if (S.length > 1) out[j].push([Math.min(S[0][1], S[1][1]), Math.max(S[0][1], S[1][1]), Math.max(Math.abs(S[0][0]), Math.abs(S[1][0]))]); });
        }
      }
      for (const c of o.children) walk(c);
    };
    walk(g);
    return out.map((L) => { if (!L.length) return null; L.sort((a, b) => b[1] - a[1]); let top = L[0][1], bot = L[0][0], w = L[0][2]; for (const s of L) { if (s[1] < bot - 0.004) break; bot = Math.min(bot, s[0]); w = Math.max(w, s[2]); } return { top, bot, w }; });
  }
  // 두 윤곽(같은 점 수 · [x, y])을 z0 → z1 로 이은 껍질. 이웃 변의 꺾임이 작으면 부드럽게
  function loft(a, z0, b, z1, open) {
    const n = a.length, pos = [], nor = [], nm = (p, i) => { const q = p[(i + 1) % n], r = p[i], dx = q[0] - r[0], dy = q[1] - r[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
    const vn = (p, i, e) => { const x = nm(p, e), o = nm(p, e === i ? (i + n - 1) % n : (e + 1) % n); if (x[0] * o[0] + x[1] * o[1] < 0.6) return x; const s = [x[0] + o[0], x[1] + o[1]], l = Math.hypot(s[0], s[1]) || 1; return [s[0] / l, s[1] / l]; };
    const put = (p, z, i, e) => { pos.push(p[i][0], p[i][1], z); const k = vn(p, i, e); nor.push(k[0], k[1], 0); };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; put(a, z0, i, i); put(a, z0, j, i); put(b, z1, j, i); put(a, z0, i, i); put(b, z1, j, i); put(b, z1, i, i); }
    const cap = (p, z, s) => { const c = p.map((q) => new THREE.Vector2(q[0], q[1])), T = THREE.ShapeUtils.triangulateShape(c, []); for (const t of T) for (const k of s > 0 ? t : [t[0], t[2], t[1]]) { pos.push(p[k][0], p[k][1], z); nor.push(0, 0, s); } };
    if (!open) { cap(a, z0, -1); cap(b, z1, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
  }
  // 둥근 네모 윤곽 (반시계)
  const rr = (x, y0, y1, r) => { const o = [], k = Q.lo ? 1 : 4; for (const [cx, cy, a0] of [[x - r, y1 - r, 0], [-x + r, y1 - r, 1], [-x + r, y0 + r, 2], [x - r, y0 + r, 3]]) for (let i = 0; i <= k; i++) { const a = (a0 + i / k) * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return o; };
  // 개머리판을 감싼 띠: 단면 s 에 t 만큼 크게
  const bandOn = (g, s0, z0, s1, z1, t, m, up = 0) => { const f = (s) => rr(s.w + t, s.bot - t, s.top + t + up, Math.min(0.012, s.w * 0.7)); A(g, loft(f(s0), z0, f(s1), z1), m); };
  const at = (s0, z0, s1, z1, z) => { const k = (z - z0) / (z1 - z0), l = (n) => s0[n] + (s1[n] - s0[n]) * k; return { top: l('top'), bot: l('bot'), w: l('w') }; };
  // 칙패드: 윗면에 도톰한 천 패드 + 조임 띠 둘
  function cheek(g, s0, z0, s1, z1) {
    const cl = MS('cloth', 0x4c4433, 'stip'), c2 = M('cloth', 0x3b3527), wb = MS('cloth', 0x26261f, 'rub'), T = 0.0115, D = 0.036, L = z1 - z0;
    const f = (s, t, d) => { const x = s.w + 0.004, y = s.top, r = Math.min(0.013, x * 0.75), o = [], k = Q.lo ? 2 : 5; o.push([x, y - d]); for (let i = 0; i <= k; i++) { const a = i / k * Math.PI / 2; o.push([x - r + Math.cos(a) * r, y + t - r + Math.sin(a) * r]); } for (let i = 0; i <= k; i++) { const a = (1 + i / k) * Math.PI / 2; o.push([-x + r + Math.cos(a) * r, y + t - r + Math.sin(a) * r]); } o.push([-x, y - d]); return o; };
    const zi = 0.007, a1 = at(s0, z0, s1, z1, z0 + zi), b1 = at(s0, z0, s1, z1, z1 - zi);
    A(g, loft(f(a1, T, D), z0 + zi, f(b1, T, D), z1 - zi), cl);
    A(g, loft(f(s0, T * 0.45, D * 0.94), z0, f(a1, T, D), z0 + zi), c2); A(g, loft(f(b1, T, D), z1 - zi, f(s1, T * 0.45, D * 0.94), z1), c2);
    for (const z of [z0 + L * 0.24, z1 - L * 0.24]) bandOn(g, at(s0, z0, s1, z1, z - 0.0065), z - 0.0065, at(s0, z0, s1, z1, z + 0.0065), z + 0.0065, 0.0052, wb, T - 0.0038);
    det(() => { const bk = MS('polymer', 0x101112, 'mold'); for (const z of [z0 + L * 0.24, z1 - L * 0.24]) { const s = at(s0, z0, s1, z1, z); A(g, RB(0.004, 0.012, 0.017, 0.002), bk, -(s.w + 0.0062), s.top - D * 0.72, z); } });
  }
  // 탄띠: 신축 천 소매 + 오른쪽에 나란히 꽂은 예비탄 5발 (산탄총 = 붉은 산탄 · 저격총 = 황동 탄)
  //  open: 바닥 · 아이콘용 — 총이 없으니 속이 빈 소매로
  function loops(g, s0, z0, s1, z1, shell, open) {
    const cl = MS('cloth', 0x2c2a22, 'rub'), c2 = M('cloth', 0x3c382b), br = M('brass', 0xc9a24a), hull = M('polymer', 0xa82020), cu = M('brass', 0xb8703a), t = 0.0024, zc = (z0 + z1) / 2, sg = seg(12);
    if (open) { const f = (s, k) => rr(s.w + k, s.bot - k, s.top + k, 0.012); A(g, loft(f(s0, t), z0, f(s1, t), z1, true), cl); A(g, Models.kit.flip(loft(f(s0, t * 0.7), z0, f(s1, t * 0.7), z1, true)), c2); }
    else { bandOn(g, s0, z0, s1, z1, t, cl);
    det(() => { bandOn(g, s0, z0 - 0.0006, at(s0, z0, s1, z1, z0 + 0.004), z0 + 0.004, t + 0.0007, c2); bandOn(g, at(s0, z0, s1, z1, z1 - 0.004), z1 - 0.004, s1, z1 + 0.0006, t + 0.0007, c2); }); }
    const r = shell ? 0.0102 : 0.0061, len = shell ? 0.058 : 0.062, p = shell ? 0.0222 : 0.0158, n = 5;
    for (let i = 0; i < n; i++) {
      const z = zc + (i - (n - 1) / 2) * p, s = at(s0, z0, s1, z1, z), x = -(s.w + t + r * 0.92), y = (s.top + s.bot) / 2 + 0.004, h = new THREE.Group(); h.position.set(x, y, z); g.add(h);
      if (shell) { A(h, CY(r, r, len * 0.74, sg, 'y'), hull, 0, -len * 0.13, 0); A(h, CY(r * 1.04, r * 1.04, len * 0.26, sg, 'y'), br, 0, len * 0.37, 0); det(() => { A(h, CY(r * 1.12, r * 1.12, 0.0016, 14, 'y'), br, 0, len * 0.5, 0); A(h, CY(r * 0.36, r * 0.36, 0.0005, 10, 'y'), cu, 0, len * 0.5 + 0.0009, 0); }); }
      else { A(h, CY(r, r, len * 0.66, sg, 'y'), br, 0, len * 0.17, 0); A(h, CY(r, r * 0.74, len * 0.08, sg, 'y'), br, 0, -len * 0.2, 0); A(h, CY(r * 0.7, 0.0008, len * 0.26, sg, 'y'), cu, 0, -len * 0.37, 0); det(() => A(h, CY(r * 1.05, r * 1.05, 0.0014, 12, 'y'), br, 0, len * 0.5, 0)); }
      A(h, CY(r + 0.0013, r + 0.0013, 0.019, sg, 'y', true), c2, 0, 0.002, 0); A(h, BX(r * 1.1, 0.019, p * 0.98), cl, r * 0.55, 0.002, 0);
    }
  }
  // 총마다 감싸는 구간 [뒤, 앞]
  const PAD = {
    cheek: { m24: [-0.37, -0.215], kar98k: [-0.4, -0.245], awm: [-0.4, -0.25], amr: [-0.406, -0.308], slr: [-0.37, -0.215], mini14: [-0.375, -0.22], win94: [-0.36, -0.215] },
    loops: { m24: [-0.325, -0.225], kar98k: [-0.345, -0.245], win94: [-0.325, -0.225], s686: [-0.36, -0.235], s1897: [-0.36, -0.235], dbs: [-0.35, -0.225] },
  };

  // ---------- 총에 달기 ----------
  // 뒤로 zc 를 넘는 삼각형이 하나도 없는 것만 지움 (빛 껍데기 · 스킨 장식 · 간략 모델 모두) — 잘라 낸 기하는 원본마다 한 번만 만들어 같이 씀
  const CUT = new WeakMap(), _m = new THREE.Matrix4(), _v = new THREE.Vector3();
  function cutStock(g, zc) {
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), dead = [];
    g.traverse((o) => {
      if (o.isSprite) { _v.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); if (_v.z < zc) dead.push(o); return; }
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      _m.multiplyMatrices(inv, o.matrixWorld); const e = _m.elements, geo = o.geometry, key = [e[2], e[6], e[10], e[14], zc].map((x) => x.toFixed(4)).join(',');
      if (!geo.boundingBox) geo.computeBoundingBox();
      const b = geo.boundingBox; let lo = 1e9, hi = -1e9; for (let i = 0; i < 8; i++) { const z = e[2] * (i & 1 ? b.max.x : b.min.x) + e[6] * (i & 2 ? b.max.y : b.min.y) + e[10] * (i & 4 ? b.max.z : b.min.z) + e[14]; lo = Math.min(lo, z); hi = Math.max(hi, z); }
      if (lo >= zc) return; if (hi < zc) { dead.push(o); return; }
      let C = CUT.get(geo); if (!C) CUT.set(geo, C = {});
      if (C[key] === undefined) {
        const a = geo.attributes.position, ix = geo.index, n = ix ? ix.count : a.count, keep = [], Z = new Float32Array(a.count); for (let i = 0; i < a.count; i++) Z[i] = e[2] * a.getX(i) + e[6] * a.getY(i) + e[10] * a.getZ(i) + e[14];
        for (let i = 0; i < n; i += 3) { const p = ix ? ix.getX(i) : i, q = ix ? ix.getX(i + 1) : i + 1, r = ix ? ix.getX(i + 2) : i + 2; if (Z[p] >= zc || Z[q] >= zc || Z[r] >= zc) keep.push(p, q, r); }
        if (keep.length === n) C[key] = geo; else if (!keep.length) C[key] = null;
        else { const c = new THREE.BufferGeometry(); for (const k in geo.attributes) c.setAttribute(k, geo.attributes[k]); c.setIndex(new THREE.BufferAttribute(a.count < 65536 ? new Uint16Array(keep) : new Uint32Array(keep), 1)); c.boundingSphere = geo.boundingSphere; c.boundingBox = geo.boundingBox; C[key] = c; }
      }
      if (C[key]) o.geometry = C[key]; else dead.push(o);
    });
    for (const o of dead) if (o.parent) o.parent.remove(o);
  }
  const SEC = {}, upgKey = (skin) => { const d = skin && GSKINS[skin]; return d && d.upg ? ':' + d.upg.base + d.upg.lv : ''; };   // 총 모양을 바꾸는 것은 UPGRADE 스킨뿐 (나머지 스킨은 무늬 · 덧붙임)
  // 스킨까지 입힌 총 g 에 개머리판 부착물을 단다. cl(열쇠, 그리기, 붙일 곳): buildGun 의 정밀/간략 묶음 만들기
  function stock(cl, g, id, gid, skin) {
    const h = new THREE.Group(); h.userData.noSkin = true; h.userData.att = 'stock'; h.userData.aid = id; h.name = 'attStock';
    const S = STK[gid];
    if (ST[id]) { if (!S) return null; cutStock(g, S.cut); cl('at:' + id + ':' + gid, (gg) => ST[id](gg, S), h); h.userData.dress = Object.assign({ key: gid }, S); g.add(h); return h; }
    const R = (PAD[id] || {})[gid]; if (!R) return null;
    const uk = upgKey(skin), key = id + ':' + gid + uk;
    let s = SEC[key]; if (s === undefined) { const v = sections(uk ? g : Models.buildGun(gid, {}, null, 'hi'), R); s = SEC[key] = v[0] && v[1] ? v : null; }   // 덧붙인 장식(결정 · 별)까지 재지 않게 맨 총으로
    if (!s) return null;
    // 이 자리에 얹힌 스킨 장식은 접어 둠 (패드 · 띠를 뚫고 나오지 않게)
    const I = g.userData.skin; if (I && I.parts) for (const p of I.parts) { const z = p.outer.position.z; if (z > R[0] - 0.03 && z < R[1] + 0.03) p.outer.visible = false; }
    cl('at:' + key, (gg) => (id === 'cheek' ? cheek(gg, s[0], R[0], s[1], R[1]) : loops(gg, s[0], R[0], s[1], R[1], ITEMS[gid].cls === 'SG')), h); h.userData.dress = { key: gid + uk, s0: s[0], z0: R[0], s1: s[1], z1: R[1] }; g.add(h);
    if (id === 'cheek' && s[1].top + 0.02 > g.userData.meta.sightY - 0.012) g.userData.pad = h;   // 1인칭 정조준 때 앞을 가리는 높이 (GunSkin adsFold 가 접음)
    return h;
  }

  // ---------- 바닥 · 아이콘용 낱개 ----------
  const GEN = { y: 0, zm: 0.1, zb: -0.1, cut: 0 };
  function piece(g, id) {
    if (id === 'choke') return MZ.choke(g, 0.0125);
    if (MZ[id]) return MZ[id](g, 'r');
    if (GR[id]) return GR[id](g);
    if (id === 'stfold') return ST.stfold(g, GEN);
    if (ST[id]) return ST[id](g, Object.assign({ tube: [0.15, 0.02] }, GEN));
    if (id === 'cheek') { const s = { top: 0.02, bot: -0.05, w: 0.02 }; return cheek(g, s, -0.075, Object.assign({}, s, { top: 0.014, bot: -0.035 }), 0.075); }
    if (id === 'loops') { const s = { top: 0.035, bot: -0.05, w: 0.02 }; return loops(g, s, -0.062, Object.assign({}, s, { top: 0.032, bot: -0.038 }), 0.062, true, true); }
    if (id === 'qmag' || id === 'eqmag') quickMag(g, Models.GUNS.m416, id === 'eqmag' ? 1 : 0, 1.7);
  }
  const has = (id) => !!(MZ[id] || GR[id] || ST[id] || id === 'cheek' || id === 'loops' || id === 'qmag' || id === 'eqmag');
  return { muzzle, grip: GR, gripOn, HOLD, magFloor, pull, pullOn, quickMag, stock, sections, cutStock, piece, has, STK, PAD, CHK, MZ, ST, GO };
})();
