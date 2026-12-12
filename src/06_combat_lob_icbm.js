// ============================================================
// 06_combat_lob_icbm.js — v31 EXCLUSIVE 「LAST DAWN」 핵미사일 박격포: 날아가는 탄 · 꼬리 · 소리 (모양만 — 탄도·피해는 박격포 그대로)
//  · LOB_PROJ.icbm: 1.2m 핵미사일 — 방사능 표지를 두른 노란 탄두 · 흰 몸통의 LAST DAWN 글씨 · 경고 띠 · 초록으로 빛나는 반응로 창 · 꼬리 날개 넷 · 노즐
//  · LOB_TRAIL.icbm: 첫 프레임에 발사 효과(섬광 · 연기 고리 · 바닥 흙먼지 벽 · 그을음 · 빛)와 발사 소리
//    → 날아가는 동안 노즐 불꽃 · 굵은 연기 기둥(06_boom_icbm.js 인스턴스 덩이 — 노즐 쪽은 달아올라 빛남) · 초록 방사능 불티 · 멀리서도 보이는 불빛
//    → 떨어질 때: 기본 휘파람(r.wh) 대신 공습 경보처럼 오르내리는 경보음 → 마지막 1초 비명 같은 낙하음
//  · LOB_BIG.icbm: 폭발 크기(화면 흔들림 반경 160m) — 폭발 모양은 06_boom_icbm.js (Boom.ext.icbm)
// ============================================================
LOB_FLAME.icbm = 0xe8ffb8;
LOB_BIG.icbm = 1.6;
LOB_PROJ.icbm = (g) => {
  const { A, CY, BX, PF, SPH, M } = Models.kit;
  const cv = (W, H, fn) => { const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d'), W, H); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t; };
  const FONT = (w, px) => `${w} ${px}px "Saira Condensed","Arial Narrow",Arial,sans-serif`;
  // 탄두: 노란 바탕에 검은 방사능 표지 셋 (둘레를 따라) · 끝은 검게
  const noseT = cv(512, 256, (c, W, H) => {
    c.fillStyle = '#f2b81c'; c.fillRect(0, 0, W, H); c.fillStyle = '#0c0d0e'; c.fillRect(0, H * 0.86, W, H * 0.14); c.fillRect(0, 0, W, H * 0.05);
    for (let i = 0; i < 3; i++) {
      const x = (i + 0.5) * W / 3, y = H * 0.36, R = H * 0.23; c.fillStyle = '#0c0d0e'; c.beginPath(); c.arc(x, y, R * 0.17, 0, TAU); c.fill();
      for (let k = 0; k < 3; k++) { const a0 = -Math.PI / 2 + k * TAU / 3 - Math.PI / 6, a1 = a0 + Math.PI / 3; c.beginPath(); c.arc(x, y, R * 0.84, a0, a1); c.arc(x, y, R * 0.27, a1, a0, true); c.closePath(); c.fill(); }
    }
    c.font = FONT(800, H * 0.09); c.textAlign = 'center'; c.fillStyle = '#0c0d0e'; for (let i = 0; i < 3; i++) c.fillText('☢ DANGER', (i + 1) * W / 3, H * 0.7);
  });
  // 몸통: 흰 바탕 · 길이 방향 LAST DAWN 글씨(양옆) · 검은 회전 표시 칸
  const bodyT = cv(512, 512, (c, W, H) => {
    c.fillStyle = '#d9dcd8'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 0; y < H; y += 8) c.fillRect(0, y, W, 1);
    c.fillStyle = '#111214'; c.fillRect(0, 0, W * 0.25, H * 0.12); c.fillRect(W * 0.5, 0, W * 0.25, H * 0.12); c.fillRect(W * 0.25, H * 0.88, W * 0.25, H * 0.12); c.fillRect(W * 0.75, H * 0.88, W * 0.25, H * 0.12);
    for (const x of [W * 0.125, W * 0.625]) { c.save(); c.translate(x, H / 2); c.rotate(-Math.PI / 2); c.font = FONT(900, W * 0.085); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#16181a'; c.fillText('LAST DAWN', 0, 0); c.font = FONT(700, W * 0.04); c.fillStyle = '#b3180e'; c.fillText('LD-00  ·  ☢  ·  ONE WAY', 0, W * 0.075); c.restore(); }
  });
  // 경고 띠
  const bandT = cv(256, 32, (c, W, H) => { c.fillStyle = '#0c0d0e'; c.fillRect(0, 0, W, H); c.fillStyle = '#f2b81c'; for (let x = -H; x < W + H; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 16, 0); c.lineTo(x + 16 + H, H); c.lineTo(x + H, H); c.closePath(); c.fill(); } });
  const std = (map, mr) => new THREE.MeshStandardMaterial({ map, metalness: mr[0], roughness: mr[1] });
  const nose = std(noseT, [0.35, 0.42]), bodyM = std(bodyT, [0.3, 0.38]), bandM = std(bandT, [0.2, 0.5]);
  const glow = new THREE.MeshBasicMaterial({ color: 0x8dff3a, toneMapped: false }), hot = new THREE.MeshBasicMaterial({ color: 0xf2ffd0, toneMapped: false });
  const dk = M('gunmetal', 0x24272b), st = M('metal', 0x5a6068), yl = M('polymer', 0xf2b81c);
  A(g, CY(0.0, 0.085, 0.32, 22, 'z'), nose, 0, 0, 0.44);
  A(g, SPH(0.012, 10, 6), st, 0, 0, 0.6);
  A(g, CY(0.085, 0.085, 0.34, 22, 'z'), bodyM, 0, 0, 0.11);
  A(g, CY(0.087, 0.087, 0.06, 22, 'z', true), bandM, 0, 0, -0.09);
  A(g, CY(0.085, 0.085, 0.36, 22, 'z'), dk, 0, 0, -0.3);
  A(g, CY(0.088, 0.088, 0.012, 22, 'z'), st, 0, 0, -0.12); A(g, CY(0.088, 0.088, 0.012, 22, 'z'), st, 0, 0, 0.28);
  // 반응로 창 (초록으로 빛남) + 테
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; A(g, BX(0.014, 0.005, 0.2), glow, Math.cos(a) * 0.084, Math.sin(a) * 0.084, -0.3, 0, 0, a - Math.PI / 2); A(g, BX(0.02, 0.004, 0.21), st, Math.cos(a) * 0.083, Math.sin(a) * 0.083, -0.3, 0, 0, a - Math.PI / 2); }
  // 노즐 + 빛나는 속
  A(g, CY(0.055, 0.075, 0.13, 18, 'z', true), dk, 0, 0, -0.545); A(g, CY(0.07, 0.07, 0.02, 18, 'z'), st, 0, 0, -0.48);
  { const d = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), hot); d.position.z = -0.52; d.rotation.y = Math.PI; g.add(d); }
  // 꼬리 날개 넷 (노란 끝)
  for (let i = 0; i < 4; i++) {
    const rz = Math.PI / 4 + i * Math.PI / 2, fin = PF([[-0.6, 0.08], [-0.34, 0.08], [-0.44, 0.2], [-0.62, 0.2]], 0.012), tip = PF([[-0.62, 0.2], [-0.44, 0.2], [-0.452, 0.185], [-0.618, 0.185]], 0.0125);
    A(g, fin, dk, 0, 0, 0, 0, 0, rz); A(g, tip, yl, 0, 0, 0, 0, 0, rz);
  }
};

const IcbmLob = (() => {
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  // ---------- 소리 ----------
  function launchSnd(p, own) {
    const S = IcbmSnd.S(), ctx = S && S.ctx; if (!ctx || !S.voice(3)) return;
    const r = own ? { d: 0, pan: 0 } : S.geom(p); if (r.d > 420) return;
    const t = ctx.currentTime + (own ? 0 : Math.min(r.d / 343, 1.2)), N = IcbmSnd.noise, O = IcbmSnd.osc;
    const out = S.chain(1.3 / (1 + r.d / 45), r.pan, clamp(9000 / (1 + r.d / 90), 500, 9000), clamp(0.35 + r.d / 240, 0.35, 1.1), false);
    O(out, t, 0.55, 'sine', 96, 30, 1.0, 0.004); N(out, t, 0.28, 'lowpass', 2400, 380, 0.8, 0.95, 0.003);   // 쿵 · 점화 터짐
    N(out, t + 0.03, 3.0, 'bandpass', 950, 360, 0.55, 0.8, 0.12); N(out, t + 0.05, 2.6, 'highpass', 3800, 2000, 0.7, 0.2, 0.1);   // 로켓 포효 · 쉬익
    O(out, t + 0.04, 2.2, 'sawtooth', 58, 40, 0.1, 0.2);
    for (let i = 0; i < 16; i++) S.noise(out, t + 0.06 + Math.random() * 1.8, 0.03, 'bandpass', 1200 + Math.random() * 2600, 2, 0.12);   // 탁탁 튀는 불티
  }
  // 떨어질 때: 공습 경보처럼 오르내리는 울음 두 번
  function sirenSnd(p) {
    const S = IcbmSnd.S(), ctx = S && S.ctx; if (!ctx || !S.voice(3.2)) return;
    const r = S.geom(p), t = ctx.currentTime, out = S.chain(0.95 / (1 + r.d / 110), r.pan * 0.6, clamp(7000 / (1 + r.d / 220), 900, 7000), clamp(0.4 + r.d / 300, 0.4, 1.1), false);
    IcbmSnd.wail(out, t, 1.5, 380, 960, 880, 0.42); IcbmSnd.wail(out, t + 1.42, 1.6, 420, 1020, 560, 0.48);
  }
  // 마지막 1초: 비명 같은 낙하음 (높은 바람 소리가 내려앉음)
  function screamSnd(p) {
    const S = IcbmSnd.S(), ctx = S && S.ctx; if (!ctx || !S.voice(1.3)) return;
    const r = S.geom(p), t = ctx.currentTime, out = S.chain(1.0 / (1 + r.d / 80), r.pan, clamp(9000 / (1 + r.d / 160), 1200, 9000), 0.5, false);
    IcbmSnd.noise(out, t, 1.25, 'bandpass', 3400, 650, 2.4, 0.55, 0.35); IcbmSnd.osc(out, t, 1.2, 'sawtooth', 1500, 320, 0.07, 0.4); IcbmSnd.noise(out, t + 0.2, 1.0, 'lowpass', 900, 200, 0.8, 0.35, 0.5);
  }
  // ---------- 발사 효과 (세상 쪽 — 쏜 사람·보는 사람 모두) ----------
  function launch(r, p, dx, dy, dz) {
    if (!G.camera || typeof SkinFx === 'undefined' || !SkinFx.kit) return;
    const K = SkinFx.kit, d = p.distanceTo(G.camera.position); if (d > 700) return;
    const own = !!(r.owner && r.owner.isPlayer) && !r.remote;
    launchSnd(p, own);
    K.glow(p, 0xfff6d8, 3.4, 0.22); K.glow(p, 0xb8ff7a, 2.2, 0.5); K.light(p, 0xffe2b0, 3.2, 0.35);
    // 배기 연기 고리: 포구에서 관 방향과 수직으로 퍼짐
    _a.set(dz, 0, -dx); if (_a.lengthSq() < 1e-4) _a.set(1, 0, 0); _a.normalize(); _b.set(dy * _a.z - dz * _a.y, dz * _a.x - dx * _a.z, dx * _a.y - dy * _a.x).normalize();
    const cx = p.x + dx * 0.4, cy = p.y + dy * 0.4, cz = p.z + dz * 0.4, ax = _a.clone(), bx = _b.clone();
    for (let i = 0, N = d < 120 ? 14 : 7; i < N; i++) {
      const an = (i / N) * TAU, ca = Math.cos(an), sa = Math.sin(an), rot = rnd(0, TAU);
      IcbmFx.spawnS(2.2, (q, t) => { const R = 0.15 + 1.15 * (1 - Math.exp(-t * 2.6)), u = t / 2.2; q.x = cx + (ax.x * ca + bx.x * sa) * R + dx * t * 0.5; q.y = cy + (ax.y * ca + bx.y * sa) * R + dy * t * 0.5 + t * 0.2; q.z = cz + (ax.z * ca + bx.z * sa) * R + dz * t * 0.5; q.s = 0.35 + 0.8 * Math.sqrt(u); q.r = rot + t * 0.4; q.cr = 0.82; q.cg = 0.82; q.cb = 0.8; q.a = Math.min(1, t * 10) * Math.pow(1 - u, 1.4) * 0.7; q.h = Math.max(0, 0.4 - t * 2.5); q.l = 1; });
    }
    // 바닥: 흙먼지 벽이 둘레로 · 그을음 · 달아오른 자국
    const gy = groundAt(p.x, p.z, p.y + 0.5), gp = K.ground(p.x, gy, p.z);
    for (let i = 0, N = d < 120 ? 14 : 7; i < N; i++) {
      const an = (i / N) * TAU + rnd(-0.1, 0.1), ca = Math.cos(an), sa = Math.sin(an), sp = rnd(0.8, 1.2), rot = rnd(0, TAU), life = rnd(2.6, 3.4);
      IcbmFx.spawnS(life, (q, t) => { const R = 0.5 + 3.2 * sp * (1 - Math.exp(-t * 1.6)), u = t / life; q.x = p.x + ca * R; q.y = gy + 0.35 + t * 0.3; q.z = p.z + sa * R; q.s = (0.7 + 1.6 * Math.sqrt(u)) * sp; q.r = rot + t * 0.2; q.cr = 0.55; q.cg = 0.48; q.cb = 0.4; q.a = Math.min(1, t * 6) * Math.pow(1 - u, 1.3) * 0.75; q.h = Math.max(0, 0.35 - t); q.l = 1; });
    }
    IcbmFx.scorch(gp, 2.8, 12); K.decal(gp, K.tex.lava(), 1.3, 1.4, 0xffb060, 0x3a0a00); K.ring(gp, 0xfff0d0, 3.6, 0.45);
    if (d < 160) { const P = K.pool(); for (let i = 0; i < 26; i++) { _a.set(dx + rnd(-0.6, 0.6), dy + rnd(-0.6, 0.6), dz + rnd(-0.6, 0.6)).normalize().multiplyScalar(rnd(3, 9)); K.E(P, p, _a.x, _a.y, _a.z, i % 3 ? 0x9dff4a : 0xffe27a, rnd(0.05, 0.1), rnd(0.4, 0.9), { g: -4, drag: 1.4, sq: Math.random() < 0.4, so: 0.4 }); } }
  }
  // ---------- 날아가는 동안 ----------
  function trail(r, p, dx, dy, dz, dt) {
    let X = r.icbm;
    if (!X) {
      X = r.icbm = { acc: 0, sir: 0 }; r.wh = true;   // 기본 휘파람 대신 경보음 (06_combat_lob.js lobStep 이 r.wh 를 보고 건너뜀)
      launch(r, p, dx, dy, dz);
      // 멀리서도 보이는 불빛: 미사일을 따라다님 (미사일이 사라지면 끝)
      const ms = r.mesh; IcbmFx.spawnG(20, (q, t) => { if (!ms.parent) { q.life = 0; q.a = 0; return; } q.x = ms.position.x - r.vx * 0.012; q.y = ms.position.y - r.vy * 0.012; q.z = ms.position.z - r.vz * 0.012; q.s = 2.4 + Math.random() * 0.5; q.cr = 1; q.cg = 0.8; q.cb = 0.46; q.a = 0.7 * sm(0, 0.1, t); });
    }
    // 노즐 불꽃 (박격포는 기본으로 숨김 — 이 스킨만 켬)
    const fl = r.fl, fk = r.t < 0.6 ? 2.1 - r.t * 1.5 : 1.2; fl.visible = true; fl.position.set(0, 0, -0.74); fl.scale.set((0.5 + Math.random() * 0.14) * fk, (0.5 + Math.random() * 0.14) * fk, 1); fl.material.opacity = 0.85 + Math.random() * 0.15;
    if (!G.camera) return;
    const d = p.distanceTo(G.camera.position);
    // 굵은 연기 기둥: 지나온 길을 따라 일정 간격(가까우면 1.5m · 멀수록 듬성)으로 덩이를 남김 → 끊김 없는 기둥 · 노즐 쪽은 잠깐 달아올라 빛남
    const gap = d < 220 ? 1.5 : d < 450 ? 2.4 : 3.6; X.acc += Math.hypot(r.vx, r.vy, r.vz) * dt;
    for (let n = 0; X.acc >= gap && n < 5 && d < 750; n++) {
      X.acc -= gap; const back = 0.8 + X.acc, x0 = p.x - dx * back, y0 = p.y - dy * back, z0 = p.z - dz * back, vx = -dx * 2 + rnd(-0.3, 0.3), vy = -dy * 2 + rnd(-0.2, 0.3), vz = -dz * 2 + rnd(-0.3, 0.3), rot = rnd(0, TAU), life = rnd(3.0, 3.6), s1 = rnd(3.0, 3.8) * (gap > 2 ? 1.25 : 1);
      IcbmFx.spawnS(life, (q, t) => { const k = 1 - Math.exp(-t * 2.5), u = t / life; q.x = x0 + vx * k * 0.4; q.y = y0 + vy * k * 0.4 + t * 0.3; q.z = z0 + vz * k * 0.4; q.s = 1.3 + s1 * Math.sqrt(u); q.r = rot + t * 0.25; q.cr = 0.86; q.cg = 0.86; q.cb = 0.84; q.a = Math.min(1, t * 12) * Math.pow(1 - u, 1.2) * 0.85; q.h = Math.max(0, 0.6 - t * 3.5); q.l = 1; });
    }
    if (X.acc > gap) X.acc = 0;
    // 초록 방사능 불티 (가까울 때)
    if (d < 170) { const P = GunSkin.fx.pool(G.scene), E = GunSkin.fx.emit; for (let i = 0; i < 2; i++) { _a.set(p.x - dx * 0.7 + rnd(-0.1, 0.1), p.y - dy * 0.7 + rnd(-0.1, 0.1), p.z - dz * 0.7 + rnd(-0.1, 0.1)); E(P, _a, -dx * 3 + rnd(-1, 1), -dy * 3 + rnd(-1, 1), -dz * 3 + rnd(-1, 1), Math.random() < 0.65 ? 0x9dff4a : 0xffe27a, rnd(0.05, 0.09), rnd(0.3, 0.6), { drag: 1.6, sq: Math.random() < 0.4, so: 0.4 }); } }
    // 경보음: 떨어지기 3.2초 전 · 마지막 1.1초 낙하음 (가로 330m 안)
    if (r.vy < 0 && X.sir < 2 && G.player) {
      const gh = groundAt(r.x, r.z, r.y), tl = (r.y - gh) / Math.max(1, -r.vy), hd = Math.hypot(r.x - G.camera.position.x, r.z - G.camera.position.z);
      if (X.sir < 1 && tl < 3.2 && hd < 330) { X.sir = 1; sirenSnd(p); }
      if (tl < 1.1 && hd < 260) { X.sir = 2; screamSnd(p); }
    }
  }
  LOB_TRAIL.icbm = trail;
  return { launch, trail, launchSnd, sirenSnd, screamSnd };
})();
