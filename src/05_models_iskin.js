// ============================================================
// 05_models_iskin.js — v26 투척 무기·회복 아이템 스킨: 색이 아니라 모양이 바뀐다
//  · 스킨 표는 04_skins_item.js (Body.SKINS — slot 't_<투척 id>'·'h_<회복 id>', shape = 아래 ISHAPE 의 열쇠)
//  · 모양 생성기는 05_models_iskin_throw.js · 05_models_iskin_heal.js 가 ISHAPE 에 등록한다
//    좌표 = 기본 아이템 모델(05_models.js ITEMB)과 같음: 바닥 가운데가 원점, 위가 +y — 손에 든 자리(04_motion.js HOLD_POSE)·바닥 모양이 그대로 맞음
//  · 캐릭터가 낀 스킨 = c.look['t_' 또는 'h_' + 아이템] (창고에서 장착 → SETTINGS.look → 파티원·봇도 같은 길)
//  · 바닥에 떨어진 것·가방 속 아이콘은 기본 모양 (스킨은 그 사람의 꾸밈) · 손에 든 것 · 날아가는 투척물 · 진열대 · 썸네일만 스킨
//  · 성능은 기본과 똑같다: 사용 시간 · 회복량 · 신관 · 피해 · 범위 · 연막 가림 · 섬광 밝기 (스킨은 겉모습 · 궤적 색 · 장식만)
//  · 관절 모델(움직이는 부품): 모양에 parts 가 있으면 부품마다 따로 합쳐 그룹으로 잇는다 (09_player_iskin.js 동작표가 채널 4개로 움직임)
//    parts = { 이름: { at: [x, y, z](부모 기준 회전 축 자리), parent, build(g, K, S), ch: 채널(0~3), mode: 'rx'|'ry'|'rz'(rad × k) · 'move'(v × 값 m) · 'scale'(크기 1 + 값) · 'show'(크기 = 값, 0 이면 숨음) · 'hide'(크기 = 1 - 값),
//              k, v: [x, y, z], spin: ['x'|'y'|'z', 초당 rad](늘 도는 부품 — 구름 · 고리), pulse: [빠르기, 최소, 최대](늘 숨 쉬는 크기) } }
// ============================================================
const ISHAPE = {};   // 모양 id → { item, build(g, K, S) 또는 parts, trail: 날아가는 꼬리 색, tail: 꼬리 굵기, burst: 터질 때 장식 { c, c2, n }, smoke: 연기 색, heal: 회복 완료 효과 색 }
const ItemSkin = (() => {
  const TH = ['frag', 'smoke', 'molotov', 'flash', 'impact', 'zonegren'], HE = ['bandage', 'firstaid', 'medkit', 'drink', 'pills'];
  const ITEMS_ = TH.concat(HE);
  const slotOf = (item) => (TH.includes(item) ? 't_' : 'h_') + item;
  // 이 아이템의 스킨이면 스킨 표 항목, 아니면 null
  function skinOf(item, skinId) {
    const S = skinId && Body.SKINS[skinId], D = S && ISHAPE[S.shape];
    return S && D && D.item === item && S.slot === slotOf(item) ? S : null;
  }
  const ofLook = (look, item) => { if (!look || !item || !ITEMS_.includes(item)) return null; const id = look[slotOf(item)]; return skinOf(item, id) ? id : null; };
  const ofChar = (c, item) => (c ? ofLook(c.look, item) : null);
  const shapeOf = (skinId) => { const S = skinId && Body.SKINS[skinId]; return S ? ISHAPE[S.shape] || null : null; };
  const KIT = () => Object.assign({}, MeleeSkin.KIT, { glass: Models.CLS.glass });

  // ---------- 모델 ----------
  //  root.userData.ir = { parts: [{ g, ch, mode, k, v, p0 }], auto: [{ g, ax, rate, pulse }] } — 채널 값 0 = 만든(기본) 모습
  function rigModel(skinId, S, D) {
    const root = new THREE.Group(), grp = {}, ir = { parts: [], auto: [] }, K = KIT();
    for (const name in D.parts) {
      const P = D.parts[name], g = new THREE.Group();
      if (P.at) g.position.fromArray(P.at);
      (P.parent ? grp[P.parent] : root).add(g);
      g.add(Models.cluster('iskin:' + skinId + ':' + name, (gg) => P.build(gg, K, S)));
      grp[name] = g;
      if (P.ch !== undefined) ir.parts.push({ g, ch: P.ch, mode: P.mode || 'rx', k: P.k !== undefined ? P.k : 1, v: P.v || [0, 0, 0], p0: g.position.clone() });
      if (P.spin || P.pulse) ir.auto.push({ g, ax: P.spin ? P.spin[0] : null, rate: P.spin ? P.spin[1] : 0, pulse: P.pulse || null });
    }
    root.userData.ir = ir; root.userData.irGrp = grp; setParts(root, [0, 0, 0, 0]);   // 기본 모습 (show 부품은 숨김)
    // 늘 도는·숨 쉬는 부품: 그려질 때만 (보이지 않는 것은 계산하지 않음)
    if (ir.auto.length) {
      let m = null; root.traverse((o) => { if (!m && o.isMesh) m = o; });
      if (m) m.onBeforeRender = () => { const t = performance.now() / 1000; for (const a of ir.auto) { if (a.ax) a.g.rotation[a.ax] = t * a.rate; if (a.pulse) a.g.scale.setScalar(lerp(a.pulse[1], a.pulse[2], 0.5 + 0.5 * Math.sin(t * a.pulse[0]))); } };
    }
    return root;
  }
  const BAD = new Set();
  // 이 아이템 + 스킨 모델 (스킨이 없거나 다른 아이템 것이면 기본 모델) — 같은 스킨은 지오메트리를 한 번만 만들어 공유
  function model(item, skinId) {
    const S = skinOf(item, skinId);
    if (!S || BAD.has(skinId)) return Models.display(item);
    const D = ISHAPE[S.shape];
    try { return D.parts ? rigModel(skinId, S, D) : Models.cluster('iskin:' + skinId, (g) => D.build(g, KIT(), S)); }
    catch (e) { BAD.add(skinId); console.warn('아이템 스킨 모양 실패', skinId, e); return Models.display(item); }
  }
  // 부품 채널 (09_player_iskin.js): ch = [a, b, c, d]
  function setParts(o, ch) {
    const ir = o && o.userData.ir; if (!ir) return;
    for (const P of ir.parts) {
      const v = ch[P.ch] || 0;
      if (P.mode === 'move') P.g.position.set(P.p0.x + P.v[0] * v, P.p0.y + P.v[1] * v, P.p0.z + P.v[2] * v);
      else if (P.mode === 'scale') P.g.scale.setScalar(Math.max(0.001, 1 + v));   // 1 + 값 (번쩍 커짐)
      else if (P.mode === 'show' || P.mode === 'hide') { const s = P.mode === 'show' ? v : 1 - v; P.g.visible = s > 0.01; P.g.scale.setScalar(Math.max(0.001, s)); }   // show: 값만큼 보임(0 = 숨음) · hide: 1 - 값
      else P.g.rotation[P.mode[1]] = v * P.k;
    }
  }
  // 경기 시작(로딩 화면): 이번 경기에 나오는 스킨 모양을 미리 만듦 (주울 때·던질 때 끊기지 않게)
  function warm(chars) {
    const seen = new Set();
    for (const c of chars || []) for (const it of ITEMS_) { const s = ofChar(c, it); if (s && !seen.has(s)) { seen.add(s); model(it, s); } }
  }
  return { model, setParts, warm, ofChar, ofLook, skinOf, slotOf, shapeOf, THROWS: TH, HEALS: HE, ITEMS: ITEMS_ };
})();

// ---------- 효과: 날아가는 꼬리 · 터질 때 장식 · 회복 완료 · 1인칭 불꽃 ----------
//  모두 장식만 — 피해·범위·가림은 06_combat.js 가 기본 그대로 계산 (색 테두리·불똥 몇 개)
const ItemFx = (() => {
  // 날아가는 투척물 꼬리 (06_combat.js stepProjectiles 가 프레임마다)
  function proj(p, dt) {
    const D = p.skin && ItemSkin.shapeOf(p.skin); if (!D || !D.trail) return;
    p.trT = (p.trT || 0) - dt; if (p.trT > 0) return; p.trT = 0.028;
    if (G.camera && Math.hypot(p.x - G.camera.position.x, p.z - G.camera.position.z) > 70) return;
    const c = Array.isArray(D.trail) ? D.trail[(Math.random() * D.trail.length) | 0] : D.trail, s = D.tail || 0.09;
    FX.puff(p.x, p.y + 0.04, p.z, c, s, 0.3, 1.4, 0.1);
    if (D.spark && Math.random() < 0.35) FX.puff(p.x + rnd(-0.08, 0.08), p.y + rnd(-0.05, 0.1), p.z + rnd(-0.08, 0.08), D.spark, s * 0.45, 0.14, 0.6, 0);
  }
  // 터질 때 장식 (기본 폭발·불·연막은 그대로, 둘레에 스킨 색 불똥·고리만)
  function burst(p) {
    const D = p.skin && ItemSkin.shapeOf(p.skin), B = D && D.burst; if (!B) return;
    if (G.player && Math.hypot(p.x - G.player.pos.x, p.z - G.player.pos.z) > 160) return;
    const n = B.n || 10, r = B.r || 2.2;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.2, 0.2), d = r * rnd(0.6, 1); FX.puff(p.x + Math.cos(a) * d, p.y + rnd(0.1, 0.5), p.z + Math.sin(a) * d, i % 2 ? B.c : (B.c2 || B.c), rnd(0.25, 0.45), rnd(0.35, 0.7), 2.2, rnd(0.2, 1.2)); }
    if (B.flash && FX.flashBurst) FX.flashBurst(p.x, p.y + 0.3, p.z, B.flash, 0.5);
    if (B.scorch) { let x = p.x, z = p.z, a = Math.random() * TAU; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { a += rnd(-0.9, 0.9); x += Math.cos(a) * 0.32; z += Math.sin(a) * 0.32; FX.puff(x, groundAt(x, z, p.y + 0.5) + 0.05, z, B.scorch, 0.22, 2.2, 0.3, 0); if (j === 4) { x = p.x; z = p.z; a = i * 1.6 + Math.random(); } } }   // 바닥에 번개 모양 그을음 (2초)
  }
  // 회복 완료 (09_player.js 회복이 끝난 순간 · 내 캐릭터는 화면 가장자리 맥박, 다른 사람은 몸 둘레 불똥)
  function healDone(c, id) {
    const sk = ItemSkin.ofChar(c, id), D = sk && ItemSkin.shapeOf(sk); if (!D || !D.heal) return;
    if (c.isPlayer && typeof HUD !== 'undefined' && HUD.skinPulse) HUD.skinPulse(D.heal);
    if (G.player && Math.hypot(c.pos.x - G.player.pos.x, c.pos.z - G.player.pos.z) > 60) return;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; FX.puff(c.pos.x + Math.cos(a) * 0.45, c.pos.y + 0.2 + i * 0.13, c.pos.z + Math.sin(a) * 0.45, D.heal, 0.12, 0.55, 1.5, 0.9); }
  }
  // 1인칭 장면의 작은 불꽃·번쩍임 (동작표 E 이벤트) — 가산 혼합 스프라이트 몇 개를 돌려 씀
  let pool = null, pi = 0, tex = null;
  function sprite() {
    if (!tex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(cv); }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    s.visible = false; s.renderOrder = 5; s.userData = { life: 0, max: 1, s0: 0.02, grow: 1, v: new THREE.Vector3() }; return s;
  }
  const _w = new THREE.Vector3();
  // o: 기준 물체(손에 든 모델) · at: 그 물체 로컬 자리 · c: 색 · n: 개수 · size(m) · life(초) · spread(m/s)
  function vmSpark(scene, o, at, c, n = 3, size = 0.02, life = 0.18, spread = 0.25) {
    if (!scene || !o) return;
    if (!pool) { pool = []; for (let i = 0; i < 18; i++) pool.push(sprite()); }
    o.updateWorldMatrix(true, false); _w.fromArray(at || [0, 0, 0]).applyMatrix4(o.matrixWorld);
    for (let i = 0; i < n; i++) {
      const s = pool[pi++ % pool.length]; if (s.parent !== scene) scene.add(s);
      s.position.copy(_w); s.material.color.setHex(c); s.visible = true;
      const u = s.userData; u.life = u.max = life * (0.7 + Math.random() * 0.6); u.s0 = size * 0.4 * (0.7 + Math.random() * 0.6); u.grow = i ? 0.3 : 0.9; s.scale.setScalar(u.s0); s.material.opacity = 1;   // 눈앞 0.3m — 작게 (크면 화면이 하얗게 덮임)
      u.v.set(rnd(-1, 1), rnd(-0.3, 1), rnd(-1, 1)).multiplyScalar(i ? spread : 0);
    }
  }
  function update(dt) {
    if (!pool) return;
    for (const s of pool) if (s.visible) { const u = s.userData; u.life -= dt; if (u.life <= 0) { s.visible = false; continue; } const k = 1 - u.life / u.max; s.scale.setScalar(u.s0 * (1 + k * u.grow)); s.material.opacity = 1 - k * k; s.position.addScaledVector(u.v, dt); }
  }
  return { proj, burst, healDone, vmSpark, update };
})();
