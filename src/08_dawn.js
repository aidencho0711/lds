// ============================================================
// 08_dawn.js — v46 「첫 해돋이」: 밤 → 새벽 → 해돋이로 바뀌는 경기
//  · 시간대 dawn(TIMES.dawn · 11_game.js)을 고른 경기에서만. 배틀로얄은 자기장 진행(Zone)으로 시각을 정해 모든 기기가 같은 하늘을 본다
//    수송기 · 착지 = 달밤 → 1단계 자기장이 줄 무렵 푸른 새벽 → 4단계쯤 해가 떠오름 → 마지막 원 = 금빛 아침
//    데스매치 · 난투 = 경기 시간 7분 · 훈련장 = 5분에 걸쳐 (끝나면 아침 그대로)
//  · 바뀌는 것: 하늘(02_sky.js 의 섞는 하늘 · 달 · 별) · 안개 · 햇빛(달빛 → 0 → 해, 방향이 바뀌는 순간은 세기가 0) · 하늘빛 · 1인칭 총의 빛 · 반사(Models.envTint) · 웅덩이 · 먼 사람 점
//  · 밤에도 적이 보이게: 하늘빛을 낮의 0.6배 안팎으로 두고 푸른 쪽으로만 옮김 (실측은 README)
//  · 계산은 아주 가벼움: 프레임마다 색 몇 개, 하늘 그림은 띠 하나씩(0.12초마다), 반사는 0.06 걸음마다 여러 프레임에 나눠서
// ============================================================
const Dawn = (() => {
  // p: 경기 진행 0~1 · w: [밤, 새벽, 해돋이] 하늘 사진 비율 · hs·hg·hi: 하늘빛(위 · 아래 · 세기) · lc·li: 비추는 빛 색 · 세기 · el: 해 높이(도, 음수 = 아직 아래)
  //  fog: 안개 · top·hor: 사진을 받기 전 색 띠 · env: 반사 밝기 · moon: 달 · star: 별 · gl: 해 둘레 [가운데, 넓은 빛]
  const KEY = [
    { p: 0.00, w: [1, 0, 0], hs: 0x86a6e0, hg: 0x3c465e, hi: 0.74, lc: 0xb4ccff, li: 0.5, el: -12, fog: 0x24376a, top: 0x0c1632, hor: 0x22386a, env: [0.36, 0.44, 0.62], moon: 1, star: 1, gl: [0, 0] },
    { p: 0.20, w: [1, 0, 0], hs: 0x86a6e0, hg: 0x3c465e, hi: 0.74, lc: 0xb4ccff, li: 0.5, el: -12, fog: 0x24376a, top: 0x0c1632, hor: 0x22386a, env: [0.36, 0.44, 0.62], moon: 1, star: 1, gl: [0, 0] },
    { p: 0.36, w: [0.55, 0.45, 0], hs: 0x94a8dc, hg: 0x464c62, hi: 0.86, lc: 0xb4ccff, li: 0.2, el: -7, fog: 0x3d4d76, top: 0x223058, hor: 0x54608c, env: [0.44, 0.5, 0.66], moon: 0.6, star: 0.55, gl: [0, 0.02] },
    { p: 0.44, w: [0.28, 0.72, 0], hs: 0xa2aad6, hg: 0x504e62, hi: 0.94, lc: 0xffb088, li: 0.0, el: -4, fog: 0x5e6286, top: 0x2f4064, hor: 0x847a92, env: [0.52, 0.54, 0.66], moon: 0.25, star: 0.25, gl: [0, 0.06] },
    { p: 0.60, w: [0, 1, 0], hs: 0xb8a8c4, hg: 0x584e58, hi: 0.9, lc: 0xff9a68, li: 0.26, el: -0.6, fog: 0x8e7686, top: 0x3f516d, hor: 0xc08a78, env: [0.64, 0.58, 0.62], moon: 0, star: 0, gl: [0, 0.14] },
    { p: 0.74, w: [0, 0.5, 0.5], hs: 0xc4b0b8, hg: 0x5a5048, hi: 0.82, lc: 0xffa064, li: 0.68, el: 1.6, fog: 0xb28c80, top: 0x4a6080, hor: 0xe2a47a, env: [0.78, 0.68, 0.64], moon: 0, star: 0, gl: [0.4, 0.2] },
    { p: 0.90, w: [0, 0.08, 0.92], hs: 0xc6bec8, hg: 0x5e5444, hi: 0.76, lc: 0xffb878, li: 0.96, el: 4.2, fog: 0xcaa68c, top: 0x516d8f, hor: 0xe8b888, env: [0.9, 0.82, 0.76], moon: 0, star: 0, gl: [0.6, 0.2] },
    { p: 1.00, w: [0, 0, 1], hs: 0xccccd6, hg: 0x605846, hi: 0.74, lc: 0xffc68c, li: 1.08, el: 6, fog: 0xd2b498, top: 0x516d8f, hor: 0xe8c49a, env: [1, 0.93, 0.86], moon: 0, star: 0, gl: [0.65, 0.18] },
  ];
  const COL = ['hs', 'hg', 'lc', 'fog', 'top', 'hor'], NUM = ['hi', 'li', 'el', 'moon', 'star'], R2D = Math.PI / 180;
  const AZ = 1.25, MOON = [-0.52, 0.66, 0.54];   // 해 뜨는 방위(동쪽 조금 아래) · 달 방향
  for (const k of KEY) for (const c of COL) k[c] = new THREE.Color(k[c]);
  const V = { w: [1, 0, 0], env: [1, 1, 1], gl: [0, 0] }; for (const c of COL) V[c] = new THREE.Color();
  let C = null;   // { sc, p, mw, env, fg, fk, t }
  // 경기 진행 0~1 — 첫 단계(대기가 김)는 0~0.24, 나머지 단계는 고르게
  //  사람이 적은 경기는 자기장이 다 줄기 전에 끝나므로 남은 팀으로도 밝아짐 (다섯 팀부터 · 처음 팀 수에 비해 충분히 줄었을 때만) · 이기면 해돋이
  const LEFT = [1, 1, 0.9, 0.8, 0.7, 0.6];
  function left() { const n0 = (G.teams || []).length, n = aliveTeamCount(); return n > 5 || n0 < 2 ? 0 : LEFT[n] * clamp((0.6 - (n - 1) / (n0 - 1)) / 0.3, 0, 1); }
  function prog() {
    if (G.over && G.win) return 1;
    const z = zprog(); return G.training || G.dm || G.island || z >= 1 ? z : Math.max(z, left());
  }
  function zprog() {
    if (G.training) return clamp(G.time / 300, 0, 1);
    if (G.dm) return clamp(G.time / 420, 0, 1);
    if (G.island || !Zone.cur || !Zone.phases) return 0;
    if (Zone.state === 'final') return 1;
    const n = Zone.phases.length, i = Math.min(Zone.phase, n - 1), a = Zone.waitT(i), b = Zone.shrinkT(i), f = clamp((Zone.state === 'wait' ? a - Zone.timer : a + b - Zone.timer) / (a + b), 0, 1);
    return i ? 0.24 + 0.76 * (i - 1 + f) / (n - 1) : 0.24 * f;
  }
  function at(p) {
    let i = 0; while (i < KEY.length - 2 && p > KEY[i + 1].p) i++;
    const a = KEY[i], b = KEY[i + 1], u = clamp((p - a.p) / (b.p - a.p), 0, 1), k = u * u * (3 - 2 * u);
    for (const c of COL) V[c].copy(a[c]).lerp(b[c], k); for (const c of NUM) V[c] = lerp(a[c], b[c], k);
    for (let j = 0; j < 3; j++) { V.w[j] = lerp(a.w[j], b.w[j], k); V.env[j] = lerp(a.env[j], b.env[j], k); } for (let j = 0; j < 2; j++) V.gl[j] = lerp(a.gl[j], b.gl[j], k);
    return V;
  }
  const _f = new THREE.Color();
  function apply(all) {
    at(C.p); const sun = C.p >= 0.44, S = Sky.dyn;
    // 비추는 빛: 달 → (세기 0) → 해. 그림자가 너무 길어지지 않게 땅을 비추는 해는 보이는 해보다 조금 높다
    if (sun) { const el = Math.max(5, V.el * 1.5 + 6) * R2D; G.sunDir.set(Math.sin(AZ) * Math.cos(el), Math.sin(el), -Math.cos(AZ) * Math.cos(el)); } else G.sunDir.set(MOON[0], MOON[1], MOON[2]).normalize();
    G.sun.color.copy(V.lc); G.sun.intensity = V.li; G.hemi.color.copy(V.hs); G.hemi.groundColor.copy(V.hg); G.hemi.intensity = V.hi;
    VM.hemi.color.copy(V.hs); VM.hemi.groundColor.copy(V.hg); VM.hemi.intensity = V.hi * 0.9; VM.dir.color.copy(V.lc); VM.dir.intensity = Math.max(0.12, V.li * 0.8);
    _f.copy(V.fog); if (C.fg) _f.lerp(_g.copy(C.fg).multiply(_h.setRGB(V.env[0], V.env[1], V.env[2])), 0.25); if (C.sc.fog) C.sc.fog.color.copy(_f);
    if (S) {
      const e = Math.max(0.3, V.el) * R2D, ce = Math.cos(V.el * R2D);
      S.uEl.value.x = e; S.uAz.value = AZ; S.uTop.value.copy(V.top); S.uHor.value.copy(V.hor); S.uSun.value.set(Math.sin(AZ) * ce, Math.sin(V.el * R2D), -Math.cos(AZ) * ce);
      if (S.uGl) { S.uGl.value.set(V.gl[0], V.gl[1]); S.uStar.value = V.star; const L = Math.hypot(MOON[0], MOON[1], MOON[2]); S.uMoon.value.set(MOON[0] / L, MOON[1] / L, MOON[2] / L, V.moon); }
    }
    if (typeof PhotoMap !== 'undefined' && PhotoMap.cfg) PhotoMap.cfg.sun.copy(G.sunDir);
    G.envK = (V.env[0] + V.env[1] + V.env[2]) / 3; const E = V.env, q = C.q; if (Models.envTint && (all || !q || Math.abs(E[0] - q[0]) > 0.06 || Math.abs(E[1] - q[1]) > 0.06 || Math.abs(E[2] - q[2]) > 0.06) && (all || !q || !Models.envStep())) { C.q = [E[0], E[1], E[2]]; Models.envTint(E[0], E[1], E[2], q && !all); }
    FarDots.relight(); if (all) Sky.mix(V.w, true);
  }
  const _g = new THREE.Color(), _h = new THREE.Color();
  // 경기를 만들 때: 조명을 단 바로 뒤 (11_game.js · 10_dm.js · 10_training.js) · fg: 맵 안개 색 (정글처럼 맵마다 다른 곳)
  function bind(sc, t, fg) { end(); if (!t || !t.dyn) return; C = { sc, p: 0, mw: 0, fg: fg ? new THREE.Color(fg) : null, acc: 0, on: false }; C.p = 0; apply(false); }
  function tick(dt) {
    if (!C || C.sc !== G.scene) return;
    const g = prog(); C.p = C.on ? C.p + clamp(g - C.p, -dt * 0.03, dt * (G.over && G.win ? 0.12 : 0.03)) : g;   // 처음(이어하기 · 도중에 들어옴)은 바로 그 시각
    apply(!C.on && !!Sky.tex('first')); if (Sky.tex('first')) C.on = true;
    if (Sky.dyn && Sky.dyn.uTw) Sky.dyn.uTw.value = G.time % 1000;
    Models.envStep(); C.acc += dt; if (C.acc > 0.12) { C.acc = 0; Sky.mix(V.w, false); }
  }
  function end() { if (!C) return; C = null; G.envK = 1; if (Models.envTint) Models.envTint(1, 1, 1); }
  // 빛을 받지 않는 연기 · 먼지(스프라이트)도 밤에는 어둡게 — 안 그러면 연막이 하얗게 빛남. shade: 그대로 곱함 · dim: 불꽃 · 피처럼 진한 색은 두고 잿빛만
  const _s = new THREE.Color();
  function shade(c) { if (C) c.setRGB(c.r * Math.min(1, V.env[0] * 1.15), c.g * Math.min(1, V.env[1] * 1.15), c.b * Math.min(1, V.env[2] * 1.1)); return c; }
  function dim(hex) { if (!C || C.p > 0.95) return hex; _s.setHex(hex); const M = Math.max(_s.r, _s.g, _s.b), n = Math.min(_s.r, _s.g, _s.b); return M - n > M * 0.42 ? hex : shade(_s).getHex(); }
  return { bind, tick, end, prog, shade, dim, KEY, get on() { return !!C; }, get p() { return C ? C.p : 0; }, get night() { return C ? clamp((0.62 - C.p) / 0.3, 0, 1) : SETTINGS.time === 'dusk' ? 0.5 : 0; }, set: (p) => { if (C) { C.p = p; C.on = true; apply(true); } } };
})();
