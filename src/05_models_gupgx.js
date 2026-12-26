// ============================================================
// 05_models_gupgx.js — UPGRADE 시체 상자: UPGRADE 스킨으로 잡으면 시체 상자가 그 총의 테마로 (v28)
//  · 상자 key 끝에 '.i3' 처럼 테마(총 글자 i/p/n/t/r + 단계)를 붙인다 (05_items.js Crates · 06_combat.js killChar)
//    key 는 같이 하기 물건 알림(gadd)·스냅숏에 그대로 실려 가므로 다른 기기에서도 같은 테마 상자가 보인다 (옛 버전은 보통 상자)
//  · 단계가 오를수록: 강화 = 테마 도장·엠블럼 · 각성 = 발광 + 등장 효과 · 승천 = 전용 모양 · 과부하 = 지속 입자 · 완성 = 최종 모양 + 전용 연출
//    v28.6 초월(L6) = 떠 있는 상징 하나 더 · 피날레(L7) = 왕관·날개·기둥 (옛 버전은 i6·n7 같은 테마를 몰라 보통 상자)
//      ION = 티타늄 육각 캡슐 · 시안 코어 → 완성: 떠도는 이온 고리 · 시안 빛기둥 · 홀로그램 엠블럼
//      PRISM = 은테 크리스털 함 · 반투명 뚜껑 · 모서리 결정 → 완성: 도는 프리즘 · 무지개 빛기둥
//      NIGHTFALL = 비대칭 장갑 상자 · 가시 · 붉은 코어 → 완성: 바닥 붉은 룬 고리 · 보라 연기 · 붉은 에너지
//      v42.7 TIDE · ROSE 의 상자는 05_models_gup_tide.js · _rose.js 의 crate · crateTick · crateMote
//  · 줍기·상자 안 물건은 그대로(모양만). 뚜껑(userData.lid)은 뒤 모서리 경첩 — 다 비우면 열림(Crates.update)
// ============================================================
const UpgCrate = (() => {
  const SK = UPGM.SK, BY = {}; for (const id of UPGM.IDS) BY[SK[id].code] = id;   // i 이온 · p 프리즘 · n 나이트폴 · v42.7 t 어비스 타이드 · r 로즈 누아르
  const parse = (th) => { const m = /^([a-z])([1-7])$/.exec(th || ''); return m && BY[m[1]] ? { base: BY[m[1]], kind: SK[BY[m[1]]].kind, lv: +m[2], th } : null; };
  const themeOf = (key) => { const i = (key || '').indexOf('.'); return i < 0 ? '' : key.slice(i + 1); };
  const W = 0.84, H = 0.34, D = 0.46;
  const MATS = {}, TPL = {}, LIVE = new Set();
  const mat = (k, f) => MATS[k] || (MATS[k] = f());
  const std = (k, c, m, r, o = {}) => mat(k, () => new THREE.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r, envMap: Models.env, envMapIntensity: 0.8 }, o)));
  const glowM = (k, c) => mat(k, () => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
  const addM = (k, c, map, op = 1) => mat(k, () => new THREE.MeshBasicMaterial({ color: c, map: map || null, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const put = (p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o; };
  // 모서리를 깎은 판(위에서 본 모양)을 세로로 밀어 낸 몸체
  function chamferBox(w, h, d, k) { const s = new THREE.Shape(), x = w / 2, z = d / 2; s.moveTo(-x + k, -z); s.lineTo(x - k, -z); s.lineTo(x, -z + k); s.lineTo(x, z - k); s.lineTo(x - k, z); s.lineTo(-x + k, z); s.lineTo(-x, z - k); s.lineTo(-x, -z + k); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }
  let RUNE = null, STRIP = null;
  function runeTex() {
    if (RUNE) return RUNE;
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), C = 256; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 6;
    g.beginPath(); g.arc(C, C, 240, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(C, C, 200, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g.save(); g.translate(C + Math.cos(a) * 220, C + Math.sin(a) * 220); g.rotate(a + Math.PI / 2); g.beginPath(); const k = i % 3; if (k === 0) { g.moveTo(-8, -10); g.lineTo(0, 10); g.lineTo(8, -10); } else if (k === 1) { g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -10); g.lineTo(0, 10); } else { g.moveTo(-8, 10); g.lineTo(8, -10); g.moveTo(-8, -10); g.lineTo(-2, -4); } g.stroke(); g.restore(); }
    g.lineWidth = 4; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - Math.PI / 2; g.beginPath(); g.moveTo(C + Math.cos(a) * 196, C + Math.sin(a) * 196); g.lineTo(C + Math.cos(a + TAU / 3) * 196, C + Math.sin(a + TAU / 3) * 196); g.stroke(); }
    g.beginPath(); g.arc(C, C, 70, 0, TAU); g.stroke();
    const gr = g.createRadialGradient(C, C, 0, C, C, 120); gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(C, C, 120, 0, TAU); g.fill();
    return (RUNE = new THREE.CanvasTexture(c));
  }
  function stripTex() { if (STRIP) return STRIP; const c = document.createElement('canvas'); c.width = 16; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); return (STRIP = new THREE.CanvasTexture(c)); }
  function emblem(p, T, side, lv, y = H * 0.52) { const m = put(p, new THREE.PlaneGeometry(0.2, 0.2), mat('emb' + T.base + (lv >= 2 ? 'L' : 'D') + (lv >= 5 ? lv : ''), () => new THREE.MeshBasicMaterial({ map: UPGM.emblemTex(T.base, lv), transparent: true, depthWrite: false, toneMapped: lv < 2, polygonOffset: true, polygonOffsetFactor: -2 })), 0, y, side * (D / 2 + 0.004)); if (side < 0) m.rotation.y = Math.PI; return m; }
  // 바닥 그림자
  const shadow = (p) => { const s = put(p, new THREE.CircleGeometry(0.62, 24), mat('shd', () => new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false })), 0, 0.006, 0, -Math.PI / 2); s.scale.set(1, 0.62, 1); };

  // ---------- 모양 ----------
  function buildIon(T, out) {
    const L = T.lv, wh = std('i-wh', 0xe6eaee, 0.15, 0.36), bk = std('i-bk', 0x121417, 0.6, 0.45), sv = std('i-sv', 0xc8d0d8, 1, 0.18), cy = L >= 2 ? glowM('i-cy', 0x3ff0ff) : std('i-cyd', 0x1c6f7a, 0.2, 0.4, { emissive: 0x0c3a40 });
    const lid = new THREE.Group(); lid.name = 'lid'; lid.position.set(0, H, -D / 2); out.add(lid);   // 뚜껑은 이름으로 찾음(make) — 본보기 userData 에 물체를 두면 clone 이 JSON 으로 직렬화함
    if (L < 3) {
      // 강화·각성: 티타늄 화이트 상자 · 검은 모서리 기둥 · 시안 띠 · 앞 엠블럼
      put(out, box(W, H - 0.03, D), wh, 0, H / 2 + 0.015, 0); put(out, box(W + 0.01, 0.03, D + 0.01), bk, 0, 0.015, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(out, box(0.06, H, 0.06), bk, sx * (W / 2 - 0.02), H / 2, sz * (D / 2 - 0.02));
      put(out, box(W + 0.004, 0.016, D + 0.004), cy, 0, H * 0.72, 0);
      for (const sx of [-1, 1]) put(out, box(0.012, 0.05, 0.18), bk, sx * (W / 2 + 0.006), H * 0.45, 0);
      emblem(out, T, 1, L);
      put(lid, box(W + 0.02, 0.05, D + 0.01), wh, 0, 0.025, D / 2); put(lid, box(W * 0.6, 0.012, D * 0.55), bk, 0, 0.056, D / 2); put(lid, box(W * 0.5, 0.006, 0.012), cy, 0, 0.064, D / 2);
    } else {
      // 승천~: 육각 캡슐 — 모서리 깎은 몸체 · 양 끝 검은 장갑 마개 + 시안 통풍구 · 앞 코어 렌즈 · 뚜껑 위 육각 코어
      put(out, chamferBox(W - 0.1, H - 0.02, D, 0.08), wh, 0, 0.02, 0);
      put(out, box(W - 0.06, 0.03, D + 0.02), bk, 0, 0.015, 0);
      for (const sx of [-1, 1]) { put(out, chamferBox(0.08, H + 0.02, D + 0.04, 0.03), bk, sx * (W / 2 - 0.04), 0, 0); for (let i = 0; i < 3; i++) put(out, box(0.004, 0.012, D * 0.5), cy, sx * (W / 2 + 0.002), 0.09 + i * 0.07, 0); }
      put(out, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 6).rotateX(Math.PI / 2), sv, 0, H * 0.5, D / 2 + 0.008);
      put(out, new THREE.CylinderGeometry(0.05, 0.05, 0.024, 24).rotateX(Math.PI / 2), cy, 0, H * 0.5, D / 2 + 0.01).name = 'core';
      put(out, box(W - 0.12, 0.012, 0.006), cy, 0, H * 0.82, D / 2 + 0.002); put(out, box(W - 0.12, 0.012, 0.006), cy, 0, H * 0.82, -D / 2 - 0.002);
      emblem(out, T, -1, L, H * 0.5);
      put(lid, chamferBox(W - 0.08, 0.045, D + 0.01, 0.08), wh, 0, 0, D / 2);
      put(lid, new THREE.CylinderGeometry(0.11, 0.13, 0.03, 6), bk, 0, 0.06, D / 2); put(lid, new THREE.CylinderGeometry(0.07, 0.07, 0.02, 6), cy, 0, 0.08, D / 2).name = 'core2';
      for (const sx of [-1, 1]) put(lid, box(0.2, 0.008, 0.012), cy, sx * 0.22, 0.05, D / 2);
    }
    if (L >= 5) {
      // 완성: 떠도는 이온 고리 둘 · 시안 빛기둥 · 홀로그램 엠블럼
      const fx = new THREE.Group(); fx.name = 'fx'; out.add(fx);
      for (let i = 0; i < 2; i++) { const r = put(fx, new THREE.TorusGeometry(0.5 + i * 0.12, 0.008, 6, 48), addM('i-ring', 0x3ff0ff, null, 0.85), 0, 0.5 + i * 0.25, 0, Math.PI / 2); r.name = 'ring' + i; }
      const bm = put(fx, new THREE.CylinderGeometry(0.12, 0.2, 4.2, 16, 1, true), addM('i-beam', 0x3ff0ff, stripTex(), 0.3), 0, 2.1, 0); bm.name = 'beam';
      const hm = put(fx, new THREE.PlaneGeometry(0.42, 0.42), mat('i-holo' + L, () => new THREE.MeshBasicMaterial({ map: UPGM.emblemTex(T.base, L), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), 0, 1.25, 0); hm.name = 'holo';
    }
    if (L >= 6) {
      // 초월: 빛기둥 꼭대기에 떠 있는 특이점 구체 + 짐벌 고리 둘 · 피날레: 티타늄 왕관 날 8개 + 바닥 육각 고리
      const fx = out.getObjectByName('fx'); put(fx, new THREE.IcosahedronGeometry(0.085, 1), glowM('i-orb', 0xe8f8ff), 0, 1.75, 0).name = 'orb';
      for (let i = 0; i < 2; i++) put(fx, new THREE.TorusGeometry(0.15 + i * 0.045, 0.006, 6, 40), addM('i-gim', 0x9fd8ff, null, 0.9), 0, 1.75, 0).name = 'gim' + i;
      if (L >= 7) {
        const cr = new THREE.Group(); cr.name = 'crown'; cr.position.y = 0.98; fx.add(cr);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(cr, box(0.03, 0.24, 0.012), sv, Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46, 0, -a, 0.35); put(cr, box(0.006, 0.2, 0.016), cy, Math.cos(a) * 0.462, 0, Math.sin(a) * 0.462, 0, -a, 0.35); }
        put(cr, new THREE.TorusGeometry(0.46, 0.008, 6, 48), addM('i-ring', 0x3ff0ff, null, 0.85), 0, -0.1, 0, Math.PI / 2);
        put(fx, new THREE.RingGeometry(0.74, 0.8, 6), addM('i-hex', 0x9fd8ff, null, 0.8), 0, 0.02, 0, -Math.PI / 2).name = 'hex';
        put(fx, new THREE.RingGeometry(0.86, 0.88, 6), addM('i-hex', 0x9fd8ff, null, 0.8), 0, 0.02, 0, -Math.PI / 2).name = 'hex2';
      }
    }
  }
  function buildPrism(T, out) {
    const L = T.lv, wh = std('p-wh', 0xdfe7ec, 0.2, 0.28), sv = std('p-sv', 0xe2e8ee, 1, 0.14), cr = mat('p-cr' + (L >= 2 ? 'L' : ''), () => new THREE.MeshStandardMaterial({ color: 0xbfeeff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, envMap: Models.env, envMapIntensity: 1.6, emissive: L >= 2 ? 0x4aa8c8 : 0x0a1a22, depthWrite: false }));
    const ln = L >= 2 ? glowM('p-ln', 0xc8f6ff) : std('p-lnd', 0x9fb6c2, 0.6, 0.3);
    const lid = new THREE.Group(); lid.name = 'lid'; lid.position.set(0, H, -D / 2); out.add(lid);   // 뚜껑은 이름으로 찾음(make) — 본보기 userData 에 물체를 두면 clone 이 JSON 으로 직렬화함
    put(out, box(W, H - 0.03, D), wh, 0, H / 2 + 0.015, 0); put(out, box(W + 0.012, 0.03, D + 0.012), sv, 0, 0.015, 0);
    // 은 테: 모서리 세로 + 위아래 가로
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(out, box(0.02, H, 0.02), sv, sx * (W / 2), H / 2, sz * (D / 2));
    for (const sz of [-1, 1]) put(out, box(W, 0.012, 0.016), ln, 0, H * 0.7, sz * (D / 2 + 0.002));
    // 앞뒤 삼각 은 상감
    for (const sz of [1, -1]) for (const sx of [-0.3, 0.3]) put(out, new THREE.CircleGeometry(0.05, 3), sv, sx, H * 0.4, sz * (D / 2 + 0.003), 0, sz < 0 ? Math.PI : 0, Math.PI / 2);
    emblem(out, T, 1, L, H * 0.45);
    put(lid, box(W + 0.02, 0.04, D + 0.01), wh, 0, 0.02, D / 2);
    if (L < 3) put(lid, new THREE.OctahedronGeometry(0.07, 0), cr, 0, 0.06, D / 2).scale.set(1.6, 0.6, 1);
    else {
      // 승천~: 반투명 크리스털 뚜껑(깎은 다면체) · 모서리 결정 무리
      const cap = put(lid, new THREE.CylinderGeometry(0.3, 0.38, 0.1, 8), cr, 0, 0.09, D / 2); cap.scale.set(1.25, 1, 0.6);
      put(lid, new THREE.OctahedronGeometry(0.09, 0), cr, 0, 0.17, D / 2).scale.set(1.8, 0.9, 0.9);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) { const c = put(out, new THREE.ConeGeometry(0.025 - i * 0.004, 0.16 - i * 0.03, 6), cr, sx * (W / 2 - 0.01) + sx * i * 0.03, H + 0.05 - i * 0.02, sz * (D / 2 - 0.01) + sz * (i % 2) * 0.03, sz * 0.25 * (i + 1), 0, -sx * 0.3 * (i + 1)); c.name = 'gem'; }
    }
    if (L >= 5) {
      const fx = new THREE.Group(); fx.name = 'fx'; out.add(fx);
      for (let i = 0; i < 5; i++) { const o = put(fx, new THREE.OctahedronGeometry(0.06, 0), cr, 0, 0, 0); o.scale.set(0.7, 1.4, 0.7); o.name = 'orb' + i; }
      const bm = put(fx, new THREE.CylinderGeometry(0.11, 0.18, 4.2, 16, 1, true), mat('p-beam', () => new THREE.MeshBasicMaterial({ color: 0xffffff, map: stripTex(), transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })), 0, 2.1, 0); bm.name = 'beam';
      put(fx, new THREE.RingGeometry(0.62, 0.66, 6), addM('p-ring', 0xd8f6ff, null, 0.8), 0, 0.02, 0, -Math.PI / 2).name = 'ring0';
    }
    if (L >= 6) {
      // 초월: 바깥 베일(결정 10개가 천천히 돎) + 오로라 고리 · 피날레: 뒤에서 솟은 크리스털 날개 두 쌍 + 바닥 육각 별
      const fx = out.getObjectByName('fx'), ve = new THREE.Group(); ve.name = 'veil'; ve.position.y = 0.72; fx.add(ve);
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, s = put(ve, new THREE.OctahedronGeometry(0.05, 0), cr, Math.cos(a) * 0.92, 0.1 * Math.sin(i * 1.7), Math.sin(a) * 0.92, 0, -a, 0); s.scale.set(0.5, 2.2, 0.5); }
      put(fx, new THREE.TorusGeometry(0.92, 0.006, 6, 64), mat('p-aur', () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), 0, 0.72, 0, Math.PI / 2).name = 'aur';
      if (L >= 7) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.12, 0.04); sh.lineTo(0.66, 0.58); sh.lineTo(0.07, 0.2); sh.closePath(); const sg = new THREE.ShapeGeometry(sh);
        const wm = mat('p-wing', () => new THREE.MeshStandardMaterial({ color: 0xd8f4ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.55, envMap: Models.env, envMapIntensity: 1.8, emissive: 0x5aa8d8, side: THREE.DoubleSide, depthWrite: false }));
        for (const sx of [-1, 1]) for (let j = 0; j < 2; j++) { const w = put(fx, sg, wm, sx * 0.26, H + 0.14 + j * 0.1, -D / 2 + 0.04, 0, sx < 0 ? Math.PI : 0, j ? -0.3 : 0.12); w.scale.setScalar(1 - j * 0.28); w.name = 'wing'; w.userData.rz = j ? -0.3 : 0.12; w.userData.ph = j + (sx > 0 ? 0 : 0.5); }
        for (const r of [0, Math.PI / 3]) put(fx, new THREE.RingGeometry(0.84, 0.88, 3), addM('p-star', 0xffffff, null, 0.75), 0, 0.025, 0, -Math.PI / 2, 0, r).name = 'star';
      }
    }
  }
  function buildNight(T, out) {
    const L = T.lv, gr = std('n-gr', 0x1a1c20, 0.6, 0.42), gm = std('n-gm', 0x2c2f35, 0.95, 0.25), rd = L >= 2 ? glowM('n-rd', 0xff1a2e) : std('n-rdd', 0x5a0c16, 0.3, 0.5, { emissive: 0x2a0408 }), vi = L >= 2 ? glowM('n-vi', 0x8a2cff) : std('n-vid', 0x2a1840, 0.3, 0.5);
    const lid = new THREE.Group(); lid.name = 'lid'; lid.position.set(0, H, -D / 2); out.add(lid);   // 뚜껑은 이름으로 찾음(make) — 본보기 userData 에 물체를 두면 clone 이 JSON 으로 직렬화함
    put(out, box(W, H - 0.03, D), gr, 0, H / 2 + 0.015, 0); put(out, box(W + 0.01, 0.03, D + 0.01), gm, 0, 0.015, 0);
    // 비대칭: 앞면 왼쪽 큰 장갑판 + 붉은 칼자국 · 오른쪽 리벳 판
    put(out, box(W * 0.5, H * 0.7, 0.012), gm, -W * 0.22, H * 0.5, D / 2 + 0.006);
    put(out, box(W * 0.62, 0.012, 0.006), rd, 0.02, H * 0.42, D / 2 + 0.014, 0, 0, 0.32);
    for (let i = 0; i < 4; i++) put(out, new THREE.CylinderGeometry(0.009, 0.009, 0.01, 6).rotateX(Math.PI / 2), gm, W * 0.2 + (i % 2) * 0.12, H * 0.3 + Math.floor(i / 2) * 0.14, D / 2 + 0.006);
    put(out, box(0.006, H * 0.6, D * 0.6), vi, W / 2 + 0.003, H * 0.5, 0);
    emblem(out, T, -1, L, H * 0.5);
    put(lid, box(W + 0.02, 0.045, D + 0.01), gr, 0, 0.022, D / 2); put(lid, box(W * 0.7, 0.01, 0.012), rd, -0.04, 0.05, D / 2 + 0.05, 0, 0.18, 0);
    if (L >= 3) {
      // 승천~: 비스듬한 장갑 쐐기 · 모서리 가시 · 뚜껑 칼날 능선 + 붉은 코어
      for (const sx of [-1, 1]) { const wg = put(out, new THREE.CylinderGeometry(0.0, 0.16, D + 0.04, 3), gm, sx * (W / 2 + 0.02), H * 0.45, 0, Math.PI / 2, 0, sx * Math.PI / 2); wg.scale.set(1, 1, 0.5); }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(out, new THREE.ConeGeometry(0.022, 0.12, 4), gm, sx * (W / 2 - 0.02), H + 0.05, sz * (D / 2 - 0.02), sz * 0.35, 0, -sx * 0.35);
      put(lid, box(0.03, 0.05, D * 0.9), gm, 0.1, 0.07, D / 2, 0, 0, 0.2);
      put(lid, new THREE.OctahedronGeometry(0.05, 0), rd, -0.12, 0.08, D / 2).name = 'core2';
      put(lid, new THREE.TorusGeometry(0.07, 0.006, 4, 6), rd, -0.12, 0.055, D / 2, Math.PI / 2);
    }
    if (L >= 5) {
      const fx = new THREE.Group(); fx.name = 'fx'; out.add(fx);
      put(fx, new THREE.PlaneGeometry(2.4, 2.4), addM('n-rune', 0xff1a2e, runeTex(), 0.75), 0, 0.02, 0, -Math.PI / 2).name = 'rune';
      const bm = put(fx, new THREE.CylinderGeometry(0.08, 0.26, 3.6, 12, 1, true), addM('n-beam', 0xff1a2e, stripTex(), 0.3), 0, 1.8, 0); bm.name = 'beam';
      put(fx, new THREE.TorusGeometry(0.55, 0.01, 4, 6), addM('n-ring', 0x8a2cff, null, 0.8), 0, 0.6, 0, Math.PI / 2).name = 'ring0';
    }
    if (L >= 6) {
      // 초월: 떠 있는 이클립스(검은 구 + 붉은 코로나 가시 + 보라 고리 — 늘 카메라를 봄) · 피날레: 그림자 날개 세 쌍(붉은 날) + 모서리 붉은 기둥 넷
      const fx = out.getObjectByName('fx'), ec = new THREE.Group(); ec.name = 'ecl'; ec.position.y = 1.55; fx.add(ec);
      put(ec, new THREE.SphereGeometry(0.12, 20, 14), mat('n-blk', () => new THREE.MeshBasicMaterial({ color: 0x030205 })), 0, 0, 0);
      const co = new THREE.Group(); co.name = 'cor'; ec.add(co); put(co, new THREE.TorusGeometry(0.135, 0.014, 6, 40), addM('n-cor', 0xff1a2e, null, 0.95), 0, 0, -0.01);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 0.17 + (i % 2) * 0.02; put(co, new THREE.ConeGeometry(0.014, 0.08 + (i % 2) * 0.05, 4), addM('n-sp', 0xff3a4a, null, 0.85), Math.cos(a) * r, Math.sin(a) * r, -0.01, 0, 0, a - Math.PI / 2); }
      put(ec, new THREE.TorusGeometry(0.25, 0.005, 4, 40), addM('n-ring', 0x8a2cff, null, 0.8), 0, 0, -0.02);
      if (L >= 7) {
        const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.7, 0.36); sh.lineTo(0.5, 0.3); sh.lineTo(0.06, 0.1); sh.closePath(); const sg = new THREE.ShapeGeometry(sh), wm = std('n-wg', 0x0b0a10, 0.7, 0.35, { side: THREE.DoubleSide });
        for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) { const rz = 0.25 + j * 0.32, w = put(fx, sg, wm, sx * 0.22, H + 0.06, -D / 2 + 0.03 + j * 0.02, 0, sx < 0 ? Math.PI : 0, rz); w.name = 'wing'; w.userData.rz = rz; w.userData.ph = j * 0.7 + (sx > 0 ? 0 : 0.4); put(w, box(0.74, 0.008, 0.004), rd, 0.36, 0.19, 0.003, 0, 0, Math.atan2(0.36, 0.7)); }
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(fx, new THREE.CylinderGeometry(0.025, 0.05, 2.2, 8, 1, true), addM('n-pil', 0xff1a2e, stripTex(), 0.42), sx * (W / 2 + 0.05), 1.1, sz * (D / 2 + 0.05)).name = 'pil';
      }
    }
  }
  const KITX = { box, put, chamferBox, std, glowM, addM, mat, stripTex, emblem, W, H, D };   // v42.7 스킨 파일(05_models_gup_*.js crate)이 쓰는 도구
  function template(th) {
    if (TPL[th]) return TPL[th];
    const T = parse(th), out = new THREE.Group(); shadow(out);
    if (UPGX[T.kind]) UPGX[T.kind].crate(T, out, KITX); else if (T.kind === 'ion') buildIon(T, out); else if (T.kind === 'prism') buildPrism(T, out); else buildNight(T, out);
    out.traverse((o) => { if (o.isMesh) { o.castShadow = o.material && !o.material.transparent && o.material.type !== 'MeshBasicMaterial'; o.userData.noSkin = true; } });
    return (TPL[th] = out);
  }
  // Crates.ensure 가 부름: 테마 상자 모델(없으면 null → 보통 상자)
  function make(key) {
    const T = parse(themeOf(key)); if (!T) return null;
    const m = template(T.th).clone(true); m.userData.lid = m.getObjectByName('lid'); m.userData.uc = { T, t: Math.random() * 10, born: 0, fx: m.getObjectByName('fx') };
    LIVE.add(m); return m;
  }
  // 등장 효과 (각성부터 · 가까이 있을 때만)
  function spawn(m) {
    const u = m.userData.uc; if (!u || u.T.lv < 2 || !G.camera || !G.scene) return;
    if (m.position.distanceTo(G.camera.position) > 90) return;
    u.born = 1.2;
    if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('crate', 'upg' + u.T.kind, m.position, false, false, u.T.lv);
    const P = GunSkin.fx.pool(G.scene), em = GunSkin.fx.emit, S = SK[u.T.base], c = m.position, q = new THREE.Vector3(), L = u.T.lv, n = 18 + L * 8, XK = UPGX[u.T.kind], any = () => S.pal[(Math.random() * S.pal.length) | 0];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, sp = 1.2 + Math.random() * (0.8 + L * 0.3);
      q.set(c.x + Math.cos(a) * 0.3, c.y + 0.2, c.z + Math.sin(a) * 0.3);
      const col = XK ? any() : u.T.kind === 'prism' ? GunSkin.PRISM[i % 6] : u.T.kind === 'night' ? (i % 3 ? 0xff1a2e : 0x8a2cff) : (i % 3 ? 0x3ff0ff : 0xffffff);
      em(P, q, Math.cos(a) * sp, 0.6 + Math.random() * 1.6, Math.sin(a) * sp, col, 0.06 + Math.random() * 0.05, 0.5 + Math.random() * 0.4, { drag: u.T.kind === 'tide' ? 1 : 2.5, g: u.T.kind === 'night' ? -1 : u.T.kind === 'tide' ? -5 : u.T.kind === 'rose' ? -1.4 : -2.5, sq: u.T.kind !== 'night' && u.T.kind !== 'tide', so: 0.6 });
    }
    if (L >= 5) for (let i = 0; i < 16; i++) { q.set(c.x, c.y + 0.4 + i * 0.35, c.z); em(P, q, 0, 1.5, 0, S.acc, 0.18, 0.6, { grow: 1, so: 0.3 }); }
    if (L >= 6) for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; q.set(c.x, c.y + 0.05, c.z); em(P, q, Math.cos(a) * 3.2, 0.2, Math.sin(a) * 3.2, u.T.kind === 'prism' ? GunSkin.PRISM[i % 6] : i % 2 ? (XK ? S.acc2 : 0xffffff) : S.acc, 0.07, 0.6, { drag: 3, sq: u.T.kind !== 'night' && u.T.kind !== 'tide', so: 0.5 }); }   // 초월: 바닥을 훑는 고리
    if (L >= 7) for (let i = 0; i < 20; i++) { q.set(c.x + (Math.random() - 0.5) * 0.6, c.y + 1.5 + Math.random() * 0.4, c.z + (Math.random() - 0.5) * 0.6); em(P, q, (Math.random() - 0.5) * 2.4, (Math.random() - 0.3) * 2, (Math.random() - 0.5) * 2.4, XK ? any() : u.T.kind === 'prism' ? GunSkin.PRISM[i % 6] : u.T.kind === 'night' ? (i % 3 ? 0xff1a2e : 0x8a2cff) : (i % 3 ? 0x9fd8ff : 0xffffff), 0.08, 0.9, { drag: 2, g: -1, sq: u.T.kind !== 'night' && u.T.kind !== 'tide', so: 0.5 }); }   // 피날레: 상징에서 터지는 조각
  }
  // 초월·피날레 움직임: ION 구체 위아래 + 짐벌 회전 · 왕관 회전 / PRISM 베일 회전 + 오로라 색 · 날개 퍼덕 / NIGHTFALL 이클립스가 카메라를 보고 코로나 회전 · 날개 · 기둥 맥박
  const _qq = new THREE.Quaternion();
  function beyond(m, u, f, k) {
    if (!u.b6) { u.b6 = {}; for (const n of ['orb', 'gim0', 'gim1', 'crown', 'hex', 'veil', 'aur', 'ecl', 'cor']) u.b6[n] = f.getObjectByName(n); u.b6.wings = []; f.traverse((o) => { if (o.name === 'wing') u.b6.wings.push(o); }); }
    const B = u.b6, y = 0.04 * Math.sin(k * 1.6);
    if (B.orb) { B.orb.position.y = 1.75 + y; B.orb.rotation.y = k * 1.4; }
    if (B.gim0) { B.gim0.position.y = 1.75 + y; B.gim0.rotation.set(k * 1.3, k * 0.4, 0); } if (B.gim1) { B.gim1.position.y = 1.75 + y; B.gim1.rotation.set(Math.PI / 2, k * 0.9, k * 0.5); }
    if (B.crown) B.crown.rotation.y = k * 0.45; if (B.hex) B.hex.rotation.z = -k * 0.2;
    if (B.veil) { B.veil.rotation.y = -k * 0.35; B.veil.position.y = 0.72 + 0.05 * Math.sin(k * 0.9); } if (B.aur) B.aur.material.color.setHSL((k * 0.15) % 1, 0.8, 0.7);
    if (B.ecl) { B.ecl.position.y = 1.55 + y; if (G.camera) B.ecl.quaternion.copy(_qq.copy(m.quaternion).invert().multiply(G.camera.quaternion)); } if (B.cor) B.cor.rotation.z = k * 0.6;
    for (const w of B.wings) w.rotation.z = w.userData.rz + 0.09 * Math.sin(k * 1.7 + w.userData.ph);
    if (MATS['n-pil']) MATS['n-pil'].opacity = 0.32 + 0.12 * Math.sin(k * 2.6);
  }
  // 매 프레임 (GunSkin.update): 떠도는 고리·빛기둥·룬·프리즘 · 지속 입자(과부하~) · 발광 맥박
  let T0 = 0;
  const _v = new THREE.Vector3();
  function tick(dt) {
    if (!LIVE.size) return;
    T0 += dt; const t = T0;
    // 같은 종류 재질을 한 번에 맥박 (상자마다가 아니라)
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.4); if (MATS['i-cy']) MATS['i-cy'].color.setRGB(0.25 * pulse, 0.94 * pulse, pulse);
    if (MATS['n-rd']) { const f = 0.7 + 0.3 * Math.sin(t * 3.1) + (Math.random() < 0.04 ? 0.3 : 0); MATS['n-rd'].color.setRGB(f, 0.1 * f, 0.18 * f); }
    if (MATS['p-crL']) MATS['p-crL'].emissive.setHSL((t * 0.05) % 1, 0.5, 0.35 + 0.08 * Math.sin(t * 1.7));
    if (MATS['p-ln']) MATS['p-ln'].color.setHSL((0.52 + 0.08 * Math.sin(t * 0.6)) % 1, 0.6, 0.85);
    if (MATS['p-beam']) MATS['p-beam'].color.setHSL((t * 0.12) % 1, 0.8, 0.7);
    const cam = G.camera, P = G.scene ? GunSkin.fx.pool(G.scene) : null, em = GunSkin.fx.emit;
    for (const m of LIVE) {
      if (!m.parent) { LIVE.delete(m); continue; }
      if (!m.visible) continue;
      const u = m.userData.uc, L = u.T.lv; u.t += dt;
      if (u.born > 0) u.born -= dt;
      if (u.fx) {
        const f = u.fx, k = u.t;
        if (UPGX[u.T.kind]) UPGX[u.T.kind].crateTick(f, k, u, MATS);
        else if (u.T.kind === 'ion') { const r0 = f.getObjectByName('ring0'), r1 = f.getObjectByName('ring1'), h = f.getObjectByName('holo'), b = f.getObjectByName('beam'); if (r0) { r0.position.y = 0.5 + 0.06 * Math.sin(k * 1.3); r0.rotation.y = k * 0.6; r0.rotation.x = Math.PI / 2 + 0.15 * Math.sin(k); } if (r1) { r1.position.y = 0.78 + 0.06 * Math.sin(k * 1.3 + 1.5); r1.rotation.y = -k * 0.4; r1.rotation.x = Math.PI / 2 - 0.15 * Math.sin(k * 0.8); } if (h) { h.rotation.y = k * 0.9; h.position.y = 1.25 + 0.04 * Math.sin(k * 2); } if (b) b.material.opacity = 0.22 + 0.08 * Math.sin(k * 3); }
        else if (u.T.kind === 'prism') { for (let i = 0; i < 5; i++) { const o = f.getObjectByName('orb' + i); if (!o) continue; const a = k * 0.7 + i / 5 * TAU; o.position.set(Math.cos(a) * 0.62, 0.55 + 0.12 * Math.sin(k * 1.4 + i), Math.sin(a) * 0.62); o.rotation.y = k * 1.5 + i; } const r = f.getObjectByName('ring0'); if (r) r.rotation.z = k * 0.4; }
        else { const r = f.getObjectByName('rune'); if (r) { r.rotation.z = k * 0.25; r.material.opacity = 0.55 + 0.2 * Math.sin(k * 2.2); } const rg = f.getObjectByName('ring0'); if (rg) { rg.position.y = 0.6 + 0.1 * Math.sin(k * 1.1); rg.rotation.z = -k * 0.8; } }
        if (L >= 6 && !UPGX[u.T.kind]) beyond(m, u, f, k);
      }
      // 지속 입자 (과부하~) · 가까울 때만
      if (L >= 4 && P && cam && Math.random() < dt * (L >= 5 ? 9 : 5)) {
        if (m.position.distanceTo(cam.position) > 45) continue;
        const c = m.position;
        if (UPGX[u.T.kind]) UPGX[u.T.kind].crateMote(P, em, c, _v, L);
        else if (u.T.kind === 'ion') { _v.set(c.x + (Math.random() - 0.5) * 0.7, c.y + 0.3 + Math.random() * 0.2, c.z + (Math.random() - 0.5) * 0.4); em(P, _v, 0, 0.35 + Math.random() * 0.3, 0, Math.random() < 0.3 ? 0xffffff : 0x3ff0ff, 0.035, 1.1, { sq: 1, so: 0.5 }); }
        else if (u.T.kind === 'prism') { const a = Math.random() * TAU, r = 0.3 + Math.random() * 0.5; _v.set(c.x + Math.cos(a) * r, c.y + 0.2 + Math.random() * 0.8, c.z + Math.sin(a) * r); em(P, _v, 0, 0.08, 0, GunSkin.PRISM[Math.floor(Math.random() * 6)], 0.05, 0.9, { grow: -0.5, so: 0.4 }); }
        else { _v.set(c.x + (Math.random() - 0.5) * 0.8, c.y + 0.25, c.z + (Math.random() - 0.5) * 0.5); if (L >= 5 && Math.random() < 0.4) em(P, _v, 0, 0.25, 0, 0x3a1060, 0.45 + Math.random() * 0.3, 1.8, { grow: 1.4, so: 0.65, a: 0.6 }); else em(P, _v, (Math.random() - 0.5) * 0.2, 0.5 + Math.random() * 0.4, (Math.random() - 0.5) * 0.2, Math.random() < 0.75 ? 0xff1a2e : 0xff6a3a, 0.035, 1.0, { g: 0.1, so: 0.5 }); }
      }
    }
  }
  return { make, spawn, tick, parse, themeOf, _live: LIVE };
})();
