// ============================================================
// 05_models_vskin_xmas.js — 크리스마스 차량 스킨 꾸밈 (크리스마스 업데이트 2 · 2026-12-24)
//  · 같은 모델을 쓰는 다른 스킨은 그대로 두고, 크리스마스 스킨만 같은 id 로 다시 등록해 장식을 더함
//    스트라이커 GT · 홀리 그린: 레이싱 줄 금 테두리(선물 리본) · 어깨 금 · 빨강 핀스트라이프와 앞 말림 · 문의 호랑가시 가지 · 흩날리는 흰 눈꽃 · 보닛 코 호랑가시 배지 · 금 휠
//    펄스 X9 · 프로스트: 빛나는 서리 어깨선 · 문과 코의 빛나는 큰 눈꽃(짙은 파랑 테) · 뒤로 흩날리는 얼음빛 눈꽃 · 날개 아래 고드름 · 얼음빛 휠 테
//    크루저 · 캔디 레드: 탱크 사탕 줄무늬 · 금 핀스트라이프 · 전조등 화환 · 캔디 케인 등받이 · 뒤 짐받이에 리본 두른 선물 상자
//  · 장식은 차체 색과 다른 색의 따로 놓인 조각(데칼은 차체 표면에서 몇 mm 띄움) → 도색(05_models_vpaint.js)으로 차체 색을 바꿔도 그대로 남음
//  · 작은 장식은 멀리서(LOD) 그리지 않음 — 간략 모양은 원래 것 그대로 (휠 색만 맞춤)
// ============================================================
(() => {
  const K = VehModels.kit, { VB, mtx, ball } = K, VS = K.vs, { aurStrip, aurN, mixHex } = VS, CK = CoupeKit;
  const GOLD = 0xd9b24c, CRED = 0xc8141e, SNOW = 0xf4f7fa, HOLLY = 0x0e3b2e, BERRY = 0xd0101c;
  // 옆면 투영 (X = z, Y = 높이): aur* 도구와 같은 약속 (f.ax = 보는 쪽)
  const sideF = (B, s) => { const f = (X, Y) => B.meshP(s, X, Y, 0).p; f.ax = [s, 0, 0]; f.ey = [0, 1, 0]; return f; };
  // 투영면의 채운 다각형 (잎 · 눈꽃 가운데): 삼각형을 sub 번 잘게 나눠 굽은 면을 따름
  function fill(vb, f, poly, col, off = 0.003, sub = 1) {
    const at = ([X, Y]) => { const p = f(X, Y), n = aurN(f, X, Y); return [p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off]; };
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const emit = (a, b, c, k) => { if (k > 0) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); emit(a, ab, ca, k - 1); emit(ab, b, bc, k - 1); emit(ca, bc, c, k - 1); emit(ab, bc, ca, k - 1); return; } CK.tri3(vb, at(a), at(b), at(c), col, f.ax); };
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly.map(([x, y]) => new THREE.Vector2(x, y)), [])) emit(poly[a], poly[b], poly[c], sub);
  }
  // 눈꽃 (여섯 팔 · 팔마다 V 가지 둘 · 끝 가지): 투영면 가운데 (cx, cy) · 반지름 R · 선 굵기 w
  function flake(vb, f, cx, cy, R, w, col, rot = 0, off = 0.003) {
    const P = (a, r, x = cx, y = cy) => [x + Math.cos(a) * r, y + Math.sin(a) * r], big = R >= 0.09, tip = R >= 0.06;
    for (let k = 0; k < 6; k++) {
      const a = rot + k * Math.PI / 3, m = P(a, R * 0.5), t = P(a, R * 0.78);
      aurStrip(vb, f, [P(a, R * 0.08), P(a, R)], w, off, col, big ? 4 : 2);
      for (const s of [1, -1]) { aurStrip(vb, f, [m, P(a + s * 0.85, R * 0.3, m[0], m[1])], w * 0.85, off, col, big ? 2 : 1); if (tip) aurStrip(vb, f, [t, P(a + s * 0.85, R * 0.17, t[0], t[1])], w * 0.75, off, col, 1); }
    }
    const hex = []; for (let k = 0; k < 6; k++) hex.push(P(rot + k * Math.PI / 3 + Math.PI / 6, R * 0.16)); fill(vb, f, hex, col, off, 0);
  }
  // 호랑가시 잎 (가장자리 가시 · 금빛 잎맥): 투영면 밑동 (x, y) · 방향 a · 길이 L
  function holly(vb, vein, f, x, y, a, L, col, veinC, off = 0.003) {
    const ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v], o = [], W = L * 0.34, wd = (i) => W * Math.sin(Math.PI * i / 7) ** 0.8 * (i % 2 ? 1.18 : 0.78);
    o.push(at(0, 0));
    for (let i = 1; i <= 6; i++) o.push(at(i / 7 * L, wd(i)));
    o.push(at(L, 0));
    for (let i = 6; i >= 1; i--) o.push(at(i / 7 * L, -wd(i)));
    fill(vb, f, o, col, off, 0);
    aurStrip(vein, f, [at(L * 0.02, 0), at(L * 0.92, 0)], Math.max(0.004, L * 0.05), off + 0.0008, veinC, 3);
  }
  // 작은 구슬 (열매 · 방울): 이십면체 — 삼각형 20
  const berry = (vb, x, y, z, r, col) => vb.add(new THREE.IcosahedronGeometry(1, 0), mtx(x, y, z, 0.3, 0.5, 0, r, r, r), col);
  // 호랑가시 가지: 잎 셋 + 붉은 열매 셋 (열매 = 표면에서 띄운 작은 공)
  function sprig(leafV, berryV, f, x, y, S, rot = 0, off = 0.003) {
    for (const [da, l] of [[0.35, 1], [Math.PI - 0.35, 1], [-Math.PI / 2 - 0.1, 0.75]]) holly(leafV, berryV, f, x, y, rot + da, S * l, HOLLY, GOLD, off);
    for (const [dx, dy] of [[0, 0.02], [-0.032, -0.012], [0.03, -0.016]]) { const k = S / 0.12, X = x + (dx * Math.cos(rot) - dy * Math.sin(rot)) * k, Y = y + (dx * Math.sin(rot) + dy * Math.cos(rot)) * k, p = f(X, Y), n = aurN(f, X, Y), r = 0.019 * k, o = off + r * 0.55; berry(berryV, p[0] + n[0] * o, p[1] + n[1] * o, p[2] + n[2] * o, r, BERRY); }
  }

  // ============================================================
  // 스트라이커 GT · 홀리 그린
  // ============================================================
  function gtXmas(R, c) {
    const { B, Cb, F, TP } = c, g = R.gloss;
    // 레이싱 줄(차체 단면 18~19 열: x = 0.06·sc ~ 0.17·sc) 양쪽 금 테두리 — 보닛 · 지붕 · 꼬리 덮개를 잇는 선물 리본처럼
    const sc = (z) => clamp(B.sideX(z, F.yS(z)) / 0.8, 0.35, 1);
    for (const s of [1, -1]) for (const e of [0.06, 0.17]) {
      const pts = []; for (let k = 0; k <= 22; k++) { const z = lerp(1.15, 2.36, k / 22); pts.push(B.topP(z, s * e * sc(z), 0.0025)); }
      CK.ribbon(g, pts, 0.008, GOLD);
      // 지붕: 그린하우스 9 · 10 열 (r9 · r10) — 앞유리 위(0.12)부터 패스트백 유리 앞(−1.56)까지 · 꼬리 덮개(−2.27 ~ −2.12)
      for (const [z0, z1, n] of [[0.1, -1.54, 20], [-2.13, -2.26, 3]]) {
        const rp = []; for (let k = 0; k <= n; k++) {
          const z = lerp(z0, z1, k / n), gg = Cb.geo(z), x1 = Math.max(0.05, gg.x1), re = Math.min(0.4, 0.06 / x1), r9 = Math.max(re + 0.05, 1 - 0.17 / x1), r10 = Math.max(r9 + 0.02, 1 - 0.06 / x1);
          const [x, y] = Cb.roof(z, e > 0.1 ? r9 : r10); rp.push({ p: [s * x, y + 0.0025, z], n: [0, 1, 0] });
        }
        CK.ribbon(g, rp, 0.008, GOLD);
      }
    }
    // 보닛 코: 호랑가시 배지 (두 줄 사이)
    sprig(g, g, TP, 0, 2.2, 0.07, Math.PI / 2, 0.003);
    for (const s of [1, -1]) {
      const f = sideF(B, s);
      // 어깨 핀스트라이프: 금 + 아래 가는 빨강 (아치 위로 지나감) · 앞 펜더 끝은 금 말림
      const sh = (dy, z0, z1, n) => { const o = []; for (let k = 0; k <= n; k++) { const z = lerp(z0, z1, k / n); o.push([z, F.yS(z) - dy]); } return o; };
      aurStrip(g, f, sh(0.05, 2.0, -2.12, 30), 0.009, 0.003, GOLD, 40);
      { const cz = 2.0, cy = F.yS(2.0) - 0.08, o = []; for (let k = 0; k <= 14; k++) { const t = k / 14, th = Math.PI / 2 + t * Math.PI * 1.6, r = 0.03 * (1 - 0.55 * t); o.push([cz + Math.cos(th) * r, cy + Math.sin(th) * r]); } aurStrip(g, f, o, 0.007, 0.003, GOLD, 24); }
      // 문: 호랑가시 가지 + 뒤로 흩날리는 흰 눈꽃 (앞 펜더에 하나)
      sprig(g, g, f, 0.5, 0.715, 0.095, 0, 0.003);
      for (const [z, y, r, w] of [[0.08, 0.745, 0.068, 0.0075], [-0.32, 0.825, 0.05, 0.006], [-0.66, 0.875, 0.04, 0.005], [-1.62, 0.955, 0.045, 0.0055], [1.98, 0.6, 0.042, 0.0055]]) flake(g, f, z, y, r, w, SNOW, 0.3 + z, 0.003);
    }
    // 금 휠 (빨강 캘리퍼 그대로 · 버건디 캡) · 멀리서도 금 원판
    const ri = c.ri, RC = 0xcfa64a;
    R.rim = CK.rimGeo(c.WR, c.WW, ri, { n: 5, twin: 0.085, c: RC, lip: 0xf0d58a, hub: RC, cap: 0x7a1018, dish: 0.05, wa: 0.036, wb: 0.026 }); R.rim.userData.lo = 0;
    R.wheel.userData.lo = CK.tyreLo(c.WR, c.WW, ri, RC);
  }

  // ============================================================
  // 펄스 X9 · 프로스트
  // ============================================================
  function hyperXmas(R, c) {
    const { B, F, TP, GW } = c, g = R.gloss, gl = R.glow, ICE = 0x5fb0de, DEEP = 0x1f5d93;
    for (const s of [1, -1]) {
      const f = sideF(B, s);
      // 빛나는 서리 어깨선 (앞 펜더 → 뒤 헌치)
      const sh = []; for (let k = 0; k <= 40; k++) { const z = lerp(2.2, -2.2, k / 40); sh.push([z, F.yS(z) - 0.032]); }
      aurStrip(gl, f, sh, 0.009, 0.003, GW, 40);
      // 문: 짙은 파랑 테를 두른 빛나는 큰 눈꽃
      flake(g, f, 0.42, 0.665, 0.125, 0.017, DEEP, 0, 0.0025);
      flake(gl, f, 0.42, 0.665, 0.118, 0.008, GW, 0, 0.0045);
      // 앞 펜더에서 뒤로 흩날리는 얼음빛 눈꽃
      for (const [z, y, r, w] of [[1.98, 0.6, 0.055, 0.006], [-0.02, 0.75, 0.062, 0.0065], [-0.36, 0.785, 0.046, 0.0055], [-1.24, 0.905, 0.04, 0.005], [-1.62, 0.92, 0.05, 0.0055], [-1.98, 0.9, 0.032, 0.0045]]) flake(g, f, z, y, r, w, ICE, 0.4 + z * 1.3, 0.003);
    }
    // 코: 빛나는 눈꽃 (짙은 파랑 테)
    flake(g, TP, 0, 2.12, 0.105, 0.014, DEEP, Math.PI / 2, 0.0025);
    flake(gl, TP, 0, 2.12, 0.1, 0.0065, GW, Math.PI / 2, 0.0045);
    // 큰 날개 뒷전 · 날개 끝판 아래 고드름 (얼음빛 · 길이 제각각)
    { const ICI = 0xe2f4ff; let k = 0;
      for (let x = -0.82; x <= 0.821; x += 0.082, k++) { const L = (0.035 + 0.05 * (0.5 + 0.5 * Math.sin(k * 2.7 + 0.6))) * (k % 3 === 1 ? 1.4 : 1), r = 0.009 + 0.002 * ((k * 7) % 3);
        g.add(new THREE.ConeGeometry(r, L, 5), mtx(x, 1.302 - L / 2, -2.2, Math.PI, 0, 0), ICI); }
      for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const z = -1.9 - i * 0.14, L = 0.04 + 0.025 * i, yb = 1.21 + (z + 1.84) * (0.03 / 0.48) + 0.003; g.add(new THREE.ConeGeometry(0.008, L, 5), mtx(s * 0.886, yb - L / 2, z, Math.PI, 0, 0), ICI); } }
    // 얼음빛 휠 테 · 빛 색 센터락
    const ri = c.ri, RC = 0xc4c8cc;
    R.rim = CK.rimGeo(c.WR, c.WW, ri, { n: 10, blade: 1, c: RC, lip: 0x8fd6f6, hub: RC, lock: mixHex(GW, 0x000000, 0.15), dish: 0.06, wa: 0.03, wb: 0.022, disc: 0x6f7378 }); R.rim.userData.lo = 0;
  }

  // ============================================================
  // 크루저 · 캔디 레드 (05_models_vskin_moto.js MotoKit.cruiser 위에 — 좌표는 그 파일과 같음)
  // ============================================================
  function cruiserXmas(R) {
    const MK = MotoKit, b = R, st = R.steer, CR = 0xd8dcdf, GRN = 0x1d6a3a, S = MK.steerSetup(0.55, 0.05, 0.9);
    // 탱크 사탕 줄무늬: 탱크 단면(cruiser 와 같은 표)의 붉은 윗면에 비스듬한 흰 띠 넷 + 크림 경계에 금 핀스트라이프 (가운데 물방울 배지는 비켜감)
    const TS = [[0.31, 0.865, 0.05, 0.035, 0.04], [0.26, 0.885, 0.12, 0.065, 0.06], [0.12, 0.905, 0.155, 0.08, 0.08], [-0.02, 0.89, 0.145, 0.075, 0.075], [-0.12, 0.862, 0.1, 0.05, 0.05], [-0.17, 0.845, 0.05, 0.025, 0.025]];
    const tx = MK.loftX(TS, 2.2), f0 = (z, y) => tx(z, y) + 0.0025;
    for (const s of [1, -1]) {
      for (const z0 of [0.245, 0.185, 0.005, -0.055]) MK.decal(b.gloss, [[z0, 0.9], [z0 + 0.028, 0.9], [z0 - 0.012, 0.95], [z0 - 0.04, 0.95]], f0, SNOW, 'x', s, 2);
      const pin = []; for (let k = 0; k <= 12; k++) pin.push([lerp(0.27, -0.11, k / 12), 0.893]); for (let k = 12; k >= 0; k--) pin.push([lerp(0.27, -0.11, k / 12), 0.899]);
      MK.decal(b.gloss, pin, f0, 0xe0b850, 'x', s, 0);
    }
    // 전조등 화환 (핸들 뭉치와 함께 돎): 초록 고리 · 빨간 열매 · 금 리본 매듭
    S.into(st.gloss, (t) => {
      t.add(new THREE.TorusGeometry(0.113, 0.021, 5, 16), mtx(0, 0.8, 0.578), 0x1a5a2e);
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2, r = 0.113 + (k % 2 ? 0.012 : -0.008); berry(t, Math.cos(a) * r, 0.8 + Math.sin(a) * r, 0.598, 0.013, BERRY); }
      for (const sd of [1, -1]) t.add(new THREE.ConeGeometry(0.022, 0.05, 4), mtx(sd * 0.026, 0.68, 0.6, 0, 0, sd * (Math.PI / 2 + 0.3)), GOLD);
      ball(t, 0, 0.684, 0.602, 0.014, 0.012, 0.01, GOLD, 6);
    });
    // 뒤 짐받이 (크롬) + 리본 두른 선물 상자 둘 (초록 · 흰) + 금 · 빨강 리본과 나비 매듭
    for (const s of [1, -1]) { MK.rod(b.chrome, [s * 0.1, 0.815, -0.9], [s * 0.1, 0.815, -1.09], 0.007, CR, 5); MK.rod(b.chrome, [s * 0.1, 0.815, -1.06], [s * 0.12, 0.6, -0.96], 0.007, CR, 5); }
    for (const z of [-0.9, -1.09]) MK.rod(b.chrome, [-0.1, 0.815, z], [0.1, 0.815, z], 0.007, CR, 5);
    const gift = (x, y, z, w, h, d, ry, col, rib) => {
      const M = mtx(x, y + h / 2, z, 0, ry, 0);
      b.gloss.add(new THREE.BoxGeometry(w, h, d), M, col);
      b.gloss.add(new THREE.BoxGeometry(w + 0.004, h + 0.004, 0.022), M, rib); b.gloss.add(new THREE.BoxGeometry(0.022, h + 0.004, d + 0.004), M, rib);
      for (const sd of [1, -1]) b.gloss.add(new THREE.TorusGeometry(0.024, 0.007, 4, 8), mtx(x + sd * 0.022 * Math.cos(ry), y + h + 0.016, z - sd * 0.022 * Math.sin(ry), 0, ry + Math.PI / 2, 0), rib);
      ball(b.gloss, x, y + h + 0.008, z, 0.012, 0.009, 0.012, rib, 6);
    };
    gift(0, 0.822, -0.995, 0.19, 0.11, 0.17, 0.06, GRN, GOLD);
    gift(0.004, 0.934, -1.0, 0.12, 0.08, 0.11, -0.35, SNOW, CRED);
    // 캔디 케인 등받이 (동승석 뒤 · 빨강 · 흰 띠가 번갈아 · 갈고리는 바깥으로)
    for (const s of [1, -1]) {
      const pts = []; for (let k = 0; k <= 6; k++) pts.push([s * 0.085, 0.86 + k * 0.04, -0.865 - k * 0.004]);
      for (let k = 1; k <= 8; k++) { const a = k / 8 * Math.PI; pts.push([s * (0.085 + 0.045 * (1 - Math.cos(a))), 1.1 + Math.sin(a) * 0.045, -0.889]); }
      MK.sweep(b.gloss, pts, 0.012, (t) => (((t * 14) | 0) % 2 ? SNOW : CRED), 6);
    }
    MK.rod(b.chrome, [-0.085, 0.95, -0.876], [0.085, 0.95, -0.876], 0.007, CR, 5);
    return R;
  }

  const reg = (id, fn) => { if (VSKINS[id]) VehModels.register(id, fn); };
  reg('sedan_gt_xmas', () => CK.buildGT(VSKINS.sedan_gt_xmas, gtXmas));
  reg('sedan_hyper_xmas', () => CK.buildHyper(VSKINS.sedan_hyper_xmas, hyperXmas));
  reg('moto_cruiser_xmas', () => cruiserXmas(MotoKit.cruiser(VSKINS.moto_cruiser_xmas)));
})();
