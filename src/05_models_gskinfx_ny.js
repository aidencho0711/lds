// ============================================================
// 05_models_gskinfx_ny.js — 새해 모음 「첫 해」 총기 스킨의 처치 효과 (SkinFx.KILL 에 더함)
//  · nyfire(불꽃놀이 밤하늘) 머리 위로 불꽃 세 발 · nysun(FIRST LIGHT) 그 자리에 첫 해가 떠오름
//  · nyram(RED RAM) 붉은 양이 들이받음 · nybell(MIDNIGHT BELL) 큰 종이 내려와 세 번 울림
//  길이 · 크기 · 입자 수는 크리스마스 EXCLUSIVE 와 같거나 작게
// ============================================================
(() => {
  const K = SkinFx.kit, { glow, ring, pillar, dome, beam, card, spinDecal, decal, halo3, light, add, delayed, pool, E, body } = K, _a = new THREE.Vector3(), _v = new THREE.Vector3();
  const rn = (a, b) => a + Math.random() * (b - a), pk = (A) => A[(Math.random() * A.length) | 0], v3 = (p) => new THREE.Vector3(p.x, p.y, p.z), N = NyGun;
  const sfx = (ph, kind, cp) => { if (typeof Audio !== 'undefined' && Audio.skinFx) Audio.skinFx(ph, kind, cp, false); };
  // 바닥 그림: 물결 비늘 고리 · 말린 뿔 고리 · 연꽃 당좌 (흰색 — 색은 재질이 정함)
  const seaTex = () => N.tex('dsea', 384, 384, (g) => { g.translate(192, 192); g.strokeStyle = '#fff'; for (let r = 0; r < 4; r++) { const R = 70 + r * 32, n = 14 + r * 5; for (let i = 0; i < n; i++) { const a = (i + (r & 1) * 0.5) / n * TAU, w = R * Math.PI / n; g.save(); g.rotate(a); g.translate(0, -R); g.globalAlpha = 1 - r * 0.2; g.lineWidth = 4; g.beginPath(); g.arc(0, w * 0.3, w * 0.95, Math.PI, 0); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, w * 0.3, w * 0.55, Math.PI, 0); g.stroke(); g.restore(); } } for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * TAU); g.globalAlpha = 0.9; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-3, -34); g.lineTo(0, i % 2 ? -62 : -50); g.lineTo(3, -34); g.fill(); g.restore(); } g.globalAlpha = 1; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 28, 0, TAU); g.stroke(); });
  const hornTex = () => N.tex('dhorn', 384, 384, (g) => { g.translate(192, 192); g.strokeStyle = '#fff'; for (const [R, w] of [[184, 5], [170, 2], [92, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); } for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU); g.translate(0, -130); N.spiral(g, 34, 1.5, '#fff', 9, i % 2 ? 1 : -1, -1.2); g.restore(); } for (const s of [-1, 1]) { g.save(); g.scale(s, 1); g.translate(36, 0); N.spiral(g, 42, 1.4, '#fff', 15, 1, -2.4); g.restore(); } });
  const lotusTex = () => N.tex('dlotus', 384, 384, (g) => { g.translate(192, 192); g.strokeStyle = '#fff'; for (const [R, w] of [[186, 4], [150, 6], [140, 2], [74, 3]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { g.save(); g.rotate(i / 12 * TAU); g.lineWidth = 4; g.beginPath(); g.moveTo(0, -74); g.bezierCurveTo(-26, -92, -24, -128, 0, -138); g.bezierCurveTo(24, -128, 26, -92, 0, -74); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, -168, 6, 0, TAU); g.fill(); g.restore(); } for (let i = 0; i < 8; i++) { g.save(); g.rotate((i + 0.5) / 8 * TAU); g.lineWidth = 3; g.beginPath(); g.moveTo(0, -12); g.bezierCurveTo(-22, -30, -18, -62, 0, -68); g.bezierCurveTo(18, -62, 22, -30, 0, -12); g.stroke(); g.restore(); } });
  // 공중 불꽃 한 송이: 고른 구면으로 살이 뻗고 끝에서 처지며 반짝
  function burst(P, p, c, c2, n, sp, k, size = 1) {
    glow(p, 0xfff4dc, 2.2 * size, 0.24); glow(p, c, 3.4 * size, 0.55);
    for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; const s = sp * rn(0.9, 1.06); E(P, p, Math.cos(a) * r * s, y * s, Math.sin(a) * r * s, i % 4 ? c : c2, rn(0.07, 0.1) * k * size, rn(0.7, 1.05), { drag: 2.6, g: -1.5, grow: -0.4, so: 0.55 }); }
  }
  // 불꽃놀이 밤하늘(Tommy): 몸에서 불꽃 세 발이 꼬리를 끌고 올라 머리 위에서 차례로 터짐
  SkinFx.KILL.nyfire = function (t, fx, gp, cp, k) {
    const P = pool(), C = [[0xffc45a, 0xfff0c0], [0xff5a6a, 0xffd0a0], [0x5ac8ff, 0xe8fbff]];
    glow(cp, fx.c, 2.6, 0.3); light(cp, fx.c, 6, 1.2); ring(gp, fx.c, 2.8, 0.6); decal(gp, K.tex.star4(), 2.6, 2.2, 0xffe0a0, 0x3a1430);
    for (let i = 0; i < 3; i++) { const d = i * 0.17, to = new THREE.Vector3(cp.x + [-0.9, 0.95, 0.05][i], cp.y + [1.7, 2.1, 2.9][i], cp.z + [0.25, -0.2, 0.1][i]), fr = v3(cp);
      add(null, d + 0.3, (e) => { const u = clamp((e.t - d) / 0.3, 0, 1); if (e.t < d) return; const q = 1 - Math.pow(1 - u, 2); _a.lerpVectors(fr, to, q); _a.x += Math.sin(u * 14 + i) * 0.03; E(P, _a, 0, -0.4, 0, 0xffd890, 0.06 * k, 0.22, { drag: 2, grow: -0.5, so: 0.5 }); });
      delayed(d + 0.3, () => { burst(P, to, C[i][0], C[i][1], i === 2 ? 46 : 30, i === 2 ? 4.0 : 3.1, k, i === 2 ? 1.1 : 0.85); sfx('pop', 'nyfire', to); }); }
    body(t, fx, 1.6, true);
  };
  // FIRST LIGHT(M16A4): 지평선이 가로로 번쩍 → 산 그림자 뒤로 해가 떠오름 → 햇살 · 금빛 물결 바닥 · 따뜻한 빛 알갱이가 오래 떠오름
  SkinFx.KILL.nysun = function (t, fx, gp, cp, k) {
    const P = pool(), up = new THREE.Vector3(), rt = new THREE.Vector3(1, 0, 0); if (G.camera) rt.setFromMatrixColumn(G.camera.matrixWorld, 0).setY(0).normalize();
    const L = (w) => [v3(gp).addScaledVector(rt, -w).setY(gp.y + 0.35), v3(gp).addScaledVector(rt, w).setY(gp.y + 0.35)], [a, b] = L(3.4); beam(a, b, 0xffc06a, 0.5, 0.75); beam(a, b, 0xffffff, 0.14, 0.5);
    glow(cp, 0xfff0c8, 3.6, 0.3); light(cp, 0xffb45a, 8, 1.6); spinDecal(gp, seaTex(), 5.2, 2.8, 0xffc878, 0.16, 0.14); ring(gp, 0xffd890, 5, 0.9, null, 0.3); ring(gp, 0xff8a4a, 3.4, 0.8, null, 0.12);
    card(cp, N.sunTex(), 0xffffff, 2.3, (m, u) => { const r = 1 - Math.pow(1 - clamp(u / 0.42, 0, 1), 3); m.position.set(cp.x, gp.y + 0.1 + r * 1.9, cp.z); m.scale.setScalar(1.5 + r * 1.5 + u * 0.3); m.rotateZ(u * 0.5); m.material.opacity = (u < 0.06 ? u / 0.06 : 1) * (u > 0.68 ? (1 - u) / 0.32 : 1) * 0.95; });
    card(cp, N.ridgeTex(), 0xffb870, 1.8, (m, u) => { m.position.set(cp.x, gp.y + 0.62, cp.z); m.scale.set(4.6, 1.72, 1); m.material.opacity = (u < 0.1 ? u / 0.1 : 1) * (u > 0.55 ? (1 - u) / 0.45 : 1) * 0.8; });
    delayed(0.72, () => { const c2 = up.set(cp.x, gp.y + 1.95, cp.z).clone(); card(c2, K.tex.star4(), 0xfff0c0, 0.7, (m, u) => { m.scale.setScalar(5.6 * (0.25 + 0.75 * Math.sqrt(u))); m.material.opacity = (1 - u) * (1 - u) * 0.9; }); for (let i = 0; i < 36; i++) { const an = i / 36 * TAU, s = i % 2 ? 4.6 : 3.2; E(P, c2, rt.x * Math.cos(an) * s, Math.sin(an) * s, rt.z * Math.cos(an) * s, i % 2 ? 0xffe6a8 : 0xff9a4a, rn(0.06, 0.1) * k, rn(0.6, 0.95), { drag: 2.4, grow: -0.4, so: 0.55 }); } });
    add(null, 2.2, (e, u) => { if (Math.random() < 0.55) { _a.set(cp.x + rn(-1.5, 1.5), gp.y + 0.1 + Math.random() * 0.4, cp.z + rn(-1.5, 1.5)); E(P, _a, rn(-0.1, 0.1), rn(0.5, 1.1), rn(-0.1, 0.1), pk([0xffe6a8, 0xffb24a, 0xff8a5a]), rn(0.05, 0.085) * k, rn(1.0, 1.6), { drag: 0.5, grow: -0.4, so: 0.6 }); } });
    body(t, fx, 2.2, true);
  };
  // RED RAM(S12K): 쏜 쪽에서 붉은 양 문장이 달려와 들이받음 → 불티 폭발 · 말린 뿔 문양 바닥 · 금 고리 · 불씨가 떠오름
  SkinFx.KILL.nyram = function (t, fx, gp, cp, k, by) {
    const P = pool(), dir = new THREE.Vector3(0, 0, 1); if (by && by.pos) dir.set(cp.x - by.pos.x, 0, cp.z - by.pos.z).normalize();
    const d0 = 3.4, T = 0.26; card(cp, N.ramTex(), 0xffffff, 0.9, (m, u, e) => { const q = clamp(e.t / T, 0, 1), r = q * q, af = clamp((e.t - T) / 0.5, 0, 1); m.position.set(cp.x - dir.x * d0 * (1 - r), cp.y + 0.1 + Math.abs(Math.sin(q * 9)) * 0.18 * (1 - q), cp.z - dir.z * d0 * (1 - r)); const s = q < 1 ? 1.3 + 0.5 * r : 1.8 + af * 2.2; m.scale.set(s * 1.25, s, 1); m.material.opacity = (q < 1 ? Math.min(1, q * 5) : (1 - af) * (1 - af)); });
    add(null, T, (e) => { const q = clamp(e.t / T, 0, 1), r = q * q; for (let j = 0; j < 2; j++) { _a.set(cp.x - dir.x * d0 * (1 - r) + rn(-0.3, 0.3), gp.y + rn(0.05, 0.5), cp.z - dir.z * d0 * (1 - r) + rn(-0.3, 0.3)); E(P, _a, rn(-0.4, 0.4), rn(0.6, 1.6), rn(-0.4, 0.4), pk(fx.pal), rn(0.06, 0.1) * k, rn(0.3, 0.55), { g: -2, drag: 1.5, so: 0.7 }); } });
    delayed(T, () => {
      glow(cp, 0xfff0c0, 4.6, 0.3); glow(cp, fx.c, 3.4, 0.7); light(cp, fx.c, 9, 0.9); dome(cp, 0xff6a3a, 2.8, 0.45); ring(gp, fx.c2, 5, 0.7); ring(gp, fx.c, 3.4, 0.6, null, 0.08); spinDecal(gp, hornTex(), 4.8, 2.6, 0xff7a3a, -0.5, 0.16);
      for (const s of [-1, 1]) pillar({ x: gp.x + dir.z * s * 0.9, y: gp.y, z: gp.z - dir.x * s * 0.9, n: gp.n }, s > 0 ? 0xffb050 : 0xff5a2a, 0.22, 3.4, 0.7);
      for (let i = 0; i < 70; i++) { _v.set(rn(-1, 1), rn(-0.1, 1.1), rn(-1, 1)).normalize().multiplyScalar(rn(1.5, 5.5)).addScaledVector(dir, rn(0.5, 3)); E(P, cp, _v.x, _v.y, _v.z, pk(fx.pal), rn(0.05, 0.11) * k, rn(0.5, 1.1), { g: -4, drag: 1.5, so: 0.7 }); }
      sfx('ramhit', 'nyram', cp);
    });
    add(null, 1.9, (e, u) => { if (u > 0.15 && Math.random() < 0.5) { _a.set(cp.x + rn(-1.2, 1.2), gp.y + 0.1, cp.z + rn(-1.2, 1.2)); E(P, _a, rn(-0.2, 0.2), rn(0.8, 1.8), rn(-0.2, 0.2), pk(fx.pal), rn(0.05, 0.08) * k, rn(0.8, 1.3), { drag: 0.5, grow: -0.4, so: 0.7 }); } });
    body(t, fx, 2.0, true);
  };
  // MIDNIGHT BELL(M24): 하늘에서 청동 종이 내려와 머리 위에 걸림 → 세 번 울림(칠 때마다 가로 고리 · 바닥 고리 · 빛) → 작은 불꽃 둘 · 연꽃 당좌 바닥
  SkinFx.KILL.nybell = function (t, fx, gp, cp, k) {
    const P = pool(), T = [0.3, 0.75, 1.2], yb = cp.y + 1.25; let n = 0;
    beam(new THREE.Vector3(cp.x, cp.y + 12, cp.z), new THREE.Vector3(cp.x, yb + 0.6, cp.z), 0x9cc0ff, 0.5, 0.5); spinDecal(gp, lotusTex(), 5.0, 2.9, 0x9cc0ff, 0.22, 0.1);
    card(cp, N.bellTex(), 0xffffff, 2.3, (m, u, e) => { const d = 1 - clamp(e.t / 0.28, 0, 1); let sw = 0; if (n) { const q = e.t - T[n - 1]; sw = Math.sin(q * 11) * 0.22 * Math.exp(-q * 2.2) * (n % 2 ? 1 : -1); } m.position.set(cp.x, yb + d * d * 7, cp.z); m.rotateZ(sw); m.scale.set(1.5, 1.93, 1); m.material.opacity = Math.min(1, u * 14) * (u > 0.78 ? (1 - u) / 0.22 : 1);
      if (n < 3 && e.t >= T[n]) { n++; const c = new THREE.Vector3(cp.x, yb - 0.5, cp.z), f = n === 3 ? 1.3 : 1; glow(c, 0xdfeaff, 2.6 * f, 0.35); light(c, 0x8ab4ff, 7 * f, 0.55); ring(gp, n === 3 ? 0xffd88a : 0x9cc0ff, 4.6 * f, 0.9); ring(gp, 0xe6f0ff, 3.1 * f, 0.7, null, 0.1); halo3(c, 0x9cc0ff, 0, 0.1, 0.5, 3.4 * f, 0.8); card(c, N.waveTex(), n === 3 ? 0xffe2a8 : 0x9cc0ff, 0.75, (q, v) => { q.scale.setScalar(0.8 + 4.4 * f * Math.sqrt(v)); q.material.opacity = (1 - v) * 0.85; });
        for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; E(P, c, Math.cos(a) * 4 * f, rn(-0.2, 0.3), Math.sin(a) * 4 * f, i % 3 ? 0x9cc0ff : 0xffd88a, rn(0.05, 0.085) * k, rn(0.5, 0.8), { drag: 2.2, grow: -0.4, so: 0.6 }); } sfx('toll', 'nybell', c); } });
    delayed(1.35, () => { burst(P, new THREE.Vector3(cp.x - 1.5, cp.y + 2.3, cp.z + 0.3), 0x8ab4ff, 0xe6f0ff, 24, 2.9, k, 0.7); burst(P, new THREE.Vector3(cp.x + 1.5, cp.y + 2.6, cp.z - 0.3), 0xffd88a, 0xfff0d0, 24, 2.9, k, 0.7); });
    body(t, fx, 2.2, true);
  };
})();
