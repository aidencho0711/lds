// ============================================================
// 06_combat_lob_hv.js — v31 중화기 상자(hv) 스킨 효과: 쏠 때 · 날아가는 탄/신호탄 · 신호탄 터짐 · 들고 있는 동안 (스킨 목록은 05_models_gskin_hv.js)
//  · 쏠 때: 박격포는 포구(meta.tipPos)에서 관 방향으로 (GunSkin.shot 은 수평 총구 기준이라 박격포 스킨만 여기서 대신)
//    슈퍼레어 = 약한 불티 · 천둥 포격 = 포구에서 튀는 전기 줄기 · 유성 낙하 = 다섯 갈래 별빛 · 불사조(플레어건) = 부채꼴 불꽃 깃털
//  · 날아가는 동안 (LOB_TRAIL · LOB_PROJ): 천둥 포격 = 번개 띠를 두른 먹색 포탄이 전기를 튀기며 · 유성 낙하 = 빛나는 머리와 별가루 꼬리(떨어질 때 더 밝게)
//    불사조 = 신호탄이 날개를 치는 불새가 되어 솟아오름
//  · 불사조 신호탄 터짐 (LOB_BURST): 하늘을 덮는 거대한 불사조(날개 폭 약 25m)가 날개를 펴고 천천히 내려오며(약 14초) 불꽃 깃털을 흩뿌림
//    가슴에 기본 신호탄과 같은 붉은 불빛 · 연기 · 주변을 붉게 비춤 → 보급 신호로 또렷이 읽힘. 보급 요청·높이 조건은 그대로 (06_combat_lob.js)
//  · 크롬 신호(슈퍼레어 플레어건)는 신호탄 불꽃만 진홍빛 · 효과음은 가까운 기존 스킨 소리를 빌림 (천둥 = storm · 유성 = frontier · 불사조 = ember)
// ============================================================
(() => {
  const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _q = new THREE.Vector3(), _v = new THREE.Vector3(), _qi = new THREE.Quaternion();
  const E = (...a) => GunSkin.fx.emit(...a);
  const pick = (fx) => fx.pal[(Math.random() * fx.pal.length) | 0];
  const camD = (p) => (G.camera ? p.distanceTo(G.camera.position) : 0);
  // _d 에 수직인 두 축
  function perp() { _r.crossVectors(_d, Math.abs(_d.y) > 0.9 ? _u.set(1, 0, 0) : _u.set(0, 1, 0)).normalize(); _u.crossVectors(_r, _d).normalize(); }

  // ---------- 쏠 때 (_p 포구 · _d 쏜 방향 · k 크기) ----------
  const SHOT = {
    lite(P, k, fx) {
      E(P, _p, 0, 0, 0, fx.c, 0.12 * k, 0.06, { grow: 0.8 });
      for (let i = 0; i < 6; i++) { const sp = 1.2 + Math.random() * 2.2; E(P, _p, _d.x * sp + rnd(-0.6, 0.6), _d.y * sp + rnd(-0.6, 0.6) + (fx.kind === 'ember' ? 0.5 : 0), _d.z * sp + rnd(-0.6, 0.6), Math.random() < 0.6 ? fx.c : fx.c2, (0.007 + Math.random() * 0.006) * k, 0.16 + Math.random() * 0.14, { drag: 4, g: fx.kind === 'ember' ? 0.6 : -1.2 }); }
    },
    // 천둥: 흰 섬광 + 파란 빛 · 포구에서 바깥으로 꺾여 뻗는 전기 줄기 셋 · 앞으로 튀는 불티
    hvstorm(P, k, fx) {
      perp(); E(P, _p, 0, 0, 0, 0xeaf8ff, 0.2 * k, 0.07, { grow: 1 }); E(P, _p, _d.x * 0.4, _d.y * 0.4, _d.z * 0.4, fx.c, 0.32 * k, 0.14, { grow: 0.6 });
      for (let b = 0; b < 3; b++) {
        const a = Math.random() * TAU, ca = Math.cos(a), sa = Math.sin(a), st = 0.022 * k; _q.copy(_p);
        for (let i = 0; i < 7; i++) {
          _q.x += (_d.x * 0.6 + (_r.x * ca + _u.x * sa) * 0.8) * st + rnd(-0.6, 0.6) * st; _q.y += (_d.y * 0.6 + (_r.y * ca + _u.y * sa) * 0.8) * st + rnd(-0.6, 0.6) * st; _q.z += (_d.z * 0.6 + (_r.z * ca + _u.z * sa) * 0.8) * st + rnd(-0.6, 0.6) * st;
          E(P, _q, 0, 0, 0, i < 2 ? 0xffffff : pick(fx), (0.011 - i * 0.0008) * k, 0.08 + Math.random() * 0.04, { so: 0.2 });
        }
      }
      for (let i = 0; i < 8; i++) { const sp = 2 + Math.random() * 4; E(P, _p, _d.x * sp + rnd(-1.4, 1.4), _d.y * sp + rnd(-1.4, 1.4), _d.z * sp + rnd(-1.4, 1.4), pick(fx), (0.006 + Math.random() * 0.005) * k, 0.12 + Math.random() * 0.16, { drag: 6 }); }
    },
    // 유성: 흰 섬광 · 관에 수직인 다섯 갈래 별빛(별 모양) · 앞으로 천천히 흩어지는 반짝이
    hvstar(P, k, fx) {
      perp(); E(P, _p, 0, 0, 0, 0xf2ecff, 0.2 * k, 0.08, { grow: 1 });
      const a0 = Math.random() * TAU;
      for (let i = 0; i < 5; i++) { const a = a0 + i * TAU / 5, ca = Math.cos(a), sa = Math.sin(a); for (const sp of [0.6, 1.1, 1.6]) E(P, _p, (_r.x * ca + _u.x * sa) * sp + _d.x * 0.5, (_r.y * ca + _u.y * sa) * sp + _d.y * 0.5, (_r.z * ca + _u.z * sa) * sp + _d.z * 0.5, sp > 1.5 ? 0xffffff : pick(fx), (0.012 - sp * 0.003) * k, 0.22, { drag: 6 }); }
      for (let i = 0; i < 7; i++) { const sp = 0.5 + Math.random() * 1.4; E(P, _p, _d.x * sp + rnd(-0.3, 0.3), _d.y * sp + rnd(-0.3, 0.3), _d.z * sp + rnd(-0.3, 0.3), pick(fx), (0.005 + Math.random() * 0.004) * k, 0.5 + Math.random() * 0.4, { drag: 2.5, grow: -0.4 }); }
    },
    // 불사조: 금빛 섬광 · 부채꼴로 펼쳐지는 불꽃 깃털 · 떠오르는 불씨
    hvphoenix(P, k, fx) {
      perp(); E(P, _p, 0, 0, 0, 0xffe2a0, 0.16 * k, 0.07, { grow: 1 });
      for (let i = 0; i < 12; i++) { const a = (i / 11 - 0.5) * 2.4, ca = Math.cos(a), sa = Math.sin(a), sp = 1.4 + Math.random() * 0.8; E(P, _p, (_u.x * ca + _r.x * sa) * sp + _d.x * 1.2, (_u.y * ca + _r.y * sa) * sp + _d.y * 1.2, (_u.z * ca + _r.z * sa) * sp + _d.z * 1.2, i % 3 ? 0xff7a22 : 0xffd27a, (0.01 + Math.random() * 0.004) * k, 0.3 + Math.random() * 0.15, { drag: 5, g: 0.4 }); }
      for (let i = 0; i < 6; i++) E(P, _p, rnd(-0.3, 0.3) + _d.x * 0.5, rnd(0.3, 0.9), rnd(-0.3, 0.3) + _d.z * 0.5, Math.random() < 0.5 ? 0xff5a1a : 0xffb040, (0.005 + Math.random() * 0.004) * k, 0.6 + Math.random() * 0.4, { drag: 1.5, g: 0.6 });
    },
  };
  // 박격포 hv 스킨은 포구·관 방향으로 · 플레어건 울트라레어(불사조)는 전용 모양 · 그 밖(플레어건 슈퍼레어 등)은 원래대로
  const _shot = GunSkin.shot;
  GunSkin.shot = function (g, c) {
    const I = g && g.userData.skin, d = I && I.d, fx = d && (d.fx || d.lite);
    if (!fx || !d.hv || (g.userData.id !== 'mortar' && !d.fx)) return _shot.apply(this, arguments);
    if (d.fx) { I.flash = 1; GunSkin._active.add(I); }
    const sc = GunSkin.sceneOf(g); if (!sc || !GunSkin.shown(g)) return;
    const vm = GunSkin.isVM(sc), k = vm ? 1.45 : 2.4;
    if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > (d.fx ? 70 : 40)) return;
    HvSkin.muzzle(g, _p, _d);
    (d.fx ? SHOT[fx.kind] || SHOT.lite : SHOT.lite)(GunSkin.fx.pool(sc), k, fx);
    if (d.fx && typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx('shot', fx.kind, c && !c.isPlayer ? c.pos : null, !c || !!c.isPlayer, false, null, true);
  };
  // 효과음: 가까운 기존 스킨 소리를 빌림
  const SND = { hvstorm: 'storm', hvstar: 'frontier', hvphoenix: 'ember' };
  if (typeof Audio !== 'undefined' && Audio.skinFx) { const _sfx = Audio.skinFx; Audio.skinFx = function (ph, kind, ...a) { return _sfx.call(this, ph, SND[kind] || kind, ...a); }; }
  // 처치 효과: 천둥 = 먹구름 낙뢰(storm) · 유성 = 별자리(frontier) · 불사조 = 불꽃(flame)
  if (typeof SkinFx !== 'undefined') { SkinFx.KILL.hvstorm = (...a) => SkinFx.KILL.storm(...a); SkinFx.KILL.hvstar = (...a) => SkinFx.KILL.frontier(...a); SkinFx.KILL.hvphoenix = (...a) => SkinFx.KILL.flame(...a); }

  // ---------- 날아가는 탄 ----------
  let SPR = null;   // 탄 머리 빛 (스킨마다 하나 · 함께 씀 — 탄을 지울 때 버리지 않음)
  const spr = (key, col) => { SPR = SPR || {}; return SPR[key] || (SPR[key] = SkinFx.kit.sprMat(col)); };
  function headGlow(r, key, col, s) { if (r.hvG || typeof SkinFx === 'undefined') return r.hvG; const o = new THREE.Sprite(spr(key, col)); o.scale.setScalar(s); o.renderOrder = 7; r.mesh.add(o); return (r.hvG = o); }
  // 천둥 포격 포탄: 먹색 몸통에 빛나는 번개 띠 둘 · 앞끝 피뢰침과 빛 구슬 · 꼬리 날개 끝에 빛 줄 (+z 가 앞)
  LOB_PROJ.hvstorm = (g) => {
    const { A, CY, BX, M } = Models.kit, sh = M('shell', 0x1e2530), st = M('metal', 0x3a4250), dk = M('gunmetal', 0x15181d), en = new THREE.MeshBasicMaterial({ color: 0x9fe6ff, toneMapped: false });
    A(g, CY(0.008, 0.03, 0.09, 14, 'z'), sh, 0, 0, 0.1); A(g, CY(0.03, 0.03, 0.06, 14, 'z'), sh, 0, 0, 0.03);
    A(g, CY(0.0312, 0.0312, 0.008, 14, 'z'), en, 0, 0, 0.052); A(g, CY(0.0312, 0.0312, 0.005, 14, 'z'), en, 0, 0, 0.014); A(g, CY(0.0242, 0.0242, 0.004, 14, 'z'), en, 0, 0, 0.09);
    A(g, CY(0.0035, 0.0045, 0.04, 6, 'z'), st, 0, 0, 0.16); A(g, new THREE.OctahedronGeometry(0.0085), en, 0, 0, 0.183);
    A(g, CY(0.012, 0.012, 0.1, 10, 'z'), dk, 0, 0, -0.05);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; A(g, BX(0.002, 0.034, 0.05), dk, 0, 0, -0.08, 0, 0, a); for (const s of [1, -1]) A(g, BX(0.0026, 0.004, 0.046), en, -Math.sin(a) * 0.017 * s, Math.cos(a) * 0.017 * s, -0.08, 0, 0, a); }
  };
  // 천둥 포격: 탄 둘레에 튀는 전기 불티 + 가끔 꺾인 전기 줄기
  LOB_TRAIL.hvstorm = (r, p, dx, dy, dz, dt) => {
    const g = headGlow(r, 'st', 0x8fdcff, 0.8); if (g) g.scale.setScalar(0.55 + Math.random() * 0.5);
    if (camD(p) > 250) return;
    const P = GunSkin.fx.pool(G.scene), pal = GSKINS.hv_mortar_storm.fx.pal;
    r.hvT = (r.hvT || 0) - dt;
    if (r.hvT <= 0) { r.hvT = 0.025; for (let i = 0; i < 2; i++) { _q.set(p.x + rnd(-0.15, 0.15), p.y + rnd(-0.15, 0.15), p.z + rnd(-0.15, 0.15)); E(P, _q, rnd(-2.5, 2.5), rnd(-2.5, 2.5), rnd(-2.5, 2.5), pal[(Math.random() * 4) | 0], rnd(0.05, 0.08), rnd(0.1, 0.2), { drag: 6, so: 0.3 }); } }
    r.hvA = (r.hvA || 0) - dt;
    if (r.hvA <= 0) {
      r.hvA = rnd(0.15, 0.32); _d.set(dx, dy, dz); perp(); const a = Math.random() * TAU, ca = Math.cos(a), sa = Math.sin(a); _q.copy(p);
      for (let i = 0; i < 6; i++) { _q.x += (_r.x * ca + _u.x * sa) * 0.11 - dx * 0.09 + rnd(-0.07, 0.07); _q.y += (_r.y * ca + _u.y * sa) * 0.11 - dy * 0.09 + rnd(-0.07, 0.07); _q.z += (_r.z * ca + _u.z * sa) * 0.11 - dz * 0.09 + rnd(-0.07, 0.07); E(P, _q, 0, 0, 0, i < 2 ? 0xffffff : 0x9fe0ff, 0.07 - i * 0.006, 0.08, { so: 0.2 }); }
    }
  };
  // 유성 낙하: 빛나는 머리 + 별가루 꼬리 · 떨어지기 시작하면 머리가 커지고 흰 불꼬리가 길어짐 · 마지막 위치·속도는 폭발(06_boom_hv.js)이 꼬리 방향에 씀
  LOB_TRAIL.hvstar = (r, p, dx, dy, dz, dt) => {
    const fall = r.vy < 0, g = headGlow(r, 'sr', 0xd8c4ff, 0.7);
    if (g) g.scale.setScalar((fall ? 1.25 : 0.7) * (0.85 + Math.random() * 0.3));
    const L = HvBoom.last.hvstar; L.x = p.x; L.y = p.y; L.z = p.z; L.vx = r.vx; L.vy = r.vy; L.vz = r.vz; L.t = G.time;
    if (camD(p) > 250) return;
    const P = GunSkin.fx.pool(G.scene), pal = GSKINS.hv_mortar_star.fx.pal;
    r.hvT = (r.hvT || 0) - dt; if (r.hvT > 0) return; r.hvT = 0.022;
    for (let i = 0; i < 2; i++) { _q.set(p.x - dx * 0.15 + rnd(-0.1, 0.1), p.y - dy * 0.15 + rnd(-0.1, 0.1), p.z - dz * 0.15 + rnd(-0.1, 0.1)); E(P, _q, -dx * 1.2 + rnd(-0.4, 0.4), -dy * 1.2 + rnd(-0.4, 0.4), -dz * 1.2 + rnd(-0.4, 0.4), pal[(Math.random() * 4) | 0], rnd(0.06, 0.11), rnd(0.7, 1.3), { sq: Math.random() < 0.3, drag: 1.5, grow: -0.4, so: 0.35 }); }
    if (fall) { _q.set(p.x - dx * 0.3, p.y - dy * 0.3, p.z - dz * 0.3); E(P, _q, -dx * 5, -dy * 5, -dz * 5, Math.random() < 0.5 ? 0xffffff : 0xd8c4ff, rnd(0.22, 0.32), 0.3, { drag: 2, grow: -0.3, so: 0.2 }); }
  };

  // ---------- 불사조: 날개를 편 불새 그림 (카메라를 보는 판 — 몸통·꼬리 한 장 + 어깨에서 퍼덕이는 날개 두 장) ----------
  let TX = null;
  function canvasTex(W, H, fn) { const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d'), W, H); return new THREE.CanvasTexture(c); }   // 투명 바탕 (덮어 그려서 하늘 위에서도 붉은빛 그대로)
  function texs() {
    if (TX) return TX;
    // 날개 (왼쪽 = 어깨 · 오른쪽 = 날개 끝): 어깨선에서 뻗은 긴 깃 11장(안쪽은 짧고 아래로 · 바깥은 길고 옆으로) + 덮깃 + 빛나는 앞 가장자리
    const wing = canvasTex(512, 256, (c, W, H) => {
      const sx = W * 0.02, sy = H * 0.4, wx = W * 0.6, wy = H * 0.2;
      const leaf = (bx, by, ang, L, w, cols) => {
        c.save(); c.translate(bx, by); c.rotate(ang);
        const gr = c.createLinearGradient(0, 0, L, 0); cols.forEach(([u, col]) => gr.addColorStop(u, col));
        c.fillStyle = gr; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * 0.35, -w, L * 0.82, -w * 0.45); c.quadraticCurveTo(L * 0.95, -w * 0.5, L, -w * 0.9); c.quadraticCurveTo(L * 0.88, w * 0.2, L * 0.7, w * 0.55); c.quadraticCurveTo(L * 0.35, w * 0.9, 0, 0); c.fill();
        c.strokeStyle = 'rgba(255,240,190,0.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(L * 0.8, -w * 0.25); c.stroke(); c.restore();
      };
      const FC = [[0, '#fff6d0'], [0.22, '#ffc048'], [0.55, '#ff6a1a'], [0.82, '#c8200c'], [1, 'rgba(60,0,0,0)']];
      for (let i = 0; i <= 10; i++) { const u = i / 10, bx = lerp(sx, wx, u * 0.95), by = lerp(sy, wy, u * 0.95) + 6, ang = lerp(1.3, -0.12, Math.pow(u, 0.8)), L = lerp(H * 0.55, W * 0.4, Math.pow(u, 1.25)), w = lerp(H * 0.12, H * 0.07, u); leaf(bx, by, ang, L, w, FC); }
      for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8; leaf(lerp(sx, wx, u), lerp(sy, wy, u) - 4, lerp(0.9, 0.25, u), H * 0.26, H * 0.07, [[0, '#fff8e0'], [0.4, '#ffd070'], [1, 'rgba(255,110,20,0)']]); }
      c.shadowColor = '#ffa040'; c.shadowBlur = 14; c.strokeStyle = '#fff4c8'; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(W * 0.3, H * 0.18, wx, wy); c.quadraticCurveTo(W * 0.8, H * 0.16, W * 0.97, H * 0.26); c.stroke();
    });
    // 몸통 (위 = 머리 · 아래 = 꼬리): 휘날리는 꼬리 불꽃 5가닥 · 달아오른 가슴 · 머리 · 위로 솟은 볏 · 부리
    const body = canvasTex(256, 512, (c, W, H) => {
      const cx = W / 2;
      for (let i = 0; i < 5; i++) {
        const s = i - 2, L = H * (0.98 - Math.abs(s) * 0.09), ex = cx + s * W * 0.17, w = W * (0.07 - Math.abs(s) * 0.008);
        const gr = c.createLinearGradient(0, H * 0.4, 0, L); gr.addColorStop(0, '#ffd070'); gr.addColorStop(0.35, '#ff6a1a'); gr.addColorStop(0.75, '#c01a0a'); gr.addColorStop(1, 'rgba(80,0,0,0)');
        c.fillStyle = gr; c.beginPath(); c.moveTo(cx - w, H * 0.4); c.bezierCurveTo(cx - w + s * W * 0.02, H * 0.6, ex - s * W * 0.12 - w * 0.6, H * 0.72, ex, L); c.bezierCurveTo(ex - s * W * 0.12 + w * 0.6, H * 0.72, cx + w + s * W * 0.02, H * 0.6, cx + w, H * 0.4); c.fill();
      }
      const bg = c.createRadialGradient(cx, H * 0.29, 0, cx, H * 0.3, W * 0.22); bg.addColorStop(0, '#fffbe8'); bg.addColorStop(0.45, '#ffc048'); bg.addColorStop(0.8, '#ff5a1a'); bg.addColorStop(1, 'rgba(150,20,0,0)');
      c.fillStyle = bg; c.beginPath(); c.ellipse(cx, H * 0.3, W * 0.16, H * 0.14, 0, 0, TAU); c.fill();
      const hg = c.createRadialGradient(cx, H * 0.12, 0, cx, H * 0.12, W * 0.1); hg.addColorStop(0, '#fffbe8'); hg.addColorStop(0.6, '#ffb040'); hg.addColorStop(1, 'rgba(255,90,20,0)');
      c.fillStyle = hg; c.beginPath(); c.arc(cx, H * 0.125, W * 0.1, 0, TAU); c.fill();
      c.strokeStyle = '#ffd070'; c.lineCap = 'round'; c.lineWidth = 5; c.shadowColor = '#ff8a2a'; c.shadowBlur = 10;
      for (const s of [-1, 0, 1]) { c.beginPath(); c.moveTo(cx + s * 5, H * 0.09); c.quadraticCurveTo(cx + s * 26, H * 0.06, cx + s * 30 + (s === 0 ? 0 : s * 6), H * (s === 0 ? 0.015 : 0.035)); c.stroke(); }
      c.shadowBlur = 0; c.fillStyle = '#fff2c0'; c.beginPath(); c.moveTo(cx - 7, H * 0.105); c.lineTo(cx + 7, H * 0.105); c.lineTo(cx, H * 0.07); c.closePath(); c.fill();
    });
    return (TX = { wing, body });
  }
  // 불새 하나 (단위 크기: 날개 폭 약 2.1) — 재료는 효과마다 새로(효과가 끝나면 SkinFx 가 버림) · 판과 그림은 함께 씀
  //  더하기 혼합이면 밝은 하늘 위에서 하얗게 날아가므로 덮어 그림(색 그대로) + 뒤에 더하기 빛 번짐(halo)
  const nmat = (K, t) => { const m = K.addMat(t, 0xffffff); m.blending = THREE.NormalBlending; return m; };
  function bird(K) {
    const T = texs(), grp = new THREE.Group(), body = new THREE.Mesh(K.vplane(), nmat(K, T.body)), W = [];
    body.scale.set(0.62, 1.24, 1); body.position.y = -0.3; body.renderOrder = 8;
    for (const s of [1, -1]) { const pv = new THREE.Group(), m = new THREE.Mesh(K.vplane(), nmat(K, T.wing)); pv.position.set(s * 0.06, 0.01, 0); m.position.set(s * 0.52, -0.075, 0.001); m.scale.set(s * 1.04, 0.64, 1); m.renderOrder = 8; pv.add(m); grp.add(pv); W.push(pv); }
    const halo = new THREE.Sprite(K.sprMat(0xff6a1a)); halo.position.set(0, -0.12, -0.02); halo.scale.setScalar(2.2); halo.renderOrder = 6; grp.add(halo); grp.add(body);
    return { grp, body, W, halo, mats: [body.material, W[0].children[0].material, W[1].children[0].material] };
  }
  // 카메라를 보게 돌리고, 화면에서 머리가 날아가는 쪽(속도)을 향하게
  function face(grp, vx, vy, vz, prev) {
    const cam = G.camera; if (!cam) return prev;
    _v.set(vx, vy, vz).applyQuaternion(_qi.copy(cam.quaternion).invert());
    const want = Math.hypot(_v.x, _v.y) > 0.15 * Math.hypot(vx, vy, vz) ? Math.atan2(_v.y, _v.x) - Math.PI / 2 : 0;
    let a = prev === undefined ? want : prev; a += Math.atan2(Math.sin(want - a), Math.cos(want - a)) * 0.2;
    grp.quaternion.copy(cam.quaternion); grp.rotateZ(a); return a;
  }
  const PH_COL = [0xff6a1a, 0xffb040, 0xffd27a, 0xff3a1a];
  LOB_FLAME.hvphoenix = 0xffa040;
  // 솟아오르는 불새: 신호탄 자리에 날개 치는 불새 · 뒤로 떨어지는 불꽃 깃털
  LOB_TRAIL.hvphoenix = (r, p, dx, dy, dz, dt) => {
    if (!r.hvB && typeof SkinFx !== 'undefined' && SkinFx.kit && G.scene) {
      const K = SkinFx.kit, B = bird(K); let ang;
      r.hvB = K.add(B.grp, r.life + 1, (e, u) => {
        if (r.hvEnd) { B.grp.visible = false; e.dur = 0; return; }
        const m = r.mesh.position, d = camD(m), s = 1.15 * clamp(d / 30, 1, 5), f = Math.sin(e.t * 13);
        B.grp.position.copy(m); B.grp.scale.setScalar(s * Math.min(1, e.t * 5 + 0.2)); ang = face(B.grp, r.vx, r.vy, r.vz, ang);
        B.W[0].rotation.z = 0.15 + 0.55 * f; B.W[1].rotation.z = -(0.15 + 0.55 * f);
        for (const mt of B.mats) mt.opacity = 0.85 + Math.random() * 0.15;
        B.halo.material.opacity = 0.5 + Math.random() * 0.15;
      }) || 1;
    }
    if (camD(p) > 260) return;
    r.hvT = (r.hvT || 0) - dt; if (r.hvT > 0) return; r.hvT = 0.03;
    const P = GunSkin.fx.pool(G.scene), s = clamp(camD(p) / 30, 1, 4);
    for (let i = 0; i < 2; i++) { _q.set(p.x + rnd(-0.6, 0.6) * s, p.y + rnd(-0.3, 0.3) * s, p.z + rnd(-0.6, 0.6) * s); E(P, _q, -dx * 2 + rnd(-0.8, 0.8), -dy * 2 + rnd(-0.6, 0.2), -dz * 2 + rnd(-0.8, 0.8), PH_COL[(Math.random() * 4) | 0], rnd(0.12, 0.2) * Math.sqrt(s), rnd(0.5, 0.9), { g: -1, drag: 1.2, so: 0.45 }); }
  };
  // 불새의 울음: 불이 확 붙는 소리 + 높게 솟았다 내려앉는 두 겹 울음
  function cry(p) {
    if (typeof Audio === 'undefined' || !Audio.synth) return; const S = Audio.synth, ctx = S.ctx; if (!ctx || !S.voice(2.5)) return;
    const g = S.geom(p), t = ctx.currentTime + Math.min(g.d / 343, 1.8), out = S.chain(0.9 / (1 + g.d / 70), g.pan, clamp(7000 / (1 + g.d / 140), 700, 7000), 0.7, false);
    S.noise(out, t, 0.9, 'bandpass', 700, 0.6, 0.35); S.noise(out, t + 0.05, 1.6, 'lowpass', 500, 0.7, 0.25);
    S.tone(out, t + 0.12, 0.28, 'triangle', 980, 1680, 0.09); S.tone(out, t + 0.4, 0.75, 'triangle', 1680, 820, 0.09); S.tone(out, t + 0.12, 0.28, 'sawtooth', 1470, 2520, 0.018); S.tone(out, t + 0.4, 0.75, 'sawtooth', 2520, 1230, 0.018);
    S.tone(out, t + 0.45, 0.9, 'sine', 2600, 1900, 0.025);
  }
  // 터짐: 꼭대기면 거대한 불사조 (약 14초) · 아니면(꼭대기 전에 무언가에 맞음) 작은 불꽃 터짐
  LOB_BURST.hvphoenix = (x, y, z, r) => {
    r.hvEnd = 1;
    if (typeof SkinFx === 'undefined' || !SkinFx.kit || !G.scene) return;
    const K = SkinFx.kit, P = K.pool(), c = new THREE.Vector3(x, y, z), top = r.vy <= 0;
    K.glow(c, 0xfff2c8, top ? 14 : 7, 0.5); K.glow(c, 0xff5a1a, top ? 26 : 12, top ? 1.6 : 0.9);
    for (let i = 0; i < (top ? 48 : 24); i++) { _v.set(rnd(-1, 1), rnd(-0.6, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(5, 10)); K.E(P, c, _v.x, _v.y, _v.z, PH_COL[i % 4], rnd(0.2, 0.36), rnd(0.9, 1.5), { g: -3, drag: 1.5, so: 0.6 }); }
    if (!top) return;
    K.card(c, K.tex.star4(), 0xffc070, 0.45, (m, u) => { m.scale.setScalar(22 * (0.3 + 0.7 * u)); m.material.opacity = (1 - u) * (1 - u); });
    if (r.owner && r.owner.isPlayer) G.shake = Math.max(G.shake || 0, 0.2);
    cry(c);
    const B = bird(K), heart = new THREE.Sprite(K.sprMat(0xff3a26)), core = new THREE.Sprite(K.sprMat(0xfff0e0)), halo = B.halo, pos = c.clone(), DUR = 14;
    heart.renderOrder = core.renderOrder = 9; B.grp.add(heart); B.grp.add(core);
    heart.position.set(0, -0.06, 0.01); core.position.copy(heart.position);
    let acc = 0, sm = 0;
    K.add(B.grp, DUR, (e, u, dt) => {
      dt = dt || 0; pos.y -= dt * 1.6; pos.x += Math.sin(e.t * 0.45) * dt * 0.6;
      const grow = Math.min(1, e.t / 0.9), sc = 14 * (0.2 + 0.8 * (1 + 2.2 * Math.pow(grow - 1, 3) + 1.2 * Math.pow(grow - 1, 2))), fade = u > 0.85 ? (1 - u) / 0.15 : 1, fl = 0.88 + Math.random() * 0.12;
      B.grp.position.copy(pos); B.grp.scale.setScalar(sc); if (G.camera) { B.grp.quaternion.copy(G.camera.quaternion); B.grp.rotateZ(Math.sin(e.t * 0.6) * 0.06); }
      const f = Math.sin(e.t * 2.6); B.W[0].rotation.z = 0.12 + 0.32 * f; B.W[1].rotation.z = -(0.12 + 0.32 * f);
      for (const mt of B.mats) mt.opacity = fade * fl * Math.min(1, e.t * 3);
      heart.scale.setScalar(5.5 / 14 * fl); heart.material.opacity = 0.9 * fade; core.scale.setScalar(1.6 / 14 * fl); core.material.opacity = fade; halo.scale.setScalar(2.6 * (0.9 + 0.1 * Math.sin(e.t * 3))); halo.material.opacity = 0.45 * fade;
      // 불꽃 깃털: 날개 여기저기에서 떨어져 흩날림 · 연기 (신호 자리) · 주변을 붉게
      const d = camD(pos);
      if (d < 450) {
        acc += dt;
        for (; acc > 0.05; acc -= 0.05) for (let i = 0; i < 2; i++) {
          const w = B.W[(Math.random() * 2) | 0].children[0]; _q.set(rnd(-0.45, 0.45), rnd(-0.2, 0.15), 0); w.localToWorld(_q);
          K.E(P, _q, rnd(-0.8, 0.8), rnd(-2.6, -1.6), rnd(-0.8, 0.8), PH_COL[(Math.random() * 4) | 0], rnd(0.6, 1.1), rnd(1.8, 3), { g: -1.4, drag: 0.4, grow: -0.4, so: 0.8 });
        }
      }
      sm += dt; if (sm > 0.1 && u < 0.9) { sm = 0; FX.puff(pos.x + rnd(-0.2, 0.2), pos.y - 0.6, pos.z + rnd(-0.2, 0.2), 0xe8b0a0, 0.6, 3.2, 3.6, 0.25); }
      if (G.muzzleLight && d < 140 && Math.random() < 0.5) { const L = G.muzzleLight; L.position.copy(pos); L.color.setHex(0xff6030); L.distance = 70; L.intensity = 4.5 * fl * fade; }
    });
  };

  // ---------- 들고 있는 동안 (울트라레어): 부속품 회전 · 주변에 작은 빛 · 크롬 신호 신호탄 불꽃 색 ----------
  function idle(dt) {
    for (const I of HvSkin.LIVE) {
      const g = I.g, sc = g && GunSkin.sceneOf(g);
      if (!g || g.userData.skin !== I) { HvSkin.LIVE.delete(I); continue; }
      if (!sc) { I.hvGone = (I.hvGone || 0) + dt; if (I.hvGone > 8) HvSkin.LIVE.delete(I); continue; }
      I.hvGone = 0; if (!GunSkin.shown(g)) continue;
      if (I.parts) for (const p of I.parts) if (p.hvSpin) p.inner.rotation.z += p.hvSpin * dt;
      const vm = GunSkin.isVM(sc); if (!vm && G.camera && _q.setFromMatrixPosition(g.matrixWorld).distanceTo(G.camera.position) > 22) continue;
      I.hvT = (I.hvT || 0) - dt; if (I.hvT > 0) continue;
      const fx = I.d.fx, k = vm ? 1 : 2.2, P = GunSkin.fx.pool(sc), m = g.userData.meta, col = pick(fx);
      if (g.userData.id === 'mortar') {
        const T = HvSkin.tube(g), a = Math.random() * TAU, ks = clamp(T.r / 0.034, 0.8, 1.5);
        if (fx.kind === 'hvstorm') {   // 관 겉면에서 튀는 전기 불티 · 가끔 왕관 끝에서 끝으로 건너는 짧은 전기
          I.hvT = (vm ? 0.07 : 0.14) * (0.5 + Math.random());
          T.at(Math.random() * 0.55, _p).addScaledVector(_r.set(Math.cos(a), 0, 0), (T.r + 0.004)).addScaledVector(T.up, Math.sin(a) * (T.r + 0.004)); g.localToWorld(_p);
          E(P, _p, rnd(-0.15, 0.15), rnd(-0.1, 0.2), rnd(-0.15, 0.15), col, (0.003 + Math.random() * 0.003) * k, 0.1 + Math.random() * 0.1, { drag: 5 });
          if (Math.random() < 0.18) {
            const a0 = Math.PI / 2 + ((Math.random() * 3) | 0) * TAU / 3, a1 = a0 + TAU / 3, R = (0.034 + 0.045) * ks;
            for (let i = 0; i <= 5; i++) { const t = i / 5, aa = lerp(a0, a1, t); T.at(-0.085 * ks, _p).addScaledVector(_r.set(Math.cos(aa), 0, 0), R).addScaledVector(T.up, Math.sin(aa) * R).addScaledVector(T.ax, rnd(-0.008, 0.008)); g.localToWorld(_p); E(P, _p, 0, 0, 0, i % 2 ? 0xffffff : 0x9fe0ff, 0.004 * k, 0.07, {}); }
          }
        } else {   // 유성: 공전 고리를 따라 반짝이는 별
          I.hvT = vm ? 0.1 : 0.2;
          const R = 0.078 * ks, tl = 0.42; T.at(0.15, _p); _r.set(Math.cos(a) * R, Math.sin(a) * R * Math.cos(tl), Math.sin(a) * R * Math.sin(tl)).applyQuaternion(T.q); _p.add(_r); g.localToWorld(_p);
          E(P, _p, 0, 0.01, 0, col, (0.004 + Math.random() * 0.004) * k, 0.6 + Math.random() * 0.5, { grow: -0.5 });
        }
      } else {   // 불사조: 몸체에서 떠오르는 불씨
        I.hvT = vm ? 0.08 : 0.16;
        _p.set(rnd(-0.02, 0.02), m.boreY + rnd(-0.03, 0.02), lerp(I.z0, I.z1, Math.random())); g.localToWorld(_p);
        E(P, _p, rnd(-0.02, 0.02), 0.06 + Math.random() * 0.08, rnd(-0.02, 0.02), col, (0.0035 + Math.random() * 0.003) * k, 0.5 + Math.random() * 0.4, { g: 0.08, grow: -0.4 });
      }
    }
    // 크롬 신호 등 fx 없는 플레어건 스킨의 신호탄 불꽃 색 (06_combat.js 가 fx 스킨만 LOB_FLAME 을 봄)
    if (ROCKETS.length) for (const r of ROCKETS) if (!r.hvF) { r.hvF = 1; const d = r.sk && GSKINS[r.sk]; if (d && d.hv && d.flame && r.fl) r.fl.material.color.setHex(d.flame); }
  }
  const _upd = GunSkin.update;
  GunSkin.update = function (dt) { idle(dt); return _upd.apply(this, arguments); };
})();
